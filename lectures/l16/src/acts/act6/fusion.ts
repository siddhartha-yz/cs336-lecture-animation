import {Clock, Stage, P, clamp, label, mix, node, on, span, type XY} from './ink';

const series = [
  {name: 'Arena-Hard', scores: [86.8, 89.4, 93.8], cue: 'arena', end: 'arenaEnd'},
  {name: 'CounterFactQA', scores: [50.4, 61.3, 68.1], cue: 'counter', end: 'counterEnd'},
  {name: "AIME'24", scores: [83.8, 81.9, 81.4], cue: 'aime', end: 'aimeEnd'},
  {name: 'LiveCodeBench v5', scores: [68.4, 67.2, 65.7], cue: 'code', end: 'codeEnd'},
];

export function fusionCost(g: Stage, b: Clock) {
  label(g, '融合权衡 · Hybrid Trade-Off', 228, 144, 34, P.white, 1, 'anchor', 'left');
  label(g, 'Qwen3 Table 22   /   Qwen3-32B, thinking 列', 1692, 160, 24, P.gloss, 1, 'source', 'right');
  for (let panel = 0; panel < 2; panel++) {
    const x = 225 + panel * 758, w = 711;
    const c = panel ? P.coral : P.green;
    const caption = panel ? "推理微退 · AIME'24 83.8 → 81.4" : '通用暴涨 · Arena-Hard 86.8 → 93.8';
    g.glass([x, 232, w, 465], c);
    label(g, caption, x + w / 2, 283, 22, c);
    const xs = [x + 247, x + 445, x + 635];
    // Both panels use the same linear scale, including the small reasoning dips.
    const ordinate = (score: number) => 613 - (score - 48) * 5.3;
    xs.forEach((xx, i) => {
      g.line([xx, 346, xx, 627], P.axis, 1, .62, false, true, true);
      label(g, '阶段 ' + (i + 2), xx, 658, 22, P.gloss);
    });
    const rows = series.slice(panel * 2, panel * 2 + 2);
    rows.forEach(({name, scores, cue, end}, index) => {
      const a = on(b, cue), t = span(b, cue, end);
      label(g, name, x + 25, ordinate(scores[0]), 21, P.white, 1, 'anchor', 'left');
      const pts: XY[] = scores.map((v, j) => [xs[j], ordinate(v)]);
      for (let j = 0; j < 2; j++) {
        const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], k = clamp(2 * t - j);
        g.line([x0, y0, mix(x0, x1, k), mix(y0, y1, k)], c, 3.5, a, false, true, index === 1);
      }
      pts.forEach(([xx, yy], j) => {
        const seen = a * clamp((t * 2 - j + .16) / .16);
        node(g, xx, yy, c, seen, 7);
        label(g, scores[j].toFixed(1), xx, yy - 29, 24, P.white, seen, 'number');
      });
    });
  }
  label(g, '后续版本趋向重拆纯思考模型', 960, 779, 25, P.gloss, on(b, 'split'), 'gloss');
}
