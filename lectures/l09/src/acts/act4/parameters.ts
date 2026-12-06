import {
  P, anchor, axes, between, bracket, credit, ease, label, mix, on, ring, sample,
  series, until, xTick, yTick, type Clock, type Point, type Stage
} from './graphics';
import { depthRuns, embeddingOnly } from './measurements';

// The ordinate is literally shared by both paper panels, the black-board
// replot and the point carried into the next shot.
const yLoss = (v: number) => 610 - 340 * Math.log(v / 2) / Math.log(7 / 2);
const xBody = (logN: number) => mix(263, 1682, (logN - 2.6) / 6.9);
const leftPaper = (n: number) => mix(290, 866, (n - 5.23) / 4.16);
const rightPaper = (n: number) => mix(1043, 1659, (n - 2.6) / 6.9);
const specimen = depthRuns[3].runs[2];
const measured: Point = [xBody(specimen.body), yLoss(specimen.loss)];

export function embeddings(g: Stage, b: Clock) {
  const enter = on(b, 'open', 28), unfold = on(b, 'total', 60), paper = enter * (1 - unfold);
  const paperInk = enter * ease((.32 - unfold) / .28), blackInk = ease((unfold - .83) / .17);
  const expand = ease((unfold - .34) / .66);
  const change = .32 * between(b, 'exclude', 'same') + .52 * between(b, 'same', 'clean') + .16 * between(b, 'clean', 'power');
  g.paper([198, 149, 1524, 599], paper);
  for (const [i, name] of ['Total Parameters', 'Non-Embedding Parameters'].entries()) {
    const left = i ? 1021 : 269, right = i ? 1678 : 882;
    axes(g, { left, top: 256, right, bottom: 619 }, paperInk, P.bg);
    label(g, name, left, 201, 31, paperInk, 'left', P.bg);
    for (const y of [2, 3, 5, 7]) yTick(g, left, yLoss(y), String(y), paperInk, P.bg);
    const tx = i ? rightPaper : leftPaper, ticks = i ? [3, 5, 7, 9] : [6, 7, 8, 9];
    ticks.forEach(n => xTick(g, tx(n), 619, (['10³', '10⁴', '10⁵', '10⁶', '10⁷', '10⁸', '10⁹'])[n - 3], paperInk, P.bg));
  }
  label(g, 'Test Loss', 272, 702, 24, paperInk, 'left', P.bg);
  label(g, 'Kaplan et al., 2020', 1683, 704, 20, paperInk, 'right', P.bg, 'source');
  label(g, 'Layers', 475, 702, 23, paperInk, 'left', P.bg);
  for (const [i, r] of [{ layers: '0', ink: P.bg }, ...depthRuns].entries()) {
    const x = 600 + i * 107;
    g.line([x, 702, x + 22, 702], r.ink, 3, paperInk);
    label(g, r.layers, x + 47, 702, 22, paperInk, 'left', P.bg);
  }
  for (const [j, r] of depthRuns.entries()) {
    const right = r.runs.map((m): Point => [rightPaper(m.body), yLoss(m.loss)]);
    series(g, right, r.ink, paperInk, 1, 4.8, 2.3);
    const moving = r.runs.map((m): Point => [
      mix(leftPaper(m.total), xBody(mix(m.total, m.body, change)), expand), yLoss(m.loss),
    ]);
    // The deeper stacks collapse; retain the real one-layer exception.
    series(g, moving, r.ink, enter * (j === 0 ? 1 - .79 * change : 1), 1, 5.2 + unfold, 2.6);
  }
  // Zero body parameters cannot be plotted on log N_body. Withdraw the zero
  // layer observations before measuring the non-embedding abscissa.
  const zero: Point[] = embeddingOnly.map(([n, l]) => [mix(leftPaper(n), xBody(n), expand), yLoss(l)]);
  series(g, zero, P.bg, paperInk, 1, 4.8, 2.4);
  series(g, zero, P.lightCyan, blackInk * until(b, 'exclude'), 1, 5, 2.5);
  ring(g, zero[6], 10, P.bg, paperInk * on(b, 'equal') * until(b, 'kaplan'), 2.1);
  // On paper the two printed dots describe one run. Their common height
  // becomes the horizontal track for that run once the paper withdraws.
  const match = paperInk * on(b, 'depth');
  for (const xx of [leftPaper(specimen.total), rightPaper(specimen.body)])
    ring(g, [xx, measured[1]], 11, P.bg, match, 2.1);
  axes(g, { left: 238, top: 173, right: 1701, bottom: 652 }, blackInk);
  label(g, 'Test Loss', 239, 122, 35, blackInk, 'left');
  for (const y of [2, 3, 5, 7]) yTick(g, 238, yLoss(y), String(y), blackInk);
  for (const [i, n] of [3, 5, 7, 9].entries()) xTick(g, xBody(n), 652, ['10³', '10⁵', '10⁷', '10⁹'][i], blackInk);
  label(g, 'Total Params', 1698, 748, 31, blackInk * until(b, 'exclude'), 'right');
  label(g, 'Non-Embedding Params', 1698, 748, 31, on(b, 'body'), 'right');
  const pinX = xBody(mix(specimen.total, specimen.body, change)), yy = measured[1];
  const follow = on(b, 'exclude'), land = on(b, 'nothing');
  g.line([xBody(specimen.body), yy, xBody(specimen.total), yy], P.white, 1.8, follow, false, true, true);
  for (const run of [depthRuns[1].runs[3], depthRuns[2].runs[5]]) {
    const y = yLoss(run.loss);
    g.line([xBody(run.body), y, xBody(run.total), y], P.white, 1.5, on(b, 'collapse') * until(b, 'nothing'), false, true, true);
  }
  ring(g, [pinX, yy], 13, P.gold, follow, 2.6);
  sample(g, [pinX, yy], P.cyan, follow, 6.7);
  g.glass([227, 723, 1012, 74], P.gold, land);
  for (const [words, x, key] of [['Same Model', 279, 'model'], ['· Same Weights', 541, 'weights'],
  ['· Only X-Axis Moved', 865, 'moved']] as const)
    label(g, words, x, 760, 30, on(b, key), 'left');
  anchor(g, b, '含嵌入轴曲线凌乱 · Messy With Embeddings', 'kaplan', 'exclude');
  anchor(g, b, '非嵌入轴瞬间对齐 · Clean Non-Embedding', 'exclude', 'nothing');
  anchor(g, b, '模型未变唯轴平移 · Only X-Axis Moved', 'nothing', undefined, 202, 841);
  credit(g, 'Kaplan et al., 2020', blackInk);
}

