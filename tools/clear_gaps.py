"""Clears the white paper left showing through closed gaps: between branches, bench slats, under the well's roof.

bakeSprites.ts only cuts away the outside, so run this after it: python tools/clear_gaps.py
"""
from collections import deque
from pathlib import Path

from PIL import Image

SPRITES = Path(__file__).parent.parent / "src/assets/sprites"
# Where the gaps are, as fractions of the picture: left, top, right, bottom
GAPS = [
    ("cherryTree", (0.28, 0.6, 0.72, 0.8)),
    ("cherryTree", (0.15, 0.5, 0.26, 0.58)),
    ("autumnTree", (0.28, 0.58, 0.72, 0.76)),
    ("oakTree", (0.28, 0.55, 0.72, 0.75)),
    ("birchTree", (0.3, 0.46, 0.7, 0.62)),
    ("orangeTree", (0.3, 0.55, 0.7, 0.75)),
    ("orangeTreeBare", (0.3, 0.55, 0.7, 0.75)),
    ("orangeTreeUnripe", (0.3, 0.55, 0.7, 0.75)),
    ("appleTree", (0.3, 0.55, 0.7, 0.75)),
    ("appleTreeBare", (0.3, 0.55, 0.7, 0.75)),
    ("appleTreeUnripe", (0.3, 0.55, 0.7, 0.75)),
    ("bench", (0, 0, 1, 0.5)),
    ("well", (0.1, 0.25, 0.9, 0.6)),
]


def clear(name: str, box: tuple[float, float, float, float]) -> int:
    path = SPRITES / f"{name}.png"
    image = Image.open(path).convert("RGBA")
    w, h = image.size
    px = image.load()
    x1, y1, x2, y2 = int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)

    def pale(x: int, y: int, least: int) -> bool:
        r, g, b, a = px[x, y]
        return a > 0 and min(r, g, b) >= least and max(r, g, b) - min(r, g, b) < 24

    queue = deque((x, y) for y in range(y1, y2) for x in range(x1, x2) if pale(x, y, 246))
    gone = set(queue)
    while queue:
        x, y = queue.popleft()
        for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if near not in gone and x1 <= near[0] < x2 and y1 <= near[1] < y2 and pale(*near, 205 if name != "birchTree" else 238):
                gone.add(near)
                queue.append(near)
    for x, y in gone:
        px[x, y] = (0, 0, 0, 0)
    if gone:
        image.save(path, optimize=True)
    return len(gone)


for sprite, gap in GAPS:
    print(sprite, clear(sprite, gap))
