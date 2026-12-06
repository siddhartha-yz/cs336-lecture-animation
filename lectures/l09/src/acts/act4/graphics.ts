import { Clock, Stage, clamp, ease, mix, type Bounds, type TextRole } from '../../stage';
import { PALETTE as P } from '../../theme/palette';

export { Clock, Stage, clamp, ease, mix, P };
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;
export type AxisBox = { left: number; top: number; right: number; bottom: number };

// All entrances, sweeps and replacements take their origin from a spoken word.
export const on = (b: Clock, key: string, frames = 27) => b.fade(key, frames / 60);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const until = (b: Clock, key: string, frames = 20) => ease((b.row.cues[key] - b.frame) / frames);

export function label(g: Stage, value: string, x: number, y: number, size: number, a = 1,
  align: 'left' | 'center' | 'right' = 'center', color: Ink = P.white, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {
    a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a) : 1
  });
}
export function anchor(g: Stage, b: Clock, words: string, cue: string, next: string | undefined,
  x = 202, y = 827, size = 34) {
  label(g, words, x, y, size, on(b, cue) * (next ? until(b, next) : 1), 'left', P.white, 'anchor');
}
export function credit(g: Stage, who: string, a = 1) {
  label(g, who, 1710, 853, 19, a, 'right', P.white, 'source');
}
export function port(g: Stage, box: Bounds, value: string, ink: Ink, size: number, a = 1) {
  g.glass(box, ink, a);
  label(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, a);
}

// A data marker has a sharp 1.25 px rim. An unmeasured target has no interior.
export function sample(g: Stage, [x, y]: Point, ink: Ink, a = 1, r = 7) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.25, ink, .91 * a, true);
}
const circumference: Point[] = Array.from({ length: 49 }, (_, i) => [
  Math.cos(i * Math.PI / 24), Math.sin(i * Math.PI / 24),
]);
export function ring(g: Stage, [x, y]: Point, r: number, ink: Ink, a = 1, st = 2.3, dashed = false) {
  if (a > 0) g.path(circumference.map(([u, v]) => [x + r * u, y + r * v]), ink, st, a, true, dashed);
}
export function bracket(g: Stage, x0: number, x1: number, y: number, tip: number, ink: Ink, a = 1) {
  g.path([[x0, y + tip], [x0, y], [x1, y], [x1, y + tip]], ink, 2.8, a, true);
}
export function caliper(g: Stage, x: number, y0: number, y1: number, a = 1) {
  g.line([x, y0, x, y1], P.gold, 3.6, a, false, true);
  for (const y of [y0, y1]) g.line([x - 13, y, x + 13, y], P.gold, 3, a, false, true);
}
export function axes(g: Stage, { left, top, right, bottom }: AxisBox, a = 1, ink: Ink = P.axis) {
  g.line([left, bottom, right, bottom], ink, 1.8, a, true, true);
  g.line([left, bottom, left, top], ink, 1.8, a, true, true);
}
export function xTick(g: Stage, x: number, y: number, word: string, a = 1, ink: Ink = P.white) {
  g.line([x, y, x, y + 7], P.axis, 1.6, a);
  label(g, word, x, y + 38, 22, a, 'center', ink, 'number');
}
export function yTick(g: Stage, x: number, y: number, word: string, a = 1, ink: Ink = P.white, gap = 29) {
  g.line([x - 7, y, x, y], P.axis, 1.6, a);
  label(g, word, x - gap, y, 22, a, 'right', ink, 'number');
}
export function ordinate(points: Point[], x: number) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [r, yr] = points[i];
    if (x <= r) {
      const [l, yl] = points[i - 1];
      return mix(yl, yr, (x - l) / (r - l));
    }
  }
  return points[points.length - 1][1];
}

// Clip the measured polyline at a continuously moving abscissa. Only actual
// observations get dots. The interpolated leading edge never becomes a sample.
export function series(g: Stage, points: Point[], ink: Ink, a = 1, progress = 1, radius = 6, st = 3.7) {
  if (a <= 0 || progress <= 0 || !points.length) return;
  const end = mix(points[0][0], points[points.length - 1][0], progress);
  const seen: Point[] = [];
  for (const p of points) {
    if (p[0] > end) break;
    seen.push(p);
  }
  if (seen.length < points.length) seen.push([end, ordinate(points, end)]);
  g.path(seen, ink, st, a, true);
  if (radius) for (const p of points) {
    const opacity = progress >= 1 ? 1 : ease((end - p[0] + 14) / 14);
    if (opacity) sample(g, p, ink, a * opacity, radius);
  }
}
export function swatch(g: Stage, x: number, y: number, name: string, ink: Ink, a = 1, size = 27) {
  g.line([x, y, x + 40, y], ink, 3.6, a);
  sample(g, [x + 20, y], ink, a, 6);
  label(g, name, x + 66, y, size, a, 'left');
}
