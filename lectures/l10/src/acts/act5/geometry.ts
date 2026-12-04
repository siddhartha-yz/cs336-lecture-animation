import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 24) => b.fade(cue, frames / 60);
export const before = (b: Clock, cue: string, frames = 22) => ease((b.row.cues[cue] - b.frame) / frames);
export const span = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function ink(g: Stage, s: string, x: number, y: number, size: number,
    a = 1, color: Color = P.white, align: Align = 'center', role: TextRole = 'formula') {
  g.text(s, x, y, size, role, {a, color, align,
    font: role === 'source' ? 'serif' : role === 'sample' ? 'mono' : 'math',
    rise: /\p{Script=Han}/u.test(s) ? a : 1});
}
export function anchor(g: Stage, value: string, x: number, y: number, size: number,
    a: number, align: Align = 'center') {
  ink(g, value, x, y, size, a, P.white, align, 'anchor');
}
export function source(g: Stage, value: string, a: number) {
  ink(g, value, 1702, 858, 18, a, P.white, 'right', 'source');
}
export function tile(g: Stage, box: Bounds, color: Color, a = 1) {
  if (box[2] > 0 && box[3] > 0) g.data(box, color, .87 * a);
}
// The common painter applies a .38 glass multiplier. The glass and its rim
// have separate marks so a 19% fill still has a crisp, full-strength edge.
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: .5 * a, material: 'glass', main: true});
  g.rect(box, color, 2, a, true);
}
export function bead(g: Stage, x: number, y: number, r: number, color: Color, a = 1) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.25, color, .90 * a, true);
}
export function bracket(g: Stage, x0: number, x1: number, y: number, tip: number,
    color: Color, a = 1) {
  g.path([[x0, y + tip], [x0, y], [x1, y], [x1, y + tip]], color, 2, a, true);
}
// Follow the wire by actual arc length. A packet goes dark at each terminal.
export function pulse(g: Stage, points: Point[], t: number, color: Color, a = 1, r = 6) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const lengths = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let left = t * lengths.reduce((sum, len) => sum + len, 0);
  for (const [i, len] of lengths.entries()) {
    if (left <= len || i === lengths.length - 1) {
      const u = len ? clamp(left / len) : 0;
      bead(g, mix(points[i][0], points[i+1][0], u), mix(points[i][1], points[i+1][1], u),
        r, color, a * ease(t/.065) * ease((1-t)/.065));
      return;
    }
    left -= len;
  }
}
