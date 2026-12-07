// Deterministic mathematical data & analytical curves for CS229 L07 · Act 6 (Statistical Learning Theory & Unification).
// Zero Math.random(), zero jitter, 100% anchored to Stanford CS229 Notes Ch. 8.3 (pp. 128-136) & Spring 2026 Lecture 6.

// ---------------------------------------------------------------------------
// s51: PAC binary classification sample S (16 points, 2 clear training mistakes)
// ---------------------------------------------------------------------------
export type PacPoint = {
  readonly x: number; // normalized [0..1]
  readonly y: number; // normalized [0..1]
  readonly label: 0 | 1; // 0 = cyan circle, 1 = coral cross
  readonly mistake: boolean; // misclassified by initial/chosen linear boundary
};

// Separator line y = 0.22 + 0.56 * x (above = class 0 cyan, below = class 1 coral)
export function pacBoundaryY(x: number): number {
  return 0.22 + 0.56 * x;
}

export const PAC_SAMPLES: readonly PacPoint[] = [
  {x: 0.14, y: 0.78, label: 0, mistake: false},
  {x: 0.22, y: 0.58, label: 0, mistake: false},
  {x: 0.30, y: 0.84, label: 0, mistake: false},
  {x: 0.38, y: 0.64, label: 0, mistake: false},
  {x: 0.48, y: 0.80, label: 0, mistake: false},
  {x: 0.56, y: 0.72, label: 0, mistake: false},
  {x: 0.66, y: 0.86, label: 0, mistake: false},
  {x: 0.26, y: 0.28, label: 0, mistake: true}, // misclassified (below line)
  {x: 0.20, y: 0.16, label: 1, mistake: false},
  {x: 0.36, y: 0.22, label: 1, mistake: false},
  {x: 0.48, y: 0.34, label: 1, mistake: false},
  {x: 0.58, y: 0.20, label: 1, mistake: false},
  {x: 0.68, y: 0.42, label: 1, mistake: false},
  {x: 0.78, y: 0.28, label: 1, mistake: false},
  {x: 0.84, y: 0.52, label: 1, mistake: false},
  {x: 0.62, y: 0.68, label: 1, mistake: true}, // misclassified (above line)
];

// ---------------------------------------------------------------------------
// s52: Union Bound discs & Hoeffding Bernoulli(phi) concentration
// ---------------------------------------------------------------------------
export type EventDisc = {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly latex: string;
};

export const UNION_DISCS: readonly EventDisc[] = [
  {cx: 365, cy: 335, r: 78, latex: 'A_1'},
  {cx: 458, cy: 292, r: 84, latex: 'A_2'},
  {cx: 562, cy: 325, r: 80, latex: 'A_3'},
  {cx: 424, cy: 405, r: 76, latex: 'A_4'},
  {cx: 534, cy: 410, r: 82, latex: 'A_5'},
];

export const HOEFF_PHI = 0.60;
export const HOEFF_GAMMA = 0.14;

/** Smooth Gaussian approximation to Binomial(n, phi)/n density scaled for clear visual height. */
export function hoeffDensity(x: number, n: number): number {
  const sigma = Math.sqrt((HOEFF_PHI * (1 - HOEFF_PHI)) / Math.max(1, n));
  const z = (x - HOEFF_PHI) / sigma;
  return Math.exp(-0.5 * z * z);
}

// ---------------------------------------------------------------------------
// s53: Finite Hypothesis Class k = 8 Uniform Convergence Tolerance Pipes
// ---------------------------------------------------------------------------
export type HypPipe = {
  readonly idx: number;
  readonly trueErr: number; // epsilon(h_i) in [0.10, 0.42]
  readonly empErr: number;  // epsilon_hat(h_i) within +-gamma of trueErr
};

export const PIPE_GAMMA = 0.065;
export const HYP_PIPES: readonly HypPipe[] = [
  {idx: 1, trueErr: 0.34, empErr: 0.382},
  {idx: 2, trueErr: 0.25, empErr: 0.214},
  {idx: 3, trueErr: 0.18, empErr: 0.228},
  {idx: 4, trueErr: 0.31, empErr: 0.278},
  {idx: 5, trueErr: 0.14, empErr: 0.168},
  {idx: 6, trueErr: 0.28, empErr: 0.324},
  {idx: 7, trueErr: 0.37, empErr: 0.332},
  {idx: 8, trueErr: 0.21, empErr: 0.184},
];

// ---------------------------------------------------------------------------
// s54: ERM 3-Line Excess Risk Proof Chain (strictly monotone truthful numbers)
// ---------------------------------------------------------------------------
export const PROOF_VALS = Object.freeze({
  epsHStar: 0.14,      // true error of best-in-class h*
  empHHat: 0.16,       // ERM empirical error (<= empHStar)
  empHStar: 0.19,      // empirical error of h* (within gamma=0.08 of epsHStar)
  epsHHat: 0.22,       // true error of ERM h_hat (within gamma=0.08 of empHHat)
  gamma: 0.08,
  // Chain: eps(h_hat)=0.22 <= emp(h_hat)+gamma=0.24 <= emp(h*)+gamma=0.27 <= eps(h*)+2*gamma=0.30
});

