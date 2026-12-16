#!/usr/bin/env bash
# 表情差分浏览器验收：场景头图是否随心情档真的换图（src 变化 + object-position 变化）
# 用法: bash tools/verify_shots_diffs.sh   （需先起 tools/server.js 8941）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
URL="http://127.0.0.1:8941/"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" set viewport 760 1600

walk () {  # $1=type $2=M|F $3=选项序号 $4=标记
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$2').click();document.getElementById('introStart').click();"
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$4] scene1 mood='+window.MBTI.moodFor(s.score).label+' | src='+h.getAttribute('src')+' | pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/ds_$4_before.png"
  "$NODE" "$AB" eval "document.querySelectorAll('.option')[$3].click();"
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$4] after  mood='+window.MBTI.moodFor(s.score).label+' | src='+h.getAttribute('src')+' | pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/ds_$4_after.png"
}

walk INTJ M 0 intj_good
walk INTJ F 2 intj_bad
walk INTP F 0 intp_good
walk INTP M 2 intp_bad
echo done
