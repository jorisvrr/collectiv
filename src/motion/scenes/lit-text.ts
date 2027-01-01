import { clamp, follow, io2, lerp } from '../core/easing';
import type { Frame, Scene, Stage } from '../core/scene';

type LitWord = { element: HTMLElement; at: number; level: number };

/** Number of letters over which the light fades in. About five words change at the same time. */
const SOFTNESS = 34;

/** A text that goes from dark grey to white, word by word, and back again. */
export class LitText implements Scene {
  private readonly words: LitWord[] = [];
  /** A word takes as much of the scroll as it has letters, so the light moves at reading speed. */
  private letters = 0;
  private top = 0;
  private length = 1;
  private progress = 0;
  private drawn = -1;

  constructor(
    private readonly stage: Stage,
    private readonly section: HTMLElement,
    words: HTMLElement[],
  ) {
    for (const element of words) {
      this.words.push({ element, at: this.letters, level: -1 });
      this.letters += (element.textContent?.length ?? 0) + 1;
    }
  }

  layout(): void {
    const { view } = this.stage;
    this.top = view.top(this.section);
    this.length = this.section.offsetHeight - view.height;
  }

  update({ dt }: Frame): void {
    const { y, height, reduced } = this.stage.view;
    if (reduced) return;
    const to = clamp((y - this.top + height * 0.3) / (this.length * 0.84 + height * 0.3));
    const far = y < this.top - height * 1.2 || y > this.top + this.length + height * 1.2;
    this.progress = far || Math.abs(to - this.progress) < 0.0003 ? to : follow(this.progress, to, dt, 7);
    if (this.progress === this.drawn) return;
    this.drawn = this.progress;
    const x = this.progress * (this.letters + SOFTNESS);
    for (const word of this.words) {
      const level = Math.round(lerp(60, 237, io2((x - word.at) / SOFTNESS)));
      if (word.level === level) continue;
      word.level = level;
      word.element.style.color = `rgb(${level},${level},${level - 2})`;
    }
  }
}
