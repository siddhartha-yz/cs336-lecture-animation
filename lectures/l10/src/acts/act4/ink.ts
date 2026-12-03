import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, Stage, clamp, ease, mix};
export type Scene = (g: Stage, b: Clock) => void;
export type XY = [number, number];
type Align = 'left' | 'right' | 'center';
type Term = readonly [string, string];

export const at = (b: Clock, cue: string, duration = 27) => ease((b.frame - b.row.cues[cue]) / duration);
export const span = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));

export function math(g: Stage, value: string, x: number, y: number, size = 35,
  color: string = P.white, a = 1, align: Align = 'center') {
  g.text(value, x, y, size, 'formula', {font: 'math', color, a, align});
}

export function term(g: Stage, pair: Term, a: number, x = 206, y = 100) {
  g.text(g.bilingual ? pair.join(' · ') : pair[0], x, y, 43, 'anchor',
    {font: 'math', align: 'left', a, rise: a});
}

export function heading(g: Stage, b: Clock, first: Term, next: Term, cue: string) {
  const transition = at(b, cue, 50);
  term(g, first, 1 - ease(transition * 2));
  term(g, next, ease(transition * 2 - 1));
}

export function glass(g: Stage, box: Bounds, label: string, color: string, a = 1, size = 36) {
  g.glass(box, color, a);
  math(g, label, box[0] + box[2] / 2, box[1] + box[3] / 2, size, P.white, a);
}

export function brace(g: Stage, left: number, right: number, y: number, color: string, a = 1) {
  g.path([[left, y - 10], [left, y], [right, y], [right, y - 10]], color, 2, a, true);
}

export function fraction(g: Stage, x: number, y: number, width: number, top: string,
  bottom: string, a = 1, color: string = P.white, size = 42) {
  math(g, top, x, y - 45, size, color, a);
  g.line([x - width / 2, y, x + width / 2, y], color, 2.1, a, false, true);
  math(g, bottom, x, y + 47, size, color, a);
}

export function openPoint(g: Stage, x: number, y: number, r: number, color: string, a = 1, dashed = false) {
  if (a <= 0) return;
  g.dot(x, y, r, P.bg, a);
  const points: XY[] = Array.from({length: 33}, (_, i) =>
    [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16)]);
  g.path(points, color, 2.6, a, true, dashed);
}

export function ribbon(g: Stage, x: number, y: number, w: number, h: number,
  groups: number, color: string, a: number) {
  if (a <= 0 || w <= 0) return;
  g.data([x, y, w, h], color, .87 * a);
  for (let j = 1; j < groups; j++) {
    const xx = x + w * j / groups;
    g.line([xx, y + 1, xx, y + h - 1], P.bg, 1.5, .78 * a);
  }
}
