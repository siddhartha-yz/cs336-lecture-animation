// All coordinates use the shared film plane. A packet's path is also its clock:
// polyline arclength keeps the transfer speed constant around a bend.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Ink=(typeof P)[keyof typeof P];
export type XY=[number,number];
export type Painter=(g:Stage,b:Clock)=>void;
export function cue(b:Clock,name:string){
  const f=b.row.cues[name];
  if(f===undefined)throw new Error(b.row.id+': missing word cue '+name);
  return f;
}
export const on=(b:Clock,name:string,length=18,delay=0)=>ease((b.frame-cue(b,name)-delay+length*.28)/length);
export const span=(b:Clock,from:string,to:string)=>clamp((b.frame-cue(b,from))/(cue(b,to)-cue(b,from)));
export const phase=(frame:number,period:number,offset=0)=>((frame/period+offset)%1+1)%1;
export function label(g:Stage,s:string,x:number,y:number,size=32,ink:Ink=P.white,a=1,
  align:'left'|'center'|'right'='center',font:'math'|'serif'|'mono'='math',role:TextRole='anchor'){
  g.text(s,x,y,size,role,{color:ink,a,align,font:/\p{Script=Han}/u.test(s)?'serif':font});
}
export function code(g:Stage,s:string,x:number,y:number,size=28,ink:Ink=P.white,a=1){
  label(g,s,x,y,size,ink,a,'left','mono','sample');
}
export function wire(g:Stage,pts:XY[],ink:Ink=P.axis,a=1,st=2,arrow=false,dashed=false){
  if(a<=0)return;
  if(pts.length>2)g.path(pts.slice(0,-1),ink,st,a,true,dashed);
  const [[x,y],[X,Y]]=pts.slice(-2);
  g.line([x,y,X,Y],ink,st,a,arrow,true,dashed);
}
export function along(pts:XY[],u:number):XY{
  const lens=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let d=clamp(u)*lens.reduce((s,v)=>s+v,0);
  for(let i=0;i<lens.length;i++){
    if(d<=lens[i]&&lens[i]>0){
      const t=d/lens[i];return [mix(pts[i][0],pts[i+1][0],t),mix(pts[i][1],pts[i+1][1],t)];
    }
    d-=lens[i];
  }
  return pts[pts.length-1];
}
export function packet(g:Stage,pts:XY[],u:number,ink:Ink,a=1,w=14,h=w){
  const [x,y]=along(pts,u);g.data([x-w/2,y-h/2,w,h],ink,a);
}
export function bracket(g:Stage,x:number,X:number,y:number,ink:Ink,a=1){
  wire(g,[[x,y-9],[x,y],[X,y],[X,y-9]],ink,a,2);
}
