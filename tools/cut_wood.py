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

# Pictures for the bag of what Otto makes, from the sprites that stand in the world
def boxed(im, size=48):
    k = max(1, min(size / im.width, size / im.height)) if max(im.size) < size else min(size / im.width, size / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)
    out = Image.new('RGBA', (size, size))
    out.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return out


for thing, name in (('bench', 'bench'), ('lamp', 'lanternPost')):
    im = Image.open(SPRITES / f'{name}.png').convert('RGBA')
    boxed(im.crop(im.getbbox())).save(ITEMS / f'yard_{thing}.png', optimize=True)

# Two posts and their rails, as drawFenceSegmentH draws them
fence = Image.new('RGBA', (48, 48))
bar = lambda c, x, y, w, h: fence.paste(c, (x, y, x + w, y + h))
for y in (18, 29):
    bar('#2A1A12', 2, y, 44, 8)
    bar('#9C6639', 3, y + 2, 42, 4)
    bar('#C78E59', 3, y + 2, 42, 1)
for x in (6, 30):
    bar('#2A1A12', x, 8, 12, 34)
    bar('#8F5930', x + 2, 10, 8, 30)
    bar('#C9905B', x + 2, 10, 8, 3)
    bar('#C9905B', x + 3, 13, 2, 24)
fence.save(ITEMS / 'yard_fence.png', optimize=True)
