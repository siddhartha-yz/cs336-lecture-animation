import {Stage, P, ranks, batchInk, label, term, bracket, fraction, appear, position, ease, mix,
  type Scene, type Ink, type Point} from './ink';

const rowY = (rank: number) => 298 + 95 * rank;
const rowHeight = 66;

function hatch(g: Stage, x: number, y: number, w: number, h: number, a: number) {
  if (a <= 0) return;
  g.glass([x, y, w, h], P.coral, .93 * a);
  // Clip each diagonal to the interior of its own idle stage-step.
  for (let start = 7 - h; start < w - 6; start += 25) {
    const lo = Math.max(4, 4 - start), hi = Math.min(h - 4, w - 4 - start);
    if (hi > lo) g.line([x + start + lo, y + h - lo, x + start + hi, y + h - hi], P.coral, 1.7, a * .86);
  }
}

function axis(g: Stage, x: number, width: number, slots: number) {
  const cell = width / slots;
  ranks.forEach(r => label(g, 'Rank ' + r, x - 33, rowY(r) + rowHeight / 2, 32, P.white, 1, 'right'));
  g.line([x, 689, x + width + 22, 689], P.axis, 2, 1, true, true);
  for (let t = 0; t < slots; t++) {
    const center = x + (t + .5) * cell;
    g.line([center, 684, center, 694], P.axis, 2);
    label(g, String(t + 1), center, 725, 25);
  }
  label(g, 't', x - 33, 725, 27, P.gold, 1, 'right');
}

function probe(g: Stage, x: number, y: number, a: number) {
  g.path([[x - 8, y - 10], [x, y], [x + 8, y - 10]], P.gold, 3, a);
}

function serialGrid(g: Stage, x: number, width: number, moment: number, bubbles: number, history: number) {
  const cell = width / 8;
  let idleCells = 0;
  axis(g, x, width, 8);
  for (const r of ranks) {
    for (let t = 0; t < 8; t++) {
      const px = x + t * cell, y = rowY(r), w = cell - 7;
      g.rect([px, y, w, rowHeight], P.axis, 1.2, .65, true);
      if (t !== r && t !== 7 - r) {
        const fill = ease(bubbles * 10 - t - .32 * r);
        hatch(g, px, y, w, rowHeight, fill);
        idleCells += fill;
        continue;
      }
      const hot = 1 - ease(Math.abs(moment - t));
      const recorded = ease(moment - t + .8);
      const a = Math.max(history, recorded * .23, hot);
      const color = t < 4 ? P.cyan : P.green;
      g.glass([px, y, w, rowHeight], color, a);
      label(g, t < 4 ? 'F' : 'B', px + w / 2, y + rowHeight / 2, 35, P.white, a);
    }
  }
  probe(g, x + (moment + .5) * cell, rowY(0) - 17, (1 - history) * ease(moment + 1));
  return idleCells;
}

export const relay: Scene = (g, b) => {
  term(g, '整批接力', 'Whole-batch relay', 205, 128, 52);
  const fed = appear(b, 'batch', 60), moment = position(b, [
    ['stages', -.75], ['first', 0], ['idle', 0], ['second', 1],
    ['forward', 2.4], ['back', 4], ['one', 6.2], ['end', 7],
  ], -.75);
  label(g, 'B = 128', 275, 226, 32, P.gold, .45 + .55 * fed, 'left');
  const load = position(b, [['trap', .18], ['batch', .68], ['stages', 1]]);
  g.rect([432, 208, 256, 36], P.gold, 1.5, .7, true);
  if (load > 0) g.glass([432, 208, 256 * load, 36], P.gold);
  for (let i = 1; i < 16; i++) g.line([432 + i * 16, 210, 432 + i * 16, 242], P.gold, 1, ease(16 * load - i));
  label(g, 'W = 4', 1691, 226, 34, P.white, .25 + .75 * appear(b, 'stages'), 'right');
  serialGrid(g, 353, 1350, moment, 0, 0);
  label(g, '1 active / 3 idle', 1028, 807, 42, P.gold, appear(b, 'idle'));
};

