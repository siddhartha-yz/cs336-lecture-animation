// Mathematical data & authentic GDA / Logistic Regression computations for CS229 L05 Act 3 (Scenes 21–30).
// Pure deterministic math: exact closed-form GDA MLEs, real batch gradient ascent Logistic Regression,
// 2D bivariate Gaussian densities, eigen-ellipses, and exact shared/separate-Sigma decision boundaries.
import {mix, type Point} from '../../stage';

export type Vec2 = readonly [number, number];
export type Mat2 = readonly [readonly [number, number], readonly [number, number]];

export type TumorSample = {
  readonly id: number;
  readonly x: Vec2; // [x1: tumor size, x2: cell uniformity] in [0..6] × [0..6]
  readonly y: 0 | 1; // 0 = benign (coral), 1 = malignant (cyan)
};

// Realistic 16-sample 2D clinical tumor dataset (9 benign y=0, 7 malignant y=1 => phi = 7/16 = 0.4375).
// Slightly asymmetric cluster spread so GDA (shared-Sigma Gaussian) and Logistic Regression naturally
// converge to visibly distinct linear boundaries on the exact same dataset (Scene 28).
export const TUMOR_DATA: readonly TumorSample[] = [
  // Benign (y = 0) — 9 samples
  {id: 1, x: [1.15, 1.45], y: 0},
  {id: 2, x: [1.55, 2.35], y: 0},
  {id: 3, x: [1.85, 1.25], y: 0},
  {id: 4, x: [2.10, 2.75], y: 0},
  {id: 5, x: [2.35, 1.90], y: 0},
  {id: 6, x: [1.40, 3.10], y: 0},
  {id: 7, x: [2.65, 2.45], y: 0},
  {id: 8, x: [0.95, 2.15], y: 0},
  {id: 9, x: [2.80, 1.35], y: 0},
  // Malignant (y = 1) — 7 samples (with one upper-right leverage cluster creating a genuine LR vs GDA angle delta)
  {id: 10, x: [3.45, 3.55], y: 1},
  {id: 11, x: [3.90, 4.40], y: 1},
  {id: 12, x: [4.25, 3.15], y: 1},
  {id: 13, x: [4.55, 4.65], y: 1},
  {id: 14, x: [4.95, 3.85], y: 1},
  {id: 15, x: [3.65, 4.90], y: 1},
  {id: 16, x: [5.35, 5.10], y: 1},
];

// Interleaved display sequence for Scene 23 (indicator scan ribbon): 16 samples mixing y=0 and y=1 cleanly.
export const SCAN_ORDER: readonly TumorSample[] = [
  TUMOR_DATA[9],  // 1: y=1
  TUMOR_DATA[0],  // 2: y=0
  TUMOR_DATA[1],  // 3: y=0
  TUMOR_DATA[10], // 4: y=1
  TUMOR_DATA[2],  // 5: y=0
  TUMOR_DATA[11], // 6: y=1
  TUMOR_DATA[3],  // 7: y=0
  TUMOR_DATA[4],  // 8: y=0
  TUMOR_DATA[12], // 9: y=1
  TUMOR_DATA[5],  // 10: y=0
  TUMOR_DATA[13], // 11: y=1
  TUMOR_DATA[6],  // 12: y=0
  TUMOR_DATA[14], // 13: y=1
  TUMOR_DATA[7],  // 14: y=0
  TUMOR_DATA[8],  // 15: y=0
  TUMOR_DATA[15], // 16: y=1
];

// ---------------------------------------------------------------------------
// 2×2 Matrix Algebra & Exact Closed-Form GDA MLE on TUMOR_DATA
// ---------------------------------------------------------------------------

export function det2(m: Mat2): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

export function inv2(m: Mat2): Mat2 {
  const d = det2(m);
  const invD = 1 / (Math.abs(d) > 1e-9 ? d : 1e-9);
  return [
    [m[1][1] * invD, -m[0][1] * invD],
    [-m[1][0] * invD, m[0][0] * invD],
  ];
}

