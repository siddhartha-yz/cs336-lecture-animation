// Act 2 · Refined 3Blue1Brown Cinema toolkit.
// Jewel-like smooth adjacent-hue gradients, crisp vector geometry on #000000 black,
// ZERO glow on rect/text, ZERO glass material, restrained focal glow (5..7) on 1–2 hero dots.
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
/** 3B1B spotlight dimming: 1.0 when active, quietly dimmed to `low` otherwise. */
export const dimTo = (active: number, low = 0.25) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Crisp typography: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise gently. */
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

/** Monospace numbers and identifiers. */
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

/** LaTeX with 3B1B Write animation (strictly glow = 0). */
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
    role = 'formula' as TextRole,
  } = {},
) {
  if (a <= 0.002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {
    a: clamp(a),
    write: clamp(write),
    color,
    align,
  });
}

/** Width of a compiled LaTeX expression at `size`. */
export const texW = (latex: string, size: number) => measureTex(latex, size).width;

/** Color-linked LaTeX macro using palette tokens. */
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

/** Quiet unframed empirical citation (18px, muted alpha, bottom-right) — never a pill. */
export function cite(g: Stage, label: string, a: number, x = 1812, y = 858, color: Ink = P.gloss) {
  if (a <= 0.002) return;
  ink(g, label, x, y, 18, a * 0.42, color, 'right', 'source');
}

/** Jewel-like smooth adjacent-hue gradient bar/box with crisp 1px–1.4px border (strictly glow = 0). */
export function gradBox(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  fill2: Ink,
  a = 1,
  {
    dir = 'y' as 'x' | 'y',
    fillAlpha = 0.88,
    line = P.white as Ink | undefined,
    st = 1.2,
    main = true,
  }: {dir?: 'x' | 'y'; fillAlpha?: number; line?: Ink; st?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0 || h <= 0) return;
  const al = clamp(a);
  const fa = clamp(fillAlpha);
  if (fa >= 0.72 || !line || st <= 0) {
    g.gradRect([x, y, w, h], fill, fill2, {
      dir,
      a: clamp(al * fa),
      line: line && st > 0 ? line : fill,
      st: line && st > 0 ? st : 0,
      main,
    });
  } else {
    g.gradRect([x, y, w, h], fill, fill2, {
      dir,
      a: clamp(al * fa),
      line: fill,
      st: 0,
      main,
    });
    g.rect([x, y, w, h], line, st, al, main, false, 0);
  }
}

/** Restrained luminous focal accent bead (glow = 5..7) ONLY for 1–2 moving hero dots/curve tips per scene. */
export function focalDot(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: Ink,
  a = 1,
  {glow = 6, main = true, core = true}: {glow?: number; main?: boolean; core?: boolean} = {},
) {
  if (a <= 0.002 || r <= 0) return;
  const al = clamp(a);
  const gl = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, al, main, gl);
  if (core) g.dot(x, y, r * 0.42, P.white, al);
}

/** Flat matte solid data rectangle with crisp 1px–1.25px border (zero gradient sheen, zero glow). */
export function matteBox(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  a = 1,
  {
    fillAlpha = 0.86,
    line = P.white as Ink | undefined,
    st = 1.2,
    main = true,
  }: {fillAlpha?: number; line?: Ink; st?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0 || h <= 0) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {
      fill,
      line,
      st: line ? st : 0,
      a: clamp(a),
      fillAlpha: clamp(fillAlpha),
      main,
    },
  );
}

/** Thin 1.5px Manim SurroundingRectangle spotlighting one key formula term or cell. */
export function surround(
  g: Stage,
  box: Bounds,
  color: Ink = P.yellow,
  a = 1,
  st = 1.6,
  main = false,
) {
  if (a <= 0.002) return;
  g.rect(box, color, st, clamp(a), main, false);
}

/** Smoothly interpolate a SurroundingRectangle between two formula term bounds. */
export function glideBox(a: Bounds, b: Bounds, t: number): Bounds {
  const u = clamp(t);
  return [
    mix(a[0], b[0], u),
    mix(a[1], b[1], u),
    mix(a[2], b[2], u),
    mix(a[3], b[3], u),
  ];
}

