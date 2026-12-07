// Deterministic mathematical data & analytical functions for CS229 L04 Act 4 (GLM).
// Zero random calls, zero raw ASCII math strings, 100% reproducible 60fps geometry.
import {clamp, mix} from '../../stage';
import type {Point} from '../../stage';

/** Exact sigmoid activation function. */
export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** Exact Poisson probability mass function P(Y = k; lambda). */
export function poissonPMF(k: number, lambda: number): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / fact;
}

/** Scene 31: Real store/website feature rows (promo, ads, weather, weekday). */
export type StoreFeature = {
  readonly zh: string;
  readonly en: string;
  readonly val: string;
  readonly fill: number; // 0..1 normalized visual bar length
};

export const STORE_FEATURES: readonly StoreFeature[] = [
  {zh: '促销活动', en: 'Promo', val: '1.0', fill: 0.86},
  {zh: '广告投放', en: 'Ads', val: '4.2k', fill: 0.72},
  {zh: '天气温度', en: 'Temp', val: '22°C', fill: 0.64},
  {zh: '星期几', en: 'Day', val: '6', fill: 0.78},
];

export const POISSON_LAMBDA = 3.4;
export const POISSON_COUNTS: readonly {readonly k: number; readonly p: number}[] = Array.from(
  {length: 10},
  (_, k) => ({k, p: poissonPMF(k, POISSON_LAMBDA)}),
);

/** Scene 38: Elliptical concave log-likelihood trajectories (Batch GA vs Newton). */
export const OPT_CENTER: Point = [520, 415];

// 13 gentle zigzagging first-order batch gradient ascent steps toward OPT_CENTER
export const BATCH_GA_TRAJ: readonly Point[] = [
  [210, 565],
  [252, 488],
  [288, 526],
  [325, 456],
  [358, 490],
  [392, 438],
  [418, 464],
  [446, 426],
  [468, 444],
  [488, 420],
  [502, 430],
  [512, 417],
  [520, 415],
];

// 3 bold second-order Newton leaps straight to OPT_CENTER
export const NEWTON_TRAJ: readonly Point[] = [
  [210, 565],
  [386, 468],
  [496, 424],
  [520, 415],
];

/** Sample a continuous piecewise-linear 2D path at progress u in [0, 1]. */
export function prefixPath2D(pts: readonly Point[], u: number): Point[] {
  const t = clamp(u);
  if (pts.length === 0) return [];
  if (t <= 0) return [pts[0]];
  const segs = pts.length - 1;
  const scaled = t * segs;
  const idx = Math.min(segs - 1, Math.floor(scaled));
  const frac = scaled - idx;
  const out: Point[] = [];
  for (let i = 0; i <= idx; i++) out.push(pts[i]);
  const a = pts[idx];
  const b = pts[idx + 1];
  out.push([mix(a[0], b[0], frac), mix(a[1], b[1], frac)]);
  return out;
}

/** Scene 39: 3D Gaussian GLM regression ridge parameters & deterministic samples. */
export const GAUSS_TRUE_SLOPE = 0.46;
export const GAUSS_TRUE_INTERCEPT = 0.12;
export const GAUSS_VISUAL_SIGMA = 0.52; // represents unit variance sigma^2 = 1 cleanly inside [-2.75, 2.75] x [-1.8, 1.8]

export function gaussMeanY(x: number, slope = GAUSS_TRUE_SLOPE, intercept = GAUSS_TRUE_INTERCEPT): number {
  return slope * x + intercept;
}

export function gaussDensityZ(
  x: number,
  y: number,
  slope = GAUSS_TRUE_SLOPE,
  intercept = GAUSS_TRUE_INTERCEPT,
): number {
  const dy = (y - gaussMeanY(x, slope, intercept)) / GAUSS_VISUAL_SIGMA;
  return 1.32 * Math.exp(-0.5 * dy * dy);
}

export type GaussSample3D = {
  readonly x: number;
  readonly y: number;
  readonly delay: number; // 0..1 stagger across sampleDrop window
};

// 16 deterministic samples distributed around y = 0.46*x + 0.12 with unit-variance spread
export const GAUSS_SAMPLES_3D: readonly GaussSample3D[] = [
  {x: -2.35, y: -1.24, delay: 0.00},
  {x: -2.02, y: -0.44, delay: 0.06},
  {x: -1.68, y: -0.96, delay: 0.12},
  {x: -1.35, y: -0.18, delay: 0.18},
  {x: -1.04, y: -0.68, delay: 0.24},
  {x: -0.72, y: 0.14, delay: 0.30},
  {x: -0.40, y: -0.36, delay: 0.36},
  {x: -0.08, y: 0.42, delay: 0.42},
  {x: 0.22, y: -0.12, delay: 0.48},
  {x: 0.54, y: 0.72, delay: 0.54},
  {x: 0.86, y: 0.20, delay: 0.60},
  {x: 1.18, y: 1.02, delay: 0.66},
  {x: 1.50, y: 0.54, delay: 0.72},
  {x: 1.82, y: 1.28, delay: 0.78},
  {x: 2.12, y: 0.78, delay: 0.84},
  {x: 2.40, y: 1.48, delay: 0.90},
];

export const GAUSS_SLICE_XS: readonly number[] = [-2.1, -1.05, 0.0, 1.05, 2.1];

/** Scene 40: 3D Bernoulli GLM Sigmoid probability wall & local coin-flip samples. */
export const BERN_TRUE_SLOPE = 1.45;
export const BERN_TRUE_CENTER = 0.0;
export const BERN_Z_SCALE = 1.32; // maps probability [0, 1] cleanly to 3D height [0, 1.32]
export const BERN_TRACK_Y1 = 0.94;
export const BERN_TRACK_Y0 = -0.94;

export function bernPhi(x: number, slope = BERN_TRUE_SLOPE, center = BERN_TRUE_CENTER): number {
  return sigmoid(slope * (x - center));
}

export const BERN_STATION_XS: readonly number[] = [-2.1, -1.05, 0.0, 1.05, 2.1];

export type BernSample3D = {
  readonly x: number;
  readonly label: 0 | 1;
  readonly yJitter: number; // tiny visual depth offset around track rail
  readonly delay: number;
};

// 16 deterministic binary observations sampled from the local Bernoulli coins
export const BERN_SAMPLES_3D: readonly BernSample3D[] = [
  {x: -2.05, label: 0, yJitter: -0.06, delay: 0.00},
  {x: -1.72, label: 0, yJitter: 0.07, delay: 0.06},
  {x: -1.42, label: 0, yJitter: -0.05, delay: 0.12},
  {x: -1.10, label: 0, yJitter: 0.08, delay: 0.18},
  {x: -0.82, label: 0, yJitter: -0.07, delay: 0.24},
  {x: -0.58, label: 1, yJitter: 0.06, delay: 0.30},
  {x: -0.34, label: 0, yJitter: 0.05, delay: 0.36},
  {x: -0.10, label: 0, yJitter: -0.06, delay: 0.42},
  {x: 0.12, label: 1, yJitter: -0.05, delay: 0.48},
  {x: 0.36, label: 1, yJitter: 0.07, delay: 0.54},
  {x: 0.62, label: 0, yJitter: 0.04, delay: 0.60},
  {x: 0.88, label: 1, yJitter: -0.06, delay: 0.66},
  {x: 1.16, label: 1, yJitter: 0.06, delay: 0.72},
  {x: 1.46, label: 1, yJitter: -0.07, delay: 0.78},
  {x: 1.76, label: 1, yJitter: 0.05, delay: 0.84},
  {x: 2.04, label: 1, yJitter: -0.05, delay: 0.90},
];
