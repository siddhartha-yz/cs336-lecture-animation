import {Clock, Stage, P, before, between, ease, hBracket, math, mix, on, packet,
  term, tile, type Point} from './ink';
import {cacheRails, cacheVector, hollow, keyY, lowerY, prefixRow, storedPair, token,
  tokenH, tokenW, tokenX, triangle, upperY, valueY} from './tokens';

const oldSlot = 3, oldX = tokenX(oldSlot) + tokenW / 2;
const centerX = (i: number) => tokenX(i) + tokenW / 2;

function recomputedTriangle(g: Stage, baseY: number, scan: number, passes: number, a: number) {
  // The sixth word is already present. Each further pass appends one row,
  // clears the old work, and sweeps every admissible query/key pair again.
  const phases = Array.from({length: 6}, (_, j) => Math.max(0, Math.min(1, passes - j)));
  const side = 6 + phases.reduce((n, p) => n + ease(p / .35), 0), width = 222;
  const pitch = width / side;
  for (let r = 0; r < 12; r++) {
    const present = ease(side - r);
    if (present <= 0) break;
    for (let c = 0; c <= r; c++) {
      let lit = ease((scan * 6.8 - r - .23 * c / 6) / .74);
      phases.forEach((p, j) => {
        const front = (p - .16) / .84 * (7.8 + j);
        lit = mix(lit, ease((front - r - .23 * c / (7 + j)) / .74), ease(p / .16));
      });
      tile(g, [697 + c * pitch, baseY - width + r * pitch, pitch - 3, pitch - 3],
        P.lightCyan, a * present * (.18 + .82 * lit));
    }
  }
}

export function rerunningThePrefix(g: Stage, b: Clock) {
  const input = on(b, 'string', 36), dist = on(b, 'distribution');
  const repeat = on(b, 'whole', 51), copy = between(b, 'append', 'again');
  const sample = on(b, 'sample'), moving = between(b, 'append', 'again');
  const quad = on(b, 'quadratic'), add = between(b, 'repeat', 'fixed');
  term(g, '前缀', 'Prefix', 222, 122, before(b, 'whole'), b.intro());
  term(g, '重算', 'Recompute', 222, 122, repeat, repeat);
  prefixRow(g, upperY, .18 + .82 * input);
  const modelX = 1324, modelY = upperY - 11;
  g.line([tokenX(4) + tokenW + 27, upperY + 33, modelX - 12, upperY + 33],
    P.cyan, 2.3, input, true, true);
  g.glass([modelX, modelY, 281, 88], P.purple, 1);
  math(g, 'Transformer', modelX + 140.5, modelY + 44, 37, P.white);
  math(g, 'p(· | x₁:₅)', modelX + 141, 350, 36, P.lightCyan, dist * before(b, 'sample'));
  // The sampled word leaves the output and becomes the sixth input.
  token(g, 5, mix(323, lowerY, moving), sample, mix(modelX + 78, tokenX(5), moving));
  for (let j = 0; j < 5; j++)
    token(g, j, mix(upperY + 89, lowerY, copy), copy);
  const baseY = 784;
  g.path([[tokenX(0) - 8, upperY + 33], [263, upperY + 33], [263, baseY - 5 * 37 + 17],
    [304, baseY - 5 * 37 + 17]], P.cyan, 1.7, .18 + .82 * input, true);
  triangle(g, 317, baseY - 5 * 37, 5, 37, between(b, 'opening', 'continuation'), 1, P.cyan);
  const passes = 6 * add;
  recomputedTriangle(g, baseY, between(b, 'whole', 'quadratic'), passes, repeat);
  math(g, '5²', 542, baseY - 32, 42, P.cyan, quad);
  math(g, 'S₀ = 5', 410, baseY + 43, 30, P.cyan, on(b, 'fixed'));
  math(g, '6²', 969, baseY - 32, 42, P.lightCyan, quad * before(b, 'repeat'));
  math(g, '(5 + j)²', 1032, baseY - 32, 35, P.lightCyan, on(b, 'repeat'));
  const x0 = 1175, x1 = 1678, bottom = 776, height = 266, count = 8;
  g.line([x0, bottom, x1 + 22, bottom], P.axis, 2, on(b, 'cost'), true, true);
  g.line([x0, bottom, x0, bottom - height - 18], P.axis, 2, on(b, 'cost'), true, true);
  // Sum (5+j)^2, j=0..T-1. Interpolate only along the segment connecting two
  // successive integer samples; the dots still count actual generated tokens.
  const work = (T: number) => 25 * T + 5 * T * (T - 1) + T * (T - 1) * (2 * T - 1) / 6;
  const point = (T: number): Point => [mix(x0, x1, T / count), bottom - height * work(T) / work(count)];
  const points: Point[] = [point(0)], time = 2 + passes;
  for (let i = 1; i <= count; i++) {
    const f = Math.min(1, Math.max(0, time - i + 1));
    if (f > 0) {
      const [x, y] = point(i - 1), [X, Y] = point(i);
      points.push([mix(x, X, f), mix(y, Y, f)]);
      g.dot(X, Y, 4.8, P.lightCyan, quad * ease((f - .8) / .2), true);
    }
  }
  g.path(points, P.lightCyan, 3.4, quad, true);
  math(g, '5² + 6² + ⋯', 1416, 439, 36, P.white, on(b, 'repeat'));
  math(g, 'O(T³)', 1326, 565, 49, P.gold, on(b, 'cubic'));
  math(g, 'T', x1, bottom + 43, 32, P.white, quad);
}

