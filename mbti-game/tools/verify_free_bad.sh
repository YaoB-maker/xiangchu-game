#!/usr/bin/env bash
# 自由对话模式 · 验收分支二：好感度归零 → 提前结束（不需要走满 10 轮）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

ev() { "$NODE" "$AB" eval "$1" 2>&1; }
st() { "$NODE" "$AB" "$@" >/dev/null 2>&1; }
say() {
  ev "(function(){document.getElementById('fcInput').value='$1';document.getElementById('fcSend').click();return 'sent';})()" >/dev/null
  st wait 1200
  echo "  $2 -> $(ev "(function(){return document.getElementById('fcAff').textContent.trim();})()")"
}

st close --all
st set viewport 900 1150
st open "http://127.0.0.1:8941/?r=$RANDOM"
st wait 2000
ev "(function(){document.getElementById('freeBtn').click();return 1;})()" >/dev/null
ev "(function(){document.querySelector('.type-card[data-type=INTJ]').click();return 1;})()" >/dev/null
ev "(function(){document.getElementById('gStartM').click();return 1;})()" >/dev/null
st wait 700
ev "(function(){document.getElementById('fcBase').value='http://127.0.0.1:9500/v1';document.getElementById('fcModel').value='mock';document.getElementById('fcKey').value='sk-test';return 1;})()" >/dev/null
ev "(function(){document.getElementById('fcStart').click();return 1;})()" >/dev/null
st wait 2200
echo "进对话页: $(ev "document.querySelector('.screen.is-active').id")"
echo "开场好感度: $(ev "(function(){return document.getElementById('fcAff').textContent.trim();})()")"

echo "=== 逐轮（第 3、4 轮故意踩雷）"
say '我理解你，你那个前提确实站不住' 'r1 +6'
say '今天天气不错' 'r2 +2'
say '你真没用，闭嘴吧' 'r3 -12'
say '说实话你就是笨' 'r4 -12（应归零）'

echo "=== 是否提前结束（未走满 10 轮）"
ev "(function(){var b=document.getElementById('fcToEnding');return b?'endBtn='+b.textContent:'NO-END-BTN';})()"
ev "(function(){return '轮次标记='+document.getElementById('fcRound').textContent+' | 消息数 you='+document.querySelectorAll('#fcStream .fc-msg.you').length+' them='+document.querySelectorAll('#fcStream .fc-msg.them').length;})()"
ev "(function(){return '输入区 disabled='+document.getElementById('fcInput').disabled+' | 按钮='+document.getElementById('fcSend').textContent;})()"
"$NODE" "$AB" screenshot "$OUT/FREE_zero_end.png" >/dev/null 2>&1

echo "=== 结局页"
ev "(function(){document.getElementById('fcToEnding').click();return 1;})()" >/dev/null
st wait 800
ev "(function(){var s=document.querySelectorAll('.ending-stats .stat-val');return 'badge='+document.querySelector('.ending-badge').textContent+' | score='+s[0].textContent+' | rounds='+s[1].textContent;})()"
"$NODE" "$AB" screenshot "$OUT/FREE_ending_broken.png" >/dev/null 2>&1
echo "=== done ==="
