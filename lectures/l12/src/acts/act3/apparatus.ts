import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];
type Align = Text['align'];

export const on = (b: Clock, cue: string, frames = 30) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 22) => ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function ink(g: Stage, s: string, x: number, y: number, size: number, a = 1,
    color: Color = P.white, align: Align = 'center', role: Text['role'] = 'anchor') {
  g.text(s, x, y, size, role, {a, color, align, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(s) ? clamp(a) : 1});
}

// Retire the first inscription before the next one enters. The location follows
// the physical part being discussed, so the three inscriptions need no legend.
export function anchor(g: Stage, b: Clock, s: string, x: number, y: number, cue: string,
    next?: string, align: Align = 'left', size = 33, color: Color = P.white) {
  ink(g, s, x, y, size, on(b, cue, 23) * (next ? until(b, next) : 1), color, align);
}

export function source(g: Stage, s: string, a: number, x = 1696, y = 841, color: Color = P.white) {
  ink(g, s, x, y, 18, a, color, 'right', 'source');
}

export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  // draw.ts multiplies glass fill by .38; the independent edge keeps its full ink.
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: a * .20 / .38, main: true, material: 'glass'});
  g.rect(box, color, 2, a, true);
}

export function tile(g: Stage, box: Bounds, color: Color, a = 1) {
  g.data(box, color, .86 * a);
}

export function curve(g: Stage, at: (u: number) => Point, color: Color, width: number,
    a = 1, end = 1, dashed = false) {
  if (end <= 0 || a <= 0) return;
  const pts: Point[] = [];
  for (let i = 0; i <= 48; i++) pts.push(at(end * i / 48));
  g.path(pts, color, width, a, true, dashed);
}

export const polar = (x: number, y: number, r: number, angle: number): Point =>
  [x + r * Math.cos(angle), y + r * Math.sin(angle)];

export function arc(g: Stage, x: number, y: number, r: number, from: number, to: number,
    color: Color, width: number, a = 1) {
  if (to-from === 2*Math.PI) {
    if (a>0) g.items.push({kind:'arc', x, y, r, t:1, color, st:width, a, timer:false});
    return;
  }
  curve(g, u => polar(x, y, r, mix(from, to, u)), color, width, a);
}

export function pin(g: Stage, x: number, y: number, r: number, color: Color, a = 1) {
  g.dot(x, y, r, color, .86 * a, true);
  arc(g, x, y, r, 0, 2 * Math.PI, P.white, 1.25, a);
}

export function bracket(g: Stage, x: number, end: number, y: number, depth: number, a = 1, color: Color = P.gold) {
  g.path([[x, y - depth], [x, y], [end, y], [end, y - depth]], color, 2.5, a, true);
}

// Measure along the wire, including its bends; moving objects never jump ports.
export function along(pts: Point[], t: number): Point {
  const lengths = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  let d = clamp(t) * lengths.reduce((sum, n) => sum + n, 0);
  for (const [i, len] of lengths.entries()) {
    if (d <= len && len > 0) {
      const u = d / len;
      return [mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u)];
    }
    d -= len;
  }
  return pts[pts.length - 1];
}

export function route(g: Stage, pts: Point[], color: Color, t: number, a = 1, dashed = false, width = 2.2) {
  g.path(pts, color, width, a * .72, true, dashed);
  if (t > 0 && t < 1 && a > 0)
    pin(g, ...along(pts,t), 6, color, a * ease(t / .06) * ease((1 - t) / .06));
}

export function choices(g: Stage, x: number, y: number, count: number, pitch: number,
    w: number, h: number, a = 1, focus = -1, focusA = 1) {
  for (let i = 0; i < count; i++) {
    const left = x + i * pitch;
    glass(g, [left, y, w, h], P.blue, a);
    ink(g, String.fromCharCode(65 + i), left + w / 2, y + h / 2, 25, a);
    if (i === focus) bracket(g, left, left + w, y + h + 9, 5, a * focusA);
  }
}

export function lock(g: Stage, x: number, y: number, a: number) {
  arc(g, x, y - 5, 19, Math.PI, 2 * Math.PI, P.gold, 3.5, a);
  g.line([x - 19, y - 5, x - 19, y + 6], P.gold, 3.5, a);
  g.line([x + 19, y - 5, x + 19, y + 6], P.gold, 3.5, a);
  glass(g, [x - 31, y + 6, 62, 42], P.gold, a);
  g.dot(x, y + 22, 4, P.white, a);
  g.line([x, y + 23, x, y + 33], P.white, 2.5, a);
}
