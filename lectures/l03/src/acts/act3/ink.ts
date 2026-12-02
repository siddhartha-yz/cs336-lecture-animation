import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Pt = [number, number];
export type Draw = (g:Stage, b:Clock) => void;
type Align = 'left'|'right'|'center';

export function text(g:Stage, value:string, x:number, y:number, size:number, color:string=P.white,
  a=1, align:Align='center', role:TextRole='formula', font:'math'|'serif'|'mono'='math', rise=1) {
  g.text(value,x,y,size,role,{font,color,a,align,rise});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size=30,
  a=1, align:Align='left', color:string=P.white, rise=1) {
  text(g,g.bilingual ? zh+' · '+en : zh,x,y,size,color,a,align,'anchor','math',rise);
}
export const at = (b:Clock, cue:string, frames=28) => b.fade(cue,frames/60);
export const tween = (b:Clock, cue:string, frames:number, delay=0) =>
  ease((b.frame-b.row.cues[cue]-delay)/frames);
export const until = (b:Clock, cue:string, next:string) =>
  clamp((b.frame-b.row.cues[cue])/(b.row.cues[next]-b.row.cues[cue]));
// For labels sharing a slot: clear the old glyphs before revealing their replacement.
export const swap = (u:number):[number,number] => [1-ease(u/.42),ease((u-.58)/.42)];
export const focus = (p:number) => mix(.18,1,clamp(p));

// Follow arc length, rather than the indices of the vertices: a pulse takes
// the same time to cross equal lengths of a curve and of an elbowed wire.
export function trace(g:Stage, p:Pt[], t:number, ink:string, st=3, a=1, main=true, tip=0) {
  if (a<=0 || t<=0 || p.length<2) return;
  const lengths=p.slice(1).map(([x,y],i)=>Math.hypot(x-p[i][0],y-p[i][1]));
  let left=lengths.reduce((s,l)=>s+l,0)*clamp(t);
  const line:Pt[]=[p[0]];
  for (let i=0;i<lengths.length;i++) {
    const u=lengths[i] ? clamp(left/lengths[i]) : 1;
    line.push([mix(p[i][0],p[i+1][0],u),mix(p[i][1],p[i+1][1],u)]);
    left-=lengths[i]; if(left<=0)break;
  }
  g.path(line,ink,st,a,main);
  if(tip){const [x,y]=line[line.length-1];g.dot(x,y,tip,ink,a,main);}
}
export function node(g:Stage, box:Bounds, word:string, ink:string, a=1, size=32) {
  g.glass(box,ink,a);
  text(g,word,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a);
}
export function dim(g:Stage, x:number, y:number, w:number, word:string, a:number, ink:string=P.white) {
  g.line([x,y,x+w,y],ink,1.6,a,false,true);
  for(const X of [x,x+w])g.line([X,y-7,X,y+7],ink,1.6,a);
  text(g,word,x+w/2,y-20,25,ink,a);
}
export function ring(g:Stage, x:number, y:number, r:number, color:string, a:number, width=2) {
  g.items.push({kind:'arc',x,y,r,t:1,color,st:width,a,timer:false});
}

export const sigmoid=(z:number) => 1/(1+Math.exp(-z));
export const relu=(z:number) => Math.max(0,z);
export const swish=(z:number) => z*sigmoid(z);
// Normal CDF (A&S 26.2.17, absolute error < 8e-8).
const pdf=(z:number)=>Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
export function phi(z:number) {
  if(z===0)return .5;
  const t=1/(1+.2316419*Math.abs(z));
  const tail=pdf(z)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return z>0?1-tail:tail;
}
export const gelu=(z:number) => z*phi(z);
export const dGelu=(z:number) => phi(z)+z*pdf(z);
export const dSwish=(z:number) => sigmoid(z)*(1+z*(1-sigmoid(z)));
export const samples=(fn:(z:number)=>Pt,lo:number,hi:number,n=80):Pt[]=>
  Array.from({length:n+1},(_,i)=>fn(mix(lo,hi,i/n)));
export const signed=(v:number,n=2) => (v<-.5*10**-n?'−':'')+Math.abs(v).toFixed(n);
