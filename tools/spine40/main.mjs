import { atlasStats } from './lib/pack.mjs';
import { mkdirSync, mkdtempSync, renameSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { fit } from './lib/fit.mjs';
import { compiled } from './lib/convert.mjs';
import { extractPSD } from './lib/psd.mjs';
import { sprint } from './recipes/sprint.mjs';
import { conch } from './recipes/conch.mjs';
import { background } from './recipes/background.mjs';
import { deliver, read40, seams } from './lib/deliver.mjs';
import { verify } from './lib/runtime.mjs';
import { review, diff } from './lib/review.mjs';

const help = `npm run spine40 -- COMMAND [inputs] --out NEW_DIR
 build --rig rig.json --motion motion.json --name Hero [--checks checks.json] [--loop] [--review] [--csharp] [--video]
 sprint PSD_OR_EXTRACTED_DIR [--review] [--csharp] [--video]
 conch PNG1 PNG2 [--review] [--csharp] [--video]
 extract PSD
 review FILE.json [--times 0,.2,.4] [--box x,y,w,h] [--scale 2] [--point x,y@bone]
 seams FILE.json --anim Run --pairs A:B,C:D --times 0,.2,.4
 fit SOURCE.png REFERENCE.png --box x,y,w,h --seed cx,cy,scale,degrees
 diff LEFT.png RIGHT.png
 check FILE.json [--loop] [--bounds]    (no --out)`;
const str = { type: 'string' },
  flag = { type: 'boolean' };
const {
  values: v,
  positionals: [command, ...args],
} = parseArgs({
  allowPositionals: true,
  options: {
    rig: str,
    motion: str,
    name: str,
    checks: str,
    out: str,
    review: flag,
    loop: flag,
    bounds: flag,
    csharp: flag,
    video: flag,
    anim: str,
    pairs: str,
    times: str,
    point: str,
    box: str,
    seed: str,
    scale: str,
    help: flag,
  },
});
function input(n) {
  if (args.length !== n) throw Error(command + ' expects ' + n + ' input path(s)');
  return args.map((s) => resolve(s));
}
function list(s) {
  const items = s.split(',');
  if (items.some((i) => !i.trim() || !Number.isFinite(+i))) throw Error('Invalid number list ' + s);
  return items.map(Number);
}
async function run(out, tmp) {
  const opts = { ...v, loop: !!v.loop };
  switch (command) {
    case 'build': {
      input(0);
      if (!v.rig || !v.motion || !v.name || !/^[-A-Za-z0-9_]+$/.test(v.name))
        throw Error('Need --rig, --motion and --name (ASCII letters, numbers, _ or -)');
      const checks = v.checks ? JSON.parse(readFileSync(resolve(v.checks))) : {};
      for (const k of Object.keys(checks))
        if (!['anchors', 'pairs', 'markers'].includes(k) || !Array.isArray(checks[k]))
          throw Error('Invalid checks field ' + k);
      if (checks.pairs?.length || checks.markers?.length) opts.csharp = true;
      const dir = join(tmp, 'source');
      execFileSync(
        process.execPath,
        [
          join(import.meta.dir, '../../cli.ts'),
          'build',
          '--rig',
          resolve(v.rig),
          '--motion',
          resolve(v.motion),
          '--pack',
          '--page-edges',
          'free',
          '--out',
          dir,
        ],
        { stdio: ['ignore', 'inherit', 'inherit'] },
      );
      return deliver({ ...compiled(dir, v.name), checks }, out, tmp, opts);
    }
    case 'extract':
      return { layers: extractPSD(input(1)[0], out).length };
    case 'sprint': {
      const [file] = input(1);
      let dir = file;
      if (file.toLowerCase().endsWith('.psd')) {
        dir = join(tmp, 'layers');
        extractPSD(file, dir);
      }
      const checks = JSON.parse(readFileSync(join(import.meta.dir, 'recipes/sprint-checks.json')));
      return deliver({ ...sprint(dir), checks, background: background(dir) }, out, tmp, { ...opts, loop: true });
    }
    case 'conch':
      return deliver(conch(...input(2)), out, tmp, { ...opts, loop: true });
    case 'review': {
      const viewBox = v.box && list(v.box);
      if (
        (viewBox && (viewBox.length !== 4 || viewBox[2] <= 0 || viewBox[3] <= 0)) ||
        (v.scale !== undefined && !(Number(v.scale) > 0 && Number.isFinite(+v.scale)))
      )
        throw Error('Invalid --box or --scale');
      const [file] = input(1);
      read40(file);
      return review(file, out, {
        times: v.times && list(v.times),
        viewBox,
        scale: v.scale ? +v.scale : undefined,
        points: v.point ? [v.point] : undefined,
      });
    }
    case 'fit': {
      if (!v.box || !v.seed) throw Error('Need --box and --seed');
      const r = fit(...input(2), list(v.box), list(v.seed));
      writeFileSync(join(out, 'fit.json'), JSON.stringify(r, null, 2));
      return r;
    }
    case 'diff':
      return diff(...input(2), out);
    case 'seams': {
      if (!v.pairs || !v.times || !v.anim) throw Error('Need --anim --pairs --times');
      const r = seams(input(1)[0], v.anim, v.pairs, list(v.times));
      writeFileSync(join(out, 'seams.json'), JSON.stringify(r, null, 2));
      return r.map(({ a, b, status, banded, gapOpen, ghost }) => ({
        a,
        b,
        status,
        banded,
        open: gapOpen.worst,
        ghost: ghost.worst,
      }));
    }
    default:
      throw Error(help);
  }
}
async function main() {
  if (v.help || !command) {
    console.log(help);
    return;
  }
  if (v.checks && command !== 'build') throw Error('--checks requires build');
  if (v.bounds && command !== 'check') throw Error('--bounds requires check');
  if (command === 'check') {
    const runtime = read40(input(1)[0]);
    return { ...verify(runtime, { loop: !!v.loop, bounds: v.bounds }), atlas: atlasStats(runtime) };
  }
  if (!v.out) throw Error('Expected --out NEW_DIR');
  const out = resolve(v.out);
  if (existsSync(out)) throw Error('Refusing existing output ' + out);
  mkdirSync(dirname(out), { recursive: true });
  const tmp = mkdtempSync(join(dirname(out), '.spine40-'));
  try {
    const dir = join(tmp, 'result');
    mkdirSync(dir);
    const report = await run(dir, tmp);
    if (existsSync(out)) throw Error('Output appeared during build: ' + out);
    renameSync(dir, out);
    return { out, report };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
try {
  const result = await main();
  if (result) console.log(JSON.stringify(result, null, 2));
} catch (e) {
  console.error('spine40: ' + e.message);
  process.exitCode = 1;
}
