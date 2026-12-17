// Mathematical data & deterministic geometry helpers for CS229 L09 · Act 5
// Full Backpropagation for MLPs — Algorithm 3 & Batch Vectorization Transition
import type {Vec3} from '../../cinema3d';

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function sigmoidPrime(z: number): number {
  const s = sigmoid(z);
  return s * (1 - s);
}

// Concrete s03 logistic residual example: z^[r] = 1.25, y = 1
export const LOGISTIC_Z_SAMPLE = 1.25;
export const LOGISTIC_Y_SAMPLE = 1.0;
export const LOGISTIC_P_SAMPLE = sigmoid(LOGISTIC_Z_SAMPLE); // 0.7773
export const LOGISTIC_ERR_SAMPLE = LOGISTIC_P_SAMPLE - LOGISTIC_Y_SAMPLE; // -0.2227

// Concrete s05 outer product vectors (4 x 5):
// dJ/dz^[k+1] in R^4, a^[k] in R^5
export const OUTER_DZ: readonly number[] = [0.88, -0.52, 0.96, 0.34];
export const OUTER_AK: readonly number[] = [0.76, 0.94, 0.28, 0.85, 0.62];

export function outerProductCell(i: number, j: number): number {
  return OUTER_DZ[i] * OUTER_AK[j];
}

// Concrete s07 3-layer MLP dimensions: x (4x1) -> W1 (5x4) -> a1 (5x1) -> W2 (3x5) -> a2 (3x1) -> W3 (1x3) -> z3 (1x1)
export type TensorSpec = {
  id: string;
  latex: string;
  rows: number;
  cols: number;
  kind: 'vec' | 'mat';
};

export const CONCRETE_MLP_CHAIN: readonly TensorSpec[] = [
  {id: 'x', latex: 'x = a^{[0]}', rows: 4, cols: 1, kind: 'vec'},
  {id: 'W1', latex: 'W^{[1]}', rows: 5, cols: 4, kind: 'mat'},
  {id: 'a1', latex: 'z^{[1]}, a^{[1]}', rows: 5, cols: 1, kind: 'vec'},
  {id: 'W2', latex: 'W^{[2]}', rows: 3, cols: 5, kind: 'mat'},
  {id: 'a2', latex: 'z^{[2]}, a^{[2]}', rows: 3, cols: 1, kind: 'vec'},
  {id: 'W3', latex: 'W^{[3]}', rows: 1, cols: 3, kind: 'mat'},
  {id: 'z3', latex: 'z^{[3]}', rows: 1, cols: 1, kind: 'vec'},
];

// Concrete s08 6-layer gradient decay amplitudes (right-to-left: layer 6 -> layer 1)
// Upper track: saturated sigmoid (sigma'(z) ~ 0.08 * scaled weight ~ 0.35 per hop)
export const VANISHING_AMPS: readonly number[] = [0.005, 0.014, 0.041, 0.118, 0.34, 1.0];
// Lower track: healthy ReLU/norm + residual skip highway
export const HEALTHY_AMPS: readonly number[] = [0.89, 0.91, 0.93, 0.95, 0.97, 1.0];

// GPU Core Array geometry (shared across s09 & s10 for visual continuity)
export const GPU_COLS = 12;
export const GPU_ROWS = 6;

// Deterministic per-core phase order for smooth GPU wake-up wave in s10
export function gpuCoreWakeDelay(row: number, col: number): number {
  const diag = (row * 0.55 + col * 0.45) / (GPU_ROWS * 0.55 + GPU_COLS * 0.45);
  return diag * 0.72;
}

// ---------------------------------------------------------------------------
// 3D Outer-Product Surfaces for s09 (isolated Rank-1) & s10 (Rank-1 -> High-Rank)
// ---------------------------------------------------------------------------

// Rank-1 separable surface: f_m(u, v) = p_m(u) * q_m(v)
export function rankOneSurface(mode: number, u: number, v: number): number {
  if (mode === 0) {
    const p = 0.72 * Math.exp(-0.65 * (u + 0.35) * (u + 0.35)) + 0.22 * u;
    const q = 0.78 * Math.exp(-0.55 * (v - 0.2) * (v - 0.2)) + 0.18;
    return 0.16 + 0.92 * p * q;
  }
  if (mode === 1) {
    const p = 0.8 * Math.exp(-0.9 * (u - 0.55) * (u - 0.55)) - 0.24 * Math.exp(-1.1 * (u + 0.7) * (u + 0.7));
    const q = 0.85 * Math.exp(-0.85 * (v + 0.45) * (v + 0.45)) + 0.15;
    return 0.18 + 0.85 * p * q;
  }
  const p = 0.68 * Math.sin(1.15 * u + 0.4) + 0.34;
  const q = 0.65 * Math.cos(1.05 * v - 0.3) + 0.36;
  return 0.14 + 0.75 * p * q;
}

// Additional orthogonal outer-product modes summed in s10 to build a true High-Rank landscape
export function batchHighRankSurface(u: number, v: number, fuseT: number): number {
  // Base rank-1 mode (u_1 * v_1^T)
  const r1 =
    0.26 +
    0.66 *
      Math.exp(-0.6 * (u + 0.3) * (u + 0.3)) *
      Math.exp(-0.55 * (v - 0.25) * (v - 0.25));

  // Mode 2 (rank +1)
  const r2 =
    0.58 *
    Math.exp(-1.15 * (u - 0.68) * (u - 0.68)) *
    Math.exp(-1.05 * (v + 0.52) * (v + 0.52));

  // Mode 3 (rank +1, negative valley + ridge)
  const r3 =
    -0.36 *
      Math.exp(-1.4 * (u + 0.72) * (u + 0.72)) *
      Math.exp(-1.2 * (v + 0.65) * (v + 0.65)) +
    0.44 *
      Math.exp(-1.35 * (u - 0.12) * (u - 0.12)) *
      Math.exp(-1.25 * (v - 0.78) * (v - 0.78));

  // Mode 4 (rank +1, crisp diagonal harmonic ripple)
  const r4 =
    0.24 *
    Math.sin(2.15 * u - 0.35) *
    Math.cos(2.05 * v + 0.45) *
    Math.exp(-0.22 * (u * u + v * v));

  return Math.max(0.05, r1 + fuseT * (r2 + r3 + r4));
}

// Sample a crisp 3D ridge curve across the s10 surface at constant v = v0
export function sampleSurfaceCurve(v0: number, fuseT: number, steps = 44): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = -1.25 + (2.5 * i) / steps;
    pts.push([u, v0, batchHighRankSurface(u, v0, fuseT) + 0.015]);
  }
  return pts;
}
