// Takes pictures of this website at the same moments and scroll positions as the approved pictures of the prototype.
//   node tests/visual/capture.mjs --view desktop --url "http://localhost:3000/?q=1"
// Options: --view desktop, tablet or phone. --only 05,31 (start of the names). --scale 2. --reduced. --gpu. --workers 4
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { browserArguments, controlledClock, divide, has, option, output, reference } from './shared.mjs';

const { states, views } = await import(reference('states.mjs'));
const view = option('view', 'desktop');
const url = option('url', 'http://localhost:3000/?q=1');
const only = option('only')?.split(',');
const reduced = has('reduced');
const size = views[view];
const mobile = view !== 'desktop';
const folder = join(output, 'pictures', reduced ? 'reduced-motion' : '', view);
const positions = JSON.parse(readFileSync(reference('positions.json'), 'utf8'))[view + (reduced ? '-reduced' : '')];
mkdirSync(folder, { recursive: true });

const wanted = states.filter(
  (s) =>
    !(s.only && !s.only.includes(view)) &&
    !(only && !only.some((name) => s.name.startsWith(name))) &&
    (reduced ? !s.clock && s.reduced !== 'no' : s.reduced !== 'only'),
);

const browser = await chromium.launch({ args: browserArguments });
const context = await browser.newContext({
  viewport: size,
  deviceScaleFactor: Number(option('scale', 2)),
  hasTouch: mobile,
  isMobile: mobile,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
});
await context.addInitScript(controlledClock);

const open = async () => {
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(url);
  return page;
};
const finishLoading = async (page) => {
  for (let i = 0; i < 600; i++) {
    await page.evaluate(() => {
      window.__cheap = true;
      window.__step(33, 2);
    });
    if (!(await page.evaluate(() => document.documentElement.classList.contains('loading')))) return;
    await page.waitForTimeout(15);
  }
  throw new Error('The page did not finish loading');
};
const settle = (page, frames) =>
  page.evaluate(async (n) => {
    for (let i = 0; i < n; i++) {
      window.__cheap = i < n - 8;
      if (i === n - 8) window.__again();
      window.__step(30);
      if (i % 6 === 0) await new Promise((r) => setTimeout(r));
    }
  }, frames);
/** Pictures of the page load while time stands still. */
const images = (page) =>
  page.evaluate(() =>
    Promise.all(
      [...document.images]
        .filter((i) => i.loading !== 'lazy' && i.currentSrc)
        .map((i) => i.decode().catch(() => undefined)),
    ),
  );

const actions = {
  tap: async (page, x, y) => {
    await page.mouse.move(size.width * x, size.height * y);
    await settle(page, 12);
    await page.mouse.down();
    await page.mouse.up();
  },
  card: async (page) => {
    const card = page.getByRole('button', { name: /Voorbeeld: Kleermaker/ });
    if (mobile) await card.tap();
    else await card.hover();
  },
  news: (page) =>
    page
      .getByRole('button', { name: /Een diner van drie zaken/ })
      .first()
      .click({ force: true }),
  open: (page) => page.locator('#kennismaken').getByRole('button', { name: 'KENNISMAKEN' }).click(),
  send: async (page) => {
    await page.waitForTimeout(900);
    await page.getByRole('button', { name: 'VERSTUUR' }).click();
  },
  question: (page) => page.getByText('Wat wordt er van me verwacht?').click(),
  menu: (page) => page.getByRole('button', { name: 'MENU', exact: true }).click(),
  tab: async (page, times) => {
    for (let i = 0; i < times; i++) await page.keyboard.press('Tab');
  },
};

const opening = async (state) => {
  const page = await open();
  await page.waitForFunction(() => document.querySelectorAll('#count s').length, null, { polling: 30 });
  await page.waitForTimeout(400);
  await page.evaluate((ms) => {
    window.__cheap = true;
    window.__step(16, Math.round(ms / 16) - 1);
    window.__again();
    window.__step(16);
  }, state.clock);
  await page.screenshot({ path: join(folder, `${state.name}.png`) });
  await page.close();
};

const work = async (list) => {
  let page = null;
  let used = false;
  for (const state of list) {
    if (state.clock) {
      await opening(state);
      continue;
    }
    if (!page || state.do || used) {
      await page?.close();
      page = await open();
      await finishLoading(page);
      await settle(page, 60);
      used = Boolean(state.do);
    }
    // the end of the page depends on letter widths, which differ a little between computers
    let y = state.at.endsWith('scrollHeight')
      ? await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
      : positions?.[state.name];
    // the large text has another length than in the prototype, so everything after it starts at another place
    const after = positions?.['35-who-we-look-for'];
    if (!state.at.endsWith('scrollHeight') && y >= after)
      y +=
        (await page.evaluate(() => {
          let top = innerHeight * 0.05;
          for (let e = document.querySelector('#leden'); e; e = e.offsetParent) top += e.offsetTop;
          return Math.round(top);
        })) - Math.round(after);
    if (y === undefined) {
      console.error('No stored position for', state.name);
      continue;
    }
    await page.mouse.move(-50, -50);
    await page.evaluate((top) => {
      document.documentElement.dispatchEvent(new Event('pointerleave'));
      scrollTo(0, top);
    }, y);
    await settle(page, state.frames ?? 48);
    for (const [name, ...rest] of state.do ?? []) {
      await actions[name](page, ...rest);
      await settle(page, 20);
    }
    if (state.wait) {
      for (let t = 0; t < state.wait; t += 150) {
        await page.waitForTimeout(150);
        await page.evaluate(() => {
          window.__cheap = true;
          window.__step(30, 2);
        });
      }
      await settle(page, 14);
    }
    if (state.pointer) {
      await page.mouse.move(size.width * state.pointer[0], size.height * state.pointer[1], { steps: 3 });
      await settle(page, 40);
    }
    await images(page);
    await page.screenshot({ path: join(folder, `${state.name}.png`) });
  }
  await page?.close();
};

await Promise.all(divide(wanted, Number(option('workers', 4))).map(work));
await browser.close();
console.log(`${wanted.length} pictures in ${folder}`);
