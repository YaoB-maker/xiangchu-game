#!/usr/bin/env bash
V="C:/Users/Windows/.workbuddy/binaries/python/envs/default/Scripts/python.exe"
T="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools/align_cmp.py"
P="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/assets/portraits"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
O="$A/diffs/sheets"
D="$A/diffs/gen"

"$V" "$T" "$O/s2_istj_m_base.jpg" --ref 50.9 --cols 1 "ISTJ_m base@5|$P/ISTJ_m.jpg@5"
"$V" "$T" "$O/s2_istj_m_cold0.jpg" --ref 50.9 --cols 1 "ISTJ_m cold@0|$D/笔记沉静男性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T04-04-57.png@0"
"$V" "$T" "$O/s2_estj_m_warm0.jpg" --ref 60.1 --cols 1 "ESTJ_m warm@0|$D/批阅衬衫男性_改为_松动温和__以输入图为基准做表情与姿态差_2026-10-09T04-05-33.png@0"
"$V" "$T" "$O/s2_isfj_f_cold0.jpg" --ref 48.1 --cols 1 "ISFJ_f cold@0|$D/围裙端杯女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T04-04-58.png@0"
