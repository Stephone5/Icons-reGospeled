/**
 * Turn scene bitmaps into ink paths for the home scroll story.
 *
 * Looks in public/assets/story for scene-1..8.webp (also .png or .jpg).
 * Prefers autotrace --centerline when that program is installed, so the
 * paths are strokes. Otherwise uses potrace outlines and strokes those
 * outlines. Writes scene-N.paths.svg and scene-N.trace.json.
 *
 * A thin or tangled trace is marked mode "reveal". The page then keeps
 * the bitmap and uncovers it with a moving ink mask instead of flipping.
 *
 *   node scripts/trace-story.mjs
 *   node scripts/trace-story.mjs --dir public/assets/story
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dirArg = process.argv.indexOf('--dir');
const dir = dirArg >= 0 ? process.argv[dirArg + 1] : join(root, 'public/assets/story');

function has(cmd) {
  try {
    execFileSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function pathStats(svg) {
  const parts = [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((m) => m[1]);
  const length = parts.reduce((sum, d) => sum + d.length, 0);
  return { count: parts.length, length };
}

function strokeOutline(svg) {
  return svg
    .replace(/fill="[^"]*"/g, 'fill="none"')
    .replace(/stroke="[^"]*"/g, 'stroke="#2B2B2B"')
    .replace(/<path\b/g, '<path fill="none" stroke="#2B2B2B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"');
}

function traceOne(src, destSvg) {
  const tmp = mkdtempSync(join(tmpdir(), 'irg-trace-'));
  try {
    const bmp = join(tmp, 'in.pbm');
    if (has('autotrace')) {
      const ppm = join(tmp, 'in.ppm');
      execFileSync('convert', [src, '-threshold', '55%', '-resize', '1400x', ppm]);
      const svg = execFileSync('autotrace', ['--centerline', '--output-format', 'svg', ppm], { encoding: 'utf8' });
      writeFileSync(destSvg, strokeOutline(svg));
      return 'autotrace-centerline';
    }
    if (!has('potrace') || !has('convert')) {
      throw new Error('potrace and imagemagick are required (autotrace is used when present)');
    }
    execFileSync('convert', [src, '-threshold', '60%', '-resize', '1100x', `pbm:${bmp}`]);
    execFileSync('potrace', ['-s', '-t', '12', '-a', '1.2', '-O', '0.3', '-o', destSvg, bmp]);
    writeFileSync(destSvg, strokeOutline(readFileSync(destSvg, 'utf8')));
    return 'potrace-outline';
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

let wrote = 0;
for (let n = 1; n <= 8; n++) {
  const src = ['webp', 'png', 'jpg'].map((ext) => join(dir, `scene-${n}.${ext}`)).find((p) => existsSync(p));
  const jsonPath = join(dir, `scene-${n}.trace.json`);
  if (!src) {
    console.log(`scene ${n}: no bitmap, placeholder SVG stays in use`);
    continue;
  }
  const dest = join(dir, `scene-${n}.paths.svg`);
  try {
    const tracer = traceOne(src, dest);
    const stats = pathStats(readFileSync(dest, 'utf8'));
    const outline = tracer === 'potrace-outline';
    const poor = outline || stats.count < 8 || stats.count > 220 || stats.length < 400;
    const mode = poor ? 'reveal' : 'vector';
    const record = {
      mode,
      tracer,
      src: mode === 'vector' ? `/assets/story/scene-${n}.paths.svg` : `/assets/story/scene-${n}.webp`,
      paths: stats.count,
      note: outline
        ? 'The outline trace lost the pen weight in the hatching, so the page uncovers the still with an ink mask.'
        : (poor ? 'Trace was too thin or too tangled, so the page uses an ink reveal on the still.' : ''),
    };
    if (poor) rmSync(dest, { force: true });
    writeFileSync(jsonPath, JSON.stringify(record, null, 2) + '\n');
    console.log(`scene ${n}: ${mode} via ${tracer} (${stats.count} paths)`);
    wrote += 1;
  } catch (err) {
    const record = {
      mode: 'reveal',
      src: `/assets/story/scene-${n}.webp`,
      note: String(err.message || err).slice(0, 180),
    };
    writeFileSync(jsonPath, JSON.stringify(record, null, 2) + '\n');
    console.log(`scene ${n}: reveal (${record.note})`);
    wrote += 1;
  }
}
console.log(wrote ? `updated ${wrote} scene traces` : 'no scene bitmaps yet');
