#!/usr/bin/env bash
# 线上实拍：进入 ISTJ 第 1 场，截头图，验证新立绘在真实渲染下的样子
set -u
export AGENT_BROWSER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
NODE="C:/Users/Windows/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
AB="node_modules/agent-browser/bin/agent-browser.js"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
cd "C:/Users/Windows/.workbuddy/binaries/node/workspace" || exit 1

"$NODE" "$AB" close --all >/dev/null 2>&1
"$NODE" "$AB" set viewport 1120 1500 >/dev/null 2>&1
"$NODE" "$AB" open "https://mbti-companion-sim.app.workbuddy.host/?r=$RANDOM" >/dev/null 2>&1
"$NODE" "$AB" wait 3500 >/dev/null 2>&1

# 首页
"$NODE" "$AB" screenshot "$OUT/LIVE_V4_home.png" >/dev/null 2>&1
"$NODE" "$AB" click "#startBtn" >/dev/null 2>&1
"$NODE" "$AB" wait 1200 >/dev/null 2>&1

# 选型页：INFOJ -> 找 ISTJ 卡片
"$NODE" "$AB" eval "(function(){var c=[].find.call(document.querySelectorAll('[data-type]'),function(e){return e.getAttribute('data-type')==='ISTJ'});if(c){c.click();return 'clicked'}return 'notfound'})()" 2>&1
"$NODE" "$AB" wait 900 >/dev/null 2>&1
# 性别页：选男
"$NODE" "$AB" eval "(function(){var b=document.querySelectorAll('.gender-btn,#screen-gender .card,#screen-gender button');var t=[].find.call(b,function(e){return /男/.test(e.textContent)})||b[0];if(t){t.click();return 'gender'}return 'nogender'})()" 2>&1
"$NODE" "$AB" wait 1400 >/dev/null 2>&1
# 序章：继续
"$NODE" "$AB" eval "(function(){var b=document.querySelector('#screen-intro button,.btn-primary');if(b){b.click();return 'go'}return 'nogo'})()" 2>&1
"$NODE" "$AB" wait 1800 >/dev/null 2>&1

echo "--- 场景状态 ---"
"$NODE" "$AB" eval "JSON.stringify({hero:(document.querySelector('.scene-hero img')||{}).src,loaded:!!(document.querySelector('.scene-hero img')&&document.querySelector('.scene-hero img').naturalWidth>0),opts:document.querySelectorAll('#screen-scene .opt,.option').length,err:(window.__errs||[]).length})" 2>&1
"$NODE" "$AB" screenshot "$OUT/LIVE_V4_ISTJ_scene.png" >/dev/null 2>&1
echo "shot=$(stat -c %s "$OUT/LIVE_V4_ISTJ_scene.png" 2>/dev/null || echo 0) bytes"
"$NODE" "$AB" close --all >/dev/null 2>&1
echo done
