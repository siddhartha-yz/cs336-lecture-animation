import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, Stage, clamp, ease, mix};
export type Scene = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

// Both ends of a journey are word onsets on the shot's 60 fps voice clock.
export const at = (b: Clock, word: string, frames = 32) =>
  ease((b.frame - b.row.cues[word]) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function text(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {font: 'math', color, a, align});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 39,
  a = 1, align: Align = 'left', color: string = P.white) {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {align, color, font: 'math', a, rise: a});
}

export function boxText(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 33) {
  g.glass(box, color, a);
  text(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, P.white, a);
}

// An unlabeled tensor has solid cells. A labeled operator uses boxText and a clear interior.
export function tensor(g: Stage, box: Bounds, rows: number, cols: number, color: string, a = 1) {
  const [x, y, w, h] = box;
  g.data(box, color, a);
  for (let i = 1; i < cols; i++) {
    const xx = x + w * i / cols;
    g.line([xx, y + 1, xx, y + h - 1], P.bg, 2, .68 * a);
  }
  for (let i = 1; i < rows; i++) {
    const yy = y + h * i / rows;
    g.line([x + 1, yy, x + w - 1, yy], P.bg, 2, .68 * a);
  }
}

export function bracket(g: Stage, left: number, right: number, y: number, color: string, a = 1) {
  g.path([[left, y - 10], [left, y], [right, y], [right, y - 10]], color, 2, a, true);
}

// Endpoints are ports outside the lettering. The pulse follows the wire, including its elbows.
export function wire(g: Stage, points: Point[], color: string, t: number, a = 1) {
  g.path(points, color, 2.5, a, true);
  if (t <= 0 || t >= 1 || a <= 0) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = t * lengths.reduce((sum, d) => sum + d, 0);
  for (const [i, d] of lengths.entries()) {
    if (d > 0 && remaining <= d) {
      const u = remaining / d;
      const x = mix(points[i][0], points[i + 1][0], u), y = mix(points[i][1], points[i + 1][1], u);
      const alpha = a * ease(t / .07) * ease((1 - t) / .07);
      g.dot(x, y, 13, color, .20 * alpha);
      g.dot(x, y, 6.5, color, alpha);
      return;
    }
    remaining -= d;
  }
}
