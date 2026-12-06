// All distances are in the 1920 × 1080 composition's coordinate system.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export type Painter = (g:Stage,b:Clock)=>void;
export const cue = (b:Clock,key:string,span=40)=>b.fade(key,span/60);
export const phase = (f:number,period:number,offset=0)=>(f/period+offset)%1;
export const edge = (u:number)=>ease(u/.10)*ease((1-u)/.10);

export function label(g:Stage,value:string,x:number,y:number,size=28,color:string=P.white,
    a=1,role:TextRole='anchor',align:'left'|'center'|'right'='center'){
  g.text(value,x,y,size,role,{color,a,align,font:role==='source'?'serif':'math'});
}
export function source(g:Stage,name:string,x=1698,y=802,color:string=P.gloss,a=1){
  label(g,name,x,y,20,color,a,'source','right');
}
export function tile(g:Stage,x:number,y:number,w:number,h:number,color:string,a=1){
  g.data([x-w/2,y-h/2,w,h],color,a);
}
export function plaque(g:Stage,x:number,y:number,w:number,h:number,s:string,c:string,a=1,size=27){
  g.glass([x-w/2,y-h/2,w,h],c,a);
  label(g,s,x,y,size,P.white,a,'sample');
}
// The pulse follows wire length, including bends. Its ends vanish inside the ports.
export function wire(g:Stage,points:Point[],color:string,frame:number,a=1,period=148,offset=0){
  g.path(points,color,2.5,.60*a,true);
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  const u=phase(frame,period,offset);
  let d=lengths.reduce((sum,n)=>sum+n,0)*u;
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i] && lengths[i]>0){
      const t=d/lengths[i],x=mix(points[i][0],points[i+1][0],t),y=mix(points[i][1],points[i+1][1],t);
      g.dot(x,y,6,color,a*edge(u));g.dot(x,y,2.4,P.white,a*edge(u));return;
    }
    d-=lengths[i];
  }
}
export function typeLines(g:Stage,x:number,y:number,widths:number[],pitch:number,color:string,a=1){
  widths.forEach((w,i)=>g.line([x,y+i*pitch,x+w,y+i*pitch],color,4,a,false,true));
}
export function lattice(g:Stage,x:number,y:number,w:number,h:number,cols:number,rows:number,color:string,a=1){
  g.rect([x,y,w,h],color,2,a,true);
  for(let c=1;c<cols;c++) g.line([x+w*c/cols,y,x+w*c/cols,y+h],color,1.5,a);
  for(let r=1;r<rows;r++) g.line([x,y+h*r/rows,x+w,y+h*r/rows],color,1.5,a);
}
export function mesh(g:Stage,x:number,y:number,w:number,h:number,color:string,a=1){
  // A woven diagonal screen, clipped analytically to its frame.
  for(const sign of [-1,1]){
    for(let i=-h;i<w;i+=32){
      const l=Math.max(0,i),r=Math.min(w,i+h);
      const y1=sign===1?l-i:h-l+i,y2=sign===1?r-i:h-r+i;
      g.line([x+l,y+y1,x+r,y+y2],color,1.5,a*.8);
    }
  }
  g.rect([x,y,w,h],color,3,a,true);
}
