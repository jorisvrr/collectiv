import { site } from '@/config/site';
import { context2d } from '../core/dom';
import type { Frame, Scene, Stage } from '../core/scene';
import { Bars } from './bars';

/** Samples in each direction for one bar. */
const SAMPLES = 4;

/** The name as a field of small bars that stand up from left to right and respond to the pointer. */
export class Wordmark implements Scene {
  private bars: Bars | null = null;
  private progress = 0;

  constructor(
    private readonly stage: Stage,
    private readonly canvas: HTMLCanvasElement,
  ) {}

  /** One line, or three lines of three letters on a phone. */
  layout(): void {
    const { phone } = this.stage.view;
    const letters = [...site.name];
    const lines = phone
      ? Array.from({ length: Math.ceil(letters.length / 3) }, (_, i) => letters.slice(i * 3, i * 3 + 3).join(''))
      : [site.name];
    const columns = phone ? 66 : 198;
    const aspect = phone ? 1.3 : 1.15;
    const width = columns * SAMPLES;

    const c = context2d(document.createElement('canvas'), { willReadFrequently: true });
    const font = (size: number) => this.stage.text.font(700, size);
    c.canvas.width = width;
    c.font = font(100);
    const widest = Math.max(...lines.map((line) => c.measureText(line).width));
    const size = ((100 * (width - 8)) / widest) * (phone ? 0.97 : 1);
    const lineHeight = Math.round((size * (phone ? 0.86 : 0.74)) / SAMPLES / aspect);
    const rows = lineHeight * lines.length + 1;
    c.canvas.height = rows * SAMPLES;
    c.font = font(size);
    c.setTransform(1, 0, 0, 1 / aspect, 0, 0);
    c.fillStyle = '#fff';
    lines.forEach((line, j) => {
      const widths = [...line].map((letter) => c.measureText(letter).width);
      const gap = (width - 8 - widths.reduce((sum, w) => sum + w, 0)) / Math.max(1, line.length - 1);
      let x = 4;
      [...line].forEach((letter, i) => {
        c.fillText(letter, x, (lineHeight * (j + 1) - 1) * SAMPLES * aspect);
        x += widths[i] + gap;
      });
    });
    const { data } = c.getImageData(0, 0, width, rows * SAMPLES);
    const covered = (column: number, row: number) => {
      let sum = 0;
      for (let j = 0; j < SAMPLES; j++)
        for (let i = 0; i < SAMPLES; i++) sum += data[((row * SAMPLES + j) * width + column * SAMPLES + i) * 4 + 3];
      return sum > 255 * 8;
    };

    this.canvas.style.height = `${((rows * this.canvas.clientWidth) / columns) * aspect}px`;
    this.bars = new Bars(this.stage, this.canvas, {
      columns,
      rows,
      upright: covered,
      thickness: 0.3,
      length: 0.9,
      sweep: true,
      dark: 40,
    });
    this.progress = 0;
  }

  update({ dt }: Frame): void {
    const { view, pointer } = this.stage;
    const box = this.canvas.getBoundingClientRect();
    if (box.top < view.height && box.bottom > 0) {
      if ((view.height - box.top) / box.height > 0.35) this.progress = Math.min(1, this.progress + dt / 1.5);
      this.bars?.update(
        view.reduced ? 1 : this.progress,
        pointer.active ? pointer.x - box.left : -999,
        pointer.active ? pointer.y - box.top : -999,
        view.phone ? 62 : view.width * 0.085,
      );
    } else if (box.top > view.height * 1.5) this.progress = 0;
  }
}
