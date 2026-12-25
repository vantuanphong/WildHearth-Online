import { NORTH_BUSHES, NORTH_TREES } from './north';
import { MonsterSpecies } from './types';

export interface TreeProp {
  x: number;
  y: number;
  kind: 'cherry' | 'pine' | 'oak' | 'autumn' | 'birch' | 'apple' | 'orange';
}

export const TREES: TreeProp[] = [
  // Town cherry blossoms & sunlit accents
  { x: 110, y: 120, kind: 'cherry' },
  { x: 256, y: 92, kind: 'cherry' },
  { x: 605, y: 145, kind: 'cherry' },
  { x: 96, y: 268, kind: 'cherry' },
  { x: 106, y: 446, kind: 'cherry' },
  // Farm borders
  { x: 95, y: 690, kind: 'oak' },
  { x: 108, y: 845, kind: 'cherry' },
  { x: 600, y: 482, kind: 'orange' },
  { x: 550, y: 880, kind: 'apple' },
  // Forest pines, oaks & warm autumn maples
  { x: 740, y: 115, kind: 'pine' },
  { x: 830, y: 106, kind: 'autumn' },
  { x: 920, y: 100, kind: 'pine' },
  { x: 1035, y: 118, kind: 'autumn' },
  { x: 1130, y: 112, kind: 'birch' },
  { x: 1250, y: 126, kind: 'autumn' },
  { x: 1360, y: 120, kind: 'pine' },
  { x: 1480, y: 260, kind: 'pine' },
  { x: 775, y: 420, kind: 'oak' },
  { x: 915, y: 245, kind: 'autumn' },
  { x: 1040, y: 350, kind: 'pine' },
  { x: 1175, y: 440, kind: 'autumn' },
  { x: 1290, y: 390, kind: 'pine' },
  { x: 1465, y: 555, kind: 'pine' },
  { x: 825, y: 740, kind: 'pine' },
  { x: 1075, y: 690, kind: 'apple' },
  { x: 1215, y: 695, kind: 'autumn' },
  { x: 1320, y: 755, kind: 'pine' },
  { x: 1465, y: 845, kind: 'pine' },
  { x: 735, y: 875, kind: 'autumn' },
  { x: 1170, y: 885, kind: 'pine' },
  // Lakeside quarter
  { x: 372, y: 1172, kind: 'cherry' },
  { x: 104, y: 1262, kind: 'apple' },
  { x: 602, y: 1290, kind: 'orange' },
  { x: 576, y: 1868, kind: 'cherry' },
  // Southern woods
  { x: 742, y: 1010, kind: 'orange' },
  { x: 1010, y: 960, kind: 'pine' },
  { x: 900, y: 1060, kind: 'autumn' },
  { x: 730, y: 1290, kind: 'pine' },
  { x: 850, y: 1250, kind: 'birch' },
  { x: 1050, y: 1210, kind: 'pine' },
  { x: 965, y: 1300, kind: 'autumn' },
  { x: 752, y: 1480, kind: 'autumn' },
  { x: 880, y: 1490, kind: 'pine' },
  { x: 1075, y: 1450, kind: 'birch' },
  { x: 760, y: 1650, kind: 'pine' },
  { x: 915, y: 1690, kind: 'apple' },
  { x: 1070, y: 1640, kind: 'pine' },
  { x: 740, y: 1838, kind: 'birch' },
  { x: 860, y: 1858, kind: 'pine' },
  { x: 990, y: 1846, kind: 'autumn' },
  { x: 1090, y: 1862, kind: 'pine' },
  ...NORTH_TREES,
  // More oaks, last so that nothing before them moves
  { x: 1004, y: 268, kind: 'oak' },
  { x: 1164, y: 620, kind: 'oak' },
  { x: 1324, y: 492, kind: 'oak' },
  { x: 1230, y: 270, kind: 'oak' },
  { x: 780, y: 1212, kind: 'oak' },
  { x: 860, y: 1404, kind: 'oak' },
  { x: 1010, y: -1100, kind: 'oak' },
  { x: 150, y: -600, kind: 'oak' },
];

export const LANTERNS = [
  { x: 292, y: 315 },
  { x: 452, y: 315 },
  { x: 292, y: 430 },
  { x: 452, y: 430 },
  { x: 552, y: 345 },
  { x: 695, y: 345 },
  { x: 218, y: 560 },
  { x: 490, y: 556 },
  { x: 120, y: 320 },
  { x: -120, y: 324 },
  { x: -278, y: 326 },
  // Lakeside quarter
  { x: 186, y: 1040 },
  { x: 562, y: 1050 },
  { x: 214, y: 1272 },
  { x: 530, y: 1272 },
  { x: 424, y: 880 },
  { x: 322, y: 1366 },
  { x: 424, y: 1430 },
  { x: 424, y: 1586 },
  { x: 636, y: 1098 },
  { x: 236, y: 1650 },
];

