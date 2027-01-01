import { DISTANCE, FOCAL, HALF_SIZE, plateStart, plateThickness, type Vec3 } from './scene';
import type { ObjectState, Placement } from './types';

export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const normalize = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The camera around the object. All vectors are in the space of the object, which can be tipped over. */
export interface Camera {
  position: Vec3;
  forward: Vec3;
  right: Vec3;
  up: Vec3;
  /** From the world to the space of the object. */
  toObject: (p: Vec3) => Vec3;
}

export const createCamera = ({
  tilt,
  azimuth,
  elevation,
}: Pick<ObjectState, 'tilt' | 'azimuth' | 'elevation'>): Camera => {
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const toObject = (p: Vec3): Vec3 => [p[0], ct * p[1] + st * p[2], -st * p[1] + ct * p[2]];
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  const world: Vec3 = [
    DISTANCE * Math.sin(a) * Math.cos(e),
    -DISTANCE * Math.cos(a) * Math.cos(e),
    DISTANCE * Math.sin(e),
  ];
  const forward = normalize(scale(world, -1));
  const right = normalize(cross(forward, [0, 0, 1]));
  const up = cross(right, forward);
  return { position: toObject(world), forward: toObject(forward), right: toObject(right), up: toObject(up), toObject };
};

/** Column-major view and projection matrix. */
export const viewProjection = ({ position, forward, right, up }: Camera): Float32Array => {
  const near = DISTANCE - 6;
  const far = DISTANCE + 6;
  const a = -(far + near) / (far - near);
  const b = (-2 * far * near) / (far - near);
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) {
    m[i * 4] = FOCAL * right[i];
    m[i * 4 + 1] = FOCAL * up[i];
    m[i * 4 + 2] = -a * forward[i];
    m[i * 4 + 3] = forward[i];
  }
  m[12] = -FOCAL * dot(right, position);
  m[13] = -FOCAL * dot(up, position);
  m[14] = a * dot(forward, position) + b;
  m[15] = -dot(forward, position);
  return m;
};

/** Smallest rectangle around the visible plates, in the same pixels as the placements. Top left origin. */
export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const projectBounds = (
  matrix: Float32Array,
  angles: readonly number[],
  offsets: readonly number[],
  placement: (plate: number) => Placement,
): Bounds => {
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (let k = 0; k < angles.length; k++) {
    const { x, y, size } = placement(k);
    if (size < 0.002) continue;
    const c = Math.cos(angles[k]);
    const s = Math.sin(angles[k]);
    const start = plateStart[k] + offsets[k];
    for (let corner = 0; corner < 8; corner++) {
      const lx = corner & 1 ? HALF_SIZE : -HALF_SIZE;
      const lz = corner & 2 ? HALF_SIZE : -HALF_SIZE;
      const px = c * lx + s * lz;
      const py = corner & 4 ? start + plateThickness[k] : start;
      const pz = -s * lx + c * lz;
      const w = matrix[3] * px + matrix[7] * py + matrix[11] * pz + matrix[15];
      const sx = x + ((matrix[0] * px + matrix[4] * py + matrix[8] * pz + matrix[12]) / w) * (size / 2);
      const sy = y - ((matrix[1] * px + matrix[5] * py + matrix[9] * pz + matrix[13]) / w) * (size / 2);
      bounds.left = Math.min(bounds.left, sx);
      bounds.right = Math.max(bounds.right, sx);
      bounds.top = Math.min(bounds.top, sy);
      bounds.bottom = Math.max(bounds.bottom, sy);
    }
  }
  return bounds;
};

/** Which plate lies under a point? Same camera and plate shapes as the picture. Returns -1 when there is none. */
export const pickPlate = (state: ObjectState, px: number, py: number): number => {
  const { x: cx, y: cy, size } = state.view;
  if (!size) return -1;
  const camera = createCamera(state);
  const k = 1 / FOCAL;
  const x = ((px - cx) / size) * 2 * k;
  const y = (-(py - cy) / size) * 2 * k;
  const direction = ([0, 1, 2] as const).map((i) => camera.forward[i] + camera.right[i] * x + camera.up[i] * y);
  const origin = camera.position;
  let nearest = 1e9;
  let plate = -1;
  for (let i = 0; i < plateStart.length; i++) {
    const c = Math.cos(state.angles[i]);
    const n = Math.sin(state.angles[i]);
    const start = plateStart[i] + state.offsets[i];
    const o = [c * origin[0] - n * origin[2], origin[1], n * origin[0] + c * origin[2]];
    const r = [c * direction[0] - n * direction[2], direction[1], n * direction[0] + c * direction[2]];
    const low = [-HALF_SIZE, start, -HALF_SIZE];
    const high = [HALF_SIZE, start + plateThickness[i], HALF_SIZE];
    let enter = -1e9;
    let leave = 1e9;
    for (let j = 0; j < 3; j++) {
      const p = (low[j] - o[j]) / r[j];
      const q = (high[j] - o[j]) / r[j];
      enter = Math.max(enter, Math.min(p, q));
      leave = Math.min(leave, Math.max(p, q));
    }
    if (enter < leave && enter < nearest) {
      nearest = enter;
      plate = i;
    }
  }
  return plate;
};
