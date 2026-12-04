import {Clock, Stage, P, ink, on, through, until, mix, stroke, point, axes, tickX, tickY,
  inscriptions, credit, type Ink, type Point} from './ink';

// MiniMax-01, Table 2. C is in PFLOP/s-days. Both panels and the following
// shot use the same three fits, including their distinct slopes and intercepts.
const architectures = [
  {name: 'Full Softmax', short: 'Softmax', color: P.cyan, lossA: 3.7087, lossExp: -.0798, nA: 1.82e8, nExp: .7118},
  {name: 'Lightning', short: 'Lightning', color: P.green, lossA: 3.5391, lossExp: -.0768, nA: 2.74e8, nExp: .6470},
  {name: 'Hybrid Lightning', short: 'Hybrid', color: P.gold, lossA: 3.4797, lossExp: -.0763, nA: 2.57e8, nExp: .6670},
];
type Architecture = typeof architectures[number];
const loss = (m: Architecture, c: number) => m.lossA * c ** m.lossExp;
const parameters = (m: Architecture, c: number) => m.nA * c ** m.nExp;

// Full causal attention retains a whole triangle; the recurrent path has a
// fixed-size state. The hybrid thumbnail shows the two operations in series.
function triangle(g: Stage, x: number, y: number, unit: number, color: Ink, a: number) {
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j <= i; j++)
      g.data([x + j * unit, y + i * unit, unit - 3, unit - 3], color, .87 * a);
  }
}
function recurrent(g: Stage, x: number, y: number, step: number, a: number) {
  g.line([x, y, x + 3 * step, y], P.green, 2.4, a, true, true);
  for (let i = 0; i < 4; i++) {
    g.line([x + i * step, y - 23, x + i * step, y - 7], P.green, 2, a, false, true);
    point(g, x + i * step, y, P.green, a, 5);
  }
}

export function attentionSweep(g: Stage, b: Clock) {
  const a = on(b, 'opening'), sweeping = through(b, 'sweep', 'flops');
  const names = ['quadratic', 'linear', 'hybrid'];
  const specs = ['O(S²)', 'Linear state', 'Linear + softmax'];
  ink(g, 'MiniMax-01', 195, 121, 41, a, 'left');
  ink(g, '70M', 560, 124, 34, on(b, 'seventy'), 'right');
  ink(g, '→ 7B', 706, 124, 34, on(b, 'seven'), 'right');
  for (const [i, m] of architectures.entries()) {
    const y = 187 + 190 * i, reveal = on(b, names[i]);
    g.glass([190, y, 519, 145], m.color, a);
    const sketch = a * mix(.64, 1, reveal);
    if (i === 0) triangle(g, 228, y + 37, 17, m.color, sketch);
    if (i === 1) recurrent(g, 236, y + 85, 28, sketch);
    if (i === 2) {
      recurrent(g, 224, y + 84, 17, sketch);
      g.line([281, y + 84, 306, y + 84], P.gold, 2, sketch, true);
      triangle(g, 319, y + 59, 11, P.gold, sketch);
    }
    ink(g, m.name, 401, y + 51, 32, a, 'left');
    ink(g, specs[i], 401, y + 104, 26, reveal, 'left');
  }

  const lefts = [803, 1311], ends = [1178, 1695], top = 260, base = 650;
  ink(g, 'Validation Loss', 989, 191, 32, a);
  ink(g, 'Optimal Model Size', 1505, 191, 32, a);
  const domain = (u: number) => 10 ** mix(-.60, 2.04, u);
  const yLoss = (v: number) => mix(base - 14, top + 16, (v - 2.25) / 1.98);
  const yN = (v: number) => mix(base - 14, top + 16, (Math.log10(v) - 7.74) / 2.13);
  const x = (panel: number, u: number) => mix(lefts[panel] + 12, ends[panel] - 9, u);
  const plot = (panel: number, m: Architecture, u: number): Point =>
    [x(panel, u), panel === 0 ? yLoss(loss(m, domain(u))) : yN(parameters(m, domain(u)))];
  lefts.forEach((l, j) => {
    axes(g, l, top, ends[j], base, a);
    [1, 10, 100].forEach(c => tickX(g, x(j, (Math.log10(c) + .60) / 2.64), base, String(c), a));
  });
  for (const v of [2.5, 3.5]) tickY(g, lefts[0], yLoss(v), v.toFixed(1), a);
  for (const [v, label] of [[1e8, '10⁸'], [1e9, '10⁹']] as const) tickY(g, lefts[1], yN(v), label, a);
  ink(g, 'Training Compute  ·  PFLOP/s-days', 1252, 746, 30, a);
  const cues = ['full', 'pure', 'blend'];
  for (const [i, m] of architectures.entries()) {
    // Before the sweep there is no forecast past the observed part of the axis.
    const initial = on(b, names[i], 62) * .27;
    const extent = mix(initial, 1, sweeping);
    for (let j = 0; j < 2; j++) {
      stroke(g, u => plot(j, m, u), m.color, 3.1, a, extent);
      const advance = through(b, 'compare', 'race');
      const u = mix(.27, .92, advance);
      point(g, ...plot(j, m, u), m.color, on(b, cues[i]) * until(b, 'optimal'), 5.8);
    }
  }
  inscriptions(g, b, [
    ['architecture', '三种注意力同台对决 · Softmax vs Lightning vs Hybrid'],
    ['risk', '检验线性注意力掉队否 · Test Linear Scaling Risk'],
    ['seven', '横跨七十 M 到七 B 扫描 · 70M–7B FLOP Sweeps', 'right'],
  ]);
  credit(g, 'MiniMax, 2025 · MiniMax-01', a);
}

