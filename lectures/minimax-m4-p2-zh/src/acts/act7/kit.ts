// Refined 3Blue1Brown Cinema visual grammar kit for the Act 7 finale sequence.
// Strict 16+1 palette, jewel-like smooth adjacent-hue gradients on #000000,
// strictly ZERO glow on rect/text, ZERO glass cards, restrained focal glow (5..7) on hero dots only.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;

/** Smooth 0 -> 1 ease starting at `start` frame over `length` frames. */
export const ramp = (f: number, start: number, length = 30) => ease((f - start) / length);
/** Linear 0 -> 1 progress from `start` over `length` frames. */
export const lin = (f: number, start: number, length: number) => clamp((f - start) / length);
/** Smooth 1 -> 0 fade ending at `end` frame over `length` frames. */
export const fadeOut = (f: number, end: number, length = 24) => 1 - ease((f - (end - length)) / length);
/** Spotlight dimming envelope: 1.0 when active, graceful 0.25-0.30 when dimmed. */
export const spotlight = (active: number, low = 0.26) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Clean 3B1B label (Latin Modern for Latin, Noto Serif SC for Han). */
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

/** Monospace numerals / identifiers. */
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

/** LaTeX vector equation with optional 3B1B Write animation (glow strictly 0). */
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

/** Smooth dual-layer color cross-fade text (zero hard-cut threshold ternaries). */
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
  if (a * (1 - u) > 0.005) ink(g, s, x, y, size, a * (1 - u), c0, align, role, weight);
  if (a * u > 0.005) ink(g, s, x, y, size, a * u, c1, align, role, weight);
}

/** Format numbers with thousands separators (natural Arabic digits). */
export function fmt(v: number, decimals = 0) {
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? '.' + frac : '');
}

// ── Refined 3Blue1Brown Luminous Gradient Primitives (ZERO glow on rects, ZERO glass) ───

/** Smooth adjacent-hue jewel gradient bar via g.gradRect (strictly glow = 0, crisp 1–1.4px border). */
export function gradBar(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  fill2: Ink,
  a: number,
  {
    dir = 'x',
    line = P.white as Ink,
    st = 1.3,
    main = true,
  }: {dir?: 'x' | 'y'; line?: Ink; st?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0.4 || h <= 0.4) return;
  g.gradRect([x, y, w, h], fill, fill2, {
    dir,
    line,
    st,
    a: clamp(a),
    glow: 0,
    main,
  });
}

/** Flat matte or dual-tone vertical gradient data bar/block with crisp 1.25px bright stroke. */
export function matteBar(
  g: Stage,
  [x, y, w, h]: Bounds,
  fill: Ink,
  a: number,
  {
    fill2,
    line = P.white as Ink,
    st = 1.25,
    fillAlpha = 0.86,
    main = true,
  }: {fill2?: Ink; line?: Ink; st?: number; fillAlpha?: number; main?: boolean} = {},
) {
  if (a <= 0.002 || w <= 0.4 || h <= 0.4) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill, fill2, line, st, a: clamp(a), fillAlpha: clamp(fillAlpha), main},
  );
}

/** Thin 1.5px Manim SurroundingRectangle spotlighting one key term or value. */
export function surround(
  g: Stage,
  box: Bounds,
  color: Ink = P.gold,
  a = 1,
  st = 1.5,
  dashed = false,
) {
  if (a <= 0.002) return;
  g.rect(box, color, st, clamp(a), false, dashed);
}

/** Quiet 1px reference hairline. */
export function hairline(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  a = 0.3,
  color: Ink = P.axis,
  dashed = false,
) {
  if (a <= 0.002) return;
  g.line([x0, y0, x1, y1], color, 1, clamp(a), false, false, dashed);
}

/** Quiet centered top footnote line (18px, P.gloss, no banner/box). */
export function footnote(g: Stage, text: string, a: number, y = 42) {
  if (a <= 0.002) return;
  ink(g, text, 960, y, 18, a * 0.72, P.gloss, 'center', 'source', 400);
}

/** Quiet empirical citation tag (18px, P.gloss, alpha 0.42, no pill/box). */
export function cite(g: Stage, text: string, a: number, x = 1815, y = 42) {
  if (a <= 0.002) return;
  ink(g, text, x, y, 18, a * 0.42, P.gloss, 'right', 'source', 400);
}

