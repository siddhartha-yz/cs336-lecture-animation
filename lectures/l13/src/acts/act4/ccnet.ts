import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, cite, folio, headings, latin, span, trace, type Painter, type Point} from './drawing';

export const ccnetLanguages: Painter = (g, b) => {
  headings(g, b, [
    ['ccnet', '专为多语种与低资源打造', 'Built for Low-Resource Langs'],
    ['normalize', '规范化段落去重加判语种', 'Paragraph Dedup + fastText'],
    ['score', '摆脱脆弱的纯英语手工法', 'Beyond English-Only Hacks'],
  ]);
  const a = b.fade('ccnet'), norm = b.fade('normalize', 1), dedup = b.fade('dedup', 1);
  latin(g, 'CCNet · 2019', 1000, 242, 32, b.fade('project'));
  latin(g, 'Raw Common Crawl', 405, 235, 33, a);
  folio(g, 246, 313, 317, 365, P.blue, a, []);
  const colors = [P.lightCyan, P.purple, P.green, P.purple];
  colors.forEach((color, i) => {
    const duplicate = i === 3;
    const x = mix(288 + [10, 0, 19, 7][i], 290, norm);
    const y = 379 + i * 75 + (duplicate ? 30 * dedup : 0);
    const ink = a * (duplicate ? 1 - .88 * dedup : 1);
    const width = [194, 161, 181, 161][i];
    g.line([x, y, x + width, y], color, 4, ink);
    g.line([x, y + 16, x + width * .71, y + 16], color, 2, ink);
  });
  const pipe = b.fade('pipeline');
  trace(g, [[584, 503], [630, 503]], b.fade('crawl'), P.blue, 1, true);
  g.path([[659, 325], [688, 325], [688, 678], [659, 678]], P.gold, 3, a * (.30 + .70 * pipe), true);
  g.path([[739, 325], [713, 325], [713, 678], [739, 678]], P.blue, 2.6, a * (.36 + .64 * norm), true);
  [401, 503, 605].forEach((y, i) => {
    const x = mix(658, 723, dedup);
    g.line([x - 23, y, x + 23, y], colors[i], 5, norm);
  });
  latin(g, 'Normalize', 700, 242, 31, pipe);
  latin(g, 'Paragraph dedup', 696, 739, 29, pipe);
  trace(g, [[753, 503], [851, 503]], b.fade('classify', .75), P.gold, 1, true);

  const classify = b.fade('classify'), route = b.fade('route');
  g.glass([874, 409, 246, 188], P.blue, a * (.40 + .60 * classify));
  latin(g, 'fastText', 997, 472, 42, a * (.6 + .4 * classify));
  latin(g, 'Language ID', 997, 540, 28, a * (.6 + .4 * classify));
  const ys = [327, 504, 681], names = ['English', 'Urdu', 'Other languages'];
  const langs = [P.lightCyan, P.green, P.purple];
  ys.forEach((y, i) => {
    const local = b.fade(i === 1 ? 'urdu' : 'multilingual');
    const branch: Point[] = [[1142, 503], [1173, 503], [1263, y], [1321, y]];
    g.path(branch, P.axis, 1.6, a);
    trace(g, branch, route, langs[i], 1, true, 2.5);
    g.glass([1344, y - 59, 336, 118], langs[i], a * (.24 + .76 * local));
    latin(g, names[i], 1370, y, 29, a * (.5 + .5 * local), 'left');
    // The same scoring instrument is installed on each language outlet.
    const score = b.fade(i === 0 ? 'score' : i === 1 ? 'statistical' : 'transfer');
    for (let j = 0; j < 3; j++) {
      g.line([1605, y + 23 - j * 17, 1649 - j * 8, y + 23 - j * 17], P.gold, 2.4, score);
    }
  });
  trace(g, [[1702, 268], [1725, 268], [1725, 740], [1702, 740]], b.fade('englishOnly', 1),
    P.gold, 1 - b.fade('score'));
  span(g, 1344, 1680, 767, 12, b.fade('statistical'));
  latin(g, 'Statistical quality score', 1512, 808, 28, b.fade('score'));
  cite(g, 'Wenzek et al., 2019 · CCNet', a);
};

