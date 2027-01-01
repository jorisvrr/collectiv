import { flag, part } from '../core/dom';
import type { Labels } from '../core/labels';
import type { Scene, Stage } from '../core/scene';
import type { Hero } from './hero';

const FADE = 300;
const HOLD = 160;

/** Menu, links within the page and the button that appears after the hero. */
export class Navigation implements Scene {
  private readonly menu: HTMLElement;
  private readonly sheet: HTMLElement;
  private readonly curtain: HTMLElement;
  private readonly invite: HTMLElement;
  private past: boolean | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private readonly stage: Stage,
    private readonly hero: Hero,
    labels: Labels,
    /** Loads the images around the destination before the page appears there. */
    private readonly arrive: (y: number) => void,
  ) {
    const { root, signal } = stage;
    this.menu = part(root, 'menu');
    this.sheet = part(root, 'sheet');
    this.curtain = part(root, 'curtain');
    this.invite = part(root, 'invite');
    this.menu.addEventListener(
      'click',
      () => {
        this.toggle(this.sheet.hidden);
        labels.turn(this.menu);
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape' || this.sheet.hidden) return;
        this.toggle(false);
        this.menu.focus();
      },
      { signal },
    );
    root.addEventListener('click', (e) => this.follow(e), { signal });
    signal.addEventListener('abort', () => this.timers.forEach(clearTimeout), { once: true });
  }

  layout(): void {
    const width = this.invite.offsetWidth;
    if (width) document.documentElement.style.setProperty('--invite-width', `${width + 24}px`);
    this.past = null;
  }

  update(): void {
    const { y, height, reduced } = this.stage.view;
    const past = reduced ? y > height * 0.6 : y > this.hero.end - height * 0.1;
    if (past === this.past) return;
    this.past = past;
    flag(this.stage.root, 'data-past', past);
  }

  private toggle(open: boolean): void {
    this.sheet.hidden = !open;
    this.menu.setAttribute('aria-expanded', String(open));
  }

  /** Short distances scroll. Long distances fade for a moment instead of racing through every animation. */
  private follow(e: MouseEvent): void {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    this.toggle(false);
    const { view } = this.stage;
    const y = Math.round(view.top(target) + (target.id === 'nieuws' ? view.height * 0.04 : 0));
    const focus = () => {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.style.outline = 'none';
    };
    this.arrive(y);
    if (view.reduced || Math.abs(y - window.scrollY) <= view.height * 1.6) {
      view.scrollTo(y, view.reduced ? 'auto' : 'smooth');
      focus();
      return;
    }
    flag(this.curtain, 'data-closed', true);
    this.after(FADE, () => {
      view.scrollTo(y);
      focus();
      this.after(HOLD, () => flag(this.curtain, 'data-closed', false));
    });
  }

  private after(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }
}
