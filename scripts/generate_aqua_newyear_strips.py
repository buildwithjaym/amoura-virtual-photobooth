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


FONT_SERIF_BOLD = ["georgiab.ttf", "ANTQUAB.TTF", "BKANT.TTF"]
FONT_SERIF_ITALIC = ["georgiai.ttf", "ANTQUAI.TTF"]
FONT_ROUND = ["ARLRDBD.TTF", "comicbd.ttf", "segoeuib.ttf"]
FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf"]
FONT_SCRIPT = ["segoescb.ttf", "segoesc.ttf", "segoeprb.ttf"]


def s(v):
    return int(round(v * SCALE))


def get_dims_and_slots(shot_count: int):
    if shot_count == 1:
        return 600, 840, [{"x": 62, "y": 152, "width": 476, "height": 478, "radius": 24}]
    if shot_count == 2:
        return 600, 1260, [
            {"x": 62, "y": 168, "width": 476, "height": 420, "radius": 20},
            {"x": 62, "y": 628, "width": 476, "height": 420, "radius": 20},
        ]
    if shot_count == 3:
        return 600, 1800, [
            {"x": 62, "y": 212 + i * 452, "width": 476, "height": 408, "radius": 20}
            for i in range(3)
        ]
    return 600, 1800, [
        {"x": 62, "y": 176 + i * 362, "width": 476, "height": 330, "radius": 18}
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


def draw_starburst(d, cx, cy, ro, ri, points, fill):
    pts = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = ro if i % 2 == 0 else ri
        pts.append((s(cx + r * math.cos(ang)), s(cy + r * math.sin(ang))))
    d.polygon(pts, fill=fill)


def draw_sparkle(d, cx, cy, r, fill):
    draw_starburst(d, cx, cy, r, r * 0.25, 4, fill)


def draw_balloon(d, cx, cy, rx, ry, fill, string_color=(255, 255, 255, 210), slen=92):
    d.line(
        [(s(cx), s(cy + ry)), (s(cx - 7), s(cy + ry + slen * 0.45)), (s(cx + 5), s(cy + ry + slen))],
        fill=string_color,
        width=s(2.4),
    )
    d.polygon(
        [(s(cx - 5), s(cy + ry + 6)), (s(cx + 5), s(cy + ry + 6)), (s(cx), s(cy + ry - 2))],
        fill=fill,
    )
    d.ellipse([s(cx - rx), s(cy - ry), s(cx + rx), s(cy + ry)], fill=fill, outline=(255, 255, 255, 190), width=s(2))
    d.ellipse(
        [s(cx - rx * 0.56), s(cy - ry * 0.58), s(cx - rx * 0.16), s(cy - ry * 0.14)],
        fill=(255, 255, 255, 175),
    )


def draw_firework(d, cx, cy, radius, rays, color, tip_color):
    for i in range(rays):
        ang = (2 * math.pi * i) / rays
        r0 = radius * 0.22
        r1 = radius * (1.0 if i % 2 == 0 else 0.72)
        x0, y0 = s(cx + math.cos(ang) * r0), s(cy + math.sin(ang) * r0)
        x1, y1 = s(cx + math.cos(ang) * r1), s(cy + math.sin(ang) * r1)
        d.line([(x0, y0), (x1, y1)], fill=color, width=s(2.2 if i % 2 == 0 else 1.5))
        if i % 2 == 0:
            dr = s(3)
            d.ellipse([x1 - dr, y1 - dr, x1 + dr, y1 + dr], fill=tip_color)


def draw_disco_ball(d, cx, cy, r, line_col=(180, 224, 232, 220)):
    # String
    d.line([(s(cx), s(0)), (s(cx), s(cy - r))], fill=(255, 255, 255, 220), width=s(2.5))
    # Ball
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=(235, 248, 252, 255), outline=(255, 255, 255, 255), width=s(2))
    # Grid shimmer lines
    for frac in (-0.55, 0, 0.55):
        dy = r * frac
        span = math.sqrt(max(0, r * r - dy * dy))
        d.line([(s(cx - span), s(cy + dy)), (s(cx + span), s(cy + dy))], fill=line_col, width=s(1.6))
        d.arc([s(cx - span), s(cy - r), s(cx + span), s(cy + r)], 0, 360, fill=line_col, width=s(1.5))
    # Shimmer cross
    draw_sparkle(d, cx - r * 0.45, cy - r * 0.35, r * 0.28, (255, 255, 255, 255))
    draw_sparkle(d, cx + r * 0.5, cy + r * 0.3, r * 0.22, (190, 245, 255, 255))


