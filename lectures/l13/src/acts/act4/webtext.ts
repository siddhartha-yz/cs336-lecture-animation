import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, cite, folio, headings, latin, span, trace, type Painter, type Point} from './drawing';

export const redditPoints: Painter = (g, b) => {
  headings(g, b, [
    ['web', '借 Reddit 3 赞筛选外链', 'Reddit Posts ≥ 3 Karma'],
    ['remember', '抓取外链指向的目标网页', 'Linked Destination Pages'],
    ['yield', '约 800 万份文档与 40 GB 语料', '~8M Docs / 40 GB WebText'],
  ]);
  const a = b.fade('web'), crowd = b.fade('crowd'), post = a * (.50 + .5 * crowd);
  g.glass([236, 235, 390, 369], P.blue, post);
  latin(g, 'Reddit post', 431, 285, 42, a);
  g.line([270, 335, 592, 335], P.lightCyan, 1.8, post);
  const votes = b.fade('threshold', .8);
  for (let i = 0; i < 3; i++) {
    const y = 473 - i * 38 - 8 * votes;
    g.path([[284, y + 10], [305, y - 8], [326, y + 10]], P.gold, 3.4, post * (.2 + .8 * votes));
  }
  [.91, 1, .65].forEach((fraction, i) => {
    g.line([368, 387 + i * 41, 368 + 208 * fraction, 387 + i * 41], P.white, 3, post);
  });
  latin(g, 'Outbound link', 431, 553, 30, b.fade('links'));
  latin(g, 'Votes on Reddit', 431, 645, 29, b.fade('votes'));

  const gate = b.fade('proxy'), open = between(b, 'threshold', 'trust');
  latin(g, 'Vote threshold', 858, 266, 31, gate);
  latin(g, '≥ 3 karma', 858, 339, 44, votes);
  span(g, 758, 958, 392, 13, votes);
  const y = 462;
  g.data([845, 417, 26, mix(43, 20, open)], P.gold, .84 * gate);
  g.data([845, mix(464, 503, open), 26, mix(88, 49, open)], P.gold, .84 * gate);
  const link: Point[] = [[648, y], [744, y], [800, y], [997, y], [1050, 428], [1132, 428]];
  g.path(link, P.axis, 1.5, b.fade('raw'), false, true);
  trace(g, link, between(b, 'threshold', 'point'), P.gold, 1, true);

  const target = b.fade('target'), fetch = b.fade('fetch', 1);
  g.glass([1155, 235, 526, 369], P.green, a * (.28 + .72 * target));
  latin(g, 'Linked page', 1418, 285, 42, a * (.6 + .4 * target));
  folio(g, 1280, 351, 276, 195, P.white, a * (.48 + .52 * target), [1, .73, .92, .55]);
  latin(g, 'Text from linked pages', 1418, 645, 29, fetch);
  trace(g, [[600, 645], [1202, 645]], fetch, P.gold, 1, true, 2);
  trace(g, [[1642, 627], [1642, 661]], fetch, P.green, 1, true);
  const collect = b.fade('yield');
  g.glass([236, 683, 1445, 103], P.blue, a * (.20 + .8 * collect));
  latin(g, 'GPT-2 · WebText', 475, 734, 36, b.fade('model'));
  g.line([738, 705, 738, 764], P.gloss, 1.5, collect);
  g.line([1262, 705, 1262, 764], P.gloss, 1.5, collect);
  latin(g, '≈8M documents', 996, 734, 40, b.fade('documents'));
  latin(g, '40 GB', 1470, 734, 44, b.fade('bytes'));
  cite(g, 'Radford et al., 2019 · GPT-2', a);
};

export const openwebtextTrace: Painter = (g, b) => {
  headings(g, b, [
    ['closed', '社区顺外链复刻开源版', 'OpenWebText Replication'],
    ['extract', '抽正文筛英语加近似去重', 'Extract, English & Dedup'],
    ['pattern', '寻找衡量好文本的标尺', 'Finding a Quality Proxy'],
  ]);
  const a = b.fade('closed'), locked = b.fade('lock'), replica = b.fade('replica');
  g.glass([242, 202, 350, 347], P.axis, a * .86);
  latin(g, 'WebText', 417, 274, 41, a);
  const shackle: Point[] = Array.from({length: 23}, (_, i) => {
    const phi = Math.PI + Math.PI * i / 22;
    return [417 + 43 * Math.cos(phi), 391 + 52 * Math.sin(phi)];
  });
  g.path(shackle, P.gloss, 5, locked);
  g.glass([350, 391, 134, 69], P.gloss, locked);
  g.dot(417, 417, 7, P.white, locked);
  g.line([417, 423, 417, 435], P.white, 3, locked);
  latin(g, 'Unreleased corpus', 417, 503, 28, locked);

  latin(g, 'OpenWebText', 1179, 251, 44, b.fade('opened'));
  const centers = [765, 1041, 1317, 1593];
  const labels = ['Reddit links', 'Extract text', 'English filter', 'Near-dedup'];
  const cues = ['retrace', 'extract', 'english', 'dedup'];
  centers.forEach((x, i) => {
    const lift = b.fade(cues[i], .65), opacity = replica * (.32 + .68 * lift);
    latin(g, labels[i], x, 526, 28, opacity);
    if (i > 0) trace(g, [[x - 181, 403], [x - 105, 403]], lift, P.gold, 1, true, 2.6);
  });
  const r = b.fade('retrace');
  folio(g, 696, 333, 89, 109, P.blue, replica * (.35 + .65 * r));
  trace(g, [[731, 467], [800, 467], [833, 433]], r, P.lightCyan, 1, true);
  folio(g, 964, 315, 152, 154, P.lightCyan, replica * (.35 + .65 * b.fade('extract')), []);
  [.80, 1, .66].forEach((w, i) => {
    const y = 364 + 32 * i;
    trace(g, [[986, y], [986 + 106 * w, y]], b.fade('extract', .8), P.white, 1, false, 3);
  });
  g.glass([1233, 351, 168, 106], P.green, replica * (.35 + .65 * b.fade('english')));
  latin(g, 'EN', 1317, 404, 46, replica);
  const merge = between(b, 'dedup', 'copies');
  folio(g, mix(1496, 1539, merge), mix(321, 337, merge), 105, 117, P.purple, replica * (1 - merge) * .72);
  folio(g, mix(1578, 1539, merge), mix(362, 337, merge), 105, 117, P.purple, replica);

  const meter = b.fade('pattern'), proxy = b.fade('reference');
  const ticks = [414, 959, 1504];
  g.line([244, 671, 1680, 671], P.gloss, 1.4, a * .38, false, true);
  trace(g, [[244, 671], [1680, 671]], meter, P.gloss, 1, false, 2);
  ['Crowd upvotes', 'Statistical LM', 'Explicit rules'].forEach((name, i) => {
    g.line([ticks[i], 653, ticks[i], 688], P.white, 2, a * (.36 + .64 * meter), false, true);
    const selected = b.fade(i === 0 ? 'crowd' : i === 1 ? 'next' : 'reference');
    latin(g, name, ticks[i], 740, 32, a * (.36 + .42 * meter + .22 * selected));
  });
  const index = mix(ticks[0], ticks[1], between(b, 'next', 'scale'));
  span(g, index - 145, index + 145, 788, 15, proxy);
  g.dot(index, 671, 7, P.gold, b.fade('votes'), true);
  cite(g, 'Gokaslan & Cohen, 2019 · OpenWebText', a);
};
