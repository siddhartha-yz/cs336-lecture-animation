import {
  Clock,
  PALETTE as P,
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
// Shared Geometric Helpers (True 3B1B v4 — ZERO g.rect(), 100% pure geometry)
// ---------------------------------------------------------------------------

/** Smooth skewed Gamma(3, 1) PDF: f(x) = 0.5 x^2 e^{-x} (Area = 1, Mode = 2, Mean = 3, Var = 3). */
function gamma3Pdf(x: number): number {
  if (x <= 0) return 0;
  return 0.5 * x * x * Math.exp(-x);
}

/** Filled glowing integral polygon beneath fn(x) over [xFrom, xTo] on a 2D coordinate stage. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
    glow = 8,
    fill2,
  }: {
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(yBase, ax.py(fn(xv))));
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

/** Shaded vertical quadrilateral strip on Axes2D built purely from g.poly (0 g.rect()). */
function drawShadedStrip(
  g: Stage,
  ax: Axes2D,
  x0: number,
  x1: number,
  yTop: number,
  color: string,
  {
    fillAlpha = 0.32,
    a = 1,
    lineColor = color,
    st = 2.6,
    glow = 8,
    fill2,
  }: {
    fillAlpha?: number;
    a?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || x1 <= x0 || yTop <= 0) return;
  const sx0 = ax.px(x0);
  const sx1 = ax.px(x1);
  const yBase = ax.py(ax.yRange[0]);
  const sy = Math.max(ax.y1 - 6, ax.py(yTop));
  const quad: Point[] = [
    [sx0, yBase],
    [sx0, sy],
    [sx1, sy],
    [sx1, yBase],
  ];
  g.poly(quad, {fill: color, fill2, fillAlpha, line: lineColor, st, a, glow, main: true});
}

/** Glowing golden triangular fulcrum pivot for center-of-gravity visual proofs. */
function drawFulcrumTriangle(
  g: Stage,
  tipX: number,
  tipY: number,
  baseW: number,
  h: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const half = baseW * 0.5;
  const pts: Point[] = [
    [tipX, tipY],
    [tipX + half, tipY + h],
    [tipX - half, tipY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.28, line: color, st: 2.8, a, glow, main: true});
  g.line([tipX - half - 14, tipY + h, tipX + half + 14, tipY + h], P.gloss, 2.0, a * 0.72);
  drawGlowDot(g, tipX, tipY, 5.5, color, {a, glow: glow + 2});
}

// ---------------------------------------------------------------------------
// Deterministic Gamma(3, 1) Sample Stream & Running Means for s10 (LLN)
// ---------------------------------------------------------------------------

type LlnTrace = {
  samples: number[];
  logU: number[];
  means: number[];
};

const LLN_DATA: LlnTrace = (() => {
  // Deterministic Mulberry32 PRNG (pure & frame-reproducible)
  let s = 0x604108a2 >>> 0;
  const rand = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
  const drawGamma3 = (): number => {
    const u1 = Math.max(1e-6, rand());
    const u2 = Math.max(1e-6, rand());
    const u3 = Math.max(1e-6, rand());
    return Math.min(7.8, -Math.log(u1 * u2 * u3));
  };

  // Craft vivid early wobble (first 10 draws) then authentic Gamma(3, 1) draws up to N = 10000
  const seedHead = [4.65, 1.35, 5.10, 1.75, 4.35, 1.48, 2.05, 4.42, 2.20, 3.88];
  const samples: number[] = [];
  const logU: number[] = [];
  const means: number[] = [];

  const totalN = 10000;
  let sum = 0;
  const maxLog = Math.log10(totalN);
  // Sample dense checkpoints along log10(n) for smooth convergence plotting
  let nextKeep = 1;
  for (let n = 1; n <= totalN; n++) {
    const x = n <= seedHead.length ? seedHead[n - 1] : drawGamma3();
    sum += x;
    if (n <= 480) samples.push(x);
    if (n <= 60 || n >= nextKeep || n === totalN) {
      logU.push(Math.log10(n) / maxLog);
      means.push(sum / n);
      if (n > 60) nextKeep = Math.max(n + 1, Math.round(n * 1.045));
    }
  }
  return {samples, logU, means};
})();

/** Interpolated running mean at arbitrary sample progress uLog in [0, 1] (n = 10^(4*uLog)). */
function llnMeanAt(uLog: number): number {
  const arrU = LLN_DATA.logU;
  const arrM = LLN_DATA.means;
  const u = clamp(uLog);
  let lo = 0;
  let hi = arrU.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arrU[mid] <= u) lo = mid;
    else hi = mid;
  }
  const span = Math.max(1e-6, arrU[hi] - arrU[lo]);
  const frac = clamp((u - arrU[lo]) / span);
  return mix(arrM[lo], arrM[hi], frac);
}

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09_expectation_gravity .. s16_uniform_variance_std)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: Expectation as Center of Gravity (3647f = 60.8s)
  // =========================================================================
  s09_expectation_gravity: (g, b) => {
    const intro = b.intro(0.5);
    const tHdr = onAt(b, 420, 48); // "into the continuous realm" (416..522)
    const tDisc = onAt(b, 855, 96); // "discrete formula summing x times p_X(x)" (848..1082)
    const tArrow = onAt(b, 1110, 64); // "swap the sum for an integral" (1106..1200)
    const tCont = onAt(b, 1320, 90); // "swap the mass function for the density function" (1318..1447)
    const tDef = onAt(b, 1656, 110); // "expected value E of X equals the integral..." (1656..2105)
    const tMetal = onAt(b, 2428, 120); // "cutting the planar shape... uniform sheet of metal" (2428..2681)
    const tFulc = onAt(b, 2796, 60); // "a sharp triangular fulcrum" (2796..2884)
    const tSlide = ease(onAt(b, 2990, 480)); // "E of X is the exact center of gravity... rests perfectly level" (2993..3636)
    const tCogLbl = onAt(b, 3066, 56); // "center of gravity" (3070..3131)
    const tTorqueL = onAt(b, 3253, 52); // "torque on the left" (3253..3326)
    const tTorqueR = onAt(b, 3395, 52); // "torque on the right" (3398..3445)
    const tTorqueEq = onAt(b, 3398, 72); // "cancels torque on the right... rests perfectly level" (3398..3636)

    // Left Hero Stage: Discrete PMF Stems morphing into Skewed Gamma(3,1) Metal Lamina
    const ax = createAxes2D({
      x0: 130,
      x1: 1055,
      y0: 572,
      y1: 170,
      xRange: [0, 8.2],
      yRange: [0, 0.35],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.88,
      xTicks: [0, 1, 2, 5, 6, 7, 8],
      yTicks: [0.1, 0.2, 0.3],
      gridAlpha: 0.1,
    });

    // Early discrete PMF stems dissolving smoothly as the continuous density arrives
    const discA = intro * (1 - tCont);
    if (discA > 0.01) {
      const discMass: [number, number][] = [
        [1, 0.14],
        [2, 0.27],
        [3, 0.23],
        [4, 0.16],
        [5, 0.11],
        [6, 0.06],
        [7, 0.03],
      ];
      for (const [xk, pk] of discMass) {
        const sx = ax.px(xk);
        const sy = ax.py(pk);
        g.line([sx, ax.y0, sx, sy], P.cyan, 4.2, discA * 0.9, false, true, false, 8);
        drawGlowDot(g, sx, sy, 7.5, P.gold, {a: discA, glow: 10});
      }
    }

    // Fulcrum slides smoothly from x = 1.90 (mode neighborhood) to exact balance x = 3.00
    const fulcrumX = mix(1.9, 3.0, tSlide);
    const pivPx = ax.px(fulcrumX);
    const pivPy = ax.y0;
    // Physical right-heavy tilt (+0.072 rad) when fulcrum is left of E[X], settling dead-level (0) at x = 3.0
    const tiltRad = 0.074 * tFulc * (1 - tSlide);
    const cosT = Math.cos(tiltRad);
    const sinT = Math.sin(tiltRad);
    const rot = (x: number, y: number): Point => {
      const dx = x - pivPx;
      const dy = y - pivPy;
      return [pivPx + dx * cosT - dy * sinT, pivPy + dx * sinT + dy * cosT];
    };

    // Continuous Gamma(3,1) density lamina polygon + luminous boundary curve
    if (tCont > 0.01) {
      const steps = 96;
      const polyPts: Point[] = [rot(ax.px(0), ax.y0)];
      const curvePts: Point[] = [];
      for (let i = 0; i <= steps; i++) {
        const xv = (i / steps) * 8.2;
        const pt = rot(ax.px(xv), ax.py(gamma3Pdf(xv)));
        polyPts.push(pt);
        curvePts.push(pt);
      }
      polyPts.push(rot(ax.px(8.2), ax.y0));

      const laminaFill = mix(0.2, 0.34, tMetal);
      g.poly(polyPts, {fill: P.cyan, fill2: P.blue, fillAlpha: laminaFill, a: tCont, st: 0, main: true});
      g.path(curvePts, P.cyan, mix(3.4, 4.2, tMetal), tCont, true, false, 10);

      // Metallic rigid baseline bar solidifying as metal-sheet lamina enters
      const bL = rot(ax.px(0), ax.y0);
      const bR = rot(ax.px(8.2), ax.y0);
      g.line([bL[0], bL[1], bR[0], bR[1]], P.lightCyan, mix(2.2, 4.0, tMetal), tCont * 0.92, false, true, false, 8);

      // Mode marker at x = 2.0 (showing skewed peak != center of gravity)
      const modePt = rot(ax.px(2.0), ax.py(gamma3Pdf(2.0)));
      drawGlowDot(g, modePt[0], modePt[1], 5.5, P.lightCyan, {a: tCont * 0.9, glow: 8});
      safeText(g, 'Mode = 2', ax.px(2.0), 132, 22, 'anchor', {
        color: P.lightCyan,
        a: tCont * 0.88,
      });
    }

    // Golden Triangular Fulcrum Pivot + Level Equilibrium Plumb Line
    if (tFulc > 0.01) {
      drawFulcrumTriangle(g, pivPx, pivPy + 2, 74, 70, P.gold, {a: tFulc, glow: 12});

      const eqGlow = ease(clamp((tSlide - 0.78) / 0.22));
      if (eqGlow > 0.01) {
        g.line(
          [ax.px(3.0), ax.y0, ax.px(3.0), ax.py(gamma3Pdf(3.0))],
          P.gold,
          2.8,
          eqGlow * 0.96,
          false,
          false,
          true,
          10,
        );
        drawRing(g, ax.px(3.0), ax.y0, 14, P.gold, {st: 2.6, a: eqGlow, glow: 12});
      }

      if (tCogLbl > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]} = 3.0`, ax.px(3.0), 708, 34, 'formula', {
          a: tCogLbl,
          glow: 10,
        });
        safeText(g, 'Center of Gravity', ax.px(3.0), 772, 23, 'anchor', {
          color: P.gold,
          a: tCogLbl * 0.92,
          weight: 700,
        });
      }
    }

    // Left & Right Torque Callout Arcs balancing cleanly at E[X] = 3.0
    if (tTorqueL > 0.01) {
      drawCalloutArc(g, [ax.px(1.3), ax.py(0.285)], [ax.px(2.4), ax.py(0.235)], {
        bend: 0.24,
        color: P.lightCyan,
        st: 2.5,
        a: tTorqueL * 0.92,
        t: tTorqueL,
        arrow: true,
        glow: 8,
      });
      safeText(g, 'Left Torque', ax.px(1.15), ax.py(0.325), 21, 'anchor', {
        color: P.lightCyan,
        a: tTorqueL,
        weight: 700,
      });
    }

    if (tTorqueR > 0.01) {
      drawCalloutArc(g, [ax.px(5.6), ax.py(0.24)], [ax.px(4.2), ax.py(0.16)], {
        bend: -0.24,
        color: P.coral,
        st: 2.5,
        a: tTorqueR * 0.92,
        t: tTorqueR,
        arrow: true,
        glow: 8,
      });
      safeText(g, 'Right Torque', ax.px(5.85), ax.py(0.275), 21, 'anchor', {
        color: P.coral,
        a: tTorqueR,
        weight: 700,
      });
    }

    // Right Formula Stage (centered at x = 1490, > 200px clean gutter from plot)
    if (tHdr > 0.01) {
      safeText(g, 'Discrete → Continuous', 1490, 114, 25, 'anchor', {
        color: P.gloss,
        a: tHdr * mix(1, 0.72, tDef),
        weight: 700,
      });
    }
    if (tDisc > 0.01) {
      g.tex(`\\mathbb{E}[X] = \\sum_{x} x\\,\\textcolor{${P.cyan}}{p_X(x)}`, 1490, 200, 34, 'formula', {
        a: clamp(tDisc * 1.4) * mix(1, 0.45, tDef),
        write: tDisc,
        glow: 6,
      });
    }

    if (tArrow > 0.01) {
      g.line([1490, 260, 1490, mix(260, 338, tArrow)], P.gold, 3.0, tArrow * 0.92, true, false, false, 8);
    }

    if (tDef > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[X]} = \\int_{-\\infty}^{\\infty} x\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1490,
        420,
        38,
        'formula',
        {a: clamp(tDef * 1.4), write: tDef, glow: 10},
      );
    }

    if (tTorqueEq > 0.01) {
      g.tex(
        `\\int_{-\\infty}^{\\infty} (x - \\textcolor{${P.gold}}{\\mu})\\,f_X(x)\\,dx = 0`,
        1490,
        605,
        32,
        'formula',
        {color: P.white, a: clamp(tTorqueEq * 1.4), write: tTorqueEq, glow: 8},
      );
      safeText(g, 'Balanced Torque', 1490, 695, 24, 'anchor', {
        color: P.green,
        a: tTorqueEq,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s10: Zillion Samples & Long-Run Average (3409f = 56.8s)
  // =========================================================================
  s10_zillion_samples_lln: (g, b) => {
    const intro = b.intro(0.5);
    const tDrop = onAt(b, 740, 48); // "drawing a fresh independent realization..." (740..1097)
    const tAvgDef = onAt(b, 1195, 56); // "running arithmetic average" (1198..1285)
    const tConv = onAt(b, 2295, 72); // "locks straight onto the theoretical integral E of X" (2298..2496)
    const tLln = onAt(b, 3336, 48); // "Law of Large Numbers" (3340..3394, finishes 3384 <= 3394)

    // Master sampling clock anchored to spoken beats:
    //   1220..1840: uLog 0 -> 0.28 (n = 1 -> 13, wobbling wildly across S04 1424..1804)
    //   1925..2405: uLog 0.28 -> 1.00 (n = 13 -> 10,000, climbing & locking onto E[X] in S05 1925..2496)
    const uEarly = 0.28 * onAt(b, 1220, 620);
    const uClimb = 0.72 * onAt(b, 1925, 480);
    const uLog = clamp(uEarly + uClimb); // 0 -> 1 maps n = 1 -> 10,000 smoothly
    const curN = Math.max(1, Math.round(Math.pow(10, 4 * uLog)));
    const curMean = llnMeanAt(uLog);

    // Left Stage: PDF Sample Dropper & Live Running-Average Needle
    const axPdf = createAxes2D({
      x0: 120,
      x1: 900,
      y0: 540,
      y1: 175,
      xRange: [0, 8],
      yRange: [0, 0.34],
    });
    drawAxes2D(g, axPdf, {
      a: intro * 0.9,
      xTicks: [0, 2, 4, 6, 8],
      yTicks: [0.1, 0.2, 0.3],
      gridAlpha: 0.09,
    });

    drawShadedArea(g, axPdf, gamma3Pdf, 0, 8, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.22,
      a: intro,
      lineColor: P.cyan,
      st: 3.4,
      glow: 9,
    });

    // Fixed theoretical mean target E[X] = 3.0
    const xMu = axPdf.px(3.0);
    g.line([xMu, axPdf.y0, xMu, 148], P.gold, 2.4, intro * 0.92, false, false, true, 8);
    drawGlowDot(g, xMu, axPdf.y0, 6.0, P.gold, {a: intro, glow: 12});
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]} = 3.0`, xMu + 14, 114, 30, 'formula', {
      a: intro,
      glow: 8,
    });

    // Continuous stream of deterministic glowing sample drops falling from f_X(x) onto real line
    if (tDrop > 0.01) {
      const landedCount = Math.min(260, Math.max(curN, Math.round(onAt(b, 740, 480) * 12)));
      // Settled luminous marks along the real line (showing empirical density building up!)
      for (let i = 0; i < landedCount; i++) {
        const xv = LLN_DATA.samples[i % LLN_DATA.samples.length];
        const sx = axPdf.px(xv);
        g.line([sx, axPdf.y0 - 10, sx, axPdf.y0 + 3], P.lightCyan, 1.8, tDrop * 0.26);
      }

      // Active falling glowing droplets (14 staggered streams cycling cleanly while sampling)
      const streamFade = tDrop * (1 - 0.55 * onAt(b, 2460, 140));
      const fRel = Math.max(0, b.frame - 740);
      const accel = onAt(b, 1925, 300);
      const dropClock = fRel * 0.014 + Math.max(0, b.frame - 1925) * 0.03 * accel;
      const activeDrops = 14;
      for (let d = 0; d < activeDrops; d++) {
        const phase = (dropClock + d / activeDrops) % 1;
        const cycle = Math.floor(dropClock + d / activeDrops);
        const idx = (cycle * 17 + d * 29) % LLN_DATA.samples.length;
        const xv = LLN_DATA.samples[idx];
        const sx = axPdf.px(xv);
        const yStart = axPdf.py(gamma3Pdf(xv));
        const yDrop = mix(yStart, axPdf.y0, ease(phase));
        const da = streamFade * Math.sin(phase * Math.PI);
        if (da > 0.02) {
          g.line([sx, Math.max(yStart, yDrop - 24), sx, yDrop], P.cyan, 2.0, da * 0.55);
          drawGlowDot(g, sx, yDrop, 4.8, d % 3 === 0 ? P.green : P.cyan, {a: da, glow: 10});
        }
      }

      // Live Running-Average Needle below the real line (enters on "running arithmetic average")
      if (tAvgDef > 0.01) {
        const lockFrac = ease(clamp((uLog - 0.58) / 0.35));
        const [aEm, aGold] = crossfade(lockFrac);
        const avgPx = axPdf.px(curMean);
        const needleTipY = 602;
        const needleBaseY = 656;

        // Guide track rail underneath x-ticks (x-ticks end at y=584, needle starts at 602)
        g.line([axPdf.x0, 628, axPdf.x1, 628], P.axis, 1.6, tAvgDef * 0.45);
        g.line([xMu, 600, xMu, 662], P.gold, 2.0, tAvgDef * 0.85, false, false, true, 6);

        const needlePts: Point[] = [
          [avgPx, needleTipY],
          [avgPx + 20, needleBaseY],
          [avgPx - 20, needleBaseY],
        ];
        if (aEm > 0.01) {
          g.poly(needlePts, {fill: P.green, fillAlpha: 0.36, line: P.green, st: 2.6, a: tAvgDef * aEm, glow: 10});
          drawGlowDot(g, avgPx, needleTipY, 5.0, P.green, {a: tAvgDef * aEm, glow: 10});
        }
        if (aGold > 0.01) {
          g.poly(needlePts, {fill: P.gold, fillAlpha: 0.38, line: P.gold, st: 2.8, a: tAvgDef * aGold, glow: 12});
          drawGlowDot(g, avgPx, needleTipY, 5.5, P.gold, {a: tAvgDef * aGold, glow: 12});
        }

        // Crisp monotonic tabular readout cleanly below needle track
        safeText(g, `Samples n = ${curN.toLocaleString('en-US')}`, 335, 738, 24, 'number', {
          color: P.lightCyan,
          a: tAvgDef,
          font: 'mono',
          weight: 700,
        });
        safeText(g, `Mean = ${curMean.toFixed(3)}`, 705, 738, 24, 'number', {
          color: lockFrac > 0.5 ? P.gold : P.green,
          a: tAvgDef,
          font: 'mono',
          weight: 700,
        });
      }
    }

    // Right Stage: Live Running-Average Convergence Trajectory (log-scale n)
    const axLln = createAxes2D({
      x0: 1065,
      x1: 1815,
      y0: 540,
      y1: 205,
      xRange: [0, 1],
      yRange: [0.8, 5.4],
    });
    drawAxes2D(g, axLln, {
      a: intro * 0.9,
      xTicks: [0, 0.25, 0.5, 0.75, 1],
      yTicks: [1, 2, 3, 4, 5],
      xFmt: (v: number) => (v === 0 ? '1' : v === 0.25 ? '10' : v === 0.5 ? '100' : v === 0.75 ? '1k' : '10k'),
      gridAlpha: 0.1,
    });

    // Horizontal golden asymptote at y = 3.0 = E[X]
    const yTarget = axLln.py(3.0);
    g.line([axLln.x0, yTarget, axLln.x1, yTarget], P.gold, 2.4, intro * 0.88, false, false, true, 8);

    if (tAvgDef > 0.01) {
      g.tex(`\\bar{X}_n = \\frac{1}{n} \\sum_{i=1}^{n} X_i`, 1440, 118, 34, 'formula', {
        color: P.green,
        a: clamp(tAvgDef * 1.4),
        write: tAvgDef,
        glow: 8,
      });
    }

    // Glowing convergence curve tracing up to current uLog
    if (tAvgDef > 0.01 && uLog > 0.005) {
      const pts: Point[] = [];
      for (let i = 0; i < LLN_DATA.logU.length; i++) {
        const lu = LLN_DATA.logU[i];
        if (lu > uLog) break;
        pts.push([axLln.px(lu), axLln.py(LLN_DATA.means[i])]);
      }
      pts.push([axLln.px(uLog), axLln.py(curMean)]);
      if (pts.length >= 2) {
        g.path(pts, P.green, 3.2, tAvgDef * 0.96, true, false, 10);
      }
      const head = pts[pts.length - 1];
      drawGlowDot(g, head[0], head[1], 6.5, P.gold, {a: tAvgDef, glow: 14});
    }

    // Bottom-right convergence limit & Law of Large Numbers reveal
    if (tConv > 0.01) {
      g.tex(
        `\\textcolor{${P.green}}{\\bar{X}_n} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\mathbb{E}[X]}`,
        1440,
        678,
        40,
        'formula',
        {a: clamp(tConv * 1.4), write: tConv, glow: 10},
      );
    }
    if (tLln > 0.01) {
      safeText(g, 'Law of Large Numbers', 1440, 772, 27, 'anchor', {
        color: P.gold,
        a: tLln,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s11: The Expected Value Rule for Functions of X (3625f = 60.4s)
  // =========================================================================
  s11_expected_value_rule: (g, b) => {
    const intro = b.intro(0.5);
    const tCurveG = onAt(b, 1180, 96); // "g of X—say X squared..." (1184..1300)
    const tDetour = onAt(b, 1604, 64); // "detour of first deriving the new PDF" (1608..1754)
    const tCross = onAt(b, 1950, 42); // "Thankfully, no." (1949..1998)
    const tRuleSwap = onAt(b, 2042, 60); // "Expected Value Rule" (2047..2123: detOut 2042..2068, ruleIn 2076..2102)
    const tRuleWrite = onAt(b, 2282, 130); // "expectation of g of X equals the integral..." (2282..2797)
    const tStay = onAt(b, 2860, 52); // "stay right on the original x-axis" (2860..2970)
    const tStalks = onAt(b, 3010, 84); // "weight each transformed height g of x" (3010..3139)
    const tLegG = onAt(b, 3040, 48); // "transformed height g of x" (3040..3139)
    const tLegF = onAt(b, 3204, 48); // "original local probability f_X(x) dx" (3204..3378)
    const tScanIn = onAt(b, 3230, 48); // "local probability f_X(x) dx" (3230..3378)
    const tScan = ease(onAt(b, 3422, 185)); // "integrate once to recover the exact mean" (3426..3616, finishes 3607 <= 3610)

    // Smooth nonlinear payoff curve g(x) = 0.28 + 0.072 x^2 on [0, 6.2]
    const gFn = (x: number): number => 0.28 + 0.072 * x * x;

    // Shared x-aligned Dual Stacked Coordinate Stage (Left-Center)
    const axLow = createAxes2D({
      x0: 155,
      x1: 1065,
      y0: 765,
      y1: 545,
      xRange: [0, 6.2],
      yRange: [0, 0.34],
    });
    const axUp = createAxes2D({
      x0: 155,
      x1: 1065,
      y0: 455,
      y1: 145,
      xRange: [0, 6.2],
      yRange: [0, 3.25],
    });

    // Lower Axis: Original known PDF f_X(x)
    drawAxes2D(g, axLow, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3],
      gridAlpha: 0.09,
    });
    drawShadedArea(g, axLow, gamma3Pdf, 0, 6.2, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.26,
      a: intro,
      lineColor: P.cyan,
      st: 3.6,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axLow.px(5.52), axLow.py(0.245), 32, 'formula', {
      a: intro,
      glow: 8,
    });

    // Upper Axis: Direct Curve-Warping Payoff Function g(x)
    if (tCurveG > 0.01) {
      drawAxes2D(g, axUp, {
        a: tCurveG * 0.88,
        xTicks: [],
        yTicks: [1, 2, 3],
        gridAlpha: 0.08,
      });
      drawCurve2D(g, axUp, gFn, {
        color: P.gold,
        st: 4.0,
        a: tCurveG,
        t: tCurveG,
        glow: 12,
        steps: 96,
      });
      g.tex(`\\textcolor{${P.gold}}{g(x)}`, axUp.px(5.45), axUp.py(2.92), 34, 'formula', {
        a: tCurveG,
        glow: 10,
      });
    }

    // Luminous Weighted Stalks connecting x -> f_X(x) -> g(x) directly on original x-axis
    if (tStalks > 0.01) {
      const stalkCount = 17;
      for (let i = 0; i < stalkCount; i++) {
        const xv = 0.45 + (i / (stalkCount - 1)) * 5.25;
        const w = gamma3Pdf(xv); // local density weight
        const wNorm = clamp(w / 0.27);
        const sx = axLow.px(xv);
        const yLowTop = axLow.py(w);
        const yUpTop = axUp.py(gFn(xv));
        const stProg = ease(clamp(tStalks * 1.45 - (i / stalkCount) * 0.45));
        if (stProg <= 0.01) continue;

        // Subtle alignment beam bridging lower PDF peak to upper g(x) axis
        g.line([sx, yLowTop, sx, axUp.y0], P.axis, 1.2, stProg * (0.18 + 0.32 * wNorm), false, false, true);

        // Luminous weighted vertical stalk under g(x), thickness & brightness proportional to f_X(x)
        const curTop = mix(axUp.y0, yUpTop, stProg);
        g.line(
          [sx, axUp.y0, sx, curTop],
          P.green,
          1.6 + 4.4 * wNorm,
          stProg * (0.22 + 0.72 * wNorm),
          false,
          true,
          false,
          Math.round(4 + 10 * wNorm),
        );
        drawGlowDot(g, sx, curTop, 3.0 + 3.2 * wNorm, P.gold, {
          a: stProg * (0.3 + 0.7 * wNorm),
          glow: 8,
        });
      }

      // Live scanning dx-slice spotlight sweeping across x in [0.9, 4.9]
      if (tScanIn > 0.01) {
        const xScan = mix(0.9, 4.9, tScan);
        const dxW = 0.24;
        const wScan = gamma3Pdf(xScan);
        const gxScan = gFn(xScan);
        const sxC = axLow.px(xScan);
        const syG = axUp.py(gxScan);

        drawShadedStrip(g, axLow, xScan - dxW * 0.5, xScan + dxW * 0.5, wScan, P.gold, {
          fillAlpha: 0.48,
          a: tScanIn,
          lineColor: P.gold,
          st: 2.2,
          glow: 10,
        });
        g.line([sxC, axLow.py(wScan), sxC, syG], P.gold, 3.0, tScanIn * 0.92, true, true, false, 12);
        drawRing(g, sxC, syG, 10, P.gold, {st: 2.6, a: tScanIn, glow: 12});
      }
    }

    // Right Stage (x = 1500): PhaseSwap Detour Rejection -> Expected Value Rule
    const [detOut, ruleIn] = phaseSwap(tRuleSwap);

    // Phase 1: Why we skip deriving the painful intermediate density f_{g(X)}
    if (tDetour > 0.01 && detOut > 0.01) {
      const da = tDetour * detOut;
      safeText(g, 'Avoid the Detour', 1500, 155, 26, 'anchor', {
        color: P.coral,
        a: da,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X}`, 1260, 310, 38, 'formula', {a: da, glow: 6});
      drawCalloutArc(g, [1310, 295], [1435, 295], {
        bend: -0.25,
        color: P.coral,
        st: 2.6,
        a: da * 0.85,
        t: tDetour,
        arrow: true,
      });
      g.tex(`f_{g(X)}`, 1510, 310, 38, 'formula', {color: P.gloss, a: da});
      drawCalloutArc(g, [1585, 295], [1680, 295], {
        bend: -0.25,
        color: P.coral,
        st: 2.6,
        a: da * 0.85,
        t: tDetour,
        arrow: true,
      });
      g.tex(`\\mathbb{E}[g(X)]`, 1755, 310, 34, 'formula', {color: P.gold, a: da, glow: 6});

      if (tCross > 0.01) {
        drawCross(g, 1510, 310, 36 * tCross, P.coral, {st: 4.4, a: da * tCross, glow: 12});
        safeText(g, 'No New PDF Needed', 1500, 425, 25, 'anchor', {
          color: P.coral,
          a: da * tCross,
          weight: 700,
        });
      }
    }

    // Phase 2: Expected Value Rule & Color-Bound Legend
    if (ruleIn > 0.01) {
      safeText(g, 'Expected Value Rule', 1500, 148, 28, 'anchor', {
        color: P.gold,
        a: ruleIn,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{g(X)}] = \\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{g(x)}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1500,
        262,
        34,
        'formula',
        {a: clamp(ruleIn * tRuleWrite * 1.6), write: tRuleWrite, glow: 10},
      );
    }

    if (tLegG > 0.01) {
      drawGlowDot(g, 1235, 445, 7.5, P.gold, {a: tLegG, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{g(x)}`, 1320, 445, 32, 'formula', {a: tLegG});
      safeText(g, 'Transformed Height', 1425, 445, 24, 'anchor', {
        color: P.white,
        a: tLegG,
        align: 'left',
      });
    }
    if (tLegF > 0.01) {
      drawGlowDot(g, 1235, 540, 7.5, P.cyan, {a: tLegF, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)\\,dx}`, 1320, 540, 30, 'formula', {a: tLegF});
      safeText(g, 'Original Local Weight', 1425, 540, 24, 'anchor', {
        color: P.white,
        a: tLegF,
        align: 'left',
      });
    }

    if (tStay > 0.01) {
      safeText(g, 'Stay on Original x-Axis', 1500, 685, 26, 'anchor', {
        color: P.green,
        a: tStay,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s12: Continuous Variance & Its Algebraic Shortcut (3449f = 57.5s)
  // =========================================================================
  s12_variance_and_shortcut: (g, b) => {
    const intro = b.intro(0.5);
    const tPara = onAt(b, 740, 64); // "squared distance from the mean" (740..827)
    const tDef = onAt(b, 1188, 120); // "var of X equals the integral..." (1190..1380)
    const tIntegrand = onAt(b, 1418, 130); // "quantity x minus E of X squared times f_X(x) dx" (1414..1651)
    const tLinHdr = onAt(b, 2152, 48); // "a linear operator" (2158..2209)
    const tExpand = onAt(b, 2272, 68); // "Expanding the square inside the integral separates into three clean terms" (2269..2504)
    const tExpandSimp = onAt(b, 2515, 48); // "that simplify" (2521..2557)
    const tShortcut = onAt(b, 2608, 64); // "computational shortcut" (2639..2713: expOut 2608..2636, shortIn 2644..2672)
    const tShortcutEq = onAt(b, 2762, 96); // "var of X equals E of X squared minus the square of E of X" (2766..3029)
    const tStd = onAt(b, 3110, 72); // "square root of variance" (3113..3169)
    const tStdSpan = onAt(b, 3212, 60); // "standard deviation sigma" (3214..3287)
    const tUnits = onAt(b, 3315, 56); // "restoring the original physical units of X" (3312..3438, finishes 3371 <= 3434)

    const mu = 3.0;
    const sigma = Math.sqrt(3.0); // exact std of Gamma(3,1) = 1.732
    const paraFn = (x: number): number => 0.042 * (x - mu) * (x - mu);
    const weightedFn = (x: number): number => 0.16 * (x - mu) * (x - mu) * gamma3Pdf(x);

    // Left Hero Stage: Density f_X(x), Squared-Deviation Parabola (x - mu)^2 & Weighted Integrand
    const ax = createAxes2D({
      x0: 135,
      x1: 1045,
      y0: 635,
      y1: 155,
      xRange: [0, 8.0],
      yRange: [0, 0.52],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [0, 2, 4, 6, 8],
      yTicks: [],
      gridAlpha: 0.09,
    });

    // Base Gamma(3,1) density f_X(x)
    drawShadedArea(g, ax, gamma3Pdf, 0, 8.0, P.cyan, {
      fill2: P.blue,
      fillAlpha: mix(0.24, 0.14, tIntegrand),
      a: intro,
      lineColor: P.cyan,
      st: 3.2,
      glow: 8,
    });

    // Vertical golden center-of-gravity line at mu = 3.0
    const xMu = ax.px(mu);
    g.line([xMu, ax.y0, xMu, ax.y1 + 10], P.gold, 2.4, intro * 0.9, false, false, true, 8);
    drawGlowDot(g, xMu, ax.y0, 6.0, P.gold, {a: intro, glow: 12});
    g.tex(`\\textcolor{${P.gold}}{\\mu}`, xMu, 118, 32, 'formula', {a: intro, glow: 8});

    // Squared Deviation Parabola (x - mu)^2 opening symmetrically from mu
    if (tPara > 0.01) {
      drawCurve2D(g, ax, paraFn, {
        color: P.coral,
        st: 3.4,
        a: tPara * 0.94,
        t: tPara,
        glow: 10,
        xMin: 0.05,
        xMax: 6.45,
        steps: 96,
      });
      g.tex(`\\textcolor{${P.coral}}{(x - \\mu)^2}`, ax.px(7.15), ax.py(0.46), 30, 'formula', {
        a: tPara,
        glow: 8,
      });
    }

    // Weighted Variance Integrand (x - mu)^2 f_X(x) glowing emerald lobes
    if (tIntegrand > 0.01) {
      drawShadedArea(g, ax, weightedFn, 0, mix(0.1, 8.0, tIntegrand), P.green, {
        fillAlpha: 0.34,
        a: tIntegrand,
        lineColor: P.green,
        st: 3.4,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.green}}{(x - \\mu)^2 f_X(x)}`, ax.px(6.6), ax.py(0.145), 26, 'formula', {
        a: tIntegrand,
        glow: 8,
      });
    }

    // Standard deviation span brace [mu - sigma, mu + sigma] cleanly below x-ticks
    if (tStdSpan > 0.01) {
      const xL = ax.px(mu - sigma);
      const xR = ax.px(mu + sigma);
      g.line([xL, ax.y0, xL, ax.py(0.32)], P.green, 2.0, tStdSpan * 0.72, false, false, true, 6);
      g.line([xR, ax.y0, xR, ax.py(0.32)], P.green, 2.0, tStdSpan * 0.72, false, false, true, 6);
      drawBrace(g, xL, xR, 694, {
        dir: 'down',
        depth: 18,
        color: P.green,
        st: 2.4,
        a: tStdSpan,
        glow: 8,
      });
      g.tex(`\\mu \\pm \\textcolor{${P.green}}{\\sigma}`, xMu, 766, 34, 'formula', {
        color: P.white,
        a: tStdSpan,
        glow: 8,
      });
    }

    // Right Algebraic Stage (x = 1495, wide clean gutter from ax.x1 = 1045)
    safeText(g, 'Continuous Variance', 1495, 108, 27, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // Slot 1: Variance integral definition
    if (tDef > 0.01) {
      g.tex(
        `\\operatorname{var}(X) = \\int_{-\\infty}^{\\infty} \\textcolor{${P.coral}}{(x - \\mu)^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1495,
        205,
        29,
        'formula',
        {a: clamp(tDef * 1.4), write: tDef, glow: 8},
      );
    }

    // Slot 2: Clean phaseSwap from 3-term linear expansion -> Computational Shortcut
    const [expOut, shortIn] = phaseSwap(tShortcut);
    if (tLinHdr > 0.01 && expOut > 0.01) {
      safeText(g, 'Linearity of Integration', 1495, 342, 24, 'anchor', {
        color: P.gloss,
        a: tLinHdr * expOut,
        weight: 700,
      });
    }
    if (tExpand > 0.01 && expOut > 0.01) {
      g.tex(
        `\\int x^2 f_X\\,dx - 2\\mu\\int x f_X\\,dx + \\mu^2\\int f_X\\,dx`,
        1495,
        432,
        26,
        'formula',
        {color: P.lightCyan, a: tExpand * expOut, glow: 6},
      );
    }
    if (tExpandSimp > 0.01 && expOut > 0.01) {
      g.tex(`= \\mathbb{E}[X^2] - 2\\mu^2 + \\mu^2`, 1495, 522, 32, 'formula', {
        color: P.white,
        a: tExpandSimp * expOut,
      });
    }

    if (shortIn > 0.01) {
      safeText(g, 'Computational Shortcut', 1495, 352, 25, 'anchor', {
        color: P.gold,
        a: shortIn,
        weight: 700,
      });
      if (tShortcutEq > 0.01) {
        g.tex(
          `\\operatorname{var}(X) = \\textcolor{${P.cyan}}{\\mathbb{E}[X^2]} - (\\textcolor{${P.gold}}{\\mathbb{E}[X]})^2`,
          1495,
          458,
          36,
          'formula',
          {a: clamp(shortIn * tShortcutEq * 1.4), write: tShortcutEq, glow: 10},
        );
      }
    }

    // Slot 3: Standard deviation restoring original physical units
    if (tStd > 0.01) {
      g.tex(`\\textcolor{${P.green}}{\\sigma_X} = \\sqrt{\\operatorname{var}(X)}`, 1495, 650, 38, 'formula', {
        a: clamp(tStd * 1.4),
        write: tStd,
        glow: 10,
      });
    }
    if (tUnits > 0.01) {
      safeText(g, 'Same Units as X', 1495, 742, 24, 'anchor', {
        color: P.green,
        a: tUnits,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s13: Uniform Distribution: Equal Intervals (3693f = 61.5s)
  // =========================================================================
  s13_uniform_equal_intervals: (g, b) => {
    const intro = b.intro(0.5);
    const tPlateau = onAt(b, 422, 60); // "Uniform random variable on an interval from a to b" (422..607)
    const tConstC = onAt(b, 942, 56); // "flat and constant everywhere inside it" (942..1092)
    const tPts = onAt(b, 1468, 52); // "every value between a and b" (1469..1573)
    const tPtsZero = onAt(b, 1784, 64); // "value has probability zero" (1784..1886)
    const tWinSwap = onAt(b, 2345, 64); // "pick any tiny interval of length delta" (2381..2512: ptsOut 2345..2373, winIn 2381..2409)
    const tWin2 = onAt(b, 2627, 56); // "pick a second interval of the exact same length delta" (2627..2801)
    const tSlide = ease(onAt(b, 2800, 680)); // "anywhere else inside a to b... No subinterval is favored" (2801..3678, finishes 3480 <= 3678)
    const tEqWrite = onAt(b, 3044, 90); // "both intervals have the exact same probability" (3044..3182)
    const tEndNote = onAt(b, 3220, 56); // "No subinterval is favored over any other" (3220..3353, finishes 3276 <= 3678)

    // Wide Hero Stage for Uniform[a, b] plateau
    const ax = createAxes2D({
      x0: 210,
      x1: 1710,
      y0: 555,
      y1: 235,
      xRange: [0, 7.0],
      yRange: [0, 0.38],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0.08,
    });

    const aVal = 1.1;
    const bVal = 5.9;
    const hVal = 1 / (bVal - aVal); // 0.2083

    // Flat luminous Uniform[a, b] plateau + crisp zero tails outside [a, b]
    drawShadedStrip(g, ax, aVal, bVal, hVal, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.22,
      a: clamp(intro * 0.35 + tPlateau * 0.65),
      lineColor: P.cyan,
      st: 3.6,
      glow: 10,
    });
    g.line([ax.x0, ax.y0, ax.px(aVal), ax.y0], P.cyan, 3.0, intro * 0.85);
    g.line([ax.px(bVal), ax.y0, ax.x1, ax.y0], P.cyan, 3.0, intro * 0.85);

    // Endpoint ticks and clean a, b labels + constant height guide c
    for (const [xv, lbl] of [
      [aVal, 'a'],
      [bVal, 'b'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 6, sx, ax.y0 + 8], P.white, 2.2, intro);
      g.tex(lbl, sx, ax.y0 + 38, 32, 'formula', {color: P.white, a: intro});
    }

    const syH = ax.py(hVal);
    g.line([ax.x0, syH, ax.px(aVal), syH], P.cyan, 2.0, tConstC * 0.78, false, false, true, 4);
    drawGlowDot(g, ax.x0, syH, 5.0, P.cyan, {a: tConstC, glow: 8});
    g.tex(`c`, ax.x0 - 38, syH, 32, 'formula', {color: P.cyan, a: tConstC, glow: 6});

    // Clean phaseSwap: single-point zero check -> two sliding equal-width delta windows
    const [ptsOut, winIn] = phaseSwap(tWinSwap);

    // Phase 1: Why single points carry 0 probability
    if (tPts > 0.01 && ptsOut > 0.01) {
      const pa = tPts * ptsOut;
      const xp1 = ax.px(2.45);
      const xp2 = ax.px(4.55);
      g.line([xp1, ax.y0, xp1, syH], P.coral, 3.2, pa, false, true, false, 10);
      g.line([xp2, ax.y0, xp2, syH], P.coral, 3.2, pa, false, true, false, 10);
      drawRing(g, xp1, ax.y0, 9, P.coral, {st: 2.6, a: pa, glow: 10});
      drawRing(g, xp2, ax.y0, 9, P.coral, {st: 2.6, a: pa, glow: 10});
      g.tex(`x_1`, xp1, ax.y0 + 38, 28, 'formula', {color: P.coral, a: pa});
      g.tex(`x_2`, xp2, ax.y0 + 38, 28, 'formula', {color: P.coral, a: pa});
      if (tPtsZero > 0.01) {
        g.tex(`P(X = x_1) = P(X = x_2) = \\textcolor{${P.coral}}{0}`, 960, 128, 36, 'formula', {
          a: tPtsZero * ptsOut,
          glow: 8,
        });
      }
    }

    // Phase 2: Two sliding equal-width delta windows braced underneath showing identical areas
    if (winIn > 0.01) {
      const dW = 0.76;
      const x1L = mix(1.48, 2.38, tSlide);
      const x2L = mix(4.82, 3.92, tSlide);
      const win2A = winIn * tWin2;
      const eqA = winIn * tEqWrite;

      drawShadedStrip(g, ax, x1L, x1L + dW, hVal, P.gold, {
        fillAlpha: 0.44,
        a: winIn,
        lineColor: P.gold,
        st: 2.8,
        glow: 12,
      });
      if (win2A > 0.01) {
        drawShadedStrip(g, ax, x2L, x2L + dW, hVal, P.green, {
          fillAlpha: 0.44,
          a: win2A,
          lineColor: P.green,
          st: 2.8,
          glow: 12,
        });
      }

      // Curly braces underneath each sliding delta window (cleanly clear of a, b labels)
      const braceY = 636;
      drawBrace(g, ax.px(x1L), ax.px(x1L + dW), braceY, {
        dir: 'down',
        depth: 18,
        color: P.gold,
        st: 2.4,
        a: winIn,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, ax.px(x1L + dW * 0.5), 696, 32, 'formula', {
        a: winIn,
        glow: 8,
      });
      if (win2A > 0.01) {
        drawBrace(g, ax.px(x2L), ax.px(x2L + dW), braceY, {
          dir: 'down',
          depth: 18,
          color: P.green,
          st: 2.4,
          a: win2A,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{\\delta}`, ax.px(x2L + dW * 0.5), 696, 32, 'formula', {
          a: win2A,
          glow: 8,
        });
      }

      // Curved callout arcs linking both shaded windows up to the equal-probability identity
      if (eqA > 0.01) {
        drawCalloutArc(g, [ax.px(x1L + dW * 0.5), syH - 12], [680, 178], {
          bend: -0.18,
          color: P.gold,
          st: 2.4,
          a: eqA * 0.88,
          t: tEqWrite,
          arrow: true,
          glow: 8,
        });
        drawCalloutArc(g, [ax.px(x2L + dW * 0.5), syH - 12], [1240, 178], {
          bend: 0.18,
          color: P.green,
          st: 2.4,
          a: eqA * 0.88,
          t: tEqWrite,
          arrow: true,
          glow: 8,
        });

        g.tex(
          `\\textcolor{${P.gold}}{P(x_1 \\le X \\le x_1 + \\delta)} = \\textcolor{${P.green}}{P(x_2 \\le X \\le x_2 + \\delta)} = c\\,\\delta`,
          960,
          128,
          34,
          'formula',
          {a: clamp(eqA * 1.6), write: tEqWrite, glow: 10},
        );
      }
    }

    if (tEndNote > 0.01) {
      safeText(g, 'Equal Width → Equal Probability', 960, 788, 27, 'anchor', {
        color: P.white,
        a: tEndNote,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s14: Uniform Height & Exam Warning (3791f = 63.2s)
  // =========================================================================
  s14_uniform_density_exam_tip: (g, b) => {
    const intro = b.intro(0.5);
    const tEq1 = onAt(b, 1536, 96); // "quantity b minus a times c—to equal one" (1540..1703)
    const tSolve = onAt(b, 1816, 84); // "height must equal one over b minus a" (1816..1956)
    const tDyn = onAt(b, 2066, 56); // "height responds dynamically" (2066..2144)
    const tHorizon = onAt(b, 2634, 44); // "even above one" (2638..2690)
    const tAboveOne = onAt(b, 2690, 72); // "when b minus a is smaller than one" (2690..2808)
    const tExamSwap = onAt(b, 3120, 64); // "density formula on an exam" (3160..3239: dynOut 3120..3148, examIn 3156..3184)
    const tTails = onAt(b, 3583, 64); // "add zero otherwise" (3583..3674, finishes 3647 <= 3776)
    const tWarn = onAt(b, 3610, 56); // "zero otherwise" (3612..3674, finishes 3666 <= 3776)

    // Smooth dynamic width trajectory preserving Area = (b - a) * h = 1.00 on every single frame:
    //   0..2300: w = 2.00 (h = 0.50)
    //   2300..2450: widens smoothly to w = 3.20 (h = 0.3125, drops low on "widen the interval...")
    //   2483..2713: squeezes smoothly to w = 0.50 (h = 2.00, crosses 1.0 right on "even above one" @2638!)
    //   2860..3080: relaxes smoothly to w = 1.90 (h = 0.526) & holds rock-steady for exam tip
    const pWiden = ease(onAt(b, 2300, 150));
    const pSqueeze = ease(onAt(b, 2483, 230));
    const pRelax = ease(onAt(b, 2860, 220));
    const w1 = mix(2.0, 3.2, pWiden);
    const w2 = mix(w1, 0.5, pSqueeze);
    const wCur = mix(w2, 1.9, pRelax);
    const hCur = 1 / wCur;

    const mid = 2.2;
    const aCur = mid - wCur * 0.5;
    const bCur = mid + wCur * 0.5;

    // Left Hero Stage: Area-Locked Dynamic Uniform Slab
    const ax = createAxes2D({
      x0: 210,
      x1: 1055,
      y0: 625,
      y1: 155,
      xRange: [0, 4.4],
      yRange: [0, 2.35],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0.08,
    });

    // Dashed Height = 1 reference horizon (makes crossing above 1 unmistakable!)
    if (tHorizon > 0.01) {
      const yOne = ax.py(1.0);
      g.line([ax.x0, yOne, ax.x1, yOne], P.coral, 2.0, tHorizon * 0.78, false, false, true, 6);
      safeText(g, 'Height = 1', ax.x1 - 8, yOne - 22, 21, 'anchor', {
        color: P.coral,
        a: tHorizon * 0.9,
        align: 'right',
        weight: 700,
      });
    }

    // Smooth dual-layer color crossfade Cyan -> Gold whenever height rises above 1 (0 hard cuts!)
    const overOneFrac = clamp((hCur - 0.85) / 0.35);
    const [aCyan, aGold] = crossfade(overOneFrac);
    if (aCyan > 0.01) {
      drawShadedStrip(g, ax, aCur, bCur, hCur, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.3,
        a: intro * aCyan,
        lineColor: P.cyan,
        st: 3.4,
        glow: 10,
      });
    }
    if (aGold > 0.01) {
      drawShadedStrip(g, ax, aCur, bCur, hCur, P.gold, {
        fill2: P.orange,
        fillAlpha: 0.36,
        a: intro * aGold,
        lineColor: P.gold,
        st: 3.6,
        glow: 14,
      });
    }

    // Height guide line & dynamic y-axis readout (c -> 1/(b - a) via clean phaseSwap)
    const syH = ax.py(hCur);
    const [cOut, invIn] = phaseSwap(tSolve);
    g.line([ax.x0, syH, ax.px(aCur), syH], P.lightCyan, 2.0, intro * 0.82, false, false, true, 4);
    drawGlowDot(g, ax.x0, syH, 5.5, overOneFrac > 0.5 ? P.gold : P.cyan, {a: intro, glow: 10});
    if (cOut > 0.01) {
      g.tex(`c`, ax.x0 - 44, syH, 34, 'formula', {color: P.cyan, a: intro * cOut, glow: 6});
    }
    if (invIn > 0.01) {
      g.tex(`\\frac{1}{b - a}`, ax.x0 - 58, syH, 30, 'formula', {
        color: overOneFrac > 0.5 ? P.gold : P.cyan,
        a: invIn,
        glow: 8,
      });
    }

    // Endpoint ticks a, b and base curly brace b - a underneath
    const sxA = ax.px(aCur);
    const sxB = ax.px(bCur);
    g.line([sxA, ax.y0 - 6, sxA, ax.y0 + 8], P.white, 2.2, intro);
    g.line([sxB, ax.y0 - 6, sxB, ax.y0 + 8], P.white, 2.2, intro);
    g.tex(`a`, sxA, ax.y0 + 36, 30, 'formula', {color: P.white, a: intro});
    g.tex(`b`, sxB, ax.y0 + 36, 30, 'formula', {color: P.white, a: intro});

    drawBrace(g, sxA, sxB, 694, {
      dir: 'down',
      depth: 18,
      color: P.lightCyan,
      st: 2.2,
      a: intro,
      glow: 6,
    });
    g.tex(`b - a`, ax.px(mid), 760, 30, 'formula', {color: P.lightCyan, a: intro});

    // Subtle baseline wings before exam tip, then BOLD luminous coral zero tails ("0 otherwise")
    const [baseWingA, coralWingA] = crossfade(tTails);
    if (baseWingA > 0.01) {
      g.line([ax.x0, ax.y0, sxA, ax.y0], P.cyan, 2.6, intro * 0.65 * baseWingA);
      g.line([sxB, ax.y0, ax.x1, ax.y0], P.cyan, 2.6, intro * 0.65 * baseWingA);
    }
    if (coralWingA > 0.01) {
      const leftTailEnd = mix(sxA, ax.x0, tTails);
      const rightTailEnd = mix(sxB, ax.x1, tTails);
      g.line([sxA, ax.y0, leftTailEnd, ax.y0], P.coral, 5.4, coralWingA, false, true, false, 14);
      g.line([sxB, ax.y0, rightTailEnd, ax.y0], P.coral, 5.4, coralWingA, false, true, false, 14);
      drawRing(g, sxA, ax.y0, 8, P.coral, {st: 2.8, a: coralWingA, glow: 10});
      drawRing(g, sxB, ax.y0, 8, P.coral, {st: 2.8, a: coralWingA, glow: 10});

      safeText(g, '0 otherwise', (ax.x0 + sxA) * 0.5, 578, 22, 'anchor', {
        color: P.coral,
        a: coralWingA,
        weight: 700,
      });
      safeText(g, '0 otherwise', (sxB + ax.x1) * 0.5, 578, 22, 'anchor', {
        color: P.coral,
        a: coralWingA,
        weight: 700,
      });
    }

    // Right Formula Stage (x = 1495, generous gutter from ax.x1 = 1055)
    safeText(g, 'Uniform Normalization', 1495, 108, 27, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    if (tEq1 > 0.01) {
      g.tex(`(b - a)\\cdot c = \\textcolor{${P.gold}}{1}`, 1495, 200, 38, 'formula', {
        a: clamp(tEq1 * 1.4),
        write: tEq1,
        glow: 8,
      });
    }
    if (tSolve > 0.01) {
      g.tex(`c = \\frac{1}{\\textcolor{${P.cyan}}{b - a}}`, 1495, 318, 42, 'formula', {
        a: clamp(tSolve * 1.4),
        write: tSolve,
        glow: 10,
      });
    }

    // Lower-Right Stage: phaseSwap Dynamic Height > 1 -> Complete Piecewise PDF & Exam Tip
    const [dynOut, examIn] = phaseSwap(tExamSwap);
    if (tDyn > 0.01 && dynOut > 0.01) {
      const da = tDyn * dynOut;
      safeText(g, 'Area Locked = 1', 1495, 476, 26, 'anchor', {
        color: P.green,
        a: da,
        weight: 700,
      });
      if (tAboveOne > 0.01) {
        g.tex(
          `b - a < 1 \\;\\Longrightarrow\\; \\frac{1}{b - a} > \\textcolor{${P.gold}}{1}`,
          1495,
          574,
          34,
          'formula',
          {a: clamp(tAboveOne * 1.4) * dynOut, write: tAboveOne, glow: 10},
        );
      }
    }

    if (examIn > 0.01) {
      safeText(g, 'Complete Density Formula', 1495, 448, 25, 'anchor', {
        color: P.coral,
        a: examIn,
        weight: 700,
      });
      g.tex(
        `f_X(x) = \\begin{cases} \\dfrac{1}{b - a}, & a \\le x \\le b \\\\[8pt] \\textcolor{${P.coral}}{0}, & \\textcolor{${P.coral}}{\\text{otherwise}} \\end{cases}`,
        1495,
        590,
        34,
        'formula',
        {a: examIn, glow: 10},
      );
      if (tWarn > 0.01) {
        safeText(g, 'Always Write 0 Otherwise', 1495, 748, 25, 'anchor', {
          color: P.coral,
          a: tWarn,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s15: Uniform Mean: Calculus vs Symmetry (3987f = 66.5s)
  // =========================================================================
  s15_uniform_mean_two_ways: (g, b) => {
    const intro = b.intro(0.5);
    const tStep1 = onAt(b, 1034, 100); // "integrate x times the constant density one over b minus a" (1034..1346)
    const tStep2 = onAt(b, 1392, 100); // "Pulling one over b minus a outside, the antiderivative..." (1387..2096)
    const tStep3 = onAt(b, 2150, 96); // "Factoring b squared minus a squared as (b-a)(b+a)" (2149..2528)
    const tStep4 = onAt(b, 2555, 72); // "the exact answer a plus b over two" (2554..2692)
    const tRight = onAt(b, 2752, 64); // "Now look at the clever second route" (2748..2849)
    const tMirror = onAt(b, 3295, 60); // "perfectly symmetric about its center" (3298..3400)
    const tFulc = onAt(b, 3438, 64); // "fulcrum must sit dead center" (3440..3520)
    const tMidLbl = onAt(b, 3538, 48); // "midpoint a plus b over two" (3541..3647)
    const tZeroInt = onAt(b, 3918, 48); // "zero integration" (3923..3972, finishes 3966 <= 3972)

    // Subtle vertical center divider separating the two routes cleanly
    if (tRight > 0.01) {
      g.line([960, 115, 960, 795], P.axis, 1.6, tRight * 0.48, false, false, true);
    }

    // LEFT HALF (x = 495): Route 1 · Direct Calculus
    safeText(g, 'Route 1 · Direct Calculus', 495, 108, 28, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    if (tStep1 > 0.01) {
      g.tex(
        `\\mathbb{E}[X] = \\int_{a}^{b} x \\cdot \\frac{1}{b - a}\\,dx`,
        495,
        215,
        34,
        'formula',
        {a: clamp(tStep1 * 1.4), write: tStep1, glow: 8},
      );
    }
    if (tStep2 > 0.01) {
      g.tex(
        `= \\frac{1}{b - a}\\left[\\frac{x^2}{2}\\right]_{a}^{b} = \\frac{b^2 - a^2}{2(b - a)}`,
        495,
        352,
        33,
        'formula',
        {color: P.lightCyan, a: clamp(tStep2 * 1.4), write: tStep2, glow: 6},
      );
    }
    if (tStep3 > 0.01) {
      g.tex(
        `= \\frac{\\textcolor{${P.coral}}{(b - a)}(b + a)}{2\\textcolor{${P.coral}}{(b - a)}}`,
        495,
        494,
        36,
        'formula',
        {color: P.white, a: clamp(tStep3 * 1.4), write: tStep3, glow: 8},
      );
    }
    if (tStep4 > 0.01) {
      g.tex(`\\mathbb{E}[X] = \\textcolor{${P.gold}}{\\frac{a + b}{2}}`, 495, 658, 44, 'formula', {
        a: clamp(tStep4 * 1.4),
        write: tStep4,
        glow: 12,
      });
    }

    // RIGHT HALF (x = 1430): Route 2 · Pure Geometric Symmetry
    if (tRight > 0.01) {
      safeText(g, 'Route 2 · Symmetry', 1430, 108, 28, 'anchor', {
        color: P.gold,
        a: tRight,
        weight: 700,
      });

      const axR = createAxes2D({
        x0: 1055,
        x1: 1805,
        y0: 515,
        y1: 215,
        xRange: [0, 6.0],
        yRange: [0, 0.42],
      });
      drawAxes2D(g, axR, {
        a: tRight * 0.9,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0.08,
      });

      const aV = 1.0;
      const bV = 5.0;
      const midV = 3.0;
      const hV = 0.25;

      // Two perfectly symmetric halves of the Uniform[a, b] rectangle
      drawShadedStrip(g, axR, aV, midV, hV, P.cyan, {
        fillAlpha: mix(0.24, 0.34, tMirror),
        a: tRight,
        lineColor: P.cyan,
        st: 3.0,
        glow: 9,
      });
      drawShadedStrip(g, axR, midV, bV, hV, P.green, {
        fillAlpha: mix(0.24, 0.34, tMirror),
        a: tRight,
        lineColor: P.green,
        st: 3.0,
        glow: 9,
      });
      g.line([axR.x0, axR.y0, axR.px(aV), axR.y0], P.cyan, 2.8, tRight * 0.8);
      g.line([axR.px(bV), axR.y0, axR.x1, axR.y0], P.green, 2.8, tRight * 0.8);

      // Endpoint ticks a and b
      g.line([axR.px(aV), axR.y0 - 6, axR.px(aV), axR.y0 + 8], P.white, 2.2, tRight);
      g.line([axR.px(bV), axR.y0 - 6, axR.px(bV), axR.y0 + 8], P.white, 2.2, tRight);
      g.tex(`a`, axR.px(aV), axR.y0 + 36, 30, 'formula', {color: P.white, a: tRight});
      g.tex(`b`, axR.px(bV), axR.y0 + 36, 30, 'formula', {color: P.white, a: tRight});

      // Mirror-symmetry curved arrows comparing left and right halves
      if (tMirror > 0.01) {
        const yArc = axR.py(hV) - 18;
        drawCalloutArc(g, [axR.px(2.0), yArc], [axR.px(4.0), yArc], {
          bend: -0.26,
          color: P.gold,
          st: 2.6,
          a: tMirror * 0.92,
          t: tMirror,
          arrow: true,
          glow: 8,
        });
        safeText(g, 'Identical Halves', axR.px(midV), 232, 23, 'anchor', {
          color: P.gold,
          a: tMirror,
          weight: 700,
        });
      }

      // Golden fulcrum dropping right under the exact midpoint (a + b) / 2
      if (tFulc > 0.01) {
        const mx = axR.px(midV);
        const dropY = mix(axR.y0 + 34, axR.y0 + 2, ease(tFulc));
        g.line([mx, axR.y0, mx, axR.py(hV)], P.gold, 2.8, tFulc * 0.95, false, false, true, 10);
        drawFulcrumTriangle(g, mx, dropY, 68, 62, P.gold, {a: tFulc, glow: 12});
        drawRing(g, mx, axR.y0, 12, P.gold, {st: 2.4, a: tFulc, glow: 10});
        if (tMidLbl > 0.01) {
          g.tex(`\\textcolor{${P.gold}}{\\frac{a + b}{2}}`, mx, 648, 36, 'formula', {
            a: tMidLbl,
            glow: 10,
          });
        }
      }

      if (tZeroInt > 0.01) {
        safeText(g, 'Symmetry → Zero Integration', 1430, 762, 25, 'anchor', {
          color: P.green,
          a: tZeroInt,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s16: Uniform Variance & Standard Deviation (4181f = 69.7s)
  // =========================================================================
  s16_uniform_variance_std: (g, b) => {
    const intro = b.intro(0.5);
    const tDef = onAt(b, 664, 110); // "var of X equals the integral from a to b..." (664..1273)
    const tSub = onAt(b, 1460, 100); // "u equals x minus the midpoint" (1463..1615)
    const tShift = ease(onAt(b, 1640, 180)); // "shifting the interval symmetrically... minus half of b minus a" (1643..2004)
    const tU2 = onAt(b, 2096, 72); // "integrate u squared" (2098..2158)
    const tU3 = onAt(b, 2240, 72); // "is u cubed over three" (2243..2323)
    const tResSwap = onAt(b, 2742, 68); // "quantity b minus a squared divided by twelve" (2782..2924: derOut 2742..2772, resIn 2780..2810)
    const tStd = onAt(b, 3074, 72); // "standard deviation sigma" (3074..3168: shiftLblOut 3074..3106, stdBraceIn 3114..3146)
    const tStdEq = onAt(b, 3127, 90); // "sigma, equal to b minus a divided by the square root of twelve" (3127..3480)
    const tSanity1 = onAt(b, 3575, 52); // "sigma has the exact same physical units as X" (3575..3762)
    const tSanity2 = onAt(b, 3823, 52); // "scales strictly linearly with the width" (3823..3965)
    const tScaleCheck = ease(onAt(b, 3825, 280)); // "scales strictly linearly with the width b minus a" (3823..4171, finishes 4105 <= 4166)
    const tRatio = onAt(b, 3912, 64); // "with the width b minus a" (3912..4049, finishes 3976 <= 4166)

    // Centered translation u = x - (a+b)/2 followed by gentle linear-scaling proof for sigma vs (b - a)
    const baseL = 3.4;
    const curL = mix(baseL, 4.4, tScaleCheck);
    const halfL = curL * 0.5;
    const center = mix(2.7, 0.0, tShift);
    const leftX = center - halfL;
    const rightX = center + halfL;
    const hVal = 1 / curL;
    const sigma = curL / Math.sqrt(12); // exact std = (b - a) / sqrt(12)

    // Left Hero Stage: Centering Shift + u^2 Weighted Lobes + Sigma vs Width Braces
    const ax = createAxes2D({
      x0: 130,
      x1: 1015,
      y0: 555,
      y1: 175,
      xRange: [-3.1, 5.1],
      yRange: [0, 0.48],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0.08,
    });

    // Vertical origin reference axis at u = 0
    const xZero = ax.px(0);
    g.line([xZero, ax.y0, xZero, ax.y1 + 10], P.gloss, 2.0, intro * 0.72, false, false, true);
    g.tex(`0`, xZero, ax.y0 + 36, 26, 'formula', {color: P.gloss, a: intro * 0.9});

    // Translating Uniform slab (always area = 1)
    drawShadedStrip(g, ax, leftX, rightX, hVal, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.24,
      a: intro,
      lineColor: P.cyan,
      st: 3.4,
      glow: 10,
    });

    // Midpoint vertical guide inside slab
    const xMid = ax.px(center);
    g.line([xMid, ax.y0, xMid, ax.py(hVal)], P.gold, 2.2, intro * 0.85, false, false, true, 6);

    // Curved translation arrow during shift (fades cleanly before sigma brace enters!)
    const [shiftLblOut, stdBraceIn] = phaseSwap(tStd);
    if (tShift > 0.05 && shiftLblOut > 0.01) {
      const sa = ease(clamp(tShift * 2.2)) * shiftLblOut;
      drawCalloutArc(g, [ax.px(2.7), 232], [ax.px(0.15), 232], {
        bend: -0.24,
        color: P.gold,
        st: 2.6,
        a: sa * 0.92,
        t: clamp(tShift * 1.5),
        arrow: true,
        glow: 8,
      });
      g.tex(`u = x - \\frac{a + b}{2}`, ax.px(1.4), 160, 30, 'formula', {
        color: P.gold,
        a: sa,
        glow: 8,
      });
    }

    // Endpoint ticks & labels: clean phaseSwap from (a, b) -> (-(b-a)/2, +(b-a)/2)
    const sxL = ax.px(leftX);
    const sxR = ax.px(rightX);
    g.line([sxL, ax.y0 - 6, sxL, ax.y0 + 8], P.white, 2.2, intro);
    g.line([sxR, ax.y0 - 6, sxR, ax.y0 + 8], P.white, 2.2, intro);

    const [abOut, symIn] = phaseSwap(tShift);
    if (abOut > 0.01) {
      g.tex(`a`, sxL, ax.y0 + 36, 30, 'formula', {color: P.white, a: intro * abOut});
      g.tex(`b`, sxR, ax.y0 + 36, 30, 'formula', {color: P.white, a: intro * abOut});
    }
    if (symIn > 0.01) {
      g.tex(`-\\frac{b-a}{2}`, sxL, ax.y0 + 42, 24, 'formula', {color: P.lightCyan, a: symIn});
      g.tex(`+\\frac{b-a}{2}`, sxR, ax.y0 + 42, 24, 'formula', {color: P.lightCyan, a: symIn});
    }

    // Symmetric u^2 parabola & weighted variance lobes u^2 / (b - a) once centered
    if (tU2 > 0.01) {
      const u2Scaled = (u: number): number => 0.095 * u * u;
      const u2Weighted = (u: number): number => (u * u) / (curL * 3.8);
      drawCurve2D(g, ax, u2Scaled, {
        color: P.coral,
        st: 3.0,
        a: tU2 * 0.88,
        t: tU2,
        glow: 8,
        xMin: -halfL - 0.15,
        xMax: halfL + 0.15,
        steps: 80,
      });
      drawShadedArea(g, ax, u2Weighted, -halfL, halfL, P.green, {
        fillAlpha: 0.34,
        a: tU2,
        lineColor: P.green,
        st: 2.8,
        glow: 10,
      });
    }

    // Curly Braces comparing Standard Deviation sigma = (b-a)/sqrt(12) vs Full Width (b - a)
    if (stdBraceIn > 0.01) {
      // Highlighted [0, sigma] golden strip inside the Uniform plateau
      drawShadedStrip(g, ax, 0, sigma, hVal, P.gold, {
        fillAlpha: 0.42,
        a: stdBraceIn,
        lineColor: P.gold,
        st: 2.6,
        glow: 12,
      });

      // Upper curly brace over [0, sigma]
      const syBraceUp = ax.py(hVal) - 18;
      drawBrace(g, ax.px(0), ax.px(sigma), syBraceUp, {
        dir: 'up',
        depth: 16,
        color: P.gold,
        st: 2.4,
        a: stdBraceIn,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{\\sigma} = \\frac{b - a}{\\sqrt{12}}`, ax.px(sigma * 0.5) + 46, syBraceUp - 58, 30, 'formula', {
        a: stdBraceIn,
        glow: 10,
      });

      // Lower curly brace spanning entire width b - a cleanly below endpoint labels
      drawBrace(g, sxL, sxR, 668, {
        dir: 'down',
        depth: 18,
        color: P.cyan,
        st: 2.4,
        a: stdBraceIn,
        glow: 8,
      });
      g.tex(`\\text{Width} = \\textcolor{${P.cyan}}{b - a}`, xZero, 738, 30, 'formula', {
        color: P.white,
        a: stdBraceIn,
        glow: 6,
      });
    }

    // Right Derivation Stage (x = 1485, generous clean gutter from ax.x1 = 1015)
    safeText(g, 'Uniform Variance & Std', 1485, 104, 27, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    const [derOut, resIn] = phaseSwap(tResSwap);

    // Phase A: Definition -> Centering Substitution -> Symmetric u^3 / 3 Integration
    if (tDef > 0.01 && derOut > 0.01) {
      g.tex(
        `\\operatorname{var}(X) = \\int_{a}^{b} \\left(x - \\frac{a+b}{2}\\right)^2 \\frac{dx}{b - a}`,
        1485,
        210,
        29,
        'formula',
        {a: clamp(tDef * 1.4) * derOut, write: tDef, glow: 8},
      );
    }
    if (tSub > 0.01 && derOut > 0.01) {
      g.tex(
        `u = x - \\frac{a+b}{2} \\;\\in\\; \\left[-\\frac{b-a}{2},\\; \\frac{b-a}{2}\\right]`,
        1485,
        360,
        28,
        'formula',
        {color: P.gold, a: clamp(tSub * 1.4) * derOut, write: tSub, glow: 8},
      );
    }
    if (tU3 > 0.01 && derOut > 0.01) {
      g.tex(
        `= \\frac{1}{b - a}\\left[\\frac{u^3}{3}\\right]_{-(b-a)/2}^{(b-a)/2}`,
        1485,
        516,
        34,
        'formula',
        {color: P.lightCyan, a: clamp(tU3 * 1.4) * derOut, write: tU3, glow: 8},
      );
    }

    // Phase B: Iconic Final Formulas & Physical Sanity Checks
    if (resIn > 0.01) {
      g.tex(
        `\\operatorname{var}(X) = \\textcolor{${P.green}}{\\frac{(b - a)^2}{12}}`,
        1485,
        228,
        44,
        'formula',
        {a: resIn, glow: 12},
      );
    }
    if (tStdEq > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma} = \\frac{b - a}{\\sqrt{12}}`,
        1485,
        388,
        44,
        'formula',
        {a: clamp(tStdEq * 1.4), write: tStdEq, glow: 12},
      );
    }
    if (tSanity1 > 0.01) {
      drawGlowDot(g, 1265, 542, 7.0, P.green, {a: tSanity1, glow: 10});
      safeText(g, 'Same Units as X', 1295, 542, 25, 'anchor', {
        color: P.green,
        a: tSanity1,
        align: 'left',
        weight: 700,
      });
    }
    if (tSanity2 > 0.01) {
      drawGlowDot(g, 1265, 624, 7.0, P.gold, {a: tSanity2, glow: 10});
      safeText(g, 'Linear in Width (b - a)', 1295, 624, 25, 'anchor', {
        color: P.gold,
        a: tSanity2,
        align: 'left',
        weight: 700,
      });
    }
    if (tRatio > 0.01) {
      g.tex(
        `\\frac{\\sigma}{b - a} = \\frac{1}{\\sqrt{12}} \\approx 0.289`,
        1485,
        742,
        32,
        'formula',
        {color: P.lightCyan, a: clamp(tRatio * 1.4), write: tRatio, glow: 8},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
