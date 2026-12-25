import { RefObject, useEffect, useRef } from 'react';
import { WildHearthEngine } from '../game/engine';
import { Action } from '../game/keys';
import { getSettings } from '../game/settings';

/** Standard layout, by button number. Each stands in for a key, so both do exactly the same. */
const KEY: Record<number, Action> = {
  0: 'use', 1: 'dash', 3: 'tie', 4: 'weapon', 5: 'pet', 6: 'block', 7: 'potion', 8: 'map', 9: 'bag', 10: 'other', 11: 'pets',
  12: 'card1', 13: 'card3', 14: 'card4', 15: 'card2',
};
const ATTACK = 2;
const DEAD_ZONE = 0.22;
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled)';

type Direction = 'up' | 'down' | 'left' | 'right';

const send = (type: 'keydown' | 'keyup', code: string) =>
  window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Escape' ? 'Escape' : code, bubbles: true }));

/** The open screen, or the title. */
const getMenu = (): Element | null => [...document.querySelectorAll('[role="dialog"]')].pop() ?? document.querySelector('[data-testid="start"]')?.closest('main, div') ?? null;

/** Moves the focus to the closest control lying that way. */
function step(menu: Element, dir: Direction) {
  const now = document.activeElement;
  if (now instanceof HTMLInputElement && now.type === 'range' && (dir === 'left' || dir === 'right')) {
    for (let i = 0; i < 5; i += 1) if (dir === 'left') now.stepDown(); else now.stepUp();
    now.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const all = [...menu.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
  if (!now || !menu.contains(now) || now === document.body) {
    (menu.querySelector<HTMLElement>('[aria-current="page"], [data-testid="start"]') ?? all[0])?.focus();
    return;
  }
  const from = now.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  let best: HTMLElement | null = null;
  let bestCost = Infinity;
  for (const el of all) {
    if (el === now) continue;
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - x;
    const dy = r.top + r.height / 2 - y;
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (along < 6) continue;
    const cost = along + Math.abs(dir === 'left' || dir === 'right' ? dy : dx) * 2.2;
    if (cost < bestCost) [best, bestCost] = [el, cost];
  }
  best?.focus();
  best?.scrollIntoView({ block: 'nearest' });
}

function nextTab(menu: Element, by: number) {
  const tabs = [...menu.querySelectorAll<HTMLElement>('.panel-tab')];
  const at = tabs.findIndex((el) => el.getAttribute('aria-current') === 'page');
  const tab = tabs[(at + by + tabs.length) % tabs.length];
  tab?.click();
  tab?.focus();
}

/** Plays the game and its menus with a controller. Costs nothing until one is plugged in. */
export function useGamepad(engine: RefObject<WildHearthEngine | null>, inMenu: boolean, onTurn: (by: number) => void) {
  const turn = useRef(onTurn);
  turn.current = onTurn;
  useEffect(() => {
    let frame = 0;
    let held = new Set<number>();
    let stickWas = false;
    let steps = 0;
    let stepAt = 0;
    const menuDirection = (pad: Gamepad): Direction | null => {
      const [x, y] = pad.axes;
      if (pad.buttons[12]?.pressed || y < -0.6) return 'up';
      if (pad.buttons[13]?.pressed || y > 0.6) return 'down';
      if (pad.buttons[14]?.pressed || x < -0.6) return 'left';
      if (pad.buttons[15]?.pressed || x > 0.6) return 'right';
      return null;
    };
    const release = () => {
      for (const b of held) if (KEY[b]) send('keyup', getSettings().keys[KEY[b]]);
      if (held.has(ATTACK)) engine.current?.setAttackHeld(false);
      if (stickWas) engine.current?.setJoystick(0, 0);
      stickWas = false;
    };
    // What was held when a menu opened or closed does not count again until it is let go
    let first = true;
    const loop = () => {
      const pad = navigator.getGamepads().find((p) => p?.connected);
      if (!pad) {
        release();
        held = new Set();
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(loop);
      const now = new Set(pad.buttons.flatMap((b, i) => (b.pressed || b.value > 0.5 ? [i] : [])));
      const pressed = first ? [] : [...now].filter((b) => !held.has(b));
      const let_go = [...held].filter((b) => !now.has(b));
      first = false;
      if (pressed.length) document.documentElement.dataset.pad = '';
      if (inMenu) {
        const menu = getMenu();
        held = now;
        if (!menu) return;
        const dir = menuDirection(pad);
        const time = performance.now();
        if (!dir) steps = 0;
        else if (steps === 0 || time > stepAt) {
          step(menu, dir);
          stepAt = time + (steps === 0 ? 380 : 130);
          steps += 1;
        }
        if (pressed.includes(0)) (document.activeElement as HTMLElement | null)?.click();
        if (pressed.includes(1) || pressed.includes(9)) {
          const back = menu.querySelector<HTMLElement>('.is-open .panel-detail-close');
          if (back?.offsetParent) back.click(); else send('keydown', 'Escape');
        }
        if (pressed.includes(4)) nextTab(menu, -1);
        if (pressed.includes(5)) nextTab(menu, 1);
        if (pressed.includes(6)) turn.current(-1);
        if (pressed.includes(7)) turn.current(1);
        return;
      }
      const [x = 0, y = 0] = pad.axes;
      const stick = Math.hypot(x, y) > DEAD_ZONE;
      if (stick || stickWas) engine.current?.setJoystick(stick ? x : 0, stick ? y : 0);
      stickWas = stick;
      for (const b of pressed) {
        if (b === ATTACK) engine.current?.setAttackHeld(true);
        // With nothing at hand to use, the same button jumps
        else if (b === 0 && engine.current?.hasNothingToUse()) engine.current.triggerJump();
        // With nothing to tie up or give to, the taught moves
        else if (b === 3 && engine.current?.hasNothingToTie()) engine.current.triggerArt();
        else if (KEY[b]) send('keydown', getSettings().keys[KEY[b]]);
      }
      for (const b of let_go) {
        if (b === ATTACK) engine.current?.setAttackHeld(false);
        else if (KEY[b]) send('keyup', getSettings().keys[KEY[b]]);
      }
      held = now;
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onPointer = () => delete document.documentElement.dataset.pad;
    start();
    window.addEventListener('gamepadconnected', start);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      cancelAnimationFrame(frame);
      release();
      window.removeEventListener('gamepadconnected', start);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [engine, inMenu]);
}
