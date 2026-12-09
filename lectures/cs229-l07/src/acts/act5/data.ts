// Deterministic mathematical data & tournament curves for CS229 L07 · Act 5
// Grounded in Ma & Ng, CS229 Notes Ch. 9.3 (pp. 141-144) & Chris Re, Spring 2026 Lecture 6.

/** Deterministic Mulberry32 PRNG for reproducible point clouds & shuffle chips. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// s42 · Data Allocation Tension: validation error estimates vs split fraction
// ---------------------------------------------------------------------------
export type ValCandidate = {
  readonly id: number;
  readonly trueErr: number;
  readonly noiseSign: number;
  readonly noiseScale: number;
};

export const ALLOC_CANDIDATES: readonly ValCandidate[] = [
  {id: 1, trueErr: 0.29, noiseSign: 1, noiseScale: 0.72},
  {id: 2, trueErr: 0.19, noiseSign: 1, noiseScale: 1.12},
  {id: 3, trueErr: 0.24, noiseSign: -1, noiseScale: 1.05},
  {id: 4, trueErr: 0.34, noiseSign: -1, noiseScale: 0.85},
];

// ---------------------------------------------------------------------------
// s43 · Hold-Out Cross-Validation (70% / 30%, 5 candidates M_1..M_5)
// ---------------------------------------------------------------------------
export const HOLDOUT_SCORES: readonly {
  readonly idx: number;
  readonly id: number;
  readonly cvErr: number;
  readonly winner: boolean;
}[] = [
  {idx: 0, id: 1, cvErr: 0.38, winner: false},
  {idx: 1, id: 2, cvErr: 0.21, winner: false},
  {idx: 2, id: 3, cvErr: 0.12, winner: true},
  {idx: 3, id: 4, cvErr: 0.19, winner: false},
  {idx: 4, id: 5, cvErr: 0.34, winner: false},
];

// Deterministic shuffle permutation of 20 chips into 14 S_train + 6 S_cv
export const HOLDOUT_CHIPS: readonly {
  readonly origIdx: number;
  readonly isCv: boolean;
  readonly destIdx: number;
}[] = (() => {
  const cvSet = new Set([2, 5, 9, 12, 16, 18]);
  let tr = 0;
  let cv = 0;
  return Array.from({length: 20}, (_, i) => {
    const isCv = cvSet.has(i);
    return {
      origIdx: i,
      isCv,
      destIdx: isCv ? cv++ : tr++,
    };
  });
})();

// ---------------------------------------------------------------------------
// s44 · k-Fold Cross-Validation (k = 5 folds)
// ---------------------------------------------------------------------------
export const KFOLD_ERRORS: readonly number[] = [0.14, 0.11, 0.16, 0.12, 0.13];
export const KFOLD_MEAN =
  KFOLD_ERRORS.reduce((acc, v) => acc + v, 0) / KFOLD_ERRORS.length; // 0.132

// ---------------------------------------------------------------------------
// s45 · Leave-One-Out CV (k = n = 20)
// ---------------------------------------------------------------------------
export const LOO_N = 20;
export const LOO_LOSSES: readonly number[] = [
  0.11, 0.16, 0.09, 0.14, 0.18, 0.12, 0.10, 0.15, 0.13, 0.17,
  0.08, 0.14, 0.12, 0.19, 0.11, 0.13, 0.15, 0.10, 0.14, 0.12,
];
export const LOO_MEAN =
  LOO_LOSSES.reduce((acc, v) => acc + v, 0) / LOO_LOSSES.length; // 0.132

// ---------------------------------------------------------------------------
// s46 & s47 · Monotonic Training Error vs U-Shaped Test Error (k = 1..10)
// Shared exact numbers so s46 (Question #4) hands off seamlessly to s47!
// ---------------------------------------------------------------------------
export const COMPLEXITY_BARS: readonly {
  readonly deg: number;
  readonly trainErr: number;
  readonly testErr: number;
}[] = [
  {deg: 1, trainErr: 0.62, testErr: 0.65},
  {deg: 2, trainErr: 0.31, testErr: 0.34},
  {deg: 3, trainErr: 0.18, testErr: 0.21},
  {deg: 4, trainErr: 0.14, testErr: 0.24},
  {deg: 5, trainErr: 0.10, testErr: 0.31},
  {deg: 6, trainErr: 0.07, testErr: 0.42},
  {deg: 7, trainErr: 0.04, testErr: 0.56},
  {deg: 8, trainErr: 0.02, testErr: 0.72},
  {deg: 9, trainErr: 0.01, testErr: 0.86},
  {deg: 10, trainErr: 0.0, testErr: 0.96},
];

// ---------------------------------------------------------------------------
// s48 & s49 · Successive Halving Tournament (Configs A..H, 3 rounds)
// Round 1: 8 configs x 1u = 8u (A,C,E,G advance; B,D,F,H stop at 1u)
// Round 2: 4 configs x 2u = 8u (cum = 3u; A,C advance; E,G stop at 3u)
// Round 3: 2 configs x 4u = 8u (cum = 7u; A wins!)
// Total compute = 24u (A: 7u, C: 7u, E+G: 6u, B+D+F+H: 4u)
// ---------------------------------------------------------------------------
export type HalvingConfig = {
  readonly id: string;
  readonly idx: number;
  readonly surviveR1: boolean;
  readonly surviveR2: boolean;
  readonly winner: boolean;
  readonly maxStep: number; // cumulative units: 1, 3, or 7
  readonly lossStart: number;
  readonly lossFloor: number;
  readonly decayRate: number;
  readonly r1Loss: number;
  readonly r2Loss: number;
  readonly r3Loss: number;
};

export function evalConfigLoss(c: HalvingConfig, step: number): number {
  return c.lossFloor + (c.lossStart - c.lossFloor) * Math.exp(-c.decayRate * step);
}

const RAW_CONFIGS: readonly Omit<HalvingConfig, 'r1Loss' | 'r2Loss' | 'r3Loss'>[] = [
  {id: 'A', idx: 1, surviveR1: true,  surviveR2: true,  winner: true,  maxStep: 7, lossStart: 0.84, lossFloor: 0.075, decayRate: 0.78},
  {id: 'B', idx: 2, surviveR1: false, surviveR2: false, winner: false, maxStep: 1, lossStart: 0.88, lossFloor: 0.34,  decayRate: 0.56},
  {id: 'C', idx: 3, surviveR1: true,  surviveR2: true,  winner: false, maxStep: 7, lossStart: 0.86, lossFloor: 0.115, decayRate: 0.70},
  {id: 'D', idx: 4, surviveR1: false, surviveR2: false, winner: false, maxStep: 1, lossStart: 0.90, lossFloor: 0.41,  decayRate: 0.50},
  {id: 'E', idx: 5, surviveR1: true,  surviveR2: false, winner: false, maxStep: 3, lossStart: 0.85, lossFloor: 0.175, decayRate: 0.68},
  {id: 'F', idx: 6, surviveR1: false, surviveR2: false, winner: false, maxStep: 1, lossStart: 0.87, lossFloor: 0.31,  decayRate: 0.58},
  {id: 'G', idx: 7, surviveR1: true,  surviveR2: false, winner: false, maxStep: 3, lossStart: 0.89, lossFloor: 0.195, decayRate: 0.65},
  {id: 'H', idx: 8, surviveR1: false, surviveR2: false, winner: false, maxStep: 1, lossStart: 0.91, lossFloor: 0.46,  decayRate: 0.48},
];

export const HALVING_CONFIGS: readonly HalvingConfig[] = RAW_CONFIGS.map((c) => {
  const full: HalvingConfig = {...c, r1Loss: 0, r2Loss: 0, r3Loss: 0};
  return {
    ...c,
    r1Loss: evalConfigLoss(full, 1),
    r2Loss: evalConfigLoss(full, 3),
    r3Loss: evalConfigLoss(full, 7),
  };
});

// ---------------------------------------------------------------------------
// s50 · Feature Scaling & Whitening deterministic 2D point cloud (28 points)
// Raw cloud: tilted anisotropic ellipse (major axis 1.0, minor axis 0.22, angle 28 deg)
// Whitened cloud: isotropic unit circle (radius ~ 0.62)
// ---------------------------------------------------------------------------
export type WhitenPt = {
  readonly rawX: number;
  readonly rawY: number;
  readonly whiteX: number;
  readonly whiteY: number;
};

export const WHITEN_CLOUD: readonly WhitenPt[] = (() => {
  const rng = makeRng(2290750);
  const pts: WhitenPt[] = [];
  const theta = 0.48; // ~27.5 deg tilt
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  for (let i = 0; i < 28; i++) {
    // Deterministic concentric rings with gentle jitter inside unit disc
    const ang = (i / 28) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const rad = i < 8 ? 0.32 + rng() * 0.18 : i < 18 ? 0.56 + rng() * 0.18 : 0.78 + rng() * 0.16;
    const ux = Math.cos(ang) * rad;
    const uy = Math.sin(ang) * rad;
    // Anisotropic stretch + rotation for raw unscaled features
    const sx = ux * 1.18;
    const sy = uy * 0.24;
    const rawX = sx * ct - sy * st;
    const rawY = sx * st + sy * ct;
    pts.push({
      rawX,
      rawY,
      whiteX: ux * 0.66,
      whiteY: uy * 0.66,
    });
  }
  return pts;
})();
