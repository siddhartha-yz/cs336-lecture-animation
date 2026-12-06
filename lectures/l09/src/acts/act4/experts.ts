import {
  P, anchor, axes, between, bracket, clamp, credit, ease, label, mix, on, ring,
  sample, until, xTick, yTick, type Clock, type Ink, type Point, type Stage
} from './graphics';
import { fittedLoss, isoFits } from './measurements';

const pairs = [[1, 4], [2, 6], [0, 7]], tokenInk = [P.gold, P.cyan, P.purple] as const;
const expertX = (i: number) => 234 + 99 * i;
const bankX = 208, pitch = 24, jaw = bankX + 2 * pitch;
const totalBracketY = 724;

type Route = { gain: number[]; names: number[]; travel: number[]; landed: number[] };
function router(g: Stage, route: Route, a: number, store: number, count: number, bench: number, output: number, named = bench, pins = 0) {
  const rx = 654;
  g.glass([rx - 87, 183, 174, 72], P.purple, bench);
  label(g, 'Router', rx, 219, 31, named);
  for (let j = 0; j < 8; j++)
    g.data([rx - 64 + 17 * j, 210, 10, 18], P.purple, .87 * pins);
  // Light crosses the output of a single token register and fans out to two experts.
  for (const [j, pair] of pairs.entries()) {
    const alpha = route.gain[j] * a;
    g.glass([208, 183, 171, 72], tokenInk[j], alpha);
    label(g, 'Token ' + ['A', 'B', 'C'][j], 293.5, 219, 31, route.names[j] * a);
    g.line([380, 219, rx - 107, 219], tokenInk[j], 2.6, alpha, true, true);
    const t = route.travel[j], input = ease(t * 2);
    sample(g, [mix(390, rx - 104, input), 219], tokenInk[j], alpha * Math.sin(Math.PI * input), 7);
    for (const i of pair) {
      const x = expertX(i), points: Point[] = [[rx, 256], [rx, 309], [x, 309], [x, 370]];
      g.path(points, tokenInk[j], 2.6, alpha, true);
      const u = clamp((t - .44) / .56), lengths = [53, Math.abs(rx - x), 61], total = lengths.reduce((n, v) => n + v);
      const d = u * total;
      const tip: Point = d < 53 ? [rx, 256 + d] : d < total - 61 ? [mix(rx, x, (d - 53) / lengths[1]), 309] : [x, 370 - (total - d)];
      sample(g, tip, tokenInk[j], alpha * Math.sin(Math.PI * u), 7);
    }
  }
  const activeWeight = (i: number) => pairs.reduce((s, pair, j) => s + (pair.includes(i) ? route.landed[j] : 0), 0);
  for (let i = 0; i < 8; i++) {
    const x = expertX(i), lit = activeWeight(i);
    g.data([x - 25, 382, 50, 82], P.cyan, .87 * bench * mix(1, .18, store) * (1 - lit));
    g.data([x - 25, 382, 50, 82], P.green, .89 * lit * a);
    for (let j = 0; j < 3; j++)g.line([x - 21, 399 + 21 * j, x + 21, 399 + 21 * j], P.white, 1.2, bench * mix(.18, .8, lit));
    label(g, 'Expert ' + (i + 1), x, 495, 21, named);
  }
  bracket(g, bankX, jaw, 559, -11, P.green, store);
  g.tex('\\text{Active Parameters } (N_{\\text{active}})', jaw + 31, 557, 25, 'formula', {color: P.white, a: store, align: 'left'});
  label(g, '2 per token', 956, 557, 24, store, 'right');
  for (let i = 0; i < 32; i++) {
    const visible = clamp(count - i), lit = activeWeight(i), x = bankX + pitch * i;
    if (visible > 0) {
      g.data([x, 628, 19, 54], P.cyan, .88 * bench * mix(1, .18, store) * (1 - lit) * visible);
      g.data([x, 628, 19, 54], P.green, .89 * a * lit * visible);
    }
  }
  bracket(g, bankX, bankX + pitch * count, totalBracketY, -14, P.gold, output);
}

