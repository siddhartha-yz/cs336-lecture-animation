import {Clock, Stage, P, ink, on, through, until, mix, stroke, point, axes, arrow,
  inscriptions, credit, type Point} from './ink';

export function quotient(g: Stage, b: Clock) {
  const a = on(b, 'opening'), top = on(b, 'total'), bottom = on(b, 'eight');
  const result = on(b, 'result'), cost = through(b, 'communication', 'further');
  const saving = through(b, 'shrinking', 'decision');
  ink(g, 'Kimi K2', 201, 132, 41, a, 'left');
  ink(g, 'Sparsity', 974, 131, 38, on(b, 'sparsity'), 'right');
  g.glass([185, 192, 842, 444], P.cyan, a);
  ink(g, 'Routed experts', 224, 300, 31, on(b, 'arithmetic'), 'left');
  ink(g, 'Active experts', 224, 512, 31, on(b, 'arithmetic'), 'left');
  g.line([224, 403, 669, 403], P.white, 3.2, a, false, true);
  ink(g, '384', 627, 302, 91, top, 'right', P.white, 'number');
  ink(g, '8', 627, 510, 91, bottom, 'right', P.white, 'number');
  ink(g, '=', 731, 404, 60, on(b, 'divide'));
  const reported = on(b, 'headline') * until(b, 'total');
  ink(g, 'reported', 886, 303, 27, reported);
  ink(g, '48', 886, 404, 125, reported, 'center', P.gold, 'number');
  // On the empty side of the equality the quotient only appears when spoken.
  ink(g, '48', 886, 404, 125, result, 'center', P.gold, 'number');
  g.path([[350, 655], [350, 700], [420, 700]], P.purple, 2.4, on(b, 'always'), true);
  g.glass([443, 657, 405, 85], P.purple, on(b, 'always'));
  ink(g, '+ 1 Shared', 645, 700, 38, on(b, 'always'));

  const cx = 1409, leftX = 1244, rightX = 1574;
  ink(g, 'Marginal FLOP Gain', leftX, 217, 30, a);
  ink(g, 'Comm & Memory', rightX, 217, 30, a);
  ink(g, 'Overhead', rightX, 270, 27, a);
  const floor = 576, gainH = mix(190, 98, saving), costH = mix(79, 191, cost);
  for (const [x, h, color] of [[leftX, gainH, P.green], [rightX, costH, P.coral]] as const) {
    g.rect([x - 46, 327, 92, floor - 327], color, 1.8, a, true);
    g.data([x - 46, floor - h, 92, h], color, .87 * on(b, 'pivot'));
  }
  const tilt = -.11 * (1 - saving);
  for (const x of [leftX, rightX])
    g.line([x, floor + 1, x, floor + 36 + (x - cx) * tilt], P.white, 2, a, false, true);
  g.line([1110, floor + 36 - 299 * tilt, 1708, floor + 36 + 299 * tilt], P.gold, 4, a, false, true);
  g.path([[cx - 49, 714], [cx, floor + 40], [cx + 49, 714], [cx - 49, 714]], P.gold, 2.5, a, true);
  point(g, cx, floor + 36, P.gold, a, 7);
  ink(g, '48', cx, 550, 36, on(b, 'pivot'), 'center', P.gold, 'number');
  inscriptions(g, b, [
    ['result', '384 / 8 = 48 稀疏度 · 384 / 8 = 48 Ratio'],
    ['communication', '算力收益碰通信开销 · Gain vs Comm Overhead', 'right'],
    ['decision', '缩放曲线定量定锤 · Rational Sparsity Choice', 'right'],
  ]);
}

