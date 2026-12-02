import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Pt = [number, number];
export type Painter = (g:Stage,b:Clock)=>void;
export const beat = (b:Clock,key:string,duration=18) => b.fade(key,duration/60);
export const travel = (b:Clock,start:string,end:string) =>
  clamp((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const ramp = (f:number,start:number,len:number) => ease((f-start)/len);
// Same-space replacements leave two clear frame intervals between fades.
// Keep these authored windows out of the scene's hardSwitches: an automatic
// dissolve would reintroduce outgoing marks after they have cleared.
export function swapAt(b:Clock,cue:string,outFrames:number,inFrames:number){
  const start=b.row.cues[cue];
  return [1-ramp(b.frame,start,outFrames),ramp(b.frame,start+outFrames+2,inFrames)] as const;
}
export const cycle = (frame:number,period:number) => ((frame%period)+period)%period/period;
export const light = (t:number) => Math.sin(Math.PI*clamp(t))**2;
export function text(g:Stage,s:string,x:number,y:number,size:number,ink:string=P.white,
  a=1,align:'left'|'center'|'right'='center',role:TextRole='anchor'){
  g.text(s,x,y,size,role,{color:ink,a,align,font:'math',rise:/\p{Script=Han}/u.test(s)?Math.min(1,a*4):1});
}
export function formula(g:Stage,s:string,x:number,y:number,size:number,a=1,ink:string=P.white){
  text(g,s,x,y,size,ink,a,'center','formula');
}
// draw.ts applies .38 to a glass fill. Keep the requested transmittance
// and the two-pixel rim independent for the two opening instruments.
export function glass(g:Stage,box:Bounds,ink:string,a:number,fill=.38){
  if(a<=0)return;
  g.items.push({kind:'rect',box,fill:ink,st:0,a:a*fill/.38,main:true,material:'glass'});
  g.rect(box,ink,2,a,true);
}
export function block(g:Stage,x:number,y:number,w:number,h:number,ink:string,s:string,size=27,a=1,fill=.38){
  const box:Bounds=[x-w/2,y-h/2,w,h];
  if(fill===.38)g.glass(box,ink,a);else glass(g,box,ink,a,fill);
  text(g,s,x,y,size,P.white,a);
}
// A small open junction, not a filled disc obscuring the branch it joins.
export function plus(g:Stage,x:number,y:number,color:string,a=1,r=14){
  g.items.push({kind:'arc',x,y,r,t:1,st:2,color,a,timer:false});
  g.line([x-r*.46,y,x+r*.46,y],color,2,a);
  g.line([x,y-r*.46,x,y+r*.46],color,2,a);
}
export function pointAt(points:Pt[],t:number):Pt {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left=clamp(t)*lengths.reduce((u,v)=>u+v,0);
  for(let i=0;i<lengths.length;i++){
    if(left<=lengths[i]||i===lengths.length-1){
      const u=lengths[i]?left/lengths[i]:0;
      return [mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u)];
    }
    left-=lengths[i];
  }
  return points[0];
}
export function packet(g:Stage,path:Pt[],t:number,color:string,a=1,r=6){
  if(a<=0)return;
  const [x,y]=pointAt(path,t);
  g.dot(x,y,r+4,color,.17*a);g.dot(x,y,r,color,a);g.dot(x,y,r*.38,P.white,a);
}
// Curve samples here are evenly spaced in their independent variable (time,
// depth or horizontal distance). Reveal up to a fractional sample, not an index jump.
export function sweep(g:Stage,points:Pt[],progress:number,color:string,st:number,a=1,dashed=false,tip=0){
  if(a<=0||progress<=0)return;
  const u=clamp(progress)*(points.length-1),i=Math.floor(u),p=points.slice(0,i+1);
  if(i<points.length-1)p.push([mix(points[i][0],points[i+1][0],u-i),mix(points[i][1],points[i+1][1],u-i)]);
  g.path(p,color,st,a,true,dashed);
  if(tip){const [x,y]=p[p.length-1];g.dot(x,y,tip,color,a,true);}
}
export function samples(n:number,fn:(u:number,i:number)=>Pt):Pt[]{
  return Array.from({length:n},(_,i)=>fn(i/(n-1),i));
}

// Local handoffs keep real shared objects; retire only the old annotations.
export const tail = (b:Clock,frames=26) => ease((b.row.frames-1-b.frame)/frames);
export function fadeExcept(g:Stage,k:number,keep:(m:Stage['items'][number],i:number)=>boolean){
  if(k<1)g.items.forEach((m,i)=>{if(!keep(m,i))m.a*=k;});
}
