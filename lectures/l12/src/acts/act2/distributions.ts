import {Clock, Stage, P, anchor, axes, bead, bracket, ease, glass, ink, mix, on, ring,
  trace, travel, until, type Point} from './geometry';

export function believersObjective(g: Stage, b: Clock) {
  const scale = on(b, 'scale'), faith = on(b, 'faith'), era = on(b, 'era');
  const curve = (u: number): Point => [mix(303, 1590, u), 311 + 337 * (1 - Math.exp(-3.1 * u))];
  axes(g, 247, 1691, 225, 723);
  g.tex('\\operatorname{PPL}(D)', 244, 168, 44, 'formula', {align: 'left', color: P.white});
  ink(g, 'Training scale', 1690, 775, 30, 1, P.white, 'right');
  for (let i = 0; i <= 8; i++) {
    const [x] = curve(i / 8);
    g.line([x, 723, x, 733], P.axis, 1.7, 1);
  }
  for (let i = 0; i < 4; i++) g.line([238, 322 + 99 * i, 247, 322 + 99 * i], P.axis, 1.6);

  // A qualitative training trajectory. The verticals project positions onto the scale axis.
  trace(g, curve, P.blue, 4.5, .83, mix(.23, 1, travel(b, 'thesis', 'ppl')));
  const tip = .03 + .28 * travel(b, 'ppl', 'faith') + .21 * travel(b, 'believers', 'murky')
    + .25 * travel(b, 'pioneers', 'drive') + .23 * travel(b, 'drive', 'bottom');
  for (const u of [.08, .23, .41, .62, .83, 1]) {
    const [x, y] = curve(u);
    const reached = ease((tip - u + .035) / .035);
    g.line([x, y + 12, x, 707], P.blue, 1.5, scale * .57, false, true, true);
    bead(g, x, y, 6.5, P.cyan, scale);
    g.data([x - 12, 705, 24, 6], P.gold, .86 * reached);
  }
  const flight = on(b, 'ppl');
  trace(g, curve, P.gold, 4.6, flight, tip);
  const [x, y] = curve(tip);
  bead(g, x, y, 9, P.gold, flight);
  bracket(g, x - 17, x + 17, y - 22, 9, flight);
  anchor(g, '困惑度信念', 'Perplexity Is All You Need?', 678, 159, 35, faith);

  const plaque = on(b, 'era') * until(b, 'ability', 45);
  glass(g, [471, 254, 597, 146], P.blue, plaque);
  anchor(g, '缩放信仰', 'Pre-GPT-3 Scaling Faith', 497, 295, 29, plaque);
  ink(g, 'Downstream gains?', 497, 352, 30, plaque * on(b, 'murky'), P.lightCyan, 'left');
  const drop = travel(b, 'drive', 'text');
  const rim = curve(.44), lower = curve(mix(.44, .68, drop));
  g.path([rim, [lower[0], rim[1]], lower], P.lightCyan, 1.8, on(b, 'drive'), true, true);
  g.tex('\\Delta\\operatorname{PPL} < 0', lower[0], rim[1] - 35, 25, 'formula', {color: P.lightCyan, a: on(b, 'text')});
  const horizon = on(b, 'ability');
  anchor(g, '压低损失', 'Push Loss Down, Wait for Magic', 1668, 476, 31, horizon, 'right');
  const dawn = on(b, 'emerge', 52);
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI * (1.06 + .88 * i / 6);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    g.line([1590 + 26 * dx, curve(1)[1] + 26 * dy, 1590 + (33 + 25 * dawn) * dx,
      curve(1)[1] + (33 + 25 * dawn) * dy], P.gold, 2.4, dawn * .87, false, true);
  }
  ink(g, 'Human text', 280, 777, 27, on(b, 'text') * era, P.lightCyan, 'left');
}

// These are normalized masses on a finite token alphabet. Interpolating two distributions
// preserves total probability; the gold entropy floor and the cyan excess use the same scale.
const alphabet = Array.from({length: 37}, (_, i) => i / 36);
function distribution(peak: number, shoulder: number) {
  const values = alphabet.map(x => .055 + .92 * Math.exp(-((x - peak) ** 2) / .023)
    + .38 * Math.exp(-((x - shoulder) ** 2) / .012));
  const total = values.reduce((a, v) => a + v, 0);
  return values.map(v => v / total);
}
const truth = distribution(.37, .75), initial = distribution(.66, .23);
const entropy = -truth.reduce((h, t) => h + t * Math.log(t), 0);
const excess = (p: number[]) => truth.reduce((d, t, i) => d + t * Math.log(t / p[i]), 0);

