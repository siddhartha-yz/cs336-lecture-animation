// Deterministic mathematical datasets, exact K-Means iterations, and 3D landscapes
// for Stanford CS229 L10 Act 1 (True 3B1B v4 Pure-English Gold Standard).
// All geometry is computed analytically; zero Math.random(), zero fabricated statistics.
import type {Vec3} from '../../cinema3d';

export type DataPt = readonly [x: number, y: number];

// ---------------------------------------------------------------------------
// 1. Canonical 2-Cluster Dataset (32 points in [0, 10] x [0, 7])
// Shared continuously across s05 -> s06 -> s07 -> s09 -> s10
// Lower-left cloud: 16 points around (2.75, 2.25)
// Upper-right cloud: 16 points around (7.25, 4.85)
// ---------------------------------------------------------------------------
export const CLOUD_A: readonly DataPt[] = [
  [1.45, 1.95],
  [1.75, 2.75],
  [2.05, 1.35],
  [2.15, 2.35],
  [2.35, 3.15],
  [2.55, 1.75],
  [2.70, 2.60],
  [2.85, 0.95], // lowest fringe -> captured by misaligned mu2 at t=0
  [2.95, 2.15],
  [3.15, 3.05],
  [3.35, 1.10], // low-right fringe -> captured by misaligned mu2 at t=0
  [3.40, 2.55],
  [3.65, 1.90],
  [3.85, 1.25], // low-right fringe -> captured by misaligned mu2 at t=0
  [2.45, 2.05],
  [3.05, 1.65],
];

export const CLOUD_B: readonly DataPt[] = [
  [6.15, 5.75], // top-left fringe -> captured by misaligned mu1 at t=0
  [6.40, 4.95],
  [6.55, 5.95], // top-left fringe -> captured by misaligned mu1 at t=0
  [6.65, 4.35],
  [6.85, 5.35],
  [7.05, 4.65],
  [7.15, 6.10], // top fringe -> captured by misaligned mu1 at t=0
  [7.20, 3.95],
  [7.35, 5.15],
  [7.55, 4.45],
  [7.70, 5.60],
  [7.85, 4.85],
  [8.05, 4.15],
  [8.25, 5.25],
  [8.45, 4.55],
  [6.95, 4.20],
];

export const KMEANS_POINTS: readonly DataPt[] = [...CLOUD_A, ...CLOUD_B];

// Highlighted exemplar indices in KMEANS_POINTS for s05
export const EXEMPLAR_X1_IDX = 3; // [2.15, 2.35] in lower-left cloud
export const EXEMPLAR_X2_IDX = 24; // [7.35, 5.15] in upper-right cloud

// Exact misaligned starting centroids (faithful to Figure 10.1 in CS229 main_notes.pdf p. 148)
export const INIT_MU1: DataPt = [3.65, 5.25];
export const INIT_MU2: DataPt = [6.35, 1.95];

function distSq(a: DataPt, b: DataPt): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

export function assignPoints(
  pts: readonly DataPt[],
  mu1: DataPt,
  mu2: DataPt,
): readonly (0 | 1)[] {
  return pts.map((p) => (distSq(p, mu1) <= distSq(p, mu2) ? 0 : 1));
}

export function computeMean(
  pts: readonly DataPt[],
  assigns: readonly (0 | 1)[],
  cluster: 0 | 1,
): DataPt {
  let sx = 0;
  let sy = 0;
  let cnt = 0;
  for (let i = 0; i < pts.length; i++) {
    if (assigns[i] === cluster) {
      sx += pts[i][0];
      sy += pts[i][1];
      cnt++;
    }
  }
  return cnt > 0 ? [sx / cnt, sy / cnt] : [5, 3.5];
}

// Exact analytical K-Means 2-iteration trace on KMEANS_POINTS:
export const ASSIGN_T0: readonly (0 | 1)[] = assignPoints(KMEANS_POINTS, INIT_MU1, INIT_MU2);
export const MU1_T1: DataPt = computeMean(KMEANS_POINTS, ASSIGN_T0, 0);
export const MU2_T1: DataPt = computeMean(KMEANS_POINTS, ASSIGN_T0, 1);

