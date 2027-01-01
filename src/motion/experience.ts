import { part, parts } from './core/dom';
import { ImageLoader } from './core/images';
import { Labels } from './core/labels';
import { Loop } from './core/loop';
import { Place } from './core/place';
import { Pointer } from './core/pointer';
import type { Frame, Scene, Stage } from './core/scene';
import { PLATES, Story } from './core/story';
import { TextMetrics } from './core/text-metrics';
import { Viewport } from './core/viewport';
import { Benefits } from './scenes/benefits';
import { Carousel } from './scenes/carousel';
import { Hero } from './scenes/hero';
import { LargeText } from './scenes/large-text';
import { LitText } from './scenes/lit-text';
import { Members } from './scenes/members';
import { Navigation } from './scenes/navigation';
import { Opening } from './scenes/opening';
import { SignatureReveal } from './scenes/signature';
import { SteelObject } from './scenes/steel-object';
import { Timeline } from './scenes/timeline';
import { Today } from './scenes/today';
import { Wordmark } from './scenes/wordmark';
import { Cadence, Quality } from './steel/quality';
import { SteelSurface } from './steel/surface';

export interface ExperienceOptions {
  /** Everything stays in the normal flow and nothing moves by itself. */
  reduced: boolean;
  /** Ends everything: listeners, loop, observers and the graphics context. */
  signal: AbortSignal;
  /** Something went wrong after the start. The caller shows the static page. */
  failed: (error: unknown) => void;
}

/** Longest time that the counter waits for pictures. */
const PICTURE_LIMIT = 6000;
const RESIZE_DELAY = 120;

declare global {
  interface Window {
    /** Hook for the picture comparison: starts the averaging of the object again. Only with ?q or ?debug in the address. */
    __redraw?: () => void;
  }
}

/**
 * Starts all movement on the page: loads the font and the object, counts to 100 and then runs one loop for everything.
 * The scenes find their elements in the markup, and write styles directly. React does not render again.
 */
