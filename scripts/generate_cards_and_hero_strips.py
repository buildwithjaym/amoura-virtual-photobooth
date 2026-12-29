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


FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf"]
FONT_BLACK = ["ariblk.ttf", "impact.ttf", "arialbd.ttf"]
FONT_ITALIC = ["segoeuii.ttf", "ariali.ttf"]
FONT_ROUND = ["ARLRDBD.TTF", "comicbd.ttf", "segoeuib.ttf"]
FONT_COMIC = ["impact.ttf", "ariblk.ttf", "comicbd.ttf"]


def s(v):
    return int(round(v * SCALE))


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


def draw_halftone(img, color_rgba, spacing=18, radius=3.5, box=None):
    w, h = img.size
    x0, y0, x1, y1 = box if box else (0, 0, w, h)
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    sp, r = s(spacing), s(radius)
    row = 0
    for y in range(int(y0), int(y1), sp):
        off = sp // 2 if row % 2 else 0
        for x in range(int(x0) + off, int(x1), sp):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color_rgba)
        row += 1
    img.alpha_composite(overlay)


# ==============================================================================
# PART 1: 6 ELEMENTAL COLLECTIBLE CARDS (600x840, 1-shot ONLY)
# ==============================================================================
CARD_W, CARD_H = 600, 840
CARD_SLOT = {"x": 46, "y": 98, "width": 508, "height": 334, "radius": 10}


def draw_type_orb(d, cx, cy, r, orb_color, symbol, symbol_color=(255, 255, 255, 255)):
    # Outer white ring
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=orb_color, outline=(255, 255, 255, 220), width=s(2))
    # Inner icon glyph drawn cleanly with vector shapes
    if symbol == "fire":
        pts = [
            (s(cx), s(cy - r * 0.65)),
            (s(cx + r * 0.42), s(cy - r * 0.05)),
            (s(cx + r * 0.3), s(cy + r * 0.55)),
            (s(cx), s(cy + r * 0.68)),
            (s(cx - r * 0.35), s(cy + r * 0.5)),
            (s(cx - r * 0.42), s(cy - r * 0.08)),
        ]
        d.polygon(pts, fill=symbol_color)
    elif symbol == "water":
        pts = [
            (s(cx), s(cy - r * 0.62)),
            (s(cx + r * 0.45), s(cy + r * 0.12)),
            (s(cx + r * 0.3), s(cy + r * 0.58)),
            (s(cx), s(cy + r * 0.68)),
            (s(cx - r * 0.3), s(cy + r * 0.58)),
            (s(cx - r * 0.45), s(cy + r * 0.12)),
        ]
        d.polygon(pts, fill=symbol_color)
    elif symbol == "grass":
        d.ellipse([s(cx - r * 0.42), s(cy - r * 0.55), s(cx + r * 0.42), s(cy + r * 0.55)], fill=symbol_color)
        d.line([(s(cx), s(cy - r * 0.45)), (s(cx), s(cy + r * 0.5))], fill=orb_color, width=s(2.5))
    elif symbol == "lightning":
        pts = [
            (s(cx + r * 0.18), s(cy - r * 0.64)),
            (s(cx - r * 0.42), s(cy + r * 0.08)),
            (s(cx - r * 0.02), s(cy + r * 0.08)),
            (s(cx - r * 0.2), s(cy + r * 0.66)),
            (s(cx + r * 0.44), s(cy - r * 0.1)),
            (s(cx + r * 0.04), s(cy - r * 0.1)),
        ]
        d.polygon(pts, fill=symbol_color)
    elif symbol == "psychic":
        d.ellipse([s(cx - r * 0.5), s(cy - r * 0.32), s(cx + r * 0.5), s(cy + r * 0.32)], outline=symbol_color, width=s(2.5))
        d.ellipse([s(cx - r * 0.2), s(cy - r * 0.2), s(cx + r * 0.2), s(cy + r * 0.2)], fill=symbol_color)
    else:  # fighting / fist star
        pts = []
        for i in range(10):
            ang = -math.pi / 2 + i * math.pi / 5
            rr = r * 0.6 if i % 2 == 0 else r * 0.28
            pts.append((s(cx + rr * math.cos(ang)), s(cy + rr * math.sin(ang))))
        d.polygon(pts, fill=symbol_color)


