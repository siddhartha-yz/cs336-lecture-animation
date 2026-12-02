// In this act +θ is counterclockwise on the page. All discs, including the
// frequency bank and the hand trace, share this convention and the same origin.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Pose, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, ease, clamp, mix};
export type Pt = [number, number];
export type Painter = (g: Stage, b: Clock) => void | Pose[];
// Keep the coordinates of a moving object's lettering local to that object.
// The shared transition matcher can then follow it instead of dissolving a
// moving word into its own afterimage on each screen-space bin crossing.
export function translated(g:Stage,dx:number,dy:number){
  const part=new Stage(g.bilingual);
  part.camera(1,dx,dy,[0,0]);
  return part;
}
export const TAU = 2 * Math.PI;
export const sub = (n: number) => String(n).replace(/\d/g, s => '₀₁₂₃₄₅₆₇₈₉'[+s]);
export const minus = (n: number, digits = 2) => n.toFixed(digits).replace('-', '−');
export const on = (b: Clock, cue: string, frames = 26) => b.fade(cue, frames / 60);
export const span = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const dim = (active: number) => mix(.18, 1, active);

export function text(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, align: 'left'|'center'|'right' = 'center',
  role: TextRole = 'formula', font: 'math'|'serif'|'mono' = 'math', rise = 1) {
  g.text(value, x, y, size, role, {color, a, align, font, rise});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
  size = 30, color: string = P.white, a = 1, align: 'left'|'center'|'right' = 'left', rise = 1) {
  text(g, zh+' · '+en, x, y, size, color, a, align, 'anchor', 'math', rise);
}
export function token(g: Stage, word: string, cx: number, cy: number, w: number,
  h: number, color: string, a = 1, size = 32, lettering = 1) {
  g.glass([cx-w/2,cy-h/2,w,h], color, a);
  text(g,word,cx,cy,size,P.white,a*lettering,'center','sample','mono');
}
export function labelBox(g: Stage, label: string, box: Bounds, color: string, a = 1, size = 31) {
  g.glass(box,color,a);
  text(g,label,box[0]+box[2]/2,box[1]+box[3]/2,size,P.white,a,'center','anchor');
}
export function bracket(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.path([[x+w,y],[x,y],[x,y+h],[x+w,y+h]],color,2.5,a,true);
}
export const xy = (x: number, y: number, r: number, angle: number): Pt =>
  [x+r*Math.cos(angle), y-r*Math.sin(angle)];
const rim = Array.from({length:73},(_,i):Pt => [Math.cos(i*TAU/72),-Math.sin(i*TAU/72)]);
export function circle(g: Stage, x: number, y: number, r: number, color: string, a = 1, weight = 2) {
  if (a > 0) g.path(rim.map(([u,v])=>[x+r*u,y+r*v]),color,weight,a,true);
}
export function disc(g: Stage, x: number, y: number, r: number, a = 1) {
  if (a<=0) return;
  circle(g,x,y,r,P.axis,a);
  for (let i=0;i<12;i++) {
    const angle=TAU*i/12;
    const p=xy(x,y,r-(i%3===0?9:4),angle), q=xy(x,y,r+1,angle);
    g.line([...p,...q],i%3===0?P.white:P.axis,i%3===0?2.2:1.5,a);
  }
  g.line([x-r-9,y,x+r+11,y],P.axis,1.3,a);
  g.line([x,y-r-9,x,y+r+9],P.axis,1.3,a);
  g.dot(x,y,3,P.white,a);
}
export function arc(g: Stage, x: number, y: number, r: number, from: number, to: number,
  color: string, a = 1, weight = 4) {
  if (a<=0 || Math.abs(to-from)<.002) return;
  const n=Math.max(4,Math.ceil(Math.abs(to-from)*14));
  g.path(Array.from({length:n+1},(_,i)=>xy(x,y,r,mix(from,to,i/n))),color,weight,a,true);
}
export function needle(g: Stage, x: number, y: number, r: number, ang: number,
  color: string, a = 1, weight = 4, ghost = false) {
  const tip=xy(x,y,r,ang);
  g.line([x,y,...tip],color,weight,a,!ghost,true,ghost);
  if (!ghost) g.dot(...tip,Math.max(3,weight*.85),color,a,true);
}
export function brace(g: Stage,x1:number,x2:number,y:number,h:number,color:string,a=1) {
  g.path([[x1,y+h],[x1,y],[x2,y],[x2,y+h]],color,2.5,a,true);
}
export function wire(g:Stage,pts:Pt[],color:string,a=1,width=2.5) {
  g.path(pts,color,width,a,true);
}
export function pulse(g:Stage,pts:Pt[],u:number,color:string,a=1) {
  if (u<=0 || u>=1 || a<=0) return;
  const lengths=pts.slice(1).map(([x,y],j)=>Math.hypot(x-pts[j][0],y-pts[j][1]));
  let d=u*lengths.reduce((x,y)=>x+y,0);
  for(let j=0;j<lengths.length;j++){
    if(d<=lengths[j]) {
      const k=d/lengths[j];
      g.dot(mix(pts[j][0],pts[j+1][0],k),mix(pts[j][1],pts[j+1][1],k),5,color,a,true);
      return;
    }
    d-=lengths[j];
  }
}
