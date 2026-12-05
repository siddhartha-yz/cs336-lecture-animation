import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import type {TextRole} from '../../stage';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, key: string, frames = 26) => b.fade(key, frames / 60);
export const through = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const until = (b: Clock, next: string, frames = 20) =>
  ease((b.row.cues[next] - b.frame) / frames);

export function ink(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: 'left' | 'center' | 'right' = 'center', color: Ink = P.white,
    role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a) : 1});
}

type Legend = readonly [cue: string, copy: string, align?: 'left' | 'center' | 'right'];
// One inscription is in focus at a time. Clear the old line before the next word starts.
export function inscriptions(g: Stage, b: Clock, entries: readonly Legend[], x = 198, y = 810) {
  entries.forEach(([cue, copy, align = 'left'], i) => {
    const next = entries[i + 1];
    const a = on(b, cue) * (next ? until(b, next[0]) : 1);
    const position = align === 'right' ? 1722 : align === 'center' ? 960 : x;
    ink(g, copy, position, y, 31, a, align);
  });
}
export function credit(g: Stage, value: string, a = 1) {
  ink(g, value, 1724, 862, 18, a, 'right', P.white, 'source');
}

export function stroke(g: Stage, at: (t: number) => Point, color: Ink, width = 3.5,
    a = 1, end = 1, start = 0, dashed = false) {
  if (a <= 0 || end <= start) return;
  const pts: Point[] = [];
  for (let i = 0; i <= 48; i++) pts.push(at(mix(start, end, i / 48)));
  g.path(pts, color, width, a, true, dashed);
}

// The white perimeter stays sharp as a measured point travels with a section line.
export function point(g: Stage, x: number, y: number, color: Ink, a = 1, r = 7) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.25, color, .92 * a, true);
}
export function axes(g: Stage, l: number, top: number, r: number, bottom: number, a = 1) {
  g.path([[l, top], [l, bottom], [r, bottom]], P.white, 1.65, a, true);
}
export function tickX(g: Stage, x: number, y: number, value: string, a = 1) {
  g.line([x, y, x, y + 7], P.white, 1.4, a);
  ink(g, value, x, y + 37, 23, a);
}
export function tickY(g: Stage, x: number, y: number, value: string, a = 1) {
  g.line([x - 7, y, x, y], P.white, 1.4, a);
  ink(g, value, x - 29, y, 23, a, 'right');
}
export function arrow(g: Stage, from: Point, to: Point, color: Ink, a = 1, progress = 1) {
  if (progress > 0) g.line([...from, mix(from[0], to[0], progress), mix(from[1], to[1], progress)],
    color, 2.6, a, true, true);
}
export function swatch(g: Stage, x: number, y: number, value: string, color: Ink, a = 1) {
  g.line([x, y, x + 35, y], color, 4, a, false, true);
  ink(g, value, x + 57, y, 26, a, 'left');
}

