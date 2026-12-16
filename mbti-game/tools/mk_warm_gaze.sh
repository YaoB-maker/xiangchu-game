#!/usr/bin/env bash
# 检查其余各型 warm 档是否存在「正脸看镜头」的方向问题
set -e
ROOT="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game"
PY="C:/Users/Windows/anaconda3/python.exe"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
OUT="$A/diffs/sheets"

B_INTJM="$A/INTJ_new/半写实生活感场景插画_一位_26_岁的中国男性_身形清瘦_黑_2026-10-09T01-19-12.png"
B_INTJF="$A/INTJ_new/半写实生活感场景插画_一位_27_岁的中国女性_身形清瘦_黑_2026-10-09T01-19-13.png"
W_INTJM="$A/diffs/INTJ_m_warm_v5/以输入图为基准做表情与姿态差分_保持同一个人物的五官脸型_同_2026-10-09T02-57-34.png"
W_INTJF="$A/diffs/INTJ_f/把这张插画改成_松动温和的一刻__以输入图为基准做表情与姿态_2026-10-09T02-59-42.png"
B_INTPM="$A/INTP_fix/半写实生活感场景插画_一位_25_岁的中国男性_身形松弛微驼_2026-10-09T02-04-23.png"
B_INTPF="$A/INTP_fix/半写实生活感场景插画_一位_24_岁的中国女性_身形松弛_深_2026-10-09T02-04-23.png"
W_INTPM="$A/diffs/gen/松弛微驼男性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-54.png"
W_INTPF="$A/diffs/gen/松弛微驼女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-50.png"
B_ENTJM="$A/NT_batch/半写实生活感场景插画_一位_29_岁的中国男性_身形挺拔_肩_2026-10-09T01-32-06.png"
B_ENTJF="$A/NT_batch/半写实生活感场景插画_一位_28_岁的中国女性_身形挺拔_肩_2026-10-09T01-32-08.png"
W_ENTJM="$A/diffs/gen/挺拔利落男性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-48.png"
W_ENTJF="$A/diffs/gen/挺拔利落女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-51.png"

B_INFJM="$A/NF_batch/半写实生活感场景插画_一位_28_岁的中国男性_身形清瘦_黑_2026-10-09T01-58-58.png"
B_INFJF="$A/NF_batch/半写实生活感场景插画_一位_27_岁的中国女性_身形清瘦_黑_2026-10-09T01-59-03.png"
W_INFJM="$A/diffs/gen/图书馆窗边持杯男性_改为_松动温和__以输入图为基准做表情与_2026-10-09T03-25-08.png"
W_INFJF="$A/diffs/gen/书房读信女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-25-08.png"
B_INFPM="$A/NF_batch/半写实生活感场景插画_一位_24_岁的中国男性_身形柔软清瘦_2026-10-09T01-59-06.png"
B_INFPF="$A/NF_fix2/半写实生活感场景插画_一位_23_岁的中国女性_身形柔软清瘦_2026-10-09T02-34-51.png"
W_INFPM="$A/diffs/gen/床上看报男性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-25-07.png"
W_INFPF="$A/diffs/gen/床上翻画册女性_改为_松动温和__以输入图为基准做表情与姿态_2026-10-09T03-25-03.png"
B_ENFJM="$A/NF_fix2/半写实生活感场景插画_一位_30_岁的中国男性_身形挺拔但肩_2026-10-09T02-35-18.png"
B_ENFJF="$A/NF_fix2/半写实生活感场景插画_一位_29_岁的中国女性_身形挺拔但肩_2026-10-09T02-35-42.png"
W_ENFJM="$A/diffs/gen/咖啡馆门前男性_改为_松动温和__以输入图为基准做表情与姿态_2026-10-09T03-25-03.png"
W_ENFJF="$A/diffs/gen/咖啡馆窗边女性_改为_松动温和__以输入图为基准做表情与姿态_2026-10-09T03-25-17.png"

cd "$ROOT"
"$PY" tools/diff_face.py "$OUT/warm_gaze_nt.jpg" 340 "base 平常|warm 亲近" "0.16,0.84,0.04,0.42" \
  "INTJ_m|$B_INTJM|$W_INTJM" "INTJ_f|$B_INTJF|$W_INTJF" \
  "INTP_m|$B_INTPM|$W_INTPM" "INTP_f|$B_INTPF|$W_INTPF" \
  "ENTJ_m|$B_ENTJM|$W_ENTJM" "ENTJ_f|$B_ENTJF|$W_ENTJF"

"$PY" tools/diff_face.py "$OUT/warm_gaze_nf.jpg" 340 "base 平常|warm 亲近" "0.16,0.84,0.04,0.42" \
  "INFJ_m|$B_INFJM|$W_INFJM" "INFJ_f|$B_INFJF|$W_INFJF" \
  "INFP_m|$B_INFPM|$W_INFPM" "INFP_f|$B_INFPF|$W_INFPF" \
  "ENFJ_m|$B_ENFJM|$W_ENFJM" "ENFJ_f|$B_ENFJF|$W_ENFJF"
