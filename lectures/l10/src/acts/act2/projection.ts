import {Clock, Stage, P, before, between, ease, fraction, hBracket, math, mix,
  on, packet, term, tile, vBracket, type Bounds, type Point} from './ink';

// X is opened like a book to the left of its D edge. A vertical strip is one
// example X[i, :]. A vertical strip of W is W[:, j], in the same D coordinates.
const pitch = 52, batchCount = 3, depthCount = 6, featureCount = 5;
const batch = batchCount * pitch, depth = depthCount * pitch, features = featureCount * pitch;
const xEdge = 498, wEdge = 685, top = 285, yLeft = 1332, yTop = 359;
const example = 1, feature = 2;
const operands: Bounds[] = [
  [xEdge - batch, top, batch, depth], [wEdge, top, features, depth],
  [yLeft, yTop, features, batch],
];
const tensorColors = [P.cyan, P.lightCyan, P.green] as const;

type Product = {
  openX: number; openW: number; selectX: number; selectW: number;
  output: number; scan?: number; scanAlpha?: number; dimY?: number;
};
function matrices(g: Stage, p: Product) {
  operands.forEach(box => g.rect(box, P.lightCyan, 1.4, .22, true));
  for (let d = 0; d < depthCount; d++) {
    const y = top + d * pitch;
    for (let i = 0; i < batchCount; i++) {
      const active = i === example;
      const a = active ? 1 : mix(.67, .18, p.selectX);
      const left = xEdge - (i + 1) * pitch * p.openX;
      tile(g, [left + 2, y + 2, (pitch - 4) * p.openX, pitch - 4], P.cyan, p.openX * a);
    }
    for (let j = 0; j < featureCount; j++) {
      const a = j === feature ? 1 : mix(.67, .18, p.selectW);
      tile(g, [wEdge + (j * pitch + 2) * p.openW, y + 2, (pitch - 4) * p.openW, pitch - 4],
        P.lightCyan, p.openW * a);
    }
  }
  const xx = xEdge - (example + .5) * pitch;
  const wx = wEdge + (feature + .5) * pitch;
  g.rect([xx - pitch / 2, top, pitch, depth], P.gold, 2.5, p.selectX, true);
  g.rect([wx - pitch / 2, top, pitch, depth], P.gold, 2.5, p.selectW, true);
  // Compare exactly the same hidden coordinate in both vectors.
  if (p.scan !== undefined) {
    const sy = top + pitch / 2 + p.scan * (depth - pitch);
    for (const x of [xx, wx]) {
      g.line([x - pitch / 2 - 6, sy, x + pitch / 2 + 6, sy], P.gold, 4, p.scanAlpha);
      g.dot(x, sy, 6, P.gold, p.scanAlpha);
    }
  }
  vBracket(g, 590, top, top + depth, 10, P.lightCyan);
  math(g, 'D', 552, top + depth / 2, 37, P.lightCyan);
  hBracket(g, xEdge - batch, xEdge, top - 30, 10, P.cyan, .3 + .7 * p.openX);
  hBracket(g, wEdge, wEdge + features, top - 30, 10, P.lightCyan, .3 + .7 * p.openW);
  math(g, 'B', xEdge - batch / 2, top - 72, 34, P.cyan);
  math(g, 'F', wEdge + features / 2, top - 72, 34, P.lightCyan);

  for (let i = 0; i < batchCount; i++) {
    for (let j = 0; j < featureCount; j++) {
      const box: Bounds = [yLeft + j * pitch + 2, yTop + i * pitch + 2, pitch - 4, pitch - 4];
      g.rect(box, P.green, 1.3, .36, true);
      tile(g, box, P.green, p.output * (p.dimY ?? .18));
    }
  }
  const cx = yLeft + (feature + .5) * pitch, cy = yTop + (example + .5) * pitch;
  g.line([yLeft - 51, cy, cx - 16, cy], P.green, 2, p.output);
  g.line([cx, yTop - 46, cx, cy - 16], P.green, 2, p.output);
  g.dot(cx, cy, 10, P.gold, p.output, true);
  math(g, 'X[i, :]', xEdge - batch / 2, 652, 30, P.cyan, p.selectX);
  math(g, 'W[:, j]', wEdge + features / 2, 652, 30, P.lightCyan, p.selectW);
  math(g, 'Y[i, j]', yLeft + features / 2, 567, 33, P.green, p.output);
}

