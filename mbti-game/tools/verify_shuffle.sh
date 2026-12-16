#!/usr/bin/env bash
# 验收：① 场景页已无「对话任务」框 ② 选项顺序被打乱 ③ 乱序后点击位置与结算仍对应
#      ④ 刷新后同一场景顺序保持不变
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8941/"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

R() { "$NODE" "$AB" "$@" 2>&1; }

R close --all >/dev/null 2>&1
R set viewport 1120 1500 >/dev/null 2>&1

# 干净开局 → INTJ 男 → 序章 → 场景
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R eval "localStorage.clear(); 'cleared'" >/dev/null 2>&1
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R click "#startBtn" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click ".type-card[data-type='INTJ']" >/dev/null 2>&1; R wait 700 >/dev/null 2>&1
R click "#gStartM" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1

echo "--- 序章文案里是否还提「任务」---"
R eval "[].map.call(document.querySelectorAll('.intro-rule p'),function(p){return p.textContent}).join(' | ')" 2>&1

R click "#introStart" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1

echo ""
echo "--- 场景1：是否还有 .quest 元素 ---"
R eval "'quest块=' + document.querySelectorAll('.quest').length + ' 选项数=' + document.querySelectorAll('.option').length" 2>&1
echo "--- 场景1：选项显示顺序（data-i + 文本前 14 字）---"
R eval "JSON.stringify([].map.call(document.querySelectorAll('.option'),function(b){return b.getAttribute('data-i')+':'+b.querySelector('.opt-text').textContent.slice(0,14)}))" 2>&1
R screenshot "$OUT/SHUF_scene1.png" >/dev/null 2>&1

echo ""
echo "--- 点「显示位置第 1 个」，看被标记的是不是它 ---"
R click ".option:first-child" >/dev/null 2>&1; R wait 900 >/dev/null 2>&1
R eval "JSON.stringify({pickedDataI:[].filter.call(document.querySelectorAll('.option'),function(b){return b.classList.contains('picked')}).map(function(b){return b.getAttribute('data-i')}),pickedText:[].filter.call(document.querySelectorAll('.option'),function(b){return b.classList.contains('picked')}).map(function(b){return b.querySelector('.opt-text').textContent.slice(0,14)}),reactionTags:[].map.call(document.querySelectorAll('.reaction-tags .tagchip'),function(s){return s.textContent}),hasQuestDone:document.querySelectorAll('.quest-done,.quest-fail').length})" 2>&1
R screenshot "$OUT/SHUF_feedback.png" >/dev/null 2>&1

echo ""
echo "--- 续到场景2，比对顺序是否重新洗牌 ---"
R click "#nextBtn" >/dev/null 2>&1; R wait 1000 >/dev/null 2>&1
R eval "JSON.stringify([].map.call(document.querySelectorAll('.option'),function(b){return b.getAttribute('data-i')}))" 2>&1
echo "--- 刷新后点「继续上次」，顺序应与刷新前一致 ---"
R open "$URL" >/dev/null 2>&1; R wait 1500 >/dev/null 2>&1
R click "#continueBtn" >/dev/null 2>&1; R wait 1200 >/dev/null 2>&1
R eval "JSON.stringify({screen:[].map.call(document.querySelectorAll('.screen.is-active'),function(s){return s.id}),order:[].map.call(document.querySelectorAll('.option'),function(b){return b.getAttribute('data-i')})})" 2>&1

R close --all >/dev/null 2>&1
echo done
