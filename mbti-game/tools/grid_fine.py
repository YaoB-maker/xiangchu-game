# -*- coding: utf-8 -*-
"""细刻度发顶量图：只在图像顶部若干比例内画 1% 横线（每 5% 加粗标注）。

用法:
  python tools/grid_fine.py <out.jpg> <top_frac> <cols> <tileW> "label=path" ...
top_frac: 只显示图像顶部这个比例（0.25 = 上 25%）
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


def make(path, top_frac, tw, th, f):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    # 先裁到顶部 top_frac，再按 tw 缩放（保持比例），上下留满 th
    im = im.crop((0, 0, w, max(1, int(round(h * top_frac)))))
    nw = tw
    nh = int(round(im.size[1] * nw / im.size[0]))
    if nh > th:
        nw = int(round(nw * th / nh))
        nh = th
    im = im.resize((nw, nh), Image.LANCZOS)
    dr = ImageDraw.Draw(im)
    # 1% 刻度：原图 1% 高度 对应 nh / (top_frac*100) 像素
    step = nh / (top_frac * 100.0)
    p = 1.0
    while p <= 100.0:
        y = int(round(p * step))
        if y >= nh:
            break
        if abs(p % 5) < 0.01:
            dr.line([(0, y), (nw, y)], fill=(255, 0, 0), width=3)
            dr.text((6, y + 3), '%d%%' % round(p), fill=(255, 0, 0), font=f)
        else:
            dr.line([(0, y), (nw, y)], fill=(255, 200, 200), width=1)
        p += 1.0
    return im


def main():
    out = sys.argv[1]
    top_frac = float(sys.argv[2])
    cols = int(sys.argv[3])
    tw = int(sys.argv[4])
    th = int(sys.argv[5])
    specs = [s for s in sys.argv[6:] if '=' in s]
    f = font(20)
    panels = []
    for s in specs:
        lab, path = s.split('=', 1)
        if not os.path.exists(path):
            print('  [跳过] 不存在: %s' % path)
            continue
        panels.append((lab, make(path, top_frac, tw, th, f)))
    if not panels:
        print('无可处理图片')
        return
    pad, bar = 10, 30
    rows = (len(panels) + cols - 1) // cols
    W = cols * tw + (cols + 1) * pad
    H = rows * (th + bar) + (rows + 1) * pad
    sheet = Image.new('RGB', (W, H), (250, 249, 247))
    dr = ImageDraw.Draw(sheet)
    f2 = font(24)
    for i, (lab, im) in enumerate(panels):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (th + bar + pad)
        sheet.paste(im, (x, y))
        dr.text((x + 4, y + th + 2), lab, fill=(150, 0, 0), font=f2)
    sheet.save(out, 'JPEG', quality=92)
    print('%s  %dx%d' % (out, W, H))


if __name__ == '__main__':
    main()
