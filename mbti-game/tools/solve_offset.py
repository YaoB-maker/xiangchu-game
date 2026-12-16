# -*- coding: utf-8 -*-
"""裁移求解：假设 i2i 保持像素尺度（z=1），差分图 = base 的竖直裁剪（偏移 c）。

对每个候选 c，把 diff 与 base[c:c+Hd] 做梯度幅值图的 NCC，取最大者。
再由 c 换算 pos：
  基图窗口起点 y0b = pos_b/100*(Hb-400)  (base 图在 640 宽下的高 Hb)
  差分图窗口中想看到同样内容 -> y0d = y0b - c
  pos_d = y0d/(Hd-400)*100   (夹 0..100)

用法:
  python tools/solve_offset.py "<base>@<posB>" "<name>|<diff>" ...
"""
import sys

import cv2
import numpy as np

CROP_BOTTOM = 0.055
TARGET_W = 640
WIN_H = 422.5 / (676.0 / TARGET_W)
STEP = 1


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


def grad(im):
    g = cv2.GaussianBlur(im, (3, 3), 0)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
    m = cv2.magnitude(gx, gy)
    return m


def ncc(a, b):
    a = a.astype(np.float32).ravel()
    b = b.astype(np.float32).ravel()
    a -= a.mean()
    b -= b.mean()
    na, nb = np.linalg.norm(a), np.linalg.norm(b)
    if na < 1e-6 or nb < 1e-6:
        return -1.0
    return float(np.dot(a, b) / (na * nb))


def best_offset(gb, gd):
    Hd = gd.shape[0]
    Hb = gb.shape[0]
    best = (-2.0, None)
    for c in range(0, max(1, Hb - Hd) + 1, STEP):
        seg = gb[c:c + Hd]
        if seg.shape[0] != Hd:
            continue
        v = ncc(seg, gd)
        if v > best[0]:
            best = (v, c)
    return best


def main():
    base_path, base_pos = sys.argv[1].rsplit('@', 1)
    base_pos = float(base_pos)
    gb = grad(prep(base_path))
    Hb = gb.shape[0]
    y0b = base_pos / 100.0 * (Hb - WIN_H)
    print('base H=%d pos=%.0f  y0b=%.1f' % (Hb, base_pos, y0b))
    for spec in sys.argv[2:]:
        name, path = spec.split('|', 1)
        gd = grad(prep(path))
        Hd = gd.shape[0]
        v, c = best_offset(gb, gd)
        y0d = y0b - c
        p = max(0.0, min(100.0, y0d / (Hd - WIN_H) * 100.0))
        print('%-14s Hd=%3d  c=%3d  ncc=%.3f  y0d=%.1f -> pos=%.0f%%%s' % (
            name, Hd, c, v, y0d, p, '  [夹紧]' if (y0d < 0 or y0d > Hd - WIN_H) else ''))


if __name__ == '__main__':
    main()
