import { clamp, follow, io, QUARTER } from '../core/easing';
import { flag, part } from '../core/dom';
import type { Frame, Stage } from '../core/scene';
import { createSpring, spring } from '../core/spring';
import { PLATES, type Story } from '../core/story';
import { baseSize, blendPoses, createPose, walkPoses, type Pose } from '../steel/poses';
import type { Cadence, Quality } from '../steel/quality';
import type { SteelSurface } from '../steel/surface';
import type { ObjectState } from '../steel/types';
import type { Hero } from './hero';
import type { Timeline } from './timeline';

/** Pictures that are averaged while nothing moves. After that the object costs nothing. */
const AVERAGED = 26;
/** Below this size nothing is visible. */
const SMALLEST = 4;
/** Seconds out of sight before the large buffers on the graphics card are released. */
const REST_AFTER = 4;
/** Movement of the pointer in pixels up to which a press is a click. */
const CLICK = 5;

type Drag = { x: number; y: number; plate: number; azimuth: number; elevation: number; moved: number; mouse: boolean };

/** Decides where the steel object is and how its plates stand, for every scroll position. Draws only when something changed. */
export class SteelObject {
  private readonly membershipArea: HTMLElement;
  private readonly invitationArea: HTMLElement;
  private membershipTop = 0;
  private membershipEnd = 0;
  /** Followed index of the open benefit. */
  private benefit = 0;
  private readonly light = { x: 0, y: 0 };
  /** What dragging adds to the camera. Springs back. */
  private readonly azimuth = createSpring();
  private readonly elevation = createSpring();
  private drag: Drag | null = null;
  /** Plate under the mouse, or -1. */
  private picked = -1;
  private state: ObjectState | null = null;
  private drawn = '';
  private averaged = 0;
  private opacity = '';
  private shown: 'nothing' | 'object' | 'still' | '' = '';
  private hiddenSince = 0;
  private resting = false;
  /** The last frame drew a picture while something moved. */
  private moving = false;

  constructor(
    private readonly stage: Stage,
    private readonly story: Story,
    private readonly surface: SteelSurface,
    private readonly quality: Quality,
    private readonly cadence: Cadence,
    private readonly hero: Hero,
    private readonly timeline: Timeline,
    private readonly membership: HTMLElement,
    invitation: HTMLElement,
  ) {
    this.membershipArea = part(membership, 'object-area');
    this.invitationArea = part(invitation, 'object-area');
    const { signal } = stage;
    window.addEventListener('pointerdown', (e) => this.press(e), { signal });
    window.addEventListener('pointermove', (e) => this.move(e), { signal });
    window.addEventListener('pointerup', () => this.release(true), { signal });
    window.addEventListener('pointercancel', () => this.release(false), { signal });
  }

  /** Runs before all other scenes, because it only needs the size of the screen. */
  layout(): void {
    const { view } = this.stage;
    if (this.surface.resize(view.ratio)) this.redraw();
    this.membershipTop = view.top(this.membership);
    this.membershipEnd = this.membershipTop + this.membership.offsetHeight;
  }

  /** The next frame draws again, also when nothing changed. */
  redraw(): void {
    this.drawn = '';
    this.averaged = 0;
    this.shown = '';
    this.opacity = '';
  }

  update(frame: Frame, elapsed: number): void {
    const { dt, now } = frame;
    const pose = this.pose(dt);
    this.moveParts(dt);
    if (!this.moving) this.cadence.sample(elapsed);
    const moved = this.moving;
    this.moving = false;
    if (!pose || pose.size < SMALLEST) {
      this.hide(now);
      return;
    }
    const opacity = (pose.fade ?? 1).toFixed(3);
    if (opacity !== this.opacity) {
      this.opacity = opacity;
      this.surface.canvas.style.opacity = opacity;
      this.surface.still.style.opacity = opacity;
    }
    const { renderer } = this.surface;
    if (!renderer) {
      this.showStill(pose);
      return;
    }
    if (this.shown !== 'object') {
      this.shown = 'object';
      this.surface.canvas.style.visibility = 'visible';
      this.surface.still.style.display = 'none';
    }
    this.resting = false;

    const state = (this.state = this.toDevice(pose));
    this.respond(state, pose, now, dt);
    const signature = describe(state);
    const still = signature === this.drawn;
    if (still && this.averaged > AVERAGED) return;
    this.averaged = still ? this.averaged + 1 : 0;
    this.drawn = signature;
    const full = this.quality.still >= 0.8;
    const scale = still ? this.quality.still : this.quality.moving;
    renderer.draw(state, {
      still,
      scale,
      rays: full && pose.warmth > 0.05 ? 4 : still ? 3 : 2,
      second: still && full ? 2 : 1,
    });
    if (still) return;
    this.moving = true;
    if (moved) this.quality.measure(now, elapsed);
  }

