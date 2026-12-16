/* 立绘 manifest：每批出图入库后更新（tools/import_portraits.py + tools/import_diffs.py）
   base = 整图（场景头图用）；face = 方形脸部裁切（圆形头像位用）
   pos  = base 在 16:10 头图裁切窗口里的 object-position（按每张图实测发顶位置换算）
   cold / warm = 表情差分整图；coldPos / warmPos 为各自的取景位
                 （2026-10-09 A 批起新出的差分为竖版 640×908，取景位与 base 对齐；
                  更早的 NT/NF/SJ/SP 差分为 i2i 方图，取景位单独实测）
   缺文件时引擎自动退回「配色圆 + 姓名首字」占位 / 退回 base + CSS 滤镜，不影响运行 */
window.MBTI = window.MBTI || {};
window.MBTI.PORTRAITS = {
  /* NT 批 · 2026-10-09；INTJ/ENTP 于 2026-10-09 补紫罗兰点缀（fixBC） */
  INTJ_m: { base: 'assets/portraits/INTJ_m.jpg', face: 'assets/portraits/INTJ_m_sq.jpg', pos: '50% 8%',
            cold: 'assets/portraits/INTJ_m_cold.jpg', coldPos: '50% 8%',
            warm: 'assets/portraits/INTJ_m_warm.jpg', warmPos: '50% 8%' },
  INTJ_f: { base: 'assets/portraits/INTJ_f.jpg', face: 'assets/portraits/INTJ_f_sq.jpg', pos: '50% 10%',
            cold: 'assets/portraits/INTJ_f_cold.jpg', coldPos: '50% 10%',
            warm: 'assets/portraits/INTJ_f_warm.jpg', warmPos: '50% 10%' },
  INTP_m: { base: 'assets/portraits/INTP_m.jpg', face: 'assets/portraits/INTP_m_sq.jpg', pos: '50% 22%',
            cold: 'assets/portraits/INTP_m_cold.jpg', coldPos: '50% 10%',
            warm: 'assets/portraits/INTP_m_warm.jpg', warmPos: '50% 4%' },
  INTP_f: { base: 'assets/portraits/INTP_f.jpg', face: 'assets/portraits/INTP_f_sq.jpg', pos: '50% 21%',
            cold: 'assets/portraits/INTP_f_cold.jpg', coldPos: '50% 26%',
            warm: 'assets/portraits/INTP_f_warm.jpg', warmPos: '50% 27%' },
  ENTJ_m: { base: 'assets/portraits/ENTJ_m.jpg', face: 'assets/portraits/ENTJ_m_sq.jpg', pos: '50% 3%',
            cold: 'assets/portraits/ENTJ_m_cold.jpg', coldPos: '50% 3%',
            warm: 'assets/portraits/ENTJ_m_warm.jpg', warmPos: '50% 3%' },
  ENTJ_f: { base: 'assets/portraits/ENTJ_f.jpg', face: 'assets/portraits/ENTJ_f_sq.jpg', pos: '50% 14%',
            cold: 'assets/portraits/ENTJ_f_cold.jpg', coldPos: '50% 15%',
            warm: 'assets/portraits/ENTJ_f_warm.jpg', warmPos: '50% 14%' },
  ENTP_m: { base: 'assets/portraits/ENTP_m.jpg', face: 'assets/portraits/ENTP_m_sq.jpg', pos: '50% 18%',
            cold: 'assets/portraits/ENTP_m_cold.jpg', coldPos: '50% 18%',
            warm: 'assets/portraits/ENTP_m_warm.jpg', warmPos: '50% 18%' },
  ENTP_f: { base: 'assets/portraits/ENTP_f.jpg', face: 'assets/portraits/ENTP_f_sq.jpg', pos: '50% 18%',
            cold: 'assets/portraits/ENTP_f_cold.jpg', coldPos: '50% 18%',
            warm: 'assets/portraits/ENTP_f_warm.jpg', warmPos: '50% 18%' },
  /* NF 批 · 2026-10-09；INFJ/INFP 于 2026-10-09 换场景重出（fixBC：
     深夜阳台 / 旧书店 / 雨天候车亭 / 画材摊 —— 解 INFJ↔INFP 场景重复） */
  INFJ_m: { base: 'assets/portraits/INFJ_m.jpg', face: 'assets/portraits/INFJ_m_sq.jpg', pos: '50% 14%',
            cold: 'assets/portraits/INFJ_m_cold.jpg', coldPos: '50% 14%',
            warm: 'assets/portraits/INFJ_m_warm.jpg', warmPos: '50% 14%' },
  INFJ_f: { base: 'assets/portraits/INFJ_f.jpg', face: 'assets/portraits/INFJ_f_sq.jpg', pos: '50% 30%',
            cold: 'assets/portraits/INFJ_f_cold.jpg', coldPos: '50% 30%',
            warm: 'assets/portraits/INFJ_f_warm.jpg', warmPos: '50% 30%' },
  INFP_m: { base: 'assets/portraits/INFP_m.jpg', face: 'assets/portraits/INFP_m_sq.jpg', pos: '50% 28%',
            cold: 'assets/portraits/INFP_m_cold.jpg', coldPos: '50% 28%',
            warm: 'assets/portraits/INFP_m_warm.jpg', warmPos: '50% 28%' },
  INFP_f: { base: 'assets/portraits/INFP_f.jpg', face: 'assets/portraits/INFP_f_sq.jpg', pos: '50% 16%',
            cold: 'assets/portraits/INFP_f_cold.jpg', coldPos: '50% 16%',
            warm: 'assets/portraits/INFP_f_warm.jpg', warmPos: '50% 16%' },
  ENFJ_m: { base: 'assets/portraits/ENFJ_m.jpg', face: 'assets/portraits/ENFJ_m_sq.jpg', pos: '50% 23%',
            cold: 'assets/portraits/ENFJ_m_cold.jpg', coldPos: '50% 20%',
            warm: 'assets/portraits/ENFJ_m_warm.jpg', warmPos: '50% 22%' },
  ENFJ_f: { base: 'assets/portraits/ENFJ_f.jpg', face: 'assets/portraits/ENFJ_f_sq.jpg', pos: '50% 24%',
            cold: 'assets/portraits/ENFJ_f_cold.jpg', coldPos: '50% 25%',
            warm: 'assets/portraits/ENFJ_f_warm.jpg', warmPos: '50% 22%' },
  /* ENFP base 本身是大笑，warm 走「笑量不减 + 眼神锁定」版 */
  ENFP_m: { base: 'assets/portraits/ENFP_m.jpg', face: 'assets/portraits/ENFP_m_sq.jpg', pos: '50% 7%',
            cold: 'assets/portraits/ENFP_m_cold.jpg', coldPos: '50% 7%',
            warm: 'assets/portraits/ENFP_m_warm.jpg', warmPos: '50% 11%' },
  ENFP_f: { base: 'assets/portraits/ENFP_f.jpg', face: 'assets/portraits/ENFP_f_sq.jpg', pos: '50% 10%',
            cold: 'assets/portraits/ENFP_f_cold.jpg', coldPos: '50% 22%',
            warm: 'assets/portraits/ENFP_f_warm.jpg', warmPos: '50% 23%' },
  /* SJ 批 · 2026-10-09（差分 2026-10-09；方图入库高 605，头图能看到更多，
     故差分取景位统一 pos 0——再大就会把头顶顶出画面）
     ISTJ_m / ISFJ_f 已于 10-09 A 批重出（情绪 register），差分为竖版 640x908，
     取景位与 base 对齐（见下方 A 批注释）。 */
  ISTJ_m: { base: 'assets/portraits/ISTJ_m.jpg', face: 'assets/portraits/ISTJ_m_sq.jpg', pos: '50% 5%',
            cold: 'assets/portraits/ISTJ_m_cold.jpg', coldPos: '50% 5%',
            warm: 'assets/portraits/ISTJ_m_warm.jpg', warmPos: '50% 5%' },
  ISTJ_f: { base: 'assets/portraits/ISTJ_f.jpg', face: 'assets/portraits/ISTJ_f_sq.jpg', pos: '50% 7%',
            cold: 'assets/portraits/ISTJ_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ISTJ_f_warm.jpg', warmPos: '50% 0%' },
  ISFJ_m: { base: 'assets/portraits/ISFJ_m.jpg', face: 'assets/portraits/ISFJ_m_sq.jpg', pos: '50% 3%',
            cold: 'assets/portraits/ISFJ_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ISFJ_m_warm.jpg', warmPos: '50% 0%' },
  ISFJ_f: { base: 'assets/portraits/ISFJ_f.jpg', face: 'assets/portraits/ISFJ_f_sq.jpg', pos: '50% 1%',
            cold: 'assets/portraits/ISFJ_f_cold.jpg', coldPos: '50% 1%',
            warm: 'assets/portraits/ISFJ_f_warm.jpg', warmPos: '50% 1%' },
  ESTJ_m: { base: 'assets/portraits/ESTJ_m.jpg', face: 'assets/portraits/ESTJ_m_sq.jpg', pos: '50% 8%',
            cold: 'assets/portraits/ESTJ_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESTJ_m_warm.jpg', warmPos: '50% 0%' },
  ESTJ_f: { base: 'assets/portraits/ESTJ_f.jpg', face: 'assets/portraits/ESTJ_f_sq.jpg', pos: '50% 7%',
            cold: 'assets/portraits/ESTJ_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESTJ_f_warm.jpg', warmPos: '50% 0%' },
  ESFJ_m: { base: 'assets/portraits/ESFJ_m.jpg', face: 'assets/portraits/ESFJ_m_sq.jpg', pos: '50% 6%',
            cold: 'assets/portraits/ESFJ_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESFJ_m_warm.jpg', warmPos: '50% 0%' },
  ESFJ_f: { base: 'assets/portraits/ESFJ_f.jpg', face: 'assets/portraits/ESFJ_f_sq.jpg', pos: '50% 7%',
            cold: 'assets/portraits/ESFJ_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESFJ_f_warm.jpg', warmPos: '50% 0%' },
  /* SP 批 · 2026-10-09（差分 2026-10-09；同 SJ，方图入库高 605，差分取景位统一 pos 0）
     ESFP 的 base 本身是大笑：warm 走「笑量不减 + 眼周微表情、视线不转向镜头」；
     ESTP 的 base 是咧嘴笑：warm 也保留笑意，只做姿态前倾靠近。 */
  ISTP_m: { base: 'assets/portraits/ISTP_m.jpg', face: 'assets/portraits/ISTP_m_sq.jpg', pos: '50% 5%',
            cold: 'assets/portraits/ISTP_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ISTP_m_warm.jpg', warmPos: '50% 0%' },
  /* ISTP_f 于 2026-10-09 改姿态重出（fixBC：手里的活停住、下颌微抬、视线斜向画面外），
     差分同步改竖版并与 base 取景对齐 */
  ISTP_f: { base: 'assets/portraits/ISTP_f.jpg', face: 'assets/portraits/ISTP_f_sq.jpg', pos: '50% 12%',
            cold: 'assets/portraits/ISTP_f_cold.jpg', coldPos: '50% 14%',
            warm: 'assets/portraits/ISTP_f_warm.jpg', warmPos: '50% 12%' },
  ISFP_m: { base: 'assets/portraits/ISFP_m.jpg', face: 'assets/portraits/ISFP_m_sq.jpg', pos: '50% 6%',
            cold: 'assets/portraits/ISFP_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ISFP_m_warm.jpg', warmPos: '50% 0%' },
  ISFP_f: { base: 'assets/portraits/ISFP_f.jpg', face: 'assets/portraits/ISFP_f_sq.jpg', pos: '50% 2%',
            cold: 'assets/portraits/ISFP_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ISFP_f_warm.jpg', warmPos: '50% 0%' },
  ESTP_m: { base: 'assets/portraits/ESTP_m.jpg', face: 'assets/portraits/ESTP_m_sq.jpg', pos: '50% 5%',
            cold: 'assets/portraits/ESTP_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESTP_m_warm.jpg', warmPos: '50% 0%' },
  ESTP_f: { base: 'assets/portraits/ESTP_f.jpg', face: 'assets/portraits/ESTP_f_sq.jpg', pos: '50% 5%',
            cold: 'assets/portraits/ESTP_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESTP_f_warm.jpg', warmPos: '50% 0%' },
  ESFP_m: { base: 'assets/portraits/ESFP_m.jpg', face: 'assets/portraits/ESFP_m_sq.jpg', pos: '50% 8%',
            cold: 'assets/portraits/ESFP_m_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESFP_m_warm.jpg', warmPos: '50% 0%' },
  ESFP_f: { base: 'assets/portraits/ESFP_f.jpg', face: 'assets/portraits/ESFP_f_sq.jpg', pos: '50% 5%',
            cold: 'assets/portraits/ESFP_f_cold.jpg', coldPos: '50% 0%',
            warm: 'assets/portraits/ESFP_f_warm.jpg', warmPos: '50% 0%' }
};
