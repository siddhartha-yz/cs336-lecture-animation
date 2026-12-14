import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSignalWave,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact log-factorial table for overflow-free Binomial(n, p) PMF up to n = 128. */
const LOG_FACT: number[] = [0];
for (let i = 1; i <= 128; i++) {
  LOG_FACT.push(LOG_FACT[i - 1] + Math.log(i));
}

function binomialPmf(n: number, k: number, p = 0.5): number {
  if (k < 0 || k > n) return 0;
  const logC = LOG_FACT[n] - LOG_FACT[k] - LOG_FACT[n - k];
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** Smooth ramp helper for arbitrary numeric frame (allows clean clock freeze on question holds). */
function rampAt(frame: number, startFrame: number, dur = 36): number {
  return ease((frame - startFrame) / Math.max(1, dur));
}

/** Smooth filled region beneath a 2D curve using g.poly (zero box primitives). */
function drawShadedUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {
    fillAlpha = 0.25,
    a = 1,
    steps = 72,
    lineColor,
  }: {fillAlpha?: number; a?: number; steps?: number; lineColor?: string} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? 1.2 : 0, main: false});
}

/** Smooth g.poly vertical bar (100% zero box primitives). */
function drawPolyBar(
  g: Stage,
  xLeft: number,
  xRight: number,
  yTop: number,
  yBot: number,
  fill: string,
  {
    fillAlpha = 0.48,
    line = fill,
    st = 1.4,
    a = 1,
    glow = 0,
    main = false,
  }: {fillAlpha?: number; line?: string; st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.01 || xRight <= xLeft + 0.5 || yBot <= yTop + 0.5) return;
  g.poly(
    [
      [xLeft, yBot],
      [xLeft, yTop],
      [xRight, yTop],
      [xRight, yBot],
    ],
    {fill, fillAlpha, line, st, a, glow, main},
  );
}

