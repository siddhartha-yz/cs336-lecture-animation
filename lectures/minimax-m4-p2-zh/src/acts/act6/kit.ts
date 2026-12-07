// Refined 3B1B Cinema Kit: smooth adjacent-hue gradients, crisp 1px borders, glow = 0 on all rect/text, zero glass cards.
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
/** Linear 0 -> 1 clamp over [start, start + dur]. */
export const lin = (f: number, start: number, dur: number) => clamp((f - start) / Math.max(1, dur));
/** Periodic 0 -> 1 cycle for continuous travelling pulses. */
export const cycle = (f: number, period: number, phase = 0) => (((f / period) + phase) % 1 + 1) % 1;

/**
 * Pure 3B1B spotlight dimming envelope:
 * - Before `start`: ramps in smoothly or sits at `low`
 * - Inside `[start, end]`: holds cleanly at 1.0
 * - After `end`: smoothly dims to `low` (0.24 default), then optionally restores via `restore`
 */
export function spotlight(
  f: number,
  start: number,
  end: number,
  {low = 0.24, pad = 26, restore = 0}: {low?: number; pad?: number; restore?: number} = {},
) {
  const enter = ramp(f, start, pad);
  const leave = ramp(f, end, pad);
  const active = clamp(enter * (1 - leave));
  const base = mix(low, 1, clamp(restore));
  return mix(base, 1, active);
}

const HAN = /\p{Script=Han}/u;

/** Crisp matte serif/math text (Latin Modern for Latin, Noto Serif SC for Han). */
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

/** Dual-layer smooth color cross-fade text (zero threshold color-swap hard cuts). */
export function inkCross(
  g: Stage,
  s: string,
  x: number,
  y: number,
  size: number,
  a: number,
  c0: Ink,
  c1: Ink,
  t: number,
  align: 'left' | 'center' | 'right' = 'center',
  role: TextRole = 'anchor',
  weight: 400 | 700 = 400,
) {
  const u = clamp(t);
  if (a * (1 - u) > 0.004) ink(g, s, x, y, size, a * (1 - u), c0, align, role, weight);
  if (a * u > 0.004) ink(g, s, x, y, size, a * u, c1, align, role, weight);
}

/** Monospace numerals / compact benchmark tags. */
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

/** Dual-layer smooth color cross-fade monospace text. */
export function monoCross(
  g: Stage,
  s: string,
  x: number,
  y: number,
  size: number,
  a: number,
  c0: Ink,
  c1: Ink,
  t: number,
  align: 'left' | 'center' | 'right' = 'center',
  weight: 400 | 700 = 400,
) {
  const u = clamp(t);
  if (a * (1 - u) > 0.004) mono(g, s, x, y, size, a * (1 - u), c0, align, weight);
  if (a * u > 0.004) mono(g, s, x, y, size, a * u, c1, align, weight);
}

/** Pure matte LaTeX formula (glow is ALWAYS 0; write starts at 0 and completes cleanly to 1). */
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

export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

/** Thousands separators with fixed decimals (natural Arabic numerals only). */
export function fmt(v: number, decimals = 0) {
  const neg = v < 0;
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + grouped + (frac ? '.' + frac : '');
}

/** Count-up readout that lands smoothly on the published value. */
export const counted = (value: number, t: number, decimals = 0) => fmt(value * clamp(t), decimals);

/** Adjacent-hue jewel gradient pairings strictly from PALETTE (zero clashing rainbow stops). */
export function gradPair(c: Ink): readonly [Ink, Ink] {
  if (c === P.gold) return [P.gold, P.orange];
  if (c === P.cyan || c === P.lightCyan) return [P.blue, P.lightCyan];
  if (c === P.blue) return [P.blue, P.cyan];
  if (c === P.green) return [P.blue, P.green];
  if (c === P.purple || c === P.magenta || c === P.pink) return [P.purple, P.magenta];
  if (c === P.coral || c === P.orange) return [P.coral, P.orange];
  if (c === P.axis) return [P.axis, P.blue];
  return [c, c];
}

