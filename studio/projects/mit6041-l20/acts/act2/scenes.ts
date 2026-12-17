import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  ease,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// 1. Exact Analytical Distributions & Numerical Convolutions (Zero Approximations)
// ---------------------------------------------------------------------------

/** Standard normal PDF N(mu, sigma^2) with exact area = 1. */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** High-accuracy error function (Abramowitz & Stegun 7.1.26, max error < 1.5e-7). */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

/** Standard normal CDF Phi(z) = P(Z <= z). */
function normalCdf(z: number): number {
  return 0.5 * (1 + erfApprox(z * Math.SQRT1_2));
}

type DiscreteDist = {
  minK: number;
  probs: number[];
  cdf: number[];
  mean: number;
  variance: number;
  sigma: number;
  skewness: number;
  maxProb: number;
  maxCdfErr: number;
};

/** Build exact DiscreteDist with moments, cumulative staircase, and max standardized CDF error vs Phi. */
function buildDiscreteDist(minK: number, rawProbs: readonly number[]): DiscreteDist {
  let sum = 0;
  for (let i = 0; i < rawProbs.length; i++) sum += rawProbs[i];
  const probs = rawProbs.map(p => p / sum);
  let mean = 0;
  let maxProb = 0;
  const cdf: number[] = new Array(probs.length);
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    const k = minK + i;
    const p = probs[i];
    mean += k * p;
    if (p > maxProb) maxProb = p;
    acc += p;
    cdf[i] = Math.min(1, acc);
  }
  let variance = 0;
  let m3 = 0;
  for (let i = 0; i < probs.length; i++) {
    const d = minK + i - mean;
    const p = probs[i];
    variance += d * d * p;
    m3 += d * d * d * p;
  }
  const sigma = Math.sqrt(Math.max(1e-12, variance));
  const skewness = m3 / (sigma * sigma * sigma);

  // Exact Kolmogorov sup_z |F_{Z_n}(z) - Phi(z)| across all integer jump discontinuities
  let maxCdfErr = 0;
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] <= 1e-12) continue;
    const z = (minK + i - mean) / sigma;
    const phi = normalCdf(z);
    const fRight = cdf[i];
    const fLeft = i > 0 ? cdf[i - 1] : 0;
    const err = Math.max(Math.abs(fRight - phi), Math.abs(fLeft - phi));
    if (err > maxCdfErr) maxCdfErr = err;
  }

  return {minK, probs, cdf, mean, variance, sigma, skewness, maxProb, maxCdfErr};
}

/** Exact discrete convolution of two PMF arrays. */
function convolveRaw(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    if (ai === 0) continue;
    for (let j = 0; j < b.length; j++) {
      out[i + j] += ai * b[j];
    }
  }
  return out;
}

/** Exact n-fold self-convolution of a discrete distribution on minK..minK+len-1. */
function convolvePower(minK: number, baseProbs: readonly number[], n: number): DiscreteDist {
  let cur = [...baseProbs];
  for (let step = 1; step < n; step++) {
    cur = convolveRaw(cur, baseProbs);
  }
  return buildDiscreteDist(minK * n, cur);
}

/**
 * Tsitsiklis's Matched-Moment Discrete Twins (EXACT sum=1, EXACT mu=4, EXACT sigma^2=4.5):
 *   Dist A on {1, 4, 7}:       p = (0.25, 0.50, 0.25) -> period 3!
 *   Dist B on {1, 2, 4, 6, 7}: p = (0.15, 0.225, 0.25, 0.225, 0.15) -> unit step!
 *   For n = 8: mu_{S_8} = 32, var(S_8) = 36, sigma_{S_8} = 6 (exact integer!).
 *   Dist A's peak p_A^(8)(32) = 0.1964 vs Dist B's peak p_B^(8)(32) = 0.0665 (~3.0x taller!).
 */
const TWIN_A_RAW = [0.25, 0, 0, 0.5, 0, 0, 0.25]; // support {1, 4, 7}
const TWIN_B_RAW = [0.15, 0.225, 0, 0.25, 0, 0.225, 0.15]; // support {1, 2, 4, 6, 7}

const TWIN_A_1 = buildDiscreteDist(1, TWIN_A_RAW);
const TWIN_B_1 = buildDiscreteDist(1, TWIN_B_RAW);
const TWIN_A_8 = convolvePower(1, TWIN_A_RAW, 8);
const TWIN_B_8 = convolvePower(1, TWIN_B_RAW, 8);
const TWIN_A_16 = convolvePower(1, TWIN_A_RAW, 16);
const TWIN_B_16 = convolvePower(1, TWIN_B_RAW, 16);

/** Discrete Uniform on {1, 2, ..., 8}: mu = 4.5, sigma^2 = 5.25 (s14). */
const UNIF8_RAW = [1, 1, 1, 1, 1, 1, 1, 1];
const UNIF_1 = convolvePower(1, UNIF8_RAW, 1);
const UNIF_2 = convolvePower(1, UNIF8_RAW, 2);
const UNIF_4 = convolvePower(1, UNIF8_RAW, 4);
const UNIF_32 = convolvePower(1, UNIF8_RAW, 32);

/** Steeply Right-Skewed Truncated Geometric on {1..10}, r = 0.55 (s15). */
const GEOM_RAW = Array.from({length: 10}, (_, i) => Math.pow(0.55, i));
const GEOM_1 = convolvePower(1, GEOM_RAW, 1);
const GEOM_8 = convolvePower(1, GEOM_RAW, 8);
const GEOM_16 = convolvePower(1, GEOM_RAW, 16);
const GEOM_32 = convolvePower(1, GEOM_RAW, 32);

/** Standardized histogram height at standardized coordinate z: H_n(z) = sigma * p(round(mu + z * sigma)). */
function stdHistHeight(dist: DiscreteDist, z: number): number {
  const k = Math.round(dist.mean + z * dist.sigma);
  const idx = k - dist.minK;
  if (idx < 0 || idx >= dist.probs.length) return 0;
  return dist.probs[idx] * dist.sigma;
}

/** Alias-free piecewise-linear envelope of a dense discrete convolution (e.g. n = 32) in standardized z coordinates. */
function stdSmoothHeight(dist: DiscreteDist, z: number): number {
  const x = dist.mean + z * dist.sigma;
  const k0 = Math.floor(x);
  const frac = x - k0;
  const i0 = k0 - dist.minK;
  const i1 = i0 + 1;
  const p0 = i0 >= 0 && i0 < dist.probs.length ? dist.probs[i0] : 0;
  const p1 = i1 >= 0 && i1 < dist.probs.length ? dist.probs[i1] : 0;
  return mix(p0, p1, frac) * dist.sigma;
}

/** Exact standardized right-continuous CDF F_{Z_n}(z) = P(Z_n <= z). */
function stdCdfAt(dist: DiscreteDist, z: number): number {
  const x = dist.mean + z * dist.sigma;
  const k = Math.floor(x + 1e-9);
  if (k < dist.minK) return 0;
  const idx = k - dist.minK;
  if (idx >= dist.cdf.length) return 1;
  return dist.cdf[idx];
}

// ---------------------------------------------------------------------------
// 2. Pure-Geometry Drawing Primitives (ZERO g.rect() Anywhere!)
// ---------------------------------------------------------------------------

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.22,
    a = 1,
    steps = 80,
    lineColor,
    st = 2.8,
    glow = 8,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, a * 0.96, true, false, glow);
    }
  }
}

/** Crisp balance-fulcrum triangle marking a distribution's mean mu. */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  {a = 1, glow = 8}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const h = size * 0.88;
  const halfW = size * 0.65;
  g.poly(
    [
      [cx, tipY + 1],
      [cx - halfW, tipY + h],
      [cx + halfW, tipY + h],
    ],
    {fill: color, fillAlpha: 0.34, line: color, st: 2.0, a, glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 3.8, color, {a, glow});
}

/** Sleek proportional horizontal bar drawn via polygon + luminous top/cap edge (ZERO g.rect()). */
function drawPolyBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.42,
    a = 1,
    glow = 10,
  }: {fill2?: string; fillAlpha?: number; a?: number; glow?: number} = {},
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
    {fill: color, fill2, fillAlpha, a, st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.2, a * 0.94, false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.3, a * 0.5, false, false, false, glow * 0.3);
  g.line([x1, yT, x1, yB], color, 2.8, a * 0.98, false, true, false, glow);
}

/** Precision 3B1B caliper measuring horizontal span [xLeft, xRight] at height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 11,
    a = 1,
    t = 1,
    st = 2.4,
    glow = 8,
  }: {jawH?: number; a?: number; t?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xm = (xLeft + xRight) * 0.5;
  const curL = mix(xm, xLeft, u);
  const curR = mix(xm, xRight, u);
  if (curR - curL < 4) return;
  g.line([curL, y, curR, y], color, st, a, false, true, false, glow);
  g.line([curL, y - jawH, curL, y + jawH], color, st, a, false, true, false, glow);
  g.line([curR, y - jawH, curR, y + jawH], color, st, a, false, true, false, glow);
}

/** Precision vertical caliper measuring height span [yTop, yBot] at horizontal position x. */
function drawVerticalCaliper(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  color: string,
  {
    jawW = 10,
    a = 1,
    t = 1,
    st = 2.4,
    glow = 8,
  }: {jawW?: number; a?: number; t?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const ym = (yTop + yBot) * 0.5;
  const curT = mix(ym, yTop, u);
  const curB = mix(ym, yBot, u);
  if (curB - curT < 4) return;
  g.line([x, curT, x, curB], color, st, a, false, true, false, glow);
  g.line([x - jawW, curT, x + jawW, curT], color, st, a, false, true, false, glow);
  g.line([x - jawW, curB, x + jawW, curB], color, st, a, false, true, false, glow);
}

/** Crisp vector checkmark inside a glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.2, a: a * 0.9, glow});
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    a,
    true,
    false,
    glow,
  );
}

/** Crisp discrete right-continuous CDF staircase in standardized z coordinates. */
function drawStdStaircase(
  g: Stage,
  ax: Axes2D,
  dist: DiscreteDist,
  color: string,
  {
    st = 3.0,
    a = 1,
    t = 1,
    glow = 8,
    dotR = 0,
  }: {st?: number; a?: number; t?: number; glow?: number; dotR?: number} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.004) return;
  const [zMin, zMax] = ax.xRange;
  const zEnd = mix(zMin, zMax, u);
  const pts: Point[] = [];
  const jumpDots: Point[] = [];

  let prevY = stdCdfAt(dist, zMin);
  pts.push([ax.px(zMin), ax.py(prevY)]);

  for (let i = 0; i < dist.probs.length; i++) {
    if (dist.probs[i] <= 1e-9) continue;
    const k = dist.minK + i;
    const zk = (k - dist.mean) / dist.sigma;
    if (zk < zMin) {
      prevY = dist.cdf[i];
      continue;
    }
    if (zk > zEnd) break;
    const stepFrac = u >= 0.999 ? 1 : ease((zEnd - zk) / 0.18);
    const curY = mix(prevY, dist.cdf[i], stepFrac);
    const sx = ax.px(zk);
    const syPrev = ax.py(prevY);
    const syNext = ax.py(curY);
    pts.push([sx, syPrev]);
    pts.push([sx, syNext]);
    if (dotR > 0 && stepFrac > 0.65) jumpDots.push([sx, syNext]);
    prevY = curY;
  }
  pts.push([ax.px(zEnd), ax.py(prevY)]);

  if (pts.length >= 2) {
    g.path(pts, color, st, a, true, false, glow);
  }
  if (dotR > 0) {
    for (const [dx, dy] of jumpDots) {
      g.dot(dx, dy, dotR, color, a * 0.92, false, glow * 0.5);
    }
  }
}

/** Draw a smooth hand-inked polyline across an archival cotton-paper miniature. */
function drawInkCurve(
  g: Stage,
  pts: Point[],
  color: string,
  {st = 2.0, a = 1, t = 1, dashed = false}: {st?: number; a?: number; t?: number; dashed?: boolean} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01 || pts.length < 2) return;
  const endIdx = Math.max(1, Math.min(pts.length - 1, Math.floor((pts.length - 1) * u)));
  const sub = pts.slice(0, endIdx + 1);
  if (sub.length >= 2) {
    g.path(sub, color, st, a, false, dashed, 0);
  }
}

