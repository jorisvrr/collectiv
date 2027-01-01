import { clamp, follow, lerp } from '../core/easing';
import { flag } from '../core/dom';
import type { Frame, Scene, Stage } from '../core/scene';
import { createSpring, spring, type Spring } from '../core/spring';

type Card = {
  element: HTMLElement;
  index: number;
  turn: Spring;
  turned: boolean;
  /** Comes forward under the pointer. */
  lift: number;
  tiltX: number;
  tiltY: number;
  visible: boolean | null;
  shade: string;
};
type Drag = { x: number; from: number; last: number; time: number };

/** Cards further away than this angle are not drawn. */
const EDGE = 1.02;

/** Curved carousel, seen from the inside: cards at the edges come closer. */
export class Carousel implements Scene {
  private readonly cards: Card[];
  /** Position in cards, speed in cards per second. */
  private x = 0;
  private speed = 0;
  private target: number | null = null;
  private drag: Drag | null = null;
  private dragged = 0;
  private over: Card | null = null;
  private focused = false;
  private waitUntil = 0;
  private width = 1;
  private radius = 1;

  constructor(
    private readonly stage: Stage,
    private readonly ring: HTMLElement,
    cards: HTMLElement[],
    buttons: HTMLElement[],
  ) {
    const { signal, clock } = stage;
    this.cards = cards.map((element, index) => ({
      element,
      index,
      turn: createSpring(),
      turned: false,
      lift: 0,
      tiltX: 0,
      tiltY: 0,
      visible: null,
      shade: '',
    }));
    for (const card of this.cards) this.listen(card);
    for (const button of buttons)
      button.addEventListener('click', () => this.step(Number(button.dataset.direction)), { signal });

    ring.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button) return;
        this.drag = { x: e.clientX, from: this.x, last: e.clientX, time: performance.now() };
        this.dragged = 0;
        this.target = null;
      },
      { signal },
    );
    window.addEventListener('pointermove', (e) => this.move(e), { signal });
    const end = () => {
      if (!this.drag) return;
      this.drag = null;
      flag(ring, 'data-dragging', false);
      this.waitUntil = clock.now + 2.5;
    };
    window.addEventListener('pointerup', end, { signal });
    window.addEventListener('pointercancel', end, { signal });
    ring.addEventListener(
      'keydown',
      (e) => {
        const direction = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!direction) return;
        e.preventDefault();
        this.step(direction);
      },
      { signal },
    );
    ring.addEventListener('focusin', (e) => (this.focused = (e.target as Element).matches(':focus-visible')), {
      signal,
    });
    ring.addEventListener('focusout', () => (this.focused = false), { signal });
  }

  layout(): void {
    const { width, height, phone } = this.stage.view;
    const card = phone ? Math.min(width * 0.62, height * 0.36) : Math.min(width * 0.235, height * 0.455, 390);
    this.ring.style.setProperty('--card-width', `${card}px`);
    this.width = card * (phone ? 1.07 : 1.075);
    this.radius = phone ? card * 4.2 : Math.max(width * 0.86, card * 3.7);
  }

  update({ now, dt }: Frame): void {
    const { view } = this.stage;
    const box = this.ring.getBoundingClientRect();
    if (box.top > view.height || box.bottom < 0) return;
    if (this.target !== null) {
      this.x = view.reduced ? this.target : follow(this.x, this.target, dt, 5);
      if (Math.abs(this.x - this.target) < 0.002) this.target = null;
    } else if (!this.drag) {
      const waits =
        view.reduced || this.over || this.focused || now < this.waitUntil || this.cards.some((c) => c.turned);
      this.speed = follow(this.speed, waits ? 0 : 0.1, dt, Math.abs(this.speed) > 0.3 ? 2 : 3);
      this.x += this.speed * dt;
    }
    for (const card of this.cards) this.place(card, dt);
  }

  private listen(card: Card): void {
    const { signal, clock } = this.stage;
    const { element } = card;
    element.addEventListener(
      'click',
      () => {
        if (this.dragged > 6) return;
        const turned = !card.turned;
        for (const other of this.cards) other.turned = false;
        card.turned = turned;
        this.waitUntil = clock.now + 8;
      },
      { signal },
    );
    element.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (this.over = card), { signal });
    element.addEventListener('pointerleave', () => this.over === card && (this.over = null), { signal });
    element.addEventListener('focus', () => element.matches(':focus-visible') && this.go(card.index), { signal });
  }

  private step(direction: number): void {
    this.go(Math.round(this.target ?? this.x) + direction);
  }

  private go(index: number): void {
    this.target = this.x + this.wrap(index - this.x);
    this.speed = 0;
    this.waitUntil = this.stage.clock.now + 6;
  }

  /** The shortest distance around the ring. */
  private wrap(distance: number): number {
    const n = this.cards.length;
    return ((((distance + n / 2) % n) + n) % n) - n / 2;
  }

  private move(e: PointerEvent): void {
    const { drag } = this;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    this.dragged = Math.max(this.dragged, Math.abs(dx));
    if (this.dragged <= 6) return;
    flag(this.ring, 'data-dragging', true);
    const time = performance.now();
    const speed = -(e.clientX - drag.last) / this.width / Math.max(0.004, (time - drag.time) / 1000);
    this.speed = lerp(this.speed, speed, 0.4);
    drag.last = e.clientX;
    drag.time = time;
    this.x = drag.from - dx / this.width;
  }

  private place(card: Card, dt: number): void {
    const { view, pointer } = this.stage;
    const { element } = card;
    const { style } = element;
    const distance = this.wrap(card.index - this.x);
    const angle = (distance * this.width) / this.radius;
    const visible = Math.abs(angle) < EDGE;
    if (visible !== card.visible) {
      card.visible = visible;
      style.visibility = visible ? 'visible' : 'hidden';
    }
    if (!visible) return;

    const over = this.over === card && !this.drag;
    card.lift = follow(card.lift, over || card.turned ? 1 : 0, dt, 7);
    let px = 0;
    let py = 0;
    if (over && pointer.active) {
      const box = element.getBoundingClientRect();
      px = clamp(((pointer.x - box.left) / box.width) * 2 - 1, -1, 1);
      py = clamp(((pointer.y - box.top) / box.height) * 2 - 1, -1, 1);
    }
    card.tiltX = follow(card.tiltX, px, dt, 6);
    card.tiltY = follow(card.tiltY, py, dt, 6);
    const turned = card.turned ? 1 : 0;
    if (view.reduced) card.turn.x = turned;
    else spring(card.turn, turned, dt, 52, 9.5);

    const lean = clamp(this.speed * 0.06, -0.2, 0.2);
    const x = this.radius * Math.sin(angle);
    const y = Math.sin(card.index * 2.4) * (view.phone ? 5 : 11);
    const z =
      this.radius * (1 - Math.cos(angle)) * 0.92 +
      card.lift * 46 -
      (view.phone ? 30 : 60) +
      Math.sin(clamp(card.turn.x) * Math.PI) * 120;
    const turn = -angle * 0.96 - lean + card.tiltX * 0.2 + card.turn.x * Math.PI;
    style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(1)}px,${z.toFixed(2)}px) rotateY(${turn.toFixed(4)}rad) rotateX(${(-card.tiltY * 0.13).toFixed(4)}rad)`;
    style.zIndex = String(Math.round(200 + Math.abs(distance) * 8 + (card.lift > 0.05 ? 90 : 0)));
    const shade = (0.62 + 0.38 * Math.max(Math.cos(angle * 1.1), card.lift)).toFixed(2);
    if (card.shade === shade) return;
    card.shade = shade;
    style.filter = shade === '1.00' ? 'none' : `brightness(${shade})`;
  }
}
