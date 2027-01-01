import { clamp, lerp, random } from '../core/easing';
import { context2d } from '../core/dom';
import type { Stage } from '../core/scene';

/** Number of drawn positions of a bar for half a turn. */
const POSITIONS = 60;

export interface BarsOptions {
  columns: number;
  rows: number;
  /** Number of bars. The last row may be incomplete. */
  total?: number;
  /** Bars that stand up when the field has turned. */
  upright: (column: number, row: number, index: number) => boolean;
  /** Thickness and length as part of the space for one bar. */
  thickness: number;
  length: number;
  /** Brightness of a bar that lies down. */
  dark: number;
  /** Turn from left to right instead of in random order. */
  sweep?: boolean;
}

/**
 * A field of small bars. A bar that lies down is dark, a bar that stands up is light: the quarter turn of the object, very small.
 * Every position of a bar is drawn once. After that only the bars that move are copied to the screen.
 */
export class Bars {
  readonly columns: number;
  private readonly total: number;
  private readonly context: CanvasRenderingContext2D;
  private readonly on: Uint8Array;
  private readonly angle: Float32Array;
  private readonly velocity: Float32Array;
  private readonly order: Float32Array;
  private readonly shown: Int16Array;
  private readonly sprite = document.createElement('canvas');
  private readonly width: number;
  private readonly height: number;
  private readonly ratio: number;
  private readonly spriteWidth: number;
  private readonly spriteHeight: number;

  constructor(
    private readonly stage: Stage,
    readonly canvas: HTMLCanvasElement,
    private readonly options: BarsOptions,
  ) {
    const { columns, rows, upright } = options;
    this.columns = columns;
    this.context = context2d(canvas);
    const total = (this.total = options.total ?? columns * rows);
    this.on = Uint8Array.from({ length: total }, (_, i) => (upright(i % columns, Math.floor(i / columns), i) ? 1 : 0));
    this.angle = new Float32Array(total);
    this.velocity = new Float32Array(total);
    this.order = Float32Array.from({ length: total }, (_, i) => random(i));
    this.shown = new Int16Array(total).fill(-1);

    const ratio = (this.ratio = stage.view.ratio);
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    canvas.width = this.width * ratio;
    canvas.height = this.height * ratio;
    const cellWidth = this.width / columns;
    const cellHeight = this.height / rows;
    const w = (this.spriteWidth = Math.floor(cellWidth * ratio));
    const h = (this.spriteHeight = Math.floor(cellHeight * ratio));
    const length = options.length * Math.min(cellWidth, cellHeight) * ratio;
    const thickness = options.thickness * cellWidth * ratio;
    this.sprite.width = w * POSITIONS;
    this.sprite.height = h;
    const c = context2d(this.sprite);
    for (let i = 0; i < POSITIONS; i++) {
      const turn = (i / POSITIONS) * Math.PI;
      const grey = Math.round(lerp(options.dark, 237, Math.pow(Math.abs(Math.sin(turn)), 1.6)));
      c.setTransform(1, 0, 0, 1, w * i + w / 2, h / 2);
      c.rotate(turn);
      c.fillStyle = `rgb(${grey},${grey},${grey})`;
      c.fillRect(-length / 2, -thickness / 2, length, thickness);
    }
  }

  /** progress: how far the field has turned, 0 to 1. x and y: pointer inside the canvas. reach: influence of the pointer in pixels. */
  update(progress: number, x: number, y: number, reach: number): void {
    const { columns, total, angle, velocity, on, order, shown, spriteWidth: w, spriteHeight: h, ratio, context } = this;
    if (!w || !h) return;
    const cellWidth = this.width / columns;
    const cellHeight = this.height / this.options.rows;
    const { dt } = this.stage.clock;
    for (let i = 0; i < total; i++) {
      const cx = ((i % columns) + 0.5) * cellWidth;
      const cy = (Math.floor(i / columns) + 0.5) * cellHeight;
      let to = 0;
      if (on[i])
        to = progress >= 1 ? 1 : clamp((progress * 1.35 - (this.options.sweep ? cx / this.width : order[i])) / 0.35);
      const distance = Math.hypot(cx - x, cy - y);
      if (distance < reach) to += 1 - distance / reach;
      const rest = to - angle[i];
      if (Math.abs(rest) + Math.abs(velocity[i]) < 0.002) {
        angle[i] = to;
        velocity[i] = 0;
      } else {
        velocity[i] += ((Math.abs(rest) > 0.3 ? 60 : 34) * rest - 9.5 * velocity[i]) * dt;
        angle[i] += velocity[i] * dt;
      }
      const position = ((Math.round((angle[i] * POSITIONS) / 2) % POSITIONS) + POSITIONS) % POSITIONS;
      if (position === shown[i]) continue;
      shown[i] = position;
      const left = Math.round(cx * ratio - w / 2);
      const top = Math.round(cy * ratio - h / 2);
      context.clearRect(left, top, w, h);
      context.drawImage(this.sprite, position * w, 0, w, h, left, top, w, h);
    }
  }
}
