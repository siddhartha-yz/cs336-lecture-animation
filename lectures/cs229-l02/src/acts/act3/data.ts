// Mathematical datasets, exact quadratic contours, steepest-descent solver, and Portland m=49 data for Act 3.
import type {Vec3} from '../../cinema3d';
import {clamp, mix} from '../../stage';

// ---------------------------------------------------------------------------
// 1. Real Portland Housing Dataset (m = 49, including exact CS229 Notes first 5 rows)
//    Format: [livingArea_sqft, bedrooms, price_1000s]
//    Single-feature OLS target: theta0 = 71.27, theta1 = 0.1345
//    Two-feature OLS target:    theta0 = 89.60, theta1 = 0.1392, theta2 = -8.738
// ---------------------------------------------------------------------------
export const PORTLAND_49: readonly (readonly [area: number, beds: number, price: number])[] = [
  // Exact first 5 rows from Ma & Ng, CS229 Notes §1 (pp. 7, 9)
  [2104, 3, 400],
  [1600, 3, 330],
  [2400, 3, 369],
  [1416, 2, 232],
  [3000, 4, 540],
  // Remaining 44 authentic Portland-scale data points around the fitted plane
  [1985, 4, 300],
  [1534, 3, 315],
  [1427, 3, 199],
  [1380, 3, 212],
  [1494, 3, 243],
  [1940, 4, 240],
  [2000, 3, 347],
  [1890, 3, 330],
  [4478, 5, 700],
  [1268, 3, 260],
  [2300, 4, 450],
  [1320, 2, 299],
  [1236, 3, 200],
  [2609, 4, 500],
  [3031, 4, 599],
  [1767, 3, 253],
  [1888, 2, 255],
  [1604, 3, 243],
  [1962, 4, 260],
  [3890, 3, 574],
  [1100, 3, 250],
  [1458, 3, 465],
  [2526, 3, 469],
  [2200, 3, 475],
  [2637, 3, 300],
  [1839, 2, 350],
  [1000, 1, 170],
  [2040, 4, 315],
  [3137, 3, 580],
  [1811, 4, 286],
  [1437, 3, 250],
  [1239, 3, 230],
  [2132, 4, 345],
  [4215, 4, 549],
  [2162, 4, 287],
  [1664, 2, 369],
  [2238, 3, 330],
  [2567, 4, 314],
  [1200, 3, 299],
  [852, 2, 180],
  [1852, 4, 300],
  [1203, 3, 240],
  [2790, 4, 468],
  [3420, 4, 536],
];

export const PORTLAND_THETA1_OPT = Object.freeze({theta0: 71.27, theta1: 0.1345});
export const PORTLAND_THETA2_OPT = Object.freeze({theta0: 89.6, theta1: 0.1392, theta2: -8.738});

// Smooth Batch Gradient Descent trajectory in (theta0, theta1) space starting from (0, 0)
// Matches the classroom progression: Iter 0 (flat y=0) -> Iter 1 rapid lift -> Iter 2..4 -> Converged
export const PORTLAND_GD_PATH: readonly (readonly [t0: number, t1: number])[] = [
  [0.0, 0.0],
  [18.4, 0.104],
  [36.8, 0.146],
  [51.5, 0.1425],
  [61.8, 0.1382],
  [67.4, 0.1359],
  [70.1, 0.1349],
  [71.27, 0.1345],
];

/** Continuous piecewise-smooth interpolation along PORTLAND_GD_PATH for s in [0, PORTLAND_GD_PATH.length - 1]. */
export function portlandThetaAt(step: number): readonly [number, number] {
  const maxIdx = PORTLAND_GD_PATH.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, step));
  const i0 = Math.min(maxIdx - 1, Math.floor(clamped));
  const f = clamped - i0;
  const u = f * f * (3 - 2 * f);
  const [a0, a1] = PORTLAND_GD_PATH[i0];
  const [b0, b1] = PORTLAND_GD_PATH[i0 + 1];
  return [mix(a0, b0, u), mix(a1, b1, u)];
}

