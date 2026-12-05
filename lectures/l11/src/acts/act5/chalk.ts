import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = typeof P[keyof typeof P];
export const on = (b: Clock, cue: string, duration = 26) => b.fade(cue, duration / 60);
export const until = (b: Clock, cue: string, duration = 19) => ease((b.row.cues[cue] - b.frame) / duration);
export const span = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function write(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    align: 'left' | 'center' | 'right' = 'center', color: Ink = P.white, role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {
    a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? a : 1,
  });
}
export function credit(g: Stage, s: string, a: number) {
  write(g, s, 1712, 865, 18, a, 'right', P.white, 'source');
}

export function axes(g: Stage, l: number, t: number, r: number, b: number, a: number) {
  g.line([l, b, r, b], P.white, 1.8, .72 * a, true, true);
  g.line([l, b, l, t], P.white, 1.8, .72 * a, true, true);
}
export function sample(g: Stage, x: number, y: number, ink: Ink, a = 1, radius = 7) {
  g.dot(x, y, radius, P.white, a, true);
  g.dot(x, y, radius - 1.25, ink, .90 * a, true);
}
export function curve(g: Stage, at: (t: number) => Point, color: Ink, a: number,
    end = 1, width = 4, dashed = false) {
  if (a <= 0 || end <= 0) return;
  const pts: Point[] = [];
  for (let i = 0; i <= 56; i++) pts.push(at(end * i / 56));
  g.path(pts, color, width, a, true, dashed);
}

// Draw the published knots without moving them as the tip advances between observations.
export function pointAt(points: readonly Point[], x: number): Point {
  for (let j = 1; j < points.length; j++) {
    const [l, v] = points[j - 1], [r, w] = points[j];
    if (x <= r) return [x, mix(v, w, clamp((x - l) / (r - l)))];
  }
  return points[points.length - 1];
}
export function through(g: Stage, points: readonly Point[], x: number, color: Ink, a: number,
    width = 4, dashed = false) {
  if (a <= 0 || x <= points[0][0]) return;
  g.path([...points.filter(p => p[0] < x), pointAt(points, x)], color, width, a, true, dashed);
}
export function bracket(g: Stage, x: number, top: number, bottom: number, color: Ink, a: number) {
  g.path([[x - 12, top], [x, top], [x, bottom], [x - 12, bottom]], color, 2.8, a, true);
}
export function check(g: Stage, x: number, y: number, size: number, a: number, color: Ink) {
  const points: Point[] = [[x, y], [x + .32 * size, y + .32 * size], [x + size, y - .5 * size]];
  through(g, points, x + size * a, color, a, 4.5);
}
