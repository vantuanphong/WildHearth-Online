import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';

/** Phones, tablets and very narrow windows get on-screen controls. */
export const TOUCH_LAYOUT_QUERY = '(pointer: coarse), (max-width: 767px)';

export function isTouchLayout(): boolean {
  return window.matchMedia(TOUCH_LAYOUT_QUERY).matches;
}

export const WORLD_ASPECT = (WORLD_WIDTH - WORLD_MIN_X) / WORLD_HEIGHT;

/** Where the canvas draws the minimap. The HUD puts its map button on the same spot. */
export function getMinimapRect(viewWidth: number, touch: boolean) {
  const w = touch ? 112 : 172;
  const h = Math.round(w / WORLD_ASPECT);
  const margin = touch ? 11 : 17;
  return { x: viewWidth - w - margin, y: margin, w, h };
}

export const subscribeLayout = (cb: () => void) => {
  const query = window.matchMedia(TOUCH_LAYOUT_QUERY);
  query.addEventListener('change', cb);
  return () => query.removeEventListener('change', cb);
};
