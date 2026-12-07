// Mathematical data and pure helper functions for Stanford CS229 L05 Act 4 (GDA -> Logistic Sigmoid,
// One-Way Implication, Exponential Family Funnel, Efficiency vs Robustness, and Discrete Transition).
import type {Vec3} from '../../cinema3d';
import type {Point} from '../../stage';

// ---------------------------------------------------------------------------
// 1. 1D Twin Equal-Variance Gaussians & Exact Logistic Posterior (#31, #32, #34)
// ---------------------------------------------------------------------------

export const MU0_1D = -1.45;
export const MU1_1D = 1.45;
export const SIGMA_1D = 1.05;
export const PHI_BALANCED = 0.5;

export function gauss1D(x: number, mu: number, sigma = SIGMA_1D): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function posterior1D(x: number, mu0 = MU0_1D, mu1 = MU1_1D, sigma = SIGMA_1D, phi = PHI_BALANCED): number {
  const p1 = gauss1D(x, mu1, sigma) * phi;
  const p0 = gauss1D(x, mu0, sigma) * (1 - phi);
  return p1 / (p1 + p0 + 1e-12);
}

// Deterministic representative 1D samples clustered around MU0_1D and MU1_1D
export const NEG_SAMPLES_1D: readonly number[] = [
  -3.35, -2.72, -2.28, -1.96, -1.62, -1.35, -1.04, -0.68, -0.25,
];
export const POS_SAMPLES_1D: readonly number[] = [
  0.28, 0.72, 1.08, 1.38, 1.66, 1.98, 2.34, 2.76, 3.32,
];

// Dense 1D S-curve scatter points for Q#2 (#34)
export const SCATTER_XS_Q2: readonly number[] = Array.from({length: 25}, (_, i) => -3.9 + (7.8 * i) / 24);

// 2D opening echo samples for #31 Phase 1 (GDA vs Logistic both yield linear boundary)
export const ECHO_NEG_2D: readonly Point[] = [
  [-1.7, -1.1], [-1.3, -0.4], [-0.9, -1.4], [-1.5, 0.2], [-0.5, -0.8],
  [-1.1, -0.9], [-0.6, -1.6], [-1.8, -0.5], [-0.8, -0.2],
];
export const ECHO_POS_2D: readonly Point[] = [
  [1.6, 1.1], [1.2, 0.5], [0.9, 1.4], [1.5, -0.1], [0.5, 0.9],
  [1.1, 0.9], [0.7, 1.6], [1.8, 0.6], [0.8, 0.2],
];

// ---------------------------------------------------------------------------
// 2. 3D Twin Shared-Covariance Gaussian Bells & Sigmoid Cliff (#33, #35)
// ---------------------------------------------------------------------------

// Shared covariance Sigma = [[0.92, 0.30], [0.30, 0.92]]
const SXX = 0.92;
const SXY = 0.30;
const DET = SXX * SXX - SXY * SXY; // 0.7564
const INV_XX = SXX / DET;
const INV_XY = -SXY / DET;

export const MU0_2D: readonly [number, number] = [-1.18, -0.58];
export const MU1_2D: readonly [number, number] = [1.18, 0.58];

// Exact linear weight w = Sigma^{-1} (mu1 - mu0) for exact GDA posterior!
export const W_EXACT_X = INV_XX * (MU1_2D[0] - MU0_2D[0]) + INV_XY * (MU1_2D[1] - MU0_2D[1]);
export const W_EXACT_Y = INV_XY * (MU1_2D[0] - MU0_2D[0]) + INV_XX * (MU1_2D[1] - MU0_2D[1]);

export function gauss2DShared(x: number, y: number, mu: readonly [number, number], height = 1.38): number {
  const dx = x - mu[0];
  const dy = y - mu[1];
  const q = dx * dx * INV_XX + 2 * dx * dy * INV_XY + dy * dy * INV_XX;
  return height * Math.exp(-0.5 * q);
}

export function sigmoid2DExact(x: number, y: number, height = 1.42): number {
  const z = W_EXACT_X * x + W_EXACT_Y * y;
  return height / (1 + Math.exp(-z));
}