def draw_clock_dial(d, cx, cy, r, color):
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], outline=color, width=s(3.5))
    d.ellipse([s(cx - r * 0.84), s(cy - r * 0.84), s(cx + r * 0.84), s(cy + r * 0.84)], outline=(*color[:3], 130), width=s(1.5))
    for i in range(12):
        ang = -math.pi / 2 + i * (math.pi / 6)
        r0 = r * 0.72 if i % 3 == 0 else r * 0.8
        d.line(
            [(s(cx + math.cos(ang) * r0), s(cy + math.sin(ang) * r0)), (s(cx + math.cos(ang) * r * 0.94), s(cy + math.sin(ang) * r * 0.94))],
            fill=color,
            width=s(2.8 if i % 3 == 0 else 1.6),
        )
    # Hands right before midnight!
    d.line([(s(cx), s(cy)), (s(cx - r * 0.14), s(cy - r * 0.52))], fill=color, width=s(3.5))
    d.line([(s(cx), s(cy)), (s(cx + r * 0.04), s(cy - r * 0.68))], fill=color, width=s(2.5))
    d.ellipse([s(cx - 4), s(cy - 4), s(cx + 4), s(cy + 4)], fill=color)


def draw_party_bunny(d, cx, cy, scale=1.0, line=(62, 128, 146, 255), hat=(78, 186, 206, 255)):
    k = scale
    halo = (255, 255, 255, 255)
    # Party cone hat
    hat_pts = [(s(cx - 18 * k), s(cy - 28 * k)), (s(cx + 18 * k), s(cy - 28 * k)), (s(cx), s(cy - 76 * k))]
    d.polygon(hat_pts, fill=hat, outline=halo, width=s(3))
    draw_sparkle(d, cx, cy - 78 * k, 11 * k, (255, 240, 175, 255))
    # Floppy ears
    for side in (-1, 1):
        eb = [s(cx + side * 56 * k - 22 * k), s(cy - 12 * k), s(cx + side * 56 * k + 22 * k), s(cy + 26 * k)]
        d.ellipse([eb[0] - s(4), eb[1] - s(4), eb[2] + s(4), eb[3] + s(4)], fill=halo)
        d.ellipse(eb, fill=halo, outline=line, width=s(3.5 * k))
    # Head
    hb = [s(cx - 46 * k), s(cy - 34 * k), s(cx + 46 * k), s(cy + 34 * k)]
    d.ellipse([hb[0] - s(5), hb[1] - s(5), hb[2] + s(5), hb[3] + s(5)], fill=halo)
    d.ellipse(hb, fill=halo, outline=line, width=s(3.5 * k))
    # Blush & face
    d.ellipse([s(cx - 34 * k), s(cy + 4 * k), s(cx - 14 * k), s(cy + 18 * k)], fill=(255, 194, 210, 215))
    d.ellipse([s(cx + 14 * k), s(cy + 4 * k), s(cx + 34 * k), s(cy + 18 * k)], fill=(255, 194, 210, 215))
    d.ellipse([s(cx - 21 * k), s(cy - 5 * k), s(cx - 13 * k), s(cy + 5 * k)], fill=(48, 86, 102, 255))
    d.ellipse([s(cx + 13 * k), s(cy - 5 * k), s(cx + 21 * k), s(cy + 5 * k)], fill=(48, 86, 102, 255))
    d.arc([s(cx - 10 * k), s(cy + 2 * k), s(cx), s(cy + 12 * k)], 0, 180, fill=line, width=s(2.5 * k))
    d.arc([s(cx), s(cy + 2 * k), s(cx + 10 * k), s(cy + 12 * k)], 0, 180, fill=line, width=s(2.5 * k))


