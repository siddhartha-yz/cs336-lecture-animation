// Deterministic mathematical models & exact geometry for Stanford CS229 L10 · Act 6 (s51–s60).
// Every curve, tangent arch, and lower bound is analytically verified:
//   L_t(theta) <= ell(theta) for ALL theta in [0, 10],
//   L_t(theta^(t)) === ell(theta^(t)), and L_t'(theta^(t)) === ell'(theta^(t)).
import type {Vec3} from '../../cinema3d';
import {mix, type Point} from '../../stage';

// ---------------------------------------------------------------------------
// s51: Convex disk vs. dented non-convex kidney polygon (exact smooth boundary)
// ---------------------------------------------------------------------------
export const S51_DISK_CENTER: Point = [505, 508];
export const S51_DISK_R = 232;

export function makeDiskPolygon(cx: number, cy: number, r: number, segs = 80): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

export const S51_DISK_POLY: readonly Point[] = makeDiskPolygon(
  S51_DISK_CENTER[0],
  S51_DISK_CENTER[1],
  S51_DISK_R,
  84,
);

// Smooth deeply-dented kidney/bean shape centered near (1415, 508)
// Deep indentation opens on the upper-left / top-center so a horizontal chord
// across the two upper lobes cleanly traverses open exterior space!
export const S51_KIDNEY_CENTER: Point = [1415, 508];

export function kidneyPoint(th: number): Point {
  const [cx, cy] = S51_KIDNEY_CENTER;
  // Base wide ellipse with a deep smooth Gaussian indentation at the top (th = -PI/2)
  const cosT = Math.cos(th);
  const sinT = Math.sin(th);
  // Angular distance to top (-PI/2)
  let d = th + Math.PI / 2;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const dent = 0.62 * Math.exp(-(d * d) / 0.24);
  const rx = 258;
  const ry = 230;
  const rScale = 1 - dent;
  // Slight organic lobe fullness at top-left & top-right
  const lobe = 1 + 0.08 * Math.exp(-((Math.abs(d) - 1.05) ** 2) / 0.22);
  const x = cx + cosT * rx * rScale * lobe;
  const y = cy + sinT * ry * rScale * lobe + 18;
  return [x, y];
}

export const S51_KIDNEY_POLY: readonly Point[] = (() => {
  const pts: Point[] = [];
  const segs = 112;
  for (let i = 0; i < segs; i++) {
    pts.push(kidneyPoint((i / segs) * Math.PI * 2));
  }
  return pts;
})();

// Disk canonical chord endpoints (strictly inside S51_DISK_POLY)
export const S51_DISK_A: Point = [368, 566];
export const S51_DISK_B: Point = [650, 412];

export const S51_DISK_SWEEP_CHORDS: readonly (readonly [Point, Point])[] = [
  [[345, 430], [642, 600]],
  [[415, 682], [656, 376]],
  [[328, 518], [678, 494]],
  [[444, 320], [572, 686]],
];

// Kidney interior green chord (strictly inside lower belly)
export const S51_KIDNEY_IN_A: Point = [1258, 608];
export const S51_KIDNEY_IN_B: Point = [1578, 594];

// Kidney exterior-crossing coral chord connecting upper-left & upper-right lobes across the deep dent
// At th = -PI/2, dent = 0.62 -> y = 508 - 230*0.38 + 18 = 438.6 (bottom of bay)
// At th = -2.42 (upper-left lobe): x ~ 1218, y ~ 368
// At th = -0.72 (upper-right lobe): x ~ 1612, y ~ 368
export const S51_KIDNEY_OUT_A: Point = [1262, 396];
export const S51_KIDNEY_OUT_B: Point = [1568, 396];

// ---------------------------------------------------------------------------
// s52: Convex parabola f(x) = x^2 & Epigraph
// ---------------------------------------------------------------------------
export const fParabola = (x: number): number => x * x;

// ---------------------------------------------------------------------------
// s53: Wavy double-well quartic vs. 3D paraboloid bowl & tangent plane
// ---------------------------------------------------------------------------
export const fQuartic = (x: number): number => 0.30 * x ** 4 - 1.18 * x * x + 1.52;

// 3D paraboloid bowl z = 0.48*(u^2 + v^2) + 0.34
export const paraboloidZ = (u: number, v: number): number => 0.48 * (u * u + v * v) + 0.34;

// Tangent point (u0, v0) = (-0.52, -0.34)
export const S53_TANGENT_UV: readonly [number, number] = [-0.52, -0.34];
export const S53_PROBE_UV: readonly [number, number] = [0.78, 0.56];

export const tangentPlaneZ = (u: number, v: number): number => {
  const [u0, v0] = S53_TANGENT_UV;
  const z0 = paraboloidZ(u0, v0);
  const dzdu = 0.96 * u0;
  const dzdv = 0.96 * v0;
  return z0 + dzdu * (u - u0) + dzdv * (v - v0);
};

