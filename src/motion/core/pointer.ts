import type { Frame } from './scene';

const AWAY = -9999;

/** Position of the mouse or finger. Scenes read it once per frame. */
export class Pointer {
  x = AWAY;
  y = AWAY;
  active = false;
  /** Time of the last movement, on the clock of the loop. */
  moved = -9;

  constructor(
    private readonly clock: Readonly<Frame>,
    signal: AbortSignal,
  ) {
    const passive = { passive: true, signal };
    window.addEventListener('pointermove', (e) => this.set(e.clientX, e.clientY), passive);
    window.addEventListener(
      'touchmove',
      (e) => {
        const touch = e.touches[0];
        if (touch) this.set(touch.clientX, touch.clientY);
      },
      passive,
    );
    window.addEventListener('touchend', () => (this.active = false), passive);
    document.documentElement.addEventListener('pointerleave', () => (this.active = false), { signal });
  }

  private set(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.active = true;
    this.moved = this.clock.now;
  }
}
