import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type XY = [number, number];
export type Ink = typeof P[keyof typeof P];
export type Plot = {left:number; right:number; top:number; bottom:number};
export type Painter = (g:Stage,b:Clock)=>void;

// All motion starts at a named word. Long traversals end on the word that names the result.
export const on = (b:Clock, cue:string, frames=24) => b.fade(cue,frames/60);
export const travel = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const retire = (b:Clock, cue:string, frames=22) => ease((b.row.cues[cue]-b.frame)/frames);

export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1,
    align:'left'|'center'|'right'='left', role:TextRole='anchor', color:Ink=P.white) {
  g.text(s,x,y,size,role,{a,align,color,font:role==='source'?'serif':'math'});
}
export function plaque(g:Stage, box:Bounds, color:Ink, s:string, size:number, a:number) {
  g.glass(box,color,a);
  ink(g,s,box[0]+box[2]/2,box[1]+box[3]/2,size,a,'center');
}
export function credit(g:Stage,a:number) {
  ink(g,'Hu et al., 2024 · MiniCPM',1712,855,20,a,'right','source');
}
export function axes(g:Stage, box:Plot, a=1) {
  const {left,right,top,bottom}=box;
  g.line([left,bottom,right,bottom],P.white,1.8,.87*a,true,true);
  g.line([left,bottom,left,top],P.white,1.8,.87*a,true,true);
}
export function trace(g:Stage, point:(t:number)=>XY, color:Ink, a=1,
    from=0, to=1, stroke=4, dashed=false) {
  if(a<=0 || to<=from)return;
  const points:XY[]=[];
  for(let i=0;i<=48;i++)points.push(point(mix(from,to,i/48)));
  g.path(points,color,stroke,a,true,dashed);
}
const circle:XY[]=Array.from({length:49},(_,i)=>{
  const u=i*Math.PI/24;
  return [Math.cos(u),Math.sin(u)];
});
export function ring(g:Stage,x:number,y:number,r:number,color:Ink,a=1,stroke=3) {
  if(a>0 && r>0)g.path(circle.map(([c,s])=>[x+r*c,y+r*s]),color,stroke,a,true);
}
export function bead(g:Stage,x:number,y:number,color:Ink,a=1,r=8) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,color,.92*a,true);
}
export function check(g:Stage,x:number,y:number,a:number) {
  g.path([[x-11,y],[x-3,y+8],[x+13,y-11]],P.green,4,a,true);
}
export function bracket(g:Stage,x1:number,x2:number,y:number,a:number,color:Ink=P.gold) {
  if(a<=0 || x2<=x1)return;
  g.line([x1,y,x2,y],color,2.4,a,false,true);
  for(const [x,d] of [[x1,1],[x2,-1]]){
    g.line([x,y-12,x,y+12],color,2.2,a);
    g.path([[x+10*d,y-5],[x,y],[x+10*d,y+5]],color,2.3,a,true);
  }
}
export function rateRuler(g:Stage,a:number) {
  const x=1686,top=312,bottom=686;
  g.line([x,top,x,bottom],P.gold,2.2,a,false,true);
  for(let i=0;i<=16;i++){
    const y=mix(top,bottom,i/16);
    g.line([x-(i%4===0?21:9),y,x,y],P.gold,i%4===0?2:1.4,a);
  }
  ink(g,'η',x,270,35,a,'center','formula');
}
