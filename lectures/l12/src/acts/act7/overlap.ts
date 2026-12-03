import {P, before, bracket, cell, chip, ease, ink, on, span, term, trace, under,
  type Scene, type Stage, type Point} from './ink';

const origins: Point[][] = [
  [[1020, 327], [1160, 327], [1311, 446], [1488, 446]],
  [[1020, 568], [1160, 568], [1311, 446], [1488, 446]],
];

export const splitSources: Scene = (g, b) => {
  const web = on(b, 'published', 45), old = before(b, 'published', 27);
  const general = on(b, 'general'), exposure = on(b, 'exposure'), correct = on(b, 'correct');
  term(g, '训练测试重叠', 'Train–test overlap', 278, 140, before(b, 'general'));
  term(g, '泛化', 'Generalization', 279, 140, general);
  // Both corpora have the same physical divider. Nothing here encodes split sizes.
  for (const [i, name] of ['ImageNet', 'SQuAD'].entries()) {
    const y = 327 + i * 241;
    const a = old * (.18 + .82 * on(b, i ? 'squad' : 'image'));
    const train = .48 + .52 * on(b, 'train'), test = .48 + .52 * on(b, 'test');
    g.glass([285, y-47, 352, 94], P.blue, a * train);
    g.glass([653, y-47, 352, 94], P.blue, a * test);
    ink(g, name, 285, y-95, 33, a, P.white, 'left');
    ink(g, 'Train', 460, y, 38, a * train);
    ink(g, 'Test', 830, y, 38, a * test);
    g.line([645, y-77, 645, y+77], P.gold, 3, old * (.35 + .65 * on(b, 'split')), false, true);
  }
  g.line([645,404,645,491],P.gold,3,old*on(b,'agreed'),false,true);
  bracket(g, [262, 272, 767, 377], .48 * (1-web), 19, P.blue);
  g.glass([285, 280, 720, 94], P.blue, web);
  g.glass([285, 521, 720, 94], P.blue, web);
  ink(g, 'Published test', 501, 327, 37, web);
  ink(g, 'Training corpus', 510, 568, 37, web);
  ink(g, 'Public web', 285, 231, 32, web, P.lightCyan, 'left');
  const unknown = on(b, 'unknown');
  g.line([799, 375, 799, 519], P.lightCyan, 2.4, web, false, true, true);
  ink(g, '?', 847, 446, 54, web * (.44 + .56 * unknown), P.gold);
  under(g, 285, 1004, 665, web);

  // The two possible histories converge on exactly one unchanged result.
  const cues = ['general', 'exposure'];
  for (const [i, path] of origins.entries()) {
    g.path(path, P.blue, 2, .42 + .45 * web, true, true);
    trace(g, path, on(b, cues[i], 57), P.lightCyan, i ? exposure : general, 3.1, true);
  }
  ink(g, 'Generalization', 1192, 261, 31, general);
  ink(g, 'Prior exposure', 1192, 635, 31, exposure);
  chip(g, 1539, 446, 76, 76, P.gold, .18 + .82 * correct);
  const a = .25 + .75 * correct;
  bracket(g, [1481, 387, 116, 118], a, 19);
  ink(g, 'Correct answer', 1538, 554, 37, a);
  under(g, 1420, 1656, 606, on(b, 'alone'));
};

const rows = [282, 449, 616];
const stripX = 731;
const suffixes = ['₁', '₂', '₃'];

// The outer questions use opposite sidings. Each rigid strip clears the
// stationary middle question before its row changes.
function questionDeck(g: Stage, exchange: number, detail: number, head: number, orderLinks = 0) {
  const across = ease(exchange / .29) - ease((exchange - .71) / .29);
  const vertical = ease((exchange - .29) / .42);
  rows.forEach((baseY, i) => {
    const side = i - 1;
    const x = stripX + 404 * side * across;
    const y = baseY - side * (rows[2] - rows[0]) * vertical;
    g.glass([x - 176, y - 43, 352, 86], P.blue);
    ink(g, 'Q' + suffixes[i], x - 119, y, 35, 1, P.white, 'center', 'formula');
    g.line([x-66, y-26, x-66, y+26], P.lightCyan, 1.6, .72);
    ink(g, 'facts' + suffixes[i], x - 7, y, 26, detail, P.white, 'center', 'formula');
    ink(g, 'answer' + suffixes[i], x + 106, y, 26, detail, P.white, 'center', 'formula');
    chip(g, 118, baseY, 18, 18, P.cyan, .88);
    g.line([138,baseY,535-395*across,baseY],P.blue,1.7,.56,false,true,true);
  });
  g.line([118, 303, 118, 428], P.blue, 1.8, .75, false, true);
  g.line([118, 471, 118, 594], P.blue, 1.8, .75, false, true);
  // Fixed index and read head sit outside the sweep of all three strips.
  g.path([[700, 199], [731, 216], [762, 199]], P.gold, 3.1, head, true);
  g.line([731, 162, 731, 211], P.gold, 3, head, false, true);
  under(g, 543, 918, 700, head);
  for (let i = 0; i < 2; i++) {
    const x = 950;
    const from = rows[2-i], to = rows[1-i];
    g.path([[920, from-15], [x, from-15], [x, to+15]], P.gold, 2.3, orderLinks, true);
    g.line([x, to+15, 919, to+15], P.gold, 2.3, orderLinks, true, true);
  }
}

