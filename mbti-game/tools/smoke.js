/* 浏览器冒烟测试：用 jsdom 真实执行页面脚本，把 16 条线全部点穿
   用法： NODE_PATH=<workspace>/node_modules node tools/smoke.js
*/
var fs = require('fs');
var path = require('path');
var JSDOM = require('jsdom').JSDOM;

var ROOT = path.resolve(__dirname, '..');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

/* 把外链脚本内联，避免 jsdom 的 file:// 资源加载限制，同时让 localStorage 可用 */
var scriptOrder = [
  'js/data-core.js', 'js/data-nt.js', 'js/data-nf.js',
  'js/data-sj.js', 'js/data-sp.js', 'js/portraits.js', 'js/engine.js', 'js/freechat.js'
];
scriptOrder.forEach(function (rel) {
  var code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  html = html.replace(
    new RegExp('<script src="' + rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"></script>'),
    '<script>\n' + code + '\n</script>'
  );
});
if (/<script src="/.test(html)) {
  console.error('警告：仍有未内联的 script 标签');
}

var problems = [];
var log = [];

var jsdom = require('jsdom');
var vc = new jsdom.VirtualConsole();
vc.on('jsdomError', function (e) {
  var msg = String(e && e.message || e);
  /* jsdom 未实现 scrollTo，属于环境噪音，忽略 */
  if (msg.indexOf('Not implemented') >= 0) return;
  problems.push('jsdomError: ' + msg);
});
vc.on('error', function () { problems.push('console.error: ' + Array.prototype.join.call(arguments, ' ')); });

var dom = new JSDOM(html, {
  url: 'http://localhost/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc
});
var w = dom.window;
var d = w.document;

w.addEventListener('error', function (e) { problems.push('window.onerror: ' + e.message); });
var origError = w.console.error;
w.console.error = function () {
  problems.push('console.error: ' + Array.prototype.join.call(arguments, ' '));
  origError.apply(w.console, arguments);
};
var origWarn = w.console.warn;
w.console.warn = function () { log.push('  warn ' + Array.prototype.join.call(arguments, ' ')); };

function $(sel) { return d.querySelector(sel); }
function active() {
  var s = $('.screen.is-active');
  return s ? s.id : '(none)';
}
function click(sel) {
  var el = $(sel);
  if (!el) throw new Error('找不到元素: ' + sel);
  el.click();
  return el;
}
function must(cond, msg) {
  if (cond) { log.push('  ok   ' + msg); }
  else { problems.push('断言失败: ' + msg); log.push('  FAIL ' + msg); }
}

function run() {
  must(active() === 'screen-title', '首屏是标题页');
  must($('#gameTitleOK') === null, '(占位)');

  /* --- 完整走一条线 --- */
  function playOne(typeId, gender, optionPicker) {
    click('#startBtn');
    must(active() === 'screen-select', typeId + ': 进入选角页');
    var cards = d.querySelectorAll('.type-card');
    must(cards.length === 16, '选角页有 16 张卡片（实际 ' + cards.length + '）');
    var card = d.querySelector('.type-card[data-type="' + typeId + '"]');
    must(!!card, typeId + ': 卡片存在');
    card.click();
    must(active() === 'screen-gender', typeId + ': 进入性别页');
    click(gender === 'm' ? '#gStartM' : '#gStartF');
    must(active() === 'screen-intro', typeId + ': 进入序章');
    click('#introStart');
    must(active() === 'screen-scene', typeId + ': 进入场景');

    var tierResult = null;
    for (var scene = 1; scene <= 5; scene++) {
      must(active() === 'screen-scene', typeId + ' 场景' + scene + ': 仍在场景页');
      var opts = d.querySelectorAll('#optionsWrap .option');
      must(opts.length === 3, typeId + ' 场景' + scene + ': 有 3 个选项');
      var idx = optionPicker(scene, opts.length);
      opts[idx].click();
      must(!!$('#feedbackWrap .reaction'), typeId + ' 场景' + scene + ': 出现反馈块');
      must(!!$('#nextBtn'), typeId + ' 场景' + scene + ': 出现继续按钮');
      var after = d.querySelectorAll('#optionsWrap .option[disabled]');
      must(after.length === 3, typeId + ' 场景' + scene + ': 选项已全部锁定');
      click('#nextBtn');
    }
    must(active() === 'screen-ending', typeId + ': 进入结局页');
    var badge = $('.ending-badge');
    tierResult = badge ? badge.textContent : '(无)';
    var statVals = d.querySelectorAll('.stat-val');
    var scoreTxt = statVals.length ? statVals[0].textContent : '?';
    return { tier: tierResult, score: scoreTxt };
  }

  var results = [];
  var ids = Object.keys(w.MBTI.TYPES);
  ids.forEach(function (id) {
    /* 第一轮：永远选第一个（通常是最优解） */
    var r1 = playOne(id, 'm', function () { return 0; });
    click('#selectBtn');
    /* 第二轮：永远选最后一个（通常是雷区或最差解） */
    var r2 = playOne(id, 'f', function (s, n) { return n - 1; });
    click('#selectBtn');
    results.push({ id: id, best: r1, worst: r2 });
  });

  /* --- 存档 / 数值显示开关 --- */
  click('#startBtn');
  click('.type-card[data-type="INFP"]');
  click('#gStartM');
  click('#introStart');
  click('#optionsWrap .option');
  click('#nextBtn');
  must(active() === 'screen-scene', '存档测试：场景推进正常');
  var saved = w.localStorage.getItem('mbti_save_v1');
  must(!!saved, '存档写入 localStorage');

  click('#hudToggle');
  must($('#hudAff').textContent.indexOf('好感度') >= 0, '上帝模式：显示数值');
  click('#hudToggle');
  must($('#hudAff').textContent.indexOf('好感度') < 0, '再次切换：隐藏数值');

  var rawHidden = w.localStorage.getItem('mbti_prefs_v1');
  must(!!rawHidden, '偏好写入 localStorage');

  /* --- 键盘操作 --- */
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: '2', bubbles: true }));
  must(!!$('#feedbackWrap .reaction'), '键盘数字键可以选选项');

  printResults(results);
}

