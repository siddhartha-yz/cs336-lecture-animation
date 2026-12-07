// Refined 3Blue1Brown Cinema vector kit for Forge Post-Training Infra (Part 1).
// Luminous smooth adjacent-hue gradients, crisp 1px borders, zero glass walls, zero rect/text glow.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {PAPER_INK} from '../../paper-texture';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P, PAPER_INK, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Draw = (g: Stage, b: Clock) => void;

// ── Float-only frame envelopes (zero hard jumps) ────────────────────────────
export const ramp = (f: number, start: number, len = 30) => ease((f - start) / len);
export const fall = (f: number, start: number, len = 26) => 1 - ease((f - start) / len);
export const lin = (f: number, start: number, len: number) => clamp((f - start) / len);
export const dimTo = (active: number, low = 0.26) => mix(low, 1, clamp(active));
export const cycle = (f: number, period: number, offset = 0) => (((f / period + offset) % 1) + 1) % 1;
export const pulse = (f: number, period = 120, offset = 0) => 0.5 + 0.5 * Math.sin(2 * Math.PI * (f / period + offset));

/** Smooth spotlight alpha: 1.0 when active, smoothly dimmed to `low` otherwise. */
export const spot = (focusWeight: number, low = 0.25) => mix(low, 1, clamp(focusWeight));

// ── Typography (pure 3B1B crisp ink) ────────────────────────────────────────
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
    rise: 1,
  });
}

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
    ink: inkMode = undefined as 'default' | 'fountain' | undefined,
  } = {},
) {
  if (a <= 0.002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {
    a: clamp(a),
    write: clamp(write),
    color,
    align,
    ink: inkMode,
  });
}

/** Quiet empirical citation (e.g., "Fig 20") — no pill, no box, no underline. */
export function cite(g: Stage, label: string, a: number, x = 1832, y = 64, color: Ink = P.gloss) {
  if (a <= 0.002) return;
  g.text(label, x, y, 18, 'source', {
    a: clamp(a * 0.42),
    color,
    align: 'right',
    font: 'math',
  });
}

export const texW = (latex: string, size: number) => measureTex(latex, size).width;
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

// ── Refined 3B1B Cinema Vector Primitives (ZERO glow on rect/text, ZERO glass!) ──

/** Smooth adjacent-hue jewel gradient pairs (100% PALETTE compliant). */
export const JEWEL = {
  cyan: [P.lightCyan, P.blue] as readonly [Ink, Ink],
  teal: [P.green, P.blue] as readonly [Ink, Ink],
  gold: [P.gold, P.orange] as readonly [Ink, Ink],
  amber: [P.orange, P.coral] as readonly [Ink, Ink],
  coral: [P.coral, P.orange] as readonly [Ink, Ink],
  purple: [P.purple, P.magenta] as readonly [Ink, Ink],
  magenta: [P.magenta, P.pink] as readonly [Ink, Ink],
  slate: [P.gloss, P.axis] as readonly [Ink, Ink],
  deepBlue: [P.blue, P.purple] as readonly [Ink, Ink],
} as const;

/** Luminous smooth adjacent-hue gradient block with crisp 1px–1.25px bright border (STRICTLY glow = 0). */
export function jewelBox(
  g: Stage,
  box: Bounds,
  fill: Ink,
  fill2: Ink,
  a = 1,
  {
    dir = 'y' as 'x' | 'y',
    fillA = 0.86,
    line = P.white as Ink,
    st = 1.15,
    main = true,
  } = {},
) {
  const [, , w, h] = box;
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  g.gradRect(box, fill, fill2, {
    dir,
    line: P.bg,
    st: 0,
    a: clamp(a * fillA),
    glow: 0,
    main,
  });
  if (st > 0) g.rect(box, line, st, clamp(a), main, false, 0);
}

/** Smooth dual-layer gradient cross-fade block (zero hard-cut ternaries, STRICTLY glow = 0). */
export function blendJewelBox(
  g: Stage,
  box: Bounds,
  pairA: readonly [Ink, Ink],
  pairB: readonly [Ink, Ink],
  blend: number,
  a = 1,
  {
    dir = 'y' as 'x' | 'y',
    fillA = 0.86,
    line = P.white as Ink,
    st = 1.15,
    main = true,
  } = {},
) {
  const t = clamp(blend);
  if (a <= 0.002) return;
  if (1 - t > 0.004) jewelBox(g, box, pairA[0], pairA[1], a * (1 - t), {dir, fillA, st: 0, main});
  if (t > 0.004) jewelBox(g, box, pairB[0], pairB[1], a * t, {dir, fillA, st: 0, main});
  if (st > 0) g.rect(box, line, st, clamp(a), main, false, 0);
}

/** Flat matte solid data/structural block with crisp 1px–1.5px stroke (used on archival .paper() cards). */
export function matteBox(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  a = 1,
  {
    fillA = 0.82,
    line = P.white as Ink,
    st = 1.25,
    main = true,
  } = {},
) {
  if (a <= 0.002 || w <= 0.5 || h <= 0.5) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {
      fill,
      line: st > 0 ? line : undefined,
      st,
      a: clamp(a),
      fillAlpha: clamp(fillA),
      main,
    },
  );
}

