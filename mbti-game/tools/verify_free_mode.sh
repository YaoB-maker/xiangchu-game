#!/usr/bin/env bash
# 验收：两个模式共用选角/性别页时，模式不会串位
#   - 自由模式 → 性别页「返回」→ 选角页，应仍是自由模式
#   - 剧本模式走同一链路，应仍是剧本模式（回归）
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

ev() { "$NODE" "$AB" eval "$1" 2>&1; }
st() { "$NODE" "$AB" "$@" >/dev/null 2>&1; }
which_sub() { ev "(function(){var s=document.getElementById('selectSub').textContent;return s.indexOf('大模型扮演')>=0?'自由模式':'剧本模式';})()"; }

st close --all
st set viewport 900 1000
st open "http://127.0.0.1:8941/?r=$RANDOM"
st wait 2000

echo "=== A. 自由模式的模式保持 ==="
ev "(function(){document.getElementById('freeBtn').click();return 1;})()" >/dev/null
echo "  进选角页           -> $(which_sub)"
ev "(function(){document.querySelector('.type-card[data-type=INTJ]').click();return 1;})()" >/dev/null
echo "  选 INTJ 后所在页   -> $(ev "document.querySelector('.screen.is-active').id")"
ev "(function(){document.getElementById('backFromGender').click();return 1;})()" >/dev/null
echo "  性别页点返回后     -> $(ev "document.querySelector('.screen.is-active').id") / $(which_sub)"
ev "(function(){document.querySelector('.type-card[data-type=INFP]').click();return 1;})()" >/dev/null
ev "(function(){document.getElementById('gStartF').click();return 1;})()" >/dev/null
st wait 600
echo "  重选 INFP 女 → 应进自由设置页 -> $(ev "document.querySelector('.screen.is-active').id")"
echo "  设置页人物         -> $(ev "(function(){return document.querySelector('.fc-head-name').textContent;})()")"
echo "  设置页再返回后     -> $(ev "(function(){document.getElementById('fcSetupBack').click();return document.getElementById('selectSub').textContent.indexOf('大模型扮演')>=0?'自由模式':'剧本模式';})()")"

echo "=== B. 剧本模式的模式保持（回归） ==="
ev "(function(){document.getElementById('backToTitle').click();return 1;})()" >/dev/null
st wait 400
ev "(function(){document.getElementById('startBtn').click();return 1;})()" >/dev/null
echo "  进选角页           -> $(which_sub)"
ev "(function(){document.querySelector('.type-card[data-type=ENTJ]').click();return 1;})()" >/dev/null
ev "(function(){document.getElementById('backFromGender').click();return 1;})()" >/dev/null
echo "  性别页点返回后     -> $(ev "document.querySelector('.screen.is-active').id") / $(which_sub)"
ev "(function(){document.querySelector('.type-card[data-type=ENTJ]').click();return 1;})()" >/dev/null
ev "(function(){document.getElementById('gStartM').click();return 1;})()" >/dev/null
st wait 600
echo "  选 ENTJ 男 → 应进序章 -> $(ev "document.querySelector('.screen.is-active').id")"
echo "  序章人物           -> $(ev "(function(){return document.querySelector('.intro-name').textContent;})()")"
echo "=== done ==="
