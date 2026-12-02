import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Pt = [number, number];
export type Align = 'left' | 'right' | 'center';

export function text(g:Stage, s:string, x:number, y:number, size=32, col:string=P.white,
  a=1, align:Align='left', role:TextRole='formula') {
  g.text(s,x,y,size,role,{color:col,a,align,font:'math'});
}
export function term(g:Stage, zh:string, en:string, x:number,y:number, size=36,
  col:string=P.white, a=1, align:Align='left') {
  text(g,g.bilingual?zh+' · '+en:en,x,y,size,col,a,align,'anchor');
}
export function credit(g:Stage,s:string,x:number,y:number,a=1,col:string=P.white) {
  g.text(s,x,y,20,'source',{color:col,a,align:'right',font:'serif'});
}
export const on=(b:Clock,key:string,frames=26)=>b.fade(key,frames/60);
export const between=(b:Clock,from:string,to:string)=>ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const ramp=(b:Clock,key:string,frames:number,delay=0)=>ease((b.frame-b.row.cues[key]-delay)/frames);
// Dense outgoing poses can linger in the automatic 18-frame dissolve.
// Lead their exit without moving the incoming cue window.
export function handoff(b:Clock,key:string,frames:number,exitLead=0){
  const split=Math.floor(frames/2);
  return {out:1-ramp(b,key,split,-exitLead),into:ramp(b,key,frames-split,split)};
}
export function wire(g:Stage,pts:Pt[],color:string=P.white,width=3,a=1,arrow=false,main=true) {
  g.path(pts,color,width,a,main);
  if(arrow&&pts.length>1){
    const [x,y]=pts[pts.length-1],[u,v]=pts[pts.length-2];
    const t=Math.atan2(y-v,x-u);
    g.path([[x-13*Math.cos(t-.48),y-13*Math.sin(t-.48)],[x,y],
      [x-13*Math.cos(t+.48),y-13*Math.sin(t+.48)]],color,width,a,false);
  }
}
export const plot=(n:number,fn:(u:number)=>Pt,end=1):Pt[]=>
  Array.from({length:n+1},(_,i)=>fn(end*i/n));
export function ring(g:Stage,x:number,y:number,r:number,col:string,a=1,width=2,dashed=false){
  g.path(plot(64,t=>[x+r*Math.cos(t*2*Math.PI),y+r*Math.sin(t*2*Math.PI)]),col,width,a,true,dashed);
}
export function block(g:Stage,box:Bounds,s:string,ink:string,a=1,size=29) {
  g.glass(box,ink,a);
  text(g,s,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a,'center','anchor');
}
export function bracket(g:Stage,x:number,y:number,w:number,h:number,a=1,col:string=P.white){
  wire(g,[[x+12,y],[x,y],[x,y+h],[x+12,y+h]],col,2,a);
  wire(g,[[x+w-12,y],[x+w,y],[x+w,y+h],[x+w-12,y+h]],col,2,a);
}
export function signed(v:number,d=0){
  return (v<-.5*10**(-d)?'−':v>.5*10**(-d)?'+':'')+Math.abs(v).toFixed(d);
}
export function probabilities(scores:number[]) {
  const m=Math.max(...scores),es=scores.map(x=>Math.exp(x-m)),z=es.reduce((s,x)=>s+x,0);
  return es.map(x=>x/z);
}
