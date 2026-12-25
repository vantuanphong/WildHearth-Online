import { CHALK, CRACKS } from './bell';
import { SPAWN_POINTS } from './constants';
import { FAVORS, getDoneFavors, getFavor, getFavorCount, getFavorLine, getFavorTalk, getOpenFavors } from './favors';
import { FINDS, isKnown } from './handbook';
import { getZoneLabel } from './i18n';
import { BAIT_BOX, LEARNED, SKILL_NAMES, TEACHERS, WATER_SKILLS, getLessonLines, getLessonStep, isLessonDue } from './lessons';
import { SUMMIT } from './mountain';
import { UNDER_FALLS } from './north';
import { CHAPTERS, getStory, getStoryLine, getStoryPlace, getStoryStep } from './story';
import { TOWER, getTowerLine } from './tower';
import { getTutorialStep, getTutorialText } from './tutorial';
import { LanguageCode, PlayerSave, WaterSkill } from './types';
import { LAKE, TOWN_NPCS, getNpcName } from './village';
import { getZoneAt } from './zones';

type Text = [en: string, vi: string];
export type Place = { x: number; y: number } | { who: string };

/** One thing to do, whoever asked for it. */
export interface Quest {
  id: string;
  /** Whose face stands beside it. */
  from: string;
  name: string;
  /** What to do now, with how far it is. */
  line: string;
  /** Not taken on yet: somebody only wants a word. */
  fresh?: boolean;
  /** Only the reward is left to fetch. */
  ready?: boolean;
  place: Place | null;
  /** Said when there is no single place to point at. */
  where?: string;
}
/** How far the test of the day is; a save does not keep these. */
export interface LessonCounts { floats: number; gates: number; tries: number }

const FOREST = { x: 1110, y: 520 };
const TEACHER_OF = Object.fromEntries(Object.entries(TEACHERS).map(([id, skill]) => [skill, id])) as Record<WaterSkill, string>;
const getName = (id: string, lang: LanguageCode) => {
  const npc = TOWN_NPCS.find((n) => n.id === id);
  return npc ? getNpcName(npc, lang) : '';
};

function getLessonPlace(save: PlayerSave, skill: WaterSkill): Place | null {
  const step = getLessonStep(save, skill);
  const teacher = { who: TEACHER_OF[skill] };
  if (isLessonDue(save, teacher.who)) return teacher;
  if (skill === 'swim') return step === 4 ? BAIT_BOX : LAKE;
  if (skill === 'surf') return UNDER_FALLS;
  if (skill === 'fly') return step === 1 ? null : step === 3 ? SUMMIT : teacher;
  if (skill === 'bell') return step === 2 ? { x: CHALK[0][0], y: CHALK[0][1] } : step === 3 ? CRACKS[0] : null;
  return step === 1 ? teacher : FOREST;
}

function getFavorPlace(save: PlayerSave, id: string): Pick<Quest, 'place' | 'where'> {
  const { goal } = FAVORS[id];
  if (getFavorCount(save, id) >= goal.need) return { place: { who: id } };
  if (goal.kind === 'visit') return { place: { x: goal.x, y: goal.y } };
  if (goal.kind !== 'bring') {
    const den = SPAWN_POINTS.find((p) => p.species.includes(goal.species));
    return { place: den ? { x: den.x, y: den.y } : null };
  }
  return { place: null };
}