const totalBoard = { left: 1141, top: 214, right: 1710, bottom: 678 };
const totalX = (u: number) => mix(1166, 1689, (u + 2.12) / 5.24);
const totalY = (v: number) => mix(651, 237, (v - 2.15) / .70);
const displayedFits = [0, 3, 7, 9, 10];
const fitInks = [P.gold, P.orange, P.coral, P.magenta, P.purple] as const;
function totalCurves(g: Stage, b: Clock) {
  const a = on(b, 'open'), show = on(b, 'study'), trend = between(b, 'optimal', 'sparse');
  const counts = a * until(b, 'study', 27), split = between(b, 'subset', 'active');
  label(g, 'Expert pool', 1141, 104, 35, counts, 'left');
  for (const [i, title] of ['Stored', 'Used by this token'].entries()) {
    const y = 301 + 204 * i;
    label(g, title, 1141, y, 29, counts, 'left');
    g.line([1141, y + 92, 1710, y + 92], P.axis, 1.8, counts, false, true);
    for (let j = 0; j < 8; j++) {
      const x = 1145 + j * 70;
      if (!i || j < 2) g.data([x, y + 43, 48, 32], i ? P.green : P.cyan, .87 * counts * (i ? split : 1));
      else g.rect([x, y + 43, 48, 32], P.cyan, 1.7, counts * (1 - split), true);
    }
  }
  axes(g, totalBoard, show);
  label(g, 'Pretraining Loss', 1141, 143, 35, show, 'left');
  label(g, 'Total Parameters', 1710, 771, 27, show, 'right');
  for (const [u, tag] of [[-2, '178M'], [0, '1.3B'], [2, '10B'], [3, '26B']] as const)
    xTick(g, totalX(u), totalBoard.bottom, tag, show);
  for (const v of [2.2, 2.4, 2.6, 2.8]) yTick(g, totalBoard.left, totalY(v), v.toFixed(1), show);
  label(g, 'C = 10²⁰ FLOPs', 1710, 190, 23, show, 'right');
  for (const [j, index] of displayedFits.entries()) {
    const fit = isoFits[index].total, offset = Math.sqrt((2.85 - fit[1]) / fit[2]);
    const l = Math.max(-2.12, fit[0] - offset), r = Math.min(3.12, fit[0] + offset);
    const grow = between(b, 'study', 'both'), points: Point[] = [];
    for (let k = 0; k <= 36; k++) {
      const u = mix(l, r, k * grow / 36);
      points.push([totalX(u), totalY(fittedLoss(u, fit))]);
    }
    g.path(points, fitInks[j], 3.1, show, true);
    // Outlined diamonds locate optima of the published fits, not new measured runs.
    const x = totalX(fit[0]), y = totalY(fit[1]), lit = ease(trend * 1.75 - j * .18);
    g.path([[x, y - 8], [x + 8, y], [x, y + 8], [x - 8, y], [x, y - 8]], fitInks[j], 3.1, lit, true);
  }
  label(g, 'S = 0% → 95%', 1153, 771, 23, on(b, 'sparse'), 'left');
}

export function experts(g: Stage, b: Clock) {
  const open = on(b, 'open'), enter = between(b, 'open', 'experts'), devices = on(b, 'experts', 40);
  const lit = on(b, 'subset'), route = between(b, 'because', 'bank'), store = on(b, 'stored');
  const fromEight = between(b, 'total', 'grow'), fromSixteen = between(b, 'optimal', 'sparse');
  const count = 8 + 8 * fromEight + 16 * fromSixteen;
  totalCurves(g, b);
  const fold = ease(enter * 1.8), drop = ease((enter - .40) / .60);
  bracket(g, 206, mix(1711, bankX + pitch * 8, fold), mix(153, totalBracketY, drop), mix(16, -14, drop), P.gold, (1 - devices));
  const landed = lit * ease((route - .81) / .19);
  router(g, { gain: [lit, 0, 0], names: [lit, 0, 0], travel: [route, 0, 0], landed: [landed, 0, 0] },
    devices, store, count, open, devices, devices, open * until(b, 'experts', 24));
  label(g, 'Each token', 208, 133, 30, on(b, 'because'), 'left');
  g.tex('\\text{Total Parameters } (N_{\\text{total}})', 208, 770, 25, 'formula', {color: P.white, a: devices, align: 'left'});
  const counts = [['8 experts', devices * until(b, 'total')], ['16 experts', on(b, 'grow') * until(b, 'optimal')],
  ['32 experts', on(b, 'sparse')]] as const;
  for (const [word, amount] of counts) label(g, word, 956, 770, 26, amount, 'right');
  anchor(g, b, '单 token 稀疏路由 · Sparse Token Routing', 'because', 'active');
  anchor(g, b, '总参激活彻底解耦 · Total vs Active Params', 'active', 'optimal');
  anchor(g, b, '大模型偏爱高稀疏 · Higher Sparsity at Scale', 'optimal', undefined);
  credit(g, 'Abnar et al., 2025 · Apple & MIT', on(b, 'abnar'));
}