def build_elemental_card(cfg):
    w, h = CARD_W * SCALE, CARD_H * SCALE
    # Metallic outer silver card border
    img = v_grad(w, h, (206, 210, 218), (154, 160, 170))
    d = ImageDraw.Draw(img)

    # Outer rounded frame trim (white card stock feel)
    d.rounded_rectangle([s(2), s(2), s(CARD_W - 2), s(CARD_H - 2)], radius=s(28), outline=(235, 238, 244, 255), width=s(3))

    # Inner elemental colored card face
    inner = v_grad(s(CARD_W - 44), s(CARD_H - 44), cfg["top"], cfg["bot"])
    draw_halftone(inner, (255, 255, 255, 32), spacing=24, radius=4)
    mask = Image.new("L", inner.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, inner.size[0], inner.size[1]], radius=s(16), fill=255)
    img.paste(inner, (s(22), s(22)), mask)

    d = ImageDraw.Draw(img)
    # Subtle sheen strip across card face
    sheen = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sheen)
    sd.polygon([(s(90), 0), (s(240), 0), (s(80), h), (s(-60), h)], fill=(255, 255, 255, 22))
    img.alpha_composite(sheen)

    # Top header: BASIC pill + Name + HP + Elemental orb
    d.rounded_rectangle([s(32), s(34), s(108), s(60)], radius=s(13), fill=(242, 242, 246, 255), outline=(140, 144, 152, 255), width=s(2))
    d.text((s(70), s(47)), "BASIC", font=load_font(FONT_BLACK, 13), fill=(48, 50, 56, 255), anchor="mm")

    d.text((s(122), s(62)), cfg["title"], font=load_font(FONT_BOLD, 34), fill=(24, 24, 28, 255), anchor="lm")

    d.text((s(452), s(68)), "HP", font=load_font(FONT_BOLD, 14), fill=(40, 40, 46, 255), anchor="rb")
    d.text((s(516), s(69)), cfg["hp"], font=load_font(FONT_BLACK, 34), fill=(22, 22, 26, 255), anchor="rb")
    draw_type_orb(d, 544, 57, 20, cfg["orb"], cfg["symbol"])

    # Photo frame metallic bezel
    sx, sy, sw, sh, sr = CARD_SLOT["x"], CARD_SLOT["y"], CARD_SLOT["width"], CARD_SLOT["height"], CARD_SLOT["radius"]
    d.rounded_rectangle([s(sx - 8), s(sy - 8), s(sx + sw + 8), s(sy + sh + 8)], radius=s(sr + 6), fill=(212, 216, 224, 255), outline=(120, 124, 132, 255), width=s(2))
    d.rounded_rectangle([s(sx), s(sy), s(sx + sw), s(sy + sh)], radius=s(sr), fill=(22, 24, 30, 255))

    # Info bar below photo
    d.rounded_rectangle([s(52), s(448), s(548), s(474)], radius=s(4), fill=(232, 234, 238, 235), outline=(160, 164, 172, 255), width=s(1.5))
    d.text((s(300), s(461)), f"NO. {cfg['dex']}  {cfg['label']} Type  •  AmoreFrame Collectible  •  2027", font=load_font(FONT_ITALIC, 13), fill=(52, 54, 62, 255), anchor="mm")

    # Primary Move row
    draw_type_orb(d, 64, 548, 16, cfg["orb"], cfg["symbol"])
    draw_type_orb(d, 102, 548, 16, (182, 186, 194, 255), "fighting", (45, 45, 50, 255))
    d.text((s(158), s(548)), cfg["move"], font=load_font(FONT_BOLD, 28), fill=(22, 22, 26, 255), anchor="lm")
    d.text((s(544), s(548)), cfg["dmg"], font=load_font(FONT_BLACK, 30), fill=(22, 22, 26, 255), anchor="rm")

    # Flavor description
    d.text((s(48), s(592)), cfg["desc1"], font=load_font(FONT_BOLD, 18), fill=(36, 36, 42, 255), anchor="lm")
    d.text((s(48), s(620)), cfg["desc2"], font=load_font(FONT_ITALIC, 16), fill=(62, 62, 70, 255), anchor="lm")

    # Divider rule
    d.line([(s(46), s(698)), (s(554), s(698))], fill=(60, 62, 68, 120), width=s(2))

    # Bottom stats strip: weakness | resistance | retreat
    d.rounded_rectangle([s(42), s(712), s(558), s(752)], radius=s(12), fill=(255, 255, 255, 115), outline=(140, 144, 152, 160), width=s(1.5))
    d.text((s(60), s(732)), "weakness", font=load_font(FONT_BOLD, 13), fill=(52, 54, 60, 255), anchor="lm")
    draw_type_orb(d, 142, 732, 10, cfg["weak_orb"], cfg["weak_symbol"])
    d.text((s(160), s(732)), "×2", font=load_font(FONT_BLACK, 16), fill=(26, 26, 30, 255), anchor="lm")

    d.text((s(235), s(732)), "resistance", font=load_font(FONT_BOLD, 13), fill=(52, 54, 60, 255), anchor="lm")
    d.text((s(324), s(732)), "—", font=load_font(FONT_BOLD, 16), fill=(72, 74, 80, 255), anchor="lm")

    d.text((s(402), s(732)), "retreat", font=load_font(FONT_BOLD, 13), fill=(52, 54, 60, 255), anchor="lm")
    for rx in (472, 498, 524):
        draw_type_orb(d, rx, 732, 9, (190, 194, 202, 255), "fighting", (45, 45, 50, 255))

    # Footer set badge & copyright
    d.rounded_rectangle([s(44), s(772), s(114), s(798)], radius=s(5), fill=(26, 28, 34, 255))
    d.text((s(79), s(785)), "AF • EN", font=load_font(FONT_BLACK, 12), fill=(255, 255, 255, 255), anchor="mm")
    star_pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = 9 if i % 2 == 0 else 4
        star_pts.append((s(134 + rr * math.cos(ang)), s(785 + rr * math.sin(ang))))
    d.polygon(star_pts, fill=(26, 28, 34, 255))
    d.text((s(300), s(785)), f"{cfg['num']} / 006", font=load_font(FONT_BOLD, 13), fill=(48, 50, 56, 255), anchor="mm")
    d.text((s(552), s(785)), "© AMOREFRAME", font=load_font(FONT_BOLD, 12), fill=(52, 54, 60, 220), anchor="rm")
    return img


