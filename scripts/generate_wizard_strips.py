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
FONT_SERIF = ["georgia.ttf", "BKANT.TTF"]


def s(v):
    return int(round(v * SCALE))


def get_dims_and_slots(shot_count: int):
    """Adaptive dimensions: 1-shot is a collectible card (600x840), 2-shot is duo (600x1260), 3-4 are 2x6 strips (600x1800)."""
    if shot_count == 1:
        w, h = 600, 840
        slots = [{"x": 66, "y": 152, "width": 468, "height": 484, "radius": 12}]
        return w, h, slots
    if shot_count == 2:
        w, h = 600, 1260
        slots = [
            {"x": 66, "y": 168, "width": 468, "height": 420, "radius": 10},
            {"x": 66, "y": 632, "width": 468, "height": 420, "radius": 10},
        ]
        return w, h, slots
    if shot_count == 3:
        w, h = 600, 1800
        slots = [
            {"x": 66, "y": 210 + i * 452, "width": 468, "height": 410, "radius": 10}
            for i in range(3)
        ]
        return w, h, slots
    # 4 shots
    w, h = 600, 1800
    slots = [
        {"x": 66, "y": 176 + i * 362, "width": 468, "height": 330, "radius": 8}
        for i in range(4)
    ]
    return w, h, slots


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


def draw_starburst(d, cx, cy, r_outer, r_inner, points, fill):
    pts = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((s(cx + r * math.cos(ang)), s(cy + r * math.sin(ang))))
    d.polygon(pts, fill=fill)


def draw_crescent_moon(d, cx, cy, r, fill, cutout_rgb):
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=fill)
    d.ellipse(
        [s(cx - r * 0.45), s(cy - r * 0.92), s(cx + r * 1.15), s(cy + r * 0.85)],
        fill=cutout_rgb,
    )


def draw_lightning_bolt(d, cx, cy, scale, fill):
    k = scale
    pts = [
        (s(cx + 6 * k), s(cy - 24 * k)),
        (s(cx - 10 * k), s(cy + 2 * k)),
        (s(cx + 2 * k), s(cy + 2 * k)),
        (s(cx - 8 * k), s(cy + 26 * k)),
        (s(cx + 12 * k), s(cy - 4 * k)),
        (s(cx), s(cy - 4 * k)),
    ]
    d.polygon(pts, fill=fill)


def draw_corner_filigree(d, w, h, color, pad=20, arm=58):
    # Outer & inner border lines
    d.rectangle([s(pad), s(pad), s(w - pad), s(h - pad)], outline=color, width=s(2.5))
    d.rectangle([s(pad + 8), s(pad + 8), s(w - pad - 8), s(h - pad - 8)], outline=(*color[:3], 150), width=s(1.2))
    # Corner diamond flourishes
    corners = [(pad, pad, 1, 1), (w - pad, pad, -1, 1), (pad, h - pad, 1, -1), (w - pad, h - pad, -1, -1)]
    for cx, cy, sx, sy in corners:
        d.line([(s(cx), s(cy + sy * arm)), (s(cx + sx * arm * 0.35), s(cy + sy * arm * 0.35))], fill=color, width=s(2.5))
        d.line([(s(cx + sx * arm), s(cy)), (s(cx + sx * arm * 0.35), s(cy + sy * arm * 0.35))], fill=color, width=s(2.5))
        draw_starburst(d, cx + sx * 16, cy + sy * 16, 10, 3.5, 4, color)


def draw_house_pennants(d, cx, y_top, colors, w=34, h=52, gap=14):
    total_w = len(colors) * w + (len(colors) - 1) * gap
    x0 = cx - total_w / 2
    for i, col in enumerate(colors):
        px = x0 + i * (w + gap)
        pts = [
            (s(px), s(y_top)),
            (s(px + w), s(y_top)),
            (s(px + w), s(y_top + h - 14)),
            (s(px + w / 2), s(y_top + h)),
            (s(px), s(y_top + h - 14)),
        ]
        d.polygon(pts, fill=col, outline=(228, 194, 114, 240), width=s(2))
        d.line([(s(px + w / 2), s(y_top + 6)), (s(px + w / 2), s(y_top + h - 18))], fill=(255, 232, 168, 160), width=s(1.5))


def draw_crest_shield(d, cx, cy, scale, primary, accent):
    k = scale
    pts = [
        (s(cx - 24 * k), s(cy - 26 * k)),
        (s(cx + 24 * k), s(cy - 26 * k)),
        (s(cx + 22 * k), s(cy + 6 * k)),
        (s(cx), s(cy + 28 * k)),
        (s(cx - 22 * k), s(cy + 6 * k)),
    ]
    d.polygon(pts, fill=primary, outline=accent, width=s(3 * k))
    draw_starburst(d, cx, cy - 2 * k, 11 * k, 4.5 * k, 5, accent)


