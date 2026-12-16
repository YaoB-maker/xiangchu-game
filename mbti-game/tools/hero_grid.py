# -*- coding: utf-8 -*-
"""带 5% 刻度线的头图取景对比（读发顶高度用）。

渲染真实头图窗口（676x422.5 比例），叠加横向 5% 细线 + 10% 标签，
便于读出发顶落在窗口的百分比，反推 pos。

用法:
  python tools/hero_grid.py <out.jpg> [--tw 620] [--th 387] [--cols 4] "<label>|<path>@<pos>" ...
"""
import argparse
import os

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']
CROP_BOTTOM = 0.055
TARGET_W = 640
WIN_H = 422.5 / (676.0 / TARGET_W)


def font(size):
    for p in FONTS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def load(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
    th = int(round(im.size[1] * TARGET_W / im.size[0]))
    return im.resize((TARGET_W, th), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('specs', nargs='+')
    ap.add_argument('--tw', type=int, default=620)
    ap.add_argument('--th', type=int, default=387)
    ap.add_argument('--cols', type=int, default=4)
    a = ap.parse_args()
    out, specs = a.out, a.specs
    tw, th, cols = a.tw, a.th, a.cols
    pad, bar = 8, 26
    f = font(16)

    items = []
    for s in specs:
        lab, rest = s.split('|', 1)
        path, p = rest.rsplit('@', 1)
        if not os.path.exists(path):
            print('  [跳过] %s' % path)
            continue
        im = load(path)
        iw, ih = im.size
        slack = max(0, ih - WIN_H)
        y0 = int(round(float(p) / 100.0 * slack))
        win = im.crop((0, y0, iw, min(ih, y0 + int(round(WIN_H)))))
        win = win.resize((tw, th), Image.LANCZOS)
        dr = ImageDraw.Draw(win)
        for pct in range(5, 100, 5):
            y = int(round(th * pct / 100.0))
            major = (pct % 10 == 0)
            dr.line([(0, y), (tw, y)], fill=(255, 30, 30) if major else (255, 165, 165), width=2 if major else 1)
            if major:
                dr.text((3, y + 1), '%d' % pct, fill=(255, 30, 30), font=f)
        items.append((lab, win))

    cols = min(len(items), cols)
    rows = (len(items) + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = rows * (th + bar + pad) + pad
    sheet = Image.new('RGB', (W, H), (245, 244, 242))
    dr = ImageDraw.Draw(sheet)
    fl = font(20)
    for i, (lab, im) in enumerate(items):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (th + bar + pad)
        sheet.paste(im, (x, y))
        dr.rectangle([x, y, x + tw - 1, y + th - 1], outline=(205, 203, 200))
        dr.text((x + 4, y + th + 3), lab, fill=(150, 0, 0), font=fl)
    sheet.save(out, 'JPEG', quality=93, optimize=True)
    print('%s  %dx%d' % (out, W, H))


if __name__ == '__main__':
    main()
