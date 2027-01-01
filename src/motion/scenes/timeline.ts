import { clamp, follow, io, lerp, QUARTER, settle } from '../core/easing';
import { flag, part, parts } from '../core/dom';
import type { Frame, Scene, Stage } from '../core/scene';
import { PLATES, type Story } from '../core/story';
import { baseSize, fromMiddle, type Pose } from '../steel/poses';
import { plateStart, plateThickness } from '../steel/scene';
import type { PlatePlacement } from '../steel/types';
import { Bars } from './bars';
import { Dial } from './dial';
import { END, type Hero } from './hero';
import { Rail } from './rail';
import { Rule } from './rule';
import { SearchDemo } from './search-demo';
import type { Today } from './today';

/** Width of each gap between two moments, as a multiple of the normal gap. */
const GAPS = [1, 1, 1, 1, 1.1, 1.25];

type Moment = {
  element: HTMLElement;
  letters: HTMLElement[];
  text: HTMLElement;
  figure: HTMLElement;
  /** Place on the rail. */
  x: number;
  /** How far it has arrived, as last drawn. */
  arrival: number;
};
type BarField = { bars: Bars; moment: Moment };

/**
 * Horizontal timeline. The seven plates of the object are the seven moments; at Vandaag they come together again.
 */
export class Timeline implements Scene {
  top = 0;
  rail!: Rail;
  /** Resting place of Vandaag from the left edge. */
  rest = 0;
  /** Unit of scrolling, shared with the large text. */
  unit = 0;

