import { largeText } from '@/content/page';
import { part } from '../core/dom';
import { clamp, follow, io, lerp } from '../core/easing';
import type { Frame, Scene, Stage } from '../core/scene';
import type { Story } from '../core/story';
import { Filings } from './filings';
import type { Timeline } from './timeline';

/** Length of the scene in steps. One step is .64 screen. */
const LENGTH = 6.2;
const STEP = 0.64;

/**
 * Moments in steps. The complete sentence stands still for 1.3 screens, and it is gone before the screen scrolls on.
 */
const SHADOW = { from: 0.9, time: 0.5 };
const FIRST_LINE = { from: 1.05, spread: 0.5, time: 0.55 };
const OTHER_WORDS = { from: 1.85, spread: 0.65, time: 0.4 };
const DRIFT = { from: 5, time: 0.95 };

/** Light of a letter before it lights up, so the whole composition is there from the beginning. */
const DARK = 0.17;
/** Measures as a multiple of the text size. */
const TRACKING = -0.032;
const SPACE = 0.2;
const LINE = 1.1;
/** heavier: extra weight at the pointer. The places are fixed, so more than this would make the letters touch. */
const WEIGHT = { first: 280, others: 500, heavier: { first: 240, others: 130 } };
const COLOUR = { first: 'rgb(237,237,235)', others: 'rgb(246,219,184)' };

type Letter = {
  element: HTMLElement;
  /** Centre, measured from the centre of its word. It never changes, whatever the weight of the letter is. */
  x: number;
  /** When it lights up, and how long that takes. */
  from: number;
  time: number;
  /** Response to the pointer, 0 to 1. */
  near: number;
  /** Last written styles. */
  weight: number;
  opacity: string;
};

type Word = {
  element: HTMLElement;
  text: string;
  first: boolean;
  letters: Letter[];
  width: number;
  /** Centre, measured from the centre of the screen. */
  x: number;
  y: number;
  /** Place in its line and of its line in the text, counted from the middle: -1, 0, 1. */
  column: number;
  row: number;
  /** Last written styles. */
  blur: string;
  hidden: boolean | null;
};

/**
 * The large text after the timeline. It lights up in the dark where the object was, stands still, and drifts apart.
 *
 * Every line is centred on the screen by its visible ink, and all places are decided in layout(). After that nothing
 * can push a line aside: light is only opacity, the pointer only changes the weight of a letter around its own centre,
 * and drifting apart moves both halves of a line by the same distance.
 */
