import { expect, scrollTo, test, topOf } from '../helpers';

test('a tap opens an example card and a second tap closes it', async ({ page, open }) => {
  await open();
  await scrollTo(page, (await topOf(page, '#kaartjes')) - 120, 700);
  const card = page.locator('[data-part="member"]').first();
  await card.tap();
  await expect(card).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(400);
  await card.tap();
  await expect(card).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText('Tik op een kaartje')).toBeVisible();
});

test('the menu opens, closes with Escape and leads to a section', async ({ page, open }) => {
  await open();
  const menu = page.getByRole('button', { name: 'MENU', exact: true });
  const link = page.getByRole('link', { name: 'Nieuws', exact: true });
  await menu.tap();
  await expect(link).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.tap();
  await link.tap();
  await page.waitForTimeout(1400);
  await expect(link).toBeHidden();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - (await topOf(page, '#nieuws')))).toBeLessThan(60);
});

test('the browser bar does not move the layout', async ({ page, open }) => {
  await open();
  await scrollTo(page, 600, 900);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 390, height: 760 });
  await page.waitForTimeout(400);
  const section = await page.locator('#tijdlijn').evaluate((e) => (e as HTMLElement).style.height);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  expect(await page.locator('#tijdlijn').evaluate((e) => (e as HTMLElement).style.height)).toBe(section);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
});
