# -*- coding: utf-8 -*-
"""差分图 pos 自动求解。

思路：差分图（i2i 输出）与基础立绘是同一场景、几乎同比例，只是画幅不同。用灰度互相关求出
「基础立绘第 R 行 == 差分图第 R+d 行」里的 d，再把基础立绘的头图取景窗原样映射到差分图上，
得到差分图自己的 object-position —— 这样切心情档时头图取景不会跳动。

用法:
  python tools/solve_pos.py            # 求解并打印
  python tools/solve_pos.py --write    # 同时写出 tools/diff_pos.json
"""
import json
import os
import sys

import numpy as np
from PIL import Image

CROP_BOTTOM = 0.055
HERO_W = 676.0            # .scene-hero 宽度（css px）
HERO_H = 422.5            # .scene-hero 高度 = 676 / (16/10)
STORE_W = 640             # 入库后宽度
S = HERO_W / STORE_W      # 入库图 -> 头图窗口 的缩放系数
BAND = HERO_H / S         # 取景窗在入库图坐标里的高度（恒为 400）

GRAY_W = 128              # 互相关用的灰度图宽度
UP = 1024.0 / GRAY_W      # 灰度像素 -> 源图像素

HERE = os.path.dirname(os.path.abspath(__file__))
JOBS_JSON = os.path.join(HERE, 'diff_jobs.json')


def gray(path):
    im = Image.open(path).convert('L')
    W, H = im.size
    im = im.crop((0, 0, W, int(round(H * (1 - CROP_BOTTOM)))))
    h = max(2, int(round(im.size[1] * GRAY_W / im.size[0])))
    return np.asarray(im.resize((GRAY_W, h), Image.LANCZOS), dtype=np.float32)


def best_shift(base, mood, dmax=80):
    """mood_row = base_row + d（灰度坐标），返回 (d, 残差)"""
    Hb, Hm = base.shape[0], mood.shape[0]
    best = (1e9, 0)
    for d in range(-dmax, dmax + 1):
        b0, b1 = max(0, -d), min(Hb, Hm - d)
        if b1 - b0 < Hb * 0.4:
            continue
        diff = float(np.abs(base[b0:b1] - mood[b0 + d:b1 + d]).mean())
        if diff < best[0]:
            best = (diff, d)
    return best[1], best[0]


def store_h(path):
    w, h = Image.open(path).size
    return h * (1 - CROP_BOTTOM) * STORE_W / w, h * (1 - CROP_BOTTOM)


def main():
    jobs = json.load(open(JOBS_JSON, encoding='utf-8'))
    write = '--write' in sys.argv
    out = {}
    print('%-16s %7s %7s %9s %9s' % ('name', 'd(px)', 'resid', 'pos_base', 'pos_mood'))
    for name, j in sorted(jobs.items()):
        base_src, mood_src, pos_b = j['base'], j['mood'], j['pos_base']
        if not os.path.exists(mood_src):
            print('%-16s [缺文件] %s' % (name, os.path.basename(mood_src)))
            continue
        gb, gm = gray(base_src), gray(mood_src)
        d_g, resid = best_shift(gb, gm)
        d = d_g * UP                      # 换算到 1024 宽源图坐标

        bh_store, bh_crop = store_h(base_src)
        mh_store, mh_crop = store_h(mood_src)

        # 基础立绘取景窗起点（源图坐标）
        b0_store = (pos_b / 100.0) * (bh_store - BAND)
        b0_src = b0_store * (bh_crop / bh_store)
        # 差分图里同一内容的起点（源图坐标）-> 入库坐标
        m0_src = b0_src + d
        m0_store = m0_src * (mh_store / mh_crop)

        head_ratio = (m0_store + 30.0) / (mh_store * S)
        scaled = mh_store * S
        pos_m = (head_ratio * scaled - 30.0) / (scaled - HERO_H)
        pos_m = max(0.0, min(100.0, pos_m))
        out[name] = int(round(pos_m))
        print('%-16s %7.0f %7.2f %9s %9d' % (name, d, resid, pos_b, round(pos_m)))
    if write:
        p = os.path.join(HERE, 'diff_pos.json')
        json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2, sort_keys=True)
        print('写出 %s (%d 条)' % (p, len(out)))


if __name__ == '__main__':
    main()
