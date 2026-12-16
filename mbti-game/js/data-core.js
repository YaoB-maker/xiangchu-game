/* 数据内核：行为标签、分组、结局档位、好感度计算规则
   ------------------------------------------------------------------
   2026-10-10 第二次改版：
   - 每个类型有自己的场次数（5~8 场，难的给更多场），但「全优」都正好打到 100 分；
   - 每场的分值由该型自己的 sceneMultiplier 数组决定（不再是全局固定倍率表）；
   - 结局从「5 档」变成「5 档 × 5 种最后一次相处」的矩阵，只写数学上真正可达的格子；
   - 真结局门槛 = 满分 × 0.90 = 90 分（必须接近全优）。
*/
window.MBTI = window.MBTI || {};
window.MBTI.TYPES = window.MBTI.TYPES || {};

/* 八个行为标签 —— 玩家每一句话都会被拆解成这些标签 */
window.MBTI.TAGS = {
  empathy:    { key: 'empathy',    name: '共情', short: '共', desc: '回应情绪、安抚、照顾感受' },
  analysis:   { key: 'analysis',   name: '拆解', short: '拆', desc: '理性分析、指出问题结构' },
  drive:      { key: 'drive',      name: '推进', short: '推', desc: '直奔方案、推动进展' },
  validate:   { key: 'validate',   name: '认同', short: '认', desc: '肯定他的内心、独特与梦想' },
  practical:  { key: 'practical',  name: '务实', short: '实', desc: '具体安排、可靠细节、经验' },
  ideate:     { key: 'ideate',     name: '共创', short: '创', desc: '脑洞、新角度、一起发散' },
  experience: { key: 'experience', name: '体验', short: '体', desc: '一起玩、吃喝、行动、感官' },
  space:      { key: 'space',      name: '留白', short: '空', desc: '给空间、不强求表态' }
};

/* 四大群体 */
window.MBTI.GROUPS = {
  NT: { name: '分析家', color: '#4A3FA6', soft: '#EEEDFE', desc: '逻辑与可能性驱动' },
  NF: { name: '外交家', color: '#0B6049', soft: '#E1F5EE', desc: '价值与意义驱动' },
  SJ: { name: '守卫者', color: '#14508D', soft: '#E6F1FB', desc: '秩序与责任驱动' },
  SP: { name: '探险家', color: '#8A5510', soft: '#FAEEDA', desc: '体验与行动驱动' }
};

/* 好感度规则 */
window.MBTI.RULES = {
  start: 10,
  freeStart: 20,
  min: -50,
  max: 100,
  landminePenalty: -15,
  /* 单次得分 = 标签权重均值 × 4 × 该场倍率 */
  scale: 4,
  /* 旧字段：仅作为「该型没有自带 sceneMultiplier 时」的兜底，勿删 */
  sceneMultiplier: { 1: 1.0, 2: 1.0, 3: 1.0, 4: 1.5, 5: 1.5 }
};

/* 结局档位：按最终好感度划段（满分 100）
   全优 = 100 分；真结局门槛 = 100 × 0.90 = 90，误一次基本就掉出去了。 */
window.MBTI.ENDING_TIERS = {
  broken:  { key: 'broken',  label: '关系破裂',     color: '#A32D2D', soft: '#FCEBEB' },
  distant: { key: 'distant', label: '点头之交',     color: '#706F69', soft: '#F1EFE8' },
  friend:  { key: 'friend',  label: '愿意让你靠近', color: '#14508D', soft: '#E6F1FB' },
  close:   { key: 'close',   label: '深度关系',     color: '#4A3FA6', soft: '#EEEDFE' },
  true:    { key: 'true',    label: '被真正理解',   color: '#0B6049', soft: '#E1F5EE' }
};

/* 档位分界：score <= max 即落在该档 */
window.MBTI.TIER_CUTS = [
  { key: 'broken', max: 0 },
  { key: 'distant', max: 25 },
  { key: 'friend', max: 55 },
  { key: 'close', max: 89 },
  { key: 'true', max: Infinity }
];

/* 真结局门槛 = 该型满分 × TRUE_RATIO */
window.MBTI.TRUE_RATIO = 0.90;

/* 该型「每场都选最优」时的理论满分（雷区不计入） */
window.MBTI.maxScoreFor = function (typeId) {
  if (!this._maxCache) this._maxCache = {};
  if (this._maxCache[typeId] !== undefined) return this._maxCache[typeId];
  var t = this.TYPES[typeId];
  if (!t || !t.scenes) return null;
  var w = t.weights || {};
  var total = this.RULES.start;
  for (var i = 0; i < t.scenes.length; i++) {
    var mult = (t.sceneMultiplier && t.sceneMultiplier[i] != null)
      ? t.sceneMultiplier[i]
      : (this.RULES.sceneMultiplier[i + 1] || 1.0);
    var best = -Infinity;
    var opts = t.scenes[i].options || [];
    for (var j = 0; j < opts.length; j++) {
      if (opts[j].landmine) continue;
      var tags = opts[j].tags || [];
      if (!tags.length) continue;
      var sum = 0;
      for (var k = 0; k < tags.length; k++) sum += (w[tags[k]] || 0);
      best = Math.max(best, Math.round(sum / tags.length * this.RULES.scale * mult));
    }
    if (best > -Infinity) total += best;
  }
  this._maxCache[typeId] = total;
  return total;
};

window.MBTI.trueThresholdFor = function (typeId) {
  var max = typeId ? this.maxScoreFor(typeId) : null;
  if (!max) return 90;
  return Math.round(max * this.TRUE_RATIO);
};