export const BEACH_BONFIRE = { x: -78, y: 454 };

export const PALM_TREES: Array<{ x: number; y: number; flip?: boolean; scale: number }> = [
  { x: -116, y: 182, flip: false, scale: 1.08 },
  { x: -42, y: 266, flip: true, scale: 0.94 },
  { x: -122, y: 538, flip: true, scale: 1.12 },
  { x: -48, y: 668, flip: false, scale: 0.98 },
  { x: -112, y: 842, flip: false, scale: 1.06 },
  { x: -58, y: 1018, flip: true, scale: 0.92 },
  { x: -118, y: 1236, flip: false, scale: 1.1 },
  { x: -36, y: 1392, flip: true, scale: 0.96 },
  { x: -104, y: 1566, flip: true, scale: 1.04 },
  { x: -48, y: 1760, flip: false, scale: 1.12 },
];

export const BUSHES: Array<[number, number, boolean]> = [
  [158, 286, true], [160, 464, false], [590, 260, true], [530, 512, true],
  [272, 536, true], [715, 290, true], [720, 425, true],
  [885, 310, false], [1160, 290, true], [1080, 415, false], [920, 620, true],
  [250, 936, true], [448, 940, true], [252, 1500, false], [446, 1496, true], [262, 1350, true], [474, 1350, false],
  [530, 1792, true], [286, 1812, false], [372, 1830, true], [452, 1822, false], [96, 1130, true], [90, 1540, true],
  [790, 1120, true], [960, 1090, false], [812, 1530, true], [980, 1560, false], [786, 1772, true],
  ...NORTH_BUSHES,
];

