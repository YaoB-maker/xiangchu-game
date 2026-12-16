/* 自由对话模式 · 纯逻辑回归（jsdom 加载真实页面脚本）
   覆盖：人格 system prompt 的构造、模型输出的解析容错、delta 的夹紧、错误文案
   用法： NODE_PATH=<workspace>/node_modules node tools/smoke_free.js */
'use strict';
var fs = require('fs');
var path = require('path');
var jsdom = require('jsdom');

var ROOT = path.resolve(__dirname, '..');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
['js/data-core.js', 'js/data-nt.js', 'js/data-nf.js', 'js/data-sj.js', 'js/data-sp.js',
 'js/portraits.js', 'js/engine.js', 'js/freechat.js'].forEach(function (rel) {
  var code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  /* 用函数式替换：源码里的 $ 不会被当成替换模式 */
  html = html.replace('<script src="' + rel + '"></script>', function () {
    return '<script>\n' + code + '\n</script>';
  });
});

var dom = new jsdom.JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true });
var w = dom.window;
var free = w.MBTI.free && w.MBTI.free._internals;

var pass = 0, fail = 0;
function ok(cond, label) { if (cond) { pass++; } else { fail++; console.log('  ✗ ' + label); } }
function eq(a, b, label) { ok(a === b, label + ' —— 期望 ' + JSON.stringify(b) + '，实得 ' + JSON.stringify(a)); }

if (!free) { console.log('✗ 没拿到 MBTI.free._internals，页面脚本可能没跑起来'); process.exit(1); }

/* ---------- 1. 人格 prompt ---------- */
var sys = free.buildSystem('INTJ', 'm');
console.log('1. system prompt（INTJ 男，' + sys.length + ' 字）');
ok(sys.indexOf('陆知远') >= 0, '含姓名');
ok(sys.indexOf('Ni → Te → Fi → Se') >= 0, '含认知功能栈');
ok(sys.indexOf('最受用') >= 0 && sys.indexOf('最不感兴趣') < 0, '含偏好列举');
ok(sys.indexOf('他的底线') >= 0, '含底线段');
ok(sys.indexOf('{"reply"') >= 0, '含输出格式示例');
ok(sys.indexOf('★') >= 0, '偏好用星级标出强度');

/* 四个群体各抽一个型，都能生成且带各自的功能栈 */
[['ENFP', 'f'], ['ESTJ', 'm'], ['ISFP', 'f']].forEach(function (p) {
  var t = w.MBTI.TYPES[p[0]];
  var s = free.buildSystem(p[0], p[1]);
  var nm = p[1] === 'm' ? t.maleName : t.femaleName;
  ok(s.indexOf(nm) >= 0, p[0] + ' prompt 含名字 ' + nm);
  ok(s.indexOf(t.stack.join(' → ')) >= 0, p[0] + ' prompt 含功能栈');
});
/* 至少有一个型能带出「雷区」中的具体台词（剧本里标了 landmine） */
ok(free.buildSystem('INTJ', 'm').indexOf('较真') >= 0, 'INTJ prompt 带出剧本里的雷区台词');

/* ---------- 2. 输出解析容错 ---------- */
console.log('2. parseTurn 容错');
function P(raw) { try { return free.parseTurn(raw); } catch (e) { return { err: e.message }; } }

var a = P('{"reply":"你好。","delta":3}');
eq(a.reply, '你好。', '裸 JSON 的 reply'); eq(a.delta, 3, '裸 JSON 的 delta');

var b = P('```json\n{"reply":"（他抬头）嗯。","delta":-4}\n```');
eq(b.reply, '（他抬头）嗯。', '代码块包裹'); eq(b.delta, -4, '代码块包裹 delta');

var c = P('好的，这是结果：{"reply":"行吧。","delta":5} 希望有帮助');
eq(c.reply, '行吧。', '前后有杂字'); eq(c.delta, 5, '前后有杂字 delta');

var d = P('{"reply":"**他笑了**。","delta":"7"}');
eq(d.reply, '他笑了。', '去 markdown 星号'); eq(d.delta, 7, 'delta 是字符串时转数字');

eq(P('{"reply":"a","delta":999}').delta, 12, 'delta 上夹紧到 12');
eq(P('{"reply":"a","delta":-999}').delta, -15, 'delta 下夹紧到 -15');
eq(P('{"reply":"a"}').delta, 0, 'delta 缺失 → 0');
eq(P('{"reply":"a","delta":"x"}').delta, 0, 'delta 非数字 → 0');

ok(!!P('完全不是 JSON 的一段话').err, '非 JSON 会报错');
ok(!!P('{"delta":3}').err, 'reply 为空会报错');
ok(!!P('').err, '空输入会报错');

/* ---------- 3. 错误文案 ---------- */
console.log('3. 错误文案');
var e401 = { status: 401 }, e404 = { status: 404 }, e429 = { status: 429 };
ok(free.humanError(e401).indexOf('Key') >= 0, '401 提示 Key 问题');
ok(free.humanError(e404).indexOf('baseURL') >= 0, '404 提示地址问题');
ok(free.humanError(e429).indexOf('配额') >= 0, '429 提示配额');
ok(free.humanError({ name: 'TypeError', message: 'Failed to fetch' }).indexOf('跨域') >= 0, '网络错误提示跨域');

/* ---------- 4. 结算规则与结局门槛一致 ---------- */
console.log('4. 结算与结局');
var R = w.MBTI.RULES;
eq(R.start, 10, '起始好感度');
ok(w.MBTI.tierFor(70, false).key === 'true', '70 分 → 被真正理解');
ok(w.MBTI.tierFor(0, false).key === 'broken', '0 分 → 关系破裂（归零即结束的口径一致）');
ok(w.MBTI.tierFor(-6, false).key === 'broken', '-6 → 关系破裂');
ok(w.MBTI.tierFor(55, false).key === 'true', '门槛 55 可达真结局');
ok(w.MBTI.tierFor(54, false).key === 'close', '54 只到深度关系');

/* 「他最后的心情」：踩雷必须锁「疏离」，未踩雷按分数取（见 tools/check_doom_mood.js） */
ok(w.MBTI.endMoodFor(45, true).label === '疏离', '踩雷 + 45 分 → 心情锁「疏离」（不与关系破裂打架）');
ok(w.MBTI.endMoodFor(49, true).label === '疏离', '踩雷 + 49 分 → 心情锁「疏离」');
ok(w.MBTI.endMoodFor(-30, true).label === '疏离', '踩雷 + -30 分 → 疏离');
ok(w.MBTI.endMoodFor(45, false).label === '放松', '未踩雷 45 分 → 放松（不被误锁）');
ok(w.MBTI.endMoodFor(70, false).label === '依恋', '未踩雷 70 分 → 依恋（不被误锁）');
ok(w.MBTI.endMoodFor(-5, false).label === '疏离', '未踩雷 -5 分 → 疏离');

console.log('\n' + (fail === 0 ? '自由对话模式逻辑检查：全部通过' : '自由对话模式逻辑检查：' + fail + ' 项不通过')
  + '（' + pass + ' / ' + (pass + fail) + '）');
process.exit(fail === 0 ? 0 : 1);
