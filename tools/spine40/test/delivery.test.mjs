import { test, expect, afterAll } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { PNG } from 'pngjs';
import { checkShapes, compiled, lower } from '../lib/convert.mjs';
import { read40, seams } from '../lib/deliver.mjs';
import { verify } from '../lib/runtime.mjs';
import { fit } from '../lib/fit.mjs';

const cwd = resolve(import.meta.dir, '../../..');
const tmp = mkdtempSync(join(tmpdir(), 'spine40-test-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const json = (path) => JSON.parse(readFileSync(path));
function cli(...args) {
  return spawnSync(process.execPath, ['tools/spine40/main.mjs', ...args], { cwd, encoding: 'utf8' });
}
function build(name, ...args) {
  const out = join(tmp, name);
  const r = cli(
    'build',
    '--name',
    name,
    '--rig',
    'gallery/' + name + '/rig.json',
    '--motion',
    'gallery/' + name + '/motion.json',
    '--out',
    out,
    ...args,
  );
  if (r.status !== 0) throw Error(r.stderr + '\n' + r.stdout.slice(-500));
  return out;
}
test('walk retains ordered IK, closes the loop and ships both Unity variants', () => {
  const out = build('walk', '--loop', '--review');
  const file = join(out, 'Unity/walk.json'),
    doc = json(file);
  expect(doc.skeleton.spine).toBe('4.0.64');
  expect(doc.skeleton.hash).toBeTruthy();
  expect(doc.ik.map((v) => v.order)).toEqual([0, 1]);
  expect(doc.constraints).toBeUndefined();
  const report = json(join(out, 'verification.json'));
  expect(report.atlas.regionFill).toBeGreaterThan(0.9);
  expect(report.atlas.reservedFill).toBeLessThanOrEqual(1);
  expect(report.atlas.rgbaBytes).toBeLessThan(1024 * 1024 * 4);
  expect(report.atlas.warnings).toEqual([]);
  for (const [tag, dir] of [
    ['PMA', 'Unity'],
    ['Straight', 'UnityLinear'],
  ]) {
    const files = unzipSync(readFileSync(join(out, 'walk-Spine4.0-' + tag + '.zip')));
    expect(Object.keys(files).sort()).toEqual(['walk.atlas.txt', 'walk.json', 'walk.png']);
    for (const [key, val] of Object.entries(files))
      expect(readFileSync(join(out, dir, key)).equals(val)).toBe(true);
    const r = report.variants[tag];
    expect(r.animations[0].samples).toBe(109);
    expect(r.animations[0].loopDelta).toBeLessThan(0.001);
    expect(r.referenceMaxDelta).toBeLessThan(0.001);
    expect(read40(join(out, dir, 'walk.json')).atlas.pages[0].pma).toBe(tag === 'PMA');
  }
  expect(existsSync(join(out, 'Review/sheet-0.png'))).toBe(true);
  expect(cli('check', file, '--loop').status).toBe(0);
  const [contact] = seams(file, 'walk', 'torso:arm_f', [0, 0.225, 0.45, 0.675]);
  expect(contact.banded).toBe(4);
  expect(contact.gapOpen.worst).toBeNull();
  expect(() => seams(file, 'walk', 'missing:arm_f', [0])).toThrow(/Unknown or duplicate slot/);
  expect(() => seams(file, 'walk', 'torso:arm_f', [1])).toThrow(/Invalid sample times/);
  expect(() => verify(read40(file), { anchors: ['hip'] })).toThrow(/anchor moved/);
  const cropped = read40(file);
  cropped.data.width = 20;
  const overflows = verify(cropped, { bounds: true, fps: 2 }).animations[0].bounds;
  expect(overflows.some((row) => row.visibleFrames > 0 && row.maxAlpha > 0)).toBe(true);
  doc.animations.walk.bones.hip.translate.at(-1).x = 9;
  writeFileSync(file, JSON.stringify(doc));
  expect(cli('check', file, '--loop').stderr).toContain('walk loop');
  expect(cli('review', file, '--out', out).stderr).toContain('existing output');
}, 60000);
test('nod maps mesh deformation for both clips and catches incorrect weights', () => {
  const out = build('nod');
  const doc = json(join(out, 'Unity/nod.json'));
  for (const a of Object.values(doc.animations)) {
    expect(a.deform.default).toBeTruthy();
    expect(a.attachments).toBeUndefined();
  }
  const r = json(join(out, 'verification.json')).variants.Straight;
  expect(r.referenceMaxDelta).toBeLessThan(0.001);
  expect(r.animations.map((a) => a.name)).toEqual(['bow', 'idle']);
  const meshes = Object.values(doc.skins[0].attachments).flatMap((t) => Object.values(t));
  const mesh = meshes.find((m) => m.type === 'mesh');
  mesh.vertices = [1, 0, 0, 0, 0.3];
  expect(() => checkShapes(doc)).toThrow(/weights at 0/);
}, 60000);
test('cross-version comparison rejects a valid skeleton with a shifted mid-cycle key', () => {
  const sourceDir = join(tmp, 'original');
  const r = spawnSync(
    process.execPath,
    [
      'cli.ts',
      'build',
      '--rig',
      'gallery/walk/rig.json',
      '--motion',
      'gallery/walk/motion.json',
      '--pack',
      '--out',
      sourceDir,
    ],
    { cwd, encoding: 'utf8' },
  );
  if (r.status !== 0) throw Error(r.stderr);
  const { json: raw, source } = compiled(sourceDir, 'changed');
  const doc = JSON.parse(raw);
  doc.animations.walk.bones.hip.translate[1].x += 5;
  const file = join(sourceDir, 'skeleton.json');
  writeFileSync(file, JSON.stringify(doc));
  expect(() => verify(read40(file), { loop: true })).not.toThrow();
  expect(() => verify(read40(file), { source })).toThrow(/walk t=.*delta .* exceeds/);
  doc.constraints = [];
  writeFileSync(file, JSON.stringify(doc));
  expect(() => read40(file)).toThrow(/constraints/);
}, 60000);
test('unsupported generations, physics and skin constraints stop lowering', () => {
  const base = {
    skeleton: { spine: '4.3.13' },
    bones: [],
    slots: [],
    skins: [{ name: 'default', attachments: {} }],
    animations: {},
  };
  expect(() => lower({ ...base, skeleton: { spine: '4.2.1' } })).toThrow(/Expected rigc 4.3/);
  expect(() => lower({ ...base, constraints: [{ name: 'tail', type: 'physics' }] })).toThrow(
    /tail: unsupported constraint physics/,
  );
  base.skins[0].constraints = ['tail'];
  expect(() => lower(base)).toThrow(/skin constraints/);
});
test('bad PSD leaves no partial output or staging directory', () => {
  const source = join(tmp, 'bad.psd'),
    out = join(tmp, 'bad');
  writeFileSync(source, 'abc');
  const r = cli('extract', source, '--out', out);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('8-bit RGB PSD');
  expect(existsSync(out)).toBe(false);
  expect(readdirSync(tmp).filter((f) => f.startsWith('.spine40-'))).toEqual([]);
});
test('registration recovers a displaced seed and the image diff is readable', () => {
  const file = join(tmp, 'sample.png'),
    im = new PNG({ width: 24, height: 24 });
  for (let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : i % 251;
  writeFileSync(file, PNG.sync.write(im));
  const result = fit(file, file, [4, 4, 16, 16], [13, 11, 1, 0]);
  expect(result.score).toBeGreaterThan(0.95);
  expect(Math.hypot(result.center[0] - 12, result.center[1] - 12)).toBeLessThan(0.15);
  expect(cli('diff', file, file, '--out', join(tmp, 'diff')).status).toBe(0);
  expect(PNG.sync.read(readFileSync(join(tmp, 'diff/diff.png'))).width).toBe(24);
});
