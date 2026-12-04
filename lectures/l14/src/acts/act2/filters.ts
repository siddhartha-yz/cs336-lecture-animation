import {
  type Scene, type Point, P, between, cell, glass, head, ink, mix, numberOn, packet,
  since, solid, terms, until,
} from './ink';

export const languageGate: Scene = (g, b) => {
  const model = since(b, 'fastText'), sources = since(b, 'sources');
  const rule = since(b, 'dolma'), half = numberOn(b, 'half');
  terms(g, b, ['语种', 'Language'], ['英语门槛', 'English cutoff'], 'dolma');

  const page = 1 - .66 * since(b, 'fastText');
  glass(g, [216, 186, 1488, 151], P.blue, page);
  ink(g, 'The quick brown fox jumps over the lazy dog.', 960, 247, 53, page, P.white, 'center', 'sample');
  const read = 510 + 225 * between(b, 'take', 'english') + 695 * between(b, 'score', 'pages');
  head(g, read, 303, until(b, 'fastText'));

  const names = ['Wikipedia', 'Tatoeba', 'SETimes'];
  const starts = ['wiki', 'tatoeba', 'news'];
  const ends = ['tatoeba', 'news', 'dolma'];
  names.forEach((name, i) => {
    const y = 414 + i * 116;
    const focus = since(b, starts[i], 14) * until(b, ends[i], 14);
    const route: Point[] = [[544, y + 40], [610, y + 40], [680, 546 + (i - 1) * 24], [738, 546 + (i - 1) * 24]];
    g.path(route, P.blue, 2, .18 + .82 * sources);
    packet(g, route, between(b, starts[i], ends[i]), P.gold);
    cell(g, [216, y, 328, 80], name, P.blue, .18 + .82 * focus, 37);
  });
  glass(g, [738, 465, 334, 162], P.blue, .18 + .82 * model);
  ink(g, 'fastText', 905, 510, 35, model);
  ink(g, 'lid.176', 905, 576, 49, numberOn(b, 'languages'), P.white, 'center', 'sample', 'mono');

  g.line([1072, 546, 1232, 546], P.blue, 2, .35 + .65 * model, true);
  const label = since(b, 'english');
  cell(g, [1240, 481, 464, 130], 'English', P.cyan, .18 + .82 * label, 55);
  const toRule = between(b, 'half', 'rule');
  head(g, 1400 + 144 * between(b, 'probability', 'englishRule') - 86 * toRule, 632 + 18 * toRule, rule);

  // Only the rule owns a probability. The rail has no sample point.
  g.line([1212, 704, 1704, 704], P.axis, 2, rule, false, true);
  solid(g, 1458, 697, 246, 14, P.green, half);
  solid(g, 1455, 683, 6, 42, P.green, half);
  ink(g, 'P(English) ≥ 0.5', 1458, 773, 39, half, P.green, 'center', 'formula');
  ink(g, 'Dolma', 1704, 408, 31, rule, P.white, 'right');
};

export const oneLabel: Scene = (g, b) => {
  terms(g, b, ['短文本', 'Short text'], ['语码转换', 'Code-switching'], 'code');
  glass(g, [216, 232, 1488, 227], P.cyan);
  ink(g, 'Hello!', 960, 327, 79, until(b, 'greetings'), P.white, 'center', 'sample');
  ink(g, 'Bonjour!', 960, 327, 79, since(b, 'greetings') * until(b, 'code'), P.white, 'center', 'sample');

  const lyric = since(b, 'code'), english = since(b, 'ends');
  ink(g, 'Feliz Navidad', 618, 327, 62, lyric, P.white, 'center', 'sample');
  ink(g, '…', 956, 327, 47, lyric, P.lightCyan, 'center', 'sample');
  ink(g, 'Merry Christmas', 1313, 327, 60, english, P.white, 'center', 'sample');
  const x = 960 - 342 * between(b, 'code', 'christmas') + 695 * between(b, 'spanish', 'english');
  head(g, x, 403, 1, mix(50, 100, lyric));

  // The whole sentence feeds the same socket, even when the reader crosses the language boundary.
  const route: Point[] = [[505, 459], [505, 502], [857, 564], [857, 614]];
  const other: Point[] = route.map(([px, py]) => [1920 - px, py]);
  g.path(route, P.cyan, 2, .82, true);
  g.path(other, P.cyan, 2, .82, true);
  packet(g, route, between(b, 'few', 'greetings'), P.gold);
  packet(g, other, between(b, 'page', 'single'), P.gold);
  packet(g, route, between(b, 'single', 'question'), P.gold);
  packet(g, other, between(b, 'question', 'errors'), P.gold);
  glass(g, [706, 614, 508, 159], P.blue);
  ink(g, 'label', 848, 693, 48);
  g.line([969, 649, 969, 738], P.blue, 2);
  ink(g, '?', 1087, 693, 66, .30 + .70 * since(b, 'single'), P.white, 'center', 'formula');
  head(g, 1087, 748, since(b, 'single') * until(b, 'errors'), 52);
};

