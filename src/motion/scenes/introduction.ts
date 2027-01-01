import { introduction, introductionText } from '@/content/page';
import { clamp, io, io2, lerp, QUARTER } from '../core/easing';
import type { Scene, Stage } from '../core/scene';
import { createSpring, spring, type Spring } from '../core/spring';

type Glyph = { element: HTMLElement; x: number; y: number; away: Spring; hidden: boolean | null; level: number };
type Word = { text: string; glyphs: Glyph[] };
type PlacedWord = { x: number; y: number; width: number; letters: number[] };
type Breaks = { lines: number[]; gaps: number[] };

const WEIGHT = 300;
const TRACKING = -0.024;
const LEADING = 1.13;

/** At which words a new line begins, and before which of those lines half a line of space stands. */
const findBreaks = (lines: string[]): Breaks => {
  const breaks: Breaks = { lines: [], gaps: [] };
  let i = 0;
  for (const line of lines) {
    if (!line) {
      breaks.gaps.push(i);
      continue;
    }
    if (i) breaks.lines.push(i);
    i += line.split(' ').length;
  }
  return breaks;
};

/** The first text. Each letter has its own element, so it can make the same quarter turn as the plates. */
export class Introduction implements Scene {
  /** Size of the text, set in layout. */
  size = 0;
  private readonly words: Word[];
  private readonly wide = findBreaks(introduction.wide);
  private readonly narrow = findBreaks(introduction.narrow);
  private placed: PlacedWord[] = [];

  constructor(
    private readonly stage: Stage,
    container: HTMLElement,
  ) {
    this.words = introductionText.split(' ').map((text) => ({
      text,
      glyphs: [...text].map((character) => {
        const element = document.createElement('span');
        element.dataset.glyph = '';
        element.ariaHidden = 'true';
        element.textContent = character;
        container.append(element);
        return { element, x: 0, y: 0, away: createSpring(), hidden: null, level: -1 };
      }),
    }));
  }

  layout(): void {
    const { width, height, phone, unit } = this.stage.view;
    const left = phone ? 20 : 118 * unit + Math.max(0, (width - 1600 * unit) * 0.28);
    const breaks = phone ? this.narrow : this.wide;
    this.size = phone ? Math.min(width * 0.066, height * 0.0305, width > 600 ? 42 : 30) : Math.max(19, 45 * unit);
    while (phone && Math.max(...this.place(left, breaks).words.map((w) => w.x + w.width / 2)) > width - 18)
      this.size *= 0.97;
    const { words, total } = this.place(left, breaks);
    const top = phone
      ? height * (width > 600 ? 0.625 : height < 620 ? 0.56 : 0.6)
      : height / 2 - total / 2 + this.size * 0.45;
    for (const word of words) word.y += top;
    this.placed = words;
    for (const { glyphs } of this.words)
      for (const glyph of glyphs) {
        glyph.element.style.fontSize = `${this.size}px`;
        glyph.hidden = null;
      }
  }

  /** T is the position in the choreography of the hero. */
  show(T: number): void {
    this.words.forEach(({ glyphs }, i) => {
      const word = this.placed[i];
      const progress = (T - 5.1 - i * 0.15) / 1.15;
      glyphs.forEach((glyph, j) => {
        const k = progress - j * 0.025;
        const turn = (1 - io2(k)) * QUARTER * 0.96 + this.giveWay(glyph, clamp(k));
        this.put(glyph, word.x + word.letters[j], word.y, turn, clamp(k * 2.4), lerp(0.34, 1, io(k * 1.05 - 0.1)));
      });
    });
  }

  dispose(): void {
    for (const { glyphs } of this.words) for (const { element } of glyphs) element.remove();
  }

  /** Centre of every word and of every letter in it, measured exactly like normal text. */
  private place(left: number, breaks: Breaks): { words: PlacedWord[]; total: number } {
    const { text } = this.stage;
    const size = this.size;
    const space = text.width(' ', size, WEIGHT) + TRACKING * size;
    let x = left;
    let y = 0;
    const words = this.words.map(({ text: word }, i) => {
      const width = text.width(word, size, WEIGHT) + TRACKING * size * word.length;
      if (breaks.lines.includes(i)) {
        x = left;
        y += LEADING * size * (breaks.gaps.includes(i) ? 1.5 : 1);
      }
      const letters = [...word].map(
        (_, j) =>
          (text.width(word.slice(0, j), size, WEIGHT) + text.width(word.slice(0, j + 1), size, WEIGHT)) / 2 +
          TRACKING * size * j -
          width / 2,
      );
      const placed = { x: x + width / 2, y, width, letters };
      x += width + space;
      return placed;
    });
    return { words, total: y + size };
  }

  private put(glyph: Glyph, x: number, y: number, turn: number, opacity: number, light: number): void {
    const { style } = glyph.element;
    if (opacity < 0.004) {
      if (glyph.hidden !== true) {
        style.visibility = 'hidden';
        glyph.hidden = true;
      }
      return;
    }
    if (glyph.hidden !== false) {
      style.visibility = 'visible';
      glyph.hidden = false;
    }
    glyph.x = x;
    glyph.y = y;
    style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) translate(-50%,-50%) perspective(900px) rotateY(${turn.toFixed(4)}rad)`;
    style.opacity = opacity.toFixed(3);
    const level = Math.round(237 * light);
    if (glyph.level !== level) {
      glyph.level = level;
      style.color = `rgb(${level},${level},${level - 2})`;
    }
  }

  /** Letters give way to the pointer with a quarter turn and fall back slowly. */
  private giveWay(glyph: Glyph, arrived: number): number {
    const { pointer, view, clock } = this.stage;
    let to = 0;
    if (pointer.active && arrived > 0.9) {
      const distance = Math.hypot(glyph.x - pointer.x, (glyph.y - pointer.y) * 1.15);
      to = QUARTER * 0.94 * io(1 - distance / (view.phone ? 70 : 115));
    }
    const { away } = glyph;
    if (to === 0 && Math.abs(away.x) + Math.abs(away.v) < 0.001) {
      away.x = 0;
      away.v = 0;
      return 0;
    }
    const leaving = to > away.x;
    return spring(away, to, clock.dt, leaving ? 95 : 26, leaving ? 16 : 7.2);
  }
}
