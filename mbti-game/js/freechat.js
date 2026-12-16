/* 自由对话模式 · 用大模型扮演所选人格
   ------------------------------------------------------------------
   - 玩家自备 API Key，浏览器直连服务商，不经过任何第三方服务器；
   - 最多 10 轮；好感度一旦归零（<= 0）这段关系立即结束；
   - 每轮只把「好感度增减」给玩家看，不给行为标签 —— 为什么涨跌，得自己从他的反应里读；
   - 结局判定沿用剧本模式的 window.MBTI.tierFor 档位，两个模式同一套标准。

   人格不是凭空的：system prompt 直接喂该型的认知功能栈、8 维偏好权重、
   剧本里的原话样本，以及剧本中标出的雷区选项。所以「像不像这个人」有据可依。

   依赖：window.MBTI.{TYPES, GROUPS, RULES, TAGS} 与 engine.js 导出的 window.MBTI.ui
*/
(function () {
  'use strict';

  var T = window.MBTI.TYPES;
  var G = window.MBTI.GROUPS;
  var R = window.MBTI.RULES;
  var TAGS = window.MBTI.TAGS;
  var UI = window.MBTI.ui;

  var MAX_ROUNDS = 20;
  var LS = 'mbti_free_api_v1';
  var LS_CHAT = 'mbti_free_chat_v1';

  /* 下列服务商均实测放行浏览器跨域（CORS 回显 Origin 或 *），可以直接从前端调用。
     OpenAI 官方不放行浏览器跨域，需要它的人请在「自定义」里填自己的网关地址。 */
  var PROVIDERS = [
    { id: 'deepseek', name: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat',
      hint: '中文自然、单价低，默认推荐', apply: 'https://platform.deepseek.com/api_keys' },
    { id: 'qwen', name: '通义千问（阿里云）', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus',
      hint: '新用户有免费额度', apply: 'https://bailian.console.aliyun.com/' },
    { id: 'zhipu', name: '智谱 GLM', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash',
      hint: 'glm-4-flash 免费额度友好', apply: 'https://open.bigmodel.cn/usercenter/apikeys' },
    { id: 'moonshot', name: 'Moonshot（Kimi）', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k',
      hint: '中文长文能力强', apply: 'https://platform.moonshot.cn/console/api-keys' },
    { id: 'siliconflow', name: 'SiliconFlow 硅基流动', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct',
      hint: '有免费模型，可自换', apply: 'https://cloud.siliconflow.cn/account/ak' },
    { id: 'custom', name: '自定义（OpenAI 兼容接口）', base: '', model: '',
      hint: '自己填 baseURL，形如 https://xxx/v1', apply: '' }
  ];

  var st = null;     /* 对话状态 */
  var cfg = null;    /* { providerId, base, model, key, remember } */

  function $(id) { return document.getElementById(id); }
  function esc(s) { return UI.esc(s); }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function nameOf(typeId, gender) { return gender === 'm' ? T[typeId].maleName : T[typeId].femaleName; }
  function providerById(id) {
    for (var i = 0; i < PROVIDERS.length; i++) if (PROVIDERS[i].id === id) return PROVIDERS[i];
    return PROVIDERS[0];
  }
  function scrollBottom() { try { window.scrollTo(0, document.body.scrollHeight); } catch (e) {} }

  /* ---------------- 设置存取 ---------------- */
  function loadCfg() {
    var d = { providerId: 'deepseek', base: '', model: '', key: '', remember: true };
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS)); } catch (e) {}
    if (saved) {
      d.providerId = saved.providerId || d.providerId;
      d.base = saved.base || '';
      d.model = saved.model || '';
      d.remember = saved.remember !== false;
      if (d.remember && saved.key) d.key = saved.key;
    }
    return d;
  }
  function saveCfg() {
    try {
      var out = { providerId: cfg.providerId, base: cfg.base, model: cfg.model, remember: cfg.remember, key: cfg.remember ? cfg.key : '' };
      localStorage.setItem(LS, JSON.stringify(out));
    } catch (e) {}
  }
  /* 以表单当前值为准同步 cfg（浏览器自动填充、粘贴、脚本写入都不会触发 input 事件，
     所以每次真正要用配置前都从 DOM 读一遍，而不是依赖事件回调） */
  function readForm() {
    var el;
    el = $('fcProvider'); if (el) cfg.providerId = el.value;
    el = $('fcBase');     if (el) cfg.base = el.value.trim();
    el = $('fcModel');    if (el) cfg.model = el.value.trim();
    el = $('fcKey');      if (el) cfg.key = el.value.trim();
    el = $('fcRemember'); if (el) cfg.remember = !!el.checked;
  }

  /* ---------------- 对话存档 ----------------
     剧本模式有「继续上次」，自由对话模式原来完全没有持久化：刷新一次整局就没了。
     这里只存对话本身（不含 API Key），Key 仍由 LS（mbti_free_api_v1）单独管理。 */
  function saveChat() {
    try {
      if (!st || !st.turns.length) { localStorage.removeItem(LS_CHAT); return; }
      localStorage.setItem(LS_CHAT, JSON.stringify({
        typeId: st.typeId, gender: st.gender, score: st.score, round: st.round,
        turns: st.turns, opening: st.opening, ended: st.ended, reason: st.reason,
        ts: Date.now()
      }));
    } catch (e) {}
  }
  function readChat() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_CHAT));
      if (!s || !s.typeId || !T[s.typeId] || !s.turns || !s.turns.length) return null;
      return s;
    } catch (e) { return null; }
  }
  function clearChat() {
    try { localStorage.removeItem(LS_CHAT); } catch (e) {}
  }

  function activeProvider() {
    readForm();
    var p = providerById(cfg.providerId);
    /* 输入框为空时回落到该服务商的预设值 */
    return {
      base: (cfg.base || p.base || '').replace(/\/+$/, ''),
      model: cfg.model || p.model || '',
      key: cfg.key || ''
    };
  }

  /* ---------------- 人格 system prompt ---------------- */
  /* 把该型的认知功能栈、偏好权重、原话样本、雷区，翻译成模型能照做的指令 */
  function buildSystem(typeId, gender) {
    var t = T[typeId];
    var gd = G[t.group];
    var name = nameOf(typeId, gender);
    var genderText = gender === 'm' ? '男性' : '女性';

    /* 说话样本：剧本里他的原话，是最可靠的语气参考 */
    var voice = (t.scenes || []).map(function (s) { return '「' + s.line + '」'; }).join('\n');

    /* 偏好：weights 从高到低 */
    var arr = Object.keys(t.weights || {}).map(function (k) { return { k: k, v: t.weights[k] }; });
    arr.sort(function (a, b) { return b.v - a.v; });
    function desc(k) { return TAGS[k] ? (TAGS[k].name + '（' + TAGS[k].desc + '）') : k; }
    var good = arr.filter(function (x) { return x.v > 0; })
      .map(function (x) { return desc(x.k) + ' ' + '★'.repeat(Math.min(3, x.v)); }).join('、');
    var neutral = arr.filter(function (x) { return x.v === 0; }).map(function (x) { return desc(x.k); }).join('、');
    var bad = arr.filter(function (x) { return x.v < 0; })
      .map(function (x) { return desc(x.k) + '（-' + Math.abs(x.v) + '）'; }).join('、');

    /* 雷区：剧本里被标为 landmine 的选项 —— 那是这个型最不能碰的地方 */
    var mines = [];
    (t.scenes || []).forEach(function (s) {
      (s.options || []).forEach(function (o) {
        if (o.landmine) mines.push('· 在「' + s.title + '」式的情形里，最不能接受的是：「' + o.text + '」');
      });
    });

    var p = [
      '你要扮演一个真实的人，和玩家面对面相处。你不是助手，不要解释、不要说教、不要总结、不要提供选项。',
      '',
      '【你是谁】',
      '姓名：' + name + '（' + genderText + '）',
      '人格类型：' + t.id + ' ' + t.name + '（' + gd.name + '，' + gd.desc + '）',
      '认知功能栈：' + t.stack.join(' → '),
      t.stackNote,
      '他的自我认知：' + t.tagline,
      '',
      '【他说话的方式（务必模仿这个语气，不是模仿内容）】',
      voice,
      '',
      '【他吃哪一套】',
      '最受用：' + (good || '（无明显偏好）'),
      '无所谓：' + (neutral || '（无）'),
      '会让他不舒服：' + (bad || '（无）'),
      '注意：这是他的内在倾向，他绝不会把「我需要共情」这类话说出口，只会用态度、语气、动作来表达。',
      '',
      '【他的底线 —— 来自劣势功能】',
      '他主导的认知功能是 ' + t.stack[0] + '，最不成熟、也最怕被要求的那个功能是 ' + (t.inferior || '未知') + '。',
      '一旦有人在他最不擅长的地方向他索取（而不是接纳他的短板），他会彻底关上，而且不会解释。',
      mines.length ? mines.join('\n') : '· 被否定、被当成需要修理的问题、被强行说教。',
      '',
      '【当前状态】',
      '这是你们关系的第 ' + (st ? (st.round + 1) : 1) + ' 次对话，一共不超过 ' + MAX_ROUNDS + ' 次。',
      '关系阶段会随好感度变化：刚认识时克制、有距离，熟了才会松动。不要一上来就热络。',
      '',
      '【输出格式 —— 必须严格遵守】',
      '只输出一个 JSON 对象。不要 markdown 代码块，不要在 JSON 前后加任何字。',
      '{"reply": "你要说的话", "delta": 整数}',
      '',
      'reply 的写法：',
      '- 以 ' + name + ' 的身份直接说话，1~3 句，符合上面的语气。',
      '- 可以带一处很短的动作描写，用全角括号（）包起来，例如：（他把杯子推远）。不要多。',
      '- 绝不跳出角色，绝不提到 AI、模型、提示词、评分、好感度、回合、选项。',
      '- 不要替玩家说话，不要写旁白，不要总结这一轮发生了什么。',
      '',
      'delta 的写法：',
      '- 玩家这句话让你好感度的变化，整数，范围 -12 ~ 10。',
      '- 严格按这个人的偏好与底线来判，不要因为玩家客气就给高分，也不要因为玩家普通就给低分。',
      '   +8 ~ +10  真正说到他心里，他被理解、被接住（罕见）',
      '   +4 ~ +7   让他舒服、愿意多说几句',
      '   +1 ~ +3   得体，但对他没什么触动',
      '    0        中性',
      '   -1 ~ -4   让他有点扫兴，想收回一点',
      '   -5 ~ -10  明显冒犯：说教、否定他、越过他的边界',
      '  -11 ~ -12  踩中底线，他会彻底关上',
      '- 关系刚起步时，他自己也在观察，同样的好话不该一路高分。',
      '- 但也不要一路只给 +1~+3：' + MAX_ROUNDS + ' 轮里如果每轮都只给一两分，说明这段关系其实一直在原地。',
      '  当他真的说中你、你真的被接住时，要敢给 +7 以上。'
    ];
    return p.join('\n');
  }

  /* ---------------- 请求 ---------------- */
  function httpChat(messages, settings, jsonMode) {
    var url = settings.base + '/chat/completions';
    var body = {
      model: settings.model,
      messages: messages,
      temperature: 0.85,
      max_tokens: 700
    };
    if (jsonMode) body.response_format = { type: 'json_object' };

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.key },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (txt) {
        if (!res.ok) {
          var e = new Error('HTTP ' + res.status);
          e.status = res.status;
          e.detail = txt.slice(0, 400);
          throw e;
        }
        var data;
        try { data = JSON.parse(txt); }
        catch (ex) { throw new Error('服务商返回的不是合法 JSON：' + txt.slice(0, 120)); }
        var c = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (typeof c !== 'string' || !c.trim()) throw new Error('返回结构异常：没拿到 message.content');
        return c;
      });
    });
  }

  /* 部分服务商不支持 response_format，400 时自动降级重试一次 */
  function ask(messages, settings) {
    return httpChat(messages, settings, true).catch(function (err) {
      if (err && err.status === 400 && /response_format|json_object|json mode/i.test(err.detail || '')) {
        return httpChat(messages, settings, false);
      }
      throw err;
    });
  }

  /* 把模型输出解析成 { reply, delta } —— 对代码块包裹、前后杂字都做容错 */
  function parseTurn(raw) {
    var txt = String(raw || '').trim();
    txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    var obj = null;
    try { obj = JSON.parse(txt); } catch (e) {}
    if (!obj) {
      var m = txt.match(/\{[\s\S]*\}/);
      if (m) { try { obj = JSON.parse(m[0]); } catch (e2) {} }
    }
    if (!obj || typeof obj !== 'object') throw new Error('模型没有按约定格式返回（解析不到 JSON）');

    var reply = String(obj.reply == null ? '' : obj.reply).trim();
    reply = reply.replace(/\*\*/g, '').replace(/^#{1,6}\s*/gm, '').replace(/`/g, '').trim();
    if (!reply) throw new Error('模型没有返回台词（reply 为空）');

    var delta = Number(obj.delta);
    if (!isFinite(delta)) delta = 0;
    /* 与 system prompt 里声明的 -12 ~ 10 保持一致（原实现裁到 [-15,12]，前后矛盾） */
    delta = clamp(Math.round(delta), -12, 10);
    return { reply: reply, delta: delta };
  }

  function humanError(err) {
    if (!err) return '未知错误';
    if (err.status === 401 || err.status === 403) return 'Key 无效或被拒绝（' + err.status + '）。回设置页检查 API Key。';
    if (err.status === 402) return '账户余额不足（402）。';
    if (err.status === 404) return '接口地址不对（404）。检查 baseURL 与模型名是否匹配这家服务商。';
    if (err.status === 429) return '太频繁或已超配额（429）。等一会儿再试。';
    if (err.status === 400) return '请求被拒绝（400）：' + (err.detail || '参数不符合该服务商要求');
    if (err.status >= 500) return '服务商侧出错（' + err.status + '）。稍后再试。';
    if (err.name === 'TypeError') return '连不上接口。可能是网络不通，或这家服务商不允许浏览器直连（跨域被拦）。';
    return err.message || '未知错误';
  }

  /* ---------------- 设置页 ---------------- */
  function renderSetup() {
    var t = T[st.typeId];
    var gd = G[t.group];
    var name = nameOf(st.typeId, st.gender);
    var saved = readChat();
    var canResume = !!(saved && saved.typeId === st.typeId && saved.gender === st.gender && (saved.turns || []).length);

    var opts = PROVIDERS.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === cfg.providerId ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');

    $('freeSetupWrap').innerHTML =
      '<button class="back-link" id="fcSetupBack">返回</button>'
      + '<div class="fc-head">'
      + UI.avatarHTML(st.typeId, st.gender, name, 'fc-head-avatar')
      + '<div class="fc-head-text">'
      + '<h2 class="fc-head-name" style="color:' + gd.color + '">' + esc(name) + '</h2>'
      + '<p class="fc-head-sub">' + t.id + '　' + esc(t.name) + '　|　自由对话模式</p>'
      + '</div></div>'

      + (canResume
        ? '<div class="fc-card fc-resume">'
          + '<h3 class="fc-card-title">有一段没聊完的对话</h3>'
          + '<p class="fc-note">你和' + esc(name) + '已经聊到第 ' + saved.round + ' / ' + MAX_ROUNDS + ' 轮，当前好感度 '
          + (saved.score > 0 ? '+' : '') + saved.score + '。继续的话会接着往下走。</p>'
          + '<div class="fc-setup-actions">'
          + '<button class="primary-btn" id="fcResume">继续上次的对话</button>'
          + '<button class="ghost-btn" id="fcDiscard">丢掉，重新开始</button>'
          + '</div></div>'
        : '')

      + '<div class="fc-card">'
      + '<h3 class="fc-card-title">这个模式怎么玩</h3>'
      + '<ul class="fc-rules">'
      + '<li>你自由输入，他自由回应。没有选项，也没有替你标好的答案。</li>'
      + '<li>最多 <strong>' + MAX_ROUNDS + ' 轮</strong>。好感度一旦归零（跌到 0 或以下），这段关系当场结束。</li>'
      + '<li>每轮结束会告诉你<strong>好感度增减</strong>，但不会告诉你为什么——为什么，只能从他的反应里读。</li>'
      + '<li><strong>全优满分 100</strong>，走到「被真正理解」需要 <strong>' + (window.MBTI.trueThresholdFor(st.typeId) || 90) + ' 分</strong>：' + MAX_ROUNDS + ' 轮里平均每轮要拿到 +' + Math.ceil(((window.MBTI.trueThresholdFor(st.typeId) || 90) - R.freeStart) / MAX_ROUNDS * 10) / 10 + '。得体是不够的。</li>'
      + '<li>结局和剧本模式共用同一套档位：破裂 / 点头之交 / 愿意让你靠近 / 深度关系 / 被真正理解，并且同样取决于<strong>你最后一次说了什么</strong>。</li>'
      + '</ul></div>'

      + '<div class="fc-card">'
      + '<h3 class="fc-card-title">接入你自己的大模型</h3>'
      + '<p class="fc-note">需要你自己的 API Key。<strong>Key 只保存在这台设备的浏览器里</strong>，请求直接发往你选的服务商，不经过任何第三方服务器。</p>'
      + '<label class="fc-field"><span class="fc-label">服务商</span>'
      + '<select id="fcProvider" class="fc-input">' + opts + '</select></label>'
      + '<label class="fc-field"><span class="fc-label">接口地址 baseURL</span>'
      + '<input id="fcBase" class="fc-input" type="text" spellcheck="false" placeholder="https://api.deepseek.com/v1"></label>'
      + '<label class="fc-field"><span class="fc-label">模型</span>'
      + '<input id="fcModel" class="fc-input" type="text" spellcheck="false" placeholder="deepseek-chat"></label>'
      + '<label class="fc-field"><span class="fc-label">API Key</span>'
      + '<input id="fcKey" class="fc-input" type="password" spellcheck="false" autocomplete="off" placeholder="sk-..."></label>'
      + '<p class="fc-hint" id="fcApplyHint"></p>'
      + '<label class="fc-check"><input type="checkbox" id="fcRemember"><span>记住 Key（存在本机浏览器，下次不用重填）</span></label>'
      + '<div class="fc-setup-actions">'
      + '<button class="ghost-btn" id="fcTest">测试连接</button>'
      + '<button class="primary-btn" id="fcStart">开始对话</button>'
      + '</div>'
      + '<p class="fc-status" id="fcStatus"></p>'
      + '</div>';

    $('fcProvider').value = cfg.providerId;
    $('fcBase').value = cfg.base || providerById(cfg.providerId).base;
    $('fcModel').value = cfg.model || providerById(cfg.providerId).model;
    $('fcKey').value = cfg.key || '';
    $('fcRemember').checked = cfg.remember !== false;

    function refreshHint() {
      var p = providerById($('fcProvider').value);
      $('fcApplyHint').innerHTML = p.apply
        ? '申请 Key：<a href="' + p.apply + '" target="_blank" rel="noopener">' + esc(p.apply) + '</a>　·　' + esc(p.hint)
        : esc(p.hint);
    }
    refreshHint();

    $('fcSetupBack').addEventListener('click', function () { UI.renderSelect('free'); });

    if (canResume) {
      $('fcResume').addEventListener('click', function () { readForm(); saveCfg(); resumeChat(); });
      $('fcDiscard').addEventListener('click', function () {
        UI.askConfirm('丢掉这段对话后无法恢复。', '丢掉', function () { clearChat(); renderSetup(); }, { danger: true });
      });
    }

    $('fcProvider').addEventListener('change', function () {
      var p = providerById(this.value);
      cfg.providerId = this.value;
      cfg.base = p.base;
      cfg.model = p.model;
      $('fcBase').value = p.base;
      $('fcModel').value = p.model;
      refreshHint();
    });
    $('fcBase').addEventListener('input', function () { cfg.base = this.value.trim(); });
    $('fcModel').addEventListener('input', function () { cfg.model = this.value.trim(); });
    $('fcKey').addEventListener('input', function () { cfg.key = this.value.trim(); });
    $('fcRemember').addEventListener('change', function () { cfg.remember = this.checked; });

    $('fcTest').addEventListener('click', onTest);
    $('fcStart').addEventListener('click', onStart);

    UI.showScreen('screen-free-setup');
  }

  function validateCfg() {
    var a = activeProvider();
    if (!a.base) return '请先填接口地址 baseURL。';
    if (!/^https?:\/\//i.test(a.base)) return 'baseURL 要以 http:// 或 https:// 开头。';
    if (!a.model) return '请先填模型名。';
    if (!a.key) return '请先填 API Key。';
    return null;
  }

  function setStatus(text, cls) {
    var s = $('fcStatus');
    if (!s) return;
    s.className = 'fc-status' + (cls ? ' ' + cls : '');
    s.textContent = text || '';
  }

  function onTest() {
    var bad = validateCfg();
    if (bad) { setStatus(bad, 'err'); return; }
    setStatus('正在连接…');
    $('fcTest').disabled = true;
    ask([{ role: 'user', content: '只回复两个字：收到' }], activeProvider()).then(function () {
      setStatus('连接成功，这个 Key 可用。', 'ok');
    }).catch(function (err) {
      setStatus('连接失败：' + humanError(err), 'err');
    }).then(function () { $('fcTest').disabled = false; });
  }

  function onStart() {
    var bad = validateCfg();
    if (bad) { setStatus(bad, 'err'); return; }
    readForm();
    saveCfg();
    startConversation(true);
  }

  /* 请求开场白 → 成功才进对话页。开场白同时充当一次真实的连通性验证。 */
  function startConversation(fromSetup) {
    st.score = R.freeStart;
    st.round = 0;
    st.turns = [];
    st.opening = '';
    st.error = '';
    st.busy = false;
    st.pendingText = '';
    st.ended = false;
    st.reason = '';
    clearChat();

    setStatus('正在让 ' + nameOf(st.typeId, st.gender) + ' 开口…');
    var btn = fromSetup ? $('fcStart') : $('fcAgain');
    if (btn) btn.disabled = true;

    var messages = [
      { role: 'system', content: buildSystem(st.typeId, st.gender) },
      {
        role: 'user',
        content: '【现在】这是你们第一次见面，场合：' + (T[st.typeId].scenes[0].place || '一个普通的场合')
          + '。请由你先开口，主动说第一句话。只输出 {"reply": "..."}。'
      }
    ];

    ask(messages, activeProvider()).then(function (raw) {
      st.opening = parseTurn(raw).reply;
      saveChat();
      mountChat();
    }).catch(function (err) {
      var msg = '开不了口：' + humanError(err);
      if ($('fcStatus')) setStatus(msg, 'err'); else console.warn(msg);
    }).then(function () { if (btn) btn.disabled = false; });
  }

  /* 从 localStorage 恢复一段没聊完的对话（原来刷新一次就全丢） */
  function resumeChat() {
    var saved = readChat();
    if (!saved) return;
    if (!cfg) cfg = loadCfg();   /* 从标题页直接恢复时 cfg 还没初始化 */
    st = {
      typeId: saved.typeId, gender: saved.gender, score: saved.score, round: saved.round,
      turns: saved.turns || [], opening: saved.opening || '', busy: false, pendingText: '',
      error: '', ended: !!saved.ended, reason: saved.reason || ''
    };
    mountChat();
  }

  /* ---------------- 对话页 ---------------- */
  function mountChat() {
    var t = T[st.typeId];
    var gd = G[t.group];
    var name = nameOf(st.typeId, st.gender);

    var dots = '';
    for (var i = 1; i <= MAX_ROUNDS; i++) dots += '<span class="fc-dot' + (i <= st.round ? ' done' : '') + '"></span>';

    var hud = $('freeHud');
    hud.style.setProperty('--c', gd.color);
    hud.style.setProperty('--s', gd.soft);
    var prefs = UI.getPrefs();
    hud.innerHTML =
      '<div class="hud-left">'
      + '<span class="hud-name">' + esc(name) + '</span>'
      + '<span class="hud-code">' + t.id + '</span>'
      + '<span class="hud-dots">' + dots + '</span>'
      + '</div>'
      + '<div class="hud-right">'
      + '<span class="hud-aff' + (prefs.showNumbers ? ' show' : '') + '" id="fcAff"></span>'
      + '<button class="ghost-btn small" id="fcToggle" aria-pressed="' + (prefs.showNumbers ? 'true' : 'false') + '" title="切换好感度数值显示">' + (prefs.showNumbers ? '隐藏数值' : '显示数值') + '</button>'
      + '<button class="ghost-btn small" id="fcSetup">设置</button>'
      + '<button class="ghost-btn small" id="fcQuit">退出</button>'
      + '</div>';
    /* 数值显示开关：与剧本模式共用同一份偏好，两个模式口径一致 */
    $('fcToggle').addEventListener('click', function () {
      var p = UI.getPrefs();
      p.showNumbers = !p.showNumbers;
      UI.savePrefs();
      var a = $('fcAff');
      if (p.showNumbers) a.classList.add('show'); else a.classList.remove('show');
      a.innerHTML = UI.renderAff(st.score, p.showNumbers);
      this.textContent = p.showNumbers ? '隐藏数值' : '显示数值';
      this.setAttribute('aria-pressed', p.showNumbers ? 'true' : 'false');
      var lbl = $('prefNumbersLabel');
      if (lbl) lbl.textContent = p.showNumbers ? '已开启（显示数值）' : '已关闭（只用表情和语气暗示）';
    });
    /* 用页内确认条，不用原生 confirm —— 嵌入预览/sandbox iframe 里原生 modal 会被静默忽略 */
    $('fcSetup').addEventListener('click', function () {
      UI.askConfirm('回到设置页会放弃这段对话（API Key 会保留）。', '放弃并回设置', function () { clearChat(); renderSetup(); }, { danger: true, cancelText: '继续对话' });
    });
    $('fcQuit').addEventListener('click', function () {
      UI.askConfirm('退出会保留这段对话，下次从标题页可以继续。', '退出', function () { saveChat(); st = null; UI.renderTitle(); }, { cancelText: '继续对话' });
    });

    $('freeChatWrap').innerHTML =
      UI.heroHTML(st.typeId, st.gender, name, UI.moodClass(st.score), UI.moodKeyOf(st.score))
      + '<div class="fc-meta"><span class="fc-meta-idx" id="fcRound">第 1 / ' + MAX_ROUNDS + ' 轮</span>'
      + '<span class="fc-meta-note">自由输入。他有权拒绝你。</span></div>'
      + '<div class="fc-stream" id="fcStream"></div>'
      + '<div class="fc-composer">'
      + '<textarea id="fcInput" class="fc-textarea" rows="1" placeholder="说点什么…（Enter 发送，Shift + Enter 换行）"></textarea>'
      + '<button class="primary-btn" id="fcSend">发送</button>'
      + '</div>'
      + '<div class="fc-err" id="fcErr"></div>';

    $('fcSend').addEventListener('click', send);
    $('fcInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });

    UI.showScreen('screen-free-chat');
    UI.preloadMoods(st.typeId, st.gender);   /* 与剧本模式同一套预加载 */
    paintStream();
    paintStatus();
    if ($('fcInput')) $('fcInput').focus();
  }

  function bubble(typeId, gender, text, delta) {
    var name = nameOf(typeId, gender);
    var scoreChip = '';
    if (typeof delta === 'number') {
      var cls = delta >= 0 ? 'up' : 'down';
      var txt = delta > 0 ? ('+' + delta) : (delta < 0 ? String(delta) : '±0');
      scoreChip = '<span class="fc-delta ' + cls + '">' + txt + '</span>';
    }
    return '<div class="fc-msg them">'
      + '<div class="fc-who">' + esc(name) + '</div>'
      + '<div class="fc-bubble">' + nl2br(text) + scoreChip + '</div>'
      + '</div>';
  }
  function bubbleYou(text) {
    return '<div class="fc-msg you"><div class="fc-bubble">' + nl2br(text) + '</div></div>';
  }

  function paintStream() {
    var html = '';
    if (st.opening) html += bubble(st.typeId, st.gender, st.opening, null);
    st.turns.forEach(function (x) {
      html += bubbleYou(x.you);
      html += bubble(st.typeId, st.gender, x.reply, x.delta);
    });
    if (st.busy) {
      if (st.pendingText) html += bubbleYou(st.pendingText);
      html += '<div class="fc-msg them"><div class="fc-bubble fc-typing"><span></span><span></span><span></span></div></div>';
    }
    if (st.ended) {
      html += '<div class="fc-endrow"><button class="primary-btn" id="fcToEnding">看看结局</button></div>';
    }
    $('fcStream').innerHTML = html;
    var te = $('fcToEnding');
    if (te) te.addEventListener('click', renderEnding);
    scrollBottom();
  }

  function paintStatus() {
    var prefs = UI.getPrefs();
    var aff = $('fcAff');
    if (aff) {
      /* renderAff 在「隐藏数值」时本来就返回「● 心情」，原来又在后面拼了一次心情标签，
         变成「好感度 +22 ● 客气」的重复。这里只调用一次。 */
      aff.innerHTML = UI.renderAff(st.score, prefs.showNumbers);
    }
    var rd = $('fcRound');
    if (rd) rd.textContent = '第 ' + Math.min(st.round + 1, MAX_ROUNDS) + ' / ' + MAX_ROUNDS + ' 轮';

    var dots = $('freeHud').querySelectorAll('.fc-dot');
    for (var i = 0; i < dots.length; i++) {
      if (i < st.round) dots[i].classList.add('done'); else dots[i].classList.remove('done');
    }

    /* 心情档变化 → 换表情差分图（和剧本模式共用同一个交叉淡入实现） */
    var hero = document.querySelector('#screen-free-chat .scene-hero');
    if (hero) {
      hero.classList.remove('mood-cold', 'mood-warm');
      var key = UI.moodKeyOf(st.score);
      var pic = UI.heroPic(st.typeId, st.gender, key);
      var img = hero.querySelector('img');
      if (pic && img) {
        UI.swapHeroImage(hero, img, pic);
        if (!pic.real) {
          var mc = (UI.moodClass(st.score) || '').trim();
          if (mc) hero.classList.add(mc);
        }
      }
    }

    var input = $('fcInput'), btn = $('fcSend');
    if (input) input.disabled = st.busy || st.ended;
    if (btn) { btn.disabled = st.busy || st.ended; btn.textContent = st.busy ? '…' : (st.ended ? '已结束' : '发送'); }

    var e = $('fcErr');
    if (e) {
      if (st.error) {
        e.innerHTML = '<div class="fc-error">' + esc(st.error) + '　<button class="ghost-btn small" id="fcErrSetup">去改设置</button></div>';
        var b = $('fcErrSetup');
        if (b) b.addEventListener('click', renderSetup);
      } else {
        e.innerHTML = '';
      }
    }
  }

  /* ---------------- 一轮对话 ---------------- */
  function buildMessages(playerText) {
    var msgs = [{ role: 'system', content: buildSystem(st.typeId, st.gender) }];
    /* 开场白必须回到上下文里：
       原实现只 push st.turns，模型看不到自己开口说的第一句话，
       玩家一提「你刚说的那个」它就会一脸茫然，整局角色连贯性是断的。
       注意 messages 必须是 system → user → assistant → user… 的严格交替，
       所以开场白要放在第一条 user 之前。 */
    if (st.opening) msgs.push({ role: 'assistant', content: st.opening });
    st.turns.forEach(function (x) {
      msgs.push({ role: 'user', content: x.you });
      msgs.push({ role: 'assistant', content: x.reply });
    });
    var mood = window.MBTI.moodFor(st.score);
    msgs.push({
      role: 'user',
      content: '【此刻：好感度 ' + st.score + '，他对你的感觉是「' + mood.label + '」；这是第 ' + (st.round + 1) + ' / ' + MAX_ROUNDS + ' 次对话】\n\n'
        + playerText
    });
    return msgs;
  }

  function send() {
    if (st.busy || st.ended || !st) return;
    var input = $('fcInput');
    var text = (input.value || '').trim();
    if (!text) return;
    if (text.length > 600) text = text.slice(0, 600);
    input.value = '';

    st.busy = true;
    st.error = '';
    st.pendingText = text;
    paintStream();
    paintStatus();

    ask(buildMessages(text), activeProvider()).then(function (raw) {
      var turn = parseTurn(raw);
      st.score = clamp(st.score + turn.delta, R.min, R.max);
      st.round++;
      st.turns.push({ you: text, reply: turn.reply, delta: turn.delta });
      st.busy = false;
      st.pendingText = '';

      if (st.score <= 0) { st.ended = true; st.reason = 'broken'; }
      else if (st.round >= MAX_ROUNDS) { st.ended = true; st.reason = 'rounds'; }

      saveChat();
      paintStream();
      paintStatus();

      if (st.ended) {
        var te = $('fcToEnding');
        if (te) te.focus();
      } else if ($('fcInput')) {
        $('fcInput').focus();
      }
    }).catch(function (err) {
      st.busy = false;
      st.pendingText = '';
      st.error = humanError(err);
      if ($('fcInput')) $('fcInput').value = text;   /* 把话还给玩家，改一改再发 */
      paintStream();
      paintStatus();
    });
  }

  /* ---------------- 结局 ---------------- */
  function renderEnding() {
    var t = T[st.typeId];
    var gd = G[t.group];
    var name = nameOf(st.typeId, st.gender);
    var broken = st.score <= 0;
    var tier = window.MBTI.tierFor(st.score, broken, st.typeId);

    /* 与剧本模式同一套两轴结构：档位 × 最后一次相处。
       自由对话没有「选项」，所以用最后一轮的增减幅度换算成同一套 5 档。 */
    var lastTurn = st.turns.length ? st.turns[st.turns.length - 1] : null;
    var impIdx = lastTurn ? window.MBTI.impressionFromDelta(lastTurn.delta) : 2;
    var imp = window.MBTI.LAST_IMPRESSION[impIdx];
    var text = window.MBTI.endingTextFor(st.typeId, tier.key, impIdx);

    var html = '';
    html += '<div class="ending-card" style="--c:' + tier.color + ';--s:' + tier.soft + '">'
      + '<div class="ending-top">'
      + UI.avatarHTML(st.typeId, st.gender, name, 'ending-avatar', UI.moodClass(st.score))
      + '<div class="ending-top-text">'
      + '<span class="ending-badge">' + esc(tier.label) + '</span>'
      + '<h2 class="ending-name">' + esc(name) + '　<span class="ending-code">' + t.id + '</span></h2>'
      + '</div></div>'
      + '<p class="ending-text">' + nl2br(text) + '</p>'
      + '</div>';

    /* 与剧本模式同一套规则：关系破裂时锁「疏离」（broken 在本模式等价于好感度归零，
       取出来本就是疏离，这里走同一个入口只是为了让两个模式的结局页口径一致）。 */
    html += '<div class="ending-stats">'
      + '<div class="stat"><span class="stat-label">最终好感度 / 满分 100</span><span class="stat-val" style="color:' + tier.color + '">'
      + (st.score > 0 ? '+' : '') + st.score + '</span></div>'
      + '<div class="stat"><span class="stat-label">最后一次相处</span>'
      + '<span class="stat-val" style="color:' + imp.color + '"><span class="stat-mood">'
      + '<span class="mood-dot" style="background:' + imp.color + '"></span>' + esc(imp.label)
      + '</span></span></div>'
      + '<div class="stat"><span class="stat-label">对话轮数</span><span class="stat-val">' + st.round + ' / ' + MAX_ROUNDS + '</span></div>'
      + '</div>';

    var last = st.turns.length ? st.turns[st.turns.length - 1].reply : '';
    if (last) {
      html += '<div class="ending-behavior"><span class="stat-label">他最后对你说的话</span>'
        + '<p class="fc-last">' + nl2br(last) + '</p></div>';
    }

    var hint = '';
    if (broken) {
      hint = '好感度归零，这段关系提前结束了。他的底线来自劣势功能——那是他最不成熟、也最怕被戳的地方。';
    } else if (tier.key === 'true') {
      hint = '你走到了这条线的顶点。这一局的每一句话都是你自己说的——换一种说法，他会是另一个人。';
    } else if (tier.key === 'close') {
      hint = '你让他愿意靠近了，但还没到「被真正理解」。' + MAX_ROUNDS + ' 轮说多不多，哪一轮你最没读懂他？';
    } else {
      hint = '这一局走完了。他的反应从头到尾都由你自己的话决定——重来一次，可以完全是另一条路。';
    }
    html += '<div class="ending-hint">' + esc(hint) + '</div>';

    html += '<div class="ending-actions">'
      + '<button class="primary-btn" id="fcAgain">再聊一次（同一个人）</button>'
      + '<button class="ghost-btn" id="fcOther">换一个人</button>'
      + '<button class="ghost-btn" id="fcHome">回首页</button>'
      + '</div>';

    html += '<div class="ending-note">他的性格来自认知功能栈：' + t.stack.join(' → ') + '。自由对话模式的每一句话都由大模型现场生成，只做了一层「他吃哪一套」的约束。</div>';

    $('endingWrap').innerHTML = html;
    $('fcAgain').addEventListener('click', function () { startConversation(false); });
    $('fcOther').addEventListener('click', function () { clearChat(); UI.renderSelect('free'); });
    $('fcHome').addEventListener('click', function () { clearChat(); UI.renderTitle(); });
    clearChat();
    UI.showScreen('screen-ending');
    scrollBottom();
  }

  /* ---------------- 入口 ---------------- */
  function begin(typeId, gender) {
    st = {
      typeId: typeId,
      gender: gender,
      score: R.freeStart,
      round: 0,
      turns: [],
      opening: '',
      busy: false,
      pendingText: '',
      error: '',
      ended: false,
      reason: ''
    };
    cfg = loadCfg();
    renderSetup();
  }

  /* 关标签页/刷新前把这段对话存下来 */
  window.addEventListener('beforeunload', function () { if (st && st.turns && st.turns.length && !st.ended) saveChat(); });

  window.MBTI.free = {
    begin: begin,
    /* 标题页「继续上次」要靠这两个入口拿到「没聊完的自由对话」 */
    peek: readChat,
    resume: resumeChat,
    discard: clearChat,
    /* 供 tools/smoke_free.js 做纯逻辑回归用；不要在页面逻辑里依赖它 */
    _internals: { parseTurn: parseTurn, buildSystem: buildSystem, humanError: humanError }
  };
})();
