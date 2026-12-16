# -*- coding: utf-8 -*-
"""发顶检测（逐列，鲁棒版）。

每列：
  1) 上半部 [0.02H, 0.60H] 找最长连续「肤色」带（= 脸），要求长度 >= 0.06H；
  2) 从该肤色带顶端向上走连续「暗」像素（= 头发贴额），暗带 >= 0.02H；
  3) 发顶 = 肤色带顶端 - 暗带长度。
聚合：把所有列的发顶按 x 聚类（相邻且差值 <= 0.04H 为一簇），取列数最多的簇的中位数。

用法:
  python tools/head_detect.py "name=path" ...
  已入库的 640 宽图直接读；1024 方图/1024x1536 会自动裁底 5.5% 并缩到 640 宽。
"""
import sys

from PIL import Image

CROP_BOTTOM = 0.055
TARGET_W = 640
HERO_H = 422.5
SCALE = 676.0 / TARGET_W


def prep(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    if w != TARGET_W:
        im = im.crop((0, 0, w, int(round(h * (1 - CROP_BOTTOM)))))
        th = int(round(im.size[1] * TARGET_W / im.size[0]))
        im = im.resize((TARGET_W, th), Image.LANCZOS)
    return im


def is_skin(p):
    r, g, b = p
    return r > 105 and g > 62 and b > 48 and (r - b) > 18 and 4 < (r - g) < 115 and (g - b) > -8


def is_dark(p):
    return (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) < 100


def col_top(px, x, h):
    y0, y1 = int(h * 0.02), int(h * 0.60)
    best_len, best_top = 0, None
    y = y0
    while y < y1:
        if is_skin(px[x, y]):
            s = y
            while y < y1 and is_skin(px[x, y]):
                y += 1
            ln = y - s
            if ln > best_len:
                best_len, best_top = ln, s
        else:
            y += 1
    if best_top is None or best_len < 0.06 * h:
        return None
    # 从肤色带顶端向上走连续暗像素
    d = best_top - 1
    run = 0
    while d > 0 and is_dark(px[x, d]):
        run += 1
        d -= 1
    if run < 0.02 * h:
        return None
    return (best_top - run) / float(h)


def clusters(tops, h):
    """tops: list of (x, t)。按 x 相邻、t 跳变 <= 0.04 聚类。"""
    tops = [(x, t) for x, t in tops if t is not None]
    groups, cur = [], []
    for x, t in tops:
        if cur and (x - cur[-1][0] > 3 or abs(t - cur[-1][1]) > 0.04):
            groups.append(cur)
            cur = []
        cur.append((x, t))
    if cur:
        groups.append(cur)
    if not groups:
        return None
    g = max(groups, key=len)
    ts = sorted(t for _, t in g)
    return ts[len(ts) // 2], len(g), len(tops), len(groups)


def main():
    for spec in sys.argv[1:]:
        name, path = spec.split('=', 1)
        im = prep(path)
        w, h = im.size
        px = im.load()
        tops = []
        for x in range(int(w * 0.10), int(w * 0.90)):
            tops.append((x, col_top(px, x, h)))
        r = clusters(tops, h)
        if r is None:
            print('%-16s 未检出' % name)
            continue
        t, gc, tot, ng = r
        scaled = h * SCALE
        v = (t * scaled - 30.0) / (scaled - HERO_H)
        p = max(0, min(100, v * 100))
        print('%-16s H=%3d t=%.4f 簇列=%3d/%3d(组%d) -> pos=%.0f%%' % (name, h, t, gc, tot, ng, p))


if __name__ == '__main__':
    main()
