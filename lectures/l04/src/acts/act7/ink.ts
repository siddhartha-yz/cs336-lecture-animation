// One token is cyan throughout the act; magenta belongs to the other requests.
// The helpers add marks to the existing Canvas stage (also used by native Skia).
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Pt=[number,number];
export type Ink=string;
export type Painter=(g:Stage,b:Clock)=>void;
export function cue(b:Clock,name:string) {
  const f=b.row.cues[name];
  if(f===undefined)throw Error(b.row.id+': missing cue '+name);
  return f;
}
export const at=(b:Clock,name:string,d=22)=>ease((b.frame-cue(b,name)+Math.min(8,d/2))/d);
export const span=(b:Clock,lo:string,hi:string)=>clamp((b.frame-cue(b,lo))/(cue(b,hi)-cue(b,lo)));
export const low=(p:number)=>mix(.18,1,p);
export const leave=(p:number)=>1-ease(p/.47);
export const enter=(p:number)=>ease((p-.51)/.49);
type Align='center'|'left'|'right';
export function txt(g:Stage,value:string,x:number,y:number,size=32,c:Ink=P.white,a=1,
  align:Align='center',role:TextRole='anchor',font:'math'|'mono'|'serif'='math',rise=1){
  g.text(value,x,y,size,role,{color:c,a,align,font,rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=32,c:Ink=P.white,a=1,align:Align='left'){
  txt(g,g.bilingual?zh+' · '+en:en,x,y,size,c,a,align,'anchor','math',ease(a/.13));
}
export function math(g:Stage,value:string,x:number,y:number,size=38,c:Ink=P.white,a=1,align:Align='center'){
  txt(g,value,x,y,size,c,a,align,'formula');
}
export function line(g:Stage,p:Pt,q:Pt,c:Ink,st=2,a=1,arrow=false,dashed=false){
  g.line([...p,...q],c,st,a,arrow,true,dashed);
}
export function curve(p:Pt,q:Pt,bend:number):Pt[]{
  return Array.from({length:25},(_,i)=>{const t=i/24;return [mix(p[0],q[0],t),mix(p[1],q[1],t)-4*t*(1-t)*bend];});
}
export function position(points:Pt[],t:number):Pt{
  const lens=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let s=clamp(t)*lens.reduce((a,b)=>a+b,0);
  for(let i=0;i<lens.length;i++){
    if(s<=lens[i]||i===lens.length-1){
      const u=clamp(s/Math.max(.001,lens[i]));
      return [mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u)];
    }s-=lens[i];
  }
  return points[0];
}
export function packet(g:Stage,p:Pt[],t:number,c:Ink,a=1,r=9){
  if(t<=0||t>=1||a<=0)return;
  const [x,y]=position(p,t),k=a*ease(Math.min(t,1-t)*14);
  g.dot(x,y,r+6,c,k*.16);g.dot(x,y,r,c,k,true);
}
export function mesh(g:Stage,box:Bounds,cols:number,rows:number,c:Ink,a=1){
  if(a<=0)return;
  const [x,y,w,h]=box;
  g.data(box,c,a);
  for(let i=1;i<cols;i++)g.line([x+w*i/cols,y,x+w*i/cols,y+h],P.white,1.15,a*.78);
  for(let j=1;j<rows;j++)g.line([x,y+h*j/rows,x+w,y+h*j/rows],P.white,1.15,a*.78);
}
export function bracket(g:Stage,x:number,x2:number,y:number,dy:number,c:Ink,a=1){
  g.path([[x,y+dy],[x,y],[x2,y],[x2,y+dy]],c,2.3,a,true);
}
export function node(g:Stage,box:Bounds,s:string,c:Ink,a=1,size=31){
  g.glass(box,c,a);txt(g,s,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a);
}
export function sum(g:Stage,x:number,y:number,r:number,c:Ink,a=1){
  g.dot(x,y,r,c,a,true);g.dot(x,y,r-2.5,P.bg,a);
  line(g,[x-r*.49,y],[x+r*.49,y],c,2,a);line(g,[x,y-r*.49],[x,y+r*.49],c,2,a);
}
export function dim(g:Stage,start:number,a:number){
  if(a>=1)return;
  if(a<=0){g.items.splice(start);return;}
  for(let i=start;i<g.items.length;i++)g.items[i].a*=a;
}
