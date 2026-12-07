// Mathematical data & deterministic geometry models for CS229 L07 Act 3
// (Regularization, Ridge Regression & Spectral Geometry).
// Zero Math.random() calls; 100% deterministic pure functions.
import type {Vec3} from '../../cinema3d';

/** Clean 1D normalized Gaussian bump peaking at 1.0 at x = mu. */
export function gauss1D(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

// ---------------------------------------------------------------------------
// s21 & s22: Quadratic Empirical Risk + Ridge Shrinkage Path
// ---------------------------------------------------------------------------

// Symmetric 2x2 Hessian H = R(ang)^T diag(a, b) R(ang) for elongated OLS valley.
const VALLEY_ANG = 0.54; // ~31 deg
const VALLEY_C = Math.cos(VALLEY_ANG);
const VALLEY_S = Math.sin(VALLEY_ANG);
const VALLEY_L1 = 0.78; // steep curvature axis
const VALLEY_L2 = 0.085; // flat valley axis

export const OLS_MIN: readonly [number, number] = [1.22, 0.92];

/** Empirical OLS quadratic surface J(t1, t2) centered at OLS_MIN. */
export function olsValley3D(t1: number, t2: number): number {
  const dx = t1 - OLS_MIN[0];
  const dy = t2 - OLS_MIN[1];
  const u = dx * VALLEY_C + dy * VALLEY_S;
  const v = -dx * VALLEY_S + dy * VALLEY_C;
  return 0.5 * (VALLEY_L1 * u * u + VALLEY_L2 * v * v);
}

/** Ridge objective surface J_rho(t1, t2) = J(t1, t2) + 0.5 * rho * (t1^2 + t2^2). */
export function ridgeSurface3D(t1: number, t2: number, rho: number): number {
  return olsValley3D(t1, t2) + 0.5 * rho * (t1 * t1 + t2 * t2);
}

/** Exact closed-form Ridge minimizer (H + rho I)^{-1} H theta_OLS. */
export function ridgeMinimizer(rho: number): readonly [number, number] {
  // Rotate OLS_MIN into eigenbasis of H
  const u0 = OLS_MIN[0] * VALLEY_C + OLS_MIN[1] * VALLEY_S;
  const v0 = -OLS_MIN[0] * VALLEY_S + OLS_MIN[1] * VALLEY_C;
  const uR = (VALLEY_L1 / (VALLEY_L1 + rho)) * u0;
  const vR = (VALLEY_L2 / (VALLEY_L2 + rho)) * v0;
  // Rotate back to (theta1, theta2)
  const t1 = uR * VALLEY_C - vR * VALLEY_S;
  const t2 = uR * VALLEY_S + vR * VALLEY_C;
  return [t1, t2];
}

/** Smooth U-shaped test MSE curve as a function of log-like rho parameter u in [0, 1]. */
export function ridgeTestError(u: number): number {
  // u=0 -> OLS high variance (0.86), u=0.46 -> sweet spot (0.24), u=1 -> huge bias (0.90)
  const varTerm = 0.64 * Math.exp(-5.4 * u);
  const biasTerm = 0.72 * Math.pow(Math.max(0, u - 0.14) / 0.86, 2.35);
  return 0.20 + varTerm + biasTerm;
}

/** Rotated ellipse points centered at (cx, cy) with semi-axes (rx, ry) and angle ang. */
export function rotatedEllipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ang: number,
  segs = 64,
): [number, number][] {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * c - ly * s, cy + lx * s + ly * c]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s23 & s24: 3D Underdetermined Affine Solution Line & Orthogonal Split
// ---------------------------------------------------------------------------

// Unique minimum-norm vector theta0 in Row(X) (perpendicular to null direction U_NULL).
export const THETA0_3D: Vec3 = [0.64, -0.74, 0.82];
// Unit null-space direction U_NULL strictly orthogonal to THETA0_3D, sweeping cleanly diagonally in 3D view.
const _rawNull: Vec3 = [0.88, 0.46, 0.14];
const _dot =
  _rawNull[0] * THETA0_3D[0] + _rawNull[1] * THETA0_3D[1] + _rawNull[2] * THETA0_3D[2];
const _t0Sq =
  THETA0_3D[0] * THETA0_3D[0] + THETA0_3D[1] * THETA0_3D[1] + THETA0_3D[2] * THETA0_3D[2];
const _orth: Vec3 = [
  _rawNull[0] - (_dot / _t0Sq) * THETA0_3D[0],
  _rawNull[1] - (_dot / _t0Sq) * THETA0_3D[1],
  _rawNull[2] - (_dot / _t0Sq) * THETA0_3D[2],
];
const _orthLen = Math.hypot(_orth[0], _orth[1], _orth[2]);

export const NULL_DIR_3D: Vec3 = [
  _orth[0] / _orthLen,
  _orth[1] / _orthLen,
  _orth[2] / _orthLen,
];

