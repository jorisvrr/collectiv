/** The phone layout of the scripts. Both conditions are needed, otherwise a phone in landscape breaks. */
export const isPhoneLayout = (width: number, height: number): boolean => width <= 820 && width < height * 1.1;

/**
 * Size of the page and the scroll position. This is the only place that reads and changes the scroll position,
 * so a scroll library could be added later without touching a scene.
 */
export class Viewport {
  width = 0;
  /** Visible height with the browser bar open (100svh). It stays the same while the bar moves. */
  height = 0;
  phone = false;
  /** Scale of the compositions: 1 at 1600 x 900. */
  unit = 1;
  /** Scroll position of the current frame. */
  y = 0;

  constructor(readonly reduced: boolean) {}

  measure(): void {
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;top:0;width:100vw;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    this.width = document.documentElement.clientWidth;
    this.height = probe.offsetHeight;
    probe.remove();
    this.phone = isPhoneLayout(this.width, this.height);
    this.unit = Math.min(this.width / 1600, this.height / 900);
  }

  read(): void {
    this.y = Math.max(0, window.scrollY);
  }

  scrollTo(y: number, behavior: ScrollBehavior = 'instant'): void {
    window.scrollTo({ top: y, behavior });
  }

  /** Distance of an element from the top of the page, without transforms. */
  top(element: HTMLElement): number {
    let y = 0;
    for (let e: Element | null = element; e instanceof HTMLElement; e = e.offsetParent) y += e.offsetTop;
    return y;
  }

  /** Device pixels for each CSS pixel, at most two. */
  get ratio(): number {
    return Math.min(window.devicePixelRatio || 1, 2);
  }
}
