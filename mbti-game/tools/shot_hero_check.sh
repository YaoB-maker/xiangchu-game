#!/usr/bin/env bash
# 头图差分验收页截图（单次 open → 等 → 截图，避免 viewport 变更导致标签页重置）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1500 >/dev/null 2>&1

for i in 1 2 3; do
  "$NODE" "$AB" open "http://127.0.0.1:8941/tools/hero_check.html?r=$RANDOM" >/dev/null 2>&1
  "$NODE" "$AB" wait 2500 >/dev/null 2>&1
  echo "$("$NODE" "$AB" eval "document.querySelectorAll('.scene-hero').length + ' imgs=' + document.querySelectorAll('.scene-hero img').length + ' loaded=' + [].filter.call(document.querySelectorAll('.scene-hero img'), function(i){return i.complete && i.naturalWidth > 0;}).length" 2>&1)"
  "$NODE" "$AB" screenshot "$OUT/hero_check.png" >/dev/null 2>&1
  s=$(stat -c %s "$OUT/hero_check.png" 2>/dev/null || echo 0)
  echo "  shot=$s bytes"
  if [ "$s" -gt 60000 ]; then break; fi
done
echo done
