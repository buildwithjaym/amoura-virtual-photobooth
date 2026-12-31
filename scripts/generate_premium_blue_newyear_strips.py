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


FONT_SERIF_BOLD = ["georgiab.ttf", "ANTQUAB.TTF", "BKANT.TTF"]
FONT_SERIF_ITALIC = ["georgiai.ttf", "ANTQUAI.TTF"]
FONT_BLACK = ["ariblk.ttf", "impact.ttf", "arialbd.ttf"]
FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf"]
FONT_MONO = ["consolab.ttf", "consola.ttf", "lucon.ttf"]


def s(v):
    return int(round(v * SCALE))


def get_dims_and_slots(shot_count: int):
    if shot_count == 1:
        return 600, 840, [{"x": 58, "y": 148, "width": 484, "height": 476, "radius": 8}]
    if shot_count == 2:
        return 600, 1260, [
            {"x": 58, "y": 168, "width": 484, "height": 416, "radius": 6},
            {"x": 58, "y": 624, "width": 484, "height": 416, "radius": 6},
        ]
    if shot_count == 3:
        return 600, 1800, [
            {"x": 58, "y": 212 + i * 448, "width": 484, "height": 404, "radius": 6}
            for i in range(3)
        ]
    return 600, 1800, [
        {"x": 58, "y": 176 + i * 358, "width": 484, "height": 326, "radius": 6}
        for i in range(4)
    ]


def v_grad(w, h, top_rgb, bot_rgb, mid_rgb=None):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        if mid_rgb is not None:
            if t < 0.5:
                u = t * 2
                r = int(top_rgb[0] + (mid_rgb[0] - top_rgb[0]) * u)
                g = int(top_rgb[1] + (mid_rgb[1] - top_rgb[1]) * u)
                b = int(top_rgb[2] + (mid_rgb[2] - top_rgb[2]) * u)
            else:
                u = (t - 0.5) * 2
                r = int(mid_rgb[0] + (bot_rgb[0] - mid_rgb[0]) * u)
                g = int(mid_rgb[1] + (bot_rgb[1] - mid_rgb[1]) * u)
                b = int(mid_rgb[2] + (bot_rgb[2] - mid_rgb[2]) * u)
        else:
            r = int(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t)
            g = int(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t)
            b = int(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t)
        d.line([(0, y), (w, y)], fill=(r, g, b))
    return img.convert("RGBA")


def draw_barcode(d, x, y, w, h, color, seed=7):
    rng = random.Random(seed)
    cx = x
    while cx < x + w - 4:
        bw = rng.choice([2, 3, 5, 6])
        gap = rng.choice([2, 3, 4])
        if cx + bw > x + w:
            break
        d.rectangle([s(cx), s(y), s(cx + bw), s(y + h)], fill=color)
        cx += bw + gap


def draw_star(d, cx, cy, r_outer, r_inner, points, fill):
    pts = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((s(cx + r * math.cos(ang)), s(cy + r * math.sin(ang))))
    d.polygon(pts, fill=fill)


def draw_torii(d, cx, y_top, scale, color):
    k = scale
    # Top curved lintel (kasagi)
    d.polygon(
        [
            (s(cx - 122 * k), s(y_top - 6 * k)),
            (s(cx), s(y_top + 6 * k)),
            (s(cx + 122 * k), s(y_top - 6 * k)),
            (s(cx + 112 * k), s(y_top + 18 * k)),
            (s(cx), s(y_top + 24 * k)),
            (s(cx - 112 * k), s(y_top + 18 * k)),
        ],
        fill=color,
    )
    # Second crossbar (nuki)
    d.rectangle([s(cx - 98 * k), s(y_top + 38 * k), s(cx + 98 * k), s(y_top + 52 * k)], fill=color)
    # Center plaque
    d.rectangle([s(cx - 10 * k), s(y_top + 20 * k), s(cx + 10 * k), s(y_top + 48 * k)], fill=color)
    # Pillars
    d.rectangle([s(cx - 68 * k), s(y_top + 20 * k), s(cx - 50 * k), s(y_top + 150 * k)], fill=color)
    d.rectangle([s(cx + 50 * k), s(y_top + 20 * k), s(cx + 68 * k), s(y_top + 150 * k)], fill=color)


