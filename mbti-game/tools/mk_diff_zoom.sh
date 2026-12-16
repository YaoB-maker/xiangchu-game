#!/usr/bin/env bash
set -e
PY="C:/Users/Windows/anaconda3/python.exe"
TOOLS="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools"
S="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
OUT="$S/diffs/INTJ_m_zoom2.jpg"

"$PY" "$TOOLS/diff_zoom.py" "$OUT" 0.46 \
  "base" "$S/INTJ_new/半写实生活感场景插画_一位_26_岁的中国男性_身形清瘦_黑_2026-10-09T01-19-12.png" \
  "cold - low" "$S/diffs/INTJ_m_cold/以输入图为基准做表情差分_保留同一个人的五官与脸型_同一个房_2026-10-09T02-47-59.png" \
  "cold - medium" "$S/diffs/INTJ_m_cold_mid/以输入图为基准做表情差分_保留同一个人的五官与脸型_同一个房_2026-10-09T02-49-33.png" \
  "warm - low" "$S/diffs/INTJ_m_warm/以输入图为基准做表情差分_保留同一个人的五官与脸型_同一个房_2026-10-09T02-47-22.png"
