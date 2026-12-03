import {P, Stage, at, brace, ease, fraction, glass, heading, math, mix, openPoint, ribbon, span, type Scene} from './ink';
import {C, W, beta, decimal, ms} from './model';

const asymptote = decimal(beta / C, 2) + ' tokens/s';

function perOutput(g: Stage, shrink: number, cache: number, a: number) {
  const x = 330, w = 540 * (1 - shrink), c = 540 * C / (W / 16);
  const labels = ['W / B', 'C', 'W / B + C'];
  const rows = [287, 474, 664];
  rows.forEach((y, i) => {
    g.line([x, y - 14, x, y + 62], P.axis, 1.5, a, false, true);
    math(g, labels[i], x - 30, y + 24, 31, i === 1 ? P.purple : P.white, a, 'right');
  });
  if (w > 0) {
    g.data([x, rows[0], w, 48], P.cyan, .85 * a);
    g.data([x, rows[2], w, 48], P.cyan, .85 * a);
  }
  g.data([x, rows[1], c, 48], P.purple, .87 * a);
  g.data([x + w, rows[2], c, 48], P.purple, .87 * a);
  brace(g, x, x + c, rows[1] + 80, P.purple, cache * a);
  math(g, 'B → ∞', 755, 202, 44, P.gold, shrink * a);
  math(g, 'R(B) =', 1169, 414, 48, P.white, a);
  fraction(g, 1476, 414, 333, 'β', 'W / B + C', a);
  math(g, 'β / C ≈ ' + asymptote, 1429, 637, 35, P.lightCyan, a * cache);
}

function referencePaper(g: Stage, a: number) {
  g.paper([192, 170, 1536, 484], a);
  math(g, 'Theoretical Max Tokens/s', 262, 398, 39, P.bg, a, 'left');
  math(g, '=', 747, 398, 48, P.bg, a);
  fraction(g, 1227, 398, 810, 'Batch Size × Total Memory Bandwidth',
    'Batch Size × KV Cache Size + Parameter Size', a, P.bg, 35);
  g.text('Austin et al., 2025', 1670, 600, 24, 'source', {font: 'math', color: P.bg, a, align: 'right'});
}

function replica(g: Stage, y: number, i: number, a: number, read: number, count: number, whole: number) {
  g.rect([240, y - 54, 355, 108], P.lightCyan, 2, a * (.64 + .36 * whole), true);
  glass(g, [262, y - 33, 105, 66], 'W', P.cyan, a, 36);
  for (let k = 0; k < 4; k++) g.data([399, y - 26 + 15 * k, 157, 7], P.purple, .87 * a);
  math(g, '#' + (i + 1), 204, y, 31, P.lightCyan, a, 'right');
  g.line([638, y, 1188, y], P.lightCyan, 2, a * .73, false, true);
  g.line([638, y - 18, 638, y + 18], P.lightCyan, 2, a);
  g.line([1188, y - 44, 1188, y + 44], P.lightCyan, 2, a, false, true);
  const x = mix(638, 1188, read);
  g.dot(x, y, 6, P.gold, a * ease(read / .08) * ease((1 - read) / .08));
  for (let k = 0; k < 4; k++) g.dot(1188, y + (k - 1.5) * 17, 5.5, P.gold, a * count, true);
}

export const replicas: Scene = (g, b) => {
  heading(g, b, ['单副本上限', 'Replica limit'], ['独立副本', 'Independent replicas'], 'independent');
  const exit = at(b, 'large', 62), change = at(b, 'switch', 64);
  // The original fraction is the only piece of paper in this act.
  const paper = 1 - ease(exit / .63);
  const board = ease((exit - .4) / .6) * (1 - ease(change / .61));
  perOutput(g, span(b, 'share', 'tiny'), at(b, 'cache'), board);
  referencePaper(g, paper);
  const begin = ease((change - .4) / .6);
  const second = at(b, 'independent', 58), third = at(b, 'devices', 58);
  const travel = span(b, 'enough', 'latency'), count = at(b, 'latency', 14);
  const ys = [274, 464, 654], whole = .7 * at(b, 'whole') + .3 * at(b, 'sharding');
  [begin, second, third].forEach((a, i) => replica(g, ys[i], i, a, travel, count, whole));
  const sum = at(b, 'aggregate') * (1 - .7 * at(b, 'sharding'));
  for (const y of ys) g.line([1207, y, 1232, y], P.purple, 1.8, sum);
  g.line([1232, ys[0], 1232, ys[2]], P.purple, 2, sum, false, true);
  g.line([1232, ys[1], 1290, ys[1]], P.purple, 2, sum, true);
  math(g, 'm × B / t', 1510, ys[1], 54, P.lightCyan, sum);
  brace(g, 638, 1188, 775, P.gold, begin);
  math(g, 't', 913, 820, 37, P.gold, begin);
};

