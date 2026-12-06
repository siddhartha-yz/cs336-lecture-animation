import {Stage, Clock, P, bead, between, caliper, ease, glass, ink, mix, on, packet,
  ring, solid, until, type Color, type Point} from './drafting';

const top = 183, base = 712, origin = 312;

// The ordinal ruler moves into position at the end of the index shot.
// Its arrow, ticks and foot then occupy identical pixels in the price shot.
function ruler(g: Stage, x: number) {
  g.line([x, base, x, top], P.lightCyan, 2.6, 1, true, true);
  for (let i = 0; i <= 16; i++) {
    const y = base - i * 31;
    g.line([x - (i % 4 ? 8 : 15), y, x, y], P.lightCyan, i % 4 ? 1.3 : 2, .9);
  }
}

const suiteInks: Color[] = [P.lightCyan, P.purple, P.green, P.coral];

export function indexBundle(g: Stage, b: Clock) {
  const bundle = on(b, 'bundle'), press = between(b, 'aggregate', 'skills');
  const shift = between(b, 'vertical', 'ruler'), x = mix(1256, origin, shift);
  const bank = until(b, 'vertical', 65);
  ink(g, 'Artificial Analysis 指数 · Intelligence Index', 1695, 112, 35,
    on(b, 'artificial') * until(b, 'compresses'), 'right');
  ink(g, '多数据集汇聚成一轴 · Bundle of Diverse Suites', 218, 140, 31,
    on(b, 'bundle') * bank, 'left');
  ink(g, 'Benchmark suites', 218, 140, 36, until(b, 'bundle') * on(b, 'first'), 'left');

  // Each row is a family of tests. The open final row leaves the bundle cardinality unspecified.
  ['D_1', 'D_2', '\\dots', 'D_k'].forEach((name, i) => {
    const y = 259 + 124 * i, c = suiteInks[i], a = mix(.48, 1, bundle) * bank;
    g.tex(name, 217, y, 36, 'formula', {align: 'left', color: P.white, a});
    for (let j = 0; j < 4; j++) {
      const left = 306 + 86 * j;
      glass(g, [left, y - 30, 67, 60], c, a);
      // Per-test records flow as units; the stripes are discrete items, never score axes.
      for (let k = 0; k <= (i + j) % 3; k++) solid(g, [left + 12 + 14 * k, y - 12, 9, 24], c, a);
    }
    const wire: Point[] = [[647, y], [722, y], [933, mix(y, 437, .62)], [1043, 437], [1156, 437]];
    g.path(wire, c, 2.2, mix(.4, .9, bundle) * bank, true);
    packet(g, wire, (b.frame / 179 + i * .24) % 1, c, bundle * bank);
  });
  const throat = mix(58, 24, press);
  g.path([[744, 201], [1013, 437 - throat], [1138, 437 - throat]], P.gold, 3, bank, true);
  g.path([[744, 674], [1013, 437 + throat], [1138, 437 + throat]], P.gold, 3, bank, true);
  g.line([1163, 437, 1228, 437], P.gold, 2.8, bank, true, true);
  ruler(g, x);
  const rank = on(b, 'ranked');
  for (const [i, y] of [247, 334, 422, 510, 599].entries()) {
    const a = (i ? mix(.39, .88, rank) : 1) * bank;
    solid(g, [1278, y - 5, i ? 53 : 86, 10], i ? P.blue : P.gold, a);
    if (i < 4) g.path([[1288, y + 16], [1288, y + 66], [1301, y + 66]], P.blue, 1.4, a);
  }
  glass(g, [1371, 202, 325, 90], P.blue, bank * on(b, 'board'));
  ink(g, 'GPT-5.5', 1395, 247, 46, on(b, 'gpt', 15) * bank, 'left', P.gold);
  ink(g, 'Frontier models', 1395, 424, 28, on(b, 'board') * bank, 'left');
  ink(g, '多维能力压入单标尺 · Compressed Into One Ruler', 1668, 784, 34, on(b, 'compresses'), 'right', P.gold);
  caliper(g, 1278, 1686, 706, -18, on(b, 'compresses') * bank);

  // Take the gold caliper off the question's central probe. Keep it registered
  // through the join so the incoming funnel never draws over the held question.
  if (b.frame < 104) {
    const enter = ease((b.frame - 25) / 29), dock = ease((b.frame - 25) / 52);
    for (const mark of g.items) mark.a *= enter;
    caliper(g, mix(746, 1278, dock), mix(1174, 1696, dock), mix(297, 170, dock), 16,
      1 - ease((b.frame - 77) / 26));
  }
}

