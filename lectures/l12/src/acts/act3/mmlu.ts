import {type Painter, at, between, block, brackets, ease, face, headings, ink, lettering,
  mix, P, percentAxis, plotY, span, trace} from './marks';

const subjects = ['High school mathematics', 'U.S. history', 'Law', 'Morality'];

export const examSetter: Painter = (g, b) => {
  headings(g, b, ['考试基准', 'Exam benchmark'], ['答案键', 'Answer key'], 'key');
  // The subjects move through one die. The key moves without exposing which hole is correct.
  const position = at(b, 'subject', 80) + at(b, 'preparation', 82) + at(b, 'write', 84)
    - 3 * between(b, 'borrow', 'first');
  subjects.forEach((s, i) => {
    const distance = i-position, center = 456 + 105*distance;
    const focus = 1-ease(Math.abs(distance));
    const edge = ease((center-185)/58) * ease((806-center)/48);
    face(g, [286, center-40, 526, 80], s, P.blue, edge*mix(.18, 1, focus), 34);
  });
  brackets(g, [266, 403, 565, 106], 1);
  const feed: [number, number][] = [[844, 456], [925, 456], [925, 366], [979, 366]];
  g.path(feed, P.blue, 2, .55, true);
  trace(g, feed, at(b, 'setter', 80), P.gold);
  trace(g, feed, at(b, 'work', 78), P.gold);

  g.glass([992, 241, 644, 460], P.blue, .95);
  ink(g, 'Multiple choice', 1032, 297, 36, {align: 'left'});
  const lock = between(b, 'align', 'grade');
  const lift = mix(114, 0, lock);
  for (let i = 0; i < 4; i++) {
    const x = 1064 + 138*i;
    ink(g, 'ABCD'[i], x+41, 386, 37, {role: 'sample'});
    g.rect([x+16, 444, 50, 50], P.lightCyan, 2, 1);
    g.rect([x+7, 435+lift, 68, 68], P.gold, 2, mix(.18, 1, at(b, 'key')));
    block(g, [x+33, 527+lift, 16, 6], P.gold, at(b, 'key'));
  }
  const stencil = at(b, 'key');
  span(g, 1063, 1560, 565+lift, P.gold, stencil, -10);
  ink(g, 'Answer key', 1309, 632, 31, {a: ease((lock-.78)/.22)});
  const [languageModel, firstItem] = lettering(at(b, 'first', 36));
  ink(g, 'Language model', 1312, 771, 31, {a: at(b, 'model')*languageModel});
  ink(g, 'First question', 1312, 771, 31, {a: firstItem});
};

export const fewShot: Painter = (g, b) => {
  headings(g, b, ['多学科测验', 'MMLU'], ['少样本提示', 'Few-shot prompting'], 'named');
  const settle = at(b, 'mmlu', 100);
  const named = at(b, 'named', 58), browse = 1-named;
  // These marks are a count of subjects. No position here purports to be a subject's rank.
  const rail = ease((settle-.10)/.9), sweep = at(b, 'subjects', 70);
  for (let i = 0; i < 57; i++) {
    const y = 222 + 9*i, width = i%10 === 0 || i === 56 ? 73 : 47;
    const lit = ease((57*sweep-i)/2);
    block(g, [390-width, y, width, 3.5], P.gold, rail*mix(.18, 1, lit));
  }
  ink(g, '2020', 1626, 111, 37, {a: at(b, 'year', 12)*(1-at(b,'model')), align: 'right', role: 'number'});
  ink(g, '57', 453, 473, 77, {a: at(b, 'subjects', 12), color: P.gold, align: 'left', role: 'number'});
  ink(g, 'subjects', 454, 542, 30, {a: at(b, 'subjects'), align: 'left'});
  const browseFocus = ['maths', 'history', 'law', 'morality'].map(c => at(b, c, 16));
  const gathered = at(b, 'gather', 82)*(1-at(b,'model'));
  subjects.forEach((s, i) => {
    const select = i === 3 ? browseFocus[i] : browseFocus[i]*(1-browseFocus[i+1]);
    const focus = i === 0 ? Math.max(1-browseFocus[1], named) : select;
    const a = (i === 0 ? 1 : browse) * mix(.18, 1, focus);
    face(g, [mix(286, 697, settle), mix(416+i*105, 205+i*130, settle), 526, 80], s, P.blue, a, 34);
    const y = 245 + i*130;
    const sourcePath: [number, number][] = i === 0 ? [[1311,y],[1239,y]]
      : [[1450,302],[1450,y],[1239,y]];
    g.path(sourcePath, P.blue, 1.7, gathered*.58, true);
    trace(g, sourcePath, at(b,'gather',65+i*21), P.cyan, gathered);
  });
  // The bracket opens around the register as it travels, never across the subject names.
  brackets(g, [mix(265,676,settle), 187, mix(1354,950,settle), 566], settle, P.blue, 22);
  const [fluency, collected] = lettering(at(b, 'students', 48));
  const [sources, model] = lettering(at(b, 'model'));
  ink(g, 'Fluent English?', 1421, 245, 31, {a: at(b, 'fluent')*fluency});
  face(g, [1328, 206, 247, 79], 'Public sources', P.blue, collected*sources, 30);
  face(g, [1328, 206, 247, 79], 'GPT-3', P.blue, model);

  const questions = at(b, 'examples', 50), answers = at(b, 'answers', 35);
  const fresh = at(b, 'newQuestion', 36), context = mix(1, .18, fresh);
  for (let i = 0; i < 3; i++) {
    const y = 352 + 130*i;
    const showQ = i === 2 ? fresh : ease((questions*1.5-.50*i))*context;
    const showA = i === 2 ? fresh : ease((answers*1.5-.5*i))*context;
    // Hendrycks et al., Fig. 1a (the prompt shown in class). Retypeset only the
    // operands and the two provided answers. The third completion stays sealed.
    if (i < 2) {
      const question = i === 0 ? 'Count {25, 26, …, 100}' : 'i + i² + … + i²⁵⁹';
      face(g, [711, y, 526, 80], question, P.cyan, showQ, 33);
    } else {
      g.glass([711, y-20, 526, 117], P.cyan, .95*showQ);
      ink(g, '4 daps = 7 yaps     5 yaps = 3 baps', 974, y+12, 26, {a:showQ, role:'sample'});
      ink(g, '42 baps = ? daps', 974, y+62, 33, {a:showQ, role:'sample'});
    }
    const route: [number, number][] = [[1250,y+38],[1312,y+38]];
    g.line([1250,y+38,1312,y+38], P.cyan, 1.8, showQ, true);
    trace(g, route, i === 2 ? at(b, 'knowledge', 55) : answers, P.gold, showQ);
    if (i < 2) face(g, [1330, y, 231, 80], i === 0 ? 'B  ·  76' : 'A  ·  −1', P.cyan, showA, 34);
    else {
      g.rect([1330, y, 231, 76], P.gold, 2.3, showA, true, true);
      brackets(g, [1318, y-13, 255, 102], at(b, 'reasoning', 20));
    }
  }
  brackets(g, [690,333,896,244], at(b,'context',25)*(1-fresh), P.gold, 13);
};

