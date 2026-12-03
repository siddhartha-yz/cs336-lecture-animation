import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, clamp, ease, mix};
export type {Bounds, Stage};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export function at(b: Clock, word: string, frames = 30) {
  return ease((b.frame - b.row.cues[word]) / frames);
}
export function between(b: Clock, first: string, last: string) {
  const a = b.row.cues[first], z = b.row.cues[last];
  return ease((b.frame - a) / (z - a));
}
// Text sharing one baseline clears its ink before the replacement comes up.
export const exchange = (u: number) => [1 - ease(u / .47), ease((u - .49) / .51)] as const;
export function math(g: Stage, s: string, x: number, y: number, size = 36,
    color: string = P.white, a = 1, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {font:'math', color, a, align});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, a = 1,
    align: Align = 'left', size = 34) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {font:'math', a, align, rise: a});
}
export function hBracket(g: Stage, x: number, end: number, y: number, c: string, a = 1) {
  g.path([[x,y+9],[x,y],[end,y],[end,y+9]], c, 2, a, true);
}
export function vBracket(g: Stage, x: number, top: number, end: number, c: string, a = 1) {
  g.path([[x+9,top],[x,top],[x,end],[x+9,end]], c, 2, a, true);
}
export function boxMix(a: Bounds, b: Bounds, t: number): Bounds {
  return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
}
export function grid(g: Stage, [x,y,w,h]: Bounds, rows: number, cols: number, color: string,
    opacity: (r: number, c: number) => number, gap = 4) {
  const dx = w/cols, dy = h/rows;
  const seam = Math.min(gap,dx*.22,dy*.22);
  for (let r=0; r<rows; r++) for (let c=0; c<cols; c++) {
    g.data([x+dx*c,y+dy*r,dx-seam,dy-seam], color, opacity(r,c));
  }
}
export function block(g: Stage, box: Bounds, s: string, color: string, a = 1, size = 34) {
  g.glass(box, color, a);
  math(g, s, box[0]+box[2]/2, box[1]+box[3]/2, size, P.white, a);
}

// The light travels by arc length, including around a bend. It never teleports to the next port.
export function packet(g: Stage, path: Point[], t: number, color: string, a = 1, r = 6) {
  if (a <= 0 || t <= 0 || t >= 1) return;
  const lengths = path.slice(1).map(([x,y],i) => Math.hypot(x-path[i][0],y-path[i][1]));
  let d = t*lengths.reduce((sum,v) => sum+v,0);
  for (let i=0; i<lengths.length; i++) {
    if (d <= lengths[i]) {
      const u = d/lengths[i], x = mix(path[i][0],path[i+1][0],u), y = mix(path[i][1],path[i+1][1],u);
      const alpha = a*ease(t/.06)*ease((1-t)/.06);
      g.dot(x,y,r+5,color,.19*alpha);
      g.dot(x,y,r,color,alpha);
      return;
    }
    d -= lengths[i];
  }
}
export function wire(g: Stage, path: Point[], color: string, a = 1, dashed = false) {
  g.path(path, color, 2.2, a, true, dashed);
  const [x,y] = path[path.length-2], [X,Y] = path[path.length-1];
  const angle = Math.atan2(Y-y,X-x);
  g.path([[X-11*Math.cos(angle-.52),Y-11*Math.sin(angle-.52)],[X,Y],
    [X-11*Math.cos(angle+.52),Y-11*Math.sin(angle+.52)]],color,2.2,a);
}
export function fraction(g: Stage, x: number, y: number, width: number, numerator: string,
    denominator: string, a = 1, size = 52) {
  math(g,numerator,x,y-56,size,P.white,a);
  g.line([x-width/2,y,x+width/2,y],P.white,2.4,a,false,true);
  math(g,denominator,x,y+56,size,P.white,a);
}
