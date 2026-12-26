// Stick figures for every exercise, drawn as SVG from joint positions.
// Limb lengths are fixed, and knees and elbows are worked out from where the
// feet and hands are, so the body keeps its proportions in every pose.
// Canvas is 200 x 190 with the floor at y = 184. Look at them all: npm run figures
const TORSO = 50, ARM = 25, LEG = 37;
export const problems = []; // poses a real body could not reach; a test keeps this empty
let drawing = '';

const f1 = n => Math.round(n * 10) / 10;
const line = (cls, ...pts) => `<polyline class="${cls}" points="${pts.map(p => p.map(f1).join(',')).join(' ')}"/>`;
const disc = (cls, x, y, r) => `<circle class="${cls}" cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const turn = deg => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];

// The joint between a and b. `side` picks which way it bends.
function joint(a, b, len, side) {
  const d = gap(a, b);
  if (d > len * 2 + 1.5) problems.push(`${drawing}: limb ${f1(d)} long, max ${len * 2}`);
  if (len === ARM && d > 46.5) return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; // an arm that is nearly straight is meant to be straight
  const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], h = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return [a[0] + u[0] * d / 2 - u[1] * h * side, a[1] + u[1] * d / 2 + u[0] * h * side];
}
// Near limbs get a pale edge so they stand out from the body, starting a little way from the hip or shoulder.
function limb(cls, a, b, ...rest) {
  const k = Math.min(.8, 15 / (gap(a, b) || 1));
  return (cls === 'near' ? line('halo', [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], b, ...rest) : '') + line(cls, a, b, ...rest);
}
const foot = (ankle, deg) => add(ankle, turn(deg), 13);

// Side view. S shoulder, H hip, A hand, F ankle; K and E fix a knee or elbow by hand.
// A2, F2 and so on are the far arm and leg. face: 1 looks clockwise of the spine, -1 the other way.
function side(p, behindArm = '') {
  const t = gap(p.H, p.S);
  if (Math.abs(t - TORSO) > 5) problems.push(`${drawing}: torso ${f1(t)}`);
  const up = [(p.S[0] - p.H[0]) / t, (p.S[1] - p.H[1]) / t];
  const hd = p.head || add(p.S, up, 21), fc = p.face || 1, eye = add(add(hd, [-up[1] * fc, up[0] * fc], 6), up, 2);
  const leg = (cls, F, K, bend, toe) => limb(cls, p.H, K || joint(p.H, F, LEG, bend ?? -1), F, foot(F, toe ?? 0));
  const arm = (cls, A, E, bend) => limb(cls, p.S, E || joint(p.S, A, ARM, bend ?? 1), A);
  return (p.A2 ? arm('far', p.A2, p.E2, p.arm2) : '') + (p.F2 ? leg('far', p.F2, p.K2, p.leg2, p.toe2) : '')
    + line('spine', p.H, p.S) + leg('near', p.F, p.K, p.leg, p.toe)
    + line('neck', p.S, hd) + disc('head', ...hd, 12) + disc('eye', ...eye, 2) + behindArm + arm('near', p.A, p.E, p.arm);
}
// Front view, mirrored around x = 100. y values for shoulder (s) and hip (h); points are [distance from the middle, y].
function front(p) {
  let out = `<path class="chest" d="M85 ${p.s}H115L108 ${p.h}H92Z"/>`;
  for (const m of [-1, 1]) {
    const at = q => [100 + m * q[0], q[1]], S = at([15, p.s]), A = at(p.A), H = at([8, p.h]), F = at(p.F);
    out += limb('near', H, p.K ? at(p.K) : joint(H, F, LEG, -m), F, add(F, [m * 6, 3]))
      + limb('near', S, joint(S, A, ARM, m), A);
  }
  return out + line('neck', [100, p.s], [100, p.s - 18]) + disc('head', 100, p.s - 21, 12) + disc('eye', 96, p.s - 22, 2) + disc('eye', 104, p.s - 22, 2) + `<path class="smile" d="M96 ${p.s - 17}q4 4 8 0"/>`;
}

// Equipment
const kit = (...pts) => line('kit', ...pts), pad = (...pts) => line('pad', ...pts), cable = (...pts) => line('cable', ...pts);
const box = (x, y, w, h, r = 5) => `<rect class="box" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const roller = (x, y) => disc('roller', x, y, 7);
const plate = (x, y, r = 16) => disc('weight', x, y, r) + disc('hub', x, y, 3);
function dumbbell(x, y, deg = 0) {
  const u = turn(deg), v = [-u[1], u[0]], c = [x, y];
  return line('grip', add(c, u, -11), add(c, u, 11)) + [-10, 10].map(k => line('bell', add(add(c, u, k), v, -5), add(add(c, u, k), v, 5))).join('');
}
const grip = (x, y, deg = 90) => line('handle', add([x, y], turn(deg), -8), add([x, y], turn(deg), 8));
const floor = '<path class="floor" d="M6 184H194"/>', mat = '<path class="mat" d="M10 185H190"/>';
function arrow(x1, y1, x2, y2, bow = 0) {
  const d = gap([x1, y1], [x2, y2]), n = [-(y2 - y1) / d, (x2 - x1) / d], c = [(x1 + x2) / 2 + n[0] * bow, (y1 + y2) / 2 + n[1] * bow];
  const a = Math.atan2(y2 - c[1], x2 - c[0]) * 180 / Math.PI, tip = [x2, y2];
  return `<path class="arrow" d="M${x1} ${y1}Q${f1(c[0])} ${f1(c[1])} ${x2} ${y2}"/>` + line('arrow', add(tip, turn(a + 145), 9), tip, add(tip, turn(a - 145), 9));
}

