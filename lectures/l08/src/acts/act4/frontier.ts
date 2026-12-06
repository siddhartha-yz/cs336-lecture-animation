import {P, at, between, boxText, bracket, ease, mix, tensor, term, text, wire, type Scene} from './ink';

export const frontier: Scene = (g, b) => {
  const change = at(b, 'context', 90), expert = between(b, 'experts', 'bank');
  const budget = 1 - ease(change/.5), context = ease((change-.5)/.5);
  const bound = at(b, 'bound'), box = at(b, 'focus');
  // Keep the same bound visible while the audience pushes s, then the number of FFNs.
  g.tex('\\frac{34\\,sbh}{T}', 960, 120, 44, 'formula', {color: P.gold, a: .86 + .14 * bound});
  g.tex('T \\le 8', 1666, 122, 36, 'formula', {color: P.gold, a: box, align: 'right'});
  term(g, '单卡预算', 'HBM budget', 226, 122, 35, budget);
  term(g, '第五幕', 'Act V', 226, 122, 35, at(b, 'next'));
  for (let i = 0; i < 8; i++) {
    const x = 467 + i * 125;
    g.glass([x, 246, 106, 62], P.lightCyan, box * budget);
    text(g, 'GPU ' + i, x + 53, 277, 20, P.white, box * budget);
  }
  text(g, 'NVLink', 960, 347, 28, P.lightCyan, budget * at(b, 'box'));
  const state = at(b, 'states'), opt = at(b, 'optimizer');
  boxText(g, [283, 390, 340, 120], 'Parameters', P.green, budget * mix(.25, 1, state), 38);
  boxText(g, [772, 390, 340, 120], 'Optimizer', P.gold, budget * mix(.25, 1, opt), 38);
  boxText(g, [1261, 390, 340, 120], 'L · 34 sbh / T', P.cyan, budget, 38);
  for (const x of [697, 1186]) text(g, '+', x, 450, 42, P.white, budget);
  bracket(g, 283, 1601, 616, P.white, budget);
  text(g, '≤ 80 GB?', 943, 686, 50, P.gold, budget * at(b, 'hbm'));

  const left = 270, length = 592, y = 408, density = between(b, 'context', 'long');
  const long = between(b, 'long', 'microbatch'), tokens = mix(.128, 1, long);
  text(g, 's', left, 267, 50, P.white, context, 'left');
  text(g, 'b = 1', left + length, 267, 32, P.lightCyan, at(b, 'microbatch'), 'right');
  g.line([left, 538, left + length, 538], P.axis, 2, context, true, true);
  for (const [i, [fraction, label]] of ([[.128, '128K'], [1, '1M']] as const).entries()) {
    const x = left + fraction * length;
    g.line([x, 538, x, 554], P.white, 2, context);
    text(g, label, x, 592, 33, i ? P.gold : P.lightCyan, context);
  }
  // Horizontal length counts tokens, height is the same hidden dimension at both endpoints.
  g.rect([left, y, length, 83], P.lightCyan, 1.5, .58 * context, true, true);
  if (density > 0) {
    const span = length * tokens * density;
    g.data([left, y, span, 83], P.cyan, context);
    for (let i = 1; i < 16; i++) {
      const dx = i * length / 16;
      g.line([left + dx, y+1, left + dx, y+82], P.bg, 2, context * ease((span-dx)/8));
    }
    g.dot(left + span, 538, 8, P.gold, context);
  }
  text(g, '128K → 1M tokens', 567, 668, 35, P.lightCyan, context * (1-at(b, 'microbatch')));
  text(g, 'M(s) > 80 GB?', 567, 668, 35, P.coral, at(b, 'experts'));

  const x = 1189, yy = 308, w = 432, h = 390;
  boxText(g, [x, yy, w, h], 'Dense FFN', P.purple, context * (1 - ease(expert/.43)), 46);
  const bank = ease((expert - .25) / .75);
  // Sixteen rows of sixteen routed experts; opening the seams preserves their identities.
  for (let r = 0; r < 16; r++) {
    const dy = (h / 16) * r;
    tensor(g, [x, yy + dy, w, h/16 - 3*bank], 1, 16, P.purple, .48 * bank);
  }
  const destX = x + .5 * w/16, destY = yy + 7.5 * h/16;
  g.data([destX - w/32, destY - h/32, w/16, h/16 - 3], P.gold, bank);
  // The example token selects a member of the bank. Only the selected expert lights.
  wire(g, [[1033, destY], [x-2, destY]], P.gold, between(b, 'bank', 'ep'), bank);
  text(g, 'Router', 1064, destY - 42, 26, P.gold, bank);
  text(g, '256 FFNs', x+w/2, 263, 38, P.purple, bank);
  term(g, '上下文并行', 'Context Parallelism', 555, 802, 33, at(b, 'cp'), 'center', P.lightCyan);
  term(g, '专家并行', 'Expert Parallelism', 1395, 802, 33, at(b, 'ep'), 'center', P.gold);
};