def draw_city_skyline(d, w, y_base, color, seed=3):
    rng = random.Random(seed)
    x = 0
    while x < w:
        bw = rng.randint(18, 46)
        bh = rng.randint(24, 108)
        d.rectangle([s(x), s(y_base - bh), s(x + bw - 2), s(y_base)], fill=color)
        # tiny lit blue-white windows
        for wy in range(int(y_base - bh + 8), int(y_base - 8), 10):
            for wx in range(int(x + 4), int(x + bw - 7), 8):
                if rng.random() < 0.28:
                    d.rectangle([s(wx), s(wy), s(wx + 3), s(wy + 4)], fill=(212, 240, 255, 190))
        x += bw


def draw_snowflake(d, cx, cy, r, color, lw=2.2):
    for i in range(6):
        ang = i * math.pi / 3
        ex, ey = cx + math.cos(ang) * r, cy + math.sin(ang) * r
        d.line([(s(cx), s(cy)), (s(ex), s(ey))], fill=color, width=s(lw))
        for frac in (0.48, 0.76):
            bx, by = cx + math.cos(ang) * r * frac, cy + math.sin(ang) * r * frac
            for side in (-1, 1):
                a2 = ang + side * 0.65
                blen = r * (0.30 if frac < 0.6 else 0.18)
                d.line([(s(bx), s(by)), (s(bx + math.cos(a2) * blen), s(by + math.sin(a2) * blen))], fill=color, width=s(lw * 0.72))


def draw_hud_brackets(d, slot, color, arm=22, lw=3.2):
    x, y, sw, sh = slot["x"], slot["y"], slot["width"], slot["height"]
    pad = 8
    corners = [
        (x - pad, y - pad, 1, 1),
        (x + sw + pad, y - pad, -1, 1),
        (x - pad, y + sh + pad, 1, -1),
        (x + sw + pad, y + sh + pad, -1, -1),
    ]
    for cx, cy, sx, sy in corners:
        d.line([(s(cx), s(cy)), (s(cx + sx * arm), s(cy))], fill=color, width=s(lw))
        d.line([(s(cx), s(cy)), (s(cx), s(cy + sy * arm))], fill=color, width=s(lw))


def draw_clean_slots(img, slots, border_col, inner_bg=(10, 18, 32, 255), bw=7):
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        sd.rounded_rectangle([s(x - bw + 3), s(y - bw + 7), s(x + sw + bw + 3), s(y + sh + bw + 7)], radius=s(r + 3), fill=(0, 8, 22, 85))
    img.alpha_composite(shadow)
    d = ImageDraw.Draw(img)
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - bw), s(y - bw), s(x + sw + bw), s(y + sh + bw)], radius=s(r + 2), fill=border_col)
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=inner_bg)


def draw_glow_circle(img, cx, cy, r, color_rgba, blur=24):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=color_rgba)
    layer = layer.filter(ImageFilter.GaussianBlur(radius=s(blur)))
    img.alpha_composite(layer)


