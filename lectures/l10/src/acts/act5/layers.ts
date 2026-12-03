import {type Painter, type Point, type Stage, P, between, ease, math, mix, node, on, packet, source, term} from './ink';

// Brandon et al., 1B design-space sweep, Fig. 3 and Table 1 (16-bit KV).
// Plot only measured configurations. PPL decreases towards the bottom.
function frontier(g: Stage, a: number, budget: number, reveal: number) {
  if (a <= 0) return;
  const left = 347, right = 1512, top = 232, base = 700;
  const px = (bytes: number) => mix(left, right, Math.log10(bytes / 500) / 3);
  const py = (ppl: number) => mix(base, top, (ppl - 13.1) / 1.35);
  g.line([left, top, left, base], P.axis, 2.2, a, false, true);
  g.line([left, base, right, base], P.axis, 2.2, a, false, true);
  math(g, 'Validation perplexity', left, 160, 34, a, P.white, 'left');
  math(g, '1B   ·   16-bit KV', 1686, 160, 30, a, P.white, 'right');
  for (const n of [13.2, 13.4, 13.6, 13.8, 14, 14.2, 14.4]) {
    g.line([left - 9, py(n), left, py(n)], P.axis, 2, a);
    math(g, n.toFixed(1), left - 28, py(n), 24, a, P.white, 'right');
  }
  for (const [i, label] of ['10³', '10⁴', '10⁵'].entries()) {
    const x = px(10 ** (3 + i));
    g.line([x, base, x, base + 8], P.axis, 2, a);
    math(g, label, x, base + 43, 28, a);
  }
  math(g, 'KV cache bytes / token', right - 30, 802, 31, a, P.white, 'right');
  const column = px(5120);
  g.line([column, top, column, base - 3], P.gold, 2, a * budget, false, true, true);
  math(g, '5,120 B', column, top - 48, 28, a * budget, P.gold);
  const mqa = [[2560, 14.37], [3680, 13.96], [5120, 13.81], [10240, 13.54],
    [20480, 13.52], [40960, 13.36], [163840, 13.15]];
  const shared = [[2560, 13.89], [3600, 13.73], [5120, 13.60], [10240, 13.51], [20480, 13.49]];
  for (const [points, withCLA] of [[mqa, false], [shared, true]] as const) {
    for (const [bytes, ppl] of points) {
      const x = px(bytes), y = py(ppl), chosen = bytes === 5120;
      const alpha = a * (chosen ? 1 : mix(.88, .2, budget));
      if (withCLA) g.data([x - 7, y - 7, 14, 14], P.purple, .91 * alpha);
      else g.dot(x, y, 8, P.cyan, alpha, true);
      if (chosen) {
        const label = withCLA ? 'H128-MQA-CLA2    13.60' : 'H64-MQA    13.81';
        math(g, label, x + (withCLA ? -35 : 35), y, 28, a * reveal,
          withCLA ? P.purple : P.lightCyan, withCLA ? 'right' : 'left');
      }
    }
  }
  source(g, 'Brandon et al., 2024', a);
}

export const previousLayer: Painter = (g, b) => {
  const apparatus = 1 - on(b, 'paper', 39), plot = on(b, 'paper', 45, 40);
  if (apparatus > 0) {
    term(g, '跨层共享', 'Cross-layer attention', 226, 100, apparatus);
    math(g, 'KV [ layer, position ]', 1690, 100, 35, apparatus, P.white, 'right');
    const share = between(b, 'subset', 'consult');
    const rows = [287, 482, 677], left = 747, right = 1400;
    const address = between(b, 'cross', 'index');
    const addrInk = apparatus * (1 - on(b, 'instead', 36));
    g.line([186, rows[0], 186, rows[2]], P.axis, 1.5, addrInk, false, true);
    g.dot(186, mix(rows[2], rows[0], address), 8, P.gold, addrInk, true);
    const writes = between(b, 'normally', 'same');
    for (let layer = 0; layer < 3; layer++) {
      const y = rows[layer], cacheInk = apparatus * (layer === 0 ? 1 - share : 1);
      math(g, ['j + 1', 'j', 'j − 1'][layer], 315, y, 34, apparatus, P.white, 'right');
      node(g, 'q', 366, y - 37, 112, 74, P.gold, apparatus, 38);
      g.line([480, y, left - 21, y], P.gold, 2.4, cacheInk, true, true);
      g.path([[left - 12, y - 16], [left - 12, y + 22]], P.lightCyan, 2.4, cacheInk, true);
      for (let j = 0; j < 12; j++) {
        const x = mix(left, right, j / 12);
        const cell = 3 * writes - (2 - layer) * .76 - j / 14;
        g.data([x, y - 34, 48, 26], P.cyan, mix(.32, .9, ease(cell / .35)) * cacheInk);
        g.data([x, y + 6, 48, 26], P.lightCyan, mix(.32, .9, ease((cell - .18) / .35)) * cacheInk);
      }
      math(g, 'K', right + 38, y - 22, 26, cacheInk);
      math(g, 'V', right + 38, y + 19, 26, cacheInk);
    }
    // The upper query stays at its own layer. Only its cache address changes.
    // Enter the previous row from above its last slot, clear of both row labels.
    const rx = right - 30;
    const route: Point[] = [[422, 249], [422, 189], [1542, 189], [1542, 395],
      [rx, 395], [rx, 441]];
    g.path(route, P.gold, 3.4, apparatus * share, true);
    packet(g, route, between(b, 'later', 'cache'), P.gold, apparatus, 8);
    packet(g, route, between(b, 'heads', 'depth'), P.gold, apparatus);
    g.line([rx, 423, rx, 442], P.gold, 3.4, apparatus * share, true, true);
  }
  frontier(g, plot, on(b, 'given', 37), on(b, 'better', 35));
};
