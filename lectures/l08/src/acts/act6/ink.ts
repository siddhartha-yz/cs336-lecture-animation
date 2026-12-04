import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

// Onsets and intervals refer to named words in the shot's 60 fps voice clock.
export function on(b: Clock, word: string, frames = 32) {
  return ease((b.frame - b.row.cues[word]) / frames);
}
export function between(b: Clock, from: string, to: string) {
  return ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
}
export function text(g: Stage, value: string, x: number, y: number, size: number,
    color: string = P.white, a = 1, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {color, a, align, font: 'math'});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left', color: string = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {color, align, a, rise: ease(a / .8), font: 'math'});
}
export function bracket(g: Stage, x: number, end: number, y: number, ink: string, a = 1, lip = 9) {
  g.path([[x, y + lip], [x, y], [end, y], [end, y + lip]], ink, 2, a, true);
}
// Travel by distance along the wire, so packets move continuously through its corners.
export function packet(g: Stage, path: Point[], progress: number, color: string, a = 1, r = 7) {
  if (progress <= 0 || progress >= 1 || a <= 0) return;
  const lengths = path.slice(1).map(([x,y], i) => Math.hypot(x-path[i][0], y-path[i][1]));
  let distance = progress * lengths.reduce((sum, length) => sum + length, 0);
  for (const [i, length] of lengths.entries()) {
    if (length > 0 && distance <= length) {
      const u = distance / length;
      const x = mix(path[i][0], path[i+1][0], u), y = mix(path[i][1], path[i+1][1], u);
      const alpha = a * ease(progress / .06) * ease((1-progress) / .06);
      g.dot(x, y, r+5, color, alpha * .22);
      g.dot(x, y, r, color, alpha);
      return;
    }
    distance -= length;
  }
}