def draw_antique_frame(d, slot, accent, inner_dark=(20, 14, 14, 255)):
    x, y, sw, sh, r = slot["x"], slot["y"], slot["width"], slot["height"], slot["radius"]
    # Outer ornate bezel
    d.rounded_rectangle([s(x - 11), s(y - 11), s(x + sw + 11), s(y + sh + 11)], radius=s(r + 6), fill=(*accent[:3], 255))
    d.rounded_rectangle([s(x - 6), s(y - 6), s(x + sw + 6), s(y + sh + 6)], radius=s(r + 4), fill=(38, 26, 20, 255), outline=(255, 236, 182, 220), width=s(1.5))
    # Corner studs
    for cx, cy in [(x - 7, y - 7), (x + sw + 7, y - 7), (x - 7, y + sh + 7), (x + sw + 7, y + sh + 7)]:
        d.ellipse([s(cx - 4.5), s(cy - 4.5), s(cx + 4.5), s(cy + 4.5)], fill=(255, 238, 190, 255))
    # Clean photo cutout
    d.rounded_rectangle([s(x), s(y), s(x + sw), s(y + sh)], radius=s(r), fill=inner_dark)


def build_wizard_template(cfg, shot_count):
    w, h, slots = get_dims_and_slots(shot_count)
    img = v_grad(w * SCALE, h * SCALE, cfg["top"], cfg["bot"])

    # Subtle diagonal magical sparkle dust
    dust = Image.new("RGBA", img.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(dust)
    accent = cfg["accent"]
    for i in range(28 if shot_count >= 3 else 16):
        dx = (i * 137 + 43) % (w - 60) + 30
        dy = (i * 211 + 29) % (h - 60) + 30
        draw_starburst(dd, dx, dy, 4 + (i % 4), 1.5, 4, (*accent[:3], 125))
    img.alpha_composite(dust)

    d = ImageDraw.Draw(img)
    draw_corner_filigree(d, w, h, accent, pad=18, arm=52)

    # Top header layout adapts smoothly to card (1) vs duo (2) vs strip (3-4)
    title_y = 78 if shot_count == 1 else (86 if shot_count == 2 else 102)
    if cfg.get("show_pennants"):
        draw_house_pennants(
            d,
            w / 2,
            26,
            [(136, 28, 34, 255), (26, 86, 58, 255), (204, 156, 48, 255), (30, 62, 118, 255)],
            w=32,
            h=46 if shot_count == 1 else 54,
            gap=12,
        )
        title_y = 108 if shot_count == 1 else 118
    else:
        draw_crest_shield(d, w / 2, 68 if shot_count <= 2 else 74, 0.85 if shot_count <= 2 else 1.0, cfg["shield"], accent)
        draw_lightning_bolt(d, 108, 72, 0.72, accent)
        draw_lightning_bolt(d, w - 108, 72, 0.72, accent)
        title_y = 118 if shot_count <= 2 else 132

    # Header typography
    font_title = load_font(FONT_SERIF_BOLD, 30 if shot_count <= 2 else 36)
    d.text((s(w / 2), s(title_y)), cfg["header"], font=font_title, fill=cfg["text"], anchor="mm")

    if shot_count >= 3:
        draw_crescent_moon(d, 74, 132, 14, accent, cfg["top"])
        draw_crescent_moon(d, w - 74, 132, 14, accent, cfg["top"])

    # Antique ornate frames
    for slot in slots:
        draw_antique_frame(d, slot, accent)

    # Bottom footer adapts cleanly to card (1), duo (2), and strip (3-4)
    footer_y = h - 118 if shot_count == 1 else (h - 118 if shot_count == 2 else h - 142)
    draw_starburst(d, w / 2, footer_y - 36, 12, 4, 4, accent)
    d.line([(s(100), s(footer_y - 36)), (s(w / 2 - 28), s(footer_y - 36))], fill=(*accent[:3], 180), width=s(1.6))
    d.line([(s(w / 2 + 28), s(footer_y - 36)), (s(w - 100), s(footer_y - 36))], fill=(*accent[:3], 180), width=s(1.6))

    d.text(
        (s(w / 2), s(footer_y)),
        cfg["footer_title"],
        font=load_font(FONT_SERIF_BOLD, 28 if shot_count <= 2 else 34),
        fill=cfg["text"],
        anchor="mm",
    )
    d.text(
        (s(w / 2), s(footer_y + 34)),
        cfg["footer_sub"],
        font=load_font(FONT_SERIF_ITALIC, 14 if shot_count <= 2 else 16),
        fill=(*cfg["text"][:3], 210),
        anchor="mm",
    )
    d.text(
        (s(w / 2), s(h - 46)),
        "AMOREFRAME  •  WIZARDING EDITION",
        font=load_font(FONT_SERIF, 11),
        fill=(*accent[:3], 220),
        anchor="mm",
    )

    return w, h, slots, img


WIZARD_STYLES = [
    {
        "designId": "wizard-crimson",
        "name": "Crimson House",
        "subtitle": "Burgundy velvet & antique gold",
        "top": (78, 18, 22),
        "bot": (36, 8, 10),
        "accent": (222, 182, 92, 255),
        "shield": (122, 24, 30, 255),
        "text": (250, 228, 168, 255),
        "header": "CRIMSON HOUSE",
        "footer_title": "Yearbook 2027",
        "footer_sub": "Brave at heart • Framed in gold",
        "popular": True,
        "show_pennants": False,
    },
    {
        "designId": "wizard-emerald",
        "name": "Emerald House",
        "subtitle": "Deep forest green & silver-gold",
        "top": (14, 58, 42),
        "bot": (6, 26, 20),
        "accent": (196, 212, 200, 255),
        "shield": (20, 82, 56, 255),
        "text": (232, 244, 234, 255),
        "header": "EMERALD HOUSE",
        "footer_title": "Ambition 2027",
        "footer_sub": "Sharp minds • Timeless memories",
        "popular": True,
        "show_pennants": False,
    },
    {
        "designId": "wizard-amber",
        "name": "Amber House",
        "subtitle": "Warm espresso & golden crest",
        "top": (92, 66, 22),
        "bot": (38, 26, 10),
        "accent": (244, 206, 112, 255),
        "shield": (144, 104, 30, 255),
        "text": (255, 240, 194, 255),
        "header": "AMBER HOUSE",
        "footer_title": "Golden Moments",
        "footer_sub": "Loyal friends • Warmest nights",
        "popular": False,
        "show_pennants": False,
    },
    {
        "designId": "wizard-sapphire",
        "name": "Sapphire House",
        "subtitle": "Midnight navy & celestial gold",
        "top": (18, 38, 76),
        "bot": (8, 16, 36),
        "accent": (218, 184, 114, 255),
        "shield": (28, 56, 112, 255),
        "text": (236, 240, 252, 255),
        "header": "SAPPHIRE HOUSE",
        "footer_title": "Starlit Chapter",
        "footer_sub": "Curious hearts • Written in stars",
        "popular": False,
        "show_pennants": False,
    },
    {
        "designId": "wizard-parchment",
        "name": "Spellbook Gold",
        "subtitle": "Aged parchment & four banners",
        "top": (240, 226, 196),
        "bot": (216, 194, 154),
        "accent": (166, 122, 48, 255),
        "shield": (118, 32, 34, 255),
        "text": (72, 34, 26, 255),
        "header": "MAGIC CHRONICLE",
        "footer_title": "All Houses United",
        "footer_sub": "A keepsake spell for two",
        "popular": True,
        "show_pennants": True,
    },
    {
        "designId": "wizard-midnight",
        "name": "Platform 9¾",
        "subtitle": "Obsidian ticket & golden seal",
        "top": (28, 12, 18),
        "bot": (10, 6, 10),
        "accent": (232, 190, 96, 255),
        "shield": (136, 24, 34, 255),
        "text": (250, 230, 174, 255),
        "header": "PLATFORM 9 ¾",
        "footer_title": "Express Ticket",
        "footer_sub": "One way to our favorite night",
        "popular": True,
        "show_pennants": False,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {style["designId"] for style in WIZARD_STYLES}
    kept = [item for item in existing if item.get("designId") not in new_ids]
    generated = []

    for style in WIZARD_STYLES:
        for shot_count in (1, 2, 3, 4):
            w, h, slots, canvas = build_wizard_template(style, shot_count)
            final_img = canvas.convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
            filename = f"{style['designId']}-{shot_count}.jpg"
            final_img.save(OUT_DIR / filename, "JPEG", quality=93, optimize=True)

            entry = {
                "id": f"{style['designId']}-{shot_count}",
                "designId": style["designId"],
                "name": style["name"],
                "subtitle": style["subtitle"],
                "shotCount": shot_count,
                "imageSrc": f"/photostrips/{filename}",
                "width": w,
                "height": h,
                "slots": slots,
            }
            if style["popular"]:
                entry["popular"] = True
            generated.append(entry)
            print(f"Generated {filename} ({w}x{h})")

    MANIFEST_PATH.write_text(
        json.dumps(kept + generated, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Total templates in manifest: {len(kept) + len(generated)}")


if __name__ == "__main__":
    main()
