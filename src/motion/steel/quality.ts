import { follow } from '../core/easing';

const SMOOTH = 1 / 60;

/**
 * Time between two frames that the screen itself allows. Measured while nothing heavy happens.
 * An iPhone in low power mode shows 30 frames per second. That is not a slow device, so the sharpness must not suffer.
 */
export class Cadence {
  private readonly samples: number[] = [];

  sample(elapsed: number): void {
    if (elapsed <= 0 || elapsed > 0.2) return;
    this.samples.push(elapsed);
    if (this.samples.length > 30) this.samples.shift();
  }

  /** Seconds for each frame, never less than 1/60. Ignores occasional long frames. */
  get interval(): number {
    if (this.samples.length < 8) return SMOOTH;
    const sorted = [...this.samples].sort((a, b) => a - b);
    return Math.max(SMOOTH, Math.min(1 / 24, sorted[Math.floor(sorted.length / 4)]));
  }

  /** Counts frames until `stop` is called, for the time before the loop runs. */
  watch(): () => void {
    let last = 0;
    let handle = 0;
    const tick = (now: number) => {
      if (last) this.sample((now - last) / 1000);
      last = now;
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }
}

/**
 * Resolution while something moves. A slow device calculates fewer pixels instead of stuttering.
 * As soon as the object stands still it is always drawn at full resolution.
 */
export class Quality {
  /** Part of the full resolution while something moves, 0.5 to 1. */
  moving: number;
  private average = SMOOTH;
  private changed = 0;
  private smoothSince = 0;
  private raised = false;

  constructor(
    private readonly cadence: Cadence,
    /** A fixed value from the address, for tests and comparisons. */
    private readonly fixed: number | null,
  ) {
    this.moving = fixed ?? 1;
  }

  get still(): number {
    return this.fixed ?? 1;
  }

  /** Call after every picture that was drawn while something moved. */
  measure(now: number, elapsed: number): void {
    if (this.fixed !== null) return;
    this.average = follow(this.average, Math.min(elapsed, 0.1), SMOOTH, 1.6);
    const slow = this.average / (this.cadence.interval / SMOOTH);
    if (slow > 0.019) this.smoothSince = now;
    if (now - this.changed <= 1.2) return;
    if (slow > 0.023 && this.moving > 0.5) {
      this.change(now, Math.max(0.5, this.moving * (slow > 0.031 ? 0.62 : 0.8)));
    } else if (this.moving < 1 && !this.raised && now - this.smoothSince > 6) {
      // one second chance, for a device that was only busy for a moment
      this.raised = true;
      this.change(now, Math.min(1, this.moving * 1.25));
    }
  }

  private change(now: number, value: number): void {
    this.moving = value;
    this.changed = now;
    this.smoothSince = now;
    this.average = this.cadence.interval;
  }
}
