type Text = [en: string, vi: string];

/** Everything a key can do, in the order the list shows it. */
export const ACTIONS = {
  up: { key: 'KeyW', name: ['Walk up', 'Đi lên'] },
  left: { key: 'KeyA', name: ['Walk left', 'Đi qua trái'] },
  down: { key: 'KeyS', name: ['Walk down', 'Đi xuống'] },
  right: { key: 'KeyD', name: ['Walk right', 'Đi qua phải'] },
  attack: { key: 'KeyJ', name: ['Attack, hold for a combo', 'Đánh, giữ để ra combo'] },
  block: { key: 'ShiftLeft', name: ['Block, time it to parry', 'Đỡ, đúng lúc sẽ phản đòn'] },
  dash: { key: 'Space', name: ['Dash', 'Lướt né'] },
  jump: { key: 'KeyV', name: ['Jump; again in the air to go higher', 'Nhảy; bấm lần nữa để lên cao hơn'] },
  art: { key: 'KeyX', name: ['In the air: Falling Bell. On the ground: Still Breath', 'Trên không: Chuông Rơi. Dưới đất: Tĩnh Tức'] },
  use: { key: 'KeyE', name: ['Talk, farm, fish', 'Nói chuyện, làm vườn, câu cá'] },
  tie: { key: 'KeyF', name: ['Tie up and feed a monster, give a gift', 'Trói và cho quái ăn, tặng quà'] },
  other: { key: 'KeyG', name: ['Next rope, food or bait', 'Đổi dây, món ăn, mồi câu'] },
  potion: { key: 'KeyR', name: ['Drink a potion', 'Uống bình máu'] },
  weapon: { key: 'KeyQ', name: ['Next weapon', 'Đổi vũ khí'] },
  pet: { key: 'Tab', name: ['Next pet', 'Đổi thú cưng'] },
  ride: { key: 'KeyH', name: ['Ride your pet, get off', 'Cưỡi thú, xuống'] },
  bag: { key: 'KeyI', name: ['Bag', 'Túi đồ'] },
  deck: { key: 'KeyC', name: ['Skill cards', 'Thẻ kỹ năng'] },
  pets: { key: 'KeyP', name: ['Pets', 'Thú cưng'] },
  village: { key: 'KeyB', name: ['Village', 'Làng'] },
  map: { key: 'KeyM', name: ['Map', 'Bản đồ'] },
  book: { key: 'KeyN', name: ['Notebook', 'Sổ tay'] },
  card1: { key: 'Digit1', name: ['Card 1', 'Thẻ 1'] },
  card2: { key: 'Digit2', name: ['Card 2', 'Thẻ 2'] },
  card3: { key: 'Digit3', name: ['Card 3', 'Thẻ 3'] },
  card4: { key: 'Digit4', name: ['Card 4', 'Thẻ 4'] },
  card5: { key: 'Digit5', name: ['Card 5', 'Thẻ 5'] },
  card6: { key: 'Digit6', name: ['Card 6', 'Thẻ 6'] },
  card7: { key: 'Digit7', name: ['Card 7', 'Thẻ 7'] },
  card8: { key: 'Digit8', name: ['Card 8', 'Thẻ 8'] },
  card9: { key: 'Digit9', name: ['Card 9', 'Thẻ 9'] },
  card10: { key: 'Digit0', name: ['Card 10', 'Thẻ 10'] },
} satisfies Record<string, { key: string; name: Text }>;

export type Action = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as Action[];
export const CARD_KEYS = ACTION_IDS.filter((id) => id.startsWith('card'));
export const DEFAULT_KEYS = Object.fromEntries(ACTION_IDS.map((id) => [id, ACTIONS[id].key])) as Record<Action, string>;

/** Both Shift keys do the same. */
export const plainCode = (code: string): string => (code === 'ShiftRight' ? 'ShiftLeft' : code);

/**
 * Keys that stay as they are: Escape leaves, the arrows always walk, and the rest belong to the
 * browser (Ctrl with W would close the page in the middle of a fight).
 */
export const isFreeKey = (code: string): boolean =>
  /^(Key[A-Z]|Digit\d|Numpad\w+|ShiftLeft|Space|Tab|Enter|Backspace|CapsLock|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Insert|Delete|Home|End|Page(Up|Down))$/.test(code);

const SHORT: Record<string, string> = {
  ShiftLeft: 'Shift', Backspace: 'Bksp', CapsLock: 'Caps', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', IntlBackslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Insert: 'Ins', Delete: 'Del',
  PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num+', NumpadSubtract: 'Num-', NumpadMultiply: 'Num*', NumpadDivide: 'Num/', NumpadDecimal: 'Num.', NumpadEnter: 'NumEnt',
};

/** What is printed on the keys of this keyboard, where the browser tells. On a French one KeyW says Z. */
let printed: { get(code: string): string | undefined } | null = null;
(navigator as { keyboard?: { getLayoutMap?: () => Promise<{ get(code: string): string | undefined }> } }).keyboard
  ?.getLayoutMap?.().then((map) => (printed = map), () => undefined);

export function getCodeLabel(code: string): string {
  if (SHORT[code] && !/^(Backquote|Minus|Equal|Bracket|Backslash|Intl|Semicolon|Quote|Comma|Period|Slash)/.test(code)) return SHORT[code];
  const cap = code.startsWith('Digit') ? undefined : printed?.get(code);
  // Dead keys and letters of other alphabets come back empty or wide
  if (cap && /^[!-~À-ɏ]$/.test(cap)) return cap.toUpperCase();
  return SHORT[code] ?? code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num');
}

/** Gives `id` the key; whoever had it takes the old one, so nothing is ever left without. */
export function swapKey(keys: Record<Action, string>, id: Action, code: string): { keys: Record<Action, string>; other: Action | null } {
  const other = ACTION_IDS.find((a) => a !== id && keys[a] === code) ?? null;
  return { keys: { ...keys, [id]: code, ...(other ? { [other]: keys[id] } : {}) }, other };
}

/** Reads stored keys. A set with a double in it is not worth mending. */
export function readKeys(raw: unknown): Record<Action, string> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const kept = ACTION_IDS.filter((id) => typeof from[id] === 'string' && isFreeKey(from[id]));
  const taken = new Set(kept.map((id) => from[id] as string));
  if (taken.size < kept.length) return { ...DEFAULT_KEYS };
  const keys = { ...DEFAULT_KEYS };
  for (const id of kept) keys[id] = from[id] as string;
  // An action newer than the store makes way for whatever the player already put on its key
  const free = [...'NTYUOLZKJXVGHQRFCPBMIEWASD'].map((letter) => `Key${letter}`);
  const late = ACTION_IDS.filter((id) => !kept.includes(id));
  const homeless: Action[] = [];
  for (const id of late) {
    if (taken.has(keys[id])) homeless.push(id);
    else taken.add(keys[id]);
  }
  for (const id of homeless) taken.add((keys[id] = free.find((code) => !taken.has(code)) ?? DEFAULT_KEYS[id]));
  return keys;
}

export const findAction = (keys: Record<Action, string>, code: string): Action | null => ACTION_IDS.find((id) => keys[id] === code) ?? null;
