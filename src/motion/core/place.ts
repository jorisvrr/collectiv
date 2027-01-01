import type { Stage } from './scene';

/**
 * Remembers which part of the page is on the screen. Somebody who turns a phone or changes a window keeps reading at
 * the same place, although almost every section gets another height.
 */
export class Place {
  private tops: number[] = [];
  private heights: number[] = [];
  private kept: { index: number; part: number; pinned: boolean } | null = null;

  constructor(
    private readonly stage: Stage,
    private readonly sections: HTMLElement[],
  ) {
    // the page also changes when the form or a question opens
    const observer = new ResizeObserver(() => !this.kept && this.measure());
    observer.observe(stage.root);
    stage.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }

  measure(): void {
    this.tops = this.sections.map((section) => this.stage.view.top(section));
    this.heights = this.sections.map((section) => section.offsetHeight);
  }

  /** Call when the size starts to change, before anything is measured again. */
  keep(): void {
    if (this.kept || !this.tops.length) return;
    const { y, height } = this.stage.view;
    const middle = y + height / 2;
    const index = Math.max(
      0,
      this.tops.findLastIndex((top) => top <= middle),
    );
    const scrolled = (y - this.tops[index]) / (this.heights[index] - height);
    // in a section that stays on the screen the progress counts, elsewhere what stands in the middle
    const pinned = this.heights[index] > height * 1.5 && scrolled >= 0 && scrolled <= 1;
    this.kept = { index, pinned, part: pinned ? scrolled : (middle - this.tops[index]) / this.heights[index] };
  }

  /** Call after everything is measured. */
  restore(): void {
    const { kept } = this;
    this.kept = null;
    this.measure();
    if (!kept) return;
    const { view } = this.stage;
    const top = this.tops[kept.index];
    const height = this.heights[kept.index];
    view.scrollTo(kept.pinned ? top + kept.part * (height - view.height) : top + kept.part * height - view.height / 2);
  }
}