function keyProbe(g: Stage, y: number, a: number) {
  g.line([oldX, y + tokenH + 6, oldX, y + 100], P.gold, 2.2, a, true, true);
  g.glass([oldX - 59, y + 103, 118, 66], P.lightCyan, a);
  math(g, 'k₄', oldX, y + 136, 33, P.white, a);
}

export function whichPrefixEntriesChange(g: Stage, b: Clock) {
  const first = on(b, 'first'), next = on(b, 'next'), extra = on(b, 'sampled');
  const old = on(b, 'old'), probe = on(b, 'key'), ask = on(b, 'ask');
  const later = on(b, 'newWord'), causal = on(b, 'causalModel');
  term(g, '旧位置', 'Old position', 224, 120, before(b, 'newWord'), b.intro());
  term(g, '新词元', 'New token', 224, 120, later, later);
  term(g, '因果模型', 'Causal Transformer', 874, 120, causal, causal, 'center', 31);
  prefixRow(g, upperY, .62 + .38 * first);
  prefixRow(g, lowerY, .18 + .82 * next, .18 + .82 * extra);
  math(g, 'x₁:₅', 273, upperY + 33, 34, P.cyan, first, 'right');
  math(g, 'x₁:₆', 273, lowerY + 33, 34, P.cyan, next, 'right');
  // Two copies of the same layer stack, but their *result* is deliberately open.
  for (const y of [upperY, lowerY]) {
    const stackX = 1238, stackW = 204;
    for (let j = 0; j < 3; j++) {
      const a = .18 + .82 * old;
      tile(g, [stackX + 10 * j, y + 7 + 17 * j, stackW, 9], P.purple, a);
    }
    math(g, 'W[l]', stackX + stackW + 69, y + 31, 33, P.white, on(b, 'weights'));
    keyProbe(g, y, probe);
    // Comparison routes are below each token strip, clear of both token labels and keys.
    const yy = y + 136;
    g.line([oldX + 73, yy, 1578, yy], P.lightCyan, 2, probe, true, true);
    hollow(g, 1612, yy, 16, P.gold, probe);
  }
  const a = on(b, 'layers');
  hBracket(g, tokenX(0), tokenX(4) + tokenW, 658, -10, P.lightCyan, .28 + .72 * a);
  math(g, 'x₁:₅', (tokenX(0) + tokenX(4) + tokenW) / 2, 710, 35, P.cyan, a);
  g.line([1612, upperY + 162, 1612, lowerY + 110], P.gold, 1.6, ask, false, true, true);
  math(g, '?', 1683, (upperY + lowerY) / 2 + 136, 64, P.gold, ask);
  // story.ts holds this final pose and draws its single timer after speech.
}

