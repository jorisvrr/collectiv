import { clamp } from '../core/easing';
import { flag } from '../core/dom';
import type { Scene, Stage } from '../core/scene';

/**
 * Example businesses. A card consists of seven plates that turn over one by one,
 * and the card of the business it works with responds.
 */
export class Members implements Scene {
  private open = -1;

  constructor(
    stage: Stage,
    private readonly container: HTMLElement,
    private readonly cards: HTMLElement[],
  ) {
    const { signal } = stage;
    cards.forEach((card, i) => {
      card.addEventListener(
        'pointerenter',
        (e) => {
          if (e.pointerType !== 'mouse') return;
          this.turnFrom(card, e.clientX);
          this.show(i);
        },
        { signal },
      );
      card.addEventListener(
        'pointerleave',
        (e) => {
          if (e.pointerType !== 'mouse') return;
          this.turnFrom(card, e.clientX);
          this.show(-1);
        },
        { signal },
      );
      card.addEventListener(
        'click',
        (e) => {
          if ((e as PointerEvent).pointerType === 'mouse') return; // the mouse has already opened it
          if (e.clientX) this.turnFrom(card, e.clientX);
          this.show(this.open === i ? -1 : i);
        },
        { signal },
      );
    });
    window.addEventListener('keydown', (e) => e.key === 'Escape' && this.show(-1), { signal });
  }

  layout(): void {
    for (const card of this.cards) card.style.setProperty('--card-width', `${card.clientWidth}px`);
  }

  /** The plate nearest to the pointer turns first. */
  private turnFrom(card: HTMLElement, x: number): void {
    const box = card.getBoundingClientRect();
    const plates = [...card.children] as HTMLElement[];
    const at = clamp((x - box.left) / box.width) * (plates.length - 1);
    plates.forEach((plate, k) => plate.style.setProperty('--wait', Math.abs(k - at).toFixed(2)));
  }

  private show(index: number): void {
    this.open = index;
    const partner = this.cards[index]?.dataset.partner;
    flag(this.container, 'data-active', index >= 0);
    this.cards.forEach((card, i) => {
      card.setAttribute('aria-expanded', String(i === index));
      flag(card, 'data-responds', Boolean(partner) && card.dataset.id === partner);
    });
  }
}
