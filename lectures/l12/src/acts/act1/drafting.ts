// All dimensions are in the unscaled 1920 × 1080 picture.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Color = (typeof P)[keyof typeof P];
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, frames = 25) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 24) => ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function ink(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    align: 'left' | 'center' | 'right' = 'center', color: Color = P.white, role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {a, align, color,
    font: role === 'sample' ? 'mono' : role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? a : 1});
}

// Skia applies a factor of .38 to glass fill. The edge has its own exposure.
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, material: 'glass', st: 0, a: a * (.20 / .38), main: true});
  g.rect(box, color, 2, a, true);
}

export function cell(g: Stage, box: Bounds, value: string, color: Color, size: number, a = 1) {
  glass(g, box, color, a);
  ink(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, Math.sqrt(a));
}

export function solid(g: Stage, box: Bounds, color: Color, a = 1) {
  if (box[2] > 0 && box[3] > 0) g.data(box, color, .86 * a);
}

const circle: Point[] = Array.from({length: 33}, (_, i) => {
  const angle = 2 * Math.PI * i / 32;
  return [Math.cos(angle), Math.sin(angle)];
});

export function ring(g: Stage, x: number, y: number, r: number, color: Color, a = 1, st = 2) {
  if (a > 0) g.path(circle.map(([u, v]) => [x + r * u, y + r * v]), color, st, a, true);
}

export function bead(g: Stage, x: number, y: number, r: number, color: Color, a = 1) {
  g.dot(x, y, r, color, .86 * a, true);
  ring(g, x, y, r, P.white, a, 1.25);
}

// Positive teeth point down towards the measured interval, negative teeth up.
export function caliper(g: Stage, left: number, right: number, y: number, tooth: number, a = 1) {
  g.path([[left, y + tooth], [left, y], [right, y], [right, y + tooth]], P.gold, 2.5, a, true);
}

function wirePosition(points: Point[], progress: number) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let d = clamp(progress) * lengths.reduce((sum, length) => sum + length, 0);
  let i = 0;
  while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
  const t = lengths[i] ? d / lengths[i] : 0;
  const tip: Point = [mix(points[i][0], points[i + 1][0], t), mix(points[i][1], points[i + 1][1], t)];
  return {i, tip};
}

export function trace(g: Stage, points: Point[], t: number, color: Color, a = 1, st = 2.5) {
  if (t <= 0 || a <= 0) return;
  const {i, tip} = wirePosition(points, t);
  g.path([...points.slice(0, i + 1), tip], color, st, a, true);
}

export function packet(g: Stage, points: Point[], t: number, color: Color, a: number, hollow = false) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const {tip: [x, y]} = wirePosition(points, t);
  const opacity = a * ease(t / .06) * ease((1 - t) / .06);
  if (hollow) ring(g, x, y, 6, color, opacity);
  else bead(g, x, y, 5.5, color, opacity);
}

export function source(g: Stage, name: string, a: number) {
  ink(g, name, 1700, 842, 20, a, 'right', P.white, 'source');
}
