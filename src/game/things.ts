import { localize } from './content';
import { BOSS_MATERIAL_META, CROP_META, FISH_META } from './data';
import { FRUIT_META } from './fruit';
import { t } from './i18n';
import { YARD } from './yard';
import { WOODS } from './wood';
import { JUICES } from './press';
import { SHELLS } from './gather';
import { BossMaterialId, CropId, FishId, FruitId, JuiceId, LanguageCode, ShellId, WoodId, YardId } from './types';

/** The name of anything that can end up in the farm chest or a pet's bowl. */
export function getThingName(id: string, lang: LanguageCode): string {
  if (id === 'dust') return t(lang, 'dust', 'bụi');
  if (id === 'rope_hemp') return t(lang, 'Hemp Rope', 'Dây Gai');
  if (id === 'wool') return t(lang, 'wool', 'cuộn len');
  if (id.startsWith('wood_')) return t(lang, ...WOODS[id.slice(5) as WoodId].wood);
  if (id.startsWith('yard_')) return t(lang, ...YARD[id.slice(5) as YardId].name);
  if (id.startsWith('cone_')) return t(lang, ...WOODS[id.slice(5) as WoodId].seed);
  if (id === 'honey') return t(lang, 'honey', 'mật ong');
  if (id.startsWith('shell_')) return t(lang, ...SHELLS[id as ShellId].name);
  const juice = JUICES[id as JuiceId];
  if (juice) return t(lang, ...juice.name);
  if (id.startsWith('seed_')) {
    const crop = CROP_META[id.slice(5) as CropId].name;
    return t(lang, `${crop} seeds`, `Hạt ${localize(crop, 'vi')}`);
  }
  const core = BOSS_MATERIAL_META[id as BossMaterialId];
  if (core) return t(lang, core.name, core.nameVi);
  return localize((CROP_META[id as CropId] ?? FRUIT_META[id as FruitId] ?? FISH_META[id as FishId]).name, lang);
}
