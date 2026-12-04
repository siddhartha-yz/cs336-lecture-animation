import {Clock, Stage, P, anchor, before, between, ink, mix, on, pin, tile, wire} from './apparatus';

const count = 100, salient = 67, small = 25;
const left = 220, pitch = 9.0, width = count * pitch;
const center = (c: number) => left + (c + .5) * pitch;

// Lin et al., §3.2, eq. (2). Re-typeset the scaled quantizer itself on paper.
// The bars on the black stage are a channel index, not digitized activations.
function paper(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  const x = 216, y = 149, w = 1488, h = 601;
  const awq = on(b, 'awq'), selected = on(b, 'author', 48);
  g.paper([x, y, w, h], a);
  ink(g, 'Activation-aware Weight Quantization', x + 49, y + 67, 43, a, 'left', P.bg);
  g.line([x + 50, y + 120, x + w - 50, y + 120], P.bg, 1.1, .6 * a);
  ink(g, 'Salient-channel selection', 269, 328, 32, a, 'left', P.bg);
  ink(g, 'Per-channel scaling', 971, 328, 32, a, 'left', P.bg);
  // Mixed-precision motivation from the original figure: select by the input,
  // then keep that same column of W in FP16. The deployed method is at right.
  const x0 = 275, dx = 5.6, base = 503;
  for (let c = 0; c < count; c++) {
    const ht = c === salient ? 106 : 11 + (17 * c % 13);
    tile(g, [x0 + dx * c, base - ht, dx - .55, ht], c === salient ? P.gold : P.blue, a);
  }
  g.line([x0, base + 2, x0 + dx * count, base + 2], P.bg, 1.4, a);
  for (let r = 0; r < 3; r++) {
    const yy = 536 + 15 * r;
    tile(g, [x0, yy, dx * count, 12], P.blue, a);
    for (let c = 1; c < count; c++) g.line([x0 + c * dx, yy, x0 + c * dx, yy + 12], P.white, 1, .8 * a);
    tile(g, [x0 + salient * dx, yy, dx, 12], P.gold, a * selected);
  }
  const sx = x0 + dx * salient;
  g.rect([sx - 3, 529, dx + 6, 55], P.bg, 1.6, a * selected, true);
  ink(g, '99% INT3', x0, 639, 29, a, 'left', P.bg);
  ink(g, '1% FP16', x0 + dx * count, 639, 29, a * selected, 'right', P.bg);
  // Equation (2), with the common 1/s applied to the input before inference.
  ink(g, 'Q(w · s) · (x / s)', 972, 425, 40, a, 'left', P.bg);
  ink(g, '= Δ′ · Round(ws / Δ′) · (x / s)', 972, 502, 35, a, 'left', P.bg);
  for (const [i, name] of ['w', 'x'].entries()) {
    const yy = 589 + 58 * i, start = 1048, step = i ? 27 : 53;
    ink(g, name, 972, yy, 29, a, 'left', P.bg);
    g.line([start, yy, 1637, yy], P.bg, 1.4, a, true, true);
    for (let j = 0; j < 9; j++) g.line([start + 19 + j * step, yy - 6, start + 19 + j * step, yy + 6], P.bg, 1.3, a);
    g.dot(start + 19 + 5 * mix(39, step, awq), yy, 6.5, P.bg, a, true);
  }
  ink(g, 'Lin et al., 2023 · AWQ', x + w - 31, y + h - 32, 18, a, 'right', P.bg, 'source');
}

