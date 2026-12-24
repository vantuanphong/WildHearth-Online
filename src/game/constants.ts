import { MonsterSpecies } from './types';

export interface TreeProp {
  x: number;
  y: number;
  kind: 'cherry' | 'pine' | 'oak' | 'autumn';
}

export const TREES: TreeProp[] = [
  // Town cherry blossoms & sunlit accents
  { x: 110, y: 120, kind: 'cherry' },
  { x: 370, y: 115, kind: 'cherry' },
  { x: 605, y: 145, kind: 'cherry' },
  { x: 96, y: 268, kind: 'cherry' },
  { x: 106, y: 446, kind: 'cherry' },
  { x: 580, y: 465, kind: 'cherry' },
  // Farm borders
  { x: 95, y: 690, kind: 'oak' },
  { x: 108, y: 845, kind: 'cherry' },
  { x: 616, y: 520, kind: 'autumn' },
  { x: 550, y: 880, kind: 'cherry' },
  // Forest pines, oaks & warm autumn maples
  { x: 740, y: 115, kind: 'pine' },
  { x: 830, y: 106, kind: 'autumn' },
  { x: 920, y: 100, kind: 'pine' },
  { x: 1035, y: 118, kind: 'autumn' },
  { x: 1130, y: 112, kind: 'oak' },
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
  { x: 1075, y: 690, kind: 'oak' },
  { x: 1215, y: 695, kind: 'autumn' },
  { x: 1320, y: 755, kind: 'pine' },
  { x: 1465, y: 845, kind: 'pine' },
  { x: 735, y: 875, kind: 'autumn' },
  { x: 1170, y: 885, kind: 'pine' },
];

export const LANTERNS = [
  { x: 292, y: 315 },
  { x: 452, y: 315 },
  { x: 292, y: 430 },
  { x: 452, y: 430 },
  { x: 575, y: 345 },
  { x: 695, y: 345 },
  { x: 218, y: 560 },
  { x: 536, y: 556 },
  { x: 120, y: 320 },
  { x: -120, y: 324 },
  { x: -278, y: 326 },
];

export const BEACH_BONFIRE = { x: -78, y: 454 };

export const PALM_TREES: Array<{ x: number; y: number; flip?: boolean; scale: number }> = [
  { x: -116, y: 182, flip: false, scale: 1.08 },
  { x: -42, y: 266, flip: true, scale: 0.94 },
  { x: -122, y: 538, flip: true, scale: 1.12 },
  { x: -48, y: 668, flip: false, scale: 0.98 },
  { x: -112, y: 842, flip: false, scale: 1.06 },
  { x: -58, y: 1018, flip: true, scale: 0.92 },
];

export const BUSHES: Array<[number, number, boolean]> = [
  [148, 255, true], [148, 435, false], [590, 260, true], [592, 425, true],
  [252, 575, true], [516, 575, false], [715, 290, true], [720, 425, true],
  [885, 310, false], [1160, 290, true], [1100, 445, false], [920, 620, true],
];

export const SPAWN_POINTS: Array<{ x: number; y: number; species: MonsterSpecies[]; zone?: 'forest' | 'cavern' | 'frost_cavern' }> = [
  { x: 830, y: 250, species: ['slime', 'mushroom'], zone: 'forest' },
  { x: 960, y: 500, species: ['slime', 'fox'], zone: 'forest' },
  { x: 1120, y: 245, species: ['mushroom', 'sheep'], zone: 'forest' },
  { x: 1200, y: 545, species: ['fox', 'slime'], zone: 'forest' },
  { x: 1365, y: 280, species: ['fox', 'golem'], zone: 'forest' },
  { x: 1370, y: 645, species: ['sheep', 'mushroom'], zone: 'forest' },
  { x: 960, y: 790, species: ['slime', 'sheep'], zone: 'forest' },
  { x: 1235, y: 805, species: ['golem', 'fox'], zone: 'forest' },
  // Ember Cavern guardians (East Zone)
  { x: 1690, y: 250, species: ['fox', 'golem'], zone: 'cavern' },
  { x: 1715, y: 660, species: ['golem', 'mushroom'], zone: 'cavern' },
  { x: 1990, y: 235, species: ['fox', 'golem'], zone: 'cavern' },
  // Frost Cavern guardians (Southeast Underground Spring)
  { x: 1525, y: 1005, species: ['sheep', 'slime'], zone: 'frost_cavern' },
  { x: 1645, y: 1135, species: ['sheep', 'golem'], zone: 'frost_cavern' },
  { x: 2010, y: 985, species: ['fox', 'sheep'], zone: 'frost_cavern' },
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
];
