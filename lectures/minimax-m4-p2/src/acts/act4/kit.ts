// Act 4 · Cinema v3 kit for Forge Post-Training Infra Part 1.
// Pure 16+1 palette tokens, float-eased motion, zero raw hex, zero hard-cut ternaries.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Draw = (g: Stage, b: Clock) => void;

// ── Frame envelopes (float-only, zero hard jumps) ───────────────────────────
export const ramp = (f: number, start: number, len = 30) => ease((f - start) / len);
export const fall = (f: number, start: number, len = 26) => 1 - ease((f - start) / len);
export const lin = (f: number, start: number, len: number) => clamp((f - start) / len);
export const dimTo = (active: number, low = 0.28) => mix(low, 1, clamp(active));
export const cycle = (f: number, period: number, offset = 0) => (((f / period + offset) % 1) + 1) % 1;
export const pulse = (f: number, period = 120, offset = 0) => 0.5 + 0.5 * Math.sin(2 * Math.PI * (f / period + offset));

// ── Typography helpers ──────────────────────────────────────────────────────
const HAN = /\p{Script=Han}/u;

/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han rises smoothly. */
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

/** Monospace readouts (IDs, latencies, memory addresses). */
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

/** LaTeX vector formula with 3B1B Write animation (never stalled half-written). */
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

// ── Cinema v3 Dark-Tinted Glass Surfaces ────────────────────────────────────
/** Dark-tinted vertical gradient glass panel (`tint -> P.bg`, low fill alpha <= 0.42 + crisp border). */
export function glassPanel(
  g: Stage,
  box: Bounds,
  tint: Ink,
  a = 1,
  {
    fillA = 0.34,
    line = tint as Ink,
    st = 2,
    glow = 8,
    dashed = false,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  g.gradRect(box, tint, P.bg, {
    dir: 'y',
    line: P.bg,
    st: 0,
    a: clamp(a * fillA),
    glow: 0,
    main,
  });
  g.rect(box, line, st, clamp(a), main, dashed, glow);
}

/** Dark-tinted Gantt / transfer bar (`tint -> P.bg`, a <= 0.44 + glowing edge + bold white label). */
export function glassBar(
  g: Stage,
  box: Bounds,
  tint: Ink,
  a = 1,
  {
    label = '',
    sub = '',
    fillA = 0.42,
    glow = 10,
    size = 22,
    subSize = 18,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  if (w < 4) return;
  g.gradRect(box, tint, P.bg, {
    dir: 'y',
    line: tint,
    st: 2,
    a: clamp(a * fillA),
    glow: glow * clamp(a),
    main,
  });
  g.rect(box, tint, 2, clamp(a * 0.92), main, false, glow * 0.6 * clamp(a));
  if (label && w >= 60) {
    if (sub && h >= 58) {
      ink(g, label, x + w / 2, y + h * 0.38, size, a, P.white, 'center', 'anchor', 700);
      ink(g, sub, x + w / 2, y + h * 0.72, Math.max(20, subSize), a * 0.9, P.gloss, 'center', 'gloss');
    } else {
      ink(g, label, x + w / 2, y + h * 0.52, size, a, P.white, 'center', 'anchor', 700);
    }
  }
}

/** Unified scene header with generous top clearance (`y = 66..118`). */
export function header(
  g: Stage,
  title: string,
  sub: string,
  tag: string,
  a: number,
  accent: Ink = P.gold,
) {
  if (a <= 0.002) return;
  ink(g, title, 96, 68, 34, a, P.white, 'left', 'anchor', 700);
  if (sub) ink(g, sub, 96, 108, 22, a * 0.88, P.gloss, 'left', 'gloss');
  if (tag) {
    ink(g, tag, 1824, 68, 24, a * 0.95, accent, 'right', 'anchor', 700);
    g.line([1560, 92, 1824, 92], accent, 1.8, a * 0.55);
  }
}

// ── Geometry & Motion Primitives ────────────────────────────────────────────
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

/** Horizontal S-curve control points & polyline. */
export function hCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const xm = (p0[0] + p1[0]) * 0.5;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}

export function hPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

/** Vertical S-curve control points & polyline. */
export function vCtl(p0: XY, p1: XY): [XY, XY, XY, XY] {
  const ym = (p0[1] + p1[1]) * 0.5;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}

export function vPath(p0: XY, p1: XY, n = 28): XY[] {
  const [a, c1, c2, d] = vCtl(p0, p1);
  return Array.from({length: n + 1}, (_, i) => bez(a, c1, c2, d, i / n));
}

/** Travelling luminous packet with fading tail at both ports. */
export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6.5) {
  if (a <= 0.002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [
    [0.05, 0.55, 0.28],
    [0.025, 0.78, 0.55],
    [0, 1, 1],
  ]) {
    const t = u - lag;
    const env = clamp(t / 0.07) * clamp((1 - u) / 0.07) * a;
    if (env <= 0.002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op, false, lag ? 0 : 8);
    if (!lag) g.dot(x, y, r * 0.38, P.white, env);
  }
}

/** Segmented interval gauge (Cinema v3). */
export function intervals(
  g: Stage,
  [x, y, w, h]: Bounds,
  n: number,
  a: number,
  {
    c1 = P.blue as Ink,
    c2 = P.bg as Ink,
    hi1 = P.cyan as Ink,
    hi2 = P.green as Ink,
    base = 0.28,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 10,
    edge = P.axis as Ink,
  } = {},
) {
  if (a <= 0.002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {dir: 'y', a: a * base, line: edge, st: 1.25});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.5 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) {
      g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {
        dir: 'y',
        a: a * l * 0.72,
        line: hi1,
        st: 1.5,
        glow: glow * l,
      });
    }
  }
}

/** Circular precision dial with ticks and glowing arc. */
export function dial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  t: number,
  color: Ink,
  a: number,
  lit = 1,
) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 64), P.axis, 4.5, 0.65 * a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 12;
    const r0 = r + 7;
    const r1 = r + (i % 6 ? 11 : 16);
    g.line(
      [cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)],
      P.gloss,
      1.4,
      0.42 * a,
    );
  }
  if (t > 0.002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * 0.88 * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 56), color, 7.5, a * mix(0.55, 1, lit), true, false, 12 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 8, color, a, true, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 3.2, P.white, a);
  }
}

/** Clean vector checkmark. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.5, y],
      [x - s * 0.12, y + s * 0.38],
      [x + s * 0.55, y - s * 0.42],
    ],
    color,
    3,
    a,
    true,
  );
}
