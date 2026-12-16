import { DEFAULT_PAGE_SIZE, DEFAULT_PADDING, placeAtWidth } from '../../../src/atlas.ts';

const pad = DEFAULT_PADDING;
const align = (v) => Math.ceil(v / 4) * 4;
const compareName = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

// Try both scan directions without rotating any art. A page's allocated area,
// including block alignment, decides the winner. Ties favour a shorter long edge.
export function layout(tiles) {
  if (!tiles.length) throw Error('Empty atlas');
  const names = new Set();
  let area = 0;
  for (const { path, w, h } of tiles) {
    if (!path || names.has(path) || /[\r\n]/.test(path)) throw Error('Invalid or duplicate atlas region ' + path);
    names.add(path);
    if (![w, h].every((n) => Number.isInteger(n) && n > 0 && n + 2 * pad <= DEFAULT_PAGE_SIZE))
      throw Error('Invalid or oversized atlas region ' + path);
    area += (w + 2 * pad) * (h + 2 * pad);
  }
  let best;
  const scores = [(t) => Math.max(t.w, t.h), (t) => t.w * t.h, (t) => t.w + t.h, (t) => t.w, (t) => t.h];
  const orders = new Set();
  for (const score of scores) {
    const sorted = tiles.slice().sort((a, b) => score(b) - score(a) || b.w * b.h - a.w * a.h || compareName(a, b));
    const key = JSON.stringify(sorted.map((t) => t.path));
    if (orders.has(key)) continue;
    orders.add(key);
    for (const swap of [false, true]) {
      const cells = sorted.map(({ w, h }) => ({ w: (swap ? h : w) + 2 * pad, h: (swap ? w : h) + 2 * pad }));
      const minHeight = align(Math.max(...cells.map((c) => c.h)));
      const first = align(Math.max(area / DEFAULT_PAGE_SIZE, ...cells.map((c) => c.w)));
      for (let width = first; width <= DEFAULT_PAGE_SIZE; width += 4) {
        if (best && width * minHeight > best.area) break;
        const page = placeAtWidth(cells, width, DEFAULT_PAGE_SIZE);
        if (!page) continue;
        const height = align(page.height),
          size = width * height,
          long = Math.max(width, height);
        if (best && (size > best.area || (size === best.area && long >= best.long))) continue;
        best = {
          width: swap ? height : width,
          height: swap ? width : height,
          area: size,
          long,
          rects: page.rects.map(({ x, y }, i) => ({
            ...sorted[i],
            x: (swap ? y : x) + pad,
            y: (swap ? x : y) + pad,
          })),
        };
      }
    }
  }
  if (!best) throw Error('Cannot fit one ' + DEFAULT_PAGE_SIZE + 'px atlas without scaling or dropping padding');
  return best;
}

// Transparent RGB expansion is confined to one tile. A short distance between
// neighbours must never let a different part's colour reach the cut edge.
function bleed(pixels, w, h, passes) {
  const data = Buffer.from(pixels);
  let good = new Uint8Array(w * h);
  for (let i = 0; i < good.length; i++) good[i] = data[4 * i + 3] > 0;
  for (let pass = 0; pass < passes; pass++) {
    const next = good.slice();
    for (let p = 0; p < good.length; p++) {
      if (good[p]) continue;
      const q =
        p % w && good[p - 1]
          ? p - 1
          : (p + 1) % w && good[p + 1]
            ? p + 1
            : good[p - w]
              ? p - w
              : good[p + w]
                ? p + w
                : -1;
      if (q < 0) continue;
      for (let k = 0; k < 3; k++) data[4 * p + k] = data[4 * q + k];
      next[p] = 1;
    }
    good = next;
  }
  return data;
}

export function cut(path, im, x, y, w, h) {
  if (x < 0 || y < 0 || x + w > im.width || y + h > im.height) throw Error('Cut outside source ' + path);
  const pixels = Buffer.alloc(w * h * 4);
  for (let row = 0; row < h; row++) {
    const start = ((row + y) * im.width + x) * 4;
    pixels.set(im.data.subarray(start, start + w * 4), row * w * 4);
  }
  return { path, w, h, pixels };
}