export const ASSIGN_T1: readonly (0 | 1)[] = assignPoints(KMEANS_POINTS, MU1_T1, MU2_T1);
export const MU1_T2: DataPt = computeMean(KMEANS_POINTS, ASSIGN_T1, 0);
export const MU2_T2: DataPt = computeMean(KMEANS_POINTS, ASSIGN_T1, 1);

export const ASSIGN_T2: readonly (0 | 1)[] = assignPoints(KMEANS_POINTS, MU1_T2, MU2_T2);

// True geometric cloud centers (equals MU1_T2 and MU2_T2)
export const TRUE_CENTER_A: DataPt = computeMean(
  CLOUD_A,
  CLOUD_A.map(() => 0 as const),
  0,
);
export const TRUE_CENTER_B: DataPt = computeMean(
  CLOUD_B,
  CLOUD_B.map(() => 1 as const),
  1,
);

// Clip perpendicular bisector between mu1 and mu2 against a data-space rectangle [xMin, xMax] x [yMin, yMax]
export function clipBisector(
  mu1: DataPt,
  mu2: DataPt,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): readonly [DataPt, DataPt] | null {
  const mx = 0.5 * (mu1[0] + mu2[0]);
  const my = 0.5 * (mu1[1] + mu2[1]);
  const dx = mu2[0] - mu1[0];
  const dy = mu2[1] - mu1[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  // Direction perpendicular to (dx, dy)
  const ux = -dy / len;
  const uy = dx / len;

  // Parametric line: (mx + t*ux, my + t*uy). Intersect with bounding box via Liang-Barsky.
  let tMin = -1e6;
  let tMax = 1e6;
  const clipAxis = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > tMax) return false;
      if (r > tMin) tMin = r;
    } else {
      if (r < tMin) return false;
      if (r < tMax) tMax = r;
    }
    return true;
  };
  if (
    !clipAxis(-ux, mx - xMin) ||
    !clipAxis(ux, xMax - mx) ||
    !clipAxis(-uy, my - yMin) ||
    !clipAxis(uy, yMax - my)
  ) {
    return null;
  }
  const pA: DataPt = [mx + tMin * ux, my + tMin * uy];
  const pB: DataPt = [mx + tMax * ux, my + tMax * uy];
  // Ensure consistent ordering (top-to-bottom or left-to-right) to prevent sudden segment flips
  return pA[1] >= pB[1] ? [pA, pB] : [pB, pA];
}

