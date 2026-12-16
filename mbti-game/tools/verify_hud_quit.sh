#!/usr/bin/env bash
# 验收：剧本模式 HUD「退出」也用页内确认条（不再依赖原生 confirm）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8941/"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }

R close --all >/dev/null 2>&1
R set viewport 1120 1500 >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R eval "localStorage.clear(); 'ok'" >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R click "#startBtn" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click ".type-card[data-type='INTJ']" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click "#gStartM" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
R click "#introStart" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1

echo "--- 1. 场景页，点 HUD「退出」→ 期望出现页内确认条 ---"
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),hasQuit:!!document.getElementById('hudQuit')})" 2>&1
R click "#hudQuit" >/dev/null 2>&1; R wait 600 >/dev/null 2>&1
R eval "(function(){var b=document.querySelector('.confirm-bar');return JSON.stringify({barShown:!!b,msg:b?b.querySelector('.cb-msg').textContent:'',okText:b?b.querySelector('#cbOk').textContent:'',stillScene:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id})});})()" 2>&1
R screenshot "$OUT/FIX_hud_quit.png" >/dev/null 2>&1

echo "--- 2. 点「继续」→ 应留在场景页 ---"
R click "#cbCancel" >/dev/null 2>&1; R wait 600 >/dev/null 2>&1
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),barGone:!document.querySelector('.confirm-bar')})" 2>&1

echo "--- 3. 再点「退出」→ 确认 → 期望回标题页且出现「继续上次」---"
R click "#hudQuit" >/dev/null 2>&1; R wait 500 >/dev/null 2>&1
R click "#cbOk" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),continueVisible:(document.getElementById('continueBtn')||{}).style?(document.getElementById('continueBtn').style.display):'-',save:!!localStorage.getItem('mbti_save_v1')})" 2>&1

echo "--- 4. 控制台错误 ---"
R eval "JSON.stringify({errs:(window.__errs||[]).slice(0,5)})" 2>&1
R close --all >/dev/null 2>&1
echo done
