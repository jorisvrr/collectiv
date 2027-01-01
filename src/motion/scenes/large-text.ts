import { largeText } from '@/content/page';
import { clamp, follow, io, lerp } from '../core/easing';
import { part } from '../core/dom';
import type { Frame, Scene, Stage } from '../core/scene';
import type { Story } from '../core/story';
import { Filings } from './filings';
import type { Timeline } from './timeline';
import type { Today } from './today';

/** Length of the scene in steps. One step is .64 screen. */
const LENGTH = 5.6;
const STEP = 0.64;
const TRACKING = -0.032;

type Word = {
  element: HTMLElement;
  text: string;
  /** Remains on the screen at the end. */
  stays: boolean;
  line: number;
  index: number;
  /** Centre and width in the large text. */
  x: number;
  y: number;
  width: number;
  /** Extra width when the word is at its heaviest. */
  wider: number;
  /** Place and scale in the last text. */
  endX: number;
  endY: number;
  endScale: number;
  /** Word of Vandaag that grows into this one, with its centre and scale there. */
  from: HTMLElement | null;
  fromX: number;
  fromY: number;
  fromScale: number;
  /** Letters that the word of Vandaag does not have. */
  ending: HTMLElement | null;
  /** Order in which the other words light up, 0 to 1. */
  order: number;
  /** Response to the pointer and the room it makes for its neighbours. */
  near: number;
  shift: number;
  free: boolean;
  /** Last written styles. */
  weight: number;
  tracking: string;
  blur: number;
  colour: string;
  hidden: boolean | null;
};

const withoutMarks = (text: string): string => text.replace(/[.,?]/g, '');
const weightOf = (word: Word): number => (word.stays ? 560 : 280);
/** Equal, or the plural of the same word. */
const related = (small: string, large: string): boolean =>
  small === large || (small.length > 3 && (large === `${small}en` || large === `${small}s`));

/**
 * Full screen typography. It starts while Vandaag is still on the screen: the words that both texts share stay,
 * grow and move to their new place. The other words light up around them, and at the end only the important ones remain.
 * q is the progress in steps: 0 handover starts, 2.4 sentence complete, 3.4 it opens up, 5 last text complete.
 */