export const THETA0_NORM = Math.sqrt(_t0Sq);

/** Point on the affine solution line theta0 + s * u_null. */
export function affineLinePt(s: number): Vec3 {
  return [
    THETA0_3D[0] + s * NULL_DIR_3D[0],
    THETA0_3D[1] + s * NULL_DIR_3D[1],
    THETA0_3D[2] + s * NULL_DIR_3D[2],
  ];
}

// Orthogonal basis for Row(X) plane (normal = NULL_DIR_3D): eA = normalized THETA0_3D, eB = NULL x eA.
export const ROW_E1: Vec3 = [
  THETA0_3D[0] / THETA0_NORM,
  THETA0_3D[1] / THETA0_NORM,
  THETA0_3D[2] / THETA0_NORM,
];
const _e2Raw: Vec3 = [
  NULL_DIR_3D[1] * ROW_E1[2] - NULL_DIR_3D[2] * ROW_E1[1],
  NULL_DIR_3D[2] * ROW_E1[0] - NULL_DIR_3D[0] * ROW_E1[2],
  NULL_DIR_3D[0] * ROW_E1[1] - NULL_DIR_3D[1] * ROW_E1[0],
];
const _e2Len = Math.hypot(_e2Raw[0], _e2Raw[1], _e2Raw[2]) || 1;
export const ROW_E2: Vec3 = [_e2Raw[0] / _e2Len, _e2Raw[1] / _e2Len, _e2Raw[2] / _e2Len];

/** 3D point on the Row(X) plane passing through the origin. */
export function rowPlane3D(u: number, v: number): Vec3 {
  return [
    u * ROW_E1[0] + v * ROW_E2[0],
    u * ROW_E1[1] + v * ROW_E2[1],
    u * ROW_E1[2] + v * ROW_E2[2],
  ];
}

// ---------------------------------------------------------------------------
// s26: Eigenvalue Spectrum & 1 / (lambda_i + rho) Noise Amplification
// ---------------------------------------------------------------------------

export type EigenBar = {
  readonly idx: number;
  readonly lam: number;
  readonly labelTex: string;
};

export const EIGEN_SPECTRUM: readonly EigenBar[] = [
  {idx: 1, lam: 10.0, labelTex: '\\lambda_1'},
  {idx: 2, lam: 2.5, labelTex: '\\lambda_2'},
  {idx: 3, lam: 0.65, labelTex: '\\lambda_3'},
  {idx: 4, lam: 0.08, labelTex: '\\lambda_4'},
  {idx: 5, lam: 0.0004, labelTex: '\\lambda_5'},
  {idx: 6, lam: 1e-10, labelTex: '\\lambda_6'},
];

// ---------------------------------------------------------------------------
// s27: High-Condition-Number Wave under FP64 / FP32 / FP8 Quantization
// ---------------------------------------------------------------------------

/** Clean reference signal wave (u in [0, 1]) in [-1, 1]. */
export function cleanInversionWave(u: number): number {
  return 0.62 * Math.sin(u * Math.PI * 3.0) + 0.24 * Math.cos(u * Math.PI * 5.0 - 0.5);
}

/**
 * Deterministic finite-bit rounding + ill-conditioned amplification error.
 * quantLevels = 128 (FP64), 32 (FP32), 6 (FP8 coarse steps).
 */
export function quantizedInversionWave(
  u: number,
  quantStep: number,
  condAmp: number,
): number {
  const base = cleanInversionWave(u);
  if (condAmp <= 0.001) return base;
  const q = Math.round(base / quantStep) * quantStep;
  const roundErr = q - base;
  // High-frequency deterministic ill-conditioned amplification spike
  const osc = Math.sin(u * Math.PI * 23.0 + 0.4) * 0.6 + Math.cos(u * Math.PI * 37.0) * 0.4;
  return base + condAmp * (roundErr * 3.8 + osc * quantStep * 2.1);
}

// ---------------------------------------------------------------------------
// s29: Modern Regularizers Geometry Data
// ---------------------------------------------------------------------------

export const LAYERNORM_RAW_VECS: readonly [angle: number, rawR: number][] = [
  [0.28, 1.56],
  [1.12, 0.52],
  [2.05, 1.44],
  [3.04, 0.60],
  [4.12, 1.62],
  [5.35, 0.48],
];

/** Minimalist geometric cat head outline centered at (0, 0), nominal radius ~1.0. */
export const CAT_OUTLINE: readonly [number, number][] = [
  [-0.78, -0.18],
  [-0.86, -0.96], // left ear tip
  [-0.26, -0.56],
  [0.26, -0.56],
  [0.86, -0.96], // right ear tip
  [0.78, -0.18],
  [0.84, 0.24],
  [0.54, 0.66],
  [0.0, 0.80],
  [-0.54, 0.66],
  [-0.84, 0.24],
  [-0.78, -0.18],
];
