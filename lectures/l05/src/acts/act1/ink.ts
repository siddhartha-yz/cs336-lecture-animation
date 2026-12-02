// Coordinate space is the film's 1920 × 890 art area. Durations here are
// transitions in frames; all narrative events come from the local cut's word cues.
import {clamp, ease, mix, type Bounds, type Clock, type Stage, type TextRole} from '../../stage';
import {PALETTE} from '../../theme/palette';

export {clamp, ease, mix, PALETTE as P};
export type {Bounds, Clock, Stage};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
export const after = (b: Clock, cue: string, length = 26, delay = 0) =>
  ease((b.frame - b.row.cues[cue] - delay) / length);
export const between = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const phase = (f: number, period: number) => ((f % period) + period) % period / period;
export const fadeEnd = (b: Clock, n = 30) => ease((b.remaining - 1) / n);
export function label(g: Stage, value: string, x: number, y: number, size: number,
  color: string = PALETTE.white, a = 1, align: Align = 'center', role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, a, align, font: 'math',
    rise: /\p{Script=Han}/u.test(value) ? Math.min(1, a * 4) : 1});
}
export function source(g: Stage, value: string, x: number, y: number, a = 1, paper = false) {
  g.text(value, x, y, 20, 'source', {align: 'right', a, font: 'serif',
    color: paper ? PALETTE.bg : PALETTE.gloss});
}
export function grid(g: Stage, box: Bounds, cols: number, rows: number, gap: number,
  fill: string, alpha: number | ((col: number, row: number) => number)) {
  const [x,y,w,h] = box, cw = (w - (cols-1)*gap)/cols, ch = (h-(rows-1)*gap)/rows;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++)
    g.data([x+c*(cw+gap),y+r*(ch+gap),cw,ch], fill, typeof alpha === 'number' ? alpha : alpha(c,r));
}
export const lerpBox = (a: Bounds, b: Bounds, t: number): Bounds =>
  [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
// Clip to a fraction of actual path length: a travelling request and the trace
// it leaves behind stay coincident even through a right-angle bend.
export function portion(points: Point[], t: number): Point[] {
  if (t>=1) return points;
  const lengths = points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clamp(t)*lengths.reduce((s,l)=>s+l,0);
  const out: Point[] = [points[0]];
  for (let i=0;i<lengths.length;i++) {
    if (d<lengths[i]) {
      const u=d/lengths[i];out.push([mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u)]);break;
    }
    out.push(points[i+1]);d-=lengths[i];
  }
  return out;
}
export function trace(g: Stage, points: Point[], t: number, color: string, a=1, st=3, tip=0, dashed=false) {
  if (a<=0 || t<=0) return;
  const line=portion(points,t);g.path(line,color,st,a,true,dashed);
  if(tip) {const [x,y]=line[line.length-1];g.dot(x,y,tip,color,a,true);}
}
export function packet(g: Stage, points: Point[], t: number, color: string, a=1, r=6) {
  if(a<=0)return;
  const [x,y]=portion(points,t).at(-1)!;
  g.dot(x,y,r+5,color,a*.20);g.dot(x,y,r,color,a);g.dot(x,y,r*.4,PALETTE.white,a);
}
export function bracket(g: Stage, x1: number, x2: number, y: number, color: string, a=1) {
  g.path([[x1,y-7],[x1,y],[x2,y],[x2,y-7]],color,2,a,true);
}
