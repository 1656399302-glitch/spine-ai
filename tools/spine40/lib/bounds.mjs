import { rasterisePiece } from '../../../src/render_shared.ts';

// Bone transforms can push empty corners past the canvas. Sample in the
// declared canvas pixel grid so only actual coverage counts as clipping.
export function inspectBounds({ data, pages }) {
  const { x, y, width, height } = data;
  if (!(width > 0 && height > 0)) throw Error('Bounds inspection needs a declared canvas');
  const rows = new Map();
  function visit({ time, pieces }) {
    for (const piece of pieces) {
      if (!piece.tint[3]) continue;
      let left = Infinity,
        top = Infinity,
        right = -Infinity,
        bottom = -Infinity;
      const { world } = piece;
      for (let i = 0; i < world.length; i += 2) {
        const u = world[i] - x,
          v = y + height - world[i + 1];
        left = Math.min(left, u);
        right = Math.max(right, u);
        top = Math.min(top, v);
        bottom = Math.max(bottom, v);
      }
      const over = Math.max(-left, -top, right - width, bottom - height);
      if (over <= 0) continue;
      const row = rows.get(piece.slot) ?? {
        slot: piece.slot,
        geometryFrames: 0,
        visibleFrames: 0,
        maxOverhang: 0,
        maxAlpha: 0,
      };
      rows.set(piece.slot, row);
      row.geometryFrames++;
      row.maxOverhang = Math.max(row.maxOverhang, over);
      left = Math.floor(left);
      top = Math.floor(top);
      const clip = { width: Math.ceil(right) - left, height: Math.ceil(bottom) - top };
      if (clip.width * clip.height > 16777216) throw Error('Oversized bounds inspection for ' + piece.slot);
      let alpha = 0;
      rasterisePiece(
        pages.get(piece.page),
        piece,
        (u, v) => [u - x - left, y + height - v - top],
        clip,
        (i, j, _r, _g, _b, a) => {
          const u = i + left + 0.5,
            v = j + top + 0.5;
          if (u < 0 || u >= width || v < 0 || v >= height) alpha = Math.max(alpha, a);
        },
      );
      if (alpha > 0) {
        row.visibleFrames++;
        row.firstVisibleTime ??= time;
        row.maxAlpha = Math.max(row.maxAlpha, alpha);
      }
    }
  }
  return { visit, results: () => [...rows.values()] };
}
