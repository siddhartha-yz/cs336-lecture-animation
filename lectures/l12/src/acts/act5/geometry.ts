import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {FPS} from '../../timeline';

export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
export const at = (b: Clock, cue: string, frames = 32) => b.fade(cue, frames / FPS);
export const between = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const term = (g: Stage, zh: string, en: string) => g.bilingual ? zh + ' · ' + en : zh;

type Ink = Partial<Pick<Text, 'color' | 'align' | 'font' | 'role' | 'rise'>>;
export function lettering(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    {color = P.white, align = 'center', font = 'math', role = 'anchor', rise = 1}: Ink = {}) {
  g.text(value, x, y, size, role, {color, align, font, a, rise});
}

export function slot(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 32, rise = 1) {
  const [x, y, w, h] = box;
  g.glass(box, color, a);
  lettering(g, value, x + w / 2, y + h / 2, size, a, {rise});
}

// Two open jaws surround exactly the object being counted.
export function bracket(g: Stage, [x, y, w, h]: Bounds, a = 1, lip = 18) {
  g.path([[x + lip, y], [x, y], [x, y + h], [x + lip, y + h]], P.gold, 2.5, a, true);
  g.path([[x + w - lip, y], [x + w, y], [x + w, y + h], [x + w - lip, y + h]], P.gold, 2.5, a, true);
}

// Arc-length parametrization keeps a travelling record continuous through elbows.
function prefix(points: Point[], t: number): Point[] {
  if (t >= 1) return points;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = clamp(t) * lengths.reduce((sum, length) => sum + length, 0);
  const drawn: Point[] = [points[0]];
  for (const [i, length] of lengths.entries()) {
    if (left < length) {
      const [x, y] = points[i], [endX, endY] = points[i + 1];
      drawn.push([mix(x, endX, left / length), mix(y, endY, left / length)]);
      break;
    }
    drawn.push(points[i + 1]);
    left -= length;
  }
  return drawn;
}

export function trace(g: Stage, points: Point[], t: number, color: string, a = 1, width = 2.5) {
  if (t > 0 && a > 0) g.path(prefix(points, t), color, width, a, true);
}

export function packet(g: Stage, route: Point[], t: number, color: string, a: number, size = 14) {
  if (a <= 0) return;
  const [x, y] = prefix(route, t).at(-1)!;
  g.data([x - size / 2, y - size / 2, size, size], color, .86 * a);
}

export function check(g: Stage, x: number, y: number, t: number, a = 1, size = 15) {
  trace(g, [[x - size, y], [x - .25 * size, y + .65 * size], [x + size, y - .8 * size]],
    t, P.green, a, 4);
}
