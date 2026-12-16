#!/usr/bin/env bash
# 验收：走完 5 场到结局页，确认①已无「完成任务」统计 ②档位与提示文案正常
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8941/"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }
TYPE="${1:-INTJ}"
SLOT="${2:-1}"

R close --all >/dev/null 2>&1
R set viewport 1120 1500 >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R eval "localStorage.clear(); 'ok'" >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R click "#startBtn" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click ".type-card[data-type='$TYPE']" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click "#gStartM" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
R click "#introStart" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1

SEL=".option:nth-child($SLOT)"
for i in 1 2 3 4 5; do
  R click "$SEL" >/dev/null 2>&1; R wait 800 >/dev/null 2>&1
  n=$(R eval "'第'+$i+'场 反馈块='+document.querySelectorAll('.reaction').length" | tr -d '"')
  echo "  $n"
  R click "#nextBtn" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
done

echo ""
echo "--- 结局页 ---"
R eval "JSON.stringify({screen:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),badge:(document.querySelector('.ending-badge')||{}).textContent,stats:[].map.call(document.querySelectorAll('.ending-stats .stat'),function(s){return s.querySelector('.stat-label').textContent+' = '+s.querySelector('.stat-val').textContent}),hint:(document.querySelector('.ending-hint')||{}).textContent})" 2>&1
R screenshot "$OUT/ENDING_intj_m.png" >/dev/null 2>&1
R close --all >/dev/null 2>&1
echo done
