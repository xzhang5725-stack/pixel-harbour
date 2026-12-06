from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random

ROOT = Path(__file__).resolve().parents[1]
MASCOT = ROOT / "web" / "public" / "kanshan-official.png"
OUT = ROOT / "docs" / "submission-assets"
OUT.mkdir(parents=True, exist_ok=True)

FONT_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
FONT_REG = "C:/Windows/Fonts/msyh.ttc"


def f(size: int, bold: bool = False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def pixel_mascot(height: int) -> Image.Image:
    src = Image.open(MASCOT).convert("RGBA")
    bbox = src.getbbox()
    if bbox:
        src = src.crop(bbox)
    w = round(src.width * height / src.height)
    small = src.resize((max(1, w // 4), max(1, height // 4)), Image.Resampling.LANCZOS)
    return small.resize((w, height), Image.Resampling.NEAREST)


def dither_bg(w: int, h: int, base=(13, 21, 39), alt=(20, 32, 56), step: int = 8) -> Image.Image:
    img = Image.new("RGB", (w, h), base)
    d = ImageDraw.Draw(img)
    for gy, y in enumerate(range(0, h, step)):
        for gx, x in enumerate(range(0, w, step)):
            if (gx + gy) % 4 in (0, 3):
                d.rectangle((x, y, min(x + step, w) - 1, min(y + step, h) - 1), fill=alt)
    return img


def draw_skyline(draw: ImageDraw.ImageDraw, w: int, h: int, seed: int, top: int):
    random.seed(seed)
    colors = [(24, 39, 68), (31, 51, 84), (39, 63, 101)]
    x = 0
    while x < w:
        bw = random.choice([70, 90, 110, 140, 170])
        bh = random.randint(120, 330)
        color = random.choice(colors)
        draw.rectangle((x, top - bh, x + bw, top), fill=color)
        draw.rectangle((x, top - bh, x + bw, top - bh + 6), fill=(58, 86, 128))
        for wy in range(top - bh + 24, top - 16, 34):
            for wx in range(x + 14, x + bw - 10, 28):
                if random.random() > 0.42:
                    draw.rectangle((wx, wy, wx + 9, wy + 13), fill=(255, 209, 102))
        x += bw + random.randint(10, 28)


def draw_waves(draw: ImageDraw.ImageDraw, w: int, y: int, h: int, color=(56, 189, 248)):
    for i, yy in enumerate(range(y, h, 18)):
        offset = (i * 23) % 64
        for x in range(-64, w, 64):
            draw.rectangle((x + offset, yy, x + offset + 34, yy + 5), fill=color)


def rounded_chip(draw, box, text, font, fill, outline, text_fill=(245, 250, 255)):
    draw.rounded_rectangle(box, radius=16, fill=fill, outline=outline, width=3)
    draw.text((box[0] + 18, box[1] + 10), text, font=font, fill=text_fill)


def build_cover():
    w, h = 1920, 1080
    img = dither_bg(w, h)
    d = ImageDraw.Draw(img)

    draw_skyline(d, w, h, seed=7, top=820)
    draw_waves(d, w, 900, h, color=(45, 150, 190))

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.rounded_rectangle((60, 276, 1180, 946), radius=24, fill=(8, 16, 30, 198))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    d = ImageDraw.Draw(img)

    d.rectangle((0, 0, w - 1, h - 1), outline=(88, 122, 166), width=6)

    d.rounded_rectangle((1240, 120, 1840, 990), radius=28,
                        fill=(22, 36, 62), outline=(99, 137, 183), width=5)

    mascot = pixel_mascot(760)
    glow = Image.new("RGBA", (mascot.width + 60, mascot.height + 60), (0, 0, 0, 0))
    alpha = Image.new("L", glow.size, 0)
    alpha.paste(mascot.getchannel("A"), (30, 30))
    alpha = alpha.filter(ImageFilter.GaussianBlur(18))
    glow_layer = Image.new("RGBA", glow.size, (255, 209, 102, 0))
    glow_layer.putalpha(alpha.point(lambda a: int(a * 0.22)))
    img.paste(glow_layer, (1240 + (600 - glow.width) // 2, 120 + (870 - glow.height) // 2), glow_layer)
    img.paste(mascot, (1240 + (600 - mascot.width) // 2, 120 + (870 - mascot.height) // 2), mascot)
    d = ImageDraw.Draw(img)

    d.text((96, 150), "知乎黑客松 S3 · 湾区共创季", font=f(32), fill=(160, 190, 225))
    rounded_chip(d, (96, 205, 470, 263), "AI × 知识与探索", f(26, True),
                 (20, 76, 86), (255, 209, 102), (255, 209, 102))

    d.text((92, 300), "像素港", font=f(136, True), fill=(255, 255, 255), stroke_width=5, stroke_fill=(5, 10, 20))
    d.text((100, 470), "来港知识探险", font=f(62, True), fill=(255, 209, 102))
    d.rectangle((100, 566, 560, 574), fill=(255, 209, 102))

    d.text((100, 620), "把搜得到的资讯，变成看得懂、", font=f(38), fill=(226, 238, 252))
    d.text((100, 676), "排好序、做得到的来港行动地图。", font=f(38), fill=(226, 238, 252))
    d.text((100, 742), "三语检索 · 知乎直答 · 可信分层 · 可执行清单", font=f(30), fill=(154, 198, 232))

    chips = [
        ("三语知识检索", (100, 820, 390, 884)),
        ("粤语真人词卡", (410, 820, 700, 884)),
        ("必办清单", (720, 820, 930, 884)),
    ]
    for text, box in chips:
        rounded_chip(d, box, text, f(28, True), (19, 58, 74), (75, 164, 180))

    d.text((100, 904), "让知识不止被搜到，更能被执行。", font=f(32), fill=(255, 209, 102))
    d.rounded_rectangle((96, 986, 1120, 1042), radius=14, fill=(8, 16, 30), outline=(61, 91, 130), width=2)
    d.text((112, 1000), "Demo: xzhang5725-stack.github.io/pixel-harbour", font=f(24), fill=(154, 190, 226))

    path = OUT / "cover.png"
    img.convert("RGB").save(path, optimize=True)
    return path


def build_icon():
    s = 512
    img = dither_bg(s, s, base=(15, 25, 46), alt=(22, 37, 64), step=8)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((8, 8, s - 9, s - 9), radius=48, outline=(96, 133, 178), width=7)
    d.rounded_rectangle((20, 20, s - 21, s - 21), radius=40, outline=(255, 209, 102), width=4)

    draw_skyline(d, s, s, seed=11, top=410)
    draw_waves(d, s, 425, s, color=(56, 189, 248))

    mascot = pixel_mascot(330)
    x = (s - mascot.width) // 2
    y = 74
    img.paste(mascot, (x, y), mascot)
    d = ImageDraw.Draw(img)

    d.rounded_rectangle((356, 348, 470, 462), radius=22, fill=(255, 209, 102), outline=(255, 255, 255), width=5)
    d.text((389, 368), "港", font=f(64, True), fill=(12, 25, 43))

    path = OUT / "icon.png"
    img.convert("RGB").save(path, optimize=True)
    return path


if __name__ == "__main__":
    for p in (build_cover(), build_icon()):
        print(p)
