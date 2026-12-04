import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Scene = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, frames = 27) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 23) => ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function type(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, color: Ink = P.white, align: 'left' | 'center' | 'right' = 'center',
    role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, a, align, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? a : 1});
}

export function source(g: Stage, value: string, a = 1) {
  type(g, value, 1698, 843, 18, a, P.white, 'right', 'source');
}

export function glass(g: Stage, box: Bounds, color: Ink, a = 1) {
  if (a <= 0) return;
  // draw.ts multiplies a glass fill by .38. The separate rim retains its full ink.
  g.items.push({kind: 'rect', material: 'glass', box, fill: color, st: 0, a: .5 * a, main: true});
  g.rect(box, color, 2, a, true);
}

export function ellipse(g: Stage, x: number, y: number, rx: number, ry: number,
    color: Ink, width: number, a = 1, start = 0, end = Math.PI * 2) {
  if (a <= 0) return;
  const points: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = mix(start, end, i / 48);
    points.push([x + rx * Math.cos(t), y + ry * Math.sin(t)]);
  }
  g.path(points, color, width, a, true);
}

export function bead(g: Stage, x: number, y: number, r: number, color: Ink, a = 1) {
  g.dot(x, y, r, color, .86 * a, true);
  ellipse(g, x, y, r, r, P.white, 1.25, a);
}

export function tick(g: Stage, x: number, y: number, r: number, color: Ink, a = 1) {
  g.path([[x-r, y], [x-r*.25, y+r*.72], [x+r, y-r*.8]], color, 3.5, a, true);
}

export function cross(g: Stage, x: number, y: number, r: number, color: Ink, a = 1) {
  g.line([x-r,y-r,x+r,y+r], color, 3.4, a, false, true);
  g.line([x-r,y+r,x+r,y-r], color, 3.4, a, false, true);
}

// Advance a signal by distance along its wire, including across elbows.
export function contact(g: Stage, route: Point[], progress: number, color: Ink, radius = 6) {
  if (progress <= 0 || progress >= 1) return;
  const lengths = route.slice(1).map(([x,y], i) => Math.hypot(x-route[i][0], y-route[i][1]));
  let remaining = progress * lengths.reduce((a,b) => a+b, 0);
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (remaining <= length && length > 0) {
      const t = remaining / length;
      bead(g, mix(route[i][0],route[i+1][0],t), mix(route[i][1],route[i+1][1],t), radius,
        color, ease(progress/.09) * ease((1-progress)/.09));
      return;
    }
    remaining -= length;
  }
}

export function bracket(g: Stage, x: number, right: number, y: number, color: Ink, a = 1) {
  g.path([[x,y-11], [x,y], [right,y], [right,y-11]], color, 2.3, a, true);
}
