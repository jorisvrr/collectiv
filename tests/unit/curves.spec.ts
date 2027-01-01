import { expect, test } from '@playwright/test';
import { follow, io, io2, random, settle } from '@/motion/core/easing';
import { createSpring, spring } from '@/motion/core/spring';
import { isPhoneLayout } from '@/motion/core/viewport';
import { Rail } from '@/motion/scenes/rail';

/* Fixed values of the prototype. If one of these changes, the movement is no longer the approved movement. */
test('curves give the values of the prototype', () => {
  expect(io(0)).toBe(0);
  expect(io(0.25)).toBeCloseTo(0.103515625, 9);
  expect(io(0.5)).toBe(0.5);
  expect(io(2)).toBe(1);
  expect(io2(0.25)).toBeCloseTo(0.15625, 9);
  expect(settle(0)).toBe(0);
  expect(settle(0.25)).toBeCloseTo(1 - Math.exp(-1.625) * Math.cos(1.75) * 0.75 ** 0.6, 9);
  expect(settle(1)).toBe(1);
  const fraction = Math.sin(3 * 127.1 + 11.7) * 43758.5453;
  expect(random(3)).toBeCloseTo(fraction - Math.floor(fraction), 9);
});

test('a plate falls into place with a very small overshoot', () => {
  const values = Array.from({ length: 101 }, (_, i) => settle(i / 100));
  expect(Math.max(...values)).toBeCloseTo(1.062, 3);
});

test('following does not depend on the frame rate', () => {
  let slow = 0;
  let fast = 0;
  for (let i = 0; i < 30; i++) slow = follow(slow, 1, 1 / 30);
  for (let i = 0; i < 120; i++) fast = follow(fast, 1, 1 / 120);
  expect(slow).toBeCloseTo(fast, 9);
});

test('a spring comes to rest at its target', () => {
  const s = createSpring();
  for (let i = 0; i < 600; i++) spring(s, 1, 1 / 60, 46, 8.2);
  expect(s.x).toBeCloseTo(1, 5);
  expect(s.v).toBeCloseTo(0, 5);
});

test('a phone in landscape does not use the phone layout', () => {
  expect(isPhoneLayout(390, 844)).toBe(true);
  expect(isPhoneLayout(820, 1180)).toBe(true);
  expect(isPhoneLayout(844, 390)).toBe(false);
  expect(isPhoneLayout(667, 375)).toBe(false);
});

for (const options of [
  { distance: 4200, gap: 540, unit: 810, phone: false },
  { distance: 2400, gap: 350, unit: 844, phone: true },
])
  test(`the timeline slows down without a jump, ${options.phone ? 'phone' : 'desktop'}`, () => {
    const rail = new Rail(options);
    const speeds: number[] = [];
    for (let s = 0; s <= rail.stop + 200; s += 10) speeds.push(rail.position(s + 10) - rail.position(s));
    const changes = speeds.slice(1).map((speed, i) => Math.abs(speed - speeds[i]));
    expect(Math.min(...speeds)).toBeGreaterThan(-1e-6);
    expect(Math.max(...changes)).toBeLessThan(0.85);
    expect(rail.position(1e6)).toBeCloseTo(options.distance, 6);
    expect(rail.position(rail.stop)).toBeCloseTo(options.distance, 6);
    // the speed that dragging uses is the real speed
    const middle = rail.start + rail.constant / 2;
    expect(rail.speed(middle)).toBeCloseTo((rail.position(middle + 1) - rail.position(middle - 1)) / 2, 6);
  });
