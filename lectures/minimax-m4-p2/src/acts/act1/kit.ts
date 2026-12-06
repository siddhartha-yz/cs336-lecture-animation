// Act 1 · Cinema v3 kit. Every coordinate is a 1080p pixel; every motion is a float ease.
import type {Cam3D, Vec3} from '../../cinema3d';
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;

/** Smooth 0 -> 1 ease starting at frame `start` over `length` frames. */
export const ramp = (f: number, start: number, length = 30) => ease((f - start) / Math.max(1, length));
/** Linear 0 -> 1 ramp starting at frame `start` over `length` frames. */
export const lin = (f: number, start: number, length = 30) => clamp((f - start) / Math.max(1, length));
/** Smooth 1 -> 0 fade completing at frame `end` over `length` frames. */
export const fadeOut = (f: number, end: number, length = 26) => 1 - ease((f - (end - length)) / Math.max(1, length));
/** Window envelope: 0 -> 1 at `start`, 1 -> 0 finishing at `end`. */
export const span = (f: number, start: number, end: number, inLen = 26, outLen = 26) =>
  ramp(f, start, inLen) * fadeOut(f, end, outLen);
/** Focus envelope: full ink while active, readable dimmed level otherwise (never unreadable ghost). */
export const dimTo = (active: number, low = 0.5) => mix(low, 1, clamp(active));
/** Periodic phase in [0, 1). */
export const cycle = (frame: number, period: number, offset = 0) => (((frame / period + offset) % 1) + 1) % 1;
/** Deterministic pseudo-random in [0, 1) for static layout placement (never for motion). */
export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}

/** Project a 3D point via Cam3D into a 2D pixel coordinate. */
export const proj = (cam: Cam3D, p: Vec3): XY => {
  const q = cam.project(p);
  return [q.x, q.y];
};

const HAN = /\p{Script=Han}/u;
/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise cleanly. */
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

/** Monospace digits / paths / identifiers. */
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

/** LaTeX with 3B1B Write: always starts from 0 and finishes cleanly at 1. Never pass CJK. */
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
    glow: write >= 1 ? glow : 0,
  });
}

export const texW = (latex: string, size: number) => measureTex(latex, size).width;
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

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

/** Vertical S-curve control points. */
export function sCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const ym = (p0[1] + p1[1]) / 2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}
export function sPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

/** Horizontal S-curve control points. */
export function hCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const xm = (p0[0] + p1[0]) / 2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}
export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

/** Travelling luminous packet along a polyline. */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [
    [0.052, 0.55, 0.28],
    [0.025, 0.78, 0.56],
    [0, 1, 1],
  ]) {
    const t = u - lag;
    const env = clamp(t / 0.07) * clamp((1 - u) / 0.07) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op, false, lag ? 0 : 12);
    if (!lag) g.dot(x, y, r * 0.38, P.white, env);
  }
}

/** Dark-tinted vertical Cinema v3 glass card with crisp border, accent bar, and high-contrast white text. */
export function glassCard(
  g: Stage,
  box: Bounds,
  color: Ink,
  a = 1,
  {
    fillAlpha = 0.4,
    stripe = 'top' as 'top' | 'left' | 'none',
    accent2 = P.white as Ink,
    glow = 0,
    dashed = false,
    main = true,
    st = 2,
  } = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  g.gradRect(box, color, P.bg, {dir: 'y', a: fillAlpha * a, line: color, st: 0, main});
  g.rect(box, color, st, 0.92 * a, main, dashed, glow * a);
  if (stripe === 'top') {
    g.gradRect([x + 2, y + 2, w - 4, 5], color, accent2, {a: 0.92 * a, line: color, st: 0, glow: glow * 0.6 * a, main: false});
  } else if (stripe === 'left') {
    g.gradRect([x + 2, y + 2, 6, h - 4], color, accent2, {dir: 'y', a: 0.95 * a, line: color, st: 0, glow: glow * 0.6 * a, main: false});
  }
}

/** Bilingual glass plaque with generous padding and crisp two-line stack. */
export function plaque(
  g: Stage,
  box: Bounds,
  color: Ink,
  en: string,
  zh: string,
  a = 1,
  {
    sizes = [24, 21] as [number, number],
    fillAlpha = 0.4,
    accent2 = P.white as Ink,
    glow = 0,
    stripe = 'top' as 'top' | 'left' | 'none',
    main = true,
    weight = 700 as 400 | 700,
    dashed = false,
  } = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  glassCard(g, box, color, a, {fillAlpha, stripe, accent2, glow, dashed, main});
  const gap = (sizes[0] + sizes[1]) * 0.5 + 14;
  ink(g, en, x + w / 2, y + h / 2 - gap / 2 + 3, sizes[0], a, P.white, 'center', 'anchor', weight);
  ink(g, zh, x + w / 2, y + h / 2 + gap / 2 + 3, sizes[1], 0.94 * a, P.gloss, 'center', 'gloss');
}

/** Compact pill badge with dark glass fill and centered bold label. */
export function pill(
  g: Stage,
  box: Bounds,
  color: Ink,
  text: string,
  a = 1,
  {size = 21, fillAlpha = 0.4, glow = 0, useMono = false, main = false} = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  g.gradRect(box, color, P.bg, {dir: 'y', a: fillAlpha * a, line: color, st: 0, main});
  g.rect(box, color, 1.8, 0.92 * a, main, false, glow * a);
  if (useMono) mono(g, text, x + w / 2, y + h / 2 + 1, size, a, P.white, 'center', 700);
  else ink(g, text, x + w / 2, y + h / 2 + 1, size, a, P.white, 'center', 'anchor', 700);
}

