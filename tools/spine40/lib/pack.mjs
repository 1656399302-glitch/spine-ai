import { MaxRectsPacker } from 'maxrects-packer';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function pack(layers, L, A) {
  let packer = new MaxRectsPacker(A, A, 0, { smart: false, pot: true, allowRotation: false });
  let tiles = layers.map((id) => ({ width: L[id].w + 8, height: L[id].h + 8, id }));
  packer.addArray(tiles);
  if (packer.bins.length !== 1) throw Error('atlas pages ' + packer.bins.length);
  let straight = Buffer.alloc(A * A * 4),
    regions = '';
  for (let { id, x, y } of packer.bins[0].rects) {
    let { path, w, h, pixels } = L[id];
    x += 4;
    y += 4;
    regions += path + '\n  bounds: ' + [x, y, w, h] + '\n';
    for (let j = -3; j < h + 3; j++)
      for (let i = -3; i < w + 3; i++) {
        let src = (clamp(i, 0, w - 1) + clamp(j, 0, h - 1) * w) * 4,
          k = (x + i + (y + j) * A) * 4;
        for (let a = 0; a < 3; a++) {
          straight[k + a] = pixels[src + a];
        }
        straight[k + 3] = pixels[src + 3];
      }
  }

  return { data: straight, width: A, height: A, regions };
}
