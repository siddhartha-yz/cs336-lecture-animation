import {Clock, Stage, P, anchor, between, brick, clamp, ease, math, measure, mix, on,
  signal, until, verticalMeasure, type XY} from './drawing';

const rowY = [351, 411, 514, 574];
const xCol = (d: number) => 327 + 79 * d;
const wCol = (h: number) => 888 + 81 * h;
const wRow = (d: number) => 339 + 56 * d;
const yCol = (h: number) => 1390 + 83 * h;

export function contractingDimension(g: Stage, b: Clock) {
  const vector = on(b, 'vector'), multiply = on(b, 'multiply');
  const dPair = on(b, 'width') * (1 - on(b, 'sum', 35));
  const sum = on(b, 'sum', 26), shared = on(b, 'share', 40);
  const step = 4 * between(b, 'both', 'sum');
  const keep = on(b, 'survive');
  const names = [
    ['X', 'X[B,T,D]', 485], ['W', 'W[D,H]', 969], ['Y', 'Y[B,T,H]', 1473],
  ] as const;
  names.forEach(([symbol, shape, x], i) => {
    const cue = i === 2 ? 'result' : 'shapes';
    math(g, symbol, x, 174, 49, until(b, cue));
    math(g, shape, x, 174, 44, on(b, cue));
  });

  // Flatten only the display of (b,t): the larger break separates batches in X and Y.
  rowY.forEach((y, r) => {
    const chosen = r === 1 ? 1 : r === 2 ? shared : 0;
    for (let d = 0; d < 5; d++) {
      const px = xCol(d);
      const hot = clamp(1 - Math.abs(d - step)) * dPair * chosen;
      brick(g, px, y, 69, 42, P.cyan, mix(.24, .96, (.35 * on(b, 'token') + .65 * vector) * chosen));
      brick(g, px, y, 69, 42, P.coral, hot);
    }
    for (let h = 0; h < 3; h++) {
      const px = yCol(h);
      g.rect([px - 34, y - 21, 68, 42], P.lightCyan, 1.4, .40, true);
      const value = h === 1 ? chosen * sum : 0;
      brick(g, px, y, 68, 42, P.gold, value);
    }
    const rowTrace = on(b, 'sequenceLabel') * chosen;
    g.line([xCol(4) + 37, y, xCol(4) + 68, y], P.cyan, 2, rowTrace, false, true);
    g.line([yCol(0) - 66, y, yCol(0) - 37, y], P.cyan, 2, rowTrace, false, true);
  });
  for (const top of [rowY[0] - 22, rowY[2] - 22]) {
    verticalMeasure(g, 251, top, top + 104, P.cyan, .8);
    verticalMeasure(g, 1317, top, top + 104, P.cyan, .8);
  }
  math(g, 'b₀', 205, 381, 28, on(b, 'sequence'), P.lightCyan);
  math(g, 'b₁', 205, 545, 28, on(b, 'sequence'), P.lightCyan);
  math(g, 'b, t', 1277, 287, 31, keep, P.lightCyan);

  for (let d = 0; d < 5; d++) {
    for (let h = 0; h < 3; h++) {
      const a = h === 1 ? mix(.24, .95, multiply) : .24;
      brick(g, wCol(h), wRow(d), 69, 41, P.blue, a);
      const hot = h === 1 ? clamp(1 - Math.abs(d - step)) * dPair : 0;
      brick(g, wCol(h), wRow(d), 69, 41, P.coral, hot);
    }
  }
  const head = on(b, 'head') * until(b, 'width');
  measure(g, wCol(0) - 34, wCol(2) + 34, 289, P.lightCyan, head, -9);
  math(g, 'H', wCol(1), 241, 34, head, P.lightCyan);
  math(g, '×', 749, 421, 45, multiply);
  g.line([1124, 411, 1228, 411], P.lightCyan, 2.5, multiply, true, true);
  const dims = on(b, 'matrix') * (1 - sum);
  measure(g, xCol(0) - 34, xCol(4) + 34, 289, P.coral, dims, -9);
  verticalMeasure(g, 810, wRow(0) - 20, wRow(4) + 20, P.coral, dims);
  math(g, 'D', 485, 241, 34, dims, P.coral);
  math(g, 'D', 765, 494, 34, dims, P.coral);
  measure(g, yCol(0) - 34, yCol(2) + 34, 289, P.lightCyan, on(b, 'outputHead'), -9);
  math(g, 'H', 1473, 241, 35, on(b, 'outputHead'), P.lightCyan);

  // A pair of coordinate cursors reads X[b,t,d] and W[d,h] in lockstep.
  const carry = between(b, 'read', 'shapes');
  const marker = [mix(1514, xCol(2), carry), mix(724, rowY[1] + 35, carry)];
  g.path([[marker[0] - 12, marker[1] + 14], [marker[0], marker[1]], [marker[0] + 12, marker[1] + 14]],
    P.gold, 3.6, until(b, 'vector'), true);
  const product = on(b, 'both') * (1 - sum);
  g.dot(xCol(step), rowY[1] - 37, 6, P.coral, product);
  g.dot(wCol(1) + 45, wRow(step), 6, P.coral, product);
  const busY = 679, bus: XY[] = [[wCol(1), 602], [wCol(1), busY], [yCol(1), busY], [yCol(1), 611]];
  g.path(bus, P.lightCyan, 2, mix(.35, .85, multiply), true, true);
  for (let d = 0; d < 5; d++) {
    const fill = ease((step - d + .28) / .28) * on(b, 'both');
    brick(g, 1136 + 42 * d, busY, 22, 14, P.gold, fill);
  }
  signal(g, bus, between(b, 'sum', 'survive'), P.gold);
  signal(g, bus, between(b, 'share', 'entries'), P.lightCyan);
  anchor(g, '收缩维 · Contracting dimension', 252, 765, on(b, 'width'), 'left', 34);
  math(g, 'y[b,t,h] =', 1142, 774, 35, sum, P.white, 'right');
  math(g, 'Σ', 1175, 774, 43, sum);
  math(g, 'd', 1175, 816, 24, sum, P.coral);
  math(g, 'x[b,t,d] w[d,h]', 1208, 774, 35, sum, P.white, 'left');
}

