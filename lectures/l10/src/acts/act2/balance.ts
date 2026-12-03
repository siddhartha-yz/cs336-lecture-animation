import {Clock, Stage, P, before, between, ease, hBracket, math, mix, on, term, tile} from './ink';

const denseBF16 = 989, bandwidth = 3.35, balance = denseBF16 / bandwidth;
const left = 236, right = 1680, axisY = 714;
const axisX = (intensity: number) => mix(left, right, intensity / 380);

function intensityRuler(g: Stage, marker: number, units = 1) {
  g.line([left, axisY, right + 15, axisY], P.lightCyan, 2.2, 1, true, true);
  g.line([left, axisY - 8, left, axisY + 8], P.lightCyan, 2);
  const x = axisX(balance);
  g.line([x, axisY - 55, x, axisY + 12], P.gold, 2.6, marker, false, true, true);
  g.dot(x, axisY, 6, P.gold, marker, true);
  math(g, '0', left, axisY + 44, 29, P.white, units);
  math(g, balance.toFixed(2), x, axisY + 49, 36, P.gold, marker);
  math(g, 'FLOP/byte', right + 15, axisY + 47, 29, P.white, units, 'right');
}

// Verbatim SXM column and bandwidth row from NVIDIA's H100 specifications.
// The dense BF16 numerator belongs to the lecture, outside this excerpt.
function bandwidthExcerpt(g: Stage, paper: number, frame: number) {
  g.paper([219, 224, 763, 330], paper);
  const ink = P.bg;
  math(g, 'H100 SXM', 835, 292, 35, ink, paper);
  g.line([254, 341, 947, 341], ink, 1.2, paper);
  math(g, 'GPU Memory Bandwidth', 260, 410, 35, ink, paper, 'left');
  math(g, '3.35TB/s', 835, 410, 38, ink, paper);
  g.rect([725, 370, 220, 81], P.blue, 2.4, frame * paper, true);
  g.text('NVIDIA · H100', 944, 513, 21, 'source', {font: 'math', align: 'right', color: ink, a: paper});
}

export function hardwareBalance(g: Stage, b: Clock) {
  const specs = on(b, 'chip', 42), mark = on(b, 'balanceNumber', 25);
  const above = on(b, 'above', 40), below = on(b, 'below', 44);
  const rates = before(b, 'above');
  const paper = specs * (1 - on(b, 'perByte', 38));
  term(g, '硬件平衡点', 'Machine balance', 229, 122, 1, b.intro());
  bandwidthExcerpt(g, paper, on(b, 'threePoint'));
  const num = on(b, 'dense'), den = on(b, 'threePoint');
  const seconds = 1 - on(b, 'disappear');
  math(g, 'Dense BF16', 1410, 207, 33, P.lightCyan, on(b, 'h100') * rates);
  math(g, '989 TFLOP', 1418, 319, 53, P.white, num * rates, 'right');
  math(g, '/ s', 1460, 319, 51, P.gold, num * seconds, 'left');
  g.line([1097, 379, 1653, 379], P.white, 2.3, den * rates, false, true);
  math(g, '3.35 TB', 1418, 443, 51, P.white, den * rates, 'right');
  math(g, '/ s', 1460, 443, 51, P.gold, den * seconds, 'left');
  math(g, '≈ ' + balance.toFixed(2) + ' FLOP/byte', 1376, 565, 44, P.gold, mark * rates);
  intensityRuler(g, mark);

  // For a fixed byte transfer, compute time divided by memory time is I / I*.
  // One variable drives both time strips and the indicator on the same linear axis.
  const intensity = mix(mix(balance, 356, between(b, 'above', 'slower')),
    101, between(b, 'below', 'delivered'));
  const barX = 637, barWidth = 593, alpha = above;
  math(g, 't', barX + barWidth, 239, 38, P.white, alpha);
  math(g, 'Compute', barX - 42, 354, 36, P.white, alpha, 'right');
  math(g, 'HBM', barX - 42, 498, 36, P.white, alpha, 'right');
  tile(g, [barX, 331, barWidth * intensity / balance, 46], P.gold, alpha);
  tile(g, [barX, 475, barWidth, 46], P.cyan, alpha);
  g.line([barX + barWidth, 276, barX + barWidth, 311], P.lightCyan, 1.5, alpha, false, true, true);
  g.line([barX + barWidth, 397, barX + barWidth, 455], P.lightCyan, 1.5, alpha, false, true, true);
  const pos = axisX(intensity);
  g.dot(pos, axisY, 9, P.cyan, alpha, true);
  math(g, 'I', pos, axisY - 96, 33, P.cyan, alpha);
  g.line([axisX(balance), axisY - 22, pos, axisY - 22],
    P.lightCyan, 2, alpha * (1 - .45 * below), false, true);
}

