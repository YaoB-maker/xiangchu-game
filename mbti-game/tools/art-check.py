# -*- coding: utf-8 -*-
"""立绘入库后的验收图（重出立绘后跑这个，比肉眼可靠）

用法（项目约定用 anaconda 的 python）:
  C:/Users/Windows/anaconda3/python.exe tools/art-check.py
  C:/Users/Windows/anaconda3/python.exe tools/art-check.py --out D:/somewhere

产出三张对照图（默认写到系统临时目录，不放进项目，避免发布包变大）:
  1_hero.jpg     每张按 js/portraits.js 的 pos 渲染成 676x422 —— 玩家真正看到的取景
  2_avatar.jpg   每张 _sq.jpg 按 110px 圆形渲染并叠中心十字 —— 看脸正不正、头顶有没有被切
  3_all.jpg      全部基础立绘缩略总览 —— 看整批风格与情绪 register

同时打印：文件体积、缺失文件、pos 取值分布。
"""
import os, re, sys, math, tempfile
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORTRAITS = os.path.join(ROOT, 'assets', 'portraits')
MANIFEST = os.path.join(ROOT, 'js', 'portraits.js')
TYPES = ["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP",
         "ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP"]

HW, HH = 676, 422          # 场景头图窗口
AV = 110                   # 序章头像位尺寸

out = None
if '--out' in sys.argv:
    out = sys.argv[sys.argv.index('--out') + 1]
if not out:
    out = os.path.join(tempfile.gettempdir(), 'mbti-art-check')
os.makedirs(out, exist_ok=True)

# ---------- 读 manifest ----------
js = open(MANIFEST, encoding='utf-8').read()
POS, COLD, WARM = {}, {}, {}
for m in re.finditer(r"(\w+)_(\w):\s*\{(.*?)\}", js, re.S):
    key, body = "%s_%s" % (m.group(1), m.group(2)), m.group(3)
    def grab(field):
        mm = re.search(field + r":\s*'([^']+)'", body)
        if not mm:
            return None
        parts = mm.group(1).split()
        return float(parts[1].rstrip('%')) if len(parts) > 1 else 50.0
    POS[key] = grab('pos')
    COLD[key] = grab('coldPos')
    WARM[key] = grab('warmPos')

print("manifest: %d 个角色" % len(POS))
print("pos 取值分布:", sorted({v for v in POS.values() if v is not None}))


def names():
    for t in TYPES:
        for g in "mf":
            yield "%s_%s" % (t, g), t, g


def path_of(name, suffix=""):
    return os.path.join(PORTRAITS, name + suffix + '.jpg')


# ---------- 完整性 ----------
missing, total = [], 0
for name, t, g in names():
    for suffix in ('', '_sq', '_cold', '_warm'):
        p = path_of(name, suffix)
        if not os.path.exists(p):
            missing.append(os.path.basename(p))
        else:
            total += os.path.getsize(p)
print("缺失文件:", missing or "无")
print("128 张合计 %.1f MB" % (total / 1048576.0))


def crop_hero(im, pos):
    S = max(HW / im.width, HH / im.height)
    cv = im.resize((int(round(im.width * S)), int(round(im.height * S))), Image.LANCZOS)
    top = (cv.height - HH) * ((pos if pos is not None else 50.0) / 100.0)
    left = (cv.width - HW) * 0.5
    return cv.crop((int(round(left)), int(round(top)), int(round(left)) + HW, int(round(top)) + HH))


def circle(im, d):
    m = Image.new("L", (d * 4, d * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, d * 4 - 1, d * 4 - 1), fill=255)
    m = m.resize((d, d), Image.LANCZOS)
    o = Image.new("RGB", (d, d), (247, 245, 241))
    o.paste(im.convert("RGB").resize((d, d), Image.LANCZOS), (0, 0), m)
    return o


def label(im, text, size=14):
    bar = Image.new("RGB", (im.width, size + 6), (255, 255, 255))
    ImageDraw.Draw(bar).text((4, 3), text, fill=(20, 20, 20))
    o = Image.new("RGB", (im.width, im.height + bar.height), (255, 255, 255))
    o.paste(im, (0, 0)); o.paste(bar, (0, im.height))
    return o


# ---------- 1) 真实取景 ----------
COLS = 4
rows = math.ceil(32 / COLS)
sheet = Image.new("RGB", (COLS * (HW // 2 + 8) + 8, rows * (HH // 2 + 26) + 8), (245, 245, 245))
for i, (name, t, g) in enumerate(names()):
    p = path_of(name)
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert("RGB")
    c = crop_hero(im, POS.get(name)).resize((HW // 2, HH // 2), Image.LANCZOS)
    x = 8 + (i % COLS) * (HW // 2 + 8)
    y = 8 + (i // COLS) * (HH // 2 + 26)
    sheet.paste(label(c, "%s  pos=%s%%" % (name, POS.get(name))), (x, y))
sheet.save(os.path.join(out, "1_hero.jpg"), quality=88)
print("1_hero.jpg", sheet.size)

# ---------- 2) 头像位（110px 圆形 + 十字）----------
COLS = 8
rows = 4
sheet = Image.new("RGB", (COLS * (AV + 14) + 10, rows * (AV + 26) + 10), (247, 245, 241))
for i, (name, t, g) in enumerate(names()):
    p = path_of(name, '_sq')
    if not os.path.exists(p):
        continue
    tile = circle(Image.open(p), AV)
    d = ImageDraw.Draw(tile)
    d.line((AV // 2, 0, AV // 2, AV), fill=(255, 0, 0))
    d.line((0, AV // 2, AV, AV // 2), fill=(255, 0, 0))
    x = 10 + (i % COLS) * (AV + 14)
    y = 10 + (i // COLS) * (AV + 26)
    sheet.paste(label(tile, name), (x, y))
sheet.save(os.path.join(out, "2_avatar.jpg"), quality=92)
print("2_avatar.jpg", sheet.size)

# ---------- 3) 总览 ----------
TH = 210
THH = int(TH / 0.7048)
COLS = 8
rows = 4
sheet = Image.new("RGB", (COLS * (TH + 6) + 6, rows * (THH + 26) + 6), (245, 245, 245))
for i, (name, t, g) in enumerate(names()):
    p = path_of(name)
    if not os.path.exists(p):
        continue
    c = Image.open(p).convert("RGB").resize((TH, THH), Image.LANCZOS)
    x = 6 + (i % COLS) * (TH + 6)
    y = 6 + (i // COLS) * (THH + 26)
    sheet.paste(label(c, name), (x, y))
sheet.save(os.path.join(out, "3_all.jpg"), quality=88)
print("3_all.jpg", sheet.size)

print("\n对照图输出目录: %s" % out)
print("逐项确认：1_hero 看场景被切掉多少 / 2_avatar 看脸正不正、头顶有没有被圆切 / 3_all 看整批情绪是否够宽")
