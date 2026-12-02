// All dimensions are in the shared 1920 × 1080 stage. The bottom 190 px belong to Film.
import {Stage, Clock, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Stage, Clock, P, clamp, ease, mix};
export type Scene = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
export type XY = [number, number];
export const L = 'left', R = 'right', C = 'center';
export function at(b:Clock, cue:string, frames=26, delay=0) {
  const start=b.row.cues[cue];
  if(start===undefined)throw Error(b.row.id+': missing timed action '+cue);
  return ease((b.frame-start-delay+1)/frames);
}
export function text(g:Stage, value:string, x:number, y:number, size:number, col:string=P.white,
  a=1, align:Align=C, font:'math'|'serif'|'mono'='math', role:TextRole='formula') {
  g.text(value,x,y,size,role,{color:col,a,align,font});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size:number, col:string=P.white,
  a=1, align:Align=L, rise=1) {
  g.text(g.bilingual ? zh+' · '+en : en,x,y,size,'anchor',{font:'math',color:col,a,align,rise});
}
export function code(g:Stage, v:string,x:number,y:number,size:number,col:string=P.white,a=1,align:Align=C) {
  text(g,v,x,y,size,col,a,align,'mono','sample');
}
export function solid(g:Stage, box:Bounds, color:string, a=1) {
  if (box[2]>.3 && box[3]>.3) g.data(box,color,.88*a);
}
export function line(g:Stage,x:number,y:number,X:number,Y:number,col:string=P.axis,a=1,st=1.6,arrow=false,main=false) {
  g.line([x,y,X,Y],col,st,a,arrow,main);
}
export function bracket(g:Stage,x:number,X:number,y:number,d:number,col:string,a=1) {
  g.path([[x,y+d],[x,y],[X,y],[X,y+d]],col,2,a,true);
}
export function tile(g:Stage,x:number,y:number,s:number,n:number,col:string,a=1) {
  solid(g,[x,y,s,s],col,a);
  for(let j=1;j<n;j++){
    line(g,x+s*j/n,y,x+s*j/n,y+s,P.white,.8*a,1.4);
    line(g,x,y+s*j/n,x+s,y+s*j/n,P.white,.8*a,1.4);
  }
}
export function circle(g:Stage,x:number,y:number,r:number,col:string,a=1,st=1.5) {
  const pts:XY[]=Array.from({length:97},(_,j)=>[x+r*Math.cos(j*Math.PI/48),y+r*Math.sin(j*Math.PI/48)]);
  g.path(pts,col,st,a,true);
}
export function packet(g:Stage,x:number,y:number,X:number,Y:number,t:number,col:string,a=1,r=5) {
  if(t>0&&t<1)g.dot(mix(x,X,t),mix(y,Y,t),r,col,a*Math.min(1,t*9,(1-t)*9),true);
}
export function phase(f:number,period:number) {return ((f%period)+period)%period/period;}
