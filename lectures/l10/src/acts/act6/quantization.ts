import {Clock, Stage, P, anchor, before, between, glass, ink, mix, on, pin,
  signal, tile, wire, type Color, type Point} from './apparatus';

export function payload(g: Stage, b: Clock) {
  const full = on(b, 'bf'), half = on(b, 'fp', 44), quarter = on(b, 'nibble', 48);
  const start = on(b, 'quantize'), traffic = on(b, 'bus'), latency = on(b, 'latency'), rate = on(b, 'throughput');
  const l = 216, pitch = 35, base = 221;
  ink(g, 'Bits per weight', l, 120, 36, on(b, 'bytes') * before(b, 'nibble'));
  anchor(g, '削减每项比特位宽 · BF16 → FP8 → INT4', l, 120, 34, quarter * before(b, 'throughput'));
  const rows = [
    {count: 16, title: 'BF16', bytes: '16 bits   /   2.0 B', color: P.cyan, a: full},
    {count: 8, title: 'FP8', bytes: '8 bits   /   1.0 B', color: P.green, a: half},
    {count: 4, title: 'INT4', bytes: '4 bits   /   0.5 B', color: P.gold, a: quarter},
  ];
  rows.forEach((row, j) => {
    const y = base + j * 184, span = row.count * pitch;
    ink(g, row.title, l, y - 40, 36, row.a);
    if (j === 1) ink(g, '/ INT8', l + 94, y - 40, 30, on(b, 'intEight'));
    ink(g, row.bytes, l + 590, y - 40, 28, row.a, 'right', row.color);
    // Each empty well records the original sixteen bits at the same physical scale.
    for (let i = 0; i < 16; i++) {
      const x = l + i * pitch;
      g.rect([x, y, pitch - 4, 54], P.blue, 1.3, j ? .46 : .67, true);
      if (i < row.count) tile(g, [x, y, pitch - 4, 54], row.color, j ? row.a : mix(.62, 1, full));
    }
    const braceY = y + 74;
    wire(g, [[l, braceY - 7], [l, braceY], [l + span - 4, braceY], [l + span - 4, braceY - 7]], row.color, row.a);
    if (j < 2) {
      const fold = j ? quarter : half;
      const source = l + span - 4, dest = l + span / 2 - 4;
      const route: Point[] = [[source, braceY + 8], [source, braceY + 25], [dest, braceY + 25]];
      const edge = mix(source, dest, fold);
      wire(g, [[source, braceY + 8], [source, braceY + 25], [edge, braceY + 25]], row.color, fold, 2, true);
      signal(g, route, fold, P.white);
    }
  });
  ink(g, 'Weight payload only', l, 748, 27, start);
  ink(g, 'Excludes scales & zero points', l, 795, 23, full, 'left', P.gloss, 'gloss');
  const error = on(b, 'rounding', 40);
  g.line([589, 754, 807, 754], P.axis, 1.7, error, false, true);
  for (let i = 0; i <= 4; i++) g.line([598 + 50 * i, 744, 598 + 50 * i, 764], P.white, 1.3, error);
  pin(g, mix(732, 748, error), 754, P.coral, error);
  ink(g, 'Δw', 736, 710, 28, error, 'center', P.coral);

  const rx = 973, right = 1696;
  ink(g, 'HBM', rx, 158, 44, mix(.7, 1, traffic));
  anchor(g, '显存搬运直砍 4 倍 · 2.0 B → 0.5 B (4× Less)', right, 115, 29, quarter, 'right');
  const ports = [229, 261, 293, 325];
  glass(g, [rx, 198, 120, 158], P.cyan);
  const active = [1, 1 - quarter, 1 - half, 1 - half];
  ports.forEach((y, i) => {
    tile(g, [rx + 15, y - 6, 89, 12], P.cyan);
    const route: Point[] = [[rx + 121, y], [right - 9, y]];
    wire(g, route, P.blue, .32, 1.6);
    wire(g, route, P.lightCyan, .85 * active[i], 2.4, true);
    const clock = (b.frame / 124 + i / 4) % 1;
    signal(g, route, clock, P.cyan, active[i] * mix(.45, 1, traffic), 6.5);
  });
  const bytes = 2 - half - .5 * quarter, w = right - rx;
  g.rect([rx, 412, w, 48], P.lightCyan, 1.5, .75, true);
  tile(g, [rx, 412, w * bytes / 2, 48], P.blue);
  for (let i = 0; i <= 4; i++) {
    const x = rx + i * w / 4;
    g.line([x, 461, x, 474], P.white, 1.5);
    ink(g, (i / 2).toFixed(1) + ' B', x, 505, 23);
  }
  for (const [i, name] of ['Latency', 'Throughput'].entries()) {
    const x = rx + i * 361, move = i ? rate : latency;
    const y0 = i ? 710 : 597, y1 = i ? 597 : 710;
    ink(g, name, x + 45, 550, 32, on(b, 'bound'));
    g.line([x + 15, 594, x + 15, 723], P.axis, 1.7, .85, false, true);
    for (let k = 0; k < 5; k++) g.line([x + 8, 601 + k * 28, x + 21, 601 + k * 28], P.axis, 1.5);
    const end = mix(y0, y1, move);
    g.line([x + 62, y0, x + 62, end], P.green, 4, move, true, true);
    pin(g, x + 62, end, P.green, move, 6);
  }
  anchor(g, '延迟吞吐同步受益 · Faster Latency & Throughput', right, 787, 29, rate, 'right');
}

