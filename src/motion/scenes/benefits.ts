import { clamp } from '../core/easing';
import { flag } from '../core/dom';
import type { Scene, Stage } from '../core/scene';
import type { Story } from '../core/story';

/** Four benefits. The scroll position decides which one is open; a click scrolls to its part, so both always agree. */
export class Benefits implements Scene {
  private top = 0;
  private length = 1;
  private shown = -1;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly section: HTMLElement,
    private readonly items: HTMLElement[],
  ) {
    const { view, signal } = stage;
    items.forEach((item, i) => {
      const button = item.querySelector('button');
      if (view.reduced)
        button?.setAttribute('aria-expanded', 'true'); // all texts are open
      else
        button?.addEventListener(
          'click',
          () => view.scrollTo(this.top + (this.length * (i + 0.5)) / items.length, 'smooth'),
          { signal },
        );
    });
  }

  layout(): void {
    const { view } = this.stage;
    this.top = view.top(this.section);
    this.length = this.section.offsetHeight - view.height;
  }

  update(): void {
    const { view } = this.stage;
    if (view.reduced) return;
    const last = this.items.length - 1;
    const active = clamp(Math.floor(((view.y - this.top) / this.length) * this.items.length), 0, last);
    if (active === this.shown) return;
    this.shown = active;
    this.story.benefit = active;
    this.items.forEach((item, i) => {
      flag(item, 'data-open', i === active);
      item.querySelector('button')?.setAttribute('aria-expanded', String(i === active));
    });
  }
}
