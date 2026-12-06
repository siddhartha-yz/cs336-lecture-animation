import {Clock, Stage, P, ink, on, through, until, mix, point, stroke, axes, tickX, tickY,
  inscriptions, swatch, arrow, type Point} from './ink';
import {arcPlate, mountArcPlate} from './document';

// Pixel centers from Dubey et al., as printed in Lecture 11 p.28. Use the same
// coordinates for the facsimile, the magnified observations and their residuals.
const scaling = [[615, 356], [638, 350], [660, 350], [677, 347], [693, 344], [730, 335], [749, 324]];
const previous = [[812, 211], [838, 154], [880, 113], [912, 81]];
const lossAt = (px: number) => 1.4 - (px - 602) * .05 / 89.2;
const accuracyAt = (py: number) => 1 - (py - 19) / 462;
const sigmoid = (px: number) => accuracyAt(365.566 - 346.991 / (1 + Math.exp((827.321 - px) / 46.668)));

export function answerLoss(g: Stage, b: Clock) {
  const a = on(b, 'opening'), measure = on(b, 'measure');
  // ARC-Challenge train case Mercury_SC_415702, condensed stem and choices.
  g.glass([190, 143, 967, 226], P.cyan, a);
  ink(g, 'ARC-Challenge', 226, 184, 35, a, 'left');
  ink(g, 'Which palms produce the most heat when rubbed?', 225, 246, 31, a, 'left');
  const options = [['A   Dry', 305], ['B   Wet', 516], ['C   Oiled', 746], ['D   Lotion', 984]] as const;
  g.glass([223, 283, 164, 66], P.green, measure);
  for (const [option, x] of options) ink(g, option, x, 316, 26, a);
  arrow(g, [1165, 248], [1210, 248], P.cyan, measure, on(b, 'character'));
  ink(g, 'Correct-answer score', 1450, 165, 32, a);
  ink(g, '−log p(answer)', 1450, 232, 43, measure, 'center', P.cyan, 'formula');
  g.line([1231, 275, 1670, 275], P.cyan, 2.5, on(b, 'character'), false, true);
  ink(g, 'characters in answer', 1450, 319, 30, on(b, 'character'));
  const l = 297, r = 1708, top = 456, base = 685;
  const chart = on(b, 'nll'), card = a * until(b, 'nll');
  axes(g, l, top, r, base, chart);
  ink(g, 'Correct-answer NLL / char', l, 411, 31, chart, 'left');
  ink(g, 'Compute · FLOPs', r, 753, 30, chart, 'right');
  // Inspect what the discrete score actually retains. B, C and D send
  // the same zero to the grader even though their probabilities can differ.
  ink(g, 'Selected option', 275, 425, 31, card, 'left');
  ink(g, 'Item score', 1643, 425, 31, card, 'right');
  for (const [j, letter] of ['A', 'B', 'C', 'D'].entries()) {
    const yy = 506 + 79 * j, yScore = j === 0 ? 527 : 669;
    const color = j === 0 ? P.green : P.purple;
    g.glass([278, yy - 30, 118, 60], color, card);
    ink(g, letter, 337, yy, 28, card);
    const path = (u: number): Point => [mix(420, 1450, u), mix(yy, yScore, u*u*(3-2*u))];
    stroke(g, path, color, 2.6, card, through(b, 'left', 'forecast'));
  }
  ink(g, '1', 1552, 527, 45, card * on(b, 'binary'), 'center', P.green, 'number');
  ink(g, '0', 1552, 669, 45, card * on(b, 'binary'), 'center', P.purple, 'number');
  const x = (px: number) => mix(l + 11, r - 49, (px - 137) / 365);
  const y = (py: number) => mix(top + 1, base - 14, (py - 19) / 349);
  [[153, '10²⁰'], [277, '10²²'], [402, '10²⁴']].forEach(([px, s]) =>
    tickX(g, x(Number(px)), base, String(s), chart));
  tickY(g, l, y(20), '1.40', chart);
  tickY(g, l, y(183), '1.30', chart);
  tickY(g, l, y(346), '1.20', chart);
  const training = [[139, 33], [153, 53], [183, 73], [202, 89], [215, 104], [245, 137], [277, 154]];
  const obs = through(b, 'against', 'continuous');
  training.forEach(([px, py], j) => point(g, x(px), y(py), P.purple,
    on(b, 'against') * Math.min(1, Math.max(0, obs * 8 - j)), 6.5));
  const pred = through(b, 'power', 'score');
  const line = (u: number): Point => [x(mix(139, 500, u)), y(mix(32, 345, u))];
  const fittedEnd = (277 - 139) / 361;
  stroke(g, line, P.cyan, 4.4, on(b, 'smooth'), fittedEnd * through(b, 'smooth', 'power'));
  stroke(g, line, P.gold, 3.5, on(b, 'power'), mix(fittedEnd, 1, pred), fittedEnd, true);
  point(g, ...line(mix(fittedEnd, 1, pred)), P.gold, on(b, 'power') * until(b, 'score'), 6);
  point(g, x(500), y(362), P.cyan, on(b, 'score'), 7);
  ink(g, '405B', 1665, 598, 29, on(b, 'score'), 'right');
  swatch(g, 1113, 416, 'Forecast', P.gold, on(b, 'power'));
  inscriptions(g, b, [
    ['measure', '正确答案负对数似然 · Correct-Answer NLL', 'right'],
    ['continuous', '离散选择转连续分数 · Discrete → Continuous'],
    ['power', '跨量级平滑幂律下降 · Clean Power-Law Decay'],
  ]);
}

