import {Clock, Stage, clamp, ease, mix, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = typeof P[keyof typeof P];

export const on = (b:Clock, cue:string, frames=30) => b.fade(cue,frames/60);
export const until = (b:Clock, cue:string, frames=18) => ease((b.row.cues[cue]-b.frame)/frames);
export const travel = (b:Clock, start:string, end:string) =>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const phase = (b:Clock, cue:string, period:number, offset=0) =>
  (Math.max(0,b.frame-b.row.cues[cue])/period+offset)%1;

export function ink(g:Stage, value:string, x:number, y:number, size:number, a=1,
    align:Text['align']='center', color:Ink=P.white, role:TextRole='anchor', font:Text['font']='math') {
  g.text(value,x,y,size,role,{align,color,a,font,rise:/\p{Script=Han}/u.test(value)?clamp(a):1});
}
export function source(g:Stage, value:string, a:number) {
  ink(g,value,1740,855,19,a,'right',P.white,'source','serif');
}

// Only one legend occupies this reading position at a time. Its baseline stays
// fixed while the incoming Chinese characters rise onto it at the spoken word.
export function legends(g:Stage,b:Clock,entries:readonly (readonly [string,string])[],x=174,y=818,size=31) {
  entries.forEach(([cue,label],i)=>{
    const next=entries[i+1];
    ink(g,label,x,y,size,on(b,cue,22)*(next?until(b,next[0]):1),'left');
  });
}

export function bracket(g:Stage, left:number, right:number, y:number, a:number, depth=13) {
  g.path([[left,y-depth],[left,y],[right,y],[right,y-depth]],P.gold,2.7,a,true);
}

// Distances, including bends, are measured along the route. The cursor does not
// speed up on short segments or teleport at the wrap of a repeating transfer.
export function route(points:Point[], t:number) {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let remaining=clamp(t)*lengths.reduce((a,b)=>a+b,0);
  const visible:Point[]=[points[0]];
  for(let i=0;i<lengths.length;i++){
    const [x,y]=points[i], [x1,y1]=points[i+1];
    if(remaining<=lengths[i]||i===lengths.length-1){
      const u=lengths[i]?clamp(remaining/lengths[i]):0;
      visible.push([mix(x,x1,u),mix(y,y1,u)]);break;
    }
    visible.push(points[i+1]);remaining-=lengths[i];
  }
  return visible;
}
export function drawRoute(g:Stage, points:Point[], t:number, color:Ink, a:number, width=3) {
  if(a>0&&t>0)g.path(route(points,t),color,width,a,true);
}
export function packet(g:Stage, points:Point[], t:number, color:Ink, a:number, r=7) {
  const visible=a*ease(t/.09)*ease((1-t)/.09);
  if(visible<=0)return;
  const [x,y]=route(points,t).at(-1)!;
  g.dot(x,y,r,P.white,visible,true);
  g.dot(x,y,r-1.3,color,visible,true);
}

// The shackle closes into the body; its keyhole is cut from the lit metal.
export function lock(g:Stage,x:number,y:number,s:number,color:Ink,a:number,closed=1) {
  const cy=y-12*s-mix(10,0,closed),shackle:Point[]=[[x-19*s,y]];
  for(let i=0;i<=20;i++){
    const angle=Math.PI+i*Math.PI/20;
    shackle.push([x+19*s*Math.cos(angle),cy+22*s*Math.sin(angle)]);
  }
  shackle.push([x+19*s,cy+13*s]);
  g.path(shackle,color,4*s,a,true);
  g.data([x-31*s,y,62*s,42*s],color,.88*a);
  g.dot(x,y+15*s,5*s,P.bg,a);
  g.line([x,y+17*s,x,y+28*s],P.bg,3.4*s,a);
}
