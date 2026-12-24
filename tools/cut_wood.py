"""Stumps, saplings, the axe, and the bits that fly out of a felled tree. Run after cut_items.py.

    python tools/cut_wood.py          (needs Pillow, numpy, scipy)
"""
import colorsys

import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

SPRITES = ROOT.parent / 'src' / 'assets' / 'sprites'
ITEMS = ROOT.parent / 'src' / 'assets' / 'items'


def trimmed(path, grid, gaps):
    a = cut(path, grid, gaps=gaps)
    ys, xs = np.where(a[..., 3] > 0)
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')


def autumn(im):
    """The young maple is the leafy sapling with its greens turned orange."""
    im = im.copy()
    for x in range(im.width):
        for y in range(im.height):
            r, g, b, a = im.getpixel((x, y))
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and 0.16 < h < 0.48 and s > 0.2:
                im.putpixel((x, y), (*(round(c * 255) for c in colorsys.hsv_to_rgb(0.03 + v * 0.06, min(1, s * 1.15), min(1, v * 1.25))), a))
    return im


for name in ('stumpWood', 'stumpBirch', 'saplingPine', 'saplingLeaf'):
    im = trimmed(ROOT / 'art' / 'props' / f'{name}.webp', 64, name.startswith('sapling'))
    im.save(SPRITES / f'{name}.png', optimize=True)
    if name == 'saplingLeaf':
        autumn(im).save(SPRITES / 'saplingMaple.png', optimize=True)
trimmed(ROOT / 'art' / 'items' / 'axe.webp', 48, False).save(SPRITES / 'axe.png', optimize=True)
for wood in ('pine', 'maple', 'birch', 'oak'):
    Image.open(ITEMS / f'wood_{wood}.png').save(SPRITES / f'woodBit_{wood}.png', optimize=True)
    Image.open(ITEMS / f'cone_{wood}.png').save(SPRITES / f'seedBit_{wood}.png', optimize=True)
