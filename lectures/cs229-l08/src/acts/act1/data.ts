// Deterministic mathematical data & analytical surfaces for CS229 L08 · Act 1.
// Grounded strictly in CS229 Spring 2026 Lecture 7 (Tengyu Ma) & Notes Ch. 7.1 (pp. 80-82).

export type Sample2D = readonly [x: number, y: number];

/** Nonlinear regression target curve h_theta(x) for s05 (smooth multimodal wave). */
export function nonlinearTargetFn(x: number): number {
  return 0.48 + 0.24 * Math.sin(1.45 * x - 0.35) + 0.12 * Math.cos(2.7 * x + 0.4) + 0.06 * x;
}

/** Observed (x^(i), y^(i)) regression samples for s05 (9 points with visible squared residuals). */
export const REGRESSION_SAMPLES: readonly Sample2D[] = [
  [-1.75, 0.24],
  [-1.32, 0.36],
  [-0.86, 0.56],
  [-0.38, 0.62],
  [0.10, 0.41],
  [0.54, 0.90], // focal example i=6 (index 5) with clear residual square & Gaussian NLL tie
  [1.04, 0.66],
  [1.46, 0.42],
  [1.82, 0.72],
];

/** Standard Gaussian probability density N(mu, sigma^2). */
export function gaussianPdf(y: number, mu: number, sigma: number): number {
  const z = (y - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Logistic sigmoid g(z) = 1 / (1 + exp(-z)). */
export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** Multi-class logits h_bar_theta(x) in R^5 for s07. */
export const MULTICLASS_LOGITS: readonly number[] = [2.1, -0.8, 0.9, -1.4, 0.3];

/** Compute exact softmax probabilities for any real logit vector. */
export function softmax(logits: readonly number[]): number[] {
  const m = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export const MULTICLASS_PROBS: readonly number[] = softmax(MULTICLASS_LOGITS);

/** True conditional distribution P*(y) and model distribution P_theta(y) for s09. */
export const TRUE_DIST_PSTAR: readonly number[] = [0.06, 0.12, 0.62, 0.14, 0.06];
export const MODEL_DIST_PTHETA: readonly number[] = [0.10, 0.18, 0.44, 0.20, 0.08];

/** Example logit vector for integer index y = 3 vs one-hot [0, 0, 1, 0, 0] in s09. */
export const INDEX_DEMO_LOGITS: readonly number[] = [1.2, -0.4, 2.7, 0.5, -1.1];
export const ONEHOT_Y3: readonly number[] = [0, 0, 1, 0, 0];

/** 3D linear plane h_theta(x) = theta1*x1 + theta2*x2 for s02. */
export function linearPlaneZ(x1: number, x2: number, th1: number, th2: number): number {
  return th1 * x1 + th2 * x2;
}

/** 3D genuinely nonlinear-in-theta saddle-ripple surface for s02. */
export function nonlinearParamSurfaceZ(x1: number, x2: number, morph: number): number {
  // Smoothly blends from fixed quadratic feature map (still linear in theta) into genuine nonlinear-in-theta saddle-wave.
  const phiBase = 0.26 * (x1 * x1 - 0.55 * x2 * x2) + 0.18 * x1;
  const trueNonlin =
    0.58 * Math.sin(1.42 * x1 + 0.35 * x2) * Math.cos(1.18 * x2 - 0.25) +
    0.28 * Math.tanh(1.15 * x1 * x2);
  return phiBase + (trueNonlin - phiBase) * morph;
}

/** 3D non-convex empirical loss landscape J(theta1, theta2) for s10. */
export function nonconvexLossZ(u: number, v: number): number {
  // Multi-valley, multi-peak non-convex terrain with a clear central saddle ridge around (0, 0).
  const bowl = 0.22 * (u * u + v * v);
  const saddleWave =
    0.55 * Math.cos(1.35 * u) * Math.cos(1.15 * v) +
    0.34 * Math.sin(1.25 * u - 0.9 * v) -
    0.38 * Math.exp(-((u - 1.15) * (u - 1.15) + (v - 0.85) * (v - 0.85)) * 1.1) -
    0.46 * Math.exp(-((u + 1.05) * (u + 1.05) + (v + 0.72) * (v + 0.72)) * 1.2);
  return 0.78 + bowl + saddleWave;
}

/** Finite-difference gradient of nonconvexLossZ for crisp local gradient vectors in s10. */
export function nonconvexLossGrad(u: number, v: number): readonly [number, number] {
  const eps = 1e-3;
  const du = (nonconvexLossZ(u + eps, v) - nonconvexLossZ(u - eps, v)) / (2 * eps);
  const dv = (nonconvexLossZ(u, v + eps) - nonconvexLossZ(u, v - eps)) / (2 * eps);
  return [du, dv];
}

/** Per-example loss mini-waveforms J^(i)(theta) for s10 left inflow. */
export function perExampleLossWave(idx: number, x: number): number {
  const f1 = 1.6 + idx * 0.42;
  const p1 = idx * 1.15;
  return 0.5 + 0.28 * Math.sin(f1 * x + p1) + 0.14 * Math.cos(2.3 * x - p1 * 0.6);
}
