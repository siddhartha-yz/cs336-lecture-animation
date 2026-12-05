// Coordinates are in the shared 1920 × 1080 stage. The renderer supplies the
// white edge/data fill and tinted glass fill from Stage's material tags.
import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type XY = [number, number];

export function label(g: Stage, value: string, x: number, y: number, size: number,
    color: string = P.white, a = 1, role: TextRole = 'anchor',
    align: 'left' | 'center' | 'right' = 'center') {
  g.text(value, x, y, size, role, {color, a, align, font: 'math'});
}

export const on = (b: Clock, cue: string, frames = 52) => b.fade(cue, frames / 60);
export function span(b: Clock, first: string, last: string) {
  const cues = b.row.cues;
  return ease((b.frame - cues[first]) / (cues[last] - cues[first]));
}

// A moving packet loses its ink inside each port before the phase wraps.
export function packet(g: Stage, at: (u: number) => XY, phase: number,
    color: string, opacity = 1, radius = 7) {
  const u = phase - Math.floor(phase);
  const a = opacity * ease(u / .08) * ease((1 - u) / .08);
  for (const [lag, r, alpha] of [[.025, .55, .28], [.012, .78, .52], [0, 1, 1]]) {
    const [x, y] = at(clamp(u - lag));
    g.dot(x, y, r * radius, color, a * alpha, true);
  }
  g.dot(...at(u), radius * .38, P.white, a);
}

export function curve(g: Stage, at: (u: number) => XY, color: string,
    end = 1, a = 1, width = 4) {
  const points = Array.from({length: 41}, (_, i) => at(end * i / 40));
  g.path(points, color, width, a, true);
}

export function node(g: Stage, x: number, y: number, color: string, a = 1, r = 7) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.5, color, a, true);
}
