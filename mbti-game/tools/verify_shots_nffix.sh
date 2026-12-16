#!/usr/bin/env bash
# NF 重出三张的浏览器验收：场景头图 + 序章头像 + 性别卡头像
# 用法: bash tools/verify_shots_nffix.sh   （需先起 tools/server.js <port>，改下面 URL）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
URL="http://127.0.0.1:8938/"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" set viewport 720 1560

shot () {  # $1=类型 $2=M|F $3=输出名
  "$NODE" "$AB" open "$URL"
  "$NODE" "$AB" eval "document.getElementById('startBtn').click();document.querySelector('.type-card[data-type=\"$1\"]').click();document.getElementById('gStart$2').click();"
  "$NODE" "$AB" screenshot "$OUT/$3_intro.png"
  "$NODE" "$AB" eval "document.getElementById('introStart').click();"
  "$NODE" "$AB" screenshot "$OUT/$3_scene.png"
}

shot INFP F nff_INFP_f
shot ENFJ M nff_ENFJ_m
shot ENFJ F nff_ENFJ_f
echo "done"