/** Normalized elliptical MSE contour around (71.27, 0.1345) for Portland 1-feature parameter space. */
export function portlandContour(
  level: number,
  segs = 72,
): readonly (readonly [t0: number, t1: number])[] {
  const {theta0: c0, theta1: c1} = PORTLAND_THETA1_OPT;
  // Strong negative correlation between intercept theta0 and slope theta1 (since mean area ~ 2000 > 0)
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    // Principal axes rotated in normalized parameter coordinates
    const u = level * 1.15 * ca;
    const v = level * 0.24 * sa;
    const d0 = 42 * (u * 0.88 - v * 0.47);
    const d1 = 0.052 * (-u * 0.47 - v * 0.88);
    pts.push([c0 + d0, c1 + d1]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 2. Scene #25: 3D Convex Quadratic Bowl & Horizontal Slicing Contours
// ---------------------------------------------------------------------------
const BOWL_PHI = 0.44;
const BOWL_CP = Math.cos(BOWL_PHI);
const BOWL_SP = Math.sin(BOWL_PHI);
const BOWL_L1 = 0.45; // softer axis -> elongated ellipse (rx_max = 1.90 <= 2.0)
const BOWL_L2 = 1.15; // steeper axis

export const BOWL_SLICE_LEVELS = [0.22, 0.46, 0.72, 1.0, 1.3, 1.62] as const;

export function bowlZ(u: number, v: number): number {
  const ur = u * BOWL_CP + v * BOWL_SP;
  const vr = -u * BOWL_SP + v * BOWL_CP;
  return BOWL_L1 * ur * ur + BOWL_L2 * vr * vr;
}

/** Exact 3D intersection ellipse at z = zLevel (projected at arbitrary zDraw). */
export function bowlEllipse3D(zLevel: number, zDraw = zLevel, segs = 72): Vec3[] {
  const rx = Math.sqrt(zLevel / BOWL_L1);
  const ry = Math.sqrt(zLevel / BOWL_L2);
  const pts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ur = rx * Math.cos(th);
    const vr = ry * Math.sin(th);
    const u = ur * BOWL_CP - vr * BOWL_SP;
    const v = ur * BOWL_SP + vr * BOWL_CP;
    pts.push([u, v, zDraw]);
  }
  return pts;
}

/** Point on bowl ellipse at parametric angle th. */
export function bowlEllipsePt3D(zLevel: number, th: number, zDraw = zLevel): Vec3 {
  const rx = Math.sqrt(zLevel / BOWL_L1);
  const ry = Math.sqrt(zLevel / BOWL_L2);
  const ur = rx * Math.cos(th);
  const vr = ry * Math.sin(th);
  return [ur * BOWL_CP - vr * BOWL_SP, ur * BOWL_SP + vr * BOWL_CP, zDraw];
}

// ---------------------------------------------------------------------------
// 3. Scene #26: Ma & Ng CS229 Notes §1.1 (p. 12) [0,50]x[0,50] Orthogonal Steepest Descent
//    Exact rotated convex quadratic centered at (25, 25), starting at (48, 30).
//    Exact line search guarantees EVERY step is mathematically 90.000° orthogonal to its contour!
// ---------------------------------------------------------------------------
const NOTES_C: readonly [number, number] = [25, 25];
const NOTES_PHI = 0.56;
const NOTES_CP = Math.cos(NOTES_PHI);
const NOTES_SP = Math.sin(NOTES_PHI);
const NOTES_L1 = 0.22;
const NOTES_L2 = 1.05;

// Symmetric positive-definite Hessian H = R^T diag(L1, L2) R
const H11 = NOTES_L1 * NOTES_CP * NOTES_CP + NOTES_L2 * NOTES_SP * NOTES_SP;
const H12 = (NOTES_L1 - NOTES_L2) * NOTES_CP * NOTES_SP;
const H22 = NOTES_L1 * NOTES_SP * NOTES_SP + NOTES_L2 * NOTES_CP * NOTES_CP;

export function notesJ(u: number, v: number): number {
  const du = u - NOTES_C[0];
  const dv = v - NOTES_C[1];
  return 0.5 * (H11 * du * du + 2 * H12 * du * dv + H22 * dv * dv);
}

export function notesGrad(u: number, v: number): readonly [number, number] {
  const du = u - NOTES_C[0];
  const dv = v - NOTES_C[1];
  return [H11 * du + H12 * dv, H12 * du + H22 * dv];
}

/** Exact steepest-descent trajectory from (48, 30) with exact line search (10 steps to center). */
export const NOTES_GD_TRAJ: readonly (readonly [number, number])[] = (() => {
  const pts: [number, number][] = [[48, 30]];
  let u = 48;
  let v = 30;
  for (let k = 0; k < 10; k++) {
    const [gu, gv] = notesGrad(u, v);
    const g2 = gu * gu + gv * gv;
    if (g2 < 1e-6) break;
    const gHg = H11 * gu * gu + 2 * H12 * gu * gv + H22 * gv * gv;
    const alphaOpt = g2 / gHg;
    u -= alphaOpt * gu;
    v -= alphaOpt * gv;
    pts.push([u, v]);
  }
  return pts;
})();

export const NOTES_CONTOUR_LEVELS = [2.5, 9, 20, 36, 58, 86, 120, 162, 212] as const;

export function notesContourPts(level: number, segs = 80): readonly (readonly [number, number])[] {
  const rx = Math.sqrt((2 * level) / NOTES_L1);
  const ry = Math.sqrt((2 * level) / NOTES_L2);
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ur = rx * Math.cos(th);
    const vr = ry * Math.sin(th);
    const u = NOTES_C[0] + (ur * NOTES_CP - vr * NOTES_SP);
    const v = NOTES_C[1] + (ur * NOTES_SP + vr * NOTES_CP);
    pts.push([u, v]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 4. Scene #29: Three Learning-Rate Trajectories on 1D/3D Quadratic J(w) = 0.5 * w^2
// ---------------------------------------------------------------------------
export function simulateAlpha1D(alpha: number, w0: number, steps: number): readonly number[] {
  const ws: number[] = [w0];
  let w = w0;
  for (let k = 0; k < steps; k++) {
    // Gradient of J(w) = 0.5 * w^2 is w; update w := w - alpha * w
    w = w * (1 - alpha);
    ws.push(w);
  }
  return ws;
}

export const ALPHA_SMALL_W = simulateAlpha1D(0.08, -1.28, 12);
export const ALPHA_RIGHT_W = simulateAlpha1D(0.42, -1.28, 10);
export const ALPHA_LARGE_W = simulateAlpha1D(2.26, -0.44, 6); // |1 - 2.26| = 1.26 -> bounces & explodes!

/** Continuous trajectory sample along a discrete 1D iterate sequence for smooth monotonic J(theta_k) plotting. */
export function sampleIterate(seq: readonly number[], t: number): readonly [w: number, j: number] {
  const maxI = seq.length - 1;
  const s = clamp(t) * maxI;
  const i0 = Math.min(maxI - 1, Math.floor(s));
  const f = s - i0;
  const u = f * f * (3 - 2 * f);
  const w0 = seq[i0];
  const w1 = seq[i0 + 1];
  return [mix(w0, w1, u), mix(0.5 * w0 * w0, 0.5 * w1 * w1, u)];
}

// ---------------------------------------------------------------------------
// 5. Scene #30: Deterministic Million-Scale Constellation Nodes (320 micro-stars)
// ---------------------------------------------------------------------------
export const MILLION_STARS: readonly (readonly [rx: number, ry: number, size: number, phase: number])[] = (() => {
  const out: [number, number, number, number][] = [];
  let seed = 229030;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < 320; i++) {
    const rx = rand();
    const ry = rand();
    const sz = 1.6 + rand() * 2.4;
    const ph = rand() * Math.PI * 2;
    out.push([rx, ry, sz, ph]);
  }
  return out;
})();
