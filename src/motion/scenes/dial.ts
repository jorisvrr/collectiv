import { clamp, follow } from '../core/easing';
import { context2d } from '../core/dom';
import type { Stage } from '../core/scene';

/* Angles in degrees, clockwise, 0 is right. Hole 0 is the digit 1, hole 9 is the digit 0 */
const HOLES = 10;
const STOP = 40;
const FORWARD = 420;
const BACK = 210;
const holeAngle = (hole: number): number => -20 - hole * 30;
const farthest = (hole: number): number => 60 + hole * 30;
const digit = (hole: number): number => (hole + 1) % 10;
/** Holes for 1, 9, 6 and 2. */
const YEAR = [0, 8, 5, 1];

type Hold = { hole: number; pointer: number; turn: number; moved: number };

/**
 * Rotary dial of a telephone. Turn a hole with the mouse or press it; the disc returns at its own speed.
 * Until somebody uses it, it dials the year 1962 by itself.
 */
export class Dial {
  private readonly context: CanvasRenderingContext2D;
  private turn = 0;
  private hold: Hold | null = null;
  /** Hole that is being dialled by itself or after a press. */
  private job: number | null = null;
  private number = '';
  private pause = 0.6;
  private used = false;
  private drawn = '';
  private width = 0;
  private height = 0;

  constructor(
    private readonly stage: Stage,
    readonly canvas: HTMLCanvasElement,
  ) {
    this.context = context2d(canvas);
    const { signal } = stage;
    canvas.addEventListener('pointerdown', (e) => this.press(e), { signal });
    window.addEventListener('pointermove', (e) => this.drag(e), { signal });
    window.addEventListener('pointerup', () => this.release(), { signal });
    window.addEventListener('pointercancel', () => (this.hold = null), { signal });
  }

  /** arrival: how far the moment has arrived, 0 to 1. */
  show(arrival: number): void {
    const { stage, canvas } = this;
    const { dt } = stage.clock;
    if (!canvas.clientHeight) return;
    const box = canvas.getBoundingClientRect();
    if (this.drawn && (box.right < 0 || box.left > stage.view.width)) return;

    if (this.hold) this.turn = follow(this.turn, this.hold.turn, dt, 24);
    else if (this.job !== null) {
      const end = farthest(this.job);
      this.turn = Math.min(end, this.turn + FORWARD * dt);
      if (this.turn >= end) {
        this.add(this.job);
        this.job = null;
      }
    } else if (this.turn > 0) this.turn = Math.max(0, this.turn - BACK * dt);
    else if (!this.used && !stage.view.reduced && arrival > 0.9) this.dialYear(dt);

    const { clientWidth: width, clientHeight: height } = canvas;
    const state = [this.turn.toFixed(2), this.number, width, height].join();
    if (state === this.drawn) return;
    this.drawn = state;
    this.draw(width, height);
  }

  private dialYear(dt: number): void {
    this.pause -= dt;
    if (this.pause >= 0) return;
    if (this.number.length >= YEAR.length) {
      this.number = '';
      this.pause = 0.8;
      return;
    }
    this.job = YEAR[this.number.length];
    this.pause = this.number.length === YEAR.length - 1 ? 3 : 0.35;
  }

  private add(hole: number): void {
    this.number = (this.number + digit(hole)).slice(-4);
  }

  private at(e: PointerEvent): { angle: number; distance: number } {
    const box = this.canvas.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    return { angle: (Math.atan2(y, x) * 180) / Math.PI, distance: Math.hypot(x, y) / (box.height / 2) };
  }

  private press(e: PointerEvent): void {
    if (e.button || (this.job !== null && this.used)) return;
    const { angle, distance } = this.at(e);
    if (distance < 0.46 || distance > 1) return;
    const hole = Math.round(((((holeAngle(0) - angle + this.turn) % 360) + 360) % 360) / 30) % 12;
    if (hole >= HOLES) return;
    if (!this.used) this.number = '';
    this.used = true;
    this.job = null;
    this.hold = { hole, pointer: angle, turn: this.turn, moved: 0 };
    e.preventDefault();
  }

  private drag(e: PointerEvent): void {
    const { hold } = this;
    if (!hold || e.pointerType !== 'mouse') return;
    const { angle } = this.at(e);
    let step = angle - hold.pointer;
    step -= 360 * Math.round(step / 360);
    hold.pointer = angle;
    hold.moved += Math.abs(step);
    hold.turn = clamp(hold.turn + step, 0, farthest(hold.hole));
  }

  private release(): void {
    const { hold } = this;
    if (!hold) return;
    this.hold = null;
    if (hold.moved < 4) this.job = hold.hole;
    else if (hold.turn > farthest(hold.hole) - 9) this.add(hold.hole);
  }

  private draw(width: number, height: number): void {
    const { canvas, context: c, stage } = this;
    const ratio = stage.view.ratio;
    if (this.width !== width || this.height !== height) {
      this.width = width;
      this.height = height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, width, height);
    c.translate(width / 2, height / 2);
    const radius = height / 2 - 2;
    const point = (angle: number, distance: number): [number, number] => {
      const a = (angle * Math.PI) / 180;
      return [Math.cos(a) * distance * radius, Math.sin(a) * distance * radius];
    };
    const line = (angle: number, from: number, to: number, colour: string, thickness = 1) => {
      c.strokeStyle = colour;
      c.lineWidth = thickness;
      c.beginPath();
      c.moveTo(...point(angle, from));
      c.lineTo(...point(angle, to));
      c.stroke();
    };
    /* The disc is a ring of fine marks, so its movement is visible everywhere */
    for (let i = 0; i < 120; i++) {
      const angle = i * 3 + this.turn;
      const light = 0.16 + 0.3 * Math.pow(Math.abs(Math.cos(((angle + 50) * Math.PI) / 180)), 3);
      line(angle, 0.93, 1, `rgba(237,237,235,${(light + 0.12).toFixed(3)})`);
      line(angle, 0.4, 0.46, `rgba(237,237,235,${light.toFixed(3)})`);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let hole = 0; hole < HOLES; hole++) {
      c.fillStyle = '#8f9193';
      c.font = stage.text.font(400, (radius * 0.13).toFixed(1));
      c.fillText(String(digit(hole)), ...point(holeAngle(hole), 0.7));
      const active = this.hold?.hole === hole || this.job === hole;
      c.strokeStyle = active ? '#ededeb' : 'rgba(237,237,235,.5)';
      c.lineWidth = active ? 1.6 : 1;
      c.beginPath();
      c.arc(...point(holeAngle(hole) + this.turn, 0.7), radius * 0.145, 0, 7);
      c.stroke();
    }
    line(STOP, 0.6, 0.98, '#ededeb', 2.5);
    c.fillStyle = '#ededeb';
    c.font = stage.text.font(300, (radius * 0.2).toFixed(1));
    c.fillText(this.number, 0, radius * 0.01);
  }
}
