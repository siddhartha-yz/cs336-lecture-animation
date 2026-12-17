// Stanford CS229 L11 · Act 2 (Deriving General EM, Tightness & the ELBO) — Mathematical Models & Data.
import type {Vec3} from '../../cinema3d';

/** Smooth bimodal log-likelihood landscape \log p(x; \theta) over \theta \in [0, 10]. */
export function trueLogLik(th: number): number {
  const g1 = 1.65 * Math.exp(-((th - 3.0) ** 2) / 3.2);
  const g2 = 2.45 * Math.exp(-((th - 6.9) ** 2) / 4.2);
  return -3.25 + g1 + g2 - 0.035 * (th - 5.0) ** 2;
}

/** First derivative of trueLogLik for exact tangent lower-bound construction. */
export function trueLogLikDeriv(th: number): number {
  const h = 1e-4;
  return (trueLogLik(th + h) - trueLogLik(th - h)) / (2 * h);
}

/**
 * Valid concave lower bound ELBO(x; Q, \theta) anchored at \theta_0 with vertical KL gap >= 0.
 * Satisfies ELBO(\theta) <= trueLogLik(\theta) across [0, 10], touching with exact tangency when gap = 0.
 */
export function elboCurve(th: number, th0: number, gap: number, curv = 0.24): number {
  const y0 = trueLogLik(th0) - gap;
  const s0 = trueLogLikDeriv(th0);
  const quad = y0 + s0 * (th - th0) - curv * (th - th0) ** 2;
  // Softly cap below trueLogLik so global lower-bound property visibly holds everywhere.
  const ceil = trueLogLik(th) - (gap > 0 ? Math.min(gap * 0.45, 0.14) : 0);
  return Math.min(quad, ceil - 0.015 * (th - th0) ** 2);
}

/** Discrete joint probabilities p(x, z; \theta) across z \in {1..5} summing to p(x; \theta) = 0.40. */
export const JOINT_P_XZ = [0.06, 0.14, 0.10, 0.07, 0.03] as const;
export const MARGINAL_P_X = 0.40;

/** Arbitrary initial Q(z) (positive, sums to 1.00) producing uneven ratios p(x,z)/Q(z). */
export const ARBITRARY_Q = [0.24, 0.18, 0.22, 0.20, 0.16] as const;

/** Second arbitrary Q(z) for candidate family in s14. */
export const ARBITRARY_Q_ALT = [0.10, 0.26, 0.34, 0.18, 0.12] as const;

/** Exact posterior Q^*(z) = p(z | x; \theta) = p(x, z; \theta) / p(x; \theta), sums to 1.00. */
export const EXACT_POSTERIOR_Q = JOINT_P_XZ.map(v => v / MARGINAL_P_X);

/** Per-point distinct posterior distributions Q_i(z^{(i)}) over 3 latent clusters for 5 data tokens (s16). */
export const PER_POINT_POSTERIORS: readonly (readonly [number, number, number])[] = [
  [0.76, 0.16, 0.08],
  [0.14, 0.72, 0.14],
  [0.44, 0.42, 0.14],
  [0.10, 0.22, 0.68],
  [0.62, 0.26, 0.12],
];

/** Monotonic EM ascent trajectory \ell(\theta^{(t)}) across iterations t = 0..6 (s17). */
export const EM_ASCENT_MAIN = [1.2, 3.15, 4.55, 5.45, 5.98, 6.22, 6.32] as const;

/** Secondary initialization converging to a distinct local optimum (s17). */
export const EM_ASCENT_LOCAL = [0.7, 2.05, 3.1, 3.78, 4.12, 4.24, 4.28] as const;

/** Continuous posterior density p(z | x; \theta) over z \in [-3, 3] (s18). */
export function targetPosteriorDensity(z: number): number {
  const m1 = 0.56 * Math.exp(-((z + 0.85) ** 2) / 0.52);
  const m2 = 0.88 * Math.exp(-((z - 0.95) ** 2) / 0.68);
  return m1 + m2;
}

/** Initial mismatched variational distribution Q(z) over z \in [-3, 3] (s18). */
export function initialVariationalQ(z: number): number {
  return 0.78 * Math.exp(-((z + 0.35) ** 2) / 1.45);
}

/** Smooth concave 3D ELBO(Q, \theta) surface over u=Q \in [-1.75, 1.75], v=\theta \in [-1.75, 1.75] (s19). */
export function elboSurface3D(u: number, v: number): number {
  // Gently coupled positive-definite quadratic bowl centered at (0.35, 0.40) so E/M zigzags climb cleanly above z=0.
  const du = u - 0.35;
  const dv = v - 0.40;
  const quad = 0.32 * du * du + 0.30 * dv * dv - 0.36 * du * dv;
  return 1.95 - 0.42 * quad;
}

/**
 * Exact alternating coordinate-ascent path on elboSurface3D(u, v):
 * Odd steps maximize along u (E-step over Q), even steps maximize along v (M-step over \theta).
 */
export function buildCoordAscentPath(): readonly {
  from: readonly [number, number];
  to: readonly [number, number];
  kind: 'E' | 'M';
}[] {
  const segs: {from: readonly [number, number]; to: readonly [number, number]; kind: 'E' | 'M'}[] = [];
  let u = -1.45;
  let v = -1.35;
  const uStar = 0.35;
  const vStar = 0.40;
  // Optimal conditional updates for 0.32 du^2 + 0.30 dv^2 - 0.36 du dv:
  // d/du = 0 => du = (0.36 / 0.64) dv = 0.5625 dv
  // d/dv = 0 => dv = (0.36 / 0.60) du = 0.60 du
  for (let k = 0; k < 4; k++) {
    const nextU = uStar + 0.5625 * (v - vStar);
    segs.push({from: [u, v], to: [nextU, v], kind: 'E'});
    u = nextU;
    const nextV = vStar + 0.60 * (u - uStar);
    segs.push({from: [u, v], to: [u, nextV], kind: 'M'});
    v = nextV;
  }
  return segs;
}

export const COORD_ASCENT_SEGS = buildCoordAscentPath();

/** Sample a smooth 3D curve lying directly on elboSurface3D along a straight (u, v) segment. */
export function sampleSurfaceSeg3D(
  from: readonly [number, number],
  to: readonly [number, number],
  tFrac: number,
  steps = 20,
  zLift = 0.04,
): Vec3[] {
  const pts: Vec3[] = [];
  const lim = Math.max(0, Math.min(1, tFrac));
  if (lim <= 0.004) return pts;
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * lim;
    const u = from[0] + (to[0] - from[0]) * f;
    const v = from[1] + (to[1] - from[1]) * f;
    pts.push([u, v, elboSurface3D(u, v) + zLift]);
  }
  return pts;
}

/** Deterministic pseudo-random offsets for the diffusion reverse-denoising emblem (s20). */
export const DIFFUSION_SEEDS: readonly (readonly [number, number])[] = [
  [-0.92, -0.58],
  [0.84, -0.66],
  [-0.78, 0.72],
  [0.90, 0.54],
  [-0.24, -0.94],
  [0.32, 0.88],
  [-0.98, 0.10],
  [0.96, -0.08],
  [-0.48, 0.36],
  [0.52, -0.34],
  [-0.14, 0.52],
  [0.18, -0.48],
];
