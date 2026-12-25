"""The golem with both arms up: head, body and legs of its windup, arms cut from the first drawing of this pose.

    python tools/raise_golem.py first_drawing.png          (needs Pillow, numpy)

That drawing (git show 9710c85:src/assets/sprites/golemRaise.png) had a smaller head and longer legs than every other pose, so only its arms are used.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SPRITES = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'sprites'
PAD_X, PAD_TOP = 12, 12


def cut(image, corners):
    """What of the picture lies inside the corners, and the rest."""
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(corners, fill=255)
    inside, outside = np.array(image), np.array(image)
    keep = np.array(mask) > 0
    inside[~keep] = 0
    outside[keep] = 0
    return Image.fromarray(inside, 'RGBA'), Image.fromarray(outside, 'RGBA')


first = Image.open(sys.argv[1]).convert('RGBA')
windup = Image.open(SPRITES / 'golemWindup.png').convert('RGBA')
near, _ = cut(first, [(0, 0), (26, 0), (26, 20), (33, 36), (33, 40), (27, 56), (12, 50), (0, 20)])
far, _ = cut(first, [(74, 0), (99, 0), (99, 22), (91, 50), (74, 57), (66, 42), (66, 36), (74, 20)])
_, body = cut(windup, [(0, 10), (20, 10), (24, 20), (26, 30), (25, 42), (18, 49), (0, 49)])
_, body = cut(body, [(69, 18), (88, 18), (88, 52), (69, 52), (66, 46), (66, 32)])

canvas = Image.new('RGBA', (windup.width + PAD_X * 2, windup.height + PAD_TOP))
for part, x, y in ((near, -5, -7), (far, -7, -8), (body, 0, 0)):
    canvas.alpha_composite(part, (x + PAD_X, y + PAD_TOP))
canvas.save(SPRITES / 'golemRaise.png', optimize=True)
