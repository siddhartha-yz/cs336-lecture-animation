import {type Painter, type Stage, type Point, P, between, bracket, ease, math, mix, on, packet, term} from './ink';

const x = (position: number) => 330 + 61 * position;
const columns = 16, windowSize = 4;
const inRange = (i: number, first: number, last: number) => ease(i - first + 1) * ease(last - i + 1);

function positionAxis(g: Stage, y: number, a = 1) {
  g.line([x(-.55), y, x(columns - .15), y], P.axis, 2, a, true, true);
  for (let i = 0; i < columns; i++)
    g.line([x(i), y, x(i), y + 8], P.axis, 1.4, a);
  math(g, 'position', x(columns - .15), y + 46, 28, a, P.white, 'right');
}

export const slidingWindow: Painter = (g, b) => {
  const define = on(b, 'window', 42);
  const full = between(b, 'window', 'full'), advance = between(b, 'newToken', 'cache');
  const cursor = 2 + full + 10 * advance;
  const first = Math.max(0, cursor - windowSize + 1);
  const reach = on(b, 'effective', 47);
  const hop2 = between(b, 'wider', 'travel'), hop3 = between(b, 'travel', 'layer');
  const direct = on(b, 'direct', 42);
  const y = (depth: number) => 690 - 155 * depth;

  term(g, '滑动窗口', 'Sliding window', 226, 103, 1 - on(b, 'effective', 26));
  term(g, '有效范围', 'Receptive field', 226, 103, on(b, 'effective', 32, 28));
  positionAxis(g, 761);
  for (let depth = 0; depth <= 3; depth++) {
    const row = y(depth);
    math(g, ['h₀', 'h₁', 'h₂', 'qₜ'][depth], 269, row, 32, 1, depth === 3 ? P.gold : P.white, 'right');
    const hops = 3 - depth;
    const span = hops === 3 ? hop3 : hops === 2 ? hop2 : 1;
    const earliest = Math.max(0, cursor - hops * (windowSize - 1));
    for (let i = 0; i < columns; i++) {
      const seen = ease(cursor - i + 1);
      const local = inRange(i, first, cursor) * (depth === 2 ? 1 : .38);
      const cone = inRange(i, earliest, cursor) * span;
      const strength = mix(mix(.24, .9, local), mix(.18, .87, cone), reach);
      // Faint ticks are positions in the lattice, not resident data.
      g.line([x(i), row - 19, x(i), row + 19], P.axis, 1.2, .52, false, true);
      if (depth < 3) {
        g.data([x(i) - 18, row - 15, 36, 12], P.cyan, strength * seen);
        g.data([x(i) - 18, row + 3, 36, 12], P.lightCyan, strength * seen);
      } else {
        g.dot(x(i), row, 5, P.gold, .22 * seen, true);
      }
    }
  }

  const wy = y(2);
  g.rect([x(first) - 26, wy - 30, x(cursor) - x(first) + 52, 60],
    P.gold, 2.5, define * mix(1, .32, reach), true);
  const exchange = on(b, 'newToken', 24) * (1 - on(b, 'cache', 35));
  g.line([x(first) - 26, wy - 30, x(first) - 26, wy + 30], P.coral, 4, exchange, false, true);
  g.line([x(cursor) + 26, wy - 30, x(cursor) + 26, wy + 30], P.gold, 4, exchange, false, true);
  bracket(g, x(first) - 25, x(cursor) + 25, wy + 56, P.gold, define * (1 - reach));
  math(g, 'w', (x(first) + x(cursor)) / 2, wy + 98, 30, define * (1 - reach), P.gold);
  g.dot(x(cursor), y(3), 10, P.gold, 1, true);
  for (let hop = 0; hop < 3; hop++) {
    const start = Math.max(0, cursor - hop * (windowSize - 1));
    const end = Math.max(0, start - windowSize + 1);
    const amount = [define, hop2, hop3][hop], sy = y(3 - hop), ey = y(2 - hop);
    const destX = mix(x(start), x(end), amount), destY = mix(sy + 18, ey - 24, amount);
    const path: Point[] = [[x(start), sy + 18], [destX, destY]];
    g.path(path, P.gold, 2.6, amount, true);
    g.dot(x(end), ey, 7, P.gold, amount * reach, true);
    packet(g, path, [between(b, 'query', 'current'), hop2, hop3][hop], P.white);
  }
  // The distant input remains one end of a three-edge path.
  const reachLeft = x(Math.max(0, cursor - 3 * (windowSize - 1)));
  bracket(g, reachLeft - 20, x(cursor) + 20, y(0) + 34, P.cyan, hop3);
  const localInk = 1 - on(b, 'effective', 26);
  math(g, 'KV positions', 1498, 340, 32, localInk);
  math(g, 'min(S, w)', 1498, 427, 45, localInk, P.lightCyan);
  for (let j = 0; j < windowSize; j++) {
    g.data([1386 + j * 58, 502, 48, 44], P.cyan, localInk * (.18 + .72 * ease(cursor - j + 1)));
  }
  const rangeLabel = on(b, 'effective', 32, 26);
  math(g, '1 + L(w − 1)', 1510, 411, 41, rangeLabel, P.gold);
  math(g, 'L layers', 1510, 502, 31, rangeLabel, P.white);
  math(g, 'max hop = w − 1', 1510, 571, 29, direct, P.lightCyan);
};

