// Act-local drawing vocabulary. Positions are on the shared 1920 × 1080 stage.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {P, clamp, ease, mix};
export type Draw = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const enter = (b: Clock, key: string, length = 26) => b.fade(key, length / 60);
export const during = (b: Clock, start: string, end: string) =>
  clamp((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const smooth = (t: number, start: number, span: number) => ease((t - start) / span);
export function math(g: Stage, s: string, x: number, y: number, size = 40, color: string = P.white,
  a = 1, align: Align = 'center', role: TextRole = 'formula') {
  g.text(s, x, y, size, role, {font:'math', color, a, align});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 34,
  color: string = P.white, a = 1, align: Align = 'left') {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {font:'serif', color, align, a, rise:ease(a)});
}
export function line(g: Stage, x: number, y: number, X: number, Y: number, c: string,
  a = 1, st = 2, arrow = false, dashed = false) {
  g.line([x,y,X,Y],c,st,a,arrow,true,dashed);
}
export function bracket(g: Stage,x: number,y: number,w: number,c: string,a=1,depth=12){
  g.path([[x,y-depth],[x,y],[x+w,y],[x+w,y-depth]],c,2,a,true);
}
export function mesh(g: Stage,box: Bounds,nx: number,ny: number,c: string,a=1){
  if(a<=0)return;
  const [x,y,w,h]=box;
  g.data(box,c,a);
  for(let i=1;i<nx;i++) g.line([x+w*i/nx,y,x+w*i/nx,y+h],P.white,1.2,a);
  for(let i=1;i<ny;i++) g.line([x,y+h*i/ny,x+w,y+h*i/ny],P.white,1.2,a);
}
export function trace(g: Stage,p: Point[],progress: number,c: string,a=1,r=7){
  const lengths=p.slice(1).map(([x,y],i)=>Math.hypot(x-p[i][0],y-p[i][1]));
  let d=clamp(progress)*lengths.reduce((v,s)=>v+s,0);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1){
      const t=d/lengths[i];
      g.dot(mix(p[i][0],p[i+1][0],t),mix(p[i][1],p[i+1][1],t),r,c,a,true);
      break;
    }
    d-=lengths[i];
  }
}
// A fixed-weight row shared by the scan, the question, the proof and the PV accumulator.
// Its logits are log(mass); these are algebraic inputs, not hardware measurements.
export const mass = [2,4,8,2, 4,16,8,4] as const;
export const logits = mass.map(Math.log);
export const max0 = Math.max(...logits.slice(0,4));
export const max1 = Math.max(max0,...logits.slice(4));
export const correction = Math.exp(max0-max1);
export const shifted = logits.map((v,i)=>Math.exp(v-(i<4?max0:max1)));
export const sum = (xs: readonly number[]) => xs.reduce((a,x)=>a+x,0);
export const oldSum = sum(shifted.slice(0,4));
export const newSum = sum(shifted.slice(4));
export const compact = (n: number) => Number(n.toFixed(3)).toString();