/** Crisp 1.1px dashed orthogonal coordinate projection hairlines from (x, y) to axes (ox, oy). */
export function projHairlines(
  g: Stage,
  x: number,
  y: number,
  ox: number,
  oy: number,
  color: Ink,
  a: number,
) {
  if (a <= 0.002) return;
  const al = clamp(a);
  if (Math.abs(oy - y) > 8) {
    g.line([x, oy, x, y], color, 1.1, al, false, false, true);
  }
  if (Math.abs(x - ox) > 8) {
    g.line([ox, y, x, y], color, 1.1, al, false, false, true);
  }
}

/** Clean horizontal Manim curly brace (dir = 1 points down, dir = -1 points up). */
export function hBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 1 | -1,
  color: Ink,
  a: number,
  depth = 14,
  st = 1.6,
) {
  if (a <= 0.002 || x1 <= x0 + 16) return;
  const xm = (x0 + x1) * 0.5;
  const r = Math.min(depth, (x1 - x0) * 0.16);
  const ym = y + dir * r * 0.52;
  const yt = y + dir * depth;
  const pts: XY[] = [
    [x0, y],
    [x0 + r * 0.25, ym],
    [x0 + r * 0.85, ym],
    [xm - r * 0.75, ym],
    [xm - r * 0.18, ym + dir * r * 0.18],
    [xm, yt],
    [xm + r * 0.18, ym + dir * r * 0.18],
    [xm + r * 0.75, ym],
    [x1 - r * 0.85, ym],
    [x1 - r * 0.25, ym],
    [x1, y],
  ];
  g.path(pts, color, st, clamp(a));
}

/** Clean vertical Manim curly brace (dir = -1 points left, dir = 1 points right). */
export function vBrace(
  g: Stage,
  y0: number,
  y1: number,
  x: number,
  dir: 1 | -1,
  color: Ink,
  a: number,
  depth = 14,
  st = 1.6,
) {
  if (a <= 0.002 || y1 <= y0 + 16) return;
  const ym = (y0 + y1) * 0.5;
  const r = Math.min(depth, (y1 - y0) * 0.16);
  const xm = x + dir * r * 0.52;
  const xt = x + dir * depth;
  const pts: XY[] = [
    [x, y0],
    [xm, y0 + r * 0.25],
    [xm, y0 + r * 0.85],
    [xm, ym - r * 0.75],
    [xm + dir * r * 0.18, ym - r * 0.18],
    [xt, ym],
    [xm + dir * r * 0.18, ym + r * 0.18],
    [xm, ym + r * 0.75],
    [xm, y1 - r * 0.85],
    [xm, y1 - r * 0.25],
    [x, y1],
  ];
  g.path(pts, color, st, clamp(a));
}

/** Ultra-clean 3B1B axes with quiet 1px horizontal hairlines. */
export function axes2D(
  g: Stage,
  ox: number,
  oy: number,
  pw: number,
  ph: number,
  a: number,
  {
    gridY = 4,
    gridX = 0,
    axisColor = P.white as Ink,
    gridColor = P.axis as Ink,
    gridAlpha = 0.28,
    arrow = true,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  for (let i = 1; i <= gridY; i++) {
    const gy = oy - (ph * i) / gridY;
    g.line([ox, gy, ox + pw, gy], gridColor, 1, a * gridAlpha);
  }
  for (let i = 1; i <= gridX; i++) {
    const gx = ox + (pw * i) / gridX;
    g.line([gx, oy, gx, oy - ph], gridColor, 1, a * gridAlpha * 0.75);
  }
  g.line([ox, oy, ox + pw + (arrow ? 10 : 0), oy], axisColor, 1.8, a, arrow, main);
  g.line([ox, oy, ox, oy - ph - (arrow ? 12 : 0)], axisColor, 1.8, a, arrow, main);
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

/** Crisp matte travelling dot along a polyline (zero glow). */
export function pulseDot(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env);
  g.dot(x, y, r * 0.4, P.white, env);
}

/** Deterministic pseudo-random in [0, 1). */
export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}

/** Crisp matte checkmark (zero glow). */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.10, y + s * 0.36],
      [x + s * 0.54, y - s * 0.42],
    ],
    color,
    2.8,
    clamp(a),
  );
}

/** Crisp matte cross mark (zero glow). */
export function cross(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  const r = s * 0.42;
  g.line([x - r, y - r, x + r, y + r], color, 2.6, clamp(a));
  g.line([x - r, y + r, x + r, y - r], color, 2.6, clamp(a));
}
