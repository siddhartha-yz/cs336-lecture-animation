import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {ranks} from '../apparatus';

export {Clock, Stage, clamp, ease, mix, P, ranks};
export type Ink = (typeof P)[keyof typeof P];
export type Scene = (g: Stage, b: Clock) => void;
export type Point = [number, number];
export const four = [0, 1, 2, 3] as const;

// Cue origins are local word onsets from the signed 60 fps table. The longer
// spans describe physical travel between two words, including any pauses.
export const on = (b: Clock, cue: string, frames = 20, offset = -7) =>
  ease((b.frame - b.row.cues[cue] - offset) / frames);
export const span = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const leave = (t: number) => 1 - ease(2 * t);
export const enter = (t: number) => ease(2 * t - 1);
export const inFlight = (t: number) => ease(t / .10) * ease((1 - t) / .10);

export function text(g: Stage, value: string, x: number, y: number, size: number,
  color: Ink = P.white, a = 1, align: Text['align'] = 'center', font: Text['font'] = 'math') {
  g.text(value, x, y, size, font === 'mono' ? 'sample' : 'formula', {color, a, align, font});
}
export function heading(g: Stage, b: Clock, zh: string, en: string) {
  g.text(g.bilingual ? zh + ' · ' + en : en, 185, 120, 54, 'anchor',
    {align: 'left', font: 'math', rise: ease((b.frame + 1) / 27)});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 30,
  a = 1, align: Text['align'] = 'center', color: Ink = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : en, x, y, size, 'anchor',
    {align, color, a, font: 'math', rise: Math.min(1, a * 2)});
}
export function code(g: Stage, value: string, x: number, y: number, size = 30, a = 1, color: Ink = P.white) {
  text(g, value, x, y, size, color, a, 'left', 'mono');
}
// Separate glyphs keep indices and the mean accent in the bundled math face.
export function indexed(g: Stage, base: string, sub: string, x: number, y: number, size: number,
  color: Ink = P.white, a = 1) {
  text(g, base, x, y, size, color, a, 'right');
  text(g, sub, x+2, y+size*.27, Math.max(20, size*.63), color, a, 'left');
}
export function meanGradient(g: Stage, x: number, y: number, size: number, color: Ink, a = 1) {
  text(g, 'g', x, y, size, color, a);
  g.line([x-size*.22, y-size*.43, x+size*.22, y-size*.43], color, 2, a);
}
export function matrix(g: Stage, [x, y, w, h]: Bounds, color: Ink, a = 1, edge: Ink = color) {
  g.glass([x, y, w, h], color, a);
  for (const i of [1, 2, 3]) {
    g.line([x + w*i/4, y, x + w*i/4, y + h], color, 1.3, a * .60);
    g.line([x, y + h*i/4, x + w, y + h*i/4], color, 1.3, a * .60);
  }
  if (edge !== color) g.rect([x, y, w, h], edge, 1.8, a);
}
export function bracket(g: Stage, x1: number, x2: number, y: number, tick: number, color: Ink, a = 1) {
  g.path([[x1, y + tick], [x1, y], [x2, y], [x2, y + tick]], color, 2, a, true);
}
