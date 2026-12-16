/* 检查：结局页「关系状态」的来源，以及是否存在「档位=关系破裂 但 状态=正常」的矛盾
 *
 * 【结论 · 2026-10-09】原「关系状态」读的是 state.doomed 布尔量（只有 正常/已破裂 两值），
 * 与顶部五档徽章重复；且 5 个型（INTJ/INTP/ENTP/ISTJ/ESFP）在「好感度≤0 但没踩雷」时
 * 会出现「徽章=关系破裂、状态=正常」的自相矛盾。已把该项改为「他最后的心情」（moodFor）。
 * 本脚本保留作为该结论的复核手段：如果哪天「关系状态」又回来了，重跑它就能看到矛盾清单。 */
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

function sim(id, mode) {
  var t = TYPES[id];
  var R = M.RULES;
  M.currentWeights = t.weights;   /* calcDelta 依赖这个才有真实权重 */
  var score = R.start, doomed = false, landmineScene = -1;
  t.scenes.forEach(function (s, idx) {
    var si = idx + 1;
    var best = null, bestD = null;
    s.options.forEach(function (o) {
      var d = M.calcDelta(o, si);
      if (bestD === null || (mode === 'worst' ? d < bestD : d > bestD)) { bestD = d; best = o; }
    });
    score = Math.max(R.min, Math.min(R.max, score + M.calcDelta(best, si)));
    if (best.landmine) { doomed = true; if (landmineScene < 0) landmineScene = si; }
  });
  var tier = M.tierFor(score, doomed);
  return { score: score, doomed: doomed, landmineScene: landmineScene, tier: tier.key, label: tier.label };
}

console.log('类型    最差路线: 分数  踩雷?  档位          「关系状态」显示       矛盾?');
var conflicts = [];
Object.keys(TYPES).forEach(function (id) {
  var w = sim(id, 'worst');
  var shown = w.doomed ? '已破裂' : '正常';
  var contradictory = (w.tier === 'broken' && !w.doomed);
  if (contradictory) conflicts.push(id + '(分数' + w.score + ' 无雷区 但档位=关系破裂)');
  console.log(
    id.padEnd(6) + '          ' + String(w.score).padStart(4) + '  ' +
    (w.doomed ? '是(第' + w.landmineScene + '幕)' : '否  ') + '  ' +
    w.label.padEnd(12) + '  ' + shown.padEnd(10) +
    (contradictory ? '  ← 矛盾!' : '')
  );
});

console.log('\n是否所有「最优路线」的档位与状态都不矛盾：');
var okCount = 0, total = 0;
Object.keys(TYPES).forEach(function (id) {
  total++;
  var b = sim(id, 'best');
  if (!(b.tier === 'broken' && !b.doomed)) okCount++;
});
console.log('  ' + okCount + ' / ' + total + ' 型的最优路线无矛盾');

console.log('\n矛盾清单（档位=关系破裂，但状态显示「正常」）：');
console.log(conflicts.length ? '  ' + conflicts.join('\n  ') : '  无');