export const ceiling: Painter = (g, b) => {
  headings(g, b, ['随机猜测', 'Chance'], ['饱和', 'Saturation'], 'later');
  percentAxis(g, 405, 969, [0, 100]);
  ink(g, 'MMLU accuracy', 405, 184, 34, {align: 'left'});
  const guess = at(b, 'chance', 14), yGuess = plotY(25);
  g.line([405, yGuess, 970, yGuess], P.gold, 2, mix(.18, 1, guess), false, true, true);
  ink(g, '25%', 372, yGuess, 26, {a: guess, align: 'right', role: 'number'});
  ink(g, '1 / 4', 944, yGuess+39, 31, {a: guess, align: 'right', color: P.gold, role: 'formula'});

  // The lecture supplies an ordering for the two early models, not measured coordinates.
  const read = at(b, 'opening', 56), [ordered, detail] = lettering(read);
  const small = at(b, 'small'), large = at(b, 'large'), better = at(b, 'better');
  const compare = (y: number, name: string, sign: string, ref: string, a: number, relation: number) => {
    face(g, [1014, y, 302, 93], name, P.blue, a, 32);
    ink(g, sign, 1374, y+46, 42, {a: a*relation, color: P.green, role: 'formula'});
    face(g, [1434, y, 250, 93], ref, P.blue, a, 30);
  };
  compare(322, 'Small models', '≳', 'Chance', ordered*mix(.18, 1, small)*mix(1, .18, better), at(b,'barely',16));
  compare(487, 'Large GPT-3', '>', 'Small models', ordered*mix(.18, 1, large), better);
  span(g, 1015, 1650, 671, P.blue, ordered*at(b, 'sensible'), -12);
  ink(g, 'Few-shot prompt', 1329, 720, 30, {a: ordered*at(b, 'prompt')});

  const band = at(b, 'nineties', 15), high = plotY(100), low = plotY(90);
  block(g, [535, high, 349, low-high], P.green, band);
  g.line([405, low, 513, low], P.green, 1.8, band);
  ink(g, '90%', 371, low, 24, {a: band, align: 'right', role: 'number'});
  const rem = at(b, 'headroom', 46);
  brackets(g, [512, high-9, 395, low-high+18], rem, P.gold, 14);
  const lookup: [number, number][] = [[891, (high+low)/2], [947, (high+low)/2], [947, 464], [1021, 464]];
  trace(g, lookup, read, P.green);
  face(g, [1040, 338, 560, 98], 'Individual prediction', P.blue, detail);
  face(g, [1040, 520, 560, 98], 'Answer key', P.blue, detail);
  ink(g, '≠', 1320, 478, 48, {a: at(b, 'errors', 16), color: P.coral, role: 'formula'});
  const narrow = between(b, 'headroom', 'narrow');
  span(g, 678, mix(678, 884, narrow), 211, P.gold, rem, 11);
  block(g, [1588,669,20,20], P.coral, at(b, 'errors', 16));
  ink(g, '0 / 1', 1556, 679, 33, {a: at(b,'errors',16), align:'right', role:'number'});
};
