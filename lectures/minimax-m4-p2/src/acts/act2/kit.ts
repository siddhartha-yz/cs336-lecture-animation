// Act 2 · Cinema v3 toolkit. Every coordinate is a 1080p pixel; every motion is a float ease.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Draw = (g: Stage, b: Clock) => void;

/** Smooth 0 -> 1 ramp over `dur` frames starting at frame `start`. */
export const ramp = (f: number, start: number, dur = 30) => ease((f - start) / dur);
/** Linear 0 -> 1 progress over `dur` frames starting at frame `start`. */
export const lin = (f: number, start: number, dur = 30) => clamp((f - start) / dur);
/** Smooth 1 -> 0 fade-out over `dur` frames starting at frame `start`. */
export const fall = (f: number, start: number, dur = 26) => 1 - ease((f - start) / dur);
/** Focus envelope: full ink while active, dimmed context level otherwise. */
export const dimTo = (active: number, low = 0.28) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
export function ink(
  g: Stage,
  s: string,
  x: number,
  y: number,
  size: number,
  a = 1,
  color: Ink = P.white,
  align: 'left' | 'center' | 'right' = 'center',
  role: TextRole = 'anchor',
  weight: 400 | 700 = 400,
) {
  if (a <= 0.002) return;
  g.text(s, x, y, size, role, {
    a: clamp(a),
    color,
    align,
    font: 'math',
    weight,
    rise: HAN.test(s) ? clamp(4 * a) : 1,
  });
}

/** Monospace numbers / identifiers. */
export function mono(
  g: Stage,
  s: string,
  x: number,
  y: number,
  size: number,
  a = 1,
  color: Ink = P.white,
  align: 'left' | 'center' | 'right' = 'center',
) {
  if (a <= 0.002) return;
  g.text(s, x, y, size, 'number', {a: clamp(a), color, align, font: 'mono'});
}

/** LaTeX with 3B1B Write stroke-then-fill animation. */
export function tex(
  g: Stage,
  latex: string,
  x: number,
  y: number,
  size: number,
  {
    a = 1,
    write = 1,
    color = P.white as Ink,
    align = 'center' as 'left' | 'center' | 'right',
    glow = 0,
    role = 'formula' as TextRole,
  } = {},
) {
  if (a <= 0.002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {
    a: clamp(a),
    write: clamp(write),
    color,
    align,
    glow: write >= 0.99 ? glow : 0,
  });
}

/** Width of a compiled LaTeX expression at `size`. */
export const texW = (latex: string, size: number) => measureTex(latex, size).width;

/** Color-linked LaTeX macro using palette tokens. */
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

/** Dark-tinted Cinema v3 glass card with crisp border and optional left accent bar. */
export function card(
  g: Stage,
  [x, y, w, h]: Bounds,
  accent: Ink,
  a = 1,
  {
    fillAlpha = 0.20,
    borderAlpha = 0.85,
    st = 1.8,
    glow = 0,
    accentBar = false,
    fill2,
    main = true,
  }: {
    fillAlpha?: number;
    borderAlpha?: number;
    st?: number;
    glow?: number;
    accentBar?: boolean;
    fill2?: Ink;
    main?: boolean;
  } = {},
) {
  if (a <= 0.002) return;
  g.gradRect([x, y, w, h], accent, fill2 ?? P.bg, {
    dir: 'y',
    a: clamp(a * fillAlpha),
    line: accent,
    st: 0,
    main,
  });
  g.rect([x, y, w, h], accent, st, clamp(a * borderAlpha), main, false, glow);
  if (accentBar) {
    g.data([x, y + 6, 5, Math.max(8, h - 12)], accent, clamp(a), glow);
  }
}