export const idleArea: Scene = (g, b) => {
  term(g, '流水线气泡', 'Pipeline bubble', 205, 128, 52);
  const show = appear(b, 'idle', 65), shrink = appear(b, 'bubble', 88);
  const x = mix(353, 312, shrink), width = mix(1350, 914, shrink);
  const idle = serialGrid(g, x, width, 7, show, .9);
  label(g, 'W = 4,  M = 1', x, 226, 32, P.lightCyan, 1, 'left');
  const four = appear(b, 'four', 32), three = appear(b, 'three', 27), waste = appear(b, 'waste');
  fraction(g, 'W − 1', 'W', 1340, 346, 152, 42, P.white, four);
  label(g, '=', 1465, 346, 40, P.white, three);
  fraction(g, '3', '4', 1568, 346, 78, 42, P.coral, three);
  label(g, '75% idle', 1463, 484, 72, P.coral, waste);
  const eight = appear(b, 'eight', 36), seven = appear(b, 'seven', 48);
  label(g, 'W = 8', 1256, 590, 32, P.white, eight, 'left');
  for (let i = 0; i < 8; i++) {
    const px = 1258 + i * 53, a = i ? seven : eight;
    g.rect([px, 636, 47, 41], P.axis, 1.5, eight, true);
    if (i === 0) g.data([px, 636, 47, 41], P.cyan, a);
    else hatch(g, px, 636, 47, 41, a);
  }
  g.tex('\\frac{7}{8} = 87.5\\%', 1466, 740, 38, 'formula', {color: P.coral, a: appear(b, 'percent')});
  label(g, Math.round(idle) + ' / 32 stage-steps', x + width / 2, 808, 34, P.coral, show);
};

export const sliceQuestion: Scene = (g, b) => {
  term(g, '切分微批次', 'Micro-batches', 205, 128, 52);
  const cut = appear(b, 'cut', 54), separate = appear(b, 'micro', 68);
  label(g, 'B = 128', 300, 235, 44, P.gold, 1, 'left');
  const packed = 1 - separate;
  g.glass([300, 293, 604, 82], P.cyan, packed);
  const waiting = appear(b, 'waste') * (1 - cut);
  label(g, '75% idle', 1417, 617, 38, P.coral, waiting);
  const loaded = position(b, [['starve', .27], ['whole', .56], ['cut', 1]]);
  g.line([307, 361, mix(307, 897, loaded), 361], P.lightCyan, 4, packed * ease(loaded * 8));
  const names = ['m[0]', 'm[1]', '…', 'm[M − 1]'];
  for (const r of ranks) {
    const x = 300 + r * (151 + 12 * separate);
    g.glass([x, 293, 151, 82], P.cyan, separate);
    label(g, names[r], x + 75, 334, r === 3 ? 27 : 32, P.white, separate);
    if (r > 0) g.line([x - 6 * separate, 266, x - 6 * separate, 399], P.gold, 2.5, cut, false, false, true);
  }
  bracket(g, 300, 904, 406, -10, P.gold, 1 - separate);
  g.tex('b = \\frac{B}{M}', 607, 446, 33, 'formula', {color: P.gold, a: separate});
  const ys = [552, 653], start = 401, step = 165;
  for (const [r, y] of ys.entries()) {
    label(g, 'Rank ' + r, start - 32, y + 31, 30, P.white, 1, 'right');
    for (let i = 0; i < 3; i++) g.rect([start + step * i, y, step - 12, 62], P.axis, 1.5, .72, true);
  }
  const first = appear(b, 'ship', 24);
  const move = position(b, [['ship', 0], ['next', 1]]);
  g.glass([start, ys[0], step - 12, 62], P.cyan, first * (1 - .75 * move));
  label(g, 'm[0]', start + (step - 12) / 2, ys[0] + 31, 28, P.white, first * (1 - .75 * move));
  const birth = [.9 * move, move];
  ys.forEach((y, r) => {
    g.glass([start + step, y, step - 12, 62], r ? P.cyan : P.gold, birth[r]);
    label(g, r ? 'm[0]' : 'm[1]', start + 1.5 * step - 6, y + 31, 28, P.white, birth[r]);
  });
  g.dot(mix(start + step - 18, start + step + 10, move), mix(ys[0] + 65, ys[1] - 5, move), 5,
    P.gold, ease(move * 8) * ease((1 - move) * 8));
  const ask = appear(b, 'question', 40);
  label(g, 'Bubble fraction', 1417, 319, 49, P.white, .32 + .68 * ask);
  g.rect([1197, 391, 440, 166], P.gold, 2.2, .35 + .65 * ask, true, true);
  label(g, '?', 1417, 472, 91, P.gold, .22 + .78 * ask);
  label(g, 'W stages', 1417, 620, 36, P.white, appear(b, 'stages'));
  label(g, 'M micro-batches', 1417, 687, 36, P.white, appear(b, 'batches'));
};

const chartX = 1258, chartWidth = 412, chartBase = 694, chartHeight = 241;
const bubblePoint = (m: number): Point => [
  chartX + Math.log2(m) / 5 * chartWidth, chartBase - chartHeight * (3 / (m + 3)),
];
const curve = Array.from({length: 81}, (_, i) => bubblePoint(2 ** (5 * i / 80)));

