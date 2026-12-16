#!/usr/bin/env bash
# 线上分享链接体检：真浏览器打开 → 读 DOM 状态 → 点「开始相处」→ 截图
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="https://mbti-companion-sim.app.workbuddy.host/"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1500 >/dev/null 2>&1

echo "--- open ---"
"$NODE" "$AB" open "$URL" 2>&1 | tail -5
"$NODE" "$AB" wait 4000 >/dev/null 2>&1

echo "--- 首页 DOM ---"
"$NODE" "$AB" eval "JSON.stringify({url:location.href,title:document.title,nodeCount:document.querySelectorAll('[id]').length,btns:document.querySelectorAll('button').length,bg:getComputedStyle(document.body).backgroundColor,bodyLen:document.body.innerHTML.length,active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id})})" 2>&1
"$NODE" "$AB" screenshot "$OUT/LIVE_home.png" >/dev/null 2>&1
echo "shot1=$(stat -c %s "$OUT/LIVE_home.png" 2>/dev/null || echo 0) bytes"

echo "--- 点击 开始相处 ---"
"$NODE" "$AB" click "#startBtn" >/dev/null 2>&1
"$NODE" "$AB" wait 1500 >/dev/null 2>&1
"$NODE" "$AB" eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),typeCards:document.querySelectorAll('.type-card').length,imgs:[].filter.call(document.querySelectorAll('img'),function(i){return i.complete&&i.naturalWidth>0;}).length+'/'+document.querySelectorAll('img').length})" 2>&1
"$NODE" "$AB" screenshot "$OUT/LIVE_select.png" >/dev/null 2>&1
echo "shot2=$(stat -c %s "$OUT/LIVE_select.png" 2>/dev/null || echo 0) bytes"

"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
