// Act 7 · Cinema v3 visual grammar kit.
// Strict 16+1 palette, dark-tinted glass fills, smooth cross-fades, zero typography flaws.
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
/** Focus envelope: full ink while active, readable dimmed context otherwise. */
export const dimTo = (active: number, low = 0.48) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise cleanly. */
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

/** LaTeX vector equation with optional 3B1B Write animation (zero non-zero floor). */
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

/** Dark-tinted vertical glass panel (P.color -> P.bg, a <= 0.42) + crisp glowing border. */
export function glassPanel(
  g: Stage,
  box: Bounds,
  accent: Ink,
  a: number,
  {
    fillAlpha = 0.34,
    glow = 0,
    st = 1.8,
    main = true,
    topBar = false,
  }: {fillAlpha?: number; glow?: number; st?: number; main?: boolean; topBar?: boolean} = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  const fa = Math.min(0.42, fillAlpha);
  g.gradRect([x, y, w, h], accent, P.bg, {dir: 'y', a: a * fa, line: accent, st: 0, main});
  g.rect([x, y, w, h], accent, st, a * 0.92, main, false, glow);
  if (topBar) {
    g.data([x, y, w, 4], accent, a * 0.95, glow * 0.6);
  }
}

/** Scene header bar with subtle divider rule and right-aligned section tag. */
export function sceneHeader(
  g: Stage,
  title: string,
  tag: string,
  a: number,
  accent: Ink = P.gold,
  y = 64,
) {
  if (a <= 0.002) return;
  ink(g, title, 105, y, 32, a, P.white, 'left', 'anchor', 700);
  ink(g, tag, 1815, y + 2, 20, a * 0.85, accent, 'right', 'source', 400);
  g.line([105, y + 26, 1815, y + 26], P.axis, 1.2, a * 0.48, false, false);
  g.line([105, y + 26, 360, y + 26], accent, 2.2, a * 0.9, false, false, false, 6);
}

/** Footnote 3 responsible-disclosure ethics ribbon (required on scenes 3 and 4). */
export function ethicsRibbon(g: Stage, text: string, a: number, y = 104) {
  if (a <= 0.002) return;
  const box: Bounds = [105, y, 1710, 48];
  g.gradRect(box, P.orange, P.bg, {dir: 'y', a: a * 0.34, line: P.gold, st: 0, main: false});
  g.rect(box, P.gold, 1.8, a * 0.95, false, false, 8 * a);
  g.data([105, y, 6, 48], P.gold, a, 8 * a);
  // Crisp geometric shield mark on left.
  const sx = 138, sy = y + 24;
  g.poly(
    [
      [sx, sy - 12],
      [sx + 10, sy - 7],
      [sx + 8, sy + 5],
      [sx, sy + 12],
      [sx - 8, sy + 5],
      [sx - 10, sy - 7],
    ],
    {fill: P.gold, line: P.white, st: 1.2, a, fillAlpha: 0.35, main: false},
  );
  ink(g, text, 166, y + 24, 21, a, P.gold, 'left', 'anchor', 700);
}

/** Compact pill tag (dark-tinted fill + glowing border + crisp white/accent label). */
export function tagPill(
  g: Stage,
  box: Bounds,
  text: string,
  accent: Ink,
  a: number,
  {size = 20, textColor = P.white as Ink, glow = 6, fillAlpha = 0.32, main = false} = {},
) {
  if (a <= 0.002) return;
  const [x, y, w, h] = box;
  g.gradRect(box, accent, P.bg, {dir: 'y', a: a * Math.min(0.42, fillAlpha), line: accent, st: 0, main});
  g.rect(box, accent, 1.6, a * 0.92, main, false, glow);
  ink(g, text, x + w / 2, y + h / 2, size, a, textColor, 'center', 'anchor', 700);
}

// ── Geometry & Motion ────────────────────────────────────────────────────────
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

export function packet(g: Stage, path: XY[], u: number, color: Ink, a = 1, r = 6) {
  if (a <= 0 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [
    [0.05, 0.55, 0.28],
    [0.025, 0.78, 0.52],
    [0, 1, 1],
  ]) {
    const t = u - lag;
    const env = clamp(t / 0.06) * clamp((1 - u) / 0.06) * a;
    if (env <= 0) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r * rad, color, env * op);
    if (!lag) g.dot(x, y, r * 0.38, P.white, env);
  }
}

export function stream(
  g: Stage,
  f: number,
  start: number,
  path: XY[],
  period: number,
  count: number,
  color: Ink,
  a: number,
  r = 5.5,
) {
  if (a <= 0.002 || f < start) return;
  const elapsed = f - start;
  for (let i = 0; i < count; i++) {
    const u = (((elapsed / period) + i / count) % 1 + 1) % 1;
    packet(g, path, u, color, a, r);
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
    2.2,
    a,
  );
}

/** Segmented Cinema v3 interval bar with smooth per-cell lighting. */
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
    base = 0.32,
    lit = ((_: number) => 0) as (i: number) => number,
    glow = 10,
    edge = P.axis as Ink,
    main = true,
  } = {},
) {
  if (a <= 0.002) return;
  const cw = w / n;
  g.gradRect([x, y, w, h], c1, c2, {dir: 'y', a: a * Math.min(0.42, base), line: edge, st: 1.2, main});
  for (let i = 1; i < n; i++) g.line([x + i * cw, y, x + i * cw, y + h], edge, 1, 0.5 * a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > 0.01) {
      g.gradRect([x + i * cw, y, cw, h], hi1, hi2, {
        dir: 'y',
        a: a * l * 0.42,
        line: hi1,
        st: 1.4,
        glow: glow * l,
        main,
      });
    }
  }
}

/** Circular progress dial (track + glowing arc + ticks). */
export function dial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  t: number,
  color: Ink,
  a: number,
  lit: number,
  sweepFrac = 0.88,
) {
  if (a <= 0.002) return;
  g.path(arc(cx, cy, r, 0, 2 * Math.PI, 72), P.axis, 4.5, 0.65 * a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 12;
    const r0 = r + 7;
    const r1 = r + (i % 6 ? 12 : 16);
    g.line(
      [cx + r0 * Math.cos(q), cy + r0 * Math.sin(q), cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)],
      P.gloss,
      1.4,
      0.48 * a,
    );
  }
  if (t > 0.002) {
    const q1 = -Math.PI / 2 + 2 * Math.PI * sweepFrac * clamp(t);
    g.path(arc(cx, cy, r, -Math.PI / 2, q1, 64), color, 7.5, a * mix(0.58, 1, lit), true, false, 12 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 8, color, a, true, 10 * lit);
    g.dot(cx + r * Math.cos(q1), cy + r * Math.sin(q1), 3.2, P.white, a);
  }
}

/** Crisp geometric checkmark. */
export function check(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  if (a <= 0.002) return;
  g.path(
    [
      [x - s * 0.48, y],
      [x - s * 0.12, y + s * 0.36],
      [x + s * 0.54, y - s * 0.42],
    ],
    color,
    3,
    a,
    false,
    false,
    6 * a,
  );
}
