// All coordinates are in the existing 1920 × 1080 stage. The apparatus ends above the subtitle band.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type XY = [number, number];
export type Paint = (g: Stage, b: Clock) => void;
export const on = (b: Clock, cue: string, frames = 28) => b.fade(cue, frames / 60);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
// For two labels or panels sharing a footprint: clear the old ink before revealing the new.
export const swapOut = (t: number) => 1 - ease(t / .42);
export const swapIn = (t: number) => ease((t - .58) / .42);
export function txt(g: Stage, s: string, x: number, y: number, size = 32, c: string = P.white,
  a = 1, align: 'left'|'center'|'right' = 'center', role: TextRole = 'anchor') {
  g.text(s, x, y, size, role, {color: c, a, align, font: 'math'});
}
export function anchor(g: Stage, zh: string, en: string, x: number, y: number, size = 37, a = 1,
  align: 'left'|'center'|'right' = 'center', color: string = P.white) {
  txt(g, g.bilingual ? zh + ' · ' + en : en, x, y, size, color, a, align);
}
export function fraction(g: Stage, top: string, bottom: string, x: number, y: number, w: number,
  size: number, c: string, a = 1) {
  txt(g, top, x, y-size*.69, size, c, a, 'center', 'formula');
  g.line([x-w/2,y,x+w/2,y],c,2.4,a,false,true);
  txt(g, bottom, x, y+size*.70, size, c, a, 'center', 'formula');
}
export function trace(g: Stage, from: XY, to: XY, t: number, c: string, a: number, r = 6) {
  const x=mix(from[0],to[0],clamp(t)), y=mix(from[1],to[1],clamp(t));
  g.dot(x,y,r,c,a,true);
}
export function flow(g: Stage, points: XY[], t: number, c: string, a=1, radius=6) {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let dist=clamp(t)*lengths.reduce((sum,l)=>sum+l,0);
  for(let i=0;i<lengths.length;i++){
    if(dist<=lengths[i]||i===lengths.length-1){
      trace(g,points[i],points[i+1],dist/Math.max(.01,lengths[i]),c,a,radius);return;
    }
    dist-=lengths[i];
  }
}
export function curve(p:XY,q:XY): XY[] {
  // Horizontal tangents at both ends; no elbow cuts through a label.
  return Array.from({length:17},(_,i)=>{const t=i/16;return [mix(p[0],q[0],t),mix(p[1],q[1],ease(t))];});
}
export function mesh(g:Stage,box:Bounds,cols:number,rows:number,color:string,a=1) {
  if(a<=0)return;
  const [x,y,w,h]=box;
  g.data(box,color,a);
  for(let i=1;i<cols;i++)g.line([x+w*i/cols,y,x+w*i/cols,y+h],P.white,1.15,a);
  for(let j=1;j<rows;j++)g.line([x,y+h*j/rows,x+w,y+h*j/rows],P.white,1.15,a);
}
export function arcLine(g:Stage,x:number,y:number,r:number,from:number,to:number,c:string,st:number,a=1){
  const pts:XY[]=Array.from({length:55},(_,i)=>{const q=mix(from,to,i/54);return [x+r*Math.cos(q),y+r*Math.sin(q)];});
  g.path(pts,c,st,a,true);
}
export function bracket(g:Stage,x:number,y:number,w:number,c:string,a=1,depth=10){
  g.path([[x,y-depth],[x,y],[x+w,y],[x+w,y-depth]],c,2,a,true);
}
export function line(g:Stage,x1:number,y1:number,x2:number,y2:number,c:string,st=2,a=1,arrow=false){
  g.line([x1,y1,x2,y2],c,st,a,arrow,true);
}

// A cut can hand off one object without superimposing two pages of labels.
export function dimFrom(g:Stage,start:number,alpha:number){
  if(alpha>=1)return;
  if(alpha<=0){g.items.splice(start);return;}
  for(let i=start;i<g.items.length;i++)g.items[i].a*=alpha;
}
export const tail=(b:Clock,frames=32,clear=0)=>ease((b.remaining-1-clear)/frames);
