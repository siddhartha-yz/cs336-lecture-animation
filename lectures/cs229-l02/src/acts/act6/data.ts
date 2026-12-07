// Ground-truth numerical data and 3D mathematical surfaces for CS229 L02 Act 6.
// All Portland housing rows & fitted parameters strictly match intake/cs229-l02/sources.md.
import type {Vec3} from '../../cinema3d';

export type PortlandRow = {
  readonly idx: number;
  readonly x0: number;
  readonly sqft: number;
  readonly sqm: number;
  readonly beds: number;
  readonly priceK: number;
  readonly predK: number;
};

// Fitted CS229 dual-feature coefficients: theta0 = 89.60, theta1 = 0.1392, theta2 = -8.738
export const PORTLAND_SAMPLE: readonly PortlandRow[] = [
  {idx: 1, x0: 1, sqft: 2104, sqm: 195.5, beds: 3, priceK: 400, predK: 356.3},
  {idx: 2, x0: 1, sqft: 1600, sqm: 148.6, beds: 3, priceK: 330, predK: 286.1},
  {idx: 3, x0: 1, sqft: 2400, sqm: 223.0, beds: 3, priceK: 369, predK: 397.5},
  {idx: 4, x0: 1, sqft: 1416, sqm: 131.6, beds: 2, priceK: 232, predK: 269.2},
  {idx: 5, x0: 1, sqft: 3000, sqm: 278.7, beds: 4, priceK: 540, predK: 472.2},
];

// Single-feature scatter cloud (16 representative Portland points matching main_notes.pdf trend)
export const PORTLAND_SCATTER: readonly (readonly [sqft: number, priceK: number])[] = [
  [1000, 170],
  [1236, 200],
  [1416, 232],
  [1494, 243],
  [1600, 330],
  [1767, 253],
  [1852, 300],
  [1985, 300],
  [2104, 400],
  [2200, 475],
  [2400, 369],
  [2567, 314],
  [2637, 500],
  [3000, 540],
  [3137, 580],
  [3890, 574],
];

// Convex quadratic loss bowl J(u, v) for s05, s07, s10 (exact unique minimum at (0, 0))
export function convexBowlZ(u: number, v: number): number {
  return 0.22 + 0.46 * u * u + 0.30 * v * v + 0.12 * u * v;
}

// Singular collapse surface for s08: morph=0 -> strictly convex bowl; morph=1 -> flat-bottom trough
// along eigen-axis q = (u - v) / sqrt(2) with curved wall along p = (u + v) / sqrt(2).
export function morphTroughZ(u: number, v: number, morph: number): number {
  const s = 0.70710678;
  const p = (u + v) * s;
  const q = (u - v) * s;
  return 0.18 + 0.56 * p * p + (1 - morph) * 0.50 * q * q;
}

// Smooth BGD descent trajectory on convexBowlZ from (-1.38, 1.18) -> (0, 0)
export function bgdBowlTrajectory(steps = 44): Vec3[] {
  const pts: Vec3[] = [];
  let u = -1.38;
  let v = 1.18;
  const lr = 0.14;
  for (let i = 0; i <= steps; i++) {
    pts.push([u, v, convexBowlZ(u, v) + 0.03]);
    const gu = 0.92 * u + 0.12 * v;
    const gv = 0.60 * v + 0.12 * u;
    u -= lr * gu;
    v -= lr * gv;
  }
  return pts;
}

// Deterministic noisy SGD trajectory spiraling into (0, 0) for s10 mini bowl
export function sgdBowlTrajectory(steps = 52): Vec3[] {
  const pts: Vec3[] = [];
  let u = 1.32;
  let v = 1.12;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const amp = 0.16 * (1 - 0.58 * f);
    const du = amp * Math.sin(i * 1.95 + 0.4);
    const dv = amp * Math.cos(i * 2.45 - 0.7);
    const cu = u + du;
    const cv = v + dv;
    pts.push([cu, cv, convexBowlZ(cu, cv) + 0.04]);
    u *= 0.935;
    v *= 0.935;
  }
  return pts;
}

// Golden exact one-step leap arc from arbitrary starting point straight into (0, 0, zMin)
export function normalLeapArc(t: number, segs = 40): Vec3[] {
  const pts: Vec3[] = [];
  const u0 = -1.38;
  const v0 = 1.18;
  const z0 = convexBowlZ(u0, v0) + 0.04;
  const z1 = convexBowlZ(0, 0) + 0.04;
  const count = Math.max(2, Math.round(segs * Math.min(1, Math.max(0.02, t))));
  for (let i = 0; i <= count; i++) {
    const s = (i / count) * t;
    const u = u0 * (1 - s);
    const v = v0 * (1 - s);
    const arch = 1.18 * Math.sin(Math.PI * s);
    const z = z0 * (1 - s) + z1 * s + arch;
    pts.push([u, v, z]);
  }
  return pts;
}

// 3D Column-Space geometry for flagship s06 (R^m subspace spanned by x1, x2)
// Carefully chosen so origin -> yHat sweeps boldly right across col(X), separating y, yHat, and vertical e!
export const COLSPACE_3D = Object.freeze({
  origin: [-0.48, 0.25, 0] as Vec3,
  x1: [1.35, 1.05, 0] as Vec3,
  x2: [-1.62, -0.78, 0] as Vec3,
  yHat: [1.18, -0.34, 0] as Vec3,
  yTrue: [1.18, -0.34, 1.78] as Vec3,
  obliqueA: [1.72, 0.65, 0] as Vec3,
  obliqueB: [-0.08, -1.08, 0] as Vec3,
});

// Normalized Gaussian PDF for s10 closing prelude
export function gaussianBell(x: number): number {
  return Math.exp(-0.5 * x * x);
}
