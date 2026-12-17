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
  windowAt,
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Exact Analytical Models & Pure-Geometry Helpers (Pure #000000, ZERO g.rect())
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Exact normalized Gaussian PDF N(mu, sigma^2) with unit total area. */
function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/**
 * Exact deterministic damped sequence around target a = 2.2 (shared by s17 & s18):
 * - n = 5 dips briefly near a (+0.11), then n = 6, 7, 8 wander back outside (+0.68, -0.58, +0.50).
 * - Exact cutoffs:
 *     eps = 0.44 -> n0 = 9  (|d_8| = 0.50 > 0.44, all n >= 9 <= 0.38)
 *     eps = 0.25 -> n0 = 14 (|d_13| = 0.27 > 0.25, all n >= 14 <= 0.22)
 *     eps = 0.15 -> n0 = 20 (|d_19| = 0.16 > 0.15, all n >= 20 <= 0.13)
 */
const SEQ_TARGET_A = 2.2;
const SEQ_DEVS: readonly number[] = [
  1.58, -1.26, 0.94, -0.78, 0.11, 0.68, -0.58, 0.5, -0.38, 0.34, -0.31, 0.28, -0.27, 0.22, -0.2,
  0.19, -0.18, 0.17, -0.16, 0.13, -0.11, 0.1, -0.09, 0.08, -0.07,
];

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on Axes2D (ZERO g.rect()). */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 64,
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
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 6, Math.min(yBase, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, clamp(a * 0.96), true, false, glow);
    }
  }
}

/** Pure g.poly quadrilateral fill (ZERO g.rect()). */
function drawQuadFill(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.16,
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
  if (a <= 0.006 || x1 - x0 < 2) return;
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
  g.line([x0, yT, x1, yT], color, 2.0, clamp(a * 0.94), false, true, false, glow);
  g.line([x1, yT, x1, yB], color, 2.6, clamp(a * 0.98), false, true, false, glow);
}

/** Crisp 3B1B lollipop PMF stem (vertical shaft + luminous cap dot). */
function drawStem(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  color: string,
  {
    a = 1,
    st = 5.0,
    dotR = 8.2,
    glow = 12,
    grow = 1,
  }: {a?: number; st?: number; dotR?: number; glow?: number; grow?: number} = {},
): void {
  const gAmt = clamp(grow);
  if (a <= 0.006 || gAmt <= 0.006) return;
  const sx = ax.px(xVal);
  const sy0 = ax.py(ax.yRange[0]);
  const sy1 = mix(sy0, ax.py(yVal), gAmt);
  if (Math.abs(sy0 - sy1) > 1.5) {
    g.line([sx, sy0, sx, sy1], color, st, clamp(a * 0.95), false, true, false, glow * 0.7);
  }
  drawGlowDot(g, sx, sy1, dotR * Math.min(1, 0.45 + 0.55 * gAmt), color, {
    a: clamp(a),
    glow,
    core: P.white,
    coreRatio: 0.36,
    main: true,
  });
}

