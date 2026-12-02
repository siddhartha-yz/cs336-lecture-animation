// Frame-local drawing primitives for the four instruments in this act.
// Positions are in the shared 1920 × 1080 stage; captions belong to Film.
import {Stage, Clock, ease, mix, clamp, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Stage, Clock, P, clamp, ease, mix};
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';
export type Scene = (g:Stage,b:Clock)=>void;
export function F(b:Clock,key:string,length=28,offset=0) {
  const start=b.row.cues[key];
  if(start===undefined)throw Error(b.row.id+': unknown cue '+key);
  return ease((b.frame-start-offset)/length);
}
export function txt(g:Stage, value:string, x:number, y:number, size=30, color:string=P.white,
  a=1, align:Align='center', role:TextRole='formula', rise=1) {
  g.text(value,x,y,size,role,{color,a,align,font:'math',rise});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size=30,
  a=1, align:Align='left', color:string=P.white,rise=1) {
  txt(g,g.bilingual ? zh+' · '+en : en,x,y,size,color,a,align,'anchor',rise);
}
export function weight(g:Stage,sub:string,x:number,y:number,a=1) {
  txt(g,'W',x-6,y,35,P.white,a);txt(g,sub,x+16,y+11,21,P.white,a);
}
export function credit(g:Stage,value:string,x:number,y:number,a=1,color:string=P.gloss) {
  g.text(value,x,y,20,'source',{font:'serif',color,align:'right',a});
}
export function block(g:Stage,box:Bounds,value:string,color:string,a=1,size=31) {
  g.glass(box,color,a);
  txt(g,value,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a);
}
export function bar(g:Stage,x:number,y:number,w:number,h:number,color:string,a=1) {
  if(w>.35 && h>.35)g.data([x,y,w,h],color,.88*a);
}
export function ring(g:Stage,x:number,y:number,r:number,color:string,a=1,st=2,main=false) {
  const pts:Point[]=Array.from({length:73},(_,i)=>[x+r*Math.cos(i*Math.PI/36),y+r*Math.sin(i*Math.PI/36)]);
  g.path(pts,color,st,a,main);
}
export function trace(g:Stage,pts:Point[],t:number,col:string,st=3,a=1,tip=0) {
  if(t<=0||a<=0)return;
  const lens=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left=clamp(t)*lens.reduce((u,v)=>u+v,0);
  const drawn:Point[]=[pts[0]];
  for(let i=0;i<lens.length;i++){
    const f=lens[i]?Math.min(1,left/lens[i]):1;
    drawn.push([mix(pts[i][0],pts[i+1][0],f),mix(pts[i][1],pts[i+1][1],f)]);
    if(left<=lens[i])break;
    left-=lens[i];
  }
  g.path(drawn,col,st,a,true);
  const [x,y]=drawn[drawn.length-1];if(tip)g.dot(x,y,tip,col,a,true);
}
export function bracket(g:Stage,x:number,x2:number,y:number,depth:number,color:string,a=1) {
  g.path([[x,y+depth],[x,y],[x2,y],[x2,y+depth]],color,1.8,a,true);
}
// One tensor tile; dividers share one edge, never a stack of outlined cells.
export function tile(g:Stage,x:number,y:number,w:number,h:number,cols:number,rows:number,
  color:string,a=1,glass=false) {
  if(a<=0)return;
  if(glass)g.glass([x,y,w,h],color,a); else bar(g,x,y,w,h,color,a);
  for(let i=1;i<cols;i++)g.line([x+w*i/cols,y,x+w*i/cols,y+h],glass?color:P.white,1,a*(glass?.52:.64));
  for(let j=1;j<rows;j++)g.line([x,y+h*j/rows,x+w,y+h*j/rows],glass?color:P.white,1,a*(glass?.52:.64));
}
export function plus(g:Stage,x:number,y:number,a=1) {
  g.dot(x,y,18,P.bg,a);ring(g,x,y,18,P.white,a,2.6);
  g.line([x-8,y,x+8,y],P.white,2.6,a);g.line([x,y-8,x,y+8],P.white,2.6,a);
}
