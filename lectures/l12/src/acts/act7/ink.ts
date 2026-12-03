import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type {Clock, Stage};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;

// Eight frames of lead keep a short highlight readable at the actual consonant.
export function on(b: Clock, cue: string, duration = 22) {
  return ease((b.frame - b.row.cues[cue] + Math.min(8, duration / 2)) / duration);
}

export function before(b: Clock, cue: string, duration = 24) {
  return ease((b.row.cues[cue] - b.frame) / duration);
}

export function span(b: Clock, from: string, to: string) {
  const start = b.row.cues[from];
  return clamp((b.frame - start) / (b.row.cues[to] - start));
}

export function ink(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, color: string = P.white, align: 'left' | 'center' | 'right' = 'center',
    role: TextRole = 'anchor') {
  const han = /\p{Script=Han}/u.test(value);
  g.text(value, x, y, size, role, {a, color, align, font: han ? 'serif' : 'math',
    rise: han ? ease(a / .85) : 1});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number, a = 1) {
  ink(g, zh, x, y-14, 38, a, P.white, 'left');
  ink(g, en, x + 1, y + 44, 27, a, P.lightCyan, 'left');
}

export function cell(g: Stage, box: Bounds, name: string, a = 1, size = 34) {
  const [x, y, w, h] = box;
  g.glass(box, P.blue, a);
  ink(g, name, x + w / 2, y + h / 2, size, a);
}

export function chip(g: Stage, x: number, y: number, w: number, h: number,
    color: string, a = 1) {
  g.data([x - w / 2, y - h / 2, w, h], color, .86 * a);
}

export function bracket(g: Stage, [x, y, w, h]: Bounds, a = 1, arm = 18, color: string = P.gold) {
  for (const [dx, sx] of [[0, 1], [w, -1]]) {
    for (const [dy, sy] of [[0, 1], [h, -1]]) {
      g.path([[x + dx, y + dy + sy * arm], [x + dx, y + dy],
        [x + dx + sx * arm, y + dy]], color, 3, a, true);
    }
  }
}

export function under(g: Stage, x: number, right: number, y: number, a = 1,
    color: string = P.gold, depth = 15) {
  g.path([[x, y - depth], [x, y], [right, y], [right, y - depth]], color, 2.6, a, true);
}

// Partial polylines are measured in pixels. Their head passes through elbows
// continuously even when successive legs have very different lengths.
export function trace(g: Stage, points: Point[], progress: number, color: string,
    a = 1, width = 3, head = false) {
  if (a <= 0) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = clamp(progress) * lengths.reduce((sum, d) => sum + d, 0);
  const part: Point[] = [points[0]];
  for (const [i, d] of lengths.entries()) {
    if (d === 0) continue;
    const u = Math.min(1, remaining / d);
    part.push([mix(points[i][0], points[i+1][0], u), mix(points[i][1], points[i+1][1], u)]);
    remaining -= d;
    if (remaining <= 0) break;
  }
  g.path(part, color, width, a, true);
  if (head) {
    const [x, y] = part[part.length - 1];
    chip(g, x, y, 13, 13, color, a);
  }
}
