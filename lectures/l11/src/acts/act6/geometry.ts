import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type XY = [number, number];
export type Color = (typeof P)[keyof typeof P];

export const enter = (b:Clock, word:string, frames=25) => b.fade(word,frames/60);
export const until = (b:Clock, word:string, frames=20) => ease((b.row.cues[word]-b.frame)/frames);
export const span = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const elapsed = (b:Clock, word:string) => Math.max(0,b.frame-b.row.cues[word]);
export const tau = 2*Math.PI;

export function type(g:Stage, value:string, x:number, y:number, size:number, a=1,
    color:Color=P.white, align:'left'|'center'|'right'='center', role:TextRole='formula') {
  g.text(value,x,y,size,role,{a,color,align,font:role==='source'?'serif':'math',
    rise:/\p{Script=Han}/u.test(value)?clamp(a):1});
}

// A new bilingual inscription replaces the old one in the same reading position.
// Its predecessor has fully lifted by the first phoneme of the new inscription.
export function inscription(g:Stage,b:Clock,words:[string,string,string],labels:[string,string,string],
    x=220,y=107,size=38) {
  labels.forEach((label,i)=>{
    const a=enter(b,words[i])*(i<2?until(b,words[i+1]):1);
    type(g,label,x,y,size,a,P.white,'left','anchor');
  });
}

export function curve(g:Stage, at:(t:number)=>XY, color:Color, a=1, width=3,
    fraction=1, dashed=false, samples=48) {
  if(a<=0||fraction<=0)return;
  const points:XY[]=[];
  for(let i=0;i<=samples;i++)points.push(at(fraction*i/samples));
  g.path(points,color,width,a,true,dashed);
}

export function ellipse(g:Stage,x:number,y:number,rx:number,ry:number,color:Color,
    a=1,st=2.4,fraction=1) {
  curve(g,t=>[x+rx*Math.cos(tau*t),y+ry*Math.sin(tau*t)],color,a,st,fraction);
}

export function point(g:Stage,x:number,y:number,r:number,color:Color,a=1) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.3,color,.90*a,true);
}

export function brackets(g:Stage,x:number,y:number,w:number,h:number,color:Color,a=1) {
  const lip=13;
  g.path([[x+lip,y],[x,y],[x,y+h],[x+lip,y+h]],color,2.6,a,true);
  g.path([[x+w-lip,y],[x+w,y],[x+w,y+h],[x+w-lip,y+h]],color,2.6,a,true);
}

// The mark disappears inside each port before its phase wraps to the other end.
export function packet(g:Stage,start:XY,end:XY,phase:number,color:Color,a:number,r=5) {
  const t=phase%1;
  const visible=a*ease(t/.10)*ease((1-t)/.10);
  point(g,mix(start[0],end[0],t),mix(start[1],end[1],t),r,color,visible);
}

export function pinScale(g:Stage,x:number,top:number,bottom:number,color:Color,a=1) {
  g.line([x,top,x,bottom],color,2,a,false,true);
  for(let j=0;j<=12;j++){
    const y=mix(top,bottom,j/12);
    g.line([x-(j%3===0?17:9),y,x,y],color,1.6,a);
  }
}
