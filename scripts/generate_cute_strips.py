import json
import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "photostrips"
MANIFEST_PATH = ROOT / "components" / "photostrips" / "templates.generated.json"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# 2x supersampling for crisp anti-aliased sticker art
SCALE = 2
W, H = 600 * SCALE, 1800 * SCALE
OUT_W, OUT_H = 600, 1800

FONTS_DIR = Path("C:/Windows/Fonts")


def load_font(candidates, size):
    for name in candidates:
        p = FONTS_DIR / name
        if p.exists():
            return ImageFont.truetype(str(p), int(size * SCALE))
    return ImageFont.load_default()


FONT_ROUNDED = ["ARLRDBD.TTF", "comicbd.ttf", "segoeuib.ttf"]
FONT_SCRIPT = ["segoescb.ttf", "segoesc.ttf", "segoeprb.ttf", "BRUSHSCI.TTF"]
FONT_SANS = ["segoeuib.ttf", "arialbd.ttf"]


# --- Layout calculator (identical coordinate system in 600x1800 space) ---
def get_slots(shot_count: int):
    x = 58
    w = 484
    top_area = 310
    bottom_area = 300
    avail = OUT_H - top_area - bottom_area

    if shot_count == 1:
        h = 780
        y = top_area + (avail - h) // 2
        return [{"x": x, "y": y, "width": w, "height": h, "radius": 24}]
    if shot_count == 2:
        gap = 38
        h = 520
        total = h * 2 + gap
        start_y = top_area + (avail - total) // 2
        return [
            {"x": x, "y": start_y, "width": w, "height": h, "radius": 22},
            {"x": x, "y": start_y + h + gap, "width": w, "height": h, "radius": 22},
        ]
    if shot_count == 3:
        gap = 30
        h = 368
        total = h * 3 + gap * 2
        start_y = top_area + (avail - total) // 2
        return [
            {
                "x": x,
                "y": start_y + i * (h + gap),
                "width": w,
                "height": h,
                "radius": 20,
            }
            for i in range(3)
        ]
    # 4 shots
    gap = 22
    h = 280
    total = h * 4 + gap * 3
    start_y = top_area + (avail - total) // 2
    return [
        {
            "x": x,
            "y": start_y + i * (h + gap),
            "width": w,
            "height": h,
            "radius": 18,
        }
        for i in range(4)
    ]


# --- Drawing helpers ---
def s(v):
    return int(round(v * SCALE))


def vertical_gradient(top_rgb, bottom_rgb):
    img = Image.new("RGB", (W, H))
    draw = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        r = int(top_rgb[0] + (bottom_rgb[0] - top_rgb[0]) * t)
        g = int(top_rgb[1] + (bottom_rgb[1] - top_rgb[1]) * t)
        b = int(top_rgb[2] + (bottom_rgb[2] - top_rgb[2]) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))
    return img.convert("RGBA")


def draw_gingham(img, base_rgb, stripe_rgb, alpha=110, cell=38, y_start=0, y_end=1800):
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    c = s(cell)
    ys, ye = s(y_start), s(y_end)
    d.rectangle([0, ys, W, ye], fill=(*base_rgb, 255))
    for x in range(0, W, c * 2):
        d.rectangle([x, ys, x + c, ye], fill=(*stripe_rgb, alpha))
    for y in range(ys, ye, c * 2):
        d.rectangle([0, y, W, min(y + c, ye)], fill=(*stripe_rgb, alpha))
    img.alpha_composite(overlay)


