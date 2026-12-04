import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, book, cite, folio, headings, latin, span, trace, type Painter} from './drawing';

export const bertReadsBooks: Painter = (g, b) => {
  headings(g, b, [
    ['recipe', 'BERT 仅靠百科加图书起步', 'BERT: Wikipedia + Books'],
    ['retrace', '图书源于免费自出版抓取', 'Scraped Free Smashwords'],
    ['later', '后因违约下架印证红线', 'Removed Later Over ToS'],
  ]);
  const history = b.fade('history') * (1 - b.fade('recipe', .8));
  const dates = [409, 960, 1511];
  book(g, dates[0], 330, 268, 142, P.lightCyan, history);
  folio(g, 873, 302, 174, 190, P.green, history * b.fade('lineage'));
  [1, .78, .94, .55, .69].forEach((w, i) => {
    g.data([1400, 319 + i * 37, 220 * w, 16], P.purple, .84 * history * b.fade('lineage'));
  });
  trace(g, [[260, 573], [1660, 573]], b.fade('lineage', 2), P.gloss, history, true, 1.6);
  dates.forEach((x, i) => {
    latin(g, ['BERT', 'WebText', 'GPT-3'][i], x, 247, 37, history * b.fade('lineage'));
    g.line([x, 551, x, 592], P.white, 2, history);
    latin(g, ['2018', '2019', '2020'][i], x, 637, 40, history);
  });
  const cursor = mix(409, 1511, between(b, 'date', 'sift')) - 1102 * between(b, 'sift', 'recipe');
  span(g, cursor - 128, cursor + 128, 703, 16, b.fade('date'), history);

  const a = b.fade('recipe', .85), w = b.fade('wiki'), k = b.fade('books');
  const origin = b.fade('retrace'), scr = b.fade('scrape');
  const bx = mix(1318, 824, b.fade('retrace', 1.25));
  g.glass([238, 194, 369, 203], P.blue, a * (.48 + .52 * w));
  latin(g, 'Wikipedia', 424, 254, 38, a);
  folio(g, 358, 300, 131, 72, P.white, a * (.4 + .6 * w));
  g.glass([238, 466, 369, 217], P.green, a * (.48 + .52 * k));
  latin(g, 'BookCorpus', 424, 509, 38, a);
  book(g, 424, 559, 191, 68, P.white, a * (.4 + .6 * k));

  trace(g, [[629, 308], [680, 308], [736, 414], [bx - 22, 414]], b.fade('wiki', .75), P.blue, 1, true);
  trace(g, [[629, 562], [680, 562], [736, 456], [bx - 22, 456]], b.fade('books', .75), P.green, 1, true);
  g.glass([bx, 317, 346, 244], P.blue, a);
  latin(g, 'BERT', bx + 173, 387, 64, a);
  latin(g, '2018', bx + 173, 480, 40, b.fade('bert'));
  span(g, bx + 110, bx + 236, 531, 12, b.fade('bert', .7));

  trace(g, [[424, 705], [424, 753], [1489, 753], [1489, 710]],
    between(b, 'retrace', 'scrape'), P.gold, 1, true);
  latin(g, 'BookCorpus origin', 900, 654, 32, origin);
  latin(g, '2015', 900, 708, 29, b.fade('vintage'), 'center', P.gold);
  g.glass([1302, 389, 376, 299], P.purple, scr);
  latin(g, 'Smashwords', 1490, 445, 42, b.fade('publisher'));
  latin(g, 'Free self-published ebooks', 1490, 516, 27, scr);
  latin(g, '$0', 1490, 605, 53, b.fade('free'));
  span(g, 1402, 1578, 660, 13, b.fade('corpus', .7));

  const stamp = b.fade('remove', .6);
  g.rect([1302, 193, 376, 145], P.coral, 3, stamp, true);
  latin(g, 'Later taken down', 1490, 235, 33, stamp);
  latin(g, 'ToS violation', 1490, 298, 29, b.fade('breach'));
  const rightsPath: [number, number][] = [[1701, 261], [1732, 261], [1732, 605], [1701, 605]];
  g.path(rightsPath, P.axis, 1.4, b.fade('terms') * .65, false, true);
  trace(g, rightsPath, b.fade('rights', 1.1), P.coral, 1, true, 2.5);
  cite(g, 'Devlin et al., 2018 · Zhu et al., 2015', a);
};

