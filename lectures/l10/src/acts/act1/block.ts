import {Clock, Stage, P, anchor, between, brick, ease, math, measure, mix, on, signal,
  tile, until, verticalMeasure, type XY} from './drawing';

function activation(g: Stage, x: number, y: number, parts: number, a: number) {
  const pitch = 21;
  for (let i = 0; i < parts; i++)
    brick(g, x, y + (i - (parts - 1) / 2) * pitch, 21, pitch - 3, P.cyan, a);
}
function gatedBlock(g: Stage, b: Clock, a: number) {
  const y = 438, fork = 592, merge = 1234;
  const upper = 283, lower = 600;
  // Carry the selected attention result from the previous batch row into the input port.
  const travel = between(b, 'attention', 'activations');
  const left = mix(1360, 197, travel), top = mix(426, y - 47, travel);
  const w = mix(255, 253, travel), h = mix(78, 94, travel);
  g.glass([left, top, w, h], P.blue, a);
  math(g, 'A[b₁]', left + w / 2, top + h / 2, 35, a * until(b, 'attention'));
  math(g, 'Attention', left + w / 2, top + h / 2, 37, a * on(b, 'activations'));
  a *= on(b, 'activations', 22);
  const input = on(b, 'activations'), split = on(b, 'split');
  g.line([450, y, fork, y], P.lightCyan, 2.6, a, false, true);
  activation(g, 529, y, 1, a);
  math(g, 'D', 529, y + 57, 31, a, P.lightCyan);

  const heads = a * split;
  const headLeft = 199, hPitch = 36;
  for (let h = 0; h < 7; h++) {
    const x = headLeft + (h + .5) * hPitch;
    if (h === 4) {
      for (const dx of [-10, 0, 10]) g.dot(x + dx, 245, 2.5, P.lightCyan, heads);
    } else brick(g, x, 245, hPitch - 5, 39, P.cyan, heads);
  }
  measure(g, headLeft, headLeft + 7 * hPitch, 199, P.lightCyan, heads, -10);
  math(g, 'D = NH', 325, 147, 36, heads, P.lightCyan);
  measure(g, headLeft, headLeft + hPitch, 284, P.gold, heads);
  math(g, 'H', headLeft + hPitch / 2, 325, 28, heads, P.gold);
  anchor(g, '头宽 · Head width', 293, 329, heads, 'left', 28);
  g.line([325, 373, 325, y - 47], P.cyan, 2, heads);

  const up = on(b, 'up'), gate = on(b, 'gate'), down = on(b, 'down');
  for (const [yy, name, active, cue, arrive] of [
    [upper, 'Up', up, 'up', 'gate'], [lower, 'Gate', gate, 'gate', 'down'],
  ] as const) {
    const alpha = mix(.32, 1, active) * a;
    const start: XY[] = [[fork, y], [fork, yy], [692, yy]];
    const end: XY[] = [[880, yy], [1113, yy], [1113, y + (yy < y ? -27 : 27)], [merge, y + (yy < y ? -27 : 27)]];
    g.path(start, P.lightCyan, 2.3, alpha, true, yy === lower);
    tile(g, [692, yy - 36, 188, 72], name, yy === upper ? P.blue : P.purple, alpha, 34);
    g.path(end, yy === upper ? P.cyan : P.purple, 2.4, alpha, true, yy === lower);
    activation(g, 1005, yy, 4, alpha);
    signal(g, start, between(b, 'activations', cue), P.gold, alpha);
    signal(g, end, between(b, cue, arrive), P.gold, alpha);
  }
  // Elementwise multiplication joins the two F-wide activations. One D-wide vector leaves Down.
  tile(g, [merge - 1, y - 51, 95, 102], '⊙', P.gold, a * mix(.35, 1, gate), 43);
  g.line([merge + 94, y, 1438, y], P.lightCyan, 2.4, a, false, true);
  tile(g, [1438, y - 39, 149, 78], 'Down', P.blue, a * mix(.35, 1, down), 33);
  g.line([1587, y, 1694, y], P.lightCyan, 2.4, a, true, true);
  activation(g, 1660, y, 1, a * mix(.35, 1, down));
  math(g, 'D', 1660, y + 58, 31, a * down, P.lightCyan);
  const outward: XY[] = [[1329, y], [1438, y]];
  signal(g, outward, between(b, 'down', 'back'), P.gold, a);
  const inner = a * on(b, 'four', 17) * until(b, 'split');
  verticalMeasure(g, 1048, upper - 40, upper + 40, P.gold, a * on(b, 'inner') * until(b, 'split'));
  math(g, 'F ≈ 4D', 1179, 193, 40, inner, P.gold);
  math(g, 'D → F', 786, 205, 34, a * up * until(b, 'four'), P.lightCyan);
  math(g, 'F → D', 1513, 339, 34, a * down * until(b, 'split'), P.lightCyan);
  measure(g, fork, 1587, 695, P.lightCyan, a * on(b, 'mlp'));
  math(g, 'Feedforward', 1089, 751, 37, a * on(b, 'mlp'));
  signal(g, [[450, y], [fork, y]], between(b, 'activations', 'mlp'), P.gold, input * a);
}