export function matVec2(m: Mat2, v: Vec2): Vec2 {
  return [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
}

export function dot2(a: Vec2, b: Vec2): number {
  return a[0] * b[0] + a[1] * b[1];
}

export function quadForm2(v: Vec2, invS: Mat2): number {
  return v[0] * (invS[0][0] * v[0] + invS[0][1] * v[1]) + v[1] * (invS[1][0] * v[0] + invS[1][1] * v[1]);
}

function computeGdaMle(data: readonly TumorSample[]) {
  const m = data.length;
  let c0 = 0;
  let c1 = 0;
  let s0x = 0;
  let s0y = 0;
  let s1x = 0;
  let s1y = 0;
  for (const pt of data) {
    if (pt.y === 0) {
      c0++;
      s0x += pt.x[0];
      s0y += pt.x[1];
    } else {
      c1++;
      s1x += pt.x[0];
      s1y += pt.x[1];
    }
  }
  const phi = c1 / m;
  const mu0: Vec2 = [s0x / c0, s0y / c0];
  const mu1: Vec2 = [s1x / c1, s1y / c1];

  let cxx = 0;
  let cxy = 0;
  let cyy = 0;
  for (const pt of data) {
    const mu = pt.y === 0 ? mu0 : mu1;
    const dx = pt.x[0] - mu[0];
    const dy = pt.x[1] - mu[1];
    cxx += dx * dx;
    cxy += dx * dy;
    cyy += dy * dy;
  }
  const sigma: Mat2 = [
    [cxx / m, cxy / m],
    [cxy / m, cyy / m],
  ];
  const sigmaInv = inv2(sigma);
  const diff: Vec2 = [mu1[0] - mu0[0], mu1[1] - mu0[1]];
  const w = matVec2(sigmaInv, diff);
  const b =
    -0.5 * quadForm2(mu1, sigmaInv) +
    0.5 * quadForm2(mu0, sigmaInv) +
    Math.log(phi / (1 - phi));

  return {m, c0, c1, phi, mu0, mu1, sigma, sigmaInv, w, b};
}

export const GDA_FIT = computeGdaMle(TUMOR_DATA);

// Exact logistic regression batch gradient ascent snapshots on TUMOR_DATA (Scene 28).
// Starting from an off-angle random line so steps 0 -> 1 -> 2 -> 4 -> 20 visibly sweep and converge
// to a slightly steeper boundary than closed-form GDA (genuine discriminative vs generative gap).
export type LinearBoundary = {readonly w: Vec2; readonly b: number};

function computeLogisticTrajectory(data: readonly TumorSample[]): readonly LinearBoundary[] {
  const mx = data.reduce((acc, p) => acc + p.x[0], 0) / data.length;
  const my = data.reduce((acc, p) => acc + p.x[1], 0) / data.length;
  let w0 = -0.35;
  let w1 = 0.72;
  let b = 0.35;
  const lr = 0.22;
  const toRaw = (cw0: number, cw1: number, cb: number): LinearBoundary => ({
    w: [cw0, cw1],
    b: cb - cw0 * mx - cw1 * my,
  });
  const out: LinearBoundary[] = [toRaw(w0, w1, b)];
  for (let step = 1; step <= 28; step++) {
    let g0 = 0;
    let g1 = 0;
    let gb = 0;
    for (const pt of data) {
      const cx = pt.x[0] - mx;
      const cy = pt.x[1] - my;
      const z = w0 * cx + w1 * cy + b;
      const p = 1 / (1 + Math.exp(-z));
      const err = pt.y - p;
      g0 += err * cx;
      g1 += err * cy;
      gb += err;
    }
    w0 += lr * g0;
    w1 += lr * g1;
    b += lr * gb;
    out.push(toRaw(w0, w1, b));
  }
  return out;
}

export const LR_TRAJECTORY = computeLogisticTrajectory(TUMOR_DATA);

/** Smoothly interpolate Logistic Regression boundary along continuous floating-point step index. */
export function sampleLrBoundary(stepFloat: number): LinearBoundary {
  const maxIdx = LR_TRAJECTORY.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, stepFloat));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(maxIdx, i0 + 1);
  const f = clamped - i0;
  const a = LR_TRAJECTORY[i0];
  const c = LR_TRAJECTORY[i1];
  return {
    w: [mix(a.w[0], c.w[0], f), mix(a.w[1], c.w[1], f)],
    b: mix(a.b, c.b, f),
  };
}

