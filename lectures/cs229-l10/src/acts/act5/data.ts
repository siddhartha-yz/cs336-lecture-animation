// Deterministic mathematical datasets & analytic kernels for CS229 L10 Act 5 (s41-s50).
// Every number and curve is mathematically consistent with Ma & Ng CS229 Notes Ch. 11.1 (pp. 151-153).

export type Pt2 = readonly [number, number];

// ---------------------------------------------------------------------------
// 1. Gaussian 1D & 2D analytic densities
// ---------------------------------------------------------------------------

export function gauss1D(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function gauss2DAniso(
  x: number,
  y: number,
  muX: number,
  muY: number,
  sx: number,
  sy: number,
  rot: number,
): number {
  const dx = x - muX;
  const dy = y - muY;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const lx = dx * c + dy * s;
  const ly = -dx * s + dy * c;
  const q = (lx * lx) / (sx * sx) + (ly * ly) / (sy * sy);
  return Math.exp(-0.5 * q) / (2 * Math.PI * sx * sy);
}

// ---------------------------------------------------------------------------
// 2. s43: 6 data points & exact 6x3 normalized responsibility matrix
// ---------------------------------------------------------------------------

export type RespRow = {
  id: number;
  x: number;
  y: number;
  w: readonly [number, number, number];
};

export const S43_ROWS: readonly RespRow[] = [
  {id: 1, x: -2.4, y: 1.5, w: [0.92, 0.05, 0.03]},
  {id: 2, x: -1.6, y: 0.7, w: [0.76, 0.16, 0.08]},
  {id: 3, x: 0.1, y: 0.2, w: [0.46, 0.44, 0.10]},
  {id: 4, x: 2.1, y: 1.2, w: [0.06, 0.88, 0.06]},
  {id: 5, x: 0.7, y: -1.4, w: [0.12, 0.21, 0.67]},
  {id: 6, x: -0.6, y: -2.0, w: [0.08, 0.07, 0.85]},
];

export const S43_CENTERS: readonly Pt2[] = [
  [-2.1, 1.3],
  [2.0, 1.1],
  [0.0, -1.7],
];

// ---------------------------------------------------------------------------
// 3. s44: n = 8 fractional-count data points for mixing weight accumulation
// ---------------------------------------------------------------------------

export type MassPt = {
  x: number;
  y: number;
  w: readonly [number, number, number];
  isMidpoint?: boolean;
};

export const S44_POINTS: readonly MassPt[] = [
  {x: 240, y: 340, w: [1.0, 0.0, 0.0]},
  {x: 330, y: 415, w: [1.0, 0.0, 0.0]},
  {x: 260, y: 485, w: [1.0, 0.0, 0.0]},
  // Highlighted 50/50 midpoint between cluster 1 (cyan) and cluster 2 (coral)
  {x: 470, y: 445, w: [0.5, 0.5, 0.0], isMidpoint: true},
  {x: 645, y: 365, w: [0.0, 1.0, 0.0]},
  {x: 690, y: 490, w: [0.0, 1.0, 0.0]},
  {x: 415, y: 690, w: [0.0, 0.0, 1.0]},
  {x: 545, y: 735, w: [0.0, 0.0, 1.0]},
];

// Exact column sums: [3.5, 2.5, 2.0] / 8 -> [0.4375, 0.3125, 0.25]
export const S44_TOTALS: readonly [number, number, number] = [3.5, 2.5, 2.0];

// ---------------------------------------------------------------------------
// 4. s45: Weighted mean tether points & exact mathematical balance point
// ---------------------------------------------------------------------------

export type WeightedPt = {x: number; y: number; w: number};

export const S45_POINTS: readonly WeightedPt[] = [
  {x: 1.4, y: 2.3, w: 0.96},
  {x: 2.1, y: 2.8, w: 0.94},
  {x: 2.8, y: 2.1, w: 0.91},
  {x: 1.7, y: 1.4, w: 0.88},
  {x: 2.5, y: 1.3, w: 0.84},
  {x: 3.3, y: 2.7, w: 0.72},
  {x: 0.8, y: 1.8, w: 0.42},
  {x: 3.9, y: 1.6, w: 0.34},
  {x: -0.6, y: 0.5, w: 0.11},
  {x: 4.9, y: 0.4, w: 0.08},
];

export const S45_SUM_W = S45_POINTS.reduce((acc, p) => acc + p.w, 0);
export const S45_MU_OLD: Pt2 = [0.65, 0.72];
export const S45_MU_NEW: Pt2 = [
  S45_POINTS.reduce((acc, p) => acc + p.w * p.x, 0) / S45_SUM_W,
  S45_POINTS.reduce((acc, p) => acc + p.w * p.y, 0) / S45_SUM_W,
];

// Convex hull indices (counter-clockwise) of the high/medium-weight active points
export const S45_HULL: readonly Pt2[] = [
  [0.8, 1.8],
  [1.7, 1.4],
  [2.5, 1.3],
  [3.9, 1.6],
  [3.3, 2.7],
  [2.1, 2.8],
  [1.4, 2.3],
];

// ---------------------------------------------------------------------------
// 5. s46: Tilted empirical cloud & exact weighted covariance matrix Sigma_j
// ---------------------------------------------------------------------------

export const S46_MU: Pt2 = [0.0, 0.0];

export const S46_POINTS: readonly WeightedPt[] = [
  {x: -2.4, y: -1.35, w: 0.92},
  {x: -1.9, y: -0.65, w: 0.95},
  {x: -1.5, y: -1.15, w: 0.90},
  {x: -1.1, y: -0.35, w: 0.97},
  {x: -0.8, y: -0.85, w: 0.96},
  {x: -0.4, y: 0.12, w: 0.98},
  {x: -0.2, y: -0.45, w: 0.98},
  {x: 0.25, y: 0.42, w: 0.98},
  {x: 0.55, y: -0.05, w: 0.97},
  {x: 0.95, y: 0.78, w: 0.96},
  {x: 1.25, y: 0.35, w: 0.95},
  {x: 1.65, y: 1.12, w: 0.92},
  {x: 1.95, y: 0.72, w: 0.90},
  {x: 2.35, y: 1.35, w: 0.88},
  {x: -1.2, y: 1.45, w: 0.16},
  {x: 1.55, y: -1.35, w: 0.14},
];

function computeWeightedCov(pts: readonly WeightedPt[], mu: Pt2) {
  let sw = 0;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of pts) {
    const dx = p.x - mu[0];
    const dy = p.y - mu[1];
    sw += p.w;
    sxx += p.w * dx * dx;
    sxy += p.w * dx * dy;
    syy += p.w * dy * dy;
  }
  const cxx = sxx / sw;
  const cxy = sxy / sw;
  const cyy = syy / sw;
  const tr = cxx + cyy;
  const det = cxx * cyy - cxy * cxy;
  const disc = Math.sqrt(Math.max(0, 0.25 * tr * tr - det));
  const lam1 = 0.5 * tr + disc;
  const lam2 = Math.max(0.05, 0.5 * tr - disc);
  const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  return {cxx, cxy, cyy, lam1, lam2, std1: Math.sqrt(lam1), std2: Math.sqrt(lam2), angle};
}

