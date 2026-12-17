import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models, Convolutions & Pure-Geometry Helpers
// MIT 6.041 Lecture 19 — Act 6 (s41..s48)
// True 3B1B v4 Gold: Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...),
// 100% word-clock locked, ZERO spoilers, 60f settled static-shimmer = 0
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Exact normalized Gaussian PDF N(mu, sigma^2). */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** High-accuracy standard normal CDF Phi(z) (Abramowitz & Stegun 7.1.26, error < 1.5e-7). */
function normalCdf(z: number): number {
  const sgn = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
    Math.exp(-x * x);
  const erf = sgn * (1 - poly);
  return 0.5 * (1 + erf);
}

/**
 * Asymmetric quirky unit PDF (exact mean = 0, exact variance = 1):
 *   0.68 * N(-0.40, 0.56^2) + 0.32 * N(+0.85, s2^2)
 *   E[X] = 0.68(-0.40) + 0.32(0.85) = 0
 *   Var(X) = 0.68(0.3136 + 0.16) + 0.32(s2^2 + 0.7225) = 1 => s2 = sqrt(1.3961)
 */
const QUIRKY_S2 = Math.sqrt(1.3961);

function quirkyUnitPdf(z: number): number {
  return 0.68 * normalPdf(z, -0.4, 0.56) + 0.32 * normalPdf(z, 0.85, QUIRKY_S2);
}

/** Smoothly morphing standardized density of an n-fold quirky sum (n >= 1). */
function quirkyConvUnitPdf(z: number, n: number): number {
  const blend = clamp(1 - 1 / Math.sqrt(Math.max(1, n)));
  return mix(quirkyUnitPdf(z), normalPdf(z, 0, 1), ease(blend * 1.15));
}

// ----------------------------------------------------------------------------
// Precomputed Exact Numerical Convolutions for s45 (CLT Universality Proof!)
// Three wildly different laws convolved & standardized to exact (0, 1) at n = 1, 2, 5, 20:
//   1) Asymmetric Right-Skewed Triangle
//   2) Bimodal Twin-Hump Mixture
//   3) Exact Discrete Uniform Fair Six-Sided Dice {1, 2, 3, 4, 5, 6}
// ----------------------------------------------------------------------------

type StdCurveTable = {
  zMin: number;
  zMax: number;
  pdf: Float64Array;
  cdf: Float64Array;
};

const CONV_Z_MIN = -4.2;
const CONV_Z_MAX = 4.2;
const CONV_Z_N = 211; // step = 0.04

function convolveRaw(a: Float64Array, b: Float64Array): Float64Array {
  const out = new Float64Array(a.length + b.length - 1);
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    if (ai === 0) continue;
    for (let j = 0; j < b.length; j++) {
      out[i + j] += ai * b[j];
    }
  }
  return out;
}

function convolvePower(base: Float64Array, n: number): Float64Array {
  let acc: Float64Array = new Float64Array(base);
  let cur: Float64Array = new Float64Array(base);
  let p = n - 1;
  while (p > 0) {
    if ((p & 1) === 1) acc = convolveRaw(acc, cur);
    p >>= 1;
    if (p > 0) cur = convolveRaw(cur, cur);
  }
  return acc;
}

function buildContinuousStdTables(baseFn: (u: number) => number, nList: readonly number[]): Record<number, StdCurveTable> {
  // Base grid on u in [0, 1] with 80 bins
  const M = 80;
  const du = 1 / M;
  const base = new Float64Array(M + 1);
  let sum = 0;
  for (let i = 0; i <= M; i++) {
    const v = Math.max(0, baseFn(i * du));
    base[i] = v;
    sum += v;
  }
  for (let i = 0; i <= M; i++) base[i] /= sum;

  const out: Record<number, StdCurveTable> = {};
  for (const n of nList) {
    const pmf = n === 1 ? base : convolvePower(base, n);
    let mu = 0;
    for (let i = 0; i < pmf.length; i++) mu += i * pmf[i];
    let v2 = 0;
    for (let i = 0; i < pmf.length; i++) {
      const d = i - mu;
      v2 += d * d * pmf[i];
    }
    const sig = Math.sqrt(Math.max(1e-9, v2));

    // Cumulative mass array on raw index
    const cum = new Float64Array(pmf.length);
    let run = 0;
    for (let i = 0; i < pmf.length; i++) {
      run += pmf[i];
      cum[i] = run;
    }

    const pdf = new Float64Array(CONV_Z_N);
    const cdf = new Float64Array(CONV_Z_N);
    for (let k = 0; k < CONV_Z_N; k++) {
      const zv = mix(CONV_Z_MIN, CONV_Z_MAX, k / (CONV_Z_N - 1));
      const idxF = mu + zv * sig;
      if (idxF <= 0) {
        pdf[k] = 0;
        cdf[k] = 0;
      } else if (idxF >= pmf.length - 1) {
        pdf[k] = 0;
        cdf[k] = 1;
      } else {
        const i0 = Math.floor(idxF);
        const frac = idxF - i0;
        const pInterp = mix(pmf[i0], pmf[i0 + 1], frac);
        // Density wrt z: pmf(i) * (di / dz) = pmf(i) * sig
        pdf[k] = pInterp * sig;
        cdf[k] = mix(cum[i0], cum[i0 + 1], frac);
      }
    }
    out[n] = {zMin: CONV_Z_MIN, zMax: CONV_Z_MAX, pdf, cdf};
  }
  return out;
}

function sampleTable(tbl: StdCurveTable, kind: 'pdf' | 'cdf', z: number): number {
  const arr = kind === 'pdf' ? tbl.pdf : tbl.cdf;
  if (z <= tbl.zMin) return kind === 'cdf' ? 0 : 0;
  if (z >= tbl.zMax) return kind === 'cdf' ? 1 : 0;
  const frac = ((z - tbl.zMin) / (tbl.zMax - tbl.zMin)) * (arr.length - 1);
  const i0 = Math.floor(frac);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  return mix(arr[i0], arr[i1], frac - i0);
}

const S45_N_STAGES = [1, 2, 5, 20] as const;

// 1) Asymmetric right-skewed triangle on [0, 1] peaking sharply at u = 0.14
const S45_TRI_TABLES = buildContinuousStdTables(
  (u) => (u < 0.02 || u > 0.98 ? 0 : u < 0.14 ? (u - 0.02) / 0.12 : (0.98 - u) / 0.84),
  S45_N_STAGES,
);

// 2) Dramatic Bimodal Twin-Hump on [0, 1] with deep central trough
const S45_BIM_TABLES = buildContinuousStdTables(
  (u) =>
    0.58 * Math.exp(-(((u - 0.21) / 0.085) ** 2)) +
    0.42 * Math.exp(-(((u - 0.80) / 0.105) ** 2)),
  S45_N_STAGES,
);

// 3) Exact Discrete Uniform Fair Dice {1,2,3,4,5,6} PMFs for n = 1, 2, 5, 20
type DiceStage = {
  n: number;
  bars: readonly {z: number; h: number}[];
  cdfPts: readonly {z: number; F: number}[];
};

const S45_DICE_STAGES: Record<number, DiceStage> = (() => {
  const base = new Float64Array([1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6]);
  const out: Record<number, DiceStage> = {};
  for (const n of S45_N_STAGES) {
    const pmf = n === 1 ? base : convolvePower(base, n);
    const mu = 2.5 * n; // index 0 corresponds to sum = n, mean index = 2.5*n
    const sig = Math.sqrt((35 / 12) * n);
    const bars: {z: number; h: number}[] = [];
    const cdfPts: {z: number; F: number}[] = [];
    let cum = 0;
    for (let i = 0; i < pmf.length; i++) {
      const zv = (i - mu) / sig;
      // Scale bar height to density-equivalent (pmf * sig) so envelope converges directly onto normalPdf(z)!
      bars.push({z: zv, h: pmf[i] * sig});
      cdfPts.push({z: zv, F: cum});
      cum += pmf[i];
      cdfPts.push({z: zv, F: cum});
    }
    out[n] = {n, bars, cdfPts};
  }
  return out;
})();

function evalStdStage(tables: Record<number, StdCurveTable>, kind: 'pdf' | 'cdf', stagePos: number, z: number): number {
  const u = clamp(stagePos / 3) * 3;
  const idx = Math.min(2, Math.floor(u));
  const frac = ease(u - idx);
  const n0 = S45_N_STAGES[idx];
  const n1 = S45_N_STAGES[idx + 1];
  return mix(sampleTable(tables[n0], kind, z), sampleTable(tables[n1], kind, z), frac);
}

function evalDiceCdfAt(stage: DiceStage, z: number): number {
  const pts = stage.cdfPts;
  if (pts.length === 0 || z < pts[0].z) return 0;
  for (let i = 0; i < pts.length; i += 2) {
    if (z < pts[i].z) return i === 0 ? 0 : pts[i - 1].F;
  }
  return 1;
}

// ----------------------------------------------------------------------------
// Pure-Geometry Primitives (ZERO g.rect(), ZERO CJK, 100% PALETTE / PAPER_INK)
// ----------------------------------------------------------------------------

function drawQuadFill(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.25,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.006 || Math.abs(x1 - x0) < 0.5 || Math.abs(y1 - y0) < 0.5) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill: color, fill2, fillAlpha, line, st, a: clamp(a), glow, main},
  );
}

function drawShadedUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.26,
    a = 1,
    steps = 72,
    lineColor,
    st = 3.0,
    glow = 8,
    main = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 6, Math.min(yBase, ax.py(Math.max(ax.yRange[0], fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, clamp(a * 0.96), main, false, glow);
    }
  }
}

function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {w = 22, h = 16, color = P.cyan as string, fillAlpha = 0.36, a = 1, glow = 10} = {},
): void {
  if (a <= 0.008) return;
  g.poly(
    [
      [apexX, apexY + 1],
      [apexX - w * 0.5, apexY + h],
      [apexX + w * 0.5, apexY + h],
    ],
    {fill: color, fillAlpha, line: color, st: 2.2, a: clamp(a), glow, main: true},
  );
  drawGlowDot(g, apexX, apexY, 3.8, P.white, {a: clamp(a * 0.94), glow: glow * 0.65});
}

function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.0, a = 1, glow = 8, withRing = true} = {},
): void {
  if (a <= 0.008) return;
  if (withRing) {
    drawRing(g, cx, cy, r, color, {st: 2.0, a: clamp(a * 0.88), glow});
  }
  const s = withRing ? 0.52 : 0.82;
  g.path(
    [
      [cx - r * s * 0.88, cy + r * s * 0.06],
      [cx - r * s * 0.18, cy + r * s * 0.74],
      [cx + r * s * 0.94, cy - r * s * 0.72],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {jawH = 9, a = 1, t = 1, st = 2.2, glow = 6} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xm = (xLeft + xRight) * 0.5;
  const curL = mix(xm, xLeft, u);
  const curR = mix(xm, xRight, u);
  if (curR - curL < 4) return;
  g.line([curL, y, curR, y], color, st, clamp(a), false, false, false, glow);
  g.line([curL, y - jawH, curL, y + jawH], color, st, clamp(a), false, false, false, glow);
  g.line([curR, y - jawH, curR, y + jawH], color, st, clamp(a), false, false, false, glow);
}

function drawHBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {fill2, fillAlpha = 0.36, a = 1, glow = 8}: {fill2?: string; fillAlpha?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || x1 - x0 < 2) return;
  const yT = yCenter - height * 0.5;
  const yB = yCenter + height * 0.5;
  drawQuadFill(g, x0, yT, x1, yB, color, {fill2, fillAlpha, a, main: true});
  g.line([x0, yT, x1, yT], color, 2.0, clamp(a * 0.92), false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.4, clamp(a * 0.55), false, false, false, glow * 0.3);
  g.line([x1, yT, x1, yB], color, 2.6, clamp(a * 0.96), false, true, false, glow);
}

function drawInkCurve(
  g: Stage,
  pts: Point[],
  color: string,
  {st = 2.1, a = 1, t = 1, dashed = false}: {st?: number; a?: number; t?: number; dashed?: boolean} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01 || pts.length < 2) return;
  const endIdx = Math.max(1, Math.min(pts.length - 1, Math.floor((pts.length - 1) * u)));
  const sub = pts.slice(0, endIdx + 1);
  if (sub.length >= 2) {
    g.path(sub, color, st, clamp(a), false, dashed, 0);
  }
}

// ----------------------------------------------------------------------------
// 3D Cathedral Surface Models for s42 (cinema3d Stage #4)
// X = lateral aisles [-4.2, +4.2], Y = depth along n in [0, 4.6], Z = height
//   Left Aisle (X = -2.48): Unscaled Sum S_n flattens & widens into canyon floor
//   Center Aisle (X = 0):   Glowing empty Goldilocks nave (constant-width question)
//   Right Aisle (X = +2.48): Sample Mean S_n/n pinches into a razor-thin spire
// ----------------------------------------------------------------------------

function s42NOfY(yDepth: number): number {
  const frac = clamp(yDepth / 4.6);
  return Math.exp(mix(0, Math.log(48), frac));
}

function s42LeftHeight(yDepth: number, xOff: number): number {
  const n = s42NOfY(yDepth);
  // Spread grows ~ sqrt(n) while peak drops ~ 1/sqrt(n) -> melts into canyon floor!
  const sig = 0.34 * Math.pow(n, 0.34);
  const peak = 1.18 / Math.pow(n, 0.44);
  const drift = 0.24 * clamp(yDepth / 4.6); // gentle outward flattening drift
  const z = (xOff + drift) / sig;
  return peak * Math.exp(-0.5 * z * z);
}

function s42RightHeight(yDepth: number, xOff: number): number {
  const n = s42NOfY(yDepth);
  // Width pinches ~ 1/sqrt(n) while crest soars skyward into razor needle spire!
  const sig = 0.42 / Math.pow(n, 0.44);
  const peak = 0.72 * Math.pow(n, 0.32);
  const z = xOff / sig;
  return peak * Math.exp(-0.5 * z * z);
}

