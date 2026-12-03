// The tensor keeps its column colour when it changes device. Rank is the
// vertical coordinate; a dashed socket is an available address, not a zero.
import {Stage, Clock, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Stage, Clock, clamp, ease, mix, P};
export type Ink = (typeof P)[keyof typeof P];
export type XY = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
export const four = [0, 1, 2, 3] as const;
export const ink = [P.cyan, P.green, P.gold, P.purple] as const;
export const input = (r: number, j: number) => r + j;
export const sums = four.map(j => four.reduce<number>((s,r) => s + input(r,j), 0));

export const ramp = (f:number, start:number, end:number) => ease((f-start)/(end-start));
export const on = (b:Clock, name:string, length=30, offset=0) =>
  ramp(b.frame, b.row.cues[name]+offset, b.row.cues[name]+offset+length);
export const between = (b:Clock, from:string, to:string) => ramp(b.frame,b.row.cues[from],b.row.cues[to]);
export const at = (a:XY, b:XY, t:number):XY => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
// Replacement text takes turns in one space; two formulas never overprint.
export const outgoing = (t:number) => 1-ease(2*t);
export const incoming = (t:number) => ease(2*t-1);

export function text(g:Stage, value:string, x:number, y:number, size:number, color:Ink=P.white,
                     a=1, align:'left'|'center'|'right'='center', role:TextRole='formula') {
  g.text(value,x,y,size,role,{font:'math',color,a,align});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size:number, a=1,
                     align:'left'|'center'|'right'='center', color:Ink=P.white, rise=1) {
  g.text(g.bilingual ? zh+' · '+en : en,x,y,size,'anchor',{font:'math',align,color,a,rise});
}
export function title(g:Stage,b:Clock,zh:string,en:string){
  term(g,zh,en,184,124,66,1,'left',P.white,ramp(b.frame,-1,28));
}
// Value and outline belong to one moving object; opacity is separate from motion.
export function tile(g:Stage,x:number,y:number,w:number,h:number,value:number,color:Ink,a=1,size=43){
  if(a<=0)return;
  g.data([x-w/2,y-h/2,w,h],color,a*(color===P.gold?.96:.84));
  text(g,String(value),x,y,size,color===P.gold||color===P.lightCyan?P.bg:P.white,a,'center','number');
}
export function socket(g:Stage,x:number,y:number,w:number,h:number,a=.56,color:Ink=P.axis){
  g.rect([x-w/2,y-h/2,w,h],color,1.6,a,true,true);
}
export function labelBox(g:Stage,x:number,y:number,w:number,h:number,label:string,color:Ink,a=1,size=33){
  g.glass([x-w/2,y-h/2,w,h],color,a);
  text(g,label,x,y,size,P.white,a,'center','anchor');
}
export const Y = (r:number) => 319+134*r;
export const X = (j:number) => 730+238*j;
export const CW=192, CH=76;
export const packedX = (j:number) => X(0)+CW*j;
export function rank(g:Stage,r:number,a=1){
  labelBox(g,387,Y(r),192,CH,'Rank '+r,P.cyan,a,36);
}
export function slotHeads(g:Stage, x:(j:number)=>number=X, y=232,a=1){
  for(const j of four)text(g,'j = '+j,x(j),y,25,P.lightCyan,a);
}
export function bracket(g:Stage,x1:number,x2:number,y:number,tick:number,color:Ink,a=1){
  g.path([[x1,y+tick],[x1,y],[x2,y],[x2,y+tick]],color,2,a,true);
}
// Slice a polyline by arclength, so a packet does not change speed at a corner.
export function pointAlong(path:XY[],u:number):XY {
  const lens=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let d=clamp(u)*lens.reduce((a,b)=>a+b,0);
  for(let i=0;i<lens.length;i++){
    if(d<=lens[i])return at(path[i],path[i+1],lens[i]?d/lens[i]:1);
    d-=lens[i];
  }
  return path[path.length-1];
}
export function arrow(g:Stage, pts:XY[], color:Ink, a=1, st=2, dashed=false) {
  g.path(pts,color,st,a,true,dashed);
  const q=pts[pts.length-1],p=pts[pts.length-2],dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy);
  if(!n)return;
  const x=dx/n,y=dy/n;
  g.path([[q[0]-12*x+6*y,q[1]-12*y-6*x],q,[q[0]-12*x-6*y,q[1]-12*y+6*x]],color,st,a,true);
}
export function stream(g:Stage, pts:XY[], u:number, color:Ink, a=1, r=6) {
  const alpha=a*ease(u/.10)*ease((1-u)/.10);
  if(alpha>0){const [x,y]=pointAlong(pts,u);g.dot(x,y,r,color,alpha);}
}
