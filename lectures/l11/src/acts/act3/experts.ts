import {Clock, Stage, P, ink, on, through, until, mix, ease, inscriptions, credit, point,
  stroke, arrow, axes, tickX, tickY, swatch, type Point} from './ink';

export function qwen(g: Stage, b: Clock) {
  const page = on(b, 'opening'), left = on(b, 'qwen25'), right = on(b, 'qwen3');
  const draw = through(b, 'deepseek', 'sweeps'), output = on(b, 'batch');
  const handover = through(b, 'original', 'reuse');

  g.glass([177, 153, 796, 588], P.cyan, page);
  g.glass([1061, 153, 680, 588], P.green, page);
  ink(g, 'Qwen2.5', 215, 210, 48, page, 'left');
  ink(g, '2024', 929, 208, 31, on(b, 'firstYear'), 'right');
  ink(g, 'Qwen3', 1101, 210, 48, page, 'left');
  ink(g, '2025', 1698, 208, 31, on(b, 'lastYear'), 'right');

  // These are search coordinates, not measured Qwen coefficients. The minima
  // travel along the fitted recipe as model size and training data change.
  const terms = ['N', 'D', 'Sparse MoE'];
  [298, 485, 748].forEach((x, i) => {
    ink(g, terms[i], x, 300, 37, on(b, 'reports'));
    arrow(g, [x, 341], [x, 388], P.cyan, left);
  });
  // Find the two publications on the spoken time axis. The same glass then
  // opens into the parameter sweep when the first report is named.
  const tour = on(b, 'tour') * until(b, 'look');
  const year = through(b, 'firstYear', 'lastYear');
  g.line([257, 492, 883, 492], P.white, 2, tour, false, true);
  for (const [j, label] of ['2024', '2025', '2026'].entries())
    tickX(g, 257 + 313 * j, 492, label, tour);
  point(g, mix(257, 883, year), 492, P.gold, tour, 8);
  ink(g, 'Scaling Sweeps', 215, 435, 35, on(b, 'look'), 'left');
  ink(g, 'Similar to DeepSeek', 922, 435, 26, on(b, 'deepseek'), 'right');
  const sweep = (j: number, u: number): Point => {
    const center = .34 + .08 * j;
    return [232 + 678 * u, 584 - 12 * j - 240 * (u - center) ** 2];
  };
  for (let j = 0; j < 3; j++) {
    const col = [P.lightCyan, P.green, P.gold][j];
    stroke(g, u => sweep(j, u), col, 2.9, left, draw);
    const u = mix(.16 + .18 * j, .34 + .08 * j, through(b, 'sweeps', 'rate'));
    point(g, ...sweep(j, u), col, draw, 6.5);
  }
  g.line([215, 610, 933, 610], P.cyan, 1.8, page, false, true);
  ink(g, 'Learning rate η', 235, 671, 32, on(b, 'rate'), 'left');
  ink(g, 'Batch size B', 910, 671, 32, output, 'right');

  // The same pair of outlets feeds the next report. No second sweep is drawn.
  const wires = [[419, 'Dense'], [536, 'Sparse MoE']] as const;
  for (const [y, name] of wires) {
    g.line([1100, y, 1435, y], P.green, 2.5, page, false, true, true);
    g.rect([1462, y - 35, 230, 70], P.green, 2, page, true);
    ink(g, name, 1577, y, 31, page);
    g.line([1100, y, 1100 + 335 * handover, y], P.green, 5, right, false, true);
    point(g, 1100 + 335 * handover, y, P.green, right, 7);
  }
  arrow(g, [987, 480], [1045, 480], P.green, on(b, 'next'), on(b, 'shorter'));
  ink(g, 'Reused Qwen2.5 Machinery', 1401, 312, 38, on(b, 'recipe'));
  g.glass([1099, 622, 604, 88], P.green, on(b, 'standard'));
  ink(g, 'Core Plumbing Now Standard', 1401, 666, 34, on(b, 'standard'));
  inscriptions(g, b, [
    ['look', 'Qwen2.5 扫参拟合 · Qwen2.5 Scaling Sweeps'],
    ['qwen3', '千问三直接复用管线 · Qwen3 Reuses Recipe', 'right'],
    ['standard', '基础缩放已成水电煤 · Core Plumbing Standardized', 'right'],
  ]);
  credit(g, 'Qwen2.5 2024 · Qwen3 2025', page);
}

