import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix, type Point};
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, name: string, frames = 38) => b.fade(name, frames / 60);

export function between(b: Clock, start: string, end: string) {
  const s = b.row.cues[start];
  const e = b.row.cues[end];
  return ease((b.frame - s) / Math.max(1, e - s));
}

// Sample a smooth parametric curve into a polyline for Stage.path.
export function trace(
  g: Stage,
  fn: (u: number) => Point,
  ink: string,
  end = 1,
  a = 1,
  stroke = 4,
  dashed = false,
  start = 0,
  main = true,
) {
  if (a <= 0 || end <= start) return;
  const points = Array.from({length: 65}, (_, i) => fn(mix(start, end, i / 64)));
  g.path(points, ink, stroke, a, main, dashed);
}