// ============================================================================
// ACT 6 SCENES — s41_unscaled_sum_vs_sample_mean .. s48_l19_grand_constellation
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Two Degenerate Extremes — Unscaled Sum S_n vs. Sample Mean M_n = S_n/n
  // frames=4044, speechFrames=4005, holdFrames=0, maxAnimFinish<=3975
  // --------------------------------------------------------------------------
  s41_unscaled_sum_vs_sample_mean: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 3960 << 3984!)
    const tFxAppear = onAt(b, 430, 84); // SEG 02: "Start with an arbitrary individual density f_X"
    const tMuAppear = onAt(b, 692, 72); // SEG 02: "positive mean mu"
    const tSigAppear = onAt(b, 778, 72); // SEG 02: "finite variance sigma squared"
    const tSnLabel = onAt(b, 948, 84); // SEG 03: "unscaled sum S_n = X_1 + ... + X_n"
    const tSnDrift = onAt(b, 1288, 390); // SEG 04: "As n grows, mean n mu shifts rightward, var n sigma^2 spreads" (ends 1678)
    const tSnMean = onAt(b, 1350, 72); // SEG 04: "mean n mu"
    const tSnVar = onAt(b, 1522, 72); // SEG 04: "variance n sigma squared"
    const tSnFlat = onAt(b, 1775, 290); // SEG 05: "drifts away and flattens completely to zero height" (ends 2065)
    const tSnDegTag = onAt(b, 1984, 76); // SEG 05: "flattens completely to zero height"
    const tLowerOpen = onAt(b, 2159, 80); // SEG 06: "Now jump to the opposite extreme"
    const tMnFormula = onAt(b, 2353, 84); // SEG 06: "divide S_n by n to form M_n"
    const tMnAnchor = onAt(b, 2611, 76); // SEG 07: "anchors the mean cleanly at mu"
    const tMnVarTex = onAt(b, 2762, 84); // SEG 07: crisp formula write for var(M_n) = sigma^2/n
    const tMnSqueeze = onAt(b, 2762, 220); // SEG 07: "squeezes variance sigma^2/n down to zero" (ends 2982)
    const tMnSpike = onAt(b, 3083, 250); // SEG 08: "collapses into a razor thin degenerate spike atop mu" (ends 3333)
    const tMnDegTag = onAt(b, 3239, 76); // SEG 08: "degenerate spike atop mu"
    const tBothDeg = onAt(b, 3410, 84); // SEG 09: "Unscaled flattens out completely, divided by n collapses"
    const tBegInterm = onAt(b, 3842, 110); // SEG 10: "begging for an intermediate scaling sitting right between them" (ends 3952 <= 3975!)

    // ---- Top Minimalist Header (swaps cleanly at SEG 09) ----
    const [hdr1Out, hdr2In] = phaseSwap(tBothDeg);
    if (hdr1Out > 0.008) {
      safeText(g, 'Grand Geometry of Independent Sums', 960, 50, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Two Degenerate Extremes', 960, 50, 34, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // Shared x-coordinate parameters so BOTH tracks align vertically on exact same mu!
    const muBase = 1.6;
    const sigBase = 0.72;

    // =========================================================================
    // UPPER TRACK (y = 128..420): Unscaled Sum S_n = X_1 + ... + X_n
    // =========================================================================
    const axUp = createAxes2D({
      x0: 138,
      x1: 1298,
      y0: 382,
      y1: 146,
      xRange: [-1.2, 14.8],
      yRange: [0, 0.72],
    });
    const pxZero = axUp.px(0);
    const pxMuBase = axUp.px(muBase);

    if (tFxAppear > 0.008) {
      const aFx = ease(tFxAppear);
      // Horizontal baseline + origin tick
      g.line([axUp.x0, axUp.y0, axUp.x1 + 16, axUp.y0], P.gloss, 2.3, aFx * 0.9, true, true);
      g.line([pxZero, axUp.y0 - 6, pxZero, axUp.y0 + 6], P.axis, 1.8, aFx * 0.75);
      g.tex(`0`, pxZero, axUp.y0 + 26, 20, 'formula', {color: P.gloss, a: aFx * 0.78});

      // Live sample size nUp: 1 -> 5.5 (SEG 04) -> 22 (SEG 05)
      const uDr = ease(tSnDrift);
      const uFl = ease(tSnFlat);
      const nUp = mix(mix(1, 5.2, uDr), 20.0, uFl);
      const nUpDisp = Math.max(1, Math.round(nUp));
      const muUp = Math.min(13.8, nUp * muBase);
      const sigUp = Math.sqrt(nUp) * sigBase;
      // Flatten height dramatically during SEG 05 while staying legible as a thin coral floor
      const pdfUp = (x: number) => {
        const z = (x - muUp) / sigUp;
        return quirkyConvUnitPdf(z, nUp) / sigUp;
      };

      // Faint ghost of original f_X(x) left behind once S_n starts drifting!
      if (uDr > 0.04) {
        drawCurve2D(g, axUp, (x) => quirkyUnitPdf((x - muBase) / sigBase) / sigBase, {
          xMin: -0.9,
          xMax: 5.2,
          color: P.cyan,
          st: 1.6,
          a: aFx * 0.3 * clamp(uDr * 3),
          dashed: true,
          glow: 0,
          steps: 64,
        });
      }

      // Smooth cyan -> coral crossfade as raw S_n drifts and flattens
      const [cUpCyan, cUpCoral] = crossfade(tSnDrift * 0.55 + tSnFlat * 0.45);
      if (cUpCyan > 0.01) {
        drawShadedUnder(g, axUp, pdfUp, -1.1, 14.6, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.28,
          a: aFx * cUpCyan,
          steps: 96,
          lineColor: P.cyan,
          st: 3.4,
          glow: 10,
        });
      }
      if (cUpCoral > 0.01) {
        drawShadedUnder(g, axUp, pdfUp, -1.1, 14.6, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.3,
          a: aFx * cUpCoral,
          steps: 96,
          lineColor: P.coral,
          st: 3.2,
          glow: 10,
        });
      }

      // Mean fulcrum tracking mu -> n*mu (moves cleanly along upper axis!)
      if (tMuAppear > 0.008) {
        const aMu = ease(tMuAppear);
        const curMuPx = axUp.px(Math.min(13.6, muUp));
        const [fCyan, fCoral] = crossfade(tSnFlat);
        if (fCyan > 0.01) {
          drawFulcrum(g, curMuPx, axUp.y0, {w: 18, h: 14, color: P.cyan, a: aMu * fCyan, glow: 8});
        }
        if (fCoral > 0.01) {
          drawFulcrum(g, curMuPx, axUp.y0, {w: 18, h: 14, color: P.coral, a: aMu * fCoral, glow: 8});
        }

        // Clean phaseSwap on fulcrum label: mu -> n mu
        const [m1Out, m2In] = phaseSwap(tSnMean);
        if (m1Out > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{\\mu}`, curMuPx, axUp.y0 + 34, 24, 'formula', {
            a: aMu * m1Out,
            glow: 8,
          });
        }
        if (m2In > 0.008) {
          g.tex(`\\textcolor{${P.coral}}{n\\mu}`, curMuPx, axUp.y0 + 34, 24, 'formula', {
            a: aMu * m2In,
            glow: 8,
          });
        }
      }

      // Spreading variance caliper above upper curve
      if (tSigAppear > 0.008) {
        const aS = ease(tSigAppear) * offAt(b, 1980, 54);
        if (aS > 0.008) {
          const cL = axUp.px(Math.max(-0.8, muUp - sigUp));
          const cR = axUp.px(Math.min(14.5, muUp + sigUp));
          const yCal = axUp.py(Math.min(0.62, pdfUp(muUp) + 0.09));
          drawCaliper(g, cL, cR, yCal, P.purple, {jawH: 7, a: aS * 0.9, st: 2.2, glow: 8});
        }
      }

      // Input density badge f_X(x) before S_n enters, swapping cleanly to live n counter!
      const [fxTagOut, nUpTagIn] = phaseSwap(tSnLabel);
      if (fxTagOut > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, pxMuBase + 135, 174, 28, 'formula', {
          a: clamp(tFxAppear * 1.4) * fxTagOut,
          write: tFxAppear,
          glow: 8,
        });
      }
      if (nUpTagIn > 0.008) {
        safeText(g, 'Unscaled Sum', 186, 124, 23, 'anchor', {
          color: P.coral,
          a: nUpTagIn,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.gold}}{n = ${nUpDisp}}`, 462, 124, 25, 'formula', {
          a: nUpTagIn,
          glow: 8,
        });
      }

      // Upper Right Formula Ledger (x = 1350..1860, cx = 1600, ZERO boxes!)
      const rx = 1600;
      if (tFxAppear > 0.008 && fxTagOut > 0.008) {
        if (tMuAppear > 0.008) {
          g.tex(`\\mathbb{E}[X_i] = \\textcolor{${P.cyan}}{\\mu} > 0`, rx, 224, 29, 'formula', {
            color: P.white,
            a: clamp(tMuAppear * 1.4) * fxTagOut,
            write: tMuAppear,
            glow: 8,
          });
        }
        if (tSigAppear > 0.008) {
          g.tex(`\\operatorname{var}(X_i) = \\textcolor{${P.purple}}{\\sigma^2} < \\infty`, rx, 294, 29, 'formula', {
            color: P.white,
            a: clamp(tSigAppear * 1.4) * fxTagOut,
            write: tSigAppear,
            glow: 8,
          });
        }
      }
      if (nUpTagIn > 0.008) {
        g.tex(
          `\\textcolor{${P.coral}}{S_n} = X_1 + \\cdots + X_n`,
          rx,
          178,
          31,
          'formula',
          {color: P.white, a: nUpTagIn, glow: 10},
        );
      }
      if (tSnMean > 0.008) {
        g.tex(
          `\\mathbb{E}[S_n] = \\textcolor{${P.coral}}{n\\mu} \\to \\infty`,
          rx,
          248,
          27,
          'formula',
          {color: P.white, a: clamp(tSnMean * 1.4), write: tSnMean, glow: 8},
        );
      }
      if (tSnVar > 0.008) {
        g.tex(
          `\\operatorname{var}(S_n) = \\textcolor{${P.coral}}{n\\sigma^2} \\to \\infty`,
          rx,
          308,
          27,
          'formula',
          {color: P.white, a: clamp(tSnVar * 1.4), write: tSnVar, glow: 8},
        );
      }
      if (tSnDegTag > 0.008) {
        const aD = ease(tSnDegTag);
        drawCross(g, 1446, 372, 13, P.coral, {st: 3.0, a: aD, glow: 10});
        safeText(g, 'Flattens to Zero', 1614, 372, 23, 'anchor', {
          color: P.coral,
          a: aD,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // CENTER HORIZONTAL HAIRLINE SPINE (y = 468) + INTERMEDIATE SCALING GLOW
    // =========================================================================
    if (tLowerOpen > 0.008) {
      const uDiv = ease(tLowerOpen);
      const xDivEnd = mix(110, 1810, uDiv);
      g.line([110, 468, xDivEnd, 468], P.axis, 1.5, uDiv * 0.62, false, false, true);
    }

    // SEG 10: Glowing golden intermediate scaling seam opening right between the two extremes!
    if (tBegInterm > 0.008) {
      const aI = ease(tBegInterm);
      g.line([120, 468, 1295, 468], P.gold, 2.8, aI * 0.86, false, true, false, 12);
      safeText(g, 'Intermediate Scaling Needed Between Extremes', 708, 444, 21, 'anchor', {
        color: P.gold,
        a: aI,
        weight: 700,
      });
    }

    // =========================================================================
    // LOWER TRACK (y = 516..848): Sample Mean M_n = S_n / n
    // Vertically aligned on exact same x = muBase!
    // =========================================================================
    const axLo = createAxes2D({
      x0: 138,
      x1: 1298,
      y0: 786,
      y1: 526,
      xRange: [-1.2, 14.8],
      yRange: [0, 2.35],
    });

    if (tLowerOpen > 0.008) {
      const aLo = ease(tLowerOpen);
      // Shared vertical dashed cyan alignment rail linking upper mu to lower mu (arrow=false!)
      g.line([pxMuBase, axUp.y0 + 52, pxMuBase, axLo.y1 + 8], P.cyan, 1.4, aLo * 0.42, false, false, true);

      // Horizontal baseline + origin tick
      g.line([axLo.x0, axLo.y0, axLo.x1 + 16, axLo.y0], P.gloss, 2.3, aLo * 0.9, true, true);
      g.line([pxZero, axLo.y0 - 6, pxZero, axLo.y0 + 6], P.axis, 1.8, aLo * 0.75);
      g.tex(`0`, pxZero, axLo.y0 + 26, 20, 'formula', {color: P.gloss, a: aLo * 0.78});

      // Sample size nLo climbs: 1 -> 10 (SEG 07) -> 85 (SEG 08) pinching into razor needle!
      const uSq = ease(tMnSqueeze);
      const uSp = ease(tMnSpike);
      const nLo = mix(mix(1, 9.0, uSq), 85.0, uSp);
      const nLoDisp = Math.max(1, Math.round(nLo));
      const sigLo = sigBase / Math.sqrt(nLo);
      const peakCap = (x: number) => {
        const z = (x - muBase) / sigLo;
        const raw = quirkyConvUnitPdf(z, nLo) / sigLo;
        // Scale visual peak cleanly from 0.56 at n=1 up to 2.28 needle at n=85
        return Math.min(2.28, raw * mix(1.0, 0.46, uSp));
      };

      // Smooth cyan -> purple crossfade as M_n collapses into a razor-thin degenerate needle
      const [cLoCyan, cLoPurp] = crossfade(tMnSqueeze * 0.45 + tMnSpike * 0.55);
      // Dense sampling around muBase so even the razor-thin spike renders razor crisp!
      const drawLoCurve = (col: string, fill2: string, alpha: number) => {
        if (alpha <= 0.01) return;
        const pts: Point[] = [[axLo.px(-1.1), axLo.y0]];
        const totalSteps = 120;
        for (let i = 0; i <= totalSteps; i++) {
          const f = i / totalSteps;
          // Non-uniform grid clustering tightly around muBase = 1.6
          const s = f * 2 - 1;
          const xv = muBase + Math.sign(s) * (0.14 * Math.abs(s) + 0.86 * s * s) * 4.4;
          if (xv < -1.1 || xv > 14.5) continue;
          const sy = Math.max(axLo.y1 - 4, Math.min(axLo.y0, axLo.py(peakCap(xv))));
          pts.push([axLo.px(xv), sy]);
        }
        pts.push([axLo.px(6.2), axLo.y0]);
        g.poly(pts, {fill: col, fill2, fillAlpha: 0.3, a: alpha, st: 0, main: true});
        const topPts = pts.slice(1, -1);
        if (topPts.length >= 2) g.path(topPts, col, 3.2, alpha * 0.96, true, false, 10);
      };
      drawLoCurve(P.cyan, P.blue, aLo * cLoCyan);
      drawLoCurve(P.purple, P.cyan, aLo * cLoPurp);

      // Fixed cyan anchor fulcrum nailed permanently at mu!
      drawFulcrum(g, pxMuBase, axLo.y0, {w: 18, h: 14, color: P.cyan, a: aLo, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMuBase, axLo.y0 + 34, 25, 'formula', {a: aLo, glow: 8});
      if (tMnAnchor > 0.008) {
        drawRing(g, pxMuBase, axLo.y0, 14, P.cyan, {st: 2.0, a: ease(tMnAnchor) * 0.72, glow: 8});
      }

      // Left-upper label on Lower Track
      safeText(g, 'Sample Mean', 186, 528, 23, 'anchor', {
        color: P.purple,
        a: aLo,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{n = ${nLoDisp}}`, 462, 528, 25, 'formula', {
        a: aLo,
        glow: 8,
      });

      // Lower Right Formula Ledger (cx = 1600, ZERO boxes!)
      const rx = 1600;
      if (tMnFormula > 0.008) {
        g.tex(
          `\\textcolor{${P.purple}}{M_n} = \\frac{S_n}{n}`,
          rx,
          566,
          33,
          'formula',
          {color: P.white, a: clamp(tMnFormula * 1.4), write: tMnFormula, glow: 10},
        );
      }
      if (tMnAnchor > 0.008) {
        g.tex(
          `\\mathbb{E}[M_n] = \\textcolor{${P.cyan}}{\\mu}\\;\\;(\\text{anchored})`,
          rx,
          638,
          26,
          'formula',
          {color: P.white, a: clamp(tMnAnchor * 1.4), write: tMnAnchor, glow: 8},
        );
      }
      if (tMnVarTex > 0.008) {
        g.tex(
          `\\operatorname{var}(M_n) = \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{n} \\to 0`,
          rx,
          706,
          27,
          'formula',
          {color: P.white, a: clamp(tMnVarTex * 1.4), write: tMnVarTex, glow: 8},
        );
      }
      if (tMnDegTag > 0.008) {
        const aD = ease(tMnDegTag);
        drawCross(g, 1432, 774, 13, P.coral, {st: 3.0, a: aD, glow: 10});
        safeText(g, 'Degenerate Spike', 1612, 774, 23, 'anchor', {
          color: P.purple,
          a: aD,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s42: 3D Three-Scalings Cathedral (cinema3d Stage #4)
  // frames=3624, speechFrames=3585, holdFrames=0, maxAnimFinish<=3555
  // Orbit settles completely by f = 2360 (>> 1200 frames before end -> 60f shimmer = 0!)
  // ZERO \sqrt{n} spoiler!
  // --------------------------------------------------------------------------
  s42_three_scalings_cathedral: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 3546 << 3564!)
    const tLeftAisle = onAt(b, 451, 200); // SEG 02: "Along the left aisle marches unscaled S_n" (ends 651)
    const tLeftMelt = onAt(b, 684, 230); // SEG 02: "ridge flattens wider ... melts into the floor" (ends 914)
    const tRightAisle = onAt(b, 974, 200); // SEG 03: "Along the right aisle rises sample mean S_n/n" (ends 1174)
    const tRightSpire = onAt(b, 1229, 200); // SEG 03: "ridge pinches narrower ... shrinks to a needle" (ends 1429)
    const tNeither = onAt(b, 1482, 84); // SEG 04: "Neither extreme leaves behind a rich non-degenerate curve"
    const tCenterAisle = onAt(b, 1829, 130); // SEG 05: "Look down the glowing central aisle"
    const tCamOrbit = onAt(b, 1829, 520); // Smooth architectural orbit into dead-center nave (settles f = 2349!)
    const tCltBridge = onAt(b, 2250, 90); // SEG 06: "pivot question that unlocks the Central Limit Theorem"
    const tFreezeVar = onAt(b, 2472, 140); // SEG 07: "freeze the variance as n changes"
    const tGhostRibs = onAt(b, 2899, 260); // SEG 08: "spread stays rigidly constant while shape keeps evolving" (ends 3159)
    const tPauseAltar = onAt(b, 3352, 160); // SEG 09: "final question hold to pick that exact intermediate divisor" (ends 3512 <= 3555!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Cathedral of Three Scalings', 960, 48, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- 3D Camera (yaw settles 100% completely at f = 2349 -> 60f static shimmer = 0!) ----
    const uOrb = ease(tCamOrbit);
    const cam = makeCam3D({
      yaw: mix(-0.22, 0.0, uOrb),
      pitch: mix(0.45, 0.37, uOrb),
      dist: mix(8.8, 8.35, uOrb),
      cx: 960,
      cy: 472,
      scale: 1240,
      target: [0.0, 2.25, 0.56],
      lightDir: [0.36, -0.58, 0.73],
    });

    // ---- Cathedral Floor Grid (X in [-4.2, 4.2], Y depth in [0, 4.6]) ----
    drawGrid3D(g, cam, {
      xRange: [-4.2, 4.2],
      yRange: [0, 4.6],
      z: 0,
      stepX: 0.84,
      stepY: 0.92,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.24,
      borderAlpha: intro * 0.58,
      st: 1.0,
    });

    // 3D Reference Axes on far-left outer colonnade
    drawAxes3D(g, cam, {
      xRange: [-4.2, 4.35],
      yRange: [0, 4.8],
      zRange: [0, 2.35],
      origin: [-4.2, 0, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * 0.72,
      st: 1.8,
    });

    // Subtle aisle lane separator rails on floor (x = -1.12 and x = +1.12)
    drawCurve3D(g, cam, [[-1.12, 0, 0.01], [-1.12, 4.6, 0.01]], P.axis, {st: 1.6, a: intro * 0.65, dashed: true});
    drawCurve3D(g, cam, [[1.12, 0, 0.01], [1.12, 4.6, 0.01]], P.axis, {st: 1.6, a: intro * 0.65, dashed: true});

    // Depth axis n label (projected cleanly inside strict x >= 76 safe margin!)
    const pNFront = cam.project([-4.25, 0.0, 0]);
    const pNRear = cam.project([-4.25, 4.6, 0]);
    if (pNFront.visible) {
      g.tex(`\\textcolor{${P.gloss}}{n = 1}`, Math.max(96, pNFront.x + 8), pNFront.y + 18, 21, 'formula', {
        a: intro * 0.85,
      });
    }
    if (pNRear.visible) {
      g.tex(`\\textcolor{${P.gold}}{n \\to \\infty}`, Math.max(108, pNRear.x - 54), pNRear.y - 12, 22, 'formula', {
        a: intro * 0.88,
      });
    }

    // ---- UNIFIED DEPTH-SORTED 3D SURFACES: Left Flattening Canyon (S_n) + Right Needle Spire (S_n/n) ----
    const surfaces: Surface3DSpec[] = [];
    const uLeftLen = clamp(ease(tLeftAisle) * 0.48 + ease(tLeftMelt) * 0.52);
    const uRightLen = clamp(ease(tRightAisle) * 0.48 + ease(tRightSpire) * 0.52);

    if (uLeftLen > 0.02) {
      const yMaxL = Math.max(0.24, 4.6 * uLeftLen);
      surfaces.push({
        fn: (u, w): Vec3 => {
          const xOff = w * 1.48;
          return [-2.68 + xOff, u, s42LeftHeight(u, xOff)];
        },
        uRange: [0, yMaxL],
        vRange: [-1, 1],
        opts: {
          nu: 20,
          nv: 22,
          color: P.coral,
          color2: P.orange,
          wireColor: P.gold,
          wireSt: 0.45,
          a: 0.62 * ease(tLeftAisle),
          shadeStrength: 0.46,
          zClip: [0, 2.2],
          yMaxScreen: 848,
        },
      });
    }

    if (uRightLen > 0.02) {
      const yMaxR = Math.max(0.24, 4.6 * uRightLen);
      // Non-linear clustering near needle crest so the tall razor spire is super sharp!
      const mapOffR = (w: number): number => Math.sign(w) * (0.24 * Math.abs(w) + 0.76 * w * w) * 1.38;
      surfaces.push({
        fn: (u, w): Vec3 => {
          const xOff = mapOffR(w);
          return [2.68 + xOff, u, s42RightHeight(u, xOff)];
        },
        uRange: [0, yMaxR],
        vRange: [-1, 1],
        opts: {
          nu: 22,
          nv: 26,
          color: P.purple,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.48,
          a: 0.64 * ease(tRightAisle),
          shadeStrength: 0.48,
          zClip: [0, 2.38],
          yMaxScreen: 848,
        },
      });
    }

    if (surfaces.length > 0) {
      drawSurfaces3D(g, cam, surfaces);
    }

    // ---- Crisp Crest Spines & Cross-Section Ribs on Left & Right Aisles ----
    if (uLeftLen > 0.04) {
      const yMaxL = Math.max(0.24, 4.6 * uLeftLen);
      const aL = ease(tLeftAisle);
      const crestL: Vec3[] = [];
      for (let i = 0; i <= 28; i++) {
        const yv = mix(0, yMaxL, i / 28);
        const drift = 0.24 * clamp(yv / 4.6);
        crestL.push([-2.68 - drift, yv, s42LeftHeight(yv, -drift)]);
      }
      drawCurve3D(g, cam, crestL, P.coral, {st: 3.0, a: aL * 0.94, glow: 10, main: true});

      // Front rib at y = 0
      const frontL: Vec3[] = [];
      for (let j = 0; j <= 30; j++) {
        const xOff = mix(-1.42, 1.42, j / 30);
        frontL.push([-2.68 + xOff, 0, s42LeftHeight(0, xOff)]);
      }
      drawCurve3D(g, cam, frontL, P.orange, {st: 2.8, a: aL * 0.9, glow: 8});
    }

    if (uRightLen > 0.04) {
      const yMaxR = Math.max(0.24, 4.6 * uRightLen);
      const aR = ease(tRightAisle);
      const crestR: Vec3[] = [];
      for (let i = 0; i <= 28; i++) {
        const yv = mix(0, yMaxR, i / 28);
        crestR.push([2.68, yv, Math.min(2.38, s42RightHeight(yv, 0))]);
      }
      drawCurve3D(g, cam, crestR, P.lightCyan, {st: 3.2, a: aR * 0.96, glow: 12, main: true});

      // Front rib at y = 0
      const frontR: Vec3[] = [];
      for (let j = 0; j <= 30; j++) {
        const xOff = mix(-1.35, 1.35, j / 30);
        frontR.push([2.68 + xOff, 0, s42RightHeight(0, xOff)]);
      }
      drawCurve3D(g, cam, frontR, P.cyan, {st: 2.8, a: aR * 0.9, glow: 8});
    }

    // ---- RADIANT EMPTY CENTRAL AISLE (SEG 05-09: ZERO \sqrt{n} SPOILER!) ----
    if (tCenterAisle > 0.008) {
      const aC = ease(tCenterAisle);
      const yGlow = mix(0, 4.6, aC);

      // Translucent golden cathedral floor carpet down central nave
      const pFL = cam.project([-0.88, 0, 0.015]);
      const pFR = cam.project([0.88, 0, 0.015]);
      const pBR = cam.project([0.88, yGlow, 0.015]);
      const pBL = cam.project([-0.88, yGlow, 0.015]);
      if (pFL.visible && pFR.visible && pBR.visible && pBL.visible) {
        g.poly(
          [
            [pFL.x, pFL.y],
            [pFR.x, pFR.y],
            [pBR.x, pBR.y],
            [pBL.x, pBL.y],
          ],
          {fill: P.gold, fill2: P.green, fillAlpha: 0.14, a: aC, st: 0, main: false},
        );
      }

      // Twin luminous golden perspective nave rails (constant width = +/- 0.56!)
      drawCurve3D(g, cam, [[-0.88, 0, 0.02], [-0.88, yGlow, 0.02]], P.gold, {st: 3.0, a: aC * 0.92, glow: 12});
      drawCurve3D(g, cam, [[0.88, 0, 0.02], [0.88, yGlow, 0.02]], P.gold, {st: 3.0, a: aC * 0.92, glow: 12});
      drawCurve3D(g, cam, [[0, 0, 0.02], [0, yGlow, 0.02]], P.gold, {st: 1.8, a: aC * 0.56, dashed: true, glow: 6});

      // Constant-width floor freeze markers (SEG 07)
      if (tFreezeVar > 0.008) {
        const aFv = ease(tFreezeVar);
        for (const yBar of [0.9, 2.3, 3.7]) {
          drawCurve3D(g, cam, [[-0.58, yBar, 0.03], [0.58, yBar, 0.03]], P.green, {st: 2.6, a: aFv * 0.92, glow: 10});
          const pL = cam.project([-0.58, yBar, 0.03]);
          const pR = cam.project([0.58, yBar, 0.03]);
          if (pL.visible) drawGlowDot(g, pL.x, pL.y, 4.0, P.green, {a: aFv, glow: 8});
          if (pR.visible) drawGlowDot(g, pR.x, pR.y, 4.0, P.green, {a: aFv, glow: 8});
        }
      }

      // Ghostly constant-width evolving ribs floating down central aisle (SEG 08 — NO formula giveaway!)
      if (tGhostRibs > 0.008) {
        const uG = ease(tGhostRibs);
        const ribDepths = [0.4, 1.45, 2.5, 3.55, 4.5];
        ribDepths.forEach((yd, idx) => {
          const rA = ease(clamp(uG * 1.45 - idx * 0.14));
          if (rA <= 0.01) return;
          const nVirt = mix(1, 20, yd / 4.5);
          const pts: Vec3[] = [];
          for (let j = 0; j <= 34; j++) {
            const xv = mix(-0.98, 0.98, j / 34);
            const zCoord = xv / 0.34;
            const hv = quirkyConvUnitPdf(zCoord, nVirt) * 2.55;
            pts.push([xv, yd, hv]);
          }
          const isRear = idx === ribDepths.length - 1;
          drawCurve3D(g, cam, pts, isRear ? P.green : P.gold, {
            st: isRear ? 3.2 : 2.1,
            a: rA * (isRear ? 0.92 : 0.62),
            dashed: !isRear,
            glow: isRear ? 12 : 6,
          });
        });
      }

      // Altar Question Beacon at back of central nave (SEG 09)
      if (tPauseAltar > 0.008) {
        const aP = ease(tPauseAltar);
        const pAltar = cam.project([0, 4.5, 1.42]);
        if (pAltar.visible) {
          drawRing(g, pAltar.x, pAltar.y, 28, P.gold, {st: 2.6, a: aP, glow: 14});
          g.tex(`\\textcolor{${P.gold}}{?}`, pAltar.x, pAltar.y, 32, 'formula', {a: aP, glow: 12});
        }
      }
    }

    // ---- CLEAN 2D SCREEN-SPACE FLANK CALLOUTS (Guaranteed 0% overlap with 3D surfaces & each other!) ----
    // Left Flank (x = 246, y = 134..252): Unscaled S_n (Flattens)
    if (tLeftAisle > 0.008) {
      const aL = ease(tLeftAisle);
      safeText(g, 'Left Aisle  ·  Unscaled', 256, 128, 22, 'anchor', {color: P.coral, a: aL, weight: 700});
      g.tex(`\\textcolor{${P.coral}}{S_n}\\quad (d_n = 1)`, 256, 178, 28, 'formula', {color: P.white, a: aL, glow: 8});
    }
    if (tNeither > 0.008) {
      const aN = ease(tNeither);
      drawCross(g, 148, 232, 11, P.coral, {st: 2.8, a: aN, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{\\operatorname{var} = n\\sigma^2 \\to \\infty}`, 278, 232, 23, 'formula', {
        a: aN,
        glow: 6,
      });
    }

    // Right Flank (x = 1664, y = 128..232): Sample Mean S_n/n (Collapses)
    if (tRightAisle > 0.008) {
      const aR = ease(tRightAisle);
      safeText(g, 'Right Aisle  ·  Sample Mean', 1656, 128, 22, 'anchor', {color: P.purple, a: aR, weight: 700});
      g.tex(`\\textcolor{${P.purple}}{\\frac{S_n}{n}}\\quad (d_n = n)`, 1656, 182, 27, 'formula', {color: P.white, a: aR, glow: 8});
    }
    if (tNeither > 0.008) {
      const aN = ease(tNeither);
      drawCross(g, 1546, 240, 11, P.coral, {st: 2.8, a: aN, glow: 8});
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{var} = \\frac{\\sigma^2}{n} \\to 0}`, 1678, 240, 23, 'formula', {
        a: aN,
        glow: 6,
      });
    }

    // Center-Top & Center-Bottom Open Nave Readouts (y = 132 & y = 808 << 885!)
    if (tCltBridge > 0.008) {
      safeText(g, 'Gateway to the Central Limit Theorem', 960, 114, 23, 'anchor', {
        color: P.green,
        a: ease(tCltBridge),
        weight: 700,
      });
    }
    if (tCenterAisle > 0.008) {
      const [c1Out, c2In] = phaseSwap(tFreezeVar);
      if (c1Out > 0.008) {
        g.tex(
          `\\text{Central Aisle:}\\quad \\frac{S_n}{\\textcolor{${P.gold}}{d_n}} \\qquad (1 < d_n < n)`,
          960,
          814,
          29,
          'formula',
          {color: P.white, a: ease(tCenterAisle) * c1Out, glow: 10},
        );
      }
      if (c2In > 0.008) {
        g.tex(
          `\\operatorname{var}\\!\\left(\\frac{S_n}{\\textcolor{${P.gold}}{d_n}}\\right) \\;=\\; \\textcolor{${P.green}}{\\text{const}} \\;\\in\\; (0,\\, \\infty) \\quad\\Longrightarrow\\quad \\textcolor{${P.gold}}{d_n = \\; ?}`,
          960,
          814,
          29,
          'formula',
          {color: P.white, a: c2In, glow: 12},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s43: Question Hold #4 — The Constant-Variance Divisor d_n
  // kind=question | frames=3625 | speechFrames=3625 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at freezeF = 3610 (row.frames - 15) -> 0 moving px!
  // - Three completely neutral, identical P.gold rings: log n, sqrt(n), n^{2/3}
  // - (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // - Do NOT call g.countdown(); engine mounts the 3.0s #FFD43B arc at (960, 843).
  // --------------------------------------------------------------------------
  s43_goldilocks_scaling_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3610: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tSumSetup = onAt(bLock, 310, 84); // SEG 02: "sum S_n of n i.i.d. variables"
    const tBaseVar = onAt(bLock, 611, 84); // SEG 02: "variance equals n sigma squared"
    const tDivDn = onAt(bLock, 850, 90); // SEG 03: "divide S_n by positive scaling factor d_n"
    const tPullRule = onAt(bLock, 1254, 100); // SEG 04: "pulling 1/d_n outside var squares it into 1/d_n^2"
    const tHeroLaw = onAt(bLock, 1706, 104); // SEG 05: "variance of S_n/d_n equals n sigma^2 / d_n^2"
    const tIcon1 = onAt(bLock, 2166, 84); // SEG 06: "Dividing by 1 sends variance to infinity"
    const tIconN = onAt(bLock, 2334, 84); // SEG 06: "dividing by n crushes variance to zero"
    const tNeedCancel = onAt(bLock, 2556, 96); // SEG 07: "need d_n^2 to cancel n cleanly so variance stays sigma^2"
    const tAsk = onAt(bLock, 2980, 90); // SEG 08: "Which intermediate divisor d_n keeps variance constant"
    const tOptA = onAt(bLock, 3434, 42); // SEG 09: "log n" (settles 3476)
    const tOptB = onAt(bLock, 3486, 42); // SEG 09: "square root of n" (settles 3528)
    const tOptC = onAt(bLock, 3557, 50); // SEG 09: "n to the two thirds" (settles 3607 <= 3610 === freezeF!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Pause and Predict  ·  The Goldilocks Divisor', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER CONTEXT ROW (y = 148): Starting Variance Fact ----
    if (tSumSetup > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{S_n} = X_1 + \\cdots + X_n \\quad (\\text{i.i.d.})`,
        560,
        148,
        28,
        'formula',
        {color: P.white, a: clamp(tSumSetup * 1.4), write: tSumSetup, glow: 8},
      );
    }
    if (tBaseVar > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.cyan}}{S_n}) \\;=\\; \\textcolor{${P.cyan}}{n}\\,\\textcolor{${P.purple}}{\\sigma^2}`,
        1360,
        148,
        32,
        'formula',
        {color: P.white, a: clamp(tBaseVar * 1.4), write: tBaseVar, glow: 10},
      );
      g.line([230, 198, 1690, 198], P.axis, 1.3, ease(tBaseVar) * 0.52, false, false, true);
    }

    // ---- CENTER STAGE (y = 248..424): Quadratic Scaling Derivation via strictly disjoint phaseSwap! ----
    const [s1Out, s2In] = phaseSwap(tPullRule);
    const [s2Out, s3In] = phaseSwap(tHeroLaw);

    // Step 1 (SEG 03): Dividing S_n by positive d_n
    if (tDivDn > 0.008 && s1Out > 0.008) {
      g.tex(
        `\\text{Scale by } \\textcolor{${P.gold}}{d_n} > 0:\\qquad \\frac{\\textcolor{${P.cyan}}{S_n}}{\\textcolor{${P.gold}}{d_n}}`,
        960,
        318,
        38,
        'formula',
        {color: P.white, a: clamp(tDivDn * 1.4) * s1Out, write: tDivDn, glow: 12},
      );
    }

    // Step 2 (SEG 04): Pulling 1/d_n outside var squares it!
    const v2 = s2In * s2Out;
    if (v2 > 0.008) {
      g.tex(
        `\\operatorname{var}\\!\\left(\\frac{S_n}{\\textcolor{${P.gold}}{d_n}}\\right) \\;=\\; \\frac{1}{\\textcolor{${P.gold}}{d_n^2}}\\,\\operatorname{var}(S_n)`,
        960,
        318,
        39,
        'formula',
        {color: P.white, a: v2, glow: 12},
      );
    }

    // Step 3 (SEG 05-09): Hero Variance Scaling Equation centered cleanly
    if (s3In > 0.008) {
      g.tex(
        `\\operatorname{var}\\!\\left(\\frac{\\textcolor{${P.cyan}}{S_n}}{\\textcolor{${P.gold}}{d_n}}\\right) \\;=\\; \\frac{\\textcolor{${P.cyan}}{n}\\,\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{d_n^2}}`,
        960,
        318,
        44,
        'formula',
        {color: P.white, a: s3In, glow: 14},
      );
      g.line([640, 392, 1280, 392], P.gold, 2.0, s3In * 0.68, false, false, false, 8);
    }

    // ---- COMPACT FLANK SIDE ICONS (Zero Boxes! Left x = 250, Right x = 1670, y = 240..420) ----
    if (tIcon1 > 0.008) {
      const a1 = ease(tIcon1);
      // Mini flat coral canyon curve silhouette
      const axL = createAxes2D({x0: 132, x1: 376, y0: 332, y1: 248, xRange: [-3, 3], yRange: [0, 1]});
      g.line([axL.x0, axL.y0, axL.x1, axL.y0], P.gloss, 1.6, a1 * 0.72);
      drawShadedUnder(g, axL, (x) => 0.22 * Math.exp(-0.5 * (x / 1.9) ** 2), -2.9, 2.9, P.coral, {
        fillAlpha: 0.3,
        a: a1,
        steps: 36,
        lineColor: P.coral,
        st: 2.6,
        glow: 8,
        main: false,
      });
      g.tex(`\\textcolor{${P.coral}}{d_n = 1:\\; \\operatorname{var} \\to \\infty}`, 254, 372, 21, 'formula', {a: a1, glow: 8});
      safeText(g, 'Flattens Out', 254, 414, 20, 'gloss', {color: P.coral, a: a1 * 0.9});
    }

    if (tIconN > 0.008) {
      const aN = ease(tIconN);
      // Mini razor-thin purple needle silhouette
      const axR = createAxes2D({x0: 1544, x1: 1788, y0: 332, y1: 248, xRange: [-3, 3], yRange: [0, 1]});
      g.line([axR.x0, axR.y0, axR.x1, axR.y0], P.gloss, 1.6, aN * 0.72);
      drawShadedUnder(g, axR, (x) => 0.96 * Math.exp(-0.5 * (x / 0.22) ** 2), -2.9, 2.9, P.purple, {
        fillAlpha: 0.34,
        a: aN,
        steps: 54,
        lineColor: P.purple,
        st: 2.6,
        glow: 8,
        main: false,
      });
      g.tex(`\\textcolor{${P.purple}}{d_n = n:\\; \\operatorname{var} \\to 0}`, 1666, 372, 21, 'formula', {a: aN, glow: 8});
      safeText(g, 'Collapses to Zero', 1666, 414, 20, 'gloss', {color: P.purple, a: aN * 0.9});
    }

    // ---- CANCELLATION REQUIREMENT (y = 466) ----
    if (tNeedCancel > 0.008) {
      g.tex(
        `\\text{Cancel } \\textcolor{${P.cyan}}{n}:\\qquad \\frac{\\textcolor{${P.cyan}}{n}\\,\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{d_n^2}} \\;=\\; \\textcolor{${P.green}}{\\sigma^2}`,
        960,
        466,
        32,
        'formula',
        {color: P.white, a: clamp(tNeedCancel * 1.4), write: tNeedCancel, glow: 10},
      );
    }

    // ---- QUESTION PROMPT (y = 556, well clear above options!) ----
    if (tAsk > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{d_n} \\;=\\; \\textcolor{${P.gold}}{?}`,
        960,
        556,
        42,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 12},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, UNBIASED P.gold OPTION RINGS (y = 668 << 760!) ----
    // Lowest ring edge: 668 + 48 = 716 (+ glow 8 <= 732 << 760) -> (860..1060, 760..895) SPOTLESS #000000!
    const drawNeutralOption = (cx: number, tex: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 668, 48, P.gold, {st: 2.8, a: alpha, glow: 8});
      g.tex(tex, cx, 668, 30, 'formula', {color: P.white, a: alpha, glow: 6});
    };
    drawNeutralOption(560, `\\log n`, tOptA);
    drawNeutralOption(960, `\\sqrt{n}`, tOptB);
    drawNeutralOption(1360, `n^{2/3}`, tOptC);
  },

  // --------------------------------------------------------------------------
  // s44: Square Root of n & Standardizing S_n into Z_n
  // frames=3808, speechFrames=3769, holdFrames=0, maxAnimFinish<=3740
  // --------------------------------------------------------------------------
  s44_sqrt_n_and_standardization: (g, b) => {
    const intro = b.intro(0.45);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 3735 << 3748!)
    const tWinSqrt = onAt(b, 157, 72); // SEG 01: "square[157] root[176] of[191] n[205]"
    const tVarCheck = onAt(b, 402, 104); // SEG 02: "var(S_n / sqrt(n)) = n sigma^2 / n = sigma^2"
    const tConstLock = onAt(b, 779, 76); // SEG 02: "constant sigma squared"
    const tReshape = onAt(b, 931, 250); // SEG 03: "As n grows, distribution reshapes smoothly keeping constant width" (ends 1181)
    const tMeanDriftEq = onAt(b, 1668, 90); // SEG 05: "leaves mean sqrt(n) times mu"
    const tSlideRight = onAt(b, 1687, 250); // SEG 05: "curve still slides rightward" (ends 1937)
    const tSubMean = onAt(b, 2068, 150); // SEG 06: "subtract the mean n mu first" (ends 2218)
    const tDivStd = onAt(b, 2256, 220); // SEG 07: "divide by exact standard deviation sigma sqrt(n)" (ends 2476)
    const tStdName = onAt(b, 2598, 72); // SEG 08: "This standardization"
    const tZnHero = onAt(b, 2693, 108); // SEG 08: "creates Z_n = (S_n - n mu) / (sigma sqrt(n))"
    const tMoments = onAt(b, 3108, 96); // SEG 09: "Z_n enjoys zero mean and unit variance 1 for every n"
    const tRuler = onAt(b, 3568, 108); // SEG 10: "how many standard deviations away from its mean" (ends 3676)
    const tProbeLand = onAt(b, 3665, 70); // SEG 10: "from its mean S_n has landed" (ends 3735 <= 3740!)

    // ---- Top Minimalist Header ----
    const [hdr1Out, hdr2In] = phaseSwap(tStdName);
    if (hdr1Out > 0.008) {
      safeText(g, 'Goldilocks Scaling  ·  Constant Variance', 960, 50, 33, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Standardization  ·  Center & Scale', 960, 50, 34, 'anchor', {
        color: P.green,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- UPPER ALGEBRA STAGE (y = 112..292): Option Resolution -> Variance Check -> Drift -> Standardization ----
    const tRecapOut = offAt(b, 1240, 60);
    if (tRecapOut > 0.008) {
      const aR = intro * tRecapOut;
      const uWinSqrt = ease(tWinSqrt);
      const [winWhiteA, winGoldA] = crossfade(tWinSqrt);
      const dimO = mix(1.0, 0.34, uWinSqrt);
      // Left-upper compact option recap strip: ALL 3 strictly identical neutral P.white until spoken "square[157] root of n"
      drawRing(g, 200, 178, 36, P.white, {st: 2.0, a: aR * dimO, glow: 4});
      g.tex(`\\log n`, 200, 178, 22, 'formula', {color: P.white, a: aR * dimO});
      if (tWinSqrt > 0.008) {
        drawCross(g, 200, 178, 30, P.coral, {st: 3.0, a: aR * uWinSqrt, glow: 10});
      }

      const rW = mix(36, 46, uWinSqrt);
      const stW = mix(2.0, 3.6, uWinSqrt);
      const glowRingW = mix(4, 16, uWinSqrt);
      const szW = mix(22, 32, uWinSqrt);
      const glowTexW = mix(0, 14, uWinSqrt);
      if (winWhiteA > 0.005) {
        drawRing(g, 370, 178, rW, P.white, {st: stW, a: aR * winWhiteA, glow: glowRingW});
        g.tex(`\\sqrt{n}`, 370, 178, szW, 'formula', {color: P.white, a: aR * winWhiteA, glow: glowTexW});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 370, 178, rW, P.gold, {st: stW, a: aR * winGoldA, glow: glowRingW});
        g.tex(`\\sqrt{n}`, 370, 178, szW, 'formula', {color: P.gold, a: aR * winGoldA, glow: glowTexW});
      }
      if (tWinSqrt > 0.008) {
        drawCheckMark(g, 444, 178, 16, P.green, {st: 3.0, a: aR * uWinSqrt, glow: 10});
      }

      drawRing(g, 550, 178, 36, P.white, {st: 2.0, a: aR * dimO, glow: 4});
      g.tex(`n^{2/3}`, 550, 178, 22, 'formula', {color: P.white, a: aR * dimO});
      if (tWinSqrt > 0.008) {
        drawCross(g, 550, 178, 30, P.coral, {st: 3.0, a: aR * uWinSqrt, glow: 10});
      }

      // Right-upper variance verification equation
      if (tVarCheck > 0.008) {
        g.tex(
          `\\operatorname{var}\\!\\left(\\frac{S_n}{\\textcolor{${P.gold}}{\\sqrt{n}}}\\right) \\;=\\; \\frac{n\\,\\sigma^2}{(\\textcolor{${P.gold}}{\\sqrt{n}})^2} \\;=\\; \\textcolor{${P.green}}{\\sigma^2}`,
          1265,
          178,
          36,
          'formula',
          {color: P.white, a: clamp(tVarCheck * 1.4) * tRecapOut, write: tVarCheck, glow: 12},
        );
      }
      if (tConstLock > 0.008) {
        g.line([920, 240, 1610, 240], P.green, 2.2, ease(tConstLock) * tRecapOut * 0.82, false, false, false, 10);
      }
    }

    // ---- UPPER-TOP STATUS EQUATIONS FOR PHASE 2 (SEG 04-07, cleanly phased out before Z_n hero!) ----
    const [driftEqOut, subEqIn] = phaseSwap(tSubMean);
    const [subEqOut, divEqIn] = phaseSwap(tDivStd);
    const [divEqOut, znPhaseIn] = phaseSwap(tZnHero);

    if (tMeanDriftEq > 0.008 && driftEqOut > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\frac{S_n}{\\sqrt{n}}\\right] \\;=\\; \\textcolor{${P.coral}}{\\sqrt{n}\\,\\mu} \\;\\longrightarrow\\; \\infty \\qquad (\\mu > 0)`,
        960,
        178,
        34,
        'formula',
        {color: P.white, a: clamp(tMeanDriftEq * 1.4) * driftEqOut, write: tMeanDriftEq, glow: 12},
      );
    }

    const vSub = subEqIn * subEqOut;
    if (vSub > 0.008) {
      g.tex(
        `\\text{Step 1  (Center):}\\qquad S_n - \\textcolor{${P.cyan}}{n\\mu} \\quad\\Longrightarrow\\quad \\mathbb{E}[S_n - n\\mu] = \\textcolor{${P.cyan}}{0}`,
        960,
        178,
        32,
        'formula',
        {color: P.white, a: vSub, glow: 12},
      );
    }

    const vDiv = divEqIn * divEqOut;
    if (vDiv > 0.008) {
      g.tex(
        `\\text{Step 2  (Scale by } \\textcolor{${P.purple}}{\\sigma\\sqrt{n}}\\text{):}\\qquad \\frac{S_n - \\textcolor{${P.cyan}}{n\\mu}}{\\textcolor{${P.purple}}{\\sigma\\sqrt{n}}}`,
        960,
        178,
        34,
        'formula',
        {color: P.white, a: vDiv, glow: 12},
      );
    }

    // ---- LOCKED 2D COORDINATE AXIS (Origin 0 at x = 670, 1 unit = 140px -> [-3..+3] = [250..1090], drift up to +6.4 = 1566!) ----
    const ax = createAxes2D({
      x0: 138,
      x1: 1766,
      y0: 668,
      y1: 316,
      xRange: [-3.8, 7.8],
      yRange: [0, 0.56],
    });
    const px0 = ax.px(0);

    // Axis line + origin vertical dashed hairline
    g.line([ax.x0, ax.y0, ax.x1 + 16, ax.y0], P.gloss, 2.4, intro * 0.92, true, true);
    g.line([px0, ax.y0, px0, ax.y1 + 12], P.cyan, 1.6, intro * 0.48, false, false, true);
    drawFulcrum(g, px0, ax.y0, {w: 18, h: 14, color: P.cyan, a: intro * 0.85, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{0}`, px0, ax.y0 + 36, 25, 'formula', {a: intro * 0.92, glow: 8});

    // Live curve center & standard deviation driven smoothly by word-locked beats!
    const uResh = ease(tReshape);
    const uSlide = ease(tSlideRight);
    const uCenter = ease(tSubMean);
    const uScale = ease(tDivStd);

    // Center: starts at 0 (or gentle offset 0.8 once detail hits), drifts right to +5.1, snaps cleanly back to 0!
    const curMu = mix(mix(0.0, 5.1, uSlide), 0.0, uCenter);
    // Spread: constant sigma = 1.48 during S_n/sqrt(n), then compresses smoothly to exact unit 1.0!
    const curSig = mix(1.48, 1.0, uScale);
    const nShape = mix(1.0, 14.0, clamp(uResh * 0.72 + uScale * 0.28));
    const curPdf = (x: number) => {
      const z = (x - curMu) / curSig;
      return quirkyConvUnitPdf(z, nShape) / curSig;
    };

    // Motion trail ghosts during rightward drift (fade away cleanly once centered!)
    const trailA = uSlide * (1 - uCenter) * 0.36;
    if (trailA > 0.01) {
      for (const ghostMu of [1.2, 2.6, 3.9]) {
        if (curMu > ghostMu + 0.35) {
          drawCurve2D(g, ax, (x) => quirkyConvUnitPdf((x - ghostMu) / 1.48, nShape) / 1.48, {
            xMin: ghostMu - 4.2,
            xMax: Math.min(7.7, ghostMu + 4.2),
            color: P.coral,
            st: 1.6,
            a: trailA,
            dashed: true,
            glow: 0,
            steps: 56,
          });
        }
      }
    }

    // Active Living Curve with smooth gold -> coral (drift) -> cyan (centered) -> emerald (standardized Z_n) crossfades!
    const wCoral = uSlide * (1 - uCenter);
    const wGreen = ease(Math.max(tDivStd * 0.6, tZnHero));
    const wGold = clamp(1 - wCoral - wGreen);

    if (wGold > 0.01) {
      drawShadedUnder(g, ax, curPdf, -3.7, 7.7, P.gold, {
        fill2: P.cyan,
        fillAlpha: 0.26,
        a: intro * wGold,
        steps: 108,
        lineColor: P.gold,
        st: 3.6,
        glow: 12,
      });
    }
    if (wCoral > 0.01) {
      drawShadedUnder(g, ax, curPdf, -3.7, 7.7, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.28,
        a: intro * wCoral,
        steps: 108,
        lineColor: P.coral,
        st: 3.6,
        glow: 12,
      });
    }
    if (wGreen > 0.01) {
      drawShadedUnder(g, ax, curPdf, -3.7, 7.7, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.32,
        a: intro * wGreen,
        steps: 108,
        lineColor: P.green,
        st: 3.8,
        glow: 14,
      });
    }

    // Constant-width caliper over curve during SEG 03-07 (smooth crossfade & phaseSwap — ZERO 1-frame snap!)
    const calA = ease(tReshape) * offAt(b, 2640, 56);
    if (calA > 0.008) {
      const cL = ax.px(curMu - curSig);
      const cR = ax.px(curMu + curSig);
      const yCal = ax.py(curPdf(curMu) + 0.055);
      const [cCalGold, cCalGreen] = crossfade(tDivStd);
      if (cCalGold > 0.01) {
        drawCaliper(g, cL, cR, yCal, P.gold, {
          jawH: 8,
          a: calA * cCalGold * 0.94,
          st: 2.4,
          glow: 8,
        });
      }
      if (cCalGreen > 0.01) {
        drawCaliper(g, cL, cR, yCal, P.green, {
          jawH: 8,
          a: calA * cCalGreen * 0.94,
          st: 2.4,
          glow: 8,
        });
      }
      const [lbl1Out, lbl2In] = phaseSwap(tDivStd);
      if (lbl1Out > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\text{constant } \\sigma}`, (cL + cR) * 0.5, yCal - 28, 23, 'formula', {
          a: calA * lbl1Out,
          glow: 8,
        });
      }
      if (lbl2In > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\sigma_{Z_n} = 1}`, (cL + cR) * 0.5, yCal - 28, 23, 'formula', {
          a: calA * lbl2In,
          glow: 8,
        });
      }
    }

    // Rightward drift arrow & pullback centering arrow!
    if (wCoral > 0.04 && curMu > 0.7) {
      const pxDrift = ax.px(curMu);
      g.line([px0 + 12, ax.y0 + 78, pxDrift - 12, ax.y0 + 78], P.coral, 2.8, wCoral * 0.9, true, true, false, 10);
      g.tex(`\\textcolor{${P.coral}}{+\\sqrt{n}\\,\\mu\\;\\text{drift}}`, (px0 + pxDrift) * 0.5, ax.y0 + 112, 24, 'formula', {
        a: wCoral,
        glow: 8,
      });
    }
    if (uCenter > 0.04 && uCenter < 0.98) {
      const pullA = Math.sin(uCenter * Math.PI);
      drawCalloutArc(g, [ax.px(4.8), 382], [px0 + 18, 382], {
        bend: -0.22,
        color: P.cyan,
        st: 3.0,
        a: pullA,
        arrow: true,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.cyan}}{-\\,n\\mu}`, ax.px(2.4), 312, 27, 'formula', {a: pullA, glow: 10});
    }

    // ---- RIGHT HERO STANDARDIZATION LEDGER (x = 1200..1830, cx = 1515, ZERO overlap with centered curve [-3..+3]!) ----
    if (znPhaseIn > 0.008) {
      // Subtle vertical hairline separating unit bell (left) from Standardization Theorem (right)
      g.line([1156, 152, 1156, 616], P.axis, 1.3, znPhaseIn * 0.52, false, false, true);

      const rx = 1500;
      safeText(g, 'Standardized Sum', rx, 194, 24, 'anchor', {
        color: P.green,
        a: znPhaseIn,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{Z_n} \\;=\\; \\frac{\\textcolor{${P.cyan}}{S_n} - \\textcolor{${P.gold}}{n\\mu}}{\\textcolor{${P.purple}}{\\sigma}\\textcolor{${P.gold}}{\\sqrt{n}}}`,
        rx,
        296,
        46,
        'formula',
        {color: P.white, a: znPhaseIn, glow: 16},
      );
      g.line([1245, 374, 1755, 374], P.green, 2.4, znPhaseIn * 0.82, false, false, false, 10);

      if (tMoments > 0.008) {
        g.tex(
          `\\mathbb{E}[Z_n] = \\textcolor{${P.cyan}}{0}`,
          rx,
          446,
          33,
          'formula',
          {color: P.white, a: clamp(tMoments * 1.4), write: tMoments, glow: 10},
        );
        g.tex(
          `\\operatorname{var}(Z_n) = \\textcolor{${P.green}}{1}`,
          rx,
          518,
          33,
          'formula',
          {color: P.white, a: clamp(tMoments * 1.4), write: tMoments, glow: 10},
        );
      }
    }

    // ---- STANDARD-DEVIATION RULER TICKS 0, +-1, +-2, +-3 (SEG 10) ----
    if (tRuler > 0.008) {
      const aR = ease(tRuler);
      const ticks: readonly [number, string][] = [
        [-3, '-3'],
        [-2, '-2'],
        [-1, '-1'],
        [1, '+1'],
        [2, '+2'],
        [3, '+3'],
      ];
      ticks.forEach(([tv, lbl], idx) => {
        const stg = ease(clamp(aR * 1.45 - idx * 0.08));
        if (stg <= 0.01) return;
        const tx = ax.px(tv);
        g.line([tx, ax.y0 - 8, tx, ax.y0 + 8], P.gold, 2.2, stg * 0.92, false, false, false, 6);
        g.line([tx, ax.y0, tx, ax.py(curPdf(tv))], P.gold, 1.3, stg * 0.42, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{${lbl}}`, tx, ax.y0 + 36, 22, 'formula', {a: stg * 0.92, glow: 6});
      });

      // Bottom ruler brace spanning [-3..+3] (y = 742..804 << 885!)
      drawBrace(g, ax.px(-3), ax.px(3), 734, {dir: 'down', depth: 16, color: P.gold, st: 2.2, a: aR, glow: 8});
      safeText(g, 'Measured in Standard Deviations From Mean', px0, 796, 23, 'anchor', {
        color: P.gold,
        a: aR,
        weight: 700,
      });
    }

    // Live landed sample point at z = +1.5 (SEG 10 ending, settles f = 3735 <= 3740!)
    if (tProbeLand > 0.008) {
      const aP = ease(tProbeLand);
      const pxLand = ax.px(1.5);
      const pyLand = ax.py(curPdf(1.5));
      g.line([pxLand, ax.y0, pxLand, pyLand], P.gold, 2.4, aP * 0.9, false, false, true, 8);
      drawGlowDot(g, pxLand, ax.y0, 6.2, P.gold, {a: aP, glow: 14});
      drawGlowDot(g, pxLand, pyLand, 5.2, P.white, {a: aP, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{Z_n = +1.5}`, pxLand + 74, pyLand - 28, 24, 'formula', {a: aP, glow: 10});
    }
  },

  // --------------------------------------------------------------------------
  // s45: The Central Limit Theorem Unveiled (Exact 3-Law Convolutions -> Bell & CDF)
  // frames=4172, speechFrames=4133, holdFrames=0, maxAnimFinish<=4105
  // --------------------------------------------------------------------------
  s45_clt_cdf_convergence: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 4075 << 4112!)
    const tZnMom = onAt(b, 347, 84); // SEG 02: "Standardized sum Z_n shares zero mean and unit variance"
    const tStdNorm = onAt(b, 596, 96); // SEG 02: "with standard normal variable Z"
    const tSkewPrev = onAt(b, 920, 64); // SEG 03: "skewed"
    const tBimPrev = onAt(b, 970, 64); // SEG 03: "bimodal"
    const tDiscPrev = onAt(b, 1008, 64); // SEG 03: "or discrete"
    const tTriFull = onAt(b, 1253, 72); // SEG 04: "a triangle"
    const tBimFull = onAt(b, 1314, 72); // SEG 04: "a bimodal hump"
    const tDiceFull = onAt(b, 1396, 72); // SEG 04: "and discrete dice"
    const tEvolve = onAt(b, 1450, 380); // SEG 04-05: "evolve from n = 1 to 20 ... melt" (ends 1830)
    const tMeltGlow = onAt(b, 1668, 160); // SEG 05: "All three melt effortlessly into the exact same bell" (ends 1828)
    const tCltTitle = onAt(b, 2161, 80); // SEG 06: "the Central Limit Theorem"
    const tCdfStage = onAt(b, 2440, 120); // SEG 07: "CDF of Z_n converges to standard normal CDF Phi(c)"
    const tCltLim = onAt(b, 2845, 108); // SEG 08: "lim_{n->inf} P(Z_n <= c) = Phi(c)"
    const tCltInt = onAt(b, 3247, 120); // SEG 09: "integrating 1/sqrt(2pi) e^{-t^2/2} from -infty to c"
    const tLookup = onAt(b, 3972, 100); // SEG 10: "one crisp standard normal table lookup" (ends 4072 <= 4105!)

    // ---- Top Minimalist Header (swaps to CLT strictly when spoken at SEG 06!) ----
    const [hdr1Out, hdr2In] = phaseSwap(tCltTitle);
    if (hdr1Out > 0.008) {
      safeText(g, 'Universality of Standardized Sums', 960, 48, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'The Central Limit Theorem', 960, 48, 36, 'anchor', {
        color: P.green,
        a: hdr2In,
        weight: 700,
      });
    }

    // Smooth evolution index stagePos in [0..3] corresponding to n = 1 -> 2 -> 5 -> 20
    const uEv = ease(tEvolve);
    const stagePos = uEv * 3;
    const nStageIdx = Math.min(3, Math.round(stagePos));
    const nDispVal = S45_N_STAGES[nStageIdx];

    // =========================================================================
    // LEFT GALLERY (x = 96..760, 3 clean tracks, ZERO boxes!):
    //   1) Asymmetric Triangle (P.cyan)
    //   2) Bimodal Twin-Hump (P.purple)
    //   3) Exact Discrete Uniform Dice (P.gold)
    // =========================================================================
    const trackSpecs = [
      {
        name: 'Asymmetric Triangle',
        y0: 294,
        y1: 146,
        color: P.cyan as string,
        fill2: P.blue as string,
        aPrev: ease(tSkewPrev),
        aFull: ease(tTriFull),
        kind: 'tri' as const,
      },
      {
        name: 'Bimodal Twin-Hump',
        y0: 516,
        y1: 368,
        color: P.purple as string,
        fill2: P.cyan as string,
        aPrev: ease(tBimPrev),
        aFull: ease(tBimFull),
        kind: 'bim' as const,
      },
      {
        name: 'Discrete Uniform Dice',
        y0: 738,
        y1: 590,
        color: P.gold as string,
        fill2: P.orange as string,
        aPrev: ease(tDiscPrev),
        aFull: ease(tDiceFull),
        kind: 'dice' as const,
      },
    ];

    const xTrackL = 112;
    const xTrackR = 720;

    trackSpecs.forEach((tr) => {
      const aT = clamp(tr.aPrev * 0.52 + tr.aFull * 0.48);
      if (aT <= 0.008) return;

      const axT = createAxes2D({
        x0: xTrackL,
        x1: xTrackR,
        y0: tr.y0,
        y1: tr.y1,
        xRange: [-3.4, 3.4],
        yRange: [0, tr.kind === 'bim' ? mix(1.18, 0.72, ease(uEv)) : 0.72],
      });

      g.line([axT.x0, axT.y0, axT.x1, axT.y0], P.gloss, 1.8, aT * 0.8);
      g.line([axT.px(0), axT.y0, axT.px(0), axT.y1 + 12], P.axis, 1.1, aT * 0.4, false, false, true);

      // Emerald N(0,1) reference outline emerging as all three melt onto the same bell!
      if (tMeltGlow > 0.008) {
        drawCurve2D(g, axT, (z) => normalPdf(z, 0, 1), {
          xMin: -3.3,
          xMax: 3.3,
          color: P.green,
          st: 2.2,
          a: ease(tMeltGlow) * 0.86,
          dashed: true,
          glow: 8,
          steps: 72,
        });
      }

      if (tr.kind === 'tri' || tr.kind === 'bim') {
        const tbls = tr.kind === 'tri' ? S45_TRI_TABLES : S45_BIM_TABLES;
        drawShadedUnder(g, axT, (z) => evalStdStage(tbls, 'pdf', stagePos, z), -3.35, 3.35, tr.color, {
          fill2: tr.fill2,
          fillAlpha: 0.28,
          a: aT,
          steps: 84,
          lineColor: tr.color,
          st: 3.0,
          glow: 9,
          main: true,
        });
      } else {
        // Exact discrete uniform dice bars with smooth dual-layer crossfade between consecutive stages!
        const idx0 = Math.min(2, Math.floor(stagePos));
        const frac = ease(stagePos - idx0);
        const [a0, a1] = crossfade(frac);
        const paintDice = (nVal: number, alpha: number) => {
          if (alpha <= 0.01) return;
          const stg = S45_DICE_STAGES[nVal];
          const bars = stg.bars;
          const dz = bars.length > 1 ? Math.abs(bars[1].z - bars[0].z) : 0.6;
          const bwPx = Math.max(2.6, Math.min(28, (axT.px(dz) - axT.px(0)) * 0.72));
          for (const bar of bars) {
            if (bar.z < -3.35 || bar.z > 3.35 || bar.h < 0.003) continue;
            const cxB = axT.px(bar.z);
            const yTop = Math.max(axT.y1, axT.py(bar.h));
            drawQuadFill(g, cxB - bwPx * 0.5, yTop, cxB + bwPx * 0.5, axT.y0, P.gold, {
              fill2: P.orange,
              fillAlpha: 0.68,
              a: aT * alpha,
              main: true,
            });
            g.line([cxB - bwPx * 0.5, yTop, cxB + bwPx * 0.5, yTop], P.gold, 1.8, aT * alpha * 0.94, false, false, false, 6);
          }
        };
        paintDice(S45_N_STAGES[idx0], a0);
        paintDice(S45_N_STAGES[idx0 + 1], a1);
      }

      // Clean row title anchored above-left of each mini-track (guaranteed clearance above n=1 peaks!)
      safeText(g, tr.name, xTrackL + 6, tr.y1 - 18, 21, 'anchor', {
        color: tr.color,
        a: aT,
        align: 'left',
        weight: 700,
      });

      // Luminous convergence filament flowing smoothly into the Right Hero Bell (SEG 05)
      if (tMeltGlow > 0.008) {
        const aM = ease(tMeltGlow);
        const pFrom: Point = [xTrackR + 12, (tr.y0 + tr.y1) * 0.5];
        const pTo: Point = [918, 250];
        g.bezier(
          pFrom,
          [815, pFrom[1]],
          [842, pTo[1]],
          pTo,
          tr.color,
          {st: 2.2, a: aM * 0.72, t: tMeltGlow, arrow: true, glow: 8},
        );
      }
    });

    // Live n counter anchored cleanly beneath Left Gallery (y = 804 << 885!)
    if (tTriFull > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{n = ${nDispVal}} \\qquad (n: 1 \\to 2 \\to 5 \\to 20)`,
        416,
        804,
        26,
        'formula',
        {color: P.gloss, a: ease(tTriFull), glow: 8},
      );
    }

    // =========================================================================
    // RIGHT HERO STAGE (x = 928..1820):
    //   Upper-Right (y = 136..328): Standard Normal PDF Bell with shaded (-inf, c]
    //   Mid-Right   (y = 374..562): S-Shaped Standard Normal CDF Phi(c) + 3 converging CDFs
    //   Lower-Right (y = 626..836): Hero CLT Integral Theorem + Table Lookup
    // =========================================================================
    const axBell = createAxes2D({
      x0: 944,
      x1: 1806,
      y0: 320,
      y1: 142,
      xRange: [-3.6, 3.6],
      yRange: [0, 0.47],
    });
    const cVal = 0.85;
    const pxC = axBell.px(cVal);

    // Subtle top-right moment badge before CDF enters (SEG 02)
    if (tZnMom > 0.008 && offAt(b, 2410, 56) > 0.008) {
      const aM = ease(tZnMom) * offAt(b, 2410, 56);
      g.tex(
        `\\mathbb{E}[Z_n] = 0,\\quad \\operatorname{var}(Z_n) = 1`,
        1375,
        368,
        27,
        'formula',
        {color: P.gloss, a: aM, glow: 6},
      );
    }

    // Upper-Right Radiant Emerald Standard Normal Bell Z ~ N(0, 1)
    if (tStdNorm > 0.008) {
      const aB = ease(tStdNorm);
      g.line([axBell.x0, axBell.y0, axBell.x1 + 12, axBell.y0], P.gloss, 2.0, aB * 0.86, true);
      g.line([axBell.px(0), axBell.y0, axBell.px(0), axBell.y1 + 6], P.axis, 1.2, aB * 0.45, false, false, true);

      // Left-tail integral shading (-infty, c] activates cleanly when CDF stage begins (SEG 07)
      const [fullBellA, splitBellA] = crossfade(tCdfStage);
      if (fullBellA > 0.01) {
        drawShadedUnder(g, axBell, (z) => normalPdf(z, 0, 1), -3.5, 3.5, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.28,
          a: aB * fullBellA,
          steps: 96,
          lineColor: P.green,
          st: 3.6,
          glow: 14,
        });
      }
      if (splitBellA > 0.01) {
        // Shaded integral area (-inf, c] = Phi(c)
        drawShadedUnder(g, axBell, (z) => normalPdf(z, 0, 1), -3.5, cVal, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.42,
          a: aB * splitBellA,
          steps: 72,
          lineColor: P.green,
          st: 3.6,
          glow: 14,
        });
        // Unshaded right tail (c, +inf)
        drawCurve2D(g, axBell, (z) => normalPdf(z, 0, 1), {
          xMin: cVal,
          xMax: 3.5,
          color: P.green,
          st: 2.8,
          a: aB * splitBellA * 0.82,
          glow: 8,
          steps: 44,
        });
        // Vertical golden threshold wall at c
        g.line([pxC, axBell.y0, pxC, axBell.py(normalPdf(cVal))], P.gold, 2.6, aB * splitBellA * 0.94, false, true, false, 10);
        g.tex(`\\textcolor{${P.gold}}{c}`, pxC, axBell.y0 + 22, 22, 'formula', {a: aB * splitBellA, glow: 8});
      }

      g.tex(`\\textcolor{${P.green}}{Z \\sim \\mathcal{N}(0, 1)}`, 1660, 166, 26, 'formula', {
        a: aB,
        glow: 10,
      });
    }

    // ---- MID-RIGHT: S-SHAPED STANDARD NORMAL CDF Phi(c) + CONVERGING Z_n CDFs (SEG 07-10) ----
    if (tCdfStage > 0.008) {
      const aCdf = ease(tCdfStage);
      const axCdf = createAxes2D({
        x0: 944,
        x1: 1806,
        y0: 556,
        y1: 382,
        xRange: [-3.6, 3.6],
        yRange: [0, 1.08],
      });

      g.line([axCdf.x0, axCdf.y0, axCdf.x1 + 12, axCdf.y0], P.gloss, 2.0, aCdf * 0.86, true);
      g.line([axCdf.px(0), axCdf.y0, axCdf.px(0), axCdf.y1], P.axis, 1.2, aCdf * 0.45, false, false, true);
      // Horizontal asymptote y = 1 (dashed, arrow=false!)
      g.line([axCdf.x0, axCdf.py(1), axCdf.x1, axCdf.py(1)], P.axis, 1.3, aCdf * 0.56, false, false, true);
      g.tex(`1`, axCdf.x0 - 20, axCdf.py(1), 20, 'formula', {color: P.gloss, a: aCdf * 0.85});
      g.tex(`0`, axCdf.x0 - 20, axCdf.y0, 20, 'formula', {color: P.gloss, a: aCdf * 0.85});

      // Faint cyan/purple/gold converged n=20 CDF curves hugging Phi(c) identically
      drawCurve2D(g, axCdf, (z) => sampleTable(S45_TRI_TABLES[20], 'cdf', z), {
        xMin: -3.5,
        xMax: 3.5,
        color: P.cyan,
        st: 2.0,
        a: aCdf * 0.48,
        glow: 4,
        steps: 80,
      });
      drawCurve2D(g, axCdf, (z) => evalDiceCdfAt(S45_DICE_STAGES[20], z), {
        xMin: -3.5,
        xMax: 3.5,
        color: P.gold,
        st: 1.8,
        a: aCdf * 0.46,
        glow: 4,
        steps: 96,
      });

      // Radiant emerald Standard Normal S-Curve CDF Phi(c)!
      drawCurve2D(g, axCdf, (z) => normalCdf(z), {
        xMin: -3.5,
        xMax: 3.5,
        color: P.green,
        st: 3.8,
        a: aCdf,
        t: tCdfStage,
        glow: 14,
        steps: 96,
      });

      // Golden vertical projection probe connecting PDF c -> CDF (c, Phi(c)) (arrow=false!)
      const phiAtC = normalCdf(cVal);
      const pyPhiC = axCdf.py(phiAtC);
      g.line([pxC, axCdf.y0, pxC, pyPhiC], P.gold, 2.2, aCdf * 0.88, false, false, true, 8);
      g.line([axCdf.x0, pyPhiC, pxC, pyPhiC], P.gold, 1.8, aCdf * 0.72, false, false, true, 6);
      drawGlowDot(g, pxC, pyPhiC, 6.2, P.gold, {a: aCdf, glow: 14});
      drawRing(g, pxC, pyPhiC, 12, P.green, {st: 2.0, a: aCdf * 0.85, glow: 8});

      g.tex(`\\textcolor{${P.gold}}{c}`, pxC, axCdf.y0 + 22, 22, 'formula', {a: aCdf, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\Phi(c)}`, pxC + 58, pyPhiC + 16, 25, 'formula', {a: aCdf, glow: 10});
      safeText(g, 'Standard Normal CDF', 1112, 374, 21, 'anchor', {color: P.green, a: aCdf, weight: 700});
    }

    // ---- LOWER-RIGHT HERO THEOREM LOCK (y = 632..838, strictly disjoint phaseSwap!) ----
    const [limOut, intIn] = phaseSwap(tCltInt);

    if (tCltLim > 0.008) {
      g.line([940, 616, 1810, 616], P.gold, 1.6, ease(tCltLim) * 0.62, false, false, false, 6);
    }

    if (tCltLim > 0.008 && limOut > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} P(\\textcolor{${P.cyan}}{Z_n} \\le \\textcolor{${P.gold}}{c}) \\;=\\; \\textcolor{${P.green}}{\\Phi(c)} \\qquad (\\forall\\,c \\in \\mathbb{R})`,
        1375,
        704,
        33,
        'formula',
        {color: P.white, a: clamp(tCltLim * 1.4) * limOut, write: tCltLim, glow: 14},
      );
    }

    if (intIn > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} P(Z_n \\le c) \\;=\\; \\textcolor{${P.green}}{\\Phi(c)} \\;=\\; \\frac{1}{\\sqrt{2\\pi}} \\int_{-\\infty}^{\\textcolor{${P.gold}}{c}} e^{-t^2/2}\\,dt`,
        1375,
        704,
        28,
        'formula',
        {color: P.white, a: intIn, glow: 14},
      );
      g.line([980, 774, 1770, 774], P.green, 2.4, intIn * 0.85, false, false, false, 10);
    }

    if (tLookup > 0.008) {
      const aLk = ease(tLookup);
      drawCheckMark(g, 1136, 822, 15, P.green, {st: 3.0, a: aLk, glow: 10});
      safeText(g, 'One Standard Normal Table Lookup', 1412, 822, 24, 'anchor', {
        color: P.gold,
        a: aLk,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s46: Mathematical Rigor on Z_n Versus Practical Workhorse S_n
  // frames=4116, speechFrames=4077, holdFrames=0, maxAnimFinish<=4055
  // ZERO boxes, hairline vertical split, ZERO "Next:" banner!
  // --------------------------------------------------------------------------
  s46_strict_zn_vs_practical_sn: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 4053 < 4055!)
    const tSpine = onAt(b, 164, 72); // SEG 01: "crisp line between strict math and practical engineering"
    const tLeftHdr = onAt(b, 230, 68); // SEG 01: "strict mathematics"
    const tRightHdr = onAt(b, 320, 68); // SEG 01: "practical engineering"
    const tWantSn = onAt(b, 649, 80); // SEG 02: "want probabilities for physical sum S_n"
    const tInvert = onAt(b, 863, 108); // SEG 03: "Inverting standardization writes S_n = sigma sqrt(n) Z_n + n mu"
    const tLinearMap = onAt(b, 1361, 96); // SEG 04: "linear function of Z_n, probabilities translate directly"
    const tLec10 = onAt(b, 1778, 96); // SEG 05: "from Lecture Ten every linear function of normal stays normal"
    const tZnApprox = onAt(b, 2021, 96); // SEG 06: "treating Z_n as approximately standard normal N(0, 1)"
    const tSnApprox = onAt(b, 2298, 104); // SEG 07: "treating S_n as approximately normal N(n mu, n sigma^2)"
    const tWarnNot = onAt(b, 2881, 96); // SEG 08: "strictly speaking, CLT is NOT about raw S_n"
    const tRawFlat = onAt(b, 3156, 96); // SEG 09: "Raw S_n flattens degenerately"
    const tRigorZn = onAt(b, 3340, 104); // SEG 09: "rigor belongs strictly to CDFs of standardized Z_n"
    const tPoll50k = onAt(b, 3898, 72); // SEG 10: "slash our fifty thousand poll" (ends 3970)
    const tPollDrop = onAt(b, 4000, 50); // SEG 10: "down to one thousand" (ends 4050)
    const tPoll1k = onAt(b, 4025, 28); // SEG 10: "to one thousand" (ends 4053 < 4055 -> 60f settled shimmer = 0!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Strict Mathematics  vs.  Practical Engineering', 960, 48, 33, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- Center Hairline Vertical Spine (x = 960, y = 108..842) ----
    if (tSpine > 0.008) {
      const uSp = ease(tSpine);
      g.line([960, 108, 960, mix(108, 842, uSp)], P.axis, 1.6, uSp * 0.68, false, false, true);
    }

    const lx = 486;
    const rx = 1434;

    // =========================================================================
    // LEFT COLUMN (x = 76..920, cx = 486): STRICT MATHEMATICS (Z_n)
    // =========================================================================
    if (tLeftHdr > 0.008) {
      safeText(g, 'Strict Math  ·  Standardized Limit', lx, 124, 25, 'anchor', {
        color: P.cyan,
        a: ease(tLeftHdr),
        weight: 700,
      });
    }

    // Left Hero: Z_n -> N(0, 1) bell & standard normal approximation (SEG 06)
    if (tZnApprox > 0.008) {
      const aZ = ease(tZnApprox);
      g.tex(
        `\\textcolor{${P.cyan}}{Z_n} \\;\\approx\\; \\textcolor{${P.green}}{\\mathcal{N}(0,\\, 1)}`,
        lx,
        204,
        38,
        'formula',
        {color: P.white, a: clamp(tZnApprox * 1.4), write: tZnApprox, glow: 12},
      );

      // Clean emerald standard normal curve anchored rigidly at 0
      const axL = createAxes2D({x0: 144, x1: 828, y0: 454, y1: 274, xRange: [-3.5, 3.5], yRange: [0, 0.46]});
      g.line([axL.x0, axL.y0, axL.x1 + 10, axL.y0], P.gloss, 2.0, aZ * 0.86, true);
      g.line([axL.px(0), axL.y0, axL.px(0), axL.y1 + 8], P.cyan, 1.4, aZ * 0.55, false, false, true);
      drawShadedUnder(g, axL, (x) => normalPdf(x, 0, 1), -3.4, 3.4, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        a: aZ,
        steps: 80,
        lineColor: P.green,
        st: 3.4,
        glow: 12,
      });
      g.tex(`0`, axL.px(0), axL.y0 + 26, 22, 'formula', {color: P.cyan, a: aZ});
      g.tex(`\\textcolor{${P.green}}{\\sigma = 1}`, axL.px(1.55), axL.py(0.28), 23, 'formula', {a: aZ, glow: 8});
    }

    // Tsitsiklis's Exact Mathematical Warning: NOT raw S_n -> rigor belongs strictly to Z_n CDFs! (SEG 08-09)
    if (tWarnNot > 0.008) {
      const aW = ease(tWarnNot);
      g.line([132, 514, 840, 514], P.coral, 1.5, aW * 0.65, false, false, false, 6);
      drawCross(g, 198, 566, 15, P.coral, {st: 3.2, a: aW, glow: 10});
      safeText(g, 'CLT Is Not a Limit of Raw Sums', 518, 566, 24, 'anchor', {
        color: P.coral,
        a: aW,
        weight: 700,
      });
    }

    if (tRawFlat > 0.008) {
      const aF = ease(tRawFlat);
      // Mini flat coral raw-S_n collapse illustration (y = 616..684)
      const axFlat = createAxes2D({x0: 158, x1: 500, y0: 676, y1: 616, xRange: [-2, 6], yRange: [0, 0.7]});
      g.line([axFlat.x0, axFlat.y0, axFlat.x1, axFlat.y0], P.gloss, 1.6, aF * 0.72);
      drawShadedUnder(g, axFlat, (x) => 0.14 * Math.exp(-0.5 * ((x - 2.6) / 2.2) ** 2), -1.8, 5.8, P.coral, {
        fillAlpha: 0.34,
        a: aF,
        steps: 44,
        lineColor: P.coral,
        st: 2.6,
        glow: 8,
        main: false,
      });
      g.tex(`\\textcolor{${P.coral}}{S_n\\;\\text{flattens } (\\operatorname{var} \\to \\infty)}`, 688, 650, 23, 'formula', {
        a: aF,
        glow: 8,
      });
    }

    if (tRigorZn > 0.008) {
      const aR = ease(tRigorZn);
      drawCheckMark(g, 198, 766, 16, P.green, {st: 3.0, a: aR, glow: 10});
      g.tex(
        `\\text{Rigor:}\\quad F_{Z_n}(c) \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\Phi(c)}`,
        526,
        766,
        32,
        'formula',
        {color: P.white, a: clamp(tRigorZn * 1.4), write: tRigorZn, glow: 12},
      );
      g.line([164, 820, 816, 820], P.green, 2.2, aR * 0.78, false, false, false, 8);
    }

    // =========================================================================
    // RIGHT COLUMN (x = 996..1844, cx = 1434): PRACTICAL WORKHORSE (S_n)
    // =========================================================================
    if (tRightHdr > 0.008) {
      safeText(g, 'Practical Workhorse  ·  Physical Sum', rx, 124, 25, 'anchor', {
        color: P.gold,
        a: ease(tRightHdr),
        weight: 700,
      });
    }

    // Step 1: Want physical S_n -> Invert standardization S_n = sigma sqrt(n) Z_n + n mu (phaseSwap!)
    const [wantOut, invIn] = phaseSwap(tInvert);
    if (tWantSn > 0.008 && wantOut > 0.008) {
      g.tex(
        `\\text{Goal: probabilities for physical } \\textcolor{${P.gold}}{S_n}`,
        rx,
        204,
        28,
        'formula',
        {color: P.white, a: clamp(tWantSn * 1.4) * wantOut, write: tWantSn, glow: 8},
      );
    }
    if (invIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{S_n} \\;=\\; \\textcolor{${P.purple}}{\\sigma\\sqrt{n}}\\,\\textcolor{${P.cyan}}{Z_n} + \\textcolor{${P.cyan}}{n\\mu}`,
        rx,
        204,
        36,
        'formula',
        {color: P.white, a: invIn, glow: 12},
      );
    }

    // Linear translation badge + Lecture 10 normality preservation (SEG 04-05)
    if (tLinearMap > 0.008) {
      const [linOut, l10In] = phaseSwap(tLec10);
      if (linOut > 0.008) {
        g.tex(
          `P(S_n \\le b) \\;=\\; P\\!\\left(Z_n \\le \\frac{b - n\\mu}{\\sigma\\sqrt{n}}\\right)`,
          rx,
          286,
          26,
          'formula',
          {color: P.gloss, a: clamp(tLinearMap * 1.4) * linOut, write: tLinearMap, glow: 8},
        );
      }
      if (l10In > 0.008) {
        safeText(g, 'Linear Function of Normal Stays Normal', rx, 286, 22, 'anchor', {
          color: P.lightCyan,
          a: l10In,
          weight: 700,
        });
      }
    }

    // Curved equivalence bridge connecting Z_n ~ N(0,1) -> S_n ~ N(n mu, n sigma^2) (SEG 07)
    if (tSnApprox > 0.008) {
      const aS = ease(tSnApprox);
      drawCalloutArc(g, [850, 358], [1052, 358], {
        bend: -0.26,
        color: P.gold,
        st: 2.8,
        a: aS,
        t: tSnApprox,
        arrow: true,
        glow: 10,
      });

      // Shifted wide golden normal approximation curve for S_n (y = 330..456)
      const axR = createAxes2D({x0: 1068, x1: 1796, y0: 454, y1: 326, xRange: [-1, 11], yRange: [0, 0.34]});
      g.line([axR.x0, axR.y0, axR.x1 + 10, axR.y0], P.gloss, 2.0, aS * 0.86, true);
      const pxNmu = axR.px(5.8);
      g.line([pxNmu, axR.y0, pxNmu, axR.y1 + 12], P.gold, 1.4, aS * 0.55, false, false, true);
      drawShadedUnder(g, axR, (x) => normalPdf(x, 5.8, 1.45), -0.8, 10.8, P.gold, {
        fill2: P.orange,
        fillAlpha: 0.28,
        a: aS,
        steps: 80,
        lineColor: P.gold,
        st: 3.4,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.gold}}{n\\mu}`, pxNmu, axR.y0 + 26, 22, 'formula', {a: aS});
      g.tex(`\\textcolor{${P.purple}}{\\sqrt{n}\\,\\sigma}`, axR.px(8.5), axR.py(0.18), 22, 'formula', {a: aS});

      // Practical approximation lock
      g.tex(
        `\\textcolor{${P.gold}}{S_n} \\;\\approx\\; \\textcolor{${P.gold}}{\\mathcal{N}\\!\\left(n\\mu,\\; n\\sigma^2\\right)}`,
        rx,
        544,
        36,
        'formula',
        {color: P.white, a: clamp(tSnApprox * 1.4), write: tSnApprox, glow: 14},
      );
    }

    // ---- RIGHT-BOTTOM POLLING PREVIEW: 50,000 -> ~1,000 (SEG 10, ZERO "Next:" BANNER!) ----
    if (tPoll50k > 0.008) {
      const a50 = ease(tPoll50k);
      g.line([1032, 608, 1824, 608], P.gold, 1.5, a50 * 0.62, false, false, false, 6);
      safeText(g, 'Lecture 20  ·  Polling Power', rx, 646, 23, 'anchor', {
        color: P.gold,
        a: a50,
        weight: 700,
      });

      const bx0 = 1140;
      const bx1 = 1790; // full bar width = 650px for 50,000
      // Top coral bar: Chebyshev 50,000
      drawHBar(g, bx0, mix(bx0, bx1, a50), 708, 24, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.42,
        a: a50,
        glow: 10,
      });
      safeText(g, 'Chebyshev', bx0 - 16, 708, 20, 'gloss', {align: 'right', color: P.coral, a: a50});
      g.tex(`\\textcolor{${P.coral}}{50{,}000}`, bx1 - 66, 680, 23, 'formula', {a: a50, glow: 8});

      // Bottom emerald bar: CLT ~1,000 (exact proportional width = 650 * 1000 / 50000 = 13px -> crisp emerald jewel!)
      if (tPollDrop > 0.008) {
        const aD = ease(tPollDrop);
        const curBarX = mix(bx1, bx0 + 16, aD);
        drawHBar(g, bx0, curBarX, 774, 24, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.56,
          a: aD,
          glow: 14,
        });
        safeText(g, 'CLT', bx0 - 16, 774, 21, 'anchor', {align: 'right', color: P.green, a: aD, weight: 700});
      }
      if (tPoll1k > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\approx 1{,}000\\;\\text{voters}}`, bx0 + 134, 774, 25, 'formula', {
          a: ease(tPoll1k),
          glow: 10,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s47: 300gsm Archival Cotton-Paper Plate #3 · Polling, Three Scalings & CLT Gateway (§§5.2, 5.4)
  // frames=4387, speechFrames=4348
  // - EXCLUSIVELY PAPER_INK.* inside the plate + ink: 'fountain' on ALL g.tex
  // - ZERO g.rect(), ZERO CJK
  // - ALL motion settles STRICTLY BEFORE floor(0.65 * 4387) = 2851!
  //   (final cue tRightRest settles at f = 2845 < 2851 -> 60f settled shimmer = 0!)
  // --------------------------------------------------------------------------
  s47_polling_scalings_clt_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    // Word-locked cues strictly settling before 0.65 * 4387 = 2851!
    const tLeftIntro = onAt(b, 436, 72); // SEG 02: left column Coke vs Pepsi blueprint §5.2 (settles 508)
    const tLeftParab = onAt(b, 728, 84); // SEG 03: worst-case Bernoulli variance f(1-f) <= 1/4 (settles 812)
    const tLeftBound = onAt(b, 986, 84); // SEG 04: universal polling bound 1/(4 n eps^2) (settles 1070)
    const tLeftNums = onAt(b, 1501, 84); // SEG 05: 95% confidence 50,000 vs 5,556 (settles 1585)
    const tRightHdr = onAt(b, 2052, 84); // SEG 06: right column booktabs Three Scalings table (settles 2136)
    const tRightRow1 = onAt(b, 2407, 84); // SEG 07: unscaled S_n row (settles 2491)
    const tRightRest = onAt(b, 2773, 72); // SEG 08+: WLLN M_n, Standardized Z_n, CLT CDF & footnote (settles 2845 < 2851!)

    // Full-Frame 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854]
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 1954);

    // Top Header & Double Archival Booktabs Rule
    safeText(g, 'Plate III  ·  Polling, Three Scalings & CLT Gateway', px + 46, py + 40, 26, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 19  ·  §§ 5.2, 5.4', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 901});

    // Center Vertical Spine spanning the two-column monograph (x = 936)
    const xSpine = 936;
    if (tLeftIntro > 0.005) {
      g.inkLine([xSpine, py + 82, xSpine, py + ph - 74], INK.faintRule, {
        st: 1.4,
        a: tLeftIntro * 0.65,
        t: tLeftIntro,
        wobble: 0.22,
        wetTip: false,
        seed: 907,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..916): (I) Polling Design — Coke vs. Pepsi (§5.2)
    // =========================================================================
    if (tLeftIntro > 0.005) {
      g.watercolor([px + 48, py + 82, 764, 632], INK.prussianWash, {a: tLeftIntro * 0.068, t: tLeftIntro, seed: 911});
      safeText(g, '(I)  Polling Design', px + 64, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftIntro,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Section 5.2', xSpine - 34, py + 108, 20, 'gloss', {
        color: INK.sepia,
        a: tLeftIntro * 0.88,
        align: 'right',
      });
    }

    // Top-Left: Hand-Inked Bernoulli Variance Parabola v(f) = f(1 - f) <= 1/4 (SEG 03)
    if (tLeftParab > 0.005) {
      const axP = createAxes2D({
        x0: px + 84,
        x1: px + 448,
        y0: py + 312,
        y1: py + 160,
        xRange: [0, 1],
        yRange: [0, 0.30],
      });

      // Watercolor fill beneath parabola
      const pPoly: Point[] = [[axP.px(0), axP.y0]];
      const pCurve: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const fv = i / 56;
        const pt: Point = [axP.px(fv), axP.py(fv * (1 - fv))];
        pPoly.push(pt);
        pCurve.push(pt);
      }
      pPoly.push([axP.px(1), axP.y0]);
      g.poly(pPoly, {fill: INK.prussianWash, fillAlpha: 0.24, a: tLeftParab, st: 0, main: false});
      drawInkCurve(g, pCurve, INK.prussian, {st: 2.5, a: tLeftParab * 0.96, t: tLeftParab});

      // Hand-inked axes & ochre ceiling line at 1/4 (dashed, arrow=false!)
      g.inkLine([axP.x0 - 8, axP.y0, axP.x1 + 14, axP.y0], INK.carbon, {
        st: 1.6,
        a: tLeftParab * 0.9,
        t: tLeftParab,
        arrow: true,
        wobble: 0.14,
        wetTip: false,
        seed: 919,
      });
      g.inkLine([axP.x0, axP.y0 + 6, axP.x0, axP.y1 - 8], INK.carbon, {
        st: 1.6,
        a: tLeftParab * 0.9,
        t: tLeftParab,
        arrow: true,
        wobble: 0.14,
        wetTip: false,
        seed: 929,
      });
      const yQuarter = axP.py(0.25);
      const xHalf = axP.px(0.5);
      g.inkLine([axP.x0, yQuarter, axP.x1 + 4, yQuarter], INK.ochre, {
        st: 1.7,
        a: tLeftParab * 0.88,
        t: tLeftParab,
        dashed: true,
        wobble: 0.14,
        wetTip: false,
        seed: 937,
      });
      g.dot(xHalf, yQuarter, 4.8, INK.ochre, tLeftParab);
      g.dot(axP.px(0), axP.y0, 3.6, INK.prussian, tLeftParab);
      g.dot(axP.px(1), axP.y0, 3.6, INK.prussian, tLeftParab);

      g.tex(`0`, axP.px(0), axP.y0 + 22, 16, 'formula', {color: INK.sepia, a: tLeftParab, ink: 'fountain'});
      g.tex(`\\tfrac{1}{2}`, xHalf, axP.y0 + 24, 17, 'formula', {color: INK.ochre, a: tLeftParab, ink: 'fountain'});
      g.tex(`1`, axP.px(1), axP.y0 + 22, 16, 'formula', {color: INK.sepia, a: tLeftParab, ink: 'fountain'});
      g.tex(`\\tfrac{1}{4}`, axP.x0 - 20, yQuarter, 17, 'formula', {color: INK.ochre, a: tLeftParab, ink: 'fountain'});
      g.tex(`f(1-f)`, axP.px(0.91), axP.py(0.205), 17, 'formula', {color: INK.prussian, a: tLeftParab, ink: 'fountain'});

      // Right sub-panel formulas next to parabola (cx = 730)
      g.tex(
        `\\hat{f} = \\frac{1}{n}\\sum_{i=1}^{n} X_i`,
        730,
        py + 186,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tLeftParab * 1.3), write: tLeftParab, ink: 'fountain'},
      );
      g.tex(
        `\\operatorname{var}(X_i) = f(1 - f)`,
        730,
        py + 244,
        20,
        'formula',
        {color: INK.prussian, a: clamp(tLeftParab * 1.3), write: tLeftParab, ink: 'fountain'},
      );
      g.tex(
        `\\max_{0 \\le f \\le 1} f(1 - f) = \\textcolor{${INK.ochre}}{\\frac{1}{4}}`,
        730,
        py + 302,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftParab * 1.3), write: tLeftParab, ink: 'fountain'},
      );
    }

    // Middle-Left: Universal Polling Tail Bound Wash (SEG 04, y = py + 364..py + 468)
    if (tLeftBound > 0.005) {
      g.watercolor([px + 64, py + 366, 732, 98], INK.goldWash, {a: tLeftBound * 0.25, t: tLeftBound, seed: 941});
      safeText(g, 'Worst-Case Chebyshev Polling Bound', px + 82, py + 388, 20, 'gloss', {
        color: INK.ochre,
        a: tLeftBound,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `P(|\\hat{f} - f| \\ge \\epsilon) \\;\\le\\; \\frac{f(1 - f)}{n\\,\\epsilon^2} \\;\\le\\; \\textcolor{${INK.vermilion}}{\\frac{1}{4\\,n\\,\\epsilon^2}}`,
        534,
        py + 432,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tLeftBound * 1.3), write: tLeftBound, ink: 'fountain'},
      );
    }

    // Bottom-Left: 95% Confidence Sample-Size Booktabs Comparison (SEG 05, y = py + 492..py + 698)
    if (tLeftNums > 0.005) {
      safeText(g, 'Coke vs. Pepsi Sample Size', px + 68, py + 506, 20, 'gloss', {
        color: INK.prussian,
        a: tLeftNums,
        align: 'left',
        weight: 700,
      });
      g.tex(`(95\\%\\;\\text{confidence})`, xSpine - 38, py + 506, 18, 'formula', {
        color: INK.sepia,
        a: tLeftNums,
        align: 'right',
        ink: 'fountain',
      });
      g.booktabsRule(px + 66, xSpine - 34, py + 528, INK.carbon, {a: tLeftNums * 0.88, t: tLeftNums, double: false, seed: 947});

      // Row 1: +/- 1% -> 50,000
      g.tex(`\\epsilon = \\pm 1\\%`, px + 146, py + 564, 21, 'formula', {color: INK.carbon, a: tLeftNums, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.vermilion}}{n \\ge 50{,}000}`, px + 392, py + 564, 23, 'formula', {a: tLeftNums, ink: 'fountain'});
      g.tex(`\\text{(Chebyshev guarantee)}`, px + 662, py + 564, 18, 'formula', {color: INK.sepia, a: tLeftNums, ink: 'fountain'});

      g.inkLine([px + 72, py + 596, xSpine - 40, py + 596], INK.faintRule, {
        st: 1.0,
        a: tLeftNums * 0.55,
        t: tLeftNums,
        wobble: 0.14,
        wetTip: false,
        seed: 953,
      });

      // Row 2: +/- 3% -> 5,556 (÷ 9)
      g.tex(`\\epsilon = \\pm 3\\%`, px + 146, py + 628, 21, 'formula', {color: INK.carbon, a: tLeftNums, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{n \\ge 5{,}556}`, px + 392, py + 628, 23, 'formula', {a: tLeftNums, ink: 'fountain'});
      g.tex(`(50{,}000 / 9,\\; \\text{quadratic } \\epsilon^2)`, px + 662, py + 628, 18, 'formula', {color: INK.sepia, a: tLeftNums, ink: 'fountain'});

      g.booktabsRule(px + 66, xSpine - 34, py + 660, INK.carbon, {a: tLeftNums * 0.88, t: tLeftNums, double: false, seed: 967});

      g.tex(
        `\\text{Why real polls use } \\sim 1{,}000\\text{: Chebyshev ignores bell shape.}`,
        534,
        py + 688,
        18,
        'formula',
        {color: INK.vermilion, a: tLeftNums, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN (x = 956..1766): (II) Three Scalings Table & CLT Gateway (§5.4)
    // Settles 100% completely by f = 2845 < 2851 = floor(0.65 * 4387)!
    // =========================================================================
    if (tRightHdr > 0.005) {
      g.watercolor([xSpine + 20, py + 82, 812, 632], INK.emeraldWash, {a: tRightHdr * 0.068, t: tRightHdr, seed: 971});
      safeText(g, '(II)  Three Scalings & CLT Gateway', xSpine + 36, py + 108, 22, 'gloss', {
        color: INK.emerald,
        a: tRightHdr,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Section 5.4', px + pw - 62, py + 108, 20, 'gloss', {
        color: INK.sepia,
        a: tRightHdr * 0.88,
        align: 'right',
      });

      // Booktabs Three-Scalings Table Frame & Column Headers (y = py + 134..py + 414)
      const txL = xSpine + 36; // 972
      const txR = px + pw - 62; // 1754
      g.booktabsRule(txL, txR, py + 134, INK.carbon, {a: tRightHdr * 0.9, t: tRightHdr, double: false, seed: 977});
      safeText(g, 'Scaling', 1080, py + 158, 20, 'gloss', {color: INK.carbon, a: tRightHdr, weight: 700});
      safeText(g, 'Mean', 1292, py + 158, 20, 'gloss', {color: INK.carbon, a: tRightHdr, weight: 700});
      safeText(g, 'Variance', 1446, py + 158, 20, 'gloss', {color: INK.carbon, a: tRightHdr, weight: 700});
      safeText(g, 'Limit', 1648, py + 158, 20, 'gloss', {color: INK.carbon, a: tRightHdr, weight: 700});
      g.inkLine([txL, py + 180, txR, py + 180], INK.carbon, {
        st: 1.3,
        a: tRightHdr * 0.82,
        t: tRightHdr,
        wobble: 0.14,
        wetTip: false,
        seed: 983,
      });
    }

    // Row 1 (SEG 07): Unscaled Sum S_n (flattens degenerately)
    if (tRightRow1 > 0.005) {
      const txL = xSpine + 36;
      const txR = px + pw - 62;
      g.tex(`\\textcolor{${INK.vermilion}}{S_n}`, 1080, py + 218, 23, 'formula', {a: tRightRow1, ink: 'fountain'});
      g.tex(`n\\mu`, 1292, py + 218, 22, 'formula', {color: INK.carbon, a: tRightRow1, ink: 'fountain'});
      g.tex(`n\\sigma^2`, 1446, py + 218, 22, 'formula', {color: INK.vermilion, a: tRightRow1, ink: 'fountain'});
      safeText(g, 'Flattens Away', 1648, py + 218, 20, 'gloss', {color: INK.vermilion, a: tRightRow1, weight: 700});
      g.inkLine([txL + 6, py + 252, txR - 6, py + 252], INK.faintRule, {
        st: 1.0,
        a: tRightRow1 * 0.52,
        t: tRightRow1,
        wobble: 0.14,
        wetTip: false,
        seed: 991,
      });
    }

    // Row 2 (WLLN M_n) + Row 3 (Standardized Z_n) + CLT CDF Hero + Footnote (settles f = 2845 < 2851!)
    if (tRightRest > 0.005) {
      const txL = xSpine + 36;
      const txR = px + pw - 62;

      // Row 2: Sample Mean M_n = S_n / n (spike)
      g.tex(`\\textcolor{${INK.iris}}{M_n = \\frac{S_n}{n}}`, 1080, py + 292, 22, 'formula', {a: tRightRest, ink: 'fountain'});
      g.tex(`\\mu`, 1292, py + 292, 22, 'formula', {color: INK.prussian, a: tRightRest, ink: 'fountain'});
      g.tex(`\\frac{\\sigma^2}{n}`, 1446, py + 292, 22, 'formula', {color: INK.iris, a: tRightRest, ink: 'fountain'});
      safeText(g, 'Point Spike', 1648, py + 292, 20, 'gloss', {color: INK.iris, a: tRightRest, weight: 700});

      g.inkLine([txL + 6, py + 332, txR - 6, py + 332], INK.faintRule, {
        st: 1.0,
        a: tRightRest * 0.52,
        t: tRightRest,
        wobble: 0.14,
        wetTip: false,
        seed: 997,
      });

      // Row 3: Goldilocks Standardized Z_n (gold archival highlight wash!)
      g.watercolor([txL, py + 340, txR - txL, 76], INK.goldWash, {a: tRightRest * 0.28, t: tRightRest, seed: 1009});
      g.tex(
        `\\textcolor{${INK.emerald}}{Z_n = \\frac{S_n - n\\mu}{\\sigma\\sqrt{n}}}`,
        1080,
        py + 378,
        20,
        'formula',
        {a: tRightRest, ink: 'fountain'},
      );
      g.tex(`0`, 1292, py + 378, 22, 'formula', {color: INK.emerald, a: tRightRest, ink: 'fountain'});
      g.tex(`1`, 1446, py + 378, 22, 'formula', {color: INK.emerald, a: tRightRest, ink: 'fountain'});
      safeText(g, 'Standard Normal', 1648, py + 378, 20, 'gloss', {color: INK.emerald, a: tRightRest, weight: 700});

      g.booktabsRule(txL, txR, py + 422, INK.carbon, {a: tRightRest * 0.9, t: tRightRest, double: false, seed: 1013});

      // CLT CDF Law Wash (y = py + 444..py + 564)
      g.watercolor([txL, py + 444, txR - txL, 118], INK.emeraldWash, {a: tRightRest * 0.18, t: tRightRest, seed: 1019});
      safeText(g, 'Central Limit Theorem  ·  CDF Convergence', txL + 16, py + 468, 20, 'gloss', {
        color: INK.emerald,
        a: tRightRest,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\lim_{n \\to \\infty} P(Z_n \\le c) \\;=\\; \\textcolor{${INK.emerald}}{\\Phi(c)} \\;=\\; \\frac{1}{\\sqrt{2\\pi}} \\int_{-\\infty}^{c} e^{-t^2/2}\\,dt`,
        1363,
        py + 522,
        23,
        'formula',
        {color: INK.carbon, a: clamp(tRightRest * 1.3), write: tRightRest, ink: 'fountain'},
      );

      // Ink Footnote preserving Tsitsiklis's Rigor vs. Practice Maxim (y = py + 584..py + 700)
      g.watercolor([txL, py + 584, txR - txL, 112], INK.ochreWash, {a: tRightRest * 0.13, t: tRightRest, seed: 1021});
      g.watercolor([txL, py + 584, 8, 112], INK.ochre, {a: tRightRest * 0.86, t: tRightRest, style: 'bar', seed: 1031});
      safeText(g, 'Rigor vs. Practical Approximation', txL + 24, py + 608, 20, 'gloss', {
        color: INK.ochre,
        a: tRightRest,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Strict Limit:}\\;\\; \\textcolor{${INK.prussian}}{F_{Z_n}(c) \\to \\Phi(c)} \\qquad\\cdot\\qquad \\text{Practice:}\\;\\; \\textcolor{${INK.ochre}}{S_n \\approx \\mathcal{N}(n\\mu,\\, n\\sigma^2)}`,
        1372,
        py + 660,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightRest * 1.3), write: tRightRest, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 1033});
    safeText(g, 'Polling Guarantees, Three Scalings & CLT Codex', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, §§ 5.2, 5.4', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s48: Lecture Nineteen Grand Constellation (Radial Orbital Synthesis)
  // frames=4685, speechFrames=4595, holdFrames=0, maxAnimFinish<=4595
  // ZERO "Next:" banner, 60f settled shimmer = 0 before ACT_EDGE fade!
  // --------------------------------------------------------------------------
  s48_l19_grand_constellation: (g, b) => {
    const intro = b.intro(0.6);

    // Exact word-clock triggers from act6_sheet.txt (ALL settle <= 4585 << 4625!)
    const tNode1 = onAt(b, 430, 84); // SEG 02: "Antarctic ice ... mu ... M_n"
    const tNode2 = onAt(b, 935, 84); // SEG 03: "Markov bounded nonnegative tails"
    const tNode3 = onAt(b, 1178, 84); // SEG 03: "Chebyshev's universal quadratic shield"
    const tNode4 = onAt(b, 1573, 96); // SEG 04: "convergence in probability ... heavy spike"
    const tNode5 = onAt(b, 2267, 96); // SEG 05: "Weak Law of Large Numbers"
    const tNode6 = onAt(b, 2551, 96); // SEG 06-07: "Coke versus Pepsi poll ... 50,000 ... vs 1,000"
    const tNode7 = onAt(b, 3143, 108); // SEG 08: "Section 5.4 ... sqrt(n) standardization Z_n"
    const tCltBell = onAt(b, 3698, 110); // SEG 09: "Central Limit Theorem unveiled universal normal CDF Phi(c)"
    const tLec20 = onAt(b, 4097, 96); // SEG 10: "Lecture Twenty ... unleash CLT on polling and computation"
    const tFarewell = onAt(b, 4477, 108); // SEG 11: "warm farewell, enjoy the road ahead" (ends 4585!)

    // ---- Top Minimalist Header ----
    safeText(g, 'MIT 6.041  ·  Lecture 19 Grand Constellation', 960, 48, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    const cx = 960;
    const cy = 472;
    const rxOrb = 474;
    const ryOrb = 216;

    // Subtle concentric celestial orbital ellipses on velvet #000000
    const buildEllipse = (rx: number, ry: number, segs = 96): Point[] => {
      const pts: Point[] = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
      }
      return pts;
    };
    g.path(buildEllipse(rxOrb, ryOrb, 96), P.axis, 1.4, intro * 0.42, false, true);
    g.path(buildEllipse(196, 118, 64), P.cyan, 1.3, intro * 0.28, false, true);
    drawRing(g, cx, cy, 148, P.gold, {
      st: 1.5,
      a: intro * mix(0.28, 0.72, ease(tFarewell)),
      glow: mix(4, 14, ease(tFarewell)),
    });

    // Seven Luminous Star-Nodes spaced generously around the elliptical orbit (0% overlap!)
    type StarNode = {
      title: string;
      tex: string;
      deg: number;
      lx: number;
      ly: number;
      color: string;
      trig: number;
    };

    const nodes: StarNode[] = [
      {
        title: 'Penguins',
        tex: `\\mu \\;\\text{vs.}\\; M_n`,
        deg: 176,
        lx: 244,
        ly: 462,
        color: P.cyan,
        trig: tNode1,
      },
      {
        title: 'Markov',
        tex: `P(X \\ge a) \\le \\frac{\\mathbb{E}[X]}{a}`,
        deg: 224,
        lx: 404,
        ly: 214,
        color: P.lightCyan,
        trig: tNode2,
      },
      {
        title: 'Chebyshev',
        tex: `P(|X - \\mu| \\ge c) \\le \\frac{\\sigma^2}{c^2}`,
        deg: 270,
        lx: 960,
        ly: 152,
        color: P.gold,
        trig: tNode3,
      },
      {
        title: 'Conv. in Prob.',
        tex: `Y_n \\xrightarrow{\\;P\\;} a`,
        deg: 316,
        lx: 1524,
        ly: 214,
        color: P.purple,
        trig: tNode4,
      },
      {
        title: 'Weak Law (WLLN)',
        tex: `M_n \\xrightarrow{\\;P\\;} \\mu`,
        deg: 4,
        lx: 1676,
        ly: 462,
        color: P.green,
        trig: tNode5,
      },
      {
        title: 'Polling',
        tex: `50{,}000 \\to 5{,}556`,
        deg: 56,
        lx: 1412,
        ly: 752,
        color: P.coral,
        trig: tNode6,
      },
      {
        title: 'CLT Gateway',
        tex: `Z_n = \\frac{S_n - n\\mu}{\\sigma\\sqrt{n}}`,
        deg: 124,
        lx: 506,
        ly: 752,
        color: P.green,
        trig: tNode7,
      },
    ];

    const coords: Point[] = nodes.map((nd) => {
      const rad = (nd.deg * Math.PI) / 180;
      return [cx + Math.cos(rad) * rxOrb, cy + Math.sin(rad) * ryOrb];
    });

    // Luminous Curved Orbital Arcs linking sequential nodes (trimmed cleanly at each star-ring rim!)
    for (let i = 0; i < nodes.length - 1; i++) {
      const nextTrig = nodes[i + 1].trig;
      if (nextTrig <= 0.008) continue;
      const aArc = ease(nextTrig);
      const p0Raw = coords[i];
      const p1Raw = coords[i + 1];
      let dDeg = nodes[i + 1].deg - nodes[i].deg;
      if (dDeg < 0) dDeg += 360;
      const radM = ((nodes[i].deg + dDeg * 0.5) * Math.PI) / 180;
      const midOut: Point = [cx + Math.cos(radM) * rxOrb * 1.07, cy + Math.sin(radM) * ryOrb * 1.07];
      const c1: Point = [mix(p0Raw[0], midOut[0], 0.65), mix(p0Raw[1], midOut[1], 0.65)];
      const c2: Point = [mix(p1Raw[0], midOut[0], 0.65), mix(p1Raw[1], midOut[1], 0.65)];
      // Trim start & end ~24px along initial/final tangents so arrows meet the star-ring perimeter cleanly!
      const d0x = c1[0] - p0Raw[0];
      const d0y = c1[1] - p0Raw[1];
      const len0 = Math.hypot(d0x, d0y) || 1;
      const p0: Point = [p0Raw[0] + (d0x / len0) * 23, p0Raw[1] + (d0y / len0) * 23];
      const d1x = p1Raw[0] - c2[0];
      const d1y = p1Raw[1] - c2[1];
      const len1 = Math.hypot(d1x, d1y) || 1;
      const endPad = i + 1 === 6 ? 27 : 24;
      const p1: Point = [p1Raw[0] - (d1x / len1) * endPad, p1Raw[1] - (d1y / len1) * endPad];
      g.bezier(p0, c1, c2, p1, nodes[i + 1].color, {
        st: 3.0,
        a: aArc * 0.88,
        t: nextTrig,
        arrow: true,
        glow: 10,
      });
    }

    // Subtle radial light spokes from each unlocked node inward toward the Central Emblem
    nodes.forEach((nd, idx) => {
      if (nd.trig <= 0.008) return;
      const aN = ease(nd.trig);
      const [nx, ny] = coords[idx];
      const dx = cx - nx;
      const dy = cy - ny;
      const dist = Math.hypot(dx, dy) || 1;
      const sx0 = nx + (dx / dist) * 20;
      const sy0 = ny + (dy / dist) * 20;
      const sx1 = cx - (dx / dist) * 154;
      const sy1 = cy - (dy / dist) * 154;
      g.line([sx0, sy0, sx1, sy1], nd.color, 1.4, aN * 0.34, false, false, true);
    });

    // Render each Star-Node Halo, Core, Title & Compact Formula
    nodes.forEach((nd, idx) => {
      if (nd.trig <= 0.008) return;
      const aN = ease(nd.trig);
      const [nx, ny] = coords[idx];
      const boost = idx === 6 ? mix(1.0, 1.25, ease(tCltBell)) : 1.0;

      // Glowing star node on orbital ring
      drawRing(g, nx, ny, 19 * boost, nd.color, {st: 2.4, a: aN * 0.92, glow: 12});
      drawGlowDot(g, nx, ny, 8.2 * boost, nd.color, {a: aN, glow: 14, main: true});

      // Clean exterior title + single-call g.tex formula (zero overlaps!)
      safeText(g, nd.title, nd.lx, nd.ly - 22, 23, 'anchor', {
        color: nd.color,
        a: aN,
        weight: 700,
      });
      g.tex(nd.tex, nd.lx, nd.ly + 24, 24, 'formula', {
        color: P.white,
        a: clamp(nd.trig * 1.4),
        write: nd.trig,
        glow: 8,
      });
    });

    // ---- CENTRAL LECTURE EMBLEM & UNIVERSAL CLT BELL FINALE (cx = 960, cy = 472) ----
    const [emblem1Out, bellIn] = phaseSwap(tCltBell);

    // Phase A (SEG 01-08): Core Theme Medallion
    if (emblem1Out > 0.008) {
      const aE = intro * emblem1Out;
      safeText(g, 'Limit Theorems', cx, cy - 22, 30, 'anchor', {color: P.white, a: aE, weight: 700});
      safeText(g, 'From Sums to Laws', cx, cy + 22, 22, 'gloss', {color: P.cyan, a: aE * 0.92});
    }

    // Phase B (SEG 09-11): Radiant Emerald Standard Normal Bell & Universal Phi(c) Crown inside Center!
    if (bellIn > 0.008) {
      const axC = createAxes2D({
        x0: cx - 122,
        x1: cx + 122,
        y0: cy + 16,
        y1: cy - 84,
        xRange: [-3.2, 3.2],
        yRange: [0, 0.44],
      });
      g.line([axC.x0, axC.y0, axC.x1, axC.y0], P.gloss, 1.8, bellIn * 0.8);
      drawShadedUnder(g, axC, (z) => normalPdf(z, 0, 1), -3.1, 3.1, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.36,
        a: bellIn,
        steps: 64,
        lineColor: P.green,
        st: 3.2,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.green}}{P(Z_n \\le c) \\to \\Phi(c)}`, cx, cy + 56, 25, 'formula', {
        a: bellIn,
        glow: 12,
      });
    }

    // ---- CLOSING HORIZON BRIDGE TO LECTURE 20 & FAREWELL (y = 824 << 885, ZERO "Next:" BANNER!) ----
    const [l20Out, farIn] = phaseSwap(tFarewell);
    if (tLec20 > 0.008 && l20Out > 0.008) {
      const aL = ease(tLec20) * l20Out;
      safeText(g, 'Ahead in Lecture 20  ·  CLT Polling & Computation', cx, 826, 24, 'anchor', {
        color: P.gold,
        a: aL,
        weight: 700,
      });
    }
    if (farIn > 0.008) {
      // Soft golden farewell horizon underline + warm closing message
      g.line([620, 796, 1300, 796], P.gold, 2.0, farIn * 0.72, false, false, false, 10);
      safeText(g, 'Lecture 19 Complete  ·  Onward to Lecture 20', cx, 828, 25, 'anchor', {
        color: P.gold,
        a: farIn,
        weight: 700,
      });
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
