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

SPRITES = {'stand': 'hero', 'walk': 'heroWalk', **{p: 'hero' + p.capitalize() for p in ('attack', 'fall', 'fly', 'land', 'ride', 'sit', 'stomp', 'tuck', 'up')}}
PLACE = {'stand': (42, 30), 'walk': (33, 30), 'attack': (20, 26), 'fall': (16, 29), 'fly': (12, 14), 'land': (15, 38), 'ride': (38, 25), 'sit': (14, 36), 'stomp': (15, 12), 'tuck': (22, 47), 'up': (16, 33)}
# The traveller has his hood up here, so most of the hair is new
HOODED = {'stand', 'walk', 'ride', 'sit'}
INK = (12, 9, 30)
LIGHT = np.array([0.3, 0.59, 0.11])
# The row his chin ends on, and the row his boots begin on
CHIN = {'stand': 34, 'walk': 34, 'attack': 36, 'fall': 40, 'fly': 40, 'land': 35, 'ride': 35, 'sit': 35, 'stomp': 50, 'tuck': 34, 'up': 36}
BOOTS = {'stand': 70, 'walk': 62, 'attack': 70, 'fall': 68, 'fly': 78, 'land': 60, 'ride': 72, 'sit': 62, 'stomp': 88, 'tuck': 47, 'up': 58}
# No sleeve or scarf hangs lower than this
WAIST = {'stand': 54, 'walk': 54, 'attack': 54}
# Which part each colour of the clothes stands for, by hue, saturation and brightness
CLOTHES = {
    'farmer': {
        CLOAK: lambda h, s, v: (h > 335 or h < 9) and s > 0.55,  # neckerchief
        TUNIC: lambda h, s, v: 15 < h < 65 and s < (0.42 if h > 36 else 0.3) and v > 0.4,  # linen shirt
    },
}
COLOURS = 28
# Slips of the drawing, painted over with the cloth around them: pose, box
MEND = {'farmer': {'walk': [(43, 57, 53, 67)], 'attack': [(56, 61, 65, 72)], 'stomp': [(49, 68, 58, 77)], 'sit': [(48, 51, 57, 57)]}}
# The patch on his knee: its middle in every pose, and one drawing for all
PATCH = {'farmer': {'stand': (17, 63), 'walk': (26, 62), 'attack': (35, 65), 'fall': (39, 66), 'fly': (42, 77), 'land': (39, 62), 'ride': (39, 63),
                    'sit': (38, 65), 'stomp': (41, 83), 'tuck': (47, 49), 'up': (38, 57)}}
