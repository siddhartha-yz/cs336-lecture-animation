import {type Point, Stage, P, clamp, ease, ink, mix, solid} from './ink';

// Marker centres on the 1930 × 1094 source PNG. The raster is the published
// evidence; do not turn pixel precision into extra decimal places on screen.
// https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/images/data-filtering-scale.png
// x=246, 598.5, 951 are 100M, 1B, 10B. y=179 and 969 are losses 5.5 and 3.
const left = 358, right = 1680, top = 203, bottom = 638;
const projectX = (px: number) => mix(left, right, (px - 100) / (1116 - 100));
const tokenX = (tokens: number) => projectX(246 + 352.5 * Math.log10(tokens / 1e8));
const project = ([x, y]: Point): Point => [projectX(x), mix(top, bottom, (y - 179) / (969 - 179))];
const dclmPixels: Point[] = [[117, 457], [301, 643], [469, 705], [654, 614], [822, 356]];
const resiliPixels: Point[] = [
  [117, 243], [301, 521], [469, 641], [654, 721.5], [822, 769], [990, 795], [1096, 803],
];
export const dclm = dclmPixels.map(project);
export const resili = resiliPixels.map(project);
export const minimum = dclm[2];

type Trace = {opacity: number; progress: number; epochs: number; reader?: number};
type Experiment = {model: number; warcs: number; credit?: number; blue: Trace; purple?: Trace};
export const fullTrace: Trace = {opacity: 1, progress: 1, epochs: 1};

function curve(g: Stage, points: Point[], color: string, track: Trace) {
  if (track.opacity <= 0) return;
  const stop = (points.length - 1) * clamp(track.progress);
  const line: Point[] = [points[0]];
  for (let i = 0; i < stop; i++) {
    const t = Math.min(1, stop - i), a = points[i], b = points[i + 1];
    line.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
  }
  const tip = line[line.length - 1];
  g.path(line, color, 4, track.opacity, true);
  for (const [index, [x, y]] of points.entries()) {
    const reached = index === 0 ? 1 : ease((stop - index + .06) / .06);
    g.dot(x, y, 7.8, color, track.opacity * reached, true);
  }
  // A moving nib traces the connector. Only the circles represent runs.
  const read = track.opacity * (track.reader ?? 0);
  solid(g, tip[0] - 3, tip[1] - 30, 6, 15, color, read);
}

function passes(g: Stage, name: string, label: string, size: number, end: number,
  y: number, color: string, track: Trace) {
  const a = track.opacity, marked = track.epochs;
  ink(g, name, left - 40, y - 22, 29, a, color, 'right');
  ink(g, label, left - 40, y + 23, 24, marked, P.white, 'right', 'number');
  // Each tick is a *complete* pass, up to this series' last observed run.
  g.line([tokenX(size), y, end, y], color, 1.5, .75 * marked, false, true);
  for (let k = 1; tokenX(k * size) <= end; k++) {
    const x = tokenX(k * size);
    g.line([x, y - (k === 1 ? 15 : 8), x, y + 8], color, k === 1 ? 2.5 : 1.4, marked);
  }
  const first = tokenX(size);
  g.line([first, top, first, bottom - 4], color, 1.5, .54 * marked, false, false, true);
}

export function experiment(g: Stage, state: Experiment) {
  ink(g, 'd512 · 157M parameters', 1420, 102, 30, state.model, P.white, 'right');
  ink(g, '100 WARCs', right, 102, 30, state.warcs, P.white, 'right');
  ink(g, 'eval/lima/loss', left, 168, 29, 1, P.white, 'left', 'sample', 'mono');
  ink(g, 'Training tokens (log)', right, 165, 32, 1, P.white, 'right');

  for (let half = 0; half <= 5; half++) {
    const loss = 3 + half / 2, y = mix(bottom, top, half / 5);
    g.line([left - 8, y, left, y], P.axis, 2);
    if (half > 0) g.line([left, y, right, y], P.axis, 1.1, .34);
    ink(g, String(loss), left - 35, y, 26, 1, P.white, 'right', 'number');
  }
  g.path([[left, top], [left, bottom], [right, bottom]], P.axis, 2, 1, true);
  for (const [tokens, label] of [[1e8, '100M'], [1e9, '1B'], [1e10, '10B']] as const) {
    const x = tokenX(tokens);
    g.line([x, bottom, x, bottom + 11], P.axis, 2);
    ink(g, label, x, bottom + 46, 27, 1, P.white, 'center', 'number');
  }

  passes(g, 'DCLM', '97.6M / pass', 97.6e6, dclm.at(-1)![0], 740, P.blue, state.blue);
  if (state.purple) {
    passes(g, 'Resiliparse', '4.42B / pass', 4.42e9, resili.at(-1)![0], 830, P.purple, state.purple);
  }
  curve(g, dclm, P.blue, state.blue);
  if (state.purple) curve(g, resili, P.purple, state.purple);
  ink(g, 'Michael Ryan · Stanford CS336', right, 872, 20, state.credit ?? 1, P.white, 'right', 'source');
}

export function firstRepeat(g: Stage, travel: number, a: number) {
  const l = tokenX(97.6e6), r = tokenX(4.42e9), x = mix(l, r, travel);
  g.line([l, 785, r, 785], P.axis, 1.6, a, false, false, true);
  g.line([l, 755, l, 785], P.blue, 1.8, a);
  g.line([r, 785, r, 813], P.purple, 1.8, a);
  solid(g, x - 4, 775, 8, 20, P.gold, a);
}

export function focusPoint(g: Stage, [x, y]: Point, a: number, radius = 18) {
  // A hollow diamond is the reader, distinct from both a datum and an uncertainty interval.
  g.path([[x - radius, y], [x, y - radius], [x + radius, y], [x, y + radius], [x - radius, y]],
    P.gold, 2.2, a);
}
