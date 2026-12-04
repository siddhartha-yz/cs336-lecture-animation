import {Clock, Stage, P, bracket, ease, glass, ink, mix, on, tensor, until, type Color} from './geometry';

const columns = [532, 1125], rows = [363, 552], width = 554, height = 151;

function rowKey(g: Stage, y: number, attention: boolean, a: number) {
  const x = 237;
  ink(g, attention ? 'Attention' : 'MLP', x, y + 34, 39, a, P.white, 'left');
  if (attention) {
    tensor(g, [x, y + 91, 45, 22], 1, 3, P.gold, a);
    tensor(g, [x + 68, y + 77, 57, 48], 3, 3, P.cyan, a);
    tensor(g, [x + 150, y + 77, 57, 48], 3, 3, P.green, a);
  } else {
    tensor(g, [x, y + 76, 90, 22], 1, 5, P.green, a);
    tensor(g, [x, y + 108, 90, 22], 1, 5, P.green, a);
    g.path([[x + 101, y + 87], [x + 118, y + 87], [x + 130, y + 103],
      [x + 149, y + 103]], P.white, 1.6, a);
    g.path([[x + 101, y + 119], [x + 118, y + 119], [x + 130, y + 103]], P.white, 1.6, a);
    tensor(g, [x + 160, y + 75, 46, 56], 5, 2, P.green, a);
  }
}

function sockets(g: Stage) {
  for (const y of rows) for (const x of columns) {
    g.rect([x, y, width, height], P.blue, 1.6, .71, true);
    // Corner jaws register the four empty destinations when their readouts arrive.
    for (const sign of [-1, 1]) {
      const xx = x + width / 2 + 82 * sign;
      g.path([[xx - 11 * sign, y + 49], [xx, y + 49], [xx, y + 102],
        [xx - 11 * sign, y + 102]], P.lightCyan, 1.7, .72);
    }
  }
}

export function notation(g: Stage, b: Clock) {
  const hist = on(b, 'history'), query = on(b, 'query'), focus = on(b, 'dominant');
  ink(g, '四象限统一记号 · 2×2 Workload Matrix', 222, 119, 35, 1, P.white, 'left');
  const metrics = [['FLOPs', 'flops'], ['HBM I/O', 'io'], ['FLOPs / byte', 'intensity']];
  metrics.forEach(([label, cue], i) => ink(g, label, 1134 + i * 196, 121, 26, on(b, cue)));
  rowKey(g, rows[0], false, mix(.38, 1, on(b, 'mlp')));
  rowKey(g, rows[1], true, mix(.38, 1, on(b, 'attention')));
  sockets(g);
  const notation = on(b, 'notation');
  for (const y of rows) g.line([494, y + 11, 494, y + height - 11], P.blue, 2.2, notation);
  for (const [i, name] of ['S = History Tokens', 'T = New Query Tokens'].entries()) {
    const x = columns[i], w = i ? 232 : 458, a = i ? query : hist;
    const c = i ? P.gold : P.cyan, y = 226;
    ink(g, name, x, 177, 28, a, c, 'left');
    bracket(g, x, x + w, y - 15, c, mix(.25, 1, a));
    const n = i ? 4 : 8;
    for (let j = 0; j < n; j++) {
      const xx = x + j * w / n;
      g.rect([xx, y, w / n - 5, 26], c, 1.4, .62, true);
      g.data([xx, y, w / n - 5, 26], c, .87 * ease(a * 1.6 - .55 * j / n));
    }
  }
  ink(g, 'Prefill', columns[0] + width / 2, 312, 34, until(b, 'prefill'));
  ink(g, 'Generation', columns[1] + width / 2, 312, 34, until(b, 'decode'));
  ink(g, '预填充 T 等于 S · Prefill: T = S', columns[0] + width / 2, 311, 29, on(b, 'prefill'));
  ink(g, '生成解码 T 等于 1 · Generation: T = 1', columns[1] + width / 2, 311, 28, on(b, 'decode'));
  for (const [i, cue] of ['prefill', 'decode'].entries()) {
    const a = on(b, cue);
    for (const y of rows) g.line([columns[i], y, columns[i] + width, y],
      i ? P.gold : P.lightCyan, 2.7, a);
  }
  glass(g, [226, 730, 426, 70], P.blue, focus);
  ink(g, 'Dominant MatMuls Only', 439, 765, 27, focus);
  ink(g, 'I = FLOPs / byte', 1678, 764, 32, on(b, 'symbolic'), P.white, 'right');
}

