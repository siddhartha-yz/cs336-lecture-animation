// Deterministic mathematical datasets & vector geometry for CS229-L05 Act 1 (Scenes 01–10).
import type {Point} from '../../stage';

// Clinical tumor dataset shared across Scenes 02 & 03:
// x1 = Tumor Size (0..10), x2 = Cell Adhesion (0..8)
export const MALIGNANT_PTS: readonly Point[] = [
  [5.7, 5.2],
  [6.3, 6.1],
  [6.9, 4.9],
  [7.2, 5.8],
  [7.6, 6.5],
  [8.1, 5.3],
  [6.6, 4.4],
  [8.4, 6.2],
  [7.0, 6.8],
];

export const BENIGN_PTS: readonly Point[] = [
  [1.7, 2.3],
  [2.2, 3.1],
  [2.6, 1.8],
  [3.0, 2.7],
  [3.4, 3.4],
  [3.8, 2.1],
  [2.4, 3.7],
  [4.1, 2.9],
  [1.9, 1.5],
];

// Means & covariance orientation for generative ellipse contours in Scene 03
export const MAL_MEAN: Point = [7.09, 5.69];
export const BEN_MEAN: Point = [2.79, 2.61];
export const TEST_TUMOR: Point = [5.85, 4.55];

// Textbook Elephant & Dog illustrative feature samples (normalized local coords [-1..1])
export const ELEPHANT_SAMPLES: readonly Point[] = [
  [-0.55, 0.25], [-0.25, 0.48], [0.15, 0.35], [0.48, 0.12],
  [-0.38, -0.18], [0.04, -0.05], [0.36, -0.22], [-0.08, -0.40],
];

export const DOG_SAMPLES: readonly Point[] = [
  [-0.52, -0.18], [-0.22, 0.28], [0.14, 0.42], [0.45, 0.16],
  [-0.34, 0.10], [0.08, -0.14], [0.32, -0.32], [-0.14, -0.38],
];

// Miniature email token vector for Scenes 01 & 09 (real CS229 spam vocabulary words)
export type TokenItem = {
  readonly word: string;
  readonly bit: 0 | 1;
};

export const EMAIL_TOKENS: readonly TokenItem[] = [
  {word: 'buy', bit: 1},
  {word: 'free', bit: 1},
  {word: 'cs229', bit: 0},
  {word: 'deal', bit: 1},
  {word: 'notes', bit: 0},
];

// Scene 01 miniature discriminative scatter points (normalized [0..1])
export const MINI_LIN_PTS: readonly Point[] = [
  [0.12, 0.22], [0.26, 0.31], [0.40, 0.46], [0.55, 0.52], [0.70, 0.69], [0.85, 0.80],
];

export const MINI_PERC_POS: readonly Point[] = [
  [0.64, 0.72], [0.74, 0.84], [0.82, 0.62], [0.70, 0.56],
];

export const MINI_PERC_NEG: readonly Point[] = [
  [0.18, 0.26], [0.28, 0.40], [0.36, 0.18], [0.24, 0.14],
];

// Scene 08 proportionality values (exact arithmetic: 0.28 + 0.12 = 0.40 -> 0.70 & 0.30)
export const DENOM_DEMO = Object.freeze({
  px: 0.40,
  numPos: 0.28,
  numNeg: 0.12,
  postPos: 0.70,
  postNeg: 0.30,
});

/** Generate rotated ellipse polygon/path points around center (cx, cy). */
export function ellipsePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  segs = 64,
): Point[] {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * c - ly * s, cy + lx * s + ly * c]);
  }
  return pts;
}

/** Smooth 1D Gaussian bell height normalized to peak 1. */
export function gauss1D(x: number, mu: number, sigma: number): number {
  const d = (x - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

/** Smooth 2D isotropic/correlated Gaussian height for 3D Cinema stages. */
export function gauss2D(
  x: number,
  y: number,
  mx: number,
  my: number,
  sx: number,
  sy: number,
  rho = 0,
): number {
  const dx = (x - mx) / sx;
  const dy = (y - my) / sy;
  const denom = Math.max(0.05, 1 - rho * rho);
  return Math.exp(-0.5 * (dx * dx - 2 * rho * dx * dy + dy * dy) / denom);
}

/** Minimalist 3B1B geometric elephant contour (scaled around (cx, cy) with radius s). */
export function elephantContour(cx: number, cy: number, s: number): {
  body: Point[];
  ear: Point[];
  eye: Point;
} {
  const rawBody: readonly Point[] = [
    [-0.90, 0.56],  // rear foot bottom
    [-0.90, 0.05],  // rear leg up
    [-0.84, -0.34], // rump
    [-0.45, -0.58], // domed back
    [0.08, -0.56],  // shoulder
    [0.44, -0.44],  // forehead
    [0.64, -0.14],  // upper trunk
    [0.72, 0.24],   // mid trunk
    [0.88, 0.40],   // trunk curl out
    [0.98, 0.28],   // trunk tip up
    [0.84, 0.48],   // trunk bottom curl
    [0.58, 0.34],   // inner trunk
    [0.46, 0.02],   // jaw
    [0.34, 0.56],   // front leg down
    [0.10, 0.56],   // front foot inner
    [0.08, 0.20],   // belly front
    [-0.48, 0.20],  // belly back
    [-0.56, 0.56],  // rear foot inner
    [-0.90, 0.56],
  ];
  const rawEar: readonly Point[] = [
    [0.12, -0.36],
    [-0.14, -0.26],
    [-0.16, 0.06],
    [0.08, 0.12],
    [0.24, -0.08],
  ];
  return {
    body: rawBody.map(([x, y]) => [cx + x * s, cy + y * s]),
    ear: rawEar.map(([x, y]) => [cx + x * s, cy + y * s]),
    eye: [cx + 0.42 * s, cy - 0.22 * s],
  };
}

/** Minimalist 3B1B geometric dog contour (scaled around (cx, cy) with radius s). */
export function dogContour(cx: number, cy: number, s: number): {
  body: Point[];
  ear: Point[];
  eye: Point;
} {
  const rawBody: readonly Point[] = [
    [-0.82, 0.56],  // rear paw
    [-0.78, 0.16],  // rear thigh
    [-0.94, -0.14], // tail tip
    [-0.74, 0.02],  // tail base
    [-0.56, -0.12], // back
    [0.04, -0.16],  // shoulders
    [0.24, -0.46],  // head crown
    [0.54, -0.40],  // forehead
    [0.82, -0.24],  // snout top
    [0.78, -0.06],  // nose / jaw
    [0.48, -0.06],  // chin
    [0.36, 0.18],   // chest
    [0.36, 0.56],   // front paw
    [0.16, 0.56],   // front leg inner
    [0.14, 0.20],   // belly front
    [-0.44, 0.22],  // belly rear
    [-0.56, 0.56],  // rear inner paw
    [-0.82, 0.56],
  ];
  const rawEar: readonly Point[] = [
    [0.22, -0.44],
    [0.12, -0.68],
    [0.34, -0.50],
  ];
  return {
    body: rawBody.map(([x, y]) => [cx + x * s, cy + y * s]),
    ear: rawEar.map(([x, y]) => [cx + x * s, cy + y * s]),
    eye: [cx + 0.46 * s, cy - 0.28 * s],
  };
}