const field = { left: 1152, top: 224, right: 1710, bottom: 633 };
const xS = (s: number) => mix(field.left, field.right, s / .95);
const yActive = (u: number) => mix(field.bottom, field.top, (u + 2.7) / 5.1);
// Actual dots in Fig. 1b, digitized against its three log/linear axes.
// The runs near 800M are not all exactly 800M. Plot each at its own ordinate,
// and keep the horizontal section through the fitted surface independent.
const observedRuns = [
  { s: 0, millions: 904, loss: 2.435 }, { s: .25, millions: 796, loss: 2.415 },
  { s: .50, millions: 958, loss: 2.377 }, { s: .75, millions: 930, loss: 2.317 },
  { s: .90, millions: 638, loss: 2.247 }, { s: .95, millions: 867, loss: 2.218 },
];
function isoLoss(s: number, u: number) {
  let j = 1;
  while (j < isoFits.length - 1 && isoFits[j].s < s) j++;
  const lo = isoFits[j - 1], hi = isoFits[j];
  return mix(fittedLoss(u, lo.active), fittedLoss(u, hi.active), (s - lo.s) / (hi.s - lo.s));
}
const levels = [2.24, 2.29, 2.34, 2.39, 2.44, 2.49];
const bandColors = [P.purple, P.blue, P.cyan, P.green, P.blue, P.purple, P.magenta];
function contourAt(loss: number, u: number) {
  let low = 0, high = .95;
  for (let j = 0; j < 16; j++) {
    const mid = (low + high) / 2;
    if (isoLoss(mid, u) > loss) low = mid; else high = mid;
  }
  return (low + high) / 2;
}
// Scan-convert filled isobands once, directly from Fig. 2c's family of fits.
// Each band is one continuous native Skia stroke with adjacent overlapping scans.
const bands: Point[][] = bandColors.map(() => []);
const contours: Point[][] = levels.map(() => []);
for (let row = 0; row < 96; row++) {
  const u = mix(-2.7, 2.4, (row + .5) / 96), y = yActive(u);
  const boundaries = [.95, ...levels.map(v => contourAt(v, u)), 0];
  bands.forEach((points, j) => {
    const l = xS(boundaries[j + 1]), r = xS(boundaries[j]);
    if (r - l > 1) points.push(...(row % 2 ? [[r, y], [l, y]] : [[l, y], [r, y]]) as Point[]);
  });
  contours.forEach((points, j) => {
    const x = xS(boundaries[j + 1]);
    if (x > field.left + 1 && x < field.right - 1) points.push([x, y]);
  });
}

