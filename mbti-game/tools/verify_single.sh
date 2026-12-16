#!/usr/bin/env bash
# 单文件 HTML 验收：环境自检 → 全流程（或轻量）→ 图片/控制台检查
# 用法: bash tools/verify_single.sh [URL] [LABEL] [full|light]
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="${1:-http://127.0.0.1:8971/mbti_companion_single.html}"
LABEL="${2:-single}"
MODE="${3:-full}"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }

R close --all >/dev/null 2>&1
R set viewport 1200 1600 >/dev/null 2>&1

echo "=== [$LABEL] 打开 $URL ==="
T0=$(date +%s%N)
R open "$URL" >/dev/null 2>&1
R wait 2500 >/dev/null 2>&1
T1=$(date +%s%N)
echo "  载入+首屏渲染耗时 $(( (T1-T0)/1000000 )) ms"

echo ""
echo "--- 环境自检 ---"
R eval "JSON.stringify({
  title: document.title,
  protocol: location.protocol,
  scripts: document.querySelectorAll('script').length,
  styles: document.querySelectorAll('style').length,
  extScript: document.querySelectorAll('script[src]').length,
  extLink: document.querySelectorAll('link[rel=stylesheet]').length,
  localStorage: (function(){try{localStorage.setItem('__t','1');localStorage.removeItem('__t');return 'ok'}catch(e){return 'BLOCKED:'+e.name}})(),
  active: [].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),
  typeCards: document.querySelectorAll('.type-card').length,
  hasFree: !!document.getElementById('freeBtn')
})"

R screenshot "$OUT/SINGLE_${LABEL}_title.png" >/dev/null 2>&1

if [ "$MODE" = "full" ]; then
  echo ""
  echo "--- 选型页 ---"
  R click "#startBtn" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1
  R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),typeCards:document.querySelectorAll('.type-card').length})"

  echo ""
  echo "--- 性别页 → 序章 ---"
  R click ".type-card[data-type='INTJ']" >/dev/null 2>&1; R wait 1000 >/dev/null 2>&1
  R click "#gStartM" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
  R eval "JSON.stringify({active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),introLen:(document.getElementById('introWrap')||{}).textContent.length})"
  R click "#introStart" >/dev/null 2>&1; R wait 2000 >/dev/null 2>&1

  echo ""
  echo "--- 逐场推进 ---"
  for i in $(seq 1 12); do
    S=$(R eval "JSON.stringify({a:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id})[0]||'',o:document.querySelectorAll('.option').length,n:!!document.getElementById('nextBtn')})")
    echo "  第 $i 轮: $S"
    case "$S" in *screen-ending*) echo "  → 已到结局页"; break ;; esac
    R click ".option:nth-child(1)" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
    R click "#nextBtn" >/dev/null 2>&1; R wait 1100 >/dev/null 2>&1
  done

  echo ""
  echo "--- 结局页 ---"
  R eval "JSON.stringify({
    active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),
    badge:(document.querySelector('.ending-badge')||{}).textContent,
    stats:[].map.call(document.querySelectorAll('.ending-stats .stat'),function(s){return s.querySelector('.stat-label').textContent+'='+s.querySelector('.stat-val').textContent}),
    imgs:(function(){var a=[].slice.call(document.querySelectorAll('img'));return {total:a.length,ok:a.filter(function(i){return i.complete&&i.naturalWidth>0}).length,fail:a.filter(function(i){return i.complete&&i.naturalWidth===0}).map(function(i){return i.src.slice(0,30)})}})()
  })"
  R screenshot "$OUT/SINGLE_${LABEL}_ending.png" >/dev/null 2>&1
else
  echo ""
  echo "--- 轻量检查：进入一场看头图 ---"
  R click "#startBtn" >/dev/null 2>&1; R wait 1000 >/dev/null 2>&1
  R click ".type-card[data-type='INTJ']" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
  R click "#gStartM" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1
  R click "#introStart" >/dev/null 2>&1; R wait 2000 >/dev/null 2>&1
  R eval "JSON.stringify({
    active:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),
    hero:(function(){var i=document.querySelector('.scene-hero img');return i?{w:i.naturalWidth,h:i.naturalHeight,done:i.complete,uri:i.src.slice(0,24)}:'no-hero'})(),
    options:document.querySelectorAll('.option').length,
    badgeAvatar:(function(){var i=document.querySelector('.scene-avatar img');return i?{w:i.naturalWidth,done:i.complete}:'none'})()
  })"
  R screenshot "$OUT/SINGLE_${LABEL}_scene.png" >/dev/null 2>&1
fi

echo ""
echo "--- 控制台错误 ---"
R errors 2>&1 | tail -12
echo "--- 控制台日志（尾部）---"
R console 2>&1 | tail -6

R close --all >/dev/null 2>&1
echo ""
echo "done [$LABEL]"
