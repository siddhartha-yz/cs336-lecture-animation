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
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L19 Act 4
// (True 3B1B v4: Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...),
//  100% word-clock locked, ZERO spoilers, 60f settled static-shimmer = 0)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Exact normalized Gaussian PDF N(mu, sigma^2). */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/**
 * Exact continuous skewed unit PDF with exact mean 0 and exact variance 1:
 *   0.65 * N(-0.35, 0.72^2) + 0.35 * N(+0.65, s2^2)
 *   E[X] = 0.65(-0.35) + 0.35(0.65) = 0
 *   Var(X) = 0.65(0.5184 + 0.1225) + 0.35(s2^2 + 0.4225) = 1 => s2 = sqrt(1.2444)
 */
const PENGUIN_S2 = Math.sqrt(1.2444);

function skewedUnitPdf(x: number): number {
  return 0.65 * normalPdf(x, -0.35, 0.72) + 0.35 * normalPdf(x, 0.65, PENGUIN_S2);
}

function skewedPdf(x: number, mu: number, sigma: number): number {
  return skewedUnitPdf((x - mu) / sigma) / sigma;
}

/** Deterministic seeded PRNG (Mulberry32) for zero-flicker ensembles. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller normal deviate from deterministic PRNG. */
function randNorm(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Pure g.poly translucent filled region beneath fn(x) over [xFrom, xTo]. */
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
    steps = 64,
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

/** Crisp 3B1B luminous triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {
    w = 24,
    h = 18,
    color = P.cyan as string,
    fillAlpha = 0.36,
    a = 1,
    glow = 10,
  } = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY + 1],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.2, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.0, P.white, {a: clamp(a * 0.94), glow: glow * 0.7});
}

/** Crisp geometric checkmark inside an optional glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8, withRing = true} = {},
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

/** Precision horizontal caliper measuring [xLeft, xRight] at vertical height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {jawH = 10, a = 1, t = 1, st = 2.2, glow = 6} = {},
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

/** Pure-poly horizontal bar (ZERO g.rect()). */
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
  g.poly(
    [
      [x0, yT],
      [x1, yT],
      [x1, yB],
      [x0, yB],
    ],
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.0, clamp(a * 0.92), false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.4, clamp(a * 0.55), false, false, false, glow * 0.3);
  g.line([x1, yT, x1, yB], color, 2.6, clamp(a * 0.96), false, true, false, glow);
}

/** Minimalist geometric penguin height-silhouette standing on baseY (Act 1 visual continuity). */
function drawPenguinSilhouette(
  g: Stage,
  x: number,
  baseY: number,
  hPx: number,
  color: string,
  {a = 1, glow = 6, bodyFillAlpha = 0.24, stemWidth = 2.0} = {},
): void {
  if (a <= 0.008 || hPx < 8) return;
  const bodyW = clamp(hPx / 120) * 8 + 4.5;
  const headR = bodyW * 0.42;
  const headCy = baseY - hPx + headR;
  const torsoTop = headCy + headR * 0.72;
  const torsoPts: Point[] = [
    [x - bodyW * 0.56, baseY],
    [x - bodyW * 0.86, mix(baseY, torsoTop, 0.34)],
    [x - bodyW * 0.64, mix(baseY, torsoTop, 0.78)],
    [x, torsoTop - headR * 0.18],
    [x + bodyW * 0.64, mix(baseY, torsoTop, 0.78)],
    [x + bodyW * 0.86, mix(baseY, torsoTop, 0.34)],
    [x + bodyW * 0.56, baseY],
  ];
  g.poly(torsoPts, {
    fill: color,
    fillAlpha: bodyFillAlpha,
    line: color,
    st: stemWidth * 0.72,
    a: clamp(a),
    glow: glow * 0.45,
    main: false,
  });
  g.line([x, baseY, x, baseY - hPx], color, stemWidth, clamp(a * 0.9), false, false, false, glow * 0.5);
  drawGlowDot(g, x, headCy, headR, color, {a: clamp(a), glow, coreRatio: 0.32});
}

/** Smooth hand-inked curve for archival cotton-paper miniatures (s32). */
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
// Precomputed Deterministic Ensembles for s27, s28, s30, s31 (zero flicker!)
// ----------------------------------------------------------------------------

// s27: 7 independent South Pole expeditions (each measuring 7 penguin heights around true mu = 1.00)
// Expedition 1 deliberately samples tall penguins (mean = 1.095) for SEG 06;
// all 7 expeditions have exact ensemble mean = 1.000!
type ExpeditionRow = {
  idx: number;
  heights: readonly number[];
  mean: number;
};

const S27_EXPEDITIONS: readonly ExpeditionRow[] = (() => {
  const rawMeans = [1.095, 0.938, 1.042, 0.916, 1.062, 0.955, 0.992]; // sum = 7.000 exact!
  const rng = mulberry32(604127);
  return rawMeans.map((targetMean, rIdx) => {
    const raw: number[] = [];
    for (let k = 0; k < 7; k++) {
      raw.push(targetMean + 0.14 * randNorm(rng));
    }
    const avg = raw.reduce((acc, v) => acc + v, 0) / raw.length;
    const heights = raw.map((v) => clamp((v + (targetMean - avg) - 0.64) / 0.72) * 0.72 + 0.64);
    const mean = heights.reduce((acc, v) => acc + v, 0) / heights.length;
    return {idx: rIdx + 1, heights, mean};
  });
})();

// s28: 3D variance-collapse density surface (n in [1..100], m - mu in [-2.2, 2.2])
// Map u in [0..4.2] -> log-smooth n(u) from 1 to 100 so n = 1, 4, 16, 64, 100 are beautifully legible.
function s28NOfU(u: number): number {
  const frac = clamp(u / 4.2);
  return Math.exp(mix(0, Math.log(100), frac));
}

function s28SigmaOfN(n: number): number {
  // Exact 1/sqrt(n) standard deviation collapse from sigma_1 = 0.88 down to 0.088 at n = 100!
  return 0.88 / Math.sqrt(Math.max(1, n));
}

function s28DensityZ(u: number, mOff: number): number {
  const n = s28NOfU(u);
  const sig = s28SigmaOfN(n);
  const z = mOff / sig;
  // Peak rises smoothly ~ n^0.34 from 0.48 at n=1 to 2.28 at n=100 while width obeys exact sigma/sqrt(n)!
  const peak = 0.48 * Math.pow(n, 0.338);
  return peak * Math.exp(-0.5 * z * z);
}

// s30: Precomputed 48-path simulated sample-mean ensemble (representing 200 simulated paths)
// plus 1 deliberate rare finite-n coral rogue path escaping outside mu + eps near n = 140!
const S30_N_STEPS = 48; // n mapped 1..200 across 48 sample indices
const S30_EPS = 0.145;
const S30_MU = 1.0;

type SimPath = {
  vals: readonly number[]; // length S30_N_STEPS + 1
  rogue: boolean;
};

const S30_PATHS: readonly SimPath[] = (() => {
  const rng = mulberry32(604130);
  const paths: SimPath[] = [];
  const nGrid: number[] = [];
  for (let s = 0; s <= S30_N_STEPS; s++) {
    nGrid.push(Math.max(1, Math.round(mix(1, 200, s / S30_N_STEPS))));
  }

  for (let p = 0; p < 46; p++) {
    // Generate realistic cumulative mean of i.i.d. skewed draws (sigma = 0.48)
    let cumSum = 0;
    let curN = 0;
    const vals: number[] = [];
    for (let s = 0; s <= S30_N_STEPS; s++) {
      const targetN = nGrid[s];
      while (curN < targetN) {
        const z = randNorm(rng);
        // Slightly skewed finite-variance draw with mean 1.00, std ~ 0.46
        const sample = S30_MU + 0.46 * (0.85 * z + 0.12 * (z * z - 1));
        cumSum += sample;
        curN++;
      }
      const mn = cumSum / curN;
      // Keep non-rogue paths comfortably funneling inside corridor by n >= 115 for visual clarity
      const damp = s > 26 ? mix(1.0, 0.74, (s - 26) / (S30_N_STEPS - 26)) : 1.0;
      vals.push(S30_MU + (mn - S30_MU) * damp);
    }
    paths.push({vals, rogue: false});
  }

  // One rare astronomically unlucky finite-n path that temporarily surges above mu + eps near n = 140!
  const rogueVals: number[] = [];
  for (let s = 0; s <= S30_N_STEPS; s++) {
    const frac = s / S30_N_STEPS;
    const nVal = mix(1, 200, frac);
    const base = S30_MU + 0.24 / Math.sqrt(nVal) + 0.045 * Math.sin(frac * Math.PI * 5.2);
    // Unlucky run of giant penguins peaking cleanly at frac = 0.70 (n = 140) above mu + eps!
    const surge = 0.215 * Math.exp(-(((frac - 0.70) / 0.085) ** 2));
    rogueVals.push(base + surge);
  }
  paths.push({vals: rogueVals, rogue: true});
  return paths;
})();

// s31: Deterministic Bernoulli(p = 0.35) indicator stream (24 displayed pulses + 120 running gauge steps)
const S31_TRUE_P = 0.35;
const S31_BITS: readonly number[] = (() => {
  const rng = mulberry32(604131);
  // First 24 bits chosen cleanly so early oscillations are dramatic yet hit ~0.375
  const prefix = [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1];
  const out = [...prefix];
  for (let i = prefix.length; i < 120; i++) {
    out.push(rng() < S31_TRUE_P ? 1 : 0);
  }
  return out;
})();

const S31_RUNNING_FREQ: readonly number[] = (() => {
  let hits = 0;
  return S31_BITS.map((bit, idx) => {
    hits += bit;
    return hits / (idx + 1);
  });
})();