export const mathGate: Scene = (g, b) => {
  terms(g, b, ['数学标记', 'Math markup'], ['困惑度', 'Perplexity'], 'ken');
  ink(g, 'OpenWebMath', 1704, 106, 33, since(b, 'collection'), P.lightCyan, 'right');
  glass(g, [216, 180, 1488, 183], P.blue);
  ink(g, 'The quadratic formula is', 264, 230, 36, 1, P.white, 'left', 'sample');
  ink(g, 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', 264, 302, 38, 1, P.white, 'left', 'sample', 'mono');
  head(g, mix(382, 720, between(b, 'rules', 'markup')), 345, since(b, 'rules') * until(b, 'ken'));
  head(g, mix(370, 950, between(b, 'page', 'math')), 345, since(b, 'page') * until(b, 'collection'));

  const xs = [423, 960, 1497];
  const readers = ['rules', 'ken', 'classifier'];
  xs.forEach((x, i) => {
    const on = since(b, readers[i]);
    const a = .18 + .82 * on;
    const path: Point[] = [[x, 363], [x, 476]];
    g.path(path, P.blue, 2, a);
    packet(g, path, since(b, 'signals', 80, i * 12), P.blue);
    packet(g, path, since(b, readers[i], 50), P.gold);
    glass(g, [x - 207, 476, 414, 155], i === 1 ? P.cyan : P.blue, a);
  });
  ink(g, 'LaTeX', xs[0], 522, 41, .18 + .82 * since(b, 'rules'));
  ink(g, '\\frac     \\sqrt', xs[0], 584, 35, since(b, 'markup'), P.white, 'center', 'sample', 'mono');
  ink(g, 'KenLM', xs[1], 522, 41, .18 + .82 * since(b, 'ken'));
  ink(g, 'Proof-Pile', xs[1], 584, 34, since(b, 'proof'));
  packet(g, [[xs[1], 631], [xs[1], 682]], between(b, 'proof', 'surprise'), P.cyan);
  ink(g, 'fastText', xs[2], 522, 41, .18 + .82 * since(b, 'classifier'));
  ink(g, 's(math)', xs[2], 584, 36, since(b, 'evidence'), P.white, 'center', 'formula');

  const flag = since(b, 'markup'), ruler = since(b, 'perplexity'), limit = numberOn(b, 'limit');
  solid(g, 409, 674, 28, 28, P.green, flag);
  ink(g, 'markup', 423, 751, 33, flag);
  g.line([760, 690, 1160, 690], P.axis, 2, ruler, false, true);
  solid(g, 760, 684, 309, 12, P.cyan, limit);
  g.line([1077, 674, 1077, 706], P.cyan, 2, limit);
  ink(g, 'PPL < 15000', 960, 751, 40, limit, P.cyan, 'center', 'formula');
  head(g, xs[2], 686, since(b, 'evidence'), 66);
  ink(g, 'math score', xs[2], 751, 33, since(b, 'writing'));
};

export const mathThresholds: Scene = (g, b) => {
  terms(g, b, ['条件门槛', 'Conditional cutoff'], ['数学语料', 'Math corpus'], 'collect');
  const x0 = 552, x1 = 1092, outlet = since(b, 'collect');
  const ys = [340, 551];
  const ready = [since(b, 'markup'), since(b, 'without')];
  const positions = [between(b, 'admit', 'low'), between(b, 'without', 'high')];
  const values = [.17, .8];
  ys.forEach((y, i) => {
    const active = ready[i], value = values[i], known = numberOn(b, i ? 'high' : 'low');
    const x = mix(x0, x1, value * positions[i]);
    glass(g, [216, y - 72, 264, 144], P.blue, .26 + .74 * active);
    ink(g, i ? 'No LaTeX' : 'LaTeX', 348, y - 20, 39, .32 + .68 * active);
    ink(g, i ? 'absent' : '\\frac', 348, y + 32, 28, active, P.white, 'center', 'sample', i ? 'math' : 'mono');
    g.line([480, y, x0 - 18, y], P.blue, 2, .6, true);
    g.line([x0, y, x1, y], P.axis, 2, 1, false, true);
    for (let j = 0; j <= 10; j++) {
      const xt = mix(x0, x1, j / 10);
      g.line([xt, y + 10, xt, y + (j % 5 === 0 ? 28 : 19)], P.axis, 1.5);
    }
    ink(g, '0', x0, y + 60, 25, 1, P.white, 'center', 'number');
    ink(g, '1', x1, y + 60, 25, 1, P.white, 'center', 'number');
    solid(g, x, y - 6, x1 - x, 12, P.green, known);
    solid(g, x - 3, y - 28, 6, 55, P.gold, active);
    ink(g, i ? '0.8' : '0.17', x, y - 66, 46, known, P.gold, 'center', 'number');

    const stream: Point[] = [[x1, y], [1144, y], [1220, 434], [1304, 434]];
    g.path(stream, P.green, 3, .18 + .82 * known, true);
    packet(g, stream, since(b, i ? 'high' : 'low', 75), P.green);
  });

  glass(g, [1304, 346, 400, 176], P.green, .18 + .82 * outlet);
  ink(g, 'OpenWebMath', 1504, 393, 37, .24 + .76 * outlet);
  ink(g, '14.7B tokens', 1504, 462, 46, numberOn(b, 'tokens'), P.white, 'center', 'number');
  const corpusRead = 1418 + 84 * between(b, 'tokens', 'rounded') + 88 * between(b, 'rounded', 'compare');
  head(g, corpusRead, 509,
    since(b, 'tokens') * until(b, 'compare'), 44);
  const model = since(b, 'model');
  g.line([1504, 522, 1504, 627], P.green, 2, model, true);
  glass(g, [1304, 635, 400, 116], P.blue, .18 + .82 * model);
  ink(g, '1.4B parameters', 1504, 693, 40, numberOn(b, 'parameters'), P.white, 'center', 'number');
  const others = since(b, 'others');
  glass(g, [552, 642, 540, 130], P.blue, others);
  ink(g, 'Other models', 822, 679, 30, others);
  ink(g, '20× training data', 822, 736, 36, numberOn(b, 'scale'), P.white, 'center', 'number');
};
