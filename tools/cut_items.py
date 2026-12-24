"""Makes the item pictures: tools/art/items/<id>.webp becomes src/assets/items/<id>.png, 48 square.

    python tools/cut_items.py          (needs Pillow, numpy, scipy)

The two bows are drawn here, and each crop's seed bag is the plain bag with the crop in front.
"""
import colorsys
import math

import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

SRC = ROOT / 'art' / 'items'
OUT = ROOT.parent / 'src' / 'assets' / 'items'
INK = (43, 24, 10, 255)
CROPS = ['moon_berry', 'gold_shroom', 'ember_flower', 'moss_fruit']


def item(name: str, size: int) -> Image.Image:
    """The picture trimmed to what is drawn, so every item fills its slot alike."""
    path = SRC / f'{name}.webp'
    on = cut(path, 96, gaps=False)[..., 3] > 0
    ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
    im = Image.open(path).convert('RGB').resize((768, 768), Image.LANCZOS)
    box = [int(xs[0]) * 8, int(ys[0]) * 8, int(xs[-1] + 1) * 8, int(ys[-1] + 1) * 8]
    side = max(box[2] - box[0], box[3] - box[1]) + 24
    sheet = Image.new('RGB', (side, side), 'white')
    sheet.paste(im.crop(box), ((side - box[2] + box[0]) // 2, (side - box[3] + box[1]) // 2))
    trimmed = SRC / '_trim.png'
    sheet.save(trimmed)
    a = cut(trimmed, size, gaps=name == 'hud_gear' or name.startswith('rope_'))  # only these have a hole to see through
    trimmed.unlink()
    return Image.fromarray(a, 'RGBA')


def bow(limb: list[str], grip: list[str], tip: str, string: str) -> Image.Image:
    """Drawn upright with the string on the left, then leaned over like the sword."""
    im = Image.new('RGBA', (48, 48))
    mid = {}
    for i in range(-190, 191):
        v = i / 190
        x = 15 + 15 * math.cos(v * math.pi / 2) ** 0.8 - 4 * max(0, abs(v) - 0.8) * 5 * 0.4
        mid[round(24 + v * 20)] = x
    lean = lambda x, y: (round(24 + (x - 22) * 0.74 - (y - 24) * 0.74), round(24 + (x - 22) * 0.74 + (y - 24) * 0.74))
    dots = {}
    for y10 in range(40, 441):
        y = y10 / 10
        lo, hi = mid[int(y)], mid[min(44, int(y) + 1)]
        x = lo + (hi - lo) * (y - int(y))
        far = abs(y - 24)
        w = 3.1 if far < 5 else 2.6 - far * 0.05
        tones = grip if far < 4.5 else [tip] * 3 if far > 18 else limb
        for j in range(-12, 13):
            s = j / 12
            dots[lean(x + s * w, y)] = tones[0 if s < -0.3 else 1 if s < 0.4 else 2]
    line = {lean(mid[4] + (mid[44] - mid[4]) * k / 300, 4 + 40 * k / 300): string for k in range(301)}
    for (x, y) in list(dots):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in dots and 0 <= x + dx < 48 and 0 <= y + dy < 48:
                im.putpixel((x + dx, y + dy), INK)
    for (x, y), c in [*line.items(), *dots.items()]:
        if 0 <= x < 48 and 0 <= y < 48:
            im.paste(c, (x, y, x + 1, y + 1))
    return im


def fog() -> Image.Image:
    """Three rolling bands of mist."""
    im = Image.new('RGBA', (48, 48))
    for top, left, right, tones in ((8, 9, 43, ['#F4F7F8', '#CBD5DA', '#9FAEB6']), (21, 3, 38, ['#E6ECEE', '#B9C6CD', '#8D9DA7']), (34, 10, 45, ['#D5DEE2', '#A7B6BE', '#7C8D98'])):
        body = {}
        for x in range(left, right):
            end = min(x - left, right - 1 - x)
            thick = 3 + min(4, end)
            mid = top + 3 + round(math.sin(x * 0.42 + top) * 1.7)
            for y in range(mid - thick // 2, mid - thick // 2 + thick):
                body[x, y] = tones[0 if y < mid - 1 else 1 if y < mid + 2 else 2]
        for x, y in body:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in body:
                    im.putpixel((x + dx, y + dy), INK)
        for (x, y), c in body.items():
            im.paste(c, (x, y, x + 1, y + 1))
    return im


# What is in the bottle: hue, saturation, brightness against the red one
JUICES = {'blue_berry': (0.63, 0.86, 1.0), 'apple': (0.115, 0.92, 1.42), 'orange': (0.065, 1.0, 1.4), 'moon_berry': (0.52, 0.8, 1.32)}


def refill(bottle: Image.Image, hue: float, sat: float, light: float) -> Image.Image:
    im = bottle.copy()
    for x in range(im.width):
        for y in range(im.height):
            r, g, b, a = im.getpixel((x, y))
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and (h > 0.9 or h < 0.03) and s > 0.45 and v > 0.3:
                im.putpixel((x, y), (*(round(c * 255) for c in colorsys.hsv_to_rgb(hue, s * sat, min(1, v * light))), a))
    return im


OUT.mkdir(parents=True, exist_ok=True)
for path in sorted(SRC.glob('*.webp')):
    if path.stem != 'seed_bag':
        item(path.stem, 48).save(OUT / f'{path.stem}.png', optimize=True)
for crop in CROPS:
    bag = item('seed_bag', 48)
    small = item(crop, 24)
    bag.alpha_composite(small, (23, 23))
    bag.save(OUT / f'seed_{crop}.png', optimize=True)
bow(['#C98F50', '#96622F', '#6B4123'], ['#8FC06A', '#5E9447', '#3F6E32'], '#E9D09C', '#8A6A42').save(OUT / 'bow.png', optimize=True)
bow(['#E6FBFF', '#86D4F2', '#3F8FC4'], ['#F1F3F6', '#B4BAC6', '#737A8A'], '#FFFFFF', '#6F9FBF').save(OUT / 'relic_bow.png', optimize=True)
fog().save(OUT / 'weather_fog.png', optimize=True)
for juice, tone in JUICES.items():
    refill(item('juice_red_berry', 48), *tone).save(OUT / f'juice_{juice}.png', optimize=True)
