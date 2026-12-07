// Deterministic mathematical data & geometric generators for CS229 L11 Act 3 (s21..s30).
// Zero Math.random(), 100% pure mathematical functions grounded in CS229 Ch. 11.4–11.5.
import type {Vec3} from '../../cinema3d';
import type {Point} from '../../stage';

/** Deterministic seeded PRNG (mulberry32) for fixed point clouds with zero frame flicker. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Box-Muller standard normal pair. */
function gauss2(rng: () => number): [number, number] {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

/** 1D Gaussian PDF for clean bell curves. */
export function gaussianPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Rotated ellipse points in 2D data/screen coordinates. */
export function rotatedEllipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  segs = 72,
): Point[] {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s21: Two overlapping 2D Gaussian clusters + query point x^(i) (60% / 40% likelihood)
// ---------------------------------------------------------------------------
export type ClusterPoint = {x: number; y: number; c: 1 | 2};

export const S21_MU1: readonly [number, number] = [-1.45, 0.45];
export const S21_MU2: readonly [number, number] = [1.55, -0.35];
export const S21_QUERY: readonly [number, number] = [-0.15, 0.14];

export const S21_POINTS: readonly ClusterPoint[] = (() => {
  const rng = mulberry32(22911021);
  const out: ClusterPoint[] = [];
  // Cluster 1 (cyan, tilted +22 deg)
  for (let i = 0; i < 28; i++) {
    const [gx, gy] = gauss2(rng);
    const sx = gx * 0.78;
    const sy = gy * 0.46;
    const ca = Math.cos(0.38);
    const sa = Math.sin(0.38);
    const x = S21_MU1[0] + sx * ca - sy * sa;
    const y = S21_MU1[1] + sx * sa + sy * ca;
    if (Math.abs(x) < 3.6 && Math.abs(y) < 2.2) out.push({x, y, c: 1});
  }
  // Cluster 2 (gold, tilted -28 deg)
  for (let i = 0; i < 28; i++) {
    const [gx, gy] = gauss2(rng);
    const sx = gx * 0.84;
    const sy = gy * 0.50;
    const ca = Math.cos(-0.48);
    const sa = Math.sin(-0.48);
    const x = S21_MU2[0] + sx * ca - sy * sa;
    const y = S21_MU2[1] + sx * sa + sy * ca;
    if (Math.abs(x) < 3.6 && Math.abs(y) < 2.2) out.push({x, y, c: 2});
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s23: Soft-weighted cluster points, exact weighted mean & covariance ellipse
// ---------------------------------------------------------------------------
export type WeightedPoint = {x: number; y: number; w: number};

export const S23_OLD_MU: readonly [number, number] = [-1.15, -0.85];

export const S23_POINTS: readonly WeightedPoint[] = (() => {
  const rng = mulberry32(22911023);
  const out: WeightedPoint[] = [];
  // High-weight core cluster centered near (0.65, 0.45) tilted +30 deg
  const ca = Math.cos(0.52);
  const sa = Math.sin(0.52);
  for (let i = 0; i < 22; i++) {
    const [gx, gy] = gauss2(rng);
    const sx = gx * 0.92;
    const sy = gy * 0.40;
    const x = 0.65 + sx * ca - sy * sa;
    const y = 0.45 + sx * sa + sy * ca;
    const d2 = (x - 0.65) ** 2 + (y - 0.45) ** 2;
    const w = Math.max(0.35, Math.min(0.98, Math.exp(-0.28 * d2)));
    if (Math.abs(x) < 2.8 && Math.abs(y) < 2.2) out.push({x, y, w});
  }
  // Low-weight distant points (belong mostly to another component)
  for (let i = 0; i < 10; i++) {
    const [gx, gy] = gauss2(rng);
    const x = -1.65 + gx * 0.45;
    const y = -0.95 + gy * 0.42;
    if (Math.abs(x) < 2.8 && Math.abs(y) < 2.2) out.push({x, y, w: 0.08 + 0.06 * (i % 3)});
  }
  return out;
})();

export const S23_WEIGHTED_STATS = (() => {
  let wSum = 0;
  let mx = 0;
  let my = 0;
  for (const p of S23_POINTS) {
    wSum += p.w;
    mx += p.w * p.x;
    my += p.w * p.y;
  }
  mx /= wSum;
  my /= wSum;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of S23_POINTS) {
    const dx = p.x - mx;
    const dy = p.y - my;
    sxx += p.w * dx * dx;
    sxy += p.w * dx * dy;
    syy += p.w * dy * dy;
  }
  sxx /= wSum;
  sxy /= wSum;
  syy /= wSum;
  const tr = sxx + syy;
  const det = sxx * syy - sxy * sxy;
  const disc = Math.sqrt(Math.max(0, 0.25 * tr * tr - det));
  const lam1 = 0.5 * tr + disc;
  const lam2 = Math.max(0.04, 0.5 * tr - disc);
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  return {
    mx,
    my,
    rx: Math.sqrt(lam1),
    ry: Math.sqrt(lam2),
    angle,
  };
})();

// ---------------------------------------------------------------------------
// s25: 3D Nonlinear Neural Decoder Manifold g(z; theta) + Latent Samples
// ---------------------------------------------------------------------------
export const S25_LATENT_DOTS: readonly [number, number][] = (() => {
  const rng = mulberry32(22911025);
  const out: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const [gx, gy] = gauss2(rng);
    const r = Math.hypot(gx, gy);
    const scale = r > 1.75 ? 1.75 / r : 1;
    out.push([gx * scale, gy * scale]);
  }
  return out;
})();

/** Smooth nonlinear warp from latent (u,v) in [-1.2, 1.2]^2 into a curved 3D manifold in R^3. */
export function decoderManifold3D(u: number, v: number, warp: number): Vec3 {
  const w = Math.max(0, Math.min(1, warp));
  const x = u + w * (0.28 * Math.sin(1.45 * v) + 0.14 * u * v);
  const y = v + w * (0.24 * Math.cos(1.35 * u) - 0.12 * u * u);
  const z =
    0.15 +
    w * (0.58 * Math.sin(1.4 * u + 0.4 * v) * Math.cos(0.95 * v) + 0.26 * Math.cos(1.5 * v) + 0.28);
  return [x, y, z];
}

export const S25_MANIFOLD_ANCHORS: readonly [number, number][] = [
  [-0.75, -0.55],
  [0.15, -0.68],
  [0.72, 0.12],
  [-0.38, 0.58],
  [0.45, 0.65],
];

// ---------------------------------------------------------------------------
// s26: Smooth Variational Family Manifold Q (closed parametric boundary)
// ---------------------------------------------------------------------------
export function variationalFamilyBoundary(cx: number, cy: number, rx: number, ry: number, segs = 80): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const mod = 1 + 0.14 * Math.sin(2 * th - 0.5) + 0.08 * Math.cos(3 * th + 0.8);
    pts.push([cx + Math.cos(th) * rx * mod, cy + Math.sin(th) * ry * mod]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s29: Standard Normal Noise Cloud xi^(i) ~ N(0, I_k)
// ---------------------------------------------------------------------------
export const S29_NOISE_DOTS: readonly [number, number][] = (() => {
  const rng = mulberry32(22911029);
  const out: [number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const [gx, gy] = gauss2(rng);
    const r = Math.hypot(gx, gy);
    const s = r > 1.7 ? 1.7 / r : 1;
    out.push([gx * s, gy * s]);
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s30: 3D Correlated Point Cloud + 2D Principal Linear Subspace for PCA Pivot
// ---------------------------------------------------------------------------
export type PcaCloudPoint = {
  p3: Vec3;
  proj3: Vec3;
  u: number;
  v: number;
};

// Orthonormal tilted plane basis u1, u2 and normal n in R^3
const U1_RAW: Vec3 = [0.84, 0.42, 0.34];
const u1Len = Math.hypot(U1_RAW[0], U1_RAW[1], U1_RAW[2]);
export const PCA_U1: Vec3 = [U1_RAW[0] / u1Len, U1_RAW[1] / u1Len, U1_RAW[2] / u1Len];

const U2_RAW: Vec3 = [-0.46, 0.87, 0.16];
const u2Dot = U2_RAW[0] * PCA_U1[0] + U2_RAW[1] * PCA_U1[1] + U2_RAW[2] * PCA_U1[2];
const U2_ORTH: Vec3 = [
  U2_RAW[0] - u2Dot * PCA_U1[0],
  U2_RAW[1] - u2Dot * PCA_U1[1],
  U2_RAW[2] - u2Dot * PCA_U1[2],
];
const u2Len = Math.hypot(U2_ORTH[0], U2_ORTH[1], U2_ORTH[2]);
export const PCA_U2: Vec3 = [U2_ORTH[0] / u2Len, U2_ORTH[1] / u2Len, U2_ORTH[2] / u2Len];

export const PCA_NORMAL: Vec3 = [
  PCA_U1[1] * PCA_U2[2] - PCA_U1[2] * PCA_U2[1],
  PCA_U1[2] * PCA_U2[0] - PCA_U1[0] * PCA_U2[2],
  PCA_U1[0] * PCA_U2[1] - PCA_U1[1] * PCA_U2[0],
];

export function pcaPlanePoint(u: number, v: number): Vec3 {
  return [
    u * PCA_U1[0] + v * PCA_U2[0],
    u * PCA_U1[1] + v * PCA_U2[1],
    0.18 + u * PCA_U1[2] + v * PCA_U2[2],
  ];
}

export const S30_PCA_CLOUD: readonly PcaCloudPoint[] = (() => {
  const rng = mulberry32(22911030);
  const out: PcaCloudPoint[] = [];
  for (let i = 0; i < 42; i++) {
    const [g1, g2] = gauss2(rng);
    const [g3] = gauss2(rng);
    const u = Math.max(-1.35, Math.min(1.35, g1 * 0.72));
    const v = Math.max(-1.05, Math.min(1.05, g2 * 0.44));
    const h = Math.max(-0.34, Math.min(0.34, g3 * 0.14));
    const proj3 = pcaPlanePoint(u, v);
    const p3: Vec3 = [
      proj3[0] + h * PCA_NORMAL[0],
      proj3[1] + h * PCA_NORMAL[1],
      proj3[2] + h * PCA_NORMAL[2],
    ];
    out.push({p3, proj3, u, v});
  }
  return out;
})();
