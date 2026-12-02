import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
type Align = 'left' | 'center' | 'right';
export const u = (b: Clock, cue: string, frames=30) => b.fade(cue,frames/60);
export const between = (b: Clock, from: string, to: string) =>
  clamp((b.frame-b.row.cues[from]) / (b.row.cues[to]-b.row.cues[from]));
// Clear the old lettering before the replacement uses the same baseline.
export const departing=(p:number)=>1-ease(2*p);
export const arriving=(p:number)=>ease(2*p-1);
export const dim = (v: number) => mix(.18,1,v);

export function math(g: Stage, s: string, x: number, y: number, size=34, ink:string=P.white,
  a=1, align:Align='center', role: TextRole='formula') {
  g.text(s,x,y,size,role,{font:'math',color:ink,a,align});
}
export function mono(g: Stage, s: string, x: number, y: number, size=30, ink:string=P.white,
  a=1, align:Align='center') {
  g.text(s,x,y,size,'sample',{font:'mono',color:ink,a,align});
}
// Mixed-script anchors keep the CJK face for Chinese and the math face for English.
export function anchor(g: Stage, zh:string, en:string, x:number, y:number, a=1, ink:string=P.white, size=33) {
  g.text(zh,x,y,size,'anchor',{font:'serif',align:'left',a,color:ink,rise:ease(Math.min(1,a*1.4))});
  math(g,'·  '+en,x+Array.from(zh).length*size+13,y+1,size*.86,ink,a,'left','anchor');
}
export const charWidth = (size:number) => size*0.60205;
// All token positions are offsets in the *displayed* monospace code, not magic x coordinates.
export function code(g: Stage, s:string, x:number, y:number, size:number, a=1, ink:string=P.white) {
  mono(g,s,x,y,size,ink,a,'left');
  return (token:string,occ=0) => {
    let i=-1; for(let k=0;k<=occ;k++) i=s.indexOf(token,i+1);
    if(i<0) throw Error('Missing displayed token: '+token);
    const l=x+i*charWidth(size),r=l+token.length*charWidth(size);
    return {l,r,mid:(l+r)/2};
  };
}
export function brace(g:Stage,x:number,z:number,y:number,depth:number,ink:string,a=1) {
  g.path([[x,y-depth],[x,y],[z,y],[z,y-depth]],ink,2.4,a,true);
}
export function under(g:Stage,l:number,r:number,y:number,ink:string,a:number,p=1) {
  if(p>0)g.line([l,y,mix(l,r,p),y],ink,3.3,a,false,true);
}
export function arrow(g:Stage,x:number,y:number,z:number,w:number,ink:string,a=1,dashed=false) {
  g.line([x,y,z,w],ink,2.5,a,true,true,dashed);
}
export function elbow(g:Stage,points:Pt[],ink:string,a=1,dashed=false) {
  g.path(points,ink,2.5,a,true,dashed);
  const n=points.length;
  if(n>=2)g.line([...points[n-2],...points[n-1]],ink,2.5,a,true,true,dashed);
}
export function bezier(a:Pt,b:Pt,c:Pt,d:Pt,t:number):Pt{
  const v=1-t;
  return [0,1].map(i=>v*v*v*a[i]+3*v*v*t*b[i]+3*v*t*t*c[i]+t*t*t*d[i]) as Pt;
}
export function arcArrow(g:Stage,p0:Pt,p1:Pt,p2:Pt,p3:Pt,t:number,ink:string,a=1) {
  if(t<=0||a<=0)return;
  const pts=Array.from({length:23},(_,i)=>bezier(p0,p1,p2,p3,i*t/22));
  elbow(g,pts,ink,a);
}
export const cellInk=(c:string)=>c===P.gold||c===P.lightCyan?P.bg:P.white;
export function cell(g:Stage,x:number,y:number,w:number,h:number,c:string,s:string,a=1,size=26) {
  g.data([x,y,w,h],c,a);
  if(s)mono(g,s,x+w/2,y+h/2,size,cellInk(c),a);
}
export function outline(g:Stage,x:number,y:number,w:number,h:number,c:string,a=1) {
  g.rect([x,y,w,h],c,1.35,a,true);
}
export const heads=[P.lightCyan,P.gold] as const;