ELEMENTAL_CARDS = [
    {
        "designId": "card-fire",
        "name": "Fire Card",
        "subtitle": "Collectible flame card (1 shot)",
        "title": "Amore Flame",
        "label": "Fire",
        "dex": "001",
        "num": "1",
        "hp": "120",
        "top": (250, 178, 122),
        "bot": (224, 98, 56),
        "orb": (222, 72, 42),
        "symbol": "fire",
        "weak_orb": (54, 148, 224),
        "weak_symbol": "water",
        "move": "Warm Spark",
        "dmg": "30×",
        "desc1": "Flip 3 coins. Each smile adds +30 warmth.",
        "desc2": "(Best saved right after a cozy date night.)",
        "popular": True,
    },
    {
        "designId": "card-water",
        "name": "Water Card",
        "subtitle": "Collectible aqua card (1 shot)",
        "title": "Amore Wave",
        "label": "Water",
        "dex": "002",
        "num": "2",
        "hp": "120",
        "top": (176, 224, 250),
        "bot": (78, 158, 224),
        "orb": (42, 134, 212),
        "symbol": "water",
        "weak_orb": (236, 194, 42),
        "weak_symbol": "lightning",
        "move": "Tide Drift",
        "dmg": "20+",
        "desc1": "Calm vibes wash over every frame in this strip.",
        "desc2": "(Distance fades when you share one countdown.)",
        "popular": True,
    },
    {
        "designId": "card-grass",
        "name": "Grass Card",
        "subtitle": "Collectible bloom card (1 shot)",
        "title": "Amore Bloom",
        "label": "Grass",
        "dex": "003",
        "num": "3",
        "hp": "120",
        "top": (200, 238, 148),
        "bot": (118, 184, 72),
        "orb": (92, 166, 54),
        "symbol": "grass",
        "weak_orb": (222, 72, 42),
        "weak_symbol": "fire",
        "move": "Sweet Leaf",
        "dmg": "40",
        "desc1": "Restore good moods and keep this memory fresh.",
        "desc2": "(Grows stronger every time you look back.)",
        "popular": False,
    },
    {
        "designId": "card-lightning",
        "name": "Lightning Card",
        "subtitle": "Collectible volt card (1 shot)",
        "title": "Amore Volt",
        "label": "Lightning",
        "dex": "004",
        "num": "4",
        "hp": "120",
        "top": (254, 240, 148),
        "bot": (236, 198, 48),
        "orb": (224, 178, 20),
        "symbol": "lightning",
        "weak_orb": (196, 118, 52),
        "weak_symbol": "fighting",
        "move": "Flash Smile",
        "dmg": "50",
        "desc1": "A sudden shutter flash freezes the best laugh.",
        "desc2": "(Guaranteed instant sparks in Dual Mode.)",
        "popular": True,
    },
    {
        "designId": "card-psychic",
        "name": "Psychic Card",
        "subtitle": "Collectible dream card (1 shot)",
        "title": "Amore Dream",
        "label": "Psychic",
        "dex": "005",
        "num": "5",
        "hp": "120",
        "top": (238, 198, 236),
        "bot": (176, 112, 188),
        "orb": (152, 82, 168),
        "symbol": "psychic",
        "weak_orb": (74, 72, 88),
        "weak_symbol": "fighting",
        "move": "Heart Pulse",
        "dmg": "20×",
        "desc1": "Both partners know the exact pose without asking.",
        "desc2": "(Made for late-night calls and quiet smiles.)",
        "popular": False,
    },
    {
        "designId": "card-fighting",
        "name": "Fighting Card",
        "subtitle": "Collectible gold card (1 shot)",
        "title": "Amore Gold",
        "label": "Fighting",
        "dex": "006",
        "num": "6",
        "hp": "120",
        "top": (244, 206, 86),
        "bot": (198, 142, 34),
        "orb": (182, 92, 38),
        "symbol": "fighting",
        "weak_orb": (42, 134, 212),
        "weak_symbol": "water",
        "move": "Overthink",
        "dmg": "20×",
        "desc1": "Flip 3 coins. This attack deals 20 for each head.",
        "desc2": "(Each replay of the moment hits a little harder.)",
        "popular": True,
    },
]


