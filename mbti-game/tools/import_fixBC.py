# -*- coding: utf-8 -*-
"""B 批（换场景 + NT 补紫）+ C 批（ISTP_f / ENTJ_f 姿态）入库：
10 个角色的 base + cold + warm，共 30 张。
逻辑与 tools/import_portraits.py / import_fixA.py 完全一致
（裁底 5.5% → 宽 640 → JPEG q85；base 另出 480 方图），不改动既有 JOBS。

headTop / chin / cx / cy 由「2% 刻度图目视 + 头部模板匹配」实测得出
（换场景的图不能沿用旧参数）。

用法：
  python tools/import_fixBC.py --pos    # 只打印换算
  python tools/import_fixBC.py          # 入库
"""
import glob
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'portraits')
A = r'C:/Users/Windows/WorkBuddy/2026-10-09-09-11-42/art_samples/fixBC'

CROP_BOTTOM = 0.055
TARGET_W = 640
JPEG_Q = 85
SQ_OUT = 480
HEAD_BOX = 1.9
HERO_W, HERO_H = 676.0, 422.5
S = HERO_W / TARGET_W

# base：name -> (glob, headTop, chin, cx, cy)
BASE = [
    ('INFJ_m', 'base/INFJ_男性_改为_深夜阳台凭栏*',      0.110, 0.270, 0.500, 0.190),
    ('INFJ_f', 'base/INFJ_f_bookstore*',                  0.200, 0.400, 0.500, 0.300),
    ('INFP_m', 'base/INFP_男性_改为雨天候车亭*',          0.190, 0.330, 0.480, 0.260),
    ('INFP_f', 'base/INFP_女性_改为_画材摊前*',           0.120, 0.280, 0.470, 0.200),
    ('INTJ_m', 'base/INTJ_男性_补紫罗兰*',                0.075, 0.330, 0.420, 0.270),
    ('INTJ_f', 'base/INTJ_女性_补紫罗兰*',                0.090, 0.400, 0.500, 0.340),
    ('ENTP_m', 'base/ENTP_男性_补紫罗兰*',                0.130, 0.380, 0.500, 0.270),
    ('ENTP_f', 'base/ENTP_女性_补紫罗兰*',                0.130, 0.370, 0.520, 0.270),
    ('ISTP_f', 'base/ISTP_女性_改为_手里的活停住*',       0.100, 0.310, 0.570, 0.205),
    ('ENTJ_f', 'base/ENTJ_女性_改为_手上有明确动作*',     0.110, 0.350, 0.500, 0.230),
]

# diff：name -> (glob, headTop)   —— 三档同构图（模板匹配 peak 0.95~0.997，位移≤10px）
DIFF = [
    ('INFJ_m_cold', 'diff/INFJ_男性_改为疏离冷淡*',   0.110),
    ('INFJ_m_warm', 'diff/INFJ_男性_改为松动温和*',   0.110),
    ('INFJ_f_cold', 'diff/INFJ_女性_改为疏离冷淡*',   0.200),
    ('INFJ_f_warm', 'diff/INFJ_女性_改为松动温和*',   0.200),
    ('INFP_m_cold', 'diff/INFP_男性_改为疏离冷淡*',   0.190),
    ('INFP_m_warm', 'diff/INFP_男性_改为松动温和*',   0.190),
    ('INFP_f_cold', 'diff/INFP_女性_改为疏离冷淡*',   0.120),
    ('INFP_f_warm', 'diff/INFP_女性_改为松动温和*',   0.120),
    ('INTJ_m_cold', 'diff/INTJ_男性_改为疏离冷淡*',   0.075),
    ('INTJ_m_warm', 'diff/INTJ_男性_改为松动温和*',   0.075),
    ('INTJ_f_cold', 'diff/INTJ_女性_改为疏离冷淡*',   0.090),
    ('INTJ_f_warm', 'diff/INTJ_女性_改为松动温和*',   0.090),
    ('ENTP_m_cold', 'diff/ENTP_男性_改为疏离冷淡*',   0.130),
    ('ENTP_m_warm', 'diff/ENTP_男性_改为笑意渗进眼里*', 0.130),
    ('ENTP_f_cold', 'diff/ENTP_女性_改为疏离冷淡*',   0.130),
    ('ENTP_f_warm', 'diff/ENTP_女性_改为笑意渗进眼里*', 0.130),
    ('ISTP_f_cold', 'diff/ISTP_女性_改为疏离冷淡*',   0.111),   # 实测 +10px
    ('ISTP_f_warm', 'diff/ISTP_女性_改为松动温和*',   0.100),
    ('ENTJ_f_cold', 'diff/ENTJ_女性_改为疏离冷淡*',   0.114),   # 实测 +3.8px
    ('ENTJ_f_warm', 'diff/ENTJ_女性_改为松动温和*',   0.110),
]


def one(pat):
    hits = sorted(glob.glob(os.path.join(A, pat)))
    if len(hits) != 1:
        raise SystemExit('!! %s 命中 %d 个：%s' % (pat, len(hits), hits))
    return hits[0]


def pos_of(head_ratio, h_store):
    scaled = h_store * S
    v = (head_ratio * scaled - 30.0) / (scaled - HERO_H)
    return max(0, min(100, int(round(v * 100))))


def crop_square(im, cx, cy, head_top, chin):
    w, h = im.size
    side = (chin - head_top) * h * HEAD_BOX
    half = side / 2
    x0 = min(max(cx * w - half, 0), w - side)
    y0 = min(max(cy * h - half, 0), h - side)
    return im.crop((int(x0), int(y0), int(x0 + side), int(y0 + side))).resize((SQ_OUT, SQ_OUT), Image.LANCZOS)


def main():
    pos_only = '--pos' in sys.argv
    os.makedirs(OUT_DIR, exist_ok=True)
    print('=== base（整图 640x908 + 方图 480）===')
    for name, pat, top, chin, cx, cy in BASE:
        im = Image.open(one(pat)).convert('RGB')
        w, h = im.size
        im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
        th = int(round(im.size[1] * TARGET_W / im.size[0]))
        full = im.resize((TARGET_W, th), Image.LANCZOS)
        p = pos_of(top, th)
        if not pos_only:
            full.save(os.path.join(OUT_DIR, name + '.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
            crop_square(im, cx, cy, top, chin).save(
                os.path.join(OUT_DIR, name + '_sq.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        print('  %-10s %dx%d  pos=%2d%%  %dx%d' % (name, TARGET_W, th, p, TARGET_W, th))
    print('=== 差分（整图 640x908）===')
    for name, pat, top in DIFF:
        im = Image.open(one(pat)).convert('RGB')
        w, h = im.size
        im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
        th = int(round(im.size[1] * TARGET_W / im.size[0]))
        full = im.resize((TARGET_W, th), Image.LANCZOS)
        p = pos_of(top, th)
        if not pos_only:
            full.save(os.path.join(OUT_DIR, name + '.jpg'), 'JPEG', quality=JPEG_Q, optimize=True, progressive=True)
        print('  %-14s %dx%d  pos=%2d%%' % (name, TARGET_W, th, p))


if __name__ == '__main__':
    main()
