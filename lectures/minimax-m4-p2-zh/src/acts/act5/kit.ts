// Act 5 · Refined 3Blue1Brown Cinema kit (jewel adjacent-hue gradients, 3D depth, restrained focal dot glow).
// Visual invariants: glow = 0 on all rect/text, zero glass material, zero slide headers, deep #000000 canvas.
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
export const dimTo = (active: number, low = 0.26) => mix(low, 1, clamp(active));
export const cycle = (frame: number, period: number, offset = 0) => ((frame / period + offset) % 1 + 1) % 1;

/** Smooth spotlight window: ramps to 1 during [s0, s1], settles back to 0 during [e0, e1]. */
export const spotWin = (f: number, s0: number, s1: number, e0: number, e1: number) =>
  clamp(span(f, s0, s1) * (1 - span(f, e0, e1)));

const HAN = /\p{Script=Han}/u;

/** Crisp 3B1B label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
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

/** Monospace numerals / compact identifiers. */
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

/** Crisp LaTeX formula with 3B1B Write animation (glow strictly 0). */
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

/** Quiet empirical figure/table citation (18px, alpha 0.42, P.gloss, ZERO border). */
export function cite(g: Stage, label: string, x: number, y: number, a: number, align: 'left' | 'center' | 'right' = 'right') {
  if (a <= 0.002) return;
  g.text(label, x, y, 18, 'source', {a: clamp(a * 0.42), color: P.gloss, align, font: 'math'});
}

// ── Jewel-Like Smooth Adjacent-Hue Gradient Primitives (ZERO rect glow, ZERO glass) ──
export function rectPts([x, y, w, h]: Bounds): XY[] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

/** Canonical smooth adjacent-hue gradient pair for any PALETTE accent. */
export function gradPair(c: Ink): readonly [Ink, Ink] {
  switch (c) {
    case P.cyan:
      return [P.blue, P.lightCyan];
    case P.blue:
      return [P.blue, P.lightCyan];
    case P.lightCyan:
      return [P.cyan, P.lightCyan];
    case P.green:
      return [P.cyan, P.green];
    case P.gold:
      return [P.gold, P.orange];
    case P.orange:
      return [P.coral, P.orange];
    case P.coral:
      return [P.coral, P.orange];
    case P.purple:
      return [P.purple, P.magenta];
    case P.magenta:
      return [P.purple, P.magenta];
    default:
      return [c, c];
  }
}

/** Luminous smooth adjacent-hue gradient rectangle (data bar, KV block, matrix cell, token tile, node). */
export function matteRect(
  g: Stage,
  box: Bounds,
  fill: Ink | undefined,
  a: number,
  {
    fill2,
    dir = 'y',
    fillA = 0.90,
    line = P.white,
    st = 1.2,
    main = true,
  }: {
    fill2?: Ink;
    dir?: 'x' | 'y';
    fillA?: number;
    line?: Ink | undefined;
    st?: number;
    main?: boolean;
  } = {},
) {
  if (a <= 0.002 || box[2] <= 0 || box[3] <= 0) return;
  if (!fill) {
    if (line && st > 0) g.rect(box, line, st, clamp(a), main);
    return;
  }
  if (fill === P.bg && !fill2) {
    g.poly(rectPts(box), {
      fill: P.bg,
      fillAlpha: clamp(fillA),
      line,
      st: line ? st : 0,
      a: clamp(a),
      main,
    });
    return;
  }
  const [c1, c2] = fill2 ? [fill, fill2] : gradPair(fill);
  if (line !== undefined && fillA >= 0.72) {
    g.gradRect(box, c1, c2, {
      dir,
      line,
      st,
      a: clamp(a * fillA),
      glow: 0,
      main,
    });
  } else {
    g.poly(rectPts(box), {
      fill: c1,
      fill2: c2,
      fillAlpha: clamp(fillA),
      line,
      st: line ? st : 0,
      a: clamp(a),
      main,
    });
  }
}

