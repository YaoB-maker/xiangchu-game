#!/usr/bin/env bash
# ENTP / ENFP warm「笑意渗进眼睛」版验收：冷→暖→冷 切换 + 头图渲染
# 坑：新会话首次 open 可能落在 about:blank → 必须校验 DOM 就绪后重试
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
URL="http://127.0.0.1:8941/"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 760 1600 >/dev/null 2>&1

openpage () {  # 打开首页并确认 DOM 就绪，最多重试 4 次
  local i n
  for i in 1 2 3 4; do
    "$NODE" "$AB" open "$URL?r=$RANDOM$RANDOM" >/dev/null 2>&1
    "$NODE" "$AB" wait 1500 >/dev/null 2>&1
    n=$("$NODE" "$AB" eval "document.querySelectorAll('[id]').length" 2>/dev/null | tr -d '"' | tr -d '\n')
    case "$n" in ''|*[!0-9]*) n=0 ;; esac
    if [ "$n" -gt 5 ]; then echo "  [open ok, ids=$n]" >&2; return 0; fi
  done
  echo "  [open 失败]" >&2
  return 1
}

sw () {  # $1=type $2=M|F $3=tag
  openpage || return 1
  "$NODE" "$AB" click "#startBtn" >/dev/null 2>&1; "$NODE" "$AB" wait 800 >/dev/null 2>&1
  "$NODE" "$AB" click ".type-card[data-type=\"$1\"]" >/dev/null 2>&1; "$NODE" "$AB" wait 800 >/dev/null 2>&1
  "$NODE" "$AB" click "#gStart$2" >/dev/null 2>&1; "$NODE" "$AB" wait 800 >/dev/null 2>&1
  "$NODE" "$AB" click "#introStart" >/dev/null 2>&1; "$NODE" "$AB" wait 1200 >/dev/null 2>&1

  "$NODE" "$AB" eval "document.querySelectorAll('.option')[0].click();window.MBTI.getState().score=95;document.getElementById('nextBtn').click();" >/dev/null 2>&1
  "$NODE" "$AB" wait 1200 >/dev/null 2>&1
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$3] 暖 mood='+window.MBTI.moodFor(s.score).label+' src='+h.getAttribute('src').split('/').pop()+' pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/lf_$3_warm.png" >/dev/null 2>&1

  "$NODE" "$AB" eval "document.querySelectorAll('.option')[0].click();window.MBTI.getState().score=0;document.getElementById('nextBtn').click();" >/dev/null 2>&1
  "$NODE" "$AB" wait 1200 >/dev/null 2>&1
  "$NODE" "$AB" eval "(function(){var s=window.MBTI.getState();var h=document.querySelector('.scene-hero img');return '[$3] 冷 mood='+window.MBTI.moodFor(s.score).label+' src='+h.getAttribute('src').split('/').pop()+' pos='+(h.style.objectPosition||'-');})()"
  "$NODE" "$AB" screenshot "$OUT/lf_$3_cold.png" >/dev/null 2>&1
}

sw ENTP m entp_m
sw ENTP f entp_f
sw ENFP m enfp_m
sw ENFP f enfp_f
echo done
