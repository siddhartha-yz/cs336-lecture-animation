// Geometry is shared where the same object survives a cut (the tensor and the
// fused kernel). All progress is evaluated from a shot-local, integer frame.
import {clamp, ease, mix, type Clock, type Stage, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {P, clamp, ease, mix};
export type {Clock, Stage, Bounds};
export type Draw = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
export type Point = [number, number];

export const on = (b: Clock, key: string, frames = 16) => b.fade(key, frames / 60);
export const span = (b: Clock, from: string, to: string) =>
  clamp((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
export const emphasis = (a: number) => mix(.18, 1, clamp(a));

export function math(g: Stage, s: string, x: number, y: number, size = 34,
  color: string = P.white, a = 1, align: Align = 'center') {
  g.text(s,x,y,size,'formula',{font:'math',color,a,align});
}
export function code(g: Stage, s: string, x: number, y: number, size = 27,
  color: string = P.white, a = 1, align: Align = 'left') {
  g.text(s,x,y,size,'sample',{font:'mono',color,a,align});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
  size = 31, color: string = P.white, a = 1, align: Align = 'left') {
  g.text(g.bilingual ? zh+' · '+en : zh,x,y,size,'anchor',
    {font:'math',color,a,align,rise:clamp(a*1.35)});
}
export function beam(g: Stage, x: number, y: number, X: number, Y: number,
  ink: string, a = 1, arrow = false, w = 2) {
  g.line([x,y,X,Y],ink,w,a,arrow,true);
}
export function bracket(g: Stage, x: number, X: number, y: number,
  ink: string, a = 1, depth = 12) {
  g.path([[x,y-depth],[x,y],[X,y],[X,y-depth]],ink,2,a,true);
}
export function blockLabel(g: Stage, box: Bounds, label: string,
  ink: string, a = 1, size = 28) {
  g.glass(box,ink,a);
  code(g,label,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a,'center');
}
export function diamond(g: Stage, x: number, y: number, r: number, ink: string, a=1) {
  g.path([[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]],ink,2,a);
}
export function packet(g: Stage, path: Point[], progress: number, ink: string) {
  if(progress<=0 || progress>=1)return;
  const segments=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let left=ease(progress)*segments.reduce((a,b)=>a+b,0);
  for(const [i,len] of segments.entries()){
    if(left<=len){
      const p=left/len;
      g.dot(mix(path[i][0],path[i+1][0],p),mix(path[i][1],path[i+1][1],p),6.5,ink);
      return;
    }
    left-=len;
  }
}
export function matrix(g: Stage,x: number,y: number,w: number,h: number,a: number,
  nx=8,ny=8,ink: string=P.blue) {
  if(a<=0)return;
  g.data([x,y,w,h],ink,a);
  for(let i=1;i<nx;i++)g.line([x+w*i/nx,y,x+w*i/nx,y+h],P.bg,1.6,a);
  for(let i=1;i<ny;i++)g.line([x,y+h*i/ny,x+w,y+h*i/ny],P.bg,1.6,a);
}
export const tanhGelu = (x: number) =>
  .5*x*(1+Math.tanh(.79788456*(x+.044715*x*x*x)));

// Only the launch boundary is a box. The gold beads are local instructions,
// not eight new launches. This exact pose is picked up in the grid shot.
export const capsuleBox: Bounds = [456,558,942,120];
export function capsule(g: Stage, box: Bounds, a: number, steps: number, labelA=a) {
  const [x,y,w,h]=box;
  g.glass(box,P.gold,a);
  code(g,'GeluCUDAKernelImpl',x+w/2,y+h*.31,30,P.white,labelA,'center');
  const L=x+w*.09,R=x+w*.91,Y=y+h*.73;
  beam(g,L,Y,R,Y,P.gold,a*.7);
  for(let k=0;k<8;k++){
    const X=mix(L,R,k/7), glow=clamp(steps-k);
    g.dot(X,Y,6+3*glow,P.gold,a*mix(.25,1,glow),true);
  }
}
