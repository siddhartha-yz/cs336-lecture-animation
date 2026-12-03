// All coordinates are in the shared 1920 × 1080 stage. The request leaves this same notch.
import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type XY = [number, number];
export type Align = 'left' | 'center' | 'right';
export const requestX = 260, railY = 660, railEnd = 1660;
export const on = (b: Clock, cue: string, frames = 26) => b.fade(cue, frames / 60);
export const until = (b: Clock, cue: string, frames = 20) =>
  ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function math(g: Stage, s: string, x: number, y: number, size = 34,
                     a = 1, color: string = P.white, align: Align = 'center') {
  g.text(s, x, y, size, 'formula', {font: 'math', a, color, align});
}
export function anchor(g: Stage, s: string, x: number, y: number, a = 1, align: Align = 'left', size = 36) {
  g.text(s, x, y, size, 'anchor', {font: 'math', a, align, rise: a});
}
export function tile(g: Stage, box: Bounds, s: string, color: string, a = 1, size = 32, code = false) {
  g.glass(box, color, a);
  g.text(s, box[0] + box[2] / 2, box[1] + box[3] / 2, size, 'sample', {a, font: code ? 'mono' : 'math'});
}
export function brick(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x - w / 2, y - h / 2, w, h], color, .88 * a);
}
export function rail(g: Stage, a = 1, y = railY) {
  g.line([requestX, y, railEnd, y], P.axis, 2, a, true, true);
  g.line([requestX, y - 16, requestX, y + 16], P.cyan, 3, a, false, true);
}
export function measure(g: Stage, x0: number, x1: number, y: number, color: string, a = 1, lip = 12) {
  g.path([[x0, y - lip], [x0, y], [x1, y], [x1, y - lip]], color, 2.5, a, true);
}
export function verticalMeasure(g: Stage, x: number, y0: number, y1: number, color: string, a = 1) {
  g.path([[x + 11, y0], [x, y0], [x, y1], [x + 11, y1]], color, 2.5, a, true);
}

// Truncate a polyline by travelled distance. A packet follows the same wire through every bend.
export function portion(points: XY[], t: number): XY[] {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = clamp(t) * lengths.reduce((sum, d) => sum + d, 0);
  const result: XY[] = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const u = lengths[i] ? left / lengths[i] : 0;
      result.push([mix(points[i][0], points[i + 1][0], u), mix(points[i][1], points[i + 1][1], u)]);
      break;
    }
    result.push(points[i + 1]);
    left -= lengths[i];
  }
  return result;
}
export function signal(g: Stage, points: XY[], t: number, color: string, a = 1) {
  const envelope = a * ease(t / .065) * ease((1 - t) / .075);
  if (!envelope) return;
  const segment = portion(points, t);
  const [x, y] = segment[segment.length - 1];
  const tail = portion(points, Math.max(0, t - .025)).pop()!;
  g.line([tail[0], tail[1], x, y], color, 5, envelope * .55);
  g.dot(x, y, 8, color, envelope);
  g.dot(x, y, 3, P.white, envelope);
}

// W is a labelled glass matrix. Only the learning shot supplies a nonzero update.
export function weight(g: Stage, x: number, y: number, w: number, h: number, a = 1, update = 0) {
  g.glass([x, y, w, h], P.blue, a);
  math(g, 'W', x + w * .24, y + h / 2, 46, a);
  const cols = 5, rows = 4, dx = w * .49 / cols, dy = h * .60 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const before = [1, .26, .6, .18, .78][(2 * r + c) % cols];
      const after = [1, .26, .6, .18, .78][(r + 2 * c + 1) % cols];
      brick(g, x + w * .42 + (c + .5) * dx, y + h * .20 + (r + .5) * dy,
        dx - 5, dy - 4, P.lightCyan, a * mix(before, after, update));
    }
  }
}
