import {Clock, Stage, clamp, ease, mix, type Bounds, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];
export type {Bounds};

export const on = (b: Clock, cue: string, frames = 26) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 24) => ease((b.row.cues[cue] - b.frame) / frames);
export const travel = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function ink(g: Stage, s: string, x: number, y: number, size: number,
    a = 1, color: Color = P.white, align: Text['align'] = 'center', role: TextRole = 'formula',
    font: Text['font'] = 'math') {
  g.text(s, x, y, size, role, {a, color, align, font, rise: /\p{Script=Han}/u.test(s) ? clamp(a) : 1});
}

export function anchor(g: Stage, zh: string, en: string, x: number, y: number, size: number,
    a: number, align: Text['align'] = 'left') {
  ink(g, g.bilingual ? zh + ' · ' + en : en, x, y, size, a, P.white, align, 'anchor');
}

export function credit(g: Stage, value: string, a: number) {
  ink(g, value, 1704, 844, 20, a, P.white, 'right', 'source', 'serif');
}

export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  // The shared painter applies a further .38 to a glass fill. Ink the edge separately.
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: a * (.20 / .38), main: true, material: 'glass'});
  g.rect(box, color, 2, a, true);
}

export function trace(g: Stage, at: (u: number) => Point, color: Color, width: number,
    a: number, end = 1, start = 0, dashed = false) {
  if (a <= 0 || end <= start) return;
  const points: Point[] = [];
  for (let i = 0; i <= 56; i++) points.push(at(mix(start, end, i / 56)));
  g.path(points, color, width, a, true, dashed);
}

export function ring(g: Stage, x: number, y: number, radius: number, color: Color, a = 1, width = 2) {
  trace(g, u => [x + radius * Math.cos(2 * Math.PI * u), y + radius * Math.sin(2 * Math.PI * u)], color, width, a);
}

export function bead(g: Stage, x: number, y: number, r: number, color: Color, a = 1) {
  g.dot(x, y, r, color, .86 * a, true);
  ring(g, x, y, r, P.white, a, 1.25);
}

export function bracket(g: Stage, left: number, right: number, y: number, lip: number,
    a: number, color: Color = P.gold) {
  g.path([[left, y + lip], [left, y], [right, y], [right, y + lip]], color, 2.8, a, true);
}

export function axes(g: Stage, left: number, right: number, top: number, base: number, a = 1) {
  g.line([left, base, left, top], P.axis, 2, a, true, true);
  g.line([left, base, right, base], P.axis, 2, a, true, true);
}

export function check(g: Stage, x: number, y: number, a: number, color: Color = P.green) {
  g.path([[x - 13, y], [x - 4, y + 10], [x + 15, y - 13]], color, 4, a, true);
}