export const bookSequence: Painter = (g, b) => {
  headings(g, b, [
    ['scope', '严分原始书库与 BERT 用量', '11,038 Books vs 800M Words'],
    ['pivot', '告别打乱孤立单句旧时代', 'Beyond Isolated Sentences'],
    ['continuous', '喂入连续长文档学连贯性', 'Continuous Document Context'],
  ]);
  const a = b.fade('scope'), comp = b.fade('compare');
  g.glass([240, 208, 689, 201], P.green, a);
  g.glass([1003, 208, 677, 201], P.blue, a * (.42 + .58 * comp));
  latin(g, 'Zhu et al. · BookCorpus, 2015', 584, 254, 33, a);
  latin(g, 'BERT · book subset, 2018', 1341, 254, 33, a * (.5 + .5 * comp));
  g.line([574, 301, 574, 367], P.gloss, 1.4, b.fade('original'));
  latin(g, '11,038 books', 409, 332, 37, b.fade('count'));
  latin(g, '≈985M words', 752, 332, 37, b.fade('words'));
  latin(g, '800M words', 1341, 332, 43, b.fade('used'));
  span(g, 630, 874, 384, 11, b.fade('words'));
  span(g, 1217, 1465, 384, 11, b.fade('used'));
  trace(g, [[952, 330], [980, 330]], b.fade('subset'), P.gold, 1, true, 2);

  const old = between(b, 'shuffle', 'benchmark'), next = b.fade('continuous', .9);
  latin(g, '1BW · Shuffled sentences', 568, 478, 32, a * (.44 + .56 * old));
  latin(g, 'BERT · Continuous document', 1328, 478, 32, a * (.44 + .56 * next));
  const colors = [P.blue, P.green, P.purple];
  const ys = [570, 647, 724], order = [2, 0, 1], widths = [350, 460, 386];
  // Move short strips onto separate tracks before expanding them to sentence length.
  colors.forEach((ink, i) => {
    const sort = ease(old / .55), unfold = ease((old - .55) / .45);
    const y = mix(647, ys[order[i]], sort);
    const x = mix(262 + i * 211, 302 + [0, 44, 19][i], unfold);
    const width = mix(155, widths[i], unfold);
    g.glass([x, y - 20, width, 40], ink, a * (.55 + .45 * old));
    g.line([x + 24, y, x + width - 28, y], P.white, 2, a * .75);
  });
  const pageAlpha = a * (.35 + .65 * next);
  folio(g, 1073, 527, 538, 251, P.lightCyan, pageAlpha, []);
  latin(g, 'Books + Wikipedia', 1342, 559, 23, b.fade('wiki'));
  colors.forEach((ink, i) => {
    const y = 600 + i * 64, reach = [358, 398, 301][i];
    const write = b.fade(i === 0 ? 'continuous' : i === 1 ? 'paragraphs' : 'context', .8);
    g.path([[1036, y - 15], [1045, y - 15], [1045, y + 15], [1036, y + 15]], ink, 2, next);
    g.line([1110, y, 1110 + reach, y], ink, 5, pageAlpha * (.38 + .62 * write));
    g.line([1110, y + 17, 1110 + reach * .65, y + 17], P.white, 2, pageAlpha * (.32 + .68 * write));
    trace(g, [[847, ys[order[i]]], [878, ys[order[i]]], [990, y], [1014, y]],
      next, ink, .84, true, 2);
  });
  trace(g, [[1632, 561], [1658, 561], [1658, 750], [1632, 750]], b.fade('coherence', .7), P.gold);
  cite(g, 'Chelba et al., 2013 · Zhu et al., 2015 · Devlin et al., 2018', a);
};
