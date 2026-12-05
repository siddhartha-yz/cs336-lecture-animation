import {Clock, Stage, clamp, ease, mix, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type XY = [number, number];
export type Color = (typeof P)[keyof typeof P];
export type Plot = {left:number; top:number; right:number; bottom:number};
export const models = [P.cyan, P.green, P.purple, P.orange, P.pink];
export const modelNames = ['215M','268M','429M','537M','1.07B'];
export const batchLaw = (d:number) => .58 * d ** .571;
export const rateLaw = (n:number,d:number) => 1.79 * n ** (-.713) * d ** .307;
export const on = (b:Clock,key:string,frames=28) => b.fade(key,frames/60);
export const until = (b:Clock,key:string,frames=18) => ease((b.row.cues[key]-b.frame)/frames);
export const between = (b:Clock,start:string,end:string) =>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const logUnit = (v:number,lo:number,hi:number) => Math.log(v/lo)/Math.log(hi/lo);
export const point = (p:Plot,u:number,v:number):XY => [mix(p.left,p.right,u),mix(p.bottom,p.top,v)];

export function label(g:Stage,s:string,x:number,y:number,size:number,a:number,
    align:Text['align']='center',color:Color=P.white,role:Text['role']='formula') {
  const han=/\p{Script=Han}/u.test(s);
  g.text(s,x,y,size,role,{a,align,color,font:role==='source'?'serif':'math',
    rise:han?clamp(a):1});
}
export function anchor(g:Stage,s:string,x:number,y:number,a:number,align:Text['align']='left',size=30) {
  label(g,s,x,y,size,a,align,P.white,'anchor');
}
export function source(g:Stage,name:string,a:number,x=1718,y=842,color:Color=P.white) {
  label(g,name,x,y,18,a,'right',color,'source');
}
export function axes(g:Stage,p:Plot,a:number) {
  g.line([p.left,p.bottom,p.right,p.bottom],P.white,1.65,a,true,true);
  g.line([p.left,p.bottom,p.left,p.top],P.white,1.65,a,true,true);
}
export function xTick(g:Stage,x:number,y:number,s:string,a:number) {
  g.line([x,y,x,y+8],P.white,1.3,a);
  label(g,s,x,y+35,23,a);
}
export function yTick(g:Stage,x:number,y:number,s:string,a:number) {
  g.line([x-8,y,x,y],P.white,1.3,a);
  label(g,s,x-31,y,23,a,'right');
}
export function trace(g:Stage,at:(u:number)=>XY,t:number,color:Color,a:number,st=3.6,dashed=false) {
  if(t<=0||a<=0)return;
  const points:XY[]=Array.from({length:57},(_,i)=>at(t*i/56));
  g.path(points,color,st,a,true,dashed);
}
export function pathPart(g:Stage,points:XY[],t:number,color:Color,a:number,st:number,dashed=false) {
  if(t<=0||a<=0||points.length<2)return;
  if(t>=1){g.path(points,color,st,a,true,dashed);return;}
  const end=t*(points.length-1),i=Math.trunc(end);
  const [x,y]=points[i], [X,Y]=points[i+1];
  g.path([...points.slice(0,i+1),[mix(x,X,end-i),mix(y,Y,end-i)]],color,st,a,true,dashed);
}
export function roundCorners(points:XY[]):XY[] {
  const rounded:XY[]=[points[0]];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(const t of [.25,.75])rounded.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
  }
  rounded.push(points[points.length-1]);
  return rounded;
}
export function sample(g:Stage,x:number,y:number,r:number,c:Color,a:number) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,c,.9*a,true);
}
export function ring(g:Stage,x:number,y:number,r:number,color:Color,a:number,st=2) {
  trace(g,t=>[x+r*Math.cos(t*2*Math.PI),y+r*Math.sin(t*2*Math.PI)],1,color,a,st);
}
export function star(g:Stage,x:number,y:number,r:number,a:number) {
  const points:XY[]=Array.from({length:11},(_,i)=>{
    const angle=i*Math.PI/5-Math.PI/2, radius=i%2?r*.43:r;
    return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)];
  });
  // The coloured spokes keep the prediction legible over any loss contour.
  for(let i=0;i<10;i+=2)g.line([x,y,...points[i]],P.gold,r*.35,a,false,true);
  g.path(points,P.gold,2.7,a,true);
}
export function cross(g:Stage,x:number,y:number,r:number,a:number) {
  g.line([x-r,y-r,x+r,y+r],P.coral,5,a,false,true);
  g.line([x-r,y+r,x+r,y-r],P.coral,5,a,false,true);
}
export function power(g:Stage,base:string,exp:string,x:number,y:number,size:number,a:number,c:Color) {
  label(g,base,x,y,size,a,'left',c);
  // Typeset the exponent on its own baseline, including its decimal point.
  label(g,exp,x+size*.72+18,y-size*.48,size*.55,a,'left',c);
}
