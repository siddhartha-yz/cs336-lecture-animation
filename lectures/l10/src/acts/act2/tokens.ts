import {Stage, P, ease, math, tile} from './ink';

export const tokens = ['Never', 'going', 'to', 'give', 'you', 'up'] as const;
export const tokenX = (j: number) => 318 + 145 * j;
export const tokenW = 126, tokenH = 66, upperY = 218, lowerY = 436;
export const keyY = 640, valueY = 721;
export function token(g: Stage, i: number, y: number, alpha = 1, x = tokenX(i)) {
  const color = i === 5 ? P.gold : P.cyan;
  g.glass([x, y, tokenW, tokenH], color, alpha);
  g.text(tokens[i], x + tokenW / 2, y + tokenH / 2, 32, 'sample',
    {font: 'math', a: alpha, color: P.white});
}
export function prefixRow(g: Stage, y: number, alpha = 1, extra = 0) {
  for (let i = 0; i < 5; i++) token(g, i, y, alpha);
  token(g, 5, y, extra);
}

// Each slot contains a vector. Match its three broken groups of coordinates
// across passes by position and colour; no made-up vector values are needed.
export function cacheVector(g: Stage, x: number, y: number, color: string, a: number) {
  const w = 18, gap = 4;
  for (let j = 0; j < 5; j++) tile(g, [x + 10 + (w + gap) * j, y, w, 27], color, a);
}
export function cacheRails(g: Stage, a = 1) {
  const end = tokenX(5) + tokenW + 13;
  for (const [y, name, color] of [[keyY, 'K', P.cyan], [valueY, 'V', P.lightCyan]] as const) {
    math(g, name, tokenX(0) - 43, y + 14, 34, color, a, 'right');
    g.line([tokenX(0) - 7, y + 34, end, y + 34], color, 1.6, a, false, true);
  }
  // The two vector rails terminate at the current history. The outer bus is
  // the memory boundary, shared with the traffic measurement in the next act.
  g.path([[248, keyY - 22], [212, keyY - 22], [212, valueY + 70],
    [1680, valueY + 70], [1680, keyY - 22], [1644, keyY - 22]], P.lightCyan, 1.7, a, true);
  math(g, 'HBM', 1625, valueY + 14, 34, P.lightCyan, a, 'right');
}
export function storedPair(g: Stage, slot: number, a: number, dy = 0, x = tokenX(slot)) {
  cacheVector(g, x, keyY + dy, P.cyan, a);
  cacheVector(g, x, valueY + dy, P.lightCyan, a);
}

export function hollow(g: Stage, x: number, y: number, r: number, color: string, a: number) {
  g.path([[x, y - r], [x + r, y], [x, y + r], [x - r, y], [x, y - r]], color, 2.5, a, true);
}

// A causal attention footprint. The moving front is continuous, while each
// square stays attached to one actual (query, key) pair.
export function triangle(g: Stage, x: number, y: number, n: number, pitch: number,
    t: number, a: number, color: string) {
  for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) {
    const read = ease((t * (n + .8) - r - .23 * c / n) / .74);
    tile(g, [x + c * pitch, y + r * pitch, pitch - 3, pitch - 3],
      color, a * (.18 + .82 * read));
  }
}