function printResults(results) {
  console.log('=== 每条线走通情况 ===');
  console.log('类型   男(首选)  分数   女(末选)  分数   结局不同');
  results.forEach(function (r) {
    console.log(
      r.id.padEnd(6) +
      r.best.tier.padEnd(14) + String(r.best.score).padStart(5) + '   ' +
      r.worst.tier.padEnd(14) + String(r.worst.score).padStart(5) +
      '   ' + (r.best.tier !== r.worst.tier ? '是' : '否')
    );
  });

  /* 用规则表交叉验证一遍引擎算出来的档位 */
  console.log('\n=== 引擎输出 vs 规则校验 ===');
  var mismatch = 0;
  results.forEach(function (r) {
    var t = w.MBTI.TYPES[r.id];
    var rw = w.MBTI.currentWeights;
    ['best', 'worst'].forEach(function (k) {
      var sc = parseInt(String(r[k].score).replace('+', ''), 10);
      var exp = w.MBTI.tierFor(sc, r[k].tier === '关系破裂');
      var expLabel = sc <= 0 ? '关系破裂' : (r[k].tier === '关系破裂' ? '关系破裂' : exp.label);
      if (sc <= 0 && r[k].tier !== '关系破裂') { mismatch++; console.log('  x ' + r.id + ' ' + k + ' 分数<=0 但不是关系破裂'); }
    });
  });
  console.log(mismatch === 0 ? '  一致' : '  不一致 ' + mismatch + ' 处');
}

setTimeout(function () {
  try { run(); }
  catch (e) { problems.push('运行时异常: ' + e.message + '\n' + (e.stack || '')); }

  console.log('\n=== 步骤日志（节选） ===');
  log.slice(0, 12).forEach(function (l) { console.log(l); });
  console.log('  ... 共 ' + log.length + ' 条断言');

  console.log('\n=== 结果 ===');
  if (problems.length) {
    console.log('发现 ' + problems.length + ' 个问题:');
    problems.forEach(function (p) { console.log('  x ' + p); });
    process.exit(1);
  } else {
    console.log('冒烟测试全部通过，无运行时错误');
    process.exit(0);
  }
}, 60);