export const SPAWN_POINTS: Array<{
  x: number;
  y: number;
  species: MonsterSpecies[];
  zone: 'forest' | 'cavern' | 'frost_cavern' | 'mist';
  /** Lowest and highest level found here. */
  level: [number, number];
}> = [
  { x: 830, y: 250, species: ['slime', 'mushroom'], zone: 'forest', level: [1, 4] },
  { x: 960, y: 500, species: ['slime', 'fox'], zone: 'forest', level: [2, 5] },
  { x: 1120, y: 245, species: ['mushroom', 'sheep'], zone: 'forest', level: [2, 5] },
  { x: 1200, y: 545, species: ['fox', 'slime'], zone: 'forest', level: [3, 6] },
  { x: 1365, y: 280, species: ['fox', 'golem'], zone: 'forest', level: [4, 7] },
  { x: 1370, y: 645, species: ['sheep', 'mushroom'], zone: 'forest', level: [3, 6] },
  { x: 960, y: 790, species: ['slime', 'sheep'], zone: 'forest', level: [3, 6] },
  { x: 1235, y: 805, species: ['golem', 'fox'], zone: 'forest', level: [5, 8] },
  // Southern woods, past the lakeside gate
  { x: 850, y: 1140, species: ['slime', 'mushroom'], zone: 'forest', level: [3, 7] },
  { x: 985, y: 1390, species: ['fox', 'sheep'], zone: 'forest', level: [5, 9] },
  { x: 815, y: 1570, species: ['mushroom', 'slime'], zone: 'forest', level: [6, 10] },
  { x: 990, y: 1750, species: ['golem', 'fox'], zone: 'forest', level: [7, 11] },
  // The valley north of the village
  { x: 780, y: -420, species: ['slime', 'mushroom'], zone: 'forest', level: [2, 5] },
  { x: 260, y: -760, species: ['slime', 'sheep'], zone: 'forest', level: [2, 6] },
  { x: 900, y: -960, species: ['sheep', 'fox'], zone: 'forest', level: [3, 7] },
  { x: 560, y: -1860, species: ['mushroom', 'fox'], zone: 'forest', level: [4, 8] },
  { x: 1010, y: -2700, species: ['otter'], zone: 'forest', level: [5, 9] },
  { x: 1190, y: -3560, species: ['otter'], zone: 'forest', level: [7, 11] },
  { x: 1000, y: -4180, species: ['otter', 'slime'], zone: 'forest', level: [8, 13] },
  { x: 1160, y: -5400, species: ['otter'], zone: 'forest', level: [10, 15] },
  { x: 1060, y: -2160, species: ['fox', 'golem'], zone: 'forest', level: [5, 9] },
  { x: 610, y: -2890, species: ['slime', 'mushroom'], zone: 'forest', level: [5, 10] },
  { x: 1240, y: -3080, species: ['golem', 'sheep'], zone: 'forest', level: [6, 11] },
  { x: 780, y: -3640, species: ['fox', 'mushroom'], zone: 'forest', level: [7, 12] },
  { x: 1440, y: -3880, species: ['golem', 'fox'], zone: 'forest', level: [8, 13] },
  { x: 800, y: -4360, species: ['wisp', 'slime'], zone: 'forest', level: [9, 14] },
  // The Misty Wood
  { x: 1660, y: -3480, species: ['fox', 'mushroom'], zone: 'mist', level: [9, 14] },
  { x: 1860, y: -3650, species: ['wisp', 'bat'], zone: 'mist', level: [10, 15] },
  { x: 1660, y: -3930, species: ['mushroom', 'wisp'], zone: 'mist', level: [10, 15] },
  { x: 1930, y: -3900, species: ['fox', 'golem'], zone: 'mist', level: [11, 16] },
  { x: 1600, y: -3180, species: ['bat', 'fox'], zone: 'mist', level: [10, 15] },
  { x: 1880, y: -3240, species: ['golem', 'mushroom'], zone: 'mist', level: [11, 17] },
  { x: 1700, y: -2900, species: ['wisp', 'fox'], zone: 'mist', level: [11, 17] },
  { x: 1920, y: -2840, species: ['bat', 'wisp'], zone: 'mist', level: [12, 18] },
  // What lies to either side of the valley
  { x: -40, y: -640, species: ['slime', 'sheep'], zone: 'forest', level: [2, 6] },
  { x: 20, y: -1300, species: ['otter', 'slime'], zone: 'forest', level: [4, 8] },
  { x: 1340, y: -640, species: ['fox', 'sheep'], zone: 'forest', level: [4, 8] },
  { x: 1560, y: -1080, species: ['fox'], zone: 'forest', level: [5, 9] },
  { x: 1500, y: -1760, species: ['mushroom', 'golem'], zone: 'forest', level: [5, 10] },
  { x: 1740, y: -2120, species: ['fox', 'sheep'], zone: 'forest', level: [6, 11] },
  { x: 120, y: -1980, species: ['mushroom', 'slime'], zone: 'forest', level: [5, 9] },
  { x: 260, y: -2420, species: ['golem', 'fox'], zone: 'forest', level: [6, 11] },
  { x: 40, y: -3060, species: ['sheep', 'mushroom'], zone: 'forest', level: [7, 12] },
  { x: 300, y: -3860, species: ['wisp', 'golem'], zone: 'forest', level: [9, 14] },
  { x: 160, y: -5260, species: ['goat', 'otter'], zone: 'forest', level: [11, 16] },
  { x: 1620, y: -5600, species: ['goat', 'sheep'], zone: 'forest', level: [11, 16] },
  { x: 300, y: -6400, species: ['goat', 'golem'], zone: 'forest', level: [13, 18] },
  { x: 1560, y: -6620, species: ['bat', 'goat'], zone: 'forest', level: [13, 19] },
  { x: 440, y: -7560, species: ['golem', 'goat'], zone: 'forest', level: [15, 21] },
  { x: 1560, y: -7580, species: ['wisp', 'fox'], zone: 'frost_cavern', level: [16, 22] },
  { x: 1480, y: -8320, species: ['goat', 'bat'], zone: 'frost_cavern', level: [17, 24] },
  // Up the mountain
  { x: 760, y: -5290, species: ['sheep', 'goat'], zone: 'forest', level: [10, 15] },
  { x: 1180, y: -5740, species: ['goat', 'fox'], zone: 'forest', level: [11, 16] },
  { x: 900, y: -6280, species: ['golem', 'bat'], zone: 'forest', level: [12, 17] },
  { x: 1240, y: -6420, species: ['goat'], zone: 'forest', level: [12, 18] },
  { x: 780, y: -6640, species: ['bat', 'fox'], zone: 'forest', level: [13, 18] },
  { x: 1000, y: -7220, species: ['goat', 'golem'], zone: 'forest', level: [14, 20] },
  { x: 700, y: -7380, species: ['goat', 'sheep'], zone: 'forest', level: [14, 20] },
  { x: 1000, y: -7650, species: ['bat', 'golem'], zone: 'forest', level: [15, 21] },
  { x: 1140, y: -8190, species: ['goat', 'wisp'], zone: 'frost_cavern', level: [16, 23] },
  { x: 640, y: -8420, species: ['golem', 'wisp'], zone: 'frost_cavern', level: [17, 24] },
  { x: 1260, y: -8560, species: ['bat', 'wisp'], zone: 'frost_cavern', level: [17, 25] },
  // Ember Cavern
  { x: 1690, y: 250, species: ['bat', 'slime'], zone: 'cavern', level: [8, 14] },
  { x: 1715, y: 660, species: ['golem', 'mushroom'], zone: 'cavern', level: [9, 16] },
  { x: 1990, y: 235, species: ['bat', 'golem'], zone: 'cavern', level: [9, 16] },
  { x: 1660, y: 390, species: ['slime', 'mushroom'], zone: 'cavern', level: [8, 13] },
  { x: 2030, y: 700, species: ['golem', 'bat'], zone: 'cavern', level: [11, 18] },
  { x: 1830, y: 640, species: ['bat'], zone: 'cavern', level: [10, 17] },
  // Frost Cavern
  { x: 1525, y: 1005, species: ['sheep', 'slime'], zone: 'frost_cavern', level: [12, 20] },
  { x: 1645, y: 1135, species: ['wisp', 'sheep'], zone: 'frost_cavern', level: [12, 20] },
  { x: 2010, y: 985, species: ['fox', 'bat'], zone: 'frost_cavern', level: [13, 22] },
  { x: 1370, y: 1390, species: ['slime', 'bat'], zone: 'frost_cavern', level: [13, 22] },
  { x: 1820, y: 1420, species: ['golem', 'wisp'], zone: 'frost_cavern', level: [15, 25] },
  { x: 1520, y: 1690, species: ['golem', 'fox'], zone: 'frost_cavern', level: [16, 26] },
  { x: 1990, y: 1700, species: ['wisp', 'golem'], zone: 'frost_cavern', level: [17, 28] },
  { x: 1700, y: 1530, species: ['bat', 'fox'], zone: 'frost_cavern', level: [16, 26] },
];

