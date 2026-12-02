// Act-local instruments. All distances are in the 1920 × 1080 film plane;
// motion takes its origin from the spoken-word cues in this shard's cut.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Pt = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;

function cueFrame(b:Clock,key:string) {
  const cue=b.row.cues[key];
  if(cue===undefined)throw Error(b.row.id+': unknown cue '+key);
  return cue;
}
export const at = (b: Clock, cue: string, length = 26, offset = 0) =>
  ease((b.frame - cueFrame(b,cue) - offset) / length);
export const during = (b: Clock, a: string, z: string) =>
  clamp((b.frame - cueFrame(b,a)) / (cueFrame(b,z) - cueFrame(b,a)));
export function txt(g: Stage, value: string, x: number, y: number, size = 30,
  ink: Ink = P.white, a = 1, align: 'left'|'center'|'right' = 'center', role: TextRole = 'anchor', rise = 1) {
  g.text(value, x, y, size, role, {color: ink, a, align, font: 'math', rise});
}
export function mono(g: Stage, value: string, x: number, y: number, size = 26,
  a = 1, align: 'left'|'center'|'right' = 'left') {
  g.text(value, x, y, size, 'sample', {font:'mono', align, a});
}
export function ref(g: Stage, value: string, x: number, y: number, a = 1, color: Ink = P.white) {
  g.text(value, x, y, 21, 'source', {font:'serif', align:'right', a, color});
}
export function line(g: Stage, x: number, y: number, X: number, Y: number,
  ink: Ink = P.axis, a = 1, width = 2, dashed = false, arrow = false) {
  g.line([x,y,X,Y],ink,width,a,arrow,true,dashed);
}
export function dot(g: Stage, x: number, y: number, r: number, ink: Ink, a = 1) {
  g.dot(x,y,r,ink,a,true);
}
// Dimension lines, not label underlines: the end caps specify the measured span.
export function span(g: Stage, x: number, X: number, y: number, ink: Ink, a = 1, cap = 8) {
  line(g,x,y,X,y,ink,a); line(g,x,y-cap,x,y+cap,ink,a); line(g,X,y-cap,X,y+cap,ink,a);
}
// Sample a parameterized curve only to its moving pen. A fractional last sample
// avoids a stepping tip at slow speeds, in both Chromium and native Skia.
export function curve(g: Stage, fn: (t: number) => Pt, u: number, ink: Ink,
  width = 3, a = 1, dashed = false, n = 64) {
  if (u <= 0 || a <= 0) return;
  u=clamp(u);
  const pts: Pt[]=[];
  for (let i=0;i<n && i<n*u;i++) pts.push(fn(i/n));
  pts.push(fn(u)); g.path(pts,ink,width,a,true,dashed);
}
export const logX = (r: number, lo: number, hi: number, x: number, w: number) =>
  x+w*Math.log(r/lo)/Math.log(hi/lo);
export function tick(g: Stage, x: number, y: number, value: string, a=1, color: Ink=P.white) {
  line(g,x,y,x,y+10,P.axis,a); txt(g,value,x,y+41,25,color,a);
}
export function dim(g: Stage, base: string, sub: string, x: number, y: number, a=1, ink: Ink=P.white) {
  txt(g,base,x,y,46,ink,a,'left','formula');
  txt(g,sub,x+25,y+14,23,ink,a,'left','formula');
}
export function fraction(g: Stage, numerator: string, denominator: string, x: number, y: number,
  w: number, a=1, ink: Ink=P.white, size=34) {
  txt(g,numerator,x,y-31,size,ink,a,'center','formula');
  line(g,x-w/2,y,x+w/2,y,ink,a,2);
  txt(g,denominator,x,y+33,size,ink,a,'center','formula');
}
