#!/usr/bin/env bash
V="C:/Users/Windows/.workbuddy/binaries/python/envs/default/Scripts/python.exe"
T="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/tools/align_cmp.py"
P="C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game/assets/portraits"
A="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples"
O="$A/diffs/sheets"
C="$A/diffs/gen/书房读信女性_改为_疏离冷淡__以输入图为基准做表情与姿态差_2026-10-09T03-24-29.png"

# 单张、不缩放：每个 pos 一个文件
"$V" "$T" "$O/s1_base16.jpg"  --ref 41.9 --cols 1 "INFJ_f base@16|$P/INFJ_f.jpg@16"
"$V" "$T" "$O/s1_cold95.jpg"  --ref 41.9 --cols 1 "INFJ_f cold@95|$C@95"
"$V" "$T" "$O/s1_cold15.jpg"  --ref 41.9 --cols 1 "INFJ_f cold@15|$C@15"
