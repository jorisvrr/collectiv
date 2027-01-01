import { existsSync, readFileSync } from 'node:fs';
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';
import { expect, loaded, test, topOf } from '../helpers';

/** A request with a chosen host, without the name having to exist. */
const ask = (base: string, host: string, path = '/') =>
  new Promise<{ status: number; headers: IncomingHttpHeaders; body: string }>((resolve, reject) => {
    request(new URL(path, base), { headers: { host } }, (response) => {
      let body = '';
      response.on('data', (part) => (body += part));
      response.on('end', () => resolve({ status: response.statusCode ?? 0, headers: response.headers, body }));
    })
      .on('error', reject)
      .end();
  });

test('search engines stay out and the security headers are complete', async ({ baseURL }) => {
  const { status, headers, body } = await ask(baseURL ?? '', 'localhost');
  expect(status).toBe(200);
  expect(headers['x-robots-tag']).toContain('noindex');
  expect(body).toMatch(/<meta name="robots" content="noindex/);
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-powered-by']).toBeUndefined();
  // crawlers may read the page, otherwise they never see the request to leave it out
  expect((await ask(baseURL ?? '', 'localhost', '/robots.txt')).body).toContain('Allow: /');
});

test('every address shows its own part', async ({ baseURL }) => {
  const base = baseURL ?? '';
  const page = await ask(base, 'membership.localhost');
  expect(page.status).toBe(200);
  expect(page.body).toContain('Direct contact met andere eigenaren');
  const again = await ask(base, 'membership.localhost', '/membership');
  expect([again.status, again.headers.location]).toEqual([308, '/']);
  for (const host of ['members.localhost', 'site.localhost']) {
    const other = await ask(base, host);
    expect(other.status).toBe(404);
    expect(other.body).not.toContain('Direct contact met andere eigenaren');
  }
  expect((await ask(base, 'localhost', '/bestaat-niet')).status).toBe(404);
});

test('membership.localhost works in the browser', async ({ page, baseURL }) => {
  await page.goto(`${(baseURL ?? '').replace('localhost', 'membership.localhost')}/?nogl`);
  await loaded(page);
  await expect(page.locator('header').getByRole('link', { name: 'LIDMAATSCHAP' })).toBeVisible();
});

/* The approved text lives outside the repository. On a computer that has it, the page must be equal to it. */
const approved = new URL(
  '../../../../COLLECTIV-Development-Handoff/documentation/approved-copy.md',
  `file://${__filename}`,
);
/* The founder replaced these texts after the handoff: see docs/decisions.md. */
const replaced =
  /^(Bijna iedere ondernemer staat online, met|Hoeveel ondernemers ken je|Voor advies, een nieuwe samenwerking)/;
const replacements = ['Jouw volgende gast is misschien al vaste gast bij een ander.', 'Toch komen nieuwe gasten'];
test('the page contains all approved text', async ({ page }) => {
  test.skip(!existsSync(approved), 'the handoff folder is not on this computer');
  const markdown = readFileSync(approved, 'utf8').split('### Still missing')[0];
  const quotes = markdown
    .split('\n')
    .filter((line) => line.startsWith('> '))
    .flatMap((line) => line.slice(2).split(/\*\*|\[|\]|\*/));
  const cells = markdown
    .split('### ')
    .filter((part) => /^(Timeline|Who we|News|Captions)/.test(part))
    .flatMap((part) => part.split('\n').filter((line) => /^\| (?!-|Year|Front|Kind|Moment)/.test(line)))
    .flatMap((line) => line.split('|').slice(1, -1))
    .flatMap((cell) => cell.split('**'));
  const texts = [...quotes, ...cells]
    .map((text) => text.trim())
    .filter(
      (text) =>
        text.length > 3 &&
        !/^(Opening|Na verzending|Bij een fout|Bedankt|Het versturen|\(niet|Je kunt hier zelf iets)/.test(text),
    );
  expect(texts.length).toBeGreaterThan(90);
  await page.goto('/?nogl');
  const normal = (text: string) => text.replace(/\s+/g, '').toLowerCase();
  const shown = normal(await page.evaluate(() => document.body.textContent ?? ''));
  expect(texts.filter((text) => !replaced.test(text) && !shown.includes(normal(text)))).toEqual([]);
  expect(texts.filter((text) => replaced.test(text) && shown.includes(normal(text)))).toEqual([]);
  expect(replacements.filter((text) => !shown.includes(normal(text)))).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const [width, height] of [
    [1440, 810],
    [390, 844],
  ]) {
    test(`everything is readable at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      for (const text of [
        'Direct contact met andere eigenaren',
        'Iedere handel heeft er een vaste plek',
        'Ik vind het ontzettend leuk',
      ])
        await expect(page.getByText(text).first()).toBeVisible();
      await expect(page.getByLabel('Je naam')).toBeVisible();
      await page.locator('#vragen summary').first().click();
      await expect(page.locator('#vragen p').first()).toBeVisible();
      await expect(page.locator('#count')).toBeHidden();
      expect(await page.locator('html').evaluate((e) => e.scrollWidth)).toBe(width);
    });
  }

  test('the form answers after a normal page load', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Je naam').fill('Test Persoon');
    await page.getByLabel('Je zaak').fill('Testzaak');
    await page.getByLabel('Je telefoonnummer of e-mailadres').fill('test-zonder-script@example.com');
    await page.waitForTimeout(1600);
    await page.getByRole('button', { name: 'VERSTUUR' }).click();
    await expect(page.locator('#kennismaken').getByRole('status')).toContainText('er is dus niets verstuurd');
  });
});

test('the page appears without movement when the scripts do not arrive', async ({ page }) => {
  await page.clock.install();
  await page.route('**/_next/static/chunks/*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/loading/);
  await page.clock.runFor(15_500);
  await expect(page.locator('html')).not.toHaveClass(/loading/);
  await expect(page.getByText('Direct contact met andere eigenaren')).toBeVisible();
});

test('an error in the movement leaves a complete page', async ({ page }) => {
  await page.addInitScript(() => {
    CanvasRenderingContext2D.prototype.measureText = () => {
      throw new Error('broken on purpose');
    };
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass('rm');
  await expect(page.getByText('Direct contact met andere eigenaren')).toBeVisible();
  await expect(page.locator('#count')).toBeHidden();
});

test('an address with a section, a reload and the back button', async ({ page, open }) => {
  await open('/?nogl#vragen');
  await page.waitForTimeout(500);
  const place = () => page.evaluate(() => window.scrollY);
  const questions = await topOf(page, '#vragen');
  expect(Math.abs((await place()) - questions)).toBeLessThan(4);
  await page.reload();
  await loaded(page);
  await page.waitForTimeout(500);
  expect(Math.abs((await place()) - questions)).toBeLessThan(4);
  await page.goto('/robots.txt');
  await page.goBack();
  await loaded(page);
  await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
  expect(Math.abs((await place()) - questions)).toBeLessThan(4);
});
