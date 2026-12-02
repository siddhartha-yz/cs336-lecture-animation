import {Clock, Stage, clamp, ease, mix, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
type Align = Text['align'];
export const at = (b: Clock, cue: string, frames = 16) => b.fade(cue, frames / 60);
export const interval = (b: Clock, first: string, last: string) =>
  clamp((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const part = (u: number, lo: number, hi: number) => ease((u - lo) / (hi - lo));

export function label(g: Stage, s: string, x: number, y: number, size = 32, color: string = P.white,
  a = 1, align: Align = 'left', role: TextRole = 'anchor') {
  const dy=/\p{Script=Han}/u.test(s)?size*.12*(1-a):0;
  g.text(s,x,y+dy,size,role,{font:'math',color,a,align});
}
export function formula(g: Stage, s: string, x: number, y: number, size = 40, color: string = P.white,
  a = 1, align: Align = 'left') {
  g.text(s,x,y,size,'formula',{font:'math',color,a,align});
}
export function code(g: Stage, s: string, x: number, y: number, size = 25, color: string = P.white,
  a = 1, align: Align = 'left') {
  g.text(s,x,y,size,'sample',{font:'mono',color,a,align});
}
export function line(g: Stage, x: number, y: number, X: number, Y: number, c: string, a = 1,
  w = 2, arrow = false, dashed = false) {
  g.line([x,y,X,Y],c,w,a,arrow,true,dashed);
}
export function brace(g: Stage, x: number, X: number, y: number, c: string, a = 1, tick = 10) {
  g.path([[x,y-tick],[x,y],[X,y],[X,y-tick]],c,1.7,a,true);
}

// A packet advances by distance along a wire, not by the number of its vertices.
export function portion(points: Pt[], u: number): Pt[] {
  const ds=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clamp(u)*ds.reduce((s,n)=>s+n,0);
  const out:Pt[]=[points[0]];
  for(let i=0;i<ds.length;i++){
    const t=ds[i]===0?1:Math.min(1,d/ds[i]);
    out.push([mix(points[i][0],points[i+1][0],t),mix(points[i][1],points[i+1][1],t)]);
    if(d<=ds[i])break;
    d-=ds[i];
  }
  return out;
}
export function trace(g: Stage, points: Pt[], u: number, c: string, a = 1, w = 3, tip = 0) {
  if(a<=0||u<=0)return;
  const pts=portion(points,u);
  g.path(pts,c,w,a,true);
  if(tip>0&&u<1){const [x,y]=pts[pts.length-1];g.dot(x,y,tip,c,a,true);}
}
export function byteStrip(g: Stage, x: number, y: number, n: number, pitch: number,
  h: number, color: string, a = 1) {
  for(let i=0;i<n;i++)g.data([x+i*pitch,y,pitch-2,h],color,.88*a);
}
export function bezier(p: Pt,q: Pt,r: Pt,s: Pt): Pt[] {
  return Array.from({length:25},(_,i)=>{
    const t=i/24,v=1-t;
    return [0,1].map(j=>v**3*p[j]+3*v*v*t*q[j]+3*v*t*t*r[j]+t**3*s[j]) as Pt;
  });
}
