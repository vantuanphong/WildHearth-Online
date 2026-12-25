"""Marks which part of the hero each pixel belongs to, so the game can recolour the drawings.

Reads src/assets/sprites/hero*.png, writes src/assets/masks/hero*.png with the part in the red channel:
40 cloak, 80 tunic, 120 skin, 160 hair, 0 leave alone. Run again after redrawing a pose.
  python tools/hero_masks.py [--sheet out.png]
"""
import colorsys
import glob
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLOAK, TUNIC, SKIN, HAIR = 40, 80, 120, 160
# Boxes read off the drawings: where the hair is, and where red-brown is boots or belt and never the cloak
HAIR_BOX = {
    'hero': (16, 7, 42, 32), 'heroWalk': (24, 8, 56, 32), 'heroAttack': (34, 0, 72, 25), 'heroFall': (44, 0, 78, 26),
    'heroFly': (22, 0, 78, 25), 'heroLand': (47, 0, 80, 24), 'heroTuck': (40, 0, 72, 25), 'heroUp': (46, 0, 80, 25),
    'heroSit': (38, 0, 68, 24), 'heroStomp': (35, 0, 76, 33), 'heroRide': (20, 3, 46, 27),
}
HOODED = ('hero', 'heroWalk', 'heroSit', 'heroRide')
LEGS = {
    'hero': [(9, 62, 36, 84), (0, 76, 44, 84)], 'heroWalk': [(14, 60, 62, 84)], 'heroAttack': [(12, 60, 86, 88)], 'heroFall': [(22, 62, 70, 85)],
    'heroFly': [(34, 55, 70, 62), (20, 66, 80, 100)], 'heroLand': [(30, 52, 84, 76)], 'heroTuck': [(26, 40, 76, 67)], 'heroUp': [(14, 52, 82, 81)],
    'heroSit': [(34, 57, 82, 78)], 'heroStomp': [(24, 77, 82, 110)], 'heroRide': [(17, 61, 52, 89)],
}


def inside(x, y, box, slack=0):
    return box[0] - slack <= x < box[2] + slack and box[1] - slack <= y < box[3] + slack


def part(px, x, y, name):
    r, g, b, a = px
    if a < 100:
        return 0
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    h *= 360
    if 185 <= h <= 226 and s > 0.3 and v > 0.3:
        return TUNIC
    if 8 <= h <= 36 and v > 0.7 and s < 0.62 or (h < 12 or h > 350) and v > 0.85 and s < 0.6:
        return SKIN
    # The lining of the cloak is nearly black, but plum; outlines are blue
    red = (h >= 318 or h < 8.5) and s > 0.5 and v > 0.2 or h >= 318 and s > 0.4 and v > 0.13
    if name == 'heroFly' and red and inside(x, y, (37, 25, 60, 31)):
        return HAIR
    # Shaded fingers of the raised fists
    if name == 'heroStomp' and y < 28 and not inside(x, y, HAIR_BOX[name]):
        return SKIN if red else 0
    if name == 'heroFly' and x < 42 and y < 74 and h >= 318 and red:
        return CLOAK
    if any(inside(x, y, box) for box in LEGS[name]):
        return CLOAK if 318 <= h < 346 and name not in ('heroTuck', 'heroFly', 'heroLand', 'heroSit', 'heroStomp', 'heroRide') else 0
    if name in HOODED:
        if red or h < 14 and v > 0.2 and not inside(x, y, HAIR_BOX[name]) and y < 32:
            return CLOAK
    elif red and not inside(x, y, HAIR_BOX[name]):
        return CLOAK
    if (h < 45 or h > 318) and v > 0.2 and s > 0.3 and inside(x, y, HAIR_BOX[name], 0 if name in HOODED else 6) and y < 34:
        return HAIR
    return 0


def main():
    out = os.path.join(HERE, 'src/assets/masks')
    os.makedirs(out, exist_ok=True)
    masks = []
    for path in sorted(glob.glob(os.path.join(HERE, 'src/assets/sprites/hero*.png'))):
        name = os.path.basename(path)[:-4]
        im = Image.open(path).convert('RGBA')
        w, h = im.size
        src = im.load()
        grid = [[part(src[x, y], x, y, name) for x in range(w)] for y in range(h)]
        # A lone pixel follows its neighbours when they agree
        for _ in range(2):
            new = [row[:] for row in grid]
            for y in range(h):
                for x in range(w):
                    if src[x, y][3] < 100 or not grid[y][x]:
                        continue
                    near = [grid[j][i] for j in range(max(0, y - 1), min(h, y + 2)) for i in range(max(0, x - 1), min(w, x + 2)) if (i, j) != (x, y)]
                    if near.count(grid[y][x]) <= 1:
                        best = max(set(near), key=near.count)
                        if near.count(best) >= 4:
                            new[y][x] = best
            grid = new
        mask = Image.new('RGB', (w, h))
        for y in range(h):
            for x in range(w):
                mask.putpixel((x, y), (grid[y][x], 0, 0))
        mask.save(os.path.join(out, name + '.png'), optimize=True)
        masks.append((im, grid))
    if '--sheet' in sys.argv:
        colors = {0: None, CLOAK: (255, 0, 0), TUNIC: (0, 120, 255), SKIN: (255, 220, 0), HAIR: (0, 220, 60)}
        sheet = Image.new('RGB', (1640, 1450), (70, 70, 70))
        for i, (im, grid) in enumerate(masks):
            k = 4
            big = im.resize((im.width * k, im.height * k), 0)
            mark = Image.new('RGB', im.size, (70, 70, 70))
            for y in range(im.height):
                for x in range(im.width):
                    if im.getpixel((x, y))[3] > 99:
                        mark.putpixel((x, y), colors[grid[y][x]] or tuple(c // 2 for c in im.getpixel((x, y))[:3]))
            half = 0.5
            mark = mark.resize((int(im.width * k * half * 1.0), int(im.height * k * half)), 0)
            big = big.resize(mark.size, 0)
            sheet.paste(big, (i % 4 * 410, i // 4 * 480 + 10), big)
            sheet.paste(mark.resize((mark.width, mark.height), 0), (i % 4 * 410 + 205, i // 4 * 480 + 10))
        sheet.save(sys.argv[sys.argv.index('--sheet') + 1])


if __name__ == "__main__":
    main()
