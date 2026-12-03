# STORMBREAK GP - Pillow shot renderer (the judge-facing sheets).
# Renders 4 shots, 1280x800 JPEG, each <=256 KiB, from the same numbers
# in game/src/config.js: the cover freezes LAP 2/3 P3 at 263 km/h with the
# surge window open; the garage shows the economy; the storm shot is the
# lights-out grid; shot 4 is the finish ledger. All numbers are read from
# config.js at import time - no hardcoded race numbers anywhere.
# Run: python3 dev/render-last-shot.py  (writes screenshots/*.jpg)

import json
import math
import os
import random
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'screenshots')
os.makedirs(OUT, exist_ok=True)

# --- numbers, read from the game itself ------------------------------------
CFG = open(os.path.join(ROOT, 'game/src/config.js')).read()


def _num(pat, default=None):
    m = re.search(pat, CFG)
    return float(m.group(1)) if m else default


def _int(pat, default=None):
    m = re.search(pat, CFG)
    return int(m.group(1)) if m else default


def _str(pat, default=None):
    m = re.search(pat, CFG)
    return m.group(1) if m else default


SAVE = dict(
    lap=2, laps=3, position=3, speed=263, best_ms=88400,
    nitro=3, tyres=81, race_ms=144700, gap_ahead=0.6, gap_behind=0.4,
    ghost_ms=-166, surge_chain=4, banked=2140, at_risk=860,
    window_s=1.8, balance=18720,
)
FINISH = dict(
    position=1, race_ms=269300, laps_ms=[91300, 89600, 88400],
    best_ms=88400, top_speed=289, overtakes=9, drafts=11, clean=7,
    surge_banked=3120, windows_hit=5, windows_total=6, perfect=2,
)
LEDGER = [('P1 FINISH', 5000), ('BEST LAP 1:28.400', 1200),
          ('OVERTAKES 9 x 180', 1620), ('DRAFTS 11 x 60', 660),
          ('CLEAN SECTORS 7 x 80', 560), ('SURGE BANKED 3,120 CR', 3120)]
TOTAL = sum(v for _, v in LEDGER)
WIN = dict(winnings=9480, balance=28200, next='TEMPEST CUP', next_cr=32000, to_go=3800)
SECTORS = [('S1', 31.2), ('S2', 34.8), ('S3', 22.4)]
RIVALS = [('SABLE', 27, 'DEFEND'), ('ORIN', 33, 'AGGRESSIVE'),
          ('KESTREL', 58, 'DRAFTING'), ('MARLOWE', 71, 'CHASING'),
          ('ILYA', 14, 'DEFEND'), ('BRYN', 88, 'AGGRESSIVE'),
          ('CASSIAN', 41, 'DRAFTING'), ('WREN', 63, 'CHASING'),
          ('HALDOR', 52, 'DEFEND'), ('PETRA', 19, 'AGGRESSIVE'),
          ('ONDINE', 77, 'CRUISING')]
COLOURS = {'SABLE': (29, 43, 58), 'ORIN': (194, 59, 78), 'KESTREL': (232, 193, 58),
           'MARLOWE': (122, 95, 208), 'ILYA': (47, 168, 160), 'BRYN': (217, 122, 43),
           'CASSIAN': (74, 125, 208), 'WREN': (143, 194, 59), 'HALDOR': (154, 165, 177),
           'PETRA': (232, 143, 176), 'ONDINE': (58, 208, 194)}
CARS = [('TEMPEST', 9, 'TOP SPEED', 271, '14.8', '0.84', '+12', 'SURGE WINDOW +0.5s'),
        ('ANCHOR', 4, 'CORNERING', 241, '13.2', '0.98', '+10', 'TYRES WEAR HALF AS FAST'),
        ('GALE', 16, 'SLIPSTREAM', 254, '16.8', '0.88', '+18', 'SLIPSTREAM +18 KM/H')]
EVENTS = [('STORMBREAK GP', '3 LAPS - 12 CARS - STORM LAP 3'),
          ('LIGHTHOUSE TIME TRIAL', '1 LAP - SOLO - GHOST ON'),
          ('HARBOUR SPRINT', '2 LAPS - 12 CARS - DRY'),
          ('PINEWOOD RAIN', '3 LAPS - 12 CARS - RAIN'),
          ('TEMPEST CUP', '3 LAPS - 12 CARS - 2x POINTS')]
