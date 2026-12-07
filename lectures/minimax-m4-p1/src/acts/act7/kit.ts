// Act 7 · Refined 3Blue1Brown Cinema v3 vector kit.
// Luminous adjacent-hue gradients & 3D perspective stages on velvet #000000 black.
// Zero neon boxes, zero glass cards, zero slide headers, strictly glow = 0 on all rect & text.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Scene = (g: Stage, b: Clock) => void;

/** Frame of a named cue. */
export const at = (b: Clock, cue: string) => {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(b.row.id + ': unknown cue ' + cue);
  return f;
};
/** 0 -> 1 over `frames`, starting on the cue frame. */
export const on = (b: Clock, cue: string, frames = 28) => ease((b.frame - at(b, cue)) / frames);
/** 1 -> 0 over `frames`, finishing on the cue frame. */
export const off = (b: Clock, cue: string, frames = 24) => 1 - ease((b.frame - at(b, cue) + frames) / frames);
export const ramp = (f: number, start: number, length: number) => ease((f - start) / length);
export const lin = (f: number, start: number, length: number) => clamp((f - start) / length);
/** Spotlight dimming: active item at 1.0, neighbors gracefully dimmed to 0.24. */
export const dimTo = (active: number, low = 0.24) => mix(low, 1, clamp(active));
/** Periodic phase in [0, 1). */
export const cycle = (frame: number, period: number, offset = 0) => (((frame / period + offset) % 1) + 1) % 1;

const HAN = /\p{Script=Han}/u;
/** Crisp bilingual serif/math ink floating directly on pure black. */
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

/** Crisp monospace numbers/registers. */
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

/** Pure matte LaTeX formula with optional 3B1B Write animation (zero static write floor). */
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
  g.tex(latex, x, y, size, role, {a: clamp(a), write: clamp(write), color, align});
}

export const texW = (latex: string, size: number) => measureTex(latex, size).width;

/** Color-linked LaTeX vocabulary consistent across all 12 scenes of Act 7. */
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;
export const vf = col(P.gold, 'f_{\\text{clk}}');
export const vP = col(P.orange, 'P_{\\text{dyn}}');
export const vE = col(P.green, 'E_{\\text{op}}');
export const vK = col(P.purple, '\\kappa');
export const OPS = {qkv: P.coral, msa: P.cyan, moe: P.green} as const;

// ── Refined 3B1B Cinema Primitives ─────────────────────────────────────────

/** Adjacent-hue luminous gradient pairs for refined 3B1B Cinema surfaces. */
export const GRAD = {
  cyan: [P.blue, P.lightCyan, P.lightCyan] as const,
  blue: [P.blue, P.cyan, P.lightCyan] as const,
  green: [P.blue, P.green, P.green] as const,
  tealGreen: [P.cyan, P.green, P.white] as const,
  gold: [P.gold, P.orange, P.gold] as const,
  orange: [P.coral, P.orange, P.gold] as const,
  coral: [P.coral, P.orange, P.coral] as const,
  purple: [P.purple, P.magenta, P.purple] as const,
} as const;

/** Luminous smooth adjacent-hue gradient rectangle with crisp 1px bright border (strictly glow = 0). */
export function lume(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  fill2: Ink,
  a = 1,
  {
    dir = 'x' as 'x' | 'y',
    line = P.white as Ink | undefined,
    st = 1.15,
    fillAlpha = 0.88,
    main = true,
  } = {},
) {
  if (a <= 0.002 || w <= 0.2 || h <= 0.2) return;
  g.gradRect([x, y, w, h], fill, fill2, {
    dir,
    line,
    st: line ? st : 0,
    a: clamp(a * fillAlpha),
    glow: 0,
    main,
  });
}

/** Flat matte solid data rectangle with crisp 1.25px border (zero gradient sheen). */
export function matte(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  a = 1,
  {fillAlpha = 0.84, line = P.white as Ink | undefined, st = 1.25, main = true} = {},
) {
  if (a <= 0.002 || w <= 0.2 || h <= 0.2) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill, line, st, a: clamp(a), fillAlpha: clamp(fillAlpha), main},
  );
}

/** Thin 1.5px Manim SurroundingRectangle spotlighting one key term or cell. */
export function surround(g: Stage, box: Bounds, color: Ink = P.gold, a = 1, st = 1.6, dashed = false, main = false) {
  if (a <= 0.002) return;
  g.rect(box, color, st, clamp(a), main, dashed);
}

/** Quiet 1px horizontal gridlines (Compression is Intelligence chart aesthetic). */
export function gridH(g: Stage, x0: number, x1: number, ys: readonly number[], a = 1, op = 0.32) {
  if (a <= 0.002) return;
  for (const y of ys) g.line([x0, y, x1, y], P.axis, 1, clamp(a * op));
}

