import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, scrollInto, scrollTo, test, topOf } from '../helpers';

/**
 * The words of #zo are dark until the page reaches them. That is the design, and they are checked separately when they
 * are lit. With reduced motion they are always light.
 */
const problems = async (page: Page, dark = false) => {
  const axe = new AxeBuilder({ page });
  const { violations } = await (dark ? axe.exclude('[data-part="lit-word"]') : axe).analyze();
  return violations.map(({ id, impact, nodes }) => ({
    id,
    impact,
    where: nodes.slice(0, 4).map((n) => n.target.join(' ')),
  }));
};

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`no accessibility problems, motion: ${reducedMotion}`, async ({ page, open }) => {
    await page.emulateMedia({ reducedMotion });
    await open('/?nogl');
    await page.waitForTimeout(1500);
    const dark = reducedMotion === 'no-preference';
    expect(await problems(page, dark)).toEqual([]);
    await scrollInto(page, '#zo', 0.9, 2600);
    expect(await problems(page)).toEqual([]);
    await scrollTo(page, await topOf(page, '#kennismaken'), 600);
    await page.locator('#kennismaken').getByRole('button', { name: 'KENNISMAKEN' }).click();
    await page.locator('#vragen summary').first().click();
    await page.waitForTimeout(1200);
    expect(await problems(page, dark)).toEqual([]);
  });
}

test('no accessibility problems on a phone with the menu open', async ({ page, open }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open('/?nogl');
  await page.getByRole('button', { name: 'MENU', exact: true }).click();
  await page.waitForTimeout(1000);
  expect(await problems(page, true)).toEqual([]);
});

test('the keyboard reaches everything in the order of the page', async ({ page, open }) => {
  await open('/?nogl');
  const names: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => {
      const e = document.activeElement;
      return e && e !== document.body
        ? (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)
        : null;
    });
    if (name === null) break;
    names.push(name);
  }
  expect(names[0]).toBe('Direct naar het lidmaatschap');
  const order = ['Direct contact', 'Voorbeeld: Restaurant', 'VORIGE', 'Is het een betaald', 'TERUG NAAR BOVEN'];
  const places = order.map((text) => names.findIndex((name) => name.toUpperCase().startsWith(text.toUpperCase())));
  expect(
    places.every((place) => place > 0),
    names.join(' | '),
  ).toBe(true);
  expect([...places].sort((a, b) => a - b)).toEqual(places);
});

test('reduced motion shows all text at once', async ({ page, open }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open('/');
  await expect(page.getByText('Jouw volgende gast').filter({ visible: true }).first()).toBeVisible();
  const faint = await page.locator('main h1, main h2, main h3, main p').evaluateAll((all) =>
    all
      .filter((e) => e.getClientRects().length && !e.closest('button'))
      .filter((e) => Number(getComputedStyle(e).opacity) < 1)
      .map((e) => e.textContent?.slice(0, 40)),
  );
  expect(faint).toEqual([]);
});
