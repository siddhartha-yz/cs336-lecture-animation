import {Stage, Clock, P, between, caliper, cell, glass, ink, mix, on, packet,
  solid, source, trace, until, type Point} from './drafting';

export function billionWord(g: Stage, b: Clock) {
  const dataset = on(b, 'billion'), old = on(b, 'old', 16), result = on(b, 'thirty', 24);
  ink(g, '1BW · News text', 215, 109, 39, until(b, 'billion'), 'left');
  ink(g, '10 亿词新闻语料基准 · One Billion Word Benchmark', 215, 109, 35,
    dataset * until(b, 'thirty'), 'left');
  ink(g, 'One Billion Word Benchmark', 215, 109, 34, result, 'left');
  ink(g, 'Test PPL', 220, 197, 33, 1, 'left');

  const base = 622, unit = 6.9, oldY = base - 51.3 * unit, newY = base - 30 * unit;
  g.line([280, base, 1690, base], P.axis, 2, 1, true, true);
  g.line([280, base, 280, 241], P.axis, 2, 1, true, true);
  for (let tick = 0; tick <= 50; tick += 5)
    g.line([tick % 10 ? 272 : 265, base - tick * unit, 280, base - tick * unit], P.axis, 1.6, 1);
  ink(g, '0', 232, base, 24);
  const left = 502, right = 1285, w = 188;
  g.rect([left, oldY, w, base - oldY], P.lightCyan, 1.6, .58, true);
  solid(g, [left, oldY, w, base - oldY], P.blue, mix(.37, 1, old));
  ink(g, '51.3', left + w / 2, oldY - 53, 58, old, 'center', P.white, 'number');

  // Transfer the previous level as a dashed reference. Only the reported landing gets a readout.
  const projection = between(b, 'drove', 'old'), yy = mix(oldY, newY, result);
  g.line([left + w + 20, oldY, mix(left + w + 20, right + w, projection), oldY],
    P.lightCyan, 1.8, projection, false, true, true);
  g.rect([right, yy, w, base - yy], P.green, 1.6, projection, true, true);
  solid(g, [right, yy, w, base - yy], P.green, result);
  ink(g, '30.0', right + w + 34, newY, 60, result, 'left', P.green, 'number');
  const arrowX = 979;
  g.line([arrowX, oldY + 10, arrowX, mix(oldY + 10, newY, result)], P.gold, 3.2, result, true, true);
  g.line([arrowX + 21, newY, right - 17, newY], P.gold, 1.6, result, false, true, true);
  ink(g, '困惑度从 51.3 降到 30.0 · PPL Drops 51.3 → 30.0', 1698, 135, 30,
    result * until(b, 'proof'), 'right', P.gold);

  ink(g, 'n-gram / Hybrid', left + w / 2, 661, 32, mix(.65, 1, on(b, 'ngram')));
  ink(g, 'CNN + LSTM', right + w / 2, 661, 34, mix(.65, 1, on(b, 'lstm')));
  // A sliding context window on the left. A convolution feeds a recurrent cell on the right.
  for (let i = 0; i < 6; i++) solid(g, [329 + 67 * i, 714, 53, 25], P.lightCyan, mix(.45, 1, on(b, 'ngram')));
  const slide = between(b, 'ngram', 'hybrid');
  caliper(g, 323 + 134 * slide, 520 + 134 * slide, 760, -12, on(b, 'ngram'));
  const conv = on(b, 'conv');
  for (let i = 0; i < 5; i++) solid(g, [1100 + i * 42, 716, 31, 22], P.green, mix(.45, 1, conv));
  caliper(g, 1097, 1220, 757, -11, conv);
  g.line([1324, 727, 1396, 727], P.green, 2.2, conv, true, true);
  glass(g, [1416, 698, 178, 62], P.green, mix(.45, 1, on(b, 'lstm')));
  g.tex('h_t', 1505, 729, 28, 'formula', {color: P.white, a: on(b, 'lstm')});
  g.path([[1594, 729], [1646, 729], [1646, 781], [1505, 781], [1505, 760]], P.green, 2, on(b, 'lstm'), true);
  ink(g, '纯神经模型赢得拐点 · Pure Neural Beats Hybrids', 215, 821, 34, on(b, 'proof'), 'left', P.gold);
  source(g, 'Jozefowicz et al., 2016', on(b, 'author'));
}

