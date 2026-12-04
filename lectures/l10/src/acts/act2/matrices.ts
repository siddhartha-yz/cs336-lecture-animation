import {type Bounds, Clock, Stage, P, anchor, before, bracket, ease, glass, ink, matrix,
  mix, on, point, pulse, travel} from './geometry';

// The same cell pitch and origins survive both shots. X's width and W's
// height therefore have equal lengths even before their D rulers light up.
export const operands = [
  {box: [280, 318, 224, 128] as Bounds, cols: 7, rows: 4, symbol: 'X[B,D]', color: P.cyan},
  {box: [628, 270, 256, 224] as Bounds, cols: 8, rows: 7, symbol: 'W[D,F]', color: P.green},
  {box: [1009, 318, 256, 128] as Bounds, cols: 8, rows: 4, symbol: 'Y[B,F]', color: P.gold},
];

function bench(g: Stage, levels: number[], labels: number[]) {
  for (const [i, m] of operands.entries()) {
    const [x,, w] = m.box;
    matrix(g, m.box, m.cols, m.rows, m.color, levels[i]);
    ink(g, m.symbol, x + w / 2, 209, 43, labels[i], m.color);
  }
  ink(g, '×', 548, 381, 48);
  ink(g, '=', 945, 381, 47);
}

export function oneWeightMatrix(g: Stage, b: Clock) {
  const x = on(b, 'activation'), w = on(b, 'weight'), y = on(b, 'output');
  const shared = on(b, 'shared'), select = on(b, 'sweep', 21);
  const scan = travel(b, 'sweep', 'write'), write = on(b, 'write', 27);
  anchor(g, '扁平矩阵乘法热身 · X[B,D] · W[D,F] → Y[B,F]', 254, 127, 34,
    before(b, 'sweep'));
  bench(g, [x, w, y], [mix(.65, 1, x), mix(.65, 1, w), mix(.65, 1, y)]);

  const d = Math.max(.32 * on(b, 'product'), on(b, 'model'));
  bracket(g, 280, 504, 294, 9, P.coral, d);
  g.path([[614, 270], [603, 270], [603, 494], [614, 494]], P.coral, 2.5, d, true);
  ink(g, 'D', 392, 261, 31, d, P.coral);
  ink(g, 'D', 572, 463, 28, d, P.coral);
  ink(g, 'B', 239, 381, 31, on(b, 'batch'), P.cyan);
  bracket(g, 628, 884, 252, 8, P.green, on(b, 'feed'));
  ink(g, 'F', 915, 252, 26, on(b, 'feed'), P.green);
  g.line([280, 310, 504, 310], P.coral, 4, shared);
  g.line([620, 270, 620, 494], P.coral, 4, shared);
  anchor(g, '共享收缩维边长 D · Shared Contracting D', 259, 546, 29, shared);

  // The white contacts advance in lockstep over the same k. Their target
  // in Y is the intersection of the selected row i and selected column j.
  const row = 1, col = 4, step = 32;
  const ry = 318 + step * (row + .5), cx = 628 + step * (col + .5);
  const resultX = 1009 + step * (col + .5);
  g.rect([280, ry - 16, 224, 32], P.white, 3, select);
  g.rect([cx - 16, 270, 32, 224], P.white, 3, select);
  point(g, mix(296, 488, scan), ry, 7, P.gold, select);
  point(g, cx, mix(286, 478, scan), 7, P.gold, select);
  g.line([1009, ry, 1265, ry], P.white, 1.7, select);
  g.line([resultX, 318, resultX, 446], P.white, 1.7, select);
  point(g, resultX, ry, 11, P.gold, write);
  g.rect([resultX-16, ry-16, 32, 32], P.white, 2, on(b, 'entry', 12));

  // A separate loupe leaves the actual output cell exposed.
  g.line([1284, ry, 1364, ry], P.gold, 2, mix(.32, 1, y), true, true);
  glass(g, [1388, 281, 294, 202], P.gold, mix(.52, 1, y));
  ink(g, 'Y[i, j]', 1535, 330, 37, mix(.72, 1, y));
  g.rect([1497, 385, 76, 66], P.gold, 1.7, 1, true);
  point(g, 1535, 418, mix(5, 18, write), P.gold, write);

  const strips = mix(.32, 1, on(b, 'warm'));
  for (const [i, color] of [P.cyan, P.green].entries()) {
    const top = 602 + i * 64;
    ink(g, i ? 'W[:, j]' : 'X[i, :]', 407, top+16, 29, strips, color, 'right');
    matrix(g, [450, top, 448, 32], 7, 1, color, i ? w : x, strips);
    point(g, mix(482, 866, scan), top + 16, 6.5, P.white, select);
  }
  g.path([[920, 607], [938, 607], [938, 693], [920, 693]], P.white, 2.2, strips, true);
  g.line([951, 650, 1012, 650], P.white, 2.2, strips, true);
  ink(g, 'Σ', 1071, 650, 63, mix(.55, 1, select));
  ink(g, 'X[i,k] W[k,j]', 1309, 650, 40, on(b, 'dot'));
  anchor(g, '行列点积落位输出 · Dot Product per Entry', 1682, 764, 32, select, 'right');
}

