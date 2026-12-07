// Deterministic mathematical models & trajectories for Stanford CS229 L03 · Act 5 (l03_41..l03_50).
// 100% aligned with CS229 Lecture 3 & main_notes.pdf §2.1 (Logistic Regression Gradient Ascent & Newton Bridge).
import type {Vec3} from '../../cinema3d';

export function sigmoid(z: number): number {
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

export function sigmoidDeriv(z: number): number {
  const g = sigmoid(z);
  return g * (1 - g);
}

// ---------------------------------------------------------------------------
// 1. Binary classification dataset (m = 10 points + far-right outlier for L03 linear failure contrast)
// ---------------------------------------------------------------------------
export type BinarySample = readonly [x: number, y: 0 | 1];

export const CLASSIFICATION_CORE: readonly BinarySample[] = [
  [1.1, 0],
  [1.9, 0],
  [2.7, 0],
  [3.4, 0],
  [4.1, 0],
  [5.4, 1], // hero single example in s01 (x, y = 1)
  [6.1, 1],
  [6.9, 1],
  [7.6, 1],
];

export const CLASSIFICATION_WITH_OUTLIER: readonly BinarySample[] = [
  ...CLASSIFICATION_CORE,
  [11.4, 1], // far-right malignant outlier that tilts linear regression badly
];

// Clean logistic fit on CLASSIFICATION_WITH_OUTLIER: decision boundary near x = 4.75
export const LOGISTIC_W0 = -5.7;
export const LOGISTIC_W1 = 1.2;

export function logisticPred(x: number): number {
  return sigmoid(LOGISTIC_W0 + LOGISTIC_W1 * x);
}

// Linear OLS fit tilted by the far-right outlier (crosses y = 0.5 too late around x = 6.3, shoots <0 and >1)
export function linearFailedFit(x: number): number {
  return -0.09 + 0.095 * x;
}

// Single-example 1D log-likelihood slice ell(theta_j) = y log g(x*theta_j + b) + (1-y) log(1 - g(x*theta_j + b))
// For hero example (x = 1.4, y = 1), concave rising curve; or paired two-point concave hump for clear summit intuition.
export function concaveLogLik1D(th: number): number {
  // Concave log-likelihood over a tiny 2-class balanced pair (x=-1, y=0) and (x=+1.2, y=1) shifted to summit at th = 0.65
  const z1 = 1.4 * (th - 0.65);
  const z2 = -1.1 * (th - 0.65);
  return Math.log(sigmoid(z1 + 1.2)) + Math.log(1 - sigmoid(z2 - 1.2)) + 1.55;
}

export function concaveLogLik1DSlope(th: number): number {
  const h = 1e-4;
  return (concaveLogLik1D(th + h) - concaveLogLik1D(th - h)) / (2 * h);
}

// ---------------------------------------------------------------------------
// 2. 3D Concave Log-Likelihood Hill for s05 (Batch Gradient Ascent cinema3d.ts preview)
// ---------------------------------------------------------------------------
export const HILL_PEAK: readonly [number, number] = [0.22, 0.18];

export function hillHeight(u: number, v: number): number {
  const du = u - HILL_PEAK[0];
  const dv = v - HILL_PEAK[1];
  // Strictly concave smooth dome modeling regularized logistic log-likelihood ell(theta_0, theta_1)
  const q = 0.48 * du * du + 0.18 * du * dv + 0.68 * dv * dv;
  return 1.85 - 0.72 * Math.log(1 + 2.2 * q);
}

export function hillGrad(u: number, v: number): readonly [number, number] {
  const h = 1e-4;
  return [
    (hillHeight(u + h, v) - hillHeight(u - h, v)) / (2 * h),
    (hillHeight(u, v + h) - hillHeight(u, v - h)) / (2 * h),
  ];
}

export const HILL_GA_TRAJ_3D: readonly Vec3[] = (() => {
  const pts: Vec3[] = [];
  let u = -1.55;
  let v = -1.42;
  const alpha = 0.34;
  for (let i = 0; i <= 26; i++) {
    pts.push([u, v, hillHeight(u, v) + 0.045]);
    const [gu, gv] = hillGrad(u, v);
    u += alpha * gu;
    v += alpha * gv;
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// 3. Narrow-Valley Concave Contour Arena for s10 (Gradient Ascent ~1000 baby steps vs Newton ~10 leaps)
// ---------------------------------------------------------------------------
// Rotated elongated concave quadratic approximation of ell(theta_0, theta_1) near summit (0, 0)
// Eigenvalues lambda_1 = 0.14 (shallow ridge), lambda_2 = 1.65 (steep wall) -> condition number ~11.8
const VALLEY_ANG = -0.44; // -25.2 deg tilt
const COS_V = Math.cos(VALLEY_ANG);
const SIN_V = Math.sin(VALLEY_ANG);
const LAM_1 = 0.14;
const LAM_2 = 1.65;

export function valleyLoss(x: number, y: number): number {
  const u = x * COS_V + y * SIN_V;
  const v = -x * SIN_V + y * COS_V;
  return 0.5 * (LAM_1 * u * u + LAM_2 * v * v);
}

export function valleyAscentGrad(x: number, y: number): readonly [number, number] {
  // Gradient of concave ell = -valleyLoss
  const u = x * COS_V + y * SIN_V;
  const v = -x * SIN_V + y * COS_V;
  const gu = -LAM_1 * u;
  const gv = -LAM_2 * v;
  return [gu * COS_V - gv * SIN_V, gu * SIN_V + gv * COS_V];
}

export function valleyContourRing(level: number, segs = 96): readonly (readonly [number, number])[] {
  const a = Math.sqrt((2 * level) / LAM_1);
  const b = Math.sqrt((2 * level) / LAM_2);
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const u = a * Math.cos(th);
    const v = b * Math.sin(th);
    pts.push([u * COS_V - v * SIN_V, u * SIN_V + v * COS_V]);
  }
  return pts;
}

export const VALLEY_LEVELS = [0.08, 0.28, 0.62, 1.15, 1.88] as const;

// Steep zigzagging first-order Gradient Ascent path (38 crisp visible steps showing classic ridge oscillation)
export const VALLEY_GA_STEPS: readonly (readonly [number, number])[] = (() => {
  const pts: [number, number][] = [];
  let x = -3.85;
  let y = 1.55;
  const alpha = 1.075; // slightly below 2 / LAM_2 = 1.21 -> crisp classic narrow-valley zigzag!
  for (let i = 0; i <= 38; i++) {
    pts.push([x, y]);
    const [gx, gy] = valleyAscentGrad(x, y);
    x += alpha * gx;
    y += alpha * gy;
  }
  return pts;
})();

// Second-order Newton's method: uses curvature (Hessian inverse) to leap directly across the ridge in 4 dramatic arcs
// (modeling non-quadratic logistic log-likelihood where Newton takes ~4-10 big steps to machine precision)
export const VALLEY_NEWTON_STEPS: readonly (readonly [number, number])[] = [
  [-3.85, 1.55],
  [-1.52, 0.42],
  [-0.36, 0.08],
  [-0.05, 0.01],
  [0.0, 0.0],
];

// ---------------------------------------------------------------------------
// 4. Sigmoid training snapshots for s09 iterative optimization illustration
// ---------------------------------------------------------------------------
export const ITERATIVE_SIGMOID_SLOPES = [0.22, 0.48, 0.85, 1.35] as const;