def draw_bow(d, cx, cy, scale=1.0, fill=(142, 218, 232, 255), shade=(72, 162, 182, 255)):
    k = scale
    halo = (255, 255, 255, 255)
    for side in (-1, 1):
        tail = [(s(cx + side * 6 * k), s(cy + 4 * k)), (s(cx + side * 30 * k), s(cy + 42 * k)), (s(cx + side * 14 * k), s(cy + 34 * k)), (s(cx), s(cy + 10 * k))]
        loop = [(s(cx), s(cy)), (s(cx + side * 40 * k), s(cy - 26 * k)), (s(cx + side * 46 * k), s(cy + 4 * k)), (s(cx + side * 30 * k), s(cy + 22 * k))]
        d.polygon(tail, fill=shade, outline=halo, width=s(2.5))
        d.polygon(loop, fill=fill, outline=halo, width=s(3))
    d.rounded_rectangle([s(cx - 11 * k), s(cy - 10 * k), s(cx + 11 * k), s(cy + 10 * k)], radius=s(7 * k), fill=fill, outline=halo, width=s(3))


def draw_champagne_icon(d, cx, cy, scale=1.0, col=(255, 240, 198, 255)):
    k = scale
    for side, ang in ((-1, -18), (1, 18)):
        bx = cx + side * 16 * k
        by = cy - 10 * k
        d.polygon(
            [(s(bx - 10 * k), s(by - 20 * k)), (s(bx + 10 * k), s(by - 20 * k)), (s(bx + 6 * k), s(by + 12 * k)), (s(bx - 6 * k), s(by + 12 * k))],
            fill=col,
            outline=(255, 255, 255, 240),
            width=s(2),
        )
        d.line([(s(bx), s(by + 12 * k)), (s(bx), s(by + 36 * k))], fill=(255, 255, 255, 235), width=s(2.5))
        d.line([(s(bx - 10 * k), s(by + 36 * k)), (s(bx + 10 * k), s(by + 36 * k))], fill=(255, 255, 255, 235), width=s(2.5))
    draw_sparkle(d, cx, cy - 34 * k, 12 * k, (255, 255, 255, 255))


def draw_gingham(img, base_rgb, stripe_rgb, alpha=88, cell=38):
    w, h = img.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    c = s(cell)
    d.rectangle([0, 0, w, h], fill=(*base_rgb, 255))
    for x in range(0, w, c * 2):
        d.rectangle([x, 0, x + c, h], fill=(*stripe_rgb, alpha))
    for y in range(0, h, c * 2):
        d.rectangle([0, y, w, y + c], fill=(*stripe_rgb, alpha))
    img.alpha_composite(overlay)


def draw_polka(img, color_rgba, spacing=54, radius=6):
    w, h = img.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    sp, r = s(spacing), s(radius)
    row = 0
    for y in range(sp // 2, h, sp):
        off = sp // 2 if row % 2 else 0
        for x in range(off, w + sp, sp):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color_rgba)
        row += 1
    img.alpha_composite(overlay)


def draw_frames(img, slots, border=(255, 255, 255, 255), bw=9):
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        sd.rounded_rectangle([s(x - bw + 3), s(y - bw + 7), s(x + sw + bw + 3), s(y + sh + bw + 7)], radius=s(r + bw), fill=(18, 68, 84, 50))
    img.alpha_composite(shadow)

    d = ImageDraw.Draw(img)
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - bw), s(y - bw), s(x + sw + bw), s(y + sh + bw)], radius=s(r + bw), fill=border)
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(18, 34, 42, 255))


