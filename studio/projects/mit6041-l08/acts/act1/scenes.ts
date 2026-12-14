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
// Shared Pure-Geometry Primitives (Zero g.rect(), Zero Box Slop)
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Normalized asymmetric bimodal density on [0, 6] (integral approx 1.000). */
function lecturePdf(x: number): number {
  return 0.58 * normalPdf(x, 2.05, 0.72) + 0.42 * normalPdf(x, 4.05, 0.78);
}

/** Smooth normalized density centered on [-3.5, 3.5] (exact integral = 1). */
function axiomNormPdf(x: number): number {
  return 0.65 * normalPdf(x, -0.45, 0.85) + 0.35 * normalPdf(x, 1.15, 0.72);
}

/** Numerical Simpson integration over [a, b] for live area readouts. */
function integrateFn(fn: (x: number) => number, a: number, b: number, n = 48): number {
  if (b <= a) return 0;
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * fn(a + i * h);
  }
  return (sum * h) / 3;
}

/** Smooth closed organic sample-space contour (Fourier-perturbed ellipse). */
function organicBlobPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segs = 72,
  phase = 0,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const mod =
      1 +
      0.08 * Math.sin(2 * th + 0.6 + phase) +
      0.05 * Math.cos(3 * th - 0.9) +
      0.03 * Math.sin(5 * th + 0.4);
    pts.push([cx + Math.cos(th) * rx * mod, cy + Math.sin(th) * ry * mod]);
  }
  return pts;
}

/** Filled polygon area beneath fn(x) over [xFrom, xTo] relative to baseline yRef. */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    yRef = ax.yRange[0],
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.4,
    glow = 8,
    fill2,
    yClampMax,
  }: {
    yRef?: number;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
    yClampMax?: number;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(yRef);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const val = yClampMax !== undefined ? Math.min(yClampMax, fn(xv)) : fn(xv);
    const sy = Math.max(ax.y1 - 6, Math.min(ax.y0 + 6, ax.py(val)));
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

/** Vertical Riemann strip drawn via g.poly (zero g.rect()). */
function drawPolyStrip(
  g: Stage,
  ax: Axes2D,
  x0: number,
  x1: number,
  yTop: number,
  color: string,
  {
    fillAlpha = 0.30,
    a = 1,
    lineColor = color,
    st = 1.8,
    glow = 6,
  }: {
    fillAlpha?: number;
    a?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008 || x1 <= x0 || yTop <= 0) return;
  const sx0 = ax.px(x0);
  const sx1 = ax.px(x1);
  const yBase = ax.py(ax.yRange[0]);
  const sy = Math.max(ax.y1 - 4, ax.py(yTop));
  g.poly(
    [
      [sx0, yBase],
      [sx0, sy],
      [sx1, sy],
      [sx1, yBase],
    ],
    {fill: color, fillAlpha, line: lineColor, st, a, glow, main: true},
  );
}

/** Beveled metallic discrete mass ingot drawn via octagonal g.poly (zero g.rect()). */
function drawMassChunk(
  g: Stage,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  color: string,
  {a = 1, glow = 8}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || h <= 2 || w <= 2) return;
  const hw = w * 0.5;
  const ch = Math.min(10, hw * 0.32, h * 0.26);
  const pts: Point[] = [
    [cx - hw, baseY],
    [cx - hw, baseY - h + ch],
    [cx - hw + ch, baseY - h],
    [cx + hw - ch, baseY - h],
    [cx + hw, baseY - h + ch],
    [cx + hw, baseY],
  ];
  g.poly(pts, {fill: color, fill2: P.cyan, fillAlpha: 0.42, line: color, st: 2.4, a, glow, main: true});
  // Specular metallic highlight crease along top bevel
  g.line([cx - hw + ch + 4, baseY - h + 6, cx + hw - ch - 4, baseY - h + 6], P.white, 1.5, a * 0.55);
}

/** Smooth circular polygon points for lens interiors & rings. */
function circlePts(cx: number, cy: number, r: number, segs = 64): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

/** Hand-inked fountain-pen curve on archival cotton paper (strictly PAPER_INK). */
function drawInkCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  {
    a = 1,
    t = 1,
    segs = 44,
    st = 2.6,
    wobble = 0.25,
    yClampMax,
  }: {
    a?: number;
    t?: number;
    segs?: number;
    st?: number;
    wobble?: number;
    yClampMax?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xEnd = mix(xMin, xMax, u);
  for (let i = 0; i < segs; i++) {
    const xA = mix(xMin, xEnd, i / segs);
    const xB = mix(xMin, xEnd, (i + 1) / segs);
    const vA = yClampMax !== undefined ? Math.min(yClampMax, fn(xA)) : fn(xA);
    const vB = yClampMax !== undefined ? Math.min(yClampMax, fn(xB)) : fn(xB);
    g.inkLine([ax.px(xA), ax.py(vA), ax.px(xB), ax.py(vB)], color, {
      st,
      a,
      wobble,
      wetTip: false,
      seed: 101 + i * 7,
    });
  }
}