  /** Arrangement and place for the current scroll position, or null when the object is not on the page. */
  private pose(dt: number): Pose | null {
    const { view } = this.stage;
    const { width: W, height: H, y, reduced, phone } = view;
    const { hero, timeline, story } = this;
    if (reduced) {
      if (y < H) {
        const pose = hero.pose();
        return { ...pose, y: pose.y - y };
      }
    } else {
      if (y <= hero.end) return hero.pose();
      if (y > timeline.top - H && y < timeline.top + timeline.rail.length + H) {
        const pose = timeline.pose();
        return pose.fade > 0.004 ? pose : null;
      }
    }
    const area = this.membershipArea.getBoundingClientRect();
    if (y < this.membershipEnd && (area.top < H || !reduced)) {
      this.benefit = follow(this.benefit, reduced ? 0 : story.benefit, dt, 3.4);
      const pose = walkPoses(this.benefits(area), this.benefit);
      if (reduced || y > this.membershipTop) return pose;
      // the object stays in place while the hero text leaves and the benefits arrive
      return blendPoses(hero.pose(), pose, (y - hero.end) / (this.membershipTop - hero.end));
    }
    const box = this.invitationArea.getBoundingClientRect();
    if (box.top < H && box.bottom > 0) {
      const close = io((H - box.top) / (H * 1.05));
      return createPose(story, {
        x: box.left + box.width * (phone ? 0.5 : 0.56),
        y: box.top + box.height * (phone ? 0.52 : 0.55),
        size: phone ? Math.min(W * 1.15, box.height * 1.25) : Math.min(baseSize(view) * 1.08, W * 0.6),
        spread: 0.5 * (1 - close),
        twist: 0.7 * (1 - close),
        azimuth: 11 + 24 * (1 - close),
        elevation: 14,
        warmth: close,
      });
    }
    return null;
  }

  /** Every benefit has its own arrangement of the plates. */
  private benefits(area: DOMRect): Pose[] {
    const { view } = this.stage;
    const { width: W, reduced } = view;
    const wide = area.width > W * 0.7; // one column: the object stands above the text
    const size = wide ? Math.min(area.height * 1.5, W * 1.2) : Math.min(baseSize(view) * 1.02, W * 0.56);
    const at = {
      x: area.left + area.width / 2,
      y: (reduced ? area.top : Math.min(area.top, 0)) + area.height * (wide ? 0.55 : 0.5),
      size,
    };
    const { story } = this;
    return [
      createPose(story, { ...at, quarters: [0, 0, -1, 0, 1, 0, 0], azimuth: 24 }),
      createPose(story, { ...at, size: size * 0.86, spread: 0.62, azimuth: 58, elevation: 12 }),
      createPose(story, {
        ...at,
        size: size * (wide ? 0.62 : 0.84),
        spread: 0.58,
        twist: 0.62,
        tipped: 1,
        quarters: [-1, 0, 0, 0, 0, 0, 1],
        azimuth: 40,
        elevation: 16,
      }),
      createPose(story, {
        ...at,
        size: size * (wide ? 0.84 : 1),
        tipped: 1,
        quarters: [0, 0, 1, 0, -1, 0, 0],
        azimuth: 52,
        elevation: 20,
      }),
    ];
  }

  /** Light that follows the pointer, turning plates and the camera that springs back. */
  private moveParts(dt: number): void {
    const { view, pointer } = this.stage;
    const { story, light } = this;
    light.x = follow(light.x, pointer.active ? clamp((pointer.x / view.width) * 2 - 1, -1, 1) : 0, dt, 4);
    light.y = follow(light.y, pointer.active ? clamp(1 - (pointer.y / view.height) * 2, -1, 1) : 0, dt, 4);
    for (let k = 0; k < PLATES; k++) {
      const turning = story.turning[k];
      const target = story.turns[k] * QUARTER;
      if (Math.abs(turning.x - target) + Math.abs(turning.v) > 1e-4) spring(turning, target, dt, 46, 8.2);
    }
    if (this.drag) return;
    spring(this.azimuth, 0, dt, 9, 4.6);
    spring(this.elevation, 0, dt, 9, 4.6);
  }

