// All distances are in the unscaled 1920 × 1080 stage. The cut owns the
// spoken word frames; the short ramps below describe travel, not a second clock.
import {clamp, ease, mix, type Bounds, type Clock, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {P, clamp, ease, mix};
export type {Bounds, Clock, Stage};
export type Painter = (g:Stage,b:Clock)=>void;
export type XY = [number,number];
type Align = 'left'|'center'|'right';

export const on=(b:Clock,cue:string,d=20,delay=0)=>ease((b.frame-b.row.cues[cue]-delay)/d);
export const span=(b:Clock,first:string,last:string)=>clamp((b.frame-b.row.cues[first])/(b.row.cues[last]-b.row.cues[first]));
export const context=(u:number)=>mix(.18,1,clamp(u));
export function formula(g:Stage,s:string,x:number,y:number,z=35,c:string=P.white,a=1,align:Align='center'){
  g.text(s,x,y,z,'formula',{font:'math',color:c,a,align});
}
export function code(g:Stage,s:string,x:number,y:number,z=26,c:string=P.white,a=1,align:Align='left'){
  g.text(s,x,y,z,'sample',{font:'mono',color:c,a,align});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,z=34,c:string=P.white,a=1,align:Align='left'){
  g.text(g.bilingual?zh+' · '+en:zh,x,y,z,'anchor',{font:'math',color:c,a,align,rise:ease(a*1.7)});
}
export function line(g:Stage,x:number,y:number,X:number,Y:number,c:string=P.axis,a=1,w=2,arrow=false){
  g.line([x,y,X,Y],c,w,a,arrow,true);
}
export function wire(g:Stage,p:XY[],c:string,a=1,w=2,dash=false){
  g.path(p,c,w,a,true,dash);
}
export function bracket(g:Stage,x:number,X:number,y:number,depth:number,c:string,a=1){
  wire(g,[[x,y-depth],[x,y],[X,y],[X,y-depth]],c,a);
}
// A dense matrix is one filled surface with a countable lattice. Drawing
// active subrectangles with the same primitive preserves the row/column scale.
export function grid(g:Stage,box:Bounds,cols:number,rows:number,c:string,a=1){
  if(a<=0)return;
  const [x,y,w,h]=box;
  g.data(box,c,a);
  for(let i=1;i<cols;i++)g.line([x+w*i/cols,y,x+w*i/cols,y+h],P.white,1.15,a*.85);
  for(let j=1;j<rows;j++)g.line([x,y+h*j/rows,x+w,y+h*j/rows],P.white,1.15,a*.85);
}
export function slab(g:Stage,x:number,y:number,w:number,h:number,s:string,c:string,a=1,z=28){
  g.glass([x,y,w,h],c,a);
  code(g,s,x+w/2,y+h/2,z,P.white,a,'center');
}
export function pointOn(path:XY[],t:number):XY{
  const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let left=clamp(t)*lengths.reduce((s,v)=>s+v,0);
  for(const [i,d] of lengths.entries()){
    if(left<=d && d>0)return [mix(path[i][0],path[i+1][0],left/d),mix(path[i][1],path[i+1][1],left/d)];
    left-=d;
  }
  return path[path.length-1];
}
export function packet(g:Stage,path:XY[],t:number,c:string,a=1,size=11){
  if(t<=0||t>=1||a<=0)return;
  const [x,y]=pointOn(path,ease(t));
  g.data([x-size/2,y-size/2,size,size],c,a);
}
