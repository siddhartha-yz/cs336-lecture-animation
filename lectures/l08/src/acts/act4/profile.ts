import {P, at, between, clamp, mix, term, text, type Scene} from './ink';

// One steady-state step from Hashimoto's actual PyTorch profiler image:
// https://github.com/stanford-cs336/lectures/blob/main/lecture_08.pdf (p. 44).
// Equal horizontal samples. Heights from the optimizer floor to the activation
// edge, the gradient edge and the outer allocation envelope, in source pixels.
const trace = [
  [12, 0, 171], [29, 0, 187], [48, 0, 210], [59, 0, 219], [67, 0, 225], [77, 0, 234],
  [82, 0, 241], [85, 0, 244], [90, 0, 250], [94, 0, 253], [98, 0, 257], [100, 0, 260],
  [102, 0, 259], [102, 113, 271], [100, 143, 289], [98, 175, 320], [95, 180, 343],
  [90, 183, 346], [86, 187, 350], [82, 191, 355], [76, 192, 356], [67, 186, 347],
  [58, 180, 342], [41, 170, 338], [28, 153, 318], [11, 137, 294], [0, 121, 121], [0, 121, 121],
];

export const profile: Scene = (g, b) => {
  const left = 316, width = 984, bottom = 729, scale = .79;
  const paramH = 121 * scale, optH = 124 * scale, floor = bottom - paramH - optH;
  const stage = at(b, 'profiler'), floorOn = at(b, 'focus');
  const progress = 13 / 28 * between(b, 'forward', 'peak')
    + 8 / 28 * between(b, 'peak', 'back') + 7 / 28 * between(b, 'back', 'release');
  const peak = at(b, 'back'), large = at(b, 'dwarf', 63);
  term(g, '显存剖面', 'PyTorch memory profiler', 222, 112, 41);
  text(g, 'HBM', left - 32, 194, 30, P.white, 1, 'right');
  g.line([left - 18, bottom, left - 18, 227], P.axis, 2, 1, true, true);
  g.line([left, bottom + 17, left + width + 31, bottom + 17], P.axis, 2, 1, true, true);
  const staticBands = [[bottom - paramH, paramH, P.green, at(b, 'params')],
    [floor, optH, P.gold, at(b, 'optimizer')]] as const;
  for (const [y, h, color, lit] of staticBands) {
    g.data([left, y, width, h], color, mix(.22, 1, lit));
  }
  const bin = width / trace.length;
  const silhouette = at(b, 'dynamic', 72);
  g.path(trace.map(([red], i) => [left + (i + .5) * bin, floor - red * scale]),
    P.coral, 2, silhouette * mix(.48, .20, at(b, 'climb')), true);
  for (const [i, [red, blueEdge, envelope]] of trace.entries()) {
    const part = clamp(progress * trace.length - i);
    if (part <= 0) continue;
    const x = left + i * bin, painted = part * bin;
    const top = Math.max(red, blueEdge);
    // Adjacent pieces form one area. Only the exposed upper contour gets a stroke.
    const band = (low: number, high: number, color: string) => {
      if (high <= low) return;
      g.items.push({kind: 'rect', box: [x, floor - high * scale, painted, (high - low) * scale],
        fill: color, st: 0, a: stage, main: true, material: 'data'});
    };
    band(0, red, P.coral);
    band(red, top, P.purple);
    g.line([x, floor - top * scale, x + painted, floor - top * scale], P.white, 1.25, stage);
    if (envelope > top) {
      // The thin, short-lived allocations above the filled bands are visible in the original trace.
      for (let j = 0; j < 3; j++) {
        const dx = (j + .5) * bin / 3;
        const on = clamp((painted - dx) / 4);
        g.line([x + dx, floor - top * scale - 2, x + dx, floor - envelope * scale],
          P.lightCyan, 1.6, .68 * on);
      }
    }
  }
  const turn = left + 13 * bin, peakX = left + 20.5 * bin, peakY = floor - 356 * scale;
  g.line([turn, bottom + 12, turn, bottom + 26], P.axis, 2, floorOn);
  text(g, 'Forward', (left + turn) / 2, 787, 31, P.green, floorOn);
  text(g, 'Backward', (turn + left + width) / 2, 787, 31, P.orange, floorOn);
  text(g, 'Time', left + width + 30, 786, 25, P.white, stage, 'right');
  g.dot(peakX, peakY, 7, P.gold, peak);
  g.line([peakX, peakY - 17, peakX, peakY - 42], P.gold, 2, peak);
  text(g, 'Peak HBM', peakX, peakY - 82, 36, P.gold, peak);

  const legend: [string, string, number][] = [['Params', P.green, at(b, 'params')],
    ['Optimizer', P.gold, at(b, 'optimizer')], ['Activations', P.coral, at(b, 'activation')],
    ['Gradients', P.purple, peak], ['Other allocations', P.lightCyan, peak]];
  legend.forEach(([name, color, on], i) => {
    const y = 270 + 59 * i;
    g.data([1391, y - 7, 35, 14], color, mix(.28, 1, on));
    text(g, name, 1452, y, 29, P.white, mix(.40, 1, on), 'left');
  });
  // Next figure in the same source (p. 45), 1T baseline. Relative heights of
  // model state and saved activations are 34:130 in the digitized stacked column.
  text(g, '1T  /  baseline', 1391, 587, 29, P.white, large, 'left');
  g.data([1391, 636, 68, 31], P.green, large);
  g.data([1459, 636, 260, 31], P.coral, large);
  text(g, 'Model state', 1391, 709, 23, P.green, large, 'left');
  text(g, 'Activations', 1719, 709, 23, P.coral, large, 'right');
  text(g, 'CS336 · Hashimoto', 1690, 824, 20, P.white, stage, 'right', 'source');
};