def draw_polka_dots(img, color_rgba, spacing=52, radius=7):
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    sp = s(spacing)
    r = s(radius)
    row = 0
    for y in range(sp // 2, H, sp):
        offset = (sp // 2) if (row % 2 == 1) else 0
        for x in range(offset, W + sp, sp):
            d.ellipse([x - r, y - r, x + r, y + r], fill=color_rgba)
        row += 1
    img.alpha_composite(overlay)


def draw_diagonal_stripes(img, c1, c2, stripe_w=26, border_thickness=18):
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    sw = s(stripe_w)
    for offset in range(-H, W + H, sw * 2):
        d.polygon(
            [(offset, 0), (offset + sw, 0), (offset + sw - H, H), (offset - H, H)],
            fill=(*c1, 255),
        )
        d.polygon(
            [
                (offset + sw, 0),
                (offset + sw * 2, 0),
                (offset + sw * 2 - H, H),
                (offset + sw - H, H),
            ],
            fill=(*c2, 255),
        )
    bt = s(border_thickness)
    # Keep only outer frame rim
    d.rectangle([bt, bt, W - bt, H - bt], fill=(0, 0, 0, 0))
    img.alpha_composite(overlay)


def draw_cloud(draw, cx, cy, scale=1.0, fill=(255, 255, 255, 240), outline=None, ow=3):
    cx, cy = s(cx), s(cy)
    k = scale * SCALE
    puffs = [
        (-42, 6, 32),
        (-16, -12, 36),
        (18, -8, 34),
        (44, 8, 28),
        (0, 14, 42),
    ]
    if outline:
        for dx, dy, r in puffs:
            rr = r * k + s(ow)
            draw.ellipse([cx + dx * k - rr, cy + dy * k - rr, cx + dx * k + rr, cy + dy * k + rr], fill=outline)
    for dx, dy, r in puffs:
        rr = r * k
        draw.ellipse([cx + dx * k - rr, cy + dy * k - rr, cx + dx * k + rr, cy + dy * k + rr], fill=fill)


def draw_heart(draw, cx, cy, size=22, fill=(255, 130, 170, 255), outline=None, ow=3, angle=0):
    pts = []
    steps = 48
    for i in range(steps):
        t = 2 * math.pi * i / steps
        hx = 16 * (math.sin(t) ** 3)
        hy = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        px = hx * (size / 18.0)
        py = hy * (size / 18.0)
        if angle:
            rad = math.radians(angle)
            rx = px * math.cos(rad) - py * math.sin(rad)
            ry = px * math.sin(rad) + py * math.cos(rad)
            px, py = rx, ry
        pts.append((s(cx + px), s(cy + py)))
    if outline:
        draw.polygon(pts, fill=fill, outline=outline, width=s(ow))
    else:
        draw.polygon(pts, fill=fill)


def draw_star(draw, cx, cy, r_outer=18, r_inner=8, points=5, fill=(255, 232, 130, 255), outline=None, ow=2):
    pts = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((s(cx + r * math.cos(ang)), s(cy + r * math.sin(ang))))
    if outline:
        draw.polygon(pts, fill=fill, outline=outline, width=s(ow))
    else:
        draw.polygon(pts, fill=fill)


def draw_sparkle(draw, cx, cy, r=14, fill=(255, 255, 255, 245)):
    pts = []
    for i in range(8):
        ang = i * math.pi / 4
        rad = r if i % 2 == 0 else r * 0.28
        pts.append((s(cx + rad * math.cos(ang)), s(cy + rad * math.sin(ang))))
    draw.polygon(pts, fill=fill)


def draw_balloon(draw, cx, cy, rx=28, ry=35, fill=(255, 175, 195, 235), string_len=95):
    # string
    draw.line(
        [(s(cx), s(cy + ry)), (s(cx - 8), s(cy + ry + string_len * 0.45)), (s(cx + 5), s(cy + ry + string_len))],
        fill=(255, 255, 255, 200),
        width=s(2.5),
    )
    # knot
    draw.polygon(
        [(s(cx - 5), s(cy + ry + 6)), (s(cx + 5), s(cy + ry + 6)), (s(cx), s(cy + ry - 2))],
        fill=fill,
    )
    # body
    draw.ellipse([s(cx - rx), s(cy - ry), s(cx + rx), s(cy + ry)], fill=fill)
    # highlight
    draw.ellipse(
        [s(cx - rx * 0.55), s(cy - ry * 0.55), s(cx - rx * 0.15), s(cy - ry * 0.1)],
        fill=(255, 255, 255, 165),
    )


def draw_bow(draw, cx, cy, size=1.0, fill=(255, 150, 190, 255), shade=(230, 105, 155, 255), outline=(255, 255, 255, 255)):
    k = size
    # tails
    left_tail = [
        (s(cx - 6 * k), s(cy + 4 * k)),
        (s(cx - 32 * k), s(cy + 44 * k)),
        (s(cx - 18 * k), s(cy + 36 * k)),
        (s(cx - 10 * k), s(cy + 48 * k)),
        (s(cx), s(cy + 10 * k)),
    ]
    right_tail = [
        (s(cx + 6 * k), s(cy + 4 * k)),
        (s(cx + 32 * k), s(cy + 44 * k)),
        (s(cx + 18 * k), s(cy + 36 * k)),
        (s(cx + 10 * k), s(cy + 48 * k)),
        (s(cx), s(cy + 10 * k)),
    ]
    draw.polygon(left_tail, fill=shade, outline=outline, width=s(3))
    draw.polygon(right_tail, fill=shade, outline=outline, width=s(3))
    # loops
    left_loop = [
        (s(cx), s(cy)),
        (s(cx - 42 * k), s(cy - 28 * k)),
        (s(cx - 48 * k), s(cy + 4 * k)),
        (s(cx - 34 * k), s(cy + 24 * k)),
    ]
    right_loop = [
        (s(cx), s(cy)),
        (s(cx + 42 * k), s(cy - 28 * k)),
        (s(cx + 48 * k), s(cy + 4 * k)),
        (s(cx + 34 * k), s(cy + 24 * k)),
    ]
    draw.polygon(left_loop, fill=fill, outline=outline, width=s(3.5))
    draw.polygon(right_loop, fill=fill, outline=outline, width=s(3.5))
    # inner folds
    draw.line([(s(cx - 10 * k), s(cy - 2 * k)), (s(cx - 28 * k), s(cy - 4 * k))], fill=shade, width=s(3))
    draw.line([(s(cx + 10 * k), s(cy - 2 * k)), (s(cx + 28 * k), s(cy - 4 * k))], fill=shade, width=s(3))
    # center knot
    draw.rounded_rectangle(
        [s(cx - 13 * k), s(cy - 12 * k), s(cx + 13 * k), s(cy + 12 * k)],
        radius=s(8 * k),
        fill=fill,
        outline=outline,
        width=s(3.5),
    )


def draw_bunny_mascot(draw, cx, cy, scale=1.0, body=(255, 255, 255, 255), line=(120, 155, 200, 255), bow_color=(160, 210, 250, 255), blush=(255, 185, 205, 210)):
    k = scale
    # white sticker halo
    halo = (255, 255, 255, 255)
    # floppy ears
    for side in (-1, 1):
        ear_box = [
            s(cx + side * 66 * k - 28 * k),
            s(cy - 8 * k - 14 * k),
            s(cx + side * 66 * k + 28 * k),
            s(cy + 28 * k),
        ]
        draw.ellipse([ear_box[0] - s(5), ear_box[1] - s(5), ear_box[2] + s(5), ear_box[3] + s(5)], fill=halo)
        draw.ellipse(ear_box, fill=body, outline=line, width=s(4 * k))
    # head
    hb = [s(cx - 56 * k), s(cy - 42 * k), s(cx + 56 * k), s(cy + 38 * k)]
    draw.ellipse([hb[0] - s(6), hb[1] - s(6), hb[2] + s(6), hb[3] + s(6)], fill=halo)
    draw.ellipse(hb, fill=body, outline=line, width=s(4 * k))
    # blush cheeks
    draw.ellipse([s(cx - 42 * k), s(cy + 4 * k), s(cx - 18 * k), s(cy + 20 * k)], fill=blush)
    draw.ellipse([s(cx + 18 * k), s(cy + 4 * k), s(cx + 42 * k), s(cy + 20 * k)], fill=blush)
    # eyes
    draw.ellipse([s(cx - 26 * k), s(cy - 6 * k), s(cx - 16 * k), s(cy + 6 * k)], fill=(95, 120, 155, 255))
    draw.ellipse([s(cx + 16 * k), s(cy - 6 * k), s(cx + 26 * k), s(cy + 6 * k)], fill=(95, 120, 155, 255))
    # mouth (cute w)
    draw.arc([s(cx - 12 * k), s(cy + 2 * k), s(cx), s(cy + 14 * k)], 0, 180, fill=line, width=s(3 * k))
    draw.arc([s(cx), s(cy + 2 * k), s(cx + 12 * k), s(cy + 14 * k)], 0, 180, fill=line, width=s(3 * k))
    # tiny bow near ear
    draw_bow(draw, cx + 38 * k, cy - 34 * k, size=0.36 * k, fill=bow_color, shade=line, outline=halo)


def draw_bear_mascot(draw, cx, cy, scale=1.0, fur=(240, 200, 165, 255), line=(140, 95, 70, 255), heart_color=(255, 120, 155, 255)):
    k = scale
    halo = (255, 255, 255, 255)
    for side in (-1, 1):
        eb = [s(cx + side * 34 * k - 16 * k), s(cy - 44 * k), s(cx + side * 34 * k + 16 * k), s(cy - 12 * k)]
        draw.ellipse([eb[0] - s(5), eb[1] - s(5), eb[2] + s(5), eb[3] + s(5)], fill=halo)
        draw.ellipse(eb, fill=fur, outline=line, width=s(3.5 * k))
    hb = [s(cx - 44 * k), s(cy - 36 * k), s(cx + 44 * k), s(cy + 36 * k)]
    draw.ellipse([hb[0] - s(5), hb[1] - s(5), hb[2] + s(5), hb[3] + s(5)], fill=halo)
    draw.ellipse(hb, fill=fur, outline=line, width=s(3.5 * k))
    # snout
    draw.ellipse([s(cx - 18 * k), s(cy - 2 * k), s(cx + 18 * k), s(cy + 22 * k)], fill=(255, 245, 235, 255))
    # eyes & nose
    draw.ellipse([s(cx - 20 * k), s(cy - 12 * k), s(cx - 11 * k), s(cy - 3 * k)], fill=(75, 50, 40, 255))
    draw.ellipse([s(cx + 11 * k), s(cy - 12 * k), s(cx + 20 * k), s(cy - 3 * k)], fill=(75, 50, 40, 255))
    draw.ellipse([s(cx - 6 * k), s(cy + 1 * k), s(cx + 6 * k), s(cy + 9 * k)], fill=(95, 60, 50, 255))
    draw.arc([s(cx - 10 * k), s(cy + 6 * k), s(cx), s(cy + 16 * k)], 0, 180, fill=line, width=s(2.5 * k))
    draw.arc([s(cx), s(cy + 6 * k), s(cx + 10 * k), s(cy + 16 * k)], 0, 180, fill=line, width=s(2.5 * k))
    # cheeks
    draw.ellipse([s(cx - 34 * k), s(cy + 1 * k), s(cx - 18 * k), s(cy + 13 * k)], fill=(255, 165, 180, 185))
    draw.ellipse([s(cx + 18 * k), s(cy + 1 * k), s(cx + 34 * k), s(cy + 13 * k)], fill=(255, 165, 180, 185))
    if heart_color:
        draw_heart(draw, cx, cy + 44 * k, size=14 * k, fill=heart_color, outline=halo, ow=3)


def draw_strawberry(draw, cx, cy, size=1.0, angle=0):
    k = size
    # white sticker shadow
    draw_heart(draw, cx, cy + 3 * k, size=24 * k, fill=(255, 255, 255, 245), angle=180 + angle)
    draw_heart(draw, cx, cy + 3 * k, size=20 * k, fill=(242, 78, 108, 255), angle=180 + angle)
    # seeds
    for dx, dy in [(-7, -2), (0, -4), (7, -2), (-4, 6), (4, 6), (0, 13)]:
        draw.ellipse(
            [s(cx + (dx - 1.4) * k), s(cy + (dy - 2) * k), s(cx + (dx + 1.4) * k), s(cy + (dy + 2) * k)],
            fill=(255, 232, 160, 255),
        )
    # green leaves
    for dx in (-9, 0, 9):
        draw.ellipse(
            [s(cx + (dx - 7) * k), s(cy - 22 * k), s(cx + (dx + 7) * k), s(cy - 10 * k)],
            fill=(95, 188, 120, 255),
            outline=(255, 255, 255, 240),
            width=s(2),
        )


def draw_sakura(draw, cx, cy, r=20, fill=(255, 198, 218, 245)):
    for i in range(5):
        ang = i * (2 * math.pi / 5) - math.pi / 2
        px = cx + math.cos(ang) * r * 0.56
        py = cy + math.sin(ang) * r * 0.56
        pr = r * 0.45
        draw.ellipse([s(px - pr), s(py - pr), s(px + pr), s(py + pr)], fill=fill)
    draw.ellipse([s(cx - r * 0.2), s(cy - r * 0.2), s(cx + r * 0.2), s(cy + r * 0.2)], fill=(255, 245, 210, 255))


def draw_candy_heart(draw, cx, cy, size=36, fill=(255, 195, 215, 255), text="LOVE", text_color=(210, 75, 115, 255), angle=0):
    draw_heart(draw, cx, cy, size=size + 4, fill=(255, 255, 255, 250), angle=angle)
    draw_heart(draw, cx, cy, size=size, fill=fill, angle=angle)
    font = load_font(FONT_ROUNDED, max(12, size * 0.34))
    draw.text((s(cx), s(cy - size * 0.08)), text, font=font, fill=text_color, anchor="mm")


def draw_bubbly_text(draw, text, cx, cy, size=56, fill=(255, 255, 255, 255), stroke=(95, 145, 195, 255), stroke_w=8, font_list=FONT_ROUNDED):
    font = load_font(font_list, size)
    # Soft white sticker outer halo
    draw.text(
        (s(cx), s(cy)),
        text,
        font=font,
        fill=fill,
        stroke_width=s(stroke_w + 5),
        stroke_fill=(255, 255, 255, 255),
        anchor="mm",
    )
    draw.text(
        (s(cx), s(cy)),
        text,
        font=font,
        fill=fill,
        stroke_width=s(stroke_w),
        stroke_fill=stroke,
        anchor="mm",
    )


def draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), outer_glow=(255, 255, 255, 120), bw=10):
    """Draw crisp rounded white frames with soft translucent drop shadow."""
    shadow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    for slot in slots:
        x, y, w, h, r = slot["x"], slot["y"], slot["width"], slot["height"], slot.get("radius", 20)
        sd.rounded_rectangle(
            [s(x - bw + 4), s(y - bw + 8), s(x + w + bw + 4), s(y + h + bw + 8)],
            radius=s(r + bw),
            fill=(70, 50, 75, 42),
        )
    img.alpha_composite(shadow_layer)

    d = ImageDraw.Draw(img)
    for slot in slots:
        x, y, w, h, r = slot["x"], slot["y"], slot["width"], slot["height"], slot.get("radius", 20)
        # White sticker border
        d.rounded_rectangle(
            [s(x - bw), s(y - bw), s(x + w + bw), s(y + h + bw)],
            radius=s(r + bw),
            fill=border_color,
        )
        # Clean inner photo cavity
        d.rounded_rectangle(
            [s(x), s(y), s(x + w), s(y + h)],
            radius=s(r),
            fill=(24, 34, 48, 255),
        )
        # Subtle inner edge glow
        d.rounded_rectangle(
            [s(x), s(y), s(x + w), s(y + h)],
            radius=s(r),
            outline=outer_glow,
            width=s(2),
        )


