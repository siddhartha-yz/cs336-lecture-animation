import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Painter = (g: Stage, b: Clock) => void;
export type Curve = (t: number) => Point;

export function label(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 28,
  a = 1,
  align: 'left' | 'center' | 'right' = 'center',
  color: string = P.white,
  font: 'serif' | 'math' | 'mono' = 'serif',
  weight: 400 | 700 = 400,
) {
  if (a <= 0 || !value) return;
  g.text(value, x, y, size, 'sample', {align, a: clamp(a), color, font, weight});
}

export function source(g: Stage, value: string, a: number) {
  if (a <= 0 || !value) return;
  g.text(value, 1840, 862, 20, 'source', {align: 'right', font: 'serif', color: P.gloss, a: clamp(a) * 0.78});
}

export function trace(
  g: Stage,
  curve: Curve,
  end: number,
  color: string,
  width = 3.5,
  a = 1,
  dashed = false,
  main = true,
  steps = 64,
) {
  const e = clamp(end);
  if (e <= 0.005 || a <= 0) return;
  const pts: Point[] = Array.from({length: steps + 1}, (_, i) => curve((e * i) / steps));
  g.path(pts, color, width, clamp(a), main, dashed);
}

export function areaUnder(
  g: Stage,
  curve: Curve,
  end: number,
  baseY: number,
  fill: string,
  fill2: string | undefined,
  a: number,
  steps = 48,
) {
  const e = clamp(end);
  if (e <= 0.01 || a <= 0) return;
  const pts: Point[] = [];
  const p0 = curve(0);
  pts.push([p0[0], baseY]);
  for (let i = 0; i <= steps; i++) pts.push(curve((e * i) / steps));
  const p1 = curve(e);
  pts.push([p1[0], baseY]);
  g.poly(pts, {fill, fill2, fillAlpha: clamp(a), a: 1, st: 0, main: false});
}

export function axes(
  g: Stage,
  x: number,
  y: number,
  width: number,
  height: number,
  a = 0.88,
) {
  if (a <= 0) return;
  g.line([x, y, x + width, y], P.white, 2, a, true, true);
  g.line([x, y, x, y - height], P.white, 2, a, true, true);
}

export function hairline(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string = P.axis,
  a = 0.55,
  st = 1.4,
  dashed = false,
  main = false,
) {
  if (a <= 0) return;
  g.line([x0, y0, x1, y1], color, st, clamp(a), false, main, dashed);
}

export function bracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  depth = 14,
  color: string = P.gloss,
  a = 1,
) {
  if (a <= 0) return;
  g.path(
    [
      [x0, y],
      [x0, y + depth],
      [x1, y + depth],
      [x1, y],
    ],
    color,
    1.6,
    clamp(a),
    false,
  );
}

export function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const m = 1 - u;
  const m2 = m * m;
  const u2 = u * u;
  return [
    m2 * m * p0[0] + 3 * m2 * u * c1[0] + 3 * m * u2 * c2[0] + u2 * u * p1[0],
    m2 * m * p0[1] + 3 * m2 * u * c1[1] + 3 * m * u2 * c2[1] + u2 * u * p1[1],
  ];
}

export function pulse(frame: number, periodSec = 3.2): number {
  return 0.5 + 0.5 * Math.sin((frame / 60) * ((2 * Math.PI) / periodSec));
}

export {clamp, ease, mix};
