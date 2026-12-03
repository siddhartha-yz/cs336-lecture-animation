// Act-local score. All distances are in the 1920 × 890 picture area; all times
// are relative to a token in this shot's signed 60 fps cue table.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {P, Stage, Clock, clamp, ease, mix};
export type Scene = (g:Stage,b:Clock)=>void;
export type Point = [number,number];
type Align = 'left'|'center'|'right';
export const F=(b:Clock,key:string,duration=30,delay=0)=>
  ease((b.frame-b.row.cues[key]-delay)/duration);
export const span=(b:Clock,start:string,end:string)=>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export function txt(g:Stage,s:string,x:number,y:number,size=32,col:string=P.white,a=1,
    align:Align='center',role:TextRole='formula',rise=1) {
  g.text(s,x,y,size,role,{color:col,a,align,font:'math',rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=38,a=1,
    align:Align='left',col:string=P.white,rise=1) {
  txt(g,g.bilingual?zh+' · '+en:en,x,y,size,col,a,align,'anchor',rise);
}
export function credit(g:Stage,s:string,a=1) {
  g.text(s,1716,831,21,'source',{align:'right',font:'serif',color:P.white,a});
}
export function solid(g:Stage,x:number,y:number,w:number,h:number,c:string,a=1) {
  if(w>0&&h>0&&a>0)g.data([x,y,w,h],c,.88*a);
}
export function hBrace(g:Stage,l:number,r:number,y:number,hook:number,c:string,a=1) {
  g.path([[l,y+hook],[l,y],[r,y],[r,y+hook]],c,2,a,true);
}
export function vBrace(g:Stage,x:number,top:number,bottom:number,hook:number,c:string,a=1) {
  g.path([[x+hook,top],[x,top],[x,bottom],[x+hook,bottom]],c,2,a,true);
}
export function fracRank(g:Stage,numerator:string,cx:number,barY:number,size:number,
    width:number,c:string,a=1) {
  txt(g,numerator,cx,barY-size*.97,size,c,a);
  g.line([cx-width/2,barY,cx+width/2,barY],c,2.2,a);
  txt(g,'N',cx-size*.12,barY+size*.97,size,c,a);
  txt(g,'d',cx+size*.43,barY+size*1.19,Math.max(20,size*.62),c,a);
}
export function bracketArc(g:Stage,cx:number,cy:number,r:number,start:number,end:number,
    c:string,st:number,a:number) {
  const pts:Point[]=Array.from({length:41},(_,i)=>{
    const theta=mix(start,end,i/40);
    return [cx+r*Math.cos(theta),cy+r*Math.sin(theta)];
  });
  g.path(pts,c,st,a,true);
}
export function arrowAt(g:Stage,x:number,y:number,dx:number,dy:number,c:string,a=1) {
  const len=Math.hypot(dx,dy),u=dx/len,v=dy/len;
  g.path([[x-11*u+5*v,y-11*v-5*u],[x,y],[x-11*u-5*v,y-11*v+5*u]],c,2,a);
}
// A packet materializes at its port and vanishes into the destination, never
// jumping backwards while it is still visible.
export function flight(g:Stage,from:Point,to:Point,t:number,c:string,a=1,bend=0,r=7) {
  if(t<=0||t>=1)return;
  const v=ease(t),alpha=ease(t/.12)*ease((1-t)/.12)*a;
  g.dot(mix(from[0],to[0],v),mix(from[1],to[1],v)-bend*Math.sin(v*Math.PI),r,c,alpha,true);
}
export const partColors=[P.cyan,P.orange,P.green] as const;
export const byteParts=[2,2,12] as const;
export function stack(g:Stage,x:number,base:number,w:number,h:number,a=1) {
  let y=base;
  byteParts.forEach((n,i)=>{const dh=h*n/16;y-=dh;solid(g,x,y,w,dh,partColors[i],a);});
}
