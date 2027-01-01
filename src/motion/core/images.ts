import type { Scene, Stage } from './scene';

/** Distance in screens at which images start to load. */
const AHEAD = 3;

type Waiting = { image: HTMLImageElement; section: HTMLElement | null; top: number; bottom: number };

/**
 * Loads the images before they come into view. The timeline moves sideways, so the browser cannot foresee that by itself:
 * its images belong to the scroll position of their section and not to their place on the screen.
 */
export class ImageLoader implements Scene {
  private waiting: Waiting[];
  private handle = 0;

  constructor(private readonly stage: Stage) {
    this.waiting = [...stage.root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')].map((image) => ({
      image,
      section: image.closest('section'),
      top: 0,
      bottom: 0,
    }));
  }

  layout(): void {
    for (const item of this.waiting) {
      if (!item.section) continue;
      item.top = this.stage.view.top(item.section);
      item.bottom = item.top + item.section.offsetHeight;
    }
  }

  update(): void {
    this.near(this.stage.view.y);
  }

  /** Also called before a jump to another part of the page. */
  near(y: number): void {
    if (!this.waiting.length) return;
    const { height } = this.stage.view;
    this.waiting = this.waiting.filter(({ image, top, bottom }) => {
      if (top > y + height * (1 + AHEAD) || bottom < y - height * AHEAD) return true;
      image.loading = 'eager';
      return false;
    });
  }

  /** Everything that is left, one by one while the page has nothing else to do. */
  rest(): void {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData || this.stage.signal.aborted) return;
    this.handle = whenIdle(() => {
      const item = this.waiting.shift();
      if (!item) return;
      item.image.loading = 'eager';
      void item.image
        .decode()
        .catch(() => undefined)
        .then(() => this.rest());
    });
  }

  dispose(): void {
    cancelIdle(this.handle);
  }
}

/* Safari has no requestIdleCallback */
const supported = typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function';
const whenIdle = (run: () => void): number =>
  supported ? window.requestIdleCallback(run, { timeout: 2000 }) : window.setTimeout(run, 200);
const cancelIdle = (handle: number): void => {
  if (supported) window.cancelIdleCallback(handle);
  else window.clearTimeout(handle);
};
