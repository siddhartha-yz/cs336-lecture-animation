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
// Exact Analytical Distributions & Pure-Geometry Helpers (ZERO g.rect())
// ---------------------------------------------------------------------------

/** Normalized Gaussian PDF N(mu, sigma^2) with exact area = 1. */
function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/**
 * Exact continuous asymmetric PDF with mean mu = 0 and variance sigma^2 = 1:
 *   0.65 * N(-0.42, 0.72^2) + 0.35 * N(+0.78, sqrt(0.9584)^2)
 *   E[X]   = 0.65(-0.42) + 0.35(0.78) = 0
 *   Var(X) = 0.65(0.5184 + 0.1764) + 0.35(0.9584 + 0.6084) = 0.45162 + 0.54838 = 1
 */
const ASYM_S2 = Math.sqrt(0.9584);
function asymUnitPdf(x: number): number {
  return 0.65 * normalPdf(x, -0.42, 0.72) + 0.35 * normalPdf(x, 0.78, ASYM_S2);
}

/** Scaled/shifted exact asymmetric PDF with mean mu and standard deviation sigma. */
function asymPdf(x: number, mu: number, sigma: number): number {
  return asymUnitPdf((x - mu) / sigma) / sigma;
}

/**
 * Four exact (mu = 0, sigma = 1) continuous classroom quiz distributions for s12.
 * Any convex combination of unit-(mu=0, sigma=1) densities preserves exact mu = 0, sigma = 1!
 */
const SKEW_S2 = Math.sqrt(0.320608 / 0.28);
const BIMOD_S = Math.sqrt(1 - 0.82 * 0.82);
const WILD_S3 = Math.sqrt(0.12772 / 0.2);

function quizShapeBell(x: number): number {
  return normalPdf(x, 0, 1);
}
function quizShapeSkew(x: number): number {
  return 0.72 * normalPdf(x, 0.42, 0.56) + 0.28 * normalPdf(x, -1.08, SKEW_S2);
}
function quizShapeBimodal(x: number): number {
  return 0.5 * normalPdf(x, -0.82, BIMOD_S) + 0.5 * normalPdf(x, 0.82, BIMOD_S);
}
function quizShapeWild(x: number): number {
  return (
    0.36 * normalPdf(x, -1.05, 0.35) +
    0.44 * normalPdf(x, 0.3, 0.45) +
    0.2 * normalPdf(x, 1.23, WILD_S3)
  );
}

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D (ZERO g.rect()). */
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
    steps = 72,
    lineColor,
    st = 2.6,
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

/** Smooth shaded region strictly between fnBot(x) and fnTop(x) over [xFrom, xTo]. */
function drawShadedBetween(
  g: Stage,
  ax: Axes2D,
  fnBot: (x: number) => number,
  fnTop: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {fillAlpha = 0.2, a = 1, steps = 56}: {fillAlpha?: number; a?: number; steps?: number} = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const top: Point[] = [];
  const bot: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const px = ax.px(xv);
    const syT = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(fnTop(xv))));
    const syB = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(fnBot(xv))));
    top.push([px, Math.min(syT, syB)]);
    bot.push([px, Math.max(syT, syB)]);
  }
  g.poly([...top, ...bot.reverse()], {fill: color, fillAlpha, a, st: 0, main: false});
}

