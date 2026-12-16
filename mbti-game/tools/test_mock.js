/* 直连 mock 服务自检：确认中文匹配与 UTF-8 传输正常 */
'use strict';
const http = require('http');
const cases = ['我懂你的意思', '你好', '你真没用', '今天天气不错',
  '【此刻：好感度 +10】\n\n我理解你'];

function one(text) {
  return new Promise((resolve) => {
    const payload = JSON.stringify({ model: 'mock', messages: [{ role: 'user', content: text }] });
    const req = http.request({
      host: '127.0.0.1', port: 9500, path: '/v1/chat/completions', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    }, (res) => {
      let b = '';
      res.on('data', (c) => { b += c; });
      res.on('end', () => {
        let d = '';
        try { d = JSON.parse(JSON.parse(b).choices[0].message.content).delta; } catch (e) { d = 'ERR'; }
        resolve(text.replace(/\n/g, '⏎') + '  ->  delta=' + d);
      });
    });
    req.on('error', (e) => resolve(text + '  ->  ' + e.message));
    req.end(payload);
  });
}

(async () => {
  for (const c of cases) console.log(await one(c));
})();