export function entropyFloor(g: Stage, b: Clock) {
  const t = on(b, 'truth'), p = on(b, 'model'), lens = on(b, 'expected');
  const match = travel(b, 'divergence', 'equality');
  const model = truth.map((v, i) => mix(initial[i], v, match));
  const xy = (i: number, mass: number): Point => [279 + 617 * alphabet[i], 621 - mass * 4940];
  axes(g, 234, 942, 238, 648);
  ink(g, 'Probability mass', 234, 169, 35, 1, P.white, 'left');
  ink(g, 'Token', 941, 691, 25, 1, P.white, 'right');
  for (let i = 0; i < truth.length; i += 3) {
    const [x, y] = xy(i, truth[i]);
    g.line([x, 630, x, 642], P.axis, 1.45);
    g.line([x, 623, x, y], P.gold, 1.6, .42 * t, false, true);
    bead(g, x, y, 4.6, P.gold, t);
  }
  g.path(truth.map((v, i) => xy(i, v)), P.gold, 5.5, mix(.30, 1, t), true);
  g.path(model.map((v, i) => xy(i, v)), P.cyan, 2.8, .32 * on(b, 'train') + .68 * p, true, true);
  const coincident = on(b, 'matched');
  for (const i of [13, 27]) ring(g, ...xy(i, truth[i]), 11, P.lightCyan, coincident);
  for (let i = 2; i < model.length; i += 6) {
    const [x, y] = xy(i, model[i]);
    bead(g, x, y, 4.5, P.cyan, p * (1 - match));
  }
  // Legend lives above both density silhouettes even at maximum separation.
  g.line([260, 218, 303, 218], P.gold, 4, t);
  ink(g, 'T', 326, 218, 28, t, P.gold, 'left');
  g.line([390, 218, 433, 218], P.cyan, 3, p, false, false, true);
  ink(g, 'P', 456, 218, 28, p, P.lightCyan, 'left');

  const a = on(b, 'argument');
  glass(g, [1010, 179, 670, 358], P.blue, mix(.36, 1, a));
  ink(g, 'Natural logs', 1647, 232, 27, on(b, 'logs'), P.lightCyan, 'right');
  g.tex('X \\sim T', 1046, 232, 32, 'formula', {align: 'left', color: P.lightCyan, a});
  g.tex('\\mathbb{E}[-\\ln P(X)]', 1045, 313, 46, 'formula', {align: 'left', color: P.white, a: mix(.57, 1, lens), write: mix(.5, 1, lens)});
  g.tex('= H(T)', 1045, 390, 34, 'formula', {align: 'left', color: P.white, a: on(b, 'entropy'), write: on(b, 'entropy')});
  g.tex('+ \\operatorname{KL}(T \\parallel P)', 1192, 390, 34, 'formula', {align: 'left', color: P.white, a: on(b, 'divergence'), write: on(b, 'divergence')});
  g.tex('\\ge H(T)', 1492, 390, 34, 'formula', {align: 'left', color: P.white, a: on(b, 'floor'), write: on(b, 'floor')});
  anchor(g, '熵加散度', 'Expected Log Loss', 1047, 478, 29, lens);
  const rulerX = 1032, rulerW = 620, scale = rulerW / (entropy + excess(initial));
  const entW = entropy * scale, klW = Math.max(0, excess(model)) * scale;
  const h = on(b, 'entropy'), kl = on(b, 'divergence');
  g.rect([rulerX, 588, rulerW, 26], P.blue, 1.5, .63, true);
  g.data([rulerX, 588, entW * h, 26], P.gold, .86 * h);
  if (klW > 0) g.data([rulerX + entW, 588, klW * kl, 26], P.cyan, .86 * kl);
  g.tex('H(T)', rulerX + .45 * entW, 657, 28, 'formula', {color: P.gold, a: h});
  g.tex('\\operatorname{KL} = 0', 1648, 657, 27, 'formula', {align: 'right', color: P.lightCyan, a: on(b, 'equality')});
  g.tex('\\operatorname{KL} \\to 0', 1648, 657, 27, 'formula', {align: 'right', color: P.lightCyan, a: kl * until(b, 'equality')});
  const floor = on(b, 'floor');
  bracket(g, rulerX, rulerX + entW, 562, 11, floor);
  anchor(g, '分布重合', 'Unique Floor at P = T', 234, 755, 32, on(b, 'equality'));
  glass(g, [1010, 710, 670, 91], P.gold, on(b, 'lowest'));
  anchor(g, '最低困惑度', 'min PPL = exp(H(T))', 1045, 755, 35, on(b, 'exponent'));
}

