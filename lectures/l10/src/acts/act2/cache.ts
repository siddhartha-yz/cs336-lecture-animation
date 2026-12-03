import {Clock, Stage, P, before, between, ease, hBracket, math, mix, on, packet, term,
  tile, vBracket, type Point} from './ink';
import {cacheRails, keyY, prefixRow, storedPair, token, tokenH, tokenW, tokenX,
  upperY, valueY} from './tokens';

const cx = (i: number) => tokenX(i) + tokenW / 2;
const oldSlot = 3;

export function prefillThenAppend(g: Stage, b: Clock) {
  const pre = on(b, 'firstPass', 32), scores = on(b, 'scores', 29);
  const fill = on(b, 'fill', 34), sample = on(b, 'sample'), shift = between(b, 'nextPass', 'sampledToken');
  const decode = on(b, 'nextPass', 35), history = on(b, 'attend');
  const newScores = on(b, 'fresh'), fresh = on(b, 'newKV');
  const append = between(b, 'append', 'repeat');
  term(g, '预填充', 'Prefill', 230, 118, before(b, 'nextPass'), b.intro());
  term(g, '解码', 'Decode', 230, 118, decode, decode);

  const level = .3 + .7 * pre, modelLeft = 1317, modelRight = 1616;
  prefixRow(g, upperY, level * (1 - .82 * decode));
  const inputBus = pre * (1 - decode);
  const busY = upperY - 40;
  for (let i = 0; i < 5; i++)
    g.line([cx(i), upperY - 5, cx(i), busY], P.cyan, 2, inputBus, false, true);
  g.path([[cx(0), busY], [1260, busY], [1260, upperY + 33], [modelLeft - 10, upperY + 33]],
    P.cyan, 2.5, inputBus, true);
  g.glass([modelLeft, upperY - 11, modelRight - modelLeft, 88], P.purple);
  math(g, 'Transformer', (modelLeft + modelRight) / 2, upperY + 33, 37);
  const mx = (modelLeft + modelRight) / 2;
  g.line([mx, upperY + 86, mx, 333], P.purple, 2.3, scores, true, true);
  math(g, 'p(· | x₁:₅)', mx, 374, 40, P.white, scores * before(b, 'fresh'));
  math(g, 'p(· | x₁:₆)', mx, 374, 40, P.gold, newScores);

  const sideways = ease(shift / .58), up = ease((shift - .58) / .42);
  token(g, 5, mix(436, upperY, up), sample, mix(mx - tokenW / 2, tokenX(5), sideways));
  const lastX = tokenX(5) + tokenW;
  g.line([lastX + 9, upperY + 33, modelLeft - 11, upperY + 33],
    P.gold, 2.8, shift, true, true);
  g.line([mx, 415, mx, 426], P.gold, 2, sample * (1 - shift), true, true);

  cacheRails(g);
  for (let j = 0; j < 6; j++) {
    for (const y of [keyY, valueY]) g.rect([tokenX(j) + 3, y - 6, tokenW - 6, 39],
      P.lightCyan, 1.2, .24, true, true);
    if (j < 5) storedPair(g, j, fill);
  }
  const readY = 546, historyEnd = 1231;
  for (let j = 0; j < 5; j++) {
    const tap = tokenX(j) + tokenW + 7;
    g.line([tap, valueY + 14, tap, readY], P.cyan, 1.7, history, false, true);
    for (const yy of [keyY, valueY])
      g.line([tap - 16, yy + 14, tap, yy + 14], P.cyan, 1.7, history, false, true);
    packet(g, [tap, keyY - 12], [tap, readY],
      between(b, 'attend', 'history'), P.lightCyan, history);
  }
  g.path([[tokenX(0) + tokenW + 7, readY], [historyEnd, readY], [historyEnd, upperY + 61],
    [modelLeft - 11, upperY + 61]], P.cyan, 2.3, history, true);
  const x = mix(mx - tokenW / 2, tokenX(5), append);
  storedPair(g, 5, fresh, mix(-101, 0, append), x);
  const loop = on(b, 'dependency', 36);
  // The next choice has a new index: sampling from these scores does not
  // send 'up' through the model a second time.
  const nextY = 470, nextPort: Point = [lastX + 10, nextY];
  g.glass([tokenX(5), nextY - tokenH / 2, tokenW, tokenH], P.gold, loop);
  math(g, 'x₇', cx(5), nextY, 32, P.white, loop);
  g.path([[1584, 374], [1728, 374], [1728, nextY]], P.gold, 2.3, loop, true, true);
  g.line([1728, nextY, ...nextPort], P.gold, 2.3, loop, true, true, true);
  packet(g, [1728, nextY], nextPort, between(b, 'successive', 'choices'), P.gold, loop);
}

