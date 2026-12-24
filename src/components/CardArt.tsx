import { BossMaterialId, CardActionId, CookingRecipeId, CropId, PassiveSkillId, WeaponType } from '../game/types';

export type PixelItemKind =
  | 'gold'
  | 'dust'
  | 'heart_orb'
  | 'potion'
  | 'red_berry'
  | 'blue_berry'
  | 'apple'
  | 'orange'
  | 'moon_berry'
  | 'gold_shroom'
  | 'ember_flower'
  | 'moss_fruit'
  | 'golden_carp'
  | 'koi_flower'
  | 'moon_fish'
  | 'forest_eel'
  | 'frost_koi'
  | 'coral_bream'
  | 'card_pack'
  | BossMaterialId
  | CookingRecipeId
  | `seed_${CropId}`;

const itemUrls = import.meta.glob<string>('../assets/items/*.png', { eager: true, query: '?url', import: 'default' });

const O = '#2B180A';

function Px({ x, y, w = 1, h = 1, fill }: { x: number; y: number; w?: number; h?: number; fill: string }) {
  return <rect x={x} y={y} width={w} height={h} fill={fill} />;
}

export function CardSkillGlyph({
  actionId,
  className = 'h-5 w-5',
  color,
}: {
  actionId: CardActionId;
  className?: string;
  color?: string;
}) {
  const c = color;
  switch (actionId) {
    case 'sweep': {
      const main = c ?? '#E9C46A';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={3} y={2} w={5} h={1} fill={O} />
          <Px x={8} y={3} w={4} h={1} fill={O} />
          <Px x={11} y={4} w={2} h={2} fill={O} />
          <Px x={12} y={6} w={1} h={4} fill={O} />
          <Px x={10} y={10} w={2} h={2} fill={O} />
          <Px x={4} y={3} w={4} h={1} fill="#FFF8DC" />
          <Px x={8} y={4} w={3} h={1} fill="#FFF8DC" />
          <Px x={7} y={5} w={4} h={1} fill={main} />
          <Px x={9} y={6} w={3} h={2} fill={main} />
          <Px x={9} y={8} w={2} h={2} fill={main} />
          <Px x={7} y={10} w={3} h={1} fill={main} />
          {/* Diagonal blade handle */}
          <Px x={2} y={11} w={2} h={3} fill={O} />
          <Px x={4} y={9} w={3} h={3} fill="#C98F36" />
          <Px x={3} y={12} w={1} h={1} fill="#8C5627" />
          <Px x={5} y={8} w={3} h={1} fill="#E6EEF5" />
          <Px x={7} y={6} w={2} h={2} fill="#FFFFFF" />
        </svg>
      );
    }
    case 'thrust': {
      const main = c ?? '#F4A261';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={2} y={12} w={3} h={2} fill={O} />
          <Px x={4} y={10} w={3} h={2} fill="#9C602A" />
          <Px x={5} y={8} w={4} h={3} fill={main} />
          <Px x={7} y={6} w={4} h={3} fill="#E8EEF4" />
          <Px x={9} y={4} w={4} h={3} fill="#FFFFFF" />
          <Px x={11} y={2} w={3} h={3} fill={O} />
          <Px x={12} y={3} w={1} h={1} fill="#FFF7D6" />
          <Px x={3} y={5} w={4} h={1} fill={main} />
          <Px x={2} y={8} w={3} h={1} fill="#FFF3C4" />
          <Px x={8} y={11} w={4} h={1} fill={main} />
        </svg>
      );
    }
    case 'launch': {
      const main = c ?? '#E76F51';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={6} y={1} w={4} h={2} fill={O} />
          <Px x={7} y={2} w={2} h={2} fill="#FFF3C4" />
          <Px x={4} y={4} w={8} h={2} fill={O} />
          <Px x={5} y={4} w={6} h={2} fill={main} />
          <Px x={6} y={6} w={4} h={5} fill={main} />
          <Px x={7} y={4} w={2} h={6} fill="#FFE082" />
          <Px x={2} y={11} w={12} h={3} fill={O} />
          <Px x={3} y={12} w={4} h={1} fill="#B8874A" />
          <Px x={9} y={12} w={4} h={1} fill="#B8874A" />
          <Px x={6} y={11} w={4} h={2} fill="#E6C07B" />
        </svg>
      );
    }
    case 'spin': {
      const main = c ?? '#F7B267';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={4} y={2} w={8} h={2} fill={O} />
          <Px x={5} y={2} w={6} h={1} fill="#FFF5CF" />
          <Px x={4} y={3} w={3} h={1} fill={main} />
          <Px x={11} y={4} w={2} h={5} fill={O} />
          <Px x={11} y={4} w={1} h={4} fill={main} />
          <Px x={4} y={12} w={8} h={2} fill={O} />
          <Px x={5} y={13} w={6} h={1} fill="#FFF5CF" />
          <Px x={9} y={12} w={3} h={1} fill={main} />
          <Px x={3} y={7} w={2} h={5} fill={O} />
          <Px x={4} y={8} w={1} h={4} fill={main} />
          <Px x={6} y={6} w={4} h={4} fill={O} />
          <Px x={7} y={7} w={2} h={2} fill="#FFFFFF" />
          <Px x={6} y={7} w={1} h={2} fill={main} />
          <Px x={9} y={7} w={1} h={2} fill={main} />
        </svg>
      );
    }
    case 'dash_strike': {
      const main = c ?? '#72C2A8';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={1} y={4} w={6} h={1} fill={main} />
          <Px x={2} y={7} w={7} h={2} fill="#D6FFF2" />
          <Px x={1} y={11} w={5} h={1} fill={main} />
          <Px x={8} y={3} w={3} h={2} fill={O} />
          <Px x={10} y={5} w={4} h={2} fill={O} />
          <Px x={11} y={7} w={4} h={2} fill={O} />
          <Px x={10} y={9} w={4} h={2} fill={O} />
          <Px x={8} y={11} w={3} h={2} fill={O} />
          <Px x={9} y={4} w={2} h={2} fill={main} />
          <Px x={10} y={6} w={3} h={4} fill="#FFFFFF" />
          <Px x={9} y={10} w={2} h={2} fill={main} />
        </svg>
      );
    }
    case 'meteor_slam': {
      const main = c ?? '#C97B63';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={9} y={1} w={3} h={2} fill="#FFE082" />
          <Px x={6} y={3} w={4} h={2} fill="#FF944D" />
          <Px x={4} y={5} w={7} h={6} fill={O} />
          <Px x={5} y={6} w={5} h={4} fill={main} />
          <Px x={6} y={6} w={3} h={2} fill="#E6B08E" />
          <Px x={5} y={8} w={2} h={2} fill="#6B3D2E" />
          <Px x={1} y={12} w={14} h={3} fill={O} />
          <Px x={2} y={13} w={4} h={1} fill="#D99B4E" />
          <Px x={10} y={13} w={4} h={1} fill="#D99B4E" />
          <Px x={6} y={12} w={4} h={2} fill="#FFE082" />
        </svg>
      );
    }
    case 'heal_bloom': {
      const main = c ?? '#84D98E';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={6} y={2} w={4} h={3} fill={O} />
          <Px x={7} y={3} w={2} h={2} fill={main} />
          <Px x={2} y={6} w={4} h={4} fill={O} />
          <Px x={3} y={7} w={2} h={2} fill={main} />
          <Px x={10} y={6} w={4} h={4} fill={O} />
          <Px x={11} y={7} w={2} h={2} fill={main} />
          <Px x={5} y={10} w={6} h={4} fill={O} />
          <Px x={6} y={11} w={4} h={2} fill="#4FA85A" />
          <Px x={6} y={5} w={4} h={5} fill="#FFF5B8" />
          <Px x={7} y={6} w={2} h={3} fill="#FFFFFF" />
          <Px x={6} y={7} w={4} h={1} fill="#FFFFFF" />
        </svg>
      );
    }
    case 'bind_vine': {
      const main = c ?? '#56AB91';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={2} y={11} w={3} h={3} fill={O} />
          <Px x={4} y={8} w={4} h={4} fill={O} />
          <Px x={7} y={5} w={4} h={4} fill={O} />
          <Px x={10} y={2} w={4} h={4} fill={O} />
          <Px x={3} y={12} w={2} h={1} fill="#3E825E" />
          <Px x={5} y={9} w={2} h={2} fill={main} />
          <Px x={8} y={6} w={2} h={2} fill={main} />
          <Px x={11} y={3} w={2} h={2} fill="#84E3A8" />
          {/* Thorns/leaves */}
          <Px x={2} y={6} w={3} h={2} fill="#4FA85A" />
          <Px x={10} y={9} w={3} h={2} fill="#4FA85A" />
          <Px x={5} y={3} w={2} h={2} fill="#9CE8AA" />
        </svg>
      );
    }
    case 'spirit_burst': {
      const main = c ?? '#76B5FF';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={4} fill={O} />
          <Px x={7} y={11} w={2} h={4} fill={O} />
          <Px x={1} y={7} w={4} h={2} fill={O} />
          <Px x={11} y={7} w={4} h={2} fill={O} />
          <Px x={4} y={4} w={8} h={8} fill={O} />
          <Px x={7} y={2} w={2} h={12} fill={main} />
          <Px x={2} y={7} w={12} h={2} fill={main} />
          <Px x={5} y={5} w={6} h={6} fill={main} />
          <Px x={6} y={6} w={4} h={4} fill="#FFFFFF" />
          <Px x={3} y={3} w={2} h={2} fill="#B8DCFF" />
          <Px x={11} y={11} w={2} h={2} fill="#B8DCFF" />
        </svg>
      );
    }
    case 'ember_nova': {
      const main = c ?? '#FF7D4D';
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={2} fill={O} />
          <Px x={5} y={3} w={6} h={3} fill={O} />
          <Px x={3} y={6} w={10} h={6} fill={O} />
          <Px x={5} y={12} w={6} h={2} fill={O} />
          <Px x={7} y={2} w={2} h={2} fill={main} />
          <Px x={5} y={4} w={6} h={3} fill={main} />
          <Px x={4} y={7} w={8} h={4} fill={main} />
          <Px x={6} y={11} w={4} h={2} fill="#D94524" />
          <Px x={6} y={6} w={4} h={5} fill="#FFD166" />
          <Px x={7} y={8} w={2} h={3} fill="#FFF9D6" />
        </svg>
      );
    }
    case 'aura_ember':
    case 'aura_spring':
    case 'aura_wind':
    case 'pas_iron_guard':
    case 'pas_combo_flow':
    case 'pas_lucky_harvest':
      return <PassiveSkillGlyph id={actionId} className={className} color={color} />;
  }
}

