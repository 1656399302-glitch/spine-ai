/* eslint-disable no-duplicate-imports, @typescript-eslint/no-unused-vars -- generated dependency snapshot */
// Generated from RevStudio/Rev2D at f144581cdf1f12d781379c4df90d262b8c2dfa3d (MIT, see Rev2D-LICENSE). Refresh with vendor/refresh.mjs.
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/node/interop.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// src/core/schema.ts
import { z } from "zod";
var FORMAT = "rev2d";
var FORMAT_VERSION = 1;
var ID_PATTERN = /^[A-Za-z_][A-Za-z0-9_-]*$/;
var IdSchema = z.string().regex(ID_PATTERN, "ids must match ^[A-Za-z_][A-Za-z0-9_-]*$ (no spaces, dots or colons)").describe("Identifier, unique within its kind. Letters, digits, _ and -; must not start with a digit.");
var ColorSchema = z.string().min(1).describe('Color: "#rgb", "#rrggbb", "#rrggbbaa", "rgba(255,0,0,0.5)" or basic names like "white", "transparent".');
var Vec2Schema = z.tuple([z.number(), z.number()]).describe("[x, y] in setup space (pixels).");
var PointListSchema = z.array(z.number()).describe("Flat coordinate list [x0, y0, x1, y1, ...].");
var ParameterSchema = z.strictObject({
  id: IdSchema,
  min: z.number().describe("Minimum value (inclusive)."),
  max: z.number().describe("Maximum value (inclusive)."),
  default: z.number().optional().describe("Rest value. Defaults to 0 clamped into [min, max]."),
  description: z.string().optional(),
  group: z.string().optional().describe('UI grouping label, e.g. "Face", "Body".')
}).describe(
  "A named scalar control (like Live2D parameters). Bindings map parameter values to property values; animations and physics drive parameters."
);
var TextureSchema = z.strictObject({
  id: IdSchema,
  path: z.string().describe("PNG path relative to the model file, or a data: URI (data:image/png;base64,...)."),
  width: z.number().int().positive().optional().describe("Pixel width (filled in by the loader if omitted)."),
  height: z.number().int().positive().optional().describe("Pixel height (filled in by the loader if omitted).")
}).describe("A bitmap image referenced by `image` shapes.");
var BoneSchema = z.strictObject({
  id: IdSchema,
  parent: IdSchema.nullable().optional().describe("Parent bone id. Omit/null for a root bone."),
  x: z.number().default(0).describe("Local x in the parent bone frame (setup space for root bones)."),
  y: z.number().default(0).describe("Local y in the parent bone frame (setup space for root bones)."),
  rotation: z.number().default(0).describe("Local rotation in degrees, clockwise-positive."),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
  length: z.number().min(0).default(0).describe("Visual length along the local +x axis (used by overlays, IK and auto weights)."),
  color: ColorSchema.optional().describe("Overlay color for debugging."),
  description: z.string().optional()
}).describe("A transform node. World = parentWorld * translate(x,y) * rotate(rotation) * scale(scaleX,scaleY).");
var WarpSchema = z.strictObject({
  id: IdSchema,
  parent: IdSchema.optional().describe("Bone id or warp id this deformer follows. Omit for model space."),
  rect: z.tuple([z.number(), z.number(), z.number().positive(), z.number().positive()]).describe("[x, y, width, height] of the rest lattice in setup space."),
  cols: z.number().int().min(1).max(64).default(2).describe("Lattice cells horizontally (1 to 64)."),
  rows: z.number().int().min(1).max(64).default(2).describe("Lattice cells vertically (1 to 64)."),
  description: z.string().optional()
}).describe(
  "A lattice (grid) deformer like Live2D warp deformers. It has (cols+1)*(rows+1) control points, row-major: index = row*(cols+1)+col. Bind `warp:<id>.offsets` to move points; children (parts / warps) inside the rect are bilinearly deformed."
);
var shapeCommon = {
  detail: z.number().positive().optional().describe("Max triangle edge length in px. Smaller = denser mesh = smoother deformation. Default: none (minimal mesh).")
};
var EllipseShapeSchema = z.strictObject({
  type: z.literal("ellipse"),
  cx: z.number(),
  cy: z.number(),
  rx: z.number().min(0),
  ry: z.number().min(0),
  rotation: z.number().default(0).describe("Degrees, clockwise."),
  segments: z.number().int().min(3).max(512).optional().describe("Outline segments. Default: auto from size."),
  ...shapeCommon
});
var RectShapeSchema = z.strictObject({
  type: z.literal("rect"),
  x: z.number(),
  y: z.number(),
  w: z.number().min(0),
  h: z.number().min(0),
  radius: z.number().min(0).default(0).describe("Corner radius."),
  ...shapeCommon
});
var PolygonShapeSchema = z.strictObject({
  type: z.literal("polygon"),
  points: PointListSchema.describe("Closed outline [x0,y0,x1,y1,...] (at least 3 points, no self-intersections)."),
  ...shapeCommon
});
var PathShapeSchema = z.strictObject({
  type: z.literal("path"),
  d: z.string().describe(
    "SVG path data. Supported: M L H V C S Q T A Z (absolute and relative). Each closed subpath is filled independently (no holes). Open subpaths are closed implicitly for fill."
  ),
  tolerance: z.number().positive().default(0.5).describe(
    "Curve flattening tolerance in px (max distance between a curve and its polyline). Independently, no flattened curve/arc segment turns more than about 15\xB0, so small curves stay round."
  ),
  ...shapeCommon
});
var MeshShapeSchema = z.strictObject({
  type: z.literal("mesh"),
  vertices: PointListSchema.describe("Vertex positions [x0,y0,...] in setup space."),
  triangles: z.array(z.number().int().min(0)).describe("Triangle vertex indices, 3 per triangle."),
  uvs: PointListSchema.optional().describe("Texture coordinates 0..1 per vertex (requires `texture`)."),
  texture: IdSchema.optional().describe("Texture id sampled with `uvs`.")
});
var ImageShapeSchema = z.strictObject({
  type: z.literal("image"),
  texture: IdSchema,
  x: z.number().describe("Left edge in setup space."),
  y: z.number().describe("Top edge in setup space."),
  w: z.number().positive().optional().describe("Width in px. Default: texture/crop width."),
  h: z.number().positive().optional().describe("Height in px. Default: texture/crop height."),
  crop: z.tuple([z.number(), z.number(), z.number().positive(), z.number().positive()]).optional().describe("[sx, sy, sw, sh] sub-rectangle of the texture in texture pixels."),
  cols: z.number().int().min(1).max(64).default(1).describe("Grid mesh columns (more = smoother deformation)."),
  rows: z.number().int().min(1).max(64).default(1).describe("Grid mesh rows.")
});
var ShapeSchema = z.discriminatedUnion("type", [
  EllipseShapeSchema,
  RectShapeSchema,
  PolygonShapeSchema,
  PathShapeSchema,
  MeshShapeSchema,
  ImageShapeSchema
]).describe("Geometry of a part in setup space. Numeric fields, `points`, `vertices` and `d` are bindable/animatable.");
var GradientStopSchema = z.tuple([z.number().min(0).max(1), ColorSchema]).describe("[offset 0..1, color]");
var FillSchema = z.union([
  ColorSchema,
  z.strictObject({ type: z.literal("solid"), color: ColorSchema }),
  z.strictObject({
    type: z.literal("linear"),
    from: Vec2Schema,
    to: Vec2Schema,
    stops: z.array(GradientStopSchema).min(1)
  }),
  z.strictObject({
    type: z.literal("radial"),
    center: Vec2Schema,
    radius: z.number().positive(),
    stops: z.array(GradientStopSchema).min(1)
  })
]).describe(
  "Fill paint. A color string is shorthand for solid. Gradients are in setup space and are evaluated per vertex (use `detail` for smooth multi-stop gradients)."
);
var StrokeSchema = z.strictObject({
  color: ColorSchema,
  width: z.number().min(0),
  join: z.enum(["round", "miter", "bevel"]).default("round"),
  align: z.enum(["center", "inside", "outside"]).default("center")
}).describe("Outline drawn on top of the fill.");
var BlendModeSchema = z.enum(["normal", "add", "multiply", "screen"]);
var SkinSchema = z.strictObject({
  bones: z.array(IdSchema).min(1).describe("Influencing bones."),
  weights: z.union([z.literal("auto"), z.array(z.array(z.number()))]).default("auto").describe(
    '"auto" = computed from distance to each bone segment in the setup pose. Or explicit per-vertex weight rows [[w_bone0, w_bone1, ...], ...] (mesh shapes only; one row per vertex).'
  ),
  falloff: z.number().positive().default(2).describe("Auto weights: inverse-distance exponent. Higher = sharper.")
}).describe("Linear blend skinning. The part deforms with several bones. Incompatible with `parent`.");
var PartSchema = z.strictObject({
  id: IdSchema,
  parent: IdSchema.optional().describe("Bone id or warp id. Omit for model space."),
  shape: ShapeSchema,
  fill: FillSchema.optional().describe('Default: "#ffffff" (so image shapes show the texture unchanged).'),
  stroke: StrokeSchema.optional(),
  opacity: z.number().min(0).max(1).default(1),
  tint: ColorSchema.default("#ffffff").describe("Color multiplied with fill and stroke."),
  blend: BlendModeSchema.default("normal"),
  visible: z.boolean().default(true).describe("Static visibility. Use opacity bindings for animated show/hide."),
  z: z.number().default(0).describe("Draw order key: lower draws first. Ties keep array order."),
  mask: z.array(IdSchema).optional().describe("Clip this part to the union coverage of these parts (e.g. iris clipped by eye white)."),
  maskInvert: z.boolean().default(false).describe("Invert the mask: draw only outside the mask parts."),
  skin: SkinSchema.optional(),
  tags: z.array(z.string()).optional().describe("Free-form labels for grouping/search."),
  description: z.string().optional()
}).describe("A drawable. Parts are drawn in order of (z, array index).");
var SparsePointsSchema = z.record(z.string().regex(/^\d+$/), z.tuple([z.number(), z.number()])).describe('Sparse point list: {"<pointIndex>": [x, y]}. Unlisted points keep their setup value.');
var ValueSchema = z.union([z.number(), z.array(z.number()), z.string(), z.boolean(), SparsePointsSchema]).describe(
  'A property value: number, point list [x0,y0,...], sparse point map {"3":[x,y]}, color string, SVG path string (same command structure as the setup path) or boolean.'
);
var BindingKeySchema = z.strictObject({
  at: z.array(z.number()).min(1).describe("Parameter values, one per entry in `params`."),
  value: ValueSchema.describe("Absolute property value at this keyform (warp offsets are offsets from rest).")
});
var BindingSchema = z.strictObject({
  id: IdSchema.optional(),
  target: z.string().describe('Property address, e.g. "bone:head.rotation", "warp:face.offsets", "part:mouth.shape.ry", "part:eyeL.opacity".'),
  params: z.array(IdSchema).min(1).max(3).describe("Driving parameters (1 to 3)."),
  keys: z.array(BindingKeySchema).min(1).describe("Keyforms. Must form a full grid over the distinct `at` values of each parameter."),
  interpolation: z.enum(["linear", "step"]).default("linear"),
  description: z.string().optional()
}).describe(
  "Maps parameter values to a property value by multilinear interpolation over a keyform grid (clamped outside the grid). Several bindings on one property add their deltas from the setup value."
);
var EaseSchema = z.union([
  z.enum([
    "linear",
    "step",
    "inSine",
    "outSine",
    "inOutSine",
    "inQuad",
    "outQuad",
    "inOutQuad",
    "inCubic",
    "outCubic",
    "inOutCubic",
    "inBack",
    "outBack",
    "inOutBack",
    "outElastic",
    "outBounce",
    "smooth"
  ]),
  z.tuple([z.number(), z.number(), z.number(), z.number()]).describe("cubic-bezier(x1, y1, x2, y2)")
]).describe(
  'Easing from this key to the next key. "smooth" = Catmull-Rom curve through the neighbouring keys (automatic tangents from the previous and next key; in a looping animation whose track has keys at t=0 and t=duration the tangents wrap around the loop, so a cycle such as a walk has no velocity jump at the seam).'
);
var KeySchema = z.strictObject({
  t: z.number().min(0).describe("Time in seconds."),
  v: ValueSchema,
  ease: EaseSchema.default("linear")
});
var TrackSchema = z.strictObject({
  target: z.string().describe('"param:<id>" (preferred: animate parameters) or any property address like "bone:arm.rotation".'),
  keys: z.array(KeySchema).min(1),
  offset: z.number().default(0).describe(
    "Time shift in seconds: the track is sampled at (t - offset). In looping animations the curve wraps around the duration, so the opposite leg of a walk can reuse the same keys with offset = duration / 2."
  )
}).describe("Keyframes for one property. Values are absolute (same meaning as binding values).");
var AnimationEventSchema = z.strictObject({
  t: z.number().min(0),
  name: z.string().min(1),
  data: z.unknown().optional()
});
var AnimationSchema = z.strictObject({
  id: IdSchema,
  duration: z.number().positive().describe("Seconds."),
  loop: z.boolean().default(true),
  tracks: z.array(TrackSchema).default([]),
  events: z.array(AnimationEventSchema).optional(),
  description: z.string().optional()
}).describe("A timeline of tracks. Several animations can be layered with weights at playback.");
var IkSchema = z.strictObject({
  id: IdSchema,
  bones: z.array(IdSchema).min(1).max(2).describe("1 bone (aim) or 2 bones [parent, child] (two-bone IK). The child must be a direct child of the parent."),
  target: IdSchema.describe("Bone whose world position is the goal."),
  mix: z.number().min(0).max(1).default(1),
  bendPositive: z.boolean().default(true).describe("Two-bone IK bend direction (true = clockwise elbow)."),
  stretch: z.boolean().default(false).describe(
    'When the target is out of reach, scale the chain bones along their length (local scaleX) so the tip still reaches it (Spine "stretch"). Works for one-bone IK too.'
  ),
  softness: z.number().min(0).default(0).describe(
    'Two-bone IK only: px. Targets farther than (reach - softness) are pulled in along a smooth curve, so the chain straightens only at reach + softness instead of snapping straight at reach (Spine "softness"). With stretch, the chain stretches smoothly from reach - softness on and the tip always reaches. Typical: 5-15% of the reach.'
  )
}).describe("Inverse kinematics: rotates bones so the chain tip reaches the target bone.");
var PhysicsInputSchema = z.strictObject({
  param: IdSchema,
  type: z.enum(["x", "y", "angle"]).describe("x/y: moves the pendulum pivot by value*weight px. angle: rotates the pivot by value*weight degrees."),
  weight: z.number().default(1)
});
var PhysicsOutputSchema = z.strictObject({
  param: IdSchema,
  type: z.enum(["angle", "x", "y"]).default("angle").describe("angle: swing angle of the segment (degrees, clockwise from rest). x/y: tip offset from rest in px."),
  segment: z.number().int().min(-1).default(-1).describe("Chain segment index (-1 = last)."),
  scale: z.number().default(1).describe("Output multiplier before clamping to the parameter range.")
});
var PhysicsSchema = z.strictObject({
  id: IdSchema,
  inputs: z.array(PhysicsInputSchema).min(1),
  outputs: z.array(PhysicsOutputSchema).min(1),
  segments: z.array(
    z.strictObject({
      length: z.number().positive().default(30).describe("Segment length in px."),
      mass: z.number().positive().default(1)
    })
  ).min(1).default([{ length: 30, mass: 1 }]).describe("Pendulum chain hanging from the pivot."),
  gravity: z.number().default(980).describe("Downward acceleration in px/s^2."),
  damping: z.number().min(0).max(1).default(0.1).describe("Velocity damping per step (0 = none, 1 = frozen)."),
  stiffness: z.number().min(0).default(0).describe("Spring pulling each segment back to its rest direction."),
  description: z.string().optional()
}).describe(
  "Live2D-style pendulum physics: input parameters shake a pendulum chain whose swing drives output parameters. Simulated at a fixed 60 Hz from t=0."
);
var MetaSchema = z.strictObject({
  name: z.string().min(1),
  width: z.number().int().positive().describe("Canvas width in px."),
  height: z.number().int().positive().describe("Canvas height in px."),
  background: ColorSchema.default("transparent"),
  fps: z.number().positive().default(30).describe("Default frame rate for exports."),
  description: z.string().optional(),
  author: z.string().optional()
});
var ModelSchema = z.strictObject({
  $schema: z.string().optional(),
  format: z.literal(FORMAT),
  version: z.literal(FORMAT_VERSION),
  meta: MetaSchema,
  parameters: z.array(ParameterSchema).default([]),
  textures: z.array(TextureSchema).default([]),
  bones: z.array(BoneSchema).default([]),
  warps: z.array(WarpSchema).default([]),
  parts: z.array(PartSchema).default([]),
  bindings: z.array(BindingSchema).default([]),
  ik: z.array(IkSchema).default([]),
  physics: z.array(PhysicsSchema).default([]),
  animations: z.array(AnimationSchema).default([])
}).describe("Rev2D model (.r2d.json).");

// src/core/format.ts
function formatModelJson(value, opts = {}) {
  const indent = opts.indent ?? 2;
  const width = opts.width ?? 100;
  const precision = opts.precision ?? 4;
  return write(value, 0) + "\n";
  function num6(n) {
    if (!Number.isFinite(n)) return "null";
    const r = Number(n.toFixed(precision));
    return Object.is(r, -0) ? "0" : String(r);
  }
  function prim(v) {
    if (v === null) return "null";
    if (typeof v === "number") return num6(v);
    if (typeof v === "string" || typeof v === "boolean") return JSON.stringify(v);
    return null;
  }
  function write(v, depth) {
    const p = prim(v);
    if (p !== null) return p;
    const pad = " ".repeat((depth + 1) * indent);
    const end = " ".repeat(depth * indent);
    if (Array.isArray(v)) {
      if (v.length === 0) return "[]";
      const prims = v.map(prim);
      if (prims.every((s) => s !== null)) {
        const oneLine2 = `[${prims.join(", ")}]`;
        if (oneLine2.length + depth * indent <= width) return oneLine2;
        const step = v.length % 2 === 0 && v.every((x) => typeof x === "number") ? 2 : 1;
        const lines2 = [];
        let line = "";
        for (let i = 0; i < prims.length; i += step) {
          const chunk = prims.slice(i, i + step).join(", ");
          if (line && pad.length + line.length + chunk.length + 2 > width) {
            lines2.push(line + ",");
            line = chunk;
          } else {
            line = line ? `${line}, ${chunk}` : chunk;
          }
        }
        lines2.push(line);
        return `[
${lines2.map((l) => pad + l).join("\n")}
${end}]`;
      }
      const items = v.map((x) => write(x, depth + 1));
      return `[
${items.map((s) => pad + s).join(",\n")}
${end}]`;
    }
    if (typeof v === "object") {
      const entries = Object.entries(v).filter(([, x]) => x !== void 0);
      if (entries.length === 0) return "{}";
      const compact = tryCompactObject(entries);
      if (compact && compact.length + depth * indent <= width) return compact;
      const body = entries.map(([k, x]) => `${pad}${JSON.stringify(k)}: ${write(x, depth + 1)}`);
      return `{
${body.join(",\n")}
${end}}`;
    }
    return "null";
  }
  function tryCompactObject(entries) {
    const parts = [];
    for (const [k, x] of entries) {
      let s = prim(x);
      if (s === null && Array.isArray(x) && x.length <= 8) {
        const ps = x.map(prim);
        if (ps.every((q3) => q3 !== null)) s = `[${ps.join(", ")}]`;
      }
      if (s === null) return null;
      parts.push(`${JSON.stringify(k)}: ${s}`);
    }
    return `{ ${parts.join(", ")} }`;
  }
}

// src/core/validate/diagnostics.ts
function toPointer(path3) {
  let out = "";
  for (const seg of path3) out += "/" + String(seg).replace(/~/g, "~0").replace(/\//g, "~1");
  return out;
}
function valueAt(root, path3) {
  let value = root;
  for (const seg of path3) value = ownValue(value, seg);
  return value;
}
function ownValue(container, key) {
  if (container === null || typeof container !== "object" || !Object.hasOwn(container, key)) return void 0;
  return container[key];
}
function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
var DiagnosticSink = class {
  items = [];
  add(severity, code, path3, message, hint) {
    const d = { severity, code, message, path: typeof path3 === "string" ? path3 : toPointer(path3) };
    if (hint) d.hint = hint;
    this.items.push(d);
  }
  error(code, path3, message, hint) {
    this.add("error", code, path3, message, hint);
  }
  warning(code, path3, message, hint) {
    this.add("warning", code, path3, message, hint);
  }
  info(code, path3, message, hint) {
    this.add("info", code, path3, message, hint);
  }
};

// src/core/validate/text.ts
function q(s) {
  return JSON.stringify(s);
}
function formatList(items, max = 12) {
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")}, \u2026 (+${items.length - max} more)`;
}
function formatQuotedList(items, max = 12) {
  const shown2 = items.slice(0, max).map(q).join(", ");
  return items.length <= max ? shown2 : `${shown2}, \u2026 (+${items.length - max} more)`;
}
var SYNONYMS = {
  circle: "ellipse",
  oval: "ellipse",
  rectangle: "rect",
  square: "rect",
  box: "rect",
  roundrect: "rect",
  poly: "polygon",
  triangle: "polygon",
  svg: "path",
  svgpath: "path",
  bezier: "path",
  curve: "path",
  sprite: "image",
  bitmap: "image",
  picture: "image",
  img: "image",
  texture: "image",
  gradient: "linear",
  lineargradient: "linear",
  radialgradient: "radial",
  ease: "inOutSine",
  easein: "inSine",
  easeout: "outSine",
  easeinout: "inOutSine",
  hold: "step",
  constant: "step",
  catmullrom: "smooth",
  catmull: "smooth",
  spline: "smooth",
  autotangent: "smooth",
  additive: "add",
  multiplicative: "multiply"
};
function normalizeWord(s) {
  return s.toLowerCase().replace(/[-_\s]/g, "");
}
function camel(s) {
  const parts = s.split(/[-_\s]+/).filter(Boolean);
  return parts.map((p, i) => i === 0 ? p[0].toLowerCase() + p.slice(1) : p[0].toUpperCase() + p.slice(1)).join("");
}
var rowPrev = new Int32Array(64);
var rowCur = new Int32Array(64);
function boundedDistance(a, b, limit) {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > limit) return Infinity;
  if (rowPrev.length < m + 2) {
    rowPrev = new Int32Array(2 * (m + 2));
    rowCur = new Int32Array(2 * (m + 2));
  }
  const out = limit + 1;
  let prev = rowPrev;
  let cur = rowCur;
  for (let j = 0; j <= m + 1; j++) prev[j] = Math.min(j, out);
  for (let i = 1; i <= n; i++) {
    const lo = Math.max(1, i - limit);
    const hi = Math.min(m, i + limit);
    cur[lo - 1] = lo === 1 ? Math.min(i, out) : out;
    let rowMin = cur[lo - 1];
    const ca = a.charCodeAt(i - 1);
    for (let j = lo; j <= hi; j++) {
      let d = prev[j - 1] + (ca === b.charCodeAt(j - 1) ? 0 : 1);
      if (prev[j] + 1 < d) d = prev[j] + 1;
      if (cur[j - 1] + 1 < d) d = cur[j - 1] + 1;
      if (d > out) d = out;
      cur[j] = d;
      if (d < rowMin) rowMin = d;
    }
    cur[hi + 1] = out;
    if (rowMin > limit) return Infinity;
    const done = cur;
    cur = prev;
    prev = done;
  }
  return prev[m] <= limit ? prev[m] : Infinity;
}
function closest(got, options) {
  const g = got.toLowerCase();
  let best = null;
  let bestD = Infinity;
  for (const o of options) {
    const longest = Math.max(got.length, o.length);
    const limit = Math.min(Math.max(2, Math.floor(longest / 3)), longest - 1, bestD - 1);
    if (limit < 0 || Math.abs(got.length - o.length) > limit) continue;
    const d = boundedDistance(g, o.toLowerCase(), limit);
    if (d <= limit) {
      best = o;
      bestD = d;
      if (d === 0) break;
    }
  }
  return best;
}
function didYouMean(got, options) {
  const word = normalizeWord(got);
  if (Object.hasOwn(SYNONYMS, word) && options.includes(SYNONYMS[word])) return `did you mean ${q(SYNONYMS[word])}?`;
  const ease = /^ease[-_\s]?(.+)$/i.exec(got);
  if (ease) {
    const name = camel(ease[1]);
    if (options.includes(name)) return `did you mean ${q(name)}?`;
  }
  const match = closest(got, options);
  return match === null ? null : `did you mean ${q(match)}?`;
}
var KEY_ALIASES = {
  time: ["t"],
  value: ["v"],
  val: ["v", "value"],
  v: ["value"],
  name: ["id"],
  easing: ["ease"],
  keyframes: ["keys"],
  frames: ["keys"],
  parameter: ["param", "params"],
  parameters: ["params", "param"],
  rotate: ["rotation"],
  angle: ["rotation"],
  width: ["w"],
  height: ["h"],
  color: ["fill", "background"],
  alpha: ["opacity"],
  zindex: ["z"],
  points: ["vertices"],
  vertices: ["points"],
  indices: ["triangles"],
  path: ["d"],
  data: ["d"],
  length: ["duration"],
  bone: ["bones", "parent"]
};
function keyAlias(got, allowed) {
  const word = normalizeWord(got);
  return Object.hasOwn(KEY_ALIASES, word) ? KEY_ALIASES[word].find((a) => allowed.includes(a)) ?? null : null;
}
function suggestKey(got, allowed) {
  return keyAlias(got, allowed) ?? closest(got, allowed);
}
function optionsHint(got, options, noun = "valid") {
  const dym = didYouMean(got, options);
  const list = `${noun}: ${formatList([...options])}`;
  return dym ? `${dym} (${list})` : list;
}
function referenceHint(got, known, kindPlural) {
  const dym = didYouMean(got, known);
  if (dym) return dym;
  return known.length ? `known ${kindPlural}: ${formatQuotedList(known, 10)}` : `no ${kindPlural} are defined`;
}
function compactJson(v) {
  if (Array.isArray(v)) return `[${v.map(compactJson).join(", ")}]`;
  if (v !== null && typeof v === "object") {
    const entries = Object.entries(v);
    if (entries.length === 0) return "{}";
    return `{ ${entries.map(([k, x]) => `${q(k)}: ${compactJson(x)}`).join(", ")} }`;
  }
  return JSON.stringify(v) ?? String(v);
}
function describeJson(v) {
  if (v === void 0) return "nothing";
  if (v === null) return "null";
  if (Array.isArray(v)) return `array (${v.length} item${v.length === 1 ? "" : "s"})`;
  switch (typeof v) {
    case "string":
      return `string ${q(v.length > 40 ? v.slice(0, 40) + "\u2026" : v)}`;
    case "number":
    case "boolean":
      return `${typeof v} ${String(v)}`;
    case "object":
      return "object";
    default:
      return typeof v;
  }
}

// src/core/validate/jsonc.ts
function parseJsonc(text) {
  const parser = new Parser(text);
  try {
    const value = parser.parseDocument();
    return { ok: true, value, warnings: parser.warnings.items };
  } catch (e) {
    if (!(e instanceof JsoncSyntaxError)) throw e;
    const { line, column } = lineColumn(text, e.offset);
    return {
      ok: false,
      error: {
        severity: "error",
        code: "json-syntax",
        message: `line ${line}, column ${column}: ${e.message}`,
        path: e.pointer,
        hint: excerpt(text, e.offset)
      }
    };
  }
}
var JsoncSyntaxError = class extends Error {
  constructor(message, offset, pointer) {
    super(message);
    this.offset = offset;
    this.pointer = pointer;
  }
  offset;
  pointer;
};
var MAX_DEPTH = 512;
var WORD = /[A-Za-z_$][\w$]*/y;
var NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
var NUMBER_LIKE = /[-+\w.]+/y;
var ESCAPES = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "	" };
var BAD_WORDS = {
  True: "use lowercase true",
  False: "use lowercase false",
  None: "use null (or omit the field)",
  undefined: "undefined is not JSON; use null or omit the field",
  NaN: "NaN is not valid JSON; use a finite number",
  Infinity: "Infinity is not valid JSON; use a finite number"
};
var Parser = class {
  constructor(text) {
    this.text = text;
  }
  text;
  pos = 0;
  /** Keys / indices of the containers being parsed; its length is the nesting depth. */
  path = [];
  warnings = new DiagnosticSink();
  parseDocument() {
    this.skip();
    if (this.pos >= this.text.length) this.fail("the document is empty (expected a JSON object)");
    const value = this.parseValue();
    this.skip();
    if (this.pos < this.text.length) this.fail(`unexpected ${this.describeAt(this.pos)} after the end of the document`);
    return value;
  }
  fail(message, offset = this.pos) {
    throw new JsoncSyntaxError(message, offset, toPointer(this.path));
  }
  failUnclosed(kind, start) {
    const { line, column } = lineColumn(this.text, start);
    this.fail(`unexpected end of input: the ${kind} opened at line ${line}, column ${column} is never closed`, this.text.length);
  }
  describeAt(offset) {
    const c = this.text[offset];
    return c === void 0 ? "end of input" : q(c);
  }
  /** Skip whitespace and comments. */
  skip() {
    const t = this.text;
    while (this.pos < t.length) {
      const c = t[this.pos];
      if (c === " " || c === "	" || c === "\n" || c === "\r") {
        this.pos++;
      } else if (c === "/" && t[this.pos + 1] === "/") {
        this.pos = lineEnd(t, this.pos + 2);
      } else if (c === "/" && t[this.pos + 1] === "*") {
        const end = t.indexOf("*/", this.pos + 2);
        if (end < 0) this.fail("unterminated /* comment");
        this.pos = end + 2;
      } else {
        return;
      }
    }
  }
  parseValue() {
    const c = this.text[this.pos];
    if (c === "{" || c === "[") {
      if (this.path.length >= MAX_DEPTH) this.fail(`nesting is too deep (more than ${MAX_DEPTH} levels)`);
      return c === "{" ? this.parseObject() : this.parseArray();
    }
    if (c === '"') return this.parseString();
    if (c === "-" || c >= "0" && c <= "9") return this.parseNumber();
    if (c === void 0) this.fail("unexpected end of input (expected a value)");
    if (c === "'") this.fail('strings must use double quotes ("...")');
    if (c === "+") this.fail('numbers cannot start with "+"');
    if (c === ".") this.fail("numbers need a leading digit (e.g. 0.5)");
    WORD.lastIndex = this.pos;
    const word = WORD.exec(this.text)?.[0];
    if (word === "true" || word === "false" || word === "null") {
      this.pos += word.length;
      return word === "null" ? null : word === "true";
    }
    if (word !== void 0) this.fail(Object.hasOwn(BAD_WORDS, word) ? BAD_WORDS[word] : `unexpected word ${q(word)} (strings must be double-quoted)`);
    this.fail(`unexpected ${this.describeAt(this.pos)} (expected a value)`);
  }
  parseObject() {
    const t = this.text;
    const start = this.pos++;
    const obj = {};
    for (; ; ) {
      this.skip();
      const c = t[this.pos];
      if (c === "}") {
        this.pos++;
        return obj;
      }
      if (c === void 0) this.failUnclosed("object", start);
      if (c !== '"') {
        WORD.lastIndex = this.pos;
        const word = WORD.exec(t)?.[0];
        if (word !== void 0) this.fail(`property names must be double-quoted: ${q(word)}`);
        if (c === "'") this.fail('property names must use double quotes ("...")');
        this.fail(`unexpected ${q(c)} (expected a property name or "}")`);
      }
      const key = this.parseString();
      this.skip();
      if (t[this.pos] !== ":") {
        if (this.pos >= t.length) this.failUnclosed("object", start);
        this.fail(`expected ":" after property name ${q(key)}, got ${this.describeAt(this.pos)}`);
      }
      this.pos++;
      this.skip();
      this.path.push(key);
      const value = this.parseValue();
      if (Object.hasOwn(obj, key)) {
        this.warnings.warning("json-duplicate-key", this.path, `duplicate key ${q(key)}; the last value wins`, "remove one of the duplicates");
      }
      this.path.pop();
      Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
      const valueEnd = this.pos;
      this.skip();
      const sep = t[this.pos];
      if (sep === ",") {
        this.pos++;
        continue;
      }
      if (sep === "}") {
        this.pos++;
        return obj;
      }
      if (sep === void 0) this.failUnclosed("object", start);
      if (sep === '"') this.fail(`missing "," after the value of ${q(key)}`, valueEnd);
      this.fail(`expected "," or "}" after the value of ${q(key)}, got ${q(sep)}`);
    }
  }
  parseArray() {
    const t = this.text;
    const start = this.pos++;
    const arr = [];
    for (; ; ) {
      this.skip();
      const c = t[this.pos];
      if (c === "]") {
        this.pos++;
        return arr;
      }
      if (c === void 0) this.failUnclosed("array", start);
      if (c === ",") this.fail('unexpected "," (expected a value)');
      this.path.push(arr.length);
      arr.push(this.parseValue());
      this.path.pop();
      const valueEnd = this.pos;
      this.skip();
      const sep = t[this.pos];
      if (sep === ",") {
        this.pos++;
        continue;
      }
      if (sep === "]") {
        this.pos++;
        return arr;
      }
      if (sep === void 0) this.failUnclosed("array", start);
      if (/["{[\d-]/.test(sep)) this.fail(`missing "," after array item ${arr.length - 1}`, valueEnd);
      this.fail(`expected "," or "]" after array item ${arr.length - 1}, got ${q(sep)}`);
    }
  }
  parseString() {
    const t = this.text;
    const start = this.pos++;
    let out = "";
    let chunk = this.pos;
    for (; ; ) {
      if (this.pos >= t.length) this.fail('unterminated string (missing closing ")', start);
      const c = t.charCodeAt(this.pos);
      if (c === 34) {
        out += t.slice(chunk, this.pos++);
        return out;
      }
      if (c === 10 || c === 13) this.fail("unterminated string (strings cannot span lines; close it or use \\n)");
      if (c < 32) this.fail("control characters in strings must be escaped");
      if (c !== 92) {
        this.pos++;
        continue;
      }
      out += t.slice(chunk, this.pos);
      const e = t[this.pos + 1];
      if (e !== void 0 && Object.hasOwn(ESCAPES, e)) {
        out += ESCAPES[e];
        this.pos += 2;
      } else if (e === "u") {
        const hex = t.slice(this.pos + 2, this.pos + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.fail("invalid \\u escape (expected 4 hex digits)");
        out += String.fromCharCode(parseInt(hex, 16));
        this.pos += 6;
      } else {
        this.fail(`invalid escape "\\${e ?? ""}" (valid: \\" \\\\ \\/ \\b \\f \\n \\r \\t \\uXXXX)`);
      }
      chunk = this.pos;
    }
  }
  parseNumber() {
    NUMBER.lastIndex = this.pos;
    const m = NUMBER.exec(this.text)?.[0];
    const end = this.pos + (m?.length ?? 0);
    if (m === void 0 || /[\w.]/.test(this.text[end] ?? "")) {
      NUMBER_LIKE.lastIndex = this.pos;
      this.fail(`invalid number ${q(NUMBER_LIKE.exec(this.text)?.[0] ?? this.text[this.pos])}`);
    }
    this.pos = end;
    return Number(m);
  }
};
function lineEnd(text, from) {
  for (let i = from; i < text.length; i++) if (text[i] === "\n" || text[i] === "\r") return i;
  return text.length;
}
function lineColumn(text, offset) {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < offset && i < text.length; i++) {
    const c = text[i];
    if (c === "\n" || c === "\r" && text[i + 1] !== "\n") {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, column: offset - lineStart + 1 };
}
var EXCERPT_WIDTH = 100;
function excerpt(text, offset) {
  const { line, column } = lineColumn(text, offset);
  const lineStart = offset - (column - 1);
  const full = text.slice(lineStart, lineEnd(text, lineStart)).replace(/\t/g, " ");
  let snippet = full;
  let caret = column - 1;
  if (full.length > EXCERPT_WIDTH) {
    const from = Math.max(0, Math.min(caret - EXCERPT_WIDTH / 2, full.length - EXCERPT_WIDTH));
    const to = from + EXCERPT_WIDTH;
    snippet = (from > 0 ? "\u2026" : "") + full.slice(from, to) + (to < full.length ? "\u2026" : "");
    caret = caret - from + (from > 0 ? 1 : 0);
  }
  const gutter = String(line);
  return `${gutter} | ${snippet}
${" ".repeat(gutter.length)} | ${" ".repeat(caret)}^`;
}

// src/core/color.ts
var NAMED = {
  transparent: "#00000000",
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  lime: "#00ff00",
  blue: "#0000ff",
  yellow: "#ffff00",
  cyan: "#00ffff",
  magenta: "#ff00ff",
  gray: "#808080",
  grey: "#808080",
  orange: "#ffa500",
  pink: "#ffc0cb",
  purple: "#800080",
  brown: "#a52a2a",
  navy: "#000080",
  teal: "#008080",
  silver: "#c0c0c0",
  maroon: "#800000",
  olive: "#808000"
};
function parseColor(input) {
  const s = input.trim().toLowerCase();
  const named = NAMED[s];
  if (named) return parseColor(named);
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (!/^[0-9a-f]+$/.test(hex)) return null;
    if (hex.length === 3 || hex.length === 4) {
      const v = [...hex].map((ch) => parseInt(ch + ch, 16) / 255);
      return [v[0], v[1], v[2], hex.length === 4 ? v[3] : 1];
    }
    if (hex.length === 6 || hex.length === 8) {
      const v = [];
      for (let i = 0; i < hex.length; i += 2) v.push(parseInt(hex.slice(i, i + 2), 16) / 255);
      return [v[0], v[1], v[2], hex.length === 8 ? v[3] : 1];
    }
    return null;
  }
  const m = /^rgba?\(\s*([^)]*)\)$/.exec(s);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const nums2 = parts.map((p, i) => {
      if (p.endsWith("%")) return parseFloat(p) / 100 * (i < 3 ? 255 : 1);
      return parseFloat(p);
    });
    if (nums2.some((n) => !Number.isFinite(n))) return null;
    return [
      clamp01(nums2[0] / 255),
      clamp01(nums2[1] / 255),
      clamp01(nums2[2] / 255),
      nums2.length === 4 ? clamp01(nums2[3]) : 1
    ];
  }
  return null;
}
function color(input) {
  const c = parseColor(input);
  if (!c) throw new Error(`invalid color "${input}"`);
  return c;
}
function formatColor(c) {
  const h = (v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0");
  const base = `#${h(c[0])}${h(c[1])}${h(c[2])}`;
  return c[3] >= 0.999 ? base : base + h(c[3]);
}
function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// src/core/path.ts
var ARG_COUNT = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0
};
var PathSyntaxError = class extends Error {
};
function parsePath(d) {
  const commands = [];
  const nums2 = [];
  const counts = [];
  let i = 0;
  const n = d.length;
  let cmd = null;
  const skipSep = () => {
    while (i < n && /[\s,]/.test(d[i])) i++;
  };
  const readNumber = () => {
    skipSep();
    const m = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(d.slice(i));
    if (!m) throw new PathSyntaxError(`expected number at offset ${i} in path "${d.slice(0, 60)}"`);
    i += m[0].length;
    const v = parseFloat(m[0]);
    if (!Number.isFinite(v)) throw new PathSyntaxError(`number "${m[0]}" is too large at offset ${i - m[0].length} (path numbers must be finite)`);
    return v;
  };
  const readFlag = () => {
    skipSep();
    const ch = d[i];
    if (ch !== "0" && ch !== "1") throw new PathSyntaxError(`expected arc flag 0/1 at offset ${i}`);
    i++;
    return ch === "1" ? 1 : 0;
  };
  while (true) {
    skipSep();
    if (i >= n) break;
    const ch = d[i];
    if (/[a-zA-Z]/.test(ch)) {
      if (!(ch.toUpperCase() in ARG_COUNT)) throw new PathSyntaxError(`unsupported path command "${ch}" at offset ${i}`);
      cmd = ch;
      i++;
    } else if (cmd === null) {
      throw new PathSyntaxError(`path must start with a command (M), got "${ch}"`);
    } else if (cmd === "Z" || cmd === "z") {
      throw new PathSyntaxError(`unexpected number after Z at offset ${i}`);
    } else if (cmd === "M") {
      cmd = "L";
    } else if (cmd === "m") {
      cmd = "l";
    }
    const upper = cmd.toUpperCase();
    const argc = ARG_COUNT[upper];
    commands.push(cmd);
    counts.push(argc);
    for (let k = 0; k < argc; k++) {
      if (upper === "A" && (k === 3 || k === 4)) nums2.push(readFlag());
      else nums2.push(readNumber());
    }
  }
  if (commands.length === 0) throw new PathSyntaxError("empty path");
  if (commands[0].toUpperCase() !== "M") throw new PathSyntaxError("path must start with M/m");
  return { template: commands.map((c, k) => c + counts[k]).join(" "), commands, nums: nums2 };
}
function tryParsePath(d) {
  try {
    return parsePath(d);
  } catch {
    return null;
  }
}
function formatPath(p) {
  const out = [];
  let k = 0;
  for (const c of p.commands) {
    const argc = ARG_COUNT[c.toUpperCase()];
    const args = p.nums.slice(k, k + argc).map((v) => +v.toFixed(3));
    k += argc;
    out.push(argc ? `${c}${args.join(" ")}` : c);
  }
  return out.join(" ");
}
function pathArgCount(command) {
  return ARG_COUNT[command.toUpperCase()] ?? -1;
}

// src/core/address.ts
var KINDS = ["param", "bone", "warp", "part", "ik"];
var BONE_PROPS = ["x", "y", "rotation", "scaleX", "scaleY", "length"];
var WARP_PROPS = ["offsets"];
var PART_PROPS = ["opacity", "z", "tint", "visible", "fill", "stroke.color", "stroke.width"];
var IK_PROPS = ["mix"];
var SHAPE_FIELDS = {
  ellipse: { cx: "number", cy: "number", rx: "number", ry: "number", rotation: "number" },
  rect: { x: "number", y: "number", w: "number", h: "number", radius: "number" },
  polygon: { points: "points" },
  path: { d: "path" },
  mesh: { vertices: "points" },
  image: { x: "number", y: "number", w: "number", h: "number" }
};
var AddressError = class extends Error {
  constructor(message, hint) {
    super(message);
    this.hint = hint;
  }
  hint;
};
function parseAddress(s) {
  const colon = s.indexOf(":");
  if (colon < 0) throw new AddressError(`address "${s}" has no kind prefix`, `use "kind:id.prop", kinds: ${KINDS.join(", ")}`);
  const kind = s.slice(0, colon);
  if (!KINDS.includes(kind)) {
    throw new AddressError(`unknown address kind "${kind}"`, suggest(kind, KINDS) ?? `kinds: ${KINDS.join(", ")}`);
  }
  const rest = s.slice(colon + 1);
  const [id, ...prop] = rest.split(".");
  if (!id) throw new AddressError(`address "${s}" has an empty id`);
  if (kind === "param" && prop.length) throw new AddressError(`param addresses have no property: use "param:${id}"`);
  if (kind !== "param" && prop.length === 0) {
    throw new AddressError(`address "${s}" needs a property, e.g. "${kind}:${id}.${defaultProp(kind)}"`);
  }
  return { kind, id, prop };
}
function formatAddress(a) {
  return a.prop.length ? `${a.kind}:${a.id}.${a.prop.join(".")}` : `${a.kind}:${a.id}`;
}
function defaultProp(kind) {
  return kind === "bone" ? "rotation" : kind === "warp" ? "offsets" : kind === "part" ? "opacity" : "mix";
}
function resolveTarget(model, addr, opts = {}) {
  const address = typeof addr === "string" ? parseAddress(addr) : addr;
  const key = formatAddress(address);
  const prop = address.prop.join(".");
  const fail2 = (msg, options, got) => {
    throw new AddressError(msg, suggest(got, options) ?? (options.length ? `valid: ${options.join(", ")}` : void 0));
  };
  switch (address.kind) {
    case "param": {
      const p = model.parameters.find((q3) => q3.id === address.id);
      if (!p) fail2(`unknown parameter "${address.id}"`, model.parameters.map((q3) => q3.id), address.id);
      return { address, key, valueType: "number", setup: paramDefault(p) };
    }
    case "bone": {
      const b = model.bones.find((q3) => q3.id === address.id);
      if (!b) fail2(`unknown bone "${address.id}"`, model.bones.map((q3) => q3.id), address.id);
      if (!BONE_PROPS.includes(prop)) fail2(`bone has no property "${prop}"`, [...BONE_PROPS], prop);
      return { address, key, valueType: "number", setup: b[prop] };
    }
    case "warp": {
      const w = model.warps.find((q3) => q3.id === address.id);
      if (!w) fail2(`unknown warp "${address.id}"`, model.warps.map((q3) => q3.id), address.id);
      if (prop !== "offsets") fail2(`warp has no property "${prop}"`, [...WARP_PROPS], prop);
      const count = (w.cols + 1) * (w.rows + 1);
      return { address, key, valueType: "points", setup: new Array(count * 2).fill(0), pointCount: count };
    }
    case "ik": {
      const k = model.ik.find((q3) => q3.id === address.id);
      if (!k) fail2(`unknown ik constraint "${address.id}"`, model.ik.map((q3) => q3.id), address.id);
      if (prop !== "mix") fail2(`ik has no property "${prop}"`, [...IK_PROPS], prop);
      return { address, key, valueType: "number", setup: k.mix };
    }
    case "part": {
      const part = model.parts.find((q3) => q3.id === address.id);
      if (!part) fail2(`unknown part "${address.id}"`, model.parts.map((q3) => q3.id), address.id);
      const p = part;
      if (address.prop[0] === "shape") {
        const fields = SHAPE_FIELDS[p.shape.type];
        const field = address.prop.slice(1).join(".");
        const vt = fields[field];
        if (!vt) fail2(`${p.shape.type} shape has no bindable field "${field}"`, Object.keys(fields), field);
        const raw = p.shape[field];
        if (vt === "points") {
          const arr = raw.slice();
          return { address, key, valueType: "points", setup: arr, pointCount: arr.length / 2 };
        }
        if (vt === "path") {
          const pv = tryParsePath(raw);
          if (!pv) throw new AddressError(`part "${p.id}" has an invalid path`);
          return { address, key, valueType: "path", setup: pv };
        }
        const setup = raw ?? (p.shape.type === "image" ? imageSize(model, p.shape, field, opts) : void 0);
        return { address, key, valueType: "number", setup: setup ?? 0 };
      }
      switch (prop) {
        case "opacity":
          return { address, key, valueType: "number", setup: p.opacity };
        case "z":
          return { address, key, valueType: "number", setup: p.z };
        case "visible":
          return { address, key, valueType: "boolean", setup: p.visible ? 1 : 0 };
        case "tint":
          return { address, key, valueType: "color", setup: parseColor(p.tint) ?? [1, 1, 1, 1] };
        case "fill": {
          const f = p.fill ?? "#ffffff";
          const c = typeof f === "string" ? f : f.type === "solid" ? f.color : null;
          if (c === null) throw new AddressError(`part "${p.id}" fill is a gradient; only solid fills are bindable`);
          return { address, key, valueType: "color", setup: parseColor(c) ?? [1, 1, 1, 1] };
        }
        case "stroke.color":
        case "stroke.width": {
          if (!p.stroke) throw new AddressError(`part "${p.id}" has no stroke`, 'add a "stroke" object first');
          return prop === "stroke.color" ? { address, key, valueType: "color", setup: parseColor(p.stroke.color) ?? [0, 0, 0, 1] } : { address, key, valueType: "number", setup: p.stroke.width };
        }
      }
      return fail2(`part has no property "${prop}"`, [...PART_PROPS, ...Object.keys(SHAPE_FIELDS[p.shape.type]).map((f) => `shape.${f}`)], prop);
    }
  }
}
function imageSize(model, shape, field, opts) {
  if (field !== "w" && field !== "h") return void 0;
  if (shape.crop) return field === "w" ? shape.crop[2] : shape.crop[3];
  const id = shape.texture;
  const known = opts.textures && Object.hasOwn(opts.textures, id) ? opts.textures[id] : void 0;
  const texture = known ?? model.textures?.find((t) => t.id === id);
  return field === "w" ? texture?.width : texture?.height;
}
function paramDefault(p) {
  const d = p.default ?? 0;
  return Math.min(p.max, Math.max(p.min, d));
}
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[n];
}
function suggest(got, options) {
  let best = null;
  let bestD = Infinity;
  for (const o of options) {
    const d = levenshtein(got, o);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  if (best === null) return null;
  const limit = Math.max(2, Math.floor(Math.max(got.length, best.length) / 3));
  return bestD <= limit && bestD < Math.max(got.length, 1) ? `did you mean "${best}"?` : null;
}

// src/core/math.ts
var DEG = Math.PI / 180;
function identity() {
  return [1, 0, 0, 1, 0, 0];
}
function multiply(m, n) {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5]
  ];
}
function invert(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  if (Math.abs(det) < 1e-12) return identity();
  const id = 1 / det;
  return [
    m[3] * id,
    -m[1] * id,
    -m[2] * id,
    m[0] * id,
    (m[2] * m[5] - m[3] * m[4]) * id,
    (m[1] * m[4] - m[0] * m[5]) * id
  ];
}
function fromTRS(x, y, rotationDeg, sx, sy) {
  const r = rotationDeg * DEG;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [c * sx, s * sx, -s * sy, c * sy, x, y];
}
function apply(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}
function applyToPoints(m, pts, out) {
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const x = pts[i];
    const y = pts[i + 1];
    out[i] = m[0] * x + m[2] * y + m[4];
    out[i + 1] = m[1] * x + m[3] * y + m[5];
  }
}
function rotationOf(m) {
  return Math.atan2(m[1], m[0]) / DEG;
}
function scaleOf(m) {
  return [Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])];
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function wrapDeg(a) {
  let r = a % 360;
  if (r <= -180) r += 360;
  else if (r > 180) r -= 360;
  return r;
}

// src/core/validate/context.ts
var ID_SECTIONS = ["parameters", "textures", "bones", "warps", "parts", "bindings", "ik", "physics", "animations"];
var SINGULAR = {
  parameters: "parameter",
  textures: "texture",
  bones: "bone",
  warps: "warp",
  parts: "part",
  bindings: "binding",
  ik: "ik constraint",
  physics: "physics group",
  animations: "animation"
};
var UNKNOWN_CODE = {
  parameters: "unknown-parameter",
  textures: "unknown-texture",
  bones: "unknown-bone",
  parts: "unknown-part"
};
var SemanticContext = class {
  constructor(model) {
    this.model = model;
    this.ids = Object.fromEntries(
      ID_SECTIONS.map((section) => {
        const map = /* @__PURE__ */ new Map();
        model[section].forEach((item, i) => {
          if (item.id !== void 0 && !map.has(item.id)) map.set(item.id, i);
        });
        return [section, map];
      })
    );
    this.collectUsage();
  }
  model;
  sink = new DiagnosticSink();
  /** id -> index of its first definition, per section. */
  ids;
  /** Parts whose shape is invalid; binding/track targets on their shape fields are not checked further. */
  brokenShapes = /* @__PURE__ */ new Set();
  // Usage, collected once up front.
  /** Parameters listed in some binding's `params`. */
  boundParams = /* @__PURE__ */ new Set();
  physicsInputs = /* @__PURE__ */ new Set();
  /** Parameter id -> pointer of the first animation track driving it. */
  animatedParams = /* @__PURE__ */ new Map();
  /** Warps targeted by a binding or animation track. */
  drivenWarps = /* @__PURE__ */ new Set();
  usedTextures = /* @__PURE__ */ new Set();
  /** Ids referenced as `parent` by parts and warps. */
  parentRefs = /* @__PURE__ */ new Set();
  idLists = /* @__PURE__ */ new Map();
  /** Setup world matrices by bone id (null = unknown bone or parent cycle). */
  setupWorlds = /* @__PURE__ */ new Map();
  collectUsage() {
    const m = this.model;
    for (const b of m.bindings) {
      for (const p of b.params) this.boundParams.add(p);
      this.noteTarget(b.target);
    }
    for (const g of m.physics) for (const input of g.inputs) this.physicsInputs.add(input.param);
    m.animations.forEach(
      (a, i) => a.tracks.forEach((t, j) => {
        const address = this.noteTarget(t.target);
        if (address?.kind === "param" && !this.animatedParams.has(address.id)) {
          this.animatedParams.set(address.id, toPointer(["animations", i, "tracks", j]));
        }
      })
    );
    for (const part of m.parts) {
      if (part.parent !== void 0) this.parentRefs.add(part.parent);
      const shape = part.shape;
      if (shape.type === "image") this.usedTextures.add(shape.texture);
      else if (shape.type === "mesh" && shape.texture !== void 0) this.usedTextures.add(shape.texture);
    }
    for (const w of m.warps) if (w.parent !== void 0) this.parentRefs.add(w.parent);
  }
  /** Records warp usage for a target address; undefined when malformed (reported by the target checks). */
  noteTarget(target) {
    let address;
    try {
      address = parseAddress(target);
    } catch (e) {
      if (e instanceof AddressError) return void 0;
      throw e;
    }
    if (address.kind === "warp") this.drivenWarps.add(address.id);
    return address;
  }
  param(id) {
    const i = this.ids.parameters.get(id);
    return i === void 0 ? void 0 : this.model.parameters[i];
  }
  boneParent(id) {
    const i = this.ids.bones.get(id);
    return i === void 0 ? void 0 : this.model.bones[i].parent ?? void 0;
  }
  /** Ancestors of a bone, nearest first (stops at cycles and unknown parents). */
  boneAncestors(id) {
    const out = [];
    const seen = /* @__PURE__ */ new Set([id]);
    for (let p = this.boneParent(id); p !== void 0 && !seen.has(p) && this.ids.bones.has(p); p = this.boneParent(p)) {
      out.push(p);
      seen.add(p);
    }
    return out;
  }
  /**
   * Setup-pose world matrix of a bone (first definition of its id), or null when the bone is unknown or
   * its parent chain is broken (unknown parent, cycle).
   */
  boneSetupWorld(id) {
    const cached = this.setupWorlds.get(id);
    if (cached !== void 0) return cached;
    this.setupWorlds.set(id, null);
    const i = this.ids.bones.get(id);
    let world = null;
    if (i !== void 0) {
      const b = this.model.bones[i];
      const local = fromTRS(b.x, b.y, b.rotation, b.scaleX, b.scaleY);
      if (b.parent == null) world = local;
      else {
        const parent = this.boneSetupWorld(b.parent);
        world = parent ? multiply(parent, local) : null;
      }
    }
    this.setupWorlds.set(id, world);
    return world;
  }
  /** First section (in file order) that defines `id`. */
  sectionOf(id) {
    return ID_SECTIONS.find((s) => this.ids[s].has(id));
  }
  /** Ids defined in `section`, in file order (cached: unknown-reference hints compare against them). */
  idsOf(section) {
    let list = this.idLists.get(section);
    if (list === void 0) {
      list = [...this.ids[section].keys()];
      this.idLists.set(section, list);
    }
    return list;
  }
  /** Report an unknown reference unless `id` exists in `section`. Returns whether it exists. */
  checkRef(section, id, path3) {
    if (this.ids[section].has(id)) return true;
    this.sink.error(UNKNOWN_CODE[section], path3, `unknown ${SINGULAR[section]} ${q(id)}`, referenceHint(id, this.idsOf(section), section));
    return false;
  }
  /** duplicate-id for every item whose id was already defined earlier in its section. */
  checkDuplicateIds(section) {
    const first = this.ids[section];
    this.model[section].forEach((item, i) => {
      if (item.id === void 0) return;
      const j = first.get(item.id);
      if (j !== i) {
        this.sink.error(
          "duplicate-id",
          [section, i, "id"],
          `duplicate ${SINGULAR[section]} id ${q(item.id)}`,
          `already defined at ${toPointer([section, j])}; ids must be unique per kind`
        );
      }
    });
  }
};

// src/core/geometry/errors.ts
var GeometryError = class extends Error {
  name = "GeometryError";
};
function assertFinite(what, values) {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) throw new GeometryError(`${what} must be finite numbers (got ${values[i]} at index ${i})`);
  }
}

// src/core/geometry/primitives.ts
var REL_EPS = 1e-9;
function orient(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}
function orientTol(ax, ay, bx, by, cx, cy, eps) {
  const o = orient(ax, ay, bx, by, cx, cy);
  const longest2 = Math.max((bx - ax) ** 2 + (by - ay) ** 2, (cx - bx) ** 2 + (cy - by) ** 2, (ax - cx) ** 2 + (ay - cy) ** 2);
  return o * o <= eps * eps * longest2 ? 0 : o;
}
function signedArea(p) {
  const x0 = p[0];
  const y0 = p[1];
  let s = 0;
  for (let i = 2; i + 3 < p.length; i += 2) s += (p[i] - x0) * (p[i + 3] - y0) - (p[i + 2] - x0) * (p[i + 1] - y0);
  return s / 2;
}
function extentOf(p) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < p.length; i += 2) {
    if (p[i] < minX) minX = p[i];
    if (p[i] > maxX) maxX = p[i];
    if (p[i + 1] < minY) minY = p[i + 1];
    if (p[i + 1] > maxY) maxY = p[i + 1];
  }
  return p.length < 2 ? 1 : Math.max(1, maxX - minX, maxY - minY);
}
function dedupe(p, closed, eps) {
  const out = [];
  const eps2 = eps * eps;
  for (let i = 0; i + 1 < p.length; i += 2) {
    const m = out.length;
    if (m >= 2) {
      const dx = p[i] - out[m - 2];
      const dy = p[i + 1] - out[m - 1];
      if (dx * dx + dy * dy <= eps2) continue;
    }
    out.push(p[i], p[i + 1]);
  }
  while (closed && out.length >= 4) {
    const m = out.length;
    const dx = out[0] - out[m - 2];
    const dy = out[1] - out[m - 1];
    if (dx * dx + dy * dy > eps2) break;
    out.length = m - 2;
  }
  return out;
}
function cleanPolygon(p, eps) {
  const pts = dedupe(p, true, eps);
  const n = pts.length >> 1;
  if (n < 3) return [];
  const prev = new Int32Array(n);
  const next = new Int32Array(n);
  const alive = new Uint8Array(n).fill(1);
  const stack = [];
  for (let i2 = 0; i2 < n; i2++) {
    prev[i2] = i2 === 0 ? n - 1 : i2 - 1;
    next[i2] = i2 === n - 1 ? 0 : i2 + 1;
    stack.push(n - 1 - i2);
  }
  let count = n;
  while (stack.length > 0 && count >= 3) {
    const b = stack.pop();
    if (!alive[b]) continue;
    const a = prev[b];
    const c = next[b];
    const abx = pts[2 * b] - pts[2 * a];
    const aby = pts[2 * b + 1] - pts[2 * a + 1];
    const bcx = pts[2 * c] - pts[2 * b];
    const bcy = pts[2 * c + 1] - pts[2 * b + 1];
    const lab = Math.hypot(abx, aby);
    const lbc = Math.hypot(bcx, bcy);
    if (lab > eps && lbc > eps && Math.abs(abx * bcy - aby * bcx) > eps * (lab + lbc)) continue;
    alive[b] = 0;
    next[a] = c;
    prev[c] = a;
    count--;
    stack.push(c, a);
  }
  if (count < 3) return [];
  let start = 0;
  while (!alive[start]) start++;
  const out = [];
  let i = start;
  do {
    out.push(pts[2 * i], pts[2 * i + 1]);
    i = next[i];
  } while (i !== start);
  return out;
}
function subdivideEdges(p, closed, maxLen) {
  const n = p.length >> 1;
  const out = [];
  for (let i = 0; i < n; i++) {
    const x0 = p[2 * i];
    const y0 = p[2 * i + 1];
    out.push(x0, y0);
    if (!closed && i === n - 1) break;
    const j = i === n - 1 ? 0 : i + 1;
    const dx = p[2 * j] - x0;
    const dy = p[2 * j + 1] - y0;
    const k = Math.ceil(Math.hypot(dx, dy) / maxLen);
    for (let m = 1; m < k; m++) out.push(x0 + dx * m / k, y0 + dy * m / k);
  }
  return out;
}
function reversePoints(p) {
  const out = new Array(p.length);
  for (let i = 0, j = p.length - 2; j >= 0; i += 2, j -= 2) {
    out[i] = p[j];
    out[i + 1] = p[j + 1];
  }
  return out;
}
function arcSegments(radius, angle, tolerance, maxSegments, maxStepAngle = Infinity) {
  const step = Math.min(2 * Math.acos(1 - Math.min(tolerance / radius, 1)), maxStepAngle);
  return Math.min(maxSegments, Math.max(1, Math.ceil(Math.abs(angle) / step)));
}
function appendTriangles(target, src) {
  const base = target.positions.length >> 1;
  for (const v of src.positions) target.positions.push(v);
  for (const i of src.indices) target.indices.push(i + base);
}

// src/core/geometry/flatten.ts
var MAX_CURVE_SEGMENTS = 1024;
var MAX_SEGMENT_ANGLE_DEG = 15;
var MAX_SEGMENT_ANGLE = MAX_SEGMENT_ANGLE_DEG * Math.PI / 180;
function flattenPath(d, tolerance) {
  if (!(tolerance > 0) || !Number.isFinite(tolerance)) {
    throw new GeometryError(`path tolerance must be a positive number, got ${tolerance}`);
  }
  let path3;
  try {
    path3 = parsePath(d);
  } catch (e) {
    throw new GeometryError(`invalid path data: ${e.message}`, { cause: e });
  }
  const { commands, nums: nums2 } = path3;
  if (!nums2.every(Number.isFinite)) throw new GeometryError("invalid path data: numbers must be finite");
  const subpaths = [];
  let pts = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let ctrlX = 0;
  let ctrlY = 0;
  let prevCurve = null;
  let k = 0;
  const flush = (closed) => {
    const clean3 = dedupe(pts, closed, REL_EPS * extentOf(pts));
    if (clean3.length >= 4) subpaths.push({ points: clean3, closed });
    pts = [];
  };
  for (const cmd of commands) {
    const up = cmd.toUpperCase();
    const ox = cmd === up ? 0 : x;
    const oy = cmd === up ? 0 : y;
    const a = k;
    k += pathArgCount(cmd);
    if (up === "M") {
      flush(false);
      x = startX = ox + nums2[a];
      y = startY = oy + nums2[a + 1];
      pts.push(x, y);
      prevCurve = null;
      continue;
    }
    if (up === "Z") {
      flush(true);
      x = startX;
      y = startY;
      prevCurve = null;
      continue;
    }
    if (pts.length === 0) pts.push(x, y);
    let curve = null;
    switch (up) {
      case "L":
        x = ox + nums2[a];
        y = oy + nums2[a + 1];
        pts.push(x, y);
        break;
      case "H":
        x = ox + nums2[a];
        pts.push(x, y);
        break;
      case "V":
        y = oy + nums2[a];
        pts.push(x, y);
        break;
      case "C":
      case "S": {
        let i = a;
        let c1x = x;
        let c1y = y;
        if (up === "C") {
          c1x = ox + nums2[i++];
          c1y = oy + nums2[i++];
        } else if (prevCurve === "cubic") {
          c1x = 2 * x - ctrlX;
          c1y = 2 * y - ctrlY;
        }
        ctrlX = ox + nums2[i];
        ctrlY = oy + nums2[i + 1];
        const ex = ox + nums2[i + 2];
        const ey = oy + nums2[i + 3];
        cubicTo(pts, x, y, c1x, c1y, ctrlX, ctrlY, ex, ey, tolerance);
        x = ex;
        y = ey;
        curve = "cubic";
        break;
      }
      case "Q":
      case "T": {
        let i = a;
        if (up === "Q") {
          ctrlX = ox + nums2[i++];
          ctrlY = oy + nums2[i++];
        } else if (prevCurve === "quad") {
          ctrlX = 2 * x - ctrlX;
          ctrlY = 2 * y - ctrlY;
        } else {
          ctrlX = x;
          ctrlY = y;
        }
        const ex = ox + nums2[i];
        const ey = oy + nums2[i + 1];
        quadTo(pts, x, y, ctrlX, ctrlY, ex, ey, tolerance);
        x = ex;
        y = ey;
        curve = "quad";
        break;
      }
      case "A": {
        const ex = ox + nums2[a + 5];
        const ey = oy + nums2[a + 6];
        arcTo(pts, x, y, nums2[a], nums2[a + 1], nums2[a + 2], nums2[a + 3] !== 0, nums2[a + 4] !== 0, ex, ey, tolerance);
        x = ex;
        y = ey;
        break;
      }
    }
    prevCurve = curve;
  }
  flush(false);
  return subpaths;
}
function bezierSegments(scaledSecondDiff, tol) {
  return Math.min(MAX_CURVE_SEGMENTS, Math.max(1, Math.ceil(Math.sqrt(scaledSecondDiff / tol))));
}
var MAX_REFINE = 64;
var MAX_BISECT = 6;
var BISECT_SLACK = 1.1;
function turnBetween(ax, ay, bx, by) {
  if (ax === 0 && ay === 0 || bx === 0 && by === 0) return 0;
  return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
}
function pushCurve(out, n, at, ex, ey) {
  const p = [0, 0];
  const h = 1e-4 / n;
  const tangent = (t) => {
    at(Math.max(0, t - h), p);
    const x = p[0];
    const y = p[1];
    at(Math.min(1, t + h), p);
    return [p[0] - x, p[1] - y];
  };
  const emit = (t) => {
    if (t >= 1) return;
    at(t, p);
    out.push(p[0], p[1]);
  };
  const refine2 = (t0, t1, d02, d1, depth) => {
    if (depth < MAX_BISECT && turnBetween(d02[0], d02[1], d1[0], d1[1]) > MAX_SEGMENT_ANGLE * BISECT_SLACK) {
      const tm = (t0 + t1) / 2;
      const dm = tangent(tm);
      refine2(t0, tm, d02, dm, depth + 1);
      refine2(tm, t1, dm, d1, depth + 1);
    } else {
      emit(t1);
    }
  };
  let d0 = tangent(0);
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const d1 = tangent(t1);
    const k = Math.min(MAX_REFINE, Math.max(1, Math.ceil(turnBetween(d0[0], d0[1], d1[0], d1[1]) / MAX_SEGMENT_ANGLE - 1e-9)));
    let a = t0;
    let da = d0;
    for (let j = 1; j <= k; j++) {
      const b = j === k ? t1 : t0 + (t1 - t0) * j / k;
      const db = j === k ? d1 : tangent(b);
      refine2(a, b, da, db, 0);
      a = b;
      da = db;
    }
    d0 = d1;
  }
  out.push(ex, ey);
}
function cubicTo(out, x0, y0, x1, y1, x2, y2, x3, y3, tol) {
  const dd = Math.max(Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2), Math.hypot(x1 - 2 * x2 + x3, y1 - 2 * y2 + y3));
  const n = bezierSegments(0.75 * dd, tol);
  pushCurve(
    out,
    n,
    (t, p) => {
      const mt = 1 - t;
      const b0 = mt * mt * mt;
      const b1 = 3 * mt * mt * t;
      const b2 = 3 * mt * t * t;
      const b3 = t * t * t;
      p[0] = b0 * x0 + b1 * x1 + b2 * x2 + b3 * x3;
      p[1] = b0 * y0 + b1 * y1 + b2 * y2 + b3 * y3;
    },
    x3,
    y3
  );
}
function quadTo(out, x0, y0, x1, y1, x2, y2, tol) {
  const n = bezierSegments(0.25 * Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2), tol);
  pushCurve(
    out,
    n,
    (t, p) => {
      const mt = 1 - t;
      p[0] = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
      p[1] = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
    },
    x2,
    y2
  );
}
function arcTo(out, x1, y1, rxIn, ryIn, rotationDeg, largeArc, sweep, x2, y2, tol) {
  if (x1 === x2 && y1 === y2) return;
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    out.push(x2, y2);
    return;
  }
  const cos = Math.cos(rotationDeg * DEG);
  const sin = Math.sin(rotationDeg * DEG);
  const hx = (x1 - x2) / 2;
  const hy = (y1 - y2) / 2;
  const x1p = cos * hx + sin * hy;
  const y1p = -sin * hx + cos * hy;
  const lambda = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const den = rx2 * y1p * y1p + ry2 * x1p * x1p;
  let coef = Math.sqrt(Math.max(0, (rx2 * ry2 - den) / den));
  if (largeArc === sweep) coef = -coef;
  const cxp = coef * rx * y1p / ry;
  const cyp = -coef * ry * x1p / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;
  const theta1 = Math.atan2(uy, ux);
  let delta = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  else if (sweep && delta < 0) delta += 2 * Math.PI;
  const n = arcSegments(Math.max(rx, ry), delta, tol, MAX_CURVE_SEGMENTS, MAX_SEGMENT_ANGLE);
  pushCurve(
    out,
    n,
    (s, p) => {
      const t = theta1 + delta * s;
      const ex = rx * Math.cos(t);
      const ey = ry * Math.sin(t);
      p[0] = cos * ex - sin * ey + cx;
      p[1] = sin * ex + cos * ey + cy;
    },
    x2,
    y2
  );
}

// src/core/geometry/paint.ts
var DEFAULT_FILL = "#ffffff";
function paintColor(input, what) {
  const c = parseColor(input);
  if (!c) throw new GeometryError(`invalid ${what} "${input}" (use "#rrggbb", "#rrggbbaa", "rgba(r,g,b,a)" or a basic color name)`);
  return c;
}
function fillColors(fill, positions) {
  const paint = compilePaint(fill ?? DEFAULT_FILL);
  const n = positions.length >> 1;
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set(paint(positions[2 * i], positions[2 * i + 1]), 4 * i);
  return out;
}
function solidColors(color2, count) {
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) out.set(color2, 4 * i);
  return out;
}
function compilePaint(fill) {
  if (typeof fill === "string") return constant(paintColor(fill, "fill color"));
  switch (fill.type) {
    case "solid":
      return constant(paintColor(fill.color, "fill color"));
    case "linear": {
      const ramp = colorRamp(fill.stops);
      const [fx, fy] = fill.from;
      const dx = fill.to[0] - fx;
      const dy = fill.to[1] - fy;
      const len2 = dx * dx + dy * dy;
      if (!(len2 > 0)) return constant(ramp(1));
      return (x, y) => ramp(((x - fx) * dx + (y - fy) * dy) / len2);
    }
    case "radial": {
      const ramp = colorRamp(fill.stops);
      const [cx, cy] = fill.center;
      const r = fill.radius;
      if (!(r > 0)) return constant(ramp(1));
      return (x, y) => ramp(Math.hypot(x - cx, y - cy) / r);
    }
  }
}
function constant(c) {
  return () => c;
}
function colorRamp(stops) {
  if (stops.length === 0) throw new GeometryError("gradient needs at least one stop");
  const sorted = stops.map(([offset, c], index) => ({ offset, color: paintColor(c, "gradient stop color"), index })).sort((a, b) => a.offset - b.offset || a.index - b.index);
  const last = sorted[sorted.length - 1];
  return (tRaw) => {
    const t = clamp(tRaw, 0, 1);
    if (!(t > sorted[0].offset)) return sorted[0].color;
    for (let i = 1; i < sorted.length; i++) {
      const b = sorted[i];
      if (t <= b.offset) {
        const a = sorted[i - 1];
        return mixColor(a.color, b.color, (t - a.offset) / (b.offset - a.offset));
      }
    }
    return last.color;
  };
}

// src/core/geometry/shapes.ts
var CORNER_TOLERANCE = 0.1;
var MAX_CORNER_SEGMENTS = 64;
function ellipseOutline(shape) {
  assertFinite("ellipse cx/cy/rx/ry/rotation", [shape.cx, shape.cy, shape.rx, shape.ry, shape.rotation]);
  const rx = Math.abs(shape.rx);
  const ry = Math.abs(shape.ry);
  if (rx === 0 || ry === 0) return [];
  const n = shape.segments ?? autoEllipseSegments(rx, ry);
  if (!Number.isInteger(n) || n < 3) throw new GeometryError(`ellipse segments must be an integer >= 3, got ${n}`);
  const cos = Math.cos(shape.rotation * DEG);
  const sin = Math.sin(shape.rotation * DEG);
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = 2 * Math.PI * k / n;
    const lx = rx * Math.cos(t);
    const ly = ry * Math.sin(t);
    out.push(shape.cx + lx * cos - ly * sin, shape.cy + lx * sin + ly * cos);
  }
  return out;
}
function autoEllipseSegments(rx, ry) {
  const h = ((rx - ry) / (rx + ry)) ** 2;
  const perimeter = Math.PI * (rx + ry) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h)));
  return clamp(Math.ceil(perimeter / 4), 16, 128);
}
function rectOutline(x, y, w, h, radius) {
  assertFinite("rect x/y/w/h/radius", [x, y, w, h, radius]);
  if (w < 0) {
    x += w;
    w = -w;
  }
  if (h < 0) {
    y += h;
    h = -h;
  }
  if (w === 0 || h === 0) return [];
  const r = clamp(radius, 0, Math.min(w, h) / 2);
  if (r === 0) return [x, y, x + w, y, x + w, y + h, x, y + h];
  const n = arcSegments(r, Math.PI / 2, CORNER_TOLERANCE, MAX_CORNER_SEGMENTS);
  const corners = [
    [x + r, y + r, -1, 0],
    [x + w - r, y + r, 0, -1],
    [x + w - r, y + h - r, 1, 0],
    [x + r, y + h - r, 0, 1]
  ];
  const out = [];
  for (const [cx, cy, ux, uy] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = Math.PI / 2 * (i / n);
      const c = i === n ? 0 : Math.cos(a);
      const s = i === n ? 1 : Math.sin(a);
      out.push(cx + r * (c * ux - s * uy), cy + r * (c * uy + s * ux));
    }
  }
  return out;
}
function imageGeometry(shape, textures) {
  const { texture, crop, cols, rows, x, y } = shape;
  if (!Number.isInteger(cols) || cols < 1 || !Number.isInteger(rows) || rows < 1) {
    throw new GeometryError(`image cols/rows must be integers >= 1, got ${cols}x${rows}`);
  }
  const textureSize = (why) => {
    const info = Object.hasOwn(textures, texture) ? textures[texture] : void 0;
    if (!info) throw new GeometryError(`unknown texture "${texture}" (its size is needed ${why})`);
    if (!(info.width > 0 && info.height > 0)) throw new GeometryError(`texture "${texture}" has invalid size ${info.width}x${info.height}`);
    return info;
  };
  let w = shape.w;
  let h = shape.h;
  if (w === void 0 || h === void 0) {
    const size = crop ? { width: crop[2], height: crop[3] } : textureSize("for the default image w/h");
    w ??= size.width;
    h ??= size.height;
  }
  let u0 = 0;
  let v0 = 0;
  let u1 = 1;
  let v1 = 1;
  if (crop) {
    const size = textureSize("to map the crop rectangle to uvs");
    u0 = crop[0] / size.width;
    v0 = crop[1] / size.height;
    u1 = (crop[0] + crop[2]) / size.width;
    v1 = (crop[1] + crop[3]) / size.height;
  }
  assertFinite("image x/y/w/h/crop", [x, y, w, h, u0, v0, u1, v1]);
  const positions = [];
  const uvs = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      positions.push(x + w * c / cols, y + h * r / rows);
      uvs.push(u0 + (u1 - u0) * c / cols, v0 + (v1 - v0) * r / rows);
    }
  }
  const flip = w * h < 0;
  const indices = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * (cols + 1) + c;
      const i01 = i00 + cols + 1;
      if (flip) indices.push(i00, i01 + 1, i00 + 1, i00, i01, i01 + 1);
      else indices.push(i00, i00 + 1, i01 + 1, i00, i01 + 1, i01);
    }
  }
  return {
    fill: { positions, indices, uvs, texture },
    contours: [{ points: rectOutline(x, y, w, h, 0), closed: true }]
  };
}
function meshGeometry(shape) {
  const { vertices, triangles, uvs, texture } = shape;
  if (vertices.length % 2 !== 0) throw new GeometryError(`mesh vertices must be [x0, y0, x1, y1, ...] (odd length ${vertices.length})`);
  assertFinite("mesh vertices", vertices);
  const n = vertices.length / 2;
  if (triangles.length % 3 !== 0) throw new GeometryError(`mesh triangles must have 3 indices per triangle (length ${triangles.length})`);
  for (const i of triangles) {
    if (!Number.isInteger(i) || i < 0 || i >= n) {
      throw new GeometryError(`mesh triangle index ${i} is out of range (the mesh has ${n} vertices)`);
    }
  }
  const fill = { positions: vertices.slice(), indices: triangles.slice() };
  if (texture !== void 0) {
    if (!uvs) throw new GeometryError(`textured mesh needs "uvs" (one [u, v] per vertex) to sample "${texture}"`);
    if (uvs.length !== vertices.length) {
      throw new GeometryError(`mesh uvs length ${uvs.length} must equal vertices length ${vertices.length}`);
    }
    assertFinite("mesh uvs", uvs);
    fill.uvs = uvs.slice();
    fill.texture = texture;
  }
  return { fill, contours: meshBoundary(vertices, triangles) };
}
function meshBoundary(vertices, triangles) {
  const n = vertices.length / 2;
  const uses = /* @__PURE__ */ new Map();
  const directed = [];
  for (let t = 0; t + 2 < triangles.length; t += 3) {
    const a = triangles[t];
    let b = triangles[t + 1];
    let c = triangles[t + 2];
    if (orient(vertices[2 * a], vertices[2 * a + 1], vertices[2 * b], vertices[2 * b + 1], vertices[2 * c], vertices[2 * c + 1]) < 0) {
      [b, c] = [c, b];
    }
    for (const [p, q3] of [[a, b], [b, c], [c, a]]) {
      if (p === q3) continue;
      const key = Math.min(p, q3) * n + Math.max(p, q3);
      uses.set(key, (uses.get(key) ?? 0) + 1);
      directed.push(p, q3);
    }
  }
  const from = [];
  const to = [];
  const outgoing = /* @__PURE__ */ new Map();
  const incoming = /* @__PURE__ */ new Map();
  for (let i = 0; i < directed.length; i += 2) {
    const p = directed[i];
    const q3 = directed[i + 1];
    if (uses.get(Math.min(p, q3) * n + Math.max(p, q3)) !== 1) continue;
    const e = from.length;
    from.push(p);
    to.push(q3);
    pushTo(outgoing, p, e);
    pushTo(incoming, q3, e);
  }
  const used = new Uint8Array(from.length);
  const take = (list) => {
    const e = list?.find((k) => !used[k]) ?? -1;
    if (e >= 0) used[e] = 1;
    return e;
  };
  const contours = [];
  for (let e0 = 0; e0 < from.length; e0++) {
    if (used[e0]) continue;
    used[e0] = 1;
    const start = from[e0];
    let chain = [start, to[e0]];
    let end = to[e0];
    while (end !== start) {
      const e = take(outgoing.get(end));
      if (e < 0) break;
      end = to[e];
      chain.push(end);
    }
    const closed = end === start;
    if (closed) chain.pop();
    else {
      const before = [];
      for (let e = take(incoming.get(start)); e >= 0; e = take(incoming.get(from[e]))) before.push(from[e]);
      chain = before.reverse().concat(chain);
    }
    const points = [];
    for (const v of chain) points.push(vertices[2 * v], vertices[2 * v + 1]);
    contours.push({ points, closed, interior: 1 });
  }
  return contours;
}
function pushTo(map, key, value) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

// src/core/geometry/stroke.ts
var MITER_LIMIT = 4;
var JOIN_TOLERANCE = 0.1;
var MAX_JOIN_SEGMENTS = 64;
var MIN_TURN = 1e-9;
function strokeContours(contours, style) {
  const out = { positions: [], indices: [] };
  for (const contour of contours) strokeContour(contour, style, out);
  return out;
}
function strokeContour(contour, style, out) {
  const extent = extentOf(contour.points);
  const eps = REL_EPS * extent;
  const pts = dedupe(contour.points, contour.closed, eps);
  const n = pts.length >> 1;
  if (n < 2) return;
  const area = signedArea(pts);
  const side = contour.interior ?? (Math.abs(area) <= eps * extent ? 0 : Math.sign(area));
  const [lo, hi] = bandOffsets(style, side);
  const segments = contour.closed ? n : n - 1;
  const dirs = new Float64Array(2 * segments);
  for (let s = 0; s < segments; s++) {
    const a = 2 * s;
    const b = s === n - 1 ? 0 : a + 2;
    const dx = pts[b] - pts[a];
    const dy = pts[b + 1] - pts[a + 1];
    const len2 = Math.hypot(dx, dy);
    const ux = dx / len2;
    const uy = dy / len2;
    dirs[2 * s] = ux;
    dirs[2 * s + 1] = uy;
    const base = out.positions.length >> 1;
    out.positions.push(
      pts[a] - uy * lo,
      pts[a + 1] + ux * lo,
      pts[b] - uy * lo,
      pts[b + 1] + ux * lo,
      pts[b] - uy * hi,
      pts[b + 1] + ux * hi,
      pts[a] - uy * hi,
      pts[a + 1] + ux * hi
    );
    out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const first = contour.closed ? 0 : 1;
  const last = contour.closed ? n - 1 : n - 2;
  for (let v = first; v <= last; v++) {
    const inSeg = v === 0 ? segments - 1 : v - 1;
    emitJoin(out, pts[2 * v], pts[2 * v + 1], dirs[2 * inSeg], dirs[2 * inSeg + 1], dirs[2 * v], dirs[2 * v + 1], lo, hi, style.join);
  }
}
function bandOffsets(style, side) {
  const w = style.width;
  if (style.align === "center" || side === 0) return [-w / 2, w / 2];
  const towardInterior = style.align === "inside" ? side : -side;
  return towardInterior > 0 ? [0, w] : [-w, 0];
}
function emitJoin(out, px4, py, d0x, d0y, d1x, d1y, lo, hi, join) {
  const theta = Math.atan2(d0x * d1y - d0y * d1x, d0x * d1x + d0y * d1y);
  if (Math.abs(theta) < MIN_TURN) return;
  if (join !== "round" && Math.PI - Math.abs(theta) < MIN_TURN) return;
  const outer = theta > 0 ? -1 : 1;
  const r = outer > 0 ? hi : -lo;
  if (r <= 0) return;
  const ax = -outer * d0y;
  const ay = outer * d0x;
  const bx = -outer * d1y;
  const by = outer * d1x;
  const center = out.positions.length >> 1;
  out.positions.push(px4, py, px4 + r * ax, py + r * ay);
  const fan = (i) => {
    if (theta > 0) out.indices.push(center, i, i + 1);
    else out.indices.push(center, i + 1, i);
  };
  if (join === "round") {
    const k = arcSegments(r, theta, JOIN_TOLERANCE, MAX_JOIN_SEGMENTS);
    for (let i = 1; i <= k; i++) {
      const phi = theta * i / k;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      out.positions.push(px4 + r * (ax * c - ay * s), py + r * (ax * s + ay * c));
      fan(center + i);
    }
  } else if (join === "miter" && 1 / Math.cos(theta / 2) <= MITER_LIMIT) {
    const m = r / (1 + ax * bx + ay * by);
    out.positions.push(px4 + m * (ax + bx), py + m * (ay + by), px4 + r * bx, py + r * by);
    fan(center + 1);
    fan(center + 2);
  } else {
    out.positions.push(px4 + r * bx, py + r * by);
    fan(center + 1);
  }
}

// src/core/geometry/trimesh.ts
var nextHalfedge = (h) => h % 3 === 2 ? h - 2 : h + 1;
var prevHalfedge = (h) => h % 3 === 0 ? h + 2 : h - 1;
var INCIRCLE_EPS = 1e-10;
var TriMesh = class {
  xs = [];
  ys = [];
  tv;
  twin;
  /** A triangle incident to each vertex (-1 for ring vertices no triangle uses): jump targets for point location. */
  vertexTri;
  /** Distances at or below this are zero. */
  eps;
  /** Triangle where the next point location starts (the one touched last). */
  hint = 0;
  /** Vertex buckets, while `insertPoints` runs. */
  buckets = null;
  /** Triangles changed by flips and splits, collected while `refine` runs. */
  touched = null;
  /**
   * @param ring positive polygon outline (vertices 0..n-1 of the mesh)
   * @param triangles positive triangles over the ring's vertices, e.g. from ear clipping
   * @param eps distance tolerance (coincident points, degenerate triangles)
   */
  constructor(ring, triangles, eps) {
    for (let i = 0; i + 1 < ring.length; i += 2) {
      this.xs.push(ring[i]);
      this.ys.push(ring[i + 1]);
    }
    this.eps = eps;
    this.tv = triangles.slice();
    this.twin = new Array(this.tv.length).fill(-1);
    const n = this.xs.length;
    this.vertexTri = new Array(n).fill(-1);
    const unmatched = /* @__PURE__ */ new Map();
    for (let h = 0; h < this.tv.length; h++) {
      const a = this.tv[h];
      const b = this.tv[nextHalfedge(h)];
      this.vertexTri[a] = h / 3 | 0;
      const g = unmatched.get(b * n + a);
      if (g === void 0) {
        unmatched.set(a * n + b, h);
      } else {
        unmatched.delete(b * n + a);
        this.link(h, g);
      }
    }
  }
  /** Flip interior edges until the triangulation is (constrained) Delaunay. */
  makeDelaunay() {
    const stack = [];
    for (let h = 0; h < this.tv.length; h++) if (this.twin[h] > h) stack.push(h);
    this.legalize(stack);
  }
  /**
   * Insert interior points [x0, y0, ...] one by one, keeping the mesh Delaunay. Points outside the
   * polygon, on its boundary or on an existing vertex are ignored. `spacing` (about the distance
   * between neighbouring points) sizes the buckets that locate each point near an existing vertex, so
   * points across a concavity are found without scanning every triangle.
   */
  insertPoints(points, spacing) {
    const buckets = new VertexBuckets(this.xs, this.ys, spacing);
    for (let v = 0; v < this.xs.length; v++) if (this.vertexTri[v] >= 0) buckets.add(v);
    this.buckets = buckets;
    for (let i = 0; i + 1 < points.length; i += 2) {
      const t = this.locate(points[i], points[i + 1]);
      if (t >= 0) this.insertInto(t, points[i], points[i + 1]);
    }
    this.buckets = null;
  }
  /**
   * Refine until no edge is longer than `maxLen` (boundary edges must already comply), or until the
   * mesh has `maxVertices` vertices (a safety bound; the result stays a valid triangulation). Long
   * edges are handled longest first: the circumcenter of an adjacent triangle is inserted when it lies
   * safely inside the polygon (in a Delaunay mesh it is > maxLen / 2 from every vertex, so triangles
   * stay well shaped), otherwise the edge is split at its midpoint. Work proceeds in rounds; each
   * round re-examines only the triangles the previous one changed, so long chains of dependent
   * insertions (e.g. near sharp corners) cost no more than the insertions themselves.
   */
  refine(maxLen, maxVertices) {
    const limit2 = (maxLen * (1 + 1e-9)) ** 2;
    const { xs, ys, tv, twin } = this;
    const len2 = (h) => {
      const a = tv[h];
      const b = tv[nextHalfedge(h)];
      return (xs[b] - xs[a]) ** 2 + (ys[b] - ys[a]) ** 2;
    };
    let long = [];
    for (let h = 0; h < tv.length; h++) if (twin[h] > h && len2(h) > limit2) long.push(h);
    const touched = [];
    this.touched = touched;
    while (long.length > 0 && xs.length < maxVertices) {
      long.sort((p, q3) => len2(q3) - len2(p) || p - q3);
      for (let i = 0; i < long.length && xs.length < maxVertices; i++) {
        const h = long[i];
        if (h === long[i - 1] || twin[h] < 0 || len2(h) <= limit2) continue;
        if (this.insertCircumcenter(h) || this.insertCircumcenter(twin[h])) continue;
        const a = tv[h];
        const b = tv[nextHalfedge(h)];
        this.splitEdge(h, (xs[a] + xs[b]) / 2, (ys[a] + ys[b]) / 2);
      }
      long = [];
      for (const t of touched) {
        for (let h = 3 * t; h < 3 * t + 3; h++) {
          const g = twin[h];
          if (g >= 0 && len2(h) > limit2) long.push(Math.min(h, g));
        }
      }
      touched.length = 0;
    }
    this.touched = null;
  }
  toTriangles() {
    const positions = new Array(this.xs.length * 2);
    for (let i = 0; i < this.xs.length; i++) {
      positions[2 * i] = this.xs[i];
      positions[2 * i + 1] = this.ys[i];
    }
    return { positions, indices: this.tv.slice() };
  }
  // ------------------------------------------------------------------------------------ internals
  /** Insert (x, y), known to lie in triangle t. Returns false when it is skipped (vertex or boundary). */
  insertInto(t, x, y) {
    const { xs, ys, tv } = this;
    for (let e = 0; e < 3; e++) {
      const a = tv[3 * t + e];
      if (Math.hypot(x - xs[a], y - ys[a]) <= this.eps) return false;
    }
    for (let e = 0; e < 3; e++) {
      const h = 3 * t + e;
      const a = tv[h];
      const b = tv[nextHalfedge(h)];
      if (Math.abs(orient(xs[a], ys[a], xs[b], ys[b], x, y)) > this.eps * Math.hypot(xs[b] - xs[a], ys[b] - ys[a])) continue;
      if (this.twin[h] < 0) return false;
      this.splitEdge(h, x, y);
      return true;
    }
    this.splitTriangle(t, x, y);
    return true;
  }
  /**
   * Insert the circumcenter of the triangle owning half-edge h, unless it falls outside the polygon or
   * inside the diametral circle of a boundary edge of the triangle containing it (that would create a
   * sliver against the boundary).
   */
  insertCircumcenter(h) {
    const { xs, ys, tv, twin } = this;
    const t = h / 3 | 0;
    const a = tv[3 * t];
    const b = tv[3 * t + 1];
    const c = tv[3 * t + 2];
    if (!(this.solidTurn(a, b, c) > 0)) return false;
    const bx = xs[b] - xs[a];
    const by = ys[b] - ys[a];
    const cx = xs[c] - xs[a];
    const cy = ys[c] - ys[a];
    const d = 2 * (bx * cy - by * cx);
    const b2 = bx * bx + by * by;
    const c23 = cx * cx + cy * cy;
    const x = xs[a] + (cy * b2 - by * c23) / d;
    const y = ys[a] + (bx * c23 - cx * b2) / d;
    const at = this.walk(t, x, y);
    if (at < 0) return false;
    for (let e = 0; e < 3; e++) {
      const g = 3 * at + e;
      if (twin[g] >= 0) continue;
      const p = tv[g];
      const q3 = tv[nextHalfedge(g)];
      const mx = (xs[p] + xs[q3]) / 2;
      const my = (ys[p] + ys[q3]) / 2;
      if ((x - mx) ** 2 + (y - my) ** 2 < ((xs[q3] - xs[p]) ** 2 + (ys[q3] - ys[p]) ** 2) / 4) return false;
    }
    return this.insertInto(at, x, y);
  }
  link(a, b) {
    this.twin[a] = b;
    if (b >= 0) this.twin[b] = a;
  }
  /** New vertex at (x, y), incident to triangle t. */
  addVertex(x, y, t) {
    const v = this.xs.length;
    this.xs.push(x);
    this.ys.push(y);
    this.vertexTri.push(t);
    this.buckets?.add(v);
    return v;
  }
  addTriangle(a, b, c) {
    this.tv.push(a, b, c);
    this.twin.push(-1, -1, -1);
    return this.tv.length / 3 - 1;
  }
  /** orient(a, b, c), or 0 when the triangle is thinner than eps. */
  solidTurn(a, b, c) {
    const { xs, ys } = this;
    return orientTol(xs[a], ys[a], xs[b], ys[b], xs[c], ys[c], this.eps);
  }
  /** True when d lies clearly inside the circumcircle of the positive triangle (a, b, c). */
  inCircle(a, b, c, d) {
    const { xs, ys } = this;
    const adx = xs[a] - xs[d];
    const ady = ys[a] - ys[d];
    const bdx = xs[b] - xs[d];
    const bdy = ys[b] - ys[d];
    const cdx = xs[c] - xs[d];
    const cdy = ys[c] - ys[d];
    const al = adx * adx + ady * ady;
    const bl = bdx * bdx + bdy * bdy;
    const cl = cdx * cdx + cdy * cdy;
    const det = adx * (bdy * cl - cdy * bl) - ady * (bdx * cl - cdx * bl) + al * (bdx * cdy - bdy * cdx);
    const scale = al + bl + cl;
    return det > INCIRCLE_EPS * scale * scale;
  }
  /**
   * Lawson flips: for each queued half-edge, flip the shared edge while the opposite vertex lies in
   * the circumcircle. In exact arithmetic an edge never reappears once flipped away, so at most
   * n(n-1)/2 flips can happen; the budget only guards against floating-point pathologies.
   */
  legalize(stack) {
    const { tv, twin, vertexTri } = this;
    const n = this.xs.length;
    let budget = n * (n - 1) / 2 + 1;
    while (stack.length > 0) {
      const h = stack.pop();
      const g = twin[h];
      if (g < 0) continue;
      const h1 = nextHalfedge(h);
      const h2 = prevHalfedge(h);
      const g1 = nextHalfedge(g);
      const g2 = prevHalfedge(g);
      const p = tv[h];
      const q3 = tv[h1];
      const r = tv[h2];
      const s = tv[g2];
      if (!this.inCircle(p, q3, r, s)) continue;
      if (!(this.solidTurn(s, r, p) > 0) || !(this.solidTurn(r, s, q3) > 0)) continue;
      if (--budget < 0) return;
      const outerQR = twin[h1];
      const outerRP = twin[h2];
      const outerPS = twin[g1];
      const outerSQ = twin[g2];
      tv[h] = s;
      tv[h1] = r;
      tv[h2] = p;
      tv[g] = r;
      tv[g1] = s;
      tv[g2] = q3;
      this.link(h, g);
      this.link(h1, outerRP);
      this.link(h2, outerPS);
      this.link(g1, outerSQ);
      this.link(g2, outerQR);
      vertexTri[p] = h / 3 | 0;
      vertexTri[q3] = g / 3 | 0;
      this.touched?.push(h / 3 | 0, g / 3 | 0);
      stack.push(h1, h2, g1, g2);
    }
  }
  /** Split triangle t at the interior point (x, y) into three. */
  splitTriangle(t, x, y) {
    const { tv, twin } = this;
    const h0 = 3 * t;
    const a = tv[h0];
    const b = tv[h0 + 1];
    const c = tv[h0 + 2];
    const outerBC = twin[h0 + 1];
    const outerCA = twin[h0 + 2];
    const v = this.addVertex(x, y, t);
    const t1 = 3 * this.addTriangle(b, c, v);
    const t2 = 3 * this.addTriangle(c, a, v);
    tv[h0 + 2] = v;
    this.vertexTri[c] = t1 / 3;
    this.link(t1, outerBC);
    this.link(t2, outerCA);
    this.link(h0 + 1, t1 + 2);
    this.link(t1 + 1, t2 + 2);
    this.link(t2 + 1, h0 + 2);
    this.touched?.push(t, t1 / 3, t2 / 3);
    this.hint = t;
    this.legalize([h0, t1, t2]);
  }
  /** Split the interior edge h (shared by (p, q, r) and (q, p, s)) at the point (x, y) on it. */
  splitEdge(h, x, y) {
    const { tv, twin, vertexTri } = this;
    const g = twin[h];
    const h1 = nextHalfedge(h);
    const h2 = prevHalfedge(h);
    const g1 = nextHalfedge(g);
    const g2 = prevHalfedge(g);
    const p = tv[h];
    const q3 = tv[h1];
    const r = tv[h2];
    const s = tv[g2];
    const outerQR = twin[h1];
    const outerPS = twin[g1];
    const th = h / 3 | 0;
    const m = this.addVertex(x, y, th);
    const e = 3 * this.addTriangle(q3, r, m);
    const f = 3 * this.addTriangle(p, s, m);
    tv[h1] = m;
    tv[g1] = m;
    vertexTri[p] = th;
    vertexTri[q3] = g / 3 | 0;
    this.link(e, outerQR);
    this.link(f, outerPS);
    this.link(h1, e + 1);
    this.link(g1, f + 1);
    this.link(h, f + 2);
    this.link(g, e + 2);
    this.touched?.push(th, g / 3 | 0, e / 3, f / 3);
    this.hint = th;
    this.legalize([h2, e, g2, f]);
  }
  /**
   * Triangle containing (x, y), or -1 outside the polygon: walk from the last touched triangle; when
   * a concavity blocks the way, jump to a bucketed vertex near the point and walk from there; scan
   * all triangles as the last resort.
   */
  locate(x, y) {
    let t = this.walk(this.hint, x, y);
    if (t < 0 && this.buckets) {
      const v = this.buckets.near(x, y);
      if (v >= 0) t = this.walk(this.vertexTri[v], x, y);
    }
    return t >= 0 ? t : this.scan(x, y);
  }
  /** Visibility walk from triangle `start` towards (x, y); -1 when it would leave the polygon. */
  walk(start, x, y) {
    const { xs, ys, tv, twin } = this;
    let t = start;
    for (let steps = tv.length / 3; steps >= 0; steps--) {
      let across = -1;
      for (let e = 0; e < 3 && across < 0; e++) {
        const h = 3 * t + e;
        const a = tv[h];
        const b = tv[nextHalfedge(h)];
        if (orient(xs[a], ys[a], xs[b], ys[b], x, y) < 0) across = h;
      }
      if (across < 0) return t;
      if (twin[across] < 0) return -1;
      t = twin[across] / 3 | 0;
    }
    return -1;
  }
  /** Linear search for a triangle containing (x, y) (boundary inclusive); -1 if none. */
  scan(x, y) {
    const { xs, ys, tv } = this;
    for (let t = 0; t < tv.length / 3; t++) {
      let inside = true;
      for (let e = 0; e < 3 && inside; e++) {
        const a = tv[3 * t + e];
        const b = tv[3 * t + (e + 1) % 3];
        const o = orient(xs[a], ys[a], xs[b], ys[b], x, y);
        inside = o >= -this.eps * Math.hypot(xs[b] - xs[a], ys[b] - ys[a]);
      }
      if (inside) return t;
    }
    return -1;
  }
};
var VertexBuckets = class {
  constructor(xs, ys, cell) {
    this.xs = xs;
    this.ys = ys;
    this.cell = cell;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let v = 0; v < xs.length; v++) {
      minX = Math.min(minX, xs[v]);
      maxX = Math.max(maxX, xs[v]);
      minY = Math.min(minY, ys[v]);
      maxY = Math.max(maxY, ys[v]);
    }
    this.x0 = minX;
    this.y0 = minY;
    this.cols = Math.floor((maxX - minX) / cell) + 1;
    this.rows = Math.floor((maxY - minY) / cell) + 1;
  }
  xs;
  ys;
  cell;
  cells = /* @__PURE__ */ new Map();
  x0;
  y0;
  cols;
  rows;
  add(v) {
    this.cells.set(this.row(this.ys[v]) * this.cols + this.col(this.xs[v]), v);
  }
  /** The closest bucketed vertex in the nearest non-empty ring of cells around (x, y); -1 if none. */
  near(x, y) {
    const c0 = this.col(x);
    const r0 = this.row(y);
    for (let ring = 0, rings = Math.max(this.cols, this.rows); ring <= rings; ring++) {
      let best = -1;
      let bestD = Infinity;
      for (let r = Math.max(0, r0 - ring), r12 = Math.min(this.rows - 1, r0 + ring); r <= r12; r++) {
        const step = r === r0 - ring || r === r0 + ring ? 1 : 2 * ring;
        for (let c = c0 - ring; c <= c0 + ring; c += step) {
          if (c < 0 || c >= this.cols) continue;
          const v = this.cells.get(r * this.cols + c);
          if (v === void 0) continue;
          const d = (this.xs[v] - x) ** 2 + (this.ys[v] - y) ** 2;
          if (d < bestD) {
            bestD = d;
            best = v;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  col(x) {
    return Math.min(this.cols - 1, Math.max(0, Math.floor((x - this.x0) / this.cell)));
  }
  row(y) {
    return Math.min(this.rows - 1, Math.max(0, Math.floor((y - this.y0) / this.cell)));
  }
};

// src/core/geometry/triangulate.ts
var MAX_DETAIL_VERTICES = 262144;
var MAX_REFINED_VERTICES = 2 * MAX_DETAIL_VERTICES;
var BOUNDARY_CLEARANCE = 0.5;
var SQRT3_2 = Math.sqrt(3) / 2;
function triangulatePolygon(points, detail) {
  const extent = extentOf(points);
  const eps = REL_EPS * extent;
  let ring = cleanPolygon(points, eps);
  const area = signedArea(ring);
  if (ring.length < 6 || Math.abs(area) <= eps * extent) return { positions: [], indices: [] };
  if (area < 0) ring = reversePoints(ring);
  if (detail !== void 0) {
    checkDetailBudget(ring, Math.abs(area), detail);
    ring = subdivideEdges(ring, true, detail);
  }
  const { triangles, simple } = earClip(ring, eps);
  if (triangles.length === 0) return { positions: [], indices: [] };
  if (!simple) return { positions: ring, indices: triangles };
  const mesh = new TriMesh(ring, triangles, eps);
  mesh.makeDelaunay();
  if (detail !== void 0) {
    mesh.insertPoints(latticePoints(ring, detail), detail);
    mesh.refine(detail, MAX_REFINED_VERTICES);
  }
  return mesh.toTriangles();
}
function earClip(ring, eps) {
  const n = ring.length >> 1;
  const tris = [];
  if (n < 3) return { triangles: tris, simple: true };
  const prev = new Int32Array(n);
  const next = new Int32Array(n);
  const alive = new Uint8Array(n).fill(1);
  let perimeter = 0;
  for (let i = 0; i < n; i++) {
    prev[i] = i === 0 ? n - 1 : i - 1;
    next[i] = i === n - 1 ? 0 : i + 1;
    perimeter += Math.hypot(ring[2 * next[i]] - ring[2 * i], ring[2 * next[i] + 1] - ring[2 * i + 1]);
  }
  const turn = (a, b, c) => orient(ring[2 * a], ring[2 * a + 1], ring[2 * b], ring[2 * b + 1], ring[2 * c], ring[2 * c + 1]);
  const solidTurn = (a, b, c) => orientTol(ring[2 * a], ring[2 * a + 1], ring[2 * b], ring[2 * b + 1], ring[2 * c], ring[2 * c + 1], eps);
  const grid = new VertexGrid(ring);
  const isEar = (a, b, c) => {
    if (!(solidTurn(a, b, c) > 0)) return false;
    const ax = ring[2 * a];
    const ay = ring[2 * a + 1];
    const bx = ring[2 * b];
    const by = ring[2 * b + 1];
    const cx = ring[2 * c];
    const cy = ring[2 * c + 1];
    const minX = Math.min(ax, bx, cx);
    const maxX = Math.max(ax, bx, cx);
    const minY = Math.min(ay, by, cy);
    const maxY = Math.max(ay, by, cy);
    const tolAB = -eps * Math.hypot(bx - ax, by - ay);
    const tolBC = -eps * Math.hypot(cx - bx, cy - by);
    const tolCA = -eps * Math.hypot(ax - cx, ay - cy);
    return !grid.some(minX, minY, maxX, maxY, (v) => {
      if (!alive[v] || v === a || v === b || v === c) return false;
      const vx = ring[2 * v];
      const vy = ring[2 * v + 1];
      if (vx < minX || vx > maxX || vy < minY || vy > maxY) return false;
      if (vx === ax && vy === ay || vx === cx && vy === cy) return false;
      return turn(a, b, v) >= tolAB && turn(b, c, v) >= tolBC && turn(c, a, v) >= tolCA;
    });
  };
  const fallbackVertex = (from) => {
    let best = -1;
    let bestTurn = 0;
    let v = from;
    do {
      const t = solidTurn(prev[v], v, next[v]);
      if (t === 0) return { v, emit: false };
      if (t > bestTurn) {
        bestTurn = t;
        best = v;
      }
      v = next[v];
    } while (v !== from);
    return { v: best, emit: true };
  };
  let doubleArea = 0;
  const emit = (a, b, c) => {
    tris.push(a, b, c);
    doubleArea += turn(a, b, c);
  };
  let remaining = n;
  let cur = 0;
  let misses = 0;
  let forced = false;
  while (remaining > 3) {
    let keep = true;
    if (!isEar(prev[cur], cur, next[cur])) {
      if (++misses < remaining) {
        cur = next[cur];
        continue;
      }
      const pick = fallbackVertex(cur);
      if (pick.v < 0) break;
      cur = pick.v;
      keep = pick.emit;
      forced ||= pick.emit;
    }
    const a = prev[cur];
    const c = next[cur];
    if (keep) emit(a, cur, c);
    next[a] = c;
    prev[c] = a;
    alive[cur] = 0;
    remaining--;
    misses = 0;
    const pa = prev[a];
    const nc = next[c];
    const viaA = (ring[2 * pa] - ring[2 * c]) ** 2 + (ring[2 * pa + 1] - ring[2 * c + 1]) ** 2;
    const viaC = (ring[2 * a] - ring[2 * nc]) ** 2 + (ring[2 * a + 1] - ring[2 * nc + 1]) ** 2;
    cur = viaA < viaC ? a : c;
  }
  if (remaining === 3 && solidTurn(prev[cur], cur, next[cur]) > 0) emit(prev[cur], cur, next[cur]);
  const simple = !forced && Math.abs(doubleArea - 2 * signedArea(ring)) <= 2 * eps * perimeter;
  return { triangles: tris, simple };
}
var VertexGrid = class {
  x0;
  y0;
  cell;
  cols;
  rows;
  /** Vertices of cell k are items[start[k] .. start[k + 1]). */
  start;
  items;
  constructor(ring) {
    const n = ring.length >> 1;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      minX = Math.min(minX, ring[i]);
      maxX = Math.max(maxX, ring[i]);
      minY = Math.min(minY, ring[i + 1]);
      maxY = Math.max(maxY, ring[i + 1]);
    }
    this.x0 = minX;
    this.y0 = minY;
    const w = maxX - minX;
    const h = maxY - minY;
    this.cell = Math.max(Math.sqrt(w * h / n), Math.max(w, h) / (4 * n)) || 1;
    this.cols = Math.floor((maxX - minX) / this.cell) + 1;
    this.rows = Math.floor((maxY - minY) / this.cell) + 1;
    this.start = new Int32Array(this.cols * this.rows + 1);
    this.items = new Int32Array(n);
    const cellOf = new Int32Array(n);
    for (let v = 0; v < n; v++) {
      cellOf[v] = this.row(ring[2 * v + 1]) * this.cols + this.col(ring[2 * v]);
      this.start[cellOf[v] + 1]++;
    }
    for (let k = 0; k < this.cols * this.rows; k++) this.start[k + 1] += this.start[k];
    const fill = this.start.slice(0, -1);
    for (let v = 0; v < n; v++) this.items[fill[cellOf[v]]++] = v;
  }
  /** True when `test` holds for some vertex in a cell overlapping the box. */
  some(minX, minY, maxX, maxY, test) {
    const c0 = this.col(minX);
    const c13 = this.col(maxX);
    for (let r = this.row(minY), r12 = this.row(maxY); r <= r12; r++) {
      for (let k = r * this.cols + c0, k1 = r * this.cols + c13; k <= k1; k++) {
        for (let i = this.start[k]; i < this.start[k + 1]; i++) if (test(this.items[i])) return true;
      }
    }
    return false;
  }
  col(x) {
    return Math.min(this.cols - 1, Math.max(0, Math.floor((x - this.x0) / this.cell)));
  }
  row(y) {
    return Math.min(this.rows - 1, Math.max(0, Math.floor((y - this.y0) / this.cell)));
  }
};
function checkDetailBudget(ring, area, detail) {
  let perimeter = 0;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    perimeter += Math.hypot(ring[i] - ring[j], ring[i + 1] - ring[j + 1]);
  }
  const estimate = perimeter / detail + area / (detail * detail * SQRT3_2);
  if (estimate > MAX_DETAIL_VERTICES) {
    throw new GeometryError(
      `detail ${detail} is too fine for this shape (~${Math.round(estimate)} vertices, limit ${MAX_DETAIL_VERTICES}); use a larger detail`
    );
  }
}
function latticePoints(ring, spacing) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const [x0, y0] = [ring[0], ring[1]];
  let cross = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    minX = Math.min(minX, ring[i]);
    maxX = Math.max(maxX, ring[i]);
    minY = Math.min(minY, ring[i + 1]);
    maxY = Math.max(maxY, ring[i + 1]);
    const [ax, ay, bx, by] = [ring[j] - x0, ring[j + 1] - y0, ring[i] - x0, ring[i + 1] - y0];
    const c = ax * by - bx * ay;
    cross += c;
    sx += (ax + bx) * c;
    sy += (ay + by) * c;
  }
  const cx = x0 + sx / (3 * cross);
  const cy = y0 + sy / (3 * cross);
  const rowStep = spacing * SQRT3_2;
  const firstRow = Math.ceil((minY - cy) / rowStep);
  const lastRow = Math.floor((maxY - cy) / rowStep);
  const grid = new SegmentGrid(ring, spacing, minX, minY, maxX);
  const scanlines = new Scanlines(ring, cy, rowStep, firstRow, lastRow);
  const clearance = BOUNDARY_CLEARANCE * spacing;
  const out = [];
  const row = [];
  for (let j = firstRow; j <= lastRow; j++) {
    const y = cy + j * rowStep;
    const shift = (j & 1) === 0 ? 0 : spacing / 2;
    const xs = scanlines.crossings(j, y);
    row.length = 0;
    for (let s = 0; s + 1 < xs.length; s += 2) {
      for (let i = Math.ceil((xs[s] - cx - shift) / spacing); ; i++) {
        const x = cx + shift + i * spacing;
        if (x > xs[s + 1]) break;
        if (!grid.anyWithin(x, y, clearance)) row.push(x, y);
      }
    }
    const reverse = (j - firstRow & 1) === 1;
    for (let i = 0; i < row.length; i += 2) {
      const k = reverse ? row.length - 2 - i : i;
      out.push(row[k], row[k + 1]);
    }
  }
  return out;
}
var Scanlines = class {
  constructor(ring, y0, step, firstRow, lastRow) {
    this.ring = ring;
    this.firstRow = firstRow;
    const rows = lastRow - firstRow + 1;
    const n = ring.length >> 1;
    const lo = new Int32Array(n);
    const hi = new Int32Array(n);
    this.start = new Int32Array(rows + 1);
    for (let e = 0; e < n; e++) {
      const ya = ring[2 * e + 1];
      const yb = ring[e === n - 1 ? 1 : 2 * e + 3];
      lo[e] = Math.max(0, Math.floor((Math.min(ya, yb) - y0) / step) - firstRow - 1);
      hi[e] = Math.min(rows - 1, Math.ceil((Math.max(ya, yb) - y0) / step) - firstRow + 1);
      for (let k = lo[e]; k <= hi[e]; k++) this.start[k + 1]++;
    }
    for (let k = 0; k < rows; k++) this.start[k + 1] += this.start[k];
    this.items = new Int32Array(this.start[rows]);
    const fill = this.start.slice(0, -1);
    for (let e = 0; e < n; e++) for (let k = lo[e]; k <= hi[e]; k++) this.items[fill[k]++] = e;
  }
  ring;
  firstRow;
  /** Edges (start index into the ring) of row k are items[start[k] .. start[k + 1]). */
  start;
  items;
  /** Sorted x coordinates where row j (at height y) crosses the ring (half-open rule). */
  crossings(j, y) {
    const { ring } = this;
    const k = j - this.firstRow;
    const xs = [];
    for (let m = this.start[k]; m < this.start[k + 1]; m++) {
      const a = 2 * this.items[m];
      const b = a + 2 === ring.length ? 0 : a + 2;
      const ya = ring[a + 1];
      const yb = ring[b + 1];
      if (ya > y !== yb > y) xs.push(ring[a] + (y - ya) * (ring[b] - ring[a]) / (yb - ya));
    }
    return xs.sort((p, q3) => p - q3);
  }
};
var SegmentGrid = class {
  constructor(ring, cell, x0, y0, maxX) {
    this.ring = ring;
    this.cell = cell;
    this.x0 = x0;
    this.y0 = y0;
    this.stride = Math.floor((maxX - x0) / cell) + 3;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const c0 = this.col(Math.min(ring[i], ring[j]));
      const c13 = this.col(Math.max(ring[i], ring[j]));
      const r0 = this.row(Math.min(ring[i + 1], ring[j + 1]));
      const r12 = this.row(Math.max(ring[i + 1], ring[j + 1]));
      for (let r = r0; r <= r12; r++) {
        for (let c = c0; c <= c13; c++) {
          const key = r * this.stride + c + 1;
          const list = this.cells.get(key);
          if (list) list.push(j);
          else this.cells.set(key, [j]);
        }
      }
    }
  }
  ring;
  cell;
  x0;
  y0;
  cells = /* @__PURE__ */ new Map();
  stride;
  anyWithin(x, y, r) {
    const { ring } = this;
    const col = this.col(x);
    const row = this.row(y);
    const r2 = r * r;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const list = this.cells.get((row + dr) * this.stride + col + dc + 1);
        if (!list) continue;
        for (const j of list) {
          const i = j + 2 === ring.length ? 0 : j + 2;
          if (segmentDistance2(x, y, ring[j], ring[j + 1], ring[i], ring[i + 1]) < r2) return true;
        }
      }
    }
    return false;
  }
  col(x) {
    return Math.floor((x - this.x0) / this.cell);
  }
  row(y) {
    return Math.floor((y - this.y0) / this.cell);
  }
};
function segmentDistance2(px4, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px4 - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return (px4 - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
}

// src/core/geometry/compile.ts
function compileGeometry(part, ctx) {
  try {
    const geometry = shapeGeometry(part.shape, ctx);
    const fill = geometry.fill && geometry.fill.indices.length > 0 ? fillBatch(geometry.fill, part) : null;
    const stroke = part.stroke && part.stroke.width > 0 ? strokeBatch(geometry.contours, part.stroke) : null;
    return { fill, stroke };
  } catch (e) {
    if (e instanceof GeometryError) throw new GeometryError(`part "${part.id}": ${e.message}`, { cause: e });
    throw e;
  }
}
function shapeGeometry(shape, ctx) {
  switch (shape.type) {
    case "ellipse":
      return outlineGeometry([{ points: ellipseOutline(shape), closed: true }], shape.detail);
    case "rect": {
      const points = rectOutline(shape.x, shape.y, shape.w, shape.h, shape.radius);
      return outlineGeometry([{ points, closed: true }], shape.detail);
    }
    case "polygon":
      if (shape.points.length % 2 !== 0) {
        throw new GeometryError(`polygon points must be [x0, y0, x1, y1, ...] (odd length ${shape.points.length})`);
      }
      assertFinite("polygon points", shape.points);
      return outlineGeometry([{ points: shape.points, closed: true }], shape.detail);
    case "path":
      return outlineGeometry(flattenPath(shape.d, shape.tolerance), shape.detail);
    case "mesh":
      return meshGeometry(shape);
    case "image":
      return imageGeometry(shape, ctx.textures);
  }
}
function outlineGeometry(outlines, detail) {
  if (detail !== void 0 && !(detail > 0 && Number.isFinite(detail))) {
    throw new GeometryError(`detail must be a positive number, got ${detail}`);
  }
  const fill = { positions: [], indices: [] };
  for (const outline2 of outlines) appendTriangles(fill, triangulatePolygon(outline2.points, detail));
  const contours = outlines.map(({ points, closed }) => ({
    points: detail === void 0 ? points : subdivideEdges(points, closed, detail),
    closed
  }));
  return { fill, contours };
}
function fillBatch(mesh, part) {
  const batch = {
    positions: Float32Array.from(mesh.positions),
    colors: fillColors(part.fill, mesh.positions),
    indices: Uint32Array.from(mesh.indices)
  };
  if (mesh.texture !== void 0 && mesh.uvs) {
    batch.uvs = Float32Array.from(mesh.uvs);
    batch.texture = mesh.texture;
  }
  return batch;
}
function strokeBatch(contours, stroke) {
  if (!Number.isFinite(stroke.width)) throw new GeometryError(`stroke width must be finite, got ${stroke.width}`);
  const color2 = paintColor(stroke.color, "stroke color");
  const mesh = strokeContours(contours, stroke);
  if (mesh.indices.length === 0) return null;
  return {
    positions: Float32Array.from(mesh.positions),
    colors: solidColors(color2, mesh.positions.length >> 1),
    indices: Uint32Array.from(mesh.indices)
  };
}

// src/core/geometry/weights.ts
function computeAutoWeights(positions, bones, falloff) {
  const n = Math.floor(positions.length / 2);
  const nb = bones.length;
  const out = new Float32Array(n * nb);
  const dist = new Float64Array(nb);
  const w = new Float64Array(nb);
  for (let v = 0; v < n; v++) {
    const px4 = positions[v * 2];
    const py = positions[v * 2 + 1];
    let nearest = Infinity;
    for (let b = 0; b < nb; b++) {
      const s = bones[b];
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const len2 = dx * dx + dy * dy;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((px4 - s.x0) * dx + (py - s.y0) * dy) / len2)) : 0;
      dist[b] = Math.hypot(px4 - (s.x0 + dx * t), py - (s.y0 + dy * t));
      nearest = Math.min(nearest, dist[b]);
    }
    let sum = 0;
    for (let b = 0; b < nb; b++) {
      w[b] = Math.pow((nearest + 1) / (dist[b] + 1), falloff);
      sum += w[b];
    }
    for (let b = 0; b < nb; b++) out[v * nb + b] = w[b] / sum;
  }
  return out;
}

// src/core/validate/geometry-limits.ts
var SQRT3_22 = Math.sqrt(3) / 2;
function refinedOutlines(shape) {
  switch (shape.type) {
    case "ellipse":
      return [ellipseOutline(shape)];
    case "rect":
      return [rectOutline(shape.x, shape.y, shape.w, shape.h, shape.radius)];
    case "polygon":
      return [shape.points];
    case "path":
      return flattenPath(shape.d, shape.tolerance).map((s) => s.points);
    default:
      return [];
  }
}
function detailOverrun(shape) {
  const detail = "detail" in shape ? shape.detail : void 0;
  if (detail === void 0) return null;
  let estimate = 0;
  let minDetail = 0;
  for (const ring of refinedOutlines(shape)) {
    if (ring.length < 6) continue;
    let perimeter = 0;
    let twiceArea = 0;
    for (let i = 0, j = ring.length - 2; i + 1 < ring.length; j = i, i += 2) {
      perimeter += Math.hypot(ring[i] - ring[j], ring[i + 1] - ring[j + 1]);
      twiceArea += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
    }
    const area = Math.abs(twiceArea) / 2;
    if (area === 0) continue;
    const vertices = perimeter / detail + area / (detail * detail * SQRT3_22);
    if (vertices <= MAX_DETAIL_VERTICES) continue;
    const n = MAX_DETAIL_VERTICES;
    estimate = Math.max(estimate, vertices);
    minDetail = Math.max(minDetail, (perimeter + Math.sqrt(perimeter * perimeter + 4 * n * area / SQRT3_22)) / (2 * n));
  }
  return estimate > 0 ? { detail, estimate, minDetail } : null;
}
var PATH_NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g;
function overflowingPathNumber(d) {
  for (const [token] of d.matchAll(PATH_NUMBER)) if (!Number.isFinite(parseFloat(token))) return token;
  return null;
}

// src/core/validate/graph.ts
function findCycles(ids, parentOf2) {
  const order = /* @__PURE__ */ new Map();
  ids.forEach((id, i) => {
    if (!order.has(id)) order.set(id, i);
  });
  const state = /* @__PURE__ */ new Map();
  const cycles = [];
  for (const start of order.keys()) {
    const path3 = [];
    let cur = start;
    while (cur !== void 0 && order.has(cur) && !state.has(cur)) {
      state.set(cur, "active");
      path3.push(cur);
      cur = parentOf2(cur);
    }
    if (cur !== void 0 && state.get(cur) === "active") {
      const cycle = path3.slice(path3.indexOf(cur));
      let low = 0;
      for (let k = 1; k < cycle.length; k++) if (order.get(cycle[k]) < order.get(cycle[low])) low = k;
      cycles.push([...cycle.slice(low), ...cycle.slice(0, low)]);
    }
    for (const id of path3) state.set(id, "done");
  }
  return cycles.sort((a, b) => order.get(a[0]) - order.get(b[0]));
}

// src/core/validate/part-bounds.ts
function partSetupBounds(part, textures) {
  let box;
  try {
    box = shapeBounds(part.shape, textures);
  } catch {
    return null;
  }
  if (box === null) return null;
  const stroke = part.stroke;
  if (stroke && stroke.width > 0) {
    const grow = stroke.align === "inside" ? 0 : stroke.align === "outside" ? stroke.width : stroke.width / 2;
    box = [box[0] - grow, box[1] - grow, box[2] + grow, box[3] + grow];
  }
  return box;
}
function shapeBounds(shape, textures) {
  switch (shape.type) {
    case "ellipse":
      return pointsBounds(ellipseOutline(shape));
    case "rect":
      return pointsBounds(rectOutline(shape.x, shape.y, shape.w, shape.h, shape.radius));
    case "polygon":
      return pointsBounds(shape.points);
    case "path": {
      let box = null;
      for (const sub of flattenPath(shape.d, shape.tolerance)) box = union(box, pointsBounds(sub.points));
      return box;
    }
    case "mesh": {
      const used = [];
      for (const i of shape.triangles) used.push(shape.vertices[i * 2], shape.vertices[i * 2 + 1]);
      return pointsBounds(used);
    }
    case "image": {
      const texture = textures.find((t) => t.id === shape.texture);
      const w = shape.w ?? shape.crop?.[2] ?? texture?.width;
      const h = shape.h ?? shape.crop?.[3] ?? texture?.height;
      if (w === void 0 || h === void 0) return null;
      return [Math.min(shape.x, shape.x + w), Math.min(shape.y, shape.y + h), Math.max(shape.x, shape.x + w), Math.max(shape.y, shape.y + h)];
    }
  }
}
function pointsBounds(points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = points[i];
    const y = points[i + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return minX <= maxX ? [minX, minY, maxX, maxY] : null;
}
function union(a, b) {
  if (a === null) return b;
  if (b === null) return a;
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
}

// src/core/validate/checks-scene.ts
var COLOR_HINT = 'use "#rgb", "#rrggbb", "#rrggbbaa", "rgba(r, g, b, a)" or a basic name like "white", "black", "red", "transparent"';
var PATH_HINT = 'supported commands: M L H V C S Q T A Z (absolute and relative), e.g. "M0 0 L100 0 L50 80 Z"';
function checkColor(ctx, value, path3) {
  if (parseColor(value) === null) ctx.sink.error("invalid-color", path3, `invalid color ${q(value)}`, COLOR_HINT);
}
function checkMeta(ctx) {
  checkColor(ctx, ctx.model.meta.background, ["meta", "background"]);
}
function checkParameters(ctx) {
  ctx.checkDuplicateIds("parameters");
  ctx.model.parameters.forEach((p, i) => {
    const at = ["parameters", i];
    if (p.min > p.max) {
      ctx.sink.error("param-range-inverted", [...at, "min"], `min (${p.min}) is greater than max (${p.max})`, 'swap "min" and "max"');
    } else if (p.min === p.max) {
      ctx.sink.warning("param-range-empty", [...at, "max"], `min and max are both ${p.min}, so the parameter cannot move`, 'widen the range, e.g. "min": 0, "max": 1');
    } else if (p.default !== void 0 && (p.default < p.min || p.default > p.max)) {
      const clamped = Math.min(p.max, Math.max(p.min, p.default));
      ctx.sink.warning(
        "param-default-out-of-range",
        [...at, "default"],
        `default ${p.default} is outside [${p.min}, ${p.max}] and will be clamped to ${clamped}`,
        `set "default" within the range, e.g. ${clamped}`
      );
    }
    if (!ctx.boundParams.has(p.id) && !ctx.physicsInputs.has(p.id)) {
      const animated = ctx.animatedParams.get(p.id);
      ctx.sink.info(
        "unused-parameter",
        at,
        `parameter ${q(p.id)} does not drive anything (no binding or physics input uses it)`,
        animated ? `it is animated (${animated}) but has no visible effect; add a binding with "params": [${q(p.id)}]` : `use it in a binding ("params": [${q(p.id)}]) or as a physics input, or remove it`
      );
    }
  });
}
function checkTextures(ctx) {
  ctx.checkDuplicateIds("textures");
  ctx.model.textures.forEach((t, i) => {
    if (t.path.trim() === "") {
      ctx.sink.error("texture-empty-path", ["textures", i, "path"], `texture ${q(t.id)} has an empty path`, "a PNG path relative to the model file, or a data:image/png;base64,... URI");
    }
    if (!ctx.usedTextures.has(t.id)) {
      ctx.sink.info("unused-texture", ["textures", i], `texture ${q(t.id)} is not used by any image or mesh shape`, 'reference it from a part shape ("texture") or remove it');
    }
  });
}
function checkBones(ctx) {
  ctx.checkDuplicateIds("bones");
  const { bones } = ctx.ids;
  ctx.model.bones.forEach((b, i) => {
    if (b.color !== void 0) checkColor(ctx, b.color, ["bones", i, "color"]);
    if (b.parent == null || bones.has(b.parent)) return;
    const path3 = ["bones", i, "parent"];
    const section = ctx.sectionOf(b.parent);
    if (section) {
      ctx.sink.error("invalid-parent", path3, `${q(b.parent)} is a ${SINGULAR[section]}; a bone's parent must be another bone`, "bones can only be parented to bones (parent warps and parts to bones instead)");
    } else {
      ctx.sink.error("unknown-bone", path3, `unknown parent bone ${q(b.parent)}`, referenceHint(b.parent, ctx.idsOf("bones"), "bones"));
    }
  });
  for (const cycle of findCycles(ctx.model.bones.map((b) => b.id), (id) => ctx.boneParent(id))) {
    ctx.sink.error(
      "bone-cycle",
      ["bones", bones.get(cycle[0]), "parent"],
      `bone parent cycle: ${[...cycle, cycle[0]].map(q).join(" \u2192 ")}`,
      'a bone cannot be its own ancestor; remove "parent" from one of these bones'
    );
  }
}
function checkDeformerParent(ctx, owner, parent, path3) {
  const { bones, warps } = ctx.ids;
  if (bones.has(parent) || warps.has(parent)) return;
  const section = ctx.sectionOf(parent);
  if (section) {
    const hint = owner === "part" && section === "parts" ? `parts cannot be nested; parent it to the bone or warp that ${q(parent)} follows, or use "mask": [${q(parent)}] to clip it` : "parent it to a bone or warp id";
    ctx.sink.error("invalid-parent", path3, `${q(parent)} is a ${SINGULAR[section]}; a ${owner}'s parent must be a bone or warp`, hint);
    return;
  }
  ctx.sink.error(
    "unknown-parent",
    path3,
    `unknown parent ${q(parent)} (must be a bone or warp id)`,
    referenceHint(parent, [...ctx.idsOf("bones"), ...ctx.idsOf("warps")], "bones or warps")
  );
}
function checkWarps(ctx) {
  ctx.checkDuplicateIds("warps");
  const { bones, warps } = ctx.ids;
  ctx.model.warps.forEach((w, i) => {
    const bone = bones.get(w.id);
    if (bone !== void 0 && warps.get(w.id) === i) {
      ctx.sink.error(
        "duplicate-id",
        ["warps", i, "id"],
        `warp id ${q(w.id)} is already used by bone ${toPointer(["bones", bone])}`,
        `bones and warps share one id namespace (either can be a "parent"); rename one of them, e.g. ${q(`${w.id}Warp`)}`
      );
    }
    if (w.parent !== void 0) checkDeformerParent(ctx, "warp", w.parent, ["warps", i, "parent"]);
  });
  const warpParent = (id) => {
    const w = ctx.model.warps[warps.get(id)];
    return w.parent !== void 0 && warps.has(w.parent) ? w.parent : void 0;
  };
  for (const cycle of findCycles(ctx.model.warps.map((w) => w.id), warpParent)) {
    ctx.sink.error(
      "warp-cycle",
      ["warps", warps.get(cycle[0]), "parent"],
      `warp parent cycle: ${[...cycle, cycle[0]].map(q).join(" \u2192 ")}`,
      "a warp cannot be nested inside itself; parent one of them to a bone or leave it in model space"
    );
  }
  ctx.model.warps.forEach((w, i) => {
    if (w.parent === void 0 || bones.has(w.parent)) return;
    const parentIndex = warps.get(w.parent);
    if (parentIndex !== void 0 && parentIndex !== i) checkWarpInsideParent(ctx, i, parentIndex);
  });
  ctx.model.warps.forEach((w, i) => {
    if (ctx.parentRefs.has(w.id)) return;
    const driven = ctx.drivenWarps.has(w.id);
    ctx.sink.info(
      "unused-warp",
      ["warps", i],
      driven ? `warp ${q(w.id)} is bound/animated but deforms nothing (no part or warp has it as parent)` : `warp ${q(w.id)} has no children and nothing drives it`,
      driven ? `set "parent": ${q(w.id)} on the parts it should deform` : `parent parts to it and bind "warp:${w.id}.offsets", or remove it`
    );
  });
}
function px(n) {
  const r = Number(n.toFixed(2));
  return String(Object.is(r, -0) ? 0 : r);
}
function fmtRect(r) {
  return `[${r.map(px).join(", ")}]`;
}
function followedBone(ctx, warpIndex) {
  const seen = /* @__PURE__ */ new Set();
  for (let i = warpIndex; i !== void 0 && !seen.has(i); ) {
    seen.add(i);
    const parent = ctx.model.warps[i].parent;
    if (parent === void 0) return void 0;
    if (ctx.ids.bones.has(parent)) return parent;
    i = ctx.ids.warps.get(parent);
  }
  return void 0;
}
function checkWarpInsideParent(ctx, i, parentIndex) {
  const child = ctx.model.warps[i];
  const parent = ctx.model.warps[parentIndex];
  const [x, y, w, h] = child.rect;
  const [px0, py0, pw, ph] = parent.rect;
  const EPS3 = 1e-6;
  const sides = [
    ["on the left", px0 - x],
    ["at the top", py0 - y],
    ["on the right", x + w - (px0 + pw)],
    ["at the bottom", y + h - (py0 + ph)]
  ];
  const out = sides.filter(([, by]) => by > EPS3);
  if (out.length === 0) return;
  const ux = Math.min(x, px0);
  const uy = Math.min(y, py0);
  const union2 = [ux, uy, Math.max(x + w, px0 + pw) - ux, Math.max(y + h, py0 + ph) - uy];
  const bone = followedBone(ctx, parentIndex);
  const reparent = bone !== void 0 ? `, or parent ${q(child.id)} to bone ${q(bone)} (which ${q(parent.id)} follows) instead` : "";
  ctx.sink.warning(
    "warp-outside-parent",
    ["warps", i, "rect"],
    `warp ${q(child.id)} rect ${fmtRect(child.rect)} extends outside its parent warp ${q(parent.id)} rect ${fmtRect(parent.rect)} by ${out.map(([side, by]) => `${px(by)} px ${side}`).join(", ")}; lattice points there are extrapolated from ${q(parent.id)}'s edge cells, so they drift or stretch more than the parent's border when it deforms`,
    `enlarge ${q(parent.id)} to cover it ("rect": ${fmtRect(union2)}), shrink this rect to fit inside ${fmtRect(parent.rect)}${reparent}`
  );
}
function checkParts(ctx) {
  ctx.checkDuplicateIds("parts");
  ctx.model.parts.forEach((part, i) => {
    const at = ["parts", i];
    if (part.parent !== void 0) {
      if (part.skin) {
        ctx.sink.error("skin-with-parent", [...at, "parent"], `part ${q(part.id)} has both "parent" and "skin"`, 'remove "parent": a skinned part already follows its skin bones');
      } else {
        checkDeformerParent(ctx, "part", part.parent, [...at, "parent"]);
      }
    }
    if (checkShape(ctx, part.shape, [...at, "shape"])) {
      checkDetail(ctx, part.shape, [...at, "shape"]);
      checkPartInsideWarp(ctx, i);
    } else {
      ctx.brokenShapes.add(part.id);
    }
    checkSkin(ctx, part, at);
    checkPaint(ctx, part, at);
    part.mask?.forEach((m, j) => {
      if (m === part.id) {
        ctx.sink.error("mask-self", [...at, "mask", j], `part ${q(part.id)} cannot mask itself`, "list the parts whose shapes should clip this one (e.g. the eye white for an iris)");
      } else {
        ctx.checkRef("parts", m, [...at, "mask", j]);
      }
    });
  });
}
var PART_OUTSIDE_WARP_TOLERANCE = 0.5;
function checkPartInsideWarp(ctx, partIndex) {
  const part = ctx.model.parts[partIndex];
  if (part.parent === void 0 || part.skin || ctx.ids.bones.has(part.parent)) return;
  const warpIndex = ctx.ids.warps.get(part.parent);
  if (warpIndex === void 0) return;
  const box = partSetupBounds(part, ctx.model.textures);
  if (box === null) return;
  const warp = ctx.model.warps[warpIndex];
  const [wx, wy, ww, wh] = warp.rect;
  const [x0, y0, x1, y1] = box;
  const left = wx - x0;
  const top = wy - y0;
  const right = x1 - (wx + ww);
  const bottom = y1 - (wy + wh);
  const tol = PART_OUTSIDE_WARP_TOLERANCE;
  const sides = [
    ["on the left", left],
    ["at the top", top],
    ["on the right", right],
    ["at the bottom", bottom]
  ];
  const out = sides.filter(([, by]) => by > tol);
  if (out.length === 0) return;
  const NOISE = 1e-6;
  const cx0 = left > tol ? Math.floor(x0 + NOISE) : wx;
  const cy0 = top > tol ? Math.floor(y0 + NOISE) : wy;
  const cx1 = right > tol ? Math.ceil(x1 - NOISE) : wx + ww;
  const cy1 = bottom > tol ? Math.ceil(y1 - NOISE) : wy + wh;
  const cover = [cx0, cy0, cx1 - cx0, cy1 - cy0];
  const stroke = part.stroke && part.stroke.width > 0 && part.stroke.align !== "inside" ? " incl. stroke" : "";
  ctx.sink.warning(
    "part-outside-warp",
    ["parts", partIndex, "parent"],
    `part ${q(part.id)} (setup bounds ${fmtRect([x0, y0, x1 - x0, y1 - y0])}${stroke}) extends outside its parent warp ${q(warp.id)} rect ${fmtRect(warp.rect)} by ${out.map(([side, by]) => `${px(by)} px ${side}`).join(", ")}; vertices there are extrapolated from ${q(warp.id)}'s edge cells, so they drift or stretch more than the warp's border when it deforms`,
    `enlarge ${q(warp.id)} to cover it ("rect": ${fmtRect(cover)}; its lattice points move with the rect, so re-check its offset keyforms)${reparentHint(ctx, part.id, warpIndex, box)}`
  );
}
function reparentHint(ctx, partId, warpIndex, box) {
  const warp = ctx.model.warps[warpIndex];
  const tol = PART_OUTSIDE_WARP_TOLERANCE;
  const seen = /* @__PURE__ */ new Set([warpIndex]);
  for (let parent = warp.parent; parent !== void 0 && !ctx.ids.bones.has(parent); ) {
    const i = ctx.ids.warps.get(parent);
    if (i === void 0 || seen.has(i)) break;
    seen.add(i);
    const w = ctx.model.warps[i];
    const [x, y, ww, wh] = w.rect;
    if (box[0] >= x - tol && box[1] >= y - tol && box[2] <= x + ww + tol && box[3] <= y + wh + tol) {
      return `, or parent ${q(partId)} to warp ${q(w.id)} (an ancestor of ${q(warp.id)} whose rect ${fmtRect(w.rect)} contains it)`;
    }
    parent = w.parent;
  }
  const bone = followedBone(ctx, warpIndex);
  return bone !== void 0 ? `, or parent ${q(partId)} to bone ${q(bone)} (which ${q(warp.id)} follows; give it its own warp there if it must bend)` : "";
}
function checkShape(ctx, shape, at) {
  const { sink } = ctx;
  switch (shape.type) {
    case "polygon": {
      const n = shape.points.length;
      if (n % 2 !== 0) {
        sink.error("polygon-odd-length", [...at, "points"], `"points" has ${n} numbers; it must be an even-length list [x0, y0, x1, y1, ...]`, "every point needs both an x and a y");
        return false;
      }
      if (n < 6) {
        sink.error("polygon-too-few-points", [...at, "points"], `a polygon needs at least 3 points, got ${n / 2}`, 'e.g. "points": [0, 0, 100, 0, 50, 80]');
        return false;
      }
      return true;
    }
    case "path": {
      const overflow2 = overflowingPathNumber(shape.d);
      if (overflow2 !== null) {
        sink.error("path-syntax", [...at, "d"], `invalid SVG path: number ${q(overflow2)} is too large`, "path numbers must be finite");
        return false;
      }
      try {
        parsePath(shape.d);
      } catch (e) {
        if (!(e instanceof PathSyntaxError)) throw e;
        sink.error("path-syntax", [...at, "d"], `invalid SVG path: ${e.message}`, PATH_HINT);
        return false;
      }
      return true;
    }
    case "mesh":
      return checkMesh(ctx, shape, at);
    case "image":
      ctx.checkRef("textures", shape.texture, [...at, "texture"]);
      return true;
    default:
      return true;
  }
}
function checkMesh(ctx, mesh, at) {
  const { sink } = ctx;
  let ok = true;
  const vertexCount = Math.floor(mesh.vertices.length / 2);
  if (mesh.vertices.length % 2 !== 0) {
    sink.error("mesh-odd-vertices", [...at, "vertices"], `"vertices" has ${mesh.vertices.length} numbers; it must be an even-length list [x0, y0, x1, y1, ...]`);
    ok = false;
  }
  if (mesh.triangles.length % 3 !== 0) {
    sink.error("mesh-triangles-length", [...at, "triangles"], `"triangles" has ${mesh.triangles.length} indices; it must be a multiple of 3 (one triple per triangle)`);
    ok = false;
  } else if (mesh.triangles.length === 0) {
    sink.warning("mesh-empty", [...at, "triangles"], "the mesh has no triangles, so nothing is drawn", 'e.g. "triangles": [0, 1, 2]');
  }
  const bad = mesh.triangles.flatMap((v, k) => v >= vertexCount ? [k] : []);
  if (bad.length) {
    const k = bad[0];
    const more = bad.length > 1 ? ` (+${bad.length - 1} more out-of-range)` : "";
    sink.error(
      "mesh-index-out-of-range",
      [...at, "triangles", k],
      `triangle index ${mesh.triangles[k]} is out of range: the mesh has ${vertexCount} vertices (valid 0..${vertexCount - 1})${more}`
    );
    ok = false;
  }
  if (mesh.uvs !== void 0) {
    if (mesh.uvs.length !== mesh.vertices.length) {
      sink.error("mesh-uv-count", [...at, "uvs"], `"uvs" has ${mesh.uvs.length} numbers but "vertices" has ${mesh.vertices.length}; they need one [u, v] per vertex`);
      ok = false;
    }
    if (mesh.texture === void 0) {
      sink.warning("mesh-uvs-without-texture", [...at, "uvs"], '"uvs" are ignored without a "texture"', 'add "texture": "<textureId>" or remove "uvs"');
    }
  } else if (mesh.texture !== void 0) {
    sink.error(
      "mesh-missing-uvs",
      [...at, "uvs"],
      `a textured mesh needs "uvs" to sample ${q(mesh.texture)}`,
      'add "uvs": one [u, v] pair per vertex (0..1 across the texture), in "vertices" order'
    );
  }
  if (mesh.texture !== void 0) ctx.checkRef("textures", mesh.texture, [...at, "texture"]);
  return ok;
}
function checkDetail(ctx, shape, at) {
  const overrun = detailOverrun(shape);
  if (overrun === null) return;
  ctx.sink.error(
    "detail-too-fine",
    [...at, "detail"],
    `detail ${overrun.detail} would refine this shape into ~${Math.round(overrun.estimate)} vertices (limit ${MAX_DETAIL_VERTICES})`,
    `use "detail" >= ${roundUp(overrun.minDetail)} (8\u201316 px is typical for parts in warps or skinned parts)`
  );
}
function roundUp(x) {
  const step = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Number((Math.ceil(x / step) * step).toPrecision(2));
}
function checkSkin(ctx, part, at) {
  const skin = part.skin;
  if (!skin) return;
  const skinAt = [...at, "skin"];
  const seen = /* @__PURE__ */ new Set();
  skin.bones.forEach((b, j) => {
    if (seen.has(b)) {
      ctx.sink.warning("skin-duplicate-bone", [...skinAt, "bones", j], `bone ${q(b)} is listed twice`, "list each influencing bone once");
    }
    seen.add(b);
    ctx.checkRef("bones", b, [...skinAt, "bones", j]);
  });
  if (skin.weights === "auto") return;
  const weights = skin.weights;
  const weightsAt = [...skinAt, "weights"];
  if (part.shape.type !== "mesh") {
    ctx.sink.error("skin-weights-not-mesh", weightsAt, `explicit weights need a mesh shape, but this part's shape is ${q(part.shape.type)}`, 'use "weights": "auto", or convert the part to a mesh shape');
    return;
  }
  const vertexCount = Math.floor(part.shape.vertices.length / 2);
  if (weights.length !== vertexCount) {
    ctx.sink.error("skin-weights-count", weightsAt, `${weights.length} weight rows for ${vertexCount} vertices; there must be one row per vertex`);
  }
  const width = skin.bones.length;
  const wrongRows = weights.flatMap((row, j) => row.length !== width ? [j] : []);
  if (wrongRows.length) {
    const j = wrongRows[0];
    const more = wrongRows.length > 1 ? ` (${wrongRows.length - 1} more rows too)` : "";
    ctx.sink.error(
      "skin-weights-row-length",
      [...weightsAt, j],
      `weight row ${j} has ${weights[j].length} values but the skin has ${width} bones${more}`,
      `one weight per bone in "bones" order: ${formatQuotedList(skin.bones)}`
    );
  }
  const zeroRows = weights.flatMap((row, j) => row.length === width && Math.abs(row.reduce((s, w) => s + w, 0)) <= 1e-12 ? [j] : []);
  if (zeroRows.length) {
    const more = zeroRows.length > 1 ? ` (and ${zeroRows.length - 1} more)` : "";
    ctx.sink.warning(
      "skin-weights-zero-row",
      [...weightsAt, zeroRows[0]],
      `the weights of vertex ${zeroRows[0]} sum to 0${more}, so no bone moves it`,
      "give every vertex non-negative weights with at least one above 0"
    );
  }
}
function checkPaint(ctx, part, at) {
  if (part.fill !== void 0) checkFill(ctx, part.fill, [...at, "fill"]);
  checkColor(ctx, part.tint, [...at, "tint"]);
  if (part.stroke) checkColor(ctx, part.stroke.color, [...at, "stroke", "color"]);
}
function checkFill(ctx, fill, at) {
  if (typeof fill === "string") return checkColor(ctx, fill, at);
  if (fill.type === "solid") return checkColor(ctx, fill.color, [...at, "color"]);
  fill.stops.forEach(([, color2], k) => checkColor(ctx, color2, [...at, "stops", k, 1]));
}

// src/core/values.ts
var ValueError = class extends Error {
  constructor(message, hint) {
    super(message);
    this.hint = hint;
  }
  hint;
};
function isSparse(raw) {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}
function normalizeValue(raw, target) {
  const { valueType } = target;
  switch (valueType) {
    case "number":
      if (typeof raw === "number" && Number.isFinite(raw)) return raw;
      throw new ValueError(`expected a number, got ${describe(raw)}`);
    case "boolean":
      if (typeof raw === "boolean") return raw ? 1 : 0;
      if (typeof raw === "number") return raw >= 0.5 ? 1 : 0;
      throw new ValueError(`expected true/false, got ${describe(raw)}`);
    case "color": {
      if (typeof raw !== "string") throw new ValueError(`expected a color string, got ${describe(raw)}`, 'e.g. "#ff8800" or "rgba(255,128,0,0.5)"');
      const c = parseColor(raw);
      if (!c) throw new ValueError(`invalid color "${raw}"`, 'use "#rrggbb", "#rrggbbaa" or "rgba(r,g,b,a)"');
      return c;
    }
    case "path": {
      if (typeof raw !== "string") throw new ValueError(`expected an SVG path string, got ${describe(raw)}`);
      const p = tryParsePath(raw);
      if (!p) throw new ValueError(`invalid SVG path "${raw.slice(0, 60)}"`);
      const setup = target.setup;
      if (p.template !== setup.template) {
        throw new ValueError(
          `path structure differs from the setup path`,
          `keyform paths must use the same commands in the same order as the setup path: "${setup.template}" (got "${p.template}")`
        );
      }
      return p;
    }
    case "points": {
      const setup = target.setup;
      const count = target.pointCount ?? setup.length / 2;
      if (Array.isArray(raw)) {
        if (raw.length !== count * 2 || raw.some((v) => typeof v !== "number" || !Number.isFinite(v))) {
          throw new ValueError(
            `expected ${count * 2} numbers (${count} points), got ${Array.isArray(raw) ? raw.length : describe(raw)}`,
            `or use a sparse map {"<pointIndex>": [x, y]} to change only some points`
          );
        }
        return raw.slice();
      }
      if (isSparse(raw)) {
        const out = setup.slice();
        for (const [k, v] of Object.entries(raw)) {
          const idx = Number(k);
          if (!Number.isInteger(idx) || idx < 0 || idx >= count) {
            throw new ValueError(`point index ${k} out of range (0..${count - 1})`);
          }
          if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) {
            throw new ValueError(`point ${k} must be [x, y]`);
          }
          out[idx * 2] = v[0];
          out[idx * 2 + 1] = v[1];
        }
        return out;
      }
      throw new ValueError(`expected a point list or sparse point map, got ${describe(raw)}`);
    }
  }
}
function describe(raw) {
  if (Array.isArray(raw)) return `array(${raw.length})`;
  if (raw === null) return "null";
  if (typeof raw === "string") return `"${raw.length > 40 ? raw.slice(0, 40) + "\u2026" : raw}"`;
  return typeof raw === "object" ? "object" : String(raw);
}
function cloneValue(v) {
  if (typeof v === "number") return v;
  if (Array.isArray(v)) return v.slice();
  return { template: v.template, commands: v.commands, nums: v.nums.slice() };
}
function lerpValue(a, b, t) {
  if (typeof a === "number") return a + (b - a) * t;
  if (Array.isArray(a)) {
    const bb = b;
    const out = new Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] + (bb[i] - a[i]) * t;
    return out;
  }
  const bp = b;
  const nums2 = new Array(a.nums.length);
  for (let i = 0; i < nums2.length; i++) nums2[i] = a.nums[i] + (bp.nums[i] - a.nums[i]) * t;
  return { template: a.template, commands: a.commands, nums: nums2 };
}
function blendValues(values, weights) {
  if (typeof values[0] === "number") {
    let sum = 0;
    for (let k = 0; k < values.length; k++) sum += values[k] * weights[k];
    return sum;
  }
  const out = cloneValue(values[0]);
  scaleInPlace(out, weights[0]);
  for (let k = 1; k < values.length; k++) addScaledInPlace(out, values[k], weights[k]);
  return out;
}
function scaleInPlace(v, s) {
  if (typeof v === "number") throw new Error("scaleInPlace on number");
  const arr = Array.isArray(v) ? v : v.nums;
  for (let i = 0; i < arr.length; i++) arr[i] *= s;
}
function addScaledInPlace(acc, v, s) {
  const a = Array.isArray(acc) ? acc : acc.nums;
  const b = Array.isArray(v) ? v : v.nums;
  for (let i = 0; i < a.length; i++) a[i] += b[i] * s;
}
var ValueAccumulator = class {
  constructor(setup) {
    this.setup = setup;
    this.acc = cloneValue(setup);
  }
  setup;
  acc;
  touched = false;
  add(value, weight = 1) {
    this.touched = true;
    const s = this.setup;
    if (typeof s === "number") {
      this.acc = this.acc + weight * (value - s);
      return;
    }
    const a = Array.isArray(this.acc) ? this.acc : this.acc.nums;
    const v = Array.isArray(value) ? value : value.nums;
    const sv = Array.isArray(s) ? s : s.nums;
    for (let i = 0; i < a.length; i++) a[i] += weight * (v[i] - sv[i]);
  }
  /** Replace the accumulated value (used by parameter-style absolute overrides). */
  set(value) {
    this.touched = true;
    this.acc = cloneValue(value);
  }
  get changed() {
    return this.touched;
  }
  result() {
    return this.acc;
  }
};
function valueToJSON(v, type) {
  switch (type) {
    case "color":
      return formatColor(v);
    case "path":
      return formatPath(v);
    case "points":
      return v.map((n) => +n.toFixed(3));
    default:
      return +v.toFixed(4);
  }
}

// src/core/validate/checks-motion.ts
var ADDRESS_HINT = 'addresses look like "bone:<id>.rotation", "part:<id>.opacity", "part:<id>.shape.rx", "warp:<id>.offsets" or "ik:<id>.mix"';
var MISSING_KEYS_SHOWN = 8;
function checkTarget(ctx, raw, path3, allowParam) {
  try {
    const address = parseAddress(raw);
    if (address.kind === "param" && !allowParam) {
      ctx.sink.error(
        "binding-param-target",
        path3,
        `bindings cannot target a parameter (${q(raw)})`,
        "bindings turn parameter values into property values; drive parameters from animations or physics, and bind the property the parameter should control"
      );
      return null;
    }
    if (address.kind === "part" && address.prop[0] === "shape" && ctx.brokenShapes.has(address.id)) return null;
    return resolveTarget(ctx.model, address);
  } catch (e) {
    if (!(e instanceof AddressError)) throw e;
    ctx.sink.error("invalid-target", path3, e.message, e.hint ?? ADDRESS_HINT);
    return null;
  }
}
function checkValue(ctx, raw, target, path3) {
  const overflow2 = target.valueType === "path" && typeof raw === "string" ? overflowingPathNumber(raw) : null;
  if (overflow2 !== null) {
    ctx.sink.error("invalid-value", path3, `SVG path number ${q(overflow2)} is too large for ${q(target.key)}`, "path numbers must be finite");
    return null;
  }
  try {
    return normalizeValue(raw, target);
  } catch (e) {
    if (!(e instanceof ValueError)) throw e;
    ctx.sink.error("invalid-value", path3, `${e.message} for ${q(target.key)}`, e.hint);
    return null;
  }
}
function fmtNum(n) {
  return String(Object.is(n, -0) ? 0 : n);
}
function fmtAt(at) {
  return `[${at.map(fmtNum).join(", ")}]`;
}
function checkBindings(ctx) {
  ctx.checkDuplicateIds("bindings");
  ctx.model.bindings.forEach((b, i) => {
    const at = ["bindings", i];
    const target = checkTarget(ctx, b.target, [...at, "target"], false);
    const seen = /* @__PURE__ */ new Set();
    b.params.forEach((p, j) => {
      if (seen.has(p)) {
        ctx.sink.error("binding-duplicate-param", [...at, "params", j], `parameter ${q(p)} is listed twice`, "each driving parameter may appear once");
      } else {
        ctx.checkRef("parameters", p, [...at, "params", j]);
      }
      seen.add(p);
    });
    let gridOk = seen.size === b.params.length;
    const values = [];
    b.keys.forEach((key, j) => {
      const keyAt = [...at, "keys", j];
      if (key.at.length !== b.params.length) {
        gridOk = false;
        ctx.sink.error(
          "binding-at-length",
          [...keyAt, "at"],
          `"at" has ${key.at.length} value(s) but the binding has ${b.params.length} parameter(s) (${formatQuotedList(b.params)})`,
          `one value per parameter, in "params" order, e.g. "at": ${fmtAt(b.params.map(() => 0))}`
        );
      } else {
        key.at.forEach((v, d) => {
          const p = ctx.param(b.params[d]);
          if (p && p.min <= p.max && (v < p.min || v > p.max)) {
            ctx.sink.warning(
              "binding-key-out-of-range",
              [...keyAt, "at", d],
              `${q(p.id)} value ${fmtNum(v)} is outside its range [${p.min}, ${p.max}]`,
              "the parameter is clamped to its range, so this keyform is never reached exactly"
            );
          }
        });
      }
      if (target) values.push(checkValue(ctx, key.value, target, [...keyAt, "value"]));
    });
    if (gridOk) checkGrid(ctx, b, at);
    if (target && values.length > 0 && values.every((v) => v !== null)) checkBindingEffect(ctx, b, at, target, values);
  });
}
var NO_EFFECT_EPS = 1e-9;
function sameAsSetup(v, setup) {
  if (typeof v === "number") return Math.abs(v - setup) <= NO_EFFECT_EPS;
  const a = Array.isArray(v) ? v : v.nums;
  const s = Array.isArray(setup) ? setup : setup.nums;
  return a.length === s.length && a.every((x, k) => Math.abs(x - s[k]) <= NO_EFFECT_EPS);
}
function setupKnown(model, target) {
  const { address } = target;
  if (address.kind !== "part" || address.prop[0] !== "shape") return true;
  const field = address.prop[1];
  const shape = model.parts.find((p) => p.id === address.id)?.shape;
  if (shape?.type !== "image" || field !== "w" && field !== "h" || shape[field] !== void 0 || shape.crop) return true;
  const texture = model.textures.find((t) => t.id === shape.texture);
  return texture?.[field === "w" ? "width" : "height"] !== void 0;
}
function describeSetup(target) {
  const s = target.setup;
  switch (target.valueType) {
    case "number":
      return `its setup value ${fmtNum(s)}`;
    case "boolean":
      return `its setup value ${s ? "true" : "false"}`;
    case "color":
      return `its setup color ${q(formatColor(s))}`;
    case "path":
      return "its setup path";
    case "points":
      return "its setup points";
  }
}
function checkBindingEffect(ctx, b, at, target, values) {
  if (!setupKnown(ctx.model, target) || !values.every((v) => sameAsSetup(v, target.setup))) return;
  const n = values.length;
  const keyforms = n === 1 ? "its only keyform" : `all ${n} keyforms`;
  const driven = `driven by ${formatQuotedList(b.params)}`;
  if (target.address.kind === "warp") {
    ctx.sink.info(
      "binding-no-effect",
      at,
      `binding on ${q(target.key)} (${driven}) has no effect: ${keyforms} are all-zero offsets, so the lattice never moves`,
      `warp offsets are relative to the rest lattice: give the keyforms away from the rest pose non-zero offsets (e.g. "value": {"4": [8, 0]} moves point 4 right by 8 px), fix "target" if it names the wrong warp, or remove the binding`
    );
    return;
  }
  ctx.sink.info(
    "binding-no-effect",
    at,
    `binding on ${q(target.key)} (${driven}) has no effect: ${keyforms} equal ${describeSetup(target)}, so the property never changes`,
    `keyform values are absolute (only warp offsets are relative), so an offset of 0 written as the value, or the setup value everywhere, does nothing: write the value the property should have at each "at" (e.g. setup \xB1 the change at the parameter's ends; the bind op with "relative": true converts offsets for you), fix "target" if it names the wrong property, or remove the binding`
  );
}
function checkGrid(ctx, b, at) {
  const dims = b.params.length;
  const axes = Array.from({ length: dims }, (_, d) => [...new Set(b.keys.map((k) => k.at[d]))].sort((x, y) => x - y));
  const gridKey = (values) => values.map(fmtNum).join(",");
  const first = /* @__PURE__ */ new Map();
  b.keys.forEach((key, j) => {
    const id = gridKey(key.at);
    const prev = first.get(id);
    if (prev === void 0) {
      first.set(id, j);
    } else {
      ctx.sink.error(
        "binding-duplicate-key",
        [...at, "keys", j],
        `duplicate keyform at ${fmtAt(key.at)} (same "at" as ${toPointer([...at, "keys", prev])})`,
        'remove one of them or give it a different "at"'
      );
    }
  });
  const total = axes.reduce((n, axis) => n * axis.length, 1);
  const missingCount = total - first.size;
  if (missingCount <= 0) return;
  const missing = [];
  const idx = new Array(dims).fill(0);
  while (missing.length < MISSING_KEYS_SHOWN) {
    const combo = idx.map((k, d2) => axes[d2][k]);
    if (!first.has(gridKey(combo))) missing.push(combo);
    let d = dims - 1;
    while (d >= 0 && ++idx[d] === axes[d].length) idx[d--] = 0;
    if (d < 0) break;
  }
  const grid = b.params.map((p, d) => `${p} {${axes[d].map(fmtNum).join(", ")}}`).join(" \xD7 ");
  const shown2 = missing.map(fmtAt).join(", ");
  const rest = missingCount > missing.length ? `, \u2026 (+${missingCount - missing.length} more)` : "";
  ctx.sink.error(
    "binding-grid-incomplete",
    [...at, "keys"],
    `keyforms do not form a full grid: ${grid} needs ${total} keys, ${missingCount} missing`,
    `add keys with "at": ${shown2}${rest}`
  );
}
function checkIk(ctx) {
  ctx.checkDuplicateIds("ik");
  ctx.model.ik.forEach((c, i) => {
    const at = ["ik", i];
    const bonesOk = c.bones.map((b, j) => ctx.checkRef("bones", b, [...at, "bones", j])).every(Boolean);
    const targetOk = ctx.checkRef("bones", c.target, [...at, "target"]);
    if (!bonesOk) return;
    if (c.bones.length === 2) {
      const [first, second] = c.bones;
      if (first === second) {
        ctx.sink.error("ik-not-chain", [...at, "bones", 1], `the chain lists ${q(first)} twice`, "use one bone for aim IK, or [parent, child] for two-bone IK");
      } else if (ctx.boneParent(second) !== first) {
        const actual = ctx.boneParent(second);
        const hint = ctx.boneParent(first) === second ? `the order is reversed: use [${q(second)}, ${q(first)}] (parent first)` : `${q(second)}'s parent is ${actual === void 0 ? "none" : q(actual)}; two-bone IK needs [parent, child] where the child's "parent" is the first bone`;
        ctx.sink.error("ik-not-chain", [...at, "bones", 1], `${q(second)} is not a direct child of ${q(first)}`, hint);
      }
    }
    checkIkOptions(ctx, i);
    if (!targetOk) return;
    if (c.bones.includes(c.target)) {
      ctx.sink.error("ik-target-in-chain", [...at, "target"], `IK target ${q(c.target)} is one of the chain bones`, "use a separate target bone outside the chain (e.g. a child of the root)");
      return;
    }
    const chainBone = ctx.boneAncestors(c.target).find((b) => c.bones.includes(b));
    if (chainBone !== void 0) {
      ctx.sink.error(
        "ik-target-in-chain",
        [...at, "target"],
        `IK target ${q(c.target)} is a descendant of chain bone ${q(chainBone)}, so it moves with the chain it should pull`,
        "parent the target to a bone outside the chain (e.g. the root)"
      );
    }
  });
}
function px2(n) {
  const r = Number(n.toFixed(2));
  return String(Object.is(r, -0) ? 0 : r);
}
function setupReach(ctx, bones) {
  const worlds = bones.map((b2) => ctx.boneSetupWorld(b2));
  if (worlds.some((w2) => w2 === null)) return null;
  const last = bones[bones.length - 1];
  const w = worlds[worlds.length - 1];
  const length = ctx.model.bones[ctx.ids.bones.get(last)].length * Math.hypot(w[0], w[1]);
  if (bones.length === 1) return length;
  const [a, b] = worlds;
  return Math.hypot(b[4] - a[4], b[5] - a[5]) + length;
}
function checkIkOptions(ctx, i) {
  const c = ctx.model.ik[i];
  const at = ["ik", i];
  const softness = c.softness ?? 0;
  if (c.bones.length === 1) {
    if (softness > 0) {
      ctx.sink.warning(
        "ik-softness-one-bone",
        [...at, "softness"],
        `softness has no effect on a one-bone (aim) IK constraint`,
        'remove "softness"; it eases a two-bone chain [parent, child] into full extension (one-bone IK only aims, and "stretch" scales its length)'
      );
    }
    const bone = ctx.model.bones[ctx.ids.bones.get(c.bones[0])];
    if (c.stretch && bone.length === 0) {
      ctx.sink.warning(
        "ik-stretch-zero-length",
        [...at, "stretch"],
        `stretch has no effect: bone ${q(bone.id)} has length 0, so there is no length to scale toward the target`,
        `give ${q(bone.id)} a "length" (the distance from its joint to its tip), or remove "stretch"`
      );
    }
    return;
  }
  if (softness <= 0 || ctx.boneParent(c.bones[1]) !== c.bones[0]) return;
  const reach = setupReach(ctx, c.bones);
  if (reach === null || !(reach > 0) || softness < reach) return;
  ctx.sink.warning(
    "ik-softness-too-large",
    [...at, "softness"],
    `softness ${px2(softness)} px is at least the chain's reach ${px2(reach)} px (setup pose), so the chain bends short of every target and never straightens before it is ${px2(2 * reach)} px away`,
    `use a softness well below the reach, typically 5\u201315% of it (e.g. ${px2(Math.max(0.5, reach * 0.1))})`
  );
}
function checkPhysics(ctx) {
  ctx.checkDuplicateIds("physics");
  ctx.model.physics.forEach((g, i) => {
    const at = ["physics", i];
    g.inputs.forEach((input, j) => ctx.checkRef("parameters", input.param, [...at, "inputs", j, "param"]));
    const inputs = new Set(g.inputs.map((input) => input.param));
    g.outputs.forEach((out, j) => {
      const outAt = [...at, "outputs", j];
      const exists = ctx.checkRef("parameters", out.param, [...outAt, "param"]);
      if (out.segment >= g.segments.length) {
        ctx.sink.error(
          "physics-bad-segment",
          [...outAt, "segment"],
          `segment ${out.segment} does not exist: the chain has ${g.segments.length} segment(s) (0..${g.segments.length - 1})`,
          'use -1 (or omit "segment") for the last segment'
        );
      }
      if (!exists) return;
      const track = ctx.animatedParams.get(out.param);
      if (track !== void 0) {
        ctx.sink.warning(
          "physics-output-animated",
          [...outAt, "param"],
          `physics output ${q(out.param)} is also animated (${track}); physics overwrites it every frame`,
          "animate one of the physics inputs instead, or remove the track"
        );
      }
      if (inputs.has(out.param)) {
        ctx.sink.warning(
          "physics-feedback",
          [...outAt, "param"],
          `${q(out.param)} is both an input and an output of this physics group`,
          "feed the pendulum from a different parameter (e.g. the head angle) to avoid a feedback loop"
        );
      }
    });
  });
}
function checkAnimations(ctx) {
  ctx.checkDuplicateIds("animations");
  ctx.model.animations.forEach((a, i) => {
    const at = ["animations", i];
    const tracksByTarget = /* @__PURE__ */ new Map();
    a.tracks.forEach((track, j) => {
      const trackAt = [...at, "tracks", j];
      const target = checkTarget(ctx, track.target, [...trackAt, "target"], true);
      const key = target?.key ?? track.target;
      const prev = tracksByTarget.get(key);
      if (prev !== void 0) {
        const effect = target?.address.kind === "param" ? "the later track overrides the earlier one" : "both tracks apply and their changes add up";
        ctx.sink.warning(
          "duplicate-track",
          [...trackAt, "target"],
          `${q(key)} is already animated by ${toPointer([...at, "tracks", prev])} in this animation`,
          `${effect}; merge their keys into one track`
        );
      } else {
        tracksByTarget.set(key, j);
      }
      checkTrackOffset(ctx, i, j);
      const param = target?.address.kind === "param" ? ctx.param(target.address.id) : void 0;
      const keyAtTime = /* @__PURE__ */ new Map();
      track.keys.forEach((k, n) => {
        const keyAt = [...trackAt, "keys", n];
        const same = keyAtTime.get(k.t);
        if (same !== void 0) {
          ctx.sink.error(
            "duplicate-key-time",
            [...keyAt, "t"],
            `two keys at t=${fmtNum(k.t)}`,
            `same "t" as ${toPointer([...trackAt, "keys", same])}; key times must be strictly increasing, so remove or move one of them`
          );
        } else {
          keyAtTime.set(k.t, n);
          const before = n > 0 ? track.keys[n - 1].t : -Infinity;
          if (k.t < before) {
            ctx.sink.error("keys-unsorted", [...keyAt, "t"], `key time ${fmtNum(k.t)} comes after a key at t=${fmtNum(before)}`, 'sort the keys by "t" in increasing order');
          }
        }
        if (k.t > a.duration) {
          ctx.sink.warning("key-after-duration", [...keyAt, "t"], `key at t=${fmtNum(k.t)} is after the animation's duration (${a.duration})`, `extend "duration" to at least ${fmtNum(k.t)} or move the key`);
        }
        if (target) checkValue(ctx, k.v, target, [...keyAt, "v"]);
        if (param && typeof k.v === "number" && param.min <= param.max && (k.v < param.min || k.v > param.max)) {
          ctx.sink.warning(
            "track-value-out-of-range",
            [...keyAt, "v"],
            `${q(param.id)} value ${fmtNum(k.v)} is outside its range [${param.min}, ${param.max}] and will be clamped`,
            `use values within [${param.min}, ${param.max}]`
          );
        }
      });
    });
    a.events?.forEach((ev, n) => {
      if (ev.t > a.duration) {
        ctx.sink.warning("event-after-duration", [...at, "events", n, "t"], `event ${q(ev.name)} at t=${fmtNum(ev.t)} is after the animation's duration (${a.duration}) and never fires`, `extend "duration" or move the event`);
      }
    });
  });
}
function checkTrackOffset(ctx, i, j) {
  const a = ctx.model.animations[i];
  const track = a.tracks[j];
  const offset = track.offset ?? 0;
  if (offset === 0 || a.loop || track.keys.length < 2) return;
  const times = track.keys.map((k) => k.t);
  const first = Math.min(...times);
  const last = Math.max(...times);
  if (first === last) return;
  const from = -offset;
  const to = a.duration - offset;
  if (to > first && from < last) return;
  ctx.sink.warning(
    "track-offset-no-effect",
    ["animations", i, "tracks", j, "offset"],
    `offset ${fmtNum(offset)} makes this track sample t = ${fmtNum(from)}..${fmtNum(to)} s, entirely ${to <= first ? "before its first key" : "after its last key"} (keys ${fmtNum(first)}..${fmtNum(last)} s), so it holds ${to <= first ? "the first" : "the last"} value for the whole (non-looping) animation`,
    `use an offset between ${fmtNum(-last)} and ${fmtNum(a.duration - first)} (exclusive), or set "loop": true so the offset wraps around the duration`
  );
}

// src/core/validate/semantic.ts
var SECTION_RANK = new Map(Object.keys(ModelSchema.shape).map((k, i) => [k, i]));
function semanticDiagnostics(model) {
  const ctx = new SemanticContext(model);
  checkMeta(ctx);
  checkParameters(ctx);
  checkTextures(ctx);
  checkBones(ctx);
  checkWarps(ctx);
  checkParts(ctx);
  checkBindings(ctx);
  checkIk(ctx);
  checkPhysics(ctx);
  checkAnimations(ctx);
  return sortByLocation(ctx.sink.items);
}
function sortByLocation(items) {
  const keyOf = (d) => {
    const [, section = "", index = ""] = d.path.split("/");
    return [SECTION_RANK.get(section) ?? -1, /^\d+$/.test(index) ? Number(index) : -1];
  };
  const keyed = items.map((d) => ({ d, key: keyOf(d) }));
  keyed.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1]);
  return keyed.map((k) => k.d);
}

// src/core/validate/schema-walk.ts
import { z as z2 } from "zod";
function unwrap(schema) {
  let s = schema;
  while (s instanceof z2.ZodOptional || s instanceof z2.ZodDefault || s instanceof z2.ZodNullable) s = s.unwrap();
  return s;
}
function isOmittable(schema) {
  let s = schema;
  while (s instanceof z2.ZodNullable) s = s.unwrap();
  return s instanceof z2.ZodOptional || s instanceof z2.ZodDefault;
}
function isObject(schema) {
  return schema instanceof z2.ZodObject;
}
function isUnion(schema) {
  return schema instanceof z2.ZodUnion;
}
function isDiscriminatedUnion(schema) {
  return schema instanceof z2.ZodDiscriminatedUnion;
}
function isTuple(schema) {
  return schema instanceof z2.ZodTuple;
}
function description(schema) {
  return z2.globalRegistry.get(schema)?.description;
}
function literalValues(schema) {
  const s = unwrap(schema);
  return s instanceof z2.ZodLiteral ? [...s.values] : [];
}
function discriminatorOptions(du) {
  const disc = du.def.discriminator;
  return du.options.flatMap((o) => isObject(o) ? literalValues(o.shape[disc]).map(String) : []);
}
function objectKeys(schema) {
  return Object.keys(schema.shape);
}
function requiredKeys(schema) {
  return Object.entries(schema.shape).filter(([, s]) => !isOmittable(s)).map(([k]) => k);
}
function select(schema, value) {
  if (!isDiscriminatedUnion(schema)) return { schema };
  const disc = schema.def.discriminator;
  const tag = ownValue(value, disc);
  const option = schema.options.find((o) => isObject(o) && literalValues(o.shape[disc]).includes(tag));
  return option ? { schema: option, union: schema } : { schema };
}
function childOf(schema, seg) {
  if (schema instanceof z2.ZodObject) {
    return typeof seg === "string" && Object.hasOwn(schema.shape, seg) ? schema.shape[seg] : void 0;
  }
  if (schema instanceof z2.ZodArray) return schema.element;
  if (schema instanceof z2.ZodTuple) return schema.def.items[Number(seg)] ?? schema.def.rest ?? void 0;
  if (schema instanceof z2.ZodRecord) return schema.valueType;
  if (schema instanceof z2.ZodUnion) {
    for (const option of schema.options) {
      const child = childOf(unwrap(option), seg);
      if (child) return child;
    }
  }
  return void 0;
}
function locate(root, input, path3) {
  let declared = root;
  let parent;
  let value = input;
  for (const seg of path3) {
    const container = select(unwrap(declared), value).schema;
    const child = childOf(container, seg);
    if (!child) return void 0;
    parent = container;
    declared = child;
    value = ownValue(value, seg);
  }
  const { schema, union: union2 } = select(unwrap(declared), value);
  return { schema, declared, parent, union: union2 };
}
var FIELD_EXAMPLES = /* @__PURE__ */ new Map([
  [MetaSchema, { name: "my-model", width: 512, height: 512 }],
  [StrokeSchema, { width: 2 }],
  [AnimationEventSchema, { name: "footstep" }],
  [IkSchema, { target: "<boneId>" }]
]);
var NUMBER_EXAMPLES = {
  max: 1,
  duration: 1,
  rx: 20,
  ry: 20,
  w: 100,
  h: 100,
  radius: 10,
  length: 30
};
var STRING_EXAMPLES = {
  id: "<id>",
  target: "bone:<boneId>.rotation",
  d: "M0 0 L100 0 L100 100 Z",
  path: "image.png",
  color: "#000000",
  fill: "#ffffff",
  tint: "#ffffff",
  background: "transparent",
  texture: "<textureId>",
  param: "<parameterId>",
  parent: "<boneId>"
};
var ARRAY_EXAMPLES = {
  points: [0, 0, 100, 0, 50, 80],
  vertices: [0, 0, 100, 0, 0, 100],
  triangles: [0, 1, 2],
  params: ["<parameterId>"],
  bones: ["<boneId>"],
  mask: ["<partId>"],
  at: [0],
  stops: [
    [0, "#ffffff"],
    [1, "#000000"]
  ],
  rect: [0, 0, 100, 100],
  crop: [0, 0, 64, 64]
};
var MAX_EXAMPLE_DEPTH = 3;
function exampleValue(schema, key, owner, depth = 0) {
  if (key !== void 0 && owner !== void 0) {
    const curated = FIELD_EXAMPLES.get(owner);
    if (curated && Object.hasOwn(curated, key)) return curated[key];
  }
  const s = unwrap(schema);
  if (key !== void 0 && Object.hasOwn(ARRAY_EXAMPLES, key) && (s instanceof z2.ZodArray || s instanceof z2.ZodTuple)) {
    return ARRAY_EXAMPLES[key];
  }
  if (s instanceof z2.ZodLiteral) return [...s.values][0];
  if (s instanceof z2.ZodEnum) return s.options[0];
  if (s instanceof z2.ZodNumber) {
    if (key !== void 0 && Object.hasOwn(NUMBER_EXAMPLES, key)) return NUMBER_EXAMPLES[key];
    const min = s.minValue;
    return min !== null && min >= 0 ? Math.max(min, 1) : 0;
  }
  if (s instanceof z2.ZodString) {
    if (key !== void 0 && Object.hasOwn(STRING_EXAMPLES, key)) return STRING_EXAMPLES[key];
    return s === ColorSchema ? "#ffffff" : "...";
  }
  if (s instanceof z2.ZodBoolean) return true;
  if (s instanceof z2.ZodTuple) return s.def.items.map((item) => exampleValue(item, void 0, void 0, depth + 1) ?? 0);
  if (depth >= MAX_EXAMPLE_DEPTH) return void 0;
  if (s instanceof z2.ZodArray) {
    const element = exampleValue(s.element, void 0, void 0, depth + 1);
    return element === void 0 ? [] : [element];
  }
  if (s instanceof z2.ZodObject) {
    const out = {};
    for (const k of requiredKeys(s)) {
      const v = exampleValue(s.shape[k], k, s, depth + 1);
      if (v !== void 0) out[k] = v;
    }
    return out;
  }
  if (s instanceof z2.ZodUnion) return exampleValue(s.options[0], key, void 0, depth);
  if (s instanceof z2.ZodRecord) return {};
  return void 0;
}

// src/core/validate/structural.ts
var FORMAT_HINT = '"format": "rev2d", "version": 1';
var MODEL_SKELETON = 'a model looks like { "format": "rev2d", "version": 1, "meta": { "name": "my-model", "width": 512, "height": 512 }, ... }';
var ID_RULE = "ids use letters, digits, _ and - and must not start with a digit";
function structuralDiagnostics(issues, input, options = {}) {
  const sink = new DiagnosticSink();
  const wording = {
    noun: options.noun ?? "a model",
    formatHint: options.formatHint ?? FORMAT_HINT,
    skeleton: options.skeleton ?? MODEL_SKELETON
  };
  new IssueConverter(sink, wording).convert(issues, { path: [], schema: options.schema ?? ModelSchema, input });
  const seen = /* @__PURE__ */ new Set();
  return sink.items.filter((d) => {
    const key = `${d.path}\0${d.code}\0${d.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
var IssueConverter = class {
  constructor(sink, wording) {
    this.sink = sink;
    this.wording = wording;
  }
  sink;
  wording;
  convert(issues, frame) {
    for (const issue of withoutLengthArtifacts(issues)) this.convertOne(issue, frame);
  }
  convertOne(issue, frame) {
    const rel = issue.path;
    const abs = [...frame.path, ...rel];
    const site = {
      frame,
      rel,
      abs,
      key: abs.length ? String(abs[abs.length - 1]) : "",
      item: typeof abs[abs.length - 1] === "number",
      value: valueAt(frame.input, rel),
      loc: frame.schema ? locate(frame.schema, frame.input, rel) : void 0,
      code: `schema-${issue.code.replace(/_/g, "-")}`
    };
    switch (issue.code) {
      case "invalid_type":
        return site.value === void 0 && abs.length > 0 ? this.missingField(site) : this.invalidType(site, issue.expected);
      case "unrecognized_keys":
        for (const k of issue.keys) this.sink.error(site.code, [...abs, k], `unknown key ${q(k)}`, unknownKeyHint(k, site.loc));
        return;
      case "invalid_union":
        return this.invalidUnion(site, issue);
      case "invalid_value":
        return this.invalidValue(site, issue.values);
      case "too_small":
      case "too_big":
        return this.outOfRange(site, issue);
      case "invalid_format":
        return this.invalidFormat(site, issue);
      case "invalid_key": {
        const sparse = site.loc?.parent === SparsePointsSchema;
        this.sink.error(
          site.code,
          abs,
          sparse ? `invalid point index ${q(site.key)}` : `invalid key ${q(site.key)}`,
          sparse ? 'sparse point maps use point indices as keys, e.g. {"3": [10, 20]}' : issue.issues.map((i) => i.message).join("; ")
        );
        return;
      }
      case "custom":
        this.sink.error(site.code, abs, site.value === void 0 ? issue.message : `${issue.message}, got ${describeJson(site.value)}`, describedHint(site.loc));
        return;
      default:
        this.sink.error(site.code, abs, issue.message);
    }
  }
  // --------------------------------------------------------------------------- types & presence
  missingField({ code, abs, key, frame, rel, loc }) {
    const hint = isFormatField(abs) ? this.wording.formatHint : missingFieldHint(key, valueAt(frame.input, rel.slice(0, -1)), loc);
    this.sink.error(code, abs, `missing required field ${q(key)}`, hint);
  }
  invalidType(site, expected) {
    const { code, abs, value, loc } = site;
    if (abs.length === 0) {
      this.sink.error(code, abs, `${this.wording.noun} must be a JSON object, got ${describeJson(value)}`, this.wording.skeleton);
      return;
    }
    const nonFinite = typeof value === "number" && !Number.isFinite(value);
    const message = `expected ${nonFinite ? "a finite number" : expectedName(expected, loc)}, got ${describeJson(value)}`;
    this.sink.error(code, abs, message, typeHint(site, expected));
  }
  invalidValue(site, values) {
    const { code, abs, key, value } = site;
    const expected = values.map((v) => JSON.stringify(v));
    if (isFormatField(abs)) {
      const message = value === void 0 ? `missing required field ${q(key)}` : `${q(key)} must be ${expected[0]}, got ${describeJson(value)}`;
      this.sink.error(code, abs, message, this.wording.formatHint);
      return;
    }
    if (value === void 0) return this.missingField(site);
    if (values.length === 1) {
      const hint2 = typeof value === "string" && typeof values[0] === "string" ? didYouMean(value, [values[0]]) : null;
      this.sink.error(code, abs, `expected ${expected[0]}, got ${describeJson(value)}`, hint2 ?? void 0);
      return;
    }
    const options = values.map(String);
    const hint = typeof value === "string" ? optionsHint(value, options) : `valid: ${formatList(options)}`;
    this.sink.error(code, abs, `invalid value ${JSON.stringify(value)} for ${q(key)}`, hint);
  }
  outOfRange(site, issue) {
    const { code, abs, key, value, loc } = site;
    const small = issue.code === "too_small";
    const bound = Number(small ? issue.minimum : issue.maximum);
    let message;
    let hint = describedHint(loc);
    switch (issue.origin) {
      case "array": {
        const len2 = Array.isArray(value) ? value.length : 0;
        if (loc && isTuple(loc.schema)) {
          message = `expected ${loc.schema.def.items.length} items, got ${len2}`;
        } else if (small) {
          message = `needs at least ${plural(bound, "item")}, got ${len2}`;
          const example = loc ? exampleValue(loc.declared, key, loc.parent) : void 0;
          if (example !== void 0 && hint === void 0) hint = exampleHint(site, example);
        } else {
          message = `allows at most ${plural(bound, "item")}, got ${len2}`;
        }
        break;
      }
      case "string":
        message = small && bound === 1 ? "must not be empty" : `${small ? "needs at least" : "allows at most"} ${plural(bound, "character")}`;
        break;
      case "number":
      case "int": {
        const op = small ? issue.inclusive ? ">=" : ">" : issue.inclusive ? "<=" : "<";
        message = `must be ${op} ${bound}, got ${describeJson(value)}`;
        break;
      }
      default:
        message = issue.message;
    }
    this.sink.error(code, abs, message, hint);
  }
  invalidFormat({ code, abs, value }, issue) {
    if (issue.format === "regex" && issue.pattern === String(ID_PATTERN) && typeof value === "string") {
      this.sink.error(code, abs, `invalid id ${q(value)}`, idHint(value));
      return;
    }
    this.sink.error(code, abs, issue.message);
  }
  // --------------------------------------------------------------------------- unions
  invalidUnion(site, issue) {
    const { frame, abs, value, loc } = site;
    const code = "schema-invalid-union";
    const disc = issue.discriminator;
    if (disc !== void 0) {
      const objRel = issue.path[issue.path.length - 1] === disc ? issue.path.slice(0, -1) : issue.path;
      const obj = valueAt(frame.input, objRel);
      const du = frame.schema ? locate(frame.schema, frame.input, objRel)?.schema : void 0;
      let variants;
      if (du && isDiscriminatedUnion(du)) {
        const tags = discriminatorOptions(du);
        variants = du.options.map((o, i) => ({ tag: tags[i], schema: o }));
      } else {
        const tags = "options" in issue && issue.options ? issue.options : [];
        variants = tags.map((tag) => ({ tag: String(tag), schema: void 0 }));
      }
      this.discriminator(code, [...frame.path, ...objRel], disc, obj, variants);
      return;
    }
    if (value === void 0 && abs.length > 0) return this.missingField(site);
    if (issue.inclusive === false || issue.errors.length === 0) {
      this.sink.error(code, abs, issue.message, describedHint(loc));
      return;
    }
    const unionSchema = loc?.schema;
    const branchSchemas = unionSchema && isUnion(unionSchema) ? unionSchema.options : [];
    const branches = issue.errors.map((issues, i) => ({
      issues: withoutLengthArtifacts(issues),
      schema: branchSchemas[i]
    }));
    const viable = branches.filter((b) => !isTypeMismatch(b.issues, value));
    if (viable.length === 0) {
      const expected = [...new Set(branches.map((b) => typeName(b.issues[0])))];
      const hint = loc ? description(loc.schema) ?? description(loc.declared) : void 0;
      this.sink.error(code, abs, `expected ${joinOr(expected)}, got ${describeJson(value)}`, hint);
      return;
    }
    const tagKey = sharedLiteralMismatch(viable);
    if (tagKey !== void 0) {
      const variants = viable.map((b) => ({ tag: String(literalExpected(b.issues, tagKey)), schema: b.schema }));
      this.discriminator(code, abs, tagKey, value, variants);
      return;
    }
    const best = viable.reduce((a, b) => branchScore(b.issues) < branchScore(a.issues) ? b : a);
    this.convert(best.issues, { path: abs, schema: best.schema, input: value });
  }
  discriminator(code, objPath, disc, obj, variants) {
    const tags = variants.map((v) => v.tag);
    const valid = `valid ${disc}s: ${formatList(tags)}`;
    const tag = ownValue(obj, disc);
    const path3 = [...objPath, disc];
    const guess = guessVariant(obj, disc, variants);
    if (tag === void 0) {
      const hint = guess ? `add ${q(disc)}: ${q(guess)} (${valid})` : `add ${q(disc)}: one of ${formatQuotedList(tags)}`;
      this.sink.error(code, path3, `missing required field ${q(disc)}`, hint);
    } else if (typeof tag !== "string") {
      this.sink.error(code, path3, `${q(disc)} must be a string, got ${describeJson(tag)}`, valid);
    } else {
      const dym = didYouMean(tag, tags) ?? (guess ? `the fields look like ${q(guess)}` : null);
      this.sink.error(code, path3, `unknown ${disc} ${q(tag)}`, dym ? `${dym} (${valid})` : valid);
    }
  }
};
function isFormatField(abs) {
  return abs.length === 1 && (abs[0] === "format" || abs[0] === "version");
}
function plural(n, noun) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
function joinOr(items) {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}
function describedHint(loc) {
  if (!loc) return void 0;
  return description(loc.declared) ?? description(loc.schema) ?? (loc.parent && isTuple(loc.parent) ? description(loc.parent) : void 0);
}
var TYPE_NOUNS = {
  int: "an integer",
  number: "a number",
  string: "a string",
  boolean: "true or false",
  array: "an array",
  tuple: "an array",
  object: "an object",
  record: "an object",
  null: "null"
};
function expectedName(expected, loc) {
  if (expected === "tuple" && loc && isTuple(loc.schema)) return `an array of ${loc.schema.def.items.length} items`;
  return TYPE_NOUNS[expected] ?? expected;
}
var TYPE_NAMES = { int: "integer", tuple: "array", record: "object" };
function jsonType(v) {
  return Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
}
function typeName(issue) {
  if (issue?.code === "invalid_type") return TYPE_NAMES[issue.expected] ?? issue.expected;
  if (issue?.code === "invalid_value") {
    const types = new Set(issue.values.map(jsonType));
    if (types.size === 1) return [...types][0];
  }
  return "another value";
}
function exampleHint({ key, item }, example) {
  return item ? `e.g. ${compactJson(example)}` : `e.g. ${q(key)}: ${compactJson(example)}`;
}
function typeHint(site, expected) {
  const { key, value, loc } = site;
  if (value === null && loc && isOmittable(loc.declared)) return `omit ${q(key)} instead of setting it to null`;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if ((expected === "number" || expected === "int") && trimmed !== "" && Number.isFinite(Number(trimmed))) {
      return `write ${trimmed} without quotes`;
    }
    if (expected === "boolean" && (trimmed === "true" || trimmed === "false")) return `write ${trimmed} without quotes`;
  }
  if (expected === "int" && typeof value === "number" && Number.isFinite(value)) return `use a whole number, e.g. ${Math.round(value)}`;
  if (loc && (expected === "object" || expected === "array" || expected === "tuple")) {
    const example = exampleValue(loc.declared, site.item ? void 0 : key, loc.parent);
    if (example !== void 0) return exampleHint(site, example);
  }
  return describedHint(loc);
}
function missingFieldHint(key, container, loc) {
  const owner = loc?.parent;
  if (isPlainObject(container) && owner && isObject(owner)) {
    const allowed = new Set(objectKeys(owner));
    const strays = Object.keys(container).filter((k) => !allowed.has(k));
    const renamed = strays.find((k) => suggestKey(k, [key]) !== null);
    if (renamed !== void 0) return `rename ${q(renamed)} to ${q(key)}`;
    const nested = loc && strays.filter((k) => childKeys(loc.schema).has(k));
    if (nested && nested.length) return `move ${formatQuotedList(nested)} into ${q(key)}`;
  }
  if (!loc) return void 0;
  const example = exampleValue(loc.declared, key, owner);
  return example === void 0 ? describedHint(loc) : `e.g. ${q(key)}: ${compactJson(example)}`;
}
function childKeys(schema) {
  const s = unwrap(schema);
  if (isObject(s)) return new Set(objectKeys(s));
  if (isUnion(s)) return new Set(s.options.flatMap((o) => [...childKeys(o)]));
  return /* @__PURE__ */ new Set();
}
function unknownKeyHint(key, loc) {
  if (!loc || !isObject(loc.schema)) return void 0;
  const shape = loc.schema.shape;
  const allowed = objectKeys(loc.schema);
  const alias = keyAlias(key, allowed);
  if (alias !== null) return `did you mean ${q(alias)}?`;
  for (const k of allowed) {
    const child = unwrap(shape[k]);
    if ((isObject(child) || isUnion(child)) && childKeys(child).has(key)) return `${q(key)} belongs inside ${q(k)}`;
  }
  if (loc.union) {
    const du = loc.union;
    const disc = du.def.discriminator;
    const tags = discriminatorOptions(du);
    const owners = du.options.flatMap((o, i) => isObject(o) && o !== loc.schema && Object.hasOwn(o.shape, key) ? [tags[i]] : []);
    if (owners.length) {
      const current = tags[du.options.indexOf(loc.schema)];
      return `${q(key)} is a field of ${disc} ${formatQuotedList(owners)}, not ${q(current)}; allowed here: ${formatList(allowed)}`;
    }
  }
  const match = suggestKey(key, allowed);
  return match !== null ? `did you mean ${q(match)}?` : `allowed keys: ${formatList(allowed, 20)}`;
}
function idHint(value) {
  const prefixed = /^(?:param|bone|warp|part|ik|texture):([^.]+)/.exec(value);
  if (prefixed) return `use the bare id ${q(prefixed[1])} (no "kind:" prefix)`;
  let fixed = value.replace(/[^A-Za-z0-9_-]+/g, "_");
  if (!/^[A-Za-z_]/.test(fixed)) fixed = "_" + fixed;
  return `${ID_RULE}, e.g. ${q(fixed)}`;
}
function withoutLengthArtifacts(issues) {
  const mistyped = new Set(issues.filter((i) => i.code === "invalid_type").map((i) => toPointer(i.path)));
  if (mistyped.size === 0) return issues;
  return issues.filter((i) => !((i.code === "too_small" || i.code === "too_big") && mistyped.has(toPointer(i.path))));
}
function isTypeMismatch(issues, value) {
  const type = jsonType(value);
  return issues.length > 0 && issues.every(
    (i) => i.path.length === 0 && (i.code === "invalid_type" || i.code === "invalid_value" && i.values.every((v) => jsonType(v) !== type))
  );
}
function literalMismatchKey(issue) {
  return issue.code === "invalid_value" && issue.path.length === 1 && typeof issue.path[0] === "string" ? issue.path[0] : void 0;
}
function literalExpected(issues, key) {
  const issue = issues.find((i) => literalMismatchKey(i) === key);
  return issue?.code === "invalid_value" ? issue.values[0] : void 0;
}
function sharedLiteralMismatch(branches) {
  if (branches.length < 2) return void 0;
  const first = branches[0].issues.map(literalMismatchKey).filter((k) => k !== void 0);
  return first.find((k) => branches.every((b) => b.issues.some((i) => literalMismatchKey(i) === k)));
}
function branchScore(issues) {
  return (issues.some((i) => literalMismatchKey(i) !== void 0) ? 1e3 : 0) + issues.length;
}
function guessVariant(obj, disc, variants) {
  if (!isPlainObject(obj)) return void 0;
  const keys = Object.keys(obj).filter((k) => k !== disc);
  if (keys.length === 0) return void 0;
  let best;
  let bestScore = 0;
  for (const v of variants) {
    if (!v.schema || !isObject(v.schema)) continue;
    const shape = v.schema.shape;
    if (!keys.every((k) => Object.hasOwn(shape, k))) continue;
    const required = requiredKeys(v.schema).filter((k) => k !== disc);
    const present = required.filter((k) => Object.hasOwn(obj, k)).length;
    const score = present - (required.length - present);
    if (score > bestScore) {
      bestScore = score;
      best = v.tag;
    }
  }
  return best;
}

// src/core/validate/format.ts
var MAX_PATH_WIDTH = 32;
var MAX_CODE_WIDTH = 28;
var SEVERITY_WIDTH = 8;
var INDENT = " ".repeat(SEVERITY_WIDTH);
function displayPath(path3) {
  return path3 === "" ? "(root)" : path3;
}
function formatDiagnostics(diags) {
  const pathWidth = Math.min(MAX_PATH_WIDTH, Math.max(0, ...diags.map((d) => displayPath(d.path).length)));
  const codeWidth = Math.min(MAX_CODE_WIDTH, Math.max(0, ...diags.map((d) => d.code.length)));
  const lines2 = diags.map((d) => {
    const head = `${d.severity.padEnd(SEVERITY_WIDTH)}${displayPath(d.path).padEnd(pathWidth)}  ${d.code.padEnd(codeWidth)}  ${d.message}`;
    if (!d.hint) return head;
    const hint = d.hint.split("\n");
    return hint.length === 1 ? `${head}  \u2192 ${d.hint}` : [head, ...hint.map((l) => INDENT + l)].join("\n");
  });
  lines2.push(summarize(diags));
  return lines2.join("\n");
}
function summarize(diags) {
  const count = (s) => diags.filter((d) => d.severity === s).length;
  const errors = count("error");
  const warnings = count("warning");
  const infos = count("info");
  const parts = [`${errors} error${errors === 1 ? "" : "s"}`, `${warnings} warning${warnings === 1 ? "" : "s"}`];
  if (infos) parts.push(`${infos} info`);
  return parts.join(", ");
}

// src/core/validate.ts
function validateModel(input) {
  const parsed = ModelSchema.safeParse(input);
  if (!parsed.success) return { model: null, diagnostics: structuralDiagnostics(parsed.error.issues, input) };
  const diagnostics = semanticDiagnostics(parsed.data);
  return { model: diagnostics.some((d) => d.severity === "error") ? null : parsed.data, diagnostics };
}
function parseModelText(text) {
  const parsed = parseJsonc(text.charCodeAt(0) === 65279 ? text.slice(1) : text);
  if (!parsed.ok) return { model: null, diagnostics: [parsed.error] };
  const result = validateModel(parsed.value);
  return { model: result.model, diagnostics: [...parsed.warnings, ...result.diagnostics] };
}

// src/render/image.ts
function resolveColor(c) {
  return typeof c === "string" ? color(c) : c;
}
function toRGBA8(c) {
  return [to8(c[0]), to8(c[1]), to8(c[2]), to8(c[3])];
}
function to8(v) {
  return Math.round(clamp01(v) * 255);
}
function assertSize(width, height, fn) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 0 || height < 0) {
    throw new RangeError(`${fn}: size must be non-negative integers, got ${width}x${height}`);
  }
}
function assertImage(img, fn) {
  assertSize(img.width, img.height, fn);
  if (img.data.length !== img.width * img.height * 4) {
    throw new RangeError(
      `${fn}: image data length ${img.data.length} does not match ${img.width}x${img.height}x4 = ${img.width * img.height * 4}`
    );
  }
}
function createImage(width, height, fill) {
  assertSize(width, height, "createImage");
  const data = new Uint8ClampedArray(width * height * 4);
  if (fill !== void 0) {
    const [r, g, b, a] = toRGBA8(resolveColor(fill));
    if (r | g | b | a) {
      for (let i = 0; i < data.length; i += 4) {
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = a;
      }
    }
  }
  return { width, height, data };
}
function blendOver(data, i, r, g, b, a) {
  if (!(a > 0)) return;
  if (a >= 1) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
    return;
  }
  const keep = data[i + 3] / 255 * (1 - a);
  const oa = a + keep;
  data[i] = Math.round((r * a + data[i] * keep) / oa);
  data[i + 1] = Math.round((g * a + data[i + 1] * keep) / oa);
  data[i + 2] = Math.round((b * a + data[i + 2] * keep) / oa);
  data[i + 3] = Math.round(oa * 255);
}
function blitImage(dst, src, x = 0, y = 0, opacity = 1) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  const x0 = Math.max(0, ox);
  const y0 = Math.max(0, oy);
  const x1 = Math.min(dst.width, ox + src.width);
  const y1 = Math.min(dst.height, oy + src.height);
  const k = clamp01(opacity) / 255;
  const s = src.data;
  const d = dst.data;
  for (let py = y0; py < y1; py++) {
    let si = ((py - oy) * src.width + (x0 - ox)) * 4;
    let di = (py * dst.width + x0) * 4;
    for (let px4 = x0; px4 < x1; px4++, si += 4, di += 4) blendOver(d, di, s[si], s[si + 1], s[si + 2], s[si + 3] * k);
  }
}
function resizeNearest(img, width, height) {
  const out = createImage(width, height);
  if (img.width === 0 || img.height === 0) return out;
  const xs = new Int32Array(width);
  for (let x = 0; x < width; x++) xs[x] = Math.min(img.width - 1, Math.floor((x + 0.5) * img.width / width));
  for (let y = 0; y < height; y++) {
    const sy = Math.min(img.height - 1, Math.floor((y + 0.5) * img.height / height));
    const srow = sy * img.width;
    let di = y * width * 4;
    for (let x = 0; x < width; x++, di += 4) {
      const si = (srow + xs[x]) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3];
    }
  }
  return out;
}

// src/render/raster.ts
var SUBPIXEL = 256;
var HALF = SUBPIXEL / 2;
var DEFAULT_SUPERSAMPLE = 2;
var MAX_SUPERSAMPLE = 4;
var MAX_SAMPLES = 1 << 26;
var NORMAL = 0;
var ADD = 1;
var MULTIPLY = 2;
var SCREEN = 3;
var BLEND_CODES = { normal: NORMAL, add: ADD, multiply: MULTIPLY, screen: SCREEN };
function renderImage(list, textures, opts = {}) {
  const vb = opts.viewBox ?? [0, 0, list.width, list.height];
  const scale = opts.scale ?? 1;
  if (!vb.every(Number.isFinite) || !(vb[2] > 0) || !(vb[3] > 0)) {
    throw new RangeError(`renderImage: invalid viewBox [${vb.join(", ")}] (need finite x, y and positive w, h)`);
  }
  if (!(scale > 0) || !Number.isFinite(scale)) {
    throw new RangeError(`renderImage: scale must be a positive number, got ${scale}`);
  }
  const ss = resolveSupersample(opts.supersample);
  const width = Math.round(vb[2] * scale);
  const height = Math.round(vb[3] * scale);
  if (width < 1 || height < 1) {
    throw new RangeError(
      `renderImage: output would be ${width}x${height} px (viewBox ${vb[2]}x${vb[3]} at scale ${scale})`
    );
  }
  if (width * height * ss * ss > MAX_SAMPLES) {
    throw new RangeError(
      `renderImage: ${width}x${height} px at supersample ${ss} exceeds ${MAX_SAMPLES} samples; lower scale or supersample`
    );
  }
  const raster = new Rasterizer(width * ss, height * ss, vb[0], vb[1], scale * ss, textures);
  raster.clear(opts.background ?? list.background);
  for (const item of list.draws) raster.draw(item);
  return raster.resolve(ss);
}
function resolveSupersample(v) {
  if (v === void 0) return DEFAULT_SUPERSAMPLE;
  if (!Number.isFinite(v)) {
    throw new RangeError(`renderImage: supersample must be a number in 1..${MAX_SUPERSAMPLE}, got ${v}`);
  }
  return Math.min(MAX_SUPERSAMPLE, Math.max(1, Math.round(v)));
}
function newSpan() {
  return { y: 0, x0: 0, x1: 0, w0: 0, w1: 0, w2: 0, d0: 0, d1: 0, d2: 0, invArea: 0, i0: 0, i1: 0, i2: 0 };
}
function edgeBias(ax, ay, bx, by) {
  const dy = by - ay;
  return dy < 0 || dy === 0 && bx - ax > 0 ? 0 : -1;
}
function rasterizeTriangle(xs, ys, a, b, c, clip, s, emit) {
  const x0 = xs[a];
  const y0 = ys[a];
  let x1 = xs[b];
  let y1 = ys[b];
  let x2 = xs[c];
  let y2 = ys[c];
  if (!(Number.isFinite(x0) && Number.isFinite(y0) && Number.isFinite(x1) && Number.isFinite(y1))) return;
  if (!(Number.isFinite(x2) && Number.isFinite(y2))) return;
  let area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (area === 0) return;
  if (area < 0) {
    [x1, x2] = [x2, x1];
    [y1, y2] = [y2, y1];
    [b, c] = [c, b];
    area = -area;
  }
  const px0 = Math.max(clip.x0, Math.ceil((Math.min(x0, x1, x2) - HALF) / SUBPIXEL));
  const px1 = Math.min(clip.x1 - 1, Math.floor((Math.max(x0, x1, x2) - HALF) / SUBPIXEL));
  const py0 = Math.max(clip.y0, Math.ceil((Math.min(y0, y1, y2) - HALF) / SUBPIXEL));
  const py1 = Math.min(clip.y1 - 1, Math.floor((Math.max(y0, y1, y2) - HALF) / SUBPIXEL));
  if (px0 > px1 || py0 > py1) return;
  const d0 = -(y2 - y1) * SUBPIXEL;
  const d1 = -(y0 - y2) * SUBPIXEL;
  const d2 = -(y1 - y0) * SUBPIXEL;
  const bias0 = edgeBias(x1, y1, x2, y2);
  const bias1 = edgeBias(x2, y2, x0, y0);
  const bias2 = edgeBias(x0, y0, x1, y1);
  const cx = px0 * SUBPIXEL + HALF;
  const last = px1 - px0;
  s.invArea = 1 / area;
  s.i0 = a;
  s.i1 = b;
  s.i2 = c;
  s.d0 = d0;
  s.d1 = d1;
  s.d2 = d2;
  for (let py = py0; py <= py1; py++) {
    const cy = py * SUBPIXEL + HALF;
    const w0 = (x2 - x1) * (cy - y1) - (y2 - y1) * (cx - x1);
    const w1 = (x0 - x2) * (cy - y2) - (y0 - y2) * (cx - x2);
    const w2 = (x1 - x0) * (cy - y0) - (y1 - y0) * (cx - x0);
    let lo = 0;
    let hi = last;
    const v0 = w0 + bias0;
    const v1 = w1 + bias1;
    const v2 = w2 + bias2;
    if (d0 > 0) lo = Math.max(lo, Math.ceil(-v0 / d0));
    else if (d0 < 0) hi = Math.min(hi, Math.floor(v0 / -d0));
    else if (v0 < 0) continue;
    if (d1 > 0) lo = Math.max(lo, Math.ceil(-v1 / d1));
    else if (d1 < 0) hi = Math.min(hi, Math.floor(v1 / -d1));
    else if (v1 < 0) continue;
    if (d2 > 0) lo = Math.max(lo, Math.ceil(-v2 / d2));
    else if (d2 < 0) hi = Math.min(hi, Math.floor(v2 / -d2));
    else if (v2 < 0) continue;
    if (lo > hi) continue;
    s.y = py;
    s.x0 = px0 + lo;
    s.x1 = px0 + hi;
    s.w0 = w0 + d0 * lo;
    s.w1 = w1 + d1 * lo;
    s.w2 = w2 + d2 * lo;
    emit(s);
  }
}
function premultiplyTexture(img) {
  const n = img.width * img.height;
  const data = new Float32Array(n * 4);
  const src = img.data;
  for (let i = 0; i < n * 4; i += 4) {
    const a = src[i + 3] / 255;
    data[i] = src[i] / 255 * a;
    data[i + 1] = src[i + 1] / 255 * a;
    data[i + 2] = src[i + 2] / 255 * a;
    data[i + 3] = a;
  }
  return { width: img.width, height: img.height, data };
}
function sampleBilinear(t, u, v, out) {
  const w = t.width;
  const h = t.height;
  let x = u * w - 0.5;
  let y = v * h - 0.5;
  x = x < -0.5 ? -0.5 : x > w - 0.5 ? w - 0.5 : x;
  y = y < -0.5 ? -0.5 : y > h - 0.5 ? h - 0.5 : y;
  const fx0 = Math.floor(x);
  const fy0 = Math.floor(y);
  const fx = x - fx0;
  const fy = y - fy0;
  const xa = fx0 < 0 ? 0 : fx0;
  const xb = fx0 + 1 >= w ? w - 1 : fx0 + 1;
  const ya = (fy0 < 0 ? 0 : fy0) * w;
  const yb = (fy0 + 1 >= h ? h - 1 : fy0 + 1) * w;
  const d = t.data;
  const i00 = (ya + xa) * 4;
  const i10 = (ya + xb) * 4;
  const i01 = (yb + xa) * 4;
  const i11 = (yb + xb) * 4;
  const k00 = (1 - fx) * (1 - fy);
  const k10 = fx * (1 - fy);
  const k01 = (1 - fx) * fy;
  const k11 = fx * fy;
  out[0] = d[i00] * k00 + d[i10] * k10 + d[i01] * k01 + d[i11] * k11;
  out[1] = d[i00 + 1] * k00 + d[i10 + 1] * k10 + d[i01 + 1] * k01 + d[i11 + 1] * k11;
  out[2] = d[i00 + 2] * k00 + d[i10 + 2] * k10 + d[i01 + 2] * k01 + d[i11 + 2] * k11;
  out[3] = d[i00 + 3] * k00 + d[i10 + 3] * k10 + d[i01 + 3] * k01 + d[i11 + 3] * k11;
}
function itemName(item) {
  return `draw "${item.partId}" (${item.kind})`;
}
function finiteOr0(v) {
  return Number.isFinite(v) ? v : 0;
}
var Rasterizer = class {
  constructor(width, height, originX, originY, k, textures) {
    this.width = width;
    this.height = height;
    this.originX = originX;
    this.originY = originY;
    this.k = k;
    this.textures = textures;
    this.data = new Float32Array(width * height * 4);
    this.full = { x0: 0, y0: 0, x1: width, y1: height };
  }
  width;
  height;
  originX;
  originY;
  k;
  textures;
  data;
  full;
  span = newSpan();
  texel = new Float64Array(4);
  textureCache = /* @__PURE__ */ new Map();
  clear(bg) {
    const a = clamp012(bg[3]);
    const r = clamp012(bg[0]) * a;
    const g = clamp012(bg[1]) * a;
    const b = clamp012(bg[2]) * a;
    if (r === 0 && g === 0 && b === 0 && a === 0) return;
    const d = this.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = a;
    }
  }
  draw(item) {
    const p = this.prepare(item);
    if (p.indices.length < 3) return;
    const invert2 = item.maskInvert === true;
    let clip = this.full;
    let coverage = null;
    if (item.masks) {
      if (item.masks.length === 0) {
        if (!invert2) return;
      } else {
        const box = this.bounds(p);
        if (!box) return;
        clip = box;
        coverage = this.maskCoverage(item.masks, box);
      }
    }
    this.fill(p, BLEND_CODES[item.blend] ?? NORMAL, clip, coverage, invert2);
  }
  prepare(item) {
    const n = Math.floor(item.positions.length / 2);
    if (item.colors.length < n * 4) {
      throw new RangeError(
        `renderImage: ${itemName(item)} has ${item.colors.length} color floats for ${n} vertices (need ${n * 4})`
      );
    }
    const count = item.indices.length - item.indices.length % 3;
    for (let i = 0; i < count; i++) {
      if (item.indices[i] >= n) {
        throw new RangeError(`renderImage: ${itemName(item)} index ${item.indices[i]} is out of range (${n} vertices)`);
      }
    }
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    const unit = this.k * SUBPIXEL;
    for (let i = 0; i < n; i++) {
      xs[i] = Math.round((item.positions[i * 2] - this.originX) * unit);
      ys[i] = Math.round((item.positions[i * 2 + 1] - this.originY) * unit);
    }
    const colors = new Float64Array(n * 4);
    for (let i = 0; i < n * 4; i += 4) {
      const a = clamp012(item.colors[i + 3]);
      colors[i] = clamp012(item.colors[i]) * a;
      colors[i + 1] = clamp012(item.colors[i + 1]) * a;
      colors[i + 2] = clamp012(item.colors[i + 2]) * a;
      colors[i + 3] = a;
    }
    let texture = null;
    let uvs = null;
    if (item.texture !== void 0) {
      texture = this.texture(item.texture, item);
      if (!item.uvs || item.uvs.length < n * 2) {
        throw new RangeError(
          `renderImage: ${itemName(item)} samples texture "${item.texture}" but has no uv per vertex`
        );
      }
      uvs = new Float64Array(n * 2);
      for (let i = 0; i < n * 2; i++) uvs[i] = finiteOr0(item.uvs[i]);
    }
    return { xs, ys, colors, uvs, texture, indices: item.indices.subarray(0, count) };
  }
  texture(id, item) {
    let t = this.textureCache.get(id);
    if (!t) {
      const img = Object.hasOwn(this.textures, id) ? this.textures[id] : void 0;
      if (!img) throw new Error(`renderImage: ${itemName(item)} uses texture "${id}", which was not provided`);
      assertImage(img, `renderImage: texture "${id}"`);
      if (img.width === 0 || img.height === 0) throw new RangeError(`renderImage: texture "${id}" is empty`);
      t = premultiplyTexture(img);
      this.textureCache.set(id, t);
    }
    return t;
  }
  /** Sample-space bounding box of the item's vertices, clipped to the framebuffer; null if empty. */
  bounds(p) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < p.xs.length; i++) {
      const x = p.xs[i];
      const y = p.ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const clip = {
      x0: Math.max(0, Math.floor(minX / SUBPIXEL)),
      y0: Math.max(0, Math.floor(minY / SUBPIXEL)),
      x1: Math.min(this.width, Math.ceil(maxX / SUBPIXEL)),
      y1: Math.min(this.height, Math.ceil(maxY / SUBPIXEL))
    };
    return clip.x0 < clip.x1 && clip.y0 < clip.y1 ? clip : null;
  }
  /** Union alpha coverage (vertex alpha x texel alpha) of the mask items over `box`: c = c + a - c*a. */
  maskCoverage(masks, box) {
    const bw = box.x1 - box.x0;
    const cov = new Float32Array(bw * (box.y1 - box.y0));
    const texel = this.texel;
    for (const mask of masks) {
      const m = this.prepare(mask);
      const { colors, uvs, texture } = m;
      const emit = (s) => {
        const inv = s.invArea;
        const a0 = s.i0 * 4 + 3;
        const a1 = s.i1 * 4 + 3;
        const a2 = s.i2 * 4 + 3;
        let w0 = s.w0;
        let w1 = s.w1;
        let w2 = s.w2;
        let o = (s.y - box.y0) * bw + (s.x0 - box.x0);
        for (let x = s.x0; x <= s.x1; x++, o++) {
          const l0 = w0 * inv;
          const l1 = w1 * inv;
          const l2 = w2 * inv;
          w0 += s.d0;
          w1 += s.d1;
          w2 += s.d2;
          let a = l0 * colors[a0] + l1 * colors[a1] + l2 * colors[a2];
          if (texture && uvs) {
            const u = l0 * uvs[s.i0 * 2] + l1 * uvs[s.i1 * 2] + l2 * uvs[s.i2 * 2];
            const v = l0 * uvs[s.i0 * 2 + 1] + l1 * uvs[s.i1 * 2 + 1] + l2 * uvs[s.i2 * 2 + 1];
            sampleBilinear(texture, u, v, texel);
            a *= texel[3];
          }
          if (!(a > 0)) continue;
          if (a > 1) a = 1;
          const c = cov[o];
          cov[o] = c + a - c * a;
        }
      };
      this.triangles(m, box, emit);
    }
    return cov;
  }
  fill(p, mode, clip, coverage, invert2) {
    const { colors, uvs, texture } = p;
    const fb = this.data;
    const stride = this.width;
    const cw = clip.x1 - clip.x0;
    const texel = this.texel;
    const emit = (s) => {
      const inv = s.invArea;
      const c0 = s.i0 * 4;
      const c13 = s.i1 * 4;
      const c23 = s.i2 * 4;
      let w0 = s.w0;
      let w1 = s.w1;
      let w2 = s.w2;
      let o = (s.y * stride + s.x0) * 4;
      let m = (s.y - clip.y0) * cw + (s.x0 - clip.x0);
      for (let x = s.x0; x <= s.x1; x++, o += 4, m++) {
        const l0 = w0 * inv;
        const l1 = w1 * inv;
        const l2 = w2 * inv;
        w0 += s.d0;
        w1 += s.d1;
        w2 += s.d2;
        let r = l0 * colors[c0] + l1 * colors[c13] + l2 * colors[c23];
        let g = l0 * colors[c0 + 1] + l1 * colors[c13 + 1] + l2 * colors[c23 + 1];
        let b = l0 * colors[c0 + 2] + l1 * colors[c13 + 2] + l2 * colors[c23 + 2];
        let a = l0 * colors[c0 + 3] + l1 * colors[c13 + 3] + l2 * colors[c23 + 3];
        if (texture && uvs) {
          const u = l0 * uvs[s.i0 * 2] + l1 * uvs[s.i1 * 2] + l2 * uvs[s.i2 * 2];
          const v = l0 * uvs[s.i0 * 2 + 1] + l1 * uvs[s.i1 * 2 + 1] + l2 * uvs[s.i2 * 2 + 1];
          sampleBilinear(texture, u, v, texel);
          r *= texel[0];
          g *= texel[1];
          b *= texel[2];
          a *= texel[3];
        }
        if (coverage) {
          const k = invert2 ? 1 - coverage[m] : coverage[m];
          r *= k;
          g *= k;
          b *= k;
          a *= k;
        }
        if (!(a > 0)) continue;
        blend(fb, o, r, g, b, a > 1 ? 1 : a, mode);
      }
    };
    this.triangles(p, clip, emit);
  }
  triangles(p, clip, emit) {
    const idx = p.indices;
    for (let t = 0; t < idx.length; t += 3) {
      rasterizeTriangle(p.xs, p.ys, idx[t], idx[t + 1], idx[t + 2], clip, this.span, emit);
    }
  }
  /** Box-filter ss x ss samples per pixel and convert premultiplied float to straight RGBA8. */
  resolve(ss) {
    const width = this.width / ss;
    const height = this.height / ss;
    const out = new Uint8ClampedArray(width * height * 4);
    const d = this.data;
    const count = ss * ss;
    for (let oy = 0; oy < height; oy++) {
      for (let ox = 0; ox < width; ox++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        for (let sy = 0; sy < ss; sy++) {
          let i = ((oy * ss + sy) * this.width + ox * ss) * 4;
          for (let sx = 0; sx < ss; sx++, i += 4) {
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
            a += d[i + 3];
          }
        }
        const a8 = Math.round(clamp012(a / count) * 255);
        if (a8 === 0) continue;
        const o = (oy * width + ox) * 4;
        out[o] = Math.round(clamp012(r / a) * 255);
        out[o + 1] = Math.round(clamp012(g / a) * 255);
        out[o + 2] = Math.round(clamp012(b / a) * 255);
        out[o + 3] = a8;
      }
    }
    return { width, height, data: out };
  }
};
function clamp012(v) {
  return v > 0 ? v < 1 ? v : 1 : 0;
}
function blend(d, o, r, g, b, a, mode) {
  const dr = d[o];
  const dg = d[o + 1];
  const db = d[o + 2];
  const da = d[o + 3];
  switch (mode) {
    case ADD:
      d[o] = Math.min(1, r + dr);
      d[o + 1] = Math.min(1, g + dg);
      d[o + 2] = Math.min(1, b + db);
      d[o + 3] = Math.min(1, a + da);
      return;
    case MULTIPLY: {
      const ks = 1 - da;
      const kd = 1 - a;
      d[o] = r * dr + r * ks + dr * kd;
      d[o + 1] = g * dg + g * ks + dg * kd;
      d[o + 2] = b * db + b * ks + db * kd;
      d[o + 3] = a * da + a * ks + da * kd;
      return;
    }
    case SCREEN:
      d[o] = r + dr - r * dr;
      d[o + 1] = g + dg - g * dg;
      d[o + 2] = b + db - b * db;
      d[o + 3] = a + da - a * da;
      return;
    default: {
      const k = 1 - a;
      d[o] = r + dr * k;
      d[o + 1] = g + dg * k;
      d[o + 2] = b + db * k;
      d[o + 3] = a + da * k;
    }
  }
}

// src/render/draw.ts
var Coverage = class {
  x0;
  y0;
  x1;
  y1;
  /** Coverage 0..1 per region pixel, row-major. Read-only view: draw through the methods (they track touched rows). */
  data;
  /** Per region row: first and last touched column (absolute px); rowMin > rowMax = untouched. */
  rowMin;
  rowMax;
  /** Region defaults to the whole image; `bounds` = [minX, minY, maxX, maxY] in pixels (expanded to whole pixels, clipped). */
  constructor(img, bounds2) {
    this.x0 = bounds2 ? clampInt(Math.floor(bounds2[0]), 0, img.width) : 0;
    this.y0 = bounds2 ? clampInt(Math.floor(bounds2[1]), 0, img.height) : 0;
    this.x1 = bounds2 ? clampInt(Math.ceil(bounds2[2]), this.x0, img.width) : img.width;
    this.y1 = bounds2 ? clampInt(Math.ceil(bounds2[3]), this.y0, img.height) : img.height;
    this.data = new Float32Array((this.x1 - this.x0) * (this.y1 - this.y0));
    this.rowMin = new Int32Array(this.y1 - this.y0).fill(this.x1);
    this.rowMax = new Int32Array(this.y1 - this.y0).fill(this.x0 - 1);
  }
  put(px4, py, c) {
    const row = py - this.y0;
    const i = row * (this.x1 - this.x0) + (px4 - this.x0);
    if (!(c > this.data[i])) return;
    this.data[i] = c > 1 ? 1 : c;
    if (px4 < this.rowMin[row]) this.rowMin[row] = px4;
    if (px4 > this.rowMax[row]) this.rowMax[row] = px4;
  }
  /** Reset all coverage to zero (only touched pixels are visited), e.g. to reuse the buffer for another color. */
  clear() {
    const w = this.x1 - this.x0;
    for (let row = 0; row < this.rowMin.length; row++) {
      if (this.rowMin[row] > this.rowMax[row]) continue;
      const base = row * w - this.x0;
      this.data.fill(0, base + this.rowMin[row], base + this.rowMax[row] + 1);
      this.rowMin[row] = this.x1;
      this.rowMax[row] = this.x0 - 1;
    }
    return this;
  }
  /** Crisp rectangle with edges rounded to whole pixels, at the given coverage. */
  rect(x, y, w, h, value = 1) {
    const xa = Math.max(this.x0, Math.round(x));
    const xb = Math.min(this.x1, Math.round(x + w));
    const ya = Math.max(this.y0, Math.round(y));
    const yb = Math.min(this.y1, Math.round(y + h));
    for (let py = ya; py < yb; py++) for (let px4 = xa; px4 < xb; px4++) this.put(px4, py, value);
    return this;
  }
  /** Line segment with round caps. */
  segment(ax, ay, bx, by, width = 1, antialias = true) {
    if (![ax, ay, bx, by, width].every(Number.isFinite) || width <= 0) return this;
    if (!antialias) {
      ax = Math.floor(ax) + 0.5;
      ay = Math.floor(ay) + 0.5;
      bx = Math.floor(bx) + 0.5;
      by = Math.floor(by) + 0.5;
    }
    const hw = Math.max(width, 1) / 2;
    const alpha = Math.min(width, 1);
    const reach = hw + 1;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const pya = Math.max(this.y0, Math.floor(Math.min(ay, by) - reach));
    const pyb = Math.min(this.y1 - 1, Math.ceil(Math.max(ay, by) + reach));
    for (let py = pya; py <= pyb; py++) {
      const cy = py + 0.5;
      let lo = Math.min(ax, bx);
      let hi = Math.max(ax, bx);
      if (dy !== 0) {
        const ta = (cy - reach - ay) / dy;
        const tb = (cy + reach - ay) / dy;
        const t0 = Math.max(0, Math.min(ta, tb));
        const t1 = Math.min(1, Math.max(ta, tb));
        if (t0 > t1) continue;
        lo = Math.min(ax + t0 * dx, ax + t1 * dx);
        hi = Math.max(ax + t0 * dx, ax + t1 * dx);
      }
      const pxa = Math.max(this.x0, Math.floor(lo - reach));
      const pxb = Math.min(this.x1 - 1, Math.ceil(hi + reach));
      for (let px4 = pxa; px4 <= pxb; px4++) {
        const cx = px4 + 0.5;
        let t = len2 > 0 ? ((cx - ax) * dx + (cy - ay) * dy) / len2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = distance(ax + t * dx - cx, ay + t * dy - cy);
        const c = antialias ? (hw + 0.5 - d) * alpha : d <= hw ? 1 : 0;
        if (c > 0) this.put(px4, py, c);
      }
    }
    return this;
  }
  /**
   * Dashed segment: dashes of `dash` px separated by `gap` px, starting with a dash at (ax, ay).
   * A pattern finer than one pixel is indistinguishable from a solid line and is drawn as one.
   */
  dashed(ax, ay, bx, by, width = 1, dash = 6, gap = 4, antialias = true) {
    const len2 = distance(bx - ax, by - ay);
    const period = dash + Math.max(0, gap);
    if (!(len2 > 0) || !(dash > 0) || !(period >= 1) || !Number.isFinite(len2)) {
      return this.segment(ax, ay, bx, by, width, antialias);
    }
    const ux = (bx - ax) / len2;
    const uy = (by - ay) / len2;
    const reach = Math.max(width, 1) / 2 + 1;
    const range = clipRange(ax, ay, ux, uy, len2, this.x0 - reach, this.y0 - reach, this.x1 + reach, this.y1 + reach);
    if (!range) return this;
    const [s0, s1] = range;
    for (let k = Math.floor(s0 / period); ; k++) {
      const s = k * period;
      if (s >= len2 || s > s1) break;
      const e = Math.min(len2, s + dash);
      this.segment(ax + ux * s, ay + uy * s, ax + ux * e, ay + uy * e, width, antialias);
    }
    return this;
  }
  /** Polyline through flat points [x0, y0, x1, y1, ...]. */
  polyline(points, width = 1, antialias = true, closed = false) {
    const n = Math.floor(points.length / 2);
    if (n === 1) return this.segment(points[0], points[1], points[0], points[1], width, antialias);
    for (let i = 0; i + 1 < n; i++) {
      this.segment(points[i * 2], points[i * 2 + 1], points[i * 2 + 2], points[i * 2 + 3], width, antialias);
    }
    if (closed && n > 2) this.segment(points[n * 2 - 2], points[n * 2 - 1], points[0], points[1], width, antialias);
    return this;
  }
  /** Filled disc of radius r. */
  disc(cx, cy, r, antialias = true) {
    return this.radial(cx, cy, r + 1, (d) => antialias ? r + 0.5 - d : d <= r ? 1 : 0);
  }
  /** Circle outline of radius r (centered on the circle) and the given width. */
  ring(cx, cy, r, width = 1, antialias = true) {
    const hw = Math.max(width, 1) / 2;
    const alpha = Math.min(width, 1);
    return this.radial(cx, cy, r + hw + 1, (d) => {
      const e = Math.abs(d - r);
      return antialias ? (hw + 0.5 - e) * alpha : e <= hw ? 1 : 0;
    });
  }
  radial(cx, cy, reach, cov) {
    if (![cx, cy, reach].every(Number.isFinite)) return this;
    const pxa = Math.max(this.x0, Math.floor(cx - reach));
    const pxb = Math.min(this.x1 - 1, Math.ceil(cx + reach));
    const pya = Math.max(this.y0, Math.floor(cy - reach));
    const pyb = Math.min(this.y1 - 1, Math.ceil(cy + reach));
    for (let py = pya; py <= pyb; py++) {
      for (let px4 = pxa; px4 <= pxb; px4++) {
        const c = cov(distance(px4 + 0.5 - cx, py + 0.5 - cy));
        if (c > 0) this.put(px4, py, c);
      }
    }
    return this;
  }
  /** Blend `color` onto `img` through the accumulated coverage. */
  composite(img, color2) {
    const [r, g, b, a8] = toRGBA8(resolveColor(color2));
    const a = a8 / 255;
    const w = this.x1 - this.x0;
    for (let py = this.y0; py < this.y1; py++) {
      const row = py - this.y0;
      const base = row * w - this.x0;
      for (let px4 = this.rowMin[row]; px4 <= this.rowMax[row]; px4++) {
        const c = this.data[base + px4];
        if (c > 0) blendOver(img.data, (py * img.width + px4) * 4, r, g, b, a * c);
      }
    }
  }
};
function distance(x, y) {
  return Math.sqrt(x * x + y * y);
}
function clampInt(v, lo, hi) {
  return v >= lo ? v > hi ? hi : v : lo;
}
function clipRange(x, y, ux, uy, len2, minX, minY, maxX, maxY) {
  let s0 = 0;
  let s1 = len2;
  for (const [p, u, lo, hi] of [
    [x, ux, minX, maxX],
    [y, uy, minY, maxY]
  ]) {
    if (u === 0) {
      if (p < lo || p > hi) return null;
      continue;
    }
    const a = (lo - p) / u;
    const b = (hi - p) / u;
    s0 = Math.max(s0, Math.min(a, b));
    s1 = Math.min(s1, Math.max(a, b));
  }
  return s0 <= s1 ? [s0, s1] : null;
}
function fillRect(img, x, y, w, h, color2) {
  const [r, g, b, a8] = toRGBA8(resolveColor(color2));
  const a = a8 / 255;
  const xa = Math.max(0, Math.round(x));
  const xb = Math.min(img.width, Math.round(x + w));
  const ya = Math.max(0, Math.round(y));
  const yb = Math.min(img.height, Math.round(y + h));
  for (let py = ya; py < yb; py++) {
    for (let px4 = xa; px4 < xb; px4++) blendOver(img.data, (py * img.width + px4) * 4, r, g, b, a);
  }
}

// src/render/font.ts
var GLYPH_WIDTH = 5;
var GLYPH_HEIGHT = 7;
var CELL_WIDTH = 6;
var CELL_HEIGHT = 8;
var FIRST = 32;
var LAST = 126;
var GLYPH_ROWS = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "!": [4, 4, 4, 4, 4, 0, 4],
  '"': [10, 10, 10, 0, 0, 0, 0],
  "#": [10, 10, 31, 10, 31, 10, 10],
  $: [4, 15, 20, 14, 5, 30, 4],
  "%": [24, 25, 2, 4, 8, 19, 3],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "'": [12, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "*": [0, 4, 21, 14, 21, 4, 0],
  "+": [0, 4, 4, 31, 4, 4, 0],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "-": [0, 0, 0, 31, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "/": [0, 1, 2, 4, 8, 16, 0],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "<": [2, 4, 8, 16, 8, 4, 2],
  "=": [0, 0, 31, 0, 31, 0, 0],
  ">": [8, 4, 2, 1, 2, 4, 8],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "@": [14, 17, 1, 13, 21, 21, 14],
  A: [14, 17, 17, 17, 31, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "[": [14, 8, 8, 8, 8, 8, 14],
  "\\": [0, 16, 8, 4, 2, 1, 0],
  "]": [14, 2, 2, 2, 2, 2, 14],
  "^": [4, 10, 17, 0, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 31],
  "`": [8, 4, 2, 0, 0, 0, 0],
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 22, 25, 17, 17, 30],
  c: [0, 0, 14, 16, 16, 17, 14],
  d: [1, 1, 13, 19, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14],
  f: [6, 9, 8, 28, 8, 8, 8],
  g: [0, 15, 17, 17, 15, 1, 14],
  h: [16, 16, 22, 25, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14],
  j: [2, 0, 6, 2, 2, 18, 12],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 17, 17],
  n: [0, 0, 22, 25, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 0, 30, 17, 30, 16, 16],
  q: [0, 0, 13, 19, 15, 1, 1],
  r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 14, 16, 14, 1, 30],
  t: [8, 8, 28, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13],
  v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 17, 21, 21, 10],
  x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 15, 1, 14],
  z: [0, 0, 31, 2, 4, 8, 31],
  "{": [2, 4, 4, 8, 4, 4, 2],
  "|": [4, 4, 4, 4, 4, 4, 4],
  "}": [8, 4, 4, 2, 4, 4, 8],
  "~": [0, 0, 8, 21, 2, 0, 0]
};
var GLYPHS = (() => {
  const out = new Uint8Array((LAST - FIRST + 1) * GLYPH_HEIGHT);
  for (let code = FIRST; code <= LAST; code++) {
    const rows = GLYPH_ROWS[String.fromCharCode(code)];
    if (!rows || rows.length !== GLYPH_HEIGHT) throw new Error(`font: missing glyph for code ${code}`);
    out.set(rows, (code - FIRST) * GLYPH_HEIGHT);
  }
  return out;
})();
var FALLBACK = "?".charCodeAt(0);
function glyphRows(ch) {
  const code = ch.charCodeAt(0);
  const c = code >= FIRST && code <= LAST ? code : FALLBACK;
  return GLYPHS.subarray((c - FIRST) * GLYPH_HEIGHT, (c - FIRST + 1) * GLYPH_HEIGHT);
}
function textScale(opts) {
  const s = Math.floor(opts?.scale ?? 1);
  return Number.isFinite(s) && s >= 1 ? s : 1;
}
function lines(text) {
  return text.split(/\r\n|\r|\n/).map((l) => Array.from(l));
}
function measureText(text, opts) {
  if (text.length === 0) return { width: 0, height: 0 };
  const s = textScale(opts);
  const ls = lines(text);
  const cols = Math.max(...ls.map((l) => l.length));
  return { width: cols > 0 ? (cols * CELL_WIDTH - 1) * s : 0, height: (ls.length * CELL_HEIGHT - 1) * s };
}
function drawText(img, x, y, text, color2, opts) {
  const s = textScale(opts);
  const [r, g, b, a8] = toRGBA8(resolveColor(color2));
  const a = a8 / 255;
  const ox = Math.round(x);
  let oy = Math.round(y);
  for (const line of lines(text)) {
    for (let ci = 0; ci < line.length; ci++) {
      const rows = glyphRows(line[ci]);
      const gx = ox + ci * CELL_WIDTH * s;
      for (let row = 0; row < GLYPH_HEIGHT; row++) {
        const bits = rows[row];
        if (bits === 0) continue;
        for (let col = 0; col < GLYPH_WIDTH; col++) {
          if (!(bits & 16 >> col)) continue;
          const px0 = gx + col * s;
          const py0 = oy + row * s;
          for (let py = Math.max(0, py0); py < Math.min(img.height, py0 + s); py++) {
            for (let px4 = Math.max(0, px0); px4 < Math.min(img.width, px0 + s); px4++) {
              blendOver(img.data, (py * img.width + px4) * 4, r, g, b, a);
            }
          }
        }
      }
    }
    oy += CELL_HEIGHT * s;
  }
}
var LABEL_TEXT = [1, 1, 1, 1];
var LABEL_BOX = [0.05, 0.05, 0.07, 0.72];
function measureLabel(text, x, y, opts) {
  const pad = labelPadding(opts);
  const m = measureText(text, opts);
  return { x: Math.round(x), y: Math.round(y), width: m.width + 2 * pad, height: m.height + 2 * pad };
}
function labelPadding(opts) {
  const pad = opts?.padding;
  return pad !== void 0 && Number.isFinite(pad) ? Math.max(0, Math.round(pad)) : 2 * textScale(opts);
}
function drawLabel(img, x, y, text, opts) {
  const box = measureLabel(text, x, y, opts);
  const pad = labelPadding(opts);
  fillRect(img, box.x, box.y, box.width, box.height, opts?.background ?? LABEL_BOX);
  drawText(img, box.x + pad, box.y + pad, text, opts?.color ?? LABEL_TEXT, opts);
  return box;
}

// src/render/overlay.ts
var SHADOW = [0, 0, 0, 0.55];
var GRID = [0.55, 0.62, 0.75, 0.6];
var GRID_MINOR = 0.45;
var GRID_TEXT = [0.8, 0.88, 1, 1];
var MESH = [0.15, 0.75, 1, 0.55];
var WARP = [1, 0.35, 0.85, 0.95];
var BOUNDS = [1, 0.85, 0.2, 0.95];
var LINK = [1, 1, 1, 0.8];
var LABEL_TEXT2 = [1, 1, 1, 1];
var PART_LABEL_TEXT = [BOUNDS[0], BOUNDS[1], BOUNDS[2], 1];
var LEADER_DASH = 3;
var LEADER_GAP = 2;
var LEADER_TINT = 0.45;
var MOVED_PART_INDENT = 10;
var BONE_PALETTE = [
  [1, 0.33, 0.33, 1],
  [0.33, 1, 0.4, 1],
  [0.35, 0.6, 1, 1],
  [1, 0.8, 0.2, 1],
  [1, 0.35, 1, 1],
  [0.2, 0.87, 0.87, 1],
  [1, 0.6, 0.2, 1],
  [0.67, 0.47, 1, 1]
];
var LAYER_ORDER = ["grid", "mesh", "warps", "bounds", "bones", "labels"];
function px3(v, x, y) {
  return [(x - v.x) * v.scale, (y - v.y) * v.scale];
}
function lookup(record, id) {
  return Object.hasOwn(record, id) ? record[id] : void 0;
}
function focusOf(model, opts) {
  if (!opts.only) return { bones: null, warps: null, parts: null };
  const ids = new Set(opts.only);
  const bones = new Set(ids);
  if (opts.onlyChain) {
    const parentOf2 = new Map(model.bones.map((b) => [b.id, b.parent ?? null]));
    for (const id of [...ids]) {
      let p = parentOf2.get(id) ?? null;
      for (let guard = 0; p !== null && guard < model.bones.length; guard++) {
        bones.add(p);
        p = parentOf2.get(p) ?? null;
      }
    }
  }
  return { bones, warps: ids, parts: ids };
}
function shown(set, id) {
  return set === null || set.has(id);
}
function drawOverlay(img, scene, opts) {
  const vb = opts.viewBox ?? [0, 0, scene.list.width, scene.list.height];
  const focus = focusOf(scene.model, opts);
  const view = { x: vb[0], y: vb[1], scale: opts.scale ?? 1 };
  if (!(view.scale > 0) || !Number.isFinite(view.scale)) {
    throw new RangeError(`drawOverlay: invalid scale ${opts.scale}`);
  }
  const layers = new Set(opts.layers);
  const textScale2 = Math.max(1, Math.floor(opts.textScale ?? (Math.min(img.width, img.height) >= 1536 ? 2 : 1)));
  for (const layer of LAYER_ORDER) {
    if (!layers.has(layer)) continue;
    switch (layer) {
      case "grid":
        drawGrid(img, vb, view, opts.gridStep ?? 50, textScale2);
        break;
      case "mesh":
        drawMesh(img, scene.list, view, focus);
        break;
      case "warps":
        drawWarps(img, scene, view, focus);
        break;
      case "bounds":
        drawBounds(img, scene.pose, view, focus);
        break;
      case "bones":
        drawBones(img, scene, view, focus);
        break;
      case "labels":
        drawLabels(img, scene, view, textScale2, focus);
        break;
    }
  }
}
function drawGrid(img, vb, v, step, textScale2) {
  if (!(step > 0) || !Number.isFinite(step)) {
    throw new RangeError(`drawOverlay: gridStep must be positive, got ${step}`);
  }
  while (step * v.scale < 4) step *= 2;
  const major = step * Math.max(1, Math.round(100 / step));
  const isMajor = (g) => Math.abs(g / major - Math.round(g / major)) < 1e-9;
  const cov = new Coverage(img);
  const xs = [];
  const ys = [];
  for (let i = Math.ceil(vb[0] / step); i * step <= vb[0] + vb[2]; i++) {
    const g = i * step;
    const p = Math.floor((g - v.x) * v.scale);
    if (p < 0 || p >= img.width) continue;
    cov.rect(p, 0, 1, img.height, isMajor(g) ? 1 : GRID_MINOR);
    if (isMajor(g)) xs.push([g, p]);
  }
  for (let i = Math.ceil(vb[1] / step); i * step <= vb[1] + vb[3]; i++) {
    const g = i * step;
    const p = Math.floor((g - v.y) * v.scale);
    if (p < 0 || p >= img.height) continue;
    cov.rect(0, p, img.width, 1, isMajor(g) ? 1 : GRID_MINOR);
    if (isMajor(g)) ys.push([g, p]);
  }
  cov.composite(img, GRID);
  const placed = [];
  const label = (text, x, y) => {
    const box = measureLabel(text, x, y, { scale: textScale2 });
    if (box.x + box.width > img.width || box.y + box.height > img.height) return;
    if (placed.some((r) => overlaps(r, box))) return;
    placed.push(drawLabel(img, x, y, text, { scale: textScale2, color: GRID_TEXT }));
  };
  for (const [g, p] of xs) label(formatCoord(g), p + 2, 1);
  for (const [g, p] of ys) label(formatCoord(g), 1, p + 2);
}
function formatCoord(v) {
  return String(Math.round(v * 1e3) / 1e3);
}
function drawMesh(img, list, v, focus) {
  const cov = new Coverage(img);
  for (const item of list.draws) {
    if (!shown(focus.parts, item.partId)) continue;
    const pos = item.positions;
    const n = pos.length / 2;
    const idx = item.indices;
    const seen = /* @__PURE__ */ new Set();
    const edge = (a, b) => {
      if (a >= n || b >= n) return;
      const key = a < b ? a * n + b : b * n + a;
      if (seen.has(key)) return;
      seen.add(key);
      const [ax, ay] = px3(v, pos[a * 2], pos[a * 2 + 1]);
      const [bx, by] = px3(v, pos[b * 2], pos[b * 2 + 1]);
      cov.segment(ax, ay, bx, by, 1);
    };
    for (let t = 0; t + 2 < idx.length; t += 3) {
      edge(idx[t], idx[t + 1]);
      edge(idx[t + 1], idx[t + 2]);
      edge(idx[t + 2], idx[t]);
    }
  }
  cov.composite(img, MESH);
}
function drawWarps(img, scene, v, focus) {
  const polylines = [];
  const points = [];
  for (const id of orderedIds(scene.model.warps, scene.pose.warps)) {
    if (!shown(focus.warps, id)) continue;
    const w = scene.pose.warps[id];
    const stride = w.cols + 1;
    const at = (col, row) => px3(v, w.points[(row * stride + col) * 2], w.points[(row * stride + col) * 2 + 1]);
    for (let row = 0; row <= w.rows; row++) {
      polylines.push(Array.from({ length: stride }, (_, col) => at(col, row)).flat());
      for (let col = 0; col <= w.cols; col++) points.push(...at(col, row));
    }
    for (let col = 0; col <= w.cols; col++)
      polylines.push(Array.from({ length: w.rows + 1 }, (_, row) => at(col, row)).flat());
  }
  const box = region(points, 6);
  const shadow = new Coverage(img, box);
  const lines2 = new Coverage(img, box);
  const dotShadow = new Coverage(img, box);
  const dots = new Coverage(img, box);
  for (const line of polylines) {
    shadow.polyline(line, 3);
    lines2.polyline(line, 1);
  }
  for (let i = 0; i < points.length; i += 2) {
    dotShadow.disc(points[i], points[i + 1], 3.5);
    dots.disc(points[i], points[i + 1], 2);
  }
  shadow.composite(img, SHADOW);
  lines2.composite(img, WARP);
  dotShadow.composite(img, SHADOW);
  dots.composite(img, WARP);
}
function region(points, margin) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < points.length; i += 2) {
    if (points[i] < minX) minX = points[i];
    if (points[i] > maxX) maxX = points[i];
    if (points[i + 1] < minY) minY = points[i + 1];
    if (points[i + 1] > maxY) maxY = points[i + 1];
  }
  return [minX - margin, minY - margin, maxX + margin, maxY + margin];
}
function orderedIds(defs, present) {
  const ids = defs.map((d) => d.id).filter((id) => Object.hasOwn(present, id));
  const known = new Set(ids);
  return [...ids, ...Object.keys(present).filter((id) => !known.has(id))];
}
function boundsRect(v, b) {
  const [x0, y0] = px3(v, b[0], b[1]);
  const [x1, y1] = px3(v, b[0] + b[2], b[1] + b[3]);
  const x = Math.floor(x0);
  const y = Math.floor(y0);
  return { x, y, width: Math.max(1, Math.ceil(x1) - x), height: Math.max(1, Math.ceil(y1) - y) };
}
function outline(cov, r, t) {
  cov.rect(r.x, r.y, r.width, t).rect(r.x, r.y + r.height - t, r.width, t).rect(r.x, r.y, t, r.height).rect(r.x + r.width - t, r.y, t, r.height);
}
function drawBounds(img, pose, v, focus) {
  const rects = [];
  for (const id of pose.drawOrder) {
    if (!shown(focus.parts, id)) continue;
    const b = lookup(pose.parts, id)?.bounds;
    if (b) rects.push(boundsRect(v, b));
  }
  const box = region(
    rects.flatMap((r) => [r.x, r.y, r.x + r.width, r.y + r.height]),
    2
  );
  const shadow = new Coverage(img, box);
  const lines2 = new Coverage(img, box);
  for (const r of rects) {
    outline(shadow, { x: r.x - 1, y: r.y - 1, width: r.width + 2, height: r.height + 2 }, 3);
    outline(lines2, r, 1);
  }
  shadow.composite(img, SHADOW);
  lines2.composite(img, BOUNDS);
}
function boneColors(model) {
  const out = /* @__PURE__ */ new Map();
  model.bones.forEach((bone, i) => {
    const c = bone.color !== void 0 ? parseColor(bone.color) : null;
    out.set(bone.id, c ? [c[0], c[1], c[2], 1] : BONE_PALETTE[i % BONE_PALETTE.length]);
  });
  return out;
}
function drawBones(img, scene, v, focus) {
  const { model, pose } = scene;
  const colors = boneColors(model);
  const bones = model.bones.flatMap((bone) => {
    if (!shown(focus.bones, bone.id)) return [];
    const bp = lookup(pose.bones, bone.id);
    return bp ? [{ bone, joint: px3(v, bp.x, bp.y), tip: px3(v, bp.tip[0], bp.tip[1]) }] : [];
  });
  const segments = [];
  for (const { bone, joint } of bones) {
    const parent = bone.parent && shown(focus.bones, bone.parent) ? lookup(pose.bones, bone.parent) : void 0;
    if (!parent) continue;
    const [ax, ay] = px3(v, parent.x, parent.y);
    if (distance(joint[0] - ax, joint[1] - ay) >= 1) segments.push(ax, ay, joint[0], joint[1]);
  }
  const linkBox = region(segments, 3);
  const linkShadow = new Coverage(img, linkBox);
  const links = new Coverage(img, linkBox);
  for (let i = 0; i < segments.length; i += 4) {
    const [ax, ay, bx, by] = segments.slice(i, i + 4);
    linkShadow.segment(ax, ay, bx, by, 3);
    links.dashed(ax, ay, bx, by, 1, 4, 3);
  }
  linkShadow.composite(img, SHADOW);
  links.composite(img, LINK);
  const box = region(
    bones.flatMap(({ joint, tip }) => [...joint, ...tip]),
    8
  );
  const shadow = new Coverage(img, box);
  const body = new Coverage(img, box);
  for (const { bone, joint, tip } of bones) {
    const [jx, jy] = joint;
    const [tx, ty] = tip;
    if (distance(tx - jx, ty - jy) < 1) {
      for (const [dx, dy] of [
        [5, 5],
        [5, -5]
      ]) {
        shadow.segment(jx - dx, jy - dy, jx + dx, jy + dy, 4);
        body.segment(jx - dx, jy - dy, jx + dx, jy + dy, 2);
      }
    } else {
      shadow.segment(jx, jy, tx, ty, 5).disc(tx, ty, 3.5);
      body.segment(jx, jy, tx, ty, 3).disc(tx, ty, 2);
    }
    shadow.disc(jx, jy, 6);
    body.ring(jx, jy, 4, 2);
    shadow.composite(img, SHADOW);
    body.composite(img, colors.get(bone.id) ?? BONE_PALETTE[0]);
    shadow.clear();
    body.clear();
  }
}
function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
function placeBlock(img, placed, block, step, altX, movedX = block.x) {
  const clampX = (x) => Math.max(0, Math.min(img.width - block.width, x));
  const clampY = (y) => Math.max(0, Math.min(img.height - block.height, y));
  for (const x of altX === null ? [block.x] : [block.x, altX]) {
    for (let k = 0; k <= 16; k++) {
      const offset = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * step;
      const y = block.y + offset;
      if (y < 0 || y + block.height > img.height) continue;
      const cand = { ...block, x: clampX(k > 0 && x === block.x ? movedX : x), y };
      if (!placed.some((r) => overlaps(r, cand))) return cand;
    }
  }
  return { ...block, x: clampX(block.x), y: clampY(block.y) };
}
function leaderColor(c) {
  return [c[0] + (1 - c[0]) * LEADER_TINT, c[1] + (1 - c[1]) * LEADER_TINT, c[2] + (1 - c[2]) * LEADER_TINT, 1];
}
function leaderEnd(r, x, y) {
  if (x < r.x) return [r.x, r.y + r.height / 2];
  if (x > r.x + r.width) return [r.x + r.width, r.y + r.height / 2];
  return [r.x + r.width / 2, y < r.y + r.height / 2 ? r.y : r.y + r.height];
}
function drawLabels(img, scene, v, textScale2, focus) {
  const { model, pose } = scene;
  const colors = boneColors(model);
  const opts = { scale: textScale2 };
  const groups = /* @__PURE__ */ new Map();
  const group = (key, make) => {
    let g = groups.get(key);
    if (!g) groups.set(key, g = make());
    return g;
  };
  for (const bone of model.bones) {
    if (!shown(focus.bones, bone.id)) continue;
    const bp = lookup(pose.bones, bone.id);
    if (!bp) continue;
    const [jx, jy] = px3(v, bp.x, bp.y);
    if (!(jx >= 0 && jy >= 0 && jx < img.width && jy < img.height)) continue;
    const size = measureLabel(bone.id, 0, 0, opts);
    const color2 = colors.get(bone.id) ?? BONE_PALETTE[0];
    const g = group(`bone:${Math.round(jx)},${Math.round(jy)}`, () => ({
      anchor: [jx, jy],
      x: Math.round(jx + 8),
      y: Math.round(jy - size.height / 2),
      flip: true,
      color: color2,
      labels: []
    }));
    g.labels.push({ text: bone.id, width: size.width, height: size.height, color: LABEL_TEXT2, strip: color2 });
  }
  for (const id of pose.drawOrder) {
    if (!shown(focus.parts, id)) continue;
    const b = lookup(pose.parts, id)?.bounds;
    if (!b) continue;
    const r = boundsRect(v, b);
    if (!overlaps(r, { x: 0, y: 0, width: img.width, height: img.height })) continue;
    const size = measureLabel(id, 0, 0, opts);
    const g = group(`part:${r.x},${r.y}`, () => ({
      anchor: [r.x, r.y],
      x: r.x + 2,
      y: r.y + 2,
      movedX: r.x + 2 + MOVED_PART_INDENT,
      flip: false,
      color: PART_LABEL_TEXT,
      labels: []
    }));
    g.labels.push({ text: id, width: size.width, height: size.height, color: PART_LABEL_TEXT });
  }
  const placed = [];
  const blocks = [];
  for (const g of groups.values()) {
    const width = Math.max(...g.labels.map((l) => l.width));
    const height = g.labels.reduce((h, l) => h + l.height, 0) + g.labels.length - 1;
    const rowStep = g.labels[0].height + 1;
    const altX = g.flip && g.anchor[0] - 8 - width >= 0 ? Math.round(g.anchor[0] - 8 - width) : null;
    const box = placeBlock(img, placed, { x: g.x, y: g.y, width, height }, rowStep, altX, g.movedX);
    placed.push(box);
    blocks.push({ group: g, box });
  }
  const shadow = new Coverage(img);
  const line = new Coverage(img);
  for (const { group: g, box } of blocks) {
    const moved = Math.abs(box.y - g.y) > g.labels[0].height / 2 || box.x !== Math.max(0, Math.min(img.width - box.width, g.x));
    if (!moved) continue;
    const [ax, ay] = g.anchor;
    const [ex, ey] = leaderEnd(box, ax, ay);
    if (distance(ex - ax, ey - ay) < 3) continue;
    shadow.dashed(ax, ay, ex, ey, 3, LEADER_DASH, LEADER_GAP).disc(ax, ay, 3.5);
    line.dashed(ax, ay, ex, ey, 1, LEADER_DASH, LEADER_GAP).disc(ax, ay, 2);
    shadow.composite(img, SHADOW);
    line.composite(img, leaderColor(g.color));
    shadow.clear();
    line.clear();
  }
  for (const { group: g, box } of blocks) {
    let y = box.y;
    for (const l of g.labels) {
      drawLabel(img, box.x, y, l.text, { ...opts, color: l.color });
      if (l.strip) fillRect(img, box.x, y, 2, l.height, l.strip);
      y += l.height + 1;
    }
  }
}

// src/render/sheet.ts
var DEFAULT_BACKGROUND = [0.16, 0.16, 0.18, 1];
var CAPTION_GAP = 4;
var SUBCAPTION_GAP = 2;
var LINE_GAP = 2;
var CAPTION_MAX_LINES = 3;
var SUBCAPTION_MAX_LINES = 2;
var MIN_WRAP_CHARS = 4;
function charsIn(width, textScale2) {
  return Math.max(0, Math.floor((width + textScale2) / (CELL_WIDTH * textScale2)));
}
function oneLine(text) {
  return text.replace(/\s*[\r\n]\s*/g, " ");
}
function cut(line, max) {
  const chars = Array.from(line);
  if (chars.length <= max) return line;
  return max <= 2 ? chars.slice(0, Math.max(0, max)).join("") : chars.slice(0, max - 2).join("") + "..";
}
function fit(text, width, textScale2) {
  return cut(oneLine(text), charsIn(width, textScale2));
}
var len = (s) => Array.from(s).length;
var SPLITTERS = [(s) => s.split(/(?<= )/), (s) => s.split(/(?<=[,;:|])/), (s) => s.split(/(?==)/)];
var KEEP_VALUES = 2;
function pieces(text, max, mode, level = 0) {
  if (len(text.trimEnd()) <= max) return [text];
  if (level >= mode.levels) {
    if (!mode.hard) return [text];
    const chars = Array.from(text);
    const out = [];
    for (let i = 0; i < chars.length; i += max) out.push(chars.slice(i, i + max).join(""));
    return out;
  }
  const parts = SPLITTERS[level](text).filter((p) => p !== "");
  return parts.flatMap((p) => pieces(p, max, mode, level + 1));
}
function pack(parts, max) {
  const lines2 = [];
  let line = "";
  for (const p of parts) {
    if (line !== "" && len((line + p).trimEnd()) > max) {
      lines2.push(line.trimEnd());
      line = p.trimStart();
    } else {
      line += line === "" ? p.trimStart() : p;
    }
  }
  if (line.trimEnd() !== "") lines2.push(line.trimEnd());
  return lines2;
}
function tryWrap(text, max, maxLines, mode) {
  const lines2 = pack(pieces(text, max, mode), max);
  return lines2.length <= maxLines && lines2.every((l) => len(l) <= max) ? lines2 : null;
}
function captionIds(text) {
  return text.split(" ").flatMap((word) => {
    const eq = word.indexOf("=");
    return eq > 0 ? word.slice(0, eq).split(",") : [];
  });
}
function abbreviateIds(text, keep) {
  const short = (id) => {
    const chars = Array.from(id);
    return chars.length <= keep + 1 ? id : chars.slice(0, keep).join("") + ".";
  };
  return text.split(" ").map((word) => {
    const eq = word.indexOf("=");
    return eq > 0 ? word.slice(0, eq).split(",").map(short).join(",") + word.slice(eq) : word;
  }).join(" ");
}
function ellipsize(line, max) {
  const chars = Array.from(line);
  return max <= 2 ? chars.slice(0, max).join("") : chars.slice(0, Math.min(chars.length, max - 2)).join("") + "..";
}
function wrapCaption(text, width, opts = {}) {
  const textScale2 = Math.max(1, Math.floor(opts.textScale ?? 1));
  const maxLines = Math.max(1, Math.floor(opts.maxLines ?? CAPTION_MAX_LINES));
  const line = oneLine(text).trim();
  if (line === "") return [];
  const max = charsIn(width, textScale2);
  if (len(line) <= max) return [line];
  if (max < MIN_WRAP_CHARS || maxLines === 1) return [cut(line, max)];
  const soft = { levels: SPLITTERS.length, hard: false };
  const wrapped = tryWrap(line, max, maxLines, soft);
  if (wrapped) return wrapped;
  const keeps = [];
  for (let keep = Math.max(0, ...captionIds(line).map(len)) - 2; keep >= 1; keep--) keeps.push(keep);
  for (const mode of [{ levels: KEEP_VALUES, hard: false }, soft]) {
    for (const keep of keeps) {
      const lines3 = tryWrap(abbreviateIds(line, keep), max, maxLines, mode);
      if (lines3) return lines3;
    }
  }
  const all = { levels: SPLITTERS.length, hard: true };
  const hard = tryWrap(line, max, maxLines, all);
  if (hard) return hard;
  const lines2 = pack(pieces(keeps.length ? abbreviateIds(line, 1) : line, max, all), max);
  if (lines2.length <= maxLines) return lines2;
  const kept = lines2.slice(0, maxLines);
  kept[maxLines - 1] = ellipsize(kept[maxLines - 1], max);
  return kept;
}
function luminance(bg) {
  return (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) * bg[3];
}
function contrastText(bg) {
  return luminance(bg) > 0.5 ? [0.08, 0.08, 0.1, 1] : [0.92, 0.92, 0.94, 1];
}
function accentText(bg) {
  return luminance(bg) > 0.5 ? [0.6, 0.3, 0, 1] : [1, 0.78, 0.3, 1];
}
function textsOf(texts, fallback) {
  if (Array.isArray(texts)) return { any: texts.some((t) => t), list: texts };
  return { any: texts === void 0 ? fallback : texts === true, list: [] };
}
function layoutCaptions(captions, subcaptions, cellW, textScale2) {
  const cap = textsOf(captions, true);
  const sub = textsOf(subcaptions, false);
  const wrapAll = (list, maxLines) => list.map((t) => t ? wrapCaption(t, cellW, { textScale: textScale2, maxLines }) : []);
  const capLines = wrapAll(cap.list, CAPTION_MAX_LINES);
  const subLines = wrapAll(sub.list, SUBCAPTION_MAX_LINES);
  const most = (lines2, any) => any ? Math.max(1, ...lines2.map((l) => l.length)) : 0;
  const subRows = most(subLines, sub.any);
  const captionRows = cap.any || subRows ? most(capLines, true) : 0;
  const lineH = measureText("X", { scale: textScale2 }).height;
  const block = (n) => n ? n * lineH + (n - 1) * LINE_GAP : 0;
  const height = captionRows ? CAPTION_GAP + block(captionRows) + (subRows ? SUBCAPTION_GAP + block(subRows) : 0) : 0;
  return { captions: capLines, subcaptions: subLines, captionRows, subRows, height };
}
function sheetSize(count, cellW, cellH, opts = {}) {
  const n = Math.max(1, count);
  const columns = Math.max(1, Math.min(n, Math.floor(opts.columns ?? Math.ceil(Math.sqrt(n)))));
  const rows = Math.ceil(n / columns);
  const pad = Math.max(0, Math.round(opts.padding ?? 8));
  const textScale2 = Math.max(1, Math.floor(opts.textScale ?? 1));
  const lineH = measureText("X", { scale: textScale2 }).height;
  const captionH = layoutCaptions(opts.captions, opts.subcaptions, cellW, textScale2).height;
  const titleH = opts.title ? lineH + pad : 0;
  return { width: columns * cellW + (columns + 1) * pad, height: titleH + rows * (cellH + captionH) + (rows + 1) * pad, columns, rows };
}
function composeSheet(cells, opts = {}) {
  if (cells.length === 0) throw new Error("composeSheet: no cells");
  cells.forEach((c, i) => assertImage(c.image, `composeSheet: cell ${i}`));
  const n = cells.length;
  for (const key of ["columns", "padding", "scale", "textScale"]) {
    const v = opts[key];
    if (v !== void 0 && !Number.isFinite(v)) throw new RangeError(`composeSheet: ${key} must be a finite number, got ${v}`);
  }
  const columns = Math.max(1, Math.min(n, Math.floor(opts.columns ?? Math.ceil(Math.sqrt(n)))));
  const rows = Math.ceil(n / columns);
  const pad = Math.max(0, Math.round(opts.padding ?? 8));
  const scale = opts.scale ?? 1;
  if (!(scale > 0)) throw new RangeError(`composeSheet: scale must be positive, got ${scale}`);
  const textScale2 = Math.max(1, Math.floor(opts.textScale ?? 1));
  const background = opts.background ?? DEFAULT_BACKGROUND;
  const ink = contrastText(background);
  const images = cells.map(
    ({ image }) => scale === 1 ? image : resizeNearest(
      image,
      Math.max(1, Math.round(image.width * scale)),
      Math.max(1, Math.round(image.height * scale))
    )
  );
  const cellW = Math.max(...images.map((i) => i.width));
  const cellH = Math.max(...images.map((i) => i.height));
  const lineH = measureText("X", { scale: textScale2 }).height;
  const layout = layoutCaptions(
    cells.map((c) => c.caption),
    cells.map((c) => c.subcaption),
    cellW,
    textScale2
  );
  const captionH = layout.height;
  const titleH = opts.title ? lineH + pad : 0;
  const width = columns * cellW + (columns + 1) * pad;
  const height = titleH + rows * (cellH + captionH) + (rows + 1) * pad;
  const sheet = createImage(width, height, background);
  if (opts.title) drawText(sheet, pad, pad, fit(opts.title, width - 2 * pad, textScale2), ink, { scale: textScale2 });
  const centered = (lines2, x, y, color2) => {
    lines2.forEach((text, k) => {
      const tw = measureText(text, { scale: textScale2 }).width;
      drawText(sheet, x + Math.floor((cellW - tw) / 2), y + k * (lineH + LINE_GAP), text, color2, { scale: textScale2 });
    });
  };
  images.forEach((img, i) => {
    const x = pad + i % columns * (cellW + pad);
    const y = titleH + pad + Math.floor(i / columns) * (cellH + captionH + pad);
    blitImage(sheet, img, x + Math.floor((cellW - img.width) / 2), y + Math.floor((cellH - img.height) / 2));
    const top = y + cellH + CAPTION_GAP;
    centered(layout.captions[i], x, top, ink);
    const subTop = top + layout.captionRows * lineH + (layout.captionRows - 1) * LINE_GAP + SUBCAPTION_GAP;
    centered(layout.subcaptions[i], x, subTop, accentText(background));
  });
  return sheet;
}

// src/render/diff.ts
function diffImages(a, b, opts = {}) {
  assertImage(a, "diffImages: image a");
  assertImage(b, "diffImages: image b");
  if (a.width !== b.width || a.height !== b.height) {
    throw new RangeError(`diffImages: size mismatch ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  }
  const threshold = opts.threshold ?? 0;
  if (Number.isNaN(threshold)) throw new RangeError("diffImages: threshold must be a number (0..255)");
  const { width, height } = a;
  const n = width * height;
  const out = new Uint8ClampedArray(n * 4);
  const da = a.data;
  const db = b.data;
  let differentPixels = 0;
  let maxDelta = 0;
  let sum = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const delta = Math.max(
      Math.abs(da[i] - db[i]),
      Math.abs(da[i + 1] - db[i + 1]),
      Math.abs(da[i + 2] - db[i + 2]),
      Math.abs(da[i + 3] - db[i + 3])
    );
    sum += delta;
    if (delta > maxDelta) maxDelta = delta;
    if (delta > threshold) {
      differentPixels++;
      out[i] = 255;
      out[i + 1] = 0;
      out[i + 2] = 0;
    } else {
      const alpha = da[i + 3] / 255;
      const luma = 0.299 * da[i] + 0.587 * da[i + 1] + 0.114 * da[i + 2];
      const gray = Math.round((luma * alpha + 255 * (1 - alpha)) * 0.3);
      out[i] = out[i + 1] = out[i + 2] = gray;
    }
    out[i + 3] = 255;
  }
  return {
    width,
    height,
    differentPixels,
    maxDelta,
    meanDelta: n > 0 ? sum / n : 0,
    image: { width, height, data: out }
  };
}

// src/render/png.ts
import { deflateSync, inflateSync } from "node:zlib";
var SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
var MAX_PIXELS = 1 << 28;
var CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes, start = 0, end = bytes.length) {
  let c = 4294967295;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
}
function writeU32(out, pos, v) {
  out[pos] = v >>> 24;
  out[pos + 1] = v >>> 16 & 255;
  out[pos + 2] = v >>> 8 & 255;
  out[pos + 3] = v & 255;
}
function readU32(b, pos) {
  return (b[pos] << 24 | b[pos + 1] << 16 | b[pos + 2] << 8 | b[pos + 3]) >>> 0;
}
function pngChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  writeU32(out, 0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  writeU32(out, 8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}
function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
function encodePNG(img) {
  assertImage(img, "encodePNG");
  const { width, height, data } = img;
  if (width === 0 || height === 0) throw new RangeError(`encodePNG: PNG cannot be empty (${width}x${height})`);
  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  const candidates = [0, 1, 2, 3, 4].map(() => new Uint8Array(stride));
  const [none, sub, up, avg, pae] = candidates;
  const zero = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const row = data.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? data.subarray((y - 1) * stride, y * stride) : zero;
    const costs = [0, 0, 0, 0, 0];
    for (let i = 0; i < stride; i++) {
      const x = row[i];
      const a = i >= 4 ? row[i - 4] : 0;
      const b = prev[i];
      const c = i >= 4 ? prev[i - 4] : 0;
      none[i] = x;
      sub[i] = x - a;
      up[i] = x - b;
      avg[i] = x - (a + b >> 1);
      pae[i] = x - paeth(a, b, c);
      costs[0] += none[i] < 128 ? none[i] : 256 - none[i];
      costs[1] += sub[i] < 128 ? sub[i] : 256 - sub[i];
      costs[2] += up[i] < 128 ? up[i] : 256 - up[i];
      costs[3] += avg[i] < 128 ? avg[i] : 256 - avg[i];
      costs[4] += pae[i] < 128 ? pae[i] : 256 - pae[i];
    }
    let best = 0;
    for (let f = 1; f < 5; f++) if (costs[f] < costs[best]) best = f;
    const pos = y * (stride + 1);
    raw[pos] = best;
    raw.set(candidates[best], pos + 1);
  }
  const ihdr = new Uint8Array(13);
  writeU32(ihdr, 0, width);
  writeU32(ihdr, 4, height);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = deflateSync(raw);
  return concat([
    Uint8Array.from(SIGNATURE),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", new Uint8Array(idat.buffer, idat.byteOffset, idat.byteLength)),
    pngChunk("IEND", new Uint8Array(0))
  ]);
}
var CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
var DEPTHS = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
var ADAM7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2]
];
function fail(msg) {
  throw new Error(`PNG: ${msg}`);
}
function parseHeader(d) {
  if (d.length !== 13) fail(`IHDR must be 13 bytes, got ${d.length}`);
  const width = readU32(d, 0);
  const height = readU32(d, 4);
  const [depth, colorType, compression, filter, interlace] = [d[8], d[9], d[10], d[11], d[12]];
  if (width === 0 || height === 0 || width > 2147483647 || height > 2147483647) fail(`invalid size ${width}x${height}`);
  if (width * height > MAX_PIXELS) fail(`image too large (${width}x${height})`);
  const depths = DEPTHS[colorType];
  if (!depths) fail(`unsupported color type ${colorType}`);
  if (!depths.includes(depth)) {
    fail(`bit depth ${depth} is invalid for color type ${colorType} (allowed: ${depths.join(", ")})`);
  }
  if (compression !== 0) fail(`unknown compression method ${compression}`);
  if (filter !== 0) fail(`unknown filter method ${filter}`);
  if (interlace > 1) fail(`unknown interlace method ${interlace}`);
  return { width, height, depth, colorType, interlace, channels: CHANNELS[colorType] };
}
function unfilter(buf, offset, rows, rowBytes, bpp) {
  for (let y = 0; y < rows; y++) {
    const start = offset + y * (rowBytes + 1);
    const type = buf[start];
    const cur = start + 1;
    const prev = y > 0 ? cur - (rowBytes + 1) : -1;
    switch (type) {
      case 0:
        break;
      case 1:
        for (let i = bpp; i < rowBytes; i++) buf[cur + i] = buf[cur + i] + buf[cur + i - bpp] & 255;
        break;
      case 2:
        if (prev >= 0) for (let i = 0; i < rowBytes; i++) buf[cur + i] = buf[cur + i] + buf[prev + i] & 255;
        break;
      case 3:
        for (let i = 0; i < rowBytes; i++) {
          const a = i >= bpp ? buf[cur + i - bpp] : 0;
          const b = prev >= 0 ? buf[prev + i] : 0;
          buf[cur + i] = buf[cur + i] + (a + b >> 1) & 255;
        }
        break;
      case 4:
        for (let i = 0; i < rowBytes; i++) {
          const a = i >= bpp ? buf[cur + i - bpp] : 0;
          const b = prev >= 0 ? buf[prev + i] : 0;
          const c = prev >= 0 && i >= bpp ? buf[prev + i - bpp] : 0;
          buf[cur + i] = buf[cur + i] + paeth(a, b, c) & 255;
        }
        break;
      default:
        fail(`invalid filter type ${type} on scanline ${y}`);
    }
  }
}
function parseTransparency(h, trns, paletteSize) {
  if (!trns) return { key: null, alphas: null };
  if (h.colorType === 0) {
    if (trns.length < 2) fail("tRNS for grayscale must be 2 bytes");
    return { key: [trns[0] << 8 | trns[1]], alphas: null };
  }
  if (h.colorType === 2) {
    if (trns.length < 6) fail("tRNS for truecolor must be 6 bytes");
    return { key: [trns[0] << 8 | trns[1], trns[2] << 8 | trns[3], trns[4] << 8 | trns[5]], alphas: null };
  }
  if (h.colorType === 3) {
    if (trns.length > paletteSize) fail(`tRNS has ${trns.length} entries but the palette has ${paletteSize}`);
    return { key: null, alphas: trns };
  }
  return { key: null, alphas: null };
}
function decodePNG(bytes) {
  if (bytes.length < 8 || SIGNATURE.some((v, i) => bytes[i] !== v)) fail("invalid signature (not a PNG file)");
  let header = null;
  let palette = null;
  let trns = null;
  const idat = [];
  let ended = false;
  let pos = 8;
  while (pos < bytes.length && !ended) {
    if (pos + 12 > bytes.length) fail(`truncated chunk header at byte ${pos}`);
    const len2 = readU32(bytes, pos);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    if (!/^[A-Za-z]{4}$/.test(type)) fail(`invalid chunk type at byte ${pos}`);
    if (len2 > 2147483647 || pos + 12 + len2 > bytes.length) {
      fail(`chunk "${type}" at byte ${pos} is truncated (length ${len2})`);
    }
    const data = bytes.subarray(pos + 8, pos + 8 + len2);
    if (crc32(bytes, pos + 4, pos + 8 + len2) !== readU32(bytes, pos + 8 + len2)) {
      fail(`CRC mismatch in chunk "${type}" at byte ${pos}`);
    }
    pos += 12 + len2;
    if (!header && type !== "IHDR") fail(`first chunk must be IHDR, got "${type}"`);
    switch (type) {
      case "IHDR":
        if (header) fail("duplicate IHDR chunk");
        header = parseHeader(data);
        break;
      case "PLTE":
        if (len2 % 3 !== 0 || len2 === 0 || len2 > 768) fail(`invalid PLTE length ${len2}`);
        palette = data;
        break;
      case "tRNS":
        trns = data;
        break;
      case "IDAT":
        idat.push(data);
        break;
      case "IEND":
        ended = true;
        break;
      default:
        if ((type.charCodeAt(0) & 32) === 0) fail(`unsupported critical chunk "${type}"`);
    }
  }
  if (!header) fail("missing IHDR chunk");
  if (!ended) fail("missing IEND chunk (file truncated?)");
  if (idat.length === 0) fail("missing IDAT chunk");
  if (header.colorType === 3 && !palette) fail("indexed image without PLTE chunk");
  const expected = subImages(header).reduce((n, s) => n + s.rows * (s.rowBytes + 1), 0);
  const limit = expected * 2 + 1024;
  let raw;
  try {
    const inflated = inflateSync(concat(idat), { maxOutputLength: limit });
    raw = new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength);
  } catch (e) {
    if (e.code === "ERR_BUFFER_TOO_LARGE") {
      fail(`image data inflates beyond ${limit} bytes (a ${header.width}x${header.height} image needs ${expected})`);
    }
    fail(`corrupt image data (zlib: ${e.message})`);
  }
  return decodePixels(header, raw, palette, trns);
}
function subImages(h) {
  const bitsPerPixel = h.channels * h.depth;
  const out = [];
  for (const [x0, y0, dx, dy] of h.interlace ? ADAM7 : [[0, 0, 1, 1]]) {
    const cols = Math.ceil((h.width - x0) / dx);
    const rows = Math.ceil((h.height - y0) / dy);
    if (cols > 0 && rows > 0) out.push({ x0, y0, dx, dy, cols, rows, rowBytes: Math.ceil(cols * bitsPerPixel / 8) });
  }
  return out;
}
function decodePixels(h, raw, palette, trns) {
  const { width, height, depth, colorType, channels } = h;
  const paletteSize = palette ? palette.length / 3 : 0;
  const t = parseTransparency(h, trns, paletteSize);
  const out = new Uint8ClampedArray(width * height * 4);
  const bpp = Math.max(1, channels * depth >> 3);
  const maxSample = depth === 16 ? 65535 : (1 << depth) - 1;
  const to82 = (v) => depth === 8 ? v : Math.round(v * 255 / maxSample);
  let offset = 0;
  const px4 = [0, 0, 0, 0];
  for (const { x0, y0, dx, dy, cols: pw, rows: ph, rowBytes } of subImages(h)) {
    const need = ph * (rowBytes + 1);
    if (offset + need > raw.length) {
      fail(`image data truncated (have ${raw.length} bytes, need at least ${offset + need})`);
    }
    unfilter(raw, offset, ph, rowBytes, bpp);
    for (let row = 0; row < ph; row++) {
      const line = offset + row * (rowBytes + 1) + 1;
      const y = y0 + row * dy;
      for (let col = 0; col < pw; col++) {
        for (let ch = 0; ch < channels; ch++) px4[ch] = readSample(raw, line, col * channels + ch, depth);
        const o = (y * width + x0 + col * dx) * 4;
        switch (colorType) {
          case 0: {
            const g = to82(px4[0]);
            out[o] = out[o + 1] = out[o + 2] = g;
            out[o + 3] = t.key && px4[0] === t.key[0] ? 0 : 255;
            break;
          }
          case 2:
            out[o] = to82(px4[0]);
            out[o + 1] = to82(px4[1]);
            out[o + 2] = to82(px4[2]);
            out[o + 3] = t.key && px4[0] === t.key[0] && px4[1] === t.key[1] && px4[2] === t.key[2] ? 0 : 255;
            break;
          case 3: {
            const idx = px4[0];
            if (idx >= paletteSize) fail(`palette index ${idx} out of range (palette has ${paletteSize} entries)`);
            out[o] = palette[idx * 3];
            out[o + 1] = palette[idx * 3 + 1];
            out[o + 2] = palette[idx * 3 + 2];
            out[o + 3] = t.alphas && idx < t.alphas.length ? t.alphas[idx] : 255;
            break;
          }
          case 4: {
            const g = to82(px4[0]);
            out[o] = out[o + 1] = out[o + 2] = g;
            out[o + 3] = to82(px4[1]);
            break;
          }
          default:
            out[o] = to82(px4[0]);
            out[o + 1] = to82(px4[1]);
            out[o + 2] = to82(px4[2]);
            out[o + 3] = to82(px4[3]);
        }
      }
    }
    offset += need;
  }
  return { width, height, data: out };
}
function readSample(buf, line, index, depth) {
  if (depth === 8) return buf[line + index];
  if (depth === 16) return buf[line + index * 2] << 8 | buf[line + index * 2 + 1];
  const bit = index * depth;
  return buf[line + (bit >> 3)] >> 8 - depth - (bit & 7) & (1 << depth) - 1;
}

// src/ops/catalog.ts
var KIND = "parameter | texture | bone | warp | part | binding | ik | physics | animation";
var BINDING_SELECTOR = 'bindings only (they may have no id): select the binding by its target address instead of "id"';
var OP_CATALOG = [
  {
    op: "add",
    summary: `Add an item to a model section. The array is created if missing; duplicate ids fail. Bones may give "world": [x, y] (setup-space position) instead of local x/y, and "worldRotation" (setup-space degrees) instead of local rotation; both are converted with the parent's setup world transform (rotated, scaled and mirrored parents included).`,
    fields: {
      kind: `(required) ${KIND}`,
      value: '(required) the item object exactly as in the model file (see docs/SPEC.md); bones also accept "world" and "worldRotation"',
      index: "insert position (0 = first; default: append)",
      before: "insert before the item with this id",
      after: "insert after the item with this id"
    },
    example: { op: "add", kind: "bone", value: { id: "hand", parent: "forearm", world: [300, 220], worldRotation: 90, length: 30 } }
  },
  {
    op: "update",
    summary: 'Change fields of an item. "set" maps field paths to new values: dotted paths reach nested fields ("shape.rx", "stroke.width"), null deletes a field. Bones accept "world": [x, y] and "worldRotation": degrees (setup space); with "keepWorld": true a bone whose parent changes keeps its setup world pose (x/y/rotation/scale are recomputed, so they cannot be set in the same update). Ids change only with rename (an id-less binding can get one here). The message lists only fields whose value changed (long arrays summarized) and names the unchanged ones.',
    fields: {
      kind: `(required) ${KIND}`,
      id: "(required unless kind is binding) id of the item",
      set: '(required) {"<field.path>": value | null}; bones also accept "world" and "worldRotation"',
      keepWorld: 'bones: when "parent" changes, recompute x/y/rotation/scale (and remap their keyforms) so the bone stays where it is',
      target: BINDING_SELECTOR,
      params: "bindings: disambiguate by driving parameters when several bindings share a target"
    },
    example: { op: "update", kind: "part", id: "mouth", set: { "shape.rx": 20, "stroke.width": 3, description: null } }
  },
  {
    op: "remove",
    summary: `Remove an item. Without "cascade" it fails when anything references the item and lists every reference as a JSON pointer. With "cascade": true dependents are fixed up: child bones are reparented to the removed bone's parent keeping their setup world pose, warps/parts are reparented, mask and skin references dropped, and bindings/tracks/IK/physics entries that cannot exist without the item are removed. A removed parameter leaves multi-parameter bindings with the values they had at its default. The message lists everything cascaded, with WARNINGs where the rest pose or motion changes.`,
    fields: {
      kind: `(required) ${KIND}`,
      id: "(required unless kind is binding) id of the item",
      cascade: "true = also fix up / remove everything that references the item",
      target: BINDING_SELECTOR,
      params: "bindings: disambiguate by driving parameters"
    },
    example: { op: "remove", kind: "bone", id: "forearm", cascade: true }
  },
  {
    op: "rename",
    summary: 'Rename an item and update every reference. That covers parents, masks, skin bones, IK bones/targets, binding params, physics params, texture refs and address strings ("bone:old.rotation" -> "bone:new.rotation", "param:Old" -> "param:New").',
    fields: {
      kind: `(required) ${KIND}`,
      from: "(required) current id",
      to: "(required) new id"
    },
    example: { op: "rename", kind: "bone", from: "arm", to: "upperArm" }
  },
  {
    op: "set",
    summary: 'Set the setup (rest) value of one property. Addresses: bone:<id>.x|y|rotation|scaleX|scaleY|length, part:<id>.opacity|z|visible|tint|fill (solid colour)|stroke.color|stroke.width|shape.<field>, ik:<id>.mix. Point lists accept a full list or a sparse map {"<index>": [x, y]}. Parameter defaults and non-animatable fields (blend, parent, shape.detail, ...) use update; warp offsets have no setup value (bind them).',
    fields: {
      target: '(required) property address, e.g. "part:mouth.shape.rx"',
      value: "(required) absolute value (number, colour string, point list / sparse map, path string, boolean)"
    },
    example: { op: "set", target: "part:mouth.shape.points", value: { "2": [260, 250] } }
  },
  {
    op: "bind",
    summary: 'Create or replace a parameter -> property binding. A binding with the same target and the same parameter set is replaced (keeping its id, description and interpolation unless given); the message says added or replaced. Keys must form a full grid over the distinct "at" values of each parameter. Values are absolute; with "relative": true they are offsets added to the current setup value (numbers, point lists and sparse point maps; not colours, paths or booleans) and stored as absolute keyforms.',
    fields: {
      target: "(required) property address (not param:)",
      params: "(required) 1 to 3 parameter ids (a single id string is accepted)",
      keys: '(required) [{"at": [one value per param], "value": absolute value (an offset with "relative")}]',
      relative: 'true = key values are offsets from the current setup value (e.g. "value": 10 means setup + 10)',
      interpolation: '"linear" (default) or "step"',
      id: "optional binding id",
      description: "optional note"
    },
    example: {
      op: "bind",
      target: "part:mouth.shape.ry",
      params: ["MouthOpen"],
      keys: [
        { at: [0], value: 2 },
        { at: [1], value: 16 }
      ]
    }
  },
  {
    op: "bind_linear",
    summary: 'Make a numeric property follow one parameter linearly. Upserts the 2-key binding value = setup + scale \xD7 param, keyed at "at" (default: the parameter range), e.g. FootLY -> bone:footL.y with scale 1 moves the foot 1 px per unit. The message shows the formula and warns when the parameter default is not 0 (the rest pose would move).',
    fields: {
      target: '(required) address of a numeric property, e.g. "bone:footL.y"',
      param: "(required) parameter id",
      scale: "(required) property units per parameter unit (negative = opposite direction)",
      at: "[low, high] parameter values to key (default: [min, max] of the parameter)",
      id: "optional binding id",
      description: "optional note"
    },
    example: { op: "bind_linear", target: "bone:footL.y", param: "FootLY", scale: 1 }
  },
  {
    op: "bind_warp",
    summary: 'Bind warp offsets from head-turn poses. Generates full "warp:<id>.offsets" keyforms and upserts the binding. Per key: yaw/pitch (pseudo-3D turn: positive yaw turns toward +x, content shifts right and the far side compresses; positive pitch looks DOWN, content shifts +y, so with the Live2D convention "AngleY > 0 looks up" use negative pitch at AngleY > 0), then scale and rotate (clockwise degrees) about "pivot" (default: rect centre), then translate, plus optional raw "offsets" added on top.',
    fields: {
      warp: "(required) warp id",
      params: "(required) 1 to 3 parameter ids",
      keys: '(required) [{"at": [...], "yaw"?: deg (-90..90 exclusive), "pitch"?: deg (-90..90 exclusive; positive looks down), "scale"?: s | [sx, sy] (not 0), "rotate"?: deg, "pivot"?: [x, y], "translate"?: [dx, dy], "offsets"?: sparse map or full list}]',
      interpolation: '"linear" (default) or "step"',
      id: "optional binding id",
      description: "optional note"
    },
    example: {
      op: "bind_warp",
      warp: "faceWarp",
      params: ["AngleX"],
      keys: [
        { at: [-30], yaw: -25 },
        { at: [0] },
        { at: [30], yaw: 25 }
      ]
    }
  },
  {
    op: "follow",
    summary: 'Make a rigid accessory follow a point of a deformer. E.g. a hat on a turning head: the accessory ("warp" or "bone", attached next to the followed item, e.g. both on bone "head") gets keyforms over the key grid of the followed motion that put its anchor "at" exactly where Rig.mapPoint maps that point through "follow"; "rotate" / "scale" also match the local rotation / scale (from two probe points). A warp gets one "warp:<id>.offsets" binding, a bone x / y (rotation, scaleX / scaleY) bindings; a binding with the same target and params is replaced. The message reports the anchor shift and the residual error at keyforms and at grid midpoints.',
    fields: {
      warp: 'accessory warp id (give "warp" or "bone")',
      bone: 'accessory bone id (instead of "warp")',
      follow: "(required) warp or bone id to follow (e.g. the head warp); must not contain the accessory",
      at: '[x, y] setup-space anchor that must stay on the followed surface (e.g. where the hat touches the head), or "center" (default: centre of the accessory warp rect; a bone: its joint)',
      params: '1 to 3 parameter ids (default: those driving the bindings of "follow" and of its parents up to the first one the accessory also hangs from); the grid is every keyform value those bindings use',
      rotate: "true = also follow the local rotation",
      scale: "true = also follow the local (uniform) scale",
      probe: "distance in px of the two probe points left and right of the anchor for rotate / scale (default: a quarter of the accessory warp width; a bone: half its length, else 10)",
      description: "optional note on the generated bindings"
    },
    example: { op: "follow", warp: "hatWarp", follow: "headWarp", at: [256, 121] }
  },
  {
    op: "unbind",
    summary: 'Remove the binding(s) on a target. With "params", only the binding driven by exactly that parameter set.',
    fields: {
      target: "(required) property address",
      params: "parameter ids of the binding to remove (default: every binding on the target)"
    },
    example: { op: "unbind", target: "part:mouth.shape.ry", params: ["MouthOpen"] }
  },
  {
    op: "key",
    summary: 'Upsert one animation keyframe. Creates the track if missing, replaces a key at the same time (within 1e-6; its ease is kept unless given) and keeps keys sorted. The animation is created only when "duration" is given. Keys after the duration are rejected (update the duration first).',
    fields: {
      animation: "(required) animation id",
      target: '(required) "param:<id>" or a property address',
      t: "(required) time in seconds (0..duration)",
      v: "(required) absolute value at t",
      ease: 'easing from this key to the next (e.g. "inOutSine", "smooth", "step", [x1, y1, x2, y2])',
      duration: "seconds; creates the animation when it does not exist",
      loop: "loop flag for a newly created animation"
    },
    example: { op: "key", animation: "idle", target: "param:Breath", t: 1, v: 1, ease: "inOutSine", duration: 2 }
  },
  {
    op: "unkey",
    summary: "Remove one animation keyframe. The key at time t (within 1e-6) goes; the track is removed when its last key goes.",
    fields: {
      animation: "(required) animation id",
      target: "(required) track target address",
      t: "(required) key time"
    },
    example: { op: "unkey", animation: "idle", target: "param:Breath", t: 1 }
  },
  {
    op: "move",
    summary: "Reorder an item within its section. E.g. part draw order for equal z. Give exactly one of index, before, after.",
    fields: {
      kind: `(required) ${KIND}`,
      id: "(required unless kind is binding) id of the item",
      index: "final position (0 = first)",
      before: "place directly before this id",
      after: "place directly after this id",
      target: BINDING_SELECTOR,
      params: "bindings: disambiguate by driving parameters"
    },
    example: { op: "move", kind: "part", id: "hairBack", index: 0 }
  },
  {
    op: "recolor",
    summary: `Recolour parts by colour map or HSL shift. Select parts with "parts", "tag" or "all". "map": {"#old": "#new"} replaces exact colour matches (RGB; a key with alpha also matches alpha) and keeps each colour's own alpha; "hsl": {"h": degrees, "s": delta, "l": delta} rotates the hue and adds to saturation / lightness (0..1 units). Applies to written solid fills, gradient stops and stroke colours (tints with "include": ["tint"]) and to the binding keyforms and animation keys on those colour properties. Reports counts per part; fails when nothing changed (the hint lists the colours found).`,
    fields: {
      parts: "part ids to recolour",
      tag: "recolour every part with this tag",
      all: "true = recolour every part",
      map: '{"#old": "#new", ...} exact colour replacements (alpha kept)',
      hsl: '{"h"?: degrees, "s"?: -1..1, "l"?: -1..1} shift',
      include: '["tint"] = also recolour written tints'
    },
    example: { op: "recolor", tag: "hair", hsl: { h: 30, s: -0.1 } }
  },
  {
    op: "compose",
    summary: 'Bake layered animations into one new animation. Layers combine exactly like playback layers (weight, mode, start, hold); the result played alone at weight 1 matches them. Tracks on targets only one layer animates are copied (shifted by start, eases and offset kept) when that is exact, and layers of the same one-shot animation with disjoint windows (e.g. "blink" at 1 s and 3 s) are merged into one key list; other targets are baked by sampling the rig at "fps" (default 60) into linear keys, with a WARNING listing source key times and "hold": false window boundaries that fall between samples (and an fps that hits them). Events are merged. Duration defaults to the longest layer, loop to true when every layer loops. Fails on an existing id unless "replace": true.',
    fields: {
      id: "(required) id of the new animation",
      layers: `(required) bottom first: [{"animation": id, "weight"?: 0..1 (default 1), "mode"?: "override" | "add", "start"?: seconds, "hold"?: false = nothing outside the layer's window}] (a bare animation id is a full-weight layer)`,
      duration: "seconds (default: the longest layer; start + duration for one-shot layers)",
      fps: "bake sample rate, 0 < fps <= 1000 (default 60, whatever meta.fps says)",
      loop: "loop flag of the new animation (default: true when every layer loops)",
      replace: "true = overwrite an existing animation with this id",
      description: "optional note"
    },
    example: {
      op: "compose",
      id: "idleTalk",
      layers: [{ animation: "idle" }, { animation: "talk", mode: "add", start: 0.5, hold: false }]
    }
  },
  {
    op: "patch",
    summary: 'Low-level JSON Patch fallback. RFC 6902 operations (add, remove, replace, move, copy, test) with RFC 6901 JSON pointers, applied in order. Extension: an array segment may be an item id ("/parts/mouth/opacity").',
    fields: {
      patch: '(required) [{"op": "replace", "path": "/meta/name", "value": "hero"}, ...]'
    },
    example: {
      op: "patch",
      patch: [
        { op: "replace", path: "/meta/background", value: "#202830" },
        { op: "add", path: "/parts/mouth/tags", value: ["face"] }
      ]
    }
  }
];
var OP_NAMES = OP_CATALOG.map((d) => d.op);

// src/ops/model.ts
var KIND_SECTIONS = {
  parameter: "parameters",
  texture: "textures",
  bone: "bones",
  warp: "warps",
  part: "parts",
  binding: "bindings",
  ik: "ik",
  physics: "physics",
  animation: "animations"
};
var KINDS2 = Object.keys(KIND_SECTIONS);
var SECTION_KIND = Object.fromEntries(KINDS2.map((k) => [KIND_SECTIONS[k], k]));
var MODEL_KEYS = Object.keys(ModelSchema.shape);
var FILL_KEYS = Object.fromEntries(
  FillSchema.options.flatMap((o) => {
    if (!("shape" in o)) return [];
    const type = o.shape.type?.value;
    return typeof type === "string" ? [[type, Object.keys(o.shape)]] : [];
  })
);

// src/ops/keyforms.ts
var ROUNDING = { number: 1e-6, boolean: 1e-6, points: 1e-4, path: 1e-3, color: 1 / 255 };

// src/core/easing.ts
var c1 = 1.70158;
var c2 = c1 * 1.525;
var c3 = c1 + 1;
function outBounce(x) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}
var EASINGS = {
  linear: (t) => t,
  step: () => 0,
  inSine: (t) => 1 - Math.cos(t * Math.PI / 2),
  outSine: (t) => Math.sin(t * Math.PI / 2),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inBack: (t) => c3 * t * t * t - c1 * t * t,
  outBack: (t) => 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2),
  inOutBack: (t) => t < 0.5 ? Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2,
  outElastic: (t) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1,
  outBounce,
  // 'smooth' needs the neighbouring keys (Catmull-Rom); the rig samples it specially. Linear as a fallback.
  smooth: (t) => t
};
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (u) => ((ax * u + bx) * u + cx) * u;
  const sy = (u) => ((ay * u + by) * u + cy) * u;
  const dsx = (u) => (3 * ax * u + 2 * bx) * u + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(u) - x;
      if (Math.abs(e) < 1e-7) return sy(u);
      const d = dsx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= e / d;
    }
    let lo = 0;
    let hi = 1;
    u = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(u);
      if (Math.abs(v - x) < 1e-7) break;
      if (v < x) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return sy(u);
  };
}
var bezierCache = /* @__PURE__ */ new Map();
function easeFn(ease) {
  if (ease === void 0) return EASINGS.linear;
  if (typeof ease === "string") return EASINGS[ease] ?? EASINGS.linear;
  const key = ease.join(",");
  let fn = bezierCache.get(key);
  if (!fn) {
    fn = cubicBezier(ease[0], ease[1], ease[2], ease[3]);
    bezierCache.set(key, fn);
  }
  return fn;
}

// src/ops/values.ts
var EASE_NAMES = Object.keys(EASINGS);

// src/core/rig/compiled.ts
var BONE_STRIDE = 6;
var BONE_X = 0;
var BONE_Y = 1;
var BONE_ROTATION = 2;
var BONE_SCALE_X = 3;
var BONE_SCALE_Y = 4;
var BONE_LENGTH = 5;

// src/core/rig/curves.ts
var CLOSED_EPS = 1e-9;
function elements(v) {
  return Array.isArray(v) ? v : v.nums;
}
function slope(a, b, dt) {
  const k = dt > 0 ? 1 / dt : 0;
  if (typeof a === "number") return (b - a) * k;
  const ea = elements(a);
  const eb = elements(b);
  const out = new Array(ea.length);
  for (let i = 0; i < ea.length; i++) out[i] = (eb[i] - ea[i]) * k;
  return out;
}
function zeroLike(v) {
  return typeof v === "number" ? 0 : new Array(elements(v).length).fill(0);
}
function isClosedLoop(times, loop, duration) {
  const n = times.length;
  if (!loop || n < 2) return false;
  const eps = CLOSED_EPS * Math.max(1, duration);
  return Math.abs(times[0]) <= eps && Math.abs(times[n - 1] - duration) <= eps;
}
function keyTangents(times, values, loop, duration) {
  const n = times.length;
  const last = n - 1;
  const closed = isClosedLoop(times, loop, duration);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    let pt;
    let pv;
    let nt;
    let nv;
    if (i > 0) {
      pt = times[i - 1];
      pv = values[i - 1];
    } else if (closed) {
      pt = times[last - 1] - duration;
      pv = values[last - 1];
    }
    if (i < last) {
      nt = times[i + 1];
      nv = values[i + 1];
    } else if (closed) {
      nt = times[1] + duration;
      nv = values[1];
    }
    if (pv !== void 0 && nv !== void 0) out[i] = slope(pv, nv, nt - pt);
    else if (nv !== void 0) out[i] = slope(values[i], nv, nt - times[i]);
    else if (pv !== void 0) out[i] = slope(pv, values[i], times[i] - pt);
    else out[i] = zeroLike(values[i]);
  }
  return out;
}
function hermiteValue(a, b, ma, mb, dt, s) {
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = (s3 - 2 * s2 + s) * dt;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = (s3 - s2) * dt;
  if (typeof a === "number") return h00 * a + h10 * ma + h01 * b + h11 * mb;
  const ea = elements(a);
  const eb = elements(b);
  const ta = ma;
  const tb = mb;
  const nums2 = new Array(ea.length);
  for (let i = 0; i < ea.length; i++) nums2[i] = h00 * ea[i] + h10 * ta[i] + h01 * eb[i] + h11 * tb[i];
  if (Array.isArray(a)) return nums2;
  const p = a;
  return { template: p.template, commands: p.commands, nums: nums2 };
}

// src/core/rig/paths.ts
function snapArcFlags(p) {
  let nums2 = null;
  let k = 0;
  for (const cmd of p.commands) {
    if (cmd === "A" || cmd === "a") {
      for (const f of [k + 3, k + 4]) {
        const v = p.nums[f];
        if (v !== 0 && v !== 1) (nums2 ??= p.nums.slice())[f] = v >= 0.5 ? 1 : 0;
      }
    }
    k += pathArgCount(cmd);
  }
  return nums2 ? { template: p.template, commands: p.commands, nums: nums2 } : p;
}
function pathData(p) {
  let k = 0;
  return p.commands.map((cmd) => {
    const n = pathArgCount(cmd);
    const args = p.nums.slice(k, k += n);
    return n ? `${cmd}${args.join(" ")}` : cmd;
  }).join(" ");
}

// src/core/rig/warp.ts
function mapThroughWarp(points, cols, rows, rect, x, y) {
  const out = [0, 0];
  mapPoint(points, cols, rows, rect, x, y, out, 0);
  return out;
}
function mapPointsThroughWarp(points, cols, rows, rect, src, out) {
  for (let i = 0; i + 1 < src.length; i += 2) mapPoint(points, cols, rows, rect, src[i], src[i + 1], out, i);
}
function mapPoint(points, cols, rows, rect, x, y, out, o) {
  const u = (x - rect[0]) / rect[2] * cols;
  const v = (y - rect[1]) / rect[3] * rows;
  const c = u < 0 ? 0 : u >= cols ? cols - 1 : Math.floor(u);
  const r = v < 0 ? 0 : v >= rows ? rows - 1 : Math.floor(v);
  const fu = u - c;
  const fv = v - r;
  const i00 = (r * (cols + 1) + c) * 2;
  const i10 = i00 + 2;
  const i01 = i00 + (cols + 1) * 2;
  const i11 = i01 + 2;
  const w00 = (1 - fu) * (1 - fv);
  const w10 = fu * (1 - fv);
  const w01 = (1 - fu) * fv;
  const w11 = fu * fv;
  out[o] = w00 * points[i00] + w10 * points[i10] + w01 * points[i01] + w11 * points[i11];
  out[o + 1] = w00 * points[i00 + 1] + w10 * points[i10 + 1] + w01 * points[i01 + 1] + w11 * points[i11 + 1];
}
function restLattice(rect, cols, rows) {
  const out = new Float64Array((cols + 1) * (rows + 1) * 2);
  let k = 0;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      out[k++] = rect[0] + rect[2] * c / cols;
      out[k++] = rect[1] + rect[3] * r / rows;
    }
  }
  return out;
}

// src/core/rig/parts.ts
var CACHE_LIMIT = 16;
function buildGeometryEntry(part, skin, bones, textures) {
  const geometry = compileGeometry(part, { textures });
  if (!skin) return { geometry, fillWeights: null, strokeWeights: null };
  const { fill, stroke } = geometry;
  if (skin.weights === "auto") {
    const segs = skin.bones.map((b) => bones[b].segment);
    return {
      geometry,
      fillWeights: fill ? computeAutoWeights(fill.positions, segs, skin.falloff) : null,
      strokeWeights: stroke ? computeAutoWeights(stroke.positions, segs, skin.falloff) : null
    };
  }
  const vertices = part.shape.vertices;
  const rows = skin.weights;
  return {
    geometry,
    fillWeights: fill ? fill.positions.length === vertices.length ? flattenRows(rows, skin.bones.length) : nearestRows(fill.positions, vertices, rows, skin.bones.length) : null,
    strokeWeights: stroke ? nearestRows(stroke.positions, vertices, rows, skin.bones.length) : null
  };
}
function pointSkinWeights(skin, shape, bones, x, y) {
  if (skin.weights === "auto") {
    return computeAutoWeights([x, y], skin.bones.map((b) => bones[b].segment), skin.falloff);
  }
  return nearestRows([x, y], shape.vertices, skin.weights, skin.bones.length);
}
function flattenRows(rows, nb) {
  const out = new Float32Array(rows.length * nb);
  rows.forEach((row, v) => out.set(row, v * nb));
  return out;
}
function nearestRows(positions, vertices, rows, nb) {
  const n = positions.length >> 1;
  const out = new Float32Array(n * nb);
  for (let v = 0; v < n; v++) {
    const x = positions[v * 2];
    const y = positions[v * 2 + 1];
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < rows.length; k++) {
      const d = (vertices[k * 2] - x) ** 2 + (vertices[k * 2 + 1] - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    out.set(rows[best], v * nb);
  }
  return out;
}
function dynamicGeometry(cp, slots, values, bones, textures) {
  const { cache } = cp;
  for (let i = 0; i < cache.length; i++) {
    const hit = cache[i];
    if (!sameValues(hit.values, values)) continue;
    if (i > 0) {
      cache.splice(i, 1);
      cache.unshift(hit);
    }
    return hit.geometry;
  }
  const geometry = buildGeometryEntry(effectivePart(cp, slots, values), cp.skin, bones, textures);
  cache.unshift({ values: values.map(cloneValue), geometry });
  if (cache.length > CACHE_LIMIT) cache.pop();
  return geometry;
}
function sameValues(a, b) {
  for (let k = 0; k < a.length; k++) {
    const x = a[k];
    const y = b[k];
    if (typeof x === "number") {
      if (x !== y) return false;
      continue;
    }
    const xs = Array.isArray(x) ? x : x.nums;
    const ys = Array.isArray(y) ? y : y.nums;
    if (xs.length !== ys.length) return false;
    for (let i = 0; i < xs.length; i++) if (xs[i] !== ys[i]) return false;
  }
  return true;
}
function effectivePart(cp, slots, values) {
  const src = cp.source;
  const shape = { ...src.shape };
  let fill = src.fill;
  const stroke = src.stroke ? { ...src.stroke } : void 0;
  cp.geometrySlots.forEach((s, k) => {
    const field = slots[s].target.field;
    const v = values[k];
    if (field === "fill") fill = colorString(v);
    else if (field === "stroke.color") stroke.color = colorString(v);
    else if (field === "stroke.width") stroke.width = v;
    else shape[field.slice("shape.".length)] = slots[s].valueType === "path" ? pathData(v) : v;
  });
  return { ...src, shape, fill, stroke };
}
function colorString(c) {
  return `rgba(${c[0] * 255},${c[1] * 255},${c[2] * 255},${c[3]})`;
}
function deformBatch(cp, src, weights, ctx) {
  const out = new Float32Array(src.length);
  if (cp.skin) {
    skinPoints(cp.skin.bones.map((b) => ctx.boneDeform[b]), weights, src, out);
    return out;
  }
  const parent = cp.parent;
  if (parent.kind === "bone") {
    applyToPoints(ctx.boneDeform[parent.index], src, out);
  } else if (parent.kind === "warp") {
    const w = ctx.warps[parent.index];
    mapPointsThroughWarp(ctx.warpPoints[parent.index], w.cols, w.rows, w.rect, src, out);
  } else {
    out.set(src);
  }
  return out;
}
function skinPoints(mats, weights, src, out) {
  const nb = mats.length;
  for (let v = 0, n = src.length >> 1; v < n; v++) {
    const x = src[v * 2];
    const y = src[v * 2 + 1];
    let sx = 0;
    let sy = 0;
    let sw = 0;
    for (let k = 0; k < nb; k++) {
      const w = weights[v * nb + k];
      if (w === 0) continue;
      const m = mats[k];
      sx += w * (m[0] * x + m[2] * y + m[4]);
      sy += w * (m[1] * x + m[3] * y + m[5]);
      sw += w;
    }
    if (Math.abs(sw) > 1e-12) {
      out[v * 2] = sx / sw;
      out[v * 2 + 1] = sy / sw;
    } else {
      out[v * 2] = x;
      out[v * 2 + 1] = y;
    }
  }
}

// src/core/rig/compile.ts
var NO_PARENT = { kind: "none" };
var NONNEG_SHAPE_FIELDS = /* @__PURE__ */ new Set(["rx", "ry", "w", "h", "radius"]);
function compileRig(model, textureSizes) {
  return new RigCompiler(model, textureSizes).compile();
}
function describe3(e) {
  if (!(e instanceof Error)) return String(e);
  const hint = e.hint;
  return typeof hint === "string" && hint ? `${e.message} (${hint})` : e.message;
}
function wrap(where, fn) {
  try {
    return fn();
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Rig: ")) throw e;
    throw new Error(`Rig: ${where}: ${describe3(e)}`, { cause: e });
  }
}
function indexById(items, kind) {
  const map = /* @__PURE__ */ new Map();
  items.forEach((item, i) => {
    if (map.has(item.id)) throw new Error(`Rig: duplicate ${kind} id "${item.id}"`);
    map.set(item.id, i);
  });
  return map;
}
function lookup2(map, id, kind, where) {
  const i = map.get(id);
  if (i !== void 0) return i;
  const hint = suggest(id, [...map.keys()]);
  throw new Error(`Rig: ${where}: unknown ${kind} "${id}"${hint ? ` (${hint})` : ""}`);
}
function topoOrder(ids, parentOf2, kind) {
  const state = new Uint8Array(ids.length);
  const order = [];
  for (let i = 0; i < ids.length; i++) {
    const path3 = [];
    for (let j = i; j >= 0 && state[j] !== 2; j = parentOf2(j)) {
      if (state[j] === 1) {
        const cycle = path3.slice(path3.indexOf(j)).map((k) => ids[k]);
        throw new Error(`Rig: ${kind} parent cycle: ${[...cycle, ids[j]].join(" -> ")}`);
      }
      state[j] = 1;
      path3.push(j);
    }
    for (let k = path3.length - 1; k >= 0; k--) {
      state[path3[k]] = 2;
      order.push(path3[k]);
    }
  }
  return order;
}
var RigCompiler = class {
  constructor(model, textureSizes) {
    this.model = model;
    this.textures = {};
    for (const t of model.textures) {
      if (t.width !== void 0 && t.height !== void 0) this.textures[t.id] = { width: t.width, height: t.height };
    }
    Object.assign(this.textures, textureSizes);
    this.paramIndex = indexById(model.parameters, "parameter");
    this.boneIndex = indexById(model.bones, "bone");
    this.warpIndex = indexById(model.warps, "warp");
    this.partIndex = indexById(model.parts, "part");
    this.ikIndex = indexById(model.ik, "ik constraint");
    indexById(model.textures, "texture");
    indexById(model.physics, "physics group");
    indexById(model.animations, "animation");
  }
  model;
  textures;
  paramIndex;
  boneIndex;
  warpIndex;
  partIndex;
  ikIndex;
  slots = [];
  slotByKey = /* @__PURE__ */ new Map();
  compile() {
    const { model } = this;
    const params = this.compileParams();
    const { bones, boneOrder, boneSetup } = this.compileBones();
    const { warps, warpOrder } = this.compileWarps(bones);
    const bindings = model.bindings.map((b, i) => this.compileBinding(b, i));
    const animations = new Map(model.animations.map((a) => [a.id, this.compileAnimation(a)]));
    const ik = this.compileIk(bones, boneOrder);
    const physics = this.compilePhysics();
    const parts = this.compileParts(bones);
    return {
      model,
      textures: this.textures,
      params,
      bones,
      boneOrder,
      boneSetup,
      warps,
      warpOrder,
      parts,
      partIndex: this.partIndex,
      slots: this.slots,
      bindings,
      animations,
      ik,
      physics
    };
  }
  param(id, where) {
    return lookup2(this.paramIndex, id, "parameter", where);
  }
  bone(id, where) {
    return lookup2(this.boneIndex, id, "bone", where);
  }
  compileParams() {
    const ps = this.model.parameters;
    return {
      ids: ps.map((p) => p.id),
      index: this.paramIndex,
      min: Float64Array.from(ps, (p) => p.min),
      max: Float64Array.from(ps, (p) => p.max),
      defaults: Float64Array.from(ps, paramDefault)
    };
  }
  compileBones() {
    const src = this.model.bones;
    const parents = src.map((b) => b.parent == null ? -1 : this.bone(b.parent, `bone "${b.id}" parent`));
    const boneOrder = topoOrder(
      src.map((b) => b.id),
      (i) => parents[i],
      "bone"
    );
    const boneSetup = new Float64Array(src.length * BONE_STRIDE);
    const worlds = new Array(src.length);
    for (const i of boneOrder) {
      const b = src[i];
      boneSetup.set([b.x, b.y, b.rotation, b.scaleX, b.scaleY, b.length], i * BONE_STRIDE);
      const local = fromTRS(b.x, b.y, b.rotation, b.scaleX, b.scaleY);
      worlds[i] = parents[i] >= 0 ? multiply(worlds[parents[i]], local) : local;
    }
    const bones = src.map((b, i) => {
      const w = worlds[i];
      const [x1, y1] = apply(w, b.length, 0);
      const segment = { x0: w[4], y0: w[5], x1, y1 };
      return { id: b.id, parent: parents[i], setupWorld: w, invSetupWorld: invert(w), segment };
    });
    return { bones, boneOrder, boneSetup };
  }
  resolveParent(id, bones, where) {
    if (id == null) return NO_PARENT;
    const b = this.boneIndex.get(id);
    const w = this.warpIndex.get(id);
    if (b !== void 0 && w !== void 0) {
      throw new Error(`Rig: ${where}: parent "${id}" is ambiguous (a bone and a warp share this id; rename one of them)`);
    }
    if (b !== void 0) return { kind: "bone", index: deformerBone(bones, b, where) };
    if (w !== void 0) return { kind: "warp", index: w };
    const hint = suggest(id, [...this.boneIndex.keys(), ...this.warpIndex.keys()]);
    throw new Error(`Rig: ${where}: unknown parent "${id}" (not a bone or warp)${hint ? ` (${hint})` : ""}`);
  }
  compileWarps(bones) {
    const src = this.model.warps;
    const warps = src.map(
      (w) => ({
        id: w.id,
        parent: this.resolveParent(w.parent, bones, `warp "${w.id}"`),
        rect: [w.rect[0], w.rect[1], w.rect[2], w.rect[3]],
        cols: w.cols,
        rows: w.rows,
        rest: restLattice(w.rect, w.cols, w.rows)
      })
    );
    const warpOrder = topoOrder(
      warps.map((w) => w.id),
      (i) => {
        const parent = warps[i].parent;
        return parent.kind === "warp" ? parent.index : -1;
      },
      "warp"
    );
    return { warps, warpOrder };
  }
  // --------------------------------------------------------------------------- slots
  /** Slot for a non-parameter address (created on first use). */
  slot(target) {
    const existing = this.slotByKey.get(target.key);
    if (existing !== void 0) return existing;
    const { address } = target;
    const prop = address.prop.join(".");
    let slotTarget;
    let post = "none";
    switch (address.kind) {
      case "bone": {
        const field = BONE_PROPS.indexOf(prop);
        slotTarget = { kind: "bone", index: this.boneIndex.get(address.id), field };
        if (field === BONE_LENGTH) post = "nonneg";
        break;
      }
      case "warp":
        slotTarget = { kind: "warp", index: this.warpIndex.get(address.id) };
        break;
      case "ik":
        slotTarget = { kind: "ik", index: this.ikIndex.get(address.id) };
        post = "unit";
        break;
      case "part": {
        const index2 = this.partIndex.get(address.id);
        if (prop === "opacity" || prop === "z" || prop === "visible" || prop === "tint") {
          slotTarget = { kind: "part", index: index2, prop };
          if (prop === "opacity") post = "unit";
        } else {
          const field = prop;
          slotTarget = { kind: "geometry", index: index2, field };
          const shapeField = field.startsWith("shape.") ? field.slice("shape.".length) : null;
          if (field === "stroke.width" || shapeField && NONNEG_SHAPE_FIELDS.has(shapeField)) post = "nonneg";
          if (shapeField) this.requireImageSize(this.model.parts[index2], shapeField);
        }
        break;
      }
      default:
        throw new Error(`unexpected ${address.kind} target`);
    }
    if (target.valueType === "color") post = "color";
    else if (target.valueType === "boolean") post = "bool";
    else if (target.valueType === "path") post = "path";
    const index = this.slots.length;
    this.slots.push({
      key: target.key,
      valueType: target.valueType,
      setup: target.setup,
      pointCount: target.pointCount,
      post,
      target: slotTarget
    });
    this.slotByKey.set(target.key, index);
    return index;
  }
  /**
   * An omitted image `w`/`h` without a crop takes the texture size as its setup value (resolveTarget
   * reports 0 when the size is unknown, which would silently collapse the image once bound).
   */
  requireImageSize(part, field) {
    const shape = part.shape;
    if (shape.type !== "image" || field !== "w" && field !== "h" || shape[field] !== void 0 || shape.crop) return;
    if (!Object.hasOwn(this.textures, shape.texture)) {
      throw new Error(`size of texture "${shape.texture}" is unknown (needed as the setup value of image ${field})`);
    }
  }
  normalize(raw, slot, where) {
    return wrap(where, () => normalizeValue(raw, slot));
  }
  // --------------------------------------------------------------------------- bindings
  compileBinding(b, i) {
    const where = `bindings[${i}]${b.id ? ` "${b.id}"` : ""} (target "${b.target}")`;
    const target = wrap(where, () => resolveTarget(this.model, b.target, { textures: this.textures }));
    if (target.address.kind === "param") {
      throw new Error(`Rig: ${where}: parameters cannot be binding targets (animate them with param: tracks)`);
    }
    const slot = wrap(where, () => this.slot(target));
    const params = b.params.map((p) => this.param(p, where));
    const dims = params.length;
    b.keys.forEach((k, ki) => {
      if (k.at.length !== dims) {
        throw new Error(`Rig: ${where}: keys[${ki}].at has ${k.at.length} values, expected ${dims} (one per parameter)`);
      }
    });
    const axes = params.map((_, d) => Float64Array.from(new Set(b.keys.map((k) => k.at[d]))).sort());
    const strides = [];
    let total = 1;
    for (const axis of axes) {
      strides.push(total);
      total *= axis.length;
    }
    const keyforms = new Array(total);
    b.keys.forEach((k, ki) => {
      let idx = 0;
      for (let d = 0; d < dims; d++) idx += axes[d].indexOf(k.at[d]) * strides[d];
      if (keyforms[idx] !== void 0) throw new Error(`Rig: ${where}: duplicate key at [${k.at.join(", ")}]`);
      keyforms[idx] = this.normalize(k.value, this.slots[slot], `${where} keys[${ki}]`);
    });
    const missing = keyforms.findIndex((v) => v === void 0);
    if (missing >= 0) {
      const at = axes.map((axis, d) => axis[Math.floor(missing / strides[d]) % axis.length]);
      throw new Error(
        `Rig: ${where}: keys do not form a full grid (missing key at [${at.join(", ")}]; expected ${total} keys, got ${b.keys.length})`
      );
    }
    return { slot, params, axes, strides, keyforms, step: b.interpolation === "step" };
  }
  // --------------------------------------------------------------------------- animations
  compileAnimation(a) {
    const tracks = a.tracks.map((track, ti) => {
      const where = `animation "${a.id}" tracks[${ti}] (target "${track.target}")`;
      const target = wrap(where, () => resolveTarget(this.model, track.target, { textures: this.textures }));
      const isParam = target.address.kind === "param";
      const param = isParam ? this.paramIndex.get(target.address.id) : -1;
      const slot = isParam ? -1 : wrap(where, () => this.slot(target));
      const norm = isParam ? target : this.slots[slot];
      const keys = track.keys.map((k, ki) => ({ t: k.t, ease: k.ease, v: this.normalize(k.v, norm, `${where} keys[${ki}]`) })).sort((x, y) => x.t - y.t);
      const times = Float64Array.from(keys, (k) => k.t);
      const values = keys.map((k) => k.v);
      const anySmooth = keys.some((k) => k.ease === "smooth");
      const offset = track.offset ?? 0;
      if (!Number.isFinite(offset)) throw new Error(`Rig: ${where}: offset must be a finite number, got ${offset}`);
      return {
        param,
        slot,
        times,
        values,
        eases: keys.map((k) => k.ease === "step" ? null : easeFn(k.ease)),
        smooth: anySmooth ? Uint8Array.from(keys, (k) => k.ease === "smooth" ? 1 : 0) : null,
        tangents: anySmooth ? keyTangents(times, values, a.loop, a.duration) : null,
        offset
      };
    });
    const events = (a.events ?? []).map((e) => e.data === void 0 ? { t: e.t, name: e.name } : { t: e.t, name: e.name, data: e.data }).sort((x, y) => x.t - y.t);
    return { id: a.id, duration: a.duration, loop: a.loop, tracks, events };
  }
  // --------------------------------------------------------------------------- ik & physics
  compileIk(bones, boneOrder) {
    return this.model.ik.map((k) => {
      const where = `ik "${k.id}"`;
      const chain = k.bones.map((id) => this.bone(id, where));
      if (chain.length === 2 && bones[chain[1]].parent !== chain[0]) {
        throw new Error(`Rig: ${where}: bone "${k.bones[1]}" must be a direct child of "${k.bones[0]}"`);
      }
      const affected = new Uint8Array(bones.length);
      const update = [];
      for (const b of boneOrder) {
        if (b === chain[0] || bones[b].parent >= 0 && affected[bones[b].parent]) {
          affected[b] = 1;
          update.push(b);
        }
      }
      return {
        id: k.id,
        bones: chain,
        target: this.bone(k.target, `${where} target`),
        bendPositive: k.bendPositive,
        mix: k.mix,
        stretch: k.stretch ?? false,
        softness: Math.max(0, k.softness ?? 0),
        update
      };
    });
  }
  compilePhysics() {
    return this.model.physics.map((g) => {
      const where = `physics "${g.id}"`;
      const n = g.segments.length;
      return {
        id: g.id,
        inputs: g.inputs.map((inp) => ({ param: this.param(inp.param, `${where} input`), type: inp.type, weight: inp.weight })),
        outputs: g.outputs.map((out) => {
          if (out.segment >= n) {
            throw new Error(`Rig: ${where}: output segment ${out.segment} out of range (chain has ${n} segments)`);
          }
          return {
            param: this.param(out.param, `${where} output`),
            type: out.type,
            segment: out.segment < 0 ? n - 1 : out.segment,
            scale: out.scale
          };
        }),
        lengths: g.segments.map((s) => s.length),
        masses: g.segments.map((s) => s.mass),
        gravity: g.gravity,
        damping: g.damping,
        stiffness: g.stiffness
      };
    });
  }
  // --------------------------------------------------------------------------- parts
  compileParts(bones) {
    const geometrySlots = this.model.parts.map(() => []);
    this.slots.forEach((s, i) => {
      if (s.target.kind === "geometry") geometrySlots[s.target.index].push(i);
    });
    return this.model.parts.map((p, i) => {
      const where = `part "${p.id}"`;
      if (p.skin && p.parent !== void 0) {
        throw new Error(`Rig: ${where}: "skin" and "parent" are mutually exclusive`);
      }
      const skin = p.skin ? {
        bones: p.skin.bones.map((id) => deformerBone(bones, this.bone(id, `${where} skin`), `${where} skin`)),
        weights: p.skin.weights,
        falloff: p.skin.falloff
      } : null;
      if (skin && skin.weights !== "auto") checkExplicitWeights(p.shape, skin.weights, skin.bones.length, where);
      const masks = (p.mask ?? []).map((id) => {
        const m = lookup2(this.partIndex, id, "part", `${where} mask`);
        if (m === i) throw new Error(`Rig: ${where}: a part cannot mask itself`);
        return m;
      });
      const tint = parseColor(p.tint);
      if (!tint) throw new Error(`Rig: ${where}: invalid tint "${p.tint}"`);
      const cp = {
        id: p.id,
        source: p,
        parent: this.resolveParent(p.parent, bones, where),
        skin,
        masks,
        maskInvert: p.maskInvert,
        blend: p.blend,
        visible: p.visible,
        opacity: p.opacity,
        z: p.z,
        tint,
        geometrySlots: geometrySlots[i],
        geometry: null,
        cache: []
      };
      if (cp.geometrySlots.length === 0) {
        cp.geometry = wrap(where, () => buildGeometryEntry(p, skin, bones, this.textures));
      } else {
        const setup = cp.geometrySlots.map((s) => this.slots[s].setup);
        wrap(where, () => dynamicGeometry(cp, this.slots, setup, bones, this.textures));
      }
      return cp;
    });
  }
};
function deformerBone(bones, index, where) {
  const b = bones[index];
  const m = b.setupWorld;
  if (Math.abs(m[0] * m[3] - m[1] * m[2]) < 1e-12) {
    throw new Error(
      `Rig: ${where}: bone "${b.id}" has a degenerate setup transform (zero scale), so setup-space geometry cannot be attached to it (give it a non-zero setup scale and bind/animate the scale instead)`
    );
  }
  return index;
}
function checkExplicitWeights(shape, rows, boneCount, where) {
  if (shape.type !== "mesh") {
    throw new Error(`Rig: ${where}: explicit skin weights require a mesh shape (use "auto" for ${shape.type})`);
  }
  const n = shape.vertices.length / 2;
  if (rows.length !== n) throw new Error(`Rig: ${where}: skin has ${rows.length} weight rows, mesh has ${n} vertices`);
  rows.forEach((row, v) => {
    if (row.length !== boneCount) {
      throw new Error(`Rig: ${where}: skin weight row ${v} has ${row.length} values, expected ${boneCount} (one per skin bone)`);
    }
  });
}

// src/core/rig/ik.ts
var EPS = 1e-9;
var REACHED_TOLERANCE = 0.01;
var IDENTITY = [1, 0, 0, 1, 0, 0];
function localMatrix(local, b) {
  const o = b * BONE_STRIDE;
  return fromTRS(local[o + BONE_X], local[o + BONE_Y], local[o + BONE_ROTATION], local[o + BONE_SCALE_X], local[o + BONE_SCALE_Y]);
}
function localWith(local, b, rotation, scaleX) {
  const o = b * BONE_STRIDE;
  return fromTRS(local[o + BONE_X], local[o + BONE_Y], rotation, scaleX, local[o + BONE_SCALE_Y]);
}
function updateWorlds(bones, order, local, world) {
  for (const b of order) {
    const m = localMatrix(local, b);
    const p = bones[b].parent;
    world[b] = p >= 0 ? multiply(world[p], m) : m;
  }
}
function softDistance(dist, maxReach, softness) {
  const s = Math.min(softness, maxReach);
  if (!(s > 0)) return dist;
  const x = dist - (maxReach - s);
  if (x <= 0) return dist;
  return x >= 2 * s ? maxReach : dist - x * x / (4 * s);
}
function solveIk(ik, mix, bones, local, world) {
  const target = world[ik.target];
  const tx = target[4];
  const ty = target[5];
  const solve = ik.bones.length === 1 ? solveOne(ik, tx, ty, bones, local, world) : solveTwo(ik, tx, ty, bones, local, world);
  const m = mix > 0 ? Math.min(1, mix) : 0;
  let changed = false;
  if (m > 0) {
    for (const [b, rotation, scaleX] of solve.full) {
      const o = b * BONE_STRIDE;
      const dr = wrapDeg(rotation - local[o + BONE_ROTATION]);
      const sx = local[o + BONE_SCALE_X];
      if (dr !== 0) local[o + BONE_ROTATION] += m * dr;
      if (scaleX !== sx) local[o + BONE_SCALE_X] = sx + m * (scaleX - sx);
      changed ||= dr !== 0 || scaleX !== sx;
    }
  }
  if (changed) updateWorlds(bones, ik.update, local, world);
  const last = ik.bones[ik.bones.length - 1];
  const [tipX, tipY] = apply(world[last], local[last * BONE_STRIDE + BONE_LENGTH], 0);
  const pose = {
    reached: Math.hypot(solve.tip[0] - tx, solve.tip[1] - ty) <= REACHED_TOLERANCE,
    error: Math.hypot(tipX - tx, tipY - ty),
    distance: solve.distance,
    maxReach: solve.maxReach,
    extension: solve.maxReach > EPS ? solve.distance / solve.maxReach : 0
  };
  if (ik.bones.length === 2) {
    const bend = interiorAngle(world[ik.bones[0]], world[ik.bones[1]], tipX, tipY);
    if (bend !== null) pose.bend = bend;
  }
  if (ik.stretch) pose.stretch = 1 + m * (solve.stretch - 1);
  return pose;
}
function interiorAngle(aw, bw, tipX, tipY) {
  const ux = aw[4] - bw[4];
  const uy = aw[5] - bw[5];
  const vx = tipX - bw[4];
  const vy = tipY - bw[5];
  if (Math.hypot(ux, uy) < EPS || Math.hypot(vx, vy) < EPS) return null;
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) / DEG;
}
function parentWorld(bones, world, b) {
  const p = bones[b].parent;
  return p >= 0 ? world[p] : IDENTITY;
}
function aimRotation(pw, local, b, dx, dy) {
  if (Math.hypot(dx, dy) < EPS) return null;
  const det = pw[0] * pw[3] - pw[1] * pw[2];
  if (Math.abs(det) < 1e-12) return null;
  const lx = (pw[3] * dx - pw[2] * dy) / det;
  const ly = (-pw[1] * dx + pw[0] * dy) / det;
  const rot = Math.atan2(ly, lx) / DEG;
  return local[b * BONE_STRIDE + BONE_SCALE_X] < 0 ? rot + 180 : rot;
}
function worldLength(local, b, w) {
  return local[b * BONE_STRIDE + BONE_LENGTH] * Math.hypot(w[0], w[1]);
}
function solveOne(ik, tx, ty, bones, local, world) {
  const b = ik.bones[0];
  const o = b * BONE_STRIDE;
  const w = world[b];
  const pw = parentWorld(bones, world, b);
  const length = local[o + BONE_LENGTH];
  const distance2 = Math.hypot(tx - w[4], ty - w[5]);
  const rotation = aimRotation(pw, local, b, tx - w[4], ty - w[5]) ?? local[o + BONE_ROTATION];
  const sx = local[o + BONE_SCALE_X];
  const maxReach = worldLength(local, b, multiply(pw, localWith(local, b, rotation, sx)));
  const stretch = ik.stretch && maxReach > EPS && distance2 > maxReach ? distance2 / maxReach : 1;
  const fullWorld = multiply(pw, localWith(local, b, rotation, sx * stretch));
  return { full: [[b, rotation, sx * stretch]], tip: apply(fullWorld, length, 0), distance: distance2, maxReach, stretch };
}
function solveTwo(ik, tx, ty, bones, local, world) {
  const [a, b] = ik.bones;
  const aw = world[a];
  const bw = world[b];
  const jax = aw[4];
  const jay = aw[5];
  const oa = a * BONE_STRIDE;
  const ob = b * BONE_STRIDE;
  const rotA = local[oa + BONE_ROTATION];
  const rotB = local[ob + BONE_ROTATION];
  const sxA = local[oa + BONE_SCALE_X];
  const sxB = local[ob + BONE_SCALE_X];
  const distance2 = Math.hypot(tx - jax, ty - jay);
  const l1 = Math.hypot(bw[4] - jax, bw[5] - jay);
  const l2 = worldLength(local, b, bw);
  const maxReach = l1 + l2;
  const soft = softDistance(distance2, maxReach, ik.softness);
  let stretch = 1;
  if (ik.stretch && maxReach > EPS && soft > EPS && distance2 > soft + EPS) stretch = distance2 / soft;
  else if (ik.stretch && maxReach > EPS && distance2 > maxReach) stretch = distance2 / maxReach;
  const pw = parentWorld(bones, world, a);
  let stretchA = stretch;
  if (stretch !== 1) {
    const X = Math.abs(local[ob + BONE_X]) * Math.hypot(aw[0], aw[1]);
    const Y = Math.abs(local[ob + BONE_Y]) * Math.hypot(aw[2], aw[3]);
    if (X > EPS) stretchA = Math.sqrt(Math.max(0, stretch * stretch * (X * X + Y * Y) - Y * Y)) / X;
  }
  const fullSxA = sxA * stretchA;
  if (distance2 < EPS) {
    const tip2 = apply(bw, local[ob + BONE_LENGTH], 0);
    return { full: [[a, rotA, sxA], [b, rotB, sxB]], tip: tip2, distance: distance2, maxReach, stretch: 1 };
  }
  const ux = (tx - jax) / distance2;
  const uy = (ty - jay) / distance2;
  const awS = multiply(pw, localWith(local, a, rotA, fullSxA));
  const bwS = multiply(awS, localMatrix(local, b));
  const l1s = Math.hypot(bwS[4] - jax, bwS[5] - jay);
  const l2s = l2 * stretch;
  const d = Math.min(l1s + l2s, Math.max(Math.abs(l1s - l2s), soft * stretch));
  const tipX = jax + ux * d;
  const tipY = jay + uy * d;
  let fullA = rotA;
  if (l1s >= EPS) {
    const cosA = Math.max(-1, Math.min(1, (l1s * l1s + d * d - l2s * l2s) / (2 * l1s * d)));
    const mirrored = awS[0] * awS[3] - awS[1] * awS[2] < 0;
    const side = (ik.bendPositive ? 1 : -1) * (mirrored ? -1 : 1);
    const theta = -side * Math.acos(cosA);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const ex = ux * c - uy * s;
    const ey = ux * s + uy * c;
    const current = aimRotation(pw, local, a, bwS[4] - jax, bwS[5] - jay);
    const desired = aimRotation(pw, local, a, ex, ey);
    if (current !== null && desired !== null) fullA += desired - current;
  }
  const awFull = multiply(pw, localWith(local, a, fullA, fullSxA));
  const bwFull = multiply(awFull, localMatrix(local, b));
  const fullB = aimRotation(awFull, local, b, tipX - bwFull[4], tipY - bwFull[5]) ?? rotB;
  let fullSxB = sxB;
  if (stretch !== 1) {
    const len2 = worldLength(local, b, multiply(awFull, localWith(local, b, fullB, sxB)));
    if (len2 > EPS) fullSxB = sxB * (l2s / len2);
  }
  const bwSolved = multiply(awFull, localWith(local, b, fullB, fullSxB));
  const tip = apply(bwSolved, local[ob + BONE_LENGTH], 0);
  return { full: [[a, fullA, fullSxA], [b, fullB, fullSxB]], tip, distance: distance2, maxReach, stretch };
}

// src/core/rig/sampling.ts
function finite(v, what) {
  if (v !== void 0 && !Number.isFinite(v)) throw new Error(`Rig: ${what} must be a finite number, got ${v}`);
}
function resolveInputs(c, opts) {
  const time3 = opts.time ?? 0;
  finite(time3, "time");
  const layers = (opts.animations ?? []).map((entry) => {
    const layer = typeof entry === "string" ? { id: entry } : entry;
    const anim = c.animations.get(layer.id);
    if (!anim) {
      const hint = suggest(layer.id, [...c.animations.keys()]);
      throw new Error(`Rig: unknown animation "${layer.id}"${hint ? ` (${hint})` : ""}`);
    }
    const what = `animation layer "${layer.id}"`;
    finite(layer.time, `time of ${what}`);
    finite(layer.weight, `weight of ${what}`);
    finite(layer.start, `start of ${what}`);
    const mode = layer.mode ?? "override";
    if (mode !== "override" && mode !== "add") {
      throw new Error(`Rig: mode of ${what} must be "override" or "add", got ${JSON.stringify(mode)}`);
    }
    if (layer.hold !== void 0 && typeof layer.hold !== "boolean") {
      throw new Error(`Rig: hold of ${what} must be true or false, got ${JSON.stringify(layer.hold)}`);
    }
    return { anim, weight: layer.weight ?? 1, time: layer.time, mode, start: layer.start ?? 0, hold: layer.hold ?? true };
  });
  const overrides = Object.entries(opts.params ?? {}).map(([id, value]) => {
    const p = c.params.index.get(id);
    if (p === void 0) {
      const hint = suggest(id, c.params.ids);
      throw new Error(`Rig: unknown parameter "${id}"${hint ? ` (${hint})` : ""}`);
    }
    finite(value, `parameter "${id}"`);
    const { min, max } = c.params;
    return [p, value < min[p] ? min[p] : value > max[p] ? max[p] : value];
  });
  return { time: time3, layers, overrides, physics: opts.physics !== false && c.physics.length > 0 };
}
function layerTime(layer, inputs, t) {
  return layer.time === void 0 ? t - layer.start : layer.time + (t - inputs.time);
}
var WINDOW_EPS = 1e-9;
function layerActive(layer, raw) {
  if (layer.hold) return true;
  if (raw < -WINDOW_EPS) return false;
  return layer.anim.loop || raw <= layer.anim.duration + WINDOW_EPS;
}
function localTime(anim, raw) {
  const d = anim.duration;
  if (anim.loop) return wrap2(raw, d);
  return raw < 0 ? 0 : raw > d ? d : raw;
}
function wrap2(t, d) {
  return (t % d + d) % d;
}
function trackTime(anim, track, local) {
  if (track.offset === 0) return local;
  const t = local - track.offset;
  return anim.loop ? wrap2(t, anim.duration) : t;
}
function sampleTrack(track, t) {
  const { times, values } = track;
  const last = times.length - 1;
  if (t <= times[0]) return values[0];
  if (t >= times[last]) return values[last];
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = lo + hi >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const dt = times[hi] - times[lo];
  const s = (t - times[lo]) / dt;
  if (track.smooth?.[lo]) {
    const m = track.tangents;
    return hermiteValue(values[lo], values[hi], m[lo], m[hi], dt, s);
  }
  const ease = track.eases[lo];
  if (!ease) return values[lo];
  return lerpValue(values[lo], values[hi], ease(s));
}
function applyOverrides(inputs, out) {
  for (const [p, v] of inputs.overrides) out[p] = v;
}
function evaluateParams(c, inputs, t, out, contributions) {
  const defaults = c.params.defaults;
  out.set(defaults);
  for (const layer of inputs.layers) {
    const raw = layerTime(layer, inputs, t);
    if (!layerActive(layer, raw)) continue;
    const { anim } = layer;
    const local = localTime(anim, raw);
    const w = layer.weight;
    const add = layer.mode === "add";
    for (const track of anim.tracks) {
      if (track.param >= 0) {
        const p = track.param;
        const v = sampleTrack(track, trackTime(anim, track, local));
        out[p] += w * (v - (add ? defaults[p] : out[p]));
      } else if (contributions) {
        contributions.push({ slot: track.slot, value: sampleTrack(track, trackTime(anim, track, local)), weight: w });
      }
    }
  }
  const { min, max } = c.params;
  for (let i = 0; i < out.length; i++) {
    const v = out[i];
    out[i] = v < min[i] ? min[i] : v > max[i] ? max[i] : v;
  }
  applyOverrides(inputs, out);
}
function evaluateBinding(b, params) {
  const dims = b.axes.length;
  let base = 0;
  const frac = [0, 0, 0];
  for (let d = 0; d < dims; d++) {
    const axis = b.axes[d];
    const p = params[b.params[d]];
    const last = axis.length - 1;
    let i = 0;
    if (p >= axis[last]) {
      i = last;
    } else if (p > axis[0]) {
      while (axis[i + 1] <= p) i++;
      if (!b.step) frac[d] = (p - axis[i]) / (axis[i + 1] - axis[i]);
    }
    base += i * b.strides[d];
  }
  const values = [];
  const weights = [];
  for (let corner = 0; corner < 1 << dims; corner++) {
    let w = 1;
    let idx = base;
    for (let d = 0; d < dims && w !== 0; d++) {
      if (corner & 1 << d) {
        w *= frac[d];
        idx += b.strides[d];
      } else {
        w *= 1 - frac[d];
      }
    }
    if (w === 0) continue;
    values.push(b.keyforms[idx]);
    weights.push(w);
  }
  return values.length === 1 ? values[0] : blendValues(values, weights);
}

// src/core/rig/physics.ts
var PHYSICS_HZ = 60;
var DT = 1 / PHYSICS_HZ;
var PHYSICS_WINDOW_STEPS = 60 * PHYSICS_HZ;
function stepIndex(t) {
  return Math.min(Number.MAX_VALUE, Math.max(0, Math.floor(t * PHYSICS_HZ + 1e-9)));
}
function physicsAt(c, state, inputs) {
  const target = stepIndex(inputs.time);
  if (!state || target < state.step || target - state.step > PHYSICS_WINDOW_STEPS) {
    state = createPhysicsState(c, inputs, Math.max(0, target - PHYSICS_WINDOW_STEPS));
  }
  advancePhysics(c, state, inputs, target);
  return state;
}
function createPhysicsState(c, inputs, step) {
  const params = new Float64Array(c.params.ids.length);
  evaluateParams(c, inputs, step / PHYSICS_HZ, params, null);
  const chains = c.physics.map((g) => {
    const n = g.lengths.length;
    const chain = { pos: new Float64Array((n + 1) * 2), prev: new Float64Array((n + 1) * 2), angle: 0 };
    const [px4, py, angle] = pivot(g, params);
    chain.angle = angle;
    const rx = -Math.sin(angle * DEG);
    const ry = Math.cos(angle * DEG);
    let along = 0;
    for (let i = 0; i <= n; i++) {
      if (i > 0) along += g.lengths[i - 1];
      chain.pos[i * 2] = px4 + rx * along;
      chain.pos[i * 2 + 1] = py + ry * along;
    }
    chain.prev.set(chain.pos);
    writeGroupOutputs(c, g, chain, params);
    applyOverrides(inputs, params);
    return chain;
  });
  return { step, chains };
}
function advancePhysics(c, state, inputs, target) {
  if (!(target > state.step)) return;
  const count = Math.min(target - state.step, PHYSICS_WINDOW_STEPS);
  const params = new Float64Array(c.params.ids.length);
  for (let i = 1; i <= count; i++) {
    evaluateParams(c, inputs, (state.step + i) / PHYSICS_HZ, params, null);
    c.physics.forEach((g, gi) => {
      stepChain(g, state.chains[gi], params);
      writeGroupOutputs(c, g, state.chains[gi], params);
      applyOverrides(inputs, params);
    });
  }
  state.step = target;
}
function writePhysicsOutputs(c, state, inputs, params) {
  const raws = c.physics.map((g, gi) => writeGroupOutputs(c, g, state.chains[gi], params));
  applyOverrides(inputs, params);
  const explicit = new Map(inputs.overrides);
  const out = {};
  c.physics.forEach((g, gi) => {
    out[g.id] = {
      outputs: g.outputs.map((o, k) => {
        const raw = raws[gi][k];
        const lo = c.params.min[o.param];
        const hi = c.params.max[o.param];
        const given = explicit.get(o.param);
        return {
          param: c.params.ids[o.param],
          raw,
          value: given ?? (raw < lo ? lo : raw > hi ? hi : raw),
          clamped: raw < lo || raw > hi,
          overridden: given !== void 0
        };
      })
    };
  });
  return out;
}
function pivot(g, params) {
  let x = 0;
  let y = 0;
  let angle = 0;
  for (const inp of g.inputs) {
    const v = params[inp.param] * inp.weight;
    if (inp.type === "x") x += v;
    else if (inp.type === "y") y += v;
    else angle += v;
  }
  return [x, y, angle];
}
function stepChain(g, s, params) {
  const [px4, py, angle] = pivot(g, params);
  s.angle = angle;
  const rx = -Math.sin(angle * DEG);
  const ry = Math.cos(angle * DEG);
  const { pos, prev } = s;
  const n = g.lengths.length;
  pos[0] = prev[0] = px4;
  pos[1] = prev[1] = py;
  const keep = 1 - g.damping;
  const dt2 = DT * DT;
  let along = 0;
  for (let i = 1; i <= n; i++) {
    along += g.lengths[i - 1];
    const x = pos[i * 2];
    const y = pos[i * 2 + 1];
    let ax = 0;
    let ay = g.gravity;
    if (g.stiffness !== 0) {
      const k = g.stiffness / g.masses[i - 1];
      ax += k * (px4 + rx * along - x);
      ay += k * (py + ry * along - y);
    }
    pos[i * 2] = x + (x - prev[i * 2]) * keep + ax * dt2;
    pos[i * 2 + 1] = y + (y - prev[i * 2 + 1]) * keep + ay * dt2;
    prev[i * 2] = x;
    prev[i * 2 + 1] = y;
  }
  for (let i = 1; i <= n; i++) {
    let dx = pos[i * 2] - pos[i * 2 - 2];
    let dy = pos[i * 2 + 1] - pos[i * 2 - 1];
    let len2 = Math.hypot(dx, dy);
    if (len2 < 1e-12) {
      dx = rx;
      dy = ry;
      len2 = 1;
    }
    const f = g.lengths[i - 1] / len2;
    pos[i * 2] = pos[i * 2 - 2] + dx * f;
    pos[i * 2 + 1] = pos[i * 2 - 1] + dy * f;
  }
}
function writeGroupOutputs(c, g, s, params) {
  const { pos } = s;
  const raws = [];
  const rx = -Math.sin(s.angle * DEG);
  const ry = Math.cos(s.angle * DEG);
  for (const out of g.outputs) {
    const a = out.segment * 2;
    const b = a + 2;
    let value;
    if (out.type === "angle") {
      const sx = pos[b] - pos[a];
      const sy = pos[b + 1] - pos[a + 1];
      value = Math.atan2(rx * sy - ry * sx, rx * sx + ry * sy) / DEG;
    } else {
      let along = 0;
      for (let i = 0; i <= out.segment; i++) along += g.lengths[i];
      value = out.type === "x" ? pos[b] - (pos[0] + rx * along) : pos[b + 1] - (pos[1] + ry * along);
    }
    const v = value * out.scale || 0;
    const lo = c.params.min[out.param];
    const hi = c.params.max[out.param];
    params[out.param] = v < lo ? lo : v > hi ? hi : v;
    raws.push(v);
  }
  return raws;
}

// src/core/rig/evaluate.ts
var poseGeometry = /* @__PURE__ */ new WeakMap();
function geometryOfPose(pose, c) {
  const link = poseGeometry.get(pose);
  return link && link.rig === c ? link.geometry : void 0;
}
function combineSlots(c, params, contributions) {
  const accs = new Array(c.slots.length);
  const acc = (s) => accs[s] ??= new ValueAccumulator(c.slots[s].setup);
  for (const b of c.bindings) acc(b.slot).add(evaluateBinding(b, params));
  for (const k of contributions) acc(k.slot).add(k.value, k.weight);
  return accs.map((a, s) => a ? postProcess(c.slots[s], a.result()) : void 0);
}
function postProcess(slot, v) {
  switch (slot.post) {
    case "color": {
      const c = v;
      return [clamp01(c[0]), clamp01(c[1]), clamp01(c[2]), clamp01(c[3])];
    }
    case "unit":
      return clamp01(v);
    case "bool":
      return v >= 0.5 ? 1 : 0;
    case "nonneg":
      return Math.max(0, v);
    case "path":
      return snapArcFlags(v);
    default:
      return v;
  }
}
function evaluateFrame(c, inputs, physics, events) {
  const params = new Float64Array(c.params.ids.length);
  const contributions = [];
  evaluateParams(c, inputs, inputs.time, params, contributions);
  const physicsPose = physics ? writePhysicsOutputs(c, physics, inputs, params) : {};
  const slotValues = combineSlots(c, params, contributions);
  const local = c.boneSetup.slice();
  const warpOffsets = new Array(c.warps.length);
  const ikMix = Float64Array.from(c.ik, (k) => k.mix);
  const partState = {
    opacity: Float64Array.from(c.parts, (p) => p.opacity),
    z: Float64Array.from(c.parts, (p) => p.z),
    visible: Float64Array.from(c.parts, (p) => p.visible ? 1 : 0),
    tint: c.parts.map((p) => [...p.tint])
    // copies: poses must not alias compiled state
  };
  const properties = {};
  slotValues.forEach((v, s) => {
    if (v === void 0) return;
    const slot = c.slots[s];
    properties[slot.key] = valueToJSON(v, slot.valueType);
    const t = slot.target;
    switch (t.kind) {
      case "bone":
        local[t.index * BONE_STRIDE + t.field] = v;
        break;
      case "warp":
        warpOffsets[t.index] = v;
        break;
      case "ik":
        ikMix[t.index] = v;
        break;
      case "part":
        if (t.prop === "tint") partState.tint[t.index] = v;
        else partState[t.prop][t.index] = v;
        break;
      case "geometry":
        break;
    }
  });
  const world = new Array(c.bones.length);
  updateWorlds(c.bones, c.boneOrder, local, world);
  const ikPose = {};
  c.ik.forEach((k, i) => {
    ikPose[k.id] = solveIk(k, ikMix[i], c.bones, local, world);
  });
  const boneDeform = c.bones.map((b, i) => multiply(world[i], b.invSetupWorld));
  const warpPoints = evaluateWarps(c, warpOffsets, boneDeform);
  const deform = { boneDeform, warps: c.warps, warpPoints };
  const geometry = c.parts.map((cp) => partGeometry(c, cp, slotValues));
  const parts = {};
  const visibleParts = [];
  c.parts.forEach((cp, i) => {
    const pose2 = partPose(cp, geometry[i], deform, partState, i);
    parts[cp.id] = pose2;
    if (pose2.visible) visibleParts.push(i);
  });
  visibleParts.sort((x, y) => partState.z[x] - partState.z[y] || x - y);
  const pose = {
    time: inputs.time,
    params: Object.fromEntries(c.params.ids.map((id, i) => [id, params[i]])),
    bones: bonePoses(c, local, world),
    warps: Object.fromEntries(
      c.warps.map((w, i) => [w.id, { points: Float32Array.from(warpPoints[i]), cols: w.cols, rows: w.rows }])
    ),
    parts,
    drawOrder: visibleParts.map((i) => c.parts[i].id),
    properties,
    events,
    ik: ikPose,
    physics: physicsPose
  };
  poseGeometry.set(pose, { rig: c, geometry });
  return pose;
}
function bonePoses(c, local, world) {
  const out = {};
  c.bones.forEach((b, i) => {
    const w = world[i];
    const o = i * BONE_STRIDE;
    const length = local[o + BONE_LENGTH];
    const [scaleX, scaleY] = scaleOf(w);
    out[b.id] = {
      world: w,
      x: w[4],
      y: w[5],
      rotation: rotationOf(w),
      scaleX,
      scaleY,
      tip: [w[0] * length + w[4], w[1] * length + w[5]],
      local: {
        x: local[o + BONE_X],
        y: local[o + BONE_Y],
        rotation: local[o + BONE_ROTATION],
        scaleX: local[o + BONE_SCALE_X],
        scaleY: local[o + BONE_SCALE_Y],
        length
      }
    };
  });
  return out;
}
function evaluateWarps(c, offsets, boneDeform) {
  const out = new Array(c.warps.length);
  for (const i of c.warpOrder) {
    const w = c.warps[i];
    const pts = w.rest.slice();
    const off = offsets[i];
    if (off) for (let k = 0; k < pts.length; k++) pts[k] += off[k];
    const parent = w.parent;
    if (parent.kind === "bone") {
      applyToPoints(boneDeform[parent.index], pts, pts);
    } else if (parent.kind === "warp") {
      const pw = c.warps[parent.index];
      mapPointsThroughWarp(out[parent.index], pw.cols, pw.rows, pw.rect, pts, pts);
    }
    out[i] = pts;
  }
  return out;
}
function partGeometry(c, cp, slotValues) {
  if (cp.geometry) return cp.geometry;
  const values = cp.geometrySlots.map((s) => slotValues[s] ?? c.slots[s].setup);
  try {
    return dynamicGeometry(cp, c.slots, values, c.bones, c.textures);
  } catch (e) {
    throw new Error(`Rig: part "${cp.id}": cannot build geometry for the current pose: ${e.message}`, { cause: e });
  }
}
function partPose(cp, entry, ctx, st, i) {
  const { fill, stroke } = entry.geometry;
  const fillPos = fill ? deformBatch(cp, fill.positions, entry.fillWeights, ctx) : null;
  const strokePos = stroke ? deformBatch(cp, stroke.positions, entry.strokeWeights, ctx) : null;
  const opacity = st.opacity[i];
  return {
    visible: cp.visible && st.visible[i] >= 0.5 && opacity > 0,
    opacity,
    z: st.z[i],
    tint: st.tint[i],
    bounds: bounds(fillPos, strokePos),
    fill: fillPos,
    stroke: strokePos
  };
}
function bounds(...batches) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const pts of batches) {
    if (!pts) continue;
    for (let k = 0; k + 1 < pts.length; k += 2) {
      const x = pts[k];
      const y = pts[k + 1];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x0 === Infinity ? null : [x0, y0, x1 - x0, y1 - y0];
}

// src/core/rig/events.ts
var EXACT = 1e-6;
var CROSS_EPS = 1e-9;
function toPoseEvent(anim, e) {
  return e.data === void 0 ? { animation: anim.id, name: e.name, t: e.t } : { animation: anim.id, name: e.name, t: e.t, data: e.data };
}
function eventsAt(anim, raw, out) {
  const d = anim.duration;
  for (const e of anim.events) {
    let diff = e.t - raw;
    if (anim.loop) diff -= d * Math.round(diff / d);
    else if (e.t > d) continue;
    if (Math.abs(diff) < EXACT) out.push(toPoseEvent(anim, e));
  }
}
function eventsBetween(anim, prevRaw, curRaw, out, from = -Infinity) {
  if (!(curRaw > prevRaw) || anim.events.length === 0) return;
  const d = anim.duration;
  if (!anim.loop) {
    const a = Math.min(d, prevRaw);
    const b = Math.min(d, curRaw);
    for (const e of anim.events) {
      const t = e.t - CROSS_EPS;
      if (t > a && t <= b) out.push(toPoseEvent(anim, e));
    }
    return;
  }
  const start = Math.max(prevRaw, curRaw - d, from - 2 * CROSS_EPS);
  for (let k = Math.floor(start / d); k * d <= curRaw + CROSS_EPS; k++) {
    for (const e of anim.events) {
      const t = k * d + e.t - CROSS_EPS;
      if (t > start && t <= curRaw) out.push(toPoseEvent(anim, e));
    }
  }
}
function frameEvents(inputs) {
  const out = [];
  for (const layer of inputs.layers) {
    const raw = layerTime(layer, inputs, inputs.time);
    if (layer.weight > 0 && layerActive(layer, raw)) eventsAt(layer.anim, raw, out);
  }
  return out;
}
function layerEventsBetween(layer, prevRaw, curRaw, out) {
  if (layer.weight <= 0) return;
  if (prevRaw === void 0 || curRaw < prevRaw) {
    if (layerActive(layer, curRaw)) eventsAt(layer.anim, curRaw, out);
  } else {
    eventsBetween(layer.anim, prevRaw, curRaw, out, layer.hold ? -Infinity : 0);
  }
}

// src/core/rig/render.ts
function buildRenderListFor(c, pose, backgroundOverride) {
  const bg = backgroundOverride ?? c.model.meta.background;
  const background = parseColor(bg);
  if (!background) throw new Error(`Rig: invalid background color "${bg}"`);
  const geometry = geometryOfPose(pose, c) ?? geometryFromProperties(c, pose);
  const maskCache = /* @__PURE__ */ new Map();
  const maskDraws = (m) => {
    let items = maskCache.get(m);
    if (!items) {
      const cp = c.parts[m];
      items = partDraws(cp, geometry[m], posePart(pose, cp), null);
      maskCache.set(m, items);
    }
    return items;
  };
  const draws = [];
  for (const id of pose.drawOrder) {
    const index = c.partIndex.get(id);
    if (index === void 0) throw new Error(`Rig: pose draws unknown part "${id}"`);
    const cp = c.parts[index];
    const pp = posePart(pose, cp);
    const items = partDraws(cp, geometry[index], pp, pp);
    if (cp.masks.length) {
      const masks = cp.masks.flatMap(maskDraws);
      for (const item of items) {
        item.masks = masks;
        item.maskInvert = cp.maskInvert;
      }
    }
    draws.push(...items);
  }
  return { width: c.model.meta.width, height: c.model.meta.height, background, draws };
}
function posePart(pose, cp) {
  const pp = pose.parts[cp.id];
  if (!pp) throw new Error(`Rig: pose has no entry for part "${cp.id}"`);
  return pp;
}
function partDraws(cp, entry, pp, paint) {
  const out = [];
  const add = (kind, batch, positions) => {
    if (!batch || batch.indices.length === 0) return;
    if (!positions || positions.length !== batch.positions.length) {
      throw new Error(`Rig: pose ${kind} positions of part "${cp.id}" do not match the rig geometry`);
    }
    const item = {
      partId: cp.id,
      kind,
      positions,
      colors: paint ? modulate(batch.colors, paint.tint, paint.opacity) : batch.colors,
      indices: batch.indices,
      blend: paint ? cp.blend : "normal"
    };
    if (batch.uvs) item.uvs = batch.uvs;
    if (batch.texture !== void 0) item.texture = batch.texture;
    out.push(item);
  };
  add("fill", entry.geometry.fill, pp.fill);
  add("stroke", entry.geometry.stroke, pp.stroke);
  return out;
}
function modulate(colors, tint, opacity) {
  const out = new Float32Array(colors.length);
  const a = tint[3] * opacity;
  for (let i = 0; i < colors.length; i += 4) {
    out[i] = colors[i] * tint[0];
    out[i + 1] = colors[i + 1] * tint[1];
    out[i + 2] = colors[i + 2] * tint[2];
    out[i + 3] = colors[i + 3] * a;
  }
  return out;
}
function geometryFromProperties(c, pose) {
  const values = new Array(c.slots.length);
  c.slots.forEach((slot, s) => {
    const json = pose.properties[slot.key];
    if (slot.target.kind === "geometry" && json !== void 0) values[s] = normalizeValue(json, slot);
  });
  return c.parts.map((cp) => partGeometry(c, cp, values));
}

// src/core/rig.ts
var Rig = class {
  model;
  /** @internal Index-resolved model used by the evaluator. */
  compiled;
  /** Compile a schema-valid model. Throws a descriptive Error on bad references, cycles or bad grids. */
  constructor(model, opts = {}) {
    this.model = model;
    this.compiled = compileRig(model, opts.textures ?? {});
  }
  /**
   * Stateless evaluation at `opts.time`. Physics (when enabled) is simulated from rest over at most the
   * 60 s before `time` (from t=0 when time <= 60). Explicit `opts.params` win over animation and physics.
   */
  pose(opts = {}) {
    const c = this.compiled;
    const inputs = resolveInputs(c, opts);
    const physics = inputs.physics ? physicsAt(c, null, inputs) : null;
    return evaluateFrame(c, inputs, physics, frameEvents(inputs));
  }
  /** Stateful sequential playback (incremental physics, event crossing). */
  player() {
    return new Player(this);
  }
  /**
   * Where does the setup-space point (x, y) end up in `pose` when it is attached to `parent`? Uses exactly
   * the deformation the vertices of a part attached there receive:
   * - a bone id: world · setupWorld⁻¹ (rigid follow);
   * - a warp id: bilinear mapping through the deformed lattice (nested parent warps / bones included);
   * - a part id: that part's deformation. A skinned part blends its skin bones (linear blend skinning)
   *   with the weights the point would get as one of its vertices: auto weights from the distances to
   *   the bones' setup segments with the part's `falloff`, or the explicit row of the nearest setup mesh
   *   vertex. A part with `parent` maps like that parent; a part in model space leaves the point as is;
   * - null: model space (unchanged).
   * A bare id is looked up among bones and warps first, then parts (a part may share its id with a bone
   * or warp); prefix it with "part:", "bone:" or "warp:" to choose the kind explicitly.
   * Throws on an unknown or ambiguous id (with a did-you-mean hint) and on non-finite coordinates.
   */
  mapPoint(pose, parent, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Rig.mapPoint: x and y must be finite numbers, got (${x}, ${y})`);
    if (parent == null) return [x, y];
    const c = this.compiled;
    const colon = parent.indexOf(":");
    const kind = colon < 0 ? null : parent.slice(0, colon);
    const id = colon < 0 ? parent : parent.slice(colon + 1);
    if (kind !== null && kind !== "bone" && kind !== "warp" && kind !== "part") {
      throw new Error(`Rig.mapPoint: unknown parent kind "${kind}" in "${parent}" (use a bare id, or prefix it with "bone:", "warp:" or "part:")`);
    }
    const bone = kind === null || kind === "bone" ? c.bones.findIndex((b) => b.id === id) : -1;
    const warp = kind === null || kind === "warp" ? c.warps.findIndex((w) => w.id === id) : -1;
    if (bone >= 0 && warp >= 0) {
      throw new Error(`Rig.mapPoint: parent "${id}" is ambiguous (a bone and a warp share this id; rename one of them, or write "bone:${id}" / "warp:${id}")`);
    }
    if (bone >= 0) {
      const b = pose.bones[id];
      if (!b) throw new Error(`Rig.mapPoint: the pose has no bone "${id}" (pass a pose evaluated by this rig)`);
      return apply(multiply(b.world, c.bones[bone].invSetupWorld), x, y);
    }
    if (warp >= 0) {
      const w = pose.warps[id];
      if (!w) throw new Error(`Rig.mapPoint: the pose has no warp "${id}" (pass a pose evaluated by this rig)`);
      const cw = c.warps[warp];
      return mapThroughWarp(w.points, cw.cols, cw.rows, cw.rect, x, y);
    }
    const part = kind === null || kind === "part" ? c.partIndex.get(id) : void 0;
    if (part !== void 0) return this.mapThroughPart(pose, c.parts[part], x, y);
    const noun = kind === null ? "a bone, warp or part" : `a ${kind}`;
    const options = [
      ...kind === null || kind === "bone" ? c.bones.map((b) => b.id) : [],
      ...kind === null || kind === "warp" ? c.warps.map((w) => w.id) : [],
      ...kind === null || kind === "part" ? c.parts.map((p) => p.id) : []
    ];
    const hint = suggest(id, options);
    throw new Error(`Rig.mapPoint: unknown parent "${parent}" (not ${noun} id)${hint ? ` (${hint})` : ""}`);
  }
  /** mapPoint through a part: linear blend skinning for a skinned part, else the part's parent. */
  mapThroughPart(pose, cp, x, y) {
    const c = this.compiled;
    if (!cp.skin) {
      const parent = cp.parent;
      if (parent.kind === "none") return [x, y];
      const id = parent.kind === "bone" ? c.bones[parent.index].id : c.warps[parent.index].id;
      return this.mapPoint(pose, `${parent.kind}:${id}`, x, y);
    }
    const mats = cp.skin.bones.map((b) => {
      const id = c.bones[b].id;
      const bp = pose.bones[id];
      if (!bp) throw new Error(`Rig.mapPoint: the pose has no bone "${id}" (skin bone of part "${cp.id}"; pass a pose evaluated by this rig)`);
      return multiply(bp.world, c.bones[b].invSetupWorld);
    });
    const weights = pointSkinWeights(cp.skin, cp.source.shape, c.bones, x, y);
    const out = new Float64Array(2);
    skinPoints(mats, weights, [x, y], out);
    return [out[0], out[1]];
  }
};
var Player = class {
  constructor(rig) {
    this.rig = rig;
  }
  rig;
  /** Current time of the physics state. */
  time = 0;
  physics = null;
  /** Unwrapped layer times of the previous update, keyed by layer slot ("index:animationId"). */
  layerTimes = /* @__PURE__ */ new Map();
  reset() {
    this.time = 0;
    this.physics = null;
    this.layerTimes.clear();
  }
  /**
   * Evaluate at opts.time, stepping physics forward from the previous call. Resets if time goes
   * backwards; a jump forward of more than 60 s restarts physics from rest 60 s before the new time
   * (exactly like a stateless pose).
   */
  update(opts) {
    const c = this.rig.compiled;
    const inputs = resolveInputs(c, opts);
    if (inputs.time < this.time) this.reset();
    if (inputs.physics) this.physics = physicsAt(c, this.physics, inputs);
    const events = this.crossedEvents(inputs);
    this.time = inputs.time;
    return evaluateFrame(c, inputs, inputs.physics ? this.physics : null, events);
  }
  /**
   * Events crossed since the previous update, per layer. A layer seen for the first time (or whose own
   * clock jumped backwards) reports only the events exactly at its current time.
   */
  crossedEvents(inputs) {
    const events = [];
    const next = /* @__PURE__ */ new Map();
    inputs.layers.forEach((layer, i) => {
      const key = `${i}:${layer.anim.id}`;
      const cur = layerTime(layer, inputs, inputs.time);
      layerEventsBetween(layer, this.layerTimes.get(key), cur, events);
      next.set(key, cur);
    });
    this.layerTimes = next;
    return events;
  }
};
function buildRenderList(rig, pose, opts = {}) {
  return buildRenderListFor(rig.compiled, pose, opts.background);
}

// src/interop/spine/atlas.ts
var atlas_exports = {};
__export(atlas_exports, {
  AtlasParseError: () => AtlasParseError,
  findRegion: () => findRegion,
  parseAtlas: () => parseAtlas,
  regionImageToPage: () => regionImageToPage,
  regionPageRect: () => regionPageRect,
  regionPageToImage: () => regionPageToImage,
  writeAtlas: () => writeAtlas
});
var AtlasParseError = class extends Error {
  constructor(message, line) {
    super(`atlas line ${line}: ${message}`);
    this.line = line;
    this.name = "AtlasParseError";
  }
  line;
};
function readEntry(line) {
  const colon = line.indexOf(":");
  if (colon < 0) return null;
  const key = line.slice(0, colon).trim();
  if (!key) return null;
  const values = line.slice(colon + 1).split(",").map((v) => v.trim());
  return { key, values };
}
function nums(e, count, lineNo) {
  if (e.values.length < count) throw new AtlasParseError(`"${e.key}" needs ${count} values, got ${e.values.length}`, lineNo);
  return e.values.slice(0, count).map((v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new AtlasParseError(`"${e.key}" has a non-numeric value "${v}"`, lineNo);
    return n;
  });
}
function rotationDegrees(value, lineNo) {
  const v = value.toLowerCase();
  if (v === "true") return 90;
  if (v === "false") return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new AtlasParseError(`"rotate" must be true, false or degrees, got "${value}"`, lineNo);
  return (Math.round(n) % 360 + 360) % 360;
}
function parseAtlas(text) {
  const pages = [];
  const regions = [];
  const lines2 = (text.charCodeAt(0) === 65279 ? text.slice(1) : text).split(/\r?\n/);
  let page = null;
  let region2 = null;
  const finish = () => {
    if (region2) {
      if (region2.originalWidth === 0 && region2.originalHeight === 0) {
        region2.originalWidth = region2.width;
        region2.originalHeight = region2.height;
      }
      regions.push(region2);
    }
    region2 = null;
  };
  lines2.forEach((raw, i) => {
    const lineNo = i + 1;
    const line = raw.trim();
    if (line === "") {
      finish();
      page = null;
      return;
    }
    if (page === null) {
      page = { name: line, width: 0, height: 0, pma: false };
      pages.push(page);
      return;
    }
    const entry = readEntry(line);
    if (!entry) {
      finish();
      region2 = {
        name: line,
        page: pages.length - 1,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        offsetX: 0,
        offsetY: 0,
        originalWidth: 0,
        originalHeight: 0,
        degrees: 0,
        index: -1
      };
      return;
    }
    if (region2 === null) readPageField(page, entry, lineNo);
    else readRegionField(region2, entry, lineNo);
  });
  finish();
  return { pages, regions };
}
function readPageField(page, e, lineNo) {
  switch (e.key) {
    case "size":
      [page.width, page.height] = nums(e, 2, lineNo);
      return;
    case "format":
      page.format = e.values[0];
      return;
    case "filter":
      page.minFilter = e.values[0];
      page.magFilter = e.values[1] ?? e.values[0];
      return;
    case "repeat":
      page.repeat = e.values[0];
      return;
    case "pma":
      page.pma = e.values[0]?.toLowerCase() === "true";
      return;
    case "scale":
      [page.scale] = nums(e, 1, lineNo);
      return;
    default:
      (page.extra ??= {})[e.key] = e.values;
  }
}
function readRegionField(r, e, lineNo) {
  switch (e.key) {
    case "xy":
      [r.x, r.y] = nums(e, 2, lineNo);
      return;
    case "size":
      [r.width, r.height] = nums(e, 2, lineNo);
      return;
    case "bounds":
      [r.x, r.y, r.width, r.height] = nums(e, 4, lineNo);
      return;
    case "offset":
      [r.offsetX, r.offsetY] = nums(e, 2, lineNo);
      return;
    case "orig":
      [r.originalWidth, r.originalHeight] = nums(e, 2, lineNo);
      return;
    case "offsets":
      [r.offsetX, r.offsetY, r.originalWidth, r.originalHeight] = nums(e, 4, lineNo);
      return;
    case "rotate":
      r.degrees = rotationDegrees(e.values[0] ?? "", lineNo);
      return;
    case "index":
      [r.index] = nums(e, 1, lineNo);
      return;
    case "split":
      r.splits = nums(e, 4, lineNo);
      return;
    case "pad":
      r.pads = nums(e, 4, lineNo);
      return;
    default:
      (r.extra ??= {})[e.key] = nums(e, e.values.length, lineNo);
  }
}
function findRegion(atlas, name, index) {
  return atlas.regions.find((r) => r.name === name && (index === void 0 || r.index === index));
}
function regionPageRect(r) {
  const turned = r.degrees === 90 || r.degrees === 270;
  return [r.x, r.y, turned ? r.height : r.width, turned ? r.width : r.height];
}
function regionImageToPage(r, px4, py) {
  const cx = px4 - r.offsetX;
  const cy = py - (r.originalHeight - r.offsetY - r.height);
  switch (r.degrees) {
    case 90:
      return [r.x + cy, r.y + r.width - cx];
    case 180:
      return [r.x + r.width - cx, r.y + r.height - cy];
    case 270:
      return [r.x + r.height - cy, r.y + cx];
    default:
      return [r.x + cx, r.y + cy];
  }
}
function regionPageToImage(r, qx, qy) {
  let cx;
  let cy;
  switch (r.degrees) {
    case 90:
      cx = r.width - (qy - r.y);
      cy = qx - r.x;
      break;
    case 180:
      cx = r.width - (qx - r.x);
      cy = r.height - (qy - r.y);
      break;
    case 270:
      cx = qy - r.y;
      cy = r.height - (qx - r.x);
      break;
    default:
      cx = qx - r.x;
      cy = qy - r.y;
  }
  return [cx + r.offsetX, cy + r.originalHeight - r.offsetY - r.height];
}
function num(n) {
  return String(Math.round(n * 1e6) / 1e6);
}
function writeAtlas(atlas, opts = {}) {
  const legacy = opts.dialect === "legacy";
  const out = [];
  atlas.pages.forEach((page, p) => {
    if (legacy || p > 0) out.push("");
    out.push(page.name);
    const field = (key, values) => out.push(`${legacy ? "" : "	"}${key}: ${values.map((v) => typeof v === "number" ? num(v) : v).join(legacy ? "," : ", ")}`);
    if (page.width > 0 && page.height > 0) field("size", [page.width, page.height]);
    if (legacy || page.format) field("format", [page.format ?? "RGBA8888"]);
    if (legacy || page.minFilter) field("filter", [page.minFilter ?? "Linear", page.magFilter ?? page.minFilter ?? "Linear"]);
    if (legacy || page.repeat && page.repeat !== "none") field("repeat", [page.repeat ?? "none"]);
    if (!legacy && page.pma) field("pma", ["true"]);
    if (!legacy && page.scale !== void 0 && page.scale !== 1) field("scale", [page.scale]);
    for (const [k, v] of Object.entries(page.extra ?? {})) field(k, v);
    for (const r of atlas.regions) {
      if (r.page !== p) continue;
      out.push(r.name);
      const rf = (key, values) => out.push(`${legacy ? "  " : "	"}${key}: ${values.map((v) => typeof v === "number" ? num(v) : v).join(", ")}`);
      const trimmed = r.offsetX !== 0 || r.offsetY !== 0 || r.originalWidth !== r.width || r.originalHeight !== r.height;
      if (legacy) {
        rf("rotate", [r.degrees === 90 ? "true" : r.degrees === 0 ? "false" : r.degrees]);
        rf("xy", [r.x, r.y]);
        rf("size", [r.width, r.height]);
        if (r.splits) rf("split", r.splits);
        if (r.pads) rf("pad", r.pads);
        rf("orig", [r.originalWidth, r.originalHeight]);
        rf("offset", [r.offsetX, r.offsetY]);
        rf("index", [r.index]);
      } else {
        rf("bounds", [r.x, r.y, r.width, r.height]);
        if (trimmed) rf("offsets", [r.offsetX, r.offsetY, r.originalWidth, r.originalHeight]);
        if (r.degrees !== 0) rf("rotate", [r.degrees]);
        if (r.index !== -1) rf("index", [r.index]);
        if (r.splits) rf("split", r.splits);
        if (r.pads) rf("pad", r.pads);
      }
      for (const [k, v] of Object.entries(r.extra ?? {})) rf(k, v);
    }
  });
  return out.join("\n") + "\n";
}

// src/interop/spine/curves.ts
var EPS2 = 1e-9;
function readSegmentCurve(key, channel, span, legacy) {
  const c = key.curve;
  if (c === void 0 || c === "linear") return "linear";
  if (c === "stepped") return "stepped";
  const [t0, v0, t1, v1] = span;
  const denorm = (x1, y1, x2, y2) => [
    t0 + x1 * (t1 - t0),
    v0 + y1 * (v1 - v0),
    t0 + x2 * (t1 - t0),
    v0 + y2 * (v1 - v0)
  ];
  if (typeof c === "number") return denorm(c, key.c2 ?? 0, key.c3 ?? 1, key.c4 ?? 1);
  if (!Array.isArray(c)) return "linear";
  if (legacy) return c.length >= 4 ? denorm(c[0], c[1], c[2], c[3]) : "linear";
  const o = channel * 4;
  if (c.length < o + 4) return "linear";
  return [c[o], c[o + 1], c[o + 2], c[o + 3]];
}
function bez(p0, p1, p2, p3, u) {
  const m = 1 - u;
  return m * m * m * p0 + 3 * m * m * u * p1 + 3 * m * u * u * p2 + u * u * u * p3;
}
function evalBezier(t0, v0, c, t1, v1, t) {
  if (t <= t0) return v0;
  if (t >= t1) return v1;
  const cx1 = Math.min(t1, Math.max(t0, c[0]));
  const cx2 = Math.min(t1, Math.max(t0, c[2]));
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (bez(t0, cx1, cx2, t1, mid) < t) lo = mid;
    else hi = mid;
  }
  return bez(v0, c[1], c[3], v1, (lo + hi) / 2);
}
function evalSegment(t0, v0, curve, t1, v1, t) {
  if (t <= t0) return v0;
  if (t >= t1) return v1;
  if (curve === "stepped") return v0;
  if (curve === "linear") return v0 + (t - t0) / (t1 - t0) * (v1 - v0);
  return evalBezier(t0, v0, curve, t1, v1, t);
}
function splitBezier(t0, v0, c, t1, v1, u = 0.5) {
  const lerp = (a, b) => a + (b - a) * u;
  const ax = lerp(t0, c[0]);
  const ay = lerp(v0, c[1]);
  const bx = lerp(c[0], c[2]);
  const by = lerp(c[1], c[3]);
  const cx = lerp(c[2], t1);
  const cy = lerp(c[3], v1);
  const dx = lerp(ax, bx);
  const dy = lerp(ay, by);
  const ex = lerp(bx, cx);
  const ey = lerp(by, cy);
  const mx = lerp(dx, ex);
  const my = lerp(dy, ey);
  return [
    [t0, v0, [ax, ay, dx, dy], mx, my],
    [mx, my, [ex, ey, cx, cy], t1, v1]
  ];
}
function bezierToEase(t0, v0, c, t1, v1) {
  const dt = t1 - t0;
  const dv = v1 - v0;
  const x1 = dt > 0 ? Math.min(1, Math.max(0, (c[0] - t0) / dt)) : 0;
  const x2 = dt > 0 ? Math.min(1, Math.max(0, (c[2] - t0) / dt)) : 1;
  const scale = Math.max(1, Math.abs(v0), Math.abs(v1));
  if (Math.abs(dv) <= EPS2 * scale) {
    return Math.abs(c[1] - v0) <= EPS2 * scale && Math.abs(c[3] - v0) <= EPS2 * scale ? "linear" : null;
  }
  const y1 = (c[1] - v0) / dv;
  const y2 = (c[3] - v0) / dv;
  if (Math.abs(x1 - y1) < 1e-9 && Math.abs(x2 - y2) < 1e-9) return "linear";
  const tidy = (v) => {
    const r = Math.round(v * 1e12) / 1e12;
    return r === 0 ? 0 : r;
  };
  return [tidy(x1), tidy(y1), tidy(x2), tidy(y2)];
}
var MIN_SPLIT_DT = 2e-3;
var MAX_SPLIT_DEPTH = 6;
function channelToKeys(keys) {
  const out = [];
  let split = 0;
  const pushBezier = (t0, v0, c, t1, v1, depth) => {
    const ease = bezierToEase(t0, v0, c, t1, v1);
    if (ease !== null) {
      out.push(ease === "linear" ? { t: t0, v: v0 } : { t: t0, v: v0, ease });
      return;
    }
    if (depth >= MAX_SPLIT_DEPTH || t1 - t0 < MIN_SPLIT_DT) {
      const tm = (t0 + t1) / 2;
      if (t1 - t0 >= MIN_SPLIT_DT) {
        out.push({ t: t0, v: v0 }, { t: tm, v: evalBezier(t0, v0, c, t1, v1, tm) });
        split++;
      } else {
        out.push({ t: t0, v: v0 });
      }
      return;
    }
    const [left, right] = splitBezier(t0, v0, c, t1, v1);
    split++;
    pushBezier(...left, depth + 1);
    pushBezier(...right, depth + 1);
  };
  keys.forEach((k, i) => {
    const next = keys[i + 1];
    if (!next) {
      out.push({ t: k.t, v: k.v });
      return;
    }
    if (k.curve === "stepped") out.push({ t: k.t, v: k.v, ease: "step" });
    else if (k.curve === "linear" || next.t - k.t <= 0) out.push({ t: k.t, v: k.v });
    else pushBezier(k.t, k.v, k.curve, next.t, next.v, 0);
  });
  return { keys: out, split };
}
function percentCurveToEase(t0, curve, t1) {
  if (curve === "linear") return void 0;
  if (curve === "stepped") return "step";
  const e = bezierToEase(t0, 0, curve, t1, 1);
  return e === "linear" || e === null ? void 0 : e;
}
function polyBezier(a1, a2) {
  return [1 / 3, a1 / 3, 2 / 3, 2 * a1 / 3 + a2 / 3];
}
var BACK_C1 = 1.70158;
var NAMED_BEZIERS = {
  linear: { bezier: [1 / 3, 1 / 3, 2 / 3, 2 / 3], exact: true },
  inQuad: { bezier: polyBezier(0, 1), exact: true },
  // u²
  outQuad: { bezier: polyBezier(2, -1), exact: true },
  // 2u − u²
  inCubic: { bezier: polyBezier(0, 0), exact: true },
  // u³
  outCubic: { bezier: polyBezier(3, -3), exact: true },
  // 3u − 3u² + u³
  inBack: { bezier: polyBezier(0, -BACK_C1), exact: true },
  // c3·u³ − c1·u²
  outBack: { bezier: polyBezier(BACK_C1 + 3, -2 * BACK_C1 - 3), exact: true },
  // 1 + c3·(u−1)³ + c1·(u−1)²
  inSine: { bezier: [0.12, 0, 0.39, 0], exact: false },
  outSine: { bezier: [0.61, 1, 0.88, 1], exact: false },
  inOutSine: { bezier: [0.37, 0, 0.63, 1], exact: false },
  inOutQuad: { bezier: [0.45, 0, 0.55, 1], exact: false },
  inOutCubic: { bezier: [0.65, 0, 0.35, 1], exact: false },
  inOutBack: { bezier: [0.68, -0.6, 0.32, 1.6], exact: false }
};

// src/interop/spine/util.ts
function sanitizeId(name) {
  let id = name.trim().replace(/[^A-Za-z0-9_-]+/g, "_");
  if (!id) id = "_";
  if (!/^[A-Za-z_]/.test(id)) id = `_${id}`;
  return id;
}
var IdAllocator = class {
  used = /* @__PURE__ */ new Set();
  /** Reserve an id as-is (e.g. an id taken by another object of the namespace). */
  reserve(id) {
    this.used.add(id);
  }
  has(id) {
    return this.used.has(id);
  }
  /** Unique id for `name`: sanitized, then suffixed "-2", "-3", ... on collision. */
  allocate(name) {
    const base = sanitizeId(name);
    let id = base;
    for (let n = 2; this.used.has(id); n++) id = `${base}-${n}`;
    this.used.add(id);
    if (!ID_PATTERN.test(id)) throw new Error(`IdAllocator: produced invalid id "${id}"`);
    return id;
  }
};
function parseSpineColor(hex) {
  if (typeof hex !== "string") return null;
  const s = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return null;
  const v = (i) => parseInt(s.slice(i, i + 2), 16) / 255;
  return [v(0), v(2), v(4), s.length === 8 ? v(6) : 1];
}
function hex2(v) {
  return Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0");
}
function toCssColor(c, withAlpha = c[3] < 1) {
  return `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}${withAlpha ? hex2(c[3]) : ""}`;
}
var WHITE = [1, 1, 1, 1];
var ReportBuilder = class {
  constructor(format, direction) {
    this.format = format;
    this.direction = direction;
  }
  format;
  direction;
  issues = [];
  stats = {};
  seen = /* @__PURE__ */ new Set();
  add(severity, code, message, where, hint) {
    const key = `${severity}|${code}|${message}|${where ?? ""}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    const issue = { severity, code, message };
    if (where !== void 0) issue.where = where;
    if (hint !== void 0) issue.hint = hint;
    this.issues.push(issue);
  }
  warn(code, message, where, hint) {
    this.add("warning", code, message, where, hint);
  }
  info(code, message, where, hint) {
    this.add("info", code, message, where, hint);
  }
  count(stat2, n = 1) {
    this.stats[stat2] = (this.stats[stat2] ?? 0) + n;
  }
  build() {
    const stats = {};
    for (const k of Object.keys(this.stats).sort()) stats[k] = this.stats[k];
    return { format: this.format, direction: this.direction, issues: this.issues, stats };
  }
};
function clean2(n) {
  const r = Math.round(n * 1e9) / 1e9;
  return r === 0 ? 0 : r;
}
function fmt2(n) {
  const r = Math.round(n * 1e3) / 1e3;
  return Object.is(r, -0) ? "0" : String(r);
}

// src/interop/spine/import-context.ts
function revLocalMatrix(b) {
  const r = b.rev;
  const p = b.shearPair;
  if (!p) return fromTRS(r.x, r.y, r.rotation, r.scaleX, r.scaleY);
  return multiply(fromTRS(r.x, r.y, r.rotation + p.phi, p.sx, p.sy), fromTRS(0, 0, p.theta, 1, 1));
}
function toCanvas(ctx, pts) {
  const out = new Array(pts.length);
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const [x, y] = apply(ctx.canvas, pts[i], pts[i + 1]);
    out[i] = clean2(x);
    out[i + 1] = clean2(y);
  }
  return out;
}
function sourceVertices(src, deltas) {
  if (!src.weighted) {
    const m = src.bone.spineWorld;
    const out2 = new Array(src.local.length);
    for (let i = 0; i + 1 < src.local.length; i += 2) {
      const x = src.local[i] + (deltas?.[i] ?? 0);
      const y = src.local[i + 1] + (deltas?.[i + 1] ?? 0);
      out2[i] = m[0] * x + m[2] * y + m[4];
      out2[i + 1] = m[1] * x + m[3] * y + m[5];
    }
    return out2;
  }
  const out = [];
  let k = 0;
  for (const infl of src.influences) {
    let wx = 0;
    let wy = 0;
    for (const f of infl) {
      const m = f.bone.spineWorld;
      const x = f.x + (deltas?.[k] ?? 0);
      const y = f.y + (deltas?.[k + 1] ?? 0);
      k += 2;
      wx += (m[0] * x + m[2] * y + m[4]) * f.w;
      wy += (m[1] * x + m[3] * y + m[5]) * f.w;
    }
    out.push(wx, wy);
  }
  return out;
}
function deformLength(src) {
  return src.weighted ? src.influences.reduce((n, infl) => n + 2 * infl.length, 0) : src.local.length;
}

// src/interop/spine/transform.ts
function localLinear(rotation, scaleX, scaleY, shearX, shearY) {
  const rx = (rotation + shearX) * DEG;
  const ry = (rotation + 90 + shearY) * DEG;
  return [Math.cos(rx) * scaleX, Math.sin(rx) * scaleX, Math.cos(ry) * scaleY, Math.sin(ry) * scaleY];
}
function spineLocalMatrix(b) {
  const [a, bb, c, d] = localLinear(b.rotation, b.scaleX, b.scaleY, b.shearX, b.shearY);
  return [a, bb, c, d, b.x, b.y];
}
function spineWorldMatrix(parent, b) {
  if (!parent) return spineLocalMatrix(b);
  const [pa, pb, pc, pd, ptx, pty] = parent;
  const tx = pa * b.x + pc * b.y + ptx;
  const ty = pb * b.x + pd * b.y + pty;
  switch (b.inherit) {
    case "onlyTranslation": {
      const [a, bb, c, d] = localLinear(b.rotation, b.scaleX, b.scaleY, b.shearX, b.shearY);
      return [a, bb, c, d, tx, ty];
    }
    case "noRotationOrReflection": {
      let qa = pa;
      let qb = pb;
      let qc;
      let qd;
      let prx;
      const s2 = pa * pa + pb * pb;
      if (s2 > 1e-4) {
        const s = Math.abs(pa * pd - pb * pc) / s2;
        qc = -pb * s;
        qd = pa * s;
        prx = Math.atan2(pb, pa) / DEG;
      } else {
        qa = 0;
        qb = 0;
        qc = pc;
        qd = pd;
        prx = Math.atan2(pd, pc) / DEG - 90;
      }
      const [la, lb, lc, ld] = localLinear(b.rotation - prx, b.scaleX, b.scaleY, b.shearX, b.shearY);
      return [qa * la + qc * lb, qb * la + qd * lb, qa * lc + qc * ld, qb * lc + qd * ld, tx, ty];
    }
    case "noScale":
    case "noScaleOrReflection": {
      const r = b.rotation * DEG;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      let za = pa * cos + pc * sin;
      let zb = pb * cos + pd * sin;
      const len2 = Math.hypot(za, zb);
      if (len2 > 1e-5) {
        za /= len2;
        zb /= len2;
      }
      let s = Math.hypot(za, zb);
      if (b.inherit === "noScale" && pa * pd - pb * pc < 0) s = -s;
      const r2 = Math.PI / 2 + Math.atan2(zb, za);
      const zc = Math.cos(r2) * s;
      const zd = Math.sin(r2) * s;
      const [la, lb, lc, ld] = localLinear(0, b.scaleX, b.scaleY, b.shearX, b.shearY);
      return [za * la + zc * lb, zb * la + zd * lb, za * lc + zc * ld, zb * lc + zd * ld, tx, ty];
    }
    default: {
      const m = multiply(parent, spineLocalMatrix(b));
      return m;
    }
  }
}
function computeSpineWorlds(bones) {
  const out = [];
  bones.forEach((b, i) => {
    if (b.parent >= i) throw new Error(`computeSpineWorlds: bone ${i} comes before its parent ${b.parent}`);
    out.push(spineWorldMatrix(b.parent >= 0 ? out[b.parent] : null, b));
  });
  return out;
}
function spineToRev2dLocal(scale) {
  return [scale, 0, 0, -scale, 0, 0];
}
function rev2dWorldFromSpine(spineWorld, canvas, scale) {
  return multiply(multiply(canvas, spineWorld), invert(spineToRev2dLocal(scale)));
}
function rev2dLocalFromSpine(b, scale) {
  return { x: b.x * scale, y: -b.y * scale, rotation: -b.rotation, scaleX: b.scaleX, scaleY: b.scaleY };
}
function decomposeMatrix(m) {
  const [a, b, c, d, x, y] = m;
  const scaleX = Math.hypot(a, b);
  const rotation = Math.atan2(b, a) / DEG;
  const det = a * d - b * c;
  const scaleY = scaleX > 1e-12 ? det / scaleX : Math.hypot(c, d);
  let shear = 0;
  if (scaleX > 1e-12 && Math.abs(scaleY) > 1e-12) {
    const ex = -b / scaleX * Math.sign(scaleY);
    const ey = a / scaleX * Math.sign(scaleY);
    shear = Math.atan2(ex * d - ey * c, ex * c + ey * d) / DEG;
  }
  return { x, y, rotation, scaleX, scaleY, shear };
}
function svd2(a, b, c, d, prevPhi = 0) {
  const E = (a + d) / 2;
  const F = (a - d) / 2;
  const G = (b + c) / 2;
  const H = (b - c) / 2;
  const Q = Math.hypot(E, H);
  const R = Math.hypot(F, G);
  const a2 = Math.atan2(H, E);
  if (R <= 1e-12 * Math.max(1, Q)) {
    const phi = prevPhi;
    return { phi, sx: Q, sy: Q, theta: a2 / DEG - phi };
  }
  const a1 = Math.atan2(G, F);
  return { phi: (a2 + a1) / 2 / DEG, sx: Q + R, sy: Q - R, theta: (a2 - a1) / 2 / DEG };
}
function svd2Near(m, prev) {
  const base = svd2(m[0], m[1], m[2], m[3], prev.phi);
  const unwrap2 = (v, near) => v + 360 * Math.round((near - v) / 360);
  let best = base;
  let bestCost = Infinity;
  for (let k = 0; k < 4; k++) {
    const odd = k % 2 === 1;
    const cand = { phi: unwrap2(base.phi + 90 * k, prev.phi), sx: odd ? base.sy : base.sx, sy: odd ? base.sx : base.sy, theta: 0 };
    cand.theta = unwrap2(base.phi + base.theta - cand.phi, prev.theta);
    const cost = Math.abs(cand.phi - prev.phi) + Math.abs(cand.theta - prev.theta) + 100 * (Math.abs(cand.sx - prev.sx) + Math.abs(cand.sy - prev.sy));
    if (cost < bestCost) {
      bestCost = cost;
      best = cand;
    }
  }
  return best;
}

// src/interop/spine/import-transform.ts
function num2(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function transformMixes(c) {
  if (["rotateMix", "translateMix", "scaleMix", "shearMix"].some((k) => k in c)) {
    const t = num2(c.translateMix, 1);
    const s = num2(c.scaleMix, 1);
    return { rotate: num2(c.rotateMix, 1), x: t, y: t, scaleX: s, scaleY: s, shearY: num2(c.shearMix, 1) };
  }
  const x = num2(c.mixX, 1);
  const scaleX = num2(c.mixScaleX, 1);
  return { rotate: num2(c.mixRotate, 1), x, y: num2(c.mixY, x), scaleX, scaleY: num2(c.mixScaleY, scaleX), shearY: num2(c.mixShearY, 1) };
}
function translateOnlyMix(c) {
  const m = transformMixes(c);
  if (m.rotate !== 0 || m.scaleX !== 0 || m.scaleY !== 0 || m.shearY !== 0 || m.x !== m.y) return null;
  return m.x;
}
function planTransformBakes(ctx) {
  const bakes = [];
  const handled = /* @__PURE__ */ new Set();
  const ikBones = new Set((ctx.json.ik ?? []).flatMap((k) => k.bones ?? []));
  const list = (ctx.json.transform ?? []).map((c, index) => ({ c, index })).sort((a, b) => num2(a.c.order, 0) - num2(b.c.order, 0) || a.index - b.index);
  for (const { c, index } of list) {
    const reason = unsupportedReason(ctx, c, ikBones);
    if (reason) {
      (ctx.transformSkipReasons ??= /* @__PURE__ */ new Map()).set(index, reason);
      continue;
    }
    const target = ctx.boneByName.get(c.target);
    const mix = translateOnlyMix(c);
    const ox = num2(c.x, 0);
    const oy = num2(c.y, 0);
    const lt = spineLocalMatrix(target.node);
    const px4 = lt[0] * ox + lt[2] * oy + lt[4];
    const py = lt[1] * ox + lt[3] * oy + lt[5];
    for (const name of c.bones) {
      const bone = ctx.boneByName.get(name);
      const bake = { name: c.name, index, bone, target, mix, offsetX: ox, offsetY: oy, rawX: bone.node.x, rawY: bone.node.y };
      bone.node.x += mix * (px4 - bone.node.x);
      bone.node.y += mix * (py - bone.node.y);
      bakes.push(bake);
    }
    handled.add(index);
  }
  return { bakes, handled };
}
function unsupportedReason(ctx, c, ikBones) {
  if (c.local || c.relative) return `${c.local ? "local" : "relative"} transform constraints are not supported`;
  if (translateOnlyMix(c) === null) return "only translate-only constraints (rotate/scale/shear mixes 0, equal x and y mixes) are converted";
  const target = ctx.boneByName.get(c.target);
  if (!target || !Array.isArray(c.bones) || c.bones.some((b) => !ctx.boneByName.has(b))) return "bones or target missing";
  if (ikBones.has(target.name)) return "its target is moved by an IK constraint";
  if (target.node.inherit !== "normal" && (num2(c.x, 0) !== 0 || num2(c.y, 0) !== 0)) return "its target does not inherit transforms normally";
  for (const name of c.bones) {
    const bone = ctx.boneByName.get(name);
    if (bone.parent !== target.parent) return `"${name}" and the target "${c.target}" do not share a parent bone`;
  }
  for (const a of Object.values(ctx.json.animations ?? {})) {
    for (const k of a.transform?.[c.name] ?? []) {
      if (translateOnlyMix(k) === null) return "an animation mixes rotation, scale or shear";
    }
  }
  return null;
}

// src/interop/spine/import-animations.ts
var MIN_KEY_GAP = 1e-3;
var BAKE_REFINE_PX = 0.05;
var BAKE_MIN_DT = 2 / 480;
var SAMPLE_FPS = 30;
var COLOR_EASE_TOLERANCE = 1.5 / 255;
var SKIPPED_TIMELINE = {
  transform: "spine-timeline-transform",
  path: "spine-timeline-path",
  physics: "spine-timeline-physics"
};
function num3(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function time(k) {
  return num3(k.time, 0);
}
function wrap180(a) {
  let r = a % 360;
  if (r <= -180) r += 360;
  else if (r > 180) r -= 360;
  return r;
}
function slotSetupAlpha(json, slot) {
  const s = json.slots?.find((x) => x.name === slot);
  return parseSpineColor(s?.color ?? "ffffffff")?.[3] ?? 1;
}
function alphaValues(tl) {
  const out = [];
  for (const k of tl.rgba ?? []) out.push(parseSpineColor(k.color)?.[3] ?? 1);
  for (const k of tl.color ?? []) out.push(parseSpineColor(k.color)?.[3] ?? 1);
  for (const k of tl.rgba2 ?? []) out.push(parseSpineColor(k.light)?.[3] ?? 1);
  for (const k of tl.twoColor ?? []) out.push(parseSpineColor(k.light)?.[3] ?? 1);
  for (const k of tl.alpha ?? []) out.push(num3(k.value, 1));
  return out.length ? out : void 0;
}
function findAlphaTintSlots(json) {
  const out = /* @__PURE__ */ new Set();
  for (const anim of Object.values(json.animations ?? {})) {
    const sequenced = /* @__PURE__ */ new Set();
    for (const slots of Object.values(anim.attachments ?? {})) {
      for (const [slot, atts] of Object.entries(slots ?? {})) if (Object.values(atts ?? {}).some((a) => a?.sequence?.length)) sequenced.add(slot);
    }
    for (const [slot, tl] of Object.entries(anim.slots ?? {})) {
      if (!tl.attachment?.length && !sequenced.has(slot)) continue;
      const setup = slotSetupAlpha(json, slot);
      if (alphaValues(tl)?.some((a) => Math.abs(a - setup) > 1e-9)) out.add(slot);
    }
  }
  return out;
}
function sequenceFrameAt(keys, count, setup, t) {
  if (!keys?.length || t < time(keys[0])) return setup;
  let i = 0;
  let delay = num3(keys[0].delay, 0);
  while (i + 1 < keys.length && time(keys[i + 1]) <= t) {
    i++;
    delay = num3(keys[i].delay, delay);
  }
  const k = keys[i];
  let index = Math.floor(num3(k.index, 0));
  const mode = k.mode ?? "hold";
  if (mode !== "hold" && delay > 0) {
    index += Math.trunc((t - time(k)) / delay + 1e-5);
    const n = count * 2 - 2;
    switch (mode) {
      case "once":
        index = Math.min(count - 1, index);
        break;
      case "loop":
        index %= count;
        break;
      case "pingpong":
        index = n === 0 ? 0 : index % n;
        if (index >= count) index = n - index;
        break;
      case "onceReverse":
        index = Math.max(count - 1 - index, 0);
        break;
      case "loopReverse":
        index = count - 1 - index % count;
        break;
      case "pingpongReverse":
        index = n === 0 ? 0 : (index + count - 1) % n;
        if (index >= count) index = n - index;
        break;
    }
  }
  return Math.max(0, Math.min(count - 1, index));
}
function sequenceChangeTimes(keys, to) {
  const out = [];
  let delay = 0;
  keys.forEach((k, i) => {
    const t0 = time(k);
    delay = num3(k.delay, delay);
    out.push(t0);
    if ((k.mode ?? "hold") === "hold" || !(delay > 0)) return;
    const end = i + 1 < keys.length ? time(keys[i + 1]) : to;
    for (let n = 1; t0 + n * delay < end - 1e-9; n++) out.push(t0 + n * delay);
  });
  return out;
}
function ikKeyState(k, ik) {
  const softness = Math.max(0, num3(k.softness, 0));
  return { mix: num3(k.mix, 1), softness, bendPositive: k.bendPositive ?? true, stretch: effectiveStretch(ik, k.stretch ?? false, softness) };
}
function effectiveStretch(ik, stretch, softness) {
  return stretch && !(ik.bones.length === 2 && softness > 0);
}
function variantMatches(v, ik, s) {
  const twoBone = ik.bones.length === 2;
  return v.stretch === s.stretch && (!twoBone || v.bendPositive === s.bendPositive && Math.abs(v.softness - s.softness) < 1e-6);
}
var SOFT_STEP_PX = 2;
var SOFT_STEP_REL = 0.2;
function softnessGrid(ik, lo, hi) {
  const out = [];
  if (!(hi - lo > 1e-9) || !(ik.softnessFactor > 0)) return out;
  const abs = SOFT_STEP_PX / ik.softnessFactor;
  for (let v = 0; v < hi - 1e-9; v += Math.max(abs, v * SOFT_STEP_REL)) if (v > lo + 1e-9) out.push(v);
  return out;
}
function planIkVariants(ctx) {
  const softStretch = /* @__PURE__ */ new Set();
  const add = (ik, state) => {
    if (ik.variants.some((v) => variantMatches(v, ik, state))) return;
    ik.variants.push({
      id: "",
      softness: ik.bones.length === 2 ? state.softness : ik.softness,
      bendPositive: ik.bones.length === 2 ? state.bendPositive : ik.bendPositive,
      stretch: state.stretch,
      base: false
    });
  };
  for (const pass of [1, 2]) {
    for (const [animName, anim] of Object.entries(ctx.json.animations ?? {})) {
      for (const [name, keys] of Object.entries(anim.ik ?? {})) {
        const ik = ctx.ikByName.get(name);
        if (!ik || !Array.isArray(keys)) continue;
        keys.forEach((k, n) => {
          const s = ikKeyState(k, ik);
          if (pass === 1) {
            if (k.stretch && !s.stretch) softStretch.add(ik);
            if (k.compress) {
              ctx.report.warn("spine-ik-compress", '"compress" is not supported by Rev2D IK; ignored', `animations.${animName}.ik.${name}[${n}]`);
            }
            add(ik, s);
            return;
          }
          const prev = n > 0 ? keys[n - 1] : void 0;
          if (!prev || ik.bones.length !== 2 || prev.curve === "stepped") return;
          const p = ikKeyState(prev, ik);
          if (p.bendPositive !== s.bendPositive || p.stretch !== s.stretch) return;
          const group = ik.variants.filter((v) => v.bendPositive === s.bendPositive && v.stretch === s.stretch).map((v) => v.softness);
          for (const soft of softnessGrid(ik, Math.min(p.softness, s.softness), Math.max(p.softness, s.softness))) {
            const gap = Math.max(SOFT_STEP_PX / ik.softnessFactor, soft * SOFT_STEP_REL) / 2;
            if (group.some((g) => Math.abs(g - soft) < gap)) continue;
            add(ik, { ...s, softness: soft });
            group.push(soft);
          }
        });
      }
    }
  }
  for (const ik of softStretch) {
    ctx.report.info(
      "spine-ik-soft-stretch",
      "animations turn on stretch together with softness; Spine's two-bone IK never stretches while softness is on (the softened target stays within reach), so those keys are imported without stretch",
      `ik "${ik.name}"`
    );
  }
  for (const ik of ctx.ik) {
    if (ik.variants.length === 1) continue;
    const base = ik.variants[0];
    for (const v of ik.variants) {
      if (v.base) continue;
      const parts = [];
      if (v.softness !== base.softness) parts.push(`s${fmt2(v.softness * ik.softnessFactor).replace(".", "_")}`);
      if (v.bendPositive !== base.bendPositive) parts.push("flip");
      if (v.stretch !== base.stretch) parts.push(v.stretch ? "stretch" : "nostretch");
      v.id = ctx.ikIds.allocate(`${base.id}__${parts.join("_") || "v"}`);
    }
    ik.variants.sort((a, b) => Number(a.bendPositive) - Number(b.bendPositive) || Number(a.stretch) - Number(b.stretch) || a.softness - b.softness);
    const list = ik.variants.map((v) => `${v.id} (softness ${fmt2(v.softness * ik.softnessFactor)} px${ik.bones.length === 2 ? `, bend ${v.bendPositive === base.bendPositive ? "as setup" : "flipped"}` : ""}${v.stretch ? ", stretch" : ""})`);
    const shown2 = list.length > 8 ? `${list.slice(0, 8).join("; ")}; ... (+${list.length - 8})` : list.join("; ");
    ctx.report.info(
      "spine-ik-variants",
      `animations change softness, bend direction or stretch, which Rev2D cannot animate: the constraint is split into ${ik.variants.length} variants whose mixes the animations drive: ${shown2}`,
      `ik "${ik.name}"`,
      "blended softness values are sampled at 30 fps; edit the variants together (same bones and target)"
    );
  }
}
function convertAnimations(ctx) {
  const out = [];
  for (const [name, anim] of Object.entries(ctx.json.animations ?? {})) {
    if (!anim || typeof anim !== "object") continue;
    const id = ctx.animationIds.allocate(name);
    if (id !== name) ctx.report.info("spine-id-renamed", `animation "${name}" is "${id}" in Rev2D`, `animations.${name}`);
    const conv = new AnimationConverter(ctx, name, anim);
    out.push({ name, anim, json: conv.convert(id) });
  }
  return out;
}
function evalSpineChannel(keys, get, channel, legacy, unwrap2, t) {
  if (!keys?.length || t < time(keys[0])) return void 0;
  const values = keys.map(get);
  if (unwrap2) for (let i2 = 1; i2 < values.length; i2++) values[i2] = values[i2 - 1] + wrap180(values[i2] - values[i2 - 1]);
  let i = 0;
  while (i + 1 < keys.length && time(keys[i + 1]) <= t) i++;
  if (i + 1 >= keys.length) return values[i];
  const t0 = time(keys[i]);
  const t1 = time(keys[i + 1]);
  const curve = readSegmentCurve(keys[i], channel, [t0, values[i], t1, values[i + 1]], legacy);
  return evalSegment(t0, values[i], curve, t1, values[i + 1], t);
}
function lastKeyTime(v) {
  if (Array.isArray(v)) {
    let m = 0;
    for (const x of v) if (x && typeof x === "object") m = Math.max(m, lastKeyTime(x));
    return m;
  }
  if (v && typeof v === "object") {
    let m = typeof v.time === "number" ? v.time : 0;
    for (const [k, x] of Object.entries(v)) if (k !== "vertices" && k !== "curve" && x && typeof x === "object") m = Math.max(m, lastKeyTime(x));
    return m;
  }
  return 0;
}
var AnimationConverter = class {
  constructor(ctx, name, anim) {
    this.ctx = ctx;
    this.name = name;
    this.anim = anim;
    this.duration = Math.max(1 / 30, lastKeyTime(anim));
  }
  ctx;
  name;
  anim;
  tracks = [];
  events = [];
  /** Opacity tracks of image sequence frames (ignored when deciding whether the animation loops). */
  flipbook = /* @__PURE__ */ new Set();
  duration;
  where(...path3) {
    return [`animations.${this.name}`, ...path3].join(".");
  }
  convert(id) {
    this.bones();
    this.bakedTransforms();
    this.slots();
    this.deforms();
    this.drawOrder();
    this.ikTimelines();
    this.otherTimelines();
    this.eventKeys();
    const ctx = this.ctx;
    ctx.report.count("tracks", this.tracks.length);
    ctx.report.count("keys", this.tracks.reduce((n, t) => n + t.keys.length, 0));
    const loop = this.tracks.every((tr) => this.flipbook.has(tr.target) || cyclic(tr.target, tr.keys[0].v, tr.keys[tr.keys.length - 1].v));
    if (!loop) {
      ctx.report.info(
        "spine-animation-once",
        'the animation ends in a different pose than it starts, so it is imported with "loop": false',
        `animations.${this.name}`,
        'set "loop": true on the Rev2D animation to play it as a cycle'
      );
    }
    const anim = { id, duration: this.duration, loop, tracks: this.tracks };
    if (this.events.length) anim.events = this.events;
    return anim;
  }
  /** Add a track unless it never leaves the setup value. */
  add(target, keys, setup, same = (a, b) => a === b) {
    if (!keys.length) return;
    if (keys.every((k) => same(k.v, setup))) return;
    this.tracks.push({ target, keys });
  }
  // --------------------------------------------------------------------------- channels
  /** Scalar channel of Spine keys: values via `get`, curve channel `ch`. */
  channel(keys, get, ch, unwrap2 = false) {
    const times = keys.map(time);
    const values = keys.map(get);
    if (unwrap2) for (let i = 1; i < values.length; i++) values[i] = values[i - 1] + wrap180(values[i] - values[i - 1]);
    return keys.map((k, i) => ({
      t: times[i],
      v: values[i],
      curve: i + 1 < keys.length ? readSegmentCurve(k, ch, [times[i], values[i], times[i + 1], values[i + 1]], this.ctx.legacy) : "linear"
    }));
  }
  /** Rev2D keys of a scalar channel through the affine map `map`, with a stepped setup key before the first key. */
  scalarKeys(ch, map, setup) {
    const { keys, split } = channelToKeys(ch);
    if (split) this.ctx.report.count("splitCurveKeys", split);
    const out = keys.map((k) => k.ease === void 0 ? { t: k.t, v: map(k.v) } : { t: k.t, v: map(k.v), ease: k.ease });
    return withSetupStart(out, setup);
  }
  // --------------------------------------------------------------------------- bones
  bones() {
    const ctx = this.ctx;
    const S = ctx.scale;
    for (const [boneName, tls] of Object.entries(this.anim.bones ?? {})) {
      const bone = ctx.boneByName.get(boneName);
      if (!bone) {
        ctx.report.warn("spine-timeline-target-missing", `bone "${boneName}" does not exist; its timelines are skipped`, this.where("bones", boneName));
        continue;
      }
      const r = bone.rev;
      const pair = bone.shearPair;
      const dynamic = !!pair && pairDynamic(tls);
      const target = (prop) => `bone:${pair && (prop === "x" || prop === "y" || prop === "rotation") ? pair.outerId : bone.id}.${prop}`;
      const near = (a, b) => Math.abs(a - b) < 1e-9;
      for (const [type, keys] of Object.entries(tls)) {
        if (!Array.isArray(keys) || keys.length === 0) continue;
        const where = this.where("bones", boneName, type);
        if (pair && ["rotate", "scale", "scalex", "scaley", "shear", "shearx", "sheary"].includes(type) && (dynamic || type !== "rotate")) continue;
        switch (type) {
          case "rotate": {
            const ch = this.channel(keys, (k) => num3(k.value ?? k.angle, 0), 0, ctx.legacy);
            const offset = pair ? pair.phi : 0;
            this.add(target("rotation"), this.scalarKeys(ch, (v) => r.rotation - v + offset, r.rotation + offset), r.rotation + offset, near);
            break;
          }
          case "translate":
          case "translatex":
          case "translatey": {
            const bake = this.bakeOf(bone);
            if (bake && this.bakeSampled(bake)) break;
            const f = bake ? 1 - bake.mix : 1;
            const xy = type === "translate";
            if (xy || type === "translatex") {
              const ch = this.channel(keys, (k) => num3(xy ? k.x : k.value, 0), 0);
              this.add(target("x"), this.scalarKeys(ch, (v) => r.x + S * f * v, r.x), r.x, near);
            }
            if (xy || type === "translatey") {
              const ch = this.channel(keys, (k) => num3(xy ? k.y : k.value, 0), xy ? 1 : 0);
              this.add(target("y"), this.scalarKeys(ch, (v) => r.y - S * f * v, r.y), r.y, near);
            }
            break;
          }
          case "scale":
          case "scalex":
          case "scaley": {
            const xy = type === "scale";
            if (xy || type === "scalex") {
              const ch = this.channel(keys, (k) => num3(xy ? k.x : k.value, 1), 0);
              this.add(target("scaleX"), this.scalarKeys(ch, (v) => r.scaleX * v, r.scaleX), r.scaleX, near);
            }
            if (xy || type === "scaley") {
              const ch = this.channel(keys, (k) => num3(xy ? k.y : k.value, 1), xy ? 1 : 0);
              this.add(target("scaleY"), this.scalarKeys(ch, (v) => r.scaleY * v, r.scaleY), r.scaleY, near);
            }
            break;
          }
          case "shear":
          case "shearx":
          case "sheary": {
            const values = keys.flatMap((k) => type === "shear" ? [num3(k.x, 0), num3(k.y, 0)] : [num3(k.value, 0)]);
            if (values.some((v) => v !== 0)) {
              ctx.report.warn("spine-timeline-shear", "shear timeline skipped (Rev2D bones cannot shear)", where, "replace the shear with rotation / scale keys in Spine");
            }
            break;
          }
          case "inherit":
            break;
          default:
            ctx.report.warn("spine-timeline-unknown", `unknown bone timeline "${type}" skipped`, where);
        }
      }
      if (dynamic) this.samplePair(bone, tls);
    }
  }
  /**
   * Shear pair whose scale or shear is animated: sample the local transform (Spine's channels, exact
   * curves) and split every sample into outer rotation, outer scale and inner rotation (continuous SVD),
   * at the key times and 30 fps, refined where linear interpolation deviates.
   */
  samplePair(bone, tl) {
    const pair = bone.shearPair;
    const n = bone.node;
    const legacy = this.ctx.legacy;
    const linear = (t) => {
      const rot = evalSpineChannel(tl.rotate, (k) => num3(k.value ?? k.angle, 0), 0, legacy, legacy, t) ?? 0;
      const sx = tl.scale?.length ? evalSpineChannel(tl.scale, (k) => num3(k.x, 1), 0, legacy, false, t) : evalSpineChannel(tl.scalex, (k) => num3(k.value, 1), 0, legacy, false, t);
      const sy = tl.scale?.length ? evalSpineChannel(tl.scale, (k) => num3(k.y, 1), 1, legacy, false, t) : evalSpineChannel(tl.scaley, (k) => num3(k.value, 1), 0, legacy, false, t);
      const hx = tl.shear?.length ? evalSpineChannel(tl.shear, (k) => num3(k.x, 0), 0, legacy, false, t) : evalSpineChannel(tl.shearx, (k) => num3(k.value, 0), 0, legacy, false, t);
      const hy = tl.shear?.length ? evalSpineChannel(tl.shear, (k) => num3(k.y, 0), 1, legacy, false, t) : evalSpineChannel(tl.sheary, (k) => num3(k.value, 0), 0, legacy, false, t);
      const m = spineLocalMatrix({ x: 0, y: 0, rotation: n.rotation + rot, scaleX: n.scaleX * (sx ?? 1), scaleY: n.scaleY * (sy ?? 1), shearX: n.shearX + (hx ?? 0), shearY: n.shearY + (hy ?? 0) });
      return mul2(fix, [m[0], -m[1], -m[2], m[3]]);
    };
    const setupSpine = spineLocalMatrix({ x: 0, y: 0, rotation: n.rotation, scaleX: n.scaleX, scaleY: n.scaleY, shearX: n.shearX, shearY: n.shearY });
    const rev = revLocalMatrix(bone);
    const fix = mul2([rev[0], rev[1], rev[2], rev[3]], inv2([setupSpine[0], -setupSpine[1], -setupSpine[2], setupSpine[3]]));
    const setup = { phi: bone.rev.rotation + pair.phi, sx: pair.sx, sy: pair.sy, theta: pair.theta };
    const times = [];
    for (const keys of [tl.rotate, tl.scale, tl.scalex, tl.scaley, tl.shear, tl.shearx, tl.sheary]) {
      (keys ?? []).forEach((k, i, all) => {
        times.push(time(k));
        if (k.curve === "stepped" && all[i + 1]) times.push(time(all[i + 1]) - MIN_KEY_GAP);
      });
    }
    const grid = sampleTimes(0, this.duration, times);
    const samples = [];
    let prev = setup;
    for (const t of grid) {
      prev = svd2Near(linear(t), prev);
      samples.push({ t, ...prev });
    }
    const out = [];
    const rec = (a, b, depth) => {
      if (depth > 5 || b.t - a.t < 2 / 480) return;
      const tm = (a.t + b.t) / 2;
      const m = { t: tm, ...svd2Near(linear(tm), a) };
      const off = (k) => Math.abs(m[k] - (a[k] + b[k]) / 2);
      if (off("phi") <= 0.05 && off("theta") <= 0.05 && off("sx") <= 5e-4 && off("sy") <= 5e-4) return;
      rec(a, m, depth + 1);
      out.push(m);
      rec(m, b, depth + 1);
    };
    samples.forEach((s, i) => {
      if (i > 0) rec(samples[i - 1], s, 0);
      out.push(s);
    });
    const put = (target, get, setupValue, tol) => {
      const keys = simplifyLinear(
        out.map((s) => ({ t: s.t, v: clean2(get(s)) })),
        tol
      );
      this.add(target, keys, setupValue, (a, b) => Math.abs(a - b) <= tol);
    };
    put(`bone:${pair.outerId}.rotation`, (s) => s.phi, setup.phi, 5e-3);
    put(`bone:${pair.outerId}.scaleX`, (s) => s.sx, setup.sx, 1e-5);
    put(`bone:${pair.outerId}.scaleY`, (s) => s.sy, setup.sy, 1e-5);
    put(`bone:${bone.id}.rotation`, (s) => s.theta, setup.theta, 5e-3);
    this.ctx.report.count("sampledShearTracks");
  }
  // --------------------------------------------------------------------------- baked transform constraints
  bakeOf(bone) {
    return this.ctx.transformBakes.find((b) => b.bone.name === bone.name);
  }
  /** The bake needs sampling in this animation: its target or its mix is animated. */
  bakeSampled(bake) {
    const tl = this.anim.bones?.[bake.target.name];
    return tl !== void 0 && Object.values(tl).some((k) => Array.isArray(k) && k.length > 0) || (this.anim.transform?.[bake.name]?.length ?? 0) > 0;
  }
  /** Sampled translation of bones whose transform constraint target (or mix) is animated. */
  bakedTransforms() {
    const ctx = this.ctx;
    const S = ctx.scale;
    for (const bake of ctx.transformBakes) {
      if (!this.bakeSampled(bake)) continue;
      const B = this.anim.bones?.[bake.bone.name] ?? {};
      const T = this.anim.bones?.[bake.target.name] ?? {};
      const xy = (keys, field, single, def) => keys?.length ? this.channel(keys, (k) => num3(single ? k.value : k[field], def), single || field === "x" ? 0 : 1, false) : void 0;
      const pick = (both, one, field, def) => both?.length ? xy(both, field, false, def) : xy(one, field, true, def);
      const ch = {
        bx: pick(B.translate, B.translatex, "x", 0),
        by: pick(B.translate, B.translatey, "y", 0),
        tx: pick(T.translate, T.translatex, "x", 0),
        ty: pick(T.translate, T.translatey, "y", 0),
        tsx: pick(T.scale, T.scalex, "x", 1),
        tsy: pick(T.scale, T.scaley, "y", 1),
        thx: pick(T.shear, T.shearx, "x", 0),
        thy: pick(T.shear, T.sheary, "y", 0),
        tr: T.rotate?.length ? this.channel(T.rotate, (k) => num3(k.value ?? k.angle, 0), 0, ctx.legacy) : void 0,
        mix: this.anim.transform?.[bake.name]?.length ? this.channel(this.anim.transform[bake.name], (k) => translateOnlyMix(k) ?? bake.mix, ctx.legacy ? 0 : 1) : void 0
      };
      const at = (c, t, before) => c && t >= c[0].t ? channelValue(c, t) : before;
      const keyTimes = Object.values(ch).flatMap((c) => c ? c.flatMap((k, i) => k.curve === "stepped" && c[i + 1] ? [k.t, c[i + 1].t - MIN_KEY_GAP] : [k.t]) : []);
      const ts = sampleTimes(0, this.duration, keyTimes);
      const n = bake.target.node;
      const bone = bake.bone;
      const valueAt2 = (t) => {
        const lt = spineLocalMatrix({
          x: n.x + at(ch.tx, t, 0),
          y: n.y + at(ch.ty, t, 0),
          rotation: n.rotation + at(ch.tr, t, 0),
          scaleX: n.scaleX * at(ch.tsx, t, 1),
          scaleY: n.scaleY * at(ch.tsy, t, 1),
          shearX: n.shearX + at(ch.thx, t, 0),
          shearY: n.shearY + at(ch.thy, t, 0)
        });
        const px4 = lt[0] * bake.offsetX + lt[2] * bake.offsetY + lt[4];
        const py = lt[1] * bake.offsetX + lt[3] * bake.offsetY + lt[5];
        const m = at(ch.mix, t, bake.mix);
        const bx = bake.rawX + at(ch.bx, t, 0);
        const by = bake.rawY + at(ch.by, t, 0);
        return { t, x: bone.rev.x + S * (bx + m * (px4 - bx) - bone.node.x), y: bone.rev.y - S * (by + m * (py - by) - bone.node.y) };
      };
      const base = ts.map(valueAt2);
      const samples = [];
      const refine2 = (a, b) => {
        if (b.t - a.t < BAKE_MIN_DT) return;
        const m = valueAt2((a.t + b.t) / 2);
        if (Math.abs(m.x - (a.x + b.x) / 2) <= BAKE_REFINE_PX && Math.abs(m.y - (a.y + b.y) / 2) <= BAKE_REFINE_PX) return;
        refine2(a, m);
        samples.push(m);
        refine2(m, b);
      };
      base.forEach((s, i) => {
        if (i > 0) refine2(base[i - 1], s);
        samples.push(s);
      });
      const xs = samples.map((s) => ({ t: s.t, v: s.x }));
      const ys = samples.map((s) => ({ t: s.t, v: s.y }));
      const near = (a, b) => Math.abs(a - b) < 1e-6;
      const id = bone.shearPair?.outerId ?? bone.id;
      this.add(`bone:${id}.x`, simplifyLinear(xs), bone.rev.x, near);
      this.add(`bone:${id}.y`, simplifyLinear(ys), bone.rev.y, near);
      ctx.report.count("sampledTransformBakes");
    }
  }
  // --------------------------------------------------------------------------- slots
  slots() {
    const ctx = this.ctx;
    for (const [slotName, tls] of Object.entries(this.anim.slots ?? {})) {
      const slot = ctx.slotByName.get(slotName);
      if (!slot) {
        ctx.report.warn("spine-timeline-target-missing", `slot "${slotName}" does not exist; its timelines are skipped`, this.where("slots", slotName));
        continue;
      }
      for (const type of Object.keys(tls)) {
        if (!["attachment", "rgba", "rgb", "alpha", "rgba2", "rgb2", "color", "twoColor", "sequence"].includes(type)) {
          ctx.report.warn("spine-timeline-unknown", `unknown slot timeline "${type}" skipped`, this.where("slots", slotName, type));
        }
      }
      const color2 = this.slotColorChannels(slot, tls);
      this.slotAttachments(slot, tls);
      if (color2) this.slotColors(slot, color2);
    }
    for (const slot of ctx.slots) {
      if (this.anim.slots?.[slot.name]) continue;
      if (slot.parts.some((p) => this.sequenceKeys(p)?.length)) this.slotAttachments(slot, void 0);
    }
    this.checkSequenceTimelines();
  }
  /** The sequence timeline driving an image-sequence part in this animation. */
  sequenceKeys(p) {
    if (!p.sequence) return void 0;
    const { skin, attachment } = p.sequence.timeline;
    const keys = this.anim.attachments?.[skin]?.[p.slot.name]?.[attachment]?.sequence;
    return keys?.length ? keys : void 0;
  }
  /** Report sequence timelines that drive no imported image sequence. */
  checkSequenceTimelines() {
    const ctx = this.ctx;
    for (const [skin, slots] of Object.entries(this.anim.attachments ?? {})) {
      for (const [slotName, atts] of Object.entries(slots ?? {})) {
        for (const [att, tls] of Object.entries(atts ?? {})) {
          if (!tls?.sequence?.length) continue;
          const where = this.where("attachments", skin, slotName, att, "sequence");
          const slot = ctx.slotByName.get(slotName);
          const driven = slot?.parts.some((p) => p.sequence && p.sequence.timeline.skin === skin && p.sequence.timeline.attachment === att);
          if (driven) continue;
          if (!ctx.skinChain.includes(skin)) ctx.report.info("spine-timeline-skin-not-imported", `sequence timeline of skin "${skin}" skipped (skin not imported)`, where);
          else ctx.report.warn("spine-timeline-target-missing", `sequence timeline for "${att}" in slot "${slotName}", which has no imported image sequence; skipped`, where);
        }
      }
    }
  }
  /** rgb / alpha channels of a slot's color timelines (unset channels = not animated). */
  slotColorChannels(slot, tls) {
    const ctx = this.ctx;
    const where = (type) => this.where("slots", slot.name, type);
    const parse = (hex, fallback, type) => {
      const c = parseSpineColor(hex);
      if (!c && hex !== void 0) ctx.report.warn("spine-color-invalid", `invalid color "${hex}"`, where(type));
      return c ?? fallback;
    };
    const setup = slot.color;
    let rgb;
    let alpha;
    const rgbaFrom = (keys, type, field, hasAlpha) => {
      const colors = new Map(keys.map((k) => [k, parse(k[field], [setup[0], setup[1], setup[2], setup[3]], type)]));
      rgb = [0, 1, 2].map((c) => this.channel(keys, (k) => colors.get(k)[c], c));
      if (hasAlpha) alpha = this.channel(keys, (k) => colors.get(k)[3], 3);
    };
    if (tls.rgba?.length) rgbaFrom(tls.rgba, "rgba", "color", true);
    if (tls.color?.length) rgbaFrom(tls.color, "color", "color", true);
    if (tls.rgb?.length) rgbaFrom(tls.rgb, "rgb", "color", false);
    for (const [type, keys] of [["rgba2", tls.rgba2], ["rgb2", tls.rgb2], ["twoColor", tls.twoColor]]) {
      if (!keys?.length) continue;
      rgbaFrom(keys, type, "light", type !== "rgb2");
      ctx.report.warn("spine-dark-color", "two-color tint timeline: only the light color is imported", where(type), "bake the dark tint into the texture");
    }
    if (tls.alpha?.length) alpha = this.channel(tls.alpha, (k) => num3(k.value, setup[3]), 0);
    if (!rgb && !alpha) return null;
    return { rgb, alpha };
  }
  /**
   * Which part of the slot is shown: the attachment timeline picks the attachment, the sequence
   * timelines of image sequences pick the frame. Each part gets stepped opacity keys (or, for a
   * clipping attachment, its polygon switches between the clip outline and an open polygon).
   */
  slotAttachments(slot, tls) {
    const keys = tls?.attachment ?? [];
    const sequenced = slot.parts.filter((p) => this.sequenceKeys(p));
    if (!keys.length && !sequenced.length) return;
    const known = new Set(slot.parts.map((p) => p.attachmentName));
    keys.forEach((k, n) => {
      if (k.name && !known.has(k.name)) {
        this.ctx.report.warn("spine-attachment-missing", `attachment "${k.name}" is not in the imported skin; the slot shows nothing there`, this.where("slots", slot.name, "attachment", n));
      }
    });
    const shown2 = (t) => {
      let name = slot.setupAttachment;
      if (keys.length && t >= time(keys[0])) {
        for (const k of keys) if (time(k) <= t) name = k.name ?? null;
      }
      return name;
    };
    const frameOf = (p, t) => p.sequence ? sequenceFrameAt(this.sequenceKeys(p), p.sequence.count, p.sequence.setup, t) : 0;
    const visibleAt = (p, t) => shown2(t) === p.attachmentName && (!p.sequence || frameOf(p, t) === p.sequence.index);
    const changes = /* @__PURE__ */ new Set([0, ...keys.map(time)]);
    for (const p of sequenced) for (const t of sequenceChangeTimes(this.sequenceKeys(p), this.duration)) changes.add(t);
    const times = [...changes].filter((t) => t <= this.duration + 1e-9).sort((a, b) => a - b);
    const setupVisible = (p) => slot.setupAttachment === p.attachmentName && (!p.sequence || p.sequence.index === p.sequence.setup);
    for (const p of slot.parts) {
      if (p.kind === "clipping") {
        if (!p.clip?.toggled || !keys.length) continue;
        const clip = p.clip;
        const setup2 = slot.setupAttachment === p.attachmentName ? clip.real : clip.open;
        const out2 = [];
        for (const k of keys) {
          const v = k.name === p.attachmentName ? clip.real : clip.open;
          if (out2.length && out2[out2.length - 1].v === v) continue;
          out2.push({ t: time(k), v, ease: "step" });
        }
        this.add(`part:${p.id}.shape.points`, withSetupStart(out2, setup2), setup2);
        continue;
      }
      const on = slot.alphaInTint ? 1 : slot.color[3] * p.color[3];
      const setup = setupVisible(p) ? on : 0;
      const out = [];
      for (const t of times) {
        const v = visibleAt(p, t) ? on : 0;
        if (out.length && out[out.length - 1].v === v) continue;
        out.push({ t, v, ease: "step" });
      }
      this.add(`part:${p.id}.opacity`, out, setup);
      if (p.sequence && this.sequenceKeys(p)) this.flipbook.add(`part:${p.id}.opacity`);
    }
    if (sequenced.length) this.ctx.report.count("sequenceTimelines");
  }
  slotColors(slot, color2) {
    const setup = slot.color;
    for (const p of slot.parts) {
      if (p.kind === "clipping") continue;
      const ac = p.color;
      if (slot.alphaInTint) {
        const constant2 = (v, like2) => like2.map((k) => ({ t: k.t, v, curve: "linear" }));
        const like = color2.rgb?.[0] ?? color2.alpha;
        const channels = [
          color2.rgb?.[0] ?? constant2(setup[0], like),
          color2.rgb?.[1] ?? constant2(setup[1], like),
          color2.rgb?.[2] ?? constant2(setup[2], like),
          color2.alpha ?? constant2(setup[3], like)
        ];
        const tint = this.colorKeys(channels, [ac[0], ac[1], ac[2], ac[3]], slot);
        const setupTint = toCssColor([setup[0] * ac[0], setup[1] * ac[1], setup[2] * ac[2], setup[3] * ac[3]], true);
        this.add(`part:${p.id}.tint`, withSetupStart(tint, setupTint), setupTint);
        continue;
      }
      if (color2.rgb) {
        const tint = this.colorKeys(color2.rgb, [ac[0], ac[1], ac[2]], slot);
        const setupTint = toCssColor([setup[0] * ac[0], setup[1] * ac[1], setup[2] * ac[2], 1], false);
        this.add(`part:${p.id}.tint`, withSetupStart(tint, setupTint), setupTint);
      }
      if (color2.alpha && slot.setupAttachment === p.attachmentName && (!p.sequence || p.sequence.index === p.sequence.setup)) {
        const setupOpacity = setup[3] * ac[3];
        const keys = this.scalarKeys(color2.alpha, (v) => v * ac[3], setupOpacity);
        this.add(`part:${p.id}.opacity`, keys, setupOpacity, (a, b) => Math.abs(a - b) < 1e-9);
      }
    }
  }
  /**
   * Color keys from 3 (rgb) or 4 (rgba) channels multiplied by `factor`. Channels of one Spine
   * timeline share key times; per-channel curves that agree become one ease, others are sampled.
   */
  colorKeys(channels, factor, slot) {
    const withAlpha = channels.length === 4;
    const toColor = (vals) => toCssColor([vals[0] * factor[0], vals[1] * factor[1], vals[2] * factor[2], withAlpha ? vals[3] * factor[3] : 1], withAlpha);
    const times = channels[0].map((k) => k.t);
    const aligned = channels.every((ch) => ch.length === times.length && ch.every((k, i) => Math.abs(k.t - times[i]) < 1e-9));
    const out = [];
    if (!aligned) {
      const all = [...new Set(channels.flatMap((ch) => ch.map((k) => k.t)))].sort((a, b) => a - b);
      const ts = sampleTimes(all[0], all[all.length - 1], all);
      for (const t of ts) out.push({ t, v: toColor(channels.map((ch) => channelValue(ch, t))) });
      this.ctx.report.info("spine-color-sampled", `color and alpha timelines with different key times were sampled at ${SAMPLE_FPS} fps`, this.where("slots", slot.name));
      return out;
    }
    let sampled = false;
    for (let i = 0; i < times.length; i++) {
      const vals = channels.map((ch) => ch[i].v);
      if (i + 1 === times.length) {
        out.push({ t: times[i], v: toColor(vals) });
        break;
      }
      const t0 = times[i];
      const t1 = times[i + 1];
      const curves = channels.map((ch) => ch[i].curve);
      const ease = sharedEase(channels, i, curves);
      if (ease !== null) {
        out.push(ease === void 0 ? { t: t0, v: toColor(vals) } : { t: t0, v: toColor(vals), ease });
        continue;
      }
      sampled = true;
      const n = Math.max(4, Math.ceil((t1 - t0) * SAMPLE_FPS));
      for (let j = 0; j < n; j++) {
        const t = t0 + (t1 - t0) * j / n;
        out.push({ t, v: toColor(channels.map((ch) => evalSegment(t0, ch[i].v, ch[i].curve, t1, ch[i + 1].v, t))) });
      }
    }
    if (sampled) {
      this.ctx.report.info(
        "spine-color-curve-sampled",
        "color channels with different curves were sampled (Rev2D uses one ease per color key)",
        this.where("slots", slot.name)
      );
    }
    return out;
  }
  // --------------------------------------------------------------------------- deform
  deforms() {
    const ctx = this.ctx;
    const entries = [];
    for (const [skin, slots] of Object.entries(this.anim.attachments ?? {})) {
      for (const [slot, atts] of Object.entries(slots ?? {})) {
        for (const [att, tls] of Object.entries(atts ?? {})) {
          if (tls?.deform?.length) entries.push({ skin, slot, att, keys: tls.deform });
        }
      }
    }
    for (const src of [this.anim.deform, this.anim.ffd]) {
      for (const [skin, slots] of Object.entries(src ?? {})) {
        for (const [slot, atts] of Object.entries(slots ?? {})) for (const [att, keys] of Object.entries(atts ?? {})) if (keys?.length) entries.push({ skin, slot, att, keys });
      }
    }
    for (const e of entries) {
      const where = this.where("deform", e.skin, e.slot, e.att);
      const slot = ctx.slotByName.get(e.slot);
      const parts = slot?.parts.filter((p) => p.deformKey?.skin === e.skin && p.deformKey.attachment === e.att && p.source) ?? [];
      if (!parts.length) {
        if (!ctx.skinChain.includes(e.skin)) {
          ctx.report.info("spine-timeline-skin-not-imported", `deform timeline of skin "${e.skin}" skipped (skin not imported)`, where);
        } else {
          ctx.report.warn("spine-timeline-target-missing", `deform target "${e.att}" in slot "${e.slot}" was not imported; timeline skipped`, where);
        }
        continue;
      }
      for (const p of parts) this.deformTrack(p, e.keys, where);
    }
  }
  deformTrack(p, keys, where) {
    const src = p.source;
    if (p.clip?.toggled) {
      this.ctx.report.warn("spine-clipping-deform", "deform timeline of a clipping attachment that animations also show/hide: skipped", where);
      return;
    }
    const len2 = deformLength(src);
    const prop = p.kind === "clipping" ? "points" : "vertices";
    const setup = toCanvas(this.ctx, p.spineVertices);
    const out = [];
    let bad = false;
    keys.forEach((k, i) => {
      const deltas = new Float64Array(len2);
      const off = num3(k.offset, 0);
      const vals = Array.isArray(k.vertices) ? k.vertices : [];
      if (off + vals.length > len2) bad = true;
      for (let j = 0; j < vals.length && off + j < len2; j++) deltas[off + j] = vals[j];
      const verts = toCanvas(this.ctx, sourceVertices(src, deltas));
      const t0 = time(k);
      const next = keys[i + 1];
      if (!next) {
        out.push({ t: t0, v: verts });
        return;
      }
      const t1 = time(next);
      const ease = percentCurveToEase(t0, readSegmentCurve(k, 0, [t0, 0, t1, 1], this.ctx.legacy), t1);
      out.push(ease === void 0 ? { t: t0, v: verts } : { t: t0, v: verts, ease });
    });
    if (bad) this.ctx.report.warn("spine-deform-invalid", "deform key has more values than the attachment has vertices; extra values ignored", where);
    this.ctx.report.count("deformKeys", out.length);
    this.add(`part:${p.id}.shape.${prop}`, withSetupStart(out, setup), setup, sameNumbers);
  }
  // --------------------------------------------------------------------------- draw order
  drawOrder() {
    const keys = this.anim.drawOrder ?? this.anim.draworder;
    if (!keys?.length) return;
    const ctx = this.ctx;
    const n = ctx.slots.length;
    const positions = keys.map((k, i) => {
      const order = drawOrderFor(ctx, k, this.where("drawOrder", i));
      const pos = new Array(n);
      order.forEach((slotIndex, p) => pos[slotIndex] = p);
      return pos;
    });
    for (const slot of ctx.slots) {
      if (positions.every((pos) => pos[slot.index] === slot.index)) continue;
      for (const p of slot.parts) {
        const out = [];
        keys.forEach((k, i) => {
          const z3 = positions[i][slot.index];
          if (out.length && out[out.length - 1].v === z3) return;
          out.push({ t: time(k), v: z3, ease: "step" });
        });
        this.add(`part:${p.id}.z`, withSetupStart(out, slot.index), slot.index);
      }
    }
  }
  // --------------------------------------------------------------------------- IK
  ikTimelines() {
    const ctx = this.ctx;
    for (const [name, keys] of Object.entries(this.anim.ik ?? {})) {
      const ik = ctx.ikByName.get(name);
      if (!ik) {
        ctx.report.warn("spine-timeline-target-missing", `IK constraint "${name}" was not imported; timeline skipped`, this.where("ik", name));
        continue;
      }
      if (!Array.isArray(keys) || !keys.length) continue;
      const states = keys.map((k) => ikKeyState(k, ik));
      const mixCh = this.channel(keys, (k) => num3(k.mix, 1), 0);
      const variantOf = (s) => ik.variants.find((v) => variantMatches(v, ik, s));
      const first = variantOf(states[0]);
      const base = ik.variants.find((v) => v.base);
      const near = (a, b) => Math.abs(a - b) < 1e-9;
      if (states.every((s) => variantOf(s) === first)) {
        const setupMix = first.base ? ik.mix : 0;
        this.add(`ik:${first.id}.mix`, this.scalarKeys(mixCh, (v) => Math.min(1, Math.max(0, v)), setupMix), setupMix, near);
        if (!first.base) {
          const t0 = mixCh[0].t;
          const keysBase = t0 > 0 ? [{ t: 0, v: ik.mix, ease: "step" }, { t: t0, v: 0 }] : [{ t: 0, v: 0 }];
          this.add(`ik:${base.id}.mix`, keysBase, ik.mix, near);
        }
        continue;
      }
      this.sampledIk(ik, keys, states, mixCh);
    }
  }
  /** Several variants in one timeline: sample the mixes of every variant (see planIkVariants). */
  sampledIk(ik, keys, states, mixCh) {
    const times = keys.map(time);
    const softCh = this.channel(keys, (k) => Math.max(0, num3(k.softness, 0)), 1);
    const extra = [];
    times.forEach((t, i) => {
      if (i > 0 && t - MIN_KEY_GAP > times[i - 1]) extra.push(t - MIN_KEY_GAP);
    });
    if (times[0] > MIN_KEY_GAP) extra.push(times[0] - MIN_KEY_GAP);
    const stateAt = (t) => {
      if (t < times[0]) return { mix: ik.mix, softness: ik.softness, bendPositive: ik.bendPositive, stretch: ik.stretch };
      let i = times.length - 1;
      while (i > 0 && times[i] > t) i--;
      const state = { ...states[i], mix: channelValue(mixCh, t), softness: channelValue(softCh, t) };
      state.stretch = effectiveStretch(ik, keys[i].stretch ?? false, state.softness);
      return state;
    };
    const ts = sampleTimes(0, this.duration, [...times, ...extra]);
    const values = [...new Set(ik.variants.map((v) => v.softness))];
    const forced = /* @__PURE__ */ new Map();
    const after = [];
    for (let k = 0; k + 1 < ts.length; k++) {
      const a = stateAt(ts[k]);
      const b = stateAt(ts[k + 1]);
      if (a.bendPositive !== b.bendPositive || a.stretch !== b.stretch) continue;
      for (const v of values) {
        if ((a.softness - v) * (b.softness - v) >= 0) continue;
        let lo = ts[k];
        let hi = ts[k + 1];
        for (let n = 0; n < 40; n++) {
          const mid = (lo + hi) / 2;
          if ((stateAt(mid).softness - v) * (a.softness - v) > 0) lo = mid;
          else hi = mid;
        }
        forced.set(hi, { softness: v, above: a.softness > v });
        after.push(hi + MIN_KEY_GAP);
      }
    }
    const all = forced.size ? sampleTimes(0, this.duration, [...ts, ...forced.keys(), ...after]) : ts;
    const mixes = ik.variants.map(() => []);
    for (const t of all) {
      const f = forced.get(t);
      const m = f ? variantMixes(ik, { ...stateAt(t), softness: f.softness }, f.above) : variantMixes(ik, stateAt(t));
      m.forEach((v, j) => mixes[j].push({ t, v }));
    }
    ik.variants.forEach((v, j) => {
      const setup = v.base ? ik.mix : 0;
      this.add(`ik:${v.id}.mix`, simplifyLinear(mixes[j]), setup, (a, b) => Math.abs(a - b) < 1e-6);
    });
    this.ctx.report.count("sampledIkTimelines");
  }
  // --------------------------------------------------------------------------- the rest
  otherTimelines() {
    const ctx = this.ctx;
    for (const [kind, label] of [
      ["transform", "transform constraint"],
      ["path", "path constraint"],
      ["physics", "physics constraint"]
    ]) {
      for (const name of Object.keys(this.anim[kind] ?? {})) {
        if (kind === "transform" && ctx.transformBakes.some((b) => b.name === name)) continue;
        if (kind === "transform" && [...ctx.transformEmulated, ...ctx.transformInactive].some((i) => ctx.json.transform?.[i]?.name === name)) continue;
        ctx.report.warn(SKIPPED_TIMELINE[kind], `${label} timeline skipped (the constraint is not supported)`, this.where(kind, name));
      }
    }
    const known = /* @__PURE__ */ new Set(["bones", "slots", "ik", "transform", "path", "physics", "attachments", "deform", "ffd", "drawOrder", "draworder", "events"]);
    for (const key of Object.keys(this.anim)) {
      if (!known.has(key)) ctx.report.warn("spine-timeline-unknown", `unknown animation section "${key}" skipped`, this.where(key));
    }
  }
  eventKeys() {
    const ctx = this.ctx;
    (this.anim.events ?? []).forEach((k, i) => {
      if (typeof k?.name !== "string") return;
      const def = ctx.events[k.name];
      if (!def) ctx.report.warn("spine-event-unknown", `event "${k.name}" is not defined in the skeleton`, this.where("events", i));
      const data = {};
      const pick = (key) => {
        const v = k[key] ?? def?.[key];
        if (v !== void 0) data[key] = v;
      };
      pick("int");
      pick("float");
      pick("string");
      if (def?.audio) {
        data.audio = def.audio;
        pick("volume");
        pick("balance");
      }
      const ev = { t: time(k), name: k.name };
      if (Object.keys(data).length) ev.data = data;
      this.events.push(ev);
      ctx.report.count("events");
    });
  }
};
function pairDynamic(tl) {
  const ones = (keys, def) => (keys ?? []).some((k) => num3(k.x, def) !== def || num3(k.y, def) !== def || num3(k.value, def) !== def);
  return ones(tl.scale, 1) || ones(tl.scalex, 1) || ones(tl.scaley, 1) || ones(tl.shear, 0) || ones(tl.shearx, 0) || ones(tl.sheary, 0);
}
function mul2(m, n) {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]];
}
function inv2(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
}
function withSetupStart(keys, setup) {
  if (!keys.length || keys[0].t <= 0) return keys;
  return [{ t: 0, v: setup, ease: "step" }, ...keys];
}
function cyclic(target, a, b) {
  if (typeof a === "string" && typeof b === "string") {
    const ca = parseSpineColor(a);
    const cb = parseSpineColor(b);
    return !!ca && !!cb && ca.every((v, i) => Math.abs(v - cb[i]) <= 4 / 255 + 1e-9);
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
  if (typeof a !== "number" || typeof b !== "number") return a === b;
  const prop = target.slice(target.lastIndexOf(".") + 1);
  const tol = prop === "rotation" || prop === "x" || prop === "y" || prop === "length" ? 1 : prop === "z" ? 0 : 0.02;
  return Math.abs(a - b) <= tol + 1e-9;
}
function sameNumbers(a, b) {
  const x = a;
  const y = b;
  return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-6);
}
function channelValue(ch, t) {
  if (t <= ch[0].t) return ch[0].v;
  for (let i = 0; i + 1 < ch.length; i++) {
    if (t < ch[i + 1].t) return evalSegment(ch[i].t, ch[i].v, ch[i].curve, ch[i + 1].t, ch[i + 1].v, t);
  }
  return ch[ch.length - 1].v;
}
function sampleTimes(from, to, must) {
  const set = new Set(must.filter((t) => t >= from - 1e-9 && t <= to + 1e-9));
  const n = Math.max(1, Math.round((to - from) * SAMPLE_FPS));
  for (let i = 0; i <= n; i++) set.add(from + (to - from) * i / n);
  const sorted = [...set].sort((a, b) => a - b);
  const mustSet = new Set(must);
  const out = [];
  for (const t of sorted) {
    const last = out[out.length - 1];
    if (last !== void 0 && t - last < MIN_KEY_GAP / 2) {
      if (mustSet.has(t) && !mustSet.has(last)) out[out.length - 1] = t;
      continue;
    }
    out.push(t);
  }
  return out;
}
function simplifyLinear(keys, tol = 1e-5) {
  if (keys.length <= 2) return keys;
  const out = [keys[0]];
  for (let i = 1; i + 1 < keys.length; i++) {
    const a = out[out.length - 1];
    const b = keys[i];
    const c = keys[i + 1];
    const s = (b.t - a.t) / (c.t - a.t);
    const lin = a.v + s * (c.v - a.v);
    if (Math.abs(lin - b.v) > tol) out.push(b);
  }
  out.push(keys[keys.length - 1]);
  return out;
}
function sharedEase(channels, i, curves) {
  if (curves.every((c) => c === "stepped")) return "step";
  const spans = [];
  for (let c = 0; c < channels.length; c++) {
    const a = channels[c][i];
    const b = channels[c][i + 1];
    const span = Math.abs(b.v - a.v);
    const curve = curves[c];
    if (curve === "stepped") {
      if (span > 1e-9) return null;
      continue;
    }
    if (curve === "linear") {
      if (span > 1e-9) spans.push({ ease: "linear", span });
      continue;
    }
    const e = bezierToEase(a.t, a.v, curve, b.t, b.v);
    if (e === null) return null;
    if (span > 1e-9) spans.push({ ease: e, span });
  }
  if (!spans.length) return void 0;
  spans.sort((x, y) => y.span - x.span);
  const ref = easeFn(spans[0].ease);
  for (const s of spans.slice(1)) {
    const fn = easeFn(s.ease);
    for (let k = 1; k < 10; k++) {
      if (Math.abs(ref(k / 10) - fn(k / 10)) * s.span > COLOR_EASE_TOLERANCE) return null;
    }
  }
  return spans[0].ease === "linear" ? void 0 : spans[0].ease;
}
function drawOrderFor(ctx, key, where) {
  const n = ctx.slots.length;
  const identity2 = Array.from({ length: n }, (_, i) => i);
  const offsets = (key.offsets ?? []).map((o) => ({ slot: ctx.slotByName.get(o.slot), offset: num3(o.offset, 0), name: o.slot })).filter((o) => {
    if (!o.slot) ctx.report.warn("spine-timeline-target-missing", `draw order names unknown slot "${o.name}"`, where);
    return !!o.slot;
  }).sort((a, b) => a.slot.index - b.slot.index);
  if (!offsets.length) return identity2;
  const order = new Array(n).fill(-1);
  const unchanged = [];
  let original = 0;
  for (const o of offsets) {
    const index = o.slot.index;
    while (original < index) unchanged.push(original++);
    const target = original + o.offset;
    if (target < 0 || target >= n || order[target] !== -1) {
      ctx.report.warn("spine-draw-order-invalid", `offset ${o.offset} of slot "${o.name}" is out of range; draw order key ignored`, where);
      return identity2;
    }
    order[target] = original++;
  }
  while (original < n) unchanged.push(original++);
  for (let i = n - 1; i >= 0; i--) if (order[i] === -1) order[i] = unchanged.pop();
  return order;
}
function variantMixes(ik, s, above = false) {
  const out = ik.variants.map(() => 0);
  const twoBone = ik.bones.length === 2;
  const group = ik.variants.map((v, i) => ({ v, i })).filter(({ v }) => v.stretch === s.stretch && (!twoBone || v.bendPositive === s.bendPositive));
  if (!group.length) return out;
  const m = Math.min(1, Math.max(0, s.mix));
  if (!twoBone || group.length === 1) {
    out[group[0].i] = m;
    return out;
  }
  if (s.softness <= group[0].v.softness) {
    out[group[0].i] = m;
    return out;
  }
  let j = 0;
  while (j + 2 < group.length && group[j + 1].v.softness < s.softness) j++;
  if (above && group[j + 1].v.softness === s.softness && j + 2 < group.length) j++;
  const p = group[j];
  const q3 = group[j + 1];
  const f = Math.min(1, (s.softness - p.v.softness) / (q3.v.softness - p.v.softness));
  out[q3.i] = f * m;
  const denom = 1 - f * m;
  out[p.i] = denom > 1e-9 ? (1 - f) * m / denom : 1;
  return out;
}

// src/interop/spine/import-rules.ts
var ROT_KEEP = 0.01;
var SCALE_KEEP = 1e-4;
var POS_KEEP = 5e-3;
var ROT_REFINE = 0.05;
var SCALE_REFINE = 5e-4;
var POS_REFINE = 0.05;
var MIN_DT = 1 / 480;
var ROT_SIMPLIFY = 5e-3;
var SCALE_SIMPLIFY = 1e-5;
var POS_SIMPLIFY = 5e-3;
var SHEAR_DETACH = 0.5;
var SHEAR_WARN = 0.5;
var SETUP_EPS = 1e-7;
var CHANNELS2 = ["x", "y", "rotation", "scaleX", "scaleY"];
var planned = /* @__PURE__ */ new WeakMap();
function num4(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function time2(k) {
  return num4(k.time, 0);
}
function wrap1802(a) {
  let r = a % 360;
  if (r <= -180) r += 360;
  else if (r > 180) r -= 360;
  return r;
}
function wrapPi(r) {
  if (r > Math.PI) return r - 2 * Math.PI;
  if (r < -Math.PI) return r + 2 * Math.PI;
  return r;
}
function spineParent(ctx, b) {
  return b.node.parent >= 0 ? ctx.bones[b.node.parent] : null;
}
function isAncestor(ctx, a, b) {
  for (let p = spineParent(ctx, b); p; p = spineParent(ctx, p)) if (p === a) return true;
  return false;
}
function boneRig(ctx, inputs, animations, restRoots = false) {
  let bones = inputs.bones();
  if (restRoots) {
    const byId = new Map(ctx.bones.map((b) => [b.id, b]));
    bones = bones.map((j) => {
      const b = byId.get(j.id);
      const rest = b?.detachRest;
      if (!rest || !b.parent) return j;
      const { parent: _parent, ...rest0 } = j;
      void _parent;
      return { ...rest0, x: rest.x, y: rest.y, rotation: rest.rotation, scaleX: rest.scaleX, scaleY: rest.scaleY };
    });
  }
  const doc = {
    format: "rev2d",
    version: 1,
    meta: { name: "bones", width: 1, height: 1 },
    bones,
    ik: inputs.ik(),
    animations: animations.map((a) => ({
      id: a.id,
      duration: a.duration,
      loop: false,
      tracks: a.tracks.filter((t) => t.target.startsWith("bone:") || t.target.startsWith("ik:"))
    }))
  };
  return new Rig(ModelSchema.parse(doc));
}
function ikChainBones(ctx) {
  return new Set(ctx.ik.flatMap((k) => k.bones));
}
function toSpine(ctx, rev) {
  const S = ctx.scale;
  return multiply(multiply(invert(ctx.canvas), rev), [S, 0, 0, -S, 0, 0]);
}
function toRev(ctx, spine) {
  return rev2dWorldFromSpine(spine, ctx.canvas, ctx.scale);
}
function rebindDescendants(ctx, root) {
  const moved = /* @__PURE__ */ new Set([root]);
  for (const b of ctx.bones) {
    if (b === root || !b.parent || !moved.has(b.parent)) continue;
    b.revWorld = multiply(b.parent.revWorld, revLocalMatrix(b));
    b.spineWorld = toSpine(ctx, b.revWorld);
    moved.add(b);
  }
}
function inheritLabel(mode) {
  switch (mode) {
    case "onlyTranslation":
      return "its parent's rotation, scale or shear";
    case "noRotationOrReflection":
      return "its parent's rotation or reflection";
    case "noScale":
      return "its parent's scale";
    case "noScaleOrReflection":
      return "its parent's scale or reflection";
    default:
      return "everything";
  }
}
function skinActive(ctx, c) {
  if (!c.skin) return true;
  const skins = Array.isArray(ctx.json.skins) ? ctx.json.skins : [];
  return skins.some((s) => ctx.skinChain.includes(s.name) && (s.transform ?? []).includes(c.name));
}
function planRules(ctx) {
  const inIk = ikChainBones(ctx);
  const animations = Object.values(ctx.json.animations ?? {});
  const rules = [];
  const ikInherit = [];
  for (const b of ctx.bones) {
    if (!b.parent) continue;
    const timeline = animations.some((a) => (a?.bones?.[b.name]?.inherit?.length ?? 0) > 0);
    if (b.node.inherit === "normal" && !timeline && !ctx.detach.has(b.name)) continue;
    if (inIk.has(b)) {
      ikInherit.push(b);
      continue;
    }
    rules.push({ kind: "inherit", bone: b, seq: -1, reads: [] });
  }
  const list = (ctx.json.transform ?? []).map((c, index) => ({ c, index })).sort((a, b) => num4(a.c.order, 0) - num4(b.c.order, 0) || a.index - b.index);
  list.forEach(({ c, index }, n) => {
    if (ctx.transformHandled.has(index)) return;
    const target = ctx.boneByName.get(c.target);
    const bones = (Array.isArray(c.bones) ? c.bones : []).map((name) => ctx.boneByName.get(name));
    if (!target || !bones.length || bones.some((b) => !b)) return;
    if (!skinActive(ctx, c)) {
      ctx.transformInactive.add(index);
      return;
    }
    const blocked = bones.find((b) => inIk.has(b)) ?? (target.shearPair && c.local ? target : void 0);
    if (blocked) {
      (ctx.transformSkipReasons ??= /* @__PURE__ */ new Map()).set(
        index,
        blocked === target ? `its target "${target.name}" is sheared (two Rev2D bones) and the constraint is local` : `"${blocked.name}" is inside an IK chain`
      );
      return;
    }
    for (const b of bones) rules.push({ kind: "transform", bone: b, seq: n, reads: [target], data: c, index, target });
    ctx.transformEmulated.add(index);
  });
  for (const r of rules) r.first = !rules.some((q3) => q3.bone === r.bone && q3.seq < r.seq);
  return { rules, ikInherit };
}
function ruleLevels(ctx, rules) {
  const deps = /* @__PURE__ */ new Map();
  for (const r of rules) {
    deps.set(
      r,
      rules.filter(
        (q3) => q3 !== r && (q3.bone === r.bone && q3.seq < r.seq || isAncestor(ctx, q3.bone, r.bone) || r.reads.some((x) => x === q3.bone || isAncestor(ctx, q3.bone, x)))
      )
    );
  }
  const level = new Map(rules.map((r) => [r, 0]));
  for (let pass = 0; pass <= rules.length; pass++) {
    let changed = false;
    for (const r of rules) {
      const l = Math.max(0, ...deps.get(r).map((q3) => level.get(q3) + 1));
      if (l !== level.get(r) && l <= rules.length) {
        level.set(r, l);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return level;
}
function spineLocalAt(ctx, b, anim, pose, t) {
  const n = b.node;
  if (!anim) return { ...n };
  const tl = anim.bones?.[b.name] ?? {};
  const S = ctx.scale;
  const local = pose.bones[b.shearPair?.outerId ?? b.id].local;
  const base = b.ruleSetupBase ?? b.rev;
  const legacy = ctx.legacy;
  const rot = evalSpineChannel(tl.rotate, (k) => num4(k.value ?? k.angle, 0), 0, legacy, legacy, t) ?? 0;
  const sx = tl.scale?.length ? evalSpineChannel(tl.scale, (k) => num4(k.x, 1), 0, legacy, false, t) : evalSpineChannel(tl.scalex, (k) => num4(k.value, 1), 0, legacy, false, t);
  const sy = tl.scale?.length ? evalSpineChannel(tl.scale, (k) => num4(k.y, 1), 1, legacy, false, t) : evalSpineChannel(tl.scaley, (k) => num4(k.value, 1), 0, legacy, false, t);
  const hx = tl.shear?.length ? evalSpineChannel(tl.shear, (k) => num4(k.x, 0), 0, legacy, false, t) : evalSpineChannel(tl.shearx, (k) => num4(k.value, 0), 0, legacy, false, t);
  const hy = tl.shear?.length ? evalSpineChannel(tl.shear, (k) => num4(k.y, 0), 1, legacy, false, t) : evalSpineChannel(tl.sheary, (k) => num4(k.value, 0), 0, legacy, false, t);
  let inherit = n.inherit;
  for (const k of tl.inherit ?? []) if (num4(k.time, 0) <= t && k.inherit) inherit = k.inherit;
  return {
    x: (local.x - b.rev.x + base.x) / S,
    y: -(local.y - b.rev.y + base.y) / S,
    rotation: n.rotation + rot,
    scaleX: n.scaleX * (sx ?? 1),
    scaleY: n.scaleY * (sy ?? 1),
    shearX: n.shearX + (hx ?? 0),
    shearY: n.shearY + (hy ?? 0),
    inherit
  };
}
function mixesAt(ctx, r, anim, t) {
  const setup = transformMixes(r.data);
  const keys = anim?.transform?.[r.data.name];
  if (!keys?.length || t < time2(keys[0])) return setup;
  const legacy = ctx.legacy;
  const ch = (get, channel) => evalSpineChannel(keys, get, channel, legacy, false, t) ?? 0;
  if (keys.some((k) => ["rotateMix", "translateMix", "scaleMix", "shearMix"].some((f) => f in k))) {
    const translate = ch((k) => num4(k.translateMix, 1), 0);
    const scale = ch((k) => num4(k.scaleMix, 1), 0);
    return { rotate: ch((k) => num4(k.rotateMix, 1), 0), x: translate, y: translate, scaleX: scale, scaleY: scale, shearY: ch((k) => num4(k.shearMix, 1), 0) };
  }
  return {
    rotate: ch((k) => num4(k.mixRotate, 1), 0),
    x: ch((k) => num4(k.mixX, 1), 1),
    y: ch((k) => num4(k.mixY, num4(k.mixX, 1)), 2),
    scaleX: ch((k) => num4(k.mixScaleX, 1), 3),
    scaleY: ch((k) => num4(k.mixScaleY, num4(k.mixScaleX, 1)), 4),
    shearY: ch((k) => num4(k.mixShearY, 1), 5)
  };
}
function constraintActive(r, anim) {
  const m = transformMixes(r.data);
  if (m.rotate || m.x || m.y || m.scaleX || m.scaleY || m.shearY) return true;
  return !!anim && (anim.transform?.[r.data.name]?.length ?? 0) > 0;
}
function applied(parent, world) {
  const p = parent ?? [1, 0, 0, 1, 0, 0];
  const l = multiply(invert(p), world);
  const [ra, rc, rb, rd] = [l[0], l[1], l[2], l[3]];
  let scaleX = Math.hypot(ra, rc);
  let scaleY;
  let shearY;
  let rotation;
  if (scaleX > 1e-4) {
    const det = ra * rd - rb * rc;
    scaleY = det / scaleX;
    shearY = -Math.atan2(ra * rb + rc * rd, det) / DEG;
    rotation = Math.atan2(rc, ra) / DEG;
  } else {
    scaleX = 0;
    scaleY = Math.hypot(rb, rd);
    shearY = 0;
    rotation = 90 - Math.atan2(rd, rb) / DEG;
  }
  return { x: l[4], y: l[5], rotation, scaleX, scaleY, shearY };
}
function applyTransform(r, m, bone, target, boneParent, targetParent, inherit) {
  const d = r.data;
  const offRot = num4(d.rotation, 0);
  const offX = num4(d.x, 0);
  const offY = num4(d.y, 0);
  const offScaleX = num4(d.scaleX, 0);
  const offScaleY = num4(d.scaleY, 0);
  const offShearY = num4(d.shearY, 0);
  if (d.local) {
    const b2 = applied(boneParent, bone);
    const t = applied(targetParent, target);
    let { rotation, x, y, scaleX, scaleY, shearY } = b2;
    if (d.relative) {
      rotation += (t.rotation + offRot) * m.rotate;
      x += (t.x + offX) * m.x;
      y += (t.y + offY) * m.y;
      scaleX *= (t.scaleX - 1 + offScaleX) * m.scaleX + 1;
      scaleY *= (t.scaleY - 1 + offScaleY) * m.scaleY + 1;
      shearY += (t.shearY + offShearY) * m.shearY;
    } else {
      if (m.rotate) rotation += (t.rotation - rotation + offRot) * m.rotate;
      x += (t.x - x + offX) * m.x;
      y += (t.y - y + offY) * m.y;
      if (m.scaleX && scaleX) scaleX = (scaleX + (t.scaleX - scaleX + offScaleX) * m.scaleX) / scaleX;
      if (m.scaleY && scaleY) scaleY = (scaleY + (t.scaleY - scaleY + offScaleY) * m.scaleY) / scaleY;
      if (m.shearY) shearY += (t.shearY - shearY + offShearY) * m.shearY;
    }
    return spineWorldMatrix(boneParent, { x, y, rotation, scaleX, scaleY, shearX: 0, shearY, inherit });
  }
  let [a, c, b, dd, wx, wy] = bone;
  const [ta, tc, tb, td, tx, ty] = target;
  const reflect = ta * td - tb * tc > 0 ? DEG : -DEG;
  const rot = offRot * reflect;
  const shear = offShearY * reflect;
  if (m.rotate) {
    let q3 = d.relative ? Math.atan2(tc, ta) + rot : Math.atan2(tc, ta) - Math.atan2(c, a) + rot;
    q3 = wrapPi(q3) * m.rotate;
    const cos = Math.cos(q3);
    const sin = Math.sin(q3);
    [a, b, c, dd] = [cos * a - sin * c, cos * b - sin * dd, sin * a + cos * c, sin * b + cos * dd];
  }
  if (m.x || m.y) {
    const px4 = ta * offX + tb * offY + tx;
    const py = tc * offX + td * offY + ty;
    if (d.relative) {
      wx += px4 * m.x;
      wy += py * m.y;
    } else {
      wx += (px4 - wx) * m.x;
      wy += (py - wy) * m.y;
    }
  }
  if (m.scaleX) {
    let s;
    if (d.relative) s = (Math.hypot(ta, tc) - 1 + offScaleX) * m.scaleX + 1;
    else {
      s = Math.hypot(a, c);
      if (s) s = (s + (Math.hypot(ta, tc) - s + offScaleX) * m.scaleX) / s;
    }
    a *= s;
    c *= s;
  }
  if (m.scaleY) {
    let s;
    if (d.relative) s = (Math.hypot(tb, td) - 1 + offScaleY) * m.scaleY + 1;
    else {
      s = Math.hypot(b, dd);
      if (s) s = (s + (Math.hypot(tb, td) - s + offScaleY) * m.scaleY) / s;
    }
    b *= s;
    dd *= s;
  }
  if (m.shearY > 0) {
    let q3;
    if (d.relative) {
      q3 = wrapPi(Math.atan2(td, tb) - Math.atan2(tc, ta));
      q3 = Math.atan2(dd, b) + (q3 - Math.PI / 2 + shear) * m.shearY;
    } else {
      const by = Math.atan2(dd, b);
      q3 = wrapPi(Math.atan2(td, tb) - Math.atan2(tc, ta) - (by - Math.atan2(c, a)));
      q3 = by + (q3 + shear) * m.shearY;
    }
    const s = Math.hypot(b, dd);
    b = Math.cos(q3) * s;
    dd = Math.sin(q3) * s;
  }
  return [a, c, b, dd, wx, wy];
}
function ruleWorld(ctx, r, pose, anim, t) {
  const parent = spineParent(ctx, r.bone);
  if (r.kind === "inherit") {
    const P2 = toSpine(ctx, pose.bones[parent.id].world);
    return toRev(ctx, spineWorldMatrix(P2, spineLocalAt(ctx, r.bone, anim, pose, t)));
  }
  const tParent = spineParent(ctx, r.target);
  const P = parent ? toSpine(ctx, pose.bones[parent.id].world) : null;
  const before = r.first ? spineWorldMatrix(P, spineLocalAt(ctx, r.bone, anim, pose, t)) : toSpine(ctx, pose.bones[r.bone.id].world);
  const W = applyTransform(
    r,
    mixesAt(ctx, r, anim, t),
    before,
    toSpine(ctx, pose.bones[r.target.id].world),
    P,
    tParent ? toSpine(ctx, pose.bones[tParent.id].world) : null,
    r.bone.node.inherit
  );
  return toRev(ctx, W);
}
function emulateRulesSetup(ctx, inputs) {
  const plan = planRules(ctx);
  planned.set(ctx, plan);
  const rules = plan.rules.filter((r) => r.kind === "inherit" || constraintActive(r, null) || ctx.detach.has(r.bone.name));
  if (!rules.length) return false;
  const level = ruleLevels(ctx, rules);
  rules.sort((a, b) => level.get(a) - level.get(b) || a.seq - b.seq || a.bone.index - b.bone.index);
  let pose = null;
  let changed = false;
  for (const r of rules) {
    const b = r.bone;
    const parent = spineParent(ctx, b);
    pose ??= boneRig(ctx, inputs, [], true).pose({ physics: false });
    const world = ruleWorld(ctx, r, pose, null, 0);
    if (ctx.detach.has(b.name)) {
      const d2 = decomposeMatrix(world);
      b.detachRest = { x: clean2(d2.x), y: clean2(d2.y), rotation: clean2(d2.rotation), scaleX: clean2(d2.scaleX), scaleY: clean2(d2.scaleY) };
      const rest = b.detachRest;
      b.revWorld = fromTRS(rest.x, rest.y, rest.rotation, rest.scaleX, rest.scaleY);
      b.spineWorld = toSpine(ctx, b.revWorld);
      rebindDescendants(ctx, b);
      changed = true;
      pose = null;
      continue;
    }
    const P = parent ? pose.bones[parent.id].world : [1, 0, 0, 1, 0, 0];
    if (b.shearPair) {
      if (setPairSetup(ctx, b, multiply(invert(P), world))) {
        rebindDescendants(ctx, b);
        changed = true;
        pose = null;
        setupChanged.add(r);
      }
      continue;
    }
    const d = decomposeMatrix(multiply(invert(P), world));
    if (Math.abs(d.shear) > SHEAR_DETACH) ctx.needDetach.add(b.name);
    const rv = b.rev;
    const rotation = rv.rotation + wrap1802(d.rotation - rv.rotation);
    const same = Math.abs(rotation - rv.rotation) < SETUP_EPS && Math.abs(d.scaleX - rv.scaleX) < SETUP_EPS && Math.abs(d.scaleY - rv.scaleY) < SETUP_EPS && Math.abs(d.x - rv.x) < SETUP_EPS * Math.max(1, Math.abs(rv.x)) && Math.abs(d.y - rv.y) < SETUP_EPS * Math.max(1, Math.abs(rv.y));
    if (same) continue;
    const before = rv.rotation;
    b.ruleSetupBase ??= { x: rv.x, y: rv.y };
    Object.assign(rv, { x: clean2(d.x), y: clean2(d.y), rotation: clean2(rotation), scaleX: clean2(d.scaleX), scaleY: clean2(d.scaleY) });
    b.revWorld = b.parent ? multiply(b.parent.revWorld, revLocalMatrix(b)) : revLocalMatrix(b);
    b.spineWorld = toSpine(ctx, b.revWorld);
    rebindDescendants(ctx, b);
    changed = true;
    pose = null;
    if (r.kind === "inherit") {
      ctx.report.info(
        "spine-bone-inherit-setup-ik",
        `the setup IK moves a parent of this bone, which does not inherit ${inheritLabel(b.node.inherit)}: its setup rotation is ${fmt2(rv.rotation)}\xB0 instead of ${fmt2(before)}\xB0 so that it keeps Spine's world orientation after the IK`,
        `bones[${b.index}] (${b.name})`
      );
    } else {
      setupChanged.add(r);
    }
  }
  return changed;
}
var setupChanged = /* @__PURE__ */ new WeakSet();
function pairSetup(b) {
  const p = b.shearPair;
  return { x: b.rev.x, y: b.rev.y, phi: b.rev.rotation + p.phi, sx: p.sx, sy: p.sy, theta: p.theta };
}
function setPairSetup(ctx, b, L) {
  const cur = pairSetup(b);
  const s = svd2Near([L[0], L[1], L[2], L[3]], cur);
  const close = (u, v) => Math.abs(u - v) < SETUP_EPS * Math.max(1, Math.abs(v));
  if (close(L[4], cur.x) && close(L[5], cur.y) && close(s.phi, cur.phi) && close(s.theta, cur.theta) && close(s.sx, cur.sx) && close(s.sy, cur.sy)) return false;
  b.ruleSetupBase ??= { x: b.rev.x, y: b.rev.y };
  b.rev.x = clean2(L[4]);
  b.rev.y = clean2(L[5]);
  Object.assign(b.shearPair, { phi: clean2(s.phi - b.rev.rotation), theta: clean2(s.theta), sx: clean2(s.sx), sy: clean2(s.sy) });
  b.revWorld = b.parent ? multiply(b.parent.revWorld, revLocalMatrix(b)) : revLocalMatrix(b);
  b.spineWorld = toSpine(ctx, b.revWorld);
  return true;
}
function mustTimes(json, anim, rules) {
  const out = [];
  for (const tr of json.tracks) {
    if (!tr.target.startsWith("bone:") && !tr.target.startsWith("ik:")) continue;
    tr.keys.forEach((k, i) => {
      out.push(k.t);
      const next = tr.keys[i + 1];
      if (next && k.ease === "step") out.push(next.t - MIN_KEY_GAP);
    });
  }
  const stepped = (keys) => {
    (keys ?? []).forEach((k, i, all) => {
      out.push(time2(k));
      if (k.curve === "stepped" && all[i + 1]) out.push(time2(all[i + 1]) - MIN_KEY_GAP);
    });
  };
  for (const r of rules) {
    const tl = anim.bones?.[r.bone.name];
    for (const keys of [tl?.shear, tl?.shearx, tl?.sheary]) stepped(keys);
    for (const k of tl?.inherit ?? []) {
      const t = time2(k);
      out.push(t);
      if (t > MIN_KEY_GAP) out.push(t - MIN_KEY_GAP);
    }
    if (r.kind === "transform") stepped(anim.transform?.[r.data.name]);
  }
  return out;
}
function emulateRulesAnimations(ctx, anims, inputs) {
  const plan = planned.get(ctx) ?? planRules(ctx);
  for (const b of plan.ikInherit) {
    const timeline = anims.some((a) => (a.anim.bones?.[b.name]?.inherit?.length ?? 0) > 0);
    ctx.report.warn(
      "spine-bone-inherit",
      `transform inheritance "${b.node.inherit}"${timeline ? " (or an inherit timeline)" : ""} is not emulated for a bone inside an IK chain: Rev2D's IK solves its rotation as if it inherited everything`,
      `bones[${b.index}] (${b.name})`,
      "use normal inheritance for IK chain bones in Spine"
    );
  }
  const rules = plan.rules;
  if (!rules.length) return;
  const level = ruleLevels(ctx, rules);
  const maxLevel = Math.max(...level.values());
  const sampled = new Map(rules.map((r) => [r, []]));
  const shear = /* @__PURE__ */ new Map();
  for (let lv = 0; lv <= maxLevel; lv++) {
    const batch = rules.filter((r) => level.get(r) === lv);
    if (!batch.length) continue;
    const rig = boneRig(ctx, inputs, anims.map((a) => a.json));
    for (const a of anims) {
      const active = batch.filter((r) => r.kind === "inherit" || constraintActive(r, a.anim));
      if (!active.length) continue;
      const json = a.json;
      const id = json.id;
      const cache = /* @__PURE__ */ new Map();
      const poseAt = (t) => {
        let p = cache.get(t);
        if (!p) {
          p = rig.pose({ time: t, animations: [id], physics: false });
          cache.set(t, p);
        }
        return p;
      };
      const grid = sampleTimes(0, json.duration, mustTimes(json, a.anim, active));
      for (const r of active) {
        const changed = r.bone.shearPair ? resamplePair(ctx, r, a, grid, poseAt) : resample(ctx, r, a, grid, poseAt, shear);
        if (changed) sampled.get(r).push(a.name);
      }
    }
    for (const r of batch) {
      const b = r.bone;
      if (!b.detachRest || !b.parent) continue;
      b.parent = null;
      b.rev = { ...b.detachRest, length: b.rev.length };
    }
  }
  report(ctx, anims, rules, sampled, shear);
}
function resample(ctx, r, a, grid, poseAt, shear) {
  const b = r.bone;
  const json = a.json;
  const detached = !!b.detachRest;
  const parent = spineParent(ctx, b);
  const want = (t) => {
    const pose = poseAt(t);
    const world = ruleWorld(ctx, r, pose, a.anim, t);
    const P = parent && !detached ? pose.bones[parent.id].world : null;
    const d = decomposeMatrix(P ? multiply(invert(P), world) : world);
    return { t, x: d.x, y: d.y, rotation: d.rotation, scaleX: d.scaleX, scaleY: d.scaleY, shear: d.shear };
  };
  const have = (t) => detached && b.parent ? b.detachRest : poseAt(t).bones[b.id].local;
  const dev = { x: 0, y: 0, rotation: 0, scaleX: 0, scaleY: 0 };
  let worstShear = 0;
  const samples = grid.map((t) => {
    const s = want(t);
    const h = have(t);
    s.rotation = h.rotation + wrap1802(s.rotation - h.rotation);
    for (const c of CHANNELS2) dev[c] = Math.max(dev[c], Math.abs(s[c] - h[c]));
    worstShear = Math.max(worstShear, Math.abs(s.shear));
    return s;
  });
  shear.set(b, Math.max(shear.get(b) ?? 0, worstShear));
  if (!detached && worstShear > SHEAR_DETACH) ctx.needDetach.add(b.name);
  const keep = (c) => c === "rotation" ? ROT_KEEP : c === "x" || c === "y" ? POS_KEEP : SCALE_KEEP;
  const replaceAll = detached && !!b.parent;
  const needed = CHANNELS2.filter((c) => dev[c] >= keep(c) || replaceAll && hasTrack(json, b, c));
  if (!needed.length) return false;
  const refined = refine(samples, want);
  const tracks = json.tracks;
  const setupOf = (c) => detached ? b.detachRest[c] : b.rev[c];
  for (const c of CHANNELS2) {
    const target = `bone:${b.id}.${c}`;
    const i = tracks.findIndex((t) => t.target === target);
    if (!needed.includes(c)) {
      if (replaceAll && i >= 0) tracks.splice(i, 1);
      continue;
    }
    const tol = c === "rotation" ? ROT_SIMPLIFY : c === "x" || c === "y" ? POS_SIMPLIFY : SCALE_SIMPLIFY;
    const keys = simplifyLinear(
      refined.map((s) => ({ t: s.t, v: clean2(s[c]) })),
      tol
    );
    const constant2 = keys.every((k) => Math.abs(k.v - setupOf(c)) <= tol);
    if (constant2) {
      if (i >= 0) tracks.splice(i, 1);
    } else if (i >= 0) tracks[i] = { target, keys };
    else tracks.push({ target, keys });
  }
  ctx.report.count(r.kind === "inherit" ? "sampledInheritTracks" : "sampledTransformTracks");
  return true;
}
function resamplePair(ctx, r, a, grid, poseAt) {
  const b = r.bone;
  const pair = b.shearPair;
  const parent = spineParent(ctx, b);
  const sampleAt = (t, prev2) => {
    const pose = poseAt(t);
    const world = ruleWorld(ctx, r, pose, a.anim, t);
    const L = parent ? multiply(invert(pose.bones[parent.id].world), world) : world;
    return { t, x: L[4], y: L[5], ...svd2Near([L[0], L[1], L[2], L[3]], prev2) };
  };
  let devPos = 0;
  let devLin = 0;
  let prev = { t: 0, ...pairSetup(b) };
  const samples = grid.map((t) => {
    const pose = poseAt(t);
    const want = ruleWorld(ctx, r, pose, a.anim, t);
    const have = pose.bones[b.id].world;
    const unit = Math.max(1e-6, Math.hypot(have[0], have[1]), Math.hypot(have[2], have[3]));
    devPos = Math.max(devPos, Math.hypot(want[4] - have[4], want[5] - have[5]));
    for (let i = 0; i < 4; i++) devLin = Math.max(devLin, Math.abs(want[i] - have[i]) / unit);
    prev = sampleAt(t, prev);
    return prev;
  });
  if (devPos < POS_KEEP && devLin < SCALE_KEEP) return false;
  const out = [];
  const rec = (p, q3) => {
    if (q3.t - p.t < 2 * MIN_DT) return;
    const m = sampleAt((p.t + q3.t) / 2, p);
    const off = (k) => Math.abs(m[k] - (p[k] + q3[k]) / 2);
    if (off("phi") <= ROT_REFINE && off("theta") <= ROT_REFINE && off("sx") <= SCALE_REFINE && off("sy") <= SCALE_REFINE && off("x") <= POS_REFINE && off("y") <= POS_REFINE) return;
    rec(p, m);
    out.push(m);
    rec(m, q3);
  };
  samples.forEach((s, i) => {
    if (i > 0) rec(samples[i - 1], s);
    out.push(s);
  });
  const setup = pairSetup(b);
  const tracks = a.json.tracks;
  const put = (target, get, setupValue, tol) => {
    const keys = simplifyLinear(
      out.map((s) => ({ t: s.t, v: clean2(get(s)) })),
      tol
    );
    const i = tracks.findIndex((t) => t.target === target);
    if (keys.every((k) => Math.abs(k.v - setupValue) <= tol)) {
      if (i >= 0) tracks.splice(i, 1);
    } else if (i >= 0) tracks[i] = { target, keys };
    else tracks.push({ target, keys });
  };
  put(`bone:${pair.outerId}.x`, (s) => s.x, setup.x, POS_SIMPLIFY);
  put(`bone:${pair.outerId}.y`, (s) => s.y, setup.y, POS_SIMPLIFY);
  put(`bone:${pair.outerId}.rotation`, (s) => s.phi, setup.phi, ROT_SIMPLIFY);
  put(`bone:${pair.outerId}.scaleX`, (s) => s.sx, setup.sx, SCALE_SIMPLIFY);
  put(`bone:${pair.outerId}.scaleY`, (s) => s.sy, setup.sy, SCALE_SIMPLIFY);
  put(`bone:${b.id}.rotation`, (s) => s.theta, setup.theta, ROT_SIMPLIFY);
  ctx.report.count("sampledTransformTracks");
  return true;
}
function hasTrack(json, b, c) {
  return json.tracks.some((t) => t.target === `bone:${b.id}.${c}`);
}
function refine(samples, want) {
  const out = [];
  const rec = (a, b) => {
    if (b.t - a.t < 2 * MIN_DT) return;
    const tm = (a.t + b.t) / 2;
    const m = want(tm);
    m.rotation = a.rotation + wrap1802(m.rotation - a.rotation);
    const off = (c) => Math.abs(m[c] - (a[c] + b[c]) / 2);
    if (off("rotation") <= ROT_REFINE && off("scaleX") <= SCALE_REFINE && off("scaleY") <= SCALE_REFINE && off("x") <= POS_REFINE && off("y") <= POS_REFINE) return;
    rec(a, m);
    out.push(m);
    rec(m, b);
  };
  for (let i = 1; i < samples.length; i++) samples[i].rotation = samples[i - 1].rotation + wrap1802(samples[i].rotation - samples[i - 1].rotation);
  samples.forEach((s, i) => {
    if (i > 0) rec(samples[i - 1], s);
    out.push(s);
  });
  for (let i = 1; i < out.length; i++) out[i].rotation = out[i - 1].rotation + wrap1802(out[i].rotation - out[i - 1].rotation);
  return out;
}
function listed(names) {
  return names.length > 8 ? `${names.slice(0, 8).join(", ")}, ... (+${names.length - 8})` : names.join(", ");
}
function report(ctx, anims, rules, sampled, shear) {
  const bones = [...new Set(rules.map((r) => r.bone))];
  for (const b of bones) {
    const where = `bones[${b.index}] (${b.name})`;
    const own = rules.filter((r) => r.bone === b);
    const inherit = own.find((r) => r.kind === "inherit");
    const worst = shear.get(b) ?? 0;
    if (inherit) {
      const list = sampled.get(inherit);
      const timelines = anims.filter((a) => (a.anim.bones?.[b.name]?.inherit?.length ?? 0) > 0).map((a) => a.name);
      const mode = `transform inheritance "${b.node.inherit}"${timelines.length ? ` (switched by the inherit timeline of ${timelines.join(", ")})` : ""}`;
      const how = list.length ? `sampled in ${list.length} animation${list.length > 1 ? "s" : ""} (${listed(list)})` : "no animation needed resampling";
      if (b.detachRest) {
        ctx.report.info(
          "spine-bone-inherit-detached",
          `${mode} is emulated in model space: under its non-uniformly scaled parent the bone would need a sheared local transform, so in Rev2D it has no parent; its rest is its Spine setup world and its position, rotation and scale are ${how}`,
          where,
          "it no longer follows its Spine parent when that parent is edited in Rev2D; re-import after editing the motion in Spine"
        );
      } else {
        ctx.report.info(
          "spine-bone-inherit-baked",
          `${mode} is emulated: the bone does not follow ${inheritLabel(b.node.inherit)}; its rotation / scale are ${how}`,
          where,
          "moving its parents in Rev2D (new keys, IK) does not re-apply Spine's rule; re-import after editing the motion in Spine"
        );
      }
    } else if (b.detachRest) {
      ctx.report.info(
        "spine-bone-model-space",
        "a transform constraint gives this bone a world transform its parent cannot express without shear, so in Rev2D it has no parent; its rest is its Spine setup world and its position, rotation and scale are sampled",
        where,
        "it no longer follows its Spine parent when that parent is edited in Rev2D"
      );
    }
    if (b.detachRest && worst > SHEAR_WARN) {
      ctx.report.warn("spine-bone-inherit-shear", `Spine shears this bone by up to ${fmt2(worst)}\xB0, which Rev2D bones cannot express; attachments on it are not sheared`, where, "avoid shear and non-uniform parent scale on this bone in Spine");
    } else if (!b.detachRest && worst > SHEAR_DETACH) {
      ctx.report.warn(
        "spine-bone-inherit-shear",
        `under its non-uniformly scaled parent this bone would need a local shear of up to ${fmt2(worst)}\xB0, which Rev2D bones cannot express; attachments on it are skewed by up to that much`,
        where,
        "scale the parents uniformly in Spine"
      );
    }
  }
  const byConstraint = /* @__PURE__ */ new Map();
  for (const r of rules) if (r.kind === "transform") byConstraint.set(r.index, [...byConstraint.get(r.index) ?? [], r]);
  for (const [index, rs] of byConstraint) {
    const c = rs[0].data;
    const anims2 = [...new Set(rs.flatMap((r) => sampled.get(r)))];
    const setup = rs.some((r) => setupChanged.has(r));
    const mode = `${c.local ? "local" : "world"}, ${c.relative ? "relative" : "absolute"}`;
    ctx.report.info(
      "spine-transform-emulated",
      `transform constraint "${c.name}" (${mode}) toward "${rs[0].target.name}" is emulated on ${rs.map((r) => `"${r.bone.name}"`).join(", ")}: ${[setup ? "the setup pose includes it" : "", anims2.length ? `its effect is sampled in ${anims2.length} animation${anims2.length > 1 ? "s" : ""} (${listed(anims2)})` : "no animation needed resampling"].filter(Boolean).join("; ")}`,
      `transform[${index}] (${c.name})`,
      "moving the target in Rev2D no longer moves the constrained bones; re-import after editing the motion in Spine"
    );
    ctx.report.count("emulatedConstraints.transform");
  }
}

// src/interop/spine/import.ts
var INHERIT_MODES = ["normal", "onlyTranslation", "noRotationOrReflection", "noScale", "noScaleOrReflection"];
var BLEND_MODES = { normal: "normal", additive: "add", multiply: "multiply", screen: "screen" };
var UNTEXTURED_FILL = "#a0a0a0";
var DEFAULT_BONE_COLOR = "989898ff";
var MAX_PASSES = 3;
function importSpine(input) {
  const pngCache = /* @__PURE__ */ new Map();
  let detach = /* @__PURE__ */ new Set();
  for (let pass = 1; ; pass++) {
    const { result, needDetach } = importPass(input, detach, pngCache);
    const more = [...needDetach].filter((n) => !detach.has(n));
    if (!more.length || pass >= MAX_PASSES) return result;
    detach = /* @__PURE__ */ new Set([...detach, ...more]);
  }
}
function importPass(input, detach, pngCache) {
  const report2 = new ReportBuilder("spine", "import");
  const json = parseSkeletonJson(input.skeleton);
  const version = detectVersion(json, report2);
  const scale = input.scale ?? 1;
  if (!(scale > 0) || !Number.isFinite(scale)) throw new Error(`importSpine: scale must be a positive number, got ${scale}`);
  const padding = input.padding ?? 32;
  if (!(padding >= 0) || !Number.isFinite(padding)) throw new Error(`importSpine: padding must be a number >= 0, got ${padding}`);
  let atlas = null;
  if (input.atlas !== void 0) {
    try {
      atlas = parseAtlas(input.atlas);
    } catch (e) {
      throw new Error(`importSpine: cannot read the atlas: ${e.message}`);
    }
  }
  const ctx = {
    input,
    json,
    version,
    legacy: version.major > 0 && version.major < 4,
    scale,
    report: report2,
    bones: [],
    boneByName: /* @__PURE__ */ new Map(),
    slots: [],
    slotByName: /* @__PURE__ */ new Map(),
    skinChain: [],
    ik: [],
    ikByName: /* @__PURE__ */ new Map(),
    canvas: [scale, 0, 0, -scale, 0, 0],
    events: json.events ?? {},
    animationIds: new IdAllocator(),
    ikIds: new IdAllocator(),
    alphaTintSlots: /* @__PURE__ */ new Set(),
    transformBakes: [],
    transformHandled: /* @__PURE__ */ new Set(),
    detach,
    needDetach: /* @__PURE__ */ new Set(),
    transformEmulated: /* @__PURE__ */ new Set(),
    transformInactive: /* @__PURE__ */ new Set()
  };
  readBones(ctx);
  ctx.alphaTintSlots = findAlphaTintSlots(json);
  const skins = readSkins(ctx);
  const pages = readPages(ctx, atlas, pngCache);
  const partIds = new IdAllocator();
  readSlots(ctx, skins, atlas, pages, partIds);
  const bounds2 = setupBounds(ctx);
  const ox = Math.round(padding - bounds2.x * scale);
  const oy = Math.round(padding + (bounds2.y + bounds2.height) * scale);
  ctx.canvas = [scale, 0, 0, -scale, ox, oy];
  const width = Math.max(1, Math.ceil(bounds2.width * scale + 2 * padding - 1e-6));
  const height = Math.max(1, Math.ceil(bounds2.height * scale + 2 * padding - 1e-6));
  finishBones(ctx, ox, oy);
  readIk(ctx);
  planIkVariants(ctx);
  const inherit = { bones: () => ctx.bones.flatMap(boneJsons), ik: () => ctx.ik.flatMap((k) => ikJson(ctx, k)) };
  if (emulateRulesSetup(ctx, inherit)) {
    for (const s of ctx.slots) for (const p of s.parts) if (p.source) p.spineVertices = sourceVertices(p.source);
  }
  finishParts(ctx);
  applyClipping(ctx, width, height);
  reportOtherConstraints(ctx);
  const converted = convertAnimations(ctx);
  emulateRulesAnimations(ctx, converted, inherit);
  const animations = converted.map((a) => a.json);
  const doc = {
    format: "rev2d",
    version: 1,
    meta: {
      name: input.name ?? "spine",
      width,
      height,
      ...typeof json.skeleton?.fps === "number" && json.skeleton.fps > 0 ? { fps: json.skeleton.fps } : {},
      description: `Imported from Spine ${version.raw || "(unknown version)"}${ctx.skinChain.length ? ` (skin "${ctx.skinChain[0]}")` : ""}`
    }
  };
  if (pages.textures.length) doc.textures = pages.textures;
  doc.bones = ctx.bones.flatMap(boneJsons);
  doc.parts = ctx.slots.flatMap((s) => s.parts.map((p) => p.json));
  const ik = ctx.ik.flatMap((k) => ikJson(ctx, k));
  if (ik.length) doc.ik = ik;
  if (animations.length) doc.animations = animations;
  report2.count("bones", ctx.bones.length);
  const shearBones = ctx.bones.filter((b) => b.shearPair).length;
  if (shearBones) report2.count("shearBones", shearBones);
  report2.count("slots", ctx.slots.length);
  report2.count("parts", doc.parts.length);
  report2.count("textures", pages.textures.length);
  report2.count("ik", ik.length);
  report2.count("animations", animations.length);
  return { result: { doc, files: pages.files, report: report2.build() }, needDetach: ctx.needDetach };
}
function parseSkeletonJson(input) {
  let value = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input.charCodeAt(0) === 65279 ? input.slice(1) : input);
    } catch (e) {
      throw new Error(`importSpine: the skeleton is not valid JSON (${e.message}); binary .skel files are not supported, export JSON from Spine`);
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("importSpine: the skeleton must be a JSON object");
  const json = value;
  if (!Array.isArray(json.bones) || json.bones.length === 0) {
    throw new Error('importSpine: the skeleton has no "bones" array (is this a Spine skeleton JSON export?)');
  }
  return json;
}
function detectVersion(json, report2) {
  const raw = typeof json.skeleton?.spine === "string" ? json.skeleton.spine : "";
  const m = /^(\d+)\.(\d+)/.exec(raw);
  if (m) {
    const version = { raw, major: Number(m[1]), minor: Number(m[2]) };
    if (version.major < 3 || version.major === 3 && version.minor < 8) {
      report2.warn("spine-version-old", `Spine ${raw} files are older than the supported 3.8 - 4.2 range; conversion is best effort`, "skeleton.spine", "export the skeleton again with Spine 3.8 or newer");
    } else if (version.major > 4 || version.major === 4 && version.minor > 2) {
      report2.warn("spine-version-new", `Spine ${raw} is newer than the tested 3.8 - 4.2 range; new features may be missing from the report`, "skeleton.spine");
    }
    return version;
  }
  const legacy = json.skins !== void 0 && !Array.isArray(json.skins) || Object.values(json.animations ?? {}).some((a) => Object.values(a.bones ?? {}).some((b) => b.rotate?.some((k) => k.angle !== void 0)));
  report2.info(
    "spine-version-unknown",
    `the skeleton does not name its Spine version; reading it as ${legacy ? "3.x" : "4.x"} based on its structure`,
    "skeleton.spine",
    "export with nonessential data, or check the animation curves after import"
  );
  return legacy ? { raw: "", major: 3, minor: 8 } : { raw: "", major: 4, minor: 2 };
}
function num5(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function readBones(ctx) {
  const ids = new IdAllocator();
  const data = ctx.json.bones;
  const nodes = [];
  data.forEach((b, i) => {
    const where = `bones[${i}] (${b.name})`;
    if (typeof b.name !== "string" || !b.name) throw new Error(`importSpine: ${where} has no name`);
    if (ctx.boneByName.has(b.name)) throw new Error(`importSpine: duplicate bone name "${b.name}"`);
    let parent = null;
    if (b.parent !== void 0 && b.parent !== null) {
      parent = ctx.boneByName.get(b.parent) ?? null;
      if (!parent) throw new Error(`importSpine: ${where}: parent "${b.parent}" is not defined before it`);
    }
    let inherit = b.inherit ?? b.transform ?? "normal";
    if (!INHERIT_MODES.includes(inherit)) {
      ctx.report.warn("spine-bone-inherit-unknown", `unknown transform inheritance "${inherit}", using "normal"`, where);
      inherit = "normal";
    }
    const node = {
      parent: parent ? parent.index : -1,
      x: num5(b.x, 0),
      y: num5(b.y, 0),
      rotation: num5(b.rotation, 0),
      scaleX: num5(b.scaleX, 1),
      scaleY: num5(b.scaleY, 1),
      shearX: num5(b.shearX, 0),
      shearY: num5(b.shearY, 0),
      inherit
    };
    nodes.push(node);
    const id = ids.allocate(b.name);
    if (id !== b.name) ctx.report.info("spine-id-renamed", `bone "${b.name}" is "${id}" in Rev2D (ids allow letters, digits, _ and -)`, where);
    const info = {
      index: i,
      name: b.name,
      id,
      parent,
      node,
      length: Math.max(0, num5(b.length, 0)),
      color: boneColor(ctx, b.color, where),
      spineWorld: [1, 0, 0, 1, 0, 0],
      rev: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, length: 0 },
      revWorld: [1, 0, 0, 1, 0, 0]
    };
    ctx.bones.push(info);
    ctx.boneByName.set(b.name, info);
  });
  const { bakes, handled } = planTransformBakes(ctx);
  ctx.transformBakes = bakes;
  ctx.transformHandled = handled;
  const worlds = computeSpineWorlds(nodes);
  ctx.bones.forEach((b, i) => b.spineWorld = worlds[i]);
  planShearPairs(ctx, ids);
}
function animatesShear(tl) {
  if (!tl) return false;
  return (tl.shear ?? []).some((k) => num5(k.x, 0) !== 0 || num5(k.y, 0) !== 0) || (tl.shearx ?? []).some((k) => num5(k.value, 0) !== 0) || (tl.sheary ?? []).some((k) => num5(k.value, 0) !== 0);
}
function planShearPairs(ctx, ids) {
  const ikBones = new Set((ctx.json.ik ?? []).flatMap((k) => k.bones ?? []));
  const animations = Object.values(ctx.json.animations ?? {});
  for (const b of ctx.bones) {
    const n = b.node;
    const setup = n.shearX !== 0 || n.shearY !== 0;
    const animated = animations.filter((a) => animatesShear(a?.bones?.[b.name])).length;
    if (!setup && !animated) continue;
    const where = `bones[${b.index}] (${b.name})`;
    const inheritTimeline = animations.some((a) => (a?.bones?.[b.name]?.inherit?.length ?? 0) > 0);
    if (ikBones.has(b.name) || n.inherit !== "normal" || inheritTimeline) {
      if (setup) {
        ctx.report.warn(
          "spine-bone-shear",
          `shear (${fmt2(n.shearX)}\xB0, ${fmt2(n.shearY)}\xB0) is dropped: ${ikBones.has(b.name) ? "the bone is inside an IK chain" : "the bone does not inherit its parent normally"}, so it is not split into a scale bone and a rotation bone; the setup pose keeps its world transform as closely as possible without shear`,
          where,
          "remove the shear in Spine (use rotation / non-uniform scale) for an exact conversion"
        );
      }
      continue;
    }
    b.shearPair = { outerId: ids.allocate(`${b.id}-shear`), phi: 0, theta: 0, sx: 1, sy: 1 };
    ctx.report.info(
      "spine-bone-shear-pair",
      `shear (${setup ? `setup ${fmt2(n.shearX)}\xB0, ${fmt2(n.shearY)}\xB0` : "none in the setup pose"}${animated ? `; animated in ${animated} animation${animated > 1 ? "s" : ""}` : ""}) is reproduced exactly with an extra bone "${b.shearPair.outerId}" (translation, rotation, non-uniform scale) that "${b.id}" sits on with its own rotation`,
      where,
      `key "${b.shearPair.outerId}" for translation, rotation and scale in Rev2D; "${b.id}" carries the rest of the shear`
    );
  }
}
function finishBones(ctx, ox, oy) {
  const S = ctx.scale;
  const worldExact = [];
  for (const b of ctx.bones) {
    const target = rev2dWorldFromSpine(b.spineWorld, ctx.canvas, S);
    const n = b.node;
    const parentExact = b.parent ? worldExact[b.parent.index] : true;
    if (b.shearPair) {
      const local = b.parent ? multiply(invert(b.parent.revWorld), target) : target;
      const svd = svd2(local[0], local[1], local[2], local[3], -n.rotation);
      b.rev = { x: local[4], y: local[5], rotation: -n.rotation, scaleX: n.scaleX, scaleY: n.scaleY, length: b.length * S };
      Object.assign(b.shearPair, { phi: clean2(svd.phi - b.rev.rotation), theta: clean2(svd.theta), sx: clean2(svd.sx), sy: clean2(svd.sy) });
    } else if (n.inherit === "normal" && n.shearX === 0 && n.shearY === 0 && parentExact) {
      const l = rev2dLocalFromSpine(n, S);
      if (!b.parent) {
        l.x += ox;
        l.y += oy;
      }
      b.rev = { ...l, length: b.length * S };
    } else {
      const local = b.parent ? multiply(invert(b.parent.revWorld), target) : target;
      const d = decomposeMatrix(local);
      b.rev = { x: d.x, y: d.y, rotation: d.rotation, scaleX: d.scaleX, scaleY: d.scaleY, length: b.length * S };
    }
    const r = b.rev;
    for (const k of ["x", "y", "rotation", "scaleX", "scaleY", "length"]) r[k] = clean2(r[k]);
    const m = revLocalMatrix(b);
    b.revWorld = b.parent ? multiply(b.parent.revWorld, m) : m;
    const err = Math.max(...b.revWorld.map((v, k) => Math.abs(v - target[k]) / (k < 4 ? 1 : Math.max(1, S))));
    worldExact[b.index] = err < 1e-6;
  }
}
function boneColor(ctx, hex, where) {
  if (hex === void 0 || hex.toLowerCase() === DEFAULT_BONE_COLOR) return void 0;
  const c = parseSpineColor(hex);
  if (!c) {
    ctx.report.warn("spine-color-invalid", `invalid bone color "${hex}" ignored`, where);
    return void 0;
  }
  return toCssColor(c, true);
}
function boneJsons(b) {
  const p = b.shearPair;
  if (!p) return [boneJson(b)];
  const r = b.rev;
  const outer = { id: p.outerId };
  if (b.parent) outer.parent = b.parent.id;
  if (r.x !== 0) outer.x = r.x;
  if (r.y !== 0) outer.y = r.y;
  const rotation = clean2(r.rotation + p.phi);
  if (rotation !== 0) outer.rotation = rotation;
  if (p.sx !== 1) outer.scaleX = p.sx;
  if (p.sy !== 1) outer.scaleY = p.sy;
  outer.description = `Spine bone "${b.name}": translation, rotation and scale; with the rotation of "${b.id}" it reproduces the bone's shear`;
  const inner = { id: b.id, parent: p.outerId };
  if (p.theta !== 0) inner.rotation = p.theta;
  if (r.length !== 0) inner.length = r.length;
  if (b.color) inner.color = b.color;
  inner.description = `Spine bone "${b.name}" (sheared: it sits on "${p.outerId}")`;
  return [outer, inner];
}
function boneJson(b) {
  const out = { id: b.id };
  if (b.parent) out.parent = b.parent.id;
  const r = b.rev;
  if (r.x !== 0) out.x = r.x;
  if (r.y !== 0) out.y = r.y;
  if (r.rotation !== 0) out.rotation = r.rotation;
  if (r.scaleX !== 1) out.scaleX = r.scaleX;
  if (r.scaleY !== 1) out.scaleY = r.scaleY;
  if (r.length !== 0) out.length = r.length;
  if (b.color) out.color = b.color;
  if (b.id !== b.name) out.description = `Spine bone "${b.name}"`;
  return out;
}
function readSkins(ctx) {
  const byName = /* @__PURE__ */ new Map();
  const raw = ctx.json.skins;
  if (Array.isArray(raw)) {
    raw.forEach((s, i) => {
      if (typeof s?.name !== "string") {
        ctx.report.warn("spine-skin-invalid", "skin without a name ignored", `skins[${i}]`);
        return;
      }
      byName.set(s.name, s.attachments ?? {});
      if (s.bones?.length || s.ik?.length || s.transform?.length || s.path?.length || s.physics?.length) {
        ctx.report.info(
          "spine-skin-constraints",
          `skin "${s.name}" lists skin-specific bones/constraints; Rev2D imports every bone and constraint regardless of the skin`,
          `skins[${i}] (${s.name})`
        );
      }
    });
  } else if (raw && typeof raw === "object") {
    for (const [name, atts] of Object.entries(raw)) byName.set(name, atts ?? {});
  }
  const requested = ctx.input.skin;
  let selected = requested ?? "default";
  if (!byName.has(selected)) {
    const fallback = byName.has("default") ? "default" : [...byName.keys()][0] ?? null;
    if (requested !== void 0) {
      ctx.report.warn(
        "spine-skin-missing",
        `skin "${requested}" does not exist${fallback ? `; importing "${fallback}" instead` : ""}`,
        "skins",
        `available skins: ${[...byName.keys()].join(", ") || "(none)"}`
      );
    } else if (fallback) {
      ctx.report.info("spine-skin-default-missing", `the skeleton has no "default" skin; importing "${fallback}"`, "skins");
    }
    selected = fallback ?? "default";
  }
  ctx.skinChain = byName.has(selected) ? selected === "default" || !byName.has("default") ? [selected] : [selected, "default"] : [];
  const others = [...byName.keys()].filter((n) => !ctx.skinChain.includes(n));
  if (others.length) {
    const list = others.length > 12 ? `${others.slice(0, 12).join(", ")}, ... (+${others.length - 12})` : others.join(", ");
    ctx.report.info(
      "spine-skin-not-imported",
      `${others.length} other skin${others.length > 1 ? "s" : ""} not imported: ${list}`,
      "skins",
      'import again with the `skin` option to convert another skin (attachments missing from it fall back to "default")'
    );
  }
  return { byName };
}
function slotAttachments(ctx, skins, slot) {
  const out = /* @__PURE__ */ new Map();
  for (const skin of ctx.skinChain) {
    const atts = skins.byName.get(skin)?.[slot];
    if (!atts) continue;
    for (const [name, att] of Object.entries(atts)) if (!out.has(name)) out.set(name, { att, skin });
  }
  return out;
}
function findPageImage(pages, name) {
  if (!pages) return void 0;
  if (pages[name]) return pages[name];
  const base = (s) => s.split(/[\\/]/).pop().toLowerCase();
  const key = Object.keys(pages).find((k) => base(k) === base(name));
  return key ? pages[key] : void 0;
}
function unpremultiply(img) {
  const data = new Uint8ClampedArray(img.data);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0 || a === 255) continue;
    data[i] = Math.min(255, Math.round(data[i] * 255 / a));
    data[i + 1] = Math.min(255, Math.round(data[i + 1] * 255 / a));
    data[i + 2] = Math.min(255, Math.round(data[i + 2] * 255 / a));
  }
  return { width: img.width, height: img.height, data };
}
function looksPremultiplied(img) {
  let translucent = 0;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0 || a === 255) continue;
    if (d[i] > a || d[i + 1] > a || d[i + 2] > a) return false;
    translucent++;
  }
  return translucent >= 64;
}
function readPages(ctx, atlas, pngCache) {
  const out = { byIndex: [], textures: [], files: [] };
  if (!atlas) return out;
  const ids = new IdAllocator();
  const paths = /* @__PURE__ */ new Set();
  atlas.pages.forEach((page, i) => {
    const where = `atlas page "${page.name}"`;
    const img = findPageImage(ctx.input.pages, page.name);
    if (!img) {
      ctx.report.warn(
        "spine-page-missing",
        `no image for atlas page "${page.name}"; its regions are imported untextured`,
        where,
        `pass the decoded page image as pages["${page.name}"]`
      );
      out.byIndex.push(null);
      return;
    }
    let image = img;
    if (page.pma) {
      image = unpremultiply(img);
      ctx.report.info("spine-page-unpremultiplied", `page "${page.name}" has premultiplied alpha; converted to straight alpha for Rev2D`, where);
    } else if (looksPremultiplied(img)) {
      ctx.report.warn(
        "spine-page-maybe-pma",
        `page "${page.name}" looks premultiplied (no translucent pixel is brighter than its alpha) but the atlas does not say "pma: true"; it is imported as straight alpha, so translucent edges may look dark`,
        where,
        'if Spine exported it with "Premultiply alpha", add "pma: true" under the page name in the atlas and import again'
      );
    }
    const base = page.name.split(/[\\/]/).pop().replace(/\.[^.]+$/, "") || `page${i}`;
    const id = ids.allocate(base);
    let path3 = `textures/${base}.png`;
    for (let n = 2; paths.has(path3); n++) path3 = `textures/${base}-${n}.png`;
    paths.add(path3);
    let bytes = pngCache.get(path3);
    if (!bytes) {
      bytes = encodePNG(image);
      pngCache.set(path3, bytes);
    }
    out.files.push({ path: path3, bytes });
    out.textures.push({ id, path: path3, width: image.width, height: image.height });
    out.byIndex.push({ id, uvWidth: page.width > 0 ? page.width : image.width, uvHeight: page.height > 0 ? page.height : image.height });
    if (page.width > 0 && page.height > 0 && (page.width !== image.width || page.height !== image.height)) {
      ctx.report.info(
        "spine-page-size",
        `page image is ${image.width}x${image.height} but the atlas says ${page.width}x${page.height}; texture coordinates follow the atlas`,
        where
      );
    }
  });
  return out;
}
function regionName(att, name, frame) {
  const path3 = att.path ?? att.name ?? name;
  const seq = att.sequence;
  if (!seq) return path3;
  return path3 + sequenceLabel(seq, frame ?? sequenceSetup(seq));
}
function sequenceCount(seq) {
  return Math.max(1, Math.floor(num5(seq.count, 1)));
}
function sequenceSetup(seq) {
  return Math.min(sequenceCount(seq) - 1, Math.max(0, Math.floor(num5(seq.setup, 0))));
}
function sequenceLabel(seq, index) {
  return String(num5(seq.start, 1) + index).padStart(num5(seq.digits, 0), "0");
}
function lookupRegion(ctx, atlas, pages, name, where) {
  if (!atlas) {
    ctx.report.warn(
      "spine-no-atlas",
      "no atlas given: textured attachments are imported as untextured gray shapes",
      "atlas",
      "pass the .atlas text (and its page images) to import textures"
    );
    return null;
  }
  const region2 = findRegion(atlas, name);
  if (!region2) {
    ctx.report.warn("spine-region-missing", `atlas region "${name}" not found; the attachment is imported untextured`, where, "check the atlas matches this skeleton export");
    return null;
  }
  const page = pages.byIndex[region2.page];
  if (!page) return null;
  return { region: region2, page };
}
function readSlots(ctx, skins, atlas, pages, partIds) {
  const slotIds = new IdAllocator();
  (ctx.json.slots ?? []).forEach((s, i) => {
    const where = `slots[${i}] (${s.name})`;
    const bone = ctx.boneByName.get(s.bone);
    if (!bone) {
      ctx.report.warn("spine-slot-bone-missing", `slot bone "${s.bone}" does not exist; slot skipped`, where);
      return;
    }
    const color2 = parseSpineColor(s.color ?? "ffffffff") ?? WHITE;
    if (s.color !== void 0 && !parseSpineColor(s.color)) ctx.report.warn("spine-color-invalid", `invalid color "${s.color}", using white`, where);
    if (s.dark !== void 0) {
      ctx.report.warn(
        "spine-dark-color",
        `two-color tint (dark color ${s.dark}) is not supported; only the light color is imported`,
        where,
        "bake the dark tint into the texture, or approximate it with a darker tint"
      );
    }
    const slot = {
      index: ctx.slots.length,
      name: s.name,
      bone,
      color: color2,
      setupAttachment: s.attachment ?? null,
      parts: [],
      alphaInTint: ctx.alphaTintSlots.has(s.name)
    };
    if (slot.alphaInTint) {
      ctx.report.info(
        "spine-slot-alpha-in-tint",
        "an animation changes both this slot's alpha and its attachment: the alpha is kept in the parts' tint alpha (exact), opacity only switches the attachments",
        where
      );
    }
    slotIds.allocate(s.name);
    ctx.slots.push(slot);
    ctx.slotByName.set(s.name, slot);
    const blend2 = BLEND_MODES[s.blend ?? "normal"];
    if (!blend2) ctx.report.warn("spine-blend-unknown", `unknown blend mode "${s.blend}", using normal`, where);
    const atts = slotAttachments(ctx, skins, s.name);
    if (slot.setupAttachment !== null && !atts.has(slot.setupAttachment)) {
      ctx.report.warn("spine-attachment-missing", `setup attachment "${slot.setupAttachment}" is not in the imported skin`, where);
    }
    for (const [name, { att, skin }] of atts) {
      const attWhere = `skins.${skin}.${s.name}.${name}`;
      const frames = readAttachment(ctx, skins, atlas, pages, slot, name, att, skin, attWhere);
      if (!frames.length) continue;
      ctx.report.count(`attachments.${frames[0].kind}`);
      const sequence = frames.length > 1;
      if (sequence) {
        ctx.report.info(
          "spine-sequence",
          `image sequence of ${frames.length} frames: one part per frame, shown one at a time (opacity) as the setup frame and the sequence timelines select`,
          attWhere
        );
        ctx.report.count("sequenceFrames", frames.length);
      }
      const base = atts.size === 1 ? s.name : `${s.name}__${name}`;
      for (const part of frames) {
        part.id = partIds.allocate(sequence && part.sequence ? `${base}__${part.sequence.label}` : base);
        part.json = { id: part.id, ...part.json };
        const visible = slot.setupAttachment === name && (!part.sequence || part.sequence.index === part.sequence.setup);
        const alpha = color2[3] * part.color[3];
        if (part.kind === "clipping") {
          part.json.opacity = 0;
        } else {
          const opacity = visible ? slot.alphaInTint ? 1 : alpha : 0;
          if (opacity !== 1) part.json.opacity = opacity;
          const tint = [color2[0] * part.color[0], color2[1] * part.color[1], color2[2] * part.color[2], slot.alphaInTint ? alpha : 1];
          if (tint.some((c) => c !== 1)) part.json.tint = toCssColor(tint);
        }
        if (blend2 && blend2 !== "normal" && part.kind !== "clipping") part.json.blend = blend2;
        part.json.z = slot.index;
        part.json.tags = [`spine-slot:${s.name}`, `spine-attachment:${name}`, ...sequence && part.sequence ? [`spine-sequence-frame:${part.sequence.index}`] : []];
        slot.parts.push(part);
      }
    }
  });
}
function newPart(slot, name, skin, kind, color2) {
  return { id: "", slot, attachmentName: name, skinName: skin, kind, color: color2, spineVertices: [], json: {} };
}
function readAttachment(ctx, skins, atlas, pages, slot, name, att, skin, where) {
  const type = att.type ?? "region";
  const color2 = parseSpineColor(att.color ?? "ffffffff") ?? WHITE;
  const frames = (seq, timeline, make) => {
    if (!seq) {
      const p = make();
      return p ? [p] : [];
    }
    const count = sequenceCount(seq);
    const setup = sequenceSetup(seq);
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = make(i);
      if (!p) return [];
      p.sequence = { index: i, count, setup, label: sequenceLabel(seq, i), timeline };
      out.push(p);
    }
    return out;
  };
  switch (type) {
    case "region": {
      const region2 = att;
      return frames(region2.sequence, { skin, attachment: name }, (f) => regionPart(ctx, atlas, pages, slot, name, region2, skin, color2, where, f));
    }
    case "mesh":
    case "skinnedmesh":
    case "weightedmesh": {
      const mesh = att;
      const key = { skin, attachment: name };
      return frames(mesh.sequence, key, (f) => meshPart(ctx, atlas, pages, slot, name, mesh, mesh, skin, color2, where, key, "mesh", f));
    }
    case "linkedmesh":
    case "weightedlinkedmesh": {
      const linked = att;
      const parentSkin = linked.skin ?? "default";
      const parent = skins.byName.get(parentSkin)?.[slot.name]?.[linked.parent];
      const ptype = parent?.type ?? "region";
      if (!parent || !["mesh", "skinnedmesh", "weightedmesh"].includes(ptype)) {
        ctx.report.warn(
          "spine-linkedmesh-parent-missing",
          `parent mesh "${linked.parent}" not found in skin "${parentSkin}" slot "${slot.name}"; attachment skipped`,
          where
        );
        return [];
      }
      const useParentTimelines = linked.timelines ?? linked.deform ?? true;
      const deformKey = useParentTimelines ? { skin: parentSkin, attachment: linked.parent } : { skin, attachment: name };
      return frames(linked.sequence, deformKey, (f) => meshPart(ctx, atlas, pages, slot, name, linked, parent, skin, color2, where, deformKey, "linkedmesh", f));
    }
    case "clipping": {
      const clip = clippingPart(ctx, slot, name, att, skin, color2, where);
      return clip ? [clip] : [];
    }
    case "boundingbox":
    case "point":
    case "path":
      ctx.report.info(
        "spine-attachment-skipped",
        `${type} attachment "${name}" has no Rev2D equivalent and is skipped`,
        where,
        type === "point" ? "add a small bone at that spot if you need to attach effects" : void 0
      );
      ctx.report.count(`attachments.${type}`);
      return [];
    default:
      ctx.report.warn("spine-attachment-unknown", `unknown attachment type "${type}" skipped`, where);
      return [];
  }
}
function regionPart(ctx, atlas, pages, slot, name, att, skin, color2, where, frame) {
  const part = newPart(slot, name, skin, "region", color2);
  const ref = lookupRegion(ctx, atlas, pages, regionName(att, name, frame), where);
  const w = num5(att.width, 0);
  const h = num5(att.height, 0);
  const sx = num5(att.scaleX, 1);
  const sy = num5(att.scaleY, 1);
  let lx = -w / 2 * sx;
  let ly = -h / 2 * sy;
  let lx2 = w / 2 * sx;
  let ly2 = h / 2 * sy;
  let img = null;
  if (ref) {
    const r = ref.region;
    const rsx = r.originalWidth > 0 ? w / r.originalWidth * sx : 0;
    const rsy = r.originalHeight > 0 ? h / r.originalHeight * sy : 0;
    lx = -w / 2 * sx + r.offsetX * rsx;
    ly = -h / 2 * sy + r.offsetY * rsy;
    lx2 = lx + r.width * rsx;
    ly2 = ly + r.height * rsy;
    const top = r.originalHeight - r.offsetY - r.height;
    const bottom = r.originalHeight - r.offsetY;
    img = [
      [r.offsetX, bottom],
      [r.offsetX, top],
      [r.offsetX + r.width, top],
      [r.offsetX + r.width, bottom]
    ];
  }
  const rot = num5(att.rotation, 0) * Math.PI / 180;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const ax = num5(att.x, 0);
  const ay = num5(att.y, 0);
  const corners = [lx, ly, lx, ly2, lx2, ly2, lx2, ly];
  const local = [];
  for (let i = 0; i < 8; i += 2) {
    local.push(corners[i] * cos - corners[i + 1] * sin + ax, corners[i] * sin + corners[i + 1] * cos + ay);
  }
  part.source = { weighted: false, bone: slot.bone, local };
  part.spineVertices = sourceVertices(part.source);
  part.json = { parent: slot.bone.id, shape: { type: "mesh", vertices: [], triangles: [0, 1, 2, 2, 3, 0] } };
  if (ref && img) {
    const uvs = [];
    for (const [px4, py] of img) {
      const [qx, qy] = regionImageToPage(ref.region, px4, py);
      uvs.push(clean2(qx / ref.page.uvWidth), clean2(qy / ref.page.uvHeight));
    }
    Object.assign(part.json.shape, { uvs, texture: ref.page.id });
  } else {
    part.json.fill = UNTEXTURED_FILL;
  }
  return part;
}
function meshSource(ctx, slot, vertices, vertexCount, where) {
  if (vertices.length === vertexCount * 2) return { weighted: false, bone: slot.bone, local: vertices.slice() };
  const influences = [];
  let i = 0;
  for (let v = 0; v < vertexCount; v++) {
    const n = vertices[i++];
    if (!Number.isInteger(n) || n < 1 || i + n * 4 > vertices.length) {
      ctx.report.warn("spine-mesh-invalid", `weighted vertex ${v} is malformed; attachment skipped`, where);
      return null;
    }
    const infl = [];
    for (let k = 0; k < n; k++) {
      const bone = ctx.bones[vertices[i]];
      if (!bone) {
        ctx.report.warn("spine-mesh-invalid", `weighted vertex ${v} names bone index ${vertices[i]} which does not exist; attachment skipped`, where);
        return null;
      }
      infl.push({ bone, x: vertices[i + 1], y: vertices[i + 2], w: vertices[i + 3] });
      i += 4;
    }
    influences.push(infl);
  }
  if (i !== vertices.length) {
    ctx.report.warn("spine-mesh-invalid", `weighted vertex data has ${vertices.length - i} extra values; attachment skipped`, where);
    return null;
  }
  return { weighted: true, influences };
}
function meshPart(ctx, atlas, pages, slot, name, att, mesh, skin, color2, where, deformKey, kind = "mesh", frame) {
  const uvs = Array.isArray(mesh.uvs) ? mesh.uvs : [];
  const triangles = Array.isArray(mesh.triangles) ? mesh.triangles : [];
  const vertexCount = uvs.length / 2;
  if (!Number.isInteger(vertexCount) || vertexCount < 3 || triangles.length % 3 !== 0 || triangles.some((t) => !(t >= 0 && t < vertexCount))) {
    ctx.report.warn("spine-mesh-invalid", "mesh has invalid uvs or triangles; attachment skipped", where);
    return null;
  }
  const source = meshSource(ctx, slot, Array.isArray(mesh.vertices) ? mesh.vertices : [], vertexCount, where);
  if (!source) return null;
  const part = newPart(slot, name, skin, kind, color2);
  part.source = source;
  part.deformKey = deformKey;
  part.spineVertices = sourceVertices(source);
  const shape = { type: "mesh", vertices: [], triangles: triangles.slice() };
  const ref = lookupRegion(ctx, atlas, pages, regionName(att, name, frame), where);
  if (ref) {
    const r = ref.region;
    const pageUvs = [];
    for (let i = 0; i < uvs.length; i += 2) {
      const [qx, qy] = regionImageToPage(r, uvs[i] * r.originalWidth, uvs[i + 1] * r.originalHeight);
      pageUvs.push(clean2(qx / ref.page.uvWidth), clean2(qy / ref.page.uvHeight));
    }
    shape.uvs = pageUvs;
    shape.texture = ref.page.id;
  }
  part.json = { shape };
  if (!ref) part.json.fill = UNTEXTURED_FILL;
  if (source.weighted) {
    const bones = [];
    for (const infl of source.influences) for (const f of infl) if (!bones.includes(f.bone)) bones.push(f.bone);
    const weights = source.influences.map((infl) => {
      const row = new Array(bones.length).fill(0);
      for (const f of infl) row[bones.indexOf(f.bone)] += f.w;
      return row;
    });
    part.json.skin = { bones: bones.map((b) => b.id), weights };
    checkWeightedOffsets(ctx, source, where);
  } else {
    part.json.parent = slot.bone.id;
  }
  return part;
}
function checkWeightedOffsets(ctx, src, where) {
  if (!src.weighted) return;
  let worst = 0;
  for (const infl of src.influences) {
    let wx = 0;
    let wy = 0;
    const pts = infl.map((f) => apply(f.bone.spineWorld, f.x, f.y));
    infl.forEach((f, k) => {
      wx += pts[k][0] * f.w;
      wy += pts[k][1] * f.w;
    });
    infl.forEach((f, k) => worst = Math.max(worst, f.w * Math.hypot(pts[k][0] - wx, pts[k][1] - wy) * ctx.scale));
  }
  if (worst > 1) {
    ctx.report.info(
      "spine-weighted-offsets",
      `the bones' setup positions of some weighted vertices disagree by up to ${fmt2(worst)} px (weighted); Rev2D skins their weighted average, so posed shapes can differ slightly from Spine`,
      where,
      "in Spine, re-bind the mesh weights in the current setup pose"
    );
  }
}
function clippingPart(ctx, slot, name, att, skin, color2, where) {
  const count = num5(att.vertexCount, 0);
  const verts = Array.isArray(att.vertices) ? att.vertices : [];
  if (count < 3) {
    ctx.report.warn("spine-clipping-invalid", "clipping polygon has fewer than 3 vertices; skipped", where);
    return null;
  }
  const source = meshSource(ctx, slot, verts, count, where);
  if (!source) return null;
  const part = newPart(slot, name, skin, "clipping", color2);
  part.source = source;
  part.deformKey = { skin, attachment: name };
  part.spineVertices = sourceVertices(source);
  let parent = slot.bone;
  if (source.weighted) {
    const total = /* @__PURE__ */ new Map();
    for (const infl of source.influences) for (const f of infl) total.set(f.bone, (total.get(f.bone) ?? 0) + f.w);
    parent = [...total.entries()].sort((a, b) => b[1] - a[1])[0][0];
    ctx.report.warn(
      "spine-clipping-weighted",
      `weighted clipping polygon approximated by a polygon following bone "${parent.name}"`,
      where
    );
  }
  part.json = { parent: parent.id, shape: { type: "polygon", points: [] }, fill: "#ffffff", description: `Spine clipping mask (${att.end ? `clips up to slot "${att.end}"` : "clips to the end of the draw order"})` };
  return part;
}
var BOUNDS_FACTOR = 4;
var BOUNDS_MARGIN = 256;
function setupBounds(ctx) {
  const drawn = attachmentBounds(ctx);
  const sk = ctx.json.skeleton;
  if (sk && num5(sk.width, 0) > 0 && num5(sk.height, 0) > 0) {
    const own = { x: num5(sk.x, 0), y: num5(sk.y, 0), width: num5(sk.width, 0), height: num5(sk.height, 0) };
    if (!drawn) return own;
    const unionW = Math.max(own.x + own.width, drawn.x + drawn.width) - Math.min(own.x, drawn.x);
    const unionH = Math.max(own.y + own.height, drawn.y + drawn.height) - Math.min(own.y, drawn.y);
    if (unionW <= BOUNDS_FACTOR * drawn.width + BOUNDS_MARGIN && unionH <= BOUNDS_FACTOR * drawn.height + BOUNDS_MARGIN) return own;
    ctx.report.info(
      "spine-bounds-ignored",
      `the skeleton's bounds (${fmt2(own.width)} x ${fmt2(own.height)} at ${fmt2(own.x)}, ${fmt2(own.y)}) are far larger than its setup attachments (${fmt2(drawn.width)} x ${fmt2(drawn.height)} at ${fmt2(drawn.x)}, ${fmt2(drawn.y)}); the canvas frames the attachments instead`,
      "skeleton",
      "pass a larger padding if animations move the art outside the canvas"
    );
    return drawn;
  }
  if (drawn) return drawn;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of ctx.bones) {
    minX = Math.min(minX, b.spineWorld[4]);
    maxX = Math.max(maxX, b.spineWorld[4]);
    minY = Math.min(minY, b.spineWorld[5]);
    maxY = Math.max(maxY, b.spineWorld[5]);
  }
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}
function attachmentBounds(ctx) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const slot of ctx.slots) {
    for (const p of slot.parts) {
      if (p.kind === "clipping" || slot.setupAttachment !== p.attachmentName || p.sequence && p.sequence.index !== p.sequence.setup) continue;
      for (let i = 0; i + 1 < p.spineVertices.length; i += 2) {
        minX = Math.min(minX, p.spineVertices[i]);
        maxX = Math.max(maxX, p.spineVertices[i]);
        minY = Math.min(minY, p.spineVertices[i + 1]);
        maxY = Math.max(maxY, p.spineVertices[i + 1]);
      }
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}
function finishParts(ctx) {
  for (const slot of ctx.slots) {
    for (const p of slot.parts) {
      const shape = p.json.shape;
      const pts = toCanvas(ctx, p.spineVertices);
      if (shape.type === "polygon") shape.points = pts;
      else shape.vertices = pts;
    }
  }
}
function applyClipping(ctx, width, height) {
  const shown2 = (slot, name, setup) => {
    let toggled = false;
    for (const a of Object.values(ctx.json.animations ?? {})) {
      for (const k of a.slots?.[slot]?.attachment ?? []) if (k.name === name !== (setup === name)) toggled = true;
    }
    return toggled;
  };
  for (const slot of ctx.slots) {
    const clips = slot.parts.filter((p) => p.kind === "clipping");
    clips.forEach((p, n) => {
      const att = findSkinAttachment(ctx, p.skinName, slot.name, p.attachmentName);
      const where = `skins.${p.skinName}.${slot.name}.${p.attachmentName}`;
      const atSetup = slot.setupAttachment === p.attachmentName;
      const toggled = shown2(slot.name, p.attachmentName, slot.setupAttachment);
      if (!atSetup && !toggled) {
        ctx.report.info("spine-clipping-unused", "this clipping attachment is never shown; no mask created", where);
        p.json.description = `${String(p.json.description ?? "")} (never shown in Spine: masks nothing)`.trim();
        return;
      }
      if (n > 0 && clips.slice(0, n).some((c) => c.clip)) {
        ctx.report.warn("spine-clipping-multiple", "several clipping attachments in one slot: only the first is converted", where);
        return;
      }
      const shape = p.json.shape;
      const real = shape.points;
      const count = real.length / 2;
      const r = 4 * Math.max(width, height);
      const open = [];
      for (let i = 0; i < count; i++) {
        const a = 2 * Math.PI * i / count;
        open.push(width / 2 + r * Math.cos(a), height / 2 + r * Math.sin(a));
      }
      p.clip = { real, open, toggled };
      if (!atSetup) shape.points = open;
      if (toggled) {
        ctx.report.info(
          "spine-clipping-animated",
          `animations ${atSetup ? "hide" : "show"} this clipping attachment: its mask polygon switches between the clip outline and an open polygon that clips nothing`,
          where
        );
      }
      const endSlot = att?.end ? ctx.slotByName.get(att.end) : void 0;
      if (att?.end && !endSlot) ctx.report.warn("spine-clipping-end-missing", `end slot "${att.end}" not found; clipping to the end of the draw order`, where);
      const last = endSlot ? endSlot.index : ctx.slots.length - 1;
      let clipped = 0;
      for (let i = slot.index + 1; i <= last; i++) {
        for (const q3 of ctx.slots[i].parts) {
          if (q3.kind === "clipping") continue;
          const mask = q3.json.mask ?? [];
          if (!mask.includes(p.id)) q3.json.mask = [...mask, p.id];
          clipped++;
        }
      }
      ctx.report.count("clippingMasks");
      if (clipped === 0) ctx.report.info("spine-clipping-empty", "the clipping attachment clips no slot", where);
    });
  }
}
function findSkinAttachment(ctx, skin, slot, name) {
  const raw = ctx.json.skins;
  if (Array.isArray(raw)) return raw.find((s) => s.name === skin)?.attachments?.[slot]?.[name];
  return raw?.[skin]?.[slot]?.[name];
}
function readIk(ctx) {
  const list = (ctx.json.ik ?? []).map((k, i) => ({ k, i })).sort((a, b) => num5(a.k.order, 0) - num5(b.k.order, 0) || a.i - b.i);
  const ids = ctx.ikIds;
  for (const { k, i } of list) {
    const where = `ik[${i}] (${k.name})`;
    const bones = (k.bones ?? []).map((n) => ctx.boneByName.get(n));
    const target = ctx.boneByName.get(k.target);
    if (bones.length < 1 || bones.length > 2 || bones.some((b) => !b) || !target) {
      ctx.report.warn("spine-ik-invalid", "IK constraint with missing bones/target or more than 2 bones skipped", where);
      continue;
    }
    const chain = bones;
    if (chain.length === 2 && chain[1].parent !== chain[0]) {
      ctx.report.warn("spine-ik-invalid", `"${chain[1].name}" is not a direct child of "${chain[0].name}"; constraint skipped`, where);
      continue;
    }
    if (k.compress) {
      ctx.report.warn("spine-ik-compress", '"compress" (shrink the bone when the target is closer) is not supported; ignored', where);
    }
    if (k.uniform) {
      ctx.report.warn("spine-ik-uniform", '"uniform" (stretch scaleY too) is not supported; only scaleX stretches', where);
    }
    const pp = chain[0].parent;
    const ppScale = pp ? Math.sqrt(Math.abs(pp.spineWorld[0] * pp.spineWorld[3] - pp.spineWorld[1] * pp.spineWorld[2])) : 1;
    const psx = Math.abs(chain[0].node.scaleX);
    const csx = chain.length === 2 ? Math.abs(chain[1].node.scaleX) : 1;
    const info = {
      name: k.name,
      data: k,
      bones: chain,
      target,
      mix: Math.min(1, Math.max(0, num5(k.mix, 1))),
      softness: Math.max(0, num5(k.softness, 0)),
      bendPositive: k.bendPositive ?? true,
      stretch: effectiveStretch({ bones: chain }, k.stretch ?? false, Math.max(0, num5(k.softness, 0))),
      softnessFactor: ctx.scale * ppScale * psx * ((csx + 1) / 2),
      order: num5(k.order, 0),
      variants: []
    };
    info.variants.push({ id: ids.allocate(k.name), softness: info.softness, bendPositive: info.bendPositive, stretch: info.stretch, base: true });
    if (info.variants[0].id !== k.name) ctx.report.info("spine-id-renamed", `IK constraint "${k.name}" is "${info.variants[0].id}" in Rev2D`, where);
    if (chain.length === 1 && info.softness > 0) ctx.report.info("spine-ik-softness-one-bone", "softness has no effect on one-bone IK", where);
    if (k.stretch && !info.stretch) {
      ctx.report.info(
        "spine-ik-soft-stretch",
        "stretch is on together with softness; Spine's two-bone IK never stretches while softness is on (the softened target stays within reach), so it is imported without stretch",
        where
      );
    }
    if (chain.length === 2) {
      reportIkNonUniformScale(ctx, chain[0], where);
      const offset = Math.abs(chain[1].node.y) * scale0(ctx, chain[0]);
      const stretchKeys = Object.entries(ctx.json.animations ?? {}).filter(([, a]) => (a?.ik?.[k.name] ?? []).some((key) => key.stretch));
      if (offset > 0.1 && (k.stretch || stretchKeys.length)) {
        ctx.report.info(
          "spine-ik-child-offset",
          `"${chain[1].name}" sits ${fmt2(offset)} px off the axis of "${chain[0].name}"; while stretch is on${k.stretch ? "" : ` (animations ${stretchKeys.map(([n]) => n).join(", ")})`} Spine's solve moves it onto the axis, Rev2D keeps the offset, so the chain bends slightly differently`,
          where,
          `set "${chain[1].name}" y to 0 in Spine for an exact conversion`
        );
      }
    }
    ctx.ik.push(info);
    ctx.ikByName.set(k.name, info);
  }
}
function scale0(ctx, b) {
  return ctx.scale * Math.hypot(b.spineWorld[2], b.spineWorld[3]);
}
function reportIkNonUniformScale(ctx, first, where) {
  const near = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) <= 1e-4 * Math.max(1, Math.abs(a), Math.abs(b));
  const chain = [];
  for (let b = first; b; b = b.parent) chain.push(b);
  const reasons = [];
  const own = first.node;
  if (!near(own.scaleX, own.scaleY) || own.shearX !== 0 || own.shearY !== 0) reasons.push(`"${first.name}" has scale ${fmt2(own.scaleX)} x ${fmt2(own.scaleY)}${own.shearX || own.shearY ? " and shear" : ""}`);
  const p = first.parent?.spineWorld;
  if (p) {
    const lx = Math.hypot(p[0], p[1]);
    const ly = Math.hypot(p[2], p[3]);
    const dot = (p[0] * p[2] + p[1] * p[3]) / Math.max(1e-12, lx * ly);
    if (!near(lx, ly) || Math.abs(dot) > 1e-4) reasons.push(`the world transform of "${first.parent.name}" is not a similarity (scale ${fmt2(lx)} x ${fmt2(ly)})`);
  }
  if (reasons.length) {
    ctx.report.warn(
      "spine-ik-nonuniform-scale",
      `${reasons.join("; ")}: Spine solves two-bone IK exactly on the scaled chain, Rev2D's solve is approximate there (SPEC \xA77), so the chain may bend slightly differently in the setup pose`,
      where,
      "scale the bones uniformly in Spine, or check the IK chains after import"
    );
  }
  const anims = [];
  for (const [name, anim] of Object.entries(ctx.json.animations ?? {})) {
    const hit = chain.some((b) => {
      const tl = anim?.bones?.[b.name];
      if (!tl) return false;
      const n = b.node;
      const scale = tl.scale ?? [];
      if (scale.some((k) => !near(n.scaleX * (k.x ?? 1), n.scaleY * (k.y ?? 1)))) return true;
      if ((tl.scalex ?? []).some((k) => !near(n.scaleX * (k.value ?? 1), n.scaleY))) return true;
      if ((tl.scaley ?? []).some((k) => !near(n.scaleX, n.scaleY * (k.value ?? 1)))) return true;
      const shear = [...(tl.shear ?? []).flatMap((k) => [k.x ?? 0, k.y ?? 0]), ...(tl.shearx ?? []).map((k) => k.value ?? 0), ...(tl.sheary ?? []).map((k) => k.value ?? 0)];
      return shear.some((v) => v !== 0);
    });
    if (hit) anims.push(name);
  }
  if (anims.length) {
    const list = anims.length > 8 ? `${anims.slice(0, 8).join(", ")}, ... (+${anims.length - 8})` : anims.join(", ");
    ctx.report.warn(
      "spine-ik-nonuniform-scale",
      `animation${anims.length > 1 ? "s" : ""} ${list} scale${anims.length > 1 ? "" : "s"} "${first.name}" or a bone above it non-uniformly (or shear it): Rev2D's two-bone IK is approximate there (SPEC \xA77), so the chain may bend slightly differently while it does`,
      where,
      "keep IK chain bones and their parents uniformly scaled in Spine, or check those animations after import"
    );
  }
}
function ikJson(ctx, k) {
  return k.variants.map((v) => {
    const out = { id: v.id, bones: k.bones.map((b) => b.id), target: k.target.id };
    const mix = v.base ? k.mix : 0;
    if (mix !== 1) out.mix = mix;
    out.bendPositive = !v.bendPositive;
    if (v.stretch) out.stretch = true;
    if (k.bones.length === 2 && v.softness > 0) out.softness = v.softness * k.softnessFactor;
    void ctx;
    return out;
  });
}
var SKIPPED_CONSTRAINT = {
  transform: "spine-transform-constraint",
  path: "spine-path-constraint",
  physics: "spine-physics-constraint"
};
function reportOtherConstraints(ctx) {
  const kinds = [
    ["transform", "transform constraint"],
    ["path", "path constraint"],
    ["physics", "physics constraint"]
  ];
  for (const [key, label] of kinds) {
    const list = ctx.json[key] ?? [];
    list.forEach((c, i) => {
      const where = `${key}[${i}] (${c.name})`;
      if (key === "transform" && ctx.transformEmulated.has(i)) return;
      if (key === "transform" && ctx.transformInactive.has(i)) {
        ctx.report.info("spine-constraint-skin-inactive", `transform constraint "${c.name}" belongs to skins that were not imported, so it is inactive (as in Spine with this skin)`, where);
        return;
      }
      if (key === "transform" && ctx.transformHandled.has(i)) {
        ctx.report.info(
          "spine-transform-baked",
          `translate-only transform constraint "${c.name}" converted into the translation of ${c.bones?.map((b) => `"${b}"`).join(", ")} (setup pose and animations; sampled where its target moves)`,
          where,
          "moving the target bone in Rev2D no longer drags the constrained bones along; edit their translation tracks instead"
        );
        ctx.report.count("bakedConstraints.transform");
        return;
      }
      const reason = key === "transform" ? ctx.transformSkipReasons?.get(i) : void 0;
      const active = constraintActive2(key, c);
      ctx.report.warn(
        SKIPPED_CONSTRAINT[key],
        `${label} "${c.name}" is not supported and was skipped${reason ? ` (${reason})` : ""}${active ? "; the setup pose differs where it moves bones" : "; it is inactive in the setup pose"}`,
        where,
        key === "physics" ? "Rev2D physics drives parameters: rebuild the motion with a physics group and bindings" : "bake its effect into bone keys in Spine before exporting"
      );
      ctx.report.count(`skippedConstraints.${key}`);
    });
  }
}
function constraintActive2(kind, c) {
  const n = (k, d) => num5(c[k], d);
  if (kind === "transform") {
    const legacy = ["rotateMix", "translateMix", "scaleMix", "shearMix"];
    if (legacy.some((k) => k in c)) return legacy.some((k) => n(k, 1) !== 0);
    const mixX = n("mixX", 1);
    const mixScaleX = n("mixScaleX", 1);
    return [n("mixRotate", 1), mixX, n("mixY", mixX), mixScaleX, n("mixScaleY", mixScaleX), n("mixShearY", 1)].some((m) => m !== 0);
  }
  if (kind === "path") {
    const legacy = ["rotateMix", "translateMix"];
    if (legacy.some((k) => k in c)) return legacy.some((k) => n(k, 1) !== 0);
    const mixX = n("mixX", 1);
    return [n("mixRotate", 1), mixX, n("mixY", mixX)].some((m) => m !== 0);
  }
  return n("mix", 1) !== 0;
}

// src/interop/spine/bake.ts
var MIN_REFINE = 1 / 480;

// src/interop/live2d/params.ts
var LIVE2D_STANDARD_PARAMS = Object.freeze(
  Object.fromEntries(
    [
      ["ParamAngleX", -30, 0, 30, "Angle X"],
      ["ParamAngleY", -30, 0, 30, "Angle Y"],
      ["ParamAngleZ", -30, 0, 30, "Angle Z"],
      ["ParamEyeLOpen", 0, 1, 1, "Left eye Open/Close"],
      ["ParamEyeLSmile", 0, 0, 1, "Left eye Smiling"],
      ["ParamEyeROpen", 0, 1, 1, "Right eye Open/Close"],
      ["ParamEyeRSmile", 0, 0, 1, "Right eye Smiling"],
      ["ParamEyeBallX", -1, 0, 1, "Eyeball X"],
      ["ParamEyeBallY", -1, 0, 1, "Eyeball Y"],
      ["ParamEyeBallForm", -1, 0, 1, "Eyeball scaling"],
      ["ParamBrowLY", -1, 0, 1, "Left eyebrow Up/Down"],
      ["ParamBrowRY", -1, 0, 1, "Right eyebrow Up/Down"],
      ["ParamBrowLX", -1, 0, 1, "Left eyebrow Left/Right"],
      ["ParamBrowRX", -1, 0, 1, "Right eyebrow Left/Right"],
      ["ParamBrowLAngle", -1, 0, 1, "Left eyebrow Angle"],
      ["ParamBrowRAngle", -1, 0, 1, "Right eyebrow Angle"],
      ["ParamBrowLForm", -1, 0, 1, "Left eyebrow Deformation"],
      ["ParamBrowRForm", -1, 0, 1, "Right eyebrow Deformation"],
      ["ParamMouthForm", -1, 0, 1, "Mouth Deformation"],
      ["ParamMouthOpenY", 0, 0, 1, "Mouth Open/Close"],
      ["ParamCheek", 0, null, 1, "Cheek"],
      ["ParamBodyAngleX", -10, 0, 10, "Body rotation X"],
      ["ParamBodyAngleY", -10, 0, 10, "Body rotation Y"],
      ["ParamBodyAngleZ", -10, 0, 10, "Body rotation Z"],
      ["ParamBreath", 0, 0, 1, "Breath"],
      ["ParamArmLA", -30, 0, 30, "Left arm A"],
      ["ParamArmRA", -30, 0, 30, "Right arm A"],
      ["ParamArmLB", -30, 0, 30, "Left arm B"],
      ["ParamArmRB", -30, 0, 30, "Right arm B"],
      ["ParamHandL", -10, 0, 10, "Left hand"],
      ["ParamHandR", -10, 0, 10, "Right hand"],
      ["ParamHairFront", -1, 0, 1, "Hair sway Front"],
      ["ParamHairSide", -1, 0, 1, "Hair sway Sideways"],
      ["ParamHairBack", -1, 0, 1, "Hair sway Back"],
      ["ParamHairFluffy", -1, 0, 1, "Hair sway Fluffy"],
      ["ParamShoulderY", -10, 0, 10, "Shrug"],
      ["ParamBustX", -1, 0, 1, "Breast physics X"],
      ["ParamBustY", -1, 0, 1, "Breast physics Y"],
      ["ParamBaseX", -10, 0, 10, "Overall Left/right"],
      ["ParamBaseY", -10, 0, 10, "Overall Up/down"]
    ].map(([id, min, def, max, name]) => [id, Object.freeze({ min, default: def, max, name })])
  )
);
function freezeMap(toLive2d) {
  const fromLive2d = {};
  for (const [rev, l2d] of Object.entries(toLive2d)) fromLive2d[l2d] = rev;
  return Object.freeze({ toLive2d: Object.freeze({ ...toLive2d }), fromLive2d: Object.freeze(fromLive2d) });
}
var STANDARD_PARAM_MAP = freezeMap(
  Object.fromEntries(
    Object.keys(LIVE2D_STANDARD_PARAMS).map((l2d) => [l2d === "ParamMouthOpenY" ? "MouthOpen" : l2d.slice("Param".length), l2d])
  )
);
var IDENTITY_PARAM_MAP = freezeMap({});

// src/interop/live2d/curves.ts
var THIRD = 1 / 3;
var c12 = 1.70158;
var c22 = c12 * 1.525;
var c32 = c12 + 1;
var HALF_PI = Math.PI / 2;
var BOUNCE_N = 7.5625;
var BOUNCE_D = 2.75;
var EASE_MODELS = {
  inQuad: { f: (s) => s * s, df: (s) => 2 * s, exact: true },
  outQuad: { f: (s) => 1 - (1 - s) * (1 - s), df: (s) => 2 * (1 - s), exact: true },
  inOutQuad: { f: (s) => s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2, df: (s) => s < 0.5 ? 4 * s : 4 * (1 - s), kinks: [0.5], exact: true },
  inCubic: { f: (s) => s * s * s, df: (s) => 3 * s * s, exact: true },
  outCubic: { f: (s) => 1 - Math.pow(1 - s, 3), df: (s) => 3 * (1 - s) * (1 - s), exact: true },
  inOutCubic: { f: (s) => s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2, df: (s) => s < 0.5 ? 12 * s * s : 3 * Math.pow(2 - 2 * s, 2), kinks: [0.5], exact: true },
  inBack: { f: (s) => c32 * s * s * s - c12 * s * s, df: (s) => 3 * c32 * s * s - 2 * c12 * s, exact: true },
  outBack: { f: (s) => 1 + c32 * Math.pow(s - 1, 3) + c12 * Math.pow(s - 1, 2), df: (s) => 3 * c32 * (s - 1) * (s - 1) + 2 * c12 * (s - 1), exact: true },
  inOutBack: {
    f: (s) => s < 0.5 ? Math.pow(2 * s, 2) * ((c22 + 1) * 2 * s - c22) / 2 : (Math.pow(2 * s - 2, 2) * ((c22 + 1) * (s * 2 - 2) + c22) + 2) / 2,
    df: (s) => {
      if (s < 0.5) return 12 * (c22 + 1) * s * s - 4 * c22 * s;
      const w = 2 * s - 2;
      return 3 * (c22 + 1) * w * w + 2 * c22 * w;
    },
    kinks: [0.5],
    exact: true
  },
  outBounce: {
    f: (s) => {
      if (s < 1 / BOUNCE_D) return BOUNCE_N * s * s;
      if (s < 2 / BOUNCE_D) return BOUNCE_N * (s - 1.5 / BOUNCE_D) ** 2 + 0.75;
      if (s < 2.5 / BOUNCE_D) return BOUNCE_N * (s - 2.25 / BOUNCE_D) ** 2 + 0.9375;
      return BOUNCE_N * (s - 2.625 / BOUNCE_D) ** 2 + 0.984375;
    },
    df: (s) => {
      if (s < 1 / BOUNCE_D) return 2 * BOUNCE_N * s;
      if (s < 2 / BOUNCE_D) return 2 * BOUNCE_N * (s - 1.5 / BOUNCE_D);
      if (s < 2.5 / BOUNCE_D) return 2 * BOUNCE_N * (s - 2.25 / BOUNCE_D);
      return 2 * BOUNCE_N * (s - 2.625 / BOUNCE_D);
    },
    kinks: [1 / BOUNCE_D, 2 / BOUNCE_D, 2.5 / BOUNCE_D],
    exact: true
  },
  inSine: { f: (s) => 1 - Math.cos(s * HALF_PI), df: (s) => HALF_PI * Math.sin(s * HALF_PI), exact: false },
  outSine: { f: (s) => Math.sin(s * HALF_PI), df: (s) => HALF_PI * Math.cos(s * HALF_PI), exact: false },
  inOutSine: { f: (s) => -(Math.cos(Math.PI * s) - 1) / 2, df: (s) => HALF_PI * Math.sin(Math.PI * s), exact: false },
  outElastic: { f: (s) => easeFn("outElastic")(s), exact: false }
};

// src/interop/live2d/physics3.ts
var DEG_PER_RAD = 180 / Math.PI;

// src/interop/detect.ts
function isAtlasName(name) {
  return /\.atlas(\.txt)?$/i.test(name);
}

// src/node/interop.ts
var InteropError = class extends Error {
  constructor(message, kind, hint, files = [], diagnostics = []) {
    super(message);
    this.kind = kind;
    this.hint = hint;
    this.files = files;
    this.diagnostics = diagnostics;
  }
  kind;
  hint;
  files;
  diagnostics;
};
var errorText = (e) => e instanceof Error ? e.message : String(e);
function outputBytes(f) {
  return f.bytes ?? Buffer.from(f.text ?? "", "utf8");
}
function safeRel(rel) {
  const segments = rel.split("/");
  if (!rel || path.isAbsolute(rel) || /^[a-zA-Z]:/.test(rel) || segments.some((s) => s === "" || s === "." || s === ".." || s.includes("\\"))) {
    throw new InteropError(`refusing to write the output file "${rel}": output paths must be relative and stay inside the output directory`, "invalid");
  }
  return segments;
}
async function planOutputFiles(dir, files) {
  const st = await stat(dir).catch(() => null);
  if (st && !st.isDirectory()) throw new InteropError(`${dir} is a file, not a directory`, "invalid", "choose an output directory");
  const out = [];
  for (const f of files) {
    const abs = path.join(dir, ...safeRel(f.path));
    const bytes = outputBytes(f);
    const cur = await stat(abs).catch(() => null);
    if (cur?.isDirectory()) throw new InteropError(`${abs} is a directory`, "invalid", "remove or rename it, or write into another directory");
    const existing = cur ? await readFile(abs).catch(() => null) : null;
    const status = existing === null ? "new" : Buffer.from(bytes).equals(existing) ? "unchanged" : "replaced";
    out.push({ path: abs, rel: f.path, status, bytes: bytes.length });
  }
  return out;
}
async function writeOutputFiles(dir, files, opts) {
  const plan = await planOutputFiles(dir, files);
  const clashes = plan.filter((p) => p.status === "replaced");
  if (clashes.length && !opts.overwrite) {
    throw new InteropError(
      `files already exist: ${clashes.map((c) => c.path).join(", ")}; nothing was written`,
      "exists",
      "allow overwriting (CLI --force, MCP overwrite: true), or write into another directory",
      clashes.map((c) => c.path)
    );
  }
  if (!opts.dryRun) {
    for (let i = 0; i < files.length; i++) {
      if (plan[i].status === "unchanged") continue;
      try {
        await mkdir(path.dirname(plan[i].path), { recursive: true });
        await writeFile(plan[i].path, outputBytes(files[i]));
      } catch (e) {
        throw new InteropError(`cannot write ${plan[i].path}: ${errorText(e)}`, "invalid", "check that the directory is writable and the file is not open in another program");
      }
    }
  }
  return plan;
}
var SPINE_MODEL_PRECISION = 5;
function spineModelText(doc) {
  return formatModelJson(doc, { precision: SPINE_MODEL_PRECISION });
}
function skeletonStem(file) {
  return path.basename(file).replace(/\.(json|skel)$/i, "") || "spine";
}
function atlasCandidates(skeleton) {
  const stem = skeletonStem(skeleton);
  const bases = [stem, stem.replace(/[-_.](pro|ess|ent)$/i, "")].filter((b, i, a) => b && a.indexOf(b) === i);
  return bases.flatMap((b) => [`${b}.atlas`, `${b}.atlas.txt`, `${b}-pma.atlas`, `${b}-pma.atlas.txt`]);
}
function findSpineAtlas(skeletonAbs) {
  const dir = path.dirname(skeletonAbs);
  let names = [];
  try {
    names = readdirSync(dir);
  } catch {
  }
  const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
  for (const c of atlasCandidates(skeletonAbs)) {
    const hit = lower.get(c.toLowerCase());
    if (hit && statSync(path.join(dir, hit), { throwIfNoEntry: false })?.isFile()) return { atlas: path.join(dir, hit), notes: [] };
  }
  const atlases = names.filter((n) => isAtlasName(n)).sort();
  if (atlases.length === 1) return { atlas: path.join(dir, atlases[0]), notes: [`using ${atlases[0]}, the only atlas next to the skeleton`] };
  if (atlases.length > 1) {
    throw new InteropError(
      `several atlases next to ${path.basename(skeletonAbs)} (${atlases.join(", ")}) and none is named after it`,
      "usage",
      "name the atlas explicitly (CLI --atlas <file>, MCP atlas)"
    );
  }
  return {
    atlas: null,
    notes: [
      `no atlas found next to ${path.basename(skeletonAbs)} (looked for ${atlasCandidates(skeletonAbs).slice(0, 2).join(", ")}): region and mesh attachments are imported untextured; name the atlas explicitly if it lives elsewhere`
    ]
  };
}
async function readText(abs, what) {
  try {
    const text = await readFile(abs, "utf8");
    return text.charCodeAt(0) === 65279 ? text.slice(1) : text;
  } catch (e) {
    const code = e.code;
    if (code === "ENOENT") throw new InteropError(`${what} not found: ${abs}`, "not-found", "check the path (relative paths resolve against the working directory)");
    if (code === "EISDIR") throw new InteropError(`${what} ${abs} is a directory`, "invalid", "give the path of the file");
    throw new InteropError(`cannot read ${what} ${abs}: ${errorText(e)}`, "invalid");
  }
}
async function readAtlasPages(atlasText, atlasAbs, skeletonAbs) {
  let pageNames;
  try {
    pageNames = atlas_exports.parseAtlas(atlasText).pages.map((p) => p.name);
  } catch (e) {
    throw new InteropError(`${atlasAbs} is not a readable Spine atlas: ${errorText(e)}`, "invalid", "pass the .atlas file Spine wrote next to the skeleton JSON");
  }
  const pages = {};
  const files = [];
  const notes = [];
  for (const name of pageNames) {
    const tries = [path.resolve(path.dirname(atlasAbs), name), path.resolve(path.dirname(skeletonAbs), path.basename(name))];
    const found = tries.find((p) => statSync(p, { throwIfNoEntry: false })?.isFile());
    if (!found) {
      notes.push(`atlas page ${name} not found next to the atlas: its regions are imported untextured`);
      continue;
    }
    try {
      pages[name] = decodePNG(await readFile(found));
      files.push(found);
    } catch (e) {
      notes.push(`atlas page ${found} cannot be decoded (${errorText(e)}; only PNG pages are supported): its regions are imported untextured`);
    }
  }
  return { pages, files, notes };
}
async function importSpineFile(skeletonPath, opts = {}) {
  const skeletonAbs = path.resolve(skeletonPath);
  if (/\.skel(\.bytes)?$/i.test(skeletonAbs)) {
    throw new InteropError(`${path.basename(skeletonAbs)} is a binary skeleton; only Spine JSON exports are supported`, "invalid", "export the skeleton as JSON from Spine (Export > JSON), with the texture atlas");
  }
  const skeleton = await readText(skeletonAbs, "skeleton");
  const notes = [];
  let atlasAbs = null;
  if (opts.atlas !== void 0) {
    atlasAbs = path.resolve(opts.atlas);
  } else {
    const found = findSpineAtlas(skeletonAbs);
    atlasAbs = found.atlas;
    notes.push(...found.notes);
  }
  let atlas;
  let pages = {};
  let pageFiles = [];
  if (atlasAbs) {
    atlas = await readText(atlasAbs, "atlas");
    const read = await readAtlasPages(atlas, atlasAbs, skeletonAbs);
    pages = read.pages;
    pageFiles = read.files;
    notes.push(...read.notes);
  }
  let result;
  try {
    result = importSpine({ skeleton, atlas, pages, name: opts.name ?? skeletonStem(skeletonAbs), skin: opts.skin, scale: opts.scale, padding: opts.padding });
  } catch (e) {
    throw new InteropError(errorText(e).replace(/^importSpine: /, ""), "invalid", "the skeleton must be a Spine 3.8 - 4.2 JSON export");
  }
  return { doc: result.doc, files: result.files, report: result.report, sources: { skeleton: skeletonAbs, atlas: atlasAbs, pages: pageFiles }, notes };
}

// src/node/load.ts
import { readdirSync as readdirSync2, statSync as statSync2 } from "node:fs";
import { readFile as readFile2 } from "node:fs/promises";
import path2 from "node:path";
function hasErrors(diags) {
  return diags.some((d) => d.severity === "error");
}
async function loadModelFile(file) {
  const abs = path2.resolve(file);
  let text;
  try {
    text = await readFile2(abs, "utf8");
  } catch (e) {
    return emptyResult(abs, path2.dirname(abs), [unreadableModel(abs, e)]);
  }
  const result = parseModelText(text);
  return finishLoad(abs, path2.dirname(abs), result.model, result.diagnostics);
}
function modelFilesIn(dir) {
  try {
    return readdirSync2(dir).filter((n) => n.toLowerCase().endsWith(".r2d.json")).sort();
  } catch {
    return [];
  }
}
function unreadableModel(abs, e) {
  const isDir = e.code === "EISDIR" || (statSync2(abs, { throwIfNoEntry: false })?.isDirectory() ?? false);
  const dir = isDir ? abs : path2.dirname(abs);
  const files = modelFilesIn(dir).map((n) => path2.join(dir, n));
  const list = files.length > 12 ? `${files.slice(0, 12).join(", ")}, ... (+${files.length - 12})` : files.join(", ");
  if (isDir) {
    const hint = files.length === 1 ? `did you mean ${files[0]}?` : files.length ? `model files in it: ${list}` : "it contains no *.r2d.json file; give the path of a model file";
    return { severity: "error", code: "file-not-found", message: `${abs} is a directory, not a model file`, path: "", hint };
  }
  const diag = { severity: "error", code: "file-not-found", message: `cannot read ${abs}: ${e.message}`, path: "" };
  if (e.code === "ENOENT" && files.length) diag.hint = `model files in ${dir}: ${list}`;
  return diag;
}
function emptyResult(file, baseDir, diagnostics) {
  return { file, baseDir, model: null, diagnostics, textures: {}, textureInfo: {}, rig: null };
}
async function finishLoad(file, baseDir, model, diagnostics) {
  if (!model) return emptyResult(file, baseDir, diagnostics);
  const { textures, textureInfo, diagnostics: texDiags } = await loadTextures(model, baseDir);
  const all = [...diagnostics, ...texDiags];
  if (hasErrors(texDiags)) return { file, baseDir, model, diagnostics: all, textures, textureInfo, rig: null };
  let rig = null;
  try {
    rig = new Rig(model, { textures: textureInfo });
  } catch (e) {
    all.push({ severity: "error", code: "rig-compile", message: e.message, path: "" });
  }
  return { file, baseDir, model, diagnostics: all, textures, textureInfo, rig };
}
async function loadTextures(model, baseDir) {
  const textures = {};
  const textureInfo = {};
  const diagnostics = [];
  await Promise.all(
    model.textures.map(async (tex, i) => {
      try {
        const bytes = await readTextureBytes(tex.path, baseDir);
        const img = decodePNG(bytes);
        textures[tex.id] = img;
        textureInfo[tex.id] = { width: img.width, height: img.height };
        if (tex.width && tex.width !== img.width || tex.height && tex.height !== img.height) {
          diagnostics.push({
            severity: "warning",
            code: "texture-size-mismatch",
            message: `texture "${tex.id}" is ${img.width}x${img.height} but declares ${tex.width ?? "?"}x${tex.height ?? "?"}`,
            path: `/textures/${i}`,
            hint: "remove width/height or fix them; the decoded size is used"
          });
        }
      } catch (e) {
        diagnostics.push({
          severity: "error",
          code: "texture-load",
          message: `cannot load texture "${tex.id}" from "${tex.path.startsWith("data:") ? "data URI" : tex.path}": ${e.message}`,
          path: `/textures/${i}/path`,
          hint: "paths are relative to the model file; only PNG is supported"
        });
      }
    })
  );
  return { textures, textureInfo, diagnostics };
}
async function readTextureBytes(src, baseDir) {
  if (src.startsWith("data:")) {
    const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(src);
    if (!m) throw new Error("malformed data URI");
    return m[2] ? Buffer.from(m[3], "base64") : Buffer.from(decodeURIComponent(m[3]), "latin1");
  }
  return readFile2(path2.resolve(baseDir, src));
}

// src/api/errors.ts
var ApiError = class extends Error {
  constructor(message, diagnostics = [], hint) {
    super(message);
    this.diagnostics = diagnostics;
    this.hint = hint;
  }
  diagnostics;
  hint;
};
function idHint2(got, options, noun) {
  return suggest(got, options) ?? (options.length ? `available ${noun}: ${listIds(options)}` : `the model has no ${noun}`);
}
function listIds(ids, max = 40) {
  return ids.length <= max ? ids.join(", ") : `${ids.slice(0, max).join(", ")}, ... (+${ids.length - max})`;
}
function show2(v) {
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") return String(v);
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
}
function fmtNum2(v, digits = 3) {
  const r = Number(v.toFixed(digits));
  return Object.is(r, -0) ? "0" : String(r);
}
function shareText(count, total) {
  if (total <= 1) return "this frame";
  if (count === total) return `all ${total} frames`;
  if (total <= 20) return `${count} of ${total} frames`;
  return `${count} of ${total} frames (${Math.round(count / total * 100)}%)`;
}

// src/api/layers.ts
var LAYER_SYNTAX = '"id" or "id@weight" (weight 0..1), plus comma options: add | override (param tracks add on top of the layers below instead of replacing them), start=<s> (global time the layer starts; a looping layer also plays before it, phase-shifted, unless once), once (the layer contributes nothing before its start and, if it does not loop, after its end, instead of holding its first/last key), time=<s> (fixed layer time); e.g. "talk@0.8,add", "wink,once,start=2.5", "talk,add,once,start=1"';
var OPTION_NAMES = ["add", "override", "once", "hold", "start", "time"];
var OPTION_FORMS = "options: add, override, once, hold, start=<seconds>, time=<seconds>";
var LAYER_FORMS = `use ${LAYER_SYNTAX}, or an object {"id": "idle", "weight": 0.5, "mode": "add", "start": 1, "hold": false, "time": 1}`;
var OBJECT_KEYS = ["id", "time", "weight", "mode", "start", "hold"];
function parseLayerSpec(model, spec) {
  const { layer, weightText } = parseLayerText(spec, model);
  return checkLayer(model, layer, spec, weightText);
}
function parseLayerText(spec, model) {
  if (typeof spec !== "string") throw new ApiError(`bad animation layer ${show2(spec)}`, [], LAYER_FORMS);
  const [head, ...options] = spec.split(",").map((s) => s.trim());
  const at = head.lastIndexOf("@");
  const id = (at >= 0 ? head.slice(0, at) : head).trim();
  if (!id) {
    const first = model?.animations[0]?.id ?? "idle";
    throw new ApiError(`animation layer "${spec}" names no animation`, [], `start with an animation id, e.g. "${first}" or "${first}@0.5"`);
  }
  const layer = { id };
  let weightText;
  if (at >= 0) {
    weightText = head.slice(at + 1);
    layer.weight = weightText.trim() === "" ? NaN : Number(weightText);
  }
  const seen = /* @__PURE__ */ new Set();
  for (const raw of options) {
    if (raw === "") throw new ApiError(`empty option in animation layer "${spec}" (two commas in a row, or a trailing comma)`, [], OPTION_FORMS);
    const eq = raw.indexOf("=");
    const name = (eq < 0 ? raw : raw.slice(0, eq)).trim();
    const value = eq < 0 ? void 0 : raw.slice(eq + 1).trim();
    if (!OPTION_NAMES.includes(name)) {
      const mean = suggest(name, OPTION_NAMES);
      throw new ApiError(`unknown option "${raw}" in animation layer "${spec}"`, [], mean ? `${mean} (${OPTION_FORMS})` : OPTION_FORMS);
    }
    const group = name === "add" || name === "override" ? "mode" : name === "once" || name === "hold" ? "hold" : name;
    if (seen.has(group)) {
      const what = group === "mode" ? '"add"/"override"' : group === "hold" ? '"once"/"hold"' : `"${name}"`;
      throw new ApiError(`animation layer "${spec}" gives ${what} more than once`, [], "give each option at most once");
    }
    seen.add(group);
    if (name === "start" || name === "time") {
      const v = value === void 0 || value === "" ? NaN : Number(value);
      if (!Number.isFinite(v)) {
        throw new ApiError(`option "${raw}" in animation layer "${spec}" needs a number of seconds`, [], `e.g. "${id},${name}=1.5"`);
      }
      layer[name] = v;
      continue;
    }
    if (value !== void 0) throw new ApiError(`option "${name}" in animation layer "${spec}" takes no value`, [], `write ",${name}" (${OPTION_FORMS})`);
    if (name === "add" || name === "override") layer.mode = name;
    else layer.hold = name === "hold";
  }
  return { layer, weightText };
}
function toLayer(model, entry) {
  if (typeof entry === "string") return parseLayerSpec(model, entry);
  if (entry === null || typeof entry !== "object" || Array.isArray(entry) || typeof entry.id !== "string") {
    throw new ApiError(`bad animation layer ${show2(entry)}`, [], LAYER_FORMS);
  }
  const obj = entry;
  const id = obj.id;
  for (const key of Object.keys(obj)) {
    if (!OBJECT_KEYS.includes(key)) {
      throw new ApiError(`animation layer "${id}": unknown field "${key}"`, [], suggest(key, OBJECT_KEYS) ?? `fields: ${OBJECT_KEYS.join(", ")}`);
    }
  }
  for (const key of ["time", "weight", "start"]) {
    const v = obj[key];
    if (v !== void 0 && typeof v !== "number") throw new ApiError(`animation layer "${id}": ${key} must be a number, got ${show2(v)}`, [], LAYER_FORMS);
  }
  if (obj.mode !== void 0 && obj.mode !== "add" && obj.mode !== "override") {
    throw new ApiError(`animation layer "${id}": mode must be "override" or "add", got ${show2(obj.mode)}`, [], "add = param tracks add (value - default) on top of the layers below; override (default) = blend toward the track value");
  }
  if (obj.hold !== void 0 && typeof obj.hold !== "boolean") {
    throw new ApiError(`animation layer "${id}": hold must be true or false, got ${show2(obj.hold)}`, [], "hold false = a non-looping layer stops affecting the pose after its end");
  }
  const layer = { id };
  if (obj.time !== void 0) layer.time = obj.time;
  if (obj.weight !== void 0) layer.weight = obj.weight;
  if (obj.mode !== void 0) layer.mode = obj.mode;
  if (obj.start !== void 0) layer.start = obj.start;
  if (obj.hold !== void 0) layer.hold = obj.hold;
  return checkLayer(model, layer, id, void 0);
}
function checkLayer(model, layer, label, weightText) {
  const anim = model.animations.find((a) => a.id === layer.id);
  if (!anim) {
    throw new ApiError(`unknown animation "${layer.id}"`, [], idHint2(layer.id, model.animations.map((a) => a.id), "animations"));
  }
  const w = layer.weight;
  if (w !== void 0 && !(Number.isFinite(w) && w >= 0 && w <= 1)) {
    throw new ApiError(
      `weight of animation layer "${label}" must be a number within 0..1, got ${weightText !== void 0 ? JSON.stringify(weightText) : w}`,
      [],
      `e.g. "${layer.id}@0.5" or {"id": "${layer.id}", "weight": 0.5}`
    );
  }
  if (layer.time !== void 0 && !Number.isFinite(layer.time)) {
    throw new ApiError(`time of animation layer "${label}" must be a finite number of seconds, got ${layer.time}`, [], `e.g. {"id": "${layer.id}", "time": 0.5}`);
  }
  if (layer.start !== void 0 && !Number.isFinite(layer.start)) {
    throw new ApiError(`start of animation layer "${label}" must be a finite number of seconds, got ${layer.start}`, [], `e.g. "${layer.id},start=1.5"`);
  }
  if (layer.time !== void 0 && layer.start !== void 0) {
    throw new ApiError(`animation layer "${label}" sets both start and time`, [], "time fixes the layer clock, so start would be ignored: drop one of them");
  }
  if (layer.hold === false && anim.loop && !(layer.start !== void 0 && layer.start > 0)) {
    throw new ApiError(
      `"once" has no effect on looping animation "${anim.id}" without a start > 0: a loop never ends, so "once" can only silence it before its start`,
      [],
      `to start the loop later, give a start: "${anim.id},once,start=2" or {"id": "${anim.id}", "hold": false, "start": 2} (nothing before 2 s, then it loops); otherwise drop "once" (to stop a looping layer, remove it or give it weight 0)`
    );
  }
  return layer;
}
function formatLayerLabel(layer) {
  if (typeof layer === "string") return layer;
  const flags = [];
  if (layer.mode === "add") flags.push("add");
  if (layer.hold === false) flags.push("once");
  if (layer.start !== void 0 && layer.start !== 0) flags.push(`start ${fmtNum2(layer.start)}s`);
  if (layer.time !== void 0) flags.push(`t=${fmtNum2(layer.time)}s`);
  const weight = layer.weight !== void 0 && layer.weight !== 1 ? `@${fmtNum2(layer.weight)}` : "";
  return `${layer.id}${weight}${flags.length ? `(${flags.join(", ")})` : ""}`;
}

// src/api/pose.ts
function requireRig(m) {
  if (!m.rig || hasErrors(m.diagnostics)) {
    throw new ApiError(
      `model has errors:
${formatDiagnostics(m.diagnostics.filter((d) => d.severity === "error"))}`,
      m.diagnostics
    );
  }
  return m.rig;
}
function checkTime(time3, what = "time") {
  if (typeof time3 !== "number" || !Number.isFinite(time3) || time3 < 0) {
    throw new ApiError(`${what} must be a finite number of seconds >= 0, got ${show2(time3)}`, [], "time is measured from the start of the animations (physics is simulated from t = 0)");
  }
  return time3;
}
function checkParams2(model, params) {
  const ids = model.parameters.map((p) => p.id);
  for (const [id, value] of Object.entries(params ?? {})) {
    if (!ids.includes(id)) throw new ApiError(`unknown parameter "${id}"`, [], idHint2(id, ids, "parameters"));
    if (typeof value !== "number" || !Number.isFinite(value)) {
      const p = model.parameters.find((q3) => q3.id === id);
      throw new ApiError(`parameter "${id}" needs a finite number, got ${show2(value)}`, [], `its range is ${p.min}..${p.max}`);
    }
  }
}
function toPoseOptions(model, input) {
  const time3 = checkTime(input.time ?? 0);
  const animations = (input.animations ?? []).map((a) => toLayer(model, a));
  checkParams2(model, input.params);
  return { time: time3, animations, params: input.params, physics: input.physics };
}

// src/api/sampling.ts
var MAX_SAMPLE_TIMES = 2e3;
function planSamples(model, input) {
  const anim = model.animations.find((a) => a.id === input.animation);
  if (!anim) throw new ApiError(`unknown animation "${input.animation}"`, [], idHint2(String(input.animation), model.animations.map((a) => a.id), "animations"));
  if (input.frames !== void 0 && !(Number.isInteger(input.frames) && input.frames >= 1)) {
    throw new ApiError(`frames must be a whole number >= 1, got ${show2(input.frames)}`, [], "e.g. frames 8");
  }
  if (input.fps !== void 0 && !(typeof input.fps === "number" && Number.isFinite(input.fps) && input.fps > 0)) {
    throw new ApiError(`fps must be a number > 0, got ${show2(input.fps)}`, [], `e.g. fps ${model.meta.fps} (the model's meta.fps)`);
  }
  let times;
  let fullLoop = false;
  let fps = input.fps ?? model.meta.fps;
  let end;
  if (input.times !== void 0) {
    const extra = ["frames", "fps", "from", "to"].filter((k) => input[k] !== void 0);
    if (extra.length) throw new ApiError(`times lists the sample times itself; drop ${extra.join(", ")}`, [], "use either times, or frames/fps with from/to");
    if (!Array.isArray(input.times) || input.times.length === 0) throw new ApiError(`times must be a non-empty list of seconds, got ${show2(input.times)}`, [], "e.g. [0, 0.5, 1]");
    if (input.times.length > MAX_SAMPLE_TIMES) throw new ApiError(`${input.times.length} times is too many (max ${MAX_SAMPLE_TIMES})`);
    times = input.times.map((t, i) => checkTime(t, `times[${i}]`));
    end = times[times.length - 1];
  } else {
    const from = checkTime(input.from ?? 0, "from");
    const to = input.to ?? anim.duration;
    if (typeof to !== "number" || !Number.isFinite(to)) throw new ApiError(`to must be a finite number of seconds, got ${show2(to)}`, [], `e.g. to ${fmtNum2(anim.duration)} (the duration of "${anim.id}")`);
    if (!(to > from)) throw new ApiError(`to (${fmtNum2(to)}) must be greater than from (${fmtNum2(from)})`, [], `"${anim.id}" lasts ${fmtNum2(anim.duration)}s; e.g. from 0 to ${fmtNum2(anim.duration)}`);
    const span = to - from;
    fullLoop = anim.loop && Math.abs(span - anim.duration) < 1e-9;
    const count = input.frames ?? Math.max(1, Math.round(span * fps) + (fullLoop ? 0 : 1));
    if (count > MAX_SAMPLE_TIMES) throw new ApiError(`${count} frames is too many (max ${MAX_SAMPLE_TIMES})`, [], "lower fps or frames, or narrow from/to");
    times = [];
    for (let i = 0; i < count; i++) {
      const t = fullLoop || count === 1 ? from + span * i / count : from + span * i / (count - 1);
      times.push(+t.toFixed(6));
    }
    if (input.fps === void 0 && input.frames !== void 0) fps = (fullLoop ? input.frames : Math.max(1, input.frames - 1)) / span;
    end = fullLoop ? to : times[times.length - 1];
  }
  let offset = 0;
  if (input.warmup !== void 0) {
    if (typeof input.warmup !== "number" || !Number.isFinite(input.warmup) || input.warmup < 0) {
      throw new ApiError(`warmup must be a finite number of seconds >= 0, got ${show2(input.warmup)}`, [], "e.g. warmup 10");
    }
    if (!anim.loop) {
      throw new ApiError(
        `warmup only applies to looping animations: "${anim.id}" does not loop, so there is no steady state to run into`,
        [],
        "physics starts at rest at t=0; to look at later moments of a non-looping animation, sample them with from/to or times"
      );
    }
    offset = Math.max(0, Math.ceil(input.warmup / anim.duration - 1e-9)) * anim.duration;
  }
  return {
    animation: anim.id,
    loop: anim.loop,
    duration: anim.duration,
    times,
    offset,
    evalTimes: times.map((t) => +(t + offset).toFixed(6)),
    fps: Number(fps.toFixed(6)),
    fullLoop,
    end
  };
}
function samplePlanNotes(model, plan) {
  const notes = [];
  if (plan.offset && model.physics.length === 0) notes.push("warmup changes nothing here: the model has no physics");
  const last = plan.times[plan.times.length - 1];
  if (!plan.loop && last > plan.duration + 1e-9) {
    const after = plan.times.filter((t) => t > plan.duration + 1e-9).length;
    notes.push(`"${plan.animation}" does not loop: after ${fmtNum2(plan.duration)}s it holds its last pose (${after} frame${after === 1 ? " samples" : "s sample"} that)`);
  }
  return notes;
}
function planOptions(base, plan) {
  if (!plan.offset) return base;
  const animations = (base.animations ?? []).map((l) => {
    const layer = typeof l === "string" ? { id: l } : l;
    return layer.time !== void 0 ? layer : { ...layer, start: (layer.start ?? 0) + plan.offset };
  });
  return { ...base, animations };
}
function* samplePoses(rig, base, times) {
  const player = rig.player();
  for (const t of times) yield player.update({ ...base, time: t });
}
var EVENT_EPS = 1e-7;
function sampleEvents(rig, base, plan) {
  const cells = plan.times.map(() => []);
  const layers = base.animations ?? [];
  const ids = new Set(layers.map((l) => typeof l === "string" ? l : l.id));
  if (!rig.model.animations.some((a) => ids.has(a.id) && a.events?.length)) return cells;
  const opts = { ...planOptions(base, plan), physics: false };
  const T = plan.evalTimes;
  const ascending = T.every((t, i) => i === 0 || t > T[i - 1]);
  if (!ascending) {
    T.forEach((t, i) => cells[i].push(...rig.pose({ ...opts, time: t }).events));
    return cells;
  }
  const player = rig.player();
  cells[0].push(...player.update({ ...opts, time: T[0] }).events);
  for (let i = 1; i < T.length; i++) cells[i - 1].push(...player.update({ ...opts, time: T[i] - EVENT_EPS }).events);
  const last = plan.fullLoop ? plan.end + plan.offset - EVENT_EPS : plan.end + plan.offset + EVENT_EPS;
  if (last > T[T.length - 1]) cells[T.length - 1].push(...player.update({ ...opts, time: last }).events);
  return cells;
}

// src/api/inspect.ts
var r3 = (v) => Math.round(v * 1e3) / 1e3;
var r1 = (v) => Math.round(v * 10) / 10;
var POINT_FORMS = 'use "x,y" (model space) or "x,y@parent" (a setup-space point attached to a bone, warp or part, e.g. "120,80@head"; a skinned part blends its skin bones like its own vertices, e.g. "40,210@arm"; write "bone:id", "warp:id" or "part:id" when ids are shared)';
var POINT_KINDS = ["bone", "warp", "part"];
function checkPointParent(model, parent) {
  const ids = { bone: model.bones.map((b) => b.id), warp: model.warps.map((w) => w.id), part: model.parts.map((p) => p.id) };
  const colon = parent.indexOf(":");
  if (colon >= 0) {
    const kind = parent.slice(0, colon);
    const id = parent.slice(colon + 1);
    if (!POINT_KINDS.includes(kind)) {
      const near = suggest(kind, [...POINT_KINDS]);
      throw new ApiError(`bad point parent "${parent}": unknown kind "${kind}"`, [], `write a bare id or prefix it with "bone:", "warp:" or "part:"${near ? ` (${near})` : ""}`);
    }
    const list = ids[kind];
    if (!list.includes(id)) throw new ApiError(`unknown point parent "${parent}": the model has no ${kind} "${id}"`, [], idHint2(id, list, `${kind}s`));
    return;
  }
  const bone = ids.bone.includes(parent);
  if (bone && ids.warp.includes(parent)) {
    throw new ApiError(`point parent "${parent}" is ambiguous: a bone and a warp share this id`, [], `write "bone:${parent}" or "warp:${parent}"`);
  }
  if (bone || ids.warp.includes(parent) || ids.part.includes(parent)) return;
  throw new ApiError(`unknown point parent "${parent}"`, [], idHint2(parent, [...ids.bone, ...ids.warp, ...ids.part], "bones, warps or parts"));
}
function parsePointSpec(model, spec) {
  if (typeof spec !== "string") throw new ApiError(`a point must be a string like "120,80@head", got ${show2(spec)}`, [], POINT_FORMS);
  const at = spec.indexOf("@");
  const coords = (at < 0 ? spec : spec.slice(0, at)).split(",");
  const parent = at < 0 ? null : spec.slice(at + 1).trim();
  if (coords.length !== 2) throw new ApiError(`bad point "${spec}": expected two coordinates "x,y"`, [], POINT_FORMS);
  const [x, y] = coords.map((c) => c.trim() === "" ? NaN : Number(c));
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new ApiError(`bad point "${spec}": coordinates must be finite numbers (setup-space px)`, [], POINT_FORMS);
  if (parent === "") throw new ApiError(`bad point "${spec}": nothing after "@"`, [], POINT_FORMS);
  return checkPoint(model, { x, y, parent });
}
function checkPoint(model, q3) {
  if (!Number.isFinite(q3.x) || !Number.isFinite(q3.y)) throw new ApiError(`point coordinates must be finite numbers, got ${show2([q3.x, q3.y])}`, [], POINT_FORMS);
  const parent = q3.parent ?? null;
  if (parent !== null) {
    if (typeof parent !== "string" || parent.trim() === "") throw new ApiError(`point parent must be a bone, warp or part id, got ${show2(parent)}`, [], POINT_FORMS);
    checkPointParent(model, parent);
  }
  return { x: q3.x, y: q3.y, parent };
}
function pointSpec(q3) {
  return `${q3.x},${q3.y}${q3.parent ? `@${q3.parent}` : ""}`;
}
function mapPoints(rig, pose, points) {
  return points.map((q3) => {
    const [px4, py] = rig.mapPoint(pose, q3.parent ?? null, q3.x, q3.y);
    return { spec: pointSpec(q3), parent: q3.parent ?? null, setup: [q3.x, q3.y], posed: [r3(px4), r3(py)] };
  });
}
function summarizePose(model, pose) {
  return {
    time: pose.time,
    params: Object.fromEntries(Object.entries(pose.params).map(([k, v]) => [k, r3(v)])),
    bones: model.bones.map((b) => {
      const p = pose.bones[b.id];
      return {
        id: b.id,
        parent: b.parent ?? null,
        x: r3(p.x),
        y: r3(p.y),
        rotation: r3(p.rotation),
        scaleX: r3(p.scaleX),
        scaleY: r3(p.scaleY),
        tip: [r3(p.tip[0]), r3(p.tip[1])],
        local: { x: r3(p.local.x), y: r3(p.local.y), rotation: r3(p.local.rotation), scaleX: r3(p.local.scaleX), scaleY: r3(p.local.scaleY) }
      };
    }),
    warps: model.warps.map((w) => {
      const p = pose.warps[w.id];
      const pts = [];
      for (let i = 0; i < p.points.length; i += 2) pts.push([r1(p.points[i]), r1(p.points[i + 1])]);
      return { id: w.id, cols: p.cols, rows: p.rows, points: pts };
    }),
    parts: model.parts.map((pt) => {
      const p = pose.parts[pt.id];
      const b = p.bounds ? p.bounds.map(r1) : null;
      return {
        id: pt.id,
        visible: p.visible,
        opacity: r3(p.opacity),
        z: r3(p.z),
        bounds: b,
        center: b ? [r1(b[0] + b[2] / 2), r1(b[1] + b[3] / 2)] : null
      };
    }),
    drawOrder: pose.drawOrder,
    properties: pose.properties,
    events: pose.events,
    ik: model.ik.flatMap((k) => {
      const p = pose.ik?.[k.id];
      if (!p) return [];
      return [
        {
          id: k.id,
          bones: k.bones,
          target: k.target,
          reached: p.reached,
          extension: r3(p.extension),
          error: r3(p.error),
          distance: r3(p.distance),
          maxReach: r3(p.maxReach),
          ...p.bend !== void 0 ? { bend: r3(p.bend) } : {},
          ...p.stretch !== void 0 ? { stretch: r3(p.stretch) } : {}
        }
      ];
    }),
    physics: model.physics.flatMap((g) => {
      const p = pose.physics?.[g.id];
      if (!p) return [];
      return [{ id: g.id, outputs: p.outputs.map((o) => ({ param: o.param, raw: r3(o.raw), value: r3(o.value), clamped: o.clamped, overridden: o.overridden })) }];
    })
  };
}
function toPoints(model, points) {
  if (points === void 0) return [];
  if (!Array.isArray(points)) throw new ApiError(`points must be a list, got ${show2(points)}`, [], POINT_FORMS);
  return points.map((p) => typeof p === "string" ? parsePointSpec(model, p) : p && typeof p === "object" ? checkPoint(model, p) : parsePointSpec(model, p));
}
function inspectPose(m, input = {}) {
  const rig = requireRig(m);
  const points = toPoints(rig.model, input.points);
  const pose = rig.pose(toPoseOptions(rig.model, input));
  const r = summarizePose(rig.model, pose);
  if (input.points !== void 0) r.points = mapPoints(rig, pose, points);
  return r;
}
function evaluateSeries(m, input) {
  const rig = requireRig(m);
  const model = rig.model;
  if (input.time !== void 0) throw new ApiError("time and a series (times / frames) are exclusive", [], "drop time; the series gives every time");
  let times;
  if (input.times !== void 0) {
    if (input.frames !== void 0) throw new ApiError("give times or frames, not both", [], "times lists the sample times; frames spreads n frames over the first animation");
    if (!Array.isArray(input.times) || !input.times.length) throw new ApiError(`times must be a non-empty list of seconds, got ${show2(input.times)}`, [], "e.g. [0, 0.5, 1]");
    if (input.times.length > MAX_SAMPLE_TIMES) throw new ApiError(`${input.times.length} times is too many (max ${MAX_SAMPLE_TIMES})`);
    times = input.times.map((t, i) => {
      if (typeof t !== "number" || !Number.isFinite(t) || t < 0) throw new ApiError(`times[${i}] must be a finite number of seconds >= 0, got ${show2(t)}`);
      return t;
    });
  } else if (input.frames !== void 0) {
    const first = input.animations?.[0];
    if (first === void 0) throw new ApiError("frames samples the first animation layer, but no animation is given", [], `add an animation, e.g. animations ["${model.animations[0]?.id ?? "idle"}"]`);
    const id = typeof first === "string" ? first.split(/[@,]/)[0].trim() : first.id;
    times = planSamples(model, { animation: id, frames: input.frames }).times;
  } else {
    throw new ApiError("a series needs times or frames", [], "e.g. times [0, 0.5, 1], or frames 8 with an animation");
  }
  const base = toPoseOptions(model, { ...input, time: void 0 });
  const ascending = times.every((t, i) => i === 0 || t > times[i - 1]);
  const poses = ascending ? [...samplePoses(rig, base, times)] : times.map((time3) => rig.pose({ ...base, time: time3 }));
  return { rig, times, poses };
}
function inspectSeries(m, input) {
  const rig = requireRig(m);
  const points = toPoints(rig.model, input.points);
  const { times, poses } = evaluateSeries(m, input);
  const results = poses.map((pose) => {
    const r = summarizePose(rig.model, pose);
    if (input.points !== void 0) r.points = mapPoints(rig, pose, points);
    return r;
  });
  return { times, results };
}

// src/api/frame.ts
function renderFrame(m, input = {}) {
  const rig = requireRig(m);
  const pose = rig.pose(toPoseOptions(rig.model, input));
  return renderPose(m, rig, pose, input);
}
function checkOnlyIds(model, only) {
  if (only === void 0) return [];
  if (!Array.isArray(only) || !only.every((s) => typeof s === "string")) {
    throw new ApiError(`only must be a list of bone, warp or part ids, got ${show2(only)}`, [], 'e.g. ["upperArm", "foreArm"]');
  }
  const ids = [...model.bones.map((b) => b.id), ...model.warps.map((w) => w.id), ...model.parts.map((p) => p.id)];
  for (const id of only) {
    if (!ids.includes(id)) throw new ApiError(`unknown id "${id}" in overlay only`, [], idHint2(id, ids, "bones, warps or parts"));
  }
  return only;
}
function renderPose(m, rig, pose, input = {}) {
  const list = buildRenderList(rig, pose, input.background ? { background: input.background } : {});
  const viewBox = resolveViewBox(rig.model, pose, input);
  const scale = input.scale ?? 1;
  const only = checkOnlyIds(rig.model, input.only);
  const image = renderImage(list, m.textures, {
    viewBox,
    scale,
    supersample: input.supersample,
    background: input.background ? parseColor(input.background) : null
  });
  if (input.overlay?.length) {
    drawOverlay(
      image,
      { model: rig.model, pose, list },
      { layers: input.overlay, viewBox, scale, ...only.length ? { only, onlyChain: input.onlyChain === true } : {} }
    );
  }
  return { image, pose, list, viewBox, scale };
}
var FIT_PADDING = 16;
function resolveViewBox(model, pose, input) {
  return sharedViewBox(model, [pose], input);
}
function sharedViewBox(model, poses, input) {
  if (Array.isArray(input.viewBox)) return input.viewBox;
  if (input.viewBox === "fit") {
    const pad = input.padding ?? FIT_PADDING;
    if (typeof pad !== "number" || !Number.isFinite(pad) || pad < 0) {
      throw new ApiError(`padding must be a finite number of model px >= 0, got ${show2(pad)}`, [], `e.g. padding ${FIT_PADDING} (the default)`);
    }
    const fit2 = fitViewBox(poses, pad);
    if (fit2) return fit2;
  }
  return [0, 0, model.meta.width, model.meta.height];
}
function fitViewBox(poses, padding = FIT_PADDING) {
  const b = posesBounds(poses);
  if (!b) return null;
  return [Math.floor(b[0] - padding), Math.floor(b[1] - padding), Math.ceil(b[2] + padding * 2), Math.ceil(b[3] + padding * 2)];
}
function posesBounds(poses) {
  const acc = new RectAccumulator();
  for (const pose of poses) acc.add(unionBounds(pose));
  return acc.rect();
}
function unionBounds(pose) {
  const acc = new RectAccumulator();
  for (const id of pose.drawOrder) acc.add(pose.parts[id]?.bounds ?? null);
  return acc.rect();
}
var RectAccumulator = class {
  x0 = Infinity;
  y0 = Infinity;
  x1 = -Infinity;
  y1 = -Infinity;
  add(b) {
    if (!b) return;
    this.x0 = Math.min(this.x0, b[0]);
    this.y0 = Math.min(this.y0, b[1]);
    this.x1 = Math.max(this.x1, b[0] + b[2]);
    this.y1 = Math.max(this.y1, b[1] + b[3]);
  }
  rect() {
    return this.x0 === Infinity ? null : [this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0];
  }
};

// src/api/stats.ts
var SNAP_EXTENSION = 0.98;
function intersects(a, b) {
  return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
}
function contains(outer, inner, tolerance = 0.5) {
  return inner[0] >= outer[0] - tolerance && inner[1] >= outer[1] - tolerance && inner[0] + inner[2] <= outer[0] + outer[2] + tolerance && inner[1] + inner[3] <= outer[1] + outer[3] + tolerance;
}
function overflow(outer, inner) {
  return Math.max(0, outer[0] - inner[0], outer[1] - inner[1], inner[0] + inner[2] - (outer[0] + outer[2]), inner[1] + inner[3] - (outer[1] + outer[3]));
}
function intersection(a, b) {
  const x0 = Math.max(a[0], b[0]);
  const y0 = Math.max(a[1], b[1]);
  const x1 = Math.min(a[0] + a[2], b[0] + b[2]);
  const y1 = Math.min(a[1] + a[3], b[1] + b[3]);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
function clipMasks(model) {
  return new Map(model.parts.filter((p) => p.mask?.length && !p.maskInvert).map((p) => [p.id, p.mask]));
}
function coverBounds(pose, id, masks) {
  const b = pose.parts[id]?.bounds ?? null;
  const mask = masks.get(id);
  if (!b || !mask) return b;
  const acc = new RectAccumulator();
  for (const m of mask) acc.add(pose.parts[m]?.bounds ?? null);
  const clip = acc.rect();
  return clip ? intersection(b, clip) : null;
}
var PoseStats = class {
  /**
   * `viewBox`: the region every frame shows (null = do not check the view). `opts.partsOutsideView`:
   * list the single visible parts entirely outside it in the notes (default: only when the view box
   * is the canvas; an explicit crop leaves parts out on purpose). The inView/outsideView split
   * (viewSplit, parts()) is computed either way.
   */
  constructor(model, viewBox = null, opts = {}) {
    this.model = model;
    this.viewBox = viewBox;
    this.canvas = [0, 0, model.meta.width, model.meta.height];
    this.notePartsOutsideView = opts.partsOutsideView ?? (viewBox !== null && viewBox.every((v, i) => v === this.canvas[i]));
    this.masks = clipMasks(model);
    for (const p of model.parameters) this.paramStats.set(p.id, { id: p.id, min: Infinity, max: -Infinity, range: [p.min, p.max] });
    for (const k of model.ik) {
      this.ikStats.set(k.id, { id: k.id, bones: k.bones, frames: 0, maxExtension: 0, maxExtensionAt: 0, outOfReach: 0, nearStraight: 0, maxError: 0, maxStretch: 1 });
    }
    for (const g of model.physics) {
      for (const o of g.outputs) {
        const p = model.parameters.find((q3) => q3.id === o.param);
        this.physicsStats.set(`${g.id}\0${o.param}`, {
          group: g.id,
          param: o.param,
          range: [p?.min ?? -Infinity, p?.max ?? Infinity],
          rawMin: Infinity,
          rawMax: -Infinity,
          peak: 0,
          peakAt: 0,
          frames: 0,
          clamped: 0,
          overridden: 0
        });
      }
    }
    for (const p of model.parts) {
      this.partStats.set(p.id, { id: p.id, visible: 0, outsideView: 0, clippedView: 0, outsideCanvas: 0, maxOverflow: 0, minOverflow: Infinity, maxOverflowAt: 0 });
    }
  }
  model;
  viewBox;
  frames = 0;
  ikStats = /* @__PURE__ */ new Map();
  physicsStats = /* @__PURE__ */ new Map();
  paramStats = /* @__PURE__ */ new Map();
  partStats = /* @__PURE__ */ new Map();
  bounds = new RectAccumulator();
  canvas;
  masks;
  /** Frames in which nothing is visible. */
  empty = 0;
  /** Whether viewNotes lists single parts entirely outside the view box (see the module comment). */
  notePartsOutsideView;
  /** Add one pose; `time` is what reports call the frame (default pose.time). */
  add(pose, time3 = pose.time) {
    this.frames++;
    for (const [id, v] of Object.entries(pose.params)) {
      const s = this.paramStats.get(id);
      if (!s) continue;
      if (v < s.min) s.min = v;
      if (v > s.max) s.max = v;
    }
    for (const [id, p] of Object.entries(pose.ik ?? {})) {
      const s = this.ikStats.get(id);
      if (!s) continue;
      s.frames++;
      if (p.extension > s.maxExtension || s.frames === 1) {
        s.maxExtension = p.extension;
        s.maxExtensionAt = time3;
      }
      if (p.extension > 1 + 1e-6) s.outOfReach++;
      if (p.extension > SNAP_EXTENSION) s.nearStraight++;
      if (p.error > s.maxError) s.maxError = p.error;
      if ((p.stretch ?? 1) > s.maxStretch) s.maxStretch = p.stretch ?? 1;
    }
    for (const [group, g] of Object.entries(pose.physics ?? {})) {
      for (const o of g.outputs) {
        const s = this.physicsStats.get(`${group}\0${o.param}`);
        if (!s) continue;
        s.frames++;
        if (o.overridden) {
          s.overridden++;
          continue;
        }
        if (o.raw < s.rawMin) s.rawMin = o.raw;
        if (o.raw > s.rawMax) s.rawMax = o.raw;
        if (Math.abs(o.raw) > Math.abs(s.peak) || s.frames - s.overridden === 1) {
          s.peak = o.raw;
          s.peakAt = time3;
        }
        if (o.clamped) s.clamped++;
      }
    }
    if (pose.drawOrder.length === 0) this.empty++;
    for (const id of pose.drawOrder) {
      const s = this.partStats.get(id);
      const b = coverBounds(pose, id, this.masks);
      if (!s) continue;
      s.visible++;
      if (!b) continue;
      this.bounds.add(b);
      if (this.viewBox) {
        if (!intersects(this.viewBox, b)) s.outsideView++;
        else if (!contains(this.viewBox, b)) s.clippedView++;
      }
      const over = overflow(this.canvas, b);
      if (over < s.minOverflow) s.minOverflow = over;
      if (over > 0.5) {
        s.outsideCanvas++;
        if (over > s.maxOverflow) {
          s.maxOverflow = over;
          s.maxOverflowAt = time3;
        }
      }
    }
  }
  ik() {
    return [...this.ikStats.values()].filter((s) => s.frames > 0);
  }
  physics() {
    return [...this.physicsStats.values()].filter((s) => s.frames > 0);
  }
  params() {
    return [...this.paramStats.values()].filter((s) => s.min <= s.max);
  }
  parts() {
    return [...this.partStats.values()];
  }
  /** Union of the visible bounds over all frames. */
  unionBounds() {
    return this.bounds.rect();
  }
  /** Notes about suspicious results (see the module comment). */
  notes() {
    const notes = [];
    const n = this.frames;
    if (n === 0) return notes;
    if (this.empty) notes.push(`no part is visible in ${shareText(this.empty, n)} (check opacity/visible values, bindings and animations)`);
    notes.push(...this.ikNotes(), ...this.physicsNotes(), ...this.viewNotes());
    return notes;
  }
  ikNotes() {
    const notes = [];
    for (const s of this.ik()) {
      const def = this.model.ik.find((k) => k.id === s.id);
      if (def.bones.length < 2) continue;
      const upTo = s.frames > 1 ? "up to " : "";
      if (s.outOfReach && !def.stretch) {
        notes.push(
          `IK "${s.id}": target out of reach in ${shareText(s.outOfReach, s.frames)}; extension ${upTo}${fmtNum2(s.maxExtension)}, the chain tip misses the target by ${upTo}${fmtNum2(s.maxError, 1)} px and the chain snaps straight. Move the target closer, lengthen the bones, or set "stretch": true`
        );
      } else if (s.nearStraight && !(def.softness > 0)) {
        notes.push(
          `IK "${s.id}": chain nearly straight in ${shareText(s.nearStraight, s.frames)}; extension ${upTo}${fmtNum2(s.maxExtension)} (> ${SNAP_EXTENSION}), so the joint may visibly snap as it straightens. Set "softness" (px, e.g. 10) or keep the target closer`
        );
      }
    }
    return notes;
  }
  physicsNotes() {
    const notes = [];
    for (const s of this.physics()) {
      if (!s.clamped) continue;
      const active = s.frames - s.overridden;
      notes.push(
        `physics "${s.group}": ${s.param} clamped in ${shareText(s.clamped, active)}; raw output ${active === 1 ? fmtNum2(s.peak) : `up to ${fmtNum2(s.peak)}`} vs range ${fmtNum2(s.range[0])}..${fmtNum2(s.range[1])}, so the swing stops hard at the limit. Lower the output "scale" or widen the parameter range`
      );
    }
    return notes;
  }
  viewNotes() {
    if (!this.viewBox) return [];
    const parts = this.parts().filter((s) => s.visible > 0);
    if (!parts.length) return [];
    const n = this.frames;
    if (parts.every((s) => s.outsideView === s.visible)) {
      const b = this.bounds.rect();
      return [`the visible parts${b ? ` [${b.map((v) => fmtNum2(v, 1)).join(", ")}]` : ""} lie entirely outside the view box; use a "fit" view box (--viewbox fit)`];
    }
    if (!this.notePartsOutsideView) return [];
    const out = parts.filter((s) => s.outsideView > 0);
    const label = (s) => n > 1 && s.outsideView < n ? `${s.id} (${shareText(s.outsideView, n)})` : s.id;
    return out.length ? [`visible parts entirely outside the view box: ${listIds(out.map(label), 20)}; use a "fit" view box (--viewbox fit) to include them`] : [];
  }
};

// src/api/sheet.ts
var SWEEP_DEFAULT_STEPS = 5;
var SWEEP_FORMS = `forms: "Param" (${SWEEP_DEFAULT_STEPS} values over its range), "Param=min:max" (${SWEEP_DEFAULT_STEPS} values), "Param=min:max:steps" or "Param=v1,v2,..."; "A,B=..." links parameters (same values)`;
function linspace(a, b, n) {
  if (n <= 1) return [a];
  return Array.from({ length: n }, (_, i) => +(a + (b - a) * i / (n - 1)).toFixed(6));
}
function sweepLabel(s) {
  return [s.param, ...s.linked ?? []].join(",");
}
var sheetCaption = {
  /** Animation cell: "t=0.25s". */
  time: (t) => `t=${t.toFixed(2)}s`,
  /** Sweep cell: "AngleX=30" or, in a grid, "AngleX=30 AngleY=-30". */
  sweep: (sx, vx, sy, vy) => sy && vy !== void 0 ? `${sweepLabel(sx)}=${fmtNum2(vx)} ${sweepLabel(sy)}=${fmtNum2(vy)}` : `${sweepLabel(sx)}=${fmtNum2(vx)}`,
  /** Overview cell: "MouthOpen=0.5". */
  overview: (param, v) => `${param}=${fmtNum2(v)}`
};
function sweepParams(s, v) {
  const out = { [s.param]: v };
  for (const id of s.linked ?? []) out[id] = v;
  return out;
}
function sweepClampNotes(model, sweep) {
  const notes = [];
  for (const id of [sweep.param, ...sweep.linked ?? []]) {
    const p = model.parameters.find((q3) => q3.id === id);
    if (!p) continue;
    const outside = sweep.values.filter((v) => v < p.min || v > p.max);
    if (outside.length) {
      notes.push(`sweep ${id}: ${outside.map((v) => fmtNum2(v)).join(", ")} ${outside.length === 1 ? "is" : "are"} outside its range [${fmtNum2(p.min)}..${fmtNum2(p.max)}] and clamped (such cells look like the range end)`);
    }
  }
  return notes;
}
function sequenceOptions(model, input, animation, plan) {
  const base = toPoseOptions(model, { ...input, animations: [animation, ...input.animations ?? []] });
  return { base, options: planOptions(base, plan) };
}
var SHEET_DEFAULT_FRAMES = 8;
function buildSheet(m, input) {
  const rig = requireRig(m);
  const model = rig.model;
  const modes = [input.animation ? "animation" : null, input.sweeps?.length ? "sweeps" : null, input.overview ? "overview" : null].filter(Boolean);
  if (modes.length > 1) {
    throw new ApiError(`a sheet shows one of an animation, parameter sweeps or a parameter overview, got ${modes.join(" and ")}`, [], "drop all but one of `animation`, `sweeps` and `overview`");
  }
  const specs = [];
  let result;
  let naturalColumns;
  const notes = [];
  let defaultTitle;
  if (input.animation) {
    const frames = input.frames ?? (input.fps !== void 0 || input.times !== void 0 ? void 0 : SHEET_DEFAULT_FRAMES);
    const plan = planSamples(model, { ...input, animation: input.animation, frames });
    const { base, options } = sequenceOptions(model, input, input.animation, plan);
    const poses2 = [...samplePoses(rig, options, plan.evalTimes)];
    const events = sampleEvents(rig, base, plan);
    const layers = (base.animations ?? []).slice(1);
    poses2.forEach((pose, i) => {
      const names = events[i].map((e) => e.animation === plan.animation ? e.name : `${e.animation}:${e.name}`);
      specs.push({ pose, caption: sheetCaption.time(plan.times[i]), ...names.length ? { subcaption: names.join(" ") } : {} });
    });
    result = {
      mode: "animation",
      animation: plan.animation,
      layers: layers.map(formatLayerLabel),
      times: plan.times,
      plan,
      events: events.flatMap((list, cell) => list.map((e) => ({ cell, animation: e.animation, name: e.name, t: e.t })))
    };
    notes.push(...samplePlanNotes(model, plan));
    const window = input.from !== void 0 || input.to !== void 0 ? ` t=${fmtNum2(plan.times[0])}..${fmtNum2(plan.end)}s` : "";
    const warm = plan.offset ? ` after ${fmtNum2(plan.offset)}s warm-up` : "";
    defaultTitle = `${model.meta.name} - ${[plan.animation, ...layers.map(formatLayerLabel)].join(" + ")}${window}${warm}`;
  } else if (input.sweeps?.length) {
    if (input.sweeps.length > 2) throw new ApiError(`at most 2 sweeps (columns x rows), got ${input.sweeps.length}`, [], "the first sweep varies across columns, the second down rows");
    const [sx, sy] = input.sweeps;
    for (const s of input.sweeps) {
      if (!s.values.length) throw new ApiError(`sweep "${s.param}" has no values`, [], SWEEP_FORMS);
    }
    if (sy) {
      const shared = [sx.param, ...sx.linked ?? []].find((id) => [sy.param, ...sy.linked ?? []].includes(id));
      if (shared) throw new ApiError(`both sweeps vary "${shared}"`, [], "sweep two different parameters (the first varies across columns, the second down rows)");
    }
    for (const vy of sy ? sy.values : [NaN]) {
      for (const vx of sx.values) {
        const params = { ...input.params ?? {}, ...sweepParams(sx, vx), ...sy ? sweepParams(sy, vy) : {} };
        const pose = rig.pose(toPoseOptions(model, { ...input, params }));
        specs.push({ pose, caption: sy ? sheetCaption.sweep(sx, vx, sy, vy) : sheetCaption.sweep(sx, vx) });
      }
    }
    result = { mode: "sweep", sweeps: input.sweeps };
    naturalColumns = sx.values.length;
    for (const s of input.sweeps) notes.push(...sweepClampNotes(model, s));
    defaultTitle = `${model.meta.name} - sweep ${input.sweeps.map(sweepLabel).join(" x ")}`;
  } else if (input.overview) {
    const ids = model.parameters.map((p) => p.id);
    const listed2 = input.overview.params?.length ? input.overview.params : ids;
    if (!listed2.length) throw new ApiError("the model has no parameters to show in an overview", [], "add parameters first, or sheet an animation instead");
    for (const id of listed2) {
      if (!ids.includes(id)) throw new ApiError(`unknown parameter "${id}" in overview`, [], idHint2(id, ids, "parameters"));
    }
    const steps = input.overview.steps ?? SWEEP_DEFAULT_STEPS;
    if (!Number.isInteger(steps) || steps < 1 || steps > 64) throw new ApiError(`overview steps must be a whole number within 1..64, got ${show2(steps)}`, [], `e.g. steps ${SWEEP_DEFAULT_STEPS} (the default)`);
    const rows = [...new Set(listed2)].map((id) => {
      const p = model.parameters.find((q3) => q3.id === id);
      return { param: id, values: linspace(p.min, p.max, steps) };
    });
    for (const row of rows) {
      for (const v of row.values) {
        const pose = rig.pose(toPoseOptions(model, { ...input, params: { ...input.params ?? {}, [row.param]: v } }));
        specs.push({ pose, caption: sheetCaption.overview(row.param, v) });
      }
    }
    result = { mode: "overview", overview: { params: rows.map((r) => r.param), steps, rows } };
    naturalColumns = steps;
    defaultTitle = `${model.meta.name} - overview: ${rows.length} parameter${rows.length === 1 ? "" : "s"} x ${steps} steps`;
  } else {
    throw new ApiError("sheet needs an animation, parameter sweeps or a parameter overview", [], "pass `animation` (frames over time), `sweeps` (see parseSweep) or `overview` (one row per parameter)");
  }
  const poses = specs.map((s) => s.pose);
  const viewBox = sharedViewBox(model, poses, input);
  const stats = new PoseStats(model, viewBox);
  poses.forEach((p) => stats.add(p));
  notes.push(...stats.notes());
  const title = input.title ?? defaultTitle;
  const count = specs.length;
  const columns = Math.max(1, Math.min(count, Math.floor(input.columns ?? naturalColumns ?? Math.ceil(Math.sqrt(count)))));
  let scale = input.scale ?? 1;
  if (input.scale === void 0 && input.maxSide !== void 0) {
    const layout = { columns, title, captions: specs.map((s) => s.caption), subcaptions: specs.map((s) => s.subcaption) };
    const fit2 = fitSheetScale(viewBox, count, input.maxSide, layout);
    if (fit2 < 1) {
      const natural = sheetSize(count, Math.round(viewBox[2]), Math.round(viewBox[3]), layout);
      notes.push(
        `cells are drawn at scale ${fmtNum2(fit2)} so the ${count}-cell sheet fits ${input.maxSide} px per side (at scale 1 it would be ${natural.width}x${natural.height} px); set scale explicitly (--scale) to override, or show fewer cells or a smaller view box`
      );
      scale = fit2;
    }
  }
  const cellInput = { ...input, viewBox, scale };
  const cells = specs.map((s) => ({ image: renderPose(m, rig, s.pose, cellInput).image, caption: s.caption, ...s.subcaption ? { subcaption: s.subcaption } : {} }));
  const image = composeSheet(cells, { columns, title });
  return { ...result, image, cells: count, columns, viewBox, scale, title, captions: specs.map((s) => s.caption), notes };
}
function fitSheetScale(viewBox, count, maxSide, layout = {}) {
  const cellW = (s2) => Math.max(1, Math.round(viewBox[2] * s2));
  const fits = (s2) => {
    const { width, height } = sheetSize(count, cellW(s2), Math.max(1, Math.round(viewBox[3] * s2)), layout);
    return width <= maxSide && height <= maxSide;
  };
  if (fits(1)) return 1;
  const { columns, rows } = sheetSize(count, 1, 1, layout);
  const round3 = (v) => v >= 0.1 ? Math.floor(v * 1e3) / 1e3 : Number(v.toPrecision(3));
  let s = 1;
  for (let i = 0; i < 10; i++) {
    const fixed = sheetSize(count, cellW(s), 0, layout);
    const next = Math.min((maxSide - (fixed.width - columns * cellW(s))) / (columns * viewBox[2]), (maxSide - fixed.height) / (rows * viewBox[3]));
    if (!(next > 0)) return 1e-3;
    const r = Math.min(s, round3(next));
    if (r === s) break;
    s = r;
  }
  for (let i = 0; i < 20 && s > 1e-3 && !fits(s); i++) s = round3(s * 0.995);
  return Math.max(1e-3, s);
}
function renderSheet(m, input) {
  return buildSheet(m, input).image;
}

// src/api/analyze.ts
var ANALYZE_FPS = 60;
var SEAM_STEP = 1 / 60;
var SEAM_FINE_STEP = 1e-3;
var SEAM_PARAM_SHARE = 0.01;
var SEAM_PX = 0.5;
var SEAM_DEG = 0.5;
var SEAM_RENDER_SIDE = 256;
var SEAM_PIXEL_THRESHOLD = 8;
var r32 = (v) => Math.round(v * 1e3) / 1e3;
var angleDelta = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
function analyzeAnimation(m, input) {
  const rig = requireRig(m);
  const model = rig.model;
  const fps = input.fps ?? (input.frames === void 0 && input.times === void 0 ? ANALYZE_FPS : void 0);
  const plan = planSamples(model, { ...input, fps });
  const base = toPoseOptions(model, { ...input, time: void 0, animations: [plan.animation, ...input.animations ?? []] });
  const options = planOptions(base, plan);
  const layers = (base.animations ?? []).slice(1).map((l) => formatLayerLabel(l));
  const stats = new PoseStats(model, null);
  const poses = [];
  let i = 0;
  for (const pose of samplePoses(rig, options, plan.evalTimes)) {
    stats.add(pose, plan.times[i++]);
    poses.push(pose);
  }
  const events = sampleEvents(rig, base, plan).flatMap((list, frame) => list.map((e) => ({ animation: e.animation, name: e.name, t: e.t, frame, at: plan.times[frame] })));
  const params = stats.params().map((s) => ({ id: s.id, min: r32(s.min), max: r32(s.max), range: s.range, changes: s.max - s.min > 1e-9 }));
  const physics = stats.physics().map((s) => {
    const active = s.frames - s.overridden;
    return {
      group: s.group,
      param: s.param,
      range: s.range,
      rawMin: r32(active ? s.rawMin : 0),
      rawMax: r32(active ? s.rawMax : 0),
      peak: r32(s.peak),
      peakAt: s.peakAt,
      clampedFrames: s.clamped,
      clampedShare: r32(active ? s.clamped / active : 0),
      overriddenFrames: s.overridden
    };
  });
  const ik = stats.ik().map((s) => ({
    id: s.id,
    bones: s.bones,
    maxExtension: r32(s.maxExtension),
    maxExtensionAt: s.maxExtensionAt,
    outOfReachFrames: s.outOfReach,
    nearStraightFrames: s.nearStraight,
    maxError: r32(s.maxError),
    maxStretch: r32(s.maxStretch)
  }));
  const n = stats.frames;
  const outsideCanvas = stats.parts().filter((s) => s.outsideCanvas > 0).map((s) => ({
    part: s.id,
    frames: s.outsideCanvas,
    share: r32(s.outsideCanvas / n),
    maxOverflow: r32(s.maxOverflow),
    at: s.maxOverflowAt,
    always: s.outsideCanvas === s.visible
  }));
  const notes = [];
  if (plan.loop && model.physics.length && input.physics !== false && !plan.offset) {
    notes.push(`physics starts at rest at t=0, so this first cycle includes its settling (and the seam compares against the rest pose); pass warmup (--warmup ${fmtNum2(Math.max(plan.duration, 10))}) to analyze the steady state`);
  }
  if (plan.offset && !model.physics.length) notes.push("warmup changes nothing here: the model has no physics");
  notes.push(...stats.ikNotes(), ...stats.physicsNotes());
  if (stats.empty) notes.push(`no part is visible in ${shareText(stats.empty, n)}`);
  const moving = outsideCanvas.filter((o) => !o.always);
  if (moving.length) {
    notes.push(`parts leave the canvas: ${listIds(moving.map((o) => `${o.part} (${shareText(o.frames, n)}, up to ${fmtNum2(o.maxOverflow, 1)} px)`), 12)}; enlarge meta.width/height or keep the motion inside`);
  }
  let seam = null;
  if (plan.loop) {
    for (const l of (base.animations ?? []).slice(1)) {
      const layer = typeof l === "string" ? { id: l } : l;
      const anim = model.animations.find((a) => a.id === layer.id);
      if (!anim?.loop || layer.time !== void 0) continue;
      const ratio = plan.duration / anim.duration;
      if (Math.abs(ratio - Math.round(ratio)) > 1e-6) {
        notes.push(
          `layer "${anim.id}" (${fmtNum2(anim.duration)}s loop) does not repeat a whole number of times in "${plan.animation}" (${fmtNum2(plan.duration)}s), so the parameters it drives cannot close the loop; seam jumps there are expected (make the durations divide, or analyze the layers separately)`
        );
      }
    }
    const d = plan.duration;
    const t0 = plan.offset;
    const at = (t) => rig.pose({ ...options, time: t });
    const p0 = at(t0);
    const pairs = [SEAM_STEP, SEAM_FINE_STEP].map((h) => [at(t0 + d - 2 * h), at(t0 + d - h)]);
    const seamParams = [];
    for (const p of model.parameters) {
      let best = null;
      for (const [pa, pb] of pairs) {
        const end = Math.min(p.max, Math.max(p.min, 2 * pb.params[p.id] - pa.params[p.id]));
        const jump = p0.params[p.id] - end;
        if (!best || Math.abs(jump) < Math.abs(best.jump)) best = { end, jump };
      }
      if (Math.abs(best.jump) > Math.max(SEAM_PARAM_SHARE * (p.max - p.min), 1e-6)) seamParams.push({ id: p.id, start: r32(p0.params[p.id]), end: r32(best.end), jump: r32(best.jump) });
    }
    const seamBones = [];
    for (const b of model.bones) {
      const S = p0.bones[b.id];
      let distance2 = Infinity;
      let rotation = Infinity;
      for (const [pa, pb] of pairs) {
        const A = pa.bones[b.id];
        const B = pb.bones[b.id];
        const dist = Math.hypot(S.x - (2 * B.x - A.x), S.y - (2 * B.y - A.y));
        const rot = angleDelta(S.rotation, B.rotation + angleDelta(B.rotation, A.rotation));
        if (dist < distance2) distance2 = dist;
        if (Math.abs(rot) < Math.abs(rotation)) rotation = rot;
      }
      if (distance2 > SEAM_PX || Math.abs(rotation) > SEAM_DEG) seamBones.push({ id: b.id, distance: r32(distance2), rotation: r32(rotation) });
    }
    let pixels = null;
    if (input.pixels !== false) {
      const scale = Math.min(1, SEAM_RENDER_SIDE / Math.max(model.meta.width, model.meta.height));
      const render = (pose) => renderPose(m, rig, pose, { viewBox: [0, 0, model.meta.width, model.meta.height], scale, supersample: 1 }).image;
      const diff = diffImages(render(p0), render(at(t0 + d)), { threshold: SEAM_PIXEL_THRESHOLD });
      pixels = { differentPixels: diff.differentPixels, ratio: r32(diff.differentPixels / (diff.width * diff.height)), maxDelta: diff.maxDelta, threshold: SEAM_PIXEL_THRESHOLD, scale: r32(scale) };
    }
    seam = { ok: !seamParams.length && !seamBones.length && (!pixels || pixels.ratio < 1e-3), params: seamParams, bones: seamBones, pixels };
    if (seamParams.length || seamBones.length) {
      const what = [
        ...seamParams.slice(0, 6).map((s) => `${s.id} ${fmtNum2(s.end)} -> ${fmtNum2(s.start)}`),
        ...seamBones.slice(0, 6).map((s) => `bone ${s.id} ${fmtNum2(s.distance, 1)} px / ${fmtNum2(s.rotation, 1)}\xB0`)
      ];
      const physicsOn = model.physics.length > 0 && input.physics !== false;
      const outputs = new Set(physicsOn ? model.physics.flatMap((g) => g.outputs.map((o) => o.param)) : []);
      const simulated = seamParams.filter((p) => outputs.has(p.id)).map((p) => p.id);
      const keyed = seamParams.filter((p) => !outputs.has(p.id)).map((p) => p.id);
      const advice = [];
      if (keyed.length) advice.push(`make the last keys of ${listIds(keyed, 6)} equal the first (or use ease "smooth")`);
      if (simulated.length) {
        advice.push(
          plan.offset ? `physics outputs ${listIds(simulated, 6)} have not settled into the loop after ${fmtNum2(plan.offset)}s warm-up: pass a longer warmup, or raise the damping` : `physics outputs ${listIds(simulated, 6)} start at rest, so the first cycle cannot close (expected without warmup, see above)`
        );
      }
      if (!seamParams.length) advice.push('make the last keys of the bone (or warp) tracks equal the first (or use ease "smooth")');
      const unseen = pixels && pixels.ratio < 1e-3 ? `; the rendered frames match (${fmtNum2(pixels.ratio * 100, 2)}% of pixels differ), so the jump may be invisible (e.g. a full turn of a spinning part)` : "";
      notes.push(`the loop does not close: at t=${fmtNum2(d)} -> 0 ${what.join(", ")}${seamParams.length + seamBones.length > 12 ? ", ..." : ""}; ${advice.join("; ")}${unseen}`);
    } else if (pixels && pixels.ratio >= 1e-3) {
      notes.push(`the frame one loop later differs from the first in ${fmtNum2(pixels.ratio * 100, 1)}% of pixels (physics or layers with other durations keep moving)${plan.offset ? "" : "; pass warmup to compare in the steady state"}`);
    }
  }
  return {
    animation: plan.animation,
    layers,
    duration: plan.duration,
    loop: plan.loop,
    frames: n,
    fps: plan.fps,
    window: [plan.times[0], plan.end],
    warmup: plan.offset,
    params,
    physics,
    ik,
    events,
    seam,
    bounds: stats.unionBounds()?.map(r32) ?? null,
    canvas: [model.meta.width, model.meta.height],
    outsideCanvas,
    notes
  };
}
function formatAnalysis(r) {
  const out = [];
  const title = [r.animation, ...r.layers].join(" + ");
  out.push(
    `analysis of ${title} (${fmtNum2(r.duration)}s${r.loop ? " loop" : ""}): ${r.frames} frames over t=${fmtNum2(r.window[0])}..${fmtNum2(r.window[1])}s${r.warmup ? ` after ${fmtNum2(r.warmup)}s warm-up` : ""}`
  );
  const changing = r.params.filter((p) => p.changes);
  out.push("", "PARAMETERS (min..max over the frames, [range])");
  for (const p of changing) {
    const limits = [p.min <= p.range[0] + 1e-9 ? "reaches min" : "", p.max >= p.range[1] - 1e-9 ? "reaches max" : ""].filter(Boolean).join(", ");
    out.push(`  ${p.id}  ${fmtNum2(p.min)}..${fmtNum2(p.max)}  [${fmtNum2(p.range[0])}..${fmtNum2(p.range[1])}]${limits ? `  ${limits}` : ""}`);
  }
  const constant2 = r.params.filter((p) => !p.changes);
  if (constant2.length) out.push(`  constant: ${listIds(constant2.map((p) => `${p.id}=${fmtNum2(p.min)}`), 20)}`);
  if (r.physics.length) {
    out.push("", "PHYSICS (raw output before clamping)");
    for (const p of r.physics) {
      const clamp2 = p.clampedFrames ? `clamped in ${shareText(p.clampedFrames, r.frames - p.overriddenFrames)}` : "never clamped";
      out.push(`  ${p.group}: ${p.param} ${clamp2}, peak raw ${fmtNum2(p.peak)} at t=${fmtNum2(p.peakAt)}s vs range ${fmtNum2(p.range[0])}..${fmtNum2(p.range[1])}${p.overriddenFrames ? ` (overridden by an explicit value in ${p.overriddenFrames} frames)` : ""}`);
    }
  }
  if (r.ik.length) {
    out.push("", `IK (extension = distance / max reach; >= 1 out of reach, > ${SNAP_EXTENSION} snap risk)`);
    for (const k of r.ik) {
      out.push(
        `  ${k.id}: max extension ${fmtNum2(k.maxExtension)} at t=${fmtNum2(k.maxExtensionAt)}s; out of reach in ${k.outOfReachFrames} frames; nearly straight in ${k.nearStraightFrames} frames; max error ${fmtNum2(k.maxError, 2)} px${k.maxStretch > 1 ? `; stretched up to x${fmtNum2(k.maxStretch)}` : ""}`
      );
    }
  }
  if (r.events.length) {
    out.push("", "EVENTS");
    for (const e of r.events) out.push(`  ${e.animation}:${e.name}  t=${fmtNum2(e.t)}s${e.animation !== r.animation ? ` (layer time; frame at t=${fmtNum2(e.at)}s)` : ""}`);
  }
  if (r.seam) {
    out.push("", `LOOP SEAM (end of the loop extrapolated to t=${fmtNum2(r.duration)} vs t=0)`);
    if (!r.seam.params.length && !r.seam.bones.length) out.push("  parameters and bones close the loop");
    for (const p of r.seam.params) out.push(`  param ${p.id}: ${fmtNum2(p.end)} at the end -> ${fmtNum2(p.start)} at the start (jump ${fmtNum2(p.jump)})`);
    for (const b of r.seam.bones) out.push(`  bone ${b.id}: jumps ${fmtNum2(b.distance, 2)} px, ${fmtNum2(b.rotation, 2)}\xB0`);
    if (r.seam.pixels) out.push(`  pixels: ${fmtNum2(r.seam.pixels.ratio * 100, 2)}% differ between t=0 and one loop later (threshold ${r.seam.pixels.threshold}, max delta ${r.seam.pixels.maxDelta})`);
  }
  out.push("", "BOUNDS");
  out.push(`  visible parts over all frames: ${r.bounds ? `[${r.bounds.map((v) => fmtNum2(v, 1)).join(", ")}]` : "nothing visible"} (canvas ${r.canvas[0]}x${r.canvas[1]})`);
  for (const o of r.outsideCanvas) {
    out.push(
      o.always ? `  ${o.part} extends beyond the canvas in every frame (up to ${fmtNum2(o.maxOverflow, 1)} px)` : `  ${o.part} leaves the canvas in ${shareText(o.frames, r.frames)}, up to ${fmtNum2(o.maxOverflow, 1)} px at t=${fmtNum2(o.at)}s`
    );
  }
  if (r.notes.length) out.push("", "NOTES", ...r.notes.map((n) => `  - ${n}`));
  return out.join("\n");
}
export {
  analyzeAnimation,
  decodePNG,
  diffImages,
  encodePNG,
  formatAnalysis,
  importSpineFile,
  inspectPose,
  inspectSeries,
  loadModelFile,
  renderFrame,
  renderSheet,
  requireRig,
  spineModelText,
  writeOutputFiles
};