# ==============================================================================
# PART 2: 3 SPIDER-HERO COMIC STRIP DESIGNS (600x1800, 1-4 shots)
# ==============================================================================
STRIP_W, STRIP_H = 600, 1800


def get_hero_slots(shot_count: int):
    x, w = 52, 496
    top_area, bot_area = 110, 220
    avail = STRIP_H - top_area - bot_area

    if shot_count == 1:
        h = 840
        y = top_area + (avail - h) // 2
        return [{"x": x, "y": y, "width": w, "height": h, "radius": 8}]
    if shot_count == 2:
        gap, h = 42, 540
        start_y = top_area + (avail - (h * 2 + gap)) // 2
        return [
            {"x": x, "y": start_y + i * (h + gap), "width": w, "height": h, "radius": 6}
            for i in range(2)
        ]
    if shot_count == 3:
        gap, h = 34, 412
        start_y = top_area + (avail - (h * 3 + gap * 2)) // 2
        return [
            {"x": x, "y": start_y + i * (h + gap), "width": w, "height": h, "radius": 6}
            for i in range(3)
        ]
    gap, h = 24, 336
    start_y = top_area + (avail - (h * 4 + gap * 3)) // 2
    return [
        {"x": x, "y": start_y + i * (h + gap), "width": w, "height": h, "radius": 6}
        for i in range(4)
    ]


def draw_spiderweb(d, cx, cy, max_r=260, spokes=10, rings=6, color=(220, 32, 42, 255), lw=3):
    for i in range(spokes):
        ang = (2 * math.pi * i) / spokes
        ex = cx + math.cos(ang) * max_r
        ey = cy + math.sin(ang) * max_r
        d.line([(s(cx), s(cy)), (s(ex), s(ey))], fill=color, width=s(lw))
    for ri in range(1, rings + 1):
        rr = (max_r / rings) * ri
        pts = []
        for i in range(spokes + 1):
            ang = (2 * math.pi * i) / spokes
            pts.append((s(cx + math.cos(ang) * rr), s(cy + math.sin(ang) * rr)))
        d.line(pts, fill=color, width=s(max(1.5, lw * 0.75)))


