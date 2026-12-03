import {P, Stage, at, brace, ease, glass, heading, math, mix, ribbon, span, type Scene} from './ink';
import {C, D, F, H, K, L, S, V, W, decimal, ms, parameters} from './model';
import {interceptY, memoryAxes, memoryPlot, weightStrip} from './memory';

// Both tracks share a cut-out in the same time ruler, from 0.05 to 1 ms.
// The short arithmetic interval can thus be inspected without inflating its duration.
const timeX = (t: number) => t <= .05 ? 991 + 216 * t / .05 : 1260 + 442 * (t - 1) / 9;
const matmulFlops = 2 * (parameters - V * D) + 4 * S * L * D;
const computeEnd = timeX(1e3 * matmulFlops / 989e12), readEnd = timeX(ms(1));

function timeTrack(g: Stage, y: number, end: number, front: number, color: string, a: number) {
  for (const [x0, x1] of [[991, 1207], [1260, 1702]]) {
    g.line([x0, y, x1, y], P.axis, 1.6, .82, false, true);
    const w = Math.min(front, end, x1) - x0;
    if (w > 0) g.data([x0, y - 11, w, 22], color, .86 * a);
  }
}

export const singleGpu: Scene = (g, b) => {
  heading(g, b, ['单卡', 'Single GPU'], ['历史长度', 'History length'], 'history');
  const device = at(b, 'single'), history = at(b, 'history');
  const w = at(b, 'parameters'), shape = .26 + .74 * device;
  // A planar package, with HBM banks on both sides of the compute die.
  g.rect([226, 201, 591, 329], P.lightCyan, 2, shape, true);
  for (let j = 0; j < 12; j++) {
    const x = 259 + j * 47;
    for (const y of [189, 531]) g.line([x, y, x, y + 11], P.lightCyan, 2, .69 * shape);
  }
  glass(g, [347, 288, 348, 80], 'Llama 2 13B', P.cyan, w, 39);
  math(g, 'H100 SXM', 521, 439, 40, P.white, device);
  for (const x of [252, 724]) for (let j = 0; j < 3; j++) {
    ribbon(g, x, 260 + j * 80, 64, 48, 4, P.cyan, shape);
  }
  ribbon(g, 250, 632, 539, 32, 16, P.lightCyan, .18 + .82 * history);
  brace(g, 250, 789, 701, P.lightCyan, history);
  math(g, 'S = 1024', 520, 753, 42, P.lightCyan, at(b, 'length', 12));
  const fixed = span(b, 'requests', 'fixed');
  g.line([250, 606, 250 + 539 * fixed, 606], P.gold, 2.5, history * (1 - at(b, 'estimate')));
  const play = span(b, 'arithmetic', 'aside'), front = mix(991, readEnd, play);
  timeTrack(g, 328, computeEnd, front, P.gold, at(b, 'arithmetic', 12));
  timeTrack(g, 486, readEnd, front, P.lightCyan, at(b, 'arithmetic', 12));
  math(g, 'Compute', 991, 271, 36, P.gold, 1, 'left');
  math(g, 'HBM read', 991, 428, 36, P.lightCyan, 1, 'left');
  for (const y of [328, 486]) g.line([991, y - 18, 991, y + 18], P.white, 1.6, .75, false, true);
  for (const [l, r] of [[991, 1207], [1260, 1702]]) g.line([l, 590, r, 590], P.axis, 1.5, 1, false, true);
  for (const x of [1227, 1239]) g.line([x - 4, 598, x + 4, 582], P.lightCyan, 2);
  for (const t of [0, .05, 1, 10]) {
    const x = timeX(t);
    g.line([x, 584, x, 598], P.axis, 1.6);
    math(g, String(t), x, 635, 26);
  }
  math(g, 'ms', 1762, 590, 28);
  const finish = at(b, 'aside');
  g.line([readEnd, 286, readEnd, 551], P.gold, 2.3, finish, false, true, true);
  math(g, 't ≥ max(compute, read)', 1349, 747, 42, P.gold, at(b, 'board'));
};

