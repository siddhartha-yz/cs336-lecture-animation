// Refined 3Blue1Brown Cinema vector kit. Every coordinate is a 1080p pixel; every motion is a float ease.
import type {Cam3D, Vec3} from '../../cinema3d';
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;

/** Project a 3D point via Cam3D into a 2D pixel coordinate. */
export const proj = (cam: Cam3D, p: Vec3): XY => {
  const q = cam.project(p);
  return [q.x, q.y];
};

/** Luminous adjacent-hue companion for smooth jewel-like gradients (100% 16+1 palette). */
export function pairHue(fill: Ink): Ink {
  switch (fill) {
    case P.blue:
      return P.lightCyan;
    case P.cyan:
      return P.lightCyan;
    case P.lightCyan:
      return P.cyan;
    case P.green:
      return P.cyan;
    case P.gold:
      return P.orange;
    case P.orange:
      return P.gold;
    case P.coral:
      return P.orange;
    case P.purple:
      return P.magenta;
    case P.magenta:
      return P.pink;
    case P.white:
      return P.gloss;
    default:
      return P.bg;
  }
}

/** Smooth 0 -> 1 ease starting at frame `start` over `length` frames. */
export const ramp = (f: number, start: number, length = 30) => ease((f - start) / Math.max(1, length));
/** Linear 0 -> 1 ramp starting at frame `start` over `length` frames. */
export const lin = (f: number, start: number, length = 30) => clamp((f - start) / Math.max(1, length));
/** Smooth 1 -> 0 fade completing at frame `end` over `length` frames. */
export const fadeOut = (f: number, end: number, length = 26) => 1 - ease((f - (end - length)) / Math.max(1, length));
/** Window envelope: 0 -> 1 at `start`, 1 -> 0 finishing at `end`. */
export const span = (f: number, start: number, end: number, inLen = 28, outLen = 28) =>
  ramp(f, start, inLen) * fadeOut(f, end, outLen);
/** Authentic 3B1B spotlight dimming: 1.0 when focused, 0.24 when resting in background. */
export const spot = (active: number, low = 0.24) => mix(low, 1, clamp(active));
/** Periodic phase in [0, 1). */
export const cycle = (frame: number, period: number, offset = 0) => (((frame / period + offset) % 1) + 1) % 1;
/** Deterministic pseudo-random in [0, 1) for static layout placement. */
export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}

const HAN = /\p{Script=Han}/u;
/** Clean serif/math label (Latin Modern for Latin, Noto Serif SC for Han). */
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

/** Monospace digits, paths, or code identifiers. */
export function mono(
  g: Stage,
  s: string,
  x: number,
  y: number,
  size: number,
  a = 1,
  color: Ink = P.white,
  align: 'left' | 'center' | 'right' = 'center',
  weight: 400 | 700 = 400,
) {
  if (a <= 0.002) return;
  g.text(s, x, y, size, 'number', {a: clamp(a), color, align, font: 'mono', weight});
}

/** Matte Manim LaTeX formula with smooth Write animation (always starts from 0, finishes at 1). */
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

export const texW = (latex: string, size: number) => measureTex(latex, size).width;
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

/** Refined 3B1B jewel gradient box with crisp 1px-1.4px highlight border (strictly glow=0 on rect). */
export function gradBox(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  fill2: Ink = pairHue(fill),
  a = 1,
  {
    dir = 'x' as 'x' | 'y',
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.86,
    main = true,
  } = {},
) {
  if (a <= 0.002 || w <= 0 || h <= 0) return;
  const alpha = clamp(a);
  const fa = clamp(fillAlpha);
  if (dir === 'y') {
    g.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      {fill, fill2, line: st > 0 ? line : undefined, st, a: alpha, fillAlpha: fa, main},
    );
  } else if (fa >= 0.94) {
    g.gradRect([x, y, w, h], fill, fill2, {dir: 'x', line: st > 0 ? line : ('' as Ink), st, a: alpha, glow: 0, main});
  } else {
    g.gradRect([x, y, w, h], fill, fill2, {dir: 'x', line: '' as Ink, st: 0, a: clamp(alpha * fa), glow: 0, main: st <= 0 && main});
    if (st > 0) g.rect([x, y, w, h], line, st, alpha, main);
  }
}

