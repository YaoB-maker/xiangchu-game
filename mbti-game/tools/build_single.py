#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
把整个游戏打包成一个自包含的 HTML 文件（可上传平台 / 双击打开 / iframe 内嵌）。

做四件事：
  1. 把 css/style.css 内联成 <style>
  2. 按原顺序把 8 个 <script src> 内联成 <script>
  3. 把 assets/portraits/*.jpg 转成 WebP 并 base64 内联，替换掉代码里的相对路径
  4. 打一个补丁：头图 onerror 的回退判断原本用 `f.split('/').pop()` 比较路径尾部，
     换成了 data URI 之后这个判断不可靠，改成整串比较（语义等价，且对 http 与
     data URI 两种形态都正确）

用法：
  python tools/build_single.py                    # 默认 q86，输出到项目外的 ../dist/
  python tools/build_single.py --quality 80
  python tools/build_single.py --out somewhere.html

注意：默认输出**故意放在项目目录之外**（`<项目父目录>/dist/`）。dist 是构建产物，
不属于站点内容；若留在项目内，下次用 sites 发布会把十几 MB 的单文件一起传上公网。
"""
import argparse
import base64
import io
import os
import re
import sys
import time

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_HTML = os.path.join(ROOT, 'index.html')

# 头图 onerror 的回退判断：原写法依赖「路径最后一段」（f.split('/').pop()），
# 换成 data URI 后该判断不可靠。改成整串比较，语义完全等价：
#   src !== fallback  → 换成 fallback 重试
#   src === fallback  → 说明 fallback 也挂了，退回「群体配色 + 首字」占位
# 注意：这段在 JS 源码里带反斜杠转义，锚点必须写成 r-string。
PATCHES = [
    (
        r"this.src.indexOf(f.split(\'/\').pop())<0",
        "this.src!==f",
    ),
]


def to_data_uri(path, quality):
    """读图 → WebP → base64 data URI"""
    im = Image.open(path)
    if im.mode != 'RGB':
        im = im.convert('RGB')
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=quality, method=6)
    raw = buf.getvalue()
    return 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii'), len(raw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quality', type=int, default=86, help='WebP 质量，默认 86')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(ROOT),
                                                  'dist', 'mbti_companion_single.html'))
    ap.add_argument('--keep-jpeg', action='store_true',
                    help='不转 WebP，直接内嵌原始 JPEG（体积更大、画质无损）')
    args = ap.parse_args()

    t0 = time.time()

    html = open(SRC_HTML, encoding='utf-8').read()

    # ---------- 1. 内联 CSS ----------
    m = re.search(r'<link rel="stylesheet" href="([^"]+)">', html)
    if not m:
        sys.exit('找不到 <link rel="stylesheet">')
    css_path = os.path.join(ROOT, m.group(1))
    css = open(css_path, encoding='utf-8').read()
    html = html[:m.start()] + '<style>\n' + css + '\n</style>' + html[m.end():]
    print('[1/4] 内联 CSS   %-24s %7.1f KB' % (m.group(1), len(css.encode()) / 1024))

    # ---------- 2. 内联 JS（保持原顺序）----------
    scripts = re.findall(r'<script src="([^"]+)"></script>', html)
    if not scripts:
        sys.exit('找不到 <script src>')
    parts = []
    for rel in scripts:
        code = open(os.path.join(ROOT, rel), encoding='utf-8').read()
        parts.append((rel, code))
    for rel, code in parts:
        html = html.replace('<script src="%s"></script>' % rel,
                            '<script>\n' + code + '\n</script>')
        print('[2/4] 内联 JS    %-24s %7.1f KB' % (rel, len(code.encode()) / 1024))

    # ---------- 3. 图片 → WebP → data URI ----------
    refs = sorted(set(re.findall(r'assets/portraits/[A-Za-z0-9_]+\.jpg', html)))
    print('[3/4] 待内联图片 %d 张' % len(refs))
    grand = 0
    for i, rel in enumerate(refs):
        p = os.path.join(ROOT, rel)
        if not os.path.isfile(p):
            sys.exit('缺图：%s' % rel)
        if args.keep_jpeg:
            data = base64.b64encode(open(p, 'rb').read()).decode('ascii')
            uri = 'data:image/jpeg;base64,' + data
            size = os.path.getsize(p)
        else:
            uri, size = to_data_uri(p, args.quality)
        grand += size
        html = html.replace(rel, uri)
        if (i + 1) % 32 == 0:
            print('      ...%d/%d' % (i + 1, len(refs)))
    print('      图片净字节 %.2f MB → base64 后 %.2f MB'
          % (grand / 1048576, grand * 4 / 3 / 1048576))

    # ---------- 4. 补丁 ----------
    for old, new in PATCHES:
        n = html.count(old)
        if n != 1:
            sys.exit('补丁锚点命中 %d 次（期望 1 次），代码可能变过了：%s' % (n, old[:70]))
        html = html.replace(old, new)
        print('[4/4] 已打补丁   头图回退判断改为整串比较')

    # 残留的外部引用自检：只看「字面量的相对路径」，
    # 运行时拼接出来的（如 src="' + p.face + '"）不算
    left = re.findall(
        r'(?:src|href)=["\'](?!data:|https?:|#|mailto:)'
        r'[^"\'+<>{}()\s]*\.(?:js|css|jpg|jpeg|png|webp|gif|svg|woff2?|ttf|eot|mp3|mp4)["\']',
        html)
    if left:
        sys.exit('还有未内联的外部引用：%s' % left[:5])

    out = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)

    total = os.path.getsize(out)
    print('')
    print('输出   %s' % out)
    print('体积   %.2f MB' % (total / 1048576))
    print('耗时   %.1fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