function circlePoints(cx: number, cy: number, rx: number, ry: number, segs = 48, a0 = 0, a1 = Math.PI * 2): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Evaluate a cubic Bezier point at u in [0, 1]. */
function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const s = 1 - t;
  return [
    s * s * s * p0[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * p1[0],
    s * s * s * p0[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Luminous triangular balance fulcrum resting directly under (cx, tipY). */
function drawFulcrum(g: Stage, cx: number, tipY: number, size: number, color: string, a: number): void {
  if (a <= 0.01) return;
  const h = size * 0.92;
  const w = size * 0.62;
  const pts: Point[] = [
    [cx, tipY],
    [cx - w, tipY + h],
    [cx + w, tipY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.24, line: color, st: 2.6, a, glow: 10, main: true});
  drawGlowDot(g, cx, tipY, 5.5, color, {a, glow: 12});
}

/** Crisp jagged measurement-error random-step waveform (deterministic, zero boxes). */
function drawStepJitterWave(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  {
    amp = 26,
    phase = 0,
    color = P.green as string,
    st = 2.6,
    a = 1,
    glow = 8,
    steps = 28,
  } = {},
): void {
  if (a <= 0.01) return;
  const pts: Point[] = [];
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps;
    const u1 = (i + 1) / steps;
    const env = Math.sin(((u0 + u1) * 0.5) * Math.PI);
    const val =
      (Math.sin(i * 2.35 + phase * 1.1) * 0.55 + Math.cos(i * 5.1 - phase * 0.8) * 0.45) * amp * (0.3 + 0.7 * env);
    pts.push([mix(x0, x1, u0), cy + val]);
    pts.push([mix(x0, x1, u1), cy + val]);
  }
  g.path(pts, color, st, a, true, false, glow);
}

/** Precompute standardized discrete convolution of K skewed asymmetric micro-steps for CLT histogram morph. */
function buildSkewedConvBins(kCopies: number, numBins = 21): number[] {
  // Base skewed 4-point micro-distribution: weights [0.46, 0.24, 0.14, 0.16] on {0, 1, 2, 3}
  let dist = [0.46, 0.24, 0.14, 0.16];
  const base = [0.46, 0.24, 0.14, 0.16];
  for (let c = 1; c < kCopies; c++) {
    const next = new Array(dist.length + base.length - 1).fill(0);
    for (let i = 0; i < dist.length; i++) {
      for (let j = 0; j < base.length; j++) {
        next[i + j] += dist[i] * base[j];
      }
    }
    dist = next;
  }
  let mean = 0;
  for (let i = 0; i < dist.length; i++) mean += i * dist[i];
  let variance = 0;
  for (let i = 0; i < dist.length; i++) variance += (i - mean) * (i - mean) * dist[i];
  const sd = Math.sqrt(Math.max(1e-6, variance));

  const zMin = -3.4;
  const zMax = 3.4;
  const dz = (zMax - zMin) / numBins;
  const bins = new Array(numBins).fill(0);
  for (let i = 0; i < dist.length; i++) {
    const z = (i - mean) / sd;
    const bIdx = Math.floor((z - zMin) / dz);
    if (bIdx >= 0 && bIdx < numBins) {
      bins[bIdx] += dist[i] / dz; // density height so total area = 1
    }
  }
  return bins;
}

const CLT_STAGE_1 = buildSkewedConvBins(1, 21);
const CLT_STAGE_2 = buildSkewedConvBins(3, 21);
const CLT_STAGE_3 = buildSkewedConvBins(8, 21);
const CLT_STAGE_4 = buildSkewedConvBins(24, 21);

/** Standardized Binomial(n, 0.5) histogram bars drawn purely with g.poly (zero g.rect). */
function drawStandardizedBinomialBars(
  g: Stage,
  ax: Axes2D,
  n: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.52,
    lineColor = P.lightCyan as string,
    glow = 4,
    widthFrac = 0.82,
    heightScale = 1,
  } = {},
): void {
  if (a <= 0.01) return;
  const mu = n * 0.5;
  const sigma = Math.sqrt(n * 0.25);
  const dz = 1 / sigma;
  const yBase = ax.py(0);

  for (let k = 0; k <= n; k++) {
    const z = (k - mu) / sigma;
    if (z < ax.xRange[0] - dz || z > ax.xRange[1] + dz) continue;
    const densityH = binomialPmf(n, k, 0.5) * sigma * heightScale;
    if (densityH < 0.002) continue;
    const xL = Math.max(ax.x0, ax.px(z - dz * 0.5 * widthFrac));
    const xR = Math.min(ax.x1, ax.px(z + dz * 0.5 * widthFrac));
    const yT = Math.max(ax.y1, ax.py(densityH));
    drawPolyBar(g, xL, xR, yT, yBase, color, {
      fillAlpha,
      line: lineColor,
      st: n >= 64 ? 0.9 : 1.5,
      a,
      glow: n <= 16 ? glow : 0,
    });
  }
}

// ============================================================================
// ACT 5 SCENES — SCULPTING THE NORMAL (GAUSSIAN) DISTRIBUTION (s33 .. s40)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s33: Why the Normal Distribution Reigns
  // Cascade of tiny independent jitter waveforms (thermal jitter, radio noise,
  // measurement steps) summing visually into a glowing golden Normal bell (CLT).
  // --------------------------------------------------------------------------
  s33_why_normal_rules: (g, b) => {
    const intro = b.intro(0.5);
    const tBellIntro = onAt(b, 418, 72); // 418: "Gaussian, or Normal, distribution"
    const tStreams = onAt(b, 1615, 72); // 1615: "adding together a huge number of tiny, independent random contributions"
    const tThermal = onAt(b, 1934, 62); // 1934: "thermal jitter of billions of electrons"
    const tRadio = onAt(b, 2165, 62); // 2135..2215: "atmospheric disturbances"
    const tRadioLbl = onAt(b, 2245, 42); // 2249: "radio wave"
    const tMeasure = onAt(b, 2358, 60); // 2364: "measurement errors"
    const tConv2 = onAt(b, 2170, 210); // 2nd stream joins convolution
    const tConv3 = onAt(b, 2455, 240); // 2450: "something miraculous occurs"
    const tConv4 = onAt(b, 2869, 170); // 2869: "aggregate sum inevitably converges"
    const tBellGold = onAt(b, 3025, 84); // 3031: "Normal bell curve"
    const tClt = onAt(b, 3281, 64); // 3287: "Central Limit Theorem"

    // Top Hero Header (clean phaseSwap at CLT reveal)
    const [h1Out, h2In] = phaseSwap(tClt);
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'The Gaussian (Normal) Distribution', 960, 80, 34, 'anchor', {
        color: P.gold,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005) {
      safeText(g, 'Central Limit Theorem', 960, 80, 36, 'anchor', {
        color: P.gold,
        a: h2In,
        weight: 700,
      });
    }

    // LEFT STAGE: Three Independent Micro-Noise Sources (pure living waveforms, zero boxes!)
    const phase = b.frame * 0.045;
    const xW0 = 110;
    const xW1 = 720;

    // 1. Thermal Jitter (Electrons)
    const aW1 = tThermal;
    if (aW1 > 0.01) {
      const y1 = 266;
      g.line([xW0, y1, xW1, y1], P.axis, 1.1, aW1 * 0.42, false, false, true);
      drawSignalWave(g, xW0, xW1, y1, {
        amp: 20,
        cycles: 9,
        phase: phase * 1.4,
        noiseAmp: 19,
        color: P.cyan,
        st: mix(2.0, 3.0, tThermal),
        a: aW1 * 0.96,
        glow: mix(4, 12, tThermal),
        steps: 120,
      });
      // Tiny glowing jittering electron particles along wave
      for (let k = 0; k < 5; k++) {
        const u = ((phase * 0.11 + k * 0.2) % 1 + 1) % 1;
        const ex = mix(xW0 + 20, xW1 - 20, u);
        const ey = y1 + Math.sin(u * 18 * Math.PI + phase * 1.4) * 18;
        drawGlowDot(g, ex, ey, 4.2, P.lightCyan, {a: tThermal * 0.9, glow: 8});
      }
      safeText(g, 'Thermal Jitter', xW0, 206, 23, 'anchor', {
        color: P.cyan,
        a: aW1,
        align: 'left',
        weight: 700,
      });
    }

    // 2. Radio Atmospheric Noise
    const aW2 = tRadio;
    if (aW2 > 0.01) {
      const y2 = 486;
      g.line([xW0, y2, xW1, y2], P.axis, 1.1, aW2 * 0.42, false, false, true);
      drawSignalWave(g, xW0, xW1, y2, {
        amp: 28,
        cycles: 4.5,
        phase: -phase * 0.95 + 0.8,
        noiseAmp: 14,
        color: P.purple,
        st: mix(2.0, 3.0, tRadio),
        a: aW2 * 0.96,
        glow: mix(4, 12, tRadio),
        steps: 120,
      });
      if (tRadioLbl > 0.01) {
        safeText(g, 'Radio Noise', xW0, 426, 23, 'anchor', {
          color: P.purple,
          a: tRadioLbl,
          align: 'left',
          weight: 700,
        });
      }
    }

    // 3. Measurement Errors (Discrete Steps)
    const aW3 = tMeasure;
    if (aW3 > 0.01) {
      const y3 = 706;
      g.line([xW0, y3, xW1, y3], P.axis, 1.1, aW3 * 0.42, false, false, true);
      drawStepJitterWave(g, xW0, xW1, y3, {
        amp: 28,
        phase: phase * 0.7,
        color: P.green,
        st: mix(2.0, 3.0, tMeasure),
        a: aW3 * 0.96,
        glow: mix(4, 12, tMeasure),
        steps: 26,
      });
      safeText(g, 'Measurement Steps', xW0, 646, 23, 'anchor', {
        color: P.green,
        a: aW3,
        align: 'left',
        weight: 700,
      });
    }

    // CONVERGING FLOW STREAMLINES INTO GOLDEN SUMMATION CREST (+)
    if (tStreams > 0.01) {
      const sumX = 858;
      const sumY = 486;
      const sumR = 36;

      const s1: [Point, Point, Point, Point] = [
        [xW1 + 14, 266],
        [785, 266],
        [798, 435],
        [sumX - sumR - 6, sumY - 14],
      ];
      const s2: [Point, Point, Point, Point] = [
        [xW1 + 14, 486],
        [775, 486],
        [798, 486],
        [sumX - sumR - 6, sumY],
      ];
      const s3: [Point, Point, Point, Point] = [
        [xW1 + 14, 706],
        [785, 706],
        [798, 537],
        [sumX - sumR - 6, sumY + 14],
      ];

      if (aW1 > 0.01) g.bezier(s1[0], s1[1], s1[2], s1[3], P.cyan, {st: 2.5, a: aW1 * 0.86, t: tThermal, glow: 8});
      if (aW2 > 0.01) g.bezier(s2[0], s2[1], s2[2], s2[3], P.purple, {st: 2.5, a: aW2 * 0.86, t: tRadio, glow: 8});
      if (aW3 > 0.01) g.bezier(s3[0], s3[1], s3[2], s3[3], P.green, {st: 2.5, a: aW3 * 0.86, t: tMeasure, glow: 8});

      // Flowing summation beads along all three streams
      for (let k = 0; k < 2; k++) {
        const u = ((b.frame * 0.0085 + k * 0.5) % 1 + 1) % 1;
        const pA = evalBezier(s1[0], s1[1], s1[2], s1[3], u);
        const pB = evalBezier(s2[0], s2[1], s2[2], s2[3], u);
        const pC = evalBezier(s3[0], s3[1], s3[2], s3[3], u);
        if (aW1 > 0.01) drawGlowDot(g, pA[0], pA[1], 4.5, P.cyan, {a: aW1 * 0.85, glow: 10});
        if (aW2 > 0.01) drawGlowDot(g, pB[0], pB[1], 4.5, P.purple, {a: aW2 * 0.85, glow: 10});
        if (aW3 > 0.01) drawGlowDot(g, pC[0], pC[1], 4.5, P.green, {a: aW3 * 0.85, glow: 10});
      }

      // Radiant circular Sigma / Plus summation ring (zero boxes)
      const ringPoly = circlePoints(sumX, sumY, sumR, sumR, 48);
      g.poly(ringPoly, {fill: P.bg, fillAlpha: 0.94, a: tStreams, st: 0, main: false});
      g.poly(ringPoly, {fill: P.gold, fillAlpha: mix(0.08, 0.18, tBellGold), a: tStreams, st: 0, main: false});
      drawRing(g, sumX, sumY, sumR, P.gold, {st: 3.0, a: tStreams * 0.96, glow: 12, segs: 48, main: true});
      g.tex(`\\textcolor{${P.gold}}{\\sum}`, sumX, sumY, 34, 'formula', {a: tStreams, glow: 10});

      // Output golden arrow into right distribution stage
      g.line([sumX + sumR + 6, sumY, 972, sumY], P.gold, 3.2, tStreams * 0.95, true, true, false, 10);
    }

    // RIGHT STAGE: Aggregate Sum Histogram Morphing Smoothly into Golden Normal Bell
    const ax = createAxes2D({
      x0: 1020,
      x1: 1810,
      y0: 718,
      y1: 255,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.48],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });

    // Right stage label (mutually exclusive)
    const [rLblOut, rLblIn] = phaseSwap(tBellGold);
    if (intro > 0.01 && rLblOut > 0.01) {
      safeText(g, 'Aggregate Distribution', 1415, 206, 24, 'anchor', {
        color: P.lightCyan,
        a: intro * rLblOut,
        weight: 700,
      });
    }
    if (rLblIn > 0.01) {
      safeText(g, 'Emergent Normal Bell', 1415, 206, 25, 'anchor', {
        color: P.gold,
        a: rLblIn,
        weight: 700,
      });
    }

    // Preview bell silhouette during opening (f = 260..1460), then gently fades to let histogram climb
    const aPreviewBell = tBellIntro * (1 - tStreams * 0.82);
    if (aPreviewBell > 0.01) {
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, 0, 1), -3.5, 3.5, P.gold, {
        fillAlpha: 0.18,
        a: aPreviewBell,
        steps: 84,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
        color: P.gold,
        st: 4.0,
        a: aPreviewBell,
        t: tBellIntro,
        glow: 12,
        steps: 100,
      });
    }

    // Live CLT Histogram: smoothly interpolates skewed 1-step -> 3-step -> 8-step -> 24-step sum!
    if (tStreams > 0.01) {
      const numBins = CLT_STAGE_1.length;
      const zMin = -3.4;
      const zMax = 3.4;
      const dz = (zMax - zMin) / numBins;
      const yBase = ax.py(0);

      for (let i = 0; i < numBins; i++) {
        const h12 = mix(CLT_STAGE_1[i], CLT_STAGE_2[i], tConv2);
        const h123 = mix(h12, CLT_STAGE_3[i], tConv3);
        const hFinal = mix(h123, CLT_STAGE_4[i], tConv4);
        if (hFinal < 0.002) continue;

        const zL = zMin + i * dz;
        const zR = zL + dz;
        const xL = ax.px(zL) + 2;
        const xR = ax.px(zR) - 2;
        const yT = Math.max(ax.y1, ax.py(hFinal * tStreams));

        // Smooth cyan -> gold crossfade as sum converges to Normal
        const [aC, aG] = crossfade(tBellGold);
        if (aC > 0.01) {
          drawPolyBar(g, xL, xR, yT, yBase, P.cyan, {fillAlpha: 0.42, line: P.lightCyan, st: 1.2, a: tStreams * aC});
        }
        if (aG > 0.01) {
          drawPolyBar(g, xL, xR, yT, yBase, P.gold, {fillAlpha: 0.34, line: P.gold, st: 1.2, a: tStreams * aG});
        }
      }
    }

    // Final radiant golden Normal bell envelope locking smoothly over the aggregate histogram
    if (tBellGold > 0.01) {
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, 0, 1), -3.5, 3.5, P.gold, {
        fillAlpha: 0.22,
        a: tBellGold,
        steps: 90,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
        color: P.gold,
        st: 4.4,
        a: tBellGold,
        t: tBellGold,
        glow: 14,
        steps: 120,
      });
    }

    // Bottom CLT Formula
    const tEq = onAt(b, 2958, 96); // 2958: "converges toward a Normal bell curve"
    if (tEq > 0.01) {
      g.tex(
        `S_n = X_1 + X_2 + \\cdots + X_n \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\mathcal{N}(\\mu,\\, \\sigma^2)}`,
        1415,
        812,
        30,
        'formula',
        {color: P.white, a: clamp(tEq * 1.4), write: tEq, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s34: Binomial Bars Morphing to Gaussian
  // Smooth animated metamorphosis of Binomial(n, 0.5) probability bars
  // (n = 1 Bernoulli -> n = 4 -> n = 16 -> n = 64) hugging the cyan Gaussian.
  // --------------------------------------------------------------------------
  s34_binomial_morph_preview: (g, b) => {
    const intro = b.intro(0.5);
    const tBinom = onAt(b, 580, 62); // 580: "Binomial random variable"
    const tBern = onAt(b, 938, 64); // 938: "Bernoulli coin flips"
    const tZeroOne = onAt(b, 1340, 48); // 1346: "zero or one"
    const tSumDef = onAt(b, 1524, 58); // 1530: "add more and more independent flips together"
    const tN4 = onAt(b, 1736, 74); // 1730..1783: "n equals four"
    const tN16 = onAt(b, 2130, 74); // 2128..2186: "n equals sixteen"
    const tN64 = onAt(b, 2432, 74); // 2432..2496: "n equals sixty-four"
    const tEnvSoft = onAt(b, 2581, 68); // 2581: "hug a smooth"
    const tEnvFull = onAt(b, 2656, 76); // 2656..2732: "continuous bell curve"
    const tCltFormula = onAt(b, 3086, 76); // 3086: "collective sum naturally acquires..."

    // Top Hero Equation
    if (tBinom > 0.01) {
      g.tex(
        `X \\sim \\textcolor{${P.gold}}{\\mathrm{Binomial}(n,\\, p = 0.5)}`,
        960,
        82,
        40,
        'formula',
        {color: P.white, a: clamp(tBinom * 1.4), write: tBinom, glow: 10},
      );
    }

    // Main Wide Coordinate Stage (standardized z = (k - n/2) / (sqrt(n)/2))
    const ax = createAxes2D({
      x0: 190,
      x1: 1730,
      y0: 726,
      y1: 225,
      xRange: [-3.8, 3.8],
      yRange: [0, 0.48],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    safeText(g, 'Standardized Density', 200, 184, 22, 'anchor', {
      color: P.gloss,
      a: intro * 0.9,
      align: 'left',
      weight: 700,
    });

    // Stage Crossfades: Bernoulli (n=1) -> n=4 -> n=16 -> n=64 (ZERO hard cuts!)
    const [bOut, n4In] = crossfade(tN4);
    const [n4Out, n16In] = crossfade(tN16);
    const [n16Out, n64In] = crossfade(tN64);

    // Phase 0/1: Bernoulli Coin Toss (two discrete stems at -1 and +1)
    const aBern = tBern * bOut;
    if (aBern > 0.01) {
      const yTop = ax.py(0.32);
      const yBase = ax.py(0);
      const xL = ax.px(-1);
      const xR = ax.px(1);
      const halfW = 34;

      drawPolyBar(g, xL - halfW, xL + halfW, yTop, yBase, P.gold, {fillAlpha: 0.52, line: P.gold, st: 2.2, a: aBern, glow: 8});
      drawPolyBar(g, xR - halfW, xR + halfW, yTop, yBase, P.gold, {fillAlpha: 0.52, line: P.gold, st: 2.2, a: aBern, glow: 8});
      drawGlowDot(g, xL, yTop, 7, P.gold, {a: aBern, glow: 12});
      drawGlowDot(g, xR, yTop, 7, P.gold, {a: aBern, glow: 12});

      const aZO = tZeroOne * bOut;
      if (aZO > 0.01) {
        g.tex(`0\\text{ (Tails)}`, xL, yTop - 34, 24, 'formula', {color: P.lightCyan, a: aZO});
        g.tex(`1\\text{ (Heads)}`, xR, yTop - 34, 24, 'formula', {color: P.gold, a: aZO});
      }
    }

    // Phase 2: n = 4 (5 coarse bars)
    const aN4 = n4In * n4Out;
    if (aN4 > 0.01) {
      drawStandardizedBinomialBars(g, ax, 4, P.gold, {
        a: aN4,
        fillAlpha: 0.54,
        lineColor: P.gold,
        glow: 6,
        widthFrac: 0.84,
      });
    }

    // Phase 3: n = 16 (symmetric dome of 17 bars)
    const aN16 = n16In * n16Out;
    if (aN16 > 0.01) {
      drawStandardizedBinomialBars(g, ax, 16, P.gold, {
        a: aN16,
        fillAlpha: 0.48,
        lineColor: P.gold,
        glow: 3,
        widthFrac: 0.84,
      });
    }

    // Phase 4: n = 64 (fine bars hugging the smooth Gaussian bell!)
    if (n64In > 0.01) {
      drawStandardizedBinomialBars(g, ax, 64, P.gold, {
        a: n64In,
        fillAlpha: 0.46,
        lineColor: P.lightCyan,
        glow: 0,
        widthFrac: 0.86,
      });
    }

    // Translucent Cyan Gaussian Envelope rising smoothly to hug n = 16 -> n = 64
    const aEnv = clamp(tEnvSoft * 0.42 + tEnvFull * 0.58);
    if (aEnv > 0.01) {
      drawShadedUnderCurve(g, ax, (z) => normalPdf(z, 0, 1), -3.8, 3.8, P.cyan, {
        fillAlpha: mix(0.08, 0.22, tEnvFull),
        a: aEnv,
        steps: 96,
      });
      drawCurve2D(g, ax, (z) => normalPdf(z, 0, 1), {
        color: P.cyan,
        st: mix(2.8, 4.4, tEnvFull),
        a: aEnv,
        t: clamp(tEnvSoft * 1.3),
        glow: mix(8, 16, tEnvFull),
        steps: 120,
      });
    }

    // Top-Right Stage Badge (strictly mutually exclusive via phaseSwap)
    const [tag0Out, tag1In] = phaseSwap(tN4);
    const [tag1Out, tag2In] = phaseSwap(tN16);
    const [tag2Out, tag3In] = phaseSwap(tN64);

    const badgeX = 1620;
    const badgeY = 184;
    if (tBern > 0.01 && tag0Out > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{n = 1}\\;\\text{ (Bernoulli)}`, badgeX, badgeY, 28, 'formula', {
        color: P.gloss,
        a: tBern * tag0Out,
        align: 'right',
      });
    }
    if (tag1In > 0.01 && tag1Out > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{n = 4}\\;\\text{ (5 bars)}`, badgeX, badgeY, 30, 'formula', {
        color: P.gloss,
        a: tag1In * tag1Out,
        align: 'right',
        glow: 6,
      });
    }
    if (tag2In > 0.01 && tag2Out > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{n = 16}\\;\\text{ (Symmetric Dome)}`, badgeX, badgeY, 30, 'formula', {
        color: P.gloss,
        a: tag2In * tag2Out,
        align: 'right',
        glow: 8,
      });
    }
    if (tag3In > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{n = 64}\\;\\text{ (Gaussian Envelope)}`, badgeX, badgeY, 30, 'formula', {
        color: P.white,
        a: tag3In,
        align: 'right',
        glow: 10,
      });
    }

    // Bottom Formula Anchor (clean phaseSwap between Bernoulli sum -> CLT standardization)
    const [botOut, botIn] = phaseSwap(tCltFormula);
    if (tSumDef > 0.01 && botOut > 0.01) {
      g.tex(
        `S_n = X_1 + \\cdots + X_n, \\qquad X_i \\in \\{0, 1\\}`,
        960,
        814,
        30,
        'formula',
        {color: P.white, a: tSumDef * botOut, glow: 6},
      );
    }
    if (botIn > 0.01) {
      g.tex(
        `\\frac{S_n - n/2}{\\sqrt{n}/2} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\mathcal{N}(0, 1)}`,
        960,
        814,
        34,
        'formula',
        {color: P.white, a: botIn, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s35: Sculpting Normal from the Parabola
  // 3-stage curve sculpture on one coordinate stage:
  //   1) +x^2/2 upward parabola
  //   2) -x^2/2 smooth downward reflection
  //   3) e^{-x^2/2} smooth exponentiation peaking at 1 + super-exponential tails
  // --------------------------------------------------------------------------
  s35_sculpting_from_parabola: (g, b) => {
    const intro = b.intro(0.5);
    const tStage1 = onAt(b, 847, 86); // 847: "upward parabola x squared over two"
    const tFlip = onAt(b, 1376, 108); // 1382: "invert it into minus x squared over two"
    const tExp = onAt(b, 1836, 120); // 1836: "exponentiate it to form e^{-x^2/2}"
    const tPeak = onAt(b, 2490, 66); // 2495: "peaks right at height one"
    const tTails = onAt(b, 3175, 76); // 3175: "tails of the bell plummet toward zero extraordinarily fast"
    const tInvPower = onAt(b, 3403, 66); // 3409: "faster than any inverse power of x" (finishes 3469 <= 3494)

    // Top Hero Header
    g.tex(
      `\\textcolor{${P.cyan}}{\\tfrac{x^2}{2}} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{-\\tfrac{x^2}{2}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{e^{-x^2/2}}`,
      960,
      82,
      40,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // Coordinate Stage smoothly adapts yRange from [-3.2, 3.2] (parabola) to [-0.28, 1.32] (bell)
    const yMin = mix(-3.2, -0.28, tExp);
    const yMax = mix(3.2, 1.32, tExp);
    const ax = createAxes2D({
      x0: 170,
      x1: 1230,
      y0: 760,
      y1: 205,
      xRange: [-3.4, 3.4],
      yRange: [yMin, yMax],
    });

    // Centered Cartesian axes (x-axis sits at y = 0, y-axis at x = 0)
    const yZeroPx = ax.py(0);
    const xZeroPx = ax.px(0);

    // Subtle vertical gridlines & horizontal zero axis
    for (const xt of [-3, -2, -1, 1, 2, 3]) {
      const sx = ax.px(xt);
      g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, intro * 0.14);
      g.line([sx, yZeroPx - 5, sx, yZeroPx + 5], P.gloss, 1.8, intro * 0.8);
      g.text(String(xt), sx, yZeroPx + 26, 20, 'number', {color: P.gloss, a: intro * 0.88});
    }
    // Main x-axis and y-axis through origin
    g.line([ax.x0, yZeroPx, ax.x1 + 16, yZeroPx], P.gloss, 2.4, intro * 0.92, true, true);
    g.line([xZeroPx, ax.y0, xZeroPx, ax.y1 - 16], P.gloss, 2.4, intro * 0.92, true, true);
    g.tex(`x`, ax.x1 + 36, yZeroPx, 24, 'formula', {color: P.gloss, a: intro * 0.92});

    // Y-axis ticks cleanly phaseSwap during the parabola -> bell zoom (ZERO overlap!)
    const [ytParOut, ytBellIn] = phaseSwap(tExp);
    if (intro > 0.01 && ytParOut > 0.01) {
      for (const yt of [-2, -1, 1, 2]) {
        const sy = ax.py(yt);
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.0, intro * ytParOut * 0.12);
        g.line([xZeroPx - 6, sy, xZeroPx + 6, sy], P.gloss, 1.8, intro * ytParOut * 0.85);
        g.text(String(yt), xZeroPx - 18, sy, 20, 'number', {
          color: P.gloss,
          a: intro * ytParOut * 0.9,
          align: 'right',
        });
      }
    }
    if (ytBellIn > 0.01) {
      for (const yt of [0.5, 1]) {
        const sy = ax.py(yt);
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.0, ytBellIn * 0.14);
        g.line([xZeroPx - 6, sy, xZeroPx + 6, sy], P.gloss, 1.8, ytBellIn * 0.88);
        g.text(yt === 1 ? '1' : '0.5', xZeroPx - 18, sy, 20, 'number', {
          color: P.gloss,
          a: ytBellIn * 0.92,
          align: 'right',
        });
      }
    }

    // Continuous 3-stage curve value function
    const kFlip = mix(1, -1, tFlip);
    const sculptedFn = (x: number) => {
      const par = kFlip * 0.5 * x * x;
      const bell = Math.exp(-0.5 * x * x);
      return mix(par, bell, tExp);
    };

    // Soft golden shading beneath the bell once exponentiated
    if (tExp > 0.15) {
      const shadeA = ease((tExp - 0.15) / 0.85);
      drawShadedUnderCurve(g, ax, (x) => Math.exp(-0.5 * x * x), -3.4, 3.4, P.gold, {
        fillAlpha: 0.22,
        a: shadeA,
        steps: 96,
      });
    }

    // Faint ghost of original upward parabola during flip for clear visual memory
    const ghostA = tFlip * (1 - tExp);
    if (ghostA > 0.01) {
      drawCurve2D(g, ax, (x) => 0.5 * x * x, {
        color: P.cyan,
        st: 1.8,
        a: ghostA * 0.32,
        dashed: true,
        glow: 0,
        steps: 90,
      });
    }

    // Main Sculpted Curve with smooth cyan -> coral -> gold color crossfade
    const [aCyan, aCoralRaw] = crossfade(tFlip);
    const [aCoralStay, aGold] = crossfade(tExp);
    const curveT = Math.max(tStage1, tFlip, tExp);
    if (curveT > 0.01) {
      if (aCyan > 0.01) {
        drawCurve2D(g, ax, sculptedFn, {
          color: P.cyan,
          st: 4.2,
          a: aCyan,
          t: tStage1,
          glow: 12,
          steps: 120,
        });
      }
      const aCoral = aCoralRaw * aCoralStay;
      if (aCoral > 0.01) {
        drawCurve2D(g, ax, sculptedFn, {
          color: P.coral,
          st: 4.2,
          a: aCoral,
          t: 1,
          glow: 12,
          steps: 120,
        });
      }
      if (aGold > 0.01) {
        drawCurve2D(g, ax, sculptedFn, {
          color: P.gold,
          st: 4.6,
          a: aGold,
          t: 1,
          glow: 16,
          steps: 130,
        });
      }
    }

    // Vertex / Peak Beacon Dot at x = 0 (smooth cyan -> gold crossfade)
    if (tStage1 > 0.45) {
      const vA = ease((tStage1 - 0.45) / 0.55);
      const yVert = ax.py(sculptedFn(0));
      const rVert = mix(7, 9.5, tPeak);
      const gVert = mix(10, 16, tPeak);
      if (aGold < 0.99) {
        drawGlowDot(g, xZeroPx, yVert, rVert, P.cyan, {a: vA * (1 - aGold), glow: gVert, main: true});
      }
      if (aGold > 0.01) {
        drawGlowDot(g, xZeroPx, yVert, rVert, P.gold, {a: vA * aGold, glow: gVert, main: true});
      }
    }

    // Stage 3 Peak Callout: e^0 = 1
    if (tPeak > 0.01) {
      const y1Px = ax.py(1);
      drawRing(g, xZeroPx, y1Px, 16, P.gold, {st: 2.4, a: tPeak * 0.9, glow: 10});
      drawCalloutArc(g, [xZeroPx + 148, y1Px - 28], [xZeroPx + 20, y1Px - 4], {
        bend: -0.22,
        color: P.gold,
        st: 2.2,
        a: tPeak,
        t: tPeak,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{e^{0} = 1}`, xZeroPx + 210, y1Px - 36, 28, 'formula', {
        a: tPeak,
        glow: 8,
      });
    }

    // Stage 3 Super-Exponential Tail Decay Callout & Comparison vs 1 / (1 + x^2)
    if (tInvPower > 0.01) {
      drawCurve2D(g, ax, (x) => 1 / (1 + x * x), {
        color: P.coral,
        st: 2.4,
        a: tInvPower * 0.78,
        t: tInvPower,
        dashed: true,
        glow: 6,
        steps: 110,
      });
      g.tex(`\\frac{1}{1 + x^2}`, ax.px(-2.45), ax.py(0.32), 24, 'formula', {
        color: P.coral,
        a: tInvPower * 0.92,
      });
    }
    if (tTails > 0.01) {
      // Right tail callout showing Gaussian tail plummeting toward zero
      const tx = ax.px(2.55);
      const ty = ax.py(Math.exp(-0.5 * 2.55 * 2.55));
      drawCalloutArc(g, [ax.px(2.55), ax.py(0.42)], [tx, ty - 10], {
        bend: 0.16,
        color: P.gold,
        st: 2.2,
        a: tTails,
        t: tTails,
        glow: 8,
      });
      safeText(g, 'Rapid Tail Decay', ax.px(2.55), ax.py(0.49), 21, 'anchor', {
        color: P.gold,
        a: tTails,
        weight: 700,
      });
    }

    // RIGHT COLUMN: 3-Stage Vertical Sculpture Ladder (zero boxes!)
    g.line([1312, 185, 1312, 815], P.axis, 1.3, intro * 0.42, false, false, true);
    const colX = 1585;

    // Step 1
    if (tStage1 > 0.01) {
      const active1 = 1 - tFlip * 0.45;
      safeText(g, '1. Upward Parabola', colX, 206, 22, 'anchor', {
        color: P.cyan,
        a: tStage1 * active1,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{y = \\frac{x^2}{2}}`, colX, 272, 34, 'formula', {
        a: clamp(tStage1 * 1.4) * active1,
        write: tStage1,
        glow: 8 * (1 - tFlip),
      });
    }

    // Arrow 1 -> 2 + Step 2
    if (tFlip > 0.01) {
      const active2 = 1 - tExp * 0.45;
      g.line([colX, 324, colX, 378], P.coral, 2.4, tFlip * active2, true, false, false, 6);
      safeText(g, '2. Invert Downward', colX, 412, 22, 'anchor', {
        color: P.coral,
        a: tFlip * active2,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{y = -\\frac{x^2}{2}}`, colX, 478, 34, 'formula', {
        a: clamp(tFlip * 1.4) * active2,
        write: tFlip,
        glow: 8 * (1 - tExp),
      });
    }

    // Arrow 2 -> 3 + Step 3
    if (tExp > 0.01) {
      g.line([colX, 530, colX, 584], P.gold, 2.6, tExp, true, false, false, 8);
      safeText(g, '3. Exponentiate', colX, 618, 23, 'anchor', {
        color: P.gold,
        a: tExp,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{y = e^{-x^2 / 2}}`, colX, 690, 38, 'formula', {
        a: clamp(tExp * 1.4),
        write: tExp,
        glow: 14,
      });
    }

    // Bottom-right super-exponential decay tag
    if (tInvPower > 0.01) {
      g.tex(`e^{-x^2/2} \\ll x^{-k}`, colX, 782, 28, 'formula', {
        color: P.lightCyan,
        a: tInvPower,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s36: Polar Proof of the Normalizing Factor (SHOWSTOPPER cinema3d!)
  // Rotating 3D Gaussian mountain z = e^{-(x^2+y^2)/2} above the (x,y) plane,
  // sliced into glowing concentric polar rings 2*pi*r*e^{-r^2/2} dr -> I = sqrt(2*pi).
  // --------------------------------------------------------------------------
  s36_polar_normalizer_sqrt2pi: (g, b) => {
    const intro = b.intro(0.5);
    const tDefI = onAt(b, 845, 86); // 847: "integral from minus infinity to plus infinity..."
    const tYCopy = onAt(b, 2044, 72); // 2044: "independent y-copy"
    const tISqEq = onAt(b, 2161, 88); // 2161: "I squared equals the double integral"
    const tMountain = onAt(b, 2803, 140); // 2803: "forms a perfectly circular 3D mountain"
    const tRings = onAt(b, 3026, 84); // 3026: "radius r squared equals x squared plus y squared"
    const tPolar = onAt(b, 3244, 86); // 3244: "Switching to polar coordinates"
    const tShellSweep = onAt(b, 3330, 380); // 3396..3708: "r dr d theta ... volume"
    const tVol2Pi = onAt(b, 3708, 72); // 3708: "volume equals two pi"
    const tSqrt2Pi = onAt(b, 3934, 72); // 3940: "I equals square root of two pi"
    const tNormHeader = onAt(b, 4130, 74); // 4136: "normalizing factor one over square root of two pi"

    // Top Hero Header (phaseSwaps cleanly at final normalizing factor reveal)
    const [h1Out, h2In] = phaseSwap(tNormHeader);
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Polar Proof of the Normalizing Constant', 960, 76, 33, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005) {
      g.tex(
        `\\frac{1}{\\textcolor{${P.gold}}{\\sqrt{2\\pi}}} \\int_{-\\infty}^{\\infty} e^{-x^2/2}\\,dx = \\textcolor{${P.green}}{1}`,
        960,
        80,
        38,
        'formula',
        {color: P.white, a: h2In, glow: 12},
      );
    }

    // LEFT SHOWSTOPPER STAGE: 3D Rotating Gaussian Mountain (cinema3d)
    const yaw = -0.68 + b.frame * 0.00052;
    const pitch = mix(0.38, 0.48, tMountain);
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: 8.1,
      cx: 615,
      cy: 492,
      scale: 760,
      target: [0, 0, 0.56],
      lightDir: [0.46, -0.55, 0.7],
    });

    const Z_SCALE = 2.05;
    const gauss3D = (x: number, y: number) => Z_SCALE * Math.exp(-0.5 * (x * x + y * y));

    // Base (x, y) Plane Grid & 3D Axes
    drawGrid3D(g, cam, {
      xRange: [-2.6, 2.6],
      yRange: [-2.6, 2.6],
      z: 0,
      stepX: 0.65,
      stepY: 0.65,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.28,
      borderAlpha: intro * 0.62,
      st: 1.1,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.8, 2.8],
      yRange: [-2.8, 2.8],
      zRange: [0, 2.35],
      origin: [0, 0, 0],
      ticks: 0,
      color: P.gloss,
      a: intro * 0.85,
      st: 2.0,
    });

    // Clean 3D axis endpoint labels (clamped strictly above y = 768 so bottom polar formula stays 100% collision-free)
    const pXTip = cam.project([3.02, 0, 0]);
    const pYTip = cam.project([0, 3.02, 0]);
    const pZTip = cam.project([0, 0, 2.52]);
    if (pXTip.visible) g.tex(`x`, clamp(pXTip.x / 1920) * 1920, Math.min(765, pXTip.y), 24, 'formula', {color: P.cyan, a: intro * 0.92});
    if (pYTip.visible) g.tex(`y`, clamp(pYTip.x / 1920) * 1920, Math.min(765, pYTip.y), 24, 'formula', {color: P.green, a: intro * 0.92});
    if (pZTip.visible) g.tex(`z`, pZTip.x, Math.max(135, pZTip.y), 24, 'formula', {color: P.gold, a: intro * 0.92});

    // 1D x-copy slice along y = 0 (visible from intro, glowing vertical curtain)
    const xSlicePts: Vec3[] = [];
    const xCurtain2D: Point[] = [];
    const pStart0 = cam.project([-2.6, 0, 0]);
    if (pStart0.visible) xCurtain2D.push([pStart0.x, pStart0.y]);
    for (let i = 0; i <= 56; i++) {
      const xv = mix(-2.6, 2.6, i / 56);
      const zv = gauss3D(xv, 0);
      xSlicePts.push([xv, 0, zv]);
      const pr = cam.project([xv, 0, zv]);
      if (pr.visible) xCurtain2D.push([pr.x, pr.y]);
    }
    const pEnd0 = cam.project([2.6, 0, 0]);
    if (pEnd0.visible) xCurtain2D.push([pEnd0.x, pEnd0.y]);

    const xCurtainA = intro * (1 - tMountain * 0.72);
    if (xCurtainA > 0.01 && xCurtain2D.length >= 3) {
      g.poly(xCurtain2D, {fill: P.cyan, fillAlpha: 0.24, a: xCurtainA, st: 0, main: false});
    }
    drawCurve3D(g, cam, xSlicePts, P.cyan, {
      st: mix(3.6, 2.4, tMountain),
      a: intro * mix(0.98, 0.72, tMountain),
      glow: 10,
      main: true,
    });

    // Orthogonal y-copy slice along x = 0 (enters when squaring I -> I^2!)
    if (tYCopy > 0.01) {
      const ySlicePts: Vec3[] = [];
      const yCurtain2D: Point[] = [];
      const py0 = cam.project([0, -2.6, 0]);
      if (py0.visible) yCurtain2D.push([py0.x, py0.y]);
      for (let i = 0; i <= 56; i++) {
        const yv = mix(-2.6, 2.6, i / 56);
        const zv = gauss3D(0, yv) * tYCopy;
        ySlicePts.push([0, yv, zv]);
        const pr = cam.project([0, yv, zv]);
        if (pr.visible) yCurtain2D.push([pr.x, pr.y]);
      }
      const py1 = cam.project([0, 2.6, 0]);
      if (py1.visible) yCurtain2D.push([py1.x, py1.y]);

      const yCurtainA = tYCopy * (1 - tMountain * 0.72);
      if (yCurtainA > 0.01 && yCurtain2D.length >= 3) {
        g.poly(yCurtain2D, {fill: P.green, fillAlpha: 0.22, a: yCurtainA, st: 0, main: false});
      }
      drawCurve3D(g, cam, ySlicePts, P.green, {
        st: mix(3.6, 2.4, tMountain),
        a: tYCopy * mix(0.96, 0.72, tMountain),
        glow: 10,
      });
    }

    // Rising Painter-Sorted Translucent 3D Gaussian Mountain Surface!
    if (tMountain > 0.01) {
      drawSurface3D(
        g,
        cam,
        (u, v) => gauss3D(u, v) * tMountain,
        [-2.5, 2.5],
        [-2.5, 2.5],
        {
          nu: 24,
          nv: 24,
          color: P.cyan,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: mix(0.0, 0.64, tMountain),
          shadeStrength: 0.52,
          yMaxScreen: 848,
        },
      );
    }

    // Concentric Polar Rings (enter on "radius r^2 = x^2 + y^2") & Sweeping Cylindrical Polar Shell (enter on "Switching to polar coordinates")
    const rLive = mix(1.05, 2.15, Math.sin(tShellSweep * Math.PI * 0.78));
    if (tRings > 0.01) {
      const radii = [0.55, 1.05, 1.55, 2.05];
      for (const rad of radii) {
        const baseRing: Vec3[] = [];
        const surfRing: Vec3[] = [];
        const zSurf = gauss3D(rad, 0);
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * Math.PI * 2;
          const rx = rad * Math.cos(th);
          const ry = rad * Math.sin(th);
          baseRing.push([rx, ry, 0]);
          surfRing.push([rx, ry, zSurf]);
        }
        drawCurve3D(g, cam, baseRing, P.gold, {st: 1.5, a: tRings * 0.42, dashed: true});
        drawCurve3D(g, cam, surfRing, P.gold, {st: 2.2, a: tRings * 0.84, glow: 8});
      }

      // Radial vector r from (0,0,0) out to shell rim on (x, y) plane
      const rAng = 0.52;
      drawCurve3D(g, cam, [[0, 0, 0], [rLive * Math.cos(rAng), rLive * Math.sin(rAng), 0]], P.gold, {
        st: 3.2,
        a: tRings,
        glow: 10,
      });
    }

    if (tPolar > 0.01) {
      // Highlighted sweeping polar cylindrical shell at live radius rLive
      const zLive = gauss3D(rLive, 0);
      const topShell: Vec3[] = [];
      const botShell: Vec3[] = [];
      const segs = 44;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const rx = rLive * Math.cos(th);
        const ry = rLive * Math.sin(th);
        topShell.push([rx, ry, zLive]);
        botShell.push([rx, ry, 0]);
      }
      // Translucent vertical polar shell facets
      for (let i = 0; i < segs; i++) {
        const b0 = cam.project(botShell[i]);
        const b1 = cam.project(botShell[i + 1]);
        const t1 = cam.project(topShell[i + 1]);
        const t0 = cam.project(topShell[i]);
        if (b0.visible && b1.visible && t1.visible && t0.visible) {
          g.poly(
            [
              [b0.x, b0.y],
              [b1.x, b1.y],
              [t1.x, t1.y],
              [t0.x, t0.y],
            ],
            {fill: P.gold, fillAlpha: 0.16, a: tPolar, st: 0, main: false},
          );
        }
      }
      drawCurve3D(g, cam, topShell, P.gold, {st: 3.4, a: tPolar, glow: 14, main: true});
      drawCurve3D(g, cam, botShell, P.gold, {st: 2.4, a: tPolar * 0.82, glow: 8});

      // Concise polar volume tag cleanly beneath 3D stage
      g.tex(
        `r^2 = x^2 + y^2, \\quad dV = \\textcolor{${P.gold}}{2\\pi r\\,e^{-r^2/2}\\,dr}`,
        615,
        822,
        25,
        'formula',
        {color: P.white, a: tPolar, glow: 8},
      );
    }

    // RIGHT DERIVATION COLUMN (x in [1205, 1845], cleanly separated from 3D stage)
    g.line([1185, 165, 1185, 835], P.axis, 1.3, intro * 0.42, false, false, true);
    const dX = 1520;

    // Step 1: Define I
    if (tDefI > 0.01) {
      g.tex(
        `I = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{e^{-x^2/2}}\\,dx`,
        dX,
        215,
        30,
        'formula',
        {color: P.white, a: clamp(tDefI * 1.4), write: tDefI, glow: 6},
      );
    }

    // Step 2: Square I into 2D Gaussian mountain double integral
    if (tISqEq > 0.01) {
      g.tex(
        `I^2 = \\iint_{\\mathbb{R}^2} e^{-(\\textcolor{${P.cyan}}{x^2}+\\textcolor{${P.green}}{y^2})/2}\\,dx\\,dy`,
        dX,
        340,
        27,
        'formula',
        {color: P.white, a: clamp(tISqEq * 1.4), write: tISqEq, glow: 8},
      );
    }

    // Step 3: Polar coordinates
    if (tPolar > 0.01) {
      g.tex(
        `I^2 = \\int_{0}^{2\\pi}\\!\\!\\int_{0}^{\\infty} e^{-r^2/2}\\,\\textcolor{${P.gold}}{r\\,dr\\,d\\theta}`,
        dX,
        470,
        28,
        'formula',
        {color: P.white, a: clamp(tPolar * 1.4), write: tPolar, glow: 8},
      );
    }

    // Step 4: Evaluate elementary radial integral -> 2*pi
    if (tVol2Pi > 0.01) {
      g.tex(
        `I^2 = 2\\pi \\Bigl[-e^{-r^2/2}\\Bigr]_{0}^{\\infty} = \\textcolor{${P.gold}}{2\\pi}`,
        dX,
        600,
        30,
        'formula',
        {color: P.white, a: clamp(tVol2Pi * 1.4), write: tVol2Pi, glow: 10},
      );
    }

    // Step 5: Square root -> I = sqrt(2*pi) -> Normalizing Factor 1 / sqrt(2*pi)
    if (tSqrt2Pi > 0.01) {
      g.line([1265, 668, 1775, 668], P.gold, 1.8, tSqrt2Pi * 0.72, false, false, false, 6);
      g.tex(
        `I = \\textcolor{${P.gold}}{\\sqrt{2\\pi}} \\;\\Longrightarrow\\; c = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}}`,
        dX,
        742,
        32,
        'formula',
        {color: P.white, a: clamp(tSqrt2Pi * 1.4), write: tSqrt2Pi, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s37: Moments of the Standard Normal
  // Left: Z ~ N(0,1) balanced symmetrically on golden fulcrum at mu = 0.
  // Right: Shaded twin lobes of x^2 phi(x) proving var(Z) = 1 via integration by parts.
  // --------------------------------------------------------------------------
  s37_standard_normal_moments: (g, b) => {
    const intro = b.intro(0.5);
    const tSym = onAt(b, 1444, 68); // 1444: "symmetry hands us the answer effortlessly"
    const tFulcrum = onAt(b, 1903, 62); // 1903: "center of gravity sits squarely at zero"
    const tMeanEq = onAt(b, 2065, 62); // 2069: "E of Z equals zero"
    const tVarIntro = onAt(b, 2268, 60); // 2273: "variance of Z"
    const tLobes = onAt(b, 2770, 86); // 2773: "x squared times one over..."
    const tParts = onAt(b, 3312, 110); // 3312..3422: "integrating by parts -> boundary term -> integral of PDF"
    const tVarOne = onAt(b, 3730, 68); // 3730: "which equals one" (finishes 3798 <= 4005)

    // Top Hero Definition of Z ~ N(0, 1)
    g.tex(
      `Z \\sim \\textcolor{${P.cyan}}{\\mathcal{N}(0, 1)}: \\quad \\phi(x) = \\frac{1}{\\sqrt{2\\pi}}\\,e^{-x^2/2}`,
      960,
      82,
      38,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT STAGE: Symmetry & Mean E[Z] = 0
    const axL = createAxes2D({
      x0: 125,
      x1: 865,
      y0: 590,
      y1: 250,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.46],
    });
    drawAxes2D(g, axL, {
      a: intro * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    if (tSym > 0.01) {
      safeText(g, 'Mean by Symmetry', 495, 192, 24, 'anchor', {color: P.cyan, a: tSym, weight: 700});
    }

    // Symmetric dual-half shading of phi(x)
    drawShadedUnderCurve(g, axL, (x) => normalPdf(x, 0, 1), -3.5, 0, P.cyan, {
      fillAlpha: mix(0.22, 0.3, tSym),
      a: intro,
      steps: 64,
    });
    drawShadedUnderCurve(g, axL, (x) => normalPdf(x, 0, 1), 0, 3.5, P.lightCyan, {
      fillAlpha: mix(0.22, 0.3, tSym),
      a: intro,
      steps: 64,
    });
    drawCurve2D(g, axL, (x) => normalPdf(x, 0, 1), {
      color: P.cyan,
      st: 4.2,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 12,
      steps: 110,
    });

    // Vertical mirror axis at x = 0 & reflection arcs
    const x0L = axL.px(0);
    if (tSym > 0.01) {
      g.line([x0L, axL.y0, x0L, axL.y1 - 8], P.gold, 2.4, tSym * 0.9, false, false, true, 10);
      drawCalloutArc(g, [axL.px(-1.45), axL.py(0.25)], [axL.px(1.45), axL.py(0.25)], {
        bend: -0.26,
        color: P.gold,
        st: 2.2,
        a: tSym * 0.85,
        t: tSym,
        glow: 8,
      });
      drawCalloutArc(g, [axL.px(1.45), axL.py(0.25)], [axL.px(-1.45), axL.py(0.25)], {
        bend: 0.26,
        color: P.gold,
        st: 2.2,
        a: tSym * 0.85,
        t: tSym,
        glow: 8,
      });
      g.tex(`\\phi(-x) = \\phi(x)`, x0L + 195, axL.py(0.39), 23, 'formula', {
        color: P.gold,
        a: tSym,
        glow: 6,
      });
    }

    // Golden triangular balance fulcrum right beneath x = 0 (sits cleanly below axis tick at y0 + 36)
    if (tFulcrum > 0.01) {
      drawFulcrum(g, x0L, axL.y0 + 2, 34 * tFulcrum, P.gold, tFulcrum);
    }

    // Mean result below left stage (y = 742, well clear of fulcrum y <= 626)
    if (tMeanEq > 0.01) {
      g.tex(
        `\\mathbb{E}[Z] = \\int_{-\\infty}^{\\infty} x\\,\\phi(x)\\,dx = \\textcolor{${P.gold}}{0}`,
        495,
        742,
        32,
        'formula',
        {color: P.white, a: clamp(tMeanEq * 1.4), write: tMeanEq, glow: 10},
      );
    }

    // Center subtle divider
    g.line([960, 185, 960, 830], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE: Variance via Twin Lobes of x^2 * phi(x)
    const axR = createAxes2D({
      x0: 1055,
      x1: 1795,
      y0: 590,
      y1: 250,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.46],
    });
    const aR = Math.max(intro * 0.28, tVarIntro);
    drawAxes2D(g, axR, {
      a: aR * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    if (tVarIntro > 0.01) {
      safeText(g, 'Variance Integrand', 1425, 192, 24, 'anchor', {color: P.gold, a: tVarIntro, weight: 700});
    }

    // Ghosted dashed Standard Normal phi(x) (Area = 1 reference)
    drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1), {
      color: P.cyan,
      st: 2.2,
      a: aR * 0.48,
      dashed: true,
      glow: 0,
      steps: 96,
    });

    // Shaded Twin Lobes of x^2 * phi(x) (peaks at x = +-sqrt(2), total area = exactly 1!)
    if (tLobes > 0.01) {
      const lobeFn = (x: number) => x * x * normalPdf(x, 0, 1) * tLobes;
      drawShadedUnderCurve(g, axR, lobeFn, -3.5, 0, P.gold, {fillAlpha: 0.32, a: tLobes, steps: 64});
      drawShadedUnderCurve(g, axR, lobeFn, 0, 3.5, P.gold, {fillAlpha: 0.32, a: tLobes, steps: 64});
      drawCurve2D(g, axR, lobeFn, {
        color: P.gold,
        st: 4.2,
        a: tLobes,
        t: 1,
        glow: 14,
        steps: 120,
      });
      // Peak markers at x = +-sqrt(2)
      const peakX = Math.SQRT2;
      const peakY = peakX * peakX * normalPdf(peakX, 0, 1);
      drawGlowDot(g, axR.px(-peakX), axR.py(peakY * tLobes), 6.5, P.gold, {a: tLobes, glow: 12});
      drawGlowDot(g, axR.px(peakX), axR.py(peakY * tLobes), 6.5, P.gold, {a: tLobes, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{x^2\\phi(x)}`, axR.px(2.15), axR.py(0.36), 26, 'formula', {
        a: tLobes,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\phi(x)}`, axR.px(0), axR.py(0.43), 22, 'formula', {
        a: aR * tLobes * 0.82,
      });
    }

    // Integration by Parts Derivation Below Right Stage
    if (tParts > 0.01) {
      g.tex(
        `\\int x\\cdot\\bigl(x\\phi(x)\\bigr)\\,dx = \\underbrace{\\bigl[-x\\phi(x)\\bigr]_{-\\infty}^{\\infty}}_{0} + \\int \\phi(x)\\,dx`,
        1425,
        705,
        24,
        'formula',
        {color: P.white, a: clamp(tParts * 1.4), write: tParts, glow: 6},
      );
    }

    if (tVarOne > 0.01) {
      g.tex(
        `\\operatorname{var}(Z) = \\textcolor{${P.green}}{1} \\qquad (\\sigma = 1)`,
        1425,
        812,
        32,
        'formula',
        {color: P.white, a: clamp(tVarOne * 1.4), write: tVarOne, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s38: General Normal by Shift and Scale
  // Live parameter morphing: sliding mu translates horizontally; adjusting sigma
  // stretches/compresses width while automatically scaling peak 1/(sqrt(2*pi)*sigma)
  // to preserve Area = 1.
  // --------------------------------------------------------------------------
  s38_general_normal_shift_scale: (g, b) => {
    const intro = b.intro(0.5);
    const tStep1 = onAt(b, 1495, 70); // 1498: "replace x squared with quantity x minus mu squared"
    const tMuSlide = onAt(b, 1795, 200); // 1801..1999: "sliding the entire bell horizontally" (mu: 0 -> +1.8)
    const tWide = onAt(b, 2146, 120); // 2150: "how wide" (sigma: 1.0 -> 1.75)
    const tStep2 = onAt(b, 2273, 68); // 2273: "divide the exponent by two sigma squared"
    const tTight = onAt(b, 2360, 220); // sigma: 1.75 -> 0.58 (narrow showcase before Step 3)
    const tSettle = onAt(b, 2932, 220); // 2932: "horizontally stretch the bell by a factor of sigma" (0.58 -> 1.35)
    const tGhostFadeOut = 1 - onAt(b, 3490, 52); // clears cleanly right as "locked at one" ends (3516) before tStep3
    const tUnnormGhost = onAt(b, 3126, 60) * tGhostFadeOut; // 3126: "its area stretches by sigma"
    const tDivSigma = onAt(b, 3288, 58) * tGhostFadeOut; // 3288: "divide the front constant by sigma"
    const tStep3 = onAt(b, 3545, 74); // 3545: "yielding one over square root of two pi times sigma..." (finishes 3619 <= 4015)

    // Live continuous parameter trajectories (smooth, zero oscillation)
    const mu = mix(0, 1.8, tMuSlide);
    const sigma = mix(mix(mix(1.0, 1.75, tWide), 0.58, tTight), 1.35, tSettle);
    const peak = INV_SQRT_2PI / sigma;

    // Top Hero Morphing Formula (strictly mutually exclusive via phaseSwap)
    const [f0Out, f1In] = phaseSwap(tStep1);
    const [f1Out, f2In] = phaseSwap(tStep2);
    const [f2Out, f3In] = phaseSwap(tStep3);

    if (intro > 0.005 && f0Out > 0.005) {
      g.tex(`f_Z(x) = \\frac{1}{\\sqrt{2\\pi}}\\,e^{-x^2/2}`, 960, 86, 40, 'formula', {
        color: P.white,
        a: intro * f0Out,
        glow: 8,
      });
    }
    if (f1In > 0.005 && f1Out > 0.005) {
      g.tex(
        `\\frac{1}{\\sqrt{2\\pi}}\\,e^{-\\textcolor{${P.gold}}{(x - \\mu)^2}/2}`,
        960,
        86,
        42,
        'formula',
        {color: P.white, a: f1In * f1Out, glow: 10},
      );
    }
    if (f2In > 0.005 && f2Out > 0.005) {
      g.tex(
        `\\frac{1}{\\sqrt{2\\pi}}\\,e^{-(x - \\mu)^2 / (\\textcolor{${P.cyan}}{2\\sigma^2})}`,
        960,
        86,
        42,
        'formula',
        {color: P.white, a: f2In * f2Out, glow: 10},
      );
    }
    if (f3In > 0.005) {
      g.tex(
        `f_X(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.green}}{\\sigma}}\\,e^{-\\frac{(x - \\textcolor{${P.gold}}{\\mu})^2}{2\\textcolor{${P.cyan}}{\\sigma}^2}}`,
        960,
        86,
        44,
        'formula',
        {color: P.white, a: f3In, glow: 14},
      );
    }

    // Centerpiece Wide Parameter Stage
    const ax = createAxes2D({
      x0: 170,
      x1: 1750,
      y0: 690,
      y1: 210,
      xRange: [-4.8, 5.4],
      yRange: [0, 0.82],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5],
      yTicks: [0, 0.2, 0.4, 0.6, 0.8],
      gridAlpha: 0.1,
    });

    // Ghosted Standard Normal N(0, 1) reference curve staying at x = 0
    drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
      color: P.axis,
      st: 2.2,
      a: intro * 0.56,
      dashed: true,
      glow: 0,
      steps: 100,
    });
    g.tex(`\\mathcal{N}(0, 1)`, ax.px(-1.75), ax.py(0.37), 22, 'formula', {
      color: P.gloss,
      a: intro * 0.72,
    });

    // Brief un-normalized ghost during Step 3 showing why dividing by sigma is needed to keep Area = 1!
    if (tUnnormGhost > 0.01) {
      const unnormFn = (x: number) => INV_SQRT_2PI * Math.exp(-0.5 * ((x - mu) / sigma) ** 2);
      drawCurve2D(g, ax, unnormFn, {
        color: P.coral,
        st: 2.4,
        a: tUnnormGhost * 0.78,
        dashed: true,
        glow: 6,
        steps: 100,
      });
    }
    if (tDivSigma > 0.01) {
      const yUn = ax.py(INV_SQRT_2PI);
      const yNorm = ax.py(peak);
      g.line([ax.px(mu) + 18, yUn, ax.px(mu) + 18, yNorm], P.green, 3.0, tDivSigma * 0.92, true, false, false, 8);
      g.tex(`\\div\\,\\sigma`, ax.px(mu) + 74, (yUn + yNorm) * 0.5, 25, 'formula', {
        color: P.green,
        a: tDivSigma,
        glow: 8,
      });
    }

    // Active Live General Normal Bell Curve N(mu, sigma^2)
    drawShadedUnderCurve(g, ax, (x) => normalPdf(x, mu, sigma), -4.8, 5.4, P.cyan, {
      fillAlpha: 0.24,
      a: intro,
      steps: 110,
    });
    drawCurve2D(g, ax, (x) => normalPdf(x, mu, sigma), {
      color: P.cyan,
      st: 4.5,
      a: intro,
      t: 1,
      glow: 14,
      steps: 130,
    });

    // Vertical Golden Mean Line at x = mu + Peak Readout Dot
    const muPx = ax.px(mu);
    const peakPy = ax.py(peak);
    g.line([muPx, ax.y0, muPx, peakPy], P.gold, 2.4, intro * 0.88, false, false, true, 8);
    drawGlowDot(g, muPx, peakPy, 7.5, P.gold, {a: intro, glow: 14, main: true});
    drawGlowDot(g, muPx, ax.y0, 5.5, P.gold, {a: intro, glow: 8});

    // Horizontal Shift Arrow 0 -> mu during Step 1
    if (tMuSlide > 0.08) {
      const aShift = clamp((tMuSlide - 0.08) / 0.25) * (1 - tWide * 0.55);
      if (aShift > 0.01) {
        const x0Px = ax.px(0);
        const yArr = ax.py(0.5);
        g.line([x0Px, yArr, muPx - 8, yArr], P.gold, 3.0, aShift * 0.94, true, false, false, 10);
        g.tex(`+\\mu`, (x0Px + muPx) * 0.5, yArr - 28, 25, 'formula', {color: P.gold, a: aShift, glow: 8});
      }
    }

    // Live Sigma Width Curly Brace [mu - sigma, mu + sigma]
    if (tStep2 > 0.01) {
      const xSL = ax.px(mu - sigma);
      const xSR = ax.px(mu + sigma);
      const yInflect = ax.py(normalPdf(mu + sigma, mu, sigma));
      g.line([xSL, yInflect, xSR, yInflect], P.lightCyan, 2.2, tStep2 * 0.82, false, false, true, 6);
      drawGlowDot(g, xSL, yInflect, 5.5, P.lightCyan, {a: tStep2, glow: 8});
      drawGlowDot(g, xSR, yInflect, 5.5, P.lightCyan, {a: tStep2, glow: 8});
      drawBrace(g, muPx, xSR, yInflect - 10, {dir: 'up', depth: 12, color: P.cyan, st: 2.0, a: tStep2 * 0.9, glow: 6});
      g.tex(`\\sigma`, (muPx + xSR) * 0.5, yInflect - 40, 24, 'formula', {color: P.cyan, a: tStep2, glow: 6});
    }

    // Peak Height Callout Formula 1/(sqrt(2*pi)*sigma)
    if (tStep3 > 0.01) {
      drawCalloutArc(g, [muPx + 170, peakPy - 28], [muPx + 14, peakPy - 2], {
        bend: -0.18,
        color: P.green,
        st: 2.2,
        a: tStep3,
        t: tStep3,
        glow: 8,
      });
      g.tex(`\\frac{1}{\\sqrt{2\\pi}\\,\\sigma} = ${peak.toFixed(2)}`, muPx + 295, peakPy - 34, 24, 'formula', {
        color: P.green,
        a: tStep3,
        glow: 8,
      });
    }

    // BOTTOM PURE-GEOMETRY LIVE PARAMETER SLIDERS (zero boxes! Lines + Glowing Knobs)
    const sliderY = 812;

    // Slider 1: Mean mu in [-1, 3]
    const muX0 = 230;
    const muX1 = 560;
    const muKnob = mix(muX0, muX1, clamp((mu - -1) / 4));
    g.line([muX0, sliderY, muX1, sliderY], P.axis, 3.0, intro * 0.72);
    g.line([muX0, sliderY, muKnob, sliderY], P.gold, 4.0, intro * 0.92, false, false, false, 8);
    drawGlowDot(g, muKnob, sliderY, 9, P.gold, {a: intro, glow: 14, main: true});
    g.tex(`\\mu = ${mu.toFixed(2)}`, 395, sliderY - 36, 26, 'formula', {color: P.gold, a: intro, glow: 6});

    // Slider 2: Std Dev sigma in [0.4, 2.0]
    const sgX0 = 760;
    const sgX1 = 1090;
    const sgKnob = mix(sgX0, sgX1, clamp((sigma - 0.4) / 1.6));
    g.line([sgX0, sliderY, sgX1, sliderY], P.axis, 3.0, intro * 0.72);
    g.line([sgX0, sliderY, sgKnob, sliderY], P.cyan, 4.0, intro * 0.92, false, false, false, 8);
    drawGlowDot(g, sgKnob, sliderY, 9, P.cyan, {a: intro, glow: 14, main: true});
    g.tex(`\\sigma = ${sigma.toFixed(2)}`, 925, sliderY - 36, 26, 'formula', {color: P.cyan, a: intro, glow: 6});

    // Invariant Gauge 3: Area Locked at 1.000
    drawRing(g, 1345, sliderY - 12, 16, P.green, {st: 2.8, a: intro * 0.95, glow: 10});
    drawGlowDot(g, 1345, sliderY - 12, 6, P.green, {a: intro, glow: 10});
    g.tex(`\\text{Total Area} = \\textcolor{${P.green}}{1.000}`, 1545, sliderY - 12, 28, 'formula', {
      color: P.white,
      a: intro,
      glow: 8,
    });
  },

  // --------------------------------------------------------------------------
  // s39: QUESTION HOLD #2 — Intuition Check: Shrinking Sigma
  // holdFrames: 180.
  // - Countdown zone x in [810, 1110], y in [700, 960] stays 100% SPOTLESS #000000!
  // - ALL motion freezes cleanly at freezeF = row.frames - 15 (= 3135)
  //   so there is ZERO shimmer before speechEnd and through the entire 180f hold!
  // - Neutral dashed candidate bells A & B without spoiling the answer.
  // --------------------------------------------------------------------------
  s39_sigma_parabola_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3150 - 15 = 3135 (100% settled before speechEnd & frozen through 180f hold!)
    const f = Math.min(b.frame, freezeF);

    const intro = ease(f / 28);
    const tPar = rampAt(f, 890, 62); // 883: "quadratic parabola" (finishes 952)
    const tShrink = rampAt(f, 1544, 310); // 1544..1853: "shrink sigma ... say sigma equals zero point four" (finishes 1854)
    const tArrow = rampAt(f, 2356, 68); // 2356..2438: "through the negative exponential" (finishes 2424)
    const tAsk = rampAt(f, 2753, 72); // 2753..2861: "when sigma becomes very small" (finishes 2825)
    const tCandA = rampAt(f, 2968, 56); // 2971..3040: "narrower and taller" (finishes 3024)
    const tCandB = rampAt(f, 3076, 54); // 3082..3137: "wider and flatter" (finishes 3130 < freezeF 3135!)

    const sigmaVal = mix(1.0, 0.4, tShrink);

    // Top Hero Slot (y = 82, well above y = 700)
    const [hOut, hIn] = phaseSwap(tAsk);
    if (intro > 0.005 && hOut > 0.005) {
      g.tex(
        `\\text{Quadratic Exponent: } \\quad -\\frac{(x - \\mu)^2}{2\\textcolor{${P.gold}}{\\sigma}^2}`,
        960,
        82,
        38,
        'formula',
        {color: P.white, a: intro * hOut, glow: 8},
      );
    }
    if (hIn > 0.005) {
      g.tex(
        `\\text{When } \\textcolor{${P.gold}}{\\sigma \\to 0.4}\\text{, does the bell become narrower or wider?}`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: hIn, glow: 12},
      );
    }

    // LEFT STAGE: Quadratic Exponent Parabola (x in [125, 765] << 810, y in [185, 650] << 700)
    const axL = createAxes2D({
      x0: 155,
      x1: 755,
      y0: 615,
      y1: 235,
      xRange: [-2.4, 2.4],
      yRange: [0, 4.4],
    });
    drawAxes2D(g, axL, {
      a: intro * 0.9,
      xTicks: [-2, -1, 0, 1, 2],
      xFmt: (v) => (v === 0 ? 'μ' : v > 0 ? `+${v}` : String(v)),
      yTicks: [0, 2, 4],
      gridAlpha: 0.1,
    });
    safeText(g, 'Exponent Parabola', 455, 186, 24, 'anchor', {color: P.gold, a: intro, weight: 700});

    // Reference baseline parabola for sigma = 1.0
    drawCurve2D(g, axL, (x) => 0.5 * x * x, {
      color: P.axis,
      st: 2.2,
      a: intro * 0.65,
      dashed: true,
      glow: 0,
      steps: 84,
    });
    g.tex(`\\sigma = 1.0`, axL.px(1.75), axL.py(1.15), 22, 'formula', {color: P.gloss, a: intro * 0.8});

    // Active shrinking-sigma parabola shooting steeper upward as sigma -> 0.4
    const aPar = Math.max(intro * 0.7, tPar);
    drawCurve2D(g, axL, (x) => (x * x) / (2 * sigmaVal * sigmaVal), {
      color: P.gold,
      st: 4.2,
      a: aPar,
      t: clamp(intro * 1.4),
      glow: 14,
      steps: 120,
    });
    drawGlowDot(g, axL.px(0), axL.py(0), 6.5, P.gold, {a: aPar, glow: 10});

    // Steepness label cleanly inside upper-left of parabola axis
    if (tShrink > 0.25) {
      const sA = ease((tShrink - 0.25) / 0.75);
      g.tex(`\\textcolor{${P.gold}}{\\sigma = ${sigmaVal.toFixed(2)}}`, axL.px(-1.74), axL.py(3.55), 25, 'formula', {
        a: sA,
        glow: 8,
      });
    }

    // Left stage bottom formula strictly left of x = 810 (centered at x = 455, y = 746)
    g.tex(
      `\\frac{(x - \\mu)^2}{2\\sigma^2}, \\quad 2\\sigma^2 = ${(2 * sigmaVal * sigmaVal).toFixed(2)}`,
      455,
      746,
      27,
      'formula',
      {color: P.white, a: intro * 0.95, glow: 6},
    );

    // CENTER TRANSFORM ARROW (y in [355, 440] << 700 -> ZERO intrusion into countdown zone!)
    if (tArrow > 0.01) {
      g.bezier([808, 428], [895, 404], [1025, 404], [1112, 428], P.gold, {
        st: 3.2,
        a: tArrow * 0.95,
        t: tArrow,
        arrow: true,
        glow: 10,
      });
      g.tex(`e^{-(\\,\\cdot\\,)}`, 960, 368, 34, 'formula', {
        color: P.gold,
        a: tArrow,
        glow: 10,
      });
    }

    // RIGHT STAGE: Two Neutral Dashed Candidate Bells (x in [1165, 1795] >> 1110, y in [185, 650] << 700)
    const axR = createAxes2D({
      x0: 1170,
      x1: 1790,
      y0: 615,
      y1: 235,
      xRange: [-3.2, 3.2],
      yRange: [0, 1.08],
    });
    drawAxes2D(g, axR, {
      a: intro * 0.9,
      xTicks: [-2, -1, 0, 1, 2],
      xFmt: (v) => (v === 0 ? 'μ' : v > 0 ? `+${v}` : String(v)),
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.1,
    });
    safeText(g, 'Candidate Bell Shapes', 1480, 186, 24, 'anchor', {color: P.lightCyan, a: intro, weight: 700});

    // Neutral sigma = 1.0 reference bell
    drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1), {
      color: P.axis,
      st: 2.2,
      a: intro * 0.65,
      dashed: true,
      glow: 0,
      steps: 96,
    });

    if (tCandA > 0.01) {
      // Candidate A: Narrower & Taller (dashed cyan, unspoiled)
      drawCurve2D(g, axR, (x) => normalPdf(x, 0, 0.42), {
        color: P.cyan,
        st: 3.4,
        a: tCandA * 0.94,
        t: tCandA,
        dashed: true,
        glow: 10,
        steps: 120,
      });
      safeText(g, 'A: Narrower & Taller', 1315, 258, 21, 'anchor', {
        color: P.cyan,
        a: tCandA,
        weight: 700,
      });
      drawCalloutArc(g, [1418, 266], [axR.px(-0.22), axR.py(0.84)], {
        bend: -0.18,
        color: P.cyan,
        st: 2.0,
        a: tCandA * 0.86,
        t: tCandA,
        glow: 6,
      });
    }

    if (tCandB > 0.01) {
      // Candidate B: Wider & Flatter (dashed coral, unspoiled)
      drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1.85), {
        color: P.coral,
        st: 3.4,
        a: tCandB * 0.94,
        t: tCandB,
        dashed: true,
        glow: 10,
        steps: 120,
      });
      safeText(g, 'B: Wider & Flatter', 1658, 434, 21, 'anchor', {
        color: P.coral,
        a: tCandB,
        weight: 700,
      });
      drawCalloutArc(g, [1658, 456], [axR.px(1.55), axR.py(0.16)], {
        bend: 0.16,
        color: P.coral,
        st: 2.0,
        a: tCandB * 0.86,
        t: tCandB,
        glow: 6,
      });
    }

    // Right stage bottom prompt strictly right of x = 1110 (centered at x = 1480, y = 746)
    if (tCandB > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\text{A}} \\quad\\text{or}\\quad \\textcolor{${P.coral}}{\\text{B}}\\text{?}`,
        1480,
        746,
        34,
        'formula',
        {color: P.white, a: tCandB, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s40: Small Sigma Resolution & Linear Invariance (Y = aX + b)
  // Phase 1 (0..1703f): Resolves small sigma -> steep parabola -> tall narrow bell.
  // Phase 2 (1713..4286f): Live linear transformation Y = aX + b rescaling the
  // horizontal axis ticks (unit change) and shifting by b while preserving exact
  // Gaussian geometry: E[Y] = a*mu + b, var(Y) = a^2 * sigma^2, Y ~ N.
  // --------------------------------------------------------------------------
  s40_linear_invariance_normal: (g, b) => {
    const intro = b.intro(0.45);
    const tResolve = onAt(b, 167, 72); // 167..274: "dramatically narrower and taller"
    const tArea1 = onAt(b, 1098, 56); // 1103..1152: "unit area"
    const tBrace1 = onAt(b, 1301, 62); // 1301..1439: "standard deviation is indeed sigma"
    const tPhase2 = onAt(b, 1670, 76); // p1Out 1670..1703 (end of S03), p2In 1713..1746 (1704: "Take any Normal X")

    const [p1Out, p2In] = phaseSwap(tPhase2);

    // ========================================================================
    // PHASE 1 (0 .. 1550f): Resolving Small Sigma -> Narrower & Taller Bell
    // ========================================================================
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      g.tex(
        `\\text{Small } \\textcolor{${P.gold}}{\\sigma = 0.4} \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{\\text{Narrower \\& Taller Bell}}`,
        960,
        82,
        38,
        'formula',
        {color: P.white, a: a1, glow: 12},
      );

      // Left Steep Parabola Stage
      const axL = createAxes2D({
        x0: 155,
        x1: 755,
        y0: 650,
        y1: 235,
        xRange: [-2.4, 2.4],
        yRange: [0, 4.4],
      });
      drawAxes2D(g, axL, {
        a: a1 * 0.9,
        xTicks: [-2, -1, 0, 1, 2],
        xFmt: (v) => (v === 0 ? 'μ' : v > 0 ? `+${v}` : String(v)),
        yTicks: [0, 2, 4],
        gridAlpha: 0.1,
      });
      safeText(g, 'Steep Parabola', 455, 190, 24, 'anchor', {color: P.gold, a: a1, weight: 700});

      drawCurve2D(g, axL, (x) => 0.5 * x * x, {
        color: P.axis,
        st: 2.0,
        a: a1 * 0.5,
        dashed: true,
        glow: 0,
        steps: 80,
      });
      drawCurve2D(g, axL, (x) => (x * x) / (2 * 0.4 * 0.4), {
        color: P.gold,
        st: 4.4,
        a: a1,
        glow: 14,
        steps: 120,
      });
      g.tex(`\\frac{(x - \\mu)^2}{0.32}`, axL.px(1.2), axL.py(3.45), 26, 'formula', {
        color: P.gold,
        a: a1,
        glow: 8,
      });

      // Center Exponential Transform Arrow
      g.bezier([808, 442], [895, 418], [1025, 418], [1112, 442], P.gold, {
        st: 3.4,
        a: a1 * 0.95,
        arrow: true,
        glow: 10,
      });
      g.tex(`e^{-(\\,\\cdot\\,)}`, 960, 382, 34, 'formula', {color: P.gold, a: a1, glow: 10});

      // Right Resolved Tall Narrow Bell Stage
      const axR = createAxes2D({
        x0: 1170,
        x1: 1790,
        y0: 650,
        y1: 235,
        xRange: [-3.2, 3.2],
        yRange: [0, 1.08],
      });
      drawAxes2D(g, axR, {
        a: a1 * 0.9,
        xTicks: [-2, -1, 0, 1, 2],
        xFmt: (v) => (v === 0 ? 'μ' : v > 0 ? `+${v}` : String(v)),
        yTicks: [0, 0.5, 1],
        gridAlpha: 0.1,
      });
      safeText(g, 'A: Narrower & Taller', 1480, 190, 24, 'anchor', {color: P.cyan, a: a1, weight: 700});

      // Rejected Candidate B fades out smoothly
      const bFade = a1 * (1 - tResolve);
      if (bFade > 0.01) {
        drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1.85), {
          color: P.coral,
          st: 2.6,
          a: bFade * 0.65,
          dashed: true,
          glow: 4,
          steps: 96,
        });
      }

      // Reference sigma = 1 bell
      drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1), {
        color: P.axis,
        st: 2.0,
        a: a1 * 0.52,
        dashed: true,
        glow: 0,
        steps: 96,
      });

      // Confirmed tall razor-sharp Gaussian needle (sigma = 0.4)
      drawShadedUnderCurve(g, axR, (x) => normalPdf(x, 0, 0.4), -3.2, 3.2, P.cyan, {
        fillAlpha: mix(0.06, 0.34, tResolve),
        a: a1,
        steps: 120,
      });
      drawCurve2D(g, axR, (x) => normalPdf(x, 0, 0.4), {
        color: P.cyan,
        st: 4.6,
        a: a1,
        glow: 16,
        steps: 130,
      });
      drawGlowDot(g, axR.px(0), axR.py(normalPdf(0, 0, 0.4)), 7.5, P.gold, {a: a1 * tResolve, glow: 14});

      // Unit Area = 1 callout on "squeezing all unit area"
      if (tArea1 > 0.01) {
        g.tex(`\\text{Area} = \\textcolor{${P.green}}{1}`, axR.px(1.85), axR.py(0.74), 26, 'formula', {
          color: P.white,
          a: a1 * tArea1,
          glow: 8,
        });
      }

      // Tight spread curly brace showing std dev = sigma = 0.4
      if (tBrace1 > 0.01) {
        const yInf = axR.py(normalPdf(0.4, 0, 0.4));
        drawBrace(g, axR.px(-0.4), axR.px(0.4), yInf, {
          dir: 'down',
          depth: 12,
          color: P.gold,
          st: 2.0,
          a: a1 * tBrace1,
          glow: 6,
        });
        g.tex(`2\\sigma`, axR.px(0), yInf + 34, 22, 'formula', {color: P.gold, a: a1 * tBrace1});
      }

      // Bottom summary equation
      g.tex(
        `\\sigma \\downarrow \\;\\Longrightarrow\\; \\frac{(x - \\mu)^2}{2\\sigma^2} \\uparrow \\;\\Longrightarrow\\; \\text{Peak } \\frac{1}{\\sqrt{2\\pi}\\,\\sigma} \\uparrow`,
        960,
        776,
        30,
        'formula',
        {color: P.white, a: a1 * tResolve, glow: 8},
      );
    }

    // ========================================================================
    // PHASE 2 (1713 .. 4286f): Linear Invariance of Normal RVs (Y = aX + b)
    // ========================================================================
    if (p2In > 0.005) {
      const tYDef = onAt(b, 2258, 66); // 2262..2396: "Y equals a X plus b"
      const tMeanY = onAt(b, 2648, 64); // 2650..2783: "E of Y equals a mu plus b"
      const tVarY = onAt(b, 2810, 64); // 2806..2969: "var of Y equals a squared sigma squared"
      const tNormY = onAt(b, 3313, 72); // 3313..3439: "Y itself remains strictly Normal"
      const tScaleA = onAt(b, 3539, 310); // 3539..3893: "multiplying X by a simply rescales..." (a: 1.0 -> 1.75)
      const tShiftB = onAt(b, 3936, 280); // 3936..4268: "adding b merely slides the bell sideways..." (finishes 4216 <= 4271!)
      const tShiftBadge = onAt(b, 3936, 68); // crisp upper-right badge phaseSwap on "adding b"

      // Top Hero Linear Transformation Header (3-way mutually exclusive phaseSwap)
      const [h1Out, h2In] = phaseSwap(tYDef);
      const [h2Out, h3In] = phaseSwap(tNormY);
      if (h1Out > 0.005) {
        g.tex(
          `X \\sim \\textcolor{${P.cyan}}{\\mathcal{N}(\\mu,\\, \\sigma^2)}`,
          960,
          82,
          40,
          'formula',
          {color: P.white, a: p2In * h1Out, glow: 10},
        );
      }
      if (h2In > 0.005 && h2Out > 0.005) {
        g.tex(
          `X \\sim \\textcolor{${P.cyan}}{\\mathcal{N}(\\mu,\\, \\sigma^2)}, \\qquad \\textcolor{${P.gold}}{Y = aX + b} \\;\\; (a \\neq 0)`,
          960,
          82,
          38,
          'formula',
          {color: P.white, a: p2In * h2In * h2Out, glow: 10},
        );
      }
      if (h3In > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y = aX + b} \\;\\sim\\; \\textcolor{${P.green}}{\\mathcal{N}(a\\mu + b,\\; a^2\\sigma^2)}`,
          960,
          82,
          42,
          'formula',
          {color: P.white, a: p2In * h3In, glow: 14},
        );
      }

      // Main Transforming Coordinate Stage
      const ax = createAxes2D({
        x0: 165,
        x1: 1755,
        y0: 642,
        y1: 215,
        xRange: [-3.5, 7.5],
        yRange: [0, 0.56],
      });

      // Live transformed distribution parameters:
      // Original X: muX = 0.8, sigmaX = 0.82
      // Step 1 (a = 1.75): mu -> 1.75 * 0.8 = 1.4, sigma -> 1.75 * 0.82 = 1.435
      // Step 2 (+b = +1.8): mu -> 1.4 + 1.8 = 3.2
      const muX = 0.8;
      const sigmaX = 0.82;
      const aLive = mix(1.0, 1.75, tScaleA);
      const bLive = mix(0.0, 1.8, tShiftB);
      const muY = aLive * muX + bLive;
      const sigmaY = aLive * sigmaX;

      // Base axis frame (static y-ticks, dynamic rescaling horizontal tick marks!)
      drawAxes2D(g, ax, {
        a: p2In * 0.9,
        xTicks: [],
        yTicks: [0, 0.2, 0.4],
        gridAlpha: 0.1,
      });

      // Dynamically rescaling horizontal tick marks (visibly stretch like meters -> centimeters!)
      const [tTickBase, tTickGold] = crossfade(clamp(tScaleA * 2.5));
      for (const k of [-2, -1, 0, 1, 2, 3, 4]) {
        const xVal = k * aLive + bLive;
        if (xVal < ax.xRange[0] + 0.15 || xVal > ax.xRange[1] - 0.15) continue;
        const sx = ax.px(xVal);
        g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, p2In * 0.11);
        if (tTickBase > 0.01) {
          g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gloss, 2.0, p2In * tTickBase * 0.88);
          g.text(String(k), sx, ax.y0 + 28, 20, 'number', {color: P.gloss, a: p2In * tTickBase * 0.9});
        }
        if (tTickGold > 0.01) {
          g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gold, 2.0, p2In * tTickGold * 0.88);
          g.text(String(k), sx, ax.y0 + 28, 20, 'number', {color: P.gold, a: p2In * tTickGold * 0.9});
        }
      }

      // Faint Ghost of Original Bell X ~ N(mu, sigma^2) once transform starts
      if (tScaleA > 0.02) {
        drawCurve2D(g, ax, (x) => normalPdf(x, muX, sigmaX), {
          color: P.cyan,
          st: 2.4,
          a: p2In * tScaleA * 0.52,
          dashed: true,
          glow: 4,
          steps: 110,
        });
        g.tex(`X`, ax.px(muX), ax.py(normalPdf(muX, muX, sigmaX)) - 26, 26, 'formula', {
          color: P.cyan,
          a: p2In * tScaleA * 0.85,
        });
      }

      // Live Transforming Bell (smooth cyan -> emerald crossfade as Y = aX + b emerges)
      const [aXCol, aYCol] = crossfade(tScaleA);
      if (aXCol > 0.01) {
        drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muY, sigmaY), -3.5, 7.5, P.cyan, {
          fillAlpha: 0.24,
          a: p2In * aXCol,
          steps: 110,
        });
        drawCurve2D(g, ax, (x) => normalPdf(x, muY, sigmaY), {
          color: P.cyan,
          st: 4.5,
          a: p2In * aXCol,
          glow: 14,
          steps: 130,
        });
      }
      if (aYCol > 0.01) {
        drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muY, sigmaY), -3.5, 7.5, P.green, {
          fillAlpha: 0.25,
          a: p2In * aYCol,
          steps: 110,
        });
        drawCurve2D(g, ax, (x) => normalPdf(x, muY, sigmaY), {
          color: P.green,
          st: 4.6,
          a: p2In * aYCol,
          glow: 16,
          steps: 130,
        });
      }

      // Vertical center marker tracking mu -> a*mu + b
      const yPeakPx = ax.py(normalPdf(muY, muY, sigmaY));
      g.line([ax.px(muY), ax.y0, ax.px(muY), yPeakPx], P.gold, 2.4, p2In * 0.88, false, false, true, 8);
      drawGlowDot(g, ax.px(muY), yPeakPx, 7.5, P.gold, {a: p2In, glow: 14, main: true});

      // Live Geometric Operation Callout Badges (upper-right clear space, phaseSwapped)
      const [op1Out, op2In] = phaseSwap(tShiftBadge);
      if (tScaleA > 0.1 && op1Out > 0.01) {
        const sA = ease((tScaleA - 0.1) / 0.35) * op1Out;
        safeText(g, 'Unit Rescale (× a)', 1545, 224, 24, 'anchor', {
          color: P.gold,
          a: p2In * sA,
          weight: 700,
        });
      }
      if (op2In > 0.01) {
        safeText(g, 'Shift (+b) · Shape Intact', 1545, 224, 24, 'anchor', {
          color: P.green,
          a: p2In * op2In,
          weight: 700,
        });
      }

      // Curved Translation Arrow linking X peak -> Y peak once shifted
      if (tShiftB > 0.2) {
        const arrA = ease((tShiftB - 0.2) / 0.6);
        drawCalloutArc(
          g,
          [ax.px(muX) + 18, ax.py(normalPdf(muX, muX, sigmaX)) - 10],
          [ax.px(muY) - 18, yPeakPx - 10],
          {bend: -0.22, color: P.gold, st: 2.6, a: p2In * arrA, t: arrA, glow: 10},
        );
        g.tex(`Y = aX + b`, ax.px(muY) + 115, yPeakPx - 26, 28, 'formula', {
          color: P.green,
          a: p2In * arrA,
          glow: 10,
        });
      }

      // Horizontal Spread Brace for |a|*sigma on transformed bell
      if (tScaleA > 0.35) {
        const brA = ease((tScaleA - 0.35) / 0.65);
        const yInfY = ax.py(normalPdf(muY + sigmaY, muY, sigmaY));
        drawBrace(g, ax.px(muY), ax.px(muY + sigmaY), yInfY - 8, {
          dir: 'up',
          depth: 12,
          color: P.green,
          st: 2.0,
          a: p2In * brA,
          glow: 6,
        });
        g.tex(`|a|\\sigma`, ax.px(muY + sigmaY * 0.5), yInfY - 38, 24, 'formula', {
          color: P.green,
          a: p2In * brA,
          glow: 6,
        });
      }

      // BOTTOM 3-COLUMN INVARIANCE THEOREM ROW (y = 782, zero boxes, generous spacing)
      const [yDefOut, meanIn] = phaseSwap(tMeanY);
      if (tYDef > 0.01 && yDefOut > 0.01) {
        g.tex(`Y = aX + b`, 960, 782, 34, 'formula', {color: P.gold, a: p2In * tYDef * yDefOut, glow: 10});
      }
      if (meanIn > 0.01) {
        g.tex(`\\mathbb{E}[Y] = \\textcolor{${P.gold}}{a\\mu + b}`, 375, 782, 32, 'formula', {
          color: P.white,
          a: p2In * meanIn,
          glow: 8,
        });
      }
      if (tVarY > 0.01) {
        g.tex(`\\operatorname{var}(Y) = \\textcolor{${P.cyan}}{a^2\\sigma^2}`, 945, 782, 32, 'formula', {
          color: P.white,
          a: p2In * clamp(tVarY * 1.4),
          write: tVarY,
          glow: 8,
        });
      }
      if (tNormY > 0.01) {
        g.tex(`Y \\sim \\textcolor{${P.green}}{\\mathcal{N}\\text{ (Exact!)}}`, 1545, 782, 32, 'formula', {
          color: P.white,
          a: p2In * clamp(tNormY * 1.4),
          write: tNormY,
          glow: 12,
        });
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
