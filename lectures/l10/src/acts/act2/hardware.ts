import {Clock, Stage, P, anchor, before, bracket, ease, ink, matrix, mix, on, point,
  travel} from './geometry';

// Decimal SI rates, dense (non-sparse) BF16. Both rulers register the balance
// pin at the same physical x, even when the next shot changes to log spacing.
const dense = 989, bandwidth = 3.35, balance = dense / bandwidth;
const left = 244, right = 1690, axisY = 719;
const pin = mix(left, right, balance / 600);
const logX = (v: number) => left + (pin-left) * Math.log(v) / Math.log(balance);

function balancePin(g: Stage, a: number, red: number, units: number) {
  g.line([pin, 653, pin, 743], P.gold, 3.6, a, false, true);
  g.line([pin, 650, pin, 744], P.coral, 2.1, a * red);
  point(g, pin, axisY, 7.5, P.gold, a);
  const numberX = pin-70*a;
  ink(g, balance.toFixed(2), numberX, 610, 42, a, P.gold);
  ink(g, 'FLOP/byte', pin+12, 610, 26, a*units, P.white, 'left');
}

function specSheet(g: Stage, b: Clock, a: number) {
  g.paper([238, 201, 629, 349], a);
  ink(g, 'H100 SXM', 273, 256, 42, a, P.bg, 'left');
  g.line([272, 300, 832, 300], P.bg, 1.3, .72 * a);
  const inspected = on(b, 'spec', 44);
  g.line([272, 300, mix(272, 832, inspected), 300], P.bg, 2.2, inspected*a);
  // Edge-on HBM memory stack and parallel contact fingers.
  for (let i = 0; i < 4; i++) g.rect([276, 345 + 22*i, 146, 14], P.bg, 1.5, a, true);
  for (let i = 0; i < 8; i++) {
    const x = 281 + i * 19;
    g.line([x, 425, x, 439], P.bg, 1.5, a);
  }
  ink(g, 'HBM3', 349, 476, 25, a, P.bg);
  ink(g, 'Memory bandwidth', 469, 343, 28, a, P.bg, 'left');
  g.rect([458, 380, 371, 92], P.bg, 1.5, a * on(b, 'bandwidth'), true);
  ink(g, '3.35 TB/s', 646, 426, 48, a * on(b, 'rate'), P.bg);
  ink(g, 'NVIDIA · H100 SXM', 836, 519, 18, a, P.bg, 'right', 'source');
}

function roofline(g: Stage, a: number, cross: number) {
  const x0 = 291, x1 = 824, base = 507, top = 311;
  const knee = mix(x0, x1, balance/600);
  g.line([x0, base, x1+12, base], P.axis, 2, a, true, true);
  g.line([x0, base, x0, 243], P.axis, 2, a, true, true);
  ink(g, 'FLOP/s', 291, 199, 29, a, P.white, 'left');
  ink(g, 'I', x1, 551, 29, a);
  g.line([x0, base, knee, top], P.coral, 4, a, false, true);
  g.line([knee, top, x1, top], P.green, 4, a, false, true);
  g.line([knee, top+10, knee, base], P.gold, 1.7, a, false, true, true);
  point(g, knee, top, 8, P.gold, a);
  point(g, mix(knee, x1-66, cross), top, 6, P.green, cross * a);
  ink(g, '989 TFLOP/s', x1, 262, 28, a, P.green, 'right');
}

export function hardwareBalance(g: Stage, b: Clock) {
  const sheet = before(b, 'bound', 102), result = on(b, 'result', 21);
  specSheet(g, b, sheet);
  roofline(g, on(b, 'bound', 38), on(b, 'exceeds', 48));
  anchor(g, 'H100 密集算力与带宽 · 989 TFLOP/s ÷ 3.35 TB/s', 238, 128, 32,
    on(b, 'rate') * before(b, 'bound'));

  const denseType = on(b, 'dense'), rate = on(b, 'rate'), divide = on(b, 'divide');
  ink(g, 'Dense BF16', 1016, 217, 34, mix(.60, 1, denseType), P.gold, 'left');
  ink(g, 'HBM3', 1020, 428, 29, mix(.60, 1, on(b, 'bandwidth')), P.lightCyan, 'left');
  ink(g, '989 TFLOP', 1016, 309, 55, on(b, 'peak'), P.white, 'left');
  ink(g, '3.35 TB', 1016, 507, 55, rate, P.white, 'left');
  g.line([1018, 373, 1689, 373], P.white, 2.4,
    mix(.22, 1, Math.max(.58*on(b, 'balance'), divide)), false, true);
  for (const [i, y] of [309, 507].entries()) {
    const unit = i ? rate : on(b, 'peak');
    g.tex('\\cdot\\,\\text{s}^{-1}', 1599, y, 36, 'formula', {a: unit, color: P.white});
    g.line([1556, y+29, 1641, y-29], P.coral, 3.2, divide);
  }
  anchor(g, '硬件平衡线 295 · Balance ≈ 295 FLOP/byte', 1690, 609, 27, result, 'right');
  g.line([left, axisY, right, axisY], P.axis, 2, 1, true, true);
  for (let v = 0; v <= 600; v += 25) {
    const x = mix(left, right, v/600), major = v % 100 === 0;
    g.line([x, axisY-7, x, axisY+(major ? 13 : 6)], P.white, major ? 1.8 : 1,
      mix(.32, .76, on(b, 'compare')));
  }
  ink(g, '0', left, 770, 24);
  ink(g, '600', right, 770, 24);
  const bound = on(b, 'bound');
  g.line([left, axisY, pin, axisY], P.coral, 3, result);
  g.line([pin, axisY, right, axisY], P.green, 3, result);
  balancePin(g, result, bound, on(b, 'perByte'));
  ink(g, 'Memory-Bound (Bad)', 573, 766, 28, bound, P.coral);
  ink(g, 'Compute-Bound (Good)', 1329, 766, 28, bound, P.green);
  anchor(g, '计算受限对显存受限 · Compute vs Memory Bound', 238, 126, 33, bound);
}

