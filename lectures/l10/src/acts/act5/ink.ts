import {type Clock, type Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type {Stage};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 32, delay = 0) =>
  ease((b.frame - b.row.cues[cue] - delay) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function math(g: Stage, s: string, x: number, y: number, size = 32,
  a = 1, color: string = P.white, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {a, color, align, font: 'math'});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number,
  a = 1, size = 38, align: Align = 'left') {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {a, align, font: 'math', rise: a});
}

export function source(g: Stage, authors: string, a: number) {
  g.text(authors, 1712, 841, 22, 'source', {align: 'right', font: 'math', a});
}

export function bracket(g: Stage, left: number, right: number, y: number,
  color: string, a: number, tick = -13) {
  g.path([[left, y + tick], [left, y], [right, y], [right, y + tick]], color, 2.4, a, true);
}

// A packet travels by path length, including the vertical parts of a routed read.
export function packet(g: Stage, path: Point[], u: number, color: string, a = 1, radius = 7) {
  if (u <= 0 || u >= 1 || a <= 0) return;
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let distance = u * lengths.reduce((sum, n) => sum + n, 0);
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (distance <= length && length > 0) {
      const x = mix(path[i][0], path[i + 1][0], distance / length);
      const y = mix(path[i][1], path[i + 1][1], distance / length);
      const alpha = a * ease(u / .07) * ease((1 - u) / .07);
      g.dot(x, y, radius + 5, color, .18 * alpha);
      g.dot(x, y, radius, color, alpha);
      return;
    }
    distance -= length;
  }
}

export function node(g: Stage, value: string, x: number, y: number, width: number,
  height: number, color: string, a = 1, size = 34) {
  g.glass([x, y, width, height], color, a);
  math(g, value, x + width / 2, y + height / 2, size, a);
}
