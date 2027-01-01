import type { Page } from '@playwright/test';
import { difference, expect, opacity, scrollTo, test, topOf } from '../helpers';

const object = { x: 440, y: 150, width: 560, height: 530 };
const picture = (page: Page) => page.screenshot({ clip: object });

test('counts from 000 to 100 and then shows the hero', async ({ page, open }) => {
  await page.addInitScript(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const watch = () => {
      const text = document.querySelector('[data-part="count-number"]')?.textContent;
      if (text && Number(text) !== seen[seen.length - 1]) seen.push(Number(text));
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await open();
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen[0]).toBe(0);
  expect(seen[seen.length - 1]).toBe(100);
  expect([...seen].sort((a, b) => a - b)).toEqual(seen);
  expect(seen.length).toBeGreaterThan(20);
  await expect(page.locator('header').getByRole('link', { name: 'LIDMAATSCHAP' })).toBeVisible();
});

test('plates respond to the pointer, turn after a click, and the object can be dragged', async ({ page, open }) => {
  await open();
  await page.waitForTimeout(3200);
  await page.mouse.move(1300, 400);
  await page.waitForTimeout(1500);
  const rest = await picture(page);
  // a click is a quarter turn
  await page.mouse.move(640, 430);
  await page.waitForTimeout(500);
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.move(1300, 400);
  await page.waitForTimeout(2200);
  const turned = await picture(page);
  expect(await difference(rest, turned)).toBeGreaterThan(0.01);
  // dragging looks around, and the object springs back
  await page.mouse.move(700, 430);
  await page.waitForTimeout(300);
  await page.mouse.down();
  await page.mouse.move(480, 380, { steps: 8 });
  const dragged = await picture(page);
  await page.mouse.up();
  expect(await difference(turned, dragged)).toBeGreaterThan(0.05);
  await page.mouse.move(1300, 400);
  await page.waitForTimeout(3800);
  expect(await difference(turned, await picture(page))).toBeLessThan(0.02);
});

test('the introduction is complete before the next part, and letters give way to the pointer', async ({
  page,
  open,
}) => {
  await open();
  const end = await page.locator('#begin').evaluate((e) => (e as HTMLElement).offsetHeight - window.innerHeight);
  await scrollTo(page, end - 20, 1800);
  const letters = page.locator('#begin [data-glyph]');
  const states = await letters.evaluateAll((all) =>
    all.map((e) => ({ opacity: Number((e as HTMLElement).style.opacity), right: e.getBoundingClientRect().right })),
  );
  expect(states.length).toBeGreaterThan(150);
  expect(Math.min(...states.map((s) => s.opacity))).toBeGreaterThan(0.99);
  expect(Math.max(...states.map((s) => s.right))).toBeLessThan(1440 * 0.58);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'COLLECTIV is een lidmaatschap voor zelfstandige ondernemers uit verschillende vakgebieden. Je leert andere eigenaren persoonlijk kennen, werkt samen en kunt je gasten ook bij hen uitnodigen.',
  );
  const first = letters.first();
  const box = await first.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move((box?.x ?? 0) + 10, (box?.y ?? 0) + 20);
  await page.waitForTimeout(600);
  const angle = () =>
    first.evaluate((e) => Number(/rotateY\((-?[\d.]+)rad/.exec((e as HTMLElement).style.transform)?.[1]));
  expect(await angle()).toBeGreaterThan(0.8);
  await page.mouse.move(1200, 700);
  await page.waitForTimeout(1800);
  expect(Math.abs(await angle())).toBeLessThan(0.02);
});

test('navigation, benefits and the invitation button', async ({ page, open }) => {
  await open();
  const header = page.locator('header').first();
  const invite = header.getByRole('link', { name: 'KENNISMAKEN' });
  await expect(invite).toBeHidden();
  await header.getByRole('link', { name: 'LIDMAATSCHAP' }).click();
  await page.waitForTimeout(1300);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - (await topOf(page, '#lidmaatschap')))).toBeLessThan(4);
  await expect(invite).toBeVisible();
  const benefits = page.locator('#lidmaatschap [data-part="benefit"]');
  const opened = () => benefits.evaluateAll((all) => all.map((e) => e.hasAttribute('data-open')));
  expect(await opened()).toEqual([true, false, false, false]);
  await benefits.nth(2).getByRole('button').click();
  await page.waitForTimeout(1600);
  expect(await opened()).toEqual([false, false, true, false]);
  await expect(benefits.nth(2).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => opacity(benefits.nth(2).locator('p'))).toBe(1);
  await invite.click();
  await page.waitForTimeout(1500);
  expect(Math.abs(await page.locator('#kennismaken').evaluate((e) => e.getBoundingClientRect().top))).toBeLessThan(6);
  await expect(page.locator('#kennismaken')).toBeFocused();
});

test('the text lights up word by word and goes back in the same way', async ({ page, open }) => {
  await open('/?nogl');
  const light = () =>
    page
      .locator('#zo [data-part="lit-word"]')
      .evaluateAll((all) => all.map((e) => Number(/\d+/.exec(getComputedStyle(e).color)?.[0])));
  const top = await topOf(page, '#zo');
  const length = await page.locator('#zo').evaluate((e) => (e as HTMLElement).offsetHeight - window.innerHeight);
  await scrollTo(page, top - 405, 1400);
  expect(Math.max(...(await light()))).toBeLessThan(70);
  await scrollTo(page, top + length * 0.3, 2600);
  const halfway = await light();
  expect(halfway[0]).toBe(237);
  expect(halfway[halfway.length - 1]).toBe(60);
  expect(halfway.every((v, i) => !i || v <= halfway[i - 1])).toBe(true);
  await scrollTo(page, top + length * 0.9, 2600);
  expect(Math.min(...(await light()))).toBe(237);
  await scrollTo(page, top + length * 0.3, 2600);
  expect(await light()).toEqual(halfway);
});
