import {Clock, Stage, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

// Scene times are the signed, shot-local word onsets in cut.json.
export function on(b: Clock, word: string, duration = 32, offset = 0) {
  return ease((b.frame - b.row.cues[word] - offset) / duration);
}
export function span(b: Clock, from: string, to: string) {
  return ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
}
export const read = (b: Clock, word: string) => on(b, word, 16, -8);
export const focus = (strength: number) => mix(.18, 1, strength);

export function label(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left', color: string = P.white) {
  g.text(value, x, y, size, 'sample', {font:'math', align, color, a});
}
export function code(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left') {
  g.text(value, x, y, size, 'sample', {font:'mono', align, a});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
    size: number, a = 1, align: Align = 'left') {
  g.text(g.bilingual ? zh+' · '+en : zh, x, y, size, 'anchor',
    {font:'math', align, rise:ease(a/.18), a});
}
export function source(g: Stage, value: string, x: number, y: number, a = 1) {
  g.text(value, x, y, 21, 'source', {align:'right', font:'math', a});
}
export function glass(g: Stage, box: Bounds, color: string, a = 1) {
  g.glass(box, color, a * (.36 / .38));
}
export function solid(g: Stage, box: Bounds, color: string, a = 1) {
  g.data(box, color, a * .86);
}
export function brackets(g: Stage, x: number, y: number, w: number, h: number,
    a = 1, color: string = P.gold, cap = 22) {
  const tip = Math.min(cap, w / 4);
  g.path([[x+tip,y],[x,y],[x,y+h],[x+tip,y+h]],color,3,a,true);
  g.path([[x+w-tip,y],[x+w,y],[x+w,y+h],[x+w-tip,y+h]],color,3,a,true);
}

// A single rail is used for the wire, its growing tip, and the travelling piece.
function pointAt(from: Point, to: Point, u: number): Point {
  return [mix(from[0],to[0],u),mix(from[1],to[1],ease(u))];
}
export function wire(g: Stage, from: Point, to: Point, color: string, a = 1, end = 1) {
  if (a <= 0 || end <= 0) return;
  const points: Point[] = [];
  for (let i=0; i<=24; i++) points.push(pointAt(from,to,end*i/24));
  g.path(points,color,2.5,a,true);
}
export function shuttle(g: Stage, from: Point, to: Point, u: number, color: string, a = 1) {
  const [x,y] = pointAt(from,to,u);
  solid(g,[x-12,y-5,24,10],color,a*ease(u/.08)*ease((1-u)/.08));
}
export function tick(g: Stage, x: number, y: number, a = 1) {
  g.line([x,y-7,x,y+7],P.axis,1.5,a);
}