export function causalPrefixIsImmutable(g: Stage, b: Clock) {
  const reveal = on(b, 'noPath'), scan = between(b, 'earlier', 'ownPrefix');
  const same = between(b, 'exactly', 'same'), keep = on(b, 'keys');
  const bi = on(b, 'bidirectional', 24) * before(b, 'causal');
  const back = on(b, 'causal'), merge = between(b, 'causal', 'leave');
  const store = between(b, 'leave', 'hbm');
  const mask = ease((b.frame - 22) / 20) * (1 - .82 * store);
  term(g, '因果前缀', 'Causal prefix', 225, 119, before(b, 'leave'), b.intro());
  term(g, '键值缓存', 'KV cache', 225, 119, store, store);
  prefixRow(g, upperY, 1 - .56 * store, 1 - .56 * store);

  const y = 327, dy = 37, rowY = y + oldSlot * dy + 12;
  for (let r = 0; r < 6; r++) for (let c = 0; c <= r; c++) {
    const selected = r === oldSlot;
    const pulse = ease(scan * (oldSlot + 1) - c);
    const a = selected ? .28 + .72 * pulse : .18;
    tile(g, [tokenX(c), y + r * dy, tokenW, 24], selected ? P.lightCyan : P.cyan, a * mask);
  }
  math(g, 'q₄', 270, rowY, 34, P.gold, reveal * mask, 'right');
  g.line([centerX(oldSlot), upperY + tokenH + 6, centerX(oldSlot), y - 9],
    P.gold, 2.3, reveal * mask, true);
  // The future column has no cell in this row. Only the counterfactual
  // bidirectional channel can put a mark at (give, up).
  const future = centerX(5);
  g.path([[future, upperY + tokenH + 7], [future, rowY], [tokenX(oldSlot) + tokenW + 20, rowY]],
    P.coral, 2.5, bi, true, true);
  hollow(g, future, rowY, 10, P.coral, bi);
  math(g, 'Bidirectional', 1450, 229, 34, P.coral, bi);
  math(g, 'Causal', 1450, 229, 34, P.lightCyan, reveal * before(b, 'bidirectional') + back);

  const rx = 1391, yy = 386, labels = reveal * before(b, 'causal');
  math(g, 'x₁:₅', rx - 127 + 63, 319, 30, P.white, labels);
  math(g, 'x₁:₆', rx + 127 + 63, 319, 30, P.white, labels);
  math(g, 'k₄', 1234, yy + 13, 33, P.white, reveal * before(b, 'leave'), 'right');
  math(g, 'v₄', 1234, yy + 111, 33, P.white, on(b, 'values') * before(b, 'leave'), 'right');
  math(g, '=', rx + 63, yy + 13, 36, P.gold, same * before(b, 'bidirectional'));
  cacheRails(g, .22 + .78 * back);
  // Follow the two passes all the way into the same physical address.
  for (const [yFrom, yTo, color, a] of [[yy, keyY, P.cyan, reveal],
    [yy + 98, valueY, P.lightCyan, on(b, 'values')]] as const) {
    const x = mix(rx - 127 * (1 - merge), tokenX(oldSlot), store);
    cacheVector(g, x, mix(yFrom, yTo, store), color, a);
    cacheVector(g, rx + 127 * (1 - merge), yFrom, color, a * (1 - merge));
  }
  for (let i = 0; i < 5; i++) {
    if (i !== oldSlot) storedPair(g, i, store, mix(-57, 0, store));
  }
  const read = between(b, 'useAgain', 'beginning');
  const port: Point = [centerX(oldSlot), 618];
  const target: Point = [centerX(oldSlot), 553];
  g.line([...port, ...target], P.lightCyan, 2.2, on(b, 'useAgain'), true, true);
  packet(g, port, target, read, P.gold, keep);
}