function oldSplit(g: Stage, x: number, y: number, name: string, a: number) {
  glass(g, [x, y, 465, 129], P.blue, a);
  ink(g, name, x + 23, y + 39, 32, a, 'left');
  ink(g, 'Train', x + 24, y + 93, 26, a, 'left');
  for (let j = 0; j < 5; j++) solid(g, [x + 118 + j * 20, y + 84, 13, 17], P.blue, a);
  g.line([x + 237, y + 92, x + 307, y + 92], P.lightCyan, 2, a, true);
  ink(g, 'Test', x + 376, y + 93, 27, a);
}

const testSets = ['PTB', 'WikiText-103', '1BW'];
export function webText(g: Stage, b: Clock) {
  const web = on(b, 'web'), zero = on(b, 'zero'), old = mix(1, .43, web);
  ink(g, 'Same corpus', 218, 191, 35, old, 'left');
  oldSplit(g, 218, 264, 'Penn Treebank', old);
  oldSplit(g, 218, 455, 'WikiText-103', old);
  caliper(g, 218, 683, 660, -18, old);
  ink(g, 'Dedicated training splits', 451, 718, 29, old);

  ink(g, '40 GB 网页语料训练 · 40 GB WebText (Reddit)', 1700, 113, 34,
    on(b, 'forty') * until(b, 'ood'), 'right');
  const webAlpha = mix(.44, 1, web);
  glass(g, [832, 187, 868, 113], P.blue, webAlpha);
  ink(g, 'Reddit links', 862, 244, 30, webAlpha, 'left');
  g.line([1058, 244, 1142, 244], P.lightCyan, 2, webAlpha, true, true);
  ink(g, 'WebText', 1184, 244, 38, webAlpha, 'left');
  ink(g, '40 GB', 1664, 244, 40, on(b, 'forty', 16), 'right', P.gold, 'number');
  const trunk: Point[] = [[968, 300], [968, 363], [1028, 421], [1055, 421]];
  g.path(trunk, P.gold, 2.5, webAlpha, true);
  packet(g, trunk, between(b, 'forty', 'billion'), P.gold, web);
  glass(g, [1055, 391, 464, 108], P.gold, mix(.50, 1, on(b, 'model')));
  ink(g, 'GPT-2', 1091, 445, 44, mix(.65, 1, on(b, 'model')), 'left');
  ink(g, '≈1.5B', 1485, 445, 39, on(b, 'billion', 18), 'right', P.gold, 'number');
  ink(g, '1.5B GPT-2 零样本 · GPT-2 1.5B Zero-Shot', 1700, 344, 29,
    zero * until(b, 'ood'), 'right');
  const xs = [921, 1287, 1610];
  testSets.forEach((name, i) => {
    const x = xs[i], y = 675;
    const way: Point[] = [[1287, 499], [1287, 536], [x, 602], [x, y - 12]];
    g.path(way, P.gold, 1.6, .43, true, true);
    trace(g, way, on(b, 'zero', 45 + 12 * i), P.gold, zero * .95);
    packet(g, way, (b.frame / 169 + i * .22) % 1, P.gold, zero);
    cell(g, [x - 96, y, 192, 71], name, P.green, 25, mix(.48, 1, zero));
  });
  ink(g, '开启分布外评测新时代 · Out-of-Distribution Era', 1700, 794, 32, on(b, 'ood'), 'right', P.gold);
  source(g, 'Radford et al., 2019 · GPT-2', on(b, 'year'));
}

