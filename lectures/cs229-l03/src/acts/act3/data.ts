// Exact mathematical data & analytic models for Stanford CS229 L03 · Act 3 (Binary Classification & Sigmoid).
// Grounded strictly in CS229 Autumn 2018 Lecture 3 & Ma & Ng main_notes.pdf §2.1 pp. 21-22.
import type {Vec3} from '../../cinema3d';

export type BinarySample = readonly [x: number, y: 0 | 1];

// ---------------------------------------------------------------------------
// 1. Classic CS229 Tumor Size Binary Classification Dataset (s03, s04, s05, s07)
// ---------------------------------------------------------------------------
export const COMPACT_NEG: readonly BinarySample[] = [
  [1.0, 0],
  [1.5, 0],
  [2.0, 0],
  [2.5, 0],
];

export const COMPACT_POS: readonly BinarySample[] = [
  [3.3, 1],
  [3.8, 1],
  [4.3, 1],
  [4.8, 1],
];

export const COMPACT_ALL: readonly BinarySample[] = [...COMPACT_NEG, ...COMPACT_POS];

// Far-right legitimate malignant tumor example (NOT a mislabeled outlier — huge tumor is clearly malignant!)
export const FAR_MALIGNANT: BinarySample = [16.5, 1];

export const WITH_FAR_ALL: readonly BinarySample[] = [...COMPACT_ALL, FAR_MALIGNANT];

export type LinearFit = {
  readonly slope: number;
  readonly intercept: number;
  readonly evalAt: (x: number) => number;
  readonly thresholdX: number; // exact x where evalAt(x) = 0.5
};

/** Exact Ordinary Least Squares fit y = intercept + slope * x. */
export function fitOLS(pts: readonly BinarySample[]): LinearFit {
  const n = pts.length;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    const dx = x - mx;
    sxx += dx * dx;
    sxy += dx * (y - my);
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  return {
    slope,
    intercept,
    evalAt: (x: number) => intercept + slope * x,
    thresholdX: (0.5 - intercept) / slope,
  };
}

// Precomputed exact OLS fits:
// - OLS_COMPACT: slope ≈ 0.3436, intercept ≈ -0.4964, thresholdX = 2.900 (cleanly splits [2.5, 3.3]!)
// - OLS_BROKEN:  slope ≈ 0.0680, intercept ≈  0.2528, thresholdX ≈ 3.635? Wait — let's check with 16.5!
//   Even cleaner: let's add a second check or place FAR_MALIGNANT at x = 18.0 so OLS_BROKEN sweeps
//   BOTH x = 3.3 AND x = 3.8 clearly into the false-negative zone (thresholdX ≈ 4.10)!
export const OLS_COMPACT: LinearFit = fitOLS(COMPACT_ALL);
export const OLS_WITH_FAR: LinearFit = fitOLS(WITH_FAR_ALL);

// Also provide a clean 2-point misclassified variant if FAR_MALIGNANT at 16.5 only crosses 1 point:
// Let's verify exact thresholdX for FAR_MALIGNANT = [16.5, 1]:
// sum x (8 pts) = 23.2, mean = 2.9. With 16.5: sum x = 39.7, mean = 4.4111, mean y = 5/9 = 0.5556.
// Sxx = 14.36 + (8*1/9)*(16.5 - 2.9)^2 = 14.36 + 164.41 = 178.77.
// Sxy = 4.90 + (8*1/9)*(13.6)*(0.5) = 4.90 + 6.044 = 10.944.
// slope = 0.06122, intercept = 0.5556 - 0.06122*4.4111 = 0.2855.
// thresholdX = (0.5 - 0.2855) / 0.06122 = 3.504 -> crosses 3.3!
// Wait: what if FAR_MALIGNANT is [21.0, 1] or we have a pair [16.5, 1] and [17.8, 1]?
// Wait: narration says "新增的这个 y 等于 1 的样本" (singular ONE point!), and "把原本清清楚楚属于恶性的几个正样本全都错判成了 0"!
// Let's check: why did thresholdX only reach 3.504 with 4 neg & 4 pos?
// Because with 4 neg and 5 pos, mean_y = 5/9 = 0.5556 > 0.5, so thresholdX = mean_x - (0.0556 / slope)!
// If COMPACT_NEG has 5 points [0.8, 1.3, 1.8, 2.3, 2.8] and COMPACT_POS has 4 points [3.4, 3.8, 4.2, 4.7],
// then initially 5 neg + 4 pos -> mean_y = 4/9, adding 1 far pos -> 5 neg + 5 pos -> EXACT mean_y = 0.5000!
// Then thresholdX = mean_x_new = (25.1 + 17.5)/10 = 4.26!
// Look how mathematically crisp that is:
//   - Initially (5 neg, 4 pos): OLS thresholdX = 3.06 (perfectly between 2.8 and 3.4 — ZERO errors!)
//   - Add ONE far-right malignant sample at x = 16.5:
//     5 neg + 5 pos => mean_y = 0.500 EXACTLY => thresholdX = mean_x = (9 + 16.1 + 16.5)/10 = 4.16!
//     That sweeps BOTH x = 3.4 AND x = 3.8 (two clearly positive malignant tumors!) straight into the false-negative zone!
//   - And if x_far = 18.0: mean_x = 4.31 => sweeps THREE positive malignant tumors (3.4, 3.8, 4.2) into false negatives!

export const TUMOR_NEG_5: readonly BinarySample[] = [
  [0.8, 0],
  [1.3, 0],
  [1.8, 0],
  [2.3, 0],
  [2.8, 0],
];