const busY = 748;
function memoryBus(g: Stage, a: number) {
  g.line([228, busY, 1692, busY], P.lightCyan, 2.6, a, false, true);
  g.line([228, busY + 9, 1692, busY + 9], P.lightCyan, 1, .4 * a);
  math(g, 'HBM', 230, busY + 46, 31, P.lightCyan, a, 'left');
}

export function oneWeightMatrix(g: Stage, b: Clock) {
  const x = on(b, 'input', 52), w = on(b, 'weight', 59);
  const row = on(b, 'row'), col = on(b, 'columnW'), y = on(b, 'produces', 37);
  const both = on(b, 'multiply');
  matrices(g, {openX: x, openW: w, selectX: row, selectW: col, output: y,
    scan: between(b, 'multiply', 'produces'), scanAlpha: both * (1 - y)});
  term(g, '输入', 'Input', 244, 125, x, x);
  term(g, '权重', 'Weights', 681, 125, w, w);
  math(g, 'X[B, D]  W[D, F]', 244, 125, 41, P.white, before(b, 'input', 37), 'left');
  // Take one sequence slice before opening the B and F axes of the projection.
  const slice = between(b, 'leave', 'sequence'), slicing = before(b, 'input', 38);
  for (let s = 0; s < 5; s++) {
    const ink = s === 2 ? .88 : mix(.62, .18, slice);
    tile(g, [329 + 41 * s, 659, 35, 24], P.cyan, slicing * ink);
  }
  math(g, 'S', 286, 671, 34, P.cyan, slicing);
  g.rect([mix(326, 408, slice), 655, 41, 32], P.gold, 2.5, on(b, 'projection') * slicing, true);
  math(g, 'X[:, s, :]', 423, 732, 32, P.white, slice * slicing);
  math(g, 'X[B, D]', 420, 652, 31, P.cyan, before(b, 'row') * x);
  math(g, 'W[D, F]', 820, 652, 31, P.lightCyan, before(b, 'columnW') * w);
  math(g, 'Y[B, F]', 1462, 214, 48, P.white, y);
  const out = on(b, 'vector', 32);
  g.rect([yLeft, yTop + example * pitch, features, pitch], P.green, 2.5, out, true);
  g.line([1010, 439, 1244, 439], P.gold, 2.5, both, true, true);
  math(g, 'Σ', 1125, 373, 52, P.gold, both);
  math(g, 'FLOPs', 1125, 583, 35, P.gold, on(b, 'arithmetic'));
  memoryBus(g, on(b, 'bytes'));
  const cross = between(b, 'cross', 'memory');
  g.line([1462, 630, 1462, busY - 8], P.green, 2, on(b, 'cross'), true, true);
  packet(g, [1462, 630], [1462, busY - 8], cross, P.green);
}

