# -*- coding: utf-8 -*-
"""把同一角色的 base / cold / warm 拼成对照图（等高并排 + 顶部标签）

用法：
  C:/Users/Windows/anaconda3/python.exe tools/diff_sheet.py <out.jpg> <label1> <img1> [<label2> <img2> ...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

H = 780          # 每张图统一高度
TOP = 64         # 标签带高度
GAP = 16
BG = (245, 244, 242)

FONT_CANDIDATES = [
    r'C:/Windows/Fonts/msyh.ttc',
    r'C:/Windows/Fonts/msyhl.ttc',
    r'C:/Windows/Fonts/simhei.ttf',
]


def get_font(size=30):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def load(path, h=H):
    im = Image.open(path).convert('RGB')
    w = int(round(im.size[0] * h / im.size[1]))
    return im.resize((w, h), Image.LANCZOS)


def main():
    if len(sys.argv) < 5:
        print(__doc__)
        return
    out = sys.argv[1]
    rest = sys.argv[2:]
    pairs = [(rest[i], rest[i + 1]) for i in range(0, len(rest) - 1, 2)]

    ims = [(lab, load(p)) for lab, p in pairs]
    W = sum(im.size[0] for _, im in ims) + GAP * (len(ims) + 1)
    Hh = H + TOP + GAP
    canvas = Image.new('RGB', (W, Hh), BG)
    dr = ImageDraw.Draw(canvas)
    font = get_font(32)

    x = GAP
    for lab, im in ims:
        canvas.paste(im, (x, TOP))
        dr.rectangle([x, TOP, x + im.size[0] - 1, TOP + H - 1], outline=(200, 198, 195))
        dr.text((x + 6, 16), lab, fill=(25, 25, 25), font=font)
        x += im.size[0] + GAP

    canvas.save(out, 'JPEG', quality=92, optimize=True)
    print('%s  %dx%d  %.1f KB' % (out, canvas.size[0], canvas.size[1], os.path.getsize(out) / 1024.0))


if __name__ == '__main__':
    main()
