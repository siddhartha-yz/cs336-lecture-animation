import {P, at, between, bracket, ease, mix, tensor, term, text, wire, type Point, type Scene} from './ink';

const strips = [P.cyan, P.lightCyan, P.green, P.purple];

export const sequence: Scene = (g, b) => {
  term(g, '序列并行', 'Sequence parallelism', 222, 112, 41);
  g.tex('10\\,sbh \\to \\frac{10\\,sbh}{T}', 1690, 113, 33, 'formula', {color: P.gold, a: at(b, 'saving'), align: 'right', write: at(b, 'saving', 44)});
  const split = at(b, 'scatter', 69), gather = at(b, 'gather', 85);
  const old = 1 - ease(split / .46), pieces = ease((split - .48) / .52);
  const half = 590, gap = 36 * split, x = 370, top = 223;
  g.glass([x, top, 2 * half, 84], P.gold, 1 - split);
  text(g, 'All-Reduce  ·  2 sbh', 960, top + 42, 40, P.white, old);
  g.glass([x - gap / 2, top, half, 84], P.gold, split);
  g.glass([x + half + gap / 2, top, half, 84], P.cyan, split * mix(.34, 1, gather));
  text(g, 'Reduce-Scatter  ·  1 sbh', x + (half-gap)/2, top+42, 32, P.white, pieces);
  text(g, 'All-Gather  ·  1 sbh', x + (3*half+gap)/2, top+42, 32, P.white, pieces * mix(.40, 1, gather));
  bracket(g, x, x + 2*half, 339, P.gold, at(b, 'identity'));
  text(g, '2 sbh', 960, 384, 37, P.gold, at(b, 'identity'));
  for (const [from, to, start, end, color] of [
    ['out', 'scatter', x, x+2*half, P.gold], ['scatter', 'local', x, x+half, P.gold],
    ['gather', 'volume', x+half, x+2*half, P.cyan],
  ] as const) {
    const traffic = between(b, from, to);
    g.dot(mix(start, end, traffic), 339, 7, color, Math.sin(Math.PI*traffic)**2);
  }

  const cut = between(b, 'cut', 'local'), rejoin = between(b, 'gather', 'volume');
  const opened = cut * (1 - rejoin);
  const w = 280, h = 146, y = 508;
  const norm = at(b, 'norm'), sweep = between(b, 'token', 'cut');
  const local = between(b, 'local', 'gather'), normalize = at(b, 'local') * (1 - gather);
  for (const [i, color] of strips.entries()) {
    const xx = 960 + (i - 2) * w + (i - 1.5) * 41 * opened;
    tensor(g, [xx + 1, y, w - 2, h], 4, 4, color, mix(.64, .97, opened));
    // LayerNorm reads the complete feature column of a token. The cursor
    // travels along sequence and never clips off a hidden coordinate.
    const offset = sweep * (4*w - 26) - i*w + 13;
    if (offset >= 0 && offset <= w) {
      const on = norm * (1 - at(b, 'cut')) * ease(offset/14) * ease((w-offset)/14);
      g.line([xx + offset, y - 9, xx + offset, y + h + 9], P.gold, 4, on);
    }
    const tokenX = xx + mix(12, w-12, local);
    g.line([tokenX, y-8, tokenX, y+h+8], P.gold, 3, normalize);
    text(g, 'GPU ' + i, xx + w/2, y - 38, 28, color, ease((opened-.48)/.52));
    bracket(g, xx + 1, xx + w - 1, 696, color, opened);
    text(g, 's/T × h', xx + w/2, 742, 30, P.white, opened);
  }
  text(g, 'LayerNorm / Dropout', 960, 453, 30, P.white, norm * (1 - ease(cut/.45)));
  g.path([[289, y], [277, y], [277, y + h], [289, y + h]], P.white, 2, 1, true);
  text(g, 'h', 239, y + h / 2, 34);
  bracket(g, 400, 1520, 696, P.lightCyan, 1 - opened);
  text(g, 's', 960, 741, 35, P.lightCyan, 1 - opened);
  text(g, 'LayerNorm / Dropout', 960, 820, 34, P.white, normalize);
  text(g, 'ΔComm = 0', 625, 820, 37, P.gold, at(b, 'volume'));
  text(g, '(24 + 10) sbh / T = 34 sbh / T', 1244, 820, 37, P.green, at(b, 'linear'));
};

export const conjugateSP: Scene = (g, b) => {
  const shard = at(b, 'slice'), materialize = between(b, 'materialize', 'tp');
  const gates = at(b, 'gates'), fwd = at(b, 'forward'), bwd = at(b, 'back');
  term(g, '按需拼齐', 'SP → TP → SP', 222, 112, 41);
  text(g, 'FSDP for activations', 1690, 113, 37, P.gold, at(b, 'analogy'), 'right');
  const y = 352, h = 194, w = 110;
  for (const x of [297, 1513]) {
    tensor(g, [x, y, w, h], 6, 2, strips[0], mix(.64, .98, shard));
    text(g, 'SP', x + w/2, 289, 40, strips[0]);
    text(g, 's/T × h', x + w/2, 595, 31, P.white, at(b, 'residual'));
    text(g, 'LayerNorm', x + w/2, 643, 26, P.white, at(b, 'residual'));
  }
  // One TP rank needs every position temporarily; each stripe is one SP rank's
  // contribution. The matmul still owns only its local projection weights.
  for (const [i, color] of strips.entries()) {
    const active = i === 0 ? 1 : materialize;
    tensor(g, [735 + i*(w+3), y, w, h], 6, 2, color, mix(.19, 1, active));
  }
  text(g, 'TP', 959, 289, 40, P.gold);
  text(g, 'Attention / MLP', 959, 595, 32);
  text(g, 's × h', 959, 651, 31, P.gold, at(b, 'focus'));
  for (const [i, [left, right]] of [[428, 714], [1204, 1492]].entries()) {
    const upper: Point[] = [[left, 401], [left + 46, 401], [left + 46, 268],
      [right - 46, 268], [right - 46, 401], [right, 401]];
    const lower: Point[] = [[right, 504], [right - 46, 504], [right - 46, 680],
      [left + 46, 680], [left + 46, 504], [left, 504]];
    const u = i ? between(b, 'scatter', 'back') : between(b, 'gather', 'scatter');
    const v = i ? between(b, 'back', 'adjointLeft') : between(b, 'adjointLeft', 'speechEnd');
    wire(g, upper, P.green, u, mix(.23, 1, fwd) * mix(1, .45, bwd));
    wire(g, lower, P.orange, v, mix(.18, 1, bwd));
    g.line([right - 22, 401, right, 401], P.green, 2, fwd, true);
    g.line([left + 22, 504, left, 504], P.orange, 2, bwd, true);
    const cx = (left + right)/2;
    text(g, i ? 'ḡ' : 'g', cx, 452, 51, P.white, gates);
    text(g, i ? 'Reduce-Scatter' : 'All-Gather', cx, 215, 31, P.green, i ? at(b, 'scatter') : at(b, 'gather'));
    text(g, i ? 'ḡ* = All-Gather' : 'g* = Reduce-Scatter', cx, 751, 30, P.orange,
      i ? at(b, 'adjointRight') : at(b, 'adjointLeft'));
  }
  text(g, 'Forward  →', 960, 210, 28, P.green, fwd);
  text(g, '←  Backward', 960, 751, 28, P.orange, bwd);
};
