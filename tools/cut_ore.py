"""The three ore rocks and what comes out of them. Run after cut_items.py.

    python tools/cut_ore.py            (needs Pillow, numpy, scipy)
"""
import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

SPRITES = ROOT.parent / 'src' / 'assets' / 'sprites'
ITEMS = ROOT.parent / 'src' / 'assets' / 'items'
for ore in ('copper', 'iron', 'crystal'):
    a = cut(ROOT / 'art' / 'props' / f'ore_{ore}.webp', gaps=False)
    ys, xs = np.where(a[..., 3] > 0)
    Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA').save(SPRITES / f'ore{ore.title()}.png', optimize=True)
    Image.open(ITEMS / f'{ore}.png').save(SPRITES / f'ore{ore.title()}Bit.png', optimize=True)
