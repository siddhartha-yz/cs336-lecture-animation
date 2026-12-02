import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export function text(g: Stage, value: string, x: number, y: number, size = 32,
  color: string = P.white, a = 1, align: Align = 'left', role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, a, align, font: role === 'source' ? 'serif' : 'math',
    rise: /[\u3400-\u9fff]/u.test(value) ? clamp(a * 1.4) : 1});
}
export function eq(g: Stage, value: string, x: number, y: number, size = 44,
  color: string = P.white, a = 1, align: Align = 'left') {
  text(g, value, x, y, size, color, a, align, 'formula');
}
export const on = (b: Clock, cue: string, frames = 22) => b.fade(cue, frames / 60);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
export const away = (b: Clock, cue: string, frames = 16) =>
  1 - ease((b.frame - b.row.cues[cue] + frames) / frames);
export const phase = (b: Clock, origin: string, period: number) =>
  (Math.max(0, b.frame - b.row.cues[origin]) % period) / period;
export const round = (x: number) => Math.round(x).toLocaleString('en-US');
export const H100 = {peak: 989.5, bandwidth: 3.35};
export const ridge = H100.peak / H100.bandwidth;
export const roofAt = (intensity: number) => Math.min(H100.peak, H100.bandwidth * intensity);

export function rule(g: Stage, x: number, y: number, X: number, Y: number,
  color: string = P.axis, st = 2, a = 1, dash = false) {
  g.line([x,y,X,Y],color,st,a,false,true,dash);
}
export function tick(g: Stage, x: number, y: number, h = 14, color: string = P.axis, a = 1) {
  rule(g,x,y-h/2,x,y+h/2,color,2,a);
}
export function bracket(g: Stage, x: number, X: number, y: number, drop: number,
  color: string, a = 1) {
  g.path([[x,y+drop],[x,y],[X,y],[X,y+drop]],color,2,a,true);
}
export function trace(g: Stage, pts: Point[], t: number, color: string, st = 3, a = 1) {
  if (t<=0 || a<=0) return;
  if (t>=1) {g.path(pts,color,st,a,true);return;}
  const lengths=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left=lengths.reduce((p,q)=>p+q,0)*t;
  const p:Point[]=[pts[0]];
  for(let i=0;i<lengths.length;i++){
    const u=Math.min(1,left/(lengths[i]||1));
    p.push([mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)]);
    left-=lengths[i]; if(left<=0)break;
  }
  g.path(p,color,st,a,true);
}
// A single data plane with shared dividers: lines stay thin both in Chromium and Skia.
export function grid(g: Stage, box: Bounds, cols: number, rows: number, color: string, a=1) {
  if (a<=0) return;
  const [x,y,w,h]=box;
  g.data(box,color,a);
  for(let i=1;i<cols;i++)rule(g,x+w*i/cols,y,x+w*i/cols,y+h,P.white,1,a);
  for(let j=1;j<rows;j++)rule(g,x,y+h*j/rows,x+w,y+h*j/rows,P.white,1,a);
}
