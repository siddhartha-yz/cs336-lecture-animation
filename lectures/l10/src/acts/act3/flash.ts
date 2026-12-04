import {Clock, Stage, P, between, bracket, ease, flow, glass, ink, mix, on, tensor, until,
  type Point} from './geometry';
import {scoreBox, scoreField} from './attention';

function logicalScores(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  const expand = on(b, 'extent', 66), x = mix(scoreBox[0], 247, expand);
  const y = mix(scoreBox[1], 291, expand), w = mix(scoreBox[2], 672, expand), h = mix(scoreBox[3], 282, expand);
  scoreField(g, [x, y, w, h], a, .8, 1 - expand);
  bracket(g, x, x + w, y - 20, P.cyan, a);
  ink(g, 'S × T', x + w / 2, y - 84, 48, expand * a);
  ink(g, 'Attention scores', x + w / 2, y + h + 64, 34, expand * a);
  const ask = on(b, 'matrix');
  g.line([962, 435, 1177, 435], P.cyan, 2.3, expand * a, true, true, true);
  glass(g, [1210, 254, 464, 348], P.blue, a);
  ink(g, 'HBM', 1442, 320, 44, a);
  for (let r = 0; r < 4; r++) g.rect([1250, 392 + 37 * r, 284, 21], P.cyan, 1.5, a * .72, true);
  ink(g, '?', 1600, 460, 60, ask * a, P.gold);
  g.path([[1210, 621], [1210, 689], [1674, 689], [1674, 621]], P.blue, 2, a, true);
}

function sourceCutaway(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  g.paper([218, 174, 1484, 562], a);
  ink(g, 'FlashAttention 片上融合 · On-Chip SRAM Tiling', 259, 229, 33, a, P.bg, 'left');
  ink(g, 'HBM', 263, 305, 35, a, P.bg, 'left');
  ink(g, 'SRAM', 876, 305, 35, a, P.bg, 'left');
  const fused = on(b, 'fused'), softmax = on(b, 'softmax'), tile = on(b, 'sram');
  const labels = ['Qᵢ', 'Kⱼ', 'Vⱼ', 'Oᵢ'], colors = [P.gold, P.cyan, P.green, P.purple];
  for (const [i, s] of labels.entries()) {
    const y = 378 + i * 72, x = 354, w = 313, h = 39, c = colors[i];
    ink(g, s, 290, y + h / 2, 31, a, P.bg);
    g.rect([x, y, w, h], P.bg, 1.6, a, true);
    for (let j = 1; j < 6; j++) g.line([x + w * j / 6, y, x + w * j / 6, y + h], P.bg, 1, a);
    // K_j and V_j share their block index. Q_i and the updated O_i
    // share a different index, exactly the outer/inner tile loops of Algorithm 1.
    const advance = i === 1 || i === 2 ? between(b, 'fused', 'scores') : between(b, 'softmax', 'sram');
    const xx = x + (w / 6) * (i === 1 || i === 2 ? 1 + 3 * advance : 2 * advance);
    tensor(g, [xx + 1, y + 1, w / 6 - 2, h - 2], 2, 2, c, a);
    const destY = i === 3 ? 599 : 380 + i * 65;
    const path: Point[] = [[681, y + h / 2], [751 + 16 * i, y + h / 2],
      [783 + 16 * i, destY], [852, destY]];
    if (i === 3) path.reverse();
    flow(g, path, P.bg, .84 * a, advance);
    const [endX, endY] = path[path.length - 1], [startX] = path[path.length - 2];
    g.line([mix(startX, endX, .65), endY, endX, endY], P.bg, 1.8, a, true);
  }
  g.rect([869, 349, 753, 282], P.bg, 1.7, a, true);
  ink(g, 'QᵢKⱼᵀ', 1001, 396, 30, a, P.bg);
  ink(g, 'online softmax', 1262, 396, 27, a, P.bg);
  ink(g, 'Oᵢ', 1515, 396, 31, a, P.bg);
  tensor(g, [923, 453, 157, 87], 3, 5, P.blue, a);
  tensor(g, [1451, 453, 126, 87], 3, 4, P.purple, a);
  for (let j = 0; j < 3; j++) {
    const y = 452 + 31 * j;
    tensor(g, [1193, y, 134, 18], 1, 2, P.green, a * mix(.36, 1, softmax));
  }
  g.line([1096, 499, 1169, 499], P.bg, 2.1, a * fused, true);
  g.line([1347, 499, 1431, 499], P.bg, 2.1, a * softmax, true);
  ink(g, 'score tile', 1002, 581, 24, a, P.bg);
  ink(g, 'max, sum', 1260, 581, 24, a, P.bg);
  ink(g, 'update', 1515, 581, 24, a, P.bg);
  g.rect([917, 447, 169, 99], P.bg, 2.3, a * tile, true, true);
  const spill = a * on(b, 'noSpill'), stop = on(b, 'hbm');
  g.rect([867, 664, 70, 33], P.bg, 1.4, spill, true, true);
  g.line([902, 664, 902, 697], P.bg, 1.2, spill);
  g.line([867, 681, 937, 681], P.bg, 1.2, spill);
  g.line([949, 681, 1149, 681], P.bg, 1.5, spill, true, false, true);
  g.line([1034, 668, 1059, 694], P.coral, 2.7, spill);
  g.line([1034, 694, 1059, 668], P.coral, 2.7, spill);
  ink(g, 'HBM', 1212, 681, 25, spill * stop, P.bg);
  ink(g, 'Dao et al., 2022 · FlashAttention', 1674, 699, 18, a, P.bg, 'right', 'source');
}

