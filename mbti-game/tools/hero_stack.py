# -*- coding: utf-8 -*-
"""按真实头图窗口（676x422.5）精确模拟 object-fit:cover + object-position，
把 base / cold / warm 竖排堆叠成一张核对图（不缩放，1:1）。

用法:
  python tools/hero_stack.py <out.jpg> "<label>=<path>@<pos_y%>" ...

每条 spec 渲染一行，行高 = 窗口高 422.5（取整 423），行首叠一条红色顶线，
并在左侧标出该行取景带在入库图中的纵向百分比区间，便于判断「发顶有没有被切」。
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']
CROP_BOTTOM = 0.055
TARGET_W = 640
HERO_W = 676.0
HERO_H = 422.5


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
    win_h = int(round(HERO_H))
    win_w = int(round(HERO_W))
    bar = 24
    items = []
    for s in specs:
        lab, rest = s.split('|', 1) if '|' in s else s.split('=', 1)
        path, p = rest.rsplit('@', 1)
        if not os.path.exists(path):
            print('  [跳过] %s' % path)
            continue
        im = load(path)
        iw, ih = im.size
        scaled_h = ih * (HERO_W / TARGET_W)          # 入库图在头图里的实际高度
        slack = max(0.0, scaled_h - HERO_H)
        y0 = float(p) / 100.0 * slack
        # 取景带在「入库图」坐标里的起止（换算回入库图像素）
        top_frac = (y0 / (HERO_W / TARGET_W)) / ih
        bot_frac = ((y0 + HERO_H) / (HERO_W / TARGET_W)) / ih
        # 按真实 CSS 语义裁切
        im_big = im.resize((win_w, int(round(scaled_h))), Image.LANCZOS)
        win = im_big.crop((0, int(round(y0)), win_w, int(round(y0 + HERO_H))))
        items.append((lab, win, float(p), top_frac, bot_frac))

    H = len(items) * (win_h + bar)
    sheet = Image.new('RGB', (win_w, H), (245, 244, 242))
    dr = ImageDraw.Draw(sheet)
    f = font(15)
    for i, (lab, win, p, tf, bf) in enumerate(items):
        y = i * (win_h + bar)
        sheet.paste(win, (0, y))
        dr.line([0, y, win_w, y], fill=(255, 40, 40), width=2)      # 窗口顶线
        txt = '%s   pos=%d%%   取景带 %.1f%%~%.1f%%' % (lab, int(round(p)), tf * 100, bf * 100)
        dr.rectangle([0, y + win_h, win_w, y + win_h + bar - 1], fill=(245, 244, 242))
        dr.text((4, y + win_h + 3), txt, fill=(150, 0, 0), font=f)
    sheet.save(out, 'JPEG', quality=92, optimize=True)
    print('%s  %dx%d' % (out, win_w, H))


if __name__ == '__main__':
    main()
