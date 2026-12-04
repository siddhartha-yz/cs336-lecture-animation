import {ease, mix, type Clock, type Stage, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type {Stage};
export type Scene = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';
type Point = [number, number];

// cut.json carries the word onsets from intake/l13/word-timings.json into both engines.
// Numeric ink straddles the onset by six frames.
export const on = (b: Clock, cue: string, span = 36, offset = 0) =>
  ease((b.frame - b.row.cues[cue] - offset) / span);
export const read = (b: Clock, cue: string) => on(b, cue, 12, -6);
export const travel = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const lit = (t: number) => mix(.18, 1, t);

export function ink(g: Stage, value: string, x: number, y: number, size = 34,
  color: string = P.white, a = 1, align: Align = 'center', mono = false) {
  g.text(value, x, y, size, 'sample', {color, a, align, font: mono ? 'mono' : 'math'});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
  size = 28, a = 1, align: Align = 'left', color: string = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {a, color, align, rise: ease(a/.18), font: 'math'});
}

// Open sides let the same reader enclose a word, a page or a measured span.
export function brackets(g: Stage, [x,y,w,h]: Bounds, a = 1, color: string = P.gold, arm = 18) {
  g.path([[x+arm,y],[x,y],[x,y+h],[x+arm,y+h]], color, 3, a, true);
  g.path([[x+w-arm,y],[x+w,y],[x+w,y+h],[x+w-arm,y+h]], color, 3, a, true);
}
export function span(g: Stage, x: number, end: number, y: number, depth: number, a = 1, color: string = P.gold) {
  g.path([[x,y],[x,y+depth],[end,y+depth],[end,y]],color,2.5,a,true);
}

// A horizontal tangent at both ports lets several paths enter a common binding.
export function along(x: number, y: number, X: number, Y: number, t: number): Point {
  return [mix(x,X,t), mix(y,Y,ease(t))];
}
export function binding(g: Stage, x: number, y: number, X: number, Y: number,
  color: string, a: number, progress = 1, width = 2) {
  if (a <= 0 || progress <= 0) return;
  const points: Point[] = [];
  for (let i=0; i<=20; i++) points.push(along(x,y,X,Y,progress*i/20));
  g.path(points,color,width,a,true);
}
export function bead(g: Stage, x: number, y: number, a: number, color: string = P.gold, side = 11) {
  g.data([x-side/2,y-side/2,side,side],color,.86*a);
}
