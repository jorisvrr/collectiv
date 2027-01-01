import type { Page } from '@playwright/test';
import { difference, expect, loaded, scrollInto, scrollTo, test, topOf } from '../helpers';

/** Counts what the page makes and releases on the graphics card. */
const count = (page: Page) =>
  page.addInitScript(() => {
    const open: Record<string, number> = {};
    const prototype = WebGL2RenderingContext.prototype as unknown as Record<string, (...x: unknown[]) => unknown>;
    for (const kind of ['Texture', 'Framebuffer', 'Program', 'Shader', 'Buffer', 'VertexArray', 'Renderbuffer']) {
      open[kind] = 0;
      const create = prototype[`create${kind}`];
      const remove = prototype[`delete${kind}`];
      prototype[`create${kind}`] = function (...x) {
        open[kind]++;
        return create.apply(this, x);
      };
      prototype[`delete${kind}`] = function (...x) {
        if (x[0]) open[kind]--;
        return remove.apply(this, x);
      };
    }
    let draws = 0;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const draw = prototype[name];
      prototype[name] = function (...x) {
        draws++;
        return draw.apply(this, x);
      };
    }
    Object.assign(window, { graphics: { open, draws: () => draws } });
  });
type Counted = { graphics: { open: Record<string, number>; draws: () => number } };
const made = (page: Page) => page.evaluate(() => ({ ...(window as unknown as Counted).graphics.open }));
const draws = (page: Page) => page.evaluate(() => (window as unknown as Counted).graphics.draws());

/** Gives and takes the graphics context, as a phone does when its memory is full. */
const lose = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-part="steel"]');
    const extension = canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    Object.assign(window, { extension });
    extension?.loseContext();
  });
const restore = (page: Page) =>
  page.evaluate(() => (window as unknown as { extension: WEBGL_lose_context }).extension.restoreContext());

const object = { x: 440, y: 120, width: 560, height: 560 };
const picture = (page: Page) => page.screenshot({ clip: object });

test.use({ viewport: { width: 1440, height: 810 } });

test('a lost context shows the picture, and the object returns by itself', async ({ page, open }) => {
  await open();
  await page.waitForTimeout(3200);
  await page.mouse.move(1400, 700);
  await page.waitForTimeout(1500);
  const before = await picture(page);
  const still = page.locator('[data-part="still"]');
  for (let i = 0; i < 3; i++) {
    await lose(page);
    await page.waitForTimeout(900);
    await expect(still).toBeVisible();
    await restore(page);
    await expect(still).toBeHidden({ timeout: 10_000 });
    await page.waitForTimeout(1200);
  }
  expect(await difference(before, await picture(page))).toBeLessThan(0.02);
});

test('a context that is lost and returns while scrolling', async ({ page, open }) => {
  await open();
  for (let i = 0; i < 4; i++) {
    await scrollTo(page, 500 + i * 400, 60);
    await lose(page);
    await scrollTo(page, 700 + i * 400, 60);
    await restore(page);
  }
  await scrollTo(page, 0, 4000);
  await expect(page.locator('[data-part="still"]')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
});

test('a new start releases everything of the previous one', async ({ page, open }) => {
  await count(page);
  await open();
  await page.waitForTimeout(800);
  const first = await made(page);
  expect(first.Texture).toBeGreaterThan(3);
  for (const reducedMotion of ['reduce', 'no-preference', 'reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.waitForTimeout(300);
    await loaded(page);
    await page.waitForTimeout(800);
  }
  expect(await made(page)).toEqual(first);
  await expect(page.locator('canvas[data-part="steel"]')).toHaveCount(1);
});

test('nothing is drawn while nothing changes', async ({ page, open }) => {
  await count(page);
  await open('/?q=.5');
  // the object is not on the screen during the questions
  await scrollTo(page, await topOf(page, '#vragen'), 3000);
  const start = await draws(page);
  await page.waitForTimeout(1500);
  expect((await draws(page)) - start).toBe(0);
});

test('a browser without WebGL2 shows a picture of the object', async ({ page, open }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...x: unknown[]) {
      return kind.startsWith('webgl') ? null : Reflect.apply(get, this, [kind, ...x]);
    } as typeof get;
  });
  await open('/');
  const still = page.locator('[data-part="still"]');
  await expect(still).toBeVisible();
  expect(await still.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(400);
  // it leaves while the plates would stand between the years, otherwise it covers the text
  await scrollInto(page, '#tijdlijn', 0.3, 900);
  await expect(still).toHaveCSS('opacity', '0');
  await page.locator('header').first().getByRole('link', { name: 'LIDMAATSCHAP' }).click();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('heading', { name: 'Het lidmaatschap' })).toBeInViewport();
  await expect(still).toHaveCSS('opacity', '1');
});
