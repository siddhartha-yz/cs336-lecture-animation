import {Clock, Stage, P, anchor, bracket, credit, ease, glass, ink, mix, on, travel} from './geometry';

// Four abridged endings from Zellers et al. (2019), Fig. 1, in their published order.
// The stem retains the lecture's "pug". The paper does not supply scores for that spoken stem.
const endings = [
  'rinses the bucket, then blow-dries the dog',
  'uses a hose so the dog will not get soapy',
  'gets the dog wet and it runs off again',
  'climbs into the bathtub with the dog',
];

export function hellaSwagContinuation(g: Stage, b: Clock) {
  const bench = on(b, 'bench'), prompt = on(b, 'prompt'), four = on(b, 'four');
  const scores = on(b, 'score'), compare = travel(b, 'score', 'likelihood');
  const stem = [231, 170, 1451, 146] as const;
  glass(g, [...stem], P.blue);
  anchor(g, '户外续写', 'HellaSwag Sentence Completion', 231, 120, 32, bench);
  ink(g, 'A woman is outside with a pug and a dog.', 263, 213, 35, mix(.46, 1, prompt), P.white, 'left', 'sample');
  ink(g, 'The dog is running around, she', 263, 273, 35, mix(.46, 1, on(b, 'pug')), P.white, 'left', 'sample');
  bracket(g, 780, 938, 284, -15, on(b, 'blank'));
  g.line([1008, 190, 1008, 295], P.blue, 1.6, .80, false, true);
  g.tex('s_i = \\ln P(\\text{ending}_i \\mid \\text{prefix})', 1047, 241, 33, 'formula', {align: 'left', color: P.white, a: mix(.47, 1, scores)});
  anchor(g, '四选一', '4-Way Commonsense Choice', 232, 365, 29, four);
  // Only the maximum is ordered by the selection rule. The three open intervals below it
  // have no individual tick or right endpoint that could masquerade as a measured model score.
  const maximum = on(b, 'likelihood'), cap = 1641;
  ink(g, 'If C has the largest score', 1669, 365, 26, scores, P.gold, 'right');
  const sweep = travel(b, 'four', 'choices');
  bracket(g, 232, 1014, 740, -9, on(b, 'commonsense'), P.cyan);
  for (const [i, ending] of endings.entries()) {
    const y = 404 + i * 82, winner = i === 2;
    const arrive = four * ease((sweep * 1.6 + .35 - .19 * i) / .8);
    const chosen = winner ? maximum : 0;
    glass(g, [232, y, 782, 66], P.blue, mix(.40, 1, arrive) * (1 - chosen));
    glass(g, [232, y, 782, 66], P.gold, chosen);
    ink(g, 'ABCD'[i], 274, y + 33, 32, mix(.62, 1, arrive), P.white);
    g.line([314, y + 13, 314, y + 53], P.blue, 1.4, .82);
    ink(g, ending, 344, y + 33, 28, mix(.54, 1, arrive), P.white, 'left', 'sample');
    g.tex(['s_1', 's_2', 's_3', 's_4'][i], 1071, y + 33, 30, 'formula', {color: P.white, a: scores});
    const left = 1131, cy = y + 33;
    g.line([left, cy, cap, cy], P.axis, 1.5, .75, false, true);
    if (winner) {
      g.data([left, cy - 7, (cap - left) * compare, 14], P.gold, .86 * scores);
      g.line([cap, cy - 19, cap, cy + 19], P.gold, 2.8, maximum, false, true);
    } else {
      // The open end and the hatching carry the entire admissible interval, rather than
      // assigning an unreported score to this particular distractor.
      const span = (cap - left) * compare;
      bracket(g, cap - span, cap, cy - 8, 13, scores, P.blue);
      for (let h = 1; h <= 18; h++) {
        const xx = cap - 27 * h;
        const visible = ease((span - h * 27) / 18);
        g.line([xx - 4, cy + 5, xx + 3, cy - 5], P.blue, 1.3, .78 * visible);
      }
      // A left-pointing bound says s_i ≤ s_C in this case, irrespective of the other two scores.
      g.line([cap, cy, mix(cap, left + 32, compare), cy], P.lightCyan, 3,
        scores, true, true, true);
      g.line([cap, cy - 12, cap, cy + 12], P.lightCyan, 1.8, maximum);
    }
  }
  g.tex('\\text{choice} = \\arg\\max_i s_i', 233, 787, 30, 'formula', {align: 'left', color: P.white, a: on(b, 'plausible')});
  bracket(g, 1128, cap + 1, 740, -10, on(b, 'conditional'));
  anchor(g, '条件似然排序', 'Scored via Conditional Likelihood', 1682, 790, 31, on(b, 'likelihood'), 'right');
  credit(g, 'Zellers et al., 2019 · HellaSwag', on(b, 'year'));
}
