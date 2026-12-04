// Shapes use the lecture's 1920 × 890 picture area; captions and the study
// clock belong to the shared compositor. Paths are parameterized by distance.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Ink = (typeof P)[keyof typeof P];
export type Pt = [number, number];
export type Painter = (g:Stage,b:Clock)=>void;
export const ramp=(f:number,from:number,duration:number)=>ease((f-from)/duration);
// Centre the leading edge of the light on the recorded word. Staggers after
// that are for the mechanical response (filling a buffer, laying a cable).
export const on=(b:Clock,cue:string,length=22,delay=0)=>ramp(b.frame,b.row.cues[cue]+delay-6,length);
export const between=(b:Clock,start:string,end:string)=>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const cycle=(frame:number,period:number,offset=0)=>
  ((frame/period+offset)%1+1)%1;
export const ends=(t:number)=>ease(t/.10)*ease((1-t)/.10);

export function label(g:Stage,s:string,x:number,y:number,size=28,color:Ink=P.white,
  a=1,align:Text['align']='center',font:Text['font']=/\p{Script=Han}/u.test(s)?'serif':'math'){
  g.text(s,x,y,size,font==='mono'?'sample':'anchor',{color,a,align,font,rise:/\p{Script=Han}/u.test(s)?Math.min(1,a*5):1});
}
export function pair(g:Stage,zh:string,en:string,x:number,y:number,size=49,a=1,
  align:Text['align']='left',accent:Ink=P.lightCyan){
  label(g,zh,x,y,size,P.white,a,align);
  if(g.bilingual)label(g,en,x,y+size*.55+32,Math.max(23,size*.59),accent,a,align,'math');
}
export function box(g:Stage,edges:Bounds,ink:Ink,name:string,size=27,a=1){
  g.glass(edges,ink,a);
  label(g,name,edges[0]+edges[2]/2,edges[1]+edges[3]/2,size,P.white,a);
}
export function at(points:Pt[],t:number):{tip:Pt;piece:Pt[]}{
  const ds=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clamp(t)*ds.reduce((a,v)=>a+v,0);
  const piece:Pt[]=[points[0]];
  for(let i=0;i<ds.length;i++){
    const p=points[i],q=points[i+1];
    if(d<=ds[i]||i===ds.length-1){
      const u=ds[i]?d/ds[i]:0;
      const tip:Pt=[mix(p[0],q[0],u),mix(p[1],q[1],u)];
      piece.push(tip);return {tip,piece};
    }
    piece.push(q);d-=ds[i];
  }
  return {tip:points[0],piece};
}
export function trace(g:Stage,pts:Pt[],t:number,ink:Ink,width=3,a=1){
  if(t>0&&a>0)g.path(at(pts,t).piece,ink,width,a);
}
export function packet(g:Stage,pts:Pt[],t:number,ink:Ink,a=1,r=7){
  if(a<=0)return;
  const [x,y]=at(pts,t).tip;
  g.dot(x,y,r+4,ink,.21*a);g.dot(x,y,r,ink,a);
  g.dot(x,y,r*.38,P.white,a);
}
export function stream(g:Stage,pts:Pt[],frame:number,period:number,ink:Ink,a=1,offset=0,r=6){
  const u=cycle(frame,period,offset);
  packet(g,pts,u,ink,a*ends(u),r);
}
export function bracket(g:Stage,x1:number,x2:number,y:number,ink:Ink,a=1,h=10){
  g.path([[x1,y-h],[x1,y],[x2,y],[x2,y-h]],ink,2,a);
}
// A CUDA die: a tensor-core array faces a banked memory. This silhouette
// reappears in the capacity experiment and on the workstation's PCIe tree.
export function die(g:Stage,x:number,y:number,w:number,h:number,a=1,ink:Ink=P.cyan){
  if(a<=0)return;
  g.glass([x,y,w,h],ink,a);
  for(let r=0;r<2;r++)for(let c=0;c<3;c++)
    g.data([x+w*(.11+c*.106),y+h*(.24+r*.32),w*.077,h*.20],P.gold,a*.88);
  for(let c=0;c<3;c++)g.data([x+w*(.58+c*.11),y+h*.22,w*.071,h*.56],P.blue,a*.9);
}
export function curve(p:Pt,c1:Pt,c2:Pt,q:Pt,n=30):Pt[]{
  return Array.from({length:n+1},(_,i)=>{
    const u=i/n,v=1-u;
    return [v*v*v*p[0]+3*v*v*u*c1[0]+3*v*u*u*c2[0]+u*u*u*q[0],
      v*v*v*p[1]+3*v*v*u*c1[1]+3*v*u*u*c2[1]+u*u*u*q[1]];
  });
}
