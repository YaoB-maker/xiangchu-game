#!/usr/bin/env bash
set -e
PY="C:/Users/Windows/anaconda3/python.exe"
TOOLS="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools"
S="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
BASE="$S/INTJ_new/半写实生活感场景插画_一位_26_岁的中国男性_身形清瘦_黑_2026-10-09T01-19-12.png"
COLD="$S/diffs/INTJ_m_cold_v5/以输入图为基准做表情与姿态差分_保持同一个人物的五官脸型_同_2026-10-09T02-57-09.png"
WARM="$S/diffs/INTJ_m_warm_v5/以输入图为基准做表情与姿态差分_保持同一个人物的五官脸型_同_2026-10-09T02-57-34.png"

"$PY" "$TOOLS/diff_sheet.py" "$S/diffs/_sample4_INTJ_m_full.jpg" \
  "base（平常）" "$BASE" "cold（疏离·后撤）" "$COLD" "warm（亲近·靠近）" "$WARM"

"$PY" "$TOOLS/diff_zoom.py" "$S/diffs/_sample4_INTJ_m_zoom.jpg" 0.40 \
  "base（平常）" "$BASE" "cold（疏离·后撤）" "$COLD" "warm（亲近·靠近）" "$WARM"
