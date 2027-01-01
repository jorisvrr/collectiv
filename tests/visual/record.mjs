// Records the eleven approved films with this website: same scroll positions, speed and pointer as the prototype.
// Every frame is calculated separately, so the speed is exact, also on a slow computer. Then compares frame by frame.
//   node tests/visual/record.mjs --view desktop --gpu --url "http://localhost:3100/?q=1"
// Options: --view phone, --only 03,05, --workers 4, --approved folder (other films to compare with). Needs ffmpeg. Output: tests/visual/output/films/<view>.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { browserArguments, controlledClock, handoff, option, output, reference } from './shared.mjs';

/** times: seconds of the scroll positions. pointer: [seconds, x, y] as part of the screen. actions: [seconds, action] */
const films = [
  {
    name: '01-loading-and-hero',
    start: true,
    length: 5.2,
    times: [0],
    pointer: [
      [3.6, 0.5, 0.4],
      [5.2, 0.2, 0.35],
    ],
  },
  {
    name: '02-object-and-pointer',
    length: 7,
    times: [0],
    pointer: [
      [0, 0.5, 0.2],
      [1, 0.46, 0.5],
      [2.6, 0.52, 0.55],
      [3.4, 0.52, 0.55],
      [4.4, 0.36, 0.5],
      [5.4, 0.36, 0.5],
      [7, 0.8, 0.3],
    ],
    actions: [
      [1.2, 'down'],
      [1.3, 'up'],
      [2, 'down'],
      [2.1, 'up'],
      [3.4, 'down'],
      [5.3, 'up'],
    ],
  },
  {
    name: '03-introduction',
    length: 7,
    times: [0, 5.6, 7],
    pointer: [
      [5.4, 0.1, 0.9],
      [7, 0.34, 0.4],
    ],
  },
  { name: '04-benefits', length: 8.5, times: [0, 1.8, 8, 8.5] },
  { name: '05-text-lights-up', length: 5, times: [0, 4.6, 5] },
  {
    name: '06-timeline-to-vandaag',
    length: 15,
    times: [0, 14, 15],
    pointer: [
      [0, 0.3, 0.5],
      [12, 0.75, 0.47],
    ],
  },
  {
    name: '07-vandaag-to-large-text',
    length: 11,
    times: [0, 5, 7.4, 10.4, 11],
    pointer: [
      [4.6, 0.9, 0.9],
      [5.4, 0.2, 0.45],
      [7.2, 0.8, 0.5],
    ],
  },
  {
    name: '08-example-cards-and-news',
    length: 9,
    times: [0, 3.6, 5.2, 9],
    pointer: [
      [0, 0.02, 0.5],
      [0.5, 0.3, 0.35],
      [1.7, 0.3, 0.35],
      [2.1, 0.78, 0.35],
      [3.4, 0.78, 0.35],
      [3.8, 0.02, 0.9],
      [5.4, 0.5, 0.5],
    ],
    actions: [
      [6.4, 'down'],
      [6.5, 'up'],
    ],
  },
  { name: '09-letter-and-signature', length: 7.5, times: [0, 3, 7.5] },
  { name: '10-invitation-and-form', length: 6, times: [0, 2.6, 6], actions: [[3, 'open']] },
  {
    name: '11-footer',
    length: 6,
    times: [0, 2, 6],
    screensFromEnd: [1.8, 1, 1],
    pointer: [
      [3, 0.05, 0.8],
      [5.4, 0.9, 0.8],
    ],
  },
];

const FPS = 30;
const view = option('view', 'desktop');
const phone = view === 'phone';
const size = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const only = option('only')?.split(',');
const address = option('url', 'http://localhost:3000/?q=1');
const positions = JSON.parse(readFileSync(reference('positions.json'), 'utf8'))[`films-${view}`];
const folder = join(output, 'films', view);
mkdirSync(folder, { recursive: true });

