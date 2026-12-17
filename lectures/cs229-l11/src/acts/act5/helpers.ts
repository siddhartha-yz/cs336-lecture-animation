// Shared geometric and linear-algebra drawing helpers for CS229-L11 Act 5 (True 3B1B v4).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {drawBracket, drawGlowDot, safeText} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

/** Deterministic pseudo-random generator (mulberry32) for zero frame-to-frame noise jitter. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate standard normal pair via Box-Muller using deterministic rng. */
export function randnPair(rng: () => number): [number, number] {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

/** Sample closed 2D rotated ellipse polyline centered at (cx, cy). */
export function ellipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  segs = 72,
): Point[] {
  const ca = Math.cos(angleRad);
  const sa = Math.sin(angleRad);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = rx * Math.cos(th);
    const ly = ry * Math.sin(th);
    // Screen Y points down; angleRad is standard math CCW angle.
    const sx = cx + lx * ca - ly * sa;
    const sy = cy - (lx * sa + ly * ca);
    pts.push([sx, sy]);
  }
  return pts;
}

/** Draw a rotated covariance ellipse with optional translucent fill and luminous rim. */
export function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  {
    stroke = P.gold,
    fill,
    fillAlpha = 0.14,
    st = 3.0,
    a = 1,
    glow = 8,
    dashed = false,
    main = true,
    segs = 72,
  }: {
    stroke?: string;
    fill?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
    segs?: number;
  } = {},
): void {
  if (a <= 0 || rx <= 0.5 || ry <= 0.5) return;
  const pts = ellipsePoints(cx, cy, rx, ry, angleRad, segs);
  if (fill && fillAlpha > 0) {
    g.poly(pts.slice(0, -1), {fill, a: a * fillAlpha, fillAlpha: 1, main: false});
  }
  g.path(pts, stroke, st, a, main, dashed, glow);
}

/** Draw a crisp right-angle square indicator between two orthogonal math-space directions at (cx, cy). */
export function drawRightAngle(
  g: Stage,
  cx: number,
  cy: number,
  angleRad: number,
  size = 16,
  color: string = P.white,
  a = 0.72,
): void {
  if (a <= 0) return;
  const ca = Math.cos(angleRad);
  const sa = Math.sin(angleRad);
  const u1x = ca * size;
  const u1y = -sa * size;
  const u2x = -sa * size;
  const u2y = -ca * size;
  g.path(
    [
      [cx + u1x, cy + u1y],
      [cx + u1x + u2x, cy + u1y + u2y],
      [cx + u2x, cy + u2y],
    ],
    color,
    1.8,
    a,
    false,
  );
}

/** Draw a centered 2D vector arrow from (cx, cy) along math angle (CCW from +x) and pixel length. */
export function drawVec2D(
  g: Stage,
  cx: number,
  cy: number,
  angleRad: number,
  len: number,
  color: string,
  {st = 3.4, a = 1, glow = 8, main = true, dashed = false}: {
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): Point {
  const ex = cx + Math.cos(angleRad) * len;
  const ey = cy - Math.sin(angleRad) * len;
  if (a > 0 && len > 2) {
    g.line([cx, cy, ex, ey], color, st, a, true, main, dashed, glow);
  }
  return [ex, ey];
}

/** Subtle crosshairs for a centered 2D geometric plane. */
export function drawOriginCross(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a = 1,
  {main = true, gridStep = 0}: {main?: boolean; gridStep?: number} = {},
): void {
  if (a <= 0) return;
  if (gridStep > 0) {
    const nx = Math.floor(rx / gridStep);
    const ny = Math.floor(ry / gridStep);
    for (let i = -nx; i <= nx; i++) {
      if (i === 0) continue;
      g.line([cx + i * gridStep, cy - ry, cx + i * gridStep, cy + ry], P.axis, 1, a * 0.16, false, false);
    }
    for (let j = -ny; j <= ny; j++) {
      if (j === 0) continue;
      g.line([cx - rx, cy + j * gridStep, cx + rx, cy + j * gridStep], P.axis, 1, a * 0.16, false, false);
    }
  }
  g.line([cx - rx, cy, cx + rx, cy], P.axis, 1.8, a * 0.72, true, main);
  g.line([cx, cy + ry, cx, cy - ry], P.axis, 1.8, a * 0.72, true, main);
}

/** Bracketed square matrix heatmap with customizable per-cell color/alpha callback. */
export function drawMatrixGrid(
  g: Stage,
  x: number,
  y: number,
  rows: number,
  cols: number,
  cellW: number,
  cellH: number,
  cellStyle: (r: number, c: number) => {fill: string; a: number; glow?: number; border?: string},
  {
    gap = 4,
    bracketColor = P.white,
    a = 1,
    main = true,
    hook = 14,
  }: {
    gap?: number;
    bracketColor?: string;
    a?: number;
    main?: boolean;
    hook?: number;
  } = {},
): {w: number; h: number} {
  const w = cols * cellW + (cols - 1) * gap;
  const h = rows * cellH + (rows - 1) * gap;
  if (a <= 0) return {w, h};

  const pad = 10;
  drawBracket(g, x - pad, y - pad, y + h + pad, 'left', {color: bracketColor, a, st: 2.6, hook, main});
  drawBracket(g, x + w + pad, y - pad, y + h + pad, 'right', {color: bracketColor, a, st: 2.6, hook, main});

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const st = cellStyle(r, c);
      const ca = clamp(st.a) * a;
      if (ca <= 0.005) continue;
      const bx = x + c * (cellW + gap);
      const by = y + r * (cellH + gap);
      g.gradRect([bx, by, cellW, cellH], st.fill, st.fill, {
        a: ca,
        line: st.border ?? st.fill,
        st: st.border ? 1.4 : 0.6,
        glow: st.glow ?? 0,
        main: false,
      });
    }
  }
  return {w, h};
}