export function WeaponGlyph({ weapon, className = '' }: { weapon: WeaponType | `relic_${WeaponType}`; className?: string }) {
  return <img src={itemUrls[`../assets/items/${weapon}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
}

export function PassiveSkillGlyph({
  id,
  className = 'h-5 w-5',
  color,
}: {
  id: PassiveSkillId;
  className?: string;
  color?: string;
}) {
  switch (id) {
    case 'aura_ember':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={6} y={1} w={4} h={2} fill={O} />
          <Px x={4} y={3} w={8} h={4} fill={O} />
          <Px x={3} y={7} w={10} h={4} fill={O} />
          <Px x={7} y={2} w={2} h={2} fill={color ?? '#FF7D3B'} />
          <Px x={5} y={4} w={6} h={3} fill={color ?? '#FF7D3B'} />
          <Px x={4} y={7} w={8} h={3} fill="#E84B2A" />
          <Px x={6} y={6} w={4} h={4} fill="#FFD166" />
          <Px x={7} y={7} w={2} h={2} fill="#FFF8DC" />
          <Px x={2} y={12} w={12} h={2} fill="#FF9E57" />
        </svg>
      );
    case 'aura_spring':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={2} fill={O} />
          <Px x={5} y={3} w={6} h={3} fill={O} />
          <Px x={3} y={6} w={10} h={5} fill={O} />
          <Px x={5} y={11} w={6} h={2} fill={O} />
          <Px x={7} y={2} w={2} h={2} fill="#B8FFD0" />
          <Px x={6} y={4} w={4} h={2} fill={color ?? '#6CE08A'} />
          <Px x={4} y={6} w={8} h={4} fill={color ?? '#6CE08A'} />
          <Px x={5} y={10} w={6} h={2} fill="#36A665" />
          <Px x={5} y={6} w={2} h={2} fill="#FFFFFF" />
          <Px x={2} y={13} w={12} h={1} fill="#9EF5B8" />
        </svg>
      );
    case 'aura_wind':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={2} y={3} w={9} h={2} fill={O} />
          <Px x={3} y={3} w={7} h={1} fill={color ?? '#6CE6D2'} />
          <Px x={9} y={2} w={3} h={2} fill="#E0FFF9" />
          <Px x={1} y={7} w={12} h={2} fill={O} />
          <Px x={2} y={7} w={10} h={1} fill="#FFFFFF" />
          <Px x={4} y={11} w={8} h={2} fill={O} />
          <Px x={5} y={11} w={6} h={1} fill={color ?? '#6CE6D2'} />
          <Px x={10} y={12} w={3} h={2} fill="#3AB5A5" />
        </svg>
      );
    case 'pas_iron_guard':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={3} y={1} w={10} h={2} fill={O} />
          <Px x={2} y={3} w={12} h={6} fill={O} />
          <Px x={4} y={9} w={8} h={3} fill={O} />
          <Px x={6} y={12} w={4} h={2} fill={O} />
          <Px x={3} y={3} w={10} h={5} fill="#C98F36" />
          <Px x={5} y={8} w={6} h={3} fill="#A36E24" />
          <Px x={7} y={11} w={2} h={2} fill="#85581A" />
          <Px x={4} y={2} w={8} h={1} fill="#FFE082" />
          <Px x={7} y={3} w={2} h={7} fill="#FFE8A3" />
          <Px x={4} y={5} w={8} h={2} fill="#FFE8A3" />
        </svg>
      );
    case 'pas_combo_flow':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={5} h={2} fill={O} />
          <Px x={4} y={3} w={6} h={5} fill={O} />
          <Px x={3} y={7} w={10} h={2} fill={O} />
          <Px x={6} y={9} w={6} h={4} fill={O} />
          <Px x={5} y={13} w={4} h={2} fill={O} />
          <Px x={8} y={2} w={3} h={2} fill="#FFF3B0" />
          <Px x={5} y={4} w={4} h={4} fill={color ?? '#76B5FF'} />
          <Px x={4} y={7} w={8} h={1} fill="#FFFFFF" />
          <Px x={7} y={8} w={4} h={4} fill={color ?? '#76B5FF'} />
          <Px x={6} y={12} w={2} h={2} fill="#FFE082" />
        </svg>
      );
    case 'pas_lucky_harvest':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={4} y={2} w={4} h={4} fill={O} />
          <Px x={8} y={2} w={4} h={4} fill={O} />
          <Px x={2} y={6} w={5} h={4} fill={O} />
          <Px x={9} y={6} w={5} h={4} fill={O} />
          <Px x={7} y={10} w={2} h={5} fill={O} />
          <Px x={5} y={3} w={2} h={2} fill="#5EB56D" />
          <Px x={9} y={3} w={2} h={2} fill="#84E396" />
          <Px x={3} y={7} w={3} h={2} fill="#4FA85A" />
          <Px x={10} y={7} w={3} h={2} fill="#6CE08A" />
          <Px x={6} y={5} w={4} h={4} fill={color ?? '#FFE066'} />
          <Px x={7} y={6} w={2} h={2} fill="#FFFFFF" />
        </svg>
      );
  }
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
