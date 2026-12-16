#!/usr/bin/env bash
# JS 语法检查（沙箱不接内联复合命令，故落成脚本）
set -u
P="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game"
N="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
for f in js/data-core.js js/data-nt.js js/data-nf.js js/data-sj.js js/data-sp.js js/portraits.js js/engine.js js/freechat.js; do
  printf '%-22s ' "$f"
  if "$N" --check "$P/$f" 2>/tmp/synerr; then echo OK; else echo FAIL; cat /tmp/synerr; fi
done
