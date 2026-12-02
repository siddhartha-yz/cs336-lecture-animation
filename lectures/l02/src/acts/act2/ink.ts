import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, Clock, Stage, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export function label(g: Stage, s: string, x: number, y: number, size=30, color: string=P.white,
  a=1, align: Align='left', role: TextRole='anchor') {
  g.text(s,x,y,size,role,{font:'math',color,a,align});
}
export function code(g: Stage,s: string,x: number,y: number,size=25,a=1,align: Align='left',color: string=P.white) {
  g.text(s,x,y,size,'sample',{font:'mono',color,a,align});
}
export function credit(g: Stage,s:string,x:number,y:number,a=1,color:string=P.white) {
  g.text(s,x,y,20,'source',{font:'serif',color,a,align:'right'});
}
// All editorial events have a frame in cut.json. Lengths here describe the motion, not voice time.
export const at=(b:Clock,k:string,n=20,offset=0)=>ease((b.frame-b.row.cues[k]-offset)/n);
export const until=(b:Clock,k:string,n=20)=>1-ease((b.frame-b.row.cues[k]+n)/n);
export const between=(b:Clock,from:string,to:string)=>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const lerpFocus=(t:number)=>mix(.18,1,t);

export function glass(g:Stage,box:Bounds,color:string,a=1) {
  // Native and browser painters share the .38 glass material multiplier.
  if(a<=0)return;
  g.items.push({kind:'rect',box,fill:color,st:0,a:a*.34/.38,main:true,material:'glass'});
  g.rect(box,color,2,a,true);
}
export function block(g:Stage,box:Bounds,color:string,a=1) {
  if(a>0&&box[2]>.02&&box[3]>.02)g.data(box,color,.88*a);
}
export function brace(g:Stage,x:number,X:number,y:number,depth:number,color:string,a=1) {
  g.path([[x,y],[x,y+depth],[X,y+depth],[X,y]],color,1.8,a,true);
}
export function pulse(g:Stage,x:number,y:number,r:number,color:string,a=1) {
  g.dot(x,y,r+6,color,.14*a); g.dot(x,y,r,color,a,true);
}
// Reveal only the part already travelled; the moving point is attached to the path, even at elbows.
export function trace(g:Stage,p:Point[],t:number,color:string,a=1,width=3,tip=0) {
  if(a<=0||t<=0)return;
  const ds=p.slice(1).map(([x,y],i)=>Math.hypot(x-p[i][0],y-p[i][1]));
  let left=clamp(t)*ds.reduce((s,n)=>s+n,0);
  const out:Point[]=[p[0]];
  for(let i=0;i<ds.length;i++){
    const u=ds[i]?Math.min(left/ds[i],1):1;
    out.push([mix(p[i][0],p[i+1][0],u),mix(p[i][1],p[i+1][1],u)]);
    left-=ds[i]; if(left<=0)break;
  }
  g.path(out,color,width,a,true);
  if(tip){const [x,y]=out[out.length-1];pulse(g,x,y,tip,color,a);}
}
// N(0,1), truncated at ±2: fixed numeric input, not fresh noise for each frame.
// Reproduce with Python Random(336).gauss(0,1); reject |x|>2 and display two decimals.
export const samples=[1.66,0.07,0.48,-0.28,-1.88,1.35,-1.51,-0.22,
  -1.15,-0.93,1.41,0.91,0.55,0.18,-0.6,-0.36,
  0.55,-1.39,-0.22,0.17,-0.84,0.69,-0.95,0.02,
  -1.35,1.07,-0.06,-0.38,0.31,-1.08,-1.67,0.8];
export const signed=(n:number,d=0)=>(n<0?'−':n>0?'+':'')+Math.abs(n).toFixed(d);
