#!/usr/bin/env bash
# 用已知 pos 的 NT/NF 差分图校验 solve_pos2 的可信度
V="C:/Users/Windows/.workbuddy/binaries/python/envs/default/Scripts/python.exe"
T="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools/solve_pos2.py"
P="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/assets/portraits"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"

echo "### ENTP_m  base@18  期望 cold=19 warm=18"
"$V" "$T" "$P/ENTP_m_sq.jpg|$P/ENTP_m.jpg@18" \
 "ENTP_m|$A/diffs/gen/眉眼带笑男性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-17.png@cold" \
 "ENTP_m|$A/diffs/ENTP_fix2/夜市大笑男性_改为_笑意渗进眼睛__以输入图为基准做微表情差_2026-10-09T03-37-10.png@warm"

echo "### INFJ_f  base@16  期望 cold=95 warm=76"
"$V" "$T" "$P/INFJ_f_sq.jpg|$P/INFJ_f.jpg@16" \
 "INFJ_f|$A/diffs/gen/书房读信女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-24-29.png@cold" \
 "INFJ_f|$A/diffs/gen/书房读信女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-25-08.png@warm"

echo "### INTJ_m  base@8  期望 cold=22 warm=10"
"$V" "$T" "$P/INTJ_m_sq.jpg|$P/INTJ_m.jpg@8" \
 "INTJ_m|$A/diffs/INTJ_m_cold_v5/以输入图为基准做表情与姿态差分_保持同一个人物的五官脸型_同_2026-10-09T02-57-09.png@cold" \
 "INTJ_m|$A/diffs/INTJ_m_warm_v5/以输入图为基准做表情与姿态差分_保持同一个人物的五官脸型_同_2026-10-09T02-57-34.png@warm"

echo "### INTP_f  base@21  期望 cold=26 warm=27"
"$V" "$T" "$P/INTP_f_sq.jpg|$P/INTP_f.jpg@21" \
 "INTP_f|$A/diffs/gen/松弛微驼女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-16.png@cold" \
 "INTP_f|$A/diffs/gen/松弛微驼女性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T03-01-50.png@warm"
