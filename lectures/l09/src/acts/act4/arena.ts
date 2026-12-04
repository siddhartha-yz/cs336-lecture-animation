import {
  P, anchor, between, bracket, ease, label, mix, on, ring, sample, series, until,
  type Clock, type Point, type Stage
} from './graphics';
import { performer, sgd, t5 } from './measurements';

function candidate(g: Stage, b: Clock, y: number, alternate: boolean, a: number) {
  const ink = alternate ? P.purple : P.cyan, x = 206, width = 338;
  g.glass([x, y, width, 134], ink, a);
  label(g, alternate ? 'Candidate B' : 'Candidate A', x + 30, y + 38, 33, a, 'left');
  // A token sees all positions in the first strip; the second has a compact
  // intermediate map. These cross sections are identifiers for the two recipes.
  for (let j = 0; j < 6; j++) {
    const xx = x + 30 + 44 * j, h = alternate ? 17 + (j % 3) * 7 : 28;
    const lit = on(b, alternate ? 'optimizer' : 'architecture') * until(b, 'fix');
    g.data([xx, y + 91 - h / 2, 30, h], ink, .87 * a);
    if (!alternate) g.line([xx + 15, y + 91 - h / 2, xx + 15, y + 91 + h / 2], P.white, 1.3, a);
    g.line([xx, y + 114, xx + 30, y + 114], P.gold, 2.4, a * lit);
  }
  g.path([[x + width, y + 67], [x + width + 28, y + 67], [x + width + 50, y + 45], [610, y + 45]], ink, 2.6, a, true);
}

