import {Clock, Stage, P, before, between, ease, hBracket, math, mix, on, term, tile} from './ink';

const subs = ['₁', '₂', '₃', '₄', '₅', '₆'];
const groups = [448, 952, 1456];
const offset = 103;

// The edges always encode the corrected assignment. K measures distinct KV
// pairs across groups; G measures queries within one group.
export function headsPerGroup(g: Stage, b: Clock) {
  const split = between(b, 'head', 'groups'), count = between(b, 'count', 'kvHead');
  const queries = on(b, 'queries', 40), total = on(b, 'total');
  const storage = on(b, 'stored', 44), question = on(b, 'asking', 34);
  const qSide = on(b, 'within');
  term(g, '键值组', 'KV groups', 234, 120, before(b, 'within'), b.intro());
  term(g, '每组查询', 'Queries per group', 234, 120, qSide, qSide);
  math(g, 'N = KG', 1686, 123, 50, P.gold, on(b, 'times'), 'right');

  const qy = 327, jy = 519, ky = 619;
  groups.forEach((cx, k) => {
    const picked = ease(3.5 * count - .95 * k);
    const groupInk = mix(.25, 1, picked);
    const a = groupInk * mix(1, k === 0 ? 1 : .18, queries) *
      (1 - .62 * storage) + .62 * storage;
    for (let j = 0; j < 2; j++) {
      const q = 2 * k + j, finalX = cx + (j ? offset : -offset);
      const x = mix(groups[0] - offset, finalX, split);
      const show = q === 0 ? 1 : split;
      const ink = a * mix(1, .18, storage * (1 - .5 * question));
      const label = q === 0 ? 1 : on(b, 'groups');
      math(g, 'q' + subs[q], x, qy - 48, 34, P.gold, label * ink);
      // The width of each query vector is H; pieces represent its coordinates.
      for (let h = 0; h < 5; h++)
        tile(g, [x - 61 + h * 25, qy, 22, 30], j ? P.purple : P.gold, show * ink);
      g.path([[x, qy + 38], [x, 414], [cx, jy - 8]], k === 0 ? P.gold : P.purple,
        2.5, on(b, 'groups') * a, true, j === 1);
    }
    g.dot(cx, jy, 8, P.lightCyan, groupInk, true);
    for (const [dx, letter, color] of [[-71, 'k', P.cyan], [71, 'v', P.lightCyan]] as const) {
      g.path([[cx, jy + 12], [cx + dx, 561], [cx + dx, ky - 9]], color, 2.2, a, true);
      g.glass([cx + dx - 55, ky, 110, 65], color, a);
      math(g, letter + subs[k], cx + dx, ky + 32.5, 33, P.white, a);
    }
  });
  const gAlpha = qSide * before(b, 'total');
  hBracket(g, groups[0] - 169, groups[0] + 169, 217, 11, P.gold, gAlpha);
  math(g, 'G', groups[0], 174, 34, P.gold, gAlpha);
  const firstVector = before(b, 'groups');
  hBracket(g, 345 - 62, 345 + 62, 398, -8, P.lightCyan, firstVector);
  math(g, 'H', 345, 444, 28, P.lightCyan, firstVector);
  const nAlpha = total * (1 - .66 * storage);
  hBracket(g, groups[0] - 167, groups[2] + 167, 217, 11, P.gold, nAlpha);
  math(g, 'N', 952, 169, 35, P.gold, nAlpha);
  const kAlpha = .28 + .72 * on(b, 'groups');
  hBracket(g, groups[0] - 127, groups[2] + 127, 747, -15, P.lightCyan, kAlpha);
  math(g, 'K', 952, 797, 38, P.lightCyan, kAlpha);
}