export function hunyuan(g: Stage, b: Clock) {
  const a = on(b, 'opening'), locked = on(b, 'fixed'), iso = on(b, 'iso');
  const turn = on(b, 'turn', 24), fitted = on(b, 'fit');
  const left = 202, right = 1732;
  g.glass([left, 150, 493, 101], P.purple, a);
  ink(g, 'Hunyuan-Large', 449, 201, 38, a * until(b, 'fixed'));
  ink(g, 'Fixed Sparsity', 449, 201, 39, locked);
  // Rotate only the local basis. Its labels retire before crossing the swept sector.
  const origin: Point = [353, 474], angle = -.5 * Math.PI * turn;
  const end = (theta: number, len: number): Point =>
    [origin[0] + len * Math.cos(theta), origin[1] + len * Math.sin(theta)];
  arrow(g, origin, end(angle, 169), P.cyan, a);
  arrow(g, origin, end(angle + Math.PI / 2, 132), P.purple, a);
  point(g, ...origin, P.gold, a);
  ink(g, 'Sparsity', 544, 423, 29, a * until(b, 'turn'));
  ink(g, 'Active N', 407, 315, 29, on(b, 'compare'), 'left');
  ink(g, 'Tokens D', 555, 474, 29, on(b, 'compare'), 'left');
  ink(g, '5.6T', 414, 592, 49, on(b, 'five'), 'right', P.white, 'formula');
  ink(g, '/', 454, 592, 49, on(b, 'five'), 'center', P.white, 'formula');
  ink(g, '58.1B', 495, 592, 49, on(b, 'fiftyEight'), 'left', P.white, 'formula');
  ink(g, '≈ 96.4', 447, 670, 61, on(b, 'ratio'), 'center', P.gold, 'number');
  ink(g, 'tokens / active parameter', 447, 734, 27, on(b, 'ratio'));

  const l = 813, r = 1696, top = 266, base = 668;
  ink(g, 'IsoFLOPs', l, 176, 47, a, 'left');
  ink(g, 'Training Loss', r, 184, 29, a, 'right');
  axes(g, l, top, right, base, a);
  // The horizontal coordinate increases with training tokens. The two pins
  // describe choices along a broad basin, not reported absolute shipped losses.
  const fitU = .446, shipU = .64;
  const valley = (u: number, j: number): Point => {
    const v = u - (fitU - (2 - j) * .062);
    return [mix(l + 24, r, u), 615 - (2 - j) * 36 - 650 * v * v];
  };
  const opening = through(b, 'opening', 'slice');
  [P.purple, P.cyan, P.green].forEach((color, j) => {
    stroke(g, u => valley(u, j), color, j === 2 ? 4.8 : 2.7,
      a * (j < 2 ? mix(.84, .35, fitted) : 1), mix(.63 * opening, 1, iso));
  });
  const fx = valley(fitU, 2)[0], shipX = valley(shipU, 2)[0];
  const fy = valley(fitU, 2)[1], sy = valley(shipU, 2)[1];
  g.line([fx, 421, fx, fy - 16], P.cyan, 2.2, fitted, false, true, true);
  point(g, fx, fy, P.cyan, fitted, 8);
  ink(g, 'Fit', fx, 379, 33, fitted);
  ink(g, '5.6T', fx, base + 40, 32, on(b, 'five'));
  const land = through(b, 'valley', 'ship');
  stroke(g, u => valley(mix(fitU, shipU, u), 2), P.gold, 5, land, land);
  const ship = on(b, 'ship');
  point(g, shipX, sy, P.gold, ship, 8);
  g.line([shipX, sy - 16, shipX, 439], P.gold, 2.2, ship, false, true, true);
  ink(g, '52B active', shipX, 352, 35, on(b, 'fiftyTwo'));
  ink(g, '389B total', shipX, 405, 27, on(b, 'fiftyTwo'));
  ink(g, '7T', shipX, base + 40, 32, on(b, 'seven'));
  ink(g, 'Training Tokens', r, 756, 28, a, 'right');
  inscriptions(g, b, [
    ['fixed', '混元先锁死稀疏度 · Hunyuan Fixes Sparsity'],
    ['ratio', '拟合每激活参 96 词元 · Fit: ~96 Tokens / Active'],
    ['seven', '借宽谷实选 7T 词元 · Shipped: 7T & 52B Active', 'right'],
  ]);
  credit(g, 'Tencent, 2024 · Hunyuan-Large', a);
}

