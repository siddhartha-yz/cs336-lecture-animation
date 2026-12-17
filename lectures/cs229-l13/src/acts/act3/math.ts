// Deterministic math, stochastic paths, exact Gaussian-mixture densities, and score helpers for Act 3.
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussRand(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ---------------------------------------------------------------------------
// 1D Exact Bimodal Data Distribution & Continuous OU Forward Marginals p_t(x)
// ---------------------------------------------------------------------------
const MODES_1D = [
  {w: 0.56, mu: -1.32, s0: 0.34},
  {w: 0.44, mu: 1.24, s0: 0.42},
] as const;

export function normPdf(x: number, mu: number, sigma: number): number {
  const inv = 1 / (sigma * Math.sqrt(2 * Math.PI));
  const z = (x - mu) / sigma;
  return inv * Math.exp(-0.5 * z * z);
}

/** Exact marginal p_t(x) for t in [0, 1] along an OU forward SDE: dX_t = -0.5*beta*X_t dt + sqrt(beta) dW_t. */
export function marginalPdf1D(x: number, t: number): number {
  const u = clamp(t);
  const decay = Math.exp(-1.55 * u);
  const noiseVar = (1 - decay * decay) * 1.45;
  let p = 0;
  for (const m of MODES_1D) {
    const mu = m.mu * decay;
    const v = m.s0 * m.s0 * decay * decay + noiseVar;
    p += m.w * normPdf(x, mu, Math.sqrt(v));
  }
  return p;
}

/** Exact score d/dx log p_t(x) for the 1D marginal. */
export function marginalScore1D(x: number, t: number): number {
  const u = clamp(t);
  const decay = Math.exp(-1.55 * u);
  const noiseVar = (1 - decay * decay) * 1.45;
  let p = 0;
  let dp = 0;
  for (const m of MODES_1D) {
    const mu = m.mu * decay;
    const v = m.s0 * m.s0 * decay * decay + noiseVar;
    const g = m.w * normPdf(x, mu, Math.sqrt(v));
    p += g;
    dp += g * (-(x - mu) / v);
  }
  return dp / Math.max(1e-12, p);
}

/** Log-density log p_t(x) for s28 Taylor expansion. */
export function marginalLogPdf1D(x: number, t: number): number {
  return Math.log(Math.max(1e-12, marginalPdf1D(x, t)));
}

// ---------------------------------------------------------------------------
// Precomputed Forward Brownian / OU Trajectories (s21, s23, s24)
// ---------------------------------------------------------------------------
export const N_SDE_STEPS = 120;

export type SdePath = {
  xs: Float64Array; // length N_SDE_STEPS + 1, values in ~[-3.2, 3.2]
  mode: 0 | 1;
};

function buildForwardPaths(count: number, seed: number): SdePath[] {
  const rng = mulberry32(seed);
  const dt = 1 / N_SDE_STEPS;
  const sqDt = Math.sqrt(dt);
  const out: SdePath[] = [];
  for (let i = 0; i < count; i++) {
    const mode: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const m = MODES_1D[mode];
    const xs = new Float64Array(N_SDE_STEPS + 1);
    let x = m.mu + m.s0 * 0.65 * gaussRand(rng);
    xs[0] = x;
    for (let k = 1; k <= N_SDE_STEPS; k++) {
      const drift = -0.82 * x;
      const g = 1.45;
      x = x + drift * dt + g * sqDt * gaussRand(rng);
      x = Math.max(-3.1, Math.min(3.1, x));
      xs[k] = x;
    }
    out.push({xs, mode});
  }
  return out;
}

export const FORWARD_PATHS: readonly SdePath[] = buildForwardPaths(24, 2291303);

// High-resolution micro-Brownian path for the magnifying glass inset in s21
export const MICRO_WIENER: readonly number[] = (() => {
  const rng = mulberry32(2291321);
  const n = 72;
  const arr: number[] = [0];
  let y = 0;
  for (let i = 1; i <= n; i++) {
    y += 0.16 * gaussRand(rng) - 0.015 * y;
    arr.push(y);
  }
  return arr;
})();

// ---------------------------------------------------------------------------
// 2D Bimodal Density & Exact Score Field for Cinema 3D Stage (s25)
// ---------------------------------------------------------------------------
const MODES_2D = [
  {w: 0.54, mx: -0.92, my: -0.58, sx: 0.44, sy: 0.42},
  {w: 0.46, mx: 0.88, my: 0.55, sx: 0.48, sy: 0.44},
] as const;

/** Evaluate 2D marginal density p_{T-tau}(x, y), where sharp=0 is wide Gaussian and sharp=1 is bimodal data. */
export function density2D(x: number, y: number, sharp: number): number {
  const u = clamp(sharp);
  const t = 1 - u; // forward noise time t = 1 - sharp
  const decay = Math.exp(-1.25 * t);
  const addVar = (1 - decay * decay) * 1.15;
  let val = 0;
  for (const m of MODES_2D) {
    const mx = m.mx * decay;
    const my = m.my * decay;
    const vx = m.sx * m.sx * decay * decay + addVar;
    const vy = m.sy * m.sy * decay * decay + addVar;
    const c = 1 / (2 * Math.PI * Math.sqrt(vx * vy));
    const dx = x - mx;
    const dy = y - my;
    val += m.w * c * Math.exp(-0.5 * (dx * dx / vx + dy * dy / vy));
  }
  return val;
}

/** Exact 2D score vector grad_x log p_{T-tau}(x, y). */
export function score2D(x: number, y: number, sharp: number): readonly [number, number] {
  const u = clamp(sharp);
  const t = 1 - u;
  const decay = Math.exp(-1.25 * t);
  const addVar = (1 - decay * decay) * 1.15;
  let p = 0;
  let gx = 0;
  let gy = 0;
  for (const m of MODES_2D) {
    const mx = m.mx * decay;
    const my = m.my * decay;
    const vx = m.sx * m.sx * decay * decay + addVar;
    const vy = m.sy * m.sy * decay * decay + addVar;
    const c = 1 / (2 * Math.PI * Math.sqrt(vx * vy));
    const dx = x - mx;
    const dy = y - my;
    const g = m.w * c * Math.exp(-0.5 * (dx * dx / vx + dy * dy / vy));
    p += g;
    gx += g * (-dx / vx);
    gy += g * (-dy / vy);
  }
  const denom = Math.max(1e-12, p);
  return [gx / denom, gy / denom];
}

// Precomputed 3D reverse-diffusion trajectories pulled by the score field onto the twin peaks (s25)
export type Traj2D = {
  pts: readonly (readonly [number, number])[];
};

export const SCORE_TRAJS_2D: readonly Traj2D[] = (() => {
  const rng = mulberry32(2291325);
  const nTraj = 18;
  const steps = 64;
  const out: Traj2D[] = [];
  for (let i = 0; i < nTraj; i++) {
    const angle = (i / nTraj) * Math.PI * 2 + 0.22;
    const rad = 1.65 + 0.42 * (rng() - 0.5);
    let x = Math.cos(angle) * rad;
    let y = Math.sin(angle) * rad * 0.92;
    const pts: [number, number][] = [[x, y]];
    const dTau = 1 / steps;
    for (let k = 1; k <= steps; k++) {
      const sharp = k / steps;
      const [sx, sy] = score2D(x, y, sharp);
      // Reverse drift = -f(x) + g^2 * score(x) + tiny controlled noise
      const vx = 0.35 * x + 0.95 * Math.max(-3.5, Math.min(3.5, sx));
      const vy = 0.35 * y + 0.95 * Math.max(-3.5, Math.min(3.5, sy));
      const noiseScale = 0.14 * (1 - 0.72 * sharp);
      x += vx * dTau + noiseScale * Math.sqrt(dTau) * gaussRand(rng);
      y += vy * dTau + noiseScale * Math.sqrt(dTau) * gaussRand(rng);
      x = Math.max(-2.15, Math.min(2.15, x));
      y = Math.max(-2.15, Math.min(2.15, y));
      pts.push([x, y]);
    }
    out.push({pts});
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Precomputed Question #2 Trajectories (s24): ODE vs Noisy SDE (-f only diverges)
// ---------------------------------------------------------------------------
export const S24_NOISE_SEEDS: readonly (readonly number[])[] = (() => {
  const rng = mulberry32(2291324);
  const out: number[][] = [];
  for (let i = 0; i < 16; i++) {
    const row: number[] = [];
    for (let k = 0; k <= 60; k++) {
      row.push(gaussRand(rng));
    }
    out.push(row);
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Exact 1D Bayes Reverse Transition Kernel vs Local Gaussian Approx (s29)
// ---------------------------------------------------------------------------
export type ReverseKernelEval = {
  zs: number[];
  truePdf: number[];
  gaussPdf: number[];
  muGauss: number;
  sdGauss: number;
};

/**
 * Exact 1D posterior p(Y_{tau+h} = z | Y_tau = y) proportional to
 * N(y; z + h*f(z), h) * p_prior(z)
 * vs local Gaussian approximation N(y + h*(-f(y) + d/dx log p_prior(y)), h).
 */
export function evalReverseKernel1D(y: number, h: number, nPts = 140): ReverseKernelEval {
  // Asymmetric multi-modal prior density (strong skewness at large h)
  const prior = (z: number) =>
    0.58 * normPdf(z, -1.25, 0.38) + 0.42 * normPdf(z, 1.08, 0.45);
  const dPrior = (z: number) => {
    const g1 = 0.58 * normPdf(z, -1.25, 0.38);
    const g2 = 0.42 * normPdf(z, 1.08, 0.45);
    return g1 * (-(z + 1.25) / (0.38 * 0.38)) + g2 * (-(z - 1.08) / (0.45 * 0.45));
  };
  const fDrift = (z: number) => -0.42 * z;

  const scoreY = dPrior(y) / Math.max(1e-12, prior(y));
  const muGauss = y + h * (-fDrift(y) + scoreY);
  const sdGauss = Math.sqrt(h);

  const zMin = -2.8;
  const zMax = 2.8;
  const dz = (zMax - zMin) / nPts;
  const zs: number[] = [];
  const unnorm: number[] = [];
  const gaussPdf: number[] = [];

  let area = 0;
  for (let i = 0; i <= nPts; i++) {
    const z = zMin + i * dz;
    zs.push(z);
    const like = normPdf(y, z + h * fDrift(z), sdGauss);
    const u = like * prior(z);
    unnorm.push(u);
    area += (i === 0 || i === nPts ? 0.5 : 1) * u * dz;
    gaussPdf.push(normPdf(z, muGauss, sdGauss));
  }
  const invArea = area > 1e-15 ? 1 / area : 1;
  const truePdf = unnorm.map(v => v * invArea);
  return {zs, truePdf, gaussPdf, muGauss, sdGauss};
}

// ---------------------------------------------------------------------------
// Geometry Helpers (Smooth Partial Paths, Filled Density Profiles, Vector Arrows)
// ---------------------------------------------------------------------------

/** Draw a smooth polyline clipped to fractional progress t in [0, 1] with floating-point endpoint. */
export function drawPartialPath(
  g: Stage,
  pts: readonly Point[],
  t: number,
  color: string,
  {st = 2.4, a = 1, main = false, dashed = false, glow = 0}: {
    st?: number;
    a?: number;
    main?: boolean;
    dashed?: boolean;
    glow?: number;
  } = {},
): Point | null {
  const u = clamp(t);
  if (a <= 0 || u <= 0.002 || pts.length < 2) return null;
  const maxIdx = u * (pts.length - 1);
  const full = Math.floor(maxIdx);
  const frac = maxIdx - full;
  const out: Point[] = [];
  for (let i = 0; i <= Math.min(full, pts.length - 1); i++) {
    out.push(pts[i]);
  }
  if (full < pts.length - 1 && frac > 1e-4) {
    const p0 = pts[full];
    const p1 = pts[full + 1];
    out.push([mix(p0[0], p1[0], frac), mix(p0[1], p1[1], frac)]);
  }
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
  return out[out.length - 1] ?? null;
}

/** Draw a filled smooth horizontal density bell/curve sitting on baseline yBase. */
export function drawDensityArea(
  g: Stage,
  xs: readonly number[],
  ys: readonly number[],
  yBase: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    st = 3.0,
    a = 1,
    glow = 8,
    main = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || xs.length < 2) return;
  const polyPts: Point[] = [[xs[0], yBase]];
  const curvePts: Point[] = [];
  for (let i = 0; i < xs.length; i++) {
    polyPts.push([xs[i], ys[i]]);
    curvePts.push([xs[i], ys[i]]);
  }
  polyPts.push([xs[xs.length - 1], yBase]);
  g.poly(polyPts, {fill: color, fill2, fillAlpha, a, main});
  g.path(curvePts, color, st, a, main, false, glow);
}

/** Draw a vertical density profile (bell protruding horizontally from vertical line xBase). */
export function drawVerticalDensity(
  g: Stage,
  xBase: number,
  yTop: number,
  yBot: number,
  pdfFn: (v: number) => number,
  vRange: readonly [number, number],
  widthScale: number,
  dir: 1 | -1,
  color: string,
  {fillAlpha = 0.26, st = 2.6, a = 1, glow = 6, main = false, steps = 56}: {
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
    steps?: number;
  } = {},
): void {
  if (a <= 0) return;
  const polyPts: Point[] = [[xBase, yBot]];
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const v = mix(vRange[0], vRange[1], f);
    const y = mix(yBot, yTop, f);
    const px = xBase + dir * pdfFn(v) * widthScale;
    polyPts.push([px, y]);
    curvePts.push([px, y]);
  }
  polyPts.push([xBase, yTop]);
  g.poly(polyPts, {fill: color, fillAlpha, a, main});
  g.path(curvePts, color, st, a, main, false, glow);
}

/** Crisp 2D vector arrow with clean open chevron head. */
export function drawVectorArrow(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  {st = 2.4, a = 1, head = 9, glow = 0, main = false}: {
    st?: number;
    a?: number;
    head?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const hl = Math.min(head, len * 0.45);
  const hw = hl * 0.48;
  g.line([x0, y0, x1 - ux * hl * 0.35, y1 - uy * hl * 0.35], color, st, a, false, main, false, glow);
  g.path(
    [
      [x1 - ux * hl + px * hw, y1 - uy * hl + py * hw],
      [x1, y1],
      [x1 - ux * hl - px * hw, y1 - uy * hl - py * hw],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

/** Draw a smooth circle outline (closed path) useful for magnifying glass lenses & geometric emblems. */
export function drawCirclePath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 2.4, a = 1, fill, fillAlpha = 0, glow = 0, dashed = false, main = false, segs = 48}: {
    st?: number;
    a?: number;
    fill?: string;
    fillAlpha?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
    segs?: number;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  if (fill && fillAlpha > 0) {
    g.poly(pts, {fill, fillAlpha, a, main});
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

export function smoothPulse(frame: number, start: number, end: number, ramp = 26): number {
  return ease((frame - start) / ramp) * (1 - ease((frame - (end - ramp)) / ramp));
}

export {P};
