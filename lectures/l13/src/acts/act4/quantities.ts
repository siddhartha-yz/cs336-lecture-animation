import {clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, cite, folio, headings, latin, span, trace, type Painter, type Point} from './drawing';

export const c4Yield: Painter = (g, b) => {
  headings(g, b, [
    ['scale', '从 1.4T 原始词元中提纯出 156B', '1.4T → 156B Clean Tokens'],
    ['retained', '单次快照保留约 11%', '~11% Retention (806 GB)'],
    ['compare', '语料体量达到 WebText 的 20 倍', '~20× Larger Than WebText'],
  ]);
  const a = b.fade('scale'), crawl = b.fade('snapshot'), start = b.fade('raw');
  const cx = 627, top = 324, neck = 569;
  const half = (t: number) => mix(358, 66, t);
  latin(g, 'Common Crawl · April 2019', cx, 202, 34, a * (.40 + .60 * b.fade('april')));
  g.glass([cx - half(0), 241, 2 * half(0), 83], P.blue, a * (.4 + .6 * crawl));
  folio(g, 305, 257, 66, 51, P.lightCyan, b.fade('harvest'));
  folio(g, 883, 257, 66, 51, P.lightCyan, b.fade('harvest'));
  latin(g, '1.4T raw tokens', cx, 283, 43, start);
  g.path([[cx - half(0), top], [cx - half(1), neck], [cx - half(1), 616]],
    P.lightCyan, 3, a, true);
  g.path([[cx + half(0), top], [cx + half(1), neck], [cx + half(1), 616]],
    P.lightCyan, 3, a, true);
  const filter = b.fade('filters', .85);
  const levels = [.14, .36, .58, .80];
  levels.forEach((t, i) => {
    const y = mix(top, neck, t), w = half(t) - 12;
    g.line([cx - w, y, cx + w, y], P.gloss, 1.4, a * (.42 + .58 * filter), false, true);
    const opening = 17 + 9 * (1 - t);
    for (const side of [-1, 1]) {
      const from = side < 0 ? cx - w : cx + opening;
      g.data([from, y - 3, w - opening, 6], i === 3 ? P.green : P.blue, .79 * filter);
    }
  });
  // Particles are individual text fragments. The exact retained fraction is drawn on its own common scale below.
  const flow = between(b, 'raw', 'bytes');
  for (let i = 0; i < 17; i++) {
    const lateral = (i - 8) / 9, spread = Math.abs(lateral);
    const stop = i === 8 ? 1 : levels[i % levels.length];
    const t = clamp((flow - spread * .09) / (.73 + spread * .14)) * stop;
    const y = mix(top + 12, neck, t);
    const gone = i === 8 ? 1 : 1 - ease((t / stop - .79) / .21);
    g.dot(cx + half(t) * lateral, y, 4.6, i === 8 ? P.green : P.lightCyan,
      .90 * crawl * gone, true);
  }
  trace(g, [[cx, 580], [cx, 618]], b.fade('distill'), P.green, 1, true);
  latin(g, '156B clean tokens', cx, 669, 43, b.fade('clean'));
  const left = 266, w = 723, pct = b.fade('percent', .8);
  g.rect([left, 723, w, 24], P.gloss, 1.6, a, true);
  if (pct > 0) g.data([left, 723, w * 156 / 1400 * pct, 24], P.green, .88);
  g.tex('\\frac{156\\text{B}}{1.4\\text{T}} \\approx 11\\%', cx, 792, 26, 'formula', {color: P.white, a: b.fade('retained'), write: b.fade('retained')});

  const ready = b.fade('c4'), bytes = b.fade('bytes', .9), web = b.fade('webtext', .85);
  const origin = 1153, max = 489;
  latin(g, 'Text volume', 1406, 239, 39, a);
  latin(g, 'GB', 1652, 300, 28, ready, 'right');
  g.path([[origin, 324], [origin, 607], [origin + max, 607]], P.gloss, 1.8, a, true);
  const names = ['C4', 'WebText'], values = [806, 40], amounts = [bytes, web];
  const colors = [P.green, P.blue];
  values.forEach((value, i) => {
    const y = 425 + 142 * i, reach = max * value / values[0];
    latin(g, names[i], origin + 22, y - 51, 32, ready, 'left');
    latin(g, String(value) + ' GB', 1652, y - 51, 32, amounts[i], 'right');
    g.line([origin, y + 19, origin + max, y + 19], P.axis, 1, ready);
    if (amounts[i] > 0) g.data([origin, y, reach * amounts[i], 32], colors[i], .87);
  });
  span(g, origin, origin + max, 646, 12, b.fade('compare'));
  latin(g, '≈20×', 1401, 723, 55, between(b, 'factor', 'benchmark'));
  cite(g, 'Raffel et al., 2019 · C4', a);
};