/** Everything there is to do, the main story first. */
export function listQuests(save: PlayerSave, lang: LanguageCode, counts: LessonCounts = { floats: 0, gates: 0, tries: 0 }, touch = false): Quest[] {
  const vi = lang === 'vi';
  const tr = ([en, viet]: Text) => (vi ? viet : en);
  const out: Quest[] = [];
  const early = getTutorialStep(save.tutorial);
  if (early) out.push({ id: 'start', from: 'maple', name: tr(['First steps', 'Bước đầu']), line: getTutorialText(early, touch, lang), place: early === 'elder' ? { who: 'maple' } : null });
  const step = early ? null : getStoryStep(save);
  if (step) out.push({ id: 'story', from: step.kind === 'talk' ? step.who : 'maple', name: tr(CHAPTERS[step.chapter].name), line: getStoryLine(save, vi)!, place: getStoryPlace(save) });

  const lines = getLessonLines(save, lang, counts.floats, counts.gates, counts.tries);
  const swimFirst = !early && getStory(save).step === 3 && getLessonStep(save, 'swim') === 0;
  for (const skill of WATER_SKILLS) {
    const who = TEACHER_OF[skill];
    const line = lines[skill];
    const name = tr(SKILL_NAMES[skill]);
    if (line) out.push({ id: `lesson_${skill}`, from: who, name, line, ready: getLessonStep(save, skill) > 0 && isLessonDue(save, who), place: getLessonPlace(save, skill), where: skill === 'fly' ? tr(['Caves and the mountain', 'Trong hang và trên núi']) : undefined });
    else if (skill === 'swim' && swimFirst) out.push({ id: 'lesson_swim', from: who, name, line: tr(['Finn at the lake teaches swimming', 'Ghé Finn ở bờ hồ học bơi']), place: { who } });
    else if (!early && getLessonStep(save, skill) === 0 && isKnown(save, `met_${who}`) && isLessonDue(save, who)) out.push({ id: `lesson_${skill}`, from: who, name, line: tr([`${getName(who, lang)} can teach you this`, `${getName(who, lang)} dạy được, ghé hỏi thử`]), fresh: true, place: { who } });
  }

  for (const id of getOpenFavors(save)) {
    const { goal, title } = FAVORS[id];
    const find = goal.kind === 'bring' ? FINDS.flatMap((f) => f.items).find((f) => f.id === goal.what.id) : undefined;
    out.push({ id: `favor_${id}`, from: id, name: tr(title), line: getFavorLine(save, id, vi), ready: getFavorTalk(save, id) === 'ready', where: find && tr(find.where), ...getFavorPlace(save, id) });
  }
  const tower = early ? null : getTowerLine(save, vi);
  if (tower) out.push({ id: 'tower', from: 'otto', name: tr(['The Lantern Tower', 'Tháp Đèn']), line: tower, place: TOWER });
  if (!early) for (const id of Object.keys(FAVORS)) {
    if (!getFavor(save, id) && isKnown(save, `met_${id}`) && getFavorTalk(save, id) === 'new') out.push({ id: `favor_${id}`, from: id, name: getName(id, lang), line: tr([`${getName(id, lang)} wants to ask you something`, `${getName(id, lang)} có chuyện muốn nhờ`]), fresh: true, place: { who: id } });
  }
  return out;
}

/** The one being followed. Once it is done the story takes over again. */
export const getTracked = (save: PlayerSave, quests: Quest[]): Quest | null => quests.find((q) => q.id === save.tracked) ?? quests.find((q) => !q.fresh) ?? null;

/** For the corner of the screen: the one followed, then two more, rewards to fetch before the rest. */
export function pickForScreen(save: PlayerSave, quests: Quest[]): Quest[] {
  const tracked = getTracked(save, quests);
  const rest = quests.filter((q) => q !== tracked && !q.fresh);
  return [...(tracked ? [tracked] : []), ...rest.filter((q) => q.ready), ...rest.filter((q) => !q.ready)].slice(0, 3);
}

export function describePlace(quest: Quest, lang: LanguageCode): string {
  const { place, where } = quest;
  if (!place) return where ?? '';
  if (!('who' in place)) return getZoneLabel(getZoneAt(place.x, place.y), lang);
  const npc = TOWN_NPCS.find((n) => n.id === place.who);
  return npc ? `${getNpcName(npc, lang)}, ${getZoneLabel(getZoneAt(npc.x, npc.y), lang)}` : '';
}

/** What is behind the hero, the latest of each kind first. */
export function listDone(save: PlayerSave, lang: LanguageCode): Array<{ id: string; from: string; name: string; told: string }> {
  const at = lang === 'vi' ? 1 : 0;
  const chapter = getStoryStep(save)?.chapter ?? CHAPTERS.length;
  return [
    ...CHAPTERS.slice(0, chapter).map((c, i) => ({ id: `chapter_${i}`, from: 'maple', name: c.name[at], told: c.told[at] })).reverse(),
    ...WATER_SKILLS.filter((s) => getLessonStep(save, s) >= LEARNED).map((s) => ({ id: s, from: TEACHER_OF[s], name: SKILL_NAMES[s][at], told: at ? `Đã học từ ${getName(TEACHER_OF[s], lang)}.` : `Learnt from ${getName(TEACHER_OF[s], lang)}.` })),
    ...getDoneFavors(save).map((id) => ({ id: `favor_${id}`, from: id, name: FAVORS[id].title[at], told: `${getName(id, lang)}: "${FAVORS[id].thanks[at]}"` })),
  ];
}
