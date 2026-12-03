import {type Painter, P, between, ease, mix, on, source, term, text} from './marks';

const rankInk = [P.green, P.cyan, P.purple, P.coral];
const contiguous = [[0, 1], [2, 3], [4, 5], [6, 7]];
const zigzag = [[0, 7], [1, 6], [2, 5], [3, 4]];
const validPairs = (rows: number[]) => rows.reduce((n, i) => n + i + 1, 0);
const hopCounts = zigzag.map((_, hop) => zigzag.map((rows, r) =>
  rows.reduce((n, q) => n + zigzag[(r - hop + 4) % 4].filter(k => k <= q).length, 0)));

export const mask: Painter = (g, b) => {
  const show = on(b, 'causal', 80), front = on(b, 'first'), back = between(b, 'full', 'focus');
  const pair = between(b, 'pair', 'equal'), equal = on(b, 'equal', 70);
  const rest = on(b, 'pair', 64);
  const hop = 3 * between(b, 'hop', 'serving'), inspect = on(b, 'hop') * (1 - on(b, 'serving'));
  term(g, '因果掩码', 'Causal mask', 220, 98, 41);
  text(g, 'k ≤ q', 1698, 96, 37, P.gold, 1, 'right');
  for (const [side, x] of [257, 1042].entries()) {
    const a = side ? .21 + .79 * on(b, 'pair', 76) : 1;
    const z = side ? pair : 0;
    term(g, side ? '首尾配对' : '连续切分', side ? 'Zig-zag' : 'Contiguous',
      x - 28, 180, 32, a, 'left', P.white, 1);
    const cell = 47, y = 279, ledger = x + 405;
    text(g, 'Q', x - 45, 230, 24, P.white, a);
    for (let j = 0; j < 8; j++) text(g, String(j), x + (j + .45) * cell, y - 31, 24, P.white, a);
    for (let i = 0; i < 8; i++) {
      const owner = Math.trunc(i / 2), other = Math.min(i, 7 - i);
      const late = mix(owner === 0 ? 1 : .23, owner === 3 ? 1 : .23, back);
      const focus = side ? 1 : mix(1, late, front * (1 - rest));
      text(g, String(i), x - 32, y + (i + .45) * cell, 25, P.white, a);
      for (let j = 0; j < 8; j++) {
        const box: [number, number, number, number] = [x + cell * j, y + cell * i, 41, 41];
        if (j > i) {
          g.rect(box, P.blue, 1.3, a * .22, true);
        } else {
          const keyOwner = Math.min(j, 7 - j);
          const atHop = (other - keyOwner + 4) % 4;
          const lit = ease(1 - Math.abs(hop - atHop));
          const ink = a * focus * (.33 + .67 * ease(show * 2 - i / 8))
            * (side ? 1 - .78 * inspect * (1 - lit) : 1);
          g.data(box, rankInk[owner], ink * (owner === other ? 1 : 1 - z));
          if (owner !== other) g.data(box, rankInk[other], ink * z);
        }
      }
    }
    for (let r = 0; r < 4; r++) {
      const yy = y + 4 + r * 96, pair0 = contiguous[r], pair1 = zigzag[r];
      const n0 = validPairs(pair0), n1 = validPairs(pair1);
      text(g, 'GPU ' + r, ledger, yy, 24, P.white, a * (.36 + .64 * on(b, 'contiguous')), 'left');
      const list = (rr: number[]) => 'q = ' + rr.join(', ');
      text(g, list(pair0), ledger + 110, yy, 23, P.white, a * (1 - ease(z / .42)), 'left');
      text(g, list(pair1), ledger + 110, yy, 23, P.white, a * ease((z - .47) / .53), 'left');
      const n = mix(n0, n1, z), width = 164 * n / 15;
      g.rect([ledger, yy + 32, 164, 17], rankInk[r], 1.5, .47 * a, true);
      g.data([ledger, yy + 32, width, 17], rankInk[r], a);
      // No fractional counts are printed while the ownership assignment changes.
      text(g, String(n0), ledger + 190, yy + 41, 27, rankInk[r], a * (1 - ease(z / .42)), 'left');
      text(g, String(n1), ledger + 190, yy + 41, 27, rankInk[r], a * ease((z - .47) / .53), 'left');
      if (side) {
        const xx = ledger + 164 * 9 / 15;
        g.line([xx, yy + 53, xx, yy + 65], P.gold, 2, equal);
      }
    }
    text(g, 'K', x + 178, 695, 28, P.white, a);
    text(g, 'Valid (q, k)', ledger, 695, 27, P.white, a, 'left');
  }
  text(g, 'GPU 0  ·  idle', 559, 766, 30, P.green, on(b, 'idle') * (1 - on(b, 'focus')));
  hopCounts.forEach((counts, h) => {
    const a = inspect * ease(1 - Math.abs(hop - h) / .6);
    text(g, 'Hop ' + h + '     (' + counts.join(', ') + ')', 1394, 766, 30, P.gold, a);
  });
  source(g, 'Brandon et al., 2023', on(b, 'stripes'));
};
