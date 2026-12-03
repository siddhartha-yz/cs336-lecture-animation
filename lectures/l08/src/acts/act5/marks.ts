import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, span = 36) => ease((b.frame - b.row.cues[cue]) / span);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
export const envelope = (t: number, edge = .09) => ease(t / edge) * ease((1 - t) / edge);

export function text(g: Stage, value: string, x: number, y: number, size = 30,
  color: string = P.white, a = 1, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {color, a, align, font: 'math'});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 35,
  a = 1, align: Align = 'left', color: string = P.white, rise = a) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {color, a, rise, align, font: 'math'});
}
export function source(g: Stage, value: string, a = 1) {
  text(g, value, 1702, 830, 21, P.white, a, 'right', 'source');
}
export function bracket(g: Stage, x: number, end: number, y: number, color: string, a = 1, tick = -10) {
  g.path([[x, y + tick], [x, y], [end, y], [end, y + tick]], color, 2, a, true);
}
// Follow wire length through elbows. The packet keeps its identity at intermediate ports.
export function pointOn(path: Point[], t: number): Point {
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let left = clamp(t) * lengths.reduce((sum, d) => sum + d, 0);
  for (const [i, length] of lengths.entries()) {
    if (left <= length) {
      const u = length ? left / length : 0;
      return [mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u)];
    }
    left -= length;
  }
  return path[path.length - 1];
}
export function pulse(g: Stage, path: Point[], t: number, color: string, a = 1, r = 7) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const [x, y] = pointOn(path, t), ink = a * envelope(t);
  g.dot(x, y, r + 6, color, .18 * ink);
  g.dot(x, y, r, color, ink);
}
export const sub = (i: number) => String(i).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
