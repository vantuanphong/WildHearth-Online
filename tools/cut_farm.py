"""Cuts the farm props out of their white background: tools/art/farm/<name>.webp becomes farm<Name>.png.

    python tools/cut_farm.py          (needs Pillow, numpy, scipy)
"""
import numpy as np
from PIL import Image

from cut_poses import ROOT, cut

GRID = 96

for path in sorted((ROOT / 'art' / 'farm').glob('*.webp')):
    a = cut(path, GRID, gaps=path.stem == 'press')  # daylight between the posts
    ys = np.where(a[..., 3].any(1))[0]
    xs = np.where(a[..., 3].any(0))[0]
    a = a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    name = f'farm{path.stem[0].upper()}{path.stem[1:]}.png'
    Image.fromarray(a, 'RGBA').save(ROOT.parent / 'src' / 'assets' / 'sprites' / name, optimize=True)
    print(name, a.shape[1], 'x', a.shape[0])
