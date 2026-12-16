#!/usr/bin/env bash
# 复现「自由对话中点返回没反应」：把游戏放进 sandbox iframe（无 allow-modals）再操作
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8941/tools/embed_probe.html"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1500 >/dev/null 2>&1
"$NODE" "$AB" open "$URL" 2>&1 | tail -3
"$NODE" "$AB" wait 3500 >/dev/null 2>&1

echo "--- 0. iframe 内 confirm 是否可用（sandbox 无 allow-modals）---"
"$NODE" "$AB" eval "(function(){var w=document.getElementById('game').contentWindow;var r;try{r=w.confirm('probe');}catch(e){r='THROW:'+e.message;}return JSON.stringify({confirmReturned:r});})()" 2>&1

echo "--- 1. iframe 内：入口 → 选型 → 性别 → 配置 ---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('freeBtn').click();return 'freeBtn clicked';})()" 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.querySelector('.type-card').click();return 'card clicked';})()" 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('gStartM').click();return JSON.stringify({active:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id}),hasBase:!!d.getElementById('fcBase')});})()" 2>&1

echo "--- 2. 填 mock 配置并开始对话 ---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcBase').value='http://127.0.0.1:9500/v1';d.getElementById('fcModel').value='mock';d.getElementById('fcKey').value='sk-test';d.getElementById('fcStart').click();return 'start clicked';})()" 2>&1
"$NODE" "$AB" wait 3500 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;return JSON.stringify({active:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id}),hasSetupBtn:!!d.getElementById('fcSetup'),hasQuitBtn:!!d.getElementById('fcQuit'),bubbles:d.querySelectorAll('.fc-bubble').length});})()" 2>&1

echo "--- 3. 点「设置」→ 应出现页内确认条（而不是没反应）---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcSetup').click();var b=d.querySelector('.confirm-bar');return JSON.stringify({confirmBarShown:!!b,msg:b?b.querySelector('.cb-msg').textContent:'',okText:b?b.querySelector('#cbOk').textContent:'',stillChat:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id})});})()" 2>&1
"$NODE" "$AB" screenshot "$OUT/FIX_confirm.png" >/dev/null 2>&1

echo "--- 3b. 点确认条「放弃并回设置」→ 期望回到 screen-free-setup ---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('cbOk').click();return 'ok clicked';})()" 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;return JSON.stringify({active:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id}),barGone:!d.querySelector('.confirm-bar')});})()" 2>&1

echo "--- 4. 重进对话 → 点「退出」→ 确认 → 期望回到 screen-title ---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcStart').click();return 'restart';})()" 2>&1
"$NODE" "$AB" wait 3000 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcQuit').click();var b=d.querySelector('.confirm-bar');return JSON.stringify({barShown:!!b,msg:b?b.querySelector('.cb-msg').textContent:''});})()" 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('cbOk').click();return 'ok clicked';})()" 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;return JSON.stringify({active:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id})});})()" 2>&1

echo "--- 5. 取消分支：确认条点「继续」应留在原页 ---"
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('freeBtn').click();return 'to select';})()" >/dev/null 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.querySelector('.type-card').click();return 'card';})()" >/dev/null 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('gStartM').click();return 'gender';})()" >/dev/null 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcBase').value='http://127.0.0.1:9500/v1';d.getElementById('fcKey').value='sk-test';d.getElementById('fcStart').click();return 'start';})()" >/dev/null 2>&1
"$NODE" "$AB" wait 3000 >/dev/null 2>&1
"$NODE" "$AB" eval "(function(){var d=document.getElementById('game').contentDocument;d.getElementById('fcQuit').click();d.getElementById('cbCancel').click();return JSON.stringify({afterCancel:[].filter.call(d.querySelectorAll('.screen'),function(s){return s.classList.contains('is-active')}).map(function(s){return s.id}),barGone:!d.querySelector('.confirm-bar')});})()" 2>&1
"$NODE" "$AB" screenshot "$OUT/FIX_chat.png" >/dev/null 2>&1

echo "--- 5. 控制台错误 ---"
"$NODE" "$AB" eval "JSON.stringify({errs:(window.__errs||[]).slice(0,5)})" 2>&1

"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
