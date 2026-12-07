// Refined 3Blue1Brown Cinema kit (1080p, jewel adjacent-hue gradients, zero rect/text glow, 16+1 palette only).
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type Box = readonly [number, number, number, number];
export type XY = Point;
export type Ink = string;

/** Frame of a named cue in cut.json. */
export const at = (b: Clock, cue: string) => {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(b.row.id + ': unknown cue ' + cue);
  return f;
};
/** 0 -> 1 over `frames`, starting on the cue frame. */
export const on = (b: Clock, cue: string, frames = 28) => ease((b.frame - at(b, cue)) / frames);
/** 1 -> 0 over `frames`, finishing on the cue frame. */
export const off = (b: Clock, cue: string, frames = 26) => 1 - ease((b.frame - at(b, cue) + frames) / frames);
/** Smooth ease-in from `start` over `length` frames. */
export const ramp = (f: number, start: number, length = 30) => ease((f - start) / length);
/** Smooth ease-out from `start` over `length` frames. */
export const fadeOut = (f: number, start: number, length = 28) => 1 - ease((f - start) / length);
/** Linear clamp in [0, 1]. */
export const lin = (f: number, start: number, length: number) => clamp((f - start) / length);
/** Spotlight dimming envelope: active at 1.0, neighbors gracefully dimmed to 0.24-0.30. */
export const dimTo = (active: number, low = 0.26) => mix(low, 1, clamp(active));
/** Continuous phase in [0, 1). */
export const cycle = (frame: number, period: number, offset = 0) => (((frame / period + offset) % 1) + 1) % 1;

const HAN = /\p{Script=Han}/u;

/** Crisp 3B1B label: Latin Modern + Noto Serif SC; Han glyphs rise in smoothly. */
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

/** Monospace metric/readout text. */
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

/** Pure matte LaTeX with 3B1B Write animation (zero glow, zero static floor). */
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
  if (a <= 0.002 || write <= 0.002) return;
  g.tex(latex, x, y, size, role, {
    a: clamp(a),
    write: clamp(write),
    color,
    align,
  });
}

export const texW = (latex: string, size: number) => measureTex(latex, size).width;
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

/** Quiet empirical source citation (18px, alpha <= 0.42, zero border/pill). */
export function cite(g: Stage, label: string, a: number, x = 1810, y = 78) {
  if (a <= 0.002) return;
  g.text(label, x, y, 18, 'source', {a: clamp(a) * 0.42, color: P.axis, align: 'right', font: 'math'});
}

/** Flat matte data block with crisp 1-1.5px stroke (zero glow, pure 3B1B aesthetic). */
export function matteBox(
  g: Stage,
  [x, y, w, h]: Box,
  fill: Ink,
  a = 1,
  {
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.84,
    main = true,
  }: {line?: Ink; st?: number; fillAlpha?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  const pts: XY[] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  g.poly(pts, {fill, line, st, a: clamp(a), fillAlpha: clamp(fillAlpha), main});
}

/** Jewel-like smooth adjacent-hue gradient block with crisp 1-1.4px bright border (strictly glow=0). */
export function gradBox(
  g: Stage,
  box: Box,
  fill: Ink,
  fill2: Ink,
  a = 1,
  {
    dir = 'x' as 'x' | 'y',
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.90,
    borderAlpha = 1,
    main = true,
  }: {
    dir?: 'x' | 'y';
    line?: Ink;
    st?: number;
    fillAlpha?: number;
    borderAlpha?: number;
    main?: boolean;
  } = {},
) {
  const [x, y, w, h] = box;
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  const b: Bounds = [x, y, w, h];
  const alpha = clamp(a);
  const fa = clamp(fillAlpha);
  const ba = clamp(borderAlpha);
  if (st <= 0 || Math.abs(fa - ba) <= 0.14) {
    g.gradRect(b, fill, fill2, {
      dir,
      line: st > 0 ? line : '',
      st: st > 0 ? st : 0,
      a: alpha * fa,
      glow: 0,
      main,
    });
  } else {
    g.gradRect(b, fill, fill2, {dir, line: '', st: 0, a: alpha * fa, glow: 0, main});
    g.rect(b, line, st, alpha * ba, main, false, 0);
  }
}

/** Thin 1.5px Manim SurroundingRectangle spotlighting one key term or cell (no fill, zero glow). */
export function surround(
  g: Stage,
  [x, y, w, h]: Box,
  color: Ink = P.gold,
  a = 1,
  {st = 1.6, dashed = false, main = false}: {st?: number; dashed?: boolean; main?: boolean} = {},
) {
  if (a <= 0.002) return;
  g.rect([x, y, w, h], color, st, clamp(a), main, dashed);
}

/** Razor-sharp dot, with optional crisp outline ring and restrained focal accent glow (<=7, hero balls only). */
export function matteDot(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: Ink,
  a = 1,
  {ring = '', ringSt = 1.5, glow = 0, core = false, main = false}: {ring?: Ink; ringSt?: number; glow?: number; core?: boolean; main?: boolean} = {},
) {
  if (a <= 0.002 || r <= 0.2) return;
  const gRad = glow > 0 ? Math.min(7, glow) : 0;
  g.dot(x, y, r, color, clamp(a), main, gRad);
  if (core) {
    g.dot(x, y, r * 0.36, P.white, clamp(a), false, 0);
  }
  if (ring) {
    g.path(arc(x, y, r, 0, Math.PI * 2, 32), ring, ringSt, clamp(a), main);
  }
}

/** Matte travelling pulse along a path (zero glow). */
export function pulseDot(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[0.045, 0.52, 0.26], [0.02, 0.74, 0.54], [0, 1, 1]] as const) {
    const t = u - lag;
    const env = clamp(t / 0.05) * clamp((1 - u) / 0.05) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op);
    if (!lag) g.dot(x, y, r * 0.36, P.white, env);
  }
}

