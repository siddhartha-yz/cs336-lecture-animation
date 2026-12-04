import {Clock, Stage, clamp, ease, mix, type Bounds, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix, clamp};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, frames = 30) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 24) => ease((b.row.cues[cue] - b.frame) / frames);
export const travel = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function ink(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    align: Text['align'] = 'center', color: Color = P.white, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {a, align, color,
    font: role === 'sample' ? 'mono' : role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? a : 1});
}

export function anchor(g: Stage, zh: string, en: string, x: number, y: number, size: number,
    a: number, align: Text['align'] = 'left') {
  ink(g, g.bilingual ? zh + ' · ' + en : en, x, y, size, a, align, P.white, 'anchor');
}

export function credit(g: Stage, value: string, a: number) {
  ink(g, value, 1698, 838, 18, a, 'right', P.white, 'source');
}

export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  // The native and browser painters both multiply glass fills by .38.
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: a * (.20 / .38), material: 'glass', main: true});
  g.rect(box, color, 2, a, true);
}

export function solid(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0 || box[2] <= 0 || box[3] <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: .86 * a, material: 'data', main: true});
  g.rect(box, P.white, 1.25, a, true);
}

export function bracket(g: Stage, left: number, right: number, y: number, lip: number, a = 1, color: Color = P.gold) {
  g.path([[left, y + lip], [left, y], [right, y], [right, y + lip]], color, 2.5, a, true);
}

export function check(g: Stage, x: number, y: number, r: number, a = 1, color: Color = P.green) {
  g.path([[x-r, y], [x-r*.26, y+r*.66], [x+r, y-r*.76]], color, 3.6, a, true);
}

export function cross(g: Stage, x: number, y: number, r: number, a = 1) {
  g.line([x-r, y-r, x+r, y+r], P.coral, 3.5, a, false, true);
  g.line([x-r, y+r, x+r, y-r], P.coral, 3.5, a, false, true);
}

export function lead(g: Stage, route: Point[], color: Color, a = 1, dashed = false) {
  g.path(route, color, 2, a, true, dashed);
  const [x, y] = route[route.length-1], [sx, sy] = route[route.length-2];
  const angle = Math.atan2(y-sy, x-sx);
  g.path([[x-11*Math.cos(angle-.48), y-11*Math.sin(angle-.48)], [x,y],
    [x-11*Math.cos(angle+.48), y-11*Math.sin(angle+.48)]], color, 2, a, true);
}

// Parameterize by distance, so a signal crosses a right-angle turn without a jump.
export function signal(g: Stage, route: Point[], t: number, color: Color, a = 1) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const lengths = route.slice(1).map(([x,y], i) => Math.hypot(x-route[i][0], y-route[i][1]));
  let d = t * lengths.reduce((total, n) => total+n, 0), i = 0;
  while (i < lengths.length-1 && d > lengths[i]) d -= lengths[i++];
  const u = lengths[i] ? d/lengths[i] : 0;
  const x = mix(route[i][0], route[i+1][0], u), y = mix(route[i][1], route[i+1][1], u);
  const alpha = a * ease(t/.07) * ease((1-t)/.07);
  solid(g, [x-6,y-6,12,12], color, alpha);
}
