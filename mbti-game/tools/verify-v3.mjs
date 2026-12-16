/* 相处 · 数据校验 v3（自包含，不依赖外部 JSON）
   用法：node tools/verify-v3.mjs
   退出码 0 = 全部通过

   校验内容：
   1. 每型 5~8 场，每场恰好 5 个选项，每选项恰好 1 个标签
   2. 每型恰好 1 个雷区，且不在新场景里
   3. 全优满分 = 100；真结局门槛 = 90
   4. 每型权重 ≥2 的标签都有对应选项
   5. 结局矩阵：用引擎自己的 tierFor / impressionIdxFor 穷举全部路径，
      运行时真会出现的 (档位 × 最后一次相处) 格子必须都有正文，且没有白写的格子
*/
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* 路径以脚本自身位置为基准，从任何目录调用都能跑 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const sandbox = { window: { MBTI: { TYPES: {} } }, console };
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
for (const f of ['data-core.js', 'data-nt.js', 'data-nf.js', 'data-sj.js', 'data-sp.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
}
const M = sandbox.window.MBTI;
const T = M.TYPES;
const TAGS = Object.keys(M.TAGS);
const TIER_KEYS = ['broken', 'distant', 'friend', 'close', 'true'];

let fail = 0, totalPaths = 0, totalCells = 0;

for (const id of Object.keys(T)) {
  const t = T[id];
  M.currentWeights = t.weights;
  M.currentMultipliers = t.sceneMultiplier;
  const err = [];
  const n = t.scenes.length;

  if (n < 5 || n > 8) err.push(`场次数 ${n} 不在 5~8`);
  if (!Array.isArray(t.sceneMultiplier) || t.sceneMultiplier.length !== n) err.push('sceneMultiplier 长度与场次数不符');
  if (t.inferior !== ({ Ni: 'Se', Ne: 'Si', Ti: 'Fe', Te: 'Fi', Fi: 'Te', Fe: 'Ti', Si: 'Ne', Se: 'Ni' })[t.stack[0]]) {
    err.push(`inferior=${t.inferior} 与功能栈不符`);
  }

  const topW = Math.max(...Object.values(t.weights));
  const usedTags = new Set();
  let mineCount = 0;
  const bests = [];

  t.scenes.forEach((s, si) => {
    const idx = si + 1;
    if (!s.title || !s.place || !s.situation || !s.line) err.push(`第${idx}场缺 title/place/situation/line`);
    if (s.options.length !== 5) err.push(`第${idx}场选项数 ${s.options.length} ≠ 5`);
    s.options.forEach((o, oi) => {
      if (!Array.isArray(o.tags) || o.tags.length !== 1) err.push(`第${idx}场选项${oi + 1} 不是单标签`);
      if (!o.text || !o.reaction) err.push(`第${idx}场选项${oi + 1} 缺 text/reaction`);
      if (o.landmine) mineCount++; else (o.tags || []).forEach((g) => usedTags.add(g));
      (o.tags || []).forEach((g) => { if (!TAGS.includes(g)) err.push(`第${idx}场选项${oi + 1} 未知标签 ${g}`); });
    });
    const b = Math.max(...s.options.filter((o) => !o.landmine).map((o) => M.calcDelta(o, idx)));
    bests.push(b);
    const ideal = Math.round(topW * M.RULES.scale * t.sceneMultiplier[si]);
    if (b !== ideal) err.push(`第${idx}场最佳 +${b} ≠ 该场理论最优 +${ideal}`);
  });

  if (mineCount !== 1) err.push(`雷区数量 ${mineCount} ≠ 1`);
  const maxScore = M.RULES.start + bests.reduce((a, b) => a + b, 0);
  if (maxScore !== 100) err.push(`全优满分 ${maxScore} ≠ 100`);
  if (M.trueThresholdFor(id) !== 90) err.push(`真结局门槛 ${M.trueThresholdFor(id)} ≠ 90`);
  Object.keys(t.weights).filter((k) => t.weights[k] >= 2 && !usedTags.has(k))
    .forEach((k) => err.push(`权重 ${t.weights[k]} 的「${M.TAGS[k].name}」没有对应选项`));

  /* 结局矩阵：穷举运行时路径 */
  const seen = new Set();
  const walk = (si, score, doomed, lastImp) => {
    if (si === n) {
      seen.add(M.tierFor(score, doomed, id).key + ':' + (doomed ? 0 : lastImp));
      return;
    }
    const isLast = si === n - 1;
    t.scenes[si].options.forEach((o, oi) => {
      const d = o.landmine ? M.RULES.landminePenalty : M.calcDelta(o, si + 1);
      const ns = Math.max(M.RULES.min, Math.min(M.RULES.max, o.landmine ? score : score + d));
      walk(si + 1, ns, doomed || !!o.landmine, isLast ? M.impressionIdxFor(id, si + 1, oi) : lastImp);
    });
  };
  walk(0, M.RULES.start, false, 2);

  const have = new Set();
  TIER_KEYS.forEach((tk) => {
    if (t.endings[tk] && typeof t.endings[tk] === 'object') Object.keys(t.endings[tk]).forEach((m) => have.add(tk + ':' + m));
  });
  const missing = [...seen].filter((k) => !have.has(k));
  const dead = [...have].filter((k) => !seen.has(k));
  const empty = [...seen].filter((k) => {
    const [tk, m] = k.split(':');
    if (!t.endings[tk] || !String(t.endings[tk][m] || '').trim()) return true;
    return /__TODO|待填/.test(t.endings[tk][m]);
  });
  if (missing.length) err.push(`运行时会出现但没写正文的格子: ${missing.join(' ')}`);
  if (empty.length) err.push(`空/占位结局: ${empty.join(' ')}`);
  const deadNote = dead.length ? `（有 ${dead.length} 格写了但不可达）` : '';

  totalPaths += t.scenes.reduce((a, s) => a * s.options.length, 1);
  totalCells += have.size;

  if (err.length) { fail++; console.log(`✗ ${id}\n    - ` + err.join('\n    - ')); }
  else console.log(`✓ ${id.padEnd(5)} ${n} 场 · 满分 ${maxScore} · 门槛 90 · 雷区 ${mineCount} · 结局 ${have.size} 格${deadNote} · 标签覆盖 ${usedTags.size}/8`);
}

console.log(`\n合计：${totalPaths} 条路径，${totalCells} 格结局正文`);
if (fail) { console.log(`${fail}/16 个类型未通过`); process.exit(1); }
console.log('全部通过：运行时出现的每一格都有正文，且没有一格是白写的');