export const microBatches: Scene = (g, b) => {
  term(g, '微批次接力', 'Overlapping micro-batches', 205, 128, 51);
  const x = 312, width = 825, cell = width / 7;
  label(g, 'W = 4,  M = 4', x, 227, 32, P.lightCyan, 1, 'left');
  const time = position(b, [['first', 0], ['done', .7], ['send', 1], ['step2', 1.85],
    ['both', 2], ['second', 2.7], ['work', 4], ['fill', 5.5], ['idle', 7]]);
  axis(g, x, width, 7);
  const idle = appear(b, 'fill', 72);
  for (const r of ranks) {
    for (let t = 0; t < 7; t++) {
      const m = t - r, px = x + t * cell, py = rowY(r), w = cell - 7;
      g.rect([px, py, w, rowHeight], P.axis, 1.25, .7, true);
      if (m < 0 || m > 3) {
        hatch(g, px, py, w, rowHeight, .84 * idle);
      } else if (r > 0) {
        const written = ease((time - t) * 2.8);
        const focus = 1 - ease(Math.abs(time - .75 - t));
        const a = written * (.67 + .33 * focus);
        g.glass([px, py, w, rowHeight], batchInk[m], a);
        label(g, 'm' + m, px + w / 2, py + rowHeight / 2, 36, P.white, a);
      }
    }
  }
  // The four input tokens become the first row of the schedule. Retaining
  // their identity here makes the same micro-batch traceable down a diagonal.
  for (const m of ranks) {
    const land = ease((time - m) * 1.8), w = mix(64, cell - 7, land), h = mix(47, rowHeight, land);
    const cx = mix(x + 384 + 76 * m, x + m * cell + (cell - 7) / 2, land);
    const cy = mix(226, rowY(0) + rowHeight / 2, land);
    const a = appear(b, 'split', 36, m * 15 - 8) * (1 - .28 * ease(time - m - 1));
    g.glass([cx - w / 2, cy - h / 2, w, h], batchInk[m], a);
    label(g, 'm' + m, cx, cy, 30, P.white, a);
  }
  bracket(g, x, x + width - 7, 775, -12, P.lightCyan, appear(b, 'work'));
  label(g, 'M + W − 1', x + width / 2, 817, 32, P.white, appear(b, 'idle'));

  const formula = appear(b, 'fraction', 32), denominator = appear(b, 'denom', 25);
  const before = 1 - appear(b, 'idle', 40);
  term(g, '并行工位', 'Active ranks', 1464, 259, 37, P.white, before, 'center');
  const instant = Math.max(0, time - .5);
  let active = 0;
  for (const r of ranks) {
    const xx = 1267 + 102 * r;
    // A given rank works four consecutive micro-steps. Keep preceding
    // work on the left as history; the right counts only concurrent work.
    const busy = ease((time - r) * 3) * (1 - ease((instant - r - 3.5) * 3));
    active += busy;
    g.rect([xx, 368, 86, 107], P.axis, 1.6, before, true);
    g.glass([xx, 368, 86, 107], P.cyan, busy * before);
    label(g, 'R' + r, xx + 43, 421, 34, P.white, (.26 + .74 * busy) * before);
  }
  label(g, Math.round(active) + ' / 4', 1464, 553, 45, P.gold, before);
  label(g, 'Bubble fraction', 1464, 224, 37, P.white, formula);
  g.tex('W - 1', 1464, 303, 38, 'formula', {color: P.gold, a: formula * (1 - denominator)});
  g.line([1320, 341, 1608, 341], P.gold, 2, formula * (1 - denominator), false, true);
  g.tex('\\frac{W - 1}{M + W - 1}', 1464, 341, 39, 'formula', {color: P.gold, a: denominator, write: appear(b, 'denom', 44)});
  g.line([chartX, chartBase, chartX + chartWidth + 22, chartBase], P.axis, 2, denominator, true, true);
  g.line([chartX, chartBase, chartX, chartBase - chartHeight], P.axis, 2, denominator, true, true);
  g.path(curve, P.coral, 3.4, denominator);
  // Land on each spoken comparison and leave enough time to read its value.
  const logM = 2 * appear(b, 'four', 36, -36) + 3 * appear(b, 'small', 40, -40);
  const [px, py] = bubblePoint(2 ** logM);
  g.dot(px, py, 9, P.gold, appear(b, 'one'));
  for (const [m, value, word] of [[1, '75%', 'one'], [4, '42.9%', 'four'], [32, '8.6%', 'small']] as const) {
    const [xx, yy] = bubblePoint(m), a = appear(b, word);
    g.line([xx, yy + 9, xx, chartBase], P.coral, 1.4, .55 * a, false, false, true);
    g.dot(xx, yy, 4.5, P.coral, a);
    const shift = m === 1 ? 56 : 0;
    label(g, value, xx + shift, yy - 48, 28, P.coral, a);
    label(g, String(m), xx, chartBase + 36, 28, P.white, denominator);
  }
  label(g, 'M (log scale)', chartX + chartWidth / 2, 782, 29, P.white, denominator);
};