export const firstToken: Scene = (g, b) => {
  heading(g, b, ['首词元', 'First token'], ['解码批次', 'Decode batch'], 'generation');
  // Same request origin, first return and three subsequent arrivals as Act 1.
  const t0 = 260, t1 = 910, end = 1660, rail = 660;
  const arrival = at(b, 'first'), prefill = at(b, 'prefill');
  const generation = at(b, 'generation', 50), more = span(b, 'larger', 'throughput');
  const decodeTimes = [1126, 1338, 1550].map(x => t1 + (x - t1) * ms(mix(1, 4, more)) / ms(1));
  g.line([t0, rail, end, rail], P.axis, 2, 1, true, true);
  g.line([t0, rail - 16, t0, rail + 16], P.cyan, 3, 1, false, true);
  g.line([t1, 244, t1, rail - 20], P.gold, 1.7, .38 + .62 * arrival, false, true, true);
  g.data([t1 - 6, rail - 16, 12, 32], P.gold, .89 * arrival);
  brace(g, t0, t1, 733, P.gold, arrival);
  math(g, 't₀', t0, 790, 36, P.lightCyan);
  math(g, 't₁', t1, 790, 36, P.gold, arrival);
  math(g, 't₁ − t₀', (t0 + t1) / 2, 795, 43, P.gold, at(b, 'wait'));

  math(g, 'Prefill', 578, 232, 39, P.lightCyan, at(b, 'prompt'));
  ribbon(g, t0, 304, t1 - t0, 39, 16, P.cyan, .36 + .64 * prefill);
  for (const x of decodeTimes) {
    g.line([x, 342, x, rail - 18], P.lightCyan, 1.3, .28 * generation, false, false, true);
    g.data([x - 6, rail - 14, 12, 28], P.cyan, .85 * generation);
  }
  const reference = at(b, 'wait') * (1 - generation);
  // Keep t₁ fixed on the first request. A delayed copy carries precisely the same work
  // and converges on that boundary when the prompt stops waiting for the other prompts.
  const lag = 215 * (1 - span(b, 'quick', 'others'));
  if (lag > 0) {
    ribbon(g, t0, 452, lag, 25, 3, P.purple, reference);
  }
  ribbon(g, t0 + lag, 451, t1 - t0, 27, 16, P.cyan, reference);
  openPoint(g, t1 + lag, 464, 9, P.gold, reference);
  g.line([t1 + lag, 486, t1 + lag, 545], P.gold, 1.5, .7 * reference, false, false, true);
  math(g, 'Decode', 1328, 232, 39, P.purple, generation);
  for (let i = 0; i < 4; i++) {
    const a = generation * (i === 0 ? 1 : ease(3 * more - i + 1));
    const y = 324 + 56 * i;
    g.line([t1 + 20, y, decodeTimes[2] + 18, y], i ? P.purple : P.gold, 1.8, a * .65, false, true);
    for (const x of decodeTimes) g.dot(x, y, i ? 5.5 : 7, i ? P.purple : P.gold, a, true);
  }
  brace(g, t1 + 20, end, 733, P.lightCyan, generation);
  math(g, 'R = B / t', 1295, 795, 40, P.lightCyan, at(b, 'throughput'));
  const kv = prefill * (.66 + .34 * at(b, 'measure'));
  math(g, 'KV', t1 - 215, 578, 30, P.lightCyan, kv, 'right');
  ribbon(g, t1 - 185, 559, 178, 13, 10, P.lightCyan, kv);
  ribbon(g, t1 - 185, 582, 178, 13, 10, P.blue, kv);
};
