import {headLoom} from './heads';
import {type Painter, type Stage, P, between, ease, math, mix, on, source, term} from './ink';

// Llama 2 13B, BF16, S = 1024. Compute in bytes, convert only for the ruler.
const original = {weight: 26_030_899_200, cache: 838_860_800};
const grouped = {weight: 22_675_456_000, cache: 167_772_160};
const capacityLeft = 334, capacityRight = 1314;
const gbX = (bytes: number) => mix(capacityLeft, capacityRight, bytes / 80e9);
const gb = (bytes: number) => (bytes / 1e9).toFixed(3);
const total = (weight: number, cache: number, batch: number) => weight + batch * cache;
const rateFormat = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});

type Budget = {
  a: number; batch: number; reduction: number; upper: number; overflow?: number;
  time?: number; rate?: number; smallBatch?: boolean; amountInk?: number;
};
function budget(g: Stage, {a, batch, reduction, upper, overflow = 0, time = 0, rate = 0,
  smallBatch = false, amountInk = 1}: Budget) {
  if (a <= 0) return;
  const yAxis = 666, scaleTop = 212;
  const weight = mix(original.weight, grouped.weight, reduction);
  const cache = mix(original.cache, grouped.cache, reduction);
  const amount = total(weight, cache, batch);
  const ref = total(original.weight, original.cache, 64);
  g.line([capacityLeft, yAxis, capacityRight, yAxis], P.axis, 2.4, a, false, true);
  for (const value of [0, 20, 40, 60, 80]) {
    const x = gbX(value * 1e9);
    g.line([x, yAxis - 8, x, yAxis + 10], P.axis, 2, a);
    math(g, String(value), x, yAxis + 43, 28, a);
  }
  g.line([capacityRight, scaleTop, capacityRight, yAxis - 14], P.coral, 2.1, a, false, true, true);
  math(g, '80 GB', capacityRight, scaleTop - 49, 36, a, P.coral);
  math(g, 'GB', capacityRight + 67, yAxis, 30, a, P.white, 'left');

  function stack(y: number, w: number, m: number, strength: number) {
    const xw = gbX(w), xm = gbX(m);
    g.data([capacityLeft, y, xw - capacityLeft, 47], P.cyan, .88 * strength);
    g.data([xw + 2, y, Math.max(0, xm - xw - 2), 47], P.purple, .88 * strength);
  }
  stack(283, original.weight, ref, a * upper);
  math(g, 'K = 40', capacityLeft - 35, 307, 31, a * upper, P.white, 'right');
  math(g, gb(ref) + ' GB', gbX(ref) - 34, 233, 33, a * upper, P.white, 'right');
  stack(492, weight, amount, a);
  math(g, 'W + BC', capacityLeft - 35, 516, 32, a * (1 - reduction), P.white, 'right');
  math(g, 'K = 8', capacityLeft - 35, 516, 32, a * ease((reduction - .8) / .2), P.white, 'right');
  math(g, smallBatch ? 'W = 22.675 GB' : 'W', (capacityLeft + gbX(weight)) / 2, 580, 31, a, P.lightCyan);
  math(g, 'BC', (gbX(weight) + gbX(amount)) / 2, 580, 31, a, P.purple);
  // The drawn length is continuous. Report only integer batches and real configurations.
  const batchCount = Math.round(batch);
  const measured = total(grouped.weight, grouped.cache, batchCount);
  math(g, gb(ref) + ' GB', capacityLeft, 423, 47, a * (1 - ease(reduction / .2)), P.white, 'left');
  math(g, gb(measured) + ' GB', capacityLeft, 423, 47, a * amountInk * ease((reduction - .8) / .2), P.white, 'left');
  math(g, 'B = ' + batchCount, 1692, 514, 40, a, P.gold, 'right');

  if (overflow > 0) {
    const off = a * overflow;
    // A broken axis preserves the on-card 0–80 GB scale while locating the old point.
    const x0 = capacityRight + 91, x1 = 1715;
    g.line([capacityRight + 10, 307, capacityRight + 38, 307], P.coral, 2, .55 * off, false, true);
    for (const shift of [46, 58]) g.line([capacityRight + shift, 319, capacityRight + shift + 9, 295], P.coral, 2.5, off);
    g.line([x0, 307, x1, 307], P.axis, 1.6, off, false, true);
    for (const n of [220, 240]) {
      const x = x0 + (n - 220) * (capacityRight - capacityLeft) / 80;
      g.line([x, 307, x, 317], P.axis, 1.6, off);
      math(g, String(n), x, 352, 24, off);
    }
    const old = total(original.weight, original.cache, 256);
    const end = x0 + (old / 1e9 - 220) * (capacityRight - capacityLeft) / 80;
    g.dot(end, 307, 8, P.coral, .84 * off, true);
    math(g, gb(old) + ' GB', x1, 250, 32, off, P.coral, 'right');
    math(g, 'K = 40, B = 256', x1, 199, 25, off, P.white, 'right');
  }
  const baseline = smallBatch ? total(grouped.weight, grouped.cache, 64) : ref;
  const oldMs = baseline / 3.35e9, ms = measured / 3.35e9;
  math(g, oldMs.toFixed(3) + ' → ' + ms.toFixed(3) + ' ms', 312, 795, 34, a * time, P.white, 'left');
  math(g, rateFormat.format(64000 / oldMs) + ' → ' + rateFormat.format(batchCount * 1000 / ms) + ' tokens/s',
    1692, 795, 34, a * rate, P.white, 'right');
}

