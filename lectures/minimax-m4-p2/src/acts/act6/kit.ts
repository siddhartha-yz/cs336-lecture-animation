// Act 6 · Cinema v3 kit. Every coordinate is a 1080p pixel; every motion is a float ease.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Draw = (g: Stage, b: Clock) => void;

/** Smooth 0 -> 1 ramp starting at exact frame `start` over `dur` frames. */
export const ramp = (f: number, start: number, dur = 28) => ease((f - start) / Math.max(1, dur));
/** Smooth 1 -> 0 fade finishing at exact frame `end` over `dur` frames. */
export const fadeOut = (f: number, end: number, dur = 24) => 1 - ease((f - (end - dur)) / Math.max(1, dur));
/** Linear 0 -> 1 clamp over [start, start + dur]. */
export const lin = (f: number, start: number, dur: number) => clamp((f - start) / Math.max(1, dur));
/** Smooth focus envelope between low and 1. */
export const dimTo = (active: number, low = .28) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in cleanly. */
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
  if (a <= .002) return;
  g.text(s, x, y, size, role, {
    a: clamp(a),
    color,
    align,
    font: 'math',
    weight,
    rise: HAN.test(s) ? clamp(4 * a) : 1,
  });
}

/** Monospace digits / compact benchmark codes. */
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
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a: clamp(a), color, align, font: 'mono', weight});
}

/** LaTeX with 3B1B Write: always starts from 0 and finishes cleanly at 1 (never non-zero floor). */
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
  if (a <= .002 || write <= 0) return;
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

/** Thousands separators with fixed decimals (natural Arabic numerals only). */
export function fmt(v: number, decimals = 0) {
  const neg = v < 0;
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + grouped + (frac ? '.' + frac : '');
}

/** Count-up readout that lands exactly on the published value. */
export const counted = (value: number, t: number, decimals = 0) => fmt(value * clamp(t), decimals);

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

export function bez(p0: XY, c1: XY, c2: XY, p1: XY, t: number): XY {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const xm = (p0[0] + p1[0]) * .5;
  return Array.from({length: n + 1}, (_, i) => bez(p0, [xm, p0[1]], [xm, p1[1]], p1, i / n));
}

export function sPath(p0: XY, p1: XY, n = 28): XY[] {
  const ym = (p0[1] + p1[1]) * .5;
  return Array.from({length: n + 1}, (_, i) => bez(p0, [p0[0], ym], [p1[0], ym], p1, i / n));
}

/** Travelling luminous packet along a polyline. */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[.055, .55, .28], [.026, .78, .55], [0, 1, 1]]) {
    const t = u - lag;
    const env = clamp(t / .06) * clamp((1 - u) / .06) * a;
    if (env <= 0) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op, !lag, lag ? 0 : 12);
    if (!lag) g.dot(x, y, r * .36, P.white, env);
  }
}

export const cycle = (frame: number, period: number, offset = 0) => ((frame / period + offset) % 1 + 1) % 1;

/** Gradient interval telemetry bar split into `n` cells with per-cell lighting. */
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
    base = .26,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 8,
    edge = P.axis as Ink,
  } = {},
) {
  if (a <= .002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {a: a * base, line: edge, st: 1.1, main: false});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, .45 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .01) g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {a: a * l, line: P.white, st: 1.2, glow: glow * l, main: false});
  }
}

/** Circular progress dial with subtle ticks and luminous arc. */
export function dial(g: Stage, cx: number, cy: number, r: number, t: number, color: Ink, a: number, lit = 1) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 56), P.axis, 4, .6 * a, true);
  for (let i = 0; i < 20; i++) {
    const q = -Math.PI / 2 + i * (Math.PI / 10);
    const r0 = r + 6;
    const r1 = r + (i % 5 ? 10 : 14);
    g.line([cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)], P.gloss, 1.2, .38 * a);
  }
  if (t > .002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 56), color, 6.5, a * mix(.55, 1, lit), true, false, 14 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 6.5, color, a, true, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 2.8, P.white, a);
  }
}

/** Crisp vector checkmark with optional glow. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a = 1, glow = 6) {
  if (a <= .002) return;
  g.path([[x, y], [x + .36 * s, y + .36 * s], [x + s, y - .42 * s]], color, 3, a, false, false, glow);
}

/** Crisp vector crown/star marker (no emoji needed). */
export function starDot(g: Stage, cx: number, cy: number, r: number, color: Ink, a = 1, glow = 8) {
  if (a <= .002) return;
  const pts: XY[] = [];
  for (let i = 0; i < 10; i++) {
    const q = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? r : r * .46;
    pts.push([cx + rad * Math.cos(q), cy + rad * Math.sin(q)]);
  }
  g.poly(pts, {fill: color, line: color, st: 1, a, fillAlpha: .92, glow, main: false});
}

/** Cinema v3 top header banner with glowing underline (y = 84..150, clears y >= 176 apparatus). */
export function header(
  g: Stage,
  title: string,
  subtitle: string,
  a: number,
  accent: Ink = P.gold,
  ruleW = 420,
) {
  if (a <= .002) return;
  ink(g, title, 960, 96, 36, a, P.white, 'center', 'anchor', 700);
  if (subtitle) ink(g, subtitle, 960, 134, 22, .9 * a, P.gloss, 'center', 'gloss');
  const hw = ruleW * clamp(a);
  if (hw > 2) g.line([960 - hw, 158, 960 + hw, 158], accent, 2.2, .8 * a, false, false, false, 10 * a);
}

/** Cinema v3 dark-tinted glass panel with luminous border and top gradient accent bar. */
export function panel(
  g: Stage,
  box: Bounds,
  c1: Ink,
  c2: Ink,
  a: number,
  {glassAlpha = .34, glow = 10, stripeH = 5, main = true}: {glassAlpha?: number; glow?: number; stripeH?: number; main?: boolean} = {},
) {
  if (a <= .002) return;
  const [x, y, w, h] = box;
  g.glass(box, c1, glassAlpha * a, glow * a);
  if (stripeH > 0) g.gradRect([x + 2, y + 2, w - 4, stripeH], c1, c2, {a: .92 * a, line: c1, st: 0, glow: 6 * a, main: false});
  if (main) g.rect(box, c1, 1.8, .9 * a, true);
}

/** Smooth dual-layer color-crossfade panel (avoids hard-cut threshold ternaries). */
export function crossPanel(
  g: Stage,
  box: Bounds,
  cBase: Ink,
  cHi1: Ink,
  cHi2: Ink,
  a: number,
  hi: number,
  glassAlpha = .34,
) {
  if (a <= .002) return;
  const [x, y, w, h] = box;
  const t = clamp(hi);
  if (1 - t > .005) {
    g.glass(box, cBase, glassAlpha * a * (1 - t), 6 * a * (1 - t));
    g.gradRect([x + 2, y + 2, w - 4, 4], cBase, P.lightCyan, {a: .75 * a * (1 - t), line: cBase, st: 0, main: false});
  }
  if (t > .005) {
    g.glass(box, cHi1, (glassAlpha + .08) * a * t, 14 * a * t);
    g.gradRect([x + 2, y + 2, w - 4, 5], cHi1, cHi2, {a: .96 * a * t, line: cHi1, st: 0, glow: 8 * a * t, main: false});
  }
  g.rect(box, cBase, 1.4, .55 * a * (1 - t), true);
  g.rect(box, cHi1, 2.0, .95 * a * t, true);
}