/** Clip linear boundary w[0]*x + w[1]*y + b = 0 against a 2D axis box [xMin,xMax]×[yMin,yMax]. */
export function clipLineToBox(
  line: LinearBoundary,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
): readonly [Vec2, Vec2] | null {
  const [x0, x1] = xRange;
  const [y0, y1] = yRange;
  const [wx, wy] = line.w;
  const b = line.b;
  const pts: Vec2[] = [];
  const pushIfNew = (px: number, py: number) => {
    for (const q of pts) {
      if (Math.hypot(q[0] - px, q[1] - py) < 1e-4) return;
    }
    pts.push([px, py]);
  };
  if (Math.abs(wy) > 1e-6) {
    const ya = -(wx * x0 + b) / wy;
    if (ya >= y0 - 1e-5 && ya <= y1 + 1e-5) pushIfNew(x0, Math.max(y0, Math.min(y1, ya)));
    const yb = -(wx * x1 + b) / wy;
    if (yb >= y0 - 1e-5 && yb <= y1 + 1e-5) pushIfNew(x1, Math.max(y0, Math.min(y1, yb)));
  }
  if (Math.abs(wx) > 1e-6) {
    const xa = -(wy * y0 + b) / wx;
    if (xa >= x0 - 1e-5 && xa <= x1 + 1e-5) pushIfNew(Math.max(x0, Math.min(x1, xa)), y0);
    const xb = -(wy * y1 + b) / wx;
    if (xb >= x0 - 1e-5 && xb <= x1 + 1e-5) pushIfNew(Math.max(x0, Math.min(x1, xb)), y1);
  }
  if (pts.length < 2) return null;
  // Sort left-to-right (then bottom-to-top) for consistent animation direction
  pts.sort((p, q) => (Math.abs(p[0] - q[0]) > 1e-4 ? p[0] - q[0] : p[1] - q[1]));
  return [pts[0], pts[pts.length - 1]];
}

// ---------------------------------------------------------------------------
// 2D Gaussian Contours & 3D Twin-Gaussian Flagship Geometry (Scenes 21, 25, 28, 29, 30)
// ---------------------------------------------------------------------------

/** Exact 2×2 symmetric eigendecomposition for drawing Mahalanobis covariance ellipses. */
export function eigen2Symmetric(s: Mat2): {
  readonly l1: number;
  readonly l2: number;
  readonly angle: number;
} {
  const a = s[0][0];
  const b = s[0][1];
  const d = s[1][1];
  const tr = a + d;
  const disc = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * b * b));
  const l1 = Math.max(1e-6, 0.5 * (tr + disc));
  const l2 = Math.max(1e-6, 0.5 * (tr - disc));
  const angle = 0.5 * Math.atan2(2 * b, a - d);
  return {l1, l2, angle};
}

/** Generate closed 2D Mahalanobis contour points (x-mu)^T Sigma^{-1} (x-mu) = radius^2. */
export function ellipsePoints2D(
  mu: Vec2,
  sigma: Mat2,
  radius = 1,
  segs = 64,
): readonly Vec2[] {
  const {l1, l2, angle} = eigen2Symmetric(sigma);
  const rx = radius * Math.sqrt(l1);
  const ry = radius * Math.sqrt(l2);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Vec2[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ux = rx * Math.cos(th);
    const uy = ry * Math.sin(th);
    pts.push([mu[0] + ux * ca - uy * sa, mu[1] + ux * sa + uy * ca]);
  }
  return pts;
}

/** Normalized 2D Gaussian PDF evaluated at (x, y). */
export function bivarGaussianPdf(x: number, y: number, mu: Vec2, sigma: Mat2): number {
  const d = Math.max(1e-6, det2(sigma));
  const inv = inv2(sigma);
  const dx = x - mu[0];
  const dy = y - mu[1];
  const q = dx * (inv[0][0] * dx + inv[0][1] * dy) + dy * (inv[1][0] * dx + inv[1][1] * dy);
  return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(d));
}

// Canonical 3D twin-Gaussian parameters for Flagship Scenes 21, 29, 30 (world coords [-2.8, 2.8] × [-2.4, 2.4]).
export const BELL_MU0: Vec2 = [-1.12, -0.35];
export const BELL_MU1: Vec2 = [1.12, 0.35];

// Shared tilted covariance (positively correlated): produces a striking diagonal ridge & crisp linear seam!
export const BELL_SIGMA_SHARED: Mat2 = [
  [0.62, 0.24],
  [0.24, 0.54],
];

// Separate covariances for Scene 30 (QDA):
// Class 0 stays compact & mildly tilted; Class 1 expands & rotates counter-diagonally -> dramatic parabolic/hyperbolic seam!
export const BELL_SIGMA0_SEP: Mat2 = [
  [0.44, 0.14],
  [0.14, 0.38],
];

export const BELL_SIGMA1_SEP: Mat2 = [
  [1.32, -0.46],
  [-0.46, 0.96],
];

/** Smoothly morph a 2×2 positive-definite covariance matrix between A and B. */
export function mixMat2(a: Mat2, b: Mat2, t: number): Mat2 {
  return [
    [mix(a[0][0], b[0][0], t), mix(a[0][1], b[0][1], t)],
    [mix(a[1][0], b[1][0], t), mix(a[1][1], b[1][1], t)],
  ];
}

