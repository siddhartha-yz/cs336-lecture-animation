// Mathematical data, real Softmax GD simulation, Voronoi half-plane clipper,
// and 3D probability simplex geometry for Stanford CS229 L04 · Act 6 (Scenes 51–60).
import {mix, type Point} from '../../stage';
import type {Vec3} from '../../cinema3d';

export type ClassIdx = 0 | 1 | 2; // 0: Triangle (cyan), 1: Square (purple), 2: Circle (green)

export type Sample2D = {
  readonly x1: number;
  readonly x2: number;
  readonly cls: ClassIdx;
  readonly featured?: boolean;
};

// Scene 51 & 55 canonical predicted distribution p_hat(y|x) and one-hot p(y)
export const PRED_PROBS: readonly [number, number, number] = [0.42, 0.35, 0.23];
export const ONE_HOT_TRI: readonly [number, number, number] = [1.0, 0.0, 0.0];

// Scene 52: Cross-entropy negative log loss -ln(q)
export function negLog(q: number): number {
  return -Math.log(Math.max(1e-4, q));
}

// Scene 54: 3D globally convex loss bowl l(theta_1, theta_2)
export function convexBowlZ(u: number, v: number): number {
  return 0.26 * (u * u + 1.15 * v * v + 0.18 * u * v) + 0.12 * Math.log(1 + Math.exp(0.45 * u - 0.35 * v));
}

// ---------------------------------------------------------------------------
// Scene 57: Real 3-class Softmax Regression trained via batch GD (100 steps)
// ---------------------------------------------------------------------------
export const SOFTMAX_SAMPLES: readonly Sample2D[] = [
  // Class 0: Cyan Triangles (upper-left quadrant)
  {x1: -1.45, x2: 1.25, cls: 0},
  {x1: -1.10, x2: 1.48, cls: 0},
  {x1: -0.78, x2: 0.92, cls: 0, featured: true},
  {x1: -1.62, x2: 0.52, cls: 0},
  {x1: -0.95, x2: 0.42, cls: 0},
  {x1: -1.32, x2: 0.88, cls: 0},
  {x1: -0.45, x2: 1.38, cls: 0},
  {x1: -1.78, x2: 1.05, cls: 0},
  // Class 1: Purple Squares (upper-right / mid-right quadrant)
  {x1: 1.35, x2: 1.18, cls: 1},
  {x1: 0.92, x2: 1.42, cls: 1},
  {x1: 1.62, x2: 0.68, cls: 1},
  {x1: 0.72, x2: 0.78, cls: 1},
  {x1: 1.18, x2: 0.45, cls: 1},
  {x1: 1.75, x2: 1.10, cls: 1},
  {x1: 0.55, x2: 1.22, cls: 1},
  {x1: 1.38, x2: 0.08, cls: 1},
  // Class 2: Green Circles (lower half)
  {x1: -0.48, x2: -1.18, cls: 2},
  {x1: 0.12, x2: -1.42, cls: 2},
  {x1: 0.65, x2: -1.08, cls: 2},
  {x1: -0.92, x2: -0.82, cls: 2},
  {x1: 0.35, x2: -0.68, cls: 2},
  {x1: -0.15, x2: -0.95, cls: 2},
  {x1: 1.05, x2: -1.28, cls: 2},
  {x1: -1.18, x2: -1.35, cls: 2},
];

export type Theta3 = readonly [
  readonly [number, number, number], // [w1, w2, b] for class 0 (Triangle)
  readonly [number, number, number], // [w1, w2, b] for class 1 (Square)
  readonly [number, number, number], // [w1, w2, b] for class 2 (Circle)
];

export type GdStep = {
  readonly iter: number;
  readonly theta: Theta3;
  readonly loss: number;
  readonly probeProbs: readonly [number, number, number];
};

function softmax3(t0: number, t1: number, t2: number): [number, number, number] {
  const m = Math.max(t0, t1, t2);
  const e0 = Math.exp(t0 - m);
  const e1 = Math.exp(t1 - m);
  const e2 = Math.exp(t2 - m);
  const s = e0 + e1 + e2;
  return [e0 / s, e1 / s, e2 / s];
}

// Compute real deterministic 100-iteration Softmax GD trajectory once at module load
function runSoftmaxGd(steps = 100): GdStep[] {
  // Deliberately skewed initialization so decision boundaries visibly rotate into place
  let th: [number, number, number][] = [
    [0.22, -0.34, 0.10],
    [-0.28, -0.22, -0.04],
    [0.06, 0.56, -0.06],
  ];
  const lr = 0.24;
  const featured = SOFTMAX_SAMPLES.find(s => s.featured)!;
  const out: GdStep[] = [];

  for (let it = 0; it <= steps; it++) {
    let loss = 0;
    const grad: [number, number, number][] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (const s of SOFTMAX_SAMPLES) {
      const t0 = th[0][0] * s.x1 + th[0][1] * s.x2 + th[0][2];
      const t1 = th[1][0] * s.x1 + th[1][1] * s.x2 + th[1][2];
      const t2 = th[2][0] * s.x1 + th[2][1] * s.x2 + th[2][2];
      const p = softmax3(t0, t1, t2);
      loss += -Math.log(Math.max(1e-7, p[s.cls]));
      for (let c = 0; c < 3; c++) {
        const diff = p[c] - (s.cls === c ? 1 : 0);
        grad[c][0] += diff * s.x1;
        grad[c][1] += diff * s.x2;
        grad[c][2] += diff;
      }
    }
    const ft0 = th[0][0] * featured.x1 + th[0][1] * featured.x2 + th[0][2];
    const ft1 = th[1][0] * featured.x1 + th[1][1] * featured.x2 + th[1][2];
    const ft2 = th[2][0] * featured.x1 + th[2][1] * featured.x2 + th[2][2];
    const fp = softmax3(ft0, ft1, ft2);

    out.push({
      iter: it,
      theta: [
        [th[0][0], th[0][1], th[0][2]],
        [th[1][0], th[1][1], th[1][2]],
        [th[2][0], th[2][1], th[2][2]],
      ],
      loss: loss / SOFTMAX_SAMPLES.length,
      probeProbs: fp,
    });

    const invM = 1 / SOFTMAX_SAMPLES.length;
    th = th.map((row, c) => [
      row[0] - lr * grad[c][0] * invM,
      row[1] - lr * grad[c][1] * invM,
      row[2] - lr * grad[c][2] * invM,
    ]);
  }
  return out;
}

