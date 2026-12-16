#!/usr/bin/env bash
# ENTP warm 眼神版对照：base | cold | warm旧 | warm新
set -e
G="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
B="$G/NT_batch"
GEN="$G/diffs/gen"
FIX="$G/diffs/ENTP_fix"
OUT="$G/diffs/sheets"
PY="C:/Users/Windows/anaconda3/python.exe"
T="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools"

BASE_M="$B/半写实生活感场景插画_一位_25_岁的中国男性_深棕色微卷短_2026-10-09T01-32-05.png"
BASE_F="$B/半写实生活感场景插画_一位_24_岁的中国女性_深棕色齐肩微_2026-10-09T01-32-05.png"
COLD_M="$GEN/眉眼带笑男性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-17.png"
COLD_F="$GEN/眉眼带笑女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-20.png"
W1_M="$GEN/眉眼带笑男性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-54.png"
W1_F="$GEN/眉眼带笑女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-54.png"
W2_M="$FIX/眉眼带笑男性_改为_眼神锁定的亲近__以输入图为基准做表情差_2026-10-09T03-21-37.png"
W2_F="$FIX/眉眼带笑女性_改为_眼神锁定的亲近__以输入图为基准做表情差_2026-10-09T03-21-37.png"

"$PY" "$T/diff_grid3.py" "$OUT/ENTP_fix.jpg" 520 1.0 "base 平常|cold 疏离|warm 旧版|warm 眼神版" \
  "ENTP m|$BASE_M|$COLD_M|$W1_M|$W2_M" \
  "ENTP f|$BASE_F|$COLD_F|$W1_F|$W2_F"

"$PY" "$T/diff_grid3.py" "$OUT/ENTP_fix_zoom.jpg" 520 0.42 "base 平常|cold 疏离|warm 旧版|warm 眼神版" \
  "ENTP m|$BASE_M|$COLD_M|$W1_M|$W2_M" \
  "ENTP f|$BASE_F|$COLD_F|$W1_F|$W2_F"
