// Act 5 mathematical data & exact trajectories for CS229-L02 (Matrix Derivatives & Trace Calculus).
import type {Vec3} from '../../cinema3d';

/** Convex quadratic loss bowl J(t0, t1) = 0.42 t0^2 + 0.24 t1^2 + 0.14 t0 t1. */
export function bowlLoss(t0: number, t1: number): number {
  return 0.42 * t0 * t0 + 0.24 * t1 * t1 + 0.14 * t0 * t1;
}

/** Precomputed exact gradient-descent trajectory descending the 3D quadratic bowl from (-1.62, 1.38). */
export const GD_BOWL_TRAIL: readonly Vec3[] = (() => {
  const pts: Vec3[] = [];
  let x = -1.62;
  let y = 1.38;
  const lr = 0.26;
  for (let i = 0; i <= 26; i++) {
    pts.push([x, y, bowlLoss(x, y) + 0.035]);
    const gx = 0.84 * x + 0.14 * y;
    const gy = 0.48 * y + 0.14 * x;
    x -= lr * gx;
    y -= lr * gy;
  }
  return pts;
})();

/** Parabolic golden one-step jump arc soaring from the initial parameter point straight to theta* = (0, 0). */
export function oneStepJumpArc(steps = 48): Vec3[] {
  const [x0, y0, z0] = GD_BOWL_TRAIL[0];
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = x0 * (1 - u);
    const y = y0 * (1 - u);
    const zBase = z0 * (1 - u) + 0.04 * u;
    const arch = 1.25 * Math.sin(u * Math.PI);
    pts.push([x, y, zBase + arch]);
  }
  return pts;
}

/** Elliptical level contour on the 3D bowl at height level c. */
export function bowlContour3D(level: number, segs = 64): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const q = 0.42 * ux * ux + 0.24 * uy * uy + 0.14 * ux * uy;
    const r = Math.sqrt(level / Math.max(1e-6, q));
    pts.push([r * ux, r * uy, level + 0.02]);
  }
  return pts;
}

/** Four-line Normal Equations preview lines (real math — zero grey placeholder bars). */
export const FOUR_LINE_PREVIEW: readonly {readonly step: string; readonly latex: string}[] = [
  {step: '1', latex: 'J(\\theta) = \\tfrac{1}{2}(X\\theta - y)^T(X\\theta - y)'},
  {step: '2', latex: '\\nabla_\\theta J(\\theta) = \\nabla_\\theta \\operatorname{tr}\\!\\left(\\tfrac{1}{2}\\theta^T X^T X \\theta - y^T X \\theta\\right)'},
  {step: '3', latex: 'X^T X \\theta - X^T y = 0'},
  {step: '4', latex: '\\theta^* = (X^T X)^{-1} X^T y'},
];

/** Sample 4x4 numeric matrix entries for s05 & s06 trace prism visualizations. */
export const TRACE_MAT_4X4: readonly (readonly number[])[] = [
  [4, -2, 7, 1],
  [3, 9, -5, 6],
  [-1, 8, 5, -4],
  [2, -3, 6, 7],
];

/** Sum of main diagonal: 4 + 9 + 5 + 7 = 25. */
export const TRACE_SUM_4X4 = 25;

/** Asymmetric 3x3 symbolic labels for s09 transpose-derivative commutative diagram. */
export const SYM_3X3_IDX: readonly (readonly [number, number])[] = [
  [1, 1], [1, 2], [1, 3],
  [2, 1], [2, 2], [2, 3],
  [3, 1], [3, 2], [3, 3],
];
