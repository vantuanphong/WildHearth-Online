import { getSettings } from './settings';

/** Seconds looked at in one go. */
const SPAN = 6;
/** Below this many frames a second walking no longer looks smooth. */
const SLOW = 32;

/** Notices when the game has been running slowly, and says so one single time. */
export class Pace {
  private time = 0;
  private frames = 0;
  private slowSpans = 0;
  /** The first seconds are spent loading and say nothing. */
  private settle = 4;
  private told = false;

  isSlow(dt: number, paused: boolean): boolean {
    if (this.told) return false;
    // Half a second without a frame is another tab or a sleeping computer
    if (paused || dt > 0.5) {
      this.time = 0;
      this.frames = 0;
      return false;
    }
    if ((this.settle -= dt) > 0) return false;
    this.time += dt;
    this.frames += 1;
    if (this.time < SPAN) return false;
    this.slowSpans = this.frames / this.time < SLOW ? this.slowSpans + 1 : 0;
    this.time = 0;
    this.frames = 0;
    if (this.slowSpans < 2) return false;
    this.told = true;
    const { lowGraphics, offered } = getSettings();
    return !lowGraphics && !offered;
  }
}
