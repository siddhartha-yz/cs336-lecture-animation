// Use the same type, easing and packet strokes on both sides of the act boundary.
import {Clock, Stage, P, ink, trace, type XY} from '../act1/kit';
export {Clock, Stage, P, ink, on, off, at, ease, mix, between, packet, arc, cycle} from '../act1/kit';
export type {XY} from '../act1/kit';
export type Painter = (g:Stage, b:Clock) => void;

export function heading(g:Stage, title:string, zh:string, ref:string, a:number) {
  ink(g,title,194,120,48,a,P.white,'left');
  ink(g,zh,196,186,28,a,P.gloss,'left');
  ink(g,ref,1726,127,24,a,P.gold,'right','source');
}

// A full-duration block stays the same width as its counterpart on the other stream.
export function block(g:Stage, x:number, y:number, w:number, h:number, title:string,
    color:string, a:number, size=26) {
  g.glass([x,y,w,h],color,a);
  ink(g,title,x+w/2,y+h/2,size,a);
}
export function rail(g:Stage, x:number, end:number, y:number, a:number) {
  g.line([x,y,end,y],P.axis,2,a,true,true);
}
export function stroke(g:Stage, pts:XY[], t:number, color:string, a=1, width=3) {
  g.path(trace(pts,t),color,width,a,true);
}
export function readout(g:Stage, text:string, y:number, a:number, color:string=P.lightCyan) {
  ink(g,text,960,y,30,a,color);
}
