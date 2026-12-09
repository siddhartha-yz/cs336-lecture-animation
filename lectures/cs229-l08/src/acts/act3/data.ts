// Stanford CS229 L08 · Act 3 (Ch. 7.2 Neural Networks, Activations & Representation Learning)
// Deterministic mathematical curves, scatter data (Fig. 7.1), and topology specifications (Figs. 7.2-7.3).

/** Housing price scatter data faithful to Ma & Ng CS229 Notes Fig. 7.1:
 *  Square Feet in [500, 4800], Price ($1000) staying flat near baseline below ~1400 sqft then climbing linearly. */
export const HOUSING_POINTS: readonly (readonly [sqft: number, price: number])[] = [
  [540, 22],
  [680, 14],
  [820, 34],
  [960, 18],
  [1090, 28],
  [1210, 42],
  [1350, 26],
  [1480, 56],
  [1640, 118],
  [1820, 154],
  [1990, 205],
  [2170, 242],
  [2360, 312],
  [2540, 348],
  [2750, 408],
  [2940, 466],
  [3160, 514],
  [3380, 588],
  [3610, 628],
  [3850, 712],
  [4090, 764],
  [4320, 842],
  [4560, 896],
  [4780, 944],
];

/** Clamped housing kink model matching Fig. 7.1: max(w * x + b, 0) with kink at x = 1380 sqft. */
export function housingKink(sqft: number): number {
  const w = 0.285;
  const b = -393.3;
  return Math.max(w * sqft + b, 0);
}

/** Naive global straight-line OLS fit over the kinked housing data (dips into negative price at small sqft). */
export function housingLinear(sqft: number): number {
  return 0.232 * sqft - 210;
}

/** High-precision Abramowitz & Stegun (7.1.26) error function erf(x), max error < 1.5e-7. */
export function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  const y = 1 - poly * Math.exp(-ax * ax);
  return sign * y;
}

/** Exact scalar activation functions plotted in CS229 Notes Fig. 7.3 (z in [-4, 4], clipped at y <= 5). */
export const ACTIVATIONS = {
  sigmoid: (z: number) => 1 / (1 + Math.exp(-z)),
  tanh: (z: number) => Math.tanh(z),
  relu: (z: number) => Math.max(0, z),
  leakyRelu: (z: number) => (z >= 0 ? z : 0.12 * z),
  softplus: (z: number) => Math.log(1 + Math.exp(z)),
  swish: (z: number) => z / (1 + Math.exp(-z)),
  reluSq: (z: number) => (z > 0 ? z * z : 0),
  gelu: (z: number) => 0.5 * z * (1 + erfApprox(z / Math.SQRT2)),
} as const;

/** 3D single-neuron ReLU hinge surface: z = max(w1 * u + w2 * v + b, 0). */
export function reluHinge3D(u: number, v: number, bShift = 0.15): number {
  return Math.max(0.78 * u + 0.52 * v + bShift, 0);
}

/** Housing hidden-unit network features & sparse semantic connections (CS229 Notes Fig. 7.2). */
export const HOUSING_FEATURES = ['Size', 'Bedrooms', 'Zip Code', 'Wealth'] as const;
export const HOUSING_HIDDEN = ['Family Size', 'Walkable', 'School Quality'] as const;

/** Sparse Fig. 7.2 edges: [inputIdx, hiddenIdx]. */
export const HOUSING_SPARSE_EDGES: readonly (readonly [number, number])[] = [
  [0, 0], // Size -> Family Size
  [1, 0], // Bedrooms -> Family Size
  [2, 1], // Zip Code -> Walkable
  [2, 2], // Zip Code -> School Quality
  [3, 2], // Wealth -> School Quality
];
