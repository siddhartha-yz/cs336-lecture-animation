import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Draw = (g: Stage, b: Clock) => void;
export const cue = (b: Clock, name: string, duration = 38) => b.fade(name, duration / 60);
export const ramp = (b: Clock, start: number, duration: number) => ease((b.frame - start) / duration);

export function ink(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, a, font: 'math'});
}
export function field(g: Stage, box: Bounds, value: string, color: string, size: number, a = 1) {
  g.glass(box, color, a);
  ink(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, P.white, a);
}
export function tile(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x - w / 2, y - h / 2, w, h], color, a);
}
// A trace advances by arc length, including around corners. Its head meets
// the next component at the same time as the visible end of the wire.
export function trace(g: Stage, points: Point[], t: number, color: string, st = 4, a = 1) {
  if (t <= 0 || a <= 0) return;
  const lengths = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let remaining = lengths.reduce((sum, d) => sum + d, 0) * clamp(t);
  const visible: Point[] = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    const [x,y] = points[i], [u,v] = points[i+1];
    if (remaining < lengths[i]) {
      visible.push([mix(x,u,remaining/lengths[i]), mix(y,v,remaining/lengths[i])]);
      break;
    }
    visible.push([u,v]);
    remaining -= lengths[i];
  }
  g.path(visible, color, st, a, true);
  const head = visible[visible.length-1];
  g.dot(...head, st+1, color, a, true);
}

export function tick(g: Stage, x: number, y: number, a: number, color: string = P.green) {
  g.path([[x-9,y],[x-3,y+7],[x+12,y-10]], color, 4, a, true);
}