/** Top scene header bar (y = 76..118), clear of all apparatus below y = 140. */
export function header(
  g: Stage,
  en: string,
  zh: string,
  a = 1,
  accent: Ink = P.cyan,
  badge?: {label: string; color: Ink},
) {
  if (a <= 0.002) return;
  ink(g, en, 96, 86, 30, a, P.white, 'left', 'anchor', 700);
  ink(g, zh, 96, 122, 22, 0.92 * a, P.gloss, 'left', 'gloss');
  g.line([96, 142, 620, 142], accent, 2, 0.55 * a, false, false, false, 6 * a);
  if (badge) {
    pill(g, [1490, 72, 334, 48], badge.color, badge.label, a, {size: 21, fillAlpha: 0.38, glow: 6, main: false});
  }
}

/** Vector check mark. */
export function checkMark(g: Stage, x: number, y: number, s: number, color: Ink, a = 1, glow = 8) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - 0.45 * s, y + 0.05 * s],
      [x - 0.1 * s, y + 0.42 * s],
      [x + 0.52 * s, y - 0.4 * s],
    ],
    color,
    3.4,
    a,
    false,
    false,
    glow * a,
  );
}

/** Vector X cross mark. */
export function crossMark(g: Stage, x: number, y: number, s: number, color: Ink, a = 1, glow = 8) {
  if (a <= 0.002) return;
  const r = s * 0.42;
  g.line([x - r, y - r, x + r, y + r], color, 3.2, a, false, false, false, glow * a);
  g.line([x + r, y - r, x - r, y + r], color, 3.2, a, false, false, false, glow * a);
}

/** Vector padlock icon centered at (cx, cy). */
export function lockIcon(g: Stage, cx: number, cy: number, s: number, color: Ink, a = 1, glow = 10) {
  if (a <= 0.002) return;
  const bw = s * 1.15,
    bh = s * 0.88;
  // Shackle arch
  g.path(arc(cx, cy - bh * 0.34, bw * 0.3, Math.PI, 2 * Math.PI, 20), color, 3, a, false, false, glow * a);
  // Lock body
  g.gradRect([cx - bw / 2, cy - bh * 0.34, bw, bh], color, P.bg, {
    dir: 'y',
    a: 0.44 * a,
    line: color,
    st: 0,
    main: false,
  });
  g.rect([cx - bw / 2, cy - bh * 0.34, bw, bh], color, 2.2, a, false, false, glow * a);
  // Keyhole
  g.dot(cx, cy + bh * 0.06, s * 0.12, P.white, a);
  g.line([cx, cy + bh * 0.08, cx, cy + bh * 0.32], P.white, 2.4, a);
}

/** Vector gear ring centered at (cx, cy), smoothly rotated by `angle` radians. */
export function gearRing(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  teeth: number,
  angle: number,
  color: Ink,
  a = 1,
  glow = 8,
) {
  if (a <= 0.002) return;
  const pts: XY[] = [];
  for (let i = 0; i < teeth; i++) {
    const q0 = angle + (i / teeth) * 2 * Math.PI;
    const step = (2 * Math.PI) / teeth;
    const r0 = rOuter - 9,
      r1 = rOuter;
    pts.push([cx + r0 * Math.cos(q0), cy + r0 * Math.sin(q0)]);
    pts.push([cx + r1 * Math.cos(q0 + step * 0.18), cy + r1 * Math.sin(q0 + step * 0.18)]);
    pts.push([cx + r1 * Math.cos(q0 + step * 0.52), cy + r1 * Math.sin(q0 + step * 0.52)]);
    pts.push([cx + r0 * Math.cos(q0 + step * 0.7), cy + r0 * Math.sin(q0 + step * 0.7)]);
  }
  g.poly(pts, {fill: color, fill2: P.bg, line: color, st: 2, a: 0.88 * a, fillAlpha: 0.24, glow: glow * a, main: false});
  g.path(arc(cx, cy, rInner, 0, 2 * Math.PI, 36), color, 1.8, 0.7 * a, false);
}

/** Circular progress dial (track + glowing arc + ticks) with generous center clearance. */
export function dial(g: Stage, cx: number, cy: number, r: number, t: number, color: Ink, a: number, lit = 1) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 64), P.axis, 4, 0.65 * a, false);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 12;
    const r0 = r + 6,
      r1 = r + (i % 6 ? 10 : 14);
    g.line([cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)], P.gloss, 1.2, 0.45 * a);
  }
  if (t > 0.002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 64), color, 6.5, a * mix(0.58, 1, lit), true, false, 14 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 7, color, a, false, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 2.8, P.white, a);
  }
}

/** Gradient interval bar split into `n` cells with per-cell smooth glow lighting. */
export function intervals(
  g: Stage,
  [x, y, w, h]: Bounds,
  n: number,
  a: number,
  {
    c1 = P.blue as Ink,
    c2 = P.cyan as Ink,
    hi1 = P.cyan as Ink,
    hi2 = P.green as Ink,
    base = 0.28,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 10,
    edge = P.lightCyan as Ink,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {a: a * base, line: edge, st: 1.2, main});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.42 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {a: a * l, line: P.white, st: 1.3, glow: glow * l, main: false});
  }
}
