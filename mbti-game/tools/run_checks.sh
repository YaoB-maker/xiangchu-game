#!/usr/bin/env bash
set -e
cd "C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game"
N="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
echo "=== validate ==="
"$N" tools/validate.js
echo "=== check_manifest ==="
"$N" tools/check_manifest.js
echo "=== smoke ==="
NODE_PATH="C:/Users/Windows/.workbuddy/binaries/node/workspace/node_modules" "$N" tools/smoke.js
echo "=== smoke_free（自由对话模式逻辑）==="
NODE_PATH="C:/Users/Windows/.workbuddy/binaries/node/workspace/node_modules" "$N" tools/smoke_free.js
echo "=== check_doom_mood（踩雷后心情必须锁「疏离」）==="
"$N" tools/check_doom_mood.js
