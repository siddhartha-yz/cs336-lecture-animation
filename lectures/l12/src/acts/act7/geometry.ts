import {Clock, Stage, clamp, ease, mix, type Bounds, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];
export type Painter = (g: Stage, b: Clock) => void;
export const on = (b: Clock, key: string, frames = 25) => b.fade(key, frames / 60);
export const until = (b: Clock, key: string, frames = 24) => ease((b.row.cues[key] - b.frame) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function ink(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, color: Color = P.white, align: Text['align'] = 'center', role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, align, a,
    font: role === 'source' ? 'serif' : role === 'sample' ? 'mono' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a * 1.5) : 1});
}
export function source(g: Stage, value: string, a = 1) {
  ink(g, value, 1704, 842, 18, a, P.white, 'right', 'source');
}
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  // The shared Skia/Remotion painter multiplies a glass fill by .38.
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: .5 * a, main: true, material: 'glass'});
  g.rect(box, color, 2, a, true);
}
export function tile(g: Stage, x: number, y: number, w: number, h: number, color: Color, a = 1) {
  g.data([x, y, w, h], color, .86 * a);
}
export function bead(g: Stage, x: number, y: number, r: number, color: Color, a = 1) {
  g.dot(x, y, r, color, .88 * a, true);
  arc(g, x, y, r, r, P.white, 1.25, a);
}
export function arc(g: Stage, x: number, y: number, rx: number, ry: number, color: Color,
    width: number, a = 1, from = 0, to = 2 * Math.PI) {
  if (a <= 0 || from === to) return;
  const pts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = mix(from, to, i / 48);
    pts.push([x + rx * Math.cos(t), y + ry * Math.sin(t)]);
  }
  g.path(pts, color, width, a, true);
}

// Follow an actual wire at constant speed through every elbow. The bead leaves
// the receiving port before the next traversal starts at the sending port.
export function flow(g: Stage, path: Point[], progress: number, color: Color, a = 1, radius = 5) {
  const u = ((progress % 1) + 1) % 1;
  const visible = a * ease(u / .09) * ease((1 - u) / .09);
  if (visible <= 0) return;
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let distance = u * lengths.reduce((sum, d) => sum + d, 0);
  for (const [i, d] of lengths.entries()) {
    if (d > 0 && distance <= d) {
      const [x, y] = path[i], [xx, yy] = path[i + 1];
      bead(g, mix(x, xx, distance / d), mix(y, yy, distance / d), radius, color, visible);
      return;
    }
    distance -= d;
  }
}

export function bracket(g: Stage, left: number, right: number, y: number, color: Color, a = 1) {
  g.path([[left, y - 12], [left, y], [right, y], [right, y - 12]], color, 2, a, true);
}
