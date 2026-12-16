#!/usr/bin/env bash
# SP 批 8 张头图取景抽查
export AGENT_BROWSER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8937/"

cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1
"$NODE" "$AB" set viewport 720 1560

shot () {  # $1=类型 $2=m|f $3=输出名
  local G
  G=$(echo "$2" | tr 'a-z' 'A-Z')   # 元素 id 是大写 gStartM / gStartF
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$G').click();document.getElementById('introStart').click();"
  "$NODE" "$AB" screenshot "$OUT/$3"
}

shot ISTP m sp_scene_ISTP_m.png
shot ISTP f sp_scene_ISTP_f.png
shot ISFP m sp_scene_ISFP_m.png
shot ISFP f sp_scene_ISFP_f.png
shot ESTP m sp_scene_ESTP_m.png
shot ESTP f sp_scene_ESTP_f.png
shot ESFP m sp_scene_ESFP_m.png
shot ESFP f sp_scene_ESFP_f.png
echo "=== done ==="
