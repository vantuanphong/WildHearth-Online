"""Cuts the furniture out of its white background: tools/art/furniture/<name>.webp becomes in<Name>.png.

    python tools/cut_furniture.py          (needs Pillow, numpy, scipy)
"""
import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

# Only these have holes to see through; elsewhere enclosed white is a pillow or a cloud
OPEN = {'wheel', 'chair', 'rack', 'basket', 'table', 'workbench'}
GRID = 128

for path in sorted((ROOT / 'art' / 'furniture').glob('*.webp')):
    a = cut(path, GRID, gaps=path.stem in OPEN)
    ys = np.where(a[..., 3].any(1))[0]
    xs = np.where(a[..., 3].any(0))[0]
    a = a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    name = f'in{path.stem.capitalize()}.png'
    Image.fromarray(a, 'RGBA').save(ROOT.parent / 'src' / 'assets' / 'sprites' / name, optimize=True)
    print(name, a.shape[1], 'x', a.shape[0])