export const FIGURES = {};
// parts: one function per picture, returning SVG
function draw(name, captions, ...parts) {
  drawing = name;
  FIGURES[name] = parts.map((p, i) => ({ caption: captions[i], svg: `<svg class="fig" viewBox="0 0 200 190" aria-hidden="true">${p()}</svg>` }));
}

/* Lower body */
{
  const seat = c => pad([26, 84], [62, 154], [84, 156]) + kit([50, 150], [50, 184]) + kit([84, 184], [186, 84]) + c;
  const legs = F => {
    const u = [.75, -.66], c = add(F, u, 9), v = [.66, .75], w = add(c, u, 17);
    return plate(...w, 17) + kit(c, w) + pad(add(c, v, -27), add(c, v, 17)) + side({ H: [74, 140], S: [42, 102], F, toe: -131, A: [72, 138] });
  };
  draw('Leg press', ['Knees bent', 'Push away'],
    () => floor + seat(legs([107, 111])) + arrow(150, 122, 172, 102), () => floor + seat(legs([127, 94])));
}
{
  const up = { H: [95, 105], S: [97, 55], F: [95, 178], A: [104, 103] }, down = { H: [70, 113], S: [117, 95], F: [95, 178], A: [112, 142] };
  const cap = ['Stand tall', 'Hips back, flat back'], go = arrow(78, 104, 48, 110, 4);
  draw('Romanian deadlift', cap, () => floor + side(up) + plate(104, 104) + go, () => floor + side(down) + plate(112, 144));
  draw('Dumbbell Romanian deadlift', cap, () => floor + side(up) + plate(104, 104, 9) + go, () => floor + side(down) + plate(112, 144, 9));
}
draw('Bulgarian split squat', ['Back foot on bench', 'Lower down'],
  () => floor + box(14, 146, 46, 38) + side({ H: [95, 112], S: [98, 62], F: [118, 178], F2: [47, 139], toe2: 160, A: [99, 110] }) + dumbbell(99, 112) + arrow(150, 100, 150, 134),
  () => floor + box(14, 146, 46, 38) + side({ H: [90, 138], S: [97, 88], F: [118, 178], F2: [47, 139], toe2: 160, A: [98, 136] }) + dumbbell(98, 138));
draw('Dumbbell stationary split squat', ['Feet apart', 'Lower down'],
  () => floor + side({ H: [95, 112], S: [95, 62], F: [126, 178], F2: [62, 172], toe2: 45, A: [96, 110] }) + dumbbell(96, 112) + arrow(155, 100, 155, 134),
  () => floor + side({ H: [93, 139], S: [95, 89], F: [126, 178], F2: [55, 170], toe2: 55, A: [96, 137] }) + dumbbell(96, 139));