// ============================================================================
// ACT 4 SCENES — s25_iid_sample_mean_setup .. s32_convergence_wlln_plate
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s25: Returning to the i.i.d. Sample Mean
  // frames=3666, speechFrames=3627, holdFrames=0, maxAnimFinish<=3590
  // --------------------------------------------------------------------------
  s25_iid_sample_mean_setup: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3590 << 3606)
    const tReadyRecap = onAt(b, 14, 72); // SEG 01: "Chebyshev's inequality and convergence in probability ready"
    const tRecapOut = offAt(b, 445, 56); // release readiness badges cleanly as §5.2 model opens
    const tPenguins = onAt(b, 320, 84); // SEG 01: "return to our South Pole penguins"
    const tPopModel = onAt(b, 478, 84); // SEG 02: "set up the exact model of Section 5.2"
    const tX1 = onAt(b, 820, 68); // SEG 03: "X sub one"
    const tX2 = onAt(b, 872, 68); // SEG 03: "X sub two"
    const tXn = onAt(b, 922, 72); // SEG 03: "through X sub n"
    const tIid = onAt(b, 1021, 80); // SEG 04: "independent and identically distributed"
    const tMeanMu = onAt(b, 1520, 76); // SEG 05: "common finite mean mu"
    const tVarSig = onAt(b, 1658, 76); // SEG 05: "common finite variance sigma squared"
    const tFunnel = onAt(b, 1874, 96); // SEG 06: "form sample mean M_n"
    const tMnEq = onAt(b, 1933, 108); // SEG 06: "M_n = (X_1 + ... + X_n)/n"
    const tExactDist = onAt(b, 2443, 84); // SEG 07: "exact distribution of M_n"
    const tConvTangle = onAt(b, 2578, 108); // SEG 08: "Chapter Four convolution integral n-1 times"
    const tBrutal = onAt(b, 2946, 76); // SEG 09: "brutally complicated for large n"
    const tBypass = onAt(b, 3238, 96); // SEG 10: "bypasses convolution completely"
    const tTwoProbes = onAt(b, 3392, 72); // SEG 10: "tracks just two numbers"
    const tProbeMean = onAt(b, 3474, 72); // SEG 10: "the mean..."
    const tProbeVar = onAt(b, 3515, 52); // SEG 10: "...and variance of M_n" (settles 3567 << 3571!)

    // ---- Top Minimalist Header (swaps cleanly with zero early i.i.d. spoiler) ----
    const [hdr1Out, hdr2In] = phaseSwap(tIid);
    if (hdr1Out > 0.008) {
      safeText(g, 'South Pole Sample Mean', 960, 56, 34, 'anchor', {
        color: P.white,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'The Sample Mean Model', 960, 56, 34, 'anchor', {
        color: P.cyan,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- Brief Readiness Pillars from Acts 1-3 (SEG 01, dissolve cleanly at SEG 02) ----
    if (tReadyRecap > 0.008 && tRecapOut > 0.008) {
      const aR = ease(tReadyRecap) * tRecapOut;
      g.tex(
        `P(|Y - \\mu| \\ge c) \\le \\frac{\\sigma^2}{c^2}`,
        560,
        142,
        25,
        'formula',
        {color: P.gold, a: aR * 0.9, write: tReadyRecap, glow: 8},
      );
      g.tex(
        `Y_n \\xrightarrow{\\;P\\;} a`,
        1360,
        142,
        27,
        'formula',
        {color: P.green, a: aR * 0.9, write: tReadyRecap, glow: 8},
      );
      drawCheckMark(g, 370, 142, 13, P.green, {a: aR * 0.85, st: 2.4, glow: 6});
      drawCheckMark(g, 1245, 142, 13, P.green, {a: aR * 0.85, st: 2.4, glow: 6});
    }

    // ---- LEFT STAGE: South Pole Population Source (x = 95..450, y = 265..565) ----
    const axPop = createAxes2D({
      x0: 105,
      x1: 435,
      y0: 545,
      y1: 285,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.56],
    });
    const popAlpha = ease(Math.max(tPenguins, tPopModel));
    if (popAlpha > 0.008) {
      // Icy baseline with subtle penguin colony silhouettes standing along population support
      g.line([axPop.x0, axPop.y0, axPop.x1 + 14, axPop.y0], P.gloss, 2.2, popAlpha * 0.88, true, true);
      const miniPengs = [
        [-2.2, 38],
        [-1.55, 52],
        [-0.9, 64],
        [-0.35, 76],
        [0.2, 68],
        [0.85, 58],
        [1.55, 48],
        [2.25, 36],
      ];
      miniPengs.forEach(([pxv, ph], i) => {
        const stg = ease(clamp(tPenguins * 1.45 - i * 0.07));
        if (stg > 0.01) {
          drawPenguinSilhouette(g, axPop.px(pxv), axPop.y0, ph * stg, P.cyan, {
            a: stg * mix(0.88, 0.44, ease(tPopModel)),
            glow: 5,
            bodyFillAlpha: 0.2,
            stemWidth: 1.7,
          });
        }
      });

      // Exact population density curve rising smoothly at SEG 02
      if (tPopModel > 0.008) {
        const aPop = ease(tPopModel);
        drawShadedUnder(g, axPop, skewedUnitPdf, -3.1, 3.1, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.24,
          a: aPop,
          steps: 72,
          lineColor: P.cyan,
          st: 3.4,
          glow: 10,
        });
        const pxMu = axPop.px(0);
        g.line([pxMu, axPop.y0, pxMu, axPop.py(skewedUnitPdf(0)) - 12], P.cyan, 1.8, aPop * 0.65, false, false, true);
        drawFulcrum(g, pxMu, axPop.y0, {w: 18, h: 14, color: P.cyan, a: aPop, glow: 8});
        g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, axPop.y0 + 34, 24, 'formula', {a: aPop, glow: 6});
        safeText(g, 'Population Distribution', 270, 614, 22, 'anchor', {
          color: P.lightCyan,
          a: aPop * 0.92,
          weight: 700,
        });
      }
    }

    // ---- CENTER-LEFT STREAM: Identical i.i.d. Generator Silhouettes X_1, X_2, ..., X_n ----
    type RowSpec = {yBase: number; latex: string; trig: number; isDots?: boolean};
    const streamRows: RowSpec[] = [
      {yBase: 274, latex: 'X_1', trig: tX1},
      {yBase: 396, latex: 'X_2', trig: tX2},
      {yBase: 472, latex: '\\vdots', trig: tXn, isDots: true},
      {yBase: 576, latex: 'X_n', trig: tXn},
    ];
    const colX0 = 560;
    const colX1 = 760;
    const colMid = 660;

    streamRows.forEach((sr, idx) => {
      if (sr.trig <= 0.008) return;
      const aS = ease(sr.trig);
      if (sr.isDots) {
        g.tex(`\\textcolor{${P.cyan}}{\\vdots}`, colMid, sr.yBase - 8, 30, 'formula', {a: aS * 0.85});
        return;
      }
      // Curved cyan sampling filament from Population Source into each X_i
      const pSrc: Point = [442, 415];
      const pDst: Point = [colX0 - 12, sr.yBase - 28];
      g.bezier(
        pSrc,
        [490, mix(pSrc[1], pDst[1], 0.25)],
        [512, pDst[1]],
        pDst,
        P.cyan,
        {st: 2.0, a: aS * 0.72, t: sr.trig, arrow: true, glow: 6},
      );

      // Mini identical density silhouette for X_i
      const axMini = createAxes2D({
        x0: colX0,
        x1: colX1,
        y0: sr.yBase,
        y1: sr.yBase - 68,
        xRange: [-3.0, 3.0],
        yRange: [0, 0.56],
      });
      g.line([colX0, sr.yBase, colX1, sr.yBase], P.gloss, 1.5, aS * 0.72);
      drawShadedUnder(g, axMini, skewedUnitPdf, -2.9, 2.9, P.cyan, {
        fillAlpha: 0.22,
        a: aS,
        steps: 36,
        lineColor: P.cyan,
        st: 2.4,
        glow: 8,
        main: false,
      });
      // Variable badge cleanly above left shoulder of each silhouette (ZERO arrow crossing!)
      g.tex(`\\textcolor{${P.cyan}}{${sr.latex}}`, colX0 + 26, sr.yBase - 54, 24, 'formula', {
        a: clamp(sr.trig * 1.4),
        write: sr.trig,
        glow: 8,
      });

      // Independence dashed separator lines between identical copies (SEG 04, arrow=false!)
      if (tIid > 0.008 && idx < 2) {
        const ySep = sr.yBase + 28;
        g.line([colX0 + 8, ySep, colX1 - 8, ySep], P.green, 1.4, ease(tIid) * 0.52, false, false, true);
      }

      // Common mean fulcrum mu on every X_i (SEG 05)
      if (tMeanMu > 0.008) {
        const aMu = ease(tMeanMu);
        g.line([colMid, sr.yBase, colMid, sr.yBase - 54], P.gold, 1.5, aMu * 0.7, false, false, true);
        drawGlowDot(g, colMid, sr.yBase, 4.2, P.gold, {a: aMu, glow: 8});
      }
      // Common variance spread caliper across every X_i (SEG 05)
      if (tVarSig > 0.008) {
        drawCaliper(g, axMini.px(-1.05), axMini.px(1.05), sr.yBase - 34, P.purple, {
          jawH: 6,
          a: ease(tVarSig) * 0.85,
          t: tVarSig,
          st: 1.8,
          glow: 6,
        });
      }
    });

    // i.i.d. Header & Common Moment Summary under the vertical stack
    if (tIid > 0.008) {
      const aI = ease(tIid);
      drawBrace(g, colX0, colX1, 192, {dir: 'up', depth: 14, color: P.green, st: 2.0, a: aI * 0.88, glow: 6});
      safeText(g, 'Independent & Identical', colMid, 152, 22, 'anchor', {
        color: P.green,
        a: aI,
        weight: 700,
      });
    }

    if (tMeanMu > 0.008) {
      g.tex(
        `\\mathbb{E}[X_i] = \\textcolor{${P.cyan}}{\\mu}`,
        colMid,
        646,
        27,
        'formula',
        {color: P.white, a: clamp(tMeanMu * 1.4), write: tMeanMu, glow: 8},
      );
    }
    if (tVarSig > 0.008) {
      g.tex(
        `\\operatorname{var}(X_i) = \\textcolor{${P.purple}}{\\sigma^2} < \\infty`,
        colMid,
        708,
        27,
        'formula',
        {color: P.white, a: clamp(tVarSig * 1.4), write: tVarSig, glow: 8},
      );
    }

    // ---- CENTER AVERAGING FUNNEL -> M_n ORB (x = 775..1075, cy = 415) ----
    const funnelOutX = 1058;
    const funnelCy = 415;
    if (tFunnel > 0.008) {
      const aF = ease(tFunnel);
      // Translucent golden hyperbolic funnel body (pure g.poly, ZERO g.rect!)
      const fPts: Point[] = [
        [818, 224],
        [910, 290],
        [988, 372],
        [funnelOutX - 18, funnelCy - 18],
        [funnelOutX - 18, funnelCy + 18],
        [988, 458],
        [910, 540],
        [818, 606],
      ];
      g.poly(fPts, {
        fill: P.gold,
        fill2: P.orange,
        fillAlpha: 0.16,
        a: aF,
        st: 0,
        main: true,
      });
      // Upper and lower luminous golden funnel walls
      g.bezier([818, 224], [912, 260], [964, 376], [funnelOutX - 16, funnelCy - 16], P.gold, {
        st: 3.0,
        a: aF * 0.94,
        t: tFunnel,
        glow: 10,
      });
      g.bezier([818, 606], [912, 570], [964, 454], [funnelOutX - 16, funnelCy + 16], P.gold, {
        st: 3.0,
        a: aF * 0.94,
        t: tFunnel,
        glow: 10,
      });

      // Flowing cyan-to-gold filaments from X_1, X_2, X_n into the funnel throat
      for (const yIn of [246, 368, 548]) {
        g.bezier([colX1 + 10, yIn], [848, yIn], [918, mix(yIn, funnelCy, 0.72)], [funnelOutX - 18, funnelCy], P.gold, {
          st: 2.0,
          a: aF * 0.68,
          t: tFunnel,
          glow: 6,
        });
      }

      // Radiant golden M_n orb at funnel nozzle
      drawRing(g, funnelOutX + 18, funnelCy, 34, P.gold, {st: 2.8, a: aF, glow: 14});
      drawGlowDot(g, funnelOutX + 18, funnelCy, 14, P.gold, {a: aF * 0.32, glow: 14, coreRatio: 0});
      g.tex(`\\textcolor{${P.gold}}{M_n}`, funnelOutX + 18, funnelCy, 28, 'formula', {
        a: aF,
        glow: 10,
      });
      safeText(g, 'Averaging Funnel', 918, 646, 21, 'gloss', {
        color: P.gold,
        a: aF * 0.88,
        weight: 700,
      });
    }

    // ---- RIGHT-UPPER HERO FORMULA: M_n = (X_1 + ... + X_n)/n ----
    if (tMnEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} = \\frac{\\textcolor{${P.cyan}}{X_1} + \\textcolor{${P.cyan}}{X_2} + \\cdots + \\textcolor{${P.cyan}}{X_n}}{n}`,
        1465,
        204,
        36,
        'formula',
        {color: P.white, a: clamp(tMnEq * 1.4), write: tMnEq, glow: 12},
      );
    }

    // ---- RIGHT-LOWER STAGE: Ghostly Coral Convolution Hell -> Clean Emerald Probes (phaseSwap!) ----
    const [convOut, probeIn] = phaseSwap(tBypass);

    if (tExactDist > 0.008 && convOut > 0.008) {
      const aConv = convOut;
      const cx = 1465;
      const cy = 472;

      // Exact distribution inquiry label over coral convolution tangle (fades out cleanly with aConv!)
      const aEx = ease(tExactDist) * aConv;
      safeText(g, 'Exact Distribution via Convolution', cx, 326, 22, 'anchor', {
        color: P.coral,
        a: aEx,
        weight: 700,
      });

      if (tConvTangle > 0.008) {
        const uT = ease(tConvTangle);
        // Ghostly coral n-fold nested convolution tangle (pure smooth Lissajous / nested integral strands)
        for (let strand = 0; strand < 7; strand++) {
          const pts: Point[] = [];
          const phase = strand * 0.86;
          const freqX = 2 + (strand % 3);
          const freqY = 3 + ((strand + 1) % 3);
          const radX = mix(135, 225, (strand % 4) / 3);
          const radY = mix(58, 108, ((strand + 2) % 4) / 3);
          for (let k = 0; k <= 54; k++) {
            const th = (k / 54) * Math.PI * 2 * uT;
            const px = cx + Math.sin(freqX * th + phase) * radX * Math.cos(th * 0.5 + strand);
            const py = cy + Math.cos(freqY * th - phase * 0.7) * radY;
            pts.push([px, py]);
          }
          g.path(pts, P.coral, 1.5, uT * aConv * 0.22, false, strand % 2 === 1, 4);
        }

        // High-contrast nested convolution integral notation floating cleanly over ghostly coral tangle
        g.tex(
          `f_{M_n} \\sim f_X \\textcolor{${P.coral}}{*} f_X \\textcolor{${P.coral}}{*} \\cdots \\textcolor{${P.coral}}{*} f_X`,
          cx,
          cy - 16,
          30,
          'formula',
          {color: P.white, a: clamp(tConvTangle * 1.4) * aConv, write: tConvTangle, glow: 12},
        );
        g.tex(
          `\\textcolor{${P.coral}}{(n - 1)}\\;\\text{nested integrals}`,
          cx,
          cy + 46,
          24,
          'formula',
          {color: P.white, a: uT * aConv * 0.94, glow: 8},
        );
      }

      if (tBrutal > 0.008) {
        const aBr = ease(tBrutal) * aConv;
        drawCross(g, cx - 195, cy + 148, 15, P.coral, {st: 3.4, a: aBr, glow: 10});
        safeText(g, 'Intractable for Large Samples', cx + 22, cy + 148, 24, 'anchor', {
          color: P.coral,
          a: aBr,
          weight: 700,
        });
      }
    }

    // ---- PHASE B (SEG 10): Two Lean Emerald Probes E[M_n] and var(M_n) ----
    if (probeIn > 0.008) {
      const aP = probeIn * ease(Math.max(tBypass, tTwoProbes));
      // Twin emerald probe filaments emerging smoothly from the golden M_n orb
      if (tProbeMean > 0.008) {
        const aM = ease(tProbeMean) * probeIn;
        g.bezier([funnelOutX + 54, funnelCy - 10], [1195, 385], [1240, 392], [1310, 392], P.green, {
          st: 2.8,
          a: aM * 0.92,
          t: tProbeMean,
          arrow: true,
          glow: 10,
        });
        drawRing(g, 1344, 392, 16, P.green, {st: 2.2, a: aM, glow: 10});
        drawGlowDot(g, 1344, 392, 6.0, P.green, {a: aM, glow: 12});
        g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[M_n]}`, 1468, 392, 38, 'formula', {
          a: clamp(tProbeMean * 1.4) * probeIn,
          write: tProbeMean,
          glow: 12,
        });
        safeText(g, 'Mean', 1648, 392, 24, 'anchor', {color: P.gloss, a: aM, weight: 700});
      }

      if (tProbeVar > 0.008) {
        const aV = ease(tProbeVar) * probeIn;
        g.bezier([funnelOutX + 54, funnelCy + 10], [1195, 465], [1240, 526], [1310, 526], P.green, {
          st: 2.8,
          a: aV * 0.92,
          t: tProbeVar,
          arrow: true,
          glow: 10,
        });
        drawRing(g, 1344, 526, 16, P.green, {st: 2.2, a: aV, glow: 10});
        drawGlowDot(g, 1344, 526, 6.0, P.green, {a: aV, glow: 12});
        g.tex(`\\textcolor{${P.green}}{\\operatorname{var}(M_n)}`, 1488, 526, 38, 'formula', {
          a: clamp(tProbeVar * 1.4) * probeIn,
          write: tProbeVar,
          glow: 12,
        });
        safeText(g, 'Variance', 1696, 526, 24, 'anchor', {color: P.gloss, a: aV, weight: 700});
      }

      if (tTwoProbes > 0.008) {
        const aTP = ease(tTwoProbes) * aP;
        g.line([1195, 622, 1745, 622], P.green, 1.8, aTP * 0.65, false, false, false, 6);
        safeText(g, 'Skip Convolution  ·  Track Two Numbers', 1470, 672, 24, 'anchor', {
          color: P.green,
          a: aTP,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s26: Expected Value of the Sample Mean
  // frames=3626, speechFrames=3587, holdFrames=0, maxAnimFinish<=3550
  // --------------------------------------------------------------------------
  s26_expected_value_sample_mean: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3550 << 3566)
    const tGoal = onAt(b, 66, 72); // SEG 01: "expected value of our sample mean M_n"
    const tEq1 = onAt(b, 283, 96); // SEG 02: "E[M_n] = E[(X_1 + ... + X_n)/n]"
    const tEq2 = onAt(b, 884, 96); // SEG 03: "By linearity... factor 1/n outside and split sum"
    const tNoIndep = onAt(b, 1283, 84); // SEG 04: "this step does not even require independence"
    const tNoIndepOut = offAt(b, 1815, 56); // clear independence note cleanly before n*mu/n
    const tCopies = onAt(b, 1552, 108); // SEG 05: "every X_i shares mean mu... adds n identical copies of mu"
    const tEq3 = onAt(b, 1658, 96); // SEG 05: "(mu + mu + ... + mu)/n"
    const tEq4 = onAt(b, 1860, 88); // SEG 06: "gives n times mu divided by n"
    const tCancel = onAt(b, 2054, 80); // SEG 07: "Canceling n top and bottom..."
    const tEq5 = onAt(b, 2245, 96); // SEG 07: "...locks exact equality E[M_n] = mu"
    const tFivePeng = onAt(b, 2474, 96); // SEG 08: "Whether you measure five penguins..."
    const tFiveMil = onAt(b, 2556, 108); // SEG 08: "...or five million, centered squarely on true mean mu"
    const tUnbiased = onAt(b, 3048, 88); // SEG 09: "M_n is an unbiased estimator of mu"
    const tSubtle = onAt(b, 3388, 96); // SEG 10: "conceptual distinction Tsitsiklis insists we never blur" (settles 3484 <= 3550!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Expected Value of the Sample Mean', 960, 56, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- UPPER ALGEBRAIC RAIL (y = 205): Strictly Disjoint phaseSwap Chain ----
    const [p0Out, p1In] = phaseSwap(tEq1);
    const [p1Out, p2In] = phaseSwap(tEq2);
    const [p2Out, p3In] = phaseSwap(tEq3);
    const [p3Out, p4In] = phaseSwap(tEq4);
    const [p4Out, p5In] = phaseSwap(tEq5);

    const eqY = 202;

    // Phase 0: Opening question E[M_n] = ?
    if (tGoal > 0.008 && p0Out > 0.008) {
      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] = \\; ?`, 960, eqY, 44, 'formula', {
        color: P.white,
        a: clamp(tGoal * 1.4) * p0Out,
        write: tGoal,
        glow: 12,
      });
    }

    // Phase 1: Definition substitution
    const w1 = p1In * p1Out;
    if (w1 > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] \\;=\\; \\mathbb{E}\\!\\left[\\frac{\\textcolor{${P.cyan}}{X_1} + \\textcolor{${P.cyan}}{X_2} + \\cdots + \\textcolor{${P.cyan}}{X_n}}{n}\\right]`,
        960,
        eqY,
        40,
        'formula',
        {color: P.white, a: w1, glow: 12},
      );
    }

    // Phase 2: Linearity of expectation (factor 1/n, split sum)
    const w2 = p2In * p2Out;
    if (w2 > 0.008) {
      safeText(g, 'Linearity of Expectation', 960, 122, 23, 'anchor', {
        color: P.green,
        a: w2 * 0.94,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] \\;=\\; \\frac{1}{n}\\!\\left(\\mathbb{E}[\\textcolor{${P.cyan}}{X_1}] + \\mathbb{E}[\\textcolor{${P.cyan}}{X_2}] + \\cdots + \\mathbb{E}[\\textcolor{${P.cyan}}{X_n}]\\right)`,
        960,
        eqY,
        36,
        'formula',
        {color: P.white, a: w2, glow: 12},
      );
    }

    // Bonus note: Independence not required (SEG 04, clears cleanly at SEG 06)
    if (tNoIndep > 0.008 && tNoIndepOut > 0.008) {
      const aNI = ease(tNoIndep) * tNoIndepOut;
      drawCheckMark(g, 760, 328, 15, P.green, {st: 2.8, a: aNI, glow: 8});
      safeText(g, 'Independence Not Required', 985, 328, 24, 'anchor', {
        color: P.green,
        a: aNI,
        weight: 700,
      });
    }

    // Phase 3: n identical copies of mu
    const w3 = p3In * p3Out;
    if (w3 > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] \\;=\\; \\frac{1}{n}\\!\\left(\\underbrace{\\textcolor{${P.cyan}}{\\mu} + \\textcolor{${P.cyan}}{\\mu} + \\cdots + \\textcolor{${P.cyan}}{\\mu}}_{n\\text{ copies}}\\right)`,
        960,
        eqY + 12,
        38,
        'formula',
        {color: P.white, a: w3, glow: 12},
      );
    }

    // Phase 4: n*mu / n with emerald cancellation slashes at SEG 07
    const w4 = p4In * p4Out;
    if (w4 > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] \\;=\\; \\frac{\\textcolor{${P.green}}{n}\\,\\textcolor{${P.cyan}}{\\mu}}{\\textcolor{${P.green}}{n}}`,
        960,
        eqY,
        46,
        'formula',
        {color: P.white, a: w4, glow: 12},
      );
      if (tCancel > 0.008) {
        const uC = ease(tCancel);
        // Twin crisp emerald cancellation slashes across numerator n and denominator n
        const nx = 1044;
        g.line([nx - 18, eqY - 12, mix(nx - 18, nx + 18, uC), mix(eqY - 12, eqY - 46, uC)], P.green, 3.6, uC * w4, false, true, false, 10);
        g.line([nx - 6, eqY + 46, mix(nx - 6, nx + 30, uC), mix(eqY + 46, eqY + 12, uC)], P.green, 3.6, uC * w4, false, true, false, 10);
        safeText(g, 'Cancel Sample Size', 960, 298, 22, 'gloss', {
          color: P.green,
          a: uC * w4 * 0.92,
          weight: 700,
        });
      }
    }

    // Phase 5: Final exact equality lock E[M_n] = mu!
    if (p5In > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{M_n}] \\;=\\; \\textcolor{${P.cyan}}{\\mu}`,
        960,
        eqY,
        52,
        'formula',
        {color: P.white, a: p5In, glow: 16},
      );
      g.line([785, eqY + 46, 1135, eqY + 46], P.green, 2.8, p5In * 0.88, false, false, false, 10);

      // Subtle SEG 10 spotlight halos separating M_n (gold) from E[M_n] = mu (cyan)
      if (tSubtle > 0.008) {
        const aSub = ease(tSubtle);
        drawRing(g, 916, eqY, 34, P.gold, {st: 2.2, a: aSub * 0.78, glow: 10});
        drawRing(g, 1086, eqY, 30, P.cyan, {st: 2.2, a: aSub * 0.78, glow: 10});
        safeText(g, 'Two Distinct Concepts Inside One Equality', 960, 294, 22, 'anchor', {
          color: P.gold,
          a: aSub * 0.95,
          weight: 700,
        });
      }
    }

    // ---- LOWER VISUAL BALANCE STAGE (y = 365..740) ----
    // Phase A (SEG 05-07): n copies of mu summing into n*mu and scaling by 1/n back onto mu
    // Phase B (SEG 08-10): n = 5 vs n = 5,000,000 distributions balanced squarely on exact same fulcrum mu!
    const [sumVisOut, balVisIn] = phaseSwap(tFivePeng);

    if (tCopies > 0.008 && sumVisOut > 0.008) {
      const aV = ease(tCopies) * sumVisOut;
      const uScale = ease(tCancel);
      const baseY = 626;
      const barH = 44;

      // Clean number-line baseline
      g.line([170, baseY + 48, 1750, baseY + 48], P.gloss, 2.0, aV * 0.72, true, false);
      const xZero = 225;
      const unitW = 240; // single mu length = 240px

      // Animate 5 visible cyan mu-blocks contracting cleanly by 1/n onto a single cyan mu block!
      const blockCount = 5;
      for (let i = 0; i < blockCount; i++) {
        const stag = ease(clamp(tCopies * 1.45 - i * 0.12));
        if (stag <= 0.01) continue;
        const xStartFull = xZero + i * (unitW + 14);
        const xEndFull = xStartFull + unitW;
        // Under 1/n contraction, every block slides & scales cleanly into [xZero, xZero + unitW]
        const curX0 = mix(xStartFull, xZero, uScale);
        const curX1 = mix(xEndFull, xZero + unitW, uScale);
        const blockAlpha = i === 0 ? aV * stag : aV * stag * (1 - uScale * 0.86);
        if (blockAlpha > 0.01) {
          drawHBar(g, curX0, curX1, baseY, barH, P.cyan, {
            fill2: P.blue,
            fillAlpha: 0.34,
            a: blockAlpha,
            glow: 8,
          });
          if (uScale < 0.45) {
            g.tex(`\\textcolor{${P.cyan}}{\\mu}`, (curX0 + curX1) * 0.5, baseY, 26, 'formula', {
              a: blockAlpha * (1 - ease(uScale / 0.45)),
              glow: 6,
            });
          }
        }
      }

      // Brace spanning the n identical copies (fades smoothly during 1/n contraction)
      const braceA = aV * (1 - ease(uScale * 1.4));
      if (braceA > 0.01) {
        const xSpanEnd = xZero + blockCount * (unitW + 14) - 14;
        drawBrace(g, xZero, xSpanEnd, baseY - 38, {dir: 'up', depth: 16, color: P.cyan, st: 2.2, a: braceA, glow: 8});
        g.tex(`\\textcolor{${P.cyan}}{n\\,\\mu}`, (xZero + xSpanEnd) * 0.5, baseY - 78, 30, 'formula', {
          a: braceA,
          glow: 8,
        });
      }

      // After contraction, display the exact recovered mu fulcrum & 1/n scaling label
      if (uScale > 0.35) {
        const aRec = ease((uScale - 0.35) / 0.65) * sumVisOut;
        const xMuTip = xZero + unitW;
        drawFulcrum(g, xMuTip, baseY + 48, {w: 22, h: 17, color: P.cyan, a: aRec, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{\\mu}`, xMuTip, baseY + 90, 28, 'formula', {a: aRec, glow: 8});
        g.tex(`\\textcolor{${P.green}}{\\times\\,\\frac{1}{n}}`, xZero + unitW * 0.5, baseY - 76, 28, 'formula', {
          a: aRec,
          glow: 8,
        });
      }
    }

    // ---- PHASE B (SEG 08-10): n = 5 vs n = 5,000,000 Balanced Squarely on Exact Fulcrum mu! ----
    if (balVisIn > 0.008) {
      const axBal = createAxes2D({
        x0: 210,
        x1: 1710,
        y0: 668,
        y1: 355,
        xRange: [-3.2, 3.2],
        yRange: [0, 3.2],
      });
      const pxMu = axBal.px(0);

      // Clean horizontal balance beam axis + central cyan fulcrum mu
      g.line([axBal.x0, axBal.y0, axBal.x1 + 16, axBal.y0], P.gloss, 2.4, balVisIn * 0.9, true, true);
      g.line([pxMu, axBal.y0, pxMu, axBal.y1 + 8], P.cyan, 2.2, balVisIn * 0.72, false, false, true, 8);
      drawFulcrum(g, pxMu, axBal.y0, {w: 26, h: 20, color: P.cyan, a: balVisIn, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, axBal.y0 + 44, 32, 'formula', {a: balVisIn, glow: 10});

      // Wide gold sampling density for n = 5 penguins (exact mean = mu = 0)
      const fn5 = (x: number) => 2.55 * normalPdf(x, 0, 0.92);
      drawShadedUnder(g, axBal, fn5, -3.1, 3.1, P.gold, {
        fill2: P.orange,
        fillAlpha: 0.22,
        a: balVisIn,
        steps: 80,
        lineColor: P.gold,
        st: 3.2,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{n = 5}`, axBal.px(-1.62), axBal.py(1.18), 29, 'formula', {
        a: balVisIn,
        glow: 8,
      });
      drawCalloutArc(g, [axBal.px(-1.35), axBal.py(1.06)], [axBal.px(-0.88), axBal.py(fn5(-0.88)) - 8], {
        bend: 0.14,
        color: P.gold,
        st: 2.0,
        a: balVisIn * 0.8,
        glow: 6,
      });

      // Razor-sharp emerald/cyan sampling spike for n = 5,000,000 centered on the EXACT SAME fulcrum!
      if (tFiveMil > 0.008) {
        const aM = ease(tFiveMil) * balVisIn;
        const fnMil = (x: number) => 2.95 * Math.exp(-0.5 * (x / 0.11) ** 2);
        drawShadedUnder(g, axBal, fnMil, -0.75, 0.75, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.34,
          a: aM,
          steps: 72,
          lineColor: P.green,
          st: 3.4,
          glow: 14,
        });
        g.tex(`\\textcolor{${P.green}}{n = 5{,}000{,}000}`, axBal.px(1.56), axBal.py(2.38), 29, 'formula', {
          a: clamp(tFiveMil * 1.4) * balVisIn,
          write: tFiveMil,
          glow: 10,
        });
        drawCalloutArc(g, [axBal.px(0.95), axBal.py(2.36)], [axBal.px(0.14), axBal.py(2.45)], {
          bend: -0.16,
          color: P.green,
          st: 2.2,
          a: aM * 0.85,
          t: tFiveMil,
          glow: 6,
        });
      }
    }

    // ---- BOTTOM UNBIASED ESTIMATOR STAMP (SEG 09, y = 788 << 885) ----
    if (tUnbiased > 0.008) {
      const aU = ease(tUnbiased);
      drawCheckMark(g, 738, 792, 16, P.green, {st: 3.0, a: aU, glow: 10});
      safeText(g, 'Unbiased Estimator of True Mean', 988, 792, 26, 'anchor', {
        color: P.green,
        a: aU,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s27: One Expedition Versus a Zillion Expeditions
  // frames=3803, speechFrames=3764, holdFrames=0, maxAnimFinish<=3725
  // --------------------------------------------------------------------------
  s27_two_kinds_of_averages: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3725 << 3743)
    const tHeroEq = onAt(b, 44, 80); // SEG 01: "Stare at E[M_n] = mu"
    const tTwoAvg = onAt(b, 247, 80); // SEG 01: "two completely different averages live inside those symbols"
    const tSplitOut = offAt(b, 1055, 56); // dissolve intro callouts cleanly before Expedition 1
    const tExp1 = onAt(b, 1280, 96); // SEG 04: "launching a single expedition to the South Pole"
    const tMeasure1 = onAt(b, 1499, 96); // SEG 05: "measure n penguins and average their heights"
    const tDot1 = onAt(b, 1666, 84); // SEG 05: "into one number M_n"
    const tTallHigh = onAt(b, 1867, 88); // SEG 06: "meet unusually tall penguins, your M_n lands a bit high"
    const tHighOut = offAt(b, 2120, 54); // fade single-expedition high callout cleanly during pullback
    const tPullBack = onAt(b, 2159, 136); // SEG 07: "launching a zillion independent expeditions" (settles 2295)
    const tStackRows = onAt(b, 2245, 220); // SEG 07-08: parallel expeditions populate smoothly (settles 2465)
    const tFluct = onAt(b, 2531, 140); // SEG 08: "each returns with its own fluctuating random sample mean"
    const tGrandAvg = onAt(b, 2912, 136); // SEG 09: "E[M_n] is the grand average across infinite ensemble"
    const tLedgerMn = onAt(b, 3362, 88); // SEG 10: "M_n is one expedition's random variable"
    const tLedgerMu = onAt(b, 3572, 92); // SEG 10: "while E[M_n] is the fixed number mu" (settles 3664 <= 3725!)

    // ---- Top Header & Persistent Anchor Formula ----
    safeText(g, 'Two Kinds of Averages', 960, 52, 34, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    if (tHeroEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathbb{E}}\\![\\,\\textcolor{${P.gold}}{M_n}\\,] \\;=\\; \\textcolor{${P.cyan}}{\\mu}`,
        960,
        122,
        44,
        'formula',
        {color: P.white, a: clamp(tHeroEq * 1.4), write: tHeroEq, glow: 12},
      );
    }

    // ---- Opening Conceptual Split Preview (SEG 01-03, clears cleanly at SEG 04) ----
    if (tTwoAvg > 0.008 && tSplitOut > 0.008) {
      const aSp = ease(tTwoAvg) * tSplitOut;
      drawCalloutArc(g, [922, 152], [580, 310], {
        bend: 0.2,
        color: P.gold,
        st: 2.6,
        a: aSp,
        t: tTwoAvg,
        glow: 8,
      });
      drawCalloutArc(g, [845, 152], [1340, 310], {
        bend: -0.22,
        color: P.cyan,
        st: 2.6,
        a: aSp,
        t: tTwoAvg,
        glow: 8,
      });
      safeText(g, 'Average Within One Sample', 580, 356, 26, 'anchor', {
        color: P.gold,
        a: aSp,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{M_n} = \\frac{1}{n}\\sum_{i=1}^{n} X_i`, 580, 424, 34, 'formula', {
        color: P.white,
        a: aSp,
        glow: 8,
      });

      safeText(g, 'Average Across All Experiments', 1340, 356, 26, 'anchor', {
        color: P.cyan,
        a: aSp,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[M_n]} = \\textcolor{${P.cyan}}{\\mu}`, 1340, 424, 34, 'formula', {
        color: P.white,
        a: aSp,
        glow: 8,
      });
    }

    // ---- EXPEDITION THEATER (Single Row Zoom -> Smooth Pullback to 7 Stacked Parallel Expeditions) ----
    if (tExp1 > 0.008) {
      const aE1 = ease(tExp1);
      const uPull = ease(tPullBack);

      // Horizontal height coordinate range [0.60, 1.40], true population mean mu = 1.00
      const axisX0 = mix(260, 290, uPull);
      const axisX1 = mix(1640, 1215, uPull);
      const xOfH = (h: number) => mix(axisX0, axisX1, (h - 0.60) / 0.80);
      const xMu = xOfH(1.0);

      // Row 1 smoothly glides from hero center y = 505 up to stacked top row y = 266!
      const row1Y = mix(505, 266, uPull);
      const rowStep = 68;
      const pengScale1 = mix(118, 34, uPull);

      // Faint reference true-mean vertical line during single expedition (strengthens dramatically at tGrandAvg!)
      const muRefTop = mix(295, 206, uPull);
      const muRefBot = mix(568, 742, uPull);
      const muRefAlpha = mix(0.32, 0.24, uPull) * aE1 * (1 - ease(tGrandAvg) * 0.9);
      if (muRefAlpha > 0.01) {
        g.line([xMu, muRefTop, xMu, muRefBot], P.cyan, 1.8, muRefAlpha, false, false, true);
        g.tex(`\\textcolor{${P.cyan}}{\\mu}`, xMu, muRefBot + 28, 25, 'formula', {a: aE1 * (1 - ease(tGrandAvg)) * 0.72});
      }

      // ---- Render Expedition 1 (always present from SEG 04 onward) ----
      const exp1 = S27_EXPEDITIONS[0];
      g.line([axisX0, row1Y, axisX1, row1Y], P.gloss, mix(2.4, 1.4, uPull), aE1 * 0.82);
      safeText(g, 'Expedition 1', axisX0 - 24, row1Y, mix(24, 20, uPull), 'gloss', {
        color: P.gold,
        a: aE1,
        align: 'right',
        weight: 700,
      });

      if (tMeasure1 > 0.008) {
        const uM1 = ease(tMeasure1);
        exp1.heights.forEach((h, k) => {
          const stag = ease(clamp(uM1 * 1.4 - k * 0.08));
          if (stag <= 0.01) return;
          const sx = xOfH(h);
          if (uPull < 0.75) {
            // Hero cyan penguin silhouettes fading smoothly into crisp stems on pullback
            drawPenguinSilhouette(g, sx, row1Y, h * pengScale1 * stag, P.cyan, {
              a: stag * (1 - ease(uPull / 0.75)) * 0.92,
              glow: 8,
              bodyFillAlpha: 0.24,
              stemWidth: 2.0,
            });
          }
          if (uPull > 0.2) {
            const stemA = ease((uPull - 0.2) / 0.8) * stag;
            g.line([sx, row1Y, sx, row1Y - h * 26], P.cyan, 2.0, stemA * 0.72);
            g.dot(sx, row1Y - h * 26, 2.8, P.lightCyan, stemA * 0.8);
          }
        });
      }

      // Expedition 1 golden sample mean orb M_n^(1)
      if (tDot1 > 0.008) {
        const aD1 = ease(tDot1);
        const mx1 = xOfH(exp1.mean);
        drawGlowDot(g, mx1, row1Y, mix(10.5, 7.5, uPull), P.gold, {a: aD1, glow: 14});
        drawRing(g, mx1, row1Y, mix(18, 12, uPull), P.gold, {st: 2.2, a: aD1 * 0.88, glow: 8});
        if (uPull < 0.65) {
          g.tex(`\\textcolor{${P.gold}}{M_n^{(1)}}`, mx1, row1Y + 46, 30, 'formula', {
            a: clamp(tDot1 * 1.4) * (1 - ease(uPull / 0.65)),
            write: tDot1,
            glow: 10,
          });
        } else {
          g.tex(`\\textcolor{${P.gold}}{M_n^{(1)}}`, axisX1 + 26, row1Y, 22, 'formula', {
            align: 'left',
            a: ease((uPull - 0.65) / 0.35),
            glow: 6,
          });
        }

        // SEG 06: Highlight tall-penguin upward bias M_n^(1) > mu (clears cleanly at pullback!)
        if (tTallHigh > 0.008 && tHighOut > 0.008) {
          const aHi = ease(tTallHigh) * tHighOut;
          g.line([xMu, row1Y + 20, mx1, row1Y + 20], P.gold, 2.8, aHi, true, false, false, 8);
          safeText(g, 'Slightly High Sample', mx1 + 210, row1Y - 178, 24, 'anchor', {
            color: P.gold,
            a: aHi,
            weight: 700,
          });
          drawCalloutArc(g, [mx1 + 145, row1Y - 154], [mx1 + 18, row1Y - 20], {
            bend: -0.18,
            color: P.gold,
            st: 2.2,
            a: aHi * 0.85,
            t: tTallHigh,
            glow: 6,
          });
        }
      }

      // ---- Stacked Parallel Expeditions 2..7 (SEG 07-08) ----
      if (tStackRows > 0.008) {
        for (let r = 1; r < S27_EXPEDITIONS.length; r++) {
          const exp = S27_EXPEDITIONS[r];
          const rowStag = ease(clamp(tStackRows * 1.35 - (r - 1) * 0.14));
          if (rowStag <= 0.01) continue;
          const ry = row1Y + r * rowStep;
          const mx = xOfH(exp.mean);

          g.line([axisX0, ry, axisX1, ry], P.gloss, 1.3, rowStag * 0.65);
          safeText(g, `Expedition ${exp.idx}`, axisX0 - 24, ry, 20, 'gloss', {
            color: P.gloss,
            a: rowStag * 0.88,
            align: 'right',
          });

          // Compact cyan penguin height ticks for each expedition
          exp.heights.forEach((h) => {
            const sx = xOfH(h);
            g.line([sx, ry, sx, ry - h * 24], P.cyan, 1.8, rowStag * 0.55);
            g.dot(sx, ry - h * 24, 2.4, P.lightCyan, rowStag * 0.65);
          });

          // Fluctuating golden sample mean orb M_n^(k)
          const flStag = ease(clamp(tFluct * 1.4 - (r - 1) * 0.12));
          const dotA = Math.max(rowStag * 0.72, flStag);
          drawGlowDot(g, mx, ry, 7.2, P.gold, {a: dotA, glow: 12});
          g.tex(`\\textcolor{${P.gold}}{M_n^{(${exp.idx})}}`, axisX1 + 26, ry, 21, 'formula', {
            align: 'left',
            a: dotA * 0.9,
            glow: 6,
          });

          // Horizontal golden whisker connecting fluctuating M_n^(k) to exact cyan grand mean spine (SEG 09)
          if (tGrandAvg > 0.008) {
            const aG = ease(tGrandAvg);
            g.line([mx, ry, xMu, ry], P.gold, 1.8, aG * 0.62, false, false, true);
          }
        }

        // Ellipsis indicating infinite ensemble extending downward (well above y=885!)
        const aDots = ease(clamp(tStackRows * 1.5 - 0.65));
        if (aDots > 0.01) {
          g.tex(`\\textcolor{${P.gloss}}{\\vdots}`, axisX0 - 78, row1Y + 7 * rowStep - 12, 26, 'formula', {a: aDots * 0.85});
          g.tex(`\\textcolor{${P.gold}}{\\vdots}`, axisX1 + 48, row1Y + 7 * rowStep - 12, 26, 'formula', {a: aDots * 0.85});
        }
      }

      // ---- Vertical Cyan Ensemble Grand-Average Spine E[M_n] = mu (SEG 09) ----
      if (tGrandAvg > 0.008) {
        const uG = ease(tGrandAvg);
        const yTop = 212;
        const yBot = mix(yTop, 742, uG);
        // Whisker for row 1 as well
        g.line([xOfH(exp1.mean), row1Y, xMu, row1Y], P.gold, 1.8, uG * 0.68, false, false, true);
        // Radiant cyan vertical spine cutting through the entire infinite ensemble
        g.line([xMu, yTop, xMu, yBot], P.cyan, 3.8, uG, false, true, false, 14);
        drawFulcrum(g, xMu, yBot + 2, {w: 24, h: 18, color: P.cyan, a: uG, glow: 14});
        g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[M_n] = \\mu}`, xMu, 796, 31, 'formula', {
          a: clamp(tGrandAvg * 1.4),
          write: tGrandAvg,
          glow: 12,
        });
        safeText(g, 'Grand Ensemble Average', xMu, 186, 21, 'anchor', {
          color: P.cyan,
          a: uG,
          weight: 700,
        });
      }
    }

    // ---- RIGHT CONCEPTUAL CONTRAST LEDGER (x = 1355..1840, SEG 10, ZERO boxes!) ----
    if (tLedgerMn > 0.008) {
      const aL1 = ease(tLedgerMn);
      g.line([1322, 224, 1322, 756], P.axis, 1.4, aL1 * 0.55);

      g.tex(`\\textcolor{${P.gold}}{M_n}`, 1595, 290, 46, 'formula', {
        a: clamp(tLedgerMn * 1.4),
        write: tLedgerMn,
        glow: 14,
      });
      safeText(g, 'One Expedition', 1595, 354, 26, 'anchor', {
        color: P.gold,
        a: aL1,
        weight: 700,
      });
      safeText(g, 'Random Variable', 1595, 392, 23, 'gloss', {
        color: P.gloss,
        a: aL1 * 0.92,
      });
      // Horizontal sample-average glyph (across penguins inside one row)
      g.line([1470, 444, 1720, 444], P.gold, 2.4, aL1 * 0.82, true, false, false, 6);
      safeText(g, 'Horizontal Average', 1595, 478, 20, 'gloss', {color: P.gold, a: aL1 * 0.82});
    }

    if (tLedgerMu > 0.008) {
      const aL2 = ease(tLedgerMu);
      g.line([1380, 526, 1810, 526], P.axis, 1.2, aL2 * 0.52, false, false, true);

      g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[M_n] = \\mu}`, 1595, 588, 38, 'formula', {
        a: clamp(tLedgerMu * 1.4),
        write: tLedgerMu,
        glow: 14,
      });
      safeText(g, 'Infinite Ensemble', 1595, 650, 26, 'anchor', {
        color: P.cyan,
        a: aL2,
        weight: 700,
      });
      safeText(g, 'Fixed Deterministic Constant', 1595, 688, 22, 'gloss', {
        color: P.gloss,
        a: aL2 * 0.92,
      });
      // Vertical ensemble-average glyph
      g.line([1595, 720, 1595, 774], P.cyan, 2.6, aL2 * 0.85, true, false, false, 8);
      safeText(g, 'Vertical Ensemble Mean', 1595, 804, 20, 'gloss', {color: P.cyan, a: aL2 * 0.85});
    }
  },

  // --------------------------------------------------------------------------
  // s28: Variance Collapse of the Sample Mean — cinema3d STAGE #3!
  // frames=3773, speechFrames=3734, holdFrames=0, maxAnimFinish<=3685
  // Orbit settles at f = 3302 << 3713 -> 60f settled static-shimmer = 0!
  // --------------------------------------------------------------------------
  s28_sample_mean_variance_collapse: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3685 << 3713)
    const tBase3D = onAt(b, 136, 92); // SEG 01: "run ONE real expedition" -> 3D stage base + n=1 slice
    const tNoisy = onAt(b, 457, 84); // SEG 02: "How random and noisy is our single sample mean M_n"
    const tVarSetup = onAt(b, 805, 92); // SEG 03: "compute the variance of M_n"
    const tIndep = onAt(b, 1008, 96); // SEG 04: "independence takes center stage: var(sum) = sum(var)"
    const tQuad = onAt(b, 1458, 96); // SEG 05: "quadratic scaling rule: dividing by n divides variance by n^2"
    const tCombine = onAt(b, 1934, 96); // SEG 06: "var(M_n) = (1/n^2) sum var(X_i)"
    const tNSig = onAt(b, 2442, 88); // SEG 07: "Adding n copies of sigma^2 gives n*sigma^2 / n^2"
    const tFinalVar = onAt(b, 2622, 96); // SEG 07: "simplifies to sigma^2 / n"
    const tRidge3D = onAt(b, 2822, 160); // SEG 08: "Watch the 3D density ridge pinch tighter along n" (settles 2982)
    const tOrbit = onAt(b, 2822, 480); // Smooth 3D camera orbit settling COMPLETELY at f=3302 << 3713!
    const tStdDev = onAt(b, 3251, 90); // SEG 09: "standard deviation shrinks like sigma / sqrt(n)" (settles 3341)
    const tDrain = onAt(b, 3559, 96); // SEG 10: "drains the randomness out of your estimate" (settles 3655 << 3713!)

    // ---- Top Minimalist Header ----
    const [h1Out, h2In] = phaseSwap(tRidge3D);
    if (h1Out > 0.008) {
      safeText(g, 'Variance of the Sample Mean', 960, 54, 34, 'anchor', {
        color: P.white,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.008) {
      safeText(g, 'Variance Collapse  ·  Density Ridge', 960, 54, 34, 'anchor', {
        color: P.purple,
        a: h2In,
        weight: 700,
      });
    }

    // ---- LEFT HERO STAGE: cinema3d STAGE #3 — 3D Variance Pinch Surface (n, m, f_{M_n}(m)) ----
    if (tBase3D > 0.008) {
      const a3 = ease(tBase3D);
      const uOrbit = ease(tOrbit);
      // Silky camera orbit from front-right into sweeping isometric perspective, locked completely by f=3302!
      const yaw = mix(-0.78, -0.50, uOrbit);
      const pitch = mix(0.42, 0.36, uOrbit);
      const cam = makeCam3D({
        yaw,
        pitch,
        dist: 9.0,
        cx: 535,
        cy: 470,
        scale: 1010,
        target: [2.05, 0.0, 0.82],
        lightDir: [0.40, -0.60, 0.72],
      });

      // Floor grid over u in [0, 4.2] (n = 1 -> 100), m - mu in [-2.1, 2.1]
      drawGrid3D(g, cam, {
        xRange: [0, 4.2],
        yRange: [-2.1, 2.1],
        z: 0,
        stepX: 0.84,
        stepY: 0.7,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.66,
        st: 1.1,
      });

      // 3D Coordinate Axes anchored at (n=1, m=mu-2.1, z=0)
      drawAxes3D(g, cam, {
        xRange: [0, 4.35],
        yRange: [-2.1, 2.15],
        zRange: [0, 2.45],
        origin: [0, -2.1, 0],
        ticks: 4,
        color: P.gloss,
        a: a3 * 0.84,
        st: 2.0,
      });

      // Axis labels cleanly projected in 3D space
      const pNEnd = cam.project([4.58, -2.1, 0]);
      const pMEnd = cam.project([0, 2.45, 0]);
      const pZEnd = cam.project([0, -2.1, 2.66]);
      if (pNEnd.visible) g.tex(`\\textcolor{${P.gold}}{n}`, pNEnd.x + 8, pNEnd.y + 4, 26, 'formula', {a: a3});
      if (pMEnd.visible) g.tex(`\\textcolor{${P.cyan}}{m}`, pMEnd.x + 12, pMEnd.y, 26, 'formula', {a: a3});
      if (pZEnd.visible) g.tex(`\\textcolor{${P.purple}}{f_{M_n}(m)}`, pZEnd.x + 34, pZEnd.y - 12, 24, 'formula', {a: a3});

      // Centerline m = mu on the 3D floor (dashed cyan reference rail)
      drawCurve3D(g, cam, [[0, 0, 0], [4.2, 0, 0]], P.cyan, {st: 2.2, a: a3 * 0.72, dashed: true, glow: 6});
      const pMuFront = cam.project([-0.28, 0, 0]);
      if (pMuFront.visible) g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pMuFront.x - 10, pMuFront.y + 10, 26, 'formula', {a: a3, glow: 8});

      // Front slice n = 1 broad cyan density curve (always present from SEG 01!)
      const frontCurve: Vec3[] = [];
      const frontPoly: Point[] = [];
      const pF0 = cam.project([0, -2.1, 0]);
      if (pF0.visible) frontPoly.push([pF0.x, pF0.y]);
      for (let j = 0; j <= 44; j++) {
        const mv = mix(-2.1, 2.1, j / 44);
        const zv = s28DensityZ(0, mv);
        frontCurve.push([0, mv, zv]);
        const pr = cam.project([0, mv, zv]);
        if (pr.visible) frontPoly.push([pr.x, pr.y]);
      }
      const pF1 = cam.project([0, 2.1, 0]);
      if (pF1.visible) frontPoly.push([pF1.x, pF1.y]);
      if (frontPoly.length >= 4) {
        g.poly(frontPoly, {
          fill: P.cyan,
          fill2: P.blue,
          fillAlpha: 0.24 * mix(1.0, 0.45, ease(tRidge3D)),
          st: 0,
          a: a3,
          main: true,
        });
      }
      drawCurve3D(g, cam, frontCurve, P.cyan, {st: 3.4, a: a3 * 0.96, glow: 10, main: true});

      // Wide noise caliper across front n = 1 slice during SEG 02 (fades gracefully when 3D ridge rises!)
      if (tNoisy > 0.008) {
        const aNs = ease(tNoisy) * (1 - ease(tRidge3D) * 0.65);
        const pSL = cam.project([0, -0.88, 0.02]);
        const pSR = cam.project([0, 0.88, 0.02]);
        if (pSL.visible && pSR.visible) {
          g.line([pSL.x, pSL.y, pSR.x, pSR.y], P.coral, 3.2, aNs * 0.9, false, false, false, 10);
          drawGlowDot(g, pSL.x, pSL.y, 4.8, P.coral, {a: aNs, glow: 8});
          drawGlowDot(g, pSR.x, pSR.y, 4.8, P.coral, {a: aNs, glow: 8});
        }
      }

      // ---- 3D LUMINOUS VARIANCE PINCH SURFACE (SEG 08-10!) ----
      if (tRidge3D > 0.008) {
        const uR = ease(tRidge3D);
        const uMax = Math.max(0.18, 4.2 * uR);

        // Non-linear v mapping clusters quad mesh densely around the razor-sharp ridge m = mu!
        const mapM = (w: number): number => Math.sign(w) * (0.28 * Math.abs(w) + 0.72 * w * w) * 2.1;

        const surfaces: Surface3DSpec[] = [
          {
            fn: (u, w): Vec3 => {
              const mv = mapM(w);
              return [u, mv, s28DensityZ(u, mv)];
            },
            uRange: [0, uMax],
            vRange: [-1, 1],
            opts: {
              nu: 24,
              nv: 30,
              color: P.purple,
              color2: P.cyan,
              wireColor: P.lightCyan,
              wireSt: 0.55,
              a: 0.62 * uR,
              shadeStrength: 0.48,
              zClip: [0, 2.40],
              yMaxScreen: 855,
            },
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Luminous floor pinch envelope curves: m = mu +/- sigma / sqrt(n) in radiant gold!
        const envPos: Vec3[] = [];
        const envNeg: Vec3[] = [];
        for (let i = 0; i <= 36; i++) {
          const uv = mix(0, uMax, i / 36);
          const sVal = s28SigmaOfN(s28NOfU(uv));
          envPos.push([uv, sVal, 0.015]);
          envNeg.push([uv, -sVal, 0.015]);
        }
        drawCurve3D(g, cam, envPos, P.gold, {st: 2.6, a: uR * 0.9, glow: 10});
        drawCurve3D(g, cam, envNeg, P.gold, {st: 2.6, a: uR * 0.9, glow: 10});

        // Glowing ridge crest spine along m = mu soaring upward as n -> 100!
        const crest: Vec3[] = [];
        for (let i = 0; i <= 36; i++) {
          const uv = mix(0, uMax, i / 36);
          crest.push([uv, 0, Math.min(2.38, s28DensityZ(uv, 0))]);
        }
        drawCurve3D(g, cam, crest, P.gold, {st: 3.4, a: uR * 0.96, glow: 14, main: true});

        // Highlight key iso-n cross-section ribs at n = 4, 16, 100
        const ribSpecs: readonly [number, string][] = [
          [1.26, P.cyan],
          [2.52, P.purple],
          [4.20, P.gold],
        ];
        ribSpecs.forEach(([uRib, rCol]) => {
          if (uMax >= uRib - 0.35) {
            const ribA = ease(clamp((uMax - (uRib - 0.35)) / 0.35));
            const ribPts: Vec3[] = [];
            for (let j = 0; j <= 44; j++) {
              const mv = mapM(mix(-1, 1, j / 44));
              ribPts.push([Math.min(uRib, uMax), mv, Math.min(2.38, s28DensityZ(Math.min(uRib, uMax), mv))]);
            }
            drawCurve3D(g, cam, ribPts, rCol, {st: uRib > 4.0 ? 3.8 : 2.2, a: ribA * 0.92, glow: uRib > 4.0 ? 14 : 6});
          }
        });

        // Sample-size tick labels along n-axis (n = 1 front, n = 100 rear)
        const pN1 = cam.project([0, -2.38, 0]);
        const pN100 = cam.project([4.2, -2.38, 0]);
        if (pN1.visible) g.tex(`\\textcolor{${P.cyan}}{n = 1}`, pN1.x, pN1.y + 8, 22, 'formula', {a: uR * 0.9});
        if (pN100.visible && uR > 0.72) {
          g.tex(`\\textcolor{${P.gold}}{n = 100}`, pN100.x + 14, pN100.y + 18, 23, 'formula', {
            a: ease((uR - 0.72) / 0.28),
            glow: 8,
          });
        }

        // Standard-deviation width brace callout along floor funnel at SEG 09
        if (tStdDev > 0.008) {
          const aSD = ease(tStdDev);
          const uMid = 2.52;
          const sigMid = s28SigmaOfN(s28NOfU(uMid));
          const pA = cam.project([uMid, -sigMid, 0.03]);
          const pB = cam.project([uMid, sigMid, 0.03]);
          if (pA.visible && pB.visible) {
            g.line([pA.x, pA.y, pB.x, pB.y], P.gold, 3.0, aSD, false, false, false, 10);
            drawGlowDot(g, pA.x, pA.y, 4.4, P.gold, {a: aSD, glow: 8});
            drawGlowDot(g, pB.x, pB.y, 4.4, P.gold, {a: aSD, glow: 8});
          }
        }

        // Radiant peak focus beacon at n = 100 during SEG 10
        if (tDrain > 0.008) {
          const aDr = ease(tDrain);
          const pPeak = cam.project([4.2, 0, Math.min(2.38, s28DensityZ(4.2, 0))]);
          if (pPeak.visible) {
            drawRing(g, pPeak.x, pPeak.y, 16, P.green, {st: 2.4, a: aDr, glow: 12});
            drawGlowDot(g, pPeak.x, pPeak.y, 5.5, P.gold, {a: aDr, glow: 14});
          }
          safeText(g, 'Large Samples Drain Randomness', 535, 814, 24, 'anchor', {
            color: P.green,
            a: aDr,
            weight: 700,
          });
        }
      }
    }

    // ---- RIGHT ALGEBRAIC DERIVATION LEDGER (cx = 1465, pure floating g.tex, ZERO boxes!) ----
    const rx = 1465;

    // Row 1 (y = 198): Starting variance inquiry -> definition expansion (phaseSwap)
    const [qOut, defIn] = phaseSwap(tVarSetup);
    if (tNoisy > 0.008 && qOut > 0.008) {
      g.tex(`\\operatorname{var}(\\textcolor{${P.gold}}{M_n}) = \\; ?`, rx, 198, 38, 'formula', {
        color: P.white,
        a: clamp(tNoisy * 1.4) * qOut,
        write: tNoisy,
        glow: 10,
      });
    }
    if (defIn > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.gold}}{M_n}) = \\operatorname{var}\\!\\left(\\frac{X_1 + \\cdots + X_n}{n}\\right)`,
        rx,
        198,
        32,
        'formula',
        {color: P.white, a: defIn, glow: 10},
      );
    }

    // Row 2 (y = 312..392): Critical Independence Spark (SEG 04)
    if (tIndep > 0.008) {
      const aI = ease(tIndep);
      g.line([1140, 272, 1790, 272], P.axis, 1.2, aI * 0.5, false, false, true);
      drawGlowDot(g, 1344, 312, 6.0, P.green, {a: aI, glow: 12});
      safeText(g, 'Independence Spark', 1492, 312, 23, 'anchor', {
        color: P.green,
        a: aI,
        weight: 700,
      });
      g.tex(
        `\\operatorname{var}\\!\\left(\\sum_{i=1}^{n} X_i\\right) \\;=\\; \\sum_{i=1}^{n} \\operatorname{var}(X_i)`,
        rx,
        382,
        31,
        'formula',
        {color: P.white, a: clamp(tIndep * 1.4), write: tIndep, glow: 10},
      );
    }

    // Row 3 (y = 468..542): Quadratic Scaling Law 1/n -> 1/n^2 (SEG 05)
    if (tQuad > 0.008) {
      const aQ = ease(tQuad);
      g.line([1140, 442, 1790, 442], P.axis, 1.2, aQ * 0.5, false, false, true);
      drawGlowDot(g, 1344, 478, 6.0, P.gold, {a: aQ, glow: 12});
      safeText(g, 'Quadratic Scaling', 1484, 478, 23, 'anchor', {
        color: P.gold,
        a: aQ,
        weight: 700,
      });
      g.tex(
        `\\operatorname{var}\\!\\left(\\frac{S}{\\textcolor{${P.gold}}{n}}\\right) \\;=\\; \\frac{1}{\\textcolor{${P.gold}}{n^2}}\\,\\operatorname{var}(S)`,
        rx,
        542,
        31,
        'formula',
        {color: P.white, a: clamp(tQuad * 1.4), write: tQuad, glow: 10},
      );
    }

    // Row 4 (y = 668): Strictly Disjoint phaseSwap Chain -> Final Variance Collapse Lock!
    const [c1Out, c2In] = phaseSwap(tNSig);
    const [c2Out, c3In] = phaseSwap(tFinalVar);

    if (tCombine > 0.008) {
      g.line([1120, 604, 1810, 604], P.gold, 1.5, ease(tCombine) * 0.56, false, false, false, 6);
    }

    const v1 = ease(tCombine) * c1Out;
    if (v1 > 0.008) {
      g.tex(
        `\\operatorname{var}(M_n) \\;=\\; \\frac{1}{\\textcolor{${P.gold}}{n^2}} \\sum_{i=1}^{n} \\operatorname{var}(X_i)`,
        rx,
        674,
        33,
        'formula',
        {color: P.white, a: v1, glow: 12},
      );
    }

    const v2 = c2In * c2Out;
    if (v2 > 0.008) {
      g.tex(
        `\\operatorname{var}(M_n) \\;=\\; \\frac{n\\,\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{n^2}}`,
        rx,
        674,
        40,
        'formula',
        {color: P.white, a: v2, glow: 12},
      );
    }

    if (c3In > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.gold}}{M_n}) \\;=\\; \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{n}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`,
        rx,
        674,
        40,
        'formula',
        {color: P.white, a: c3In, glow: 14},
      );
      g.line([1205, 730, 1725, 730], P.green, 2.4, c3In * 0.85, false, false, false, 10);
    }

    // Row 5 (y = 796): Standard Deviation Width Scaling sigma / sqrt(n) (SEG 09)
    if (tStdDev > 0.008) {
      g.tex(
        `\\sigma_{M_n} \\;=\\; \\frac{\\textcolor{${P.purple}}{\\sigma}}{\\textcolor{${P.gold}}{\\sqrt{n}}}`,
        rx,
        796,
        34,
        'formula',
        {color: P.white, a: clamp(tStdDev * 1.4), write: tStdDev, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s29: Three-Line Proof of the Weak Law of Large Numbers
  // frames=3873, speechFrames=3834, holdFrames=0, maxAnimFinish<=3800
  // --------------------------------------------------------------------------
  s29_wlln_chebyshev_proof: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3800 << 3813)
    const tAxis = onAt(b, 354, 88); // SEG 02: "bound the probability that sample mean M_n..."
    const tWalls = onAt(b, 509, 88); // SEG 02: "...lands epsilon or more away from true mean mu"
    const tL1Tag = onAt(b, 743, 66); // SEG 03: "Line one: apply Chebyshev's inequality directly to M_n"
    const tL1Eq = onAt(b, 1069, 104); // SEG 04: "P(|M_n - mu| >= eps) <= var(M_n) / eps^2"
    const tL2Tag = onAt(b, 1558, 66); // SEG 05: "Line two: substitute var(M_n) = sigma^2 / n"
    const tL2Sub = onAt(b, 1666, 76); // SEG 05: "var(M_n) = sigma^2 / n"
    const tL2Eq = onAt(b, 1924, 104); // SEG 06: "upper bound immediately becomes sigma^2 / (n eps^2)"
    const tL3Tag = onAt(b, 2154, 66); // SEG 07: "Line three: hold positive eps fixed and send n to infinity"
    const tPinchN = onAt(b, 2339, 340); // SEG 07-08: live n climb 4 -> 500 pinching density inside walls! (settles 2679)
    const tPlunge = onAt(b, 2756, 120); // SEG 08: "sigma^2 / (n eps^2) plunges to zero" (settles 2876)
    const tSqueeze = onAt(b, 3148, 100); // SEG 09: "tail probability P(|M_n - mu| >= eps) converges to zero"
    const tWllnLock = onAt(b, 3575, 108); // SEG 10: "M_n converges in probability to mu" (settles 3683)
    const tWllnTitle = onAt(b, 3725, 50); // SEG 10: "proving the Weak Law of Large Numbers" (settles 3775 < 3778!)

    // ---- Top Minimalist Header (swaps to WLLN only when spoken at SEG 10!) ----
    const [hdr1Out, hdr2In] = phaseSwap(tWllnTitle);
    if (hdr1Out > 0.008) {
      safeText(g, 'Three-Line Proof', 960, 54, 34, 'anchor', {
        color: P.white,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'The Weak Law of Large Numbers', 960, 54, 36, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // Subtle vertical hairline dividing geometric pinch stage (left) from 3-line proof ledger (right)
    g.line([922, 118, 922, 820], P.axis, 1.4, intro * 0.52);

    // ---- LEFT HERO STAGE: Live Pinching M_n Density Inside Fixed Golden Walls mu +/- eps ----
    const ax = createAxes2D({
      x0: 112,
      x1: 866,
      y0: 572,
      y1: 215,
      xRange: [-3.1, 3.1],
      yRange: [0, 3.0],
    });
    const epsVal = 1.05;
    const pxMu = ax.px(0);
    const pxL = ax.px(-epsVal);
    const pxR = ax.px(epsVal);

    // Smooth log-scale n growth from n = 4 -> n = 500 during Line 3!
    const uPinch = ease(tPinchN);
    const nLive = Math.exp(mix(Math.log(4), Math.log(500), uPinch));
    const nDisp = Math.round(nLive);
    // Exact sigma / sqrt(n) pinch (at n=4 -> sig=0.82; at n=500 -> sig=0.073 -> tails visually drain to 0!)
    const sigLive = 1.64 / Math.sqrt(nLive);
    const peakLive = mix(1.05, 2.86, uPinch);
    const pdfLive = (x: number) => peakLive * Math.exp(-0.5 * (x / sigLive) ** 2);

    if (tAxis > 0.008) {
      const aAx = ease(tAxis);
      // Clean horizontal axis & cyan mean fulcrum
      g.line([ax.x0, ax.y0, ax.x1 + 16, ax.y0], P.gloss, 2.4, aAx * 0.9, true, true);
      g.line([pxMu, ax.y0, pxMu, ax.y1 + 8], P.cyan, 1.6, aAx * 0.45, false, false, true);
      drawFulcrum(g, pxMu, ax.y0, {w: 20, h: 15, color: P.cyan, a: aAx, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, ax.y0 + 38, 28, 'formula', {a: aAx, glow: 8});

      // Central density body inside [mu - eps, mu + eps] (smooth cyan -> emerald as mass locks in!)
      const [cCenter, gCenter] = crossfade(tSqueeze);
      if (cCenter > 0.01) {
        drawShadedUnder(g, ax, pdfLive, -epsVal, epsVal, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.28,
          a: aAx * cCenter,
          steps: 72,
          lineColor: P.cyan,
          st: 3.4,
          glow: 10,
        });
      }
      if (gCenter > 0.01) {
        drawShadedUnder(g, ax, pdfLive, -epsVal, epsVal, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.34,
          a: aAx * gCenter,
          steps: 72,
          lineColor: P.green,
          st: 3.6,
          glow: 12,
        });
      }

      // Outer tails beyond mu +/- eps: cyan before walls drop, crossfading smoothly to coral!
      const [cTail, coralTail] = crossfade(tWalls);
      if (cTail > 0.01) {
        drawShadedUnder(g, ax, pdfLive, -3.05, -epsVal, P.cyan, {fillAlpha: 0.22, a: aAx * cTail, steps: 32, lineColor: P.cyan, st: 2.8});
        drawShadedUnder(g, ax, pdfLive, epsVal, 3.05, P.cyan, {fillAlpha: 0.22, a: aAx * cTail, steps: 32, lineColor: P.cyan, st: 2.8});
      }
      if (coralTail > 0.01) {
        drawShadedUnder(g, ax, pdfLive, -3.05, -epsVal, P.coral, {
          fillAlpha: 0.44,
          a: aAx * coralTail,
          steps: 36,
          lineColor: P.coral,
          st: 3.4,
          glow: 12,
        });
        drawShadedUnder(g, ax, pdfLive, epsVal, 3.05, P.coral, {
          fillAlpha: 0.44,
          a: aAx * coralTail,
          steps: 36,
          lineColor: P.coral,
          st: 3.4,
          glow: 12,
        });
      }

      // Live sample-size counter n above curve (shows n = 4 -> 500 during Line 3!)
      g.tex(`\\textcolor{${P.gold}}{n = ${nDisp}}`, 235, 224, 28, 'formula', {
        a: aAx,
        glow: 8,
      });
    }

    // ---- FIXED GOLDEN ACCURACY WALLS mu - eps and mu + eps (SEG 02) ----
    if (tWalls > 0.008) {
      const uW = ease(tWalls);
      const yCur = mix(ax.y1, ax.y0, uW);
      g.line([pxL, ax.y1, pxL, yCur], P.gold, 3.2, uW, false, true, false, 12);
      g.line([pxR, ax.y1, pxR, yCur], P.gold, 3.2, uW, false, true, false, 12);
      drawGlowDot(g, pxL, ax.y0, 5.2, P.gold, {a: uW, glow: 10});
      drawGlowDot(g, pxR, ax.y0, 5.2, P.gold, {a: uW, glow: 10});

      g.tex(`\\textcolor{${P.gold}}{\\mu - \\epsilon}`, pxL, ax.y0 + 38, 25, 'formula', {a: uW, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\mu + \\epsilon}`, pxR, ax.y0 + 38, 25, 'formula', {a: uW, glow: 8});

      // Fixed epsilon caliper below axis
      drawCaliper(g, pxMu + 6, pxR - 4, ax.y0 + 78, P.gold, {jawH: 8, a: uW * 0.88, t: tWalls, st: 2.0, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{\\epsilon}`, (pxMu + pxR) * 0.5, ax.y0 + 106, 23, 'formula', {a: uW});

      // Upper-right coral tail event badge on left stage
      g.tex(`\\textcolor{${P.coral}}{|M_n - \\mu| \\ge \\epsilon}`, 726, 224, 24, 'formula', {
        a: clamp(tWalls * 1.4),
        write: tWalls,
        glow: 8,
      });
    }

    // ---- LOWER-LEFT VANISHING CEILING GAUGE: sigma^2 / (n eps^2) -> 0 (SEG 08-09) ----
    if (tL2Eq > 0.008) {
      const aG = ease(tL2Eq);
      const gx0 = 152;
      const gx1 = 820;
      const gy = 746;
      const barFrac = mix(0.86, 0.015, ease(Math.max(tPinchN * 0.72, tPlunge)));
      g.line([gx0, gy, gx1, gy], P.axis, 1.8, aG * 0.65);
      drawHBar(g, gx0, mix(gx0, gx1, barFrac), gy, 24, P.coral, {
        fill2: P.gold,
        fillAlpha: 0.45,
        a: aG,
        glow: 10,
      });
      g.tex(
        `\\textcolor{${P.gold}}{\\frac{\\sigma^2}{n\\,\\epsilon^2}}`,
        gx0 + 54,
        gy + 46,
        25,
        'formula',
        {a: aG, glow: 8},
      );
      safeText(g, 'Chebyshev Tail Ceiling', 565, gy + 46, 21, 'gloss', {
        color: P.gloss,
        a: aG * 0.9,
      });
      if (tPlunge > 0.008) {
        drawGlowDot(g, gx0 + 6, gy, 6.0, P.green, {a: ease(tPlunge), glow: 14});
        g.tex(`\\textcolor{${P.green}}{\\to 0}`, gx0 + 138, gy + 46, 25, 'formula', {
          a: ease(tPlunge),
          glow: 10,
        });
      }
    }

    // ---- RIGHT THREE-LINE GOLD PROOF LEDGER (cx = 1405, ZERO boxes!) ----
    const rx = 1405;

    // LINE 1 (y = 166..244): Apply Chebyshev directly to M_n
    if (tL1Tag > 0.008) {
      safeText(g, 'Line 1  ·  Chebyshev on Sample Mean', rx, 162, 23, 'anchor', {
        color: P.gold,
        a: ease(tL1Tag),
        weight: 700,
      });
    }
    if (tL1Eq > 0.008) {
      g.tex(
        `P\\!\\left(\\textcolor{${P.coral}}{|M_n - \\mu| \\ge \\epsilon}\\right) \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\operatorname{var}(M_n)}}{\\textcolor{${P.gold}}{\\epsilon^2}}`,
        rx,
        234,
        35,
        'formula',
        {color: P.white, a: clamp(tL1Eq * 1.4), write: tL1Eq, glow: 12},
      );
    }

    // LINE 2 (y = 330..418): Substitute var(M_n) = sigma^2 / n
    if (tL2Tag > 0.008) {
      g.line([995, 300, 1815, 300], P.axis, 1.2, ease(tL2Tag) * 0.5, false, false, true);
      safeText(g, 'Line 2  ·  Substitute Variance', 1205, 336, 23, 'anchor', {
        color: P.cyan,
        a: ease(tL2Tag),
        weight: 700,
      });
    }
    if (tL2Sub > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}(M_n) = \\frac{\\sigma^2}{n}}`,
        1625,
        336,
        26,
        'formula',
        {a: clamp(tL2Sub * 1.4), write: tL2Sub, glow: 8},
      );
    }
    if (tL2Eq > 0.008) {
      g.tex(
        `P\\!\\left(\\textcolor{${P.coral}}{|M_n - \\mu| \\ge \\epsilon}\\right) \\;\\le\\; \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{n\\,\\epsilon^2}}`,
        rx,
        416,
        37,
        'formula',
        {color: P.white, a: clamp(tL2Eq * 1.4), write: tL2Eq, glow: 12},
      );
    }

    // LINE 3 (y = 508..592): Hold epsilon > 0 fixed, send n -> infinity
    if (tL3Tag > 0.008) {
      g.line([995, 480, 1815, 480], P.axis, 1.2, ease(tL3Tag) * 0.5, false, false, true);
      safeText(g, 'Line 3  ·  Fixed Accuracy, Infinite Sample', rx, 516, 23, 'anchor', {
        color: P.green,
        a: ease(tL3Tag),
        weight: 700,
      });
    }
    if (tPlunge > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{n\\,\\epsilon^2}} \\;=\\; \\textcolor{${P.green}}{0} \\qquad (\\forall\\,\\epsilon > 0)`,
        rx,
        590,
        34,
        'formula',
        {color: P.white, a: clamp(tPlunge * 1.4), write: tPlunge, glow: 12},
      );
    }

    // BOTTOM HERO CONCLUSION (y = 730): phaseSwap from Squeeze Sandwich -> Weak Law Theorem Lock!
    const [sqOut, wllnIn] = phaseSwap(tWllnLock);
    if (tSqueeze > 0.008) {
      g.line([995, 658, 1815, 658], P.gold, 1.6, ease(tSqueeze) * 0.62, false, false, false, 6);
    }
    if (tSqueeze > 0.008 && sqOut > 0.008) {
      g.tex(
        `0 \\;\\le\\; P(|M_n - \\mu| \\ge \\epsilon) \\;\\le\\; \\frac{\\sigma^2}{n\\epsilon^2} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`,
        rx,
        734,
        32,
        'formula',
        {color: P.white, a: clamp(tSqueeze * 1.4) * sqOut, write: tSqueeze, glow: 12},
      );
    }
    if (wllnIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} \\;\\xrightarrow{\\;P\\;}\\; \\textcolor{${P.cyan}}{\\mu}`,
        rx - 190,
        734,
        46,
        'formula',
        {color: P.white, a: wllnIn, glow: 16},
      );
      g.tex(
        `\\lim_{n \\to \\infty} P(|M_n - \\mu| \\ge \\epsilon) = 0`,
        rx + 185,
        734,
        29,
        'formula',
        {color: P.green, a: wllnIn, glow: 12},
      );
      g.line([1040, 788, 1770, 788], P.gold, 2.8, wllnIn * 0.88, false, false, false, 10);
      if (tWllnTitle > 0.008) {
        drawCheckMark(g, 1138, 828, 15, P.green, {st: 3.0, a: ease(tWllnTitle), glow: 10});
        safeText(g, 'Weak Law of Large Numbers Proved', 1425, 828, 25, 'anchor', {
          color: P.gold,
          a: ease(tWllnTitle),
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s30: What the Weak Law Guarantees and What It Does Not
  // frames=3845, speechFrames=3806, holdFrames=0, maxAnimFinish<=3765
  // --------------------------------------------------------------------------
  s30_wlln_meaning_and_precision: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3765 << 3785)
    const tNeverNeed = onAt(b, 451, 76); // SEG 02: "what we NEVER needed to assume"
    const tShape1 = onAt(b, 710, 64); // SEG 03: "need not be bell shaped"
    const tShape2 = onAt(b, 775, 64); // SEG 03: "symmetric"
    const tShape3 = onAt(b, 835, 64); // SEG 03: "continuous"
    const tShape4 = onAt(b, 895, 64); // SEG 03: "or bounded"
    const tOnlyReq = onAt(b, 1022, 88); // SEG 04: "All we required was i.i.d. with finite mu and sigma^2"
    const tStageSwap = onAt(b, 1442, 88); // SEG 05: "Watch two hundred simulated sample mean paths" -> Phase 2!
    const tMarch = onAt(b, 1531, 300); // SEG 05-06: paths march rightward n = 1 -> 200 (settles 1831)
    const tGoldBand = onAt(b, 1855, 88); // SEG 06: "golden accuracy strip mu plus or minus epsilon"
    const tFiniteN = onAt(b, 2454, 92); // SEG 08: "At any finite sample size n, never 100% certainty"
    const tRogue = onAt(b, 2580, 120); // SEG 08: rare coral outlier path strays outside band at finite n! (settles 2700)
    const tUnlucky = onAt(b, 2950, 92); // SEG 09: "astronomically unlucky sample picking only giant penguins"
    const tPromise = onAt(b, 3407, 104); // SEG 10: "convergence in probability"
    const tTolerance = onAt(b, 3622, 96); // SEG 10: "drives that error probability below any tolerance" (settles 3718 << 3785!)

    // ---- Top Minimalist Header ----
    const [hdr1Out, hdr2In] = phaseSwap(tStageSwap);
    if (hdr1Out > 0.008) {
      safeText(g, 'Distribution-Free Generality', 960, 54, 34, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Convergence in Probability  ·  Simulated Ensemble', 960, 54, 33, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    const [ph1Out, ph2In] = phaseSwap(tStageSwap);

    // =========================================================================
    // PHASE 1 (SEG 02-04): Distribution-Free Generality (4 Wild Non-Normal Shapes)
    // =========================================================================
    if (ph1Out > 0.008) {
      if (tNeverNeed > 0.008) {
        safeText(g, 'Assumptions Never Required', 960, 146, 26, 'anchor', {
          color: P.coral,
          a: ease(tNeverNeed) * ph1Out,
          weight: 700,
        });
      }

      const drawPanelBase = (cx: number, label: string, trig: number, drawCurve: (ax: Axes2D, a: number) => void) => {
        if (trig <= 0.008) return;
        const aP = ease(trig) * ph1Out;
        const axP = createAxes2D({
          x0: cx - 155,
          x1: cx + 155,
          y0: 472,
          y1: 274,
          xRange: [-3, 3],
          yRange: [0, 1.0],
        });
        g.line([axP.x0, axP.y0, axP.x1, axP.y0], P.gloss, 2.0, aP * 0.8);
        drawCurve(axP, aP);
        drawCross(g, cx - 115, 534, 12, P.coral, {st: 2.8, a: aP, glow: 8});
        safeText(g, label, cx + 16, 534, 22, 'anchor', {
          color: P.white,
          a: aP,
          weight: 700,
        });
      };

      // 1. Not Bell-Shaped (sharp skewed triangle + hump)
      drawPanelBase(292, 'Bell-Shaped', tShape1, (axP, aP) => {
        const fn = (x: number) => (x < -1.8 || x > 2.4 ? 0 : x < -0.5 ? (x + 1.8) / 1.3 * 0.88 : 0.88 * Math.exp(-0.9 * (x + 0.5)));
        drawShadedUnder(g, axP, fn, -2.9, 2.9, P.cyan, {fillAlpha: 0.24, a: aP, lineColor: P.cyan, st: 3.0, glow: 8});
      });

      // 2. Not Symmetric (bimodal lopsided twin peaks)
      drawPanelBase(738, 'Symmetric', tShape2, (axP, aP) => {
        const fn = (x: number) => 0.84 * Math.exp(-(((x + 1.45) / 0.55) ** 2)) + 0.48 * Math.exp(-(((x - 1.15) / 0.92) ** 2));
        drawShadedUnder(g, axP, fn, -2.9, 2.9, P.purple, {fillAlpha: 0.24, a: aP, lineColor: P.purple, st: 3.0, glow: 8});
      });

      // 3. Not Continuous (discrete irregular stems)
      drawPanelBase(1182, 'Continuous', tShape3, (axP, aP) => {
        const stems: readonly [number, number][] = [
          [-2.2, 0.28],
          [-1.1, 0.78],
          [-0.2, 0.42],
          [0.9, 0.86],
          [2.0, 0.34],
        ];
        stems.forEach(([sx, sh]) => {
          const px = axP.px(sx);
          const py = axP.py(sh);
          g.line([px, axP.y0, px, py], P.gold, 4.2, aP, false, true, false, 8);
          drawGlowDot(g, px, py, 5.5, P.gold, {a: aP, glow: 10});
        });
      });

      // 4. Not Bounded (heavy-tailed algebraic power-law curve)
      drawPanelBase(1628, 'Bounded', tShape4, (axP, aP) => {
        const fn = (x: number) => 0.86 / (1 + 0.9 * x * x);
        drawShadedUnder(g, axP, fn, -2.95, 2.95, P.lightCyan, {fillAlpha: 0.24, a: aP, lineColor: P.lightCyan, st: 3.0, glow: 8});
        // Open-ended arrows indicating unbounded support
        g.line([axP.x0, axP.y0, axP.x0 - 20, axP.y0], P.lightCyan, 2.0, aP * 0.85, true);
        g.line([axP.x1, axP.y0, axP.x1 + 20, axP.y0], P.lightCyan, 2.0, aP * 0.85, true);
      });

      // Only Required: i.i.d. + finite mu + finite sigma^2
      if (tOnlyReq > 0.008) {
        const aReq = ease(tOnlyReq) * ph1Out;
        g.line([240, 626, 1680, 626], P.green, 1.6, aReq * 0.62, false, false, false, 6);
        drawCheckMark(g, 612, 706, 18, P.green, {st: 3.2, a: aReq, glow: 10});
        g.tex(
          `\\text{Only Required:}\\quad \\textcolor{${P.green}}{\\text{i.i.d.}},\\quad \\textcolor{${P.cyan}}{|\\mu| < \\infty},\\quad \\textcolor{${P.purple}}{\\sigma^2 < \\infty}`,
          1015,
          706,
          34,
          'formula',
          {color: P.white, a: clamp(tOnlyReq * 1.4) * ph1Out, write: tOnlyReq, glow: 12},
        );
      }
    }

    // =========================================================================
    // PHASE 2 (SEG 05-10): Live 200-Path Ensemble Marching Into Golden mu +/- eps Corridor
    // =========================================================================
    if (ph2In > 0.008) {
      const ax = createAxes2D({
        x0: 175,
        x1: 1690,
        y0: 662,
        y1: 176,
        xRange: [0, 200],
        yRange: [0.42, 1.58],
      });
      const pyMu = ax.py(S30_MU);
      const pyTop = ax.py(S30_MU + S30_EPS);
      const pyBot = ax.py(S30_MU - S30_EPS);

      // Clean 2D coordinate axes
      drawAxes2D(g, ax, {
        a: ph2In * 0.86,
        xTicks: [50, 100, 150, 200],
        yTicks: [],
        gridAlpha: 0.08,
        axisColor: P.gloss,
      });
      g.tex(`\\textcolor{${P.gloss}}{n}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: ph2In * 0.9});
      g.tex(`\\textcolor{${P.gold}}{M_n}`, ax.x0 - 38, ax.y1 - 8, 28, 'formula', {a: ph2In * 0.95});

      // True mean horizontal cyan target rail
      g.line([ax.x0, pyMu, ax.x1, pyMu], P.cyan, 2.2, ph2In * 0.78, false, false, true, 6);
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, ax.x0 - 36, pyMu, 28, 'formula', {a: ph2In, glow: 8});

      // Golden accuracy corridor [mu - eps, mu + eps] (SEG 06)
      if (tGoldBand > 0.008) {
        const uB = ease(tGoldBand) * ph2In;
        const bx1 = mix(ax.x0, ax.x1, uB);
        g.poly(
          [
            [ax.x0, pyTop],
            [bx1, pyTop],
            [bx1, pyBot],
            [ax.x0, pyBot],
          ],
          {fill: P.gold, fillAlpha: 0.13, a: uB, st: 0, main: false},
        );
        g.line([ax.x0, pyTop, bx1, pyTop], P.gold, 2.4, uB * 0.9, false, false, true, 8);
        g.line([ax.x0, pyBot, bx1, pyBot], P.gold, 2.4, uB * 0.9, false, false, true, 8);
        g.tex(`\\textcolor{${P.gold}}{\\mu + \\epsilon}`, ax.x1 + 66, pyTop, 24, 'formula', {a: uB, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{\\mu - \\epsilon}`, ax.x1 + 66, pyBot, 24, 'formula', {a: uB, glow: 8});
      }

      // Simulated sample-mean ensemble marching smoothly rightward (SEG 05-06)
      if (tMarch > 0.008) {
        const uM = ease(tMarch);
        const maxSeg = Math.max(1, Math.floor(uM * S30_N_STEPS));
        const subFrac = uM * S30_N_STEPS - maxSeg;
        const [cyanP, goldP] = crossfade(tGoldBand);
        const dimEnsemble = mix(1.0, 0.56, ease(tRogue));

        S30_PATHS.forEach((sp, pIdx) => {
          if (sp.rogue) return;
          const pts: Point[] = [];
          for (let s = 0; s <= maxSeg; s++) {
            const nv = mix(1, 200, s / S30_N_STEPS);
            const mv = clamp((sp.vals[s] - 0.44) / 1.12) * 1.12 + 0.44;
            pts.push([ax.px(nv), ax.py(mv)]);
          }
          if (maxSeg < S30_N_STEPS && subFrac > 0.01) {
            const nv = mix(1, 200, (maxSeg + subFrac) / S30_N_STEPS);
            const mv = mix(sp.vals[maxSeg], sp.vals[maxSeg + 1], subFrac);
            pts.push([ax.px(nv), ax.py(clamp((mv - 0.44) / 1.12) * 1.12 + 0.44)]);
          }
          if (pts.length >= 2) {
            const baseA = (pIdx % 4 === 0 ? 0.42 : 0.24) * ph2In * dimEnsemble;
            if (cyanP > 0.01) {
              g.path(pts, P.cyan, 1.5, baseA * cyanP, false, false, 0);
            }
            if (goldP > 0.01) {
              g.path(pts, P.gold, 1.6, baseA * goldP, false, false, 0);
            }
          }
        });

        // Crisp subtle ensemble label in upper-left open zone
        g.tex(`\\textcolor{${P.gloss}}{200\\;\\text{simulated } M_n\\text{ paths}}`, 365, 168, 22, 'formula', {
          a: ph2In * ease(tMarch) * 0.88,
        });
      }

      // ---- Finite-n Inspection Curtain & Rare Coral Outlier Spark (SEG 08-09) ----
      const nSlice = 140;
      const sxSlice = ax.px(nSlice);
      if (tFiniteN > 0.008) {
        const aF = ease(tFiniteN) * ph2In;
        g.line([sxSlice, ax.y1 + 6, sxSlice, ax.y0], P.white, 1.8, aF * 0.65, false, false, true);
        g.tex(`\\textcolor{${P.white}}{\\text{finite } n}`, sxSlice, ax.y1 - 12, 23, 'formula', {a: aF, glow: 6});
      }

      if (tRogue > 0.008) {
        const roguePath = S30_PATHS[S30_PATHS.length - 1];
        const uR = ease(tRogue);
        const rMax = Math.max(1, Math.floor(uR * S30_N_STEPS));
        const rPts: Point[] = [];
        for (let s = 0; s <= rMax; s++) {
          const nv = mix(1, 200, s / S30_N_STEPS);
          rPts.push([ax.px(nv), ax.py(roguePath.vals[s])]);
        }
        if (rPts.length >= 2) {
          g.path(rPts, P.coral, 3.2, uR * ph2In * 0.95, true, false, 10);
        }
        // Highlight the blazing coral spark outside mu + eps at finite n = 140!
        if (uR > 0.65) {
          const sparkA = ease((uR - 0.65) / 0.35) * ph2In;
          const sIdx = Math.round(0.70 * S30_N_STEPS);
          const sparkY = ax.py(roguePath.vals[sIdx]);
          drawRing(g, sxSlice, sparkY, 16, P.coral, {st: 2.6, a: sparkA, glow: 14});
          drawGlowDot(g, sxSlice, sparkY, 6.4, P.coral, {a: sparkA, glow: 16});

          if (tUnlucky > 0.008) {
            const aUn = ease(tUnlucky) * ph2In;
            safeText(g, 'Rare Extreme Sample Still Possible', 945, 212, 24, 'anchor', {
              color: P.coral,
              a: aUn,
              weight: 700,
            });
            drawCalloutArc(g, [1135, 224], [sxSlice - 18, sparkY - 10], {
              bend: -0.14,
              color: P.coral,
              st: 2.2,
              a: aUn * 0.88,
              t: tUnlucky,
              glow: 8,
            });
          }
        }
      }

      // ---- BOTTOM MATHEMATICAL HONESTY STRIP (SEG 10, y = 784 << 885) ----
      if (tPromise > 0.008) {
        const aPr = ease(tPromise) * ph2In;
        g.line([190, 728, 1730, 728], P.axis, 1.3, aPr * 0.55);
        drawCross(g, 330, 788, 13, P.coral, {st: 2.8, a: aPr, glow: 8});
        safeText(g, 'Never Deterministic Certainty', 552, 788, 24, 'anchor', {
          color: P.coral,
          a: aPr,
          weight: 700,
        });
        drawCheckMark(g, 926, 788, 15, P.green, {st: 3.0, a: aPr, glow: 10});
        g.tex(
          `\\textcolor{${P.green}}{P(|M_n - \\mu| \\ge \\epsilon) \\le \\epsilon'}\\quad (\\text{large } n)`,
          1310,
          788,
          31,
          'formula',
          {color: P.white, a: clamp(tPromise * 1.4) * ph2In, write: tPromise, glow: 12},
        );
      }

      if (tTolerance > 0.008) {
        const aTol = ease(tTolerance) * ph2In;
        g.line([1050, 828, 1570, 828], P.green, 2.2, aTol * 0.82, false, false, false, 8);
      }
    }
  },

  // --------------------------------------------------------------------------
  // s31: From WLLN to Empirical Frequencies
  // frames=4013, speechFrames=3974, holdFrames=0, maxAnimFinish<=3930
  // (ZERO "Next:" or "Act N" bumpers anywhere!)
  // --------------------------------------------------------------------------
  s31_empirical_frequency_bridge: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act4_sheet.txt (all settle <= 3930 << 3953)
    const tWllnRef = onAt(b, 169, 76); // SEG 01: "celebrated special case drop straight out of the Weak Law"
    const tTrials = onAt(b, 444, 112); // SEG 02: "Repeat an independent experiment n times"
    const tIndBits = onAt(b, 766, 96); // SEG 03: "Let X_i be the Bernoulli indicator"
    const tPiecewise = onAt(b, 923, 96); // SEG 03: "one if event A happens, zero otherwise"
    const tBernMu = onAt(b, 1243, 84); // SEG 04: "mean mu equal to probability p = P(A)"
    const tBernVar = onAt(b, 1435, 84); // SEG 04: "and variance p(1 - p)"
    const tGaugeOpen = onAt(b, 1650, 92); // SEG 05: "What does sample mean M_n represent here"
    const tHitsEq = onAt(b, 1939, 96); // SEG 06: "counts hits of event A, dividing by n yields empirical frequency"
    const tGaugeTrace = onAt(b, 1964, 240); // SEG 06: live running empirical frequency trace (settles 2204)
    const tEpsBand = onAt(b, 2528, 84); // SEG 08: "For any positive epsilon"
    const tPlugWlln = onAt(b, 2614, 112); // SEG 08: "P(|M_n - p| >= eps) <= p(1-p)/(n eps^2)"
    const tFreqConv = onAt(b, 3221, 96); // SEG 09: "empirical frequency converges in probability to true p"
    const tAxioms = onAt(b, 3437, 84); // SEG 09: "uniting our axioms with real world counting"
    const tPollBridge = onAt(b, 3752, 96); // SEG 10: "designing a real national poll" (settles 3848 << 3953!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Empirical Frequency and the Weak Law', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Subtle top WLLN reminder formula
    if (tWllnRef > 0.008) {
      g.tex(
        `\\text{WLLN:}\\quad P(|M_n - \\mu| \\ge \\epsilon) \\;\\le\\; \\frac{\\sigma^2}{n\\,\\epsilon^2}`,
        960,
        118,
        26,
        'formula',
        {color: P.gloss, a: clamp(tWllnRef * 1.4) * 0.88, write: tWllnRef, glow: 6},
      );
    }

    // Subtle vertical divider between Left live Bernoulli stream/gauge and Right algebra ledger
    g.line([1125, 162, 1125, 836], P.axis, 1.4, intro * 0.52);

    // ---- UPPER-LEFT STAGE: Bernoulli Indicator Pulse Stream (x = 120..1075, y = 196..350) ----
    if (tTrials > 0.008) {
      const aTr = ease(tTrials);
      const sx0 = 152;
      const sx1 = 1045;
      const yHit = 248;
      const yMiss = 312;

      safeText(g, 'Independent Trials', 598, 192, 22, 'anchor', {
        color: P.lightCyan,
        a: aTr * 0.92,
        weight: 700,
      });

      // Horizontal baseline tracks for 1 (hit) and 0 (miss)
      g.line([sx0 - 10, yHit, sx1 + 10, yHit], P.gold, 1.2, aTr * ease(tIndBits) * 0.35, false, false, true);
      g.line([sx0 - 10, yMiss, sx1 + 10, yMiss], P.axis, 1.2, aTr * 0.55);

      if (tIndBits > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{1}`, sx0 - 38, yHit, 24, 'formula', {a: ease(tIndBits), glow: 8});
        g.tex(`\\textcolor{${P.gloss}}{0}`, sx0 - 38, yMiss, 24, 'formula', {a: ease(tIndBits)});
      }

      const [neutA, bitA] = crossfade(tIndBits);
      for (let i = 0; i < 24; i++) {
        const stag = ease(clamp(tTrials * 1.45 - (i / 24) * 0.45));
        if (stag <= 0.01) continue;
        const px = mix(sx0, sx1, i / 23);
        const isHit = S31_BITS[i] === 1;
        const py = isHit ? mix(yMiss, yHit, ease(tIndBits)) : yMiss;

        if (neutA > 0.01) {
          g.dot(px, yMiss, 5.2, P.cyan, stag * neutA * 0.78);
        }
        if (bitA > 0.01) {
          if (isHit) {
            g.line([px, yMiss, px, py], P.gold, 2.2, stag * bitA * 0.72, false, false, false, 6);
            drawGlowDot(g, px, py, 7.6, P.gold, {a: stag * bitA, glow: 12});
          } else {
            drawRing(g, px, py, 5.8, P.gloss, {st: 1.8, a: stag * bitA * 0.65, glow: 0});
          }
        }
      }
    }

    // ---- LOWER-LEFT STAGE: Live Running Empirical Frequency Gauge M_n = hits / n ----
    const axG = createAxes2D({
      x0: 175,
      x1: 1055,
      y0: 716,
      y1: 448,
      xRange: [1, 120],
      yRange: [0, 1.0],
    });
    const pyP = axG.py(S31_TRUE_P);

    if (tGaugeOpen > 0.008) {
      const aG = ease(tGaugeOpen);
      drawAxes2D(g, axG, {
        a: aG * 0.88,
        xTicks: [30, 60, 90, 120],
        yTicks: [0, 0.5, 1],
        yFmt: (v) => v.toFixed(1),
        gridAlpha: 0.08,
        axisColor: P.gloss,
      });
      g.tex(`\\textcolor{${P.gloss}}{n}`, axG.x1 + 32, axG.y0, 24, 'formula', {a: aG * 0.9});
      g.tex(`\\textcolor{${P.gold}}{M_n}`, axG.x0, axG.y1 - 38, 25, 'formula', {a: aG * 0.95});

      // True probability cyan dashed line p = 0.35 (arrow=false!)
      g.line([axG.x0, pyP, axG.x1, pyP], P.cyan, 2.2, aG * 0.86, false, false, true, 8);
      g.tex(`\\textcolor{${P.cyan}}{p}`, axG.x1 + 28, pyP, 26, 'formula', {a: aG, glow: 8});
    }

    if (tHitsEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} = \\frac{X_1 + \\cdots + X_n}{n} = \\frac{\\text{hits of } A}{n}`,
        615,
        396,
        30,
        'formula',
        {color: P.white, a: clamp(tHitsEq * 1.4), write: tHitsEq, glow: 10},
      );
    }

    // Golden epsilon corridor around true probability p (SEG 08)
    if (tEpsBand > 0.008) {
      const uE = ease(tEpsBand);
      const epsG = 0.11;
      const yT = axG.py(S31_TRUE_P + epsG);
      const yB = axG.py(S31_TRUE_P - epsG);
      const bx1 = mix(axG.x0, axG.x1, uE);
      g.poly(
        [
          [axG.x0, yT],
          [bx1, yT],
          [bx1, yB],
          [axG.x0, yB],
        ],
        {fill: P.gold, fillAlpha: 0.14, a: uE, st: 0, main: false},
      );
      g.line([axG.x0, yT, bx1, yT], P.gold, 1.8, uE * 0.82, false, false, true, 6);
      g.line([axG.x0, yB, bx1, yB], P.gold, 1.8, uE * 0.82, false, false, true, 6);
    }

    // Animated golden running empirical frequency path homing onto p = 0.35!
    if (tGaugeTrace > 0.008) {
      const uT = ease(tGaugeTrace);
      const maxIdx = Math.max(1, Math.floor(uT * (S31_RUNNING_FREQ.length - 1)));
      const pts: Point[] = [];
      for (let i = 0; i <= maxIdx; i++) {
        pts.push([axG.px(i + 1), axG.py(S31_RUNNING_FREQ[i])]);
      }
      if (pts.length >= 2) {
        g.path(pts, P.gold, 3.0, ease(tGaugeOpen) * 0.96, true, false, 10);
      }
      const tip = pts[pts.length - 1];
      drawGlowDot(g, tip[0], tip[1], 5.6, P.gold, {a: ease(tGaugeOpen), glow: 14});
    }

    if (tAxioms > 0.008) {
      const aAx = ease(tAxioms);
      drawCheckMark(g, 336, 804, 14, P.green, {st: 2.8, a: aAx, glow: 8});
      safeText(g, 'Axioms United With Real-World Counting', 626, 804, 24, 'anchor', {
        color: P.green,
        a: aAx,
        weight: 700,
      });
    }

    // ---- RIGHT ALGEBRAIC BRIDGE LEDGER (cx = 1500, ZERO boxes!) ----
    const rx = 1500;

    // Indicator piecewise definition (SEG 03)
    if (tPiecewise > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X_i} = \\begin{cases} \\textcolor{${P.gold}}{1}, & \\text{if } A \\text{ occurs} \\\\ \\textcolor{${P.gloss}}{0}, & \\text{otherwise} \\end{cases}`,
        rx,
        252,
        29,
        'formula',
        {color: P.white, a: clamp(tPiecewise * 1.4), write: tPiecewise, glow: 10},
      );
    }

    // Bernoulli mean & variance (SEG 04)
    if (tBernMu > 0.008) {
      g.line([1185, 344, 1815, 344], P.axis, 1.2, ease(tBernMu) * 0.5, false, false, true);
      g.tex(
        `\\textcolor{${P.cyan}}{\\mu = \\mathbb{E}[X_i] = p = P(A)}`,
        rx,
        396,
        29,
        'formula',
        {a: clamp(tBernMu * 1.4), write: tBernMu, glow: 10},
      );
    }
    if (tBernVar > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\sigma^2 = \\operatorname{var}(X_i) = p(1 - p)}`,
        rx,
        464,
        29,
        'formula',
        {a: clamp(tBernVar * 1.4), write: tBernVar, glow: 10},
      );
    }

    // Plugging into WLLN -> Bernoulli Tail Bound (SEG 08)
    if (tPlugWlln > 0.008) {
      const aP = ease(tPlugWlln);
      g.line([1185, 518, 1815, 518], P.gold, 1.5, aP * 0.58, false, false, false, 6);
      g.tex(
        `P\\!\\left(\\textcolor{${P.coral}}{|M_n - p| \\ge \\epsilon}\\right) \\;\\le\\; \\frac{\\textcolor{${P.purple}}{p(1 - p)}}{\\textcolor{${P.gold}}{n\\,\\epsilon^2}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`,
        rx,
        594,
        33,
        'formula',
        {color: P.white, a: clamp(tPlugWlln * 1.4), write: tPlugWlln, glow: 14},
      );
    }

    // Empirical frequency convergence in probability lock (SEG 09)
    if (tFreqConv > 0.008) {
      const aF = ease(tFreqConv);
      g.tex(
        `\\frac{\\textcolor{${P.gold}}{\\text{hits of } A}}{n} \\;\\xrightarrow{\\;P\\;}\\; \\textcolor{${P.cyan}}{P(A)}`,
        rx,
        712,
        36,
        'formula',
        {color: P.white, a: clamp(tFreqConv * 1.4), write: tFreqConv, glow: 14},
      );
      g.line([1245, 764, 1755, 764], P.green, 2.4, aF * 0.85, false, false, false, 10);
    }

    // Clean bridge phrase for national polling (SEG 10 — ZERO "Act 5" or "Next:" bumper!)
    if (tPollBridge > 0.008) {
      safeText(g, 'Engine for National Polling Design', rx, 814, 24, 'anchor', {
        color: P.gold,
        a: ease(tPollBridge),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s32: 300gsm Archival Cotton-Paper Plate #2 · Convergence & Weak Law Codex (§§5.2–5.3)
  // frames=4494, speechFrames=4398
  // - EXCLUSIVELY PAPER_INK.* inside the plate + ink: 'fountain' on ALL g.tex
  // - ALL motion settles STRICTLY BEFORE floor(0.65 * 4494) = 2921!
  //   (final cue tRightCol settles at f = 2912 < 2921 -> 60f settled shimmer = 0!)
  // --------------------------------------------------------------------------
  s32_convergence_wlln_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    // Word-locked cues strictly settling before 0.65 * 4494 = 2921!
    const tLeftDet = onAt(b, 440, 84); // SEG 02-03: left column deterministic a_n -> a (settles 524)
    const tLeftProb = onAt(b, 1065, 84); // SEG 04: convergence in probability Y_n ->P a (settles 1149)
    const tLeftQuant = onAt(b, 1590, 84); // SEG 05: nested eps & eps' quantifier band (settles 1674)
    const tLeftSpike = onAt(b, 2110, 84); // SEG 06: vermilion heavy-spike warning Y_n in {0, n} (settles 2194)
    const tLeftMoments = onAt(b, 2575, 84); // SEG 07: E[Y_n]=1 & E[Y_n^2]=n->inf divergence (settles 2659)
    const tRightCol = onAt(b, 2816, 96); // SEG 08-10: right column 3-line WLLN proof & watercolor ridge (settles 2912 < 2921!)

    // Full-Frame 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y=885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 1952);

    // Top Header & Double Archival Booktabs Rule
    safeText(g, 'Plate II  ·  Convergence & Weak Law Codex', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 19  ·  §§ 5.2–5.3', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 701});

    // Center Vertical Spine spanning the full two-column monograph (y = 146..776)
    if (tLeftDet > 0.005) {
      g.inkLine([960, py + 82, 960, py + ph - 74], INK.faintRule, {
        st: 1.4,
        a: tLeftDet * 0.65,
        t: tLeftDet,
        wobble: 0.22,
        wetTip: false,
        seed: 703,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..938, y = 146..776): Deterministic vs In-Prob + Heavy-Spike Warning
    // =========================================================================
    if (tLeftDet > 0.005) {
      g.watercolor([px + 48, py + 82, 788, 632], INK.prussianWash, {a: tLeftDet * 0.068, t: tLeftDet, seed: 709});
      safeText(g, '(I)  Convergence in Probability', px + 64, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftDet,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Section 5.3', px + 816, py + 108, 20, 'gloss', {
        color: INK.sepia,
        a: tLeftDet * 0.88,
        align: 'right',
      });

      // Top-Left Deterministic Capture Band (y = py + 132..py + 226)
      g.watercolor([px + 66, py + 132, 750, 88], INK.prussianWash, {a: tLeftDet * 0.14, t: tLeftDet, seed: 713});
      safeText(g, 'Deterministic Limit', px + 82, py + 152, 20, 'gloss', {
        color: INK.prussian,
        a: tLeftDet,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{a_n \\to a} \\;:\\; \\forall\\,\\textcolor{${INK.ochre}}{\\epsilon} > 0,\\; \\exists\\,n_0\\text{ s.t. } |a_n - a| \\le \\textcolor{${INK.ochre}}{\\epsilon}\\;\\;(\\forall\\,n \\ge n_0)`,
        544,
        py + 190,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftDet * 1.3), write: tLeftDet, ink: 'fountain'},
      );
    }

    // Convergence in Probability Hero Formula (SEG 04, y = py + 236..py + 332)
    if (tLeftProb > 0.005) {
      g.watercolor([px + 66, py + 236, 750, 92], INK.goldWash, {a: tLeftProb * 0.24, t: tLeftProb, seed: 719});
      safeText(g, 'Convergence in Probability', px + 82, py + 256, 20, 'gloss', {
        color: INK.ochre,
        a: tLeftProb,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{Y_n \\xrightarrow{\\;P\\;} a} \\;\\Longleftrightarrow\\; \\lim_{n \\to \\infty} \\textcolor{${INK.vermilion}}{P(|Y_n - a| \\ge \\epsilon)} = 0`,
        544,
        py + 298,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tLeftProb * 1.3), write: tLeftProb, ink: 'fountain'},
      );
    }

    // Nested eps - eps' Quantifier Band (SEG 05, y = py + 344..py + 454)
    if (tLeftQuant > 0.005) {
      g.watercolor([px + 66, py + 344, 750, 108], INK.emeraldWash, {a: tLeftQuant * 0.16, t: tLeftQuant, seed: 727});
      g.tex(
        `\\forall\\,\\textcolor{${INK.ochre}}{\\epsilon} > 0,\\; \\forall\\,\\textcolor{${INK.emerald}}{\\epsilon'} > 0,\\; \\exists\\,n_0:\\; \\forall\\,n \\ge n_0,\\; P(|Y_n - a| \\ge \\textcolor{${INK.ochre}}{\\epsilon}) \\le \\textcolor{${INK.emerald}}{\\epsilon'}`,
        544,
        py + 378,
        19,
        'formula',
        {color: INK.carbon, a: clamp(tLeftQuant * 1.3), write: tLeftQuant, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.ochre}}{\\epsilon}\\;:\\;\\text{spatial band accuracy} \\qquad\\cdot\\qquad \\textcolor{${INK.emerald}}{\\epsilon'}\\;:\\;\\text{allowable failure prob.}`,
        544,
        py + 428,
        19,
        'formula',
        {color: INK.sepia, a: clamp(tLeftQuant * 1.3), write: tLeftQuant, ink: 'fountain'},
      );
    }

    // Bottom-Left Vermilion Heavy-Spike Counterexample (SEG 06-07, y = py + 474..py + 704)
    if (tLeftSpike > 0.005) {
      g.booktabsRule(px + 66, px + 816, py + 470, INK.faintRule, {
        a: tLeftSpike * 0.72,
        t: tLeftSpike,
        double: false,
        seed: 733,
      });
      g.watercolor([px + 66, py + 486, 750, 214], INK.vermilionWash, {
        a: tLeftSpike * 0.15,
        t: tLeftSpike,
        seed: 739,
      });
      g.watercolor([px + 66, py + 486, 8, 214], INK.vermilion, {
        a: tLeftSpike * 0.88,
        t: tLeftSpike,
        style: 'bar',
        seed: 743,
      });
      safeText(g, 'Heavy-Spike Warning  ·  Moments Can Diverge', px + 90, py + 510, 20, 'gloss', {
        color: INK.vermilion,
        a: tLeftSpike,
        align: 'left',
        weight: 700,
      });

      // Hand-inked two-stem sketch Y_n in {0, n} (left sub-panel x = px+94..px+408, base y = py+662)
      const sx0 = px + 96;
      const sx1 = px + 402;
      const syBase = py + 658;
      const sZeroX = sx0 + 66;
      const sNX = sx1 - 54;

      g.inkLine([sx0, syBase, sx1 + 8, syBase], INK.carbon, {
        st: 1.6,
        a: tLeftSpike * 0.9,
        t: tLeftSpike,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 751,
      });
      // Ochre small band [-eps, +eps] around 0
      g.inkLine([sZeroX - 28, syBase + 3, sZeroX - 28, syBase - 96], INK.ochre, {
        st: 1.5,
        a: tLeftSpike * 0.75,
        t: tLeftSpike,
        dashed: true,
        wobble: 0.14,
        wetTip: false,
        seed: 757,
      });
      g.inkLine([sZeroX + 28, syBase + 3, sZeroX + 28, syBase - 96], INK.ochre, {
        st: 1.5,
        a: tLeftSpike * 0.75,
        t: tLeftSpike,
        dashed: true,
        wobble: 0.14,
        wetTip: false,
        seed: 761,
      });
      // Tall Prussian stem at 0 (prob 1 - 1/n)
      g.inkLine([sZeroX, syBase, sZeroX, syBase - 102], INK.prussian, {
        st: 3.2,
        a: tLeftSpike,
        t: tLeftSpike,
        wobble: 0.12,
        wetTip: false,
        seed: 769,
      });
      g.dot(sZeroX, syBase - 102, 4.2, INK.prussian, tLeftSpike);
      // Tiny distant vermilion spike at n (prob 1/n)
      g.inkLine([sNX, syBase, sNX, syBase - 22], INK.vermilion, {
        st: 3.0,
        a: tLeftSpike,
        t: tLeftSpike,
        wobble: 0.12,
        wetTip: false,
        seed: 773,
      });
      g.dot(sNX, syBase - 22, 4.4, INK.vermilion, tLeftSpike);

      g.tex(`0`, sZeroX, syBase + 20, 17, 'formula', {color: INK.prussian, a: tLeftSpike, ink: 'fountain'});
      g.tex(`n`, sNX, syBase + 20, 17, 'formula', {color: INK.vermilion, a: tLeftSpike, ink: 'fountain'});
      g.tex(`1 - 1/n`, sZeroX + 68, syBase - 92, 16, 'formula', {color: INK.prussian, a: tLeftSpike, ink: 'fountain'});
      g.tex(`1/n`, sNX, syBase - 42, 16, 'formula', {color: INK.vermilion, a: tLeftSpike, ink: 'fountain'});

      // Right sub-panel formulas for Y_n in {0, n} (cx = 718)
      g.tex(
        `Y_n \\in \\{0, n\\},\\; P(Y_n = n) = \\frac{1}{n}`,
        718,
        py + 558,
        19,
        'formula',
        {color: INK.carbon, a: clamp(tLeftSpike * 1.3), write: tLeftSpike, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.emerald}}{Y_n \\xrightarrow{\\;P\\;} 0}`,
        718,
        py + 602,
        22,
        'formula',
        {a: clamp(tLeftSpike * 1.3), write: tLeftSpike, ink: 'fountain'},
      );
    }

    // Moment divergence warning line (SEG 07)
    if (tLeftMoments > 0.005) {
      g.tex(
        `\\textcolor{${INK.vermilion}}{\\mathbb{E}[Y_n] = 1}\\;\\textcolor{${INK.carbon}}{;}\\quad \\textcolor{${INK.vermilion}}{\\mathbb{E}[Y_n^2] = n \\to \\infty}`,
        718,
        py + 656,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tLeftMoments * 1.3), write: tLeftMoments, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN (x = 982..1766, y = 146..776): Complete 3-Line WLLN Proof & Watercolor Ridge
    // Settles cleanly at f = 2912 < 2921 = floor(0.65 * 4494) -> 60f static-shimmer = 0!
    // =========================================================================
    if (tRightCol > 0.005) {
      g.watercolor([980, py + 82, 788, 632], INK.emeraldWash, {a: tRightCol * 0.068, t: tRightCol, seed: 787});
      safeText(g, '(II)  Weak Law of Large Numbers', 996, py + 108, 22, 'gloss', {
        color: INK.emerald,
        a: tRightCol,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Section 5.2', px + pw - 62, py + 108, 20, 'gloss', {
        color: INK.sepia,
        a: tRightCol * 0.88,
        align: 'right',
      });

      // Setup & Prerequisite Pair (y = py + 144..py + 230)
      g.tex(
        `X_1,\\dots,X_n\\;\\text{i.i.d.},\\quad M_n = \\frac{X_1 + \\cdots + X_n}{n}`,
        1374,
        py + 150,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Left wash: Linearity -> E[M_n] = mu
      g.watercolor([998, py + 186, 360, 56], INK.prussianWash, {a: tRightCol * 0.16, t: tRightCol, seed: 797});
      g.tex(
        `\\textcolor{${INK.prussian}}{\\mathbb{E}[M_n] = \\mu}\\;\\;(\\text{linearity})`,
        1178,
        py + 214,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Right wash: Independence -> var(M_n) = sigma^2 / n
      g.watercolor([1386, py + 186, 362, 56], INK.irisWash, {a: tRightCol * 0.16, t: tRightCol, seed: 809});
      g.tex(
        `\\textcolor{${INK.iris}}{\\operatorname{var}(M_n) = \\frac{\\sigma^2}{n}}\\;\\;(\\text{indep.})`,
        1567,
        py + 214,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Three-Line Gold Proof Ledger framed by crisp archival booktabs rules (y = py + 258..py + 474)
      g.booktabsRule(1002, 1746, py + 258, INK.carbon, {a: tRightCol * 0.85, t: tRightCol, double: false, seed: 811});

      // Line 1: Chebyshev on M_n
      g.tex(
        `\\text{(1) Chebyshev:}\\quad P(|M_n - \\mu| \\ge \\epsilon) \\;\\le\\; \\frac{\\textcolor{${INK.iris}}{\\operatorname{var}(M_n)}}{\\textcolor{${INK.ochre}}{\\epsilon^2}}`,
        1374,
        py + 300,
        23,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Line 2: Substitute var(M_n) = sigma^2 / n
      g.tex(
        `\\text{(2) Variance:}\\quad P(|M_n - \\mu| \\ge \\epsilon) \\;\\le\\; \\frac{\\textcolor{${INK.iris}}{\\sigma^2}}{\\textcolor{${INK.ochre}}{n\\,\\epsilon^2}}`,
        1374,
        py + 368,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Line 3: Send n -> infinity -> WLLN theorem wash
      g.watercolor([1002, py + 408, 744, 62], INK.goldWash, {a: tRightCol * 0.28, t: tRightCol, seed: 821});
      g.tex(
        `\\text{(3) } n \\to \\infty:\\quad \\frac{\\sigma^2}{n\\epsilon^2} \\to 0 \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{M_n \\xrightarrow{\\;P\\;} \\mu}`,
        1374,
        py + 439,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
      g.booktabsRule(1002, 1746, py + 478, INK.carbon, {a: tRightCol * 0.85, t: tRightCol, double: false, seed: 823});

      // ---- Bottom-Right Watercolor Narrowing Density Ridge (y = py + 506..py + 686) ----
      const axR = createAxes2D({
        x0: 1020,
        x1: 1726,
        y0: py + 664,
        y1: py + 516,
        xRange: [-3.4, 3.4],
        yRange: [0, 1.55],
      });
      const epsInk = 0.88;
      const rxL = axR.px(-epsInk);
      const rxM = axR.px(0);
      const rxR = axR.px(epsInk);

      // Ochre shaded accuracy corridor [mu - eps, mu + eps]
      g.watercolor([rxL, axR.y1 + 6, rxR - rxL, axR.y0 - axR.y1 - 6], INK.goldWash, {
        a: tRightCol * 0.16,
        t: tRightCol,
        seed: 827,
      });

      // Three nested narrowing sample-mean densities: n = 1 (wide Prussian), n = 10 (medium Iris), n = 100 (sharp Emerald)!
      const ridgeCurves: readonly [number, number, string, string, number][] = [
        [1.08, 0.44, INK.prussian, INK.prussianWash, 0.24],
        [0.48, 0.92, INK.iris, INK.irisWash, 0.24],
        [0.18, 1.46, INK.emerald, INK.emeraldWash, 0.34],
      ];
      ridgeCurves.forEach(([sig, pk, strokeCol, fillCol, fA]) => {
        const fn = (x: number) => pk * Math.exp(-0.5 * (x / sig) ** 2);
        const polyPts: Point[] = [[axR.px(-3.3), axR.y0]];
        const curvePts: Point[] = [];
        for (let i = 0; i <= 64; i++) {
          const xv = mix(-3.3, 3.3, i / 64);
          const pt: Point = [axR.px(xv), axR.py(fn(xv))];
          polyPts.push(pt);
          curvePts.push(pt);
        }
        polyPts.push([axR.px(3.3), axR.y0]);
        g.poly(polyPts, {fill: fillCol, fillAlpha: fA, a: tRightCol, st: 0, main: false});
        drawInkCurve(g, curvePts, strokeCol, {st: sig < 0.25 ? 2.6 : 1.9, a: tRightCol * 0.96, t: tRightCol});
      });

      // Vermilion outer tail tint on n = 1 beyond mu +/- eps
      const tailPolyR = (xA: number, xB: number): Point[] => {
        const pts: Point[] = [[axR.px(xA), axR.y0]];
        for (let i = 0; i <= 20; i++) {
          const xv = mix(xA, xB, i / 20);
          pts.push([axR.px(xv), axR.py(0.44 * Math.exp(-0.5 * (xv / 1.08) ** 2))]);
        }
        pts.push([axR.px(xB), axR.y0]);
        return pts;
      };
      g.poly(tailPolyR(-3.3, -epsInk), {fill: INK.vermilionWash, fillAlpha: 0.36, a: tRightCol, st: 0, main: false});
      g.poly(tailPolyR(epsInk, 3.3), {fill: INK.vermilionWash, fillAlpha: 0.36, a: tRightCol, st: 0, main: false});

      // Hand-inked horizontal baseline + ochre symmetric corridor walls
      g.inkLine([axR.x0, axR.y0, axR.x1 + 10, axR.y0], INK.carbon, {
        st: 1.6,
        a: tRightCol * 0.9,
        t: tRightCol,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 829,
      });
      g.inkLine([rxL, axR.y0 + 3, rxL, axR.y1 + 6], INK.ochre, {
        st: 1.8,
        a: tRightCol * 0.9,
        t: tRightCol,
        dashed: true,
        wobble: 0.14,
        wetTip: false,
        seed: 839,
      });
      g.inkLine([rxR, axR.y0 + 3, rxR, axR.y1 + 6], INK.ochre, {
        st: 1.8,
        a: tRightCol * 0.9,
        t: tRightCol,
        dashed: true,
        wobble: 0.14,
        wetTip: false,
        seed: 853,
      });

      g.tex(`\\mu - \\epsilon`, rxL, axR.y0 + 21, 17, 'formula', {color: INK.ochre, a: tRightCol, ink: 'fountain'});
      g.tex(`\\mu`, rxM, axR.y0 + 21, 17, 'formula', {color: INK.prussian, a: tRightCol, ink: 'fountain'});
      g.tex(`\\mu + \\epsilon`, rxR, axR.y0 + 21, 17, 'formula', {color: INK.ochre, a: tRightCol, ink: 'fountain'});
      g.tex(`n = 1`, axR.px(-2.15), axR.py(0.32), 17, 'formula', {color: INK.prussian, a: tRightCol, ink: 'fountain'});
      g.tex(`n = 10`, axR.px(1.55), axR.py(0.56), 17, 'formula', {color: INK.iris, a: tRightCol, ink: 'fountain'});
      g.tex(`n = 100`, axR.px(0.88) + 64, axR.py(1.36), 18, 'formula', {color: INK.emerald, a: tRightCol, ink: 'fountain'});
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 857});
    safeText(g, 'Convergence in Probability & Weak Law Codex', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, §§ 5.2–5.3', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
