import { io } from './easing';
import type { Frame, Scene, Stage } from './scene';

type Label = { element: HTMLElement; letters: HTMLElement[]; start: number; turning: boolean };

/** Small capitals: the letters turn like the plates when they appear and when the pointer enters. */
export class Labels implements Scene {
  private readonly labels: Label[];
  private readonly clock: Readonly<Frame>;

  constructor({ root, view, clock, signal }: Stage) {
    this.clock = clock;
    this.labels = [...root.querySelectorAll<HTMLElement>('[data-label]')].map((element) => ({
      element,
      letters: [...element.querySelectorAll<HTMLElement>('[data-letter]')],
      start: -9,
      turning: false,
    }));
    if (view.reduced) return;
    for (const label of this.labels)
      label.element.addEventListener(
        'pointerenter',
        () => {
          if (clock.now - label.start > 0.8) label.start = clock.now;
        },
        { signal },
      );
  }

  turn(element: Element, delay = 0): void {
    const label = this.labels.find((l) => l.element === element);
    if (label) label.start = this.clock.now + delay;
  }

  update({ now }: Frame): void {
    for (const label of this.labels) {
      const t = now - label.start;
      if (t < 0 || t > 1.6) {
        if (label.turning) {
          label.turning = false;
          for (const letter of label.letters) letter.style.transform = '';
        }
        continue;
      }
      label.turning = true;
      label.letters.forEach((letter, j) => {
        letter.style.transform = `perspective(300px) rotateY(${(Math.PI * 2 * io((t - j * 0.03) / 0.72)).toFixed(3)}rad)`;
      });
    }
  }
}
