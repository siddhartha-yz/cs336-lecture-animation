// Act 5 · Cinema v3 kit. Every coordinate is a 1080p pixel; every motion is a float ease.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Painter = (g: Stage, b: Clock) => void;

// ── Smooth float timing envelopes (bound to Cloud STT word frames) ──────────
export const ramp = (f: number, start: number, len = 30) => ease((f - start) / len);
export const down = (f: number, end: number, len = 26) => 1 - ease((f - (end - len)) / len);
export const span = (f: number, start: number, end: number) => ease((f - start) / Math.max(1, end - start));
export const lin = (f: number, start: number, len: number) => clamp((f - start) / len);
export const dimTo = (active: number, low = 0.28) => mix(low, 1, clamp(active));
export const cycle = (frame: number, period: number, offset = 0) => ((frame / period + offset) % 1 + 1) % 1;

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

/** Monospace digits / identifiers. */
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

/** LaTeX with 3B1B Write animation (stroke-then-fill, zero static floor). */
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

// ── Act 5 consistent top header ─────────────────────────────────────────────
export function header(g: Stage, title: string, zh: string, a: number) {
  if (a <= 0.002) return;
  ink(g, title, 140, 64, 32, a, P.white, 'left', 'anchor', 700);
  ink(g, zh, 1780, 64, 24, a, P.gloss, 'right', 'gloss', 400);
  g.line([140, 94, 1780, 94], P.axis, 1.4, a * 0.55);
}

// ── Dark-tinted Cinema v3 glass card (high contrast for bold white ink) ─────
export function glassBox(
  g: Stage,
  [x, y, w, h]: Bounds,
  color: Ink,
  a: number,
  {fillA = 0.36, glow = 0, st = 1.8, dashed = false, main = true} = {},
) {
  if (a <= 0.002) return;
  g.gradRect([x, y, w, h], color, P.bg, {
    dir: 'y',
    a: clamp(a * fillA),
    line: color,
    st: 0,
    main,
  });
  g.rect([x, y, w, h], color, st, clamp(a), main, dashed, glow);
}

/** Dual-layer smooth cross-fading glass card (never uses threshold color ternaries). */
export function glassMorph(
  g: Stage,
  box: Bounds,
  c0: Ink,
  c1: Ink,
  t: number,
  a: number,
  {fillA = 0.36, glow0 = 0, glow1 = 8, st = 1.8, main = true} = {},
) {
  const u = clamp(t);
  if (a * (1 - u) > 0.004) glassBox(g, box, c0, a * (1 - u), {fillA, glow: glow0, st, main});
  if (a * u > 0.004) glassBox(g, box, c1, a * u, {fillA, glow: glow1, st, main});
}

/** Generously padded single- or two-line glowing glass pill. */
export function pill(
  g: Stage,
  [x, y, w, h]: Bounds,
  color: Ink,
  label: string,
  a: number,
  {
    sub = '',
    size = 22,
    subSize = 20,
    textColor = P.white as Ink,
    subColor = P.gloss as Ink,
    fillA = 0.38,
    glow = 0,
    st = 1.7,
    dashed = false,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  glassBox(g, [x, y, w, h], color, a, {fillA, glow, st, dashed, main});
  if (sub) {
    ink(g, label, x + w / 2, y + h * 0.34, size, a, textColor, 'center', 'anchor', 700);
    ink(g, sub, x + w / 2, y + h * 0.72, subSize, a, subColor, 'center', 'gloss', 400);
  } else {
    ink(g, label, x + w / 2, y + h / 2, size, a, textColor, 'center', 'anchor', 700);
  }
}

/** Glowing KPI monument tile with hero number + English & Chinese labels. */
export function metricTile(
  g: Stage,
  [x, y, w, h]: Bounds,
  num: string,
  en: string,
  zh: string,
  color: Ink,
  a: number,
  glow = 10,
) {
  if (a <= 0.002) return;
  glassBox(g, [x, y, w, h], color, a, {fillA: 0.4, glow, st: 2.2, main: true});
  ink(g, num, x + w / 2, y + h * 0.34, 42, a, color, 'center', 'number', 700);
  ink(g, en, x + w / 2, y + h * 0.66, 22, a, P.white, 'center', 'anchor', 700);
  ink(g, zh, x + w / 2, y + h * 0.86, 20, a, P.gloss, 'center', 'gloss', 400);
}

// ── Geometry & Curves ───────────────────────────────────────────────────────
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 48): XY[] {
  return Array.from({length: n + 1}, (_, i) => {
    const q = mix(a0, a1, i / n);
    return [cx + r * Math.cos(q), cy + r * Math.sin(q)] as XY;
  });
}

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

export function bezPts(p0: XY, c1: XY, c2: XY, p1: XY, n = 28): XY[] {
  return Array.from({length: n + 1}, (_, i) => bez(p0, c1, c2, p1, i / n));
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const xm = (p0[0] + p1[0]) / 2;
  return bezPts(p0, [xm, p0[1]], [xm, p1[1]], p1, n);
}

export function vPath(p0: XY, p1: XY, n = 28): XY[] {
  const ym = (p0[1] + p1[1]) / 2;
  return bezPts(p0, [p0[0], ym], [p1[0], ym], p1, n);
}

/** Travelling luminous packet with short afterimage. */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [
    [0.05, 0.55, 0.28],
    [0.025, 0.78, 0.5],
    [0, 1, 1],
  ]) {
    const t = u - lag;
    const env = clamp(t / 0.06) * clamp((1 - u) / 0.06) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op);
    if (!lag) g.dot(x, y, r * 0.38, P.white, env);
  }
}

/** Looping packet stream along a sampled path. */
export function stream(
  g: Stage,
  f: number,
  start: number,
  path: XY[],
  period: number,
  count: number,
  color: Ink,
  a: number,
  r = 6,
) {
  if (f < start || a <= 0.002) return;
  const env = clamp((f - start) / 24) * a;
  for (let k = 0; k < count; k++) {
    const age = f - start - (k * period) / count;
    if (age < 0) continue;
    packet(g, path, cycle(age, period), color, env, r);
  }
}

/** Segmented gradient interval bar (dividers never slice labels). */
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
    base = 0.34,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 10,
    edge = P.white as Ink,
  } = {},
) {
  if (a <= 0.002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {a: clamp(a * base), line: edge, st: 1.25});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.48 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) {
      g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {
        a: clamp(a * l),
        line: P.white,
        st: 1.4,
        glow: glow * l,
      });
    }
  }
}

/** Circular progress dial with tick ring & glowing sweep. */
export function dial(g: Stage, cx: number, cy: number, r: number, t: number, color: Ink, a: number, lit: number) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 72), P.axis, 5, 0.7 * a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 12;
    const r0 = r + 7;
    const r1 = r + (i % 6 ? 12 : 17);
    g.line(
      [cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)],
      P.gloss,
      1.5,
      0.5 * a,
    );
  }
  if (t > 0.002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * 0.9 * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 64), color, 7.5, a * mix(0.58, 1, lit), true, false, 12 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 8.5, color, a, true, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 3.2, P.white, a);
  }
}

/** Small glowing check mark. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.12, y + s * 0.36],
      [x + s * 0.52, y - s * 0.42],
    ],
    color,
    3,
    a,
    true,
  );
}

/** Timeline axis rail with arrowhead. */
export function rail(g: Stage, x0: number, x1: number, y: number, a: number, color: Ink = P.axis) {
  if (a <= 0.002) return;
  g.line([x0, y, x1, y], color, 2, a, true, true);
}

/** Deterministic pseudo-random in [0, 1). */
export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}
