// Mathematical datasets, exact polynomial fits, closed-form 1D Locally Weighted Linear Regression (LWR),
// and real 2D KD-tree spatial partitioning for Stanford CS229 L03 · Act 1.

export type Pt2 = readonly [x: number, y: number];

// ---------------------------------------------------------------------------
// 1. s02 · Concave Nonlinear Housing Scatter (area in 1000 ft^2, price in $100k)
//    Linear fit underfits; quadratic peaks at x=3.68 and bends downward absurdly at high area;
//    sqrt(x) captures the monotonic concave rise.
// ---------------------------------------------------------------------------
export const HOUSING_NONLINEAR: readonly Pt2[] = [
  [0.55, 1.28],
  [0.72, 1.82],
  [0.90, 2.35],
  [1.10, 2.72],
  [1.32, 3.12],
  [1.55, 3.36],
  [1.80, 3.74],
  [2.05, 3.82],
  [2.30, 4.10],
  [2.58, 4.22],
  [2.85, 4.44],
  [3.15, 4.52],
  [3.45, 4.66],
  [3.75, 4.78],
  [4.05, 4.86],
];

export const housingLinear = (x: number): number => 1.59741 + 0.92867 * x;
export const housingQuad = (x: number): number => 0.33267 + 2.40224 * x - 0.32678 * x * x;
export const housingSqrt = (x: number): number => -0.20585 + 2.68961 * Math.sqrt(Math.max(0.01, x));

// ---------------------------------------------------------------------------
// 2. s03 · Ma & Ng, CS229 Notes §1.4 (p. 19) Underfit / Good Fit / Overfit Triptych
//    Domain x in [0, 7], y in [0, 4.5]; exact OLS deg-1, deg-2, and interpolating deg-5 fits.
// ---------------------------------------------------------------------------
export const NOTES_P19_POINTS: readonly Pt2[] = [
  [0.85, 1.05],
  [1.75, 2.55],
  [2.75, 2.82],
  [3.85, 3.78],
  [4.95, 3.55],
  [6.10, 4.08],
];

export const p19Deg1 = (x: number): number => 1.253442 + 0.509104 * x;
export const p19Deg2 = (x: number): number => 0.194706 + 1.347402 * x - 0.120879 * x * x;
export const p19Deg5 = (x: number): number =>
  -8.847753 +
  21.491713 * x -
  15.481201 * x ** 2 +
  5.248663 * x ** 3 -
  0.823204 * x ** 4 +
  0.04811 * x ** 5;

// ---------------------------------------------------------------------------
// 3. s04 · Parametric vs Nonparametric scatter cluster (unit-normalized [0..1] x [0..1])
// ---------------------------------------------------------------------------
export const S04_SCATTER: readonly Pt2[] = [
  [0.08, 0.22], [0.13, 0.34], [0.17, 0.28], [0.22, 0.44],
  [0.27, 0.39], [0.32, 0.54], [0.36, 0.49], [0.41, 0.61],
  [0.46, 0.56], [0.51, 0.67], [0.56, 0.62], [0.60, 0.72],
  [0.65, 0.68], [0.70, 0.78], [0.75, 0.74], [0.79, 0.84],
  [0.84, 0.79], [0.89, 0.89], [0.93, 0.85], [0.19, 0.18],
  [0.39, 0.41], [0.58, 0.52], [0.74, 0.65], [0.87, 0.72],
];

// ---------------------------------------------------------------------------
// 4. s05 / s07 / s09 / s10 · Rich Nonlinear Wave Dataset & Exact Closed-Form 1D LWR Solver
//    Domain x in [0, 10], y in [0, 5.5]
// ---------------------------------------------------------------------------
export const WAVE_DATA: readonly Pt2[] = [
  [0.55, 1.32], [0.88, 1.88], [1.22, 2.34], [1.55, 2.86],
  [1.88, 3.42], [2.20, 3.68], [2.52, 3.94], [2.85, 3.72],
  [3.18, 3.48], [3.50, 3.04], [3.84, 2.52], [4.18, 2.28],
  [4.52, 1.86], [4.85, 1.72], [5.18, 1.94], [5.52, 2.18],
  [5.85, 2.74], [6.18, 3.22], [6.52, 3.82], [6.85, 4.18],
  [7.18, 4.46], [7.52, 4.32], [7.85, 4.02], [8.18, 3.62],
  [8.52, 3.38], [8.85, 3.04], [9.18, 2.92], [9.48, 3.16],
];

/** Exact Gaussian-shaped deterministic LWR weight w^(i) = exp(-(x^(i) - x)^2 / (2 * tau^2)). */
export function lwrWeight(xi: number, xq: number, tau: number): number {
  const d = xi - xq;
  return Math.exp(-(d * d) / (2 * tau * tau));
}

/** Exact closed-form 1D Weighted Least Squares: min_{b,m} sum_i w_i (y_i - (b + m x_i))^2. */
export function solveLWR1D(
  points: readonly Pt2[],
  xq: number,
  tau: number,
): {intercept: number; slope: number; yHat: number} {
  let sw = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const [xi, yi] of points) {
    const w = lwrWeight(xi, xq, tau);
    sw += w;
    sx += w * xi;
    sy += w * yi;
    sxx += w * xi * xi;
    sxy += w * xi * yi;
  }
  const det = sw * sxx - sx * sx;
  if (Math.abs(det) < 1e-9 || sw < 1e-9) {
    const meanY = sy / Math.max(sw, 1e-9);
    return {intercept: meanY, slope: 0, yHat: meanY};
  }
  const intercept = (sxx * sy - sx * sxy) / det;
  const slope = (sw * sxy - sx * sy) / det;
  return {intercept, slope, yHat: intercept + slope * xq};
}