export function multiplyAddAndWrite(g: Stage, b: Clock) {
  const sweep = between(b, 'dot', 'twoOps'), traffic = on(b, 'traffic', 50);
  const readX = on(b, 'readX'), readW = on(b, 'readW'), write = on(b, 'write');
  matrices(g, {openX: 1, openW: 1, selectX: 1 - .80 * readX, selectW: 1 - .80 * readW,
    output: 1, dimY: mix(.18, .92, write), scan: sweep,
    scanAlpha: on(b, 'dot') * (1 - on(b, 'twice', 44))});
  math(g, 'X[B, D]', 420, 130, 39, P.cyan, before(b, 'traffic'));
  math(g, 'W[D, F]', 815, 130, 39, P.lightCyan, before(b, 'traffic'));
  term(g, '读出', 'Read', 245, 130, traffic, traffic);
  term(g, '写回', 'Write', 1275, 130, write, write);
  const two = on(b, 'twoOps'), sum = on(b, 'twice', 30);
  math(g, '×', 1056, 410, 49, P.gold, on(b, 'multiply') * (1 - sum));
  math(g, '+', 1150, 410, 49, P.gold, on(b, 'add') * (1 - sum));
  math(g, '2 FLOPs', 1105, 498, 33, P.gold, two * (1 - sum));
  for (const [i, cue] of ['twice', 'batch', 'widthD', 'widthF'].entries())
    math(g, '2BDF'[i], 1363 + i * 66, 244, 60, P.gold, on(b, cue));
  memoryBus(g, .28 + .72 * traffic);
  math(g, 'BF16', 799, 799, 34, P.white, on(b, 'sixteen'));
  math(g, '2 byte', 1024, 799, 34, P.lightCyan, on(b, 'bytes'));
  // The bus is common to all three transfers. Only Y travels towards it.
  const ports = [
    {x: xEdge - batch + 16, a: readX, name: '2BD', t: between(b, 'readX', 'readW')},
    {x: wEdge + features - 20, a: readW, name: '2DF', t: between(b, 'readW', 'write')},
  ];
  ports.forEach((p, i) => {
    const from: Point = [p.x, busY - 6], to: Point = [p.x, top + depth + 6];
    g.line([...from, ...to], tensorColors[i], 3, p.a, true, true);
    packet(g, from, to, p.t, tensorColors[i], p.a);
    math(g, p.name, p.x + (i ? 37 : -37), 698, 35, tensorColors[i], p.a, i ? 'left' : 'right');
  });
  const portY: Point = [1582, yTop + batch + 7], destY: Point = [1582, busY - 6];
  g.line([...portY, ...destY], P.green, 3, write, true, true);
  packet(g, portY, destY, between(b, 'write', 'last'), P.green, write);
  math(g, '2BF', 1546, 698, 35, P.green, write, 'right');
  const tail = on(b, 'answer');
  g.rect([yLeft - 3, yTop - 3, features + 6, batch + 6], P.green, 2.5, tail, true);
}

function areaPieces(g: Stage, boxes: Bounds[], a = 1) {
  boxes.forEach((box, i) => tile(g, box, tensorColors[i], a));
}
function morphBox(from: Bounds, to: Bounds, t: number): Bounds {
  return [mix(from[0], to[0], t), mix(from[1], to[1], t),
    mix(from[2], to[2], t), mix(from[3], to[3], t)];
}

export function threeRectanglesOneRatio(g: Stage, b: Clock) {
  const move = between(b, 'divide', 'factor'), cancel = on(b, 'cancel', 32);
  const square = between(b, 'all', 'same'), thin = between(b, 'thin', 'areas');
  const B = mix(mix(batch, 177, square), 46, thin);
  const D = mix(mix(depth, 177, square), 259, thin);
  const F = mix(mix(features, 177, square), 259, thin);
  const center = 637, gap = 67, originW = center - F / 2;
  const areas = [[originW - gap - B, B, D], [originW, F, D], [originW + F + gap, F, B]];
  const boxes = areas.map(([left, w, h], i) => {
    const dest: Bounds = [left, 704 - h, w, h];
    return morphBox(operands[i], dest, move);
  });
  areaPieces(g, boxes);
  const letters = [['B', 'D'], ['F', 'D'], ['F', 'B']];
  boxes.forEach(([x, y, w, h], i) => {
    const [horizontal, vertical] = letters[i];
    hBracket(g, x, x + w, y + h + 15, -7, tensorColors[i], move);
    math(g, horizontal, x + w / 2, y + h + 54, 28, tensorColors[i], move);
    math(g, vertical, x - 20, y + h / 2, 27, tensorColors[i], move, 'right');
  });
  const n = on(b, 'upstairs'), denominator = on(b, 'downstairs');
  term(g, '运算量', 'FLOPs', 231, 125, before(b, 'downstairs'), b.intro());
  term(g, '流量', 'Bytes', 231, 125, denominator, denominator);
  math(g, 'BDF', center, 266, 57, P.gold, n);
  const areaBar = mix(231, 345, move);
  g.line([207, areaBar, 1067, areaBar], P.white, 2, 1, false, true);

  const cx = 1450, y = 411, ratio = on(b, 'bytes', 30);
  const general = ratio * before(b, 'quotient') + on(b, 'thin');
  math(g, 'I', 1139, y, 46, P.gold, ratio);
  math(g, '=', 1191, y, 39, P.white, ratio);
  g.line([1230, y, 1681, y], P.white, 2, general, false, true);
  math(g, 'BDF', mix(1322, 1398, cancel), y - 54, 46, P.white, general, 'left');
  math(g, '(BD + DF + BF)', mix(1322, 1292, cancel), y + 54, 43, P.white, general, 'left');
  for (const yy of [y - 54, y + 54])
    math(g, '2', 1261, yy, 46, P.gold, ratio * (1 - cancel));
  const equal = on(b, 'same') * before(b, 'thin');
  math(g, 'B = D = F = n', cx, 239, 41, P.lightCyan, equal);
  fraction(g, 'n', '3', cx, y, 150, 58, on(b, 'quotient', 18) * before(b, 'thin'), P.gold);
  math(g, 'FLOP / byte', cx, 613, 31, P.white, on(b, 'bytes'));
  g.rect(boxes[1], P.gold, 2.3, on(b, 'different'), true);
}

