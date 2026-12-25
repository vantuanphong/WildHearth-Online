"""The golem's walk, made from its standing picture so that head and body keep their size.

    python tools/walk_golem.py          (needs Pillow, numpy)

Legs step under the belly, forearms swing against them, and the weight rocks over the leg it stands on.
"""
from pathlib import Path

import numpy as np
from PIL import Image

SPRITES = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'sprites'
PAD = 7

src = np.array(Image.open(SPRITES / 'golem.png').convert('RGBA'))
H, W = src.shape[:2]
ys, xs = np.mgrid[0:H, 0:W]

# Under the belly, whose lower edge runs through these points, are the legs
edge = np.interp(np.arange(W), [18, 21, 24, 28, 32, 37, 49, 51, 54, 57, 60, 63, 65], [72, 72, 74, 75, 76, 78, 78, 77, 75, 73, 70, 68, 67])
under = ys >= edge[None, :]
near = under & (xs >= 20) & (xs <= 42) & ~((xs <= 21) & (ys < 77))
far = under & (xs >= 44) & (xs <= 65)
# From the elbow down
near_arm = (ys >= 52) & ~near & (xs <= np.interp(ys, [52, 57, 58, 70, 71, 81], [17, 17, 18, 19, 21, 21]))
far_arm = (ys >= 48) & ~far & (xs >= np.interp(ys, [48, 66, 68, 72], [69, 68, 65, 65]))


def layer(mask):
    out = src.copy()
    out[~mask] = 0
    return out


def put(canvas, part, dx, dy):
    for y, x in zip(*np.nonzero(part[..., 3])):
        shift = dx[y] if isinstance(dx, np.ndarray) else dx
        to_y, to_x = y + dy + PAD, x + int(shift) + PAD
        if 0 <= to_y < canvas.shape[0] and 0 <= to_x < canvas.shape[1]:
            canvas[to_y, to_x] = part[y, x]


def leg(mask):
    """With more of it hidden under the belly, for when it reaches out."""
    part = layer(mask)
    for x in range(W):
        column = np.nonzero(part[:, x, 3])[0]
        if len(column) and column[0] < 80:
            top = column[0]
            part[max(0, top - 5):top, x] = part[min(H - 1, top + 1), x]
    return part


body = layer(~(near | far | near_arm | far_arm))
# What the arms cover: the line along the side of the body
for y in range(52, 72):
    body[y, 17:20] = np.where(body[y, 17:20, 3:] > 0, body[y, 17:20], src[53, 17])
near_leg, far_leg = leg(near), leg(far)
near_hand, far_hand = layer(near_arm), layer(far_arm)
rows = np.arange(H)


def frame(name, near_at, far_at, dip, rock, swing):
    canvas = np.zeros((H + PAD, W + PAD * 2, 4), np.uint8)
    put(canvas, far_leg, *far_at)
    put(canvas, near_leg, *near_at)
    lean = np.round(rock * np.clip((66 - rows) / 50, 0, 1))
    put(canvas, far_hand, np.round(lean + swing * np.clip((rows - 46) / 24, 0, 1)), dip)
    put(canvas, body, lean, dip)
    put(canvas, near_hand, np.round(lean - swing * np.clip((rows - 50) / 28, 0, 1)), dip)
    Image.fromarray(canvas, 'RGBA').save(SPRITES / f'golem{name}.png', optimize=True)


frame('Step1', (5, 0), (-5, 0), 1, 0, 4)
frame('Step2', (0, 0), (0, -4), -1, -2, 0)
frame('Step3', (-4, 0), (4, 0), 1, 0, -4)
frame('Step4', (1, -5), (0, 0), -1, 2, 0)
