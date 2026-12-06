import {Stage, Clock, P, bead, between, caliper, cell, clamp, ease, glass, ink, mix, on,
  solid, until, type Point} from './drafting';

// An unlabeled probability-mass construction, not measurements of a named corpus.
// The second shot takes the logarithm of the very same five lengths.
const factors = [.72, .43, .81, .53, .67];
const losses = factors.map(p => -Math.log(p));
const joint = factors.reduce<number[]>((out, p) => [...out, out[out.length - 1] * p], [1]);
const subs = ['1', '2', '3', '4', '5'];
const centers = factors.map((_, i) => 310 + i * 145);
const tokenY = 231, base = 621;

function tokenTape(g: Stage, active: number, a: number, focus: number) {
  caliper(g, 240, 960, 189, 15, a);
  for (const [i, x] of centers.entries()) {
    glass(g, [x - 50, tokenY, 100, 74], P.blue, a);
    g.tex(`x_${subs[i]}`, x, tokenY + 37, 34, 'formula', {color: P.white, a});
    if (i < centers.length - 1) g.line([x + 52, tokenY + 37, x + 92, tokenY + 37], P.lightCyan, 2, a);
  }
  const x = centers[0] + 145 * active;
  g.path([[x - 43, 323], [x - 43, 335], [x + 43, 335], [x + 43, 323]], P.gold, 2.6, focus, true);
}

export function corpusMass(g: Stage, b: Clock) {
  const dist = on(b, 'distribution'), held = on(b, 'held'), observed = on(b, 'mass');
  const read = 4 * between(b, 'mass', 'perplexity');
  ink(g, 'Language model', 215, 111, 40, until(b, 'distribution'), 'left');
  ink(g, '语言模型即序列分布 · Distribution p(x) Over Tokens', 215, 91, 34,
    dist * until(b, 'likelihood'), 'left');
  const train = on(b, 'pretraining'), test = on(b, 'measureTest');
  ink(g, 'Training set', 239, 95, 30, train, 'left');
  g.line([448, 95, 522, 95], P.gold, 2.2, test, true);
  ink(g, 'Held-out test set', 549, 95, 30, test, 'left', P.gold);
  g.tex('D = (x_1, \\dots, x_n)', 600, 151, 31, 'formula', {color: P.white, a: held});
  tokenTape(g, read, mix(.58, 1, held), held);

  // One column is a full conditional distribution (unit mass); only the observed token is colored.
  g.tex('p_t = p(x_t \\mid x_1, \\dots, x_{t-1})', 243, 386, 32, 'formula', {align: 'left', color: P.white, a: dist});
  for (const [i, x] of centers.entries()) {
    const height = 168, a = mix(.30, 1, ease(1 + read - i) * observed);
    g.rect([x - 34, base - height, 68, height], P.blue, 1.6, mix(.55, 1, held), true);
    solid(g, [x - 34, base - factors[i] * height, 68, factors[i] * height], P.lightCyan, a);
    g.tex(`p_${subs[i]}`, x, 671, 28, 'formula', {color: P.white, a: mix(.65, 1, held)});
    if (i < factors.length - 1) g.tex('\\times', x + 72.5, 554, 27, 'formula', {color: P.gold, a: observed});
  }
  g.line([232, base, 955, base], P.axis, 1.6, 1, false, true);
  caliper(g, 239, 959, 724, -17, held);
  ink(g, '测留出语料概率质量 · Probability Mass on Test D', 217, 781, 31, held, 'left');
  g.line([977, 543, 1070, 543], P.gold, 2.3, observed, true, true);

  const product = on(b, 'assigns');
  g.tex('p(D)', 1112, 234, 48, 'formula', {align: 'left', color: P.white, a: mix(.68, 1, product)});
  g.tex(`= \\textcolor{${P.gold}}{\\prod_{t=1}^{n}} p_t`, 1255, 234, 48, 'formula', {align: 'left', color: P.white, a: product, write: product});

  // Cumulative joint mass. The k-th landing is exactly the product of the first k columns.
  const left = 1161, right = 1688, top = 380, bottom = 660;
  ink(g, 'Prefix likelihood', left, 332, 27, dist, 'left');
  g.line([left, bottom, right + 8, bottom], P.axis, 1.7, 1, true, true);
  g.line([left, bottom, left, top - 8], P.axis, 1.7, 1, true, true);
  for (const [val, yy] of [['1', top], ['0', bottom]] as const) ink(g, val, left - 26, yy, 23, 1, 'right');
  const at = (i: number): Point => [left + 21 + 96 * i, mix(bottom, top, joint[i])];
  const head = 1 + read;
  for (let i = 0; i < factors.length; i++) {
    const u = clamp(head - i), [x, y] = at(i), [xx, yy] = at(i + 1);
    g.line([x, y, xx, yy], P.lightCyan, 1.4, .46, false, true, true);
    g.line([x, y, mix(x, xx, u), mix(y, yy, u)], P.gold, 3, observed, false, true);
    bead(g, xx, yy, 6.5, P.gold, observed * ease(u));
  }
  bead(g, ...at(0), 6, P.lightCyan);
  ink(g, 'Tokens read', right, 709, 26, dist, 'right');
  ink(g, '似然对数损失困惑度 · Likelihood, Log Loss, PPL', 1700, 795, 31,
    on(b, 'likelihood'), 'right', P.gold);
}

