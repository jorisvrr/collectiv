import { clamp, io, QUARTER, settle } from '../core/easing';

/**
 * Vandaag, the last moment on the line. It lies above the object, so the plates pass behind the text.
 * The next scene takes over some of its words.
 */
export class Today {
  /** Words that stay on the screen and grow into the large text. Set by that scene. */
  readonly kept = new Set<HTMLElement>();
  private visible: boolean | null = null;
  private drawn = '';

  constructor(
    readonly element: HTMLElement,
    private readonly letters: HTMLElement[],
    readonly words: HTMLElement[],
  ) {}

  /** Draw again after the kept words have changed. */
  invalidate(): void {
    this.drawn = '';
  }

  /** x: place on the screen. arrival: 0 to 1. handover: progress of the large text. */
  show(x: number, arrival: number, handover: number): void {
    const { style } = this.element;
    const visible = arrival > 0 && handover < 1.2;
    if (visible !== this.visible) {
      this.visible = visible;
      style.visibility = visible ? 'visible' : 'hidden';
    }
    if (!visible) return;
    style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    const state = arrival.toFixed(3) + handover.toFixed(3);
    if (state === this.drawn) return;
    this.drawn = state;

    this.letters.forEach((letter, j) => {
      const t = (arrival - 0.25 - j * 0.05) / 0.5;
      const leave = io((handover - 0.12 - j * 0.035) / 0.5);
      const turn = leave > 0 ? -leave * QUARTER : t >= 1 ? 0 : (1 - settle(t)) * QUARTER;
      letter.style.transform = turn ? `perspective(400px) rotateY(${turn.toFixed(3)}rad)` : '';
      letter.style.opacity = String(clamp(t * 6) * (1 - io((leave - 0.5) * 2)));
    });
    const last = this.words.length - 1;
    this.words.forEach((word, j) => {
      const appear = io((arrival - 0.4 - (j / last) * 0.25) / 0.35);
      const opacity = this.kept.has(word)
        ? handover > 0
          ? 0
          : appear
        : appear * (1 - io((handover - (j / last) * 0.22) / 0.42));
      word.style.opacity = String(opacity);
    });
  }
}
