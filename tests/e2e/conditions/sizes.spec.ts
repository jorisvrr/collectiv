import { expect, scrollTo, test } from '../helpers';

const sizes: [number, number][] = [
  [2560, 1440],
  [1920, 1080],
  [1440, 810],
  [1280, 720],
  [1280, 640],
  [1180, 820],
  [1024, 768],
  [820, 1180],
  [844, 390],
  [430, 932],
  [390, 844],
  [375, 812],
  [320, 568],
];

for (const [width, height] of sizes) {
  test(`nothing falls outside the page at ${width} × ${height}`, async ({ page, open }) => {
    await page.setViewportSize({ width, height });
    await open('/?nogl');
    const size = await page.evaluate(() => ({
      wide: document.documentElement.scrollWidth,
      length: document.documentElement.scrollHeight,
    }));
    expect(size.wide).toBe(width);
    for (let y = 0; y < size.length; y += height * 3) await scrollTo(page, y, 60);
    await scrollTo(page, 1e6, 300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    // text and controls of the normal sections stay between the edges
    const outside = await page
      .locator('#kennismaken, #vragen, footer, #brief')
      .locator('h2, h3, p, summary, button, a')
      .evaluateAll((all) =>
        all
          .filter((e) => e.getClientRects().length > 0)
          .filter((e) => {
            const { left, right } = e.getBoundingClientRect();
            return left < 0 || right > window.innerWidth + 1;
          })
          .map((e) => e.textContent?.slice(0, 40)),
      );
    expect(outside).toEqual([]);
  });
}

test('text can be enlarged to 200%', async ({ page, open }) => {
  // zooming in a browser halves the number of CSS pixels
  await page.setViewportSize({ width: 720, height: 405 });
  await open('/?nogl');
  await scrollTo(page, 1e6, 300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(720);
});
