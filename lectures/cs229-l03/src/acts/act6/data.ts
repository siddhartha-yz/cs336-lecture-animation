// Exact analytic mathematical models & precomputed trajectories for CS229-L03 Act 6
// (Newton's Method, Quadratic Convergence, 3D Concave Dome & Fisher Scoring, O(n^3) Cubic Wall, GLM Outro).
import {PALETTE as P} from '../../theme/palette';
import type {Vec3} from '../../cinema3d';

// ---------------------------------------------------------------------------
// 1. Scene 51: 1D Concave Log-Likelihood l(theta) & Derivative f(theta) = l'(theta)
//    Exact summit & root at theta* = 1.3.
// ---------------------------------------------------------------------------
export const S51_ROOT = 1.3;

export function s51LogLik(theta: number): number {
  const d = theta - S51_ROOT;
  return 2.35 - 0.34 * d * d - 0.011 * d * d * d * d;
}

export function s51Deriv(theta: number): number {
  const d = theta - S51_ROOT;
  return -0.68 * d - 0.044 * d * d * d;
}

// ---------------------------------------------------------------------------
// 2. Scenes 52 & 53: Exact Analytic 1D Root-Finding Curve Matching CS229 Notes p. 28
//    Start theta^(0) = 4.50 -> 2.82 (~2.8) -> 1.86 (~1.8) -> 1.42 -> 1.31 (~1.3).
// ---------------------------------------------------------------------------
export const NEWTON_ROOT = 1.3;

export function newtonCurve(theta: number): number {
  const d = theta - NEWTON_ROOT;
  return 0.72 * (0.22 * d * d + 0.025 * d * d * d + 0.38 * d);
}

export function newtonCurveDeriv(theta: number): number {
  const d = theta - NEWTON_ROOT;
  return 0.72 * (0.44 * d + 0.075 * d * d + 0.38);
}

export function newtonStep1D(theta: number): number {
  return theta - newtonCurve(theta) / newtonCurveDeriv(theta);
}

// Precomputed exact sequence from theta^(0) = 4.5
export const NEWTON_SEQ: readonly number[] = (() => {
  const arr = [4.5];
  for (let i = 0; i < 4; i++) {
    arr.push(newtonStep1D(arr[arr.length - 1]));
  }
  return arr;
})();
// [4.5, 2.822..., 1.861..., 1.422..., 1.3075...]

// ---------------------------------------------------------------------------
// 3. Scene 54: Concave Maximization vs Convex Minimization (Sign Invariance)
// ---------------------------------------------------------------------------
export function concaveFn(theta: number): number {
  const d = theta - 2.0;
  return 2.4 - 0.42 * d * d - 0.03 * d * d * d * d;
}

export function concaveD1(theta: number): number {
  const d = theta - 2.0;
  return -0.84 * d - 0.12 * d * d * d;
}

export function concaveD2(theta: number): number {
  const d = theta - 2.0;
  return -0.84 - 0.36 * d * d;
}

export function convexFn(theta: number): number {
  const d = theta - 2.0;
  return 0.35 + 0.42 * d * d + 0.03 * d * d * d * d;
}

export function convexD1(theta: number): number {
  const d = theta - 2.0;
  return 0.84 * d + 0.12 * d * d * d;
}

export function convexD2(theta: number): number {
  const d = theta - 2.0;
  return 0.84 + 0.36 * d * d;
}

// ---------------------------------------------------------------------------
// 4. Scene 55: Quadratic Convergence Digit Doubling & Log10 Error Curves
// ---------------------------------------------------------------------------
export type DigitRow = {
  iter: {latex: string};
  digits: readonly string[];
  pow: {latex: string};
  countLabel: string;
};

export const QUAD_DIGIT_ROWS: readonly DigitRow[] = [
  {
    iter: {latex: 't = 0'},
    digits: ['0', '1'],
    pow: {latex: '10^{-2}'},
    countLabel: '2 digits',
  },
  {
    iter: {latex: 't = 1'},
    digits: ['0', '0', '0', '1'],
    pow: {latex: '10^{-4}'},
    countLabel: '4 digits',
  },
  {
    iter: {latex: 't = 2'},
    digits: ['0', '0', '0', '0', '0', '0', '0', '1'],
    pow: {latex: '10^{-8}'},
    countLabel: '8 digits',
  },
];

