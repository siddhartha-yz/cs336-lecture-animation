import {type Scene, Stage, P, bracket, glass, head, ink, mix, numberOn, since, solid, terms} from './ink';

type Budget = {
  score: number; cutoff: number; keep: number; same: number; short: number; long: number;
  longRead?: number;
};

// One pool, sorted once. Both runs read from the high-score end. Their
// different token budgets live on the left, away from the classifier's scale.
export function pagePool(g: Stage, state: Budget) {
  const lo = 571, hi = 1680, gate = mix(lo, hi, .9);
  glass(g, [216, 194, 1488, 152], P.blue);
  ink(g, 'Page pool', 255, 235, 32, 1, P.white, 'left');
  ink(g, 'The quick brown fox …', 255, 295, 39, 1, P.white, 'left', 'sample');
  ink(g, 'The quadratic formula is …', 963, 295, 39, 1, P.white, 'left', 'sample');
  bracket(g, 204, 183, 1512, 174, state.same);
  ink(g, 'score', lo, 403, 31, state.score, P.white, 'left');
  ink(g, '0.9', gate, 405, 44, state.cutoff, P.gold, 'center', 'number');

  const ys = [502, 687];
  ys.forEach((y, i) => {
    const spend = i ? state.long : state.short;
    glass(g, [216, y - 64, 292, 126], P.blue, .18 + .82 * spend);
    ink(g, i ? 'Long run' : 'Short run', 362, y - 16, 36, spend);
    solid(g, 257, y + 26, i ? 210 : 85, 6, P.cyan, spend);
    g.line([lo, y, hi, y], P.axis, 2, 1, false, true);
    for (let j = 0; j <= 10; j++) {
      const x = mix(lo, hi, j / 10);
      g.line([x, y + 6, x, y + (j % 5 === 0 ? 23 : 16)], P.axis, 1.5);
    }
    solid(g, gate, y - 6, hi - gate, 12, P.green, state.keep);
    head(g, mix(hi - 5, gate + 8, i ? state.longRead ?? 0 : 0), y + 43, spend, 28);
  });
  solid(g, gate - 3, 450, 6, 266, P.gold, state.cutoff);
}

export const oneCutoff: Scene = (g, b) => {
  terms(g, b, ['过滤阈值', 'Cutoff'], ['词元预算', 'Token budget'], 'two');
  pagePool(g, {
    score: since(b, 'score'), cutoff: numberOn(b, 'cutoff'), keep: since(b, 'right'),
    same: since(b, 'same'), short: since(b, 'short'), long: since(b, 'long'),
  });
};
