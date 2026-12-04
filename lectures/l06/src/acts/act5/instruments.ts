// Act V's drawing vocabulary. Coordinates are on the shared 1920 × 1080 stage.
import {Clock, Stage, ease, clamp, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, ease, clamp, mix};
export type Ink = typeof P[keyof typeof P];
export type Pt = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
// ASCII advance / unitsPerEm of the bundled DejaVu Sans Mono.
export const monoAdvance=(px:number)=>px*1233/2048;

export const on = (b: Clock, cue: string, frames=24) => b.fade(cue, frames/60);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export function label(g: Stage, s: string, x:number, y:number, size=32, ink:Ink=P.white, a=1, align:Align='left', role:TextRole='anchor') {
  g.text(s,x,y,size,role,{align,font:'math',color:ink,a});
}
export function code(g:Stage,s:string,x:number,y:number,size=28,ink:Ink=P.white,a=1,align:Align='left') {
  g.text(s,x,y,size,'sample',{align,font:'mono',color:ink,a});
}
export function term(g:Stage, s:string,x:number,y:number,size=32,a=1,ink:Ink=P.white,align:Align='left',rise=1) {
  g.text(s,x,y,size,'anchor',{align,font:'serif',color:ink,a,rise});
}
export function line(g:Stage,x:number,y:number,X:number,Y:number,ink:Ink=P.axis,a=1,st=2,arrow=false,dashed=false) {
  g.line([x,y,X,Y],ink,st,a,arrow,true,dashed);
}
export function span(g:Stage,x:number,X:number,y:number,ink:Ink,a=1,cap=8) {
  g.path([[x,y-cap],[x,y],[X,y],[X,y-cap]],ink,2,a,true);
}
export function dot(g:Stage,x:number,y:number,r:number,ink:Ink,a=1) {
  g.dot(x,y,r,ink,a,true);
}
export function diamond(g:Stage,x:number,y:number,r:number,ink:Ink,a=1) {
  g.path([[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]],ink,2.5,a,true);
}
export function cell(g:Stage,x:number,y:number,w:number,h:number,s:string,ink:Ink,a=1,size=26) {
  g.glass([x,y,w,h],ink,a);
  code(g,s,x+w/2,y+h/2,size,P.white,a,'center');
}
// A tensor, not a background grid. Interior separators follow the tensor as it resizes.
export function matrix(g:Stage,x:number,y:number,side:number,ink:Ink,a=1,divs=8) {
  if(a<=0)return;
  g.data([x,y,side,side],ink,a);
  for(let i=1;i<divs;i++){
    const d=side*i/divs;
    line(g,x+d,y,x+d,y+side,P.white,a*.43,1);
    line(g,x,y+d,x+side,y+d,P.white,a*.43,1);
  }
}
// The opening curve and the backward-pass tangent use the classroom GELU approximation.
export const gelu=(x:number)=>.5*x*(1+Math.tanh(.79788456*(x+.044715*x*x*x)));
export function curve(g:Stage,fn:(t:number)=>Pt,stop:number,ink:Ink,a=1,st=4,n=86) {
  if(stop<=0 || a<=0)return;
  const u=clamp(stop),pts:Pt[]=[];
  for(let i=0;i<n*u;i++)pts.push(fn(i/n));
  pts.push(fn(u));
  g.path(pts,ink,st,a,true);
}
export const geluOps=['mul','mul','mul','add','mul','tanh','add','mul'] as const;
export function opColor(op:string):Ink {
  return op==='tanh'?P.purple:op==='add'?P.lightCyan:P.blue;
}
export const FUSED_NAME='triton_poi_fused_add_mul_tanh_0';
