import {
  Flame,
  Flower2,
  Leaf,
  MoveUpRight,
  Orbit,
  Sparkles,
  Swords,
  Target,
  Zap,
  Mountain,
} from 'lucide-react';
import { CardActionId, WeaponType } from '../game/types';

export function CardSkillGlyph({
  actionId,
  className = 'h-5 w-5',
  color,
}: {
  actionId: CardActionId;
  className?: string;
  color?: string;
}) {
  const style = color ? { color } : undefined;
  switch (actionId) {
    case 'sweep':
      return <Swords className={className} style={style} aria-hidden="true" />;
    case 'thrust':
      return <MoveUpRight className={className} style={style} aria-hidden="true" />;
    case 'launch':
      return <Zap className={className} style={style} aria-hidden="true" />;
    case 'spin':
      return <Orbit className={className} style={style} aria-hidden="true" />;
    case 'dash_strike':
      return <Target className={className} style={style} aria-hidden="true" />;
    case 'meteor_slam':
      return <Mountain className={className} style={style} aria-hidden="true" />;
    case 'heal_bloom':
      return <Flower2 className={className} style={style} aria-hidden="true" />;
    case 'bind_vine':
      return <Leaf className={className} style={style} aria-hidden="true" />;
    case 'spirit_burst':
      return <Sparkles className={className} style={style} aria-hidden="true" />;
    case 'ember_nova':
      return <Flame className={className} style={style} aria-hidden="true" />;
  }
}

export function WeaponGlyph({
  weapon,
  className = 'h-3.5 w-3.5',
}: {
  weapon: WeaponType;
  className?: string;
}) {
  if (weapon === 'sword') return <Swords className={className} aria-hidden="true" />;
  if (weapon === 'bow') return <Target className={className} aria-hidden="true" />;
  return <Sparkles className={className} aria-hidden="true" />;
}