function attentionMask(g: Stage, top: number, dy: number, height: number, extraTime: number,
  stride: number, local: number, remote: number, remove: number, global: number, a: number) {
  if (a <= 0) return;
  for (let row = 0; row < 6; row++) {
    const current = 8 + row + extraTime;
    for (let i = 0; i < columns; i++) {
      const causal = ease(current - i + 1);
      const band = inRange(i, current - windowSize + 1, current);
      // The spaced mask is sampled at the discrete positions of each query.
      const spaced = (8 + row - i) % 3 === 0 ? 1 : 0;
      const sparse = mix(band, spaced, stride);
      const pattern = mix(sparse, band, local);
      const far = i === 1 || i === 4;
      const shared = far ? remote * (i === 1 ? 1 - remove : 1) : 0;
      const weight = mix(pattern, 1, global);
      const ink = a * causal * mix(.15, .89, weight);
      const cell: [number, number, number, number] = [x(i) - 20, top + row * dy, 40, height];
      g.data(cell, P.cyan, ink);
      if (shared > 0) g.data(cell, P.purple, .89 * shared * a * causal);
    }
  }
}

export const masksAndLayers: Painter = (g, b) => {
  const split = between(b, 'compromise', 'localLayer');
  const sparse = between(b, 'space', 'apart'), local = on(b, 'local', 38);
  const different = on(b, 'interleave', 48);
  const remote = on(b, 'farPoint', 55) * (1 - different);
  const global = between(b, 'globalLayer', 'history');
  const more = between(b, 'cache', 'memory');
  const t = 2 * more;
  term(g, '滑动窗口', 'Sliding window', 226, 103, 1 - on(b, 'space', 25));
  term(g, '稀疏连接', 'Sparse positions', 226, 103, on(b, 'space', 32, 26) * (1 - on(b, 'compromise', 26)));
  term(g, '局部层', 'Local layer', 226, 103, on(b, 'compromise', 32, 27));

  const dy = mix(75, 31, split), h = mix(51, 21, split);
  attentionMask(g, 227, dy, h, t, sparse * (1 - different), local, remote,
    on(b, 'remove', 60), 0, 1);
  const lost = on(b, 'matters', 28) * (1 - on(b, 'compromise', 32));
  g.rect([x(1) - 22, 227 + 5 * dy - 2, 44, h + 4], P.coral, 2.1, lost, true, true);
  math(g, 'qₜ', 267, 227 + h / 2, 28, 1, P.gold, 'right');
  math(g, 'qₜ₊₅', 267, 227 + 5 * dy + h / 2, 28, 1, P.gold, 'right');
  positionAxis(g, 764);

  // Two example layer slices, on the same position axis, with no assumed layer ratio.
  attentionMask(g, 518, 31, 21, t, 0, 1, 0, 0, global, different);
  term(g, '全局层', 'Global layer', 226, 462, different * ease((split - .91) / .09), 31);
  math(g, 'qₜ', 267, 529, 28, different, P.gold, 'right');
  math(g, 'qₜ₊₅', 267, 685, 28, different, P.gold, 'right');

  const cacheLeft = 1405, unit = 19.3;
  math(g, 'KV positions', cacheLeft, 232, 31, different, P.white, 'left');
  math(g, 'min(S, w)', cacheLeft, 302, 36, different, P.lightCyan, 'left');
  math(g, 'S', cacheLeft, 565, 37, different, P.purple, 'left');
  for (let j = 0; j < 16; j++) {
    if (j < windowSize) g.data([cacheLeft + j * unit, 350, unit - 2, 38], P.cyan, .9 * different);
    const available = ease(14 + t - j);
    g.data([cacheLeft + j * unit, 620, unit - 2, 38], P.purple, available * global * .9);
  }
};
