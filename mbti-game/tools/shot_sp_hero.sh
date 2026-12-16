#!/usr/bin/env bash
# SP 批差分头图验收（定向验收页，读 manifest 直接渲染真实 .scene-hero）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

shot() {   # $1 = 输出名  $2 = 类型列表
  for i in 1 2 3; do
    "$NODE" "$AB" open "http://127.0.0.1:8941/tools/hero_check.html?t=$2&r=$RANDOM" >/dev/null 2>&1
    "$NODE" "$AB" wait 2200 >/dev/null 2>&1
    echo "  $("$NODE" "$AB" eval "document.querySelectorAll('.scene-hero').length + ' hero, ' + [].filter.call(document.querySelectorAll('.scene-hero img'), function(i){return i.complete && i.naturalWidth > 0;}).length + ' loaded'" 2>&1)"
    "$NODE" "$AB" screenshot "$OUT/$1.png" >/dev/null 2>&1
    s=$(stat -c %s "$OUT/$1.png" 2>/dev/null || echo 0)
    echo "  $1 shot=$s bytes"
    if [ "$s" -gt 60000 ]; then break; fi
  done
}

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1180 >/dev/null 2>&1

echo "== ISTP / ISFP =="
shot SP_hero_A "ISTP_m,ISTP_f,ISFP_m,ISFP_f"
echo "== ESTP / ESFP =="
shot SP_hero_B "ESTP_m,ESTP_f,ESFP_m,ESFP_f"
"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
