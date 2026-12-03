import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export function on(b: Clock, cue: string, frames = 32) {
  return b.fade(cue, frames / 60);
}

export function between(b: Clock, first: string, last: string) {
  const start = b.row.cues[first];
  return ease((b.frame - start) / (b.row.cues[last] - start));
}

export function math(g: Stage, value: string, x: number, y: number, size = 32,
    a = 1, color: string = P.white, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {a, color, align, font: 'math'});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number, a = 1,
    size = 34, align: Align = 'left', color: string = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {a, color, align, font: 'math', rise: ease(a)});
}

export function bracket(g: Stage, x0: number, x1: number, y: number, lip: number,
    color: string, a = 1) {
  g.path([[x0, y + lip], [x0, y], [x1, y], [x1, y + lip]], color, 2, a, true);
}

// Clip a polyline by travelled distance. The ink and its moving tip have the same origin.
export function trace(g: Stage, points: Point[], t: number, color: string, a = 1,
    width = 3, tipRadius = 6) {
  if (a <= 0 || t <= 0) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let left = clamp(t) * lengths.reduce((n, v) => n + v, 0);
  const visible = [points[0]];
  for (const [i, length] of lengths.entries()) {
    if (length === 0) continue;
    const u = Math.min(1, left/length);
    visible.push([mix(points[i][0], points[i+1][0], u), mix(points[i][1], points[i+1][1], u)]);
    left -= length;
    if (left <= 0) break;
  }
  g.path(visible, color, width, a, true);
  const [x, y] = visible[visible.length-1];
  g.dot(x, y, tipRadius, color, a * ease(t/.03), true);
}