export function expertBank(g: Stage, b: Clock) {
  const a = on(b, 'opening'), naming = on(b, 'definition'), eight = on(b, 'eight');
  const keep = until(b, 'definition');
  ink(g, 'Kimi K2', 195, 127, 40, on(b, 'kimi') * keep, 'left');
  ink(g, 'Mixture of Experts', 1720, 127, 37, on(b, 'moe') * keep, 'right');
  ink(g, 'Sparsity  =  Total Routed / Active Routed', 958, 124, 42, naming);
  const top = 200, bottom = 401;
  g.glass([187, top, 1072, bottom - top], P.green, a);
  g.glass([1334, top, 398, bottom - top], P.purple, a);
  ink(g, 'Routed experts', 222, 253, 33, a * until(b, 'eight'), 'left');
  ink(g, '8 Active Routed Experts', 222, 253, 33, eight, 'left');
  ink(g, '1 Shared Expert', 1533, 253, 32, on(b, 'shared'));
  for (let j = 0; j < 8; j++) {
    const x = 226 + 128 * j;
    g.rect([x, 304, 88, 55], P.green, 1.8, a, true);
    g.data([x, 304, 88, 55], P.green, .90 * ease((eight * 1.28 - .04 * j)));
  }
  g.rect([1415, 304, 235, 55], P.purple, 1.8, a, true);
  g.data([1415, 304, 235, 55], P.purple, .87 * on(b, 'shared'));
  // A shared expert is permanently on its own branch, outside the routed denominator.
  const gate = on(b, 'keeping');
  g.path([[229, 473], [229, 449], [726, 449], [726, 417]], P.green, 2.2, gate, true);
  g.path([[1221, 449], [1533, 449], [1533, 417]], P.purple, 2.2, gate, true);
  ink(g, 'per token', 1087, 449, 26, gate);
  const bank = on(b, 'plots');
  ink(g, 'Total routed pool', 195, 514, 33, bank, 'left');
  ink(g, '≠ Active Count', 1252, 513, 27, on(b, 'never'));
  ink(g, '≠ Percentage', 1590, 513, 27, on(b, 'percent'));
  // Each 64-expert tile has exactly eight rows and eight columns. Extending
  // the pool never adds another active slot in the rack above.
  const growth = through(b, 'varied', 'compute');
  for (let j = 0; j < 6; j++) {
    const x = 197 + 258 * j, y = 562, w = 229, h = 108;
    const lit = on(b, 'total') * ease(growth * 7 - j);
    g.rect([x, y, w, h], P.cyan, 2, bank, true);
    g.data([x, y, w, h], P.cyan, .86 * lit);
    for (let k = 1; k < 8; k++) {
      g.line([x + k * w / 8, y + 2, x + k * w / 8, y + h - 2], P.bg, 1.3, lit);
      g.line([x + 2, y + k * h / 8, x + w - 2, y + k * h / 8], P.bg, 1.3, lit);
    }
  }
  const entries = [[0, '64'], [1, '128'], [3, '256'], [5, '384']] as const;
  for (const [j, value] of entries) {
    const x = 426 + 258 * j;
    tickX(g, x, 677, value, on(b, 'total') * ease(growth * 7 - j));
  }
  inscriptions(g, b, [
    ['moe', '全面转向混合专家 · Frontier Shift to MoE'],
    ['shared', '八路由加一共享专家 · 8 Routed + 1 Shared'],
    ['definition', '稀疏度即总路由比激活 · Ratio = Total / Active', 'center'],
  ]);
  credit(g, 'Moonshot AI, 2025 · Kimi K2', a);
}

const ratios = [8, 16, 32, 48] as const;
const costs = [1.69, 1.39, 1.15, 1];
const colors = [P.cyan, P.purple, P.green, P.gold] as const;
const ratioPlot = {l: 276, r: 1029, t: 246, b: 671};
// Read from the validation panel of Kimi K2, Fig. 5 (also Lecture 11 p.26).
// The pixel grid used for digitization has 620 px/decade and 1180 px/loss unit.
const measuredLogC = (x: number) => 20 + (x - 180) / 620;
const measuredLoss = (y: number) => 1.5 + (473 - y) / 1180;
const sweeps: Point[][] = [
  [[564,412],[573,422],[583,411],[587,393],[592,370],[596,341],[605,258]],
  [[250,210],[253,230],[256,249],[260,265],[268,278],[279,252]],
  [[389,333],[392,350],[394,368],[398,385],[403,395],[411,409],[423,377],[429,349]],
  [[328,372],[335,379],[344,371],[351,351],[355,316],[362,274],[369,206]],
];
const limits = [
  [[474,362],[810,554]], [[147,196],[808,595]],
  [[228,291],[962,709]], [[335,379],[739,610]],
];
const slopes = limits.map(([[x0,y0],[x1,y1]]) =>
  Math.log(measuredLoss(y1) / measuredLoss(y0)) / (measuredLogC(x1) - measuredLogC(x0)));
const log48 = measuredLogC(mix(335, 509, (473 - 379) / (486 - 379)));
const logX = (logC: number) => mix(ratioPlot.l + 18, ratioPlot.r - 12, (logC - 19.91) / 1.26);
const lossY = (loss: number) => mix(ratioPlot.b - 26, ratioPlot.t + 25, (loss - 1.32) / .47);

