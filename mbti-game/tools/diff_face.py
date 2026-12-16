# -*- coding: utf-8 -*-
"""脸部区域对照表。

用法:
  python tools/diff_face.py <out.jpg> <tileH> "<col1>|<col2>|..." "x0,x1,y0,y1" "label|p1|p2|..." ...
x0,x1,y0,y1 为相对剪裁窗口（0~1），四张图用同一窗口。
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']


def font(size):
    for p in FONTS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def tile(path, h, box):
    im = Image.open(path).convert('RGB')
    w, ht = im.size
    x0, x1, y0, y1 = box
    im = im.crop((int(w * x0), int(ht * y0), int(w * x1), int(ht * y1)))
    nw = int(round(im.size[0] * h / im.size[1]))
    return im.resize((nw, h), Image.LANCZOS)


def main():
    out = sys.argv[1]
    th = int(sys.argv[2])
    cols = sys.argv[3].split('|')
    box = [float(v) for v in sys.argv[4].split(',')]
    rows = []
    for spec in sys.argv[5:]:
        p = spec.split('|')
        rows.append((p[0], [tile(x, th, box) for x in p[1:]]))

    gap, lh, hdr = 18, 36, 34
    width = max(sum(t.size[0] for t in ts) + gap * (len(ts) + 1) for _, ts in rows)
    height = hdr + len(rows) * (th + lh + gap) + gap
    canvas = Image.new('RGB', (width, height), (245, 244, 242))
    dr = ImageDraw.Draw(canvas)
    f = font(24)
    f2 = font(28)

    x = gap
    for i, c in enumerate(cols):
        dr.text((x + 6, 4), c, fill=(90, 88, 85), font=f)
        x += rows[0][1][i].size[0] + gap

    y = hdr
    for lab, ts in rows:
        dr.text((gap, y + 4), lab, fill=(20, 20, 20), font=f2)
        x = gap
        for t in ts:
            canvas.paste(t, (x, y + lh))
            dr.rectangle([x, y + lh, x + t.size[0] - 1, y + lh + th - 1], outline=(205, 203, 200))
            x += t.size[0] + gap
        y += th + lh + gap
    canvas.save(out, 'JPEG', quality=92, optimize=True)
    print('%s  %dx%d' % (out, width, height))


if __name__ == '__main__':
    main()
