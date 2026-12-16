#!/usr/bin/env bash
# v3 本地验收：标题 → 选型 → 性别 → 序章 → 逐场选项 → 结局页
# 用法: bash tools/verify_v3_local.sh [基础URL] [类型] [第几个选项]
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="${1:-http://127.0.0.1:8941/}"
TYPE="${2:-INTJ}"
SLOT="${3:-1}"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }

R close --all >/dev/null 2>&1
R set viewport 1200 1600 >/dev/null 2>&1

echo "=== 打开 $URL ==="
R open "$URL" >/dev/null 2>&1
R wait 2000 >/dev/null 2>&1

echo "--- 标题页 ---"
R eval "JSON.stringify({title:document.title,active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),typeCards:document.querySelectorAll('.type-card').length,hasFree:!!document.getElementById('freeBtn'),hasPref:!!document.getElementById('prefNumbersBtn')})"
R screenshot "$OUT/V3_title.png" >/dev/null 2>&1

echo ""
echo "--- 选型页 ---"
R click "#startBtn" >/dev/null 2>&1; R wait 1000 >/dev/null 2>&1
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),typeCards:document.querySelectorAll('.type-card').length})"

echo ""
echo "--- 性别页 → 序章 ---"
R click ".type-card[data-type='$TYPE']" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
R click "#gStartM" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),introLen:(document.getElementById('introWrap')||{}).textContent.length})"
R click "#introStart" >/dev/null 2>&1; R wait 1400 >/dev/null 2>&1

echo ""
echo "--- 逐场推进（每场点显示位置第 $SLOT 个）---"
for i in $(seq 1 12); do
  S=$(R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id})[0]||'',opts:document.querySelectorAll('.option').length,hasNext:!!document.getElementById('nextBtn')})")
  echo "  第 $i 轮: $S"
  case "$S" in
    *screen-ending*) echo "  → 已到结局页，停止"; break ;;
  esac
  R click ".option:nth-child($SLOT)" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
  R click "#nextBtn" >/dev/null 2>&1; R wait 1100 >/dev/null 2>&1
done

echo ""
echo "--- 结局页 ---"
R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),badge:(document.querySelector('.ending-badge')||{}).textContent,stats:[].map.call(document.querySelectorAll('.ending-stats .stat'),function(s){return s.querySelector('.stat-label').textContent+' = '+s.querySelector('.stat-val').textContent}),bodyLen:document.body.innerHTML.length,err:[].map.call(document.querySelectorAll('img'),function(i){return i.src.split('/').pop()+':'+(i.complete&&i.naturalWidth>0?'ok':'FAIL')})})"
R screenshot "$OUT/V3_ending.png" >/dev/null 2>&1

R close --all >/dev/null 2>&1
echo ""
echo "done"
