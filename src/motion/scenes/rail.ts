import { clamp, io2 } from '../core/easing';

export interface RailOptions {
  /** Distance the rail travels sideways. */
  distance: number;
  /** Distance between two moments. */
  gap: number;
  /** Unit of scrolling: the height of the screen, at least 620. */
  unit: number;
  phone: boolean;
}

/**
 * Movement of the timeline as a function of the scroll position s, in pixels from the start of the section.
 * It starts gently, runs at a constant speed and then brakes over a long distance,
 * so Vandaag comes to rest instead of stopping. Speed and its change have no jumps.
 */
export class Rail {
  /** Pixels sideways for each pixel of scrolling. */
  readonly speedLimit: number;
  /** Lengths of the three parts. */
  readonly start: number;
  readonly constant: number;
  readonly brake: number;
  /** The rail stands still from here. */
  readonly stop: number;
  /** End of the rest at Vandaag. The large text begins. */
  readonly hold: number;
  /** End of the section. The last part lies below the large text. */
  readonly length: number;

  constructor({ distance, gap, unit, phone }: RailOptions) {
    const braking = gap * (phone ? 2.1 : 2.5);
    this.speedLimit = phone ? 1.9 : 2.3;
    this.start = unit * 0.55;
    this.brake = (2 * braking) / this.speedLimit;
    this.constant = (distance - braking) / this.speedLimit - this.start / 2;
    this.stop = this.start + this.constant + this.brake;
    this.hold = this.stop + unit;
    this.length = this.hold + unit * 1.5;
  }

  position(s: number): number {
    const a = clamp(s / this.start);
    const b = clamp((s - this.start - this.constant) / this.brake);
    return (
      this.speedLimit *
      (this.start * (a * a * a - a ** 4 / 2) +
        clamp(s - this.start, 0, this.constant) +
        this.brake * (b - b ** 3 + b ** 4 / 2))
    );
  }

  speed(s: number): number {
    return this.speedLimit * io2(s / this.start) * (1 - io2((s - this.start - this.constant) / this.brake));
  }
}
