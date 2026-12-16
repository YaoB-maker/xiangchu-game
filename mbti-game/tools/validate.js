/* 数据校验 + 结局可达性模拟
   用法： node tools/validate.js
*/
global.window = {};
require('../js/data-core.js');
require('../js/data-nt.js');
require('../js/data-nf.js');
require('../js/data-sj.js');
require('../js/data-sp.js');

var M = global.window.MBTI;
var TYPES = M.TYPES;
var TAGS = Object.keys(M.TAGS);
var SCENES = 5;
var TIER_KEYS = ['broken', 'distant', 'friend', 'close', 'true'];

var errors = [];
var warnings = [];
function fail(msg) { errors.push(msg); }
function warn(msg) { warnings.push(msg); }

var ids = Object.keys(TYPES);
console.log('类型总数: ' + ids.length);
if (ids.length !== 16) fail('类型数量不是 16，实际 ' + ids.length);

var groupCount = { NT: 0, NF: 0, SJ: 0, SP: 0 };

ids.forEach(function (id) {
  var t = TYPES[id];
  var p = '[' + id + '] ';
  if (t.id !== id) fail(p + 'id 不一致');
  if (groupCount[t.group] === undefined) fail(p + '分组非法: ' + t.group);
  else groupCount[t.group]++;
  if (!t.maleName || !t.femaleName) fail(p + '缺少男/女姓名');
  if (!t.stack || t.stack.length !== 4) fail(p + '功能栈不是 4 个');
  if (!t.stackNote) fail(p + '缺少 stackNote');
  if (!t.tagline) fail(p + '缺少 tagline');

  var w = t.weights || {};
  TAGS.forEach(function (tag) {
    if (typeof w[tag] !== 'number') fail(p + '权重缺失: ' + tag);
    else if (w[tag] < -3 || w[tag] > 3) fail(p + '权重越界: ' + tag + '=' + w[tag]);
  });
  var hasNeg = TAGS.some(function (tag) { return w[tag] < 0; });
  if (!hasNeg) warn(p + '没有任何负权重');
  var hasHigh = TAGS.some(function (tag) { return w[tag] >= 3; });
  if (!hasHigh) warn(p + '没有 +3 权重，最优路线可能上不了真结局门槛');

  if (!Array.isArray(t.scenes) || t.scenes.length !== SCENES) {
    fail(p + '场景数不是 ' + SCENES);
    return;
  }
  var totalLandmines = 0;
  t.scenes.forEach(function (s, si) {
    var sp = p + '场景' + (si + 1) + ' ';
    if (!s.title || !s.place || !s.situation || !s.line) fail(sp + '缺少叙事字段');
    if (!Array.isArray(s.options) || s.options.length !== 3) { fail(sp + '选项数不是 3'); return; }
    /* 「对话任务」机制已于 2026-10-09 停用（引擎不再读取 scene.quest，也不再计入结局）。
       数据仍保留在 data-*.js 里备用，所以这里继续校验其完整性。 */
    if (s.quest) {
      if (TAGS.indexOf(s.quest.tag) < 0) fail(sp + '任务标签非法: ' + s.quest.tag);
      if (typeof s.quest.reward !== 'number') fail(sp + '任务缺少 reward');
      if (!s.quest.desc || !s.quest.success) fail(sp + '任务文案缺失');
      var reachable = s.options.some(function (o) { return (o.tags || []).indexOf(s.quest.tag) >= 0; });
      if (!reachable) fail(sp + '任务标签 ' + s.quest.tag + ' 没有任何选项命中，任务不可能完成');
    }
    s.options.forEach(function (o, oi) {
      var op = sp + '选项' + (oi + 1) + ' ';
      if (!o.text || !o.reaction) fail(op + '缺少文案');
      if (!Array.isArray(o.tags) || o.tags.length === 0) fail(op + '没有标签');
      (o.tags || []).forEach(function (tg) {
        if (TAGS.indexOf(tg) < 0) fail(op + '标签非法: ' + tg);
      });
      if (o.landmine) totalLandmines++;
    });
  });
  if (totalLandmines === 0) warn(p + '没有任何雷区选项');

  TIER_KEYS.forEach(function (k) {
    if (!t.endings || !t.endings[k]) fail(p + '缺少结局: ' + k);
  });
});

console.log('分组分布: NT=' + groupCount.NT + ' NF=' + groupCount.NF + ' SJ=' + groupCount.SJ + ' SP=' + groupCount.SP);

/* ---------- 模拟 ---------- */
function optionDelta(t, o, si) {
  if (o.landmine) return M.RULES.landminePenalty;
  var sum = o.tags.reduce(function (a, tg) { return a + (t.weights[tg] || 0); }, 0);
  var mult = M.RULES.sceneMultiplier[si] || 1;
  return Math.round((sum / o.tags.length) * M.RULES.scale * mult);
}

/* mode: best = 每场都选好感度最高的那句话 / worst = 每场都选最低的
   2026-10-09 取消任务机制后，不再有「为完成任务做取舍」的中间策略 */
function simulate(t, mode) {
  var score = M.RULES.start;
  var doomed = false;
  t.scenes.forEach(function (s, idx) {
    var si = idx + 1;
    var bestIdx = 0, bestVal = null;
    s.options.forEach(function (o, oi) {
      var d = optionDelta(t, o, si);
      if (bestVal === null ||
          (mode === 'worst' ? d < bestVal : d > bestVal)) { bestVal = d; bestIdx = oi; }
    });
    var opt = s.options[bestIdx];
    score = Math.max(M.RULES.min, Math.min(M.RULES.max, score + optionDelta(t, opt, si)));
    if (opt.landmine) doomed = true;
  });
  return { score: score, doomed: doomed, tier: M.tierFor(score, doomed) };
}

console.log('\n结局可达性（纯好感度制，无任务维度）:');
console.log('类型    最优分  档位           最差分  档位');
var noTrue = [], noBad = [], capped = [];
ids.forEach(function (id) {
  var b = simulate(TYPES[id], 'best');
  var w = simulate(TYPES[id], 'worst');
  console.log(
    id.padEnd(6) + String(b.score).padStart(5) + '  ' + b.tier.label.padEnd(12) +
    String(w.score).padStart(5) + '  ' + w.tier.label
  );
  if (b.tier.key !== 'true') noTrue.push(id + '(' + b.score + ')');
  if (w.tier.key !== 'broken') noBad.push(id + '(' + w.score + ')');
  if (b.score >= M.RULES.max) capped.push(id);
});

console.log('');
if (noTrue.length) warn('有类型即使每场都选最优也拿不到真结局: ' + noTrue.join(', '));
if (noBad.length) warn('最差玩法走不到坏结局: ' + noBad.join(', '));
if (capped.length) warn('这些类型顶到 100 上限: ' + capped.join(', '));

console.log('\n=== 结果 ===');
if (errors.length) {
  console.log('错误 ' + errors.length + ' 条:');
  errors.forEach(function (e) { console.log('  x ' + e); });
} else {
  console.log('结构校验：全部通过');
}
if (warnings.length) {
  console.log('提示 ' + warnings.length + ' 条:');
  warnings.forEach(function (e) { console.log('  ! ' + e); });
}
process.exit(errors.length ? 1 : 0);
