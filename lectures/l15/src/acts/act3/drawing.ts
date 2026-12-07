import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export function on(b: Clock, cue: string, frames = 36): number {
  return ease((b.frame - b.row.cues[cue]) / frames);
}

export function ink(
  g: Stage,
  text: string,
  x: number,
  y: number,
  size = 30,
  a = 1,
  color: string = P.white,
  align: 'left' | 'right' | 'center' = 'center',
  weight: 400 | 700 = 400,
) {
  g.text(text, x, y, size, 'formula', {a, color, align, font: 'math', weight});
}

export function gloss(
  g: Stage,
  text: string,
  x: number,
  y: number,
  size = 24,
  a = 1,
  color: string = P.gloss,
  align: 'left' | 'right' | 'center' = 'center',
) {
  g.text(text, x, y, size, 'gloss', {a, color, align, font: 'serif'});
}

export function mono(
  g: Stage,
  text: string,
  x: number,
  y: number,
  size = 25,
  a = 1,
  color: string = P.lightCyan,
  align: 'left' | 'right' | 'center' = 'center',
) {
  g.text(text, x, y, size, 'sample', {a, color, align, font: 'mono'});
}

export function source(g: Stage, text: string, a = 1) {
  g.text(text, 1810, 858, 20, 'source', {align: 'right', color: P.gloss, a: a * 0.85});
}

export function curve(
  g: Stage,
  point: (t: number) => Point,
  t: number,
  color: string,
  width = 3.5,
  a = 1,
  dashed = false,
  main = false,
) {
  if (t <= 0 || a <= 0) return;
  const points = Array.from({length: 49}, (_, i) => point((t * i) / 48));
  g.path(points, color, width, a, main, dashed);
}

export function cubic(start: Point, c1: Point, c2: Point, end: Point) {
  return (t: number): Point => {
    const coord = (axis: 0 | 1) =>
      mix(
        mix(mix(start[axis], c1[axis], t), mix(c1[axis], c2[axis], t), t),
        mix(mix(c1[axis], c2[axis], t), mix(c2[axis], end[axis], t), t),
        t,
      );
    return [coord(0), coord(1)];
  };
}

// Restrained luminous hero bead (glow 5..8 ONLY on 1-2 moving focal dots per frame).
export function heroBead(g: Stage, xy: Point, r: number, color: string, a = 1, glow = 7) {
  if (a <= 0 || r <= 0) return;
  g.dot(xy[0], xy[1], r, color, a, true, glow);
  g.dot(xy[0], xy[1], r * 0.42, P.white, a, false, 0);
}

// Crisp un-glowed reference node dot.
export function softDot(g: Stage, xy: Point, r: number, color: string, a = 1, main = false) {
  if (a <= 0 || r <= 0) return;
  g.dot(xy[0], xy[1], r, color, a, main, 0);
  g.dot(xy[0], xy[1], r * 0.36, P.white, a * 0.9, false, 0);
}
