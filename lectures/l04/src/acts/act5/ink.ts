// Act-local drawing vocabulary. Coordinates are film pixels; times are cue-local frames.
import {Clock,Stage,clamp,ease,mix,type Bounds,type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock,Stage,P,clamp,ease,mix};
export type {Bounds};
export type Scene=(g:Stage,b:Clock)=>void;
export type Pt=[number,number];
type Align='left'|'center'|'right';
export const tau=2*Math.PI;

export function beat(b:Clock,key:string,duration=30,offset=0){
  const t=b.row.cues[key];
  if(t===undefined)throw Error(b.row.id+' missing cue '+key);
  return ease((b.frame-t-offset)/duration);
}
// When two labels occupy one lane, clear the departing letters before setting the new type.
export const outgoing=(t:number)=>1-ease(t/.48);
export const incoming=(t:number)=>ease((t-.52)/.48);
export const phase=(b:Clock,key:string,period:number,offset=0)=>((Math.max(0,b.frame-b.row.cues[key])/period+offset)%1);
export const blendBox=(a:Bounds,b:Bounds,t:number):Bounds=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
export function txt(g:Stage,s:string,x:number,y:number,size:number,col:string=P.white,a=1,align:Align='center',role:TextRole='formula',rise=1){
  g.text(s,x,y,size,role,{font:role==='source'?'serif':'math',color:col,align,a,rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=38,col:string=P.white,a=1,align:Align='left',rise=1){
  txt(g,g.bilingual?zh+' · '+en:en,x,y,size,col,a,align,'anchor',rise);
}
export function solid(g:Stage,x:number,y:number,w:number,h:number,col:string,a=1){
  if(w>.1&&h>.1)g.data([x,y,w,h],col,a);
}
export function line(g:Stage,x:number,y:number,X:number,Y:number,col:string=P.axis,st=2,a=1,main=true){
  g.line([x,y,X,Y],col,st,a,false,main);
}
export function path(g:Stage,pts:Pt[],col:string,st:number,a=1){
  g.path(pts,col,st,a,true);
}
// The same polyline positions both the conductor and its travelling signal.
export function along(pts:Pt[],t:number):Pt{
  const seg=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let d=clamp(t)*seg.reduce((sum,v)=>sum+v,0);
  for(let i=0;i<seg.length;i++){
    if(d<=seg[i]||i===seg.length-1){
      const u=seg[i]?clamp(d/seg[i]):1;
      return [mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)];
    }
    d-=seg[i];
  }
  return pts[0];
}
export function signal(g:Stage,pts:Pt[],t:number,col:string,a=1,r=7){
  // Fade in/out before the port: no dot is sliced in half by a border.
  const w=ease(t/.08)*ease((1-t)/.08)*a;
  g.dot(...along(pts,t),r,col,w,true);
}
export function hbrace(g:Stage,x:number,X:number,y:number,lip:number,col:string,a=1){
  path(g,[[x,y+lip],[x,y],[X,y],[X,y+lip]],col,2.3,a);
}
export function ffnWidth(g:Stage,x:number,y:number,a:number){
  txt(g,'d',x-5,y,39,P.white,a);
  txt(g,'ff',x+14,y+12,21,P.white,a);
}
export const focus=(v:number)=>mix(.20,1,v);
