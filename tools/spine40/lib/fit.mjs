import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

// Estimate the centre, uniform scale and clockwise angle of a cut in a reference.
// The robust RGB score discounts occlusion. The fixed random stream keeps runs repeatable.
export function fit(source, reference, box, seed) {
  const [im, ref] = [source, reference].map((path) => PNG.sync.read(readFileSync(path)));
  const [x, y, w, h] = box;
  if (
    box.length !== 4 ||
    !box.every(Number.isInteger) ||
    x < 0 ||
    y < 0 ||
    w <= 0 ||
    h <= 0 ||
    x + w > im.width ||
    y + h > im.height
  )
    throw Error('Invalid source box');
  if (seed.length !== 4 || !seed.every(Number.isFinite) || seed[2] <= 0)
    throw Error('Need centre X,Y, positive scale and angle');
  const points = [],
    step = Math.max(1, Math.ceil(Math.sqrt((w * h) / 6000)));
  for (let j = y; j < y + h; j += step)
    for (let i = x; i < x + w; i += step) {
      const k = (i + j * im.width) * 4;
      if (im.data[k + 3] > 200) points.push([i + 0.5 - x - w / 2, j + 0.5 - y - h / 2, k]);
    }
  if (!points.length) throw Error('No opaque samples in box');
  function score([cx, cy, s, r]) {
    if (s <= 0) return 0;
    const cos = Math.cos((r * Math.PI) / 180) * s,
      sin = Math.sin((r * Math.PI) / 180) * s,
      d = ref.data,
      stride = 4 * ref.width;
    let total = 0;
    for (const [dx, dy, p] of points) {
      const u = dx * cos - dy * sin + cx - 0.5,
        v = dy * cos + dx * sin + cy - 0.5;
      if (u < 0 || v < 0 || u >= ref.width - 1 || v >= ref.height - 1) continue;
      const i = Math.floor(u),
        j = Math.floor(v),
        f = u - i,
        g = v - j,
        k = i * 4 + j * stride;
      if (!d[k + 3]) continue;
      let e = 0;
      for (let c = 0; c < 3; c++) {
        const q = k + c;
        const a =
          (1 - g) * ((1 - f) * d[q] + f * d[q + 4]) + g * ((1 - f) * d[q + stride] + f * d[q + stride + 4]);
        e += (a - im.data[p + c]) ** 2;
      }
      total += 1 / (1 + e / 1300);
    }
    return total / points.length;
  }
  let state = 42;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  let best = seed,
    mx = score(seed);
  // Test pixel-aligned translations before refining subpixel rotation and scale.
  for (let dx = -5; dx <= 5; dx++)
    for (let dy = -5; dy <= 5; dy++) {
      const next = [seed[0] + dx, seed[1] + dy, seed[2], seed[3]];
      const value = score(next);
      if (value > mx) {
        best = next;
        mx = value;
      }
    }
  const range = [5, 5, seed[2] * 0.05, 6];
  for (let j = 0; j < 8; j++) {
    const base = best;
    for (let i = 0; i < 210; i++) {
      const next = base.map((v, k) => v + (2 * random() - 1) * range[k] * 0.55 ** j);
      const value = score(next);
      if (value > mx) {
        best = next;
        mx = value;
      }
    }
  }
  if (!mx) throw Error('No reference overlap near seed');
  return { center: best.slice(0, 2), scale: best[2], degrees: best[3], score: mx, samples: points.length };
}
