#!/usr/bin/env bash
# 大笑型（ENTP / ENFP）warm 修正对照：base | 旧·眼神版 | 新·笑意渗进眼睛
set -e
ROOT="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game"
PY="C:/Users/Windows/anaconda3/python.exe"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
OUT="$A/diffs/sheets"

# base
B_ENTPM="$A/NT_batch/半写实生活感场景插画_一位_25_岁的中国男性_深棕色微卷短_2026-10-09T01-32-05.png"
B_ENTPF="$A/NT_batch/半写实生活感场景插画_一位_24_岁的中国女性_深棕色齐肩微_2026-10-09T01-32-05.png"
B_ENFPM="$A/NF_batch/半写实生活感场景插画_一位_23_岁的中国男性_深棕色微卷短_2026-10-09T01-59-02.png"
B_ENFPF="$A/NF_batch/半写实生活感场景插画_一位_23_岁的中国女性_深棕色微卷齐_2026-10-09T01-59-03.png"
# 旧眼神版
O_ENTPM="$A/diffs/ENTP_fix/眉眼带笑男性_改为_眼神锁定的亲近__以输入图为基准做表情差_2026-10-09T03-21-37.png"
O_ENTPF="$A/diffs/ENTP_fix/眉眼带笑女性_改为_眼神锁定的亲近__以输入图为基准做表情差_2026-10-09T03-21-37.png"
O_ENFPM="$A/diffs/gen/拆箱大笑男性_改为_眼神锁定的亲近__以输入图为基准做表情差_2026-10-09T03-25-09.png"
O_ENFPF="$A/diffs/gen/拆快递大笑女性_改为_眼神锁定的亲近__以输入图为基准做表情_2026-10-09T03-25-04.png"
# 新笑意渗进眼睛
N_ENTPM="$A/diffs/ENTP_fix2/夜市大笑男性_改为_笑意渗进眼睛__以输入图为基准做微表情差_2026-10-09T03-37-10.png"
N_ENTPF="$A/diffs/ENTP_fix2/夜市带笑女性_改为_笑意渗进眼睛__以输入图为基准做微表情差_2026-10-09T03-37-31.png"
N_ENFPM="$A/diffs/ENFP_fix/拆箱大笑男性_改为_笑意渗进眼睛__以输入图为基准做微表情差_2026-10-09T03-37-51.png"
N_ENFPF="$A/diffs/ENFP_fix/拆快递大笑女性_改为_笑意渗进眼睛__以输入图为基准做微表情_2026-10-09T03-38-10.png"

cd "$ROOT"
"$PY" tools/diff_grid3.py "$OUT/laugh_fix_full.jpg" 620 1.0 "base 平常|旧·眼神版（对着镜头）|新·笑意渗进眼睛" \
  "ENTP_m|$B_ENTPM|$O_ENTPM|$N_ENTPM" \
  "ENTP_f|$B_ENTPF|$O_ENTPF|$N_ENTPF" \
  "ENFP_m|$B_ENFPM|$O_ENFPM|$N_ENFPM" \
  "ENFP_f|$B_ENFPF|$O_ENFPF|$N_ENFPF"

"$PY" tools/diff_grid3.py "$OUT/laugh_fix_zoom.jpg" 620 0.42 "base 平常|旧·眼神版（对着镜头）|新·笑意渗进眼睛" \
  "ENTP_m|$B_ENTPM|$O_ENTPM|$N_ENTPM" \
  "ENTP_f|$B_ENTPF|$O_ENTPF|$N_ENTPF" \
  "ENFP_m|$B_ENFPM|$O_ENFPM|$N_ENFPM" \
  "ENFP_f|$B_ENFPF|$O_ENFPF|$N_ENFPF"