/** Minimalist 3B1B pie-sector gauge (optional dual-tone jewel gradient + crisp white rim, zero glow). */
export function pieGauge(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  fill: Ink,
  a: number,
  {
    fill2,
    track = P.axis as Ink,
    border = P.white as Ink,
    main = true,
  }: {fill2?: Ink; track?: Ink; border?: Ink; main?: boolean} = {},
) {
  if (a <= 0.002) return;
  // Subtle circular outline track
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 64), track, 1.4, a * 0.45, main);
  const f = clamp(frac);
  if (f > 0.003) {
    const start = -Math.PI / 2;
    const end = start + 2 * Math.PI * f;
    const steps = Math.max(8, Math.ceil(64 * f));
    const pts: XY[] = [[cx, cy], ...arc(cx, cy, r, start, end, steps)];
    g.poly(pts, {fill, fill2, line: border, st: 1.35, a: clamp(a), fillAlpha: 0.88, main});
  }
  // Crisp full circle hairline rim
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 64), border, 1.1, a * 0.65, false);
}

/** Vertical Manim-style curly brace pointing left or right. */
export function vBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  color: Ink = P.white,
  a = 1,
  depth = 14,
) {
  if (a <= 0.002 || y1 <= y0 + 8) return;
  const s = side === 'left' ? -1 : 1;
  const ym = (y0 + y1) / 2;
  const q = Math.min(18, (y1 - y0) * 0.22);
  g.bezier([x, y0], [x + s * depth * 0.85, y0], [x + s * depth * 0.15, ym - q], [x + s * depth, ym], color, {
    st: 1.6,
    a: clamp(a),
  });
  g.bezier([x + s * depth, ym], [x + s * depth * 0.15, ym + q], [x + s * depth * 0.85, y1], [x, y1], color, {
    st: 1.6,
    a: clamp(a),
  });
}

/** Horizontal Manim-style curly brace pointing top or bottom. */
export function hBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  side: 'top' | 'bottom',
  color: Ink = P.white,
  a = 1,
  depth = 13,
) {
  if (a <= 0.002 || x1 <= x0 + 8) return;
  const s = side === 'top' ? -1 : 1;
  const xm = (x0 + x1) / 2;
  const q = Math.min(18, (x1 - x0) * 0.22);
  g.bezier([x0, y], [x0, y + s * depth * 0.85], [xm - q, y + s * depth * 0.15], [xm, y + s * depth], color, {
    st: 1.6,
    a: clamp(a),
  });
  g.bezier([xm, y + s * depth], [xm + q, y + s * depth * 0.15], [x1, y + s * depth * 0.85], [x1, y], color, {
    st: 1.6,
    a: clamp(a),
  });
}

// ── Geometry & Motion (100% Continuous Float, ZERO glow) ─────────────────────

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

export function bezPts(p0: XY, c1: XY, c2: XY, p1: XY, n = 32): XY[] {
  return Array.from({length: n + 1}, (_, i) => bez(p0, c1, c2, p1, i / n));
}

/** Restrained focal hero pulse dot (glow strictly 5..7, used on only 1–2 moving focal accents per scene). */
export function heroPulse(g: Stage, x: number, y: number, r: number, color: Ink, a = 1, glow = 6) {
  if (a <= 0.002 || r <= 0) return;
  const gVal = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, clamp(a), false, gVal);
  g.dot(x, y, r * 0.42, P.white, clamp(a), false, 0);
}

/** Crisp travelling data pulse (optional restrained focal glow <= 7 for 1–2 hero dots). */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 4.8, glow = 0) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * a;
  if (env <= 0.002) return;
  const [x, y] = along(path, u);
  const gVal = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, env, false, gVal);
  g.dot(x, y, r * 0.4, P.white, env, false, 0);
}

/** Continuous stream of crisp dots along a path (optional focal glow on the lead pulse only). */
export function stream(
  g: Stage,
  f: number,
  start: number,
  path: XY[],
  period: number,
  count: number,
  color: Ink,
  a: number,
  r = 4.6,
  leadGlow = 0,
) {
  if (a <= 0.002 || f < start) return;
  const elapsed = f - start;
  for (let i = 0; i < count; i++) {
    const u = (((elapsed / period) + i / count) % 1 + 1) % 1;
    packet(g, path, u, color, a, r, i === 0 ? leadGlow : 0);
  }
}

export const cycle = (frame: number, period: number, offset = 0) =>
  (((frame / period + offset) % 1) + 1) % 1;

export function hash(i: number, j = 0) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return ((s % 1) + 1) % 1;
}

export function arrowHead(g: Stage, tip: XY, dx: number, dy: number, color: Ink, a: number, s = 10) {
  if (a <= 0.002) return;
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  g.path(
    [
      [tip[0] - s * ux - s * 0.5 * uy, tip[1] - s * uy + s * 0.5 * ux],
      tip,
      [tip[0] - s * ux + s * 0.5 * uy, tip[1] - s * uy - s * 0.5 * ux],
    ],
    color,
    2,
    clamp(a),
  );
}

/** Crisp geometric checkmark (zero glow). */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.12, y + s * 0.36],
      [x + s * 0.54, y - s * 0.42],
    ],
    color,
    2.6,
    clamp(a),
  );
}