export class LargeText implements Scene {
  private readonly container: HTMLElement;
  private readonly filings: Filings;
  /** Words for each part of a line. A part is a line of its own on a narrow screen. */
  private readonly parts: { line: number; words: Word[] }[];
  private readonly words: Word[];
  private q = -1;
  private top = 0;
  private step = 1;
  private length = 1;
  private size = 1;
  /** Half of the height that the browser bar of a phone gives back while it is hidden. */
  private extra = 0;
  /** Null while the scene is on the screen, otherwise whether it is still to come. */
  private ahead: boolean | null = null;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly section: HTMLElement,
    private readonly timeline: Timeline,
  ) {
    this.container = part(section, 'large-stage');
    this.filings = new Filings(stage, part<HTMLCanvasElement>(section, 'filings'));
    this.parts = largeText.flatMap((line, i) =>
      line.map((text) => ({ line: i, words: text.split(' ').map((word) => this.createWord(word, i === 0)) })),
    );
    this.words = this.parts.flatMap(({ words }) => words);
  }

  layout(): void {
    const { height } = this.stage.view;
    const { rail, unit } = this.timeline;
    this.step = unit * STEP;
    this.length = LENGTH * this.step;
    this.section.style.height = `${this.length + height}px`;
    this.section.style.marginTop = `${-(rail.length - rail.hold + height)}px`;
    this.top = this.stage.view.top(this.section);
    this.place();
    this.ahead = null;
    this.filings.layout();
  }

  update({ dt }: Frame): void {
    const { view, pointer } = this.stage;
    const y = view.y - this.top;
    if (y < -view.height || y > this.length + view.height) {
      this.q = this.story.words = clamp(y / this.step, -1, LENGTH + 1);
      const ahead = y < 0;
      if (this.ahead === ahead) return;
      this.ahead = ahead;
      for (const word of this.words) this.hide(word, true);
      return;
    }
    this.ahead = null;
    const target = y / this.step;
    const q = Math.abs(this.q - target) < 0.0004 ? target : follow(this.q, target, dt, 7);
    this.q = this.story.words = q;
    this.extra = follow(this.extra, Math.max(0, window.innerHeight - view.height) / 2, dt, 6);

    const px = pointer.x;
    const py = pointer.y - this.container.getBoundingClientRect().top;
    const drift = io((q - DRIFT.from) / DRIFT.time);
    for (const word of this.words) this.show(word, q, drift, px, py, dt);
    this.filings.show(q, drift, px, py);
  }

  dispose(): void {
    for (const { element } of this.words) element.remove();
  }

  private createWord(text: string, first: boolean): Word {
    const element = document.createElement('span');
    element.dataset.glyph = '';
    element.dataset.word = text;
    element.ariaHidden = 'true';
    element.style.color = first ? COLOUR.first : COLOUR.others;
    const letters = [...text].map((character) => {
      const letter = document.createElement('i');
      letter.textContent = character;
      element.append(letter);
      return { element: letter, x: 0, from: 0, time: 1, near: 0, weight: 0, opacity: '' };
    });
    this.container.append(element);
    return { element, text, first, letters, width: 0, x: 0, y: 0, column: 0, row: 0, blur: '', hidden: null };
  }

  /**
   * The first line lights up from the middle to both sides, so the visible part is never on one side of the screen.
   * The other words follow in the order of reading.
   */
  private decideOrder(): void {
    const first = this.words.filter((word) => word.first);
    const half = Math.max(...first.map((word) => Math.abs(word.x) + word.width / 2));
    for (const word of first)
      for (const letter of word.letters) {
        letter.from = FIRST_LINE.from + (Math.abs(word.x + letter.x) / half) * FIRST_LINE.spread;
        letter.time = FIRST_LINE.time;
      }
    const others = this.words.filter((word) => !word.first);
    others.forEach((word, i) => {
      for (const letter of word.letters) {
        letter.from = OTHER_WORDS.from + (i / (others.length - 1)) * OTHER_WORDS.spread;
        letter.time = OTHER_WORDS.time;
      }
    });
  }

  /** Three lines where they leave enough black around them. A phone and a narrow screen get the shorter lines. */
  private place(): void {
    const { width: W, height: H, phone } = this.stage.view;
    let size = phone ? Math.min(W * 0.081, H * 0.0455) : Math.min(H * 0.0988, W * 0.065);
    const whole = largeText.map((_, line) =>
      this.parts.filter((piece) => piece.line === line).flatMap((piece) => piece.words),
    );
    const broken = this.parts.map((piece) => piece.words);
    const widest = (rows: Word[][]) => Math.max(...rows.map((row) => this.placeRow(row, size)));
    let rows = whole;
    if (phone || widest(whole) > W * 0.8) {
      rows = broken;
      while (widest(rows) > W - 40) size *= 0.97;
    }
    this.size = size;
    rows.forEach((row, i) => {
      this.placeRow(row, size);
      row.forEach((word, k) => {
        word.column = k - (row.length - 1) / 2;
        word.row = i - (rows.length - 1) / 2;
        word.y = word.row * LINE * size;
        word.element.style.fontSize = `${size}px`;
        word.hidden = null;
        for (const letter of word.letters) {
          letter.element.style.left = `${letter.x.toFixed(3)}px`;
          letter.weight = 0;
          letter.opacity = '';
        }
      });
    });
    this.decideOrder();
  }

  /** Places a line around the middle of the screen. Returns its width. */
  private placeRow(row: Word[], size: number): number {
    const { text } = this.stage;
    let x = 0;
    for (const word of row) {
      const weight = this.weight(word);
      const tracking = TRACKING * size;
      // measured as a whole word, so the pairs of letters keep their own distance
      word.width = text.width(word.text, size, weight) + tracking * (word.letters.length - 1);
      word.letters.forEach((letter, i) => {
        const character = text.width(word.text[i], size, weight);
        const end = text.width(word.text.slice(0, i + 1), size, weight) + tracking * i;
        letter.x = end - character / 2 - word.width / 2;
      });
      word.x = x + word.width / 2;
      x += word.width + SPACE * size;
    }
    const first = row[0];
    const last = row[row.length - 1];
    const left = text.ink(first.text[0], size, this.weight(first)).left;
    const end = last.text[last.text.length - 1];
    const right =
      last.x + last.width / 2 - text.width(end, size, this.weight(last)) + text.ink(end, size, this.weight(last)).right;
    for (const word of row) word.x -= (left + right) / 2;
    return right - left;
  }

  private weight(word: Word): number {
    return word.first ? WEIGHT.first : WEIGHT.others;
  }

  private show(word: Word, q: number, drift: number, px: number, py: number, dt: number): void {
    const { size } = this;
    const { width: W, height: H } = this.stage.view;
    const gone = io((q - DRIFT.from - 0.12) / (DRIFT.time - 0.2));
    const shadow = DARK * io((q - SHADOW.from) / SHADOW.time);
    if (shadow <= 0 || gone >= 1) {
      this.hide(word, true);
      return;
    }
    this.hide(word, false);

    // every gap in a line grows by the same distance, so the line stays in the middle
    const x = W / 2 + word.x + word.column * drift * size * 0.62;
    const y = H / 2 + this.extra + word.y + word.row * drift * size * 0.5;
    const { style } = word.element;
    style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
    style.opacity = (1 - gone).toFixed(3);
    const blur = drift > 0.02 ? `blur(${(drift * size * 0.045).toFixed(1)}px)` : '';
    if (word.blur !== blur) {
      word.blur = blur;
      style.filter = blur;
    }

    const base = this.weight(word);
    const heavier = word.first ? WEIGHT.heavier.first : WEIGHT.heavier.others;
    const { active } = this.stage.pointer;
    for (const letter of word.letters) {
      const light = io((q - letter.from) / letter.time);
      const distance = Math.hypot((x + letter.x - px) / 1.4, y - py) / (size * 2.4);
      letter.near = follow(letter.near, active ? io(1 - distance) * light * (1 - drift) : 0, dt, 6);
      const weight = Math.round((base + letter.near * heavier) / 10) * 10;
      if (letter.weight !== weight) {
        letter.weight = weight;
        letter.element.style.fontWeight = String(weight);
      }
      const opacity = lerp(shadow, 1, light).toFixed(3);
      if (letter.opacity !== opacity) {
        letter.opacity = opacity;
        letter.element.style.opacity = opacity;
      }
    }
  }

  private hide(word: Word, hidden: boolean): void {
    if (word.hidden === hidden) return;
    word.hidden = hidden;
    word.element.style.visibility = hidden ? 'hidden' : 'visible';
  }
}
