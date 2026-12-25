"""Builds the hero's run: heroRun1..6, their masks, and where his hands are.

    python tools/cut_run.py [--sheet out.png]        (needs Pillow, numpy, scipy)

Reads tools/art/heroRun/body.webp, one drawing of him in full stride. Head, trunk, cape and fists come
from it, so that they stay the same in every picture. The legs and the arm that holds the weapon are drawn here,
joint by joint. All pictures share one scale; the middle is his hips and the lowest boot is on the bottom row.
"""
import sys

import numpy as np
from PIL import Image

from cut_poses import ROOT, cut
from hero_masks import CLOAK, HAIR, SKIN, TUNIC

INK = (12, 9, 30)
SHARP = 6  # limbs are drawn this much larger, then every pixel takes the colour it holds most of
SIZE = 160
AT = (16, 16)  # where the drawing's corner goes on the larger canvas
HIP = (65 + AT[0], 84 + AT[1])
SHOULDER = (59.5 + AT[0], 65 + AT[1])
THIGH, SHIN = 10.5, 9.5
UPPER, FORE = 9, 8
RAMPS = {
    CLOAK: [(38, (56, 14, 28)), (62, (110, 27, 35)), (76, (158, 48, 45)), (110, (190, 72, 56))],
    TUNIC: [(80, (52, 92, 138)), (108, (66, 112, 157)), (138, (104, 170, 213)), (165, (112, 180, 220))],
    HAIR: [(36, (84, 38, 32)), (58, (132, 60, 40)), (100, (196, 112, 68))],
}
# One step of each leg, three pictures apart. Angles from straight down, forwards; knees bend backwards.
#         thigh knee foot
LEG = [(44, 10, 14), (18, 48, 0), (-32, 8, -46), (-38, 58, -84), (4, 98, -80), (52, 80, -14)]
# The fist with the weapon, from the shoulder; the other arm slides the opposite way
FIST = [(-13, 6), (-11, 9), (-7, 11), (-3, 11), (-6, 11), (-11, 8)]
FAR = [(0, 0), (-2, 1), (-5, 1), (-8, 0), (-5, 1), (-2, 0)]
# Pushed off and in the air for a moment, twice per round
AIR = [0, 0, 2, 0, 0, 2]

TROUSERS = {'near': ((104, 72, 52), (76, 45, 38)), 'far': ((78, 50, 42), (56, 30, 32))}
BOOT = {'near': ((150, 82, 48), (109, 51, 39), (173, 98, 56)), 'far': ((109, 55, 40), (78, 34, 34), (128, 68, 46))}


def ramp(stops, light):
    ks = [k for k, _ in stops]
    return [int(round(np.interp(light, ks, [c[i] for _, c in stops]))) for i in range(3)]


def read_body():
    a = cut(ROOT / 'art' / 'heroRun' / 'body.webp', gaps=False)
    marks = np.zeros(a.shape[:2], np.uint8)
    solid = a[..., 3] > 0
    for y, x in zip(*np.nonzero(solid)):
        r, g, b = (int(v) for v in a[y, x, :3])
        light = r * 0.3 + g * 0.59 + b * 0.11
        edge = not solid[max(0, y - 1):y + 2, max(0, x - 1):x + 2].all()
        belt = 57 <= x <= 75 and 73 <= y <= 77
        if edge and light < 125 and max(r, g, b) - min(r, g, b) < 60 or edge and max(r, g, b) - min(r, g, b) < 25:
            a[y, x, :3] = INK
            continue
        which = 0
        in_hair = 31 < y < 47 and x > np.interp(y, [32, 34, 36, 38, 41, 44, 47], [77, 73, 71, 70, 69, 68, 67])
        if b > r + 30 and b > 95 and not belt:
            which = TUNIC
        elif x > 83 and y > 60:
            which = SKIN if r > 90 else 0
        elif r > 150 and g > 80 and b > 60 and not belt and (y > 43 or not in_hair):
            which = SKIN
        elif in_hair and r > 45 and x < 90 and (r > g * 1.25 and y < 43 or y >= 43 and (x < 71 or x > 82) and r < 150):
            which = HAIR
        elif r > 42 and r > g * 1.7 and r > b and not belt and y < 84 and not (in_hair and x < 83):
            which = CLOAK
        marks[y, x] = which
        if which in RAMPS:
            a[y, x, :3] = ramp(RAMPS[which], light)
    return a, marks


