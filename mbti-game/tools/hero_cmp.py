# -*- coding: utf-8 -*-
"""头图取景并列对比：每张图按各自指定的 pos 渲染一格，用于挑 warm 的 pos
（把 base / cold 按已定 pos 放进去当参照，看 warm 在哪一档与它们最一致）。

用法:
  python tools/hero_cmp.py <out.jpg> "<label>=<path>@<pos>" ...
"""
import os
import sys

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
    out = sys.argv[1]
    specs = sys.argv[2:]
    tw, th, pad, bar = 380, 238, 8, 26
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
        items.append((lab, win.resize((tw, th), Image.LANCZOS)))
    cols = min(len(items), 4)
    rows = (len(items) + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = rows * (th + bar + pad) + pad
    sheet = Image.new('RGB', (W, H), (245, 244, 242))
    dr = ImageDraw.Draw(sheet)
    f = font(20)
    for i, (lab, im) in enumerate(items):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (th + bar + pad)
        sheet.paste(im, (x, y))
        dr.rectangle([x, y, x + tw - 1, y + th - 1], outline=(205, 203, 200))
        dr.text((x + 4, y + th + 2), lab, fill=(150, 0, 0), font=f)
    sheet.save(out, 'JPEG', quality=90, optimize=True)
    print('%s  %dx%d' % (out, W, H))


if __name__ == '__main__':
    main()