const rulers = [
  {name: 'B', index: 'b', count: 4, selected: 1, cue: 'sequence'},
  {name: 'S', index: 's', count: 6, selected: 3, cue: 'position'},
  {name: 'L', index: 'l', count: 5, selected: 2, cue: 'layer'},
  {name: 'K', index: 'k', count: 3, selected: 1, cue: 'head'},
] as const;

export function whatOneCacheSlotHolds(g: Stage, b: Clock) {
  const address = on(b, 'address'), key = on(b, 'keyVector'), value = on(b, 'valueVector');
  const wide = on(b, 'headWidth'), prefill = on(b, 'prompt', 46), gen = on(b, 'generation');
  const append = between(b, 'grows', 'onePosition'), read = on(b, 'access');
  const detail = 1 - .82 * prefill;
  term(g, '序列', 'Sequence', 225, 120, before(b, 'headWidth'), b.intro());
  term(g, '头宽', 'Head width', 225, 120, wide, wide);
  rulers.forEach(({name, index, count, selected, cue}, j) => {
    const a = on(b, cue, 24), y = 243 + j * 80, left = 332, step = 64;
    math(g, name, left - 37, y + 16, 37, P.white, .3 + .7 * detail, 'right');
    for (let i = 0; i < count; i++) {
      const x = left + step * i;
      tile(g, [x, y, step - 7, 32], j === 3 ? P.purple : P.cyan,
        (i === selected ? .36 + .64 * a : mix(.5, .18, a)) * detail);
      if (i === selected) {
        g.rect([x - 3, y - 4, step - 1, 40], P.gold, 2.4, a * detail, true);
      }
    }
    math(g, index, 772, y + 16, 36, P.gold, a * detail);
  });
  // A single address is resolved before selecting either member of the pair.
  g.path([[817, 245], [834, 245], [834, 514], [817, 514]], P.lightCyan, 2, address * detail, true);
  g.line([847, 380, 1057, 380], P.lightCyan, 2.4, address * detail, true, true);
  math(g, '(b, s, l, k)', 946, 323, 32, P.lightCyan, address * detail);

  const xK = 1159, xV = 1379, vectorY = 277, h = 224;
  for (const [x, label, color, a] of [[xK, 'k', P.cyan, key], [xV, 'v', P.lightCyan, value]] as const) {
    // The vector is a column of coordinates. Its bracket H is independent
    // of the horizontal brace covering the two stored vectors.
    for (let i = 0; i < 7; i++) tile(g, [x, vectorY + 32 * i, 96, 28], color, a * detail);
    math(g, label, x + 48, 546, 37, color, a * detail);
  }
  hBracket(g, xK, xV + 96, 224, 12, P.gold, value * detail);
  math(g, '2', (xK + xV + 96) / 2, 177, 40, P.gold, value * detail);
  vBracket(g, 1530, vectorY, vectorY + h - 4, -12, P.lightCyan, wide * detail);
  math(g, 'H', 1578, vectorY + h / 2, 39, P.lightCyan, wide * detail);

  // Zoom back to the physical address. The original prompt occupies precisely
  // the same five slots as in prefill; generation only appends at the free end.
  cacheRails(g, .38 + .62 * prefill);
  const many = on(b, 'fill', 38);
  for (let i = 0; i < 5; i++) {
    const old = i === oldSlot ? .18 * address : 0;
    storedPair(g, i, old + (1 - old) * many);
  }
  storedPair(g, 5, append, 0, mix(tokenX(5) + 41, tokenX(5), append));
  const yy = 597, old = cx(oldSlot), query = cx(5);
  const reference: Point = [old, keyY - 10];
  g.line([old, yy, ...reference], P.lightCyan, 2.4, gen, false, true);
  g.line([query, yy, old, yy], P.gold, 2.4, read, true, true);
  g.dot(query, yy, 7, P.gold, read, true);
  packet(g, [query, yy], [old, yy], between(b, 'access', 'cost'), P.gold, read);
  math(g, 'q', query + 34, yy - 29, 32, P.gold, on(b, 'query'));
  math(g, 'S + 1', 1441, 702, 45, P.gold, gen);
}
