import {Stage, P, ink, trace, type Bounds, type XY} from '../act1/kit';
export {Clock, Stage, P, ink, trace, on, off, between, ramp, mix, ease, clamp, packet, cycle} from '../act1/kit';
export type {Bounds, XY};
export type Draw = (g: Stage, b: import('../../stage').Clock) => void;

export function heading(g:Stage, title:string, en:string, a:number) {
  ink(g,title,200,121,48,a,P.white,'left');
  ink(g,en,202,183,27,a,P.lightCyan,'left','gloss');
}
export function block(g:Stage, box:Bounds, color:string, name:string, a:number, size=29) {
  g.glass(box,color,a);
  ink(g,name,box[0]+box[2]/2,box[1]+box[3]/2,size,a);
}
export function drawPath(g:Stage, pts:XY[], t:number, color:string, width=4, a=1, dashed=false) {
  g.path(trace(pts,t),color,width,a,true,dashed);
}
export function line(g:Stage, x:number,y:number,X:number,Y:number,color:string,a=1,width=2,dashed=false) {
  g.line([x,y,X,Y],color,width,a,false,true,dashed);
}
// An array of physically separate words/pages/weights, without embedding labels in the cells.
export function cells(g:Stage, x:number,y:number,count:number,w:number,h:number,gap:number,color:string,a:number) {
  for(let i=0;i<count;i++) g.data([x+i*(w+gap),y,w,h],color,.88*a);
}