export const S46_COV = computeWeightedCov(S46_POINTS, S46_MU);

// ---------------------------------------------------------------------------
// 6. s48: Chris Re whiteboard anisotropic ellipse theater + off-axis star point
// ---------------------------------------------------------------------------

export const S48_RED_MU: Pt2 = [-1.65, 0.55];
export const S48_BLUE_MU: Pt2 = [1.85, -0.45];

// Star point p* sits near the red ellipse's center along its minor (perpendicular) axis!
// When red stretches thin along angle = +34 deg, p* falls outside red's tight sigma_perp
// and flips smoothly from purple/red to pure blue!
export const S48_STAR_PT: Pt2 = [-0.62, -0.78];

export const S48_POINTS: readonly Pt2[] = [
  // Red diagonal cloud (aligned roughly along +34 deg around [-1.65, 0.55])
  [-3.25, -0.52],
  [-2.75, -0.18],
  [-2.30, 0.14],
  [-1.95, 0.36],
  [-1.55, 0.62],
  [-1.12, 0.90],
  [-0.72, 1.18],
  [-0.25, 1.48],
  [-2.55, 0.05],
  [-1.32, 0.72],
  [-0.90, 1.05],
  // Blue broader cloud around [1.85, -0.45]
  [0.75, -1.15],
  [1.15, -0.20],
  [1.45, -1.35],
  [1.75, 0.48],
  [1.95, -0.62],
  [2.25, -1.25],
  [2.55, 0.25],
  [2.85, -0.55],
  [3.05, -1.08],
  [1.35, 0.55],
  [2.35, 0.65],
  // Mid-zone points
  [0.05, -0.15],
  [0.25, 0.55],
];

// ---------------------------------------------------------------------------
// 7. s49: Monotone k-Means distortion vs veiled GMM log-likelihood
// ---------------------------------------------------------------------------

export const S49_KMEANS_J: readonly number[] = [8.6, 5.4, 3.6, 2.5, 1.95, 1.72, 1.68];
export const S49_GMM_LL: readonly number[] = [-8.4, -5.8, -4.1, -3.1, -2.55, -2.28, -2.18];

// ---------------------------------------------------------------------------
// 8. s50: True non-concave log-likelihood ell(theta) & smooth tangent surrogate L_t(theta)
// ---------------------------------------------------------------------------

export function s50TrueLL(x: number): number {
  // Smooth two-peak non-concave curve on x in [-3.2, 3.6]
  const peak1 = 2.35 * Math.exp(-0.42 * (x + 1.35) * (x + 1.35));
  const peak2 = 3.65 * Math.exp(-0.34 * (x - 1.45) * (x - 1.45));
  const base = 0.45 + 0.14 * Math.sin(0.9 * x);
  return base + peak1 + peak2;
}

export const S50_THETA_T = 0.25;
export const S50_THETA_NEXT = 0.88;

// Construct a strict concave quadratic surrogate L_t(theta) <= ell(theta) everywhere on [-3.2, 3.6]
// with exact value and first-derivative tangency at theta = S50_THETA_T!
const hEps = 1e-4;
const ellT = s50TrueLL(S50_THETA_T);
const ellPrimeT = (s50TrueLL(S50_THETA_T + hEps) - s50TrueLL(S50_THETA_T - hEps)) / (2 * hEps);
// Peak of quadratic at S50_THETA_NEXT = S50_THETA_T + ellPrimeT / (2 * curv)
const s50Curv = ellPrimeT / (2 * (S50_THETA_NEXT - S50_THETA_T));

export function s50Surrogate(x: number): number {
  const dx = x - S50_THETA_T;
  return ellT + ellPrimeT * dx - s50Curv * dx * dx;
}
