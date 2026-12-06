import {type Bounds, Clock, Stage, P, type XY, anchor, before, bracket, ease, glass, ink,
  matrix, mix, on, point, travel} from './geometry';
import {operands} from './matrices';

export function threeRectangles(g: Stage, b: Clock) {
  const move = travel(b, 'divide', 'intensity');
  const docked = ease((move-.80)/.20);
  const numerator = on(b, 'numerator'), denominator = on(b, 'denominator');
  const cancel = on(b, 'cancel', 17), eliminate = on(b, 'reduced', 29);
  const tighten = ease((b.frame-b.row.cues.reduced-29)/32);
  const square = on(b, 'square', 48), third = on(b, 'third'), thin = on(b, 'size', 41);
  const targets: Bounds[] = [[302, 551, 154, 88], [561, 518, 176, 154], [834, 551, 176, 88]];
  for (const [i, m] of operands.entries()) {
    const [x, y, w, h] = targets[i];
    const height = i === 0 ? mix(h, .38 * h, thin) : h;
    const box: Bounds = [mix(m.box[0], x, move), mix(m.box[1], y + (h-height)/2, move),
      mix(m.box[2], w, move), mix(m.box[3], height, move)];
    matrix(g, box, m.cols, m.rows, m.color);
    ink(g, ['BD', 'DF', 'BF'][i], x + w / 2, 724, 34, move, m.color);
  }
  for (const x of [506, 788]) ink(g, '+', x, 594, 39, on(b, 'intensity'));
  bracket(g, 280, 1033, 767, -11, P.lightCyan, move);

  anchor(g, '每字节榨出浮点算力 · FLOPs per HBM Byte', 254, 135, 33,
    on(b, 'intensity') * before(b, 'reduced'));
  anchor(g, '算术强度精确比值 · I = BDF / (BD+DF+BF)', 254, 135, 33, eliminate);
  const bar = on(b, 'divide', 42);
  ink(g, 'I =', 298, 346, 65, docked);
  g.line([395, 345, mix(395, 1037, bar), 345], P.white, 2.6, bar, false, true);
  const words = docked * before(b, 'symbols');
  ink(g, 'FLOPs', 713, 266, 51, words, P.gold);
  ink(g, 'HBM bytes', 713, 414, 46, words, P.lightCyan);
  // The two factors have dedicated ink. The oblique strokes cancel only the
  // 2s; the operand strings translate into the freed space after they clear.
  const factorInk = 1 - eliminate;
  ink(g, '2', 625, 260, 66, numerator * factorInk, P.gold);
  ink(g, 'BDF', mix(765, 716, tighten), 260, 66, numerator, P.gold);
  ink(g, '2', 498, 422, 51, denominator * factorInk, P.lightCyan);
  ink(g, '(BD + DF + BF)', mix(760, 716, tighten), 422, 47, denominator, P.lightCyan);
  g.line([599, 292, 649, 230], P.coral, 3.5, cancel * factorInk);
  g.line([477, 449, 520, 397], P.coral, 3.5, cancel * factorInk);

  // The unit specimen occupies the future square proof. Clear its text before
  // changing the specimen, so that neither proof overwrites the other.
  const units = before(b, 'square');
  g.line([1136, 199, 1136, 766], P.axis, 1.5, 1, false, true);
  glass(g, [1232, 272, 452, 290], P.blue, units);
  ink(g, 'FLOPs', 1458, 349, 51, units, P.gold);
  g.line([1300, 408, 1616, 408], P.white, 2, units);
  ink(g, 'byte', 1458, 480, 48, units, P.lightCyan);
  ink(g, '[I] = FLOP/byte', 1458, 653, 38, on(b, 'unit') * units);
  g.tex('B = D = F = n', 1454, 263, 38, 'formula', {a: square, color: P.white});
  for (const [i, color] of [P.cyan, P.green, P.gold].entries()) {
    const side = mix(94, 110, thin), x = 1290 + i * 152;
    matrix(g, [x-side/2, 412-side/2, side, side], 4, 4, color, 1, square);
    g.tex('n^2', x, 513, 30, 'formula', {a: on(b, 'side'), color});
  }
  g.tex('\\frac{n^3}{3n^2}', 1454, 590, 32, 'formula', {a: square, color: P.white});
  g.tex('I = \\frac{n}{3}', 1454, 682, 42, 'formula', {a: third, color: P.gold, write: on(b, 'third', 42)});
  anchor(g, '大方阵强度达 n/3 · Square Limit: n / 3', 1690, 766, 29, third, 'right');
}