/** Log-odds ratio log( p(x|y=1)*phi / (p(x|y=0)*(1-phi)) ) for arbitrary (Sigma0, Sigma1). */
export function gdaLogOdds2D(
  x: number,
  y: number,
  mu0: Vec2,
  mu1: Vec2,
  s0: Mat2,
  s1: Mat2,
  phi = 0.5,
): number {
  const inv0 = inv2(s0);
  const inv1 = inv2(s1);
  const q0 = quadForm2([x - mu0[0], y - mu0[1]], inv0);
  const q1 = quadForm2([x - mu1[0], y - mu1[1]], inv1);
  const logDetTerm = 0.5 * Math.log(Math.max(1e-9, det2(s0)) / Math.max(1e-9, det2(s1)));
  return -0.5 * q1 + 0.5 * q0 + logDetTerm + Math.log(phi / (1 - phi));
}

/**
 * Trace the exact zero-contour gdaLogOdds2D(x, y) = 0 inside [xMin,xMax] × [yMin,yMax]
 * using analytical quadratic root solving along vertical slices (y -> x) for razor-smooth
 * continuous morphing from a straight line (shared Sigma) to a glowing quadratic conic (separate Sigmas).
 */
export function traceDecisionBoundary2D(
  mu0: Vec2,
  mu1: Vec2,
  s0: Mat2,
  s1: Mat2,
  phi: number,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  samples = 88,
): readonly Vec2[] {
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;
  const inv0 = inv2(s0);
  const inv1 = inv2(s1);
  const logConst =
    0.5 * Math.log(Math.max(1e-9, det2(s0)) / Math.max(1e-9, det2(s1))) +
    Math.log(phi / (1 - phi));

  // For fixed y, f(x) = A x^2 + B x + C = 0 where f(x) = 0.5*(q0 - q1) + logConst
  const d00 = 0.5 * (inv0[0][0] - inv1[0][0]);
  const d01 = inv0[0][1] - inv1[0][1];
  const d11 = 0.5 * (inv0[1][1] - inv1[1][1]);

  const pts: Vec2[] = [];
  // Track the branch separating mu0 (negative x) and mu1 (positive x) smoothly across y
  for (let i = 0; i <= samples; i++) {
    const y = mix(yMin, yMax, i / samples);
    const dy0 = y - mu0[1];
    const dy1 = y - mu1[1];
    // q0(x,y) = inv0[0][0]*(x-mu0x)^2 + 2*inv0[0][1]*(x-mu0x)*dy0 + inv0[1][1]*dy0^2
    const A = d00;
    const B =
      inv0[0][0] * -mu0[0] +
      inv0[0][1] * dy0 -
      (inv1[0][0] * -mu1[0] + inv1[0][1] * dy1);
    const C =
      0.5 *
        (inv0[0][0] * mu0[0] * mu0[0] -
          2 * inv0[0][1] * mu0[0] * dy0 +
          inv0[1][1] * dy0 * dy0) -
      0.5 *
        (inv1[0][0] * mu1[0] * mu1[0] -
          2 * inv1[0][1] * mu1[0] * dy1 +
          inv1[1][1] * dy1 * dy1) +
      logConst;

    let chosen: number | null = null;
    if (Math.abs(A) < 1e-6) {
      if (Math.abs(B) > 1e-6) {
        const xRoot = -C / B;
        if (xRoot >= xMin && xRoot <= xMax) chosen = xRoot;
      }
    } else {
      const disc = B * B - 4 * A * C;
      if (disc >= 0) {
        const sq = Math.sqrt(disc);
        const r1 = (-B - sq) / (2 * A);
        const r2 = (-B + sq) / (2 * A);
        // Pick the root closest to the midpoint/separator between mu0 and mu1 (the main branch)
        const cands = [r1, r2].filter(r => r >= xMin && r <= xMax);
        if (cands.length === 1) {
          chosen = cands[0];
        } else if (cands.length === 2) {
          // Prefer the root where the boundary passes between mu0 and mu1 (closer to x = 0.05)
          chosen = Math.abs(cands[0] - 0.05) <= Math.abs(cands[1] - 0.05) ? cands[0] : cands[1];
        }
      }
    }
    if (chosen !== null) {
      pts.push([chosen, y]);
    }
  }
  return pts;
}

/** Clip an arbitrary 2D polyline to screen bounds cleanly. */
export function clampScreenPoints(pts: readonly Point[], xMin: number, xMax: number, yMin: number, yMax: number): Point[] {
  return pts.map(([x, y]) => [
    Math.max(xMin, Math.min(xMax, x)),
    Math.max(yMin, Math.min(yMax, y)),
  ]);
}
