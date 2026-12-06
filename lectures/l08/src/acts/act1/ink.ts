// Ports, physical links and travelling signals use the same sheet of 1080p coordinates.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type XY = [number, number];

export const on = (b:Clock, cue:string, frames=27) => b.fade(cue,frames/60);
export const between = (b:Clock, first:string, last:string) =>
  ease((b.frame-b.row.cues[first])/(b.row.cues[last]-b.row.cues[first]));
export const after = (b:Clock, cue:string) => b.frame-b.row.cues[cue];
export const ramp = (frame:number, start:number, length:number) => ease((frame-start)/length);
// Same-position labels retire before the next word reveals their replacement.
export const off = (b:Clock, cue:string, frames=21) => 1-ramp(after(b,cue),-frames,frames);
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;

export function ink(g:Stage,s:string,x:number,y:number,size:number,a=1,color:string=P.white,
    align:'left'|'center'|'right'='center',role:TextRole='anchor'){
  g.text(s,x,y,size,role,{a,color,align,font:'math',rise:/\p{Script=Han}/u.test(s)?clamp(5*a):1});
}
export function panelLabel(g:Stage,s:string,b:Bounds,size:number,a=1){
  ink(g,s,b[0]+b[2]/2,b[1]+b[3]/2,size,a);
}

// A packet's head and short afterimage have the same physical speed even across a corner.
// Fade at each port: repeating a dispatch never teleports a visible mark between chips.
export function along(path:XY[],t:number):XY {
  const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let d=lengths.reduce((n,s)=>n+s,0)*clamp(t);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1){
      const k=lengths[i]?d/lengths[i]:0;
      return [mix(path[i][0],path[i+1][0],k),mix(path[i][1],path[i+1][1],k)];
    }
    d-=lengths[i];
  }
  return path[0];
}
export function signal(g:Stage,path:XY[],u:number,color:string,a=1,r=7){
  if(a<=0||u<=0||u>=1)return;
  for(const [lag,rad,opacity] of [[.025,.54,.26],[.012,.75,.44],[0,1,1]]){
    const t=u-lag, envelope=clamp(t/.04)*clamp((1-u)/.05)*a;
    if(envelope<=0)continue;
    const p=along(path,t);
    g.dot(...p,r*rad,color,envelope*opacity);
    if(!lag)g.dot(...p,r*.36,P.white,envelope);
  }
}
// Short rounded bends are lengths of wire (not boxes). Endpoints stay on the ports.
export function bent(points:XY[],radius=26):XY[]{
  const out:XY[]=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1];
    const ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const r=Math.min(radius,ab/2,bc/2);if(!r){out.push(b);continue;}
    const p:XY=[mix(b[0],a[0],r/ab),mix(b[1],a[1],r/ab)];
    const q:XY=[mix(b[0],c[0],r/bc),mix(b[1],c[1],r/bc)];
    out.push(p);
    for(let j=1;j<=5;j++){const t=j/5,s=1-t;
      out.push([s*s*p[0]+2*s*t*b[0]+t*t*q[0],s*s*p[1]+2*s*t*b[1]+t*t*q[1]]);}
  }
  return [...out,points[points.length-1]];
}
export function chip(g:Stage,x:number,y:number,w:number,h:number,c:string,a=1){
  g.data([x-w/2,y-h/2,w,h],c,a);
}
