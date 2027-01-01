import { expect, loaded, scrollTo, test } from '../helpers';

test.use({ viewport: { width: 1440, height: 810 } });

test('without the file of the object the page shows the still picture', async ({ page }) => {
  await page.route('**/*.bin', (route) => route.abort());
  await page.goto('/');
  await loaded(page);
  await expect(page.locator('[data-part="still"]')).toBeVisible();
  await expect(page.locator('header').getByRole('link', { name: 'LIDMAATSCHAP' })).toBeVisible();
});

test('a slow connection ends the counter when the object is there', async ({ page }) => {
  await page.route('**/*.{bin,webp,woff2}', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue().catch(() => undefined);
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/loading/);
  await loaded(page);
  await expect(page.locator('[data-part="still"]')).toBeHidden();
});

test('leaving the page while the object is being prepared', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  for (const wait of [0, 60, 150, 300, 600]) {
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForTimeout(wait);
    await page.emulateMedia({ reducedMotion: wait % 100 ? 'reduce' : 'no-preference' });
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await loaded(page);
  await expect(page.locator('canvas[data-part="steel"]')).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('nothing jumps while the page loads and scrolls', async ({ page, open }) => {
  await page.addInitScript(() => {
    const shifts: string[] = [];
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; sources: { node?: Element }[] })[])
        shifts.push(`${entry.value.toFixed(4)} ${entry.sources.map((s) => s.node?.nodeName).join()}`);
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await open('/');
  const length = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < length; y += 1200) await scrollTo(page, y, 80);
  const shifts = await page.evaluate(() => (window as unknown as { shifts: string[] }).shifts);
  const total = shifts.reduce((sum, shift) => sum + Number.parseFloat(shift), 0);
  expect(total, shifts.slice(0, 12).join(' | ')).toBeLessThan(0.05);
});