// ---------------------------------------------------------------------------
// s56: Shattering 3 Non-Collinear Points (All 8 Labelings) + 3 Collinear + 4 XOR
// ---------------------------------------------------------------------------
// Local triangle coordinates in [-1, 1] x [-1, 1] (y increases UP in math coords)
export const TRI_PTS: readonly [number, number][] = [
  [0.0, 0.62],    // top vertex (v0)
  [-0.64, -0.46], // bottom-left vertex (v1)
  [0.64, -0.46],  // bottom-right vertex (v2)
];

export type ShatterCase = {
  readonly labels: readonly [0 | 1, 0 | 1, 0 | 1];
  // Separating line endpoints in local [-1, 1] x [-1, 1] math coords
  readonly line: readonly [number, number, number, number];
};

// Every single line strictly separates label=0 from label=1 for the triangle vertices!
export const SHATTER_8: readonly ShatterCase[] = [
  // 0: (0, 0, 0) -> line cleanly below all three, inscribed inside circle
  {labels: [0, 0, 0], line: [-0.66, -0.78, 0.66, -0.78]},
  // 1: (1, 0, 0) -> horizontal line below top vertex (y=0.62) and above bottom two (y=-0.46)
  {labels: [1, 0, 0], line: [-0.90, 0.14, 0.90, 0.14]},
  // 2: (0, 1, 0) -> diagonal isolating bottom-left (-0.64, -0.46)
  {labels: [0, 1, 0], line: [-0.84, 0.24, 0.06, -0.82]},
  // 3: (0, 0, 1) -> diagonal isolating bottom-right (0.64, -0.46)
  {labels: [0, 0, 1], line: [-0.06, -0.82, 0.84, 0.24]},
  // 4: (1, 1, 0) -> diagonal isolating bottom-right (same geometric cut as #3!)
  {labels: [1, 1, 0], line: [-0.06, -0.82, 0.84, 0.24]},
  // 5: (1, 0, 1) -> diagonal isolating bottom-left (same geometric cut as #2!)
  {labels: [1, 0, 1], line: [-0.84, 0.24, 0.06, -0.82]},
  // 6: (0, 1, 1) -> horizontal line isolating top vertex (same geometric cut as #1!)
  {labels: [0, 1, 1], line: [-0.90, 0.14, 0.90, 0.14]},
  // 7: (1, 1, 1) -> line cleanly above all three, inscribed inside circle
  {labels: [1, 1, 1], line: [-0.58, 0.84, 0.58, 0.84]},
];

// ---------------------------------------------------------------------------
// s57 & s58: Smooth Double-Descent Test Risk Spine (d/n in [0.1, 2.5], threshold at 1.0)
// ---------------------------------------------------------------------------
export function doubleDescentRisk(u: number): number {
  // u in [0.1, 2.5], interpolation peak at u = 1.0
  if (u <= 1.0) {
    // Classical U-curve descending to sweet spot u = 0.50, then peaking sharply at u = 1.0
    const leftBias = 0.42 * Math.exp(-5.4 * (u - 0.12));
    const peak = 0.56 * Math.exp(-Math.pow((u - 1.0) / 0.18, 2));
    return 0.22 + leftBias + peak;
  }
  // Overparameterized modern descent: drops from peak at u=1.0 down below the classical U-minimum!
  const peak = 0.56 * Math.exp(-Math.pow((u - 1.0) / 0.17, 2));
  const modernDrop = 0.14 + 0.08 * Math.exp(-1.9 * (u - 1.0));
  return modernDrop + peak;
}

// ---------------------------------------------------------------------------
// s59: 5-Step Engineering Compass Nodes
// ---------------------------------------------------------------------------
export type CompassNode = {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
};

export const COMPASS_NODES: readonly CompassNode[] = [
  {id: 'draw', label: 'Random Draw S', x: 960, y: 190},
  {id: 'gap', label: 'Train vs. Dev Gap', x: 1470, y: 395},
  {id: 'reg', label: 'Explicit / Implicit Reg', x: 1300, y: 710},
  {id: 'val', label: 'k-Fold / Hyperband', x: 620, y: 710},
  {id: 'sacred', label: 'Sacred Test Check', x: 450, y: 395},
];

// ---------------------------------------------------------------------------
// s60: Deterministic Deep-Space Starfield Points (strictly above horizon y <= 500)
// ---------------------------------------------------------------------------
export const HORIZON_STARS: readonly [number, number, number][] = [
  [145, 92, 2.1], [285, 138, 1.6], [420, 82, 2.4], [590, 118, 1.7], [740, 88, 2.2],
  [880, 110, 1.5], [1055, 96, 2.0], [1195, 128, 1.8], [1360, 86, 2.3], [1515, 114, 1.6],
  [1675, 94, 2.2], [1795, 142, 1.7], [175, 345, 1.6], [1745, 340, 1.8], [520, 310, 1.5],
  [1395, 305, 1.6], [710, 220, 1.4], [1220, 218, 1.5], [315, 375, 1.7], [1595, 385, 1.5],
];
