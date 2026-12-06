import {Stage, P, ranks, label, term, appear, position, mix, clamp, ease, type Scene, type Point} from './ink';

const stages = 4, batches = 8;
type Direction = 'F' | 'B';
type Work = {dir: Direction; micro: number};
type Event = Work & {start: number; end: number};

// Narayanan et al. (2021), Figs. 3 and 4: eight micro-batches, backward
// takes two forward time units. A receive may only use a completed peer event.
function schedule(alternating: boolean): Event[][] {
  const orders = ranks.map(rank => {
    const work: Work[] = [];
    const warmup = alternating ? stages - 1 - rank : batches;
    for (let m = 0; m < warmup; m++) work.push({dir: 'F', micro: m});
    for (let m = warmup; m < batches; m++) {
      work.push({dir: 'F', micro: m}, {dir: 'B', micro: m - warmup});
    }
    for (let m = batches - warmup; m < batches; m++) work.push({dir: 'B', micro: m});
    return work;
  });
  const lanes: Event[][] = ranks.map(() => []);
  const finished = ranks.map(() => new Map<string, number>());
  let remaining = batches * stages * 2;
  while (remaining) {
    const pending = remaining;
    for (const r of ranks) {
      const lane = lanes[r], next = orders[r][lane.length];
      if (!next) continue;
      const {dir, micro} = next, peer = dir === 'F' ? r - 1 : r + 1, key = dir + micro;
      const ready = finished[peer] ? finished[peer].get(key) : 0;
      if (ready === undefined) continue;
      const start = Math.max(lane.at(-1)?.end ?? 0, ready);
      const end = start + (dir === 'F' ? 1 : 2);
      lane.push({...next, start, end});
      finished[r].set(key, end);
      remaining--;
    }
    if (remaining === pending) throw Error('Pipeline schedule contains a dependency cycle');
  }
  return lanes;
}

const allForward = schedule(false), interleavedPasses = schedule(true);
const left = 362, right = 1652, bottom = 714, perSlot = 21;

function buffers(events: Event[], time: number) {
  // Soften the drawing of a single allocation/release over its final fraction
  // of a tile. At each tile boundary this is exactly #finished F − #finished B.
  return events.reduce((n, op) => n + (op.dir === 'F' ? 1 : -1) *
    ease((time - op.end + .27) / .27), 0);
}

function tracePoints(events: Event[], time: number, units: number): Point[] {
  const x = (t: number) => mix(left, right, t / units);
  const pts: Point[] = [[left, bottom]];
  let n = 0;
  for (const {dir, end} of events) {
    if (time <= end - .27) break;
    pts.push([x(end - .27), bottom - perSlot * n]);
    const delta = dir === 'F' ? 1 : -1;
    for (let j = 1; j <= 4; j++) {
      const u = Math.min(j / 4, clamp((time - end + .27) / .27));
      pts.push([x(end - .27 + .27 * u), bottom - perSlot * (n + delta * ease(u))]);
      if (end - .27 + .27 * u >= time) return pts;
    }
    n += delta;
  }
  pts.push([x(time), bottom - perSlot * n]);
  return pts;
}