export function multiplyAddAndWrite(g: Stage, b: Clock) {
  const readX = on(b, 'readX'), readW = on(b, 'readW'), write = on(b, 'write');
  const work = on(b, 'work'), quadratic = on(b, 'quadratic', 19);
  bench(g, [mix(.28, 1, readX), mix(.28, 1, readW), mix(.24, 1, write)], [1, 1, 1]);
  const afterBench = g.items.length;
  anchor(g, '读入与写回均耗带宽 · Read X, W & Write Y', 253, 127, 33,
    before(b, 'cubic'));
  const centers = [392, 756, 1137], terminals = [460, 508, 460];
  const traffic = on(b, 'traffic'), levels = [readX, readW, write];
  for (const [i, cx] of centers.entries()) {
    const load = i < 2, a = levels[i], top = terminals[i];
    const from = load ? 627 : top, to = load ? top : 627;
    g.line([cx, from, cx, to], operands[i].color, 2.6, mix(.22, 1, a), true, true);
    const movement = i === 0 ? travel(b, 'readX', 'readW')
      : i === 1 ? travel(b, 'readW', 'dots') : travel(b, 'write', 'quadratic');
    pulse(g, [[cx, from], [cx, to]], movement, operands[i].color, a, 8);
    ink(g, ['2BD', '2DF', '2BF'][i], cx + 30, 554, 35, a, operands[i].color, 'left');
  }
  g.line([247, 642, 1247, 642], P.purple, 3.2, mix(.52, 1, traffic), false, true);
  g.line([247, 660, 1247, 660], P.purple, 2, mix(.52, 1, traffic), false, true);
  for (const cx of centers) {
    g.data([cx - 13, 637, 26, 28], P.purple, .85 * traffic);
    g.line([cx-5, 640, cx-5, 660], P.white, 1.3, traffic);
    g.line([cx+5, 640, cx+5, 660], P.white, 1.3, traffic);
  }
  ink(g, 'HBM ↔ SRAM', 249, 731, 35, traffic, P.lightCyan, 'left');
  matrix(g, [692, 715, 88, 28], 2, 1, P.purple, on(b, 'unit'), on(b, 'precision'));
  ink(g, 'BF16 · 2 bytes / entry', 806, 730, 28, on(b, 'unit'), P.white, 'left');

  g.line([1305, 202, 1305, 743], P.axis, 1.5, 1, false, true);
  ink(g, 'FLOPs', 1345, 224, 29, on(b, 'count'), P.white, 'left');
  ink(g, '2BDF', 1345, 303, 64, work, P.gold, 'left');
  ink(g, '×', 1384, 395, 40, on(b, 'multiply'), P.cyan);
  ink(g, '+', 1452, 395, 42, on(b, 'add'), P.green);
  g.line([1348, 450, 1692, 450], P.axis, 1.6, 1, false, true);
  ink(g, 'Bytes', 1345, 509, 29, traffic, P.white, 'left');
  ink(g, '2(BD + DF + BF)', 1345, 584, 39, write, P.lightCyan, 'left');
  anchor(g, '一乘一加计二倍 · 2BDF FLOPs (Cubic)', 1694, 128, 26,
    work * before(b, 'quadratic'), 'right');
  anchor(g, '内存二次对计算三次 · Quadratic IO vs Cubic', 1694, 793, 32, quadratic, 'right');
  g.line([1346, 635, mix(1346, 1676, quadratic), 635], P.lightCyan, 2.5, quadratic);
  const cubic = on(b, 'cubic', 14);
  g.line([1346, 346, mix(1346, 1512, cubic), 346], P.gold, 2.5, cubic);
  // Only the three matrices travel into the fraction. Retire the bus and
  // ledger in place before the compositor borrows the bench for that move.
  if (b.remaining <= 17) {
    const exit = ease((b.remaining-1)/16);
    for (const m of g.items.slice(afterBench)) if (m.kind !== 'text') m.a *= exit;
  }
}
