// Deterministic mathematical datasets and helper functions for CS229 L07 · Act 2
// (Bias-Variance Decomposition: Noise, Bias^2, Variance, Regularization Bargain, Dev Set).

export type SamplePt = readonly [number, number];

// Deterministic PRNG (Mulberry32) so every training draw S^(k) is 100% reproducible across frames & workers.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// True underlying parabola h*(x) = 0.28 x^2 - 0.15 x + 1.35 on x in [-2.6, 2.6]
export function hStar(x: number): number {
  return 0.28 * x * x - 0.15 * x + 1.35;
}

// Fixed generic test point x_0 used consistently throughout Act 2
export const TEST_X0 = 1.45;
export const TEST_HSTAR_X0 = hStar(TEST_X0); // ~1.7212

// Standard Gaussian density scaled cleanly for visualization on [-3.2, 3.2]
export function gaussianPdf(z: number, sigma = 0.85): number {
  const s = z / sigma;
  return Math.exp(-0.5 * s * s);
}

// s11: Single representative random training set S of n = 14 pairs drawn around h*(x)
export const S11_TRAIN_POINTS: readonly SamplePt[] = (() => {
  const rng = mulberry32(2290711);
  const pts: SamplePt[] = [];
  for (let i = 0; i < 14; i++) {
    const x = -2.35 + (i / 13) * 4.7 + (rng() - 0.5) * 0.22;
    const y = hStar(x) + randNormal(rng) * 0.34;
    pts.push([x, y]);
  }
  return pts;
})();

// Ordinary Least Squares linear fit y = m*x + b to a sample set
function fitLineOLS(pts: readonly SamplePt[]): readonly [number, number] {
  const n = pts.length;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  const mx = sx / n;
  const my = sy / n;
  let num = 0;
  let den = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    den += (x - mx) * (x - mx);
  }
  const slope = den > 1e-6 ? num / den : 0;
  const intercept = my - slope * mx;
  return [slope, intercept];
}

// Degree-3 polynomial fit (or smooth ridge-like fit) for s11 & s16
export const S11_LINE_FIT = fitLineOLS(S11_TRAIN_POINTS);
export function s11FittedH(x: number): number {
  const [m, c] = S11_LINE_FIT;
  return m * x + c + 0.14 * x * x - 0.22;
}

// Fresh test noise observation at x0 for s11
export const S11_EPSILON = 0.68;
export const S11_Y_OBS = TEST_HSTAR_X0 + S11_EPSILON;

// s12: Complicated empirical distribution bars of h_S(x) across random draws S (non-Gaussian, skewed/multimodal)
export const S12_HS_BARS: readonly number[] = [
  0.18, 0.34, 0.72, 0.54, 0.88, 0.96, 0.62, 0.78, 0.44, 0.26, 0.14,
];

// s12: Five mini training-set clusters feeding the optimization engine
export const S12_MINI_CLUSTERS: readonly (readonly SamplePt[])[] = (() => {
  const rng = mulberry32(2290712);
  const out: SamplePt[][] = [];
  for (let c = 0; c < 5; c++) {
    const pts: SamplePt[] = [];
    for (let k = 0; k < 6; k++) {
      pts.push([(rng() - 0.5) * 1.6, (rng() - 0.5) * 1.4]);
    }
    out.push(pts);
  }
  return out;
})();

// s13: Best linear approximation to h*(x) on [-2.6, 2.6] (for misspecified family H = lines)
export function bestLinearH(x: number): number {
  // E[x^2] on [-2.6, 2.6] is 2.6^2 / 3 = 2.2533 -> constant shift = 0.28 * 2.2533 = 0.6309
  return -0.15 * x + (1.35 + 0.6309);
}

// s16 & s18: 24 deterministic linear/quadratic-perturbed hypotheses h_{S^(k)}(x) trained on 24 independent n-point draws
export type EnsembleCurve = {
  readonly slope: number;
  readonly intercept: number;
  readonly quad: number;
  readonly evalAt: (x: number) => number;
};

export const ENSEMBLE_24: readonly EnsembleCurve[] = (() => {
  const rng = mulberry32(2290716);
  const curves: EnsembleCurve[] = [];
  // Draw 24 independent 8-point training sets from [-2.4, 2.4] and fit OLS lines
  for (let k = 0; k < 24; k++) {
    const pts: SamplePt[] = [];
    for (let i = 0; i < 8; i++) {
      const x = -2.4 + rng() * 4.8;
      const y = hStar(x) + randNormal(rng) * 0.55;
      pts.push([x, y]);
    }
    const [m, c] = fitLineOLS(pts);
    // Keep slight quadratic curvature very small so ensemble clearly represents a low-degree family with visible variance
    const q = (rng() - 0.5) * 0.04;
    curves.push({
      slope: m,
      intercept: c,
      quad: q,
      evalAt: (x: number) => q * x * x + m * x + c,
    });
  }
  return curves;
})();

// Exact long-run average predictor h_bar(x) = (1/24) sum_k h_{S^(k)}(x)
export function hBarEnsemble(x: number): number {
  let sum = 0;
  for (const c of ENSEMBLE_24) sum += c.evalAt(x);
  return sum / ENSEMBLE_24.length;
}

export const ENSEMBLE_AT_X0: readonly number[] = ENSEMBLE_24.map(c => c.evalAt(TEST_X0));
export const HBAR_AT_X0 = hBarEnsemble(TEST_X0);

// s19: 3D Total MSE bowl surface z(bias, variance) = sigma^2 + 0.52 * bias^2 + 0.78 * variance
export const S19_SIGMA2 = 0.28;
export function s19MseSurface(bias: number, variance: number): number {
  return S19_SIGMA2 + 0.52 * bias * bias + 0.78 * variance;
}

// Regularization path from high-variance OLS (lambda=0) down the MSE bowl to optimal lambda*
export function s19RegPath(t: number): readonly [number, number, number] {
  // Smooth parametric curve: small increase in bias (0.20 -> 0.68), massive drop in variance (1.72 -> 0.34)
  const b = 0.20 + 0.48 * Math.pow(t, 1.15);
  const v = 1.72 - 1.38 * (1 - Math.pow(1 - t, 1.65));
  return [b, v, s19MseSurface(b, v)];
}

// s20: High-variance wiggly polynomial (lambda = 0) morphing smoothly into regularized smooth curve (lambda = lambda*)
export const S20_DATA_PTS: readonly SamplePt[] = [
  [-2.2, 2.95],
  [-1.6, 2.05],
  [-1.0, 1.95],
  [-0.35, 1.22],
  [0.25, 1.55],
  [0.9, 1.32],
  [1.55, 2.05],
  [2.15, 2.45],
];

export function s20WigglyCurve(x: number): number {
  return (
    hStar(x) +
    0.48 * Math.sin(3.3 * x + 0.4) * Math.exp(-0.08 * x * x) -
    0.26 * Math.cos(5.1 * x - 0.7) * Math.exp(-0.12 * x * x)
  );
}

export function s20RegularizedCurve(x: number): number {
  return 0.25 * x * x - 0.12 * x + 1.44;
}
