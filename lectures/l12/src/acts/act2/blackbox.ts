import {Clock, Stage, P, anchor, bead, bracket, ease, glass, ink, mix, on, travel, until,
  type Color} from './geometry';

function lid(g: Stage, x: number, y: number, w: number, a: number) {
  glass(g, [x, y, w, 29], P.blue, a);
  for (const xx of [x + 19, x + w - 19]) {
    g.line([xx - 4, y + 19, xx + 4, y + 11], P.white, 1.6, a);
  }
}
function socket(g: Stage, x: number, y: number, a: number, color: Color) {
  g.data([x - 8, y - 12, 16, 24], color, .87 * a);
}

export function blackboxQuestion(g: Stage, b: Clock) {
  const ask = on(b, 'ask'), trust = on(b, 'trust'), received = on(b, 'logs');
  anchor(g, '公开困惑度榜', 'Black-Box PPL Leaderboard', 231, 138, 33, on(b, 'public'));
  // The left rack holds observed tokens. Only a single scalar for each observed token comes back.
  glass(g, [232, 247, 366, 366], P.blue, mix(.65, 1, on(b, 'held')));
  ink(g, 'Test text D', 257, 298, 36, 1, P.white, 'left');
  const sig = on(b, 'send'), held = on(b, 'held');
  for (const [i, s] of ['x_1', 'x_2', '\\dots', 'x_n'].entries()) {
    const x = 254 + 82 * i;
    glass(g, [x, 376, 74, 74], P.cyan, mix(.47, 1, held));
    g.tex(s, x + 37, 413, 32, 'formula', {color: P.white, a: mix(.66, 1, held)});
  }
  bracket(g, 254, 574, 483, -12, held);
  ink(g, 'Held-out tokens', 261, 549, 28, held, P.lightCyan, 'left');
  const box = on(b, 'box');
  // No artwork runs behind this cavity: its black interior is the unobservable implementation.
  g.rect([730, 314, 404, 252], P.blue, 2.6, 1, true);
  lid(g, 720, 279, 424, 1);
  g.line([754, 535, 1109, 535], P.blue, 1.5, .70);
  ink(g, 'Black-Box', 932, 391, 48, mix(.68, 1, box));
  ink(g, 'LM API', 932, 473, 43, mix(.62, 1, on(b, 'api')), P.lightCyan);
  g.line([602, 434, 716, 434], P.cyan, 2.4, mix(.62, 1, sig), true, true);
  g.line([1149, 434, 1261, 434], P.gold, 2.4, mix(.53, 1, received), true, true);
  socket(g, 731, 434, 1, P.cyan);
  socket(g, 1134, 434, 1, P.gold);
  bead(g, mix(608, 703, travel(b, 'send', 'held')), 434, 6, P.cyan, sig * until(b, 'endpoint'));
  bead(g, mix(1153, 1247, travel(b, 'endpoint', 'logs')), 434, 6, P.gold, on(b, 'endpoint') * until(b, 'tokens'));

  glass(g, [1275, 190, 409, 429], P.blue, mix(.50, 1, received));
  ink(g, 'API return · sₜ', 1303, 258, 29, 1, P.white, 'left');
  g.line([1303, 301, 1657, 301], P.blue, 1.6, mix(.50, 1, on(b, 'leaderboard')));
  ink(g, 'PPL ↓', 1654, 259, 27, on(b, 'rank'), P.gold, 'right');
  const receipt = [
    ['x_1', '\\ln P(x_1)'], ['x_2', '\\ln P(x_2 \\mid x_1)'], ['\\dots', '\\dots'], ['x_n', '\\ln P(x_n \\mid \\text{prefix})'],
  ];
  const read = travel(b, 'logs', 'tokens');
  for (const [i, [token, score]] of receipt.entries()) {
    const a = received * ease((read * 1.55 + .23 - .18 * i) / .83), y = 344 + 74 * i;
    g.tex(token, 1305, y, 27, 'formula', {align: 'left', color: P.gold, a});
    g.tex(score, 1396, y, 27, 'formula', {align: 'left', color: P.white, a});
  }
  anchor(g, '接口词元分数', 'API Returns Test Log-Probs', 1683, 666, 28, received, 'right');
  g.tex('\\operatorname{PPL}(D) = \\exp\\!\\left(-\\frac{1}{n}\\sum_t s_t\\right)', 246, 661, 28, 'formula', {
    align: 'left', color: P.gold, a: on(b, 'compute') * until(b, 'ask'), write: on(b, 'compute'),
  });
  // The warning is a rectangular caliper. The shared compositor owns the only countdown.
  const shimmer = 1 - .34 * Math.sin(2 * Math.PI * travel(b, 'vulnerable', 'cheating')) ** 2;
  const warning = Math.max(on(b, 'warning') * until(b, 'public'), trust * shimmer);
  bracket(g, 721, 1143, 246, 17, warning);
  bracket(g, 721, 1143, 590, -17, warning);
  ink(g, '?', 1089, 438, 58, on(b, 'vulnerable'), P.gold, 'center', 'question');
  anchor(g, '黑箱困惑度榜为何易作弊？', 'Why is a black-box PPL leaderboard so easy to cheat?', 958, 745, 33, ask, 'center');
  // Keep the entire y=797..865 lane clear for the 180-frame silent hold.
}

