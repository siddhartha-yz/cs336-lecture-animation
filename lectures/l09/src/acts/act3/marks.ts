import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [x: number, y: number];
export type Plot = {left: number; right: number; top: number; bottom: number};
export type Painter = (g: Stage, clock: Clock) => void;

export function enter(b: Clock, word: string, frames = 26) {
  return b.fade(word, frames / 60);
}
export function until(b: Clock, word: string, frames = 20) {
  return ease((b.row.cues[word] - b.frame) / frames);
}
export function travel(b: Clock, from: string, to: string) {
  const start = b.row.cues[from];
  return ease((b.frame - start) / (b.row.cues[to] - start));
}
export function ink(g: Stage, value: string, x: number, y: number, size = 29, a = 1,
  align: 'left' | 'center' | 'right' = 'center', color: string = P.white, role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {a, align, color, font: 'math'});
}
export function anchor(g: Stage, b: Clock, cue: string, next: string | null, words: string,
  x: number, y: number, size = 33, align: 'left' | 'center' | 'right' = 'left') {
  const rise = enter(b, cue);
  g.text(words, x, y, size, 'anchor', {font: 'math', rise, align, a: next ? until(b, next) : 1});
}
export function credit(g: Stage, value: string, x: number, y: number, a: number, color: string = P.white) {
  g.text(value, x, y, 19, 'source', {align: 'right', font: 'serif', a, color});
}
export function windowLabel(g: Stage, box: Bounds, name: string, color: string, a: number, size = 29) {
  const [x,y,w,h] = box;
  g.glass(box, color, a);
  ink(g, name, x+w/2, y+h/2, size, a);
}
export function axes(g: Stage, p: Plot, a = 1, color: string = P.axis) {
  g.path([[p.left,p.top],[p.left,p.bottom],[p.right,p.bottom]], color, 2, a, true);
}
export function curve(g: Stage, fn: (t: number) => Point, color: string, a: number,
  from = 0, to = 1, stroke = 4, dashed = false, samples = 44) {
  if (a <= 0 || to <= from) return;
  const points: Point[] = [];
  for (let i=0; i<=samples; i++) points.push(fn(mix(from,to,i/samples)));
  g.path(points, color, stroke, a, true, dashed);
}
export function ring(g: Stage, x: number, y: number, r: number, color: string, a: number, stroke = 2.5) {
  curve(g, t => [x+r*Math.cos(2*Math.PI*t), y+r*Math.sin(2*Math.PI*t)], color, a, 0, 1, stroke, false, 32);
}
export function observed(g: Stage, x: number, y: number, color: string, a = 1, r = 6.5, edge: string = P.white) {
  g.dot(x, y, r+1.2, edge, a, true);
  g.dot(x, y, r, color, .92*a, true);
}
export function contact(g: Stage, x: number, y: number, color: string, a: number) {
  g.path([[x-10,y-18],[x,y-5],[x+10,y-18]], color, 3, a, true);
}
export function bracket(g: Stage, x1: number, x2: number, y: number, depth: number, color: string, a: number) {
  g.path([[x1,y],[x1,y+depth],[x2,y+depth],[x2,y]], color, 2.3, a, true);
}
// An unfolded mixture has one fixed total length. Both margins live outside the moving boundary.
export function mixtureTape(g: Stage, x: number, y: number, width: number, h: number, q: number, a: number) {
  const split=x+width*q, right=x+width;
  g.data([x,y,width*q,h],P.cyan,.87*a);
  g.data([split,y,right-split,h],P.purple,.87*a);
  for(let i=1;i<24;i++){
    const xx=x+width*i/24;
    g.line([xx,y+h*.65,xx,y+h-2],P.white,1,a*.78);
  }
  g.path([[split-9,y-15],[split,y-3],[split+9,y-15]],P.gold,3.6,a,true);
  g.line([split,y-2,split,y+h+8],P.gold,3.6,a,false,true);
}