export function oneRowAgainstHBM(g: Stage, b: Clock) {
  const one = on(b, 'oneRow'), scan = between(b, 'read', 'singleVector');
  const vector = on(b, 'singleVector', 41), ideal = on(b, 'aboutOne');
  const raise = between(b, 'raising', 'threshold'), lone = between(b, 'lone', 'noBatch');
  const cross = between(b, 'threshold', 'change');
  const i = mix(1 + (balance - 1) * raise + (353 - balance) * cross, 1, lone);
  const bank = (i - 1) / 352, single = one * before(b, 'raising') + on(b, 'noBatch', 15);
  term(g, '矩阵向量积', 'Matrix–vector product', 226, 117, 1, b.intro());
  math(g, 'B ≪ D, F', 1660, 120, 40, P.lightCyan, on(b, 'wide'), 'right');
  const w = 273, x = 766, y = 258, cell = w / 7;
  const sweep = on(b, 'read') * (1 - vector);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
    const read = ease((scan * 8 - c) / 1.1);
    tile(g, [x + c * cell + 1.5, y + r * cell + 1.5, cell - 3, cell - 3],
      P.lightCyan, mix(.18, .97, read));
  }
  g.line([x + w * scan, y - 8, x + w * scan, y + w + 8], P.gold, 3.5, sweep, false, true);
  math(g, 'W[D, F]', x + w / 2, 206, 34, P.lightCyan);
  math(g, 'X', 378, 259, 40, P.cyan);
  math(g, 'Y', 1431, 259, 40, P.green, vector);
  // At B=1 just the first row is present. The two bundles grow in lockstep.
  // The gap denotes the omitted middle rows of a large batch.
  for (let j = 0; j < 5; j++) {
    const a = j === 0 ? 1 : ease(4 * bank - (j - 1) * .48);
    const yy = 328 + j * 38 + (j === 4 ? 50 : 0);
    tile(g, [243, yy, 270, 21], P.cyan, a);
    tile(g, [1290, yy, 281, 21], P.green, vector * a);
  }
  math(g, '⋮', 378, 496, 23, P.cyan, bank);
  math(g, '⋮', 1431, 496, 23, P.green, bank * vector);
  g.line([553, 337, x - 34, 337], P.cyan, 2.5, one, true, true);
  g.line([x + w + 43, 337, 1246, 337], P.green, 2.5, vector, true, true);
  hBracket(g, x, x + w, 564, -10, P.lightCyan, on(b, 'entire'));
  math(g, 'DF', x + w / 2, 603, 32, P.lightCyan, on(b, 'entire'));
  math(g, 'B = 1', 378, 588, 39, P.cyan, single);
  math(g, 'I ≈ B', 378, 588, 39, P.cyan, on(b, 'raising') * before(b, 'lone'));
  intensityRuler(g, 1);
  const cursor = axisX(i);
  g.dot(cursor, axisY, 9, P.cyan, ideal, true);
  math(g, '≈ 1', axisX(1) + 7, axisY - 48, 37, P.cyan, ideal * single);
  // The hardware comparison concerns this multiplication in the wide-weight limit.
  math(g, 'B ≳ 295', 1430, 592, 42, P.gold,
    on(b, 'threshold') * (1 - on(b, 'lone')));
}
