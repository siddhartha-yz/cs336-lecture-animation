import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, Stage, Clock, clamp, ease, mix};
export type Draw = (g:Stage,b:Clock)=>void;
export type Point = [number,number];
type Align = 'left'|'center'|'right';

export const on = (b:Clock,key:string,frames=24) => b.fade(key,frames/60);
export const between = (b:Clock,from:string,to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const focus = (u:number) => mix(.16,1,clamp(u));
export function math(g:Stage,s:string,x:number,y:number,size=32,ink:string=P.white,
  a=1,align:Align='center',role:TextRole='formula'){
  g.text(s,x,y,size,role,{font:'math',align,color:ink,a});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=30,a=1,
  align:Align='left',ink:string=P.white){
  g.text(g.bilingual?zh+' · '+en:zh,x,y,size,'anchor',{font:'math',align,color:ink,a,rise:Math.min(1,a*3)});
}
export function bracket(g:Stage,x:number,X:number,y:number,ink:string,a=1){
  g.path([[x,y-9],[x,y],[X,y],[X,y-9]],ink,1.8,a,true);
}
// A signal or a plot is revealed by distance, including intermediate frames at corners.
export function trace(g:Stage,points:Point[],u:number,ink:string,width=3,a=1,tip=0,dash=false){
  if(a<=0||u<=0||points.length<2)return;
  let shown=points;
  if(u<1){
    const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
    let d=clamp(u)*lengths.reduce((s,l)=>s+l,0);
    shown=[points[0]];
    for(let i=0;i<lengths.length;i++){
      const l=lengths[i],t=l?clamp(d/l):1;
      shown.push([mix(points[i][0],points[i+1][0],t),mix(points[i][1],points[i+1][1],t)]);
      d-=l;if(d<=0)break;
    }
  }
  g.path(shown,ink,width,a,true,dash);
  if(tip){const [x,y]=shown[shown.length-1];g.dot(x,y,tip,ink,a,true);}
}
// One open brass throat: scores approach from above; selected addresses leave below.
// No fill in the mouth, so incoming paths never run behind its label.
export function throat(g:Stage,cx:number,y:number,w:number,a=1,label='Top-K',size=34){
  const h=w*.18,neck=w*.27;
  for(const sign of [-1,1]){
    const x=cx+sign*w*.5,n=cx+sign*neck;
    g.path([[x+sign*11,y],[x,y],[n,y+h],[n,y+h+12]],P.gold,4,a,true);
  }
  math(g,label,cx,y+h*.35,size,P.gold,a);
}
export function axes(g:Stage,x:number,X:number,top:number,base:number,a=1){
  g.line([x,base,X,base],P.axis,1.6,a,false,true);
  g.line([x,base,x,top],P.axis,1.6,a,false,true);
}
