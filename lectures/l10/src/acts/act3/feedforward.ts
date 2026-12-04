import {Clock, Stage, P, between, bracket, ease, flow, glass, ink, mix, on, packet,
  tensor, until, type Bounds, type Color, type Point} from './geometry';

// Latin Modern's 36px W and 20px indices. Put the shape after the index,
// leaving the same 24px of whitespace for all three projection names.
function weightName(g: Stage, cx: number, y: number, name: 'up' | 'gate' | 'down', a: number) {
  const indexWidth = {up: 23, gate: 37, down: 47}[name];
  const left = cx - (40 + indexWidth + 24 + 78) / 2;
  ink(g, 'W', left, y, 36, a, P.white, 'left');
  ink(g, name, left + 40, y + 13, 20, a, P.white, 'left');
  ink(g, name === 'down' ? '[F, D]' : '[D, F]', left + 40 + indexWidth + 24, y, 30, a, P.white, 'left');
}

export function projections(g: Stage, b: Clock) {
  const matrices = on(b, 'weights'), rows = on(b, 'rows'), active = on(b, 'independent');
  ink(g, '三张共享前馈权重 · Up, Gate & Down MatMuls', 226, 129, 34,
    mix(.52, 1, matrices) * until(b, 'total'), P.white, 'left');
  ink(g, 'Gated MLP', 226, 129, 34, on(b, 'total'), P.white, 'left');
  const y0 = 340, pitch = 41, x0 = 241;
  ink(g, 'X [BT, D]', x0 + 86, 279, 35);
  const split = between(b, 'rows', 'independent'), product = between(b, 'multiply', 'each');
  for (let r = 0; r < 4; r++) {
    const y = y0 + r * pitch;
    tensor(g, [x0, y, 167, 28], 1, 4, P.gold, mix(.42, 1, rows));
    packet(g, [[x0 + 8, y + 14], [402, y + 14]], ease(1.35 * split - r * .085), P.gold, rows);
  }
  // Fork the tensor, not the token index. Each branch visibly receives the
  // same four intact rows; there are no wires between different token rows.
  g.path([[417, 340], [431, 340], [431, 491], [417, 491]], P.gold, 1.8, 1);
  for (const [i, dest] of [290, 585].entries()) {
    const path: Point[] = [[431, 416], [457, 416], [510, dest]];
    const a = on(b, i ? 'gate' : 'up');
    flow(g, path, P.gold, mix(.35, 1, a), split);
    tensor(g, [511, dest - 32, 32, 64], 4, 1, P.gold, mix(.34, 1, a));
    g.line([544, dest, 572, dest], P.gold, 2, a, true);
  }
  for (const [i, y] of [245, 540].entries()) {
    const a = on(b, i ? 'gate' : 'up');
    weightName(g, 692, y - 51, i ? 'gate' : 'up', a);
    tensor(g, [580, y, 224, 90], 4, 8, P.green, mix(.30, 1, a));
    ink(g, '2BTDF FLOPs', 692, y + 128, 28, on(b, 'each'), P.lightCyan);
  }
  // The Hadamard product is row-wise; the down projection sees only gated rows.
  const gate = on(b, 'gate');
  flow(g, [[804, 290], [869, 290], [958, 354]], P.green, on(b, 'up'), product);
  g.line([804, 585, 848, 585], P.green, 2, gate);
  glass(g, [848, 555, 116, 60], P.green, gate);
  ink(g, 'gate', 906, 585, 25, gate);
  flow(g, [[964, 585], [987, 585], [987, 503], [958, 472]], P.green, gate, product);
  g.path([[958, 354], [1010, 413], [958, 472], [906, 413], [958, 354]], P.green, 2.4, gate, true);
  ink(g, '⊙', 958, 413, 35, gate);
  g.line([1011, 413, 1072, 413], P.green, 2.4, matrices, true, true);
  const down = on(b, 'down');
  tensor(g, [1090, 342, 145, 142], 8, 4, P.green, mix(.3, 1, down));
  weightName(g, 1162, 284, 'down', down);
  ink(g, '2BTDF FLOPs', 1162, 529, 28, on(b, 'each'), P.lightCyan);
  g.line([1249, 413, 1331, 413], P.green, 2.4, down, true, true);
  const sum = on(b, 'total');
  glass(g, [1351, 322, 337, 184], P.gold, mix(.40, 1, sum));
  ink(g, 'Total MLP Compute', 1519, 363, 27, on(b, 'gated'));
  ink(g, '6 B T D F', 1519, 428, 46, sum, P.gold);
  ink(g, 'FLOPs', 1519, 473, 23, sum);
  g.path([[x0, 532], [x0, 552], [408, 552], [408, 532]], P.gold, 1.9, rows, true);
  tensor(g, [241, 600, 122, 74], 2, 2, P.gold, on(b, 'tokens'));
  ink(g, 'B × T', 445, 637, 33, on(b, 'batch'), P.gold);
  ink(g, '词元间完全独立 · Independent Token Rows', 226, 724, 28, active, P.white, 'left');
  bracket(g, 1090, 1688, 661, P.gold, sum);
  ink(g, '前馈总算力 6BTDF · Total: 6 B T D F FLOPs', 1688, 724, 29, sum, P.white, 'right');
  const sweep = between(b, 'scale', 'speechEnd');
  packet(g, [[1011, 413], [1072, 413]], sweep, P.gold, sum);
}

