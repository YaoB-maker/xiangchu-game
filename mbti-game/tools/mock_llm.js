/* 本地 mock 大模型（OpenAI 兼容），只用于验收「自由对话模式」，不参与线上运行。
   - 带 CORS 头，模拟真实服务商的浏览器直连
   - 按玩家输入返回确定的 delta，便于验证结算与结局分支：
       出现 懂/理解/接住  → +6
       出现 笨/没用/烦/闭嘴 → -12（用来验证「好感度归零提前结束」）
       出现 你好/嗨        → +1
       其它               → +2
   用法：node tools/mock_llm.js  （默认 127.0.0.1:9500） */
'use strict';
const http = require('http');
const PORT = process.env.MOCK_PORT ? parseInt(process.env.MOCK_PORT, 10) : 9500;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Access-Control-Max-Age', '600');
}

const server = http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (!req.url || req.url.indexOf('/chat/completions') < 0) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'not found' } }));
    return;
  }

  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    let payload = {};
    try { payload = JSON.parse(body); } catch (e) {}
    const msgs = payload.messages || [];
    const last = msgs.length ? String(msgs[msgs.length - 1].content || '') : '';

    let out;
    if (/第一次见面/.test(last)) {
      out = { reply: '（他把手里的笔帽扣上，抬眼看了你一下。）你来了。坐吧——先说你要说的。', delta: 0 };
    } else {
      const said = last.split('\n\n').pop() || '';
      let delta = 2;
      let reply = '（他点了下头，等着你往下说。）嗯，然后呢。';
      if (/懂|理解|接住/.test(said)) { delta = 6; reply = '（他停了两秒。）……这句话比前面所有话都准。你继续说。'; }
      if (/你好|嗨|在吗/.test(said)) { delta = 1; reply = '（他看了你一眼。）在。有事说事。'; }
      if (/笨|没用|烦|闭嘴/.test(said)) { delta = -12; reply = '（他把笔扣上，站起来。）今天先到这里。'; }
      out = { reply, delta };
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      id: 'chatcmpl-mock', object: 'chat.completion', created: Math.floor(Date.now() / 1000),
      model: payload.model || 'mock',
      choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(out) }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
    }));
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('mock llm listening on http://127.0.0.1:' + PORT + '/v1');
});