export function comparable(g: Stage, b: Clock) {
  const a = on(b, 'opening'), zoom = through(b, 'inspect', 'curves');
  const l = 273, r = 1073, top = 256, base = 664;
  const logMin = mix(-.6, 1.05, zoom), logMax = 2.04;
  const domain = (u: number) => 10 ** mix(logMin, logMax, u);
  const low = mix(2.24, 2.37, zoom), high = mix(4.26, 3.13, zoom);
  const y = (v: number) => mix(base - 15, top + 15, (v - low) / (high - low));
  const plot = (m: Architecture, u: number): Point =>
    [mix(l + 12, r - 12, u), y(loss(m, domain(u)))];
  ink(g, 'Validation Loss', l, 177, 37, a, 'left');
  ink(g, 'Need Not Crush Softmax', 1723, 145, 35, on(b, 'steeper'), 'right');
  ink(g, 'Staying Comparable Is Enough!', 1723, 204, 36, on(b, 'solid'), 'right');
  axes(g, l, top, r, base, a);
  for (const v of [2.5, 3]) tickY(g, l, y(v), v.toFixed(1), a);
  for (const c of [20, 50, 100]) {
    const u = (Math.log10(c) - logMin) / (logMax - logMin);
    tickX(g, mix(l + 12, r - 12, u), base, String(c), a);
  }
  ink(g, 'PFLOP/s-days', r, 750, 28, a, 'right');
  for (const m of architectures) stroke(g, u => plot(m, u), m.color, 3.9, a);
  const atHundred = (2 - logMin) / (logMax - logMin);
  const u = mix(.30, atHundred, through(b, 'hybrid', 'scaled')), c = domain(u);
  const sliceX = plot(architectures[0], u)[0];
  g.line([sliceX, top, sliceX, base - 2], P.white, 2.2, on(b, 'solid'), false, true);
  const sample = on(b, 'three');
  ink(g, 'C = 100 PFLOP/s-days', 1706, 268, 28, on(b, 'tested'), 'right');
  for (const [j, m] of architectures.entries()) {
    point(g, ...plot(m, u), m.color, on(b, 'solid'), 6);
    const yy = 333 + 85 * j;
    g.line([1182, yy, 1234, yy], m.color, 4, a, false, true);
    ink(g, m.short, 1260, yy, 32, a, 'left');
    ink(g, loss(m, c).toFixed(2), 1703, yy, 37, sample, 'right', P.white, 'number');
  }
  // The three readouts share one C. The stamp certifies a deployment choice,
  // not a new benchmark win or an extrapolation beyond the sampled range.
  const deploy = on(b, 'deploy', 32);
  g.glass([1165, 566, 560, 169], P.gold, a);
  ink(g, 'Hybrid Lightning Attention', 1445, 602, 33, a);
  ink(g, 'Deploy', 1460, 677, 28, deploy);
  if (deploy > 0) {
    const x = 1371, y = 677;
    g.path([[x - 21, y], [x - 7, y + 13], [x + 16, y - 14]], P.green, 5, deploy, true);
    g.rect([1316 - 12 * (1 - deploy), 642, 256 + 24 * (1 - deploy), 70], P.green, 2.5, deploy, true);
  }
  inscriptions(g, b, [
    ['solid', '趋势相当即足够胜出 · Comparable Is Enough'],
    ['seeing', '放大未现掉队征兆 · No Scale Degradation'],
    ['deploy', '护航混合架构上线 · Justifies Hybrid Deployment', 'right'],
  ]);
}
