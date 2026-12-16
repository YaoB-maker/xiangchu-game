# -*- coding: utf-8 -*-
"""每行一个角色的 base / cold / warm 三连对照表（截上半身，便于比对表情与姿态）

用法:
  python tools/diff_grid.py <out.jpg> <tileH> <cropFrac> "label|base|cold|warm" ...
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']
COLS = ['base 平常', 'cold 疏离', 'warm 亲近']


def font(size):
    for p in FONTS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def tile(path, h, frac):
    """固定竖幅取景窗（宽 0.70W 居中、高 = 窗宽/0.85），保证头部落在窗内。
    frac 保留参数以兼容旧调用，实际不再按高度比例裁切。"""
    im = Image.open(path).convert('RGB')
    w, ht = im.size
    bw = int(round(w * 0.70))
    bh = int(round(bw / 0.85))
    bh = min(bh, ht)
    x0 = int(round((w - bw) / 2))
    im = im.crop((x0, 0, x0 + bw, bh))
    nw = int(round(im.size[0] * h / im.size[1]))
    return im.resize((nw, h), Image.LANCZOS)


def main():
    out = sys.argv[1]
    th = int(sys.argv[2])
    frac = float(sys.argv[3])
    rows = []
    for spec in sys.argv[4:]:
        p = spec.split('|')
        rows.append((p[0], [tile(x, th, frac) for x in p[1:4]]))

    gap = 18
    lh = 36
    hdr = 34
    width = max(sum(t.size[0] for t in ts) + gap * 4 for _, ts in rows)
    height = hdr + len(rows) * (th + lh + gap) + gap
    canvas = Image.new('RGB', (width, height), (245, 244, 242))
    dr = ImageDraw.Draw(canvas)
    f = font(24)
    f2 = font(28)

    x = gap
    for i, c in enumerate(COLS):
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
    canvas.save(out, 'JPEG', quality=90, optimize=True)
    print('%s  %dx%d' % (out, width, height))


if __name__ == '__main__':
    main()
