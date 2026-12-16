#!/usr/bin/env bash
# NF 批 冷/暖切换验收
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
URL="http://127.0.0.1:8941/"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" set viewport 760 1600

sw () {  # $1=type $2=M|F $3=tag
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$2').click();document.getElementById('introStart').click();"
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$3] 起步 mood='+window.MBTI.moodFor(s.score).label+'('+s.score+') src='+h.getAttribute('src').split('/').pop();})()"
  "$NODE" "$AB" eval "document.querySelectorAll('.option')[0].click();window.MBTI.getState().score=95;document.getElementById('nextBtn').click();"
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$3] 推满 mood='+window.MBTI.moodFor(s.score).label+'('+s.score+') src='+h.getAttribute('src').split('/').pop()+' pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/nf_$3_warm.png"
  "$NODE" "$AB" eval "document.querySelectorAll('.option')[0].click();window.MBTI.getState().score=0;document.getElementById('nextBtn').click();"
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$3] 归零 mood='+window.MBTI.moodFor(s.score).label+'('+s.score+') src='+h.getAttribute('src').split('/').pop()+' pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/nf_$3_cold.png"
}

sw INFJ M infj_m
sw INFJ F infj_f
sw ENFP M enfp_m
sw ENFP F enfp_f
sw INFP F infp_f
echo done
