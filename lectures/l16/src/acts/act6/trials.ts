import {Clock, Stage, P, curve, label, mix, node, on, span, type XY} from './ink';

// The brief specifies the direction of these series, but gives no ordinate
// samples. Both Kimi plots therefore use qualitative axes.
function chartFrame(g: Stage, bottom: number, rightAxis = false) {
  const left = 366, right = 1325, top = 308;
  for (let i = 0; i < 4; i++) {
    const y = mix(top + 9, bottom, i / 3);
    g.line([left, y, right, y], P.axis, 1.25, .55, false, true, true);
  }
  g.line([left, bottom, left, top - 10], P.gloss, 2, 1, true, true);
  g.line([left, bottom, right + 9, bottom], P.gloss, 2, 1, true, true);
  if (rightAxis) g.line([right, bottom, right, top - 10], P.cyan, 2, .75, true);
}

export function boundedLength(g: Stage, b: Clock) {
  const early = span(b, 'track', 'grpo'), late = span(b, 'accuracy', 'flattens');
  const end = .12 + .37 * early + .51 * late;
  const acc = (u: number): XY => [366 + 959 * u, 582 - 237 * u - 10 * Math.sin(7 * u)];
  const len = (u: number): XY => [366 + 959 * u, 573 - 131 * (1 - Math.exp(-6 * u)) + 5 * Math.sin(9 * u)];
  label(g, 'OMNI-MATH-500', 250, 151, 39, P.white, 1, 'formula', 'left');
  label(g, 'Kimi Fig. 5   /   较小内部模型   /   趋势示意', 1660, 165, 22, P.gloss, 1, 'source', 'right');
  g.glass([232, 224, 1456, 458], P.blue);
  label(g, '准确率', 367, 266, 23, P.green);
  label(g, '平均输出长度', 1325, 266, 23, P.cyan);
  chartFrame(g, 607, true);
  const band = on(b, 'lengthFlat', 84);
  g.glass([900, 426, 425, 35], P.cyan, band * .73);
  curve(g, len, P.cyan, end);
  curve(g, acc, P.green, end);
  node(g, ...acc(end), P.green);
  node(g, ...len(end), P.cyan);
  label(g, '精度续升', 1478, 337, 29, P.green);
  label(g, 'Accuracy Still Climbs', 1478, 375, 20, P.green);
  label(g, '受控长度', 1478, 446, 29, P.cyan);
  label(g, 'Bounded Token Growth', 1478, 484, 20, P.cyan);
  label(g, '训练迭代', 842, 646, 23, P.gloss);
  label(g, '真实变强 · Sharper Reasoning', 960, 762, 34, P.green, on(b, 'sharper'));
}

export function expertIteration(g: Stage, b: Clock) {
  const rest = .10 + .90 * span(b, 'imitation', 'correct');
  const rl = .08 + .92 * span(b, 'ablation', 'accuracy');
  const end = on(b, 'ablation'), neg = on(b, 'negative');
  const plot = (u: number, upper: boolean): XY => [
    366 + u * 959, (upper ? 496 : 522) - (upper ? 180 : 122) * (1 - Math.exp(-2.5 * u)) - 12 * u,
  ];
  label(g, '相同采样量下的准确率', 244, 144, 34, P.white, 1, 'anchor', 'left');
  label(g, 'Kimi Fig. 10   /   大规模受控消融   /   趋势示意', 1667, 157, 21, P.gloss, 1, 'source', 'right');
  g.glass([230, 208, 1460, 414], P.blue);
  label(g, '准确率', 365, 260, 24, P.gloss);
  chartFrame(g, 550);
  curve(g, u => plot(u, false), P.cyan, rest);
  node(g, ...plot(rest, false), P.cyan);
  curve(g, u => plot(u, true), P.gold, rl, end);
  node(g, ...plot(rl, true), P.gold, end);
  label(g, 'Kimi RL', 1478, 322, 28, P.gold, end);
  label(g, 'ReST', 1478, 401, 28, P.cyan);
  label(g, '采样量', 840, 584, 23, P.gloss);
  label(g, '样本效率 · RL Beats ReST', 976, 256, 23, P.gold, on(b, 'outperform'));
  for (const [x, title, color] of [
    [230, '专家迭代 · ReST Expert Iteration', P.cyan],
    [982, '负向驱动 · Negative RL Updates', P.gold],
  ] as const) {
    const isRL = x === 982;
    g.glass([x, 661, 708, 122], color);
    label(g, title, x + 24, 697, 22, color, 1, 'anchor', 'left');
    label(g, '正确轨迹', x + 105, 746, 22);
    g.line([x + 205, 763, x + 205, 726], P.green, 3, isRL ? end : 1, true);
    if (isRL) {
      label(g, '错误轨迹', x + 427, 746, 22, P.white, neg);
      g.line([x + 531, 728, x + 531, 764], P.coral, 3, neg, true);
    }
  }
}
