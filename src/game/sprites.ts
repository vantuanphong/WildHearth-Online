import { CropId, MonsterSpecies, WeaponType } from './types';

// Crisp procedural 2D Pixel Art renderer drawn onto integer pixel grids.
// Every sprite is rendered once to an offscreen canvas and blitted with imageSmoothingEnabled = false.

function paintGrid(
  rows: string[],
  palette: Record<string, string>,
  scale = 2
): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y += 1) {
    const row = rows[y];
    for (let x = 0; x < w; x += 1) {
      const ch = row[x];
      const color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return canvas;
}

const OUT = '#261D19';

const SPRITE_GRIDS: Record<MonsterSpecies, { rows: string[]; palette: Record<string, string> }> = {
  slime: {
    rows: [
      '......OO..OO....',
      '.....OGGOOGGO...',
      '......OOLLOO....',
      '.......OGGO.....',
      '.....OOOOOOOO...',
      '...OOGGHHHHGGOO.',
      '..OGGHHGGGGGGGGO',
      '.OGGHHGGGGGGGGGO',
      '.OGGGGGGGGGGGGGO',
      '.OGGGOOGGGGOOGGO',
      '.OGPGGWGGGGWGPGO',
      '..OGGGGGGGGGGGGO',
      '..OGGDGGGGGGDGGO',
      '...OODDDDDDDDOO.',
      '.....OOOOOOOO...',
      '................',
    ],
    palette: {
      O: OUT,
      G: '#5AC88E',
      H: '#9BF0BA',
      D: '#3A9A6B',
      L: '#7EDB67',
      P: '#F79FA9',
      W: '#FFFFFF',
    },
  },
  mushroom: {
    rows: [
      '.....OOOOOO.....',
      '...OORRRRRROO...',
      '..ORRWWRRRRWWRO.',
      '.ORRRWWRRRRWWRO.',
      '.ORRRRRRRRRRRRO.',
      'OORRRRRWWRRRRROO',
      'ORRRRRRRRRRRRRRO',
      '.OOOOOOOOOOOOOO.',
      '...OCCCCCCCCO...',
      '...OCCOCCOCCO...',
      '...OCPCWWCPCO...',
      '...OCCCCCCCCO...',
      '..OBOOBBBBOOBO..',
      '..OO.OOBBOO.OO..',
      '.....O....O.....',
      '................',
    ],
    palette: {
      O: OUT,
      R: '#D94F42',
      W: '#FFF5E1',
      C: '#F6DFC5',
      P: '#F4979C',
      B: '#9A6F4C',
    },
  },
  fox: {
    rows: [
      '..OO......OO....',
      '.OFFO....OFFO...',
      '.OFWO.OO.OWFO...',
      '.OFFOOFFOOFFO...',
      '.OFFFFFFFFFFO...',
      '.OFOFFFFFFOFO...',
      '.OFWFFKKFFWFO.OO',
      '..OOFFCCFFOO.OYO',
      '...OFFFFFFO.OFYO',
      '..OFFFFFFFFOOFYO',
      '..OFCFFFFCCFFFO.',
      '...OFFFFFFFFFFO.',
      '...OFDO..ODFFO..',
      '...OOO....OOO...',
      '................',
      '................',
    ],
    palette: {
      O: OUT,
      F: '#EE7F2D',
      D: '#B8501B',
      C: '#FFE8CE',
      W: '#FFFFFF',
      K: '#261D19',
      Y: '#FFD166',
    },
  },
  sheep: {
    rows: [
      '..OO........OO..',
      '.OGYO.OOOO.OYGO.',
      '..OOBBBBBBBBOO..',
      '.OBBLBBBBLLBBBO.',
      'OBBBLBBBBBBLBBBO',
      'OBBBBOCCCCOBBBBO',
      'OBBBOCPCOCPCBBBO',
      'OBBBOCCCCCCOBBBO',
      'OBBBBOCCCCOBBBBO',
      '.OBBBBBBBBBBBBO.',
      '.OBBBDDBBBDDBBO.',
      '..OOOBBBBBBOOO..',
      '...OHO....OHO...',
      '...OOO....OOO...',
      '................',
      '................',
    ],
    palette: {
      O: OUT,
      B: '#A6CEF7',
      L: '#DCEEFF',
      D: '#77A8DC',
      C: '#FBE4D2',
      P: '#F6A6B2',
      Y: '#F5C453',
      G: '#D19A2E',
      H: '#5C544D',
    },
  },
  golem: {
    rows: [
      '....OOOOOOOO....',
      '..OOGLMMLMGLOO..',
      '.OGGSSSSSSSSGGO.',
      '.OSSSSSSSSSSSSO.',
      '.OSYSSSSSSSYSSO.',
      'OOSSSWSSSSWSSSOO',
      'OGSPSSSSSSSSPSGO',
      'ODSSSMMMMMMSSSD.',
      'OODSSSSSSSSSSDOO',
      'ODDSSSDDDDSSDSSO',
      '.OODSSSOOSSSDOO.',
      '...OSSO..OSSO...',
      '...ODDO..ODDO...',
      '...OOOO..OOOO...',
      '................',
      '................',
    ],
    palette: {
      O: OUT,
      S: '#9FA599',
      D: '#71786C',
      G: '#5E9E55',
      L: '#9AE17B',
      M: '#F29CC3',
      Y: '#FFE680',
      W: '#FFFFFF',
      P: '#E98FA0',
    },
  },
};

const BANDANA_GRIDS: Record<MonsterSpecies, string[] | null> = {
  slime: null,
  mushroom: null,
  fox: null,
  sheep: null,
  golem: null,
};
void BANDANA_GRIDS;

const cache = new Map<string, HTMLCanvasElement>();

export function getMonsterSprite(species: MonsterSpecies, tamed = false, scale = 2): HTMLCanvasElement {
  const key = `mon_${species}_${tamed ? 't' : 'w'}_${scale}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const def = SPRITE_GRIDS[species];
  const base = paintGrid(def.rows, def.palette, scale);
  if (tamed) {
    const ctx = base.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    // Cute red bandana / golden bell badge on tamed pets
    if (species === 'slime') {
      ctx.fillStyle = '#D94343';
      ctx.fillRect(3 * scale, 11 * scale, 10 * scale, 1.5 * scale);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(7 * scale, 11 * scale, 2 * scale, 2 * scale);
    } else if (species === 'fox') {
      ctx.fillStyle = '#D94343';
      ctx.fillRect(4 * scale, 9 * scale, 7 * scale, 1 * scale);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(7 * scale, 10 * scale, 2 * scale, 2 * scale);
    } else {
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(7 * scale, 10 * scale, 2 * scale, 2 * scale);
      ctx.fillStyle = '#D94343';
      ctx.fillRect(6 * scale, 9.5 * scale, 4 * scale, 1 * scale);
    }
  }
  cache.set(key, base);
  return base;
}

export function getNpcSprite(tunicColor: string, hairColor: string, scale = 2): HTMLCanvasElement {
  const key = `npc_${tunicColor}_${hairColor}_${scale}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const rows = [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OHHHHHHHHO...',
    '...OHSSSSSSHO...',
    '...OSKSSSSKSO...',
    '...OSPSSSSPSO...',
    '....OSSSSSSO....',
    '...OOTTTTTTOO...',
    '..OOTTTTTTTTOO..',
    '..OSTTBTTBBTSO..',
    '..OOTTTTTTTTOO..',
    '...OODDDDDDOO...',
    '...OODDO.ODDO...',
    '...OOOBO.OBOO...',
    '....OOO...OOO...',
    '................',
  ];
  const sprite = paintGrid(
    rows,
    {
      O: OUT,
      H: hairColor,
      S: '#FAD9BC',
      K: '#261D19',
      P: '#EE9E9E',
      T: tunicColor,
      B: '#7A5438',
      D: '#4C4A52',
    },
    scale
  );
  cache.set(key, sprite);
  return sprite;
}

export function getHeroSprite(scale = 2): HTMLCanvasElement {
  const key = `hero_${scale}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const rows = [
    '.....OOOOOO.....',
    '...OOHHHHHHOO...',
    '..OHHHHHHHHHHO..',
    '..OHHHSSSSHHHO..',
    '...OSKSSSSKSO...',
    '...OSPSSSSPSO...',
    '....OSSSSSSO....',
    '..OOCCCCCCCCOO..',
    '.OCCOTTTTTTOCCO.',
    '.OSTTTBYYBTTTSO.',
    '..OOTTTTTTTTOO..',
    '...OODDDDDDOO...',
    '...OODDO.ODDO...',
    '...OOOBO.OBOO...',
    '....OOO...OOO...',
    '................',
  ];
  const sprite = paintGrid(
    rows,
    {
      O: OUT,
      H: '#6F4329',
      S: '#FCE0C6',
      K: '#221B17',
      P: '#F29DA0',
      C: '#8E443D', // cozy adventurer cape
      T: '#3A6EA5', // crisp sky-blue tunic
      B: '#5B3A29',
      Y: '#F2C14E',
      D: '#3C4858',
    },
    scale
  );
  cache.set(key, sprite);
  return sprite;
}

export function drawWeaponOnHero(
  ctx: CanvasRenderingContext2D,
  weapon: WeaponType,
  angle: number,
  swingOffset = 0
) {
  ctx.save();
  ctx.rotate(angle + swingOffset);
  if (weapon === 'sword') {
    // Pommel & leather grip
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(6, -3, 10, 6);
    ctx.fillStyle = '#E5B44C';
    ctx.fillRect(6, -2, 3, 4);
    ctx.fillStyle = '#6E4326';
    ctx.fillRect(9, -2, 6, 4);
    // Ornate brass crossguard
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(13, -8, 6, 16);
    ctx.fillStyle = '#D99E38';
    ctx.fillRect(14, -7, 4, 14);
    ctx.fillStyle = '#FFE48E';
    ctx.fillRect(14, -6, 2, 12);
    // Broad tapered steel blade with fuller highlight
    ctx.fillStyle = '#2A170C';
    ctx.beginPath();
    ctx.moveTo(18, -5);
    ctx.lineTo(34, -4);
    ctx.lineTo(40, 0);
    ctx.lineTo(34, 4);
    ctx.lineTo(18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#AEBFC9';
    ctx.beginPath();
    ctx.moveTo(18, -3);
    ctx.lineTo(33, -2.5);
    ctx.lineTo(38, 0);
    ctx.lineTo(33, 2.5);
    ctx.lineTo(18, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#EBF3F7';
    ctx.fillRect(19, -2, 15, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(20, -2, 11, 1);
  } else if (weapon === 'bow') {
    // Curved recurve timber limbs
    ctx.strokeStyle = '#2A170C';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(4, 0, 14, -1.05, 1.05);
    ctx.stroke();
    ctx.strokeStyle = '#9C6234';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(4, 0, 14, -1.0, 1.0);
    ctx.stroke();
    // Golden horn tips
    ctx.fillStyle = '#FFE082';
    ctx.fillRect(10, -13, 3, 3);
    ctx.fillRect(10, 10, 3, 3);
    // Taut bowstring
    ctx.strokeStyle = '#F2F5E8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(11, -12);
    ctx.lineTo(11, 12);
    ctx.stroke();
    // Leaf crest wrap
    ctx.fillStyle = '#5EB562';
    ctx.fillRect(16, -4, 4, 8);
    ctx.fillStyle = '#A8E89E';
    ctx.fillRect(17, -3, 2, 4);
  } else {
    // Twisted oak staff with emerald vine & glowing azure mana crystal
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(8, -3, 24, 6);
    ctx.fillStyle = '#7A4C28';
    ctx.fillRect(9, -2, 22, 4);
    ctx.fillStyle = '#A97343';
    ctx.fillRect(10, -2, 20, 1.5);
    // Soft mana glow
    ctx.fillStyle = 'rgba(101, 175, 255, 0.36)';
    ctx.beginPath();
    ctx.arc(33, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    // Cradling golden prongs + sprouting leaves
    ctx.fillStyle = '#5EB562';
    ctx.fillRect(25, -6, 5, 4);
    ctx.fillRect(26, 2, 4, 4);
    ctx.fillStyle = '#E5B44C';
    ctx.fillRect(29, -5, 3, 10);
    // Faceted mana gem
    ctx.fillStyle = '#2A170C';
    ctx.beginPath();
    ctx.moveTo(33, -6);
    ctx.lineTo(39, 0);
    ctx.lineTo(33, 6);
    ctx.lineTo(28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4C9EFF';
    ctx.beginPath();
    ctx.moveTo(33, -4);
    ctx.lineTo(37, 0);
    ctx.lineTo(33, 4);
    ctx.lineTo(30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E6F4FF';
    ctx.fillRect(32, -2, 2, 2);
  }
  ctx.restore();
}

export function drawCropPixel(
  ctx: CanvasRenderingContext2D,
  cropId: CropId,
  cx: number,
  cy: number,
  progress: number,
  pulse: number
) {
  // Grounded contact shadow beneath every plant
  ctx.fillStyle = 'rgba(28, 16, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, progress < 0.35 ? 6 : 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (progress < 0.35) {
    // Cute twin-leaf sprout
    ctx.fillStyle = '#2A1A12';
    ctx.fillRect(cx - 2, cy + 2, 4, 8);
    ctx.fillStyle = '#4B9647';
    ctx.fillRect(cx - 1, cy + 3, 2, 6);
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy + 1, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 4, cy + 1, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#82DC78';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy + 1, 3.5, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 4, cy + 1, 3.5, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (progress < 1) {
    // Lush growing leafy rosette bush
    const sway = Math.sin(pulse * 2.5 + cx * 0.1) * 1.1;
    const drawLeaf = (ox: number, oy: number, rx: number, ry: number, rot: number, col: string) => {
      ctx.save();
      ctx.translate(cx + ox + sway * 0.4, cy + oy);
      ctx.rotate(rot);
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 1.4, ry + 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawLeaf(-7, 4, 6, 4.5, -0.45, '#3A8245');
    drawLeaf(7, 4, 6, 4.5, 0.45, '#3A8245');
    drawLeaf(-4, -2, 6, 5, -0.25, '#59B45A');
    drawLeaf(4, -2, 6, 5, 0.25, '#4EA452');
    drawLeaf(0, -6, 5, 5.5, 0, '#8AD979');
    return;
  }

  // Radiant mature crop with soft glowing aura!
  const sway = Math.sin(pulse * 2.8 + cx * 0.08) * 1.2;
  const glowColor =
    cropId === 'moon_berry'
      ? 'rgba(91, 175, 255, 0.34)'
      : cropId === 'gold_shroom'
      ? 'rgba(255, 214, 102, 0.38)'
      : cropId === 'ember_flower'
      ? 'rgba(255, 118, 72, 0.34)'
      : 'rgba(126, 232, 148, 0.34)';
  const glowR = 17 + Math.sin(pulse * 4.5 + cx) * 3;
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.arc(cx, cy - 3, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx + sway * 0.3, cy);

  if (cropId === 'moon_berry') {
    // Rich dark-green berry bush brimming with glossy azure Moon Berries
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(-7, 1, 8, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 1, 8, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -5, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2D6B3C';
    ctx.beginPath();
    ctx.ellipse(-7, 2, 6.5, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 2, 6.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#479C55';
    ctx.beginPath();
    ctx.ellipse(0, -4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const berries = [[-6, 1], [5, 0], [0, -7], [-3, -3], [6, -6], [1, 3]];
    for (const [bx, by] of berries) {
      ctx.fillStyle = '#1E2A4A';
      ctx.beginPath();
      ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5BAEFF';
      ctx.beginPath();
      ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0F4FF';
      ctx.fillRect(bx - 1.5, by - 2, 2, 2);
    }
  } else if (cropId === 'gold_shroom') {
    // Pair of glowing golden forest mushrooms matching concept art
    const drawShroom = (ox: number, oy: number, sc: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#2A1A12';
      ctx.fillRect(-5, -2, 10, 12);
      ctx.fillStyle = '#F2DCB8';
      ctx.fillRect(-3.5, -1, 7, 10);
      ctx.fillStyle = '#D6B88D';
      ctx.fillRect(0.5, -1, 3, 10);
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 8.5, 0, Math.PI, Math.PI * 2);
      ctx.ellipse(0, -2, 12, 4, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#E8A825';
      ctx.beginPath();
      ctx.ellipse(0, -3, 10.5, 7, 0, Math.PI, Math.PI * 2);
      ctx.ellipse(0, -2, 10.5, 3, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#FFD95C';
      ctx.beginPath();
      ctx.ellipse(-2, -6, 6.5, 4, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF9D6';
      ctx.beginPath();
      ctx.arc(-4.5, -6, 2, 0, Math.PI * 2);
      ctx.arc(3.5, -5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawShroom(7, 4, 0.72);
    drawShroom(-2, 0, 1.0);
  } else if (cropId === 'ember_flower') {
    // Layered glowing amber-crimson blossom with lush green leaves
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(-7, 6, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(7, 6, 7, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B9E4F';
    ctx.beginPath();
    ctx.ellipse(-7, 6, 5.5, 2.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(7, 6, 5.5, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B7D3E';
    ctx.fillRect(-1.5, -3, 3, 12);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + pulse * 0.25;
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6.5, -6 + Math.sin(a) * 5.2, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + pulse * 0.25;
      ctx.fillStyle = i % 2 === 0 ? '#FF6B42' : '#FF964A';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6.5, -6 + Math.sin(a) * 5.2, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(0, -6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFBE0';
    ctx.fillRect(-1.5, -7.5, 2, 2);
  } else {
    // Glowing emerald Moss Fruit cluster
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(-7, 4, 7, 5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(7, 4, 7, 5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B8A49';
    ctx.beginPath();
    ctx.ellipse(-7, 4, 5.5, 3.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(7, 4, 5.5, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(9, -4);
    ctx.lineTo(5, 7);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#55C97B';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(7, -4);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#C9FFE0';
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(2, -4);
    ctx.lineTo(-2, 1);
    ctx.lineTo(-5, -4);
    ctx.closePath();
    ctx.fill();
  }

  // Tiny twinkling harvest-ready sparkle dot
  if (Math.sin(pulse * 5 + cx) > 0.25) {
    ctx.fillStyle = '#FFFCE0';
    ctx.fillRect(6, -15, 2, 6);
    ctx.fillRect(4, -13, 6, 2);
  }
  ctx.restore();
}

export function drawTreePixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'cherry' | 'pine' | 'oak'
) {
  // Ground shadow
  ctx.fillStyle = 'rgba(26, 36, 22, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 7, y - 18, 14, 24);
  ctx.fillStyle = '#6E4730';
  ctx.fillRect(x - 5, y - 16, 10, 20);
  ctx.fillStyle = '#8C5E40';
  ctx.fillRect(x - 5, y - 16, 3, 20);

  if (kind === 'cherry') {
    ctx.fillStyle = '#261D19';
    ctx.fillRect(x - 26, y - 48, 52, 34);
    ctx.fillRect(x - 18, y - 58, 36, 14);
    ctx.fillStyle = '#F28CB1';
    ctx.fillRect(x - 24, y - 46, 48, 30);
    ctx.fillRect(x - 16, y - 56, 32, 14);
    ctx.fillStyle = '#FFC2D9';
    ctx.fillRect(x - 20, y - 44, 22, 14);
    ctx.fillRect(x - 12, y - 54, 18, 12);
    ctx.fillStyle = '#FFE3EE';
    ctx.fillRect(x - 10, y - 50, 10, 6);
    ctx.fillStyle = '#D1658F';
    ctx.fillRect(x - 24, y - 24, 48, 8);
  } else if (kind === 'pine') {
    const drawTier = (w: number, topY: number, h: number, main: string, hi: string) => {
      ctx.fillStyle = '#261D19';
      ctx.fillRect(x - w - 2, topY + h - 8, (w + 2) * 2, 10);
      ctx.beginPath();
      ctx.moveTo(x, topY - 4);
      ctx.lineTo(x + w + 2, topY + h);
      ctx.lineTo(x - w - 2, topY + h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x + w, topY + h - 2);
      ctx.lineTo(x - w, topY + h - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.moveTo(x, topY + 2);
      ctx.lineTo(x - 2, topY + h - 4);
      ctx.lineTo(x - w + 4, topY + h - 4);
      ctx.closePath();
      ctx.fill();
    };
    drawTier(24, y - 38, 26, '#2D6B48', '#429060');
    drawTier(19, y - 52, 24, '#367E53', '#52AA72');
    drawTier(13, y - 66, 20, '#449563', '#68C485');
  } else {
    ctx.fillStyle = '#261D19';
    ctx.fillRect(x - 24, y - 48, 48, 34);
    ctx.fillRect(x - 16, y - 56, 32, 12);
    ctx.fillStyle = '#3F8448';
    ctx.fillRect(x - 22, y - 46, 44, 30);
    ctx.fillRect(x - 14, y - 54, 28, 12);
    ctx.fillStyle = '#6CC16A';
    ctx.fillRect(x - 18, y - 44, 20, 14);
    ctx.fillRect(x - 10, y - 52, 16, 10);
    ctx.fillStyle = '#2B5E33';
    ctx.fillRect(x - 22, y - 24, 44, 8);
  }
}

export function drawCottagePixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  level: number,
  eveningGlow: number
) {
  const width = 128 + (level - 1) * 14;
  const height = 74 + (level - 1) * 6;
  const left = Math.round(x - width / 2);
  const top = Math.round(y - height);

  // Shadow
  ctx.fillStyle = 'rgba(20, 26, 20, 0.28)';
  ctx.fillRect(left + 6, y - 4, width, 16);

  // Stone foundation
  ctx.fillStyle = '#261D19';
  ctx.fillRect(left - 2, top - 2, width + 4, height + 4);
  ctx.fillStyle = level >= 3 ? '#EFE4CE' : '#D9B996';
  ctx.fillRect(left, top + 18, width, height - 18);

  // Timber framing
  ctx.fillStyle = '#6E4730';
  ctx.fillRect(left, top + 18, 6, height - 18);
  ctx.fillRect(left + width - 6, top + 18, 6, height - 18);
  ctx.fillRect(left, y - 10, width, 10);

  // Roof color upgrades with cottage level!
  const roofMain = level === 1 ? '#B57D43' : level === 2 ? '#B85A3A' : level === 3 ? '#3E7A5D' : '#2E6278';
  const roofLight = level === 1 ? '#D39B5A' : level === 2 ? '#D97452' : level === 3 ? '#5DA07D' : '#4B8AA3';
  ctx.fillStyle = '#261D19';
  ctx.fillRect(left - 12, top - 26, width + 24, 52);
  ctx.fillStyle = roofMain;
  ctx.fillRect(left - 10, top - 24, width + 20, 48);
  for (let row = 0; row < 4; row += 1) {
    ctx.fillStyle = row % 2 === 0 ? roofLight : roofMain;
    ctx.fillRect(left - 10, top - 24 + row * 12, width + 20, 6);
  }

  // Chimney
  ctx.fillStyle = '#261D19';
  ctx.fillRect(left + width - 34, top - 44, 20, 26);
  ctx.fillStyle = '#8B8780';
  ctx.fillRect(left + width - 32, top - 42, 16, 22);

  // Door
  const doorX = Math.round(x - 12);
  ctx.fillStyle = '#261D19';
  ctx.fillRect(doorX - 2, y - 34, 28, 34);
  ctx.fillStyle = '#7A492D';
  ctx.fillRect(doorX, y - 32, 24, 32);
  ctx.fillStyle = '#F2C14E';
  ctx.fillRect(doorX + 18, y - 16, 4, 4);

  // Warm glowing windows
  const winGlow = 0.72 + eveningGlow * 0.28;
  const drawWin = (wx: number, wy: number) => {
    ctx.fillStyle = '#261D19';
    ctx.fillRect(wx - 2, wy - 2, 22, 22);
    ctx.fillStyle = `rgba(255, 224, 130, ${winGlow})`;
    ctx.fillRect(wx, wy, 18, 18);
    ctx.fillStyle = '#6E4730';
    ctx.fillRect(wx + 8, wy, 2, 18);
    ctx.fillRect(wx, wy + 8, 18, 2);
  };
  drawWin(left + 16, y - 36);
  drawWin(left + width - 34, y - 36);

  // Cute flower boxes at level 2+
  if (level >= 2) {
    ctx.fillStyle = '#5B3A29';
    ctx.fillRect(left + 14, y - 16, 22, 6);
    ctx.fillRect(left + width - 36, y - 16, 22, 6);
    ctx.fillStyle = '#F28CB1';
    ctx.fillRect(left + 16, y - 20, 5, 4);
    ctx.fillRect(left + 26, y - 20, 5, 4);
    ctx.fillStyle = '#72C2A8';
    ctx.fillRect(left + width - 34, y - 20, 5, 4);
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(left + width - 24, y - 20, 5, 4);
  }
}

let lanternHaloCanvas: HTMLCanvasElement | null = null;
export function getLanternHalo(): HTMLCanvasElement {
  if (lanternHaloCanvas) return lanternHaloCanvas;
  const size = 104;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const hctx = c.getContext('2d')!;
  const grad = hctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 220, 130, 0.44)');
  grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
  hctx.fillStyle = grad;
  hctx.fillRect(0, 0, size, size);
  lanternHaloCanvas = c;
  return c;
}

export function drawLanternPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  eveningGlow: number,
  pulse: number
) {
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 3, y - 28, 6, 30);
  ctx.fillStyle = '#6E4730';
  ctx.fillRect(x - 2, y - 27, 4, 28);
  ctx.fillRect(x - 2, y - 27, 10, 3);
  ctx.fillStyle = '#FFE082';
  ctx.fillRect(x + 4, y - 24, 6, 8);

  if (eveningGlow > 0.08) {
    const r = 46 + Math.sin(pulse * 3 + x) * 4;
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = eveningGlow;
    ctx.drawImage(getLanternHalo(), Math.round(x + 7 - r), Math.round(y - 20 - r), r * 2, r * 2);
    ctx.globalAlpha = prevAlpha;
  }
}

export function drawFountainPixel(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  // Base shadow
  ctx.fillStyle = 'rgba(24, 30, 28, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 42, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone rim
  ctx.fillStyle = '#261D19';
  ctx.beginPath();
  ctx.ellipse(x, y, 40, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A9B0AA';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 37, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  // Water pool
  ctx.fillStyle = '#53A8D8';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 29, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ripples
  const rOff = (time * 16) % 14;
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 8 + rOff, 4 + rOff * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Center spout
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 6, y - 26, 12, 24);
  ctx.fillStyle = '#C7CEC8';
  ctx.fillRect(x - 4, y - 24, 8, 22);
  ctx.fillStyle = '#E8EFEA';
  ctx.fillRect(x - 4, y - 24, 3, 22);
  const spray = Math.sin(time * 8) * 2;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 3, y - 31 + spray, 6, 6);
  ctx.fillStyle = '#A8E8FF';
  ctx.fillRect(x - 9, y - 22 - spray, 5, 4);
  ctx.fillRect(x + 4, y - 22 - spray, 5, 4);
  // Sparkle dots on water
  const spAlpha = 0.4 + Math.sin(time * 6) * 0.4;
  ctx.fillStyle = `rgba(255, 255, 255, ${spAlpha})`;
  ctx.fillRect(x - 18, y - 5, 3, 3);
  ctx.fillRect(x + 14, y - 1, 2, 2);
}

// Rich baked pixel tile patterns so the world feels lush and handcrafted at 60 FPS!
const tileCache = new Map<string, HTMLCanvasElement>();

export function getGrassTile(variant: 'meadow' | 'forest'): HTMLCanvasElement {
  const key = `tile_${variant}`;
  const existing = tileCache.get(key);
  if (existing) return existing;

  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = variant === 'meadow' ? '#70B05B' : '#4E8B49';
  ctx.fillRect(0, 0, size, size);

  // Subtle organic mossy dapple patches
  const patchColor = variant === 'meadow' ? '#65A452' : '#457D41';
  const hiColor = variant === 'meadow' ? '#82C26A' : '#5EA056';
  const bladeDark = variant === 'meadow' ? '#497F3C' : '#325E31';
  const bladeHi = variant === 'meadow' ? '#A4DC7D' : '#7BC26D';

  const patches = [
    [6, 10, 26, 16], [48, 22, 30, 18], [14, 58, 28, 20], [58, 66, 26, 16],
  ];
  for (const [px, py, pw, ph] of patches) {
    ctx.fillStyle = patchColor;
    ctx.fillRect(px, py, pw, ph);
  }
  const highlights = [
    [28, 6, 18, 12], [6, 38, 18, 12], [44, 48, 20, 10], [72, 10, 14, 10],
  ];
  for (const [hx, hy, hw, hh] of highlights) {
    ctx.fillStyle = hiColor;
    ctx.fillRect(hx, hy, hw, hh);
  }

  // Pixel grass tufts
  const tufts = [
    [12, 20], [42, 14], [76, 28], [26, 48], [62, 52], [18, 82], [52, 78], [84, 70],
  ];
  for (const [tx, ty] of tufts) {
    ctx.fillStyle = bladeDark;
    ctx.fillRect(tx, ty, 2, 4);
    ctx.fillRect(tx + 4, ty + 1, 2, 3);
    ctx.fillStyle = bladeHi;
    ctx.fillRect(tx + 2, ty - 2, 2, 5);
  }

  // Tiny wild clover or sunlit pebble
  ctx.fillStyle = variant === 'meadow' ? '#D6F5A2' : '#7FA37A';
  ctx.fillRect(36, 30, 3, 3);
  ctx.fillRect(72, 62, 2, 2);

  tileCache.set(key, c);
  return c;
}

export function getCobbleTile(): HTMLCanvasElement {
  const key = 'tile_cobble';
  const existing = tileCache.get(key);
  if (existing) return existing;

  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Warm mortar seam base
  ctx.fillStyle = '#9D8E78';
  ctx.fillRect(0, 0, size, size);

  const stones = [
    [2, 2, 28, 18, '#DDD0BA', '#EFE5D4'],
    [32, 2, 30, 18, '#CFC2AB', '#E3D7C3'],
    [14, 22, 30, 18, '#D7CBB5', '#EBE0CE'],
    [46, 22, 16, 18, '#C8BA9F', '#DDD1BC'],
    [0, 22, 12, 18, '#CFC1A8', '#E4D8C5'],
    [2, 42, 24, 20, '#CCC0AA', '#E2D6C1'],
    [28, 42, 34, 20, '#DCD0BC', '#EFE6D7'],
  ] as const;

  for (const [sx, sy, sw, sh, mid, hi] of stones) {
    ctx.fillStyle = '#877865';
    ctx.fillRect(sx, sy + sh - 3, sw, 3);
    ctx.fillStyle = mid;
    ctx.fillRect(sx, sy, sw, sh - 2);
    ctx.fillStyle = hi;
    ctx.fillRect(sx + 2, sy + 2, sw - 6, 4);
  }
  // Tiny moss crack
  ctx.fillStyle = '#6EA45B';
  ctx.fillRect(30, 19, 4, 3);
  ctx.fillRect(25, 41, 3, 2);

  tileCache.set(key, c);
  return c;
}

export function drawMarketStallPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stripeColor: string
) {
  // Shadow
  ctx.fillStyle = 'rgba(20, 24, 18, 0.25)';
  ctx.fillRect(x - 38, y + 2, 82, 12);

  // Wooden counter
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 40, y - 22, 80, 30);
  ctx.fillStyle = '#8C5836';
  ctx.fillRect(x - 38, y - 20, 76, 26);
  ctx.fillStyle = '#A86E47';
  ctx.fillRect(x - 38, y - 20, 76, 6);

  // Colorful fruit / potion crates on counter
  const crateColors = ['#E05A47', '#F6C85F', '#6EC47A', '#73B4F5'];
  for (let i = 0; i < 4; i += 1) {
    const cx = x - 31 + i * 17;
    ctx.fillStyle = '#52341F';
    ctx.fillRect(cx, y - 26, 13, 10);
    ctx.fillStyle = crateColors[i];
    ctx.fillRect(cx + 2, y - 24, 4, 4);
    ctx.fillRect(cx + 7, y - 25, 4, 5);
  }

  // Posts
  ctx.fillStyle = '#5B3A29';
  ctx.fillRect(x - 38, y - 54, 5, 34);
  ctx.fillRect(x + 33, y - 54, 5, 34);

  // Striped cloth awning!
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 44, y - 62, 88, 22);
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? stripeColor : '#FBF2DC';
    ctx.fillRect(x - 42 + i * 12, y - 60, 12, 18);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x - 42, y - 46, 84, 4);
}

export function drawGreenhousePixel(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(20, 28, 20, 0.25)';
  ctx.fillRect(x - 42, y - 2, 92, 14);

  // Base wood frame
  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 44, y - 58, 88, 62);
  // Glass panes tinted sky-mint with inner plants
  ctx.fillStyle = '#89C9B8';
  ctx.fillRect(x - 40, y - 54, 80, 54);
  ctx.fillStyle = '#B8E8D8';
  ctx.fillRect(x - 38, y - 52, 24, 46);
  // Inner glowing plants silhouette
  ctx.fillStyle = '#4B9B56';
  ctx.fillRect(x - 32, y - 22, 14, 16);
  ctx.fillRect(x + 12, y - 28, 18, 22);
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(x + 18, y - 32, 6, 6);
  ctx.fillStyle = '#5B9DF9';
  ctx.fillRect(x - 28, y - 26, 6, 6);
  // Timber ribs
  ctx.fillStyle = '#6E4730';
  ctx.fillRect(x - 44, y - 58, 88, 6);
  ctx.fillRect(x - 16, y - 54, 4, 54);
  ctx.fillRect(x + 12, y - 54, 4, 54);
  ctx.fillRect(x - 40, y - 30, 80, 4);
  // Diagonal glass shine
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x - 36, y - 50, 4, 16);
  ctx.fillRect(x - 30, y - 48, 3, 12);
}

export function drawBushPixel(ctx: CanvasRenderingContext2D, x: number, y: number, berries = false) {
  ctx.fillStyle = 'rgba(18, 26, 18, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#261D19';
  ctx.fillRect(x - 16, y - 12, 32, 18);
  ctx.fillRect(x - 12, y - 18, 24, 8);
  ctx.fillStyle = '#387D44';
  ctx.fillRect(x - 14, y - 10, 28, 14);
  ctx.fillRect(x - 10, y - 16, 20, 8);
  ctx.fillStyle = '#5EB562';
  ctx.fillRect(x - 12, y - 10, 14, 8);
  ctx.fillRect(x - 6, y - 14, 12, 6);
  if (berries) {
    ctx.fillStyle = '#FF75A0';
    ctx.fillRect(x - 8, y - 6, 4, 4);
    ctx.fillRect(x + 4, y - 8, 4, 4);
    ctx.fillRect(x + 2, y - 1, 3, 3);
  }
}

// Cozy village dressing props crafted to match the Eastward/Stardew Pixel 2D aesthetic
export function drawBenchPixel(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(24, 18, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 27, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iron legs
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 21, y + 3, 6, 8);
  ctx.fillRect(x + 15, y + 3, 6, 8);
  ctx.fillStyle = '#4A3A30';
  ctx.fillRect(x - 20, y + 4, 4, 6);
  ctx.fillRect(x + 16, y + 4, 4, 6);
  // Honey-oak backrest slats
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 26, y - 12, 52, 11);
  ctx.fillStyle = '#8F5A31';
  ctx.fillRect(x - 24, y - 10, 48, 3);
  ctx.fillStyle = '#B87C4B';
  ctx.fillRect(x - 24, y - 10, 48, 1.5);
  ctx.fillStyle = '#7D4D28';
  ctx.fillRect(x - 24, y - 5, 48, 3);
  // Seat plank
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 27, y - 2, 54, 8);
  ctx.fillStyle = '#A66C3E';
  ctx.fillRect(x - 25, y - 1, 50, 5);
  ctx.fillStyle = '#CE935E';
  ctx.fillRect(x - 25, y - 1, 50, 2);
  // Armrest caps & brass nails
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 27, y - 8, 5, 11);
  ctx.fillRect(x + 22, y - 8, 5, 11);
  ctx.fillStyle = '#C98E57';
  ctx.fillRect(x - 26, y - 7, 3, 9);
  ctx.fillRect(x + 23, y - 7, 3, 9);
}

export function drawCrateClusterPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  variant: 'apples' | 'greens' | 'barrel'
) {
  ctx.fillStyle = 'rgba(22, 16, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 'barrel') {
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8F5832';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B87C4B';
    ctx.fillRect(x - 4, y - 12, 4, 20);
    // Iron hoops
    ctx.fillStyle = '#3D3735';
    ctx.fillRect(x - 10, y - 8, 20, 2.5);
    ctx.fillRect(x - 10, y + 3, 20, 2.5);
    // Top rim
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A96F40';
    ctx.beginPath();
    ctx.ellipse(x, y - 11, 7.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Wooden produce crate filled with apples or leafy greens
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 13, y - 9, 26, 20);
  ctx.fillStyle = '#8E5A31';
  ctx.fillRect(x - 11, y - 7, 22, 16);
  ctx.fillStyle = '#B57B48';
  ctx.fillRect(x - 11, y - 7, 22, 3);
  ctx.fillStyle = '#5E381E';
  ctx.fillRect(x - 11, y + 1, 22, 2);
  ctx.fillRect(x - 9, y - 6, 18, 6);
  const colors = variant === 'apples' ? ['#D94A38', '#F26B4E', '#B83226'] : ['#58B056', '#83D975', '#3D8242'];
  const spots = [[-6, -6], [-1, -8], [4, -6], [-4, -3], [2, -3], [7, -4]];
  spots.forEach(([sx, sy], i) => {
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.arc(x + sx, y + sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x + sx, y + sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x + sx - 1.5, y + sy - 2, 1.5, 1.5);
  });
}

export function drawFlowerPotPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  petalColor = '#FF99BC'
) {
  ctx.fillStyle = 'rgba(22, 16, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y + 7, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Terracotta pot
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 7, y - 3, 14, 10);
  ctx.fillStyle = '#C46F48';
  ctx.fillRect(x - 5.5, y - 2, 11, 8);
  ctx.fillStyle = '#E08C60';
  ctx.fillRect(x - 6, y - 3, 12, 3);
  // Leafy tuft + blossoms
  ctx.fillStyle = '#2A1A12';
  ctx.beginPath();
  ctx.arc(x, y - 7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4E9E4C';
  ctx.beginPath();
  ctx.arc(x, y - 7, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = petalColor;
  ctx.fillRect(x - 4, y - 10, 3, 3);
  ctx.fillRect(x + 1, y - 9, 3, 3);
  ctx.fillRect(x - 1, y - 6, 3, 3);
  ctx.fillStyle = '#FFE480';
  ctx.fillRect(x, y - 8, 1.5, 1.5);
}

export function drawFenceSegmentH(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  step = 34
) {
  // Soft shadow strip beneath fence
  ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
  ctx.fillRect(x1, y + 4, x2 - x1, 6);
  // Double horizontal wooden rails
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x1, y - 12, x2 - x1, 6);
  ctx.fillRect(x1, y - 4, x2 - x1, 6);
  ctx.fillStyle = '#9C6639';
  ctx.fillRect(x1, y - 11, x2 - x1, 4);
  ctx.fillRect(x1, y - 3, x2 - x1, 4);
  ctx.fillStyle = '#C78E59';
  ctx.fillRect(x1, y - 11, x2 - x1, 1.5);
  // Vertical chunky rounded posts
  for (let px = x1; px <= x2 + 1; px += step) {
    const cx = Math.min(x2, px);
    ctx.fillStyle = '#2A1A12';
    ctx.fillRect(cx - 5, y - 18, 10, 26);
    ctx.fillStyle = '#8F5930';
    ctx.fillRect(cx - 3.5, y - 16, 7, 22);
    ctx.fillStyle = '#C9905B';
    ctx.fillRect(cx - 3.5, y - 16, 7, 3);
    ctx.fillRect(cx - 2.5, y - 13, 2, 18);
  }
}

export function drawFenceSegmentV(
  ctx: CanvasRenderingContext2D,
  x: number,
  y1: number,
  y2: number,
  step = 38
) {
  ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
  ctx.fillRect(x - 3, y1, 8, y2 - y1);
  // Vertical connecting rails
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(x - 3.5, y1, 7, y2 - y1);
  ctx.fillStyle = '#9C6639';
  ctx.fillRect(x - 2, y1, 4, y2 - y1);
  // Fence posts spaced neatly
  for (let py = y1; py <= y2 + 1; py += step) {
    const cy = Math.min(y2, py);
    ctx.fillStyle = '#2A1A12';
    ctx.fillRect(x - 5.5, cy - 12, 11, 22);
    ctx.fillStyle = '#8F5930';
    ctx.fillRect(x - 4, cy - 10, 8, 18);
    ctx.fillStyle = '#C9905B';
    ctx.fillRect(x - 4, cy - 10, 8, 3);
  }
}


