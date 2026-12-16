# -*- coding: utf-8 -*-
"""给整张图叠 10% 水平标尺（含标签），便于直接读「发顶/眼睛」在整图中的比例。

用法: python tools/ruler.py <out.jpg> <in> [--tw 900] [--tag xxx]
"""
import argparse

from PIL import Image, ImageDraw, ImageFont

FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']


def font(size):
    for p in FONTS:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('src')
    ap.add_argument('--tw', type=int, default=900)
    ap.add_argument('--tag', default='')
    a = ap.parse_args()
    im = Image.open(a.src).convert('RGB')
    w, h = im.size
    tw = a.tw
    th = int(round(h * tw / w))
    im = im.resize((tw, th), Image.LANCZOS)
    dr = ImageDraw.Draw(im)
    f = font(max(14, tw // 45))
    for pct in range(5, 100, 5):
        y = int(round(th * pct / 100.0))
        major = pct % 10 == 0
        dr.line([(0, y), (tw, y)], fill=(255, 0, 0) if major else (255, 170, 170), width=3 if major else 1)
        if major:
            dr.text((6, y + 2), '%d%%' % pct, fill=(255, 0, 0), font=f)
    if a.tag:
        dr.text((6, 6), a.tag, fill=(0, 90, 255), font=f)
    im.save(a.out, 'JPEG', quality=94, optimize=True)
    print('%s  %dx%d' % (a.out, tw, th))


if __name__ == '__main__':
    main()