draw('Dumbbell goblet squat', ['Hold at your chest', 'Sit down'],
  () => floor + side({ H: [92, 105], S: [94, 55], F: [94, 178], A: [112, 72] }) + dumbbell(117, 70, 90) + arrow(140, 95, 140, 135),
  () => floor + side({ H: [60, 143], S: [85, 100], head: [96, 82], F: [92, 178], A: [104, 116] }) + dumbbell(109, 114, 90));
{
  const chair = pad([54, 58], [62, 124], [100, 126]) + kit([80, 128], [80, 184]) + kit([56, 80], [40, 184]), knee = [107, 115];
  const sit = { H: [70, 115], S: [62, 66] };
  const curl = (F, r, toe) => chair + kit(knee, r) + side({ ...sit, F, toe, A: [90, 98] }) + pad([86, 102], [104, 102]) + roller(...r) + disc('hub', ...knee, 3);
  draw('Seated leg curl', ['Legs out', 'Pull heels under'],
    () => floor + curl([143, 112], [140, 124], -80) + arrow(158, 130, 122, 164, -12), () => floor + curl([95, 150], [84, 148], 20));
  const ext = (F, r, toe, F2) => chair + kit(knee, r) + side({ ...sit, F, toe, A: [72, 112], ...(F2 ? { F2, toe2: 15 } : {}) }) + roller(...r) + disc('hub', ...knee, 3);
  const low = [104, 152], go = arrow(134, 158, 160, 126, 10);
  draw('Leg extension', ['Knees bent', 'Straighten legs'], () => floor + ext(low, [116, 149], 15) + go, () => floor + ext([143, 111], [141, 100], -75));
  draw('Single-leg leg extension', ['Knees bent', 'Straighten one leg'], () => floor + ext(low, [116, 149], 15, [98, 151]) + go, () => floor + ext([143, 111], [141, 100], -75, low));
}
{
  const bench = pad([32, 131], [124, 131]) + kit([50, 134], [50, 184]) + kit([112, 134], [112, 184]), knee = [132, 118];
  const lie = { H: [95, 118], S: [46, 116], head: [26, 110], face: -1, A: [54, 154], arm: -1 };
  draw('Lying leg curl machine', ['Legs straight', 'Heels to your butt'],
    () => floor + bench + kit(knee, [164, 107]) + side({ ...lie, F: [168, 118], toe: 60 }) + roller(164, 106) + arrow(176, 92, 144, 66, -10),
    () => floor + bench + kit(knee, [116, 82]) + side({ ...lie, K: knee, F: [127, 81], toe: -35 }) + roller(115, 84));
}
{
  const m = (p, w) => pad([30, 104], [48, 146]) + kit([40, 132], [40, 184]) + box(130, 180, 44, 5, 2) + kit([28, 160], w, [172, w[1] - 6]) + plate(172, w[1] - 6, 14) + side({ F: [142, 175], ...p }) + roller(...w);
  draw('Hip thrust machine', ['Hips low', 'Drive hips up'],
    () => floor + m({ S: [57, 119], H: [94, 153], A: [90, 141] }, [101, 139]) + arrow(122, 118, 122, 88), () => floor + m({ S: [57, 119], H: [107, 127], A: [96, 119] }, [109, 112]));
  draw('Dumbbell glute bridge on mat', ['Hips on the mat', 'Lift hips'],
    () => mat + side({ S: [50, 173], H: [100, 174], head: [29, 169], F: [140, 178], A: [92, 160], arm: -1 }) + plate(100, 160, 9) + arrow(100, 138, 100, 108),
    () => mat + side({ S: [50, 172], H: [96, 151], head: [30, 169], F: [140, 178], A: [88, 143], arm: -1 }) + plate(95, 136, 9));
}
{
  const cap = ['Stand tall', 'Step back and lower'], up = { H: [120, 105], S: [120, 55], F: [120, 178] }, low = { H: [97, 139], S: [99, 89], F: [120, 178], F2: [52, 169], toe2: 58 };
  const go = arrow(104, 160, 62, 160, 8);
  draw('Dumbbell reverse lunge', cap, () => floor + side({ ...up, A: [121, 103] }) + dumbbell(121, 105) + go, () => floor + side({ ...low, A: [100, 137] }) + dumbbell(100, 139));
  draw('Bodyweight reverse lunge', cap, () => floor + side({ ...up, A: [126, 96] }) + go, () => floor + side({ ...low, A: [104, 130] }));
}
{
  const chair = box(80, 56, 40, 76, 10) + box(72, 130, 56, 12) + kit([100, 142], [100, 184]);
  const m = (k, a) => floor + chair + front({ s: 76, h: 126, K: [k, 134], F: [k + 1, 172], A: [37, 118] }) + [-1, 1].map(s => line('handle', [100 + s * 32, 121], [100 + s * 44, 121])).join('') + [-1, 1].map(s => pad([100 + s * (k + 11), 122], [100 + s * (k + 11), 146])).join('') + a;
  draw('Hip abduction machine', ['Knees together', 'Push knees apart'], () => m(11, arrow(134, 158, 166, 158) + arrow(66, 158, 34, 158)), () => m(40, ''));
}
{
  const p = { S: [52, 162], H: [102, 166], head: [31, 160], F2: [175, 175], toe2: 0, A2: [10, 178], A: [78, 180], toe: 0 };
  const band = (x1, y1, x2, y2) => line('band', [x1, y1], [x2, y2]);
  draw('Side-lying hip abduction', ['Lie on your side', 'Lift top leg'],
    () => mat + side({ ...p, F: [175, 162] }) + band(141, 160, 141, 175) + arrow(168, 142, 158, 108, 5),
    () => mat + side({ ...p, F: [157, 118], toe: -35 }) + band(131, 139, 139, 174));
}
{
  const m = p => floor + kit([112, 116], [112, 184]) + kit([50, 162], [50, 184]) + kit([50, 164], [112, 130]) + pad([92, 124], [118, 100]) + pad([40, 154], [60, 170]) + side({ H: [100, 98], F: [48, 150], toe: 45, ...p }) + roller(47, 134);
  draw('Glute-focused hyperextension', ['Hang from the hips', 'Lift, squeeze glutes'],
    () => m({ S: [139, 129], A: [139, 177] }) + arrow(178, 120, 178, 76, 8), () => m({ S: [135, 63], A: [135, 111] }));
}
{
  const p = { S: [52, 172], H: [102, 174], head: [31, 168], face: -1, A: [30, 181], arm: 1, F2: [175, 177], toe2: 20 };
  draw('Prone bent-knee hip extension on mat', ['Lie down, bend a knee', 'Push heel up'],
    () => mat + side({ ...p, K: [139, 174], F: [139, 137], toe: -5 }) + arrow(164, 130, 164, 98), () => mat + side({ ...p, K: [135, 158], F: [131, 121], toe: -10 }));
}
{
  const step = box(104, 176, 34, 8, 2), low = { H: [97, 103], S: [97, 53], F: [97, 176], toe: -20 }, high = { H: [101, 88], S: [101, 38], F: [101, 161], toe: 48 };
  const m = (p, y) => floor + step + kit([160, 184], [160, 20]) + kit([98, y + 4], [160, y + 4]) + pad([84, y + 4], [114, y + 4]) + side({ ...p, A: [122, y + 8] }) + grip(123, y + 8);
  draw('Standing calf raise machine', ['Heels low', 'Up on your toes'], () => m(low, 42) + arrow(70, 160, 70, 126), () => m(high, 27));
  draw('Standing dumbbell calf raise', ['Heels low', 'Up on your toes'],
    () => floor + step + side({ ...low, A: [98, 101] }) + dumbbell(98, 103) + arrow(70, 160, 70, 126), () => floor + step + side({ ...high, A: [102, 86] }) + dumbbell(102, 88));
}

