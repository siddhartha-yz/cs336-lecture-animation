import {Stage, P, ranks, label, term, bracket, appear, position, mix, ease, type Scene, type Ink} from './ink';

// Excerpts of lecture_08.py. Continuations below a numbered line are soft wraps.
const setupLines = [
  ['372', 'micro_batch_size = int_divide(', 'batch'],
  ['', '    batch_size, num_micro_batches)', 'size'],
  ['375', 'micro_batches = data.chunk(', 'chunk'],
  ['', '    chunks=num_micro_batches, dim=0)', 'slices'],
  ['378', 'micro_batches = [', 'empty'],
  ['', '    torch.empty(micro_batch_size, num_dim,', 'empty'],
  ['', '                device=get_device(rank))', 'shape'],
  ['', '    for _ in range(num_micro_batches)]', 'shape'],
] as const;
const loopLines = [
  ['380', 'for x in micro_batches:', 'loop'],
  ['382', '    if rank - 1 >= 0:', 'recv'],
  ['383', '        dist.recv(tensor=x, src=rank - 1)', 'recv'],
  ['386', '    for param in local_params:', 'matmul'],
  ['387', '        x = x @ param', 'matmul'],
  ['388', '        x = F.gelu(x)', 'gelu'],
  ['391', '    if rank + 1 < world_size:', 'send'],
  ['393', '        dist.send(tensor=x, dst=rank + 1)', 'send'],
] as const;
// Recorded output of line 392:
// https://github.com/stanford-cs336/spring2025-lectures/blob/main/var/traces/lecture_08_stdout.txt
const firstElements = ['-0.0603', '-0.1507', '-0.1025', '0.1981'];
const printWords = ['loop', 'recv', 'matmul', 'send'] as const;

export const codeTrace: Scene = (g, b) => {
  label(g, 'lecture_08.py', 204, 119, 53, P.white, 1, 'left', 'mono');
  term(g, '微批接力', 'Micro-batch handoff', 1010, 119, 33, P.lightCyan, 1, 'center');
  label(g, 'L372–394', 1714, 119, 35, P.lightCyan, .28 + .72 * appear(b, 'lines'), 'right', 'mono');
  const turn = appear(b, 'loop', 48, -24);
  const setup = 1 - ease(2 * turn), loop = ease(2 * turn - 1);
  const lineY = (i: number) => 222 + 46 * i;
  const highlight = (rows: typeof setupLines | typeof loopLines, a: number) => {
    if (a <= 0) return;
    rows.forEach(([line, code, word], i) => {
      const next = rows.slice(i + 1).find(r => r[2] !== word);
      const lit = appear(b, word, 23) * (next ? 1 - appear(b, next[2], 23) : 1);
      label(g, line, 252, lineY(i), 22, P.lightCyan, .75 * a, 'right', 'mono');
      label(g, code, 288, lineY(i), 26, P.white, (.53 + .47 * lit) * a, 'left', 'mono');
      g.line([208, lineY(i) - 12, 208, lineY(i) + 12], P.gold, 3, lit * a);
    });
  };
  g.line([271, 198, 271, 554], P.axis, 1.2, .8, false, true);
  highlight(setupLines, setup);
  highlight(loopLines, loop);

  const cut = appear(b, 'chunk', 66), empty = appear(b, 'empty', 40);
  label(g, 'Rank 0', 1225, 210, 35, P.cyan);
  label(g, 'Rank 1', 1577, 210, 35, P.green);
  for (const r of ranks) {
    const y = 280 + 44 * r + r * 11 * cut;
    g.glass([1123, y, 204, 44], P.cyan, setup);
    for (let j = 1; j < 6; j++) g.line([1124 + 34 * j, y + 2, 1124 + 34 * j, y + 42], P.cyan, 1.2, .62 * setup);
    g.rect([1475, 280 + r * 55, 204, 44], P.green, 2, (.17 + .83 * empty) * setup, true, true);
  }
  label(g, '128', 1164, 542, 29, P.gold, setup * appear(b, 'batch'));
  label(g, '/ 4', 1226, 542, 29, P.gold, setup * appear(b, 'four'));
  label(g, '= 32', 1297, 542, 29, P.gold, setup * appear(b, 'size'));
  label(g, '32 × 1024', 1577, 542, 29, P.green, setup * empty);

  const stations = [1103, 1292, 1451, 1652];
  for (const [i, name] of ['2 × (xW → GELU)', 'send', 'recv', '2 × (xW → GELU)'].entries()) {
    label(g, name, stations[i], 267, 24, i === 0 ? P.cyan : i === 3 ? P.green : P.gold, loop);
  }
  for (const r of ranks) {
    const y = 326 + 59 * r, at = b.row.cues[printWords[r]];
    const u = ease((b.frame - at + 86) / 215), pulse = ease(u * 14) * ease((1 - u) * 14);
    label(g, 'm' + r, 1027, y, 23, P.white, loop);
    g.line([stations[0], y, stations[3], y], P.axis, 1.5, loop, true, true);
    for (const [i, x] of stations.entries()) g.dot(x, y, 5, i < 2 ? P.cyan : P.green, loop);
    const px = mix(stations[0], stations[3], u);
    g.data([px - 12, y - 8, 24, 16], P.lightCyan, loop * pulse);
  }

  const logTop = 647, logPitch = 49;
  g.line([219, logTop - 10, 219, logTop + 3 * logPitch + 14], P.cyan, 2, .78, false, true);
  label(g, 'lecture_08_stdout.txt', 246, 598, 23, P.lightCyan, 1, 'left', 'mono');
  for (const r of ranks) {
    const lit = appear(b, printWords[r], 22);
    const msg = '[pipeline_parallelism] Rank 0: sending 32x1024[' + firstElements[r] + '...] to rank 1';
    label(g, msg, 246, logTop + r * logPitch, 28, P.white, .18 + .82 * lit, 'left', 'mono');
  }
};

