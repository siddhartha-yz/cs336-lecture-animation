import {P, at, between, clamp, ease, mix, tensor, term, text, wire, type Point, type Scene} from './ink';

export const heads: Scene = (g, b) => {
  const partition = between(b, 'column', 'local');
  const assign = between(b, 'column', 'focus'), ranks = at(b, 'focus', 48);
  const scores = at(b, 'score'), local = at(b, 'softmax'), values = at(b, 'value');
  const output = between(b, 'output', 'reduce'), sum = at(b, 'reduce');
  term(g, '按头切分', 'Head parallelism', 222, 112, 41);
  text(g, 'a / T heads per GPU', 1690, 114, 37, P.lightCyan, at(b, 'focus'), 'right');
  // Follow the two adjacent column shards from each full projection into their
  // destination ranks. Keep all of the surrounding rank glass behind the moving ink.
  for (const [i, color] of [P.cyan, P.purple].entries())
    g.glass([251, 205 + 264*i, 969, 222], color, .76 * assign);
  for (const [j, name] of ['Query', 'Key', 'Value'].entries()) {
    text(g, name, 494 + 405*j, 281, 38, P.white, 1 - ease(assign/.25));
  }
  for (const [i, color] of [P.cyan, P.purple].entries()) {
    const y = 326 + 264 * i;
    text(g, 'GPU ' + i, 289, y - 76, 29, P.white, ranks, 'left');
    text(g, i ? 'Heads  a/T + 1 … 2a/T' : 'Heads  1 … a/T', 1182, y - 76, 25,
      P.white, partition, 'right');
    // Each rank retains all three projections of the same heads, including
    // the entire softmax row. No wire crosses the gap between rank boxes.
    for (const [j, name] of ['Q', 'K', 'V'].entries()) {
      const xx = 287 + 72 * j;
      const sourceX = 383 + 405*j + 113*i;
      const lift = ease(assign/.52), slide = ease((assign-.52)/.48);
      tensor(g, [mix(sourceX, xx, slide), mix(340, y + 6, lift), mix(109, 49, lift),
        mix(222, 48, lift)], 4, 2, color, mix(.64, .96, at(b, 'qkv')));
      text(g, name, xx + 24.5, y - 25, 23, P.white, ranks);
    }
    g.line([512, y + 30, 563, y + 30], color, 2, partition, true);
    text(g, 'QKᵀ', 622, y + 30, 35, P.white, ranks * mix(.25, 1, scores));
    g.line([684, y + 30, 730, y + 30], color, 2, scores, true);
    const cursor = between(b, 'softmax', 'zero');
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c <= r; c++) {
        const active = ease(1 - Math.abs(cursor * 3 - r));
        g.data([752 + 17 * c, y - 6 + 17 * r, 15, 15], color,
          ranks * mix(.20, .80 + .20 * active, local) * (1 - .09 * (r - c)));
      }
    }
    text(g, 'Softmax', 916, y + 30, 30, P.white, ranks * mix(.25, 1, local));
    text(g, '× V', 1053, y + 30, 35, P.white, ranks * mix(.25, 1, values));
    wire(g, [[1123, y + 30], [1178, y + 30]], color, between(b, 'value', 'zero'), values);
    const wy = mix(458 + (i ? 31 : -31), y, output);
    tensor(g, [1288, wy - 27, 160, 54], 2, 7, color, ranks * mix(.18, 1, output));
    g.line([1239, y, 1269, y], color, 2, output, true);
    wire(g, [[1467, wy], [1511, wy], [1569, 458]], color, between(b, 'reduce', 'replicas'), output);
  }
  text(g, 'Wₒ', 1368, 211, 38, P.white, at(b, 'output'));
  g.dot(1569, 458, 9, P.gold, sum, true);
  g.line([1588, 458, 1657, 458], P.gold, 3, sum, true, true);
  text(g, 'All-Reduce', 1570, 653, 29, P.gold, sum);
  const replicated = at(b, 'replicas') * (1 - at(b, 'count'));
  term(g, '逐卡复制', 'LayerNorm / MoE router', 960, 793, 34, replicated, 'center');
  text(g, '2 Fwd + 2 Bwd = 4 All-Reduces / Block', 960, 793, 44, P.gold, at(b, 'total'));
};

const degrees = [2, 4, 8, 16];
const chartX = (u: number) => 444 + 1008 * u;
const gpuY = (u: number) => 593 - 16 * ease(u * 1.5) + 131 * ease((u - 2 / 3) * 4.7);
const tpuY = (u: number) => 555 - 15 * ease(u);

