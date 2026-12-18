// Run with the core checkout's Bun. Coordinates are relative to the untrimmed source art.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { read40 } from '../../../../tools/spine40/lib/deliver.mjs';
const local = createRequire(new URL('../../../../tools/spine40/package.json', import.meta.url));
const S = await import(local.resolve('spine40-runtime'));

function pin(sk, point) {
  if (
    !Array.isArray(point) ||
    point.length !== 3 ||
    typeof point[0] !== 'string' ||
    !point.slice(1).every(Number.isFinite)
  )
    throw Error('Expected [slot,x,y], got ' + JSON.stringify(point));
  const [name, x, y] = point,
    slot = sk.findSlot(name);
  if (!slot) throw Error('Unknown slot ' + name);
  let bound;
  return (time) => {
    const a = slot.getAttachment(),
      label = name + ' at ' + time + 's';
    if (!a || slot.color.a * a.color.a <= 0)
      throw Error(label + ' is hidden. Choose a continuously visible attachment.');
    if (bound && bound !== a) throw Error(label + ' switched attachments. A fixed pin requires one attachment.');
    bound = a;
    const r = a.region;
    if (!r || r.originalWidth !== r.width || r.originalHeight !== r.height || r.offsetX || r.offsetY)
      throw Error(label + ' requires an untrimmed region.');
    const u = x / r.originalWidth,
      v = y / r.originalHeight;
    if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1))
      throw Error(label + ' pin ' + x + ',' + y + ' outside ' + r.originalWidth + 'x' + r.originalHeight);
    if (a instanceof S.RegionAttachment) {
      // Runtime corner order is bottom-left, top-left, top-right, bottom-right.
      const p = new Float32Array(8);
      a.computeWorldVertices(slot.bone, p, 0, 2);
      return [0, 1].map((i) => p[i + 2] + u * (p[i + 4] - p[i + 2]) + v * (p[i] - p[i + 2]));
    }
    if (!(a instanceof S.MeshAttachment)) throw Error(label + ' requires a region or mesh.');
    const xy = new Float32Array(a.worldVerticesLength),
      uv = a.regionUVs,
      tri = a.triangles;
    a.computeWorldVertices(slot, 0, xy.length, xy, 0, 2);
    for (let k = 0; k < tri.length; k += 3) {
      const i = 2 * tri[k],
        j = 2 * tri[k + 1],
        l = 2 * tri[k + 2];
      const dx = u - uv[i],
        dy = v - uv[i + 1],
        ax = uv[j] - uv[i],
        ay = uv[j + 1] - uv[i + 1],
        bx = uv[l] - uv[i],
        by = uv[l + 1] - uv[i + 1];
      const det = ax * by - ay * bx;
      if (Math.abs(det) < 1e-12) continue;
      const p = (dx * by - dy * bx) / det,
        q = (dy * ax - dx * ay) / det;
      if (p < -1e-6 || q < -1e-6 || p + q > 1.000001) continue;
      return [0, 1].map((n) => xy[i + n] * (1 - p - q) + xy[j + n] * p + xy[l + n] * q);
    }
    throw Error(label + ' pin ' + x + ',' + y + ' outside mesh triangles.');
  };
}
function main() {
  const [file, clip, config, ...extra] = process.argv.slice(2);
  if (!config || extra.length) throw Error('Usage: bun check-pins.mjs FILE.json ANIMATION MARKERS.json');
  const sk = new S.Skeleton(read40(file).data),
    motion = sk.data.findAnimation(clip);
  if (!motion || !(motion.duration > 0 && Number.isFinite(motion.duration)))
    throw Error('Expected an animation with positive duration, got ' + clip);
  const { markers } = JSON.parse(readFileSync(config, 'utf8'));
  if (!Array.isArray(markers) || !markers.length) throw Error('Expected a nonempty markers array.');
  const probes = markers.map((marker, i) => {
    if (!Array.isArray(marker) || marker.length !== 3 || !Number.isFinite(marker[2]) || marker[2] < 0)
      throw Error('markers[' + i + '] needs two points and a nonnegative tolerance in skeleton units.');
    const [a, b, limit] = marker;
    const left = pin(sk, a),
      right = pin(sk, b);
    if (a[0] === b[0]) throw Error('markers[' + i + '] requires distinct slots.');
    return { a, b, limit, left, right, peak: -1, time: 0 };
  });
  const steps = Math.max(1, Math.ceil(motion.duration * 120 - 1e-4));
  for (let i = 0; i <= steps; i++) {
    const t = (i * motion.duration) / steps;
    sk.setToSetupPose();
    motion.apply(sk, 0, t, false, null, 1, S.MixBlend.setup, S.MixDirection.mixIn);
    sk.updateWorldTransform();
    for (const p of probes) {
      const [x, y] = p.left(t),
        [u, v] = p.right(t),
        d = Math.hypot(x - u, y - v);
      if (!Number.isFinite(d)) throw Error('Nonfinite distance at ' + t + 's for ' + p.a[0] + ' and ' + p.b[0]);
      if (d > p.peak) {
        p.peak = d;
        p.time = t;
      }
    }
  }
  const results = probes.map(({ a, b, limit, peak, time }) => ({ a, b, limit, peak, time, ok: peak <= limit }));
  const ok = results.every((p) => p.ok);
  console.log(JSON.stringify({ clip, samples: steps + 1, ok, results }, null, 2));
  if (!ok) process.exitCode = 1;
}
try {
  main();
} catch (error) {
  console.error('check-pins: ' + error.message);
  process.exitCode = 2;
}