# 1. Anime Torii Shrine 2027 (Hatsumode blue/white twilight)
def build_anime_shrine(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (10, 26, 62), (222, 240, 255), mid_rgb=(38, 86, 152))
    draw_glow_circle(img, w * 0.5, 118 if shot_count <= 2 else 142, 118, (186, 228, 255, 110), blur=26)

    d = ImageDraw.Draw(img)
    # Full glowing moon behind Torii gate
    my = 96 if shot_count <= 2 else 118
    d.ellipse([s(w / 2 - 58), s(my - 58), s(w / 2 + 58), s(my + 58)], fill=(238, 248, 255, 240))
    draw_torii(d, w / 2, my - 32, 0.88 if shot_count <= 2 else 1.05, (14, 34, 72, 255))

    # Drifting snow & ice petals
    rng = random.Random(101)
    for _ in range(52 if shot_count >= 3 else 28):
        px, py = rng.randint(12, w - 12), rng.randint(12, h - 12)
        pr = rng.uniform(1.8, 4.6)
        d.ellipse([s(px - pr), s(py - pr), s(px + pr), s(py + pr)], fill=(255, 255, 255, rng.randint(120, 235)))

    # Crisp icy white framing
    draw_clean_slots(img, slots, (242, 250, 255, 255), (12, 22, 46, 255), bw=8)
    d = ImageDraw.Draw(img)

    # Bottom wooden shrine plaque (ema) & snow mountains
    d.polygon([(0, s(h)), (0, s(h - 96)), (s(160), s(h - 140)), (s(340), s(h - 98)), (s(500), s(h - 150)), (s(w), s(h - 104)), (s(w), s(h))], fill=(18, 46, 94, 240))
    fy = h - 88 if shot_count <= 2 else h - 108
    d.text((s(w / 2), s(fy - 22)), "SHIN NEN  •  FIRST DAWN", font=load_font(FONT_BOLD, 12), fill=(182, 224, 255, 245), anchor="mm")
    d.text((s(w / 2), s(fy + 14)), "HAPPY NEW YEAR 2027", font=load_font(FONT_SERIF_BOLD, 26 if shot_count <= 2 else 30), fill=(255, 255, 255, 255), anchor="mm")
    d.text((s(w / 2), s(h - 32)), "AMOREFRAME  •  WINTER SHRINE", font=load_font(FONT_MONO, 10), fill=(188, 222, 255, 215), anchor="mm")
    return w, h, slots, img


# 2. Doomsday Eclipse 2027 (Zero Hour cinema poster)
def build_doomsday_eclipse(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (4, 8, 20), (8, 22, 48), mid_rgb=(2, 6, 14))
    # Blazing icy blue-white corona halo
    ey = 84 if shot_count <= 2 else 104
    draw_glow_circle(img, w / 2, ey, 92, (108, 206, 255, 190), blur=28)
    draw_glow_circle(img, w / 2, ey, 58, (255, 255, 255, 230), blur=12)

    d = ImageDraw.Draw(img)
    # Fine technical grid overlay
    for gx in range(0, w, 40):
        d.line([(s(gx), 0), (s(gx), s(h))], fill=(120, 200, 255, 18), width=s(1))
    for gy in range(0, h, 40):
        d.line([(0, s(gy)), (s(w), s(gy))], fill=(120, 200, 255, 18), width=s(1))

    # Total eclipse black disc + razor corona ring
    r_ec = 44 if shot_count <= 2 else 52
    d.ellipse([s(w / 2 - r_ec), s(ey - r_ec), s(w / 2 + r_ec), s(ey + r_ec)], fill=(2, 4, 10, 255), outline=(228, 246, 255, 255), width=s(3))

    # Caution hazard stripe band along top & bottom edges
    for y_band in (0, h - 18):
        d.rectangle([0, s(y_band), s(w), s(y_band + 18)], fill=(12, 26, 48, 255))
        for bx in range(-20, w + 40, 32):
            d.polygon([(s(bx), s(y_band + 18)), (s(bx + 14), s(y_band + 18)), (s(bx + 26), s(y_band)), (s(bx + 12), s(y_band))], fill=(134, 218, 255, 225))

    d.text((s(32), s(40)), "T-00:00:01", font=load_font(FONT_MONO, 13), fill=(176, 228, 255, 240), anchor="lm")
    d.text((s(w - 32), s(40)), "ZERO HOUR", font=load_font(FONT_MONO, 13), fill=(255, 255, 255, 220), anchor="rm")

    draw_clean_slots(img, slots, (212, 238, 255, 255), (4, 8, 18, 255), bw=5)
    d = ImageDraw.Draw(img)
    for slot in slots:
        draw_hud_brackets(d, slot, (92, 204, 255, 235), arm=20, lw=2.8)

    fy = h - 110 if shot_count <= 2 else h - 128
    d.text((s(w / 2), s(fy - 18)), "END OF 2026  //  NEW ERA", font=load_font(FONT_MONO, 12), fill=(132, 216, 255, 235), anchor="mm")
    d.text((s(w / 2), s(fy + 16)), "2027", font=load_font(FONT_BLACK, 52 if shot_count <= 2 else 62), fill=(255, 255, 255, 255), anchor="mm")
    draw_barcode(d, 58, h - 54, 150, 22, (206, 234, 255, 210), seed=21)
    d.text((s(w - 58), s(h - 42)), "AMOREFRAME • AF-27", font=load_font(FONT_MONO, 11), fill=(172, 218, 255, 220), anchor="rm")
    return w, h, slots, img


