// Deterministic mathematical datasets & smooth probability helpers for CS229 L03 Act 2.
import {mix} from '../../stage';

// ---------------------------------------------------------------------------
// 1. Portland housing dataset for Generative Noise Model (Scene 12)
// ---------------------------------------------------------------------------

export type HouseSample = {
  readonly x: number; // Living area (sq ft)
  readonly yLine: number; // Deterministic linear base theta^T x ($1000s)
  readonly eps: number; // Stochastic error epsilon^(i) ($1000s)
  readonly y: number; // Observed price y^(i) = yLine + eps ($1000s)
};

export const HOUSE_SLOPE = 0.138;
export const HOUSE_INTERCEPT = 74;

const RAW_HOUSES: readonly [number, number][] = [
  [1080, -34],
  [1260, 42],
  [1450, -48],
  [1640, 56],
  [1890, 68], // Hero spotlight house (idx 4)
  [2080, -52],
  [2290, 36],
  [2540, -64],
  [2810, 48],
];

export const PORTLAND_HOUSES: readonly HouseSample[] = RAW_HOUSES.map(([x, eps]) => {
  const yLine = HOUSE_INTERCEPT + HOUSE_SLOPE * x;
  return {x, yLine, eps, y: yLine + eps};
});

export const HERO_HOUSE_IDX = 4;

// ---------------------------------------------------------------------------
// 2. Gaussian & Standardized Irwin-Hall Convolution PDFs for CLT (Scene 13)
// ---------------------------------------------------------------------------

export function gaussianPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (Math.sqrt(2 * Math.PI) * sigma);
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function binom(n: number, k: number): number {
  return factorial(n) / (factorial(k) * factorial(n - k));
}

/**
 * Exact standardized Irwin-Hall PDF of the sum of `n` IID Uniform[-a, a] variables
 * scaled to mean 0 and variance 1 (so as n grows, it converges directly to N(0, 1)).
 */
export function irwinHallStdPdf(z: number, n: number): number {
  const scale = Math.sqrt(n / 12);
  const u = z * scale + 0.5 * n;
  if (u <= 0 || u >= n) return 0;
  let sum = 0;
  const kMax = Math.floor(u);
  for (let k = 0; k <= kMax; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    sum += sign * binom(n, k) * Math.pow(u - k, n - 1);
  }
  return (scale * sum) / factorial(n - 1);
}

/** Smooth continuous interpolation across integer convolution stages n in [1, 5]. */
export function cltMorphPdf(z: number, stage: number): number {
  const clamped = Math.max(1, Math.min(5, stage));
  const lo = Math.floor(clamped);
  const hi = Math.min(5, lo + 1);
  const frac = clamped - lo;
  if (lo === hi) return irwinHallStdPdf(z, lo);
  return mix(irwinHallStdPdf(z, lo), irwinHallStdPdf(z, hi), frac);
}

export const CLT_FACTORS: readonly {readonly label: string; readonly cue: string}[] = [
  {label: 'Mood', cue: 'mood'},
  {label: 'District', cue: 'school'},
  {label: 'Weather', cue: 'weather'},
  {label: 'Transit', cue: 'traffic'},
];

// ---------------------------------------------------------------------------
// 3. 3D Gaussian Probability Tube Samples (Scene 14)
// ---------------------------------------------------------------------------

export const TUBE_SLOPE = 0.56;
export const TUBE_SIGMA = 0.34;
export const TUBE_PEAK = 1.16;

export type TubeSliceSample = {
  readonly x: number;
  readonly eps: number;
};

export const TUBE_SAMPLES: readonly TubeSliceSample[] = [
  {x: -1.05, eps: 0.24},
  {x: -0.35, eps: -0.28},
  {x: 0.35, eps: 0.16},
  {x: 1.05, eps: -0.20},
];

export function tubeDensity(eps: number): number {
  return TUBE_PEAK * Math.exp(-(eps * eps) / (2 * TUBE_SIGMA * TUBE_SIGMA));
}

// ---------------------------------------------------------------------------
// 4. Shared Joint Density Surface f(y, theta) for Scene 16
// ---------------------------------------------------------------------------

export const SLICE_THETA0 = -0.32;
export const SLICE_Y0 = 0.38;
export const SLICE_SIGMA = 0.46;

export function jointSurface(y: number, th: number): number {
  const d = y - th;
  return 1.12 * Math.exp(-(d * d) / (2 * SLICE_SIGMA * SLICE_SIGMA));
}

// ---------------------------------------------------------------------------
// 5. Likelihood L(theta) vs Log-Likelihood ell(theta) (Scenes 17, 19, 20)
// ---------------------------------------------------------------------------

export const THETA_STAR = 2.2;

/** Sharp, spiky likelihood L(theta) normalized cleanly for visual range [0, 1]. */
export function sharpLikelihood(theta: number): number {
  const d = theta - THETA_STAR;
  return Math.exp(-3.4 * d * d);
}

/** Smooth quadratic log-likelihood ell(theta) matching -1/(2*sigma^2) * RSS + const. */
export function logLikelihoodCurve(theta: number, sigma2: number, m = 8): number {
  const d = theta - THETA_STAR;
  const constTerm = -0.5 * m * Math.log(2 * Math.PI * sigma2);
  const quadTerm = -(0.5 * 14.0 * d * d) / sigma2;
  return constTerm + quadTerm;
}

/** Least squares objective J(theta) = 1/2 * RSS(theta) >= 0. */
export function leastSquaresCost(theta: number): number {
  const d = theta - THETA_STAR;
  return 0.5 * 14.0 * d * d;
}
