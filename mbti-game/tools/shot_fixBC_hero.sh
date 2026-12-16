#!/usr/bin/env bash
# B/C 批（换场景 / 补紫 / 改姿态）验收：用真实 .scene-hero 渲染 10 个角色的 base/cold/warm
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="${1:-http://127.0.0.1:8941/}"
TYPES="${2:-INFJ_m,INFJ_f,INFP_m,INFP_f,INTJ_m,INTJ_f,ENTP_m,ENTP_f,ISTP_f,ENTJ_f}"
NAME="${3:-FIXBC_hero_check}"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1240 3400 >/dev/null 2>&1
"$NODE" "$AB" open "${URL}tools/hero_check.html?t=${TYPES}&r=$RANDOM" >/dev/null 2>&1
"$NODE" "$AB" wait 4000 >/dev/null 2>&1
echo "--- 渲染统计 ---"
"$NODE" "$AB" eval "JSON.stringify({hero:document.querySelectorAll('.scene-hero').length,img:document.querySelectorAll('.scene-hero img').length,loaded:[].filter.call(document.querySelectorAll('.scene-hero img'),function(i){return i.complete&&i.naturalWidth>0}).length,failed:[].filter.call(document.querySelectorAll('.scene-hero img'),function(i){return i.complete&&i.naturalWidth===0}).map(function(i){return i.src.split('/').pop()})})" 2>&1
"$NODE" "$AB" screenshot "$OUT/${NAME}.png" >/dev/null 2>&1
echo "shot=$(stat -c %s "$OUT/${NAME}.png" 2>/dev/null || echo 0) bytes"
"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
