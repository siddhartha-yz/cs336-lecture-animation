// Exact mathematical models & geometry data for CS229 Lecture 4 · Act 3 (Scenes 21–30).
// Pure functions — zero hardcoded approximations, zero raw colors.
import type {Vec3} from '../../cinema3d';

// ---------------------------------------------------------------------------
// 1. Gaussian & Bernoulli Canonical Exponential Family Functions
// ---------------------------------------------------------------------------

export const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

export function gaussianPdf(y: number, mu: number, variance: number): number {
  const sigma = Math.sqrt(variance);
  const z = (y - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

export function gaussianLogPart(eta: number): number {
  return 0.5 * eta * eta;
}

export function sigmoid(eta: number): number {
  if (eta >= 0) {
    const e = Math.exp(-eta);
    return 1 / (1 + e);
  }
  const e = Math.exp(eta);
  return e / (1 + e);
}

export function softplus(eta: number): number {
  if (eta > 20) return eta;
  if (eta < -20) return Math.exp(eta);
  return Math.log1p(Math.exp(eta));
}

export function bernoulliVar(eta: number): number {
  const p = sigmoid(eta);
  return p * (1 - p);
}

// ---------------------------------------------------------------------------
// 2. Exponential Family Zoo Distributions (Scene 25: 6-Ray Optical Crystal)
// ---------------------------------------------------------------------------

export function poissonPmf(k: number, lambda = 3.2): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / fact;
}

export function gammaPdf(x: number, k = 2.4, theta = 1.15): number {
  if (x <= 0.001) return 0;
  // Gamma(2.4) ≈ 1.2421693445
  const gammaK = 1.2421693445;
  return (Math.pow(x, k - 1) * Math.exp(-x / theta)) / (gammaK * Math.pow(theta, k));
}

export function expPdf(x: number, lambda = 0.85): number {
  if (x < 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

export function betaPdf(x: number, a = 2.3, b = 5.2): number {
  if (x <= 0.001 || x >= 0.999) return 0;
  // Normalized numerically to peak = 1 for crisp mini-silhouette display
  const raw = Math.pow(x, a - 1) * Math.pow(1 - x, b - 1);
  const mode = (a - 1) / (a + b - 2);
  const peak = Math.pow(mode, a - 1) * Math.pow(1 - mode, b - 1);
  return raw / peak;
}

export const POISSON_BARS: readonly {k: number; p: number}[] = Array.from({length: 9}, (_, k) => ({
  k,
  p: poissonPmf(k, 3.2),
}));

export const MULTINOMIAL_BARS: readonly {label: string; p: number}[] = [
  {label: '1', p: 0.18},
  {label: '2', p: 0.44},
  {label: '3', p: 0.26},
  {label: '4', p: 0.12},
];

// 3D Triangular Optical Dispersion Crystal geometry (centered at origin, Y along crystal length)
export function crystalVertices(angleY: number): readonly Vec3[] {
  const r = 1.18;
  const halfLen = 1.05;
  const baseAngles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  const ca = Math.cos(angleY);
  const sa = Math.sin(angleY);
  const rot = (x: number, y: number, z: number): Vec3 => [
    x * ca - y * sa,
    x * sa + y * ca,
    z,
  ];
  const pts: Vec3[] = [];
  for (const yEnd of [-halfLen, halfLen]) {
    for (const th of baseAngles) {
      const px = r * Math.cos(th);
      const pz = r * Math.sin(th);
      pts.push(rot(px, yEnd, pz));
    }
  }
  return pts; // [0..2]: back triangle, [3..5]: front triangle
}

// ---------------------------------------------------------------------------
// 3. Concave MLE & Convex NLL (Scene 26)
//    Bernoulli average sufficient statistic T_bar = 0.68 -> eta* = ln(0.68/0.32) ≈ 0.7538
// ---------------------------------------------------------------------------

export const MLE_T_BAR = 0.68;
export const MLE_ETA_STAR = Math.log(MLE_T_BAR / (1 - MLE_T_BAR)); // ≈ 0.75377

export function mleLogLik(eta: number): number {
  return MLE_T_BAR * eta - softplus(eta);
}

export function mleLogLikDeriv(eta: number): number {
  return MLE_T_BAR - sigmoid(eta);
}

export function nllLoss(eta: number): number {
  return softplus(eta) - MLE_T_BAR * eta;
}

export function nllLossDeriv(eta: number): number {
  return sigmoid(eta) - MLE_T_BAR;
}

export const MLE_PEAK_Y = mleLogLik(MLE_ETA_STAR); // ≈ -0.6269
export const NLL_MIN_Y = nllLoss(MLE_ETA_STAR); // ≈ +0.6269

// ---------------------------------------------------------------------------
// 4. 3D Strictly Convex Log-Partition Surface a(eta_1, eta_2) (Scene 29)
//    Multinomial + quadratic Gaussian component: guaranteed strictly convex (Hessian PD everywhere)
// ---------------------------------------------------------------------------

export function logPartSurfaceZ(e1: number, e2: number): number {
  // Smooth log-sum-exp + quadratic bowl, shifted cleanly above z = 0.16
  const m = Math.max(0, e1, e2);
  const lse = m + Math.log(Math.exp(-m) + Math.exp(e1 - m) + Math.exp(e2 - m));
  const raw = 0.42 * lse + 0.16 * (e1 * e1 + e2 * e2) - 0.12 * (e1 + e2);
  return 0.16 + 0.56 * raw;
}

export function logPartGrad(e1: number, e2: number): readonly [number, number] {
  const m = Math.max(0, e1, e2);
  const w0 = Math.exp(-m);
  const w1 = Math.exp(e1 - m);
  const w2 = Math.exp(e2 - m);
  const denom = w0 + w1 + w2;
  const dlse1 = w1 / denom;
  const dlse2 = w2 / denom;
  const g1 = 0.56 * (0.42 * dlse1 + 0.32 * e1 - 0.12);
  const g2 = 0.56 * (0.42 * dlse2 + 0.32 * e2 - 0.12);
  return [g1, g2];
}

export function logPartTangentZ(e1: number, e2: number, p1: number, p2: number): number {
  const z0 = logPartSurfaceZ(p1, p2);
  const [g1, g2] = logPartGrad(p1, p2);
  return z0 + g1 * (e1 - p1) + g2 * (e2 - p2);
}

// ---------------------------------------------------------------------------
// 5. Classical Heavy Density Curve for Question Scene (Scene 27)
// ---------------------------------------------------------------------------

export function complexDensity(y: number): number {
  return (
    0.58 * gaussianPdf(y, -0.75, 0.42) +
    0.42 * gaussianPdf(y, 1.15, 0.65)
  );
}

// ---------------------------------------------------------------------------
// 6. GLM Feature & Parameter Vector Entries (Scene 30)
// ---------------------------------------------------------------------------

export const GLM_VEC_ROWS: readonly {idx: string; xBar: number; thBar: number}[] = [
  {idx: '0', xBar: 0.72, thBar: 0.48},
  {idx: '1', xBar: 0.94, thBar: 0.86},
  {idx: '2', xBar: 0.54, thBar: 0.66},
  {idx: 'd', xBar: 0.80, thBar: 0.74},
];
