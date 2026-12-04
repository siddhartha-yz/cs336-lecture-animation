import {
  P, anchor, axes, between, caliper, credit, ease, label, mix, on, ordinate, port,
  ring, sample, series, swatch, until, xTick, yTick, type Clock, type Point, type Stage
} from './graphics';
import { adam, glu, performer, recurrentRuns, sgd, softmax, switchRuns, t5 } from './measurements';

const plot = { left: 263, top: 211, right: 1229, bottom: 692 };
const { left, right, bottom } = plot;
const computeX = (logN: number) => mix(284, 1201, (logN - 4.65) / 4.62);
const testY = (loss: number) => mix(662, 241, Math.log(loss / 2.22) / Math.log(5.45 / 2.22));
const recurrent = recurrentRuns.map(r => r.xy.map(([n, l]): Point => [computeX(n), testY(l)]));

export function matched(g: Stage, b: Clock) {
  const a = on(b, 'open', 26), budget = on(b, 'matched'), read = on(b, 'vertical');
  axes(g, plot, a);
  label(g, 'Test Loss', left, 144, 37, a, 'left');
  label(g, 'C ≈ 6ND  ·  fixed D', right, 775, 31, a, 'right');
  label(g, 'Relative compute · N₀ = 10⁵', left, 776, 25, budget, 'left');
  for (const n of [5, 6, 7, 8, 9]) xTick(g, computeX(n), bottom, ['1×', '10×', '100×', '1000×', '10⁴×'][n - 5], budget);
  for (const v of [2.4, 3.0, 3.6, 4.2, 4.8]) yTick(g, left, testY(v), v.toFixed(1), a);
  const tr = .34 * between(b, 'open', 'sweep') + .66 * between(b, 'sweep', 'matched'), family = between(b, 'lstm', 'matched');
  const focus = on(b, 'winner');
  recurrent.forEach((points, i) => {
    const grow = i === 0 ? tr : ease(2.0 * family - .35 * (i - 1));
    series(g, points, recurrentRuns[i].ink, (i === 0 || i === 2 ? 1 : mix(1, .34, focus)) * grow, grow, 5.7, i === 0 ? 4.3 : 3.1);
    swatch(g, 1320, 217 + 61 * i, recurrentRuns[i].name, recurrentRuns[i].ink, i === 0 ? a : grow, 27);
  });
  const ins = { left: 1320, top: 487, right: 1714, bottom: 692 };
  const position = .2 * between(b, 'gap', 'widens') + .8 * between(b, 'widens', 'right');
  const x = computeX(mix(5.15, 8.08, position));
  const yT = ordinate(recurrent[0], x), yL = ordinate(recurrent[2], x);
  g.line([x, plot.top + 9, x, bottom - 1], P.gold, 1.7, read, false, false, true);
  caliper(g, x, yL, yT, read);
  for (const y of [yT, yL]) ring(g, [x, y], 10, P.gold, read, 2.1);
  // The tangent ruler compares local log slopes without synthesising runs.
  for (const j of [0, 2]) {
    const r = recurrent[j], spot = computeX(7.15), w = 48;
    g.line([spot - w, ordinate(r, spot - w), spot + w, ordinate(r, spot + w)], P.gold, 4.3,
      on(b, 'slope') * until(b, 'since'), false, true);
  }
  const gauge = a * until(b, 'since');
  g.line([1320, 677, 1714, 677], P.axis, 1.8, gauge, false, true);
  const lossT = 2.22 * (5.45 / 2.22) ** ((662 - yT) / 421);
  const lossL = 2.22 * (5.45 / 2.22) ** ((662 - yL) / 421);
  const val = (v: number) => 650 - 123 * (v - 2.22) / 3.23;
  for (const [v, ink] of [[lossT, P.cyan], [lossL, P.orange]] as const)
    g.line([1334, val(v), 1687, val(v)], ink, 3.4, read * gauge, false, true);
  caliper(g, 1535, val(lossT), val(lossL), read * gauge);
  label(g, 'ΔLoss (Intercept)', 1321, 445, 27, on(b, 'gap') * gauge, 'left');
  label(g, '≈ ' + (lossL - lossT).toFixed(2) + ' nats', 1699, 718, 25, read * gauge, 'right');
  // An analytic counterfactual, entirely separate from the measured curves.
  // The shallower orange slope initially leads, then crosses the steep cyan one.
  const crossing = between(b, 'since', 'lead'), cap = on(b, 'since');
  axes(g, ins, cap);
  label(g, 'Early lead', 1320, 444, 27, cap, 'left');
  for (const [i, ink] of [P.cyan, P.orange].entries()) {
    const x1 = 1345, x2 = 1687, y1 = i ? 571 : 495, y2 = i ? 618 : 658;
    g.line([x1, y1, mix(x1, x2, crossing), mix(y1, y2, crossing)], ink, 3.3, cap, false, true, true);
  }
  const z = (571 - 495) / ((658 - 495) - (618 - 571));
  ring(g, [mix(1345, 1687, z), mix(495, 658, z)], 13, P.gold, on(b, 'erases'), 2.3);
  // In this rectangle the two tiny lines are benchmarks, not a contemporary ranking.
  port(g, [1301, 722, 413, 62], 'Mamba · Gated DeltaNet vs Transformer', P.purple, 20, on(b, 'mamba'));
  const exam = between(b, 'benchmark', 'vanilla');
  g.line([1301, 798, mix(1301, 1714, exam), 798], P.purple, 2.7, exam, false, true);
  anchor(g, b, '等算力损失落差 · Matched-Compute Gap', 'matched', 'intercept');
  anchor(g, b, '截距与斜率双判据 · Intercept & Slope', 'intercept', 'modern');
  anchor(g, b, '现代架构标准考卷 · Mamba / DeltaNet Test', 'modern', undefined);
  credit(g, 'Kaplan et al., 2020', a);
}

