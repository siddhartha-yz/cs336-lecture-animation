import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];
export const on = (b:Clock, cue:string, frames=24) => b.fade(cue, frames/60);
export const span = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const before = (b:Clock, next:string, frames=21) => ease((b.row.cues[next]-b.frame)/frames);
export const phase = (progress:number, from:number, to:number) => ease((progress-from)/(to-from));

export function ink(g:Stage, value:string, x:number, y:number, size:number, a=1,
    align:'left'|'center'|'right'='center', color:Color=P.white, role:TextRole='formula'){
  const chinese=/\p{Script=Han}/u.test(value);
  g.text(value,x,y,size,chinese?'anchor':role,{a,color,align,
    font:chinese||role==='source'?'serif':'math',rise:chinese?a:1});
}
export function cite(g:Stage, name:string, a:number){
  ink(g,name,1700,851,18,a,'right',P.white,'source');
}
export function axes(g:Stage, x:number, y:number, right:number, top:number, a:number){
  g.line([x,y,right,y],P.axis,1.6,a,true,true);
  g.line([x,y,x,top],P.axis,1.6,a,true,true);
}
export function curve(g:Stage, fn:(u:number)=>Point, color:Color, alpha:number,
    end=1, width=3, dashed=false, segments=50){
  if(alpha<=0||end<=0)return;
  const points:Point[]=[];
  for(let i=0;i<=segments;i++)points.push(fn(end*i/segments));
  g.path(points,color,width,alpha,true,dashed);
}
// Preserve every corner of a measured polyline. Only its last segment has a moving endpoint.
export function stroke(g:Stage, points:Point[], progress:number, color:Color, a:number, width=3, dashed=false){
  if(progress<=0||a<=0||points.length<2)return;
  if(progress>=1){g.path(points,color,width,a,true,dashed);return;}
  const stop=progress*(points.length-1);
  const part:Point[]=[points[0]];
  for(let i=1;i<points.length;i++){
    const u=clamp(stop-i+1);
    if(!u)break;
    part.push([mix(points[i-1][0],points[i][0],u),mix(points[i-1][1],points[i][1],u)]);
  }
  g.path(part,color,width,a,true,dashed);
}
export function ring(g:Stage,x:number,y:number,r:number,c:Color,a=1,width=2.5){
  curve(g,t=>[x+r*Math.cos(2*Math.PI*t),y+r*Math.sin(2*Math.PI*t)],c,a,1,width,false,48);
}
export function point(g:Stage,x:number,y:number,r:number,c:Color,a=1){
  g.dot(x,y,r,P.white,.92*a,true);
  g.dot(x,y,Math.max(.1,r-1.25),c,.91*a,true);
}
export function star(g:Stage,x:number,y:number,r:number,a:number){
  const pts:Point[]=[];
  for(let i=0;i<=10;i++){
    const angle=-Math.PI/2+i*Math.PI/5, radius=i%2?r*.46:r;
    pts.push([x+radius*Math.cos(angle),y+radius*Math.sin(angle)]);
  }
  g.path(pts,P.gold,3.2,a,true);
}
export function arrow(g:Stage,from:Point,to:Point,c:Color,a:number,width=3){
  g.line([...from,...to],c,width,a,true,true);
}
export function ruler(g:Stage,x:number,right:number,y:number,divisions:number,color:Color,a:number){
  g.line([x,y,right,y],color,2.1,a,false,true);
  for(let i=0;i<=divisions;i++){
    const dx=mix(x,right,i/divisions),h=i%2?9:16;
    g.line([dx,y,dx,y+h],color,1.7,a,false,true);
  }
}