export const missingLinks: Painter = (g, b) => {
  headings(g, b, [
    ['check', '从 12 份快照回捞外链网页', '12 CC Dumps vs Reddit Links'],
    ['recovered', '仅复原 17 GB，原版为 40 GB', '17 GB vs 40 GB Original'],
    ['gap', '公共抓取并非全网镜像', 'Proves CC Is Incomplete'],
  ]);
  const a = b.fade('check'), links = b.fade('links');
  g.glass([241, 198, 626, 92], P.blue, a);
  latin(g, 'Reddit links', 286, 244, 36, a, 'left');
  latin(g, '≥ 3 karma', 823, 244, 33, b.fade('threshold'), 'right');
  const path: Point[] = [[265, 432], [847, 432], [847, 549], [265, 549], [265, 666], [847, 666]];
  const run = 847 - 265, turn = 117;
  const scan = .70 * between(b, 'search', 'again') + .20 * between(b, 'again', 'monthly')
    + .10 * between(b, 'monthly', 'recovered');
  const position = scan * (3 * run + 2 * turn);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 286 + (row % 2 ? 3 - col : col) * 145, y = 327 + row * 117;
      const center = x + 50;
      const distance = row * (run + turn) + (row % 2 ? 847 - center : center - 265);
      const read = ease((position - distance + 50) / 100);
      folio(g, x, y, 100, 83, P.lightCyan, a * (.31 + .69 * read), [.88, .64]);
    }
  }
  // A continuous boustrophedon pass indexes all twelve sheets. It does not imply a per-dump hit rate.
  trace(g, path, scan, P.gold, links, true, 2.4);
  span(g, 267, 842, 709, 14, b.fade('twelve'));
  latin(g, '12 monthly snapshots', 554, 761, 34, b.fade('twelve'));

  const zero = 685, height = 345, left = 972;
  g.path([[left, 303], [left, zero], [1680, zero]], P.gloss, 2, a, true);
  latin(g, 'Retrieved text · GB', 1328, 235, 36, a);
  const barWidth = 128;
  const data = [
    {x: 1036, value: 17, name: 'WebText-like subset', color: P.gold, fill: b.fade('found', .9), label: b.fade('target')},
    {x: 1468, value: 40, name: 'Original WebText', color: P.blue, fill: b.fade('forty', .9), label: b.fade('original')},
  ];
  data.forEach(({x, value, name, color, fill, label}) => {
    const h = height * value / 40 * fill;
    if (h > 0) g.data([x, zero - h, barWidth, h], color, .86);
    latin(g, value + ' GB', x + barWidth / 2, zero - h - 45, 34, fill);
    latin(g, name, x + barWidth / 2, 740, 28, label);
  });
  const gap = b.fade('gap', .95);
  const low = zero - height * 17 / 40, high = zero - height;
  g.line([1187, low, 1253, low], P.coral, 1.5, gap, false, false, true);
  g.line([1280, high, 1445, high], P.coral, 1.5, gap, false, false, true);
  trace(g, [[1251, low], [1274, low], [1274, high], [1297, high]], between(b, 'gap', 'mirror'), P.coral);
  latin(g, 'Missing', 1352, 418, 27, gap);
  latin(g, 'pages', 1352, 464, 27, gap);
  cite(g, 'Raffel et al., 2019 · WebText-like corpus', a);
};
