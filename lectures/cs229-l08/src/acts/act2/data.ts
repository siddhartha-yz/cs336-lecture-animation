// Pure mathematical geometry, deterministic vector families, and trajectory data for CS229-L08 Act 2.
import type {Point} from '../../stage';
import type {Vec3} from '../../cinema3d';

// ---------------------------------------------------------------------------
// 1. Non-convex contour ring generator (warped elliptical iso-loss curves)
// ---------------------------------------------------------------------------
export function contourRing(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  warp = 0.08,
  segs = 72,
): Point[] {
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const w = 1 + warp * Math.cos(3 * th - 0.6) + warp * 0.45 * Math.sin(2 * th + 0.4);
    const lx = rx * w * Math.cos(th);
    const ly = ry * w * Math.sin(th);
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 2. s01 · 12 per-example gradient vectors whose exact average is (150, -96)
//    (Pointing uphill-right; descent step is (-150, +96) toward the basin.)
// ---------------------------------------------------------------------------
export const FULL_GD_MEAN_VEC: readonly [number, number] = [150, -96];

const RAW_GD_DELTAS: readonly (readonly [number, number])[] = [
  [52, 48],
  [-44, 62],
  [68, -28],
  [-58, -36],
  [26, 74],
  [-32, -68],
  [76, 18],
  [-70, 24],
  [14, -56],
  [-24, 52],
  [44, -44],
  [-52, -46],
];

// Guarantee exact mathematical zero-mean perturbation so average === FULL_GD_MEAN_VEC.
export const FULL_GD_SAMPLE_VECS: readonly (readonly [number, number])[] = (() => {
  const n = RAW_GD_DELTAS.length;
  let sx = 0;
  let sy = 0;
  for (const [dx, dy] of RAW_GD_DELTAS) {
    sx += dx;
    sy += dy;
  }
  const mx = sx / n;
  const my = sy / n;
  return RAW_GD_DELTAS.map(
    ([dx, dy]) => [FULL_GD_MEAN_VEC[0] + dx - mx, FULL_GD_MEAN_VEC[1] + dy - my] as const,
  );
})();

// ---------------------------------------------------------------------------
// 3. s03 · 14 stochastic gradient vectors fanning out 360 deg (incl. backward)
//    whose exact vector mean equals MEAN_DESCENT_VEC = (186, 36).
// ---------------------------------------------------------------------------
export const UNBIASED_MEAN_VEC: readonly [number, number] = [186, 36];

const RAW_FAN_VECS: readonly (readonly [number, number])[] = [
  [245, -138],
  [292, -62],
  [276, 102],
  [198, 178],
  [112, -168],
  [146, 162],
  [310, 24],
  [226, -92],
  [248, 92],
  [92, 134],
  [84, -118],
  [172, -32],
  [-92, -64], // Backward-pointing noisy gradient #1
  [-68, 86],  // Backward-pointing noisy gradient #2
];

export const UNBIASED_FAN_VECS: readonly (readonly [number, number])[] = (() => {
  const n = RAW_FAN_VECS.length;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of RAW_FAN_VECS) {
    sx += x;
    sy += y;
  }
  const ox = UNBIASED_MEAN_VEC[0] - sx / n;
  const oy = UNBIASED_MEAN_VEC[1] - sy / n;
  return RAW_FAN_VECS.map(([x, y]) => [x + ox, y + oy] as const);
})();

// Smooth GD vs Jagged SGD trajectories on the right contour basin of s03
// Start near (1665, 345) -> Valley floor (1295, 575)
export const GD_TRAJECTORY: readonly Point[] = Array.from({length: 25}, (_, i) => {
  const u = i / 24;
  const x = 1665 - 370 * Math.pow(u, 0.88);
  const y = 345 + 230 * Math.pow(u, 1.12) - 34 * Math.sin(Math.PI * u);
  return [x, y] as Point;
});

const SGD_OFFSETS: readonly (readonly [number, number])[] = [
  [0, 0],
  [-18, -32],
  [26, 22],
  [-36, 16],
  [18, -34],
  [-24, 30],
  [34, -14],
  [-28, -24],
  [22, 34],
  [-32, 12],
  [28, -28],
  [-20, 26],
  [18, -22],
  [-24, -14],
  [20, 22],
  [-16, 16],
  [18, -16],
  [-14, -12],
  [12, 14],
  [-12, 8],
  [10, -10],
  [-8, 8],
  [6, -6],
  [-4, 5],
  [2, -2],
];

export const SGD_TRAJECTORY: readonly Point[] = GD_TRAJECTORY.map(([gx, gy], i) => {
  const [ox, oy] = SGD_OFFSETS[i];
  return [gx + ox, gy + oy] as Point;
});

