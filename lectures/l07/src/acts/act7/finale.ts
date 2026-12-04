import {type Stage, type Clock, type Point, P, mix, on, between, ease, heading,
  label, axes, wire, current, light} from './drawing';

const tiers = [P.gold, P.green, P.cyan, P.purple];
const tierNames = ['SRAM', 'HBM', 'NVLink', 'InfiniBand'];

// The same four silhouettes as the opening hardware hierarchy: banks on
// the first two levels, local switching and optical links on the last two.
function hierarchy(g: Stage, x: number, y: number, width: number, pitch: number,
                   active: number[], a = 1) {
  tiers.forEach((ink, i) => {
    const w = width * (.28 + .24 * i), h = pitch * .66;
    const left = x - w / 2, top = y + pitch * i;
    const opacity = a * (.24 + .72 * active[i]);
    g.glass([left, top, w, h], ink, opacity);
    const n = i === 1 || i === 2 ? 8 : 4;
    for (let j = 0; j < n; j++) {
      const cx = left + (j + .5) * w / n;
      if (i < 2) g.data([cx - w / n * .20, top + h * .22, w / n * .40, h * .56], ink, opacity);
      else {
        g.dot(cx, top + h * .32, h * .105, ink, opacity);
        g.line([cx, top + h * .43, cx, top + h * .70], ink, 1.6, opacity);
      }
    }
    if (i >= 2) wire(g, [left + w / (2 * n), top + h * .70],
      [left + w - w / (2 * n), top + h * .70], ink, opacity, i === 2 ? 3.2 : 1.8);
  });
}
const trendX = (u: number) => 312 + 847 * u;
const chipY = (u: number) => 697 - 182 * (Math.exp(1.35 * u) - 1) / (Math.exp(1.35) - 1);
const needY = (u: number) => 697 - 442 * (Math.exp(2.05 * u) - 1) / (Math.exp(2.05) - 1);
function trend(extent: number, y: (u: number) => number): Point[] {
  return Array.from({length: 49}, (_, i) => {
    const u = extent * i / 48;
    return [trendX(u), y(u)];
  });
}
export function ambition(g: Stage, b: Clock) {
  heading(g, b);
  const rack = on(b, 'rack'), hardware = .22 + .78 * between(b, 'hbm', 'faster');
  const need = between(b, 'demand', 'gap'), show = on(b, 'demand');
  wire(g, [287, 735], [1250, 735], P.axis, .88, 2, true);
  wire(g, [287, 735], [287, 236], P.axis, .88, 2, true);
  label(g, 'Relative scale', 315, 253, 27, P.gloss, 1, 'left');
  // Ordinal generations and unnumbered vertical scale. NVL72 is a rack,
  // so it lives off the single-chip curve in its own nine-by-eight domain.
  ['A100', 'H100', 'B200'].forEach((s, i) => {
    const x = trendX(i / 2);
    g.line([x, 728, x, 744], P.axis, 2, 1);
    label(g, s, x, 789, 28, P.gloss);
  });
  for (let i = 1; i <= 12; i++) {
    const u = i / 12, visible = ease((need - u + .08) / .08);
    wire(g, [trendX(u), chipY(u) - 4], [trendX(u), needY(u) + 4], P.gold, visible * .20, 2);
  }
  g.path(trend(hardware, chipY), P.lightCyan, 4, 1, true);
  light(g, [trendX(hardware), chipY(hardware)], P.lightCyan, 1, 7);
  g.path(trend(need, needY), P.gold, 4, show, true);
  light(g, [trendX(need), needY(need)], P.gold, show);
  label(g, 'Single GPU', 1154, 640, 31, P.lightCyan, on(b, 'silicon'), 'right');
  label(g, 'Parameters', 548, 263, 29, P.gold, on(b, 'params'), 'left');
  label(g, 'Multimodal data', 735, 263, 29, P.gold, on(b, 'multimodal'), 'left');
  label(g, 'Context', 976, 263, 29, P.gold, on(b, 'context'), 'left');
  const gap = on(b, 'gap');
  g.path([[1180, needY(1)], [1206, needY(1)], [1206, chipY(1)], [1180, chipY(1)]], P.gold, 2.6, gap, true);

  label(g, 'NVL72', 1501, 248, 37, P.lightCyan, .46 + .54 * rack);
  for (let r = 0; r < 9; r++) {
    const y = 296 + 19 * r;
    g.rect([1372, y, 258, 15], P.blue, 1.1, .30 + .57 * rack, true);
    for (let c = 0; c < 8; c++)
      g.data([1381 + 31 * c, y + 4, 23, 7], P.lightCyan, .26 + .62 * rack);
  }
  label(g, '9 × 8 GPUs', 1500, 504, 28, P.gloss, rack);
  const stack = on(b, 'hierarchy', 48), active = ['sram','hbmTier','nvlink','fiber'].map(cue => on(b, cue));
  hierarchy(g, 1500, 575, 358, 59, active, .32 + .68 * stack);
}