/** Crisp 3B1B triangular balance fulcrum with apex at (cx, tipY). */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const h = size * 0.92;
  const halfW = size * 0.68;
  g.poly(
    [
      [cx, tipY + 1],
      [cx - halfW, tipY + h],
      [cx + halfW, tipY + h],
    ],
    {fill: color, fillAlpha: 0.34, line: color, st: 2.4, a: clamp(a), glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 4.4, color, {a: clamp(a), glow});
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
  drawRing(g, cx, cy, r, color, {st: 2.2, a: clamp(a * 0.9), glow});
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Vertical caliper measuring span [yTop, yBot] at horizontal position x. */
function drawVerticalCaliper(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  color: string,
  {jawW = 9, a = 1, st = 2.2, glow = 8}: {jawW?: number; a?: number; st?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || Math.abs(yBot - yTop) < 4) return;
  g.line([x, yTop, x, yBot], color, st, clamp(a), false, true, false, glow);
  g.line([x - jawW, yTop, x + jawW, yTop], color, st, clamp(a), false, true, false, glow);
  g.line([x - jawW, yBot, x + jawW, yBot], color, st, clamp(a), false, true, false, glow);
}

/** 3D density funnel helper for s20: sigma shrinks cleanly along depth v in [0, 5]. */
function funnelSigma(v: number, squeeze = 0): number {
  const base = 1.38 / (1 + 0.68 * v);
  return base * mix(1.0, 0.72, squeeze * clamp(v / 4.2));
}

function funnelZ(u: number, v: number, squeeze = 0): number {
  return Math.min(2.14, 1.82 * normalPdf(u, 0, funnelSigma(v, squeeze)));
}

/** Smooth approximation to tail probability P(|N(0, sigma^2)| >= eps) via Abramowitz-Stegun erfc. */
function twoTailNormalProb(eps: number, sigma: number): number {
  const x = eps / (sigma * Math.SQRT2);
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return clamp(poly * Math.exp(-x * x));
}

// ---------------------------------------------------------------------------
// Act 3 Scenes (s17..s24) — Deterministic Limits, Convergence in Probability,
// 3D Density Funnel (#2), Nested Quantifiers, Heavy-Spike & Question Hold #2
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s17: Deterministic Sequence Convergence & The Golden Epsilon Corridor
  // frames=3636, speechFrames=3597, holdFrames=0, maxAnimFinish<=3582
  // =========================================================================
  s17_deterministic_sequence_picture: (g, b) => {
    const intro = b.intro(0.5);
    const tGoal = onAt(b, 538, 84); // SEG 02: "sequence of random variables to converge to a number"
    const tWarmup = onAt(b, 781, 78); // SEG 03: "As a warm up Tsitsiklis starts with ordinary real numbers"
    const tAxes = onAt(b, 928, 72); // SEG 03: "real numbers, a sequence"
    const tA1 = onAt(b, 1004, 48); // SEG 03: "a sub one"
    const tA2 = onAt(b, 1078, 48); // SEG 03: "a sub two"
    const tA3 = onAt(b, 1127, 48); // SEG 03: "a sub three"
    const tConvSym = onAt(b, 1297, 78); // SEG 04: "saying that a_n converges to a target number a"
    const tTargetLine = onAt(b, 1387, 84); // SEG 04: "target number a"
    const tPlotRest = onAt(b, 1510, 290); // SEG 05: "As index n increases, plotted values a_n move closer"
    const tEarlyTagOut = offAt(b, 1510, 54); // fade out individual a_1, a_2, a_3 tags as full sequence unfolds
    const tWanderPulse = windowAt(b, 2005, 2245, 42, 42); // SEG 06: "not merely drop near a briefly and wander away"
    const tStayClose = onAt(b, 2272, 96); // SEG 07: "get close to a and stay close forever afterward"
    const tBand = onAt(b, 2592, 108); // SEG 08: "draw a golden horizontal band from a - eps up to a + eps"
    const tBandLbls = onAt(b, 2728, 84); // SEG 08: "from a minus epsilon up to a plus epsilon"
    const tEarlyCoral = onAt(b, 2933, 90); // SEG 09: "Early values may bounce above or below that strip"
    const tCutoff = onAt(b, 3169, 108); // SEG 10: "eventually every term enters the band and stays inside"
    const tStayFinal = onAt(b, 3461, 96); // SEG 10: "and stays inside forever" (settles 3557 <= 3582)

    // ---- TOP HEADER (clean phaseSwap when warm-up begins) ----
    const [hdr1Out, hdr2In] = phaseSwap(tWarmup);
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Digression Two  ·  What Convergence Means', 960, 54, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Warm-Up  ·  Deterministic Sequence Convergence', 960, 54, 34, 'anchor', {
        color: P.cyan,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- TOP FORMULA SLOT (y = 138): Strictly Disjoint phaseSwap Chain ----
    const [goalOut, seqIn] = phaseSwap(tWarmup);
    const [seqOut, convIn] = phaseSwap(tConvSym);
    const [convOut, bandEqIn] = phaseSwap(tCutoff);

    if (tGoal > 0.005 && goalOut > 0.005) {
      g.tex(
        `\\text{Goal:}\\quad \\textcolor{${P.gold}}{Y_1,\\,Y_2,\\,Y_3,\\,\\dots} \\;\\xrightarrow{\\;?\\;}\\; \\textcolor{${P.cyan}}{a}`,
        960,
        138,
        36,
        'formula',
        {color: P.white, a: clamp(tGoal * 1.4) * goalOut, write: tGoal, glow: 10},
      );
    }
    if (seqIn > 0.005 && seqOut > 0.005) {
      g.tex(
        `\\text{Real Numbers:}\\quad \\textcolor{${P.cyan}}{a_1,\\;a_2,\\;a_3,\\;\\dots}`,
        960,
        138,
        36,
        'formula',
        {color: P.white, a: seqIn * seqOut, glow: 10},
      );
    }
    if (convIn > 0.005 && convOut > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{a_n} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{a} \\qquad (n \\to \\infty)`,
        960,
        138,
        38,
        'formula',
        {color: P.white, a: convIn * convOut, glow: 12},
      );
    }
    if (bandEqIn > 0.005) {
      g.tex(
        `\\text{Eventually:}\\quad \\textcolor{${P.gold}}{a - \\epsilon} \\;\\le\\; \\textcolor{${P.green}}{a_n} \\;\\le\\; \\textcolor{${P.gold}}{a + \\epsilon} \\qquad (\\forall\\,n \\ge n_0)`,
        960,
        138,
        34,
        'formula',
        {color: P.white, a: bandEqIn, glow: 12},
      );
    }

    // ---- HERO 2D SEQUENCE STAGE (x0 = 230..1720, y0 = 720, y1 = 232) ----
    const ax = createAxes2D({
      x0: 230,
      x1: 1720,
      y0: 720,
      y1: 232,
      xRange: [0, 26],
      yRange: [0, 4.4],
    });
    const epsVal = 0.44;
    const pyA = ax.py(SEQ_TARGET_A);
    const pyTop = ax.py(SEQ_TARGET_A + epsVal);
    const pyBot = ax.py(SEQ_TARGET_A - epsVal);

    if (tAxes > 0.005) {
      drawAxes2D(g, ax, {
        a: tAxes * 0.92,
        gridAlpha: 0,
        xTicks: [5, 10, 15, 20, 25],
        yTicks: [],
      });
      g.tex(`\\textcolor{${P.gloss}}{n}`, ax.x1 + 42, ax.y0, 27, 'formula', {a: tAxes * 0.92});
      g.tex(`\\textcolor{${P.cyan}}{a_n}`, ax.x0, ax.y1 - 38, 28, 'formula', {a: tAxes * 0.95, glow: 8});
    }

    // Golden Horizontal Corridor [a - eps, a + eps] (SEG 08)
    if (tBand > 0.005) {
      const uB = ease(tBand);
      const xBandEnd = mix(ax.x0, ax.x1, uB);
      drawQuadFill(g, ax.x0, pyTop, xBandEnd, pyBot, P.gold, {fillAlpha: 0.14, a: tBand});
      g.line([ax.x0, pyTop, xBandEnd, pyTop], P.gold, 2.6, tBand * 0.92, false, true, false, 10);
      g.line([ax.x0, pyBot, xBandEnd, pyBot], P.gold, 2.6, tBand * 0.92, false, true, false, 10);

      if (tBandLbls > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, ax.x0 - 18, pyTop - 4, 24, 'formula', {
          align: 'right',
          a: clamp(tBandLbls * 1.4),
          write: tBandLbls,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, ax.x0 - 18, pyBot + 4, 24, 'formula', {
          align: 'right',
          a: clamp(tBandLbls * 1.4),
          write: tBandLbls,
          glow: 8,
        });
        // Vertical half-width caliper on the right edge measuring epsilon cleanly
        const xCal = ax.x1 + 26;
        drawVerticalCaliper(g, xCal, pyTop, pyA, P.gold, {jawW: 8, a: tBandLbls * 0.92, st: 2.2, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{\\epsilon}`, xCal + 26, (pyTop + pyA) * 0.5, 25, 'formula', {
          a: tBandLbls,
          glow: 8,
        });
      }
    }

    // Target horizontal line at height a (dashed, arrow=false!)
    if (tTargetLine > 0.005) {
      const xEnd = mix(ax.x0, ax.x1, ease(tTargetLine));
      g.line([ax.x0, pyA, xEnd, pyA], P.cyan, 2.6, tTargetLine * 0.9, false, true, true, 10);
      g.tex(`\\textcolor{${P.cyan}}{a}`, ax.x0 - 22, pyA, 28, 'formula', {
        align: 'right',
        a: tTargetLine,
        glow: 10,
      });
    }

    // Vertical cutoff curtain at n0 = 9 (SEG 10)
    const n0 = 9;
    if (tCutoff > 0.005) {
      const pxN0 = ax.px(n0 - 0.45);
      const yCur = mix(ax.y1 + 10, ax.y0, ease(tCutoff));
      g.line([pxN0, ax.y1 + 10, pxN0, yCur], P.green, 2.8, tCutoff * 0.88, false, true, true, 10);
      drawQuadFill(g, pxN0, pyTop, ax.x1, pyBot, P.green, {fillAlpha: 0.1, a: tCutoff});
      g.tex(`\\textcolor{${P.green}}{n_0}`, pxN0, ax.y1 - 8, 28, 'formula', {
        a: clamp(tCutoff * 1.4),
        write: tCutoff,
        glow: 10,
      });
    }

    // Soft polyline connecting visible sequence dots
    const visiblePts: Point[] = [];
    for (let idx = 0; idx < SEQ_DEVS.length; idx++) {
      const n = idx + 1;
      let pA = 0;
      if (n === 1) pA = tA1;
      else if (n === 2) pA = tA2;
      else if (n === 3) pA = tA3;
      else pA = ease(clamp(tPlotRest * 1.35 - ((idx - 3) / (SEQ_DEVS.length - 3)) * 0.35));
      if (pA > 0.12) {
        visiblePts.push([ax.px(n), ax.py(SEQ_TARGET_A + SEQ_DEVS[idx])]);
      }
    }
    if (visiblePts.length >= 2) {
      g.path(visiblePts, P.lightCyan, 1.5, 0.34, false, false, 0);
    }

    // Sequence Dots a_n with smooth crossfades (coral outside / emerald inside after n0!)
    const [earlyCyan, earlyCoral] = crossfade(tEarlyCoral);
    const [tailCyan, tailGreen] = crossfade(tCutoff);
    const stayBoost = mix(1.0, 1.18, ease(tStayClose));

    SEQ_DEVS.forEach((dev, idx) => {
      const n = idx + 1;
      let prog = 0;
      if (n === 1) prog = ease(tA1);
      else if (n === 2) prog = ease(tA2);
      else if (n === 3) prog = ease(tA3);
      else prog = ease(clamp(tPlotRest * 1.35 - ((idx - 3) / (SEQ_DEVS.length - 3)) * 0.35));
      if (prog <= 0.008) return;

      const sx = ax.px(n);
      const sy = ax.py(SEQ_TARGET_A + dev);
      const outside = Math.abs(dev) > epsVal;
      const inTail = n >= n0;

      // Vertical drop whisker to target line a (subtle)
      if (tTargetLine > 0.005) {
        g.line([sx, pyA, sx, sy], P.axis, 1.1, prog * tTargetLine * 0.32);
      }

      if (outside) {
        if (earlyCyan > 0.008) {
          drawGlowDot(g, sx, sy, 6.8 * prog, P.cyan, {a: prog * earlyCyan, glow: 10});
        }
        if (earlyCoral > 0.008) {
          drawGlowDot(g, sx, sy, 7.6 * prog, P.coral, {a: prog * earlyCoral, glow: 14});
          drawRing(g, sx, sy, 12.5, P.coral, {st: 1.8, a: prog * earlyCoral * 0.65, glow: 6});
        }
      } else if (inTail) {
        const rDot = 6.6 * stayBoost * prog;
        if (tailCyan > 0.008) {
          drawGlowDot(g, sx, sy, rDot, P.cyan, {a: prog * tailCyan, glow: 10});
        }
        if (tailGreen > 0.008) {
          drawGlowDot(g, sx, sy, rDot * 1.08, P.green, {a: prog * tailGreen, glow: 13});
        }
      } else {
        // n = 5 brief dip near a before bouncing out again
        drawGlowDot(g, sx, sy, 6.8 * prog, P.cyan, {a: prog, glow: 10});
      }

      // Brief opening labels a_1, a_2, a_3 (fade cleanly before full plot populates)
      if (n <= 3 && tEarlyTagOut > 0.008) {
        const dy = dev >= 0 ? -28 : 28;
        g.tex(`\\textcolor{${P.cyan}}{a_${n}}`, sx, sy + dy, 24, 'formula', {
          a: prog * tEarlyTagOut,
          glow: 6,
        });
      }
    });

    // SEG 06 visual emphasis: brief dip at n = 5 then wander away at n = 6!
    if (tWanderPulse > 0.008) {
      const p5x = ax.px(5);
      const p5y = ax.py(SEQ_TARGET_A + SEQ_DEVS[4]);
      const p6x = ax.px(6);
      const p6y = ax.py(SEQ_TARGET_A + SEQ_DEVS[5]);
      drawRing(g, p5x, p5y, 16, P.gold, {st: 2.2, a: tWanderPulse, glow: 10});
      drawCalloutArc(g, [p5x + 12, p5y - 12], [p6x - 8, p6y + 14], {
        bend: -0.25,
        color: P.coral,
        st: 2.4,
        a: tWanderPulse,
        arrow: true,
        glow: 10,
      });
      safeText(g, 'Brief Dip, Then Wanders Away', p6x + 215, p6y - 26, 22, 'anchor', {
        color: P.coral,
        a: tWanderPulse,
        weight: 700,
      });
    }

    // Bottom clean summary under the tail (y = 804 << 885!)
    if (tStayFinal > 0.005) {
      const bx0 = ax.px(n0 - 0.35);
      const bx1 = ax.px(25.2);
      drawBrace(g, bx0, bx1, 766, {dir: 'down', depth: 15, color: P.green, st: 2.2, a: tStayFinal, glow: 8});
      safeText(g, 'Every Term Enters and Stays Forever', (bx0 + bx1) * 0.5, 816, 24, 'anchor', {
        color: P.green,
        a: tStayFinal,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s18: Translating the Corridor Into Formal Epsilon-n0 Quantifiers
  // frames=3674, speechFrames=3635, holdFrames=0, maxAnimFinish<=3620
  // =========================================================================
  s18_deterministic_epsilon_n0: (g, b) => {
    const intro = b.intro(0.5);
    const tForAllEps = onAt(b, 571, 84); // SEG 02: "for every epsilon greater than zero"
    const tEventQ = onAt(b, 830, 66); // SEG 03: "what does the everyday word eventually mean"
    const tExistsN0 = onAt(b, 1066, 96); // SEG 04: "there exists a cutoff time n_0 such that for all n >= n_0"
    const tInsideLbl = onAt(b, 1530, 66); // SEG 05: "staying inside a - eps to a + eps"
    const tAbsRule = onAt(b, 1753, 96); // SEG 05: "|a_n - a| <= epsilon"
    const tCombine = onAt(b, 2041, 90); // SEG 06: "Putting those pieces together yields textbook definition"
    const tPinch1 = onAt(b, 2452, 160); // SEG 07: "pinch epsilon narrower and narrower" (0.44 -> 0.25, n0: 9 -> 14)
    const tPinch2 = onAt(b, 2820, 340); // SEG 08-09: "thinnest strip ... n0 slides rightward" (0.25 -> 0.15, n0: 14 -> 20, ends 3160)
    const tWaitArrow = onAt(b, 3025, 110); // SEG 09: "vertical cutoff curtain n_0 slides rightward"
    const tReadyRand = onAt(b, 3504, 96); // SEG 10: "ready to bring randomness onto the stage" (settles 3600 <= 3620)

    safeText(g, 'Formal Limit  ·  Translating the Corridor', 960, 54, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER INTERACTIVE CORRIDOR STAGE (y = 122..538) ----
    const ax = createAxes2D({
      x0: 230,
      x1: 1720,
      y0: 526,
      y1: 126,
      xRange: [0, 26],
      yRange: [0, 4.4],
    });

    const uP1 = ease(tPinch1);
    const uP2 = ease(tPinch2);
    const curEps = mix(mix(0.44, 0.25, uP1), 0.15, uP2);
    const curN0 = mix(mix(9, 14, uP1), 20, uP2);

    const pyA = ax.py(SEQ_TARGET_A);
    const pyTop = ax.py(SEQ_TARGET_A + curEps);
    const pyBot = ax.py(SEQ_TARGET_A - curEps);
    const pxN0 = ax.px(curN0 - 0.45);

    drawAxes2D(g, ax, {
      a: intro * 0.9,
      gridAlpha: 0,
      xTicks: [5, 10, 15, 20, 25],
      yTicks: [],
    });
    g.tex(`\\textcolor{${P.gloss}}{n}`, ax.x1 + 40, ax.y0, 25, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.cyan}}{a_n}`, ax.x0 - 26, ax.y1 - 12, 25, 'formula', {a: intro * 0.92});

    // Golden Horizontal Corridor [a - eps, a + eps] smoothly pinching narrower!
    const bandGlow = mix(8, 15, ease(tForAllEps) * offAt(b, 1040, 54));
    drawQuadFill(g, ax.x0, pyTop, ax.x1, pyBot, P.gold, {fillAlpha: 0.14, a: intro});
    drawQuadFill(g, pxN0, pyTop, ax.x1, pyBot, P.green, {fillAlpha: 0.11, a: intro});
    g.line([ax.x0, pyTop, ax.x1, pyTop], P.gold, 2.6, intro * 0.94, false, true, false, bandGlow);
    g.line([ax.x0, pyBot, ax.x1, pyBot], P.gold, 2.6, intro * 0.94, false, true, false, bandGlow);
    g.line([ax.x0, pyA, ax.x1, pyA], P.cyan, 2.0, intro * 0.78, false, false, true, 6);

    // Clamped left-side labels so a + eps, a, a - eps NEVER collide even at narrowest eps = 0.15!
    const lblTopY = Math.min(pyTop, pyA - 36);
    const lblBotY = Math.max(pyBot, pyA + 36);
    g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, ax.x0 - 18, lblTopY, 22, 'formula', {align: 'right', a: intro, glow: 6});
    g.tex(`\\textcolor{${P.cyan}}{a}`, ax.x0 - 20, pyA, 25, 'formula', {align: 'right', a: intro, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, ax.x0 - 18, lblBotY, 22, 'formula', {align: 'right', a: intro, glow: 6});

    // Live vertical caliper on right edge tracking curEps
    drawVerticalCaliper(g, ax.x1 + 24, pyTop, pyA, P.gold, {jawW: 7, a: intro * 0.9, st: 2.2, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{\\epsilon}`, ax.x1 + 48, (pyTop + pyA) * 0.5, 24, 'formula', {a: intro, glow: 8});

    // Sliding Vertical Cutoff Curtain n_0 (line starts cleanly below label -> 0 stroke crossing!)
    g.line([pxN0, ax.y1 + 40, pxN0, ax.y0], P.cyan, 3.0, intro * 0.95, false, true, true, 12);
    drawGlowDot(g, pxN0, ax.y0, 5.8, P.cyan, {a: intro, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{n_0 = ${Math.round(curN0)}}`, pxN0, ax.y1 + 14, 24, 'formula', {
      a: intro,
      glow: 10,
    });

    // Rightward slide arrow tracking n0's motion during SEG 09
    if (tWaitArrow > 0.005) {
      const xPrev = ax.px(9 - 0.45);
      if (pxN0 - xPrev > 28) {
        g.line([xPrev + 10, ax.y1 + 66, pxN0 - 10, ax.y1 + 66], P.gold, 2.8, tWaitArrow * 0.92, true, true, false, 10);
        safeText(g, 'Slides Rightward', (xPrev + pxN0) * 0.5, ax.y1 + 96, 20, 'gloss', {
          color: P.gold,
          a: tWaitArrow * 0.94,
          weight: 700,
        });
      }
    }

    // Soft polyline + Sequence Dots with smooth continuous coral <-> emerald crossfade (ZERO 1-frame snap!)
    const linePts: Point[] = SEQ_DEVS.map((dev, idx) => [ax.px(idx + 1), ax.py(SEQ_TARGET_A + dev)]);
    g.path(linePts, P.lightCyan, 1.4, intro * 0.3, false, false, 0);

    SEQ_DEVS.forEach((dev, idx) => {
      const n = idx + 1;
      const sx = ax.px(n);
      const sy = ax.py(SEQ_TARGET_A + dev);
      // Smooth continuous blend across the sliding curtain n0 (transition width ~1.2 indices -> zero hard cut!)
      const tailMix = ease(clamp((n - curN0 + 0.65) / 1.1));
      const aCoral = intro * (1 - tailMix);
      const aGreen = intro * tailMix;
      if (aCoral > 0.008) {
        drawGlowDot(g, sx, sy, 6.8, P.coral, {a: aCoral, glow: 10});
      }
      if (aGreen > 0.008) {
        drawGlowDot(g, sx, sy, 7.0, P.green, {a: aGreen, glow: 12});
      }
    });

    // ---- LOWER TRANSLATION & FORMAL TEXTBOOK DEFINITION STAGE (y = 588..855) ----
    g.line([170, 586, 1750, 586], P.axis, 1.2, intro * 0.48, false, false, true);

    const [piecesOut, unifiedIn] = phaseSwap(tCombine);

    // Phase 1 (SEG 02-05): Three Clean Columns Translating Visual Concepts -> Formal Symbols
    if (piecesOut > 0.008) {
      // Hairline column dividers
      if (tEventQ > 0.005) {
        g.line([680, 616, 680, 792], P.axis, 1.2, piecesOut * tEventQ * 0.42, false, false, true);
      }
      if (tInsideLbl > 0.005) {
        g.line([1240, 616, 1240, 792], P.axis, 1.2, piecesOut * tInsideLbl * 0.42, false, false, true);
      }

      // Column 1: Any Corridor Width -> forall eps > 0
      if (tForAllEps > 0.005) {
        safeText(g, 'Any Corridor Width', 420, 634, 24, 'anchor', {
          color: P.gold,
          a: piecesOut * tForAllEps,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.gold}}{\\forall\\,\\epsilon > 0}`, 420, 720, 42, 'formula', {
          a: piecesOut * clamp(tForAllEps * 1.4),
          write: tForAllEps,
          glow: 12,
        });
      }

      // Column 2: Eventually -> exists n0 s.t. forall n >= n0
      if (tEventQ > 0.005) {
        safeText(g, 'Eventually', 960, 634, 24, 'anchor', {
          color: P.cyan,
          a: piecesOut * tEventQ,
          weight: 700,
        });
      }
      if (tExistsN0 > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{\\exists\\,n_0\\;\\text{s.t.}\\;\\forall\\,n \\ge n_0}`, 960, 720, 36, 'formula', {
          a: piecesOut * clamp(tExistsN0 * 1.4),
          write: tExistsN0,
          glow: 12,
        });
      }

      // Column 3: Inside the Strip -> |a_n - a| <= eps
      if (tInsideLbl > 0.005) {
        safeText(g, 'Inside the Corridor', 1500, 634, 24, 'anchor', {
          color: P.green,
          a: piecesOut * tInsideLbl,
          weight: 700,
        });
      }
      if (tAbsRule > 0.005) {
        g.tex(`\\textcolor{${P.green}}{|a_n - a| \\le \\epsilon}`, 1500, 720, 40, 'formula', {
          a: piecesOut * clamp(tAbsRule * 1.4),
          write: tAbsRule,
          glow: 12,
        });
      }
    }

    // Phase 2 (SEG 06-10): Complete Unified Textbook Definition + Live Trade-off Readout
    if (unifiedIn > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{a_n \\to a} \\;\\Longleftrightarrow\\; \\textcolor{${P.gold}}{\\forall\\,\\epsilon > 0},\\;\\textcolor{${P.cyan}}{\\exists\\,n_0}\\;\\text{s.t.}\\;\\textcolor{${P.cyan}}{\\forall\\,n \\ge n_0},\\;\\textcolor{${P.green}}{|a_n - a| \\le \\epsilon}`,
        960,
        680,
        35,
        'formula',
        {color: P.white, a: unifiedIn, glow: 14},
      );
      g.line([360, 734, 1560, 734], P.gold, 1.8, unifiedIn * 0.62, false, false, false, 8);

      // Lower live trade-off -> swaps cleanly to randomness transition cue at SEG 10
      const [tradeOut, randIn] = phaseSwap(tReadyRand);
      if (tPinch1 > 0.005 && tradeOut > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\epsilon \\downarrow} \\quad\\Longrightarrow\\quad \\textcolor{${P.cyan}}{n_0(\\epsilon) \\uparrow} \\qquad \\text{(Tighter Strip, Longer Wait)}`,
          960,
          796,
          28,
          'formula',
          {color: P.gloss, a: unifiedIn * clamp(tPinch1 * 1.8) * tradeOut, glow: 8},
        );
      }
      if (randIn > 0.008) {
        safeText(g, 'Deterministic Limit Locked  ·  Enter Randomness', 960, 796, 26, 'anchor', {
          color: P.gold,
          a: unifiedIn * randIn,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s19: Twisting the Band Definition for Random Variables Y_n
  // frames=3872, speechFrames=3833, holdFrames=0, maxAnimFinish<=3818
  // =========================================================================
  s19_random_variable_band_twist: (g, b) => {
    const intro = b.intro(0.5);
    const tSwapAn = onAt(b, 103, 72); // SEG 01: "each deterministic number a_n"
    const tSwapYn = onAt(b, 234, 84); // SEG 01: "for a random variable capital Y_n"
    const tDetDot = onAt(b, 856, 84); // SEG 03: "a_n sits at one exact dot, either inside or outside"
    const tDetOutGhost = onAt(b, 1075, 72); // SEG 03: "or outside"
    const tDist = onAt(b, 1430, 108); // SEG 04: "Y_n is NOT a single dot, carries a full probability distribution"
    const tTails = onAt(b, 1736, 96); // SEG 05: "tails stretching far beyond any finite band"
    const tHugeN = onAt(b, 2014, 160); // SEG 06: "Even for huge n, tails still assign tiny nonzero probability"
    const tNoLeak = onAt(b, 2465, 90); // SEG 07: "cannot demand entire distribution fit strictly inside"
    const tTwist = onAt(b, 2850, 90); // SEG 08: "Tsitsiklis twists deterministic definition by one clean notch"
    const tConcentrate = onAt(b, 3190, 180); // SEG 09: "more and more probability mass concentrates inside"
    const tOuterZero = onAt(b, 3608, 120); // SEG 10: "probability of falling outside converges smoothly to zero" (settles 3728 <= 3818)

    safeText(g, 'From Deterministic Numbers to Random Variables', 960, 54, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Hairline central spine separating Deterministic Left (x < 960) & Random Variable Right (x > 960)
    g.line([960, 118, 960, 700], P.axis, 1.3, intro * 0.48, false, false, true);

    // ---- LEFT STAGE (x = 120..900): Deterministic Number a_n (Single Exact Dot) ----
    if (tSwapAn > 0.005) {
      safeText(g, 'Deterministic Number', 510, 132, 25, 'anchor', {
        color: P.cyan,
        a: tSwapAn,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{a_n}`, 510, 192, 38, 'formula', {
        a: clamp(tSwapAn * 1.4),
        write: tSwapAn,
        glow: 10,
      });

      const axL = createAxes2D({
        x0: 140,
        x1: 880,
        y0: 494,
        y1: 248,
        xRange: [-3.8, 3.8],
        yRange: [0, 1],
      });
      const epsL = 1.2;
      const pxL = axL.px(-epsL);
      const pxR = axL.px(epsL);
      const pxA = axL.px(0);

      // Golden corridor [a - eps, a + eps]
      drawQuadFill(g, pxL, axL.y1 + 20, pxR, axL.y0, P.gold, {fillAlpha: 0.12, a: tSwapAn});
      g.line([pxL, axL.y1 + 20, pxL, axL.y0], P.gold, 2.6, tSwapAn * 0.9, false, true, false, 8);
      g.line([pxR, axL.y1 + 20, pxR, axL.y0], P.gold, 2.6, tSwapAn * 0.9, false, true, false, 8);
      g.line([axL.x0, axL.y0, axL.x1 + 16, axL.y0], P.gloss, 2.4, tSwapAn * 0.9, true, true);
      g.line([pxA, axL.y0 - 7, pxA, axL.y0 + 7], P.cyan, 2.2, tSwapAn * 0.9);

      g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, pxL, axL.y0 + 36, 22, 'formula', {a: tSwapAn});
      g.tex(`\\textcolor{${P.cyan}}{a}`, pxA, axL.y0 + 36, 24, 'formula', {a: tSwapAn});
      g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, pxR, axL.y0 + 36, 22, 'formula', {a: tSwapAn});

      // Single exact dot inside corridor + brief binary contrast outside
      if (tDetDot > 0.005) {
        const pxIn = axL.px(0.45);
        drawGlowDot(g, pxIn, axL.y0, 9.5 * ease(tDetDot), P.green, {a: tDetDot, glow: 14, main: true});
        g.tex(`\\textcolor{${P.green}}{a_n}`, pxIn, axL.y0 - 38, 28, 'formula', {a: tDetDot, glow: 10});
        safeText(g, 'Inside', pxIn, 316, 22, 'anchor', {color: P.green, a: tDetDot, weight: 700});
      }
      if (tDetOutGhost > 0.005) {
        const pxOut = axL.px(2.45);
        drawRing(g, pxOut, axL.y0, 9.5, P.coral, {st: 2.6, a: tDetOutGhost * 0.85, glow: 8});
        safeText(g, 'Or Outside', pxOut, 316, 22, 'anchor', {
          color: P.coral,
          a: tDetOutGhost * 0.88,
          weight: 700,
        });
        g.tex(`|a_n - a| \\le \\epsilon \\quad\\text{(Binary)}`, 510, 622, 28, 'formula', {
          color: P.gloss,
          a: clamp(tDetOutGhost * 1.4),
          write: tDetOutGhost,
          glow: 6,
        });
      }
    }

    // ---- RIGHT STAGE (x = 1020..1800): Random Variable Y_n (Full Density + Unavoidable Tails) ----
    if (tSwapYn > 0.005) {
      safeText(g, 'Random Variable', 1410, 132, 25, 'anchor', {
        color: P.gold,
        a: tSwapYn,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{Y_n}`, 1410, 192, 38, 'formula', {
        a: clamp(tSwapYn * 1.4),
        write: tSwapYn,
        glow: 10,
      });

      const axR = createAxes2D({
        x0: 1040,
        x1: 1780,
        y0: 494,
        y1: 242,
        xRange: [-3.8, 3.8],
        yRange: [0, 1.15],
      });
      const epsR = 1.2;
      const pxL = axR.px(-epsR);
      const pxR = axR.px(epsR);
      const pxA = axR.px(0);

      // Golden corridor walls
      drawQuadFill(g, pxL, axR.y1 + 14, pxR, axR.y0, P.gold, {fillAlpha: 0.11, a: tSwapYn});
      g.line([pxL, axR.y1 + 14, pxL, axR.y0], P.gold, 2.6, tSwapYn * 0.9, false, true, false, 8);
      g.line([pxR, axR.y1 + 14, pxR, axR.y0], P.gold, 2.6, tSwapYn * 0.9, false, true, false, 8);
      g.line([axR.x0, axR.y0, axR.x1 + 16, axR.y0], P.gloss, 2.4, tSwapYn * 0.9, true, true);
      g.line([pxA, axR.y0 - 7, pxA, axR.y0 + 7], P.cyan, 2.2, tSwapYn * 0.9);

      g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, pxL, axR.y0 + 36, 22, 'formula', {a: tSwapYn});
      g.tex(`\\textcolor{${P.cyan}}{a}`, pxA, axR.y0 + 36, 24, 'formula', {a: tSwapYn});
      g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, pxR, axR.y0 + 36, 22, 'formula', {a: tSwapYn});

      // Live density f_{Y_n}(y) evolving as n grows:
      // Initially sigma = 1.18 (sprawling) -> huge n sigma = 0.64 (tails still nonzero!) -> concentrate sigma = 0.38!
      if (tDist > 0.005) {
        const uHuge = ease(tHugeN);
        const uConc = ease(tConcentrate);
        const curSig = mix(mix(1.18, 0.64, uHuge), 0.38, uConc);
        const curPdf = (x: number) => normalPdf(x, 0, curSig);
        const [midCyan, midGreen] = crossfade(tConcentrate);

        // Central mass inside [a - eps, a + eps]: smooth cyan -> emerald crossfade as mass concentrates!
        if (midCyan > 0.008) {
          drawShadedArea(g, axR, curPdf, -epsR, epsR, P.cyan, {
            fillAlpha: 0.22,
            a: tDist * midCyan,
            steps: 56,
            lineColor: P.cyan,
            st: 3.4,
            glow: 10,
          });
        }
        if (midGreen > 0.008) {
          drawShadedArea(g, axR, curPdf, -epsR, epsR, P.green, {
            fillAlpha: 0.28,
            a: tDist * midGreen,
            steps: 56,
            lineColor: P.green,
            st: 3.8,
            glow: 14,
          });
        }

        // Outer tails beyond a +/- eps: smooth cyan -> blazing coral crossfade at SEG 05!
        const [tailCyan, tailCoral] = crossfade(tTails);
        if (tailCyan > 0.008) {
          drawShadedArea(g, axR, curPdf, -3.75, -epsR, P.cyan, {
            fillAlpha: 0.16,
            a: tDist * tailCyan,
            steps: 36,
            lineColor: P.cyan,
            st: 3.0,
            glow: 6,
          });
          drawShadedArea(g, axR, curPdf, epsR, 3.75, P.cyan, {
            fillAlpha: 0.16,
            a: tDist * tailCyan,
            steps: 36,
            lineColor: P.cyan,
            st: 3.0,
            glow: 6,
          });
        }
        if (tailCoral > 0.008) {
          drawShadedArea(g, axR, curPdf, -3.75, -epsR, P.coral, {
            fillAlpha: 0.42,
            a: tDist * tailCoral,
            steps: 36,
            lineColor: P.coral,
            st: 3.4,
            glow: 14,
          });
          drawShadedArea(g, axR, curPdf, epsR, 3.75, P.coral, {
            fillAlpha: 0.42,
            a: tDist * tailCoral,
            steps: 36,
            lineColor: P.coral,
            st: 3.4,
            glow: 14,
          });
        }

        // Density label f_{Y_n}(y) positioned safely in upper left of right stage
        g.tex(`\\textcolor{${P.cyan}}{f_{Y_n}(y)}`, axR.px(-2.45), axR.y1 + 42, 26, 'formula', {
          a: clamp(tDist * 1.4),
          write: tDist,
          glow: 8,
        });

        // Live index n readout in upper right of plot (same template key -> zero hard cut!)
        if (tHugeN > 0.005) {
          const curN = Math.round(mix(mix(5, 50, uHuge), 250, uConc));
          g.tex(`\\textcolor{${P.gold}}{n = ${curN}}`, axR.px(2.55), axR.y1 + 42, 26, 'formula', {
            a: tHugeN,
            glow: 8,
          });
        }

        // Tiny nonzero tail callout during SEG 06-07 (fades cleanly when twist begins)
        const nonzeroA = tHugeN * offAt(b, 2850, 54);
        if (nonzeroA > 0.008) {
          const tipX = axR.px(1.72);
          const tipY = axR.py(curPdf(1.72));
          drawCalloutArc(g, [axR.px(2.55), axR.y1 + 114], [tipX + 6, tipY - 6], {
            bend: 0.22,
            color: P.coral,
            st: 2.2,
            a: nonzeroA * 0.92,
            arrow: true,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.coral}}{\\text{Tail Prob.} > 0}`, axR.px(2.62), axR.y1 + 94, 21, 'formula', {
            a: nonzeroA,
            glow: 8,
          });
        }
      }

      // Right-column lower status slot (y = 622): phaseSwap impossible "= 0" -> concentrating inside!
      const [leakOut, twistIn] = phaseSwap(tTwist);
      if (tNoLeak > 0.005 && leakOut > 0.008) {
        drawCross(g, 1138, 622, 16, P.coral, {st: 3.4, a: tNoLeak * leakOut, glow: 10});
        g.tex(`\\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\epsilon) = 0} \\quad\\text{(Too Strict)}`, 1442, 622, 26, 'formula', {
          color: P.gloss,
          a: clamp(tNoLeak * 1.4) * leakOut,
          write: tNoLeak,
          glow: 8,
        });
      }
      if (twistIn > 0.008) {
        g.tex(
          `\\textcolor{${P.green}}{P(|Y_n - a| < \\epsilon)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{1}`,
          1410,
          622,
          32,
          'formula',
          {color: P.white, a: twistIn, glow: 12},
        );
      }
    }

    // ---- FULL-WIDTH CULMINATING EQUIVALENT STATEMENT (y = 758..830 << 885!) ----
    if (tOuterZero > 0.005) {
      g.line([240, 718, 1680, 718], P.gold, 1.5, tOuterZero * 0.56, false, false, false, 6);
      g.tex(
        `\\text{Equivalently:}\\qquad \\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\epsilon)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0} \\qquad (n \\to \\infty)`,
        960,
        786,
        36,
        'formula',
        {color: P.white, a: clamp(tOuterZero * 1.4), write: tOuterZero, glow: 14},
      );
    }
  },

  // =========================================================================
  // s20: 3D Sequence-of-Densities Tunnel — cinema3d STAGE #2!
  // frames=4078, speechFrames=4039, holdFrames=0, maxAnimFinish<=4024
  // =========================================================================
  s20_density_funnel_in_prob: (g, b) => {
    const intro = b.intro(0.5);
    const tStage3D = onAt(b, 42, 96); // SEG 01: "three dimensional density tunnel"
    const tDepthN = onAt(b, 360, 84); // SEG 02: "Along the depth axis stands index n marching forward"
    const tProfiles = onAt(b, 636, 120); // SEG 03: "At each n a glowing density profile f_{Y_n} rises"
    const tOrbit1 = onAt(b, 636, 620); // silky opening orbit settling at f=1256
    const tWalls = onAt(b, 1042, 108); // SEG 04: "Two translucent golden glass walls frame [a - eps, a + eps]"
    const tWideCoral = onAt(b, 1464, 96); // SEG 05: "At small n, density sprawls wide spilling coral tail area"
    const tFunnelSweep = onAt(b, 1860, 360); // SEG 06: "As n climbs, probability funnels inward while coral drains" (ends 2220)
    const tOrbit2 = onAt(b, 1860, 360); // gentle secondary pan settling at f=2220 << 4024 (0 shimmer on settled stage!)
    const tOuterEq = onAt(b, 2323, 96); // SEG 07: "outer coral area equals P(|Y_n - a| >= epsilon)"
    const tConvDef = onAt(b, 2764, 96); // SEG 08: "Y_n converges in probability to a"
    const tHeroLim = onAt(b, 3259, 110); // SEG 09: "lim_{n->infty} P(|Y_n - a| >= epsilon) = 0"
    const tSqueeze = onAt(b, 3750, 210); // SEG 10: "distribution squeezes into arbitrarily narrow bands" (settles 3960 <= 4024)

    safeText(g, 'Convergence in Probability  ·  3D Density Tunnel', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT/CENTER HERO 3D DENSITY TUNNEL (cinema3d.ts STAGE #2!) ----
    const uSq = ease(tSqueeze);
    const eps3D = mix(1.08, 0.68, uSq);
    const scanV = mix(0.2, 4.8, ease(tFunnelSweep));
    const liveTailP = twoTailNormalProb(eps3D, funnelSigma(scanV, uSq));

    if (tStage3D > 0.005) {
      const a3 = ease(tStage3D);
      const yaw = mix(0.32, 0.44, ease(tOrbit1)) + mix(0, 0.06, ease(tOrbit2));
      const cam = makeCam3D({
        yaw,
        pitch: 0.41,
        dist: 10.2,
        cx: 618,
        cy: 492,
        scale: 1110,
        target: [0.0, 2.45, 0.72],
        lightDir: [0.42, -0.56, 0.72],
      });

      // Floor grid over outcome y in [-3.0, 3.0] and index depth n in [0, 5.0]
      drawGrid3D(g, cam, {
        xRange: [-3.0, 3.0],
        yRange: [0, 5.0],
        z: 0,
        stepX: 1.0,
        stepY: 1.0,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.68,
        st: 1.1,
      });

      drawAxes3D(g, cam, {
        xRange: [-3.0, 3.2],
        yRange: [0, 5.3],
        zRange: [0, 2.25],
        origin: [-3.0, 0, 0],
        ticks: 5,
        color: P.gloss,
        a: a3 * 0.88,
        st: 2.0,
      });

      // Centerline track y = a (0) running straight through the 3D tunnel
      drawCurve3D(
        g,
        cam,
        [
          [0, 0, 0.01],
          [0, 5.0, 0.01],
        ],
        P.cyan,
        {st: 2.0, a: a3 * 0.72, dashed: true, glow: 6},
      );
      const pFrontA = cam.project([0, -0.28, 0]);
      if (pFrontA.visible) {
        g.tex(`\\textcolor{${P.cyan}}{a}`, pFrontA.x, Math.min(842, pFrontA.y + 10), 25, 'formula', {
          a: a3,
          glow: 8,
        });
      }

      // Projected 3D Axis labels (strictly outside golden walls, peaks, edges & y = 885!)
      const pYEnd = cam.project([3.42, 0, 0]);
      const pNMid = cam.project([-3.38, 2.35, 0.04]);
      const pZEnd = cam.project([-3.0, 0, 2.48]);
      if (pYEnd.visible) {
        g.tex(`\\textcolor{${P.cyan}}{y}`, pYEnd.x + 12, Math.min(840, pYEnd.y + 6), 25, 'formula', {a: a3});
      }
      if (pNMid.visible && tDepthN > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{n}`, pNMid.x - 24, pNMid.y - 10, 27, 'formula', {
          a: a3 * tDepthN,
          glow: 10,
        });
      }
      if (pZEnd.visible && tProfiles > 0.005) {
        g.tex(`\\textcolor{${P.lightCyan}}{f_{Y_n}(y)}`, pZEnd.x - 12, pZEnd.y - 12, 23, 'formula', {
          a: a3 * tProfiles,
          glow: 6,
        });
      }

      // Depth axis marching arrow along left edge when SEG 02 speaks of index n
      if (tDepthN > 0.005) {
        const vEnd = mix(0.2, 4.9, ease(tDepthN));
        drawCurve3D(
          g,
          cam,
          [
            [-3.0, 0, 0.03],
            [-3.0, vEnd, 0.03],
          ],
          P.gold,
          {st: 3.4, a: a3 * tDepthN * 0.92, glow: 10},
        );
      }

      // Unified Painter-Sorted 3D Surfaces:
      // 1) Central cyan-emerald density funnel inside [-eps3D, +eps3D]
      // 2) Left & right coral outer tail aprons outside [-eps3D, +eps3D]
      // 3) Two translucent golden glass corridor walls at u = -eps3D and u = +eps3D!
      const surfaces: Surface3DSpec[] = [];
      if (tProfiles > 0.008) {
        const uProf = ease(tProfiles);
        const tailCoralBoost = mix(0.36, 0.68, ease(tWideCoral));

        // Central inner density surface (inside golden corridor)
        surfaces.push({
          fn: (u, v): Vec3 => [u, v, funnelZ(u, v, uSq) * uProf],
          uRange: [-eps3D, eps3D],
          vRange: [0.1, 4.95],
          opts: {
            nu: 14,
            nv: 18,
            color: P.cyan,
            color2: P.green,
            wireColor: P.lightCyan,
            wireSt: 0.62,
            a: a3 * uProf * 0.62,
            shadeStrength: 0.44,
            yMaxScreen: 855,
          },
        });

        // Left outer tail surface (spilling outside left golden wall -> drains to 0 as n grows!)
        surfaces.push({
          fn: (u, v): Vec3 => [u, v, funnelZ(u, v, uSq) * uProf],
          uRange: [-2.95, -eps3D],
          vRange: [0.1, 4.95],
          opts: {
            nu: 10,
            nv: 18,
            color: P.coral,
            color2: P.orange,
            wireColor: P.coral,
            wireSt: 0.62,
            a: a3 * uProf * tailCoralBoost,
            shadeStrength: 0.42,
            yMaxScreen: 855,
          },
        });

        // Right outer tail surface (spilling outside right golden wall -> drains to 0 as n grows!)
        surfaces.push({
          fn: (u, v): Vec3 => [u, v, funnelZ(u, v, uSq) * uProf],
          uRange: [eps3D, 2.95],
          vRange: [0.1, 4.95],
          opts: {
            nu: 10,
            nv: 18,
            color: P.coral,
            color2: P.orange,
            wireColor: P.coral,
            wireSt: 0.62,
            a: a3 * uProf * tailCoralBoost,
            shadeStrength: 0.42,
            yMaxScreen: 855,
          },
        });
      }

      // Two translucent golden glass walls at u = -eps3D and u = +eps3D (SEG 04)
      if (tWalls > 0.008) {
        const uW = ease(tWalls);
        const wallH = 1.98 * uW;
        for (const side of [-1, 1] as const) {
          const ux = side * eps3D;
          surfaces.push({
            fn: (v, z): Vec3 => [ux, v, z],
            uRange: [0, 5.0],
            vRange: [0, wallH],
            opts: {
              nu: 10,
              nv: 4,
              color: P.gold,
              wireColor: P.gold,
              wireSt: 0.45,
              a: a3 * uW * 0.16,
              shadeStrength: 0.25,
              yMaxScreen: 855,
            },
          });
        }
      }

      if (surfaces.length > 0) {
        drawSurfaces3D(g, cam, surfaces);
      }

      // Crisp 3D perimeter outlines for both golden glass walls + front band labels a - eps & a + eps
      if (tWalls > 0.008) {
        const uW = ease(tWalls);
        const wallH = 1.98 * uW;
        for (const side of [-1, 1] as const) {
          const ux = side * eps3D;
          drawCurve3D(
            g,
            cam,
            [
              [ux, 0, 0],
              [ux, 5.0, 0],
              [ux, 5.0, wallH],
              [ux, 0, wallH],
              [ux, 0, 0],
            ],
            P.gold,
            {st: 2.2, a: a3 * uW * 0.84, glow: 8},
          );
        }
        const pWallL = cam.project([-eps3D, -0.34, 0]);
        const pWallR = cam.project([eps3D, -0.34, 0]);
        if (pWallL.visible) {
          g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, pWallL.x - 18, Math.min(846, pWallL.y + 12), 21, 'formula', {
            a: a3 * uW,
            glow: 6,
          });
        }
        if (pWallR.visible) {
          g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, pWallR.x + 22, Math.min(846, pWallR.y + 12), 21, 'formula', {
            a: a3 * uW,
            glow: 6,
          });
        }
      }

      // 6 Glowing Discrete Cross-Section Slice Profiles along n (showing tails draining cleanly!)
      if (tProfiles > 0.008) {
        const uProf = ease(tProfiles);
        const sliceVs = [0.2, 1.0, 1.9, 2.8, 3.8, 4.8];
        sliceVs.forEach((sv, idx) => {
          const sProg = ease(clamp(uProf * 1.45 - idx * 0.09));
          if (sProg <= 0.01) return;
          const innerPts: Vec3[] = [];
          const leftPts: Vec3[] = [];
          const rightPts: Vec3[] = [];
          for (let k = 0; k <= 20; k++) {
            const u = mix(-eps3D, eps3D, k / 20);
            innerPts.push([u, sv, funnelZ(u, sv, uSq) * sProg]);
          }
          for (let k = 0; k <= 14; k++) {
            const uL = mix(-2.95, -eps3D, k / 14);
            leftPts.push([uL, sv, funnelZ(uL, sv, uSq) * sProg]);
            const uR = mix(eps3D, 2.95, k / 14);
            rightPts.push([uR, sv, funnelZ(uR, sv, uSq) * sProg]);
          }
          drawCurve3D(g, cam, innerPts, idx >= 4 ? P.green : P.cyan, {
            st: 2.6,
            a: a3 * sProg * 0.94,
            glow: 10,
            main: true,
          });
          drawCurve3D(g, cam, leftPts, P.coral, {st: 2.6, a: a3 * sProg * 0.92, glow: 10});
          drawCurve3D(g, cam, rightPts, P.coral, {st: 2.6, a: a3 * sProg * 0.92, glow: 10});
        });

        // Luminous scanning slice advancing smoothly through the tunnel during SEG 06!
        if (tFunnelSweep > 0.008) {
          const scanPts: Vec3[] = [];
          for (let k = 0; k <= 36; k++) {
            const u = mix(-2.95, 2.95, k / 36);
            scanPts.push([u, scanV, funnelZ(u, scanV, uSq)]);
          }
          drawCurve3D(g, cam, scanPts, P.white, {
            st: 3.4,
            a: a3 * tFunnelSweep * 0.95,
            glow: 14,
            main: true,
          });
        }
      }
    }

    // ---- RIGHT DEFINITION COLUMN (x = 1225..1865, rx = 1545, pure black open canvas!) ----
    const rx = 1545;
    if (tWalls > 0.005) {
      g.line([1212, 124, 1212, 836], P.axis, 1.3, tWalls * 0.45, false, false, true);
      safeText(g, 'Golden Glass Corridor', rx, 152, 24, 'anchor', {
        color: P.gold,
        a: tWalls,
        weight: 700,
      });
      g.tex(`[\\textcolor{${P.cyan}}{a} - \\textcolor{${P.gold}}{\\epsilon},\\;\\textcolor{${P.cyan}}{a} + \\textcolor{${P.gold}}{\\epsilon}]`, rx, 212, 32, 'formula', {
        color: P.white,
        a: clamp(tWalls * 1.4),
        write: tWalls,
        glow: 10,
      });
    }

    // Outer coral tail probability + live draining horizontal bar (ZERO g.rect()!)
    if (tOuterEq > 0.005) {
      g.line([1270, 266, 1820, 266], P.axis, 1.2, tOuterEq * 0.42, false, false, true);
      safeText(g, 'Outer Coral Tail Area', rx, 304, 24, 'anchor', {
        color: P.coral,
        a: tOuterEq,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\epsilon)}`, rx, 362, 34, 'formula', {
        a: clamp(tOuterEq * 1.4),
        write: tOuterEq,
        glow: 12,
      });

      // Exact 1:1 draining coral tail meter bar (width proportional to liveTailP in [0..0.5])
      const bx0 = 1320;
      const bxSpan = 340;
      const barW = Math.max(4, bxSpan * clamp(liveTailP / 0.5));
      g.line([bx0, 412, bx0, 444], P.gloss, 1.8, tOuterEq * 0.8);
      g.line([bx0, 444, bx0 + bxSpan, 444], P.axis, 1.4, tOuterEq * 0.5);
      drawPolyBar(g, bx0, bx0 + barW, 428, 22, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.48,
        a: tOuterEq,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.coral}}{${liveTailP.toFixed(3)}}`, bx0 + bxSpan + 22, 428, 23, 'formula', {
        align: 'left',
        a: tOuterEq,
        glow: 8,
      });
    }

    // Formal Convergence in Probability Notation & Limit Law (SEG 08-10)
    if (tConvDef > 0.005) {
      g.line([1260, 488, 1830, 488], P.gold, 1.6, tConvDef * 0.58, false, false, false, 6);
      g.tex(`\\textcolor{${P.cyan}}{Y_n} \\;\\xrightarrow{\\;\\textcolor{${P.gold}}{P}\\;}\\; \\textcolor{${P.cyan}}{a}`, rx, 548, 42, 'formula', {
        color: P.white,
        a: clamp(tConvDef * 1.4),
        write: tConvDef,
        glow: 14,
      });
      safeText(g, 'Convergence in Probability', rx, 606, 23, 'anchor', {
        color: P.gold,
        a: tConvDef,
        weight: 700,
      });
    }

    if (tHeroLim > 0.005) {
      g.tex(`\\forall\\,\\textcolor{${P.gold}}{\\epsilon > 0}:`, rx, 668, 26, 'formula', {
        color: P.white,
        a: clamp(tHeroLim * 1.4),
        write: tHeroLim,
        glow: 8,
      });
      g.tex(
        `\\lim_{n \\to \\infty} \\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\epsilon)} = \\textcolor{${P.green}}{0}`,
        rx,
        734,
        32,
        'formula',
        {color: P.white, a: clamp(tHeroLim * 1.4), write: tHeroLim, glow: 14},
      );
      g.line([1265, 774, 1825, 774], P.green, 2.2, tHeroLim * 0.82, false, false, false, 10);
    }

    if (tSqueeze > 0.005) {
      safeText(g, 'Squeezes Into Arbitrarily Narrow Bands', rx, 820, 22, 'anchor', {
        color: P.green,
        a: tSqueeze,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s21: Unpacking the Nested Epsilon and Epsilon-Prime Quantifiers
  // frames=3891, speechFrames=3852, holdFrames=0, maxAnimFinish<=3837
  // =========================================================================
  s21_nested_epsilon_prime: (g, b) => {
    const intro = b.intro(0.5);
    const tTopLim = onAt(b, 122, 96); // SEG 01: "lim_{n->infty} P(|Y_n - a| >= eps) = 0"
    const tWhyOrd = onAt(b, 679, 78); // SEG 02: "Why apply an ordinary calculus limit straight to that probability"
    const tFixEpsN = onAt(b, 917, 96); // SEG 03: "once epsilon and n are fixed, tail prob is ordinary real number"
    const tDefPn = onAt(b, 1278, 96); // SEG 04: "Call this deterministic sequence of tail numbers p_n"
    const tPnToZero = onAt(b, 1526, 90); // SEG 05: "Saying p_n converges to zero invokes deterministic limit"
    const tEpsPrime = onAt(b, 2050, 96); // SEG 06: "second tolerance epsilon prime"
    const tQuant1 = onAt(b, 2233, 96); // SEG 07: "For every positive eps and every positive eps', exists n0"
    const tN0Drop = onAt(b, 2460, 96); // SEG 07: "there exists an index n_0"
    const tQuant2 = onAt(b, 2764, 108); // SEG 08: "for all n >= n0, P(|Y_n - a| >= eps) <= eps'"
    const tKnobGold = onAt(b, 3301, 84); // SEG 09: "gold epsilon sets spatial accuracy band around a"
    const tKnobGreen = onAt(b, 3545, 96); // SEG 10: "emerald epsilon prime caps error probability" (settles 3641 <= 3837)

    safeText(g, 'Unpacking the Nested Quantifiers', 960, 52, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- TOP FORMULA & p_n BRACE IDENTIFICATION (y = 128..200) ----
    if (tTopLim > 0.005) {
      g.tex(
        `\\lim_{n \\to \\infty} \\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\textcolor{${P.gold}}{\\epsilon})} \\;=\\; \\textcolor{${P.green}}{0}`,
        960,
        126,
        38,
        'formula',
        {color: P.white, a: clamp(tTopLim * 1.4), write: tTopLim, glow: 12},
      );
    }

    const [whyOut, pnLblIn] = phaseSwap(tDefPn);
    if (tWhyOrd > 0.005 && whyOut > 0.008) {
      safeText(g, 'Ordinary Calculus Limit of a Real Sequence', 960, 192, 23, 'gloss', {
        color: P.gloss,
        a: tWhyOrd * whyOut,
        weight: 700,
      });
    }
    if (pnLblIn > 0.008) {
      drawBrace(g, 832, 1138, 160, {dir: 'down', depth: 12, color: P.coral, st: 2.0, a: pnLblIn, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{p_n} \\in [0, 1] \\quad\\text{(Ordinary Real Number)}`, 985, 204, 24, 'formula', {
        color: P.gloss,
        a: pnLblIn,
        glow: 8,
      });
    }

    // ---- CENTER DUAL-KNOB VISUAL STAGE (y = 256..556) ----
    // Left Spatial Distribution Panel (x = 115..665): Gold Knob epsilon!
    if (tFixEpsN > 0.005) {
      const axS = createAxes2D({
        x0: 130,
        x1: 650,
        y0: 504,
        y1: 294,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.85],
      });
      const epsS = 1.05;
      const pdfS = (x: number) => normalPdf(x, 0, 0.72);
      const pxL = axS.px(-epsS);
      const pxR = axS.px(epsS);
      const pxA = axS.px(0);
      const goldHi = mix(1.0, 1.45, ease(tKnobGold));

      safeText(g, 'Spatial Axis', 390, 266, 23, 'anchor', {color: P.gold, a: tFixEpsN, weight: 700});
      drawQuadFill(g, pxL, axS.y1 + 12, pxR, axS.y0, P.gold, {
        fillAlpha: mix(0.11, 0.22, ease(tKnobGold)),
        a: tFixEpsN,
      });
      drawShadedArea(g, axS, pdfS, -epsS, epsS, P.cyan, {fillAlpha: 0.2, a: tFixEpsN, steps: 44, lineColor: P.cyan, st: 3.0});
      drawShadedArea(g, axS, pdfS, -3.3, -epsS, P.coral, {fillAlpha: 0.44, a: tFixEpsN, steps: 28, lineColor: P.coral, st: 3.0, glow: 10});
      drawShadedArea(g, axS, pdfS, epsS, 3.3, P.coral, {fillAlpha: 0.44, a: tFixEpsN, steps: 28, lineColor: P.coral, st: 3.0, glow: 10});

      g.line([pxL, axS.y1 + 12, pxL, axS.y0], P.gold, 2.4 * goldHi, tFixEpsN * 0.94, false, true, false, 10 * goldHi);
      g.line([pxR, axS.y1 + 12, pxR, axS.y0], P.gold, 2.4 * goldHi, tFixEpsN * 0.94, false, true, false, 10 * goldHi);
      g.line([axS.x0, axS.y0, axS.x1 + 14, axS.y0], P.gloss, 2.2, tFixEpsN * 0.9, true, true);
      g.tex(`\\textcolor{${P.gold}}{a - \\epsilon}`, pxL, axS.y0 + 32, 21, 'formula', {a: tFixEpsN});
      g.tex(`\\textcolor{${P.cyan}}{a}`, pxA, axS.y0 + 32, 22, 'formula', {a: tFixEpsN});
      g.tex(`\\textcolor{${P.gold}}{a + \\epsilon}`, pxR, axS.y0 + 32, 21, 'formula', {a: tFixEpsN});
    }

    // Curved Callout Bridge mapping Coral Tail Area -> Real Number p_n on Right Plot
    if (tDefPn > 0.005) {
      drawCalloutArc(g, [676, 404], [818, 404], {
        bend: -0.26,
        color: P.coral,
        st: 2.6,
        a: tDefPn * 0.92,
        t: tDefPn,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.coral}}{\\text{area} = p_n}`, 747, 344, 22, 'formula', {a: tDefPn, glow: 8});
    }

    // Right Deterministic Tail-Sequence Plot (x = 860..1770): Emerald Knob epsilon' & Cyan Cutoff n0!
    if (tDefPn > 0.005) {
      const axP = createAxes2D({
        x0: 878,
        x1: 1760,
        y0: 504,
        y1: 278,
        xRange: [0, 21],
        yRange: [0, 0.48],
      });
      const epsPrime = 0.12;
      const n0P = 9; // exact: p_8 = 0.44 / (1 + 2.4) = 0.1294 > 0.12; p_9 = 0.44 / (1 + 2.7) = 0.1189 < 0.12!
      const pyEpsP = axP.py(epsPrime);

      safeText(g, 'Tail Probability Sequence', 1320, 262, 23, 'anchor', {
        color: P.coral,
        a: tDefPn,
        weight: 700,
      });

      drawAxes2D(g, axP, {
        a: tDefPn * 0.9,
        gridAlpha: 0,
        xTicks: [5, 10, 15, 20],
        yTicks: [],
      });
      g.tex(`\\textcolor{${P.gloss}}{n}`, axP.x1 + 34, axP.y0, 24, 'formula', {a: tDefPn * 0.9});
      g.tex(`\\textcolor{${P.coral}}{p_n}`, axP.x0 - 24, axP.y1 - 8, 25, 'formula', {a: tDefPn, glow: 8});
      g.tex(`0`, axP.x0 - 22, axP.y0, 21, 'formula', {color: P.gloss, a: tDefPn * 0.85});

      // Emerald Horizontal Error Ceiling at height epsilon' (SEG 06)
      if (tEpsPrime > 0.005) {
        const uEp = ease(tEpsPrime);
        const xEnd = mix(axP.x0, axP.x1, uEp);
        const greenHi = mix(1.0, 1.4, ease(tKnobGreen));
        drawQuadFill(g, axP.x0, pyEpsP, xEnd, axP.y0, P.green, {
          fillAlpha: mix(0.11, 0.2, ease(tKnobGreen)),
          a: tEpsPrime,
        });
        g.line([axP.x0, pyEpsP, xEnd, pyEpsP], P.green, 2.8 * greenHi, tEpsPrime * 0.96, false, true, false, 12 * greenHi);
        g.tex(`\\textcolor{${P.green}}{\\epsilon'}`, axP.x0 - 24, pyEpsP, 26, 'formula', {
          a: clamp(tEpsPrime * 1.4),
          write: tEpsPrime,
          glow: 10,
        });
      }

      // Cyan Vertical Cutoff Curtain at n0 = 9 (line starts cleanly below n0 label -> 0 crossing!)
      if (tN0Drop > 0.005) {
        const pxN0 = axP.px(n0P - 0.45);
        const yCur = mix(axP.y1 + 42, axP.y0, ease(tN0Drop));
        g.line([pxN0, axP.y1 + 42, pxN0, yCur], P.cyan, 2.8, tN0Drop * 0.92, false, true, true, 12);
        g.tex(`\\textcolor{${P.cyan}}{n_0}`, pxN0, axP.y1 + 18, 26, 'formula', {
          a: clamp(tN0Drop * 1.4),
          write: tN0Drop,
          glow: 10,
        });
      }

      // Decreasing deterministic tail-number dots p_n = 0.44 / (1 + 0.30 n) for n = 1..20
      const pPts: Point[] = [];
      const [dotCoral, dotGreen] = crossfade(tN0Drop);
      for (let n = 1; n <= 20; n++) {
        const prog = ease(clamp(tDefPn * 1.45 - (n / 20) * 0.45));
        if (prog <= 0.01) continue;
        const pn = 0.44 / (1 + 0.3 * n);
        const sx = axP.px(n);
        const sy = axP.py(pn);
        pPts.push([sx, sy]);
        if (n < n0P) {
          drawGlowDot(g, sx, sy, 6.2 * prog, P.coral, {a: prog, glow: 10});
        } else {
          if (dotCoral > 0.008) {
            drawGlowDot(g, sx, sy, 6.2 * prog, P.coral, {a: prog * dotCoral, glow: 10});
          }
          if (dotGreen > 0.008) {
            drawGlowDot(g, sx, sy, 6.6 * prog, P.green, {a: prog * dotGreen, glow: 12});
          }
        }
      }
      if (pPts.length >= 2) {
        g.path(pPts, P.coral, 1.4, tDefPn * 0.36, false, false, 0);
      }

      if (tPnToZero > 0.005) {
        g.tex(`\\textcolor{${P.coral}}{p_n} \\to \\textcolor{${P.green}}{0}`, axP.px(16.8), axP.y1 + 48, 26, 'formula', {
          color: P.white,
          a: clamp(tPnToZero * 1.4),
          write: tPnToZero,
          glow: 8,
        });
      }
    }

    // ---- LOWER FULL EXPANDED QUANTIFIER LAW & TWO-KNOB CONTRAST (y = 576..850) ----
    g.line([160, 568, 1760, 568], P.axis, 1.2, intro * 0.46, false, false, true);

    const [q1Out, q2In] = phaseSwap(tQuant2);
    if (tQuant1 > 0.005 && q1Out > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\forall\\,\\epsilon > 0},\\qquad \\textcolor{${P.green}}{\\forall\\,\\epsilon' > 0},\\qquad \\textcolor{${P.cyan}}{\\exists\\,n_0}`,
        960,
        636,
        38,
        'formula',
        {color: P.white, a: clamp(tQuant1 * 1.4) * q1Out, write: tQuant1, glow: 12},
      );
    }
    if (q2In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\forall\\,\\epsilon > 0},\\;\\textcolor{${P.green}}{\\forall\\,\\epsilon' > 0},\\;\\textcolor{${P.cyan}}{\\exists\\,n_0}:\\;\\forall\\,n \\ge n_0,\\;\\textcolor{${P.coral}}{P(|Y_n - a| \\ge \\textcolor{${P.gold}}{\\epsilon})} \\le \\textcolor{${P.green}}{\\epsilon'}`,
        960,
        636,
        33,
        'formula',
        {color: P.white, a: q2In, glow: 14},
      );
      g.line([290, 686, 1630, 686], P.gold, 1.5, q2In * 0.55, false, false, false, 6);
    }

    // Two Distinct Knobs Footer Row (y = 740..826 << 885!)
    if (tKnobGold > 0.005) {
      drawRing(g, 286, 778, 30, P.gold, {st: 3.0, a: tKnobGold, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\epsilon}`, 286, 778, 32, 'formula', {a: tKnobGold, glow: 10});
      safeText(g, 'Spatial Accuracy Band', 344, 756, 25, 'anchor', {
        align: 'left',
        color: P.gold,
        a: tKnobGold,
        weight: 700,
      });
      g.tex(`\\text{Window } [a - \\epsilon,\\,a + \\epsilon]`, 344, 804, 23, 'formula', {
        align: 'left',
        color: P.gloss,
        a: tKnobGold * 0.94,
      });
    }

    if (tKnobGreen > 0.005) {
      g.line([960, 720, 960, 834], P.axis, 1.2, tKnobGreen * 0.45, false, false, true);
      drawRing(g, 1086, 778, 30, P.green, {st: 3.0, a: tKnobGreen, glow: 12});
      g.tex(`\\textcolor{${P.green}}{\\epsilon'}`, 1086, 778, 32, 'formula', {a: tKnobGreen, glow: 10});
      safeText(g, 'Allowable Error Probability', 1144, 756, 25, 'anchor', {
        align: 'left',
        color: P.green,
        a: tKnobGreen,
        weight: 700,
      });
      g.tex(`\\text{Confidence Cap } P(\\text{miss}) \\le \\epsilon'`, 1144, 804, 23, 'formula', {
        align: 'left',
        color: P.gloss,
        a: tKnobGreen * 0.94,
      });
    }
  },

  // =========================================================================
  // s22: Tsitsiklis's Heavy-Spike Counterexample Y_n in {0, n}
  // frames=3661, speechFrames=3622, holdFrames=0, maxAnimFinish<=3607
  // =========================================================================
  s22_heavy_spike_example_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tTwoVal = onAt(b, 530, 78); // SEG 02: "sequence of discrete random variables Y_n taking two values"
    const tStem0 = onAt(b, 814, 90); // SEG 03: "With probability 1 - 1/n, Y_n lands squarely on zero"
    const tStemN = onAt(b, 1181, 90); // SEG 04: "With tiny remaining probability 1/n, Y_n leaps out to n"
    const tClimb = onAt(b, 1590, 730); // SEG 05-07: "n climbs from 2 to 25 ... cyan grows to 1, coral slides right" (ends 2320)
    const tAskConv = onAt(b, 2401, 72); // SEG 08: "Does Y_n converge in probability to zero"
    const tBand0 = onAt(b, 2640, 96); // SEG 09: "Fix any narrow band from -epsilon to +epsilon around zero"
    const tOnlyOut = onAt(b, 2993, 78); // SEG 09: "only the spike at n falls outside"
    const tProve1 = onAt(b, 3150, 96); // SEG 10: "Its probability equals 1/n which tends to zero"
    const tCleanLock = onAt(b, 3449, 108); // SEG 10: "proving cleanly Y_n converges in probability to 0" (settles 3557 <= 3607)

    safeText(g, 'A Deceptively Simple Counterexample', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER TWO-VALUE PMF SPECIFICATION (y = 144) ----
    if (tStem0 > 0.005) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{Y_n = 0}) \\;=\\; \\textcolor{${P.cyan}}{1 - \\frac{1}{n}}`,
        580,
        144,
        36,
        'formula',
        {color: P.white, a: clamp(tStem0 * 1.4), write: tStem0, glow: 12},
      );
    }
    if (tStemN > 0.005) {
      g.tex(
        `P(\\textcolor{${P.coral}}{Y_n = n}) \\;=\\; \\textcolor{${P.coral}}{\\frac{1}{n}}`,
        1340,
        144,
        36,
        'formula',
        {color: P.white, a: clamp(tStemN * 1.4), write: tStemN, glow: 12},
      );
    }

    // ---- CENTER HERO TWO-STEM LIVE ANIMATOR (x0 = 220..1760, y0 = 626, y1 = 248) ----
    const ax = createAxes2D({
      x0: 220,
      x1: 1760,
      y0: 626,
      y1: 248,
      xRange: [-2.6, 27.6],
      yRange: [0, 1.15],
    });
    const nLive = mix(2, 25, ease(tClimb));
    const pZero = 1 - 1 / nLive;
    const pSpike = 1 / nLive;
    const pxZero = ax.px(0);
    const pyOne = ax.py(1);

    if (tTwoVal > 0.005) {
      // Horizontal real line & probability ceiling p = 1 (dashed, arrow=false!)
      g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.4, tTwoVal * 0.9, true, true);
      g.line([ax.x0, pyOne, ax.x1, pyOne], P.axis, 1.4, tTwoVal * 0.52, false, false, true);
      g.tex(`\\textcolor{${P.gloss}}{y}`, ax.x1 + 44, ax.y0, 26, 'formula', {a: tTwoVal * 0.9});
      g.tex(`1`, ax.x0 - 22, pyOne, 23, 'formula', {color: P.gloss, a: tTwoVal * 0.88});
      g.tex(`0`, pxZero, ax.y0 + 36, 24, 'formula', {color: P.cyan, a: tTwoVal, glow: 6});

      for (const tk of [5, 10, 15, 20, 25]) {
        const tx = ax.px(tk);
        g.line([tx, ax.y0 - 5, tx, ax.y0 + 6], P.gloss, 1.7, tTwoVal * 0.78);
        // Smoothly part each numeric tick as moving coral stem label "n" glides past it (0 collisions!)
        const dist = Math.abs(nLive - tk);
        const tkFade = tStemN > 0.01 ? mix(1, ease(clamp((dist - 1.15) / 1.35)), tStemN) : 1;
        if (tkFade > 0.01) {
          g.tex(`${tk}`, tx, ax.y0 + 34, 21, 'formula', {color: P.gloss, a: tTwoVal * 0.85 * tkFade});
        }
      }
    }

    // Golden narrow corridor [-eps, +eps] around 0 (SEG 09)
    if (tBand0 > 0.005) {
      const epsVisual = 1.45;
      const pxL = ax.px(-epsVisual);
      const pxR = ax.px(epsVisual);
      drawQuadFill(g, pxL, ax.y1 + 10, pxR, ax.y0, P.gold, {fillAlpha: 0.14, a: tBand0});
      g.line([pxL, ax.y1 + 10, pxL, ax.y0], P.gold, 2.6, tBand0 * 0.94, false, true, false, 10);
      g.line([pxR, ax.y1 + 10, pxR, ax.y0], P.gold, 2.6, tBand0 * 0.94, false, true, false, 10);
      g.tex(`\\textcolor{${P.gold}}{-\\epsilon}`, pxL - 6, ax.y1 - 12, 23, 'formula', {a: tBand0, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{+\\epsilon}`, pxR + 6, ax.y1 - 12, 23, 'formula', {a: tBand0, glow: 8});
    }

    // Hyperbolic 1/x decay trail behind the sliding coral stem
    if (tClimb > 0.01 && nLive > 2.15) {
      drawCurve2D(g, ax, (x) => 1 / x, {
        xMin: 2.0,
        xMax: nLive,
        color: P.coral,
        st: 2.0,
        a: clamp(tClimb * 2) * 0.44,
        dashed: true,
        glow: 4,
        steps: 64,
      });
    }

    // Towering Cyan Stem at y = 0 (height 1 - 1/n -> grows steadily toward 1!)
    if (tStem0 > 0.005) {
      drawStem(g, ax, 0, pZero, P.cyan, {a: tStem0, st: 7.5, dotR: 10.5, glow: 14, grow: ease(tStem0)});
      const sy0Top = ax.py(pZero);
      // Positioned cleanly LEFT of the -eps golden wall & below tick "1" (0 wall crossings, 0 collisions!)
      g.tex(`\\textcolor{${P.cyan}}{1 - \\frac{1}{n}}`, ax.px(-1.55) - 14, sy0Top + 48, 24, 'formula', {
        align: 'right',
        a: tStem0,
        glow: 8,
      });
    }

    // Sliding Coral Outlier Stem at y = n (height 1/n -> shrinks along 1/n hyperbola!)
    if (tStemN > 0.005) {
      const pxSp = ax.px(nLive);
      const sySp = ax.py(pSpike);
      drawStem(g, ax, nLive, pSpike, P.coral, {a: tStemN, st: 6.5, dotR: 9.5, glow: 14, grow: ease(tStemN)});
      g.tex(`\\textcolor{${P.coral}}{\\frac{1}{n}}`, pxSp + 20, Math.min(ax.y0 - 34, sySp - 14), 25, 'formula', {
        align: 'left',
        a: tStemN,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.coral}}{n}`, pxSp, ax.y0 + 36, 25, 'formula', {a: tStemN, glow: 8});

      // Live index readout badge cleanly BELOW dashed p = 1 ceiling line (0 stroke crossing!)
      g.tex(`\\textcolor{${P.gold}}{n = ${Math.round(nLive)}}`, 1595, 344, 34, 'formula', {
        a: tStemN,
        glow: 10,
      });

      // Spotlight ring when SEG 09 isolates the sole outer spike at n
      if (tOnlyOut > 0.005) {
        drawRing(g, pxSp, sySp, 22, P.coral, {st: 2.6, a: tOnlyOut, glow: 14});
        safeText(g, 'Only Spike Outside Band', pxSp - 110, sySp - 62, 22, 'anchor', {
          color: P.coral,
          a: tOnlyOut,
          weight: 700,
        });
      }
    }

    // ---- LOWER CONVERGENCE PROOF STRIP (y = 706..840 << 885!) ----
    g.line([180, 706, 1740, 706], P.axis, 1.2, intro * 0.45, false, false, true);

    const [askOut, proveIn] = phaseSwap(tProve1);
    if (tAskConv > 0.005 && askOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{Y_n} \\;\\xrightarrow{\\;\\textcolor{${P.gold}}{P?}\\;}\\; \\textcolor{${P.cyan}}{0}`, 960, 782, 42, 'formula', {
        color: P.white,
        a: clamp(tAskConv * 1.4) * askOut,
        write: tAskConv,
        glow: 12,
      });
    }
    if (proveIn > 0.008) {
      g.tex(
        `P(|Y_n - 0| \\ge \\textcolor{${P.gold}}{\\epsilon}) \\;=\\; \\textcolor{${P.coral}}{\\frac{1}{n}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`,
        670,
        782,
        34,
        'formula',
        {color: P.white, a: proveIn, glow: 12},
      );
      if (tCleanLock > 0.005) {
        g.tex(
          `\\Longrightarrow\\quad \\textcolor{${P.green}}{Y_n \\xrightarrow{\\;P\\;} 0}`,
          1310,
          782,
          38,
          'formula',
          {color: P.white, a: clamp(tCleanLock * 1.4), write: tCleanLock, glow: 14},
        );
        drawCheckMark(g, 1528, 782, 20, P.green, {st: 3.4, a: tCleanLock, glow: 12});
      }
    }
  },

  // =========================================================================
  // s23: Question Hold #2 — Does E[Y_n] Follow Convergence in Probability?
  // kind=question | frames=3429 | speechFrames=3429 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3414 (row.frames - 15) -> 0 moving px in 180f hold!
  // - Uniform P.gold option rings (0, 1, infty) -> ZERO spoilers!
  // - (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
  // =========================================================================
  s23_heavy_spike_moments_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3414: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tProved = onAt(bLock, 437, 78); // SEG 02: "Y_n converges in probability to zero"
    const tN1000 = onAt(bLock, 654, 84); // SEG 03: "By n = 1000, 99.9% sits dead on zero"
    const tIntuit = windowAt(bLock, 1111, 1545, 60, 54); // SEG 04: "Intuition insists E[Y_n] ought to converge to 0"
    const tBeam = onAt(bLock, 1518, 84); // SEG 05: "Wait a moment and inspect the balance beam glowing on screen"
    const tMass0 = onAt(bLock, 1790, 84); // SEG 06: "Mass 1 - 1/n sits at fulcrum zero"
    const tMassOut = onAt(bLock, 2050, 230); // SEG 06: "shrinking mass 1/n slides outward to lever arm n" (ends 2280)
    const tTorque = onAt(bLock, 2316, 84); // SEG 07: "Compute the torque of that receding spike"
    const tSpec = onAt(bLock, 2590, 84); // SEG 08: "Since Y_n = 0 (1 - 1/n) and n (1/n)"
    const tAsk = onAt(bLock, 3006, 84); // SEG 09: "what limit does E[Y_n] approach as n -> infty"
    const tOptA = onAt(bLock, 3290, 42); // SEG 09: "zero" (settles 3332)
    const tOptB = onAt(bLock, 3336, 42); // SEG 09: "one" (settles 3378)
    const tOptC = onAt(bLock, 3385, 29); // SEG 09: "or infinity" (settles 3414 === freezeF!)

    // ---- HEADER (clean phaseSwap on SEG 05) ----
    const [hdr1Out, hdr2In] = phaseSwap(tBeam);
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Pause and Predict  ·  Does the Mean Follow', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Pause and Predict  ·  Check the Balance Beam', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- UPPER CONTEXT STRIP (y = 126) ----
    if (tProved > 0.005) {
      drawCheckMark(g, 240, 126, 15, P.green, {st: 2.8, a: tProved, glow: 8});
      g.tex(`\\textcolor{${P.green}}{Y_n \\xrightarrow{\\;P\\;} 0}`, 356, 126, 30, 'formula', {
        a: clamp(tProved * 1.4),
        write: tProved,
        glow: 10,
      });
    }
    if (tN1000 > 0.005) {
      const a1000 = tN1000 * mix(1.0, 0.56, ease(tBeam));
      g.tex(
        `n = 1000:\\quad \\textcolor{${P.cyan}}{99.9\\%}\\;\\text{at } 0,\\quad \\textcolor{${P.coral}}{0.1\\%}\\;\\text{at } 1000`,
        1335,
        126,
        25,
        'formula',
        {color: P.gloss, a: a1000, glow: 6},
      );
    }

    // Brief intuition thought (SEG 04, vanishes cleanly when SEG 05 introduces the balance beam!)
    if (tIntuit > 0.008) {
      g.tex(
        `\\text{First Instinct:}\\quad \\textcolor{${P.green}}{Y_n \\xrightarrow{P} 0} \\;\\stackrel{?}{\\Longrightarrow}\\; \\textcolor{${P.gloss}}{\\mathbb{E}[Y_n] \\to 0}`,
        960,
        346,
        36,
        'formula',
        {color: P.white, a: tIntuit, glow: 10},
      );
    }

    // ---- HERO BALANCE BEAM & RECEDING LEVER ARM STAGE (y = 200..492 << 760!) ----
    if (tBeam > 0.005) {
      const uB = ease(tBeam);
      const xFulc = 420;
      const yBeam = 404;
      const xLeft = 320;
      const xRight = mix(xFulc, 1620, uB);

      // Luminous balance beam rail & cyan fulcrum at 0
      g.line([xLeft, yBeam, xRight, yBeam], P.gold, 4.4, uB * 0.95, false, true, false, 12);
      drawFulcrum(g, xFulc, yBeam + 2, 24, P.cyan, {a: uB, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{0}`, xFulc, yBeam + 54, 26, 'formula', {a: uB, glow: 8});

      // Subtle ruler ticks along the lever beam
      for (let k = 1; k <= 8; k++) {
        const tx = mix(xFulc, 1560, k / 8);
        if (tx < xRight - 8) {
          g.line([tx, yBeam - 6, tx, yBeam + 6], P.gold, 1.5, uB * 0.55);
        }
      }

      // Heavy Cyan Mass (1 - 1/n) sitting dead on fulcrum 0 (zero lever arm!)
      if (tMass0 > 0.005) {
        const h0 = 136 * ease(tMass0);
        const w0 = 44;
        drawQuadFill(g, xFulc - w0 * 0.5, yBeam - h0, xFulc + w0 * 0.5, yBeam - 3, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.45,
          line: P.cyan,
          st: 2.6,
          a: tMass0,
          glow: 12,
          main: true,
        });
        g.tex(`\\textcolor{${P.cyan}}{1 - \\frac{1}{n}}`, xFulc - 44, yBeam - 82, 28, 'formula', {
          align: 'right',
          a: clamp(tMass0 * 1.4),
          write: tMass0,
          glow: 10,
        });
        safeText(g, 'At Fulcrum', xFulc - 44, yBeam - 24, 20, 'gloss', {
          align: 'right',
          color: P.lightCyan,
          a: tMass0 * 0.88,
        });
      }

      // Shrinking Coral Mass (1/n) sliding far outward to lever arm n!
      if (tMassOut > 0.005) {
        const uOut = ease(tMassOut);
        const curX = mix(680, 1500, uOut);
        const massR = mix(22, 11.5, uOut);
        const cyOrb = yBeam - massR - 3;

        // Horizontal lever arm glow highlight along beam from 0 to n
        g.line([xFulc, yBeam, curX, yBeam], P.coral, 3.2, tMassOut * 0.72, false, true, false, 10);
        drawGlowDot(g, curX, cyOrb, massR, P.coral, {a: tMassOut, glow: 14, main: true});
        drawRing(g, curX, cyOrb, massR + 4, P.coral, {st: 2.0, a: tMassOut * 0.82, glow: 8});

        // Clean label above receding coral weight
        g.tex(`\\text{mass } = \\textcolor{${P.coral}}{\\frac{1}{n}}`, curX, yBeam - 64, 26, 'formula', {
          color: P.white,
          a: tMassOut,
          glow: 8,
        });

        // Lever arm brace beneath beam from fulcrum 0 to receding spike n (y = 428..480 << 560!)
        drawBrace(g, xFulc + 18, curX, yBeam + 26, {
          dir: 'down',
          depth: 16,
          color: P.gold,
          st: 2.2,
          a: tMassOut,
          glow: 8,
        });
        g.tex(`\\text{lever arm } = \\textcolor{${P.gold}}{n}`, (xFulc + curX) * 0.5, yBeam + 74, 26, 'formula', {
          color: P.white,
          a: tMassOut,
          glow: 8,
        });

        // Torque rotational indicator (purely neutral — ZERO formula giveaway, math in g.tex!)
        if (tTorque > 0.005) {
          drawCalloutArc(g, [curX + 24, cyOrb - 6], [curX + 38, yBeam + 54], {
            bend: 0.45,
            color: P.coral,
            st: 2.8,
            a: tTorque,
            t: tTorque,
            arrow: true,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.gold}}{\\text{Torque} = \\text{Arm} \\times \\text{Mass}}`, 1120, 294, 24, 'formula', {
            a: tTorque,
            glow: 8,
          });
        }
      }
    }

    // Compact PMF recap positioned cleanly in upper center above beam (SEG 08)
    if (tSpec > 0.005) {
      g.tex(
        `Y_n = \\textcolor{${P.cyan}}{0}\\;\\bigl(1 - \\tfrac{1}{n}\\bigr),\\qquad Y_n = \\textcolor{${P.coral}}{n}\\;\\bigl(\\tfrac{1}{n}\\bigr)`,
        1040,
        220,
        28,
        'formula',
        {color: P.white, a: clamp(tSpec * 1.4), write: tSpec, glow: 8},
      );
    }

    // ---- QUESTION FORMULA (y = 562, well clear of beam & options!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\lim_{n \\to \\infty} \\textcolor{${P.gold}}{\\mathbb{E}[Y_n]} \\;=\\; \\textcolor{${P.gold}}{?}`,
        960,
        562,
        42,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 12},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, UNBIASED OPTIONS WITH UNIFORM P.gold RINGS (y = 668 << 760!) ----
    // Lowest ring edge: 668 + 42 = 710 (+ glow 8 <= 734 << 760), keeping (860..1060, 760..895) SPOTLESS #000000!
    const drawNeutralOption = (cx: number, tex: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 668, 42, P.gold, {st: 2.8, a: alpha, glow: 8});
      g.tex(tex, cx, 668, 34, 'formula', {color: P.white, a: alpha, glow: 6});
    };
    drawNeutralOption(560, `0`, tOptA);
    drawNeutralOption(960, `1`, tOptB);
    drawNeutralOption(1360, `\\infty`, tOptC);
  },

  // =========================================================================
  // s24: Resolution — E[Y_n] = 1, E[Y_n^2] = n -> infty, & Tail-Leverage Warning
  // frames=3901, speechFrames=3805, holdFrames=0, maxAnimFinish<=3790
  // =========================================================================
  s24_heavy_spike_moments_resolution: (g, b) => {
    const intro = b.intro(0.45);
    const tWin1 = onAt(b, 86, 78); // SEG 01: "one[86]" (exact spoken answer onset)
    const tCross0 = onAt(b, 145, 66); // SEG 01: "never zero"
    const tPlugE = onAt(b, 391, 108); // SEG 02: "E[Y_n] = 0 * (1 - 1/n) + n * (1/n)"
    const tCancel = onAt(b, 810, 96); // SEG 03: "Location n cancels probability 1/n identically"
    const tSlideArea = onAt(b, 796, 400); // SEG 03: live constant-area torque rectangle sliding along p = 1/n!
    const tLock1 = onAt(b, 1034, 90); // SEG 03: "locking E[Y_n] at constant 1 for every single n"
    const tMom2Swap = onAt(b, 1464, 84); // SEG 04: "checks the second moment E[Y_n^2]"
    const tEq2 = onAt(b, 1681, 96); // SEG 05: "equals 0 + n^2 * (1/n), simplifying straight to n"
    const tExplode = onAt(b, 2017, 250); // SEG 06: "As n marches to infinity, E[Y_n^2] explodes to infinity"
    const tExplodeEq = onAt(b, 2237, 78); // SEG 06: "explodes to infinity"
    const tVarBlow = onAt(b, 2344, 108); // SEG 06: "and variance n - 1 blows up too"
    const tWarnPhase = onAt(b, 2542, 90); // SEG 07: "Absorb the crucial warning inside this tiny two line paradox"
    const tCertifies = onAt(b, 3074, 90); // SEG 09: "certifies that tail probability becomes tiny"
    const tSilent = onAt(b, 3258, 90); // SEG 09: "stays completely silent on how far out that tail acts"
    const tHijack = onAt(b, 3523, 110); // SEG 10: "tiny tail acting far away can hijack expectations and explode variances" (settles 3633 <= 3790)

    safeText(g, 'Resolution  ·  Tail Leverage Defeats Intuition', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    const [p1Out, p2In] = phaseSwap(tWarnPhase);

    // =========================================================================
    // PHASE 1 (f = 0..2580): Exact 1:1 Area Cancellation & Second-Moment Explosion
    // =========================================================================
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      // Subtle vertical divider between Left Visual Plot (x < 940) & Right Algebra (x > 960)
      g.line([946, 124, 946, 836], P.axis, 1.3, a1 * 0.46, false, false, true);

      // ---- LEFT VISUAL STAGE: phaseSwap Constant-Area Hyperbola -> Moment Growth Plot ----
      const [hypOut, momPlotIn] = phaseSwap(tMom2Swap);

      // Sub-Phase 1A: Exact 1:1 Constant-Area Torque Rectangle n * (1/n) = 1
      if (tPlugE > 0.005 && hypOut > 0.008) {
        const aH = a1 * tPlugE * hypOut;
        safeText(g, 'Constant Torque Area  ·  Hyperbola', 515, 134, 24, 'anchor', {
          color: P.gold,
          a: aH,
          weight: 700,
        });

        const axH = createAxes2D({
          x0: 162,
          x1: 882,
          y0: 668,
          y1: 214,
          xRange: [0, 12.2],
          yRange: [0, 1.12],
        });
        drawAxes2D(g, axH, {
          a: aH * 0.9,
          gridAlpha: 0,
          xTicks: [2, 4, 6, 8, 10, 12],
          yTicks: [],
        });
        g.tex(`\\textcolor{${P.gold}}{n}`, axH.x1 + 30, axH.y0, 24, 'formula', {a: aH});
        g.tex(`\\textcolor{${P.coral}}{p}`, axH.x0 - 20, axH.y1 - 8, 24, 'formula', {a: aH});
        g.tex(`1`, axH.x0 - 20, axH.py(1), 21, 'formula', {color: P.gloss, a: aH * 0.85});

        // Glowing hyperbola p = 1 / n
        drawCurve2D(g, axH, (x) => 1 / x, {
          xMin: 0.94,
          xMax: 11.8,
          color: P.gold,
          st: 3.0,
          a: aH * 0.88,
          glow: 10,
          steps: 96,
        });
        g.tex(`\\textcolor{${P.gold}}{p = \\frac{1}{n}}`, axH.px(2.4), axH.py(0.76), 25, 'formula', {
          a: aH,
          glow: 8,
        });

        // Live Sliding Constant-Area Polygon Rectangle [0..nCur] x [0..1/nCur] (exact Area = 1!)
        const nCur = mix(2.0, 10.0, ease(tSlideArea));
        const pCur = 1 / nCur;
        const xRectR = axH.px(nCur);
        const yRectT = axH.py(pCur);
        drawQuadFill(g, axH.x0, yRectT, xRectR, axH.y0, P.gold, {
          fill2: P.coral,
          fillAlpha: 0.34,
          line: P.gold,
          st: 2.8,
          a: aH,
          glow: 12,
          main: true,
        });
        drawGlowDot(g, xRectR, yRectT, 7.2, P.white, {a: aH, glow: 14});

        // Exact Area Readout in open center-right above rectangle
        g.tex(
          `\\text{Area} = \\textcolor{${P.gold}}{${nCur.toFixed(1)}} \\cdot \\textcolor{${P.coral}}{\\frac{1}{${nCur.toFixed(1)}}} = \\textcolor{${P.gold}}{1}`,
          610,
          360,
          30,
          'formula',
          {color: P.white, a: aH, glow: 12},
        );
        safeText(g, 'Stretches Wider, Never Shrinks in Area', 515, 766, 22, 'anchor', {
          color: P.gold,
          a: aH * 0.92,
          weight: 700,
        });
      }

      // Sub-Phase 1B: Exact 1:1 Moment Growth Plot (E[Y_n] = 1 flat vs E[Y_n^2] = n & var = n - 1 exploding!)
      if (momPlotIn > 0.008) {
        const aM = a1 * momPlotIn;
        safeText(g, 'Moment Growth vs. Index', 515, 134, 24, 'anchor', {
          color: P.coral,
          a: aM,
          weight: 700,
        });

        const axM = createAxes2D({
          x0: 162,
          x1: 882,
          y0: 668,
          y1: 214,
          xRange: [0, 16],
          yRange: [0, 16.5],
        });
        drawAxes2D(g, axM, {
          a: aM * 0.9,
          gridAlpha: 0.1,
          xTicks: [4, 8, 12, 16],
          yTicks: [4, 8, 12, 16],
        });
        g.tex(`\\textcolor{${P.gloss}}{n}`, axM.x1 + 30, axM.y0, 24, 'formula', {a: aM});

        // Flat golden line E[Y_n] = 1 forever (never 0!)
        const py1 = axM.py(1);
        g.line([axM.px(1), py1, axM.px(15.6), py1], P.gold, 3.6, aM * 0.96, false, true, false, 12);
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y_n] = 1}`, axM.px(11.8), py1 - 28, 23, 'formula', {
          a: aM,
          glow: 8,
        });

        // Skyrocketing coral line E[Y_n^2] = n -> infty!
        if (tEq2 > 0.005) {
          const nTop = mix(5.5, 15.6, ease(tExplode));
          drawCurve2D(g, axM, (x) => x, {
            xMin: 1,
            xMax: nTop,
            color: P.coral,
            st: 4.0,
            a: aM * tEq2,
            glow: 14,
            steps: 64,
          });
          drawGlowDot(g, axM.px(nTop), axM.py(nTop), 7.5, P.coral, {a: aM * tEq2, glow: 14});
          g.tex(`\\textcolor{${P.coral}}{\\mathbb{E}[Y_n^2] = n}`, axM.px(6.4), axM.py(11.8), 25, 'formula', {
            a: aM * tEq2,
            glow: 10,
          });
        }

        // Variance line var(Y_n) = n - 1 -> infty (dashed orange, arrow=false!)
        if (tVarBlow > 0.005) {
          drawCurve2D(g, axM, (x) => Math.max(0, x - 1), {
            xMin: 1,
            xMax: mix(1, 15.6, ease(tVarBlow)),
            color: P.orange,
            st: 2.8,
            a: aM * tVarBlow * 0.92,
            dashed: true,
            glow: 8,
            steps: 64,
          });
          g.tex(`\\textcolor{${P.orange}}{\\operatorname{var}(Y_n) = n - 1}`, axM.px(11.2), axM.py(6.4), 23, 'formula', {
            a: aM * tVarBlow,
            glow: 8,
          });
        }

        safeText(g, 'Mean Stays Constant  ·  Second Moment Explodes', 515, 766, 22, 'anchor', {
          color: P.coral,
          a: aM * 0.94,
          weight: 700,
        });
      }

      // ---- RIGHT ALGEBRAIC STAGE (x = 980..1860, rx = 1420) ----
      const rx = 1420;

      // Option Winner Strip (y = 178): ALL 3 strictly identical neutral P.white until spoken "one[86]"
      const uWin1 = ease(tWin1);
      const [winWhiteA, winGoldA] = crossfade(tWin1);
      const dimOpt = mix(1.0, 0.36, uWin1);
      drawRing(g, 1185, 178, 36, P.white, {st: 2.2, a: a1 * dimOpt * mix(1.0, 0.45, ease(tCross0)), glow: 4});
      g.tex(`0`, 1185, 178, 30, 'formula', {color: P.white, a: a1 * dimOpt});
      if (tCross0 > 0.005) {
        drawCross(g, 1185, 178, 32, P.coral, {st: 3.4, a: a1 * tCross0, glow: 12});
      }

      const rW = mix(36, 46, uWin1);
      const stW = mix(2.2, 3.6, uWin1);
      const glowRingW = mix(4, 16, uWin1);
      const szW = mix(30, 38, uWin1);
      const glowTexW = mix(0, 14, uWin1);
      if (winWhiteA > 0.005) {
        drawRing(g, 1420, 178, rW, P.white, {st: stW, a: a1 * winWhiteA, glow: glowRingW});
        g.tex(`1`, 1420, 178, szW, 'formula', {color: P.white, a: a1 * winWhiteA, glow: glowTexW});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 1420, 178, rW, P.gold, {st: stW, a: a1 * winGoldA, glow: glowRingW});
        g.tex(`1`, 1420, 178, szW, 'formula', {color: P.gold, a: a1 * winGoldA, glow: glowTexW});
      }
      if (tWin1 > 0.005) {
        drawCheckMark(g, 1496, 178, 18, P.green, {st: 3.2, a: a1 * tWin1, glow: 12});
      }

      const dimInf = dimOpt * mix(1.0, 0.8, uWin1);
      drawRing(g, 1655, 178, 36, P.white, {st: 2.2, a: a1 * dimInf, glow: 4});
      g.tex(`\\infty`, 1655, 178, 30, 'formula', {color: P.white, a: a1 * dimInf});

      // First Moment Exact Substitution & Cancellation (y = 312..424)
      if (tPlugE > 0.005) {
        g.tex(
          `\\mathbb{E}[Y_n] = 0\\!\\left(1 - \\frac{1}{n}\\right) + \\textcolor{${P.gold}}{n} \\cdot \\textcolor{${P.coral}}{\\frac{1}{n}}`,
          rx,
          312,
          35,
          'formula',
          {color: P.white, a: a1 * clamp(tPlugE * 1.4), write: tPlugE, glow: 10},
        );
      }
      if (tCancel > 0.005) {
        const uC = ease(tCancel);
        // Twin emerald cancellation slashes striking dead-center through gold n and coral denominator n!
        g.line([1538, 326, mix(1538, 1570, uC), mix(326, 296, uC)], P.green, 3.2, a1 * tCancel, false, true, false, 10);
        g.line([1595, 352, mix(1595, 1627, uC), mix(352, 322, uC)], P.green, 3.2, a1 * tCancel, false, true, false, 10);
      }
      if (tLock1 > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{\\mathbb{E}[Y_n] = 1} \\qquad (\\forall\\,n \\ge 1)`,
          rx,
          418,
          38,
          'formula',
          {color: P.white, a: a1 * clamp(tLock1 * 1.4), write: tLock1, glow: 14},
        );
        g.line([1185, 456, 1655, 456], P.gold, 2.0, a1 * tLock1 * 0.72, false, false, false, 8);
      }

      // Second Moment & Variance Explosion (y = 508..728)
      if (tMom2Swap > 0.005) {
        g.line([1040, 502, 1800, 502], P.axis, 1.3, a1 * tMom2Swap * 0.52, false, false, true);
        safeText(g, 'Second Moment and Variance', rx, 536, 24, 'anchor', {
          color: P.coral,
          a: a1 * tMom2Swap,
          weight: 700,
        });
      }

      const [e2Out, e2InfIn] = phaseSwap(tExplodeEq);
      if (tEq2 > 0.005 && e2Out > 0.008) {
        g.tex(
          `\\mathbb{E}[Y_n^2] = 0 + \\textcolor{${P.coral}}{n^2} \\cdot \\frac{1}{n} = \\textcolor{${P.coral}}{n}`,
          rx,
          616,
          36,
          'formula',
          {color: P.white, a: a1 * clamp(tEq2 * 1.4) * e2Out, write: tEq2, glow: 12},
        );
      }
      if (e2InfIn > 0.008) {
        g.tex(
          `\\mathbb{E}[Y_n^2] = \\textcolor{${P.coral}}{n^2} \\cdot \\frac{1}{n} = \\textcolor{${P.coral}}{n \\longrightarrow \\infty}`,
          rx,
          616,
          36,
          'formula',
          {color: P.white, a: a1 * e2InfIn, glow: 14},
        );
      }

      if (tVarBlow > 0.005) {
        g.tex(
          `\\operatorname{var}(Y_n) = \\mathbb{E}[Y_n^2] - (\\mathbb{E}[Y_n])^2 = \\textcolor{${P.coral}}{n - 1 \\longrightarrow \\infty}`,
          rx,
          724,
          30,
          'formula',
          {color: P.white, a: a1 * clamp(tVarBlow * 1.4), write: tVarBlow, glow: 12},
        );
      }
    }

    // =========================================================================
    // PHASE 2 (f = 2590..3901): Tsitsiklis's Crucial Warning Synthesis
    // =========================================================================
    if (p2In > 0.004) {
      const a2 = p2In;

      // Top Paradox Recap Line (y = 158)
      g.tex(
        `\\textcolor{${P.green}}{Y_n \\xrightarrow{\\;P\\;} 0} \\qquad\\text{yet}\\qquad \\textcolor{${P.gold}}{\\mathbb{E}[Y_n] = 1},\\quad \\textcolor{${P.coral}}{\\operatorname{var}(Y_n) = n - 1 \\to \\infty}`,
        960,
        158,
        34,
        'formula',
        {color: P.white, a: a2, glow: 12},
      );
      g.line([210, 218, 1710, 218], P.axis, 1.3, a2 * 0.5, false, false, true);

      // Vertical spine separating Left (What Conv. in Prob. Certifies) & Right (What It Stays Silent On)
      g.line([960, 248, 960, 672], P.axis, 1.3, a2 * 0.45, false, false, true);

      // Left Wing (cx = 525): Certifies Shrinking Tail Probability
      if (tCertifies > 0.005) {
        const aC = a2 * tCertifies;
        drawCheckMark(g, 330, 304, 20, P.green, {st: 3.2, a: aC, glow: 12});
        safeText(g, 'Controls Tail Probability', 558, 304, 27, 'anchor', {
          color: P.green,
          a: aC,
          weight: 700,
        });

        // Clean miniature axis illustrating vanishing tail probability
        const axMiniL = createAxes2D({
          x0: 230,
          x1: 820,
          y0: 500,
          y1: 368,
          xRange: [-3.4, 3.4],
          yRange: [0, 0.95],
        });
        g.line([axMiniL.x0, axMiniL.y0, axMiniL.x1 + 12, axMiniL.y0], P.gloss, 2.0, aC * 0.85, true, false);
        const fTight = (x: number) => normalPdf(x, 0, 0.48);
        drawShadedArea(g, axMiniL, fTight, -1.1, 1.1, P.green, {fillAlpha: 0.28, a: aC, steps: 40, lineColor: P.green, st: 3.0});
        drawShadedArea(g, axMiniL, fTight, -3.2, -1.1, P.coral, {fillAlpha: 0.35, a: aC, steps: 20, lineColor: P.coral, st: 2.2});
        drawShadedArea(g, axMiniL, fTight, 1.1, 3.2, P.coral, {fillAlpha: 0.35, a: aC, steps: 20, lineColor: P.coral, st: 2.2});
        g.line([axMiniL.px(-1.1), axMiniL.y1 + 12, axMiniL.px(-1.1), axMiniL.y0], P.gold, 2.2, aC * 0.88, false, false, true);
        g.line([axMiniL.px(1.1), axMiniL.y1 + 12, axMiniL.px(1.1), axMiniL.y0], P.gold, 2.2, aC * 0.88, false, false, true);

        g.tex(`\\textcolor{${P.green}}{P(|Y_n - a| \\ge \\epsilon) \\longrightarrow 0}`, 525, 594, 33, 'formula', {
          a: a2 * clamp(tCertifies * 1.4),
          write: tCertifies,
          glow: 12,
        });
      }

      // Right Wing (cx = 1395): Silent on Tail Distance / Leverage
      if (tSilent > 0.005) {
        const aS = a2 * tSilent;
        drawCross(g, 1212, 304, 18, P.coral, {st: 3.4, a: aS, glow: 12});
        safeText(g, 'Silent on Tail Leverage', 1435, 304, 27, 'anchor', {
          color: P.coral,
          a: aS,
          weight: 700,
        });

        // Clean miniature lever showing tiny distant spike flying far rightward with huge leverage!
        const axMiniR = createAxes2D({
          x0: 1090,
          x1: 1700,
          y0: 500,
          y1: 368,
          xRange: [-1, 14],
          yRange: [0, 1.1],
        });
        g.line([axMiniR.x0, axMiniR.y0, axMiniR.x1 + 12, axMiniR.y0], P.gloss, 2.0, aS * 0.85, true, false);
        drawStem(g, axMiniR, 0, 0.92, P.cyan, {a: aS, st: 5.5, dotR: 7.5, glow: 10});
        const spX = mix(4, 12.6, ease(tSilent));
        drawStem(g, axMiniR, spX, 0.16, P.coral, {a: aS, st: 4.5, dotR: 7.5, glow: 12});
        g.line([axMiniR.px(0) + 14, 446, axMiniR.px(spX) - 14, 446], P.gold, 2.6, aS * 0.92, true, true, false, 10);
        g.tex(`\\textcolor{${P.gold}}{\\text{far distance } n}`, (axMiniR.px(0) + axMiniR.px(spX)) * 0.5, 416, 22, 'formula', {
          a: aS,
          glow: 8,
        });

        g.tex(`\\textcolor{${P.coral}}{\\text{Distance} \\times \\text{Tail Prob.}} \\;\\text{unbounded}`, 1395, 594, 30, 'formula', {
          color: P.white,
          a: a2 * clamp(tSilent * 1.4),
          write: tSilent,
          glow: 12,
        });
      }

      // Culminating Takeaway Rule (y = 758 << 885!)
      if (tHijack > 0.005) {
        g.line([280, 694, 1640, 694], P.gold, 2.0, a2 * tHijack * 0.72, false, false, false, 10);
        safeText(g, 'Far-Off Tails Can Hijack Means and Variances', 960, 766, 30, 'anchor', {
          color: P.gold,
          a: a2 * tHijack,
          weight: 700,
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
