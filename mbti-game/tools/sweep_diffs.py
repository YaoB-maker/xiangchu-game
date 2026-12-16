# -*- coding: utf-8 -*-
"""全量差分取景巡检：读 js/portraits.js 的 manifest，把每个角色的
base / cold / warm 按各自 object-position 渲染成真实头图窗口（16:10），
缩到小格拼成总览图，一眼扫出「谁的头被切了 / 取景跳变」。

用法:
  python tools/sweep_diffs.py <out.jpg> [TYPE_FILTER]
"""
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = [r'C:/Windows/Fonts/msyh.ttc', r'C:/Windows/Fonts/simhei.ttf']
CROP_BOTTOM = 0.055
TARGET_W = 640
HERO_W, HERO_H = 676.0, 422.5


def font(size):
    for p in FONTS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def parse_manifest():
    txt = open(os.path.join(ROOT, 'js', 'portraits.js'), encoding='utf-8').read()
    out = []
    for m in re.finditer(r"(\w+):\s*\{([^}]*)\}", txt, re.S):
        key, body = m.group(1), m.group(2)
        d = {}
        for f in re.finditer(r"(\w+):\s*'([^']*)'", body):
            d[f.group(1)] = f.group(2)
        out.append((key, d))
    return out


def render(path, pos, w, h):
    im = Image.open(os.path.join(ROOT, path)).convert('RGB')
    s = im.size
    im = im.crop((0, 0, s[0], int(round(s[1] * (1 - CROP_BOTTOM)))))
    big_w = w
    big_h = int(round(im.size[1] * big_w / im.size[0]))
    im = im.resize((big_w, big_h), Image.LANCZOS)
    slack = max(0, big_h - h)
    y0 = int(round(float(pos) / 100.0 * slack))
    return im.crop((0, y0, big_w, min(big_h, y0 + h)))


def main():
    out = sys.argv[1]
    filt = sys.argv[2] if len(sys.argv) > 2 else ''
    tw = int(sys.argv[3]) if len(sys.argv) > 3 else 196
    th = int(round(tw * 122.0 / 196.0))
    items = parse_manifest()
    pad, lab = 6, 18
    cols = 6
    rows = []
    for key, d in items:
        if filt and not key.startswith(filt):
            continue
        cells = []
        for tag, pf, posf in (('base', 'base', 'pos'), ('cold', 'cold', 'coldPos'), ('warm', 'warm', 'warmPos')):
            p = d.get(pf)
            if not p or not os.path.exists(os.path.join(ROOT, p)):
                cells.append((key + ' ' + tag, None, ''))
                continue
            cells.append((key + ' ' + tag, render(p, d.get(posf, '50% 0%').split()[-1].rstrip('%'), tw, th), d.get(posf, '')))
        rows.append(cells)
    n = len(rows) * 3
    r = (n + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = r * (th + lab + pad) + pad
    sheet = Image.new('RGB', (W, H), (245, 244, 242))
    dr = ImageDraw.Draw(sheet)
    f = font(13)
    i = 0
    for cells in rows:
        for lab_txt, img, pos in cells:
            rr, cc = divmod(i, cols)
            x = pad + cc * (tw + pad)
            y = pad + rr * (th + lab + pad)
            if img is not None:
                sheet.paste(img, (x, y))
            dr.rectangle([x, y, x + tw - 1, y + th - 1], outline=(200, 198, 195))
            dr.line([x, y, x + tw, y], fill=(255, 60, 60), width=1)
            dr.text((x + 2, y + th + 2), lab_txt + ' ' + pos.replace('50% ', ''), fill=(140, 0, 0), font=f)
            i += 1
    sheet.save(out, 'JPEG', quality=90, optimize=True)
    print('%s  %dx%d  %d 格' % (out, W, H, i))


if __name__ == '__main__':
    main()
