# -*- coding: utf-8 -*-
"""把若干张源图拼成带 5% 刻度网格的总览图，一次性实测面部位置（省上下文）。

用法：
  C:/Users/Windows/anaconda3/python.exe tools/grid_sheet.py <输出jpg> <name1,name2,...> [--cols 4]

刻度含义：红色横线 = 占整图（已按入库规则裁掉底部 5.5% 后）的真实纵向百分比；
蓝色竖线 = 横向百分比。图只显示上半 55%，因为脸都在这个区间。
量完后把 cx/cy/headTop/chin 填进 import_portraits.py 的 JOBS。
"""
import importlib.util
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('ip', os.path.join(HERE, 'import_portraits.py'))
ip = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ip)

FONT = 'C:/Windows/Fonts/msyh.ttc'
TOP_SHOW = 0.55      # 只显示上半 55%
TW = 330             # 每格显示宽度


def build(names, out, cols=4, tw=TW):
    jobs = {j['name']: j for j in ip.JOBS}
    font = ImageFont.truetype(FONT, 20)
    panels = []
    for n in names:
        if n not in jobs:
            print('  [跳过] JOBS 里没有 %s' % n)
            continue
        src = jobs[n]['src']
        if not os.path.exists(src):
            print('  [跳过] 源文件不存在 %s' % src)
            continue
        im = Image.open(src).convert('RGB')
        w, h = im.size
        im = im.crop((0, 0, w, int(round(h * (1 - ip.CROP_BOTTOM)))))  # 与入库一致
        W0, H0 = im.size
        dr = ImageDraw.Draw(im)
        for p in range(5, 101, 5):
            y = int(H0 * p / 100)
            dr.line([(0, y), (W0, y)], fill=(255, 0, 0) if p % 10 == 0 else (255, 180, 180), width=3)
            if p % 10 == 0:
                dr.text((8, y + 4), '%d%%' % p, fill=(255, 0, 0), font=font)
            x = int(W0 * p / 100)
            dr.line([(x, 0), (x, H0)], fill=(0, 120, 255) if p % 10 == 0 else (170, 205, 255), width=3)
            if p % 10 == 0:
                dr.text((x + 4, 8), '%d%%' % p, fill=(0, 80, 220), font=font)
        im = im.crop((0, 0, W0, int(H0 * TOP_SHOW)))
        th = int(im.size[1] * tw / im.size[0])
        panels.append((n, im.resize((tw, th), Image.LANCZOS)))

    if not panels:
        print('没有可处理的图')
        return
    pad, bar = 8, 26
    ph = panels[0][1].size[1]
    rows = (len(panels) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw + (cols + 1) * pad, rows * (ph + bar) + (rows + 1) * pad), (255, 255, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (n, im) in enumerate(panels):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (ph + bar + pad)
        sheet.paste(im, (x, y))
        dr.text((x + 4, y + ph + 2), n, fill=(180, 0, 0), font=font)
    sheet.save(out, quality=88)
    print('%s  %s' % (out, sheet.size))


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    cols, tw = 4, TW
    if '--cols' in sys.argv:
        cols = int(sys.argv[sys.argv.index('--cols') + 1])
    if '--tw' in sys.argv:
        tw = int(sys.argv[sys.argv.index('--tw') + 1])
    build(args[1].split(','), args[0], cols=cols, tw=tw)