export class LargeText implements Scene {
  private readonly container: HTMLElement;
  private readonly below: HTMLElement;
  private readonly filings: Filings;
  private readonly words: Word[];
  private rows: Word[][] = [];
  private q = -1;
  private top = 0;
  private step = 1;
  private length = 1;
  private size = 1;
  /** Null while the scene is on the screen, otherwise whether it is still to come. */
  private ahead: boolean | null = null;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly section: HTMLElement,
    private readonly timeline: Timeline,
    private readonly today: Today,
  ) {
    this.container = part(section, 'large-stage');
    this.below = part(section, 'large-below');
    this.filings = new Filings(stage, part<HTMLCanvasElement>(section, 'filings'));
    let index = 0;
    this.words = largeText.lines.flatMap((line, i) =>
      line.split(' ').map((raw) => {
        const text = raw.replace('*', '');
        const element = document.createElement('span');
        element.dataset.glyph = '';
        element.ariaHidden = 'true';
        element.textContent = text;
        this.container.append(element);
        return {
          element,
          text,
          stays: raw.startsWith('*'),
          line: i,
          index: index++,
          x: 0,
          y: 0,
          width: 0,
          wider: 0,
          endX: 0,
          endY: 0,
          endScale: 1,
          from: null,
          fromX: 0,
          fromY: 0,
          fromScale: 1,
          ending: null,
          order: 0,
          near: 0,
          shift: 0,
          free: false,
          weight: 0,
          tracking: '',
          blur: 0,
          colour: '',
          hidden: null,
        };
      }),
    );
  }

  layout(): void {
    const { width: W, height: H, phone } = this.stage.view;
    const { rail, unit } = this.timeline;
    this.step = unit * STEP;
    this.length = LENGTH * this.step;
    this.section.style.height = `${this.length + H}px`;
    this.section.style.marginTop = `${-(rail.length - rail.hold + H)}px`;
    this.top = this.stage.view.top(this.section);
    this.placeSentence(phone ? 20 : W * 0.055);
    this.placeEnd(phone ? 20 : W * 0.055);
    for (const word of this.words) {
      word.element.style.fontSize = `${this.size}px`;
      word.weight = 0;
      word.tracking = '';
      word.hidden = null;
    }
    this.ahead = null;
    this.share();
    this.filings.layout();
  }

  update({ dt }: Frame): void {
    const { view, pointer } = this.stage;
    const { width: W, height: H } = view;
    const y = view.y - this.top;
    if (y < -H || y > this.length + H) {
      this.q = this.story.words = clamp(y / this.step, -1, LENGTH + 1);
      const ahead = y < 0;
      if (this.ahead === ahead) return;
      this.ahead = ahead;
      for (const word of this.words) this.hide(word, true);
      this.below.style.opacity = '0';
      return;
    }
    this.ahead = null;
    const target = y / this.step;
    const q = Math.abs(this.q - target) < 0.0004 ? target : follow(this.q, target, dt, 7);
    this.q = this.story.words = q;
    const box = this.container.getBoundingClientRect();
    const px = pointer.x;
    const py = pointer.y - box.top;
    this.makeRoom(px, py, dt);
    for (const word of this.words) this.show(word, q, W, H);
    const appear = io((q - 4.6) / 0.4);
    this.below.style.opacity = String(appear);
    this.below.style.transform = `translate(-50%,${((1 - appear) * 24).toFixed(1)}px)`;
    this.filings.show(q, px, py);
  }

  dispose(): void {
    for (const { element } of this.words) element.remove();
  }

  private measure(text: string, size: number, weight: number): number {
    return this.stage.text.width(text, size, weight) + TRACKING * size * text.length;
  }

  /** The largest size at which the sentence fits, and the place of every word. */
  private placeSentence(margin: number): void {
    const { width: W, height: H, phone } = this.stage.view;
    type Placed = { word: Word; x: number; width: number };
    const room = W - margin * 2;
    const widest = (rows: Placed[][]) =>
      Math.max(...rows.map((row) => row[row.length - 1].x + row[row.length - 1].width));
    let size = phone ? Math.min(W * 0.125, H * 0.07) : Math.min(H * 0.152, W * 0.1);
    let rows: Placed[][];
    for (; ; size *= 0.97) {
      const space = size * 0.2;
      rows = [];
      if (phone) {
        let row: Placed[] = [];
        let x = 0;
        for (const word of this.words) {
          const width = this.measure(word.text, size, weightOf(word));
          if (x + width > room && row.length) {
            rows.push(row);
            row = [];
            x = 0;
          }
          row.push({ word, x, width });
          x += width + space;
        }
        rows.push(row);
        if (rows.length * size * 1.04 < H * 0.66 && widest(rows) <= room + 1) break;
      } else {
        rows = largeText.indents.map((indent, line) => {
          let x = indent * size;
          return this.words
            .filter((word) => word.line === line)
            .map((word) => {
              const width = this.measure(word.text, size, weightOf(word));
              const placed = { word, x, width };
              x += width + space;
              return placed;
            });
        });
        if (widest(rows) < room && rows.length * size * 1.02 < H * 0.8 - (H < 480 ? 40 : 0)) break;
      }
    }
    this.size = size;
    const first = H / 2 - (rows.length - 1) * size * 0.51 + (phone ? 0 : size * 0.06);
    rows.forEach((row, i) =>
      row.forEach(({ word, x, width }) => {
        word.x = margin + x + width / 2;
        word.y = first + i * size * 1.02;
        word.width = width;
        word.wider = this.measure(word.text, size, weightOf(word) + 260) - width;
      }),
    );
    this.rows = rows.map((row) => row.map(({ word }) => word));
  }

  /** The words that remain come together in the middle, on one line when that fits. */
  private placeEnd(margin: number): void {
    const { width: W, height: H, phone } = this.stage.view;
    const { size } = this;
    const gap = size * 0.24;
    const words = this.words.filter((word) => word.stays);
    const total = words.reduce((sum, word) => sum + word.width + gap, -gap);
    const fit = (W - margin * 2) / total;
    const scale = fit > 0.72 ? Math.min(1.12, fit) : 1;
    const rows: { word: Word; x: number }[][] = [[]];
    let x = 0;
    words.forEach((word, i) => {
      const full = x + word.width * scale > W - margin * 2 + 1;
      const newLine = fit < 1 && phone && word.line !== words[i - 1]?.line;
      if (x && (full || newLine)) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1].push({ word, x });
      x += (word.width + gap) * scale;
    });
    rows.forEach((row, i) => {
      const last = row[row.length - 1];
      const width = last.x + last.word.width * scale;
      for (const { word, x } of row) {
        word.endX = W / 2 - width / 2 + x + (word.width * scale) / 2;
        word.endY = H * 0.44 + (i - (rows.length - 1)) * size * 1.05;
        word.endScale = scale;
      }
    });
  }

  /**
   * Which words of Vandaag return in the large sentence? Looked up from the end, so the last words of both texts
   * find each other. A word that would touch another one on its way is left out.
   */
  private share(): void {
    const { today, size } = this;
    const paragraph = today.words[0].parentElement as HTMLElement;
    const scale = parseFloat(getComputedStyle(paragraph).fontSize) / size;
    const kept: Word[] = [];
    const meets = (a: Word, b: Word) =>
      [0, 0.2, 0.4, 0.6, 0.8].some((t) => {
        const s = lerp(scale, 1, t);
        const dx = Math.abs(lerp(a.fromX - b.fromX, a.x - b.x, t));
        const dy = Math.abs(lerp(a.fromY - b.fromY, a.y - b.y, t));
        return dx < ((a.width + b.width) / 2) * s && dy < size * s * 0.8;
      });

    for (const word of this.words) {
      word.from = null;
      word.ending = null;
      word.fromScale = scale;
      word.element.textContent = word.text;
    }
    today.kept.clear();
    const candidates = [...this.words].reverse();
    for (const element of [...today.words].reverse()) {
      const text = element.textContent ?? '';
      let x = this.timeline.rest;
      let y = element.offsetHeight / 2;
      for (let e: Element | null = element; e instanceof HTMLElement && e !== today.element; e = e.offsetParent) {
        x += e.offsetLeft;
        y += e.offsetTop;
      }
      const word = candidates.find((candidate) => {
        if (candidate.from || !related(withoutMarks(text), withoutMarks(candidate.text))) return false;
        candidate.fromX = x + (candidate.width * scale) / 2;
        candidate.fromY = y;
        return !kept.some((other) => meets(candidate, other));
      });
      if (!word) continue;
      kept.push(word);
      today.kept.add(element);
      word.from = element;
      let same = 0;
      while (same < word.text.length && word.text[same] === text[same]) same++;
      word.ending = document.createElement('i');
      word.ending.textContent = word.text.slice(same);
      word.element.replaceChildren(word.text.slice(0, same), word.ending);
    }
    const others = this.words.filter((word) => !word.from);
    others.forEach((word, i) => (word.order = i / Math.max(1, others.length - 1)));
    today.invalidate();
  }

  /** Words near the pointer get heavier and wider. The rest of the line moves aside by exactly that much, so the spaces stay equal. */
  private makeRoom(px: number, py: number, dt: number): void {
    const { active } = this.stage.pointer;
    for (const row of this.rows) {
      for (const word of row) {
        const distance = Math.hypot((word.x - px) / 1.5, word.y - py) / (this.size * 2.3);
        word.near = follow(word.near, active && word.free ? io(1 - distance) : 0, dt, 6);
      }
      let x = -row.reduce((sum, word) => sum + word.near * word.wider, 0) / 2;
      for (const word of row) {
        const extra = word.near * word.wider;
        word.shift = x + extra / 2;
        x += extra;
      }
    }
  }

  private show(word: Word, q: number, W: number, H: number): void {
    const { size } = this;
    const { from, stays } = word;
    const cx = W / 2;
    const cy = H / 2;
    const arrive = io(from ? (q - 0.3 - (word.y / H) * 0.2) / 1.05 : (q - 1.12 - word.order * 0.9) / 0.4);
    const leave = stays ? 0 : io((q - 3.4 - (Math.abs(word.x - cx) / W) * 0.12) / 0.7);
    const gather = stays ? io((q - 3.7 - word.index * 0.003) / 0.9) : 0;
    const warmth = stays ? io((q - (from ? 0.7 : 1.5)) / 1.1) : 0;
    let { x, y } = word;
    let scale = 1;
    let weight = weightOf(word);
    let tracking = TRACKING;
    let opacity: number;
    let blur = 0;
    if (from) {
      x = lerp(word.fromX, x, arrive);
      y = lerp(word.fromY, y, arrive);
      scale = lerp(word.fromScale, 1, arrive);
      weight = lerp(300, weight, arrive);
      tracking = lerp(-0.012, tracking, arrive);
      opacity = q > 0 ? 1 : 0;
    } else {
      y += (1 - arrive) * size * 0.1;
      opacity = arrive;
    }
    if (leave > 0) {
      x += (x - cx) * leave * 0.55;
      y += (y - cy) * leave * 0.6 - leave * H * 0.03;
      opacity *= lerp(1, 0.13, leave) * (1 - io((q - 4.3) / 0.5));
      blur = leave * 4;
      weight = lerp(weight, 160, leave);
    }
    if (gather > 0) {
      x = lerp(x, word.endX, gather);
      y = lerp(y, word.endY, gather);
      scale = lerp(scale, word.endScale, gather);
    }
    word.free = arrive > 0.96 && leave < 0.05 && gather < 0.05;
    if (opacity < 0.004) {
      this.hide(word, true);
      return;
    }
    this.hide(word, false);

    const { style } = word.element;
    const roundedWeight = Math.round((weight + word.near * 260) / 10) * 10;
    if (word.weight !== roundedWeight) {
      word.weight = roundedWeight;
      style.fontWeight = String(roundedWeight);
    }
    const roundedTracking = tracking.toFixed(3);
    if (word.tracking !== roundedTracking) {
      word.tracking = roundedTracking;
      style.letterSpacing = `${roundedTracking}em`;
    }
    const roundedBlur = blur > 0.6 ? Math.round(blur) : 0;
    if (word.blur !== roundedBlur) {
      word.blur = roundedBlur;
      style.filter = roundedBlur ? `blur(${roundedBlur}px)` : 'none';
    }
    if (word.ending) word.ending.style.opacity = io((q - 0.9) / 0.5).toFixed(3);
    style.transform = `translate(${(x + word.shift).toFixed(2)}px,${y.toFixed(2)}px) translate(-50%,-50%) scale(${scale.toFixed(4)})`;
    style.opacity = opacity.toFixed(3);
    const light = 237 * (from ? 1 : lerp(0.3, 1, arrive));
    const channel = (cool: number, warm: number) => Math.trunc(lerp(cool, warm, warmth));
    const colour = `rgb(${channel(light, 246)},${channel(light, 219)},${channel(light - 2, 184)})`;
    if (word.colour !== colour) {
      word.colour = colour;
      style.color = colour;
    }
  }

  private hide(word: Word, hidden: boolean): void {
    if (word.hidden === hidden) return;
    word.hidden = hidden;
    word.element.style.visibility = hidden ? 'hidden' : 'visible';
  }
}