function sequenceRulers(g: Stage, b: Clock, a: number) {
  const left = 455, pitch = 132, columns = 8, right = left + columns * pitch;
  const history = on(b, 'history'), queries = on(b, 'queries');
  const single = between(b, 'single', 'step');
  const gridY = 570, rowGap = 80;
  anchor(g, '历史长度 · History length', left, 143, history * a, 'left', 37);
  measure(g, left, right, 245, P.lightCyan, a, -13);
  math(g, 'S', (left + right) / 2, 194, 44, a, P.lightCyan);
  for (let c = 0; c < columns; c++) {
    const x = left + (c + .5) * pitch;
    const reveal = ease((b.frame - b.row.cues.history - 6 * c) / 24);
    brick(g, x, 305, pitch - 11, 58, P.cyan, mix(.22, 1, reveal) * a);
    g.line([x, 349, x, gridY - 33], P.axis, 1.6, .48 * history * a, false, true, true);
    for (let r = 0; r < 3; r++) {
      const factor = r ? 1 - single : 1;
      const y = gridY + r * rowGap;
      g.rect([x - (pitch - 12) / 2, y - 30, pitch - 12, 60], P.blue, 1.5, a * factor * .48, true);
      brick(g, x, y, pitch - 12, 60, r ? P.blue : P.gold, a * queries * factor * (r ? .38 : .85));
    }
  }
  const bottom = gridY + 30 + 2 * rowGap * (1 - single);
  verticalMeasure(g, left - 46, gridY - 30, bottom, P.gold, a);
  math(g, 'T', left - 116, (gridY - 30 + bottom) / 2, 44, a * until(b, 'step'), P.gold);
  math(g, 'T = 1', left - 143, gridY, 40, a * on(b, 'step'), P.gold);
  g.line([left - 46, gridY - 30, left - 46, gridY + 30], P.gold, 4, a * on(b, 'one', 10), false, true);
  const historyRead: XY[] = [[left + pitch / 2, 380], [right - pitch / 2, 380]];
  signal(g, historyRead, between(b, 'history', 'backAt'), P.lightCyan, a);
  const active = mix(left + pitch / 2, right - pitch / 2, between(b, 'queries', 'now'));
  g.dot(active, gridY + 52, 6.5, P.gold, queries * a * until(b, 'single'));
  measure(g, left, right, gridY + 68, P.gold, on(b, 'step') * a);
}

export function blockShapes(g: Stage, b: Clock) {
  const rulers = on(b, 'lengths', 44);
  gatedBlock(g, b, 1 - rulers);
  const letters = until(b, 'lengths', 24);
  for (const mark of g.items) if (mark.kind === 'text') mark.a *= letters;
  sequenceRulers(g, b, rulers);
}
