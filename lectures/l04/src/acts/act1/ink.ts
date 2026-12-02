import {Clock, Stage, clamp, ease, mix, type Bounds, type Pose} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void | Pose[];
export type XY = [number, number];
export type Align = 'left' | 'center' | 'right';

// Cut cues are integer onsets from Gemini's word list. Durations below are
// travel/settling times in frames, never an independent narration clock.
export const at = (b: Clock, key: string, duration = 24) =>
  ease((b.frame - b.row.cues[key] + 6) / duration);
export const during = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const phase = (b: Clock, key: string, period: number) =>
  Math.max(0, b.frame - b.row.cues[key]) / period;
export const leave = (b: Clock, frames = 34) => ease((b.row.frames-1-b.frame)/frames);
export const arrive = (b: Clock, frames = 40) => ease(b.frame/frames);
export function fadeMarks(g: Stage, a: number, first=0, end=g.items.length) {
  if(a<1)for(let i=first;i<end;i++)g.items[i].a*=a;
}
export const frac = (v: number) => v - Math.floor(v);

export function math(g: Stage, value: string, x: number, y: number, size = 38,
  color: string = P.white, a = 1, align: Align = 'center') {
  g.text(value, x, y, size, 'formula', {font: 'math', color, a, align});
}
export function label(g: Stage, value: string, x: number, y: number, size = 30,
  color: string = P.white, a = 1, align: Align = 'center', rise = 1) {
  g.text(value, x, y, size, 'anchor', {font: 'math', color, a, align, rise});
}
export function code(g: Stage, value: string, x: number, y: number, a = 1, color: string = P.white) {
  g.text(value, x, y, 24, 'sample', {font: 'mono', color, a, align:'left'});
}
export function source(g: Stage, value: string, x: number, y: number, color: string, a = 1) {
  g.text(value, x, y, 21, 'source', {font:'serif', align:'right', color, a});
}
export function matrix(g: Stage, [x,y,w,h]: Bounds, rows: number, cols: number,
  color: string, a = 1, opacity = .84) {
  if (a <= 0 || w < 1 || h < 1) return;
  g.data([x,y,w,h], color, opacity*a);
  for (let j=1; j<cols; j++) g.line([x+w*j/cols,y,x+w*j/cols,y+h], P.white, 1.15, .57*a);
  for (let i=1; i<rows; i++) g.line([x,y+h*i/rows,x+w,y+h*i/rows], P.white, 1.15, .57*a);
}
export function cell(g: Stage, [x,y,w,h]: Bounds, rows: number, cols: number,
  r: number, c: number, color: string, a = 1) {
  g.data([x+c*w/cols,y+r*h/rows,w/cols,h/rows],color,a);
}
export function axes(g: Stage, x: number, y: number, w: number, h: number, a = 1) {
  g.line([x,y,x+w,y],P.axis,2,a,true,true);
  g.line([x,y,x,y-h],P.axis,2,a,true,true);
}
export function curve(g: Stage, fn:(u:number)=>XY, u: number, ink: string,
  a = 1, width = 4, tip = 0, dashed = false) {
  if (a <= 0 || u <= 0) return;
  const n=Math.max(2,Math.ceil(40*u)), pts:XY[]=[];
  for(let i=0;i<=n;i++) pts.push(fn(u*i/n));
  g.path(pts,ink,width,a,true,dashed);
  if(tip){const [x,y]=pts[n];g.dot(x,y,tip+4,ink,.2*a);g.dot(x,y,tip,ink,a,true);}
}
export function trace(g: Stage, pts: XY[], t: number, ink: string, st = 3, a = 1, dot = 0) {
  if(t<=0||a<=0) return;
  const lengths=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left=clamp(t)*lengths.reduce((s,v)=>s+v,0);
  const visible:XY[]=[pts[0]];
  for(let i=0;i<lengths.length;i++){
    const q=clamp(left/lengths[i]);
    visible.push([mix(pts[i][0],pts[i+1][0],q),mix(pts[i][1],pts[i+1][1],q)]);
    left-=lengths[i];if(left<=0)break;
  }
  g.path(visible,ink,st,a,true);
  if(dot){const [x,y]=visible[visible.length-1];g.dot(x,y,dot,ink,a);}
}
// End caps identify measured dimensions, rather than framing the whole scene.
export function dimension(g: Stage, x: number, y: number, w: number, value: string, a = 1) {
  g.line([x,y,x+w,y],P.axis,1.4,a);
  for(const u of [x,x+w]) g.line([u,y-5,u,y+5],P.white,1.4,a);
  math(g,value,x+w/2,y+27,26,P.white,a);
}
export function focus(g: Stage, [x,y,w,h]:Bounds,color:string,a=1) {
  const l=Math.min(17,w/3,h/3), pad=5;
  for(const [cx,sx] of [[x-pad,1],[x+w+pad,-1]]){
    for(const [cy,sy] of [[y-pad,1],[y+h+pad,-1]]){
      g.path([[cx+l*sx,cy],[cx,cy],[cx,cy+l*sy]],color,3,a,true);
    }
  }
}
// Shared quadratic scale, also used when the curve physically leaves the
// cost plot and becomes the premise of the eight-layer intervention.
export function costs(g:Stage,x:number,y:number,w:number,h:number,n:number,a:number,shade:number) {
  const quad=(u:number):XY=>[x+w*u,y-h*u*u];
  const lin=(u:number):XY=>[x+w*u,y-h*.47*u];
  if(shade>0 && n>.47){
    const dx=w/62;
    for(let i=0;i<62;i++){
      const u=.47+i/62, v=Math.min(n,u+1/62);
      if(v<=u)break;
      const mid=(u+v)/2;
      g.line([x+w*mid,quad(mid)[1],x+w*mid,lin(mid)[1]],P.coral,
        Math.min(dx,(v-u)*w)+.3,.34*shade*a);
    }
  }
  curve(g,lin,n,P.green,a,4,5);
  curve(g,quad,n,P.coral,a,4.5,6);
}