/**
 * Refined 3B1B Cinema gradient bar: smooth adjacent-hue fill + crisp 1px bright border, glow = 0.
 * Horizontal bars sweep left -> right (`dir: 'x'`); vertical pillars sweep crown -> base (`dir: 'y'`).
 */
export function gradBar(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  c1: Ink,
  c2: Ink,
  a = 1,
  {
    dir = 'x',
    outline = P.white,
    st = 1,
    main = true,
  }: {dir?: 'x' | 'y'; outline?: Ink; st?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  g.gradRect([x, y, w, h], c1, c2, {
    dir,
    line: st > 0 ? outline : undefined,
    st,
    a: clamp(a),
    glow: 0,
    main,
  });
}

/**
 * Adjacent-hue jewel bar shorthand (delegates to `gradBar` with smooth PALETTE pair and crisp 1px border, glow = 0).
 */
export function matteBar(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: Ink,
  a = 1,
  {
    main = true,
    outline = P.white,
    st = 1,
    dir = 'x',
    c2,
  }: {main?: boolean; outline?: Ink; st?: number; dir?: 'x' | 'y'; c2?: Ink} = {},
) {
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  const [p1, p2] = c2 ? [fill, c2] : gradPair(fill);
  gradBar(g, x, y, w, h, p1, p2, a, {dir, outline, st, main});
}

/** Manim thin SurroundingRectangle (fill: none, crisp 1.5px stroke, glow = 0). */
export function surround(g: Stage, x: number, y: number, w: number, h: number, color: Ink = P.gold, a = 1, st = 1.5) {
  if (a <= 0.002) return;
  g.rect([x, y, w, h], color, st, clamp(a), false);
}

/**
 * Pure 3B1B crisp horizontal x-axis with subtle outward ticks (zero cluttered background gridlines).
 * Keeps pure velvet black behind bars & floating numerals so no line ever slices through text.
 */
export function xAxisTicks(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  ticks: readonly number[],
  maxVal: number,
  a = 1,
  {
    minVal = 0,
    tickLen = 8,
    labelY = y + 26,
    labelSize = 20,
    fmtTick = String,
  }: {
    minVal?: number;
    tickLen?: number;
    labelY?: number;
    labelSize?: number;
    fmtTick?: (v: number) => string;
  } = {},
) {
  if (a <= 0.002) return;
  const span = Math.max(1e-6, maxVal - minVal);
  g.line([x0, y, x1, y], P.white, 1.4, 0.72 * clamp(a), false, true);
  for (const tk of ticks) {
    const gx = x0 + ((tk - minVal) / span) * (x1 - x0);
    g.line([gx, y, gx, y + tickLen], P.white, 1.3, 0.72 * clamp(a));
    mono(g, fmtTick(tk), gx, labelY, labelSize, 0.65 * clamp(a), P.gloss, 'center');
  }
}

/**
 * Pure 3B1B crisp vertical y-axis with subtle leftward ticks (zero cluttered background gridlines).
 * Keeps pure velvet black behind vertical pillars & plotted curves.
 */
export function yAxisTicks(
  g: Stage,
  x: number,
  yBase: number,
  height: number,
  ticks: readonly number[],
  maxVal: number,
  a = 1,
  {
    minVal = 0,
    tickLen = 8,
    labelX = x - 14,
    labelSize = 20,
    arrow = false,
    main = false,
    showLabels = true,
    fmtTick = String,
  }: {
    minVal?: number;
    tickLen?: number;
    labelX?: number;
    labelSize?: number;
    arrow?: boolean;
    main?: boolean;
    showLabels?: boolean;
    fmtTick?: (v: number) => string;
  } = {},
) {
  if (a <= 0.002) return;
  const span = Math.max(1e-6, maxVal - minVal);
  g.line([x, yBase, x, yBase - height], P.white, arrow ? 1.8 : 1.4, (arrow ? 0.88 : 0.72) * clamp(a), arrow, main || !arrow);
  for (const tk of ticks) {
    const gy = yBase - ((tk - minVal) / span) * height;
    g.line([x - tickLen, gy, x, gy], P.white, 1.3, 0.72 * clamp(a));
    if (showLabels) {
      mono(g, fmtTick(tk), labelX, gy, labelSize, 0.65 * clamp(a), P.gloss, 'right');
    }
  }
}

/** Clean minimalist Manim horizontal bracket under (`dir = 1`) or over (`dir = -1`) a span. */
export function braceH(g: Stage, x0: number, x1: number, y: number, dir: 1 | -1, color: Ink, a = 1, depth = 11) {
  if (a <= 0.002 || x1 - x0 < 8) return;
  const xm = (x0 + x1) * 0.5;
  const yMid = y + dir * depth * 0.55;
  const yTip = y + dir * depth;
  const inset = Math.min(10, (x1 - x0) * 0.18);
  g.path(
    [
      [x0, y],
      [x0 + inset * 0.5, yMid],
      [xm - inset, yMid],
      [xm, yTip],
      [xm + inset, yMid],
      [x1 - inset * 0.5, yMid],
      [x1, y],
    ],
    color,
    1.5,
    clamp(a),
    false,
  );
}

/** Crisp 2-stroke matte checkmark (`t` in [0, 1] ticks it smoothly on cue; glow = 0). */
export function checkMark(g: Stage, x: number, y: number, size: number, color: Ink, a = 1, t = 1) {
  const u = clamp(t);
  if (a <= 0.002 || u <= 0.01) return;
  const pts: XY[] = [
    [x, y + size * 0.05],
    [x + size * 0.36, y + size * 0.42],
    [x + size, y - size * 0.38],
  ];
  const seg = trace(pts, u);
  if (seg.length >= 2) g.path(seg, color, 2.6, clamp(a), false);
}

/** Refined 3B1B minimalist circular pie gauge with smooth adjacent-hue gradient fill (glow = 0). */
export function pieGauge(g: Stage, cx: number, cy: number, r: number, frac: number, color: Ink, a = 1, main = false) {
  if (a <= 0.002 || r <= 1) return;
  const f = clamp(frac);
  const [c1, c2] = gradPair(color);
  // Crisp bright outer circle ring
  g.path(arc(cx, cy, r, 0, Math.PI * 2, 40), P.white, 1.2, 0.85 * clamp(a), main);
  if (f > 0.005) {
    const steps = Math.max(4, Math.ceil(f * 36));
    const wedge: XY[] = [[cx, cy]];
    for (let i = 0; i <= steps; i++) {
      const ang = -Math.PI / 2 + (i / steps) * f * Math.PI * 2;
      wedge.push([cx + (r - 1.2) * Math.cos(ang), cy + (r - 1.2) * Math.sin(ang)]);
    }
    g.poly(wedge, {fill: c2, fill2: c1, a: clamp(a), fillAlpha: 0.9, main});
  }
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

export function bez(p0: XY, c1: XY, c2: XY, p1: XY, t: number): XY {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const xm = (p0[0] + p1[0]) * 0.5;
  return Array.from({length: n + 1}, (_, i) => bez(p0, [xm, p0[1]], [xm, p1[1]], p1, i / n));
}

/** Crisp travelling dot along a polyline (restrained focal glow 0..7 only on designated hero dots). */
export function mattePulse(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5, glow = 0) {
  if (a <= 0.002 || u <= 0.01 || u >= 0.99) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * clamp(a);
  if (env <= 0.004) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env, false, glow > 0 ? Math.min(7, glow) : 0);
  g.dot(x, y, r * 0.42, P.white, env);
}
