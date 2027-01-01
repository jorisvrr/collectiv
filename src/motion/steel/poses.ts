import { clamp, io2, lerp, QUARTER } from '../core/easing';
import { PLATES, type Story } from '../core/story';
import type { Viewport } from '../core/viewport';
import type { Placement, PlatePlacement } from './types';

/** How the plates stand in relation to each other and to the camera. */
export interface Arrangement {
  angles: number[];
  offsets: number[];
  tilt: number;
  azimuth: number;
  elevation: number;
  dim: number;
  warmth: number;
}

/** An arrangement at a place on the screen, in CSS pixels. */
export interface Pose extends Arrangement, Placement {
  /** How far dragging turns the object. */
  grab?: number;
  /** Opacity of the complete object. */
  fade?: number;
  /** Loose plates in the timeline. */
  plates?: PlatePlacement[] | null;
}

export interface PoseOptions extends Placement {
  /** Distance between the plates at the outer ends. */
  spread?: number;
  /** Turn of the outer plates in radians. */
  twist?: number;
  /** Tipped over, 0 to 1. */
  tipped?: number;
  /** Quarter turns for each plate. */
  quarters?: readonly number[];
  azimuth?: number;
  elevation?: number;
  warmth?: number;
}

/** Distance of a plate from the middle plate, -1 to 1. */
export const fromMiddle = (plate: number): number => (plate / (PLATES - 1) - 0.5) * 2;

/** Size of the object in the hero. */
export const baseSize = ({ width, height, phone, unit }: Viewport): number =>
  phone ? Math.min(width * 1.5, height * 0.78) : 900 * unit;

export const createPose = (story: Story, options: PoseOptions): Pose => {
  const angles: number[] = [];
  const offsets: number[] = [];
  for (let k = 0; k < PLATES; k++) {
    const f = fromMiddle(k);
    angles.push(
      (options.twist ?? 0) * f + (options.quarters?.[k] ?? 0) * QUARTER + story.turning[k].x + story.hover[k] * 0.07,
    );
    offsets.push((options.spread ?? 0) * f);
  }
  return {
    angles,
    offsets,
    tilt: -QUARTER * (options.tipped ?? 0),
    azimuth: options.azimuth ?? 31,
    elevation: options.elevation ?? 18,
    dim: 1,
    warmth: options.warmth ?? 0,
    x: options.x,
    y: options.y,
    size: options.size,
  };
};

const mixed = ['tilt', 'azimuth', 'elevation', 'dim', 'warmth', 'x', 'y', 'size'] as const;

/** The state between two poses, 0 to 1. */
export const blendPoses = (a: Pose, b: Pose, progress: number): Pose => {
  const t = io2(progress);
  if (t <= 0) return a;
  if (t >= 1) return b;
  const pose = {
    angles: a.angles.map((v, i) => lerp(v, b.angles[i], t)),
    offsets: a.offsets.map((v, i) => lerp(v, b.offsets[i], t)),
  } as Pose;
  for (const key of mixed) pose[key] = lerp(a[key], b[key], t);
  return pose;
};

/** Walks through a list of poses: 1.5 is halfway between the second and the third. */
export const walkPoses = (poses: Pose[], progress: number): Pose => {
  const i = clamp(Math.floor(progress), 0, poses.length - 1);
  return blendPoses(poses[i], poses[Math.min(i + 1, poses.length - 1)], progress - i);
};