# 3. Cyber Tokyo Anime 2027 (neon electric blue HUD)
def build_anime_cyber(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (8, 18, 48), (6, 42, 92), mid_rgb=(12, 32, 74))
    draw_glow_circle(img, w * 0.16, 120, 110, (42, 168, 255, 95), blur=26)
    draw_glow_circle(img, w * 0.86, h - 140, 130, (124, 228, 255, 95), blur=30)

    d = ImageDraw.Draw(img)
    # Perspective synth horizon lines in bottom zone
    for i in range(-6, 7):
        d.line([(s(w / 2 + i * 28), s(h - 170)), (s(w / 2 + i * 96), s(h))], fill=(88, 206, 255, 70), width=s(1.6))
    for gy in (h - 150, h - 122, h - 88, h - 46):
        d.line([(0, s(gy)), (s(w), s(gy))], fill=(88, 206, 255, 65), width=s(1.5))

    # Diagonal speed lines top corners
    for i in range(6):
        d.line([(s(i * 18), 0), (s(i * 18 + 70), s(140))], fill=(148, 228, 255, 65), width=s(2))
        d.line([(s(w - i * 18), 0), (s(w - i * 18 - 70), s(140))], fill=(148, 228, 255, 65), width=s(2))

    # Top cyber bar
    hy = 66 if shot_count <= 2 else 82
    d.rounded_rectangle([s(48), s(hy - 22), s(w - 48), s(hy + 22)], radius=s(6), fill=(10, 32, 68, 220), outline=(96, 214, 255, 240), width=s(2))
    d.text((s(68), s(hy)), "SYS // 2027.01.01", font=load_font(FONT_MONO, 14), fill=(138, 228, 255, 255), anchor="lm")
    d.text((s(w - 68), s(hy)), "SYNC 100%", font=load_font(FONT_MONO, 14), fill=(255, 255, 255, 255), anchor="rm")

    d.text((s(w / 2), s(hy + 50)), "NEO TOKYO COUNTDOWN", font=load_font(FONT_BOLD, 16 if shot_count <= 2 else 20), fill=(238, 250, 255, 255), anchor="mm")

    draw_clean_slots(img, slots, (96, 216, 255, 255), (6, 14, 34, 255), bw=5)
    d = ImageDraw.Draw(img)
    for idx, slot in enumerate(slots):
        draw_hud_brackets(d, slot, (255, 255, 255, 240), arm=18, lw=2.6)
        d.text((s(slot["x"] + 10), s(slot["y"] - 14)), f"CAM-0{idx + 1}", font=load_font(FONT_MONO, 10), fill=(138, 226, 255, 220), anchor="lm")

    # Equalizer bars at footer
    eq_y = h - 102 if shot_count <= 2 else h - 122
    heights = [14, 28, 18, 36, 22, 42, 30, 18, 34, 24, 16]
    ex0 = w / 2 - (len(heights) * 14) / 2
    for i, eh in enumerate(heights):
        d.rectangle([s(ex0 + i * 14), s(eq_y - eh), s(ex0 + i * 14 + 8), s(eq_y)], fill=(122, 224, 255, 220))

    d.text((s(w / 2), s(h - 68)), "HAPPY NEW YEAR 2027", font=load_font(FONT_BLACK, 24 if shot_count <= 2 else 28), fill=(255, 255, 255, 255), anchor="mm")
    d.text((s(w / 2), s(h - 32)), "AMOREFRAME  •  CYBER EDITION", font=load_font(FONT_MONO, 10), fill=(138, 226, 255, 220), anchor="mm")
    return w, h, slots, img


