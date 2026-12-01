import {PALETTE as P} from '../theme/palette';
import {ease, Stage} from '../stage';

// Coordinate system shared by both shots. The left rail and the knife never
// change sides, even when an ID travels back to its original letters.
export const L = 248, R = 1672, span = R - L, gateX = 950;
export const inks = [P.cyan, P.purple, P.green] as const;
export const tokenInk = (i: number) => inks[i % inks.length];
export const move = (age: number, frames: number) => ease(age / frames);
export const letter = (g: Stage, s: string, x: number, y: number, size: number, a = 1, color: string = P.white) =>
  g.text(s, x, y, size, 'sample', {font: 'mono', a, color});
export const id = (g: Stage, value: number | string, x: number, y: number, size: number, a = 1, color: string = P.white) =>
  g.text(String(value), x, y, size, 'number', {font: 'mono', a, color});
export const label = (g: Stage, value: string, x: number, y: number, a = 1, color: string = P.white,
  align: 'left' | 'center' | 'right' = 'left', size = 31) =>
  g.text(value, x, y, size, 'anchor', {a, color, align, font: /[\u3400-\u9fff]/.test(value) ? 'serif' : 'math'});

// A pair of sharpened index marks rather than a box standing in for the algorithm.
export function knife(g: Stage, x: number, y: number, a: number, stroke = 1) {
  for (const sign of [-1, 1]) {
    const side = x + sign * 11;
    g.path([[side + sign*22, y-87], [side, y-64], [side, y-15]], P.gold, 3.4, a, true);
    g.path([[side, y+18], [side, y+66], [side-sign*9, y+83]], P.gold, 3.4, a, true);
  }
  g.line([x-20,y,x+20,y], P.gold, 2.4, a*.75*stroke);
}
