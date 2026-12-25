import { fillKeys } from './settings';
import { LanguageCode } from './types';

export type TutorialStep = 'walk' | 'pick' | 'sell' | 'dash' | 'hunt' | 'catch' | 'elder';

/** The first five minutes, in order. A save keeps the index of the step it is on. */
export const TUTORIAL: TutorialStep[] = ['walk', 'pick', 'sell', 'dash', 'hunt', 'catch', 'elder'];

/** English then Vietnamese; the second pair is for touch screens, where it differs. */
const TEXT: Record<TutorialStep, { key: [string, string]; touch?: [string, string] }> = {
  walk: { key: ['Walk with {walk}', 'Đi lại bằng {walk}'], touch: ['Drag the stick to walk', 'Kéo cần bên trái để đi'] },
  pick: { key: ['Press {use} by a bush to pick berries', 'Tới bụi dâu, bấm {use} để hái'], touch: ['Pick berries from a bush', 'Tới bụi dâu và hái'] },
  sell: { key: ['Take them to Mina at the market', 'Mang dâu tới quầy của Mina'] },
  dash: { key: ['Press {dash} to dash out of danger, {jump} to jump, {jump} again in the air to go higher', 'Bấm {dash} để lướt né đòn, {jump} để nhảy, bấm {jump} thêm lần nữa trên không để lên cao hơn'], touch: ['Tap the boot to dash, the leaping figure to jump', 'Bấm chiếc ủng để lướt, hình người bật lên để nhảy'] },
  hunt: { key: ['Go east and beat a monster (click or {attack})', 'Ra rừng phía đông, hạ một con quái (chuột trái hoặc {attack})'], touch: ['Go east and beat a monster', 'Ra rừng phía đông, hạ một con quái'] },
  catch: { key: ['Weaken a slime, stand close, press {tie} to tie it up, then {tie} to feed it', 'Đánh mệt một con slime, lại gần bấm {tie} để trói, rồi bấm {tie} cho ăn'], touch: ['Weaken a slime, stand close, tie it up and feed it', 'Đánh mệt một con slime, lại gần trói rồi cho ăn'] },
  elder: { key: ['Show your new friend to Maple by the lake', 'Dẫn bạn mới tới gặp bà Maple ở Xóm Hồ'] },
};

export function getTutorialStep(index: number | undefined): TutorialStep | null {
  return TUTORIAL[index ?? TUTORIAL.length] ?? null;
}

export function getTutorialText(step: TutorialStep, touch: boolean, lang: LanguageCode): string {
  const text = TEXT[step];
  return fillKeys(((touch && text.touch) || text.key)[lang === 'vi' ? 1 : 0]);
}
