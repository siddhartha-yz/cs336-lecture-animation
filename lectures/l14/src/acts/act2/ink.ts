// Shared drafting primitives in stage pixels. The renderer supplies the data
// and glass materials; opacity here controls the reveal of the whole mark.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, ease, mix, P};
export type XY = [number, number];

export function label(g:Stage, value:string, x:number, y:number, size=30,
  color:string=P.white, a=1, role:TextRole='anchor', align:'left'|'center'|'right'='center'){
  g.text(value,x,y,size,role,{a,color,align,font:'math'});
}
export function source(g:Stage,value:string){
  g.text(value,1712,824,18,'source',{color:P.gloss,align:'right',font:'serif'});
}
export const on=(b:Clock,cue:string,duration=48)=>b.fade(cue,duration/60);
export const between=(b:Clock,start:string,end:string)=>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));

export function ring(g:Stage,x:number,y:number,r:number,color:string,a=1,width=2){
  const points:XY[]=Array.from({length:73},(_,i)=>{
    const theta=i*Math.PI/36;
    return [x+r*Math.cos(theta),y+r*Math.sin(theta)];
  });
  g.path(points,color,width,a,true);
}
export function port(g:Stage,x:number,y:number,color:string,a=1){
  g.dot(x,y,7,color,a,true);
  g.dot(x,y,2.8,P.white,a);
}
// Distance-based interpolation avoids speed jumps where a route bends.
export function route(g:Stage,points:XY[],color:string,frame:number,period:number,a=1){
  g.path(points,color,2,.65*a,true);
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  const t=((frame%period)+period)%period/period;
  const opacity=clamp(t/.1)*clamp((1-t)/.1)*a;
  let d=t*lengths.reduce((sum,n)=>sum+n,0);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]&&lengths[i]>0){
      const u=d/lengths[i];
      port(g,mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u),color,opacity);
      return;
    }
    d-=lengths[i];
  }
}
export function sheet(g:Stage,x:number,y:number,w:number,h:number,color:string,a=1){
  g.glass([x,y,w,h],color,a);
  for(let i=0;i<3;i++){
    g.data([x+w*.16,y+h*(.20+i*.23),w*[.68,.46,.57][i],h*.09],color,a);
  }
}
