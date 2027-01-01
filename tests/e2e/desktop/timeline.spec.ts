import type { Page } from '@playwright/test';
import { centre, expect, opacity, scrollPosition, scrollTo, test, topOf } from '../helpers';

/** Scrolls until a moment stands in the middle of the screen. */
const showMoment = async (page: Page, year: string) => {
  const moment = page.locator('[data-part="moment"]', { has: page.getByRole('heading', { name: year }) });
  let from = await topOf(page, '#tijdlijn');
  let to = from + (await page.locator('#tijdlijn').evaluate((e) => (e as HTMLElement).offsetHeight));
  for (let i = 0; i < 12; i++) {
    const y = (from + to) / 2;
    await scrollTo(page, y, 60);
    await expect
      .poll(async () => {
        const a = (await moment.boundingBox())?.x ?? 0;
        await page.waitForTimeout(120);
        return Math.abs(((await moment.boundingBox())?.x ?? 0) - a) < 3;
      })
      .toBe(true);
    const x = (await moment.boundingBox())?.x ?? 0;
    if (Math.abs(x - 560) < 60) break;
    if (x > 560) from = y;
    else to = y;
  }
  return moment;
};

test('the line can be pulled with the mouse, which scrolls the page', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#tijdlijn')) + 900, 1500);
  const before = await scrollPosition(page);
  await page.mouse.move(1000, 690);
  await page.mouse.down();
  await page.mouse.move(700, 690, { steps: 5 });
  await page.mouse.up();
  expect(await scrollPosition(page)).toBeGreaterThan(before + 110);
});

test('all moments are there, and a moment opens when it arrives', async ({ page, open }) => {
  await open('/?nogl');
  const years = page.locator('[data-part="moment"] h3 > span:first-child');
  await expect(years).toHaveText(['1611', '1881', '1962', '1993', '1998', '2004', '2021']);
  for (const year of ['1611', '2004']) {
    const moment = await showMoment(page, year);
    await page.waitForTimeout(900);
    expect(await opacity(moment.locator('[data-part="moment-text"]'))).toBeGreaterThan(0.98);
  }
});

test('the search field types by itself until somebody uses it', async ({ page, open }) => {
  await open('/?nogl');
  await showMoment(page, '1998');
  const field = page.getByLabel('Probeer de zoekbalk');
  await expect.poll(() => field.inputValue(), { timeout: 15_000 }).toBe('restaurant den haag');
  await field.click();
  await page.keyboard.type('bakker');
  await page.waitForTimeout(900);
  await expect(field).toHaveValue('bakker');
});

test('the dial turns with the mouse and after a press', async ({ page, open }) => {
  // the number exists only as a drawing, so the test listens to what is drawn
  await page.addInitScript(() => {
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, width) {
      if (this.canvas.dataset.part === 'dial' && x === 0) this.canvas.dataset.number = text;
      if (width === undefined) write.call(this, text, x, y);
      else write.call(this, text, x, y, width);
    };
  });
  await open('/?nogl');
  await showMoment(page, '1962');
  const dial = page.locator('[data-part="dial"]');
  const number = () => dial.evaluate((e) => e.dataset.number);
  await expect.poll(number, { timeout: 15_000 }).toBe('19'); // dials the year by itself
  await expect.poll(number, { timeout: 15_000 }).toBe('1962');
  const box = await centre(dial);
  const radius = box.height / 2 - 2;
  const at = (angle: number): [number, number] => [
    box.x + Math.cos((angle * Math.PI) / 180) * radius * 0.7,
    box.y + Math.sin((angle * Math.PI) / 180) * radius * 0.7,
  ];
  const y = await scrollPosition(page);
  await page.waitForTimeout(1500);
  await page.mouse.move(...at(-110));
  await page.mouse.down();
  for (let angle = -110; angle <= 45; angle += 8) await page.mouse.move(...at(angle));
  await page.waitForTimeout(500);
  await page.mouse.up();
  await expect.poll(number).toBe('4');
  await page.waitForTimeout(1200);
  // half a turn does not count
  await page.mouse.move(...at(-110));
  await page.mouse.down();
  for (let angle = -110; angle <= -50; angle += 8) await page.mouse.move(...at(angle));
  await page.mouse.up();
  await page.waitForTimeout(1000);
  expect(await number()).toBe('4');
  let expected = '4';
  for (const digit of [1, 0, 7]) {
    await page.mouse.click(...at(-20 - ((digit || 10) - 1) * 30));
    expected += digit;
    await expect.poll(number).toBe(expected);
    await page.waitForTimeout(2000);
  }
  expect(await scrollPosition(page)).toBe(y);
});

test('words of Vandaag stay and become the large text', async ({ page, open }) => {
  await open('/?nogl');
  const top = await topOf(page, '#woorden');
  const step = Math.max(810, 620) * 0.64;
  const words = page.locator('#woorden [data-part="large-stage"] [data-glyph]');
  const today = page.locator('[data-part="today"]');

  await scrollTo(page, top - 60, 2000);
  const original = await today.locator('[data-part="today-word"]').evaluateAll((all) =>
    all.map((e) => {
      const { left, top: y, height } = e.getBoundingClientRect();
      return {
        text: e.textContent ?? '',
        opacity: Number((e as HTMLElement).style.opacity),
        left,
        middle: y + height / 2,
      };
    }),
  );
  expect(original.every((w) => w.opacity === 1)).toBe(true);

  await scrollTo(page, top + 2, 2000);
  const kept = await words.evaluateAll((all) =>
    all
      .filter(
        (e) => (e as HTMLElement).style.visibility === 'visible' && Number((e as HTMLElement).style.opacity) > 0.9,
      )
      .map((e) => {
        const { left, top: y, height } = e.getBoundingClientRect();
        return { text: e.textContent ?? '', left, middle: y + height / 2 };
      }),
  );
  expect(kept.map((w) => w.text).join(' ')).toBe('ondernemers om te bellen?');
  // the plural is one letter longer than its source, and grows from the same centre: 2.5 pixels, as in the prototype
  for (const word of kept) {
    const source = original.find(
      (w) => word.text.startsWith(w.text.replace(/[.,]/, '')) && Math.abs(w.left - word.left) < 3,
    );
    expect(source, `${word.text} starts at its own place`).toBeTruthy();
    expect(Math.abs((source?.middle ?? 0) - word.middle)).toBeLessThan(2);
  }

  await scrollTo(page, top + step * 2.7, 2000);
  await expect(today).toBeHidden();
  const complete = await words.evaluateAll((all) =>
    all.map((e) => ({ ...e.getBoundingClientRect().toJSON(), opacity: Number((e as HTMLElement).style.opacity) })),
  );
  expect(complete).toHaveLength(9);
  for (const word of complete) {
    expect(word.opacity).toBe(1);
    expect(word.left).toBeGreaterThan(0);
    expect(word.right).toBeLessThan(1440);
    expect(word.top).toBeGreaterThan(0);
    expect(word.bottom).toBeLessThan(810);
  }

  await scrollTo(page, top + step * 5.2, 2000);
  expect(await opacity(page.locator('[data-part="large-below"]'))).toBe(1);

  await scrollTo(page, top - 60, 2200);
  const back = await today
    .locator('[data-part="today-word"]')
    .evaluateAll((all) => all.map((e) => Number((e as HTMLElement).style.opacity)));
  expect(back.every((v) => v === 1)).toBe(true);
});