export const fortyHeads: Painter = (g, b) => {
  const capacity = on(b, 'total', 38, 36);
  const body = 1 - on(b, 'total', 43);
  const shrinkCache = between(b, 'sequence', 'fifth');
  const shrinkWeights = between(b, 'projection', 'shrink');
  math(g, 'Llama 2 13B', 226, 105, 38, body * (1 - on(b, 'eight', 24)), P.white, 'left');
  term(g, '五头共用', 'Five queries per group', 226, 105, body * on(b, 'five', 25));
  if (body > 0) {
    const groupedHeads = between(b, 'eight', 'five');
    headLoom(g, {left: 264, right: 1254, top: 208, bottom: 394, count: 40, groups: 8,
      grouped: groupedHeads, a: body, focus: on(b, 'five', 29) * (1 - on(b, 'sequence', 40)),
      read: between(b, 'five', 'sequence')});
    math(g, 'N = 40', 1675, 217, 38, body * on(b, 'forty', 12), P.gold, 'right');
    math(g, 'K = 8', 1675, 408, 38, body * on(b, 'eight', 12), P.lightCyan, 'right');
    math(g, '40 / 8 = 5', 1675, 307, 35, body * on(b, 'five', 15), P.white, 'right');
    const left = 360, width = 823, y = 550;
    const length = mix(width, width / 5, shrinkCache);
    g.rect([left, y, width, 44], P.purple, 1.8, .55 * body, true, true);
    g.data([left, y, length, 44], P.purple, .90 * body);
    math(g, 'C', left - 50, y + 22, 37, body, P.white, 'right');
    math(g, '838,860,800 B', 1696, y + 22, 33, body * (1 - on(b, 'sequence', 27)), P.white, 'right');
    math(g, '167,772,160 B', 1696, y + 22, 33, body * on(b, 'fifth', 16), P.white, 'right');
    math(g, 'S = 1024', left, y - 53, 30, body, P.white, 'left');
    // Two independent projection matrices lose four fifths of their columns.
    for (let i = 0; i < 2; i++) {
      const x = left + i * 439, w = 366;
      g.rect([x, 697, w, 41], P.cyan, 1.7, .55 * body, true, true);
      g.data([x, 697, w * mix(1, .2, shrinkWeights), 41], P.cyan, body * (.30 + .60 * on(b, 'key')));
      math(g, i === 0 ? 'Wₖ' : 'Wᵥ', x, 789, 29, body, P.white, 'left');
    }
    math(g, 'B = 64', 1696, 720, 33, body * on(b, 'batch'), P.gold, 'right');
  }
  term(g, '显存开销', 'Memory per batch', 226, 105, capacity);
  budget(g, {a: capacity, batch: 64, reduction: between(b, 'to', 'thirtyThree'),
    upper: .63, time: on(b, 'step', 16), rate: on(b, 'rate', 14), smallBatch: false});
};

function qualityTime(g: Stage, a: number, highlight: number) {
  if (a <= 0) return;
  const left = 356, right = 1560, base = 676, top = 234;
  const tx = (s: number) => mix(left, right, s / 1.6);
  const py = (score: number) => mix(base, top, (score - 45.75) / 1.65);
  math(g, 'Average dev score', left, 166, 31, a, P.white, 'left');
  math(g, 'Inference time (s)', right, 777, 32, a, P.white, 'right');
  g.line([left, top, left, base], P.axis, 2.3, a, false, true);
  g.line([left, base, right, base], P.axis, 2.3, a, false, true);
  for (const t of [0, .5, 1, 1.5]) {
    g.line([tx(t), base, tx(t), base + 9], P.axis, 2, a);
    math(g, String(t), tx(t), base + 42, 26, a);
  }
  for (const n of [46, 46.5, 47]) {
    g.line([left - 9, py(n), right, py(n)], P.axis, 1, .55 * a, false, false, true);
    math(g, String(n), left - 32, py(n), 26, a, P.white, 'right');
  }
  // The timing column in the paper's Table 1 is in seconds.
  const points = [
    ['MHA-Large', .37, 46.0, P.cyan], ['MHA-XXL', 1.51, 47.2, P.cyan],
    ['MQA-XXL', .24, 46.6, P.purple], ['GQA-8-XXL', .28, 47.1, P.gold],
  ] as const;
  for (const [name, seconds, score, color] of points) {
    const x = tx(seconds), y = py(score), focused = name === 'GQA-8-XXL';
    const ink = a * (focused ? 1 : mix(1, .46, highlight));
    g.data([x - 8, y - 8, 16, 16], color, .92 * ink);
    // Labels sit clear of both the marker and the horizontal guides.
    math(g, name, x + (name === 'MHA-XXL' ? -32 : 32), y - 35, 28, ink,
      P.white, name === 'MHA-XXL' ? 'right' : 'left');
  }
  source(g, 'Ainslie et al., 2023', a);
}

export const recoveredBytes: Painter = (g, b) => {
  const memory = 1 - on(b, 'whether', 45);
  const evaluation = on(b, 'whether', 46, 46);
  const expansion = between(b, 'raise', 'expand');
  term(g, '节省容量', 'Freed memory', 226, 105, memory * (1 - on(b, 'raise', 24)));
  term(g, '可容批次', 'Batch capacity', 226, 105, memory * on(b, 'raise', 30, 24));
  budget(g, {a: memory, batch: mix(64, 256, expansion), reduction: 1,
    upper: .63 * (1 - on(b, 'old', 36)), overflow: on(b, 'overflow', 36),
    time: on(b, 'longer', 20), rate: on(b, 'second', 20), smallBatch: true,
    amountInk: 1 - on(b, 'raise', 25) + on(b, 'sixtySix', 15)});
  // Each metric gets its own axes after the GB labels have completely cleared.
  qualityTime(g, evaluation, on(b, 'results', 36));
};
