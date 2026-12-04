import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, ease, mix, P};
export type Point = [number, number];
export type Color = typeof P[keyof typeof P];
type Align = 'left' | 'center' | 'right';
export type Painter = (g:Stage, b:Clock) => void;

// An entrance begins on the named word, in the same local frame domain as the captions.
export const on = (b:Clock, cue:string, frames=18) => b.fade(cue, frames/60);
export const until = (b:Clock, cue:string, frames=18) => ease((b.row.cues[cue]-b.frame)/frames);
export const between = (b:Clock, start:string, end:string) =>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));

export function type(g:Stage, value:string, x:number, y:number, size:number, a=1,
    align:Align='center', color:Color=P.white, font:'math'|'mono'|'serif'='math') {
  g.text(value,x,y,size,'sample',{a,align,color,font});
}
export function citation(g:Stage, name:string, a:number) {
  g.text(name,1705,844,18,'source',{align:'right',font:'serif',a});
}
export function anchor(g:Stage, b:Clock, value:string, start:string, end:string|undefined,
    x=960, y=820, align:Align='center') {
  const rise=on(b,start,27), a=end?until(b,end):1;
  g.text(value,x,y,34,'anchor',{font:'math',align,a:a*rise,rise});
}

// The jaws point back into the records, so the measured population stays visible.
export function bracket(g:Stage, left:number, right:number, y:number, a=1, lip=13) {
  g.path([[left,y-lip],[left,y],[right,y],[right,y-lip]],P.gold,2.8,a,true);
}
export function block(g:Stage, box:Bounds, color:Color, a=1) {
  g.data(box,color,.88*a);
}
export function bead(g:Stage, x:number, y:number, r:number, color:Color, a=1) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,color,.92*a,true);
}
export function trace(g:Stage, at:(u:number)=>Point, color:Color, a=1, u=1, width=3, steps=48) {
  if (a<=0 || u<=0) return;
  const pts:Point[]=Array.from({length:steps+1},(_,i)=>at(u*i/steps));
  g.path(pts,color,width,a,true);
}

function routePoint(route:Point[], t:number):Point {
  const lengths=route.slice(1).map(([x,y],i)=>Math.hypot(x-route[i][0],y-route[i][1]));
  let remaining=clamp(t)*lengths.reduce((sum,n)=>sum+n,0);
  for (const [i,len] of lengths.entries()) {
    if (remaining<=len || i===lengths.length-1) {
      const u=len?remaining/len:0;
      return [mix(route[i][0],route[i+1][0],u),mix(route[i][1],route[i+1][1],u)];
    }
    remaining-=len;
  }
  return route[0];
}
// A response runs along the actual port-to-port distance. It enters and leaves
// below visibility at the ends, including when multiple requests repeat a trip.
export function packet(g:Stage, route:Point[], progress:number, color:Color, a=1, r=7) {
  if (progress<=0 || progress>=1 || a<=0) return;
  const alpha=a*ease(progress/.055)*ease((1-progress)/.065);
  const [x,y]=routePoint(route,progress);
  bead(g,x,y,r,color,alpha);
}
export function loop(b:Clock, cue:string, period:number, offset=0) {
  const t=(b.frame-b.row.cues[cue])/period+offset;
  return t<0?0:t%1;
}

// A repeated sequence denotes the SAME payload wherever several addresses or
// versions are compared. Widths identify fields, never undocumented corpus shares.
export function fingerprint(g:Stage, x:number, y:number, color:Color, a=1, unit=1, changed?:Color) {
  let pos=x;
  for (const width of [10,22,9,14,25,11]) {
    if(width===25 && changed){
      // A revised field splits into two shorter fields. This survives grayscale
      // and keeps all the surrounding bytes in register with the original.
      block(g,[pos,y,8*unit,24*unit],changed,a);
      block(g,[pos+12*unit,y,13*unit,24*unit],changed,a);
    }else block(g,[pos,y,width*unit,24*unit],color,a);
    pos+=(width+4)*unit;
  }
}
