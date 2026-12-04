import {Clock, Stage, clamp, ease, mix, type Bounds, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type Point = [number, number];
export type Color = (typeof P)[keyof typeof P];

export const on = (b: Clock, cue: string, frames = 24) => b.fade(cue, frames / 60);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const until = (b: Clock, cue: string, frames = 22) => ease((b.row.cues[cue] - b.frame) / frames);

export function ink(g: Stage, s: string, x: number, y: number, size: number, a = 1,
    color: Color = P.white, align: Text['align'] = 'center', role: TextRole = 'formula') {
  const han = /\p{Script=Han}/u.test(s);
  g.text(s, x, y, size, han && role === 'formula' ? 'anchor' : role, {
    font: role === 'source' ? 'serif' : 'math', align, color, a, rise: han ? clamp(a * 1.5) : 1,
  });
}

// The shared painter multiplies a glass fill by .38. Keep the stroke independent
// so a thin edge and the type remain legible over the requested 19% body.
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: .5 * a, main: true, material: 'glass'});
  g.rect(box, color, 2, a, true);
}

// A tensor face has one shared edge between neighbouring elements.
export function tensor(g: Stage, box: Bounds, rows: number, cols: number, color: Color, a = 1) {
  const [x, y, w, h] = box;
  if (a <= 0 || w <= 0 || h <= 0) return;
  g.data(box, color, .86 * a);
  for (let r = 1; r < rows; r++) {
    const yy = y + h * r / rows;
    g.line([x, yy, x + w, yy], P.white, 1.15, .87 * a);
  }
  for (let c = 1; c < cols; c++) {
    const xx = x + w * c / cols;
    g.line([xx, y, xx, y + h], P.white, 1.15, .87 * a);
  }
}

export function bracket(g: Stage, x: number, end: number, y: number, color: Color, a = 1) {
  g.path([[x, y + 9], [x, y], [end, y], [end, y + 9]], color, 1.8, a, true);
}

// Follow the actual length of a routed connection, including elbows.
export function packet(g: Stage, path: Point[], t: number, color: Color, a = 1, radius = 6) {
  if (t <= 0 || t >= 1 || a <= 0) return;
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let d = t * lengths.reduce((sum, length) => sum + length, 0);
  for (const [i, length] of lengths.entries()) {
    if (d > length) { d -= length; continue; }
    const u = length ? d / length : 0;
    const x = mix(path[i][0], path[i + 1][0], u), y = mix(path[i][1], path[i + 1][1], u);
    const light = a * ease(t / .08) * ease((1 - t) / .08);
    g.dot(x, y, radius, P.white, light);
    g.dot(x, y, radius - 1.25, color, light);
    return;
  }
}

export function flow(g: Stage, path: Point[], color: Color, a: number, t: number) {
  g.path(path, color, 2, a, true);
  packet(g, path, t, color, a);
}

export function cursor(g: Stage, x: number, y: number, color: Color, a = 1) {
  g.path([[x - 8, y - 19], [x, y - 6], [x + 8, y - 19]], color, 3, a, true);
  g.line([x, y - 6, x, y + 11], color, 2.5, a, false, true);
}