/** Smooth crossfade between two short English labels at the same position (zero overlap jump). */
export function swapLabel(
  g: Stage,
  labelA: string,
  labelB: string,
  x: number,
  y: number,
  size: number,
  t: number,
  {
    colorA = P.gloss as string,
    colorB = P.gold as string,
    baseAlpha = 1,
    align = 'center' as 'left' | 'center' | 'right',
  } = {},
): void {
  const u = clamp(t);
  const aOut = (1 - ease(u / 0.44)) * baseAlpha;
  const aIn = ease((u - 0.56) / 0.44) * baseAlpha;
  if (aOut > 0.01) safeText(g, labelA, x, y, size, 'anchor', {color: colorA, a: aOut, align});
  if (aIn > 0.01) safeText(g, labelB, x, y, size, 'anchor', {color: colorB, a: aIn, align});
}

/** Compute exact 2x2 symmetric empirical covariance + principal eigenvector angle & eigenvalues for a 2D cloud. */
export function pca2D(pts: readonly Point[]): {
  l1: number;
  l2: number;
  angle: number;
} {
  let mx = 0;
  let my = 0;
  for (const [x, y] of pts) {
    mx += x;
    my += y;
  }
  const n = Math.max(1, pts.length);
  mx /= n;
  my /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    const dx = x - mx;
    const dy = y - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  sxx /= n;
  syy /= n;
  sxy /= n;
  const tr = sxx + syy;
  const diff = sxx - syy;
  const disc = Math.sqrt(diff * diff + 4 * sxy * sxy);
  const l1 = 0.5 * (tr + disc);
  const l2 = Math.max(1e-6, 0.5 * (tr - disc));
  const angle = 0.5 * Math.atan2(2 * sxy, diff);
  return {l1, l2, angle};
}

/** Paint a clean 2D dot cloud in screen coordinates from math coordinates around (cx, cy). */
export function drawMathCloud(
  g: Stage,
  pts: readonly Point[],
  cx: number,
  cy: number,
  scale: number,
  color: string,
  {r = 4.6, a = 1, glow = 6, main = false}: {r?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0) return;
  for (const [mx, my] of pts) {
    drawGlowDot(g, cx + mx * scale, cy - my * scale, r, color, {a, glow, coreRatio: 0.35, main});
  }
}

/** Smoothly interpolate an angle along the shortest arc (radians). */
export function mixAngle(a0: number, a1: number, t: number): number {
  let d = a1 - a0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a0 + d * t;
}

/** Draw a crisp horizontal progress/energy bar with gradient fill. */
export function drawEnergyBar(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  frac: number,
  fill1: string,
  fill2: string,
  a = 1,
  main = false,
): void {
  if (a <= 0) return;
  g.rect([x, y, w, h], P.axis, 1.6, a * 0.65, main);
  const fw = w * clamp(frac);
  if (fw > 2) {
    g.gradRect([x, y, fw, h], fill1, fill2, {dir: 'x', line: fill2, st: 1.2, a: a * 0.92, glow: 8, main: false});
  }
}

/** Smoothly interpolate between an array of keyframes at normalized t in [0, 1]. */
export function sampleKeyframes(keys: readonly number[], t: number): number {
  if (keys.length === 0) return 0;
  if (keys.length === 1) return keys[0];
  const u = clamp(t) * (keys.length - 1);
  const i = Math.min(keys.length - 2, Math.floor(u));
  const f = ease(u - i);
  return mix(keys[i], keys[i + 1], f);
}
