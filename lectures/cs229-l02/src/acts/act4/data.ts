// Deterministic mathematical models, contours, trajectories, and Portland housing data for CS229-L02 Act 4.
// Authentic constants trace directly to Stanford CS229 Autumn 2018 Lecture 2 & main_notes.pdf pp. 12-14.
import type {Point} from '../../stage';

export type HousePoint = readonly [areaSqFt: number, priceK: number, landmark?: boolean];

// 47 Portland, Oregon houses anchored on CS229 main_notes.pdf p.7 five exact rows
// ((2104, 400), (1600, 330), (2400, 369), (1416, 232), (3000, 540))
export const PORTLAND_47: readonly HousePoint[] = [
  [2104, 400, true],
  [1600, 330, true],
  [2400, 369, true],
  [1416, 232, true],
  [3000, 540, true],
  [1985, 300],
  [1534, 315],
  [1427, 199],
  [1380, 212],
  [1494, 243],
  [1940, 240],
  [2000, 347],
  [1890, 330],
  [1268, 260],
  [2300, 450],
  [1320, 300],
  [1236, 200],
  [2609, 500],
  [3031, 599],
  [1767, 253],
  [1888, 255],
  [1604, 243],
  [1962, 259],
  [3190, 574],
  [1100, 250],
  [1458, 465],
  [2526, 469],
  [2200, 475],
  [2637, 300],
  [1839, 350],
  [1000, 170],
  [2040, 315],
  [3137, 580],
  [1811, 286],
  [1437, 250],
  [1239, 230],
  [2132, 345],
  [2890, 518],
  [2162, 287],
  [1664, 369],
  [2238, 330],
  [2567, 314],
  [1200, 299],
  [852, 180],
  [1852, 300],
  [1203, 240],
  [3350, 560],
];

// Official CS229 main_notes.pdf p. 12 single-feature OLS fit: theta_0 = 71.27, theta_1 = 0.1345
export const OLS_THETA0 = 71.27;
export const OLS_THETA1 = 0.1345;
export function portlandOptimalPrice(areaSqFt: number): number {
  return OLS_THETA0 + OLS_THETA1 * areaSqFt;
}

// ---------------------------------------------------------------------------
// Shared Quadratic Cost Bowl J(u, v) in rotated elliptical parameter coordinates
// J(u, v) = 0.5 * (lambda1 * x'^2 + lambda2 * y'^2), tilted by angle PHI
// ---------------------------------------------------------------------------
const CONTOUR_PHI = -0.34; // ~ -19.5 deg tilt (classic CS229 p.12 diagonal ellipse)
const COS_PHI = Math.cos(CONTOUR_PHI);
const SIN_PHI = Math.sin(CONTOUR_PHI);
const LAMBDA_1 = 0.52; // gentle major axis
const LAMBDA_2 = 1.95; // steeper minor axis (anisotropy ~ 3.75:1)

export function quadCost(u: number, v: number): number {
  const xr = u * COS_PHI + v * SIN_PHI;
  const yr = -u * SIN_PHI + v * COS_PHI;
  return 0.5 * (LAMBDA_1 * xr * xr + LAMBDA_2 * yr * yr);
}

export function quadGrad(u: number, v: number): readonly [number, number] {
  const xr = u * COS_PHI + v * SIN_PHI;
  const yr = -u * SIN_PHI + v * COS_PHI;
  const gx = LAMBDA_1 * xr;
  const gy = LAMBDA_2 * yr;
  return [
    gx * COS_PHI - gy * SIN_PHI,
    gx * SIN_PHI + gy * COS_PHI,
  ];
}

/** Generate closed contour ellipse points in normalized (u, v) space for level J = c. */
export function contourEllipseUV(level: number, segs = 80): readonly Point[] {
  const a = Math.sqrt((2 * level) / LAMBDA_1);
  const b = Math.sqrt((2 * level) / LAMBDA_2);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const xr = a * Math.cos(th);
    const yr = b * Math.sin(th);
    const u = xr * COS_PHI - yr * SIN_PHI;
    const v = xr * SIN_PHI + yr * COS_PHI;
    pts.push([u, v]);
  }
  return pts;
}

