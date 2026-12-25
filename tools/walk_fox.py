"""The fox's run. Its stretched picture was drawn with a smaller head: it gets the one from the other step.

    python tools/walk_fox.py          (needs Pillow, numpy, scipy)
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import label

HERE = Path(__file__).resolve().parent
SPRITES = HERE.parent / 'src' / 'assets' / 'sprites'
push = np.array(Image.open(HERE / 'art' / 'foxStep1.png').convert('RGBA'))
reach = np.array(Image.open(HERE / 'art' / 'foxStep3.png').convert('RGBA'))


def above(img, xs, ys):
    h, w = img.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    return (x >= xs[0]) & (y <= np.interp(np.arange(w), xs, ys)[None, :])


reach[above(reach, [73, 78, 84, 90, 96, 104, 112, 118], [41, 47, 51, 54, 55, 55, 53, 48])] = 0
# Crumbs of the old chin
parts, count = label(reach[..., 3] > 0, np.ones((3, 3)))
for i in range(1, count + 1):
    if (parts == i).sum() < 14 and np.nonzero(parts == i)[1].min() > 60:
        reach[parts == i] = 0
head = push.copy()
head[~above(push, [51, 59, 64, 72, 80, 90, 98, 106, 110], [49, 53, 56, 59, 60, 60, 57, 54, 49])] = 0

UP = 5
stretched = np.zeros((reach.shape[0] + UP, 124, 4), np.uint8)
stretched[UP:, :reach.shape[1]] = reach
for y, x in zip(*np.nonzero(head[..., 3])):
    at = (y - 5 + UP, x + 10)
    if 0 <= at[0] < stretched.shape[0] and at[1] < 124:
        stretched[at] = head[y, x]


def save(name, img, lift):
    """Off the ground by this many pixels."""
    out = np.zeros((img.shape[0] + lift, img.shape[1], 4), np.uint8)
    out[:img.shape[0]] = img
    Image.fromarray(out, 'RGBA').save(SPRITES / f'fox{name}.png', optimize=True)


# Pushes off, flies, comes down, gathers
save('Step1', push, 0)
save('Step2', stretched, 6)
save('Step3', stretched, 0)
save('Step4', push, 3)
