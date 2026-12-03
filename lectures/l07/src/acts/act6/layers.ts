import {coastlines} from './coast';
import {Stage, P, ranks, label, term, bracket, appear, position, ease, mix, clamp, type Scene, type Ink, type Point} from './ink';

// A weight matrix keeps a square outline throughout the cut. Its two outer
// brackets enclose every column; the division travels in the inter-layer gap.
function matrix(g: Stage, cx: number, cy: number, side: number, color: Ink, layer: number, a: number, scan: number) {
  const x = cx - side / 2, y = cy - side / 2, tick = side * .08;
  g.glass([x, y, side, side], color, a);
  for (let j = 1; j < 5; j++) {
    const d = side * j / 5;
    g.line([x + d, y, x + d, y + side], color, 1.4, .55 * a);
    g.line([x, y + d, x + side, y + d], color, 1.4, .55 * a);
  }
  const light = ease(scan * 7) * ease((1 - scan) * 7);
  if (light > 0) {
    const sx = x + scan * side;
    g.line([sx, y + 2, sx, y + side - 2], P.gold, 3, light);
  }
  g.path([[x - 7 + tick, y - 7], [x - 7, y - 7], [x - 7, y + side + 7],
    [x - 7 + tick, y + side + 7]], color, 3, a, true);
  g.path([[x + side + 7 - tick, y - 7], [x + side + 7, y - 7], [x + side + 7, y + side + 7],
    [x + side + 7 - tick, y + side + 7]], color, 3, a, true);
  label(g, 'Layer ' + layer, cx, y + side + 44, side > 150 ? 33 : 26, P.white, a);
}

export const depth: Scene = (g, b) => {
  const split = appear(b, 'blocks', 112), right = appear(b, 'rank1');
  const centers = ranks.map(i => 503 + 305 * i + (i < 2 ? -1 : 1) * 73 * split);
  const run = position(b, [['whole', 0], ['allData', .47], ['four', 1]]);
  const second = position(b, [['line', 0], ['assembly', .78]]) + .22 * appear(b, 'assembly', 70, 0);
  term(g, '沿深度切分', 'Network depth', 204, 140, 53);
  label(g, '1024 × 1024', 1706, 144, 44, P.lightCyan, .44 + .56 * appear(b, 'matrix'), 'right');
  centers.forEach((x, i) => {
    const owner = i < 2 ? appear(b, 'rank0') : right;
    matrix(g, x, 468, 186, i < 2 ? P.cyan : P.green, i, .68 + .32 * owner,
      clamp((second > 0 ? second : run) * 4 - i));
    if (i < 3) g.line([x + 122, 468, centers[i + 1] - 122, 468], P.gold, 2.5,
      i === 1 ? .36 + .64 * appear(b, 'line') : .63, true);
  });
  bracket(g, centers[0] - 103, centers[3] + 103, 296, 24, P.lightCyan, 1 - split);
  label(g, '4 layers', 960, 250, 39, P.white, 1 - split);
  for (const r of [0, 1]) {
    const first = centers[2 * r], last = centers[2 * r + 1], color = r ? P.green : P.cyan;
    const a = .18 + .82 * split;
    bracket(g, first - 103, last + 103, 296, 24, color, a);
    label(g, 'Rank ' + r, (first + last) / 2, 250, 39, color, a);
  }
  const blade = appear(b, 'depth') * (1 - appear(b, 'allData', 52));
  label(g, 'PP', 960, 203, 29, P.purple, appear(b, 'pp') * blade);
  const edge = position(b, [['depth', 315], ['whole', 450], ['blocks', 607]], 315);
  g.line([960, 310, 960, 614], P.purple, 2, blade * .7, false, false, true);
  g.path([[938, edge - 10], [960, edge + 3], [982, edge - 10]], P.purple, 5, blade);
  const left = 252, end = 1674, lane = 723;
  g.line([left, lane, end, lane], P.lightCyan, 2.5, .75, true, true);
  term(g, '深度', 'Depth', left, lane - 43, 28, P.lightCyan);
  label(g, 'B × 1024', end, lane - 44, 31, P.gold, appear(b, 'whole'), 'right');
  for (const u of [run, second]) {
    const x = mix(left + 41, end - 41, u);
    const a = ease(u * 14) * ease((1 - u) * 14);
    g.glass([x - 34, lane - 16, 68, 32], P.gold, a);
    for (let j = 1; j < 4; j++) g.line([x - 33, lane - 16 + 8 * j, x + 33, lane - 16 + 8 * j], P.gold, 1.5, a);
  }
  label(g, '80 / 4 = 20 layers per stage', end, lane + 55, 33, P.white,
    appear(b, 'whole') * (1 - appear(b, 'allData')), 'right');
  label(g, 'L / W = 4 / 2 = 2', end, lane + 55, 33, P.white, appear(b, 'four'), 'right');
};

function collective(g: Stage, x: number, y: number, name: string, a: number) {
  const pts: Point[] = [[x - 27, y], [x, y - 18], [x + 27, y], [x, y + 18]];
  g.path([...pts, pts[0]], P.lightCyan, 2, a);
  for (const [px, py] of pts) g.dot(px, py, 4, P.cyan, a);
  label(g, name, x + 52, y, 26, P.lightCyan, a, 'left');
}

