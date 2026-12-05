import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Draw = (g: Stage, b: Clock) => void;
export const cue = (b: Clock, key: string, duration = 48) => b.fade(key, duration / 60);

export function text(g: Stage, value: string, x: number, y: number, size = 28,
  color: string = P.white, a = 1, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {color, a, font: 'math', rise: /\p{Script=Han}/u.test(value) ? clamp(5 * a) : 1});
}

export function anchor(g: Stage, value: string, x: number, y: number, a = 1, color: string = P.white) {
  text(g, value, x, y, 22, color, a, 'anchor');
}

export function tag(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 26) {
  g.glass(box, color, a);
  text(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, P.white, a);
}

// Sample the visible interval itself. The leading point stays continuous even
// when it is between two samples of the complete curve.
export function trace(g: Stage, point: (t: number) => Point, end: number, color: string,
  width = 4, a = 1, head = true) {
  const points = Array.from({length: 65}, (_, i) => point(end * i / 64));
  g.path(points, color, width, a, true);
  if (head) g.dot(...point(end), width + 2, color, a, true);
}

export function bracket(g: Stage, x1: number, x2: number, y: number, depth: number, color: string, a = 1) {
  g.path([[x1, y - depth], [x1, y], [x2, y], [x2, y - depth]], color, 2.5, a, true);
}

export function axes(g: Stage, x: number, y: number, w: number, h: number) {
  g.line([x, y, x + w, y], P.axis, 2, 1, true, true);
  g.line([x, y, x, y - h], P.axis, 2, 1, true, true);
}
