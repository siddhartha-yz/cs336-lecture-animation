// Deterministic mathematical data & exact OLS polynomial solver for CS229 L07 · Act 1.
// Grounded in Ma & Ng, CS229 Notes Ch. 8 (Figs. 8.1-8.9) & Chris Re, Spring 2026 Lecture 6.

export type SamplePt = readonly [x: number, y: number];

/**
 * True underlying quadratic forward model h*(x) = theta0 + theta1 * x + theta2 * x^2
 * over x in [0, 1], y in [0, 1.5] (aligned with CS229 Notes Fig. 8.1).
 * Arch peaks near x = 0.54 at y ~ 1.07, curves cleanly down to 0.28 and 0.42.
 */
export const TRUE_THETA = [0.28, 2.95, -2.75] as const;

export function hStar(x: number): number {
  return TRUE_THETA[0] + TRUE_THETA[1] * x + TRUE_THETA[2] * x * x;
}

/** Deterministic seeded PRNG (Mulberry32) so every frame is 100% reproducible. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Box-Muller standard normal draw. */
function nextNormal(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Evaluate polynomial with coefficients [c0, c1, ..., cd]. */
export function evalPoly(coeffs: readonly number[], x: number): number {
  let acc = 0;
  for (let j = coeffs.length - 1; j >= 0; j--) {
    acc = acc * x + coeffs[j];
  }
  return acc;
}

/**
 * Exact ordinary least-squares polynomial fit of degree `deg`
 * using pivoted Gaussian elimination on the normal equations (with tiny ridge 1e-12 only if singular).
 */
export function fitPolyOLS(pts: readonly SamplePt[], deg: number, ridge = 0): number[] {
  const m = deg + 1;
  const A: number[][] = Array.from({length: m}, () => Array(m).fill(0));
  const b: number[] = Array(m).fill(0);

  for (const [x, y] of pts) {
    const xp: number[] = Array(2 * deg + 1);
    xp[0] = 1;
    for (let k = 1; k < xp.length; k++) xp[k] = xp[k - 1] * x;
    for (let r = 0; r < m; r++) {
      b[r] += xp[r] * y;
      for (let c = 0; c < m; c++) {
        A[r][c] += xp[r + c];
      }
    }
  }
  if (ridge > 0) {
    for (let r = 0; r < m; r++) A[r][r] += ridge;
  }

  // Gaussian elimination with partial pivoting
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    }
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const diag = M[col][col];
    if (Math.abs(diag) < 1e-14) continue;
    for (let c = col; c <= m; c++) M[col][c] /= diag;
    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let c = col; c <= m; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row) => row[m]);
}

// ---------------------------------------------------------------------------
// Curated 6-point random training draws S^(1), S^(2), S^(3)
// Carefully chosen so:
//   - All points are realistic Gaussian perturbations (sigma ~ 0.14) around h*(x)
//   - Degree-5 Lagrange interpolants pass through ALL 6 points with 0 training error
//     and oscillate dramatically in opposite directions near x0 = 0.80!
// ---------------------------------------------------------------------------
export const S1_PTS: readonly SamplePt[] = [
  [0.09, hStar(0.09) + 0.08],
  [0.24, hStar(0.24) - 0.14],
  [0.41, hStar(0.41) + 0.13],
  [0.57, hStar(0.57) - 0.16],
  [0.73, hStar(0.73) + 0.15],
  [0.91, hStar(0.91) - 0.12],
];

export const S2_PTS: readonly SamplePt[] = [
  [0.11, hStar(0.11) - 0.10],
  [0.29, hStar(0.29) + 0.15],
  [0.45, hStar(0.45) - 0.12],
  [0.62, hStar(0.62) + 0.14],
  [0.74, hStar(0.74) - 0.15],
  [0.89, hStar(0.89) + 0.13],
];

export const S3_PTS: readonly SamplePt[] = [
  [0.08, hStar(0.08) + 0.12],
  [0.26, hStar(0.26) - 0.09],
  [0.48, hStar(0.48) + 0.15],
  [0.60, hStar(0.60) - 0.14],
  [0.77, hStar(0.77) + 0.12],
  [0.92, hStar(0.92) + 0.09],
];

export const TRAINING_SETS = [S1_PTS, S2_PTS, S3_PTS] as const;

