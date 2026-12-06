// Act 3 · Cinema v3 kit: 1080p pixel coordinates, smooth float eases, 16+1 palette only.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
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
/** Focus envelope: full ink while active, dim context level otherwise. */
export const dimTo = (active: number, low = 0.28) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Bilingual label: Latin Modern + Noto Serif SC; Han glyphs rise in smoothly. */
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

/** Monospace text for code/metrics/identifiers. */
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

/** LaTeX with 3B1B Write animation (zero static floor). */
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
  if (a <= 0.002 || write <= 0.002) return;
  g.tex(latex, x, y, size, role, {
    a: clamp(a),
    write: clamp(write),
    color,
    align,
    glow: write >= 0.99 ? glow : 0,
  });
}

export const texW = (latex: string, size: number) => measureTex(latex, size).width;
export const col = (c: Ink, s: string) => `\\textcolor{${c}}{${s}}`;

// ── Act 3 unified header bar (clean top anchor, zero clutter) ───────────────
export function header(
  g: Stage,
  enTitle: string,
  zhTitle: string,
  badge: string,
  accent: Ink,
  a: number,
) {
  if (a <= 0.002) return;
  g.gradRect([112, 60, 6, 54], accent, P.white, {dir: 'y', a: 0.92 * a, line: accent, st: 0, glow: 8 * a, main: false});
  ink(g, enTitle, 134, 74, 30, a, P.white, 'left', 'anchor', 700);
  ink(g, zhTitle, 134, 106, 21, 0.88 * a, P.gloss, 'left', 'gloss');
  if (badge) {
    const bw = Math.max(210, badge.length * 14 + 44);
    g.gradRect([1808 - bw, 64, bw, 46], accent, accent, {
      a: 0.16 * a,
      line: accent,
      st: 1.4,
      glow: 6 * a,
      main: false,
    });
    ink(g, badge, 1808 - bw / 2, 87, 21, a, accent, 'center', 'number', 700);
  }
  g.line([112, 130, 1808, 130], P.axis, 1.2, 0.45 * a, false, false);
}

/** Dark-tinted glass card with luminous top accent strip and crisp border. */
export function card(
  g: Stage,
  box: Bounds,
  accent: Ink,
  a: number,
  {
    accent2 = accent,
    glassAlpha = 0.24,
    glow = 8,
    strip = true,
    main = true,
    dashed = false,
  }: {
    accent2?: Ink;
    glassAlpha?: number;
    glow?: number;
    strip?: boolean;
    main?: boolean;
    dashed?: boolean;
  } = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  g.glass(box, accent, glassAlpha * a, glow * a);
  g.rect(box, accent, 1.8, 0.85 * a, main, dashed, 0.5 * glow * a);
  if (strip) {
    g.gradRect([x + 2, y + 2, w - 4, 4], accent, accent2, {
      a: 0.92 * a,
      line: accent,
      st: 0,
      glow: 6 * a,
      main: false,
    });
  }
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

export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[0.05, 0.55, 0.28], [0.024, 0.78, 0.52], [0, 1, 1]] as const) {
    const t = u - lag;
    const env = clamp(t / 0.06) * clamp((1 - u) / 0.06) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op, false, lag ? 0 : 10 * env);
    if (!lag) g.dot(x, y, r * 0.4, P.white, env);
  }
}

export const cycle = (frame: number, period: number, offset = 0) => (((frame / period + offset) % 1) + 1) % 1;

/** Gradient interval strip split into `n` cells. */
export function intervals(
  g: Stage,
  [x, y, w, h]: Bounds,
  n: number,
  a: number,
  {
    c1 = P.blue as Ink,
    c2 = P.green as Ink,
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
  g.gradRect([x, y, w, h], c1, c2, {a: a * base, line: edge, st: 1.2});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.45 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) {
      g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {a: a * l, line: P.white, st: 1.4, glow: glow * l});
    }
  }
}

/** Circular luminous progress dial (track + ticks + glowing arc). */
export function dial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  t: number,
  color: Ink,
  a: number,
  lit = 1,
  {sweep = 0.88, trackAlpha = 0.55}: {sweep?: number; trackAlpha?: number} = {},
) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 64), P.axis, 4.5, trackAlpha * a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 12;
    const r0 = r + 7;
    const r1 = r + (i % 6 ? 11 : 16);
    g.line(
      [cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)],
      P.gloss,
      1.3,
      0.42 * a,
    );
  }
  const u = clamp(t);
  if (u > 0.002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * sweep * u;
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 64), color, 7.5, a * mix(0.6, 1, lit), true, false, 12 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 7.5, color, a, true, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 3, P.white, a);
  }
}

/** Check mark symbol. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path([[x - s * 0.48, y], [x - s * 0.12, y + s * 0.36], [x + s * 0.52, y - s * 0.42]], color, 3, a, true);
}

/** Smoothly sample a 2D mathematical curve on a pixel plot rectangle. */
export function plotCurve(
  box: Bounds,
  fn: (u: number) => number,
  n = 64,
): XY[] {
  const [x, y, w, h] = box;
  return Array.from({length: n + 1}, (_, i) => {
    const u = i / n;
    const v = clamp(fn(u));
    return [x + u * w, y + (1 - v) * h] as XY;
  });
}