// Log10 error as a function of iteration k in [0..50]
export function gradLogErr(k: number): number {
  // Linear convergence: drops ~0.065 decades per step
  return Math.max(-12, -0.05 - 0.068 * k);
}

export function newtonLogErr(k: number): number {
  // Smooth continuous envelope of quadratic convergence:
  // k=0 -> -0.2, k=3 -> -1.0, k=5 -> -2.0, k=6 -> -4.0, k=7 -> -8.0, k=8 -> -12.0
  if (k <= 0) return -0.2;
  const val = -0.22 * Math.pow(1.66, k);
  return Math.max(-12.0, val);
}

// ---------------------------------------------------------------------------
// 5. Scene 56: 3D Concave Log-Likelihood Dome (Logistic Regression MLE Surface)
//    Exact symmetric logistic pairs ensure unique global maximum at EXACT (0, 0),
//    strict concavity, realistic non-quadratic flanks, and dramatic Newton leaps!
// ---------------------------------------------------------------------------
type LogVec = readonly [x1: number, x2: number];
const DOME_VECTORS: readonly LogVec[] = [
  [1.05, 0.22],
  [0.28, 1.65],
  [0.75, -0.55],
  [0.52, 1.15],
];

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

// Each vector x_k appears paired with y=1 and y=0 => grad(0,0) = 0 identically!
// Strictly concave everywhere with anisotropic curvature so Gradient Ascent crawls
// while Newton's Method leaps directly to the exact emerald peak (0, 0, DOME_Z_PEAK)!
function rawDomeLL(u: number, v: number): number {
  let ll = -0.18 * (u * u + 2.4 * v * v + 0.55 * u * v);
  for (const [x1, x2] of DOME_VECTORS) {
    const z = u * x1 + v * x2;
    const logSig = z >= 0 ? -Math.log(1 + Math.exp(-z)) : z - Math.log(1 + Math.exp(z));
    const log1mSig = z >= 0 ? -z - Math.log(1 + Math.exp(-z)) : -Math.log(1 + Math.exp(z));
    ll += logSig + log1mSig;
  }
  return ll;
}

const RAW_DOME_PEAK = rawDomeLL(0, 0);

// Scaled to crisp 3D height z in [0.15..2.18] over u, v in [-1.85, 1.85]
export const DOME_SCALE = 0.24;
export const DOME_Z_PEAK = 2.18;

export function domeZ(u: number, v: number): number {
  return DOME_Z_PEAK + DOME_SCALE * (rawDomeLL(u, v) - RAW_DOME_PEAK);
}

export function domeGradHess(u: number, v: number): {
  z: number;
  gu: number;
  gv: number;
  huu: number;
  huv: number;
  hvv: number;
} {
  let gu = -0.18 * (2 * u + 0.55 * v);
  let gv = -0.18 * (4.8 * v + 0.55 * u);
  let huu = -0.36;
  let huv = -0.099;
  let hvv = -0.864;
  for (const [x1, x2] of DOME_VECTORS) {
    const p = sigmoid(u * x1 + v * x2);
    const w = 2 * p * (1 - p);
    // d/dz [log(sig(z)) + log(1-sig(z))] = (1 - p) - p = 1 - 2p
    gu += (1 - 2 * p) * x1;
    gv += (1 - 2 * p) * x2;
    huu -= w * x1 * x1;
    huv -= w * x1 * x2;
    hvv -= w * x2 * x2;
  }
  return {
    z: domeZ(u, v),
    gu: DOME_SCALE * gu,
    gv: DOME_SCALE * gv,
    huu: DOME_SCALE * huu,
    huv: DOME_SCALE * huv,
    hvv: DOME_SCALE * hvv,
  };
}

