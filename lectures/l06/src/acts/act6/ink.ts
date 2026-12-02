import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Align = 'left' | 'center' | 'right';
export type Painter = (g: Stage, b: Clock) => void;

// Cue positions live in the Act cut, in speech frames. Duration/lag are easing only.
export function cue(b: Clock, key: string, duration = 20, lag = 0) {
  const start = b.row.cues[key];
  if (start === undefined) throw Error(b.row.id + ': missing cue ' + key);
  return ease((b.frame - start - lag) / duration);
}
export function label(g: Stage, value: string, x: number, y: number, size = 34,
                      color: string = P.white, a = 1, align: Align = 'left') {
  g.text(value, x, y, size, 'formula', {font: 'math', align, color, a});
}
export function code(g: Stage, value: string, x: number, y: number, size = 28,
                     color: string = P.white, a = 1, align: Align = 'left') {
  g.text(value, x, y, size, 'sample', {font: 'mono', align, color, a});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 29,
                     color: string = P.white, a = 1, align: Align = 'left') {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {font: 'serif', color, a, align, rise: Math.min(1, a * 6)});
}
export function credit(g: Stage, s: string, x: number, y: number, a = 1, color: string = P.white) {
  g.text(s, x, y, 20, 'source', {font: 'serif', align: 'right', color, a});
}
export function glassCell(g: Stage, x: number, y: number, w: number, h: number,
                          value: string, color: string, a = 1, size = 31) {
  g.glass([x, y, w, h], color, a);
  label(g, value, x + w / 2, y + h / 2, size, P.white, a, 'center');
}
// A span measures an actual interval of cells, addresses or time.
export function span(g: Stage, x0: number, x1: number, y: number, tick: number,
                     color: string, a = 1) {
  g.path([[x0,y+tick],[x0,y],[x1,y],[x1,y+tick]], color, 2, a, true);
}
export function bracket(g: Stage, x: number, y: number, w: number, h: number, a = 1) {
  g.path([[x+14,y],[x,y],[x,y+h],[x+14,y+h]], P.white, 2.4, a, true);
  g.path([[x+w-14,y],[x+w,y],[x+w,y+h],[x+w-14,y+h]], P.white, 2.4, a, true);
}
export function arrow(g: Stage, x: number, y: number, X: number, Y: number,
                      color: string, a = 1, width = 2.5) {
  g.line([x,y,X,Y], color, width, a, true, true);
}
export function along(pts: Point[], t: number): Point {
  const lengths = pts.slice(1).map(([x,y],i) => Math.hypot(x-pts[i][0],y-pts[i][1]));
  let d = clamp(t) * lengths.reduce((a,v) => a+v,0);
  for (let i=0; i<lengths.length; i++) {
    if (d<=lengths[i] || i===lengths.length-1) {
      const u = lengths[i] ? d/lengths[i] : 0;
      return [mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)];
    }
    d-=lengths[i];
  }
  return pts[0];
}
export function travel(g: Stage, pts: Point[], t: number, color: string, a=1, r=6) {
  if (t<=0 || t>=1) return;
  const [x,y]=along(pts,t);
  g.dot(x,y,r,color,a*Math.min(1,t*12,(1-t)*12),true);
}
export function check(g: Stage, x: number, y: number, a: number, color: string = P.green) {
  g.path([[x-12,y],[x-3,y+9],[x+15,y-11]],color,3.5,a);
}
export function cross(g: Stage, x: number, y: number, a: number) {
  g.line([x-10,y-10,x+10,y+10],P.coral,3.5,a);
  g.line([x-10,y+10,x+10,y-10],P.coral,3.5,a);
}
