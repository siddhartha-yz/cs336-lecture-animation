import {PALETTE as P} from '../../theme/palette';
import {between, cite, headings, latin, span, trace, type Painter, type Point} from './drawing';

export const gptThreeMixture: Painter = (g, b) => {
  headings(g, b, [
    ['mix', '5 种来源混合配权训练 3000 亿词元', '5-Source Mix, 300B Read'],
    ['classifier', '分类器加模糊去重筛网页', 'Classifier + Fuzzy Dedup'],
    ['mystery', 'Books1 与 Books2 的书目至今成谜', 'Books1 & Books2 Mystery'],
  ]);
  const a = b.fade('mix'), five = b.fade('five', .85), stocked = b.fade('stocked', 1);
  const sources = [
    {name: 'Filtered CC', tokens: 410, color: P.green},
    {name: 'WebText2', tokens: 19, color: P.lightCyan},
    {name: 'Books1', tokens: 12, color: P.purple},
    {name: 'Books2', tokens: 55, color: P.magenta},
    {name: 'Wikipedia', tokens: 3, color: P.blue},
  ];
  const begin = 488, scale = 512 / 410;
  g.glass([230, 179, 899, 86], P.blue, a);
  latin(g, 'Inventory', 259, 222, 37, a, 'left');
  latin(g, 'Billion tokens', 1089, 222, 29, a, 'right');
  g.line([begin, 292, begin, 665], P.gloss, 1.5, a, false, true);
  const manifold = b.fade('weights', 1);
  sources.forEach(({name, tokens, color}, i) => {
    const y = 321 + 78 * i;
    const first = i === 0 ? a : a * (.40 + .60 * five);
    latin(g, name, 250, y, 32, first, 'left');
    g.line([begin, y + 16, begin + 512, y + 16], P.axis, 1, first);
    const length = scale * tokens * five;
    if (length > 0) g.data([begin, y - 14, length, 28], color, .86);
    latin(g, tokens + 'B', 1090, y, 31, five, 'right');
    // Equal-gauge pipes denote source identities. Only the inventory bars carry quantities.
    const inletY = 424 + 22 * i;
    const route: Point[] = [[1118, y], [1150, y], [1250, inletY], [1308, inletY]];
    g.path(route, P.axis, 1.4, a, true);
    trace(g, route, manifold, color, 1, true, 2.5);
  });
  span(g, 1007, 1099, 365, 8, b.fade('table'), 1 - b.fade('dedup'));
  span(g, 249, 1090, 694, 13, b.fade('total'));
  latin(g, '≈499B stocked tokens', 670, 738, 40, stocked);
  latin(g, '?', 438, 477, 38, b.fade('books1'), 'center', P.gloss);
  latin(g, '?', 438, 555, 38, b.fade('books2'), 'center', P.gloss);

  g.glass([1330, 326, 349, 295], P.blue, a * (.42 + .58 * b.fade('gpt')));
  latin(g, 'GPT-3', 1504, 382, 47, a);
  latin(g, '300B', 1504, 472, 58, b.fade('count'));
  latin(g, 'Tokens read', 1504, 557, 30, b.fade('read'));
  latin(g, 'Weighted sampling', 1504, 674, 31, manifold);

  const filtered = b.fade('filtered'), classify = b.fade('classifier'), dedup = b.fade('dedup');
  // The processing path belongs to the web component, separately from the token inventory.
  const rail = 800;
  latin(g, 'Filtered CC', 254, rail, 27, filtered, 'left');
  latin(g, '≈570 GB', 488, rail, 30, b.fade('bytes'));
  trace(g, [[583, rail], [646, rail]], classify, P.gold, 1, true, 2.4);
  latin(g, 'Quality classifier', 784, rail, 27, classify);
  trace(g, [[921, rail], [974, rail]], dedup, P.gold, 1, true, 2.4);
  latin(g, 'Fuzzy dedup', 1097, rail, 27, dedup);
  // Match the two fingerprint traces before releasing a single text stream.
  trace(g, [[1210, 775], [1282, 775], [1384, rail]], b.fade('webtext', .7), P.lightCyan);
  trace(g, [[1210, 816], [1282, 816], [1384, rail]], b.fade('wiki', .7), P.blue);
  trace(g, [[1384, rail], [1637, rail]], between(b, 'wiki', 'mystery'), P.green, 1, true);

  trace(g, [[230, 459], [204, 459], [204, 574], [230, 574]],
    between(b, 'mystery', 'undisclosed'), P.gloss, 1, false, 2.4);
  cite(g, 'Brown et al., 2020 · GPT-3, Table 2', a);
};
