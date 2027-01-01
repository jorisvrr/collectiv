import type { Pointer } from './pointer';
import type { TextMetrics } from './text-metrics';
import type { Viewport } from './viewport';

/** The clock of the page. The loop sets it at the start of every frame. */
export interface Frame {
  /** Seconds on the clock of the loop. */
  now: number;
  /** Time step in seconds, limited by the loop. */
  dt: number;
}

export interface Scene {
  /** Measures everything: after loading and after a change of size. */
  layout?(): void;
  /** Once per frame. Writes styles directly, never through React state. */
  update?(frame: Frame): void;
  /** Removes created elements, observers and anything that does not listen to the signal. */
  dispose?(): void;
}

/** What every scene receives. */
export interface Stage {
  root: HTMLElement;
  clock: Readonly<Frame>;
  view: Viewport;
  pointer: Pointer;
  text: TextMetrics;
  /** Ends all event listeners at once when the page is left. */
  signal: AbortSignal;
}