/** Refined 3B1B box defaulting to luminous adjacent-hue jewel gradient (strictly glow=0 on rect). */
export function matteBox(
  g: Stage,
  box: Bounds,
  fill: Ink,
  a = 1,
  {
    fill2 = pairHue(fill) as Ink,
    dir = 'x' as 'x' | 'y',
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.86,
    main = true,
  } = {},
) {
  gradBox(g, box, fill, fill2, a, {dir, line, st, fillAlpha, main});
}

/** Smooth dual-layer alpha cross-fade between two gradient fill pairs (zero hard-cut color flips). */
export function fadeMatteBox(
  g: Stage,
  box: Bounds,
  c0: Ink,
  c1: Ink,
  t: number,
  a = 1,
  {
    c0b = pairHue(c0) as Ink,
    c1b = pairHue(c1) as Ink,
    dir = 'x' as 'x' | 'y',
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.86,
    main = true,
  } = {},
) {
  const u = clamp(t);
  if (a <= 0.002) return;
  if (1 - u > 0.004) gradBox(g, box, c0, c0b, a * (1 - u), {dir, line, st, fillAlpha, main});
  if (u > 0.004) gradBox(g, box, c1, c1b, a * u, {dir, line, st, fillAlpha, main});
}

/** Thin Manim SurroundingRectangle (no fill, crisp 1.5px stroke). */
export function frameBox(
  g: Stage,
  box: Bounds,
  line: Ink = P.gold,
  a = 1,
  {st = 1.5, dashed = false, main = false} = {},
) {
  if (a <= 0.002) return;
  g.rect(box, line, st, clamp(a), main, dashed);
}

/** Smoothly interpolate between two Bounds rectangles for gliding Manim focus frames. */
export function lerpBox(a: Bounds, b: Bounds, t: number): Bounds {
  const u = clamp(t);
  return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u)];
}

/** Polyline of a circular arc (radians, 0 = +x, clockwise on screen). */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): XY[] {
  return Array.from({length: n + 1}, (_, i) => {
    const q = mix(a0, a1, i / n);
    return [cx + r * Math.cos(q), cy + r * Math.sin(q)] as XY;
  });
}

/** Partial polyline: first fraction `t` by arc length. */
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

/** Point on a cubic Bezier. */
export function bez(p0: XY, c1: XY, c2: XY, p1: XY, t: number): XY {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

export function hCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const xm = (p0[0] + p1[0]) / 2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

export function sCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const ym = (p0[1] + p1[1]) / 2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}

export function sPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

/** Crisp travelling dot along a polyline; optional restrained focal glow (5..7) ONLY for hero pulses. */
export function tokenDot(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.5, glow = 0) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  const gRad = glow > 0 ? Math.min(7, glow) * env : 0;
  g.dot(x, y, r, color, env, false, gRad);
  g.dot(x, y, r * 0.42, P.white, env);
}

/** Restrained hero focal dot (strictly glow 5..7 on dot only). */
export function focalDot(g: Stage, x: number, y: number, r: number, color: Ink, a = 1, glow = 6, main = false) {
  if (a <= 0.002) return;
  const alpha = clamp(a);
  g.dot(x, y, r, color, alpha, main, Math.min(7, Math.max(0, glow)) * alpha);
  g.dot(x, y, r * 0.44, P.white, alpha);
}

/** Tiny 3B1B probability pie gauge (crisp circle + jewel wedge). */
export function pieGauge(g: Stage, cx: number, cy: number, r: number, frac: number, color: Ink, a = 1) {
  if (a <= 0.002) return;
  const ring = arc(cx, cy, r, 0, 2 * Math.PI, 36);
  g.poly(ring.slice(0, -1), {fill: P.axis, line: P.white, st: 1.25, a: clamp(a), fillAlpha: 0.22, main: false});
  const f = clamp(frac);
  if (f > 0.005) {
    const wedge: XY[] = [[cx, cy], ...arc(cx, cy, r - 0.8, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * f, 28)];
    g.poly(wedge, {fill: color, fill2: pairHue(color), line: P.white, st: 0.8, a: clamp(a), fillAlpha: 0.88, main: false});
  }
}

