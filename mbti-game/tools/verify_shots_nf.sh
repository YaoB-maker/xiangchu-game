#!/usr/bin/env bash
# NF 批头图取景抽查
export AGENT_BROWSER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8935/"

cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1
"$NODE" "$AB" set viewport 720 1560

shot () {  # $1=类型 $2=m|f $3=输出名
  local G
  G=$(echo "$2" | tr 'a-z' 'A-Z')   # 元素 id 是大写 gStartM / gStartF
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$G').click();document.getElementById('introStart').click();"
  "$NODE" "$AB" screenshot "$OUT/$3"
}

shot INFJ f nf_scene_INFJ_f.png
shot INFP f nf_scene_INFP_f.png
shot ENFJ m nf_scene_ENFJ_m.png
shot ENFP m nf_scene_ENFP_m.png
echo "=== done ==="