const tau = 2 * Math.PI;
function ring(g: Stage, x: number, y: number, r: number, a: number, frame: number) {
  const point = (angle: number): Point => [x + r * Math.cos(angle), y + r * Math.sin(angle)];
  const phase = frame / 178;
  for (let i = 0; i < 4; i++) {
    const theta = (i - 1) * tau / 4, start = theta + .21, end = theta + tau / 4 - .22;
    const pts = Array.from({length: 19}, (_, j) => point(mix(start, end, j / 18)));
    g.path(pts, P.lightCyan, 2.8, a, true);
    wire(g, pts[16], pts[18], P.lightCyan, a, 2.6, true);
    g.glass([point(theta)[0] - 16, point(theta)[1] - 13, 32, 26], tiers[i], a);
    const u = phase % 1;
    light(g, point(mix(start, end, u)), tiers[i], a * ease(u / .10) * ease((1 - u) / .10), 5);
  }
}
export function handoff(g: Stage, b: Clock) {
  heading(g, b);
  const hbm = on(b, 'hbm'), sw = on(b, 'switch'), ib = on(b, 'fabric');
  const collect = on(b, 'ring'), grid = on(b, 'ddp'), next = on(b, 'next', 60);
  const layer = [1, hbm, sw, ib];
  hierarchy(g, 423, 272, 278, 101, layer);
  tierNames.forEach((s, i) => {
    const y = 305 + i * 101, left = 423 - 139 * (.28 + .24 * i);
    label(g, s, 246, y, 25, tiers[i], layer[i], 'right');
    wire(g, [265, y], [left - 14, y], tiers[i], layer[i] * .65, 1.6);
  });
  wire(g, [562, 499], [603, 499], P.lightCyan, .32 + .64 * ib, 2.4, true);
  const f = Math.min(b.frame, b.row.cues.farewell);
  ring(g, 751, 499, 116, .28 + .69 * collect, f);
  label(g, 'NCCL', 751, 499, 34, P.white, collect);
  label(g, 'NVLink 实测 ≈ 400 GB/s', 751, 699, 29, P.lightCyan, on(b, 'bandwidth'));
  wire(g, [897, 499], [955, 499], P.lightCyan, .30 + .66 * grid, 2.4, true);

  // Each mesh row is a pipeline stage; a local TP group and its replica
  // have separate outlines. S and E remain named coordinates above the mesh.
  axes(g, [997, 352], 1, 1, .38 + .62 * grid, 62);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = 984 + 141 * c, y = 408 + r * 74;
    g.glass([x, y, 122, 53], P.blue, .30 + .56 * grid);
    for (let j = 0; j < 4; j++)
      g.data([x + 12 + 26 * j, y + 17, 19, 19], tiers[j], .24 + .67 * on(b, 'tp'));
    if (r < 2) wire(g, [x + 61, y + 54], [x + 61, y + 73], P.gold, on(b, 'pipe'), 2);
  }
  label(g, 'DDP / FSDP', 1116, 659, 26, P.cyan, on(b, 'fsdp'));
  label(g, 'TP / PP', 1116, 710, 26, P.gold, on(b, 'pipe'));
  const tip = mix(1274, 1408, next);
  wire(g, [1274, 499], [tip, 499], P.gold, next, 3.4, true);
  current(g, [1274, 499], [1408, 499], f, 105, P.gold, next);
  label(g, 'Lecture 8', 1441, 367, 53, P.gold, next, 'left');
  label(g, 'Tatsu Hashimoto', 1444, 435, 32, P.white, on(b, 'tatsu'), 'left');
  const entries = [
    ['ZeRO 1 / 2 / 3', 'zero', P.cyan],
    ['1F1B', 'schedule', P.green],
    ['Frontier 3D / 4D', 'frontier', P.purple],
  ] as const;
  entries.forEach(([s, cue, ink], i) => {
    const y = 541 + 76 * i, a = on(b, cue);
    g.data([1443, y - 12, 9, 24], ink, a);
    label(g, s, 1480, y, 30, P.white, a, 'left');
  });
  // The signed row ends at the last spoken farewell. Settle the machinery
  // and dim the picture over its final 90 frames; captions retain the voice clock.
  const end = ease((b.row.frames - 1 - b.frame) / 89);
  if (end < 1) for (const mark of g.items) mark.a *= end;
}