// Unit vector along the 0.5 seam (orthogonal to W_EXACT)
const W_NORM = Math.hypot(W_EXACT_X, W_EXACT_Y);
export const SEAM_DIR: readonly [number, number] = [-W_EXACT_Y / W_NORM, W_EXACT_X / W_NORM];
export const NORMAL_DIR: readonly [number, number] = [W_EXACT_X / W_NORM, W_EXACT_Y / W_NORM];

export function seamLine3D(zHeight = 0.015, span = 2.45, steps = 32): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = -span + (2 * span * i) / steps;
    pts.push([SEAM_DIR[0] * s, SEAM_DIR[1] * s, zHeight]);
  }
  return pts;
}

export function valleySeamCurve3D(bellHeight = 1.38, span = 2.35, steps = 36): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = -span + (2 * span * i) / steps;
    const x = SEAM_DIR[0] * s;
    const y = SEAM_DIR[1] * s;
    pts.push([x, y, gauss2DShared(x, y, MU0_2D, bellHeight) + 0.025]);
  }
  return pts;
}

export function cliffSeamCurve3D(cliffHeight = 1.42, span = 2.35, steps = 32): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = -span + (2 * span * i) / steps;
    pts.push([SEAM_DIR[0] * s, SEAM_DIR[1] * s, cliffHeight * 0.5 + 0.02]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 3. Poisson PMF & Exponential Family Curves (#37, #38)
// ---------------------------------------------------------------------------

function factorial(k: number): number {
  let res = 1;
  for (let i = 2; i <= k; i++) res *= i;
  return res;
}

export function poissonPMF(k: number, lambda: number): number {
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

export const POISSON_KS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const POISSON_LAM0 = 1.7;
export const POISSON_LAM1 = 5.1;

// Skewed Gamma-like exponential family density for visual contrast in #37
export function gammaLike(x: number, k: number, theta: number): number {
  if (x <= 0.02) return 0;
  return Math.pow(x, k - 1) * Math.exp(-x / theta) / (Math.pow(theta, k) * (k === 2 ? 1 : 2));
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

// ---------------------------------------------------------------------------
// 4. Learning Curves: Efficiency vs Robustness (#38, #39)
// ---------------------------------------------------------------------------

// x in log10(m) domain [1.2, 3.6] (~16 to 4000 samples) for #38
export function errGdaTrueGauss(logM: number): number {
  const m = Math.pow(10, logM);
  return 0.075 + 0.29 / Math.pow(m / 12, 0.72);
}

export function errLogTrueGauss(logM: number): number {
  const m = Math.pow(10, logM);
  return 0.075 + 0.44 / Math.pow(m / 18, 0.58);
}

export function errGdaSkewedPoisson(logM: number): number {
  const m = Math.pow(10, logM);
  // Misspecified floor stalls permanently around 0.245!
  return 0.245 + 0.14 / Math.pow(m / 14, 0.78);
}

export function errLogSkewedPoisson(logM: number): number {
  const m = Math.pow(10, logM);
  // Weak assumption converges smoothly down to true optimal ~0.082!
  return 0.082 + 0.45 / Math.pow(m / 18, 0.56);
}

// #39 Accuracy across huge log10(m) scale [1.0, 6.1] (10 to 1,000,000+ examples)
export function accGdaLogScale(logM: number): number {
  // High small-data efficiency (50-100 samples), saturates early due to parametric bias
  return 0.68 + 0.195 * (1 - Math.exp(-(logM - 0.85) * 1.15));
}

export function accLogLogScale(logM: number): number {
  // Starts lower at 50-100, overtakes around 10^3.4 (~2,500), climbs to ~0.965 at 1,000,000
  return 0.55 + 0.425 * (1 - Math.exp(-(logM - 0.9) * 0.68));
}

// ---------------------------------------------------------------------------
// 5. Scene #40 Discrete Email Vocabulary Vector (Zero placeholder lines!)
// ---------------------------------------------------------------------------

export const EMAIL_VOCAB_TOKENS: readonly {word: string; bit: 0 | 1}[] = [
  {word: 'a', bit: 1},
  {word: 'buy', bit: 1},
  {word: 'discount', bit: 1},
  {word: 'lecture', bit: 0},
  {word: 'offer', bit: 1},
  {word: 'schedule', bit: 0},
  {word: 'urgent', bit: 1},
  {word: 'zymurgy', bit: 0},
];

export const CONTINUOUS_SAMPLE_VEC: readonly number[] = [2.14, -0.83, 1.56, 0.42, -1.29];
