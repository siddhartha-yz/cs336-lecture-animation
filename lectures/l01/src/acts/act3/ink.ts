// Scene-local drawing vocabulary. All motion is evaluated from a shot's integer frame.
import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
export const label = (g:Stage,s:string,x:number,y:number,size=30,ink:string=P.white,a=1,align:Align='left') =>
  g.text(s,x,y,size,'anchor',{font:'math',align,color:ink,a});
// Keep emphasis separate from the entrance: a dimmed label must still spell the whole word.
export const term = (g:Stage,zh:string,en:string,x:number,y:number,size=32,ink:string=P.white,a=1,align:Align='left',rise=1) =>
  g.text(g.bilingual ? zh+' · '+en : zh,x,y,size,'anchor',{font:'math',align,color:ink,a,rise});
export const math = (g:Stage,s:string,x:number,y:number,size=48,ink:string=P.white,a=1,align:Align='left') =>
  g.text(s,x,y,size,'formula',{font:'math',align,color:ink,a});
export const code = (g:Stage,s:string,x:number,y:number,size=26,ink:string=P.white,a=1,align:Align='left') =>
  g.text(s,x,y,size,'sample',{font:'mono',align,color:ink,a});
export const seg = (g:Stage,x:number,y:number,X:number,Y:number,col:string=P.axis,st=2,a=1,main=false) =>
  g.line([x,y,X,Y],col,st,a,false,main);
export const arrow = (g:Stage,x:number,y:number,X:number,Y:number,col:string,a=1,main=false) =>
  g.line([x,y,X,Y],col,2.5,a,true,main);
export const tick = (g:Stage,x:number,y:number,dx:number,dy:number,col:string=P.axis,a=1) =>
  seg(g,x-dx,y-dy,x+dx,y+dy,col,2,a);
function on(b:Clock,key:string){
  const f=b.row.cues[key];
  if(f===undefined)throw Error(b.row.id+': unknown cue '+key);
  return f;
}
export const at = (b:Clock,k:string,n=28,delay=0) => ease((b.frame-on(b,k)-delay)/n);
export const span = (b:Clock,from:string,to:string) =>
  ease((b.frame-on(b,from))/(on(b,to)-on(b,from)));
export const tail = (b:Clock,n=28) => ease((b.tail-b.frame-1)/n);
export function track(g:Stage,points:Point[],t:number,col:string,st=4,a=1,dashed=false,main=true){
  const u=clamp(t)*(points.length-1), i=Math.floor(u), p=points[i], q=points[Math.min(i+1,points.length-1)];
  const tip:Point=[mix(p[0],q[0],u-i),mix(p[1],q[1],u-i)];
  g.path([...points.slice(0,i+1),tip],col,st,a,main,dashed);
  return tip;
}
export const samples=(fn:(t:number)=>Point,count=50):Point[]=>Array.from({length:count+1},(_,i)=>fn(i/count));
export function bracket(g:Stage,x:number,X:number,y:number,col:string,a=1){
  seg(g,x,y,X,y,col,2,a); tick(g,x,y,0,6,col,a); tick(g,X,y,0,6,col,a);
}
export function sight(g:Stage,x:number,y:number,r:number,col:string,a=1){
  for(const d of [-1,1]){
    seg(g,x+d*7,y,x+d*r,y,col,2.5,a);
    seg(g,x,y+d*7,x,y+d*r,col,2.5,a);
  }
}
export function outline(g:Stage,x:number,y:number,r:number,col:string,a=1){
  g.path(samples(t=>[x+r*Math.cos(t*Math.PI*2),y+r*Math.sin(t*Math.PI*2)],40),col,2,a);
}
