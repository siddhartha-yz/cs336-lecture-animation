import {Clock, Stage, P, clamp, curve, label, mix, node, on, span, type XY} from './ink';

export function partialTrace(g: Stage, b: Clock) {
  const travel = span(b, 'allow', 'stop'), shut = on(b, 'stop', 50);
  const ask = on(b, 'question', 70);
  label(g, '半途截停 · Mid-Thought Cutoff', 240, 146, 33, P.white, 1, 'anchor', 'left');
  g.glass([227, 222, 935, 370], P.blue);
  g.glass([1197, 222, 496, 370], P.purple);
  label(g, '极小预算 · 1K–2K Token Budget', 691, 278, 22, P.gold);
  label(g, '残链有用 · Does Partial Trace Help', 1445, 278, 22, P.purple);
  // A linear budget ruler makes 2K visibly small compared with 32K.
  const start = 297, end = 1092;
  const budgetX = (k: number) => mix(start, end, k / 32);
  const cutoff = budgetX(2), yy = 431;
  g.line([start, yy, end, yy], P.gloss, 2, .8, false, true, true);
  for (const k of [1, 2, 8, 16, 24, 32]) {
    const x = budgetX(k);
    g.line([x, yy + 7, x, yy + 20], k <= 2 ? P.gold : P.gloss, 2);
    if (k > 2) label(g, k + 'K', x, yy + 55, 23, P.gloss);
  }
  label(g, '1K', budgetX(1) - 15, yy + 57, 21, P.gold, 1, 'number', 'right');
  label(g, '2K', cutoff + 15, yy + 57, 21, P.gold, 1, 'number', 'left');
  g.data([start, yy - 10, 2 + (cutoff - start - 2) * travel, 20], P.cyan);
  node(g, mix(start + 2, cutoff, travel), yy, P.cyan);
  const gateY = mix(352, yy, shut);
  g.data([cutoff - 4, gateY - 28, 8, 56], P.gold, on(b, 'allow'));
  g.line([cutoff + 14, 368, 447, 368], P.gold, 2, shut, true);
  label(g, '立即作答', 537, 368, 25, P.gold, shut);
  label(g, '思考预算 / tokens', 701, 550, 23, P.gloss);
  g.line([1276, 516, 1276, 339], P.gloss, 2.5, 1, true);
  for (const [y, name, c] of [[362, '完整长思考', P.green], [508, '直答基线', P.gloss]] as const) {
    g.line([1263, y, 1380, y], c, 2);
    label(g, name, 1510, y, 24, c);
  }
  const probeY = mix(508, 429, ask);
  node(g, 1276, probeY, P.purple, ask);
  g.line([1292, probeY, 1380, probeY], P.purple, 2.5, ask, true);
  label(g, '?', 1452, probeY, 42, P.purple, ask, 'question');
  g.glass([227, 645, 1466, 138], P.purple, mix(.60, 1, ask));
  const sentence = on(b, 'partial', 53);
  label(g, '半路强行打断思考模型的推导进程，会让它的准确率直接摔回即时直答模式，',
    960, 690, 27, P.white, sentence, 'question');
  label(g, '还是说哪怕短短一截残缺思路也照样能带来实打实的增益呢？',
    960, 744, 27, P.white, sentence, 'question');
}

const budgets = ['1K', '2K', '4K', '8K', '16K', '32K'];
const panels = [
  {name: "AIME'24", first: .30, gain: .54, bend: 2.1},
  {name: "AIME'25", first: .25, gain: .56, bend: 1.5},
  {name: 'LiveCodeBench v5', first: .32, gain: .46, bend: 1.9},
  {name: 'GPQA Diamond', first: .29, gain: .45, bend: 2.6},
];

export function budgetCurves(g: Stage, b: Clock) {
  const draw = mix(.045, 1, span(b, 'budgets', 'performance'));
  const compare = on(b, 'smallest', 80);
  const cursor = 1 - span(b, 'shrink', 'oneK');
  g.paper([154, 100, 1612, 712]);
  label(g, '优雅缓降 · Graceful Budget Scaling', 206, 157, 31, P.bg, 1, 'anchor', 'left');
  label(g, '旗舰口径 · Qwen3-235B-A22B', 1706, 158, 22, P.bg, 1, 'anchor', 'right');
  g.line([206, 201, 1714, 201], P.axis, 1.1);
  g.line([960, 226, 960, 676], P.axis, 1, .56);
  g.line([224, 445, 1696, 445], P.axis, 1, .56);
  for (const [i, panel] of panels.entries()) {
    const x = 300 + 766 * (i % 2), y = i < 2 ? 378 : 605, w = 579;
    const base = y - 12;
    const point = (u: number): XY => [
      x + w * u,
      base - 105 * (panel.first + panel.gain * (1 - Math.exp(-panel.bend * u)) / (1 - Math.exp(-panel.bend))),
    ];
    label(g, panel.name, x, y - 142, 27, P.bg, 1, 'anchor', 'left');
    g.line([x, y - 104, x, y], P.bg, 1.5);
    g.line([x, y, x + w + 8, y], P.bg, 1.5);
    g.line([x, base, x + w, base], P.axis, 2.4, 1, false, true, true);
    curve(g, point, P.bg, draw, .94, 5.6);
    curve(g, point, P.green, draw, 1, 3.8);
    budgets.forEach((name, j) => {
      const u = j / (budgets.length - 1), xx = x + w * u;
      g.line([xx, y, xx, y + 7], P.bg, 1.3);
      label(g, name, xx, y + 29, 20, P.bg, 1, 'number');
      const alpha = clamp((draw - u) / .03 + .12);
      g.dot(...point(u), 5.3, P.bg, alpha, true);
      g.dot(...point(u), 3.7, P.green, alpha);
    });
    const focus = on(b, 'shrink');
    const [px, py] = point(cursor);
    g.line([px, py + 6, px, base], P.axis, 1.9, focus);
    g.dot(px, py, 8, P.bg, focus, true);
    g.dot(px, py, 5.6, P.green, focus);
    g.dot(x, base, 4, P.axis, compare);
  }
  g.line([206, 685, 1714, 685], P.axis, 1.1);
  label(g, '最小实测 · 1K Beats Non-Thinking', 218, 737, 22, P.bg, compare, 'anchor', 'left');
  g.line([750, 737, 798, 737], P.green, 4);
  label(g, '思考', 819, 737, 20, P.bg, 1, 'gloss', 'left');
  g.line([925, 737, 973, 737], P.axis, 2, 1, false, false, true);
  label(g, '非思考基线', 993, 737, 20, P.bg, 1, 'gloss', 'left');
  label(g, '趋势示意  /  预算单位 K tokens', 1705, 728, 20, P.axis, 1, 'gloss', 'right');
  label(g, 'Yang et al., 2025', 1705, 775, 20, P.bg, 1, 'source', 'right');
}
