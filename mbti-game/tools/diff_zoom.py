# -*- coding: utf-8 -*-
"""差分表情放大对照：截取上半部（头肩）等高并排，便于比对表情。

用法：
  python tools/diff_zoom.py <out.jpg> <topFrac> <label1> <img1> [<label2> <img2> ...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

H = 900
TOP = 64
GAP = 16
BG = (245, 244, 242)
FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']


def font(size=32):
    for p in FONTS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def load(path, frac, h=H):
    im = Image.open(path).convert('RGB')
    w, ht = im.size
    print('  %-58s %dx%d  aspect=%.3f' % (os.path.basename(path)[:58], w, ht, w / ht))
    im = im.crop((0, 0, w, int(round(ht * frac))))
    nw = int(round(im.size[0] * h / im.size[1]))
    return im.resize((nw, h), Image.LANCZOS)


def main():
    out = sys.argv[1]
    frac = float(sys.argv[2])
    rest = sys.argv[3:]
    pairs = [(rest[i], rest[i + 1]) for i in range(0, len(rest) - 1, 2)]
    print('输入图尺寸：')
    ims = [(lab, load(p, frac)) for lab, p in pairs]
    W = sum(im.size[0] for _, im in ims) + GAP * (len(ims) + 1)
    canvas = Image.new('RGB', (W, H + TOP + GAP), BG)
    dr = ImageDraw.Draw(canvas)
    f = font()
    x = GAP
    for lab, im in ims:
        canvas.paste(im, (x, TOP))
        dr.rectangle([x, TOP, x + im.size[0] - 1, TOP + H - 1], outline=(200, 198, 195))
        dr.text((x + 6, 16), lab, fill=(25, 25, 25), font=f)
        x += im.size[0] + GAP
    canvas.save(out, 'JPEG', quality=92, optimize=True)
    print('输出: %s  %dx%d' % (out, canvas.size[0], canvas.size[1]))


if __name__ == '__main__':
    main()
