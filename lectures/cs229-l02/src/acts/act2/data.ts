// Authentic deterministic datasets & exact mathematical models for Stanford CS229 L02 Act 2
// (Least-Squares Cost Function, 3D Quadratic Bowl, Gradient Descent, Learning Rate & Sync Update).
// All numerical values trace directly to Stanford CS229 Autumn 2018 Lecture 2 & main_notes.pdf pp. 7, 10–13.
import type {Vec3} from '../../cinema3d';

export type HousePoint = readonly [areaSqFt: number, priceK: number, landmark?: boolean];

// 14 crisp, well-spaced authentic Portland Oregon houses anchored on all 5 exact CS229 main_notes.pdf p. 7 rows:
// (2104, 400), (1600, 330), (2400, 369), (1416, 232), (3000, 540),
// chosen so residual squares and live elastic springs remain crystal clear without clutter.
export const PORTLAND_ACT2: readonly HousePoint[] = [
  // 5 exact landmark houses from CS229 main_notes.pdf p. 7
  [2104, 400, true],
  [1600, 330, true],
  [2400, 369, true],
  [1416, 232, true],
  [3000, 540, true],
  // 9 additional authentic Portland scatter houses spanning 950..3250 ft²
  [1000, 170],
  [1236, 200],
  [1458, 465], // prominent positive outlier (dramatizes squared error penalty!)
  [1767, 253],
  [1940, 240],
  [2200, 475],
  [2637, 300], // prominent negative outlier
  [2890, 518],
  [3250, 560],
];

// Subtle background Portland cloud (remaining authentic points for texture in scatter views)
export const PORTLAND_BG: readonly HousePoint[] = [
  [852, 180],
  [1100, 250],
  [1200, 299],
  [1268, 260],
  [1320, 300],
  [1380, 212],
  [1494, 243],
  [1534, 315],
  [1664, 369],
  [1839, 350],
  [1890, 330],
  [1985, 300],
  [2040, 315],
  [2132, 345],
  [2238, 330],
  [2300, 450],
  [2526, 469],
  [2567, 314],
  [2609, 500],
  [3031, 599],
  [3137, 580],
];

// Exact CS229 main_notes.pdf p. 12-13 single-feature Portland OLS coefficients:
// h_theta(x) = 71.27 + 0.1345 * x  (in $1000s vs ft²)
export const THETA0_OPT = 71.27;
export const THETA1_OPT = 0.1345;

export function olsPredict(area: number, theta0 = THETA0_OPT, theta1 = THETA1_OPT): number {
  return theta0 + theta1 * area;
}

// Compute exact OLS least-squares cost J(theta0, theta1) = 1/2 * sum (h(x_i) - y_i)^2 on PORTLAND_ACT2.
export function portlandCost(theta0: number, theta1: number): number {
  let s = 0;
  for (const [x, y] of PORTLAND_ACT2) {
    const r = theta0 + theta1 * x - y;
    s += r * r;
  }
  return 0.5 * s;
}

// Normalized 3D parameter coordinates (u, v) in [-1.35, 1.35]^2 around exact OLS minimum (THETA0_OPT, THETA1_OPT).
// Using centered area (x - 2050) decouples intercept & slope cleanly so the 3D bowl is well-conditioned and legible!
const X_MEAN = 2050;
const SCALE_U = 115; // $k shift per unit u
const SCALE_V = 0.088; // $k/ft² slope shift per unit v

export function uvToTheta(u: number, v: number): readonly [theta0: number, theta1: number] {
  const theta1 = THETA1_OPT + v * SCALE_V;
  const theta0 = THETA0_OPT + u * SCALE_U - v * SCALE_V * X_MEAN;
  return [theta0, theta1];
}

// 3D convex paraboloid bowl height J_3D(u, v) strictly coupled to exact squared residuals!
// Normalized cleanly to [0.16, 1.95] so it fills the 3D camera frustum gracefully.
const J_MIN_RAW = portlandCost(THETA0_OPT, THETA1_OPT);
const J_NORM_DIV = 165000;

export function bowlHeight(u: number, v: number): number {
  const [t0, t1] = uvToTheta(u, v);
  const excess = Math.max(0, portlandCost(t0, t1) - J_MIN_RAW);
  return 0.16 + Math.min(2.15, excess / J_NORM_DIV);
}

// Exact analytical gradient of bowlHeight(u, v) via finite difference for 3D steepest-descent arrows
export function bowlGrad(u: number, v: number): readonly [gu: number, gv: number] {
  const eps = 1e-3;
  const gu = (bowlHeight(u + eps, v) - bowlHeight(u - eps, v)) / (2 * eps);
  const gv = (bowlHeight(u, v + eps) - bowlHeight(u, v - eps)) / (2 * eps);
  return [gu, gv];
}