const smooth = (x) => x * x * (3 - 2 * x);
const along = (keys, t, n) => {
  if (t <= keys[0][0]) return keys[0][n];
  for (let i = 1; i < keys.length; i++) {
    const [a, b] = [keys[i - 1], keys[i]];
    if (t <= b[0]) return a[n] + (b[n] - a[n]) * smooth((t - a[0]) / (b[0] - a[0]));
  }
  return keys.at(-1)[n];
};

/** The controlled clock also moves CSS transitions. */
const controlledTransitions = () => {
  const times = new Map();
  const step = window.__step;
  window.__film = (ms) => {
    step(ms);
    for (const animation of document.getAnimations()) {
      if (!times.has(animation)) {
        animation.pause();
        times.set(animation, 0);
      }
      const t = times.get(animation) + ms;
      times.set(animation, t);
      if (t >= animation.effect.getComputedTiming().endTime) animation.finish();
      else animation.currentTime = t;
    }
  };
  window.__fast = (n) => {
    window.__cheap = true;
    for (let i = 0; i < n; i++) window.__film(33);
    window.__cheap = false;
  };
};

const record = async (browser, film) => {
  const context = await browser.newContext({ viewport: size, hasTouch: phone, isMobile: phone });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('page error:', error.message));
  await page.addInitScript(controlledClock);
  await page.addInitScript(controlledTransitions);
  await page.goto(address);
  await page.waitForFunction(() => document.querySelectorAll('#count s').length, null, { polling: 30 });
  await page.waitForTimeout(600);
  let path = [[0, 0]];
  if (!film.start) {
    const loading = () => page.evaluate(() => document.documentElement.classList.contains('loading'));
    for (let i = 0; i < 400 && (await loading()); i++) {
      await page.evaluate(() => window.__fast(2));
      await page.waitForTimeout(15);
    }
    await page.evaluate(() => window.__fast(90));
    // the large text was made longer than in the prototype, so the films after it start lower on the page
    const longer = await page.evaluate((steps) => {
      const { offsetHeight } = document.querySelector('#woorden');
      return Math.round(offsetHeight - innerHeight - steps * 0.64 * Math.max(innerHeight, 620));
    }, 5.6);
    const shift = Number(film.name.slice(0, 2)) > 7 ? longer : 0;
    path = film.times.map((t, i) => [t, positions[film.name][i] + shift]);
    if (film.screensFromEnd) {
      // another computer may round the lines of text differently, so the end of the page is measured here
      const end = await page.evaluate(() => document.documentElement.scrollHeight);
      path = film.times.map((t, i) => [t, Math.round(end - size.height * film.screensFromEnd[i])]);
    }
    await page.evaluate((y) => window.scrollTo(0, y), path[0][1]);
    await page.evaluate(() => window.__fast(60));
    // pictures load in real time, while the clock of the page stands still
    await page.waitForTimeout(700);
    await page.evaluate(() => window.__fast(2));
  }
  const file = join(folder, `${film.name}.mp4`);
  const video = [
    '-c:v',
    'libx264',
    '-crf',
    '20',
    '-preset',
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
  ];
  const source = ['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-'];
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...source, ...video, file], {
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  const done = new Promise((resolve) => ffmpeg.on('close', resolve));
  const actions = [...(film.actions ?? [])];
  let last = -1;
  for (let i = 0, t = 0; t < film.length; t = ++i / FPS) {
    const y = Math.round(along(path, t, 1));
    if (y !== last) await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), (last = y));
    if (film.pointer && !phone && t >= film.pointer[0][0])
      await page.mouse.move(along(film.pointer, t, 1) * size.width, along(film.pointer, t, 2) * size.height);
    while (actions.length && t >= actions[0][0]) {
      const action = actions.shift()[1];
      if (action === 'open') await page.evaluate(() => document.querySelector('[data-part="open-form"]').click());
      else if (!phone) await page.mouse[action]();
    }
    await page.evaluate((ms) => window.__film(ms), 1000 / FPS);
    ffmpeg.stdin.write(await page.screenshot({ type: 'jpeg', quality: 93 }));
  }
  ffmpeg.stdin.end();
  await done;
  await context.close();
  return file;
};

