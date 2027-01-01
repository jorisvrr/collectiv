/**
 * Curves of the approved prototype. Every movement on the page is built from these functions, so do not change them.
 * All of them are pure: the same input always gives the same picture, also when somebody scrolls back.
 */
export const QUARTER = Math.PI / 2;

export const clamp = (x: number, min = 0, max = 1): number => Math.max(min, Math.min(max, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Soft start and stop. The standard for the object. */
export const io = (x: number): number => {
  const t = clamp(x);
  return t * t * t * (t * (6 * t - 15) + 10);
};

/** Lighter start and stop, for letters and colours. */
export const io2 = (x: number): number => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

/** A heavy plate falls into place, with a very small overshoot. */
export const settle = (x: number): number => {
  const t = clamp(x);
  return 1 - Math.exp(-6.5 * t) * Math.cos(7 * t) * Math.pow(1 - t, 0.6);
};

/** Fixed "random" value for an index, so every visit shows the same picture. */
export const random = (i: number): number => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Follows a target. A higher k is faster. Independent of the frame rate. */
export const follow = (value: number, to: number, dt: number, k = 5.5): number =>
  value + (to - value) * (1 - Math.exp(-dt * k));
