# -*- coding: utf-8 -*-
"""立绘入库脚本
用法（用 anaconda python，它带 Pillow）：
  C:/Users/Windows/anaconda3/python.exe tools/import_portraits.py            # 入库
  C:/Users/Windows/anaconda3/python.exe tools/import_portraits.py --debug    # 另出带 10% 刻度网格的调试图（用于实测面部位置）

流程：裁掉底部 5.5%（去右下角水印）→ 宽度缩到 640 → JPEG q85
      另按 face 参数裁一张方形脸部图（480x480，给圆形头像位用）
输出：assets/portraits/{TYPE}_{m|f}.jpg   （整图，场景头图用）
      assets/portraits/{TYPE}_{m|f}_sq.jpg（脸部方图，头像位用）

face 参数来自 --debug 网格图实测（占整图比例）：
  cx/cy = 脸部中心, headTop/chin = 发顶/下巴纵坐标
"""
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'portraits')
DEBUG_DIR = os.path.join(ROOT, 'assets', '_debug')

CROP_BOTTOM = 0.055   # 底部裁掉比例（去水印）
TARGET_W = 640
JPEG_Q = 85
SQ_OUT = 480          # 方形脸部图输出边长
HEAD_BOX = 1.9        # 方图边长 = 头高 × 该系数（1.9 → 头占方图约 53%）
# 特写构图（头高 > 40% 画面）时 1.9 会让方框超出图宽／被夹到边界，
# 可在单个 job 的 face 里传 headBox 覆盖（1.25 → 头占方图约 80%）。

