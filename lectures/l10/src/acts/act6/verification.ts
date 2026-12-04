import {Clock, Stage, P, anchor, before, between, clamp, ease, glass, ink, mix, on, pin,
  signal, symbols, tile, token, wire, type Color, type Point} from './apparatus';

function model(g: Stage, x: number, y: number, w: number, h: number, name: string, color: Color, a = 1) {
  glass(g, [x, y, w, h], color, a);
  const strip = w * .45, layers = name === 'p' ? 3 : 6;
  for (let i = 0; i < layers; i++) {
    const yy = y + 15 + i * (h - 28) / layers;
    tile(g, [x + 17, yy, strip, (h - 29) / layers * .58], color, a);
  }
  ink(g, name, x + w * .80, y + h / 2, Math.min(47, h * .55), a, 'center');
}

// Each little histogram is q(· | prefix) at one position. All bars in a group
// share one baseline and sum to one; the four groups have different prefixes.
const probabilities = [[.22, .48, .13, .17], [.12, .18, .51, .19],
  [.44, .11, .18, .27], [.16, .27, .20, .37]];
function distribution(g: Stage, x: number, y: number, width: number, i: number, a: number, h = 110) {
  g.line([x - 4, y + 4, x + width + 4, y + 4], P.axis, 1.55, .9, false, true);
  probabilities[i].forEach((v, j) => {
    tile(g, [x + j * width / 4, y - h * v, width / 4 - 4, h * v], P.gold, a);
  });
}

export function checkVsGenerate(g: Stage, b: Clock) {
  const exact = on(b, 'lossless'), serial = between(b, 'generate', 'bound');
  const parallel = on(b, 'parallel', 46), verify = on(b, 'prefill'), twice = on(b, 'checking');
  const recap = before(b, 'lossless', 38);
  // These are the four lossy interventions just named. A shared brace gives way
  // to the unchanged target distribution when the speaker says "lossless".
  ['GQA', 'MLA', 'Quantize', 'Prune'].forEach((s, i) => {
    const xx = 218 + i * 161;
    const a = on(b, ['gqa', 'mla', 'quant', 'prune'][i]) * recap;
    ink(g, s, xx, 119, 28, a);
    for (let j = 0; j < 4; j++) {
      const bx = xx + 24 * j;
      if (i === 0) wire(g, [[bx, 157], [bx, 168], [xx + 36, 174]], P.cyan, a, 1.65);
      else if (i === 1) g.line([bx, 155, xx + 35, 174], P.lightCyan, 1.65, a);
      else {
        g.rect([bx, 156, 17, 16], P.cyan, 1.3, a, true);
        if (i === 2 || j % 2 === 0) tile(g, [bx + 2, 158, i === 2 ? 7 : 13, 12], P.cyan, a);
      }
    }
  });
  ink(g, 'Approximation', 984, 132, 31, on(b, 'lossy') * recap, 'left', P.coral);
  ink(g, '100% 无损加速魔法 · 100% Lossless Speedup', 216, 124, 36, exact * before(b, 'generate'), 'left', P.green, 'anchor');
  ink(g, 'Output ~ q', 1688, 125, 36, exact, 'right', P.green);
  const l = 220, first = 539, step = 285;
  ink(g, 'Serial decode', l, 248, 34);
  model(g, l, 298, 208, 119, 'q', P.cyan);
  const mainBus: Point[] = [[435, 357], [506, 357]];
  wire(g, mainBus, P.cyan, .85, 2.4, true);
  const unit = 240;
  for (let i = 0; i < 4; i++) {
    const x = first + i * step, live = ease(serial * 4 - i);
    g.rect([x, 315, unit, 75], P.blue, 1.5, .69, true);
    for (let r = 0; r < 3; r++) {
      g.rect([x + 10, 325 + r * 22, unit - 20, 11], P.blue, 1.2, .48, true);
      tile(g, [x + 10, 325 + r * 22, (unit - 20) * live, 11], P.cyan, live);
    }
    ink(g, symbols[i], x + unit / 2, 253, 35, live, 'center');
    if (i < 3) g.line([x + unit + 8, 350, x + step - 9, 350], P.white, 1.6, .72, true, true);
  }
  const end = first + 3 * step + unit;
  wire(g, [[first, 416], [first, 436], [end, 436], [end, 416]], P.cyan, mix(.45, .95, on(b, 'asymmetry')));
  anchor(g, '逐词生成搬 4 遍权重 · Serial Decode: 4× HBM', end, 481, 28, on(b, 'generate'), 'right');

  ink(g, 'Parallel prefill', l, 567, 33, on(b, 'score'));
  model(g, l, 621, 208, 119, 'q', P.gold);
  wire(g, [[435, 680], [506, 680]], P.gold, .85, 2.4, true);
  g.rect([first, 644, unit, 75], P.gold, 1.5, .8, true);
  for (let r = 0; r < 3; r++) {
    g.rect([first + 10, 654 + r * 22, unit - 20, 11], P.gold, 1.2, .48, true);
    tile(g, [first + 10, 654 + r * 22, (unit - 20) * parallel, 11], P.gold, parallel);
  }
  const fanY = 605, port = first + unit + 25;
  wire(g, [[port, 682], [port + 45, 682], [port + 45, fanY], [end - 48, fanY]], P.gold, verify, 2);
  for (let i = 0; i < 4; i++) {
    const x = 933 + 202 * i;
    wire(g, [[x + 43, fanY], [x + 43, 633]], P.gold, verify, 2, true);
    distribution(g, x, 733, 86, i, parallel, 150);
    ink(g, symbols[i], x + 43, 564, 28, parallel, 'center');
  }
  anchor(g, '并行核查仅搬一遍 · Parallel Check: 1× HBM', l, 805, 28, parallel * before(b, 'faster'));
  ink(g, 'Checking is faster than generating', end, 800, 37, on(b, 'faster'), 'right', P.green);
  const compare = between(b, 'checking', 'faster');
  signal(g, [[first, 436], [end, 436]], compare, P.cyan, twice);
  signal(g, [[first, 721], [first + unit, 721]], compare, P.gold, twice);
  ink(g, '4 reads / 1 read', l, 805, 36, on(b, 'faster'), 'left', P.green);
  g.rect([first - 4, 640, unit + 8, 83], P.green, 2, on(b, 'speedup', 18), true);
}