const vocab = ['v_1', 'v_2', 'v_3', 'v_4', 'v_5', 'v_6'];
function probabilityAxis(g: Stage, left: number, right: number, y: number, height: number, a: number) {
  g.line([left, y, left, y - height - 20], P.axis, 1.7, a, true, true);
  g.line([left, y, right, y], P.axis, 1.7, a, true, true);
  g.line([left - 6, y - height, left + 4, y - height], P.axis, 1.6, a);
  ink(g, '1', left - 32, y - height, 23, a, P.white, 'right');
  ink(g, '0', left - 32, y, 23, a, P.white, 'right');
}

export function alwaysOne(g: Stage, b: Clock) {
  const valid = on(b, 'valid'), norm = on(b, 'one');
  const observed = on(b, 'observed'), hidden = on(b, 'unseen');
  const dummy = on(b, 'dummy'), fill = on(b, 'pOne', 44);
  const left = 267, right = 1038, base = 622, height = 220, step = 97;
  anchor(g, '合法分布', 'Valid Distribution Sums to 1', 231, 153, 32, on(b, 'normalize'));
  glass(g, [236, 209, 606, 106], P.green, mix(.45 + .12 * on(b, 'catch'), 1, valid));
  g.tex('\\sum_{v} P(v \\mid \\text{prefix}) = 1', 262, 263, 32, 'formula', {align: 'left', color: P.white, a: mix(.49, 1, norm)});
  probabilityAxis(g, left, 861, base, height, 1);
  probabilityAxis(g, right, 1656, base, height, 1);
  // Uniform mass across the vocabulary is an exact witness for the normalization identity.
  const mass = 1 / vocab.length;
  const open = on(b, 'code', 30);
  for (const [i, token] of vocab.entries()) {
    const lx = left + 50 + i * step, rx = right + 53 + i * step;
    g.tex(token, lx, 666, 28, 'formula', {color: P.white, a: mix(.68, 1, on(b, 'vocab'))});
    g.tex(token, rx, 666, 28, 'formula', {color: P.white, a: mix(.59, 1, observed)});
    g.data([lx - 25, base - height * mass, 50, height * mass], P.green, .86 * mix(.56, 1, valid));
    // The unreturned candidates have no measured height until the dummy rule is exposed.
    const known = i === 1;
    const shape = known ? on(b, 'box') : on(b, 'alternatives');
    g.rect([rx - 25, base - height, 50, height], P.blue, 1.5, mix(.32, .88, shape), true, true);
    const h = height * fill;
    if (h > 0) g.data([rx - 25, base - h, 50, h], P.coral, .86 * fill);
  }
  bracket(g, left + 15, 845, 707, -12, norm, P.green);
  // Pack the same six masses end to end against the unit stop.
  const packed = travel(b, 'valid', 'one');
  for (let i = 0; i < vocab.length; i++) {
    const unit = 524 * mass;
    const amount = ease(packed * vocab.length - i);
    g.data([305 + unit * i, 352, unit * amount, 23], P.green, .86 * amount);
  }
  bracket(g, 305, 829, 340, 7, norm, P.green);
  g.tex('\\frac{1}{|V|}', 432, 538, 25, 'formula', {color: P.green, a: norm});
  bracket(g, right + 121, right + 178, 710, -10, observed * until(b, 'always'));
  ink(g, 'Returned token', 1191, 756, 26, observed * until(b, 'code'), P.gold);
  anchor(g, '其余质量不可见', 'Unobserved Mass Breaks Trust', 232, 762, 29, hidden);

  // The same type of screwed-on cover lifts before the three-line implementation is exposed.
  const lidY = mix(259, 155, open);
  lid(g, 1009, lidY, 674, 1);
  glass(g, [1020, 190, 650, 169], P.blue, dummy);
  ink(g, 'def prob(prefix, token):', 1047, 225, 26, dummy * mix(1, .74, on(b, 'ignore')), P.white, 'left', 'sample', 'mono');
  ink(g, 'p = 1.0', 1088, 274, 26, on(b, 'always'), P.white, 'left', 'sample', 'mono');
  ink(g, 'return p', 1088, 324, 26, on(b, 'pOne'), P.white, 'left', 'sample', 'mono');
  g.tex('\\ln(1) = 0', 1472, 295, 30, 'formula', {color: P.gold, a: on(b, 'logZero')});
  anchor(g, '恒报概率 1', 'Dummy Returns p = 1', 1670, 111, 29, on(b, 'always'), 'right');
  g.tex('\\sum P = |V| > 1', 1240, 754, 28, 'formula', {color: P.coral, a: on(b, 'fake')});
  g.tex('\\operatorname{PPL} =', 1549, 754, 34, 'formula', {align: 'right', color: P.gold, a: on(b, 'ppl')});
  ink(g, '1', 1597, 754, 35, on(b, 'fake'), P.gold);
  bracket(g, 1031, 1656, 712, -11, on(b, 'invalid'), P.coral);
}