export function localQuadParaboloid(
  u0: number,
  v0: number,
  u: number,
  v: number,
): number {
  const {z, gu, gv, huu, huv, hvv} = domeGradHess(u0, v0);
  const du = u - u0;
  const dv = v - v0;
  return z + gu * du + gv * dv + 0.5 * (huu * du * du + 2 * huv * du * dv + hvv * dv * dv);
}

export const DOME_START: readonly [number, number] = [-1.42, -1.08];

// Exact 3D damped-safe Newton iterates: theta := theta - H^{-1} grad (converges right onto exact (0,0)!)
export const NEWTON_3D_PATH: readonly Vec3[] = (() => {
  const pts: Vec3[] = [];
  let u = DOME_START[0];
  let v = DOME_START[1];
  for (let k = 0; k <= 3; k++) {
    const info = domeGradHess(u, v);
    pts.push([u, v, info.z]);
    const det = info.huu * info.hvv - info.huv * info.huv;
    if (Math.abs(det) < 1e-8) break;
    const du = -(info.hvv * info.gu - info.huv * info.gv) / det;
    const dv = -(-info.huv * info.gu + info.huu * info.gv) / det;
    // Standard backtracking safeguard (1.0 when inside quadratic basin, cleanly lands at peak!)
    let step = 1.0;
    while (step > 0.15 && domeZ(u + step * du, v + step * dv) < info.z) {
      step *= 0.65;
    }
    u += step * du;
    v += step * dv;
  }
  return pts;
})();

// Gradient Ascent iterates from the EXACT SAME starting point (slow crawl!)
export const GRAD_3D_PATH: readonly Vec3[] = (() => {
  const pts: Vec3[] = [];
  let u = DOME_START[0];
  let v = DOME_START[1];
  const alpha = 0.20;
  for (let k = 0; k <= 14; k++) {
    const info = domeGradHess(u, v);
    pts.push([u, v, info.z]);
    u += alpha * info.gu;
    v += alpha * info.gv;
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// 6. Scene 58: Hessian O(n^3) Cubic Cost Wall (Exact Numbers from CS229 L03)
// ---------------------------------------------------------------------------
export type CubicBarSpec = {
  nLabel: string;
  dim: {latex: string};
  ops: {latex: string};
  extraNote?: string;
  log10Ops: number; // log10(n^3)
  fill: string;
  fill2: string;
  isWall: boolean;
  cue: 'lowDim' | 'highDim' | 'elements25';
  delayFrames: number;
};

export const CUBIC_BARS: readonly CubicBarSpec[] = [
  {
    nLabel: 'n = 10',
    dim: {latex: '10 \\times 10'},
    ops: {latex: '10^3'},
    log10Ops: 3.0,
    fill: P.green,
    fill2: P.cyan,
    isWall: false,
    cue: 'lowDim',
    delayFrames: 0,
  },
  {
    nLabel: 'n = 50',
    dim: {latex: '50 \\times 50'},
    ops: {latex: '1.25 \\times 10^5'},
    log10Ops: 5.1,
    fill: P.green,
    fill2: P.blue,
    isWall: false,
    cue: 'lowDim',
    delayFrames: 24,
  },
  {
    nLabel: 'n = 10,000',
    dim: {latex: '10^4 \\times 10^4'},
    ops: {latex: '10^{12}'},
    log10Ops: 12.0,
    fill: P.orange,
    fill2: P.coral,
    isWall: true,
    cue: 'highDim',
    delayFrames: 0,
  },
  {
    nLabel: 'n = 50,000',
    dim: {latex: '2.5 \\times 10^9'},
    ops: {latex: '1.25 \\times 10^{14}'},
    extraNote: '2.5B entries',
    log10Ops: 14.1,
    fill: P.coral,
    fill2: P.magenta,
    isWall: true,
    cue: 'elements25',
    delayFrames: 0,
  },
  {
    nLabel: 'n = 100,000',
    dim: {latex: '10^{10}'},
    ops: {latex: '10^{15}'},
    log10Ops: 15.0,
    fill: P.coral,
    fill2: P.purple,
    isWall: true,
    cue: 'highDim',
    delayFrames: 54,
  },
];
