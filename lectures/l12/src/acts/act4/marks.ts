import {Clock, Stage, clamp, ease, mix, type Bounds, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type {Bounds, Stage};
export type Scene = (g: Stage, b: Clock) => void;
export type Point = [number, number];

export const on = (b: Clock, cue: string, frames = 30) =>
  b.fade(cue, frames / 60);
export const span = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

type Lettering = Partial<Pick<Text, 'a' | 'align' | 'color' | 'rise' | 'font'>> & {role?: TextRole};
export function ink(g: Stage, value: string, x: number, y: number, size: number,
  {role = 'anchor', font = 'math', ...opts}: Lettering = {}) {
  g.text(value, x, y, size, role, {font, ...opts});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, size: number,
  opts: Lettering = {}) {
  ink(g, g.bilingual ? zh + ' · ' + en : zh, x, y, size, {rise: opts.a ?? 1, ...opts});
}
export function heading(g: Stage, zh: string, en: string, a = 1) {
  term(g, zh, en, 215, 112, 44, {align: 'left', a, rise: a});
}
export function face(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 31) {
  g.glass(box, color, .95 * a);
  ink(g, value, box[0] + box[2] / 2, box[1] + box[3] / 2, size, {a});
}
export function bracket(g: Stage, x1: number, x2: number, y: number, a = 1, depth = 13) {
  g.path([[x1, y - depth], [x1, y], [x2, y], [x2, y - depth]], P.gold, 2.5, a, true);
}
export function keyOutline(g: Stage, x: number, y: number, a: number, scale = 1) {
  const contours: Point[][] = [
    [[-70,0],[-46,-24],[-22,0],[-46,24],[-70,0]],
    [[-22,0],[63,0],[63,18],[44,18],[44,7]],
  ];
  for (const path of contours)
    g.path(path.map(([dx,dy]) => [x+dx*scale,y+dy*scale]),P.gloss,3*scale,a,true);
}

export function bezier(p: Point, q: Point, r: Point, s: Point): Point[] {
  return Array.from({length: 37}, (_, i) => {
    const t = i / 36, u = 1 - t;
    return [0, 1].map(k => u ** 3 * p[k] + 3*u*u*t*q[k] + 3*u*t*t*r[k] + t**3*s[k]) as Point;
  });
}
// Trace by distance, including a fractional final segment at every elbow.
function prefix(points: Point[], t: number): Point[] {
  if (t >= 1) return points;
  if (t <= 0) return [points[0]];
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = t * lengths.reduce((s, n) => s + n, 0);
  const result = [points[0]];
  for (const [i, len] of lengths.entries()) {
    const [x, y] = points[i], [X, Y] = points[i + 1];
    if (remaining < len) {
      result.push([mix(x, X, remaining / len), mix(y, Y, remaining / len)]);
      break;
    }
    result.push(points[i + 1]);
    remaining -= len;
  }
  return result;
}
export function trace(g: Stage, points: Point[], t: number, color: string, a = 1,
  width = 3, dashed = false) {
  if (t > 0 && a > 0) g.path(prefix(points, t), color, width, a, true, dashed);
}
export const pointOn = (points: Point[], t: number) => prefix(points, t).at(-1)!;
export function packet(g: Stage, points: Point[], t: number, color: string, a = 1, size = 12) {
  if (t <= 0 || t >= 1) return;
  const [x, y] = pointOn(points, t);
  g.data([x-size/2, y-size/2, size, size], color, .86*a*ease(t/.06)*ease((1-t)/.06));
}

// The same two perforations identify the physical, anonymous ballot throughout the act.
export function ballot(g: Stage, x: number, y: number, a = 1, scale = 1) {
  const w = 82*scale, h = 48*scale;
  g.data([x-w/2, y-h/2, w, h], P.gold, .86*a);
  for (const side of [-1, 1])
    g.line([x+w*.28, y+side*h*.34, x+w*.28, y+side*h*.10], P.bg, 2*scale, a*.76);
}

// These strokes stand for undisclosed response text. Their lengths stay with the sheet.
export function answer(g: Stage, [x,y,w,h]: Bounds, letter: string, lines: readonly number[],
  color: string = P.blue, a = 1) {
  g.glass([x,y,w,h], color, .95*a);
  ink(g, letter, x+57, y+h/2, 45, {a});
  const left = x+116, available = w-146;
  for (const [i, length] of lines.entries()) {
    const yy = y+h/2+(i-(lines.length-1)/2)*15;
    g.line([left, yy, left+available*clamp(length), yy], P.white, 2.5, .68*a);
  }
}