export const handoff: Scene = (g, b) => {
  const vanish = 1 - appear(b, 'vanish', 55), direct = appear(b, 'p2p', 42);
  term(g, '层间交接', 'Boundary handoff', 204, 140, 53);
  collective(g, 1195, 143, 'All-Reduce', Math.max(vanish, .30 * appear(b, 'reduce') * (1 - direct)));
  collective(g, 1486, 143, 'All-Gather', Math.max(vanish, .30 * appear(b, 'gather') * (1 - direct)));
  label(g, 'P2P', 1700, 143, 43, P.gold, direct, 'right');

  const centers = [349, 617, 1303, 1571];
  const local = position(b, [['layers', 0], ['incoming', 1], ['compute', 1.3], ['handoff', 2]]);
  const finish = appear(b, 'next', 70, -6);
  centers.forEach((x, i) => matrix(g, x, 451, 138, i < 2 ? P.cyan : P.green, i,
    .74 + .26 * (i < 2 ? appear(b, 'compute') : finish), clamp(i < 2 ? local - i : 2 * finish - (i - 2))));
  for (const r of [0, 1]) {
    const left = centers[2 * r] - 86, right = centers[2 * r + 1] + 86, ink = r ? P.green : P.cyan;
    bracket(g, left, right, 299, 24, ink);
    label(g, 'Rank ' + r, (left + right) / 2, 248, 39, ink);
    g.line([centers[2 * r] + 95, 451, centers[2 * r + 1] - 95, 451], ink, 2, .8, true);
  }
  g.line([726, 451, 1194, 451], P.gold, 3.5, .2 + .8 * direct, true, true);
  term(g, '边界激活', 'Activation', 960, 385, 31, P.gold, direct, 'center');
  const move = position(b, [['p2p', 0], ['send', .33], ['layers', 1]], 0);
  const forward = position(b, [['compute', 0], ['handoff', .08], ['next', .93]], 0) +
    .07 * appear(b, 'next', 48, 0);
  for (const u of [move, forward]) {
    const a = ease(u * 12) * ease((1 - u) * 12), px = mix(746, 1172, u);
    g.data([px - 21, 435, 42, 32], P.gold, a);
    g.line([px - 6, 437, px - 6, 465], P.bg, 1.5, a);
    g.line([px + 7, 437, px + 7, 465], P.bg, 1.5, a);
  }
  const send = .22 + .78 * appear(b, 'send'), recv = .22 + .78 * appear(b, 'recv');
  bracket(g, 228, 787, 656, -18, P.cyan, send);
  bracket(g, 1133, 1692, 656, -18, P.green, recv);
  label(g, 'dist.send(tensor=x, dst=rank + 1)', 508, 708, 26, P.white, send, 'center', 'mono');
  label(g, 'dist.recv(tensor=x, src=rank - 1)', 1412, 708, 26, P.white, recv, 'center', 'mono');
  label(g, '4 / 2 = 2 layers per rank', 960, 790, 30, P.lightCyan, appear(b, 'layers'));
};

const project = (lon: number, lat: number): Point => [1353 + lon * 2.05, 518 - lat * 2.65];
const world = coastlines.map(ring => ring.map(([lon, lat]) => project(lon, lat)));
const west = project(-122, 38), east = project(51, 48);
function route(t: number): Point {
  return [mix(west[0], east[0], t), mix(west[1], east[1], t) - 87 * 4 * t * (1 - t)];
}

export const crossNode: Scene = (g, b) => {
  term(g, '跨节点传输', 'Cross-node transfers', 205, 140, 52);
  const total = position(b, [['tp', 0], ['sync', 10], ['twenty', 40]]), handoffCount = appear(b, 'one');
  const baseline = 696, unit = 8.3;
  g.line([237, 316, 237, baseline], P.axis, 2, 1, false, true);
  g.line([237, baseline, 823, baseline], P.axis, 2, 1, true, true);
  for (const n of [0, 20, 40]) {
    const y = baseline - n * unit;
    g.line([230, y, 245, y], P.axis, 2);
    label(g, String(n), 201, y, 24, P.white, 1, 'right');
  }
  label(g, '20 × (MHA + MLP)', 271, 259, 32, P.white, 1, 'left');
  for (const [x, n, color, name] of [[388, total, P.coral, 'TP'], [649, handoffCount, P.green, 'PP']] as const) {
    if (n > 0) g.data([x - 53, baseline - n * unit, 106, n * unit], color);
    label(g, String(Math.round(n)), x, baseline - n * unit - 38, 46, color);
    label(g, name, x, 744, 42, color);
  }
  label(g, 'collectives', 388, 794, 27, P.white);
  label(g, 'handoff', 649, 794, 27, P.white);

  const wan = appear(b, 'wan', 74), active = appear(b, 'boundary', 42);
  const connected = appear(b, 'network', 100);
  for (const points of world) g.path(points, P.lightCyan, 2, .15 + .22 * connected + .5 * wan, true);
  const path: Point[] = Array.from({length: 33}, (_, i) => route(i / 32));
  g.path(path, P.gold, 2.8, .21 + .79 * active);
  for (const [x, y] of [west, east]) {
    g.dot(x, y, 14, P.gold, .22 + .18 * active);
    g.dot(x, y, 6, P.gold, .56 + .44 * active);
  }
  const intro = position(b, [['network', 0], ['tp', 1]]);
  const progress = position(b, [['local', 0], ['boundary', .18], ['light', 1]]);
  const later = position(b, [['fabric', 0], ['wan', .25], ['world', 1]]);
  for (const u of [intro, progress, later]) {
    const [x, y] = route(u);
    g.dot(x, y, 7, P.white, ease(u * 14) * ease((1 - u) * 14));
  }
  term(g, '广域网', 'Wide area network', 1353, 738, 34, P.white, .18 + .82 * wan, 'center');
  label(g, 'InfiniBand', 1337, 794, 29, P.green, appear(b, 'fabric'), 'right');
  label(g, '/ Ethernet', 1362, 794, 29, P.green, appear(b, 'ethernet'), 'left');
};
