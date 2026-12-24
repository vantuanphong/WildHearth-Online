"""Draws the frames, buttons and slots of the interface, pixel by pixel.

    python tools/draw_ui.py          (needs Pillow)

Everything lands in src/assets/ui and is stretched by border-image in src/index.css, at two screen
pixels per drawn one. SLICE there must match the corner sizes here.
"""
import random
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'ui'
INK = '#2A170C'
WOOD = ['#4E2D16', '#6B4123', '#7E4F2B', '#96622F', '#B98246', '#D9A867']
IRON = ['#2B2A30', '#4A4A54', '#6E6F7A', '#9A9CA6', '#C9CCD2']
PAPER = ['#B98A52', '#D8B87F', '#E9D09C', '#F3E2B8', '#FBF1D3']


class Art:
    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w, h), fill or (0, 0, 0, 0))

    def r(self, x, y, w, h, c):
        self.im.paste(Image.new('RGBA', (w, h), c), (x, y))
        return self

    def dot(self, x, y, c):
        return self.r(x, y, 1, 1, c)

    def corners(self, size=1):
        """Nips the corners off, for a hand-cut look."""
        for i in range(size):
            for j in range(size - i):
                for x, y in ((i, j), (self.w - 1 - i, j), (i, self.h - 1 - j), (self.w - 1 - i, self.h - 1 - j)):
                    self.im.putpixel((x, y), (0, 0, 0, 0))
        return self

    def save(self, name):
        self.im.save(OUT / f'{name}.png', optimize=True)


def grain(a, x, y, w, h, rnd, along='x', amount=1.0):
    for _ in range(int(w * h / 26 * amount)):
        c = rnd.choice([WOOD[1], WOOD[1], WOOD[3]])
        if along == 'x':
            n = min(rnd.randint(3, 9), w)
            a.r(x + rnd.randint(0, w - n), y + rnd.randint(0, h - 1), n, 1, c)
        else:
            n = min(rnd.randint(3, 9), h)
            a.r(x + rnd.randint(0, w - 1), y + rnd.randint(0, h - n), 1, n, c)


def rivet(a, x, y):
    a.r(x, y, 2, 2, IRON[3]).dot(x, y, IRON[4]).dot(x + 1, y + 1, IRON[1])


def window():
    """Big frame: four beams, held at the corners by iron plates. 64 square, corners 18."""
    rnd = random.Random(4)
    a = Art(64, 64)
    n = 64
    t = 9
    a.r(0, 0, n, n, INK)
    a.r(1, 1, n - 2, n - 2, WOOD[2])
    for y0 in (1, n - 1 - t):
        a.r(1, y0, n - 2, t, WOOD[2])
        grain(a, 2, y0 + 1, n - 4, t - 2, rnd)
        a.r(1, y0, n - 2, 1, WOOD[4]).r(1, y0 + 1, n - 2, 1, WOOD[3]).r(1, y0 + t - 1, n - 2, 1, WOOD[0])
    for x0 in (1, n - 1 - t):
        a.r(x0, 1 + t, t, n - 2 - 2 * t, WOOD[2])
        grain(a, x0 + 1, 2 + t, t - 2, n - 4 - 2 * t, rnd, 'y')
        a.r(x0, 1 + t, 1, n - 2 - 2 * t, WOOD[4]).r(x0 + t - 1, 1 + t, 1, n - 2 - 2 * t, WOOD[0])
    a.r(1 + t, 1 + t, n - 2 - 2 * t, n - 2 - 2 * t, INK)
    # Iron plates
    m = 16
    for fx in (0, 1):
        for fy in (0, 1):
            plate = Art(m, m)
            plate.r(0, 0, m, t + 2, INK).r(0, 0, t + 2, m, INK)
            plate.r(1, 1, m - 2, t, IRON[2]).r(1, 1, t, m - 2, IRON[2])
            plate.r(1, 1, m - 2, 1, IRON[3]).r(1, 1, 1, m - 2, IRON[3])
            plate.r(t, t, 1, m - t - 1, IRON[1]).r(t, t, m - t - 1, 1, IRON[1])
            rivet(plate, 4, 4)
            rivet(plate, 11, 4)
            rivet(plate, 4, 11)
            im = plate.im
            if fx:
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
            if fy:
                im = im.transpose(Image.FLIP_TOP_BOTTOM)
            a.im.paste(im, (fx * (n - m), fy * (n - m)), im)
    # See-through middle: the boards behind come from planks.png
    a.r(18, 18, n - 36, n - 36, (0, 0, 0, 0))
    a.corners(2).save('window')


def planks():
    rnd = random.Random(9)
    a = Art(96, 48)
    for row in range(4):
        y = row * 12
        a.r(0, y, 96, 12, WOOD[1])
        for _ in range(12):
            n = rnd.randint(5, 18)
            a.r(rnd.randint(0, 96 - n), y + rnd.randint(2, 9), n, 1, rnd.choice(['#5E381D', '#5E381D', '#75482A']))
        a.r(0, y, 96, 1, '#7D4F2C').r(0, y + 11, 96, 1, WOOD[0])
        cut = 20 + (row * 41) % 70
        a.r(cut, y, 1, 11, WOOD[0]).dot(cut - 3, y + 5, INK).dot(cut + 3, y + 5, INK)
    a.save('planks')