# 4. Ice Cathedral Glass (white-blue crystal architecture)
def build_ice_cathedral(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (242, 249, 255), (168, 212, 244), mid_rgb=(218, 238, 252))
    d = ImageDraw.Draw(img)

    # Faceted crystal shards along top corners & bottom corners
    shards = [
        [(0, 0), (148, 0), (54, 138), (0, 92)],
        [(w, 0), (w - 148, 0), (w - 54, 138), (w, 92)],
        [(0, h), (164, h), (78, h - 148), (0, h - 110)],
        [(w, h), (w - 164, h), (w - 78, h - 148), (w, h - 110)],
    ]
    for sh in shards:
        d.polygon([(s(x), s(y)) for x, y in sh], fill=(108, 174, 226, 135), outline=(255, 255, 255, 235), width=s(2.5))

    # Rose-window geometric mandala behind top title
    ry = 86 if shot_count <= 2 else 104
    for rr in (62, 46, 30):
        d.ellipse([s(w / 2 - rr), s(ry - rr), s(w / 2 + rr), s(ry + rr)], outline=(62, 128, 192, 140), width=s(1.8))
    for i in range(12):
        ang = i * math.pi / 6
        d.line([(s(w / 2 + math.cos(ang) * 18), s(ry + math.sin(ang) * 18)), (s(w / 2 + math.cos(ang) * 62), s(ry + math.sin(ang) * 62))], fill=(62, 128, 192, 120), width=s(1.4))

    d.text((s(w / 2), s(ry - 10)), "WINTER SOLSTICE", font=load_font(FONT_SERIF_BOLD, 14), fill=(24, 68, 122, 255), anchor="mm")
    d.text((s(w / 2), s(ry + 18)), "2027", font=load_font(FONT_SERIF_BOLD, 42), fill=(18, 52, 102, 255), anchor="mm")

    draw_snowflake(d, 74, 88, 22, (255, 255, 255, 240))
    draw_snowflake(d, w - 74, 88, 22, (255, 255, 255, 240))

    draw_clean_slots(img, slots, (255, 255, 255, 255), (18, 38, 66, 255), bw=9)
    d = ImageDraw.Draw(img)
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 11), s(y - 11), s(x + sw + 11), s(y + sh + 11)], radius=s(r + 3), outline=(72, 142, 206, 210), width=s(1.8))

    fy = h - 98 if shot_count <= 2 else h - 118
    d.text((s(w / 2), s(fy)), "Happy New Year", font=load_font(FONT_SERIF_ITALIC, 30 if shot_count <= 2 else 36), fill=(18, 52, 102, 255), anchor="mm")
    d.text((s(w / 2), s(h - 46)), "CRYSTAL EDITION  •  AMOREFRAME", font=load_font(FONT_BOLD, 11), fill=(46, 104, 162, 220), anchor="mm")
    return w, h, slots, img


