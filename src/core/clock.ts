/** The one source of time. Everything on screen is a function of `ms`. */
export const MIN_MS = Date.UTC(1600, 0, 1);
export const MAX_MS = Date.UTC(2500, 0, 1);
export const DAY_MS = 86400000;
export const YEAR_MS = 365.25 * DAY_MS;

export class SimClock {
  private _ms: number;
  /** Simulated seconds per real second. */
  rate = 1;
  playing = true;

  constructor(ms = Date.now()) {
    this._ms = clampMs(ms);
  }
  get ms(): number {
    return this._ms;
  }
  set ms(v: number) {
    this._ms = clampMs(v);
  }
  get date(): Date {
    return new Date(this._ms);
  }
  tick(realSeconds: number): void {
    if (!this.playing) return;
    const next = this._ms + realSeconds * this.rate * 1000;
    this.ms = next;
    if (this._ms !== next) this.playing = false; // ran off the end of the valid range
  }
}
function clampMs(ms: number): number {
  if (!Number.isFinite(ms)) throw new RangeError(`invalid time: ${ms}`);
  return Math.min(MAX_MS, Math.max(MIN_MS, ms));
}

/** Days since J2000 (UT). */
export const j2000Days = (ms: number): number => (ms - Date.UTC(2000, 0, 1, 12)) / DAY_MS;