const receipts = [
  {label: '输入输出 4BTD 流量 · In/Out: 4 B T D Bytes', color: P.cyan,
    items: ['X', 'Y'], cues: ['input', 'output'], unit: '2BTD', total: '4BTD', sum: 'ioBytes'},
  {label: '中间激活写回账本 · Intermediates: 4 B T F', color: P.purple,
    items: ['Up', 'Gate'], cues: ['up', 'gate'], unit: '2BTF', total: '4BTF', sum: 'activationBytes'},
  {label: '3 权重矩阵 6DF · Weights: 6 D F Bytes', color: P.green,
    items: ['Up', 'Gate', 'Down'], cues: ['fetch', 'fetch', 'fetch'], unit: '2DF', total: '6DF', sum: 'weightBytes'},
];

export function byteLedger(g: Stage, b: Clock) {
  ink(g, 'BF16', 233, 133, 42, on(b, 'precision'), P.gold, 'left');
  ink(g, 'HBM transfer ledger', 390, 134, 37, 1, P.white, 'left');
  for (const [i, row] of receipts.entries()) {
    const top = 223 + 190 * i, x = 237, w = 681, n = row.items.length;
    const name = on(b, row.cues[0]), sum = on(b, row.sum);
    ink(g, row.label, x, top - 28, 27, name * (i ? 1 : until(b, 'fetch')), P.white, 'left');
    if (!i) ink(g, 'In/Out: 4 B T D Bytes', x, top - 28, 27, on(b, 'fetch'), P.white, 'left');
    for (const [j, item] of row.items.entries()) {
      const left = x + j * w / n, reveal = on(b, row.cues[j]), step = w / n - 12;
      g.rect([left, top + 23, step, 29], row.color, 1.4, .63, true);
      g.data([left, top + 23, step * reveal, 29], row.color, .86 * reveal);
      // Each receipt is one BF16 tensor. These partitions count transfers
      // within a category; lengths in separate rows are not a common byte scale.
      const dir = i === 1 || (i === 0 && j === 1) ? 'out' : 'in';
      ink(g, item + '  ' + row.unit + '  ' + dir, left + step / 2, top + 89, 24, reveal);
    }
    g.line([x, top + 125, x + (w - 12) * sum, top + 125], row.color, 2, sum);
  }
  // The ascending and descending paths have different endpoints on the two banks.
  for (const [i, name] of ['HBM', 'SRAM'].entries()) {
    const x = i ? 1503 : 1031, color = i ? P.gold : P.blue, a = on(b, i ? 'sram' : 'hbm');
    glass(g, [x, 172, 180, 121], color, mix(.42, 1, a));
    ink(g, name, x + 90, 212, 32, a);
    tensor(g, [x + 28, 251, 124, 18], 1, i ? 4 : 8, color, a);
  }
  for (const [i, row] of receipts.entries()) {
    const y = 196 + 36 * i, reverse = i === 1, a = on(b, row.cues[0]);
    const start = reverse ? 1481 : 1233, end = reverse ? 1233 : 1481;
    g.line([start, y, end, y], row.color, 2, mix(.25, 1, a), true, true);
    packet(g, [[start, y], [end, y]], between(b, row.cues[0], row.sum), row.color, a);
    if (i === 0) {
      g.line([1481, y + 10, 1233, y + 10], row.color, 1.5, on(b, 'output'), true);
    }
  }
  const calc = on(b, 'compute'), fraction = on(b, 'fraction');
  ink(g, 'MLP', 1051, 404, 43, calc, P.white, 'left');
  ink(g, 'FLOPs / byte', 1680, 404, 29, fraction, P.white, 'right');
  const left = 1117, right = 1680;
  ink(g, 'I =', 1060, 567, 42, fraction);
  ink(g, '6 B T D F', 1398, 509, 50, on(b, 'numerator'), P.gold);
  g.line([left, 567, mix(left, right, fraction), 567], P.white, 2.3, fraction, false, true);
  for (const [i, row] of receipts.entries()) {
    ink(g, row.total, [1191, 1401, 1615][i], 627, 36, on(b, ['ioTerm', 'activationTerm', 'weightTerm'][i]), row.color);
    if (i) ink(g, '+', i === 1 ? 1296 : 1513, 627, 32, on(b, i === 1 ? 'activationTerm' : 'weightTerm'));
  }
}