function idealTraffic(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  ink(g, 'HBM traffic  ·  BF16', 230, 158, 39, a, P.white, 'left');
  ink(g, '分数矩阵不落显存 · No S×T HBM Spill', 1678, 158, 30, a, P.white, 'right');
  const pairs = [
    {names: ['Q', 'O'], unit: '2BTD', total: '4BTD', cues: ['query', 'output'], sum: 'queryBytes', c: P.gold},
    {names: ['K', 'V'], unit: '2BSD', total: '4BSD', cues: ['key', 'value'], sum: 'kvBytes', c: P.cyan},
  ];
  for (const [i, pair] of pairs.entries()) {
    const y = 239 + 197 * i;
    ink(g, pair.names.join(' + '), 233, y, 38, a, P.white, 'left');
    for (const [j, name] of pair.names.entries()) {
      const x = 237 + j * 255, show = on(b, pair.cues[j]);
      g.rect([x, y + 44, 227, 40], pair.c, 1.5, a, true);
      tensor(g, [x, y + 44, 227, 40], i ? 8 : 4, 6, pair.c, a * show);
      ink(g, name + '   ' + pair.unit, x + 113, y + 124, 26, show * a);
    }
    ink(g, '=', 754, y + 63, 33, a * on(b, pair.sum));
    ink(g, pair.total, 886, y + 63, 41, a * on(b, pair.sum), pair.c);
  }
  // Only a tile lived on chip. The discarded item is a proposed *full*
  // score write, not the Q/O or K/V transfers paid by the lecture ledger.
  const x = 1103, y = 243;
  g.rect([x, y, 237, 141], P.coral, 1.6, a, true, true);
  for (let j = 1; j < 6; j++) g.line([x + j * 39.5, y + 3, x + j * 39.5, y + 138], P.coral, 1.2, .62 * a);
  for (let j = 1; j < 3; j++) g.line([x + 3, y + j * 47, x + 234, y + j * 47], P.coral, 1.2, .62 * a);
  g.line([x + 5, y + 136, x + 232, y + 5], P.white, 2.8, a);
  ink(g, 'S × T', 1492, 280, 42, a, P.coral);
  ink(g, '0 score writes', 1492, 352, 26, a);
  const sum = on(b, 'sum', 20);
  glass(g, [1030, 477, 648, 199], P.blue, a);
  ink(g, 'Ideal HBM bytes', 1354, 526, 30, a);
  ink(g, '4 B D (S + T)', 1354, 611, 50, a * sum, P.gold);
  bracket(g, 232, 954, 660, P.blue, a);
  ink(g, '理想流量 4BD(S+T) · Bytes = 4BD(S + T)', 1678, 752, 31, a * sum, P.white, 'right');
}

export function flashAttention(g: Stage, b: Clock) {
  const paper = on(b, 'paper', 30);
  logicalScores(g, b, until(b, 'paper', 24));
  const age = b.frame - b.row.cues.ledger;
  sourceCutaway(g, b, paper * (1 - ease(age / 23)));
  // Ink exits before the next text occupies the paper. The actual paper edge
  // falls to black, so a bright document is never composited behind white type.
  const noSpill = on(b, 'noSpill');
  ink(g, '分数矩阵不落显存 · No S×T HBM Spill', 259, 681, 25,
    noSpill * until(b, 'ledger'), P.bg, 'left');
  idealTraffic(g, b, ease((age - 23) / 27));
}
