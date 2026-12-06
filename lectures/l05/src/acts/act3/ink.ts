import {type Clock, type Stage, type TextRole, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, clamp, ease, mix};
export type {Clock, Stage};
export type Draw = (g:Stage, b:Clock) => void;
export type Point = [number, number];
type Align = 'left'|'center'|'right';

// Durations below are in frames. The origin of every action is a named word
// onset on the locked speech clock, not a percentage of the shot duration.
export const on = (b:Clock, cue:string, length=25, lag=0) =>
  ease((b.frame-b.row.cues[cue]-lag)/length);
export const between = (b:Clock, start:string, end:string) =>
  clamp((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const focus = (u:number) => .18+.82*clamp(u);
export const swap = (t:number):[number,number] => [1-ease(t/.46),ease((t-.54)/.46)];

export function label(g:Stage, s:string, x:number, y:number, size:number,
    color:string=P.white, a=1, align:Align='center', role:TextRole='formula') {
  g.text(s,x,y,size,role,{color,a,align,font:'math'});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size=32,
    color:string=P.white, a=1, align:Align='left', rise=1) {
  g.text(g.bilingual ? zh+' · '+en : zh,x,y,size,'anchor',{color,a,align,font:'math',rise});
}
export function span(g:Stage, x:number, y:number, w:number, ink:string, a=1, up=false) {
  const h=up?-9:9;
  g.path([[x,y+h],[x,y],[x+w,y],[x+w,y+h]],ink,1.8,a,true);
}
export function bits(g:Stage, x:number, y:number, w:number, h:number, n:number,
    ink:string, a=1, gap=2) {
  const dx=w/n;
  for(let i=0;i<n;i++)g.data([x+i*dx,y,dx-gap,h],ink,.9*a);
}
export function node(g:Stage,x:number,y:number,w:number,h:number,s:string,ink:string,a=1,size=31){
  g.glass([x,y,w,h],ink,a);
  label(g,s,x+w/2,y+h/2,size,P.white,a);
}
export function arrow(g:Stage,x1:number,y1:number,x2:number,y2:number,color:string,a=1){
  g.line([x1,y1,x2,y2],color,2.2,a,true,true);
}
// Move an individual operand along a physical wire, at uniform path speed.
export function packet(g:Stage, points:Point[], t:number, ink:string, a:number, r=6) {
  if(a<=0||t<=0||t>=1)return;
  const lens=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=t*lens.reduce((v,l)=>v+l,0);
  for(let i=0;i<lens.length;i++){
    if(d<=lens[i]||i===lens.length-1){
      const u=clamp(d/lens[i]);
      g.dot(mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u),r,ink,a,true);
      return;
    }
    d-=lens[i];
  }
}
