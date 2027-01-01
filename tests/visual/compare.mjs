// Compares the pictures of this website with the approved pictures of the prototype.
//   node tests/visual/compare.mjs --view desktop      (also --reduced)
// A pixel counts as different when a colour differs more than 24 of 255, the same rule as in the handoff.
// Writes a report and, for every picture, approved | website | difference next to each other.
// Always look at the pictures. A low number alone does not prove that it is right.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { handoff, has, option, output } from './shared.mjs';

const set = join(has('reduced') ? 'reduced-motion' : '', option('view', 'desktop'));
const only = option('only')?.split(',');
const approved = option('approved', join(handoff, 'references/screenshots', set));
const made = join(output, 'pictures', set);
const sheets = join(output, 'differences', set);
mkdirSync(sheets, { recursive: true });

const files = readdirSync(made).filter((f) => f.endsWith('.png') && (!only || only.some((o) => f.startsWith(o))));
const compare = async (file) => {
  const name = file.replace('.png', '');
  const original = ['.webp', '.png'].map((e) => join(approved, name + e)).find(existsSync);
  if (!original) return null;
  const a = await sharp(original).metadata();
  const b = await sharp(join(made, file)).metadata();
  const width = Math.min(a.width, b.width);
  const height = Math.round((width * a.height) / a.width);
  const read = (path) => sharp(path).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const [x, y] = await Promise.all([read(original), read(join(made, file))]);
  const difference = Buffer.alloc(x.length);
  let count = 0;
  let top = height;
  let bottom = 0;
  for (let i = 0; i < x.length; i += 3) {
    const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]));
    if (d > 24) {
      const line = Math.floor(i / 3 / width);
      count++;
      top = Math.min(top, line);
      bottom = Math.max(bottom, line);
      difference[i] = 255;
    } else difference.fill(y[i] >> 2, i, i + 3);
  }
  const raw = { raw: { width, height, channels: 3 } };
  const third = Math.round(Math.min(width, 900));
  const scaled = (data) => sharp(data, raw).resize({ width: third }).png().toBuffer({ resolveWithObject: true });
  const parts = await Promise.all([x, y, difference].map(scaled));
  await sharp({
    create: { width: third * 3 + 16, height: parts[0].info.height, channels: 3, background: '#555' },
  })
    .composite(parts.map(({ data }, i) => ({ input: data, left: i * (third + 8), top: 0 })))
    .webp({ quality: 88 })
    .toFile(join(sheets, `${name}.webp`));
  return {
    name,
    part: (count / (width * height)) * 100,
    where: count ? `${Math.round((top / height) * 100)}% to ${Math.round((bottom / height) * 100)}% of the height` : '',
  };
};

const rows = (await Promise.all(files.map(compare))).filter(Boolean);
for (const r of rows) console.log(r.name.padEnd(38), `${r.part.toFixed(2)}%`.padStart(7), r.where);
rows.sort((a, b) => b.part - a.part);
writeFileSync(
  join(sheets, 'report.html'),
  `<!doctype html><meta charset="utf-8"><title>${set}</title><style>body{background:#222;color:#ddd;font:14px sans-serif;margin:24px}img{width:100%;margin:4px 0 28px}</style><h1>${set}: approved, website, difference</h1>${rows
    .map((r) => `${r.name}: ${r.part.toFixed(2)}% ${r.where}<img src="${r.name}.webp">`)
    .join('')}`,
);
console.log(`Report: ${join(sheets, 'report.html')}`);
