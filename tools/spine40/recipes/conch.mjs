import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { PNG } from 'pngjs';
export function conch(first, second) {
  const pics = [first, second].map((p) => PNG.sync.read(fs.readFileSync(p)));
  if (pics[0].width !== 1003 || pics[0].height !== 994 || pics[1].width !== 1003 || pics[1].height !== 509)
    throw Error('Conch expects the 1003x994 and 1003x509 sheets in that order');
  const page = new PNG({ width: 2048, height: 1024 });
  page.data.fill(0);
  let atlas = '';
  const tiles = {};
  function tile(name, i, x, y, x2, y2, X, Y) {
    let art = pics[i],
      w = x2 - x,
      h = y2 - y;
    for (let j = -2; j < h + 2; j++)
      for (let k = -2; k < w + 2; k++) {
        let s = (x + Math.max(0, Math.min(w - 1, k)) + (y + Math.max(0, Math.min(h - 1, j))) * art.width) * 4,
          t = (X + k + (Y + j) * 2048) * 4;
        for (let c = 0; c < 3; c++) page.data[t + c] = art.data[s + c];
        page.data[t + 3] = art.data[s + 3];
      }
    atlas += name + '\n  bounds: ' + [X, Y, w, h] + '\n';
    tiles[name] = { x, y, w, h };
  }
  tile('Fan', 0, 673, 348, 870, 984, 4, 4);
  tile('Home', 0, 0, 410, 670, 994, 209, 4);
  tile('Smile', 0, 0, 0, 321, 340, 4, 650);
  tile('Spark', 0, 322, 68, 665, 410, 334, 650);
  tile('Conch', 0, 667, 0, 1003, 346, 687, 650);
  tile('Arm', 1, 327, 194, 609, 509, 889, 4);
  tile('ReefA', 1, 0, 20, 239, 170, 889, 330);
  tile('ReefB', 1, 784, 0, 1001, 148, 889, 490);
  tile('EyeA', 1, 611, 303, 756, 508, 1181, 4);
  tile('EyeB', 1, 785, 148, 1002, 307, 1181, 219);
  tile('IrisA', 1, 240, 27, 324, 99, 1181, 390);
  tile('IrisB', 1, 240, 99, 324, 170, 1181, 473);
  tile('Pearl', 1, 610, 258, 652, 302, 1181, 554);

  const P = 3,
    origin = [230.5, 200],
    bones = [],
    slots = [],
    attachments = {},
    anim = { bones: {}, slots: {} },
    piv = {};
  const round = (x) => Math.round(x * 1e5) / 1e5,
    deg = Math.PI / 180;
  function bone(name, parent, x, y, len = 0) {
    const [u, v] = piv[parent] || origin;
    piv[name] = [x, y];
    bones.push({ name, parent, x: (x - u) * P, y: (v - y) * P, ...(len ? { length: len * P } : {}) });
  }
  bone('root', undefined, ...origin);
  function attach(name, bone, path, data, opacity = 1) {
    slots.push({
      name,
      bone,
      attachment: path,
      ...(opacity < 1
        ? {
            color:
              'ffffff' +
              Math.round(255 * opacity)
                .toString(16)
                .padStart(2, '0'),
          }
        : {}),
    });
    attachments[name] = { [path]: { ...data } };
  }
  function region(name, bone, path, x, y, s, rot = 0, opacity = 1) {
    const [u, v] = piv[bone],
      { w, h } = tiles[path];
    attach(
      name,
      bone,
      path,
      { x: (x - u) * P, y: (v - y) * P, width: w * s * P, height: h * s * P, rotation: -rot },
      opacity,
    );
  }
  function grid(name, bone, path, U, V, vertex) {
    const { w, h } = tiles[path],
      m = U.length - 1,
      n = V.length - 1,
      triangles = [],
      uvs = [],
      vertices = [],
      idx = {};
    function point(i, j) {
      let [x, y, W] = vertex(U[i], V[j]);
      idx[[i, j]] = uvs.length / 2;
      uvs.push(U[i] / w, V[j] / h);
      let weights = Object.entries(W).filter(([, a]) => a > 0);
      vertices.push(weights.length);
      for (let [key, a] of weights) {
        let [u, v] = piv[key];
        vertices.push(
          bones.findIndex((b) => b.name === key),
          (x - u) * P,
          (v - y) * P,
          a,
        );
      }
    }
    for (let i = 0; i < m; i++) point(i, 0);
    for (let j = 0; j < n; j++) point(m, j);
    for (let i = m; i > 0; i--) point(i, n);
    for (let j = n; j > 0; j--) point(0, j);
    let hull = uvs.length / 2;
    for (let i = 1; i < m; i++) for (let j = 1; j < n; j++) point(i, j);
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        let a = idx[[i, j]],
          b = idx[[i + 1, j]],
          c = idx[[i + 1, j + 1]],
          d = idx[[i, j + 1]];
        triangles.push(a, b, c, c, d, a);
      }
    attach(name, bone, path, { type: 'mesh', uvs, triangles, vertices, hull, width: w, height: h });
  }
  function track(b, t, keys, mode = 'ease') {
    const props = t === 'rotate' || t === 'alpha' ? ['value'] : ['x', 'y'];
    const target = t === 'alpha' ? anim.slots : anim.bones;
    (target[b] ??= {})[t] = keys.map(([time, ...vs], i) => {
      let o = { time },
        next = keys[i + 1];
      vs.forEach((v, j) => (o[props[j]] = v));
      if (next && mode === 'ease')
        o.curve = vs.flatMap((v, j) => [
          time + (next[0] - time) * 0.365,
          v,
          next[0] - (next[0] - time) * 0.365,
          next[j + 1],
        ]);
      return o;
    });
  }
  function wave(b, t, dx, dy, phase = 0) {
    let keys = [];
    for (let k = 0; k <= 8; k++) {
      let a = (k / 4 + phase) * Math.PI;
      let vs =
        t === 'rotate'
          ? [dx * Math.sin(a)]
          : t === 'scale'
            ? [1 + dx * Math.sin(a), 1 + dy * Math.sin(a)]
            : [dx * P * Math.cos(a), dy * P * Math.sin(a)];
      keys.push([k / 4, ...vs]);
    }
    track(b, t, keys, 'linear');
    let rows = anim.bones[b][t];
    for (let i = 0; i < 8; i++)
      rows[i].curve = keys[i].slice(1).flatMap((v, j) => {
        let k = j + 1,
          d = (a) => (keys[(a + 1) % 8][k] - keys[(a + 7) % 8][k]) * 0.184;
        return [keys[i][0] + 1 / 12, v + d(i), keys[i + 1][0] - 1 / 12, keys[i + 1][k] - d(i + 1)];
      });
  }
  function reef(key, cx, cy, s, r, U, V, stems) {
    let path = 'Reef' + key,
      { w, h } = tiles[path];
    let xy = (u, v) => [
      cx + s * ((u - w / 2) * Math.cos(r * deg) - (v - h / 2) * Math.sin(r * deg)),
      cy + s * ((u - w / 2) * Math.sin(r * deg) + (v - h / 2) * Math.cos(r * deg)),
    ];
    for (let [stem, x, y, mid, amp, ph] of stems) {
      bone(stem, 'root', ...xy(x, y));
      bone(stem + 'Tip', stem, ...xy(x, mid));
      wave(stem, 'rotate', amp, 0, ph);
      wave(stem + 'Tip', 'rotate', amp * 1.27, 0, ph - 0.31);
    }
    grid(path, 'root', path, U, V, (u, v) => {
      let W = { root: 1 };
      const clamp = (n) => Math.max(0, Math.min(1, n));
      for (let [stem, , y, mid] of stems) {
        let width =
          key === 'A'
            ? clamp((124 + Math.max(0, 55 - v) * 0.65 - u) / 18)
            : clamp((101 + Math.max(0, 36 - v) * 0.27 - u) / (23 + Math.max(0, 45 - v) * 0.58));
        let contribution = key === 'A' ? width : stem === 'KelpB' ? 1 - width : width;
        let w =
            clamp(((y - v) / (y - mid)) * 1.14) *
            contribution *
            (key === 'B' ? clamp(u / 55) * clamp((217 - u) / 65) : 1),
          z = clamp((mid + 14 - v) / 30);
        W.root -= w;
        W[stem] = w * (1 - z);
        W[stem + 'Tip'] = w * z;
      }
      return [...xy(u, v), W];
    });
  }
  reef(
    'A',
    122,
    123.5,
    0.61,
    0,
    [0, 45, 56, 73, 91, 107, 119, 130, 239],
    [0, 13, 29, 43, 58, 72, 84, 98, 115, 150],
    [['KelpA', 88, 96, 48, 6.7, 0.04]],
  );
  reef(
    'B',
    341.85,
    111.42,
    0.57,
    8,
    [0, 55, 65, 80, 91, 99, 115, 132, 145, 154, 217],
    [0, 13, 25, 38, 50, 60, 70, 81, 91, 109, 148],
    [
      ['KelpB', 119, 84, 50, 7.8, 0.67],
      ['KelpC', 79, 84, 66, 9.5, 0.4],
    ],
  );
  bone('Snail', 'root', 228, 112);
  bone('Shell', 'Snail', 212, 104);
  region('House', 'Shell', 'Home', 217.53, 93, 0.158);
  bone('Body', 'Snail', 241, 107);

  bone('Reach', 'Body', 256, 101, 18);
  bone('Wrist', 'Reach', 273.5, 86, 10);
  region('Hand', 'Reach', 'Arm', 270.1, 88, 0.144, -2);
  bone('Treasure', 'Wrist', 280, 82, 45);
  region('Gold', 'Treasure', 'Conch', 306.76, 57.75, 0.2056);
  function eyes(id, ex, ey, s, r, ix, iy, is, ir, rx, ry, tilt) {
    let a = id === 'A',
      path = 'Eye' + id,
      { w, h } = tiles[path],
      stem = 'Stalk' + id;
    let [ox, oy] = a ? [86, 97.5] : [110, 64];
    let xy = (x, y) => [
      ex + s * ((x - ox) * Math.cos(r * deg) - (y - oy) * Math.sin(r * deg)),
      ey + s * ((x - ox) * Math.sin(r * deg) + (y - oy) * Math.cos(r * deg)),
    ];
    bone(stem, 'Body', a ? 236 : 250, 83);
    if (a) region(path, stem, path, ...xy(w / 2, h / 2), s, r);
    else {
      grid(path, stem, path, [0, 61, 106, 145, 160, 171, 183, 201, 217], [0, 49, 80, 121, 159], (u, v) => {
        let [x, y] = xy(u, v),
          z = Math.max(0, (u - 166) / 51);
        return [x - z * 1.9, y + z * 7.1, { [stem]: 1 }];
      });
    }
    bone('Look' + id, stem, ix, iy);
    region('Pupil' + id, 'Look' + id, 'Iris' + id, ix, iy, is, ir);
    const project = (x, y) => [
      ex + x * Math.cos(tilt * deg) - y * Math.sin(tilt * deg),
      ey + x * Math.sin(tilt * deg) + y * Math.cos(tilt * deg),
    ];
    const on = a ? 1.37 : 1.388,
      t0 = on - 0.086,
      t1 = on + 0.056,
      t2 = t1 + 0.14;
    const shape = (f) => {
      let d = Math.cos(f * Math.PI),
        g = Math.sqrt(Math.max(0.001, 1 - d * d));
      return [-d * rx, g * ry, g * (2.25 - 3.14 * g * g - (a ? 2.76 : 0.8) * d)];
    };
    for (let side of [-1, 1]) {
      let b = (side < 0 ? 'Upper' : 'Lower') + id;
      bone(b, stem, ex, ey);
      let n = 24;
      let U = Array.from({ length: n + 1 }, (_, j) => 122 + (114 * j) / n);
      let V = side < 0 ? [138, 151, 166, 185, 200] : [155, 166, 179, 189, 197];
      grid(b, stem, 'Arm', U, V, (u, v) => {
        let f = (u - U[0]) / (U[n] - U[0]),
          q = (v - V[0]) / (V.at(-1) - V[0]);
        let [x, H, C] = shape(f);
        let y0 = side * H,
          y1 = C - side * 0.36 * Math.sin(f * Math.PI);
        let z = side < 0 ? q : 1 - q,
          delta = Math.abs(y1 - y0) * z;
        let wt = delta / (ry + 1.6);
        return [...project(x, y0 + z * (y1 - y0)), { [stem]: 1 - wt, [b]: wt }];
      });
      let d = side * (ry + 1.6) * P;
      track(b, 'translate', [
        [0, 0, 0],
        [t0, -d * Math.sin(tilt * deg) * 0.995, -d * Math.cos(tilt * deg) * 0.995],
        [on, 0, 0],
        [t1, 0, 0],
        [t2, -d * Math.sin(tilt * deg) * 0.995, -d * Math.cos(tilt * deg) * 0.995],
        [2, 0, 0],
      ]);
      slots.at(-1).color = 'ffffff00';
      track(b, 'alpha', [
        [0, 0],
        [t0, 0],
        [t0 + 0.008, 1],
        [t2 - 0.01, 1],
        [t2, 0],
        [2, 0],
      ]);
    }
    const line = 'Lash' + id;
    grid(
      line,
      stem,
      'Smile',
      Array.from({ length: 25 }, (_, j) => 171 + j * 3),
      [86, 94],
      (u, v) => {
        let f = (u - 171) / 72,
          [x, , C] = shape(f);
        return [
          ...project(x, C + (v - 90) * 0.224 * (0.12 + 0.88 * Math.sin(f * Math.PI) ** 0.45)),
          { [stem]: 1 },
        ];
      },
    );
    slots.at(-1).color = 'ffffff00';
    track(line, 'alpha', [
      [0, 0],
      [on - 0.024, 0],
      [on, 1],
      [t1, 1],
      [t1 + 0.04, 0],
      [2, 0],
    ]);
    track(stem, 'rotate', [
      [0, 0],
      [0.32, a ? -2 : -2.8],
      [0.82, 2.4],
      [1.25, -0.7],
      [on, 1.7],
      [t2, -1.6],
      [2, 0],
    ]);
    track(stem, 'translate', [
      [0, 0, 0],
      [0.4, 0, 2],
      [0.94, 0, -0.6],
      [1.24, 0, 0],
      [on, 0, -4],
      [t2, 0, 1],
      [2, 0, 0],
    ]);
    track('Look' + id, 'translate', [
      [0, 0, 0],
      [0.16, -1.2, -0.7],
      [0.47, -0.1, 3.2],
      [0.95, 0.65, 0.7],
      [1.23, 0, 0],
      [on, -2, -1],
      [t2, -1, 0],
      [1.86, 0, 0],
      [2, 0, 0],
    ]);
  }
  eyes('B', 254.15, 64.37, 0.143, 112, 256.4, 64.5, 0.143, 88, 8.79, 9.14, -12);
  eyes('A', 233.35, 68.65, 0.161, -10, 236.15, 68.4, 0.1523, 94, 8.56, 9.91, -32);
  region('Body', 'Body', 'Smile', 240.67, 101.97, 0.1564, 0.32);
  // All motion is stored as editable Spine transform and slot curves.
  wave('Snail', 'translate', 0.62, 1.46, -0.09);
  wave('Shell', 'rotate', 1.45, 0, -0.27);
  wave('Shell', 'scale', -0.005, 0.013, -0.19);
  track('Body', 'rotate', [
    [0, 0],
    [0.18, -1.25],
    [0.56, 2.4],
    [1.04, -1.3],
    [1.34, 0.14],
    [1.57, 0.97],
    [2, 0],
  ]);
  track('Body', 'scale', [
    [0, 1, 1],
    [0.17, 1.024, 0.969],
    [0.54, 0.987, 1.04],
    [0.97, 1.011, 0.989],
    [1.24, 1, 1.012],
    [1.4, 1.022, 0.963],
    [1.62, 0.993, 1.02],
    [2, 1, 1],
  ]);
  track('Reach', 'rotate', [
    [0, 0],
    [0.16, -3.8],
    [0.535, 7.9],
    [0.966, -3.75],
    [1.26, 2.85],
    [1.67, -1.82],
    [2, 0],
  ]);
  track('Wrist', 'rotate', [
    [0, 0],
    [0.26, -2.1],
    [0.63, 3.3],
    [1.068, -2.7],
    [1.37, 1.96],
    [1.79, -0.85],
    [2, 0],
  ]);
  track('Treasure', 'rotate', [
    [0, 0],
    [0.22, 1.48],
    [0.54, -3.2],
    [0.74, -1.24],
    [1.03, 1.57],
    [1.32, -1.8],
    [1.62, 1],
    [2, 0],
  ]);
  for (let [i, x, y, s, p, h, drift] of [
    [1, 77, 128, 20, 0.32, 69, 7],
    [2, 84.1, 106.6, 13, 0.65, 66, 6],
    [3, 144, 88.4, 16.5, 0.56, 64, 9],
    [4, 368.7, 107.3, 14.3, 0.67, 61, -8],
    [5, 380, 125, 20, 0.34, 74, -6],
    [6, 134, 117, 10, 0.08, 62, 10],
    [7, 370, 150, 10, 0.03, 70, -8],
  ]) {
    let b = 'Bubble' + i;
    bone(b, 'root', x, y);
    region(b, b, 'Pearl', x, y, s / 36);
    function driftX(u) {
      return drift * u + Math.sin(2 * Math.PI * u + i * 0.86) * 2.65;
    }
    function pos(q) {
      return [(driftX(q) - driftX(p)) * P, (q - p) * h * P];
    }
    function periodic(list) {
      let keys = list.map(([q, ...v]) => [2 * (q - p + (q < p ? 1 : 0)), ...v]).sort((a, b) => a[0] - b[0]);
      let first = keys[0],
        last = keys.at(-1);
      if (first[0] > 1e-5)
        keys.unshift([
          0,
          ...first.slice(1).map((x, j) => x + ((last[j + 1] - x) * first[0]) / (2 + first[0] - last[0])),
        ]);
      keys.push([2, ...keys[0].slice(1)]);
      return keys;
    }
    let motion = periodic(
      Array.from({ length: 17 }, (_, j) => (j === 16 ? 0.996 : j / 16)).map((q) => [q, ...pos(q)]),
    );
    track(b, 'translate', motion, 'linear');
    anim.bones[b].translate.find((row) => Math.abs(row.time - 2 * (0.996 - p)) < 0.0001).curve = 'stepped';
    track(
      b,
      'scale',
      periodic([
        [0, 0.25, 0.34],
        [0.08, 0.68, 0.78],
        [0.165, 0.99, 0.91],
        [0.3, 0.99, 1.03],
        [0.46, 1.03, 0.98],
        [0.625, 0.96, 1.03],
        [0.78, 1.04, 1],
        [0.89, 1.08, 1.08],
        [0.96, 0.57, 0.59],
        [0.992, 0.23, 0.23],
      ]),
      'linear',
    );
    track(
      b,
      'alpha',
      periodic([
        [0, 0],
        [0.045, 0],
        [0.13, 0.78],
        [0.21, 1],
        [0.77, 1],
        [0.867, 0.88],
        [0.947, 0.26],
        [0.978, 0],
      ]),
      'linear',
    );
  }
  region('Fan', 'root', 'Fan', 232.83, 150.52, 0.61028, 90);
  for (let [i, x, y, s, beats] of [
    [
      1,
      268.7,
      37.4,
      28,
      [
        [0, 1, 1],
        [0.31, 0.46, 0.63],
        [0.62, 0.81, 0.92],
        [0.92, 0.34, 0.42],
        [1.41, 1.18, 1],
        [1.73, 0.65, 0.79],
        [2, 1, 1],
      ],
    ],
    [
      2,
      295.6,
      22.4,
      16,
      [
        [0, 1, 1],
        [0.17, 1.34, 1],
        [0.45, 0.47, 0.53],
        [0.73, 0.52, 0.68],
        [1.07, 1.24, 1],
        [1.45, 0.37, 0.3],
        [1.78, 0.47, 0.62],
        [2, 1, 1],
      ],
    ],
    [
      3,
      283.2,
      95.6,
      20,
      [
        [0, 1, 1],
        [0.21, 0.34, 0.36],
        [0.57, 1.32, 1],
        [0.95, 0.51, 0.73],
        [1.28, 0.19, 0.22],
        [1.63, 1.13, 1],
        [1.83, 0.73, 0.82],
        [2, 1, 1],
      ],
    ],
  ]) {
    let b = 'Shine' + i;
    bone(b, i === 3 ? 'Wrist' : 'root', x, y);
    region(b, b, 'Spark', x, y, s / 282);
    track(
      b,
      'scale',
      beats.map(([t, v]) => [t, v, v]),
    );
    track(
      b,
      'alpha',
      beats.map(([t, , a]) => [t, a]),
    );
    if (i === 2)
      track(b, 'translate', [
        [0, 0, 0],
        [0.54, -24, 9],
        [1.09, 2, 0],
        [1.43, -8, 4],
        [2, 0, 0],
      ]);
    wave(b, 'rotate', i === 1 ? 13 : -17, 0, 0.2 * (i - 1));
  }
  const doc = {
    skeleton: {
      hash: createHash('sha256')
        .update(JSON.stringify({ bones, slots, attachments, anim }))
        .digest('base64')
        .slice(0, 12),
      spine: '4.0.64',
      x: -630,
      y: -42,
      width: 1260,
      height: 642,
      images: './',
      fps: 30,
    },
    bones,
    slots,
    skins: [{ name: 'default', attachments }],
    animations: { Idle: anim },
  };
  return {
    name: 'ConchReward',
    json: JSON.stringify(doc, (k, v) => (typeof v === 'number' ? round(v) : v), 2) + '\n',
    page: { ...page, regions: atlas },
    bleed: 6,
  };
}
