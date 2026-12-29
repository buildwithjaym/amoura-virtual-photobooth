import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "photostrips"
MANIFEST_PATH = ROOT / "components" / "photostrips" / "templates.generated.json"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SCALE = 2
FONTS_DIR = Path("C:/Windows/Fonts")


def load_font(candidates, size):
    for name in candidates:
        p = FONTS_DIR / name
        if p.exists():
            return ImageFont.truetype(str(p), int(size * SCALE))
    return ImageFont.load_default()


FONT_SCRIPT = ["BRUSHSCI.TTF", "segoescb.ttf", "segoesc.ttf", "FRSCRIPT.TTF"]
FONT_BLACK = ["ariblk.ttf", "impact.ttf", "arialbd.ttf"]
FONT_SERIF_BOLD = ["georgiab.ttf", "ANTQUAB.TTF", "BKANT.TTF"]
FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf"]


def s(v):
    return int(round(v * SCALE))


def get_dims_and_slots(shot_count: int):
    if shot_count == 1:
        return 600, 840, [{"x": 54, "y": 146, "width": 492, "height": 484, "radius": 8}]
    if shot_count == 2:
        return 600, 1260, [
            {"x": 54, "y": 168, "width": 492, "height": 420, "radius": 6},
            {"x": 54, "y": 626, "width": 492, "height": 420, "radius": 6},
        ]
    if shot_count == 3:
        return 600, 1800, [
            {"x": 54, "y": 212 + i * 448, "width": 492, "height": 406, "radius": 4}
            for i in range(3)
        ]
    return 600, 1800, [
        {"x": 54, "y": 176 + i * 358, "width": 492, "height": 328, "radius": 4}
        for i in range(4)
    ]


def v_grad(w, h, top_rgb, bot_rgb):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t)
        g = int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t)
        b = int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t)
        d.line([(0, y), (w, y)], fill=(r, g, b))
    return img.convert("RGBA")


def draw_bokeh(img, color_rgb, count=22, seed=42):
    rng = random.Random(seed)
    w, h = img.size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(count):
        cx = rng.randint(0, w)
        cy = rng.randint(0, h)
        r = rng.randint(s(36), s(110))
        alpha = rng.randint(24, 62)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*color_rgb, alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(radius=s(18)))
    img.alpha_composite(layer)


def draw_star_flare(d, cx, cy, r, color=(255, 255, 255, 255)):
    # Soft cross lens flare
    d.line([(s(cx - r), s(cy)), (s(cx + r), s(cy))], fill=color, width=s(2.4))
    d.line([(s(cx), s(cy - r)), (s(cx), s(cy + r))], fill=color, width=s(2.4))
    diag = r * 0.45
    d.line([(s(cx - diag), s(cy - diag)), (s(cx + diag), s(cy + diag))], fill=(*color[:3], 185), width=s(1.6))
    d.line([(s(cx - diag), s(cy + diag)), (s(cx + diag), s(cy - diag))], fill=(*color[:3], 185), width=s(1.6))
    d.ellipse([s(cx - r * 0.2), s(cy - r * 0.2), s(cx + r * 0.2), s(cy + r * 0.2)], fill=color)


def draw_glitter_band(img, y_start, y_end, density, color_rgb, seed=9):
    rng = random.Random(seed)
    w, h = img.size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    ys, ye = s(y_start), s(y_end)
    for _ in range(density):
        gx = rng.randint(0, w)
        gy = rng.randint(ys, ye)
        gr = rng.uniform(s(1.2), s(4.2))
        alpha = rng.randint(120, 255)
        d.ellipse([gx - gr, gy - gr, gx + gr, gy + gr], fill=(*color_rgb, alpha))
    img.alpha_composite(layer)


def draw_ornament(d, cx, cy, r, body_fill, glow_col):
    # Hanging silver cap & string
    d.line([(s(cx), s(0)), (s(cx), s(cy - r - 8))], fill=(240, 224, 180, 220), width=s(2))
    d.rectangle([s(cx - 10), s(cy - r - 10), s(cx + 10), s(cy - r + 2)], fill=(216, 206, 188, 255))
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=body_fill, outline=(*glow_col, 230), width=s(2.5))
    # Inner sparkle specks
    for dx, dy, sr in [(-r * 0.35, -r * 0.2, 8), (r * 0.28, r * 0.22, 9), (-r * 0.1, r * 0.42, 6), (r * 0.32, -r * 0.35, 6)]:
        draw_star_flare(d, cx + dx, cy + dy, sr, (255, 232, 168, 235))


def draw_gold_snowflake(d, cx, cy, r, color):
    for i in range(8):
        ang = (2 * math.pi * i) / 8
        ex, ey = cx + math.cos(ang) * r, cy + math.sin(ang) * r
        d.line([(s(cx), s(cy)), (s(ex), s(ey))], fill=color, width=s(2.6 if i % 2 == 0 else 1.8))
        bx, by = cx + math.cos(ang) * r * 0.62, cy + math.sin(ang) * r * 0.62
        for side in (-1, 1):
            a2 = ang + side * 0.6
            d.line([(s(bx), s(by)), (s(bx + math.cos(a2) * r * 0.28), s(by + math.sin(a2) * r * 0.28))], fill=color, width=s(1.6))