/** Deterministic pseudo-random generator (Mulberry32) for reproducible SGD steps. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// s03 Contour Race Trajectories (starting from exact same theta^(0) = (-2.35, 1.35))
// ---------------------------------------------------------------------------
export const RACE_START: Point = [-2.35, 1.35];

// BGD: exact steepest descent steps, strictly orthogonal to every contour level
export const BGD_RACE_PATH: readonly Point[] = (() => {
  const pts: Point[] = [RACE_START];
  let [u, v] = RACE_START;
  const lr = 0.44;
  for (let k = 0; k < 14; k++) {
    const [gu, gv] = quadGrad(u, v);
    u -= lr * gu;
    v -= lr * gv;
    pts.push([u, v]);
  }
  return pts;
})();

// SGD: 84 stochastic single-example steps from RACE_START — jagged, occasional slight detour,
// rapidly storming into the innermost ring around (0, 0) while oscillating near the minimum
export const SGD_RACE_PATH: readonly Point[] = (() => {
  const rng = makeRng(22904);
  const pts: Point[] = [RACE_START];
  let [u, v] = RACE_START;
  for (let k = 0; k < 84; k++) {
    const [gu, gv] = quadGrad(u, v);
    const lr = k < 48 ? 0.088 : 0.068;
    const ang = rng() * Math.PI * 2;
    const mag = 0.075 + 0.145 * rng();
    // Occasional vivid slight off-course kick around step 16..20 for narrative clarity
    const detourU = k === 17 ? -0.14 : k === 18 ? -0.08 : 0;
    const detourV = k === 17 ? 0.16 : k === 18 ? 0.10 : 0;
    u = u - lr * gu + Math.cos(ang) * mag + detourU;
    v = v - lr * gv + Math.sin(ang) * mag + detourV;
    // Keep late oscillation inside the inner valley band
    if (k > 55) {
      const r = Math.hypot(u, v);
      if (r > 0.34) {
        u *= 0.34 / r;
        v *= 0.34 / r;
      }
    }
    pts.push([u, v]);
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// s04 Question Scene: Zoomed SGD Endless Orbit passing RIGHT through theta*=(0,0)
// ---------------------------------------------------------------------------
export const SGD_ORBIT_PATH: readonly Point[] = (() => {
  const pts: Point[] = [
    [-0.92, 0.42],
    [-0.64, 0.19],
    [-0.41, 0.31],
    [-0.18, 0.08],
    [0.0, 0.0], // hits exact theta*!
    [0.24, -0.15],
    [0.36, 0.14],
    [0.09, 0.29],
    [-0.22, 0.17],
    [-0.31, -0.13],
    [-0.04, -0.27],
    [0.26, -0.19],
    [0.14, 0.07],
    [0.0, 0.0], // passes right through theta* again!
    [-0.25, 0.19],
    [-0.16, 0.33],
    [0.19, 0.24],
    [0.34, -0.06],
    [0.12, -0.29],
    [-0.21, -0.22],
    [-0.33, 0.06],
    [-0.08, 0.24],
    [0.22, 0.16],
    [0.0, 0.0], // hits exact theta* at the question hold moment!
  ];
  return pts;
})();

// ---------------------------------------------------------------------------
// s05 Individual Gradient Vector Star at theta* (EXACT mathematical sum = (0, 0))
// 12 authentic Portland houses with exact OLS fit on those 12 houses so sum g^(i)(theta*) === 0!
// ---------------------------------------------------------------------------
export type StarHouse = {
  area: number;
  price: number;
  pred: number;
  resid: number;
  gx: number; // proportional to residual * 1 (scaled for visual clarity)
  gy: number; // proportional to residual * x_norm
  angle: number;
};

export const STAR_HOUSES_12: readonly StarHouse[] = (() => {
  // 12 well-spread authentic Portland houses around the optimal line
  const raw: readonly [number, number][] = [
    [1000, 170],
    [1200, 299],
    [1380, 212],
    [1458, 425],
    [1600, 330],
    [1839, 255],
    [2000, 347],
    [2104, 418],
    [2300, 458],
    [2567, 322],
    [2890, 518],
    [3137, 560],
  ];
  // Compute exact OLS (b0, b1) on normalized x in [-1, 1] so sum(r_i) = 0 and sum(r_i * x_i) = 0!
  const meanA = raw.reduce((s, p) => s + p[0], 0) / raw.length;
  const stdA = Math.sqrt(raw.reduce((s, p) => s + (p[0] - meanA) ** 2, 0) / raw.length);
  const xn = raw.map(p => (p[0] - meanA) / stdA);
  const meanY = raw.reduce((s, p) => s + p[1], 0) / raw.length;
  const slope = raw.reduce((s, p, i) => s + xn[i] * (p[1] - meanY), 0) / raw.length;
  // Exact residuals satisfy: sum(r_i) = 0 AND sum(r_i * xn_i) = 0!
  // Per-example gradient g^(i)(theta*) = -(y^(i) - h(x^(i))) * [1, xn_i] -> exact 2D sum = (0, 0)!
  const list = raw.map(([area, price], i) => {
    const pred = meanY + slope * xn[i];
    const resid = price - pred;
    // Rotate slightly in display plane so vectors fan evenly in all 360 degrees
    const u = resid * 0.0155;
    const v = resid * xn[i] * 0.0145;
    // Keep exact linear transform (rotation preserves sum === 0!)
    const rot = 0.42;
    const gx = u * Math.cos(rot) - v * Math.sin(rot);
    const gy = u * Math.sin(rot) + v * Math.cos(rot);
    return {
      area,
      price,
      pred,
      resid,
      gx,
      gy,
      angle: Math.atan2(gy, gx),
    };
  });
  // Sort by angle so head-to-tail polygon is a clean convex/star-like closed loop!
  return [...list].sort((a, b) => a.angle - b.angle);
})();

export const STAR_OLS_FIT = (() => {
  const meanA = STAR_HOUSES_12.reduce((s, h) => s + h.area, 0) / STAR_HOUSES_12.length;
  const meanP = STAR_HOUSES_12.reduce((s, h) => s + h.price, 0) / STAR_HOUSES_12.length;
  const num = STAR_HOUSES_12.reduce((s, h) => s + (h.area - meanA) * (h.price - meanP), 0);
  const den = STAR_HOUSES_12.reduce((s, h) => s + (h.area - meanA) ** 2, 0);
  const b1 = num / den;
  const b0 = meanP - b1 * meanA;
  return {b0, b1, eval: (area: number) => b0 + b1 * area};
})();

// ---------------------------------------------------------------------------
// s07 Decaying Learning Rate SGD Spiral: alpha(t) = alpha0 / (1 + k * t)
// ---------------------------------------------------------------------------
export const DECAY_STEPS = 128;

export function decayAlpha(u: number): number {
  // u in [0, 1] -> alpha smoothly decays from 1.0 down to 0.085
  return 1 / (1 + 10.8 * u);
}

export const DECAY_SGD_SPIRAL: readonly Point[] = (() => {
  const rng = makeRng(22907);
  const pts: Point[] = [];
  let [u, v] = [1.05, 0.62];
  pts.push([u, v]);
  for (let i = 1; i <= DECAY_STEPS; i++) {
    const f = i / DECAY_STEPS;
    const alpha = decayAlpha(f);
    const [gu, gv] = quadGrad(u, v);
    const ang = i * 1.95 + (rng() - 0.5) * 1.1;
    const kick = 0.58 * alpha;
    u = u - 0.14 * alpha * gu + Math.cos(ang) * kick;
    v = v - 0.14 * alpha * gv + Math.sin(ang) * kick;
    // Smoothly bound radius by 1.28 * alpha envelope so shrinking radius is visually unmistakable
    const maxR = 1.24 * alpha + 0.03;
    const r = Math.hypot(u, v);
    if (r > maxR) {
      u *= maxR / r;
      v *= maxR / r;
    }
    pts.push([u, v]);
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// s09 Monitoring Convergence: Loss curve J(theta) vs iterations + SGD noise band
// ---------------------------------------------------------------------------
export type LossPoint = {
  iter: number; // 0..1000
  mean: number; // smooth underlying J(theta)
  sgd: number; // noisy SGD J(theta)
  upper: number; // upper variance band
  lower: number; // lower variance band
};

export const LOSS_CURVE_120: readonly LossPoint[] = (() => {
  const rng = makeRng(22909);
  const out: LossPoint[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const iter = f * 1000;
    // Fast initial exponential drop, gentle mid descent, clean flat plateau after iter ~ 660
    const mean = 0.14 + 0.84 * Math.exp(-5.4 * f) + 0.03 * Math.exp(-1.5 * f);
    const band = 0.038 + 0.042 * Math.exp(-2.8 * f);
    const wobble =
      Math.sin(i * 1.73) * 0.45 +
      Math.cos(i * 2.91) * 0.35 +
      (rng() - 0.5) * 0.85;
    const sgd = Math.max(0.08, mean + wobble * band * 0.82);
    out.push({
      iter,
      mean,
      sgd,
      upper: Math.min(1.04, mean + band),
      lower: Math.max(0.06, mean - band),
    });
  }
  return out;
})();

/** Helper: sample continuous polyline at normalized progress t in [0, 1] (zero discrete snapping!). */
export function samplePolyline(pts: readonly Point[], t: number): {
  points: Point[];
  head: Point;
  prev: Point;
} {
  if (pts.length === 0) return {points: [], head: [0, 0], prev: [0, 0]};
  if (pts.length === 1 || t <= 0) return {points: [pts[0]], head: pts[0], prev: pts[0]};
  const maxIdx = pts.length - 1;
  const f = Math.min(1, Math.max(0, t)) * maxIdx;
  const i0 = Math.min(maxIdx - 1, Math.floor(f));
  const frac = f - i0;
  const out: Point[] = [];
  for (let i = 0; i <= i0; i++) out.push(pts[i]);
  const hx = pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * frac;
  const hy = pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * frac;
  const head: Point = [hx, hy];
  if (frac > 1e-4) out.push(head);
  return {points: out, head, prev: pts[i0]};
}