# 5. Celestial Comet 2027 (Your Name anime sky)
def build_anime_comet(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (8, 22, 68), (192, 232, 255), mid_rgb=(36, 98, 178))
    draw_glow_circle(img, w * 0.72, 92, 90, (255, 255, 255, 160), blur=26)

    # Sweeping twin diagonal comet tail
    tail = Image.new("RGBA", img.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(tail)
    td.polygon([(s(46), s(168)), (s(w - 64), s(44)), (s(w - 42), s(74)), (s(58), s(182))], fill=(214, 242, 255, 175))
    td.polygon([(s(22), s(126)), (s(w - 118), s(28)), (s(w - 104), s(46)), (s(30), s(134))], fill=(142, 212, 255, 150))
    tail = tail.filter(ImageFilter.GaussianBlur(radius=s(5)))
    img.alpha_composite(tail)

    d = ImageDraw.Draw(img)
    # Constellation star map lines
    pts = [(72, 68), (146, 44), (218, 92), (312, 60), (416, 102), (514, 62)]
    d.line([(s(x), s(y)) for x, y in pts], fill=(224, 244, 255, 120), width=s(1.5))
    for px, py in pts:
        draw_star(d, px, py, 7, 2.5, 4, (255, 255, 255, 245))
    draw_star(d, w - 64, 58, 16, 4.5, 4, (255, 255, 255, 255))

    hy = 122 if shot_count <= 2 else 142
    d.text((s(w / 2), s(hy - 22)), "MAKE A WISH FOR", font=load_font(FONT_BOLD, 12), fill=(218, 242, 255, 240), anchor="mm")
    d.text((s(w / 2), s(hy + 14)), "2027", font=load_font(FONT_SERIF_BOLD, 48 if shot_count <= 2 else 58), fill=(255, 255, 255, 255), anchor="mm")

    draw_clean_slots(img, slots, (242, 250, 255, 255), (10, 24, 58, 255), bw=8)
    d = ImageDraw.Draw(img)

    # Bottom twilight skyline silhouette
    draw_city_skyline(d, w, h, (10, 28, 66, 255), seed=55)
    fy = h - 118 if shot_count <= 2 else h - 134
    d.text((s(w / 2), s(fy)), "Happy New Year 2027", font=load_font(FONT_SERIF_ITALIC, 26 if shot_count <= 2 else 30), fill=(12, 34, 78, 255), anchor="mm")
    d.text((s(w / 2), s(h - 22)), "AMOREFRAME  •  STARLIGHT SKY", font=load_font(FONT_MONO, 10), fill=(212, 238, 255, 230), anchor="mm")
    return w, h, slots, img


# 6. Glacier Editorial Magazine (crisp white & cobalt blue fashion strip)
def build_glacier_mag(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (250, 253, 255), (232, 243, 252))
    d = ImageDraw.Draw(img)

    # Bold cobalt editorial side accent bar
    d.rectangle([0, 0, s(18), s(h)], fill=(18, 68, 168, 255))
    d.rectangle([s(w - 18), 0, s(w), s(h)], fill=(18, 68, 168, 255))

    # Top magazine masthead
    d.line([(s(40), s(30)), (s(w - 40), s(30))], fill=(18, 68, 168, 255), width=s(2.5))
    d.text((s(44), s(46)), "VOL. 2027", font=load_font(FONT_MONO, 12), fill=(18, 68, 168, 255), anchor="lm")
    d.text((s(w - 44), s(46)), "JAN 01 ISSUE", font=load_font(FONT_MONO, 12), fill=(18, 68, 168, 255), anchor="rm")
    d.text((s(w / 2), s(98)), "NEW YEAR", font=load_font(FONT_BLACK, 52 if shot_count <= 2 else 62), fill=(14, 52, 134, 255), anchor="mm")
    d.line([(s(40), s(134)), (s(w - 40), s(134))], fill=(18, 68, 168, 255), width=s(1.6))

    draw_clean_slots(img, slots, (18, 68, 168, 255), (12, 24, 48, 255), bw=4)
    d = ImageDraw.Draw(img)

    fy = h - 114 if shot_count <= 2 else h - 134
    d.line([(s(40), s(fy - 40)), (s(w - 40), s(fy - 40))], fill=(18, 68, 168, 255), width=s(1.8))
    d.text((s(44), s(fy)), "HAPPY NEW YEAR 2027", font=load_font(FONT_BOLD, 21 if shot_count <= 2 else 24), fill=(14, 52, 134, 255), anchor="lm")
    d.text((s(44), s(fy + 30)), "Winter editorial print • AmoreFrame", font=load_font(FONT_SERIF_ITALIC, 14), fill=(52, 92, 152, 230), anchor="lm")
    draw_barcode(d, w - 166, fy - 14, 122, 42, (14, 52, 134, 240), seed=62)
    return w, h, slots, img


# 7. Doomsday Blueprint 2027 (cyanotype drafting paper)
def build_doomsday_blueprint(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (14, 64, 138), (8, 42, 102))
    d = ImageDraw.Draw(img)

    # Fine white blueprint millimeter grid
    for gx in range(0, w, 24):
        alpha = 55 if gx % 96 == 0 else 22
        d.line([(s(gx), 0), (s(gx), s(h))], fill=(216, 240, 255, alpha), width=s(1))
    for gy in range(0, h, 24):
        alpha = 55 if gy % 96 == 0 else 22
        d.line([(0, s(gy)), (s(w), s(gy))], fill=(216, 240, 255, alpha), width=s(1))

    # Crisp drafting frame border + center tick marks
    d.rectangle([s(20), s(20), s(w - 20), s(h - 20)], outline=(232, 246, 255, 225), width=s(2.4))
    d.rectangle([s(26), s(26), s(w - 26), s(h - 26)], outline=(232, 246, 255, 110), width=s(1))

    # Top orbital compass rose
    d.ellipse([s(w - 116), s(38), s(w - 40), s(114)], outline=(228, 244, 255, 190), width=s(1.8))
    d.line([(s(w - 78), s(32)), (s(w - 78), s(120))], fill=(228, 244, 255, 170), width=s(1.4))
    d.line([(s(w - 122), s(76)), (s(w - 34), s(76))], fill=(228, 244, 255, 170), width=s(1.4))

    d.text((s(42), s(56)), "PROJECT: 2027", font=load_font(FONT_MONO, 15), fill=(255, 255, 255, 255), anchor="lm")
    d.text((s(42), s(82)), "BLUEPRINT // NEW ERA", font=load_font(FONT_MONO, 12), fill=(186, 226, 255, 220), anchor="lm")
    d.text((s(42), s(112)), "REV 01.01.2027", font=load_font(FONT_MONO, 11), fill=(186, 226, 255, 190), anchor="lm")

    draw_clean_slots(img, slots, (240, 249, 255, 255), (10, 32, 74, 255), bw=4)
    d = ImageDraw.Draw(img)
    for slot in slots:
        draw_hud_brackets(d, slot, (255, 255, 255, 220), arm=14, lw=2.0)

    # Drafting title block at bottom
    by0, by1 = h - 116, h - 34
    d.rectangle([s(40), s(by0), s(w - 40), s(by1)], outline=(232, 246, 255, 225), width=s(2))
    d.line([(s(40), s(by0 + 42)), (s(w - 40), s(by0 + 42))], fill=(232, 246, 255, 180), width=s(1.5))
    d.line([(s(w - 190), s(by0 + 42)), (s(w - 190), s(by1))], fill=(232, 246, 255, 180), width=s(1.5))
    d.text((s(w / 2), s(by0 + 21)), "HAPPY NEW YEAR 2027", font=load_font(FONT_BOLD, 22), fill=(255, 255, 255, 255), anchor="mm")
    d.text((s(56), s(by0 + 62)), "AMOREFRAME ARCHIVE", font=load_font(FONT_MONO, 12), fill=(208, 236, 255, 230), anchor="lm")
    d.text((s(w - 56), s(by0 + 62)), "2×6 PRINT", font=load_font(FONT_MONO, 12), fill=(255, 255, 255, 240), anchor="rm")
    return w, h, slots, img


# 8. Yuki Snow Festival 2027 (white-blue Japanese winter + tiny crimson knot pop)
def build_anime_snow(shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, (244, 250, 255), (194, 226, 250))
    d = ImageDraw.Draw(img)

    # Sweeping deep-blue wave arc across top & bottom
    d.chord([s(-140), s(-140), s(w + 140), s(160)], 0, 180, fill=(24, 72, 146, 235))
    d.chord([s(-140), s(h - 148), s(w + 140), s(h + 152)], 180, 360, fill=(24, 72, 146, 235))

    # Crisp snowflakes around the snowy frame
    for sx, sy, sr in [(68, 138, 20), (w - 68, 146, 22), (38, h * 0.5, 16), (w - 38, h * 0.44, 16), (78, h - 168, 20), (w - 78, h - 172, 18)]:
        draw_snowflake(d, sx, sy, sr, (68, 136, 202, 180), lw=2.0)

    # Header inside top blue wave
    d.text((s(w / 2), s(44)), "WINTER FESTIVAL  •  2027", font=load_font(FONT_BOLD, 12), fill=(204, 234, 255, 245), anchor="mm")
    d.text((s(w / 2), s(84)), "Happy New Year", font=load_font(FONT_SERIF_ITALIC, 34 if shot_count <= 2 else 40), fill=(255, 255, 255, 255), anchor="mm")

    # Small lucky crimson knot accent (nod to AmoreFrame brand DNA)
    d.ellipse([s(w / 2 - 10), s(120), s(w / 2 + 10), s(140)], fill=(194, 31, 58, 255), outline=(255, 255, 255, 255), width=s(2.5))

    draw_clean_slots(img, slots, (255, 255, 255, 255), (14, 34, 68, 255), bw=9)
    d = ImageDraw.Draw(img)

    # Footer inside bottom blue wave
    d.ellipse([s(w / 2 - 9), s(h - 134), s(w / 2 + 9), s(h - 116)], fill=(194, 31, 58, 255), outline=(255, 255, 255, 255), width=s(2))
    d.text((s(w / 2), s(h - 78)), "2027", font=load_font(FONT_SERIF_BOLD, 44 if shot_count <= 2 else 52), fill=(255, 255, 255, 255), anchor="mm")
    d.text((s(w / 2), s(h - 32)), "AMOREFRAME  •  SNOW EDITION", font=load_font(FONT_BOLD, 11), fill=(204, 234, 255, 230), anchor="mm")
    return w, h, slots, img


STYLES = [
    {
        "designId": "ny-anime-shrine",
        "name": "Anime Shrine 2027",
        "subtitle": "Torii gate, blue moon & snow",
        "builder": build_anime_shrine,
    },
    {
        "designId": "ny-doomsday-eclipse",
        "name": "Doomsday Eclipse",
        "subtitle": "Zero Hour corona & HUD grid",
        "builder": build_doomsday_eclipse,
    },
    {
        "designId": "ny-anime-cyber",
        "name": "Neo Tokyo 2027",
        "subtitle": "Electric blue anime cyber HUD",
        "builder": build_anime_cyber,
    },
    {
        "designId": "ny-ice-cathedral",
        "name": "Ice Cathedral",
        "subtitle": "White-blue glass & rose clock",
        "builder": build_ice_cathedral,
    },
    {
        "designId": "ny-anime-comet",
        "name": "Starlight Comet",
        "subtitle": "Anime meteor sky & skyline",
        "builder": build_anime_comet,
    },
    {
        "designId": "ny-glacier-mag",
        "name": "Glacier Magazine",
        "subtitle": "White & cobalt editorial print",
        "builder": build_glacier_mag,
    },
    {
        "designId": "ny-doomsday-blueprint",
        "name": "Blueprint 2027",
        "subtitle": "Cyanotype drafting & compass",
        "builder": build_doomsday_blueprint,
    },
    {
        "designId": "ny-anime-snow",
        "name": "Yuki Snow 2027",
        "subtitle": "White-blue wave & crystal flakes",
        "builder": build_anime_snow,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {s["designId"] for s in STYLES}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    for style in STYLES:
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