class Sheet:
    """A picture and its mask."""

    def __init__(self, size=SIZE):
        self.rgba = np.zeros((size, size, 4), np.uint8)
        self.mark = np.zeros((size, size), np.uint8)

    def put(self, rgba, mark, dx=0, dy=0):
        for y, x in zip(*np.nonzero(rgba[..., 3])):
            self.rgba[y + dy, x + dx] = rgba[y, x]
            self.mark[y + dy, x + dx] = mark[y, x]

    def put_shape(self, colour, mark):
        """A map of colours, None outside, with a line of ink all round."""
        on = np.array([[c is not None for c in row] for row in colour])
        fat = on.copy()
        fat[1:] |= on[:-1]
        fat[:-1] |= on[1:]
        fat[:, 1:] |= on[:, :-1]
        fat[:, :-1] |= on[:, 1:]
        for y, x in zip(*np.nonzero(fat)):
            self.rgba[y, x] = (*(colour[y][x] if on[y, x] else INK), 255)
            self.mark[y, x] = mark if on[y, x] else 0


def shape(parts):
    """Draws tapering limbs one over the other. Each: from, to, widths at both ends, light colour, dark colour, side of the light."""
    n = SIZE * SHARP
    yy, xx = np.mgrid[0:n, 0:n]
    yy, xx = (yy + 0.5) / SHARP, (xx + 0.5) / SHARP
    index = np.zeros((n, n), np.uint8)
    colours = [None]
    for (x0, y0), (x1, y1), w0, w1, light, dark, lit in parts:
        dx, dy = x1 - x0, y1 - y0
        length = max(1e-6, np.hypot(dx, dy))
        along = np.clip(((xx - x0) * dx + (yy - y0) * dy) / length ** 2, 0, 1)
        off = np.hypot(xx - x0 - along * dx, yy - y0 - along * dy)
        side = ((xx - x0) * dy - (yy - y0) * dx) / length
        width = w0 + (w1 - w0) * along
        inside = off <= width
        colours += [light, dark]
        index[inside] = len(colours) - 1
        index[inside & (side * lit > -width * 0.15)] = len(colours) - 2
    blocks = index.reshape(SIZE, SHARP, SIZE, SHARP).transpose(0, 2, 1, 3).reshape(SIZE, SIZE, -1)
    out = [[None] * SIZE for _ in range(SIZE)]
    for y, x in zip(*np.nonzero((blocks > 0).sum(2) * 2 >= SHARP ** 2)):
        count = np.bincount(blocks[y, x])
        count[0] = 0
        out[y][x] = colours[int(count.argmax())]
    return out


def step(x, y, length, degrees):
    a = np.radians(degrees)
    return x + np.sin(a) * length, y + np.cos(a) * length


def leg(pose, which):
    thigh, bend, foot = pose
    hip = (HIP[0] + (1 if which == 'near' else 0), HIP[1])
    knee = step(*hip, THIGH, thigh)
    ankle = step(*knee, SHIN, thigh - bend)
    top = step(*knee, 3.6, thigh - bend)
    cuff = step(*knee, 5, thigh - bend)
    f = np.radians(foot)
    ahead, down = np.array([np.cos(f), -np.sin(f)]), np.array([np.sin(f), np.cos(f)])
    heel = np.array(ankle) + down * 0.8 - ahead * 0.8
    toe = np.array(ankle) + down * 1.3 + ahead * 5.2
    cloth, (light, dark, rim) = TROUSERS[which], BOOT[which]
    return shape([
        (hip, knee, 4.7, 3.7, *cloth, 1),
        (knee, top, 3.7, 3.3, *cloth, 1),
        (top, ankle, 3.1, 2.9, light, dark, 1),
        (tuple(heel), tuple(toe), 2.8, 2.3, light, dark, 1),
        (top, cuff, 3.6, 3.6, rim, light, 1),
    ])


def arm(fist):
    """Shoulder to wrist, with the elbow behind."""
    sx, sy = SHOULDER
    dx, dy = fist
    reach = min(np.hypot(dx, dy), UPPER + FORE - 0.2)
    a = np.arctan2(dy, dx)
    k = np.arccos(np.clip((UPPER ** 2 + reach ** 2 - FORE ** 2) / (2 * UPPER * reach), -1, 1))
    elbow = (sx + np.cos(a + k) * UPPER, sy + np.sin(a + k) * UPPER)
    light, dark = (104, 170, 213), (66, 112, 157)
    return shape([((sx, sy), elbow, 4.2, 3.5, light, dark, -1), (elbow, (sx + dx, sy + dy), 3.5, 3.1, light, dark, -1)])