export const wikiAsReference: Painter = (g, b) => {
  headings(g, b, [
    ['reference', '维基 5 元模型作统计标尺', 'Wikipedia KenLM 5-Gram'],
    ['score', '按困惑度留类维基网页', 'Keep Wikipedia-Like Pages'],
    ['extra', '语料扩充后的 BERT 超越纯百科', 'Outperforms Wiki-Only BERT'],
  ]);
  const a = b.fade('reference'), wiki = b.fade('wiki'), train = b.fade('train');
  g.glass([240, 201, 882, 217], P.blue, a);
  latin(g, 'Wikipedia', 278, 245, 37, a, 'left');
  latin(g, 'Target language', 1091, 245, 28, b.fade('language'), 'right');
  const step = 89, width = 66, x0 = 286;
  for (let i = 0; i < 9; i++) {
    g.data([x0 + step * i, 310, width, 42], P.lightCyan, a * (.30 + .56 * wiki));
  }
  // Exactly five adjacent word cells fit under the model window at either resting position.
  const left = x0 + step * 4 * between(b, 'gram', 'score');
  span(g, left - 5, left + 4 * step + width + 5, 383, 16, b.fade('kenlm'), a);
  latin(g, 'KenLM · 5-gram', 681, 462, 31, train);

  const score = b.fade('score'), sieve = between(b, 'score', 'keep'), pass = b.fade('keep', 1.1);
  const sx = mix(756, 800, sieve);
  g.glass([sx - 15, 508, 30, 252], P.gold, a * (.27 + .73 * score));
  const stamps = ['High perplexity', 'Low perplexity'];
  [568, 704].forEach((y, i) => {
    const ink = i === 0 ? P.coral : P.green;
    const feed = b.fade('perplexity', .9);
    folio(g, 260 + 24 * feed, y - 44, 115, 88, ink, a * (.45 + .55 * score),
      i === 0 ? [.24, .97, .41, .74] : [1, .92, .68]);
    latin(g, stamps[i], 551, y - 35, 29, a * (.60 + .40 * score));
    trace(g, [[424, y + 20], [sx - 58, y + 20]], feed, ink, 1, true, 2.6);
  });
  const stop = b.fade('keep');
  g.path([[sx - 47, 573], [sx - 30, 599]], P.coral, 3.5, stop);
  g.path([[sx - 47, 599], [sx - 30, 573]], P.coral, 3.5, stop);
  trace(g, [[sx + 36, 724], [948, 724]], pass, P.green, 1, true);
  folio(g, 974, 666, 132, 96, P.green, b.fade('resemble'), [1, .92, .68]);

  const extra = b.fade('extra'), compare = b.fade('compare', 1.1);
  latin(g, 'BERT performance', 1438, 250, 37, a);
  latin(g, 'Relative order', 1438, 311, 27, a);
  g.path([[1218, 345], [1218, 658], [1678, 658]], P.gloss, 2, a, true);
  // An ordinal comparison: the source supplies the ordering, with no numerical score scale.
  const base = 130 * b.fade('ruler', .85), gain = 129 * compare;
  if (base > 0) g.data([1283, 657 - base, 108, base], P.lightCyan, .84 * a);
  const high = (130 + gain) * extra;
  if (high > 0) g.data([1502, 657 - high, 108, high], P.green, .88 * a);
  latin(g, 'Wiki only', 1337, 711, 28, a);
  latin(g, 'CCNet + Crawl', 1556, 711, 27, a);
  trace(g, [[1630, 527], [1655, 527], [1655, 398], [1630, 398]], between(b, 'compare', 'reuse'), P.gold);
  cite(g, 'Wenzek et al., 2019 · CCNet', a);
};