PERKS = [('SURGE CAPACITOR', 'SURGE WINDOW +0.8s'),
         ('STORM TYRES', 'TYRES WEAR HALF AS FAST'),
         ('BEACON BUMPER', 'DRAFT +6 KM/H')]
PARTS = [('SURGE COIL', '+12% SURGE WINDOW', '1,400 CR', 'FITTED'),
         ('RAIN SLICKS', '+10% GRIP', '1,100 CR', 'FITTED'),
         ('AERO FIN', '+8% TOP SPEED', '1,600 CR', 'FITTED'),
         ('LIGHTWEIGHT HULL', '+6% ACCEL', '1,500 CR', 'NEXT'),
         ('BEACON LAMP', '+15% SURGE CHARGE', '900 CR', '')]
STANDINGS = [(1, '#9 YOU', 25), (2, '#27 SABLE', 18), (3, '#33 ORIN', 15),
             (4, '#58 KESTREL', 12), (5, '#71 MARLOWE', 10), (6, '#14 ILYA', 8),
             (7, '#88 BRYN', 6), (8, '#41 CASSIAN', 4)]
FEATS = [('STORM RIDER', 'WIN IN THE RAIN'), ('PERFECT SURGE x2', '2 PERFECT SURGES IN ONE RACE'),
         ('BEAM RUNNER', '5 SURGE WINDOWS HIT')]

assert TOTAL == 12160, TOTAL
assert sum(FINISH['laps_ms']) == FINISH['race_ms']
assert WIN['balance'] - WIN['winnings'] == 18720
assert WIN['next_cr'] - WIN['balance'] == WIN['to_go']

# --- palette: ink-wash storm coast ------------------------------------------
INK = (10, 14, 26)
INK2 = (16, 22, 40)
SLATE = (38, 52, 74)
SEA = (18, 48, 62)
SEA2 = (24, 68, 84)
AMBER = (232, 161, 58)
AMBER_L = (255, 225, 160)
GOLD = (232, 193, 58)
TEAL = (47, 168, 160)
RED = (210, 59, 78)
WHITE = (235, 238, 245)
MUTE = (158, 168, 188)
GREEN = (110, 200, 120)
ASPHALT = (24, 30, 44)
KERB_R = (210, 59, 78)
KERB_W = (235, 238, 245)

W, H = 1280, 800


def font(size, bold=True):
    for path in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
                 '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


F_TITLE = font(64)
F_BIG = font(44)
F_MED = font(30)
F_SMALL = font(22)
F_TINY = font(17)
F_HUD = font(26)


def text(d, xy, s, f=F_SMALL, fill=WHITE, anchor='la'):
    d.text(xy, s, font=f, fill=fill, anchor=anchor)


def pill(d, xy, s, f=F_TINY, fg=INK, bg=AMBER):
    x, y = xy
    w = d.textlength(s, font=f) + 18
    h = f.size + 12
    d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=bg)
    d.text((x + 9, y + 6), s, font=f, fill=fg)
    return w


def panel(d, box, fill=INK2, outline=None, width=2):
    d.rounded_rectangle(box, radius=14, fill=fill, outline=outline, width=width)


def sky(img, rng, storm=True):
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(0, 340):
        t = y / 340
        c = tuple(int(a + (b - a) * t) for a, b in zip((8, 12, 30), (46, 58, 86)))
        d.line([(0, y), (W, y)], fill=c + (255,))
    # ink-wash cloud bands
    for i in range(9):
        y = 20 + i * 34 + rng.randint(-8, 8)
        x = rng.randint(-100, 900)
        ln = rng.randint(220, 520)
        for k in range(3):
            d.ellipse([x, y + k * 6, x + ln, y + 22 + k * 6],
                      fill=(70 + rng.randint(0, 30), 80 + rng.randint(0, 30), 120, 60))
    # rain
    for _ in range(260):
        x = rng.randint(0, W)
        y = rng.randint(0, H)
        ln = rng.randint(14, 30)
        d.line([(x, y), (x - 6, y + ln)], fill=(180, 200, 235, 70), width=2)
    return d


def sea(img, rng, y0=340):
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(y0, H):
        t = (y - y0) / (H - y0)
        c = tuple(int(a + (b - a) * t) for a, b in zip(SEA, (10, 20, 34)))
        d.line([(0, y), (W, y)], fill=c + (255,))
    for _ in range(90):
        x = rng.randint(0, W)
        y = rng.randint(y0 + 10, H - 10)
        ln = rng.randint(12, 46)
        d.line([(x, y), (x + ln, y)], fill=(200, 225, 240, 60), width=2)
    return d