# 源图（生成结果）→ 目标名 + 面部实测参数
_B = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/NT_batch/'
_N = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/NF_batch/'
_I = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/INTP_fix/'
_S = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/SJ_batch/'
_P = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/SP_batch/'
# NF 三张重出 v4（2026-10-09：INFP_f 去摆拍/提亮/衣着不暴露；ENFJ_m/f 由"大笑"改为"散场后撑着的疲"；
# 取景统一到批次基准的"中景半身"，不用特写）
_FX = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/NF_fix2/'
JOBS = [
    dict(
        src=r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/INTJ_new/'
            r'半写实生活感场景插画_一位_26_岁的中国男性_身形清瘦_黑_2026-10-09T01-19-12.png',
        name='INTJ_m',
        face=dict(cx=0.42, cy=0.27, headTop=0.075, chin=0.33),
    ),
    dict(
        src=r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/INTJ_new/'
            r'半写实生活感场景插画_一位_27_岁的中国女性_身形清瘦_黑_2026-10-09T01-19-13.png',
        name='INTJ_f',
        face=dict(cx=0.50, cy=0.34, headTop=0.09, chin=0.40),
    ),
    # INTP 2026-10-09 重出（原图眼神呆滞，改为"走神但有神采"），源图换到 INTP_fix/
    dict(src=_I + '半写实生活感场景插画_一位_25_岁的中国男性_身形松弛微驼_2026-10-09T02-04-23.png',
         name='INTP_m', face=dict(cx=0.37, cy=0.24, headTop=0.155, chin=0.325)),
    dict(src=_I + '半写实生活感场景插画_一位_24_岁的中国女性_身形松弛_深_2026-10-09T02-04-23.png',
         name='INTP_f', face=dict(cx=0.55, cy=0.25, headTop=0.15, chin=0.345)),
    dict(src=_B + '半写实生活感场景插画_一位_29_岁的中国男性_身形挺拔_肩_2026-10-09T01-32-06.png',
         name='ENTJ_m', face=dict(cx=0.46, cy=0.18, headTop=0.05, chin=0.25)),
    dict(src=_B + '半写实生活感场景插画_一位_28_岁的中国女性_身形挺拔_肩_2026-10-09T01-32-08.png',
         name='ENTJ_f', face=dict(cx=0.50, cy=0.21, headTop=0.08, chin=0.30)),
    dict(src=_B + '半写实生活感场景插画_一位_25_岁的中国男性_深棕色微卷短_2026-10-09T01-32-05.png',
         name='ENTP_m', face=dict(cx=0.50, cy=0.27, headTop=0.13, chin=0.38)),
    dict(src=_B + '半写实生活感场景插画_一位_24_岁的中国女性_深棕色齐肩微_2026-10-09T01-32-05.png',
         name='ENTP_f', face=dict(cx=0.52, cy=0.27, headTop=0.13, chin=0.37)),
    # ---- NF 批 2026-10-09 ----
    dict(src=_N + '半写实生活感场景插画_一位_28_岁的中国男性_身形清瘦_黑_2026-10-09T01-58-58.png',
         name='INFJ_m', face=dict(cx=0.45, cy=0.21, headTop=0.085, chin=0.27)),
    dict(src=_N + '半写实生活感场景插画_一位_27_岁的中国女性_身形清瘦_黑_2026-10-09T01-59-03.png',
         name='INFJ_f', face=dict(cx=0.47, cy=0.28, headTop=0.12, chin=0.34)),
    dict(src=_N + '半写实生活感场景插画_一位_24_岁的中国男性_身形柔软清瘦_2026-10-09T01-59-06.png',
         name='INFP_m', face=dict(cx=0.42, cy=0.18, headTop=0.07, chin=0.24)),
    dict(src=_FX + '半写实生活感场景插画_一位_23_岁的中国女性_身形柔软清瘦_2026-10-09T02-34-51.png',
         name='INFP_f', face=dict(cx=0.450, cy=0.198, headTop=0.067, chin=0.328)),
    dict(src=_FX + '半写实生活感场景插画_一位_30_岁的中国男性_身形挺拔但肩_2026-10-09T02-35-18.png',
         name='ENFJ_m', face=dict(cx=0.465, cy=0.389, headTop=0.160, chin=0.487)),
    dict(src=_FX + '半写实生活感场景插画_一位_29_岁的中国女性_身形挺拔但肩_2026-10-09T02-35-42.png',
         name='ENFJ_f', face=dict(cx=0.530, cy=0.386, headTop=0.168, chin=0.478)),
    dict(src=_N + '半写实生活感场景插画_一位_23_岁的中国男性_深棕色微卷短_2026-10-09T01-59-02.png',
         name='ENFP_m', face=dict(cx=0.48, cy=0.19, headTop=0.07, chin=0.26)),
    dict(src=_N + '半写实生活感场景插画_一位_23_岁的中国女性_深棕色微卷齐_2026-10-09T01-59-03.png',
         name='ENFP_f', face=dict(cx=0.50, cy=0.21, headTop=0.09, chin=0.28)),
    # ---- SJ 批 2026-10-09 ----
    dict(src=_S + '半写实生活感场景插画_一位_30_岁的中国男性_身形端正挺拔_2026-10-09T02-07-20.png',
         name='ISTJ_m', face=dict(cx=0.343, cy=0.190, headTop=0.057, chin=0.323)),
    dict(src=_S + '半写实生活感场景插画_一位_29_岁的中国女性_身形端正_黑_2026-10-09T02-07-11.png',
         name='ISTJ_f', face=dict(cx=0.477, cy=0.208, headTop=0.071, chin=0.345)),
    dict(src=_S + '半写实生活感场景插画_一位_27_岁的中国男性_身形偏瘦_黑_2026-10-09T02-07-15.png',
         name='ISFJ_m', face=dict(cx=0.447, cy=0.178, headTop=0.049, chin=0.307)),
    dict(src=_S + '半写实生活感场景插画_一位_26_岁的中国女性_身形纤细_黑_2026-10-09T02-07-22.png',
         name='ISFJ_f', face=dict(cx=0.604, cy=0.151, headTop=0.037, chin=0.265)),
    dict(src=_S + '半写实生活感场景插画_一位_32_岁的中国男性_身形肩背宽厚_2026-10-09T02-07-50.png',
         name='ESTJ_m', face=dict(cx=0.477, cy=0.240, headTop=0.078, chin=0.403)),
    dict(src=_S + '半写实生活感场景插画_一位_31_岁的中国女性_身形挺拔_坐_2026-10-09T02-07-42.png',
         name='ESTJ_f', face=dict(cx=0.500, cy=0.223, headTop=0.073, chin=0.374)),
    dict(src=_S + '半写实生活感场景插画_一位_28_岁的中国男性_身形匀称_黑_2026-10-09T02-07-45.png',
         name='ESFJ_m', face=dict(cx=0.568, cy=0.162, headTop=0.010, chin=0.314)),
    dict(src=_S + '半写实生活感场景插画_一位_27_岁的中国女性_身形匀称_深_2026-10-09T02-07-48.png',
         name='ESFJ_f', face=dict(cx=0.685, cy=0.152, headTop=0.015, chin=0.289)),
    # ---- SP 批 2026-10-09 ----
    dict(src=_P + '半写实生活感场景插画_一位_26_岁的中国男性_身形清瘦结实_2026-10-09T02-19-23.png',
         name='ISTP_m', face=dict(cx=0.303, cy=0.188, headTop=0.063, chin=0.313)),
    dict(src=_P + '半写实生活感场景插画_一位_26_岁的中国女性_身形清瘦_黑_2026-10-09T02-19-24.png',
         name='ISTP_f', face=dict(cx=0.582, cy=0.150, headTop=0.025, chin=0.275)),
    dict(src=_P + '半写实生活感场景插画_一位_24_岁的中国男性_身形清瘦柔软_2026-10-09T02-19-26.png',
         name='ISFP_m', face=dict(cx=0.377, cy=0.168, headTop=0.048, chin=0.288)),
    dict(src=_P + '半写实生活感场景插画_一位_23_岁的中国女性_身形清瘦柔软_2026-10-09T02-19-26.png',
         name='ISFP_f', face=dict(cx=0.571, cy=0.161, headTop=0.041, chin=0.281)),
    dict(src=_P + '半写实生活感场景插画_一位_27_岁的中国男性_身形结实_肩_2026-10-09T02-19-53.png',
         name='ESTP_m', face=dict(cx=0.382, cy=0.230, headTop=0.105, chin=0.355)),
    dict(src=_P + '半写实生活感场景插画_一位_26_岁的中国女性_身形矫健_肩_2026-10-09T02-19-51.png',
         name='ESTP_f', face=dict(cx=0.516, cy=0.220, headTop=0.095, chin=0.345)),
    dict(src=_P + '半写实生活感场景插画_一位_23_岁的中国男性_身形匀称_姿_2026-10-09T02-19-51.png',
         name='ESFP_m', face=dict(cx=0.420, cy=0.254, headTop=0.129, chin=0.379)),
    dict(src=_P + '半写实生活感场景插画_一位_22_岁的中国女性_身形匀称_姿_2026-10-09T02-19-52.png',
         name='ESFP_f', face=dict(cx=0.604, cy=0.230, headTop=0.105, chin=0.355)),
]