// Each glyph in a layer uses the same linear scale for D, F and V.
const side = 38, vocabSide = side * V / D, ffSide = side * F / D;
const pieces = [V * D, D * V, ...Array<number>(3).fill(D * F * L), ...Array<number>(4).fill(D * D * L)];
const names = ['input', 'output', 'feedforward', 'feedforward', 'feedforward', 'query', 'key', 'value', 'projection'];
const colors = [P.cyan, P.cyan, P.blue, P.blue, P.blue, P.lightCyan, P.lightCyan, P.lightCyan, P.lightCyan];

export const weightIntercept: Scene = (g, b) => {
  heading(g, b, ['固定权重', 'Fixed weights'], ['批大小', 'Batch size'], 'weightSize');
  const transfer = span(b, 'weightSize', 'inference'), areas = 1 - ease(transfer * 2);
  const matrixText = areas * (1 - at(b, 'weights', 58));
  const intensities = names.map(name => at(b, name, 18));
  const opacity = (j: number) => (.18 + .69 * intensities[j]) * areas;
  // Input and output are transposes. Only the seven projection glyphs repeat L times.
  g.data([234, 245, side, vocabSide], P.cyan, opacity(0));
  g.data([334, 343, vocabSide, side], P.cyan, opacity(1));
  math(g, 'V × D', 252, 533, 28, P.lightCyan, matrixText);
  math(g, 'D × V', 453, 424, 28, P.lightCyan, matrixText);
  const ffX = [643, 784, 942];
  for (let i = 0; i < 3; i++) {
    const tall = i === 2;
    g.data([ffX[i], tall ? 242 : 274, tall ? side : ffSide, tall ? ffSide : side], P.blue, opacity(i + 2));
  }
  math(g, '3DF', 827, 389, 33, P.lightCyan, at(b, 'feedforward') * matrixText);
  ['Q', 'K', 'V', 'O'].forEach((name, i) => {
    const x = 665 + 92 * i;
    g.data([x, 462, side, side], P.lightCyan, opacity(5 + i));
    math(g, name, x + side / 2, 540, 27, P.white, matrixText * intensities[5 + i]);
  });
  g.path([[1022, 240], [1040, 240], [1040, 504], [1022, 504]], P.white, 2, areas * .8, true);
  math(g, '× L', 1105, 372, 36, P.white, matrixText);

  let portion = 0;
  for (let j = 0; j < pieces.length; j++) {
    const fraction = pieces[j] / parameters;
    const lift = memoryPlot.base - interceptY;
    const x = mix(215 + portion * 985, memoryPlot.strip, transfer);
    const y = mix(665, memoryPlot.base - (portion + fraction) * lift, transfer);
    g.data([x, y, mix(fraction * 985, memoryPlot.stripWidth, transfer), mix(46, fraction * lift, transfer)],
      colors[j], (.18 + .69 * intensities[j]) * (1 - ease((transfer - .76) / .24)));
    portion += fraction;
  }
  weightStrip(g, ease((transfer - .72) / .28));
  memoryAxes(g, at(b, 'weightSize', 45), 1, 0);
  const sum = at(b, 'parameters', 12), byte = at(b, 'bytes', 12);
  math(g, 'B = 0', 1490, 291, 42, P.lightCyan, 1 - at(b, 'input'));
  const addition = 1 - ease(byte * 2);
  math(g, '2VD', 1555, 222, 41, P.cyan, intensities[1] * addition, 'right');
  math(g, '+ 3DFL', 1555, 306, 41, P.lightCyan, intensities[2] * addition, 'right');
  math(g, '+ 4D²L', 1555, 390, 41, P.lightCyan, intensities[8] * addition, 'right');
  g.line([1323, 452, 1615, 452], P.white, 2, at(b, 'count') * addition, false, true);
  math(g, 'P = ' + decimal(parameters, 0), 1470, 515, 38, P.white, sum * addition);
  math(g, 'D = 5120', 417, 821, 30, P.lightCyan, at(b, 'width'));
  math(g, 'L = 40', 700, 821, 30, P.lightCyan, at(b, 'layers'));
  math(g, 'N = K = 40', 995, 821, 30, P.lightCyan, at(b, 'heads'));
  math(g, 'W = 2P', 1512, 294, 50, P.lightCyan, ease(byte * 2 - 1));
  math(g, decimal(W, 0) + ' B', 1536, 402, 37, P.white, at(b, 'weightSize', 14));
};