// Qualitative positions: the lecture reports a trend and horizontal spread, without model prices or scores.
const cloud: Point[] = [
  [.05,.12], [.10,.26], [.13,.17], [.16,.36], [.20,.23], [.22,.44], [.26,.32], [.31,.22],
  [.30,.50], [.36,.39], [.40,.55], [.43,.32], [.48,.64], [.53,.48], [.56,.69], [.61,.57],
  [.66,.74], [.71,.62], [.75,.85], [.79,.71], [.84,.65], [.88,.90], [.92,.78], [.96,.96],
];
const pair: Point[] = [[.25, .58], [.84, .58]];

export function pricePlane(g: Stage, b: Clock) {
  const cost = on(b, 'cost'), unfold = between(b, 'cost', 'horizontal');
  const spread = between(b, 'plots', 'horizontal'), points = on(b, 'plots');
  const correlation = on(b, 'positive'), similar = on(b, 'similar', 16);
  const toX = (u: number) => origin + u * 1360 * spread;
  const toY = (v: number) => base - 47 - v * 416;
  ruler(g, origin);
  ink(g, 'Intelligence Index', origin - 12, 120, 34, on(b, 'capability'), 'left');
  g.line([origin, base, mix(origin, 1688, unfold), base], P.white, 2.3, cost, true, true);
  for (let i = 1; i <= 12; i++) {
    const x = origin + 1360 * (i / 12) * unfold;
    g.line([x, base, x, base + (i % 3 ? 7 : 13)], P.white, 1.4, cost);
  }
  ink(g, '展开第二维度推理费用 · Second Axis: Inference Cost', 1688, 786, 32,
    cost * until(b, 'similar'), 'right');
  ink(g, 'Inference cost ($)', 1688, 786, 31, similar, 'right');

  const folded = until(b, 'plots', 55);
  for (const [i, label] of ['Capability', 'Inference cost'].entries()) {
    const y = 287 + 205 * i, c = i ? P.gold : P.lightCyan, a = folded * (i ? cost : 1);
    glass(g, [1015, y - 54, 673, 108], c, a);
    ink(g, label, 1043, y, 35, a, 'left');
    ink(g, i ? '$ / run' : 'Index', 1593, y, 30, a, 'right');
    g.line([1646, y + (i ? -18 : 18), 1646, y + (i ? 18 : -18)], c, 2.4, a, true);
  }
  for (let i = 0; i < 5; i++)
    solid(g, [origin + 21, 242 + i * 88, i ? 53 : 86, 10], i ? P.blue : P.gold, folded);
  const drift = mix(.16, 1, between(b, 'plots', 'scatter'));
  cloud.forEach(([u, v], i) => {
    const alpha = mix(.50, 1, ease((drift - u * .4) / .60)) * mix(1, .5, similar);
    bead(g, toX(u), toY(v), i % 4 ? 7 : 9, P.blue, alpha * points);
  });
  const lineA = correlation * until(b, 'scatter', 22);
  g.line([toX(.07), toY(.15), toX(.91), toY(.83)], P.lightCyan, 2.3, lineA, true, true, true);
  ink(g, '高价与高分呈正相关 · Correlated Overall', 1688, 140, 31,
    on(b, 'correlate') * until(b, 'similar'), 'right', P.lightCyan);

  const opening = on(b, 'two', 24), level = toY(pair[0][1]);
  pair.forEach(([u, v]) => {
    bead(g, toX(u), toY(v), 9, P.blue, points);
    ring(g, toX(u), toY(v), 16, P.gold, opening, 2.5);
  });
  g.line([toX(.25) + 18, level, toX(.84) - 18, level], P.gold, 1.8, similar, false, true, true);
  // Project both selected points onto a common cost span; text stays out of the cloud.
  const measure = on(b, 'apart', 12), y = 675;
  for (const [u] of pair) g.line([toX(u), level + 20, toX(u), y - 12], P.gold, 1.5, similar, false, false, true);
  caliper(g, toX(.25), toX(.84), y, -13, measure);
  ink(g, '同等能力价差仍悬殊 · Wide Cost Spread at Same Tier', 1688, 140, 31, similar, 'right', P.gold);
}