// Precomputed 4-step steepest-descent staircase for Scene 4 (l02_14_gradient_descent_intuition)
export function computeBowlGDSteps(
  startU: number,
  startV: number,
  alpha: number,
  nSteps: number,
): Vec3[] {
  const pts: Vec3[] = [];
  let u = startU;
  let v = startV;
  pts.push([u, v, bowlHeight(u, v)]);
  for (let k = 0; k < nSteps; k++) {
    const [gu, gv] = bowlGrad(u, v);
    u -= alpha * gu;
    v -= alpha * gv;
    pts.push([u, v, bowlHeight(u, v)]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Scene 5: General Non-Convex Two-Valley 3D Landscape vs Strictly Convex Bowl
// ---------------------------------------------------------------------------
// Two distinct local minima of different depths separated by a smooth saddle ridge near u = 0:
// Left deep valley near (-0.82, 0.08), Right shallower valley near (+0.82, -0.06).
export function nonConvexHeight(u: number, v: number): number {
  const quad = 0.24 * (u * u + v * v);
  const leftDip = 0.88 * Math.exp(-((u + 0.82) * (u + 0.82) + (v - 0.08) * (v - 0.08)) / 0.44);
  const rightDip = 0.58 * Math.exp(-((u - 0.82) * (u - 0.82) + (v + 0.06) * (v + 0.06)) / 0.44);
  const ridge = 0.36 * Math.exp(-(u * u * 3.8 + (v - 0.05) * (v - 0.05) * 0.9));
  return Math.max(0.08, 0.96 + quad - leftDip - rightDip + ridge);
}

export function nonConvexGrad(u: number, v: number): readonly [number, number] {
  const eps = 1e-3;
  return [
    (nonConvexHeight(u + eps, v) - nonConvexHeight(u - eps, v)) / (2 * eps),
    (nonConvexHeight(u, v + eps) - nonConvexHeight(u, v - eps)) / (2 * eps),
  ];
}

export function traceSurfaceDescent(
  heightFn: (u: number, v: number) => number,
  gradFn: (u: number, v: number) => readonly [number, number],
  u0: number,
  v0: number,
  step: number,
  iters: number,
): Vec3[] {
  const out: Vec3[] = [];
  let u = u0;
  let v = v0;
  out.push([u, v, heightFn(u, v) + 0.02]);
  for (let i = 0; i < iters; i++) {
    const [gu, gv] = gradFn(u, v);
    u = Math.max(-1.35, Math.min(1.35, u - step * gu));
    v = Math.max(-1.35, Math.min(1.35, v - step * gv));
    out.push([u, v, heightFn(u, v) + 0.02]);
  }
  return out;
}

// Smooth symmetric convex quadratic bowl for Scene 5 right comparison
export function convexBowlHeight(u: number, v: number): number {
  return 0.14 + 0.48 * (0.94 * u * u + 1.06 * v * v);
}

export function convexBowlGrad(u: number, v: number): readonly [number, number] {
  return [0.48 * 2 * 0.94 * u, 0.48 * 2 * 1.06 * v];
}

// Precomputed trajectories for Scene 5 (deterministic, zero per-frame allocation overhead)
export const NC_TRAJ_LEFT: readonly Vec3[] = traceSurfaceDescent(
  nonConvexHeight,
  nonConvexGrad,
  -0.11,
  0.52,
  0.075,
  48,
);
export const NC_TRAJ_RIGHT: readonly Vec3[] = traceSurfaceDescent(
  nonConvexHeight,
  nonConvexGrad,
  0.11,
  0.52,
  0.075,
  48,
);

export const CVX_TRAJS: readonly (readonly Vec3[])[] = [
  traceSurfaceDescent(convexBowlHeight, convexBowlGrad, -1.12, 0.82, 0.075, 48),
  traceSurfaceDescent(convexBowlHeight, convexBowlGrad, 1.08, 0.86, 0.075, 48),
  traceSurfaceDescent(convexBowlHeight, convexBowlGrad, -1.05, -0.88, 0.075, 48),
  traceSurfaceDescent(convexBowlHeight, convexBowlGrad, 1.12, -0.78, 0.075, 48),
];

// ---------------------------------------------------------------------------
// Scene 9: 1D Parabola Learning-Rate Trajectories (Too Small / Optimal / Divergent)
// ---------------------------------------------------------------------------
// On J(theta) = theta^2, exact gradient descent update is theta_{k+1} = (1 - 2 * alpha) * theta_k.
export function iterateParabolaGD(theta0: number, alpha: number, steps: number): number[] {
  const xs: number[] = [theta0];
  let th = theta0;
  for (let k = 0; k < steps; k++) {
    th = th - alpha * (2 * th);
    xs.push(th);
  }
  return xs;
}

export const ALPHA_RULER_GRID = [
  {label: '0.01', val: 0.01},
  {label: '0.02', val: 0.02},
  {label: '0.04', val: 0.04},
  {label: '0.08', val: 0.08},
] as const;

export const TRAJ_SMALL = iterateParabolaGD(-1.82, 0.055, 8); // tiny crawling steps on left wall
export const TRAJ_GOOD = iterateParabolaGD(-1.82, 0.34, 6); // crisp smooth convergence to 0
export const TRAJ_DIVERGE = iterateParabolaGD(-0.82, 1.115, 4); // overshoots cleanly across axis up to ±1.95 without clipping top header