/** Crisp balance-fulcrum triangle supporting a distribution's mean mu. */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const h = size * 0.9;
  const halfW = size * 0.66;
  g.poly(
    [
      [cx, tipY + 1],
      [cx - halfW, tipY + h],
      [cx + halfW, tipY + h],
    ],
    {fill: color, fillAlpha: 0.34, line: color, st: 2.2, a, glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 4.2, color, {a, glow});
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
  g.line([x0, yB, x1, yB], color, 1.4, a * 0.52, false, false, false, glow * 0.3);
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
    jawH = 14,
    a = 1,
    t = 1,
    st = 2.6,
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

/** Draw a smooth hand-inked curve across an archival cotton-paper miniature. */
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
    g.path(sub, color, st, a, false, dashed, 0);
  }
}

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09..s16) — First-Principles Chebyshev, k-Sigma, Q1 Hold, Plate #1
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: First-Principles Continuous Chebyshev Setup & Center Excision
  // frames=3827, speechFrames=3788, maxAnimFinish<=3773
  // =========================================================================
  s09_chebyshev_continuous_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tMarkovRecap = onAt(b, 54, 72); // SEG 01: "Chebyshev's inequality in one quick step from Markov"
    const tFirstPrinc = onAt(b, 414, 72); // SEG 02: "re-proves it from first principles"
    const tDensity = onAt(b, 743, 96); // SEG 03: "let X be a continuous random variable with density f_X(x)"
    const tDiscreteCont = onAt(b, 1094, 72); // SEG 04: "works identically across discrete and continuous worlds"
    const tDiscreteOut = offAt(b, 1322, 54); // fade out bridge gloss as variance integral enters
    const tVarDef = onAt(b, 1399, 108); // SEG 05: "variance sigma^2 integrates (x - mu)^2 f_X(x) over real line"
    const tNonneg = onAt(b, 1974, 84); // SEG 06: "both quadratic weight (x - mu)^2 and density f_X(x) are nonnegative"
    const tDistC = onAt(b, 2394, 78); // SEG 07: "Pick any positive distance c from mean mu"
    const tWalls = onAt(b, 2659, 84); // SEG 08: "Drop two golden vertical walls symmetrically at mu - c and mu + c"
    const tDropCenter = onAt(b, 3006, 108); // SEG 09: "Dropping the nonnegative central strip can only shrink the integral"
    const tDropEq = onAt(b, 3242, 84); // SEG 09: "can only shrink the integral" -> swap to two-tail >=
    const tTailsGlow = onAt(b, 3455, 96); // SEG 10: "sum of two outer tail integrals..." (settles 3551 <= 3773)

    safeText(g, 'Chebyshev  ·  First-Principles Continuous Proof', 960, 56, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- TOP EQUATION SLOT (y = 148): Strictly Disjoint phaseSwap Chain ----
    const [recapOut, defIn] = phaseSwap(tVarDef);
    const [defOut, twoTailIn] = phaseSwap(tDropEq);

    // Phase 1A: Brief Markov-derived recall before variance definition enters
    if (tMarkovRecap > 0.005 && recapOut > 0.005) {
      const a1 = tMarkovRecap * recapOut;
      const [m1Out, m2In] = phaseSwap(tFirstPrinc);
      if (m1Out > 0.006) {
        g.tex(
          `\\text{Via Markov:}\\quad \\textcolor{${P.coral}}{P(|X - \\mu| \\ge c)} \\;\\le\\; \\frac{\\textcolor{${P.gold}}{\\sigma^2}}{\\textcolor{${P.gold}}{c^2}}`,
          960,
          148,
          34,
          'formula',
          {color: P.white, a: a1 * m1Out, write: tMarkovRecap, glow: 8},
        );
      }
      if (m2In > 0.006) {
        g.tex(
          `\\text{Direct Proof from First Principles:}\\quad \\textcolor{${P.cyan}}{X} \\;\\text{continuous, density}\\; \\textcolor{${P.cyan}}{f_X(x)}`,
          960,
          148,
          30,
          'formula',
          {color: P.white, a: a1 * m2In, glow: 8},
        );
      }
    }

    // Phase 1B: Full Real-Line Variance Integral
    if (defIn > 0.005 && defOut > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;=\\; \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{(x - \\mu)^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        148,
        38,
        'formula',
        {color: P.white, a: defIn * defOut, glow: 12},
      );
    }

    // Phase 1C: Shrunk Inequality Keeping Only the Two Outer Tails
    if (twoTailIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;\\ge\\; \\textcolor{${P.coral}}{\\int_{-\\infty}^{\\mu - c} (x - \\mu)^2 f_X(x)\\,dx} \\;+\\; \\textcolor{${P.coral}}{\\int_{\\mu + c}^{\\infty} (x - \\mu)^2 f_X(x)\\,dx}`,
        960,
        148,
        33,
        'formula',
        {color: P.white, a: twoTailIn, glow: 12},
      );
    }

    // Brief discrete <-> continuous analogy whisper (upper right, vanishes cleanly before variance def)
    if (tDiscreteCont > 0.005 && tDiscreteOut > 0.005) {
      g.tex(
        `\\textcolor{${P.gloss}}{\\sum_x \\;\\longleftrightarrow\\; \\int_{-\\infty}^{\\infty} dx}`,
        1620,
        242,
        24,
        'formula',
        {a: tDiscreteCont * tDiscreteOut * 0.9, write: tDiscreteCont, glow: 4},
      );
    }

    // ---- CENTER HERO STAGE: Continuous PDF f_X(x) + Quadratic Weight + Weighted Integrand ----
    const ax = createAxes2D({
      x0: 150,
      x1: 1770,
      y0: 618,
      y1: 248,
      xRange: [-4.2, 4.2],
      yRange: [0, 0.72],
    });
    const cVal = 1.55;
    const pdf = (x: number) => asymPdf(x, 0, 1);
    // Exact weighted integrand (x - mu)^2 f_X(x), peak ~0.50 -> fits 1:1 on yRange [0, 0.72]!
    const weighted = (x: number) => x * x * pdf(x);
    // Reference quadratic bowl scaled gently for visual overlay
    const bowlRef = (x: number) => 0.068 * x * x;

    // Clean real-line horizontal axis (dashed=false, arrow=true)
    if (tDensity > 0.005) {
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, tDensity * 0.9, true, true);
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: tDensity * 0.92});

      // Exact continuous asymmetric density f_X(x)
      const pdfDim = mix(1.0, 0.56, ease(tDropCenter));
      drawShadedArea(g, ax, pdf, -4.1, 4.1, P.cyan, {
        fillAlpha: 0.14 * pdfDim,
        a: tDensity,
        steps: 96,
      });
      drawCurve2D(g, ax, pdf, {
        color: P.cyan,
        st: 4.0,
        a: tDensity * mix(1.0, 0.72, ease(tDropCenter)),
        t: tDensity,
        xMin: -4.1,
        xMax: 4.1,
        glow: 10,
        steps: 96,
      });

      // Mean fulcrum at mu = 0
      const pxMu = ax.px(0);
      g.line([pxMu, ax.y0, pxMu, ax.py(pdf(0))], P.cyan, 1.8, tDensity * 0.55, false, false, true);
      drawFulcrum(g, pxMu, ax.y0, 17, P.cyan, {a: tDensity, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, ax.y0 + 38, 28, 'formula', {a: tDensity, glow: 8});

      // Curve label f_X(x) positioned cleanly near left crest
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(-0.78), ax.py(pdf(-0.42)) - 34, 26, 'formula', {
        a: clamp(tDensity * 1.4),
        write: tDensity,
        glow: 8,
      });
    }

    // ---- WEIGHTED INTEGRAND (x - mu)^2 f_X(x) & CENTER EXCISION ----
    if (tVarDef > 0.005) {
      const uVar = ease(tVarDef);
      // Dashed violet parabola guide (x - mu)^2 (arrow=false!)
      drawCurve2D(g, ax, bowlRef, {
        color: P.purple,
        st: 2.0,
        a: tVarDef * 0.52,
        t: tVarDef,
        xMin: -3.2,
        xMax: 3.2,
        dashed: true,
        glow: 4,
        steps: 72,
      });
      g.tex(`\\textcolor{${P.purple}}{(x - \\mu)^2}`, ax.px(2.48), ax.py(bowlRef(2.85)) - 12, 23, 'formula', {
        align: 'right',
        a: tVarDef * 0.88,
        glow: 6,
      });

      const weightedLive = (x: number) => weighted(x) * uVar;
      const [tailViolet, tailCoral] = crossfade(tTailsGlow);
      const centerAlpha = mix(1.0, 0.06, ease(tDropCenter));

      // Central strip (-c, +c): shrinks cleanly away when dropped!
      drawShadedArea(g, ax, weightedLive, -cVal, cVal, P.purple, {
        fillAlpha: 0.3 * centerAlpha,
        a: tVarDef,
        steps: 44,
        lineColor: P.purple,
        st: 2.8,
        glow: 8 * centerAlpha,
      });

      // Left outer tail (-4.1 .. -c) & Right outer tail (+c .. +4.1): smooth violet -> coral crossfade!
      if (tailViolet > 0.008) {
        drawShadedArea(g, ax, weightedLive, -4.1, -cVal, P.purple, {
          fillAlpha: 0.3,
          a: tVarDef * tailViolet,
          steps: 48,
          lineColor: P.purple,
          st: 3.0,
          glow: 8,
        });
        drawShadedArea(g, ax, weightedLive, cVal, 4.1, P.purple, {
          fillAlpha: 0.3,
          a: tVarDef * tailViolet,
          steps: 48,
          lineColor: P.purple,
          st: 3.0,
          glow: 8,
        });
      }
      if (tailCoral > 0.008) {
        drawShadedArea(g, ax, weightedLive, -4.1, -cVal, P.coral, {
          fillAlpha: 0.42,
          a: tVarDef * tailCoral,
          steps: 48,
          lineColor: P.coral,
          st: 3.6,
          glow: 14,
        });
        drawShadedArea(g, ax, weightedLive, cVal, 4.1, P.coral, {
          fillAlpha: 0.42,
          a: tVarDef * tailCoral,
          steps: 48,
          lineColor: P.coral,
          st: 3.6,
          glow: 14,
        });
      }

      // Label for the weighted integrand curve cleanly right of dashed parabola (ZERO stroke crossing!)
      g.tex(`\\textcolor{${P.purple}}{(x - \\mu)^2 f_X(x)}`, ax.px(2.96), ax.py(0.28), 23, 'formula', {
        align: 'left',
        a: clamp(tVarDef * 1.4) * mix(1.0, 0.35, ease(tTailsGlow)),
        write: tVarDef,
        glow: 6,
      });
    }

    // ---- NONNEGATIVITY BASELINE GLOW & LOWER INTERPRETATION SLOT (y = 755) ----
    if (tNonneg > 0.005) {
      const [nnOut, dropIn] = phaseSwap(tDropCenter);
      if (nnOut > 0.008) {
        g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.green, 3.6, tNonneg * nnOut * 0.72, false, false, false, 12);
        g.tex(
          `\\textcolor{${P.purple}}{(x - \\mu)^2 \\ge 0} \\quad\\text{and}\\quad \\textcolor{${P.cyan}}{f_X(x) \\ge 0} \\quad\\Longrightarrow\\quad \\textcolor{${P.green}}{\\text{Integrand} \\ge 0 \\text{ everywhere}}`,
          960,
          758,
          27,
          'formula',
          {color: P.white, a: clamp(tNonneg * 1.4) * nnOut, write: tNonneg, glow: 8},
        );
      }
      if (dropIn > 0.008) {
        safeText(g, 'Center Dropped  ·  Two Outer Tails Remain', 960, 742, 24, 'anchor', {
          color: P.coral,
          a: dropIn,
          weight: 700,
        });
      }
    }

    // ---- SYMMETRIC DISTANCE c CALIPERS & TWO GOLDEN VERTICAL WALLS ----
    const pxMu = ax.px(0);
    const pxL = ax.px(-cVal);
    const pxR = ax.px(cVal);

    if (tDistC > 0.005) {
      const yCal = ax.y0 + 78;
      drawCaliper(g, pxL, pxMu - 6, yCal, P.gold, {jawH: 10, a: tDistC * mix(1.0, 0.45, ease(tTailsGlow)), t: tDistC, st: 2.2, glow: 6});
      drawCaliper(g, pxMu + 6, pxR, yCal, P.gold, {jawH: 10, a: tDistC * mix(1.0, 0.45, ease(tTailsGlow)), t: tDistC, st: 2.2, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{c}`, (pxL + pxMu) * 0.5, yCal - 20, 22, 'formula', {
        a: tDistC * mix(1.0, 0.55, ease(tTailsGlow)),
      });
      g.tex(`\\textcolor{${P.gold}}{c}`, (pxMu + pxR) * 0.5, yCal - 20, 22, 'formula', {
        a: tDistC * mix(1.0, 0.55, ease(tTailsGlow)),
      });
    }

    if (tWalls > 0.005) {
      const uW = ease(tWalls);
      const yCur = mix(ax.y1, ax.y0, uW);
      g.line([pxL, ax.y1, pxL, yCur], P.gold, 3.4, tWalls, false, true, false, 12);
      g.line([pxR, ax.y1, pxR, yCur], P.gold, 3.4, tWalls, false, true, false, 12);
      drawGlowDot(g, pxL, ax.y0, 5.5, P.gold, {a: tWalls, glow: 10});
      drawGlowDot(g, pxR, ax.y0, 5.5, P.gold, {a: tWalls, glow: 10});

      g.tex(`\\textcolor{${P.gold}}{\\mu - c}`, pxL, ax.y0 + 38, 26, 'formula', {
        a: clamp(tWalls * 1.4),
        write: tWalls,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{\\mu + c}`, pxR, ax.y0 + 38, 26, 'formula', {
        a: clamp(tWalls * 1.4),
        write: tWalls,
        glow: 8,
      });
    }

    // ---- OUTER TAIL SURVIVOR LABELS (SEG 10) ----
    if (tTailsGlow > 0.005) {
      drawBrace(g, ax.x0 + 18, pxL - 12, ax.y0 + 106, {dir: 'down', depth: 14, color: P.coral, st: 2.2, a: tTailsGlow, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{x \\le \\mu - c}`, (ax.x0 + pxL) * 0.5, ax.y0 + 148, 24, 'formula', {
        a: clamp(tTailsGlow * 1.4),
        write: tTailsGlow,
        glow: 8,
      });
      drawBrace(g, pxR + 12, ax.x1 - 18, ax.y0 + 106, {dir: 'down', depth: 14, color: P.coral, st: 2.2, a: tTailsGlow, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{x \\ge \\mu + c}`, (pxR + ax.x1) * 0.5, ax.y0 + 148, 24, 'formula', {
        a: clamp(tTailsGlow * 1.4),
        write: tTailsGlow,
        glow: 8,
      });
    }
  },

  // =========================================================================
  // s10: Bounding Both Outer Tails to Lock Chebyshev's Inequality
  // frames=4021, speechFrames=3982, maxAnimFinish<=3967
  // =========================================================================
  s10_chebyshev_two_tail_proof: (g, b) => {
    const intro = b.intro(0.5);
    const tTailsFocus = onAt(b, 77, 78); // SEG 01: "those two surviving outer tail regions beyond mu - c and mu + c"
    const tDistGeC = onAt(b, 541, 84); // SEG 02: "distance from mu is at least c"
    const tShelf = onAt(b, 733, 96); // SEG 03: "(x - mu)^2 sits everywhere on or above flat golden shelf c^2"
    const tClamp = onAt(b, 1205, 96); // SEG 04: "Replacing (x - mu)^2 by constant floor c^2 lowers both tail integrals"
    const tFactor = onAt(b, 1646, 96); // SEG 05: "factor constant c^2 straight outside both integrals"
    const tLeftProb = onAt(b, 2358, 84); // SEG 07: "left integral equals probability X <= mu - c"
    const tRightProb = onAt(b, 2660, 84); // SEG 08: "right integral equals probability X >= mu + c"
    const tCombine = onAt(b, 2983, 96); // SEG 09: "Together those two disjoint tails give P(|X - mu| >= c)"
    const tDivide = onAt(b, 3388, 108); // SEG 10: "Dividing by c^2 locks Chebyshev's inequality"
    const tLockGlow = onAt(b, 3619, 108); // SEG 10: final formula lock & checkmark (settles 3727 <= 3967)

    safeText(g, 'Chebyshev Proof  ·  Clamping Both Outer Tails', 960, 56, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER GEOMETRIC STAGE: Parabola (x - mu)^2 Above Golden Shelf c^2 + Coral Outer PDF Tails ----
    const ax = createAxes2D({
      x0: 170,
      x1: 1750,
      y0: 510,
      y1: 162,
      xRange: [-3.6, 3.6],
      yRange: [0, 5.4],
    });
    const cVal = 1.45;
    const cSq = cVal * cVal; // 2.1025
    const para = (x: number) => x * x;
    const pdfScaled = (x: number) => 3.3 * asymPdf(x, 0, 1);
    const pxMu = ax.px(0);
    const pxL = ax.px(-cVal);
    const pxR = ax.px(cVal);
    const pyShelf = ax.py(cSq);

    // Axis baseline + vertical walls at mu - c and mu + c
    g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.4, intro * 0.9, true, true);
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 46, ax.y0, 26, 'formula', {a: intro * 0.9});
    drawFulcrum(g, pxMu, ax.y0, 15, P.cyan, {a: intro, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, ax.y0 + 36, 25, 'formula', {a: intro});
    g.tex(`\\textcolor{${P.gold}}{\\mu - c}`, pxL, ax.y0 + 36, 25, 'formula', {a: intro});
    g.tex(`\\textcolor{${P.gold}}{\\mu + c}`, pxR, ax.y0 + 36, 25, 'formula', {a: intro});

    // Faint central density f_X(x) + glowing coral surviving outer tails
    drawCurve2D(g, ax, pdfScaled, {
      color: P.cyan,
      st: 2.2,
      a: intro * 0.42,
      xMin: -3.5,
      xMax: 3.5,
      glow: 4,
      steps: 96,
    });
    const leftBoost = mix(0.32, 0.56, ease(tLeftProb) * mix(1.0, 0.45, ease(tCombine)));
    const rightBoost = mix(0.32, 0.56, ease(tRightProb) * mix(1.0, 0.45, ease(tCombine)));
    drawShadedArea(g, ax, pdfScaled, -3.5, -cVal, P.coral, {
      fillAlpha: leftBoost,
      a: intro * mix(0.65, 1.0, ease(tTailsFocus)),
      steps: 44,
      lineColor: P.coral,
      st: 3.2,
      glow: 12,
    });
    drawShadedArea(g, ax, pdfScaled, cVal, 3.5, P.coral, {
      fillAlpha: rightBoost,
      a: intro * mix(0.65, 1.0, ease(tTailsFocus)),
      steps: 44,
      lineColor: P.coral,
      st: 3.2,
      glow: 12,
    });

    // Golden vertical walls at mu - c and mu + c
    g.line([pxL, ax.y1 + 14, pxL, ax.y0], P.gold, 2.6, intro * 0.86, false, false, true, 6);
    g.line([pxR, ax.y1 + 14, pxR, ax.y0], P.gold, 2.6, intro * 0.86, false, false, true, 6);

    // Rising violet parabola (x - mu)^2 (dims softly once clamped down onto the shelf c^2!)
    const paraAlpha = mix(1.0, 0.44, ease(tClamp));
    drawCurve2D(g, ax, para, {
      color: P.purple,
      st: 3.8,
      a: intro * paraAlpha,
      xMin: -2.32,
      xMax: 2.32,
      glow: 10 * paraAlpha,
      steps: 88,
    });
    g.tex(`\\textcolor{${P.purple}}{(x - \\mu)^2}`, ax.px(2.42), ax.py(para(2.26)), 25, 'formula', {
      a: intro * mix(1.0, 0.55, ease(tClamp)),
      align: 'left',
      glow: 8,
    });

    // Sample point x in right tail showing |x - mu| >= c (SEG 02)
    if (tDistGeC > 0.005) {
      const xSample = 2.08;
      const sx = ax.px(xSample);
      const syPara = ax.py(para(xSample));
      const aSample = tDistGeC * mix(1.0, 0.4, ease(tFactor));
      drawGlowDot(g, sx, ax.y0, 6.0, P.coral, {a: aSample, glow: 12});
      g.tex(`\\textcolor{${P.coral}}{x}`, sx, ax.y0 + 36, 24, 'formula', {a: aSample});
      g.line([sx, ax.y0, sx, syPara], P.purple, 2.0, aSample * 0.72, false, false, true);
      drawGlowDot(g, sx, syPara, 5.5, P.purple, {a: aSample, glow: 10});

      // Centered inside the clean open parabola cup (ZERO line crossings, zero premature squaring spoiler!)
      const [distOnlyOut, sqImpliesIn] = phaseSwap(tShelf);
      if (distOnlyOut > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{|x - \\mu| \\ge c}`, 960, 214, 25, 'formula', {
          color: P.white,
          a: clamp(tDistGeC * 1.4) * distOnlyOut,
          write: tDistGeC,
          glow: 8,
        });
      }
      if (sqImpliesIn > 0.008) {
        g.tex(
          `\\textcolor{${P.coral}}{|x - \\mu| \\ge c} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{(x - \\mu)^2} \\;\\ge\\; \\textcolor{${P.gold}}{c^2}`,
          960,
          214,
          25,
          'formula',
          {color: P.white, a: sqImpliesIn * mix(1.0, 0.72, ease(tFactor)), glow: 8},
        );
      }
    }

    // Flat Golden Shelf at height c^2 across BOTH outer tails (SEG 03)
    if (tShelf > 0.005) {
      const uSh = ease(tShelf);
      // Dashed connector across center (arrow=false!)
      g.line([pxL, pyShelf, pxR, pyShelf], P.gold, 1.6, tShelf * 0.42, false, false, true);
      // Solid luminous golden shelf over left outer tail and right outer tail
      g.line([pxL, pyShelf, mix(pxL, ax.x0, uSh), pyShelf], P.gold, 4.2, tShelf, false, true, false, 14);
      g.line([pxR, pyShelf, mix(pxR, ax.x1, uSh), pyShelf], P.gold, 4.2, tShelf, false, true, false, 14);
      drawGlowDot(g, pxL, pyShelf, 5.8, P.gold, {a: tShelf, glow: 12});
      drawGlowDot(g, pxR, pyShelf, 5.8, P.gold, {a: tShelf, glow: 12});

      // Shaded excess between golden shelf c^2 and rising parabola (x - mu)^2 (fades when clamped!)
      const excessA = tShelf * mix(1.0, 0.14, ease(tClamp));
      drawShadedBetween(g, ax, () => cSq, para, -2.32, -cVal, P.purple, {fillAlpha: 0.28, a: excessA, steps: 36});
      drawShadedBetween(g, ax, () => cSq, para, cVal, 2.32, P.purple, {fillAlpha: 0.28, a: excessA, steps: 36});

      // Right shelf height label c^2
      g.line([ax.x1 - 24, ax.y0, ax.x1 - 24, pyShelf], P.gold, 2.0, tShelf * 0.78, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{c^2}`, ax.x1 + 26, pyShelf, 27, 'formula', {
        a: clamp(tShelf * 1.4),
        write: tShelf,
        glow: 10,
      });
    }

    // ---- LOWER ALGEBRAIC PROOF STAGE (y = 588..855): Strictly Disjoint phaseSwap Chain ----
    g.line([170, 578, 1750, 578], P.axis, 1.2, intro * 0.45, false, false, true);

    const [s1Out, s2In] = phaseSwap(tClamp);
    const [s2Out, s3In] = phaseSwap(tFactor);
    const [s3Out, s4In] = phaseSwap(tCombine);
    const [s4Out, s5In] = phaseSwap(tDivide);

    // Step 1: Two-tail weighted integral from s09
    const w1 = tTailsFocus * s1Out;
    if (w1 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;\\ge\\; \\int_{-\\infty}^{\\mu - c} \\textcolor{${P.purple}}{(x - \\mu)^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx \\;+\\; \\int_{\\mu + c}^{\\infty} \\textcolor{${P.purple}}{(x - \\mu)^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        686,
        35,
        'formula',
        {color: P.white, a: w1, glow: 10},
      );
    }

    // Step 2: Clamping (x - mu)^2 down to constant c^2 inside both integrals
    const w2 = s2In * s2Out;
    if (w2 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;\\ge\\; \\int_{-\\infty}^{\\mu - c} \\textcolor{${P.gold}}{c^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx \\;+\\; \\int_{\\mu + c}^{\\infty} \\textcolor{${P.gold}}{c^2}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        686,
        36,
        'formula',
        {color: P.white, a: w2, glow: 12},
      );
      safeText(g, 'Replace Quadratic Weight by Flat Floor', 960, 774, 23, 'gloss', {
        color: P.gold,
        a: w2 * 0.9,
        weight: 700,
      });
    }

    // Step 3: Factor constant c^2 outside & identify left + right tail probabilities
    const w3 = s3In * s3Out;
    if (w3 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;\\ge\\; \\textcolor{${P.gold}}{c^2}\\!\\left[\\,\\textcolor{${P.coral}}{\\int_{-\\infty}^{\\mu - c} f_X(x)\\,dx} \\;+\\; \\textcolor{${P.coral}}{\\int_{\\mu + c}^{\\infty} f_X(x)\\,dx}\\,\\right]`,
        960,
        668,
        35,
        'formula',
        {color: P.white, a: w3, glow: 12},
      );

      if (tLeftProb > 0.005) {
        drawBrace(g, 778, 1004, 728, {dir: 'down', depth: 16, color: P.coral, st: 2.2, a: w3 * tLeftProb, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{P(X \\le \\mu - c)}`, 891, 780, 25, 'formula', {
          a: w3 * clamp(tLeftProb * 1.4),
          write: tLeftProb,
          glow: 8,
        });
      }
      if (tRightProb > 0.005) {
        drawBrace(g, 1066, 1274, 728, {dir: 'down', depth: 16, color: P.coral, st: 2.2, a: w3 * tRightProb, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{P(X \\ge \\mu + c)}`, 1170, 780, 25, 'formula', {
          a: w3 * clamp(tRightProb * 1.4),
          write: tRightProb,
          glow: 8,
        });
      }
    }

    // Step 4: Two disjoint tails merge into P(|X - mu| >= c)
    const w4 = s4In * s4Out;
    if (w4 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\sigma^2} \\;\\ge\\; \\textcolor{${P.gold}}{c^2}\\,\\textcolor{${P.coral}}{P(|X - \\mu| \\ge c)}`,
        960,
        692,
        44,
        'formula',
        {color: P.white, a: w4, glow: 14},
      );
      safeText(g, 'Two Disjoint Tails Combine Exactly', 960, 774, 23, 'gloss', {
        color: P.coral,
        a: w4 * 0.92,
        weight: 700,
      });
    }

    // Step 5: Divide by c^2 -> Radiant Chebyshev Lock!
    if (s5In > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge c)} \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\sigma^2}}{\\textcolor{${P.gold}}{c^2}}`,
        960,
        686,
        52,
        'formula',
        {color: P.white, a: s5In, glow: 16},
      );
      if (tLockGlow > 0.005) {
        drawCheckMark(g, 668, 686, 22, P.green, {st: 3.4, a: s5In * tLockGlow, glow: 12});
        g.line([716, 756, 1204, 756], P.gold, 2.2, s5In * tLockGlow * 0.72, false, false, false, 8);
        safeText(g, "Chebyshev's Inequality  ·  Proved", 960, 800, 25, 'anchor', {
          color: P.gold,
          a: s5In * tLockGlow,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s11: Variance Spread, Quadratic 1/c^2 Drop, and the k-Sigma Scale
  // frames=3717, speechFrames=3678, maxAnimFinish<=3663
  // =========================================================================
  s11_chebyshev_variance_and_scale: (g, b) => {
    const intro = b.intro(0.5);
    const tVarianceIntuit = onAt(b, 292, 84); // SEG 02: "Variance measures how wide a distribution spreads..."
    const tShrinkSig = onAt(b, 848, 220); // SEG 03: "Hold c fixed and shrink sigma^2 toward zero"
    const tResetSig = onAt(b, 1214, 72); // SEG 04: "Hold sigma^2 fixed..."
    const tPushC = onAt(b, 1300, 220); // SEG 04: "...and push c outward, ceiling drops like 1/c^2"
    const tDimless = onAt(b, 1716, 78); // SEG 05: "more intuitive dimensionless form"
    const tSigmaRuler = onAt(b, 2075, 90); // SEG 06: "measure deviation in multiples of standard deviation sigma"
    const tPlugK = onAt(b, 2321, 90); // SEG 07: "Plug c = k sigma into Chebyshev"
    const tDenom = onAt(b, 2653, 84); // SEG 08: "denominator becomes k^2 sigma^2"
    const tCancel = onAt(b, 2875, 96); // SEG 09: "Top and bottom sigma^2 factors cancel identically -> 1/k^2"
    const tUniversal = onAt(b, 3208, 108); // SEG 10: "for ANY finite variance variable..." (settles 3316 <= 3663)

    safeText(g, 'Variance Spread and the Scale-Free Law', 960, 56, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Vertical stage spine separating Left Live Distribution & Right Envelope / Algebra
    g.line([960, 122, 960, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // ---- LEFT STAGE (x = 108..922): Live Density & Dynamic Walls ----
    // Smooth live parameters:
    //   SEG 01..02: sigma = 1.10, c = 2.0
    //   SEG 03:     sigma shrinks 1.10 -> 0.44 while c = 2.0 stays fixed
    //   SEG 04:     sigma returns 0.44 -> 0.90 while c pushes outward 1.45 -> 3.20
    //   SEG 06..10: settles at sigma = 0.90, c = 2 * sigma = 1.80 (k = 2 visual reference!)
    const sig1 = mix(1.1, 0.44, ease(tShrinkSig));
    const sigLive = mix(sig1, 0.9, ease(tResetSig));
    const cStart = mix(2.0, 1.45, ease(tResetSig));
    const cPush = mix(cStart, 3.2, ease(tPushC));
    const cLive = mix(cPush, 1.8, ease(tSigmaRuler));

    const axL = createAxes2D({
      x0: 120,
      x1: 912,
      y0: 575,
      y1: 215,
      xRange: [-4.2, 4.2],
      yRange: [0, 1.05],
    });
    const pdfLive = (x: number) => asymPdf(x, 0, sigLive);

    // Left stage sub-heading via phaseSwap (raw c vs multiples of sigma)
    const [rawHdrOut, sigHdrIn] = phaseSwap(tSigmaRuler);
    if (rawHdrOut > 0.006) {
      safeText(g, 'Live Distribution  ·  Raw Units', 516, 146, 24, 'anchor', {
        color: P.cyan,
        a: intro * rawHdrOut,
        weight: 700,
      });
    }
    if (sigHdrIn > 0.006) {
      safeText(g, 'Dimensionless Ruler  ·  Multiples of Sigma', 516, 146, 24, 'anchor', {
        color: P.green,
        a: sigHdrIn,
        weight: 700,
      });
    }

    // Horizontal axis + live density + coral outer tails beyond mu +/- cLive
    g.line([axL.x0, axL.y0, axL.x1 + 18, axL.y0], P.gloss, 2.2, intro * 0.9, true, true);
    drawShadedArea(g, axL, pdfLive, -cLive, cLive, P.cyan, {fillAlpha: 0.16, a: intro, steps: 64});
    drawShadedArea(g, axL, pdfLive, -4.1, -cLive, P.coral, {
      fillAlpha: 0.42,
      a: intro,
      steps: 40,
      lineColor: P.coral,
      st: 3.0,
      glow: 10,
    });
    drawShadedArea(g, axL, pdfLive, cLive, 4.1, P.coral, {
      fillAlpha: 0.42,
      a: intro,
      steps: 40,
      lineColor: P.coral,
      st: 3.0,
      glow: 10,
    });
    drawCurve2D(g, axL, pdfLive, {color: P.cyan, st: 3.8, a: intro, xMin: -4.1, xMax: 4.1, glow: 10, steps: 96});

    // Mean fulcrum + golden vertical walls at mu +/- cLive
    const pxMuL = axL.px(0);
    const pxWL = axL.px(-cLive);
    const pxWR = axL.px(cLive);
    drawFulcrum(g, pxMuL, axL.y0, 15, P.cyan, {a: intro, glow: 8});
    g.line([pxWL, axL.y1 + 26, pxWL, axL.y0], P.gold, 3.0, intro * 0.92, false, true, false, 10);
    g.line([pxWR, axL.y1 + 26, pxWR, axL.y0], P.gold, 3.0, intro * 0.92, false, true, false, 10);

    // Axis ticks: cleanly phaseSwap between raw (mu - c, mu, mu + c) and sigma multiples!
    if (rawHdrOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMuL, axL.y0 + 36, 24, 'formula', {a: intro * rawHdrOut});
      g.tex(`\\textcolor{${P.gold}}{\\mu - c}`, pxWL, axL.y0 + 36, 23, 'formula', {a: intro * rawHdrOut});
      g.tex(`\\textcolor{${P.gold}}{\\mu + c}`, pxWR, axL.y0 + 36, 23, 'formula', {a: intro * rawHdrOut});

      // Live caliper showing spread +/- sigma when variance intuition hits
      if (tVarianceIntuit > 0.005) {
        drawCaliper(g, axL.px(-sigLive), axL.px(sigLive), axL.y0 + 82, P.purple, {
          jawH: 10,
          a: tVarianceIntuit * rawHdrOut,
          t: tVarianceIntuit,
          st: 2.6,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.purple}}{\\sigma = ${sigLive.toFixed(2)}}`, 356, 738, 26, 'formula', {
          a: tVarianceIntuit * rawHdrOut,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{c = ${cLive.toFixed(2)}}`, 676, 738, 26, 'formula', {
          a: tVarianceIntuit * rawHdrOut,
          glow: 6,
        });
      }
    }

    if (sigHdrIn > 0.008) {
      // Standardized ruler ticks at 0, +/- sigma, +/- 2sigma, +/- 3sigma (sigLive = 0.90)
      const ticks: readonly {k: number; tex: string; col: string}[] = [
        {k: -3, tex: '-3\\sigma', col: P.gloss},
        {k: -2, tex: '-2\\sigma', col: P.gold},
        {k: -1, tex: '-\\sigma', col: P.green},
        {k: 0, tex: '\\mu', col: P.cyan},
        {k: 1, tex: '+\\sigma', col: P.green},
        {k: 2, tex: '+2\\sigma', col: P.gold},
        {k: 3, tex: '+3\\sigma', col: P.gloss},
      ];
      ticks.forEach(tk => {
        const tx = axL.px(tk.k * sigLive);
        g.line([tx, axL.y0 - 6, tx, axL.y0 + 7], tk.col, 2.0, sigHdrIn * 0.9);
        g.tex(`\\textcolor{${tk.col}}{${tk.tex}}`, tx, axL.y0 + 36, 20, 'formula', {a: sigHdrIn});
      });

      // Emerald unit caliper step = 1 sigma, plus golden span c = k*sigma!
      drawCaliper(g, axL.px(0), axL.px(sigLive), axL.y0 + 82, P.green, {
        jawH: 9,
        a: sigHdrIn,
        t: sigHdrIn,
        st: 2.4,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.green}}{1\\sigma}`, axL.px(sigLive * 0.5), axL.y0 + 114, 21, 'formula', {a: sigHdrIn});

      drawBrace(g, pxMuL, pxWR, axL.y1 + 14, {dir: 'up', depth: 12, color: P.gold, st: 2.2, a: sigHdrIn, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{c = k\\sigma}`, (pxMuL + pxWR) * 0.5, axL.y1 - 14, 25, 'formula', {
        a: sigHdrIn,
        glow: 8,
      });

      safeText(g, 'One Unit = One Standard Deviation', 516, 766, 22, 'gloss', {
        color: P.green,
        a: sigHdrIn * 0.92,
        weight: 700,
      });
    }

    // ---- RIGHT STAGE (x = 995..1835): Phase 1 = Quadratic 1/c^2 Ceiling -> Phase 2 = c = k*sigma Cancellation ----
    const [p1Out, p2In] = phaseSwap(tDimless);

    // RIGHT PHASE 1: Live Chebyshev Ceiling Curve sigma^2 / c^2 vs c
    if (p1Out > 0.008) {
      const aR1 = intro * p1Out;
      safeText(g, 'Chebyshev Tail Ceiling', 1416, 146, 24, 'anchor', {
        color: P.gold,
        a: aR1,
        weight: 700,
      });

      const axR = createAxes2D({
        x0: 1085,
        x1: 1795,
        y0: 575,
        y1: 235,
        xRange: [0.8, 3.6],
        yRange: [0, 1.05],
      });
      drawAxes2D(g, axR, {
        a: aR1 * 0.88,
        xTicks: [1, 2, 3],
        yTicks: [0.25, 0.5, 1.0],
        yFmt: v => v.toFixed(2),
        gridAlpha: 0.12,
      });
      g.tex(`\\textcolor{${P.gold}}{c}`, axR.x1 + 36, axR.y0, 25, 'formula', {a: aR1});
      g.tex(`\\textcolor{${P.gold}}{\\frac{\\sigma^2}{c^2}}`, axR.x0 - 24, axR.y1 - 30, 25, 'formula', {a: aR1});

      const boundFn = (cv: number) => Math.min(1.0, (sigLive * sigLive) / (cv * cv));
      drawShadedArea(g, axR, boundFn, Math.max(0.85, sigLive), 3.55, P.gold, {
        fillAlpha: 0.16,
        a: aR1,
        steps: 72,
      });
      drawCurve2D(g, axR, boundFn, {
        color: P.gold,
        st: 4.0,
        a: aR1,
        xMin: Math.max(0.85, sigLive),
        xMax: 3.55,
        glow: 12,
        steps: 80,
      });

      // Live glowing golden tracer dot at (cLive, boundFn(cLive))
      const curBound = boundFn(cLive);
      const tx = axR.px(cLive);
      const ty = axR.py(curBound);
      g.line([tx, axR.y0, tx, ty], P.coral, 2.2, aR1 * 0.85, false, false, true);
      g.line([axR.x0, ty, tx, ty], P.gold, 2.0, aR1 * 0.72, false, false, true);
      drawGlowDot(g, tx, ty, 7.5, P.gold, {a: aR1, glow: 14});

      // Live numeric readout below the plot (single clean g.tex)
      g.tex(
        `P(|X - \\mu| \\ge c) \\;\\le\\; \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{c^2}} \\;=\\; \\textcolor{${P.gold}}{${curBound.toFixed(3)}}`,
        1420,
        708,
        32,
        'formula',
        {color: P.white, a: aR1, glow: 10},
      );

      // Phase-aware concise caption beneath readout (swaps cleanly between shrink sigma vs push c)
      const [cap1Out, cap2In] = phaseSwap(tResetSig);
      if (tShrinkSig > 0.005 && cap1Out > 0.008) {
        safeText(g, 'Shrink Variance  ·  Mass Squeezes to Mean', 1420, 774, 21, 'gloss', {
          color: P.cyan,
          a: aR1 * tShrinkSig * cap1Out,
          weight: 700,
        });
      }
      if (cap2In > 0.008) {
        safeText(g, 'Push c Outward  ·  Quadratic Drop', 1420, 774, 21, 'gloss', {
          color: P.gold,
          a: aR1 * cap2In,
          weight: 700,
        });
      }
    }

    // RIGHT PHASE 2: Dimensionless Substitution c = k * sigma & Twin Emerald Cancellation
    if (p2In > 0.008) {
      safeText(g, 'Dimensionless Substitution', 1416, 146, 25, 'anchor', {
        color: P.gold,
        a: p2In,
        weight: 700,
      });

      if (tPlugK > 0.005) {
        g.tex(
          `\\text{Set}\\quad \\textcolor{${P.gold}}{c \\;=\\; k\\sigma} \\qquad (\\textcolor{${P.gold}}{k > 0})`,
          1416,
          230,
          34,
          'formula',
          {color: P.white, a: p2In * clamp(tPlugK * 1.4), write: tPlugK, glow: 10},
        );
      }

      // Clean phaseSwap at y = 374: (k sigma)^2 -> k^2 sigma^2 (then struck by twin emerald slashes!)
      const [sub1Out, sub2In] = phaseSwap(tDenom);
      if (tPlugK > 0.005 && sub1Out > 0.008) {
        g.tex(
          `P(|X - \\mu| \\ge \\textcolor{${P.gold}}{k\\sigma}) \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\sigma^2}}{(\\textcolor{${P.gold}}{k}\\textcolor{${P.cyan}}{\\sigma})^2}`,
          1416,
          376,
          39,
          'formula',
          {color: P.white, a: p2In * clamp(tPlugK * 1.4) * sub1Out, write: tPlugK, glow: 10},
        );
      }
      if (sub2In > 0.008) {
        g.tex(
          `P(|X - \\mu| \\ge \\textcolor{${P.gold}}{k\\sigma}) \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\sigma^2}}{\\textcolor{${P.gold}}{k^2}\\,\\textcolor{${P.cyan}}{\\sigma^2}}`,
          1416,
          376,
          41,
          'formula',
          {color: P.white, a: p2In * sub2In, glow: 10},
        );
      }

      // Twin emerald diagonal cancellation slashes bisecting numerator & denominator sigma^2 dead-center!
      if (tCancel > 0.005) {
        const uC = ease(tCancel);
        g.line([1580, 366, mix(1580, 1632, uC), mix(366, 334, uC)], P.green, 3.6, p2In * tCancel, false, true, false, 12);
        g.line([1600, 416, mix(1600, 1652, uC), mix(416, 384, uC)], P.green, 3.6, p2In * tCancel, false, true, false, 12);

        drawCalloutArc(g, [1416, 444], [1416, 514], {
          bend: 0,
          color: P.green,
          st: 2.6,
          a: p2In * tCancel,
          t: tCancel,
          arrow: true,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{\\sigma^2 \\text{ cancels}}`, 1538, 478, 22, 'formula', {
          a: p2In * clamp(tCancel * 1.4),
          write: tCancel,
          glow: 6,
        });
      }

      // Universal Scale-Free Law Lock (y = 602)
      if (tUniversal > 0.005) {
        g.tex(
          `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge k\\sigma)} \\;\\le\\; \\frac{1}{\\textcolor{${P.gold}}{k^2}}`,
          1416,
          604,
          50,
          'formula',
          {color: P.white, a: p2In * clamp(tUniversal * 1.4), write: tUniversal, glow: 16},
        );
        drawCheckMark(g, 1110, 604, 21, P.green, {st: 3.4, a: p2In * tUniversal, glow: 12});
        g.line([1160, 676, 1672, 676], P.gold, 2.2, p2In * tUniversal * 0.72, false, false, false, 8);
        safeText(g, 'Universal  ·  Independent of Units or Shape', 1416, 728, 23, 'anchor', {
          color: P.green,
          a: p2In * tUniversal,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s12: Question Hold #1 — Three-Sigma Classroom Quiz Bounds
  // kind=question | frames=3313 | speechFrames=3313 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3298 (<= speechFrames - 15) -> 0 moving px in 180f hold!
  // - Uniform P.gold option rings (1/3, 1/9, 1/27) -> ZERO spoilers!
  // - (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
  // =========================================================================
  s12_quiz_three_sigma_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3298: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tQuizAxis = onAt(bLock, 443, 84); // SEG 02: "MIT probability quiz graded across large lecture hall"
    const tMeanSig = onAt(bLock, 786, 84); // SEG 03: "only two summary numbers: class mean mu and sigma"
    const tUnknown = onAt(bLock, 1176, 72); // SEG 04: "nothing at all about the shape of the score distribution"
    const tBell = onAt(bLock, 1340, 60); // SEG 05: "bell shaped"
    const tSkew = onAt(bLock, 1421, 72); // SEG 05: "heavily skewed toward 100"
    const tBimodal = onAt(bLock, 1540, 72); // SEG 05: "bimodal"
    const tWild = onAt(bLock, 1586, 72); // SEG 05: "or wildly irregular"
    const tCoralTails = onAt(bLock, 1753, 96); // SEG 06: "blazing coral regions sitting 3 sigma or more away"
    const tQuestionEq = onAt(bLock, 2132, 84); // SEG 07: "Recall the exact power of k..."
    const tPromptHdr = onAt(bLock, 2718, 66); // SEG 09: "Without knowing the histogram's shape..."
    const tOptA = onAt(bLock, 3140, 48); // SEG 10: "one third" (settles 3188)
    const tOptB = onAt(bLock, 3195, 48); // SEG 10: "one ninth" (settles 3243)
    const tOptC = onAt(bLock, 3248, 48); // SEG 10: "one twenty seventh" (settles 3296 <= 3298!)

    const [hdrOut, promptIn] = phaseSwap(tPromptHdr);
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Classroom Quiz  ·  Distribution-Free Bound', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (promptIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Maximum Three-Sigma Tail', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // ---- UPPER CONTEXT BADGES (y = 128, strictly clear of plot) ----
    if (tMeanSig > 0.005) {
      g.tex(`\\text{Given only:}\\quad \\textcolor{${P.cyan}}{\\mu},\\; \\textcolor{${P.gold}}{\\sigma}`, 340, 130, 26, 'formula', {
        color: P.white,
        a: clamp(tMeanSig * 1.4),
        write: tMeanSig,
        glow: 8,
      });
    }
    if (tUnknown > 0.005) {
      safeText(g, 'Score Histogram Shape: Unknown', 1555, 130, 24, 'anchor', {
        color: P.gloss,
        a: tUnknown,
        weight: 700,
      });
    }

    // ---- CENTER HERO PLOT (y = 175..462, ticks at y = 496 << 760!) ----
    if (tQuizAxis > 0.005) {
      const ax = createAxes2D({
        x0: 170,
        x1: 1750,
        y0: 462,
        y1: 178,
        xRange: [-4.2, 4.2],
        yRange: [0, 0.72],
      });

      // Base score line
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, tQuizAxis * 0.9, true, true);
      g.tex(`\\textcolor{${P.cyan}}{X}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: tQuizAxis * 0.9});

      // Exact unit-(mu=0, sigma=1) convexly morphed density (bell -> skewed -> bimodal -> wildly irregular)
      if (tBell > 0.005) {
        const u1 = ease(tSkew);
        const u2 = ease(tBimodal);
        const u3 = ease(tWild);
        const morphPdf = (x: number) => {
          const s01 = mix(quizShapeBell(x), quizShapeSkew(x), u1);
          const s012 = mix(s01, quizShapeBimodal(x), u2);
          return mix(s012, quizShapeWild(x), u3);
        };
        drawShadedArea(g, ax, morphPdf, -3.0, 3.0, P.cyan, {fillAlpha: 0.16, a: tBell, steps: 88});
        drawCurve2D(g, ax, morphPdf, {
          color: P.cyan,
          st: 3.6,
          a: tBell * 0.92,
          xMin: -4.1,
          xMax: 4.1,
          glow: 10,
          steps: 104,
        });
      }

      // Mean fulcrum & clean standard-deviation ruler ticks (mu - 3sigma .. mu + 3sigma)
      if (tMeanSig > 0.005) {
        drawFulcrum(g, ax.px(0), ax.y0, 14, P.cyan, {a: tMeanSig, glow: 8});
        const ruler: readonly {k: number; tex: string; col: string}[] = [
          {k: -3, tex: '\\mu - 3\\sigma', col: P.coral},
          {k: -2, tex: '\\mu - 2\\sigma', col: P.gloss},
          {k: -1, tex: '\\mu - \\sigma', col: P.gloss},
          {k: 0, tex: '\\mu', col: P.cyan},
          {k: 1, tex: '\\mu + \\sigma', col: P.gloss},
          {k: 2, tex: '\\mu + 2\\sigma', col: P.gloss},
          {k: 3, tex: '\\mu + 3\\sigma', col: P.coral},
        ];
        ruler.forEach(rk => {
          const tx = ax.px(rk.k);
          const is3 = Math.abs(rk.k) === 3;
          g.line([tx, ax.y0 - 6, tx, ax.y0 + 7], is3 ? P.gold : P.gloss, is3 ? 2.4 : 1.7, tMeanSig * 0.85);
          // Smooth crossfade for +/- 3sigma tick labels from gloss to coral when tails ignite
          if (is3) {
            const [cOld, cNew] = crossfade(tCoralTails);
            if (cOld > 0.008) {
              g.tex(`\\textcolor{${P.gloss}}{${rk.tex}}`, tx, ax.y0 + 34, 21, 'formula', {a: tMeanSig * cOld});
            }
            if (cNew > 0.008) {
              g.tex(`\\textcolor{${P.coral}}{${rk.tex}}`, tx, ax.y0 + 34, 22, 'formula', {a: tMeanSig * cNew, glow: 8});
            }
          } else {
            g.tex(`\\textcolor{${rk.col}}{${rk.tex}}`, tx, ax.y0 + 34, 21, 'formula', {a: tMeanSig * 0.9});
          }
        });
      }

      // Blazing Coral Outer Zones beyond mu +/- 3sigma (SEG 06)
      if (tCoralTails > 0.005) {
        const pxL3 = ax.px(-3);
        const pxR3 = ax.px(3);
        const yBandTop = ax.y1 + 22;

        // Translucent coral zone polygons (ZERO g.rect()!) strictly inside [yBandTop..ax.y0]
        g.poly(
          [
            [ax.x0, yBandTop],
            [pxL3, yBandTop],
            [pxL3, ax.y0],
            [ax.x0, ax.y0],
          ],
          {fill: P.coral, fillAlpha: 0.18, a: tCoralTails, st: 0, main: false},
        );
        g.poly(
          [
            [pxR3, yBandTop],
            [ax.x1, yBandTop],
            [ax.x1, ax.y0],
            [pxR3, ax.y0],
          ],
          {fill: P.coral, fillAlpha: 0.18, a: tCoralTails, st: 0, main: false},
        );

        // Glowing golden vertical walls at mu - 3sigma and mu + 3sigma
        const yWallCur = mix(yBandTop, ax.y0, ease(tCoralTails));
        g.line([pxL3, yBandTop, pxL3, yWallCur], P.gold, 3.2, tCoralTails, false, true, false, 12);
        g.line([pxR3, yBandTop, pxR3, yWallCur], P.gold, 3.2, tCoralTails, false, true, false, 12);

        // Bold coral base highlights + outward arrows above the two outer zones
        g.line([ax.x0, ax.y0, pxL3, ax.y0], P.coral, 4.4, tCoralTails, false, true, false, 14);
        g.line([pxR3, ax.y0, ax.x1, ax.y0], P.coral, 4.4, tCoralTails, false, true, false, 14);

        g.line([pxL3 - 10, yBandTop + 26, ax.x0 + 20, yBandTop + 26], P.coral, 2.8, tCoralTails, true, false, false, 10);
        g.line([pxR3 + 10, yBandTop + 26, ax.x1 - 20, yBandTop + 26], P.coral, 2.8, tCoralTails, true, false, false, 10);
        g.tex(`\\textcolor{${P.coral}}{\\le \\mu - 3\\sigma}`, (ax.x0 + pxL3) * 0.5, yBandTop + 62, 22, 'formula', {
          a: tCoralTails,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.coral}}{\\ge \\mu + 3\\sigma}`, (pxR3 + ax.x1) * 0.5, yBandTop + 62, 22, 'formula', {
          a: tCoralTails,
          glow: 8,
        });
      }
    }

    // ---- QUESTION FORMULA (y = 568) ----
    if (tQuestionEq > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge 3\\sigma)} \\;\\le\\; \\textcolor{${P.gold}}{?}`,
        960,
        568,
        40,
        'formula',
        {color: P.white, a: clamp(tQuestionEq * 1.4), write: tQuestionEq, glow: 12},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, UNBIASED OPTIONS WITH UNIFORM P.gold RINGS (y = 668 << 760!) ----
    // Lowest ring edge: 668 + 42 = 710 (+ glow 8 -> <= 734 << 760), leaving (860..1060, 760..895) SPOTLESS #000000!
    const drawNeutralOption = (cx: number, fracTex: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 668, 42, P.gold, {st: 2.8, a: alpha, glow: 8});
      g.tex(fracTex, cx, 668, 30, 'formula', {color: P.white, a: alpha, glow: 6});
    };
    drawNeutralOption(560, `\\frac{1}{3}`, tOptA);
    drawNeutralOption(960, `\\frac{1}{9}`, tOptB);
    drawNeutralOption(1360, `\\frac{1}{27}`, tOptC);
  },

  // =========================================================================
  // s13: One Ninth Resolution & Chebyshev's Exact 1:1 Quadratic Tail Ladder
  // frames=3103, speechFrames=3064, maxAnimFinish<=3049
  // =========================================================================
  s13_quiz_three_sigma_resolution: (g, b) => {
    const intro = b.intro(0.45);
    const tWin = onAt(b, 132, 78); // SEG 01: "one[132] ninth[151], about 11.1%"
    const tPlug = onAt(b, 343, 96); // SEG 02: "Plugging k = 3 into 1/k^2 yields 1/3^2 = 1/9"
    const tFail13 = onAt(b, 865, 84); // SEG 04: "1/3 drops the square, confusing Chebyshev with Markov's linear 1/a"
    const tFail127 = onAt(b, 1200, 84); // SEG 05: "1/27 cubes k, claiming an unproved third-moment decay"
    const tLadderPhase = onAt(b, 1514, 72); // SEG 06: "step up Chebyshev's quadratic ladder"
    const tK2 = onAt(b, 1807, 96); // SEG 07: "At k = 2, at most 1/4 or 25%"
    const tK3 = onAt(b, 2150, 96); // SEG 08: "At k = 3, ceiling falls to 1/9, roughly 11.1%"
    const tK4 = onAt(b, 2423, 96); // SEG 09: "At k = 4, at most 1/16 or 6.25%"
    const tUnivNote = onAt(b, 2794, 96); // SEG 10: "Every rung holds universally..." (settles 2890 <= 3049)

    const [hdr1Out, hdr2In] = phaseSwap(tWin);
    if (intro > 0.004 && hdr1Out > 0.008) {
      safeText(g, 'Resolution  ·  Chebyshev Three-Sigma Ceiling', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'One Ninth and the Quadratic Tail Ladder', 960, 56, 33, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    const [p1Out, p2In] = phaseSwap(tLadderPhase);

    // ---- PHASE 1 (f = 0..1546): Resolution of 1/9 & Refuting 1/3 and 1/27 ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      // Option Rings Row (y = 228): ALL 3 strictly identical neutral P.white until spoken "one[132] ninth[151]"
      const uWin = ease(tWin);
      const [winWhiteA, winGoldA] = crossfade(tWin);
      const dimSide = mix(1.0, 0.42, uWin);

      // Option A: 1/3 (neutral P.white -> dimmed -> coral cross when refuted)
      drawRing(g, 480, 228, 46, P.white, {st: 2.4, a: a1 * dimSide * mix(1.0, 0.4, ease(tFail13)), glow: 4});
      g.tex(`\\frac{1}{3}`, 480, 228, 32, 'formula', {color: P.white, a: a1 * dimSide});
      if (tFail13 > 0.005) {
        drawCross(g, 480, 228, 38, P.coral, {st: 3.6, a: a1 * tFail13, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{\\frac{1}{k}} \\;\\;\\text{(linear, Markov)}`, 480, 326, 26, 'formula', {
          color: P.white,
          a: a1 * clamp(tFail13 * 1.4),
          write: tFail13,
          glow: 8,
        });
        safeText(g, 'Dropped the Square', 480, 378, 22, 'gloss', {color: P.coral, a: a1 * tFail13, weight: 700});
      }

      // Option B: 1/9 (identical neutral P.white for f=0..131, then smooth crossfade -> radiant P.gold winner!)
      const rWin = mix(46, 56, uWin);
      const stWin = mix(2.4, 3.6, uWin);
      const glowRingWin = mix(4, 16, uWin);
      const szWin = mix(32, 38, uWin);
      const glowTexWin = mix(0, 14, uWin);
      if (winWhiteA > 0.005) {
        drawRing(g, 960, 228, rWin, P.white, {st: stWin, a: a1 * winWhiteA, glow: glowRingWin});
        g.tex(`\\frac{1}{9}`, 960, 228, szWin, 'formula', {color: P.white, a: a1 * winWhiteA, glow: glowTexWin});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 960, 228, rWin, P.gold, {st: stWin, a: a1 * winGoldA, glow: glowRingWin});
        g.tex(`\\frac{1}{9}`, 960, 228, szWin, 'formula', {color: P.gold, a: a1 * winGoldA, glow: glowTexWin});
      }
      if (tWin > 0.005) {
        drawCheckMark(g, 1052, 228, 21, P.green, {st: 3.4, a: a1 * tWin, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{\\approx 11.1\\%}`, 960, 326, 29, 'formula', {
          a: a1 * clamp(tWin * 1.4),
          write: tWin,
          glow: 10,
        });
      }

      // Option C: 1/27 (neutral P.white -> dimmed -> coral cross when refuted)
      drawRing(g, 1440, 228, 46, P.white, {st: 2.4, a: a1 * dimSide * mix(1.0, 0.4, ease(tFail127)), glow: 4});
      g.tex(`\\frac{1}{27}`, 1440, 228, 32, 'formula', {color: P.white, a: a1 * dimSide});
      if (tFail127 > 0.005) {
        drawCross(g, 1440, 228, 38, P.coral, {st: 3.6, a: a1 * tFail127, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{\\frac{1}{k^3}} \\;\\;\\text{(third moment)}`, 1440, 326, 26, 'formula', {
          color: P.white,
          a: a1 * clamp(tFail127 * 1.4),
          write: tFail127,
          glow: 8,
        });
        safeText(g, 'Unproved Cubic Decay', 1440, 378, 22, 'gloss', {color: P.coral, a: a1 * tFail127, weight: 700});
      }

      // Direct Substitution Line (y = 568)
      if (tPlug > 0.005) {
        g.line([260, 466, 1660, 466], P.axis, 1.3, a1 * tPlug * 0.5, false, false, true);
        g.tex(
          `\\textcolor{${P.gold}}{k = 3} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{P(|X - \\mu| \\ge 3\\sigma)} \\;\\le\\; \\frac{1}{3^2} \\;=\\; \\textcolor{${P.gold}}{\\frac{1}{9}} \\;\\approx\\; \\textcolor{${P.gold}}{11.1\\%}`,
          960,
          576,
          40,
          'formula',
          {color: P.white, a: a1 * clamp(tPlug * 1.4), write: tPlug, glow: 14},
        );
        safeText(g, 'Quadratic Exponent Controls the Ceiling', 960, 672, 24, 'gloss', {
          color: P.gold,
          a: a1 * tPlug * 0.9,
          weight: 700,
        });
      }
    }

    // ---- PHASE 2 (f = 1554..3103): Exact 1:1 Quadratic Tail Ladder (k = 2, 3, 4) ----
    if (p2In > 0.004) {
      const a2 = p2In;

      // Top law anchor (y = 148)
      g.tex(
        `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge k\\sigma)} \\;\\le\\; \\frac{1}{\\textcolor{${P.gold}}{k^2}}`,
        960,
        148,
        40,
        'formula',
        {color: P.white, a: a2, glow: 12},
      );

      // Exact calibrated horizontal scale: 0%..30% mapped to x in [500..1520] (span = 1020px)
      const xBar0 = 500;
      const barSpan = 1020; // exact 1:1 ratio: 0.30 -> 1020px (34px per 1%!)
      const xAtFrac = (frac: number) => xBar0 + barSpan * (frac / 0.3);
      const yAxis = 668;

      // Clean vertical baseline & calibrated horizontal percentage axis
      g.line([xBar0, 224, xBar0, yAxis], P.gloss, 2.2, a2 * 0.85);
      g.line([xBar0, yAxis, xBar0 + barSpan + 24, yAxis], P.gloss, 2.2, a2 * 0.85, true, false);
      for (const pct of [0, 5, 10, 15, 20, 25, 30]) {
        const tx = xAtFrac(pct / 100);
        g.line([tx, yAxis - 5, tx, yAxis + 7], P.gloss, 1.6, a2 * 0.78);
        if (pct > 0) {
          g.line([tx, 232, tx, yAxis], P.axis, 1.0, a2 * 0.2, false, false, true);
        }
        g.tex(`${pct}\\%`, tx, yAxis + 32, 20, 'formula', {color: P.gloss, a: a2 * 0.88});
      }

      // Three Exact 1:1 Rungs (25.0% : 11.11% : 6.25% = 36 : 16 : 9 exact!)
      const rungs: readonly {
        y: number;
        k: number;
        frac: number;
        readout: string;
        col: string;
        fill2: string;
        t: number;
      }[] = [
        {y: 300, k: 2, frac: 0.25, readout: `\\le \\frac{1}{4} = 25\\%`, col: P.cyan, fill2: P.lightCyan, t: tK2},
        {y: 432, k: 3, frac: 1 / 9, readout: `\\le \\frac{1}{9} \\approx 11.1\\%`, col: P.gold, fill2: P.yellow, t: tK3},
        {y: 564, k: 4, frac: 1 / 16, readout: `\\le \\frac{1}{16} = 6.25\\%`, col: P.green, fill2: P.cyan, t: tK4},
      ];

      rungs.forEach(r => {
        if (r.t <= 0.005) return;
        const u = ease(r.t);
        const xEnd = mix(xBar0, xAtFrac(r.frac), u);

        // Left event label
        g.tex(`\\textcolor{${r.col}}{|X - \\mu| \\ge ${r.k}\\sigma}`, 310, r.y, 27, 'formula', {
          a: a2 * clamp(r.t * 1.4),
          write: r.t,
          glow: 8,
        });

        // Exact 1:1 polygon bar (ZERO g.rect()!)
        drawPolyBar(g, xBar0, xEnd, r.y, 54, r.col, {fill2: r.fill2, fillAlpha: 0.44, a: a2 * r.t, glow: 12});

        // Right numeric fraction & percentage readout cleanly to right of bar tip
        g.tex(`\\textcolor{${r.col}}{${r.readout}}`, xAtFrac(r.frac) + 24, r.y, 28, 'formula', {
          align: 'left',
          a: a2 * clamp(r.t * 1.4),
          write: r.t,
          glow: 8,
        });

        // Final universal checkmarks beside each rung
        if (tUnivNote > 0.005) {
          drawCheckMark(g, 134, r.y, 16, P.green, {st: 2.8, a: a2 * tUnivNote, glow: 8});
        }
      });

      if (tUnivNote > 0.005) {
        safeText(g, 'Universal Across All Finite-Variance Laws', 960, 792, 26, 'anchor', {
          color: P.green,
          a: a2 * tUnivNote,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s14: Extremal 3-Spike Tightness vs. The Normal Bell (40x Gap!)
  // frames=4140, speechFrames=4101, maxAnimFinish<=4086
  // =========================================================================
  s14_distribution_free_power_and_price: (g, b) => {
    const intro = b.intro(0.5);
    const tNormal = onAt(b, 46, 90); // SEG 01: "normal bell curve from Lecture Eight, 11.1% looks large"
    const tNormalTail = onAt(b, 536, 96); // SEG 02: "only 0.27% beyond 3 sigma, forty times smaller than 1/9"
    const tWhyCons = onAt(b, 948, 84); // SEG 03: "Why is Chebyshev so much more conservative?"
    const tAdversary = onAt(b, 1507, 84); // SEG 04: "must defend against the worst adversary imaginable"
    const tOuterSpikes = onAt(b, 1908, 108); // SEG 06: "Put 1/(2k^2) at mu - k*sigma and mu + k*sigma"
    const tCenterSpike = onAt(b, 2339, 96); // SEG 07: "stack all remaining mass 1 - 1/k^2 dead on mu"
    const tVerifyVar = onAt(b, 2665, 108); // SEG 08: "mean is mu and variance equals 2 * k^2 sigma^2 * 1/(2k^2) = sigma^2"
    const tExactEq = onAt(b, 3281, 108); // SEG 09: "landing at least k sigma away is literally 1/k^2, exact equality"
    const tPriceNote = onAt(b, 3778, 96); // SEG 10: "price of universality... election poll" (settles 3874 <= 4086)

    safeText(g, 'Tightness vs. The Normal Bell', 960, 56, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Vertical spine separating Left (Normal 0.27% vs 11.1%) and Right (Extremal 3-Spike Tightness)
    g.line([960, 122, 960, 774], P.axis, 1.3, intro * 0.44, false, false, true);

    // ---- LEFT STAGE (x = 104..920): Normal Bell (0.27%) vs Chebyshev Ceiling (11.1%, Exact 40:1!) ----
    if (tNormal > 0.005) {
      safeText(g, 'Gaussian Bell  ·  Fast Exponential Tails', 512, 140, 24, 'anchor', {
        color: P.cyan,
        a: tNormal,
        weight: 700,
      });

      const axN = createAxes2D({
        x0: 122,
        x1: 902,
        y0: 510,
        y1: 210,
        xRange: [-4.2, 4.2],
        yRange: [0, 0.46],
      });
      const gauss = (x: number) => normalPdf(x, 0, 1);

      g.line([axN.x0, axN.y0, axN.x1 + 16, axN.y0], P.gloss, 2.2, tNormal * 0.88, true, false);
      drawShadedArea(g, axN, gauss, -3.0, 3.0, P.cyan, {fillAlpha: 0.16, a: tNormal, steps: 76});
      drawCurve2D(g, axN, gauss, {color: P.cyan, st: 3.8, a: tNormal, t: tNormal, xMin: -4.1, xMax: 4.1, glow: 10, steps: 96});

      const pxL3 = axN.px(-3);
      const pxR3 = axN.px(3);
      g.line([pxL3, axN.y1 + 26, pxL3, axN.y0], P.gold, 2.4, tNormal * 0.84, false, false, true);
      g.line([pxR3, axN.y1 + 26, pxR3, axN.y0], P.gold, 2.4, tNormal * 0.84, false, false, true);
      drawFulcrum(g, axN.px(0), axN.y0, 13, P.cyan, {a: tNormal, glow: 8});

      g.tex(`\\textcolor{${P.gold}}{\\mu - 3\\sigma}`, pxL3, axN.y0 + 34, 21, 'formula', {a: tNormal});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, axN.px(0), axN.y0 + 34, 22, 'formula', {a: tNormal});
      g.tex(`\\textcolor{${P.gold}}{\\mu + 3\\sigma}`, pxR3, axN.y0 + 34, 21, 'formula', {a: tNormal});

      // Tiny coral Gaussian 3-sigma tails + Exact 1:1 40x Proportion Bar Comparison below axis!
      if (tNormalTail > 0.005) {
        const uNT = ease(tNormalTail);
        drawShadedArea(g, axN, gauss, -4.1, -3.0, P.coral, {fillAlpha: 0.72, a: tNormalTail, steps: 24, lineColor: P.coral, st: 3.0, glow: 10});
        drawShadedArea(g, axN, gauss, 3.0, 4.1, P.coral, {fillAlpha: 0.72, a: tNormalTail, steps: 24, lineColor: P.coral, st: 3.0, glow: 10});

        // Exact 1:1 scale comparison: 1/9 = 11.111% -> 460px, 0.270% -> 460 * (0.0027 / (1/9)) = 11.18px!
        const bx0 = 316;
        const wCheb = 460 * uNT;
        const wNorm = 460 * (0.0027 / (1 / 9)) * uNT; // exact 1:1 (41.15x narrower!)

        safeText(g, 'Chebyshev', 298, 628, 21, 'gloss', {color: P.gold, align: 'right', a: tNormalTail, weight: 700});
        drawPolyBar(g, bx0, bx0 + wCheb, 628, 34, P.gold, {fill2: P.yellow, fillAlpha: 0.44, a: tNormalTail, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{11.1\\%}`, bx0 + 476, 628, 24, 'formula', {align: 'left', a: tNormalTail});

        safeText(g, 'Normal', 298, 688, 21, 'gloss', {color: P.cyan, align: 'right', a: tNormalTail, weight: 700});
        drawPolyBar(g, bx0, bx0 + Math.max(3, wNorm), 688, 34, P.cyan, {fillAlpha: 0.72, a: tNormalTail, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{0.27\\%} \\;\\;(\\textcolor{${P.gold}}{40\\times \\text{ smaller}})`, bx0 + 34, 688, 24, 'formula', {
          align: 'left',
          a: clamp(tNormalTail * 1.4),
          write: tNormalTail,
          glow: 8,
        });
      }

      if (tWhyCons > 0.005) {
        g.tex(`\\text{Why } \\textcolor{${P.gold}}{40\\times} \\text{ conservative?}`, 512, 748, 25, 'formula', {
          color: P.gloss,
          a: clamp(tWhyCons * 1.4),
          write: tWhyCons,
          glow: 6,
        });
      }
    }

    // ---- RIGHT STAGE (x = 996..1830): Exact 3-Spike Adversary (k = 3, Exact 1:1 Heights 1/18, 8/9, 1/18!) ----
    if (tAdversary > 0.005) {
      safeText(g, 'Worst-Case 3-Spike Adversary', 1412, 140, 24, 'anchor', {
        color: P.coral,
        a: tAdversary,
        weight: 700,
      });

      const axS = createAxes2D({
        x0: 1022,
        x1: 1802,
        y0: 510,
        y1: 210,
        xRange: [-4.2, 4.2],
        yRange: [0, 1.05],
      });
      g.line([axS.x0, axS.y0, axS.x1 + 16, axS.y0], P.gloss, 2.2, tAdversary * 0.88, true, false);
      const pxL = axS.px(-3);
      const px0 = axS.px(0);
      const pxR = axS.px(3);

      g.tex(`\\textcolor{${P.coral}}{\\mu - k\\sigma}`, pxL, axS.y0 + 34, 21, 'formula', {a: tAdversary});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, px0, axS.y0 + 34, 22, 'formula', {a: tAdversary});
      g.tex(`\\textcolor{${P.coral}}{\\mu + k\\sigma}`, pxR, axS.y0 + 34, 21, 'formula', {a: tAdversary});

      // Exact 1:1 probability stem heights for k = 3: outer = 1/18 = 0.0556, center = 8/9 = 0.8889 (sum = 1.000!)
      const hOuter = 1 / 18;
      const hCenter = 8 / 9;

      // Twin outer coral spikes at mu - k*sigma and mu + k*sigma (SEG 06)
      if (tOuterSpikes > 0.005) {
        const uO = ease(tOuterSpikes);
        const yTip = axS.py(hOuter * uO);
        g.line([pxL, axS.y0, pxL, yTip], P.coral, 6.0, tOuterSpikes, false, true, false, 14);
        drawGlowDot(g, pxL, yTip, 7.5, P.coral, {a: tOuterSpikes, glow: 14});
        g.line([pxR, axS.y0, pxR, yTip], P.coral, 6.0, tOuterSpikes, false, true, false, 14);
        drawGlowDot(g, pxR, yTip, 7.5, P.coral, {a: tOuterSpikes, glow: 14});

        g.tex(`\\textcolor{${P.coral}}{\\frac{1}{2k^2}}`, pxL, yTip - 46, 26, 'formula', {
          a: clamp(tOuterSpikes * 1.4),
          write: tOuterSpikes,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{\\frac{1}{2k^2}}`, pxR, yTip - 46, 26, 'formula', {
          a: clamp(tOuterSpikes * 1.4),
          write: tOuterSpikes,
          glow: 10,
        });
      }

      // Towering central cyan spike at mu with remaining mass 1 - 1/k^2 (SEG 07)
      if (tCenterSpike > 0.005) {
        const uC = ease(tCenterSpike);
        const yCTip = axS.py(hCenter * uC);
        g.line([px0, axS.y0, px0, yCTip], P.cyan, 6.8, tCenterSpike, false, true, false, 14);
        drawGlowDot(g, px0, yCTip, 8.0, P.cyan, {a: tCenterSpike, glow: 14});
        drawFulcrum(g, px0, axS.y0, 13, P.cyan, {a: tCenterSpike, glow: 8});

        g.tex(`\\textcolor{${P.cyan}}{1 - \\frac{1}{k^2}}`, px0 + 114, axS.py(hCenter) + 12, 27, 'formula', {
          a: clamp(tCenterSpike * 1.4),
          write: tCenterSpike,
          glow: 10,
        });
      }

      // Exact Variance Check (SEG 08)
      if (tVerifyVar > 0.005) {
        g.tex(
          `\\operatorname{var}(X) \\;=\\; 2\\cdot k^2\\sigma^2 \\cdot \\frac{1}{2k^2} \\;=\\; \\textcolor{${P.cyan}}{\\sigma^2}`,
          1412,
          628,
          29,
          'formula',
          {color: P.white, a: clamp(tVerifyVar * 1.4), write: tVerifyVar, glow: 10},
        );
      }

      // Exact Equality Lock (SEG 09)
      if (tExactEq > 0.005) {
        g.tex(
          `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge k\\sigma)} \\;=\\; \\textcolor{${P.gold}}{\\frac{1}{k^2}} \\quad (\\text{Exact Equality!})`,
          1412,
          712,
          31,
          'formula',
          {color: P.white, a: clamp(tExactEq * 1.4), write: tExactEq, glow: 14},
        );
      }
    }

    // ---- BOTTOM SYNTHESIS ANCHOR (SEG 10, y = 824) ----
    if (tPriceNote > 0.005) {
      g.line([210, 782, 1710, 782], P.gold, 1.4, tPriceNote * 0.55, false, false, true);
      safeText(g, 'Price of Universality  ·  Crucial for Polling', 960, 822, 25, 'anchor', {
        color: P.gold,
        a: tPriceNote,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s15: Markov vs. Chebyshev Side-by-Side Comparison & Digression 2 Bridge
  // frames=3754, speechFrames=3715, maxAnimFinish<=3700
  // =========================================================================
  s15_markov_vs_chebyshev_contrast: (g, b) => {
    const intro = b.intro(0.5);
    const tMarkovHead = onAt(b, 337, 96); // SEG 02: "On the left stands Markov's inequality"
    const tMarkovReq = onAt(b, 695, 90); // SEG 03: "asks only for E[X] plus X nonnegative"
    const tMarkovDecay = onAt(b, 1068, 90); // SEG 04: "one-sided right tail with linear 1/a decay"
    const tChebHead = onAt(b, 1346, 96); // SEG 05: "On the right stands Chebyshev's inequality"
    const tChebReq = onAt(b, 1810, 90); // SEG 06: "drops nonnegativity entirely, any real X with finite mu, sigma^2"
    const tChebDecay = onAt(b, 2274, 90); // SEG 07: "symmetric two-sided tails and quadratic 1/c^2 decay"
    const tSoul = onAt(b, 2653, 96); // SEG 08: "one unifying soul: small expectations force small tail probabilities"
    const tSqueeze = onAt(b, 3046, 108); // SEG 09: "Whenever variance shrinks toward zero, Chebyshev squeezes mass onto mean"
    const tPivot = onAt(b, 3445, 96); // SEG 10: "pivot into Digression Two and random convergence" (settles 3541 <= 3700)

    safeText(g, 'Markov vs. Chebyshev  ·  Tail Weapons Compared', 960, 56, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Delicate vertical center spine
    g.line([960, 118, 960, 646], P.axis, 1.3, intro * 0.45, false, false, true);

    // ---- LEFT COLUMN (cx = 486): MARKOV'S INEQUALITY ----
    if (tMarkovHead > 0.005) {
      safeText(g, "Markov's Inequality", 486, 132, 27, 'anchor', {
        color: P.cyan,
        a: tMarkovHead,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.coral}}{P(X \\ge a)} \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\mathbb{E}[X]}}{\\textcolor{${P.gold}}{a}}`,
        486,
        214,
        40,
        'formula',
        {color: P.white, a: clamp(tMarkovHead * 1.4), write: tMarkovHead, glow: 12},
      );
    }

    if (tMarkovReq > 0.005) {
      // Nonnegative Half-Line Miniature (x = 170..802, y = 315..452)
      const axM = createAxes2D({
        x0: 170,
        x1: 802,
        y0: 446,
        y1: 318,
        xRange: [-1.4, 5.4],
        yRange: [0, 0.36],
      });
      const pxZero = axM.px(0);
      const pxA = axM.px(3.1);

      // Forbidden negative region x < 0 barred cleanly
      g.line([axM.x0, axM.y0, pxZero, axM.y0], P.coral, 2.2, tMarkovReq * 0.45, false, false, true);
      g.line([pxZero, axM.y1 + 24, pxZero, axM.y0 + 10], P.coral, 2.6, tMarkovReq * 0.85);
      drawCross(g, (axM.x0 + pxZero) * 0.5, axM.y0 - 34, 14, P.coral, {st: 2.6, a: tMarkovReq * 0.78, glow: 6});
      g.line([pxZero, axM.y0, axM.x1 + 16, axM.y0], P.gloss, 2.2, tMarkovReq * 0.9, true, false);

      // Discrete nonnegative probability stems on x >= 0
      const stems: readonly [number, number][] = [
        [0.45, 0.16],
        [1.1, 0.28],
        [1.8, 0.22],
        [2.45, 0.14],
        [3.35, 0.1],
        [4.1, 0.06],
        [4.8, 0.04],
      ];
      stems.forEach(([sxVal, sh], idx) => {
        const prog = ease(clamp(tMarkovReq * 1.45 - idx * 0.07));
        if (prog <= 0.01) return;
        const sx = axM.px(sxVal);
        const sy = axM.py(sh * prog);
        const isTail = sxVal >= 3.1;
        const col = isTail ? P.coral : P.cyan;
        g.line([sx, axM.y0, sx, sy], col, 4.4, prog, false, true, false, isTail ? 12 : 6);
        drawGlowDot(g, sx, sy, 5.2, col, {a: prog, glow: isTail ? 12 : 6});
      });

      // Threshold wall a
      g.line([pxA, axM.y1 + 12, pxA, axM.y0], P.gold, 2.8, tMarkovReq * 0.92, false, false, true, 8);
      g.tex(`0`, pxZero, axM.y0 + 28, 21, 'formula', {color: P.gloss, a: tMarkovReq});
      g.tex(`\\textcolor{${P.gold}}{a}`, pxA, axM.y0 + 28, 23, 'formula', {a: tMarkovReq, glow: 6});

      g.tex(
        `\\text{Needs: } \\textcolor{${P.cyan}}{\\mathbb{E}[X]} \\;\\;\\text{and}\\;\\; \\textcolor{${P.coral}}{X \\ge 0}`,
        486,
        526,
        26,
        'formula',
        {color: P.white, a: clamp(tMarkovReq * 1.4), write: tMarkovReq, glow: 6},
      );
    }

    if (tMarkovDecay > 0.005) {
      g.tex(
        `\\text{One-Sided Right Tail} \\;\\cdot\\; \\textcolor{${P.gold}}{1/a} \\;\\text{Linear Decay}`,
        486,
        594,
        25,
        'formula',
        {color: P.gloss, a: clamp(tMarkovDecay * 1.4), write: tMarkovDecay, glow: 6},
      );
    }

    // ---- RIGHT COLUMN (cx = 1434): CHEBYSHEV'S INEQUALITY ----
    if (tChebHead > 0.005) {
      safeText(g, "Chebyshev's Inequality", 1434, 132, 27, 'anchor', {
        color: P.gold,
        a: tChebHead,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.coral}}{P(|X - \\mu| \\ge c)} \\;\\le\\; \\frac{\\textcolor{${P.purple}}{\\sigma^2}}{\\textcolor{${P.gold}}{c^2}}`,
        1434,
        214,
        40,
        'formula',
        {color: P.white, a: clamp(tChebHead * 1.4), write: tChebHead, glow: 12},
      );
    }

    if (tChebReq > 0.005) {
      // Full Real-Line Density Miniature (squeezes dynamically onto mu on SEG 09!)
      const axC = createAxes2D({
        x0: 1118,
        x1: 1750,
        y0: 446,
        y1: 318,
        xRange: [-4.0, 4.0],
        yRange: [0, 1.05],
      });
      const sigMini = mix(1.05, 0.42, ease(tSqueeze));
      const cMini = 1.85;
      const fnMini = (x: number) => normalPdf(x, 0, sigMini);
      const pxL = axC.px(-cMini);
      const px0 = axC.px(0);
      const pxR = axC.px(cMini);

      g.line([axC.x0, axC.y0, axC.x1 + 16, axC.y0], P.gloss, 2.2, tChebReq * 0.9, true, false);
      drawShadedArea(g, axC, fnMini, -cMini, cMini, P.cyan, {fillAlpha: 0.16, a: tChebReq, steps: 56});
      drawShadedArea(g, axC, fnMini, -3.9, -cMini, P.coral, {
        fillAlpha: 0.45,
        a: tChebReq,
        steps: 28,
        lineColor: P.coral,
        st: 2.8,
        glow: 10,
      });
      drawShadedArea(g, axC, fnMini, cMini, 3.9, P.coral, {
        fillAlpha: 0.45,
        a: tChebReq,
        steps: 28,
        lineColor: P.coral,
        st: 2.8,
        glow: 10,
      });
      drawCurve2D(g, axC, fnMini, {color: P.cyan, st: 3.4, a: tChebReq, t: tChebReq, xMin: -3.9, xMax: 3.9, glow: 8, steps: 80});

      g.line([pxL, axC.y1 + 12, pxL, axC.y0], P.gold, 2.6, tChebReq * 0.9, false, false, true, 8);
      g.line([pxR, axC.y1 + 12, pxR, axC.y0], P.gold, 2.6, tChebReq * 0.9, false, false, true, 8);
      drawFulcrum(g, px0, axC.y0, 11, P.cyan, {a: tChebReq, glow: 8});

      g.tex(`\\textcolor{${P.gold}}{\\mu - c}`, pxL, axC.y0 + 28, 20, 'formula', {a: tChebReq});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, px0, axC.y0 + 28, 21, 'formula', {a: tChebReq});
      g.tex(`\\textcolor{${P.gold}}{\\mu + c}`, pxR, axC.y0 + 28, 20, 'formula', {a: tChebReq});

      g.tex(
        `\\text{Needs: } \\textcolor{${P.cyan}}{\\mu},\\; \\textcolor{${P.purple}}{\\sigma^2} < \\infty \\;\\;(\\text{any real } X)`,
        1434,
        526,
        26,
        'formula',
        {color: P.white, a: clamp(tChebReq * 1.4), write: tChebReq, glow: 6},
      );
    }

    if (tChebDecay > 0.005) {
      g.tex(
        `\\text{Two-Sided Tails} \\;\\cdot\\; \\textcolor{${P.green}}{1/c^2} \\;\\text{Quadratic Decay}`,
        1434,
        594,
        25,
        'formula',
        {color: P.gloss, a: clamp(tChebDecay * 1.4), write: tChebDecay, glow: 6},
      );
    }

    // ---- BOTTOM UNIFYING SOUL & CONVERGENCE GATEWAY (y = 668..845) ----
    if (tSoul > 0.005) {
      g.line([170, 660, 1750, 660], P.gold, 1.5, tSoul * 0.56, false, false, true);
      safeText(g, 'Small Expectations Force Small Tails', 960, 712, 27, 'anchor', {
        color: P.gold,
        a: tSoul,
        weight: 700,
      });
    }

    const [sqOut, pivIn] = phaseSwap(tPivot);
    if (tSqueeze > 0.005 && sqOut > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\sigma^2 \\to 0} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{P(|X - \\mu| \\ge c) \\to 0} \\quad (\\text{Mass Pinches onto } \\mu)`,
        960,
        792,
        29,
        'formula',
        {color: P.white, a: clamp(tSqueeze * 1.4) * sqOut, write: tSqueeze, glow: 10},
      );
    }
    if (pivIn > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\sigma^2 \\to 0} \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{\\text{Digression Two: Convergence of Random Variables}}`,
        960,
        792,
        29,
        'formula',
        {color: P.white, a: pivIn, glow: 12},
      );
    }
  },

  // =========================================================================
  // s16: 300gsm Archival Cotton-Paper Plate #1 · Tail-Bound Codex (§5.1)
  // frames=4555, speechFrames=4459
  // - EXCLUSIVELY PAPER_INK.* inside the plate + ink: 'fountain' g.tex
  // - ALL animations settle STRICTLY BEFORE floor(0.65 * 4555) = 2960!
  //   (last cue tBottomBand finishes at f = 2946 < 2960 -> 60f shimmer = 0!)
  // =========================================================================
  s16_tail_bounds_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftCol = onAt(b, 458, 72); // SEG 02: left column Markov setup & stem sketch (settles 530)
    const tMarkovLaw = onAt(b, 845, 84); // SEG 03: clamping proof & Markov formula lock (settles 929)
    const tVermilion = onAt(b, 1392, 84); // SEG 04: vermilion margin red-line note (settles 1476)
    const tRightCol = onAt(b, 1800, 90); // SEG 05: right column Chebyshev law & dual proof paths (settles 1890)
    const tTwoTailSketch = onAt(b, 2179, 84); // SEG 06: hand-inked two-tail continuous density sketch (settles 2263)
    const tKSigma = onAt(b, 2521, 84); // SEG 07: scale-free k-sigma law beneath curve (settles 2605)
    const tBottomBand = onAt(b, 2850, 96); // SEG 08..10: booktabs table & 3-spike sketch (settles 2946 < 2960!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y=885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 1951);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate I  ·  Markov & Chebyshev Tail-Bound Codex', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 19  ·  § 5.1', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 501});

    // Center Vertical Spine (strictly in upper two-column zone y = 146..564)
    if (tLeftCol > 0.005) {
      g.inkLine([960, py + 82, 960, py + 502], INK.faintRule, {
        st: 1.4,
        a: tLeftCol * 0.65,
        t: tLeftCol,
        wobble: 0.24,
        wetTip: false,
        seed: 503,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..938, y = 146..562): Markov's Inequality & Red Line
    // =========================================================================
    if (tLeftCol > 0.005) {
      g.watercolor([px + 48, py + 82, 788, 418], INK.prussianWash, {a: tLeftCol * 0.075, t: tLeftCol, seed: 509});
      safeText(g, "(I)  Markov's Inequality", px + 64, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftCol,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Requires: } \\textcolor{${INK.vermilion}}{X \\ge 0},\\; \\textcolor{${INK.ochre}}{a > 0}`,
        px + 816,
        py + 108,
        21,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tLeftCol * 1.3), write: tLeftCol, ink: 'fountain'},
      );

      // Hand-inked nonnegative stem truncation miniature (left sub-panel y = py+248..py+374)
      const mx0 = px + 88;
      const mx1 = px + 422;
      const myBase = py + 362;
      const mZeroX = mx0 + 54;
      const mAX = mx0 + 206;

      // Axis & forbidden negative hatch
      g.inkLine([mx0, myBase, mZeroX, myBase], INK.vermilion, {
        st: 1.5,
        a: tLeftCol * 0.65,
        t: tLeftCol,
        dashed: true,
        wobble: 0.16,
        wetTip: false,
        seed: 511,
      });
      g.inkLine([mZeroX, myBase, mx1, myBase], INK.carbon, {
        st: 1.7,
        a: tLeftCol * 0.9,
        t: tLeftCol,
        arrow: true,
        wobble: 0.18,
        wetTip: false,
        seed: 513,
      });
      g.inkLine([mZeroX, myBase + 6, mZeroX, myBase - 92], INK.vermilion, {
        st: 1.8,
        a: tLeftCol * 0.8,
        t: tLeftCol,
        wobble: 0.16,
        wetTip: false,
        seed: 517,
      });
      // Ochre threshold wall at a
      g.inkLine([mAX, myBase + 4, mAX, myBase - 96], INK.ochre, {
        st: 2.0,
        a: tLeftCol * 0.92,
        t: tLeftCol,
        dashed: true,
        wobble: 0.16,
        wetTip: false,
        seed: 521,
      });

      // Stems: dropped Prussian (0 <= x < a) and surviving vermilion (x >= a)
      const inkStems: readonly [number, number, boolean][] = [
        [mZeroX + 26, 46, false],
        [mZeroX + 64, 78, false],
        [mZeroX + 104, 58, false],
        [mZeroX + 132, 38, false],
        [mAX + 26, 42, true],
        [mAX + 62, 28, true],
        [mAX + 96, 18, true],
      ];
      inkStems.forEach(([sx, sh, surv], idx) => {
        const col = surv ? INK.vermilion : INK.prussian;
        g.inkLine([sx, myBase, sx, myBase - sh], col, {
          st: surv ? 2.6 : 1.9,
          a: tLeftCol * (surv ? 0.96 : 0.52),
          t: tLeftCol,
          wobble: 0.15,
          wetTip: false,
          seed: 530 + idx * 7,
        });
        g.dot(sx, myBase - sh, surv ? 3.8 : 2.8, col, tLeftCol * (surv ? 0.96 : 0.56));
      });
      g.tex(`0`, mZeroX, myBase + 20, 18, 'formula', {color: INK.sepia, a: tLeftCol, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.ochre}}{a}`, mAX, myBase + 20, 19, 'formula', {a: tLeftCol, ink: 'fountain'});

      // Markov Hero Formula & Clamping Derivation (SEG 03)
      if (tMarkovLaw > 0.005) {
        g.watercolor([px + 70, py + 136, 742, 92], INK.prussianWash, {a: tMarkovLaw * 0.18, t: tMarkovLaw, seed: 541});
        g.tex(
          `\\textcolor{${INK.vermilion}}{P(X \\ge a)} \\;\\le\\; \\frac{\\textcolor{${INK.prussian}}{\\mathbb{E}[X]}}{\\textcolor{${INK.ochre}}{a}}`,
          544,
          py + 182,
          33,
          'formula',
          {color: INK.carbon, a: clamp(tMarkovLaw * 1.3), write: tMarkovLaw, ink: 'fountain'},
        );

        // Concise clamping proof lines beside the miniature (cx = 720)
        g.tex(
          `\\mathbb{E}[X] \\;\\ge\\; \\sum_{x \\ge a} x\\,p_X(x)`,
          724,
          py + 292,
          22,
          'formula',
          {color: INK.carbon, a: clamp(tMarkovLaw * 1.3), write: tMarkovLaw, ink: 'fountain'},
        );
        g.tex(
          `\\phantom{\\mathbb{E}[X]} \\;\\ge\\; \\textcolor{${INK.ochre}}{a}\\,\\textcolor{${INK.vermilion}}{P(X \\ge a)}`,
          724,
          py + 346,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tMarkovLaw * 1.3), write: tMarkovLaw, ink: 'fountain'},
        );
      }

      // Vermilion Red-Line Margin Note (SEG 04, y = py + 410..486)
      if (tVermilion > 0.005) {
        g.watercolor([px + 72, py + 410, 740, 74], INK.vermilionWash, {
          a: tVermilion * 0.18,
          t: tVermilion,
          seed: 547,
        });
        g.watercolor([px + 72, py + 410, 8, 74], INK.vermilion, {
          a: tVermilion * 0.85,
          t: tVermilion,
          style: 'bar',
          seed: 557,
        });
        safeText(g, 'Red Line  ·  Nonnegativity Guard', px + 96, py + 432, 20, 'gloss', {
          color: INK.vermilion,
          a: tVermilion,
          align: 'left',
          weight: 700,
        });
        g.tex(
          `\\text{If } \\textcolor{${INK.vermilion}}{X < 0} \\text{ allowed, dropping terms fails instantly.}`,
          px + 96,
          py + 464,
          20,
          'formula',
          {color: INK.carbon, align: 'left', a: clamp(tVermilion * 1.3), write: tVermilion, ink: 'fountain'},
        );
      }
    }

    // =========================================================================
    // RIGHT COLUMN (x = 982..1766, y = 146..562): Chebyshev, Two-Tail Curve & k-Sigma
    // =========================================================================
    if (tRightCol > 0.005) {
      g.watercolor([980, py + 82, 788, 418], INK.irisWash, {a: tRightCol * 0.075, t: tRightCol, seed: 563});
      safeText(g, "(II)  Chebyshev's Inequality", 996, py + 108, 22, 'gloss', {
        color: INK.iris,
        a: tRightCol,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Any } X \\text{ with finite } \\textcolor{${INK.prussian}}{\\mu},\\; \\textcolor{${INK.iris}}{\\sigma^2}`,
        px + pw - 62,
        py + 108,
        20,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Chebyshev Hero Formula with Warm Gold Watercolor Wash
      g.watercolor([998, py + 136, 744, 92], INK.goldWash, {a: tRightCol * 0.24, t: tRightCol, seed: 569});
      g.tex(
        `\\textcolor{${INK.vermilion}}{P(|X - \\mu| \\ge c)} \\;\\le\\; \\frac{\\textcolor{${INK.iris}}{\\sigma^2}}{\\textcolor{${INK.ochre}}{c^2}}`,
        1370,
        py + 182,
        33,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );

      // Dual Proof Paths beside the two-tail sketch (cx = 1575)
      safeText(g, 'Two Equivalent Proofs', 1576, py + 266, 20, 'gloss', {
        color: INK.iris,
        a: tRightCol,
        weight: 700,
      });
      g.tex(
        `\\text{1. Markov on } \\textcolor{${INK.iris}}{(X - \\mu)^2}`,
        1576,
        py + 308,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
      g.tex(
        `\\text{2. Direct Two-Tail Integral}`,
        1576,
        py + 354,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
    }

    // Hand-Inked Two-Tail Continuous Density Sketch (SEG 06, x = 1012..1396, y = py+252..374)
    if (tTwoTailSketch > 0.005) {
      const axInk = createAxes2D({
        x0: 1014,
        x1: 1396,
        y0: py + 362,
        y1: py + 258,
        xRange: [-3.8, 3.8],
        yRange: [0, 0.48],
      });
      const cInk = 1.55;
      const fnInk = (x: number) => asymPdf(x, 0, 1);
      const pxL = axInk.px(-cInk);
      const pxM = axInk.px(0);
      const pxR = axInk.px(cInk);

      // Vermilion shaded outer tails
      const tailPoly = (xA: number, xB: number): Point[] => {
        const pts: Point[] = [[axInk.px(xA), axInk.y0]];
        for (let i = 0; i <= 24; i++) {
          const xv = mix(xA, xB, i / 24);
          pts.push([axInk.px(xv), axInk.py(fnInk(xv))]);
        }
        pts.push([axInk.px(xB), axInk.y0]);
        return pts;
      };
      g.poly(tailPoly(-3.7, -cInk), {fill: INK.vermilionWash, fillAlpha: 0.46, a: tTwoTailSketch, st: 0});
      g.poly(tailPoly(cInk, 3.7), {fill: INK.vermilionWash, fillAlpha: 0.46, a: tTwoTailSketch, st: 0});

      // Prussian ink density curve
      const curvePts: Point[] = [];
      for (let i = 0; i <= 64; i++) {
        const xv = mix(-3.7, 3.7, i / 64);
        curvePts.push([axInk.px(xv), axInk.py(fnInk(xv))]);
      }
      drawInkCurve(g, curvePts, INK.prussian, {st: 2.3, a: tTwoTailSketch * 0.96, t: tTwoTailSketch});

      // Hand-inked axis & ochre symmetric walls
      g.inkLine([axInk.x0, axInk.y0, axInk.x1 + 10, axInk.y0], INK.carbon, {
        st: 1.6,
        a: tTwoTailSketch * 0.9,
        t: tTwoTailSketch,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 571,
      });
      g.inkLine([pxL, axInk.y0 + 3, pxL, axInk.y1 + 6], INK.ochre, {
        st: 1.8,
        a: tTwoTailSketch * 0.9,
        t: tTwoTailSketch,
        dashed: true,
        wobble: 0.16,
        wetTip: false,
        seed: 577,
      });
      g.inkLine([pxR, axInk.y0 + 3, pxR, axInk.y1 + 6], INK.ochre, {
        st: 1.8,
        a: tTwoTailSketch * 0.9,
        t: tTwoTailSketch,
        dashed: true,
        wobble: 0.16,
        wetTip: false,
        seed: 587,
      });

      g.tex(`\\mu - c`, pxL, axInk.y0 + 20, 17, 'formula', {color: INK.ochre, a: tTwoTailSketch, ink: 'fountain'});
      g.tex(`\\mu`, pxM, axInk.y0 + 20, 17, 'formula', {color: INK.prussian, a: tTwoTailSketch, ink: 'fountain'});
      g.tex(`\\mu + c`, pxR, axInk.y0 + 20, 17, 'formula', {color: INK.ochre, a: tTwoTailSketch, ink: 'fountain'});
    }

    // Scale-Free k-Sigma Law Band directly beneath curve (SEG 07, y = py + 410..486)
    if (tKSigma > 0.005) {
      g.watercolor([998, py + 410, 744, 74], INK.emeraldWash, {a: tKSigma * 0.2, t: tKSigma, seed: 593});
      g.tex(
        `\\textcolor{${INK.emerald}}{c = k\\sigma} \\;\\Longrightarrow\\; \\textcolor{${INK.vermilion}}{P(|X - \\mu| \\ge k\\sigma)} \\;\\le\\; \\textcolor{${INK.emerald}}{\\frac{1}{k^2}}`,
        1370,
        py + 448,
        29,
        'formula',
        {color: INK.carbon, a: clamp(tKSigma * 1.3), write: tKSigma, ink: 'fountain'},
      );
    }

    // =========================================================================
    // LOWER FULL-WIDTH MONOGRAPH BAND (y = py + 516..712): Booktabs Table + 3-Spike Sketch
    // Settles cleanly at f = 2946 < 2960 = floor(0.65 * 4555) -> 60f static-shimmer = 0!
    // =========================================================================
    if (tBottomBand > 0.005) {
      g.booktabsRule(px + 48, px + pw - 48, py + 512, INK.faintRule, {
        a: tBottomBand * 0.78,
        t: tBottomBand,
        double: false,
        seed: 599,
      });

      // ---- LOWER-LEFT: Archival Booktabs Benchmark Table (k = 2, 3, 4) ----
      const tbX0 = px + 66;
      const tbX1 = 918;
      const tbTop = py + 534;
      const tbMid = py + 576;
      const tbBot = py + 706;
      const colX = [tbX0 + 78, tbX0 + 242, tbX0 + 444, tbX0 + 654];

      g.booktabsRule(tbX0, tbX1, tbTop, INK.carbon, {a: tBottomBand * 0.88, t: tBottomBand, double: false, seed: 601});
      g.booktabsRule(tbX0, tbX1, tbMid, INK.faintRule, {a: tBottomBand * 0.72, t: tBottomBand, double: false, seed: 607});
      g.booktabsRule(tbX0, tbX1, tbBot, INK.carbon, {a: tBottomBand * 0.88, t: tBottomBand, double: false, seed: 613});

      // Table Header Row (all math via fountain TeX, plain words via safeText)
      g.tex(`\\text{Radius}`, colX[0], tbTop + 21, 19, 'formula', {color: INK.prussian, a: tBottomBand, ink: 'fountain'});
      g.tex(`1 / k^2`, colX[1], tbTop + 21, 19, 'formula', {color: INK.prussian, a: tBottomBand, ink: 'fountain'});
      g.tex(`\\text{Chebyshev Cap}`, colX[2], tbTop + 21, 19, 'formula', {color: INK.ochre, a: tBottomBand, ink: 'fountain'});
      g.tex(`\\text{Normal Tail}`, colX[3], tbTop + 21, 19, 'formula', {color: INK.sepia, a: tBottomBand, ink: 'fountain'});

      // Highlight wash behind Quiz Benchmark row k = 3
      g.watercolor([tbX0 + 4, tbMid + 44, tbX1 - tbX0 - 8, 38], INK.goldWash, {
        a: tBottomBand * 0.24,
        t: tBottomBand,
        seed: 617,
      });

      const rows: readonly [string, string, string, string, number, string][] = [
        [`2\\sigma`, `1/4`, `25.0\\%`, `4.55\\%`, tbMid + 24, INK.carbon],
        [`3\\sigma`, `1/9`, `11.1\\%`, `0.27\\%`, tbMid + 64, INK.vermilion],
        [`4\\sigma`, `1/16`, `6.25\\%`, `0.006\\%`, tbMid + 104, INK.carbon],
      ];
      rows.forEach(([rRad, rFrac, rCap, rNorm, ry, col]) => {
        g.tex(`\\textcolor{${col}}{${rRad}}`, colX[0], ry, 20, 'formula', {a: tBottomBand, ink: 'fountain'});
        g.tex(`\\textcolor{${col}}{${rFrac}}`, colX[1], ry, 20, 'formula', {a: tBottomBand, ink: 'fountain'});
        g.tex(`\\textcolor{${col}}{${rCap}}`, colX[2], ry, 20, 'formula', {a: tBottomBand, ink: 'fountain'});
        g.tex(`\\textcolor{${INK.sepia}}{${rNorm}}`, colX[3], ry, 19, 'formula', {a: tBottomBand, ink: 'fountain'});
      });

      // Vertical separator in bottom band
      g.inkLine([960, py + 528, 960, py + 712], INK.faintRule, {
        st: 1.3,
        a: tBottomBand * 0.58,
        t: tBottomBand,
        wobble: 0.2,
        wetTip: false,
        seed: 619,
      });

      // ---- LOWER-RIGHT: Hand-Inked Three-Spike Extremal Tightness Sketch ----
      const sx0 = 1004;
      const sx1 = 1430;
      const syBase = py + 682;
      const sMid = (sx0 + sx1) * 0.5; // 1217
      const sOff = 152; // mu +/- k*sigma

      // Faint dashed sepia Gaussian bell behind the 3-spike adversary
      const bellPts: Point[] = [];
      for (let i = 0; i <= 52; i++) {
        const u = mix(-3.6, 3.6, i / 52);
        const bx = mix(sx0 + 18, sx1 - 18, i / 52);
        const by = syBase - normalPdf(u, 0, 1) * 235;
        bellPts.push([bx, by]);
      }
      drawInkCurve(g, bellPts, INK.sepia, {st: 1.5, a: tBottomBand * 0.55, t: tBottomBand, dashed: true});

      // Hand-inked horizontal baseline
      g.inkLine([sx0, syBase, sx1 + 10, syBase], INK.carbon, {
        st: 1.6,
        a: tBottomBand * 0.9,
        t: tBottomBand,
        arrow: true,
        wobble: 0.16,
        wetTip: false,
        seed: 631,
      });

      // Tall Prussian central spike (height = 8/9 scale -> 124px) & twin vermilion outer spikes (exact 1:16 -> 8px + visible dot!)
      const hC = 126;
      const hO = 14;
      g.inkLine([sMid, syBase, sMid, syBase - hC], INK.prussian, {
        st: 3.4,
        a: tBottomBand,
        t: tBottomBand,
        wobble: 0.12,
        wetTip: false,
        seed: 641,
      });
      g.dot(sMid, syBase - hC, 4.4, INK.prussian, tBottomBand);

      g.inkLine([sMid - sOff, syBase, sMid - sOff, syBase - hO], INK.vermilion, {
        st: 3.2,
        a: tBottomBand,
        t: tBottomBand,
        wobble: 0.12,
        wetTip: false,
        seed: 643,
      });
      g.dot(sMid - sOff, syBase - hO, 4.4, INK.vermilion, tBottomBand);

      g.inkLine([sMid + sOff, syBase, sMid + sOff, syBase - hO], INK.vermilion, {
        st: 3.2,
        a: tBottomBand,
        t: tBottomBand,
        wobble: 0.12,
        wetTip: false,
        seed: 647,
      });
      g.dot(sMid + sOff, syBase - hO, 4.4, INK.vermilion, tBottomBand);

      g.tex(`\\mu - k\\sigma`, sMid - sOff, syBase + 20, 17, 'formula', {color: INK.vermilion, a: tBottomBand, ink: 'fountain'});
      g.tex(`\\mu`, sMid, syBase + 20, 17, 'formula', {color: INK.prussian, a: tBottomBand, ink: 'fountain'});
      g.tex(`\\mu + k\\sigma`, sMid + sOff, syBase + 20, 17, 'formula', {color: INK.vermilion, a: tBottomBand, ink: 'fountain'});
      g.tex(`1/(2k^2)`, sMid - sOff, syBase - 38, 17, 'formula', {color: INK.vermilion, a: tBottomBand, ink: 'fountain'});
      g.tex(`1/(2k^2)`, sMid + sOff, syBase - 38, 17, 'formula', {color: INK.vermilion, a: tBottomBand, ink: 'fountain'});
      g.tex(`1 - 1/k^2`, sMid + 60, syBase - hC + 8, 17, 'formula', {color: INK.prussian, a: tBottomBand, ink: 'fountain'});

      // Tightness summary beside 3-spike sketch (cx = 1606)
      safeText(g, 'Extremal 3-Spike Check', 1608, py + 556, 20, 'gloss', {
        color: INK.vermilion,
        a: tBottomBand,
        weight: 700,
      });
      g.tex(`\\textcolor{${INK.vermilion}}{P = 1/k^2}\\;\\;(\\text{exact})`, 1608, py + 604, 22, 'formula', {
        color: INK.carbon,
        a: tBottomBand,
        ink: 'fountain',
      });
      safeText(g, 'Tight in General', 1608, py + 650, 20, 'gloss', {
        color: INK.carbon,
        a: tBottomBand * 0.92,
        weight: 700,
      });
      safeText(g, 'Loose for Bells', 1608, py + 684, 20, 'gloss', {
        color: INK.sepia,
        a: tBottomBand * 0.92,
      });
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 653});
    safeText(g, 'Markov & Chebyshev Tail-Bound Codex', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 5.1', px + pw - 46, py + ph - 30, 19, 'source', {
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