/* 计算某个选项的好感度变化。
   倍率来自当前正在玩的类型（engine 会把 t.sceneMultiplier 塞进 currentMultipliers）。 */
window.MBTI.calcDelta = function (option, sceneIndex) {
  var weights = this.currentWeights || {};
  var tags = option.tags || [];
  if (!tags.length) return 0;
  var sum = 0;
  for (var i = 0; i < tags.length; i++) sum += (weights[tags[i]] || 0);
  var avg = sum / tags.length;
  var table = this.currentMultipliers;
  var mult;
  if (table && table[sceneIndex - 1] != null) mult = table[sceneIndex - 1];
  else mult = this.RULES.sceneMultiplier[sceneIndex] || 1.0;
  return Math.round(avg * this.RULES.scale * mult);
};

/* ---------------- 结局的两个轴 ----------------
   轴 1「档位」：这段关系最终走到哪里（只看最终好感度）。
   轴 2「最后一次相处」：你最后那句话，在他所有可能的反应里落在第几档。
       之所以不让它由好感度推导：两个都是分数的单调函数时，5×5 矩阵里最多只有 9 格会出现。
       走「最后一次相处」这条路，20~24 格才是真正可达的（reachable.json 是穷举结果）。 */
window.MBTI.LAST_IMPRESSION = [
  { idx: 0, label: '他把门关上了',     color: '#A32D2D' },
  { idx: 1, label: '他客气了一下',     color: '#706F69' },
  { idx: 2, label: '他没什么变化',     color: '#14508D' },
  { idx: 3, label: '他往你这边靠了一点', color: '#4A3FA6' },
  { idx: 4, label: '他被说中了',       color: '#0B6049' }
];

/* 由「最后一场 5 个选项的 delta 排序」推出最后一次相处的档位
   chosen = 原始索引；landmine 恒为最低档 */
window.MBTI.impressionIdxFor = function (typeId, sceneIndex, chosen) {
  var t = this.TYPES[typeId];
  if (!t || !t.scenes) return 2;
  var scene = t.scenes[sceneIndex - 1];
  if (!scene) return 2;
  if (scene.options[chosen] && scene.options[chosen].landmine) return 0;
  var prevW = this.currentWeights, prevM = this.currentMultipliers;
  this.currentWeights = t.weights;
  this.currentMultipliers = t.sceneMultiplier;
  var deltas = scene.options.map(function (o, i) {
    return { i: i, d: o.landmine ? -1e9 : window.MBTI.calcDelta(o, sceneIndex) };
  });
  this.currentWeights = prevW; this.currentMultipliers = prevM;
  deltas.sort(function (a, b) { return b.d - a.d || a.i - b.i; });
  var rank = deltas.findIndex(function (x) { return x.i === chosen; });
  if (rank < 0) rank = 2;
  return Math.max(0, Math.min(4, 4 - rank));
};

/* 自由对话模式没有「选项」，用最后一轮的增减幅度换算同一套档位
   （模型 delta 的声明范围是 −12 ~ 10） */
window.MBTI.impressionFromDelta = function (delta) {
  if (delta >= 7) return 4;
  if (delta >= 3) return 3;
  if (delta >= 0) return 2;
  if (delta >= -4) return 1;
  return 0;
};

/* 好感度隐藏时 HUD 显示的心情档位（0~100 新尺度重定） */
window.MBTI.MOODS = [
  { max: 0,   label: '疏离', color: '#A32D2D' },
  { max: 20,  label: '客气', color: '#706F69' },
  { max: 45,  label: '放松', color: '#14508D' },
  { max: 75,  label: '亲近', color: '#4A3FA6' },
  { max: 999, label: '依恋', color: '#0B6049' }
];

window.MBTI.moodFor = function (score) {
  for (var i = 0; i < this.MOODS.length; i++) {
    if (score <= this.MOODS[i].max) return this.MOODS[i];
  }
  return this.MOODS[this.MOODS.length - 1];
};

/* 结局页专用：关系已被判定破裂时，他最后的心情锁最低档「疏离」。
   （雷区固定 −15，分数完全可能仍然很高，照分数取心情就会出现「关系破裂 + 亲近」的自相矛盾。） */
window.MBTI.endMoodFor = function (score, doomed) {
  if (doomed) return this.MOODS[0];
  return this.moodFor(score);
};

/* 结局判定 */
window.MBTI.tierFor = function (score, doomed, typeId) {
  var E = this.ENDING_TIERS;
  if (doomed || score <= 0) return E.broken;
  var thr = this.trueThresholdFor(typeId);
  if (score >= thr) return E.true;
  if (score <= 25) return E.distant;
  if (score <= 55) return E.friend;
  return E.close;
};

/* 取某型某档位在某个「最后一次相处」下的结局正文。
   只写可达格子；万一取不到（数据缺失），回退到该档位最近的已有格子，保证不会白屏。 */
window.MBTI.endingTextFor = function (typeId, tierKey, impIdx) {
  var t = this.TYPES[typeId];
  if (!t || !t.endings) return '';
  var box = t.endings[tierKey];
  if (!box) return '';
  if (typeof box === 'string') return box;      /* 兼容旧格式 */
  if (box[impIdx]) return box[impIdx];
  var keys = Object.keys(box).map(Number).sort(function (a, b) {
    return Math.abs(a - impIdx) - Math.abs(b - impIdx);
  });
  return keys.length ? box[keys[0]] : '';
};
