"""Takes a hat off a drawing of the hero wearing it.

    python tools/cut_hat.py straw      (needs Pillow, numpy, scipy)

Reads tools/art/hats/<hat>/stand.webp, drawn over the bare-headed hero the way cut_outfit.py
explains, and writes src/assets/hats/<hat>.png. He is seen from the same side in every pose, so one
drawing does for all. Its places on the others are in src/game/wardrobe.ts.
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from cut_outfit import INK, PLACE, hsv
from cut_poses import ROOT, cut

# Straw is yellower than any hair or skin
HATS = {'straw': lambda h, s, v: 29 < h < 70 and s > 0.2 and v > 0.4}
COLOURS = 14
# Columns taken out of each half of the brim, so it ends a little past the hair
TRIM = {'straw': 3}


def main(hat):
    a = cut(ROOT / 'art' / 'hats' / hat / 'stand.webp', gaps=False)
    on = a[..., 3] > 0
    left, top = PLACE['stand']
    straw = np.zeros(on.shape, bool)
    for y, x in zip(*np.where(on)):
        straw[y, x] = y < top + 19 and HATS[hat](*hsv(a[y, x]))
    # In one piece: the band is dark, and joins the crown to the brim
    joined = ndimage.binary_closing(np.pad(straw, 12), np.ones((9, 1)))[12:-12, 12:-12]
    lab, _ = ndimage.label(joined, np.ones((3, 3)))
    size = np.bincount(lab.ravel())
    size[0] = 0
    body = ndimage.binary_opening(ndimage.binary_fill_holes(lab == size.argmax()) & on)
    xs = np.where(body.any(0))[0]
    cols = [x for x in range(xs[0] - 1, xs[-1] + 2) if not (4 <= x - xs[0] < 4 + TRIM[hat] or 4 <= xs[-1] - x < 4 + TRIM[hat])]
    ys = np.where(body.any(1))[0]
    body, a = body[ys[0] - 1:ys[-1] + 2][:, cols], a[ys[0] - 1:ys[-1] + 2][:, cols]
    line = ndimage.binary_dilation(body) & ~body
    strip = Image.fromarray(a[..., :3], 'RGB')
    palette = Image.fromarray(a[body][None, :, :3], 'RGB').quantize(COLOURS, Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE)
    rgb = np.array(strip.quantize(palette=palette, dither=Image.Dither.NONE).convert('RGB'))
    rgb[line] = INK
    rgba = np.dstack([rgb, np.where(body | line, 255, 0)]).astype(np.uint8)
    rgba[~(body | line)] = 0
    out = ROOT.parent / 'src' / 'assets' / 'hats' / f'{hat}.png'
    Image.fromarray(rgba, 'RGBA').save(out, optimize=True)
    print(rgba.shape[1], 'x', rgba.shape[0], 'standing at', (cols[0] - left, int(ys[0]) - 1 - top))


if __name__ == '__main__':
    main(sys.argv[1])
