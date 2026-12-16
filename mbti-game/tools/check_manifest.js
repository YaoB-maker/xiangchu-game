/* 立绘 manifest 完整性检查：条目数 / 文件是否存在 / 必填字段
   用法： node tools/check_manifest.js   （退出码非 0 表示有问题）
*/
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
var sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/portraits.js'), 'utf8'), sandbox);

var P = sandbox.window.MBTI.PORTRAITS || {};
var keys = Object.keys(P);
var problems = [];
var moodCount = 0;

keys.forEach(function (k) {
  var e = P[k];
  if (!e.base) problems.push(k + ': 缺 base');
  if (!e.face) problems.push(k + ': 缺 face');
  ['base', 'face'].forEach(function (f) {
    if (e[f] && !fs.existsSync(path.join(ROOT, e[f]))) problems.push(k + ': 文件不存在 ' + e[f]);
  });
  if (!/^[A-Z]{4}_[mf]$/.test(k)) problems.push(k + ': 命名不符合 {TYPE}_{m|f}');
  /* 表情差分（可选）：cold/warm 成对出现，各自要有 pos，文件要存在 */
  ['cold', 'warm'].forEach(function (m) {
    if (!e[m]) return;
    moodCount++;
    if (!e[m + 'Pos']) problems.push(k + ': 有 ' + m + ' 图但缺 ' + m + 'Pos');
    if (!fs.existsSync(path.join(ROOT, e[m]))) problems.push(k + ': 文件不存在 ' + e[m]);
  });
  if (e.cold && !e.warm) problems.push(k + ': 只有 cold 没有 warm（差分应成对）');
  if (e.warm && !e.cold) problems.push(k + ': 只有 warm 没有 cold（差分应成对）');
});

console.log('manifest 条目: ' + keys.length + '（完整 16 型 × 男女 = 32）');
console.log('已登记表情差分: ' + moodCount + ' / 64 张');
console.log('已登记: ' + keys.join(' '));
if (problems.length) {
  console.log('发现 ' + problems.length + ' 个问题:');
  problems.forEach(function (p) { console.log('  x ' + p); });
  process.exit(1);
}
console.log('manifest 检查通过，文件全部存在');
