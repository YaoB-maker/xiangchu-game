# -*- coding: utf-8 -*-
"""给一批「任意路径」的图拼带 5% 网格的总览图（量发顶/脸心用）。
不同于 grid_sheet.py（那个从 import_portraits.JOBS 取源图），本脚本直接吃路径。

用法:
  python tools/grid_sheet2.py <out.jpg> <topFrac> <cols> "label=path" "label=path" ...

网格含义：与入库一致（先裁掉底部 5.5%），红线=纵向百分比（每 10% 标注），蓝线=横向百分比。
显示范围为顶部 topFrac。因各图宽高比不同，面板会被拉伸到统一尺寸——网格线随之等比缩放，
百分比读数仍然有效。
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONT = 'C:/Windows/Fonts/msyh.ttc'
CROP_BOTTOM = 0.055
TW = 340
TH = 430


def make(label, path, top_frac, font, tw, th):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
    W0, H0 = im.size
    dr = ImageDraw.Draw(im)
    for p in range(5, 101, 5):
        y = int(H0 * p / 100)
        dr.line([(0, y), (W0, y)], fill=(255, 0, 0) if p % 10 == 0 else (255, 185, 185), width=3)
        if p % 10 == 0:
            dr.text((8, y + 4), '%d%%' % p, fill=(255, 0, 0), font=font)
        x = int(W0 * p / 100)
        dr.line([(x, 0), (x, H0)], fill=(0, 110, 255) if p % 10 == 0 else (175, 208, 255), width=3)
        if p % 10 == 0:
            dr.text((x + 4, 8), '%d%%' % p, fill=(0, 80, 220), font=font)
    im = im.crop((0, 0, W0, max(1, int(H0 * top_frac))))
    return im.resize((tw, th), Image.LANCZOS)


def main():
    out = sys.argv[1]
    top_frac = float(sys.argv[2])
    cols = int(sys.argv[3])
    tw = int(sys.argv[sys.argv.index('--tw') + 1]) if '--tw' in sys.argv else TW
    th = int(sys.argv[sys.argv.index('--th') + 1]) if '--th' in sys.argv else TH
    specs = [a for a in sys.argv[4:] if '=' in a]
    font = ImageFont.truetype(FONT, 26)
    panels = []
    for s in specs:
        lab, path = s.split('=', 1)
        if not os.path.exists(path):
            print('  [跳过] 不存在: %s' % path)
            continue
        panels.append((lab, make(lab, path, top_frac, font, tw, th)))
    if not panels:
        print('没有可处理的图')
        return
    pad, bar = 8, 34
    rows = (len(panels) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw + (cols + 1) * pad, rows * (th + bar) + (rows + 1) * pad), (252, 252, 250))
    dr = ImageDraw.Draw(sheet)
    for i, (lab, im) in enumerate(panels):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (th + bar + pad)
        sheet.paste(im, (x, y))
        dr.text((x + 4, y + th + 2), lab, fill=(170, 0, 0), font=font)
    sheet.save(out, quality=90)
    print('%s  %s' % (out, sheet.size))


if __name__ == '__main__':
    main()
