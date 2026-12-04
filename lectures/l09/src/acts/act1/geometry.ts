import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type XY = [number, number];
export type Graph = {left:number; right:number; top:number; bottom:number};
export type Color = (typeof P)[keyof typeof P];

export const appear = (b:Clock, cue:string, frames=24) => b.fade(cue, frames/60);
export const travel = (b:Clock, first:string, last:string) =>
  ease((b.frame-b.row.cues[first])/(b.row.cues[last]-b.row.cues[first]));
// A replacement caption has its own entrance; its predecessor clears the same footprint first.
export const retire = (b:Clock, cue:string, frames=19) => ease((b.row.cues[cue]-b.frame)/frames);

export function text(g:Stage, value:string, x:number, y:number, size:number, a=1,
    align:'left'|'center'|'right'='center', color:Color=P.white, role:TextRole='anchor') {
  g.text(value,x,y,size,role,{a,align,color,font:role==='source'?'serif':'math',
    rise:/\p{Script=Han}/u.test(value)?clamp(a):1});
}
export function source(g:Stage, value:string, a:number) {
  text(g,value,1718,845,18,a,'right',P.white,'source');
}
export function glass(g:Stage, box:Bounds, color:Color, a=1) {
  if(a<=0)return;
  g.items.push({kind:'rect',box,fill:color,st:0,a:a*.36/.38,main:true,material:'glass'});
  g.rect(box,color,2,a,true);
}
export function sample(g:Stage, x:number, y:number, color:Color, a=1, radius=7) {
  g.dot(x,y,radius,P.white,a,true);
  g.dot(x,y,radius-1.25,color,.91*a,true);
}
export function ring(g:Stage, x:number, y:number, r:number, color:Color, a=1, st=2.7) {
  const points:XY[]=[];
  for(let i=0;i<=48;i++){
    const angle=2*Math.PI*i/48;
    points.push([x+r*Math.cos(angle),y+r*Math.sin(angle)]);
  }
  g.path(points,color,st,a,true);
}
export function axes(g:Stage, box:Graph, a=1) {
  const {left,right,top,bottom}=box;
  g.line([left,bottom,right,bottom],P.axis,1.7,a,true,true);
  g.line([left,bottom,left,top],P.axis,1.7,a,true,true);
}
export function trace(g:Stage, at:(t:number)=>XY, color:Color, a=1, from=0, to=1, st=3.7, dashed=false) {
  if(a<=0||to<=from)return;
  const points:XY[]=[];
  for(let i=0;i<=64;i++)points.push(at(mix(from,to,i/64)));
  g.path(points,color,st,a,true,dashed);
}
// Shape-preserving cubic interpolation. Each published knot is retained, including local reversals.
export function interpolateSamples(points:readonly XY[]) {
  const slopes=points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]));
  const tangent=points.map((_,i)=>{
    if(!i)return slopes[0];
    if(i===slopes.length)return slopes[i-1];
    const a=slopes[i-1], b=slopes[i];
    return a*b<=0?0:2*a*b/(a+b);
  });
  return (x:number)=>{
    let i=0;
    while(i+2<points.length && x>points[i+1][0])i++;
    const [l,v]=points[i],[r,w]=points[i+1],h=r-l,t=clamp((x-l)/h),u=1-t;
    return u*u*(1+2*t)*v+t*t*(3-2*t)*w+h*t*u*(u*tangent[i]-t*tangent[i+1]);
  };
}
export function band(g:Stage,x0:number,x1:number,upper:(t:number)=>number,
    lower:(t:number)=>number,color:Color,a:number) {
  if(a<=0)return;
  // Abutting translucent strips describe a filled region without strokes or a hidden grid.
  const segments=112, dx=(x1-x0)/segments;
  for(let i=0;i<segments;i++){
    const t=(i+.5)/segments,y=upper(t);
    g.items.push({kind:'rect',box:[x0+dx*i,y,dx,Math.max(0,lower(t)-y)],
      fill:color,st:0,a,main:true});
  }
}
