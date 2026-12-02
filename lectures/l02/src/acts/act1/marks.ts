import {Clock, Stage, clamp, ease, mix, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = Text['align'];

export const on = (b: Clock, key: string, frames = 28) => b.fade(key, frames / 60);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const part = (p: number, from: number, to: number) => ease((p - from) / (to - from));

export function ink(g: Stage, text: string, x: number, y: number, size = 32,
  color: string = P.white, a = 1, align: Align = 'left', role: TextRole = 'formula') {
  g.text(text, x, y, size, role, {color, a, align, font: 'math'});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 27,
  color: string = P.white, a = 1, align: Align = 'left', rise = 1) {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {color, a, align, font: 'math', rise});
}
export function mono(g: Stage, text: string, x: number, y: number, size = 25,
  color: string = P.white, a = 1, align: Align = 'left') {
  g.text(text, x, y, size, 'sample', {color, a, align, font: 'mono'});
}
export function line(g: Stage, x: number, y: number, X: number, Y: number, color: string,
  a = 1, st = 2, dashed = false, main = true) {
  g.line([x, y, X, Y], color, st, a, false, main, dashed);
}
export function measure(g: Stage, x: number, X: number, y: number, a = 1, color: string = P.white) {
  line(g, x, y, X, y, color, a, 1.5);
  for (const t of [x, X]) line(g, t, y - 9, t, y + 9, color, a, 1.5);
}
// Draw up to a fractional sample, not a whole new polyline on each key beat.
export function trace(g: Stage, pts: Point[], t: number, color: string, a = 1, st = 3, dashed = false) {
  if (t <= 0 || a <= 0 || pts.length < 2) return;
  const k = clamp(t) * (pts.length - 1), i = Math.floor(k);
  const drawn = pts.slice(0, i + 1);
  if (i < pts.length - 1) drawn.push([mix(pts[i][0], pts[i+1][0], k-i), mix(pts[i][1], pts[i+1][1], k-i)]);
  g.path(drawn, color, st, a, true, dashed);
}
export function samples(n: number, fn: (u: number) => Point): Point[] {
  return Array.from({length: n}, (_, i) => fn(i / (n - 1)));
}
