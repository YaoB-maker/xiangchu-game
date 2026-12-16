# -*- coding: utf-8 -*-
"""方图（圆形头像位）验收工具
用途：给一批 *_sq.jpg 叠一个居中的圆形遮罩 + 中心十字，一眼判断
      「脸在不在圆形头像位里、正不正」，比目测百分比可靠得多。

用法（anaconda python，带 Pillow）：
  python tools/sq_circle_check.py                                  # 检查全部已入库方图
  python tools/sq_circle_check.py --names ISTP_m,ISTP_f --out out.jpg --tw 300 --cols 4
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P_DIR = os.path.join(ROOT, 'assets', 'portraits')
FONT = 'C:/Windows/Fonts/msyh.ttc'


def panel(name, tw):
    p = os.path.join(P_DIR, name + '_sq.jpg')
    im = Image.open(p).convert('RGB').resize((tw, tw), Image.LANCZOS)
    mask = Image.new('L', (tw, tw), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, tw - 1, tw - 1], fill=255)
    im = Image.composite(im, Image.new('RGB', (tw, tw), (235, 235, 235)), mask)
    dr = ImageDraw.Draw(im)
    dr.ellipse([1, 1, tw - 2, tw - 2], outline=(0, 150, 0), width=3)
    dr.line([(tw / 2 - 10, tw / 2), (tw / 2 + 10, tw / 2)], fill=(255, 0, 0), width=2)
    dr.line([(tw / 2, tw / 2 - 10), (tw / 2, tw / 2 + 10)], fill=(255, 0, 0), width=2)
    return im


def build(names, out, tw=300, cols=4):
    panels = [(n, panel(n, tw)) for n in names]
    pad, bar = 8, 30
    rows = (len(panels) + cols - 1) // cols
    sh = Image.new('RGB', (cols * tw + (cols + 1) * pad, rows * (tw + bar) + (rows + 1) * pad), (255, 255, 255))
    dr = ImageDraw.Draw(sh)
    font = ImageFont.truetype(FONT, 22)
    for i, (n, im) in enumerate(panels):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (tw + bar + pad)
        sh.paste(im, (x, y))
        dr.text((x + 4, y + tw + 4), n, fill=(170, 0, 0), font=font)
    sh.save(out, quality=92)
    print('圆位核对图: %s  (%d 张, %s)' % (out, len(panels), sh.size))


def _flag(name, default, cast=str):
    if name in sys.argv:
        return cast(sys.argv[sys.argv.index(name) + 1])
    return default


if __name__ == '__main__':
    tw = _flag('--tw', 300, int)
    cols = _flag('--cols', 4, int)
    out = _flag('--out', os.path.join(ROOT, 'assets', '_debug', 'sq_circle_all.jpg'))
    names_arg = _flag('--names', '')
    names = names_arg.split(',') if names_arg else sorted(
        f[:-7] for f in os.listdir(P_DIR) if f.endswith('_sq.jpg'))
    build(names, out, tw=tw, cols=cols)
