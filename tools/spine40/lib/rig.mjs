import { cropToSpineY, screenToSpineDegrees } from '../../../src/transform.ts';
// Input points are absolute canvas pixels. Positive authored rotations are clockwise.
// All mutable state is scoped to one skeleton. Geometry corrections belong to the recipe.
export function createRig({
  duration: D,
  width: W,
  height: H,
  origin = 'bottom',
  images: L,
  profiles = {},
  adjust = (_id, x, y) => [x, y],
}) {
  // Preserve the bind space of existing recipes. New UI recipes opt into the canvas centre.
  if (origin !== 'bottom' && origin !== 'center')
    throw Error('createRig origin: expected "center" or "bottom", got ' + String(origin));
  const pivot = [W / 2, origin === 'center' ? H / 2 : H];
  const bounds = { x: -pivot[0], y: cropToSpineY(H, pivot[1]), width: W, height: H };
  const rad = Math.PI / 180,
    T = Math.PI * 2;
  const sin = (x) => Math.sin(x * T),
    cos = (x) => Math.cos(x * T),
    clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const dist = ([x, y], [u, v]) => Math.hypot(x - u, y - v),
    forward = ([x, y], [u, v]) => Math.atan2(u - x, v - y) / rad;
  const P = {},
    bones = [],
    slots = [],
    attachments = {},
    anim = { bones: {}, slots: {} },
    parts = {};
  function curve(obj, key, vals, names) {
    let n = vals.length;
    if (
      vals.every((a) => a.every((x, j) => Math.abs(x - vals[0][j]) < 0.00001)) &&
      vals[0].every((x) => Math.abs(x - (key === 'scale' ? 1 : 0)) < 0.00001)
    )
      return;
    obj[key] = Array.from({ length: n + 1 }, (_, i) => {
      let o = { time: (D * i) / n },
        v = vals[i % n];
      names.forEach((k, j) => (o[k] = v[j]));
      if (i < n)
        o.curve = v.flatMap((x, j) => {
          let deriv = (k) => (vals[(k + 1) % n][j] - vals[(k + n - 1) % n][j]) / 6;
          return [(D * (i + 1 / 3)) / n, x + deriv(i), (D * (i + 2 / 3)) / n, vals[(i + 1) % n][j] - deriv(i + 1)];
        });
      return o;
    });
  }
  function bone(name, parent, xy, fn, count = 12) {
    if (P[name]) throw Error(name);
    if (parent && !P[parent]) throw Error(name + ': missing parent ' + parent);
    const [x, y] = P[parent] || pivot;
    P[name] = xy;
    bones.push({ name, parent, x: xy[0] - x, y: cropToSpineY(xy[1], y) });
    if (fn) {
      let f = Array.from({ length: count }, (_, i) => fn(i / count)),
        obj = {};
      curve(
        obj,
        'rotate',
        f.map(([r = 0]) => [screenToSpineDegrees(r)]),
        ['value'],
      );
      curve(
        obj,
        'translate',
        f.map(([, dx = 0, dy = 0]) => [dx, -dy]),
        ['x', 'y'],
      );
      curve(
        obj,
        'scale',
        f.map(([, , , a = 1, b = 1]) => [a, b]),
        ['x', 'y'],
      );
      if (Object.keys(obj).length) anim.bones[name] = obj;
    }
    return name;
  }
  bone('root', undefined, pivot);
  // Local mesh weights for expressions in the unsplit head paintings.
  const details = {};
  function detail(id, name, parent, X, Y, rx, ry, fn, n = 30) {
    const boneId = bone(name, parent, [X, Y], fn, n);
    (details[id] ??= []).push({ boneId, X, Y, rx, ry });
    return boneId;
  }
  function squint(id, name, parent, X, Y, rx, ry, t0, depth = 0.24) {
    let b = detail(id, name, parent, X, Y, rx, ry),
      ts = [0, t0, t0 + 0.053, t0 + 0.085, t0 + 0.162, D],
      v = [1, 1, depth, depth, 1, 1];
    anim.bones[b] = { scale: ts.map((time, i) => ({ time, x: 1, y: v[i] })) };
  }

  function part(id, parent, name, weight, step = 20, opacity = 1) {
    const l = L[id],
      { x, y, w, h } = l;
    name = name || parent;
    l.path = name;
    parts[id] = {
      name,
      bone: parent,
      attachment: name,
      ...(opacity < 1
        ? {
            color:
              'ffffff' +
              Math.round(opacity * 255)
                .toString(16)
                .padStart(2, '0'),
          }
        : {}),
    };
    let [cx, cy] = P[parent],
      data = { x: x + w / 2 - cx, y: cy - y - h / 2, width: w, height: h };
    if (weight || details[id]) {
      let nx = Math.ceil(w / step),
        ny = Math.ceil(h / step),
        uvs = [],
        triangles = [],
        vertices = [],
        idx = {},
        hull;

      let axes = (axis, count, length, base) => {
        let values = Array.from({ length: count + 1 }, (_, j) => j / count);
        for (let { X, Y, rx, ry } of details[id] || []) {
          let center = axis ? Y : X,
            r = axis ? ry : rx;
          for (let z of [-1, -0.66, -0.36, 0, 0.36, 0.66, 1]) {
            let q = (center + r * z - base) / length;
            if (q > 0 && q < 1 && values.every((u) => Math.abs(u - q) * length > 1.6)) values.push(q);
          }
        }
        return values.sort((a, b) => a - b);
      };
      let U = axes(0, nx, w, x),
        V = axes(1, ny, h, y);
      nx = U.length - 1;
      ny = V.length - 1;
      function vertex(i, j) {
        let u = U[i],
          v = V[j],
          X = x + u * w,
          Y = y + v * h;
        [X, Y] = adjust(id, X, Y);
        idx[[i, j]] = uvs.length / 2;
        uvs.push(u, v);
        let factors = weight ? weight(X, Y) : { [parent]: 1 };
        for (let { boneId, X: ax, Y: ay, rx, ry } of details[id] || []) {
          let z = smooth((1 - Math.hypot((X - ax) / rx, (Y - ay) / ry)) / 0.7);
          if (z > 0) {
            for (let k in factors) factors[k] *= 1 - z;
            factors[boneId] = z;
          }
        }
        for (let [key, val] of Object.entries(factors))
          if (!P[key] || !Number.isFinite(val) || val < -1e-6)
            throw Error(name + ' invalid weight ' + key + '=' + val);
        let weights = Object.entries(factors).filter(([, a]) => a > 0.000001),
          total = weights.reduce((s, [, a]) => s + a, 0);
        if (!total) throw Error(name);
        vertices.push(weights.length);
        for (let [b, m] of weights) {
          let [bx, by] = P[b];
          vertices.push(
            bones.findIndex((k) => k.name === b),
            X - bx,
            by - Y,
            m / total,
          );
        }
      }
      for (let i = 0; i < nx; i++) vertex(i, 0);
      for (let j = 0; j < ny; j++) vertex(nx, j);
      for (let i = nx; i > 0; i--) vertex(i, ny);
      for (let j = ny; j > 0; j--) vertex(0, j);
      hull = uvs.length / 2;
      for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) vertex(i, j);
      const mask = new Set();
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++)
          if (l.pixels[(i + j * w) * 4 + 3] > 0) {
            for (let v of [Math.floor(((j - 0.5) * ny) / h), Math.floor(((j + 1.5) * ny) / h)])
              for (let u of [Math.floor(((i - 0.5) * nx) / w), Math.floor(((i + 1.5) * nx) / w)])
                mask.add(u + v * nx);
          }
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          if (!details[id] && !mask.has(i + j * nx)) continue;
          let a = idx[[i, j]],
            b = idx[[i + 1, j]],
            c = idx[[i + 1, j + 1]],
            d = idx[[i, j + 1]];
          triangles.push(a, b, c, c, d, a);
        }
      data = { type: 'mesh', width: w, height: h, uvs, vertices, triangles, hull };
    }
    attachments[name] = { [name]: data };
  }
  function alpha(i, keys) {
    let s = parts[i];
    anim.slots[s.name] = { alpha: keys.map(([time, value]) => ({ time, value })) };
  }
  function cross(a, b, start, end, fade = 0.036) {
    alpha(a, [
      [0, 1],
      [start, 1],
      [start + fade, 0],
      [end - fade, 0],
      [end, 1],
      [D, 1],
    ]);
    alpha(b, [
      [0, 0],
      [start, 0],
      [start + fade, 1],
      [end - fade, 1],
      [end, 0],
      [D, 0],
    ]);
  }
  function mix(a, b, z) {
    return { [a]: 1 - clamp(z), [b]: clamp(z) };
  }
  function along(a, b, x, y) {
    return ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / dist(a, b);
  }
  function seq(arr, q) {
    let u = (((q % 1) + 1) % 1) * arr.length,
      i = Math.floor(u),
      f = u - i;
    const v = (n) => arr[(n + arr.length) % arr.length];
    return v(i) * (1 - f) + v(i + 1) * f;
  }
  function runner(id, pos, n, ph, bob, offset, lean, nod, neck) {
    let phase = (t) => n * t + ph,
      dy = (t) => offset + bob * cos(phase(t) * 2 - 1 / 6);
    let anchor = bone(id, 'root', pos);
    let hips = bone(id + 'Pelvis', anchor, pos, (t) => [0, bob * 0.105 * sin(phase(t) * 2 - 0.1), dy(t)], n * 10);
    let core = bone(
      id + 'Spine',
      hips,
      pos,
      (t) => [lean * (0.66 * sin(phase(t) + 0.06) + 0.42 * cos(2 * phase(t) - 0.23))],
      n * 10,
    );
    let head = bone(
      id + 'Head',
      core,
      neck,
      (t) => [nod * (0.62 * sin(phase(t) * 2 - 0.36) - 0.41 * sin(phase(t) + 0.04) + 0.23 * sin(t))],
      n * 12,
    );
    return { id, n, phase, dy, anchor, hips, core, head, neck, bob, fit: profiles[id] ?? {} };
  }
  function body(c, i, spread, step = 18) {
    part(
      i,
      c.core,
      c.id + 'Torso',
      (x, y) => {
        let base = mix(c.core, c.head, smooth(0.5 + (c.neck[1] - y) / spread));
        return c.hip ? cloth(c, x, y, base) : base;
      },
      step,
    );
  }
  const thigh = [32, 21, 5, -16, -29, -32, -18, 7, 34, 53, 57, 47],
    shin = [9, -12, -28, -37, -49, -71, -93, -101, -81, -51, -24, 1],
    foot = [-5, 0, 13, 30, 54, 77, 97, 97, 85, 61, 31, 6];
  // Shared cloth weights on both sides of a hip seam, with progressive
  // angular compression on the inside of the stride. Keep the knee path.
  function hipField(c, near, b, A, K, pose, n, radius) {
    const [ax, ay] = A,
      theta0 = Math.atan2(K[1] - ay, K[0] - ax);
    const knots = [c.hips];
    for (let i = 1; i < 6; i++) knots.push(bone(b + 'Hip' + i, c.hips, A, (t) => [(pose(t).ra * i) / 6], n));
    return (x, y, end) => {
      const dx = x - ax,
        dy = y - ay;
      let angle = (((Math.atan2(dy, dx) - theta0) / rad + 540) % 360) - 180;
      let inward = near ? angle > 0 : angle < 0;
      let start = inward ? 17 : 24,
        stop = inward ? (near ? 136 : 153) : 112;
      if (c.fit.skirt) {
        start = 38;
        stop = inward ? 158 : 135;
      }
      if (c.fit.short && near) {
        start = 8;
        stop = inward ? 135 : 98;
      }
      if (c.fit.sprinter && near && inward) stop = 126;
      let f = 1 - clamp((Math.abs(angle) - start) / (stop - start));
      // Round off the ends of the angular ramp without overcompressing the folds.
      f = 0.64 * f + 0.36 * smooth(f);
      const amount = c.fit.damping;
      if (near && amount) f *= 1 - amount * (1 - smooth(Math.hypot(dx, dy) / (radius * 2.55)));
      let k = f * 6,
        i = Math.floor(k),
        v = k - i;
      if (i >= 6) return end;
      let weights = { [knots[i]]: 1 - v };
      if (i < 5) weights[knots[i + 1]] = v;
      else for (let [id, w] of Object.entries(end)) weights[id] = v * w;
      return weights;
    };
  }
  function cloth(c, x, y, base) {
    if (!c.fit.waist) return base;
    const [Y, span] = c.fit.waist;
    const m = smooth((y - Y) / span);
    if (!m) return base;
    const out = Object.fromEntries(Object.entries(base).map(([key, w]) => [key, w * (1 - m)]));
    for (let [key, w] of Object.entries(c.hip(x, y))) out[key] = (out[key] || 0) + m * w;
    return out;
  }

  function leg(c, near, ids, A0, K, F, r0, radius, ground, power, bias = 0) {
    let b = c.id + (near ? 'Near' : 'Far'),
      phase = (t) => c.phase(t) + (near ? 0 : 0.5);
    let len1 = dist(A0, K),
      len2 = dist(K, F),
      a0 = forward(A0, K),
      s0 = forward(K, F);
    let n = c.n * 12;
    const lower = L[ids[1]],
      sole = [];
    for (let y = 0; y < lower.h; y += 2)
      for (let x = 0; x < lower.w; x += 2) {
        let X = x + lower.x,
          Y = y + lower.y;
        if (lower.pixels[(y * lower.w + x) * 4 + 3] > 100 && along(K, F, X, Y) > len2 - radius * 0.73)
          sole.push([X - F[0], Y - F[1]]);
      }
    if (!sole.length) throw Error(b + ' shoe: no opaque pixels at the specified ankle');
    function proj(r) {
      let cs = Math.cos(r * rad),
        sn = Math.sin(r * rad);
      return Math.max(...sole.map(([x, y]) => x * sn + y * cs));
    }
    let sx = ground - A0[1] - c.dy((1 / 12 - phase(0)) / c.n);
    let factor =
      (sx - proj(-r0)) / (len1 * Math.cos((21 * power + bias) * rad) + len2 * Math.cos(12 * power * rad));
    let pose = (t) => {
      let q = phase(t),
        a = seq(thigh, q) * power + bias,
        s = seq(shin, q) * power;
      // Accents in flight, without changing the planted frame.
      let lift = seq([0, 0, 0, 0, 0, 0, 0.15, 0.52, 1, 1, 0.65, 0.25], q),
        tuck = seq([0, 0, 0, 0, 0.1, 0.52, 1, 1, 0.5, 0.18, 0, 0], q);
      let [raise, fold] = c.fit.accents ?? [0, 0];
      a += raise * lift;
      s -= fold * tuck;
      let ra = a0 - a,
        rs = s0 - s,
        rf = seq(foot, q) * power - r0;
      let y = ground - A0[1] - c.dy(t) - proj(rf),
        reach = len1 * Math.cos(a * rad) + len2 * Math.cos(s * rad);
      let target = seq([1, 1, 1, 0.75, 0.08, 0, 0, 0, 0, 0, 0, 0.23], q);
      let gain = clamp(factor + (y / reach - factor) * target, 0.76, 1.34);
      return { ra, rs, rf, gain };
    };
    let up = bone(b + 'Thigh', c.hips, A0, (t) => [pose(t).ra], n);
    let knee = bone(
      b + 'Knee',
      up,
      K,
      (t) => {
        let { gain } = pose(t);
        return [0, (K[0] - A0[0]) * (gain - 1), (K[1] - A0[1]) * (gain - 1)];
      },
      n,
    );
    let mid = bone(
      b + 'Bend',
      knee,
      K,
      (t) => {
        let { ra, rs } = pose(t);
        return [(rs - ra) * 0.5];
      },
      n,
    );
    let lo = bone(
      b + 'Shin',
      knee,
      K,
      (t) => {
        let { ra, rs } = pose(t);
        return [rs - ra];
      },
      n,
    );
    let ankle = bone(
      b + 'Ankle',
      lo,
      F,
      (t) => {
        let { gain } = pose(t);
        return [0, (F[0] - K[0]) * (gain - 1), (F[1] - K[1]) * (gain - 1)];
      },
      n,
    );
    let shoe = bone(
      b + 'Shoe',
      ankle,
      F,
      (t) => {
        let { rs, rf } = pose(t);
        return [rf - rs];
      },
      n,
    );
    let step = Math.max(6, radius * 0.61);
    const pivot = hipField(c, near, b, A0, K, pose, n, radius);
    const upper = (x, y) => {
      let d = along(A0, K, x, y),
        m = (c.fit.skirt ? 0.46 : 0.73) * smooth((d - len1 + radius * 1.86) / (radius * 2.02)),
        stretch = smooth(d / len1);
      return pivot(x, y, { [up]: (1 - stretch) * (1 - m), [knee]: stretch * (1 - m), [mid]: m });
    };
    if (near) c.hip = upper;
    part(ids[0], up, b + 'Upper', upper, Math.max(4, radius * 0.23));
    part(
      ids[1],
      lo,
      b + 'Lower',
      (x, y) => {
        let d = along(K, F, x, y),
          m = (c.fit.skirt ? 0.66 : 0.85) * smooth(1 - (d + radius * 0.12) / (radius * 1.96)),
          k = smooth(d / len2),
          j = smooth((d - len2 + radius * 1.4) / (radius * 1.98));
        return { [lo]: (1 - k) * (1 - m), [mid]: m, [ankle]: (1 - j) * k * (1 - m), [shoe]: j * k * (1 - m) };
      },
      step,
    );
  }
  // Lock the sleeve opening to the torso. Intermediate rotations carry the twist
  // progressively into the upper arm before the elbow and wrist take over.
  function shoulder(c, b, S, E, angle, n, cap) {
    let bands = [c.core];
    for (let i = 1; i < 6; i++) bands.push(bone(b + 'Flex' + i, c.core, S, (t) => [(angle(t) * i) / 6], n));
    const fold = [c.core];
    if (c.fit.sprinter && b.endsWith('Near'))
      for (let i = 1; i < 6; i++)
        fold.push(
          bone(
            b + 'Fold' + i,
            c.core,
            S,
            (t) => {
              let a = angle(t),
                scale = 1 + (0.13 * Math.sin((i * Math.PI) / 6) * a) / 98;
              return [(a * i) / 6, 0, 0, scale, scale];
            },
            n,
          ),
        );
    const L = dist(S, E),
      dx = (E[0] - S[0]) / L,
      dy = (E[1] - S[1]) / L;
    return (x, y, end) => {
      let alongAxis = (x - S[0]) * dx + (y - S[1]) * dy;
      let lateral = -(x - S[0]) * dy + (y - S[1]) * dx;
      let r = Math.hypot(alongAxis, lateral),
        theta = Math.atan2(lateral, alongAxis) / rad;
      let inner = b.endsWith('Near') ? theta < 0 : theta > 0;
      const guide = inner && fold.length > 1 ? fold : bands;
      let release = Math.abs(theta),
        pin = inner ? 171 : 108;
      let s = 1 - clamp((release - (inner ? 40 : 48)) / (pin - (inner ? 40 : 48)));
      let k0 = 0.945 + 0.055 * smooth(r / cap);
      let f = s * k0;
      let k = f * 6,
        index = Math.floor(k),
        a = k - index;
      if (index >= 6) return end;
      let blend = { [guide[index]]: 1 - a };
      if (index === 5) for (let [id, w] of Object.entries(end)) blend[id] = a * w;
      else blend[guide[index + 1]] = a;
      return blend;
    };
  }
  function shortArm(i, c, arm, name, inner, outer) {
    let base = P[arm];
    part(i, arm, name, (x, y) => mix(c.core, arm, smooth((dist(base, [x, y]) - inner) / (outer - inner))), 6);
  }

  function arm(c, near, top, low, S, E, amp, fore, shift, radius, rest = 0) {
    let b = c.id + (near ? 'Near' : 'Far'),
      p = (t) => c.phase(t) + shift,
      n = c.n * 12;
    let swing = (t) => -amp * (0.5 - 0.5 * cos(p(t) + 0.037)) * (near ? 1 : -1) + rest;
    let foreSwing = (t) => -fore * (0.5 - 0.5 * cos(p(t) - 0.035)) * (near ? 1 : -1) + rest;
    let upper = bone(b + 'Arm', c.core, S, (t) => [swing(t)], n);
    let lower = bone(b + 'Forearm', upper, E, (t) => [foreSwing(t) - swing(t) + 6 * sin(2 * p(t) - 0.06)], n);
    let elbow = bone(
      b + 'Elbow',
      upper,
      E,
      (t) => [(foreSwing(t) - swing(t) + 6 * sin(2 * p(t) - 0.06)) * 0.5],
      n,
    );
    let coat = c.fit.coat,
      dash = c.fit.sprinter;
    const cap = near ? (dash ? 41 : coat ? 31 : 28) : dash ? 23 : 28;
    let stretch = shoulder(c, b, S, E, swing, n, cap);
    let fn = (x, y) => stretch(x, y, mix(upper, elbow, 0.8 * smooth(1 - dist(E, [x, y]) / (radius * 2.8))));
    for (let i of top) part(i, upper, b + 'UpperArm' + i, fn, near ? 5 : 7);
    for (let i of low)
      part(
        i,
        lower,
        b + 'Sleeve' + i,
        (x, y) => mix(lower, elbow, 0.8 * smooth(1 - dist(E, [x, y]) / (radius * 2.8))),
        Math.max(6, radius * 0.76),
      );
    return { upper, lower };
  }

  return {
    bounds,
    bone,
    part,
    curve,
    detail,
    squint,
    alpha,
    cross,
    mix,
    runner,
    body,
    leg,
    arm,
    shortArm,
    shoulder,
    hipField,
    cloth,
    sin,
    cos,
    smooth,
    parts,
    bones,
    slots,
    attachments,
    anim,
  };
}
