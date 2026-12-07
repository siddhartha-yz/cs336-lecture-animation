// Mathematical geometry & choreography data for CS229-L06 Act 5 (Lagrange Duality & Slater Strong Duality).
import type {Point} from '../../stage';
import type {Vec3} from '../../cinema3d';

// ---------------------------------------------------------------------------
// Scene 41: Exact analytical ellipse contours + externally tangent constraint h(w) = 0
// ---------------------------------------------------------------------------
export const S41 = (() => {
  const c1 = -0.58;
  const c2 = 0.36;
  const phi = 0.36;
  const a = 1.55;
  const b = 1.02;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);

  const toWorld = (u: number, v: number): Point => [
    c1 + u * cp - v * sp,
    c2 + u * sp + v * cp,
  ];

  // Exact tangent point on level set r = 1.0 (f(w*) = 1.0)
  const tau = -0.64;
  const uStar = a * Math.cos(tau);
  const vStar = b * Math.sin(tau);
  const wStar = toWorld(uStar, vStar);

  // Exact outward gradient nabla f(w*)
  const dfdu = (2 * uStar) / (a * a);
  const dfdv = (2 * vStar) / (b * b);
  const gx = dfdu * cp - dfdv * sp;
  const gy = dfdu * sp + dfdv * cp;
  const gLen = Math.hypot(gx, gy) || 1;
  const nx = gx / gLen;
  const ny = gy / gLen;
  const tx = -ny;
  const ty = nx;

  // Level-set ellipses (radii scaling factors)
  const levels = [0.34, 0.56, 0.78, 1.0, 1.24, 1.48] as const;

  const ellipsePts = (scale: number, segs = 96): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      pts.push(toWorld(scale * a * Math.cos(th), scale * b * Math.sin(th)));
    }
    return pts;
  };

  // Smooth constraint curve h(w) = 0 curving away from center (+n) so w* is true constrained minimum
  const kappa = 0.24;
  const constraintPt = (s: number): Point => [
    wStar[0] + s * tx + kappa * s * s * nx,
    wStar[1] + s * ty + kappa * s * s * ny,
  ];

  return {
    center: [c1, c2] as Point,
    wStar,
    nUnit: [nx, ny] as Point,
    tUnit: [tx, ty] as Point,
    levels,
    ellipsePts,
    constraintPt,
  };
})();

// ---------------------------------------------------------------------------
// Scene 42: Compact 2D feasible half-space + equality line geometry
// ---------------------------------------------------------------------------
export const S42_FEASIBLE = {
  // Feasible polygon in math coords x in [-2.6, 2.6], y in [-1.8, 1.8]
  poly: [
    [-2.4, -1.6],
    [1.15, -1.6],
    [0.55, 0.92],
    [-2.4, 0.28],
  ] as readonly Point[],
  // Inequality boundary g1(w) = 0 (right wall)
  g1Line: [
    [1.32, -1.85],
    [0.34, 1.85],
  ] as readonly [Point, Point],
  // Inequality boundary g2(w) = 0 (top wall)
  g2Line: [
    [-2.5, 0.26],
    [2.3, 1.30],
  ] as readonly [Point, Point],
  // Equality constraint h1(w) = 0 passing through feasible region
  hLine: [
    [-2.35, -0.78],
    [2.15, 0.56],
  ] as readonly [Point, Point],
  optPt: [0.76, 0.14] as Point,
};

// ---------------------------------------------------------------------------
// Scenes 44 & 45: Exact 1D primal objective f(w) & constraint g(w) = w - 2 <= 0
// ---------------------------------------------------------------------------
export const S44_BOUNDARY_W = 2.0;
export function s44Objective(w: number): number {
  return 1.65 + 0.52 * (w - 0.55) * (w - 0.55);
}
export function s44ConstraintG(w: number): number {
  return w - S44_BOUNDARY_W;
}

// ---------------------------------------------------------------------------
// Scene 47: Exact affine family L(w_k, alpha) & concave dual lower envelope theta_D(alpha)
// Primal: f(w) = 0.65 w^2 + 2.0, g(w) = 2.0 - w <= 0 => p* = d* = 4.60 at w* = 2.0, alpha* = 2.60
// ---------------------------------------------------------------------------
export const S47_SAMPLE_W = [0.2, 0.8, 1.4, 2.0, 2.6, 3.2, 3.8] as const;
export const S47_ALPHA_STAR = 2.6;
export const S47_DUAL_STAR = 4.6;

export function s47AffineLine(w: number, alpha: number): number {
  return 0.65 * w * w + 2.0 + alpha * (2.0 - w);
}

export function s47ThetaD(alpha: number): number {
  return 2.0 + 2.0 * alpha - (alpha * alpha) / 2.6;
}

// ---------------------------------------------------------------------------
// Scene 48: 3D Lagrangian Saddle Surface L(w, alpha) for cinema3d.ts
// Convex valley along w in [-1.45, 1.45], concave arch along alpha in [-1.35, 1.35]
// ---------------------------------------------------------------------------
export const S48_W_RANGE: readonly [number, number] = [-1.42, 1.42];
export const S48_A_RANGE: readonly [number, number] = [-1.35, 1.35];

export function s48SaddleZ(w: number, a: number): number {
  return 0.54 * w * w - 0.46 * a * a;
}

export function s48CurveW(aFixed: number, steps = 56): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const w = S48_W_RANGE[0] + (S48_W_RANGE[1] - S48_W_RANGE[0]) * f;
    pts.push([w, aFixed, s48SaddleZ(w, aFixed)]);
  }
  return pts;
}

export function s48CurveAlpha(wFixed: number, steps = 56): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const a = S48_A_RANGE[0] + (S48_A_RANGE[1] - S48_A_RANGE[0]) * f;
    pts.push([wFixed, a, s48SaddleZ(wFixed, a)]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Scene 50: Linearly separable mini dataset for Slater strict feasibility rescaling
// Hyperplane w^T x + b = 0 is vertical-diagonal: 0.78*x1 + 0.62*x2 = 0
// ---------------------------------------------------------------------------
export const S50_POS_PTS: readonly Point[] = [
  [0.62, 0.55],
  [1.08, 0.32],
  [0.48, 1.02],
  [1.22, 0.88],
];

export const S50_NEG_PTS: readonly Point[] = [
  [-0.58, -0.52],
  [-1.02, -0.28],
  [-0.45, -1.04],
  [-1.18, -0.82],
];
