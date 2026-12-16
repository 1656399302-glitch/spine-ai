// Run with the checkout's Bun. Inspect one Spine export or both archives of a core delivery.
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { read40 } from '../../../../tools/spine40/lib/deliver.mjs';
import { verify } from '../../../../tools/spine40/lib/runtime.mjs';
import { atlasStats } from '../../../../tools/spine40/lib/pack.mjs';

const { unzipSync } = createRequire(new URL('../../../../tools/spine40/package.json', import.meta.url))('fflate');

function assert(ok, message) {
  if (!ok) throw Error(message);
}

function audit() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { loop: { type: 'string', multiple: true }, expect: { type: 'string', multiple: true } },
  });
  assert(
    positionals.length === 1,
    'audit-delivery.mjs OUTPUT_DIR|FILE.json [--loop NAME] [--expect NAME=SECONDS]',
  );
  const dir = resolve(positionals[0]);
  const loops = new Set(values.loop ?? []);
  const expected = (values.expect ?? []).map((entry) => {
    const i = entry.lastIndexOf('=');
    const duration = Number(entry.slice(i + 1));
    assert(i > 0 && Number.isFinite(duration) && duration > 0, 'Expected NAME=SECONDS');
    return [entry.slice(0, i), duration];
  });
  const warnings = new Set();
  function inspectClips(runtime, tag, report) {
    const clips = runtime.data.animations;
    const recorded = report?.variants?.[tag];
    if (report)
      assert(
        recorded?.version === runtime.data.version &&
          recorded?.bones === runtime.data.bones.length &&
          recorded?.slots === runtime.data.slots.length &&
          recorded?.animations?.length === clips.length,
        tag + ' stale skeleton report',
      );
    for (const key of loops)
      assert(
        clips.some((c) => c.name === key),
        'Missing loop ' + key,
      );
    for (const [key, seconds] of expected) {
      const clip = clips.find((c) => c.name === key);
      assert(clip && Math.abs(clip.duration - seconds) < 1e-5, 'Expected ' + key + ' at ' + seconds + 's');
    }
    // Check each clip on its own so a one-shot may share a package with a loop.
    const bounds = runtime.data.width > 0 && runtime.data.height > 0;
    if (!bounds) warnings.add('Skeleton header bounds not declared. Skipped coverage measurement.');
    const animations = [];
    for (const clip of clips) {
      runtime.data.animations = [clip];
      const result = verify(runtime, {
        bounds,
        loop: loops.has(clip.name),
        anchors: report?.checks?.anchors,
      });
      const a = result.animations[0];
      const saved = recorded?.animations?.find((c) => c.name === a.name);
      if (report)
        assert(
          saved && saved.duration === a.duration && saved.samples === a.samples,
          tag + ' stale clip report ' + a.name,
        );
      for (const row of a.bounds ?? [])
        if (row.visibleFrames)
          warnings.add(
            a.name + ' / ' + row.slot + ' visible outside skeleton header bounds at ' + row.firstVisibleTime + 's',
          );
      animations.push(a);
    }
    runtime.data.animations = clips;
    return animations;
  }
  if (statSync(dir).isFile()) {
    assert(dir.toLowerCase().endsWith('.json'), 'Expected a skeleton JSON');
    const runtime = read40(dir);
    const atlas = atlasStats(runtime);
    return {
      scope: 'single-export',
      version: runtime.data.version,
      animations: inspectClips(runtime),
      atlas,
      warnings: [...warnings],
    };
  }
  const report = JSON.parse(readFileSync(join(dir, 'verification.json'), 'utf8'));
  const name = report.name;
  assert(typeof name === 'string' && /^[-A-Za-z0-9_]+$/.test(name), 'Unexpected asset name');
  const files = [name + '.json', name + '.atlas.txt', name + '.png'];
  let first;
  for (const warning of report.atlas?.warnings ?? []) warnings.add(warning);
  for (const [tag, folder, pma] of [
    ['PMA', 'Unity', true],
    ['Straight', 'UnityLinear', false],
  ]) {
    const zipped = unzipSync(readFileSync(join(dir, name + '-Spine4.0-' + tag + '.zip')));
    assert(Object.keys(zipped).length === 3, tag + ' ZIP should have exactly three entries');
    for (const key of files) {
      assert(
        Object.hasOwn(zipped, key) && readFileSync(join(dir, folder, key)).equals(zipped[key]),
        tag + ' ZIP mismatch ' + key,
      );
    }
    const runtime = read40(join(dir, folder, files[0]));
    const page = runtime.atlas.pages[0];
    assert(page.name === files[2] && page.pma === pma, tag + ' atlas page or pma flag mismatch');
    const atlas = atlasStats(runtime);
    for (const k of Object.keys(atlas)) assert(report.atlas?.[k] === atlas[k], tag + ' stale atlas report ' + k);
    const rgba = runtime.pages.get(page.name).data;
    const animations = inspectClips(runtime, tag, report);
    const skeleton = Buffer.from(zipped[files[0]]);
    const regions = Buffer.from(zipped[files[1]])
      .toString('utf8')
      .replace(/^pma: (true|false)$/m, 'pma: <mode>');
    if (first) {
      assert(first.skeleton.equals(skeleton), 'Skeleton JSON differs between variants');
      // In generation order the first texture is PMA and the second is straight.
      // Their alpha and premultiplied visible colours must agree over the entire page.
      for (let i = 0; i < rgba.length; i += 4) {
        const alpha = rgba[i + 3];
        assert(first.rgba[i + 3] === alpha, 'Texture alpha differs between variants');
        for (let k = 0; k < 3; k++)
          if (Math.round((rgba[i + k] * alpha) / 255) !== first.rgba[i + k])
            throw Error('PMA and straight textures disagree at pixel ' + i / 4);
      }
      assert(first.regions === regions, 'Atlas placements differ between variants');
      assert(JSON.stringify(first.animations) === JSON.stringify(animations), 'Variant checks disagree');
    } else first = { skeleton, regions, animations, atlas, rgba };
  }
  if ((report.checks?.pairs?.length || report.checks?.markers?.length) && !report.csharp?.length)
    warnings.add('No recorded C# contact check');
  return {
    name,
    variants: ['PMA', 'Straight'],
    animations: first.animations,
    atlas: first.atlas,
    recordedCsharp: !!report.csharp?.length,
    warnings: [...warnings],
  };
}

try {
  console.log(JSON.stringify(audit(), null, 2));
} catch (error) {
  console.error('audit-delivery: ' + error.message);
  process.exitCode = 1;
}