function weights(g: Stage, x: number, y: number, color: Color, a: number) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++)
    tile(g, [x + 31 * c, y + 24 * r, 25, 18], color, a);
}

export function trainingRoutes(g: Stage, b: Clock) {
  const qat = on(b, 'qat'), quant = on(b, 'quantize'), dequant = on(b, 'dequantize');
  const grad = on(b, 'gradient'), ptq = on(b, 'ptq'), cal = on(b, 'calibrate');
  anchor(g, '量化感知训练昂贵 · QAT: Simulate in Training', 216, 119, 33, qat * before(b, 'scale'));
  ink(g, 'W', 240, 208, 40);
  weights(g, 223, 260, P.cyan, 1);
  const forward: Point[] = [[428, 296], [509, 296]];
  wire(g, forward, P.cyan, .8, 2.4, true);
  signal(g, forward, between(b, 'forward', 'quantize'), P.cyan);

  const x = 535, w = 245;
  glass(g, [x, 192, w, 176], P.coral, mix(.52, 1, qat));
  ink(g, 'Quantize', x + w / 2, 232, 30, qat, 'center');
  g.line([x + 29, 335, x + 208, 269], P.white, 1.6, .48, false, false, true);
  const steps: Point[] = [];
  for (let i = 0; i < 5; i++) {
    const left = x + 30 + i * 35, y = 335 - i * 15;
    steps.push([left, y], [left + 35, y]);
  }
  wire(g, steps, P.coral, mix(.45, 1, quant), 3.5);
  // A forward pass snaps to its discrete value. Subsequent gradient updates
  // bring the floating weight toward the representable level.
  const adapt = on(b, 'adapt', 55), rawX = x + 30 + 2 * 35 + 16 * (1 - adapt);
  const rawY = 305 - 15 * (rawX - x - 100) / 35;
  g.line([rawX, rawY, rawX, 305], P.gold, 2.1, quant, false, true);
  pin(g, rawX, mix(rawY, 305, quant), P.gold, on(b, 'rounding'), 5.5);
  wire(g, [[794, 290], [853, 290]], P.coral, quant, 2.5, true);
  glass(g, [875, 192, 240, 176], P.cyan, mix(.5, 1, qat));
  ink(g, 'Dequantize', 995, 233, 30, dequant, 'center');
  ink(g, 's (k − z)', 995, 308, 36, dequant, 'center');
  const feedback: Point[] = [[994, 372], [994, 436], [313, 436], [313, 350]];
  wire(g, feedback, P.coral, grad, 2.3, true);
  signal(g, feedback, (b.frame - b.row.cues.gradient) % 170 / 170, P.coral, grad, 7);
  ink(g, 'Gradient update', 632, 399, 23, grad, 'center');
  ink(g, 'Large-scale training', 225, 480, 26, on(b, 'cost'), 'left', P.coral);

  anchor(g, '训练后量化低成本 · PTQ: Cheap Calibration', 216, 539, 32, ptq);
  weights(g, 223, 613, P.green, mix(.25, 1, on(b, 'checkpoint')));
  ink(g, 'Frozen W', 313, 730, 28, on(b, 'checkpoint'), 'center');
  for (let i = 0; i < 4; i++) {
    const left = 521 + i * 39, h = [28, 49, 34, 41][i];
    tile(g, [left, 679 - h, 27, h], P.green, cal);
  }
  ink(g, 'Calibration set', 591, 730, 28, cal, 'center');
  wire(g, [[714, 647], [834, 647]], P.green, cal, 2.3, true);
  const s = on(b, 'scale'), z = on(b, 'zero');
  glass(g, [856, 594, 258, 100], P.green, mix(.32, 1, s));
  ink(g, 's', 927, 644, 43, s, 'center');
  ink(g, 'z', 1043, 644, 43, z, 'center');
  g.line([985, 615, 985, 673], P.green, 1.6, .7);
  ink(g, 'Cheap & widely adopted', 216, 809, 26, on(b, 'cheap'), 'left', P.green);

  const gx = 1285, gy = 662, dx = mix(57, 74, s), dy = 65;
  ink(g, 'k = round(w / s) + z', 1702, 114, 31, s, 'right');
  g.line([gx - 52, gy, 1702, gy], P.axis, 2, 1, true, true);
  g.line([gx, gy + 28, gx, 172], P.axis, 2, 1, true, true);
  ink(g, 'Integer code k', 1312, 174, 27);
  ink(g, 'w', 1697, 708, 29, 1, 'center');
  const k0 = gy - dy * (1 + z);
  for (let i = 0; i < 5; i++) {
    const xx = gx + i * dx, yy = k0 - dy * i;
    const threshold = xx + dx / 2;
    g.line([xx, gy, xx, gy + 10], P.white, 1.5);
    g.line([gx - 10, yy, gx, yy], P.white, 1.5);
    g.line([xx - dx / 2, yy, threshold, yy], P.gold, 3.5, mix(.38, 1, quant), false, true);
    if (i < 4) g.line([threshold, yy, threshold, yy - dy], P.gold, 2.4, mix(.38, 1, quant));
  }
  // The dequantized levels are s(k-z); the highlighted zero input maps to z.
  pin(g, gx, k0, P.green, z, 8);
  ink(g, 'z', gx - 62, k0, 31, z, 'right', P.green);
  wire(g, [[gx + dx, 695], [gx + dx, 707], [gx + 2 * dx, 707], [gx + 2 * dx, 695]], P.green, s);
  ink(g, 's', gx + 1.5 * dx, 742, 29, s, 'center', P.green);
  anchor(g, '尺度与零点映射网格 · Scale & Zero-Point Grid', 1702, 806, 27, s, 'right');
}

