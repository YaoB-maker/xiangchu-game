#!/usr/bin/env bash
# 线上专项体检：验证「自由对话模式」入口链路在线上可用
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="https://mbti-companion-sim.app.workbuddy.host/"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1500 >/dev/null 2>&1
"$NODE" "$AB" open "$URL" 2>&1 | tail -3
"$NODE" "$AB" wait 4000 >/dev/null 2>&1

echo "--- 1. 首页：自由对话入口 ---"
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),freeBtn:!!document.getElementById('freeBtn'),freeTxt:(document.getElementById('freeBtn')||{}).textContent||''})" 2>&1

echo "--- 2. 点「自由对话模式」→ 选型页 ---"
"$NODE" "$AB" click "#freeBtn" >/dev/null 2>&1
"$NODE" "$AB" wait 1500 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),cards:document.querySelectorAll('.type-card').length,mode:window.MBTI&&window.MBTI._mode})" 2>&1

echo "--- 3. 点第一个类型卡 → 性别页 ---"
"$NODE" "$AB" eval "document.querySelector('.type-card').click(); 'clicked'" 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),hasM:!!document.getElementById('gStartM'),hasF:!!document.getElementById('gStartF')})" 2>&1

echo "--- 4. 选男 → API 配置页 ---"
"$NODE" "$AB" click "#gStartM" >/dev/null 2>&1
"$NODE" "$AB" wait 1500 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),setup:!!document.getElementById('fcSetup'),provider:!!document.getElementById('fcProvider'),keyInput:!!document.getElementById('fcKey'),baseInput:!!document.getElementById('fcBase'),testBtn:!!document.getElementById('fcTest'),startBtn:!!document.getElementById('fcStart'),providerOpts:(document.getElementById('fcProvider')||{options:[]}).options.length})" 2>&1
"$NODE" "$AB" screenshot "$OUT/LIVE_free_setup.png" >/dev/null 2>&1
echo "shot=$(stat -c %s "$OUT/LIVE_free_setup.png" 2>/dev/null || echo 0) bytes"

echo "--- 5. 配置页「返回」→ 重新选人（模式应仍是 free）---"
"$NODE" "$AB" click "#fcSetupBack" >/dev/null 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),cards:document.querySelectorAll('.type-card').length})" 2>&1

echo "--- 6. 重新走 类型卡 → 性别页 → 选男，应仍进配置页（模式不串位）---"
"$NODE" "$AB" eval "document.querySelector('.type-card').click(); 'clicked'" >/dev/null 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1
"$NODE" "$AB" click "#gStartM" >/dev/null 2>&1
"$NODE" "$AB" wait 1500 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),stillSetup:!!document.getElementById('fcProvider')})" 2>&1

echo "--- 7. 控制台错误 ---"
"$NODE" "$AB" eval "JSON.stringify({errs:(window.__errs||[]).slice(0,5)})" 2>&1

"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
