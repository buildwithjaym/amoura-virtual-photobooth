import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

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


FONT_BLACK = ["ariblk.ttf", "impact.ttf", "arialbd.ttf"]
FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf"]
FONT_ROUND = ["ARLRDBD.TTF", "comicbd.ttf", "segoeuib.ttf"]
FONT_SERIF_BOLD = ["georgiab.ttf", "ANTQUAB.TTF", "BKANT.TTF"]
FONT_SERIF_ITALIC = ["georgiai.ttf", "ANTQUAI.TTF"]


def s(v):
    return int(round(v * SCALE))


def get_dims_and_slots(shot_count: int):
    if shot_count == 1:
        return 600, 840, [{"x": 62, "y": 150, "width": 476, "height": 484, "radius": 18}]
    if shot_count == 2:
        return 600, 1260, [
            {"x": 62, "y": 168, "width": 476, "height": 420, "radius": 16},
            {"x": 62, "y": 628, "width": 476, "height": 420, "radius": 16},
        ]
    if shot_count == 3:
        return 600, 1800, [
            {"x": 62, "y": 212 + i * 452, "width": 476, "height": 408, "radius": 16}
            for i in range(3)
        ]
    return 600, 1800, [
        {"x": 62, "y": 176 + i * 362, "width": 476, "height": 330, "radius": 14}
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


def draw_halftone(img, color_rgba, spacing=20, radius=4):
    w, h = img.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    sp, r = s(spacing), s(radius)
    row = 0
    for y in range(0, h, sp):
        off = sp // 2 if row % 2 else 0
        for x in range(off, w, sp):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color_rgba)
        row += 1
    img.alpha_composite(overlay)


def draw_star(d, cx, cy, r_outer, r_inner, points, fill):
    pts = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((s(cx + r * math.cos(ang)), s(cy + r * math.sin(ang))))
    d.polygon(pts, fill=fill)


def draw_firework(d, cx, cy, radius, rays, color, dot_color=None):
    for i in range(rays):
        ang = (2 * math.pi * i) / rays
        r0 = radius * 0.24
        r1 = radius * (0.98 if i % 2 == 0 else 0.72)
        x0, y0 = s(cx + math.cos(ang) * r0), s(cy + math.sin(ang) * r0)
        x1, y1 = s(cx + math.cos(ang) * r1), s(cy + math.sin(ang) * r1)
        d.line([(x0, y0), (x1, y1)], fill=color, width=s(2.4 if i % 2 == 0 else 1.6))
        if dot_color and i % 2 == 0:
            dr = s(3.2)
            d.ellipse([x1 - dr, y1 - dr, x1 + dr, y1 + dr], fill=dot_color)


def draw_outlined_text(d, text, cx, cy, size, fill, stroke, sw=6, font_list=FONT_BLACK):
    font = load_font(font_list, size)
    d.text((s(cx), s(cy)), text, font=font, fill=fill, stroke_width=s(sw), stroke_fill=stroke, anchor="mm")


