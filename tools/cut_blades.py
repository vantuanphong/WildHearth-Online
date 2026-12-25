"""Makes the weapon pictures held in the hand.

    python tools/cut_blades.py          (needs Pillow, numpy, scipy)

tools/art/items/greatsword.webp lies aslant; it is stood upright, grip down, as weaponGreatsword.png.
weaponBow.png gets the white between string and wood taken out.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

from cut_poses import ROOT, cut

SPRITES = ROOT.parent / 'src' / 'assets' / 'sprites'

src = Image.open(ROOT / 'art' / 'items' / 'greatsword.webp').convert('RGB').resize((768, 768), Image.LANCZOS)
up = src.rotate(45, Image.BICUBIC, expand=True, fillcolor=(255, 255, 255))
a = np.array(up).astype(int)
lab, _ = ndimage.label(a.min(2) < 225)
big = 1 + int(np.bincount(lab.ravel())[1:].argmax())
ys, xs = np.where(lab == big)
box = up.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
# The longest side fills the sheet, the way cut() wants it
sheet = Image.new('RGB', (box.height, box.height), 'white')
sheet.paste(box, ((box.height - box.width) // 2, 0))
tmp = ROOT / 'art' / '_blade.png'
sheet.resize((768, 768), Image.LANCZOS).save(tmp)
grid = 96
cells = cut(tmp, grid, gaps=False)
tmp.unlink()
on = np.where(cells[..., 3].any(0))[0]
Image.fromarray(cells[:, on[0]:on[-1] + 1], 'RGBA').save(SPRITES / 'weaponGreatsword.png', optimize=True)

path = SPRITES / 'weaponBow.png'
bow = np.array(Image.open(path).convert('RGBA'))
bow[bow[..., :3].min(2) > 225] = 0
Image.fromarray(bow, 'RGBA').save(path, optimize=True)
