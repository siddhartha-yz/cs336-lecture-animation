// Positions are in the common 1920 × 1080 lecture stage.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type XY = [number, number];
export type Draw = (g:Stage, b:Clock) => void;
export const on = (b:Clock, cue:string, frames=48) => b.fade(cue,frames/60);

export function text(g:Stage,s:string,x:number,y:number,size=28,color:string=P.white,
    a=1,role:TextRole='sample'){
  g.text(s,x,y,size,role,{color,a,font:'math'});
}
export function anchor(g:Stage,s:string,x:number,y:number,size=22,color:string=P.white){
  text(g,s,x,y,size,color,1,'anchor');
}
export function cell(g:Stage,x:number,y:number,w:number,h:number,s:string,c:string,size=28,a=1){
  g.glass([x-w/2,y-h/2,w,h],c,a);
  text(g,s,x,y,size,P.white,a);
}
export function arrow(g:Stage,points:XY[],c:string,a=1,st=3){
  g.path(points,c,st,a,true);
  const [x,y]=points[points.length-1], [px,py]=points[points.length-2];
  const d=Math.atan2(y-py,x-px);
  g.path([[x-13*Math.cos(d-.48),y-13*Math.sin(d-.48)],[x,y],
    [x-13*Math.cos(d+.48),y-13*Math.sin(d+.48)]],c,st,a);
}
// Follow each corner at constant path speed. A packet fades into its receiving port.
export function packet(g:Stage,path:XY[],u:number,c:string,r=7){
  const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let d=clamp(u)*lengths.reduce((a,v)=>a+v,0);
  const a=ease(u/.10)*ease((1-u)/.10);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1){
      const t=clamp(d/(lengths[i]||1)), x=mix(path[i][0],path[i+1][0],t), y=mix(path[i][1],path[i+1][1],t);
      g.dot(x,y,r+2,P.white,a,true); g.dot(x,y,r,c,a,true);
      return;
    }
    d-=lengths[i];
  }
}
export function gear(g:Stage,x:number,y:number,r:number,angle:number,color:string,a=1){
  const teeth=12, points:XY[]=[];
  for(let i=0;i<teeth;i++)for(const [phase,k] of [[0,.82],[.18,1],[.53,1],[.71,.82]]){
    const t=(i+phase)*2*Math.PI/teeth+angle;
    points.push([x+r*k*Math.cos(t),y+r*k*Math.sin(t)]);
  }
  g.path([...points,points[0]],color,4,a,true);
  for(let i=0;i<3;i++){
    const t=angle+i*2*Math.PI/3;
    g.line([x,y,x+.62*r*Math.cos(t),y+.62*r*Math.sin(t)],color,5,a);
  }
  g.dot(x,y,r*.19,P.white,a,true);g.dot(x,y,r*.12,color,a,true);
}
export function axes(g:Stage,x:number,y:number,w:number,h:number){
  for(let i=1;i<=3;i++)g.line([x,y-h*i/3,x+w,y-h*i/3],P.axis,1,.42,false,false,true);
  g.path([[x,y-h-9],[x,y],[x+w+8,y]],P.gloss,2,1,true);
}
// Normalized trend drawings have no invented numeric scale.
export function trace(g:Stage,x:number,y:number,w:number,h:number,fn:(t:number)=>number,
    t:number,c:string,a=1){
  const points:XY[]=Array.from({length:41},(_,i)=>{
    const p=t*i/40;
    return [x+w*p,y-h*fn(p)];
  });
  g.path(points,c,4,a,true);
  g.dot(...points[40],6,c,a,true);
}
