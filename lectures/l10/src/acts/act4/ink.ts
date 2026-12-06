import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Color = (typeof P)[keyof typeof P];
export type XY = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b:Clock, key:string, frames=24) => b.fade(key,frames/60);
export const travel = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const before = (b:Clock, key:string, frames=24) => ease((b.row.cues[key]-b.frame)/frames);

export function ink(g:Stage, value:string, x:number, y:number, size:number,
    a=1, color:Color=P.white, align:Align='center') {
  g.text(value,x,y,size,'formula',{a,color,align,font:'math'});
}
export function anchor(g:Stage, zh:string, en:string, x:number, y:number, size:number,
    a=1, align:Align='left') {
  g.text(g.bilingual ? zh+' · '+en : en,x,y,size,'anchor',
    {a,align,font:'math',rise:clamp(a)});
}
// draw.ts applies .38 to glass fills. Keep the fill at .19 and the perimeter at full ink.
export function glass(g:Stage, box:Bounds, color:Color, a=1) {
  if(a<=0)return;
  g.items.push({kind:'rect',box,fill:color,st:0,a:.5*a,main:true,material:'glass'});
  g.rect(box,color,2,a,true);
}
export function solid(g:Stage, box:Bounds, color:Color, a=1) {
  if(box[2]>0 && box[3]>0)g.data(box,color,.87*a);
}
export function pin(g:Stage, x:number, y:number, color:Color, a=1, r=7) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.4,color,.9*a,true);
}
export function trace(g:Stage, at:(u:number)=>XY, from:number, to:number,
    color:Color, a=1, dashed=false, width=3.6) {
  if(a<=0 || to<=from)return;
  const points:XY[]=[];
  for(let i=0;i<=64;i++)points.push(at(mix(from,to,i/64)));
  g.path(points,color,width,a,true,dashed);
}
// Two physical end stops, with no ink in the text gutter above or below the span.
export function span(g:Stage, x:number, end:number, y:number, color:Color, a=1) {
  g.path([[x,y-7],[x,y+4],[end,y+4],[end,y-7]],color,1.9,a,true);
}
