#!/usr/bin/env bash
# 自由对话模式 · 浏览器端到端验收（走满 10 轮 → 真结局）
# 前提：静态服务 8941 在跑；mock 大模型 9500 在跑（tools/mock_llm.js）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

ev() { "$NODE" "$AB" eval "$1" 2>&1; }
st() { "$NODE" "$AB" "$@" >/dev/null 2>&1; }

st close --all
st set viewport 900 1150
st open "http://127.0.0.1:8941/?r=$RANDOM"
st wait 2200

echo "=== 1. 标题页入口"
ev "(function(){var b=document.getElementById('freeBtn');return b?('btn='+b.textContent.trim()):'NO-BTN';})()"

echo "=== 2. 进入选角页"
ev "(function(){document.getElementById('freeBtn').click();return 'clicked';})()"
ev "document.querySelector('.screen.is-active').id"
ev "(function(){return 'sub='+document.getElementById('selectSub').textContent.slice(0,26);})()"

echo "=== 3. 选 INTJ → 男"
ev "(function(){document.querySelector('.type-card[data-type=INTJ]').click();return 'type-ok';})()"
ev "document.querySelector('.screen.is-active').id"
ev "(function(){document.getElementById('gStartM').click();return 'gender-ok';})()"
ev "document.querySelector('.screen.is-active').id"
ev "(function(){var c=document.querySelectorAll('#freeSetupWrap .fc-card');return 'cards='+c.length+' head='+document.querySelector('.fc-head-name').textContent;})()"
"$NODE" "$AB" screenshot "$OUT/FREE_setup.png" >/dev/null 2>&1

echo "=== 4. 填配置 + 测试连接"
ev "(function(){document.getElementById('fcBase').value='http://127.0.0.1:9500/v1';document.getElementById('fcModel').value='mock';document.getElementById('fcKey').value='sk-test';return 'filled';})()"
ev "(function(){document.getElementById('fcTest').click();return 'testing';})()"
st wait 1600
ev "(function(){return 'status='+document.getElementById('fcStatus').textContent;})()"

echo "=== 5. 开场白"
ev "(function(){document.getElementById('fcStart').click();return 'started';})()"
st wait 2200
ev "document.querySelector('.screen.is-active').id"
ev "(function(){var b=document.querySelectorAll('#fcStream .fc-msg.them .fc-bubble');return 'them='+b.length+' you='+document.querySelectorAll('#fcStream .fc-msg.you').length+' | '+(b[0]?b[0].textContent.slice(0,34):'');})()"
ev "(function(){return 'hudAff='+document.getElementById('fcAff').textContent.trim()+' dots='+document.querySelectorAll('#freeHud .fc-dot').length;})()"
"$NODE" "$AB" screenshot "$OUT/FREE_chat_open.png" >/dev/null 2>&1

echo "=== 6. 走满 10 轮（每轮 +6）"
for i in $(seq 1 10); do
  ev "(function(){document.getElementById('fcInput').value='我理解你，你说的那个前提确实站不住';document.getElementById('fcSend').click();return 'sent';})()" >/dev/null
  st wait 1200
  echo "  round $i: $(ev "(function(){return document.getElementById('fcAff').textContent.trim();})()")"
done
ev "(function(){return 'you='+document.querySelectorAll('#fcStream .fc-msg.you').length+' them='+document.querySelectorAll('#fcStream .fc-msg.them').length;})()"
echo "--- 最后一轮 delta 显示 ---"
ev "(function(){var d=document.querySelectorAll('#fcStream .fc-delta');var a=[];for(var i=0;i<d.length;i++)a.push(d[i].textContent);return a.join(' ');})()"
ev "(function(){var b=document.getElementById('fcToEnding');return b?('endBtn='+b.textContent):'NO-END-BTN';})()"
"$NODE" "$AB" screenshot "$OUT/FREE_chat_end.png" >/dev/null 2>&1

echo "=== 7. 结局页"
ev "(function(){document.getElementById('fcToEnding').click();return 'to-ending';})()"
st wait 900
ev "document.querySelector('.screen.is-active').id"
ev "(function(){var st=document.querySelectorAll('.ending-stats .stat');var a=[];for(var i=0;i<st.length;i++)a.push(st[i].querySelector('.stat-label').textContent+' = '+st[i].querySelector('.stat-val').textContent);return 'badge='+document.querySelector('.ending-badge').textContent+' | '+a.join(' | ');})()"
"$NODE" "$AB" screenshot "$OUT/FREE_ending.png" >/dev/null 2>&1
echo "=== done ==="