def draw_weave_band(d, x0, y0, x1, y1, c1, c2, cell=26):
    # Diagonal geometric weave pattern inspired by Filipino festival textiles
    step = cell
    for y in range(int(y0), int(y1), step):
        for x in range(int(x0), int(x1), step):
            col = c1 if ((x // step + y // step) % 2 == 0) else c2
            cx, cy = x + step / 2, y + step / 2
            pts = [
                (s(cx), s(y + 2)),
                (s(x + step - 2), s(cy)),
                (s(cx), s(y + step - 2)),
                (s(x + 2), s(cy)),
            ]
            d.polygon(pts, fill=col)


def build_pbb_template(cfg, shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, cfg["top"], cfg["bot"])
    draw_halftone(img, (*cfg["dot"], 48), spacing=22, radius=4.2)

    d = ImageDraw.Draw(img)
    # Bold woven side/top/bottom trim bands
    draw_weave_band(d, 0, 0, w, 28, (*cfg["accent1"], 235), (*cfg["accent2"], 235), cell=24)
    draw_weave_band(d, 0, h - 28, w, h, (*cfg["accent2"], 235), (*cfg["accent1"], 235), cell=24)

    # Corner angled pop ribbons
    d.polygon([(0, s(28)), (s(165), s(28)), (0, s(150))], fill=(*cfg["accent1"], 210))
    d.polygon([(s(w), s(h - 28)), (s(w - 190), s(h - 28)), (s(w), s(h - 175))], fill=(*cfg["accent2"], 210))

    # Top title banner
    title_y = 84 if shot_count == 1 else (92 if shot_count == 2 else 112)
    draw_outlined_text(
        d,
        cfg["header"],
        w / 2,
        title_y,
        36 if shot_count <= 2 else 42,
        (255, 255, 255, 255),
        cfg["stroke"],
        sw=6,
        font_list=FONT_BLACK,
    )
    # Pill tag underneath header
    tag_y = title_y + 38
    d.rounded_rectangle([s(w / 2 - 122), s(tag_y - 14), s(w / 2 + 122), s(tag_y + 14)], radius=s(14), fill=(255, 255, 255, 245))
    d.text((s(w / 2), s(tag_y)), cfg["subtag"], font=load_font(FONT_BOLD, 13), fill=cfg["stroke"], anchor="mm")

    # Starburst accents
    draw_star(d, 78, title_y + 8, 18, 7, 8, (*cfg["star"], 255))
    draw_star(d, w - 78, title_y + 8, 18, 7, 8, (*cfg["star"], 255))

    # Pop sticker frames
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        # Offset hard shadow
        d.rounded_rectangle([s(x - 4), s(y - 2), s(x + sw + 13), s(y + sh + 13)], radius=s(r + 6), fill=(*cfg["stroke"][:3], 220))
        d.rounded_rectangle([s(x - 9), s(y - 9), s(x + sw + 9), s(y + sh + 9)], radius=s(r + 6), fill=(255, 255, 255, 255), outline=(*cfg["accent1"], 255), width=s(3))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(18, 22, 34, 255))

    # Footer badge
    fy = h - 108 if shot_count <= 2 else h - 128
    d.rounded_rectangle([s(w / 2 - 178), s(fy - 26), s(w / 2 + 178), s(fy + 26)], radius=s(12), fill=(255, 255, 255, 250), outline=(*cfg["accent1"], 255), width=s(3))
    d.text((s(w / 2), s(fy)), cfg["footer"], font=load_font(FONT_BLACK, 20), fill=cfg["stroke"], anchor="mm")
    d.text((s(w / 2), s(h - 48)), "AMOREFRAME  •  HOUSEMATE EDITION", font=load_font(FONT_BOLD, 12), fill=(255, 255, 255, 235), anchor="mm")
    return w, h, slots, img


def build_newyear_template(cfg, shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, cfg["top"], cfg["bot"])
    d = ImageDraw.Draw(img)

    # Celebratory firework bursts around corners and edges
    draw_firework(d, 84, 96, 76, 16, (*cfg["fw1"], 210), (*cfg["accent"], 255))
    draw_firework(d, w - 82, 114, 84, 18, (*cfg["fw2"], 210), (255, 255, 255, 240))
    if shot_count >= 3:
        draw_firework(d, 48, h * 0.52, 62, 14, (*cfg["fw2"], 165), (*cfg["accent"], 220))
        draw_firework(d, w - 46, h * 0.64, 66, 14, (*cfg["fw1"], 165), (255, 255, 255, 210))
    draw_firework(d, 96, h - 102, 72, 16, (*cfg["fw1"], 200), (*cfg["accent"], 255))
    draw_firework(d, w - 96, h - 96, 74, 16, (*cfg["fw2"], 200), (255, 255, 255, 235))

    # Twinkling confetti stars
    for i in range(24 if shot_count >= 3 else 14):
        sx = (i * 151 + 37) % (w - 40) + 20
        sy = (i * 193 + 23) % (h - 40) + 20
        col = (*cfg["accent"], 200) if i % 2 == 0 else (255, 255, 255, 195)
        draw_star(d, sx, sy, 6 + (i % 5), 2.5, 4, col)

    # Thin double border
    d.rectangle([s(16), s(16), s(w - 16), s(h - 16)], outline=(*cfg["accent"], 180), width=s(2))

    # Header
    hy = 72 if shot_count == 1 else (78 if shot_count == 2 else 94)
    d.text((s(w / 2), s(hy - 18)), "HAPPY NEW YEAR", font=load_font(FONT_SERIF_BOLD, 16 if shot_count <= 2 else 20), fill=(*cfg["accent"], 255), anchor="mm")
    draw_outlined_text(
        d,
        "2027",
        w / 2,
        hy + 26,
        52 if shot_count <= 2 else 62,
        (255, 255, 255, 255),
        (*cfg["accent"], 255),
        sw=3,
        font_list=FONT_SERIF_BOLD,
    )

    # Frames with metallic celebration trim
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 8), s(y - 8), s(x + sw + 8), s(y + sh + 8)], radius=s(r + 6), fill=(*cfg["accent"], 255))
        d.rounded_rectangle([s(x - 4), s(y - 4), s(x + sw + 4), s(y + sh + 4)], radius=s(r + 4), fill=(18, 12, 16, 255))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(16, 14, 22, 255))

    # Footer toast line
    fy = h - 104 if shot_count <= 2 else h - 122
    draw_star(d, w / 2, fy - 34, 11, 4, 4, (*cfg["accent"], 255))
    d.line([(s(110), s(fy - 34)), (s(w / 2 - 26), s(fy - 34))], fill=(*cfg["accent"], 170), width=s(1.6))
    d.line([(s(w / 2 + 26), s(fy - 34)), (s(w - 110), s(fy - 34))], fill=(*cfg["accent"], 170), width=s(1.6))

    d.text((s(w / 2), s(fy)), cfg["footer"], font=load_font(FONT_SERIF_ITALIC, 24 if shot_count <= 2 else 28), fill=(255, 248, 236, 255), anchor="mm")
    d.text((s(w / 2), s(h - 46)), "AMOREFRAME  •  NEW YEAR 2027", font=load_font(FONT_BOLD, 12), fill=(*cfg["accent"], 230), anchor="mm")
    return w, h, slots, img