const flopsX = (t: number) => mix(287, 1206, Math.log2(t / .91) / 6.36);
const perplexityY = (v: number) => mix(668, 231, (v + 3) / 1.65);
const tayCoords = (points: Point[]) => points.map(([x, y]): Point => [flopsX(x), perplexityY(y)]);
const baseline = tayCoords(t5), efficient = tayCoords(performer);
const variants = [tayCoords(glu), tayCoords(switchRuns), tayCoords(softmax)];
function tayAxes(g: Stage, axesA: number, ink: number) {
  axes(g, plot, axesA);
  label(g, 'Negative Log Perplexity', left, 144, 36, ink, 'left');
  g.line([714, 167, 714, 119], P.green, 4.1, ink, true);
  label(g, 'Training FLOPs', right, 771, 30, ink, 'right');
  for (const x of [1.1, 4.4, 17.6, 70.4]) xTick(g, flopsX(x), bottom, x + 'T', ink);
  for (const v of [-2.8, -2.4, -2, -1.6]) yTick(g, left, perplexityY(v), '−' + (-v).toFixed(1), ink);
}
function t5Key(g: Stage, a: number) {
  swatch(g, 1302, 174, 'T5 Transformer', P.green, a, 30);
  label(g, 'Baseline', 1368, 221, 25, a, 'left');
  // The skip path and the two sublayers identify the baseline at both cuts.
  g.path([[1504, 241], [1504, 209], [1703, 209], [1703, 241], [1678, 241]], P.green, 2.1, a, true);
  g.data([1520, 230, 54, 20], P.green, .87 * a);
  g.data([1600, 230, 61, 20], P.green, .87 * a);
  g.line([1575, 240, 1597, 240], P.white, 1.6, a, true);
}

export function taySweep(g: Stage, b: Clock) {
  const a = on(b, 'open'), ink = on(b, 'open', 24), base = .30 * between(b, 'cross', 'paper') + .70 * between(b, 'swept', 'scales');
  tayAxes(g, a, ink);
  t5Key(g, a);
  const frame = on(b, 'open');
  // The residual block is a physical legend for the family. The attention
  // submatrix yields its place to Performer's two narrow feature matrices.
  const ux = 1324, uy = 345, fast = on(b, 'performer', 46);
  g.path([[ux, uy - 42], [ux, uy - 77], [1685, uy - 77], [1685, uy + 156], [1659, uy + 156]], P.green, 2.3, frame, true);
  for (let i = 0; i < 4; i++)for (let j = 0; j < 5; j++)
    g.data([ux + j * 41, uy + i * 31, 32, 21], P.green, .88 * frame * (1 - fast));
  for (let k = 0; k < 2; k++)for (let i = 0; i < 4; i++)for (let j = 0; j < 2; j++)
    g.data([ux + k * 124 + j * 34, uy + i * 31, 27, 21], P.coral, .88 * fast);
  label(g, 'T5 block', ux, 534, 27, frame * until(b, 'performer'), 'left');
  label(g, 'Efficient Attention', ux, 534, 27, fast, 'left');
  series(g, baseline, P.green, mix(.55, 1, on(b, 't5x')) * ink, base, 7.3, 4.3);
  const inspect = between(b, 'full', 'accuracy'), readX = mix(baseline[0][0], baseline.at(-1)![0], inspect);
  ring(g, [readX, ordinate(baseline, readX)], 13, P.gold, on(b, 'full') * until(b, 'performer'), 2.4);
  const sweep = between(b, 'performer', 'baseline');
  series(g, efficient, P.coral, on(b, 'performer'), sweep, 8, 4.1);
  const compare = on(b, 'poorly'), xx = efficient[3][0];
  caliper(g, xx + 18, ordinate(baseline, xx), efficient[3][1], compare);
  const step = on(b, 'step'), brief = between(b, 'cheap', 'accuracy');
  label(g, 'One attention step', 1304, 608, 26, step, 'left');
  g.line([1304, 678, 1712, 678], P.axis, 1.7, a, false, true);
  // This is a single operation, with no throughput ratio asserted.
  g.data([1304, 646, 88 * brief, 23], P.coral, .88 * step);
  swatch(g, 1302, 749, 'Performer', P.coral, on(b, 'performer'), 28);
  anchor(g, b, '负对数困惑度向上 · Neg Log Perplexity ↑', 'negative', 'performer');
  anchor(g, b, 'Performer 缩放掉队 · Performer Scales Poorly', 'performer', 'frontier');
  anchor(g, b, '单步便宜非真高效 · Fast Step ≠ Good FLOPs', 'frontier', undefined);
  credit(g, 'Yi Tay et al., 2022', on(b, 'tay'));
}