// Clip a polygon (box) to one half-plane: dot(p - mid, normal) <= 0 (side = 0) or >= 0 (side = 1)
export function clipHalfPlane(
  box: readonly DataPt[],
  mu1: DataPt,
  mu2: DataPt,
  side: 0 | 1,
): DataPt[] {
  const mx = 0.5 * (mu1[0] + mu2[0]);
  const my = 0.5 * (mu1[1] + mu2[1]);
  const nx = (side === 0 ? 1 : -1) * (mu2[0] - mu1[0]);
  const ny = (side === 0 ? 1 : -1) * (mu2[1] - mu1[1]);
  const signed = (p: DataPt) => (p[0] - mx) * nx + (p[1] - my) * ny; // <= 0 is inside

  const out: DataPt[] = [];
  for (let i = 0; i < box.length; i++) {
    const a = box[i];
    const b = box[(i + 1) % box.length];
    const da = signed(a);
    const db = signed(b);
    if (da <= 0) out.push(a);
    if ((da <= 0) !== (db <= 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. s01 Constellation Points (two twin sub-clouds on left & right)
// ---------------------------------------------------------------------------
export type ConstellationPt = {
  readonly x0: number; // initial scattered x
  readonly y0: number; // initial scattered y
  readonly x1: number; // settled cloud x
  readonly y1: number; // settled cloud y
  readonly side: 'left' | 'right';
  readonly group: 0 | 1;
};

export const S01_POINTS: readonly ConstellationPt[] = [
  // Left stage (k-means side: cx ~ 470, cy ~ 455), group 0 (upper-left) & group 1 (lower-right)
  {x0: 250, y0: 265, x1: 315, y1: 335, side: 'left', group: 0},
  {x0: 310, y0: 215, x1: 365, y1: 265, side: 'left', group: 0},
  {x0: 265, y0: 410, x1: 300, y1: 425, side: 'left', group: 0},
  {x0: 375, y0: 345, x1: 385, y1: 390, side: 'left', group: 0},
  {x0: 415, y0: 250, x1: 425, y1: 315, side: 'left', group: 0},
  {x0: 340, y0: 455, x1: 345, y1: 460, side: 'left', group: 0},
  {x0: 230, y0: 360, x1: 265, y1: 385, side: 'left', group: 0},
  {x0: 450, y0: 390, x1: 415, y1: 420, side: 'left', group: 0},
  {x0: 380, y0: 205, x1: 345, y1: 230, side: 'left', group: 0},
  {x0: 295, y0: 485, x1: 315, y1: 495, side: 'left', group: 0},

  {x0: 550, y0: 465, x1: 545, y1: 495, side: 'left', group: 1},
  {x0: 615, y0: 430, x1: 605, y1: 470, side: 'left', group: 1},
  {x0: 575, y0: 560, x1: 575, y1: 555, side: 'left', group: 1},
  {x0: 670, y0: 510, x1: 655, y1: 520, side: 'left', group: 1},
  {x0: 645, y0: 625, x1: 625, y1: 615, side: 'left', group: 1},
  {x0: 525, y0: 645, x1: 535, y1: 635, side: 'left', group: 1},
  {x0: 695, y0: 575, x1: 675, y1: 585, side: 'left', group: 1},
  {x0: 590, y0: 685, x1: 585, y1: 675, side: 'left', group: 1},
  {x0: 495, y0: 535, x1: 510, y1: 555, side: 'left', group: 1},
  {x0: 655, y0: 455, x1: 645, y1: 465, side: 'left', group: 1},

  // Right stage (GMM side: cx ~ 1450, cy ~ 455), group 0 (upper-left) & group 1 (lower-right)
  {x0: 1235, y0: 270, x1: 1285, y1: 330, side: 'right', group: 0},
  {x0: 1295, y0: 220, x1: 1340, y1: 265, side: 'right', group: 0},
  {x0: 1255, y0: 415, x1: 1270, y1: 415, side: 'right', group: 0},
  {x0: 1365, y0: 350, x1: 1355, y1: 380, side: 'right', group: 0},
  {x0: 1410, y0: 255, x1: 1400, y1: 315, side: 'right', group: 0},
  {x0: 1320, y0: 445, x1: 1320, y1: 450, side: 'right', group: 0},
  {x0: 1215, y0: 355, x1: 1245, y1: 375, side: 'right', group: 0},
  {x0: 1435, y0: 395, x1: 1385, y1: 415, side: 'right', group: 0},
  {x0: 1365, y0: 210, x1: 1325, y1: 230, side: 'right', group: 0},
  {x0: 1280, y0: 475, x1: 1295, y1: 480, side: 'right', group: 0},

  {x0: 1525, y0: 460, x1: 1525, y1: 495, side: 'right', group: 1},
  {x0: 1595, y0: 430, x1: 1585, y1: 470, side: 'right', group: 1},
  {x0: 1555, y0: 560, x1: 1555, y1: 555, side: 'right', group: 1},
  {x0: 1650, y0: 505, x1: 1635, y1: 520, side: 'right', group: 1},
  {x0: 1625, y0: 625, x1: 1605, y1: 615, side: 'right', group: 1},
  {x0: 1505, y0: 640, x1: 1515, y1: 635, side: 'right', group: 1},
  {x0: 1675, y0: 575, x1: 1655, y1: 585, side: 'right', group: 1},
  {x0: 1570, y0: 680, x1: 1565, y1: 675, side: 'right', group: 1},
  {x0: 1475, y0: 535, x1: 1490, y1: 555, side: 'right', group: 1},
  {x0: 1635, y0: 455, x1: 1625, y1: 465, side: 'right', group: 1},
];

// ---------------------------------------------------------------------------
// 3. s03 Split Supervised/Unsupervised Dataset (28 points in [0, 10] x [0, 8])
// Cleanly separable along y = 0.65*x + 0.75
// ---------------------------------------------------------------------------
export const S03_POS: readonly DataPt[] = [
  [1.4, 4.9],
  [1.9, 5.8],
  [2.3, 4.2],
  [2.7, 6.4],
  [3.0, 5.1],
  [3.4, 3.9],
  [3.8, 6.2],
  [4.1, 5.3],
  [4.6, 6.7],
  [4.9, 4.7],
  [5.3, 5.8],
  [5.8, 6.5],
  [2.1, 6.6],
  [3.6, 5.6],
];

export const S03_NEG: readonly DataPt[] = [
  [4.2, 2.3],
  [4.7, 1.4],
  [5.2, 2.8],
  [5.6, 1.9],
  [6.1, 3.2],
  [6.4, 1.3],
  [6.8, 2.5],
  [7.2, 3.6],
  [7.5, 1.8],
  [7.9, 2.9],
  [8.3, 4.0],
  [8.6, 2.2],
  [6.0, 2.2],
  [7.6, 3.3],
];

// ---------------------------------------------------------------------------
// 4. s04 3D Optimization Landscapes (Supervised Convex Bowl vs. NP-Hard Non-Convex)
// Domain u, v in [-1.45, 1.45]
// ---------------------------------------------------------------------------
export function convexBowlZ(u: number, v: number): number {
  return 0.24 + 0.44 * (u * u + v * v);
}

export function nonConvexLandscapeZ(u: number, v: number): number {
  const quad = 0.16 * (u * u + v * v);
  const ripples = 0.34 * Math.cos(2.05 * u + 0.25) * Math.cos(1.95 * v - 0.15);
  const skew = 0.14 * Math.sin(2.4 * u - 1.7 * v);
  return 0.76 + quad + ripples + skew;
}

export function convexDescentPath(progress: number, steps = 36): Vec3[] {
  const p = Math.max(0.02, Math.min(1, progress));
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * p;
    const u = 1.18 * (1 - t) * (1 - 0.15 * t);
    const v = -1.04 * (1 - t);
    pts.push([u, v, convexBowlZ(u, v) + 0.03]);
  }
  return pts;
}

// Local basins of nonConvexLandscapeZ (approximate local minima for visual markers)
export const NON_CONVEX_MINIMA: readonly Vec3[] = [
  [-0.92, -0.78, nonConvexLandscapeZ(-0.92, -0.78) + 0.03],
  [0.86, -0.82, nonConvexLandscapeZ(0.86, -0.82) + 0.03],
  [-0.84, 0.88, nonConvexLandscapeZ(-0.84, 0.88) + 0.03],
  [0.78, 0.78, nonConvexLandscapeZ(0.78, 0.78) + 0.03],
];

export function nonConvexTrappedPath(
  startU: number,
  startV: number,
  endU: number,
  endV: number,
  progress: number,
  steps = 24,
): Vec3[] {
  const p = Math.max(0.02, Math.min(1, progress));
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * p;
    const u = startU + (endU - startU) * t;
    const v = startV + (endV - startV) * t;
    pts.push([u, v, nonConvexLandscapeZ(u, v) + 0.035]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 5. s08 Mini Ink-and-Watercolor Vector Average Cluster (6 points in local coords)
// ---------------------------------------------------------------------------
export const S08_CLUSTER_PTS: readonly DataPt[] = [
  [-115, -75],
  [-62, -118],
  [48, -95],
  [118, -22],
  [66, 84],
  [-74, 72],
];

export const S08_MEAN_PT: DataPt = [
  S08_CLUSTER_PTS.reduce((s, p) => s + p[0], 0) / S08_CLUSTER_PTS.length,
  S08_CLUSTER_PTS.reduce((s, p) => s + p[1], 0) / S08_CLUSTER_PTS.length,
];

export const S08_OLD_MU: DataPt = [-156, 118];
