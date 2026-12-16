# -*- coding: utf-8 -*-
"""脸部模板匹配：用该型 base 的 `_sq.jpg`（脸部方图）在目标图上多尺度 NCC 定位脸心行。

i2i 会保留人脸，因此这是最稳的客观量。输出「脸心行 / 图高」。

用法:
  python tools/face_match.py <template_sq.jpg> "name=path" ...
"""
import sys

import cv2
import numpy as np

CROP_BOTTOM = 0.055
TARGET_W = 640


def imread_u(path, flags=cv2.IMREAD_GRAYSCALE):
    """cv2.imread 在 Windows 上读不了中文路径 -> 用 fromfile + imdecode。"""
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
    for s in np.arange(0.18, 1.35, 0.02):
        tw, th = int(round(tpl0.shape[1] * s)), int(round(tpl0.shape[0] * s))
        if tw < 28 or th < 28 or th > H or tw > W:
            continue
        tpl = cv2.resize(tpl0, (tw, th), interpolation=cv2.INTER_AREA)
        res = cv2.matchTemplate(img, tpl, cv2.TM_CCOEFF_NORMED)
        _, mx, _, ml = cv2.minMaxLoc(res)
        if best is None or mx > best[0]:
            best = (mx, ml[0] + tw / 2.0, ml[1] + th / 2.0, s, tw, th)
    return best


def main():
    tpl_path = sys.argv[1]
    tpl0 = imread_u(tpl_path)
    if tpl0 is None:
        print('模板读取失败: %s' % tpl_path)
        return
    print('模板 %s  %dx%d' % (tpl_path.split('/')[-1], tpl0.shape[1], tpl0.shape[0]))
    for spec in sys.argv[2:]:
        name, path = spec.split('=', 1)
        img = prep(path)
        H, W = img.shape[:2]
        b = match(img, tpl0)
        if b is None:
            print('%-20s 未匹配' % name)
            continue
        mx, cx, cy, s, tw, th = b
        print('%-20s H=%3d  match=%.3f  scale=%.2f  box=%dx%d  faceCY=%.4f' % (
            name, H, mx, s, tw, th, cy / float(H)))


if __name__ == '__main__':
    main()
