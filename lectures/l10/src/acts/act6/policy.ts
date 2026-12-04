import {Clock, Stage, P, anchor, before, between, ease, ink, mix, on, pin, signal,
  tile, token, trace, wire, type Point} from './apparatus';

export function draftLength(g: Stage, b: Clock) {
  const l = 245, r = 920, top = 190, bottom = 590;
  const xAt = (k: number) => mix(l + 46, r - 26, (k - 1) / 7);
  // The lecture reports the position of the optimum. The unnumbered ordinate
  // only conveys the increasing and decreasing regimes, not benchmark speedups.
  const at = (k: number): Point => {
    const d = k - 3.55;
    const fall = d < 0 ? .13 * d * d : .052 * d * d;
    return [xAt(k), 259 + 223 * fall / (1 + .55 * fall)];
  };
  const low = on(b, 'few'), high = on(b, 'many'), waste = on(b, 'waste');
  const sweet = on(b, 'three', 32), both = on(b, 'four');
  ink(g, 'Relative speedup', 217, 126, 38);
  g.line([l, bottom, r + 8, bottom], P.axis, 1.8, 1, true, true);
  g.line([l, bottom, l, top], P.axis, 1.8, 1, true, true);
  for (let k = 1; k <= 8; k++) {
    const x = xAt(k);
    g.line([x, bottom, x, bottom + 12], P.white, 1.4);
    ink(g, String(k), x, bottom + 43, 25, 1, 'center');
  }
  ink(g, 'K', r + 8, bottom + 85, 31, 1, 'right');
  const k = 1 + 1.2 * between(b, 'few', 'under') + 5.8 * between(b, 'many', 'waste')
    - 4.45 * between(b, 'three', 'four');
  const reach = 1 + 2.6 * between(b, 'length', 'parallel') + 4.4 * between(b, 'many', 'waste');
  trace(g, t => at(1 + 7 * t), P.cyan, 1, (reach - 1) / 7, 4);
  const point = at(k);
  g.line([point[0], point[1] + 11, point[0], bottom - 5], P.lightCyan, 1.6, 1, false, true, true);
  pin(g, ...point, P.gold, 1, 8);
  const x3 = xAt(3), x4 = xAt(4), bandTop = 223;
  g.rect([x3 - 13, bandTop, x4 - x3 + 26, bottom - bandTop], P.gold, 2.2, sweet, true, true);
  pin(g, ...at(3), P.gold, sweet);
  pin(g, ...at(4), P.gold, both);
  anchor(g, '草稿步长 3–4 甜点 · Sweet Spot K ≈ 3–4', 218, 794, 31, both * before(b, 'deploy'));
  // Compare unused parallel lanes with proposals wasted after the first rejection.
  const banks = [
    {x: 289, label: 'Idle q lanes', a: low, colors: [P.cyan, P.blue, P.blue, P.blue]},
    {x: 622, label: 'Wasted drafts', a: high, colors: [P.green, P.coral, P.coral, P.coral]},
  ];
  for (const [j, bank] of banks.entries()) {
    bank.colors.forEach((c, i) => {
      const x = bank.x + i * 41, y = 677;
      g.rect([x, y, 32, 27], j && i > 0 ? P.coral : P.blue, 1.55, .9 * bank.a, true, i > 0);
      tile(g, [x + 2, y + 2, 28, 23], c, bank.a * (i === 0 ? 1 : j ? 1 - waste : 0));
    });
    ink(g, bank.label, bank.x, 743, 24, bank.a);
  }

  const center = 1358, rx = 1021, end = 1696;
  const connect = on(b, 'connect'), enough = on(b, 'enough'), serve = on(b, 'serve');
  const no = on(b, 'no'), distill = on(b, 'distill'), deploy = on(b, 'deploy');
  const inspect = before(b, 'connect', 45);
  if (inspect > 0) {
    const slots = 8, tx = 1020, pitch = 85;
    ink(g, 'Draft horizon', tx, 157, 33, inspect);
    ink(g, 'K', end, 157, 39, inspect * on(b, 'length'), 'right', P.gold);
    const stop = 4;
    for (let i = 0; i < slots; i++) {
      const xx = tx + i * pitch, filled = ease(k - i);
      const lost = i >= stop ? waste : 0;
      g.rect([xx, 248, 62, 74], P.cyan, 1.5, .75 * inspect, true, true);
      tile(g, [xx + 5, 254, 52, 62], P.cyan, filled * inspect * (1 - .80 * lost));
      wire(g, [[xx + 31, 336], [xx + 31, 451]], P.gold, inspect * mix(.22, .9, filled), 1.9, true);
      g.rect([xx, 478, 62, 104], P.gold, 1.4, .83 * inspect, true);
      for (let j = 0; j < 3; j++) {
        // q has already scored every supplied position in the parallel pass.
        tile(g, [xx + 9, 495 + j * 26, 44 - 9 * j, 11], P.gold, inspect * filled);
      }
      const checked = inspect * filled * on(b, 'reject');
      if (i < stop - 1) {
        wire(g, [[xx + 12, 624], [xx + 25, 636], [xx + 49, 609]], P.green, checked, 2.4);
      } else if (i === stop - 1) {
        g.line([xx + 16, 614, xx + 45, 637], P.coral, 2.4, checked);
        g.line([xx + 45, 614, xx + 16, 637], P.coral, 2.4, checked);
      } else {
        g.line([xx + 12, 626, xx + 50, 626], P.axis, 2.1, inspect * lost, false, true, true);
      }
    }
    ink(g, 'Parallel check by q', tx, 717, 29, inspect * on(b, 'parallel'));
  }
  ink(g, 'Prune / Quantize', center, 131, 35, connect, 'center');
  // A slimmed layer and its low-bit payload actually feed the decision node.
  for (let i = 0; i < 6; i++) {
    const x = center - 132 + i * 47;
    const keep = i !== 1 && i !== 4;
    g.rect([x, 187, 33, 47], P.cyan, 1.4, .73 * connect, true, !keep);
    tile(g, [x + 2, 189, 29, 43], P.cyan, keep ? on(b, 'quant') : on(b, 'quant') * before(b, 'prune'));
  }
  wire(g, [[center, 248], [center, 280]], P.cyan, connect, 2.1, true);
  const diamond: Point[] = [[center, 292], [center + 192, 378], [center, 464], [center - 192, 378], [center, 292]];
  wire(g, diamond, P.gold, connect * mix(.52, 1, enough), 2.5);
  ink(g, 'Good enough?', center, 378, 31, enough, 'center');
  const leftRoute: Point[] = [[center - 199, 378], [1100, 378], [1100, 523]];
  const rightRoute: Point[] = [[center + 199, 378], [1605, 378], [1605, 523]];
  wire(g, leftRoute, P.green, connect * mix(.38, 1, enough), 2.2, true);
  wire(g, rightRoute, P.gold, connect * mix(.38, 1, no), 2.2, true);
  ink(g, 'Yes', 1069, 467, 28, enough, 'right', P.green);
  ink(g, 'No', 1642, 467, 28, no, 'left', P.gold);
  signal(g, leftRoute, between(b, 'enough', 'serve'), P.green);
  signal(g, rightRoute, between(b, 'no', 'distill'), P.gold);
  token(g, 'Serve', [rx, 545, 158, 69], P.green, serve);
  token(g, 'Distill to q', [1485, 545, 211, 69], P.gold, distill, 28);
  g.rect([1480, 540, 221, 79], P.gold, 1.6, on(b, 'target'), true);
  wire(g, [[1590, 623], [1590, 657]], P.gold, distill, 2.2, true);
  token(g, 'Draft p', [1485, 676, 211, 66], P.cyan, deploy, 28);
  wire(g, [[1472, 709], [1265, 709]], P.green, deploy, 2.1, true);
  token(g, 'Verify with q', [rx, 676, 220, 66], P.green, deploy, 27);
  anchor(g, '蒸馏小模型贴近目标 · Distill Draft Close to q', end, 793, 27, distill, 'right');
  anchor(g, '有损压缩赋能无损解码 · Lossy Feeds Lossless', 218, 794, 31, deploy);
}