/** 3B1B minimalist circular pie gauge (thin white rim + matte sector fill, zero glow). */
export function miniPie(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  color: Ink,
  a = 1,
  {ringColor = P.white as Ink, main = true}: {ringColor?: Ink; main?: boolean} = {},
) {
  if (a <= 0.002) return;
  const u = clamp(frac);
  if (u > 0.004) {
    const n = Math.max(8, Math.round(32 * u));
    const pts: XY[] = [[cx, cy]];
    for (let i = 0; i <= n; i++) {
      const q = -Math.PI / 2 + 2 * Math.PI * u * (i / n);
      pts.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]);
    }
    g.poly(pts, {fill: color, fillAlpha: 0.86, st: 0, a: clamp(a), main});
  }
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 44), ringColor, 1.5, clamp(a) * 0.9, main);
}

/** Minimalist 3B1B ring dial (thin axis track + razor-sharp matte arc, zero glow). */
export function miniDial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  color: Ink,
  a = 1,
  {trackAlpha = 0.32, st = 4.2, main = true}: {trackAlpha?: number; st?: number; main?: boolean} = {},
) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 56), P.axis, 1.6, clamp(a) * trackAlpha, main);
  const u = clamp(frac);
  if (u > 0.004) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * u;
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 56), color, st, clamp(a), main);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), st * 1.05, color, clamp(a), main);
  }
}

/** Authentic 3B1B minimal L-axes with subtle horizontal hairlines (zero outer box). */
export function axisL(
  g: Stage,
  [x, y, w, h]: Box,
  a = 1,
  {gridY = 4, gridX = 0, main = true}: {gridY?: number; gridX?: number; main?: boolean} = {},
) {
  if (a <= 0.002) return;
  for (let i = 1; i <= gridY; i++) {
    const gy = y + h - (h * i) / gridY;
    g.line([x, gy, x + w, gy], P.axis, 1, clamp(a) * 0.28);
  }
  for (let j = 1; j <= gridX; j++) {
    const gx = x + (w * j) / gridX;
    g.line([gx, y, gx, y + h], P.axis, 1, clamp(a) * 0.22);
  }
  g.line([x, y, x, y + h], P.white, 1.8, clamp(a) * 0.82, false, main);
  g.line([x, y + h, x + w, y + h], P.white, 1.8, clamp(a) * 0.82, false, main);
}

/** Crisp horizontal Manim curly brace (`dir = 1` points down, `-1` points up). */
export function braceH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 1 | -1,
  color: Ink,
  a = 1,
  {depth = 16, st = 1.6}: {depth?: number; st?: number} = {},
) {
  if (a <= 0.002 || x1 - x0 < 12) return;
  const xm = (x0 + x1) * 0.5;
  const d = dir * depth;
  g.bezier([x0, y], [x0, y + d], [xm, y], [xm, y + d], color, {st, a: clamp(a)});
  g.bezier([xm, y + d], [xm, y], [x1, y + d], [x1, y], color, {st, a: clamp(a)});
}

/** Smooth animated diagonal strike-through line for refused computations. */
export function crossOut(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: Ink,
  t: number,
  a = 1,
) {
  const u = clamp(t);
  if (a <= 0.002 || u <= 0.002) return;
  g.line([x0, y0, mix(x0, x1, u), mix(y0, y1, u)], color, 2.2, clamp(a));
}

// ── Geometry & motion helpers ───────────────────────────────────────────────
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

export function sCtlH(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const xm = (p0[0] + p1[0]) / 2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}

export function sCtlV(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const ym = (p0[1] + p1[1]) / 2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}

export function bezPath(p0: XY, c1: XY, c2: XY, p1: XY, n = 28): XY[] {
  return Array.from({length: n + 1}, (_, i) => bez(p0, c1, c2, p1, i / n));
}

export function plotCurve(box: Box, fn: (u: number) => number, n = 64): XY[] {
  const [x, y, w, h] = box;
  return Array.from({length: n + 1}, (_, i) => {
    const u = i / n;
    const v = clamp(fn(u));
    return [x + u * w, y + (1 - v) * h] as XY;
  });
}