/** Smooth dual-layer color cross-fade block (zero hard-cut color ternaries). */
export function blendBox(
  g: Stage,
  box: Bounds,
  fillAInk: Ink,
  fillBInk: Ink,
  blend: number,
  a = 1,
  {fillA = 0.82, line = P.white as Ink, st = 1.25, main = true} = {},
) {
  const t = clamp(blend);
  if (a <= 0.002) return;
  if (1 - t > 0.004) matteBox(g, box, fillAInk, a * (1 - t), {fillA, line, st: 0, main});
  if (t > 0.004) matteBox(g, box, fillBInk, a * t, {fillA, line, st: 0, main});
  if (st > 0) g.rect(box, line, st, clamp(a), main);
}

/** Thin 1.5px Manim SurroundingRectangle (unfilled spotlight frame). */
export function surround(g: Stage, box: Bounds, color: Ink = P.gold, a = 1, st = 1.5, main = false, dashed = false) {
  if (a <= 0.002) return;
  g.rect(box, color, st, clamp(a), main, dashed);
}

/** Clean 3B1B horizontal gridlines + quiet axes (like p1_10 / p2_05). */
export function axesGrid(
  g: Stage,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rows: number,
  a: number,
  {axisColor = P.gloss as Ink, gridColor = P.axis as Ink, main = true} = {},
) {
  if (a <= 0.002) return;
  for (let i = 1; i <= rows; i++) {
    const gy = y0 - (h * i) / rows;
    g.line([x0, gy, x0 + w, gy], gridColor, 1, a * 0.34, false, false);
  }
  g.line([x0, y0, x0 + w, y0], axisColor, 1.5, a * 0.85, false, main);
  g.line([x0, y0, x0, y0 - h], axisColor, 1.5, a * 0.85, false, main);
}

/** Tiny 3B1B probability / utilization pie gauge (like p1_10.png). */
export function pieGauge(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  fill: Ink,
  a: number,
  {ring = P.white as Ink, main = false} = {},
) {
  if (a <= 0.002 || r <= 1) return;
  const f = clamp(frac);
  if (f > 0.005) {
    const steps = Math.max(8, Math.ceil(36 * f));
    const pts: XY[] = [[cx, cy]];
    for (let i = 0; i <= steps; i++) {
      const q = -Math.PI / 2 + (2 * Math.PI * f * i) / steps;
      pts.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]);
    }
    g.poly(pts, {fill, a: clamp(a), fillAlpha: 0.86, st: 0, main});
  }
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 44), ring, 1.35, clamp(a * 0.9), main);
}

/** Crisp horizontal 3B1B curly brace pointing up (dir = -1) or down (dir = 1). */
export function braceH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 1 | -1,
  color: Ink,
  a: number,
  depth = 13,
) {
  if (a <= 0.002 || Math.abs(x1 - x0) < 16) return;
  const xm = (x0 + x1) * 0.5;
  const d = dir * depth;
  const dx = Math.min(18, Math.abs(x1 - x0) * 0.16);
  g.bezier([x0, y], [x0, y + d * 0.72], [xm - dx, y + d * 0.28], [xm, y + d], color, {st: 1.7, a});
  g.bezier([x1, y], [x1, y + d * 0.72], [xm + dx, y + d * 0.28], [xm, y + d], color, {st: 1.7, a});
}

/** Crisp orthogonal polyline with optional arrowhead on final segment. */
export function ortho(
  g: Stage,
  pts: XY[],
  color: Ink,
  st: number,
  a: number,
  arrow = true,
  dashed = false,
  main = false,
) {
  if (a <= 0.002 || pts.length < 2) return;
  if (pts.length === 2) {
    g.line([pts[0][0], pts[0][1], pts[1][0], pts[1][1]], color, st, clamp(a), arrow, main, dashed);
    return;
  }
  g.path(pts.slice(0, -1), color, st, clamp(a), main, dashed);
  const p0 = pts[pts.length - 2];
  const p1 = pts[pts.length - 1];
  g.line([p0[0], p0[1], p1[0], p1[1]], color, st, clamp(a), arrow, main, dashed);
}

/** Crisp matte travelling data dot (zero glow). */
export function matteDot(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.2) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env);
  g.dot(x, y, r * 0.42, P.white, env * 0.9);
}

/** Restrained focal accent hero dot (glow = 5..7, use ONLY on 1–2 moving hero pulses per scene). */
export function heroDot(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.4, glow = 6) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  const clampedGlow = Math.min(7, Math.max(5, glow));
  g.dot(x, y, r, color, env, false, clampedGlow);
  g.dot(x, y, r * 0.44, P.white, env * 0.94, false, 0);
}

// ── Geometry & Motion Helpers ───────────────────────────────────────────────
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

export function hCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const xm = (p0[0] + p1[0]) * 0.5;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

export function vCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const ym = (p0[1] + p1[1]) * 0.5;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}

export function vPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = vCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.12, y + s * 0.36],
      [x + s * 0.52, y - s * 0.4],
    ],
    color,
    2.6,
    clamp(a),
    false,
  );
}