# Scraps of the old hood and cape: pose, box
ERASE = {'farmer': {'land': [(28, 8, 46, 25)], 'up': [(41, 14, 50, 26)]}}
STITCHED = ['.oooo.', 'oooood', 'oooood', 'oooood', 'oooood', '.dddd.']
# Shins drawn like tall boots: pose, last row
SHINS = {'farmer': {'sit': 65}}
LINEN = {'o': (222, 205, 168), 'd': (170, 148, 116)}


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
    for x0, y0, x1, y1 in ERASE.get(name, {}).get(pose, []) + MEND.get(name, {}).get(pose, []):
        marks[y0:y1, x0:x1] = 0
    marked = np.isin(marks, (SKIN, HAIR))
    # Paper left showing between his hair and his back
    bright = (new[..., :3].min(2) > 170) & (new[..., :3].max(2).astype(int) - new[..., :3].min(2) < 26) & ~marked
    if pose not in HOODED:
        for y, x in zip(*np.where(on[:CHIN[pose] - 6] & (old[:CHIN[pose] - 6, :, 3] < 99))):
            bright[y, x] |= hsv(new[y, x])[1] < 0.3 and new[y, x, :3] @ LIGHT > 110
    paper = bright & (old[..., 3] < 99)
    on &= ~paper
    for x0, y0, x1, y1 in ERASE.get(name, {}).get(pose, []):
        on[y0:y1, x0:x1] = False
    new[~on] = 0
    denim = np.zeros((h, w), bool)
    for y, x in zip(*np.where(on)):
        denim[y, x] = is_denim(new[y, x])
        if CHIN[pose] < y < SHINS.get(name, {}).get(pose, 0) and marks[y, x] != SKIN and hsv(new[y, x])[0] < 40 and 24 < new[y, x, :3] @ LIGHT < 110 and hsv(new[y, x])[1] > 0.3:
            new[y, x, :3] = np.array((62, 104, 160)) * min(1.25, 0.55 + new[y, x, :3] @ LIGHT / 110)
            denim[y, x] = True
    # The blue of the standing pose, shade for shade, in all the others
    if pose == 'stand':
        dress.blue = new[denim, :3][np.argsort(new[denim, :3] @ LIGHT)]
    elif denim.any():
        order = np.argsort(np.argsort(new[denim, :3] @ LIGHT, kind='stable'), kind='stable')
        new[denim, :3] = dress.blue[order * len(dress.blue) // len(order)]
    if pose in PATCH.get(name, {}):
        px, py = PATCH[name][pose]
        mid = np.median(new[denim, :3], 0)
        for y in range(py - 7, py + 8):
            for x in range(px - 7, px + 8):
                if 0 <= y < h and 0 <= x < w and on[y, x] and marks[y, x] != SKIN and (hsv(new[y, x])[0] < 70 or hsv(new[y, x])[0] > 320 or hsv(new[y, x])[1] < 0.3) and hsv(new[y, x])[2] > 0.5:
                    new[y, x, :3] = mid
    was = old[..., 3] > 99
    head = np.zeros((h, w), bool)
    head[:CHIN[pose]] = True
    face = ndimage.binary_fill_holes(np.isin(marks, (SKIN, HAIR)) & head)
    if pose not in HOODED:
        # Bare already: all of it down to the chin, outline and all
        face = was & head & ndimage.binary_dilation(face) & (marks != CLOAK)
    if pose not in HOODED:
        on |= face & was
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
        for y, x in zip(*np.where(on & ~kept)) if pose in HOODED else ():
            hue, s, v = hsv(new[y, x])
            hair[y, x] = y < CHIN[pose] - 5 and v > 0.13 and not (hue < 32 and v > 0.68 and s < 0.66)
        for y, x in zip(*np.where(hair)):
            rgb[y, x] = bare[min(np.searchsorted(bare @ LIGHT, lum[y, x]), len(bare) - 1)]
        if hair.any():
            rgb[hair] = np.array(Image.fromarray(rgb[None, hair].astype(np.uint8), 'RGB').quantize(9, dither=Image.Dither.NONE).convert('RGB'))[0]
        # Loose specks beside him
        near = ndimage.convolve(on.astype(int), np.ones((3, 3), int), mode='constant') - 1
        on &= kept | (near > 2)
        edge = on & ~ndimage.binary_erosion(np.pad(on, 1), border_value=0)[1:-1, 1:-1] & ~kept
        rgb[edge & (lum < 125)] = INK
        rgb[on & ~kept & (lum < 34)] = INK
        # Slivers of paper round his head become outline
        if pose not in HOODED:
            light = on & ~kept & (rgb.min(2) > 185)
            thin = light & ~ndimage.binary_opening(light, np.ones((2, 2)))
            thin[CHIN[pose]:] = False
            sleeve = on & ~kept & (rgb.min(2) > 95) & (rgb[..., 0] > rgb[..., 2])
            thin &= ndimage.convolve(sleeve.astype(int), np.ones((5, 5), int), mode='constant') < 9
            rgb[thin] = INK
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
                if (CHIN[pose] - 4 < y or pose not in HOODED) and y < WAIST.get(pose, h) and fits(hue, s, v):
                    mask[y, x] = part
            if hue < 36 and 0.25 < s < 0.66 and v > 0.55 and not mask[y, x] and y < (60 if pose in WAIST else h):
                mask[y, x] = SKIN
        near = load('masks', SPRITES[pose])[..., 0]
        mask[kept] = np.where(np.isin(near[kept], (SKIN, HAIR)), near[kept], 0)
        # The scarf is one piece; other red specks are knuckles
        bits, n = ndimage.label(ndimage.binary_dilation(mask == CLOAK, iterations=2))
        scarf = 1 + int(np.argmax([(bits == k)[mask == CLOAK].sum() for k in range(1, n + 1)]))
        mask[(mask == CLOAK) & (bits != scarf)] = SKIN
        if pose in PATCH.get(name, {}):
            px, py = PATCH[name][pose]
            for y, row in enumerate(STITCHED, py - 3):
                for x, c in enumerate(row, px - 3):
                    if c != '.' and on[y, x] and not kept[y, x] and lum[y, x] > 40:
                        rgb[y, x], mask[y, x] = LINEN[c], 0
        rgba = np.dstack([rgb, np.where(on, 255, 0)]).astype(np.uint8)
        rgba[~on] = 0
        Image.fromarray(rgba, 'RGBA').save(out / f'{SPRITES[pose]}.png', optimize=True)
        Image.merge('RGB', (Image.fromarray(mask), *[Image.new('L', (w, h))] * 2)).save(out / f'{SPRITES[pose]}.mask.png', optimize=True)
        was = old[..., 3] > 99
        feet = [int(np.where(a.any(1))[0][-1]) for a in (was, on)]
        print(f'{pose}: {w}x{h}, lowest row {feet[0]} -> {feet[1]}, {int(kept.sum())} pixels kept, overlap {(was & on).sum() / (was | on).sum():.2f}')


if __name__ == '__main__':
    main(sys.argv[1])