// Figure 5's four frontiers are reconstructed locally around the cited
// level set. Their horizontal separations there are the reported FLOP factors.
function kimiCurve(j: number, u: number): Point {
  const logC = mix(19.96, 21.13, u), d = logC - log48 - Math.log10(costs[j]);
  return [logX(logC), lossY(1.5 * Math.exp(slopes[j] * d))];
}

export function sparsityCurves(g: Stage, b: Clock) {
  const a = on(b, 'opening'), draw = through(b, 'fixed', 'lower');
  const {l, r, t, b: base} = ratioPlot;
  ink(g, 'Validation Loss', l, 147, 40, a, 'left');
  ink(g, 'Loss at equal FLOPs', 1442, 147, 37, a * until(b, 'target'));
  ink(g, 'FLOPs at equal loss', 1442, 147, 37, on(b, 'target'));
  ratios.forEach((s, j) => swatch(g, l + 12 + 180 * j, 209, 'S = ' + s, colors[j], a));
  axes(g, l, t, r, base, a);
  for (const v of [1.4, 1.5, 1.6, 1.7]) tickY(g, l, lossY(v), v.toFixed(1), a);
  tickX(g, logX(20), base, '10²⁰', a);
  tickX(g, logX(21), base, '10²¹', a);
  ink(g, 'Training FLOPs  ·  log scale', (l + r) / 2, 752, 27, a);
  for (let j = 0; j < 4; j++) {
    const extent = ease(draw * 1.18 - j * .06);
    const left = Math.max(0, (measuredLogC(limits[j][0][0]) - 19.96) / 1.17);
    const right = Math.min(1, (measuredLogC(limits[j][1][0]) - 19.96) / 1.17);
    stroke(g, u => kimiCurve(j, u), colors[j], 3.7, a, Math.min(extent, right), left);
    const points: Point[] = sweeps[j].map(([x,y]) => [logX(measuredLogC(x)), lossY(measuredLoss(y))]);
    const observe = on(b, 'slice') * until(b, 'compare', 31);
    g.path(points, colors[j], 1.7, observe, true);
    for (const [x,y] of points) point(g, x, y, colors[j], observe, 4.6);
  }
  const slice = mix(.56, .83, through(b, 'slice', 'previous'));
  const fixed = on(b, 'slice') * until(b, 'compare');
  const sx = kimiCurve(0, slice)[0];
  g.line([sx, t + 15, sx, base - 8], P.white, 1.8, fixed, false, true, true);
  colors.forEach((c, j) => point(g, ...kimiCurve(j, slice), c, fixed * draw, 6));
  const target = on(b, 'loss');
  g.line([l + 3, lossY(1.5), r, lossY(1.5)], P.white, 1.8, target, false, true, true);
  for (let j = 0; j < 4; j++) {
    const xx = logX(log48 + Math.log10(costs[j]));
    point(g, xx, lossY(1.5), colors[j], target);
  }
  const ratio = mix(mix(costs[0], costs[1], on(b, 'gain16')), costs[2], on(b, 'gain32'));
  const referenceX = logX(log48), selectedX = logX(log48 + Math.log10(ratio));
  g.path([[referenceX, lossY(1.5) + 12], [referenceX, base - 22],
    [selectedX, base - 22], [selectedX, lossY(1.5) + 12]], P.gold, 1.8, on(b, 'gain8'), true, true);
  const origin = 633, rightL = 1142, rightR = 1727;
  axes(g, rightL, 202, rightR, origin, a);
  // Read the four intersections of the vertical compute slice first; the
  // horizontal loss slice will replace these ordinates with compute ratios.
  const crossSection = on(b, 'fixed') * until(b, 'target');
  for (let j = 0; j < 4; j++) {
    const y = kimiCurve(j, slice)[1];
    const x = 1228 + 131 * j;
    g.line([x, origin, x, y], colors[j], 2.6, crossSection * draw, false, true);
    point(g, x, y, colors[j], crossSection * draw, 7);
    ink(g, String(ratios[j]), x, origin + 40, 26, crossSection);
  }
  tickY(g, rightL, origin, '1×', on(b, 'target'));
  ink(g, 'C(S) / C(48)', 1438, 735, 29, on(b, 'target'));
  const gains = ['gain8', 'gain16', 'gain32'];
  gains.forEach((cue, j) => {
    const x = 1258 + 180 * j, p = on(b, cue, 28);
    const h = (costs[j] - 1) * 442;
    if (p > 0) g.data([x - 44, origin - h * p, 88, h * p], P.gold, .88 * p);
    ink(g, costs[j].toFixed(2) + '×', x, origin - h * p - 36, 32, p);
    ink(g, 'vs ' + ratios[j], x, origin + 43, 27, p);
  });
  inscriptions(g, b, [
    ['higher', '等算力高稀疏降损 · Higher Sparsity, Lower Loss'],
    ['gain32', '1.5 损失等损算力红利 · 1.69× / 1.39× / 1.15×', 'right'],
    ['quantify', '边际收益递减显形 · Diminishing Returns Visible', 'right'],
  ]);
}
