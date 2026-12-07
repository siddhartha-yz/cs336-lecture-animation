// Shared math & geometric primitives for CS229 L12 Act 5 (True 3B1B v4 · Pure English Canvas).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {type Vec3} from '../../cinema3d';

// Exact DDPM linear schedule on t in [1..1000] (beta_1 = 1e-4, beta_1000 = 0.02).
export const T_MAX = 1000;
const BETA_START = 1e-4;
const BETA_END = 0.02;

export type ScheduleSample = {
  t: number;
  beta: number;
  alpha: number;
  alphaBar: number;
  alphaBarPrev: number;
  betaTilde: number;
  c0: number;
  ct: number;
};

const TABLE: ScheduleSample[] = (() => {
  const out: ScheduleSample[] = [];
  let alphaBarPrev = 1;
  for (let t = 1; t <= T_MAX; t++) {
    const beta = BETA_START + ((BETA_END - BETA_START) * (t - 1)) / (T_MAX - 1);
    const alpha = 1 - beta;
    const alphaBar = alphaBarPrev * alpha;
    const denom = Math.max(1e-12, 1 - alphaBar);
    const betaTilde = ((1 - alphaBarPrev) / denom) * beta;
    const c0 = (Math.sqrt(alphaBarPrev) * beta) / denom;
    const ct = (Math.sqrt(alpha) * (1 - alphaBarPrev)) / denom;
    out.push({t, beta, alpha, alphaBar, alphaBarPrev, betaTilde, c0, ct});
    alphaBarPrev = alphaBar;
  }
  return out;
})();

/** Smooth floating-point interpolation of exact DDPM schedule for t in [1, 1000]. */
export function evalSchedule(tRaw: number): ScheduleSample {
  const t = Math.max(1, Math.min(T_MAX, tRaw));
  const i0 = Math.min(T_MAX - 1, Math.max(0, Math.floor(t) - 1));
  const i1 = Math.min(T_MAX - 1, i0 + 1);
  const f = t - (i0 + 1);
  const a = TABLE[i0];
  const b = TABLE[i1];
  if (f <= 1e-6 || i0 === i1) return a;
  return {
    t,
    beta: mix(a.beta, b.beta, f),
    alpha: mix(a.alpha, b.alpha, f),
    alphaBar: mix(a.alphaBar, b.alphaBar, f),
    alphaBarPrev: mix(a.alphaBarPrev, b.alphaBarPrev, f),
    betaTilde: mix(a.betaTilde, b.betaTilde, f),
    c0: mix(a.c0, b.c0, f),
    ct: mix(a.ct, b.ct, f),
  };
}

/** Normalized 1D Gaussian peak height 1 at x = mu. */
export function gaussPeak(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / Math.max(1e-4, sigma);
  return Math.exp(-0.5 * z * z);
}

/** Draw a luminous 3B1B Gaussian bell curve (translucent filled polygon + glowing outline). */
export function drawGaussianBell(
  g: Stage,
  {
    cx,
    baseY,
    sigmaPx,
    heightPx,
    xMin,
    xMax,
    color,
    fill2,
    a = 1,
    fillAlpha = 0.22,
    st = 3.4,
    glow = 12,
    steps = 88,
    reveal = 1,
    main = true,
  }: {
    cx: number;
    baseY: number;
    sigmaPx: number;
    heightPx: number;
    xMin: number;
    xMax: number;
    color: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    steps?: number;
    reveal?: number;
    main?: boolean;
  },
): void {
  const u = clamp(reveal);
  if (a <= 0.005 || u <= 0.005) return;
  const xEnd = mix(xMin, xMax, u);
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = mix(xMin, xEnd, i / steps);
    const y = baseY - heightPx * gaussPeak(x, cx, sigmaPx);
    curvePts.push([x, y]);
  }
  if (fillAlpha > 0 && curvePts.length >= 2) {
    const polyPts: Point[] = [[xMin, baseY], ...curvePts, [xEnd, baseY]];
    g.poly(polyPts, {
      fill: color,
      fill2: fill2 ?? P.bg,
      a: a * fillAlpha,
      fillAlpha: 1,
      main: false,
    });
  }
  g.path(curvePts, color, st, a, main, false, glow);
}

/** Draw a clean horizontal caliper/brace with ticks showing spread or distance. */
export function drawCaliper(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, st = 2.2, tick = 8, glow = 8, main = false}: {
    a?: number;
    st?: number;
    tick?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || Math.abs(x1 - x0) < 2) return;
  g.line([x0, y, x1, y], color, st, a, false, main, false, glow);
  g.line([x0, y - tick, x0, y + tick], color, st, a, false, false, false, glow * 0.5);
  g.line([x1, y - tick, x1, y + tick], color, st, a, false, false, false, glow * 0.5);
}