// ---------------------------------------------------------------------------
// 4. s04 · Correlated per-example gradient sheaf (narrow +/- 13 deg cone)
// ---------------------------------------------------------------------------
export const CORRELATED_SHEAF_ANGLES: readonly number[] = [
  -0.21, -0.17, -0.14, -0.11, -0.09, -0.06, -0.04, -0.02, 0.0,
  0.02, 0.04, 0.07, 0.09, 0.12, 0.15, 0.18, 0.22, -0.05,
];

export const CORRELATED_SHEAF_LENGTHS: readonly number[] = [
  248, 272, 260, 286, 252, 294, 276, 302, 288,
  264, 298, 256, 280, 268, 244, 278, 254, 290,
];

// ---------------------------------------------------------------------------
// 5. s05 · 1D Non-convex loss curve with elevated local minimum & deep global min
//    Domain x in [0, 10], Range y in [0, 6]
// ---------------------------------------------------------------------------
export function nonConvexLoss1D(x: number): number {
  // Smooth asymmetric double-well with elevated shallow left minimum (~2.55)
  // barrier peak (~4.65) and deep global minimum (~7.45).
  const base = 0.048 * (x - 5.1) * (x - 5.1) + 2.55;
  const leftWell = -1.45 * Math.exp(-0.55 * (x - 2.45) * (x - 2.45));
  const barrier = 1.62 * Math.exp(-0.48 * (x - 4.65) * (x - 4.65));
  const deepWell = -2.35 * Math.exp(-0.36 * (x - 7.45) * (x - 7.45));
  const leftWall = 1.65 * Math.exp(-0.55 * x * x);
  const rightWall = 1.35 * Math.exp(-0.48 * (x - 10.2) * (x - 10.2));
  return base + leftWell + barrier + deepWell + leftWall + rightWall;
}

// Compute exact numerical local minimum near x = 2.45 and global minimum near x = 7.45
function findMin(xStart: number, xEnd: number): number {
  let bestX = xStart;
  let bestY = nonConvexLoss1D(xStart);
  const steps = 400;
  for (let i = 1; i <= steps; i++) {
    const x = xStart + ((xEnd - xStart) * i) / steps;
    const y = nonConvexLoss1D(x);
    if (y < bestY) {
      bestY = y;
      bestX = x;
    }
  }
  return bestX;
}

export const LOCAL_MIN_X = findMin(1.6, 3.6);
export const LOCAL_MIN_Y = nonConvexLoss1D(LOCAL_MIN_X);
export const GLOBAL_MIN_X = findMin(6.2, 8.8);
export const GLOBAL_MIN_Y = nonConvexLoss1D(GLOBAL_MIN_X);

// ---------------------------------------------------------------------------
// 6. s06 · 3D Hyperbolic Paraboloid Saddle Surface & Principal Curvature Curves
//    z(u, v) = 0.52 * (u^2 - v^2)
// ---------------------------------------------------------------------------
export function saddleSurface(u: number, v: number): number {
  return 0.52 * (u * u - v * v);
}

export const SADDLE_POS_CURVE: readonly Vec3[] = Array.from({length: 49}, (_, i) => {
  const u = -1.2 + (2.4 * i) / 48;
  return [u, 0, saddleSurface(u, 0) + 0.015] as const;
});

export const SADDLE_NEG_CURVE: readonly Vec3[] = Array.from({length: 49}, (_, i) => {
  const v = -1.2 + (2.4 * i) / 48;
  return [0, v, saddleSurface(0, v) + 0.015] as const;
});

// Deterministic Hessian eigenvalues in high dimension (several negative -> saddle!)
export const HESSIAN_EIGENVALUES: readonly number[] = [
  -0.84, -0.61, -0.43, -0.27, -0.14, -0.06,
  0.09, 0.18, 0.29, 0.42, 0.54, 0.67, 0.78, 0.89, 0.96,
];

// ---------------------------------------------------------------------------
// 7. s07 · Mini-batch GPU cluster geometry & sampled without-replacement indices
// ---------------------------------------------------------------------------
export const MINIBATCH_SELECTED_INDICES: readonly number[] = [1, 3, 5, 7, 9, 11, 13, 14];

// ---------------------------------------------------------------------------
// 8. Helper to interpolate smoothly along any polyline (zero snap!)
// ---------------------------------------------------------------------------
export function samplePolyline(pts: readonly Point[], t: number): Point {
  const u = Math.max(0, Math.min(1, t));
  const segs = pts.length - 1;
  const scaled = u * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  const f = scaled - i;
  const p0 = pts[i];
  const p1 = pts[i + 1];
  return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f];
}

export function slicePolyline(pts: readonly Point[], t: number): Point[] {
  const u = Math.max(0, Math.min(1, t));
  if (u <= 0) return [];
  const segs = pts.length - 1;
  const scaled = u * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  const f = scaled - i;
  const out = pts.slice(0, i + 1);
  const p0 = pts[i];
  const p1 = pts[i + 1];
  if (f > 0.0001 || out.length < 2) {
    out.push([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
  }
  return out;
}