// Hero 10-point sample for Scene 2 forward model illustration (shows tight + stray points clearly)
export const S02_SAMPLES: readonly SamplePt[] = [
  [0.08, hStar(0.08) + 0.05],
  [0.17, hStar(0.17) - 0.19],
  [0.27, hStar(0.27) + 0.03], // tight point
  [0.36, hStar(0.36) + 0.16],
  [0.47, hStar(0.47) - 0.04], // tight point
  [0.56, hStar(0.56) + 0.24], // stray outlier point
  [0.66, hStar(0.66) - 0.15],
  [0.76, hStar(0.76) + 0.06],
  [0.85, hStar(0.85) - 0.22], // stray outlier point
  [0.93, hStar(0.93) + 0.08],
];

// Precomputed exact OLS fits for degree 1, 2, 5 across S^(1), S^(2), S^(3)
export const LINEAR_FITS = TRAINING_SETS.map((pts) => fitPolyOLS(pts, 1));
export const QUAD_FITS = TRAINING_SETS.map((pts) => fitPolyOLS(pts, 2));
export const DEG5_FITS = TRAINING_SETS.map((pts) => fitPolyOLS(pts, 5));

// Population best linear projection onto h*(x) over x in [0, 1] (limit as n -> infinity, sigma -> 0)
const DENSE_GRID_NOISELESS: SamplePt[] = Array.from({length: 121}, (_, i) => {
  const x = i / 120;
  return [x, hStar(x)] as const;
});
export const POP_LINEAR_FIT = fitPolyOLS(DENSE_GRID_NOISELESS, 1);

// Dense noisy sample cloud (n = 120) for Scene 4 massive-n & Scene 6 large-n recovery (Notes Fig. 8.6)
export const LARGE_N_CLOUD: readonly SamplePt[] = (() => {
  const rng = makeRng(2290706);
  const out: SamplePt[] = [...S1_PTS];
  for (let i = out.length; i < 120; i++) {
    const x = 0.04 + 0.92 * rng();
    const eps = Math.max(-0.28, Math.min(0.28, nextNormal(rng) * 0.125));
    out.push([x, hStar(x) + eps]);
  }
  return out;
})();

// Dense noiseless-limit sample cloud (n = 80) for Scene 4 massive-n demonstration
export const MASSIVE_S04_CLOUD: readonly SamplePt[] = (() => {
  const rng = makeRng(2290704);
  const out: SamplePt[] = [];
  for (let i = 0; i < 80; i++) {
    const x = 0.04 + 0.92 * rng();
    const eps = Math.max(-0.22, Math.min(0.22, nextNormal(rng) * 0.11));
    out.push([x, hStar(x) + eps]);
  }
  return out;
})();

// Precomputed Stage fits for Scene 6 large-n recovery (n = 6, 14, 36, 120)
export const RECOVERY_STAGES = [
  {n: 6, coeffs: fitPolyOLS(LARGE_N_CLOUD.slice(0, 6), 5)},
  {n: 16, coeffs: fitPolyOLS(LARGE_N_CLOUD.slice(0, 16), 5)},
  {n: 42, coeffs: fitPolyOLS(LARGE_N_CLOUD.slice(0, 42), 5)},
  {n: 120, coeffs: fitPolyOLS(LARGE_N_CLOUD, 5)},
] as const;