def draw_badge_pill(draw, cx, cy, w, h, fill, border, text, text_color, size=24):
    draw.rounded_rectangle(
        [s(cx - w / 2), s(cy - h / 2), s(cx + w / 2), s(cy + h / 2)],
        radius=s(h / 2),
        fill=fill,
        outline=border,
        width=s(4),
    )
    font = load_font(FONT_ROUNDED, size)
    draw.text((s(cx), s(cy)), text, font=font, fill=text_color, anchor="mm")


def draw_brand_footer(draw, cx, cy, color=(120, 150, 185, 210)):
    font = load_font(FONT_SANS, 16)
    draw.text((s(cx), s(cy)), "AMOREFRAME", font=font, fill=color, anchor="mm")


# --- 8 Cute Illustrated Template Builders ---
def build_sky_lovely_day(slots):
    img = vertical_gradient((216, 236, 255), (176, 216, 252))
    draw_polka_dots(img, (255, 255, 255, 95), spacing=56, radius=6)
    d = ImageDraw.Draw(img)

    # Pastel balloons flanking top
    draw_balloon(d, 48, 128, 28, 35, (255, 232, 130, 235), 110)
    draw_balloon(d, 96, 165, 24, 30, (255, 178, 200, 235), 85)
    draw_balloon(d, 514, 156, 25, 31, (255, 180, 198, 235), 95)
    draw_balloon(d, 558, 118, 28, 35, (255, 224, 122, 235), 120)

    # Top title
    draw_bubbly_text(d, "lovely", 300, 108, size=72, fill=(255, 255, 255, 255), stroke=(98, 146, 198, 255), stroke_w=8)
    draw_bubbly_text(d, "day", 300, 178, size=68, fill=(255, 255, 255, 255), stroke=(98, 146, 198, 255), stroke_w=8)

    # Clouds near bottom behind footer
    for cx, cy, sc in [(70, 1690, 1.8), (220, 1720, 1.9), (390, 1715, 1.9), (540, 1685, 1.8), (140, 1780, 2.2), (450, 1785, 2.2)]:
        draw_cloud(d, cx, cy, scale=sc, fill=(255, 255, 255, 235))

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Cute sticker accents around slots
    s0 = slots[0]
    draw_star(d, 52, s0["y"] + 40, 22, 10, fill=(255, 236, 125, 255), outline=(255, 255, 255, 255), ow=3)
    draw_bunny_mascot(d, 505, s0["y"] - 14, scale=0.62)
    draw_heart(d, 550, s0["y"] + 160, 18, fill=(255, 168, 195, 255), outline=(255, 255, 255, 255), ow=3)

    if len(slots) >= 2:
        s1 = slots[1]
        draw_cloud(d, 68, s1["y"] + 10, 0.55, outline=(130, 175, 220, 255), ow=3)
        draw_star(d, 548, s1["y"] + 80, 18, 8, fill=(255, 210, 185, 255), outline=(255, 255, 255, 255), ow=3)
    if len(slots) >= 3:
        s2 = slots[2]
        draw_sparkle(d, 50, s2["y"] + 120, 18)
        draw_bunny_mascot(d, 515, s2["y"] + 30, scale=0.52)

    # Big cute mascot + banner at bottom
    draw_bunny_mascot(d, 300, 1608, scale=1.28)
    draw_badge_pill(d, 300, 1696, 360, 62, (166, 214, 248, 255), (255, 255, 255, 255), "sweet clouds", (255, 255, 255, 255), size=32)
    draw_brand_footer(d, 300, 1758, (96, 138, 182, 230))
    return img


