import { expect, inkOfLargeText, scrollInto, scrollTo, test, topOf } from '../helpers';

/* The engine of Safari on this computer. It does not replace a check on a real iPhone: see docs/testing.md. */

test('opens, draws the object and runs to the end without errors', async ({ page, open }) => {
  await open('/');
  await page.waitForTimeout(1500);
  const canvas = page.locator('canvas[data-part="steel"]');
  await expect(canvas).toBeVisible();
  await expect(page.locator('[data-part="still"]')).toBeHidden();
  const length = await page.evaluate(() => document.documentElement.scrollHeight);
  const screen = await page.evaluate(() => window.innerHeight);
  for (let y = 0; y < length; y += screen * 1.5) await scrollTo(page, y, 80);
  await expect(page.getByRole('link', { name: 'TERUG NAAR BOVEN' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('the introduction, the large text and the cards', async ({ page, open }) => {
  await open('/?nogl');
  const end = await page.locator('#begin').evaluate((e) => (e as HTMLElement).offsetHeight - window.innerHeight);
  await scrollTo(page, end - 20, 1800);
  const glyphs = await page
    .locator('#begin [data-glyph]')
    .evaluateAll((all) => all.map((e) => Number((e as HTMLElement).style.opacity)));
  expect(Math.min(...glyphs)).toBeGreaterThan(0.99);
  await scrollInto(page, '#woorden', 0.65, 2000);
  const letters = page.locator('#woorden [data-word] i');
  expect(Math.min(...(await letters.evaluateAll((all) => all.map((e) => Number(e.style.opacity)))))).toBe(1);
  for (const row of await inkOfLargeText(page)) expect(Math.abs(row.offset)).toBeLessThanOrEqual(1.5);
  await scrollTo(page, (await topOf(page, '#kaartjes')) - 120, 700);
  const card = page.locator('[data-part="member"]').first();
  await card.click();
  await expect(card).toHaveAttribute('aria-expanded', 'true');
});

test('the form and the questions', async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#kennismaken')) + 100, 600);
  const section = page.locator('#kennismaken');
  await section.getByRole('button', { name: 'KENNISMAKEN' }).click();
  await section.getByLabel('Je naam').fill('Test Persoon');
  await section.getByLabel('Je zaak').fill('Testzaak');
  await section.getByLabel('Je telefoonnummer of e-mailadres').fill('0612345678');
  await page.waitForTimeout(1600);
  await section.getByRole('button', { name: 'VERSTUUR' }).click();
  await expect(section.getByRole('status')).toContainText('er is dus niets verstuurd');
  const question = page.locator('#vragen details').first();
  await question.locator('summary').click();
  await expect(question.locator('p')).toBeVisible();
});