def draw_spider_icon(d, cx, cy, scale=1.0, fill=(220, 26, 38, 255), outline=(0, 0, 0, 255)):
    k = scale
    # legs
    for side in (-1, 1):
        for ly, bend in [(-14, -22), (-4, -10), (6, 12), (16, 26)]:
            p0 = (s(cx + side * 6 * k), s(cy + ly * 0.4 * k))
            p1 = (s(cx + side * 24 * k), s(cy + (ly - 8) * k))
            p2 = (s(cx + side * 32 * k), s(cy + bend * k))
            d.line([p0, p1, p2], fill=outline, width=s(6 * k))
            d.line([p0, p1, p2], fill=fill, width=s(3 * k))
    # body
    d.ellipse([s(cx - 10 * k), s(cy - 14 * k), s(cx + 10 * k), s(cy + 2 * k)], fill=fill, outline=outline, width=s(2.5))
    d.ellipse([s(cx - 13 * k), s(cy - 2 * k), s(cx + 13 * k), s(cy + 24 * k)], fill=fill, outline=outline, width=s(2.5))


def draw_comic_title(d, text, cx, cy, size=66, fill=(255, 255, 255, 255), stroke=(214, 24, 38, 255), shadow=(0, 0, 0, 255)):
    font = load_font(FONT_COMIC, size)
    # Hard offset comic shadow
    d.text((s(cx + 5), s(cy + 6)), text, font=font, fill=shadow, stroke_width=s(8), stroke_fill=shadow, anchor="mm")
    d.text((s(cx), s(cy)), text, font=font, fill=fill, stroke_width=s(7), stroke_fill=stroke, anchor="mm")


def build_spider_classic(slots):
    w, h = STRIP_W * SCALE, STRIP_H * SCALE
    img = v_grad(w, h, (16, 10, 12), (8, 6, 8))
    draw_halftone(img, (215, 28, 42, 42), spacing=22, radius=4)
    d = ImageDraw.Draw(img)

    # Bold red spiderwebs radiating across top, mid & bottom
    draw_spiderweb(d, 300, 120, 420, spokes=14, rings=7, color=(205, 24, 36, 220), lw=4)
    draw_spiderweb(d, 0, 720, 320, spokes=10, rings=6, color=(190, 22, 34, 180), lw=3.5)
    draw_spiderweb(d, 600, 1180, 340, spokes=10, rings=6, color=(190, 22, 34, 180), lw=3.5)
    draw_spiderweb(d, 300, 1740, 380, spokes=14, rings=7, color=(205, 24, 36, 230), lw=4)

    # Frames with bold red/black comic borders
    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 8), s(y - 8), s(x + sw + 8), s(y + sh + 8)], radius=s(r + 6), fill=(215, 24, 38, 255), outline=(255, 255, 255, 220), width=s(2))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(18, 18, 22, 255))

    # Spider emblem accents on frame corners
    draw_spider_icon(d, 526, slots[0]["y"] + 42, scale=0.88, fill=(235, 32, 46, 255), outline=(255, 255, 255, 255))
    draw_spider_icon(d, 74, slots[-1]["y"] + slots[-1]["height"] - 42, scale=0.82, fill=(235, 32, 46, 255), outline=(255, 255, 255, 255))

    # Bottom hero badge
    d.rounded_rectangle([s(210), s(1612), s(390), s(1642)], radius=s(4), fill=(218, 24, 38, 255))
    d.text((s(300), s(1627)), "AMOREFRAME", font=load_font(FONT_BLACK, 15), fill=(255, 255, 255, 255), anchor="mm")
    draw_comic_title(d, "SPIDER-HERO", 300, 1696, size=66, fill=(255, 255, 255, 255), stroke=(215, 24, 38, 255), shadow=(0, 0, 0, 255))
    d.text((s(300), s(1756)), "CLASSIC EDITION  •  2×6 PRINT", font=load_font(FONT_BOLD, 14), fill=(240, 190, 196, 220), anchor="mm")
    return img


