#!/usr/bin/env bash
V="C:/Users/Windows/.workbuddy/binaries/python/envs/default/Scripts/python.exe"
T="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools/align_cmp.py"
P="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/assets/portraits"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
O="$A/diffs/sheets"

"$V" "$T" "$O/chk_entp_m.jpg" --ref 38.3 --cols 3 \
 "base@18(参照)|$P/ENTP_m.jpg@18" \
 "cold@13(模板解)|$A/diffs/gen/眉眼带笑男性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-17.png@13" \
 "cold@19(现用)|$A/diffs/gen/眉眼带笑男性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-01-17.png@19"

"$V" "$T" "$O/chk_infj_f.jpg" --ref 43.3 --cols 4 \
 "base@16(参照)|$P/INFJ_f.jpg@16" \
 "cold@2(模板解)|$A/diffs/gen/书房读信女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-24-29.png@2" \
 "cold@76|$A/diffs/gen/书房读信女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-24-29.png@76" \
 "cold@95(现用)|$A/diffs/gen/书房读信女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-24-29.png@95"
