import { random } from '../core/easing';
import type { Stage } from '../core/scene';

/** The search field of 1998. It types three examples by itself until somebody clicks. Nothing is sent. */
export class SearchDemo {
  private example = 0;
  private typed = 0;
  private pause = 0;
  private used = false;

  constructor(
    private readonly stage: Stage,
    private readonly field: HTMLInputElement,
    private readonly examples: string[],
  ) {
    if (stage.view.reduced) field.value = examples[0] ?? ''; // nothing moves by itself
    field.addEventListener(
      'focus',
      () => {
        if (!this.used) field.value = '';
        this.used = true;
      },
      { signal: stage.signal },
    );
  }

  show(arrival: number): void {
    if (this.used || this.stage.view.reduced || arrival <= 0.5 || !this.examples.length) return;
    this.pause -= this.stage.clock.dt;
    if (this.pause >= 0) return;
    const text = this.examples[this.example];
    if (this.typed < text.length) {
      this.field.value = text.slice(0, ++this.typed);
      this.pause = this.typed === text.length ? 2.2 : 0.07 + random(this.typed + this.example) * 0.08;
    } else {
      this.typed = 0;
      this.example = (this.example + 1) % this.examples.length;
      this.field.value = '';
      this.pause = 0.5;
    }
  }
}