/** Crisp minimalist mechanical gear with adjacent-hue jewel fill, spokes, and inner bevel hub. */
export function matteGear(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  teeth: number,
  angle: number,
  color: Ink,
  a = 1,
  {fill2 = pairHue(color) as Ink, fillAlpha = 0.28, spokes = 6, main = true} = {},
) {
  if (a <= 0.002) return;
  const pts: XY[] = [];
  const step = (2 * Math.PI) / teeth;
  const rRoot = rOuter - 16;
  for (let i = 0; i < teeth; i++) {
    const q = angle + i * step;
    pts.push([cx + rRoot * Math.cos(q), cy + rRoot * Math.sin(q)]);
    pts.push([cx + rOuter * Math.cos(q + step * 0.16), cy + rOuter * Math.sin(q + step * 0.16)]);
    pts.push([cx + rOuter * Math.cos(q + step * 0.5), cy + rOuter * Math.sin(q + step * 0.5)]);
    pts.push([cx + rRoot * Math.cos(q + step * 0.66), cy + rRoot * Math.sin(q + step * 0.66)]);
  }
  g.poly(pts, {fill: color, fill2, line: color, st: 1.8, a: clamp(a), fillAlpha: clamp(fillAlpha), main});
  // Crisp inner pitch ring highlight for metallic jewel depth
  g.path(arc(cx, cy, rRoot - 3, 0, 2 * Math.PI, 48), P.white, 1.0, 0.34 * clamp(a));
  // Annular spokes connect central label hub to toothed rim (visibly rotate without crossing hub text)
  const rSpoke0 = rInner + 2;
  const rSpoke1 = Math.max(rSpoke0 + 4, rRoot - 2);
  for (let i = 0; i < spokes; i++) {
    const q = angle + (i / spokes) * 2 * Math.PI;
    g.line(
      [cx + rSpoke0 * Math.cos(q), cy + rSpoke0 * Math.sin(q), cx + rSpoke1 * Math.cos(q), cy + rSpoke1 * Math.sin(q)],
      color,
      1.6,
      0.66 * clamp(a),
    );
  }
  g.poly(arc(cx, cy, rInner, 0, 2 * Math.PI, 40).slice(0, -1), {
    fill: P.bg,
    line: color,
    st: 1.5,
    a: clamp(a),
    fillAlpha: 0.88,
    main: false,
  });
}

/** Crisp matte vector check mark. */
export function checkMark(g: Stage, x: number, y: number, s: number, color: Ink, a = 1) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - 0.44 * s, y + 0.04 * s],
      [x - 0.1 * s, y + 0.4 * s],
      [x + 0.5 * s, y - 0.38 * s],
    ],
    color,
    3,
    clamp(a),
  );
}

/** Crisp matte vector X cross mark. */
export function crossMark(g: Stage, x: number, y: number, s: number, color: Ink, a = 1) {
  if (a <= 0.002) return;
  const r = s * 0.4;
  g.line([x - r, y - r, x + r, y + r], color, 2.8, clamp(a));
  g.line([x + r, y - r, x - r, y + r], color, 2.8, clamp(a));
}

/** Crisp matte vector padlock icon centered at (cx, cy). */
export function padlock(g: Stage, cx: number, cy: number, s: number, color: Ink, a = 1) {
  if (a <= 0.002) return;
  const bw = s * 1.1;
  const bh = s * 0.84;
  g.path(arc(cx, cy - bh * 0.32, bw * 0.3, Math.PI, 2 * Math.PI, 20), color, 2.6, clamp(a));
  matteBox(g, [cx - bw / 2, cy - bh * 0.32, bw, bh], color, clamp(a), {
    line: P.white,
    st: 1.25,
    fillAlpha: 0.85,
    main: false,
  });
  g.dot(cx, cy + bh * 0.04, s * 0.11, P.bg, clamp(a));
  g.line([cx, cy + bh * 0.06, cx, cy + bh * 0.28], P.bg, 2.2, clamp(a));
}

/** Minimalist Manim horizontal brace spanning [x0, x1] at baseline y (dir = 1 points down, -1 up). */
export function hBrace(g: Stage, x0: number, x1: number, y: number, dir: 1 | -1, color: Ink, a = 1, depth = 12) {
  if (a <= 0.002 || x1 <= x0 + 8) return;
  const xm = (x0 + x1) * 0.5;
  const d = dir * depth;
  g.path(
    [
      [x0, y],
      [x0 + 6, y + d * 0.5],
      [xm - 8, y + d * 0.5],
      [xm, y + d],
      [xm + 8, y + d * 0.5],
      [x1 - 6, y + d * 0.5],
      [x1, y],
    ],
    color,
    1.5,
    clamp(a),
  );
}
