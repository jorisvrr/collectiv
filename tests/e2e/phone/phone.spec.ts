import { expect, inkOfLargeText, scrollTo, test, topOf } from '../helpers';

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

test('the large text stays in the middle while the browser bar hides', async ({ page, open }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#woorden')) + 4 * 0.64 * 760, 1500);
  const middle = () =>
    page.locator('#woorden [data-word]').evaluateAll((all) => {
      const boxes = all.map((e) => e.querySelector('i')!.getBoundingClientRect()).map((b) => b.top + b.height / 2);
      return (Math.min(...boxes) + Math.max(...boxes)) / 2;
    });
  expect(Math.abs((await middle()) - 380)).toBeLessThan(0.5);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => Math.abs((await middle()) - 422)).toBeLessThan(0.5);
  for (const row of await inkOfLargeText(page)) expect(Math.abs(row.offset)).toBeLessThanOrEqual(1.5);
});

test('somebody who turns the phone stays in the same part of the page', async ({ page, open }) => {
  await open('/?nogl');
  const part = () =>
    page.evaluate(() => {
      const middle = window.innerHeight / 2;
      const sections = [...document.querySelectorAll('main > section, footer')].filter((e) => {
        const { top, bottom } = e.getBoundingClientRect();
        return top <= middle && bottom > middle;
      });
      return sections[sections.length - 1]?.id;
    });
  for (const id of ['lidmaatschap', 'tijdlijn', 'nieuws', 'brief', 'kennismaken', 'vragen']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await scrollTo(page, (await topOf(page, `#${id}`)) + 120, 300);
    expect(await part()).toBe(id);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(500);
    expect(await part()).toBe(id);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await scrollTo(page, 0, 400);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
