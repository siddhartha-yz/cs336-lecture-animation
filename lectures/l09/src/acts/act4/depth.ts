import {
  P, anchor, axes, between, bracket, caliper, credit, ease, label, mix, on, ordinate, ring, series,
  swatch, until, xTick, yTick, type Clock, type Point, type Stage
} from './graphics';
import { depthRuns, headValley, valleys } from './measurements';

const centre: Point = [500, 456], oneWidth = 588, oneHeight = 72, gutter = 7;
const layerCounts = [1, 2, 3, 6, 12];

export function depth(g: Stage, b: Clock) {
  const a = on(b, 'open'), steps = ['jump', 'gaps', 'deeper', 'count'].map(k => on(b, k, 35));
  const box = { left: 1003, top: 207, right: 1709, bottom: 694 };
  const px = (n: number) => mix(1021, 1685, (n - 2.7) / 6.6);
  const py = (l: number) => mix(661, 231, Math.log(l / 2.1) / Math.log(6.8 / 2.1));
  axes(g, box, a);
  label(g, 'Test Loss', box.left, 146, 34, a, 'left');
  label(g, 'Non-Embedding Parameters', box.right, 780, 28, a, 'right');
  for (const [i, n] of [3, 5, 7, 9].entries()) xTick(g, px(n), box.bottom, ['10³', '10⁵', '10⁷', '10⁹'][i], a);
  for (const v of [2.5, 4, 6]) yTick(g, box.left, py(v), String(v), a);
  label(g, 'Fixed parameter area', 206, 145, 37, a, 'left');
  label(g, 'N ≈ 12 L d²', 206, 225, 34, on(b, 'depth'), 'left');
  const weights = layerCounts.map((_, i) => (i === 0 ? 1 : steps[i - 1]) - (i === 4 ? 0 : steps[i]));
  // Partition an area-preserving rectangle into 12 permanent horizontal
  // strips. Re-group only by opening and closing gutters. Even the 2→3
  // rearrangement cannot overlap strips or hide weight area in transit.
  const logScale = weights.reduce((n, v, i) => n + v * Math.log(layerCounts[i]) / 2, 0);
  const width = oneWidth / Math.exp(logScale), h = oneWidth * oneHeight / (12 * width);
  const openGaps = Array.from({ length: 11 }, (_, i) => weights.reduce((sum, v, j) =>
    (i + 1) % (12 / layerCounts[j]) === 0 ? sum + v : sum, 0));
  const gaps = openGaps.map(fraction => gutter * fraction);
  const left = centre[0] - width / 2, right = left + width;
  let y = centre[1] - (12 * h + gaps.reduce((n, v) => n + v, 0)) / 2;
  const cyan = .88 * steps[0], red = (.88 - cyan) / (1 - cyan);
  for (let i = 0; i < 12; i++) {
    for (const [ink, opacity] of [[P.coral, red], [P.cyan, cyan]] as const) {
      if (opacity) g.items.push({ kind: 'rect', box: [left, y, width, h], fill: ink, st: 0, a: a * opacity, main: true, material: 'data' });
    }
    g.line([left, y, left, y + h], P.white, 1.25, a);
    g.line([right, y, right, y + h], P.white, 1.25, a);
    const top = i ? openGaps[i - 1] : 1, bottom = i === 11 ? 1 : openGaps[i];
    g.line([left, y, right, y], P.white, 1.25, a * top);
    g.line([left, y + h, right, y + h], P.white, 1.25, a * bottom);
    for (let j = 1; j < 6; j++) {
      const x = left + width * j / 6;
      g.line([x, y, x, y + h], P.white, 1.15, a * (1 - steps[0]));
    }
    y += h + (gaps[i] ?? 0);
  }
  const scanBrick = between(b, 'bad', 'kaplan'), probe = mix(left + 15, right - 15, scanBrick);
  g.line([probe, centre[1] - 26, probe, centre[1] + 26], P.gold, 3.4,
    on(b, 'bad') * until(b, 'scan'), false, true);
  const names = ['1-Layer Wide', '2-Layer', '3-Layer', '6-Layer', '12-Layer'];
  const switchCues = ['jump', 'gaps', 'deeper', 'count'];
  for (const [i, name] of names.entries()) {
    const show = i ? on(b, switchCues[i - 1], 20) : a;
    label(g, name, 500, 683, 32, show * (i < 4 ? until(b, switchCues[i]) : 1));
  }
  bracket(g, centre[0] - width / 2, centre[0] + width / 2, 642, -12, P.gold, on(b, 'widening'));
  const rulers = on(b, 'grow');
  label(g, 'Width d', 500, 739, 27, rulers);
  const half = (12 * (oneHeight / Math.sqrt(12) + gutter) - gutter) / 2;
  g.path([[777, 456 - half], [794, 456 - half], [794, 456 + half], [777, 456 + half]], P.gold, 2.5, rulers, true);
  label(g, 'Depth L', 820, 456, 25, rulers, 'left');
  const fire = [.4 * between(b, 'depth', 'bad') + .6 * on(b, 'scan', 72), ...steps];
  const fittedY: number[] = [];
  for (const [i, r] of depthRuns.entries()) {
    const points = r.runs.map((m): Point => [px(m.body), py(m.loss)]);
    const intensity = i === 0 ? 1 : mix(.18, 1, weights[i]);
    series(g, points, r.ink, fire[i] * intensity, fire[i], 6.6);
    fittedY.push(ordinate(points, px(7)));
  }
  const jaws = on(b, 'leap'), reading = weights.reduce((y, t, i) => y + t * fittedY[i], 0);
  caliper(g, px(7), fittedY[0], reading, jaws);
  label(g, 'Matched N', 1695, 320, 24, jaws, 'right');
  // The paper pools the deeper runs; the illustrated stack is specifically 12.
  label(g, 'Measured series · L > 6', 1696, 255, 25, on(b, 'count'), 'right');
  anchor(g, b, '单层巨大性能惩罚 · Severe 1-Layer Penalty', 'one', 'widening');
  anchor(g, b, '加宽难替真正深度 · Width ≠ Depth', 'widening', 'count');
  anchor(g, b, '层数须随规模增长 · Depth Must Grow', 'count', undefined);
  credit(g, 'Kaplan et al., 2020', on(b, 'kaplan'));
}