export const cachePair: Scene = (g, b) => {
  heading(g, b, ['键和值', 'Key and value'], ['标量宽度', 'Bytes per scalar'], 'bytes');
  weightStrip(g, .65);
  const restore = span(b, 'result', 'sequence'), cacheHeight = C / 1e9 * memoryPlot.scale;
  g.data([memoryPlot.strip, interceptY - cacheHeight * restore, memoryPlot.stripWidth, cacheHeight * restore],
    P.purple, .87 * restore);
  math(g, 'C', 179, interceptY - 39, 34, P.purple, restore, 'right');
  math(g, 'W', 179, interceptY + 44, 34, P.lightCyan, .7, 'right');
  const selected = at(b, 'positions'), heads = at(b, 'heads'), layers = at(b, 'layers');
  ribbon(g, 289, 220, 782, 29, 16, P.cyan, .66 + .34 * selected);
  math(g, 'S = 1024', 1140, 234, 32, P.lightCyan, selected, 'left');
  const gx = 399, gy = 356, side = 286;
  const pick = 10.5 / 40, head = 25.5 / 40;
  const positionX = 289 + 94.5 * 782 / S;
  g.rect([positionX - 2.5, 216, 5, 38], P.gold, 1.7, selected);
  g.path([[positionX, 254], [positionX, 307], [gx, gy - 3]], P.gold, 1.8, selected, true);
  g.data([gx, gy, side, side], P.cyan, .79);
  for (let i = 1; i < K; i++) {
    const offset = side * i / K;
    g.line([gx + offset, gy, gx + offset, gy + side], P.bg, 1.1, .38 + .52 * heads);
    g.line([gx, gy + offset, gx + side, gy + offset], P.bg, 1.1, .38 + .52 * layers);
  }
  math(g, 'K = 40', gx + side / 2, gy - 49, 32, P.lightCyan, heads);
  math(g, 'L = 40', gx - 31, gy + side / 2, 30, P.lightCyan, layers, 'right');
  const cell = side / K, cx = gx + head * side, cy = gy + pick * side;
  const cellOn = at(b, 'width');
  g.rect([cx - cell / 2 - 2, cy - cell / 2 - 2, cell + 4, cell + 4], P.gold, 2.3, cellOn);
  g.path([[cx + 7, cy], [739, cy], [802, 369], [880, 369]], P.gold, 1.8, cellOn * .8, true);
  g.path([[cx + 7, cy], [739, cy], [802, 478], [880, 478]], P.gold, 1.8, cellOn * .8, true);
  const pair = at(b, 'pair', 14), byte = at(b, 'bytes', 14);
  for (const [i, yy] of [349, 458].entries()) {
    const a = .23 + .77 * (i ? at(b, 'value') : cellOn);
    ribbon(g, 906, yy, 546, 40, 16, i ? P.blue : P.lightCyan, a);
    math(g, i ? 'V' : 'K', 1612, yy + 20, 42, P.white, a);
  }
  math(g, 'H = ' + H, 1179, 301, 34, P.lightCyan, cellOn);
  const zoom = at(b, 'scalar');
  const scalarX = 906 + 8.5 * 546 / H;
  g.rect([scalarX - 546 / H / 2, 456, 546 / H, 44], P.gold, 2.2, zoom);
  g.path([[scalarX, 502], [scalarX, 538], [1037, 591]], P.gold, 1.8, zoom);
  g.data([1037, 591, 84, 44], P.gold, .86 * byte);
  g.data([1123, 591, 84, 44], P.gold, .86 * byte);
  brace(g, 1037, 1207, 663, P.gold, zoom);
  math(g, 'BF16 · 2 B', 1122, 707, 31, P.gold, at(b, 'byteWidth'));
  const result = at(b, 'result', 12), factors = 1 - ease(2 * result);
  math(g, 'C = SKHL', 565, 794, 42, P.white, factors);
  math(g, '× 2', 727, 794, 43, P.lightCyan, pair * factors);
  math(g, '× 2', 835, 794, 43, P.gold, byte * factors);
  math(g, 'C = ' + decimal(C, 0) + ' B', 720, 794, 43, P.white, ease(2 * result - 1));
  math(g, '2 vectors', 1505, 655, 32, P.lightCyan, at(b, 'objects'));
  math(g, '2 B / scalar', 1505, 719, 32, P.gold, at(b, 'convert'));
};
