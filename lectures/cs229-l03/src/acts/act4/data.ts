// Pure mathematical data & analytical surfaces for Stanford CS229 L03 · Act 4 (l03_31..l03_40).
// Authentic CS229 §2.1 Bernoulli likelihood, concave log-likelihood surface, and Remark 2.1.1 logistic loss.
import type {Vec3} from '../../cinema3d';

export const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

export const softplus = (z: number): number => {
  if (z > 20) return z;
  if (z < -20) return Math.exp(z);
  return Math.log(1 + Math.exp(z));
};

// ---------------------------------------------------------------------------
// 1. Clinical Breast-Cancer Binary Samples (l03_33, l03_36)
// ---------------------------------------------------------------------------
export type ClinicalSample = {
  readonly idx: string;
  readonly x1: number; // tumor diameter (cm)
  readonly x2: number; // cellular uniformity score
  readonly y: 0 | 1;
  readonly h: number; // predicted h_theta(x)
};

export const LIKELIHOOD_SAMPLES: readonly ClinicalSample[] = [
  {idx: '1', x1: 4.8, x2: 4.4, y: 1, h: 0.88},
  {idx: '2', x1: 1.5, x2: 1.8, y: 0, h: 0.12},
  {idx: '3', x1: 5.2, x2: 3.9, y: 1, h: 0.91},
  {idx: '4', x1: 2.1, x2: 2.2, y: 0, h: 0.19},
  {idx: '5', x1: 4.1, x2: 4.6, y: 1, h: 0.83},
  {idx: 'm', x1: 1.2, x2: 1.5, y: 0, h: 0.08},
];

// Clean separable tumor scatter for l03_36 clinical workflow (x1 in [0.5, 6.0], x2 in [0.5, 6.0])
export const CLINICAL_SCATTER: readonly {readonly x1: number; readonly x2: number; readonly y: 0 | 1}[] = [
  {x1: 1.1, x2: 1.4, y: 0},
  {x1: 1.6, x2: 2.3, y: 0},
  {x1: 2.1, x2: 1.6, y: 0},
  {x1: 2.5, x2: 2.6, y: 0},
  {x1: 1.3, x2: 3.1, y: 0},
  {x1: 2.8, x2: 1.4, y: 0},
  {x1: 1.9, x2: 2.8, y: 0},
  {x1: 3.6, x2: 4.5, y: 1},
  {x1: 4.65, x2: 3.45, y: 1},
  {x1: 4.9, x2: 4.9, y: 1},
  {x1: 3.9, x2: 5.1, y: 1},
  {x1: 5.2, x2: 3.6, y: 1},
  {x1: 4.6, x2: 4.4, y: 1},
  {x1: 3.3, x2: 4.9, y: 1},
];

// New patient feature x_new -> h_{theta*}(x_new) = 0.784 (78.4% malignant risk)
export const NEW_PATIENT = Object.freeze({
  x1: 4.15,
  x2: 3.85,
  prob: 0.784,
});

// ---------------------------------------------------------------------------
// 2. 3D Optimization Surfaces: L02 Convex Bowl J(theta) vs L03 Concave Dome l(theta)
//    Parameter coordinates (u, v) in [-1.36, 1.36]^2, vertical z in [0, 2.1].
// ---------------------------------------------------------------------------

/** L02 Convex quadratic cost bowl J(u, v) opening upward, minimum at (0, 0) with z = 0.16. */
export function convexBowlZ(u: number, v: number): number {
  return 0.16 + 0.56 * u * u + 0.44 * v * v + 0.10 * u * v;
}

export function convexBowlGrad(u: number, v: number): readonly [number, number] {
  return [1.12 * u + 0.10 * v, 0.88 * v + 0.10 * u];
}

// Authentic 1D logistic dataset (x, y) with mild class overlap near x=0 so the unregularized
// logistic log-likelihood has a finite, strictly concave unique global maximum (u*, v*),
// then centered at (0, 0) so the dome peak, contours, and ascent trajectories align exactly at theta* = (0, 0)!
const LOGISTIC_TOY: readonly (readonly [number, number])[] = [
  [-1.8, 0],
  [-1.2, 0],
  [-0.5, 0],
  [-0.2, 1],
  [0.2, 0],
  [0.5, 1],
  [1.2, 1],
  [1.8, 1],
];

function rawLogLik(b0: number, b1: number): number {
  let s = -0.18 * (b0 * b0 + (b1 - 1.2) * (b1 - 1.2));
  for (const [x, y] of LOGISTIC_TOY) {
    const z = b0 + b1 * x;
    // y*log(sig(z)) + (1-y)*log(1-sig(z)) = y*z - softplus(z)
    s += y * z - softplus(z);
  }
  return s;
}

