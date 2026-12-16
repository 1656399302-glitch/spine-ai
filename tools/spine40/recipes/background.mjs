import { PNG } from 'pngjs';
import fs from 'node:fs';
import { join } from 'node:path';
export function background(dir) {
  let width = 1080,
    height = 1432,
    data = Buffer.alloc(width * height * 4);
  let L = JSON.parse(fs.readFileSync(join(dir, 'layers.json')));
  for (let id of [0, 1, 2, 3]) {
    let { x, y, w, h } = L[id],
      p = PNG.sync.read(fs.readFileSync(join(dir, 'img', id + '.png'))).data;
    for (let r = 0; r < height; r++)
      for (let c = 0; c < width; c++) {
        let u = c - x,
          v = r - y;
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        let i = (u + v * w) * 4,
          k = (c + r * width) * 4,
          a = p[i + 3] / 255;
        if (!a) continue;
        let m = (data[k + 3] / 255) * (1 - a);
        for (let j = 0; j < 3; j++) data[k + j] = Math.round((data[k + j] * m + p[i + j] * a) / (m + a));
        data[k + 3] = Math.round(255 * (a + m));
      }
  }
  return PNG.sync.write({ width, height, data });
}
