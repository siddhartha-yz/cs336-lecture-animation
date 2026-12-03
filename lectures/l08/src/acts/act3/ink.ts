// Act-local notation. All times are shot-local voice frames, never seconds of a second timeline.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock,Stage,clamp,ease,mix,P};
export type Point=[number,number];
export type Painter=(g:Stage,b:Clock)=>void;
type Align='left'|'right'|'center';

export function at(b:Clock,cue:string,duration=30,delay=0) {
  return ease((b.frame-b.row.cues[cue]-delay)/duration);
}
export function during(b:Clock,from:string,to:string) {
  return ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
}
// When two labels share a physical slot, never print both sets of glyphs there.
export const exchange=(u:number):[number,number]=>[1-ease(u/.46),ease((u-.50)/.50)];
export function txt(g:Stage,s:string,x:number,y:number,size:number,color:string=P.white,a=1,align:Align='center',
  role:TextRole='formula',rise=1) {
  g.text(s,x,y,size,role,{color,a,align,font:'math',rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=35,a=1,align:Align='left',color:string=P.white) {
  const text=g.bilingual?zh+' · '+en:zh;
  txt(g,text,x,y,size,color,a,align,'anchor',a);
}
export const source=(g:Stage,s:string,x=1680,y=825,a=1)=>txt(g,s,x,y,21,P.white,a,'right','source');
export function bracket(g:Stage,x:number,X:number,y:number,color:string,a=1,ticks=8) {
  g.path([[x,y+ticks],[x,y],[X,y],[X,y+ticks]],color,2,a,true);
}
// Use one head moving along the actual wire, with distance-parametrized elbows.
export function pointOn(path:Point[],t:number):Point {
  const d=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let left=clamp(t)*d.reduce((a,v)=>a+v,0);
  for(let i=0;i<d.length;i++){
    if(left<=d[i]){
      const u=d[i]?left/d[i]:0;
      return [mix(path[i][0],path[i+1][0],u),mix(path[i][1],path[i+1][1],u)];
    }
    left-=d[i];
  }
  return path[path.length-1];
}
export function pulse(g:Stage,path:Point[],t:number,color:string,a=1,r=7) {
  if(t<=0||t>=1||a<=0)return;
  const env=ease(t/.07)*ease((1-t)/.07)*a;
  const [x,y]=pointOn(path,t);
  g.dot(x,y,r+6,color,.18*env);g.dot(x,y,r,color,env);
}
export function block(g:Stage,box:Bounds,s:string,c:string,a=1,size=27) {
  g.glass(box,c,a);
  txt(g,s,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a);
}
export function timeAxis(g:Stage,left:number,right:number,y:number,a=1) {
  g.line([left,y,right,y],P.axis,1.8,a,true,true);
  txt(g,'Time',right,y+34,24,P.white,a,'right');
}
