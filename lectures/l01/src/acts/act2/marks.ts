// Small pieces of the Act II bench. All geometry is in the shared 1920 × 1080 stage.
import type {Shot} from '../../timeline';
import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = string;
export type Align = 'left' | 'center' | 'right';
export type Scene = (g: Stage, b: Clock, table: Record<string, Shot>) => void;

export function beat(b: Clock, key: string, span = 24, offset = 0) {
  const f = b.row.cues[key];
  if (f === undefined) throw Error(b.row.id + ': missing ' + key);
  return ease((b.frame - f - offset) / span);
}
export const ramp = (frame: number, start: number, end: number) => ease((frame - start) / (end - start));
export const phase = (f: number, period: number) => ((f % period) + period) % period / period;
export const spot = (t: number) => .18 + .82 * t;

export function label(g: Stage, s: string, x: number, y: number, size = 32, a = 1,
                      color: Ink = P.white, align: Align = 'center') {
  g.text(s, x, y, size, 'anchor', {font:'math', a, color, align});
}
export function math(g: Stage, s: string, x: number, y: number, size = 40, a = 1,
                     color: Ink = P.white, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {font:'math', a, color, align});
}
export function code(g: Stage, s: string, x: number, y: number, size: number, a = 1,
                     color: Ink = P.white, align: Align = 'left') {
  g.text(s, x, y, size, 'sample', {font:'mono', a, color, align});
}
export function block(g: Stage, box: Bounds, name: string, ink: Ink, a = 1, size = 30) {
  g.glass(box, ink, a);
  label(g, name, box[0] + box[2]/2, box[1] + box[3]/2, size, a);
}
export function wire(g: Stage, pts: Point[], ink: Ink, a = 1, st = 3, dashed = false) {
  g.path(pts, ink, st, a, true, dashed);
}
export function arrow(g: Stage, x: number, y: number, X: number, Y: number, ink: Ink, a = 1, st = 3) {
  g.line([x,y,X,Y], ink, st, a, true, true);
}
export function trace(g: Stage, pts: Point[], u: number, color: Ink, a = 1, width = 4, dot = 0) {
  if (u <= 0 || !a || pts.length < 2) return;
  const s = clamp(u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s));
  const end: Point = [mix(pts[i][0],pts[i+1][0],s-i),mix(pts[i][1],pts[i+1][1],s-i)];
  wire(g,[...pts.slice(0,i+1),end],color,a,width);
  if (dot) g.dot(...end,dot,color,a,true);
}
export const sample = (n: number, fn: (t: number) => Point) =>
  Array.from({length:n+1},(_,i)=>fn(i/n));
export function tick(g: Stage, x: number, y: number, color: Ink, a: number, size=10) {
  trace(g, [[x-size,y],[x-2,y+size*.64],[x+size,y-size*.8]], a, color, a, 3.6);
}
export function packet(g: Stage, a: Point, b: Point, t: number, color: Ink, opacity=1, size=10) {
  const x = mix(a[0],b[0],t), y = mix(a[1],b[1],t);
  g.data([x-size/2,y-size/2,size,size],color,opacity);
}
export const colors = [P.cyan, P.green, P.gold, P.purple, P.magenta] as const;