/** Draw a smooth double-headed horizontal arrow (e.g. residual norm vector). */
export function drawDoubleArrow(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, st = 3.2, glow = 10, main = false}: {
    a?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || Math.abs(x1 - x0) < 6) return;
  const mid = 0.5 * (x0 + x1);
  g.line([mid, y, x0, y], color, st, a, true, main, false, glow);
  g.line([mid, y, x1, y], color, st, a, true, main, false, glow);
}

/** Draw a smooth animated diagonal cancellation slash across a rectangular region. */
export function drawSlash(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  t: number,
  {a = 1, st = 3.2, glow = 10}: {a?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.005 || u <= 0.005) return;
  g.line([x0, y1, mix(x0, x1, u), mix(y1, y0, u)], color, st, a, false, false, false, glow);
}

/** Draw a sleek curly-style downward bracket pointing from [x0..x1] at yTop to tip at (cx, yTip). */
export function drawPointingBracket(
  g: Stage,
  x0: number,
  x1: number,
  yTop: number,
  yTip: number,
  color: string,
  {a = 1, st = 2.2, glow = 6, main = false}: {
    a?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const cx = 0.5 * (x0 + x1);
  const yMid = mix(yTop, yTip, 0.58);
  g.bezier([x0, yTop], [x0, yMid], [cx - (cx - x0) * 0.25, yMid], [cx, yTip], color, {
    st,
    a,
    glow,
    main,
  });
  g.bezier([x1, yTop], [x1, yMid], [cx + (x1 - cx) * 0.25, yMid], [cx, yTip], color, {
    st,
    a,
    glow,
    main,
  });
}

/** Correlated 2D bivariate Gaussian height for 3D ridge surface in s42. */
export function bivariateGaussianZ(
  u: number,
  v: number,
  muU: number,
  muV: number,
  sigU: number,
  sigV: number,
  rho: number,
  peak = 1.65,
): number {
  const du = (u - muU) / sigU;
  const dv = (v - muV) / sigV;
  const q = (du * du - 2 * rho * du * dv + dv * dv) / (1 - rho * rho);
  return peak * Math.exp(-0.5 * q);
}

/** Generate 3D contour ellipse points at z = zPlane for bivariate Gaussian at radius k-sigma. */
export function bivariateEllipse3D(
  muU: number,
  muV: number,
  sigU: number,
  sigV: number,
  rho: number,
  kSigma: number,
  zPlane = 0.015,
  segs = 64,
): Vec3[] {
  const pts: Vec3[] = [];
  const s = Math.sqrt(Math.max(1e-6, 1 - rho * rho));
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    // Cholesky factor of [[sigU^2, rho*sigU*sigV], [rho*sigU*sigV, sigV^2]]
    const u = muU + kSigma * sigU * c;
    const v = muV + kSigma * sigV * (rho * c + s * sn);
    pts.push([u, v, zPlane]);
  }
  return pts;
}

/** Pure geometric vector silhouette of a question mark (no raw '?' text glyph!). */
export function drawQuestionGlyph(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  {a = 1, t = 1, st = 4.6, glow = 14, main = false}: {
    a?: number;
    t?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.005) return;
  const s = size;
  // Upper hook sampled smoothly along a cubic arc + stem down to vertical foot.
  const hookPts: Point[] = [];
  const segs = 36;
  const uHook = clamp(u / 0.82);
  const count = Math.max(2, Math.floor(segs * uHook));
  for (let i = 0; i <= count; i++) {
    const f = i / segs;
    let x = cx;
    let y = cy;
    if (f <= 0.62) {
      // Smooth top hook arc from 195 deg around top to 40 deg
      const ang = mix(-Math.PI * 0.92, Math.PI * 0.22, f / 0.62);
      x = cx + Math.cos(ang) * (s * 0.34);
      y = cy - s * 0.24 + Math.sin(ang) * (s * 0.28);
    } else {
      // Smooth S-curve descending into stem center
      const p = (f - 0.62) / 0.38;
      const e = ease(p);
      const sx = cx + Math.cos(Math.PI * 0.22) * (s * 0.34);
      const sy = cy - s * 0.24 + Math.sin(Math.PI * 0.22) * (s * 0.28);
      x = mix(sx, cx, e);
      y = mix(sy, cy + s * 0.22, p);
    }
    hookPts.push([x, y]);
  }
  if (hookPts.length >= 2) {
    g.path(hookPts, color, st, a, main, false, glow);
  }
  const uDot = ease((u - 0.78) / 0.22);
  if (uDot > 0.01) {
    g.dot(cx, cy + s * 0.42, Math.max(3.2, s * 0.075) * uDot, color, a * uDot, false, glow);
  }
}
