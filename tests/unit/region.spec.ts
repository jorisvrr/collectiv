import { expect, test } from '@playwright/test';
import { fitRegion, STEP } from '@/motion/steel/region';

const canvas = { width: 2880, height: 1620 };

test('the calculated region contains the object and lies on the grid', () => {
  const region = fitRegion({ left: 700.4, top: 300.2, right: 1900.7, bottom: 1310.9 }, canvas, null);
  expect(region).not.toBeNull();
  if (!region) return;
  expect(region.left % STEP).toBe(0);
  expect(region.bottom % STEP).toBe(0);
  expect(region.left).toBeLessThanOrEqual(700);
  expect(region.left + region.width).toBeGreaterThanOrEqual(1901);
  expect(canvas.height - region.bottom).toBeGreaterThanOrEqual(1311);
  expect(canvas.height - region.bottom - region.height).toBeLessThanOrEqual(300);
});

test('a size is kept while the object moves', () => {
  const first = fitRegion({ left: 700, top: 300, right: 1900, bottom: 1300 }, canvas, null);
  const second = fitRegion({ left: 760, top: 320, right: 1950, bottom: 1310 }, canvas, first);
  expect(second).toMatchObject({ width: first?.width, height: first?.height });
});

test('an object outside the canvas needs nothing', () => {
  expect(fitRegion({ left: -900, top: 0, right: -20, bottom: 800 }, canvas, null)).toBeNull();
});