/** Consistent top scene header bar (y = 66, strictly inside safe top zone). */
export function header(
  g: Stage,
  title: string,
  rightTag: string,
  a: number,
  tagColor: Ink = P.gold,
) {
  if (a <= 0.002) return;
  ink(g, title, 108, 64, 30, a, P.white, 'left', 'anchor', 700);
  if (rightTag) {
    ink(g, rightTag, 1812, 64, 23, a * 0.92, tagColor, 'right', 'anchor', 700);
  }
  g.line([108, 94, 1812, 94], P.axis, 1.2, a * 0.55);
}

/** Circular arc polyline (radians, 0 = +x, clockwise on screen). */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): XY[] {
  return Array.from({length: n + 1}, (_, i) => {
    const q = mix(a0, a1, i / n);
    return [cx + r * Math.cos(q), cy + r * Math.sin(q)] as XY;
  });
}

/** Partial polyline: first fraction `t` of the path by arc length. */
export function trace(points: XY[], t: number): XY[] {
  if (t >= 1) return points;
  if (t <= 0 || points.length < 2) return [];
  const seg = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let d = seg.reduce((s, v) => s + v, 0) * t;
  const out: XY[] = [points[0]];
  for (let i = 0; i < seg.length; i++) {
    if (d >= seg[i]) {
      out.push(points[i + 1]);
      d -= seg[i];
      continue;
    }
    const k = seg[i] ? d / seg[i] : 0;
    out.push([mix(points[i][0], points[i + 1][0], k), mix(points[i][1], points[i + 1][1], k)]);
    break;
  }
  return out;
}

export function along(points: XY[], t: number): XY {
  const part = trace(points, clamp(t));
  return part.length ? part[part.length - 1] : points[0];
}

/** Point on a cubic Bézier curve. */
export function bez(p0: XY, c1: XY, c2: XY, p1: XY, t: number): XY {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Vertical S-curve polyline. */
export function sPath(p0: XY, p1: XY, n = 28): XY[] {
  const ym = (p0[1] + p1[1]) * 0.5;
  return Array.from({length: n + 1}, (_, i) => bez(p0, [p0[0], ym], [p1[0], ym], p1, i / n));
}

/** Horizontal S-curve polyline. */
export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const xm = (p0[0] + p1[0]) * 0.5;
  return Array.from({length: n + 1}, (_, i) => bez(p0, [xm, p0[1]], [xm, p1[1]], p1, i / n));
}

/** Periodic phase in [0, 1). */
export const cycle = (frame: number, period: number, offset = 0) =>
  (((frame / period + offset) % 1) + 1) % 1;

/** Luminous travelling packet along a polyline. */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [
    [0.05, 0.52, 0.25],
    [0.024, 0.78, 0.52],
    [0, 1, 1],
  ]) {
    const t = u - lag;
    const env = clamp(t / 0.07) * clamp((1 - u) / 0.07) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op, false, lag ? 0 : 8);
    if (!lag) g.dot(x, y, r * 0.38, P.white, env);
  }
}

/** Deterministic pseudo-random in [0, 1). */
export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}

/** Gradient interval bar split into `n` cells. */
export function intervals(
  g: Stage,
  [x, y, w, h]: Bounds,
  n: number,
  a: number,
  {
    c1 = P.blue as Ink,
    c2 = P.green as Ink,
    hi1 = P.cyan as Ink,
    hi2 = P.green as Ink,
    base = 0.34,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 10,
    edge = P.white as Ink,
  } = {},
) {
  if (a <= 0.002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {a: a * base, line: edge, st: 1.25});
  for (let i = 1; i < n; i++) {
    g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.5 * a);
  }
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) {
      g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {
        a: a * l,
        line: P.white,
        st: 1.4,
        glow: glow * l,
      });
    }
  }
}

/** Small crisp checkmark. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.10, y + s * 0.36],
      [x + s * 0.54, y - s * 0.42],
    ],
    color,
    3.2,
    a,
    false,
    false,
    6,
  );
}

/** Small crisp cross mark. */
export function cross(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  const r = s * 0.42;
  g.line([x - r, y - r, x + r, y + r], color, 3.0, a);
  g.line([x - r, y + r, x + r, y - r], color, 3.0, a);
}
