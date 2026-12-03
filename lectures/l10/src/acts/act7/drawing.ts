import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

// The brief highlight crosses half intensity on the signed word onset.
// Travelling objects use the entire interval between two spoken landmarks.
export function on(b: Clock, word: string, frames = 18) {
  return ease((b.frame - b.row.cues[word] + Math.min(8, frames / 2)) / frames);
}
export function before(b: Clock, word: string, frames = 22) {
  // Clear the old ink by the first possible frame of the incoming highlight.
  return ease((b.row.cues[word] - 8 - b.frame) / frames);
}
export function move(b: Clock, from: string, to: string) {
  const start = b.row.cues[from];
  return ease((b.frame - start) / (b.row.cues[to] - start));
}
export function ink(g: Stage, text: string, x: number, y: number, size = 32, a = 1,
    color: string = P.white, align: Align = 'center') {
  g.text(text, x, y, size, 'formula', {font: 'math', align, a, color});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number,
    a = 1, align: Align = 'left', size = 36) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {font: 'math', a, align, rise: a});
}
export function tile(g: Stage, box: Bounds, label: string, color: string, a = 1, size = 32) {
  g.glass(box, color, a);
  ink(g, label, box[0] + box[2] / 2, box[1] + box[3] / 2, size, a);
}
export function bracket(g: Stage, x: number, end: number, y: number, lip: number,
    color: string, a = 1) {
  g.path([[x, y + lip], [x, y], [end, y], [end, y + lip]], color, 2, a, true);
}
export function diamond(g: Stage, x: number, y: number, r: number, c: string, a: number) {
  g.path([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]], c, 3, a, true);
}

// The tip runs at a uniform distance along the wire, including at elbows.
export function trace(g: Stage, route: Point[], t: number, color: string, a = 1, radius = 6) {
  const lengths = route.slice(1).map(([x,y],i) => Math.hypot(x-route[i][0], y-route[i][1]));
  let remaining = clamp(t) * lengths.reduce((sum,len) => sum + len, 0);
  const drawn: Point[] = [route[0]];
  for (const [i, length] of lengths.entries()) {
    if (remaining <= length) {
      const u = length > 0 ? remaining / length : 0;
      drawn.push([mix(route[i][0], route[i+1][0], u), mix(route[i][1], route[i+1][1], u)]);
      break;
    }
    drawn.push(route[i+1]);
    remaining -= length;
  }
  g.path(drawn, color, 3, a * ease(t / .035), true);
  const [x,y] = drawn[drawn.length-1];
  const light = a * ease(t / .055) * ease((1-t) / .065);
  g.dot(x, y, radius+5, color, .18*light);
  g.dot(x, y, radius, color, light);
}
