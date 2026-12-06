import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b:Clock, cue:string, frames=18) => b.fade(cue, frames/60);
export const until = (b:Clock, cue:string, frames=24) => ease((b.row.cues[cue]-b.frame)/frames);
export const span = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const ramp = (value:number, start:number, duration:number) => ease((value-start)/duration);

export function ink(g:Stage, value:string, x:number, y:number, size:number, a=1,
    align:Align='center', color:Color=P.white, role:TextRole='anchor') {
  g.text(value,x,y,size,role,{a,align,color,font:role==='source'?'serif':'math',
    rise:/\p{Script=Han}/u.test(value)?clamp(a):1});
}

// The renderer multiplies a glass mark's alpha by .38. Ink and edge are independent
// so the 20% well can carry white type at full contrast throughout a focus change.
export function glass(g:Stage, box:Bounds, color:Color, a=1) {
  if(a<=0)return;
  g.items.push({kind:'rect',box,fill:color,st:0,a:a*.20/.38,material:'glass',main:true});
  g.rect(box,color,2,a,true);
}
export function tile(g:Stage, box:Bounds, color:Color, a=1) {
  if(box[2]>0 && box[3]>0)g.data(box,color,.87*a);
}
export function bead(g:Stage,x:number,y:number,r:number,color:Color,a=1) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,color,.90*a,true);
}
export function circle(g:Stage,x:number,y:number,r:number,color:Color,a=1,st=2) {
  if(a>0)g.items.push({kind:'arc',x,y,r,t:1,color,st,a,timer:false});
}
export function wire(g:Stage, points:Point[], color:Color, a=1, width=2.4, arrow=false) {
  g.path(points,color,width,a,true);
  if(!arrow)return;
  const [x,y]=points[points.length-1], [px,py]=points[points.length-2];
  const angle=Math.atan2(y-py,x-px);
  g.path([[x-10*Math.cos(angle-.48),y-10*Math.sin(angle-.48)],[x,y],
    [x-10*Math.cos(angle+.48),y-10*Math.sin(angle+.48)]],color,width,a,true);
}

// Travel by arclength, including on return bends. A packet is dark at both terminals.
export function packet(g:Stage, points:Point[], progress:number, color:Color, a=1, radius=6) {
  const opacity=a*ramp(progress,0,.065)*ramp(1-progress,0,.065);
  if(opacity<=0)return;
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left=progress*lengths.reduce((sum,length)=>sum+length,0);
  for(let i=0;i<lengths.length;i++){
    if(left<=lengths[i] || i===lengths.length-1){
      const u=lengths[i]?clamp(left/lengths[i]):0;
      bead(g,mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u),radius,color,opacity);
      return;
    }
    left-=lengths[i];
  }
}
export function caliper(g:Stage,x0:number,x1:number,y:number,color:Color,a=1,depth=12) {
  g.line([x0,y,x1,y],color,2.2,a,false,true);
  for(const x of [x0,x1])g.line([x,y-depth,x,y+depth],color,2.2,a,false,true);
}
export function ruler(g:Stage,x0:number,x1:number,y:number,divisions:number,a=1) {
  g.line([x0,y,x1,y],P.axis,1.6,a,false,true);
  for(let i=0;i<=divisions;i++){
    const x=mix(x0,x1,i/divisions);
    g.line([x,y,x,y+(i%5===0?12:6)],P.axis,1.4,a);
  }
}