export function weightLimit(g: Stage, b: Clock) {
  const small = on(b, 'smaller'), dominant = between(b, 'mass', 'swamp');
  ink(g, 'BT ≪ D, F', 226, 162, 48, small, P.gold, 'left');
  ink(g, '大权重项主导分母 · 6DF Swamps Activations', 226, 246, 29,
    on(b, 'weights') * until(b, 'users'), P.white, 'left');
  ink(g, '4BTD + 4BTF  ≪  6DF', 226, 246, 34, on(b, 'users'), P.white, 'left');
  const x = 228, w = 684, top = 313, h = 214;
  // Divide all three areas by 6DF. Their widths are then proportional to
  // 2BT/(3F), 2BT/(3D), 1. Increasing D and F contracts only the activations.
  const btOverF = mix(.58, .018, dominant), btOverD = mix(.86, .035, dominant);
  const parts = [2 * btOverF / 3, 2 * btOverD / 3, 1], total = parts.reduce((l, r) => l + r);
  let xx = x;
  for (const [i, part] of parts.entries()) {
    const width = w * part / total, c = receipts[i].color;
    tensor(g, [xx, top, width, h], i === 2 ? 3 : 2, 1, c, i === 2 ? 1 : mix(1, .21, dominant));
    xx += width;
  }
  bracket(g, x, x + w, top - 17, P.white);
  for (const [i, row] of receipts.entries()) {
    const key = x + 239 * i;
    g.data([key, 590, 27, 17], row.color, .86);
    ink(g, row.total, key + 46, 598, 28, 1, P.white, 'left');
  }
  bracket(g, x, x + w, 650, P.white);
  ink(g, '4BTD + 4BTF + 6DF', x, 708, 37, until(b, 'divide'), P.white, 'left');
  ink(g, '4BTD + 4BTF + 6DF  ≈  6DF', x, 708, 37, on(b, 'divide'), P.white, 'left');

  const users = on(b, 'users'), reuse = on(b, 'reuse');
  ink(g, '跨用户跨词元复用 · Shared Across Users', 1677, 162, 29, users, P.white, 'right');
  const centers = [1094, 1268, 1442, 1616], wBox: Bounds = [1201, 381, 315, 80];
  for (const [r, cx] of centers.entries()) {
    tensor(g, [cx - 65, 231, 130, 35], 1, 4, P.gold, mix(.48, 1, on(b, 'active')));
    const dest = 1241 + r * 78;
    const path: Point[] = [[cx, 267], [cx, 294], [dest, 341], [dest, wBox[1]]];
    flow(g, path, P.green, mix(.38, 1, users), ease(1.4 * between(b, 'users', 'reuse') - .12 * r));
  }
  tensor(g, wBox, 3, 7, P.green, 1);
  ink(g, 'W', 1550, 420, 36, on(b, 'limit'), P.green, 'left');
  const divide = on(b, 'divide'), cancel = on(b, 'factor', 39), close = on(b, 'collapse', 52);
  const clear = ease(close / .44), shift = ease((close - .46) / .54);
  const bar = 628, numerator = 568, denominator = 686, factors = divide * (1 - cancel);
  ink(g, 'I ≈', mix(1123, 1246, shift), bar, 46, on(b, 'swamp'));
  ink(g, '6DF', 1310, numerator, 40, (1 - cancel) * on(b, 'swamp'), P.green);
  ink(g, '6DF', 1345, denominator, 40, (1 - cancel) * on(b, 'swamp'), P.green);
  ink(g, '·', 1401, numerator, 36, (1 - cancel) * on(b, 'swamp'));
  for (const [cx, y] of [[1310, numerator], [1345, denominator]]) {
    g.rect([cx - 65, y - 36, 130, 72], P.gold, 1.8, factors + cancel * (1 - clear), true, true);
  }
  g.line([mix(1212, 1383, clear), bar, mix(1595, 1383, clear), bar], P.white, 2.2,
    on(b, 'swamp') * (1 - clear), false, true);
  ink(g, 'B · T', mix(1507, 1383, shift), mix(numerator, bar, shift), 51,
    on(b, 'swamp'), P.gold);
  const answer = on(b, 'product');
  ink(g, '前馈强度化简为 BT · I', 1206, 763, 28, answer, P.white, 'left');
  ink(g, 'MLP', 1505, 775, 20, answer, P.white, 'left');
  ink(g, '≈ B · T', 1570, 763, 28, answer, P.white, 'left');
  g.line([1201, 477, mix(1201, 1516, reuse), 477], P.green, 2.3, reuse);
}