export function modifications(g: Stage, b: Clock) {
  tayAxes(g, 1, 1);
  t5Key(g, 1);
  series(g, baseline, P.green, 1, 1, 7.3, 4.3);
  const gated = on(b, 'gated'), sw = on(b, 'switch'), mos = on(b, 'mixture');
  const recap = between(b, 'sweep', 'modern'), x = mix(baseline[0][0], baseline.at(-1)![0], recap);
  ring(g, [x, ordinate(baseline, x)], 12, P.green, on(b, 'sweep') * until(b, 'gated'), 2.1);
  const bypass = between(b, 'modern', 'gated');
  g.path([[1546, 251], [1546, 269], [mix(1546, 1631, bypass), 269], [mix(1546, 1631, bypass), 251]],
    P.gold, 2.2, Math.sin(Math.PI * bypass), true);
  const drawGate = between(b, 'gated', 'baseline'), outlier = between(b, 'dip', 'largest');
  // The drop is the measured last segment. Only reveal it when "dip" is spoken.
  series(g, variants[0], P.gold, gated, drawGate, 7.3);
  const inspect = between(b, 'beats', 'range'), gate = variants[0], gx = mix(gate[0][0], gate.at(-1)![0], inspect);
  ring(g, [gx, ordinate(gate, gx)], 12, P.gold, on(b, 'beats') * until(b, 'adopted'), 2.2);
  const beforeDip = (variants[1][3][0] - variants[1][0][0]) / (variants[1][4][0] - variants[1][0][0]);
  const reach = beforeDip * between(b, 'switch', 'strong') + (1 - beforeDip) * outlier;
  series(g, variants[1], P.cyan, sw, reach, 7.8);
  ring(g, variants[1][4], 16, P.white, on(b, 'largest'), 2.7, true);
  series(g, variants[2], P.purple, mos, between(b, 'mixture', 'moved'), 7);
  // Three different mechanisms: gated product, expert switch, mixed softmaxes.
  for (const [i, [ink, opacity]] of ([[P.gold, gated], [P.cyan, sw], [P.purple, mos]] as const).entries()) {
    const y = 308 + i * 171;
    swatch(g, 1302, y, ['GLU', 'Switch Transformer', 'Mixture of Softmaxes'][i], ink, opacity, 29);
    if (i === 0) {
      label(g, 'Gated Linear Unit', 1368, y + 48, 24, opacity, 'left');
      g.path([[1304, y + 94], [1317, y + 107], [1342, y + 78]], ink, 3.2, on(b, 'adopted'), true);
      label(g, 'Adopted Everywhere', 1368, y + 93, 24, on(b, 'adopted'), 'left');
    } else if (i === 1) {
      label(g, 'Largest-Run Dip', 1368, y + 48, 26, on(b, 'dip'), 'left');
      label(g, 'Unexplained', 1368, y + 92, 24, on(b, 'largest'), 'left');
    } else {
      label(g, 'Promising', 1368, y + 48, 26, on(b, 'promise'), 'left');
      label(g, 'Rarely Adopted', 1368, y + 92, 24, on(b, 'moved'), 'left');
      const decision = between(b, 'engineering', 'adoption');
      g.line([1302, y + 92, mix(1302, 1342, decision), y + 92], P.purple, 2.8, decision, false, true);
    }
  }
  anchor(g, b, '门控单元全程领跑 · GLU Beats Baseline', 'gated', 'switch');
  anchor(g, b, 'Switch 保留异常点 · Switch Largest-Run Dip', 'switch', 'mixture');
  anchor(g, b, '潜力与普及分开看 · Merit vs Adoption', 'mixture', undefined);
  credit(g, 'Yi Tay et al., 2022');
}