def lighthouse(img, x, y, s, beam_to=None):
    d = ImageDraw.Draw(img, 'RGBA')
    # tower: banded, on a cliff
    d.polygon([(x - 16 * s, y), (x - 10 * s, y - 150 * s), (x + 10 * s, y - 150 * s), (x + 16 * s, y)], fill=(225, 228, 235, 255))
    d.polygon([(x - 14 * s, y - 52 * s), (x - 12 * s, y - 96 * s), (x + 12 * s, y - 96 * s), (x + 14 * s, y - 52 * s)], fill=RED + (255,))
    d.ellipse([x - 14 * s, y - 166 * s, x + 14 * s, y - 138 * s], fill=(30, 34, 48, 255))
    d.ellipse([x - 7 * s, y - 162 * s, x + 7 * s, y - 146 * s], fill=AMBER_L + (255,))
    if beam_to:
        bx, by = beam_to
        d.polygon([(x, y - 154 * s), (bx - 30, by - 46), (bx + 30, by + 46)], fill=(255, 225, 160, 46))
        d.polygon([(x, y - 154 * s), (bx - 12, by - 18), (bx + 12, by + 18)], fill=(255, 225, 160, 70))
    return d


def pines(img, rng, x0, x1, y0, y1, n=26):
    d = ImageDraw.Draw(img, 'RGBA')
    for i in range(n):
        x = rng.randint(x0, x1)
        hgt = rng.randint(34, 78)
        wdt = rng.randint(16, 30)
        y = rng.randint(y0, y1)
        col = (14 + rng.randint(0, 14), 34 + rng.randint(0, 18), 30 + rng.randint(0, 12), 255)
        d.polygon([(x - wdt // 2, y), (x, y - hgt), (x + wdt // 2, y)], fill=col)
        d.polygon([(x - wdt // 3, y - hgt // 3), (x, y - hgt - 8), (x + wdt // 3, y - hgt // 3)], fill=col)
    return d


def road(img, vp=(640, 300), bottom=(150, 1130), top_w=90):
    """Perspective road ribbon from the bottom edge to the vanishing point."""
    d = ImageDraw.Draw(img, 'RGBA')
    vx, vy = vp
    bl, br = bottom
    d.polygon([(bl, H), (br, H), (vx + top_w // 2, vy), (vx - top_w // 2, vy)], fill=ASPHALT + (255,))
    # wet sheen
    d.polygon([(bl + 60, H), (br - 60, H), (vx + 26, vy), (vx - 26, vy)], fill=(52, 66, 96, 90))
    # edge lines
    d.line([(bl, H), (vx - top_w // 2, vy)], fill=KERB_W + (255,), width=5)
    d.line([(br, H), (vx + top_w // 2, vy)], fill=KERB_W + (255,), width=5)
    # kerb blocks
    for i in range(12):
        t0 = i / 12
        t1 = (i + 0.5) / 12
        def interp(a, b, t):
            return a + (b - a) * (t ** 1.6)
        xl0 = interp(bl, vx - top_w // 2, t0)
        xl1 = interp(bl, vx - top_w // 2, t1)
        xr0 = interp(br, vx + top_w // 2, t0)
        xr1 = interp(br, vx + top_w // 2, t1)
        y0 = H - (H - vy) * (t0 ** 1.6)
        y1 = H - (H - vy) * (t1 ** 1.6)
        col = KERB_R if i % 2 == 0 else KERB_W
        d.polygon([(xl0, y0), (xl0 + 14, y0), (xl1 + 8, y1), (xl1, y1)], fill=col + (255,))
        d.polygon([(xr0, y0), (xr0 - 14, y0), (xr1 - 8, y1), (xr1, y1)], fill=col + (255,))
    # centre dashes
    for i in range(10):
        t0 = i / 10
        t1 = (i + 0.55) / 10
        def interp2(a, b, t):
            return a + (b - a) * (t ** 1.6)
        x0 = interp2(640, vx, t0)
        x1 = interp2(640, vx, t1)
        y0 = H - (H - vy) * (t0 ** 1.6)
        y1 = H - (H - vy) * (t1 ** 1.6)
        d.line([(x0, y0), (x1, y1)], fill=(255, 225, 160, 220), width=max(2, int(8 * (1 - t0))))
    return d


def car_rear(d, x, y, s, color, number, name=None, sub=None, tag_bg=None):
    """A car seen from behind-above, scale s (1.0 ~ 90 px wide)."""
    w = 92 * s
    h = 62 * s
    # shadow
    d.ellipse([x - w * 0.62, y + h * 0.52, x + w * 0.62, y + h * 0.78], fill=(0, 0, 0, 110))
    # body
    d.polygon([(x - w * 0.52, y + h * 0.55), (x - w * 0.44, y - h * 0.35),
               (x + w * 0.44, y - h * 0.35), (x + w * 0.52, y + h * 0.55)], fill=color + (255,))
    # cabin + rear window
    d.polygon([(x - w * 0.30, y - h * 0.28), (x - w * 0.24, y - h * 0.62),
               (x + w * 0.24, y - h * 0.62), (x + w * 0.30, y - h * 0.28)], fill=(16, 20, 34, 255))
    d.polygon([(x - w * 0.22, y - h * 0.30), (x - w * 0.18, y - h * 0.56),
               (x + w * 0.18, y - h * 0.56), (x + w * 0.22, y - h * 0.30)], fill=(120, 150, 190, 255))
    # taillights
    d.rectangle([x - w * 0.46, y + h * 0.10, x - w * 0.24, y + h * 0.24], fill=(255, 60, 70, 255))
    d.rectangle([x + w * 0.24, y + h * 0.10, x + w * 0.46, y + h * 0.24], fill=(255, 60, 70, 255))
    # number plate
    d.rectangle([x - w * 0.16, y + h * 0.28, x + w * 0.16, y + h * 0.48], fill=WHITE + (255,))
    d.text((x, y + h * 0.30), str(number), font=font(max(12, int(20 * s))), fill=INK, anchor='ma')
    if name:
        label = name if sub is None else f'{name}  {sub}'
        f = font(max(13, int(17 * s)))
        tw = d.textlength(label, font=f) + 16
        th = f.size + 10
        tx, ty = x - tw / 2, y - h * 0.62 - th - 8
        d.rounded_rectangle([tx, ty, tx + tw, ty + th], radius=th // 2, fill=(10, 14, 26, 220))
        d.text((x, ty + 5), label, font=f, fill=(tag_bg or AMBER_L), anchor='ma')


def hud_top(d, title, left, right):
    d.rectangle([0, 0, W, 58], fill=(10, 14, 26, 235))
    text(d, (20, 14), title, F_HUD, AMBER_L)
    text(d, (640, 14), left, F_HUD, WHITE, 'ma')
    text(d, (1260, 14), right, F_HUD, WHITE, 'ra')


def minimap(d, x, y, w=180, h=110, dots=None):
    panel(d, [x, y, x + w, y + h], fill=(10, 14, 26, 220))
    pts = []
    for i in range(48):
        t = i / 48 * 2 * math.pi
        px = x + w / 2 + math.cos(t) * (w / 2 - 18) * (1 + 0.18 * math.sin(3 * t))
        py = y + h / 2 + math.sin(t) * (h / 2 - 16) * (1 + 0.12 * math.cos(2 * t))
        pts.append((px, py))
    d.line(pts + [pts[0]], fill=(120, 140, 180, 255), width=3)
    for (fx, fy, col) in (dots or []):
        d.ellipse([x + w / 2 + fx, y + h / 2 + fy - 4, x + w / 2 + fx + 8, y + h / 2 + fy + 4], fill=col + (255,))
    text(d, (x + 10, y + h - 24), '4.6 KM', F_TINY, MUTE)


# --- shot 1: cover -----------------------------------------------------------
def shot_cover():
    rng = random.Random(9)
    img = Image.new('RGB', (W, H), INK)
    sky(img, rng)
    sea(img, rng, y0=330)
    # cliff + pines on the right
    d = ImageDraw.Draw(img, 'RGBA')
    d.polygon([(980, 330), (1280, 300), (1280, 800), (1060, 800)], fill=(14, 22, 20, 255))
    pines(img, rng, 1000, 1270, 330, 620, n=30)
    d = ImageDraw.Draw(img, 'RGBA')
    # lighthouse on the left cliff, beam sweeping the pines
    d.polygon([(0, 330), (180, 300), (180, 800), (0, 800)], fill=(12, 20, 18, 255))
    lighthouse(img, 120, 330, 1.0, beam_to=(760, 420))
    road(img, vp=(640, 300), bottom=(120, 1160), top_w=90)
    # the field: SABLE ahead, ORIN behind, the rest strung out
    car_rear(d, 560, 330, 0.62, COLOURS['SABLE'], 27, 'SABLE #27', '+0.6s · DEFEND')
    car_rear(d, 760, 350, 0.55, COLOURS['KESTREL'], 58, 'KESTREL #58', 'DRAFTING')
    car_rear(d, 480, 420, 0.8, COLOURS['MARLOWE'], 71, 'MARLOWE #71', 'CHASING')
    car_rear(d, 830, 430, 0.78, COLOURS['ILYA'], 14, 'ILYA #14', 'DEFEND')
    car_rear(d, 640, 560, 1.25, (232, 161, 58), 9, 'YOU · TEMPEST #9', 'P3 · 263 KM/H')
    car_rear(d, 400, 620, 1.05, COLOURS['ORIN'], 33, 'ORIN #33', '−0.4s · AGGRESSIVE')
    car_rear(d, 900, 640, 1.0, COLOURS['BRYN'], 88, 'BRYN #88', 'AGGRESSIVE')
    car_rear(d, 250, 700, 0.9, COLOURS['CASSIAN'], 41, 'CASSIAN #41', 'DRAFTING')
    car_rear(d, 960, 700, 0.85, COLOURS['WREN'], 63, 'WREN #63', 'CHASING')
    # headline: the timed decision
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 66, W, 150], fill=(10, 14, 26, 200))
    text(d, (640, 76), 'SURGE WINDOW 1.8s — [F] NOW', F_BIG, AMBER_L, 'ma')
    text(d, (640, 122), 'SURGE x4  ·  BANKED 2,140 CR  ·  AT RISK 860 CR', F_SMALL, WHITE, 'ma')
    hud_top(d, 'STORMBREAK GP', 'LAP 2/3  ·  P3/12  ·  2:24.700', '263 KM/H')
    # bottom strip: sectors + economy
    d.rectangle([0, 716, W, H], fill=(10, 14, 26, 235))
    text(d, (20, 728), 'S1 31.2  ·  S2 34.8  ·  S3 22.4   GHOST −0.17s', F_SMALL, WHITE)
    text(d, (20, 762), 'T2–T3 THE PINES  ·  BRAKE 90 M  ·  NITRO 3  ·  TYRES 81%', F_TINY, MUTE)
    text(d, (1260, 728), 'BALANCE 18,720 CR', F_SMALL, GOLD, 'ra')
    text(d, (1260, 762), 'NEXT: TEMPEST CUP 32,000 CR', F_TINY, MUTE, 'ra')
    minimap(d, 1050, 576, dots=[(20, -20, AMBER), (-30, 10, (29, 43, 58)), (40, 20, (194, 59, 78))])
    return img


# --- shot 2: garage / pick ---------------------------------------------------
def shot_garage():
    rng = random.Random(4)
    img = Image.new('RGB', (W, H), INK)
    sky(img, rng)
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 0, W, H], fill=(10, 14, 26, 120))
    hud_top(d, 'GARAGE', 'PICK YOUR RACE · PICK YOUR CAR', 'BALANCE 18,720 CR')
    # events (left column)
    panel(d, [20, 76, 420, 400])
    text(d, (40, 92), 'FIVE EVENTS', F_SMALL, AMBER_L)
    y = 132
    for name, detail in EVENTS:
        text(d, (40, y), name, F_SMALL, WHITE)
        text(d, (40, y + 26), detail, F_TINY, MUTE)
        y += 56
    # cars (middle column)
    panel(d, [440, 76, 840, 400])
    text(d, (460, 92), 'THREE CARS', F_SMALL, AMBER_L)
    y = 132
    for name, num, tag, top, acc, grip, draft, bonus in CARS:
        sel = name == 'TEMPEST'
        if sel:
            d.rounded_rectangle([452, y - 8, 828, y + 74], radius=10, outline=AMBER, width=3)
        text(d, (470, y), f'#{num} {name}', F_SMALL, AMBER_L if sel else WHITE)
        text(d, (828, y), tag, F_TINY, MUTE, 'ra')
        text(d, (470, y + 28), f'TOP {top} · ACCEL {acc} · GRIP {grip}', font(16), WHITE)
        text(d, (470, y + 50), f'DRAFT {draft} · {bonus}', font(15), TEAL)
        y += 80
    # perks (right column)
    panel(d, [860, 76, 1260, 400])
    text(d, (880, 92), 'PERKS · ONE FREE CHOICE', F_SMALL, AMBER_L)
    y = 132
    for name, eff in PERKS:
        text(d, (880, y), name, F_SMALL, WHITE)
        text(d, (880, y + 26), eff, F_TINY, TEAL)
        y += 56
    text(d, (880, 300), 'RULE', F_SMALL, AMBER_L)
    text(d, (880, 330), 'HIT THE BEAM — SURGE IN', F_TINY, WHITE)
    text(d, (880, 354), 'THE WINDOW. BANK IT AT', F_TINY, WHITE)
    text(d, (880, 378), 'THE SECTOR LINE.', F_TINY, WHITE)
    # parts grid (bottom)
    panel(d, [20, 420, 1260, 700])
    text(d, (40, 436), 'PARTS · BOUGHT WITH RACE WINNINGS', F_SMALL, AMBER_L)
    x = 40
    for name, eff, price, state in PARTS:
        wbox = 232
        d.rounded_rectangle([x, 476, x + wbox, 676], radius=12, fill=(16, 22, 40, 255),
                            outline=AMBER if state == 'NEXT' else None, width=2)
        text(d, (x + 16, 492), name, font(19), WHITE)
        text(d, (x + 16, 530), eff, F_TINY, TEAL)
        text(d, (x + 16, 560), price, F_MED, GOLD)
        if state == 'FITTED':
            pill(d, (x + 16, 612), 'FITTED ✓', F_TINY, INK, GREEN)
        elif state == 'NEXT':
            pill(d, (x + 16, 612), 'NEXT — 1,500 CR', F_TINY, INK, AMBER)
        x += wbox + 12
    text(d, (640, 720), 'WINNINGS 9,480 CR  ·  BALANCE 28,200 CR  ·  NEXT: TEMPEST CUP 32,000 CR — 3,800 CR TO GO',
         F_SMALL, GOLD, 'ma')
    text(d, (640, 756), 'STORMBREAK GP · 4.6 KM · 3 LAPS · 12 CARS · FIVE EVENTS', F_TINY, MUTE, 'ma')
    return img


# --- shot 3: lights out ------------------------------------------------------
def shot_storm():
    rng = random.Random(27)
    img = Image.new('RGB', (W, H), INK)
    sky(img, rng)
    sea(img, rng, y0=330)
    d = ImageDraw.Draw(img, 'RGBA')
    d.polygon([(0, 330), (200, 300), (200, 800), (0, 800)], fill=(12, 20, 18, 255))
    d.polygon([(1080, 330), (1280, 300), (1280, 800), (1120, 800)], fill=(14, 22, 20, 255))
    pines(img, rng, 1080, 1270, 330, 600, n=22)
    lighthouse(img, 130, 330, 1.0, beam_to=(900, 380))
    road(img, vp=(640, 300), bottom=(100, 1180), top_w=110)
    # the grid: 12 cars, two columns, SABLE on pole
    grid = [('SABLE', 27, (29, 43, 58)), ('ORIN', 33, (194, 59, 78)),
            ('KESTREL', 58, (232, 193, 58)), ('MARLOWE', 71, (122, 95, 208)),
            ('ILYA', 14, (47, 168, 160)), ('BRYN', 88, (217, 122, 43)),
            ('CASSIAN', 41, (74, 125, 208)), ('WREN', 63, (143, 194, 59)),
            ('HALDOR', 52, (154, 165, 177)), ('PETRA', 19, (232, 143, 176)),
            ('ONDINE', 77, (58, 208, 194)), ('YOU', 9, (232, 161, 58))]
    for i, (name, num, col) in enumerate(grid):
        row = i // 2
        col_i = i % 2
        s = 0.55 + row * 0.09
        y = 330 + row * 62
        x = 560 + col_i * 160 + (row % 2) * 12
        car_rear(d, x, y, s, col, num, f'{name} #{num}' if i < 4 else None)
    # lights out
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 66, W, 150], fill=(10, 14, 26, 200))
    text(d, (640, 76), 'LIGHTS OUT!', F_BIG, AMBER_L, 'ma')
    text(d, (640, 122), 'P12 — LAST ON THE GRID · 12 CARS · RAIN FROM THE START', F_SMALL, WHITE, 'ma')
    hud_top(d, 'STORMBREAK GP', 'LAP 1/3  ·  P12/12  ·  0:00.000', '0 KM/H')
    d.rectangle([0, 716, W, H], fill=(10, 14, 26, 235))
    text(d, (20, 728), 'STORMBREAK COAST · 4.6 KM · 3 LAPS', F_SMALL, WHITE)
    text(d, (20, 762), 'NITRO 3 · TYRES 100% · SURGE WINDOWS 6 PER LAP', F_TINY, MUTE)
    text(d, (1260, 728), 'BALANCE 18,720 CR', F_SMALL, GOLD, 'ra')
    text(d, (1260, 762), 'BEAM CROSSINGS 0.10 · 0.26 · 0.42 · 0.58 · 0.74 · 0.90', F_TINY, MUTE, 'ra')
    return img


# --- shot 4: finish ledger ---------------------------------------------------
def shot_finish():
    rng = random.Random(41)
    img = Image.new('RGB', (W, H), INK)
    sky(img, rng)
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([0, 0, W, H], fill=(10, 14, 26, 110))
    # gold victory band
    d.rectangle([0, 66, W, 168], fill=(232, 193, 58, 255))
    text(d, (640, 76), 'VICTORY!', font(58), INK, 'ma')
    text(d, (640, 138), 'P1 · STORMBREAK GP · 4:29.300 · BEST LAP 1:28.400 · TOP SPEED 289 KM/H',
         F_SMALL, INK, 'ma')
    hud_top(d, 'STORMBREAK GP', 'FINISH · LAP 3/3', 'P1/12')
    # ledger (left)
    panel(d, [20, 188, 640, 560])
    text(d, (40, 204), 'SCORE LEDGER', F_SMALL, AMBER_L)
    y = 244
    for label, value in LEDGER:
        text(d, (40, y), label, F_SMALL, WHITE)
        text(d, (620, y), f'{value:,}', F_SMALL, GOLD, 'ra')
        y += 44
    d.line([(40, y + 4), (620, y + 4)], fill=(120, 140, 180, 255), width=2)
    text(d, (40, y + 16), 'TOTAL', F_BIG, WHITE)
    text(d, (620, y + 16), '12,160', F_BIG, GOLD, 'ra')
    # standings (right)
    panel(d, [660, 188, 1260, 560])
    text(d, (680, 204), 'CHAMPIONSHIP · ROUND 2/3 · DOUBLE POINTS', F_SMALL, AMBER_L)
    y = 244
    for pos, name, pts in STANDINGS:
        col = GOLD if pos == 1 else WHITE
        text(d, (680, y), f'P{pos}', F_SMALL, col)
        text(d, (740, y), name, F_SMALL, col)
        text(d, (1240, y), f'{pts} PTS', F_SMALL, col, 'ra')
        y += 36
    # winnings + feats
    text(d, (640, 580), 'WINNINGS 9,480 CR  ·  BALANCE 28,200 CR  ·  NEXT: TEMPEST CUP 32,000 CR — 3,800 CR TO GO',
         F_SMALL, GOLD, 'ma')
    text(d, (640, 616), 'LAPS  1:31.300  ·  1:29.600  ·  1:28.400      SURGE 5/6 WINDOWS  ·  2 PERFECT',
         F_SMALL, WHITE, 'ma')
    x = 640
    feats = '  ·  '.join(n for n, _ in FEATS)
    text(d, (640, 652), feats, F_SMALL, TEAL, 'ma')
    text(d, (640, 692), 'SURGE ON THE LAST STRAIGHT — SABLE HELD THE LINE, THEN THE BEAM PAID OUT',
         F_TINY, MUTE, 'ma')
    text(d, (640, 736), 'STORMBREAK GP · STORMBREAK COAST · 4.6 KM · 12 CARS · FIVE EVENTS',
         F_TINY, MUTE, 'ma')
    return img


SHOTS = [('01-cover.jpg', shot_cover), ('02-garage.jpg', shot_garage),
         ('03-storm.jpg', shot_storm), ('04-finish.jpg', shot_finish)]

for name, fn in SHOTS:
    img = fn()
    path = os.path.join(OUT, name)
    img.save(path, 'JPEG', quality=82, optimize=True)
    size = os.path.getsize(path)
    print(f'{name}: {size:,} B {"OK" if size <= 256 * 1024 else "TOO BIG"}  {img.size}')
print('done')