function trace(g: Parameters<Scene>[0], end: number, y: (u: number) => number, color: string, a: number) {
  const points: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = end * i / 48;
    points.push([chartX(u), y(u)]);
  }
  g.path(points, color, 4, a, true);
  g.dot(chartX(end), y(end), 6, color, a, true);
}

export const fabric: Scene = (g, b) => {
  const p2p = at(b, 'point', 68), collective = between(b, 'block', 'volume');
  const budget = 1 - at(b, 'point', 32);
  term(g, '通信量', 'Collective volume', 222, 112, 41);
  text(g, 'TP = 64?', 1688, 113, 37, P.gold, at(b, 'wide') * (1 - at(b, 'point')), 'right');
  text(g, 'b · S · H', 1688, 113, 38, P.gold, p2p, 'right');
  const start = 557, unit = 130;
  text(g, 'PP  /  P2P', 501, 235, 33, P.green, 1, 'right');
  text(g, 'TP  /  All-Reduce', 501, 343, 33, P.orange, 1, 'right');
  g.rect([start, 211, unit, 48], P.green, 1.7, 1, true);
  if (p2p > 0) g.data([start, 211, unit * p2p, 48], P.green, p2p);
  text(g, '1 × bSH', 725, 235, 30, P.green, p2p, 'left');
  for (let i = 0; i < 4; i++) {
    const x = start + 2 * unit * i, amount = clamp(collective * 4 - i);
    g.rect([x, 319, 2 * unit, 48], P.orange, 1.5, .45, true);
    if (amount > 0) g.data([x, 319, 2 * unit * amount, 48], P.orange, ease(amount / .12));
  }
  text(g, '≈ 8 bSH', 1654, 407, 31, P.orange, at(b, 'volume'), 'right');

  const x0 = 385, y0 = 754, edge = chartX(2 / 3);
  // Both ranks work on the same microbatch at the same time. Compare this
  // shared run of work with the cost of the four collectives just above it.
  const cursor = between(b, 'budget', 'wide');
  for (const [rank, yy] of [525, 610].entries()) {
    text(g, 'GPU ' + rank, 501, yy + 20, 28, P.white, budget, 'right');
    for (const [j, c] of [P.cyan, P.green, P.lightCyan, P.purple].entries()) {
      g.data([start + 208*j, yy, 208, 40], c, budget * mix(.52, 1, ease(1 - Math.abs(3*cursor-j))));
    }
  }
  text(g, 'Bubbles = 0     ΔB = 0', 969, 718, 33, P.white, budget * at(b, 'budget'));
  const axes = ease((p2p-.42)/.58);
  g.line([x0, y0, 1520, y0], P.axis, 2, axes, true, true);
  g.line([x0, y0, x0, 506], P.axis, 2, axes, true, true);
  term(g, '吞吐', 'Throughput', x0, 457, 28, axes);
  for (const [i, n] of degrees.entries()) {
    const x = chartX(i / 3);
    g.line([x, y0, x, y0 + 9], P.axis, 2, axes);
    text(g, String(n), x, y0 + 40, 28, P.white, axes);
  }
  text(g, 'TP', 1570, y0, 32, P.white, axes);
  const chassis = at(b, 'box'), crossing = between(b, 'cross', 'cliff');
  g.line([edge, 503, edge, 731], P.gold, 1.6, chassis, false, false, true);
  text(g, 'NVLink  ·  900 GB/s', edge - 28, 498, 28, P.green, at(b, 'focus'), 'right');
  text(g, 'InfiniBand', 1500, 707, 29, P.coral, at(b, 'slow'), 'left');
  const within = 2 / 3 * between(b, 'box', 'eight');
  trace(g, within, gpuY, P.green, chassis);
  const drop: Point[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = 2 / 3 + (crossing / 3) * i / 36;
    drop.push([chartX(u), gpuY(u)]);
  }
  g.path(drop, P.coral, 4.5, at(b, 'cross'), true);
  const tip = drop[drop.length - 1];
  g.dot(tip[0], tip[1], 7, P.coral, at(b, 'cross'));
  const torus = at(b, 'torus', 62);
  trace(g, torus, tpuY, P.lightCyan, at(b, 'torus'));
  text(g, 'TPU Torus', 1500, 540, 29, P.lightCyan, at(b, 'torus'), 'left');
};
