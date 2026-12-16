#!/usr/bin/env bash
# 补充验收：A) INTJ 走满 5 幕拿结局页  B) 无立绘类型(INFP)的降级占位
export AGENT_BROWSER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8934/"

cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

echo "=== A) INTJ 走到结局页 ==="
"$NODE" "$AB" open "$URL"
"$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"INTJ\"]').click();document.getElementById('gStartF').click();document.getElementById('introStart').click();"
"$NODE" "$AB" eval "for(var i=0;i<5;i++){document.querySelectorAll('#optionsWrap .option')[0].click();document.getElementById('nextBtn').click();}"
"$NODE" "$AB" screenshot "$OUT/8_ending_INTJ.png"

echo "=== B) INFP(无立绘) 降级占位 ==="
"$NODE" "$AB" open "$URL"
"$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"INFP\"]').click();"
"$NODE" "$AB" screenshot "$OUT/9_gender_noimg.png"
"$NODE" "$AB" eval "document.getElementById('gStartM').click()"
"$NODE" "$AB" screenshot "$OUT/10_intro_noimg.png"
"$NODE" "$AB" eval "document.getElementById('introStart').click()"
"$NODE" "$AB" screenshot "$OUT/11_scene_noimg.png"

echo "=== C) 低好感度 → mood-cold 滤镜 ==="
"$NODE" "$AB" open "$URL"
"$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"INTJ\"]').click();document.getElementById('gStartM').click();document.getElementById('introStart').click();"
"$NODE" "$AB" eval "document.querySelectorAll('#optionsWrap .option')[2].click()"
"$NODE" "$AB" eval "document.getElementById('nextBtn').click();document.querySelectorAll('#optionsWrap .option')[2].click()"
"$NODE" "$AB" screenshot "$OUT/12_moodcold_INTJ.png"

echo "=== done ==="