/** Smooth dual-layer cross-fading gradient rectangle (dominant-first pairing -> zero hard cuts). */
export function matteMorph(
  g: Stage,
  box: Bounds,
  c0: Ink,
  c1: Ink,
  t: number,
  a: number,
  {
    fill2_0,
    fill2_1,
    dir = 'y',
    fillA = 0.90,
    line = P.white,
    st = 1.2,
    main = true,
  }: {
    fill2_0?: Ink;
    fill2_1?: Ink;
    dir?: 'x' | 'y';
    fillA?: number;
    line?: Ink;
    st?: number;
    main?: boolean;
  } = {},
) {
  const u = clamp(t);
  const draw0 = () => {
    if (a * (1 - u) > 0.004) matteRect(g, box, c0, a * (1 - u), {fill2: fill2_0, dir, fillA, line, st, main});
  };
  const draw1 = () => {
    if (a * u > 0.004) matteRect(g, box, c1, a * u, {fill2: fill2_1, dir, fillA, line, st, main});
  };
  if (u <= 0.5) {
    draw0();
    draw1();
  } else {
    draw1();
    draw0();
  }
}

/** Thin 1.5px Manim SurroundingRectangle spotlighting one key cell, group, or term (fill: none). */
export function surroundRect(
  g: Stage,
  box: Bounds,
  color: Ink,
  a: number,
  {st = 1.6, dashed = false, main = false} = {},
) {
  if (a <= 0.002) return;
  g.rect(box, color, st, clamp(a), main, dashed);
}

/** Quiet 3B1B horizontal grid hairlines directly on #000000 (like p1_10.png & p2_10.png). */
export function hGrid(
  g: Stage,
  x0: number,
  x1: number,
  ys: readonly number[],
  a: number,
  {color = P.axis as Ink, st = 1.0, alpha = 0.28, main = false} = {},
) {
  if (a <= 0.002) return;
  for (const y of ys) {
    g.line([x0, y, x1, y], color, st, clamp(a * alpha), false, main);
  }
}

/** Crisp 3B1B circular matte pie gauge (inspired by p1_10.png bottom row). */
export function pieGauge(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  fill: Ink,
  a: number,
  {ring = P.white as Ink, bgA = 0.16, fillA = 0.85, main = false} = {},
) {
  if (a <= 0.002 || r <= 0) return;
  const full = arc(cx, cy, r, 0, Math.PI * 2, 36);
  g.poly(full, {fill: P.axis, fillAlpha: bgA, line: ring, st: 1.2, a: clamp(a), main});
  const f = clamp(frac);
  if (f > 0.005) {
    const segs = Math.max(4, Math.ceil(36 * f));
    const wedge: XY[] = [[cx, cy], ...arc(cx, cy, r - 0.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, segs)];
    const [c1, c2] = gradPair(fill);
    g.poly(wedge, {fill: c1, fill2: c2, fillAlpha: fillA, a: clamp(a), main: false});
  }
}

/** Crisp Manim-style curly brace spanning [x0, x1] at baseline y (dir: 1 opens down, -1 opens up). */
export function hBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 1 | -1,
  color: Ink,
  a: number,
  depth = 14,
) {
  if (a <= 0.002 || x1 - x0 < 20) return;
  const xm = (x0 + x1) * 0.5;
  const d = dir * depth;
  const r = Math.min(18, (x1 - x0) * 0.18);
  const p: XY[] = [
    [x0, y],
    [x0 + r * 0.25, y + d * 0.45],
    [x0 + r, y + d * 0.5],
    [xm - r, y + d * 0.5],
    [xm - r * 0.25, y + d * 0.58],
    [xm, y + d],
    [xm + r * 0.25, y + d * 0.58],
    [xm + r, y + d * 0.5],
    [x1 - r, y + d * 0.5],
    [x1 - r * 0.25, y + d * 0.45],
    [x1, y],
  ];
  g.path(p, color, 1.5, clamp(a));
}

// ── Geometry & Curves (100% continuous float, ZERO glow) ────────────────────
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

/** Crisp travelling data dot; optional restrained focal glow (5..7) reserved for 1-2 hero dots/scene. */
export function mattePulse(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.2, glow = 0) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, clamp(env), false, glow > 0 ? Math.min(7, glow) : 0);
  g.dot(x, y, r * 0.36, P.white, clamp(env));
}

/** Looping stream of crisp data dots along a curve. */
export function matteStream(
  g: Stage,
  f: number,
  start: number,
  path: XY[],
  period: number,
  count: number,
  color: Ink,
  a: number,
  r = 5.0,
  glow = 0,
) {
  if (f < start || a <= 0.002) return;
  const env = clamp((f - start) / 24) * a;
  for (let k = 0; k < count; k++) {
    const age = f - start - (k * period) / count;
    if (age < 0) continue;
    mattePulse(g, path, cycle(age, period), color, env, r, glow);
  }
}
