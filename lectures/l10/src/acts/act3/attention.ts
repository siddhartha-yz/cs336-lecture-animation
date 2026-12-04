import {Clock, Stage, P, between, bracket, ease, flow, glass, ink, mix, on, packet, tensor, until,
  type Bounds, type Color, type Point} from './geometry';

// T query rows by S history columns for one batch/head slice. The open lattice
// is the logical score domain. A highlighted strip is a dot-product sweep.
export const scoreBox: Bounds = [667, 378, 302, 146];
export function scoreField(g: Stage, box: Bounds, a: number, work: number, scan: number) {
  const [x, y, w, h] = box;
  glass(g, box, P.blue, a);
  for (let c = 1; c < 8; c++)
    g.line([x + w * c / 8, y, x + w * c / 8, y + h], P.lightCyan, 1.2, .7 * a);
  for (let r = 1; r < 4; r++)
    g.line([x, y + h * r / 4, x + w, y + h * r / 4], P.lightCyan, 1.2, .7 * a);
  const left = x + .75 * w * scan, top = y + .5 * h * scan;
  tensor(g, [left, top, w / 4, h / 2], 2, 2, P.gold, work * a);
}

export function contractions(g: Stage, b: Clock) {
  const q = on(b, 'query'), k = on(b, 'key'), v = on(b, 'value'), o = on(b, 'output');
  ink(g, '查询碰撞历史键值 · Q Meets Cached K, V', 227, 116, 33,
    on(b, 'mha') * until(b, 'total'), P.white, 'left');
  ink(g, 'Multi-head attention', 227, 116, 33, on(b, 'total'), P.white, 'left');
  ink(g, 'Q [B, T, D]', 818, 176, 33, q);
  tensor(g, [730, 218, 176, 62], 4, 6, P.gold, mix(.36, 1, q));
  g.line([818, 291, 818, 360], P.gold, 2.5, mix(.38, 1, q), true, true);
  ink(g, 'K [B, S, D]', 359, 319, 33, k);
  tensor(g, [247, 371, 224, 155], 8, 6, P.cyan, mix(.36, 1, k));
  g.line([485, 451, 649, 451], P.cyan, 2.4, mix(.38, 1, k), true, true);
  ink(g, 'QKᵀ', 567, 407, 31, on(b, 'score'));
  const sweep = between(b, 'score', 'weighted'), weights = between(b, 'weighted', 'secondCost');
  const score = on(b, 'score'), meet = between(b, 'score', 'firstCost');
  // Two selected query rows and two selected key rows contract over the
  // same six feature columns. The gold score tile is their 2×2 outer grid.
  g.rect([727, 218 + 31 * sweep, 182, 31], P.gold, 2.5, score, true);
  g.rect([244, 371 + 155 * .75 * sweep, 230, 155 / 4], P.lightCyan, 2.5, score, true);
  packet(g, [[818, 291], [818, 360]], meet, P.gold, score);
  packet(g, [[485, 451], [649, 451]], meet, P.cyan, score);
  scoreField(g, scoreBox, 1, score, sweep);
  bracket(g, scoreBox[0], scoreBox[0] + scoreBox[2], 551, P.cyan, on(b, 'history'));
  ink(g, 'S', 819, 590, 27, on(b, 'history'), P.cyan);
  ink(g, 'T', 624, 495, 26, on(b, 'length'), P.gold);
  ink(g, 'V [B, S, D]', 1208, 238, 33, v);
  tensor(g, [1124, 285, 168, 105], 8, 6, P.green, mix(.36, 1, v));
  g.rect([1121, 285 + 105 * .75 * sweep, 174, 105 / 4], P.green, 2.5, on(b, 'weighted'), true);
  g.line([1208, 402, 1208, 452], P.green, 2.5, v, true, true);
  const softmax: Point[] = [[983, 475], [1174, 475]];
  flow(g, softmax, P.purple, mix(.40, 1, v), weights);
  ink(g, 'softmax', 1067, 430, 26, v);
  g.path([[1208, 455], [1234, 475], [1208, 495], [1182, 475], [1208, 455]], P.green, 2.4, v, true);
  g.line([1245, 475, 1453, 475], P.green, 2.4, mix(.38, 1, o), true, true);
  ink(g, 'Attn · V', 1350, 431, 28, on(b, 'weighted'));
  tensor(g, [1472, 421, 206, 108], 4, 6, P.gold, mix(.27, 1, o));
  g.rect([1469, 475, 212, 54], P.gold, 2.5, on(b, 'secondCost'), true);
  packet(g, [[1245, 475], [1453, 475]], between(b, 'secondCost', 'total'), P.green);
  ink(g, 'O [B, T, D]', 1575, 366, 33, o);

  const c1 = on(b, 'firstCost'), c2 = on(b, 'secondCost'), sum = on(b, 'total', 16);
  for (const [i, cue] of [c1, c2].entries()) {
    const x = 247 + i * 480;
    bracket(g, x, x + 394, 630, i ? P.green : P.cyan, mix(.35, 1, cue));
    ink(g, '2 B S T D', x + 197, 687, 40, cue, i ? P.green : P.lightCyan);
  }
  ink(g, '+', 683, 686, 38, c2);
  ink(g, '=', 1175, 686, 38, sum);
  glass(g, [1229, 628, 450, 117], P.gold, mix(.38, 1, sum));
  ink(g, '4 B S T D  FLOPs', 1454, 687, 38, sum, P.gold);
  ink(g, '两次核心矩阵乘法 · QKᵀ & Attn·V', 247, 797, 28, on(b, 'score'), P.white, 'left');
  ink(g, '注意力总算力 4BSTD · Total: 4 B S T D FLOPs', 1679, 797, 27, sum, P.white, 'right');
}