export function reversal(g: Stage, b: Clock) {
  const ptb = on(b, 'ptb'), before = on(b, 'fortySix', 14), after = on(b, 'thirtyFive', 14);
  const large = on(b, 'billion'), specialist = on(b, 'specialized'), overlap = on(b, 'caveat');
  ink(g, 'Penn Treebank', 216, 118, 40, mix(.62, 1, ptb), 'left');
  ink(g, 'One Billion Word', 1034, 118, 40, mix(.48, 1, large), 'left');
  const base = 580, leftX = [450, 741], barW = 114, unit = 6.0;
  g.line([239, base, 929, base], P.axis, 2, 1, true, true);
  g.line([239, base, 239, 220], P.axis, 2, 1, true, true);
  ink(g, 'Test PPL', 239, 178, 26, 1, 'left');
  for (let k = 0; k <= 5; k++) g.line([228, base - 60 * k, 239, base - 60 * k], P.axis, 1.5);
  for (const [i, value] of [46, 35].entries()) {
    const x = leftX[i], h = value * unit, c = i ? P.green : P.blue, lit = i ? after : before;
    g.rect([x - barW / 2, base - h, barW, h], c, 1.4, .45, true);
    solid(g, [x - barW / 2, base - h * lit, barW, h * lit], c, lit);
    ink(g, '≈' + value, x, base - h - 45, 49, lit, 'center', i ? P.green : P.white, 'number');
    ink(g, i ? 'Zero-shot GPT-2' : 'In-dist. SOTA', x, 624, 26);
  }
  g.line([538, base - 46 * unit, 619, base - 46 * unit], P.gold, 1.6, before, false, false, true);
  g.line([619, base - 46 * unit, 619, base - 35 * unit], P.gold, 2.4, after, true, true);
  ink(g, '宾州树库零样本反超 · PTB Zero-Shot: ~35 vs ~46', 215, 678, 29, after * until(b, 'caveat'), 'left');

  // Only the ordering is reported for 1BW. The right-hand scale therefore has two
  // named levels and no numerical ticks. Its lengths cannot be read on the PTB axis.
  ink(g, 'PPL order', 1034, 180, 26, mix(.6, 1, large), 'left');
  const ranks = [447, 303], xRank = [1342, 1580];
  for (const [i, y] of ranks.entries()) {
    const x = xRank[i], c = i ? P.green : P.blue;
    ink(g, i ? 'Higher' : 'Lower', 1034, y, 26, large, 'left');
    g.line([1157, y, x - 53, y], c, 1.6, large, false, true, true);
    g.rect([x - 50, y, 100, base - y], c, 1.4, .46, true);
    solid(g, [x - 50, y, 100, base - y], c, specialist);
    ink(g, i ? 'Zero-shot GPT-2' : 'In-dist. SOTA', x, 624, 25, mix(.60, 1, large));
  }
  g.line([1157, base, 1699, base], P.axis, 1.7, 1, false, true);
  ink(g, '10 亿词仍落后同分布冠 · 1BW Trails In-Dist SOTA', 1700, 678, 29, specialist, 'right');

  // The join is unresolved. Neither membership nor an overlap fraction is known.
  const web = on(b, 'web');
  glass(g, [215, 731, 529, 62], P.blue, mix(.36, 1, overlap));
  ink(g, 'Web crawl', 239, 762, 27, mix(.55, 1, overlap), 'left');
  glass(g, [1176, 731, 524, 62], P.green, mix(.36, 1, overlap));
  ink(g, 'Test split', 1677, 762, 27, mix(.55, 1, overlap), 'right');
  for (let i = 0; i < 6; i++) {
    solid(g, [482 + i * 38, 753, 25, 18], P.blue, web);
    solid(g, [1214 + i * 38, 753, 25, 18], P.green, web);
  }
  g.line([763, 762, 901, 762], P.gold, 1.7, overlap, false, true, true);
  g.line([1019, 762, 1157, 762], P.gold, 1.7, overlap, false, true, true);
  ink(g, '?', 960, 762, 39, overlap, 'center', P.gold, 'question');
  ink(g, '网页测试重叠隐忧初现 · Early Overlap Caveat', 216, 839, 32, on(b, 'overlap'), 'left', P.gold);
  source(g, 'Radford et al., 2019', on(b, 'table'));
}