/** Exact global OLS linear fit on WAVE_DATA (tau -> infinity limit). */
export const WAVE_GLOBAL_OLS = solveLWR1D(WAVE_DATA, 5.0, 1e4);

/** Precomputed exact LWR curves on a dense grid for instant zero-jank rendering. */
function buildLWRCurve(
  points: readonly Pt2[],
  tau: number,
  n = 96,
  xMin = 0.55,
  xMax = 9.48,
): readonly Pt2[] {
  const out: Pt2[] = [];
  for (let i = 0; i <= n; i++) {
    const x = xMin + ((xMax - xMin) * i) / n;
    out.push([x, solveLWR1D(points, x, tau).yHat]);
  }
  return out;
}

export const WAVE_LWR_ENVELOPE = buildLWRCurve(WAVE_DATA, 0.85, 110);

// Realistic noisy wave dataset for s09 Bandwidth τ Triptych (dramatic underfit vs balanced vs jagged overfit)
export const TAU_NOISY_DATA: readonly Pt2[] = [
  [0.60, 2.72], [0.93, 2.65], [1.25, 3.84], [1.58, 3.51],
  [1.90, 4.35], [2.23, 3.64], [2.56, 4.27], [2.88, 3.40],
  [3.21, 3.83], [3.53, 2.75], [3.86, 2.96], [4.19, 1.88],
  [4.51, 2.45], [4.84, 1.69], [5.16, 2.51], [5.49, 1.94],
  [5.81, 2.94], [6.14, 2.68], [6.47, 3.89], [6.79, 3.67],
  [7.12, 4.70], [7.44, 4.09], [7.77, 4.81], [8.10, 3.97],
  [8.42, 4.47], [8.75, 3.51], [9.07, 3.75], [9.40, 2.67],
];

export const WAVE_LWR_LARGE_TAU = buildLWRCurve(TAU_NOISY_DATA, 3.2, 96, 0.60, 9.40);
export const WAVE_LWR_OPT_TAU = buildLWRCurve(TAU_NOISY_DATA, 0.62, 110, 0.60, 9.40);
export const WAVE_LWR_SMALL_TAU = buildLWRCurve(TAU_NOISY_DATA, 0.14, 220, 0.60, 9.40);

// ---------------------------------------------------------------------------
// 5. s10 · Extrapolation Subset & Real 2D KD-Tree Spatial Partition
// ---------------------------------------------------------------------------
export const EXTRAP_DATA: readonly Pt2[] = [
  [0.8, 1.45], [1.3, 2.05], [1.8, 2.68], [2.3, 3.12],
  [2.8, 3.45], [3.3, 3.22], [3.8, 2.75], [4.3, 2.42],
  [4.8, 2.62], [5.3, 3.08], [5.8, 3.55],
];

/** Deterministic 2D points in [0.04, 0.96]^2 for KD-tree spatial indexing visualization. */
export const KD_POINTS: readonly Pt2[] = [
  [0.09, 0.14], [0.15, 0.31], [0.12, 0.62], [0.18, 0.84],
  [0.24, 0.19], [0.28, 0.45], [0.26, 0.72], [0.33, 0.88],
  [0.37, 0.28], [0.42, 0.53], [0.40, 0.77], [0.46, 0.12],
  [0.52, 0.36], [0.55, 0.64], [0.58, 0.85], [0.62, 0.22],
  [0.65, 0.48], [0.68, 0.56], [0.71, 0.73], [0.74, 0.42],
  [0.76, 0.61], [0.79, 0.18], [0.82, 0.51], [0.84, 0.82],
  [0.88, 0.34], [0.91, 0.68], [0.93, 0.15], [0.69, 0.64],
  [0.73, 0.54], [0.66, 0.59], [0.21, 0.54], [0.48, 0.44],
];

export type KdSplit = {
  readonly axis: 'x' | 'y';
  readonly pos: number;
  readonly min: number;
  readonly max: number;
  readonly depth: number;
};

export type KdCell = {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
};

function buildKdTree(
  pts: readonly Pt2[],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  depth: number,
  splits: KdSplit[],
  cells: KdCell[],
): void {
  if (depth >= 4 || pts.length <= 2) {
    cells.push({x0, y0, x1, y1});
    return;
  }
  const axis: 'x' | 'y' = depth % 2 === 0 ? 'x' : 'y';
  const sorted = [...pts].sort((a, b) => (axis === 'x' ? a[0] - b[0] : a[1] - b[1]));
  const mid = Math.floor(sorted.length / 2);
  const pos = axis === 'x' ? sorted[mid][0] : sorted[mid][1];
  splits.push({
    axis,
    pos,
    min: axis === 'x' ? y0 : x0,
    max: axis === 'x' ? y1 : x1,
    depth,
  });
  const left = sorted.slice(0, mid);
  const right = sorted.slice(mid);
  if (axis === 'x') {
    buildKdTree(left, x0, y0, pos, y1, depth + 1, splits, cells);
    buildKdTree(right, pos, y0, x1, y1, depth + 1, splits, cells);
  } else {
    buildKdTree(left, x0, y0, x1, pos, depth + 1, splits, cells);
    buildKdTree(right, x0, pos, x1, y1, depth + 1, splits, cells);
  }
}

const _kdSplits: KdSplit[] = [];
const _kdCells: KdCell[] = [];
buildKdTree(KD_POINTS, 0, 0, 1, 1, 0, _kdSplits, _kdCells);

export const KD_SPLITS: readonly KdSplit[] = _kdSplits;
export const KD_CELLS: readonly KdCell[] = _kdCells;
export const KD_QUERY: Pt2 = [0.71, 0.56];
export const KD_RADIUS = 0.098;
