"""Dresses the hero: a drawing of him in other clothes becomes a sprite and a mask that sit on the
very pixels of the traveller's, so he can change in the middle of a step.

    python tools/cut_outfit.py farmer        (needs Pillow, numpy, scipy)

Reads tools/art/outfits/<name>/<pose>.webp. Each was drawn over the pose itself, blown up eight times
on a 128 grid with its corner at PLACE. Writes src/assets/outfits/<name>/<sprite>.png and
src/assets/outfits/<name>/<sprite>.mask.png, both the size of the traveller's sprite.

Face, fists and boots are kept from the traveller; hair too, where his hood does not hide it.
"""
import colorsys
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from cut_poses import ROOT, cut
from hero_masks import CLOAK, HAIR, SKIN, TUNIC

SPRITES = {'stand': 'hero', 'walk': 'heroWalk', 'attack': 'heroAttack'}
PLACE = {'stand': (42, 30), 'walk': (33, 30), 'attack': (20, 26)}
INK = (12, 9, 30)
LIGHT = np.array([0.3, 0.59, 0.11])
# The row his chin ends on, and the row his boots begin on
CHIN = {'stand': 34, 'walk': 34, 'attack': 36}
BOOTS = {'stand': 70, 'walk': 62, 'attack': 70}
# No sleeve or scarf hangs lower than this
WAIST = 54
# Which part each colour of the clothes stands for, by hue, saturation and brightness
CLOTHES = {
    'farmer': {
        CLOAK: lambda h, s, v: (h > 335 or h < 9) and s > 0.55,  # neckerchief
        TUNIC: lambda h, s, v: 15 < h < 65 and s < (0.42 if h > 36 else 0.3) and v > 0.4,  # linen shirt
    },
}
COLOURS = 26
# Slips of the drawing, painted over with the cloth around them: pose, box
MEND = {'farmer': {'walk': [(43, 57, 53, 67)], 'attack': [(56, 61, 65, 72)]}}
# The patch on his knee, the same linen in every pose
PATCH = {'farmer': {'attack': (31, 61, 39, 71)}}
LINEN = (222, 205, 168)


def hsv(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(int(c) / 255 for c in rgb[:3]))
    return h * 360, s, v


def load(folder, name):
    return np.array(Image.open(ROOT.parent / 'src' / 'assets' / folder / f'{name}.png').convert('RGBA'))


def is_denim(rgb):
    h, s, v = hsv(rgb)
    return 190 < h < 235 and s > 0.3


