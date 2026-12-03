import {Clock, Stage, P, anchor, between, brick, math, measure, mix, on, portion, rail, railY,
  requestX, signal, tile, until, weight, type XY} from './drawing';

export function promptWaits(g: Stage, b: Clock) {
  const prompt = on(b, 'prompt', 18), fixed = on(b, 'fixed');
  const first = between(b, 'release', 'emitted');
  const y = 362, out = 1430, next = 1590;
  rail(g);
  g.line([requestX, y + 43, requestX, railY - 19], P.cyan, 2, .65, false, true, true);
  math(g, 't', 1702, railY, 31);
  const feed: XY[] = [[494, y], [695, y]];
  g.path(feed, P.lightCyan, 2.5, .68, true);
  g.line([1105, y, out - 83, y], P.axis, 1.5, .8, false, true);
  weight(g, 695, 245, 410, 234, mix(.54, 1, on(b, 'model')));
  tile(g, [184, y - 43, 310, 86], 'a language', P.cyan, mix(.18, 1, prompt), 37);
  anchor(g, '提示 · Prompt', 184, 264, on(b, 'hand'));
  math(g, 'W(t) = W', 900, 544, 38, fixed, P.lightCyan);

  const incoming = between(b, 'prompt', 'fixed');
  signal(g, feed, incoming, P.gold);
  signal(g, feed, between(b, 'repeat', 'asks'), P.purple);
  const pen = mix(requestX, out, between(b, 'prompt', 'wait'));
  g.line([requestX, railY, pen, railY], P.gold, 3, prompt * (1 - on(b, 'release')), false, true);
  g.dot(pen, railY, 6, P.gold, prompt * (1 - on(b, 'release')));
  // The output port is still empty on “wait”. Both requests then pass through the identical W.
  signal(g, [[1105, y], [out, y]], first, P.gold);
  const emitted = on(b, 'emitted', 16);
  tile(g, [out - 83, y - 42, 166, 84], 'model', P.gold, emitted, 36);
  signal(g, [[1105, y], [out - 83, y]], between(b, 'asks', 'question'), P.purple);
  const secondRoute: XY[] = [[out, y + 42], [out, 564], [next, 564], [next, railY - 17]];
  const returned = between(b, 'question', 'returned');
  g.path(portion(secondRoute, returned), P.purple, 2, on(b, 'question') * until(b, 'saving'), true, true);
  signal(g, secondRoute, returned, P.purple);
  g.line([out, y + 42, out, railY - 17], P.gold, 1.6, emitted * .7, false, true, true);
  g.line([out, railY - 16, out, railY + 16], P.gold, 4, emitted, false, true);
  g.line([next, railY - 16, next, railY + 16], P.purple, 4, on(b, 'returned', 15), false, true);
  math(g, 't₀', requestX, 716, 35, prompt, P.cyan);
  math(g, 't₁', out, 716, 35, emitted, P.gold);
  math(g, 't₂', next, 716, 35, on(b, 'returned'), P.purple);
  const cost = on(b, 'once') * until(b, 'repeat');
  measure(g, 695, 1105, 205, P.cyan, cost);
  const saving = on(b, 'saving') * until(b, 'afford');
  g.line([next, railY - 22, next, railY + 22], P.gold, 3, saving, false, true);
}

const activities = [
  {kind: 'Chat', left: 'a language', right: 'model', y: 225, color: P.cyan},
  {kind: 'Code', left: 'def', right: 'landscape():', y: 368, color: P.gold},
  {kind: 'Batch', left: 'time to', right: 'first token', y: 511, color: P.purple},
];

export function generationInsideTraining(g: Stage, b: Clock) {
  const study = on(b, 'evaluate'), learn = on(b, 'learning'), sample = on(b, 'sample');
  const active = [
    on(b, 'chat') * until(b, 'code') + study,
    on(b, 'code') * until(b, 'batch'),
    on(b, 'batch') * until(b, 'evaluate'),
  ];
  activities.forEach(({kind, left, right, y, color}, i) => {
    const a = mix(.18, 1, active[i]);
    math(g, kind, 395, y, 36, a, P.white, 'right');
    tile(g, [447, y - 40, 297, 80], left, color, a, i === 1 ? 30 : 33, i === 1);
    g.line([744, y, 914, y], color, 2.5, a, true, true);
    const produced = on(b, ['answer', 'finish', 'documents'][i], 20);
    tile(g, [920, y - 40, 271, 80], right, color, a * produced, i === 1 ? 30 : 33, i === 1);
    const progress = between(b, ['chat', 'code', 'batch'][i], ['answer', 'finish', 'documents'][i]);
    signal(g, [[744, y], [914, y]], progress, color, a);
  });

  // Carry the same sampled token past the score ticks before its feedback reaches W.
  const scoreRoute: XY[] = [[1191, 225], [1454, 225], [1454, 497]];
  const feedback: XY[] = [[1454, 497], [1454, 683], [588, 683]];
  const score = on(b, 'score', 16), update = on(b, 'update', 24);
  g.path(scoreRoute, P.gold, 2.5, mix(.18, .85, study), true);
  g.path(feedback, P.blue, 2, mix(.18, .8, learn), true, true);
  g.line([1390, 525, 1520, 525], P.lightCyan, 2, mix(.3, 1, study), false, true);
  for (let i = 0; i < 5; i++) {
    const x = 1390 + i * 32.5;
    g.line([x, 525, x, 525 + (i % 2 ? 10 : 18)], P.lightCyan, 2, mix(.3, 1, study));
  }
  anchor(g, '采样 · Rollout', 920, 146, learn * until(b, 'score'));
  anchor(g, '评分 · Score', 1542, 525, study, 'left', 31);
  signal(g, scoreRoute, between(b, 'produce', 'judge'), P.lightCyan, 1 - learn);
  signal(g, scoreRoute, between(b, 'generate', 'score'), P.gold);
  brick(g, 1454, 497, 17, 17, P.gold, score);
  signal(g, feedback, between(b, 'score', 'update'), P.gold);
  weight(g, 260, 616, 328, 134, mix(.65, 1, learn), update);
  math(g, 'W′', 642, 748, 39, on(b, 'weights'), P.lightCyan);
  g.line([1054, 266, 1054, 301], P.cyan, 3, sample * until(b, 'score'));
  const infer = on(b, 'training');
  measure(g, 447, 1191, 806, P.cyan, infer);
  math(g, 'inference', 819, 848, 29, on(b, 'inference'), P.lightCyan);
}
