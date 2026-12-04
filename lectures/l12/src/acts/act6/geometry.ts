import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, duration = 30) => b.fade(cue, duration / 60);
export const travel = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const before = (b: Clock, cue: string, duration = 24) =>
  ease((b.row.cues[cue] - b.frame) / duration);

export function ink(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    color: Ink = P.white, align: 'left' | 'center' | 'right' = 'center',
    role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {
    a, color, align, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(1.6 * a) : 1,
  });
}

// draw.ts multiplies a glass fill by .38. Control its pigment and its sharp rim independently.
export function glass(g: Stage, box: Bounds, color: Ink, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, material: 'glass', st: 0, a: a * .20 / .38, main: true});
  g.rect(box, color, 2, a, true);
}

export function lens(g: Stage, x: number, y: number, rx: number, ry: number,
    color: Ink, a = 1, st = 2, start = 0, sweep = 2 * Math.PI) {
  if (a <= 0 || sweep === 0) return;
  const points: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = start + sweep * i / 64;
    points.push([x + rx * Math.cos(t), y + ry * Math.sin(t)]);
  }
  g.path(points, color, st, a, true);
}

export function pin(g: Stage, x: number, y: number, color: Ink, a = 1, radius = 6) {
  g.dot(x, y, radius, P.white, a, true);
  g.dot(x, y, radius - 1.25, color, .88 * a, true);
}

// The shared stage strokes open paths. Closely spaced parallel chords fill a convex facet
// in one path; the independent contour keeps the native and browser silhouettes identical.
export function facet(g: Stage, vertices: Point[], color: Ink, a = 1, edge: Ink = P.white, density = .86) {
  if (a <= 0) return;
  const top = Math.min(...vertices.map(p => p[1])), bottom = Math.max(...vertices.map(p => p[1]));
  const count = Math.ceil((bottom - top) / 2);
  if (count === 0) return;
  const pitch = (bottom - top) / count;
  const chords: Point[] = [];
  for (let k = 0; k < count; k++) {
    const y = top + (k + .5) * pitch;
    let left = Infinity, right = -Infinity;
    for (let i = 0; i < vertices.length; i++) {
      const [x0, y0] = vertices[i], [x1, y1] = vertices[(i + 1) % vertices.length];
      if (y < Math.min(y0, y1) || y >= Math.max(y0, y1)) continue;
      const x = mix(x0, x1, (y - y0) / (y1 - y0));
      left = Math.min(left, x); right = Math.max(right, x);
    }
    if (left <= right) chords.push([k % 2 ? right : left, y], [k % 2 ? left : right, y]);
  }
  g.path(chords, color, pitch + .7, a * density, true);
  g.path([...vertices, vertices[0]], edge, 1.25, a, true);
}

export function grid(g: Stage, x: number, y: number, cols: number, rows: number,
    pitch: number, a: number, edge: Ink = P.lightCyan) {
  g.rect([x, y, cols * pitch, rows * pitch], edge, 1.5, a, true);
  for (let col = 1; col < cols; col++)
    g.line([x + col * pitch, y, x + col * pitch, y + rows * pitch], P.axis, 1, .85 * a);
  for (let row = 1; row < rows; row++)
    g.line([x, y + row * pitch, x + cols * pitch, y + row * pitch], P.axis, 1, .85 * a);
}

export function brace(g: Stage, x0: number, x1: number, y: number, depth: number, color: Ink, a: number) {
  const mid = (x0 + x1) / 2;
  g.path([[x0, y], [x0, y + depth], [mid - 10, y + depth],
    [mid, y + 2 * depth], [mid + 10, y + depth], [x1, y + depth], [x1, y]], color, 1.7, a, true);
}
