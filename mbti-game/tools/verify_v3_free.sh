#!/usr/bin/env bash
# 自由对话模式 · v3 端到端验收（走满 MAX_ROUNDS=20 → 结局页）
# 前提：静态服务 8941 在跑；mock 大模型 9500 在跑（tools/mock_llm.js）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
BASE="${1:-http://127.0.0.1:8941/}"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

ev() { "$NODE" "$AB" eval "$1" 2>&1; }
st() { "$NODE" "$AB" "$@" >/dev/null 2>&1; }

st close --all
st set viewport 900 1200
st open "$BASE?r=$RANDOM"
st wait 2200
ev "(function(){localStorage.clear();return 'cleared';})()" >/dev/null
st open "$BASE?r=$RANDOM"
st wait 2000

echo "=== 1. 进入自由对话模式 ==="
ev "(function(){document.getElementById('freeBtn').click();return 'ok';})()" >/dev/null
st wait 700
ev "(function(){document.querySelector('.type-card[data-type=INTJ]').click();return 'ok';})()" >/dev/null
st wait 700
ev "(function(){document.getElementById('gStartM').click();return 'ok';})()" >/dev/null
st wait 900
ev "document.querySelector('.screen.is-active').id"

echo "=== 2. 配置 + 连通性 ==="
ev "(function(){document.getElementById('fcBase').value='http://127.0.0.1:9500/v1';document.getElementById('fcModel').value='mock';document.getElementById('fcKey').value='sk-test';return 'filled';})()" >/dev/null
ev "(function(){document.getElementById('fcTest').click();return 'testing';})()" >/dev/null
st wait 1600
ev "(function(){return 'status='+document.getElementById('fcStatus').textContent;})()"

echo "=== 3. 开场白 ==="
ev "(function(){document.getElementById('fcStart').click();return 'started';})()" >/dev/null
st wait 2400
ev "(function(){return 'aff='+document.getElementById('fcAff').textContent.trim()+' dots='+document.querySelectorAll('#freeHud .fc-dot').length;})()"

echo "=== 4. 走满 20 轮（每轮 +6）==="
for i in $(seq 1 20); do
  ev "(function(){document.getElementById('fcInput').value='我理解你，你说的那个前提确实站不住';document.getElementById('fcSend').click();return 'sent';})()" >/dev/null
  st wait 1100
  if [ $((i % 5)) -eq 0 ]; then echo "  round $i: $(ev "(function(){return document.getElementById('fcAff').textContent.trim();})()")"; fi
done
st wait 1200
ev "(function(){return 'you='+document.querySelectorAll('#fcStream .fc-msg.you').length+' them='+document.querySelectorAll('#fcStream .fc-msg.them').length;})()"
ev "(function(){var b=document.getElementById('fcToEnding');return b?('endBtn='+b.textContent):'NO-END-BTN';})()"
"$NODE" "$AB" screenshot "$OUT/V3_free_end.png" >/dev/null 2>&1

echo "=== 5. 结局页 ==="
ev "(function(){var b=document.getElementById('fcToEnding');if(b){b.click();return 'to-ending';}return 'NO-BTN';})()"
st wait 1000
ev "document.querySelector('.screen.is-active').id"
ev "(function(){var st=document.querySelectorAll('.ending-stats .stat');var a=[];for(var i=0;i<st.length;i++)a.push(st[i].querySelector('.stat-label').textContent+' = '+st[i].querySelector('.stat-val').textContent);return 'badge='+document.querySelector('.ending-badge').textContent+' | '+a.join(' | ')+' | 正文长度='+document.querySelector('.ending-text,.ending-card,#endingWrap').textContent.length;})()"
"$NODE" "$AB" screenshot "$OUT/V3_free_ending.png" >/dev/null 2>&1
st close --all
echo "=== done ==="
