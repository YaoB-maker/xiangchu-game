# -*- coding: utf-8 -*-
"""对齐比对：在每格头图窗口上画同一条「参考线」（base 的脸心行），
直接看差分图的人脸是否落在同一高度。同时画 5% 淡刻度。

用法:
  python tools/align_cmp.py <out.jpg> --ref 38.3 --tw 620 --th 387 --cols 3 "<label>|<path>@<pos>" ...
  --ref: 参考线在窗口中的纵向百分比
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
    ap.add_argument('--ref', type=float, default=50.0)
    ap.add_argument('--tw', type=int, default=620)
    ap.add_argument('--th', type=int, default=387)
    ap.add_argument('--cols', type=int, default=3)
    a = ap.parse_args()
    tw, th, cols = a.tw, a.th, a.cols
    pad, bar = 8, 26
    f = font(15)

    items = []
    for s in a.specs:
        lab, rest = s.split('|', 1)
        path, p = rest.rsplit('@', 1)
        im = load(path)
        iw, ih = im.size
        slack = max(0, ih - WIN_H)
        y0 = int(round(float(p) / 100.0 * slack))
        win = im.crop((0, y0, iw, min(ih, y0 + int(round(WIN_H)))))
        win = win.resize((tw, th), Image.LANCZOS)
        dr = ImageDraw.Draw(win)
        for pct in (25, 50, 75):
            y = int(round(th * pct / 100.0))
            dr.line([(0, y), (tw, y)], fill=(150, 200, 255), width=1)
        yref = int(round(th * a.ref / 100.0))
        dr.line([(0, yref), (tw, yref)], fill=(255, 0, 0), width=3)
        dr.text((4, yref + 2), 'face line %.1f%%' % a.ref, fill=(255, 0, 0), font=f)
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
    sheet.save(a.out, 'JPEG', quality=93, optimize=True)
    print('%s  %dx%d' % (a.out, W, H))


if __name__ == '__main__':
    main()
