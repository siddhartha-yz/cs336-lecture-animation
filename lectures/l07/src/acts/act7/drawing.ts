import {Clock, Stage, clamp, ease, mix, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {ranks} from '../apparatus';

export {Clock, Stage, P, clamp, ease, mix, ranks};
export type Ink = (typeof P)[keyof typeof P];
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;

// The first light on a mechanism falls on the named word. Its travel takes
// place over the subsequent clause, independently of the render frame rate.
export const on = (b: Clock, cue: string, frames = 26, offset = 0) =>
  ease((b.frame - b.row.cues[cue] - offset + 6) / frames);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
export const along = (a: Point, z: Point, u: number): Point =>
  [mix(a[0], z[0], u), mix(a[1], z[1], u)];

export function label(g: Stage, value: string, x: number, y: number, size = 28,
                      color: Ink = P.white, a = 1, align: Text['align'] = 'center',
                      font: Text['font'] = 'math') {
  const han = /\p{Script=Han}/u.test(value);
  g.text(value, x, y, size, font === 'mono' ? 'sample' : 'anchor',
    {color, a, align, font: han ? 'serif' : font, rise: han ? clamp(a * 1.8) : 1});
}
export function heading(g: Stage, b: Clock) {
  const [zh, en] = b.row.title.split(' · ');
  label(g, zh, 210, 103, 54, P.white, 1, 'left');
  if (g.bilingual) label(g, en, 213, 170, 30, P.lightCyan, 1, 'left');
}
export function chip(g: Stage, center: Point, w: number, h: number, ink: Ink,
                     name: string, a = 1, size = 28) {
  const [x, y] = center;
  g.glass([x - w / 2, y - h / 2, w, h], ink, a);
  label(g, name, x, y, size, P.white, a);
}
// Set the index on its own baseline using glyphs in the bundled math font.
// joint is the right edge of the base symbol, e.g. the S in S with index 3.
export function indexed(g: Stage, base: string, index: string, joint: number,
                        y: number, size: number, color: Ink, a: number) {
  g.text(base, joint, y, size, 'formula', {font: 'math', color, a, align: 'right'});
  g.text(index, joint + 2, y + 8, 20, 'formula', {font: 'math', color, a, align: 'left'});
}
export function light(g: Stage, [x, y]: Point, ink: Ink, a = 1, r = 7) {
  g.dot(x, y, r + 5, ink, a * .18);
  g.dot(x, y, r, ink, a);
  g.dot(x, y, r * .38, P.white, a);
}
export function wire(g: Stage, a: Point, z: Point, ink: Ink, opacity = 1,
                     width = 2.4, arrow = false) {
  g.line([a[0], a[1], z[0], z[1]], ink, width, opacity, arrow, true);
}
// An open cable needs a fade at both ports when the next packet starts.
export function current(g: Stage, a: Point, z: Point, frame: number, period: number,
                        ink: Ink, opacity: number, phase = 0, r = 6) {
  const u = ((frame / period + phase) % 1 + 1) % 1;
  light(g, along(a, z, u), ink, opacity * ease(u / .1) * ease((1 - u) / .1), r);
}

// Each column denotes an independent tensor coordinate, not a projected 5D vector.
export function axes(g: Stage, origin: Point, sequence: number, expert: number, a = 1,
                     pitch = 83, base = 1) {
  const dims = ['B', 'd', 'L', 'S', 'E'];
  const colors = [P.green, P.gold, P.blue, P.lightCyan, P.purple];
  const active = [ease(base * 2), ease(base * 2 - .5), ease(base * 2 - 1), sequence, expert];
  dims.forEach((name, i) => {
    const x = origin[0] + i * pitch, y = origin[1];
    const alpha = a * (.22 + .78 * active[i]);
    label(g, name, x, y - 36, 27, colors[i], alpha);
    g.line([x - 23, y, x + 23, y], colors[i], 2.4, alpha, true, true);
    g.line([x - 14, y - 6, x - 14, y + 6], colors[i], 2, alpha);
  });
}