function splitSample(g: Stage, x: number, name: string, a: number) {
  glass(g, [x, 703, 454, 66], P.blue, a);
  ink(g, name, x + 21, 736, 28, a, 'left');
  // Train and Test have the same corpus casing and distinct reading ports.
  ink(g, 'Train', x + 259, 736, 24, a);
  g.line([x + 309, 736, x + 342, 736], P.lightCyan, 1.7, a, true);
  ink(g, 'Test', x + 400, 736, 24, a);
}

export function normalize(g: Stage, b: Clock) {
  const neg = on(b, 'negative'), divide = on(b, 'divides'), exp = on(b, 'exp');
  const read = 4 * between(b, 'negative', 'tokens');
  tokenTape(g, read, 1, neg);
  ink(g, '按词元数归一化损失 · Normalized per Token n', 215, 115, 34,
    on(b, 'lengths') * until(b, 'classic'), 'left');
  g.tex('-\\ln p_t', 241, 387, 33, 'formula', {align: 'left', color: P.white, a: neg});

  let mass = 0, n = 0, whole = 0;
  for (const [i, x] of centers.entries()) {
    const part = clamp(1 + read - i), height = losses[i] * 202;
    mass += part * losses[i];
    n += part;
    if (part === 1) whole++;
    // The sample falls into its slot, then contributes to both sum and denominator together.
    g.rect([x - 35, base - height, 70, height], P.gold, 1.4, .44, true, true);
    const drop = (1 - ease(part)) * 49;
    solid(g, [x - 35, base - height - drop, 70, height], P.gold, neg * ease(part));
  }
  g.line([233, base, 962, base], P.axis, 1.7, 1, false, true);
  const yMean = base - 202 * mass / n;
  g.line([255, yMean, 363 + 145 * read, yMean], P.white, 3, divide, false, true, true);
  bead(g, 363 + 145 * read, yMean, 5.5, P.white, divide);
  g.tex(`n = ${whole}`, 958, 384, 31, 'number', {align: 'right', color: P.gold, a: divide});
  ink(g, 'Mean token loss', 239, 659, 27, divide, 'left');

  // The exp parentheses enclose the entire fraction, including its minus sign.
  const numerator = mix(.52, 1, neg), mid = 391, ppl = on(b, 'ppl');
  g.rect([1008, 294, 678, 194], P.blue, 1.5, mix(.35, .85, Math.max(neg, divide, exp)), true);
  g.tex('\\operatorname{PPL}(D) =', 1028, mid, 36, 'formula', {align: 'left', color: P.white, a: ppl, write: ppl});
  g.tex(`\\exp\\!\\left(\\frac{-\\ln p(D)}{\\textcolor{${P.gold}}{n}}\\right)`, 1468, mid, 42, 'formula', {
    align: 'center', color: P.white, a: numerator, write: mix(.45, 1, Math.max(divide * .5, exp)),
  });
  ink(g, '取指数得困惑度越低越佳 · PPL = exp(−ln p(D)/n)', 1699, 223, 30,
    on(b, 'exponentiate') * until(b, 'classic'), 'right');
  ink(g, 'Lower is better', 1489, 571, 34, on(b, 'lower'), 'center', P.green);
  g.line([1667, 542, 1667, 599], P.green, 2.5, on(b, 'lower'), true, true);

  const classic = on(b, 'classic');
  for (const [i, [name, cue]] of [['PTB', 'ptb'], ['WikiText-103', 'wiki'], ['1BW', 'billion']].entries()) {
    splitSample(g, 216 + i * 515, name, mix(.32, 1, on(b, cue)) * classic);
  }
  ink(g, '经典同分布训练测试集 · Classic In-Distribution Splits', 216, 824, 32, classic, 'left');
}
