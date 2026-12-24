import { CardActionId, PassiveSkillId, WeaponType } from '../game/types';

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
  | 'card_pack';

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

export function WeaponGlyph({
  weapon,
  className = 'h-4 w-4',
}: {
  weapon: WeaponType;
  className?: string;
}) {
  if (weapon === 'sword') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <Px x={11} y={1} w={3} h={3} fill={O} />
        <Px x={9} y={3} w={4} h={4} fill={O} />
        <Px x={7} y={5} w={4} h={4} fill={O} />
        <Px x={5} y={7} w={4} h={4} fill={O} />
        <Px x={11} y={2} w={2} h={2} fill="#FFFFFF" />
        <Px x={9} y={4} w={2} h={2} fill="#DCE6F0" />
        <Px x={7} y={6} w={2} h={2} fill="#B8C7D6" />
        <Px x={5} y={8} w={2} h={2} fill="#96A8BA" />
        {/* Guard & Hilt */}
        <Px x={3} y={7} w={6} h={2} fill="#D9A74A" />
        <Px x={4} y={10} w={2} h={4} fill={O} />
        <Px x={2} y={12} w={3} h={2} fill="#8C5627" />
        <Px x={1} y={13} w={2} h={2} fill="#FFD166" />
      </svg>
    );
  }
  if (weapon === 'bow') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <Px x={4} y={1} w={3} h={2} fill={O} />
        <Px x={7} y={2} w={3} h={2} fill="#9C602A" />
        <Px x={9} y={4} w={3} h={3} fill="#C98F36" />
        <Px x={10} y={7} w={2} h={3} fill="#8C5627" />
        <Px x={8} y={10} w={3} h={2} fill="#C98F36" />
        <Px x={5} y={12} w={4} h={2} fill="#9C602A" />
        <Px x={4} y={13} w={2} h={2} fill={O} />
        {/* Bowstring */}
        <Px x={4} y={3} w={1} h={10} fill="#F2EAD8" />
        {/* Arrow */}
        <Px x={2} y={7} w={11} h={1} fill="#6BBF73" />
        <Px x={12} y={6} w={2} h={3} fill="#FFFFFF" />
        <Px x={1} y={6} w={2} h={1} fill="#FFE082" />
        <Px x={1} y={8} w={2} h={1} fill="#FFE082" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Staff wood shaft */}
      <Px x={3} y={11} w={3} h={4} fill={O} />
      <Px x={5} y={9} w={3} h={3} fill="#8C5627" />
      <Px x={7} y={7} w={3} h={3} fill="#B8763C" />
      <Px x={4} y={12} w={1} h={2} fill="#B8763C" />
      {/* Crystal head */}
      <Px x={8} y={1} w={6} h={6} fill={O} />
      <Px x={9} y={2} w={4} h={4} fill="#65AFFF" />
      <Px x={10} y={2} w={2} h={2} fill="#E6F4FF" />
      <Px x={6} y={4} w={2} h={2} fill="#6CE08A" />
      <Px x={13} y={6} w={2} h={2} fill="#6CE08A" />
    </svg>
  );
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
    case 'heart_orb':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={3} y={2} w={4} h={2} fill={O} />
          <Px x={9} y={2} w={4} h={2} fill={O} />
          <Px x={1} y={4} w={14} h={5} fill={O} />
          <Px x={3} y={9} w={10} h={3} fill={O} />
          <Px x={5} y={12} w={6} h={2} fill={O} />
          <Px x={7} y={14} w={2} h={1} fill={O} />
          <Px x={3} y={3} w={4} h={3} fill="#FF6B9E" />
          <Px x={9} y={3} w={4} h={3} fill="#FF6B9E" />
          <Px x={2} y={5} w={12} h={4} fill="#F24B83" />
          <Px x={4} y={9} w={8} h={2} fill="#C92E65" />
          <Px x={6} y={11} w={4} h={2} fill="#C92E65" />
          <Px x={3} y={4} w={2} h={2} fill="#FFE0EB" />
          <Px x={4} y={6} w={1} h={1} fill="#FFFFFF" />
        </svg>
      );
    case 'potion':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={6} y={1} w={4} h={2} fill="#C98F36" />
          <Px x={5} y={3} w={6} h={2} fill={O} />
          <Px x={6} y={4} w={4} h={2} fill="#D8ECFF" />
          <Px x={3} y={6} w={10} h={8} fill={O} />
          <Px x={4} y={7} w={8} h={6} fill="#36A652" />
          <Px x={4} y={7} w={8} h={2} fill="#76EB88" />
          <Px x={5} y={8} w={2} h={3} fill="#D8FFE0" />
          <Px x={5} y={13} w={6} h={2} fill={O} />
        </svg>
      );
    case 'red_berry':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={4} fill={O} />
          <Px x={8} y={1} w={5} h={3} fill={O} />
          <Px x={9} y={2} w={3} h={1} fill="#5EB56D" />
          <Px x={3} y={4} w={4} h={6} fill={O} />
          <Px x={2} y={5} w={6} h={4} fill={O} />
          <Px x={3} y={5} w={4} h={4} fill="#E0342F" />
          <Px x={3} y={8} w={4} h={1} fill="#9E1D27" />
          <Px x={3} y={5} w={2} h={1} fill="#FF9A8A" />
          <Px x={9} y={5} w={4} h={6} fill={O} />
          <Px x={8} y={6} w={6} h={4} fill={O} />
          <Px x={9} y={6} w={4} h={4} fill="#E0342F" />
          <Px x={9} y={9} w={4} h={1} fill="#9E1D27" />
          <Px x={9} y={6} w={2} h={1} fill="#FF9A8A" />
          <Px x={6} y={9} w={4} h={6} fill={O} />
          <Px x={5} y={10} w={6} h={4} fill={O} />
          <Px x={6} y={10} w={4} h={4} fill="#E0342F" />
          <Px x={6} y={13} w={4} h={1} fill="#9E1D27" />
          <Px x={6} y={10} w={2} h={1} fill="#FF9A8A" />
        </svg>
      );
    case 'blue_berry':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={4} fill={O} />
          <Px x={8} y={1} w={5} h={3} fill={O} />
          <Px x={9} y={2} w={3} h={1} fill="#5EB56D" />
          <Px x={3} y={4} w={4} h={6} fill={O} />
          <Px x={2} y={5} w={6} h={4} fill={O} />
          <Px x={3} y={5} w={4} h={4} fill="#3F7BE0" />
          <Px x={3} y={8} w={4} h={1} fill="#2450A0" />
          <Px x={3} y={5} w={2} h={1} fill="#A9CBFF" />
          <Px x={9} y={5} w={4} h={6} fill={O} />
          <Px x={8} y={6} w={6} h={4} fill={O} />
          <Px x={9} y={6} w={4} h={4} fill="#3F7BE0" />
          <Px x={9} y={9} w={4} h={1} fill="#2450A0" />
          <Px x={9} y={6} w={2} h={1} fill="#A9CBFF" />
          <Px x={6} y={9} w={4} h={6} fill={O} />
          <Px x={5} y={10} w={6} h={4} fill={O} />
          <Px x={6} y={10} w={4} h={4} fill="#3F7BE0" />
          <Px x={6} y={13} w={4} h={1} fill="#2450A0" />
          <Px x={6} y={10} w={2} h={1} fill="#A9CBFF" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={3} fill={O} />
          <Px x={9} y={1} w={4} h={3} fill={O} />
          <Px x={9} y={2} w={3} h={1} fill="#6CC25A" />
          <Px x={4} y={3} w={8} h={11} fill={O} />
          <Px x={2} y={5} w={12} h={7} fill={O} />
          <Px x={4} y={4} w={8} h={9} fill="#D8322C" />
          <Px x={3} y={6} w={10} h={5} fill="#D8322C" />
          <Px x={4} y={11} w={8} h={2} fill="#9E1F24" />
          <Px x={4} y={5} w={2} h={3} fill="#FF9C8C" />
        </svg>
      );
    case 'orange':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={3} fill={O} />
          <Px x={9} y={1} w={4} h={3} fill={O} />
          <Px x={9} y={2} w={3} h={1} fill="#6CC25A" />
          <Px x={4} y={3} w={8} h={11} fill={O} />
          <Px x={2} y={5} w={12} h={7} fill={O} />
          <Px x={4} y={4} w={8} h={9} fill="#F28A1E" />
          <Px x={3} y={6} w={10} h={5} fill="#F28A1E" />
          <Px x={4} y={11} w={8} h={2} fill="#C2620F" />
          <Px x={4} y={5} w={2} h={3} fill="#FFD08A" />
        </svg>
      );
    case 'moon_berry':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={5} y={1} w={6} h={3} fill={O} />
          <Px x={6} y={2} w={4} h={2} fill="#6CE08A" />
          <Px x={3} y={4} w={10} h={9} fill={O} />
          <Px x={4} y={5} w={8} h={7} fill="#4E8DF5" />
          <Px x={5} y={4} w={6} h={2} fill="#7DB5FF" />
          <Px x={5} y={6} w={2} h={3} fill="#D6EBFF" />
          <Px x={9} y={8} w={2} h={2} fill="#2A58B5" />
          <Px x={5} y={13} w={6} h={1} fill={O} />
        </svg>
      );
    case 'gold_shroom':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={4} y={2} w={8} h={2} fill={O} />
          <Px x={2} y={4} w={12} h={5} fill={O} />
          <Px x={3} y={4} w={10} h={4} fill="#F3C95B" />
          <Px x={5} y={3} w={6} h={2} fill="#FFE89E" />
          <Px x={4} y={5} w={2} h={2} fill="#FFFFFF" />
          <Px x={10} y={5} w={2} h={2} fill="#FFF5C4" />
          <Px x={5} y={9} w={6} h={5} fill={O} />
          <Px x={6} y={9} w={4} h={4} fill="#F5E5C8" />
          <Px x={6} y={9} w={1} h={3} fill="#FFFFFF" />
        </svg>
      );
    case 'ember_flower':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={6} y={1} w={4} h={4} fill={O} />
          <Px x={2} y={5} w={12} h={4} fill={O} />
          <Px x={4} y={3} w={8} h={6} fill="#F9704F" />
          <Px x={6} y={2} w={4} h={3} fill="#FF9E66" />
          <Px x={6} y={5} w={4} h={3} fill="#FFD166" />
          <Px x={7} y={6} w={2} h={1} fill="#FFF8DC" />
          <Px x={7} y={9} w={2} h={6} fill={O} />
          <Px x={4} y={11} w={3} h={2} fill="#5EB56D" />
          <Px x={9} y={11} w={3} h={2} fill="#5EB56D" />
          <Px x={7} y={10} w={2} h={4} fill="#4FA85A" />
        </svg>
      );
    case 'moss_fruit':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={7} y={1} w={2} h={3} fill="#6CE08A" />
          <Px x={4} y={3} w={8} h={11} fill={O} />
          <Px x={3} y={5} w={10} h={7} fill={O} />
          <Px x={4} y={5} w={8} h={7} fill="#6EC476" />
          <Px x={5} y={4} w={6} h={9} fill="#8CE694" />
          <Px x={5} y={6} w={2} h={3} fill="#D8FFE0" />
          <Px x={9} y={8} w={2} h={3} fill="#3E8A4A" />
        </svg>
      );
    case 'golden_carp':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={1} y={5} w={3} h={6} fill={O} />
          <Px x={2} y={6} w={2} h={4} fill="#FFB03A" />
          <Px x={4} y={4} w={9} h={8} fill={O} />
          <Px x={5} y={5} w={7} h={6} fill="#FFD466" />
          <Px x={6} y={5} w={5} h={2} fill="#FFF2B8" />
          <Px x={10} y={6} w={1} h={1} fill={O} />
          <Px x={12} y={6} w={3} h={4} fill={O} />
          <Px x={13} y={7} w={1} h={2} fill="#FFD466" />
          <Px x={6} y={3} w={3} h={2} fill="#FF9E3D" />
        </svg>
      );
    case 'koi_flower':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={1} y={5} w={3} h={6} fill={O} />
          <Px x={2} y={6} w={2} h={4} fill="#FFFFFF" />
          <Px x={4} y={4} w={9} h={8} fill={O} />
          <Px x={5} y={5} w={7} h={6} fill="#FFFFFF" />
          <Px x={6} y={5} w={3} h={4} fill="#FF7347" />
          <Px x={10} y={7} w={2} h={3} fill="#FF7347" />
          <Px x={10} y={6} w={1} h={1} fill={O} />
          <Px x={12} y={6} w={3} h={4} fill={O} />
          <Px x={13} y={7} w={1} h={2} fill="#FF8562" />
        </svg>
      );
    case 'moon_fish':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={1} y={5} w={3} h={6} fill={O} />
          <Px x={2} y={6} w={2} h={4} fill="#72B5FF" />
          <Px x={4} y={4} w={9} h={8} fill={O} />
          <Px x={5} y={5} w={7} h={6} fill="#9AD4FF" />
          <Px x={6} y={5} w={4} h={2} fill="#FFFFFF" />
          <Px x={10} y={6} w={1} h={1} fill={O} />
          <Px x={12} y={6} w={3} h={4} fill={O} />
          <Px x={13} y={7} w={1} h={2} fill="#9AD4FF" />
          <Px x={6} y={2} w={3} h={2} fill="#E6F4FF" />
        </svg>
      );
    case 'forest_eel':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={1} y={9} w={4} h={4} fill={O} />
          <Px x={4} y={7} w={5} h={4} fill={O} />
          <Px x={8} y={4} w={6} h={4} fill={O} />
          <Px x={2} y={10} w={3} h={2} fill="#4FA85A" />
          <Px x={5} y={8} w={4} h={2} fill="#7AE09B" />
          <Px x={9} y={5} w={4} h={2} fill="#9CF5BA" />
          <Px x={12} y={5} w={1} h={1} fill={O} />
          <Px x={5} y={6} w={2} h={1} fill="#FFE082" />
        </svg>
      );
    case 'frost_koi':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={3} y={4} w={10} h={8} fill={O} />
          <Px x={1} y={5} w={3} h={6} fill={O} />
          <Px x={2} y={6} w={2} h={4} fill="#5CE1C9" />
          <Px x={4} y={5} w={8} h={6} fill="#5ED4FF" />
          <Px x={5} y={6} w={6} h={2} fill="#E0FAFF" />
          <Px x={7} y={5} w={2} h={6} fill="#3FA2E8" />
          <Px x={11} y={6} w={1} h={1} fill={O} />
          <Px x={6} y={3} w={3} h={2} fill="#B8F0FF" />
        </svg>
      );
    case 'coral_bream':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={3} y={4} w={10} h={8} fill={O} />
          <Px x={1} y={5} w={3} h={6} fill={O} />
          <Px x={2} y={6} w={2} h={4} fill="#FFD166" />
          <Px x={4} y={5} w={8} h={6} fill="#FF8562" />
          <Px x={5} y={6} w={6} h={2} fill="#FFD6BA" />
          <Px x={8} y={5} w={1} h={6} fill="#E84A5F" />
          <Px x={11} y={6} w={1} h={1} fill={O} />
          <Px x={6} y={3} w={4} h={2} fill="#FFB085" />
        </svg>
      );
    case 'card_pack':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <Px x={2} y={2} w={10} h={12} fill={O} />
          <Px x={4} y={1} w={10} h={12} fill={O} />
          <Px x={5} y={2} w={8} h={10} fill="#9B5DE5" />
          <Px x={6} y={3} w={6} h={8} fill="#EFE0FF" />
          <Px x={8} y={4} w={2} h={6} fill="#FFD166" />
          <Px x={7} y={6} w={4} h={2} fill="#FFD166" />
          <Px x={3} y={3} w={1} h={10} fill="#5C3A85" />
        </svg>
      );
  }
}