def build(body, marks):
    h, w = body.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    far = (xx >= 76) & (yy >= 63) & (yy <= 74)
    near = (xx >= 45) & (xx <= 62) & (yy >= 61) & (yy <= 76) & ~((xx >= 58) & (yy >= 67)) & ~((yy <= 62) & (xx >= 61))
    hem = np.interp(np.arange(w), [52, 54, 58, 60, 68, 71, 75, 77], [83, 83, 85, 86, 86, 84, 82, 82])
    legs = (yy > hem[None, :]) & (xx > 38)
    fist = (np.hypot(xx - 50.2, yy - 71) < 5.6) & near

    def layer(where):
        rgba = body.copy()
        rgba[~where] = 0
        return rgba, np.where(where, marks, 0).astype(np.uint8)

    trunk, trunk_mark = layer(~far & ~legs)
    # What was behind the arm: lining, and the side of his shirt
    for y, x in zip(*np.nonzero(near)):
        if x >= 58:
            colour, mark = (66, 112, 157), TUNIC
        elif x == 57 and y > 62:
            colour, mark = INK, 0
        elif body[y, x, 3]:
            colour, mark = (62, 17, 31), CLOAK
        else:
            continue
        trunk[y, x] = (*colour, 255)
        trunk_mark[y, x] = mark
    return trunk, trunk_mark, layer(far), layer(fist)


def wave(rgba, mark, i):
    """The cape ripples from the shoulders to its end."""
    out, out_mark = rgba.copy(), mark.copy()
    out[:, :52] = 0
    out_mark[:, :52] = 0
    for x in range(52):
        k = (52 - x) / 32
        dy = round(2.6 * k * np.sin(i / 6 * np.pi * 2 - (52 - x) * 0.07))
        out[:, x] = np.roll(rgba[:, x], dy, 0)
        out_mark[:, x] = np.roll(mark[:, x], dy, 0)
    return out, out_mark


def main():
    body, marks = read_body()
    trunk, trunk_mark, far, fist = build(body, marks)
    out, hands = [], []
    for i in range(6):
        s = Sheet()
        s.put(*far, AT[0] + FAR[i][0], AT[1] + FAR[i][1])
        torso, torso_mark = wave(trunk, trunk_mark, i)
        yy, xx = np.mgrid[0:torso.shape[0], 0:torso.shape[1]]
        # The cape hangs behind the legs, the shirt in front of them
        cape = (xx < 54) | (xx < 57) & (yy > 62) & (yy < 79)
        behind = torso.copy()
        behind[~cape] = 0
        s.put(behind, torso_mark, *AT)
        s.put_shape(leg(LEG[(i + 3) % 6], 'far'), 0)
        s.put_shape(leg(LEG[i], 'near'), 0)
        front = torso.copy()
        front[cape] = 0
        s.put(front, torso_mark, *AT)
        s.put_shape(arm(FIST[i]), TUNIC)
        hx, hy = round(SHOULDER[0] + FIST[i][0]), round(SHOULDER[1] + FIST[i][1])
        s.put(*fist, hx - 50, hy - 71)
        ys = np.nonzero(s.rgba[..., 3].any(1))[0]
        xs = np.nonzero(s.rgba[..., 3].any(0))[0]
        mid = HIP[0]
        reach = max(mid - xs[0], xs[-1] + 1 - mid)
        box = np.s_[ys[0]:ys[-1] + 1, mid - reach:mid + reach]
        rgba, mark = s.rgba[box], s.mark[box]
        if AIR[i]:
            rgba, mark = np.pad(rgba, ((0, AIR[i]), (0, 0), (0, 0))), np.pad(mark, ((0, AIR[i]), (0, 0)))
        out.append(Image.fromarray(rgba, 'RGBA'))
        assets = ROOT.parent / 'src' / 'assets'
        out[-1].save(assets / 'sprites' / f'heroRun{i + 1}.png', optimize=True)
        Image.merge('RGB', [Image.fromarray(mark), Image.new('L', out[-1].size), Image.new('L', out[-1].size)]).save(assets / 'masks' / f'heroRun{i + 1}.png', optimize=True)
        # From between the feet, as the game counts
        hands.append([int(hx - mid), int(hy - ys[0] - rgba.shape[0])])
    print('hands', hands, 'sizes', [p.size for p in out])
    if '--sheet' in sys.argv:
        k = 5
        sheet = Image.new('RGB', (3 * 100 * k, 2 * 96 * k), (120, 150, 100))
        for i, p in enumerate(out):
            big = p.resize((p.width * k, p.height * k), 0)
            sheet.paste(big, ((i % 3 * 100 + 50) * k - big.width // 2, (i // 3 * 96 + 94) * k - big.height), big)
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == '__main__':
    main()
