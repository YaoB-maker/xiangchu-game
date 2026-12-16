# -*- coding: utf-8 -*-
"""眼部行检测（客观、确定性）。

1) YCrCb 肤色掩膜 -> 形态学闭 -> 取最大连通域中「像脸」的那块（面积>2% 且在上 2/3）；
2) 在该域 bbox 内，逐行统计「明显比该域中位亮度更暗」的像素数，取上半部最暗的一行 = 眼/眉行；
3) 输出 eye_row / 图高。

比较基准图与差分图的 eye_row 即可对齐取景（比发顶鲁棒得多）。

用法:
  python tools/eye_row.py "name=path" ...
  已入库 640 宽图直接读；1024 方图/1024x1536 自动裁底 5.5% 并缩到 640 宽。
"""
import sys

import cv2
import numpy as np

CROP_BOTTOM = 0.055
TARGET_W = 640


def prep(path):
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    h, w = im.shape[:2]
    if w != TARGET_W:
        im = im[:int(round(h * (1 - CROP_BOTTOM))), :, :]
        h, w = im.shape[:2]
        nh = int(round(h * TARGET_W / w))
        im = cv2.resize(im, (TARGET_W, nh), interpolation=cv2.INTER_AREA)
    return im


def eye_row(path):
    im = prep(path)
    H, W = im.shape[:2]
    ycrcb = cv2.cvtColor(im, cv2.COLOR_BGR2YCrCb)
    cr, cb = ycrcb[:, :, 1], ycrcb[:, :, 2]
    skin = ((cr > 133) & (cr < 180) & (cb > 77) & (cb < 130)).astype(np.uint8) * 255
    skin = cv2.morphologyEx(skin, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(skin, 8)
    best = None
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if area < 0.02 * W * H or h < 0.06 * H:
            continue
        if y > 0.55 * H:
            continue
        if not (0.3 < w / float(h) < 1.8):
            continue
        sc = area
        if best is None or sc > best[0]:
            best = (sc, x, y, w, h)
    if best is None:
        return None, None
    _, x, y, w, h = best
    sub = cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2GRAY)
    med = float(np.median(sub))
    thr = 0.62 * med
    dark = (sub < thr).astype(np.float32)
    rowcnt = dark.sum(axis=1)
    yy = int(np.argmax(rowcnt[:max(1, int(h * 0.62))]))
    return (y + yy) / float(H), (y / float(H), h / float(H), x / float(W), w / float(W))


def main():
    for spec in sys.argv[1:]:
        name, path = spec.split('=', 1)
        r, info = eye_row(path)
        if r is None:
            print('%-18s 未检出' % name)
            continue
        y0, hh, x0, ww = info
        print('%-18s eye=%.4f  (脸 y0=%.3f h=%.3f x0=%.3f w=%.3f)' % (name, r, y0, hh, x0, ww))


if __name__ == '__main__':
    main()
