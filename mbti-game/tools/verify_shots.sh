#!/usr/bin/env bash
# 浏览器全流程截图验收脚本（agent-browser）
# 用法： bash tools/verify_shots.sh
export AGENT_BROWSER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8934/"
TYPE="INTJ"

mkdir -p "$OUT"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

echo "--- set viewport (必须在 open 之前) ---"
"$NODE" "$AB" set viewport 720 1560
echo "--- open ---"
"$NODE" "$AB" open "$URL"
"$NODE" "$AB" screenshot "$OUT/1_title.png"

echo "--- 选角 ---"
"$NODE" "$AB" eval "document.getElementById('startBtn').click()"
"$NODE" "$AB" screenshot "$OUT/2_select.png"

echo "--- 性别 ---"
"$NODE" "$AB" eval "document.querySelector('.type-card[data-type=\"$TYPE\"]').click()"
"$NODE" "$AB" screenshot "$OUT/3_gender.png"

echo "--- 序章 ---"
"$NODE" "$AB" eval "document.getElementById('gStartM').click()"
"$NODE" "$AB" screenshot "$OUT/4_intro.png"

echo "--- 场景 ---"
"$NODE" "$AB" eval "document.getElementById('introStart').click()"
"$NODE" "$AB" screenshot "$OUT/5_scene.png"

echo "--- 反馈 ---"
"$NODE" "$AB" eval "document.querySelectorAll('#optionsWrap .option')[0].click()"
"$NODE" "$AB" screenshot "$OUT/6_feedback.png"

echo "--- 结局 ---"
"$NODE" "$AB" eval "for(var i=0;i<4;i++){document.querySelectorAll('#optionsWrap .option')[0].click();document.getElementById('nextBtn').click();}"
"$NODE" "$AB" screenshot "$OUT/7_ending.png"

ls -la "$OUT"
