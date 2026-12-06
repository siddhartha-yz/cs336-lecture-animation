import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Ink = (typeof P)[keyof typeof P];
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
export const ranks = [0, 1, 2, 3] as const;
export const rise = (frame:number, from:number, to:number) => ease((frame-from)/(to-from));
function cueFrame(b:Clock,name:string){
  const frame=b.row.cues[name];
  if(frame===undefined)throw Error(b.row.id+': missing word cue '+name);
  return frame;
}
export function on(b:Clock, cue:string, duration=22, delay=0) {
  const start=cueFrame(b,cue)+delay-6;
  return rise(b.frame,start,start+duration);
}
export const span = (b:Clock, from:string, to:string) => rise(b.frame,cueFrame(b,from),cueFrame(b,to));
export const leaving = (u:number) => 1-ease(2*u);
export const arriving = (u:number) => ease(2*u-1);

export function label(g:Stage, value:string, x:number, y:number, size:number, color:Ink=P.white,
                      a=1, align:Text['align']='center', font:Text['font']='math', lift=1) {
  g.text(value,x,y,size,font==='mono'?'sample':'formula',{color,a,align,font,rise:lift});
}
export function term(g:Stage, zh:string, en:string, x:number, y:number, size:number,
                     color:Ink=P.white, a=1, align:Text['align']='center') {
  g.text(g.bilingual?zh+' · '+en:en,x,y,size,'anchor',{color,a,align,font:'serif',rise:Math.min(1,a*3)});
}
export function heading(g:Stage,b:Clock,zh:string,en:string) {
  const lift=rise(b.frame,-6,22);
  g.text(zh,172,87,59,'anchor',{align:'left',rise:lift});
  if(g.bilingual)label(g,en,175,155,32,P.lightCyan,1,'left');
}
export function box(g:Stage, bounds:Bounds, value:string, color:Ink, a=1, size=31, font:Text['font']='mono') {
  const [x,y,w,h]=bounds;
  g.glass(bounds,color,a);
  label(g,value,x+w/2,y+h/2,size,P.white,a,'center',font);
}

// Use distance along the cable, including its corners, for both the trace and its packet.
function follow(points:Point[],progress:number) {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let distance=clamp(progress)*lengths.reduce((s,v)=>s+v,0);
  const drawn:Point[]=[points[0]];
  for(let i=0;i<lengths.length;i++) {
    const p=points[i],q=points[i+1];
    if(distance<=lengths[i] || i===lengths.length-1) {
      const t=lengths[i]?clamp(distance/lengths[i]):0;
      drawn.push([mix(p[0],q[0],t),mix(p[1],q[1],t)]);
      break;
    }
    drawn.push(q);
    distance-=lengths[i];
  }
  return drawn;
}
export function trace(g:Stage, path:Point[], t:number, ink:Ink, a=1, width=3) {
  if(t>0 && a>0)g.path(follow(path,t),ink,width,a);
}
export function packet(g:Stage, path:Point[], t:number, ink:Ink, a=1, radius=7) {
  const opacity=a*ease(t/.09)*ease((1-t)/.09);
  if(opacity<=0)return;
  const [x,y]=follow(path,t).at(-1)!;
  g.dot(x,y,radius+5,ink,.22*opacity);
  g.dot(x,y,radius,ink,opacity);
}
export function stream(g:Stage,path:Point[],frame:number,period:number,offset:number,ink:Ink,a=1,r=7) {
  const t=((frame/period+offset)%1+1)%1;
  packet(g,path,t,ink,a,r);
}
export function bracket(g:Stage,x1:number,x2:number,y:number,h:number,ink:Ink,a=1) {
  g.path([[x1,y+h],[x1,y],[x2,y],[x2,y+h]],ink,2,a,true);
}

// Flat die cutaway. The SM array and its memory banks sit on separate sides of the chip.
export function die(g:Stage,x:number,y:number,w:number,h:number,active:number,a=1) {
  g.glass([x,y,w,h],P.green,a);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    g.data([x+w*(.09+i*.10),y+h*(.22+j*.32),w*.072,h*.23],P.gold,a*(.24+.76*active));
  }
  for(let i=0;i<3;i++)g.data([x+w*(.60+i*.115),y+h*.22,w*.075,h*.55],P.lightCyan,a*.83);
}