function cell(g: Stage, col: number, row: number, formula: string, color: Color, a: number) {
  const x = columns[col], y = rows[row];
  glass(g, [x, y, width, height], color, mix(.34, 1, a));
  // Each sample encodes the axes used by this cell. The decode-attention
  // fraction has one extra denominator cell for the single new query.
  const left = x + 34, top = y + 48;
  if (!row) {
    tensor(g, [left, top, col ? 33 : 136, 66], 3, col ? 1 : 6, color, a);
    if (col) for (let r = 0; r < 3; r++)
      g.line([left + 48, top + 11 + 22 * r, left + 128, top + 11 + 22 * r], color, 2.4, a);
  } else {
    tensor(g, [left, top, col ? 112 : 70, 22], 1, col ? 4 : 3, color, a);
    tensor(g, [left, top + 40, 140, 22], 1, col ? 5 : 6, color, a);
  }
  ink(g, formula, x + 360, y + 76, col && row ? 39 : 53, a, P.white);
}

export function slowest(g: Stage, b: Clock) {
  const enter = on(b, 'matrix'), compute = on(b, 'compute'), wall = on(b, 'wall', 32);
  ink(g, '四象限强度全景图 · Full 2×2 Intensity Map', 222, 134, 35, enter * until(b, 'wall'), P.white, 'left');
  ink(g, 'Transformer inference', 222, 134, 35, wall, P.white, 'left');
  ink(g, 'FLOPs / byte', 1678, 134, 32, enter, P.white, 'right');
  rowKey(g, rows[0], false, mix(.55, 1, on(b, 'prefill')));
  rowKey(g, rows[1], true, mix(.55, 1, on(b, 'attention')));
  for (const [i, label] of ['Prefill', 'Generation'].entries()) {
    const x = columns[i], color = i ? P.gold : P.cyan;
    ink(g, label, x, 224, 43, 1, P.white, 'left');
    ink(g, i ? 'T = 1' : 'T = S', x + width, 224, 37, 1, color, 'right');
    const end = x + (i ? 45 : width);
    const mode = on(b, i ? 'decode' : 'prefill');
    tensor(g, [x, 286, end - x, 22], 1, i ? 1 : 12, color, mix(.38, 1, mode));
    bracket(g, x, x + width, 265, color, .8);
  }
  cell(g, 0, 0, '≈ B · S', P.green, on(b, 'bs'));
  cell(g, 0, 1, 'S / 2', P.green, on(b, 'half'));
  cell(g, 1, 0, '≈ B', P.gold, on(b, 'b'));
  cell(g, 1, 1, 'S/(S+1) < 1', P.coral, on(b, 'below'));
  const batch = on(b, 'batch', 35);
  g.line([columns[1] + 34, rows[0] + 128, columns[1] + 34 + 131 * batch, rows[0] + 128],
    P.gold, 2.1, batch);
  g.line([columns[1], rows[1], columns[1] + width, rows[1]], P.coral, 2.5, on(b, 'fourth'));
  g.rect([columns[1] - 7, rows[1] - 7, width + 14, height + 14], P.coral, 2.5, wall, true);
  // The bracket closes under the bounded ratio as the speaker returns to its algebra.
  const algebra = on(b, 'algebra', 39);
  bracket(g, columns[1] + 207, columns[1] + 509, rows[1] + 121, P.coral, algebra);
  ink(g, '预填充稳居计算受限 · Prefill: Compute-Bound', columns[0] + width / 2, 766, 26, compute);
  ink(g, '解码注意力致命瓶颈 · Decode Attn: Memory Wall', columns[1] + width / 2, 766, 25, wall);
}
