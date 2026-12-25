"""Shells and honey as they lie about in the world, and the beehive. Run after cut_items.py.

    python tools/cut_shore.py          (needs Pillow, numpy, scipy)
"""
import numpy as np
from PIL import Image

from cut_items import item
from cut_poses import ROOT, cut

SPRITES = ROOT.parent / 'src' / 'assets' / 'sprites'
for name, size in (('shell_fan', 16), ('shell_spiral', 24), ('shell_star', 24), ('shell_pearl', 24), ('honey', 24)):
    im = item(name, size)
    im.crop(im.getbbox()).save(SPRITES / f'bit_{name}.png', optimize=True)
a = cut(ROOT / 'art' / 'props' / 'beehive.webp', 64, gaps=False)
ys, xs = np.where(a[..., 3] > 0)
Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA').save(SPRITES / 'beehive.png', optimize=True)
