import type { Page } from '@playwright/test';
import { centre, expect, scrollTo, test, topOf } from '../helpers';

test('an example card opens with the mouse and its partner responds', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#kaartjes')) - 200, 700);
  const cards = page.locator('[data-part="member"]');
  await expect(cards).toHaveCount(6);
  const first = await centre(cards.first());
  await page.mouse.move(first.x, first.y);
  await expect(cards.first()).toHaveAttribute('aria-expanded', 'true');
  await expect(cards.nth(1)).toHaveAttribute('data-responds', '');
  // the plate under the pointer turns first, the others follow in both directions
  const waits = await cards
    .first()
    .locator('[data-part="plate"]')
    .evaluateAll((all) => all.map((e) => Math.round(Number((e as HTMLElement).style.getPropertyValue('--wait')))));
  expect(waits).toEqual([3, 2, 1, 0, 1, 2, 3]);
  await page.mouse.move(5, 5);
  await expect(page.locator('[data-part="member"][aria-expanded="true"]')).toHaveCount(0);
});

test('an example card works with the keyboard', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#kaartjes')) - 200, 500);
  const card = page.getByRole('button', { name: /^Voorbeeld: Kleermaker/ });
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('aria-expanded', 'false');
});

test('every example says VOORBEELD', async ({ page, open }) => {
  await open('/?nogl');
  for (const part of ['member', 'news-card']) {
    const texts = await page.locator(`[data-part="${part}"]`).evaluateAll((all) => all.map((e) => e.textContent ?? ''));
    expect(texts.length).toBeGreaterThan(5);
    expect(texts.every((text) => text.includes('VOORBEELD'))).toBe(true);
  }
});

/** Title of the card in the middle of the carousel. */
const middle = (page: Page) =>
  page.locator('[data-part="news-card"]').evaluateAll((all) => {
    const distance = (e: Element) => {
      const { left, right } = e.getBoundingClientRect();
      return Math.abs((left + right) / 2 - window.innerWidth / 2);
    };
    const visible = all.filter((e) => getComputedStyle(e).visibility === 'visible');
    return visible.sort((a, b) => distance(a) - distance(b))[0].querySelector('strong')?.textContent;
  });
const turned = (page: Page) =>
  page.locator('[data-part="news-card"]').evaluateAll(
    (all) =>
      all.filter((e) => {
        const angle = Number(/rotateY\((-?[\d.]+)rad/.exec((e as HTMLElement).style.transform)?.[1] ?? 0);
        return angle > 1.6;
      }).length,
  );

test('the carousel moves with its buttons, the arrow keys and by dragging', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, await topOf(page, '#nieuws'), 700);
  await page.getByRole('button', { name: 'VOLGENDE' }).click();
  await page.waitForTimeout(1300);
  expect(await middle(page)).toBe('Een kop van twee makers');
  await page.getByRole('button', { name: 'VORIGE' }).click();
  await page.waitForTimeout(1300);
  expect(await middle(page)).toBe('Een diner van drie zaken');

  await page.mouse.move(900, 430);
  await page.mouse.down();
  await page.mouse.move(500, 430, { steps: 8 });
  await page.mouse.up();
  await page.mouse.move(700, 60);
  await page.waitForTimeout(900);
  expect(await middle(page)).not.toBe('Een diner van drie zaken');
  expect(await turned(page)).toBe(0);

  // a card that receives the focus from the keyboard comes to the middle
  await page.getByRole('button', { name: 'VORIGE' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.waitForTimeout(1300);
  expect(await middle(page)).toBe('Dertig jaar achter de toonbank');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(1300);
  expect(await middle(page)).toBe('Een diner van drie zaken');
});

test('a click turns a news card, and a second click turns it back', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, await topOf(page, '#nieuws'), 900);
  await page.mouse.click(720, 430);
  await page.waitForTimeout(1200);
  expect(await turned(page)).toBe(1);
  await page.mouse.click(720, 430);
  await page.waitForTimeout(1200);
  expect(await turned(page)).toBe(0);
  const steps = await page.getByRole('button', { name: 'VOLGENDE' }).boundingBox();
  expect((steps?.y ?? 0) + (steps?.height ?? 0)).toBeLessThan(810 + 110);
});
