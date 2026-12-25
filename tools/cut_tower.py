"""The lantern tower by the sea, from ruin to roof, all at one scale and round one middle line.

    python tools/cut_tower.py          (needs Pillow, numpy, scipy)
"""
import colorsys

import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

GRID = 192
SPRITES = ROOT.parent / 'src' / 'assets' / 'sprites'
NAMES = {'ruin': 'towerRuin', 'base': 'towerBase', 'open': 'towerOpen', 'whole': 'towerLit'}


def middle(a):
    """Of the round foot, not of whatever lies beside it."""
    ys, _ = np.where(a[..., 3] > 0)
    xs = np.where(a[ys.max() - 34:ys.max() - 24, :, 3].any(0))[0]
    return int(xs[0] + xs[-1] + 1) // 2


def dark(im):
    """The same lantern with no flame in it: every glowing yellow turns to dim glass."""
    im = im.copy()
    for x in range(im.width):
        for y in range(im.height * 2 // 5):
            r, g, b, a = im.getpixel((x, y))
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and v > 0.8 and 0.04 < h < 0.18 and y > im.height * 0.2:
                k = 0.45 + (v - 0.8)
                im.putpixel((x, y), (int(118 * k + 30), int(142 * k + 34), int(150 * k + 40), a))
    return im


for name, key in NAMES.items():
    a = cut(ROOT / 'art' / 'tower' / f'{name}.webp', GRID, gaps=name != 'whole')
    if name == 'open':
        # Slivers of the white behind the railing
        a[:90][a[:90, :, :3].min(-1) > 205] = 0
    ys, xs = np.where(a[..., 3] > 0)
    mid = middle(a)
    half = max(mid - xs.min(), xs.max() + 1 - mid)
    im = Image.fromarray(np.pad(a, ((0, 0), (GRID, GRID), (0, 0)))[ys.min():ys.max() + 1, mid - half + GRID:mid + half + GRID], 'RGBA')
    im.save(SPRITES / f'{key}.png', optimize=True)
    if name == 'whole':
        dark(im).save(SPRITES / 'towerDark.png', optimize=True)
    print(key, im.size)