// Numerically locate exact unique global MLE (b0*, b1*) of rawLogLik at module init
const [MLE_B0, MLE_B1] = (() => {
  let b0 = 0;
  let b1 = 1.2;
  const eps = 1e-4;
  for (let iter = 0; iter < 120; iter++) {
    const g0 = (rawLogLik(b0 + eps, b1) - rawLogLik(b0 - eps, b1)) / (2 * eps);
    const g1 = (rawLogLik(b0, b1 + eps) - rawLogLik(b0, b1 - eps)) / (2 * eps);
    b0 += 0.12 * g0;
    b1 += 0.12 * g1;
  }
  return [b0, b1] as const;
})();

const RAW_PEAK = rawLogLik(MLE_B0, MLE_B1);

/** L03 Strictly concave log-likelihood dome l(u, v) opening downward, exact unique global peak at (0, 0), z = 1.96. */
export function concaveDomeZ(u: number, v: number): number {
  // Scale (u, v) gently around (MLE_B0, MLE_B1) so the concave dome fills z in [0.22, 1.96] cleanly
  const drop = RAW_PEAK - rawLogLik(MLE_B0 + u * 0.92, MLE_B1 + v * 0.88);
  return Math.max(0.10, 1.96 - 0.56 * drop);
}

/** Exact numerical gradient of concaveDomeZ(u, v) for true steepest-ascent paths. */
export function concaveDomeGrad(u: number, v: number): readonly [number, number] {
  const eps = 1e-3;
  const du = (concaveDomeZ(u + eps, v) - concaveDomeZ(u - eps, v)) / (2 * eps);
  const dv = (concaveDomeZ(u, v + eps) - concaveDomeZ(u, v - eps)) / (2 * eps);
  return [du, dv];
}

/** Mirrored negative log-likelihood convex bowl -l(u, v) for l03_40 flip (exact mirror across z = 1.06). */
export function negLogLikBowlZ(u: number, v: number): number {
  return 2.12 - concaveDomeZ(u, v);
}

/** Precompute steepest descent path on L02 convex bowl J(u, v). */
export function computeBowlDescentPath(
  startU: number,
  startV: number,
  steps = 48,
  lr = 0.085,
): Vec3[] {
  const pts: Vec3[] = [];
  let u = startU;
  let v = startV;
  for (let i = 0; i <= steps; i++) {
    pts.push([u, v, convexBowlZ(u, v) + 0.025]);
    const [gu, gv] = convexBowlGrad(u, v);
    u -= lr * gu;
    v -= lr * gv;
  }
  return pts;
}

/** Precompute steepest ascent path on L03 concave log-likelihood dome l(u, v). */
export function computeDomeAscentPath(
  startU: number,
  startV: number,
  steps = 52,
  lr = 0.095,
): Vec3[] {
  const pts: Vec3[] = [];
  let u = startU;
  let v = startV;
  for (let i = 0; i <= steps; i++) {
    pts.push([u, v, concaveDomeZ(u, v) + 0.028]);
    const [gu, gv] = concaveDomeGrad(u, v);
    u += lr * gu;
    v += lr * gv;
  }
  return pts;
}

export const BOWL_DESCENT_TRAJ: readonly Vec3[] = computeBowlDescentPath(1.14, -0.96, 54, 0.082);
export const DOME_ASCENT_TRAJ: readonly Vec3[] = computeDomeAscentPath(-1.12, -0.98, 56, 0.092);

// Four opposite foothill starts for l03_39 global concavity proof (all converge to unique peak (0,0)!)
export const FOUR_ASCENT_STARTS: readonly (readonly [number, number])[] = [
  [-1.16, -0.94],
  [1.12, -0.98],
  [1.08, 1.06],
  [-1.08, 1.04],
];

export const FOUR_ASCENT_TRAJS: readonly (readonly Vec3[])[] = FOUR_ASCENT_STARTS.map(([u0, v0]) =>
  computeDomeAscentPath(u0, v0, 56, 0.095),
);

/** Continuous floating-point sample along any 3D polyline (zero discrete snap). */
export function samplePath3D(pts: readonly Vec3[], t: number): Vec3 {
  const n = pts.length - 1;
  const f = Math.max(0, Math.min(1, t)) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const frac = f - i;
  const a = pts[i];
  const b = pts[i + 1];
  return [
    a[0] + (b[0] - a[0]) * frac,
    a[1] + (b[1] - a[1]) * frac,
    a[2] + (b[2] - a[2]) * frac,
  ];
}

/** Prefix sub-polyline of a 3D trajectory up to continuous parameter t in [0, 1]. */
export function prefixPath3D(pts: readonly Vec3[], t: number): Vec3[] {
  const u = Math.max(0, Math.min(1, t));
  if (u <= 0.001) return [];
  const n = pts.length - 1;
  const f = u * n;
  const idx = Math.floor(f);
  const out: Vec3[] = pts.slice(0, idx + 1);
  if (idx < n) {
    out.push(samplePath3D(pts, u));
  }
  return out;
}