export function pack(tiles, passes = 4) {
  const { width, height, rects } = layout(tiles);
  const data = Buffer.alloc(width * height * 4);
  let regions = '';
  for (const { path, x, y, w, h, pixels } of rects) {
    if (pixels.length !== w * h * 4) throw Error('Invalid RGBA length ' + path);
    const art = bleed(pixels, w, h, passes);
    regions += path + '\n  bounds: ' + [x, y, w, h] + '\n';
    for (let j = -pad; j < h + pad; j++)
      for (let i = -pad; i < w + pad; i++) {
        const src = (Math.min(w - 1, Math.max(i, 0)) + Math.min(h - 1, Math.max(j, 0)) * w) * 4;
        const dest = (x + i + (y + j) * width) * 4;
        for (let k = 0; k < 4; k++) data[dest + k] = art[src + k];
      }
  }
  return { width, height, data, regions, rects };
}

export function atlasStats(runtime) {
  const { atlas, pages } = runtime;
  const { width, height, name } = atlas.pages[0];
  const data = pages.get(name).data;
  const area = width * height;
  let used = 0,
    visible = 0;
  for (const r of atlas.regions) {
    const w = r.degrees === 90 ? r.height : r.width,
      h = r.degrees === 90 ? r.width : r.height;
    used += w * h;
    for (let j = r.y; j < r.y + h; j++)
      for (let i = r.x; i < r.x + w; i++) if (data[4 * (j * width + i) + 3]) visible++;
  }
  return {
    width,
    height,
    regions: atlas.regions.length,
    rgbaBytes: area * 4,
    regionFill: used / area,
    visibleFill: visible / area,
  };
}

// Read back the emitted atlas and decoded PNG. Compare actual pixels to the
// source independently of placement, allowing RGB expansion only at zero alpha.
export function auditPage(runtime, page, pma) {
  const stats = atlasStats(runtime);
  const { width, height } = stats;
  const data = runtime.pages.get(runtime.atlas.pages[0].name).data;
  const source = new Map(page.rects.map((r) => [r.path, r]));
  if (width !== page.width || height !== page.height || stats.regions !== source.size)
    throw Error('Packed page mismatch');
  const occupied = new Uint8Array(width * height);
  let reserved = 0;
  for (const r of runtime.atlas.regions) {
    const tile = source.get(r.name);
    if (!tile || r.degrees || tile.x !== r.x || tile.y !== r.y || tile.w !== r.width || tile.h !== r.height)
      throw Error('Region mismatch ' + r.name);
    source.delete(r.name);
    const { x, y, w, h, pixels } = tile;
    if (x < pad || y < pad || x + w + pad > width || y + h + pad > height)
      throw Error('Insufficient atlas margin ' + r.name);
    reserved += (w + 2 * pad) * (h + 2 * pad);
    for (let j = -pad; j < h + pad; j++)
      for (let i = -pad; i < w + pad; i++) {
        const p = x + i + (y + j) * width;
        if (occupied[p]) throw Error('Overlapping atlas gutters ' + r.name);
        occupied[p] = 1;
        const q = 4 * (Math.max(0, Math.min(w - 1, i)) + Math.max(0, Math.min(h - 1, j)) * w);
        const a = pixels[q + 3];
        if (data[4 * p + 3] !== a) throw Error('Alpha changed ' + r.name);
        if (a || pma)
          for (let k = 0; k < 3; k++) {
            const value = pma ? Math.round((pixels[q + k] * a) / 255) : pixels[q + k];
            if (data[4 * p + k] !== value) throw Error('Colour changed ' + r.name);
          }
      }
  }
  return {
    ...stats,
    padding: pad,
    reservedFill: reserved / (width * height),
    warnings: stats.regionFill < 0.85 ? ['Rectangle fill below 85%. Review cuts and aspect ratios.'] : [],
  };
}
