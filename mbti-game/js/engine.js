/* 引擎：状态机 + 好感度结算 + 存档 */
(function () {
  'use strict';

  var T = window.MBTI.TYPES;
  var R = window.MBTI.RULES;
  var G = window.MBTI.GROUPS;
  var TAGS = window.MBTI.TAGS;
  var LS_PREFS = 'mbti_prefs_v1';
  var LS_SAVE = 'mbti_save_v1';

  /* 场次不再固定：每个类型 5~8 场，难的给更多轮次（见 build-spec2.txt）。
     全优总分一律 100，真结局门槛 90。 */
  function sceneCount(typeId) {
    var t = T[typeId];
    return (t && t.scenes) ? t.scenes.length : 5;
  }
  function currentSceneCount() { return state ? sceneCount(state.typeId) : 5; }

  var state = null;
  var prefs = loadPrefs();

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- 立绘（降级式：有图用图，没图退回首字占位） ---------------- */
  function portraitOf(typeId, gender) {
    var P = window.MBTI.PORTRAITS || {};
    return P[typeId + '_' + gender] || null;
  }
  /* 心情 → 档位键：真差分图用（有 cold/warm 图就换图）；同时给滤镜兜底用 */
  function moodKeyOf(score) {
    var label = window.MBTI.moodFor(score).label;
    if (label === '疏离' || label === '客气') return 'cold';
    if (label === '亲近' || label === '依恋') return 'warm';
    return null;
  }
  /* 心情 → 立绘滤镜档（只在没有真差分图时兜底用） */
  function moodClass(score) {
    var k = moodKeyOf(score);
    return k ? ' mood-' + k : '';
  }
  /* 取某心情档的头图：有真差分图用差分图，没有则退回 base */
  function heroPic(typeId, gender, key) {
    var p = portraitOf(typeId, gender);
    if (!p || !p.base) return null;
    if (key && p[key]) return { src: p[key], pos: p[key + 'Pos'] || p.pos, real: true };
    return { src: p.base, pos: p.pos || '', real: false };
  }

  /* 心情三张图（base/cold/warm）的构图并不一样——i2i 差分必然整张重绘。
     所以「换心情」不能直接把 src 改掉：那会让头图当场跳成另一张，看起来像 bug；
     慢网下新图没到还会闪白。这里做两件事：
       1) preloadMoods：进场景时先把该角色的 cold/warm 拉进缓存（约 180KB）；
       2) swapHeroImage：用一层覆盖图淡入，淡完再替换底层 src，全程不出现空帧。 */
  var _preloaded = {};
  function preloadMoods(typeId, gender) {
    var k = typeId + '_' + gender;
    if (_preloaded[k]) return;
    _preloaded[k] = true;
    var p = portraitOf(typeId, gender);
    if (!p) return;
    ['cold', 'warm'].forEach(function (mood) {
      if (!p[mood]) return;
      var im = new Image();
      im.decoding = 'async';
      im.src = p[mood];
    });
  }

  function swapHeroImage(hero, img, pic) {
    if (!hero || !img || !pic || !pic.src) return;
    if (img.getAttribute('src') === pic.src) {
      if (pic.pos) img.style.objectPosition = pic.pos;
      return;
    }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {                      /* 尊重「减少动态效果」：直接换，不淡入 */
      img.src = pic.src;
      if (pic.pos) img.style.objectPosition = pic.pos;
      return;
    }
    var prev = hero.querySelector('.hero-overlay');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    var overlay = document.createElement('img');
    overlay.className = 'hero-overlay';
    overlay.alt = '';
    overlay.decoding = 'async';
    if (pic.pos) overlay.style.objectPosition = pic.pos;
    hero.appendChild(overlay);

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      img.src = pic.src;
      if (pic.pos) img.style.objectPosition = pic.pos;
    }
    function start() {
      requestAnimationFrame(function () { overlay.classList.add('in'); });
      setTimeout(finish, 500);         /* 兜底：transition 没触发也要收尾 */
    }
    overlay.addEventListener('transitionend', finish, { once: true });
    overlay.addEventListener('error', finish, { once: true });
    overlay.addEventListener('load', start, { once: true });
    overlay.src = pic.src;
    if (overlay.complete) start();     /* 已缓存：立即开始淡入 */
  }
  /* 圆形头像位（序章 / 性别卡 / 结局卡）。图片 404 时 onerror 加 no-img 退回首字 */
  function avatarHTML(typeId, gender, name, extraCls, moodCls) {
    var p = portraitOf(typeId, gender);
    var gd = G[T[typeId].group];
    var cls = 'avatar-frame' + (extraCls ? ' ' + extraCls : '') + (moodCls || '') + (p && p.face ? '' : ' no-img');
    var img = p && p.face
      ? '<img src="' + p.face + '" alt="' + esc(name) + '" loading="lazy" decoding="async" onerror="this.parentNode.classList.add(\'no-img\')">'
      : '';
    return '<span class="' + cls + '" style="background:' + gd.soft + ';color:' + gd.color + '">'
      + img + '<span class="avatar-fallback">' + esc(name.charAt(0)) + '</span></span>';
  }
  /* 场景头图位。base 缺失或 404 时退回整块「群体配色 + 首字」占位；
     差分图 404 时退回 base（data-fallback） */
  function heroHTML(typeId, gender, name, moodCls, moodKey) {
    var p = portraitOf(typeId, gender);
    var gd = G[T[typeId].group];
    var pic = heroPic(typeId, gender, moodKey);
    var hasImg = !!(pic && pic.src);
    var img = hasImg
      ? '<img src="' + pic.src + '" alt="' + esc(name) + '" decoding="async"'
        + ' data-fallback="' + (p.base || '') + '"'
        + (pic.pos ? ' style="object-position:' + pic.pos + '"' : '')
        + ' onerror="var f=this.getAttribute(\'data-fallback\');if(f&&this.src.indexOf(f.split(\'/\').pop())<0){this.src=f;}else{this.parentNode.classList.add(\'no-img\')}">'
      : '';
    /* 用了真差分图就不叠加滤镜；退回 base 时才用滤镜表达心情 */
    var filterCls = (hasImg && !pic.real) ? (moodCls || '') : '';
    return '<div class="scene-hero' + (hasImg ? '' : ' no-img') + filterCls + '"'
      + ' style="background:' + gd.soft + ';color:' + gd.color + '">'
      + img + '<span class="avatar-fallback">' + esc(name.charAt(0)) + '</span></div>';
  }

  function showScreen(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove('is-active');
    $(id).classList.add('is-active');
    window.scrollTo(0, 0);
  }

  /* 页内确认条 —— 刻意不用原生 confirm()/alert()。
     在嵌入预览、sandbox iframe（未开 allow-modals）里，原生 modal 会被浏览器
     静默忽略且恒返回 false，按钮点了毫无反应。自绘一条固定在底部的确认条，
     任何环境都可靠，也更好看。

     2026-10-10 修正三处：
     - 取消键文案原本恒为「继续」，在「放弃并回设置」的语境里有歧义 → 改「取消」；
     - 确认键用 .danger（红）而不是主按钮样式，避免默认把手指引向破坏性操作；
     - 补 Esc 关闭、role="dialog"、aria-modal，并把焦点移进确认条。 */
  function askConfirm(msg, okText, onOk, opts) {
    var o = opts || {};
    var old = document.querySelector('.confirm-bar');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var prevFocus = document.activeElement;
    var bar = document.createElement('div');
    bar.className = 'confirm-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-modal', 'true');
    bar.setAttribute('aria-label', msg);
    bar.innerHTML = '<div class="cb-inner">'
      + '<span class="cb-msg" id="cbMsg">' + esc(msg) + '</span>'
      + '<button class="ghost-btn" id="cbCancel">' + esc(o.cancelText || '取消') + '</button>'
      + '<button class="primary-btn' + (o.danger ? ' danger' : '') + '" id="cbOk">' + esc(okText || '确定') + '</button>'
      + '</div>';
    document.body.appendChild(bar);
    function close() {
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      document.removeEventListener('keydown', onKey, true);
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) {} }
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }
    bar.querySelector('#cbCancel').addEventListener('click', close);
    bar.querySelector('#cbOk').addEventListener('click', function () { close(); onOk(); });
    document.addEventListener('keydown', onKey, true);
    bar.querySelector('#cbCancel').focus();
    return bar;
  }

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(LS_PREFS)) || {}; }
    catch (e) { return {}; }
  }
  function savePrefs() {
    try { localStorage.setItem(LS_PREFS, JSON.stringify(prefs)); } catch (e) {}
  }
  function readSave() {
    try { return JSON.parse(localStorage.getItem(LS_SAVE)); } catch (e) { return null; }
  }
  function writeSave() {
    try { localStorage.setItem(LS_SAVE, JSON.stringify(state)); } catch (e) {}
  }
  function clearSave() {
    try { localStorage.removeItem(LS_SAVE); } catch (e) {}
  }

  /* ---------------- 标题页 ---------------- */
  function renderTitle() {
    var s = readSave();
    var btn = $('continueBtn');
    var freeBtn2 = $('continueFreeBtn');
    var free = (window.MBTI.free && window.MBTI.free.peek) ? window.MBTI.free.peek() : null;
    /* 剧本模式存档 */
    if (s && T[s.typeId]) {
      btn.style.display = '';
      btn.textContent = '继续上次：' + (s.gender === 'm' ? T[s.typeId].maleName : T[s.typeId].femaleName);
    } else {
      btn.style.display = 'none';
    }
    /* 自由对话模式存档 —— 与剧本模式各占一个按钮，
       否则两个存档同时存在时，后者的进度在标题页完全没有入口。 */
    if (freeBtn2) {
      if (free && T[free.typeId]) {
        freeBtn2.style.display = '';
        freeBtn2.textContent = '继续上次的对话：'
          + (free.gender === 'm' ? T[free.typeId].maleName : T[free.typeId].femaleName)
          + '（第 ' + (free.round || 0) + ' 轮）';
      } else {
        freeBtn2.style.display = 'none';
      }
    }
    $('prefNumbersLabel').textContent = prefs.showNumbers ? '已开启（显示数值）' : '已关闭（只用表情和语气暗示）';
    var pnb = $('prefNumbersBtn');
    if (pnb) {
      pnb.setAttribute('aria-pressed', prefs.showNumbers ? 'true' : 'false');
      pnb.setAttribute('aria-label', '切换好感度数值显示，当前' + (prefs.showNumbers ? '已开启' : '已关闭'));
    }
    showScreen('screen-title');
  }

  /* ---------------- 选角页 ---------------- */
  /* mode: 'script' = 剧本模式（默认）；'free' = 自由对话模式（大模型扮演，见 freechat.js）
     两个模式共用选角页与性别页，靠 mode 决定「开始」按钮走向哪条流程。 */
  function renderSelect(mode) {
    pendingMode = (mode === 'free') ? 'free' : 'script';
    var sub = $('selectSub');
    if (sub) {
      sub.textContent = pendingMode === 'free'
        ? '四个人格群体，共 16 个类型。选定的这个人，接下来会由大模型扮演——你说什么，他就怎么回。'
        : '四个人格群体，共 16 个类型。每个类型都有男、女两个版本。';
    }
    var groups = { NT: [], NF: [], SJ: [], SP: [] };
    Object.keys(T).forEach(function (k) { groups[T[k].group].push(T[k]); });
    var html = '';
    ['NT', 'NF', 'SJ', 'SP'].forEach(function (g) {
      var gd = G[g];
      html += '<div class="group-block">';
      html += '<div class="group-head"><span class="group-chip" style="background:' + gd.soft + ';color:' + gd.color + '">' + esc(gd.name) + ' · ' + esc(gd.desc) + '</span></div>';
      html += '<div class="type-grid">';
      groups[g].forEach(function (t) {
        html += '<button class="type-card" data-type="' + t.id + '" style="--c:' + gd.color + ';--s:' + gd.soft + '">'
          + '<span class="tc-code">' + t.id + '</span>'
          + '<span class="tc-name">' + esc(t.name) + '</span>'
          + '<span class="tc-stack">' + t.stack.join(' · ') + '</span>'
          + '<span class="tc-line">' + esc(t.tagline) + '</span>'
          + '</button>';
      });
      html += '</div></div>';
    });
    $('typeGridWrap').innerHTML = html;
    var cards = $('typeGridWrap').querySelectorAll('.type-card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener('click', function () { renderGender(this.getAttribute('data-type')); });
    }
    showScreen('screen-select');
  }

  /* ---------------- 性别选择 ---------------- */
  var pendingType = null;
  var pendingMode = 'script';
  function renderGender(typeId) {
    pendingType = typeId;
    var t = T[typeId];
    var gd = G[t.group];
    $('genderHead').innerHTML = '<span class="gc-code" style="color:' + gd.color + '">' + t.id + '</span>'
      + '<h2>' + esc(t.name) + '</h2>'
      + '<p class="gc-stack">' + t.stack.join(' → ') + '</p>'
      + '<p class="gc-note">' + esc(t.stackNote) + '</p>'
      + '<p class="gc-note muted">这条线有 <strong>' + t.scenes.length + ' 次相处</strong>——越难靠近的人，能给的机会越多。全优满分 100，'
      + '走到「被真正理解」需要 ' + window.MBTI.trueThresholdFor(typeId) + ' 分。</p>';
    $('gNameM').textContent = t.maleName;
    $('gNameF').textContent = t.femaleName;
    $('gAvatarM').innerHTML = avatarHTML(typeId, 'm', t.maleName, 'gender-avatar');
    $('gAvatarF').innerHTML = avatarHTML(typeId, 'f', t.femaleName, 'gender-avatar');
    showScreen('screen-gender');
  }

  /* ---------------- 序章 ---------------- */
  function startGame(typeId, gender) {
    var t = T[typeId];
    state = {
      typeId: typeId,
      gender: gender,
      sceneIndex: 1,
      score: R.start,
      doomed: false,
      log: [],
      tagCount: {},
      picked: null,
      order: null          /* 本场景的选项显示顺序（乱序），见 optionsOrder() */
    };
    window.MBTI.currentWeights = t.weights;
    window.MBTI.currentMultipliers = t.sceneMultiplier;
    writeSave();
    renderIntro();
  }

  function renderIntro() {
    var t = T[state.typeId];
    var gd = G[t.group];
    var name = state.gender === 'm' ? t.maleName : t.femaleName;
    var optCount = (t.scenes[0].options || []).length;
    $('introWrap').innerHTML =
      avatarHTML(state.typeId, state.gender, name, 'intro-avatar')
      + '<h2 class="intro-name" style="color:' + gd.color + '">' + esc(name) + '</h2>'
      + '<p class="intro-code">' + t.id + '　' + esc(t.name) + '　|　' + t.stack.join(' · ') + '</p>'
      + '<p class="intro-note">' + esc(t.stackNote) + '</p>'
      + '<div class="intro-rule">'
      + '<p>这条线有 <strong>' + t.scenes.length + ' 次相处的机会</strong>（越难靠近的人，机会越多）。每次相处给你 <strong>' + optCount + ' 个选项</strong>，每个选项只对应<strong>一个行为标签</strong>（共情 / 拆解 / 推进 / 认同 / 务实 / 共创 / 体验 / 留白），再对照他的偏好结算好感度。</p>'
      + '<p>全优满分 <strong>100</strong>，但「被真正理解」的门槛是 <strong>' + window.MBTI.trueThresholdFor(state.typeId) + ' 分</strong>——几乎没有走错一步的余地。</p>'
      + '<p>好感度为负、或踩中他的<strong>劣势功能雷区</strong>，这段关系就会破裂。</p>'
      + '<p class="muted">数值默认隐藏——你只能从他的表情、语气和动作里读。选项顺序每次都会打乱。结局同时取决于<strong>关系最终走到哪里</strong>和<strong>你最后一次相处说了什么</strong>。</p>'
      + '</div>';
    showScreen('screen-intro');
  }

  /* ---------------- 场景 ---------------- */
  /* 选项显示顺序：每进入一个新场景随机打乱一次。
     原始数据里 84% 的最高分选项排在第 1 位、90% 的任务命中选项排在第 1 位，
     玩家只要「永远选第一个」就能通关 —— 乱序之后这条路被堵死。
     注意：只打乱「显示位置」，结算仍按原始索引走（原始索引挂在 data-i 上），
     所以标签权重、好感度与结局判定完全不受影响。
     乱序结果存在 state.order，存档恢复后同一场景的顺序保持不变。 */
  function optionsOrder(scene) {
    var n = scene.options.length;
    if (state.order && state.order.length === n) return state.order;
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    for (var j = n - 1; j > 0; j--) {
      var r = Math.floor(Math.random() * (j + 1));
      var tmp = arr[j]; arr[j] = arr[r]; arr[r] = tmp;
    }
    state.order = arr;
    writeSave();
    return arr;
  }

  function renderScene() {
    var t = T[state.typeId];
    var gd = G[t.group];
    var name = state.gender === 'm' ? t.maleName : t.femaleName;
    var scene = t.scenes[state.sceneIndex - 1];
    state.picked = null;
    preloadMoods(state.typeId, state.gender);   /* 提前把 cold/warm 拉进缓存，换心情时不闪 */

    var dots = '';
    var totalScenes = currentSceneCount();
    for (var i = 1; i <= totalScenes; i++) {
      dots += '<span class="dot' + (i < state.sceneIndex ? ' done' : '') + (i === state.sceneIndex ? ' now' : '') + '"></span>';
    }

    var hud = $('hud');
    hud.style.setProperty('--c', gd.color);
    hud.style.setProperty('--s', gd.soft);
    hud.innerHTML =
      '<div class="hud-left">'
      + '<span class="hud-name">' + esc(name) + '</span>'
      + '<span class="hud-code">' + t.id + '</span>'
      + '<span class="hud-dots">' + dots + '</span>'
      + '</div>'
      + '<div class="hud-right">'
      + '<span class="hud-aff' + (prefs.showNumbers ? ' show' : '') + '" id="hudAff">'
      + renderAff(state.score, prefs.showNumbers)
      + '</span>'
      + '<button class="ghost-btn small" id="hudToggle" aria-pressed="' + (prefs.showNumbers ? 'true' : 'false') + '" title="切换好感度数值显示">' + (prefs.showNumbers ? '隐藏数值' : '显示数值') + '</button>'
      + '<button class="ghost-btn small" id="hudQuit">退出</button>'
      + '</div>';
    $('hudToggle').addEventListener('click', function () {
      prefs.showNumbers = !prefs.showNumbers; savePrefs();
      $('prefNumbersLabel') && ($('prefNumbersLabel').textContent = prefs.showNumbers ? '已开启（显示数值）' : '已关闭（只用表情和语气暗示）');
      var a = $('hudAff');
      if (prefs.showNumbers) a.classList.add('show'); else a.classList.remove('show');
      a.innerHTML = renderAff(state.score, prefs.showNumbers);
      this.textContent = prefs.showNumbers ? '隐藏数值' : '显示数值';
      this.setAttribute('aria-pressed', prefs.showNumbers ? 'true' : 'false');
    });
    $('hudQuit').addEventListener('click', function () {
      askConfirm('退出会保留当前进度，下次可从标题页继续。', '退出', function () { writeSave(); renderTitle(); }, { danger: false, cancelText: '继续玩' });
    });

    var body = $('sceneWrap');
    var html = '';
    html += heroHTML(state.typeId, state.gender, name, moodClass(state.score), moodKeyOf(state.score));
    html += '<div class="scene-meta">'
      + '<span class="scene-idx">第 ' + state.sceneIndex + ' / ' + currentSceneCount() + ' 次相处</span>'
      + '<span class="scene-title">' + esc(scene.title) + '</span>'
      + '<span class="scene-place">' + esc(scene.place) + '</span>'
      + '</div>';
    html += '<p class="narration">' + esc(scene.situation) + '</p>';
    html += '<div class="bubble"><div class="bubble-name">' + esc(name) + '</div><p>' + esc(scene.line) + '</p></div>';

    html += '<div class="options" id="optionsWrap" role="group" aria-label="选择你的回应">';
    var order = optionsOrder(scene);
    for (var k = 0; k < order.length; k++) {
      var oi = order[k];
      html += '<button class="option" data-i="' + oi + '">'
        + '<span class="opt-key" aria-hidden="true">' + (k + 1) + '</span>'
        + '<span class="opt-text">' + esc(scene.options[oi].text) + '</span>'
        + '</button>';
    }
    html += '</div>';
    html += '<p class="key-hint" id="keyHint">按数字键 1–' + order.length + ' 也可以直接选择</p>';
    html += '<div id="feedbackWrap" aria-live="polite" aria-atomic="false"></div>';
    body.innerHTML = html;

    var opts = $('optionsWrap').querySelectorAll('.option');
    for (var j = 0; j < opts.length; j++) {
      opts[j].addEventListener('click', function () { choose(parseInt(this.getAttribute('data-i'), 10)); });
    }
    showScreen('screen-scene');
  }

  /* ---------------- 结算 ---------------- */
  function choose(i) {
    if (state.picked !== null) return;
    var t = T[state.typeId];
    var scene = t.scenes[state.sceneIndex - 1];
    var opt = scene.options[i];
    var delta = opt.landmine ? R.landminePenalty : window.MBTI.calcDelta(opt, state.sceneIndex);
    var before = state.score;

    state.score = clamp(state.score + delta, R.min, R.max);

    if (opt.landmine) state.doomed = true;

    /* 雷区选项不计入「你的相处方式」统计：
       它的 -15 来自劣势功能被过度索取，而不是来自标签权重，
       把它算进标签分布会让结局页显示一个「他其实喜欢」的标签 ×1。 */
    if (!opt.landmine) {
      opt.tags.forEach(function (tg) { state.tagCount[tg] = (state.tagCount[tg] || 0) + 1; });
    }

    state.picked = { i: i, delta: delta, tags: opt.tags.slice(), landmine: !!opt.landmine };
    state.log.push({ scene: state.sceneIndex, option: i, tags: opt.tags.slice(), delta: delta, landmine: !!opt.landmine });
    writeSave();

    /* 选项是乱序显示的，所以不能拿循环下标跟原始索引比对——要读 data-i */
    var opts = $('optionsWrap').querySelectorAll('.option');
    for (var j = 0; j < opts.length; j++) {
      opts[j].disabled = true;
      if (parseInt(opts[j].getAttribute('data-i'), 10) === i) opts[j].classList.add('picked');
      else opts[j].classList.add('dim');
    }
    var kh = $('keyHint');
    if (kh) kh.style.display = 'none';

    /* 雷区不显示行为标签：它的扣分不是「标签权重 × 系数」的结果，
       如果照常显示「认同 -15」（ENTJ 的认同权重是 +2），玩家会觉得规则在骗他。
       改为只显示「踩线」这一枚特殊 chip，规则就自洽了。 */
    var tagChips = opt.landmine
      ? '<span class="tagchip mine">踩线</span>'
      : opt.tags.map(function (tg) {
          return '<span class="tagchip">' + esc(TAGS[tg].name) + '</span>';
        }).join('');

    var deltaCls = delta >= 0 ? 'up' : 'down';
    var deltaText = (delta > 0 ? '+' : '') + delta;
    var mood = window.MBTI.moodFor(state.score);

    var fb = '';
    fb += '<div class="reaction">'
      + '<div class="reaction-tags">' + tagChips + '</div>'
      + '<p class="reaction-text">' + esc(opt.reaction) + '</p>'
      + '<div class="reaction-score">'
      + '<span class="rs-delta ' + deltaCls + '">' + deltaText + '</span>'
      + '<span class="rs-mood"><span class="mood-dot" style="background:' + mood.color + '"></span>' + mood.label + '</span>'
      + (prefs.showNumbers ? '<span class="rs-total">好感度 ' + (state.score > 0 ? '+' : '') + state.score + '</span>' : '')
      + '</div></div>';

    if (opt.landmine) {
      fb += '<div class="warn-box"><strong>踩中雷区。</strong>你碰到了他最不成熟的那个功能——这段关系已经被判定为破裂，无论后面怎么走。</div>';
    }    fb += '<button class="primary-btn" id="nextBtn">' + (state.sceneIndex >= currentSceneCount() ? '看看结局' : '继续') + '</button>';
    $('feedbackWrap').innerHTML = fb;

    var aff = $('hudAff');
    if (aff) {
      if (prefs.showNumbers) aff.classList.add('show'); else aff.classList.remove('show');
      aff.innerHTML = renderAff(state.score, prefs.showNumbers);
    }

    /* 选择后心情档变化 → 场景头图换图（有真差分图），没有才退回滤镜 */
    var hero = document.querySelector('.scene-hero');
    if (hero) {
      hero.classList.remove('mood-cold', 'mood-warm');
      var key = moodKeyOf(state.score);
      var pic = heroPic(state.typeId, state.gender, key);
      var himg = hero.querySelector('img');
      if (pic && himg) {
        swapHeroImage(hero, himg, pic);
        if (!pic.real) {
          var mc = moodClass(state.score).trim();
          if (mc) hero.classList.add(mc);
        }
      }
    }

    $('nextBtn').addEventListener('click', nextScene);
    $('nextBtn').focus();
  }

  function nextScene() {
    if (state.picked === null) return;
    if (state.sceneIndex >= currentSceneCount()) { renderEnding(); return; }
    state.sceneIndex++;
    state.picked = null;
    state.order = null;      /* 新场景重新洗牌 */
    writeSave();
    renderScene();
  }

  /* ---------------- 结局 ---------------- */
  function renderEnding() {
    var t = T[state.typeId];
    var gd = G[t.group];
    var name = state.gender === 'm' ? t.maleName : t.femaleName;
    var tier = window.MBTI.tierFor(state.score, state.doomed, state.typeId);

    /* 结局的两条轴：
       档位 = 这段关系最终走到哪里（只看好感度）；
       最后一次相处 = 你最后那句话，在他所有可能反应里落在第几档。
       正文取 (档位 × 最后一次相处) 这一格，只写数学上可达的格子（reachable.json）。 */
    var lastRec = (state.log && state.log.length) ? state.log[state.log.length - 1] : null;
    var impIdx = lastRec ? window.MBTI.impressionIdxFor(state.typeId, lastRec.scene, lastRec.option) : 2;
    var imp = window.MBTI.LAST_IMPRESSION[impIdx];
    var text = window.MBTI.endingTextFor(state.typeId, tier.key, impIdx);

    var tagRank = Object.keys(state.tagCount).sort(function (a, b) { return state.tagCount[b] - state.tagCount[a]; }).slice(0, 3);
    var tagHtml = tagRank.map(function (tg) {
      return '<span class="tagchip">' + esc(TAGS[tg].name) + ' ×' + state.tagCount[tg] + '</span>';
    }).join('') || '<span class="muted">—</span>';

    var html = '';
    html += '<div class="ending-card" style="--c:' + tier.color + ';--s:' + tier.soft + '">'
      + '<div class="ending-top">'
      + avatarHTML(state.typeId, state.gender, name, 'ending-avatar', moodClass(state.score))
      + '<div class="ending-top-text">'
      + '<span class="ending-badge">' + esc(tier.label) + '</span>'
      + '<h2 class="ending-name">' + esc(name) + '　<span class="ending-code">' + t.id + '</span></h2>'
      + '</div></div>'
      + '<p class="ending-text">' + esc(text).replace(/\n/g, '<br>') + '</p>'
      + '</div>';

    /* 结局页的两项统计：最终好感度 + 最后一次相处。
       （「他最后的心情」是过程中 HUD 一直在给的实时读数，结局页不重复。） */
    html += '<div class="ending-stats">'
      + '<div class="stat"><span class="stat-label">最终好感度 / 满分 ' + (window.MBTI.maxScoreFor(state.typeId) || 100) + '</span>'
      + '<span class="stat-val" style="color:' + tier.color + '">' + (state.score > 0 ? '+' : '') + state.score + '</span></div>'
      + '<div class="stat"><span class="stat-label">最后一次相处</span>'
      + '<span class="stat-val" style="color:' + imp.color + '"><span class="stat-mood">'
      + '<span class="mood-dot" style="background:' + imp.color + '"></span>' + esc(imp.label)
      + '</span></span></div>'
      + '</div>';

    html += '<div class="ending-behavior"><span class="stat-label">你的相处方式</span><div class="tagrow">' + tagHtml + '</div></div>';

    /* 「关键选择回看」—— state.log 以前只在 choose() 里写入、从不读取，是死数据。
       现在把它渲染成可折叠的复盘，玩家才知道自己到底哪一句走错了。 */
    if (state.log && state.log.length) {
      var rows = '';
      for (var li = 0; li < state.log.length; li++) {
        var rec = state.log[li];
        var sc = t.scenes[rec.scene - 1];
        if (!sc) continue;
        var opt = sc.options[rec.option];
        if (!opt) continue;
        var dcls = rec.delta >= 0 ? 'up' : 'down';
        rows += '<li class="log-row' + (rec.landmine ? ' is-mine' : '') + '">'
          + '<span class="log-scene">第 ' + rec.scene + ' 次 · ' + esc(sc.title) + '</span>'
          + '<span class="log-said">' + esc(opt.text) + '</span>'
          + '<span class="log-meta">'
          + (rec.landmine
              ? '<span class="tagchip mine">踩线</span>'
              : (opt.tags || []).map(function (tg) { return '<span class="tagchip">' + esc(TAGS[tg].name) + '</span>'; }).join(''))
          + '<span class="log-delta ' + dcls + '">' + (rec.delta > 0 ? '+' : '') + rec.delta + '</span>'
          + '</span></li>';
      }
      html += '<details class="ending-log"><summary>回看这次的 ' + state.log.length + ' 个关键选择</summary><ol class="log-list">' + rows + '</ol></details>';
    }

    html += '<div class="ending-actions">'
      + '<button class="primary-btn" id="againBtn">重新相处（同一人）</button>'
      + '<button class="ghost-btn" id="selectBtn">换一个人</button>'
      + '</div>';

    var hint = '';
    if (tier.key === 'close') {
      hint = '你已经让他愿意靠近了，但还没到「被真正理解」。同一个认知功能栈，换一种靠近方式，会看到完全不同的另一面。';
    } else if (tier.key === 'true') {
      hint = '你走到了这条线的顶点。但同一个认知功能栈，换一种靠近方式，会看到完全不同的另一面。';
    } else if (tier.key === 'broken') {
      hint = '每一条破裂的线都可以重来。他的雷区来自劣势功能——那是他最不成熟、也最怕被戳的地方。';
    }
    if (hint) html += '<div class="ending-hint">' + hint + '</div>';

    html += '<div class="ending-note">他的真实性格来自认知功能栈：' + t.stack.join(' → ') + '。换一种方式靠近他，结局会完全不同。</div>';

    $('endingWrap').innerHTML = html;
    $('againBtn').addEventListener('click', function () { clearSave(); startGame(state.typeId, state.gender); });
    $('selectBtn').addEventListener('click', function () { clearSave(); renderSelect(); });
    clearSave();
    showScreen('screen-ending');
  }

  /* ---------------- 事件绑定 ---------------- */
  /* 安全绑定：某个 id 缺失时不会中断后续绑定 */
  function on(id, fn) {
    var node = $(id);
    if (!node) { console.warn('缺少元素 #' + id); return; }
    node.addEventListener('click', fn);
  }

  /* 按当前模式分流：剧本模式进引擎，自由对话模式交给 freechat.js */
  function boot(typeId, gender) {
    if (pendingMode === 'free' && window.MBTI.free && window.MBTI.free.begin) {
      window.MBTI.free.begin(typeId, gender);
      return;
    }
    startGame(typeId, gender);
  }

  document.addEventListener('DOMContentLoaded', function () {
    on('startBtn', function () { renderSelect('script'); });
    on('freeBtn', function () { renderSelect('free'); });
    on('continueBtn', function () {
      var s = readSave();
      if (!s || !T[s.typeId]) return;
      state = s;
      window.MBTI.currentWeights = T[s.typeId].weights;
      window.MBTI.currentMultipliers = T[s.typeId].sceneMultiplier;
      if (state.sceneIndex > sceneCount(s.typeId)) { renderEnding(); return; }
      state.picked = null;
      renderScene();
    });
    on('continueFreeBtn', function () {
      if (window.MBTI.free && window.MBTI.free.resume) window.MBTI.free.resume();
    });
    on('prefNumbersBtn', function () {
      prefs.showNumbers = !prefs.showNumbers; savePrefs();
      $('prefNumbersLabel').textContent = prefs.showNumbers ? '已开启（显示数值）' : '已关闭（只用表情和语气暗示）';
      this.setAttribute('aria-pressed', prefs.showNumbers ? 'true' : 'false');
    });
    on('backToTitle', renderTitle);
    /* 注意：不能直接传 renderSelect —— 事件对象会被当成 mode 参数，把自由模式重置回剧本模式 */
    on('backFromGender', function () { renderSelect(pendingMode); });
    on('gStartM', function () { boot(pendingType, 'm'); });
    on('gStartF', function () { boot(pendingType, 'f'); });
    on('introStart', function () { renderScene(); });
    /* 注意：不能直接传 renderSelect —— 事件对象会被当成 mode 参数（和 backFromGender 同一类坑） */
    on('introBack', function () { renderSelect('script'); });

    document.addEventListener('keydown', function (e) {
      if (!$('screen-scene').classList.contains('is-active')) return;
      /* 选项数不再写死：每场 5 个选项，数字键按实际显示位置动态绑定 */
      var opts = $('optionsWrap') ? $('optionsWrap').querySelectorAll('.option') : [];
      var n = opts.length;
      var num = /^[1-9]$/.test(e.key) ? parseInt(e.key, 10) : -1;
      if (num >= 1 && num <= n && state && state.picked === null) {
        var slot = num - 1;
        if (opts[slot]) { choose(parseInt(opts[slot].getAttribute('data-i'), 10)); e.preventDefault(); }
      } else if ((e.key === 'Enter' || e.key === ' ') && state && state.picked !== null && $('nextBtn')) {
        nextScene(); e.preventDefault();
      }
    });

    renderTitle();
  });

  window.MBTI.getState = function () { return state; };

  /* 供自由对话模式（freechat.js）复用的 UI 工具 —— 纯导出，不改变任何现有渲染行为 */
  window.MBTI.ui = {
    esc: esc,
    showScreen: showScreen,
    askConfirm: askConfirm,
    renderTitle: renderTitle,
    renderSelect: renderSelect,
    portraitOf: portraitOf,
    heroHTML: heroHTML,
    avatarHTML: avatarHTML,
    moodClass: moodClass,
    moodKeyOf: moodKeyOf,
    heroPic: heroPic,
    swapHeroImage: swapHeroImage,
    preloadMoods: preloadMoods,
    /* 偏好读写：自由对话模式要沿用「好感度数值 显示/隐藏」这个开关 */
    getPrefs: function () { return prefs; },
    savePrefs: savePrefs,
    renderAff: renderAff
  };
  /* 统一的数值/心情渲染：两个模式共用，保证「隐藏数值」在两处表现一致 */
  function renderAff(score, numbers) {
    if (numbers) return '好感度 ' + (score > 0 ? '+' : '') + score;
    var m = window.MBTI.moodFor(score);
    return '<span class="mood-dot" style="background:' + m.color + '"></span>' + esc(m.label);
  }
})();