const curveLeft = 1000, curveRight = 1640, curveTop = 320, curveBase = 635;
const logX = (c: number) => mix(curveLeft, curveRight, Math.log10(c) / 2);
const curveY = (c: number) => mix(curveBase, curveTop, c / (c + 2));

export function thinBatch(g: Stage, b: Clock) {
  // One isotropic scale fits all three real areas in the same height. With
  // D=F=cB the green rectangle is square and the two bands are each B by cB.
  const c = 1 + 4 * travel(b, 'widthD', 'thin') + 15 * travel(b, 'grow', 'dominates')
    + 80 * travel(b, 'dominates', 'divisor');
  const totalH = 354, band = totalH / (c + 2), side = c * band;
  const left = 609 - side / 2, top = 265;
  matrix(g, [left, top, side, band], 6, 1, P.cyan);
  matrix(g, [left, top + band, side, side], 6, 6, P.green);
  matrix(g, [left, top + band + side, side, band], 6, 1, P.gold);
  const shape = on(b, 'shape'), dominance = on(b, 'dominates');
  const legend = ['BD', 'DF', 'BF'];
  for (const [i, color] of [P.cyan, P.green, P.gold].entries()) {
    const yy = 332 + 85 * i;
    g.data([237, yy-9, 32, 18], color, .86);
    ink(g, legend[i], 294, yy, 31, 1, color, 'left');
  }
  g.tex('B = D = F', 243, 211, 40, 'formula', {a: on(b, 'square') * before(b, 'widthD'), color: P.white, align: 'left'});
  g.tex('D = F = cB', 243, 203, 40, 'formula', {a: shape, color: P.white, align: 'left'});
  bracket(g, left, left+side, top-23, 8, P.green, on(b, 'widthF'));
  anchor(g, '权重面积主导分母 · Weight DF Dominates', 233, 125, 31,
    before(b, 'reuse'));
  g.tex('\\frac{DF}{BD + DF + BF}', 238, 684, 27, 'formula', {a: on(b, 'denominator'), color: P.white, align: 'left'});
  ink(g, (100 * c / (c + 2)).toFixed(2) + '%', 809, 683, 39, dominance, P.green, 'right');

  const handleX = (v: number) => 265 + 532 * Math.log10(v) / 2;
  g.line([265, 747, 797, 747], P.axis, 2, 1, false, true);
  for (const v of [1, 5, 20, 100]) {
    const x = handleX(v);
    g.line([x, 738, x, 757], P.white, 1.4);
    ink(g, String(v), x, 795, 24);
  }
  point(g, handleX(c), 747, 8, P.gold);
  ink(g, 'c', 215, 747, 32);

  g.line([curveLeft, curveBase, 1694, curveBase], P.axis, 2, 1, true, true);
  g.line([curveLeft, curveBase, curveLeft, 255], P.axis, 2, 1, true, true);
  g.tex('I / B', 997, 207, 34, 'formula', {color: P.white});
  ink(g, 'c', 1685, 687, 28);
  for (const v of [1, 5, 20, 100]) {
    const x = logX(v);
    g.line([x, curveBase, x, curveBase+10], P.axis, 1.7);
    ink(g, String(v), x, 681, 22);
  }
  for (const [ratio, label] of [[0, '0'], [.5, '½'], [1, '1']] as const) {
    const y = mix(curveBase, curveTop, ratio);
    g.line([curveLeft-8, y, curveLeft, y], P.axis, 1.5);
    ink(g, label, curveLeft - 34, y, 26, 1, P.white, 'right');
  }
  g.line([curveLeft, curveTop, 1673, curveTop], P.gold, 2, mix(.40, 1, dominance), false, true, true);
  g.tex('I \\to B', 1658, 273, 36, 'formula', {a: on(b, 'limit'), color: P.gold, align: 'right'});
  const trace: XY[] = Array.from({length: 65}, (_, i) => {
    const value = Math.exp(Math.log(c) * i / 64);
    return [logX(value), curveY(value)];
  });
  g.path(trace, P.lightCyan, 4, 1, true);
  point(g, logX(c), curveY(c), 9, P.cyan);
  g.tex('I = \\frac{Bc}{c + 2}', 1400, 524, 38, 'formula', {a: on(b, 'divide'), color: P.white, write: on(b, 'divide', 42)});
  anchor(g, '瘦批次极限收敛至 B · Thin-Batch Limit: I ≈ B', 1688, 134, 30,
    on(b, 'limit'), 'right');
  anchor(g, '每字节权重复用 B 次 · Reuse Scales With B', 1688, 774, 31,
    on(b, 'reuse'), 'right');
}
