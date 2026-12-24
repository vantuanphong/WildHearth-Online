"""Cuts plants for the game and draws their picked and unripe versions from the ripe picture.

    python tools/cut_plants.py          (needs Pillow, numpy, scipy)

tools/art/plants/<name>.webp becomes <name>.png. Plants listed in FRUIT also get
<name>Bare.png, with leaves copied over the fruit, and <name>Unripe.png, with the fruit in green.
"""
import colorsys

import numpy as np
from PIL import Image
from scipy import ndimage

from cut_poses import ROOT, cut

# Hue range of the fruit in degrees, and the lowest saturation that still counts as fruit
FRUIT = {'berryBush': (340, 14, 0.55), 'blueberryBush': (203, 240, 0.5), 'appleTree': (340, 14, 0.6), 'orangeTree': (4, 48, 0.8)}
# Fruit of the wrong colour in the drawing, painted over with leaves
STRAY = {'berryBush': (185, 245, 0.45), 'blueberryBush': (335, 16, 0.45)}
UNRIPE_HUE = 82


def hsv(rgb):
    return np.array(Image.fromarray(rgb, 'RGB').convert('HSV')).astype(float) * [360 / 255, 1 / 255, 1 / 255]


def fruit_mask(a, lo, hi, sat, trunk=False, least=4):
    h, s, v = np.moveaxis(hsv(a[..., :3]), 2, 0)
    hue = (h >= lo) | (h <= hi) if lo > hi else (h >= lo) & (h <= hi)
    m = (a[..., 3] > 0) & hue & (s > sat) & (v > 0.3)
    if trunk:
        m[int(a.shape[0] * 0.62):] = False
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=1))
    # Bark shares the fruit's hue: fruit comes in small round blobs above the trunk
    lab, n = ndimage.label(m)
    out = np.zeros_like(m)
    for i, box in enumerate(ndimage.find_objects(lab), 1):
        size = (lab[box] == i).sum()
        h_, w_ = lab[box].shape
        if size >= least and size > 0.3 * h_ * w_ and max(h_, w_) < a.shape[1] * 0.24:
            out |= lab == i
    return out


def leaves_over(a, mask):
    """Fills each fruit with a piece of the crown from close by."""
    out = a.copy()
    hole = ndimage.binary_dilation(mask, iterations=1) & (a[..., 3] > 0)
    h, s, v = np.moveaxis(hsv(a[..., :3]), 2, 0)
    leaf = (a[..., 3] > 0) & ~hole & (h > 60) & (h < 200)
    lab, n = ndimage.label(hole)
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        best = None
        for dy in range(-22, 23):
            for dx in range(-22, 23):
                y, x = ys + dy, xs + dx
                if y.min() < 0 or x.min() < 0 or y.max() >= a.shape[0] or x.max() >= a.shape[1]:
                    continue
                score = (~leaf[y, x]).mean() * 100 + np.hypot(dy, dx) * 0.1 + abs(dy) * 0.1
                if best is None or score < best[0]:
                    best = (score, y, x)
        _, y, x = best
        fine = leaf[y, x]
        out[ys[fine], xs[fine], :3] = a[y[fine], x[fine], :3]
        if (~fine).any():
            _, (ny, nx) = ndimage.distance_transform_edt(~leaf, return_indices=True)
            ys, xs = ys[~fine], xs[~fine]
            out[ys, xs, :3] = a[ny[ys, xs], nx[ys, xs], :3]
    return out


def unripe(a, mask):
    out = a.copy()
    for y, x in zip(*np.where(mask)):
        h, s, v = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255))
        out[y, x, :3] = [round(c * 255) for c in colorsys.hsv_to_rgb(UNRIPE_HUE / 360, min(s, 0.62), 0.25 + v * 0.55)]
    return out


def drop_halo(a):
    """Pale leftovers of the paper around the outline."""
    for _ in range(2):
        h, s, v = np.moveaxis(hsv(a[..., :3]), 2, 0)
        rim = ndimage.binary_dilation(a[..., 3] == 0, border_value=1)
        a[rim & (v > 0.42) & (s < 0.3)] = 0
    return a


for path in sorted((ROOT / 'art' / 'plants').glob('*.webp')):
    name = path.stem
    a = cut(path, 192 if name.endswith('Tree') else 96, gaps=name != 'birchTree')
    if name != 'birchTree':  # its bark is white
        a = drop_halo(a)
    ys = np.where(a[..., 3].any(1))[0]
    xs = np.where(a[..., 3].any(0))[0]
    a = a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    if name in STRAY:
        a = leaves_over(a, fruit_mask(a, *STRAY[name], least=1))
    looks = {'': a}
    if name in FRUIT:
        mask = fruit_mask(a, *FRUIT[name], trunk=name.endswith('Tree'))
        looks |= {'Bare': leaves_over(a, mask), 'Unripe': unripe(a, mask)}
    for look, image in looks.items():
        Image.fromarray(image, 'RGBA').save(ROOT.parent / 'src' / 'assets' / 'sprites' / f'{name}{look}.png', optimize=True)
    print(name, a.shape[1], 'x', a.shape[0])
