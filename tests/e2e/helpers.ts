import { expect, test as base, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

type Fixtures = {
  /** Opens the page and waits until the counter has reached 100. */
  open: (path?: string) => Promise<void>;
};

/** Every test also checks that there are no errors and that nothing comes from another website. */
export const test = base.extend<Fixtures>({
  open: async ({ page, baseURL }, run) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('request', (request) => {
      const url = request.url();
      if (!url.startsWith(baseURL ?? '') && !/^(data|blob):/.test(url)) problems.push(`external request: ${url}`);
    });
    await run(async (path = '/?q=.25') => {
      await page.goto(path);
      await loaded(page);
    });
    expect(problems).toEqual([]);
  },
});
export { expect };

export const loaded = (page: Page) =>
  page.waitForFunction(() => !document.documentElement.classList.contains('loading'), null, { timeout: 20_000 });

/** Distance of a section from the top of the page, without transforms. */
export const topOf = (page: Page, selector: string) =>
  page.evaluate((query) => {
    let y = 0;
    for (let e = document.querySelector<HTMLElement>(query); e; e = e.offsetParent as HTMLElement | null)
      y += e.offsetTop;
    return y;
  }, selector);

export const scrollTo = async (page: Page, y: number, rest = 1000) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await page.waitForTimeout(rest);
};

/** Scrolls to a part of a section: 0 is its top, 1 the last screen of it. */
export const scrollInto = async (page: Page, selector: string, part = 0, rest = 1000) => {
  const length = await page.locator(selector).evaluate((e) => (e as HTMLElement).offsetHeight - window.innerHeight);
  await scrollTo(page, Math.round((await topOf(page, selector)) + length * part), rest);
};

export const scrollPosition = (page: Page) => page.evaluate(() => window.scrollY);

/** Part of the pixels that differ clearly between two pictures, 0 to 1. Fine grain stays below the limit. */
export const difference = async (a: Buffer, b: Buffer): Promise<number> => {
  const [x, y] = await Promise.all([a, b].map((png) => sharp(png).removeAlpha().raw().toBuffer()));
  let count = 0;
  for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i] - y[i]) > 30) count++;
  return count / (x.length / 3);
};

export const centre = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not visible');
  return { ...box, x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

export const opacity = (locator: Locator) => locator.evaluate((e) => Number(getComputedStyle(e).opacity));