export function activationChannels(g: Stage, b: Clock) {
  const sheet = before(b, 'weights', 50), stage = on(b, 'weights', 47);
  paper(g, b, sheet);
  if (stage <= 0) return;
  const high = on(b, 'large', 52), outlier = on(b, 'outlier'), int3 = on(b, 'int', 36);
  const protect = on(b, 'protect'), scaled = on(b, 'scale', 48), precision = on(b, 'precision');
  anchor(g, '异常大激活主导误差 · Outlier Activation Channels', left, 118, 34,
    on(b, 'channels') * before(b, 'precision'));
  ink(g, '|xⱼ|', left, 195, 41, stage);
  const base = 422, matrixY = 494, rowH = 36;
  const select = between(b, 'tiny', 'outlier'), scan = mix(center(small), center(salient), select);
  for (let c = 0; c < count; c++) {
    const ordinary = 15 + (c * 19 % 17) + 8 * Math.sin(c * 1.7);
    const h = c === salient ? mix(33, 226, high) : ordinary;
    tile(g, [left + c * pitch + 1, base - h, pitch - 1.7, h], c === salient ? P.gold : P.cyan, stage);
  }
  g.line([left - 3, base + 5, left + width + 6, base + 5], P.white, 1.7, stage, false, true);
  const scanOn = on(b, 'tiny');
  wire(g, [[scan, base + 17], [scan, matrixY - 18]], P.gold, scanOn * stage, 2.4, true);
  for (let r = 0; r < 5; r++) {
    const y = matrixY + r * rowH;
    // A protected FP16 column in the comparison becomes INT3 again when its
    // scale takes over. Keep the alternative fills optically exclusive.
    const fp16 = protect * (1 - scaled), sx = left + salient * pitch;
    for (const [x, w, selected] of [[left, salient * pitch, false], [sx, pitch, true],
      [sx + pitch, (count - salient - 1) * pitch, false]] as const) {
      const ordinary = selected ? 1 - fp16 : 1;
      tile(g, [x, y, w, rowH - 5], P.blue, stage * (1 - int3) * ordinary);
      tile(g, [x, y, w, rowH - 5], P.cyan, int3 * ordinary);
      if (selected) tile(g, [x, y, w, rowH - 5], P.gold, fp16);
    }
    for (let c = 1; c < count; c++) g.line([left + c * pitch, y, left + c * pitch, y + rowH - 5], P.white, 1, .71 * stage);
  }
  const sx = left + salient * pitch;
  g.rect([sx - 4, matrixY - 7, pitch + 8, 5 * rowH + 9], P.gold, 2.3, protect, true);
  ink(g, 'W', left, 736, 41, stage);
  ink(g, 'FP16', left + 89, 737, 32, on(b, 'fp') * before(b, 'int'));
  ink(g, 'INT3', left + 89, 737, 32, int3);
  ink(g, '99% INT3', left + width, 737, 33, protect, 'right', P.lightCyan);

  const rx = 1250, end = 1696, bottom = 424;
  ink(g, '|Δy| = |xⱼ Δwⱼ|', rx, 179, 38, stage);
  ink(g, 'Same rounding error  |Δwⱼ|', rx, 238, 25, stage * before(b, 'scale'));
  ink(g, 'After channel scaling', rx, 238, 25, scaled);
  g.line([rx, bottom, end, bottom], P.axis, 1.6, stage, false, true);
  for (const [i, h] of [14, mix(16, 145, outlier)].entries()) {
    const x = rx + 61 + i * 204;
    const remaining = i ? h * mix(1, .50, scaled) : h;
    if (i) g.rect([x, bottom - h, 74, h], P.gold, 1.4, scaled, true, true);
    tile(g, [x, bottom - remaining, 74, remaining], i ? P.gold : P.cyan, i ? outlier : scanOn);
    ink(g, i ? 'Outlier' : 'Small', x + 37, bottom + 39, 23, i ? on(b, 'error') : scanOn, 'center');
  }
  const rightAnchor = on(b, 'protect');
  anchor(g, '极少数关键通道护盾 · Protect Salient Channels', end, 536, 25, rightAnchor, 'right');
  ink(g, '1%   /   FP16', rx, 604, 37, precision * before(b, 'scale'), 'left', P.gold);
  ink(g, 'Q(sw) · (x / s)', rx, 604, 37, scaled, 'left', P.gold);
  ink(g, 'Per-channel scale s', rx, 671, 26, scaled);
  g.line([rx, 725, end, 725], P.axis, 1.65, stage, false, true);
  for (let i = 0; i <= 8; i++) g.line([rx + i * 54, 719, rx + i * 54, 731], P.axis, 1.4, stage);
  pin(g, rx + 216 * scaled, 725, P.gold, scaled, 7);
  anchor(g, '其余压至 3-bit 保真 · Rest INT3, Accuracy Intact', left, 803, 31, on(b, 'accuracy'));
}
