#!/usr/bin/env bash
# SJ 批 + INTP 重出的头图取景抽查
export AGENT_BROWSER_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
URL="http://127.0.0.1:8936/"

cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1
"$NODE" "$AB" set viewport 720 1560

shot () {  # $1=类型 $2=m|f $3=输出名
  local G
  G=$(echo "$2" | tr 'a-z' 'A-Z')   # 元素 id 是大写 gStartM / gStartF
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$G').click();document.getElementById('introStart').click();"
  "$NODE" "$AB" screenshot "$OUT/$3"
}

shot ISTJ m sj_scene_ISTJ_m.png
shot ISTJ f sj_scene_ISTJ_f.png
shot ISFJ m sj_scene_ISFJ_m.png
shot ISFJ f sj_scene_ISFJ_f.png
shot ESTJ m sj_scene_ESTJ_m.png
shot ESTJ f sj_scene_ESTJ_f.png
shot ESFJ m sj_scene_ESFJ_m.png
shot ESFJ f sj_scene_ESFJ_f.png
shot INTP m fix_scene_INTP_m.png
shot INTP f fix_scene_INTP_f.png
echo "=== done ==="
