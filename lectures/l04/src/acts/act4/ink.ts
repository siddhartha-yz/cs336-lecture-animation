// Frame-local drawing vocabulary shared by the two routing comparisons and the FFN dies.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Pt = [number, number];
export type Painter = (g:Stage,b:Clock)=>void;
export type Align = 'center'|'left'|'right';

// Number/selection accents reach half brightness at the actual word onset.
// Longer movements travel *between* two spoken words, not on a looping clock.
function frameOf(b:Clock,k:string){
  const f=b.row.cues[k];
  if(f===undefined)throw Error(b.row.id+': missing word cue '+k);
  return f;
}
export const on=(b:Clock,k:string,d=16)=>ease((b.frame-frameOf(b,k)+Math.min(8,d/2))/d);
export const travel=(b:Clock,from:string,to:string)=>{
  const start=frameOf(b,from);
  return ease((b.frame-start)/(frameOf(b,to)-start));
};
export const focus=(v:number,rest=.17)=>mix(rest,1,v);

export function text(g:Stage,s:string,x:number,y:number,sz=34,c:string=P.white,a=1,
  align:Align='center',role:TextRole='formula',font:'math'|'mono'|'serif'='math',rise=1){
  g.text(s,x,y,sz,role,{font,color:c,a,align,rise});
}
export function term(g:Stage,zh:string,en:string,x:number,y:number,sz=32,c:string=P.white,
  a=1,align:Align='left',rise=1){
  text(g,g.bilingual?zh+' · '+en:en,x,y,sz,c,a,align,'anchor','math',rise);
}
export function source(g:Stage,s:string,x:number,y=825,a=1){
  text(g,s,x,y,21,P.white,a,'right','source');
}
export function chip(g:Stage,s:string,x:number,y:number,w:number,h:number,c:string,a=1,sz=32){
  g.glass([x-w/2,y-h/2,w,h],c,a);
  text(g,s,x,y,sz,P.white,a,'center','sample','mono');
}

// Points and partial strokes are interpolated by distance, including orthogonal bends.
function splitAt(points:Pt[],fraction:number):Pt[]{
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left=clamp(fraction)*lengths.reduce((sum,n)=>sum+n,0);
  const part=[points[0]];
  for(let i=0;i<lengths.length;i++){
    const [x,y]=points[i],end=points[i+1],len=lengths[i];
    if(left<len){part.push([mix(x,end[0],left/len),mix(y,end[1],left/len)]);break;}
    part.push(end);left-=len;
  }
  return part;
}
export function trace(g:Stage,points:Pt[],fraction:number,c:string,a=1,st=4,tip=0,dashed=false){
  if(fraction<=0||a<=0)return;
  const part=fraction>=1?points:splitAt(points,fraction);
  g.path(part,c,st,a,true,dashed);
  if(tip){const p=part[part.length-1];g.dot(p[0],p[1],tip,c,a,true);}
}
export function packet(g:Stage,points:Pt[],fraction:number,c:string,a=1,r=7){
  if(fraction<=0||fraction>=1||a<=0)return;
  const p=splitAt(points,fraction).at(-1)!;
  const f=clamp(Math.min(fraction,1-fraction)*13);
  g.dot(...p,r+6,c,.15*a*f);g.dot(...p,r,c,a*f,true);
}
export function wordPacket(g:Stage,s:string,points:Pt[],t:number,c:string){
  if(t<=0||t>=1)return;
  const [x,y]=splitAt(points,t).at(-1)!;
  const a=ease(Math.min(t,1-t)/.10);
  g.dot(x,y,5,c,a,true);
  text(g,s,x,y-24,26,P.white,a,'center','sample','mono');
}
export function axis(g:Stage,x:number,top:number,right:number,bottom:number,a=1){
  g.line([x,bottom,right,bottom],P.axis,2,a,true,true);
  g.line([x,bottom,x,top],P.axis,2,a,true,true);
}
export function tickX(g:Stage,x:number,y:number,s:string,a=1){
  g.line([x,y,x,y+7],P.axis,1.5,a);text(g,s,x,y+28,25,P.white,a);
}
export function tickY(g:Stage,x:number,y:number,s:string,a=1){
  g.line([x-7,y,x,y],P.axis,1.5,a);text(g,s,x-15,y,24,P.white,a,'right','number');
}
export function brace(g:Stage,x:number,x2:number,y:number,depth:number,c:string,a=1){
  g.path([[x,y+depth],[x,y],[x2,y],[x2,y+depth]],c,2.5,a,true);
}

// A die always has the same topology. Fill is the fraction of its weights being read.
export function die(g:Stage,box:Bounds,c:string,a=1,lit=1,cols=8,rows=5){
  if(a<=0)return;
  const [x,y,w,h]=box;
  g.glass(box,c,a);
  const m=Math.min(w,h)*.085,pitchX=(w-2*m)/cols,pitchY=(h-2*m)/rows;
  const gap=Math.min(pitchX,pitchY)*.22;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const cell:Bounds=[x+m+i*pitchX+gap/2,y+m+j*pitchY+gap/2,pitchX-gap,pitchY-gap];
    if(lit>0)g.data(cell,c,a*lit);
    if(lit<1)g.rect(cell,c,1.1,a*(1-lit)*.72);
  }
}
export const axisNames=['Routing','Expert granularity','Training dynamics'];
export function designAxes(g:Stage,highlight:number[],a=1){
  [370,960,1550].forEach((x,i)=>{
    const v=highlight[i],level=a*focus(v,.20);
    text(g,(i+1)+'. '+axisNames[i],x,109,37,v>.02?P.gold:P.white,level,'center','anchor');
  });
}
