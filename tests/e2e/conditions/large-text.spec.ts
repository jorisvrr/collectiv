import type { Page } from '@playwright/test';
import { expect, inkOfLargeText, scrollTo, test, topOf } from '../helpers';

/* The large text stays exactly in the middle of the screen: on every size, in every frame, and with a moving pointer. */

const three = ['Jouw volgende gast', 'is misschien al vaste gast', 'bij een ander.'];
const four = ['Jouw volgende gast', 'is misschien al', 'vaste gast', 'bij een ander.'];
const sizes: [number, number, string[]][] = [
  [2560, 1440, three],
  [1920, 1080, three],
  [1440, 810, three],
  [1280, 720, three],
  [1180, 820, three],
  [1024, 1366, three],
  [820, 1180, four],
  [844, 390, three],
  [430, 932, four],
  [390, 844, four],
  [320, 568, four],
];

type Letter = { x: number; y: number; weight: number };
type Sample = { q: number; letters: Letter[]; visible: boolean };

/** Scrolls at an even speed and measures the centre of every letter in every frame. */
const measure = (page: Page, top: number, step: number, from: number, to: number, seconds: number) =>
  page.evaluate(
    async (o) => {
      const letters = [...document.querySelectorAll<HTMLElement>('#woorden [data-word] i')];
      const samples: Sample[] = [];
      const begin = performance.now();
      for (;;) {
        const part = o.seconds ? Math.min(1, (performance.now() - begin) / 1000 / o.seconds) : 1;
        const q = o.from + (o.to - o.from) * part;
        window.scrollTo({ top: o.top + q * o.step, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        samples.push({
          q,
          visible: letters[0].parentElement?.style.visibility === 'visible',
          letters: letters.map((e) => {
            const box = e.getBoundingClientRect();
            return {
              x: box.left + box.width / 2,
              y: box.top + box.height / 2,
              weight: Number(e.style.fontWeight),
            };
          }),
        });
        if (part === 1) return samples;
      }
    },
    { top, step, from, to, seconds },
  );

for (const [width, height, lines] of sizes) {
  test(`the large text stays in the middle at ${width} × ${height}`, async ({ page, open }) => {
    await page.setViewportSize({ width, height });
    await open('/?nogl');
    const top = await topOf(page, '#woorden');
    const step = Math.max(height, 620) * 0.64;

    // the complete sentence, at rest
    await scrollTo(page, top + step * 3.6, 1600);
    const words = await page
      .locator('#woorden [data-word]')
      .evaluateAll((all) => all.map((e) => ({ text: e.textContent ?? '', letters: e.children.length })));
    const [rest] = await measure(page, top, step, 3.6, 3.6, 0);
    let index = 0;
    const placed = words.map(({ text, letters }) => {
      const own = rest.letters.slice(index, index + letters);
      index += letters;
      return { text, first: index - letters, last: index - 1, y: own[0].y };
    });
    const levels = [...new Set(placed.map((word) => Math.round(word.y * 10) / 10))];
    const rows = levels.map((y) => placed.filter((word) => Math.abs(word.y - y) < 0.2));
    expect(rows.map((row) => row.map((word) => word.text).join(' '))).toEqual(lines);
    expect(Math.abs((levels[0] + levels[levels.length - 1]) / 2 - height / 2)).toBeLessThan(0.5);
    for (let i = 2; i < levels.length; i++)
      expect(Math.abs(levels[i] - levels[i - 1] - (levels[1] - levels[0]))).toBeLessThan(0.3);

    // the visible letters of every line: while they light up, complete, and while they leave
    for (const q of [1.45, 2.1, 4, 5.25]) {
      await scrollTo(page, top + step * q, 1100);
      const ink = await inkOfLargeText(page);
      for (const [i, row] of ink.entries()) {
        expect(Math.abs(row.offset), `line ${i + 1} at step ${q}`).toBeLessThanOrEqual(1.5);
        expect(row.width, `black beside line ${i + 1}`).toBeLessThan(width * 0.86);
      }
    }

    // every frame between the last moment of the timeline and the end, with a pointer that keeps moving over the text
    await scrollTo(page, top + step * 0.2, 900);
    let busy = true;
    const pointer = (async () => {
      for (let i = 0; busy; i++) {
        const x = width * (0.5 + 0.34 * Math.sin(i * 0.21));
        await page.mouse.move(x, levels[i % levels.length] + 4);
        await page.waitForTimeout(25);
      }
    })();
    const samples = await measure(page, top, step, 0.2, 6.2, 6);
    busy = false;
    await pointer;
    expect(samples.length).toBeGreaterThan(60);
    const heavier = Math.max(
      ...samples.flatMap((sample) => sample.letters.map((letter, i) => letter.weight - rest.letters[i].weight)),
    );
    expect(heavier, 'the pointer makes letters heavier').toBeGreaterThan(50);

    const still = samples.filter((sample) => sample.q > 1.2 && sample.q < 4.95);
    const moved = Math.max(
      ...still.flatMap((sample) =>
        sample.letters.map((letter, i) => Math.hypot(letter.x - rest.letters[i].x, letter.y - rest.letters[i].y)),
      ),
    );
    expect(moved, 'no letter moves before the sentence leaves').toBeLessThan(0.1);

    let widest = 0;
    for (const { letters } of samples.filter((sample) => sample.q > 5.1 && sample.visible)) {
      const shift = (i: number) => letters[i].x - rest.letters[i].x;
      for (const row of rows) {
        const left = shift(row[0].first);
        const right = shift(row[row.length - 1].last);
        expect(Math.abs(left + right), 'both halves of a line move equally').toBeLessThan(0.1);
        widest = Math.max(widest, right);
      }
      const up = letters[rows[0][0].first].y - rest.letters[rows[0][0].first].y;
      const bottom = rows[rows.length - 1][0].first;
      expect(Math.abs(up + letters[bottom].y - rest.letters[bottom].y)).toBeLessThan(0.1);
    }
    expect(widest, 'the words move apart').toBeGreaterThan(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const [width, height, lines] of [sizes[2], sizes[6], sizes[9]])
  test(`without movement the lines are in the middle too at ${width} × ${height}`, async ({ page, open }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await open('/?nogl');
    const shown = await page.locator('#woorden p span').evaluateAll((all) =>
      all
        .filter((e) => getComputedStyle(e).display !== 'inline' && !e.querySelector('span')?.matches('[style]'))
        .filter((e) => ![...e.children].some((child) => getComputedStyle(child).display !== 'inline'))
        .map((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const box = range.getBoundingClientRect();
          return { text: (e.textContent ?? '').trim(), offset: box.left + box.width / 2, height: box.height };
        }),
    );
    expect(shown.map((line) => line.text)).toEqual(lines);
    for (const line of shown) expect(Math.abs(line.offset - width / 2)).toBeLessThan(2.5);
  });