function factor(g: Stage, text: string, x: number, y: number, color: Color, present: number,
    remove: number, settle: number) {
  ink(g, text, x, y, 52, present * (1 - remove), color);
  g.rect([x - 40, y - 44, 80, 88], P.gold, 1.8, present * remove * (1 - settle), true, true);
}

export function cancelFactors(g: Stage, b: Clock) {
  const top = on(b, 'compute'), bot = on(b, 'bytes');
  const four = on(b, 'four', 33), d = on(b, 'width', 33), batch = on(b, 'cancel', 35);
  const settle = on(b, 'lengths', 64), blue = on(b, 'batch', 14);
  const clear = ease(settle / .41), shift = ease((settle - .43) / .57);
  ink(g, 'Attention intensity', 229, 157, 41, 1, P.white, 'left');
  ink(g, '批量 B 从公式蒸发 · Batch B Cancels Out', 1680, 157, 30, blue * until(b, 'bound'), P.white, 'right');
  const numY = 292, denY = 426, lineY = 359;
  ink(g, 'I =', 281, lineY, 53, top);
  const fourX = 402, bX = 505;
  for (const [i, y] of [numY, denY].entries()) {
    const a = i ? bot : top;
    factor(g, '4', fourX, y, P.white, a, four, clear);
    factor(g, 'B', bX, y, P.cyan, on(b, i ? 'memoryBatch' : 'workBatch'), batch, clear);
    factor(g, 'D', i ? 606 : 814, y, P.purple, on(b, i ? 'memoryWidth' : 'workWidth'), d, clear);
    g.rect([bX - 40, y - 44, 80, 88], P.cyan, 2.1, blue * (1 - batch), true);
  }
  ink(g, 'S', mix(606, 543, shift), numY, 52, on(b, 'workHistory'), P.lightCyan);
  ink(g, '·', 605, numY, 33, ease((shift - .6) / .4));
  ink(g, 'T', mix(681, 665, shift), numY, 52, on(b, 'workQueries'), P.gold);
  ink(g, '(S + T)', mix(775, 605, shift), denY, 46, on(b, 'memoryLengths'));
  g.line([mix(361, 463, settle), lineY, mix(863, 749, settle), lineY], P.white, 2.4, top, false, true);
  // A rectangle of T×S dot products sits above two length strips. Cancelling
  // the batch and feature axes changes neither of these surviving extents.
  const x = 1063, y = 261, w = 389, h = 132;
  tensor(g, [x, y, w, h], 3, 8, P.blue, mix(.56, 1, top));
  bracket(g, x, x + w, y - 16, P.cyan);
  ink(g, 'S', x + w / 2, 206, 30, top, P.cyan);
  ink(g, 'T', x + w + 49, y + h / 2, 30, top, P.gold);
  g.data([x, 438, w, 22], P.cyan, .86 * bot);
  g.data([x + w + 5, 438, h, 22], P.gold, .86 * bot);
  ink(g, 'S + T', x + (w + h) / 2, 497, 30, bot);

  const branch = on(b, 'watch');
  g.path([[960, 499], [960, 547], [558, 547], [558, 582]], P.green, 1.9, branch, true);
  g.path([[960, 547], [1364, 547], [1364, 582]], P.coral, 1.9, branch, true);
  for (const [i, left] of [228, 1031].entries()) {
    const c = i ? P.coral : P.green, a = on(b, i ? 'decode' : 'prefill');
    const result = on(b, i ? 'one' : 'half');
    glass(g, [left, 600, 651, 147], c, mix(.37, 1, a));
    ink(g, i ? 'Generation' : 'Prefill', left + 412, 672, 32, until(b, i ? 'one' : 'half'));
    g.rect([left + 44, 688, 134, 22], P.gold, 1.3, .55, true);
    ink(g, i ? 'T = 1' : 'T = S', left + 100, 646, 31, a);
    tensor(g, [left + 44, 690, i ? 23 : 134, 18], 1, i ? 1 : 6, P.gold, a);
    ink(g, i ? 'S/(S+1)' : 'S / 2', left + (i ? 382 : 429), 672, 51, result, P.white);
    if (i) ink(g, '< 1', left + 559, 672, 44, on(b, 'bound'), P.coral);
  }
  ink(g, '预填充注意力为 S/2 · Prefill Attn: S / 2', 554, 800, 27, on(b, 'half'));
  ink(g, '解码注意力恒小于 1 · Decode Attn: S/(S+1) < 1', 1358, 800, 26, on(b, 'bound'));
}