def build_spider_ghost(slots):
    w, h = STRIP_W * SCALE, STRIP_H * SCALE
    img = v_grad(w, h, (244, 244, 248), (228, 226, 236))
    draw_halftone(img, (25, 25, 34, 48), spacing=16, radius=3)
    d = ImageDraw.Draw(img)

    # Diagonal comic-panel split lines
    for y in (220, 620, 1080, 1520):
        d.line([(0, s(y)), (w, s(y - 70))], fill=(24, 24, 32, 70), width=s(3))

    # Corner pink & cyan spiderwebs
    draw_spiderweb(d, 0, 0, 290, spokes=10, rings=6, color=(244, 92, 148, 210), lw=3.5)
    draw_spiderweb(d, 600, 1800, 320, spokes=10, rings=6, color=(56, 200, 232, 200), lw=3.5)
    draw_spiderweb(d, 600, 340, 210, spokes=9, rings=5, color=(32, 32, 40, 120), lw=2.5)
    draw_spiderweb(d, 0, 1340, 220, spokes=9, rings=5, color=(244, 92, 148, 175), lw=2.5)

    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        d.rounded_rectangle([s(x - 10), s(y - 10), s(x + sw + 10), s(y + sh + 10)], radius=s(r + 6), fill=(255, 255, 255, 255), outline=(244, 92, 148, 255), width=s(4))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(22, 24, 32, 255))

    draw_spider_icon(d, 74, slots[0]["y"] + 40, scale=0.82, fill=(244, 92, 148, 255), outline=(20, 20, 28, 255))
    draw_spider_icon(d, 526, slots[-1]["y"] + slots[-1]["height"] - 40, scale=0.82, fill=(56, 200, 232, 255), outline=(20, 20, 28, 255))

    d.rounded_rectangle([s(210), s(1612), s(390), s(1642)], radius=s(4), fill=(244, 92, 148, 255))
    d.text((s(300), s(1627)), "AMOREFRAME", font=load_font(FONT_BLACK, 15), fill=(255, 255, 255, 255), anchor="mm")
    draw_comic_title(d, "GHOST-WEB", 300, 1696, size=66, fill=(255, 255, 255, 255), stroke=(238, 72, 134, 255), shadow=(24, 24, 36, 255))
    d.text((s(300), s(1756)), "PINK & WHITE EDITION  •  2×6 PRINT", font=load_font(FONT_BOLD, 14), fill=(52, 52, 68, 220), anchor="mm")
    return img


def build_spider_comic(slots):
    w, h = STRIP_W * SCALE, STRIP_H * SCALE
    img = v_grad(w, h, (250, 238, 212), (242, 222, 186))
    draw_halftone(img, (186, 36, 44, 36), spacing=20, radius=3.5)
    d = ImageDraw.Draw(img)

    # Vintage comic panel lines
    for y in (190, 560, 990, 1420):
        d.line([(0, s(y)), (w, s(y + 55))], fill=(30, 24, 20, 90), width=s(3))

    # Crisp black/crimson web clusters
    draw_spiderweb(d, 560, 90, 240, spokes=10, rings=5, color=(190, 28, 38, 210), lw=3)
    draw_spiderweb(d, 40, 1660, 260, spokes=10, rings=6, color=(30, 24, 20, 190), lw=3)
    draw_spiderweb(d, 580, 980, 180, spokes=9, rings=4, color=(190, 28, 38, 175), lw=2.5)

    for slot in slots:
        x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
        # Comic hard shadow
        d.rounded_rectangle([s(x - 4), s(y - 2), s(x + sw + 12), s(y + sh + 12)], radius=s(r + 6), fill=(24, 20, 18, 220))
        d.rounded_rectangle([s(x - 9), s(y - 9), s(x + sw + 9), s(y + sh + 9)], radius=s(r + 6), fill=(196, 26, 38, 255), outline=(24, 20, 18, 255), width=s(3))
        d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=(24, 20, 20, 255))

    draw_spider_icon(d, 520, slots[0]["y"] + 46, scale=0.88, fill=(24, 20, 20, 255), outline=(196, 26, 38, 255))
    draw_spider_icon(d, 80, slots[-1]["y"] + slots[-1]["height"] - 42, scale=0.84, fill=(196, 26, 38, 255), outline=(24, 20, 18, 255))

    # Top comic speech tag
    d.rounded_rectangle([s(32), s(28), s(212), s(64)], radius=s(6), fill=(255, 255, 255, 245), outline=(24, 20, 18, 255), width=s(3))
    d.text((s(122), s(46)), "ISSUE #2027", font=load_font(FONT_BLACK, 16), fill=(196, 26, 38, 255), anchor="mm")

    d.rounded_rectangle([s(200), s(1610), s(400), s(1640)], radius=s(4), fill=(24, 48, 128, 255), outline=(24, 20, 18, 255), width=s(2))
    d.text((s(300), s(1625)), "AMOREFRAME", font=load_font(FONT_BLACK, 15), fill=(255, 255, 255, 255), anchor="mm")
    draw_comic_title(d, "BRAND NEW DAY", 300, 1696, size=56, fill=(224, 34, 46, 255), stroke=(255, 255, 255, 255), shadow=(24, 48, 128, 255))
    d.text((s(300), s(1756)), "RETRO COMIC EDITION  •  2×6 PRINT", font=load_font(FONT_BOLD, 14), fill=(48, 34, 28, 230), anchor="mm")
    return img


