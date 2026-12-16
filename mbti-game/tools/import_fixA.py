# -*- coding: utf-8 -*-
"""A 批（情绪 register 重出）入库：只处理这 4 个角色的 base + cold + warm，共 12 张。
逻辑与 tools/import_portraits.py 完全一致（裁底 5.5% → 宽 640 → JPEG q85；base 另出 480 方图），
避免改动既有 JOBS（其余 28 张保持原样）。

用法：
  C:/Users/Windows/anaconda3/python.exe tools/import_fixA.py --pos    # 只打印换算
  C:/Users/Windows/anaconda3/python.exe tools/import_fixA.py          # 入库
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'portraits')
A = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/fixA'

CROP_BOTTOM = 0.055
TARGET_W = 640
JPEG_Q = 85
SQ_OUT = 480
HEAD_BOX = 1.9
HERO_W, HERO_H = 676.0, 422.5
S = HERO_W / TARGET_W

# 新图构图与旧图零位移（行亮度互相关峰值 0.994~1.000，位移 0px），
# 因此 face 参数与实测发顶比例直接沿用旧值。
# 旧值来源：import_portraits.py 的 face / import_diffs.py 的 head 注释。
BASE = [
    dict(src=A + '/base/ISTJ_男性_改为_隐忍不悦的一刻_以输入图为基准做表情差_2026-10-09T10-11-46.png',
         name='ISTJ_m', head=0.057, face=dict(cx=0.343, cy=0.190, headTop=0.057, chin=0.323)),
    dict(src=A + '/base/ISFJ_女性_改为_被忽视之后的安静_以输入图为基准做表情_2026-10-09T10-12-19.png',
         name='ISFJ_f', head=0.037, face=dict(cx=0.604, cy=0.151, headTop=0.037, chin=0.265)),
    dict(src=A + '/base/INFP_女性_改为_发呆刚结束的平静_以输入图为基准做表情_2026-10-09T10-12-21.png',
         name='INFP_f', head=0.067, face=dict(cx=0.450, cy=0.198, headTop=0.067, chin=0.328)),
    dict(src=A + '/base/ENTJ_男性_改为_催进度到疲惫的严厉_以输入图为基准做表_2026-10-09T10-12-46.png',
         name='ENTJ_m', head=0.050, face=dict(cx=0.460, cy=0.180, headTop=0.050, chin=0.250)),
]

DIFF = [
    ('ISTJ_m_cold', A + '/diff/ISTJ_男性_改为_疏离冷淡的一刻_以输入图为基准做表情与_2026-10-09T10-13-17.png', 0.057),
    ('ISTJ_m_warm', A + '/diff/ISTJ_男性_改为_松动温和的一刻_以输入图为基准做表情差_2026-10-09T10-13-17.png', 0.057),
    ('ISFJ_f_cold', A + '/diff/ISFJ_女性_改为_疏离冷淡的一刻_以输入图为基准做表情与_2026-10-09T10-13-52.png', 0.037),
    ('ISFJ_f_warm', A + '/diff/ISFJ_女性_改为_松动温和的一刻_以输入图为基准做表情差_2026-10-09T10-13-50.png', 0.037),
    ('INFP_f_cold', A + '/diff/INFP_女性_改为_疏离冷淡的一刻_以输入图为基准做表情与_2026-10-09T10-13-48.png', 0.067),
    ('INFP_f_warm', A + '/diff/INFP_女性_改为_松动温和的一刻_以输入图为基准做表情差_2026-10-09T10-13-53.png', 0.067),
    ('ENTJ_m_cold', A + '/diff/ENTJ_男性_改为_疏离冷淡的一刻_以输入图为基准做表情与_2026-10-09T10-13-49.png', 0.050),
    ('ENTJ_m_warm', A + '/diff/ENTJ_男性_改为_松动温和的一刻_以输入图为基准做表情差_2026-10-09T10-13-51.png', 0.050),
]


def pos_of(head_ratio, h_store):
    scaled = h_store * S
    v = (head_ratio * scaled - 30.0) / (scaled - HERO_H)
    return max(0, min(100, int(round(v * 100))))


def crop_square(im, f):
    w, h = im.size
    cx, cy = f['cx'] * w, f['cy'] * h
    side = (f['chin'] - f['headTop']) * h * f.get('headBox', HEAD_BOX)
    half = side / 2
    x0 = min(max(cx - half, 0), w - side)
    y0 = min(max(cy - half, 0), h - side)
    return im.crop((int(x0), int(y0), int(x0 + side), int(y0 + side))).resize((SQ_OUT, SQ_OUT), Image.LANCZOS)


def main():
    pos_only = '--pos' in sys.argv
    os.makedirs(OUT_DIR, exist_ok=True)
    print('=== base（整图 640x908 + 方图 480）===')
    for j in BASE:
        im = Image.open(j['src']).convert('RGB')
        w, h = im.size
        im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
        th = int(round(im.size[1] * TARGET_W / im.size[0]))
        full = im.resize((TARGET_W, th), Image.LANCZOS)
        p = pos_of(j['head'], th)
        if not pos_only:
            full.save(os.path.join(OUT_DIR, j['name'] + '.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
            sq = crop_square(im, j['face'])
            sq.save(os.path.join(OUT_DIR, j['name'] + '_sq.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        print('  %-10s %dx%d  pos=%d%%   %s' % (j['name'], TARGET_W, th, p,
                                                ('%.1f KB' % (os.path.getsize(os.path.join(OUT_DIR, j['name'] + '.jpg')) / 1024.0)) if not pos_only else ''))
    print('=== 差分（整图 640x908）===')
    for name, src, head in DIFF:
        im = Image.open(src).convert('RGB')
        w, h = im.size
        im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
        th = int(round(im.size[1] * TARGET_W / im.size[0]))
        full = im.resize((TARGET_W, th), Image.LANCZOS)
        p = pos_of(head, th)
        if not pos_only:
            full.save(os.path.join(OUT_DIR, name + '.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        print('  %-14s %dx%d  pos=%d%%   %s' % (name, TARGET_W, th, p,
                                                ('%.1f KB' % (os.path.getsize(os.path.join(OUT_DIR, name + '.jpg')) / 1024.0)) if not pos_only else ''))


if __name__ == '__main__':
    main()
