// Authentic deterministic datasets & geometric models for CS229-L02 Act 1.
// Grounded directly in Stanford CS229 Autumn 2018 Lecture 2 & main_notes.pdf pp. 7-13.

export type PortlandHouse = readonly [
  areaSqFt: number,
  bedrooms: number,
  priceK: number,
  landmark?: boolean,
];

// 5 exact landmark rows from CS229 main_notes.pdf p. 7 & p. 9
export const PORTLAND_TOP5: readonly PortlandHouse[] = [
  [2104, 3, 400, true],
  [1600, 3, 330, true],
  [2400, 3, 369, true],
  [1416, 2, 232, true],
  [3000, 4, 540, true],
];

// Full authentic Portland scatter cloud anchored on the 5 exact CS229 table rows
// plus 42 realistic Portland Craigslist listings matching CS229 notes distribution.
export const PORTLAND_HOUSES: readonly PortlandHouse[] = [
  ...PORTLAND_TOP5,
  [1985, 4, 300],
  [1534, 3, 315],
  [1427, 3, 199],
  [1380, 3, 212],
  [1494, 3, 243],
  [1940, 4, 240],
  [2000, 3, 347],
  [1890, 3, 330],
  [1268, 3, 260],
  [2300, 4, 450],
  [1320, 2, 300],
  [1236, 3, 200],
  [2609, 4, 500],
  [3031, 4, 599],
  [1767, 3, 253],
  [1888, 2, 255],
  [1604, 3, 243],
  [1962, 4, 259],
  [3190, 4, 574],
  [1100, 3, 250],
  [1458, 3, 465],
  [2526, 3, 469],
  [2200, 3, 475],
  [2637, 3, 300],
  [1839, 2, 350],
  [1000, 1, 170],
  [2040, 4, 315],
  [3137, 3, 580],
  [1811, 4, 286],
  [1437, 3, 250],
  [1239, 3, 230],
  [2132, 4, 345],
  [2890, 4, 518],
  [2162, 4, 287],
  [1664, 2, 369],
  [2238, 3, 330],
  [2567, 4, 314],
  [1200, 3, 299],
  [852, 2, 180],
  [1852, 4, 300],
  [1203, 3, 240],
  [3350, 4, 560],
];

// Exact CS229 main_notes.pdf pp. 12-13 OLS fit for single feature (Living Area):
// theta_0 = 71.27, theta_1 = 0.1345
export const OLS_1D = Object.freeze({
  theta0: 71.27,
  theta1: 0.1345,
});

export function predict1D(areaSqFt: number, t0 = OLS_1D.theta0, t1 = OLS_1D.theta1): number {
  return t0 + t1 * areaSqFt;
}

// Exact CS229 main_notes.pdf p. 13 OLS fit for 2 features (Living Area + Bedrooms):
// theta_0 = 89.60, theta_1 = 0.1392, theta_2 = -8.738
export const OLS_2D = Object.freeze({
  theta0: 89.60,
  theta1: 0.1392,
  theta2: -8.738,
});

export function predict2D(areaSqFt: number, bedrooms: number): number {
  return OLS_2D.theta0 + OLS_2D.theta1 * areaSqFt + OLS_2D.theta2 * bedrooms;
}

// Curated subset of 18 Portland houses for clean 3D perspective stage (5 exact landmarks + 13 well-spaced points)
export const PORTLAND_3D: readonly PortlandHouse[] = [
  ...PORTLAND_TOP5,
  [1000, 1, 170],
  [852, 2, 180],
  [1320, 2, 300],
  [1839, 2, 350],
  [1268, 3, 260],
  [1890, 3, 330],
  [2526, 3, 469],
  [3137, 3, 580],
  [1985, 4, 300],
  [2300, 4, 450],
  [2609, 4, 500],
  [2890, 4, 518],
  [3350, 4, 560],
];

// Smooth ALVINN road curvature & steering angle in degrees (-34..+34 deg)
export function alvinnSteerDeg(timeSec: number): number {
  return 24 * Math.sin(timeSec * 0.62) + 8 * Math.sin(timeSec * 1.15);
}

// Three well-separated discrete clusters for Classification contrast in s02
export type ClassPoint = readonly [x: number, y: number, cls: 0 | 1 | 2];
export const CLASS_CLUSTERS: readonly ClassPoint[] = [
  // Class 0 (cyan ring) — lower-left
  [0.18, 0.24, 0], [0.24, 0.34, 0], [0.14, 0.38, 0], [0.29, 0.22, 0],
  [0.22, 0.16, 0], [0.33, 0.31, 0], [0.17, 0.29, 0],
  // Class 1 (gold cross) — upper-center
  [0.48, 0.74, 1], [0.55, 0.82, 1], [0.43, 0.84, 1], [0.60, 0.72, 1],
  [0.52, 0.66, 1], [0.46, 0.79, 1], [0.58, 0.80, 1],
  // Class 2 (purple diamond) — lower-right
  [0.78, 0.28, 2], [0.85, 0.38, 2], [0.73, 0.36, 2], [0.88, 0.24, 2],
  [0.81, 0.18, 2], [0.76, 0.22, 2], [0.84, 0.31, 2],
];

// Miniature convex bowl for s01 milestone preview (in normalized 3D coords u,v in [-1, 1])
export function miniBowlZ(u: number, v: number): number {
  return 0.55 * u * u + 0.38 * v * v;
}

// Smooth BGD and noisy SGD preview paths on miniBowlZ
export function miniBgdPoint(t: number): readonly [number, number, number] {
  const r = Math.exp(-3.2 * t);
  const u = -0.88 * r;
  const v = 0.76 * r * Math.pow(0.82, t * 4);
  return [u, v, miniBowlZ(u, v) + 0.03];
}

export function miniSgdPoint(t: number): readonly [number, number, number] {
  const r = Math.exp(-2.6 * t);
  const jitterU = 0.11 * Math.sin(t * 26) * (0.35 + 0.65 * r);
  const jitterV = 0.09 * Math.cos(t * 31) * (0.35 + 0.65 * r);
  const u = 0.86 * r + jitterU;
  const v = 0.72 * r + jitterV;
  return [u, v, miniBowlZ(u, v) + 0.035];
}

// Normalized 3D quadratic cost surface J(theta_0, theta_1) for s10 climax bowl.
// Maps (theta_0, theta_1) around OLS_1D = (71.27, 0.1345) into bowl coords u, v in [-1, 1].
export function costBowlZ(u: number, v: number): number {
  return 0.58 * u * u + 0.44 * v * v + 0.16 * u * v;
}

export function candidateToBowlUV(t0: number, t1: number): readonly [number, number] {
  const u = Math.max(-0.94, Math.min(0.94, (t0 - OLS_1D.theta0) / 175));
  const v = Math.max(-0.94, Math.min(0.94, (t1 - OLS_1D.theta1) / 0.095));
  return [u, v];
}
