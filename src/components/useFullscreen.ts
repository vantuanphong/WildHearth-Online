import { useSyncExternalStore } from 'react';

const listen = (cb: () => void) => {
  document.addEventListener('fullscreenchange', cb);
  return () => document.removeEventListener('fullscreenchange', cb);
};
const isFull = () => Boolean(document.fullscreenElement);
type KeyboardLock = { lock?: (codes: string[]) => Promise<void>; unlock?: () => void };
const keyboard = (navigator as { keyboard?: KeyboardLock }).keyboard;

/** Whether the whole screen is taken, and a switch that says if the browser allowed it. */
export function useFullscreen(): { full: boolean; allowed: boolean; toggle: () => Promise<boolean> } {
  const full = useSyncExternalStore(listen, isFull);
  const toggle = async () => {
    try {
      if (isFull()) {
        keyboard?.unlock?.();
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        // So that Escape still closes a panel first. Only some browsers know this one
        void keyboard?.lock?.(['Escape']).catch(() => undefined);
      }
      return true;
    } catch {
      return false;
    }
  };
  // A page inside another one has to be given leave, and phones by Apple have no such thing
  return { full, allowed: document.fullscreenEnabled === true, toggle };
}
