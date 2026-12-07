// Deterministic mathematical models & analytical trajectories for CS229 L08 · Act 4.
// Grounded strictly in CS229 Spring 2026 Lecture 7 (Tengyu Ma) & Notes Ch. 7.3 (pp. 93-95, Eqs. 7.38-7.42, Fig. 7.4).
import type {Vec3} from '../../cinema3d';

/** Sample 4-entry vector values for s31 MM_{W,b}(z) = Wz + b visual bars. */
export const MM_INPUT_Z: readonly number[] = [0.78, -0.45, 0.92, 0.34];
export const MM_OUTPUT_Y: readonly number[] = [0.62, 0.88, -0.35, 0.74];

/** 50-layer plain network forward signal envelope (smoothly decays & distorts with depth u in [0, 1]). */
export function plainForwardWave(u: number): number {
  const decay = Math.exp(-2.15 * u);
  const carrier = Math.sin(u * Math.PI * 11.5);
  const distort = 0.42 * Math.sin(u * Math.PI * 29.0) * u + 0.22 * Math.cos(u * Math.PI * 43.0) * u * u;
  return (carrier * decay + distort * Math.exp(-1.1 * u)) * 0.85;
}

/** 50-layer plain network backward gradient envelope (starts at right u=1, oscillates & vanishes toward u=0). */
export function plainBackwardGrad(u: number): number {
  const fromRight = 1 - u; // 0 at loss (right), 1 at early layer (left)
  const decay = Math.exp(-3.1 * fromRight);
  const osc = Math.cos(fromRight * Math.PI * 19.0) + 0.48 * Math.sin(fromRight * Math.PI * 33.0);
  return osc * decay * 0.72;
}

/** Training error curves for s36 (56-layer plain vs 56-layer ResNet style empirical gap, t in [0, 1]). */
export function plainTrainError(t: number): number {
  return 0.31 + 0.56 * Math.exp(-3.4 * t) + 0.028 * Math.sin(t * 14) * Math.exp(-1.4 * t);
}

export function resTrainError(t: number): number {
  return 0.055 + 0.815 * Math.exp(-5.6 * t) + 0.012 * Math.sin(t * 12) * Math.exp(-2.6 * t);
}

/** Empirical residual branch depth comparison rows for s38 (sweet spot at 2-3 layers). */
export type BranchDepthSpec = {
  readonly label: string;
  readonly layers: number; // 1, 2, 3, or 10 (drawn with ellipsis)
  readonly score: number; // normalized empirical effectiveness in (0, 1]
  readonly sweet: boolean;
};

export const BRANCH_DEPTH_SPECS: readonly BranchDepthSpec[] = [
  {label: '1 Layer', layers: 1, score: 0.58, sweet: false},
  {label: '2 Layers', layers: 2, score: 0.94, sweet: true},
  {label: '3 Layers', layers: 3, score: 0.91, sweet: true},
  {label: 'L Layers', layers: 10, score: 0.49, sweet: false},
];

/**
 * s39 Left 3D Surface: Ill-conditioned narrow curved canyon (plain deep network).
 * High condition number (sharp steep walls perpendicular to a slowly sloped twisted trough).
 */
export function illConditionedLossZ(u: number, v: number): number {
  // Rotated & gently curved narrow canyon
  const ang = 0.52;
  const xr = u * Math.cos(ang) + v * Math.sin(ang);
  const yr = -u * Math.sin(ang) + v * Math.cos(ang);
  const troughOffset = yr - 0.16 * xr * xr;
  const raw = 0.09 * xr * xr + 1.55 * troughOffset * troughOffset;
  return Math.min(1.45, 0.06 + raw);
}

/**
 * s39 Right 3D Surface: Well-conditioned isotropic smooth bowl (ResNet with +I skip conditioning).
 * Condition number kappa ~ 1: smooth circular contours and direct radial descent.
 */
export function wellConditionedLossZ(u: number, v: number): number {
  const r2 = u * u + v * v;
  return Math.min(1.45, 0.06 + 0.44 * r2);
}

/** Precompute deterministic SGD trajectory on the ill-conditioned canyon (dramatic wall-to-wall zigzag). */
function buildIllSgdPath(): Vec3[] {
  const pts: Vec3[] = [];
  const ang = 0.52;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  // Start high along the canyon in rotated (xr, yr) coordinates and bounce sharply across yr
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const xr = 1.18 * (1 - 0.62 * f); // sluggish progress along the valley floor
    const sign = i % 2 === 0 ? 1 : -1;
    const bounce = 0.54 * Math.pow(0.91, i) * sign;
    const yr = 0.16 * xr * xr + bounce;
    const u = xr * ca - yr * sa;
    const v = xr * sa + yr * ca;
    const z = illConditionedLossZ(u, v) + 0.035;
    pts.push([u, v, z]);
  }
  return pts;
}

/** Precompute smooth direct gradient-descent path on the well-conditioned residual bowl. */
function buildWellSgdPath(): Vec3[] {
  const pts: Vec3[] = [];
  const steps = 40;
  const u0 = 1.08;
  const v0 = -0.82;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const decay = Math.exp(-3.4 * f);
    const u = u0 * decay;
    const v = v0 * decay;
    const z = wellConditionedLossZ(u, v) + 0.035;
    pts.push([u, v, z]);
  }
  return pts;
}

export const ILL_SGD_PATH: readonly Vec3[] = buildIllSgdPath();
export const WELL_SGD_PATH: readonly Vec3[] = buildWellSgdPath();

/** Sample a polyline of Vec3 at continuous progress t in [0, 1] with exact floating-point interpolation. */
export function sliceVec3Path(path: readonly Vec3[], t: number): Vec3[] {
  if (t <= 0 || path.length < 2) return [];
  if (t >= 1) return [...path];
  const scaled = t * (path.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const out: Vec3[] = path.slice(0, idx + 1);
  if (idx + 1 < path.length && frac > 1e-4) {
    const a = path[idx];
    const b = path[idx + 1];
    out.push([
      a[0] + (b[0] - a[0]) * frac,
      a[1] + (b[1] - a[1]) * frac,
      a[2] + (b[2] - a[2]) * frac,
    ]);
  }
  return out;
}