export function llamaBridge(g: Stage, b: Clock) {
  const a = on(b, 'opening'), ratio = on(b, 'ratio');
  g.glass([191, 144, 1538, 238], P.cyan, a);
  ink(g, 'Llama 3', 229, 193, 40, a, 'left');
  ink(g, 'IsoFLOPs', 229, 265, 31, on(b, 'llama'), 'left');
  ink(g, '6 × 10¹⁸', 229, 330, 33, on(b, 'budget'), 'left');
  ink(g, '→ 10²²', 381, 330, 33, on(b, 'maxBudget'), 'left');
  for (let j = 0; j < 4; j++) {
    const center = .33 + .095 * j;
    stroke(g, u => [559 + 306 * u, 300 + 10 * j - 170 * (u - center) ** 2],
      [P.purple, P.cyan, P.green, P.gold][j], 2.6, a, through(b, 'opening', 'flops'));
  }
  ink(g, 'Fit', 958, 192, 27, ratio, 'left');
  ink(g, '402B / 16.55T', 958, 256, 34, ratio, 'left');
  ink(g, 'Run', 1370, 192, 27, on(b, 'model'), 'left');
  ink(g, '405B / 15.6T', 1370, 256, 34, on(b, 'model'), 'left');
  ink(g, '≈ 39 tokens / parameter', 1322, 332, 36, ratio, 'center', P.gold, 'formula');

  const y = 686, x0 = 269, x1 = 960, x2 = 1651;
  const arch = (x: number, end: number, u: number): Point =>
    [mix(x, end, u), y - 118 * 4 * u * (1 - u)];
  for (const x of [x0, x2]) g.data([x - 49, y + 6, 98, 49], P.cyan, .87 * a);
  ink(g, 'Training FLOPs', x0 - 65, 468, 35, a, 'left');
  ink(g, 'Discrete Benchmark Accuracy', x2 + 66, 468, 34, a, 'right');
  // Establish the mismatch on the two abutments: increasing compute is
  // continuous, whereas changing the winning answer makes accuracy jump.
  const endpoints = a * until(b, 'bridge', 32);
  const move = through(b, 'opening', 'model');
  const front = (u: number): Point => [x0 + 23 + 328 * u, 627 - 98 * u];
  stroke(g, front, P.cyan, 3.2, endpoints);
  point(g, ...front(move), P.cyan, endpoints, 7);
  const step: Point[] = [[x2-344,625],[x2-253,625],[x2-253,597],
    [x2-166,597],[x2-166,565],[x2-77,565],[x2-77,532],[x2-5,532]];
  g.path(step, P.green, 3.2, endpoints, true);
  for (const j of [1, 3, 5]) point(g, ...step[j], P.green, endpoints, 5.8);
  const bridge = on(b, 'bridge'), two = on(b, 'split');
  g.line([x0, y, x0 + 270, y], P.cyan, 2.4, a, false, true, true);
  g.line([x2 - 270, y, x2, y], P.green, 2.4, a, false, true, true);
  ink(g, '?', x1, 618, 69, on(b, 'yet') * until(b, 'split'));
  stroke(g, u => arch(x0, x1, u), P.cyan, 5, bridge, through(b, 'bridge', 'accuracy') * .77 + .23 * two);
  stroke(g, u => arch(x1, x2, 1 - u), P.green, 5, bridge, through(b, 'discrete', 'noisy') * .77 + .23 * two);
  const linked = on(b, 'two', 30);
  g.data([x1 - 46, y + 6, 92, 49], P.gold, .88 * two);
  point(g, x1, y, P.gold, two, 8);
  ink(g, 'Answer NLL', x1, 477, 42, two, 'center', P.gold);
  for (const [l, r, color] of [[x0, x1, P.cyan], [x1, x2, P.green]] as const) {
    for (const u of [.22, .42, .62, .82]) {
      const [xx, yy] = arch(l, r, u);
      g.line([xx, yy + 3, xx, y], color, 1.5, linked, false, true);
    }
    g.line([l, y, r, y], color, 2, linked, false, true);
  }
  inscriptions(g, b, [
    ['model', '405B 约 39:1 词参比 · ~39:1 Token-Param Ratio'],
    ['bridge', '打通算力到下游正确率 · Compute → Accuracy Bridge'],
    ['two', '拆成两步连续映射 · Two-Stage Forecast', 'center'],
  ]);
  credit(g, 'Dubey et al., 2024 · Llama 3', a);
}
