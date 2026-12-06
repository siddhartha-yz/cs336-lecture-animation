import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 24) => b.fade(cue, frames / 60);
export const before = (b: Clock, cue: string, frames = 24) => ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function ink(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    align: Align = 'left', color: Color = P.white, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a) : 1});
}

export function anchor(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left') {
  ink(g, value, x, y, size, a, align, P.white, 'anchor');
}

export function tile(g: Stage, box: Bounds, color: Color, a = 1) {
  if (box[2] > 0 && box[3] > 0) g.data(box, color, .87 * a);
}

// draw.ts multiplies a glass fill by .38. The separate rim stays sharp at 19% fill.
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, st: 0, material: 'glass', a: .5 * a, main: true});
  g.rect(box, color, 2, a, true);
}

export function token(g: Stage, value: string, box: Bounds, color: Color, a = 1, size = 31) {
  glass(g, box, color, a);
  ink(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, a, 'center');
}

export function pin(g: Stage, x: number, y: number, color: Color, a = 1, r = 6) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.25, color, .9 * a, true);
}

export function wire(g: Stage, points: Point[], color: Color, a = 1, width = 2, arrow = false) {
  g.path(points, color, width, a, true);
  if (arrow) {
    const [x, y] = points[points.length - 1], [px, py] = points[points.length - 2];
    const angle = Math.atan2(y - py, x - px);
    const wing = (d: number): Point => [x - 11 * Math.cos(angle + d), y - 11 * Math.sin(angle + d)];
    g.path([wing(-.5), [x, y], wing(.5)], color, width, a, true);
  }
}

// Follow the actual conductor around its bends. Fade the packet before either terminal.
export function signal(g: Stage, points: Point[], t: number, color: Color, a = 1, r = 6) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let distance = t * lengths.reduce((sum, n) => sum + n, 0);
  for (const [i, length] of lengths.entries()) {
    if (distance <= length && length > 0) {
      const u = distance / length;
      pin(g, mix(points[i][0], points[i + 1][0], u), mix(points[i][1], points[i + 1][1], u),
        color, a * ease(t / .06) * ease((1 - t) / .06), r);
      return;
    }
    distance -= length;
  }
}

export function trace(g: Stage, at: (u: number) => Point, color: Color, a = 1, end = 1, width = 3) {
  if (end <= 0 || a <= 0) return;
  const points: Point[] = Array.from({length: 65}, (_, i) => at(end * i / 64));
  g.path(points, color, width, a, true);
}

export const symbols = ['x₁', 'x₂', 'x₃', 'x₄'] as const;
