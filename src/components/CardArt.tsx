import type { WeaponId } from '../game/weapons';
import { BossMaterialId, CardActionId, CookingRecipeId, CropId, FishId, JuiceId, WoodId, YardId, ShellId, WaterSkill, WeaponType, WeatherType, OreId } from '../game/types';

export type PixelItemKind =
  | 'gold'
  | 'dust'
  | 'rope_hemp'
  | 'saddle'
  | 'potion'
  | 'red_berry'
  | 'blue_berry'
  | 'apple'
  | 'orange'
  | 'moon_berry'
  | 'gold_shroom'
  | 'ember_flower'
  | 'moss_fruit'
  | FishId
  | `rod_${1 | 2 | 3}`
  | `bait_${'worm' | 'shiny'}`
  | 'card_pack'
  | 'pickaxe'
  | OreId
  | BossMaterialId
  | 'wool'
  | JuiceId
  | 'axe'
  | ShellId
  | 'honey'
  | `yard_${YardId}`
  | `${'wood' | 'cone'}_${WoodId}`
  | 'rope_leather'
  | 'rope_silver'
  | CookingRecipeId
  | `seed_${CropId}`
  | `weather_${WeatherType}`;

const skillUrls = import.meta.glob<string>('../assets/skills/*.png', { eager: true, query: '?url', import: 'default' });
const itemUrls = import.meta.glob<string>('../assets/items/*.png', { eager: true, query: '?url', import: 'default' });

const O = '#2B180A';

function Px({ x, y, w = 1, h = 1, fill }: { x: number; y: number; w?: number; h?: number; fill: string }) {
  return <rect x={x} y={y} width={w} height={h} fill={fill} />;
}

/** The picture on a skill card; it fills whatever slot it is put in. */
export function CardSkillGlyph({ actionId, className = '' }: { actionId: CardActionId; className?: string }) {
  return <img src={skillUrls[`../assets/skills/${actionId}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
}

export function WaterGlyph({ skill, className = '' }: { skill: WaterSkill; className?: string }) {
  return <img src={skillUrls[`../assets/skills/water_${skill}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
}

export function WeaponGlyph({ weapon, className = '' }: { weapon: WeaponId | `relic_${WeaponType}`; className?: string }) {
  return <img src={itemUrls[`../assets/items/${weapon}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
}

export function PixelItemIcon({
  kind,
  className = 'h-6 w-6',
}: {
  kind: PixelItemKind;
  className?: string;
}) {
  switch (kind) {
    case 'gold':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={5} y={1} w={6} h={2} fill={O} />
          <Px x={3} y={3} w={2} h={2} fill={O} />
          <Px x={11} y={3} w={2} h={2} fill={O} />
          <Px x={2} y={5} w={2} h={6} fill={O} />
          <Px x={12} y={5} w={2} h={6} fill={O} />
          <Px x={3} y={11} w={2} h={2} fill={O} />
          <Px x={11} y={11} w={2} h={2} fill={O} />
          <Px x={5} y={13} w={6} h={2} fill={O} />
          <Px x={4} y={3} w={8} h={10} fill="#E6A127" />
          <Px x={3} y={5} w={10} h={6} fill="#E6A127" />
          <Px x={5} y={4} w={6} h={8} fill="#FFD452" />
          <Px x={5} y={4} w={2} h={4} fill="#FFF5C4" />
          <Px x={7} y={5} w={2} h={6} fill="#C47D12" />
        </svg>
      );
    case 'dust':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={14} fill={O} />
          <Px x={4} y={4} w={8} h={8} fill={O} />
          <Px x={2} y={7} w={12} h={2} fill={O} />
          <Px x={7} y={2} w={2} h={12} fill="#C78CFF" />
          <Px x={3} y={7} w={10} h={2} fill="#C78CFF" />
          <Px x={5} y={5} w={6} h={6} fill="#E3C2FF" />
          <Px x={6} y={6} w={4} h={4} fill="#FFFFFF" />
          <Px x={11} y={2} w={2} h={2} fill="#FFE082" />
          <Px x={2} y={11} w={2} h={2} fill="#FF9EC6" />
        </svg>
      );
    default:
      return <img src={itemUrls[`../assets/items/${kind}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
  }
}
