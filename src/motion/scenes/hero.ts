import { clamp, follow, io, lerp, QUARTER, settle } from '../core/easing';
import type { Frame, Scene, Stage } from '../core/scene';
import { PLATES, type Story } from '../core/story';
import { baseSize, fromMiddle, type Arrangement, type Pose } from '../steel/poses';
import { Introduction } from './introduction';

/** T is the position in the choreography. 0 to AUTOPLAY runs by itself, AUTOPLAY to END follows the scroll. */
const AUTOPLAY = 2.3;
export const END = 10.4;

/** Quarter turns from which the plates start while loading. */
const START_TURNS = [-1.5, 1.7, -2.4, 1.4, -1.75, 2.5, -1.33];

/** Loading, hero and introduction. */
export class Hero implements Scene {
  /** Scroll position where the hero ends. */
  end = 0;
  private top = 0;
  private T = 0;
  private played = 0;
  private scrolled = 0;
  private size = 0;
  private centre = [0, 0];
  private aside = [0, 0];
  private readonly introduction: Introduction | null;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly section: HTMLElement,
    container: HTMLElement,
  ) {
    this.introduction = stage.view.reduced ? null : new Introduction(stage, container);
  }

  layout(): void {
    const { view } = this.stage;
    const { width, height, phone } = view;
    this.top = view.top(this.section);
    this.end = this.top + this.section.offsetHeight - height;
    this.size = baseSize(view);
    this.centre = [width / 2, height / 2];
    this.aside = phone ? [width * 0.5, height * 0.31] : [width * 0.735, height * 0.5];
    this.introduction?.layout();
  }

  update({ dt }: Frame): void {
    const { view } = this.stage;
    if (view.reduced) {
      this.T = AUTOPLAY;
      return;
    }
    const progress = clamp((view.y - this.top) / (this.end - this.top));
    if (this.story.grow >= 0.35 || progress > 0)
      this.played = Math.min(AUTOPLAY, this.played + dt * (progress > 0.02 ? 2.6 : 1));
    const target = progress * (END - AUTOPLAY);
    this.scrolled = follow(this.scrolled, target, dt);
    if (Math.abs(this.scrolled - target) < 0.0004) this.scrolled = target;
    this.T = this.played < AUTOPLAY ? this.played : AUTOPLAY + this.scrolled;
    if (view.y > this.end + view.height * 1.1) return;
    this.introduction?.show(this.T);
  }

  dispose(): void {
    this.introduction?.dispose();
  }

  /** The object in the current frame. */
  pose(): Pose {
    const { T } = this;
    const grow = io(this.story.grow);
    const shrink = io((T - AUTOPLAY) / 3);
    const move = io((T - 3.7) / 2.9);
    return {
      ...this.arrangement(T),
      x: lerp(this.centre[0], this.aside[0], move),
      y: lerp(this.stage.view.height * 0.45, lerp(this.centre[1], this.aside[1], move), grow),
      size: this.size * lerp(1, 0.75, shrink) * lerp(0.29, 1, grow),
      grab: 1 - 0.6 * io((T - 3) / 2),
    };
  }

  /** Small while loading, then the choreography from the Blender study. */
  arrangement(T: number): Arrangement {
    const { story } = this;
    const t = T < AUTOPLAY ? T + 5 : 7.3 + (T - AUTOPLAY);
    const late = io((T - 6) / 1.6);
    const loading = story.load < 1;
    const angles: number[] = [];
    const offsets: number[] = [];
    for (let k = 0; k < PLATES; k++) {
      const f = fromMiddle(k);
      let angle = 0;
      if (loading) {
        const distance = Math.abs(k - 3) / 3;
        angle += START_TURNS[k] * QUARTER * (1 - settle((story.load - distance * 0.16) / 0.84));
      }
      if (k === 4) angle += QUARTER * io((t - 5.2) / 1.4);
      if (k === 2) angle -= QUARTER * io((t - 5.9) / 1.3);
      angle += io((t - 7.5 - Math.abs(f) * 0.15) / 3) * 0.55 * f + Math.max(0, T - 4.5) * 0.016 * f;
      if (k === 0 || k === 4) angle += QUARTER * late * (k ? 1 : -1);
      angles.push(angle + story.turning[k].x + story.hover[k] * 0.07);
      offsets.push(io((t - 7.8) / 3) * 0.62 * f);
    }
    const camera = io((T - 2.4) / 3.4);
    return {
      angles,
      offsets,
      tilt: -QUARTER * io((t - 7.4) / 2.8),
      azimuth: 31 + 7 * camera + Math.max(0, T - 2.3) * 0.35,
      elevation: lerp(18, 14, camera),
      dim: lerp(1, 0.8, camera),
      warmth: 0,
    };
  }
}