export function oneRow(g: Stage, b: Clock) {
  const haul = travel(b, 'haul', 'sram'), row = on(b, 'vector');
  const idle = on(b, 'idle', 38), fall = travel(b, 'fall', 'byte');
  anchor(g, '单请求矩阵向量乘 · B = 1 MatVec Workload', 240, 123, 34,
    on(b, 'batch') * before(b, 'cores'));
  const x = mix(295, 825, haul);
  g.rect([243, 270, 382, 250], P.green, 2, .91, true);
  g.rect([767, 270, 373, 250], P.cyan, 2, .91, true);
  for (const y of [353, 376, 399]) g.line([625, y, 767, y], P.purple, 2.7,
    mix(.48, 1, on(b, 'memory')), true, true);
  g.rect([295, 321, 260, 146], P.green, 1.35, haul, true, true);
  g.rect([825, 321, 260, 146], P.cyan, 1.35, 1-haul, true, true);
  // A read leaves W resident in HBM. Uncover each stationary column only
  // after the outgoing copy has cleared it, so the two lattices never alias.
  for (let i=0; i<10; i++) {
    const column = 295+26*i, exposed = ease((x-column-26)/30);
    matrix(g, [column, 321, 26, 146], 1, 6, P.green, 1, exposed);
  }
  matrix(g, [x, 321, 260, 146], 10, 6, P.green);
  const inspect = on(b, 'matrix') * before(b, 'vector');
  g.rect([x-4, 317, 268, 154], P.green, 2.3, inspect, true);
  for (const port of [625, 767])
    g.data([port-5, 345, 10, 63], P.purple, .84 * on(b, port===625 ? 'hbm' : 'sram'));
  ink(g, 'HBM', 433, 566, 36);
  ink(g, 'SRAM', 1100, 555, 36, 1, P.white, 'right');
  ink(g, 'W[D,F]', 432, 219, 34, 1, P.green);
  matrix(g, [825, 235, 260, 12], 10, 1, P.cyan, on(b, 'batch'), mix(.30, 1, on(b, 'single')));
  bracket(g, 825, 1085, 257, -6, P.white, on(b, 'stream'));
  ink(g, 'x[1,D]', 957, 188, 32, on(b, 'batch'), P.lightCyan);
  g.line([1158, 376, 1222, 376], P.cyan, 2.5, row, true, true);
  ink(g, '2DF FLOPs', 677, 579, 29, on(b, 'work'), P.gold);

  // Of 100 equal areas only a fraction of ONE is lit. This is the ideal
  // roofline ceiling at I≈1, not a measured tensor-core utilization.
  const coreX = 1257, coreY = 244, pitchX = 42, pitchY = 22;
  ink(g, 'Tensor Cores', 1460, 185, 36);
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    const xx = coreX + pitchX*c, yy = coreY + pitchY*r;
    g.rect([xx, yy, 33, 15], P.lightCyan, 1.2, mix(.58, .28, idle), true);
  }
  g.data([coreX, coreY, 33 * 100 / balance, 15], P.gold, .86 * idle);
  g.tex('\\frac{I}{295.22} \\approx ' + (100/balance).toFixed(2) + '\\%', 1466, 516, 27, 'formula', {a: idle, color: P.gold});
  anchor(g, '张量核心大片闲置 · Tensor Cores Starved', 1690, 585, 28,
    on(b, 'cores'), 'right');

  g.line([left, axisY, right, axisY], P.axis, 2, 1, true, true);
  for (const [v, label] of [[1, '1'], [10, '10'], [100, '100'], [1000, '10^3'], [10000, '10^4']] as const) {
    const xx = logX(v);
    g.line([xx, axisY-9, xx, axisY+12], P.white, 1.6, .85);
    if (label.includes('^')) g.tex(label, xx, 763, 24, 'formula', {color: P.white});
    else ink(g, label, xx, 763, 25);
    for (let i = 2; i <= 9 && logX(i*v) < right-10; i++)
      g.line([logX(i*v), axisY, logX(i*v), axisY+6], P.axis, 1.3);
  }
  balancePin(g, 1, 1, 1);
  // The comparison point is revealed at I≈1. It drops vertically; it never
  // represents a fictitious workload travelling through intermediate I values.
  point(g, left, mix(axisY-65, axisY, fall), 11, P.coral, on(b, 'fall'));
  bracket(g, left, pin-13, 649, 9, P.coral, on(b, 'gap'));
  ink(g, 'I  (FLOP/byte)', right, 772, 26, 1, P.white, 'right');
  anchor(g, '强度暴跌至 1 左右 · I ≈ 1 (300× Below Peak)', 241, 819, 31, on(b, 'gap'));
}