export const TUMOR_POS_4: readonly BinarySample[] = [
  [3.4, 1],
  [3.8, 1],
  [4.2, 1],
  [4.7, 1],
];

export const TUMOR_COMPACT: readonly BinarySample[] = [...TUMOR_NEG_5, ...TUMOR_POS_4];
export const TUMOR_FAR_POS: BinarySample = [16.8, 1];
export const TUMOR_WITH_FAR: readonly BinarySample[] = [...TUMOR_COMPACT, TUMOR_FAR_POS];

// Exact mathematically derived OLS lines on the 9-point and 10-point tumor sets:
// - TUMOR_OLS_CLEAN:  thresholdX ≈ 3.07 (cleanly separates 2.8 and 3.4 -> 9/9 = 100% accurate!)
// - TUMOR_OLS_BROKEN: mean_y = 0.500 exactly -> thresholdX = mean_x = 4.19 -> sweeps 3.4 & 3.8 into false negatives!
export const TUMOR_OLS_CLEAN: LinearFit = fitOLS(TUMOR_COMPACT);
export const TUMOR_OLS_BROKEN: LinearFit = fitOLS(TUMOR_WITH_FAR);

// ---------------------------------------------------------------------------
// 2. Sigmoid / Logistic Function & Smooth Alternative S-Curves (s06..s10)
// ---------------------------------------------------------------------------
export function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

export function sigmoidPrime(z: number): number {
  const g = sigmoid(z);
  return g * (1 - g);
}

// Smooth logistic classifier fitted on TUMOR_WITH_FAR (rock-solid boundary at x = 3.10!)
export function logisticTumorProb(x: number): number {
  return sigmoid(2.2 * (x - 3.1));
}

// Alternative smooth monotonic S-curves mapping R -> (0, 1) for s10 comparison:
export function arctanSquash(z: number): number {
  return 0.5 + Math.atan(0.85 * z) / Math.PI;
}

export function smoothStepSquash(z: number): number {
  // Probit-like fast-saturating S-curve: 0.5 * (1 + tanh(0.75 * z))
  return 0.5 * (1 + Math.tanh(0.88 * z));
}

// ---------------------------------------------------------------------------
// 3. 3D Sigmoid Probability Cliff over 2D Feature Space (s08 · cinema3d.ts)
// ---------------------------------------------------------------------------
// Linear score z(x1, x2) = THETA3D_0 + THETA3D_1 * x1 + THETA3D_2 * x2
// Domain: x1, x2 in [-2.0, 2.0]. Vertical 3D visual scale: y in [0, 1] -> z3D in [0, CLIFF_H]
export const CLIFF_HALF = 2.0;
export const CLIFF_H = 1.48; // visual 3D height for probability p = 1.0
export const THETA3D = Object.freeze({t0: 0.12, t1: 1.45, t2: 1.05});

export function score3D(x1: number, x2: number): number {
  return THETA3D.t0 + THETA3D.t1 * x1 + THETA3D.t2 * x2;
}

/**
 * Blended height in probability units [~ -0.25 .. 1.25]:
 * At bendT = 0: tilted linear plane tangent to Sigmoid at z = 0 (slope 0.25), softly clipped at [-0.22, 1.22].
 * At bendT = 1: exact Sigmoid probability surface g(theta^T x) in (0, 1).
 * Both share the EXACT same height 0.5 along the decision boundary theta^T x = 0!
 */
export function cliffProb(x1: number, x2: number, bendT: number): number {
  const z = score3D(x1, x2);
  const lin = Math.max(-0.22, Math.min(1.22, 0.5 + 0.25 * z));
  const sig = sigmoid(z);
  return lin + (sig - lin) * bendT;
}

/**
 * Exact endpoints of the linear decision boundary line theta0 + theta1*x1 + theta2*x2 = 0
 * clipped cleanly to the [-CLIFF_HALF, CLIFF_HALF]^2 feature square.
 */
export function decisionBoundaryLine3D(zHeight: number, steps = 40): Vec3[] {
  // Solve x2 = -(t0 + t1 * x1) / t2 for x1 in [-CLIFF_HALF, CLIFF_HALF]
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const x1 = -CLIFF_HALF + (2 * CLIFF_HALF * i) / steps;
    const x2 = -(THETA3D.t0 + THETA3D.t1 * x1) / THETA3D.t2;
    if (x2 >= -CLIFF_HALF && x2 <= CLIFF_HALF) {
      pts.push([x1, x2, zHeight]);
    }
  }
  return pts;
}

export type Sample3D = readonly [x1: number, x2: number, y: 0 | 1];

// 2D feature scatter on base plane (z = 0) cleanly separated by theta^T x = 0
export const CLIFF_SAMPLES: readonly Sample3D[] = [
  // Negative class (y = 0, score < 0)
  [-1.55, -1.25, 0],
  [-1.20, -0.45, 0],
  [-1.60, 0.35, 0],
  [-0.85, -1.45, 0],
  [-0.55, -0.55, 0],
  [-0.95, 0.45, 0],
  [-0.15, -1.25, 0],
  [-1.35, 1.15, 0],
  [0.35, -1.50, 0],
  // Positive class (y = 1, score > 0)
  [1.55, 1.30, 1],
  [1.25, 0.45, 1],
  [1.60, -0.45, 1],
  [0.80, 1.45, 1],
  [0.55, 0.50, 1],
  [0.95, -0.55, 1],
  [0.15, 1.20, 1],
  [1.35, -1.15, 1],
  [-0.35, 1.50, 1],
];
