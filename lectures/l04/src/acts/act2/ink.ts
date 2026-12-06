// Act-local instruments. All geometry is in the film's 1920 × 1080 coordinates.
import {Clock, Stage, ease, clamp, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, ease, clamp, mix, P};
export type Scene = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
type Align = 'left' | 'right' | 'center';

export function beat(b: Clock, key: string, length = 28, offset = 0) {
  const f = b.row.cues[key];
  if (f === undefined) throw Error(b.row.id + ': missing cue ' + key);
  return ease((b.frame - f - offset) / length);
}
export function between(b: Clock, from: string, to: string) {
  return ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
}
export function text(g: Stage, s: string, x: number, y: number, size = 32, color: string = P.white,
  a = 1, align: Align = 'center', role: TextRole = 'formula', rise = 1) {
  g.text(s, x, y, size, role, {font: role === 'sample' ? 'mono' : role === 'source' ? 'serif' : 'math', align, a, color, rise});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 32,
  a = 1, align: Align = 'left', color: string = P.white, rise = a) {
  text(g, g.bilingual ? zh + ' · ' + en : en, x, y, size, color, a, align, 'anchor', rise);
}
export function bar(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  if (w > .25 && h > .25) g.data([x, y, w, h], color, a);
}
export function node(g: Stage, x: number, y: number, w: number, h: number, s: string,
  color: string, a = 1, size = 34) {
  g.glass([x, y, w, h], color, a);
  text(g, s, x + w / 2, y + h / 2, size, P.white, a);
}
export function bracket(g: Stage, x: number, y: number, w: number, h: number, a = 1, col: string = P.white) {
  const lip = Math.min(16, w / 6);
  g.path([[x + lip,y],[x,y],[x,y+h],[x+lip,y+h]], col, 2.5, a, true);
  g.path([[x+w-lip,y],[x+w,y],[x+w,y+h],[x+w-lip,y+h]], col, 2.5, a, true);
}
export function circle(g: Stage, x: number, y: number, r: number, color: string, a = 1, width = 2) {
  g.path(Array.from({length: 49}, (_,i) => [x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24)]),color,width,a,true);
}
// Trace by arc length, including the moving endpoint; no teleporting between knots.
export function trace(g: Stage, pts: Pt[], t: number, color: string, st = 3, a = 1, tip = 0) {
  if (t <= 0 || a <= 0) return;
  const lengths = pts.slice(1).map(([x,y],i) => Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left = clamp(t)*lengths.reduce((x,y)=>x+y,0);
  const drawn: Pt[] = [pts[0]];
  for (let i=0;i<lengths.length;i++) {
    const u = lengths[i] ? Math.min(1,left/lengths[i]) : 1;
    drawn.push([mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)]);
    if (left <= lengths[i]) break;
    left -= lengths[i];
  }
  g.path(drawn,color,st,a,true);
  const p=drawn[drawn.length-1];
  if (tip) g.dot(...p,tip,color,a,true);
}
export function vector(g: Stage, x: number, y: number, dx: number, dy: number, color: string, a = 1, st = 5) {
  if (Math.hypot(dx,dy) > .4) g.line([x,y,x+dx,y+dy],color,st,a,true,true);
}
export function cross(g: Stage, x: number, y: number, r: number, col: string, a = 1) {
  g.line([x-r,y-r,x+r,y+r],col,3,a,false,true);
  g.line([x-r,y+r,x+r,y-r],col,3,a,false,true);
}
export function causalTiles(g: Stage, x: number, y: number, side: number, n: number, t: number, a = 1) {
  const d=side/n;
  for (let i=0;i<n;i++) for (let j=0;j<=i;j++) {
    // All diagonal blocks light together; off-diagonal blocks carry inter-chunk state.
    const u=ease((t-(i-j)*.065)/.42);
    g.rect([x+j*d+2,y+i*d+2,d-4,d-4],P.green,1.2,.20*a,true);
    if (i===j) {
      for (let k=0;k<3;k++)
        bar(g,x+j*d+2,y+i*d+2+k*(d-4)/3,(d-4)*(k+1)/3,(d-4)/3,P.green,u*a);
    } else bar(g,x+j*d+2,y+i*d+2,d-4,d-4,P.green,u*a);
  }
}
