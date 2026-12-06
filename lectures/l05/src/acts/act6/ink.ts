import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock,Stage,clamp,ease,mix,P};
export type {Bounds};
export type Pt = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

export function math(g:Stage,s:string,x:number,y:number,size=36,color:string=P.white,
  a=1,align:Align='left') {
  g.text(s,x,y,size,'formula',{font:'math',color,a,align});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,size=30,
  a=1,align:Align='left',color:string=P.white) {
  g.text(g.bilingual?zh+' · '+en:en,x,y,size,'anchor',{font:'math',a,align,color});
}
export const on=(b:Clock,key:string,frames=20)=>b.fade(key,frames/60);
export const between=(b:Clock,from:string,to:string)=>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const phase=(b:Clock,from:string,frames:number,lag=0)=>
  ease((b.frame-b.row.cues[from]-lag)/frames);

// A mesh is a matrix, not a field of labels: draw each interior boundary just once.
export function mesh(g:Stage,[x,y,w,h]:Bounds,cols:number,rows:number,ink:string,a=1) {
  g.rect([x,y,w,h],ink,2,a,true);
  for(let i=1;i<cols;i++)g.line([x+i*w/cols,y,x+i*w/cols,y+h],ink,1.2,.53*a);
  for(let i=1;i<rows;i++)g.line([x,y+i*h/rows,x+w,y+i*h/rows],ink,1.2,.53*a);
}
export function filledCells(g:Stage,[x,y,w,h]:Bounds,cols:number,rows:number,
  fill:(r:number,c:number)=>[string,number],gap=3) {
  const dx=w/cols,dy=h/rows;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const [ink,a]=fill(r,c);
    if(a>0)g.data([x+c*dx+gap/2,y+r*dy+gap/2,dx-gap,dy-gap],ink,a);
  }
}
export function bracket(g:Stage,x1:number,x2:number,y:number,color:string,a=1){
  g.path([[x1,y-9],[x1,y],[x2,y],[x2,y-9]],color,2.2,a,true);
}
export function along(path:Pt[],u:number):Pt {
  const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let walk=clamp(u)*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){
    if(walk<=lengths[i]&&lengths[i]>0){
      const t=walk/lengths[i];
      return [mix(path[i][0],path[i+1][0],t),mix(path[i][1],path[i+1][1],t)];
    }
    walk-=lengths[i];
  }
  return path[path.length-1];
}
export function flight(g:Stage,path:Pt[],t:number,color:string,a=1,r=7){
  if(t<=0||t>=1)return;
  const [x,y]=along(path,t);
  g.dot(x,y,r,color,a*clamp(Math.min(t,1-t)*14),true);
}
// A numerically faithful fill, even when the last bar becomes only a few pixels.
export function bar(g:Stage,box:Bounds,v:number,color:string,a=1) {
  const [x,y,w,h]=box;
  g.rect(box,P.axis,1.5,a,true);
  if(v>0)g.data([x,y,w*clamp(v),h],color,a);
}
