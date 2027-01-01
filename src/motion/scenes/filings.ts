import { clamp, follow, io, lerp } from '../core/easing';
import { context2d } from '../core/dom';
import type { Stage } from '../core/scene';

/** The marks are drawn in groups of equal brightness, which is much faster than one by one. */
const GROUPS = 6;

/**
 * Small steel filings behind the large text. They point towards the pointer, or towards a slowly moving point
 * when there is no pointer. They appear where the object goes dark, and leave together with the words.
 */
export class Filings {
  private readonly context: CanvasRenderingContext2D;
  private ratio = 1;
  private spacing = 26;
  private columns = 0;
  private rows = 0;
  private angles = new Float32Array(0);
  private x: number | null = null;
  private y: number | null = null;

  constructor(
    private readonly stage: Stage,
    private readonly canvas: HTMLCanvasElement,
  ) {
    this.context = context2d(canvas);
  }

  layout(): void {
    const { width, height, phone, ratio } = this.stage.view;
    this.ratio = ratio;
    this.canvas.width = width * ratio;
    this.canvas.height = height * ratio;
    this.spacing = phone ? 27 : Math.max(26, width / 48);
    this.columns = Math.ceil(width / this.spacing);
    this.rows = Math.ceil(height / this.spacing);
    this.angles = new Float32Array(this.columns * this.rows);
  }

  /** q: progress of the large text. leave: 0 to 1 while the words leave. px and py: pointer inside the stage. */
  show(q: number, leave: number, px: number, py: number): void {
    const { stage, context: c, spacing } = this;
    const { width, height } = stage.view;
    const { now, dt } = stage.clock;
    const live = stage.pointer.active && now - stage.pointer.moved < 6;
    const targetX = live ? px : width * (0.5 + 0.34 * Math.sin(q * 1.5 + now * 0.11));
    const targetY = live ? py : height * (0.5 + 0.3 * Math.cos(q * 1.1 + now * 0.13));
    const object = 1 - io((q - 0.9) / 0.9);
    const x = (this.x = follow(this.x ?? targetX, lerp(targetX, width * 0.5, object), dt, 5));
    const y = (this.y = follow(this.y ?? targetY, lerp(targetY, height * 0.5, object), dt, 5));

    const visible = io((q - 0.35) / 1.1) * (1 - leave);
    const turn = 1 - Math.exp(-dt * 7);
    const reach = Math.min(width, 1200) * 0.3;
    const paths = Array.from({ length: GROUPS }, () => new Path2D());
    for (let row = 0, i = 0; row < this.rows; row++)
      for (let column = 0; column < this.columns; column++, i++) {
        const cx = (column + 0.5) * spacing;
        const cy = (row + 0.5) * spacing;
        const dx = cx - x;
        const dy = cy - y;
        const near = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
        let step = Math.atan2(dy, dx) + (1 - near) * 0.9 - this.angles[i];
        step -= Math.PI * Math.round(step / Math.PI);
        this.angles[i] += step * turn;
        const length = spacing * (0.09 + 0.3 * near);
        const ex = Math.cos(this.angles[i]) * length;
        const ey = Math.sin(this.angles[i]) * length;
        const path = paths[clamp(Math.floor(near * GROUPS), 0, GROUPS - 1)];
        path.moveTo(cx - ex, cy - ey);
        path.lineTo(cx + ex, cy + ey);
      }
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.clearRect(0, 0, width, height);
    c.lineWidth = 1.2;
    paths.forEach((path, group) => {
      c.strokeStyle = `rgba(190,196,202,${((0.09 + (0.36 * group) / (GROUPS - 1)) * visible).toFixed(3)})`;
      c.stroke(path);
    });
  }
}