def build_sapphire_glitter(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (4, 14, 72), (10, 42, 142))
    draw_bokeh(img, (48, 128, 255), count=28, seed=11)
    draw_glitter_band(img, 0, 210, 260, (255, 255, 255), seed=12)
    draw_glitter_band(img, 0, 175, 190, (176, 224, 255), seed=13)
    draw_glitter_band(img, h - 220, h, 320, (255, 255, 255), seed=14)
    draw_glitter_band(img, h - 180, h, 200, (168, 220, 255), seed=15)

    d = ImageDraw.Draw(img)
    # Bright flare bursts in upper and lower glitter
    for fx, fy, fr in [(92, 66, 26), (264, 118, 22), (488, 72, 28), (112, h - 98, 26), (486, h - 76, 24)]:
        draw_star_flare(d, fx, fy, fr, (255, 255, 255, 255))

    # Crisp white photo borders
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 7), s(y - 7), s(x + sw + 7), s(y + sh + 7)], radius=s(r + 3), fill=(255, 255, 255, 255))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(12, 18, 42, 255))

    # Script Happy New Year 2027
    fy = h - 112 if shot_count <= 2 else h - 134
    d.text((s(w / 2), s(fy - 18)), "Happy New Year", font=load_font(FONT_SCRIPT, 44 if shot_count <= 2 else 52), fill=(242, 248, 255, 255), anchor="mm")
    d.text((s(w / 2), s(fy + 38)), "2027", font=load_font(FONT_SERIF_BOLD, 34 if shot_count <= 2 else 40), fill=(186, 224, 255, 255), anchor="mm")
    return w, h, slots, img


def build_crimson_luxe(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (118, 12, 20), (62, 6, 12))
    draw_bokeh(img, (214, 42, 52), count=20, seed=21)
    d = ImageDraw.Draw(img)

    # Hanging glossy red ornaments with gold sparkles
    draw_ornament(d, 412, 62, 62, (168, 22, 32, 255), (242, 204, 114))
    draw_ornament(d, 108, h - 78, 56, (168, 22, 32, 255), (242, 204, 114))
    draw_ornament(d, 512, h - 112, 48, (168, 22, 32, 255), (242, 204, 114))

    # Gold snowflakes
    for sx, sy, sr in [(68, 76, 28), (546, 86, 24), (72, h - 196, 22), (300, h - 178, 30), (528, h - 220, 20)]:
        draw_gold_snowflake(d, sx, sy, sr, (242, 202, 112, 245))

    # Thin gold metallic frames
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 6), s(y - 6), s(x + sw + 6), s(y + sh + 6)], radius=s(r + 2), fill=(228, 188, 96, 255))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(22, 8, 10, 255))

    fy = h - 108 if shot_count <= 2 else h - 122
    d.text((s(w / 2), s(fy - 16)), "HAPPY", font=load_font(FONT_BLACK, 38 if shot_count <= 2 else 46), fill=(255, 255, 255, 255), anchor="mm")
    d.text((s(w / 2), s(fy + 30)), "NEW YEAR 2027", font=load_font(FONT_BLACK, 30 if shot_count <= 2 else 36), fill=(255, 232, 168, 255), anchor="mm")
    return w, h, slots, img


def build_emerald_gala(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (8, 56, 44), (4, 24, 20))
    draw_bokeh(img, (28, 152, 118), count=24, seed=31)
    draw_glitter_band(img, 0, 200, 240, (246, 214, 134), seed=32)
    draw_glitter_band(img, h - 220, h, 260, (246, 214, 134), seed=33)

    d = ImageDraw.Draw(img)
    for fx, fy, fr in [(92, 74, 26), (512, 88, 24), (112, h - 90, 24), (492, h - 96, 26)]:
        draw_star_flare(d, fx, fy, fr, (255, 232, 168, 255))
    draw_gold_snowflake(d, 300, 74, 26, (242, 208, 128, 230))

    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 6), s(y - 6), s(x + sw + 6), s(y + sh + 6)], radius=s(r + 2), fill=(236, 198, 112, 255))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(10, 24, 20, 255))

    fy = h - 110 if shot_count <= 2 else h - 130
    d.text((s(w / 2), s(fy - 18)), "Happy New Year", font=load_font(FONT_SCRIPT, 42 if shot_count <= 2 else 50), fill=(255, 244, 212, 255), anchor="mm")
    d.text((s(w / 2), s(fy + 38)), "2027", font=load_font(FONT_SERIF_BOLD, 34 if shot_count <= 2 else 40), fill=(232, 194, 108, 255), anchor="mm")
    return w, h, slots, img


PREMIUM_NY_STYLES = [
    {
        "designId": "ny-sapphire-glitter",
        "name": "Sapphire Glitter 2027",
        "subtitle": "Royal blue bokeh & white sparkles",
        "builder": build_sapphire_glitter,
    },
    {
        "designId": "ny-crimson-luxe",
        "name": "Crimson Luxe 2027",
        "subtitle": "Velvet red, gold snowflakes & orbs",
        "builder": build_crimson_luxe,
    },
    {
        "designId": "ny-emerald-gala",
        "name": "Emerald Gala 2027",
        "subtitle": "Deep emerald & champagne glitter",
        "builder": build_emerald_gala,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {s["designId"] for s in PREMIUM_NY_STYLES}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    for style in PREMIUM_NY_STYLES:
        for shot_count in (1, 2, 3, 4):
            w, h, slots, canvas = style["builder"](shot_count)
            final_img = canvas.convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
            filename = f"{style['designId']}-{shot_count}.jpg"
            final_img.save(OUT_DIR / filename, "JPEG", quality=93, optimize=True)
            generated.append({
                "id": f"{style['designId']}-{shot_count}",
                "designId": style["designId"],
                "name": style["name"],
                "subtitle": style["subtitle"],
                "shotCount": shot_count,
                "imageSrc": f"/photostrips/{filename}",
                "width": w,
                "height": h,
                "slots": slots,
                "popular": True,
            })
            print(f"Generated {filename} ({w}x{h})")

    MANIFEST_PATH.write_text(
        json.dumps(kept + generated, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Total templates in manifest: {len(kept) + len(generated)}")


if __name__ == "__main__":
    main()
