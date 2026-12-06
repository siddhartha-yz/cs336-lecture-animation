// Draw in the same 1920 × 1080 coordinates used by both Canvas engines.
import {Clock, Stage, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, ease, mix, P};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];

export const enter = (b:Clock, cue:string, duration=24) => b.fade(cue,duration/60);
export const before = (b:Clock, cue:string, duration=21) => ease((b.row.cues[cue]-b.frame)/duration);
export const through = (b:Clock, start:string, end:string) =>
  ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));

export function ink(g:Stage, value:string, x:number, y:number, size:number, a=1,
    color:Color=P.white, align:'left'|'center'|'right'='center', role:TextRole='anchor') {
  g.text(value,x,y,size,role,{a,color,align,font:role==='source'?'serif':role==='sample'?'mono':'math'});
}

// One line of bilingual type is engraved beside the active apparatus. Retire its
// predecessor before the next onset so two languages never double-print.
export function legend(g:Stage,b:Clock, entries:readonly (readonly [string,string])[],
    x=960,y=814,size=34) {
  entries.forEach(([cue,value],i)=>{
    const a=enter(b,cue), end=entries[i+1]?.[0];
    g.text(value,x,y,size,'anchor',{a:a*(end?before(b,end):1),rise:a,font:'math'});
  });
}

// A physical measuring jaw. End stops belong to the same work, grant or period.
export function caliper(g:Stage, x1:number, x2:number, y:number, a:number, depth=13) {
  g.path([[x1,y-depth],[x1,y],[x2,y],[x2,y-depth]],P.gold,2.8,a,true);
}
export function seed(g:Stage,x:number,y:number,r:number,c:Color,a:number) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.35,c,.92*a,true);
}
export function curve(g:Stage, at:(u:number)=>Point, c:Color, st:number, a:number, end=1,dashed=false) {
  if(a<=0||end<=0)return;
  const points:Point[]=[];
  for(let i=0;i<=36;i++)points.push(at(end*i/36));
  g.path(points,c,st,a,true,dashed);
}
export function oval(g:Stage,x:number,y:number,rx:number,ry:number,c:Color,a:number,st=2) {
  curve(g,u=>[x+rx*Math.cos(2*Math.PI*u),y+ry*Math.sin(2*Math.PI*u)],c,st,a);
}
// Projecting the time of a pulse onto its path keeps continuous position at both ports.
export function pulse(g:Stage,b:Clock,cue:string,period:number,offset:number,
    path:(u:number)=>Point,c:Color,a:number) {
  const elapsed=b.frame-b.row.cues[cue];
  if(elapsed<0||a<=0)return;
  const u=(elapsed/period+offset)%1;
  const fade=ease(u/.13)*ease((1-u)/.13)*a;
  seed(g,...path(u),6.5,c,fade);
}

export function book(g:Stage,x:number,base:number,w:number,h:number,c:Color,a:number) {
  g.glass([x,base-h,w,h],c,a);
  g.line([x+6,base-h+3,x+6,base-3],c,1.5,a);
  for(const inset of [13,21,h-15])g.line([x+4,base-h+inset,x+w-4,base-h+inset],P.white,1.6,.76*a);
}
export function tick(g:Stage,x:number,y:number,c:Color,a:number,size=18) {
  g.path([[x-size*.66,y],[x-size*.17,y+size*.50],[x+size*.80,y-size*.58]],c,3.8,a,true);
}
export function lock(g:Stage,x:number,y:number,c:Color,a:number,lift=0) {
  // The lock body stays on the post while its shackle moves.
  const sy=y-8-lift;
  g.path([[x-11,sy],[x-11,sy-10],[x-7,sy-17],[x,sy-20],[x+7,sy-17],[x+11,sy-10],[x+11,sy]],c,3,a,true);
  g.glass([x-18,y-8,36,26],c,a);
  g.dot(x,y+3,3,P.white,a);
}