HERO_DESIGNS = [
    {
        "designId": "spider-classic",
        "name": "Red Web Noir",
        "subtitle": "Black & red spiderweb comic",
        "popular": True,
        "builder": build_spider_classic,
    },
    {
        "designId": "spider-ghost",
        "name": "Ghost Web Pink",
        "subtitle": "White, pink & cyan web strip",
        "popular": True,
        "builder": build_spider_ghost,
    },
    {
        "designId": "spider-comic",
        "name": "Retro Comic",
        "subtitle": "Vintage cream comic panel",
        "popular": True,
        "builder": build_spider_comic,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {c["designId"] for c in ELEMENTAL_CARDS} | {h["designId"] for h in HERO_DESIGNS}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    # 1. Generate 6 collectible 1-shot cards (600x840)
    for card in ELEMENTAL_CARDS:
        canvas = build_elemental_card(card).convert("RGB")
        final_img = canvas.resize((CARD_W, CARD_H), Image.Resampling.LANCZOS)
        filename = f"{card['designId']}-1.jpg"
        final_img.save(OUT_DIR / filename, "JPEG", quality=93, optimize=True)
        entry = {
            "id": f"{card['designId']}-1",
            "designId": card["designId"],
            "name": card["name"],
            "subtitle": card["subtitle"],
            "shotCount": 1,
            "imageSrc": f"/photostrips/{filename}",
            "width": CARD_W,
            "height": CARD_H,
            "slots": [CARD_SLOT],
        }
        if card["popular"]:
            entry["popular"] = True
        generated.append(entry)
        print(f"Generated {filename} ({CARD_W}x{CARD_H})")

    # 2. Generate 12 Spider-Hero comic strips (600x1800, 1-4 shots)
    for hero in HERO_DESIGNS:
        for shot_count in (1, 2, 3, 4):
            slots = get_hero_slots(shot_count)
            canvas = hero["builder"](slots).convert("RGB")
            final_img = canvas.resize((STRIP_W, STRIP_H), Image.Resampling.LANCZOS)
            filename = f"{hero['designId']}-{shot_count}.jpg"
            final_img.save(OUT_DIR / filename, "JPEG", quality=92, optimize=True)
            entry = {
                "id": f"{hero['designId']}-{shot_count}",
                "designId": hero["designId"],
                "name": hero["name"],
                "subtitle": hero["subtitle"],
                "shotCount": shot_count,
                "imageSrc": f"/photostrips/{filename}",
                "width": STRIP_W,
                "height": STRIP_H,
                "slots": slots,
                "popular": hero["popular"],
            }
            generated.append(entry)
            print(f"Generated {filename} ({STRIP_W}x{STRIP_H})")

    MANIFEST_PATH.write_text(
        json.dumps(kept + generated, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Total templates in manifest: {len(kept) + len(generated)}")


if __name__ == "__main__":
    main()