def dress(name, pose):
    old = load('sprites', SPRITES[pose])
    marks = load('masks', SPRITES[pose])[..., 0]
    h, w = old.shape[:2]
    left, top = PLACE[pose]
    new = cut(ROOT / 'art' / 'outfits' / name / f'{pose}.webp', gaps=False)[top:top + h, left:left + w].copy()
    on = new[..., 3] > 0
    for x0, y0, x1, y1 in MEND.get(name, {}).get(pose, []):
        cloth = [new[y, x, :3] for y in range(y0, y1) for x in range(x0, x1) if on[y, x] and is_denim(new[y, x])]
        mid = sorted(cloth, key=lambda c: c @ LIGHT)[len(cloth) * 3 // 4]
        for y in range(y0, y1):
            for x in range(x0, x1):
                hue, s, v = hsv(new[y, x])
                if on[y, x] and not is_denim(new[y, x]) and v > 0.35:
                    new[y, x, :3] = mid
    if pose in PATCH.get(name, {}):
        x0, y0, x1, y1 = PATCH[name][pose]
        for y in range(y0, y1):
            for x in range(x0, x1):
                hue, s, v = hsv(new[y, x])
                if (hue < 60 or hue > 320) and v > 0.6:
                    new[y, x, :3] = LINEN
    was = old[..., 3] > 99
    head = np.zeros((h, w), bool)
    head[:CHIN[pose]] = True
    face = ndimage.binary_fill_holes(np.isin(marks, (SKIN, HAIR)) & head)
    if pose == 'attack':
        # Bare already: all of it down to the chin, outline and all
        face = was & head & ndimage.binary_dilation(face)
    kept = face & was & on
    hands = (marks == SKIN) & ~head & on
    kept |= hands
    rows = np.arange(h)[:, None] >= BOOTS[pose]
    for y, x in zip(*np.where(rows & on & was)):
        a, b = hsv(new[y, x]), hsv(old[y, x])
        if a[0] < 45 and a[1] > 0.45 and b[0] < 45 and b[1] > 0.4:
            kept[y, x] = True
    return old, new, on, kept


def main(name):
    out = ROOT.parent / 'src' / 'assets' / 'outfits' / name
    out.mkdir(parents=True, exist_ok=True)
    poses = {p: dress(name, p) for p in SPRITES}
    # One small set of colours for all poses, so nothing shimmers from step to step
    fresh = np.concatenate([new[on & ~kept][:, :3] for _, new, on, kept in poses.values()])
    strip = Image.fromarray(fresh[None].astype(np.uint8), 'RGB')
    palette = strip.quantize(COLOURS, Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE)
    bare = load('sprites', 'heroAttack')[..., :3][load('masks', 'heroAttack')[..., 0] == HAIR].astype(float)
    bare = np.array([c for c in bare if 13 < hsv(c)[0] < 34 or hsv(c)[2] < 0.35])
    bare = bare[np.argsort(bare @ LIGHT)]
    for pose, (old, new, on, kept) in poses.items():
        h, w = on.shape
        flat = np.array(Image.fromarray(new[..., :3], 'RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGB'))
        rgb = np.where(kept[..., None], old[..., :3], flat)
        lum = rgb @ LIGHT
        # Hair the hood used to hide takes the shades of the hair he already has
        hair = np.zeros((h, w), bool)
        for y, x in zip(*np.where(on & ~kept)) if pose != 'attack' else ():
            hue, s, v = hsv(new[y, x])
            hair[y, x] = y < CHIN[pose] - 5 and v > 0.13 and not (hue < 32 and v > 0.68 and s < 0.66)
        for y, x in zip(*np.where(hair)):
            rgb[y, x] = bare[min(np.searchsorted(bare @ LIGHT, lum[y, x]), len(bare) - 1)]
        if hair.any():
            rgb[hair] = np.array(Image.fromarray(rgb[None, hair].astype(np.uint8), 'RGB').quantize(9, dither=Image.Dither.NONE).convert('RGB'))[0]
        edge = on & ~ndimage.binary_erosion(np.pad(on, 1), border_value=0)[1:-1, 1:-1] & ~kept
        rgb[edge & (lum < 125)] = INK
        rgb[on & ~kept & (lum < 34)] = INK
        # The mask: what a dye may touch
        mask = np.zeros((h, w), np.uint8)
        for y, x in zip(*np.where(on)):
            hue, s, v = hsv(rgb[y, x])
            if hair[y, x] and v > 0.16:
                mask[y, x] = HAIR
                continue
            if v < 0.2:
                continue
            for part, fits in CLOTHES[name].items():
                if CHIN[pose] - 4 < y < WAIST and fits(hue, s, v):
                    mask[y, x] = part
            if hue < 36 and 0.25 < s < 0.66 and v > 0.55 and not mask[y, x] and y < 60:
                mask[y, x] = SKIN
        near = load('masks', SPRITES[pose])[..., 0]
        mask[kept] = np.where(np.isin(near[kept], (SKIN, HAIR)), near[kept], 0)
        # The scarf is one piece; other red specks are knuckles
        bits, n = ndimage.label(ndimage.binary_dilation(mask == CLOAK, iterations=2))
        scarf = 1 + int(np.argmax([(bits == k)[mask == CLOAK].sum() for k in range(1, n + 1)]))
        mask[(mask == CLOAK) & (bits != scarf)] = SKIN
        rgba = np.dstack([rgb, np.where(on, 255, 0)]).astype(np.uint8)
        rgba[~on] = 0
        Image.fromarray(rgba, 'RGBA').save(out / f'{SPRITES[pose]}.png', optimize=True)
        Image.merge('RGB', (Image.fromarray(mask), *[Image.new('L', (w, h))] * 2)).save(out / f'{SPRITES[pose]}.mask.png', optimize=True)
        was = old[..., 3] > 99
        feet = [int(np.where(a.any(1))[0][-1]) for a in (was, on)]
        print(f'{pose}: {w}x{h}, lowest row {feet[0]} -> {feet[1]}, {int(kept.sum())} pixels kept, overlap {(was & on).sum() / (was | on).sum():.2f}')


if __name__ == '__main__':
    main(sys.argv[1])
