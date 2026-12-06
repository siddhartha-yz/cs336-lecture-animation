import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b:Clock, cue:string, frames=28) => b.fade(cue,frames/60);
export const travel = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const before = (b:Clock, cue:string, frames=22) => ease((b.row.cues[cue]-b.frame)/frames);

export function ink(g:Stage, value:string, x:number, y:number, size:number,
    a=1, color:Color=P.white, align:Align='center', role:TextRole='formula') {
  g.text(value,x,y,size,role,{a,color,align,font:role==='source'?'serif':'math'});
}
export function anchor(g:Stage, zh:string, en:string, x:number, y:number, size:number,
    a=1, align:Align='left', color:Color=P.white) {
  g.text(g.bilingual?zh+' · '+en:en,x,y,size,'anchor',{a,align,color,font:'math',rise:clamp(a)});
}
export function glass(g:Stage, box:Bounds, color:Color, a=1) {
  if(a<=0)return;
  // The shared painter applies its .38 glass coefficient to the fill alone.
  g.items.push({kind:'rect',box,fill:color,st:0,a:.5*a,material:'glass',main:true});
  g.rect(box,color,2,a,true);
}
export function tile(g:Stage, box:Bounds, color:Color, a=1) {
  if(box[2]>0 && box[3]>0)g.data(box,color,.87*a);
}
export function bracket(g:Stage, x:number, end:number, y:number, tooth:number, color:Color, a=1) {
  g.path([[x,y+tooth],[x,y],[end,y],[end,y+tooth]],color,1.8,a,true);
}
export function pin(g:Stage, x:number, y:number, color:Color, a=1, r=6) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,color,a*.89,true);
}

// End the pen stroke at the exact distance travelled, including bends in address buses.
export function wire(g:Stage, points:Point[], color:Color, progress=1, a=1, arrow=false, st=2.4) {
  if(a<=0||progress<=0)return;
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let remaining=clamp(progress)*lengths.reduce((v,n)=>v+n,0);
  const trace:Point[]=[points[0]];
  for(const [i,len] of lengths.entries()){
    const [x,y]=points[i], [X,Y]=points[i+1];
    if(remaining<len){
      trace.push([mix(x,X,remaining/len),mix(y,Y,remaining/len)]);
      break;
    }
    trace.push([X,Y]);
    remaining-=len;
  }
  g.path(trace,color,st,a,true);
  const [x,y]=trace.at(-1)!;
  if(arrow && trace.length>=2){
    const [px,py]=trace[trace.length-2], angle=Math.atan2(y-py,x-px);
    if(Math.hypot(x-px,y-py)>1)g.path([
      [x-10*Math.cos(angle-.51),y-10*Math.sin(angle-.51)],[x,y],
      [x-10*Math.cos(angle+.51),y-10*Math.sin(angle+.51)]],color,st,a,true);
  }
}

// Crop each slash to the reservation itself. The hatch never spills across an address boundary.
export function hatch(g:Stage, [x,y,w,h]:Bounds, color:Color, a:number, pitch=17) {
  if(a<=0 || w<=0)return;
  for(let offset=-h+pitch;offset<w;offset+=pitch){
    const left=Math.max(0,offset), right=Math.min(w,offset+h);
    if(right>left)g.line([x+left,y+h-(left-offset),x+right,y+h-(right-offset)],color,1.65,a);
  }
}
