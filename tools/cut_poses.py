"""Cuts drawn monster poses out of their white background and sizes them for the game.

    python tools/cut_poses.py golem      (needs Pillow, numpy, scipy)

Reads tools/art/<name>/*.webp: all poses share one canvas and one scale. "stand" becomes
<name>.png, the others <name><Pose>.png in src/assets/sprites. Every pose is centred on the
standing one, with its feet on the bottom row.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

GRID = 128  # the drawings are made of blocks about 1/128 of the canvas wide
WHITE_INSIDE = {'sheep', 'goat', 'hawk', 'puffer', 'shark'}  # pale wool is not a gap
ROOT = Path(__file__).resolve().parent


def cut(path: Path, grid: int = GRID, gaps: bool = True) -> np.ndarray:
    a = np.array(Image.open(path).convert('RGB').resize((768, 768), Image.LANCZOS)).astype(int)
    near_white = (a.min(2) > 225) & (a.max(2) - a.min(2) < 28)
    lab, n = ndimage.label(near_white)
    size = np.bincount(lab.ravel(), minlength=n + 1)
    edge = set(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]].tolist())
    # Gaps between arms and body are background too; specks of light in the eyes are not
    empty = [i for i in range(1, n + 1) if i in edge or (gaps and size[i] > 120)]
    solid = ~np.isin(lab, empty)
    parts, m = ndimage.label(solid)
    keep = np.bincount(parts.ravel(), minlength=m + 1) > 60
    keep[0] = False
    solid = keep[parts]
    # Average only what belongs to the figure, so no white bleeds into the outline
    k = 768 // grid
    block = lambda v: v.reshape(grid, k, grid, k, *v.shape[2:]).mean((1, 3))
    cover = block(solid.astype(float))
    rgb = block(a * solid[..., None]) / np.maximum(cover, 1e-6)[..., None]
    out = np.zeros((grid, grid, 4), np.uint8)
    on = cover >= 0.5
    out[on, :3] = rgb[on].round().clip(0, 255)
    out[on, 3] = 255
    return out


def main(name: str) -> None:
    out = ROOT.parent / 'src' / 'assets' / 'sprites'
    poses = {p.stem: cut(p, gaps=name not in WHITE_INSIDE) for p in sorted((ROOT / 'art' / name).glob('*.webp'))}
    xs = np.where(poses['stand'][..., 3].any(0))[0]
    twice_mid = int(xs[0] + xs[-1] + 1)
    for pose, a in poses.items():
        ys = np.where(a[..., 3].any(1))[0]
        xs = np.where(a[..., 3].any(0))[0]
        reach = max(twice_mid - 2 * int(xs[0]), 2 * int(xs[-1] + 1) - twice_mid)
        left, right = (twice_mid - reach) // 2, (twice_mid + reach) // 2
        a = np.pad(a, ((0, 0), (GRID, GRID), (0, 0)))[ys[0]:ys[-1] + 1, left + GRID:right + GRID]
        file = out / f"{name}{'' if pose == 'stand' else pose}.png"
        Image.fromarray(a, 'RGBA').save(file, optimize=True)
        print(file.name, a.shape[1], 'x', a.shape[0])


if __name__ == '__main__':
    main(sys.argv[1])
