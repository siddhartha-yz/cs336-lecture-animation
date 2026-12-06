// All dimensions are in the stage's 1920 × 1080 coordinate system.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, frames = 36) => b.fade(cue, frames / 60);
export function span(b: Clock, start: string, end: string) {
  return ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
}

export function ink(g: Stage, s: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, role: TextRole = 'formula') {
  g.text(s, x, y, size, role, {font: 'math', color, a});
}

export function anchor(g: Stage, s: string, x: number, y: number, size: number,
  a = 1, color: string = P.white) {
  ink(g, s, x, y, size, color, a, 'anchor');
}

export function tile(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x - w / 2, y - h / 2, w, h], color, a);
}

// Advance the trace in plot coordinates; the last vertex is the live observation.
export function trace(g: Stage, at: (u: number) => Point, progress: number, color: string,
  a = 1, width = 4, head = true) {
  const points = Array.from({length: 49}, (_, i) => at(progress * i / 48));
  g.path(points, color, width, a, true);
  if (head) {
    const p = points[points.length - 1];
    g.dot(...p, 7, color, a, true);
    g.dot(...p, 2.5, P.white, a);
  }
}

export function pulse(g: Stage, from: Point, to: Point, f: number, color: string, a = 1) {
  const t = ((f % 120) + 120) % 120 / 120;
  const opacity = ease(t / .14) * ease((1 - t) / .14) * a;
  g.dot(mix(from[0], to[0], t), mix(from[1], to[1], t), 5.5, color, opacity);
}

export function lock(g: Stage, x: number, y: number, color: string, a: number) {
  g.path([[x - 9, y - 2], [x - 9, y - 11], [x - 5, y - 16], [x + 5, y - 16],
    [x + 9, y - 11], [x + 9, y - 2]], color, 3, a);
  tile(g, x, y + 5, 27, 17, color, a);
  g.dot(x, y + 5, 2.8, P.bg, a);
}
