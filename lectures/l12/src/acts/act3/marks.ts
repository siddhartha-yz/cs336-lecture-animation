import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];

export const at = (b: Clock, cue: string, frames = 30) => b.fade(cue, frames / 60);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

// Two inscriptions can use the same address once the first has cleared.
export const lettering = (t: number): [number, number] => [1 - ease(t / .45), ease((t - .5) / .5)];

type TextOptions = Partial<Pick<Text, 'a' | 'color' | 'align' | 'rise' | 'role'>>;
export function ink(g: Stage, value: string, x: number, y: number, size: number,
    {role = 'anchor', ...options}: TextOptions = {}) {
  g.text(value, x, y, size, role, {font: 'math', ...options});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 40, a = 1) {
  ink(g, g.bilingual ? zh + ' · ' + en : zh, x, y, size, {align: 'left', a, rise: a});
}
export function headings(g: Stage, b: Clock, first: [string, string], next: [string, string], cue: string) {
  const [old, fresh] = lettering(ease((b.frame - b.row.cues[cue] + 16) / 36));
  term(g, ...first, 254, 111, 40, old);
  term(g, ...next, 254, 111, 40, fresh);
}
export function face(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 32,
    letters = a) {
  g.glass(box, color, .95 * a);
  ink(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, {a: letters});
}
export function block(g: Stage, box: Bounds, color: string, a = 1) {
  g.data(box, color, .86 * a);
}
export function brackets(g: Stage, [x, y, w, h]: Bounds, a = 1, color: string = P.gold, arm = 20) {
  g.path([[x + arm, y], [x, y], [x, y + h], [x + arm, y + h]], color, 3, a, true);
  g.path([[x + w - arm, y], [x + w, y], [x + w, y + h], [x + w - arm, y + h]], color, 3, a, true);
}
export function span(g: Stage, x: number, end: number, y: number, color: string, a = 1, tick = 10) {
  g.path([[x, y + tick], [x, y], [end, y], [end, y + tick]], color, 2.4, a, true);
}

// Split a route at the pen, by painted distance. Elbows never change its speed.
export function routeAt(points: Point[], u: number) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = clamp(u) * lengths.reduce((sum, d) => sum + d, 0);
  const path: Point[] = [points[0]];
  for (const [i, d] of lengths.entries()) {
    const t = d ? Math.min(1, left / d) : 1;
    path.push([mix(points[i][0], points[i+1][0], t), mix(points[i][1], points[i+1][1], t)]);
    if (left <= d) break;
    left -= d;
  }
  return path;
}
export function trace(g: Stage, route: Point[], u: number, color: string, a = 1, dashed = false) {
  if (u <= 0 || a <= 0) return;
  const path = routeAt(route, u);
  g.path(path, color, 2.6, a, true, dashed);
  const [x, y] = path[path.length-1];
  const pulse = a * ease(u / .07) * ease((1-u) / .07);
  block(g, [x-5, y-5, 10, 10], color, pulse);
}

export const plotY = (percentage: number) => 722 - 4.7 * percentage;
export function percentAxis(g: Stage, x: number, right: number, ticks: number[], a = 1) {
  g.line([x, plotY(0), x, plotY(100)], P.axis, 2, a, false, true);
  g.line([x, plotY(0), right, plotY(0)], P.axis, 1.7, a, false, true);
  for (const n of ticks) {
    const y = plotY(n);
    g.line([x-9, y, x, y], P.axis, 1.6, a);
    ink(g, n + '%', x-34, y, 24, {a, align: 'right', role: 'number'});
  }
}
