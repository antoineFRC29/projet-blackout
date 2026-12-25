"""Builds the board's artwork in src/assets/board from the creator's originals (Fichier Cartes/).

Run from the project root: python3 tools/build-board-art.py [map] [paper] [medals] [tokens] [backdrop] [cardback] [controls]
The road follows src/game/boardGeometry.ts: change both together.
Needs Pillow only.
"""
import glob
import math
import random
import sys
import unicodedata
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

OUT = "src/assets/board/"
CASES = "Fichier Cartes/Carte et Cases autres/"
# Same numbers as defaultBoardConfig.
W, H, COLS, MARGIN, START_Y, GAP = 366, 2548, 4, 50, 110, 132
COUNT, FINISH, BULGE = 67, (183, 2402), 58
S = 2  # exported pixels per board unit
INK = (84, 52, 20)
rnd = random.Random(7)


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if ord(c) < 128)


def character(key):
    return Image.open(next(f for f in glob.glob("Fichier Cartes/Carte Personnages/*.png") if key in plain(f))).convert("RGB")


def noise(size, blur, contrast=1.0):
    """Seamless grey noise, 128-centred."""
    if blur > 8:
        # Wide clouds: a few random dots stretched smoothly (blurring fine noise this much leaves visible steps).
        m = max(3, round(size[0] / blur / 2))
        dots = Image.new("L", (m, m))
        dots.putdata([rnd.randrange(256) for _ in range(m * m)])
        t = Image.new("L", (m * 3, m * 3))
        for i in range(9):
            t.paste(dots, (i % 3 * m, i // 3 * m))
        t = t.resize((size[0] * 3, size[1] * 3), Image.BICUBIC).crop((size[0], size[1], size[0] * 2, size[1] * 2))
        return t.point(lambda v: int(128 + (v - 128) * contrast))
    n = Image.effect_noise(size, 90)
    t = Image.new("L", (size[0] * 3, size[1] * 3))
    for i in range(9):
        t.paste(n, (i % 3 * size[0], i // 3 * size[1]))
    t = t.filter(ImageFilter.GaussianBlur(blur)).crop((size[0], size[1], size[0] * 2, size[1] * 2))
    t = ImageOps.autocontrast(t, cutoff=1)
    return t.point(lambda v: int(128 + (v - 128) * contrast))


# ---------------------------------------------------------------- engravings

def engrave(im, box, width, tone=0.45, fade=(0.07, 0.08, 0.07, 0.1), oval=False, strength=0.6):
    """Turns a crop of a painting into a sepia ink drawing with soft edges."""
    g = ImageOps.autocontrast(im.crop(box).convert("L"), cutoff=1)
    w = int(width * S)
    h = int(w * g.height / g.width)
    g = g.resize((w, h), Image.LANCZOS)
    inv = ImageOps.invert(g).filter(ImageFilter.GaussianBlur(5))
    line = Image.new("L", g.size)
    line.putdata([min(255, x * 255 // max(1, 255 - y)) for x, y in zip(g.getdata(), inv.getdata())])
    line = line.point(lambda v: max(0, min(255, int((v - 150) * 255 / 95))))
    ink = ImageOps.invert(ImageChops.multiply(line, g.point(lambda v: int(255 - (255 - v) * tone))))
    k = Image.new("L", g.size, 0)
    d = ImageDraw.Draw(k)
    if oval:
        p = min(w, h) * 0.1
        d.rounded_rectangle((p, p, w - p, h - p), min(w, h) * 0.32, fill=255)
        k = k.filter(ImageFilter.GaussianBlur(p * 0.6))
    else:
        l, t, r, b = fade[0] * w, fade[1] * h, fade[2] * w, fade[3] * h
        d.rectangle((l, t, w - r, h - b), fill=255)
        k = k.filter(ImageFilter.GaussianBlur(min(l, t, r, b) * 0.55))
    return ImageChops.multiply(ink, k).point(lambda v: int(v * strength))


def row_y(r):
    return START_Y + r * GAP


def gap_y(r):
    return row_y(r) + 64


def toast():
    """Two of Germain's tankards knocked together."""
    mug = mug_art()
    n = mug.width
    im = Image.new("RGBA", (int(n * 1.75), int(n * 1.2)), (255, 255, 255, 255))
    right = mug.rotate(14, Image.BICUBIC)
    left = ImageOps.mirror(mug).rotate(-14, Image.BICUBIC)
    y = int(n * 0.16)
    im.alpha_composite(left, (int(n * 0.08), y))
    im.alpha_composite(right, (int(n * 0.67), y))
    d = ImageDraw.Draw(im)
    cx, cy = im.width / 2, n * 0.24
    for a, l in ((-90, 60), (-65, 46), (-115, 46), (-42, 36), (-138, 36)):
        c, q = math.cos(math.radians(a)), math.sin(math.radians(a))
        d.line([(cx + c * 34, cy + q * 34), (cx + c * (34 + l), cy + q * (34 + l))], fill=(20, 12, 6, 255), width=9)
    return im.convert("RGB")


def vials():
    """Three sorcerer's flasks: turned solids, shaded like glass, with ink outlines and hatching."""
    w, h = 1000, 720
    im = Image.new("L", (w, h), 255)
    px = im.load()
    flasks = (
        # centre, base, outline as (height above the base, radius), liquid level, tone
        (166, 655, [(0, 138), (16, 156), (72, 148), (180, 98), (276, 50), (314, 41), (396, 41), (410, 53), (427, 53)], 150, 0.85),
        (832, 660, [(0, 108), (15, 128), (154, 130), (215, 118), (256, 59), (307, 51), (322, 69), (343, 69)], 170, 0.95),
        (500, 670, [(0, 60), (10, 88), (50, 142), (110, 166), (170, 158), (226, 118), (268, 60), (300, 44), (430, 40), (444, 54), (460, 54)], 158, 0.62),
    )
    for cx, base, outline, level, tone in flasks:
        for (h0, r0), (h1, r1) in zip(outline, outline[1:]):
            for q in range(h0, h1):
                t = (q - h0) / (h1 - h0)
                r = r0 + (r1 - r0) * (t * t * (3 - 2 * t))
                slope = (r1 - r0) / (h1 - h0)
                y = base - q
                for x in range(int(cx - r), int(cx + r) + 1):
                    u = max(-1, min(1, (x - cx) / r))
                    nz = math.sqrt(1 - u * u)
                    up = -slope / math.hypot(1, slope)
                    light = max(0, -0.55 * u + 0.5 * up + 0.6 * nz)
                    dip = 0.17 * nz
                    front, back = level - r * dip, level + r * dip
                    if q < front:
                        v = 255 * (0.2 + 0.72 * light * (1.15 - tone * 0.55))
                        # Hatching bent around the belly, on the shaded side only.
                        if light < 0.62 and math.sin((q + r * dip) * 0.62) > 0.25 + light:
                            v *= 0.55
                    elif q < back:
                        v = 205
                    else:
                        v = 238 - 60 * max(0, u) ** 2
                    if abs(q - front) < 3 or abs(q - back) < 2:
                        v = 60
                    # Window light sliding down the left side, a thinner one on the right.
                    if -0.72 < u < -0.52 and 0.1 < q / outline[-1][0] < 0.86:
                        v = 255
                    if 0.7 < u < 0.76 and q < level * 0.8:
                        v = max(v, 225)
                    if r * (1 - abs(u)) < 6 * math.hypot(1, slope) ** 0.8:
                        v = 25
                    px[x, y] = int(max(0, min(255, v)))
    d = ImageDraw.Draw(im)
    for cx, base, outline, level, _ in flasks:
        top, r = base - outline[-1][0], outline[-1][1]
        d.ellipse((cx - outline[0][1], base - 9, cx + outline[0][1], base + 7), fill=40)
        d.ellipse((cx - r, top - 10, cx + r, top + 10), fill=225, outline=25, width=5)
        for _ in range(9):
            b = rnd.uniform(5, 13)
            bx, by = cx + rnd.uniform(-0.5, 0.5) * outline[2][1], base - rnd.uniform(0.15, 0.85) * level
            d.ellipse((bx - b, by - b, bx + b, by + b), fill=235, outline=40, width=3)
    # Corks in the two side flasks; the tall one is left open and smokes.
    for cx, top, r in ((166, 655 - 427, 37), (832, 660 - 343, 49)):
        d.polygon([(cx - r, top + 4), (cx - r - 6, top - 46), (cx + r + 6, top - 46), (cx + r, top + 4)], fill=170, outline=25, width=5)
        d.ellipse((cx - r - 6, top - 56, cx + r + 6, top - 36), fill=215, outline=25, width=5)
        for _ in range(16):
            x, y = cx + rnd.uniform(-r, r), top - rnd.uniform(4, 34)
            d.line((x, y, x + rnd.uniform(3, 9), y + 2), fill=60, width=3)
    for k, (amp, lean) in enumerate(((26, 40), (18, -26), (30, 10))):
        pts = [(500 + (k - 1) * 13 + lean * t + amp * t * math.sin(t * 7 + k * 2), 200 - t * 185) for t in (i / 40 for i in range(41))]
        d.line(pts, fill=95, width=6, joint="curve")
    im = im.filter(ImageFilter.GaussianBlur(1.2)).convert("RGB")
    return ImageOps.expand(im, 30, "white")


# ---------------------------------------------------------------- road

def road_points():
    pts = []
    step = (W - MARGIN * 2) / (COLS - 1)
    for i in range(COUNT - 1):
        r, c = divmod(i, COLS)
        pts.append((MARGIN + (c if r % 2 == 0 else COLS - 1 - c) * step, row_y(r), 1 if r % 2 == 0 else -1))
    pts.append((*FINISH, 1))
    out = []
    for a, b in zip(pts, pts[1:]):
        if a[1] == b[1]:
            c1, c2 = (a[0], a[1]), (b[0], b[1])
        elif abs(a[0] - b[0]) < 1:
            c1, c2 = (a[0] + a[2] * BULGE, a[1]), (b[0] + a[2] * BULGE, b[1])
        else:
            c1, c2 = (a[0] + BULGE, a[1]), (b[0], a[1] + BULGE)
        for k in range(200):
            t = k / 200
            u = 1 - t
            out.append(tuple(u**3 * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t**3 * b[j] for j in (0, 1)))
    # Even steps of half a unit along the way.
    even, carry = [out[0]], 0.0
    for p, q in zip(out, out[1:]):
        d = math.dist(p, q)
        while d and carry + d >= 0.5:
            f = (0.5 - carry) / d
            p = (p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f)
            d = math.dist(p, q)
            carry = 0.0
            even.append(p)
        carry += d
    return even


def draw_road(canvas):
    k = 2  # supersampling
    z = S * k
    path = road_points()
    n = len(path)

    def at(s, t):
        i = max(1, min(n - 2, int(s * 2)))
        (x0, y0), (x1, y1) = path[i - 1], path[i + 1]
        L = math.hypot(x1 - x0, y1 - y0) or 1
        x, y = path[i]
        return ((x - (y1 - y0) / L * t) * z, (y + (x1 - x0) / L * t) * z)

    layer = Image.new("RGBA", (W * z, H * z), (*INK, 0))
    d = ImageDraw.Draw(layer)
    half, lanes = 13.5, 4
    # Worn earth under the stones, with an uneven edge.
    for i in range(0, n, 3):
        r = (half + 2.2 + rnd.uniform(-0.8, 0.8)) * z
        x, y = path[i][0] * z, path[i][1] * z
        d.ellipse((x - r, y - r, x + r, y + r), fill=(146, 109, 62, 255))
    lane = half * 2 / lanes
    total = n / 2
    for j in range(lanes):
        s = rnd.uniform(-6, 0)
        while s < total:
            length = rnd.uniform(6.5, 11.5)
            a, b = s + 0.55, s + length - 0.55
            t0, t1 = -half + j * lane + 0.5, -half + (j + 1) * lane - 0.5
            c = 1.5
            q = lambda v: v + rnd.uniform(-0.35, 0.35)
            shape = [(a + c, t0), ((a + b) / 2, t0 - 0.2), (b - c, t0), (b, t0 + c), (b, t1 - c), (b - c, t1), ((a + b) / 2, t1 + 0.2), (a + c, t1), (a, t1 - c), (a, t0 + c)]
            poly = [at(q(u), q(v)) for u, v in shape]
            v = rnd.uniform(-1, 1)
            base = (208 + 13 * v, 179 + 12 * v, 128 + 12 * v)
            d.polygon(poly, fill=tuple(int(e * 0.84) for e in base) + (255,))
            # Lit from above: the same stone, slightly smaller and higher.
            cx = sum(p[0] for p in poly) / len(poly)
            cy = sum(p[1] for p in poly) / len(poly)
            d.polygon([(cx + (x - cx) * 0.86, cy + (y - cy) * 0.8 - 0.35 * z) for x, y in poly], fill=tuple(int(e) for e in base) + (255,))
            s += length
    layer = layer.resize((W * S, H * S), Image.LANCZOS)
    shadow = Image.new("RGBA", layer.size, (60, 34, 10, 0))
    shadow.putalpha(layer.getchannel("A").filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.45)))
    canvas.alpha_composite(shadow, (0, 3))
    canvas.alpha_composite(layer)


# ---------------------------------------------------------------- map

def mug_ring(d, x, y, r, a):
    for k in range(3):
        o = k * 0.9
        s = rnd.uniform(0, 360)
        d.arc([v * S for v in (x - r - o, y - r + o, x + r - o, y + r + o)], s, s + rnd.uniform(200, 320), fill=a, width=rnd.choice((2, 3)))


def banner(canvas, x, y, colour, emblem):
    k = 4
    w, h = 46, 128
    im = Image.new("RGBA", ((w + 12) * S * k, (h + 14) * S * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    z = S * k
    P = lambda pts: [((px + 6) * z, (py + 6) * z) for px, py in pts]
    cloth = P([(0, 4), (w, 4), (w, h - 6), (w / 2, h - 26), (0, h - 6)])
    d.polygon(cloth, fill=(*colour, 255))
    inner = P([(4, 4), (w - 4, 4), (w - 4, h - 14), (w / 2, h - 31), (4, h - 14)])
    d.line(inner + inner[:1], fill=(222, 184, 104, 255), width=int(1.2 * z), joint="curve")
    d.line(cloth + cloth[:1], fill=(58, 30, 12, 255), width=int(1.3 * z), joint="curve")
    # Folds.
    folds = Image.new("L", im.size, 0)
    f = ImageDraw.Draw(folds)
    for fx in (11, 24, 36):
        f.rectangle([(fx + 6) * z, 10 * z, (fx + 10) * z, h * z], fill=70)
    folds = ImageChops.multiply(folds.filter(ImageFilter.GaussianBlur(1.6 * z)), im.getchannel("A"))
    im.paste((30, 12, 4, 255), (0, 0), folds)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([1 * z, 6 * z, (w + 11) * z, 11 * z], 2.4 * z, fill=(92, 58, 28, 255), outline=(50, 27, 10, 255), width=int(z))
    for ex in (3, w + 9):
        d.ellipse([(ex - 3) * z, 5.2 * z, (ex + 3) * z, 11.8 * z], fill=(201, 162, 74, 255), outline=(58, 30, 12, 255), width=int(z))
    gold = (232, 198, 120, 255)
    cx, cy = w / 2, 50
    if emblem == "crown":
        d.polygon(P([(cx - 13, cy + 8), (cx - 15, cy - 9), (cx - 7, cy - 1), (cx, cy - 13), (cx + 7, cy - 1), (cx + 15, cy - 9), (cx + 13, cy + 8)]), fill=gold)
        d.polygon(P([(cx - 13, cy + 10), (cx + 13, cy + 10), (cx + 13, cy + 14), (cx - 13, cy + 14)]), fill=gold)
    else:
        d.polygon(P([(cx - 11, cy - 7), (cx + 6, cy - 7), (cx + 8, cy + 14), (cx - 13, cy + 14)]), fill=gold)
        d.arc([v * z for v in (cx + 8, cy + 1, cx + 21, cy + 16)], -90, 90, fill=gold, width=int(3 * z))
        for bx, by, r in ((cx - 9, cy - 9, 4.5), (cx - 2, cy - 11, 5.5), (cx + 5, cy - 9, 4.5)):
            d.ellipse([(bx + 6 - r) * z, (by + 6 - r) * z, (bx + 6 + r) * z, (by + 6 + r) * z], fill=gold)
    im = im.resize((im.width // k, im.height // k), Image.LANCZOS)
    sh = Image.new("RGBA", im.size, (50, 26, 6, 0))
    sh.putalpha(im.getchannel("A").filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * 0.5)))
    pos = (int((x - w / 2 - 6) * S), int(y * S))
    canvas.alpha_composite(sh, (max(0, pos[0]), pos[1] + 5))
    canvas.alpha_composite(im, (max(0, pos[0]), pos[1]))


def build_map():
    ac = Image.open(CASES + "carte action.png").convert("RGB")
    ev = Image.open(CASES + "carte évenement.png").convert("RGB")
    ink = Image.new("L", (W * S, H * S), 0)

    def put(mask, x, y):
        """Lays a drawing down: x and y are its centre, in board units."""
        box = (int(x * S - mask.width / 2), int(y * S - mask.height / 2))
        full = Image.new("L", ink.size, 0)
        full.paste(mask, box)
        ink.paste(ImageChops.lighter(ink, full))

    # The tavern, the way out through the village, the drunken road, the wilds, the castle.
    put(engrave(ac, (110, 120, 755, 965), 366), 183, 344)
    v = lambda key, box, w, x, r, **k: put(engrave(character(key), box, w, oval=True, tone=0.3, **k), x, gap_y(r))
    vi = lambda im, box, w, x, r: put(engrave(im, box or (0, 0, *im.size), w, oval=True, tone=0.3), x, gap_y(r))
    v("germain", (70, 215, 345, 500), 116, 92, 4)
    v("erwann", (75, 215, 290, 470), 104, 268, 4)
    v("nathana", (70, 560, 270, 880), 82, 100, 5)
    v("nathana", (520, 370, 785, 640), 122, 256, 5)
    vi(ac, (112, 292, 212, 392), 104, 102, 6)
    v("boiteux", (590, 380, 775, 660), 84, 262, 6)
    put(engrave(ev, (118, 345, 748, 1015), 366, fade=(0.07, 0.1, 0.07, 0.09)), 183, 1252)
    # Rows 40-43, 46-47 and 50-51 are left bare on purpose: the creator found the map too busy.
    vi(toast(), None, 128, 256, 11)
    vi(ev, (546, 484, 622, 566), 100, 104, 12)
    v("lucien", (90, 700, 330, 970), 108, 256, 13)
    flasks = vials()
    put(engrave(flasks, (0, 0, *flasks.size), 142, tone=0.5, fade=(0.01, 0.06, 0.01, 0.01), strength=0.74), 252, gap_y(14) + 1)
    put(engrave(ev, (300, 125, 748, 388), 366, fade=(0.08, 0.1, 0.08, 0.12), strength=0.7), 183, 2200)

    canvas = Image.new("RGBA", ink.size, (*INK, 0))
    canvas.putalpha(ink)
    # Tankard rings left on the paper. No red wine: the creator wants the drawings colourless.
    stains = Image.new("L", ink.size, 0)
    d = ImageDraw.Draw(stains)
    for x, y, r, a in ((300, 1000, 30, 90), (64, 1500, 26, 80), (180, 1690, 32, 70), (60, 2130, 24, 70), (30, 640, 22, 60)):
        mug_ring(d, x, y, r, a)
    st = Image.new("RGBA", ink.size, (110, 66, 22, 0))
    st.putalpha(stains.filter(ImageFilter.GaussianBlur(1.4)))
    canvas.alpha_composite(st)
    draw_road(canvas)
    banner(canvas, 45, FINISH[1] - 78, (122, 36, 24), "crown")
    banner(canvas, 321, FINISH[1] - 78, (38, 66, 100), "mug")
    canvas.save(OUT + "map.webp", quality=62, alpha_quality=55, method=6)


def build_paper():
    n = 512
    size = (n, n)
    big, mid, fine = noise(size, 60, 0.9), noise(size, 14, 0.8), noise(size, 0.8, 0.5)
    fibres = Image.effect_noise((n, n // 24), 80).resize(size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(1))
    px = []
    for a, b, c, f in zip(big.getdata(), mid.getdata(), fine.getdata(), fibres.getdata()):
        v = (a - 128) * 0.1 + (b - 128) * 0.07 + (c - 128) * 0.09 + (f - 128) * 0.05
        px.append(tuple(min(255, int(e)) for e in (228 + v, 206 + v * 1.1, 158 + v * 1.35)))
    im = Image.new("RGB", size)
    im.putdata(px)
    im.save(OUT + "paper.webp", quality=60, method=6)


# ---------------------------------------------------------------- backdrop

def lit(height, px, strength):
    """Shades a seamless base image with a relief lit from above."""
    up, down = ImageChops.offset(height, 0, 2), ImageChops.offset(height, 0, -2)
    out = Image.new("RGB", height.size)
    out.putdata([tuple(max(0, min(255, int(c + (b - a) * strength))) for c in p) for a, b, p in zip(up.getdata(), down.getdata(), px)])
    return out


def leather(colour):
    """Blind-tooled leather, like the back of the cards."""
    n = 720
    g = 120
    tool = Image.new("L", (n * 3, n * 3), 160)
    d = ImageDraw.Draw(tool)
    for o in range(-n * 3, n * 6, g):
        for q in (-5, 5):
            d.line([(o + q, 0), (o + q + n * 3, n * 3)], fill=60, width=3)
            d.line([(o + q, 0), (o + q - n * 3, n * 3)], fill=60, width=3)
    for y in range(0, n * 3 + 1, g // 2):
        for x in range((y // (g // 2) % 2) * g // 2, n * 3 + 1, g):
            d.ellipse((x - 13, y - 13, x + 13, y + 13), fill=160)
            d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=60)
            d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=190)
    tool = tool.filter(ImageFilter.GaussianBlur(1.6)).crop((n, n, n * 2, n * 2))
    pores = noise((n, n), 1.8, 0.5)
    clouds = noise((n, n), 60, 0.8)
    height = ImageChops.add(tool, pores, 2)
    return lit(height, [tuple(c * (1 + (v - 128) / 800) for c in colour) for v in clouds.getdata()], 0.5)


def stone():
    """The tavern's own wall: rough courses of dark stone."""
    n = 720
    h = Image.new("L", (n, n), 0)
    tone = Image.new("L", (n, n), 60)
    dh, dt = ImageDraw.Draw(h), ImageDraw.Draw(tone)
    y = 0
    for rh in (92, 118, 84, 106, 96, 124, 100):
        x = rnd.randrange(-140, 0)
        first = x
        while x < first + n:
            w = min(rnd.randrange(120, 230), first + n - x)
            if first + n - x - w < 90:
                w = first + n - x
            t = rnd.randrange(104, 150)
            pts = []
            for px, py in ((8, 12), (18, 4), (w / 2, 5), (w - 18, 4), (w - 7, 14), (w - 6, rh / 2), (w - 8, rh - 13), (w - 20, rh - 5), (w / 2, rh - 4), (17, rh - 5), (6, rh - 16), (7, rh / 2)):
                pts.append((x + px + rnd.uniform(-4, 4), y + py + rnd.uniform(-2.5, 2.5)))
            for o in (-n, 0, n):
                q = [(a + o, b) for a, b in pts]
                dh.polygon(q, fill=200)
                dt.polygon(q, fill=t)
            x += w
        y += rh
    h = h.filter(ImageFilter.GaussianBlur(4))
    tone = tone.filter(ImageFilter.GaussianBlur(2))
    rough, clouds = noise((n, n), 3, 0.9), noise((n, n), 40, 0.8)
    height = ImageChops.add(h, rough, 2)
    px = []
    for t, c, r in zip(tone.getdata(), clouds.getdata(), rough.getdata()):
        v = t / 128 * (1 + (c - 128) / 500 + (r - 128) / 700)
        px.append((56 * v, 52 * v, 49 * v))
    return lit(height, px, 0.5)


def tapestry():
    """Midnight-blue woven hanging, with the crown and the tankard of the finish banners."""
    n = 720
    pat = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(pat)
    g = 180

    def motif(cx, cy, crown):
        P = lambda pts: [(cx + x * 1.5, cy + y * 1.5) for x, y in pts]
        if crown:
            d.polygon(P([(-13, 8), (-15, -9), (-7, -1), (0, -13), (7, -1), (15, -9), (13, 8)]), fill=255)
            d.polygon(P([(-13, 10), (13, 10), (13, 14), (-13, 14)]), fill=255)
        else:
            d.polygon(P([(-11, -5), (6, -5), (8, 15), (-13, 15)]), fill=255)
            d.arc([cx + 9, cy - 1, cx + 28, cy + 20], -90, 90, fill=255, width=5)
            for bx, by, q in ((-8, -7, 5), (-2, -9, 6), (4, -7, 5)):
                d.ellipse([cx + (bx - q) * 1.5, cy + (by - q) * 1.5, cx + (bx + q) * 1.5, cy + (by + q) * 1.5], fill=255)

    for row in range(-1, 9):
        for col in range(-1, 6):
            cx, cy = col * g + (row % 2) * g / 2, row * g / 2
            motif(cx, cy, row % 2 == 0)
            # A pointed frame of leaves around each emblem.
            for sx in (-1, 1):
                for sy in (-1, 1):
                    pts = [(cx + sx * (g / 2 - 6) * (1 - t) ** 0.8, cy + sy * (g / 2 - 6) * t ** 0.8) for t in [k / 14 for k in range(15)]]
                    d.line(pts, fill=255, width=3)
                    for t in (3, 7, 11):
                        x, y = pts[t]
                        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=255)
    pat = pat.filter(ImageFilter.GaussianBlur(1))
    weave = Image.new("L", (n, n))
    weave.putdata([128 + (34 if ((x // 2 + y // 2) % 2) else -34) + (10 if y % 4 < 2 else -10) for y in range(n) for x in range(n)])
    clouds, thread = noise((n, n), 60, 0.8), noise((n, n), 1.2, 0.5)
    px = []
    for p, c, t in zip(pat.getdata(), clouds.getdata(), thread.getdata()):
        k = (1 + (c - 128) / 700 + (t - 128) / 500) * (1 + p / 255 * 0.42)
        px.append((25 * k, 36 * k, 58 * k))
    return lit(ImageChops.add(weave, pat, 2.4), px, 0.16)


def scene(name, box, blur, light):
    """One of the creator's two paintings, out of focus behind the board."""
    im = Image.open(CASES + f"carte {name}.png").convert("RGB").crop(box)
    im = im.resize((720, int(720 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
    return im.point(lambda v: int(v * light))


# The creator chose the tapestry; the others were proposals.
BACKDROPS = {
    "leather": lambda: leather((30, 58, 44)),
    "tapestry": tapestry,
    "stone": stone,
    "tavern": lambda: scene("action", (190, 165, 548, 940), 4, 1.15),
    "castle": lambda: scene("évenement", (330, 160, 722, 1008), 4, 0.95),
}


def build_backdrop():
    BACKDROPS["tapestry"]().save("src/assets/backdrop.webp", quality=72, method=6)


def smooth(pts, n=16):
    """A closed curve through the given points."""
    out = []
    for i in range(len(pts)):
        a, b, c, d = (pts[(i + k) % len(pts)] for k in (-1, 0, 1, 2))
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t**3) for p, q, r, s in zip(a, b, c, d)))
    return out


def build_card_back():
    """The jewelled B of the app icon on the tapestry, inside the gilt frame of the first, leather version."""
    leather_back = Image.open("tools/art/card-back-leather.webp").convert("RGB")
    w, h = leather_back.size
    cloth = tapestry().resize((400, 400), Image.LANCZOS)
    im = Image.new("RGB", (w, h))
    for y in range(-78, h, 400):
        for x in range(-185, w, 400):
            im.paste(cloth, (x, y))
    im = im.point(lambda v: min(255, int(v * 1.25)))
    # Darker towards the edges, and a pool of shade for the letter.
    shade = Image.new("L", (w, h), 150)
    d = ImageDraw.Draw(shade)
    d.ellipse((-20, 20, w + 20, h - 20), fill=0)
    shade = shade.filter(ImageFilter.GaussianBlur(70))
    pool = Image.new("L", (w, h), 0)
    ImageDraw.Draw(pool).ellipse((80, 130, w - 80, h - 130), fill=150)
    shade = ImageChops.lighter(shade, pool.filter(ImageFilter.GaussianBlur(45)))
    im.paste((8, 10, 20), (0, 0), shade)
    ring = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(ring)
    d.rectangle((32, 32, w - 33, h - 33), fill=0)
    for x in (38, w - 39):
        for y in (38, h - 39):
            d.polygon([(x - 12, y), (x, y - 12), (x + 12, y), (x, y + 12)], fill=255)
    im.paste(leather_back, (0, 0), ring)
    icon = Image.open("public/pwa-512.png").convert("RGB")
    k = 4
    m = Image.new("L", (512 * k, 512 * k), 0)
    bowl = [(290, 47), (333, 53), (365, 74), (385, 106), (389, 148), (377, 188), (350, 222), (346, 234), (373, 251), (395, 285), (403, 328), (397, 376), (376, 420), (342, 449), (298, 463)]
    curve = smooth(bowl + [(200, 463), (200, 47)])[: 16 * (len(bowl) - 1) + 1]
    stem = [(124, 464), (139, 447), (147, 425), (147, 100), (140, 74), (121, 47)]
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in curve + stem], fill=255)
    m = m.resize((512, 512), Image.LANCZOS)
    size = 392
    icon, m = icon.resize((size, size), Image.LANCZOS), m.resize((size, size), Image.LANCZOS)
    x, y = (w - size) // 2 - 3, (h - size) // 2 + 1
    drop = Image.new("L", (w, h), 0)
    drop.paste(m, (x + 5, y + 9))
    im.paste((3, 3, 8), (0, 0), drop.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * 0.85)))
    im.paste(icon, (x, y), m)
    im.save("src/assets/card-back.webp", quality=84, method=6)


# ---------------------------------------------------------------- home screen controls

def plaque(w, h, cut, rim, metal, field, pores, shine=3.4):
    """A metal-rimmed plaque with clipped corners, lit from above; returns the picture and its outline."""
    def outline(i):
        a, b = i, cut + i * 0.42
        return [(a + b, a), (w - 1 - a - b, a), (w - 1 - a, a + b), (w - 1 - a, h - 1 - a - b), (w - 1 - a - b, h - 1 - a), (a + b, h - 1 - a), (a, h - 1 - a - b), (a, a + b)]
    height = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(height)
    for i in range(rim + 1):
        t = i / rim
        # A rounded moulding with a fine groove along its inner third.
        v = 60 + 150 * math.sin(math.pi * min(1, t * 1.08)) ** 0.6 if t < 0.93 else 40
        d.polygon(outline(i), fill=int(v - (55 if 0.62 < t < 0.72 else 0)))
    inner = Image.new("L", (w, h), 0)
    ImageDraw.Draw(inner).polygon(outline(rim), fill=255)
    grain = Image.effect_noise((w, h), 70).filter(ImageFilter.GaussianBlur(1.5))
    grain = ImageOps.autocontrast(grain, cutoff=1).point(lambda v: 60 + (v - 128) // pores)
    height.paste(grain, (0, 0), inner)
    height = height.filter(ImageFilter.GaussianBlur(1.1))
    clouds = Image.effect_noise((w // 24 + 2, h // 24 + 2), 80).resize((w, h), Image.BICUBIC)
    # Shade gathering under the rim, a soft glow of candlelight on the upper half.
    depth = ImageChops.offset(inner, 0, 5).filter(ImageFilter.GaussianBlur(rim * 0.7))
    px, H_, I, C, D = [], height.load(), inner.load(), clouds.load(), depth.load()
    for y in range(h):
        for x in range(w):
            dy = H_[x, min(h - 1, y + 1)] - H_[x, max(0, y - 1)]
            dx = H_[min(w - 1, x + 1), y] - H_[max(0, x - 1), y]
            k = I[x, y] / 255
            tone = 1 + (C[x, y] - 128) / (1500 if k else 800)
            shade = (0.45 + 0.55 * max(0, D[x, y] * 2 - 255) / 255) * (1.16 - 0.4 * y / h)
            relief = (dy * 1.5 + dx * 0.8) * (1 if k > 0.5 else shine)
            px.append(tuple(max(0, min(255, int((m * (1 - k) + c * k * shade) * tone + relief * (1 - k * 0.55) * m / 190))) for m, c in zip(metal, field)))
    im = Image.new("RGB", (w, h))
    im.putdata(px)
    mask = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(mask).polygon([(x * 4 + 2, y * 4 + 2) for x, y in outline(0)], fill=255)
    return im, mask.resize((w, h), Image.LANCZOS)


def ruby():
    """The ruby on the left tip of the creator's sign, in its bronze setting."""
    k = 8
    logo = Image.open("src/assets/logo-blackout.webp").convert("RGB").crop((0, 174, 70, 238))
    logo = logo.point(lambda v: min(255, int(v * 1.3)))
    big = logo.resize((70 * k, 64 * k), Image.LANCZOS)
    m = Image.new("L", big.size, 0)
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in ((3, 32), (18, 18), (41, 7), (57, 19), (67, 33), (56, 46), (41, 58), (18, 46))], fill=255)
    big.putalpha(m)
    return big.resize((105, 96), Image.LANCZOS)


def build_controls():
    def with_shadow(art, mask, pad, drop):
        im = Image.new("RGBA", (art.width + pad * 2, art.height + pad * 2), (0, 0, 0, 0))
        cast = Image.new("L", im.size, 0)
        cast.paste(mask, (pad, pad + drop))
        im.putalpha(cast.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.75)))
        im.paste(art.convert("RGB"), (pad, pad), mask)
        return im

    # Leather in a bronze rim: red everywhere, blue on Event cards, and a small one for the power button.
    for name, size, field in (("red", (1080, 174), (118, 26, 19)), ("blue", (1080, 174), (30, 64, 104)), ("quiet", (1080, 174), (50, 31, 18)), ("power", (210, 168), (118, 26, 19))):
        art, mask = plaque(*size, 16, 18 if name != "power" else 12, (134, 97, 52), field, 5)
        art.putalpha(mask)
        art.save(f"src/assets/button-{name}.webp", quality=84, method=6)
    gem = ruby()
    with_shadow(gem, gem.getchannel("A"), 9, 4).save("src/assets/ruby.webp", quality=88, method=6)
    # The sliding brass plate of the switch, and the square one that adds a name.
    for name, size, rim in (("switch", (480, 126), 9), ("add", (132, 132), 10)):
        art, mask = plaque(*size, 10, rim, (176, 134, 68), (190, 150, 82), 12, 1.7)
        art.putalpha(mask)
        art.save(f"src/assets/plate-{name}.webp", quality=84, method=6)


# ---------------------------------------------------------------- medallions and tokens

def relief(mask, colour, depth=5, dark=(48, 26, 10)):
    """Gives a flat shape bevelled edges lit from the top left, and a dark outline."""
    height = mask.filter(ImageFilter.GaussianBlur(depth))
    up = ImageChops.offset(height, depth // 2, depth // 2)
    down = ImageChops.offset(height, -(depth // 2), -(depth // 2))
    out = Image.new("RGBA", mask.size)
    wear = noise(mask.size, 3, 0.9)
    # Light where the surface faces the top left, worn in places.
    out.putdata([
        tuple(max(0, min(255, int(c + (dn - u) * 0.95 + (g - 128) * 0.3))) for c in colour) + (m,)
        for u, dn, m, g in zip(up.getdata(), down.getdata(), mask.getdata(), wear.getdata())
    ])
    rim = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    base = Image.new("RGBA", mask.size, (*dark, 0))
    base.putalpha(rim)
    base.alpha_composite(out)
    return base


def swords(n):
    big = n * 2
    m = Image.new("L", (big, big), 0)
    c = big / 2
    parts = {"blade": [], "hilt": []}
    for sign in (-1, 1):
        blade = Image.new("L", (big, big), 0)
        d = ImageDraw.Draw(blade)
        u = big / 100
        d.polygon([(c - 4.6 * u, 72 * u), (c - 3.6 * u, 14 * u), (c, 3 * u), (c + 3.6 * u, 14 * u), (c + 4.6 * u, 72 * u)], fill=255)
        hilt = Image.new("L", (big, big), 0)
        d = ImageDraw.Draw(hilt)
        d.rounded_rectangle([c - 15 * u, 72 * u, c + 15 * u, 77.5 * u], 2.5 * u, fill=255)
        d.rectangle([c - 2.8 * u, 76 * u, c + 2.8 * u, 90 * u], fill=255)
        d.ellipse([c - 5 * u, 88 * u, c + 5 * u, 98 * u], fill=255)
        parts["blade"].append(blade.rotate(sign * 42, Image.BICUBIC).resize((n, n), Image.LANCZOS))
        parts["hilt"].append(hilt.rotate(sign * 42, Image.BICUBIC).resize((n, n), Image.LANCZOS))
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    for i in (0, 1):
        out.alpha_composite(relief(parts["blade"][i], (168, 166, 158)))
        out.alpha_composite(relief(parts["hilt"][i], (176, 122, 44)))
    return out


def scroll(n):
    k = 2
    b = n * k
    u = b / 100

    def layer(fn):
        m = Image.new("L", (b, b), 0)
        fn(ImageDraw.Draw(m))
        return m.rotate(8, Image.BICUBIC).resize((n, n), Image.LANCZOS)

    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    out.alpha_composite(relief(layer(lambda d: d.rectangle([27 * u, 24 * u, 73 * u, 76 * u], fill=255)), (222, 194, 140), 4))
    text = Image.new("RGBA", (n, n), (96, 62, 28, 0))
    text.putalpha(layer(lambda d: [d.rounded_rectangle([34 * u, y * u, x * u, (y + 3.4) * u], 1.5 * u, fill=255) for y, x in ((36, 66), (44, 66), (52, 50))]))
    out.alpha_composite(text)
    for y in (17, 71):
        out.alpha_composite(relief(layer(lambda d: d.rounded_rectangle([19 * u, y * u, 81 * u, (y + 12) * u], 6 * u, fill=255)), (188, 146, 84)))
    out.alpha_composite(relief(layer(lambda d: d.ellipse([49 * u, 48 * u, 73 * u, 72 * u], fill=255)), (138, 28, 20), 6))
    out.alpha_composite(relief(layer(lambda d: d.ellipse([56 * u, 55 * u, 66 * u, 65 * u], fill=255)), (158, 40, 28), 4, (110, 18, 14)))
    return out


def round_alpha(im, n):
    m = Image.new("L", (n * 4, n * 4), 0)
    ImageDraw.Draw(m).ellipse((4, 4, n * 4 - 5, n * 4 - 5), fill=255)
    im = im.convert("RGBA")
    im.putalpha(m.resize((n, n), Image.LANCZOS))
    return im


def build_medals():
    n = 720
    for name, box, symbol, inner, reach, scale in (
        ("action", (347, 22, 1062, 742), swords, 0.262, 0.352, 1.2),
        ("event", (363, 42, 1046, 726), scroll, 0.300, 0.372, 1.0),
    ):
        im = Image.open(CASES + f"case {'action' if name == 'action' else 'évenement'}.png").convert("RGB").crop(box).resize((n, n), Image.LANCZOS)
        # The word runs over the inner ring on both sides: cover it with the top and bottom of that ring.
        turned = im.rotate(90, Image.BICUBIC)
        c = n / 2
        m = Image.new("L", (n, n), 0)
        d = ImageDraw.Draw(m)
        R, r = reach * n, inner * n
        for a in (-27, 153):
            d.pieslice((c - R, c - R, c + R, c + R), a, a + 54, fill=255)
        im.paste(turned, (0, 0), m.filter(ImageFilter.GaussianBlur(2)))
        # Fresh parchment over what is left of the word.
        grain = noise((n, n), 40, 0.8)
        fine = noise((n, n), 1.2, 0.5)
        px = []
        for i, (g, f) in enumerate(zip(grain.getdata(), fine.getdata())):
            y, x = divmod(i, n)
            dist = min(1.0, math.hypot(x - c, y - c) / r)
            v = (g - 128) * 0.16 + (f - 128) * 0.1 - 62 * dist**3
            px.append((int(218 + v), int(192 + v), int(142 + v)))
        paper = Image.new("RGB", (n, n))
        paper.putdata(px)
        m = Image.new("L", (n, n), 0)
        ImageDraw.Draw(m).ellipse((c - r, c - r, c + r, c + r), fill=255)
        im.paste(paper, (0, 0), m.filter(ImageFilter.GaussianBlur(4)))
        s = int(r * 2 * scale)
        sym = symbol(s)
        o = int(c - s / 2)
        im = im.convert("RGBA")
        sh = Image.new("RGBA", sym.size, (40, 20, 5, 0))
        sh.putalpha(sym.getchannel("A").filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.6)))
        im.alpha_composite(sh, (o + 4, o + 8))
        im.alpha_composite(sym, (o, o))
        round_alpha(im.resize((240, 240), Image.LANCZOS), 240).save(OUT + f"square-{name}.webp", quality=82, method=6)


def mug_art():
    """The creator's tankard, cut out of the sign on Germain's card."""
    box = (138, 290, 270, 450)
    k = 3
    im = character("germain").crop(box)
    im = im.resize((im.width * k, im.height * k), Image.LANCZOS)
    # The tankard has a thick black outline: flood the wood around it, then keep only its own shape.
    walls = im.convert("L").point(lambda v: 0 if v < 70 else 255).filter(ImageFilter.MinFilter(5))
    w, h = im.size
    for fx, fy in ((0.02, 0.3), (0.02, 0.6), (0.5, 0.02), (0.9, 0.1), (0.97, 0.5), (0.85, 0.75), (0.75, 0.47)):
        p = (int(fx * w), int(fy * h))
        if walls.getpixel(p) == 255:
            ImageDraw.floodfill(walls, p, 128)
    shape = walls.point(lambda v: 0 if v == 128 else 255)
    ImageDraw.floodfill(shape, (int(0.4 * w), int(0.6 * h)), 200)
    out = shape.point(lambda v: 255 if v == 200 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    im = im.convert("RGBA")
    im.putalpha(out)
    n = max(im.size) + 60
    square = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    square.alpha_composite(im, ((n - im.width) // 2, (n - im.height) // 2))
    return square


def build_tokens():
    n = 480
    c = n / 2
    for name, metal, wood in (
        ("drink", (72, 100, 56), (232, 208, 156)),
        ("give", (168, 92, 36), (238, 202, 138)),
        ("back", (96, 84, 74), (226, 204, 160)),
    ):
        grain = Image.effect_noise((6, n // 4), 90).resize((n, n), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.5))
        wear = noise((n, n), 5, 0.9)
        wears = list(wear.getdata())
        px = []
        rim, inner = 0.985, 0.845
        for i, g in enumerate(grain.getdata()):
            y, x = divmod(i, n)
            dx, dy = (x - c) / c, (y - c) / c
            q = math.hypot(dx, dy)
            if q > inner:
                t = (q - inner) / (rim - inner) * 2 - 1  # -1 inside edge, 1 outside edge
                light = -(dx + dy * 1.4) / (q * 1.72) * t
                v = 70 * light + 14 * (1 - t * t) + (wears[i] - 128) * 0.34
                if abs(t) > 0.86:
                    v -= 58
                px.append(tuple(max(0, min(255, int(m + v))) for m in metal))
            else:
                v = (g - 128) * 0.34 - 58 * max(0.0, (q / inner - 0.72) / 0.28) ** 2 - dy * 6
                px.append(tuple(max(0, min(255, int(w + v))) for w in wood))
        im = Image.new("RGB", (n, n))
        im.putdata(px)
        d = ImageDraw.Draw(im)
        mid = (rim + inner) / 2 * c
        for a in range(8):
            x, y = c + mid * math.cos(math.radians(a * 45 + 22.5)), c + mid * math.sin(math.radians(a * 45 + 22.5))
            d.ellipse((x - 9, y - 8, x + 9, y + 10), fill=(48, 28, 12))
            d.ellipse((x - 8, y - 9, x + 8, y + 7), fill=(214, 178, 100))
            d.ellipse((x - 5, y - 7, x + 1, y - 1), fill=(255, 238, 190))
        round_alpha(im.resize((240, 240), Image.LANCZOS), 240).save(OUT + f"token-{name}.webp", quality=80, method=6)
    mug = mug_art()
    for name, art in (("full", mug), ("given", mug.rotate(22, Image.BICUBIC))):
        art = art.crop(art.getbbox())
        art.thumbnail((120, 120), Image.LANCZOS)
        art.save(OUT + f"mug-{name}.webp", quality=85, method=6)


if __name__ == "__main__":
    jobs = {"map": build_map, "paper": build_paper, "medals": build_medals, "tokens": build_tokens, "backdrop": build_backdrop, "cardback": build_card_back, "controls": build_controls}
    for job in sys.argv[1:] or jobs:
        jobs[job]()
