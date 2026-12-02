import {Clock, Stage, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Ink = typeof P[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

// A word onset is the centre of a short transition. Longer movements travel
// between two named points on that same spoken clock.
function wordFrame(b: Clock, cue: string) {
  const frame=b.row.cues[cue];
  if(frame===undefined)throw Error(b.row.id+': missing word cue '+cue);
  return frame;
}
export const on = (b: Clock, cue: string, frames = 24) =>
  ease((b.frame - wordFrame(b,cue) + Math.min(8, frames / 2)) / frames);
export function between(b: Clock, from: string, to: string) {
  const start=wordFrame(b,from);
  return ease((b.frame-start)/(wordFrame(b,to)-start));
}
export const seen = (a: number, floor = .20) => floor + (1 - floor) * a;

export function label(g: Stage, s: string, x: number, y: number, size = 29, color: Ink = P.white,
                      a = 1, align: Align = 'left') {
  g.text(s, x, y, size, 'anchor', {font: /[\u3400-\u9fff]/.test(s) ? 'serif' : 'math',
    a, color, align, rise: a < .98 && /[\u3400-\u9fff]/.test(s) ? .6 + .4*a : 1});
}
export function code(g: Stage, s: string, x: number, y: number, size = 28, color: Ink = P.white,
                     a = 1, align: Align = 'left') {
  g.text(s, x, y, size, 'sample', {font: 'mono', color, a, align});
}
export function math(g: Stage, s: string, x: number, y: number, size = 40, color: Ink = P.white,
                     a = 1, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {font: 'math', color, a, align});
}
export function source(g: Stage, s: string, x: number, y: number, a = 1, color: Ink = P.gloss, size = 20) {
  g.text(s, x, y, size, 'source', {font: 'serif', color, a, align: 'right'});
}
// A dimension line: the signed height makes the ticks face the object.
export function span(g: Stage, x: number, X: number, y: number, h: number, color: Ink, a = 1) {
  g.path([[x,y+h],[x,y],[X,y],[X,y+h]],color,2,a,true);
}
export function tiles(g: Stage, x: number, y: number, cols: number, rows: number,
                      dx: number, dy: number, color: Ink, a: number, gap = 2) {
  for (let r=0; r<rows; r++) for (let c=0; c<cols; c++)
    g.data([x+c*dx,y+r*dy,dx-gap,dy-gap],color,a);
}
// A continuous bank with pitch marks. Divisions describe positions; they do
// not allocate a rectangle per scalar in a 1,024-element vector.
export function bank(g: Stage, [x,y,w,h]: Bounds, n: number, color: Ink, a = 1) {
  g.glass([x,y,w,h],color,a);
  for (let i=1; i<n; i++) g.line([x+w*i/n,y+2,x+w*i/n,y+h-2],color,1,a*.7);
}
export function arrow(g: Stage, x: number, y: number, X: number, Y: number, color: Ink, a = 1) {
  g.line([x,y,X,Y],color,2.5,a,true,true);
}
export function pulse(g: Stage, x: number, y: number, X: number, Y: number, t: number, c: Ink, a = 1) {
  g.dot(mix(x,X,t),mix(y,Y,t),5.5,c,a*Math.sin(Math.PI*t),true);
}