export function thinBatchLimit(g: Stage, b: Clock) {
  const widen = between(b, 'widths', 'almost'), limit = between(b, 'divide', 'limit');
  const c = 6 + 12 * widen + 12 * limit + 4 * between(b, 'limit', 'sameWeights');
  const fixed = 10, side = fixed * c, base = 566, mid = 700;
  term(g, '宽矩阵', 'Wide weights', 232, 125, before(b, 'adding'), b.intro());
  const reuse = on(b, 'adding');
  term(g, '复用', 'Reuse', 232, 125, reuse, reuse);
  math(g, 'D = F = cB', 704, 181, 40, P.lightCyan, on(b, 'widths'));
  // The B ruler and pixel scale stay fixed as both long dimensions grow.
  const boxes: Bounds[] = [
    [351, base - side, fixed, side], [mid - side / 2, base - side, side, side],
    [mid - side / 2, base + 29, side, fixed],
  ];
  areaPieces(g, boxes);
  hBracket(g, 351, 351 + fixed, base + 23, -7, P.cyan);
  math(g, 'B', 361, base + 61, 30, P.cyan);
  const f = c / (c + 2), barX = 229, barY = 711, barW = 699;
  const one = (1 - f) * barW / 2;
  tile(g, [barX, barY, one, 29], P.cyan);
  tile(g, [barX + one, barY, f * barW, 29], P.lightCyan);
  tile(g, [barX + barW - one, barY, one, 29], P.green);
  math(g, 'DF / (BD + DF + BF)', barX, 791, 30, P.white, on(b, 'weights'), 'left');
  math(g, (100 * f).toFixed(1) + '%', barX + barW, 789, 38, P.lightCyan, on(b, 'weights'), 'right');

  const x0 = 1093, x1 = 1698, y0 = 665, yB = 308;
  const u = on(b, 'memory', 28);
  const point = (v: number): Point => [mix(x0, x1, v / 36), mix(y0, yB, v / (v + 2))];
  const trace: Point[] = Array.from({length: 55}, (_, i) => point(c * i / 54));
  g.line([x0, y0, x1 + 14, y0], P.axis, 2, 1 - u, true, true);
  g.line([x0, y0, x0, yB - 57], P.axis, 2, 1 - u, true, true);
  math(g, 'B', x1, yB - 43, 34, P.gold, 1 - u);
  math(g, 'I', x0 - 39, yB - 51, 36, P.white, 1 - u);
  math(g, 'c', x1, y0 + 45, 33, P.white, 1 - u);
  g.path(trace, P.lightCyan, 4, 1 - u, true);
  const tip = point(c);
  g.dot(...tip, 8, P.gold, 1 - u, true);
  math(g, 'I = Bc / (c + 2)', 1390, 143, 48, P.white, on(b, 'divide'));
  math(g, 'I → B', 1390, 211, 42, P.gold, on(b, 'batchLimit'));
  // One load fans out to different examples. No extra copies of W are drawn.
  const share = on(b, 'sameWeights');
  for (let i = 0; i < 3; i++) {
    const y = 322 + 53 * i;
    g.path([[mid - side / 2 - 5, 375], [452, 375], [397, y], [371, y]], P.lightCyan, 1.9, share, true);
    g.dot(357, y, 6, P.purple, share);
  }
  const clear = before(b, 'memory', 33);
  for (const mark of g.items) mark.a *= clear;
  const railY = mix(yB, 714, u);
  g.line([mix(x0, 233, u), railY, mix(x1, 1687, u), railY], P.gold, 2.2, 1, false, true, true);
}