function contourMap(g: Stage, b: Clock) {
  const open = on(b, 'open'), fieldInk = on(b, 'sweep', 48), scan = between(b, 'higher', 'unchanged');
  const s = .95 * scan, y = yActive(0);
  label(g, 'Active Parameters', field.left, 148, 34, open, 'left');
  label(g, 'C = 10²⁰ FLOPs', field.right, 195, 24, on(b, 'flops'), 'right');
  for (const [j, points] of bands.entries()) g.path(points, bandColors[j], 4.7, .81 * fieldInk, true);
  for (const points of contours) g.path(points, P.white, 1.3, .85 * on(b, 'active'), true);
  axes(g, field, open);
  for (const [u, name] of [[-2, '294M'], [0, '800M'], [2, '2.2B']] as const) yTick(g, field.left, yActive(u), name, open, P.white, 41);
  for (const s of [0, .5, .95]) xTick(g, xS(s), field.bottom, (s * 100) + '%', open);
  label(g, 'Sparsity', field.right, 723, 27, open, 'right');
  // The dark under-stroke keeps the gold fixed-N_active section legible on all bands.
  g.line([field.left, y, field.right, y], P.bg, 7, fieldInk);
  g.line([field.left, y, field.right, y], P.gold, 2.5, on(b, 'fixed'), false, true, true);
  const pos: Point = [xS(s), y];
  ring(g, pos, 11, P.bg, fieldInk, 5);
  ring(g, pos, 11, P.gold, fieldInk, 2.6);
  const loss = isoLoss(s, 0), read = on(b, 'lower');
  label(g, 'Loss', field.left, 772, 27, read, 'left');
  const meter = (v: number) => mix(1250, 1484, (v - 2.19) / .28);
  g.line([1250, 772, 1484, 772], P.white, 1.8, read, false, true);
  g.line([meter(loss), 762, meter(loss), 782], P.gold, 3, read, false, true);
  for (const obs of observedRuns) {
    const a = on(b, 'surface') * ease((s - obs.s + .025) / .025);
    const p: Point = [xS(obs.s), yActive(Math.log(obs.millions / 800) / Math.log(1.65))];
    g.dot(...p, 8, P.bg, a, true);
    sample(g, p, P.cyan, a, 5.8);
    sample(g, [meter(obs.loss), 772], P.cyan, a * read, 4.4);
  }
  sample(g, [1162, 722], P.cyan, on(b, 'surface'), 6.5);
  label(g, 'Measured runs', 1194, 722, 24, on(b, 'surface'), 'left');
  label(g, 'Fit ≈ ' + loss.toFixed(2), field.right, 772, 26, read, 'right');
}

export function idle(g: Stage, b: Clock) {
  const second = on(b, 'idle', 39), third = on(b, 'other', 39);
  const gain = [1 - second, second - third, third];
  const names = [until(b, 'idle'), second * until(b, 'other'), third];
  const pulses = [between(b, 'active', 'fixed'), between(b, 'idle', 'lowerLoss'), between(b, 'other', 'stream')];
  const next = ease((pulses[1] - .74) / .26), last = ease((pulses[2] - .74) / .26);
  router(g, { gain, names, travel: pulses, landed: [1 - next, next - last, last] }, 1, 1, 32, 1, 1);
  label(g, 'Each token', 208, 133, 30, 1, 'left');
  label(g, 'Fixed training compute', 956, 133, 28, on(b, 'fixed'), 'right');
  g.tex('\\text{Total Parameters } (N_{\\text{total}})', 208, 770, 25, 'formula', {color: P.white, a: until(b, 'hardware'), align: 'left'});
  label(g, '32 experts', 956, 770, 26, until(b, 'hardware'), 'right');
  const exit = on(b, 'hardware');
  g.line([210, 773, 969, 773], P.axis, 1.8, exit, true, true);
  for (const [j, key] of ['hardware', 'capacity', 'batch'].entries()) {
    const t = between(b, key, j === 0 ? 'capacity' : j === 1 ? 'batch' : 'learning');
    sample(g, [mix(225, 948, t), 773], tokenInk[j], Math.sin(Math.PI * t) * exit, 8);
  }
  label(g, 'Batch size B', 425, 815, 25, on(b, 'batch'));
  label(g, 'Learning rate η', 830, 815, 25, on(b, 'learning'));
  contourMap(g, b);
  anchor(g, b, '异词元激活异专家 · Different Tokens, Experts', 'experts', 'specialize', 205, 834, 32);
  anchor(g, b, '等算力稀疏度截线 · IsoFLOP Sparsity Slice', 'sweep', 'experts', 205, 834, 32);
  anchor(g, b, '闲置参数亦降损失 · Idle Experts Still Help', 'specialize', 'hardware', 205, 834, 32);
  credit(g, 'Abnar et al., 2025 · Apple & MIT', on(b, 'surface'));
}