function scheduleDiagram(g: Stage, lanes: Event[][], time: number, paper: boolean, cap: number) {
  const color = paper ? P.bg : P.white, axis = P.axis;
  const units = lanes[0].at(-1)!.end, x = (t: number) => mix(left, right, t / units);
  const peak = paper ? batches : stages;
  if (paper) g.paper([163, 73, 1594, 754]);
  term(g, paper ? '全前向排程' : '一前一反', paper ? 'GPipe' : '1F1B', 218, 138, 49, color);
  label(g, 'W = 4,   M = 8', 1691, 138, 36, color, 1, 'right');
  for (const [offset, ink, name] of [[0, P.lightCyan, 'F · Forward'], [265, P.green, 'B · Backward']] as const) {
    g.data([left + offset, 195, 24, 19], ink);
    label(g, name, left + offset + 43, 205, 26, color, 1, 'left');
  }
  g.tex('t(B) = 2\\,t(F)', right, 205, 26, 'formula', {color, a: 1, align: 'right'});
  for (const r of ranks) {
    const y = 254 + r * 55;
    label(g, 'Rank ' + r, left - 29, y + 18, 28, color, 1, 'right');
    g.line([left, y + 37, right, y + 37], axis, 1, .74, false, true);
    for (const op of lanes[r]) {
      const start = x(op.start), w = x(op.end) - start - 3, ink = op.dir === 'F' ? P.lightCyan : P.green;
      const reached = ease((time - op.start) * 3), active = reached * (1 - ease((time - op.end + .12) * 3));
      const alpha = .16 + .64 * reached + .20 * active;
      g.data([start, y, w, 36], ink, alpha);
      // The numbers are the micro-batch IDs. F/B is encoded in the legend.
      label(g, String(op.micro), start + w / 2, y + 18, 22,
        op.dir === 'F' ? P.bg : P.white, reached);
    }
  }
  const stored = buffers(lanes[0], time), penX = x(time), penY = bottom - perSlot * stored;
  g.path([[penX - 7, 238], [penX, 246], [penX + 7, 238]], paper ? P.bg : P.gold, 2.5, 1);
  g.line([penX, 463, penX, 478], paper ? P.bg : P.gold, 2, 1);

  term(g, '在飞激活', 'Stashed activations', left, 505, 30, color);
  label(g, paper ? 'Peak = M = 8' : 'Peak = W = 4', right, 505, 35, color, cap, 'right');
  label(g, 'Rank 0', 268, 505, 25, color);
  for (let i = 0; i < batches; i++) {
    const y = bottom - (i + 1) * perSlot;
    g.rect([237, y, 62, perSlot - 3], axis, 1.2, .75, true);
    g.data([237, y, 62, perSlot - 3], P.orange, clamp(stored - i));
  }
  g.line([left, bottom, right + 18, bottom], axis, 1.8, 1, true, true);
  g.line([left, bottom, left, 536], axis, 1.8, .75, false, true);
  const level = bottom - perSlot * peak;
  g.line([left + 8, level, right, level], paper ? P.orange : P.green, 2, cap, false, false, true);
  const history = tracePoints(lanes[0], time, units);
  g.path(history, P.orange, 4, 1);
  g.dot(penX, penY, 7, P.orange);
  label(g, 'HBM', 267, 746, 25, color);
}

export const gpipe: Scene = (g, b) => {
  const t = position(b, [['denom', 0], ['hundreds', .65], ['memory', 1],
    ['forward', 3], ['backward', 4.6], ['rank', 5.5], ['buffers', 8], ['all', 11],
    ['gradient', 15], ['return', 19], ['peak', 24], ['end', 33]]);
  const cap = appear(b, 'buffers', 42);
  scheduleDiagram(g, allForward, t, true, cap);
  g.tex('O(M)', left, 760, 30, 'formula', {color: P.bg, a: appear(b, 'peak'), align: 'left'});
  label(g, 'A = bytes / micro-batch', 492, 760, 24, P.bg, cap, 'left');
  // Compare demand as M grows at fixed activation size A. The threshold is
  // symbolic; the trace above it measures live buffers, not hardware bytes.
  const demand = position(b, [['stash', 0], ['buffers', .4], ['gradient', .56], ['peak', .69], ['linear', 1]]);
  label(g, 'M · A', 848, 755, 25, P.bg, cap, 'right');
  g.line([875, 755, 1132, 755], P.axis, 1.5, cap);
  if (demand > 0) g.data([875, 750, demand * 257, 10], P.orange, cap);
  g.line([1052, 738, 1052, 767], P.bg, 2, cap);
  label(g, 'HBM', 1052, 794, 23, P.bg, cap);
  g.text('Huang et al., 2019  /  Narayanan et al., 2021', 1702, 769, 20, 'source',
    {color: P.bg, align: 'right', font: 'serif'});
};

export const oneForwardOneBackward: Scene = (g, b) => {
  const t = position(b, [['large', 0], ['alternate', .65], ['tatsu', 1.4],
    ['warm', 2.3], ['full', 4], ['steady', 9], ['backward', 11.5],
    ['forward', 12.9], ['free', 14.9], ['same', 19], ['cap', 26], ['end', 33]]);
  scheduleDiagram(g, interleavedPasses, t, false, appear(b, 'full', 44));
  const same = appear(b, 'same');
  term(g, '气泡占比', 'Idle fraction', left, 775, 28, P.white, same);
  g.tex('\\frac{W - 1}{M + W - 1}', 947, 775, 29, 'formula', {color: P.gold, a: same});
  g.tex('O(W)', right, 775, 36, 'formula', {color: P.green, a: appear(b, 'bound'), align: 'right'});
};
