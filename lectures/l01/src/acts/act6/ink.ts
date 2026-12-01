// One workbench: all lengths are in 1920 × 1080 picture coordinates.
import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export const L=248, R=1672;
type Align='left'|'center'|'right';
export const step=(f:number,start:number,len:number)=>ease((f-start)/len);
export const hit=(b:Clock,key:string,frames=22)=>b.fade(key,frames/60);
export const spot=(p:number)=>.18+.82*p;
export function type(g:Stage,s:string,x:number,y:number,size=32,a=1,color:string=P.white,align:Align='center'){
  g.text(s,x,y,size,'sample',{font:'mono',a,color,align});
}
export function term(g:Stage,s:string,x:number,y:number,size=32,a=1,color:string=P.white,align:Align='left'){
  g.text(s,x,y,size,'anchor',{font:'math',a,color,align});
}
export function math(g:Stage,s:string,x:number,y:number,size=44,a=1,color:string=P.white,align:Align='center'){
  g.text(s,x,y,size,'formula',{font:'math',a,color,align});
}
// x is the left edge; y the shared baseline-centre of a token track.
export function token(g:Stage,s:string,x:number,y:number,w:number,h:number,ink:string,size=36,a=1){
  g.glass([x,y-h/2,w,h],ink,a);
  type(g,s,x+w/2,y,size,a);
}
export function brace(g:Stage,x:number,r:number,y:number,depth:number,col:string,a=1){
  g.path([[x,y-depth],[x,y],[r,y],[r,y-depth]],col,2.7,a,true);
}
export function arrow(g:Stage,x:number,y:number,r:number,col:string,a=1){
  g.line([x,y,r,y],col,2.6,a,true,true);
}
export function dim(g:Stage,a:number,start=0){
  for(let i=start;i<g.items.length;i++)g.items[i].a*=clamp(a);
}
export function rail(g:Stage,x:number,y:number,r:number,a=1){
  g.line([x,y,r,y],P.axis,1.5,a,false,true);
}
export function along(g:Stage,points:[number,number][],p:number,ink:string,a=1){
  const lens=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clamp(p)*lens.reduce((s,n)=>s+n,0);
  for(let i=0;i<lens.length;i++){
    if(d<=lens[i]||i===lens.length-1){
      const k=lens[i]>1e-6?clamp(d/lens[i]):0;
      g.dot(mix(points[i][0],points[i+1][0],k),mix(points[i][1],points[i+1][1],k),6,ink,a);
      return;
    }
    d-=lens[i];
  }
}
