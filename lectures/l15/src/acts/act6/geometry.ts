import {Clock, Stage, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {FPS} from '../../timeline';

export type Painter = (g: Stage, b: Clock) => void;
export type {Point};
type Ink = string;

export function curve(
  g: Stage,
  point: (t: number) => Point,
  color: Ink,
  width: number,
  alpha = 1,
  progress = 1,
  segments = 64,
  main = true,
  dashed = false,
) {
  if (alpha <= 0 || progress <= 0) return;
  g.path(
    Array.from({length: segments + 1}, (_, i) => point((progress * i) / segments)),
    color,
    width,
    alpha,
    main,
    dashed,
  );
}

export function ellipse(
  g: Stage,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: Ink,
  width: number,
  alpha = 1,
  main = true,
) {
  curve(
    g,
    t => [x + rx * Math.cos(t * 2 * Math.PI), y + ry * Math.sin(t * 2 * Math.PI)],
    color,
    width,
    alpha,
    1,
    64,
    main,
  );
}

export function line(
  g: Stage,
  x: number,
  y: number,
  ex: number,
  ey: number,
  color: Ink = P.axis,
  width = 2,
  alpha = 1,
  arrow = false,
  main = true,
  dashed = false,
) {
  g.line([x, y, ex, ey], color, width, alpha, arrow, main, dashed);
}

export function caption(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 28,
  alpha = 1,
  color: Ink = P.white,
  align: 'left' | 'center' | 'right' = 'center',
  weight: 400 | 700 = 400,
) {
  g.text(value, x, y, size, 'anchor', {a: alpha, color, align, weight});
}

// Zero-overlap sequential handoff around a cue frame: outgoing reaches 0 before incoming enters.
export function splitHandoff(
  b: Clock,
  cue: string,
  outSeconds = 0.42,
  inSeconds = 0.48,
  gapFrames = 4,
): {out: number; in: number} {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(b.row.id + ': unknown cue ' + cue);
  const outFrames = Math.max(18, Math.round(outSeconds * FPS));
  const inFrames = Math.max(20, Math.round(inSeconds * FPS));
  const startOut = Math.max(0, f - outFrames);
  const outA = 1 - ease((b.frame - startOut) / outFrames);
  const inA = ease((b.frame - (f + gapFrames)) / inFrames);
  return {out: outA, in: inA};
}

// Evaluate a cubic Bezier curve at parameter t in [0, 1] for smooth moving hero dots.
export function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * c1[0] + 3 * u * tt * c2[0] + ttt * p1[0],
    uuu * p0[1] + 3 * uu * t * c1[1] + 3 * u * tt * c2[1] + ttt * p1[1],
  ];
}

// Clean architectural stage node: luminous thin side-bar accent + crisp hairline frame (zero glass).
export function accentFrame(
  g: Stage,
  box: [number, number, number, number],
  c1: Ink,
  c2: Ink,
  alpha = 1,
  main = true,
) {
  if (alpha <= 0) return;
  const [x, y, w, h] = box;
  const barW = Math.min(10, Math.max(6, w * 0.035));
  g.gradRect([x, y, barW, h], c1, c2, {dir: 'y', line: c2, st: 1, a: alpha, main});
  g.rect([x + barW, y, w - barW, h], c2, 1.5, alpha * 0.85, main);
}

export {mix, ease};
