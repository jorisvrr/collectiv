import { flag } from '../core/dom';
import type { Scene } from '../core/scene';

/** Writes the signature once, as soon as most of it is on the screen. The stylesheet draws the strokes. */
export class SignatureReveal implements Scene {
  private readonly observer: IntersectionObserver;

  constructor(element: HTMLElement) {
    this.observer = new IntersectionObserver(
      (entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        flag(element, 'data-written', true);
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    this.observer.observe(element);
  }

  dispose(): void {
    this.observer.disconnect();
  }
}