  private toDevice(pose: Pose): ObjectState {
    const r = this.surface.ratio;
    const grab = pose.grab ?? 1;
    return {
      angles: pose.angles,
      offsets: pose.offsets,
      tilt: pose.tilt,
      azimuth: pose.azimuth + this.azimuth.x * grab,
      elevation: clamp(pose.elevation + this.elevation.x * grab, -35, 60),
      dim: pose.dim,
      warmth: pose.warmth,
      light: [this.light.x, this.light.y * 0.8],
      view: { x: pose.x * r, y: pose.y * r, size: pose.size * r },
      plates: pose.plates?.map((p) => ({ ...p, x: p.x * r, y: p.y * r, size: p.size * r })) ?? null,
    };
  }

  /** The plate under the mouse turns a little. */
  private respond(state: ObjectState, pose: Pose, now: number, dt: number): void {
    const { pointer, view } = this.stage;
    const r = this.surface.ratio;
    const listens = pointer.active && pointer.moved > now - 4 && !pose.plates && !this.drag && !view.phone;
    this.picked = listens ? (this.surface.renderer?.pick(state, pointer.x * r, pointer.y * r) ?? -1) : -1;
    const { hover } = this.story;
    for (let k = 0; k < PLATES; k++) {
      const value = follow(hover[k], k === this.picked ? 1 : 0, dt, 7);
      hover[k] = value < 0.002 ? 0 : value > 0.998 ? 1 : value;
    }
  }

  private hide(now: number): void {
    this.picked = -1;
    this.state = null;
    if (this.shown !== 'nothing') {
      this.shown = 'nothing';
      this.hiddenSince = now;
      this.drawn = '';
      this.surface.renderer?.clear();
      this.surface.canvas.style.visibility = 'hidden';
      this.surface.still.style.display = 'none';
    }
    if (this.resting || now - this.hiddenSince < REST_AFTER) return;
    this.resting = true;
    this.surface.renderer?.rest();
  }

  private showStill(pose: Pose): void {
    const { canvas, still } = this.surface;
    this.state = null;
    this.picked = -1;
    if (this.shown !== 'still') {
      this.shown = 'still';
      canvas.style.visibility = 'hidden';
      still.style.display = 'block';
    }
    // one picture cannot fall apart into seven plates, so it leaves until they are together again
    flag(still, 'data-apart', Boolean(pose.plates));
    if (!pose.plates) still.style.transform = `translate(${pose.x}px,${pose.y}px) scale(${pose.size / 200})`;
  }

  /** Click: a quarter turn. Drag: look around the object. */
  private press(e: PointerEvent): void {
    const mouse = e.pointerType === 'mouse';
    if (e.button || (mouse && this.picked < 0)) return;
    if ((e.target as Element).closest('a,button,input,label,summary')) return;
    const { state, surface } = this;
    const r = surface.ratio;
    let plate = this.picked;
    if (!mouse)
      plate = state && !state.plates ? (surface.renderer?.pick(state, e.clientX * r, e.clientY * r) ?? -1) : -1;
    if (plate < 0) return;
    this.drag = {
      x: e.clientX,
      y: e.clientY,
      plate,
      azimuth: this.azimuth.x,
      elevation: this.elevation.x,
      moved: 0,
      mouse,
    };
    if (mouse) e.preventDefault();
  }

  private move(e: PointerEvent): void {
    const { drag } = this;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved <= CLICK) return;
    const azimuth = drag.azimuth - dx * 0.32;
    this.azimuth.v = ((azimuth - this.azimuth.x) / Math.max(this.stage.clock.dt, 0.008)) * 0.3;
    this.azimuth.x = azimuth;
    if (drag.mouse) this.elevation.x = drag.elevation + dy * 0.16;
  }

  private release(completed: boolean): void {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;
    if (completed && drag.moved <= CLICK) this.story.turnPlate(drag.plate, drag.plate % 2 ? 1 : -1);
  }
}

/** Two states with the same description give the same picture. */
const describe = (s: ObjectState): string =>
  [
    ...s.angles,
    ...s.offsets,
    s.tilt,
    s.azimuth,
    s.elevation,
    s.dim,
    s.warmth,
    ...s.light,
    s.view.x,
    s.view.y,
    s.view.size,
    ...(s.plates ?? []).flatMap((p) => [p.x, p.y, p.size]),
  ]
    .map((value) => value.toFixed(3))
    .join();
