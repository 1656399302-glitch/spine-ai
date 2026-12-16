import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';

// 8-bit RGB PSD. Keep signed canvas offsets, empty folders and hidden layers in
// source order so recipe ids stay stable. Masks and effects remain metadata.
export function extractPSD(file, out) {
  const b = readFileSync(file);
  if (
    b.length < 26 ||
    b.toString('ascii', 0, 4) !== '8BPS' ||
    b.readUInt16BE(4) !== 1 ||
    b.readUInt16BE(22) !== 8 ||
    b.readUInt16BE(24) !== 3
  )
    throw Error('Expected an 8-bit RGB PSD v1');
  let p = 26;
  const take = (n) => {
    if (n < 0) throw Error('Invalid PSD block at ' + p);
    const i = p;
    p += n;
    if (p > b.length) throw Error('Truncated PSD at ' + i);
    return i;
  };
  const word = () => b.readUInt16BE(take(2)),
    long = () => b.readUInt32BE(take(4));
  take(long());
  take(long());
  if (!long() || !long()) throw Error('PSD has no layer records');
  const n = Math.abs(b.readInt16BE(take(2))),
    layers = [];
  for (let id = 0; id < n; id++) {
    const y = long() | 0,
      x = long() | 0,
      h = (long() | 0) - y,
      w = (long() | 0) - x;
    if (w < 0 || h < 0 || w > 30000 || h > 30000 || w * h > 67108864)
      throw Error('Layer ' + id + ' invalid or too large ' + w + 'x' + h);
    const channels = Array.from({ length: word() }, () => [word(), long()]);
    const start = take(8),
      blend = b.toString('ascii', start, start + 8);
    const opacity = b[take(1)],
      clip = b[take(1)],
      hidden = !!(b[take(2)] & 2);
    const end = long() + p,
      mask = long();
    take(mask);
    take(long());
    let name = b.toString('latin1', p + 1, p + 1 + b[p]);
    take(Math.ceil((b[p] + 1) / 4) * 4);
    while (p + 12 <= end) {
      const key = b.toString('ascii', p + 4, p + 8);
      take(8);
      const len = long(),
        stop = p + len;
      if (key === 'luni') {
        const chars = long();
        if (chars * 2 > stop - p) throw Error('Bad PSD layer name ' + id);
        name = Buffer.from(b.subarray(p, p + chars * 2))
          .swap16()
          .toString('utf16le');
      }
      take(stop - p);
    }
    if (p > end) throw Error('Bad PSD layer metadata at ' + id);
    take(end - p);
    layers.push({ id, name, x, y, w, h, hidden, channels, mask, opacity, blend, clip });
  }
  mkdirSync(join(out, 'img'), { recursive: true });
  for (const { id, w, h, channels } of layers) {
    const data = Buffer.alloc(w * h * 4, 255);
    for (const [channel, len] of channels) {
      const end = p + len,
        ch = channel === 65535 ? 3 : channel;
      if (!w || !h || (ch > 2 && channel !== 65535)) {
        take(len);
        continue;
      }
      const compression = word();
      if (compression > 1) throw Error('Layer ' + id + ' uses unsupported PSD compression ' + compression);
      const rows = compression ? Array.from({ length: h }, word) : null;
      for (let y = 0; y < h; y++) {
        let x = 0;
        const rowEnd = p + (rows ? rows[y] : w);
        if (rowEnd > end) throw Error('Bad channel size at layer ' + id);
        while (p < rowEnd) {
          const flag = rows ? b.readInt8(take(1)) : w - 1;
          if (flag === -128) continue;
          const count = 1 + Math.abs(flag),
            i = take(flag < 0 ? 1 : count);
          if (p > rowEnd || x + count > w) throw Error('Invalid PackBits run at layer ' + id + ' row ' + y);
          for (let j = 0; j < count; j++) data[4 * (w * y + x++) + ch] = b[i + (flag < 0 ? 0 : j)];
        }
        if (x !== w) throw Error('Missing pixels layer ' + id + ' row ' + y);
      }
      if (p !== end) throw Error('Trailing channel data at layer ' + id);
    }
    if (w * h) writeFileSync(join(out, 'img', id + '.png'), PNG.sync.write({ width: w, height: h, data }));
  }
  writeFileSync(join(out, 'layers.json'), JSON.stringify(layers));
  return layers;
}