export const startExperience = async (root: HTMLElement, options: ExperienceOptions): Promise<void> => {
  const { reduced, signal, failed } = options;
  const html = document.documentElement;
  const query = new URLSearchParams(window.location.search);
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all(['300 40px', '480 12px', '700 40px'].map((font) => document.fonts.load(`${font} ${family}`)));
  if (signal.aborted) return;

  const clock: Frame = { now: performance.now() / 1000, dt: 0.016 };
  const view = new Viewport(reduced);
  const stage: Stage = {
    root,
    clock,
    view,
    pointer: new Pointer(clock, signal),
    text: new TextMetrics(family),
    signal,
  };
  window.history.scrollRestoration = 'manual';
  if (!window.location.hash) view.scrollTo(0);

  const section = (id: string) => root.querySelector<HTMLElement>(`#${id}`);
  const required = (id: string) => {
    const element = section(id);
    if (!element) throw new Error(`The page has no section #${id}`);
    return element;
  };

  const story = new Story();
  const labels = new Labels(stage);
  const images = new ImageLoader(stage);
  const scenes: Scene[] = [];
  const add = <T extends Scene>(scene: T): T => {
    scenes.push(scene);
    return scene;
  };

  /* The object is measured first and drawn last */
  const cadence = new Cadence();
  const fixed = query.get('q');
  const quality = new Quality(cadence, fixed === null ? null : Number(fixed) || 1);
  let object: SteelObject | null = null;
  const surface = new SteelSurface(root, signal, query.has('nogl'), () => object?.redraw());

  /* Order of the scenes is part of the movement: a scene may read what an earlier one decided in the same frame */
  const hero = add(new Hero(stage, story, required('begin'), part(root, 'introduction')));
  const todayElement = part(root, 'today');
  const today = reduced
    ? null
    : new Today(todayElement, parts(todayElement, 'today-letter'), parts(todayElement, 'today-word'));
  const timeline = add(new Timeline(stage, story, required('tijdlijn'), hero, today));
  if (today) add(new LargeText(stage, story, required('woorden'), timeline, today));
  const cards = root.querySelector<HTMLElement>('#kaartjes');
  if (cards) add(new Members(stage, cards, parts(cards, 'member')));
  const news = section('nieuws');
  if (news) add(new Carousel(stage, part(news, 'ring'), parts(news, 'news-card'), parts(news, 'news-step')));
  const membership = required('lidmaatschap');
  const invitation = required('kennismaken');
  add(new Navigation(stage, hero, labels, (y) => images.near(y)));
  const situation = section('zo');
  if (situation && !reduced) add(new LitText(stage, situation, parts(situation, 'lit-word')));
  add(new Benefits(stage, story, membership, parts(membership, 'benefit')));
  const signature = root.querySelector<HTMLElement>('[data-part="signature"]');
  if (signature) add(new SignatureReveal(signature));
  add(new Wordmark(stage, part<HTMLCanvasElement>(root, 'wordmark')));
  add(labels);
  add(images);
  const steel = (object = new SteelObject(
    stage,
    story,
    surface,
    quality,
    cadence,
    hero,
    timeline,
    membership,
    invitation,
  ));
  part(invitation, 'open-form').addEventListener(
    'click',
    () => {
      for (let plate = 0; plate < PLATES; plate++) story.turnPlate(plate, plate % 2 ? 1 : -1);
    },
    { signal },
  );

  const opening = new Opening(stage, story, part(root, 'count'), () => {
    html.classList.remove('loading');
    root.querySelectorAll('[data-entrance]').forEach((element, i) => labels.turn(element, 0.12 + i * 0.05));
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) view.scrollTo(view.top(target));
    images.rest();
  });

  const place = new Place(stage, [...root.querySelectorAll<HTMLElement>('main > section, footer')]);
  const measure = () => {
    view.measure();
    steel.layout();
    for (const scene of scenes) scene.layout?.();
    place.restore();
  };
  const loop = new Loop((now, dt, elapsed) => {
    try {
      clock.now = now;
      clock.dt = dt;
      view.read();
      opening.update(clock);
      for (const scene of scenes) scene.update?.(clock);
      steel.update(clock, elapsed);
    } catch (error) {
      loop.stop();
      failed(error);
    }
  });
  signal.addEventListener(
    'abort',
    () => {
      loop.stop();
      opening.dispose();
      for (const scene of scenes) scene.dispose?.();
      delete window.__redraw;
    },
    { once: true },
  );

  measure();
  opening.reach(0.22);
  const unwatch = cadence.watch();
  signal.addEventListener('abort', unwatch, { once: true });
  const live = await surface.build();
  unwatch();
  if (signal.aborted) return;
  opening.reach(0.7);
  const waitFor = live ? [] : [surface.still];
  void Promise.all(waitFor.map((image) => image.decode().catch(() => undefined))).then(() => opening.reach(1));
  const limit = setTimeout(() => opening.reach(1), PICTURE_LIMIT);
  signal.addEventListener('abort', () => clearTimeout(limit), { once: true });

  let width = window.innerWidth;
  let timer: ReturnType<typeof setTimeout> | undefined;
  window.addEventListener(
    'resize',
    () => {
      // on a phone the height changes constantly because of the browser bar
      if (view.phone && window.innerWidth === width) return;
      width = window.innerWidth;
      place.keep();
      clearTimeout(timer);
      timer = setTimeout(measure, RESIZE_DELAY);
    },
    { signal },
  );
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  document.addEventListener(
    'visibilitychange',
    () => (document.visibilityState === 'hidden' ? loop.stop() : loop.start()),
    { signal },
  );

  if (query.has('q') || query.has('debug')) window.__redraw = () => steel.redraw();
  if (query.has('debug')) {
    const { DebugPanel } = await import('./debug-panel');
    add(new DebugPanel(stage, surface, quality));
  }
  if (signal.aborted) return;
  opening.begin();
  loop.start();
};
