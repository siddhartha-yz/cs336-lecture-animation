// Mathematical constants, deterministic matrix profiles, and analytic helpers for Act 4.
// CS229 Spring 2026 Lecture 9 · Section 7.4.3 (Eqs. 7.66 - 7.75).

export const MM_N = 3; // Output dimension n (rows of W)
export const MM_M = 4; // Input dimension m (cols of W)

// Deterministic clean weight magnitudes for matrix W (3 x 4) visual shading.
export const W_SAMPLE: readonly (readonly number[])[] = [
  [0.82, -0.35, 0.56, 0.24],
  [-0.48, 0.94, 0.72, -0.62],
  [0.36, 0.61, -0.78, 0.88],
];

// Deterministic vector values for outer product v z^T (n = 4, m = 5).
export const OUTER_V: readonly number[] = [0.85, -0.45, 0.98, 0.52];
export const OUTER_Z: readonly number[] = [0.62, 0.94, -0.38, 0.76, 0.44];

// Highlighted index pair (i, j) in 0-based coordinates for s02 / s05 / s06.
export const HI_I = 1; // 1-based row i = 2
export const HI_J = 2; // 1-based col j = 3

// Smooth 1D profile functions for the 3D Rank-1 outer product surface S(u, w) = v(u) * z(w).
export function rankOneV(u: number): number {
  // Smooth bimodal profile along the output-error axis u in [-1.4, 1.4].
  return 0.78 * Math.exp(-((u + 0.55) ** 2) / 0.42) - 0.52 * Math.exp(-((u - 0.65) ** 2) / 0.36) + 0.32;
}

export function rankOneZ(w: number): number {
  // Smooth asymmetric activation profile along the input axis w in [-1.4, 1.4].
  return 0.95 * Math.exp(-((w - 0.35) ** 2) / 0.58) + 0.38 * Math.sin(1.45 * w + 0.35) + 0.18;
}

export function rankOneSurface(u: number, w: number): number {
  return rankOneV(u) * rankOneZ(w);
}

// Element-wise activation curve and exact derivative for s08.
export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function sigmoidPrime(x: number): number {
  const s = sigmoid(x);
  return s * (1 - s);
}

// Four distinct z coordinates for s08 diagonal Jacobian showcase.
export const ACT_Z_SAMPLES: readonly number[] = [-1.8, -0.45, 0.55, 1.95];

// Softmax distribution and one-hot target for s10 cross-entropy mini-chart.
export const SOFTMAX_PHI: readonly number[] = [0.09, 0.16, 0.58, 0.11, 0.06];
export const SOFTMAX_TRUE_CLASS = 2; // 0-based index of y

// Squared error quadratic helper for s10 MSE mini-chart.
export function mseCurve(z: number, y = 0.35): number {
  return 0.5 * (z - y) * (z - y);
}