def paper():
    """A sheet with worn edges. 40 square, corners 8."""
    rnd = random.Random(2)
    n = 40
    a = Art(n, n)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 2, PAPER[1]).r(2, 2, n - 4, n - 4, PAPER[2]).r(4, 4, n - 8, n - 8, PAPER[3])
    for i in range(3, n - 3):
        for side in range(4):
            if rnd.random() < 0.42:
                d = 4 + (rnd.random() < 0.3)
                x, y = [(i, d), (i, n - 1 - d), (d, i), (n - 1 - d, i)][side]
                a.dot(x, y, PAPER[2])
            if rnd.random() < 0.3:
                x, y = [(i, 2), (i, n - 3), (2, i), (n - 3, i)][side]
                a.dot(x, y, PAPER[1])
    a.r(8, 8, n - 16, n - 16, PAPER[3])
    a.corners(1).save('paper')


def plate():
    """Small wooden plate for HUD boxes. 32 square, corners 8."""
    rnd = random.Random(7)
    n = 32
    a = Art(n, n, None)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 2, WOOD[2])
    grain(a, 3, 3, n - 6, n - 6, rnd, amount=0.5)
    a.r(8, 8, n - 16, n - 16, WOOD[1])
    a.r(4, 4, n - 8, n - 8, WOOD[1]).r(4, 4, n - 8, 1, WOOD[0]).r(4, 4, 1, n - 8, WOOD[0])
    a.r(1, 1, n - 2, 1, WOOD[4]).r(1, 1, 1, n - 2, WOOD[4]).r(1, n - 2, n - 2, 1, WOOD[0]).r(n - 2, 1, 1, n - 2, WOOD[0])
    for x in (2, n - 4):
        for y in (2, n - 4):
            rivet(a, x, y)
    a.corners(2)
    for x, y in ((1, 1), (n - 2, 1), (1, n - 2), (n - 2, n - 2)):
        a.dot(x, y, INK)
    a.save('plate')


def box(name, rim, face, light, dark, n=24, lip=1):
    """Slots, buttons and tabs: a raised face inside a rim. Corners 6."""
    a = Art(n, n)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 2, rim)
    a.r(3, 3, n - 6, n - 6, face)
    a.r(1, 1, n - 2, 1, light).r(1, 1, 1, n - 2, light)
    a.r(1, n - 1 - lip, n - 2, lip, dark).r(n - 2, 1, 1, n - 2, dark)
    a.r(3, 3, n - 6, 1, dark).r(3, 3, 1, n - 6, dark)
    a.corners(2)
    for x, y in ((1, 1), (n - 2, 1), (1, n - 2), (n - 2, n - 2)):
        a.dot(x, y, INK)
    a.save(name)


def button(name, face, light, dark, deep):
    """24 square, corners 6, with a thick lower edge to press down."""
    n = 24
    a = Art(n, n)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 2, face)
    a.r(1, 1, n - 2, 1, light).r(1, 1, 1, n - 5, light)
    a.r(n - 2, 2, 1, n - 6, dark)
    a.r(1, n - 5, n - 2, 1, dark).r(1, n - 4, n - 2, 3, deep)
    a.dot(3, 3, light).dot(4, 3, light).dot(3, 4, light)
    a.corners(2)
    for x, y in ((1, 1), (n - 2, 1), (1, n - 2), (n - 2, n - 2)):
        a.dot(x, y, INK)
    a.save(name)


def tab(name, face, light, dark):
    n = 24
    a = Art(n, n)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 1, face)
    a.r(1, 1, n - 2, 1, light).r(1, 1, 1, n - 1, light).r(n - 2, 2, 1, n - 2, dark)
    for x, y in ((0, 0), (1, 0), (0, 1), (n - 1, 0), (n - 2, 0), (n - 1, 1)):
        a.im.putpixel((x, y), (0, 0, 0, 0))
    a.dot(1, 1, INK).dot(n - 2, 1, INK)
    a.save(name)


def trough():
    n = 16
    a = Art(n, n)
    a.r(0, 0, n, n, INK).r(1, 1, n - 2, n - 2, '#3E2413').r(1, 1, n - 2, 1, '#1B0E07').r(1, n - 2, n - 2, 1, WOOD[1])
    a.corners(1).save('trough')


OUT.mkdir(parents=True, exist_ok=True)
window()
planks()
paper()
plate()
box('slot', PAPER[0], PAPER[2], PAPER[1], '#8E6233')
box('slotNext', '#E89A3C', PAPER[4], '#FFD98A', '#A85A1B')
box('slotPassive', '#8E6E43', '#BFA471', '#B49765', '#6B4F2C')
box('slotEmpty', '#5A3A20', '#3A2314', '#7A5130', '#24130A')
box('field', PAPER[0], PAPER[4], PAPER[1], '#8E6233')
button('btn', PAPER[2], PAPER[4], PAPER[1], '#A87842')
button('btnMain', '#EDA044', '#FFD487', '#CF7E2C', '#9A4F1A')
button('btnDanger', '#C24A34', '#EA8468', '#983322', '#6A1E14')
button('btnDark', WOOD[2], WOOD[4], WOOD[1], WOOD[0])
tab('tab', WOOD[1], WOOD[3], WOOD[0])
tab('tabOn', PAPER[3], PAPER[4], PAPER[1])
trough()
print(sorted(p.name for p in OUT.glob('*.png')))
