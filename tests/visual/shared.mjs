// Shared by the picture tools. They compare this website with the approved prototype and read everything
// from the handoff folder, which is never changed. Results go to tests/visual/output, outside Git.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const output = join(here, 'output');
export const handoff = resolve(process.env.HANDOFF ?? join(here, '../../../COLLECTIV-Development-Handoff'));
if (!existsSync(handoff)) {
  console.error(`The handoff folder is not at ${handoff}. Set HANDOFF to its location.`);
  process.exit(1);
}

export const option = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
export const has = (name) => process.argv.includes(`--${name}`);
export const reference = (path) => join(handoff, 'development/reference-tests', path);

/** --gpu uses the graphics card of a Mac: much faster, with tiny differences. Without it the result is the same everywhere. */
export const browserArguments = has('gpu')
  ? ['--use-angle=metal', '--enable-gpu']
  : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

/** Divides a list over several workers, in consecutive parts because neighbours share a page. */
export const divide = (list, workers) => {
  const size = Math.ceil(list.length / workers);
  return Array.from({ length: workers }, (_, i) => list.slice(i * size, (i + 1) * size)).filter((part) => part.length);
};

/** Time only advances when a tool says so. Runs in the page before all other scripts. */
export const controlledClock = () => {
  let now = 0;
  let queue = [];
  let id = 0;
  const draw = WebGL2RenderingContext.prototype.drawElements;
  window.__cheap = false;
  WebGL2RenderingContext.prototype.drawElements = function (...a) {
    if (!window.__cheap) draw.apply(this, a); // waiting does not need the expensive pictures
  };
  performance.now = () => now;
  window.requestAnimationFrame = (f) => {
    queue.push([++id, f]);
    return id;
  };
  window.cancelAnimationFrame = (i) => {
    queue = queue.filter((q) => q[0] !== i);
  };
  window.__again = () => {
    window.__cheap = false;
    window.__redraw?.();
  };
  window.__step = (ms, n = 1) => {
    for (let i = 0; i < n; i++) {
      now += ms;
      const frames = queue;
      queue = [];
      for (const [, f] of frames) f(now);
    }
  };
};
