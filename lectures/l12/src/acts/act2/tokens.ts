import {Clock, Stage, P, anchor, bracket, ease, glass, ink, mix, on, travel, until} from './geometry';

// Cell widths are typesetting advances for visible WORDS, not tokenizer boundaries.
// The mass hanging from a group denotes the common coefficient of each scored token in it.
const words = [
  {word: 'Stanford', x: 231, w: 315},
  {word: 'was',      x: 564, w: 192},
  {word: 'founded',  x: 774, w: 323},
  {word: 'in',       x: 1115, w: 180},
  {word: '1885',     x: 1333, w: 350},
];
const first = words[0].x, last = 1683, yearX = words[4].x, seam = 1314;
const top = 377, bottom = 483, rail = 699;

function ribbon(g: Stage, prefix: number, target: number, gold: number, letters: number[]) {
  for (const [i, {word, x, w}] of words.entries()) {
    const a = i === 4 ? target : prefix;
    glass(g, [x, top, w, bottom - top], P.blue, a * (i === 4 ? 1 - gold : 1));
    if (i === 4) glass(g, [x, top, w, bottom - top], P.gold, a * gold);
    ink(g, word, x + w / 2, (top + bottom) / 2, i === 4 ? 53 : 46, letters[i], P.white, 'center', 'sample');
  }
}
function weight(g: Stage, x: number, a: number, drop: number, gold: number) {
  const cy = mix(536, 583, drop);
  g.line([x, bottom + 2, x, cy - 25], P.lightCyan, 1.6, a, false, true);
  g.path([[x - 14, cy - 17], [x - 9, cy - 26], [x + 9, cy - 26], [x + 14, cy - 17]],
    P.white, 1.5, a, true);
  g.data([x - 34, cy - 16, 68, 32], P.blue, .86 * a * (1 - gold));
  g.data([x - 34, cy - 16, 68, 32], P.gold, .86 * a * gold);
}
function coefficientRail(g: Stage, left: number, right: number, a: number) {
  bracket(g, left, right, rail, -19, a);
  for (const {x, w} of words) {
    const cx = x + w / 2;
    const included = ease((cx - left) / 24);
    g.line([cx, rail - 7, cx, rail + 7], P.gold, 1.8, a * included);
  }
}

export function stanfordYear(g: Stage, b: Clock) {
  const phrase = on(b, 'sentence'), score = on(b, 'score'), fact = on(b, 'predict');
  const syntax = on(b, 'syntax'), year = on(b, 'year');
  const prefix = mix(1, .20, syntax);
  ribbon(g, prefix, 1, fact,
    [on(b, 'stanford', 16), on(b, 'stanford', 30), on(b, 'founded', 16), phrase, year]);
  // A fact can take several subword tokens. The five printed word groups never set n.
  glass(g, [232, 170, 779, 101], P.blue, mix(.55, 1, on(b, 'ppl')));
  g.tex(`\\operatorname{PPL}(D) = \\exp\\!\\left(\\frac{-\\ln P(D)}{\\textcolor{${P.gold}}{n}}\\right)`, 265, 220, 32, 'formula', {align: 'left', color: P.white});
  anchor(g, '斯坦福创办年份', 'Stanford Was Founded in 1885', first, 321, 30, year);
  g.tex('D = (x_1, \\dots, x_n)', 265, 320, 30, 'formula', {align: 'left', color: P.lightCyan, a: on(b, 'flip') * until(b, 'stanford')});
  const emphasized = on(b, 'fact');
  bracket(g, yearX, last, 334, 19, fact);
  anchor(g, '年份考事实', 'Only 1885 Tests the Fact', last, 278, 29, emphasized, 'right');
  // The empty balance rail is already under the printed sentence when the words arrive.
  bracket(g, first, last, rail, -19, .63, P.blue);
  const sweep = travel(b, 'score', 'whole');
  for (const [i, {x, w}] of words.entries()) {
    const drop = ease((sweep * 1.7 - i * .15) / .95);
    const cx = x + w / 2;
    weight(g, cx, score * mix(.20, 1, drop), drop, i === 4 ? fact : 0);
    g.line([cx - 34, 609, cx + 34, 609], P.gold, 2.2, on(b, 'equally', 16));
  }
  coefficientRail(g, first, mix(first, last, travel(b, 'all', 'whole')), score);
  g.tex('\\frac{1}{n}', 958, 650, 28, 'formula', {color: P.gold, a: on(b, 'all')});
  ink(g, 'per token', 1091, 650, 26, on(b, 'all'), P.white);
  anchor(g, '全句等权计分', 'Unconditional PPL Charges All', first, 761, 32, on(b, 'unconditional'));
  g.tex('-\\ln P(\\text{token} \\mid \\text{prefix})', last, 759, 28, 'formula', {align: 'right', color: P.lightCyan, a: on(b, 'charge')});
}

