import {Clock, Stage, clamp, ease, mix, type Bounds, type Pose, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type {Bounds};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void | Pose[];

// A short reveal straddles the recorded word onset. Longer mechanical moves run between words.
export function on(b: Clock, cue: string, frames = 22) {
  return ease((b.frame - b.row.cues[cue] + 8) / frames);
}
export function between(b: Clock, first: string, last: string) {
  const start = b.row.cues[first];
  return ease((b.frame - start) / (b.row.cues[last] - start));
}
export function ink(g: Stage, value: string, x: number, y: number, size: number,
    color: string = P.white, a = 1, align: 'left' | 'center' | 'right' = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {color, a, align, font: 'math'});
}
export function anchor(g: Stage, zh: string, en: string, x: number, y: number, size: number,
    a = 1, align: 'left' | 'center' | 'right' = 'left', color: string = P.white, rise = 1) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor', {align, color, a, rise});
}
export function credit(g: Stage, value: string, a = 1) {
  ink(g, value, 1710, 849, 20, P.white, a, 'right', 'source');
}
export function wire(g: Stage, x: number, y: number, X: number, Y: number, c: string, a = 1, st = 2) {
  g.line([x, y, X, Y], c, st, a, false, true);
}
export function bracket(g: Stage, x: number, X: number, y: number, lip: number, c: string, a = 1) {
  g.path([[x,y+lip],[x,y],[X,y],[X,y+lip]], c, 2, a, true);
}
export function packet(g: Stage, points: Point[], progress: number, c: string, a = 1, radius = 6) {
  if (a <= 0) return;
  const u = ((progress % 1) + 1) % 1;
  const alpha = a * ease(u / .09) * ease((1-u) / .09);
  const distances = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let remaining = u * distances.reduce((sum, d) => sum + d, 0);
  for (const [i,d] of distances.entries()) {
    if (remaining <= d && d > 0) {
      const t = remaining / d;
      const x = mix(points[i][0],points[i+1][0],t), y = mix(points[i][1],points[i+1][1],t);
      g.dot(x,y,radius+5,c,alpha*.14);
      g.dot(x,y,radius,c,alpha);
      return;
    }
    remaining -= d;
  }
}
export function strip(g: Stage, box: Bounds, count: number, c: string, a = 1, gap = 5) {
  const [x,y,w,h] = box, pitch = (w+gap)/count;
  for (let i=0; i<count; i++) g.data([x+i*pitch,y,pitch-gap,h],c,a);
}