const rhnX = (d: number) => mix(285, 1196, (d - 18.4) / 8.7);
const rhnY = (v: number) => mix(665, 239, Math.log(v / .86) / Math.log(1.65 / .86));
const rhnData = [sgd, adam].map(arr => arr.map(([d, v]): Point => [rhnX(d), rhnY(v)]));

export function optimizers(g: Stage, b: Clock) {
  const start = on(b, 'open'), ink = on(b, 'open', 24);
  axes(g, plot, start);
  label(g, 'Error Rate', left, 142, 36, ink, 'left');
  label(g, 'Character validation loss', left + 217, 143, 24, on(b, 'chars'), 'left');
  label(g, 'Dataset Size (characters)', right, 772, 30, ink, 'right');
  for (const [i, v] of [19, 21, 23, 25, 27].entries())
    xTick(g, rhnX(v), bottom, ['2¹⁹', '2²¹', '2²³', '2²⁵', '2²⁷'][i], ink);
  for (const v of [.9, 1.1, 1.3, 1.6]) yTick(g, left, rhnY(v), v.toFixed(1), ink);
  const lines = .36 * between(b, 'lens', 'sgd') + .64 * between(b, 'tested', 'below');
  series(g, rhnData[0], P.orange, ink, lines, 0, 4.5);
  series(g, rhnData[1], P.cyan, on(b, 'adam'), lines, 0, 4.5);
  g.glass([1272, 166, 438, 112], P.blue, start);
  label(g, 'Character-level RHN', 1491, 200, 27, on(b, 'chars') * until(b, 'ten'));
  label(g, '10-Layer Character RHN', 1491, 200, 29, on(b, 'ten'));
  for (let i = 0; i < 10; i++) {
    const x = 1297 + 39 * i, live = between(b, 'hestness', 'rhn');
    g.data([x, 240, 27, 19], P.blue, .88 * start);
    g.line([x + 4, 236, x + 23, 236], P.gold, 2, start * ease(10 * live - i));
  }
  const rows = [{ name: 'SGD', ink: P.orange, exponent: '−0.0936', cue: 'sgd' },
  { name: 'Adam', ink: P.cyan, exponent: '−0.0954', cue: 'adam' }];
  for (const [j, r] of rows.entries()) {
    const y = 330 + 108 * j, yes = on(b, r.cue);
    g.line([1296, y, 1352, y], r.ink, 4, yes, false, true);
    label(g, r.name, 1384, y, 30, yes, 'left');
    label(g, 'β ≈ ' + r.exponent, 1384, y + 48, 27, on(b, j ? 'five' : 'four'), 'left');
  }
  const parallel = on(b, 'slopes'), x = rhnX(mix(20, 22.7, between(b, 'below', 'parallel')));
  // Printed trends cover the domain beyond the measured Adam curve as well.
  for (const [scale, beta, ink] of [[5.37, -.0936, P.orange], [5.25, -.0954, P.cyan]] as const) {
    const end = mix(19, 27, between(b, 'slopes', 'four'));
    g.line([rhnX(19), rhnY(scale * 2 ** (19 * beta)), rhnX(end), rhnY(scale * 2 ** (end * beta))],
      ink, 1.7, parallel, false, true, true);
  }
  const s = ordinate(rhnData[0], x), ad = ordinate(rhnData[1], x);
  const u = between(b, 'parallel', 'four'), ruler = mix(s, ad, u), w = 112;
  // A rigid ruler retains the SGD direction as it is translated onto Adam.
  const dy = ordinate(rhnData[0], x + w / 2) - ordinate(rhnData[0], x - w / 2);
  g.line([x - w / 2, ruler - dy / 2, x + w / 2, ruler + dy / 2], P.gold, 4.5, parallel, false, true);
  caliper(g, x + 8, s, ad, on(b, 'error') * (1 - .7 * parallel) + .7 * parallel * on(b, 'intercept'));
  // Enlarged jaws, with the same measured loss difference as the main plot.
  const zoom = on(b, 'intercept'), mid = 596;
  for (const [i, ink] of [P.orange, P.cyan].entries()) {
    const h = mid + (i ? 1 : -1) * (ad - s);
    g.line([1302, h, 1682, h], ink, 3.4, zoom, false, true);
  }
  caliper(g, 1500, mid - (ad - s), mid + (ad - s), zoom);
  port(g, [1271, 717, 440, 67], 'Verify Across New Architectures', P.green, 25, on(b, 'recheck'));
  anchor(g, b, '优化器等数据对照 · Adam vs SGD (RHN)', 'adam', 'slopes');
  anchor(g, b, '斜率几乎完全平行 · −0.0954 vs −0.0936', 'slopes', 'intercept');
  anchor(g, b, '截距拉出显著优势 · Clear Intercept Gain', 'intercept', undefined);
  credit(g, 'Hestness et al., 2017', on(b, 'hestness'));
}