def build_cloud_sweet_moment(slots):
    img = vertical_gradient((240, 248, 255), (218, 237, 255))
    draw_gingham(img, (242, 249, 255), (186, 222, 250), alpha=125, cell=36, y_start=0, y_end=1800)
    # Clean airy top sky
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, s(260)], fill=(246, 251, 255, 235))

    # Stars at top
    for cx, cy, r, col in [
        (72, 92, 22, (255, 232, 135, 255)),
        (165, 130, 16, (186, 224, 255, 255)),
        (468, 95, 20, (255, 210, 225, 255)),
        (535, 148, 18, (255, 232, 135, 255)),
        (250, 72, 14, (255, 204, 222, 255)),
    ]:
        draw_star(d, cx, cy, r, r * 0.45, fill=col)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Top sleepy mascot sitting on first frame
    s0 = slots[0]
    draw_bunny_mascot(d, 300, s0["y"] - 95, scale=1.08, bow_color=(140, 198, 248, 255))
    draw_bubbly_text(d, "sweet moment", 300, s0["y"] - 14, size=48, fill=(255, 255, 255, 255), stroke=(92, 148, 202, 255), stroke_w=7)

    # Cute ribbon bows on frame side
    draw_bow(d, 56, s0["y"] + s0["height"] // 2, size=0.68, fill=(182, 222, 252, 255), shade=(118, 174, 224, 255))
    if len(slots) >= 2:
        s1 = slots[1]
        draw_heart(d, 548, s1["y"] + 40, 16, fill=(150, 205, 248, 255), outline=(255, 255, 255, 255), ow=3)
    if len(slots) >= 3:
        s2 = slots[2]
        draw_bow(d, 544, s2["y"] + s2["height"] - 30, size=0.66, fill=(182, 222, 252, 255), shade=(118, 174, 224, 255))

    # Bottom balloons + sticker label
    draw_balloon(d, 68, 1605, 24, 30, (255, 228, 130, 235), 85)
    draw_balloon(d, 118, 1635, 22, 28, (255, 180, 205, 235), 75)
    draw_bunny_mascot(d, 185, 1665, scale=0.88)
    draw_bubbly_text(d, "sweet", 412, 1605, size=46, fill=(255, 255, 255, 255), stroke=(88, 142, 198, 255), stroke_w=7)
    draw_bubbly_text(d, "little", 412, 1656, size=44, fill=(255, 255, 255, 255), stroke=(88, 142, 198, 255), stroke_w=7)
    draw_bubbly_text(d, "moment", 412, 1708, size=46, fill=(255, 255, 255, 255), stroke=(88, 142, 198, 255), stroke_w=7)
    draw_brand_footer(d, 300, 1762, (92, 138, 184, 225))
    return img


def build_pink_coquette_bow(slots):
    img = vertical_gradient((255, 234, 242), (255, 205, 224))
    draw_gingham(img, (255, 238, 245), (252, 192, 216), alpha=95, cell=40)
    d = ImageDraw.Draw(img)

    # Top coquette satin bow
    draw_bow(d, 300, 102, size=1.45, fill=(255, 138, 182, 255), shade=(222, 86, 138, 255))
    draw_bubbly_text(d, "sweetheart", 300, 218, size=62, fill=(255, 255, 255, 255), stroke=(218, 86, 136, 255), stroke_w=8)

    # Tiny floating hearts & sparkles
    for cx, cy, sz in [(74, 142, 18), (528, 138, 18), (112, 220, 12), (492, 222, 12)]:
        draw_heart(d, cx, cy, sz, fill=(255, 118, 168, 255), outline=(255, 255, 255, 255), ow=3)
    for cx, cy in [(152, 92), (448, 88), (58, 860), (545, 580)]:
        draw_sparkle(d, cx, cy, 16)

    # Delicate pearl line left & right
    for y in range(280, 1520, 34):
        d.ellipse([s(22), s(y - 7), s(36), s(y + 7)], fill=(255, 255, 255, 230))
        d.ellipse([s(564), s(y - 7), s(578), s(y + 7)], fill=(255, 255, 255, 230))

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Frame corner bows
    draw_bow(d, 76, slots[0]["y"] + 6, size=0.62, fill=(255, 148, 188, 255), shade=(222, 86, 138, 255))
    draw_bow(d, 526, slots[-1]["y"] + slots[-1]["height"] - 6, size=0.62, fill=(255, 148, 188, 255), shade=(222, 86, 138, 255))

    # Bottom bunny with pink bow & badge
    draw_bunny_mascot(d, 300, 1605, scale=1.18, line=(196, 98, 138, 255), bow_color=(255, 142, 184, 255), blush=(255, 160, 190, 220))
    draw_badge_pill(d, 300, 1696, 330, 56, (238, 108, 154, 255), (255, 255, 255, 255), "forever yours", (255, 255, 255, 255), size=28)
    draw_brand_footer(d, 300, 1756, (192, 88, 130, 230))
    return img


def build_strawberry_milk(slots):
    img = vertical_gradient((255, 228, 236), (255, 194, 212))
    draw_polka_dots(img, (255, 255, 255, 120), spacing=48, radius=7)
    d = ImageDraw.Draw(img)

    # Top cute strawberries & bubbly title
    draw_strawberry(d, 96, 135, 1.35, angle=-14)
    draw_strawberry(d, 504, 138, 1.35, angle=14)
    draw_bubbly_text(d, "berry", 300, 106, size=68, fill=(255, 255, 255, 255), stroke=(224, 68, 102, 255), stroke_w=8)
    draw_bubbly_text(d, "sweet", 300, 178, size=66, fill=(255, 240, 244, 255), stroke=(224, 68, 102, 255), stroke_w=8)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Stickers on edges
    draw_strawberry(d, 54, slots[0]["y"] + 160, 0.9, angle=-10)
    draw_heart(d, 548, slots[0]["y"] + 90, 18, fill=(255, 100, 136, 255), outline=(255, 255, 255, 255), ow=3)
    if len(slots) >= 2:
        draw_bow(d, 540, slots[1]["y"] + 20, size=0.58, fill=(255, 120, 152, 255), shade=(215, 65, 98, 255))
    draw_strawberry(d, 544, slots[-1]["y"] + 150, 0.85, angle=12)

    # Bottom bear + badge
    draw_bear_mascot(d, 170, 1625, scale=1.08, fur=(248, 214, 196), line=(168, 92, 96), heart_color=(242, 82, 112, 255))
    draw_badge_pill(d, 404, 1625, 270, 58, (242, 86, 118, 255), (255, 255, 255, 255), "love & milk", (255, 255, 255, 255), size=28)
    draw_strawberry(d, 476, 1696, 0.82, angle=8)
    draw_heart(d, 326, 1696, 14, fill=(255, 255, 255, 240))
    draw_brand_footer(d, 300, 1756, (194, 72, 102, 230))
    return img


def build_candy_hearts(slots):
    img = vertical_gradient((252, 232, 255), (255, 218, 235))
    draw_gingham(img, (254, 240, 252), (242, 200, 242), alpha=80, cell=42)
    d = ImageDraw.Draw(img)

    # Top candy hearts + title
    draw_candy_heart(d, 102, 126, 42, (255, 192, 215, 255), "XOXO", (202, 68, 116, 255), angle=-10)
    draw_candy_heart(d, 498, 128, 42, (206, 238, 255, 255), "LOVE", (74, 134, 192, 255), angle=12)
    draw_bubbly_text(d, "be mine", 300, 165, size=66, fill=(255, 255, 255, 255), stroke=(206, 98, 164, 255), stroke_w=8)
    draw_sparkle(d, 300, 74, 18)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Scattered candy hearts along sides
    draw_candy_heart(d, 56, slots[0]["y"] + 88, 26, (255, 236, 162, 255), "CUTIE", (190, 128, 44, 255), angle=-12)
    draw_candy_heart(d, 542, slots[-1]["y"] + 78, 26, (214, 198, 255, 255), "HUGS", (112, 82, 182, 255), angle=10)
    for cx, cy in [(545, slots[0]["y"] + 210), (54, slots[-1]["y"] + 160)]:
        draw_star(d, cx, cy, 16, 7, fill=(255, 230, 135, 255), outline=(255, 255, 255, 255), ow=2)

    # Bottom balloons + candy trio
    draw_balloon(d, 80, 1612, 22, 27, (255, 196, 224, 235), 80)
    draw_balloon(d, 520, 1612, 22, 27, (216, 200, 255, 235), 80)
    draw_candy_heart(d, 208, 1630, 34, (255, 188, 212, 255), "YOU", (198, 66, 114, 255), angle=-8)
    draw_candy_heart(d, 300, 1616, 36, (255, 234, 168, 255), "AND", (176, 118, 40, 255), angle=0)
    draw_candy_heart(d, 392, 1630, 34, (198, 235, 255, 255), "ME", (72, 130, 186, 255), angle=8)
    draw_badge_pill(d, 300, 1702, 320, 52, (255, 255, 255, 240), (222, 138, 192, 255), "sweethearts club", (196, 86, 152, 255), size=24)
    draw_brand_footer(d, 300, 1758, (166, 98, 156, 225))
    return img


def build_love_letter_mail(slots):
    img = vertical_gradient((255, 245, 240), (255, 226, 230))
    draw_diagonal_stripes(img, (240, 112, 140), (156, 196, 236), stripe_w=26, border_thickness=18)
    d = ImageDraw.Draw(img)

    # Top cute envelope icon + title
    ex, ey = 300, 96
    d.rounded_rectangle([s(ex - 58), s(ey - 34), s(ex + 58), s(ey + 34)], radius=s(10), fill=(255, 255, 255, 255), outline=(228, 108, 138, 255), width=s(4))
    d.polygon([(s(ex - 56), s(ey - 30)), (s(ex), s(ey + 8)), (s(ex + 56), s(ey - 30))], fill=(255, 224, 232, 255), outline=(228, 108, 138, 255), width=s(3))
    draw_heart(d, ex, ey + 2, 15, fill=(228, 68, 106, 255), outline=(255, 255, 255, 255), ow=2)

    draw_bubbly_text(d, "love letter", 300, 194, size=62, fill=(255, 255, 255, 255), stroke=(210, 82, 116, 255), stroke_w=7, font_list=FONT_SCRIPT)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Postage stamp sticker on side
    stx, sty = 514, slots[0]["y"] + 16
    d.rounded_rectangle([s(stx - 28), s(sty - 34), s(stx + 28), s(sty + 34)], radius=s(6), fill=(255, 255, 255, 255), outline=(224, 104, 132, 255), width=s(3))
    draw_heart(d, stx, sty - 4, 14, fill=(240, 104, 138, 255))
    d.text((s(stx), s(sty + 20)), "2027", font=load_font(FONT_SANS, 12), fill=(192, 82, 112, 255), anchor="mm")

    # Bottom wax-seal love note
    draw_badge_pill(d, 300, 1612, 410, 64, (255, 255, 255, 248), (228, 118, 146, 255), "signed with love", (204, 72, 108, 255), size=28)
    draw_heart(d, 102, 1612, 18, fill=(238, 92, 128, 255), outline=(255, 255, 255, 255), ow=3)
    draw_heart(d, 498, 1612, 18, fill=(238, 92, 128, 255), outline=(255, 255, 255, 255), ow=3)
    draw_bubbly_text(d, "xoxo", 300, 1688, size=48, fill=(255, 224, 232, 255), stroke=(204, 78, 112, 255), stroke_w=6)
    draw_brand_footer(d, 300, 1748, (186, 86, 112, 225))
    return img


def build_sakura_date(slots):
    img = vertical_gradient((255, 236, 244), (255, 198, 218))
    d = ImageDraw.Draw(img)

    # Drifting sakura blossoms in background
    blossoms = [
        (64, 78, 24), (534, 92, 26), (168, 54, 15), (434, 62, 18),
        (48, 420, 18), (552, 540, 20), (48, 960, 20), (548, 1080, 18),
        (76, 1560, 24), (522, 1570, 26), (190, 1720, 18), (420, 1730, 18),
    ]
    for cx, cy, r in blossoms:
        draw_sakura(d, cx, cy, r, fill=(255, 182, 208, 220))
        draw_sakura(d, cx, cy, r * 0.72, fill=(255, 226, 236, 245))

    draw_bubbly_text(d, "sakura", 300, 112, size=68, fill=(255, 255, 255, 255), stroke=(224, 108, 148, 255), stroke_w=8)
    draw_bubbly_text(d, "date", 300, 184, size=64, fill=(255, 240, 246, 255), stroke=(224, 108, 148, 255), stroke_w=8)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    # Cute white bunny & blossoms around slots
    draw_bunny_mascot(d, 504, slots[0]["y"] - 8, scale=0.58, line=(208, 114, 146, 255), bow_color=(255, 168, 198, 255))
    draw_sakura(d, 62, slots[-1]["y"] + 34, 22)

    draw_badge_pill(d, 300, 1612, 340, 62, (255, 255, 255, 248), (242, 146, 182, 255), "blooming with you", (214, 88, 134, 255), size=26)
    draw_sakura(d, 300, 1692, 24)
    draw_brand_footer(d, 300, 1756, (196, 98, 136, 230))
    return img


def build_dreamy_bear_hug(slots):
    img = vertical_gradient((255, 232, 236), (255, 212, 200))
    draw_gingham(img, (255, 240, 238), (250, 198, 192), alpha=88, cell=38)
    d = ImageDraw.Draw(img)

    # Fluffy clouds at top
    draw_cloud(d, 90, 90, 0.9, fill=(255, 255, 255, 220))
    draw_cloud(d, 510, 96, 0.9, fill=(255, 255, 255, 220))
    draw_bubbly_text(d, "hug & kiss", 300, 166, size=62, fill=(255, 255, 255, 255), stroke=(198, 116, 112, 255), stroke_w=8)
    draw_heart(d, 300, 74, 20, fill=(255, 132, 158, 255), outline=(255, 255, 255, 255), ow=3)

    draw_slot_frames(img, slots, border_color=(255, 255, 255, 255), bw=9)

    draw_heart(d, 54, slots[0]["y"] + 84, 16, fill=(255, 148, 168, 255), outline=(255, 255, 255, 255), ow=3)
    draw_sparkle(d, 546, slots[0]["y"] + 160, 16)

    # Two cuddling bears at the bottom with floating heart between them
    draw_bear_mascot(d, 218, 1628, scale=0.96, fur=(240, 200, 168), line=(142, 92, 72), heart_color=None)
    draw_bear_mascot(d, 382, 1628, scale=0.96, fur=(255, 246, 238), line=(164, 118, 102), heart_color=None)
    draw_heart(d, 300, 1572, 22, fill=(255, 108, 142, 255), outline=(255, 255, 255, 255), ow=3)

    draw_badge_pill(d, 300, 1706, 330, 50, (255, 255, 255, 245), (222, 136, 136, 255), "always together", (184, 88, 92, 255), size=24)
    draw_brand_footer(d, 300, 1758, (176, 98, 96, 225))
    return img


DESIGNS = [
    {
        "designId": "sky-lovely-day",
        "name": "Lovely Day",
        "subtitle": "Sky clouds, balloons & bunny",
        "popular": True,
        "builder": build_sky_lovely_day,
    },
    {
        "designId": "cloud-sweet-moment",
        "name": "Sweet Moment",
        "subtitle": "Baby-blue gingham & ribbons",
        "popular": True,
        "builder": build_cloud_sweet_moment,
    },
    {
        "designId": "pink-coquette-bow",
        "name": "Coquette Bow",
        "subtitle": "Blush pink bows & pearls",
        "popular": True,
        "builder": build_pink_coquette_bow,
    },
    {
        "designId": "strawberry-milk",
        "name": "Strawberry Milk",
        "subtitle": "Pink polka dots & berries",
        "popular": True,
        "builder": build_strawberry_milk,
    },
    {
        "designId": "candy-hearts",
        "name": "Candy Hearts",
        "subtitle": "Sweetheart pastel candy",
        "popular": False,
        "builder": build_candy_hearts,
    },
    {
        "designId": "love-letter-mail",
        "name": "Love Letter",
        "subtitle": "Airmail envelope & stamp",
        "popular": False,
        "builder": build_love_letter_mail,
    },
    {
        "designId": "sakura-date",
        "name": "Sakura Date",
        "subtitle": "Pink blossoms & bunny",
        "popular": False,
        "builder": build_sakura_date,
    },
    {
        "designId": "dreamy-bear-hug",
        "name": "Bear Hug",
        "subtitle": "Peach plaid & cute bears",
        "popular": False,
        "builder": build_dreamy_bear_hug,
    },
]


def main():
    existing = []
    if MANIFEST_PATH.exists():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    new_ids = {d["designId"] for d in DESIGNS}
    kept = [item for item in existing if item.get("designId") not in new_ids]

    generated = []
    for design in DESIGNS:
        for shot_count in (1, 2, 3, 4):
            slots = get_slots(shot_count)
            canvas = design["builder"](slots).convert("RGB")
            final_img = canvas.resize((OUT_W, OUT_H), Image.Resampling.LANCZOS)
            filename = f"{design['designId']}-{shot_count}.jpg"
            final_img.save(OUT_DIR / filename, "JPEG", quality=92, optimize=True)

            entry = {
                "id": f"{design['designId']}-{shot_count}",
                "designId": design["designId"],
                "name": design["name"],
                "subtitle": design["subtitle"],
                "shotCount": shot_count,
                "imageSrc": f"/photostrips/{filename}",
                "width": OUT_W,
                "height": OUT_H,
                "slots": slots,
            }
            if design["popular"]:
                entry["popular"] = True
            generated.append(entry)
            print(f"Generated {filename}")

    MANIFEST_PATH.write_text(
        json.dumps(kept + generated, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Total templates in manifest: {len(kept) + len(generated)}")


if __name__ == "__main__":
    main()
