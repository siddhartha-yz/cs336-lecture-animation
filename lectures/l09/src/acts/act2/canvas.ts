import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Scene = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

export const enter = (b: Clock, word: string, duration = 27) => b.fade(word, duration / 60);
export const until = (b: Clock, word: string, duration = 21) =>
  ease((b.row.cues[word] - b.frame) / duration);
export const span = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function ink(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left', color: Ink = P.white, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a) : 1});
}

export function glass(g: Stage, box: Bounds, color: Ink, a = 1) {
  if (a <= 0) return;
  // The glass renderer supplies .38 transmission. Keep the frame at full ink.
  g.items.push({kind:'rect', box, fill:color, st:0, material:'glass', a:a * .36 / .38, main:true});
  g.rect(box, color, 2, a, true);
}

export function line(g: Stage, a: Point, b: Point, color: Ink, opacity = 1, width = 2, dashed = false) {
  g.line([...a, ...b], color, width, opacity, false, true, dashed);
}

export function axes(g: Stage, left: number, top: number, right: number, bottom: number, a = 1) {
  g.line([left, bottom, right, bottom], P.axis, 1.8, a, true, true);
  g.line([left, bottom, left, top], P.axis, 1.8, a, true, true);
}

export function stroke(g: Stage, pos: (t: number) => Point, color: Ink, a = 1,
    start = 0, end = 1, width = 3.8, dashed = false) {
  if (a <= 0 || end <= start) return;
  const points: Point[] = [];
  for (let i = 0; i <= 48; i++) points.push(pos(mix(start, end, i / 48)));
  g.path(points, color, width, a, true, dashed);
}

const circle = Array.from({length:33}, (_, i): Point =>
  [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16)]);
export function ring(g: Stage, x: number, y: number, r: number, c: Ink, a: number, width = 2) {
  if (a > 0) g.path(circle.map(([u,v]) => [x+r*u, y+r*v]), c, width, a, true);
}
export function sample(g: Stage, x: number, y: number, c: Ink, a = 1, r = 6.8) {
  g.dot(x, y, r, c, .86*a, true);
  ring(g, x, y, r, P.white, a, 1.4);
}

// Abutting vector strips share one outline. No grid or white seams inside an area.
export function area(g: Stage, x0: number, x1: number, top: (u:number)=>number,
    base: (u:number)=>number, color: Ink, a: number, count = 72) {
  if (a <= 0 || x1 <= x0) return;
  // Interior tiles meet on pixel boundaries. The animated outside edges and
  // function samples stay in floating point (no quantization of the moving tip).
  const stride=Math.max(1,Math.ceil((x1-x0)/count));
  let left=x0;
  for (let edge=x0-x0%stride+stride; left<x1; edge+=stride) {
    const right=Math.min(edge,x1), u=((left+right)/2-x0)/(x1-x0);
    const y=top(u), b=base(u);
    if(Math.abs(y-b)>.001)g.items.push({kind:'rect',box:[left,Math.min(y,b),right-left,Math.abs(y-b)],
      fill:color,st:0,a,main:true});
    left=right;
  }
}

export function bracket(g: Stage, l: number, r: number, y: number, color: Ink, a: number) {
  g.path([[l,y-8],[l,y],[r,y],[r,y-8]],color,2.5,a,true);
}

export function cite(g: Stage, s: string, a: number, x=1705, y=826, color: Ink=P.white) {
  ink(g,s,x,y,19,a,'right',color,'source');
}