export function arcAccuracy(g: Stage, b: Clock) {
  // First show the intact primary-source spread without its caption or figure number.
  const leavePaper = on(b, 'caveat', 38);
  const paper = 1 - leavePaper;
  if (paper > 0) {
    mountArcPlate();
    g.paper([182, 141, 1556, 621], paper);
    g.plate(arcPlate, [342, 166, 1236, 538.24], 'source', paper);
    // Follow the printed fit itself, from its NLL abscissa to its accuracy.
    // Leave the centre of the reticle open so the original ink stays visible.
    const u = through(b, 'maps', 'accuracy'), px = mix(749, 957, u);
    const x = 342 + px * 1236 / 1015, y = 166 + (19 + (1 - sigmoid(px)) * 462) * 538.24 / 442;
    const guide = on(b, 'panel') * paper;
    const inset = mix(21, 15, on(b, 'sigmoid'));
    for (const side of [-1, 1]) {
      const xx = x + side * inset;
      g.path([[xx - side * 7, y - 13], [xx, y - 13], [xx, y + 13], [xx - side * 7, y + 13]],
        P.bg, 2, guide, true);
    }
    ink(g, 'Dubey et al., 2024 · Llama 3', 1699, 733, 19, paper, 'right', P.bg, 'source');
  }
  // Let the paper type lift away before the new axes are lettered.
  const dark = on(b, 'honest', 30), purple = on(b, 'purple');
  const l = 277, r = 1050, base = 683, top = 211;
  const xx = (px: number) => mix(l + 9, r - 4, (px - 600) / 391);
  const yy = (acc: number) => mix(base - 13, top + 14, (acc - .23) / .77);
  ink(g, 'ARC-Challenge Accuracy', l, 148, 37, dark, 'left');
  axes(g, l, top, r, base, dark);
  for (const v of [.3, .5, .7, .9]) tickY(g, l, yy(v), v.toFixed(1), dark);
  for (const v of [1.4, 1.3, 1.2]) tickX(g, xx(602 + (1.4 - v) * 89.2 / .05), base, v.toFixed(2), dark);
  ink(g, 'Answer NLL / char', r, 760, 28, dark, 'right');
  const curve = (u: number): Point => {
    const px = mix(615, 978, u);
    return [xx(px), yy(sigmoid(px))];
  };
  stroke(g, curve, P.gold, 4.1, dark);
  for (const [px, py] of previous) point(g, xx(px), yy(accuracyAt(py)), P.orange, dark, 6.8);
  for (const [px, py] of scaling) point(g, xx(px), yy(accuracyAt(py)), P.purple, dark, 7.1);
  const [lastPx, lastPy] = scaling[scaling.length - 1];
  const obsX = xx(lastPx), obsY = yy(accuracyAt(lastPy));
  arrow(g, [obsX + 60, obsY + 37], [obsX + 12, obsY + 8], P.white, on(b, 'deviations'));
  const actualX = xx(976), actualY = yy(accuracyAt(38));
  g.data([actualX - 7, actualY - 7, 14, 14], P.cyan, .91 * dark);
  const sweep = through(b, 'forecasts', 'coupled');
  const read = on(b, 'forecasts') * until(b, 'coupled');
  const [probeX, probeY] = curve(mix(.04, .95, sweep));
  g.path([[probeX, base - 3], [probeX, probeY], [l + 3, probeY]], P.white, 1.7, read, true, true);
  point(g, probeX, probeY, P.gold, read, 6);

  // Subtract the very same printed curve at each observed abscissa. The
  // scale changes, but neither the sign nor the magnitude of a residual does.
  const xl = 1210, xr = 1699, zero = 473;
  const rx = (px: number) => mix(xl + 20, xr - 19, (px - 610) / 145);
  const residualScale = 4980;
  const dy = (px: number, py: number) => (accuracyAt(py) - sigmoid(px)) * residualScale;
  ink(g, 'Accuracy − fit', 1463, 149, 36, dark);
  axes(g, xl, 260, xr, 663, dark);
  g.line([xl, zero, xr, zero], P.gold, 2.6, dark, false, true);
  tickY(g, xl, zero, '0', dark);
  tickY(g, xl, zero - .02 * residualScale, '+.02', dark);
  tickY(g, xl, zero + .02 * residualScale, '−.02', dark);
  ink(g, 'Answer NLL / char', xr, 751, 28, dark, 'right');
  for (const [px, py] of scaling) {
    const x = rx(px), y = zero - dy(px, py), p = on(b, 'deviations', 36);
    g.line([x, zero, x, mix(zero, y, p)], P.white, 1.8, p * dark, false, true);
    point(g, x, y, P.purple, purple, 7.3);
  }
  tickX(g, rx(scaling[0][0]), 663, lossAt(scaling[0][0]).toFixed(2), dark);
  tickX(g, rx(scaling[6][0]), 663, lossAt(scaling[6][0]).toFixed(2), dark);
  // Short white pointers go into the spaces beside the residuals, never through a label.
  for (const i of [1, 6]) {
    const [px, py] = scaling[i], x = rx(px), y = zero - dy(px, py);
    const dir = i === 1 ? -1 : 1;
    arrow(g, [x + 37, y + dir * 42], [x + 7, y + dir * 11], P.white, on(b, 'fit'));
  }
  inscriptions(g, b, [
    ['maps', '损失映准确率 S 曲线 · NLL → Accuracy Sigmoid'],
    ['purple', '紫点存在系统性偏离 · Systematic Deviations', 'right'],
    ['even', '紧耦合而非唯一真理 · Tight Link, Not Gospel'],
  ]);
}