def draw_title(d, text, cx, cy, size, fill, stroke, sw=6, font_list=FONT_SERIF_BOLD):
    font = load_font(font_list, size)
    d.text((s(cx), s(cy)), text, font=font, fill=fill, stroke_width=s(sw), stroke_fill=stroke, anchor="mm")


def build_aqua_ny(cfg, shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, cfg["top"], cfg["bot"])

    if cfg["pattern"] == "gingham":
        draw_gingham(img, cfg["top"], cfg["pat_rgb"], alpha=85, cell=38)
    elif cfg["pattern"] == "polka":
        draw_polka(img, (255, 255, 255, 110), spacing=52, radius=6.5)

    d = ImageDraw.Draw(img)
    variant = cfg["variant"]

    # Unique graphic motif per style
    if variant == "balloons":
        draw_balloon(d, 56, 128, 28, 36, (108, 212, 232, 240))
        draw_balloon(d, 108, 168, 22, 28, (255, 255, 255, 235), slen=78)
        draw_balloon(d, w - 58, 122, 28, 36, (186, 234, 246, 240))
        draw_balloon(d, w - 106, 164, 22, 28, (255, 224, 152, 235), slen=78)
    elif variant == "disco":
        draw_disco_ball(d, 86, 98, 40)
        draw_disco_ball(d, w - 86, 126, 30)
        draw_balloon(d, w - 54, h - 130, 26, 33, (124, 218, 236, 235), slen=82)
    elif variant == "clock":
        draw_clock_dial(d, w / 2, 74 if shot_count <= 2 else 82, 48, (*cfg["accent"], 235))
        draw_firework(d, 74, 96, 62, 14, (*cfg["accent"], 200), (255, 255, 255, 240))
        draw_firework(d, w - 74, 96, 62, 14, (255, 255, 255, 200), (*cfg["accent"], 240))
    elif variant == "mascot":
        draw_balloon(d, 64, 114, 25, 32, (255, 234, 168, 235), slen=78)
        draw_balloon(d, w - 64, 114, 25, 32, (118, 214, 234, 235), slen=78)
    elif variant == "toast":
        draw_firework(d, 82, 86, 64, 14, (255, 255, 255, 210), (*cfg["accent"], 255))
        draw_firework(d, w - 82, 92, 68, 16, (*cfg["accent"], 210), (255, 255, 255, 255))
    elif variant == "bow":
        draw_bow(d, 90, 92, 0.92, fill=(142, 224, 240, 255), shade=(52, 148, 172, 255))
        draw_bow(d, w - 90, 92, 0.92, fill=(142, 224, 240, 255), shade=(52, 148, 172, 255))
    elif variant == "confetti":
        for i in range(36):
            cx = (i * 119 + 29) % (w - 40) + 20
            cy = (i * 173 + 17) % (h - 40) + 20
            col = [(255, 255, 255, 210), (108, 216, 236, 220), (255, 222, 138, 215)][i % 3]
            d.rounded_rectangle([s(cx - 5), s(cy - 3), s(cx + 5), s(cy + 3)], radius=s(2), fill=col)
        draw_balloon(d, 64, h - 140, 24, 31, (108, 216, 236, 235), slen=76)
        draw_balloon(d, w - 64, h - 140, 24, 31, (255, 255, 255, 235), slen=76)
    elif variant == "together":
        # Inspired by "Our 2027 Begins Together" in sleek Aqua Flask blue
        draw_firework(d, 74, 96, 66, 14, (*cfg["accent"], 215), (255, 255, 255, 255))
        draw_firework(d, w - 74, 96, 66, 14, (*cfg["accent"], 215), (255, 255, 255, 255))

    # Header text
    hy = 86 if shot_count == 1 else (94 if shot_count == 2 else 112)
    if variant == "clock":
        hy += 56
    d.text((s(w / 2), s(hy - 26)), cfg["eyebrow"], font=load_font(FONT_BOLD, 14 if shot_count <= 2 else 16), fill=(*cfg["text_sub"], 255), anchor="mm")
    draw_title(
        d,
        cfg["headline"],
        w / 2,
        hy + 14,
        48 if shot_count <= 2 else 56,
        cfg["text_main"],
        cfg["stroke"],
        sw=5,
        font_list=FONT_ROUND if variant in ("balloons", "mascot", "confetti") else FONT_SERIF_BOLD,
    )

    draw_frames(img, slots, border=(255, 255, 255, 255), bw=9)

    d = ImageDraw.Draw(img)
    # Extra frame-edge cute touches
    draw_sparkle(d, 56, slots[0]["y"] + 46, 16, (255, 255, 255, 245))
    draw_sparkle(d, w - 56, slots[-1]["y"] + slots[-1]["height"] - 46, 16, (*cfg["accent"], 255))
    if variant == "bow":
        draw_bow(d, 76, slots[0]["y"] + 6, 0.56, fill=(142, 224, 240, 255), shade=(52, 148, 172, 255))

    # Footer
    fy = h - 102 if shot_count <= 2 else h - 118
    if variant == "mascot":
        draw_party_bunny(d, 152, fy - 12, scale=0.82, line=(48, 122, 140, 255), hat=(72, 184, 206, 255))
        d.text((s(392), s(fy - 10)), cfg["footer"], font=load_font(FONT_SCRIPT, 26), fill=cfg["text_sub"], anchor="mm")
    elif variant == "toast":
        draw_champagne_icon(d, w / 2, fy - 16, scale=0.72)
        d.text((s(w / 2), s(fy + 30)), cfg["footer"], font=load_font(FONT_SERIF_ITALIC, 20), fill=cfg["text_sub"], anchor="mm")
    else:
        d.rounded_rectangle([s(w / 2 - 170), s(fy - 24), s(w / 2 + 170), s(fy + 24)], radius=s(24), fill=(255, 255, 255, 238), outline=(*cfg["accent"], 255), width=s(2.5))
        d.text((s(w / 2), s(fy)), cfg["footer"], font=load_font(FONT_BOLD, 17), fill=cfg["badge_text"], anchor="mm")

    d.text((s(w / 2), s(h - 42)), "AMOREFRAME  •  AQUA 2027", font=load_font(FONT_BOLD, 11), fill=(*cfg["text_sub"], 215), anchor="mm")
    return w, h, slots, img


