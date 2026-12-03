import {P, before, bracket, cell, chip, ease, ink, mix, on, span, term, trace, under,
  type Scene, type Point} from './ink';

const boundary = 824, baseline = 650;
const history: Point[] = [[1500, 632], [1500, 568], [1164, 568], [835, 466],
  [504, 466], [504, 630]];

export const freshAfterCutoff: Scene = (g, b) => {
  const published = on(b, 'published'), provenance = on(b, 'timestamp');
  term(g, '时间切分', 'Temporal holdout', 278, 143, before(b, 'timestamp'));
  term(g, '内容来源', 'Provenance', 278, 143, provenance);
  g.line([275, baseline, 1653, baseline], P.lightCyan, 2.5, .94, true, true);
  g.line([boundary, 223, boundary, 721], P.gold, 3, .38+.62*on(b, 'cutoff'), false, true);
  ink(g, 'Training cutoff', boundary, 764, 32);
  ink(g, 'Training', 449, 712, 30, before(b, 'repo'), P.lightCyan);
  ink(g, 'Publication', 1396, 712, 30, before(b, 'repo'), P.lightCyan);

  const publicTest = before(b, 'fresh');
  cell(g, [371, 362, 266, 88], 'Public test', (.18 + .82 * on(b, 'public')) * publicTest);
  trace(g, [[504, 451], [504, 636]], on(b, 'enter', 58), P.gold, on(b, 'enter') * publicTest, 3, true);

  const positions = [1025, 1264, 1500];
  for (const [i, [cue, label]] of [['web','Web page'],['paper','Paper'],['code','Code']].entries()) {
    const x = positions[i], active = on(b, cue, 16);
    const dim = i === 2 ? 1 : 1 - .82 * on(b, 'repo');
    const a = active * dim;
    const y = 268 + 75 * i + (1-active)*10;
    g.glass([x-105, y-38, 210, 76], P.blue, a);
    const nameAlpha = i === 2 ? before(b, 'repo') : 1;
    ink(g, label, x, y, 32, a * nameAlpha);
    if (i === 2) ink(g, 'Repository', x, y, 32, on(b, 'repo'));
    g.line([x, y+39, x, baseline-13], P.blue, 1.8, a * (.42+.58*published), false, true);
    chip(g, x, baseline, 21, 21, P.cyan, a);
  }
  under(g, 982, 1550, 745, on(b, 'evaluation') * before(b, 'repo'));
  ink(g,'Content date ?',504,468,38,on(b,'content')*before(b,'repo'),P.gold);
  const repo = on(b, 'repo'), older = on(b, 'older', 16);
  ink(g, 'Older repository', 504, 346, 40, older);
  ink(g, 'Original code', 504, 402, 30, older, P.lightCyan);
  const reverse = ease(span(b, 'copied', 'older'));
  trace(g, history, reverse, P.gold, on(b, 'copied'), 3, true);
  chip(g, 504, baseline, 24, 24, P.gold, older);
  ink(g, 'Content date', 504, 712, 33, older);
  ink(g, 'Upload date', 1500, 712, 33, repo);
  bracket(g, [1474, 624, 52, 52], on(b, 'today', 16), 11, P.cyan);
  bracket(g, [478, 624, 52, 52], older, 11);
  under(g, 1393, 1608, 763, on(b,'upload')*before(b,'problem'),P.cyan);
  under(g, 397, 611, 763, on(b,'problem'));
};

export const privateWriting: Scene = (g, b) => {
  const writing = on(b, 'writing'), perplexity = on(b, 'perplexity');
  term(g, '私有评测', 'Private evaluation', 278, 143, before(b, 'writing'));
  term(g, '私人文本', 'Unpublished text', 278, 143, writing);
  // The boundary stays at the last shot's cutoff. Only the score leaves this side.
  g.line([boundary, 223, boundary, 721], P.blue, 3, 1, false, true);
  ink(g, 'Private', boundary-37, 224, 28, 1, P.lightCyan, 'right');
  ink(g, 'Public', boundary+37, 224, 28, 1, P.lightCyan, 'left');
  const sourceRows = [
    {y:323, name:'内部代码', cue:'internal', owner:'company',
      details:[['Unpublished','published'],['Held out','train']]},
    {y:485, name:'未发表退稿', cue:'rejected', owner:'individual',
      details:[['P. Liang','liang'],['Never online','online']]},
  ];
  for (const {y, name, owner, details, cue} of sourceRows) {
    const a = on(b, cue);
    g.glass([287, y-41, 443, 82], P.blue, .18+.36*on(b,owner)+.46*a);
    ink(g, name, 508, y, 33, a);
    for (const [i,[state,word]] of details.entries())
      ink(g,state,393+i*222,y+79,26,on(b,word),P.lightCyan);
  }
  // Token positions are visible, their contents never are.
  const read = on(b, 'writing', 30);
  for (let i = 0; i < 9; i++) g.rect([312+i*47, 635, 34, 31], P.blue, 1.7, .18+.82*read, true);
  g.line([299, 680, 733, 680], P.blue, 2, .24 + .76*read, false, true);
  const x = mix(329, 705, ease(span(b, 'writing', 'text')));
  bracket(g, [x-26, 622, 52, 58], read, 10);
  under(g, 306, 727, 715, perplexity);

  // Question and key sockets have no assigned contents and can be withdrawn.
  const question = before(b, 'questions', 42), key = before(b, 'key', 42);
  cell(g, [1030, 286, 246, 86], 'Question', .69 * question, 33);
  cell(g, [1366, 286, 256, 86], 'Answer key', .69 * key, 33);
  g.line([1279, 329, 1358, 329], P.blue, 2, .69*question, true, true);
  const output: Point[] = [[733, 680], [925, 680], [1010, 565], [1088, 565]];
  g.path(output, P.blue, 1.8, .22+.45*read, true);
  trace(g, output, on(b, 'perplexity', 50), P.gold, perplexity, 2.8, true);
  g.glass([1106, 505, 462, 119], P.blue, .18+.82*perplexity);
  ink(g, 'log p(x)', 1337, 565, 57, perplexity, P.white, 'center', 'formula');
  ink(g, 'Σᵢ log p(xᵢ | x₁ … xᵢ₋₁)', 1337, 708, 36, on(b, 'measure'), P.white, 'center', 'formula');
  bracket(g, [1090, 489, 494, 151], on(b, 'probability', 20), 19);
};
