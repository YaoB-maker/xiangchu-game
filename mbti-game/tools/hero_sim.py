# -*- coding: utf-8 -*-
"""头图取景窗模拟：按不同 object-position 预览真实头图效果，用于挑 pos。

头图容器 676x422.5 (16:10)，object-fit:cover。入库图宽 640、裁底 5.5% 后高约 605。
-> 可见窗口 = 入库图上 高 400px 的横带，起点 y0 = pos% * 205。

用法:
  python tools/hero_sim.py <out.jpg> "label=path" ... [--pos 0,6,12,18,24,30,36,42]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']
CROP_BOTTOM = 0.055
TARGET_W = 640
WIN_H = 400.0
SPAN = 205.0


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
    out = sys.argv[1]
    poss = [0, 6, 12, 18, 24, 30, 36, 42]
    if '--pos' in sys.argv:
        poss = [int(v) for v in sys.argv[sys.argv.index('--pos') + 1].split(',')]
    specs = [s for s in sys.argv[2:] if '=' in s]

    tw, th = 300, 188
    pad, bar, gap = 8, 24, 8
    cols = len(specs)
    W = cols * (tw + pad) + pad
    H = bar + len(poss) * (th + bar + gap) + pad
    sheet = Image.new('RGB', (W, H), (245, 244, 242))
    dr = ImageDraw.Draw(sheet)
    f = font(18)
    f2 = font(22)

    for ci, spec in enumerate(specs):
        lab, path = spec.split('=', 1)
        if not os.path.exists(path):
            print('  [跳过] %s' % path)
            continue
        im = load(path)
        iw, ih = im.size
        x = pad + ci * (tw + pad)
        dr.text((x + 4, 2), lab, fill=(20, 20, 20), font=f2)
        for ri, p in enumerate(poss):
            y0 = int(round(p / 100.0 * SPAN))
            y1 = min(ih, y0 + int(round(WIN_H)))
            win = im.crop((0, y0, iw, y1))
            if win.size[1] < WIN_H:
                win = win.resize((iw, int(round(WIN_H))), Image.LANCZOS)
            win = win.resize((tw, th), Image.LANCZOS)
            y = bar + ri * (th + bar + gap)
            sheet.paste(win, (x, y))
            dr.rectangle([x, y, x + tw - 1, y + th - 1], outline=(205, 203, 200))
            dr.text((x + 4, y + th + 1), 'pos %d%%' % p, fill=(150, 0, 0), font=f)
    sheet.save(out, 'JPEG', quality=90, optimize=True)
    print('%s  %dx%d' % (out, W, H))


if __name__ == '__main__':
    main()