// A single joint law supplies both branches: T(v, context) = T(v) T(context | v).
// Aggregate adjacent vocabulary bins only for display, then divide by the context mass.
const conditionalBins = [false, true].map(question => {
  const bins = [0, 0, 0, 0, 0];
  truth.forEach((p, i) => {
    const q = .12 + .76 * alphabet[i];
    const bin = Math.min(bins.length - 1, Math.floor(alphabet[i] * bins.length));
    bins[bin] += p * (question ? q : 1 - q);
  });
  const total = bins.reduce((sum, v) => sum + v, 0);
  return bins.map(v => v / total);
});

export function conditionOnProblem(g: Stage, b: Clock) {
  const truthInk = on(b, 'truth'), conditional = on(b, 'condition');
  const hub: Point = [392, 442], radius = 113;
  ring(g, ...hub, radius, P.cyan, mix(.54, 1, on(b, 'ideal')), 3);
  trace(g, u => [hub[0] + (radius + 8) * Math.cos(u * Math.PI * 2),
    hub[1] + (radius + 8) * Math.sin(u * Math.PI * 2)], P.gold, 2, truthInk, .76, .12);
  g.tex('P = T', 392, 410, 42, 'formula', {color: P.white, a: mix(.63, 1, truthInk)});
  truth.filter((_, i) => i % 4 === 0).forEach((v, i) => {
    const h = 680 * v;
    g.data([326 + 14 * i, 498 - h, 10, h], P.gold, .85 * mix(.45, 1, on(b, 'exact')));
  });
  anchor(g, '条件生成', 'Everything by Conditioning', 221, 746, 30, conditional);
  ink(g, 'Distribution', 392, 612, 28, on(b, 'exact'), P.lightCyan);

  const lanes = [
    {y: 278, cue: 'problem', out: 'solution', prefix: 'Math problem', law: 'P(\\text{solution} \\mid \\text{problem})', color: P.green},
    {y: 598, cue: 'question', out: 'answer', prefix: 'Question', law: 'P(\\text{answer} \\mid \\text{question})', color: P.purple},
  ];
  for (const [i, lane] of lanes.entries()) {
    const selected = on(b, lane.cue), sampled = on(b, lane.out);
    const from = (u: number): Point => [mix(506, 677, u), mix(442, lane.y, u * u * (3 - 2 * u))];
    trace(g, from, lane.color, 2.5, mix(.43, 1, selected));
    bead(g, ...from(travel(b, lane.cue, lane.out)), 6, lane.color, selected);
    glass(g, [686, lane.y - 66, 557, 132], lane.color, mix(.40, 1, selected));
    ink(g, lane.prefix, 719, lane.y - 26, 27, mix(.54, 1, selected), P.white, 'left');
    g.tex(lane.law, 718, lane.y + 27, 36, 'formula', {align: 'left', color: P.white, a: mix(.45, 1, selected)});
    const mass = conditionalBins[i], port = 1272;
    let cumulative = 0;
    mass.forEach((m, j) => {
      const h = 109 * m, x = port + j * 16;
      g.data([x, lane.y + 21 - h, 11, h], lane.color, .86 * selected);
      // A fixed uniform draw makes this sample repeatable on both renderers.
      if (cumulative < .5 && .5 <= cumulative + m) bracket(g, x - 3, x + 14, lane.y + 39, -8, sampled);
      cumulative += m;
    });
    const to = (u: number): Point => [mix(1371, 1516, u), mix(lane.y, 442, u * u * (3 - 2 * u))];
    trace(g, to, lane.color, 2.4, mix(.34, 1, sampled));
    bead(g, ...to(travel(b, lane.out, 'agi')), 5, P.gold, sampled * until(b, 'agi'));
  }
  anchor(g, '给题采样解答', 'Sample Solution Given Problem', 688, 162, 30, on(b, 'sample'));
  const goal = on(b, 'agi'), hypothesis = on(b, 'idealPath');
  g.rect([1525, 365, 173, 154], P.gold, 2.4, mix(.39, 1, hypothesis), true, true);
  ink(g, 'AGI', 1611, 414, 40, goal);
  ink(g, '?', 1611, 471, 39, mix(.48, 1, on(b, 'doubt')), P.gold);
  anchor(g, '理想化路径', 'Idealized Path to AGI', 1697, 746, 31, hypothesis, 'right');
  ink(g, 'min PPL', 1290, 495, 25, on(b, 'floor') * until(b, 'doubt'), P.gold);
  ink(g, 'Compute ↑', 830, 701, 25, on(b, 'scale') * until(b, 'downstream'), P.lightCyan);
}
