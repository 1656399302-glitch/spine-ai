import { inspectBounds } from './bounds.mjs';
import { Plate } from '../../plate.ts';
// The alias deliberately resolves to the 4.0 parser, independent of rigc's own runtime.
import * as S from 'spine40-runtime';
import { spineGeneration } from '../../../src/generation.ts';
import { seamsOf } from '../../../src/seam.ts';

const quad = [0, 1, 2, 0, 2, 3];
export function load40(doc, text, png) {
  if (!doc.skeleton?.hash) throw Error('Missing skeleton hash for Spine C# 4.0');
  if (spineGeneration(doc.skeleton?.spine) !== '4.0')
    throw Error('Spine 4.0 required, found ' + doc.skeleton?.spine);
  for (const key of ['constraints', 'physics', 'path', 'transform'])
    if (doc[key] !== undefined) throw Error('Unsupported 4.0 skeleton field ' + key);
  for (const [name, a] of Object.entries(doc.animations ?? {}))
    if (a.attachments !== undefined) throw Error(name + ' uses 4.3 attachments instead of 4.0 deform');
  const atlas = new S.TextureAtlas(text);
  if (atlas.pages.length !== 1) throw Error('Expected a single atlas page');
  const p = atlas.pages[0];
  p.texture = { getImage: () => png };
  if (p.width !== png.width || p.height !== png.height) throw Error('Atlas dimensions disagree with PNG');
  for (const r of atlas.regions)
    if (
      !(
        r.width > 0 &&
        r.height > 0 &&
        r.x >= 0 &&
        r.y >= 0 &&
        r.x + (r.degrees === 90 ? r.height : r.width) <= p.width &&
        r.y + (r.degrees === 90 ? r.width : r.height) <= p.height
      )
    )
      throw Error('Atlas bounds: ' + r.name);
  const data = new S.SkeletonJson(new S.AtlasAttachmentLoader(atlas)).readSkeletonData(doc);
  if (!data.animations.length) throw Error('No animations');
  const plate = new Plate(png.width, png.height);
  plate.data.set(png.data);
  return { data, atlas, pages: new Map([[p.name, plate]]) };
}
function frame(sk, time, index) {
  const pieces = [],
    attachments = [];
  for (const s of sk.drawOrder) {
    const r = s.getAttachment();
    if (!r) continue;
    const mesh = r instanceof S.MeshAttachment;
    if (!mesh && !(r instanceof S.RegionAttachment)) throw Error(s.data.name + ': expected region or mesh');
    const world = new Array(mesh ? r.worldVerticesLength : 8);
    if (mesh) r.computeWorldVertices(s, 0, world.length, world, 0, 2);
    else r.computeWorldVertices(s.bone, world, 0, 2);
    const tint = ['r', 'g', 'b', 'a'].map((k) => s.color[k] * r.color[k]);
    const slot = s.data.name,
      kind = mesh ? 'mesh' : 'region',
      triangles = mesh ? r.triangles : quad;
    if (!world.every(Number.isFinite) || !tint.every(Number.isFinite))
      throw Error(slot + ' nonfinite pose at ' + time);
    const page = r.region.page.name;
    pieces.push({ slot, attachment: r, kind, world, uvs: r.uvs, triangles, tint, page });
    attachments.push({ slot, attachment: r.name, kind, vertices: world, triangles, color: tint });
  }
  const bones = sk.bones.map((b) => ({
    name: b.data.name,
    worldX: b.worldX,
    worldY: b.worldY,
    a: b.a,
    b: b.b,
    c: b.c,
    d: b.d,
  }));
  for (const b of bones)
    if (![b.worldX, b.worldY, b.a, b.b, b.c, b.d].every(Number.isFinite))
      throw Error(b.name + ' nonfinite bone at ' + time);
  return { index, time, pieces, attachments, bones };
}
function sample(sk, anim, t, i) {
  sk.setToSetupPose();
  if (anim) anim.apply(sk, 0, t, false, null, 1, S.MixBlend.setup, S.MixDirection.mixIn);
  sk.updateWorldTransform();
  return frame(sk, t, i);
}
export function measureSeams(runtime, name, pairs, times) {
  const sk = new S.Skeleton(runtime.data),
    a = runtime.data.findAnimation(name);
  if (!a) throw Error('Unknown animation ' + name);
  for (const { a, b } of pairs)
    if (!sk.findSlot(a) || !sk.findSlot(b) || a === b)
      throw Error('Unknown or duplicate slot in pair ' + a + ':' + b);
  if (!times.length || times.some((t) => !Number.isFinite(t) || t < 0 || t > a.duration + 1e-6))
    throw Error('Invalid sample times for ' + name);
  const setup = sample(sk, null, 0, -1),
    frames = times.map((t, i) => sample(sk, a, t, i));
  return seamsOf(pairs, setup.attachments, frames, runtime.pages);
}
const trans = ['worldX', 'worldY', 'a', 'b', 'c', 'd'];
function compare(a, b, where, limit) {
  let max = 0;
  function numeric(x, y, entity, epsilon = limit) {
    if (!y || x.length !== y.length) throw Error(where + ' length mismatch: ' + entity);
    for (let j = 0; j < x.length; j++) {
      const d = Math.abs(x[j] - y[j]);
      if (!(d <= epsilon)) throw Error(where + ' ' + entity + '[' + j + '] delta ' + d + ' exceeds ' + epsilon);
      max = Math.max(max, d);
    }
  }
  if (a.bones.length !== b.bones.length || a.attachments.length !== b.attachments.length)
    throw Error(where + ' pose shape changed');
  a.bones.forEach((v, j) => {
    const u = b.bones[j];
    if (u.name !== v.name) throw Error(where + ' bone order ' + v.name);
    numeric(
      trans.map((k) => v[k]),
      trans.map((k) => u[k]),
      v.name,
    );
  });
  a.attachments.forEach((v, j) => {
    const u = b.attachments[j];
    if (!u || u.slot !== v.slot || u.attachment !== v.attachment)
      throw Error(where + ' draw order or attachment: ' + v.slot);
    numeric(v.vertices, u.vertices, v.slot);
    numeric(v.color, u.color, v.slot + ' color', 1e-4);
  });
  return max;
}
function signs(piece) {
  const w = piece.world,
    t = piece.triangles,
    s = [];
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 2,
      b = t[i + 1] * 2,
      c = t[i + 2] * 2;
    s.push(Math.sign((w[b] - w[a]) * (w[c + 1] - w[a + 1]) - (w[b + 1] - w[a + 1]) * (w[c] - w[a])));
  }
  return s;
}
// Check the end without wrapping. For compiled rigc inputs, also visit the original
// with rigc's official 4.3 poser on precisely the same clock.
export function verify(
  runtime,
  { source, originalPage, loop = false, anchors = [], fps = 120, bounds = false } = {},
) {
  const { data } = runtime,
    sk = new S.Skeleton(data);
  const setup = sample(sk, null, 0, -1);
  // Swapping a slot to another mesh can change its topology. Each attachment
  // needs a rest reference computed against its slot's setup bone.
  const byAttachment = new Map();
  for (const { slotIndex, attachment } of data.defaultSkin.getAttachments()) {
    if (!(attachment instanceof S.MeshAttachment)) continue;
    const world = new Array(attachment.worldVerticesLength);
    attachment.computeWorldVertices(sk.slots[slotIndex], 0, world.length, world, 0, 2);
    byAttachment.set(attachment, signs({ world, triangles: attachment.triangles }));
  }
  const anchorMap = anchors.map((name) => {
    const i = setup.bones.findIndex((b) => b.name === name);
    if (i < 0) throw Error('Missing anchor ' + name);
    return [i, setup.bones[i]];
  });
  let delta = 0;
  function oracle(f, p, label) {
    if (!p) return;
    delta = Math.max(delta, compare(f, { bones: p.bones(), attachments: p.attachments() }, label, 0.1));
    const pieces = p.pieces({}).filter((d) => d.tint[3] > 0);
    if (pieces.length !== f.pieces.filter((d) => d.tint[3] > 0).length)
      throw Error(label + ' visible draw count mismatch');
    for (const [i, draw] of f.pieces.filter((d) => d.tint[3] > 0).entries()) {
      const other = pieces[i];
      // Placement changes absolute UVs. Undo the move in pixel space before
      // comparing to the original 4.3 page, keeping the same UV tolerance.
      const r = draw.attachment.region;
      const old = originalPage?.regions.get(r.name);
      if (originalPage && !old) throw Error('Missing source region ' + r.name);
      const sourceUV = (v, j) =>
        !old
          ? v
          : j % 2
            ? (v * r.page.height - r.y + old.y) / originalPage.height
            : (v * r.page.width - r.x + old.x) / originalPage.width;

      if (
        !other ||
        other.slot !== draw.slot ||
        other.uvs.length !== draw.uvs.length ||
        draw.uvs.some((v, j) => Math.abs(sourceUV(v, j) - other.uvs[j]) > 1e-5)
      )
        throw Error(label + ' UV or slot mismatch ' + draw.slot);
    }
  }
  if (source) {
    if (data.animations.length !== source.animations.length) throw Error('Lost animation');
    oracle(setup, source.setup(), 'setup');
  }
  const animations = [];
  for (const a of data.animations) {
    if (!Number.isFinite(a.duration) || a.duration <= 0) throw Error('Invalid duration ' + a.name);
    const n = Math.max(1, Math.ceil(a.duration * fps - 1e-4)),
      times = Array.from({ length: n + 1 }, (_, i) => (i * a.duration) / n);
    const coverage = bounds ? inspectBounds(runtime) : null;
    let first, last;
    function visit(i, p) {
      const f = sample(sk, a, times[i], i),
        label = a.name + ' t=' + times[i].toFixed(5);
      if (i === 0) first = f;
      last = f;
      oracle(f, p, label);
      coverage?.visit(f);
      for (const [j, b] of anchorMap)
        if (trans.some((k) => Math.abs(b[k] - f.bones[j][k]) > 1e-5))
          throw Error(label + ' anchor moved ' + b.name);
      for (const piece of f.pieces) {
        if (piece.kind !== 'mesh' || piece.tint[3] < 0.01) continue;
        const rest = byAttachment.get(piece.attachment),
          s = signs(piece);
        const j = s.findIndex((v, k) => !v || v !== rest?.[k]);
        if (j !== -1) throw Error(label + ' folded/degenerate mesh ' + piece.slot + ' triangle ' + j);
      }
    }
    if (source) {
      const original = source.animations.find((u) => u.name === a.name);
      if (!original || Math.abs(original.duration - a.duration) > 1e-5) throw Error('Duration mismatch ' + a.name);
      source.animation(a.name, undefined, fps, n, visit, undefined, false, times);
    } else for (let i = 0; i <= n; i++) visit(i);
    animations.push({
      name: a.name,
      duration: a.duration,
      samples: n + 1,
      ...(coverage ? { bounds: coverage.results() } : {}),
      loopDelta: loop ? compare(first, last, a.name + ' loop', 0.001) : null,
    });
  }
  return {
    runtime: 'spine-core 4.0.31',
    version: data.version,
    bones: data.bones.length,
    slots: data.slots.length,
    animations,
    referenceMaxDelta: source ? delta : null,
  };
}
