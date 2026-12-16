# -*- coding: utf-8 -*-
"""用脸部模板匹配的结果直接解 pos。

原理：同一张脸部方图（base 的 `_sq.jpg`）在 base 与差分图上匹配到「同一个解剖点」，
把该点在头图窗口里的纵向位置对齐，即可解出差分图该用的 object-position。

  base  : face_row_in_win = cy_b*Hb - pos_b/100*(Hb-400)
  差分  : face_row_in_win = cy_d*Hd - pos_d/100*(Hd-400)
  -> pos_d = (cy_d*Hd - (cy_b*Hb - pos_b*4)) / (Hd-400) * 100

用法:
  python tools/solve_pos2.py "<sq>|<base>@<basePos>" "<name>|<diff>@cold" "<name>|<diff>@warm" ...
"""
import sys

import cv2
import numpy as np

CROP_BOTTOM = 0.055
TARGET_W = 640
WIN_H = 422.5 / (676.0 / TARGET_W)   # 400.0
SMIN, SMAX, SSTEP = 0.45, 1.25, 0.02


def imread_u(path, flags=cv2.IMREAD_GRAYSCALE):
    buf = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(buf, flags)


def prep(path):
    im = imread_u(path)
    h, w = im.shape[:2]
    if w != TARGET_W:
        im = im[:int(round(h * (1 - CROP_BOTTOM))), :]
        h, w = im.shape[:2]
        nh = int(round(h * TARGET_W / w))
        im = cv2.resize(im, (TARGET_W, nh), interpolation=cv2.INTER_AREA)
    return im


def match(img, tpl0):
    H, W = img.shape[:2]
    best = None
    s = SMIN
    while s <= SMAX + 1e-9:
        tw, th = int(round(tpl0.shape[1] * s)), int(round(tpl0.shape[0] * s))
        if tw >= 28 and th >= 28 and th <= H and tw <= W:
            tpl = cv2.resize(tpl0, (tw, th), interpolation=cv2.INTER_AREA)
            res = cv2.matchTemplate(img, tpl, cv2.TM_CCOEFF_NORMED)
            _, mx, _, ml = cv2.minMaxLoc(res)
            if best is None or mx > best[0]:
                best = (mx, ml[1] + th / 2.0, s, th)
        s += SSTEP
    return best


def main():
    sq_spec = sys.argv[1]
    sq_path, rest = sq_spec.split('|', 1)
    base_path, base_pos = rest.rsplit('@', 1)
    base_pos = float(base_pos)
    tpl0 = imread_u(sq_path)

    img_b = prep(base_path)
    Hb = img_b.shape[0]
    mb = match(img_b, tpl0)
    if mb is None:
        print('base 匹配失败')
        return
    cy_b, sb = mb[1] / float(Hb), mb[2]
    base_row = cy_b * Hb - base_pos / 100.0 * (Hb - WIN_H)
    print('base  H=%3d  cy=%.4f scale=%.2f match=%.3f  -> 窗口中脸心行=%.1f (%.1f%%)' % (
        Hb, cy_b, sb, mb[0], base_row, base_row / WIN_H * 100))

    for spec in sys.argv[2:]:
        name, rest = spec.split('|', 1)
        path, tag = rest.rsplit('@', 1)
        img = prep(path)
        H = img.shape[0]
        m = match(img, tpl0)
        if m is None:
            print('%-18s 未匹配' % name)
            continue
        cy = m[1] / float(H)
        p = (cy * H - base_row) / (H - WIN_H) * 100.0
        p = max(0, min(100, p))
        print('%-18s %-5s H=%3d cy=%.4f match=%.3f scale=%.2f -> pos=%.0f%%' % (
            name, tag, H, cy, m[0], m[2], p))


if __name__ == '__main__':
    main()