type Bar = {start: number; duration: number; name: string; ink: Ink};
const serial: Bar[] = [
  {start: 0, duration: 2, name: 'recv m', ink: P.orange},
  {start: 2, duration: 4, name: 'MatMul m', ink: P.green},
  {start: 6, duration: 2, name: 'send m', ink: P.orange},
  {start: 8, duration: 2, name: 'recv m+1', ink: P.orange},
  {start: 10, duration: 4, name: 'MatMul m+1', ink: P.green},
  {start: 14, duration: 2, name: 'send m+1', ink: P.orange},
];
const railStart = 356, unit = 82;
function bar(g: Stage, t: number, y: number, duration: number, name: string, ink: Ink, a: number) {
  const w = duration * unit - 5, x = railStart + t * unit;
  g.glass([x, y, w, 58], ink, a);
  label(g, name, x + w / 2, y + 29, 25, P.white, a);
}

function apiName(g: Stage, x: number, y: number, name: string, insert: number, alpha: number) {
  // DejaVu Sans Mono advances 0.602 em per character in the actual film font.
  const size = 30, em = size * .602;
  label(g, 'dist.', x, y, size, P.white, alpha, 'left', 'mono');
  label(g, 'i', x + 5 * em, y, size, P.gold, insert * alpha, 'left', 'mono');
  label(g, name, x + (5 + insert) * em, y, size, P.white, alpha, 'left', 'mono');
}

export const overlap: Scene = (g, b) => {
  term(g, '收发与计算', 'Communication overlap', 204, 119, 51);
  label(g, 'lecture_08.py  L395', 1697, 119, 27, P.lightCyan, .3 + .7 * appear(b, 'source'), 'right', 'mono');
  const sync = appear(b, 'sync', 40), insert = appear(b, 'prefix', 38);
  const async = appear(b, 'async', 42), slide = appear(b, 'launch', 120);
  term(g, '阻塞', 'Blocking', 208, 224, 36, P.white);
  apiName(g, 1168, 226, 'send', 0, .36 + .64 * sync);
  apiName(g, 1448, 226, 'recv', 0, .36 + .64 * sync);
  label(g, 'Rank r', railStart - 27, 321, 28, P.white, 1, 'right');
  for (const task of serial) {
    const a = task.ink === P.orange ? .24 + .76 * sync : 1;
    bar(g, task.start, 292, task.duration, task.name, task.ink, a);
  }
  const serialTime = position(b, [['sync', 0], ['recv', 1], ['block', 1.6], ['wire', 2], ['prefix', 5.8]]);
  const hot = appear(b, 'sync') * (1 - appear(b, 'prefix'));
  const topX = railStart + serialTime * unit;
  g.path([[topX - 7, 266], [topX, 274], [topX + 7, 266]], P.gold, 3, hot);
  bracket(g, railStart, railStart + 16 * unit - 5, 381, -12, P.orange, sync);

  term(g, '异步', 'Asynchronous', 208, 479, 36, P.white, .22 + .78 * insert);
  apiName(g, 1168, 480, 'send', insert, .22 + .78 * insert);
  apiName(g, 1448, 480, 'recv', insert, .22 + .78 * insert);
  label(g, 'Tensor Core', railStart - 29, 593, 27, P.white, .45 + .55 * async, 'right');
  label(g, 'NIC', railStart - 29, 697, 28, P.lightCyan, .45 + .55 * async, 'right');
  const a = .18 + .82 * async;
  // Keep every dependency: receive m before using m, and finish computing m
  // before sending it. Only independent transfers slide beneath computation.
  bar(g, 2, 564, 4, 'MatMul m', P.green, a);
  bar(g, mix(10, 6, slide), 564, 4, 'MatMul m+1', P.green, a);
  bar(g, 0, 668, 2, 'recv m', P.cyan, a);
  // A nonblocking receiver can post the next receive before sending the
  // previous output. Both operations keep their order on this NIC track.
  bar(g, mix(6, 2, slide), 668, 2, 'recv m+1', P.cyan, a);
  bar(g, mix(8, 6, slide), 668, 2, 'send m', P.cyan, a);
  bar(g, mix(14, 10, slide), 668, 2, 'send m+1', P.cyan, a);
  const probe = position(b, [['nic', 2], ['next', 2.6], ['overlap', 3.1], ['tensor', 3.4], ['end', 3.85]], 2);
  const px = railStart + probe * unit;
  g.line([px, 631, px, 657], P.gold, 2.5, appear(b, 'nic'), false, true);
  g.dot(px, 644, 4.5, P.gold, appear(b, 'nic'));
  bracket(g, railStart, railStart + mix(16, 12, slide) * unit - 5, 792, -12, P.green, a);
};
