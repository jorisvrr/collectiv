import { clamp, QUARTER, settle } from '../core/easing';
import { part } from '../core/dom';
import type { Frame, Scene, Stage } from '../core/scene';
import type { Story } from '../core/story';

/** Shortest duration of the counter, and of the growth of the object after it, in seconds. */
const SHORTEST = 1.9;
const SHORTEST_REDUCED = 0.2;
const GROWTH = 1.25;

/** Counts from 000 to 100 with the real progress of loading. At 100 the small object grows into the hero, without a fade. */
export class Opening implements Scene {
  private readonly name: HTMLElement;
  private readonly counter: HTMLElement;
  private readonly text: string;
  private letters: HTMLElement[] = [];
  private real = 0;
  private progress = 0;
  private open = false;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    element: HTMLElement,
    private readonly opened: () => void,
  ) {
    this.name = part(element, 'count-name');
    this.counter = part(element, 'count-number');
    this.text = this.name.textContent ?? '';
  }

  /** A part of the loading is complete. Progress never goes back. */
  reach(progress: number): void {
    this.real = Math.max(this.real, progress);
  }

  /** Right before the first frame. Splits the name into letters that turn into place. */
  begin(): void {
    this.letters = [...this.text].map((character) => {
      const letter = document.createElement('s');
      letter.textContent = character;
      return letter;
    });
    this.name.replaceChildren(...this.letters);
  }

  update({ dt }: Frame): void {
    const { story } = this;
    const { reduced } = this.stage.view;
    if (this.open) {
      if (story.grow < 1) story.grow = reduced ? 1 : Math.min(1, story.grow + dt / GROWTH);
      return;
    }
    this.progress = Math.min(this.real, this.progress + dt / (reduced ? SHORTEST_REDUCED : SHORTEST));
    this.counter.textContent = String(Math.round(this.progress * 100)).padStart(3, '0');
    story.load = reduced ? 1 : this.progress;
    this.letters.forEach((letter, i) => {
      const t = (this.progress * 10.5 - i) / 1.5;
      letter.style.opacity = String(clamp(t * 3));
      letter.style.transform = `perspective(200px) rotateY(${((1 - settle(t)) * QUARTER).toFixed(3)}rad)`;
    });
    if (this.progress < 1) return;
    story.load = 1;
    this.open = true;
    this.opened();
  }

  dispose(): void {
    this.name.textContent = this.text;
  }
}