// ---------------------------------------------------------------------------
// Act 1 Scenes (s01_l08_opening .. s08_pdf_above_one_plate)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // -------------------------------------------------------------------------
  // s01: Entering the Continuum of Chapter Three (4044f)
  // -------------------------------------------------------------------------
  s01_l08_opening: (g, b) => {
    const intro = b.intro(0.5);
    const tDisc = onAt(b, 792, 96); // "discrete set of isolated points" (792..912)
    const tSumFormula = onAt(b, 1136, 84); // "probability mass functions" (1136..1220)
    const sumOut = offAt(b, 1585, 72); // fades discrete sum as lollipops dissolve ("transforms" 1585)
    const tMorph = onAt(b, 1585, 340); // "transforms ... any real number across a continuous interval" (1585..1900)
    const tCalc = onAt(b, 2267, 120); // "expectation, variance, and distributions all carry straight over" (2267..2490)
    const tIntFormula = onAt(b, 2696, 84); // "calculus onto the stage" (2696..2784)
    const tPillars = onAt(b, 3080, 84); // "build three foundational pillars" (3080..3176)
    const tP1 = onAt(b, 3224, 72); // "probability density functions" (3224..3305)
    const tP2 = onAt(b, 3347, 72); // "unifying cumulative distribution function" (3347..3470)
    const tP3 = onAt(b, 3968, 58); // "the Normal distribution" (3968..4022, settles 4026 <= 4029)

    const [stageOut, pillarsIn] = phaseSwap(tPillars);
    const [head1Out, head2In] = phaseSwap(onAt(b, 2672, 84)); // "invite calculus onto the stage" (2672..2784)

    // ---- PHASE A (0 .. 3120): Discrete PMF Lollipops -> Continuous Wave ----
    if (intro > 0.004 && stageOut > 0.004) {
      const aStage = intro * stageOut;

      // Top hero title -> sum-to-integral morph header (mutually exclusive)
      if (head1Out > 0.005) {
        const aH1 = aStage * head1Out;
        safeText(g, 'MIT 6.041  ·  Lecture 8', 960, 78, 22, 'gloss', {
          color: P.gloss,
          a: aH1 * 0.9,
          weight: 700,
        });
        safeText(g, 'Continuous Random Variables', 960, 126, 40, 'anchor', {
          color: P.cyan,
          a: aH1,
          weight: 700,
        });
      }
      if (head2In > 0.005) {
        g.tex(
          `\\textcolor{${P.lightCyan}}{\\sum_{x} p_X(x)} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\int_{-\\infty}^{\\infty} f_X(x)\\,dx}`,
          960,
          104,
          42,
          'formula',
          {a: aStage * head2In, glow: 10},
        );
      }

      // Main 2D coordinate stage
      const ax = createAxes2D({
        x0: 210,
        x1: 1710,
        y0: 660,
        y1: 225,
        xRange: [-0.5, 6.5],
        yRange: [0, 0.36],
      });
      drawAxes2D(g, ax, {
        a: aStage * 0.9,
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: [0.1, 0.2, 0.3],
        gridAlpha: 0.11,
      });

      // Discrete Binomial(6, 0.5) lollipops dissolving as continuum emerges
      const binom = [1 / 64, 6 / 64, 15 / 64, 20 / 64, 15 / 64, 6 / 64, 1 / 64];
      const stemFade = 1 - ease(clamp((tMorph - 0.12) / 0.65));
      if (tDisc > 0.01 && stemFade > 0.01) {
        binom.forEach((p, k) => {
          const rise = ease(clamp(tDisc * 1.45 - k * 0.07));
          const sx = ax.px(k);
          const sy = ax.py(p * rise);
          const col = k === 3 ? P.gold : P.lightCyan;
          const aStem = aStage * stemFade * rise;
          g.line([sx, ax.y0, sx, sy], col, 4.0, aStem * 0.92, false, true, false, 8);
          drawGlowDot(g, sx, sy, 8.5, col, {a: aStem, glow: 12, main: true});
        });
      }

      // Intermediate blooming stems during dissolve (smooth particle-to-wave transition)
      if (tMorph > 0.04 && tMorph < 0.92) {
        const bloomEnv = Math.sin(clamp((tMorph - 0.04) / 0.88) * Math.PI);
        const nSub = 24;
        for (let i = 0; i <= nSub; i++) {
          const xv = mix(0, 6, i / nSub);
          const yv = normalPdf(xv, 3.0, 1.22);
          const sx = ax.px(xv);
          const sy = ax.py(yv * ease(clamp(tMorph * 1.5)));
          g.line([sx, ax.y0, sx, sy], P.cyan, 1.8, aStage * bloomEnv * 0.55, false, false, false, 4);
          g.dot(sx, sy, 3.2, P.lightCyan, aStage * bloomEnv * 0.72);
        }
      }

      // Continuous flowing density wave blooming out of the dissolved lollipops
      if (tMorph > 0.08) {
        const waveA = ease((tMorph - 0.08) / 0.65);
        const contFn = (x: number) =>
          mix(normalPdf(x, 3.0, 1.22), 0.55 * normalPdf(x, 2.25, 0.85) + 0.45 * normalPdf(x, 4.15, 0.88), ease(tCalc));

        drawAreaUnder(g, ax, contFn, -0.35, 6.35, P.cyan, {
          fill2: P.purple,
          fillAlpha: 0.24,
          a: aStage * waveA,
          steps: 96,
        });
        drawCurve2D(g, ax, contFn, {
          color: P.cyan,
          st: 4.2,
          a: aStage * waveA,
          t: clamp(waveA * 1.25),
          glow: 12,
          steps: 110,
        });
      }

      // Carried-over concepts anchor cleanly in upper right corner during calculus beat
      if (tCalc > 0.01) {
        g.tex(`\\mathbb{E}[X],\\; \\operatorname{var}(X)`, 1465, 250, 30, 'formula', {
          color: P.green,
          a: aStage * tCalc,
          glow: 8,
        });
        safeText(g, 'Carry Straight Over', 1465, 298, 22, 'gloss', {
          color: P.gloss,
          a: aStage * tCalc * 0.9,
        });
      }

      // Bottom formula: discrete sum -> continuous integral (cleanly below x-ticks at y=687)
      if (tSumFormula > 0.01 && sumOut > 0.005) {
        g.tex(`\\sum_{x} \\textcolor{${P.lightCyan}}{p_X(x)} = 1`, 960, 768, 36, 'formula', {
          a: aStage * clamp(tSumFormula * 1.4) * sumOut,
          write: tSumFormula,
          glow: 8,
        });
      }
      if (tIntFormula > 0.005) {
        g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,dx = 1`, 960, 768, 38, 'formula', {
          a: aStage * clamp(tIntFormula * 1.4),
          write: tIntFormula,
          glow: 10,
        });
      }
    }

    // ---- PHASE B (3125 .. 4044): Three Foundational Pillar Constellations ----
    if (pillarsIn > 0.004) {
      safeText(g, 'Three Pillars of Continuous Probability', 960, 92, 36, 'anchor', {
        color: P.gold,
        a: pillarsIn,
        weight: 700,
      });

      // Pillar 1 (Left): Probability Density Function
      if (tP1 > 0.01) {
        const a1 = pillarsIn * tP1;
        const ax1 = createAxes2D({
          x0: 118,
          x1: 582,
          y0: 635,
          y1: 350,
          xRange: [0, 6],
          yRange: [0, 0.42],
        });
        drawRing(g, 350, 490, 225, P.cyan, {st: 1.4, a: a1 * 0.25, glow: 6, segs: 64});
        drawAxes2D(g, ax1, {a: a1 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        drawAreaUnder(g, ax1, lecturePdf, 1.5, 4.0, P.gold, {fillAlpha: 0.30, a: a1, steps: 48});
        drawCurve2D(g, ax1, lecturePdf, {color: P.cyan, st: 3.8, a: a1, t: clamp(tP1 * 1.3), glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 350, 228, 36, 'formula', {a: a1, glow: 8});
        safeText(g, 'Density Function', 350, 758, 26, 'anchor', {color: P.cyan, a: a1, weight: 700});
      }

      // Pillar 2 (Center): Unifying Cumulative Distribution Function (Ramp + Staircase)
      if (tP2 > 0.01) {
        const a2 = pillarsIn * tP2;
        const ax2 = createAxes2D({
          x0: 728,
          x1: 1192,
          y0: 635,
          y1: 350,
          xRange: [0, 4],
          yRange: [0, 1.15],
        });
        drawRing(g, 960, 490, 225, P.green, {st: 1.4, a: a2 * 0.25, glow: 6, segs: 64});
        drawAxes2D(g, ax2, {a: a2 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        // Dashed ceiling y = 1
        g.line([ax2.x0, ax2.py(1), ax2.x1, ax2.py(1)], P.axis, 1.4, a2 * 0.55, false, false, true);
        // Smooth continuous CDF curve
        drawCurve2D(g, ax2, (x) => 1 / (1 + Math.exp(-2.1 * (x - 2.0))), {
          color: P.green,
          st: 3.8,
          a: a2,
          t: clamp(tP2 * 1.3),
          glow: 10,
        });
        // Discrete staircase steps overlaid softly
        const steps = [
          [0.2, 1.0, 0.0],
          [1.0, 2.0, 0.25],
          [2.0, 3.0, 0.72],
          [3.0, 3.9, 1.0],
        ] as const;
        steps.forEach(([xA, xB, yV]) => {
          g.line([ax2.px(xA), ax2.py(yV), ax2.px(xB), ax2.py(yV)], P.lightCyan, 2.6, a2 * 0.78, false, false, false, 6);
          if (yV > 0) drawGlowDot(g, ax2.px(xA), ax2.py(yV), 4.8, P.lightCyan, {a: a2 * 0.9, glow: 8});
        });
        g.tex(`\\textcolor{${P.green}}{F_X(x) = \\mathbb{P}(X \\le x)}`, 960, 228, 32, 'formula', {a: a2, glow: 8});
        safeText(g, 'Unifying CDF', 960, 758, 26, 'anchor', {color: P.green, a: a2, weight: 700});
      }

      // Pillar 3 (Right): The Normal Distribution
      if (tP3 > 0.01) {
        const a3 = pillarsIn * tP3;
        const ax3 = createAxes2D({
          x0: 1338,
          x1: 1802,
          y0: 635,
          y1: 350,
          xRange: [-3.2, 3.2],
          yRange: [0, 0.46],
        });
        drawRing(g, 1570, 490, 225, P.purple, {st: 1.4, a: a3 * 0.25, glow: 6, segs: 64});
        drawAxes2D(g, ax3, {a: a3 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        drawAreaUnder(g, ax3, (x) => normalPdf(x, 0, 1), -1, 1, P.purple, {fillAlpha: 0.30, a: a3, steps: 40});
        drawCurve2D(g, ax3, (x) => normalPdf(x, 0, 1), {
          color: P.gold,
          st: 3.8,
          a: a3,
          t: clamp(tP3 * 1.3),
          glow: 12,
        });
        g.line([ax3.px(0), ax3.y0, ax3.px(0), ax3.py(normalPdf(0))], P.gold, 1.6, a3 * 0.65, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{\\mathcal{N}(\\mu, \\sigma^2)}`, 1570, 228, 36, 'formula', {a: a3, glow: 8});
        safeText(g, 'Normal Law', 1570, 758, 26, 'anchor', {color: P.gold, a: a3, weight: 700});
      }

      // Delicate golden constellation bridges connecting the 3 pillars
      if (tP2 > 0.3) {
        drawCalloutArc(g, [575, 490], [725, 490], {
          bend: -0.22,
          color: P.gold,
          st: 2.0,
          a: pillarsIn * ease((tP2 - 0.3) / 0.7) * 0.55,
          t: ease((tP2 - 0.3) / 0.7),
          dashed: true,
          arrow: true,
        });
      }
      if (tP3 > 0.3) {
        drawCalloutArc(g, [1185, 490], [1335, 490], {
          bend: -0.22,
          color: P.gold,
          st: 2.0,
          a: pillarsIn * ease((tP3 - 0.3) / 0.7) * 0.55,
          t: ease((tP3 - 0.3) / 0.7),
          dashed: true,
          arrow: true,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s02: From the Sample Space Omega to the Real Axis R (3738f)
  // -------------------------------------------------------------------------
  s02_sample_space_to_real_line: (g, b) => {
    const intro = b.intro(0.5);
    const tOmega = onAt(b, 632, 78); // "sample space capital Omega" (632..716)
    const tSelect = onAt(b, 953, 54); // "sample point little omega" (953..1026)
    const tPoint = onAt(b, 1159, 150); // "X at omega maps that outcome to a numerical value" (1159..1375)
    const tArcs = onAt(b, 1692, 108); // "any real number, not just an integer" (1692..1805)
    const tInterval = onAt(b, 2092, 84); // "an interval from a to b" (2092..2173)
    const tPreArcs = onAt(b, 2280, 96); // "trace backwards into the sample space Omega" (2280..2398)
    const tPre = onAt(b, 2434, 96); // "collect every outcome omega whose image X of omega" (2434..2629)
    const tRecede = onAt(b, 3137, 150); // "push the abstract sample space quietly into the background" (3137..3305)
    const tDirectPdf = onAt(b, 3510, 150); // "recording directly how probabilities are distributed along the real line" (3510..3731)

    const [h1Out, h2In] = phaseSwap(onAt(b, 2280, 84)); // "trace backwards into the sample space Omega" (2280..2398)
    const [h2Out, h3In] = phaseSwap(onAt(b, 3342, 84)); // "work directly along the real axis itself" (3342..3473)

    // Top mutually-exclusive formal equations (y = 92)
    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{X} : \\textcolor{${P.purple}}{\\Omega} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\mathbb{R}}`,
        960,
        92,
        42,
        'formula',
        {a: intro * h1Out, write: intro, glow: 8},
      );
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\mathbb{P}(\\textcolor{${P.gold}}{a \\le X \\le b}) = \\mathbb{P}\\!\\left(\\{\\textcolor{${P.purple}}{\\omega \\in \\Omega} : a \\le X(\\omega) \\le b\\}\\right)`,
        960,
        92,
        34,
        'formula',
        {a: h2In * h2Out, glow: 8},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\text{Work Directly on } \\textcolor{${P.cyan}}{\\mathbb{R}} \\text{ via } \\textcolor{${P.gold}}{f_X(x)}`,
        960,
        92,
        38,
        'formula',
        {a: h3In, glow: 10},
      );
    }

    // ---- LEFT: Organic Sample Space Cloud Omega (gently recedes to mist on tRecede) ----
    const omegaShiftX = mix(0, -48, ease(tRecede));
    const omegaAlpha = intro * mix(1.0, 0.20, ease(tRecede));
    const oCx = 365 + omegaShiftX;
    const oCy = 465;

    if (tOmega > 0.01) {
      const blob = organicBlobPts(oCx, oCy, 220, 195, 72, 0.2);
      g.poly(blob, {fill: P.purple, fillAlpha: 0.10, line: P.purple, st: 2.8, a: omegaAlpha * tOmega, glow: 10});
      g.tex(`\\textcolor{${P.purple}}{\\Omega}`, oCx - 175, oCy - 195, 38, 'formula', {
        a: omegaAlpha * tOmega,
        glow: 8,
      });
      safeText(g, 'Sample Space', oCx, oCy - 224, 22, 'gloss', {
        color: P.gloss,
        a: omegaAlpha * tOmega * 0.85,
      });

      // Preimage glowing sub-patch inside Omega
      if (tPre > 0.01) {
        const preBlob = organicBlobPts(oCx + 36, oCy - 14, 96, 74, 48, 1.3);
        g.poly(preBlob, {
          fill: P.gold,
          fill2: P.purple,
          fillAlpha: 0.28,
          line: P.gold,
          st: 2.6,
          a: omegaAlpha * tPre,
          glow: 10,
        });
      }

      // Deterministic constellation of sample outcomes inside Omega
      const samples: readonly [number, number, boolean][] = [
        [-115, -62, false],
        [-75, 85, false],
        [-25, -110, false],
        [15, -45, true],
        [52, -22, true],
        [82, 18, true],
        [24, 24, true],
        [-18, 112, false],
        [115, -75, false],
        [-130, 22, false],
        [120, 82, false],
        [-52, -18, false],
      ];
      samples.forEach(([dx, dy, inPre], idx) => {
        const dotA = omegaAlpha * ease(clamp(tOmega * 1.5 - idx * 0.05));
        const col = inPre && tPre > 0.2 ? P.gold : P.lightCyan;
        drawGlowDot(g, oCx + dx, oCy + dy, inPre && tPre > 0.2 ? 5.5 : 3.8, col, {a: dotA * 0.82, glow: 6});
      });

      // Preimage annotation below Omega (fades away cleanly when Omega recedes)
      const preLabelA = tPre * (1 - ease(clamp(tRecede * 1.4)));
      if (preLabelA > 0.01) {
        g.tex(`\\{\\omega : a \\le X(\\omega) \\le b\\}`, oCx, 728, 24, 'formula', {
          color: P.gold,
          a: preLabelA,
          glow: 6,
        });
      }
    }

    // ---- RIGHT: Luminous Real Line R (and emerging density curve) ----
    const axR = createAxes2D({
      x0: 840,
      x1: 1760,
      y0: 540,
      y1: 235,
      xRange: [-1.5, 4.5],
      yRange: [0, 0.46],
    });

    // Real axis horizontal arrow + ticks
    const rY = axR.y0;
    g.line([axR.x0 - 20, rY, axR.x1 + 26, rY], P.cyan, 3.2, intro * 0.94, true, true, false, 8);
    g.tex(`\\textcolor{${P.cyan}}{\\mathbb{R}}`, axR.x1 + 48, rY, 34, 'formula', {a: intro, glow: 8});
    for (const xt of [-1, 0, 1, 2, 3, 4]) {
      const sx = axR.px(xt);
      g.line([sx, rY - 6, sx, rY + 7], P.gloss, 2.0, intro * 0.85);
      safeText(g, String(xt), sx, rY + 32, 21, 'number', {color: P.gloss, a: intro * 0.88});
    }

    // Hero sample point omega & curved mapping arc X(omega) -> 1.42 on R
    const heroOx = oCx + 42;
    const heroOy = oCy - 26;
    const heroRx = axR.px(1.42);
    if (tSelect > 0.01) {
      const selA = tSelect * mix(1.0, 0.22, ease(tRecede));
      drawGlowDot(g, heroOx, heroOy, 7.5, P.gold, {a: selA, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{\\omega}`, heroOx - 28, heroOy - 26, 28, 'formula', {
        a: selA * (1 - ease(tRecede)),
        glow: 6,
      });
    }
    if (tPoint > 0.01) {
      const mapA = tPoint * mix(1.0, 0.22, ease(tRecede));
      drawCalloutArc(g, [heroOx + 10, heroOy - 6], [heroRx, rY - 12], {
        bend: -0.24,
        color: P.gold,
        st: 3.2,
        a: mapA * 0.95,
        t: tPoint,
        arrow: true,
        glow: 10,
      });
      if (tPoint > 0.35) {
        const lblA = ease((tPoint - 0.35) / 0.5) * (1 - ease(clamp(tRecede * 1.4)));
        g.tex(`\\textcolor{${P.gold}}{X(\\omega)}`, 725, 292, 30, 'formula', {a: lblA, glow: 8});
      }
      if (tPoint > 0.72) {
        drawGlowDot(g, heroRx, rY, 7.2, P.gold, {
          a: ease((tPoint - 0.72) / 0.28) * mix(1.0, 0.35, ease(tRecede)),
          glow: 14,
        });
      }
    }

    // Additional continuous-value mapping arcs showing arbitrary real numbers
    if (tArcs > 0.01) {
      const extraA = tArcs * mix(0.68, 0.14, ease(tRecede));
      const extras: readonly [number, number, number][] = [
        [-115, -62, -0.68],
        [15, -45, 0.78],
        [82, 18, 2.28],
        [120, 82, 3.55],
      ];
      extras.forEach(([dx, dy, xVal], i) => {
        const ti = ease(clamp(tArcs * 1.35 - i * 0.12));
        drawCalloutArc(g, [oCx + dx, oCy + dy], [axR.px(xVal), rY - 10], {
          bend: -(0.14 + i * 0.045),
          color: P.lightCyan,
          st: 1.8,
          a: extraA * ti,
          t: ti,
          arrow: true,
          dashed: true,
          glow: 4,
        });
        if (ti > 0.75) {
          drawGlowDot(g, axR.px(xVal), rY, 4.8, P.lightCyan, {a: extraA * ease((ti - 0.75) / 0.25), glow: 8});
        }
      });
    }

    // Highlighted interval [a, b] = [0.4, 2.6] on R + backward trace to preimage
    const aVal = 0.4;
    const bVal = 2.6;
    const sxA = axR.px(aVal);
    const sxB = axR.px(bVal);
    if (tInterval > 0.01) {
      const curB = mix(sxA, sxB, ease(tInterval));
      g.line([sxA, rY, curB, rY], P.gold, 7.5, tInterval * 0.96, false, true, false, 14);
      drawGlowDot(g, sxA, rY, 6.5, P.gold, {a: tInterval, glow: 10});
      drawGlowDot(g, curB, rY, 6.5, P.gold, {a: tInterval, glow: 10});

      drawBrace(g, sxA, sxB, rY + 56, {dir: 'down', depth: 16, color: P.gold, st: 2.2, a: tInterval, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{[a,\\, b]}`, (sxA + sxB) * 0.5, rY + 106, 30, 'formula', {
        a: tInterval,
        glow: 8,
      });
    }

    // Backward golden preimage trace arcs from [a, b] back into Omega (routed cleanly outside [a, b])
    if (tPreArcs > 0.01) {
      const backA = tPreArcs * (1 - ease(clamp(tRecede * 1.4)));
      if (backA > 0.01) {
        drawCalloutArc(g, [sxA, rY - 8], [oCx + 122, oCy - 56], {
          bend: 0.16,
          color: P.gold,
          st: 2.2,
          a: backA * 0.82,
          t: tPreArcs,
          dashed: true,
          arrow: true,
          glow: 6,
        });
        drawCalloutArc(g, [sxB, rY + 8], [oCx + 122, oCy + 42], {
          bend: -0.34,
          color: P.gold,
          st: 2.2,
          a: backA * 0.82,
          t: tPreArcs,
          dashed: true,
          arrow: true,
          glow: 6,
        });
      }
    }

    // Direct continuous density curve rising over R as probabilities are recorded along the real line!
    if (tDirectPdf > 0.01) {
      const dProg = ease(tDirectPdf);
      const directPdf = (x: number) => 0.62 * normalPdf(x, 1.35, 0.82) + 0.38 * normalPdf(x, 2.75, 0.74);
      drawAreaUnder(g, axR, (x) => directPdf(x) * dProg, aVal, bVal, P.gold, {
        fillAlpha: 0.34,
        a: dProg,
        steps: 56,
      });
      drawCurve2D(g, axR, (x) => directPdf(x) * dProg, {
        color: P.cyan,
        st: 4.0,
        a: dProg,
        t: 1,
        glow: 12,
        steps: 96,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axR.px(1.35), axR.py(directPdf(1.35)) - 38, 30, 'formula', {
        a: ease(clamp((dProg - 0.4) / 0.6)),
        glow: 8,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s03: One Pound of Mass — Discrete Chunks Melting into Density (3897f)
  // -------------------------------------------------------------------------
  s03_pound_of_mass_spread: (g, b) => {
    const intro = b.intro(0.5);
    const tPound = onAt(b, 575, 60); // "one pound of probability mass" (575..734)
    const tDiscHdr = onAt(b, 798, 72); // "In the discrete world of Chapter Two" (798..876)
    const tPmfLbl = onAt(b, 1586, 84); // "probability mass function p sub X of x" (1586..1762)
    const tMelt = onAt(b, 2292, 260); // "melted and spread smoothly across the entire real axis" (2292..2514)
    const tProbeThick = onAt(b, 3194, 84); // "how thick is the mass resting over this neighborhood" (3194..3346)
    const tProbeThin = onAt(b, 3394, 84); // "how thin is it over that one" (3394..3476)

    const [h1Out, h2In] = phaseSwap(onAt(b, 2281, 84)); // "it is melted and spread smoothly" (2281..2408)
    const [h2Out, h3In] = phaseSwap(onAt(b, 3082, 84)); // "specify a density" (3082..3144)

    // Top Hero Header across 3 beats (y = 88)
    if (tDiscHdr > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\text{1 lb Mass (Discrete):}\\quad \\sum_{k=1}^{5} \\textcolor{${P.gold}}{p_X(k)} = 1`,
        960,
        88,
        38,
        'formula',
        {a: clamp(tDiscHdr * 1.4) * h1Out, write: tDiscHdr, glow: 8},
      );
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\text{Melt \\& Spread Along } \\mathbb{R} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{f_X(x)}`,
        960,
        88,
        38,
        'formula',
        {a: h2In * h2Out, glow: 10},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\text{Mass Density} \\quad\\Big(\\int \\textcolor{${P.cyan}}{f_X(x)}\\,dx = 1\\text{ lb}\\Big)`,
        960,
        88,
        36,
        'formula',
        {a: h3In, glow: 10},
      );
    }

    // Constant conserved mass badge (pure typographic anchor, zero box!)
    if (tPound > 0.01) {
      safeText(g, 'Total Mass = 1.00 lb', 1645, 166, 24, 'anchor', {
        color: P.gold,
        a: tPound * 0.94,
        weight: 700,
      });
      g.line([1520, 186, 1770, 186], P.gold, 2.0, tPound * 0.65, false, false, false, 6);
    }

    // Main physics coordinate stage
    const ax = createAxes2D({
      x0: 165,
      x1: 1755,
      y0: 660,
      y1: 235,
      xRange: [0, 6],
      yRange: [0, 0.52],
    });

    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [1, 2, 3, 4, 5],
      yTicks: [0.1, 0.2, 0.3, 0.4],
      gridAlpha: 0.10,
    });

    // Discrete weights at x = 1, 2, 3, 4, 5 (exact sum = 1.00 lb!)
    const weights: readonly [number, number][] = [
      [1, 0.12],
      [2, 0.32],
      [3, 0.24],
      [4, 0.22],
      [5, 0.10],
    ];

    // Exact area-preserving Gaussian mixture whose sigma expands from 0.13 -> 0.56 during melting!
    const sigma = mix(0.13, 0.56, ease(tMelt));
    const meltedPdf = (x: number): number => {
      let s = 0;
      for (const [k, w] of weights) {
        s += w * normalPdf(x, k, sigma);
      }
      return s;
    };

    // Discrete metallic chunks (drop in on exact spoken beats: x=1, x=2, and so on)
    const chunkStarts = [1148, 1302, 1422, 1456, 1490] as const;
    const chunkDurs = [72, 72, 66, 66, 66] as const;
    const chunkFade = 1 - ease(clamp(tMelt * 1.45));
    if (chunkFade > 0.008) {
      weights.forEach(([k, w], idx) => {
        const drop = onAt(b, chunkStarts[idx], chunkDurs[idx]);
        if (drop <= 0.01) return;
        const sx = ax.px(k);
        const hPx = (ax.y0 - ax.py(w * 1.25)) * mix(1.0, 0.45, ease(tMelt));
        const yDropOff = mix(-65, 0, drop);
        const wPx = mix(76, 130, ease(tMelt));
        drawMassChunk(g, sx, ax.y0 + yDropOff, wPx, hPx, k === 2 ? P.gold : P.cyan, {
          a: drop * chunkFade,
          glow: 10,
        });
        if (drop > 0.72) {
          const la = ease((drop - 0.72) / 0.28) * chunkFade;
          safeText(g, w.toFixed(2), sx, ax.y0 - hPx - 24, 22, 'number', {
            color: k === 2 ? P.gold : P.lightCyan,
            a: la,
            weight: 700,
          });
        }
      });
    }

    // PMF label before melting
    const pmfA = tPmfLbl * chunkFade;
    if (pmfA > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{p_X(x)} \\text{ (Discrete Chunks)}`, 960, 756, 30, 'formula', {
        a: pmfA,
        glow: 6,
      });
    }

    // Melted sculpted golden-cyan density profile (exact mass = 1.00 lb at every frame!)
    if (tMelt > 0.05) {
      const meltA = ease((tMelt - 0.05) / 0.45);
      // Scale slightly so peak sits majestically inside yRange [0, 0.52]
      const visScale = mix(0.44, 1.18, ease(tMelt));
      const visFn = (x: number) => Math.min(0.50, meltedPdf(x) * visScale);

      drawAreaUnder(g, ax, visFn, 0.08, 5.92, P.gold, {
        fill2: P.cyan,
        fillAlpha: 0.30,
        a: meltA,
        steps: 110,
      });
      drawCurve2D(g, ax, visFn, {
        color: P.cyan,
        st: 4.2,
        a: meltA,
        t: 1,
        glow: 12,
        steps: 120,
      });

      // Glowing physical wire/rod along x-axis whose brightness reflects local density thickness!
      const rodSegs = 48;
      for (let i = 0; i < rodSegs; i++) {
        const xA = mix(0.1, 5.9, i / rodSegs);
        const xB = mix(0.1, 5.9, (i + 1) / rodSegs);
        const dNorm = clamp(visFn((xA + xB) * 0.5) / 0.40);
        g.line(
          [ax.px(xA), ax.y0, ax.px(xB), ax.y0],
          dNorm > 0.55 ? P.gold : P.cyan,
          mix(2.5, 9.5, dNorm),
          meltA * mix(0.35, 0.95, dNorm),
          false,
          false,
          false,
          dNorm > 0.55 ? 10 : 4,
        );
      }

      // High-density vs low-density thickness comparison probes (staggered on "thick" 3194 & "thin" 3394)
      if (tProbeThick > 0.01) {
        const xDense = 2.15;
        const yDense = visFn(xDense);

        // Dense neighborhood (gold highlight)
        drawAreaUnder(g, ax, visFn, xDense - 0.25, xDense + 0.25, P.gold, {
          fillAlpha: 0.46,
          a: tProbeThick,
          steps: 16,
          lineColor: P.gold,
          st: 3.4,
          glow: 12,
        });
        drawBrace(g, ax.px(xDense - 0.25), ax.px(xDense + 0.25), ax.y0 + 56, {
          dir: 'down',
          depth: 15,
          color: P.gold,
          st: 2.2,
          a: tProbeThick,
        });
        safeText(g, 'Thick · More Likely', ax.px(xDense), ax.y0 + 102, 24, 'anchor', {
          color: P.gold,
          a: tProbeThick,
          weight: 700,
        });
        drawGlowDot(g, ax.px(xDense), ax.py(yDense), 6.5, P.gold, {a: tProbeThick, glow: 12});
      }

      if (tProbeThin > 0.01) {
        const xThin = 5.15;
        const yThin = visFn(xThin);

        // Thin neighborhood (lightCyan highlight)
        drawAreaUnder(g, ax, visFn, xThin - 0.25, xThin + 0.25, P.lightCyan, {
          fillAlpha: 0.42,
          a: tProbeThin,
          steps: 16,
          lineColor: P.lightCyan,
          st: 3.2,
          glow: 10,
        });
        drawBrace(g, ax.px(xThin - 0.25), ax.px(xThin + 0.25), ax.y0 + 56, {
          dir: 'down',
          depth: 15,
          color: P.lightCyan,
          st: 2.2,
          a: tProbeThin,
        });
        safeText(g, 'Thin · Less Likely', ax.px(xThin), ax.y0 + 102, 24, 'anchor', {
          color: P.lightCyan,
          a: tProbeThin,
          weight: 700,
        });
        drawGlowDot(g, ax.px(xThin), ax.py(yThin), 6.0, P.lightCyan, {a: tProbeThin, glow: 10});
      }
    }
  },

  // -------------------------------------------------------------------------
  // s04: Area Under the Density Curve & Syntactic Dictionary (3926f)
  // -------------------------------------------------------------------------
  s04_area_under_curve_def: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 628, 108); // "probability density function, or PDF" (628..762)
    const tCurveLbl = onAt(b, 820, 60); // "denoted f sub X of x" (796..901)
    const tBounds = onAt(b, 1078, 84); // "interval from a to b" (1078..1159)
    const tCurtain = onAt(b, 1414, 144); // "the area under the density curve sitting above that interval" (1414..1620)
    const tFormula = onAt(b, 1654, 140); // "written as the definite integral from a to b" (1654..1799)
    const tFlat = onAt(b, 2147, 96); // "flat and constant across the interval" (2147..2261)
    const tRiemann = onAt(b, 2562, 310); // "curves and varies ... calculus replaces base times height with an integral" (2562..2890)
    const tDict = onAt(b, 2950, 96); // "Compare this side by side with the discrete formula" (2950..3085)
    const tDictTitle = onAt(b, 3414, 72); // "the golden syntactic dictionary of Chapter Three" (3414..3565)
    const tDictSum = onAt(b, 3605, 66); // "discrete sums become integrals" (3605..3694)
    const tDictPdf = onAt(b, 3724, 72); // "probability mass functions become probability density functions" (3724..3913)

    const [stageOut, dictIn] = phaseSwap(tDict);
    const [f1Out, f2In] = phaseSwap(onAt(b, 2180, 84)); // "constant across the interval ... rectangle's base times its height" (2180..2446)
    const [f2Out, f3In] = phaseSwap(onAt(b, 2726, 84)); // "calculus replaces base times height with an integral" (2726..2890)

    // ---- PHASE 1 (0 .. 2993): Main Integral Stage (Curtain -> Flat Roof -> Riemann Strips) ----
    if (intro > 0.004 && stageOut > 0.004) {
      const a1 = intro * stageOut;

      // Top mutually-exclusive equations (y = 90)
      const [h0Out, h0In] = phaseSwap(tFormula);
      if (h0Out > 0.005 && f1Out > 0.005) {
        safeText(g, 'Probability Density Function', 960, 90, 34, 'anchor', {
          color: P.cyan,
          a: a1 * h0Out * f1Out,
          weight: 700,
        });
      }
      if (h0In > 0.005 && f1Out > 0.005) {
        g.tex(
          `\\mathbb{P}(\\textcolor{${P.gold}}{a \\le X \\le b}) = \\int_{\\textcolor{${P.gold}}{a}}^{\\textcolor{${P.gold}}{b}} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
          960,
          90,
          42,
          'formula',
          {a: a1 * h0In * f1Out, write: h0In, glow: 10},
        );
      }
      if (f2In > 0.005 && f2Out > 0.005) {
        g.tex(
          `\\text{Constant Density:}\\quad \\text{Area} = \\textcolor{${P.gold}}{(b - a)} \\times \\textcolor{${P.cyan}}{h}`,
          960,
          90,
          38,
          'formula',
          {a: a1 * f2In * f2Out, glow: 8},
        );
      }
      if (f3In > 0.005) {
        g.tex(
          `\\sum \\textcolor{${P.cyan}}{f_X(x_i)}\\,\\textcolor{${P.gold}}{\\Delta x} \\;\\longrightarrow\\; \\int_{a}^{b} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
          960,
          90,
          40,
          'formula',
          {a: a1 * f3In, glow: 10},
        );
      }

      const ax = createAxes2D({
        x0: 185,
        x1: 1735,
        y0: 660,
        y1: 225,
        xRange: [0, 6],
        yRange: [0, 0.44],
      });
      drawAxes2D(g, ax, {
        a: a1 * 0.9,
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: [0.1, 0.2, 0.3, 0.4],
        gridAlpha: 0.10,
      });

      const aX = 1.45;
      const bX = 4.15;

      // Interval [a, b] boundary markers & brace (on "interval from a to b")
      if (tBounds > 0.01) {
        g.line([ax.px(aX), ax.y0, ax.px(aX), ax.py(lecturePdf(aX))], P.gold, 3.0, a1 * tBounds, false, true, false, 8);
        g.line([ax.px(bX), ax.y0, ax.px(bX), ax.py(lecturePdf(bX))], P.gold, 3.0, a1 * tBounds, false, true, false, 8);

        // Curly brace below [a, b] (clear of x-ticks at y = 687)
        drawBrace(g, ax.px(aX), ax.px(bX), ax.y0 + 58, {
          dir: 'down',
          depth: 18,
          color: P.gold,
          st: 2.4,
          a: a1 * tBounds,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{[a,\\, b]}`, ax.px((aX + bX) * 0.5), ax.y0 + 114, 30, 'formula', {
          a: a1 * tBounds,
          glow: 8,
        });
      }

      // Glowing curtain under curve over [a, b] (on "area under the density curve")
      if (tCurtain > 0.01) {
        const xSweep = mix(aX, bX, ease(tCurtain));
        const flatDim = mix(1.0, 0.35, ease(tFlat) * (1 - ease(clamp(tRiemann * 2.5))));
        drawAreaUnder(g, ax, lecturePdf, aX, xSweep, P.gold, {
          fill2: P.cyan,
          fillAlpha: 0.30 * flatDim,
          a: a1 * tCurtain,
          steps: 72,
        });
      }

      // Flat-roof base x height overlay (f = 2147..2665)
      const flatEnv = tFlat * (1 - ease(clamp(tRiemann * 3.0)));
      if (flatEnv > 0.01) {
        const avgH = integrateFn(lecturePdf, aX, bX, 32) / (bX - aX);
        drawPolyStrip(g, ax, aX, bX, avgH, P.green, {
          fillAlpha: 0.24,
          a: a1 * flatEnv,
          lineColor: P.green,
          st: 2.8,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.green}}{h}`, ax.px(bX) + 34, ax.py(avgH * 0.5), 30, 'formula', {
          a: a1 * flatEnv,
          glow: 6,
        });
      }

      // Smoothly crossfaded Riemann strips (6 coarse -> 24 fine strips, zero integer popping)
      if (tRiemann > 0.01) {
        const stripFade = 1 - ease(clamp((tRiemann - 0.82) / 0.18)) * 0.45;
        const baseA = a1 * ease(clamp(tRiemann * 2.5)) * stripFade;
        const [coarseA, fineA] = crossfade(ease(clamp((tRiemann - 0.18) / 0.64)));
        for (const [nStrips, layerA, fillA, stW] of [
          [6, coarseA, 0.24, 2.0],
          [24, fineA, 0.15, 1.1],
        ] as const) {
          if (layerA <= 0.01) continue;
          const dx = (bX - aX) / nStrips;
          for (let i = 0; i < nStrips; i++) {
            const x0 = aX + i * dx;
            const x1 = x0 + dx;
            const midH = lecturePdf((x0 + x1) * 0.5);
            drawPolyStrip(g, ax, x0, x1, midH, P.cyan, {
              fillAlpha: fillA,
              a: baseA * layerA,
              lineColor: P.gold,
              st: stW,
              glow: 4,
            });
          }
        }
      }

      // Main smooth PDF curve drawn cleanly over fills
      if (tCurve > 0.01) {
        drawCurve2D(g, ax, lecturePdf, {
          color: P.cyan,
          st: 4.2,
          a: a1 * tCurve,
          t: clamp(tCurve * 1.25),
          glow: 12,
          steps: 110,
        });
      }
      if (tCurveLbl > 0.01) {
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(2.05), ax.py(lecturePdf(2.05)) - 38, 32, 'formula', {
          a: a1 * tCurveLbl,
          glow: 8,
        });
      }
    }

    // ---- PHASE 2 (2950 .. 3926): Golden Syntactic Dictionary (Discrete <-> Continuous) ----
    if (dictIn > 0.004) {
      if (tDictTitle > 0.01) {
        safeText(g, 'The Syntactic Dictionary', 960, 88, 36, 'anchor', {
          color: P.gold,
          a: dictIn * tDictTitle,
          weight: 700,
        });
      }

      // Left Panel: Discrete Chapter 2
      const axL = createAxes2D({
        x0: 135,
        x1: 775,
        y0: 515,
        y1: 255,
        xRange: [0, 6],
        yRange: [0, 0.36],
      });
      safeText(g, 'Discrete  ·  Chapter 2', 455, 198, 26, 'anchor', {
        color: P.lightCyan,
        a: dictIn,
        weight: 700,
      });
      drawAxes2D(g, axL, {a: dictIn * 0.85, xTicks: [1, 2, 3, 4, 5], yTicks: [], gridAlpha: 0.08});
      const discVals = [
        [1, 0.12],
        [2, 0.28],
        [3, 0.26],
        [4, 0.22],
        [5, 0.12],
      ] as const;
      discVals.forEach(([k, p]) => {
        const inAB = k >= 2 && k <= 4;
        const col = inAB ? P.gold : P.lightCyan;
        g.line([axL.px(k), axL.y0, axL.px(k), axL.py(p)], col, inAB ? 4.4 : 2.6, dictIn * (inAB ? 0.96 : 0.55), false, true, false, inAB ? 10 : 4);
        drawGlowDot(g, axL.px(k), axL.py(p), inAB ? 7.5 : 5.0, col, {a: dictIn, glow: inAB ? 12 : 4});
      });
      g.tex(
        `\\mathbb{P}(a \\le X \\le b) = \\sum_{a \\le x \\le b} \\textcolor{${P.lightCyan}}{p_X(x)}`,
        455,
        645,
        32,
        'formula',
        {a: dictIn, glow: 8},
      );

      // Right Panel: Continuous Chapter 3
      const axR = createAxes2D({
        x0: 1145,
        x1: 1785,
        y0: 515,
        y1: 255,
        xRange: [0, 6],
        yRange: [0, 0.42],
      });
      safeText(g, 'Continuous  ·  Chapter 3', 1465, 198, 26, 'anchor', {
        color: P.cyan,
        a: dictIn,
        weight: 700,
      });
      drawAxes2D(g, axR, {a: dictIn * 0.85, xTicks: [1, 2, 3, 4, 5], yTicks: [], gridAlpha: 0.08});
      drawAreaUnder(g, axR, lecturePdf, 1.5, 4.2, P.gold, {fillAlpha: 0.32, a: dictIn, steps: 56});
      drawCurve2D(g, axR, lecturePdf, {color: P.cyan, st: 3.8, a: dictIn, glow: 10});
      g.tex(
        `\\mathbb{P}(a \\le X \\le b) = \\int_{a}^{b} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1465,
        645,
        32,
        'formula',
        {a: dictIn, glow: 8},
      );

      // Center Calligraphic Translation Bridge (staggered on exact spoken dictionary pairs)
      if (tDictSum > 0.01) {
        g.tex(`\\textcolor{${P.lightCyan}}{\\sum} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{\\int}`, 960, 345, 44, 'formula', {
          a: dictIn * tDictSum,
          glow: 10,
        });
      }
      if (tDictPdf > 0.01) {
        g.tex(`\\textcolor{${P.lightCyan}}{p_X(x)} \\;\\longleftrightarrow\\; \\textcolor{${P.cyan}}{f_X(x)}`, 960, 465, 32, 'formula', {
          a: dictIn * tDictPdf,
          glow: 8,
        });
        g.tex(
          `\\text{Sums} \\;\\longleftrightarrow\\; \\text{Integrals} \\qquad\\cdot\\qquad \\text{Mass} \\;\\longleftrightarrow\\; \\text{Density}`,
          960,
          772,
          28,
          'formula',
          {color: P.gold, a: dictIn * tDictPdf, glow: 8},
        );
      }
    }
  },

  // -------------------------------------------------------------------------
  // s05: Zero Point Probability & Strict vs Weak Inequalities (4052f)
  // -------------------------------------------------------------------------
  s05_zero_point_probability: (g, b) => {
    const intro = b.intro(0.5);
    const tPinch = onAt(b, 1049, 210); // "degenerate interval whose left and right endpoints coincide at a" (1049..1255)
    const tWidthZero = onAt(b, 2075, 72); // "zero width and therefore zero area" (2075..2208)
    const tPayoff1 = onAt(b, 2850, 78); // "curve height f sub X of a" (2850..2953)
    const tPayoff1Eq = onAt(b, 2982, 66); // "emphatically not the probability of the point a" (2982..3168)
    const p1Out = offAt(b, 3223, 60); // "Second" (3223) — clears Payoff 1 cleanly before interval reopens
    const tReopen = onAt(b, 3263, 150); // "including or excluding either endpoint of an interval" (3263..3418)
    const tPayoff2Eq = onAt(b, 3707, 84); // "less than versus less than or equal to" (3707..3820)

    const [h1Out, h2In] = phaseSwap(onAt(b, 1469, 84)); // "the integral from a to a of f sub X of x dx" (1469..1700)
    const [h2Out, h3In] = phaseSwap(onAt(b, 3539, 84)); // "strict inequalities and weak inequalities" (3539..3667)

    // Top Hero Equation across 3 clean stages (y = 88)
    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\mathbb{P}(a \\le X \\le b) = \\int_{a}^{b} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        88,
        40,
        'formula',
        {a: intro * h1Out, write: intro, glow: 8},
      );
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\mathbb{P}(X = a) = \\int_{a}^{a} \\textcolor{${P.cyan}}{f_X(x)}\\,dx = \\textcolor{${P.coral}}{0}`,
        960,
        88,
        42,
        'formula',
        {a: h2In * h2Out, glow: 10},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\mathbb{P}(a < X < b) = \\mathbb{P}(a \\le X \\le b) = \\int_{a}^{b} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        88,
        36,
        'formula',
        {a: h3In, glow: 10},
      );
    }

    const ax = createAxes2D({
      x0: 185,
      x1: 1735,
      y0: 635,
      y1: 225,
      xRange: [0, 6],
      yRange: [0, 0.44],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3, 0.4],
      gridAlpha: 0.10,
    });

    // Dynamic interval endpoints: pinch [1.65, 3.85] -> [2.75, 2.75], then reopen to [1.65, 3.85] on payoff 2
    const xCenter = 2.75;
    const halfSpan = mix(1.10, 0.0, ease(tPinch)) + mix(0.0, 1.10, ease(tReopen));
    const xL = xCenter - halfSpan;
    const xR = xCenter + halfSpan;
    const areaVal = integrateFn(lecturePdf, xL, xR, 40);

    // Shaded area smoothly collapses to zero width (dual-layer crossfade gold -> green, zero ternary snap!)
    const [aGoldRe, aGreenRe] = crossfade(tReopen);
    if (halfSpan > 0.015) {
      if (aGoldRe > 0.01) {
        drawAreaUnder(g, ax, lecturePdf, xL, xR, P.gold, {
          fill2: P.cyan,
          fillAlpha: 0.30,
          a: intro * aGoldRe,
          steps: 64,
        });
      }
      if (aGreenRe > 0.01) {
        drawAreaUnder(g, ax, lecturePdf, xL, xR, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.30,
          a: intro * aGreenRe,
          steps: 64,
        });
      }
    }

    // Main PDF curve
    drawCurve2D(g, ax, lecturePdf, {
      color: P.cyan,
      st: 4.2,
      a: intro,
      t: 1,
      glow: 12,
      steps: 110,
    });

    // Pinched razor vertical beam at x = a (glows brightly in coral when width hits 0!)
    const beamFadeOut = 1 - ease(clamp(tReopen * 2.2));
    const beamA = ease(clamp((tPinch - 0.72) / 0.28)) * beamFadeOut;
    const sxC = ax.px(xCenter);
    const syC = ax.py(lecturePdf(xCenter));
    if (beamA > 0.01) {
      g.line([sxC, ax.y0, sxC, syC], P.coral, 3.6, beamA, false, true, false, 14);
      drawGlowDot(g, sxC, syC, 7.5, P.gold, {a: beamA, glow: 14, main: true});
      drawGlowDot(g, sxC, ax.y0, 6.0, P.coral, {a: beamA, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{x = a}`, sxC, ax.y0 + 62, 26, 'formula', {a: beamA, glow: 6});
    }
    const widthZeroA = tWidthZero * beamFadeOut;
    if (widthZeroA > 0.01) {
      safeText(g, 'Width = 0  →  Area = 0', sxC + 215, (ax.y0 + syC) * 0.5 + 16, 24, 'anchor', {
        color: P.coral,
        a: widthZeroA,
        weight: 700,
      });
    }

    // Endpoints vertical bars when interval is open (initial & reopened, smooth crossfade)
    if (halfSpan > 0.04) {
      const edgeA = ease(clamp(halfSpan / 0.25));
      const sxL = ax.px(xL);
      const sxR = ax.px(xR);
      if (aGoldRe > 0.01) {
        g.line([sxL, ax.y0, sxL, ax.py(lecturePdf(xL))], P.gold, 2.8, edgeA * aGoldRe, false, true, false, 8);
        g.line([sxR, ax.y0, sxR, ax.py(lecturePdf(xR))], P.gold, 2.8, edgeA * aGoldRe, false, true, false, 8);
      }
      if (aGreenRe > 0.01) {
        g.line([sxL, ax.y0, sxL, ax.py(lecturePdf(xL))], P.coral, 2.8, edgeA * aGreenRe, false, true, true, 8);
        g.line([sxR, ax.y0, sxR, ax.py(lecturePdf(xR))], P.coral, 2.8, edgeA * aGreenRe, false, true, true, 8);
      }

      // Reopened endpoint circles highlighting zero-area boundary points
      if (tReopen > 0.5) {
        const epA = ease((tReopen - 0.5) / 0.5);
        g.dot(sxL, ax.y0, 8.5, P.bg, epA);
        drawRing(g, sxL, ax.y0, 8.5, P.coral, {st: 2.8, a: epA, glow: 8});
        drawGlowDot(g, sxR, ax.y0, 8.0, P.green, {a: epA, glow: 10});
        g.tex(`\\textcolor{${P.coral}}{a}`, sxL, ax.y0 + 62, 26, 'formula', {a: epA});
        g.tex(`\\textcolor{${P.green}}{b}`, sxR, ax.y0 + 62, 26, 'formula', {a: epA});
      }
    }

    // Live Area readout in upper right (strictly mutually exclusive phaseSwap into & out of zero)
    const zeroBlend = ease(clamp((0.24 - halfSpan) / 0.22));
    const [aNorm, aZero] = phaseSwap(zeroBlend);
    if (aNorm > 0.01) {
      if (aGoldRe > 0.01) {
        safeText(g, `Area = ${areaVal.toFixed(3)}`, 1510, 250, 28, 'number', {
          color: P.gold,
          a: intro * aNorm * aGoldRe,
          weight: 700,
        });
      }
      if (aGreenRe > 0.01) {
        safeText(g, `Area = ${areaVal.toFixed(3)}`, 1510, 250, 28, 'number', {
          color: P.green,
          a: intro * aNorm * aGreenRe,
          weight: 700,
        });
      }
    }
    if (aZero > 0.01) {
      safeText(g, 'Area = 0.000', 1510, 250, 30, 'number', {
        color: P.coral,
        a: intro * aZero,
        weight: 700,
      });
    }

    // Payoff 1 (2850..3283): Horizontal probe showing f_X(a) > 0 != P(X=a) = 0
    if (tPayoff1 > 0.01 && p1Out > 0.005) {
      const pa = tPayoff1 * p1Out;
      g.line([ax.x0, syC, sxC, syC], P.gold, 2.2, pa * 0.9, false, false, true, 8);
      drawGlowDot(g, ax.x0, syC, 6.0, P.gold, {a: pa, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{f_X(a) > 0}`, ax.x0 + 135, syC - 28, 26, 'formula', {a: pa, glow: 8});
    }
    if (tPayoff1Eq > 0.01 && p1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_X(a)} \\;\\neq\\; \\textcolor{${P.coral}}{\\mathbb{P}(X = a) = 0}`,
        960,
        772,
        36,
        'formula',
        {a: tPayoff1Eq * p1Out, glow: 10},
      );
    }

    // Payoff 2 (3707..4052): Strict vs Weak inequalities identical!
    if (tPayoff2Eq > 0.005) {
      g.tex(
        `\\mathbb{P}(a < X < b) = \\mathbb{P}(a \\le X < b) = \\mathbb{P}(a < X \\le b) = \\mathbb{P}(a \\le X \\le b)`,
        960,
        772,
        28,
        'formula',
        {color: P.green, a: tPayoff2Eq, glow: 8},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s06: Two Axioms of a Valid PDF (4071f)
  // -------------------------------------------------------------------------
  s06_two_pdf_axioms: (g, b) => {
    const intro = b.intro(0.5);
    const tAx1 = onAt(b, 1132, 84); // "First, non-negativity" (1132..1219)
    const tDip = onAt(b, 1736, 96); // "ever dipped below the horizontal axis" (1736..1854)
    const tDipWarn = onAt(b, 1933, 72); // "integrating over that interval would yield a negative probability" (1933..2122)
    const tLift = onAt(b, 2240, 108); // resolves illegal dip back to valid non-negativity before "Second" (2360)
    const tAx2 = onAt(b, 2360, 84); // "Second, total normalization" (2360..2464)
    const tProbOne = onAt(b, 2682, 84); // "between minus infinity and plus infinity ... probability must equal one" (2682..2989)
    const tSweep = onAt(b, 3190, 400); // "improper integral from minus infinity to plus infinity ... equal exactly one" (3190..3608)

    const [badOut, goodIn] = phaseSwap(onAt(b, 2240, 96)); // swaps "Illegal!" -> "Non-Negative" on lift

    // Top Stage Title (y = 82)
    safeText(g, 'Two Axioms of a Valid PDF', 960, 82, 36, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // Subtle central divider between Twin Stages
    g.line([960, 160, 960, 820], P.axis, 1.4, intro * 0.42, false, false, true);

    // =========================================================================
    // LEFT STAGE: Axiom 1 — Non-Negativity f_X(x) >= 0
    // =========================================================================
    const axL = createAxes2D({
      x0: 115,
      x1: 875,
      y0: 660,
      y1: 275,
      xRange: [-0.5, 5.5],
      yRange: [-0.22, 0.50],
    });

    const aL = intro * mix(0.45, 1.0, tAx1);
    if (tAx1 > 0.01) {
      g.tex(`\\text{Axiom 1:}\\quad \\textcolor{${P.green}}{f_X(x) \\ge 0} \\quad \\forall\\, x`, 495, 178, 32, 'formula', {
        a: tAx1,
        glow: 8,
      });
    }

    // Draw axes with x-axis at mathematical y = 0 so negative space is unmistakable!
    const yZeroL = axL.py(0);
    g.line([axL.x0, yZeroL, axL.x1 + 14, yZeroL], P.gloss, 2.4, aL * 0.9, true, true);
    g.line([axL.x0, axL.y0, axL.x0, axL.y1 - 14], P.gloss, 2.4, aL * 0.9, true, true);
    safeText(g, '0', axL.x0 - 20, yZeroL, 21, 'number', {color: P.gloss, a: aL * 0.88, align: 'right'});

    // Curve starts positive, dips illegally below 0 on tDip ("dipped below the horizontal axis"), then lifts back on tLift!
    const dipAmp = 0.14 - 0.32 * ease(tDip) + 0.32 * ease(tLift);
    const ax1Fn = (x: number): number => {
      const base = 0.36 * Math.exp(-Math.pow((x - 1.15) / 0.72, 2)) + 0.24 * Math.exp(-Math.pow((x - 4.35) / 0.75, 2));
      const lobe = dipAmp * Math.exp(-Math.pow((x - 2.8) / 0.52, 2));
      return base + lobe;
    };

    // Coral illegal negative pocket fill below y = 0
    const negMask = 1 - ease(clamp(tLift * 1.45));
    if (tDipWarn > 0.01 && negMask > 0.01) {
      drawAreaUnder(g, axL, (x) => Math.min(0, ax1Fn(x)), 2.15, 3.45, P.coral, {
        yRef: 0,
        fillAlpha: 0.44,
        a: tDipWarn * negMask,
        steps: 36,
      });
      drawCross(g, axL.px(2.8), axL.py(-0.085), 14, P.coral, {st: 3.4, a: tDipWarn * negMask, glow: 10});
    }

    // Positive safe emerald fill once lifted
    if (tLift > 0.45) {
      const safeA = ease((tLift - 0.45) / 0.55);
      drawAreaUnder(g, axL, (x) => Math.max(0, ax1Fn(x)), -0.35, 5.35, P.green, {
        yRef: 0,
        fillAlpha: 0.22,
        a: safeA,
        steps: 72,
      });
    }

    // Smooth dual-layer crossfade of curve color (cyan -> coral warning -> emerald valid)
    const [colBad, colGood] = crossfade(tLift);
    const [colCyan0, colCoral0] = crossfade(tDipWarn);
    if (colBad * colCyan0 > 0.01) {
      drawCurve2D(g, axL, ax1Fn, {
        color: P.cyan,
        st: 4.0,
        a: aL * colBad * colCyan0,
        t: 1,
        glow: 10,
      });
    }
    if (colBad * colCoral0 > 0.01) {
      drawCurve2D(g, axL, ax1Fn, {
        color: P.coral,
        st: 4.0,
        a: aL * colBad * colCoral0,
        t: 1,
        glow: 10,
      });
    }
    if (colGood > 0.01) {
      drawCurve2D(g, axL, ax1Fn, {
        color: P.green,
        st: 4.0,
        a: aL * colGood,
        glow: 10,
      });
    }

    // Left bottom verdict (strict phaseSwap -> zero overlap)
    if (tDipWarn > 0.01 && badOut > 0.005) {
      g.tex(`\\int_{I} f_X(x)\\,dx < 0 \\quad (\\text{Illegal!})`, 495, 762, 28, 'formula', {
        color: P.coral,
        a: tDipWarn * badOut,
        glow: 8,
      });
    }
    if (goodIn > 0.005) {
      g.tex(`\\textcolor{${P.green}}{f_X(x) \\ge 0} \\quad (\\text{Non-Negative})`, 495, 762, 28, 'formula', {
        a: goodIn,
        glow: 8,
      });
    }

    // =========================================================================
    // RIGHT STAGE: Axiom 2 — Total Normalization Integral = 1
    // =========================================================================
    const axR = createAxes2D({
      x0: 1055,
      x1: 1815,
      y0: 660,
      y1: 275,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.44],
    });
    const aR = intro * mix(0.22, 1.0, ease(tAx2));
    if (tAx2 > 0.01) {
      g.tex(
        `\\text{Axiom 2:}\\quad \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,dx = \\textcolor{${P.gold}}{1}`,
        1435,
        178,
        32,
        'formula',
        {a: tAx2, glow: 8},
      );
    }

    drawAxes2D(g, axR, {
      a: aR * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [],
      gridAlpha: 0.09,
    });
    g.tex(`-\\infty`, axR.x0 + 26, axR.y0 + 58, 22, 'formula', {color: P.gloss, a: aR * 0.85});
    g.tex(`+\\infty`, axR.x1 - 24, axR.y0 + 58, 22, 'formula', {color: P.gloss, a: aR * 0.85});

    // Symmetric outward integral sweep converging to exact Area = 1.000
    const sweepHalf = mix(0.0, 3.48, ease(tSweep));
    if (sweepHalf > 0.02) {
      drawAreaUnder(g, axR, axiomNormPdf, -sweepHalf, sweepHalf, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.34,
        a: aR,
        steps: 80,
      });
    }
    if (tAx2 > 0.01) {
      drawCurve2D(g, axR, axiomNormPdf, {
        color: P.cyan,
        st: 4.0,
        a: tAx2,
        t: clamp(tAx2 * 1.3),
        glow: 12,
        steps: 100,
      });
    }

    // Live converging area readout
    if (tSweep > 0.02) {
      const areaNow = Math.min(1.0, integrateFn(axiomNormPdf, -sweepHalf, sweepHalf, 48) / 0.9985);
      const settled = tSweep > 0.96;
      safeText(g, `Total Area = ${settled ? '1.000' : areaNow.toFixed(3)}`, 1435, 296, 28, 'number', {
        color: settled ? P.gold : P.lightCyan,
        a: aR * ease(clamp(tSweep * 3)),
        weight: 700,
      });
    }

    if (tProbOne > 0.01) {
      g.tex(`\\mathbb{P}(-\\infty < X < \\infty) = \\textcolor{${P.gold}}{1}`, 1435, 762, 28, 'formula', {
        a: tProbOne,
        glow: 8,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s07: Delta-Strip Magnification & Probability Per Unit Length (3997f)
  // -------------------------------------------------------------------------
  s07_delta_strip_and_units: (g, b) => {
    const intro = b.intro(0.5);
    const tZoom = onAt(b, 728, 108); // "zoom in on a tiny interval from x to x plus delta" (728..935)
    const tEq1 = onAt(b, 1171, 96); // "exact probability that X lands inside that narrow window equals the integral..." (1152..1603)
    const tRect = onAt(b, 2059, 84); // "slender rectangle" (2059..2120)
    const tRectH = onAt(b, 2222, 66); // "height f sub X of x" (2222..2300)
    const tApprox = onAt(b, 2747, 78); // "approximately f sub X of x times delta" (2747..2912)
    const tDiv = onAt(b, 3350, 84); // "probability per unit length" (3350..3467)

    const [h1Out, h2In] = phaseSwap(onAt(b, 2407, 96)); // "approximation: the probability that X lies between x and x plus delta" (2407..2712)
    const [h2Out, h3In] = phaseSwap(onAt(b, 2970, 84)); // "divide both sides by delta" (2970..3038)

    // Top Hero Equation across 3 clean phases (y = 86)
    if (tEq1 > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\mathbb{P}(x \\le X \\le x + \\textcolor{${P.gold}}{\\delta}) = \\int_{x}^{x+\\delta} \\textcolor{${P.cyan}}{f_X(t)}\\,dt`,
        960,
        86,
        38,
        'formula',
        {a: clamp(tEq1 * 1.4) * h1Out, write: tEq1, glow: 8},
      );
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\mathbb{P}(x \\le X \\le x + \\textcolor{${P.gold}}{\\delta}) \\;\\approx\\; \\textcolor{${P.cyan}}{f_X(x)} \\cdot \\textcolor{${P.gold}}{\\delta}`,
        960,
        86,
        42,
        'formula',
        {a: h2In * h2Out, glow: 10},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} \\;\\approx\\; \\frac{\\mathbb{P}(x \\le X \\le x + \\delta)}{\\textcolor{${P.gold}}{\\delta}}`,
        960,
        86,
        42,
        'formula',
        {a: h3In, glow: 12},
      );
    }

    // ---- LEFT MACRO STAGE: Full PDF with Narrow Delta-Strip [x, x + delta] ----
    const ax = createAxes2D({
      x0: 115,
      x1: 925,
      y0: 660,
      y1: 230,
      xRange: [0, 6],
      yRange: [0, 0.44],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3, 0.4],
      gridAlpha: 0.10,
    });

    const x0 = 2.25;
    const delta = 0.26;
    const x1 = x0 + delta;
    const yMid = lecturePdf((x0 + x1) * 0.5);

    // Highlighted narrow delta sliver under curve (reveals on "zoom in on a tiny interval from x to x plus delta")
    if (tZoom > 0.01) {
      drawAreaUnder(g, ax, lecturePdf, x0, x1, P.gold, {
        fillAlpha: 0.46,
        a: tZoom,
        steps: 18,
        lineColor: P.gold,
        st: 3.0,
        glow: 12,
      });
      g.line([ax.px(x0), ax.y0, ax.px(x0), ax.py(lecturePdf(x0))], P.gold, 2.2, tZoom, false, true);
      g.line([ax.px(x1), ax.y0, ax.px(x1), ax.py(lecturePdf(x1))], P.gold, 2.2, tZoom, false, true);
    }

    drawCurve2D(g, ax, lecturePdf, {
      color: P.cyan,
      st: 4.0,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 100,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(1.08), ax.py(lecturePdf(1.65)) - 54, 28, 'formula', {
      a: intro,
      glow: 6,
    });

    // Small brace beneath [x, x+delta] on macro axis
    if (tZoom > 0.01) {
      drawBrace(g, ax.px(x0), ax.px(x1), ax.y0 + 54, {dir: 'down', depth: 14, color: P.gold, st: 2.0, a: tZoom});
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, ax.px((x0 + x1) * 0.5), ax.y0 + 96, 26, 'formula', {a: tZoom, glow: 6});
    }

    // ---- RIGHT MAGNIFIED OPTICAL LENS (Zero Box Slop — Pure Circular Loupe) ----
    const ringX = ax.px((x0 + x1) * 0.5);
    const ringY = ax.py(yMid * 0.72);
    const lCx = 1435;
    const lCy = 468;
    const lR = 264; // bottom = 732 << 860

    if (tZoom > 0.01) {
      drawRing(g, ringX, ringY, 44, P.gold, {st: 2.6, a: tZoom * 0.92, glow: 10});

      // Projection rays from inspection ring to optical lens rim
      g.line([ringX + 32, ringY - 30, lCx - lR * 0.76, lCy - lR * 0.64], P.gold, 1.6, tZoom * 0.45, false, false, true);
      g.line([ringX + 32, ringY + 30, lCx - lR * 0.76, lCy + lR * 0.64], P.gold, 1.6, tZoom * 0.45, false, false, true);

      // Velvet interior disc + luminous golden rim
      const disc = circlePts(lCx, lCy, lR, 64);
      g.poly(disc, {fill: P.bg, fillAlpha: 0.96, a: tZoom, st: 0, main: false});
      g.poly(disc, {fill: P.cyan, fillAlpha: 0.04, a: tZoom, st: 0, main: false});
      drawRing(g, lCx, lCy, lR, P.gold, {st: 3.4, a: tZoom * 0.96, glow: 12, segs: 64, main: true});

      // Magnified local sliver geometry inside lens
      const baseY = lCy + 148;
      const sxLeft = lCx - 66;
      const sxRight = lCx + 66;
      const topLeftY = lCy - 122;
      const topRightY = lCy - 104; // gentle curve slope across tiny delta

      // Magnified x-axis line inside lens
      g.line([lCx - 208, baseY, lCx + 208, baseY], P.gloss, 2.2, tZoom * 0.85, true, false);

      // Shaded true curved sliver polygon (g.poly)
      const sliverPts: Point[] = [
        [sxLeft, baseY],
        [sxLeft, topLeftY],
        [lCx, (topLeftY + topRightY) * 0.5 - 4],
        [sxRight, topRightY],
        [sxRight, baseY],
      ];
      g.poly(sliverPts, {
        fill: P.gold,
        fill2: P.cyan,
        fillAlpha: 0.34,
        line: P.gold,
        st: 2.6,
        a: tZoom,
        glow: 10,
        main: true,
      });

      // Magnified smooth curve passing across the lens
      g.bezier(
        [lCx - 210, topLeftY - 30],
        [sxLeft - 20, topLeftY - 8],
        [sxRight + 20, topRightY + 12],
        [lCx + 210, topRightY + 56],
        P.cyan,
        {st: 4.2, a: tZoom, glow: 12},
      );

      // Dashed flat-top rectangle approximation line at height f_X(x)
      if (tRect > 0.01) {
        g.line([sxLeft, topLeftY, sxRight, topLeftY], P.green, 3.0, tRect * 0.95, false, true, true, 10);
      }
      // Height dimension marker on the right side of the sliver (on "height f sub X of x")
      if (tRectH > 0.01) {
        const dimX = sxRight + 32;
        g.line([dimX, baseY, dimX, topLeftY], P.cyan, 2.4, tRectH * 0.9, true, false, false, 8);
        g.line([dimX - 7, baseY, dimX + 7, baseY], P.cyan, 2.0, tRectH * 0.85);
        g.line([dimX - 7, topLeftY, dimX + 7, topLeftY], P.cyan, 2.0, tRectH * 0.85);
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, dimX + 58, (baseY + topLeftY) * 0.5, 28, 'formula', {
          a: tRectH,
          glow: 8,
        });
      }

      // Curly brace for tiny base width delta inside lens
      drawBrace(g, sxLeft, sxRight, baseY + 14, {
        dir: 'down',
        depth: 16,
        color: P.gold,
        st: 2.4,
        a: tZoom,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, lCx, baseY + 58, 28, 'formula', {a: tZoom, glow: 8});

      // Clean x and x+delta markers outside the brace
      g.tex(`x`, sxLeft - 24, baseY + 28, 22, 'formula', {color: P.gloss, a: tZoom * 0.9});
      g.tex(`x+\\delta`, sxRight + 42, baseY + 28, 22, 'formula', {color: P.gloss, a: tZoom * 0.9});

      // Inside-sliver area formula on tApprox
      if (tApprox > 0.01) {
        g.tex(`f_X(x)\\,\\delta`, lCx, (baseY + topLeftY) * 0.5 + 14, 24, 'formula', {
          color: P.white,
          a: tApprox,
          glow: 8,
        });
      }
    }

    // Bottom semantic takeaway: Probability per Unit Length
    if (tDiv > 0.01) {
      safeText(g, 'Probability per Unit Length  ·  Local Rate', 960, 796, 28, 'anchor', {
        color: P.green,
        a: tDiv,
        weight: 700,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s08: 300gsm Archival Cotton-Paper Plate #1 — Density > 1 & Unions (4035f)
  // ALL animations settle completely by f = 2740 (< Math.floor(4131 * 0.67) = 2767)
  // guaranteeing EXACT 60-frame static-shimmer = 0 across 0.70..0.90 & tail!
  // -------------------------------------------------------------------------
  s08_pdf_above_one_plate: (g, b) => {
    const intro = b.intro(0.5); // settles at f = 30
    if (intro <= 0.004) return;

    const tAxioms = onAt(b, 42, 48); // archival recap header; settles at f = 90
    const tUnif = onAt(b, 1632, 96); // "Take a flat density compressed onto the interval from zero to one half" (1632..1843); settles f = 1728
    const tUnifArea = onAt(b, 1890, 72); // "its width is one half, so its height must equal two" (1890..2041); settles f = 1962
    const tSpike = onAt(b, 2086, 108); // "Or take one over two times square root of x on zero to one" (2086..2302); settles f = 2194
    const tSpikeInt = onAt(b, 2461, 72); // "integrates cleanly to exactly one" (2461..2584); settles f = 2533
    const tUnion = onAt(b, 2644, 96); // "Second, how do we compute the probability of more general nice sets B" (2644..2981); settles f = 2740 < 2767!

    // 300gsm Archival Cotton-Paper Sheet (strictly inside y <= 856 -> subtitle zone spotless)
    const px = 112;
    const py = 64;
    const pw = 1696;
    const ph = 792;
    g.paper([px, py, pw, ph], intro, 41);

    // Header & double booktabs top rule
    safeText(g, 'Archival Plate  ·  PDF Laws & Densities > 1', px + 50, py + 48, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 8', px + pw - 50, py + 48, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.88,
      align: 'right',
    });
    g.booktabsRule(px + 46, px + pw - 46, py + 78, INK.carbon, {a: intro * 0.92, double: true, seed: 11});

    // =========================================================================
    // TOP BAND: Two PDF Axioms (settles by f = 90)
    // =========================================================================
    if (tAxioms > 0.01) {
      g.watercolor([px + 54, py + 94, pw - 108, 92], INK.prussianWash, {a: tAxioms * 0.14, seed: 23});
      g.tex(
        `\\text{(I)}\\;\\; \\textcolor{${INK.emerald}}{f_X(x) \\ge 0} \\quad \\forall\\, x \\in \\mathbb{R}`,
        px + 455,
        py + 140,
        34,
        'formula',
        {color: INK.carbon, a: clamp(tAxioms * 1.3), write: tAxioms, ink: 'fountain'},
      );
      g.tex(
        `\\text{(II)}\\;\\; \\int_{-\\infty}^{\\infty} \\textcolor{${INK.prussian}}{f_X(x)}\\,dx = \\textcolor{${INK.ochre}}{1}`,
        px + 1245,
        py + 140,
        34,
        'formula',
        {color: INK.carbon, a: clamp(tAxioms * 1.3), write: tAxioms, ink: 'fountain'},
      );
      g.booktabsRule(px + 48, px + pw - 48, py + 200, INK.faintRule, {a: tAxioms * 0.72, double: false, seed: 17});
    }

    // =========================================================================
    // MIDDLE-LEFT PANEL: Uniform[0, 0.5] Height = 2 > 1, Area = 1 (settles f = 1962)
    // =========================================================================
    if (tUnif > 0.01) {
      safeText(g, '(1) Density Can Exceed 1', px + 54, py + 236, 23, 'gloss', {
        color: INK.vermilion,
        a: tUnif,
        align: 'left',
        weight: 700,
      });

      const axU = createAxes2D({
        x0: px + 96,
        x1: px + 404,
        y0: py + 458,
        y1: py + 278,
        xRange: [-0.15, 1.15],
        yRange: [0, 2.35],
      });

      // Soft watercolor column over [0, 0.5] up to height 2
      const uH = mix(0, 2.0, ease(tUnif));
      const uTopY = axU.py(uH);
      g.watercolor([axU.px(0), uTopY, axU.px(0.5) - axU.px(0), axU.y0 - uTopY], INK.vermilionWash, {
        a: tUnif * 0.42,
        seed: 31,
      });

      // Hand-inked axes & reference dashed line at y = 1
      g.inkLine([axU.x0 - 8, axU.y0, axU.x1 + 10, axU.y0], INK.carbon, {st: 2.0, a: tUnif * 0.9, arrow: true, wobble: 0.35, seed: 41});
      g.inkLine([axU.px(0), axU.y0 + 4, axU.px(0), axU.y1 - 8], INK.carbon, {st: 2.0, a: tUnif * 0.9, arrow: true, wobble: 0.35, seed: 43});
      g.inkLine([axU.px(0), axU.py(1), axU.x1 - 12, axU.py(1)], INK.faintRule, {st: 1.5, a: tUnif * 0.72, dashed: true, wobble: 0.25, seed: 47});

      // Column top & right edge in vermilion fountain pen
      g.inkLine([axU.px(0), uTopY, axU.px(0.5), uTopY], INK.vermilion, {st: 2.8, a: tUnif, wobble: 0.3, seed: 53});
      g.inkLine([axU.px(0.5), axU.y0, axU.px(0.5), uTopY], INK.vermilion, {st: 2.4, a: tUnif, dashed: true, wobble: 0.3, seed: 59});

      // Clean ink ticks
      g.tex(`0`, axU.px(0), axU.y0 + 26, 20, 'formula', {color: INK.carbon, a: tUnif, ink: 'fountain'});
      g.tex(`\\tfrac{1}{2}`, axU.px(0.5), axU.y0 + 28, 20, 'formula', {color: INK.vermilion, a: tUnif, ink: 'fountain'});
      g.tex(`1`, axU.px(1.0), axU.y0 + 26, 20, 'formula', {color: INK.carbon, a: tUnif, ink: 'fountain'});
      g.tex(`1`, axU.px(0) - 24, axU.py(1), 20, 'formula', {color: INK.sepia, a: tUnif, ink: 'fountain'});
      g.tex(`2`, axU.px(0) - 24, axU.py(2), 22, 'formula', {color: INK.vermilion, a: tUnif, ink: 'fountain'});

      // Right-of-sketch crisp formulas
      g.tex(`\\textcolor{${INK.vermilion}}{f_X(x) = 2} \\quad (0 \\le x \\le \\tfrac{1}{2})`, px + 625, py + 332, 26, 'formula', {
        color: INK.carbon,
        a: clamp(tUnif * 1.3),
        write: tUnif,
        ink: 'fountain',
      });
      if (tUnifArea > 0.01) {
        g.tex(`\\text{Area} = \\tfrac{1}{2} \\times 2 = \\textcolor{${INK.emerald}}{1}`, px + 625, py + 416, 28, 'formula', {
          color: INK.carbon,
          a: tUnifArea,
          ink: 'fountain',
        });
      }
    }

    // Vertical margin rule between left and right middle panels
    g.inkLine([px + 848, py + 214, px + 848, py + 506], INK.faintRule, {st: 1.4, a: Math.max(tUnif, tSpike) * 0.62, wobble: 0.25, seed: 61});

    // =========================================================================
    // MIDDLE-RIGHT PANEL: Unbounded Spike 1/(2 sqrt(x)) (settles f = 2533)
    // =========================================================================
    if (tSpike > 0.01) {
      safeText(g, '(2) Unbounded Density', px + 882, py + 236, 23, 'gloss', {
        color: INK.iris,
        a: tSpike,
        align: 'left',
        weight: 700,
      });

      const axS = createAxes2D({
        x0: px + 924,
        x1: px + 1234,
        y0: py + 458,
        y1: py + 278,
        xRange: [-0.08, 1.15],
        yRange: [0, 3.2],
      });

      const spikeFn = (x: number) => 0.5 / Math.sqrt(Math.max(0.025, x));

      // Shaded iris watercolor area beneath 1/(2 sqrt(x))
      drawAreaUnder(g, axS, spikeFn, 0.025, mix(0.025, 1.0, ease(tSpike)), INK.irisWash, {
        fillAlpha: 0.34,
        a: tSpike,
        steps: 44,
        yClampMax: 3.12,
      });

      // Hand-inked axes & unbounded fountain-pen curve
      g.inkLine([axS.x0 - 8, axS.y0, axS.x1 + 10, axS.y0], INK.carbon, {st: 2.0, a: tSpike * 0.9, arrow: true, wobble: 0.35, seed: 67});
      g.inkLine([axS.px(0), axS.y0 + 4, axS.px(0), axS.y1 - 8], INK.carbon, {st: 2.0, a: tSpike * 0.9, arrow: true, wobble: 0.35, seed: 71});
      g.inkLine([axS.px(1), axS.y0, axS.px(1), axS.py(0.5)], INK.iris, {st: 2.0, a: tSpike * 0.8, dashed: true, wobble: 0.25, seed: 73});
      drawInkCurve(g, axS, spikeFn, 0.025, 1.0, INK.iris, {
        a: tSpike * 0.95,
        t: tSpike,
        segs: 40,
        st: 2.8,
        wobble: 0.22,
        yClampMax: 3.12,
      });

      // Clean ticks & infinity cue
      g.tex(`0`, axS.px(0), axS.y0 + 26, 20, 'formula', {color: INK.carbon, a: tSpike, ink: 'fountain'});
      g.tex(`1`, axS.px(1), axS.y0 + 26, 20, 'formula', {color: INK.carbon, a: tSpike, ink: 'fountain'});
      g.tex(`\\infty`, axS.px(0) + 34, axS.y1 + 10, 22, 'formula', {color: INK.iris, a: tSpike, ink: 'fountain'});

      // Right-of-sketch formulas
      g.tex(`\\textcolor{${INK.iris}}{f_X(x) = \\frac{1}{2\\sqrt{x}}} \\;\\; (0 < x \\le 1)`, px + 1450, py + 332, 26, 'formula', {
        color: INK.carbon,
        a: clamp(tSpike * 1.3),
        write: tSpike,
        ink: 'fountain',
      });
      if (tSpikeInt > 0.01) {
        g.tex(`\\int_{0}^{1} \\frac{dx}{2\\sqrt{x}} = \\big[\\sqrt{x}\\big]_{0}^{1} = \\textcolor{${INK.emerald}}{1}`, px + 1450, py + 422, 26, 'formula', {
          color: INK.carbon,
          a: tSpikeInt,
          ink: 'fountain',
        });
      }
    }

    // =========================================================================
    // BOTTOM BAND: Union of Disjoint Intervals (settles f = 2740 < 2767 = 0.67 * frames!)
    // =========================================================================
    if (tUnion > 0.01) {
      g.booktabsRule(px + 48, px + pw - 48, py + 516, INK.faintRule, {a: tUnion * 0.72, double: false, seed: 79});
      safeText(g, '(3) General Sets & Union of Intervals', px + 54, py + 550, 23, 'gloss', {
        color: INK.prussian,
        a: tUnion,
        align: 'left',
        weight: 700,
      });

      g.watercolor([px + 54, py + 576, 945, 114], INK.goldWash, {a: tUnion * 0.16, seed: 83});
      g.tex(
        `\\mathbb{P}(X \\in \\textcolor{${INK.prussian}}{I_1} \\cup \\textcolor{${INK.ochre}}{I_2}) = \\int_{I_1} f_X(x)\\,dx + \\int_{I_2} f_X(x)\\,dx = \\int_{B} f_X(x)\\,dx`,
        px + 528,
        py + 634,
        28,
        'formula',
        {color: INK.carbon, a: clamp(tUnion * 1.3), write: tUnion, ink: 'fountain'},
      );

      // Compact hand-inked disjoint-union sketch on bottom right
      const axB = createAxes2D({
        x0: px + 1070,
        x1: px + 1630,
        y0: py + 686,
        y1: py + 554,
        xRange: [0, 6],
        yRange: [0, 0.44],
      });
      drawAreaUnder(g, axB, lecturePdf, 0.9, 2.35, INK.prussianWash, {fillAlpha: 0.36, a: tUnion, steps: 28});
      drawAreaUnder(g, axB, lecturePdf, 3.65, 5.15, INK.ochreWash, {fillAlpha: 0.36, a: tUnion, steps: 28});
      g.inkLine([axB.x0 - 6, axB.y0, axB.x1 + 10, axB.y0], INK.carbon, {st: 2.0, a: tUnion * 0.9, arrow: true, wobble: 0.3, seed: 89});
      drawInkCurve(g, axB, lecturePdf, 0.1, 5.9, INK.carbon, {
        a: tUnion * 0.95,
        t: tUnion,
        segs: 42,
        st: 2.4,
        wobble: 0.22,
      });
      g.tex(`I_1`, axB.px(1.62), axB.y0 + 24, 22, 'formula', {color: INK.prussian, a: tUnion, ink: 'fountain'});
      g.tex(`I_2`, axB.px(4.40), axB.y0 + 24, 22, 'formula', {color: INK.ochre, a: tUnion, ink: 'fountain'});
    }

    // Bottom archival booktabs rule & pure English textbook citation strictly inside plate
    g.booktabsRule(px + 46, px + pw - 46, py + ph - 62, INK.carbon, {a: intro * 0.88, double: true, seed: 97});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.1  ·  MIT 6.041 L08', px + pw - 50, py + ph - 30, 20, 'source', {
      color: INK.sepia,
      a: intro * 0.9,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