def crop_square(im, f):
    """按面部实测参数裁方形脸图，越界时平移夹紧"""
    w, h = im.size
    cx, cy = f['cx'] * w, f['cy'] * h
    side = (f['chin'] - f['headTop']) * h * f.get('headBox', HEAD_BOX)
    half = side / 2
    x0 = min(max(cx - half, 0), w - side)
    y0 = min(max(cy - half, 0), h - side)
    box = (int(x0), int(y0), int(x0 + side), int(y0 + side))
    return im.crop(box).resize((SQ_OUT, SQ_OUT), Image.LANCZOS)


def process(job, debug=False):
    src, name = job['src'], job['name']
    if not os.path.exists(src):
        print('  [跳过] 源文件不存在: %s' % src)
        return False
    im = Image.open(src).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))

    if debug:
        os.makedirs(DEBUG_DIR, exist_ok=True)
        cw, ch = im.size
        grid = im.copy()
        dr = ImageDraw.Draw(grid)
        for pct in range(10, 100, 10):
            y = int(ch * pct / 100)
            dr.line([(0, y), (cw, y)], fill=(255, 0, 0), width=3)
            dr.text((8, y + 4), '%d%%' % pct, fill=(255, 0, 0))
            x = int(cw * pct / 100)
            dr.line([(x, 0), (x, ch)], fill=(0, 120, 255), width=3)
            dr.text((x + 4, 8), '%d%%' % pct, fill=(0, 120, 255))
        gp = os.path.join(DEBUG_DIR, name + '_grid.png')
        grid.resize((cw // 2, ch // 2)).save(gp)
        print('  调试图: %s' % gp)

    os.makedirs(OUT_DIR, exist_ok=True)
    tw = TARGET_W
    th = int(round(im.size[1] * tw / im.size[0]))
    full = im.resize((tw, th), Image.LANCZOS)
    out = os.path.join(OUT_DIR, name + '.jpg')
    full.save(out, 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
    print('  入库: %-14s %dx%d  %.1f KB' % (name + '.jpg', tw, th, os.path.getsize(out) / 1024.0))

    if job.get('face'):
        sq = crop_square(im, job['face'])
        sq_path = os.path.join(OUT_DIR, name + '_sq.jpg')
        sq.save(sq_path, 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        print('  入库: %-14s %dx%d  %.1f KB' % (name + '_sq.jpg', SQ_OUT, SQ_OUT, os.path.getsize(sq_path) / 1024.0))
    return True


def main():
    debug = '--debug' in sys.argv
    only = None
    if '--only' in sys.argv:
        only = sys.argv[sys.argv.index('--only') + 1].split(',')
    n = 0
    for job in JOBS:
        if only and job['name'] not in only:
            continue
        print('[%s]' % job['name'])
        if process(job, debug=debug):
            n += 1
    print('完成 %d 张' % n)


if __name__ == '__main__':
    main()
