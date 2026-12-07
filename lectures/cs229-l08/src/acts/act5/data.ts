// Deterministic mathematical datasets & curves for CS229 L08 Act 5 (Normalization & Convolution)
// All numbers computed analytically from Ma & Ng CS229 Notes §7.3 (Eqs. 7.43-7.55).

/** Raw m=8 activation vector for LayerNorm standardization demonstrations (mean > 0, std > 1). */
export const LN_RAW_Z: readonly number[] = [0.6, 3.8, 1.9, 4.6, 2.7, -0.3, 3.5, 2.0];

export const LN_MEAN =
  LN_RAW_Z.reduce((acc, v) => acc + v, 0) / LN_RAW_Z.length; // 2.35

export const LN_VAR =
  LN_RAW_Z.reduce((acc, v) => acc + (v - LN_MEAN) * (v - LN_MEAN), 0) / LN_RAW_Z.length; // divide by m

export const LN_STD = Math.sqrt(LN_VAR);

export const LN_CENTERED: readonly number[] = LN_RAW_Z.map((v) => v - LN_MEAN);

export const LN_STD_Z: readonly number[] = LN_CENTERED.map((v) => v / LN_STD);

export const LN_RMS = Math.sqrt(
  LN_RAW_Z.reduce((acc, v) => acc + v * v, 0) / LN_RAW_Z.length,
);

export const LN_RMS_Z: readonly number[] = LN_RAW_Z.map((v) => v / LN_RMS);

/** Learned affine parameters for s03 (gamma = 1.45, beta = +0.62). */
export const AFFINE_GAMMA = 1.45;
export const AFFINE_BETA = 0.62;

/** Log10 norm trajectory for s01 (exploding: factor 2.25/layer -> 10^20 around layer 56). */
export function explodingLog10(layer: number): number {
  return layer * 0.365;
}

/** Log10 norm trajectory for s01 (vanishing: factor ~0.68/layer -> 10^-10 by layer 60). */
export function vanishingLog10(layer: number): number {
  return -layer * 0.165;
}

/** Normalized trajectory for s01: mild drift between blocks, pulled cleanly back to 0 every 6 layers. */
export function normalizedLog10(layer: number): number {
  const period = 6;
  const local = ((layer % period) + period) % period;
  const u = local / period;
  // Gentle rise over first 75% of block, smooth pullback by LayerNorm ring at block boundary
  if (u < 0.78) {
    return 1.35 * Math.sin((u / 0.78) * Math.PI * 0.5);
  }
  const back = (u - 0.78) / 0.22;
  return 1.35 * (1 - back * back * (3 - 2 * back));
}

/** 1D signal z_1..z_10 and 3-tap kernel w = (0.25, 0.50, 0.25) for s07 Conv1D-S. */
export const CONV1D_SIGNAL: readonly number[] = [
  0.35, 0.82, 0.96, 0.55, 0.28, 0.90, 0.76, 0.42, 0.64, 0.30,
];

export const CONV1D_WEIGHTS: readonly number[] = [0.25, 0.50, 0.25];

export const CONV1D_OUTPUT: readonly number[] = CONV1D_SIGNAL.map((_, i) => {
  const left = i > 0 ? CONV1D_SIGNAL[i - 1] : 0;
  const mid = CONV1D_SIGNAL[i];
  const right = i + 1 < CONV1D_SIGNAL.length ? CONV1D_SIGNAL[i + 1] : 0;
  return (
    CONV1D_WEIGHTS[0] * left +
    CONV1D_WEIGHTS[1] * mid +
    CONV1D_WEIGHTS[2] * right
  );
});

/** Deterministic pseudo-diverse weights for s08 dense 8x8 matrix intensity shading. */
export function denseWeightShade(r: number, c: number): number {
  const v = Math.sin(r * 2.31 + c * 4.17 + 0.8) * 0.5 + 0.5;
  return 0.24 + 0.68 * v;
}

/** Scale invariance demo input vector (m = 6) for s06. */
export const SCALE_DEMO_Z: readonly number[] = [0.28, 0.72, -0.35, 0.95, 0.14, -0.52];

export const SCALE_DEMO_MEAN =
  SCALE_DEMO_Z.reduce((a, b) => a + b, 0) / SCALE_DEMO_Z.length;

export const SCALE_DEMO_STD = Math.sqrt(
  SCALE_DEMO_Z.reduce((a, v) => a + (v - SCALE_DEMO_MEAN) ** 2, 0) / SCALE_DEMO_Z.length,
);

export const SCALE_DEMO_LN: readonly number[] = SCALE_DEMO_Z.map(
  (v) => (v - SCALE_DEMO_MEAN) / SCALE_DEMO_STD,
);

/** Smooth Gaussian bell curve helper for distribution overlays. */
export function gaussianBell(x: number, mu: number, sigma: number): number {
  const d = (x - mu) / Math.max(0.05, sigma);
  return Math.exp(-0.5 * d * d);
}