export const GD_HISTORY: readonly GdStep[] = runSoftmaxGd(100);

/** Smooth floating-point interpolation along the 100-step Softmax GD trajectory (zero frame snap). */
export function sampleGdState(u: number): GdStep {
  const clamped = Math.max(0, Math.min(1, u));
  const fIdx = clamped * (GD_HISTORY.length - 1);
  const i0 = Math.min(GD_HISTORY.length - 1, Math.floor(fIdx));
  const i1 = Math.min(GD_HISTORY.length - 1, i0 + 1);
  const frac = fIdx - i0;
  const a = GD_HISTORY[i0];
  const b = GD_HISTORY[i1];
  const lerpRow = (r0: readonly [number, number, number], r1: readonly [number, number, number]): readonly [number, number, number] => [
    mix(r0[0], r1[0], frac),
    mix(r0[1], r1[1], frac),
    mix(r0[2], r1[2], frac),
  ];
  const p0 = mix(a.probeProbs[0], b.probeProbs[0], frac);
  const p1 = mix(a.probeProbs[1], b.probeProbs[1], frac);
  const p2 = Math.max(0, 1 - p0 - p1);
  return {
    iter: mix(a.iter, b.iter, frac),
    theta: [
      lerpRow(a.theta[0], b.theta[0]),
      lerpRow(a.theta[1], b.theta[1]),
      lerpRow(a.theta[2], b.theta[2]),
    ],
    loss: mix(a.loss, b.loss, frac),
    probeProbs: [p0, p1, p2],
  };
}

/**
 * Sutherland-Hodgman half-plane clipper for exact 2D Softmax Voronoi regions:
 * retains points where a*x + b*y + c >= 0.
 */
export function clipPolyHalfPlane(
  poly: readonly Point[],
  a: number,
  b: number,
  c: number,
): Point[] {
  if (poly.length === 0) return [];
  const out: Point[] = [];
  const evalPt = (p: Point) => a * p[0] + b * p[1] + c;
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dc = evalPt(curr);
    const dn = evalPt(next);
    if (dc >= 0) out.push(curr);
    if ((dc >= 0 && dn < 0) || (dc < 0 && dn >= 0)) {
      const t = dc / (dc - dn);
      out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
    }
  }
  return out;
}

/** Compute exact polygonal Voronoi decision region for class `cls` inside [xMin, xMax] x [yMin, yMax]. */
export function softmaxVoronoiRegion(
  theta: Theta3,
  cls: ClassIdx,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): Point[] {
  let poly: Point[] = [
    [xMin, yMin],
    [xMax, yMin],
    [xMax, yMax],
    [xMin, yMax],
  ];
  const mine = theta[cls];
  for (let other = 0; other < 3; other++) {
    if (other === cls) continue;
    const theirs = theta[other];
    poly = clipPolyHalfPlane(poly, mine[0] - theirs[0], mine[1] - theirs[1], mine[2] - theirs[2]);
  }
  return poly;
}

/** Find the exact triple point where all 3 Softmax logits tie (or null if parallel). */
export function softmaxTriplePoint(theta: Theta3): Point | null {
  const a1 = theta[0][0] - theta[1][0];
  const b1 = theta[0][1] - theta[1][1];
  const c1 = theta[1][2] - theta[0][2];
  const a2 = theta[0][0] - theta[2][0];
  const b2 = theta[0][1] - theta[2][1];
  const c2 = theta[2][2] - theta[0][2];
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-6) return null;
  return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
}

// ---------------------------------------------------------------------------
// 3D Probability Simplex Delta^2 coordinates in R^3:
// e_tri = (1, 0, 0), e_sq = (0, 1, 0), e_cir = (0, 0, 1)
// ---------------------------------------------------------------------------
export const SIMPLEX_V0: Vec3 = [1, 0, 0];
export const SIMPLEX_V1: Vec3 = [0, 1, 0];
export const SIMPLEX_V2: Vec3 = [0, 0, 1];

export function simplexPoint(p0: number, p1: number, p2: number): Vec3 {
  return [p0, p1, p2];
}

// Scene 60: 3D bimodal Gaussian densities for Generative Learning preview
export function gaussPeakA(u: number, v: number): number {
  const dx = u + 0.85;
  const dy = v - 0.32;
  return 1.38 * Math.exp(-0.92 * (dx * dx + 1.15 * dy * dy - 0.35 * dx * dy));
}

export function gaussPeakB(u: number, v: number): number {
  const dx = u - 0.85;
  const dy = v + 0.28;
  return 1.24 * Math.exp(-0.85 * (1.12 * dx * dx + dy * dy + 0.30 * dx * dy));
}
