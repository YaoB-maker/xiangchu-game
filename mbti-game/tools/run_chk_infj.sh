#!/bin/sh
cd "C:/Users/Windows/WorkBuddy/2026-10-08-21-57-46/mbti-game" || exit 1
PY="C:/Users/Windows/anaconda3/python.exe"
PORT="assets/portraits"
OUT="C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/_shots"
"$PY" tools/hero_stack.py "$OUT/CHK_INFJ_f.jpg" \
  "INFJ_f base|$PORT/INFJ_f.jpg@16" \
  "INFJ_f cold|$PORT/INFJ_f_cold.jpg@95" \
  "INFJ_f warm|$PORT/INFJ_f_warm.jpg@76"
"$PY" tools/hero_stack.py "$OUT/CHK_INFJ_m.jpg" \
  "INFJ_m base|$PORT/INFJ_m.jpg@10" \
  "INFJ_m cold|$PORT/INFJ_m_cold.jpg@1" \
  "INFJ_m warm|$PORT/INFJ_m_warm.jpg@4"
