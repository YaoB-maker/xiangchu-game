/* 玩法模拟：验证「选项乱序」是否真的打破了「永远点第一个」的规律
   用法： node tools/sim_random.js [每型次数]
   对照三种策略在各结局档位上的分布：
     first  = 永远点第一个选项
     random = 每场随便点
   乱序生效的话，first 的分布应当与 random 接近；乱序前 first ≈ 84% 拿最优。 */
global.window = {};
require('../js/data-core.js');
require('../js/data-nt.js');
require('../js/data-nf.js');
require('../js/data-sj.js');
require('../js/data-sp.js');

var M = global.window.MBTI;
var ids = Object.keys(M.TYPES);
var TIERS = ['broken', 'distant', 'friend', 'close', 'true'];
var N = Number(process.argv[2]) || 2000;

function delta(t, o, si) {
  if (o.landmine) return M.RULES.landminePenalty;
  var sum = 0;
  o.tags.forEach(function (tg) { sum += (t.weights[tg] || 0); });
  return Math.round((sum / o.tags.length) * M.RULES.scale * (M.RULES.sceneMultiplier[si] || 1));
}

function shuffle(n) {
  var a = [];
  for (var i = 0; i < n; i++) a.push(i);
  for (var j = n - 1; j > 0; j--) {
    var r = Math.floor(Math.random() * (j + 1));
    var tmp = a[j]; a[j] = a[r]; a[r] = tmp;
  }
  return a;
}

function play(t, strategy) {
  var score = M.RULES.start, doomed = false;
  for (var i = 0; i < 5; i++) {
    var s = t.scenes[i];
    var order = shuffle(s.options.length);
    var slot = strategy === 'first' ? 0 : Math.floor(Math.random() * s.options.length);
    var o = s.options[order[slot]];
    score = Math.max(M.RULES.min, Math.min(M.RULES.max, score + delta(t, o, i + 1)));
    if (o.landmine) doomed = true;
  }
  return M.tierFor(score, doomed).key;
}

function run(strategy) {
  var c = {};
  TIERS.forEach(function (k) { c[k] = 0; });
  var total = 0;
  ids.forEach(function (id) {
    for (var i = 0; i < N; i++) { c[play(M.TYPES[id], strategy)]++; total++; }
  });
  return { c: c, total: total };
}

function fmt(c, total) {
  return TIERS.map(function (k) { return (100 * c[k] / total).toFixed(1) + '%'; });
}

var rows = [['永远点第一个', run('first')], ['每场随机点', run('random')]];
console.log('每型模拟 ' + N + ' 次，单策略共 ' + rows[0][1].total + ' 次\n');
console.log('策略          关系破裂  点头之交  愿意靠近  深度关系  被真正理解');
rows.forEach(function (r) {
  var p = fmt(r[1].c, r[1].total);
  console.log(r[0].padEnd(12) + p.map(function (x) { return x.padStart(8); }).join('  '));
});
