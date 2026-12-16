import { test, expect } from 'bun:test';
import { pack, layout, auditPage } from '../lib/pack.mjs';
import { parseAtlasText } from '../../../src/atlas.ts';

function tile(path, w, h, rgba) {
  const pixels = Buffer.alloc(w * h * 4);
  pixels.fill(Buffer.from(rgba));
  return { path, w, h, pixels };
}
function read(page) {
  const atlas = parseAtlasText('test.png\nsize: ' + page.width + ',' + page.height + '\n' + page.regions);
  return { atlas, pages: new Map([['test.png', { data: page.data }]]) };
}
test('matched cells fill a block-aligned NPOT page, independent of input order', () => {
  const tiles = [tile('one', 44, 28, [255, 0, 0, 128]), tile('two', 44, 28, [0, 255, 0, 255])];
  const page = pack(tiles);
  expect(page.width * page.height).toBe(48 * 32 * 2);
  expect((page.width % 4) + (page.height % 4)).toBe(0);
  const other = pack(tiles.reverse());
  expect(page.regions).toBe(other.regions);
  expect(page.data.equals(other.data)).toBe(true);
  const stats = auditPage(read(page), page, false);
  expect(stats.padding).toBe(2);
  expect(stats.reservedFill).toBe(1);
  expect(stats.regionFill).toBe((44 * 28) / (48 * 32));
  expect(stats.visibleFill).toBe(stats.regionFill);
  const { x, y } = page.rects[0];
  const q = 4 * ((y - 2) * page.width + x - 2);
  page.data[q] ^= 255;
  expect(() => auditPage(read(page), page, false)).toThrow(/Colour changed/);
});
test('transparent edge bleed cannot pick up a neighbour or wrap across rows', () => {
  const a = tile('clear', 6, 6, [0, 0, 0, 0]);
  a.pixels.set([12, 34, 56, 255], 4 * 5);
  const page = pack([a, tile('green', 6, 6, [0, 255, 0, 255])], 1);
  const { x, y } = page.rects.find((r) => r.path === 'clear');
  const at = (i, j) => page.data.readUInt32BE(4 * ((y + j) * page.width + x + i));
  expect(at(0, 1)).toBe(0);
  expect(at(4, 0)).toBe(0x0c223800);
  expect(at(6, 0)).toBe(0x0c2238ff);
  const stats = auditPage(read(page), page, false);
  expect(stats.visibleFill).toBe(37 / (page.width * page.height));
  expect(stats.warnings.length).toBe(1);
});
test('oversized, duplicate and impossible sets fail without shrinking the art', () => {
  const a = { path: 'a', w: 2044, h: 2044 };
  expect(() => layout([a, a])).toThrow(/duplicate/);
  expect(() => layout([{ ...a, w: 2045 }])).toThrow(/oversized/);
  expect(() => layout([a, { ...a, path: 'b' }])).toThrow(/Cannot fit/);
});
