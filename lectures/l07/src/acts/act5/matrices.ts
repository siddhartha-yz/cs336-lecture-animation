// One colour follows an output-column index, then the matching input-row index.
import {type Bounds, type Clock, type Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {ranks} from '../apparatus';

export {P, ranks, ease, mix};
export type {Bounds, Clock, Stage};
export type Ink = (typeof P)[keyof typeof P];
export type Scene = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 32, delay = 0) =>
  ease((b.frame - b.row.cues[cue] - delay) / frames);
export const span = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const depart = (t: number) => 1 - ease(2 * t);
export const arrive = (t: number) => ease(2 * t - 1);

export function math(g: Stage, value: string, x: number, y: number, size: number,
                     ink: Ink = P.white, a = 1, align: Align = 'center') {
  g.text(value, x, y, size, 'formula', {font: 'math', color: ink, a, align});
}
export function code(g: Stage, value: string, x: number, y: number, size: number,
                     a = 1, align: Align = 'center', ink: Ink = P.white) {
  g.text(value, x, y, size, 'sample', {font: 'mono', color: ink, a, align});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size: number,
                     a = 1, align: Align = 'center', ink: Ink = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {font: 'math', align, color: ink, a, rise: a});
}
export function heading(g: Stage, b: Clock, zh: string, en: string) {
  term(g, zh, en, 174, 110, 54, on(b, 'open', 27), 'left');
}

// A few grid lines indicate the two tensor axes; the printed dimensions give
// the actual element counts. No sampled entries are invented for the matrices.
export function matrix(g: Stage, box: Bounds, ink: Ink, cols: number, rows: number, a = 1) {
  if (a <= 0) return;
  const [x, y, w, h] = box;
  g.data(box, ink, .87 * a);
  for (let j = 1; j < cols; j++) {
    const xx = x + w * j / cols;
    g.line([xx, y, xx, y+h], P.white, 1.1, .35*a);
  }
  for (let i = 1; i < rows; i++) {
    const yy = y + h * i / rows;
    g.line([x, yy, x+w, yy], P.white, 1.1, .35*a);
  }
}
export function pieces(g: Stage, box: Bounds, axis: 'column' | 'row', a = 1,
                       gap = 3, inks: readonly Ink[] = ranks) {
  const [x, y, w, h] = box;
  inks.forEach((ink, i) => {
    const count = inks.length;
    if (axis === 'column') {
      const width = (w - gap*(count-1))/count;
      matrix(g, [x+i*(width+gap), y, width, h], ink, 1, 2, a);
    } else {
      const height = (h - gap*(count-1))/count;
      matrix(g, [x, y+i*(height+gap), w, height], ink, 4, 1, a);
    }
  });
}
export function wire(g: Stage, x: number, y: number, endX: number, endY: number,
                     ink: Ink = P.lightCyan, a = 1, arrow = true) {
  g.line([x, y, endX, endY], ink, 2.4, a, arrow, true);
}
export function packet(g: Stage, x: number, y: number, endX: number, endY: number,
                       u: number, ink: Ink, a = 1, r = 6) {
  g.dot(mix(x,endX,u), mix(y,endY,u), r, ink, a * ease(u*12) * ease((1-u)*12));
}
export function widthBrace(g: Stage, x: number, right: number, y: number, ink: Ink, a = 1) {
  g.path([[x,y-8],[x,y],[right,y],[right,y-8]], ink, 2, a, true);
}
export function gelu(x: number) {
  // The usual tanh approximation of x Phi(x) suffices at display resolution.
  return .5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+.044715*x**3)));
}
export function geluPlot(g: Stage, x: number, y: number, w: number, h: number,
                         t: number, ink: Ink, a: number) {
  const sx = (v: number) => x + w*(v+3)/6;
  const sy = (v: number) => y - h*v/3;
  g.line([x,y,x+w,y], P.axis, 1.5, a);
  g.line([sx(0),y+12,sx(0),y-h-8], P.axis, 1.5, a);
  const points: [number,number][] = [];
  for (let i=0; i<=36; i++) {
    const v = -3+i/6;
    points.push([sx(v),sy(gelu(v))]);
  }
  g.path(points, ink, 3, a, true);
  const input = mix(-3,3,t);
  g.dot(sx(input), sy(gelu(input)), 6, ink, a);
}