export function design(g: Stage, b: Clock) {
  const open = on(b, 'open', 22), recruit = on(b, 'enter', 50), lock = on(b, 'fix');
  const a = open, left = 656, right = 1696, base = 724;
  g.glass([206, 157, 338, 79], P.gold, a);
  label(g, 'Task & Eval', 375, 197, 33, a * until(b, 'fix'));
  label(g, 'Fixed Task & Eval', 375, 197, 33, lock);
  g.path([[544, 197], [612, 197], [612, base], [641, base]], P.gold, 2, a, true);
  g.line([left, 197, right, 197], P.axis, 2, a, true, true);
  label(g, 'Dataset Size (characters)', left, 140, 35, a * until(b, 'engineering'), 'left');
  label(g, 'Training Compute (FLOPs)', left, 140, 35, on(b, 'engineering'), 'left');
  candidate(g, b, 308, false, a);
  candidate(g, b, 523, true, a);
  g.line([left, base, right, base], P.axis, 1.8, a, true, true);
  g.line([left, base, left, 273], P.axis, 1.8, a, true, true);
  label(g, 'Loss', left + 32, 282, 27, a, 'left');
  // Close the observed data window before changing its unit. The same lamp
  // that followed real character-loss readings now goes through two designs.
  const observed = a * until(b, 'engineering', 32), read = between(b, 'data', 'enter');
  const old = sgd.map(([n, v]): Point => [718 + (n - 18.4) * 100, 338 + (1.65 - v) * 413]);
  series(g, old, P.cyan, observed, .58 + .42 * read, 0, 3.5);
  label(g, 'Character loss', 1213, 346, 27, observed, 'left');
  const inherited = on(b, 'back') * until(b, 'evidence', 34);
  for (const [i, name] of ['Architecture', 'Optimizer'].entries()) {
    const y = 367 + i * 145, ink = i ? P.purple : P.cyan;
    label(g, name, 732, y, 30, inherited, 'left');
    const into = on(b, i ? 'optimizer' : 'architecture');
    g.line([942, y, 1019, y], ink, 2.5, inherited, true);
    g.glass([1051, y - 39, 344, 78], ink, inherited);
    for (let j = 0; j < 6; j++) {
      const x = 1080 + j * 47, hh = i ? 11 + 12 * (j % 3) : 28;
      g.data([x, y - hh / 2, 27, hh], ink, .87 * inherited);
    }
    g.path([[1420, y], [1447, y], [1472, y - 24]], P.gold, 3.6, inherited * into, true);
  }
  label(g, 'Published settings', 732, 592, 26, on(b, 'borrow') * inherited, 'left');
  // Three low-cost T5 / Performer pairs from Tay's upstream sweeps. They
  // retain their actual abscissae, even where the two costs almost coincide.
  const xx = (c: number) => 705 + 99 * Math.log2(c);
  const yy = (score: number) => 316 + 205 * (score + 2.9);
  const records = [t5.filter((_, i) => [0, 3, 4].includes(i)), performer.filter((_, i) => [0, 2, 3].includes(i))];
  // Set up three paired jobs before reading a loss. These open sockets sit
  // on the candidates' wiring rails; their heights do not encode scores.
  const plan = on(b, 'evidence', 33) * until(b, 'affordable', 33);
  const select = between(b, 'test', 'train');
  for (const [i, row] of records.entries()) {
    const rail = i ? 568 : 353, ink = i ? P.purple : P.cyan;
    g.line([610, rail, 1264, rail], ink, 2.3, plan, true, true);
    for (const [c] of row) {
      const x = xx(c);
      g.rect([x - 25, rail - 22, 50, 44], ink, 2.3, plan, true);
      g.line([x, rail - 8, x, rail + 8], P.white, 1.6, plan);
    }
    const x = mix(xx(row[0][0]), xx(row[2][0]), select);
    g.path([[x - 12, rail - 37], [x, rail - 29], [x + 12, rail - 37]],
      P.gold, 2.5, plan * on(b, 'test'), true);
  }
  label(g, 'Paired compute budgets', 952, 459, 31, plan * until(b, 'train'));
  const events = ['affordable', 'compute', 'budgets'];
  const travel = between(b, 'train', 'separation');
  const search = between(b, 'today', 'test') * until(b, 'train');
  const probe = mix(734, xx(t5[4][0]) + 10, travel);
  g.line([probe, 213, probe, 244], P.gold, 3, lock, false, true);
  g.line([probe, 319, probe, base - 6], P.gold, 1.8, lock * .76, false, false, true);
  for (const [j, points] of records.entries()) {
    const ink = j ? P.purple : P.cyan, px: Point[] = points.map(([c, v]) => [xx(c), yy(v)]);
    for (const [i, p] of px.entries()) {
      const lit = on(b, events[i], 23), measure = on(b, 'measure');
      g.line([p[0], base, p[0], base + 8], P.axis, 1.6, a);
      // The pencil port records the tests; empty sites have no loss reading.
      g.line([p[0] - 8, base - 15, p[0] + 8, base - 15], ink, 2.4, recruit);
      if (i) {
        const prev = px[i - 1];
        g.line([...prev, mix(prev[0], p[0], lit), mix(prev[1], p[1], lit)], ink, 3.1, lit);
      }
      sample(g, p, ink, lit, 8);
      if (i === 2 && !j) {
        const otherY = yy(records[1][2][1]), cx = p[0] + 30;
        g.path([[cx - 9, p[1]], [cx, p[1]], [cx, otherY], [cx - 9, otherY]], P.gold, 3, measure, true);
      }
    }
    const [x0, y0] = px[2], proj = between(b, 'regular', 'earns'), x1 = 1534;
    const slope = (px[2][1] - px[1][1]) / (px[2][0] - px[1][0]);
    g.line([x0, y0, mix(x0, x1, proj), y0 + slope * (x1 - x0) * proj], ink, 3.3, proj, false, true, true);
  }
  bracket(g, 713, 1205, 657, -13, P.cyan, on(b, 'test') * (1 - on(b, 'train')));
  sample(g, [mix(725, 1180, search), 657], P.gold, search * (1 - on(b, 'train')), 7);
  label(g, 'Small runs', 720, 775, 27, on(b, 'affordable'), 'left');
  const target = on(b, 'choose'), t = on(b, 'b200', 22);
  ring(g, [1629, 510], 63, P.gold, mix(.74, 1, target) * open, 3.4);
  ring(g, [1629, 510], 49, P.gold, t, 1.6);
  label(g, '?', 1629, 510, 41, open);
  label(g, '1 Month', 1385, 342, 29, on(b, 'month', 24), 'left');
  label(g, '· 10,000 B200', 1708, 342, 29, on(b, 'b200', 22), 'right');
  // A 30-day budget, represented by an open scale until it is awarded.
  const days = on(b, 'grounds'), awarded = between(b, 'earns', 'b200');
  for (let j = 0; j < 30; j++) {
    const x = 1448 + j * 8.3;
    g.line([x, 391, x, 391 - (j % 5 ? 8 : 16)], P.gold, 1.6, days);
    g.data([x, 397, 6, 9], P.gold, .86 * days * ease(30 * awarded - j));
  }
  anchor(g, b, '第一性原理选型 · First-Principles Design', 'principles', 'affordable');
  anchor(g, b, '等预算多点扫描 · Affordable Compute Sweep', 'affordable', 'choose');
  anchor(g, b, '定量赢下万卡月 · Earn the B200 Month', 'choose', undefined);
}