// Four correlated input channels, shown in units of one quantization step.
// For equicorrelation rho, solving H_free,free * d = H_free,j * e gives
// the same d = rho*e/(1+(m-1)*rho) on each of the m remaining columns.
const weightsIn = [[1.22, 2.31, 1.24, 2.28], [2.26, 1.27, 2.24, 1.29],
  [1.31, 2.25, 2.22, 1.29], [2.23, 1.28, 1.31, 2.23]];
const rho = .86;
const quantizedRows = weightsIn.map(row => {
  const pending = [...row], roundoff: number[] = [], correction: number[] = [];
  for (let j = 0; j < row.length; j++) {
    const error = pending[j] - Math.round(pending[j]), free = row.length - j - 1;
    const shift = free ? rho * error / (1 + (free - 1) * rho) : 0;
    roundoff.push(error);
    correction.push(shift);
    for (let k = j + 1; k < row.length; k++) pending[k] += shift;
  }
  return {row, nearest: row.map(v => Math.round(v)), roundoff, correction};
});

export function errorPush(g: Stage, b: Clock) {
  const naive = on(b, 'round', 50), gptq = on(b, 'gptq'), curvature = on(b, 'hessian');
  const locks = [on(b, 'column', 40), on(b, 'remaining', 34), on(b, 'next', 30), on(b, 'cancel', 28)];
  const pushes = [on(b, 'push', 62), on(b, 'remaining', 48), on(b, 'next', 45), 0];
  const left = 225, right = 994, top = 248, dx = 157, dy = 52;
  anchor(g, '朴素逐张量误差累积 · Naive Rounding Drifts', left, 117, 32, on(b, 'naive') * before(b, 'push'));
  anchor(g, 'GPTQ 二阶海森补偿 · GPTQ Hessian Error Push', 1702, 117, 31, gptq, 'right');
  ink(g, 'One scale per tensor', left, 182, 30, on(b, 'scale'));
  ink(g, 'Hessian', right, 171, 30, curvature, 'left', P.gold);
  for (let c = 0; c < 3; c++) {
    const xx = right + c * dx + 59;
    const route: Point[] = [[xx, 235], [xx, 209], [xx + dx, 209], [xx + dx, 230]];
    wire(g, route, P.gold, curvature * (c ? locks[c] : 1), 2, true);
    signal(g, route, pushes[c], P.gold);
  }

  const leftErrors: number[] = [], rightErrors: number[] = [];
  quantizedRows.forEach(({row, nearest, roundoff, correction}, r) => {
    const naiveRow = row.map((v, c) => mix(v, nearest[c], naive));
    let compensated = 0;
    const actual = row.map((v, c) => {
      const weight = v + compensated - locks[c] * roundoff[c];
      compensated += pushes[c] * correction[c];
      return weight;
    });
    leftErrors.push(naiveRow.reduce((e, v, c) => e + v - row[c], 0));
    rightErrors.push(actual.reduce((e, v, c) => e + v - row[c], 0));
    for (let c = 0; c < 4; c++) {
      const y = top + r * dy;
      for (const [k, x0] of [left, right].entries()) {
        const x = x0 + c * dx, locked = k ? locks[c] : naive;
        const value = k ? actual[c] : naiveRow[c];
        g.rect([x, y, 137, 41], k ? P.green : P.cyan, 1.35, .75, true);
        for (let tick = 1; tick <= 3; tick++) g.line([x + 8 + 34 * tick, y + 7, x + 8 + 34 * tick, y + 34], P.axis, 1.1);
        tile(g, [x + 8, y + 12, value * 34, 17], k ? P.green : P.cyan);
        g.line([x + 8 + 34 * row[c], y + 5, x + 8 + 34 * row[c], y + 35], P.white, 1.6, .8);
        if (k) g.rect([x - 2, y - 2, 141, 45], P.gold, 2.3, locked, true);
      }
    }
  });
  ink(g, 'Independent rounding', left, 495, 28, naive);
  ink(g, '≤ 4 bits', left + 603, 495, 25, on(b, 'bits'), 'right', P.coral);
  ink(g, 'Quantize column j', right, 495, 28, on(b, 'layer'));
  ink(g, 'Output deviation   Δ(Wx)', left, 563, 30, on(b, 'drift'));
  ink(g, 'Residual   Δ(Wx)', right, 563, 30, on(b, 'error'));
  for (const [k, errors] of [leftErrors, rightErrors].entries()) {
    const x0 = k ? right : left, zero = x0 + 392;
    for (const [r, err] of errors.entries()) {
      const y = 622 + r * 35, end = zero + err * 186;
      g.line([x0, y, x0 + 603, y], P.axis, 1.35, .84, false, true);
      g.line([zero, y - 11, zero, y + 11], P.white, 1.6);
      const color = k ? P.green : P.coral;
      tile(g, [Math.min(end, zero), y - 6, Math.abs(end - zero), 12], color);
      pin(g, end, y, color);
    }
  }
  anchor(g, '误差转移未量化列 · Compensate Remaining Weights', right, 793, 27, on(b, 'push'));
  ink(g, 'Frantar et al., 2022 · GPTQ', 1703, 854, 18, on(b, 'author'), 'right', P.white, 'source');
}