PBB_STYLES = [
    {
        "designId": "pbb-collab-blue",
        "name": "Housemate Blue",
        "subtitle": "Royal blue & woven fiesta badge",
        "top": (28, 76, 168),
        "bot": (14, 42, 108),
        "accent1": (244, 198, 42),
        "accent2": (212, 42, 58),
        "dot": (255, 228, 120),
        "star": (255, 212, 62),
        "stroke": (18, 42, 112, 255),
        "header": "HOUSEMATE",
        "subtag": "COLLAB 2027 EDITION",
        "footer": "BIG NIGHT MEMORIES",
        "popular": True,
    },
    {
        "designId": "pbb-sun-yellow",
        "name": "Golden House",
        "subtitle": "Sun yellow, blue weave & burst",
        "top": (248, 202, 54),
        "bot": (228, 148, 24),
        "accent1": (24, 72, 164),
        "accent2": (214, 38, 52),
        "dot": (255, 250, 210),
        "star": (214, 38, 52),
        "stroke": (20, 56, 134, 255),
        "header": "BIG WINNER",
        "subtag": "FAN FAVORITE STRIP",
        "footer": "SHINE TOGETHER",
        "popular": True,
    },
    {
        "designId": "pbb-crimson-red",
        "name": "Big Night Red",
        "subtitle": "Crimson stage & gold stars",
        "top": (196, 28, 48),
        "bot": (112, 14, 28),
        "accent1": (248, 204, 62),
        "accent2": (30, 82, 178),
        "dot": (255, 210, 180),
        "star": (255, 218, 82),
        "stroke": (92, 12, 24, 255),
        "header": "BIG NIGHT",
        "subtag": "LIVE STUDIO EDITION",
        "footer": "UNFORGETTABLE CAST",
        "popular": True,
    },
]

NEWYEAR_STYLES = [
    {
        "designId": "ny-champagne-gold",
        "name": "Champagne 2027",
        "subtitle": "Obsidian & champagne gold",
        "top": (24, 18, 14),
        "bot": (8, 6, 6),
        "accent": (236, 198, 118),
        "fw1": (246, 208, 112),
        "fw2": (255, 242, 206),
        "footer": "Cheers to 2027",
        "popular": True,
    },
    {
        "designId": "ny-fireworks-sky",
        "name": "Midnight Fireworks",
        "subtitle": "Twilight sky & rose bursts",
        "top": (20, 26, 64),
        "bot": (10, 8, 26),
        "accent": (255, 194, 122),
        "fw1": (255, 112, 152),
        "fw2": (132, 224, 255),
        "footer": "Brighter days ahead",
        "popular": True,
    },
    {
        "designId": "ny-rose-sparkle",
        "name": "Rosé Toast 2027",
        "subtitle": "Crimson noir & sparkling rose",
        "top": (82, 16, 32),
        "bot": (18, 5, 10),
        "accent": (244, 174, 188),
        "fw1": (255, 118, 148),
        "fw2": (252, 218, 156),
        "footer": "New Year, Same Love",
        "popular": True,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {x["designId"] for x in PBB_STYLES} | {x["designId"] for x in NEWYEAR_STYLES}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    for style in PBB_STYLES:
        for shot_count in (1, 2, 3, 4):
            w, h, slots, canvas = build_pbb_template(style, shot_count)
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

    for style in NEWYEAR_STYLES:
        for shot_count in (1, 2, 3, 4):
            w, h, slots, canvas = build_newyear_template(style, shot_count)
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
