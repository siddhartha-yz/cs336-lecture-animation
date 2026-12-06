import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Box = Bounds;
type Align = 'left' | 'center' | 'right';
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, frames = 26) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, lead = 21) => ease((b.row.cues[cue] - b.frame) / lead);
export const travel = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function type(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'center', role: TextRole = 'formula', color: string = P.white) {
  g.text(value, x, y, size, role, {a, align, color, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a) : 1});
}

// A single inscription follows the instrument. Lift the old inscription before reusing its line.
export function legend(g: Stage, b: Clock, captions: readonly [string, string][],
    x = 234, y = 825, size = 33) {
  captions.forEach(([cue, value], i) => {
    const a = on(b, cue) * (i + 1 < captions.length ? until(b, captions[i + 1][0]) : 1);
    type(g, value, x, y, size, a, 'left', 'anchor');
  });
}

export function labelBox(g: Stage, box: Box, color: string, value: string, size: number, a = 1) {
  g.glass(box, color, a);
  type(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, a);
}

export function axes(g: Stage, [x, y, w, h]: Box, a = 1, ink: string = P.axis) {
  g.line([x, y + h, x + w, y + h], ink, 1.65, a, true, true);
  g.line([x, y + h, x, y], ink, 1.65, a, true, true);
}

export function curve(g: Stage, xy: (u: number) => Point, ink: string, a = 1,
    end = 1, dashed = false, width = 3.3, count = 48) {
  if (a <= 0 || end <= 0) return;
  const points: Point[] = [];
  for (let i = 0; i <= count; i++) points.push(xy(end * i / count));
  g.path(points, ink, width, a, true, dashed);
}

export function ring(g: Stage, x: number, y: number, radius: number, color: string, a = 1, width = 2.5) {
  curve(g, u => [x + radius * Math.cos(u * 2 * Math.PI), y + radius * Math.sin(u * 2 * Math.PI)],
    color, a, 1, false, width, 48);
}

export function point(g: Stage, x: number, y: number, radius: number, ink: string, a = 1) {
  g.dot(x, y, radius, P.white, a, true);
  g.dot(x, y, radius - 1.25, ink, .92 * a, true);
}

export function star(g: Stage, x: number, y: number, r: number, color: string, a: number) {
  const vertices: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const theta = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .42 : r;
    vertices.push([x + d * Math.cos(theta), y + d * Math.sin(theta)]);
  }
  g.path(vertices, color, 3, a, true);
}

export function cite(g: Stage, value: string, a = 1, x = 1687, y = 855, ink: string = P.white) {
  type(g, value, x, y, 18, a, 'right', 'source', ink);
}

// The moving contact, the gap and the two terminals all belong to the circuit.
export function contact(g: Stage, x: number, y: number, length: number, closed: number,
    color: string, a = 1) {
  const tip = y - 16 * (1 - closed);
  g.line([x, y, x + length * .23, y], color, 2.4, a, false, true);
  g.line([x + length * .77, y, x + length, y], color, 2.4, a, false, true);
  g.line([x + length * .23, y, x + length * .77, tip], color, 3, a, false, true);
  ring(g, x + length * .23, y, 4, color, a, 2);
  ring(g, x + length * .77, y, 4, color, a, 2);
}