/** Smooth curly Manim horizontal brace. dir = 1 points down, -1 points up. */
export function braceH(g: Stage, x0: number, x1: number, y: number, dir: 1 | -1, color: Ink = P.white, a = 1, depth = 12) {
  if (a <= 0.002 || x1 - x0 < 16) return;
  const xm = (x0 + x1) * 0.5;
  const d = dir * depth;
  const k = Math.min(18, (x1 - x0) * 0.16);
  const pts: XY[] = [
    [x0, y],
    [x0 + k * 0.35, y + d * 0.45],
    [x0 + k, y + d * 0.52],
    [xm - k, y + d * 0.52],
    [xm - k * 0.35, y + d * 0.65],
    [xm, y + d],
    [xm + k * 0.35, y + d * 0.65],
    [xm + k, y + d * 0.52],
    [x1 - k, y + d * 0.52],
    [x1 - k * 0.35, y + d * 0.45],
    [x1, y],
  ];
  g.path(pts, color, 1.8, clamp(a));
}

/** Smooth curly Manim vertical brace. dir = 1 points right, -1 points left. */
export function braceV(g: Stage, x: number, y0: number, y1: number, dir: 1 | -1, color: Ink = P.white, a = 1, depth = 12) {
  if (a <= 0.002 || y1 - y0 < 16) return;
  const ym = (y0 + y1) * 0.5;
  const d = dir * depth;
  const k = Math.min(18, (y1 - y0) * 0.16);
  const pts: XY[] = [
    [x, y0],
    [x + d * 0.45, y0 + k * 0.35],
    [x + d * 0.52, y0 + k],
    [x + d * 0.52, ym - k],
    [x + d * 0.65, ym - k * 0.35],
    [x + d, ym],
    [x + d * 0.65, ym + k * 0.35],
    [x + d * 0.52, ym + k],
    [x + d * 0.52, y1 - k],
    [x + d * 0.45, y1 - k * 0.35],
    [x, y1],
  ];
  g.path(pts, color, 1.8, clamp(a));
}

/** Crisp matte checkmark. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a = 1) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y + s * 0.02],
      [x - s * 0.1, y + s * 0.4],
      [x + s * 0.52, y - s * 0.42],
    ],
    color,
    2.8,
    clamp(a),
  );
}

/** Crisp matte X cross mark. */
export function cross(g: Stage, x: number, y: number, s: number, color: Ink, a = 1, st = 2.6) {
  if (a <= 0.002) return;
  const r = s * 0.45;
  g.line([x - r, y - r, x + r, y + r], color, st, clamp(a));
  g.line([x - r, y + r, x + r, y - r], color, st, clamp(a));
}

// ── Curves & Motion ────────────────────────────────────────────────────────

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
  const segs = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let d = segs.reduce((s, v) => s + v, 0) * t;
  const out: XY[] = [points[0]];
  for (let i = 0; i < segs.length; i++) {
    if (d >= segs[i]) {
      out.push(points[i + 1]);
      d -= segs[i];
      continue;
    }
    const k = segs[i] ? d / segs[i] : 0;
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

export const bezPts = (p0: XY, c1: XY, c2: XY, p1: XY, n = 28): XY[] =>
  Array.from({length: n + 1}, (_, i) => bez(p0, c1, c2, p1, i / n));

export const seg = (p0: XY, p1: XY, n = 24): XY[] =>
  Array.from({length: n + 1}, (_, i) => [mix(p0[0], p1[0], i / n), mix(p0[1], p1[1], i / n)] as XY);

/** Crisp travelling dot with optional restrained focal accent glow (clamped <= 7, hero beads only). */
export function pulse(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 5.5, glow = 0) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  const gVal = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, env, false, gVal);
  g.dot(x, y, r * 0.42, P.white, env);
}

/** Looping stream of crisp pulses along `path` (optional restrained focal glow <= 7). */
export function stream(
  g: Stage,
  f: number,
  start: number,
  path: XY[],
  period: number,
  count: number,
  color: Ink,
  a = 1,
  r = 5.2,
  glow = 0,
) {
  if (f < start || a <= 0.002) return;
  const env = clamp((f - start) / 24) * a;
  for (let k = 0; k < count; k++) {
    const age = f - start - (k * period) / count;
    if (age < 0) continue;
    pulse(g, path, cycle(age, period), color, env, r, glow);
  }
}

/** Minimalist matte circular progress arc (zero glow). */
export function ringGauge(g: Stage, cx: number, cy: number, r: number, t: number, color: Ink, a = 1, st = 4) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, Math.PI * 2, 56), P.axis, 1.5, clamp(a * 0.45));
  if (t > 0.002) {
    const q1 = -Math.PI / 2 + Math.PI * 2 * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 56), color, st, clamp(a));
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 4.5, color, clamp(a));
  }
}
