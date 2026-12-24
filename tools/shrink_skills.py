"""Makes the skill pictures: tools/art/skills/<id>.webp becomes src/assets/skills/<id>.png, 48 square.

    python tools/shrink_skills.py          (needs Pillow)

The sword sweep and the gusts of wind are drawn here.
"""
import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / 'src' / 'assets' / 'skills'
OUT.mkdir(parents=True, exist_ok=True)
for path in sorted((ROOT / 'art' / 'skills').glob('*.webp')):
    small = Image.open(path).convert('RGB').resize((48, 48), Image.BOX)
    small.quantize(48, dither=Image.Dither.NONE).save(OUT / f'{path.stem}.png', optimize=True)


def paint(shape) -> Image.Image:
    """Teal like the other wind skills, with `shape` (x, y -> colour or None) outlined on it."""
    im = Image.new('RGB', (48, 48))
    on = {(x, y): shape(x + 0.5, y + 0.5) for x in range(48) for y in range(48)}
    for (x, y), c in on.items():
        k = max(0.0, 1 - (math.hypot(x - 23.5, y - 23.5) / 34) ** 2)
        near = any(on.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        base = '#0A2A2B' if near else (round(8 + 2 * k), round(56 + 46 * k), round(56 + 42 * k))
        im.paste(c or base, (x, y, x + 1, y + 1))
    return im


def sweep(x, y):
    outer, inner = math.hypot(x - 21, y - 27) - 20, math.hypot(x - 16, y - 31) - 18.5
    if outer > 0 or inner < 0 or (x < 5 and y > 30):
        return None
    return '#FFFFFF' if outer > -2.2 else '#FFF0B8' if outer > -4.6 else '#F2CE6A' if inner > 1.4 else '#D79A3C'


def gusts(x, y):
    for top, left, right, r in ((15, 7, 30, 5), (26, 4, 36, 5.5), (36, 12, 27, 4)):
        d = abs(y - top) if left < x < right else 99
        # The end curls back over itself
        a = math.atan2(y - (top - r if top < 30 else top + r), x - right)
        cy = top - r if top < 30 else top + r
        if x >= right or (a < -1.6 and top < 30) or (a > 1.6 and top > 30):
            d = min(d, abs(math.hypot(x - right, y - cy) - r))
        if d < 1.7:
            return '#FFFFFF' if d < 0.9 else '#BFEFE4'
    return None


paint(sweep).save(OUT / 'sweep.png', optimize=True)
paint(gusts).save(OUT / 'aura_wind.png', optimize=True)
