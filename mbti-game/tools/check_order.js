/* 统计：每个场景里「最优选项」出现在第几位
   用途：验证「正确答案总在第一个、玩家轻易能摸出规律」这个问题是否存在 */
global.window = {};
require('../js/data-core.js');
require('../js/data-nt.js');
require('../js/data-nf.js');
require('../js/data-sj.js');
require('../js/data-sp.js');

var M = global.window.MBTI;
var ids = Object.keys(M.TYPES);

function bestIdx(t, s, si) {
  var best = 0, bv = null;
  var ctx = { currentWeights: t.weights, RULES: M.RULES };
  s.options.forEach(function (o, i) {
    var d = M.calcDelta.call(ctx, o, si);
    if (bv === null || d > bv) { bv = d; best = i; }
  });
  return best;
}

var dist = {}, questPos = {};
var total = 0, qtotal = 0, optCount = {};

ids.forEach(function (id) {
  var t = M.TYPES[id];
  optCount[t.scenes[0].options.length] = (optCount[t.scenes[0].options.length] || 0) + 1;
  t.scenes.forEach(function (s, idx) {
    var b = bestIdx(t, s, idx + 1);
    dist[b] = (dist[b] || 0) + 1;
    total++;
    if (s.quest) {
      s.options.forEach(function (o, i) {
        if (o.tags.indexOf(s.quest.tag) >= 0) { questPos[i] = (questPos[i] || 0) + 1; qtotal++; }
      });
    }
  });
});

console.log('场景总数: ' + total + '（每场景选项数: ' + JSON.stringify(optCount) + '）');
console.log('');
console.log('【好感度最高选项】的位置分布:');
Object.keys(dist).sort().forEach(function (i) {
  console.log('  第 ' + (+i + 1) + ' 位: ' + dist[i] + ' 次  (' + (100 * dist[i] / total).toFixed(0) + '%)');
});
console.log('');
console.log('【任务命中选项】共 ' + qtotal + ' 个，位置分布:');
Object.keys(questPos).sort().forEach(function (i) {
  console.log('  第 ' + (+i + 1) + ' 位: ' + questPos[i] + ' 次  (' + (100 * questPos[i] / qtotal).toFixed(0) + '%)');
});