function stair(g: Stage, points: Point[], progress: number, color: Color, a: number, dashed = false) {
  if (progress <= 0 || a <= 0) return;
  const path: Point[] = [points[0]];
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = progress * lengths.reduce((sum, n) => sum + n, 0);
  for (const [i, length] of lengths.entries()) {
    const [px, py] = points[i], [x, y] = points[i + 1];
    const u = length ? clamp(remaining / length) : 1;
    path.push([mix(px, x, u), mix(py, y, u)]);
    remaining -= length;
    if (remaining <= 0) break;
  }
  g.path(path, color, dashed ? 2.3 : 3.7, a, true, dashed);
}

export function draftPipeline(g: Stage, b: Clock) {
  const draft = on(b, 'draft'), target = on(b, 'target');
  const write = (3 * between(b, 'generate', 'four') + on(b, 'four', 36)) / 4;
  const bundle = between(b, 'send', 'pass'), scores = on(b, 'probs', 40);
  const emit = between(b, 'accept', 'burst');
  anchor(g, '小草稿模型连猜 4 词 · Tiny Draft p Guesses K', 216, 121, 33, draft * before(b, 'accept'));
  ink(g, 'Draft', 220, 231, 34, draft);
  model(g, 220, 291, 184, 100, 'p', P.cyan);
  wire(g, [[416, 341], [483, 341]], P.cyan, .8, 2.4, true);
  ink(g, 'Target', 220, 519, 34, target);
  model(g, 220, 578, 219, 165, 'q', P.gold);
  const xs = [510, 687, 864, 1041], slot = 125;
  const bus = 487;
  wire(g, [[440, 662], [465, 662], [465, bus], [xs[3] + slot / 2, bus]], P.gold, on(b, 'pass'), 2.4);
  for (let i = 0; i < 4; i++) {
    const x = xs[i], cx = x + slot / 2, lit = ease(4 * write - i);
    g.rect([x, 297, slot, 88], P.cyan, 1.5, .56, true, true);
    token(g, symbols[i], [x, 297, slot, 88], P.cyan, lit, 36);
    if (i < 3) g.line([x + slot + 10, 341, xs[i + 1] - 10, 341], P.cyan, 2.1, lit * mix(.64, 1, on(b, 'serial')), true, true);
    const route: Point[] = [[cx, 397], [cx, bus - 9]];
    wire(g, route, P.cyan, on(b, 'bundle'), 2);
    signal(g, route, bundle, P.lightCyan, 1, 7);
    const bottomPath: Point[] = [[cx, bus + 1], [cx, 570]];
    wire(g, bottomPath, P.gold, target, 1.9, true);
    signal(g, bottomPath, on(b, 'pass', 55), P.gold, target);
    distribution(g, x + 7, 730, slot - 14, i, scores, 224);
    ink(g, 'q' + ['₁', '₂', '₃', '₄'][i], cx, 767, 26, scores, 'center');
    const keep = ease(4 * emit - i);
    wire(g, [[x + 36, 271], [x + 45, 281], [x + 67, 255]], P.green, keep, 3.1);
  }
  anchor(g, '大目标模型并行打分 · Big Target q Checks All', 220, 819, 29, on(b, 'pass'));
  const l = 1288, r = 1698, top = 239, bot = 704;
  ink(g, 'Output tokens', l, 175, 30, on(b, 'pair'));
  g.line([l, bot, r, bot], P.axis, 1.8, 1, true, true);
  g.line([l, bot, l, top], P.axis, 1.8, 1, true, true);
  for (let i = 0; i <= 4; i++) {
    const y = bot - i * 84;
    g.line([l - 9, y, l + 4, y], P.white, 1.4);
    ink(g, String(i), l - 36, y, 21, 1, 'right');
  }
  ink(g, 'Time', r, 745, 25, 1, 'right');
  const ordinary: Point[] = [[l + 7, bot - 1]];
  for (let i = 1; i <= 4; i++) {
    const x = l + i * 90;
    ordinary.push([x - 3, bot - (i - 1) * 84 - 1], [x, bot - i * 84 - 1]);
  }
  ordinary.push([r - 8, bot - 337]);
  stair(g, ordinary, on(b, 'time', 60), P.lightCyan, 1, true);
  // The trace tip climbs continuously even though the delivery event is a burst.
  const burstX = l + 147, burst = on(b, 'burst', 52);
  const delivered: Point[] = [[l + 7, bot - 1], [burstX, bot - 1], [burstX, bot - 1 - 336 * burst],
    [burstX + (r - burstX - 8) * burst, bot - 1 - 336 * burst]];
  g.path(delivered, P.green, 3.6, on(b, 'accept'), true);
  pin(g, ...delivered.at(-1)!, P.green, burst);
  ink(g, 'Serial', l + 31, 293, 25, scores, 'left', P.lightCyan);
  ink(g, 'Burst', r, 293, 25, burst, 'right', P.green);
  anchor(g, '验收过关成串爆发 · Bursty Multi-Token Output', r, 808, 25, burst, 'right');
  ink(g, 'Leviathan et al. 2023 · Chen et al. 2023', r, 855, 18, on(b, 'pair'), 'right', P.white, 'source');
}