const batchNames = ['b₀', 'b₁', 'b₂'];
const pairY = [295, 465, 635];
export function batchDimension(g: Stage, b: Clock) {
  const batch = on(b, 'batch'), dot = on(b, 'dot'), result = on(b, 'survives');
  const project = on(b, 'project'), attention = on(b, 'attention');
  const firstPass = between(b, 'dot', 'survives'), secondPass = between(b, 'paired', 'different');
  const queryPass = between(b, 'query', 'match'), keyPass = between(b, 'match', 'own');
  math(g, 'Q', 491, 163, 49, on(b, 'queries'));
  math(g, 'K', 944, 163, 49, on(b, 'keys'));
  math(g, 'u', 491, 163, 49, until(b, 'queries'));
  math(g, 'v', 944, 163, 49, until(b, 'keys'));
  math(g, 'u · v', 1491, 163, 43, until(b, 'queries'));
  math(g, 'Q Kᵀ', 1491, 163, 43, on(b, 'keys'));
  pairY.forEach((settledY, r) => {
    const y = mix([rowY[0], rowY[1], rowY[3]][r], settledY, between(b, 'start', 'both'));
    const otherBatch = on(b, 'different') * until(b, 'project');
    const rest = mix(.74, .18, on(b, 'separate'));
    const a = r === 1 ? mix(1, .18, otherBatch) : r === 2 ? mix(rest, 1, otherBatch) : rest;
    const index = batchNames[r];
    math(g, index, 266, y, 33, a * batch, P.lightCyan);
    math(g, index, 741, y, 33, a * batch, P.lightCyan);
    const start = 305, mid = 780, width = 326, n = 5;
    for (let c = 0; c < n; c++) {
      const off = (c + .5) * width / n;
      brick(g, start + off, y, width / n - 8, 57, P.cyan, a);
      brick(g, mid + off, y, width / n - 8, 57, P.blue, a);
      const sel = ease(1 - Math.abs(c - 4 * firstPass)) * dot * (1 - result);
      brick(g, start + off, y, width / n - 8, 57, P.gold, sel * a);
      brick(g, mid + off, y, width / n - 8, 57, P.gold, sel * a);
    }
    const lineY = y + 51;
    // These are disjoint per-batch wires. Even the return trip stays inside the same band.
    const route: XY[] = [[start + 14, y + 30], [start + 14, lineY], [mid + width - 15, lineY], [mid + width - 15, y + 30]];
    g.path(route, P.lightCyan, 2, a * .8, true, r === 2);
    signal(g, route, firstPass, P.gold, a);
    signal(g, route, 1 - secondPass, P.gold, a);
    if (r === 2) signal(g, route, between(b, 'different', 'project'), P.gold, a);
    signal(g, route, queryPass, P.gold, a);
    signal(g, route, 1 - keyPass, P.gold, a);
    g.line([mid + width + 24, y, 1332, y], P.cyan, 2, mix(.23, a, result), true, true);
    g.glass([1360, y - 39, 255, 78], P.blue, a);
    math(g, 'z[' + index + ']', 1487, y, 35, a * result * until(b, 'attention'));
    math(g, 'A[' + index + ']', 1487, y, 35, a * attention);
  });
  anchor(g, '配对维 · Batch dimension', 305, 780, on(b, 'both') * until(b, 'project'), 'left', 36);
  // V is another projection of X. Only Q and K feed the score wires above.
  const projection = project * until(b, 'query');
  math(g, 'X →', 356, 780, 39, projection, P.white);
  math(g, 'Q', 450, 780, 39, on(b, 'queries') * projection, P.gold);
  math(g, 'K', 535, 780, 39, on(b, 'keys') * projection, P.lightCyan);
  math(g, 'V', 620, 780, 39, on(b, 'values') * projection, P.lightCyan);
  math(g, 'A[b] = Q[b] K[b]ᵀ', 1250, 780, 41, attention, P.white);
  const select = on(b, 'other');
  verticalMeasure(g, 1680, pairY[1] - 39, pairY[1] + 39, P.gold, select);
  g.path([[1130, pairY[2] - 18], [1130, pairY[2] + 18]], P.coral, 3.5, select, true);
}
