import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type XY = [number, number];
export type Ink = typeof P[keyof typeof P];
export type Align = 'left' | 'center' | 'right';
export type Field = {left:number; right:number; top:number; bottom:number};

export const enter = (b:Clock, word:string, frames=24) => b.fade(word, frames/60);
export const until = (b:Clock, word:string, frames=22) => ease((b.row.cues[word]-b.frame)/frames);
export const motion = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));

export function ink(g:Stage, value:string, x:number, y:number, size:number, a=1,
  align:Align='center', color:Ink=P.white, role:TextRole='formula') {
  g.text(value,x,y,size,role,{a,align,color,font:role==='source'?'serif':'math',
    rise:/\p{Script=Han}/u.test(value)?clamp(a):1});
}
export function anchor(g:Stage, b:Clock, value:string, cue:string, next?:string, x=238, y=125) {
  ink(g,value,x,y,33,enter(b,cue)*(next?until(b,next):1),'left',P.white,'anchor');
}
export function credit(g:Stage,value:string,a=1,x=1700,y=832,color:Ink=P.white) {
  ink(g,value,x,y,19,a,'right',color,'source');
}
export function axes(g:Stage,f:Field,a=1,color:Ink=P.axis) {
  g.line([f.left,f.bottom,f.right,f.bottom],color,2,a,true,true);
  g.line([f.left,f.bottom,f.left,f.top],color,2,a,true,true);
}
export function xTick(g:Stage,x:number,y:number,s:string,a=1) {
  g.line([x,y,x,y+7],P.white,1.3,a);
  ink(g,s,x,y+36,23,a);
}
export function yTick(g:Stage,x:number,y:number,s:string,a=1) {
  g.line([x-7,y,x,y],P.white,1.3,a);
  ink(g,s,x-29,y,23,a,'right');
}
export function curve(g:Stage,point:(u:number)=>XY,color:Ink,a=1,st=3.5,to=1,dash=false) {
  if(a<=0||to<=0)return;
  const pts:XY[]=[];
  for(let i=0;i<=52;i++)pts.push(point(to*i/52));
  g.path(pts,color,st,a,true,dash);
}
export function circle(g:Stage,x:number,y:number,r:number,color:Ink,a=1,st=2.7) {
  if(a>0)g.items.push({kind:'arc',x,y,r,t:1,color,st,a,timer:false});
}
// Split the white rim from the coloured core. The data ink stays saturated on black.
export function dot(g:Stage,x:number,y:number,r:number,color:Ink,a=1) {
  g.dot(x,y,r,color,.9*a,true);
  circle(g,x,y,r,P.white,a,1.25);
}
export function bead(g:Stage,p:XY,color:Ink,a=1) {
  g.dot(...p,16,color,.12*a,true);
  g.dot(...p,11,color,.22*a,true);
  dot(g,...p,7,color,a);
}
export function pane(g:Stage,left:number,top:number,w:number,h:number,c:Ink,txt:string,size:number,a:number) {
  g.glass([left,top,w,h],c,a);
  ink(g,txt,left+w/2,top+h/2,size,a);
}
export function ruler(g:Stage,x:number,y:number,w:number,progress:number,color:Ink,a=1) {
  g.line([x,y,x+w,y],P.axis,1.8,a,false,true);
  for(let i=0;i<=8;i++){
    const at=x+w*i/8, height=i%4===0?10:5;
    g.line([at,y-height,at,y+height],P.white,1.4,a);
  }
  g.line([x,y,x+w*progress,y],color,3.4,a,false,true);
  g.data([x+w*progress-5,y-13,10,26],color,.90*a);
}
// Monotone Hermite segments keep a measured plateau flat without adding data sites.
export function through(pts:readonly XY[]) {
  const slopes=pts.slice(1).map(([x,y],i)=>(y-pts[i][1])/(x-pts[i][0]));
  const d=pts.map((_,i)=>{
    if(i===0)return slopes[0];
    if(i===slopes.length)return slopes[i-1];
    const l=slopes[i-1],r=slopes[i];
    return l*r<=0?0:2*l*r/(l+r);
  });
  return (x:number)=>{
    let i=0;
    while(i<pts.length-2&&x>pts[i+1][0])i++;
    const [l,v]=pts[i],[r,w]=pts[i+1],h=r-l,t=clamp((x-l)/h),s=1-t;
    return s*s*(1+2*t)*v+t*t*(1+2*s)*w+h*t*s*(s*d[i]-t*d[i+1]);
  };
}
// In Nᵅ and Dᵝ the base and exponent have fixed baselines in both rendering engines.
export function fraction(g:Stage,x:number,y:number,top:string,base:string,exponent:string,c:Ink,a:number) {
  ink(g,top,x,y-45,41,a,'center',c);
  g.line([x-45,y,x+45,y],c,2.6,a);
  ink(g,base,x-12,y+47,38,a,'center',c);
  ink(g,exponent,x+32,y+31,22,a,'center',c);
}