const segments = [
  { x: 206, w: 605, ink: P.cyan, name: 'Non-Embedding Body', symbol: 'N_{\\text{body}}' },
  { x: 831, w: 355, ink: P.purple, name: 'Input Embedding Table', symbol: 'V \\times d' },
  { x: 1206, w: 505, ink: P.gold, name: 'Output Unembedding Projection', symbol: 'd \\times V' },
];
export function ledger(g: Stage, b: Clock) {
  const a = on(b, 'open'), body = on(b, 'predict'), remind = on(b, 'keep'), output = on(b, 'output');
  const [x, y] = measured;
  ring(g, measured, 13, P.gold, 1, 2.6);
  sample(g, measured, P.cyan, 1, 6.7);
  const locus = depthRuns[3].runs.map((m): Point => [xBody(m.body), yLoss(m.loss)]);
  const trace = between(b, 'straight', 'orders');
  // A small neighbourhood of the *same* run grows at its fixed height.
  const prior = locus[1], after = locus[3], visible = 1 - on(b, 'choose', 38);
  g.path([[mix(x, prior[0], trace), mix(y, prior[1], trace)], measured,
  [mix(x, after[0], trace), mix(y, after[1], trace)]], P.cyan, 3.5, visible, true);
  bracket(g, 206, 1711, 153, 16, P.gold, a);
  label(g, 'Parameter count', 207, 106, 30, a, 'left');
  for (const [i, s] of segments.entries()) {
    const active = [a, a, output][i];
    // These are operation shapes. A vocabulary table can be tied across input
    // and output, so this diagram does not add two tied matrices as storage.
    g.glass([s.x, 202, s.w, 137], s.ink, a);
    label(g, s.name, s.x + s.w / 2, 238, 29, active);
    g.tex(s.symbol, s.x + 38, 297, 27, 'formula', {color: P.white, a: active, align: 'left'});
    // In the input vocabulary table a token gathers one row. The output
    // projection produces a logit for every vocabulary column.
    const x0 = s.x + s.w - 166;
    const view = i === 0 ? body : i === 1 ? remind : output;
    for (let row = 0; row < 4; row++)for (let col = 0; col < 6; col++) {
      const selected = i === 0 ? col % 3 !== 2 : i === 1 ? row === 1 : row === 2;
      const light = selected ? 1 : mix(.60, .18, view);
      g.data([x0 + 23 * col, 273 + 12 * row, 18, 9], s.ink, .87 * a * light);
    }
    if (i === 2) for (let k = 0; k < 6; k++)g.line([x0 + 23 * k, 326, x0 + 23 * k + 17, 326], P.gold, 2.6, output);
    if (i === 0) {
      const length = on(b, 'count');
      bracket(g, s.x, s.x + s.w * length, 365, -14, P.cyan, length);
    }
  }
  const highlight = on(b, 'projection');
  const outputCost = between(b, 'return', 'compute');
  g.rect([1198, 194, 521, 153], P.gold, 2.2 + 2 * between(b, 'projection', 'matter') +
    2 * Math.sin(Math.PI * outputCost), highlight, true);
  label(g, 'Act 7 · Output compute', 1710, 396, 29, on(b, 'matter'), 'right');
  const guides = on(b, 'engineered');
  // The datum stays registered while the resource selector and optimizer
  // acquire separate controls below it.
  const target = between(b, 'axis', 'resource');
  g.path([[x, y + 18], [x, 498], [mix(x, 545, target), 498], [mix(x, 545, target), 524]], P.cyan, 2.2, on(b, 'axis'), true);
  const devices = [
    { x: 206, w: 703, ink: P.cyan, word: 'Choose the Right Resource Axis', cue: 'choose' },
    { x: 967, w: 744, ink: P.purple, word: 'Tune Hyperparameters Cleanly', cue: 'tune' },
  ];
  for (const [i, s] of devices.entries()) {
    const yes = on(b, s.cue);
    g.glass([s.x, 546, s.w, 181], s.ink, a);
    label(g, s.word, s.x + 34, 591, 32, yes, 'left');
    const origin = s.x + 43, end = s.x + s.w - 44, rail = 671;
    g.line([origin, rail, end, rail], P.white, 1.8, a);
    if (i === 0) {
      const pts = [.09, .30, .54, .72, .92], bodySites = [.06, .20, .42, .65, .87];
      for (const [j, start] of pts.entries()) {
        const xx = mix(origin, end, mix(start, bodySites[j], target));
        g.line([xx, rail - 12, xx, rail + 12], P.cyan, 3, a);
      }
      ring(g, [mix(origin, end, mix(.54, .42, target)), rail], 17, P.gold, yes);
    } else {
      const tune = between(b, 'tune', 'broken');
      for (let j = 0; j < 7; j++) {
        const xx = mix(origin, end, j / 6); g.line([xx, rail - 7, xx, rail + 7], P.white, 1.6, a);
      }
      const xx = mix(origin + 58, end - 124, tune);
      g.data([xx - 8, rail - 20, 16, 40], P.purple, .88 * guides);
      label(g, 'η', s.x + s.w - 65, 594, 29, a);
      const u = between(b, 'hyper', 'laws'), bottom = rail - 10;
      const curve: Point[] = Array.from({ length: 33 }, (_, k) => {
        const q = k / 32;
        return [mix(origin, end, q), bottom - 27 * (q - .68) ** 2 / .68 ** 2];
      });
      g.path(curve, P.purple, 2.5, a, true);
      const site = mix(.15, .68, u);
      ring(g, [mix(origin, end, site), bottom - 27 * (site - .68) ** 2 / .68 ** 2], 7, P.gold, yes);
    }
  }
  anchor(g, b, '可预测性源于设计 · Engineered Predictability', 'predict', 'keep');
  anchor(g, b, '参数三段账本拆分 · Body + Emb + Output', 'keep', 'output');
  anchor(g, b, '输出层埋下算力伏笔 · Output Layer Foreshadow', 'output', undefined);
}
