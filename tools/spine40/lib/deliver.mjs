import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import { zipSync, unzipSync } from 'fflate';
import { checkShapes } from './convert.mjs';
import { load40, verify, measureSeams } from './runtime.mjs';
import { review } from './review.mjs';

function pages(page, passes) {
  const { width, height } = page;
  const data = Buffer.from(page.data);
  if (data.length !== 4 * width * height) throw Error('Invalid page length');
  const pm = Buffer.from(data);
  let good = new Uint8Array(width * height);
  for (let i = 0; i < good.length; i++) {
    good[i] = data[4 * i + 3] > 0;
    for (let c = 0; c < 3; c++) pm[4 * i + c] = Math.round((data[4 * i + c] * data[4 * i + 3]) / 255);
  }
  for (let pass = 0; pass < passes; pass++) {
    const next = good.slice();
    for (let p = width + 1; p < good.length - width - 1; p++) {
      if (good[p]) continue;
      for (const q of [p - 1, p + 1, p - width, p + width])
        if (good[q]) {
          for (let k = 0; k < 3; k++) data[4 * p + k] = data[4 * q + k];
          next[p] = 1;
          break;
        }
    }
    good = next;
  }
  return [pm, data];
}
export function read40(file) {
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  const base = file.slice(0, -5);
  const text = readFileSync(base + (existsSync(base + '.atlas.txt') ? '.atlas.txt' : '.atlas'), 'utf8');
  const page = text.split(/\r?\n/)[0];
  if (!page || basename(page) !== page || !page.endsWith('.png')) throw Error('Expected adjacent PNG page');
  checkShapes(doc);
  return load40(doc, text, PNG.sync.read(readFileSync(join(dirname(file), page))));
}
function probe(dir, path, data, config, bg, video) {
  const proj = join(import.meta.dir, '../probe');
  const runtimeDir = process.env.Spine40Dir || join(proj, '../.local/spine-csharp');
  if (!existsSync(runtimeDir))
    throw Error('Set Spine40Dir to the absolute path of the Spine C# 4.0 source tree for --csharp or --video');
  const raw = join(dir, 'atlas.raw'),
    cfg = join(dir, 'checks.json');
  writeFileSync(raw, data);
  writeFileSync(cfg, JSON.stringify(config));
  execFileSync('dotnet', ['build', proj, '-c', 'Release', '--nologo'], { stdio: 'inherit' });
  const args = [join(proj, 'bin/Release/net8.0/Probe.dll'), path, raw, cfg];
  if (video) {
    const background = join(dir, 'bg.raw');
    if (bg) writeFileSync(background, PNG.sync.read(bg).data);
    args.push(dirname(dirname(path)), background);
  }
  return JSON.parse(execFileSync('dotnet', args, { encoding: 'utf8' }));
}
export async function deliver(input, out, tmp, opts) {
  const { json, page, name, source, bleed, background, checks = {} } = input;
  const doc = JSON.parse(json);
  checkShapes(doc);
  const { width, height, regions } = page;
  const [pm, straight] = pages(page, bleed);
  const report = { name, checks, variants: {}, csharp: null };
  for (const [variant, tag, data, pma] of [
    ['Unity', 'PMA', pm, true],
    ['UnityLinear', 'Straight', straight, false],
  ]) {
    const atlas =
      name +
      '.png\nsize: ' +
      width +
      ',' +
      height +
      '\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\npma: ' +
      pma +
      '\n' +
      regions;
    const files = {
      [name + '.json']: Buffer.from(json),
      [name + '.atlas.txt']: Buffer.from(atlas),
      [name + '.png']: PNG.sync.write({ width, height, data }),
    };
    const dir = join(out, variant);
    mkdirSync(dir);
    for (const [key, val] of Object.entries(files)) writeFileSync(join(dir, key), val);
    const runtime = read40(join(dir, name + '.json'));
    if (runtime.atlas.pages[0].pma !== pma) throw Error(tag + ' incorrect PMA flag');
    report.variants[tag] = verify(runtime, { loop: opts.loop, anchors: checks.anchors, source });
    const zip = zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) });
    const unpacked = unzipSync(zip);
    for (const [key, val] of Object.entries(files))
      if (!val.equals(unpacked[key])) throw Error('ZIP failed for ' + key);
    writeFileSync(join(out, name + '-Spine4.0-' + tag + '.zip'), zip);
  }
  const path = join(out, 'Unity', name);
  if (background) writeFileSync(join(out, 'background.png'), background);
  if (opts.csharp || opts.video) {
    report.csharp = probe(
      tmp,
      path,
      pm,
      { pairs: [], markers: [], ...checks, loop: opts.loop },
      background,
      opts.video,
    );
  }
  if (opts.review) {
    report.review = await review(join(out, 'UnityLinear', name + '.json'), join(out, 'Review'));
  }
  writeFileSync(join(out, 'verification.json'), JSON.stringify(report, null, 2));
  return report.variants.PMA;
}
export function seams(file, anim, slots, times) {
  const runtime = read40(file);
  const pairs = slots.split(',').map((v) => {
    const [a, b, ...extra] = v.split(':');
    if (extra.length || !a || !b) throw Error('Use slotA:slotB');
    return { a, b };
  });
  return measureSeams(runtime, anim, pairs, times);
}