export function bet(g: Stage, b: Clock) {
  const a = on(b, 'open', 22), rec = on(b, 'recurrent'), compare = on(b, 'smaller');
  const model = on(b, 'lstm'), mem = between(b, 'recurrent', 'future');
  label(g, 'LSTM', 213, 144, 44, on(b, 'suppose'), 'left');
  label(g, 'Transformer', 1033, 144, 44, a, 'left');
  const xs = [275, 475, 675], y = 416;
  g.path([[201, 548], [201, 302], [741, 302], [741, 360]], P.orange, 2.8, a, true);
  label(g, 'Cell state', 213, 214, 29, a, 'left');
  // The recurrent state passes through a forget gate and an additive input
  // gate at each step. Keep the transfer rail separate from the hidden-state edges.
  for (const [j, x] of xs.entries()) {
    const gx = x + 36;
    g.path([[gx - 13, 282], [gx, 263], [gx + 13, 282], [gx, 299], [gx - 13, 282]], P.orange, 2.1, a, true);
    g.line([gx, 302, gx, 323], P.orange, 2.2, a, true);
    g.line([x, 302, x, 356], P.orange, 2, rec);
    g.dot(gx, 282, 4.2, P.gold, rec * ease(mem * 3 - j));
  }
  for (const [j, x] of xs.entries()) {
    g.glass([x - 53, y - 39, 106, 78], P.orange, a);
    label(g, ['h₁', 'h₂', 'h₃'][j], x, y, 32, a);
    g.line([x, 327, x, y - 40], P.orange, 2.0, a, true);
    g.line([x, 540, x, y + 42], P.orange, 2.2, a, true);
    sample(g, [x, 553], P.orange, a, 8);
    if (j < 2) {
      const t = ease(mem * 2 - j);
      g.line([x + 54, y, xs[j + 1] - 57, y], P.orange, 3, a, true);
      sample(g, [mix(x + 65, xs[j + 1] - 68, t), y], P.gold, rec * Math.sin(Math.PI * t), 7);
    }
  }
  const side = on(b, 'mamba'), sg = on(b, 'sgd') * until(b, 'language');
  label(g, 'Plain SGD', 472, 603, 28, sg);
  label(g, 'Recurrence · Mamba / SSMs', 221, 611, 28, side, 'left');
  const r = on(b, 'scenario'), question = on(b, 'gamble');
  for (const cx of [859, 1653]) {
    ring(g, [cx, y], 42, P.gold, r, 2.8);
    const emphasis = between(b, 'settle', 'scale');
    ring(g, [cx, y], 51, P.gold, Math.sin(Math.PI * emphasis), 1.6);
    label(g, '?', cx, y, 37, r);
  }
  g.line([737, y, 795, y], P.orange, 2, model, true, false, true);
  // Four query/key positions. Matrix entries are computed from toy vectors
  // (not measured accuracy); the comparator can reveal neither outcome.
  const input = [[-1, 1], [0, 1], [1, 1], [1, -1]];
  const x0 = 1043, y0 = 295, dx = 89, dy = 66;
  label(g, 'Self-attention', 1041, 233, 29, a, 'left');
  for (const [i, q] of input.entries()) {
    const scores = input.map(k => Math.exp((q[0] * k[0] + q[1] * k[1]) / Math.SQRT2));
    const z = scores.reduce((n, v) => n + v, 0);
    for (const [j, v] of scores.entries()) {
      const x = x0 + j * dx, yy = y0 + i * dy;
      g.rect([x, yy, 66, 42], P.cyan, 1.65, a, true);
      g.data([x + 5, yy + 5, (56 * v / z), 32], P.cyan, .89 * a);
    }
  }
  const hand = between(b, 'smaller', 'runs');
  for (let i = 0; i < 4; i++) {
    const yy = y0 + i * dy + 21;
    g.path([[1400, yy], [1442, yy], [1502, y], [1580, y]], P.cyan, 1.8, a * .78, true);
    sample(g, [mix(1442, 1502, hand), mix(yy, y, hand)], P.gold, compare * Math.sin(Math.PI * hand), 5);
  }
  label(g, 'Q Kᵀ', 1180, 594, 30, a);
  g.line([214, 744, 1663, 744], P.axis, 2.2, a, true, true);
  for (let j = 0; j < 17; j++)g.line([225 + 83 * j, 744, 225 + 83 * j, 744 - (j % 4 === 0 ? 20 : 9)], P.white, 1.8, a);
  const budget = between(b, 'brute', 'largeLstm');
  g.line([224, 744, 224 + 1370 * budget, 744], P.gold, 2.6, budget, false, true);
  ring(g, [1680, 744], 26, P.gold, on(b, 'b200'), 3);
  label(g, 'GPT-3 Scale B200 Run', 1382, 665, 32, on(b, 'gpt'), 'right');
  label(g, '($ Millions)', 1698, 665, 32, on(b, 'millions'), 'right');
  ring(g, [1680, 744], 36, P.gold, question, 1.8, true);
  anchor(g, b, '循环架构押注 · Recurrent LSTM Bet', 'recurrent', 'modern', 208, 832, 31);
  anchor(g, b, '现代状态空间对照 · SSM / Mamba Context', 'modern', 'evidence', 208, 832, 31);
  anchor(g, b, '小实验何以定胜负？ · Small-Scale Evidence?', 'evidence', undefined, 208, 832, 31);
  // The shared compositor freezes this entire pose and adds its timer at (960,831).
}
