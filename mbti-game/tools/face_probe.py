# -*- coding: utf-8 -*-
"""自动测量立绘面部位置（HOG/ Haar 检测 + 可视化校验）。

用法：
  <venv python> tools/face_probe.py INTJ_m,INTP_m,...          # 打印实测参数
  <venv python> tools/face_probe.py INTJ_m,... --sheet out.jpg # 另出带检测框的核对图

输出 cx / cy / headTop / chin（均为占整图比例，整图 = 按入库规则裁掉底部 5.5% 后）。
headTop 由人脸框上沿向上外推（含头发），经验系数 HAIR_UP。
"""
import importlib.util
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('ip', os.path.join(HERE, 'import_portraits.py'))
ip = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ip)

HAIR_UP = 0.32     # 头发在检测框上沿之上再占框高的比例
CHIN_EXT = 0.02    # 下巴在检测框下沿之外的比例
CASCADE = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
CASCADE_ALT = cv2.data.haarcascades + 'haarcascade_frontalface_alt2.xml'


def detect(bgr):
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    boxes = []
    for path in (CASCADE, CASCADE_ALT):
        cc = cv2.CascadeClassifier(path)
        for sf in (1.05, 1.1):
            for mn in (4, 6):
                r = cc.detectMultiScale(gray, scaleFactor=sf, minNeighbors=mn, minSize=(80, 80))
                boxes.extend([tuple(int(v) for v in b) for b in r])
    return boxes


def measure(src, debug=False):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, int(round(h * (1 - ip.CROP_BOTTOM)))))
    W, H = im.size
    bgr = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)
    boxes = detect(bgr)
    if not boxes:
        return None, im
    # 取面积最大的人脸框
    x, y, bw, bh = max(boxes, key=lambda b: b[2] * b[3])
    cx = (x + bw / 2) / W
    cy = (y + bh / 2) / H
    head_top = max(0.0, (y - HAIR_UP * bh) / H)
    chin = min(1.0, (y + bh * (1 + CHIN_EXT)) / H)
    box = dict(x=x / W, y=y / H, w=bw / W, h=bh / H, n=len(boxes))
    return dict(cx=cx, cy=cy, headTop=head_top, chin=chin, box=box), im


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    names = args[0].split(',')
    sheet = None
    if '--sheet' in sys.argv:
        sheet = sys.argv[sys.argv.index('--sheet') + 1]
    jobs = {j['name']: j for j in ip.JOBS}
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 20)
    panels = []
    print('%-8s %7s %7s %8s %7s   %s' % ('name', 'cx', 'cy', 'headTop', 'chin', 'pos'))
    for n in names:
        if n not in jobs:
            print('%-8s  [JOBS 里没有]' % n)
            continue
        src = jobs[n]['src']
        if not os.path.exists(src):
            print('%-8s  [源文件不存在]' % n)
            continue
        m, im = measure(src)
        if m is None:
            print('%-8s  [未检测到人脸]' % n)
            panels.append((n, im))
            continue
        pos = (m['headTop'] * 959 - 30) / 537
        pos = max(0.0, min(1.0, pos))
        print('%-8s %7.3f %7.3f %8.3f %7.3f   %2.0f%%   (框数 %d)'
              % (n, m['cx'], m['cy'], m['headTop'], m['chin'], round(pos * 100), m['box']['n']))
        if sheet:
            g = im.copy()
            dr = ImageDraw.Draw(g)
            W, H = g.size
            b = m['box']
            dr.rectangle([b['x'] * W, b['y'] * H, (b['x'] + b['w']) * W, (b['y'] + b['h']) * H],
                         outline=(255, 0, 0), width=5)
            dr.line([(0, m['headTop'] * H), (W, m['headTop'] * H)], fill=(0, 200, 0), width=5)
            dr.line([(0, m['chin'] * H), (W, m['chin'] * H)], fill=(0, 200, 0), width=5)
            dr.text((10, 10), 'cx=%.2f cy=%.2f top=%.2f' % (m['cx'], m['cy'], m['headTop']),
                    fill=(255, 0, 0), font=font)
            panels.append((n, g))
        else:
            pass
    if sheet and panels:
        tw = 420
        shots = []
        for n, g in panels:
            th = int(g.size[1] * tw / g.size[0])
            shots.append((n, g.resize((tw, th), Image.LANCZOS)))
        pad, bar = 8, 26
        ph = max(s[1].size[1] for s in shots)
        cols = 4
        rows = (len(shots) + cols - 1) // cols
        sh = Image.new('RGB', (cols * tw + (cols + 1) * pad, rows * (ph + bar) + (rows + 1) * pad), (255, 255, 255))
        dr = ImageDraw.Draw(sh)
        for i, (n, s) in enumerate(shots):
            r, c = divmod(i, cols)
            x, y = pad + c * (tw + pad), pad + r * (ph + bar + pad)
            sh.paste(s, (x, y))
            dr.text((x + 4, y + s.size[1] + 2), n, fill=(180, 0, 0), font=font)
        sh.save(sheet, quality=88)
        print('核对图: %s' % sheet)


if __name__ == '__main__':
    main()