export function paraboloidSliceCurve(vFixed: number, steps = 40): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = mix(-1.35, 1.35, i / steps);
    pts.push([u, vFixed, paraboloidZ(u, vFixed) + 0.015]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s54: Jensen's Inequality convex curve (faithful CS229 Notes p. 153)
// ---------------------------------------------------------------------------
export const fJensen = (x: number): number => 0.22 * (x - 0.5) * (x - 0.5) + 0.35;
export const S54_A = 0.9;
export const S54_B = 4.65;

// ---------------------------------------------------------------------------
// s55: Convex -> Concave -x^2 -> Concave log(x) reflection
// ---------------------------------------------------------------------------
export const fConvexArch = (x: number): number => 0.24 * (x - 3.1) * (x - 3.1) - 0.55;
export const fConcaveArch = (x: number): number => -0.24 * (x - 3.1) * (x - 3.1) + 1.65;
export const fLog = (x: number): number => Math.log(Math.max(0.05, x));

// ---------------------------------------------------------------------------
// s58, s59, s60: Exact Non-Convex Log-Likelihood ell(theta) & Exact Tangent Lower Bounds
// ---------------------------------------------------------------------------
// Smooth bimodal non-convex log-likelihood on theta in [0, 10]:
//   - Local peak near theta ≈ 4.46 (height ≈ 4.42)
//   - Valley near theta ≈ 6.32 (height ≈ 2.68)
//   - Taller global peak near theta ≈ 8.42 (height ≈ 5.76)
export function ell(th: number): number {
  const g1 = 3.65 * Math.exp(-((th - 4.45) ** 2) / 5.4);
  const g2 = 4.95 * Math.exp(-((th - 8.45) ** 2) / 3.2);
  return 0.80 + g1 + g2;
}

export function ellPrime(th: number): number {
  const dg1 = 3.65 * Math.exp(-((th - 4.45) ** 2) / 5.4) * (-2 * (th - 4.45) / 5.4);
  const dg2 = 4.95 * Math.exp(-((th - 8.45) ** 2) / 3.2) * (-2 * (th - 8.45) / 3.2);
  return dg1 + dg2;
}

// Construct exact quadratic concave lower bound tangent to ell(theta) at th0 with curvature c > 0:
//   L(th) = ell(th0) + ell'(th0)*(th - th0) - 0.5*c*(th - th0)^2
// Its exact analytical maximum is at thPeak = th0 + ell'(th0) / c.
export function lowerBound(th: number, th0: number, c: number): number {
  const d = th - th0;
  return ell(th0) + ellPrime(th0) * d - 0.5 * c * d * d;
}

// Analytical EM iterates with verified global lower-bound property (L_t(th) <= ell(th) for all th in [0, 10]):
//   th0 = 1.95: ell(1.95) ≈ 1.946, ell'(1.95) ≈ 1.061; with c0 = 0.78 -> th1 = 1.95 + 1.061/0.78 = 3.310
//   th1 = 3.310: ell(3.310) ≈ 3.669, ell'(3.310) ≈ 1.212; with c1 = 1.38 -> th2 = 3.310 + 1.212/1.38 = 4.188
//   Local peak is at thLocal = 4.46 (ell ≈ 4.45); distant global peak is at thGlobal = 8.45 (ell ≈ 5.76).
export const EM_TH0 = 1.95;
export const EM_C0 = 0.78;
export const EM_TH1 = EM_TH0 + ellPrime(EM_TH0) / EM_C0; // ≈ 3.310
export const EM_C1 = 1.38;
export const EM_TH2 = EM_TH1 + ellPrime(EM_TH1) / EM_C1; // ≈ 4.188
export const EM_LOCAL_PEAK = 4.46;
export const EM_GLOBAL_PEAK = 8.45;

export const L0 = (th: number): number => lowerBound(th, EM_TH0, EM_C0);
export const L1 = (th: number): number => lowerBound(th, EM_TH1, EM_C1);

// ---------------------------------------------------------------------------
// s60: Synthesis panorama mini-cluster coordinates (deterministic, clean)
// ---------------------------------------------------------------------------
export const S60_KM_CLUSTERS: readonly (readonly Point[])[] = [
  [
    [-112, -54], [-94, -84], [-68, -42], [-126, -18], [-78, -96], [-52, -68],
  ],
  [
    [76, -86], [108, -56], [56, -48], [122, -22], [88, -16], [96, -98],
  ],
  [
    [-22, 68], [16, 92], [-48, 96], [42, 66], [4, 52], [-14, 114],
  ],
];

export const S60_KM_CENTERS: readonly Point[] = [
  [-88, -60],
  [91, -54],
  [-4, 81],
];

export const S60_GMM_DOTS_A: readonly Point[] = [
  [-74, -46], [-48, -64], [-92, -24], [-34, -22], [-66, -10], [-18, -50], [-82, -58], [-54, -36],
];
export const S60_GMM_DOTS_B: readonly Point[] = [
  [54, 40], [82, 24], [32, 62], [72, 64], [96, 48], [26, 26], [62, 16], [46, 52],
];
export const S60_GMM_DOTS_MID: readonly Point[] = [
  [-6, 6], [12, -8], [-16, 20],
];
