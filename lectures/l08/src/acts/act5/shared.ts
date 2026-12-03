import {type Painter, type Point, P, between, bracket, ease, mix, on, pulse, term, text} from './marks';

export const shared: Painter = (g, b) => {
  const replica = between(b, 'local', 'gpu'), net = on(b, 'routing', 45), math = between(b, 'core', 'matmul');
  term(g, '共享专家', 'Shared expert', 219, 98, 41);
  text(g, 'DeepSeekMoE', 1700, 98, 34, P.green, 1, 'right');
  g.rect([216, 210, 478, 524], P.cyan, 2.3, .87, true);
  text(g, 'GPU i', 249, 253, 34, P.white, 1, 'left');
  g.glass([250, 419, 93, 67], P.blue);
  text(g, 'xᵢ', 296.5, 452.5, 34);
  const top: Point[] = [[344, 452], [392, 452], [392, 351], [693, 351]];
  const bottom: Point[] = [[344, 452], [392, 452], [392, 565], [443, 565]];
  g.path(top, P.cyan, 2.8, .76, true);
  g.path(bottom, P.green, 2.8, .76, true);
  g.dot(392, 452, 5, P.white);
  text(g, 'Router', 549, 309, 28);
  g.glass([453, 521, 207, 87], P.green, .36 + .31 * on(b, 'focus') + .33 * replica);
  text(g, 'Shared FFN', 556.5, 564.5, 30);
  g.line([660, 565, 694, 565], P.green, 2.8, .8, false, true);
  text(g, 'W₀ = W₁ = ⋯', 457, 673, 32, P.white, replica);
  const fork = between(b, 'overlap', 'local') + between(b, 'local', 'routing') + between(b, 'routing', 'matmul');
  pulse(g, top, fork % 1, P.cyan);
  pulse(g, bottom, fork % 1, P.green, .35 + .65 * replica);
  const left = 809, right = 1676;
  g.line([715, 351, left - 17, 351], P.cyan, 2.8, .8, true, true);
  g.line([715, 565, left - 17, 565], P.green, 2.8, .8, true, true);
  term(g, '跨卡路由', 'All-to-all', left, 246, 32, .47 + .53 * net, 'left', P.white, 1);
  text(g, 'NVLink  /  RDMA', right, 250, 27, P.cyan, net, 'right');
  term(g, '本地计算', 'Local matmul', left, 467, 32, .47 + .53 * replica, 'left', P.white, 1);
  const t = .28 * between(b, 'routing', 'matmul') + .39 * between(b, 'matmul', 'parallel')
    + .23 * between(b, 'parallel', 'wire') + .10 * between(b, 'wire', 'speechEnd');
  const head = mix(left, right, t);
  g.rect([left, 315, right - left, 72], P.cyan, 2, .66, true);
  g.rect([left, 529, right - left, 72], P.green, 2, .66, true);
  for (let i = 0; i < 16; i++) {
    const phase = ease((t * 16 - i) / .92), x = left + 8 + i * 53.4;
    for (let r = 0; r < 2; r++) {
      g.data([x, 538 + r * 29, 45, 24], P.green, .14 + .86 * phase);
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = t * 1.37 - i * .09;
    if (u > 0 && u < 1) {
      const x = mix(left + 23, right - 23, u), a = ease(u / .06) * ease((1 - u) / .06);
      for (let d = 0; d < 3; d++) g.data([x - 17 + d * 12, 339, 9, 24], P.cyan, a);
    }
  }
  // Both resources advance on a single time axis from the local input's arrival.
  for (const y of [295, 623]) {
    g.line([left, y, head, y], P.gold, 2.4, net, false, true);
    g.dot(head, y, 5.5, P.gold, net);
  }
  bracket(g, left, Math.max(left, head), 683, P.gold, math);
  text(g, 'Overlap', (left + head) / 2, 728, 31, P.gold, math);
};
