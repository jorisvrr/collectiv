import { clamp, io } from '../core/easing';
import { context2d } from '../core/dom';
import type { Stage } from '../core/scene';

const SPACING = 11;

/** The line of the timeline: fine marks that stand up around the pointer. */
export class Rule {
  private readonly context: CanvasRenderingContext2D;
  private ratio = 1;
  private drawn = '';

  constructor(
    private readonly stage: Stage,
    private readonly canvas: HTMLCanvasElement,
  ) {
    this.context = context2d(canvas);
  }

  layout(): void {
    const { width, height, ratio } = this.stage.view;
    this.ratio = ratio;
    this.canvas.width = width * ratio;
    this.canvas.height = height * ratio;
    this.drawn = '';
  }

  /** from and to: ends of the line on the screen. top: top of the stage. */
  show(from: number, to: number, top: number, handover: number): void {
    const { pointer, view } = this.stage;
    const { width, height, reduced } = view;
    const middle = height / 2;
    const px = pointer.active ? pointer.x : -999;
    const py = pointer.active ? pointer.y - top : -999;
    const fade = reduced ? 1 : 1 - io((handover - 0.1) / 0.8);
    const state = [from.toFixed(1), Math.round(px), Math.round(py), fade.toFixed(3)].join();
    if (state === this.drawn) return;
    this.drawn = state;

    const c = this.context;
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.clearRect(0, 0, width, height);
    if (fade <= 0) return;
    c.lineWidth = 1;
    const near = reduced ? 0 : Math.exp(-Math.pow((py - middle) / 130, 2));
    for (let i = Math.max(0, Math.ceil(-from / SPACING)); ; i++) {
      const x = from + i * SPACING;
      if (x > to) break;
      const distance = Math.abs(x - px);
      const response = near * Math.exp((-distance * distance) / 5200);
      const length = 5 + 34 * response;
      const start = clamp(i / 14) * fade;
      c.strokeStyle = `rgba(237,237,235,${((0.2 + 0.6 * response) * start).toFixed(3)})`;
      c.beginPath();
      c.moveTo(Math.round(x) + 0.5, middle - length);
      c.lineTo(Math.round(x) + 0.5, middle + length);
      c.stroke();
    }
    c.fillStyle = `rgba(237,237,235,${(0.32 * fade).toFixed(3)})`;
    const left = Math.max(0, from);
    if (to > from) c.fillRect(left, Math.round(middle), to - left, 1);
  }
}
