import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type {Bounds};
export type Point = [number, number];
export type Scene = (g: Stage, clock: Clock) => void;
type Align = 'left' | 'center' | 'right';

// Cue names address the English word onsets in the act's signed frame table.
export function on(b: Clock, cue: string, frames = 26) {
  return b.fade(cue, frames / 60);
}
export function before(b: Clock, cue: string, frames = 24) {
  return ease((b.row.cues[cue] - b.frame) / frames);
}
export function between(b: Clock, first: string, last: string) {
  const cues = b.row.cues;
  return ease((b.frame - cues[first]) / (cues[last] - cues[first]));
}

export function math(g: Stage, value: string, x: number, y: number, size = 36,
    color: string = P.white, a = 1, align: Align = 'center') {
  g.text(value, x, y, size, 'formula', {font: 'math', align, color, a});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
    a = 1, rise = 1, align: Align = 'left', size = 38) {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {font: 'math', align, a, rise});
}
export function tile(g: Stage, box: Bounds, color: string, a = 1) {
  if (box[2] > 0 && box[3] > 0) g.data(box, color, .88 * a);
}
export function hBracket(g: Stage, left: number, right: number, y: number,
    hook: number, color: string, a = 1) {
  g.path([[left, y + hook], [left, y], [right, y], [right, y + hook]], color, 2, a, true);
}
export function vBracket(g: Stage, x: number, top: number, bottom: number,
    hook: number, color: string, a = 1) {
  g.path([[x + hook, top], [x, top], [x, bottom], [x + hook, bottom]], color, 2, a, true);
}
export function fraction(g: Stage, top: string, bottom: string, cx: number,
    y: number, width: number, size: number, a = 1, color: string = P.white) {
  math(g, top, cx, y - size, size, color, a);
  g.line([cx - width / 2, y, cx + width / 2, y], color, 2, a, false, true);
  math(g, bottom, cx, y + size, size, color, a);
}

// The port stays fixed. A packet fades in there and retires at the receiving port.
export function packet(g: Stage, from: Point, to: Point, t: number, color: string, a = 1) {
  const opacity = ease(t / .1) * ease((1 - t) / .1) * a;
  g.dot(mix(from[0], to[0], t), mix(from[1], to[1], t), 6.5, color, opacity, true);
}
