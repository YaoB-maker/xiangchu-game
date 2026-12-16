# -*- coding: utf-8 -*-
"""发顶位置检测（客观读数），用于反推 object-position。

原理：头发是画面中最暗的大块区域。在中央竖带内逐行统计「暗像素占比」，
找第一行占比越过阈值的位置（即头发上缘）。

用法:
  python tools/hair_top.py <thr> <frac> "name=path" ...
"""
import sys

from PIL import Image

CROP_BOTTOM = 0.055
TARGET_W = 640
HERO_H = 422.5


def head_ratio(path, thr=100, frac=0.38, xband=(0.32, 0.68), skip=0.02):
    im = Image.open(path).convert('L')
    w, h = im.size
    x0, x1 = int(w * xband[0]), int(w * xband[1])
    px = im.load()
    start = int(h * skip)
    for y in range(start, int(h * 0.6)):
        dark = 0
        for x in range(x0, x1, 2):
            if px[x, y] < thr:
                dark += 1
        if dark >= frac * ((x1 - x0) // 2 + 1):
            return y / float(h)
    return None


def pos_of(raw_ratio):
    r = raw_ratio * (1.0 / (1.0 - CROP_BOTTOM))
    th = 640.0 * (1.0 - CROP_BOTTOM)
    scaled = th * (676.0 / TARGET_W)
    v = (r * scaled - 30.0) / (scaled - HERO_H)
    return max(0, min(100, v * 100)), r


def main():
    thr = float(sys.argv[1])
    frac = float(sys.argv[2])
    for spec in sys.argv[3:]:
        name, path = spec.split('=', 1)
        try:
            hr = head_ratio(path, thr, frac)
        except Exception as e:  # noqa
            print('%-16s ERR %s' % (name, e))
            continue
        if hr is None:
            print('%-16s 未检出' % name)
            continue
        p, r = pos_of(hr)
        print('%-16s raw=%.3f  adj=%.3f  ->  pos=%d%%' % (name, hr, r, round(p)))


if __name__ == '__main__':
    main()