/* Upper body */
{
  const m = (A, a = '') => floor + kit([40, 184], [40, 24], [88, 24]) + pad([50, 66], [58, 138], [92, 142]) + kit([76, 144], [76, 184])
    + side({ H: [70, 130], S: [64, 81], F: [112, 178], A }, kit([88, 24], A) + plate(88 + (A[0] - 88) * .3 + 13, 46, 14)) + grip(...A) + a;
  draw('Machine chest press', ['Handles at chest', 'Push forward'], () => m([84, 88], arrow(112, 92, 146, 92)), () => m([112, 86]));
}
{
  const legs = { K: [62, 176], F: [35, 151], toe: -140 };
  draw('Knee push-ups', ['Arms straight', 'Chest to the floor'],
    () => mat + side({ S: [136, 131], H: [94, 157], ...legs, A: [138, 179] }) + arrow(170, 122, 170, 152),
    () => mat + side({ S: [146, 160], H: [98, 170], ...legs, A: [138, 179], E: [122, 157] }));
}
{
  const cap = ['Hands at shoulders', 'Press up'], bells = (x, y) => dumbbell(100 - x, y) + dumbbell(100 + x, y);
  const sit = A => floor + box(82, 72, 36, 64, 8) + box(74, 134, 52, 12) + kit([100, 146], [100, 184]) + front({ s: 84, h: 132, K: [20, 142], F: [21, 175], A }) + bells(...A);
  draw('Dumbbell shoulder press', cap, () => sit([38, 74]) + arrow(172, 72, 172, 40), () => sit([23, 38]));
  const stand = A => floor + front({ s: 55, h: 104.5, F: [11, 178], A }) + bells(...A);
  draw('Standing dumbbell shoulder press', cap, () => stand([38, 45]) + arrow(172, 50, 172, 18), () => stand([23, 10]));
  const raise = A => floor + front({ s: 55, h: 104.5, F: [11, 178], A }) + plate(100 - A[0], A[1], 9) + plate(100 + A[0], A[1], 9);
  for (const n of ['Dumbbell lateral raise', 'Standing dumbbell lateral raise']) {
    draw(n, ['Arms at your sides', 'Lift out to the sides'], () => raise([25, 103]) + arrow(145, 104, 168, 72, 8) + arrow(55, 104, 32, 72, -8), () => raise([63, 55]));
  }
}
{
  const m = (y, a = '') => floor + kit([100, 6], [100, y]) + box(72, 146, 56, 12) + kit([100, 158], [100, 184])
    + front({ s: 92, h: 140, K: [21, 150], F: [22, 177], A: [40, y] }) + pad([68, 139], [132, 139]) + line('handle', [42, y + 8], [52, y], [148, y], [158, y + 8]) + a;
  draw('Lat pulldown', ['Arms up', 'Pull bar to chest'], () => m(50, arrow(176, 50, 176, 84)), () => m(90));
  const bar = kit([30, 184], [30, 24]) + kit([170, 184], [170, 24]) + line('handle', [24, 24], [176, 24]);
  draw('Pull-up', ['Hang', 'Chin over the bar'],
    () => floor + bar + front({ s: 69, h: 118, K: [9, 150], F: [8, 168], A: [34, 25] }) + arrow(150, 100, 150, 66),
    () => floor + bar + front({ s: 38, h: 87, K: [9, 120], F: [8, 140], A: [34, 25] }));
}
{
  const m = (A, S, a = '') => floor + box(30, 150, 64, 8) + kit([60, 158], [60, 184]) + box(164, 60, 24, 124) + pad([140, 128], [146, 166]) + kit([146, 166], [164, 170])
    + side({ H: [62, 140], S, F: [128, 150], toe: -72, A }, cable(A, [166, 110])) + grip(...A) + a;
  draw('Seated cable row', ['Arms long', 'Pull to your belly'], () => m([113, 108], [68, 91], arrow(146, 84, 112, 84)), () => m([82, 114], [60, 90]));
}
{
  const m = A => floor + box(50, 146, 118, 10) + kit([66, 156], [66, 184]) + kit([152, 156], [152, 184])
    + side({ H: [70, 108], S: [119, 98], F: [58, 178], K2: [80, 141], F2: [44, 141], toe2: 170, A2: [134, 142], A }) + dumbbell(...A);
  draw('Dumbbell row', ['Arm hangs down', 'Pull elbow back'], () => m([116, 146]) + arrow(94, 72, 72, 60, 2), () => m([101, 119]));
}
{
  const cap = ['Arms long', 'Pull to your face'], p = { H: [66, 105], S: [64, 55], F: [66, 178] };
  const far = A => ({ ...p, A }), near = { ...p, A: [80, 44], E: [45, 60] }, go = arrow(134, 22, 100, 22);
  const post = box(162, 14, 22, 170), rope = A => cable(add(A, [14, 0]), [164, 40]) + line('band', A, add(A, [14, 0]));
  draw('Cable face pull', cap, () => floor + post + side(far([112, 46]), rope([112, 46])) + grip(112, 46) + go, () => floor + post + side(near, rope([80, 44])) + grip(80, 44));
  const pole = kit([172, 184], [172, 14]), band = A => line('band', A, [172, 40]);
  draw('Resistance band face pull', cap, () => floor + pole + side(far([112, 46]), band([112, 46])) + go, () => floor + pole + side(near, band([80, 44])));
}

