import type { Bounds } from './camera';

/** Regions move in steps of this size, so the grain and the edges fall on the same pixels wherever the region lies. */
export const STEP = 64;

/** Part of the canvas that is calculated. Left and bottom in pixels, as WebGL counts them. */
export interface Region {
  left: number;
  bottom: number;
  width: number;
  height: number;
}

const up = (x: number): number => Math.ceil(x / STEP) * STEP;
const down = (x: number): number => Math.floor(x / STEP) * STEP;

/**
 * The smallest region around the object, or null when it is outside the canvas.
 * An existing size is kept as long as it is large enough and not wasteful, because new buffers cost time.
 */
export const fitRegion = (
  bounds: Bounds,
  canvas: { width: number; height: number },
  current: { width: number; height: number } | null,
): Region | null => {
  const margin = 2;
  const left = Math.max(0, bounds.left - margin);
  const right = Math.min(canvas.width, bounds.right + margin);
  const bottom = Math.max(0, canvas.height - bounds.bottom - margin);
  const top = Math.min(canvas.height, canvas.height - bounds.top + margin);
  if (!(right > left && top > bottom)) return null;
  const x = down(left);
  const y = down(bottom);
  const needed = { width: up(right - x), height: up(top - y) };
  const limit = { width: up(canvas.width), height: up(canvas.height) };
  const fits = current && current.width >= needed.width && current.height >= needed.height;
  const wasteful = current && current.width * current.height > needed.width * needed.height * 3;
  const size =
    fits && !wasteful
      ? current
      : {
          width: Math.min(limit.width, up(needed.width * 1.15)),
          height: Math.min(limit.height, up(needed.height * 1.15)),
        };
  return { left: x, bottom: y, width: size.width, height: size.height };
};