export const orderQuestion: Scene = (g, b) => {
  const test = on(b, 'test'), score = on(b, 'score');
  const swap = span(b, 'shuffle', 'compare');
  term(g, '整题换序', 'Permutation', 267, 120, before(b, 'compare'));
  term(g, '可交换性', 'Exchangeability', 267, 120, on(b, 'compare'));
  questionDeck(g, swap, .26 + .74 * on(b, 'content'), .38 + .62 * test);
  bracket(g,[94,252,48,394],on(b,'arbitrary')*before(b,'content'),11);
  under(g,683,765,512,on(b,'facts')*before(b,'answer'),P.gold,10);
  under(g,790,891,512,on(b,'answer')*before(b,'same'),P.gold,10);
  bracket(g,[542,392,378,114],on(b,'same')*before(b,'shuffle'),16);
  ink(g, 'Read head', 731, 121, 27, test);
  const unavailable = on(b, 'unavailable') * before(b, 'test');
  g.rect([1328, 226, 318, 78], P.blue, 2, unavailable, true, true);
  ink(g, 'Training corpus  ?', 1487, 265, 29, unavailable);
  const a = .36 + .64 * score;
  g.glass([1380, 393, 269, 112], P.blue, a);
  ink(g, 'p(sequence)', 1515, 449, 37, score, P.white, 'center', 'formula');
  ink(g, 'Sequence score', 1515, 340, 29, score);
  // No route links the score to a particular order during the question.
  ink(g, '?', 1515, 598, 62, on(b, 'ask'), P.gold, 'center', 'question');
  bracket(g, [1362, 374, 305, 150], on(b, 'higher'), 20);
  under(g, 1390, 1638, 681, .20 + .8 * score, P.blue);
};

export const originalOrder: Scene = (g, b) => {
  const canonical = on(b, 'order');
  const report = on(b, 'know', 42), comparison = before(b, 'know')*(1-.82*on(b,'loses'));
  const natural = on(b, 'natural', 34);
  questionDeck(g, 1, 1, 1, natural);
  for (const mark of g.items) mark.a *= 1-.82*report;
  bracket(g,[536,222,390,449],on(b,'exchange')*before(b,'natural'),18,P.lightCyan);
  term(g, '原序偏好', 'Canonical-order preference', 267, 120, comparison);
  term(g, '重叠披露', 'Overlap reporting', 267, 120, report);
  // The permutation null is a set of log scores, with no invented density,
  // likelihood values, or measured detection rate.
  const identified = on(b, 'published', 16);
  ink(g, 'Published order', 1356, 222, 33, canonical * comparison);
  g.glass([1120, 264, 469, 88], P.blue, (.18*canonical + .82*identified) * comparison);
  ink(g, 'log p(Q₁, Q₂, Q₃)', 1354, 308, 41, identified * comparison, P.white, 'center', 'formula');
  chip(g, 1620, 308, 24, 24, P.gold, identified * comparison);
  under(g, 1120, 1590, 379, on(b, 'preference') * comparison);
  const permutation = on(b, 'shuffled', 28);
  ink(g, 'Permutation distribution', 1356, 456, 32, permutation * comparison);
  for (const [i, value] of ['log p(Q₂, Q₁, Q₃)', 'log p(Q₃, Q₂, Q₁)', '…'].entries()) {
    ink(g, value, 1356, 525 + i * 60, 32, permutation * comparison, P.white, 'center', 'formula');
  }
  const examples = permutation * comparison;
  g.path([[1131, 497], [1115, 497], [1115, 667], [1131, 667]], P.blue, 3, examples, true);
  g.path([[1580, 497], [1596, 497], [1596, 667], [1580, 667]], P.blue, 3, examples, true);
  const direction = on(b, 'evidence') * before(b, 'natural');
  g.line([1640, 626, 1640, 374], P.gold, 2.6, direction, true, true);
  ink(g, 'higher', 1671, 477, 26, direction, P.gold, 'left');
  ink(g, 'Prior exposure ?', 1356, 735, 30, on(b,'encountered')*before(b,'loses'), P.gold);
  ink(g, 'Natural order', 729, 755, 28, natural*(1-.82*report), P.gold);

  const estimate = on(b, 'estimate'), interval = on(b, 'interval');
  const example = estimate * before(b, 'reported');
  ink(g, 'Estimate', 1355, 267, 39, example);
  chip(g, 1355, 354, 19, 19, P.gold, example);
  g.line([1202, 354, 1508, 354], P.gold, 2.4, interval * example, false, true);
  for (const x of [1202, 1508]) g.line([x, 338, x, 370], P.gold, 2.4, interval * example);
  ink(g, 'Confidence interval', 1355, 419, 28, interval * example);
  const score = on(b, 'reported');
  g.rect([1107, 485, 498, 176], P.blue, 2, .26*report*(1-on(b,'account')), true);
  cell(g, [1120, 264, 469, 88], 'Reported test score', score, 37);
  under(g,1120,1589,379,on(b,'score')*before(b,'account'));
  ink(g, 'Model provider', 1355, 201, 32, report);
  const account = on(b, 'account');
  g.path([[1355, 353], [1355, 407], [1160, 407], [1160, 485]], P.gold, 2.6, account, true);
  g.glass([1107, 485, 498, 176], P.blue, account);
  ink(g, 'Overlap check', 1356, 533, 34, account);
  ink(g, 'Method  /  Result', 1356, 607, 32, on(b, 'overlap'));
  bracket(g, [1089, 466, 534, 214], on(b, 'checked'), 19);
};