export function aspect(g: Stage, b: Clock) {
  const a = on(b, 'open'), head = on(b, 'head', 42), shape = until(b, 'head', 34);
  const scale = 1 + .24 * between(b, 'grow', 'expand') + .16 * between(b, 'width', 'layers');
  const setup = a * until(b, 'kaplan', 28), plotted = on(b, 'kaplan', 27);
  const box = { left: 876, top: 218, right: 1710, bottom: 696 };
  const px = (d: number) => mix(901, 1683, Math.log(d / 2) / Math.log(1900 / 2));
  const py = (loss: number) => 661 - loss * 51;
  // The two rulers read the same physical drawing on the left. Give the
  // loss graph this space only when the paper's measured sweeps enter.
  bracket(g, box.left, box.right, 183, 15, P.gold, setup);
  label(g, 'Common scale factor', box.left, 129, 34, setup, 'left');
  for (const [i, name] of ['d / d₀', 'L / L₀'].entries()) {
    const start = 919, unit = 461, y = 335 + 193 * i, ink = i ? P.purple : P.cyan;
    label(g, name, start, y - 63, 30, setup, 'left');
    g.data([start, y - 13, unit * scale, 26], ink, .88 * setup);
    g.line([start, y + 43, 1690, y + 43], P.white, 1.6, setup, true, true);
    g.line([start + unit, y + 31, start + unit, y + 55], P.white, 2, setup);
  }
  bracket(g, box.left, box.right, 687, -15, P.gold, setup);
  g.tex('\\frac{d\'}{L\'} = \\frac{s\\,d}{s\\,L}', box.right, 750, 24, 'formula', {color: P.white, a: setup, align: 'right'});
  axes(g, box, plotted);
  g.tex('\\Delta\\,\\text{Loss}', box.left, 149, 34, 'formula', {color: P.white, a: plotted, align: 'left'});
  g.tex('\\text{Aspect Ratio }\\left(d_{\\text{model}} / n_{\\text{layer}}\\right)', box.right, 781, 26, 'formula', {color: P.white, a: plotted, align: 'right'});
  for (const v of [10, 100, 1000]) xTick(g, px(v), box.bottom, String(v), plotted);
  for (const v of [0, 2, 4, 6, 8]) yTick(g, box.left, py(v), v + '%', plotted);
  label(g, 'Width / depth', 203, 113, 34, a * shape, 'left');
  label(g, 'd / L = const', 199, 221, 25, on(b, 'invariant') * shape, 'left');
  // Carry the last twelve rows in place. Both physical rulers then grow by
  // the same factor. The additional rows enter continuously at the top edge.
  const rowH = oneHeight / Math.sqrt(12), pitch = rowH + gutter, base = centre[1] + (12 * pitch - gutter) / 2;
  const w = oneWidth / Math.sqrt(12) * scale, top = base - (12 * pitch - gutter) * scale;
  for (let i = 0; i < 17; i++) {
    const rowBottom = base - i * pitch, hh = Math.max(0, Math.min(rowH, rowBottom - top));
    if (hh > 0) g.data([centre[0] - w / 2, rowBottom - hh, w, hh], P.cyan, .88 * shape * ease(hh / 4));
  }
  bracket(g, centre[0] - w / 2, centre[0] + w / 2, 650, -12, P.gold, shape);
  label(g, 'Width d', centre[0], 704, 27, shape);
  g.path([[701, top], [718, top], [718, base], [701, base]], P.gold, 2.5, shape, true);
  label(g, 'L', 752, (base + top) / 2, 29, shape);
  const phases = [on(b, 'fifty', 47), between(b, 'fifty', 'billion'), on(b, 'billion', 45)];
  for (const [i, r] of valleys.entries()) {
    const data = r.xy.map(([d, v]): Point => [px(d), py(v)]);
    series(g, data, r.ink, phases[i], phases[i], 6.5, i === 1 ? 3.7 : 3.2);
    swatch(g, 1040 + i * 227, 150, r.name, r.ink, phases[i], 25);
    const floor = data.reduce((p, q) => p[1] > q[1] ? p : q);
    const inspection = between(b, 'shift', 'deep');
    const highlight = Math.max(0, 1 - Math.abs(inspection * 2 - i));
    ring(g, floor, 13, r.ink, highlight * on(b, 'shift') * shape, 2);
  }
  const broad = on(b, 'broad'), zone = between(b, 'broad', 'hundred');
  const z0 = px(50), z1 = px(120), mid = (z0 + z1) / 2;
  bracket(g, mix(mid, z0, zone), mix(mid, z1, zone), 532, 15, P.gold, broad);
  label(g, '~50–120', mid, 589, 26, zone);
  label(g, '~100 or slightly less', mid, 480, 27, on(b, 'hundred'));
  const hbox = { left: 236, top: 328, right: 710, bottom: 627 };
  axes(g, hbox, head);
  label(g, 'Head dimension', 236, 252, 32, head, 'left');
  const hData = headValley.map(([d, v]): Point => [258 + 108 * Math.log2(d / 16), 589 - 133 * v]);
  series(g, hData, P.green, head, between(b, 'head', 'confidence'));
  for (const v of [16, 64, 256]) xTick(g, 258 + 108 * Math.log2(v / 16), 627, String(v), head);
  g.tex('d_{\\text{model}} / n_{\\text{head}}', 710, 733, 26, 'formula', {color: P.white, a: head, align: 'right'});
  anchor(g, b, '尺度不变宽深比 · Aspect Ratio (d / L)', 'invariant', 'fifty');
  anchor(g, b, '三档规模宽谷重合 · Broad Valleys (50M–1.5B)', 'fifty', 'hundred');
  anchor(g, b, '约百单位平缓最优 · ~100 Width/Layer Zone', 'hundred', undefined);
  credit(g, 'Kaplan et al., 2020', on(b, 'kaplan'));
}
