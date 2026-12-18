import { expect, test } from 'bun:test';
import { Skeleton } from 'spine40-runtime';
import { createRig } from '../lib/rig.mjs';
import { pack } from '../lib/pack.mjs';
import { load40, verify } from '../lib/runtime.mjs';

function scene(origin) {
  // Odd dimensions catch half-pixel truncation. Include a direct root attachment and a weighted surface.
  const width = 31,
    height = 21;
  const tile = () => ({ x: 0, y: 0, w: width, h: height, pixels: Buffer.alloc(width * height * 4, 255) });
  const images = { plate: tile(), surface: tile() };
  const rig = createRig({ duration: 1, width, height, origin, images });
  rig.bone('mount', 'root', [10, 9]);
  rig.bone('tip', 'mount', [18, 12], (t) => [2 * rig.sin(t)]);
  rig.part('plate', 'root', 'plate');
  rig.part('surface', 'mount', 'surface', () => ({ root: 0.25, tip: 0.75 }), 10);
  const doc = {
    skeleton: { hash: 'test', spine: '4.0.64', ...rig.bounds },
    bones: rig.bones,
    slots: Object.values(rig.parts),
    skins: [{ name: 'default', attachments: rig.attachments }],
    animations: { Idle: rig.anim },
  };
  const page = pack(Object.values(images));
  const atlas = 'test.png\nsize: ' + page.width + ',' + page.height + '\n' + page.regions;
  const runtime = load40(doc, atlas, page);
  verify(runtime, { loop: true });
  const sk = new Skeleton(runtime.data);
  sk.updateWorldTransform();
  return sk;
}

test('centre the canvas, root children, root regions and weighted meshes together', () => {
  const sk = scene('center');
  expect([sk.data.x, sk.data.y]).toEqual([-15.5, -10.5]);
  const root = sk.findBone('root'),
    mount = sk.findBone('mount');
  expect([root.worldX, root.worldY]).toEqual([0, 0]);
  expect(mount.worldX).toBeCloseTo(-5.5, 5);
  expect(mount.worldY).toBeCloseTo(1.5, 5);
  const plate = sk.findSlot('plate').getAttachment();
  expect([plate.x, plate.y]).toEqual([0, 0]);
  const slot = sk.findSlot('surface'),
    mesh = slot.getAttachment();
  const xy = new Float32Array(mesh.worldVerticesLength);
  mesh.computeWorldVertices(slot, 0, xy.length, xy, 0, 2);
  for (let i = 0; i < xy.length; i += 2) {
    expect(xy[i]).toBeCloseTo(sk.data.x + mesh.regionUVs[i] * sk.data.width, 4);
    expect(xy[i + 1]).toBeCloseTo(sk.data.y + (1 - mesh.regionUVs[i + 1]) * sk.data.height, 4);
  }
});

test('existing bottom-based recipes retain their origin and invalid origin names fail', () => {
  for (const origin of [undefined, 'bottom']) {
    const sk = scene(origin);
    expect(sk.data.y).toBe(0);
    expect(sk.findBone('mount').worldY).toBeCloseTo(12, 5);
  }
  expect(() => scene('centre')).toThrow('expected "center" or "bottom", got centre');
});
