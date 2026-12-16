import { PNG } from 'pngjs';
import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createRig } from '../lib/rig.mjs';
import { pack } from '../lib/pack.mjs';
const profiles = {
  Dash: { sprinter: true, waist: [935, 51], damping: 0.31, accents: [6, 4] },
  Frost: { coat: true, waist: [469, 48], damping: 0.23, accents: [-4, -4] },
  Walker: { short: true, waist: [565, 43], damping: 0.69, accents: [-5, -10] },
  Beacon: { waist: [286, 43], damping: 0.4, accents: [4, 2] },
  Rose: { skirt: true, accents: [-7, 3] },
  Holly: { skirt: true, accents: [7, 5] },
  Market: { accents: [-7, -9] },
};
export function sprint(dir) {
  const D = 2.8,
    L = JSON.parse(fs.readFileSync(join(dir, 'layers.json')));
  const layers = [
    5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 30, 31, 32, 33, 34, 35, 36, 37,
    38, 39, 43, 44, 45, 46, 47, 52, 53, 54, 57, 58, 59, 60, 61, 62, 63, 74, 75, 76, 77, 79, 80, 81, 83, 84, 85, 92,
    93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 104, 105, 107, 108, 109, 113, 114, 116, 117, 118, 119, 127, 128,
    129, 130, 132, 133, 134, 135, 136, 162, 163, 164, 165, 167, 168, 170, 171, 172, 173, 174,
  ];
  for (let i of layers) {
    let l = L[i],
      { width: w, height: h, data: d } = PNG.sync.read(fs.readFileSync(join(dir, 'img', i + '.png')));
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0;
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) {
        if (d[(u + v * w) * 4 + 3] < 3 || (i === 12 && u < 65) || (i === 133 && v > 185)) continue;
        x0 = Math.min(x0, u);
        x1 = Math.max(x1, u + 1);
        y0 = Math.min(y0, v);
        y1 = Math.max(y1, v + 1);
      }
    if (x0 >= x1 || y0 >= y1) throw Error('Empty character layer ' + i);
    l.x += x0;
    l.y += y0;
    l.w = x1 - x0;
    l.h = y1 - y0;
    l.pixels = Buffer.alloc(l.w * l.h * 4);
    for (let v = 0; v < l.h; v++) d.copy(l.pixels, v * l.w * 4, ((v + y0) * w + x0) * 4, ((v + y0) * w + x1) * 4);
  }

  function adjust(id, X, Y) {
    // Align painted trim at the cut without changing the atlas or moving the knee.
    if (id === 172) X += 1.85 * smooth((1011 - Y) / 19);
    if (id === 24) {
      let z = smooth((349 - Y) / 12);
      Y -= 1.15 * z;
      X -= 0.56 * z;
    }
    // Tuck the back cut under the waistband, leaving the lower part of each leg free.
    if (id === 167) X += 7.6 * smooth((726 - X) / 26) * smooth(1 - Math.abs(Y - 1034) / 24);
    if (id === 162) X += 3 * smooth((1051 - Y) / 35);
    if (id === 44) X += 9 * smooth((593 - Y) / 42);
    if (id === 20) X += 5 * smooth((377 - Y) / 26);
    if (id === 95) X += 4 * smooth((635 - Y) / 24);
    if (id === 33) X += 4 * smooth((393 - Y) / 23);
    if (id === 92) {
      X -= 3.3 * smooth((X - 177) / 18);
      Y -= 1.4;
    }
    if (id === 94) X -= 2.1 * smooth((X - 182) / 11) * smooth((656 - Y) / 10);
    if (id === 93 && X > 187) {
      const z = ((X - 187) / 11) * smooth((655 - Y) / 9) * smooth((Y - 628) / 9);
      X -= 4.6 * z;
      Y += 2.1 * z;
    }
    return [X, Y];
  }
  const {
    cloth,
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
    sin,
    cos,
    smooth,
    parts,
    bones,
    slots,
    attachments,
    anim,
  } = createRig({ duration: D, width: 1080, height: 1432, images: L, adjust, profiles });
  // Front lane, long extension and a compact return.
  const spr = runner('Dash', [750, 1016], 5, 0.003, 13, -11, 1.9, 2, [827, 737]);
  detail(
    167,
    'DashArmhole',
    spr.core,
    730,
    827,
    40,
    43,
    (t) => {
      let f = 0.5 - 0.5 * cos(spr.phase(t) + 0.037);
      return [0, 5 * f, -7 * f];
    },
    60,
  );
  leg(spr, true, [172, 173], [773, 1026], [840, 1135], [904, 1350], 0, 29, 1396, 1);
  leg(spr, false, [162, 163], [725, 1033], [687, 1156], [529, 1128], 108, 27, 1396, 1);
  body(spr, 167, 78, 7);
  arm(spr, true, [170], [171], [765, 773], [644, 811], 98, 141, 0, 22);
  arm(spr, false, [164], [165], [836, 824], [877, 895], 99, 144, 0, 20);
  let locks = bone(
    'DashLocks',
    spr.head,
    [840, 638],
    (t) => [5 * sin(2 * spr.phase(t) - 0.23) + 1.4 * sin(spr.phase(t))],
    60,
  );
  part(168, spr.head, 'Dreads', (x, y) => mix(spr.head, locks, smooth((840 - x + (y - 643) * 0.6) / 92)), 12);
  part(174, spr.head, 'Confident', null, 0, 0);
  alpha(174, [
    [0, 0],
    [1.86, 0],
    [1.905, 1],
    [2.34, 1],
    [2.41, 0],
    [D, 0],
  ]);
  // Pink suit, lighter gait and a delayed flowing wave.
  let pink = runner('Rose', [510, 674], 4, 0.058, 10, -6, 1.9, 1.75, [601, 433]);
  body(pink, 129, 60);
  let skirt = bone(
    'RosePleat',
    pink.hips,
    [513, 685],
    (t) => [0, 6 * cos(pink.phase(t) + 0.11), 0, 1.086 + 0.033 * cos(2 * pink.phase(t) + 0.17), 1],
    48,
  );
  part(127, pink.hips, 'RoseSkirt', (x, y) => mix(pink.hips, skirt, smooth((y - 640) / 69)), 12);
  leg(pink, true, [118, 119], [526, 703], [593, 845], [663, 1016], 0, 27, 1082, 0.84);
  leg(pink, false, [116, 117], [476, 701], [423, 830], [311, 1008], 16, 26, 1082, 0.84);
  arm(pink, true, [132], [133], [539, 471], [429, 510], 89, 125, 0.015, 17);
  arm(pink, false, [113], [114], [627, 497], [645, 599], 78, 132, 0.015, 19);
  let hair1 = bone(
    'RoseWave',
    pink.head,
    [574, 394],
    (t) => [3.9 * sin(2 * pink.phase(t) - 0.37), 2 * cos(2 * pink.phase(t)), 0],
    48,
  );
  let hair2 = bone(
    'RoseEnds',
    hair1,
    [435, 451],
    (t) => [
      6.8 * sin(2 * pink.phase(t) - 0.59) + 1.3 * sin(3 * t),
      2 * sin(2 * pink.phase(t)),
      4 * cos(2 * pink.phase(t) + 0.08),
    ],
    48,
  );
  // Keep the underside of the hair overlapping the blazer during its follow-through.
  let tuck = bone('RoseCollar', pink.core, [540, 446], () => [0, 0, 3]);
  for (let i of [128, 130])
    part(
      i,
      pink.head,
      i === 130 ? 'GoldHair' : 'BackCurl',
      (x, y) => {
        let d = 602 - x + 0.31 * (y - 414),
          a = smooth((d - 30) / 114),
          b = smooth((d - 135) / 144);
        let z = smooth((y - 405) / 25) * smooth((590 - x) / 25) * smooth((x - 465) / 37);
        return {
          [tuck]: z,
          [pink.head]: (1 - z) * (1 - a),
          [hair1]: (1 - z) * a * (1 - b),
          [hair2]: (1 - z) * a * b,
        };
      },
      21,
      i === 130 ? 252 / 255 : 1,
    );
  for (let [i, name] of [
    [136, 'Focused'],
    [134, 'Grin'],
    [135, 'Effort'],
  ])
    part(i, pink.head, name, null, 0, i === 136 ? 1 : 0);
  alpha(136, [
    [0, 1],
    [0.73, 1],
    [0.76, 0],
    [0.92, 0],
    [0.95, 1],
    [1.76, 1],
    [1.8, 0],
    [2.35, 0],
    [2.39, 1],
    [D, 1],
  ]);
  alpha(135, [
    [0, 0],
    [0.73, 0],
    [0.76, 1],
    [0.92, 1],
    [0.95, 0],
    [D, 0],
  ]);
  alpha(134, [
    [0, 0],
    [1.76, 0],
    [1.8, 1],
    [2.35, 1],
    [2.39, 0],
    [D, 0],
  ]);
  // White jacket.
  let jack = runner('Frost', [850, 535], 4, 0.539, 8, -6, 1.4, 2.4, [881, 304]);
  squint(54, 'FrostBlink', jack.head, 904, 269, 13, 9, 0.43, 0.28);
  detail(
    54,
    'FrostSmile',
    jack.head,
    909,
    291,
    11,
    8,
    (t) => [0, 0, 0, 1 + 0.05 * sin(t * 2), 1 + 0.19 * sin(t * 2)],
    20,
  );
  detail(
    54,
    'FrostTuft',
    jack.head,
    887,
    223,
    33,
    29,
    (t) => [4 * sin(jack.phase(t) * 2 - 0.2), 1.8 * cos(jack.phase(t) * 2), -1.1 * sin(jack.phase(t) * 2)],
    48,
  );
  body(jack, 54, 51);
  leg(jack, true, [46, 47], [863, 548], [939, 645], [975, 788], -12, 24, 832, 0.81);
  leg(jack, false, [44, 45], [832, 564], [781, 644], [665, 640], 104, 24, 832, 0.81);
  part(43, jack.hips, 'FrostWaist', (x, y) => cloth(jack, x, y, { [jack.hips]: 1 }), 6);
  part(53, jack.core, 'Lining');
  let hem = bone('JacketHem', jack.core, [830, 442], (t) => [4.3 * sin(2 * jack.phase(t) - 0.25)], 48);
  part(58, jack.core, 'Jacket', (x, y) => mix(jack.core, hem, smooth((y - 420) / 88)), 15);
  let near = arm(jack, true, [62], [63], [804, 348], [738, 403], 78, 85, 0, 17);
  part(57, near.lower, 'FrostCuffA');
  part(59, near.lower, 'FrostHandA');
  let far = bone('FrostFarArm', jack.core, [890, 356], (t) => [43 - 43 * cos(jack.phase(t) + 0.02)], 40);
  let farLow = bone('FrostFarFore', far, [920, 437], (t) => [10 - 11 * cos(jack.phase(t) - 0.06)], 40);
  let cuff = shoulder(
    jack,
    'FrostFar',
    [890, 356],
    [920, 437],
    (t) => 43 - 43 * cos(jack.phase(t) + 0.02),
    40,
    21,
  );
  part(52, far, 'FrostSleeve', (x, y) => cuff(x, y, mix(far, farLow, smooth((x - 912) / 36))), 6);
  part(60, farLow, 'FrostCuffB');
  part(61, farLow, 'FrostHandB');
  // The dog walker.
  let old = runner('Walker', [142, 607], 5, 0.305, 5, -4, 3.1, 3.8, [201, 478]);
  leg(old, true, [93, 94], [164, 618], [181, 651], [187, 717], 0, 13, 748, 0.73, -2);
  leg(old, false, [95, 96], [119, 614], [105, 653], [46, 674], 91, 13, 748, 0.8);
  body(old, 97, 45, 6);
  part(92, old.hips, 'WalkerHem', (x, y) => cloth(old, x, y, { [old.hips]: 1 }), 4);
  let bag = bone('Satchel', old.core, [100, 539], (t) => [7 * sin(2 * old.phase(t) - 0.21)], 60);
  part(100, bag, 'Bag');
  let snack = bone(
    'Treat',
    bag,
    [81, 576],
    (t) => [8 * sin(2 * old.phase(t) - 0.33), 0, -4 + 4 * cos(2 * old.phase(t) - 0.31)],
    60,
  );
  part(101, snack, 'Treat');
  part(102, bag, 'Pocket');
  part(98, old.head, 'Gasp', null, 0, 0);
  part(99, old.head, 'Panic');
  cross(99, 98, 1.025, 1.35);
  for (let i of [104, 105]) {
    let b = 'Puff' + i,
      p = (t) => t * 4 + (i === 104 ? 0.16 : 0.61);
    let j = bone(
      b,
      old.head,
      [258, 458],
      (t) => [
        0,
        5 - 8 * cos(p(t)),
        (i === 104 ? -4 : 4) * (1 - cos(p(t))),
        0.87 - 0.28 * cos(p(t)),
        0.87 - 0.28 * cos(p(t)),
      ],
      40,
    );
    part(i, j, b);
    curve(
      (anim.slots[b] = {}),
      'alpha',
      Array.from({ length: 48 }, (_, a) => [0.56 - 0.43 * cos(p(a / 48) + 0.05)]),
      ['value'],
    );
  }
  let fist = bone('WalkerFist', old.core, [98, 504], (t) => [-20 + 28 * cos(old.phase(t))], 60);
  let fistB = bone('WalkerFarFist', old.core, [216, 535], (t) => [18 - 22 * cos(old.phase(t) - 0.05)], 60);
  shortArm(109, old, fist, 'WalkerArm', 10, 49);
  shortArm(107, old, fistB, 'WalkerFarArm', 6, 25);
  let leash = bone('Lead', fist, [134, 552], (t) => [38 - 21 * cos(old.phase(t))], 60);
  let tip = bone(
    'LeadTip',
    leash,
    [171, 608],
    (t) => [14 * sin(old.phase(t) - 0.31) + 11 * sin(2 * old.phase(t))],
    60,
  );
  part(108, leash, 'Ribbon', (x, y) => mix(leash, tip, smooth((y - 583) / 55)), 8);
  // Dog bounding, then gathering.
  let pup = { anchor: bone('Pup', 'root', [280, 694]) };
  let dogPhase = (t) => t * 7 + 0.03;
  let dog = bone(
    'PupBound',
    pup.anchor,
    [279, 692],
    (t) => [-5 * sin(dogPhase(t) + 0.18), 1.5 * sin(dogPhase(t)), -5 - 9 * cos(dogPhase(t))],
    84,
  );
  let snout = bone('PupMuzzle', dog, [314, 676], (t) => [6 * sin(dogPhase(t) + 0.32) + 3 * sin(t * 3)], 84);
  detail(
    77,
    'PupEar',
    snout,
    303,
    644,
    30,
    33,
    (t) => [10 * sin(7 * t - 0.14), 0.8 * sin(7 * t), 3.3 * cos(7 * t - 0.1)],
    56,
  );
  part(77, dog, 'PupBody', (x) => mix(dog, snout, smooth((x - 283) / 40)), 9);
  detail(83, 'PupJaw', snout, 357, 678, 15, 13, (t) => [0, 0, 0.8 * sin(7 * t), 1, 0.82 + 0.24 * sin(7 * t)], 56);
  part(83, snout, 'Bark', null, 6);
  let tail = bone('Tail', dog, [239, 678], (t) => [16 * sin(dogPhase(t) - 0.25) + 7 * sin(t * 14)], 84);
  part(76, tail, 'Tail');
  for (let [i, x, y, a, b, phase] of [
    [74, 248, 686, -58, 61, 0.115],
    [85, 246, 692, -43, 47, -0.02],
    [75, 321, 699, 46, -50, -0.16],
    [84, 307, 703, 41, -48, 0.02],
  ]) {
    let name = 'Paw' + i;
    let p = bone(
      name,
      dog,
      [x, y],
      (t) => [a + b * cos(dogPhase(t) + phase), 0, -3 + 2 * cos(dogPhase(t) + phase)],
      84,
    );
    part(i, p, name);
  }
  for (let i of [79, 80, 81]) {
    let name = 'Yap' + i,
      p = (t) => t * 5 + 0.15 * (i - 79),
      b = bone(
        name,
        snout,
        [371, 655],
        (t) => [4 * sin(p(t)), 0, 0, 0.91 + 0.16 * cos(p(t)), 0.91 + 0.16 * cos(p(t))],
        40,
      );
    part(i, b, name);
    curve(
      (anim.slots[name] = {}),
      'alpha',
      Array.from({ length: 50 }, (_, a) => [0.55 + 0.44 * cos(p(a / 50))]),
      ['value'],
    );
  }
  // Back row.
  let girl = runner('Holly', [583, 361], 5, 0.64, 7, -7, 2.35, 3.6, [585, 258]);
  squint(9, 'HollyBlinkA', girl.head, 584, 232, 10.2, 10, 1.21, 0.16);
  squint(9, 'HollyBlinkB', girl.head, 606, 227, 6.5, 9, 1.21, 0.16);
  detail(
    9,
    'HollyLaugh',
    girl.head,
    600,
    246,
    12,
    11,
    (t) => [0, 0, 0.5 * sin(5 * t), 1 + 0.04 * sin(5 * t), 0.92 + 0.18 * sin(5 * t)],
    40,
  );
  detail(9, 'HatBobble', girl.head, 512, 253, 42, 45, (t) => [0, -2 * sin(10 * t), 3.6 * cos(10 * t - 0.24)], 60);
  body(girl, 9, 37, 12);
  leg(girl, true, [7, 8], [588, 377], [609, 417], [626, 478], 0, 10, 501, 0.89);
  leg(girl, false, [5, 6], [568, 379], [548, 413], [510, 478], 16, 10, 501, 0.89);
  let flower = bone('HollyWave', girl.core, [568, 279], (t) => [-4 + 7 * sin(3 * t) + 3 * cos(girl.phase(t))], 50);
  let bottle = bone(
    'HollyLift',
    girl.core,
    [616, 277],
    (t) => [5 + 8 * sin(t * 3 + 0.31) + 4 * cos(girl.phase(t) + 0.23)],
    50,
  );
  part(10, flower, 'Flower');
  shortArm(11, girl, flower, 'FlowerArm', 14, 61);
  shortArm(12, girl, bottle, 'BottleArm', 14, 52);
  part(13, bottle, 'Drink');
  part(14, bottle, 'Fingers');
  let glow = runner('Beacon', [158, 350], 4, 0.134, 8, -7, 2.3, 3.1, [173, 207]);
  leg(glow, true, [24, 23], [156, 351], [218, 412], [248, 511], 0, 18, 547, 0.86, 3);
  leg(glow, false, [20, 21], [146, 360], [115, 426], [35, 448], 96, 17, 547, 0.82, 4);
  let scarf = bone('Scarf', glow.core, [203, 232], (t) => [8 * sin(2 * glow.phase(t) - 0.3)], 48);
  detail(
    22,
    'BeaconCheer',
    glow.head,
    205,
    188,
    14,
    24,
    (t) => [0, 0, 0, 1 + 0.05 * sin(t * 3), 0.93 + 0.13 * sin(t * 3)],
    30,
  );
  detail(
    22,
    'BeaconPuff',
    glow.head,
    125,
    150,
    57,
    64,
    (t) => [3 * sin(8 * t), -2 * cos(8 * t), 3.6 * sin(8 * t - 0.15)],
    48,
  );
  part(
    22,
    glow.core,
    'BeaconCoat',
    (x, y) => {
      let k = smooth((225 - y) / 35),
        j = smooth((x - 207) / 38) * smooth((y - 214) / 31);
      return cloth(glow, x, y, { [glow.head]: k, [glow.core]: (1 - k) * (1 - j), [scarf]: j * (1 - k) });
    },
    6,
  );
  for (let [start, pivot, r] of [
    [17, [207, 219], 1],
    [25, [173, 226], -1],
  ]) {
    let p = bone(
      'Torch' + start,
      glow.core,
      pivot,
      (t) => [r * (7 * sin(2 * t) + 4 * sin(glow.phase(t) + 0.13))],
      48,
    );
    shortArm(start, glow, p, 'Torch' + start, 25, 93);
    for (let k = 1; k < 3; k++) part(start + k, p, 'Torch' + (start + k));
  }
  let chef = runner('Market', [358, 359], 3, 0.829, 5.5, -5, 2.3, 3.6, [371, 222]);
  leg(chef, true, [36, 37], [373, 360], [419, 424], [452, 489], 0, 20, 515, 0.77);
  leg(chef, false, [33, 34], [343, 371], [327, 418], [258, 464], 69, 18, 515, 0.77);
  let belt = bone('MarketBelt', chef.core, [334, 361], () => [0, 3, -3]);
  part(35, belt, 'MarketHips');
  let apron = bone('Apron', chef.core, [372, 316], (t) => [6 * sin(2 * chef.phase(t) - 0.17)], 36);
  detail(
    38,
    'MarketCall',
    chef.head,
    376,
    198,
    17,
    18,
    (t) => [0, 0, 0, 0.96 + 0.07 * sin(t * 4), 0.81 + 0.24 * sin(t * 4)],
    36,
  );
  squint(38, 'MarketEyeA', chef.head, 361, 177, 11, 9, 2.37, 0.3);
  squint(38, 'MarketEyeB', chef.head, 381, 174, 7, 9, 2.37, 0.3);
  part(
    38,
    chef.core,
    'MarketCoat',
    (x, y) => {
      let a = smooth((244 - y) / 44),
        b = smooth((y - 315) / 61);
      return { [chef.head]: a, [apron]: b, [chef.core]: 1 - a - b };
    },
    14,
  );
  let yell = bone('Calling', chef.core, [342, 258], (t) => [5 * cos(chef.phase(t)) + 4 * sin(2 * t)], 36);
  let yam = bone(
    'Offering',
    chef.core,
    [416, 248],
    (t) => [-4 + 5 * sin(chef.phase(t) + 0.31) - 2 * cos(6 * t)],
    36,
  );
  shortArm(39, chef, yell, 'CallingHand', 13, 42);
  shortArm(30, chef, yam, 'Yam30', 20, 72);
  for (let i of [31, 32]) part(i, yam, 'Yam' + i);
  for (let i of [162, 163, 164, 165, 116, 117, 113, 114, 44, 45, 74, 75, 95, 96, 20, 21, 33, 34, 5, 6])
    parts[i].color = 'f4f1f2ff';
  layers.splice(layers.indexOf(60), 2);
  layers.splice(layers.indexOf(53), 0, 60, 61);
  for (let i of layers) {
    if (!parts[i]) throw Error(i);
    slots.push(parts[i]);
  }
  let doc = {
    skeleton: {
      hash: createHash('sha256')
        .update(JSON.stringify({ bones, slots, attachments, anim }))
        .digest('base64')
        .slice(0, 12),
      spine: '4.0.64',
      x: -540,
      y: 0,
      width: 1080,
      height: 1432,
      images: './',
      fps: 60,
    },
    bones,
    slots,
    skins: [{ name: 'default', attachments }],
    animations: { Run: anim },
  };
  let json = JSON.stringify(doc, (k, v) => (typeof v === 'number' ? +v.toFixed(6) : v));

  return { json, page: pack(layers, L, 2048), name: 'SprintPack', bleed: 4 };
}