// Smoothly interpolate polynomial coefficients across Scene 6 large-n recovery u in [0, 1]
export function recoveryCoeffsAt(u: number): number[] {
  const clamped = Math.max(0, Math.min(1, u));
  const scaled = clamped * (RECOVERY_STAGES.length - 1);
  const idx = Math.min(RECOVERY_STAGES.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = RECOVERY_STAGES[idx].coeffs;
  const b = RECOVERY_STAGES[idx + 1].coeffs;
  return a.map((v, j) => v + (b[j] - v) * frac);
}

// ---------------------------------------------------------------------------
// Scene 8: Classical Bias-Variance U-Curve (Notes Fig. 8.8)
// Complexity axis d in [0, 10], optimal d* = 3.2, interpolation d_interp = 7.4
// ---------------------------------------------------------------------------
export const U_OPT_D = 3.2;
export const U_INTERP_D = 7.4;
export const U_NOISE_FLOOR = 0.12;

export function uBiasSq(d: number): number {
  if (d >= U_OPT_D) return 0;
  const r = (U_OPT_D - d) / U_OPT_D;
  return 0.78 * r * r * (0.45 + 0.55 * r);
}

export function uVariance(d: number): number {
  const t = Math.max(0, d / 9.2);
  return 0.04 + 0.72 * Math.pow(t, 2.55);
}

export function uTestError(d: number): number {
  return U_NOISE_FLOOR + uBiasSq(d) + uVariance(d);
}

export function uTrainError(d: number): number {
  if (d >= U_INTERP_D) return 0;
  const r = (U_INTERP_D - d) / U_INTERP_D;
  return 0.82 * Math.pow(r, 2.2);
}

// ---------------------------------------------------------------------------
// Scene 10: 2D Classification Plane — Smooth Frontier vs Overfit Islands
// Coordinates in normalized [0, 1] x [0, 1]
// Natural smooth boundary: y_boundary(x) = 0.50 + 0.16 * sin(PI * (x - 0.12))
// Class 0 (cyan circles): generally y > y_boundary(x)
// Class 1 (coral crosses): generally y < y_boundary(x)
// Plus 3 isolated noisy outliers on the wrong side that the overfit classifier wraps in islands!
// ---------------------------------------------------------------------------
export type ClassPt = {
  readonly x: number;
  readonly y: number;
  readonly cls: 0 | 1; // 0 = cyan circle, 1 = coral cross
  readonly outlier?: boolean;
};

export function smoothBoundaryY(x: number): number {
  return 0.49 + 0.16 * Math.sin(Math.PI * (x - 0.12) * 1.12);
}

export const CLASS_POINTS: readonly ClassPt[] = [
  // Clean Class 0 (upper region, cyan circles)
  {x: 0.12, y: 0.84, cls: 0},
  {x: 0.18, y: 0.66, cls: 0},
  {x: 0.28, y: 0.88, cls: 0},
  {x: 0.31, y: 0.73, cls: 0},
  {x: 0.44, y: 0.86, cls: 0},
  {x: 0.48, y: 0.71, cls: 0},
  {x: 0.60, y: 0.89, cls: 0},
  {x: 0.68, y: 0.76, cls: 0},
  {x: 0.79, y: 0.85, cls: 0},
  {x: 0.87, y: 0.68, cls: 0},
  {x: 0.90, y: 0.82, cls: 0},
  {x: 0.14, y: 0.54, cls: 0},

  // Clean Class 1 (lower region, coral crosses)
  {x: 0.11, y: 0.24, cls: 1},
  {x: 0.19, y: 0.37, cls: 1},
  {x: 0.26, y: 0.16, cls: 1},
  {x: 0.36, y: 0.44, cls: 1},
  {x: 0.43, y: 0.26, cls: 1},
  {x: 0.54, y: 0.46, cls: 1},
  {x: 0.57, y: 0.18, cls: 1},
  {x: 0.67, y: 0.35, cls: 1},
  {x: 0.74, y: 0.15, cls: 1},
  {x: 0.83, y: 0.30, cls: 1},
  {x: 0.91, y: 0.21, cls: 1},
  {x: 0.86, y: 0.43, cls: 1},

  // 3 isolated noisy outlier points that cause disconnected overfit pockets!
  {x: 0.29, y: 0.29, cls: 0, outlier: true}, // Cyan point deep inside coral zone
  {x: 0.56, y: 0.78, cls: 1, outlier: true}, // Coral point deep inside cyan zone (hero probe island!)
  {x: 0.79, y: 0.69, cls: 1, outlier: true}, // Second coral point inside cyan zone
];

export const ISLAND_SPECS = [
  {cx: 0.29, cy: 0.29, rx: 0.070, ry: 0.068, cls: 0 as const, seed: 11},
  {cx: 0.56, cy: 0.78, rx: 0.084, ry: 0.078, cls: 1 as const, seed: 23},
  {cx: 0.79, cy: 0.69, rx: 0.072, ry: 0.068, cls: 1 as const, seed: 37},
] as const;

/** Deterministic organic jagged closed loop around an isolated outlier point. */
export function islandLoopPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  segs = 48,
): readonly SamplePt[] {
  const out: SamplePt[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const wiggle =
      1 +
      0.16 * Math.sin(3 * th + seed * 0.7) +
      0.11 * Math.cos(5 * th - seed * 1.1) +
      0.06 * Math.sin(7 * th + seed * 0.3);
    out.push([cx + Math.cos(th) * rx * wiggle, cy + Math.sin(th) * ry * wiggle]);
  }
  return out;
}