export const CAVERN_CRYSTALS: Array<{ x: number; y: number; h: number; color: string; glow: string }> = [
  { x: 1625, y: 170, h: 64, color: '#FF5C77', glow: '#FF8A9E' },
  { x: 1795, y: 145, h: 72, color: '#FF8E42', glow: '#FFC185' },
  { x: 1965, y: 140, h: 68, color: '#E04868', glow: '#FF8FA8' },
  { x: 2090, y: 260, h: 78, color: '#FF6B4A', glow: '#FFB085' },
  { x: 2095, y: 675, h: 74, color: '#D94885', glow: '#FF94C2' },
  { x: 1630, y: 785, h: 66, color: '#FF7D4D', glow: '#FFC294' },
  { x: 1765, y: 800, h: 60, color: '#E04868', glow: '#FF8FA8' },
  { x: 1785, y: 390, h: 52, color: '#FF9E57', glow: '#FFD59E' },
  { x: 2015, y: 540, h: 56, color: '#FF5C77', glow: '#FF9EB0' },
];

export const FROST_CRYSTALS: Array<{ x: number; y: number; h: number; color: string; glow: string }> = [
  { x: 1185, y: 980, h: 62, color: '#5ED4FF', glow: '#B8F0FF' },
  { x: 1170, y: 1150, h: 70, color: '#45B8F5', glow: '#A8E8FF' },
  { x: 1490, y: 1175, h: 64, color: '#5CE1C9', glow: '#B8FFF0' },
  { x: 1720, y: 945, h: 56, color: '#6CD4FF', glow: '#C4F2FF' },
  { x: 2080, y: 970, h: 76, color: '#45B8F5', glow: '#A8E8FF' },
  { x: 2075, y: 1155, h: 72, color: '#5CE1C9', glow: '#B8FFF0' },
  { x: 1740, y: 1180, h: 66, color: '#6CD4FF', glow: '#C4F2FF' },
  { x: 1220, y: 1340, h: 60, color: '#5ED4FF', glow: '#B8F0FF' },
  { x: 1560, y: 1420, h: 74, color: '#45B8F5', glow: '#A8E8FF' },
  { x: 2090, y: 1450, h: 68, color: '#6CD4FF', glow: '#C4F2FF' },
  { x: 1240, y: 1620, h: 72, color: '#5CE1C9', glow: '#B8FFF0' },
  { x: 1735, y: 1600, h: 62, color: '#5ED4FF', glow: '#B8F0FF' },
  { x: 1390, y: 1810, h: 66, color: '#45B8F5', glow: '#A8E8FF' },
  { x: 1840, y: 1820, h: 76, color: '#5CE1C9', glow: '#B8FFF0' },
  { x: 2095, y: 1780, h: 60, color: '#6CD4FF', glow: '#C4F2FF' },
];