  private readonly container: HTMLElement;
  private readonly track: HTMLElement;
  private readonly moments: Moment[];
  private readonly rule: Rule;
  private readonly dials: { dial: Dial; moment: Moment }[];
  private readonly searches: { search: SearchDemo; moment: Moment }[];
  private fields: BarField[] = [];
  /** Followed scroll position inside the section, and the distance the rail has travelled. */
  private scrolled = 0;
  private travelled = 0;
  private plateSize = 0;
  private todayX = 0;
  private gatherX = 0;
  private gatherY = 0;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly section: HTMLElement,
    private readonly hero: Hero,
    /** Null with reduced motion: the row then ends with a Vandaag of its own. */
    private readonly today: Today | null,
  ) {
    this.container = part(section, 'timeline-stage');
    this.track = part(section, 'rail');
    this.rule = new Rule(stage, part<HTMLCanvasElement>(section, 'rule'));
    this.moments = parts(section, 'moment').map((element) => ({
      element,
      letters: [...element.querySelectorAll<HTMLElement>('h3 [data-letter]')],
      text: part(element, 'moment-text'),
      figure: part(element, 'moment-figure'),
      x: 0,
      arrival: -1,
    }));
    if (this.moments.length !== PLATES) throw new Error('The timeline needs one moment for each plate');
    const within = (name: string) =>
      this.moments.flatMap((moment) => parts(moment.element, name).map((element) => ({ element, moment })));
    this.dials = within('dial').map(({ element, moment }) => ({
      dial: new Dial(stage, element as HTMLCanvasElement),
      moment,
    }));
    this.searches = within('search').map(({ element, moment }) => ({
      search: new SearchDemo(
        stage,
        element as HTMLInputElement,
        (element.dataset.examples ?? '').split('|').filter(Boolean),
      ),
      moment,
    }));
    if (stage.view.reduced)
      this.container.tabIndex = 0; // the row can be scrolled with the arrow keys
    else this.enableDragging();
  }

  layout(): void {
    const { view } = this.stage;
    const { width, height, phone, unit: u, reduced } = view;
    const gap = phone ? Math.min(width * 0.9, 350) : Math.max(455, 540 * u, Math.min(width * 0.25, 580) + 90);
    this.unit = Math.max(height, 620);

    let x = phone ? width * 1.02 : width * 0.85;
    this.moments.forEach((moment, i) => {
      if (i) x += gap * GAPS[i - 1];
      moment.x = x;
      moment.element.style.left = `${x}px`;
    });
    this.todayX = x + gap * (phone ? 1.25 : 1.5);
    this.rest = phone ? 20 : 20 + width * 0.06;
    this.rail = new Rail({ distance: this.todayX - this.rest, gap, unit: this.unit, phone });

    this.gatherX = phone ? width * 0.5 : width * 0.72;
    this.gatherY = phone ? height * 0.34 : height * 0.5;
    this.top = view.top(this.section);
    this.plateSize = phone ? 330 : Math.max(height < 480 ? 210 : 330, 470 * u);
    this.section.style.setProperty('--gap', `${Math.round(this.plateSize * (phone ? 0.255 : 0.24))}px`);
    if (reduced) {
      part(this.section, 'today-static').style.left = `${this.todayX}px`;
      this.track.style.width = `${this.todayX + 500}px`;
    } else this.section.style.height = `${this.rail.length + height}px`;

    this.rule.layout();
    this.fields = this.moments.flatMap((moment) =>
      parts<HTMLCanvasElement>(moment.element, 'bars').map((canvas) => {
        const total = Number(canvas.dataset.total);
        const columns = Number(canvas.dataset.columns);
        const upright = Number(canvas.dataset.upright ?? total);
        const bars = new Bars(this.stage, canvas, {
          columns,
          rows: Math.ceil(total / columns),
          total,
          upright: (_column, _row, i) => i < upright,
          thickness: total > 500 ? 0.3 : 0.15,
          length: 0.84,
          dark: 62,
        });
        return { bars, moment };
      }),
    );
  }

  update({ dt }: Frame): void {
    const { view, pointer } = this.stage;
    const { width, height, y, reduced } = view;
    if (reduced) this.travelled = this.container.scrollLeft;
    else {
      const local = y - this.top;
      if (local < -height * 1.1 || local > this.rail.length + height * 1.2) {
        this.scrolled = clamp(local, -height, this.rail.length + height);
        this.today?.show(0, 0, 9);
        return;
      }
      this.scrolled = follow(this.scrolled, local, dt, 9);
      this.travelled = this.rail.position(this.scrolled);
      this.track.style.transform = `translate3d(${(-this.travelled).toFixed(2)}px,0,0)`;
    }

    const box = this.container.getBoundingClientRect();
    for (const moment of this.moments) this.showMoment(moment, reduced ? 1 : this.arrival(moment.x));
    for (const { bars, moment } of this.fields) {
      const area = bars.canvas.getBoundingClientRect();
      if (area.right < 0 || area.left > width) continue;
      const px = pointer.active ? pointer.x - area.left : -999;
      const py = pointer.active ? pointer.y - area.top : -999;
      bars.update(io((moment.arrival - 0.4) / 0.6), px, py, bars.columns > 30 ? 46 : 58);
    }
    for (const { dial, moment } of this.dials) dial.show(moment.arrival);
    for (const { search, moment } of this.searches) search.show(moment.arrival);
    this.today?.show(this.todayX - this.travelled, this.arrival(this.todayX), this.story.words);

    const from = this.moments[0].x - this.travelled - (view.phone ? 190 : 210);
    const to = reduced ? width : Math.min(width, this.todayX - this.rest + this.gatherX - this.travelled);
    this.rule.show(from, to, box.top, this.story.words);
  }

  /** The object while this section is on the screen. */
  pose(): Pose & { fade: number } {
    const { view } = this.stage;
    const { width: W, height: H, phone, y } = view;
    const hero = this.hero.arrangement(END);
    const enter = clamp((this.scrolled + H) / H);
    const lineY = Math.max(0, this.top - y) + H / 2;
    const from = { x: W * (phone ? 0.8 : 0.95), y: lineY, size: baseSize(view) * 0.62 };
    /* c: from the line to Vandaag */
    const { stop, brake } = this.rail;
    const c = view.reduced ? 0 : clamp((this.scrolled - stop + brake * 0.5) / (brake * 0.5 + this.unit * 0.95));
    const gather = io(c / 0.68);
    const close = io((c - 0.7) / 0.3);
    const enterCamera = io(enter / 0.9);
    /* In the next scene the object moves to the middle, opens and goes dark. The large text lights up in its place */
    const leave = io((this.story.words - 0.1) / 1.3);
    const size = (phone ? Math.min(W * 1.2, H * 0.62) : baseSize(view) * 0.92) * lerp(1, 0.5, leave);
    const x = lerp(this.gatherX, W * 0.5, leave);
    const top = lerp(this.gatherY, H * 0.5, leave);

    const angles: number[] = [];
    const offsets: number[] = [];
    const plates: PlatePlacement[] = [];
    for (let k = 0; k < PLATES; k++) {
      const f = fromMiddle(k);
      const onLine = io((enter - 0.04 * (6 - k)) / 0.74);
      const together = io((c - (6 - k) * 0.055) / 0.35);
      const arrival = this.arrival(this.moments[k].x);
      const direction = k % 2 ? -1 : 1;
      const lineX = this.moments[k].x - this.travelled;
      const turned = Math.round(hero.angles[k] / QUARTER) * QUARTER;
      const lineAngle = turned + 0.12 + direction * QUARTER * settle((arrival - 0.12) / 0.8) + (lineX / W - 0.5) * 0.22;
      const end = Math.round((turned + direction * QUARTER) / (4 * QUARTER)) * 4 * QUARTER;
      const arc = Math.sin(Math.min(1, together * 1.06) * Math.PI); // the plates travel over the text, not through it
      angles.push(lerp(lerp(hero.angles[k], lineAngle, onLine), end + f * (0.5 * (1 - close) + 0.5 * leave), together));
      offsets.push(
        lerp(
          lerp(hero.offsets[k], -plateStart[k] - plateThickness[k] / 2, onLine),
          f * (0.62 * (1 - close) + 0.5 * leave),
          together,
        ),
      );
      plates.push({
        x: lerp(lerp(from.x, lineX, onLine), x, together),
        y: lerp(lerp(from.y, lineY, onLine), top, together) - arc * H * (phone ? 0.05 : 0.33),
        size: lerp(lerp(from.size, this.plateSize, onLine), size, together) * (1 - arc * (phone ? 0.3 : 0.5)),
        follow: onLine * (1 - together),
        solo: enter > 0.05,
      });
    }
    const whole = c > 0.69;
    return {
      angles,
      offsets,
      plates: whole ? null : plates,
      tilt: lerp(lerp(hero.tilt, -1.05, enterCamera), 0, gather),
      azimuth: lerp(lerp(hero.azimuth, 31, enterCamera), 31 - 20 * close - 16 * leave, gather),
      elevation: lerp(lerp(hero.elevation, 18, enterCamera), 16 - 3 * close, gather),
      dim: lerp(lerp(hero.dim, 1, enterCamera), 1, gather) * (1 - leave * 0.5),
      fade: 1 - io((this.story.words - 0.4) / 0.9),
      warmth: close * (1 - 0.6 * leave),
      x,
      y: top,
      size,
      grab: whole ? 1 : 0,
    };
  }

  /** How far a moment has arrived on the screen, 0 to 1. */
  private arrival(x: number): number {
    const { width, phone } = this.stage.view;
    return clamp((width * (phone ? 0.98 : 0.93) - (x - this.travelled)) / (width * (phone ? 0.5 : 0.3)));
  }

  private showMoment(moment: Moment, arrival: number): void {
    const rounded = Number(arrival.toFixed(3));
    if (moment.arrival === rounded) return;
    moment.arrival = rounded;
    moment.letters.forEach((letter, j) => {
      const t = (arrival - 0.25 - j * 0.07) / 0.5;
      letter.style.transform = t >= 1 ? '' : `perspective(400px) rotateY(${((1 - settle(t)) * QUARTER).toFixed(3)}rad)`;
      letter.style.opacity = String(clamp(t * 6));
    });
    moment.text.style.opacity = String(io((arrival - 0.45) / 0.5));
    const open = io((arrival - 0.2) / 0.75);
    const side = (50 * (1 - open)).toFixed(2);
    moment.figure.style.clipPath = open >= 1 ? 'none' : `inset(0 ${side}% 0 ${side}%)`;
    moment.figure.style.opacity = arrival > 0.2 ? '1' : '0';
  }

  /** With a mouse the line can be pulled. That moves the page itself, so the scroll position always remains the truth. */
  private enableDragging(): void {
    const { signal, view } = this.stage;
    let drag: { x: number; y: number } | null = null;
    const end = () => {
      drag = null;
      flag(this.container, 'data-dragging', false);
    };
    this.container.addEventListener(
      'pointerdown',
      (e) => {
        const target = e.target as Element;
        if (e.pointerType !== 'mouse' || e.button || target.closest('input,[data-part="dial"]')) return;
        drag = { x: e.clientX, y: window.scrollY };
        flag(this.container, 'data-dragging', true);
        if (target.closest('img')) e.preventDefault();
      },
      { signal },
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!drag) return;
        drag.y -= ((e.clientX - drag.x) / Math.max(this.rail.speed(drag.y - this.top), 0.35)) * 1.1;
        drag.x = e.clientX;
        view.scrollTo(drag.y);
      },
      { signal },
    );
    window.addEventListener('pointerup', end, { signal });
    window.addEventListener('pointercancel', end, { signal });
  }
}
