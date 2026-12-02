// Coordinates are full-resolution. The shared Stage also feeds the native Skia renderer.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Scene = (g:Stage, b:Clock)=>void;
export type Pt = [number,number];
export type Align = 'left'|'center'|'right';

export const beat=(b:Clock,key:string,len=27,offset=0)=>ease((b.frame-b.row.cues[key]-offset)/len);
export const through=(b:Clock,from:string,to:string)=>ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export function label(g:Stage,s:string,x:number,y:number,sz=34,col:string=P.white,a=1,align:Align='center',
  role:TextRole='formula',rise=1) {
  g.text(s,x,y,sz,role,{align,color:col,a,font:role==='source'?'serif':role==='sample'?'mono':'math',rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,sz=34,col:string=P.white,a=1,align:Align='center') {
  label(g,g.bilingual?zh+' · '+en:en,x,y,sz,col,a,align,'anchor',clamp(a*1.6));
}
export function source(g:Stage,s:string,x:number,y:number,a=1) {
  label(g,s,x,y,20,P.white,a,'right','source');
}
// Use ordinary Latin glyphs for a focal formula's index rather than the monospace Unicode fallback.
export function indexed(g:Stage,base:string,sub:string,x:number,y:number,sz:number,col:string,a=1){
  label(g,base,x,y,sz,col,a,'right');
  label(g,sub,x+1,y+sz*.26,Math.max(20,sz*.55),col,a,'left');
}
export function aux(g:Stage,x:number,y:number,sz:number,col:string=P.white,a=1,prefix='') {
  label(g,prefix+'L',x,y,sz,col,a,'right');
  label(g,'aux',x+1,y+sz*.32,Math.max(20,sz*.46),col,a,'left');
}
export function seg(g:Stage,a:Pt,b:Pt,col:string=P.axis,w=2,alpha=1,arrow=false,dash=false) {
  g.line([...a,...b],col,w,alpha,arrow,true,dash);
}
export function line(g:Stage,pts:Pt[],col:string,w=3,a=1,dashed=false) {g.path(pts,col,w,a,true,dashed);}
export function solid(g:Stage,x:number,y:number,w:number,h:number,col:string,a=1) {
  if(w>.1&&h>.1)g.data([x,y,w,h],col,a);
}
export function node(g:Stage,x:number,y:number,w:number,h:number,s:string,col:string,a=1,sz=34) {
  g.glass([x,y,w,h],col,a);label(g,s,x+w/2,y+h/2,sz,P.white,a);
}
export function bracket(g:Stage,x:number,y:number,w:number,h:number,col:string,a=1) {
  line(g,[[x+16,y],[x,y],[x,y+h],[x+16,y+h]],col,2.5,a);
  line(g,[[x+w-16,y],[x+w,y],[x+w,y+h],[x+w-16,y+h]],col,2.5,a);
}
export function plot(n:number,fn:(u:number)=>Pt):Pt[]{return Array.from({length:n+1},(_,i)=>fn(i/n));}
export function arc(g:Stage,x:number,y:number,r:number,from:number,to:number,col:string,w=3,a=1) {
  if(a<=0||Math.abs(to-from)<.001)return;
  line(g,plot(Math.max(6,Math.ceil(Math.abs(to-from)*10)),t=>[x+r*Math.cos(mix(from,to,t)),y+r*Math.sin(mix(from,to,t))]),col,w,a);
}
export function along(pts:Pt[],u:number):Pt {
  const lens=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let d=clamp(u)*lens.reduce((a,v)=>a+v,0);
  for(let i=0;i<lens.length;i++){if(d<=lens[i]){const t=lens[i]?d/lens[i]:0;return [mix(pts[i][0],pts[i+1][0],t),mix(pts[i][1],pts[i+1][1],t)];}d-=lens[i];}
  return pts[pts.length-1];
}
export function flow(g:Stage,pts:Pt[],frame:number,period:number,col:string,a=1,count=2,r=5) {
  if(a<=0)return;
  for(let i=0;i<count;i++){const u=((frame/period+i/count)%1+1)%1;
    g.dot(...along(pts,u),r,col,a*clamp(u*12)*clamp((1-u)*12),true);}
}
// Handover lettering before the next label enters the same space.
export const until=(b:Clock,key:string,len=22)=>1-beat(b,key,len,-len);
export const EIGHT=[0,1,2,3,4,5,6,7];
export const expert=(i:number)=>'E'+'₁₂₃₄₅₆₇₈'[i];
export const expertColors=[P.cyan,P.gold,P.purple,P.green,P.orange,P.lightCyan,P.pink,P.blue];