AQUA_NEWYEAR_STYLES = [
    {
        "designId": "ny-aqua-balloons",
        "name": "Aqua Balloons 2027",
        "subtitle": "Floating aqua & silver balloons",
        "top": (208, 242, 248),
        "bot": (106, 198, 218),
        "pattern": "polka",
        "pat_rgb": (106, 198, 218),
        "accent": (72, 172, 196),
        "text_main": (255, 255, 255, 255),
        "text_sub": (26, 92, 112),
        "stroke": (34, 126, 152, 255),
        "badge_text": (28, 108, 130, 255),
        "eyebrow": "HAPPY NEW YEAR",
        "headline": "2027",
        "footer": "Up, up & glowing",
        "variant": "balloons",
    },
    {
        "designId": "ny-aqua-disco",
        "name": "Aqua Disco 2027",
        "subtitle": "Mirror disco balls & ice shimmer",
        "top": (22, 92, 112),
        "bot": (10, 42, 56),
        "pattern": "none",
        "pat_rgb": (22, 92, 112),
        "accent": (124, 224, 242),
        "text_main": (255, 255, 255, 255),
        "text_sub": (196, 244, 252),
        "stroke": (18, 92, 114, 255),
        "badge_text": (18, 86, 106, 255),
        "eyebrow": "DANCE INTO",
        "headline": "2027",
        "footer": "Midnight Disco Club",
        "variant": "disco",
    },
    {
        "designId": "ny-aqua-clock",
        "name": "Aqua Countdown",
        "subtitle": "Teal clock dial & fireworks",
        "top": (18, 68, 86),
        "bot": (8, 30, 42),
        "pattern": "none",
        "pat_rgb": (18, 68, 86),
        "accent": (132, 226, 240),
        "text_main": (255, 255, 255, 255),
        "text_sub": (198, 242, 248),
        "stroke": (16, 74, 92, 255),
        "badge_text": (16, 74, 92, 255),
        "eyebrow": "MIDNIGHT",
        "headline": "2027",
        "footer": "Right on the dot",
        "variant": "clock",
    },
    {
        "designId": "ny-aqua-bunny",
        "name": "Aqua Party Bunny",
        "subtitle": "Cute bunny mascot & balloons",
        "top": (228, 248, 252),
        "bot": (152, 222, 236),
        "pattern": "gingham",
        "pat_rgb": (152, 222, 236),
        "accent": (72, 178, 202),
        "text_main": (255, 255, 255, 255),
        "text_sub": (28, 102, 122),
        "stroke": (48, 148, 172, 255),
        "badge_text": (28, 102, 122, 255),
        "eyebrow": "CHEERS TO",
        "headline": "2027",
        "footer": "sweet new year!",
        "variant": "mascot",
    },
    {
        "designId": "ny-aqua-toast",
        "name": "Aqua Champagne",
        "subtitle": "Teal velvet & clinking flutes",
        "top": (24, 114, 134),
        "bot": (12, 58, 72),
        "pattern": "polka",
        "pat_rgb": (124, 220, 238),
        "accent": (152, 232, 244),
        "text_main": (255, 255, 255, 255),
        "text_sub": (214, 248, 254),
        "stroke": (18, 92, 112, 255),
        "badge_text": (18, 92, 112, 255),
        "eyebrow": "NEW YEAR TOAST",
        "headline": "2027",
        "footer": "To us & brighter nights",
        "variant": "toast",
    },
    {
        "designId": "ny-aqua-bow",
        "name": "Aqua Ribbon Bow",
        "subtitle": "Coquette cyan bows & pearls",
        "top": (222, 246, 252),
        "bot": (146, 218, 234),
        "pattern": "polka",
        "pat_rgb": (255, 255, 255),
        "accent": (64, 168, 192),
        "text_main": (255, 255, 255, 255),
        "text_sub": (24, 96, 118),
        "stroke": (48, 146, 170, 255),
        "badge_text": (24, 96, 118, 255),
        "eyebrow": "HELLO",
        "headline": "2027",
        "footer": "Wrapped in joy",
        "variant": "bow",
    },
    {
        "designId": "ny-aqua-confetti",
        "name": "Aqua Confetti",
        "subtitle": "Playful cyan confetti & balloons",
        "top": (32, 136, 158),
        "bot": (16, 74, 92),
        "pattern": "none",
        "pat_rgb": (32, 136, 158),
        "accent": (255, 224, 138),
        "text_main": (255, 255, 255, 255),
        "text_sub": (212, 248, 254),
        "stroke": (18, 86, 108, 255),
        "badge_text": (18, 86, 108, 255),
        "eyebrow": "LET'S PARTY",
        "headline": "2027",
        "footer": "Best year starts now",
        "variant": "confetti",
    },
    {
        "designId": "ny-aqua-together",
        "name": "Our 2027 Aqua",
        "subtitle": "Pearl ice & aqua fireworks",
        "top": (246, 252, 254),
        "bot": (208, 240, 246),
        "pattern": "none",
        "pat_rgb": (208, 240, 246),
        "accent": (58, 166, 190),
        "text_main": (30, 112, 134, 255),
        "text_sub": (34, 116, 138),
        "stroke": (255, 255, 255, 255),
        "badge_text": (28, 104, 126, 255),
        "eyebrow": "OUR 2027",
        "headline": "TOGETHER",
        "footer": "Begins with you",
        "variant": "together",
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {s["designId"] for s in AQUA_NEWYEAR_STYLES}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    for style in AQUA_NEWYEAR_STYLES:
        for shot_count in (1, 2, 3, 4):
            w, h, slots, canvas = build_aqua_ny(style, shot_count)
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