/** Draw exact individual histogram bars for a discrete distribution in standardized z coordinates (ZERO g.rect()). */
function drawStdHistBars(
  g: Stage,
  ax: Axes2D,
  dist: DiscreteDist,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    st = 1.8,
    a = 1,
    glow = 6,
  }: {fill2?: string; fillAlpha?: number; st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const [zMin, zMax] = ax.xRange;
  const yBase = ax.py(ax.yRange[0]);
  const halfDz = 0.5 / dist.sigma;
  for (let i = 0; i < dist.probs.length; i++) {
    const p = dist.probs[i];
    if (p <= 1e-6) continue;
    const k = dist.minK + i;
    const zk = (k - dist.mean) / dist.sigma;
    const zL = Math.max(zMin, zk - halfDz);
    const zR = Math.min(zMax, zk + halfDz);
    if (zR <= zL) continue;
    const h = p * dist.sigma;
    const xL = ax.px(zL);
    const xR = ax.px(zR);
    const yT = Math.max(ax.y1 + 2, ax.py(h));
    if (yBase - yT < 1) continue;
    g.poly(
      [
        [xL + 0.8, yBase],
        [xL + 0.8, yT],
        [xR - 0.8, yT],
        [xR - 0.8, yBase],
      ],
      {fill: color, fill2, fillAlpha, a, st: 0, main: false},
    );
    if (st > 0) {
      g.path(
        [
          [xL + 0.8, yBase],
          [xL + 0.8, yT],
          [xR - 0.8, yT],
          [xR - 0.8, yBase],
        ],
        color,
        st,
        a * 0.82,
        false,
        false,
        glow,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Act 2 Scenes (s09..s16) — CDF vs PMF Rigor, Q1 Hold, Speed, Plate #1
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: Mathematical Precision — CDFs, Not PMFs or PDFs
  // frames=3904, speechFrames=3865, maxAnimFinish<=3850
  // =========================================================================
  s09_cdf_not_pmf_precision: (g, b) => {
    const intro = b.intro(0.5);
    const tFormal = onAt(b, 774, 96); // SEG 03: "formal equation: lim P(Z_n <= c) = Phi(c)"
    const tCdfHalo = onAt(b, 1282, 108); // SEG 04: "convergence of cumulative distribution functions or CDFs"
    const tPmfWarn = onAt(b, 1656, 96); // SEG 05: "not a statement about convergence of PMFs"
    const tPdfWarn = onAt(b, 1952, 96); // SEG 06: "pointwise convergence of probability density functions or PDFs"
    const tLocalNote = onAt(b, 2369, 90); // SEG 07: "local limit theorems for PDFs and PMFs under extra technical conditions"
    const tWithout = onAt(b, 2700, 96); // SEG 08: "without those extra assumptions, individual spike heights or density peaks..."
    const tTwinsTease = onAt(b, 3538, 108); // SEG 10: "compare two carefully crafted discrete distributions..." (settles 3646 <= 3850)

    safeText(g, 'Mathematical Precision  ·  What CLT Promises', 960, 54, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- HERO FORMAL CLT EQUATION (y = 148) ----
    if (tFormal > 0.005) {
      g.tex(
        `\\lim_{n \\to \\infty} \\textcolor{${P.green}}{P(Z_n \\le c)} \\;=\\; \\textcolor{${P.green}}{\\Phi(c)} \\qquad (\\forall\\,\\textcolor{${P.gold}}{c} \\in \\mathbb{R})`,
        960,
        148,
        41,
        'formula',
        {color: P.white, a: clamp(tFormal * 1.4), write: tFormal, glow: 14},
      );
    }

    // Center vertical hairline separating Guaranteed CDF (Left) vs Not Guaranteed PMF/PDF (Right)
    if (tCdfHalo > 0.005) {
      g.line([960, 224, 960, 744], P.axis, 1.4, tCdfHalo * 0.48, false, false, true);
    }

    // ---- LEFT STAGE (x = 128..900): RADIANT EMERALD CDF HALO & CONVERGING STAIRCASE ----
    if (tCdfHalo > 0.005) {
      const uCdf = ease(tCdfHalo);
      // Radiant emerald halo ring circling CDF emblem (cx = 266, cy = 282)
      drawRing(g, 266, 282, 46, P.green, {st: 3.4, a: tCdfHalo, glow: 16});
      drawRing(g, 266, 282, 56, P.green, {st: 1.4, a: tCdfHalo * 0.42, glow: 10});
      safeText(g, 'CDF', 266, 282, 29, 'anchor', {color: P.green, a: tCdfHalo, weight: 700});
      drawCheckMark(g, 360, 282, 20, P.green, {st: 3.2, a: tCdfHalo, glow: 10});
      safeText(g, 'Guaranteed Universally', 596, 282, 24, 'anchor', {
        color: P.green,
        a: tCdfHalo,
        weight: 700,
      });

      // Living CDF Convergence Plot (x = 158..880, y = 668..372)
      const axC = createAxes2D({
        x0: 158,
        x1: 880,
        y0: 668,
        y1: 372,
        xRange: [-3.2, 3.2],
        yRange: [0, 1.06],
      });
      drawAxes2D(g, axC, {
        a: tCdfHalo * 0.86,
        xTicks: [-2, 0, 2],
        yTicks: [0.5, 1.0],
        yFmt: v => v.toFixed(1),
        gridAlpha: 0.12,
      });
      g.tex(`\\textcolor{${P.gold}}{c}`, axC.x1 + 36, axC.y0, 24, 'formula', {a: tCdfHalo});

      // Exact n=16 discrete staircase hugging Phi(c) closely!
      drawStdStaircase(g, axC, TWIN_A_16, P.cyan, {
        st: 2.6,
        a: tCdfHalo * 0.88,
        t: uCdf,
        glow: 6,
      });

      // Radiant smooth emerald standard normal CDF Phi(c)
      drawCurve2D(g, axC, normalCdf, {
        color: P.green,
        st: 4.2,
        a: tCdfHalo,
        t: uCdf,
        xMin: -3.15,
        xMax: 3.15,
        glow: 14,
        steps: 96,
      });

      g.tex(`\\textcolor{${P.green}}{\\Phi(c)}`, axC.px(1.75), axC.py(0.96) - 24, 25, 'formula', {
        a: tCdfHalo,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.cyan}}{F_{Z_n}(c) \\to \\Phi(c)}`, 519, 728, 26, 'formula', {
        a: clamp(tCdfHalo * 1.4),
        write: tCdfHalo,
        glow: 8,
      });
    }

    // ---- UPPER-RIGHT STAGE (y = 250..456): CORAL WARNING RING FOR PMF ----
    if (tPmfWarn > 0.005) {
      drawRing(g, 1084, 282, 42, P.coral, {st: 3.2, a: tPmfWarn, glow: 14});
      safeText(g, 'PMF', 1084, 282, 26, 'anchor', {color: P.coral, a: tPmfWarn, weight: 700});
      drawCross(g, 1166, 282, 16, P.coral, {st: 3.2, a: tPmfWarn, glow: 10});
      safeText(g, 'Not Guaranteed in General', 1430, 282, 23, 'anchor', {
        color: P.coral,
        a: tPmfWarn,
        weight: 700,
      });

      const axPmf = createAxes2D({
        x0: 1054,
        x1: 1796,
        y0: 448,
        y1: 334,
        xRange: [-3.2, 3.2],
        yRange: [0, 1.3],
      });
      g.line([axPmf.x0, axPmf.y0, axPmf.x1 + 18, axPmf.y0], P.gloss, 2.0, tPmfWarn * 0.85, true, false);

      // Faint dashed emerald normal bell reference (arrow=false!)
      drawCurve2D(g, axPmf, x => normalPdf(x, 0, 1), {
        color: P.green,
        st: 2.2,
        a: tPmfWarn * 0.6,
        xMin: -3.1,
        xMax: 3.1,
        dashed: true,
        glow: 6,
        steps: 72,
      });

      // Exact period-3 towering spikes of S_8 from Dist A (rescaled to standardized height: peak ~1.18 vs bell 0.40!)
      const uPmf = ease(tPmfWarn);
      for (let i = 0; i < TWIN_A_8.probs.length; i++) {
        const p = TWIN_A_8.probs[i];
        if (p <= 1e-4) continue;
        const k = TWIN_A_8.minK + i;
        const zk = (k - TWIN_A_8.mean) / TWIN_A_8.sigma;
        if (zk < -3.05 || zk > 3.05) continue;
        const h = p * TWIN_A_8.sigma;
        const sx = axPmf.px(zk);
        const sy = axPmf.py(h * uPmf);
        g.line([sx, axPmf.y0, sx, sy], P.coral, 3.4, tPmfWarn * 0.92, false, true, false, 8);
        drawGlowDot(g, sx, sy, 4.6, P.coral, {a: tPmfWarn, glow: 8});
      }

      // Spotlight mismatch at center spike on SEG 08
      if (tWithout > 0.005) {
        const peakX = axPmf.px(0);
        const peakY = axPmf.py(TWIN_A_8.maxProb * TWIN_A_8.sigma);
        drawRing(g, peakX, peakY, mix(26, 15, ease(tWithout)), P.gold, {st: 2.6, a: tWithout, glow: 12});
      }
    }

    // ---- LOWER-RIGHT STAGE (y = 486..692): CORAL WARNING RING FOR PDF ----
    if (tPdfWarn > 0.005) {
      drawRing(g, 1084, 514, 42, P.coral, {st: 3.2, a: tPdfWarn, glow: 14});
      safeText(g, 'PDF', 1084, 514, 26, 'anchor', {color: P.coral, a: tPdfWarn, weight: 700});
      drawCross(g, 1166, 514, 16, P.coral, {st: 3.2, a: tPdfWarn, glow: 10});
      safeText(g, 'Not Guaranteed Pointwise', 1430, 514, 23, 'anchor', {
        color: P.coral,
        a: tPdfWarn,
        weight: 700,
      });

      const axPdf = createAxes2D({
        x0: 1054,
        x1: 1796,
        y0: 668,
        y1: 556,
        xRange: [-3.2, 3.2],
        yRange: [0, 0.85],
      });
      g.line([axPdf.x0, axPdf.y0, axPdf.x1 + 18, axPdf.y0], P.gloss, 2.0, tPdfWarn * 0.85, true, false);

      // Dashed emerald bell reference
      drawCurve2D(g, axPdf, x => normalPdf(x, 0, 1), {
        color: P.green,
        st: 2.2,
        a: tPdfWarn * 0.6,
        xMin: -3.1,
        xMax: 3.1,
        dashed: true,
        glow: 6,
        steps: 72,
      });

      // High-frequency oscillatory continuous density whose CDF approaches Phi yet pointwise peaks do not!
      const wigglyPdf = (x: number) => normalPdf(x, 0, 1) * (1 + 0.82 * Math.cos(14 * x));
      drawCurve2D(g, axPdf, wigglyPdf, {
        color: P.coral,
        st: 2.8,
        a: tPdfWarn * 0.94,
        t: tPdfWarn,
        xMin: -3.05,
        xMax: 3.05,
        glow: 8,
        steps: 160,
      });

      if (tWithout > 0.005) {
        const peakX = axPdf.px(0);
        const peakY = axPdf.py(wigglyPdf(0));
        drawRing(g, peakX, peakY, mix(26, 15, ease(tWithout)), P.gold, {st: 2.6, a: tWithout, glow: 12});
      }
    }

    // ---- RIGHT FOOTNOTE SLOT (y = 728): phaseSwap Local Limit Caveat -> Mismatch Warning ----
    if (tLocalNote > 0.005) {
      const [locOut, withoutIn] = phaseSwap(tWithout);
      if (locOut > 0.008) {
        safeText(g, 'Local Limit Theorems Need Extra Conditions', 1425, 728, 22, 'gloss', {
          color: P.gloss,
          a: tLocalNote * locOut,
          weight: 700,
        });
      }
      if (withoutIn > 0.008) {
        safeText(g, 'Individual Peaks Need Not Match the Bell', 1425, 728, 22, 'gloss', {
          color: P.coral,
          a: withoutIn,
          weight: 700,
        });
      }
    }

    // ---- BOTTOM TEASER ANCHOR FOR TSITSIKLIS'S TWO DISCRETE TWINS (SEG 10, y = 824) ----
    if (tTwinsTease > 0.005) {
      g.line([160, 780, 1760, 780], P.gold, 1.4, tTwinsTease * 0.56, false, false, true);
      g.tex(
        `\\text{Off-Slide Counterexample: Two Discrete Twins with Identical } \\textcolor{${P.cyan}}{\\mu} \\text{ and } \\textcolor{${P.gold}}{\\sigma^2}`,
        960,
        826,
        28,
        'formula',
        {color: P.white, a: clamp(tTwinsTease * 1.4), write: tTwinsTease, glow: 10},
      );
    }
  },

  // =========================================================================
  // s10: Two Matched Discrete Twins ({1,4,7} vs {1,2,4,6,7}) & Clashing S_8 PMFs
  // frames=4314, speechFrames=4275, maxAnimFinish<=4260
  // =========================================================================
  s10_two_discrete_twins_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tMoments = onAt(b, 222, 84); // SEG 01: "share exact same mean four and exact same variance"
    const tDistA = onAt(b, 526, 96); // SEG 02: "Distribution A on three values 1, 4, and 7"
    const tPeriod3 = onAt(b, 935, 96); // SEG 03: "every jump equals three, strict periodicity of three"
    const tDistB = onAt(b, 1358, 96); // SEG 04: "Distribution B on 1, 2, 4, 6, 7, breaking 3-step grid"
    const tCltPred = onAt(b, 1952, 90); // SEG 05: "identical mean and variance -> CLT predicts exact same normal CDF"
    const tSum8Axis = onAt(b, 2358, 90); // SEG 06: "sum eight independent copies, plot two PMFs of S_8"
    const tS8A = onAt(b, 2711, 108); // SEG 07: "Distribution A plotted as bullets, towering spikes on every third integer"
    const tS8B = onAt(b, 3096, 108); // SEG 08: "Distribution B plotted as crosses, shorter dots blanket every integer"
    const tThreeX = onAt(b, 3662, 102); // SEG 09: "one third as many integers, spikes stand roughly three times taller"
    const tClashNote = onAt(b, 4022, 96); // SEG 10: "two PMF plots look completely different, refusing to merge" (settles 4118 <= 4260)

    safeText(g, 'Matched Discrete Twins  ·  Clashing PMFs', 960, 52, 32, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Shared exact moments anchor directly beneath title (y = 104)
    if (tMoments > 0.005) {
      g.tex(
        `\\text{Exact Shared Moments:}\\quad \\textcolor{${P.gold}}{\\mu = 4},\\quad \\textcolor{${P.gold}}{\\sigma^2 = 4.5}`,
        960,
        104,
        26,
        'formula',
        {color: P.white, a: clamp(tMoments * 1.4), write: tMoments, glow: 8},
      );
    }

    // ---- TOP MINI-AXES (y = 148..334): Dist A (Left) vs Dist B (Right) ----
    if (tDistA > 0.005) {
      g.line([960, 146, 960, 344], P.axis, 1.2, tDistA * 0.44, false, false, true);
    }

    // LEFT TOP MINI-AXIS: Distribution A on {1, 4, 7} (p = 0.25, 0.50, 0.25)
    const axA = createAxes2D({
      x0: 150,
      x1: 860,
      y0: 318,
      y1: 184,
      xRange: [0, 8],
      yRange: [0, 0.62],
    });
    if (tDistA > 0.005) {
      safeText(g, 'Distribution A', 298, 152, 23, 'anchor', {color: P.cyan, a: tDistA, weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{\\{1,\\, 4,\\, 7\\}}`, 560, 152, 24, 'formula', {
        a: clamp(tDistA * 1.4),
        write: tDistA,
        glow: 8,
      });

      drawAxes2D(g, axA, {
        a: tDistA * 0.82,
        xTicks: [1, 2, 3, 4, 5, 6, 7],
        yTicks: [0.25, 0.5],
        yFmt: v => v.toFixed(2),
        gridAlpha: 0.1,
      });
      drawFulcrum(g, axA.px(4), axA.y0, 10, P.gold, {a: tDistA * 0.9, glow: 6});

      const uA = ease(tDistA);
      const aEntries: readonly [number, number][] = [
        [1, 0.25],
        [4, 0.5],
        [7, 0.25],
      ];
      aEntries.forEach(([k, prob]) => {
        const sx = axA.px(k);
        const sy = axA.py(prob * uA);
        g.line([sx, axA.y0, sx, sy], P.cyan, 4.4, tDistA, false, true, false, 10);
        drawGlowDot(g, sx, sy, 6.5, P.cyan, {a: tDistA, glow: 12});
      });

      if (tPeriod3 > 0.005) {
        drawCaliper(g, axA.px(1) + 8, axA.px(4) - 8, axA.py(0.36), P.gold, {
          jawH: 7,
          a: tPeriod3,
          t: tPeriod3,
          st: 2.2,
          glow: 6,
        });
        drawCaliper(g, axA.px(4) + 8, axA.px(7) - 8, axA.py(0.36), P.gold, {
          jawH: 7,
          a: tPeriod3,
          t: tPeriod3,
          st: 2.2,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{+3}`, axA.px(2.5), axA.py(0.49), 21, 'formula', {a: tPeriod3, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{+3}`, axA.px(5.5), axA.py(0.49), 21, 'formula', {a: tPeriod3, glow: 6});
        safeText(g, 'Period 3', 770, 152, 22, 'anchor', {color: P.gold, a: tPeriod3, weight: 700});
      }
    }

    // RIGHT TOP MINI-AXIS: Distribution B on {1, 2, 4, 6, 7} (p = 0.15, 0.225, 0.25, 0.225, 0.15)
    const axB = createAxes2D({
      x0: 1060,
      x1: 1770,
      y0: 318,
      y1: 184,
      xRange: [0, 8],
      yRange: [0, 0.62],
    });
    if (tDistB > 0.005) {
      safeText(g, 'Distribution B', 1196, 152, 23, 'anchor', {color: P.purple, a: tDistB, weight: 700});
      g.tex(`\\textcolor{${P.purple}}{\\{1,\\, 2,\\, 4,\\, 6,\\, 7\\}}`, 1492, 152, 24, 'formula', {
        a: clamp(tDistB * 1.4),
        write: tDistB,
        glow: 8,
      });

      drawAxes2D(g, axB, {
        a: tDistB * 0.82,
        xTicks: [1, 2, 3, 4, 5, 6, 7],
        yTicks: [0.25, 0.5],
        yFmt: v => v.toFixed(2),
        gridAlpha: 0.1,
      });
      drawFulcrum(g, axB.px(4), axB.y0, 10, P.gold, {a: tDistB * 0.9, glow: 6});

      const uB = ease(tDistB);
      const bEntries: readonly [number, number][] = [
        [1, 0.15],
        [2, 0.225],
        [4, 0.25],
        [6, 0.225],
        [7, 0.15],
      ];
      bEntries.forEach(([k, prob]) => {
        const sx = axB.px(k);
        const sy = axB.py(prob * uB);
        g.line([sx, axB.y0, sx, sy], P.purple, 4.0, tDistB, false, true, false, 8);
        drawCross(g, sx, sy, 8.5, P.purple, {st: 3.0, a: tDistB, glow: 10});
      });

      safeText(g, 'Grid Broken', 1712, 152, 21, 'anchor', {color: P.gloss, a: tDistB, weight: 700});
    }

    // ---- HORIZONTAL DIVIDER & CLT PREDICTION -> S_8 HEADER (y = 398, clean phaseSwap!) ----
    const [predOut, s8HdrIn] = phaseSwap(tSum8Axis);
    if (tCltPred > 0.005 && predOut > 0.008) {
      g.line([150, 366, 1770, 366], P.axis, 1.2, tCltPred * predOut * 0.45, false, false, true);
      g.tex(
        `\\text{Identical } (\\mu, \\sigma^2) \\;\\Longrightarrow\\; \\text{CLT predicts the same limiting Normal CDF } \\textcolor{${P.green}}{\\Phi}`,
        960,
        420,
        29,
        'formula',
        {color: P.white, a: clamp(tCltPred * 1.4) * predOut, write: tCltPred, glow: 10},
      );
    }

    // ---- BOTTOM HERO STAGE (y = 432..778): EXACT 8-FOLD CONVOLUTION S_8 PMF CLASH ----
    if (s8HdrIn > 0.005) {
      g.line([150, 366, 1770, 366], P.axis, 1.2, s8HdrIn * 0.48, false, false, true);
      g.tex(
        `\\text{Sum of } n = 8 \\text{ Copies: } \\textcolor{${P.white}}{S_8 = X_1 + \\cdots + X_8} \\qquad (\\mu_{S_8} = 32,\\; \\sigma_{S_8} = 6)`,
        760,
        408,
        26,
        'formula',
        {color: P.white, a: s8HdrIn, glow: 8},
      );

      // Legend markers upper-right of S_8 stage (y = 408)
      if (tS8A > 0.005) {
        drawGlowDot(g, 1344, 408, 6.5, P.cyan, {a: tS8A, glow: 10});
        safeText(g, 'Dist A (Period 3)', 1364, 408, 21, 'gloss', {
          color: P.cyan,
          align: 'left',
          a: tS8A,
          weight: 700,
        });
      }
      if (tS8B > 0.005) {
        drawCross(g, 1574, 408, 7.5, P.purple, {st: 2.8, a: tS8B, glow: 8});
        safeText(g, 'Dist B (Every Integer)', 1594, 408, 21, 'gloss', {
          color: P.purple,
          align: 'left',
          a: tS8B,
          weight: 700,
        });
      }

      const axS8 = createAxes2D({
        x0: 150,
        x1: 1770,
        y0: 774,
        y1: 458,
        xRange: [7, 57],
        yRange: [0, 0.225],
      });
      drawAxes2D(g, axS8, {
        a: s8HdrIn * 0.88,
        xTicks: [8, 14, 20, 26, 32, 38, 44, 50, 56],
        yTicks: [0.05, 0.1, 0.15, 0.2],
        yFmt: v => v.toFixed(2),
        gridAlpha: 0.12,
      });
      g.tex(`k`, axS8.x1 + 36, axS8.y0, 24, 'formula', {color: P.gloss, a: s8HdrIn});

      // Exact 8-fold convolution of Distribution B (violet crosses blanketing EVERY consecutive integer 8..56)
      if (tS8B > 0.005) {
        const uS8B = ease(tS8B);
        for (let i = 0; i < TWIN_B_8.probs.length; i++) {
          const p = TWIN_B_8.probs[i];
          if (p <= 1e-4) continue;
          const k = TWIN_B_8.minK + i;
          const sx = axS8.px(k);
          const sy = axS8.py(p * uS8B);
          g.line([sx, axS8.y0, sx, sy], P.purple, 2.0, tS8B * 0.72, false, false, false, 4);
          drawCross(g, sx, sy, 5.4, P.purple, {st: 2.2, a: tS8B * 0.94, glow: 6});
        }
      }

      // Exact 8-fold convolution of Distribution A (towering cyan bullets strictly on every third integer!)
      if (tS8A > 0.005) {
        const uS8A = ease(tS8A);
        for (let i = 0; i < TWIN_A_8.probs.length; i++) {
          const p = TWIN_A_8.probs[i];
          if (p <= 1e-4) continue;
          const k = TWIN_A_8.minK + i;
          const sx = axS8.px(k);
          const sy = axS8.py(p * uS8A);
          g.line([sx, axS8.y0, sx, sy], P.cyan, 3.6, tS8A * 0.96, false, true, false, 10);
          drawGlowDot(g, sx, sy, 6.2, P.cyan, {a: tS8A, glow: 12});
        }
      }

      // 3x Height Ratio Callout Caliper in clean open space right of k = 38 (SEG 09)
      if (tThreeX > 0.005) {
        const pA32 = TWIN_A_8.probs[32 - TWIN_A_8.minK]; // 0.19638
        const pB32 = TWIN_B_8.probs[32 - TWIN_B_8.minK]; // 0.06655
        const xCal = axS8.px(40.2);
        const yTop = axS8.py(pA32);
        const yBot = axS8.py(pB32);

        // Horizontal dashed reference ticks from k=32 peaks rightward to caliper (arrow=false!)
        g.line([axS8.px(32) + 12, yTop, xCal - 14, yTop], P.cyan, 1.6, tThreeX * 0.68, false, false, true);
        g.line([axS8.px(32) + 12, yBot, xCal - 14, yBot], P.purple, 1.6, tThreeX * 0.68, false, false, true);
        drawVerticalCaliper(g, xCal, yTop, yBot, P.gold, {jawW: 11, a: tThreeX, t: tThreeX, st: 2.8, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{\\approx 3\\times \\text{ taller}}`, xCal + 24, (yTop + yBot) * 0.5, 27, 'formula', {
          align: 'left',
          a: clamp(tThreeX * 1.4),
          write: tThreeX,
          glow: 10,
        });
      }

      // Bottom Clash Observation (SEG 10, y = 846 << 885!)
      if (tClashNote > 0.005) {
        safeText(g, 'PMFs Refuse to Merge  ·  Clashing Heights', 960, 846, 24, 'anchor', {
          color: P.coral,
          a: tClashNote,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s11: Switching to CDFs — Both Clashing Staircases Collapse onto Phi!
  // frames=3986, speechFrames=3947, maxAnimFinish<=3932
  // =========================================================================
  s11_cdfs_collapse_together: (g, b) => {
    const intro = b.intro(0.5);
    const tAccum = onAt(b, 584, 120); // SEG 02: "accumulate all probability from -infinity up to c"
    const tPmfOut = offAt(b, 790, 80); // cleanly clear faint PMF stems as staircases rise
    const tStairs = onAt(b, 846, 120); // SEG 03: "Both discrete CDFs rise as staircases"
    const tStepCallouts = onAt(b, 1228, 96); // SEG 04: "Dist A taller risers 3 units apart, Dist B fine single-unit steps"
    const tOverlayPhi = onAt(b, 1721, 108); // SEG 05: "lay smooth normal CDF directly across both staircases at n = 8"
    const tHugN8 = onAt(b, 2150, 90); // SEG 06: "both staircases already hug exact same normal S-curve"
    const tN16 = onAt(b, 2508, 120); // SEG 07: "Double sample size from 8 to 16 -> alignment even tighter"
    const tShrinkFormula = onAt(b, 2857, 96); // SEG 08: "taller steps of Dist A shrink relative to sigma sqrt(n)"
    const tConclusion = onAt(b, 3600, 108); // SEG 10: "proves why general CLT speaks strictly in language of CDFs" (settles 3708 <= 3932)

    safeText(g, 'Switching to CDFs  ·  Immediate Convergence', 960, 52, 33, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- TOP EQUATION SLOT (y = 128): phaseSwap Cumulative Definition -> Standardized Convergence ----
    const [defOut, limIn] = phaseSwap(tN16);
    if (tAccum > 0.005 && defOut > 0.008) {
      g.tex(
        `F_{Z_n}(c) \\;=\\; P(Z_n \\le c) \\;=\\; \\sum_{k \\le n\\mu + c\\sigma\\sqrt{n}} p_{S_n}(k)`,
        960,
        128,
        32,
        'formula',
        {color: P.white, a: clamp(tAccum * 1.4) * defOut, write: tAccum, glow: 10},
      );
    }
    if (limIn > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{F_A^{(n)}(c)}\\;\\text{ and }\\;\\textcolor{${P.purple}}{F_B^{(n)}(c)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\Phi(c)}`,
        960,
        128,
        36,
        'formula',
        {color: P.white, a: limIn, glow: 12},
      );
    }

    // ---- FULL-STAGE STANDARDIZED CDF COORDINATE SYSTEM (x = 176..1744, y = 202..744) ----
    const ax = createAxes2D({
      x0: 176,
      x1: 1744,
      y0: 744,
      y1: 202,
      xRange: [-3.2, 3.2],
      yRange: [0, 1.06],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.88,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0.25, 0.5, 0.75, 1.0],
      yFmt: v => v.toFixed(2),
      gridAlpha: 0.13,
    });
    g.tex(`\\textcolor{${P.gold}}{c}`, ax.x1 + 40, ax.y0, 26, 'formula', {a: intro});
    g.tex(`F(c)`, ax.x0 - 20, ax.y1 - 30, 24, 'formula', {color: P.gloss, a: intro});

    // Stage n-badge upper-left of plot (smooth phaseSwap n=8 -> n=16!)
    const [n8BadgeOut, n16BadgeIn] = phaseSwap(tN16);
    if (intro > 0.005 && n8BadgeOut > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{n = 8}`, 296, 246, 36, 'formula', {a: intro * n8BadgeOut, glow: 12});
    }
    if (n16BadgeIn > 0.008) {
      g.tex(`\\textcolor{${P.green}}{n = 16}`, 306, 246, 38, 'formula', {a: n16BadgeIn, glow: 14});
    }

    // Legend row upper-left beneath n-badge (clear of the curve, since curve is ~0 near z = -3..-1.5!)
    if (tStairs > 0.005) {
      g.line([230, 304, 272, 304], P.cyan, 3.6, tStairs, false, false, false, 8);
      safeText(g, 'Dist A (Period 3)', 288, 304, 21, 'gloss', {
        color: P.cyan,
        align: 'left',
        a: tStairs,
        weight: 700,
      });
      g.line([230, 344, 272, 344], P.purple, 3.4, tStairs, false, false, false, 8);
      safeText(g, 'Dist B (Unit Steps)', 288, 344, 21, 'gloss', {
        color: P.purple,
        align: 'left',
        a: tStairs,
        weight: 700,
      });
    }
    if (tOverlayPhi > 0.005) {
      g.line([230, 384, 272, 384], P.green, 4.4, tOverlayPhi, false, false, false, 12);
      g.tex(`\\textcolor{${P.green}}{\\Phi(c) \\;\\text{(Normal CDF)}}`, 288, 384, 22, 'formula', {
        align: 'left',
        a: tOverlayPhi,
        glow: 8,
      });
    }

    // ---- OPENING ECHO: Clashing S_8 PMF stems & golden left-to-c accumulation sweep (f = 0..870) ----
    if (intro > 0.005 && tPmfOut > 0.008) {
      const aEcho = intro * tPmfOut;
      // Scale standardized PMF heights cleanly inside lower half of axes
      const hScale = 0.55;
      for (let i = 0; i < TWIN_B_8.probs.length; i++) {
        const p = TWIN_B_8.probs[i];
        if (p <= 1e-4) continue;
        const zk = (TWIN_B_8.minK + i - TWIN_B_8.mean) / TWIN_B_8.sigma;
        if (zk < -3.1 || zk > 3.1) continue;
        const sx = ax.px(zk);
        const sy = ax.py(p * TWIN_B_8.sigma * hScale);
        g.line([sx, ax.y0, sx, sy], P.purple, 2.0, aEcho * 0.55);
        drawCross(g, sx, sy, 4.5, P.purple, {st: 2.0, a: aEcho * 0.72, glow: 4});
      }
      for (let i = 0; i < TWIN_A_8.probs.length; i++) {
        const p = TWIN_A_8.probs[i];
        if (p <= 1e-4) continue;
        const zk = (TWIN_A_8.minK + i - TWIN_A_8.mean) / TWIN_A_8.sigma;
        if (zk < -3.1 || zk > 3.1) continue;
        const sx = ax.px(zk);
        const sy = ax.py(p * TWIN_A_8.sigma * hScale);
        g.line([sx, ax.y0, sx, sy], P.cyan, 3.2, aEcho * 0.78);
        drawGlowDot(g, sx, sy, 5.2, P.cyan, {a: aEcho * 0.85, glow: 8});
      }

      // Sweeping golden accumulation window (-infinity -> c) on SEG 02
      if (tAccum > 0.005) {
        const cCur = mix(-2.8, 0.55, ease(tAccum));
        const pxC = ax.px(cCur);
        g.poly(
          [
            [ax.x0, ax.y0],
            [ax.x0, ax.py(0.72)],
            [pxC, ax.py(0.72)],
            [pxC, ax.y0],
          ],
          {fill: P.gold, fillAlpha: 0.12, a: aEcho * tAccum, st: 0, main: false},
        );
        g.line([pxC, ax.py(0.74), pxC, ax.y0], P.gold, 2.6, aEcho * tAccum, false, false, true, 8);
        g.tex(`\\textcolor{${P.gold}}{\\sum_{k \\le c}}`, (ax.x0 + pxC) * 0.5, ax.py(0.62), 26, 'formula', {
          a: aEcho * tAccum,
          glow: 8,
        });
      }
    }

    // ---- EXACT CUMULATIVE STAIRCASES: Smooth Crossfade n = 8 -> n = 16! ----
    if (tStairs > 0.005) {
      const [aN8, aN16] = crossfade(tN16);
      if (aN8 > 0.008) {
        drawStdStaircase(g, ax, TWIN_B_8, P.purple, {st: 3.0, a: tStairs * aN8 * 0.92, t: tStairs, glow: 8});
        drawStdStaircase(g, ax, TWIN_A_8, P.cyan, {
          st: 3.4,
          a: tStairs * aN8,
          t: tStairs,
          glow: 10,
          dotR: 4.0,
        });
      }
      if (aN16 > 0.008) {
        drawStdStaircase(g, ax, TWIN_B_16, P.purple, {st: 2.8, a: aN16 * 0.92, glow: 8});
        drawStdStaircase(g, ax, TWIN_A_16, P.cyan, {st: 3.2, a: aN16, glow: 10, dotR: 3.2});
      }

      // Step-width comparison callouts on SEG 04 (fade smoothly out as n doubles to 16!)
      if (tStepCallouts > 0.005 && n8BadgeOut > 0.008) {
        const aCall = tStepCallouts * n8BadgeOut;
        // Dist A riser callout near z = 0 (k=32 -> 35 is 0 -> 0.50 in z)
        const pStepA: Point = [ax.px(0.25), ax.py(0.6)];
        drawCalloutArc(g, [ax.px(-0.9), ax.py(0.74)], pStepA, {
          bend: -0.18,
          color: P.cyan,
          st: 2.2,
          a: aCall,
          t: tStepCallouts,
          glow: 6,
        });
        safeText(g, 'Taller 3-Unit Risers', ax.px(-1.35), ax.py(0.78), 21, 'gloss', {
          color: P.cyan,
          a: aCall,
          weight: 700,
        });

        // Dist B fine steps callout near z = 0.67
        const pStepB: Point = [ax.px(0.65), ax.py(0.72)];
        drawCalloutArc(g, [ax.px(1.75), ax.py(0.54)], pStepB, {
          bend: 0.16,
          color: P.purple,
          st: 2.2,
          a: aCall,
          t: tStepCallouts,
          glow: 6,
        });
        safeText(g, 'Fine 1-Unit Steps', ax.px(2.05), ax.py(0.5), 21, 'gloss', {
          color: P.purple,
          a: aCall,
          weight: 700,
        });
      }
    }

    // ---- RADIANT SMOOTH EMERALD NORMAL CDF Phi(c) OVERLAY (SEG 05..10) ----
    if (tOverlayPhi > 0.005) {
      drawCurve2D(g, ax, normalCdf, {
        color: P.green,
        st: 4.4,
        a: tOverlayPhi,
        t: tOverlayPhi,
        xMin: -3.15,
        xMax: 3.15,
        glow: 16,
        steps: 104,
      });

      if (tHugN8 > 0.005 && n8BadgeOut > 0.008) {
        drawCheckMark(g, ax.px(1.85), ax.py(0.26), 19, P.green, {
          st: 3.0,
          a: tHugN8 * n8BadgeOut,
          glow: 10,
        });
        safeText(g, 'Both Already Hug Normal S-Curve', ax.px(1.85), ax.py(0.16), 22, 'anchor', {
          color: P.green,
          a: tHugN8 * n8BadgeOut,
          weight: 700,
        });
      }
    }

    // ---- STEP-SHRINKING LAW FOR n = 16 (SEG 08, lower-right open quadrant) ----
    if (tShrinkFormula > 0.005) {
      g.tex(
        `\\text{Lattice step: } \\frac{3}{\\sigma\\sqrt{n}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`,
        1406,
        626,
        29,
        'formula',
        {color: P.gold, a: clamp(tShrinkFormula * 1.4), write: tShrinkFormula, glow: 10},
      );
      safeText(g, 'Both Staircases Lock onto Normal CDF', 1406, 686, 22, 'gloss', {
        color: P.green,
        a: tShrinkFormula,
        weight: 700,
      });
    }

    // ---- FINAL TAKEAWAY (SEG 10, y = 836 << 885!) ----
    if (tConclusion > 0.005) {
      safeText(g, 'Integration Smooths Gaps  ·  CLT Governs CDFs', 960, 836, 25, 'anchor', {
        color: P.green,
        a: tConclusion,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s12: Question Hold #1 — Why Period-Three PMF Never Matches the Bell
  // kind=question | frames=3459 | speechFrames=3459 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3444 (<= speechFrames - 15) -> 0 moving px across 180f hold!
  // - THREE COMPLETELY NEUTRAL, UNBIASED identical P.gold option rings!
  // - (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // - NO custom countdown circle (engine mounts 3.0s #FFD43B arc at (960, 843)).
  // =========================================================================
  s12_lattice_pmf_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3444 <= 3459 - 15: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tDraws = onAt(bLock, 478, 84); // SEG 02: "X_i from Distribution A takes values strictly in 1, 4, or 7"
    const tMod3 = onAt(bLock, 937, 84); // SEG 03: "modulo three: 1, 4, and 7 all leave remainder 1"
    const tAxis = onAt(bLock, 1255, 84); // SEG 04: "add eight independent copies to form S_8"
    const tSumMod = onAt(bLock, 1584, 84); // SEG 05: "every outcome of S_8 leaves remainder 2 mod 3"
    const tNormal = onAt(bLock, 1938, 96); // SEG 06: "approximating normal curve assigns smooth positive height everywhere"
    const tZoom = onAt(bLock, 2284, 108); // SEG 07: "zoom in on 29..35, bullets vs empty hollow rings"
    const tAsk = onAt(bLock, 2677, 72); // SEG 08: "Why can the PMF of S_8 never match normal bell at every integer?"
    const tOpt1 = onAt(bLock, 3010, 48); // SEG 09: "period three spacing" (settles 3058)
    const tOpt2 = onAt(bLock, 3264, 48); // SEG 09: "variance is infinite" (settles 3312)
    const tOpt3 = onAt(bLock, 3374, 48); // SEG 09: "mean is nonzero" (settles 3422 <= 3444!)

    // Header cleanly swaps when question arrives
    const [hdrOut, askHdrIn] = phaseSwap(tAsk);
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Period-Three Lattice  ·  Distribution A', 960, 52, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (askHdrIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Why the PMF Cannot Match', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: askHdrIn,
        weight: 700,
      });
    }

    // ---- UPPER MODULO-3 CONTEXT STRIP (y = 114, strictly clear of plot) ----
    if (tDraws > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{X_i \\in \\{1,\\, 4,\\, 7\\}}`, 350, 114, 26, 'formula', {
        a: clamp(tDraws * 1.4),
        write: tDraws,
        glow: 8,
      });
    }
    if (tMod3 > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{X_i \\equiv 1 \\pmod{3}}`, 960, 114, 26, 'formula', {
        a: clamp(tMod3 * 1.4),
        write: tMod3,
        glow: 8,
      });
    }
    if (tSumMod > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{S_8 \\equiv 8 \\equiv 2 \\pmod{3}}`, 1560, 114, 26, 'formula', {
        a: clamp(tSumMod * 1.4),
        write: tSumMod,
        glow: 8,
      });
    }

    // ---- CENTER ZOOMED WINDOW OF S_8 NEAR k = 32 (y = 172..482, ticks at 514 << 760!) ----
    if (tAxis > 0.005) {
      const ax = createAxes2D({
        x0: 250,
        x1: 1670,
        y0: 478,
        y1: 176,
        xRange: [28, 36],
        yRange: [0, 0.235],
      });

      // Clean zoomed integer axis (29..35)
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, tAxis * 0.9, true, true);
      g.tex(`k`, ax.x1 + 48, ax.y0, 26, 'formula', {color: P.gloss, a: tAxis});

      for (const k of [29, 30, 31, 32, 33, 34, 35]) {
        const sx = ax.px(k);
        const isHit = k % 3 === 2;
        g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], isHit ? P.cyan : P.gloss, isHit ? 2.4 : 1.7, tAxis * 0.88);
        g.text(String(k), sx, ax.y0 + 30, 23, 'number', {
          color: isHit ? P.cyan : P.gloss,
          a: tAxis * 0.94,
          weight: isHit ? 700 : 400,
        });
      }

      // Faint continuous emerald Normal N(32, 36) bell across every real number (SEG 06)
      if (tNormal > 0.005) {
        const bellFn = (x: number) => normalPdf(x, 32, 6);
        drawShadedArea(g, ax, bellFn, 28.2, 35.8, P.green, {fillAlpha: 0.14, a: tNormal, steps: 72});
        drawCurve2D(g, ax, bellFn, {
          color: P.green,
          st: 3.4,
          a: tNormal * 0.84,
          t: tNormal,
          xMin: 28.2,
          xMax: 35.8,
          glow: 10,
          steps: 80,
        });
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(32,\\, 36)}`, ax.px(35.45), ax.py(normalPdf(35.45, 32, 6)) - 34, 24, 'formula', {
          a: tNormal,
          glow: 8,
        });
      }

      // Towering cyan bullets at 29, 32, 35 vs empty coral hollow rings at 30, 31, 33, 34 (SEG 07)
      if (tZoom > 0.005) {
        const uZ = ease(tZoom);
        for (const k of [29, 30, 31, 32, 33, 34, 35]) {
          const p = TWIN_A_8.probs[k - TWIN_A_8.minK] ?? 0;
          const sx = ax.px(k);
          if (p > 1e-4) {
            const sy = ax.py(p * uZ);
            g.line([sx, ax.y0, sx, sy], P.cyan, 5.4, tZoom, false, true, false, 12);
            drawGlowDot(g, sx, sy, 9.5, P.cyan, {a: tZoom, glow: 14});
            g.tex(`\\textcolor{${P.cyan}}{${p.toFixed(3)}}`, sx, ax.py(p) - 30, 21, 'formula', {
              a: tZoom,
              glow: 6,
            });
          } else {
            // Empty coral hollow ring sitting squarely on zero probability
            drawRing(g, sx, ax.y0, 9.5, P.coral, {st: 3.2, a: tZoom, glow: 10});
            g.tex(`\\textcolor{${P.coral}}{0}`, sx, ax.y0 - 30, 21, 'formula', {a: tZoom * 0.92});
          }
        }

        // Clean mini legend nestled in the wide open velvet pocket between k = 29 and k = 32
        drawGlowDot(g, 588, 204, 7.0, P.cyan, {a: tZoom, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{p_{S_8}(k) > 0}`, 612, 204, 22, 'formula', {align: 'left', a: tZoom});
        drawRing(g, 588, 248, 7.5, P.coral, {st: 2.6, a: tZoom, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{p_{S_8}(k) = 0}`, 612, 248, 22, 'formula', {align: 'left', a: tZoom});
      }
    }

    // ---- QUESTION FORMULA (y = 574, strictly clear of options & timer zone!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\text{Why can't } \\textcolor{${P.cyan}}{p_{S_8}(k)} \\text{ match } \\textcolor{${P.green}}{\\mathcal{N}(32, 36)} \\text{ at every integer } k?`,
        960,
        574,
        30,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 10},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, UNBIASED IDENTICAL P.gold OPTION RINGS (y = 652 / 706 << 760!) ----
    // Lowest text edge: 706 + 16 = 722 << 760 -> (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
    const drawNeutralOption = (cx: number, letter: string, label: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 650, 23, P.gold, {st: 2.8, a: alpha, glow: 8});
      safeText(g, letter, cx, 650, 23, 'anchor', {color: P.gold, a: alpha, weight: 700});
      safeText(g, label, cx, 706, 25, 'anchor', {color: P.white, a: alpha, weight: 700});
    };
    drawNeutralOption(450, 'A', 'Period 3 gaps', tOpt1);
    drawNeutralOption(960, 'B', 'Infinite var', tOpt2);
    drawNeutralOption(1470, 'C', 'Nonzero mean', tOpt3);
  },

  // =========================================================================
  // s13: Zero-Spoiler Resolution & Practical Affine Bridge (Z_n <-> S_n)
  // frames=3868, speechFrames=3829, maxAnimFinish<=3814
  // ZERO-SPOILER RULE:
  // - f = 0..81: ALL 3 option rings render 100% IDENTICAL neutral P.white!
  // - Exact spoken answer onset f = 82 ("period[82]"): smooth crossfade -> P.gold!
  // =========================================================================
  s13_practical_sn_affine_bridge: (g, b) => {
    const intro = b.intro(0.45);
    const tWin = onAt(b, 82, 72); // SEG 01: exact onset "period[82] three[107] lattice[131] spacing"
    const tZeroForever = onAt(b, 210, 84); // SEG 01: "two thirds of all integers carry probability zero forever"
    const tAnyN = onAt(b, 486, 120); // SEG 02: "how huge n grows, sums from 1,4,7 hit only every third integer"
    const tBridge = onAt(b, 998, 78); // SEG 03: "Tsitsiklis bridges straight to everyday practical computation"
    const tZnStd = onAt(b, 1375, 90); // SEG 04: "treating standardized Z_n as standard normal Z"
    const tAffineRel = onAt(b, 1685, 96); // SEG 05: "algebra connecting Z_n and raw sum S_n: affine linear function"
    const tInvert = onAt(b, 2081, 96); // SEG 06: "Inverting gives S_n = sigma sqrt(n) Z_n + n mu"
    const tL10 = onAt(b, 2502, 90); // SEG 07: "golden theorem from Lecture 10: any linear function of normal stays normal"
    const tSnNormal = onAt(b, 2978, 108); // SEG 08..09: "treating S_n as general normal, mean n mu, variance n sigma^2"
    const tSplit = onAt(b, 3430, 108); // SEG 10: "Keep rigor and practice clear: Z_n limit vs S_n practical" (settles 3538 <= 3814)

    // Header cleanly swaps on Phase 2 transition (100% spoiler-free Phase 1 title!)
    const [p1Out, p2In] = phaseSwap(tBridge);
    if (intro > 0.005 && p1Out > 0.008) {
      safeText(g, 'Resolution  ·  PMF vs. Normal Bell', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: intro * p1Out,
        weight: 700,
      });
    }
    if (p2In > 0.008) {
      safeText(g, 'Practical Bridge  ·  Affine Mapping to Raw Sums', 960, 52, 33, 'anchor', {
        color: P.purple,
        a: p2In,
        weight: 700,
      });
    }

    // =========================================================================
    // PHASE 1 (f = 0..1030): ZERO-SPOILER OPTION RESOLUTION & PERMANENT MOD-3 GAPS
    // =========================================================================
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;
      const uWin = ease(tWin);
      const [winWhiteA, winGoldA] = crossfade(tWin);
      const dimSide = mix(1.0, 0.36, uWin);

      // Option A: Period 3 gaps — 100% IDENTICAL neutral P.white for f = 0..81, then smooth crossfade -> P.gold!
      const rWin = mix(24, 30, uWin);
      const stWin = mix(2.4, 3.6, uWin);
      const glowWin = mix(4, 16, uWin);
      if (winWhiteA > 0.005) {
        drawRing(g, 450, 206, rWin, P.white, {st: stWin, a: a1 * winWhiteA, glow: glowWin});
        safeText(g, 'A', 450, 206, 24, 'anchor', {color: P.white, a: a1 * winWhiteA, weight: 700});
        safeText(g, 'Period 3 gaps', 450, 268, 26, 'anchor', {color: P.white, a: a1 * winWhiteA, weight: 700});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 450, 206, rWin, P.gold, {st: stWin, a: a1 * winGoldA, glow: glowWin});
        safeText(g, 'A', 450, 206, 24, 'anchor', {color: P.gold, a: a1 * winGoldA, weight: 700});
        safeText(g, 'Period 3 gaps', 450, 268, 26, 'anchor', {color: P.gold, a: a1 * winGoldA, weight: 700});
      }
      if (tWin > 0.005) {
        drawCheckMark(g, 514, 206, 17, P.green, {st: 3.2, a: a1 * tWin, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{k \\equiv 2 \\pmod{3}}`, 450, 326, 26, 'formula', {
          a: a1 * clamp(tWin * 1.4),
          write: tWin,
          glow: 10,
        });
      }

      // Option B: Infinite var (100% identical neutral P.white for f=0..81, then dims & crossed out)
      drawRing(g, 960, 206, 24, P.white, {st: 2.4, a: a1 * dimSide, glow: 4});
      safeText(g, 'B', 960, 206, 24, 'anchor', {color: P.white, a: a1 * dimSide, weight: 700});
      safeText(g, 'Infinite var', 960, 268, 26, 'anchor', {color: P.white, a: a1 * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 960, 206, 22, P.coral, {st: 3.0, a: a1 * tWin * 0.85, glow: 8});
        g.tex(`\\textcolor{${P.gloss}}{\\sigma^2 = 4.5 < \\infty}`, 960, 326, 23, 'formula', {a: a1 * tWin * 0.72});
      }

      // Option C: Nonzero mean (100% identical neutral P.white for f=0..81, then dims & crossed out)
      drawRing(g, 1470, 206, 24, P.white, {st: 2.4, a: a1 * dimSide, glow: 4});
      safeText(g, 'C', 1470, 206, 24, 'anchor', {color: P.white, a: a1 * dimSide, weight: 700});
      safeText(g, 'Nonzero mean', 1470, 268, 26, 'anchor', {color: P.white, a: a1 * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 1470, 206, 22, P.coral, {st: 3.0, a: a1 * tWin * 0.85, glow: 8});
        g.tex(`\\textcolor{${P.gloss}}{\\text{Shifts center only}}`, 1470, 326, 23, 'formula', {a: a1 * tWin * 0.72});
      }

      // Permanent 2/3 Zero-Lattice Rail (y = 430..750)
      if (tZeroForever > 0.005) {
        g.line([210, 412, 1710, 412], P.axis, 1.3, a1 * tZeroForever * 0.5, false, false, true);
        g.tex(
          `\\frac{2}{3} \\text{ of all integers carry } \\textcolor{${P.coral}}{P(S_n = k) = 0} \\text{ for every } n \\ge 1`,
          960,
          482,
          34,
          'formula',
          {color: P.white, a: a1 * clamp(tZeroForever * 1.4), write: tZeroForever, glow: 12},
        );

        // Visual 12-slot lattice grid showing eternal period-3 hits vs two empty coral rings
        const yLat = 660;
        const xStart = 300;
        const xEnd = 1620;
        g.line([xStart - 40, yLat, xEnd + 50, yLat], P.gloss, 2.2, a1 * tZeroForever * 0.85, true, false);
        for (let idx = 0; idx < 13; idx++) {
          const sx = mix(xStart, xEnd, idx / 12);
          const isHit = idx % 3 === 0;
          if (isHit) {
            const hStem = 72 + 28 * Math.exp(-Math.pow((idx - 6) / 5.2, 2));
            g.line([sx, yLat, sx, yLat - hStem * ease(tZeroForever)], P.cyan, 4.4, a1 * tZeroForever, false, true, false, 10);
            drawGlowDot(g, sx, yLat - hStem * ease(tZeroForever), 7.5, P.cyan, {a: a1 * tZeroForever, glow: 12});
          } else {
            drawRing(g, sx, yLat, 8.0, P.coral, {st: 2.8, a: a1 * tZeroForever, glow: 8});
          }
        }
      }

      if (tAnyN > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{S_n \\equiv n \\pmod{3}} \\qquad (n = 8,\\, 100,\\, 10^6,\\, \\dots)`,
          960,
          754,
          28,
          'formula',
          {a: a1 * clamp(tAnyN * 1.4), write: tAnyN, glow: 10},
        );
      }
    }

    // =========================================================================
    // PHASE 2 (f = 1042..3868): AFFINE RAIL BRIDGE (Z_n -> S_n = sigma*sqrt(n)*Z_n + n*mu)
    // =========================================================================
    if (p2In > 0.004) {
      const a2 = p2In;

      // Top Algebraic Bridge Slot (y = 136): phaseSwap Z_n = (S_n - n mu)/(sigma sqrt(n)) -> S_n = sigma sqrt(n) Z_n + n mu
      const [zFormOut, sFormIn] = phaseSwap(tInvert);
      if (tAffineRel > 0.005 && zFormOut > 0.008) {
        g.tex(
          `\\textcolor{${P.green}}{Z_n} \\;=\\; \\frac{\\textcolor{${P.cyan}}{S_n} - \\textcolor{${P.gold}}{n\\mu}}{\\textcolor{${P.purple}}{\\sigma\\sqrt{n}}}`,
          960,
          140,
          38,
          'formula',
          {color: P.white, a: a2 * clamp(tAffineRel * 1.4) * zFormOut, write: tAffineRel, glow: 12},
        );
      }
      if (sFormIn > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{S_n} \\;=\\; \\textcolor{${P.purple}}{\\sigma\\sqrt{n}}\\,\\textcolor{${P.green}}{Z_n} \\;+\\; \\textcolor{${P.gold}}{n\\mu}`,
          960,
          140,
          42,
          'formula',
          {color: P.white, a: a2 * sFormIn, glow: 14},
        );
      }

      // ---- LEFT BELL STAGE: Standardized Z_n ~ N(0, 1) (x = 120..730, y = 236..478) ----
      if (tZnStd > 0.005) {
        const axL = createAxes2D({
          x0: 128,
          x1: 722,
          y0: 472,
          y1: 242,
          xRange: [-3.8, 3.8],
          yRange: [0, 0.48],
        });
        g.line([axL.x0, axL.y0, axL.x1 + 18, axL.y0], P.gloss, 2.2, a2 * tZnStd * 0.9, true, true);
        drawShadedArea(g, axL, x => normalPdf(x, 0, 1), -3.7, 3.7, P.green, {
          fillAlpha: 0.2,
          a: a2 * tZnStd,
          steps: 72,
        });
        drawCurve2D(g, axL, x => normalPdf(x, 0, 1), {
          color: P.green,
          st: 3.8,
          a: a2 * tZnStd,
          t: tZnStd,
          xMin: -3.7,
          xMax: 3.7,
          glow: 12,
          steps: 80,
        });
        drawFulcrum(g, axL.px(0), axL.y0, 11, P.green, {a: a2 * tZnStd, glow: 8});
        g.tex(`0`, axL.px(0), axL.y0 + 30, 22, 'formula', {color: P.green, a: a2 * tZnStd});
        g.tex(`-1`, axL.px(-1), axL.y0 + 30, 20, 'formula', {color: P.gloss, a: a2 * tZnStd * 0.85});
        g.tex(`+1`, axL.px(1), axL.y0 + 30, 20, 'formula', {color: P.gloss, a: a2 * tZnStd * 0.85});
        g.tex(`\\textcolor{${P.green}}{Z_n \\approx \\mathcal{N}(0,\\, 1)}`, 425, 226, 27, 'formula', {
          a: a2 * clamp(tZnStd * 1.4),
          write: tZnStd,
          glow: 10,
        });
      }

      // ---- CENTER GLOWING VIOLET AFFINE RAIL (x = 768..1152, y = 342) ----
      if (tAffineRel > 0.005) {
        const uRail = ease(tInvert);
        const railCol = P.purple;
        // Luminous violet beam stretching from Z_n into S_n!
        g.zoomRibbon(
          [780, 780, 342],
          [mix(792, 1138, Math.max(ease(tAffineRel) * 0.45, uRail)), mix(792, 1138, Math.max(ease(tAffineRel) * 0.45, uRail)), 342],
          railCol,
          {fillAlpha: 0.2, st: 0, a: a2 * tAffineRel * 0.3, t: 1},
        );
        g.bezier([776, 342], [890, 314], [1030, 314], [1144, 342], railCol, {
          st: 3.8,
          a: a2 * tAffineRel,
          t: Math.max(ease(tAffineRel) * 0.65, uRail),
          arrow: true,
          glow: 14,
        });
        g.tex(`\\textcolor{${P.purple}}{\\times\\,\\sigma\\sqrt{n}}`, 960, 286, 24, 'formula', {
          a: a2 * Math.max(tAffineRel * 0.45, tInvert),
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{+\\,n\\mu}`, 960, 368, 24, 'formula', {
          a: a2 * Math.max(tAffineRel * 0.45, tInvert),
          glow: 8,
        });
      }

      if (tL10 > 0.005) {
        safeText(g, 'Lecture 10: Affine Map', 960, 434, 21, 'gloss', {
          color: P.gold,
          a: a2 * tL10,
          weight: 700,
        });
        safeText(g, 'Normal Stays Normal', 960, 466, 21, 'gloss', {
          color: P.gold,
          a: a2 * tL10,
          weight: 700,
        });
      }

      // ---- RIGHT BELL STAGE: Raw Sum S_n ~ N(n mu, n sigma^2) (x = 1190..1800, y = 236..478) ----
      if (tSnNormal > 0.005) {
        const uSn = ease(tSnNormal);
        const axR = createAxes2D({
          x0: 1198,
          x1: 1792,
          y0: 472,
          y1: 242,
          xRange: [-3.8, 3.8],
          yRange: [0, 0.48],
        });
        // Visually stretched wider & shifted rightward (mu_vis = +0.55, sig_vis = 1.48) to show affine dilation!
        const sigVis = mix(1.0, 1.48, uSn);
        const muVis = mix(0.0, 0.42, uSn);
        const snCurve = (x: number) => normalPdf(x, muVis, sigVis) * 1.12;

        g.line([axR.x0, axR.y0, axR.x1 + 18, axR.y0], P.gloss, 2.2, a2 * tSnNormal * 0.9, true, true);
        drawShadedArea(g, axR, snCurve, -3.7, 3.7, P.purple, {
          fill2: P.cyan,
          fillAlpha: 0.24,
          a: a2 * tSnNormal,
          steps: 72,
        });
        drawCurve2D(g, axR, snCurve, {
          color: P.cyan,
          st: 3.8,
          a: a2 * tSnNormal,
          t: tSnNormal,
          xMin: -3.7,
          xMax: 3.7,
          glow: 12,
          steps: 80,
        });

        const pxMean = axR.px(muVis);
        drawFulcrum(g, pxMean, axR.y0, 11, P.gold, {a: a2 * tSnNormal, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{n\\mu}`, pxMean, axR.y0 + 30, 23, 'formula', {a: a2 * tSnNormal});
        drawCaliper(g, pxMean, axR.px(muVis + sigVis), axR.py(0.14), P.purple, {
          jawH: 8,
          a: a2 * tSnNormal,
          t: tSnNormal,
          st: 2.2,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.purple}}{\\sigma\\sqrt{n}}`, axR.px(muVis + sigVis * 0.5), axR.py(0.19), 20, 'formula', {
          a: a2 * tSnNormal,
        });
        g.tex(`\\textcolor{${P.cyan}}{S_n \\approx \\mathcal{N}(n\\mu,\\, n\\sigma^2)}`, 1495, 226, 27, 'formula', {
          a: a2 * clamp(tSnNormal * 1.4),
          write: tSnNormal,
          glow: 10,
        });
      }

      // ---- LOWER HAIRLINE SPLIT: STRICT LIMIT vs PRACTICAL CALCULATION (SEG 10, y = 576..824) ----
      if (tSplit > 0.005) {
        g.line([140, 566, 1780, 566], P.axis, 1.3, a2 * tSplit * 0.55, false, false, true);
        g.line([960, 594, 960, 824], P.axis, 1.3, a2 * tSplit * 0.5, false, false, true);

        safeText(g, 'Strict Mathematical Limit', 525, 624, 25, 'anchor', {
          color: P.green,
          a: a2 * tSplit,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.green}}{Z_n} = \\frac{S_n - n\\mu}{\\sigma\\sqrt{n}} \\;\\xrightarrow{\\,d\\,}\\; \\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`,
          525,
          726,
          33,
          'formula',
          {color: P.white, a: a2 * clamp(tSplit * 1.4), write: tSplit, glow: 12},
        );

        safeText(g, 'Everyday Practical Calculation', 1395, 624, 25, 'anchor', {
          color: P.purple,
          a: a2 * tSplit,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{S_n} \\;\\approx\\; \\textcolor{${P.purple}}{\\mathcal{N}(n\\mu,\\, n\\sigma^2)}`,
          1395,
          726,
          36,
          'formula',
          {color: P.white, a: a2 * clamp(tSplit * 1.4), write: tSplit, glow: 12},
        );
      }
    }
  },

  // =========================================================================
  // s14: How Large Must n Be? — Exact Uniform{1..8} Convolutions (n=1,2,4,32)
  // frames=3834, speechFrames=3795, maxAnimFinish<=3780
  // =========================================================================
  s14_symmetric_uniform_convergence: (g, b) => {
    const intro = b.intro(0.5);
    const tFiniteScale = onAt(b, 407, 96); // SEG 02: "n approaching infinity yet real life n might be 15, 20, or 30"
    const tSmallAcc = onAt(b, 1130, 96); // SEG 04: "CLT turns out astonishingly accurate even at small finite n"
    const tShapeDep = onAt(b, 1637, 96); // SEG 05: "convergence speed depends on starting shape of X_i"
    const tExpOpen = onAt(b, 1888, 78); // SEG 06: "Tsitsiklis's first visual experiment: symmetric uniform {1..8}"
    const tN1 = onAt(b, 2110, 96); // SEG 06..07: "discrete uniform 1..8 -> flat horizontal bar at n = 1"
    const tN2 = onAt(b, 2590, 120); // SEG 08: "Add two copies by convolution -> crisp symmetric triangle"
    const tN4 = onAt(b, 3012, 120); // SEG 09: "Convolve triangle with itself -> n = 4 unmistakable bell"
    const tN32 = onAt(b, 3440, 126); // SEG 10: "By n = 32, visually indistinguishable from exact normal curve" (settles 3566 <= 3780)

    const [p1Out, p2In] = phaseSwap(tExpOpen);

    // Header cleanly transitions from Finite-n Question -> Uniform{1..8} Experiment
    if (intro > 0.005 && p1Out > 0.008) {
      safeText(g, 'How Large Must n Be in Practice', 960, 54, 33, 'anchor', {
        color: P.gold,
        a: intro * p1Out,
        weight: 700,
      });
    }
    if (p2In > 0.008) {
      safeText(g, 'Symmetric Convergence  ·  Discrete Uniform', 960, 54, 33, 'anchor', {
        color: P.cyan,
        a: p2In,
        weight: 700,
      });
    }

    // =========================================================================
    // PHASE 1 (f = 0..1920): FINITE n (15, 20, 30) vs INFINITY & SHAPE DEPENDENCE
    // =========================================================================
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      // Horizontal n-horizon axis comparing real-life finite n=15,20,30 against infinity
      const yLine = 266;
      const xL = 200;
      const xR = 1720;
      g.line([xL, yLine, xR, yLine], P.gloss, 2.6, a1 * 0.9, true, true);
      g.tex(`\\textcolor{${P.gloss}}{n \\to \\infty}`, xR - 46, yLine - 42, 29, 'formula', {a: a1});

      if (tFiniteScale > 0.005) {
        const marks: readonly [number, string, number][] = [
          [420, '15', 0],
          [560, '20', 0.14],
          [730, '30', 0.28],
        ];
        marks.forEach(([mx, lbl, delay]) => {
          const p = ease(clamp((tFiniteScale - delay) / 0.6));
          if (p <= 0.01) return;
          g.line([mx, yLine - 16, mx, yLine + 16], P.gold, 3.0, a1 * p, false, true, false, 10);
          drawGlowDot(g, mx, yLine, 7.5, P.gold, {a: a1 * p, glow: 12});
          g.tex(`\\textcolor{${P.gold}}{n = ${lbl}}`, mx, yLine + 48, 26, 'formula', {a: a1 * p, glow: 8});
        });

        drawBrace(g, 370, 780, yLine - 28, {dir: 'up', depth: 18, color: P.gold, st: 2.4, a: a1 * tFiniteScale, glow: 8});
        safeText(g, 'Real-Life Sample Sizes', 575, yLine - 72, 24, 'anchor', {
          color: P.gold,
          a: a1 * tFiniteScale,
          weight: 700,
        });
      }

      if (tSmallAcc > 0.005) {
        drawCheckMark(g, 1180, yLine - 72, 19, P.green, {st: 3.2, a: a1 * tSmallAcc, glow: 10});
        safeText(g, 'Surprisingly Accurate at Small n', 1426, yLine - 72, 24, 'anchor', {
          color: P.green,
          a: a1 * tSmallAcc,
          weight: 700,
        });
      }

      // Two archetype previews showing why convergence speed depends on starting shape of X_i (SEG 05)
      if (tShapeDep > 0.005) {
        g.line([200, 412, 1720, 412], P.axis, 1.2, a1 * tShapeDep * 0.45, false, false, true);
        safeText(g, 'Speed Depends on Starting Shape', 960, 464, 26, 'anchor', {
          color: P.white,
          a: a1 * tShapeDep,
          weight: 700,
        });

        // Left silhouette: Symmetric Uniform (fast!)
        const axSym = createAxes2D({x0: 260, x1: 820, y0: 718, y1: 536, xRange: [-3, 3], yRange: [0, 0.5]});
        g.line([axSym.x0, axSym.y0, axSym.x1 + 16, axSym.y0], P.gloss, 2.0, a1 * tShapeDep * 0.85, true, false);
        drawStdHistBars(g, axSym, UNIF_1, P.cyan, {fillAlpha: 0.34, st: 2.0, a: a1 * tShapeDep, glow: 8});
        safeText(g, 'Symmetric Input  ·  Fast', 540, 770, 24, 'anchor', {
          color: P.cyan,
          a: a1 * tShapeDep,
          weight: 700,
        });

        // Right silhouette: Skewed Geometric (slower! Generous arrowhead clearance)
        const axSk = createAxes2D({x0: 1100, x1: 1660, y0: 718, y1: 536, xRange: [-2.2, 4.9], yRange: [0, 0.72]});
        g.line([axSk.x0, axSk.y0, axSk.x1 + 16, axSk.y0], P.gloss, 2.0, a1 * tShapeDep * 0.85, true, false);
        drawStdHistBars(g, axSk, GEOM_1, P.coral, {fillAlpha: 0.34, st: 2.0, a: a1 * tShapeDep, glow: 8});
        safeText(g, 'Skewed Input  ·  Slower', 1380, 770, 24, 'anchor', {
          color: P.coral,
          a: a1 * tShapeDep,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // PHASE 2 (f = 1932..3834): FOUR-STAGE EXACT UNIFORM{1..8} CONVOLUTION SYMPHONY
    // =========================================================================
    if (p2In > 0.004) {
      const a2 = p2In;

      // Top source badge
      g.tex(
        `X_i \\sim \\text{Uniform}\\{1, 2, \\dots, 8\\} \\qquad (\\mu = 4.5,\\; \\sigma^2 = 5.25)`,
        760,
        126,
        26,
        'formula',
        {color: P.cyan, a: a2, glow: 8},
      );

      // Standardized Coordinate Stage (x = 156..1346, y = 192..724)
      const ax = createAxes2D({
        x0: 156,
        x1: 1346,
        y0: 724,
        y1: 192,
        xRange: [-3.5, 3.5],
        yRange: [0, 0.48],
      });
      drawAxes2D(g, ax, {
        a: a2 * 0.88,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0.1, 0.2, 0.3, 0.4],
        yFmt: v => v.toFixed(1),
        gridAlpha: 0.12,
      });
      g.tex(`z`, ax.x1 + 36, ax.y0, 25, 'formula', {color: P.gloss, a: a2});

      // Morph weights for smooth continuous transformation n = 1 -> 2 -> 4 -> 32
      const u12 = ease(tN2);
      const u24 = ease(tN4);
      const u432 = ease(tN32);

      // Exact standardized morphing density function on fine z-grid!
      const morphUnif = (z: number) => {
        const h1 = stdHistHeight(UNIF_1, z);
        const h2 = stdHistHeight(UNIF_2, z);
        const h4 = stdHistHeight(UNIF_4, z);
        const h32 = stdSmoothHeight(UNIF_32, z);
        const s12 = mix(h1, h2, u12);
        const s124 = mix(s12, h4, u24);
        return mix(s124, h32, u432) * ease(tN1);
      };

      // Draw morphing shaded envelope + crisp contour!
      if (tN1 > 0.005) {
        const [cyanA, emTintA] = crossfade(tN32);
        if (cyanA > 0.008) {
          drawShadedArea(g, ax, morphUnif, -3.45, 3.45, P.cyan, {
            fill2: P.lightCyan,
            fillAlpha: 0.3,
            a: a2 * tN1 * cyanA,
            steps: 220,
            lineColor: P.cyan,
            st: 3.4,
            glow: 10,
          });
        }
        if (emTintA > 0.008) {
          drawShadedArea(g, ax, morphUnif, -3.45, 3.45, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.34,
            a: a2 * tN1 * emTintA,
            steps: 220,
            lineColor: P.cyan,
            st: 3.6,
            glow: 12,
          });
        }

        // Subtle crisp vertical bar dividers for discrete n = 1 (fade cleanly as n -> 2!)
        const barDiv1A = ease(tN1) * (1 - u12);
        if (barDiv1A > 0.01) {
          drawStdHistBars(g, ax, UNIF_1, P.cyan, {fillAlpha: 0.06, st: 1.8, a: a2 * barDiv1A, glow: 4});
        }
        const barDiv2A = u12 * (1 - u24);
        if (barDiv2A > 0.01) {
          drawStdHistBars(g, ax, UNIF_2, P.cyan, {fillAlpha: 0.05, st: 1.5, a: a2 * barDiv2A, glow: 4});
        }
      }

      // Overlaid Exact Emerald Standard Normal Curve N(0, 1) (ghost -> radiant lock!)
      const bellAlpha = mix(0.42, 1.0, u432);
      const bellGlow = mix(6, 16, u432);
      // Smoothly crossfade dashed guide into solid radiant emerald curve as n reaches 32!
      const [dashA, solidA] = crossfade(tN32);
      if (dashA > 0.008) {
        drawCurve2D(g, ax, x => normalPdf(x, 0, 1), {
          color: P.green,
          st: 2.6,
          a: a2 * bellAlpha * dashA,
          xMin: -3.45,
          xMax: 3.45,
          dashed: true,
          glow: bellGlow,
          steps: 100,
        });
      }
      if (solidA > 0.008) {
        drawCurve2D(g, ax, x => normalPdf(x, 0, 1), {
          color: P.green,
          st: 4.0,
          a: a2 * solidA,
          xMin: -3.45,
          xMax: 3.45,
          dashed: false,
          glow: 16,
          steps: 100,
        });
      }
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, ax.px(1.85), ax.py(normalPdf(1.4, 0, 1)) - 28, 25, 'formula', {
        a: a2 * mix(0.7, 1.0, u432),
        glow: 10,
      });

      // ---- RIGHT LIVE TELEMETRY & DIMINISHING MAX-ERROR GAUGE (x = 1412..1830, ZERO boxes!) ----
      g.line([1396, 198, 1396, 730], P.axis, 1.3, a2 * 0.45, false, false, true);

      // Stage Counter & Shape Descriptor via strictly disjoint phaseSwap chain!
      const [st1Out, st2In] = phaseSwap(tN2);
      const [st2Out, st4In] = phaseSwap(tN4);
      const [st4Out, st32In] = phaseSwap(tN32);

      const drawStageHdr = (nStr: string, desc: string, col: string, alpha: number) => {
        if (alpha <= 0.008) return;
        g.tex(`\\textcolor{${col}}{n = ${nStr}}`, 1620, 260, 50, 'formula', {a: a2 * alpha, glow: 14});
        safeText(g, desc, 1620, 330, 24, 'anchor', {color: col, a: a2 * alpha, weight: 700});
      };
      drawStageHdr('1', 'Flat Horizontal Bar', P.cyan, ease(tN1) * st1Out);
      drawStageHdr('2', 'Crisp Exact Triangle', P.cyan, st2In * st2Out);
      drawStageHdr('4', 'Unmistakable Bell', P.gold, st4In * st4Out);
      drawStageHdr('32', 'Indistinguishable Bell', P.green, st32In);

      // Exact Diminishing Max CDF Error Gauge: sup_z |F_{Z_n}(z) - Phi(z)|
      const err12 = mix(UNIF_1.maxCdfErr, UNIF_2.maxCdfErr, u12);
      const err124 = mix(err12, UNIF_4.maxCdfErr, u24);
      const errLive = mix(err124, UNIF_32.maxCdfErr, u432);

      safeText(g, 'Max CDF Error', 1620, 446, 22, 'gloss', {color: P.gloss, a: a2 * ease(tN1), weight: 700});
      g.tex(`\\sup_z |F_{Z_n}(z) - \\Phi(z)|`, 1620, 488, 22, 'formula', {color: P.gloss, a: a2 * ease(tN1) * 0.88});

      // Live proportional bar (max reference = 0.20 -> 340px wide)
      const gX0 = 1450;
      const gSpan = 340;
      const gY = 556;
      g.line([gX0, gY, gX0 + gSpan, gY], P.axis, 2.0, a2 * ease(tN1) * 0.45);
      const barW = Math.max(4, Math.min(gSpan, (errLive / 0.16) * gSpan));
      const [errColA, errColG] = crossfade(tN4);
      if (errColA > 0.008) {
        drawPolyBar(g, gX0, gX0 + barW, gY, 32, P.coral, {
          fill2: P.gold,
          fillAlpha: 0.45,
          a: a2 * ease(tN1) * errColA,
          glow: 10,
        });
      }
      if (errColG > 0.008) {
        drawPolyBar(g, gX0, gX0 + barW, gY, 32, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.48,
          a: a2 * ease(tN1) * errColG,
          glow: 12,
        });
      }
      g.tex(`\\textcolor{${P.white}}{${errLive.toFixed(3)}}`, 1620, 622, 34, 'formula', {
        a: a2 * ease(tN1),
        glow: 10,
      });

      if (st32In > 0.008) {
        drawCheckMark(g, 1528, 696, 17, P.green, {st: 3.0, a: a2 * st32In, glow: 10});
        safeText(g, 'Exact Visual Match', 1656, 696, 21, 'anchor', {color: P.green, a: a2 * st32In, weight: 700});
      }

      // Bottom 4-Stage Timeline Track (y = 816 << 885!)
      const trackY = 816;
      const nodes: readonly [number, string, number][] = [
        [360, 'n = 1', ease(tN1)],
        [760, 'n = 2', u12],
        [1160, 'n = 4', u24],
        [1560, 'n = 32', u432],
      ];
      g.line([360, trackY, 1560, trackY], P.axis, 2.0, a2 * 0.42);
      const progX = mix(mix(mix(360, 760, u12), 1160, u24), 1560, u432);
      g.line([360, trackY, progX, trackY], P.green, 3.6, a2 * ease(tN1), false, true, false, 10);
      nodes.forEach(([nx, lbl, actT]) => {
        const [offA, onA] = crossfade(actT);
        if (offA > 0.008) drawRing(g, nx, trackY, 9, P.axis, {st: 2.0, a: a2 * offA});
        if (onA > 0.008) drawGlowDot(g, nx, trackY, 9.5, P.green, {a: a2 * onA, glow: 12});
        g.tex(lbl, nx, trackY + 34, 21, 'formula', {color: P.gloss, a: a2 * mix(0.5, 1.0, actT)});
      });
    }
  },

  // =========================================================================
  // s15: Asymmetric Inputs — Steeply Skewed Truncated Geometric Lag (n=1,8,16,32)
  // frames=3915, speechFrames=3876, maxAnimFinish<=3861
  // =========================================================================
  s15_skewed_geometric_lag: (g, b) => {
    const intro = b.intro(0.5);
    const tStage = onAt(b, 392, 90); // SEG 02: "replaces uniform with steeply right-skewed truncated geometric PMF"
    const tN1 = onAt(b, 786, 96); // SEG 03: "At n = 1, piles sharply against left boundary, decays exponentially"
    const tN8 = onAt(b, 1210, 120); // SEG 04: "Convolve eight times to inspect S_8"
    const tFlanks = onAt(b, 1904, 96); // SEG 06: "left flank climbs steeply while right tail drags slowly downward"
    const tFlanksOut = offAt(b, 2290, 56); // cleanly retire n=8 flank callouts before n=16
    const tN16 = onAt(b, 2314, 120); // SEG 07: "Push onward to n = 16: symmetry improves yet unequal tails visible"
    const tN32 = onAt(b, 2736, 120); // SEG 08: "Reach n = 32: only whisper of skewness lingers beneath normal profile"
    const tMoral = onAt(b, 3236, 96); // SEG 09: "symmetric inputs converge in a handful, skewed need more"
    const tRule = onAt(b, 3648, 108); // SEG 10: "n around 20 to 30 delivers reliable normal approximation" (settles 3756 <= 3861)

    safeText(g, 'Asymmetric Inputs  ·  Truncated Geometric Lag', 960, 52, 33, 'anchor', {
      color: P.coral,
      a: intro,
      weight: 700,
    });

    if (tStage > 0.005) {
      g.tex(
        `X_i \\sim \\text{Truncated Geometric}\\{1, \\dots, 10\\} \\qquad (p_k \\propto 0.55^{k-1})`,
        760,
        122,
        25,
        'formula',
        {color: P.coral, a: clamp(tStage * 1.4), write: tStage, glow: 8},
      );

      // Standardized Coordinate Stage (x = 156..1346, y = 186..718)
      const ax = createAxes2D({
        x0: 156,
        x1: 1346,
        y0: 718,
        y1: 186,
        xRange: [-3.4, 4.2],
        yRange: [0, 0.72],
      });
      drawAxes2D(g, ax, {
        a: tStage * 0.88,
        xTicks: [-3, -2, -1, 0, 1, 2, 3, 4],
        yTicks: [0.2, 0.4, 0.6],
        yFmt: v => v.toFixed(1),
        gridAlpha: 0.12,
      });
      g.tex(`z`, ax.x1 + 36, ax.y0, 25, 'formula', {color: P.gloss, a: tStage});

      const u18 = ease(tN8);
      const u816 = ease(tN16);
      const u1632 = ease(tN32);

      // Exact standardized morphing density for Truncated Geometric n = 1 -> 8 -> 16 -> 32
      const morphGeom = (z: number) => {
        const h1 = stdHistHeight(GEOM_1, z);
        const h8 = stdHistHeight(GEOM_8, z);
        const h16 = stdHistHeight(GEOM_16, z);
        const h32 = stdSmoothHeight(GEOM_32, z);
        const s18 = mix(h1, h8, u18);
        const s1816 = mix(s18, h16, u816);
        return mix(s1816, h32, u1632) * ease(tN1);
      };

      // Smooth coral -> gold -> cyan-emerald crossfade as asymmetry fades into normality!
      if (tN1 > 0.005) {
        const [coralA, coolA] = crossfade(tN32);
        if (coralA > 0.008) {
          drawShadedArea(g, ax, morphGeom, -3.35, 4.15, P.coral, {
            fill2: P.orange,
            fillAlpha: 0.3,
            a: tN1 * coralA,
            steps: 240,
            lineColor: P.coral,
            st: 3.4,
            glow: 10,
          });
        }
        if (coolA > 0.008) {
          drawShadedArea(g, ax, morphGeom, -3.35, 4.15, P.cyan, {
            fill2: P.green,
            fillAlpha: 0.32,
            a: tN1 * coolA,
            steps: 240,
            lineColor: P.cyan,
            st: 3.6,
            glow: 12,
          });
        }

        // Crisp discrete bars at n = 1 (fade cleanly as convolution morphs to n = 8)
        const bar1A = ease(tN1) * (1 - u18);
        if (bar1A > 0.01) {
          drawStdHistBars(g, ax, GEOM_1, P.coral, {fillAlpha: 0.08, st: 1.8, a: bar1A, glow: 6});
        }
      }

      // Overlaid Exact Emerald Standard Normal Ghost N(0, 1) (dashed -> solid on n = 32!)
      const [gDashA, gSolidA] = crossfade(tN32);
      if (gDashA > 0.008) {
        drawCurve2D(g, ax, x => normalPdf(x, 0, 1), {
          color: P.green,
          st: 2.8,
          a: tStage * 0.78 * gDashA,
          xMin: -3.35,
          xMax: 4.15,
          dashed: true,
          glow: 8,
          steps: 104,
        });
      }
      if (gSolidA > 0.008) {
        drawCurve2D(g, ax, x => normalPdf(x, 0, 1), {
          color: P.green,
          st: 4.0,
          a: tStage * gSolidA,
          xMin: -3.35,
          xMax: 4.15,
          dashed: false,
          glow: 14,
          steps: 104,
        });
      }
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, ax.px(-1.95), ax.py(0.36), 24, 'formula', {
        a: tStage * 0.9,
        glow: 8,
      });

      // Flank asymmetry callouts on n = 8 (SEG 06, vanish cleanly before n = 16!)
      if (tFlanks > 0.005 && tFlanksOut > 0.008) {
        const aFl = tFlanks * tFlanksOut;
        drawCalloutArc(g, [ax.px(-2.2), ax.py(0.56)], [ax.px(-1.05), ax.py(0.33)], {
          bend: -0.18,
          color: P.coral,
          st: 2.4,
          a: aFl,
          t: tFlanks,
          glow: 8,
        });
        safeText(g, 'Steep Left Cliff', ax.px(-2.25), ax.py(0.61), 22, 'anchor', {
          color: P.coral,
          a: aFl,
          weight: 700,
        });

        drawCalloutArc(g, [ax.px(2.45), ax.py(0.36)], [ax.px(1.78), ax.py(0.11)], {
          bend: 0.2,
          color: P.gold,
          st: 2.4,
          a: aFl,
          t: tFlanks,
          glow: 8,
        });
        safeText(g, 'Sluggish Right Tail', ax.px(2.65), ax.py(0.41), 22, 'anchor', {
          color: P.gold,
          a: aFl,
          weight: 700,
        });
      }

      // ---- RIGHT LIVE TELEMETRY & SKEWNESS DECAY GAUGE (x = 1412..1836, ZERO boxes!) ----
      g.line([1396, 192, 1396, 724], P.axis, 1.3, tStage * 0.45, false, false, true);

      const [s1Out, s8In] = phaseSwap(tN8);
      const [s8Out, s16In] = phaseSwap(tN16);
      const [s16Out, s32In] = phaseSwap(tN32);

      const drawStageHdr = (nStr: string, desc: string, col: string, alpha: number) => {
        if (alpha <= 0.008) return;
        g.tex(`\\textcolor{${col}}{n = ${nStr}}`, 1622, 248, 48, 'formula', {a: alpha, glow: 14});
        safeText(g, desc, 1622, 314, 23, 'anchor', {color: col, a: alpha, weight: 700});
      };
      drawStageHdr('1', 'Steep Right Skew', P.coral, ease(tN1) * s1Out);
      drawStageHdr('8', 'Visible Tail Tilt', P.coral, s8In * s8Out);
      drawStageHdr('16', 'Unequal Tails Linger', P.gold, s16In * s16Out);
      drawStageHdr('32', 'Whisper of Skewness', P.green, s32In);

      // Exact live skewness decay: gamma_1(S_n) = gamma_1(X_1) / sqrt(n)
      const sk18 = mix(GEOM_1.skewness, GEOM_8.skewness, u18);
      const sk1816 = mix(sk18, GEOM_16.skewness, u816);
      const skLive = mix(sk1816, GEOM_32.skewness, u1632);

      const [gaugeOut, moralIn] = phaseSwap(tMoral);
      if (tN1 > 0.005 && gaugeOut > 0.008) {
        const aG = ease(tN1) * gaugeOut;
        safeText(g, 'Residual Skewness', 1622, 412, 22, 'gloss', {color: P.gloss, a: aG, weight: 700});
        g.tex(`\\gamma_1(S_n) = \\gamma_1 / \\sqrt{n}`, 1622, 452, 22, 'formula', {color: P.gloss, a: aG * 0.88});

        const gX0 = 1452;
        const gSpan = 340;
        const gY = 516;
        g.line([gX0, gY, gX0 + gSpan, gY], P.axis, 2.0, aG * 0.45);
        const wSk = Math.max(4, Math.min(gSpan, (skLive / GEOM_1.skewness) * gSpan));
        const [cA, gA] = crossfade(tN32);
        if (cA > 0.008) {
          drawPolyBar(g, gX0, gX0 + wSk, gY, 30, P.coral, {fill2: P.gold, fillAlpha: 0.45, a: aG * cA, glow: 10});
        }
        if (gA > 0.008) {
          drawPolyBar(g, gX0, gX0 + wSk, gY, 30, P.green, {fill2: P.cyan, fillAlpha: 0.48, a: aG * gA, glow: 12});
        }
        g.tex(`\\textcolor{${P.white}}{\\gamma_1 = ${skLive.toFixed(2)}}`, 1622, 576, 30, 'formula', {
          a: aG,
          glow: 10,
        });
      }

      // SEG 09 Moral Comparison right panel (clean phaseSwap with skewness gauge!)
      if (moralIn > 0.008) {
        safeText(g, 'Convergence Speed', 1622, 410, 23, 'anchor', {color: P.gold, a: moralIn, weight: 700});
        // Proportional visual bars: Symmetric n~4 vs Skewed n~25
        safeText(g, 'Symmetric', 1456, 480, 20, 'gloss', {color: P.cyan, align: 'left', a: moralIn, weight: 700});
        drawPolyBar(g, 1456, 1456 + 68 * ease(moralIn), 516, 26, P.cyan, {fillAlpha: 0.48, a: moralIn, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{n \\approx 4}`, 1542, 516, 22, 'formula', {align: 'left', a: moralIn});

        safeText(g, 'Skewed', 1456, 580, 20, 'gloss', {color: P.coral, align: 'left', a: moralIn, weight: 700});
        drawPolyBar(g, 1456, 1456 + 240 * ease(moralIn), 616, 26, P.coral, {fill2: P.gold, fillAlpha: 0.46, a: moralIn, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{n \\approx 20\\text{–}30}`, 1712, 616, 21, 'formula', {align: 'left', a: moralIn});
      }

      // Bottom Stage Track -> Rule of Thumb (y = 810, cleanly below axis!)
      const [trackOut, ruleIn] = phaseSwap(tRule);
      const aTrack = tN1 * trackOut;
      if (aTrack > 0.008) {
        const trackY = 804;
        const nodes: readonly [number, string, number][] = [
          [360, 'n = 1', ease(tN1)],
          [760, 'n = 8', u18],
          [1160, 'n = 16', u816],
          [1560, 'n = 32', u1632],
        ];
        g.line([360, trackY, 1560, trackY], P.axis, 2.0, aTrack * 0.42);
        const progX = mix(mix(mix(360, 760, u18), 1160, u816), 1560, u1632);
        g.line([360, trackY, progX, trackY], P.gold, 3.6, aTrack, false, true, false, 10);
        nodes.forEach(([nx, lbl, actT]) => {
          const [offA, onA] = crossfade(actT);
          if (offA > 0.008) drawRing(g, nx, trackY, 9, P.axis, {st: 2.0, a: aTrack * offA});
          if (onA > 0.008) drawGlowDot(g, nx, trackY, 9.5, P.gold, {a: aTrack * onA, glow: 12});
          g.tex(lbl, nx, trackY + 34, 21, 'formula', {color: P.gloss, a: aTrack * mix(0.5, 1.0, actT)});
        });
      }
      if (ruleIn > 0.008) {
        g.line([180, 774, 1740, 774], P.gold, 1.4, ruleIn * 0.56, false, false, true);
        g.tex(
          `\\text{Tsitsiklis Rule of Thumb:}\\quad \\textcolor{${P.gold}}{n \\approx 20\\text{–}30} \\quad (\\text{Faster if Symmetric})`,
          960,
          822,
          30,
          'formula',
          {color: P.white, a: ruleIn, glow: 12},
        );
      }
    }
  },

  // =========================================================================
  // s16: 300gsm Archival Cotton-Paper Plate #1 · The Central Limit Theorem Codex (§5.4)
  // frames=4740, speechFrames=4644
  // - STRICTLY PAPER_INK.* + ink: 'fountain' g.tex, 0 CJK, 0 g.rect()
  // - ALL motion settles STRICTLY BEFORE floor(0.65 * 4740) = 3081!
  //   (Last cue tRightAll finishes at f = 3048 < 3081 -> 60f settled shimmer = 0!)
  // =========================================================================
  s16_clt_foundations_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftFormal = onAt(b, 422, 84); // SEG 02: formal CLT for i.i.d. finite mu, sigma^2 (settles 506)
    const tLeftStd = onAt(b, 902, 84); // SEG 03: Z_n = (S_n - n mu)/(sigma sqrt(n)) (settles 986)
    const tLeftLimit = onAt(b, 1411, 84); // SEG 04: lim P(Z_n <= c) = Phi(c) (settles 1495)
    const tLeftUniv = onAt(b, 1835, 84); // SEG 05: universality (mu, sigma^2), Brownian & heavy-tail caveat (settles 1919)
    const tLeftPract = onAt(b, 2303, 84); // SEG 06: practical S_n ~ N(n mu, n sigma^2) (settles 2387)
    const tRightRigor = onAt(b, 2808, 84); // SEG 07: right column rigor reminder CDF vs PMF (settles 2892)
    const tRightBody = onAt(b, 2940, 108); // SEG 08..10: twin sketches + speed booktabs table (settles 3048 < 3081!)

    // Full-frame 300gsm archival cotton-paper specimen: x in [96..1824], y in [64..856] (y=885..1080 spotless #000000!)
    const px = 96;
    const py = 64;
    const pw = 1728;
    const ph = 792;
    g.paper([px, py, pw, ph], intro, 2054);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate I  ·  The Central Limit Theorem Codex', px + 46, py + 38, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 20  ·  § 5.4', px + pw - 46, py + 38, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 66, INK.carbon, {a: intro * 0.92, double: true, seed: 701});

    // Vertical Two-Column Monograph Spine (x = 960, y = py+80 .. py+ph-74)
    if (tLeftFormal > 0.005) {
      g.inkLine([960, py + 82, 960, py + ph - 74], INK.faintRule, {
        st: 1.4,
        a: tLeftFormal * 0.62,
        t: tLeftFormal,
        wobble: 0.22,
        wetTip: false,
        seed: 703,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 142..938): Formal CLT, Universality, Practical S_n & Caveat
    // =========================================================================
    if (tLeftFormal > 0.005) {
      g.watercolor([px + 46, py + 82, 796, 628], INK.prussianWash, {a: tLeftFormal * 0.06, t: tLeftFormal, seed: 709});
      safeText(g, '(I)  Formal Central Limit Theorem', px + 62, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftFormal,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `X_1, \\dots, X_n \\text{ i.i.d.},\\;\\; \\textcolor{${INK.prussian}}{\\mu},\\, \\textcolor{${INK.ochre}}{\\sigma^2} < \\infty`,
        px + 824,
        py + 108,
        19,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tLeftFormal * 1.3), write: tLeftFormal, ink: 'fountain'},
      );
    }

    // Standardization Anchor Z_n (SEG 03)
    if (tLeftStd > 0.005) {
      g.watercolor([px + 64, py + 138, 760, 102], INK.prussianWash, {a: tLeftStd * 0.14, t: tLeftStd, seed: 719});
      g.tex(
        `\\textcolor{${INK.prussian}}{Z_n} \\;=\\; \\frac{S_n - n\\mu}{\\sigma\\sqrt{n}} \\qquad (\\mathbb{E}[Z_n]=0,\\; \\operatorname{var}(Z_n)=1)`,
        540,
        py + 189,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tLeftStd * 1.3), write: tLeftStd, ink: 'fountain'},
      );
    }

    // Hero Limit Theorem P(Z_n <= c) -> Phi(c) (SEG 04)
    if (tLeftLimit > 0.005) {
      g.watercolor([px + 64, py + 258, 760, 98], INK.emeraldWash, {a: tLeftLimit * 0.2, t: tLeftLimit, seed: 727});
      g.tex(
        `\\lim_{n \\to \\infty} \\textcolor{${INK.emerald}}{P(Z_n \\le c)} \\;=\\; \\textcolor{${INK.emerald}}{\\Phi(c)} \\qquad (\\forall\\, c \\in \\mathbb{R})`,
        540,
        py + 307,
        29,
        'formula',
        {color: INK.carbon, a: clamp(tLeftLimit * 1.3), write: tLeftLimit, ink: 'fountain'},
      );
    }

    // Universality of (mu, sigma^2), Brownian Motion & Heavy-Tail Caution (SEG 05)
    if (tLeftUniv > 0.005) {
      g.booktabsRule(px + 64, 922, py + 378, INK.faintRule, {a: tLeftUniv * 0.65, t: tLeftUniv, double: false, seed: 733});
      safeText(g, 'Universality & Physical Scope', px + 68, py + 404, 20, 'gloss', {
        color: INK.prussian,
        a: tLeftUniv,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Only } \\textcolor{${INK.prussian}}{(\\mu,\\, \\sigma^2)} \\text{ needed} \\;\\cdot\\; \\text{Explains Brownian Motion}`,
        px + 68,
        py + 444,
        20,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tLeftUniv * 1.3), write: tLeftUniv, ink: 'fountain'},
      );

      // Vermilion Heavy-Tail Market Caution Bar (y = py + 478..552)
      g.watercolor([px + 64, py + 476, 760, 74], INK.vermilionWash, {a: tLeftUniv * 0.16, t: tLeftUniv, seed: 739});
      g.watercolor([px + 64, py + 476, 8, 74], INK.vermilion, {a: tLeftUniv * 0.85, t: tLeftUniv, style: 'bar', seed: 743});
      safeText(g, 'Heavy-Tail Caveat  ·  Financial Markets', px + 88, py + 498, 20, 'gloss', {
        color: INK.vermilion,
        a: tLeftUniv,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Extreme crashes exceed } \\mathcal{N} \\text{ tails; infinite } \\sigma^2 \\text{ breaks CLT.}`,
        px + 88,
        py + 530,
        19,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tLeftUniv * 1.3), write: tLeftUniv, ink: 'fountain'},
      );
    }

    // Practical Affine Rule for Raw Sum S_n (SEG 06, y = py + 572..698)
    if (tLeftPract > 0.005) {
      g.watercolor([px + 64, py + 576, 760, 114], INK.irisWash, {a: tLeftPract * 0.18, t: tLeftPract, seed: 751});
      safeText(g, 'Practical Calculation  ·  Affine Invariance', px + 84, py + 602, 20, 'gloss', {
        color: INK.iris,
        a: tLeftPract,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.iris}}{S_n} \\;=\\; \\sigma\\sqrt{n}\\,Z_n + n\\mu \\;\\approx\\; \\textcolor{${INK.iris}}{\\mathcal{N}(n\\mu,\\, n\\sigma^2)}`,
        540,
        py + 654,
        27,
        'formula',
        {color: INK.carbon, a: clamp(tLeftPract * 1.3), write: tLeftPract, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN (x = 980..1778): CDF vs PMF Twins Sketch + Booktabs Speed Table
    // Settles 100% by f = 3048 < 3081 = floor(0.65 * 4740) -> 60f shimmer = 0!
    // =========================================================================
    if (tRightRigor > 0.005) {
      g.watercolor([980, py + 82, 798, 628], INK.goldWash, {a: tRightRigor * 0.07, t: tRightRigor, seed: 757});
      safeText(g, '(II)  CDF Rigor & Speed', 996, py + 108, 22, 'gloss', {
        color: INK.ochre,
        a: tRightRigor,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{\\text{CDF } \\checkmark} \\quad\\text{vs.}\\quad \\textcolor{${INK.vermilion}}{\\text{Pointwise PMF/PDF } \\times}`,
        px + pw - 60,
        py + 108,
        19,
        'formula',
        {color: INK.carbon, align: 'right', a: clamp(tRightRigor * 1.3), write: tRightRigor, ink: 'fountain'},
      );

      g.watercolor([996, py + 136, 764, 58], INK.goldWash, {a: tRightRigor * 0.22, t: tRightRigor, seed: 761});
      g.tex(
        `\\text{Twins } \\textcolor{${INK.prussian}}{\\{1,4,7\\}} \\text{ vs } \\textcolor{${INK.iris}}{\\{1,2,4,6,7\\}}:\\; \\text{PMFs clash, CDFs merge onto } \\textcolor{${INK.emerald}}{\\Phi}`,
        1378,
        py + 165,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightRigor * 1.3), write: tRightRigor, ink: 'fountain'},
      );
    }

    // Hand-Inked Miniature Diagrams (PMF Clash + CDF Merge) & Booktabs Speed Table
    if (tRightBody > 0.005) {
      // ---- MINIATURE A (Upper-Right-Left, x = 1006..1358, y = py+220..374): S_8 PMF Clash ----
      const axP = createAxes2D({
        x0: 1006,
        x1: 1356,
        y0: py + 362,
        y1: py + 236,
        xRange: [12, 52],
        yRange: [0, 0.22],
      });
      g.tex(`\\textcolor{${INK.vermilion}}{S_8 \\text{ PMFs Clash } (3\\times)}`, 1181, py + 216, 20, 'formula', {
        a: tRightBody,
        ink: 'fountain',
      });
      g.inkLine([axP.x0, axP.y0, axP.x1 + 10, axP.y0], INK.carbon, {
        st: 1.6,
        a: tRightBody * 0.9,
        t: tRightBody,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 769,
      });
      // Dist B iris dense carpet on EVERY consecutive integer 14..50
      for (let k = 14; k <= 50; k++) {
        const p = TWIN_B_8.probs[k - TWIN_B_8.minK] ?? 0;
        if (p <= 1e-3) continue;
        const sx = axP.px(k);
        const sy = axP.py(p);
        g.inkLine([sx, axP.y0, sx, sy], INK.iris, {st: 1.1, a: tRightBody * 0.62, t: tRightBody, wobble: 0.08, wetTip: false, seed: 770 + k});
        g.dot(sx, sy, 2.0, INK.iris, tRightBody * 0.85);
      }
      // Dist A prussian bullets (period 3: 14, 17, ..., 50)
      for (let k = 14; k <= 50; k += 3) {
        const p = TWIN_A_8.probs[k - TWIN_A_8.minK] ?? 0;
        if (p <= 1e-3) continue;
        const sx = axP.px(k);
        const sy = axP.py(p);
        g.inkLine([sx, axP.y0, sx, sy], INK.prussian, {st: 2.3, a: tRightBody * 0.96, t: tRightBody, wobble: 0.1, wetTip: false, seed: 820 + k});
        g.dot(sx, sy, 3.6, INK.prussian, tRightBody * 0.98);
      }
      g.tex(`\\textcolor{${INK.prussian}}{\\bullet\\; \\{1,4,7\\}} \\quad \\textcolor{${INK.iris}}{\\cdot\\; \\{1,2,4,6,7\\}}`, 1181, py + 388, 17, 'formula', {
        a: tRightBody,
        ink: 'fountain',
      });

      // ---- MINIATURE B (Upper-Right-Right, x = 1404..1754, y = py+220..374): CDFs Merge onto Phi ----
      const axC = createAxes2D({
        x0: 1404,
        x1: 1754,
        y0: py + 362,
        y1: py + 236,
        xRange: [-3.0, 3.0],
        yRange: [0, 1.06],
      });
      g.tex(`\\textcolor{${INK.emerald}}{\\text{CDFs Collapse onto } \\Phi}`, 1579, py + 216, 20, 'formula', {
        a: tRightBody,
        ink: 'fountain',
      });
      g.inkLine([axC.x0, axC.y0, axC.x1 + 10, axC.y0], INK.carbon, {
        st: 1.6,
        a: tRightBody * 0.9,
        t: tRightBody,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 881,
      });
      // Exact n=8 Dist A staircase in Prussian ink
      const stairPts: Point[] = [];
      let prevF = 0;
      stairPts.push([axC.px(-3.0), axC.py(0)]);
      for (let i = 0; i < TWIN_A_8.probs.length; i++) {
        if (TWIN_A_8.probs[i] <= 1e-5) continue;
        const zk = (TWIN_A_8.minK + i - TWIN_A_8.mean) / TWIN_A_8.sigma;
        if (zk < -3.0 || zk > 3.0) {
          prevF = TWIN_A_8.cdf[i];
          continue;
        }
        stairPts.push([axC.px(zk), axC.py(prevF)]);
        stairPts.push([axC.px(zk), axC.py(TWIN_A_8.cdf[i])]);
        prevF = TWIN_A_8.cdf[i];
      }
      stairPts.push([axC.px(3.0), axC.py(prevF)]);
      drawInkCurve(g, stairPts, INK.prussian, {st: 1.8, a: tRightBody * 0.85, t: tRightBody});

      // Exact emerald Phi(z) S-curve
      const phiPts: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const zv = mix(-3.0, 3.0, i / 56);
        phiPts.push([axC.px(zv), axC.py(normalCdf(zv))]);
      }
      drawInkCurve(g, phiPts, INK.emerald, {st: 2.6, a: tRightBody * 0.98, t: tRightBody});
      g.tex(`\\textcolor{${INK.emerald}}{F_{Z_n}(c) \\to \\Phi(c)}`, 1579, py + 388, 18, 'formula', {
        a: tRightBody,
        ink: 'fountain',
      });

      // ---- BOOKTABS CONVERGENCE SPEED TABLE (Lower-Right, y = py+428..686) ----
      const tbX0 = 998;
      const tbX1 = 1758;
      const tbTop = py + 432;
      const tbMid = py + 474;
      const tbBot = py + 622;
      const colX = [tbX0 + 132, tbX0 + 328, tbX0 + 482, tbX0 + 648];

      g.booktabsRule(tbX0, tbX1, tbTop, INK.carbon, {a: tRightBody * 0.88, t: tRightBody, double: false, seed: 901});
      g.booktabsRule(tbX0, tbX1, tbMid, INK.faintRule, {a: tRightBody * 0.72, t: tRightBody, double: false, seed: 907});
      g.booktabsRule(tbX0, tbX1, tbBot, INK.carbon, {a: tRightBody * 0.88, t: tRightBody, double: false, seed: 911});

      safeText(g, 'Distribution', colX[0], tbTop + 21, 20, 'gloss', {color: INK.prussian, a: tRightBody, weight: 700});
      safeText(g, 'Shape', colX[1], tbTop + 21, 20, 'gloss', {color: INK.sepia, a: tRightBody, weight: 700});
      g.tex(`\\textcolor{${INK.ochre}}{\\text{Early } n}`, colX[2], tbTop + 21, 20, 'formula', {a: tRightBody, ink: 'fountain'});
      safeText(g, 'Bell Match', colX[3], tbTop + 21, 20, 'gloss', {color: INK.emerald, a: tRightBody, weight: 700});

      // Soft washes behind the two comparison rows
      g.watercolor([tbX0 + 4, tbMid + 8, tbX1 - tbX0 - 8, 56], INK.prussianWash, {a: tRightBody * 0.14, t: tRightBody, seed: 919});
      g.watercolor([tbX0 + 4, tbMid + 78, tbX1 - tbX0 - 8, 56], INK.vermilionWash, {a: tRightBody * 0.14, t: tRightBody, seed: 929});

      // Row 1: Uniform {1, ..., 8}
      g.tex(`\\text{Uniform}\\{1,\\dots,8\\}`, colX[0], tbMid + 36, 19, 'formula', {color: INK.prussian, a: tRightBody, ink: 'fountain'});
      safeText(g, 'Symmetric', colX[1], tbMid + 36, 20, 'gloss', {color: INK.carbon, a: tRightBody});
      g.tex(`n = 2\\;(\\triangle)`, colX[2], tbMid + 36, 19, 'formula', {color: INK.prussian, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{n = 4 \\to 32}`, colX[3], tbMid + 36, 19, 'formula', {a: tRightBody, ink: 'fountain'});

      // Row 2: Truncated Geometric
      g.tex(`\\text{Trunc. Geom.}`, colX[0], tbMid + 106, 19, 'formula', {color: INK.vermilion, a: tRightBody, ink: 'fountain'});
      safeText(g, 'Skewed', colX[1], tbMid + 106, 20, 'gloss', {color: INK.carbon, a: tRightBody});
      g.tex(`n = 8, 16\\;(\\text{tilt})`, colX[2], tbMid + 106, 18, 'formula', {color: INK.ochre, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.ochre}}{n \\approx 20\\text{–}30}`, colX[3], tbMid + 106, 19, 'formula', {a: tRightBody, ink: 'fountain'});

      // Practical takeaway whisper beneath table (y = py + 668)
      g.tex(
        `\\text{Rule of Thumb: } \\textcolor{${INK.emerald}}{n \\approx 20\\text{–}30} \\text{ suffices for most everyday laws.}`,
        1378,
        py + 668,
        20,
        'formula',
        {color: INK.carbon, a: tRightBody, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 60, INK.carbon, {a: intro * 0.9, double: true, seed: 937});
    safeText(g, 'The Central Limit Theorem Codex', px + 46, py + ph - 28, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 5.4', px + pw - 46, py + ph - 28, 19, 'source', {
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