/* Core */
{
  const p = { S: [52, 172], H: [102, 174], head: [31, 169] }, table = { K: [104, 137], F: [141, 138], toe: -85 };
  draw('Dead bug', ['Arms and knees up', 'Opposite arm and leg'],
    () => mat + side({ ...p, ...table, A: [54, 125] }) + arrow(42, 122, 16, 140, -8) + arrow(158, 138, 176, 156, -6),
    () => mat + side({ ...p, ...table, A: [10, 150], A2: [54, 125], F2: [174, 165], toe2: -80 }));
  draw('Reverse crunch', ['Knees over hips', 'Curl hips up'],
    () => mat + side({ ...p, ...table, A: [98, 180] }) + arrow(130, 108, 98, 96, -6),
    () => mat + side({ ...p, H: [97, 156], K: [74, 127], F: [102, 103], toe: -120, A: [98, 181] }));
}
draw('Plank', ['Straight line, belly tight'], () => mat + side({ S: [141, 151], H: [92, 161], F: [19, 173], toe: 62, E: [141, 178], A: [164, 179], head: [161, 145] }));
draw('Side plank', ['Hips up, body straight'], () => mat + side({ S: [56, 148], H: [105, 160], F: [176, 177], toe: 0, head: [36, 143], E2: [56, 178], A2: [80, 180], A: [62, 100] }));