/** All frames of a film as small grey pictures. Small, because compression of the films changes single pixels. */
const WIDTH = 160;
const HEIGHT = Math.round((WIDTH * size.height) / size.width);
const frames = async (file) => {
  const child = spawn('ffmpeg', [
    '-loglevel',
    'error',
    '-i',
    file,
    '-vf',
    `scale=${WIDTH}:${HEIGHT}`,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'gray',
    '-',
  ]);
  const parts = [];
  for await (const part of child.stdout) parts.push(part);
  const all = Buffer.concat(parts);
  const length = WIDTH * HEIGHT;
  return Array.from({ length: Math.floor(all.length / length) }, (_, i) => all.subarray(i * length, (i + 1) * length));
};
const distance = (a, b) => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length / 2.55;
};
const still = (file, seconds) =>
  new Promise((resolve) => {
    const child = spawn('ffmpeg', [
      '-loglevel',
      'error',
      '-ss',
      String(seconds),
      '-i',
      file,
      '-frames:v',
      '1',
      '-f',
      'image2pipe',
      '-c:v',
      'png',
      '-',
    ]);
    const parts = [];
    child.stdout.on('data', (part) => parts.push(part));
    child.on('close', () => resolve(Buffer.concat(parts)));
  });

/** Eight moments of both films below each other: approved above, this website below. */
const sheet = async (film, approved, file, worst) => {
  const moments = [...Array.from({ length: 7 }, (_, i) => ((i + 0.5) * film.length) / 7), worst / FPS].sort(
    (a, b) => a - b,
  );
  const width = phone ? 200 : 360;
  const height = Math.round((width * size.height) / size.width);
  const pictures = await Promise.all(
    moments.flatMap((t, i) =>
      [approved, file].map(async (source, row) => ({
        input: await sharp(await still(source, t))
          .resize(width, height)
          .toBuffer(),
        left: phone ? i * (width + 4) : (i % 4) * (width + 4),
        top: phone ? row * (height + 4) : (Math.floor(i / 4) * 2 + row) * (height + 4),
      })),
    ),
  );
  const columns = phone ? 8 : 4;
  const rows = phone ? 2 : 4;
  await sharp({
    create: { width: columns * (width + 4), height: rows * (height + 4), channels: 3, background: '#803030' },
  })
    .composite(pictures)
    .png()
    .toFile(join(folder, `${film.name}.png`));
};

const todo = films
  .filter(
    (film) => (film.start || positions[film.name]) && (!only || only.some((start) => film.name.startsWith(start))),
  )
  .sort((a, b) => b.length - a.length);
const results = [];
const worker = async () => {
  const browser = await chromium.launch({ args: browserArguments });
  for (let film = todo.shift(); film; film = todo.shift()) {
    const file = await record(browser, film);
    const approved = join(
      resolve(option('approved', join(handoff, 'references/motion-studies', view))),
      `${film.name}.mp4`,
    );
    const [a, b] = await Promise.all([frames(approved), frames(file)]);
    const distances = a.slice(0, b.length).map((frame, i) => distance(frame, b[i]));
    const worst = distances.indexOf(Math.max(...distances));
    const average = distances.reduce((sum, x) => sum + x, 0) / distances.length;
    await sheet(film, approved, file, worst);
    results.push({
      film: film.name,
      frames: [a.length, b.length],
      average,
      highest: distances[worst],
      at: worst / FPS,
    });
    console.log(
      `${view} ${film.name}: frames ${a.length}/${b.length}, average ${average.toFixed(2)}%, highest ${distances[worst].toFixed(2)}% at ${(worst / FPS).toFixed(1)} s`,
    );
  }
  await browser.close();
};
await Promise.all(Array.from({ length: Number(option('workers', '4')) }, worker));
writeFileSync(join(folder, 'report.json'), JSON.stringify(results, null, 2));
