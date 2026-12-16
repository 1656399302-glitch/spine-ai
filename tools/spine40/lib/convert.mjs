import { parseAtlasText } from '../../../src/atlas.ts';
import { cut, pack } from './pack.mjs';
import { createHash } from 'node:crypto';
import { spineGeneration } from '../../../src/generation.ts';
import { spinePoser, loadPosable } from '../../../src/render.ts';
import { readFileSync as read } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
function only(o, allowed, label) {
  for (const k of Object.keys(o))
    if (!allowed.includes(k)) throw Error(label + '.' + k + ' has no supported Spine 4.0 mapping');
}
export function checkShapes(d) {
  if (d.skins.length !== 1 || d.skins[0].name !== 'default') throw Error('Expected a single default skin');
  if (d.skins[0].constraints?.length) throw Error('Unsupported skin constraints');
  for (const [slot, table] of Object.entries(d.skins[0].attachments)) {
    for (const [name, v] of Object.entries(table)) {
      if (v.sequence || !['mesh', 'region'].includes(v.type ?? 'region'))
        throw Error(slot + '/' + name + ': unsupported sequence or ' + v.type);
      if (v.type !== 'mesh') continue;
      const n = v.uvs.length / 2,
        verts = v.vertices;
      if (
        !Number.isInteger(n) ||
        !n ||
        !v.triangles.length ||
        v.triangles.length % 3 ||
        v.triangles.some((i) => !Number.isInteger(i) || i < 0 || i >= n)
      )
        throw Error(slot + ' invalid triangles');
      if (!v.uvs.every(Number.isFinite) || !verts.every(Number.isFinite))
        throw Error(slot + ' nonfinite mesh data');
      if (n * 2 === verts.length) continue;
      let k = 0;
      for (let i = 0; i < n; i++) {
        const count = verts[k++];
        if (!Number.isInteger(count) || count < 1 || count > d.bones.length)
          throw Error(slot + ' invalid influences at ' + i);
        let sum = 0;
        for (let j = 0; j < count; j++, k += 4) {
          if (!Number.isInteger(verts[k]) || !d.bones[verts[k]] || !(verts[k + 3] >= 0))
            throw Error(slot + ' invalid bone or weight at ' + i);
          sum += verts[k + 3];
        }
        if (Math.abs(sum - 1) > 1e-4) throw Error(slot + ' weights at ' + i + ' sum to ' + sum);
      }
      if (k !== verts.length) throw Error(slot + ' extra weights');
    }
  }
  for (const s of d.slots)
    if (s.dark || (s.blend && s.blend !== 'normal'))
      throw Error(s.name + ': preview requires normal single-color slots');
}
export function lower(d) {
  if (spineGeneration(d.skeleton.spine) !== '4.3') throw Error('Expected rigc 4.3 build');
  only(d, ['skeleton', 'bones', 'slots', 'skins', 'animations', 'constraints'], 'skeleton');
  checkShapes(d);
  for (const b of d.bones) {
    if (b.inherit !== undefined) {
      b.transform = b.inherit;
      delete b.inherit;
    }
  }
  if (d.constraints?.length)
    d.ik = d.constraints.map(({ type, ...v }, order) => {
      if (type !== 'ik') throw Error(v.name + ': unsupported constraint ' + type);
      only(
        v,
        ['name', 'target', 'bones', 'mix', 'softness', 'bendPositive', 'compress', 'stretch', 'uniform', 'skin'],
        'ik.' + v.name,
      );
      return { ...v, order };
    });
  delete d.constraints;
  for (const [key, a] of Object.entries(d.animations)) {
    only(a, ['bones', 'slots', 'ik', 'attachments', 'drawOrder'], 'animation ' + key);
    for (const [bone, t] of Object.entries(a.bones ?? {}))
      only(
        t,
        [
          'rotate',
          'translate',
          'translatex',
          'translatey',
          'scale',
          'scalex',
          'scaley',
          'shear',
          'shearx',
          'sheary',
        ],
        bone,
      );
    for (const [slot, t] of Object.entries(a.slots ?? {})) only(t, ['alpha', 'rgb', 'rgba', 'attachment'], slot);
    if (a.attachments) {
      for (const [skin, group] of Object.entries(a.attachments))
        for (const [slot, table] of Object.entries(group))
          for (const [name, v] of Object.entries(table)) {
            only(v, ['deform'], slot + '/' + name);
            if (!Array.isArray(v.deform)) throw Error('Missing deform ' + slot + '/' + name);
            (((a.deform ??= {})[skin] ??= {})[slot] ??= {})[name] = v.deform;
          }
      delete a.attachments;
    }
  }
  d.skeleton.spine = '4.0.64';
  d.skeleton.images = './';
  delete d.skeleton.hash;
  d.skeleton.hash = createHash('sha256').update(JSON.stringify(d)).digest('base64').slice(0, 12);
  return d;
}
export function compiled(dir, name) {
  const jsonPath = join(dir, 'skeleton.json'),
    atlasPath = join(dir, 'skeleton.atlas');
  const text = read(atlasPath, 'utf8').replaceAll('\r', '');
  if (!text.startsWith('skeleton.png\n') || !/^pma: false$/m.test(text) || /\n\s*\n\S/.test(text))
    throw Error('Require a single straight-alpha packed skeleton.png');
  const json = JSON.stringify(lower(JSON.parse(read(jsonPath))));
  const source = spinePoser(loadPosable(jsonPath, atlasPath, dir).data);
  const original = parseAtlasText(text).pages[0];
  const png = PNG.sync.read(read(join(dir, 'skeleton.png')));
  if (original.width !== png.width || original.height !== png.height)
    throw Error('Source PNG dimensions disagree with atlas');
  const tiles = original.regions.map((r) => {
    if (r.degrees || r.offsetX || r.offsetY || r.originalWidth !== r.width || r.originalHeight !== r.height)
      throw Error('Expected untrimmed, unrotated rigc region ' + r.name);
    return cut(r.name, png, r.x, r.y, r.width, r.height);
  });
  const originalPage = {
    width: png.width,
    height: png.height,
    regions: new Map(original.regions.map((r) => [r.name, r])),
  };
  return { json, name, source, originalPage, page: pack(tiles) };
}
