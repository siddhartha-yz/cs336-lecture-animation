// The same marks are painted by the Remotion canvas and the host's native Skia path.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, ease, mix, clamp};
export type {Bounds};
export type Scene = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
type Align = 'left' | 'center' | 'right';

export const ramp = (frame: number, start: number, length: number) => ease((frame-start)/length);
// cut.cues are scene-local integer frames from the delivered English word onsets.
// The short default is for emphasis; longer sweeps describe physical travel.
export const on = (b: Clock, key: string, length = 16, offset = 0) => {
  const start = b.row.cues[key];
  if (start === undefined) throw new Error(b.row.id + ': missing ' + key);
  return ramp(b.frame, start + offset, length);
};
export function label(g: Stage, value: string, x: number, y: number, size=32, color: string=P.white, a=1, align: Align='center', rise=1) {
  g.text(value,x,y,size,'anchor',{color,a,align,rise,font:/\p{Script=Han}/u.test(value)?'serif':'math'});
}
export function mono(g: Stage, value: string, x: number, y: number, size=28, color: string=P.white, a=1, align: Align='center') {
  g.text(value,x,y,size,'sample',{font:'mono',color,a,align});
}
export function math(g: Stage, value: string, x: number, y: number, size=38, color: string=P.white, a=1, align: Align='center', role: TextRole='formula') {
  g.text(value,x,y,size,role,{font:'math',color,a,align});
}
export function trace(g: Stage, points: Pt[], t: number, color: string, width=3, a=1, arrow=false, main=true) {
  if (t<=0 || a<=0 || points.length<2) return;
  const ds = points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left = clamp(t)*ds.reduce((s,d)=>s+d,0);
  const drawn: Pt[]=[points[0]];
  for (let i=0;i<ds.length && left>0;i++) {
    if (!ds[i]) continue;
    const u=Math.min(1,left/ds[i]);
    drawn.push([mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u)]);
    left-=ds[i];
  }
  g.path(drawn,color,width,a,main);
  if (arrow && drawn.length>=2) {
    const [x,y]=drawn.at(-1)!,[px,py]=drawn.at(-2)!;
    const theta=Math.atan2(y-py,x-px);
    g.path([[x-14*Math.cos(theta-.49),y-14*Math.sin(theta-.49)],[x,y],
      [x-14*Math.cos(theta+.49),y-14*Math.sin(theta+.49)]],color,width,a);
  }
}
export function measure(g: Stage,x1:number,x2:number,y:number,color:string,a=1,cap=9) {
  g.line([x1,y,x2,y],color,2,a,false,true);
  for (const x of [x1,x2]) g.line([x,y-cap,x,y+cap],color,2,a);
}
// A matrix mesh belongs to the tensor, never to the canvas background.
export function mesh(g:Stage, box:Bounds, cols:number, rows:number, ink:string, a=1) {
  const [x,y,w,h]=box;
  g.rect(box,ink,2,a,true);
  for(let i=1;i<cols;i++) g.line([x+w*i/cols,y,x+w*i/cols,y+h],ink,1,a*.52);
  for(let i=1;i<rows;i++) g.line([x,y+h*i/rows,x+w,y+h*i/rows],ink,1,a*.52);
}
