# -*- coding: utf-8 -*-
"""把 assets/portraits 下的立绘拼成联系表（contact sheet），便于一眼验收一批图
用法： C:/Users/Windows/anaconda3/python.exe tools/contact_sheet.py [输出路径] [类型过滤前缀，逗号分隔]
例：   ... tools/contact_sheet.py out.jpg INTJ,INTP,ENTJ,ENTP
"""
import glob
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'portraits')
FONT = 'C:/Windows/Fonts/msyh.ttc'

CELL_W, CELL_H = 300, 426
BAR_H = 36
PAD = 14
COLS = 4


def load_font(size):
    try:
        return ImageFont.truetype(FONT, size)
    except Exception:
        return ImageFont.load_default()


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets', '_debug', 'contact.jpg')
    filt = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    files = sorted(f for f in glob.glob(os.path.join(SRC, '*.jpg')) if not f.endswith('_sq.jpg'))
    if filt:
        files = [f for f in files if os.path.basename(f).split('_')[0].split('.')[0] in filt]
    if not files:
        print('没有匹配的立绘')
        return
    rows = (len(files) + COLS - 1) // COLS
    W = COLS * CELL_W + (COLS + 1) * PAD
    H = rows * (CELL_H + BAR_H) + (rows + 1) * PAD
    sheet = Image.new('RGB', (W, H), (247, 245, 241))
    dr = ImageDraw.Draw(sheet)
    f = load_font(20)
    for i, path in enumerate(files):
        r, c = divmod(i, COLS)
        x = PAD + c * (CELL_W + PAD)
        y = PAD + r * (CELL_H + BAR_H + PAD)
        im = Image.open(path).convert('RGB').resize((CELL_W, CELL_H), Image.LANCZOS)
        sheet.paste(im, (x, y))
        name = os.path.splitext(os.path.basename(path))[0]
        dr.text((x + 2, y + CELL_H + 8), name, fill=(44, 44, 42), font=f)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out, 'JPEG', quality=88, optimize=True)
    print('联系表: %s  (%d 张, %dx%d)' % (out, len(files), W, H))


if __name__ == '__main__':
    main()
