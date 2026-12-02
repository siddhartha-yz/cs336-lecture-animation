import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Pt = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

export function math(g: Stage, v: string, x: number, y: number, size = 36,
  color: string = P.white, a = 1, align: Align = 'center') {
  g.text(v, x, y, size, 'formula', {font: 'math', color, a, align});
}
export function code(g: Stage, v: string, x: number, y: number, size = 26,
  color: string = P.white, a = 1, align: Align = 'left') {
  g.text(v, x, y, size, 'sample', {font: 'mono', color, a, align});
}
export function name(g: Stage, zh: string, en: string, x: number, y: number, size = 32,
  a = 1, align: Align = 'left', color: string = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {font: 'math', color, a, align, rise: ease(Math.min(1, a * 1.14))});
}
export function cite(g: Stage, v: string, x: number, y: number, color: string, a = 1) {
  g.text(v, x, y, 20, 'source', {font: 'serif', color, a, align: 'right'});
}
export const beat = (b: Clock, k: string, frames = 20) => b.fade(k, frames / 60);
export const between = (b: Clock, k: string, end: string) =>
  ease((b.frame - b.row.cues[k]) / (b.row.cues[end] - b.row.cues[k]));
export const lerpAt = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export function line(g: Stage, x: number, y: number, X: number, Y: number,
  color: string = P.axis, a = 1, width = 2, arrow = false, dashed = false) {
  g.line([x, y, X, Y], color, width, a, arrow, true, dashed);
}
// Trim a polyline by arclength so a signal moves at one speed through elbows.
export function strand(g: Stage, pts: Pt[], start: number, end: number, color: string,
  width: number, a = 1, tip = 0) {
  const lo = clamp(start), hi = clamp(end);
  if (a <= 0 || lo >= hi) return;
  const lengths = pts.slice(1).map(([x,y],i) => Math.hypot(x-pts[i][0],y-pts[i][1]));
  const total = lengths.reduce((v,w) => v+w, 0), part: Pt[] = [];
  let at = 0;
  lengths.forEach((l,i) => {
    if (l && at+l > total*lo && at < total*hi) {
      if (!part.length) part.push(lerpAt(pts[i],pts[i+1],clamp((total*lo-at)/l)));
      part.push(lerpAt(pts[i],pts[i+1],clamp((total*hi-at)/l)));
    }
    at += l;
  });
  g.path(part, color, width, a, true);
  if (tip && part.length) {const [x,y] = part[part.length-1]; g.dot(x,y,tip,color,a,true);}
}
export function pulse(g: Stage, pts: Pt[], t: number, color: string, a = 1) {
  if(t<=0 || t>=1) return;
  strand(g, pts, t*1.17-.17, t*1.17, color, 5, a, 6);
}
export function brace(g: Stage, x: number, X: number, y: number, depth: number, color: string, a = 1) {
  g.path([[x,y],[x,y+depth],[(x+X)/2-7,y+depth],[(x+X)/2,y+depth*1.7],
    [(x+X)/2+7,y+depth],[X,y+depth],[X,y]], color, 2, a, true);
}
export function axisGrid(g: Stage, box: Bounds, nr: number, nc: number, color: string, a = 1) {
  const [x,y,w,h]=box;
  g.data(box, color, .88*a);
  for(let c=1;c<nc;c++) g.line([x+c*w/nc,y,x+c*w/nc,y+h],P.white,1,a);
  for(let r=1;r<nr;r++) g.line([x,y+r*h/nr,x+w,y+r*h/nr],P.white,1,a);
}
export function vector(g: Stage, x: number, y: number, values: readonly string[], color: string,
  cell = 56, a = 1) {
  values.forEach((v,i) => {
    g.glass([x+i*cell,y,cell-4,50],color,a);
    code(g,v,x+(i+.5)*cell-2,y+25,25,P.white,a,'center');
  });
}
export function tick(g: Stage, x: number, y: number, label: string, a = 1, color: string = P.white) {
  line(g,x,y,x,y+8,P.axis,a);
  math(g,label,x,y+31,23,color,a);
}
