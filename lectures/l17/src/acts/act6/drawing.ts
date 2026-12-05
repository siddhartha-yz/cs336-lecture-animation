import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];

export function anchor(g: Stage, x: number, y: number, words: string, ink: string, a = 1) {
  g.line([x, y - 15, x, y + 15], ink, 4, a);
  g.text(words, x + 23, y, 28, 'anchor', {align: 'left', a});
}

export function note(g: Stage, x: number, y: number, words: string, size = 27, a = 1) {
  g.text(words, x, y, size, 'sample', {a});
}

export function box(g: Stage, x: number, y: number, w: number, h: number,
    words: string, ink: string, a = 1, size = 29) {
  g.glass([x, y, w, h], ink, a);
  note(g, x + w / 2, y + h / 2, words, size, a);
}

// A single stylized frame. Repetition with increasing phase depicts the same moving object.
export function film(g: Stage, x: number, y: number, w: number, h: number, phase: number, a = 1) {
  g.glass([x, y, w, h], P.cyan, a);
  const floor = y + h * .77;
  g.line([x + 10, floor, x + w - 10, floor], P.cyan, 1.8, a);
  g.dot(x + w * (.22 + .56 * phase), floor - h * (.12 + .36 * Math.sin(Math.PI * phase)),
    h * .075, P.white, a, true);
}

export function curve(g: Stage, start: Point, control: Point, end: Point, ink: string, a = 1, t = 1) {
  const points: Point[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i * t / 32, v = 1 - u;
    points.push([v*v*start[0] + 2*u*v*control[0] + u*u*end[0],
      v*v*start[1] + 2*u*v*control[1] + u*u*end[1]]);
  }
  g.path(points, ink, 3, a, true);
}

export function cross(g: Stage, x: number, y: number, r: number, a: number) {
  g.line([x-r,y-r,x+r,y+r], P.coral, 4, a);
  g.line([x-r,y+r,x+r,y-r], P.coral, 4, a);
}

