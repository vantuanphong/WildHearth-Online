"""Takes a hat off a drawing of the hero wearing it.

    python tools/cut_hat.py straw farmer      (needs Pillow, numpy, scipy)

Reads tools/art/hats/<hat>/<pose>.webp, drawn over the bare-headed <outfit> the way cut_outfit.py
explains. Writes src/assets/hats/<hat>/<sprite>.png and prints where its corner goes on each pose,
for src/game/wardrobe.ts. Walking and standing share a drawing: the head is the same.
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from cut_outfit import INK, PLACE, SPRITES, hsv, load
from cut_poses import ROOT, cut
from hero_masks import SKIN

# Straw is yellower than any hair or skin
HATS = {'straw': lambda h, s, v: 31 < h < 62 and s > 0.42 and v > 0.28}
COLOURS = 14
HEAD = 34
ENDS = 14


def take(hat, pose):
    a = cut(ROOT / 'art' / 'hats' / hat / f'{pose}.webp', gaps=False)
    on = a[..., 3] > 0
    left, top = PLACE[pose]
    straw = np.zeros(on.shape, bool)
    for y, x in zip(*np.where(on)):
        straw[y, x] = y < top + HEAD and HATS[hat](*hsv(a[y, x]))
    # In one piece: the band is dark, and joins the crown to the brim
    joined = ndimage.binary_closing(np.pad(straw, 12), np.ones((9, 1)))[12:-12, 12:-12]
    lab, _ = ndimage.label(ndimage.binary_closing(joined, iterations=1), np.ones((3, 3)))
    size = np.bincount(lab.ravel())
    size[0] = 0
    whole = ndimage.binary_fill_holes(lab == size.argmax()) & on
    # Tufts at the ends of the brim would come and go with the pose
    ends = np.zeros(on.shape, bool)
    xs = np.where(whole.any(0))[0]
    ends[:, xs[0]:xs[0] + ENDS] = ends[:, xs[-1] - ENDS + 1:xs[-1] + 1] = True
    whole &= ~ends | ndimage.binary_opening(whole, np.ones((3, 3)), iterations=2)
    # A clean dark line all round it; single straws go without
    body = ndimage.binary_opening(whole)
    line = ndimage.binary_dilation(body) & ~whole
    return a, whole, line


def main(hat, outfit):
    out = ROOT.parent / 'src' / 'assets' / 'hats' / hat
    out.mkdir(parents=True, exist_ok=True)
    got = {p: take(hat, p) for p in ('stand', 'attack')}
    fresh = np.concatenate([a[on][:, :3] for a, on, _ in got.values()])
    palette = Image.fromarray(fresh[None], 'RGB').quantize(COLOURS, Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE)
    where = {}
    for pose, (a, on, line) in got.items():
        rgb = np.array(Image.fromarray(a[..., :3], 'RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGB'))
        rgb[line] = INK
        on = on | line
        ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
        rgba = np.dstack([rgb, np.where(on, 255, 0)]).astype(np.uint8)
        rgba[~on] = 0
        Image.fromarray(rgba[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], 'RGBA').save(out / f'{SPRITES[pose]}.png', optimize=True)
        where[pose] = (int(xs[0]) - PLACE[pose][0], int(ys[0]) - PLACE[pose][1])
    # How far the head moves from standing to walking: lay one face on the other
    face = {p: load('masks', SPRITES[p])[:HEAD, :, 0] == SKIN for p in ('stand', 'walk')}
    big = {p: np.pad(f, ((8, 8), (8, 40)))[:, :80] for p, f in face.items()}
    best = max(((int((np.roll(big['stand'], (dy, dx), (0, 1)) & big['walk']).sum()), dx, dy) for dy in range(-6, 7) for dx in range(-2, 30)))
    where['walk'] = (where['stand'][0] + best[1], where['stand'][1] + best[2])
    print({SPRITES[p]: w for p, w in where.items()}, 'face shared', best[0], 'of', int(face['walk'].sum()))


if __name__ == '__main__':
    main(*sys.argv[1:3])
