"""Cuts the hero's poses off the ground: heroUp, heroTuck, heroFall, heroLand and heroFly.
Files that start with _ are not the hero: the old master and the flying sword, cut tight.

    python tools/cut_jump.py      (needs Pillow, numpy, scipy)

Reads tools/art/heroJump/*.webp. The middle of each picture is the middle of the body, not counting
the cape, so the poses turn and follow each other without a jerk. Feet are on the bottom row.
"""
import numpy as np
from PIL import Image

from cut_poses import GRID, ROOT, cut

for path in sorted((ROOT / 'art' / 'heroJump').glob('*.webp')):
    a = cut(path, gaps=False)  # the whites of the eyes would count as gaps
    if path.stem[0] == '_':
        if path.stem == '_sage':
            # The slit between his staff and his robe
            low = a[78:]
            low[low[..., :3].min(2) > 225] = 0
        box = Image.fromarray(a, 'RGBA')
        file = ROOT.parent / 'src' / 'assets' / 'sprites' / f'{path.stem[1:]}.png'
        box.crop(box.getbbox()).save(file, optimize=True)
        print(file.name, box.getbbox())
        continue
    r, g, b = (a[..., i].astype(int) for i in range(3))
    tunic = (a[..., 3] > 0) & (b > r + 40) & (b > 110)
    mid = round(float(np.where(tunic)[1].mean()))
    ys = np.where(a[..., 3].any(1))[0]
    xs = np.where(a[..., 3].any(0))[0]
    reach = max(mid - xs[0], xs[-1] + 1 - mid)
    a = np.pad(a, ((0, 0), (GRID, GRID), (0, 0)))[ys[0]:ys[-1] + 1, mid - reach + GRID:mid + reach + GRID]
    file = ROOT.parent / 'src' / 'assets' / 'sprites' / f'hero{path.stem.capitalize()}.png'
    Image.fromarray(a, 'RGBA').save(file, optimize=True)
    print(file.name, a.shape[1], 'x', a.shape[0])
