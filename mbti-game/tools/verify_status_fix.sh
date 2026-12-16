#!/usr/bin/env bash
# 验收：结局页「关系状态」→「他最后的心情」
#   A. 正常走完 → 统计区应为「最终好感度 + 他最后的心情」两项
#   B. 强制 score=-30 且未踩雷 → 徽章=关系破裂，心情=疏离（不应再出现「正常」这种自相矛盾）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
TYPE="${1:-INTJ}"
SLOT="${2:-1}"
URL="${3:-http://127.0.0.1:8941/}"     # 第 3 个参数可传线上地址做线上体检
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }

STATS='JSON.stringify({screen:[].map.call(document.querySelectorAll(".screen.is-active"),function(s){return s.id}),badge:(document.querySelector(".ending-badge")||{}).textContent,stats:[].map.call(document.querySelectorAll(".ending-stats .stat"),function(s){return s.querySelector(".stat-label").textContent+" = "+s.querySelector(".stat-val").textContent}),moodDot:(function(){var d=document.querySelector(".ending-stats .mood-dot");return d?d.getAttribute("style"):null})(),statsCols:(function(){var b=document.querySelector(".ending-stats");if(!b)return null;var cs=getComputedStyle(b);return cs.display+" / "+cs.flexDirection})()})'

playthrough() {
  R open "$URL" >/dev/null 2>&1; R wait 1400 >/dev/null 2>&1
  R click "#startBtn" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
  R click ".type-card[data-type='$TYPE']" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
  R click "#gStartM" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
  R click "#introStart" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1
  for i in 1 2 3 4 5; do
    R click ".option:nth-child($SLOT)" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
    if [ "$i" = "5" ] && [ "$1" != "none" ]; then
      SC="${1%%:*}"           # 形如 45:true / -30:false
      DO="${1##*:}"
      R eval "window.MBTI.getState().score=$SC; window.MBTI.getState().doomed=$DO; 'forced'" >/dev/null 2>&1
    fi
    R click "#nextBtn" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
  done
}

R close --all >/dev/null 2>&1
R set viewport 1120 1500 >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R eval "localStorage.clear(); 'ok'" >/dev/null 2>&1

echo "=== A. 正常走完（每场点显示位置第 $SLOT 个）==="
playthrough none
R eval "$STATS" 2>&1
R screenshot "$OUT/ENDSTAT_A_normal.png" >/dev/null 2>&1

echo ""
echo "=== B. 强制 score=-30 且未踩雷（旧版这里会显示「关系状态 = 正常」）==="
playthrough "-30:false"
R eval "$STATS" 2>&1
R screenshot "$OUT/ENDSTAT_B_broken.png" >/dev/null 2>&1

echo ""
echo "=== C. 踩雷 + 高分 45（旧版会显示「关系破裂 + 放松」，与徽章打架）==="
playthrough "45:true"
R eval "$STATS" 2>&1
R screenshot "$OUT/ENDSTAT_C_doomed_hi.png" >/dev/null 2>&1

R close --all >/dev/null 2>&1
echo done
