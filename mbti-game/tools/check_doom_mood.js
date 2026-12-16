/* 检查：踩雷（doomed）之后，「他最后的心情」与「关系破裂」徽章会不会打架
 *
 * 背景：landmine 是固定 -15 且永久锁死结局档位（tierFor 里 doomed 优先）。
 * 所以分数完全可以在踩雷后仍很高 → moodFor 给出「放松/亲近/依恋」，
 * 而徽章写「关系破裂」。本脚本量化这种情况对各型的可达性。
 *
 * 玩法：在某一幕踩雷，其余四幕都挑最优选项（最有利的情形）。
 */
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
var sandbox = { window: {}, console: console, Math: Math, Object: Object, JSON: JSON };
sandbox.window.MBTI = {};
vm.createContext(sandbox);
['js/data-core.js', 'js/data-nt.js', 'js/data-nf.js', 'js/data-sj.js', 'js/data-sp.js'].forEach(function (rel) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
});
var M = sandbox.window.MBTI;
var TYPES = M.TYPES;

function best(o, si) { return M.calcDelta(o, si); }

function scoreIfDoomedAt(t, mineScene) {
  var R = M.RULES;
  M.currentWeights = t.weights;
  var score = R.start;
  t.scenes.forEach(function (s, idx) {
    var si = idx + 1;
    if (si === mineScene) {
      var mine = null;
      s.options.forEach(function (o) { if (o.landmine && !mine) mine = o; });
      if (!mine) return;                       /* 这一幕没有雷区选项 */
      score += R.landminePenalty;
    } else {
      var b = null, bd = null;
      s.options.forEach(function (o) {
        var d = best(o, si);
        if (bd === null || d > bd) { bd = d; b = o; }
      });
      score += bd;
    }
    score = Math.max(R.min, Math.min(R.max, score));
  });
  return score;
}

console.log('踩雷后「理论最高分」（其余四幕都走最优）→ 结局页会显示什么心情');
console.log('类型    最高分  按分数会是  实际显示(踩雷后)  一致?');
var bad = [];
Object.keys(TYPES).forEach(function (id) {
  var t = TYPES[id];
  var bestScore = -999, bestScene = -1;
  for (var k = 1; k <= 5; k++) {
    if (!t.scenes[k - 1].options.some(function (o) { return o.landmine; })) continue;
    var sc = scoreIfDoomedAt(t, k);
    if (sc > bestScore) { bestScore = sc; bestScene = k; }
  }
  if (bestScene < 0) {
    console.log(id.padEnd(6) + '  （无雷区选项）');
    return;
  }
  var byScore = M.moodFor(bestScore).label;
  var shown = M.endMoodFor(bestScore, true).label;   /* 踩雷后结局页实际用的 */
  var ok = shown === '疏离' && M.tierFor(bestScore, true).key === 'broken';
  if (!ok) bad.push(id + '(' + bestScore + ' → ' + shown + ')');
  console.log(
    id.padEnd(6) + String(bestScore).padStart(5) + '  ' + byScore.padEnd(10) +
    '  ' + shown.padEnd(14) + (ok ? '✅' : '❌') + '   (第' + bestScene + '幕踩雷)'
  );
});

console.log('\n踩雷后仍显示「放松/亲近/依恋」（即与关系破裂打架）的型：');
console.log(bad.length ? '  ❌ ' + bad.join(', ') : '  无 —— 16/16 全部锁「疏离」');

/* 反向护栏：没踩雷时不能误锁 */
var leak = [];
Object.keys(TYPES).forEach(function (id) {
  var t = TYPES[id];
  M.currentWeights = t.weights;
  var b = 0, bd = null;
  t.scenes.forEach(function (s, idx) {
    s.options.forEach(function (o) {
      var d = M.calcDelta(o, idx + 1);
      if ((bd === null || d > bd) && !o.landmine) { bd = d; b = o; }
    });
  });
  [0, 10, 25, 45, 70].forEach(function (s) {
    if (M.endMoodFor(s, false).label !== M.moodFor(s).label) leak.push(id + '@' + s);
  });
});
console.log('\n未踩雷时被误锁的检查：' + (leak.length ? '❌ ' + leak.join(', ') : '无 —— 未踩雷一律按分数取心情'));

console.log('\n各档心情门槛（供对照）：' + M.MOODS.map(function (m) {
  return (m.label + '<=' + m.max);
}).join('  '));