export function scoreOnlyAnswer(g: Stage, b: Clock) {
  const cut = on(b, 'scalpel', 56), locked = on(b, 'prefix', 48);
  const count = travel(b, 'measure', 'tokens'), conditional = on(b, 'conditional');
  const unscored = mix(1, .22, locked);
  const full = on(b, 'entire') * until(b, 'prefix');
  ribbon(g, mix(.27, .78, locked), 1, 1, [1, 1, 1, 1, 1]);
  glass(g, [232, 156, 1171, 111], P.blue, mix(.67, 1, conditional));
  g.tex(`\\operatorname{PPL}(A \\mid C) = \\exp\\!\\left(\\frac{-\\ln P(A \\mid C)}{\\textcolor{${P.gold}}{|A|}}\\right)`, 266, 212, 34, 'formula', {align: 'left', color: P.white, a: conditional, write: conditional});
  g.tex('\\operatorname{PPL}(D)', 266, 212, 42, 'formula', {align: 'left', color: P.white, a: until(b, 'conditional')});
  anchor(g, '条件困惑度', 'Conditional Perplexity', first, 311, 30, conditional);

  // The blade travels exclusively down the 38 px inter-word gap.
  const release = travel(b, 'scalpel', 'context'), edge = mix(322, 623, release);
  ink(g, 'D', 955, 644, 29, full, P.lightCyan);
  g.line([seam, 322, seam, edge], P.gold, 1.6, cut * until(b, 'target'), false, true, true);
  g.path([[seam - 8, edge - 24], [seam + 8, edge - 28], [seam + 5, edge - 10],
    [seam - 6, edge + 7], [seam - 8, edge - 24]], P.gold, 2.2, cut * until(b, 'target'), true);

  for (const [i, {x, w}] of words.entries()) {
    const a = i === 4 ? 1 : until(b, 'context', 75);
    weight(g, x + w / 2, a, 1, i === 4 ? 1 : 0);
  }
  bracket(g, first, words[3].x + words[3].w, 539, -16, locked, P.cyan);
  anchor(g, '前缀给定', 'Prefix Held as Context', first, 600, 34, on(b, 'context'));
  g.tex('C', first + 16, 656, 32, 'formula', {color: P.lightCyan, a: on(b, 'semantic')});
  g.tex('P(A \\mid C)', 450, 653, 34, 'formula', {color: P.lightCyan, a: on(b, 'focus') * until(b, 'weight')});
  coefficientRail(g, mix(first, yearX, count), last, mix(unscored, 1, count));
  g.tex('\\frac{1}{|A|}', 1508, 645, 28, 'formula', {color: P.gold, a: on(b, 'target')});
  anchor(g, '只计答案词元', 'Score Only Answer Tokens', last, 763, 31, on(b, 'tokens'), 'right');
  const detail = on(b, 'exact');
  glass(g, [1441, 156, 242, 111], P.gold, detail);
  g.tex('A = (a_1, \\dots, a_m)', 1562, 211, 26, 'formula', {color: P.white, a: detail});
  bracket(g, yearX, last, 335, 18, on(b, 'spot'));
}
