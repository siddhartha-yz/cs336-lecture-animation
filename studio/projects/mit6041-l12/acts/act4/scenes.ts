import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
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

// ============================================================================
// Shared Pure-Geometry & Archival Helpers (True 3B1B v4 · ZERO g.rect() Slop!)
// ============================================================================

/** Exact 1D Gaussian PDF for archival & mixture curves. */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Crisp single or double typographic hairline rule for velvet #000000 stages. */
function drawVelvetRule(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, double = false, glow = 6}: {a?: number; double?: boolean; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  g.line([x0, y, x1, y], color, double ? 1.8 : 1.4, a, false, false, false, glow);
  if (double) {
    g.line([x0, y + 4.5, x1, y + 4.5], color, 0.95, a * 0.72, false, false, false, glow * 0.5);
  }
}

/** Crisp 3B1B vector left-facing vertical curly brace from y0 to y1 (outer curls at x, cusp at x - depth). */
function drawLeftBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    depth = 16,
    color = P.white as string,
    st = 2.4,
    a = 1,
    glow = 8,
  } = {},
): void {
  if (a <= 0.01 || Math.abs(y1 - y0) < 12) return;
  const ym = (y0 + y1) * 0.5;
  const span = Math.abs(y1 - y0);
  const r = Math.min(depth, span * 0.16);
  const xMid = x - depth * 0.55;
  const xTip = x - depth;

  // Upper half: top right curl -> vertical stem -> left cusp
  g.bezier([x, y0], [xMid, y0], [xMid, y0 + r * 0.4], [xMid, y0 + r], color, {st, a, glow});
  if (ym - r > y0 + r + 1) {
    g.line([xMid, y0 + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid - depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  // Lower half: left cusp -> vertical stem -> bottom right curl
  g.bezier([xTip, ym], [xMid - depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (y1 - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, y1 - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, y1 - r], [xMid, y1 - r * 0.4], [xMid, y1], [x, y1], color, {st, a, glow});
}

/** Translucent backdrop ribbon built strictly via g.poly (ZERO g.rect() calls). */
function drawPolyBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.12,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(x1 - x0) < 0.8 || Math.abs(y1 - y0) < 0.8) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, fill2, fillAlpha, st: 0, a, glow, main},
  );
}

/** Exact filled slab on an Axes2D built strictly via g.poly + crisp outline path (ZERO g.rect()). */
function drawPdfSlab(
  g: Stage,
  ax: Axes2D,
  xFrom: number,
  xTo: number,
  height: number,
  color: string,
  {
    fillAlpha = 0.26,
    a = 1,
    st = 3.4,
    glow = 10,
    dashed = false,
    strokeOnly = false,
    main = true,
  }: {
    fillAlpha?: number;
    a?: number;
    st?: number;
    glow?: number;
    dashed?: boolean;
    strokeOnly?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || height <= 0.002 || xTo <= xFrom + 1e-4) return;
  const sx0 = ax.px(xFrom);
  const sx1 = ax.px(xTo);
  const sy0 = ax.py(0);
  const sy1 = ax.py(height);
  if (!strokeOnly) {
    g.poly(
      [
        [sx0, sy0],
        [sx0, sy1],
        [sx1, sy1],
        [sx1, sy0],
      ],
      {fill: color, fillAlpha, st: 0, a, main},
    );
  }
  g.path(
    [
      [sx0, sy0],
      [sx0, sy1],
      [sx1, sy1],
      [sx1, sy0],
    ],
    color,
    st,
    a * 0.96,
    main,
    dashed,
    glow,
  );
}

/** Smooth filled area beneath fn(x) on an Axes2D (ZERO g.rect()). */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fillAlpha = 0.22,
    a = 1,
    steps = 64,
    main = false,
  }: {fillAlpha?: number; a?: number; steps?: number; main?: boolean} = {},
): void {
  if (a <= 0.008 || xTo <= xFrom + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, st: 0, main});
}

/** Crisp emerald/gold balance-fulcrum triangle supporting a distribution's center of mass. */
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
    {fill: color, fillAlpha: 0.34, line: color, st: 2.2, a, glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 4.4, color, {a, glow});
}

/** Crisp vector checkmark with halo ring. */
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

/** Precision 3B1B caliper measuring spread across [xLeft, xRight] (ZERO boxes). */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {jawH = 16, a = 1, t = 1, st = 2.6, glow = 10}: {jawH?: number; a?: number; t?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xm = (xLeft + xRight) * 0.5;
  const xl = mix(xm, xLeft, u);
  const xr = mix(xm, xRight, u);
  g.line([xl, y, xr, y], color, st, a, false, true, false, glow);
  g.line([xl, y - jawH * 0.5, xl, y + jawH * 0.5], color, st, a, false, false, false, glow * 0.8);
  g.line([xr, y - jawH * 0.5, xr, y + jawH * 0.5], color, st, a, false, false, false, glow * 0.8);
}

/** Draw exact 1:1 isometric staircase axes (300 px/unit on BOTH x and y axes!). */
function createStaircaseAxes(y0 = 640): Axes2D {
  // xRange [-0.20, 2.30] -> 2.50 * 300 = 750 px (x0=130, x1=880)
  // yRange [0, 1.15]     -> 1.15 * 300 = 345 px (y0=640, y1=295)
  // Exact 1:1 proportions: [0,1]x[0,1/3] = 300x100px, [1,2]x[0,2/3] = 300x200px, unit square = 300x300px!
  return createAxes2D({
    x0: 130,
    x1: 880,
    y0,
    y1: y0 - 345,
    xRange: [-0.2, 2.3],
    yRange: [0, 1.15],
  });
}

/** Hand-inked Gaussian bell curve on archival cotton paper (strictly INK.* + g.inkLine). */
function drawInkedGaussian(
  g: Stage,
  x0: number,
  x1: number,
  baseY: number,
  peakH: number,
  muFrac: number,
  sigFrac: number,
  strokeColor: string,
  washColor: string,
  {a = 1, t = 1, seed = 800}: {a?: number; t?: number; seed?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const steps = 32;
  const mu = mix(x0, x1, muFrac);
  const sig = (x1 - x0) * sigFrac;
  const polyPts: Point[] = [[x0, baseY]];
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(x0, x1, i / steps);
    const z = (xv - mu) / sig;
    const yv = baseY - peakH * u * Math.exp(-0.5 * z * z);
    polyPts.push([xv, yv]);
    curvePts.push([xv, yv]);
  }
  polyPts.push([x1, baseY]);
  g.poly(polyPts, {fill: washColor, fillAlpha: 0.28 * a, a, st: 0, main: false});
  for (let i = 0; i < curvePts.length - 1; i++) {
    g.inkLine([curvePts[i][0], curvePts[i][1], curvePts[i + 1][0], curvePts[i + 1][1]], strokeColor, {
      st: 2.2,
      a: a * 0.94,
      t: 1,
      wobble: 0.14,
      wetTip: false,
      seed: seed + i * 13,
    });
  }
}

// ============================================================================
// ACT 4 SCENES (s25_piecewise_pdf_problem .. s32_variance_decomposition_plate)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s25: Divide and Conquer on a Continuous Staircase PDF
  // frames=3825, speechFrames=3786, holdFrames=0, maxAnimFinish<=3771
  // --------------------------------------------------------------------------
  s25_piecewise_pdf_problem: (g, b) => {
    const intro = b.intro(0.5);
    const tDomain = onAt(b, 509, 72); // SEG 02: "two[509] step staircase[545] density f_X(x)[611..671]"
    const tStep1 = onAt(b, 802, 84); // SEG 03: "On[802] zero to one ... flat at height one third[984..1001]"
    const tStep2 = onAt(b, 1060, 88); // SEG 04: "On[1060] one to two ... doubles cleanly to two thirds[1235..1255]"
    const tZeroOut = onAt(b, 1301, 68); // SEG 04: "vanishes[1301] outside zero to two"
    const tArea1 = onAt(b, 1480, 62); // SEG 05: "area[1499] one third"
    const tArea2 = onAt(b, 1556, 66); // SEG 05: "plus[1535] area two thirds[1572..1589] equals one[1697]"
    const tGoal = onAt(b, 1871, 72); // SEG 06: "exact[1871] variance var of X[1960..1979]"
    const tBrute = onAt(b, 2089, 86); // SEG 07: "brute[2089] force calculus[2119] piecewise integrals[2214]"
    const tCrossOut = onAt(b, 2441, 74); // SEG 08: "Too messy[2441] ... do not want to do integrals[2591]"
    const tPhaseDiv = onAt(b, 2655, 72); // SEG 08: "divide[2669] and conquer[2699]"
    const tLtvRecall = onAt(b, 2795, 84); // SEG 09: "Law[2795] of Total Variance ... zero calculus[2972..3001]"
    const tBlade = onAt(b, 3199, 96); // SEG 10: "auxiliary[3199] variable right at x equals one[3306..3336]"
    const tPreviewUnif = onAt(b, 3563, 120); // SEG 11: "two textbook uniform[3710] blocks" (finishes 3683 <= 3771)

    const [bruteOut, divIn] = phaseSwap(tPhaseDiv);

    // Top Hero Header (y = 64)
    safeText(g, 'Continuous Staircase  ·  Divide & Conquer', 960, 64, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: Exact 1:1 Isometric Staircase PDF (300 px/unit on both axes!) ----
    const ax = createStaircaseAxes(640);
    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.4, intro * 0.9, true, true);
    const sx0 = ax.px(0);
    const sx1 = ax.px(1);
    const sx2 = ax.px(2);
    g.line([sx0, ax.y0, sx0, ax.y1 - 14], P.gloss, 2.4, intro * 0.9, true, true);
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.white}}{f_X(x)}`, sx0 + 4, ax.y1 - 40, 25, 'formula', {a: intro * 0.95});

    for (const [xv, lbl] of [
      [0, '0'],
      [1, '1'],
      [2, '2'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gloss, 2.0, intro * 0.88);
      g.tex(lbl, sx, ax.y0 + 30, 23, 'formula', {color: P.gloss, a: intro * 0.92});
    }
    for (const [yv, lbl, col] of [
      [1 / 3, '\\frac{1}{3}', P.cyan],
      [2 / 3, '\\frac{2}{3}', P.gold],
      [1, '1', P.gloss],
    ] as const) {
      const sy = ax.py(yv);
      g.line([sx0 - 7, sy, sx0 + 5, sy], P.gloss, 1.9, intro * 0.88);
      g.tex(`\\textcolor{${col}}{${lbl}}`, sx0 - 32, sy, 22, 'formula', {a: intro * 0.92});
    }

    // Highlight active support [0, 2] on SEG 02
    if (tDomain > 0.008) {
      g.line([sx0, ax.y0, mix(sx0, sx2, ease(tDomain)), ax.y0], P.cyan, 4.0, tDomain * 0.85, false, false, false, 10);
    }

    // Step 1 on [0, 1]: exact height 1/3 (100 px)
    if (tStep1 > 0.008) {
      const h1 = (1 / 3) * ease(tStep1);
      drawPdfSlab(g, ax, 0, 1, h1, P.cyan, {fillAlpha: 0.26, a: tStep1, st: 3.6, glow: 10});
      drawGlowDot(g, sx0, ax.py(h1), 5.0, P.cyan, {a: tStep1, glow: 8});
      drawGlowDot(g, sx1, ax.py(h1), 5.0, P.cyan, {a: tStep1, glow: 8});
      if (tArea1 > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{\\text{Area} = \\tfrac{1}{3}}`, (sx0 + sx1) * 0.5, ax.py(1 / 6), 24, 'formula', {
          a: ease(tArea1),
          glow: 8,
        });
      }
    }

    // Step 2 on (1, 2]: exact height 2/3 (200 px — exact 2:1 ratio!)
    if (tStep2 > 0.008) {
      const h2 = (2 / 3) * ease(tStep2);
      drawPdfSlab(g, ax, 1, 2, h2, P.gold, {fillAlpha: 0.24, a: tStep2, st: 3.6, glow: 10});
      // Dashed horizontal reference line from y-axis across to step 2 top (arrow=false!)
      g.line([sx0, ax.py(2 / 3), sx1, ax.py(2 / 3)], P.gold, 1.5, ease(tStep2) * 0.55, false, false, true);
      drawGlowDot(g, sx2, ax.py(h2), 5.0, P.gold, {a: tStep2, glow: 8});
      drawRing(g, sx1, ax.py(h2), 5.2, P.gold, {st: 2.2, a: tStep2, glow: 6});
      if (tArea2 > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\text{Area} = \\tfrac{2}{3}}`, (sx1 + sx2) * 0.5, ax.py(1 / 3), 26, 'formula', {
          a: ease(tArea2),
          glow: 8,
        });
      }
    }

    // Zero outside [0, 2] indicators (SEG 04)
    if (tZeroOut > 0.008) {
      g.tex(`0`, ax.px(-0.12), ax.y0 - 22, 20, 'formula', {color: P.gloss, a: ease(tZeroOut) * 0.8});
      g.tex(`0`, ax.px(2.16), ax.y0 - 22, 20, 'formula', {color: P.gloss, a: ease(tZeroOut) * 0.8});
    }

    // Golden vertical divider descending onto x = 1 (SEG 10)
    if (tBlade > 0.008) {
      const uB = ease(tBlade);
      const yStart = ax.y1 - 12;
      const yCur = mix(yStart, ax.y0, uB);
      g.line([sx1, yStart, sx1, yCur], P.gold, 3.4, tBlade * 0.95, false, true, true, 12);
      drawGlowDot(g, sx1, yCur, 6.2, P.gold, {a: tBlade, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{x = 1}`, sx1, ax.y1 - 36, 25, 'formula', {a: tBlade, glow: 10});
    }

    // Preview dashed unit-uniform outlines rising cleanly to height 1 (SEG 11)
    if (tPreviewUnif > 0.008) {
      const uP = ease(tPreviewUnif);
      drawPdfSlab(g, ax, 0, 1, mix(1 / 3, 1, uP), P.cyan, {a: tPreviewUnif * 0.55, st: 2.2, dashed: true, strokeOnly: true, glow: 6, main: false});
      drawPdfSlab(g, ax, 1, 2, mix(2 / 3, 1, uP), P.gold, {a: tPreviewUnif * 0.55, st: 2.2, dashed: true, strokeOnly: true, glow: 6, main: false});
      g.tex(`\\textcolor{${P.cyan}}{\\text{Unif}[0,1]}`, (sx0 + sx1) * 0.5, ax.py(1) - 24, 22, 'formula', {
        a: ease(tPreviewUnif),
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\text{Unif}[1,2]}`, (sx1 + sx2) * 0.5, ax.py(1) - 24, 22, 'formula', {
        a: ease(tPreviewUnif),
        glow: 6,
      });
    }

    // Bottom left span brace confirming total support [0, 2]
    if (tDomain > 0.008) {
      drawBrace(g, sx0, sx2, ax.y0 + 54, {dir: 'down', depth: 14, color: P.gloss, st: 1.8, a: ease(tDomain) * 0.72, glow: 0});
      safeText(g, 'Two-Step Continuous Support', (sx0 + sx2) * 0.5, ax.y0 + 96, 21, 'gloss', {
        color: P.gloss,
        a: ease(tDomain) * 0.85,
      });
    }

    // Vertical stage divider
    g.line([956, 138, 956, 845], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT ANALYTICAL COLUMN (x in [990..1860], center rCx = 1425) ----
    const rCx = 1425;

    // Row 1 (y = 216): Piecewise PDF Formula (crisp vector left brace + 3 aligned single-SVG g.tex rows)
    if (tZeroOut > 0.008) {
      const aPw = clamp(tZeroOut * 1.4);
      g.tex(`f_X(x) =`, 1364, 216, 28, 'formula', {
        color: P.white,
        a: aPw,
        align: 'right',
        write: tZeroOut,
        glow: 8,
      });
      drawLeftBrace(g, 1392, 152, 280, {
        depth: 16,
        color: P.white,
        st: 2.4,
        a: ease(tZeroOut),
        glow: 8,
      });
      g.tex(
        `\\rlap{\\textcolor{${P.cyan}}{\\tfrac{1}{3}},}\\phantom{\\tfrac{2}{3},}\\quad 0 \\le x \\le 1,`,
        1406,
        170,
        28,
        'formula',
        {color: P.white, a: aPw, align: 'left', write: tZeroOut, glow: 8},
      );
      g.tex(
        `\\rlap{\\textcolor{${P.gold}}{\\tfrac{2}{3}},}\\phantom{\\tfrac{2}{3},}\\quad 1 < x \\le 2,`,
        1406,
        216,
        28,
        'formula',
        {color: P.white, a: aPw, align: 'left', write: tZeroOut, glow: 8},
      );
      g.tex(
        `\\rlap{0,}\\phantom{\\tfrac{2}{3},}\\quad \\text{otherwise.}`,
        1406,
        262,
        28,
        'formula',
        {color: P.white, a: aPw, align: 'left', write: tZeroOut, glow: 8},
      );
    } else if (tDomain > 0.008) {
      // Smoothly display f_X(x) header before full piecewise brace appears (faded out cleanly before tZeroOut!)
      const aPre = ease(tDomain) * offAt(b, 1255, 42);
      if (aPre > 0.005) {
        g.tex(`f_X(x) \\quad \\text{on } [0, 2]`, rCx, 218, 32, 'formula', {color: P.white, a: aPre, glow: 8});
      }
    }

    // Row 2 (y = 354): Total Area Check = 1
    if (tArea1 > 0.008) {
      drawVelvetRule(g, 1045, 1805, 316, P.axis, {a: ease(tArea1) * 0.45, glow: 0});
    }
    if (tArea2 > 0.008) {
      const aA2 = ease(tArea2);
      drawCheckMark(g, 1146, 362, 16, P.green, {st: 2.8, a: aA2, glow: 10});
      g.tex(
        `\\text{Total Area} = \\textcolor{${P.cyan}}{\\frac{1}{3}} + \\textcolor{${P.gold}}{\\frac{2}{3}} = \\textcolor{${P.green}}{1}`,
        rCx + 28,
        362,
        30,
        'formula',
        {color: P.white, a: clamp(tArea2 * 1.4), write: tArea2, glow: 8},
      );
    }

    // Row 3 (y = 456): Target Question var(X) = ?
    if (tGoal > 0.008) {
      const aG = ease(tGoal);
      drawPolyBand(g, 1120, 418, 1730, 496, {fill: P.cyan, fillAlpha: 0.1 * aG, a: aG});
      drawVelvetRule(g, 1120, 1730, 416, P.cyan, {a: aG * 0.85, double: true, glow: 8});
      drawVelvetRule(g, 1120, 1730, 498, P.cyan, {a: aG * 0.85, glow: 8});
      g.tex(`\\text{Find exact }\\; \\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\; ?`, rCx, 458, 33, 'formula', {
        color: P.white,
        a: clamp(tGoal * 1.4),
        write: tGoal,
        glow: 10,
      });
    }

    // Row 4 Phase A (SEG 07-08): Intimidating Brute-Force Piecewise Integrals -> Struck Out!
    if (tBrute > 0.008 && bruteOut > 0.005) {
      const aBr = ease(tBrute) * bruteOut;
      safeText(g, 'Brute-Force Piecewise Calculus', rCx, 558, 24, 'anchor', {
        color: P.coral,
        a: aBr,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[X^2] = \\int_0^1 x^2\\tfrac{1}{3}\\,dx + \\int_1^2 x^2\\tfrac{2}{3}\\,dx`,
        rCx,
        626,
        27,
        'formula',
        {color: P.gloss, a: clamp(tBrute * 1.4) * bruteOut, write: tBrute},
      );
      g.tex(
        `\\mathbb{E}[X] = \\int_0^1 x\\tfrac{1}{3}\\,dx + \\int_1^2 x\\tfrac{2}{3}\\,dx`,
        rCx,
        702,
        27,
        'formula',
        {color: P.gloss, a: aBr * 0.92},
      );
      if (tCrossOut > 0.008) {
        const uX = ease(tCrossOut);
        g.line([1155, 726, mix(1155, 1715, uX), mix(726, 594, uX)], P.coral, 4.4, tCrossOut * bruteOut, false, true, false, 14);
        drawCross(g, 1732, 558, 17, P.coral, {st: 3.4, a: tCrossOut * bruteOut, glow: 10});
      }
    }

    // Row 4 Phase B (SEG 08-11): Divide & Conquer Zero-Calculus Strategy!
    if (divIn > 0.005) {
      safeText(g, 'Divide & Conquer  ·  Zero Integrals', rCx, 558, 26, 'anchor', {
        color: P.green,
        a: divIn,
        weight: 700,
      });
      if (tLtvRecall > 0.008) {
        const aL = ease(tLtvRecall) * divIn;
        drawPolyBand(g, 1004, 598, 1846, 692, {fill: P.green, fillAlpha: 0.11 * aL, a: aL});
        drawVelvetRule(g, 1004, 1846, 596, P.green, {a: aL * 0.9, double: true, glow: 8});
        drawVelvetRule(g, 1004, 1846, 694, P.green, {a: aL * 0.9, glow: 8});
        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
          rCx,
          646,
          28,
          'formula',
          {color: P.white, a: clamp(tLtvRecall * 1.4) * divIn, write: tLtvRecall, glow: 10},
        );
      }
      if (tBlade > 0.008) {
        g.tex(
          `\\text{Split at }\\; \\textcolor{${P.gold}}{x = 1} \\;\\Longrightarrow\\; \\text{Two Textbook Uniforms}`,
          rCx,
          756,
          26,
          'formula',
          {color: P.white, a: ease(tBlade) * divIn, glow: 8},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s26: Inventing an Auxiliary Indicator Y as a Function of X
  // frames=3760, speechFrames=3721, holdFrames=0, maxAnimFinish<=3706
  // --------------------------------------------------------------------------
  s26_inventing_indicator_y: (g, b) => {
    const intro = b.intro(0.5);
    const tDropBlade = onAt(b, 362, 110); // SEG 02: "Drop[362] a golden vertical divider onto x=1"
    const tSplitColor = onAt(b, 580, 96); // SEG 02: "splitting[580] staircase into two slabs[659..679]"
    const tDefY = onAt(b, 876, 78); // SEG 03: "capital Y[876..884] recording which slab X lands inside"
    const tY1 = onAt(b, 1139, 76); // SEG 04: "Y=1[1139..1192] when X in [0,1]"
    const tY2 = onAt(b, 1342, 76); // SEG 04: "Y=2[1342..1380] when X in (1,2]"
    const tGem = onAt(b, 1812, 84); // SEG 06: "Y was not in problem... deterministic function of X[2039..2112]"
    const tUniversal = onAt(b, 2518, 86); // SEG 08: "Not at all[2518] holds universally for any pair"
    const tProb1 = onAt(b, 3022, 76); // SEG 09: "P(Y=1) = 1/3[3022..3134]"
    const tProb2 = onAt(b, 3191, 76); // SEG 09: "P(Y=2) = 2/3[3191..3278]"
    const tCalm = onAt(b, 3553, 110); // SEG 10: "two remarkably calm conditional universes" (finishes 3663 <= 3706)

    // Smooth dual-layer crossfade from unified lightCyan staircase -> cyan left + gold right slabs!
    const [aUnified, aSplit] = crossfade(tSplitColor);

    // Top Hero Header (y = 64)
    safeText(g, 'Inventing an Auxiliary Indicator', 960, 64, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: Exact 1:1 Isometric Staircase Partitioned at x = 1 ----
    const ax = createStaircaseAxes(600);
    const sx0 = ax.px(0);
    const sx1 = ax.px(1);
    const sx2 = ax.px(2);

    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.4, intro * 0.9, true, true);
    g.line([sx0, ax.y0, sx0, ax.y1 - 14], P.gloss, 2.4, intro * 0.9, true, true);
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: intro * 0.94});
    g.tex(`\\textcolor{${P.white}}{f_X(x)}`, sx0 + 4, ax.y1 - 38, 24, 'formula', {a: intro * 0.94});
    for (const [xv, lbl] of [
      [0, '0'],
      [1, '1'],
      [2, '2'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gloss, 2.0, intro * 0.88);
      g.tex(lbl, sx, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: intro * 0.92});
    }
    for (const [yv, lbl] of [
      [1 / 3, '\\frac{1}{3}'],
      [2 / 3, '\\frac{2}{3}'],
    ] as const) {
      const sy = ax.py(yv);
      g.line([sx0 - 7, sy, sx0 + 5, sy], P.gloss, 1.9, intro * 0.88);
      g.tex(lbl, sx0 - 30, sy, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    }

    // Unified pre-split staircase layer (fades smoothly via crossfade!)
    if (aUnified > 0.008) {
      drawPdfSlab(g, ax, 0, 1, 1 / 3, P.lightCyan, {fillAlpha: 0.22, a: intro * aUnified, st: 3.4, glow: 8});
      drawPdfSlab(g, ax, 1, 2, 2 / 3, P.lightCyan, {fillAlpha: 0.22, a: intro * aUnified, st: 3.4, glow: 8});
    }

    // Split twin-color staircase layers: cyan [0, 1] and gold (1, 2]
    if (aSplit > 0.008) {
      const boost1 = mix(0.24, 0.36, ease(tProb1) * 0.5 + ease(tCalm) * 0.5);
      const boost2 = mix(0.24, 0.36, ease(tProb2) * 0.5 + ease(tCalm) * 0.5);
      drawPdfSlab(g, ax, 0, 1, 1 / 3, P.cyan, {fillAlpha: boost1, a: intro * aSplit, st: 3.6, glow: 10 + 6 * ease(tCalm)});
      drawPdfSlab(g, ax, 1, 2, 2 / 3, P.gold, {fillAlpha: boost2, a: intro * aSplit, st: 3.6, glow: 10 + 6 * ease(tCalm)});
    }

    // Golden vertical divider blade dropping straight onto x = 1 (SEG 02)
    if (tDropBlade > 0.008) {
      const uD = ease(tDropBlade);
      const yTop = ax.y1 - 8;
      const yCur = mix(yTop, ax.y0, uD);
      g.line([sx1, yTop, sx1, yCur], P.gold, 3.6, tDropBlade * 0.95, false, true, false, 14);
      drawGlowDot(g, sx1, yCur, 6.2, P.gold, {a: tDropBlade, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{x = 1}`, sx1, ax.y1 - 34, 24, 'formula', {a: tDropBlade, glow: 10});
    }

    // Slab indicator tags Y = 1 & Y = 2 (SEG 04) + direct area readouts (SEG 09)
    if (tY1 > 0.008) {
      const xm1 = (sx0 + sx1) * 0.5;
      g.tex(`\\textcolor{${P.cyan}}{Y = 1}`, xm1, ax.py(1 / 3) - 34, 30, 'formula', {a: ease(tY1), glow: 10});
      if (tProb1 > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{3}}`, xm1, ax.py(1 / 6), 27, 'formula', {a: ease(tProb1), glow: 8});
      }
    }
    if (tY2 > 0.008) {
      const xm2 = (sx1 + sx2) * 0.5;
      g.tex(`\\textcolor{${P.gold}}{Y = 2}`, xm2, ax.py(2 / 3) - 34, 30, 'formula', {a: ease(tY2), glow: 10});
      if (tProb2 > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{2}{3}}`, xm2, ax.py(1 / 3), 29, 'formula', {a: ease(tProb2), glow: 8});
      }
    }

    // Deterministic mapping diagram beneath staircase axis (y = 660..816): X -> Y = g(X)
    if (tY1 > 0.008) {
      const aMap1 = ease(tY1);
      drawBrace(g, sx0 + 6, sx1 - 6, ax.y0 + 50, {dir: 'down', depth: 14, color: P.cyan, st: 2.0, a: aMap1, glow: 6});
      drawCalloutArc(g, [(sx0 + sx1) * 0.5, ax.y0 + 70], [(sx0 + sx1) * 0.5, ax.y0 + 132], {
        bend: 0.0,
        color: P.cyan,
        st: 2.2,
        a: aMap1 * 0.9,
        t: aMap1,
        arrow: true,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.cyan}}{Y = 1}`, (sx0 + sx1) * 0.5, ax.y0 + 162, 26, 'formula', {a: aMap1, glow: 8});
    }
    if (tY2 > 0.008) {
      const aMap2 = ease(tY2);
      drawBrace(g, sx1 + 6, sx2 - 6, ax.y0 + 50, {dir: 'down', depth: 14, color: P.gold, st: 2.0, a: aMap2, glow: 6});
      drawCalloutArc(g, [(sx1 + sx2) * 0.5, ax.y0 + 70], [(sx1 + sx2) * 0.5, ax.y0 + 132], {
        bend: 0.0,
        color: P.gold,
        st: 2.2,
        a: aMap2 * 0.9,
        t: aMap2,
        arrow: true,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{Y = 2}`, (sx1 + sx2) * 0.5, ax.y0 + 162, 26, 'formula', {a: aMap2, glow: 8});
    }
    if (tCalm > 0.008) {
      safeText(g, 'Two Calm Conditional Universes', (sx0 + sx2) * 0.5, 824, 22, 'anchor', {
        color: P.green,
        a: ease(tCalm),
        weight: 700,
      });
    }

    // Vertical stage divider
    g.line([956, 138, 956, 845], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT ANALYTICAL COLUMN (x in [992..1860], rCx = 1426) ----
    const rCx = 1426;

    // Row 1 (y = 166..286): Auxiliary Variable Definition
    if (tDefY > 0.008) {
      safeText(g, 'Auxiliary Indicator Variable', rCx, 156, 24, 'anchor', {
        color: P.gold,
        a: ease(tDefY),
        weight: 700,
      });
    }
    if (tY1 > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{Y = 1} \\;\\Longleftrightarrow\\; X \\in [0, 1]`,
        rCx,
        218,
        29,
        'formula',
        {color: P.white, a: clamp(tY1 * 1.4), write: tY1, glow: 8},
      );
    }
    if (tY2 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{Y = 2} \\;\\Longleftrightarrow\\; X \\in (1, 2]`,
        rCx,
        278,
        29,
        'formula',
        {color: P.white, a: clamp(tY2 * 1.4), write: tY2, glow: 8},
      );
    }

    // Row 2 (y = 352..478): Subtle Concept Gem — Y is a Deterministic Function of X!
    if (tGem > 0.008) {
      const aGm = ease(tGem);
      drawPolyBand(g, 1020, 336, 1832, 466, {fill: P.gold, fillAlpha: 0.1 * aGm, a: aGm});
      drawVelvetRule(g, 1020, 1832, 334, P.gold, {a: aGm * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1020, 1832, 468, P.gold, {a: aGm * 0.88, glow: 8});
      safeText(g, 'Engineered Directly From X', rCx, 368, 22, 'anchor', {
        color: P.gold,
        a: aGm,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{Y} = g(\\textcolor{${P.cyan}}{X}) = \\mathbf{1}_{X \\le 1} + 2\\,\\mathbf{1}_{X > 1}`,
        rCx,
        426,
        30,
        'formula',
        {color: P.white, a: clamp(tGem * 1.4), write: tGem, glow: 10},
      );
    }

    // Row 3 (y = 520..590): Universality Confirmation
    if (tUniversal > 0.008) {
      const aUn = ease(tUniversal);
      drawCheckMark(g, 1134, 544, 17, P.green, {st: 3.0, a: aUn, glow: 10});
      g.tex(
        `\\text{LIE \\& LTV hold for }\\; \\textcolor{${P.green}}{\\text{any pair } (X, Y)}\\; \\text{on } \\Omega`,
        rCx + 24,
        544,
        25,
        'formula',
        {color: P.white, a: clamp(tUniversal * 1.4), write: tUniversal, glow: 8},
      );
    }

    // Row 4 (y = 636..825): Exact PMF of Y Read Off Slab Areas (uniform P(...)!)
    if (tProb1 > 0.008) {
      const u1 = ease(tProb1);
      drawVelvetRule(g, 1040, 1812, 608, P.axis, {a: u1 * 0.45, glow: 0});
      g.tex(`\\textcolor{${P.cyan}}{P(Y = 1) = \\frac{1}{3}}`, 1220, 668, 32, 'formula', {
        a: clamp(tProb1 * 1.4),
        write: tProb1,
        glow: 10,
      });

      // Exact 1:2 two-stem PMF bar diagram beneath (y = 730..820) — axis & stem 1 enter smoothly on tProb1!
      const axP = createAxes2D({x0: 1120, x1: 1732, y0: 814, y1: 720, xRange: [0.2, 2.8], yRange: [0, 0.85]});
      g.line([axP.x0, axP.y0, axP.x1 + 14, axP.y0], P.gloss, 2.0, u1 * 0.85, true, false);
      const xS1 = axP.px(1);
      g.line([xS1, axP.y0, xS1, axP.py((1 / 3) * u1)], P.cyan, 6.0, u1, false, true, false, 10);
      drawGlowDot(g, xS1, axP.py((1 / 3) * u1), 6.2, P.cyan, {a: u1, glow: 10});
      g.tex(`1`, xS1, axP.y0 + 24, 21, 'formula', {color: P.cyan, a: u1});
      g.tex(`y`, axP.x1 + 30, axP.y0, 21, 'formula', {color: P.gloss, a: u1});

      if (tProb2 > 0.008) {
        const u2 = ease(tProb2);
        g.tex(`\\textcolor{${P.gold}}{P(Y = 2) = \\frac{2}{3}}`, 1632, 668, 32, 'formula', {
          a: clamp(tProb2 * 1.4),
          write: tProb2,
          glow: 10,
        });
        const xS2 = axP.px(2);
        g.line([xS2, axP.y0, xS2, axP.py((2 / 3) * u2)], P.gold, 6.0, u2, false, true, false, 10);
        drawGlowDot(g, xS2, axP.py((2 / 3) * u2), 6.2, P.gold, {a: u2, glow: 10});
        g.tex(`2`, xS2, axP.y0 + 24, 21, 'formula', {color: P.gold, a: u2});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s27: Two Effortless Conditional Uniform Universes
  // frames=3841, speechFrames=3802, holdFrames=0, maxAnimFinish<=3787
  // --------------------------------------------------------------------------
  s27_conditional_uniform_universes: (g, b) => {
    const intro = b.intro(0.5);
    const tCond1 = onAt(b, 401, 74); // SEG 02: "condition[401] on Y=1[444..478]"
    const tLift1 = onAt(b, 810, 150); // SEG 03: "renormalizing[810] lifts[906] height cleanly to one[994]"
    const tUnif1 = onAt(b, 1138, 72); // SEG 04: "X is simply uniform[1169] on [0, 1]"
    const tMean1 = onAt(b, 1471, 70); // SEG 05: "conditional[1471] mean is one half[1519..1534]"
    const tVar1 = onAt(b, 1583, 74); // SEG 05: "conditional variance[1601] is one twelfth[1645..1663]"
    const tCond2 = onAt(b, 1798, 74); // SEG 06: "condition[1798] on Y=2[1830..1859]"
    const tLift2 = onAt(b, 2068, 150); // SEG 07: "Renormalizing[2068] produces identical unit square[2267..2287]"
    const tMean2 = onAt(b, 2441, 78); // SEG 08: "conditional mean[2466] midpoint three halves[2576..2582]"
    const tVar2Q = onAt(b, 2668, 76); // SEG 09: "What about conditional variance var(X|Y=2)[2767..2839]"
    const tShiftBrace = onAt(b, 2953, 92); // SEG 10: "variance ignores shifts[2953..2976] length one[3104..3119]"
    const tVar2Ans = onAt(b, 3254, 80); // SEG 10: "var(X|Y=2) is again one twelfth[3329..3347]"
    const tFormula = onAt(b, 3452, 110); // SEG 11: "length squared over twelve[3564..3604]" (finishes 3562 <= 3787)

    const [qOut, ansIn] = phaseSwap(tVar2Ans);

    // Top Hero Header (y = 62)
    safeText(g, 'Two Conditional Uniform Universes', 960, 62, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Twin Exact 1:1 Isometric Square Stages (unitPx = 260 px/unit on BOTH axes!)
    // Left square [0,1]x[0,1]:  x in [350..610], y in [260..520] (exact 260 x 260 square!)
    // Right square [1,2]x[0,1]: x in [1310..1570], y in [260..520] (exact 260 x 260 square!)
    const unitPx = 260;
    const yBase = 520;
    const axL = createAxes2D({
      x0: 350 - 0.35 * unitPx, // 259
      x1: 610 + 0.42 * unitPx, // 719.2
      y0: yBase,
      y1: yBase - 1.2 * unitPx, // 208
      xRange: [-0.35, 1.42],
      yRange: [0, 1.2],
    });
    const axR = createAxes2D({
      x0: 1310 - 0.35 * unitPx, // 1219
      x1: 1570 + 0.42 * unitPx, // 1679.2
      y0: yBase,
      y1: yBase - 1.2 * unitPx, // 208
      xRange: [0.65, 2.42],
      yRange: [0, 1.2],
    });

    // Center vertical divider (stops strictly above bottom formula band!)
    g.line([960, 134, 960, 728], P.axis, 1.3, intro * 0.4, false, false, true);

    // =========================================================================
    // LEFT UNIVERSE: Y = 1 (X in [0, 1]) -> lifts 1/3 -> 1 (Exact 260x260 Square!)
    // =========================================================================
    const aL = clamp(intro * 0.55 + tCond1 * 0.45);
    const lX0 = axL.px(0);
    const lX1 = axL.px(1);
    const lMid = axL.px(0.5);

    g.line([axL.x0, axL.y0, axL.x1 + 16, axL.y0], P.gloss, 2.3, aL * 0.9, true, true);
    g.line([lX0, axL.y0, lX0, axL.y1 - 12], P.gloss, 2.3, aL * 0.9, true, true);
    g.tex(`0`, lX0, axL.y0 + 28, 22, 'formula', {color: P.gloss, a: aL * 0.9});
    g.tex(`1`, lX1, axL.y0 + 28, 22, 'formula', {color: P.gloss, a: aL * 0.9});
    g.tex(`x`, axL.x1 + 34, axL.y0, 23, 'formula', {color: P.cyan, a: aL * 0.9});

    // Y ticks 1/3 and 1
    for (const [yv, lbl] of [
      [1 / 3, '\\frac{1}{3}'],
      [1, '1'],
    ] as const) {
      const sy = axL.py(yv);
      g.line([lX0 - 6, sy, lX0 + 5, sy], P.gloss, 1.8, aL * 0.85);
      g.tex(lbl, lX0 - 30, sy, 21, 'formula', {color: P.gloss, a: aL * 0.88});
    }

    if (tCond1 > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\text{Universe } Y = 1} \\quad (X \\in [0, 1])`,
        lMid,
        148,
        29,
        'formula',
        {color: P.white, a: clamp(tCond1 * 1.4), write: tCond1, glow: 10},
      );
    }

    // Ghosted original 1/3 height once lifting begins
    const hL = mix(1 / 3, 1, ease(tLift1));
    if (tLift1 > 0.02) {
      drawPdfSlab(g, axL, 0, 1, 1 / 3, P.cyan, {a: ease(tLift1) * 0.36, st: 1.8, dashed: true, strokeOnly: true, glow: 0, main: false});
      // Upward renormalization callout arrow beside right edge of left slab
      const aArr = ease(tLift1);
      g.line([lX1 + 26, axL.py(1 / 3), lX1 + 26, mix(axL.py(1 / 3), axL.py(1), aArr)], P.cyan, 2.4, aArr * 0.9, true, false, false, 8);
      g.tex(`\\textcolor{${P.cyan}}{\\times\\,3}`, lX1 + 60, axL.py(2 / 3), 23, 'formula', {a: aArr, glow: 8});
    }
    drawPdfSlab(g, axL, 0, 1, hL, P.cyan, {fillAlpha: 0.24, a: aL, st: 3.6, glow: 10});

    if (tUnif1 > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\mathrm{Unif}[0, 1]}`, lMid, axL.py(0.75), 28, 'formula', {
        a: ease(tUnif1),
        glow: 10,
      });
      g.tex(`\\text{Area} = 1`, lMid, axL.py(0.54), 22, 'formula', {color: P.white, a: ease(tUnif1) * 0.88});
    }

    // Left Moments: Mean 1/2 (fulcrum) & Variance 1/12 (caliper)
    if (tMean1 > 0.008) {
      const aM1 = ease(tMean1);
      g.line([lMid, axL.y0, lMid, axL.py(1)], P.green, 2.0, aM1 * 0.72, false, false, true);
      drawFulcrum(g, lMid, axL.y0, 16, P.green, {a: aM1, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{2}}`, lMid, axL.y0 + 40, 22, 'formula', {a: aM1, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = 1] = \\frac{1}{2}}`, lMid, 626, 28, 'formula', {
        a: clamp(tMean1 * 1.4),
        write: tMean1,
        glow: 8,
      });
    }
    if (tVar1 > 0.008) {
      drawCaliper(g, lX0 + 4, lX1 - 4, axL.py(0.14), P.purple, {jawH: 14, a: tVar1, t: tVar1, st: 2.8, glow: 10});
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 1) = \\frac{1}{12}}`, lMid, 694, 28, 'formula', {
        a: clamp(tVar1 * 1.4),
        write: tVar1,
        glow: 10,
      });
    }

    // =========================================================================
    // RIGHT UNIVERSE: Y = 2 (X in (1, 2]) -> lifts 2/3 -> 1 (Exact 260x260 Square!)
    // =========================================================================
    const aR = clamp(intro * 0.45 + tCond2 * 0.55);
    const rX1 = axR.px(1);
    const rX2 = axR.px(2);
    const rMid = axR.px(1.5);

    g.line([axR.x0, axR.y0, axR.x1 + 16, axR.y0], P.gloss, 2.3, aR * 0.9, true, true);
    g.line([rX1, axR.y0, rX1, axR.y1 - 12], P.gloss, 2.3, aR * 0.9, true, true);
    g.tex(`1`, rX1, axR.y0 + 28, 22, 'formula', {color: P.gloss, a: aR * 0.9});
    g.tex(`2`, rX2, axR.y0 + 28, 22, 'formula', {color: P.gloss, a: aR * 0.9});
    g.tex(`x`, axR.x1 + 34, axR.y0, 23, 'formula', {color: P.gold, a: aR * 0.9});

    for (const [yv, lbl] of [
      [2 / 3, '\\frac{2}{3}'],
      [1, '1'],
    ] as const) {
      const sy = axR.py(yv);
      g.line([rX1 - 6, sy, rX1 + 5, sy], P.gloss, 1.8, aR * 0.85);
      g.tex(lbl, rX1 - 30, sy, 21, 'formula', {color: P.gloss, a: aR * 0.88});
    }

    if (tCond2 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Universe } Y = 2} \\quad (X \\in (1, 2])`,
        rMid,
        148,
        29,
        'formula',
        {color: P.white, a: clamp(tCond2 * 1.4), write: tCond2, glow: 10},
      );
    }

    const hR = mix(2 / 3, 1, ease(tLift2));
    if (tLift2 > 0.02) {
      drawPdfSlab(g, axR, 1, 2, 2 / 3, P.gold, {a: ease(tLift2) * 0.36, st: 1.8, dashed: true, strokeOnly: true, glow: 0, main: false});
      const aArr2 = ease(tLift2);
      g.line([rX2 + 26, axR.py(2 / 3), rX2 + 26, mix(axR.py(2 / 3), axR.py(1), aArr2)], P.gold, 2.4, aArr2 * 0.9, true, false, false, 8);
      g.tex(`\\textcolor{${P.gold}}{\\times\\tfrac{3}{2}}`, rX2 + 64, axR.py(5 / 6), 23, 'formula', {a: aArr2, glow: 8});
    }
    drawPdfSlab(g, axR, 1, 2, hR, P.gold, {fillAlpha: 0.24, a: aR, st: 3.6, glow: 10});

    if (tLift2 > 0.35) {
      const aU2 = ease((tLift2 - 0.35) / 0.65);
      g.tex(`\\textcolor{${P.gold}}{\\mathrm{Unif}[1, 2]}`, rMid, axR.py(0.84), 28, 'formula', {a: aU2, glow: 10});
      g.tex(`\\text{Area} = 1`, rMid, axR.py(0.45), 22, 'formula', {color: P.white, a: aU2 * 0.88});
    }

    // Right Moments: Mean 3/2 (fulcrum) & Variance (? -> 1/12 via phaseSwap!)
    if (tMean2 > 0.008) {
      const aM2 = ease(tMean2);
      g.line([rMid, axR.y0, rMid, axR.py(1)], P.green, 2.0, aM2 * 0.72, false, false, true);
      drawFulcrum(g, rMid, axR.y0, 16, P.green, {a: aM2, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{3}{2}}`, rMid, axR.y0 + 40, 22, 'formula', {a: aM2, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = 2] = \\frac{3}{2}}`, rMid, 626, 28, 'formula', {
        a: clamp(tMean2 * 1.4),
        write: tMean2,
        glow: 8,
      });
    }
    if (tVar2Q > 0.008) {
      drawCaliper(g, rX1 + 4, rX2 - 4, axR.py(0.14), P.purple, {jawH: 14, a: tVar2Q, t: tVar2Q, st: 2.8, glow: 10});
      if (qOut > 0.005) {
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 2) = \\; ?}`, rMid, 694, 28, 'formula', {
          a: clamp(tVar2Q * 1.4) * qOut,
          write: tVar2Q,
          glow: 10,
        });
      }
    }
    if (ansIn > 0.005) {
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 2) = \\frac{1}{12}}`, rMid, 694, 28, 'formula', {
        a: ansIn,
        glow: 12,
      });
    }

    // Shift-Invariance Bridge & Twin Length = 1 Braces (SEG 10)
    if (tShiftBrace > 0.008) {
      const aSh = ease(tShiftBrace);
      drawCalloutArc(g, [lX1 + 104, 344], [rX1 - 86, 344], {
        bend: -0.18,
        color: P.purple,
        st: 2.8,
        a: aSh * 0.92,
        t: aSh,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.purple}}{\\text{Shift } +1}`, 960, 246, 23, 'formula', {a: aSh, glow: 8});
      safeText(g, 'Variance Invariant', 960, 326, 20, 'gloss', {color: P.gloss, a: aSh * 0.9});

      // Twin top width braces confirming exact length L = 1 on BOTH squares
      drawBrace(g, lX0 + 4, lX1 - 4, axL.py(1) - 10, {dir: 'up', depth: 12, color: P.purple, st: 2.0, a: aSh});
      g.tex(`\\textcolor{${P.purple}}{L = 1}`, lMid, axL.py(1) - 38, 22, 'formula', {a: aSh, glow: 6});
      drawBrace(g, rX1 + 4, rX2 - 4, axR.py(1) - 10, {dir: 'up', depth: 12, color: P.purple, st: 2.0, a: aSh});
      g.tex(`\\textcolor{${P.purple}}{L = 1}`, rMid, axR.py(1) - 38, 22, 'formula', {a: aSh, glow: 6});
    }

    // Bottom Velvet-Ruled Uniform Variance Recall Strip (y = 758..846 << 885, SEG 11)
    if (tFormula > 0.008) {
      const aF = ease(tFormula);
      drawPolyBand(g, 330, 760, 1590, 844, {fill: P.purple, fillAlpha: 0.12 * aF, a: aF});
      drawVelvetRule(g, 330, 1590, 758, P.purple, {a: aF * 0.9, double: true, glow: 8});
      drawVelvetRule(g, 330, 1590, 846, P.purple, {a: aF * 0.9, glow: 8});
      g.tex(
        `\\operatorname{var}\\bigl(\\mathrm{Unif}[a, b]\\bigr) = \\frac{(b - a)^2}{12} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\frac{1^2}{12} = \\frac{1}{12}} \\quad \\text{(both slabs)}`,
        960,
        802,
        30,
        'formula',
        {color: P.white, a: clamp(tFormula * 1.4), write: tFormula, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s28: Finding Overall Mean E[X] = 7/6 Without Calculus
  // frames=3641, speechFrames=3602, holdFrames=0, maxAnimFinish<=3587
  // --------------------------------------------------------------------------
  s28_piecewise_overall_mean: (g, b) => {
    const intro = b.intro(0.5);
    const tLie = onAt(b, 638, 78); // SEG 02: "Law[652] of Iterated Expectations"
    const tVal1 = onAt(b, 1057, 74); // SEG 04: "one half[1057..1070] w.p. one third[1135..1165]"
    const tVal2 = onAt(b, 1226, 74); // SEG 04: "three halves[1226..1243] w.p. two thirds[1310..1344]"
    const tTerm1 = onAt(b, 1523, 84); // SEG 06: "1/3 * 1/2 = 1/6[1685..1702]"
    const tTerm2 = onAt(b, 1751, 88); // SEG 07: "2/3 * 3/2 = 1 = 6/6[1928..1957]"
    const tFulcrum = onAt(b, 2179, 130); // SEG 08: "emerald fulcrum[2190..2215] lands at seven sixths[2314..2336]"
    const tGeomCheck = onAt(b, 2546, 92); // SEG 09-10: "right step carries twice the mass ... right of one[2718..2752]"
    const tZeroInt = onAt(b, 3126, 76); // SEG 11: "zero integral signs[3178..3221]"
    const tFeed = onAt(b, 3358, 120); // SEG 12: "7/6 feeds into between-piece variance" (finishes 3478 <= 3587)

    const [goalOut, lieIn] = phaseSwap(tLie);

    // Top Hero Header (y = 64)
    safeText(g, 'Overall Mean  ·  Zero-Integral Center of Mass', 960, 64, 33, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: Exact 1:1 Isometric Staircase Balance Beam (300 px/unit!) ----
    // x=0 -> 190, x=1/2 -> 340, x=1 -> 490, x=7/6 -> 540, x=3/2 -> 640, x=2 -> 790
    const ax = createStaircaseAxes(580);
    const sx0 = ax.px(0);
    const sxHalf = ax.px(0.5);
    const sx1 = ax.px(1);
    const sx76 = ax.px(7 / 6);
    const sx32 = ax.px(1.5);
    const sx2 = ax.px(2);

    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.4, intro * 0.9, true, true);
    g.line([sx0, ax.y0, sx0, ax.y1 - 12], P.gloss, 2.4, intro * 0.9, true, true);
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 25, 'formula', {a: intro * 0.94});
    g.tex(`f_X(x)`, sx0 + 4, ax.y1 - 36, 24, 'formula', {color: P.white, a: intro * 0.94});

    for (const [xv, lbl] of [
      [0, '0'],
      [1, '1'],
      [2, '2'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 6, sx, ax.y0 + 7], P.gloss, 2.0, intro * 0.88);
      g.tex(lbl, sx, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    }
    for (const [yv, lbl] of [
      [1 / 3, '\\frac{1}{3}'],
      [2 / 3, '\\frac{2}{3}'],
    ] as const) {
      const sy = ax.py(yv);
      g.line([sx0 - 7, sy, sx0 + 5, sy], P.gloss, 1.9, intro * 0.86);
      g.tex(lbl, sx0 - 30, sy, 21, 'formula', {color: P.gloss, a: intro * 0.88});
    }

    // Exact 2:1 Staircase Slabs
    drawPdfSlab(g, ax, 0, 1, 1 / 3, P.cyan, {fillAlpha: 0.22, a: intro, st: 3.2, glow: 8});
    drawPdfSlab(g, ax, 1, 2, 2 / 3, P.gold, {fillAlpha: 0.22, a: intro, st: 3.2, glow: 8});

    // Conditional-mean point masses sitting at x = 1/2 (mass 1/3) and x = 3/2 (mass 2/3)
    if (tVal1 > 0.008) {
      const a1 = ease(tVal1);
      g.line([sxHalf, ax.y0, sxHalf, ax.py(1 / 3)], P.cyan, 2.2, a1 * 0.8, false, false, true);
      drawGlowDot(g, sxHalf, ax.y0, 8.5 * a1, P.cyan, {a: a1, glow: 12, main: true});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, sxHalf, ax.py(1 / 3) - 34, 26, 'formula', {a: a1, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{w = \\tfrac{1}{3}}`, sxHalf - 72, ax.py(1 / 6), 22, 'formula', {a: a1});
    }
    if (tVal2 > 0.008) {
      const a2 = ease(tVal2);
      g.line([sx32, ax.y0, sx32, ax.py(2 / 3)], P.gold, 2.2, a2 * 0.8, false, false, true);
      drawGlowDot(g, sx32, ax.y0, 12.0 * a2, P.gold, {a: a2, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{3}{2}}`, sx32, ax.py(2 / 3) - 34, 26, 'formula', {a: a2, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{w = \\tfrac{2}{3}}`, sx32 + 76, ax.py(1 / 3), 24, 'formula', {a: a2});
    }

    // Emerald Fulcrum sliding cleanly from x = 1 (490) to exact x = 7/6 (540)!
    if (tFulcrum > 0.008) {
      const uF = ease(tFulcrum);
      const curFx = mix(sx1, sx76, uF);
      g.line([curFx, ax.y0, curFx, ax.py(0.92)], P.green, 2.6, tFulcrum * 0.88, false, true, true, 10);
      drawFulcrum(g, curFx, ax.y0 + 2, 20, P.green, {a: tFulcrum, glow: 14});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{7}{6} \\approx 1.167}`, curFx + 28, ax.py(0.96), 27, 'formula', {
        a: ease(tFulcrum),
        glow: 12,
      });
      if (tFeed > 0.008) {
        drawRing(g, curFx, ax.y0, 14 + 10 * ease(tFeed), P.green, {st: 2.2, a: ease(tFeed) * 0.78, glow: 12});
      }
    }

    // Geometric 2:1 Lever-Arm Balance Verification below beam (SEG 09-10)
    if (tGeomCheck > 0.008) {
      const aGC = ease(tGeomCheck);
      // Left arm: 1/2 to 7/6 = 2/3 (200px)
      drawBrace(g, sxHalf + 4, sx76 - 4, ax.y0 + 62, {dir: 'down', depth: 14, color: P.cyan, st: 2.2, a: aGC, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{\\text{arm } \\tfrac{2}{3}}`, (sxHalf + sx76) * 0.5, ax.y0 + 108, 22, 'formula', {a: aGC});
      // Right arm: 7/6 to 3/2 = 1/3 (100px)
      drawBrace(g, sx76 + 4, sx32 - 4, ax.y0 + 62, {dir: 'down', depth: 14, color: P.gold, st: 2.2, a: aGC, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{\\text{arm } \\tfrac{1}{3}}`, (sx76 + sx32) * 0.5, ax.y0 + 108, 22, 'formula', {a: aGC});

      g.tex(
        `\\textcolor{${P.cyan}}{\\tfrac{1}{3}} \\cdot \\tfrac{2}{3} = \\textcolor{${P.gold}}{\\tfrac{2}{3}} \\cdot \\tfrac{1}{3} \\quad (\\text{2:1 mass pulls right of } 1)`,
        (sx0 + sx2) * 0.5 + 14,
        782,
        22,
        'formula',
        {color: P.gloss, a: aGC},
      );
    }

    // Center divider
    g.line([956, 138, 956, 845], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT ANALYTICAL COLUMN (x in [992..1860], rCx = 1426) ----
    const rCx = 1426;

    // Row 1 (y = 186): Goal -> Law of Iterated Expectations (phaseSwap!)
    if (intro > 0.005 && goalOut > 0.005) {
      g.tex(`\\text{Overall Mean: }\\; \\textcolor{${P.green}}{\\mathbb{E}[X]} = \\; ?`, rCx, 186, 34, 'formula', {
        color: P.white,
        a: intro * goalOut,
        glow: 10,
      });
    }
    if (lieIn > 0.005) {
      safeText(g, 'Law of Iterated Expectations', rCx, 148, 23, 'anchor', {
        color: P.green,
        a: lieIn,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X]} = \\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr]`, rCx, 206, 35, 'formula', {
        color: P.white,
        a: lieIn,
        glow: 10,
      });
    }

    // Row 2 (y = 286): Two Values of E[X | Y]
    if (tVal1 > 0.008) {
      drawVelvetRule(g, 1030, 1822, 250, P.axis, {a: ease(tVal1) * 0.42, glow: 0});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{2}} \\;\\text{ w.p. }\\; \\textcolor{${P.cyan}}{\\tfrac{1}{3}}`, 1226, 294, 27, 'formula', {
        color: P.gloss,
        a: ease(tVal1),
        glow: 6,
      });
    }
    if (tVal2 > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{3}{2}} \\;\\text{ w.p. }\\; \\textcolor{${P.gold}}{\\tfrac{2}{3}}`, 1626, 294, 27, 'formula', {
        color: P.gloss,
        a: ease(tVal2),
        glow: 6,
      });
    }

    // Row 3 (y = 382 & y = 456): Clean Step-by-Step Weighted Average
    if (tTerm1 > 0.008) {
      drawVelvetRule(g, 1030, 1822, 336, P.axis, {a: ease(tTerm1) * 0.42, glow: 0});
      g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{3} \\cdot \\frac{1}{2} = \\frac{1}{6}}`, 1216, 396, 30, 'formula', {
        a: clamp(tTerm1 * 1.4),
        write: tTerm1,
        glow: 8,
      });
    }
    if (tTerm2 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\frac{2}{3} \\cdot \\frac{3}{2} = 1 = \\frac{6}{6}}`,
        1610,
        396,
        30,
        'formula',
        {a: clamp(tTerm2 * 1.4), write: tTerm2, glow: 8},
      );
    }

    // Row 4 (y = 516..622): Hero Locked Mean E[X] = 7/6 inside Velvet Double Rules
    if (tFulcrum > 0.008) {
      const aH = ease(tFulcrum);
      drawPolyBand(g, 1020, 494, 1832, 608, {fill: P.green, fillAlpha: 0.12 * aH, a: aH});
      drawVelvetRule(g, 1020, 1832, 492, P.green, {a: aH * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1020, 1832, 610, P.green, {a: aH * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[X]} = \\textcolor{${P.cyan}}{\\frac{1}{6}} + \\textcolor{${P.gold}}{\\frac{6}{6}} = \\textcolor{${P.green}}{\\frac{7}{6}}`,
        rCx,
        552,
        38,
        'formula',
        {color: P.white, a: clamp(tFulcrum * 1.4), write: tFulcrum, glow: 12},
      );
    }

    // Row 5 (y = 682): Zero-Integral Confirmation Badge (SEG 11)
    if (tZeroInt > 0.008) {
      const aZ = ease(tZeroInt);
      drawCheckMark(g, 1188, 686, 16, P.green, {st: 2.8, a: aZ, glow: 10});
      safeText(g, 'Exact Center of Mass  ·  Zero Integrals', rCx + 24, 686, 24, 'anchor', {
        color: P.white,
        a: aZ,
        weight: 700,
      });
    }

    // Row 6 (y = 776): Feedforward Preview to Between-Piece Variance (SEG 12)
    if (tFeed > 0.008) {
      const aFd = ease(tFeed);
      drawVelvetRule(g, 1080, 1772, 736, P.axis, {a: aFd * 0.42, glow: 0});
      g.tex(
        `\\textcolor{${P.green}}{\\frac{7}{6}} \\;\\longrightarrow\\; \\operatorname{var}\\bigl(\\mathbb{E}[X \\mid Y]\\bigr)`,
        rCx,
        786,
        30,
        'formula',
        {color: P.white, a: clamp(tFeed * 1.4), write: tFeed, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s29: Between-Piece Variance: var(E[X | Y]) = 2/9
  // frames=4019, speechFrames=3980, holdFrames=0, maxAnimFinish<=3965
  // --------------------------------------------------------------------------
  s29_piecewise_var_of_cond_exp: (g, b) => {
    const intro = b.intro(0.5);
    const tStem1 = onAt(b, 475, 72); // SEG 02: "1/2 w.p. 1/3"
    const tStem2 = onAt(b, 641, 72); // SEG 02: "3/2 w.p. 2/3"
    const tMeanLock = onAt(b, 893, 76); // SEG 03: "mean is E[X] locked at 7/6[1014..1034]"
    const tDevSetup = onAt(b, 1120, 74); // SEG 04: "Measure both deviations[1141] from 7/6"
    const tDev1 = onAt(b, 1362, 86); // SEG 05: "1/2 - 7/6 = 3/6 - 7/6 = -2/3[1679..1720]"
    const tSq1 = onAt(b, 1852, 88); // SEG 06: "(-2/3)^2 = 4/9 * 1/3 = 4/27[2058..2107]"
    const tDev2 = onAt(b, 2222, 86); // SEG 07: "3/2 - 7/6 = 9/6 - 7/6 = +1/3[2543..2578]"
    const tSq2 = onAt(b, 2687, 88); // SEG 08: "(1/3)^2 = 1/9 * 2/3 = 2/27[2855..2898]"
    const tSum27 = onAt(b, 2974, 84); // SEG 09: "4/27 + 2/27 = 6/27[3143..3185]"
    const tReduce = onAt(b, 3395, 86); // SEG 10: "Reducing by three locks var(E[X|Y]) = 2/9[3481..3499]"
    const tGapSpan = onAt(b, 3784, 110); // SEG 11: "two uniform steps centered one unit apart" (finishes 3894 <= 3965)

    const [sumOut, redIn] = phaseSwap(tReduce);

    // Top Hero Header (y = 64)
    g.tex(
      `\\text{Between-Piece Variance: }\\; \\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[X \\mid Y]\\bigr)}`,
      960,
      64,
      34,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // ---- LEFT STAGE: Two-Stem Discrete RV E[X | Y] + Squared Deviation Area Geometry ----
    // Same exact 300 px/unit horizontal scale! x=0->190, x=1/2->340, x=1->490, x=7/6->540, x=3/2->640, x=2->790
    const ax = createStaircaseAxes(540);
    const sx0 = ax.px(0);
    const sxHalf = ax.px(0.5);
    const sx76 = ax.px(7 / 6);
    const sx32 = ax.px(1.5);
    const sx2 = ax.px(2);

    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.3, intro * 0.9, true, true);
    g.line([sx0, ax.y0, sx0, ax.y1 + 20], P.gloss, 2.3, intro * 0.85, true, false);
    g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}`, sx0 + 36, ax.y1 - 8, 22, 'formula', {a: intro * 0.9});

    for (const [xv, lbl] of [
      [0, '0'],
      [1, '1'],
      [2, '2'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, intro * 0.78);
      g.tex(lbl, sx, ax.y0 + 26, 20, 'formula', {color: P.gloss, a: intro * 0.82});
    }

    // Ghosted original staircase silhouette for instant spatial continuity!
    drawPdfSlab(g, ax, 0, 1, 1 / 3, P.cyan, {a: intro * 0.24, st: 1.4, dashed: true, strokeOnly: true, glow: 0, main: false});
    drawPdfSlab(g, ax, 1, 2, 2 / 3, P.gold, {a: intro * 0.24, st: 1.4, dashed: true, strokeOnly: true, glow: 0, main: false});

    // Two crisp discrete probability stems at 1/2 (height 1/3) and 3/2 (height 2/3)
    if (tStem1 > 0.008) {
      const u1 = ease(tStem1);
      const yTop1 = ax.py((1 / 3) * u1);
      g.line([sxHalf, ax.y0, sxHalf, yTop1], P.cyan, 6.0, u1, false, true, false, 12);
      drawGlowDot(g, sxHalf, yTop1, 7.2, P.cyan, {a: u1, glow: 14, main: true});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, sxHalf, ax.y0 + 30, 23, 'formula', {a: u1, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{p = \\tfrac{1}{3}}`, sxHalf - 62, ax.py(1 / 3) - 6, 21, 'formula', {a: u1});
    }
    if (tStem2 > 0.008) {
      const u2 = ease(tStem2);
      const yTop2 = ax.py((2 / 3) * u2);
      g.line([sx32, ax.y0, sx32, yTop2], P.gold, 6.0, u2, false, true, false, 12);
      drawGlowDot(g, sx32, yTop2, 7.2, P.gold, {a: u2, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{3}{2}}`, sx32, ax.y0 + 30, 23, 'formula', {a: u2, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{p = \\tfrac{2}{3}}`, sx32 + 64, ax.py(2 / 3) - 6, 21, 'formula', {a: u2});
    }

    // Locked emerald mean fulcrum at x = 7/6
    if (tMeanLock > 0.008) {
      const aM = ease(tMeanLock);
      g.line([sx76, ax.y0, sx76, ax.py(0.84)], P.green, 2.4, aM * 0.85, false, true, true, 10);
      drawFulcrum(g, sx76, ax.y0 + 2, 16, P.green, {a: aM, glow: 12});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{7}{6}}`, sx76, ax.py(0.90), 25, 'formula', {a: aM, glow: 10});
    }

    // Signed deviation braces from 7/6 to 1/2 (-2/3) and 3/2 (+1/3)
    if (tDev1 > 0.008) {
      const aD1 = ease(tDev1);
      const yB1 = ax.py(0.46);
      g.line([sx76, yB1, mix(sx76, sxHalf, aD1), yB1], P.cyan, 3.0, aD1, true, true, false, 10);
      g.tex(`\\textcolor{${P.cyan}}{-\\tfrac{2}{3}}`, (sxHalf + sx76) * 0.5, yB1 - 28, 25, 'formula', {a: aD1, glow: 10});
    }
    if (tDev2 > 0.008) {
      const aD2 = ease(tDev2);
      const yB2 = ax.py(0.72);
      g.line([sx76, yB2, mix(sx76, sx32, aD2), yB2], P.gold, 3.0, aD2, true, true, false, 10);
      g.tex(`\\textcolor{${P.gold}}{+\\tfrac{1}{3}}`, (sx76 + sx32) * 0.5, yB2 - 28, 25, 'formula', {a: aD2, glow: 10});
    }

    // Geometric Squared-Deviation Area Squares below axis (y = 636..796, EXACT 2:1 side = 4:1 area ratio!)
    // Left square: side 132px (representing |-2/3| = 2/3, area = 4/9)
    // Right square: side 66px (representing |+1/3| = 1/3, area = 1/9 — exact 1/4 area!)
    if (tSq1 > 0.008) {
      const aS1 = ease(tSq1);
      const side1 = 132 * aS1;
      const qx0 = sxHalf - side1 * 0.5;
      const qy0 = 640;
      g.poly(
        [
          [qx0, qy0],
          [qx0 + side1, qy0],
          [qx0 + side1, qy0 + side1],
          [qx0, qy0 + side1],
        ],
        {fill: P.cyan, fillAlpha: 0.22 * aS1, line: P.cyan, st: 2.6, a: aS1, glow: 10, main: true},
      );
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{4}{9}}`, sxHalf, qy0 + side1 * 0.5, 28, 'formula', {a: aS1, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{3}\\cdot\\tfrac{4}{9} = \\tfrac{4}{27}}`, sxHalf, 808, 23, 'formula', {a: aS1, glow: 8});
    }
    if (tSq2 > 0.008) {
      const aS2 = ease(tSq2);
      const side2 = 66 * aS2;
      const qx0 = sx32 - side2 * 0.5;
      const qy0 = 673;
      g.poly(
        [
          [qx0, qy0],
          [qx0 + side2, qy0],
          [qx0 + side2, qy0 + side2],
          [qx0, qy0 + side2],
        ],
        {fill: P.gold, fillAlpha: 0.26 * aS2, line: P.gold, st: 2.6, a: aS2, glow: 10, main: true},
      );
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{1}{9}}`, sx32, qy0 + side2 * 0.5, 23, 'formula', {a: aS2, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{2}{3}\\cdot\\tfrac{1}{9} = \\tfrac{2}{27}}`, sx32, 808, 23, 'formula', {a: aS2, glow: 8});
    }

    // Center-to-Center 1-Unit Separation Brace above stems (SEG 11)
    if (tGapSpan > 0.008) {
      const aGap = ease(tGapSpan);
      drawBrace(g, sxHalf, sx32, 168, {dir: 'up', depth: 14, color: P.green, st: 2.2, a: aGap, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\text{Step centers } 1 \\text{ unit apart}}`, (sxHalf + sx32) * 0.5, 134, 22, 'formula', {
        a: aGap,
        glow: 8,
      });
    }

    // Vertical divider
    g.line([956, 138, 956, 845], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT ALGEBRAIC CASCADE (x in [992..1864], rCx = 1428) ----
    const rCx = 1428;

    // Row 1 (y = 166): Mean Reference
    if (tMeanLock > 0.008) {
      g.tex(
        `\\text{Mean of } \\mathbb{E}[X \\mid Y] \\;=\\; \\mathbb{E}[X] \\;=\\; \\textcolor{${P.green}}{\\frac{7}{6}}`,
        rCx,
        166,
        28,
        'formula',
        {color: P.white, a: clamp(tMeanLock * 1.4), write: tMeanLock, glow: 8},
      );
    }

    // Row 2 (y = 250): Variance Sum Setup
    if (tDevSetup > 0.008) {
      drawVelvetRule(g, 1020, 1836, 208, P.axis, {a: ease(tDevSetup) * 0.42, glow: 0});
      g.tex(
        `\\operatorname{var}(\\mathbb{E}[X \\mid Y]) = \\textcolor{${P.cyan}}{\\frac{1}{3}\\!\\left(\\frac{1}{2} - \\frac{7}{6}\\right)^2} + \\textcolor{${P.gold}}{\\frac{2}{3}\\!\\left(\\frac{3}{2} - \\frac{7}{6}\\right)^2}`,
        rCx,
        258,
        26,
        'formula',
        {color: P.white, a: clamp(tDevSetup * 1.4), write: tDevSetup, glow: 8},
      );
    }

    // Row 3 & 4 (y = 350 & y = 414): First Deviation & Contribution (4/27)
    if (tDev1 > 0.008) {
      drawVelvetRule(g, 1020, 1836, 306, P.axis, {a: ease(tDev1) * 0.38, glow: 0});
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{1}{2} - \\frac{7}{6}} = \\frac{3}{6} - \\frac{7}{6} = \\textcolor{${P.cyan}}{-\\frac{2}{3}}`,
        rCx,
        352,
        26,
        'formula',
        {color: P.gloss, a: clamp(tDev1 * 1.4), write: tDev1, glow: 6},
      );
    }
    if (tSq1 > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{1}{3}\\!\\left(-\\frac{2}{3}\\right)^2 = \\frac{1}{3}\\cdot\\frac{4}{9} = \\frac{4}{27}}`,
        rCx,
        420,
        27,
        'formula',
        {a: clamp(tSq1 * 1.4), write: tSq1, glow: 8},
      );
    }

    // Row 5 & 6 (y = 508 & y = 576): Second Deviation & Contribution (2/27)
    if (tDev2 > 0.008) {
      drawVelvetRule(g, 1020, 1836, 464, P.axis, {a: ease(tDev2) * 0.38, glow: 0});
      g.tex(
        `\\textcolor{${P.gold}}{\\frac{3}{2} - \\frac{7}{6}} = \\frac{9}{6} - \\frac{7}{6} = \\textcolor{${P.gold}}{+\\frac{1}{3}}`,
        rCx,
        510,
        26,
        'formula',
        {color: P.gloss, a: clamp(tDev2 * 1.4), write: tDev2, glow: 6},
      );
    }
    if (tSq2 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\frac{2}{3}\\!\\left(\\frac{1}{3}\\right)^2 = \\frac{2}{3}\\cdot\\frac{1}{9} = \\frac{2}{27}}`,
        rCx,
        578,
        27,
        'formula',
        {a: clamp(tSq2 * 1.4), write: tSq2, glow: 8},
      );
    }

    // Row 7 (y = 696): Sum 6/27 -> Reduced Lock 2/9 (phaseSwap!)
    if (tSum27 > 0.008 && sumOut > 0.005) {
      drawVelvetRule(g, 1020, 1836, 626, P.green, {a: ease(tSum27) * sumOut * 0.85, glow: 6});
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{4}{27}} + \\textcolor{${P.gold}}{\\frac{2}{27}} = \\textcolor{${P.green}}{\\frac{6}{27}}`,
        rCx,
        696,
        35,
        'formula',
        {color: P.white, a: clamp(tSum27 * 1.4) * sumOut, write: tSum27, glow: 10},
      );
    }
    if (redIn > 0.005) {
      drawPolyBand(g, 1020, 642, 1836, 750, {fill: P.green, fillAlpha: 0.12 * redIn, a: redIn});
      drawVelvetRule(g, 1020, 1836, 640, P.green, {a: redIn * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1020, 1836, 752, P.green, {a: redIn * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} = \\frac{6}{27} = \\textcolor{${P.green}}{\\frac{2}{9}}`,
        rCx,
        696,
        35,
        'formula',
        {color: P.white, a: redIn, glow: 12},
      );
    }
    if (tGapSpan > 0.008) {
      safeText(g, 'Between-Step Center Separation Spread', rCx, 804, 22, 'anchor', {
        color: P.green,
        a: ease(tGapSpan),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s30: QUESTION HOLD #3 — Expected Value of a Constant Conditional Variance
  // kind="question", frames=3349, speechFrames=3349, holdFrames=180
  // - STRICTLY frozen via bLock at freezeF = row.frames - 15 (3334) -> 0 moving px!
  // - Timer zone (860..1060, 760..895) & subtitle zone (y>=885) 100% SPOTLESS #000000!
  // - Uniform P.gold option rings, 100% neutral & unbiased (ZERO spoilers!)
  // - NEVER draws custom countdown arc!
  // --------------------------------------------------------------------------
  s30_constant_cond_var_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3334: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tLocked = onAt(bLock, 336, 76); // SEG 02: "locked[336] var(E[X|Y]) at 2/9[506..527]"
    const tCompanion = onAt(bLock, 614, 78); // SEG 03: "companion[623] term E[var(X|Y)][718..824]"
    const tSquares = onAt(bLock, 950, 96); // SEG 04: "two unit uniform squares[986..1034] glowing side by side"
    const tY1Info = onAt(bLock, 1205, 84); // SEG 05: "Y=1 w.p. 1/3 -> var(X|Y=1) = 1/12[1571..1585]"
    const tY2Info = onAt(bLock, 1657, 84); // SEG 06: "Y=2 w.p. 2/3 -> var(X|Y=2) = 1/12[2002..2020]"
    const tSameVal = onAt(bLock, 2182, 80); // SEG 07: "identical[2252] value in every possible outcome"
    const tSumOne = onAt(bLock, 2551, 80); // SEG 08: "unequal weights still sum to exact probability one[2788]"
    const tPrompt = onAt(bLock, 2878, 66); // SEG 09: "Any guesses[2892] for E[var(X|Y)]"
    const tOptA = onAt(bLock, 3121, 52); // SEG 09: "one[3131] twelfth[3148]" (finishes 3173 << 3334)
    const tOptB = onAt(bLock, 3199, 52); // SEG 09: "one[3199] sixth[3211]" (finishes 3251 << 3334)
    const tOptC = onAt(bLock, 3270, 56); // SEG 09: "or[3270] five thirty sixths[3281..3319]" (finishes 3326 < 3334!)

    const [hdrOut, promptIn] = phaseSwap(tPrompt);

    // Top Hero Question Header (y = 62)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Classroom Check  ·  Conditional Variance', 960, 62, 34, 'anchor', {
        color: P.gold,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (promptIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Expected Value?', 960, 62, 34, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // ---- UPPER EQUATION BAR (y = 148) ----
    if (tLocked > 0.008) {
      drawCheckMark(g, 336, 148, 17, P.green, {st: 2.8, a: tLocked, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y]) = \\frac{2}{9}}`, 540, 148, 34, 'formula', {
        a: clamp(tLocked * 1.4),
        write: tLocked,
        glow: 10,
      });
    }
    if (tCompanion > 0.008) {
      g.line([836, 148, 1084, 148], P.axis, 1.8, tCompanion * 0.65, false, false, true);
      g.tex(
        `\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr] \\;=\\; \\textcolor{${P.gold}}{?}`,
        1410,
        148,
        36,
        'formula',
        {color: P.white, a: clamp(tCompanion * 1.4), write: tCompanion, glow: 10},
      );
    }

    // ---- CENTER GEOMETRIC STAGE: TWIN EXACT 1:1 UNIT UNIFORM SQUARES (y = 224..558 << 760!) ----
    const sqSize = 236; // Exact 236 x 236 isometric squares!
    const sqTop = 278;
    const sqBot = sqTop + sqSize; // 514
    const lX0 = 330;
    const lX1 = lX0 + sqSize; // 566
    const lCx = (lX0 + lX1) * 0.5; // 448
    const rX0 = 1354;
    const rX1 = rX0 + sqSize; // 1590
    const rCx = (rX0 + rX1) * 0.5; // 1472

    if (tSquares > 0.008) {
      const uS = ease(tSquares);
      const curH = sqSize * uS;
      const curTop = sqBot - curH;

      // Left Unit Square [0, 1] (Cyan)
      g.line([lX0 - 34, sqBot, lX1 + 42, sqBot], P.gloss, 2.2, uS * 0.88, true, false);
      g.poly(
        [
          [lX0, sqBot],
          [lX0, curTop],
          [lX1, curTop],
          [lX1, sqBot],
        ],
        {fill: P.cyan, fillAlpha: 0.22 * uS, a: uS, st: 0, main: true},
      );
      g.path(
        [
          [lX0, sqBot],
          [lX0, curTop],
          [lX1, curTop],
          [lX1, sqBot],
        ],
        P.cyan,
        3.6,
        uS * 0.96,
        true,
        false,
        12,
      );
      g.tex(`0`, lX0, sqBot + 26, 21, 'formula', {color: P.gloss, a: uS * 0.9});
      g.tex(`1`, lX1, sqBot + 26, 21, 'formula', {color: P.gloss, a: uS * 0.9});

      // Right Unit Square (1, 2] (Gold)
      g.line([rX0 - 34, sqBot, rX1 + 42, sqBot], P.gloss, 2.2, uS * 0.88, true, false);
      g.poly(
        [
          [rX0, sqBot],
          [rX0, curTop],
          [rX1, curTop],
          [rX1, sqBot],
        ],
        {fill: P.gold, fillAlpha: 0.22 * uS, a: uS, st: 0, main: true},
      );
      g.path(
        [
          [rX0, sqBot],
          [rX0, curTop],
          [rX1, curTop],
          [rX1, sqBot],
        ],
        P.gold,
        3.6,
        uS * 0.96,
        true,
        false,
        12,
      );
      g.tex(`1`, rX0, sqBot + 26, 21, 'formula', {color: P.gloss, a: uS * 0.9});
      g.tex(`2`, rX1, sqBot + 26, 21, 'formula', {color: P.gloss, a: uS * 0.9});
    }

    // Left Square Data (SEG 05): Y = 1, P(Y = 1) = 1/3, var(X | Y = 1) = 1/12
    if (tY1Info > 0.008) {
      const a1 = ease(tY1Info);
      g.tex(`\\textcolor{${P.cyan}}{Y = 1} \\quad \\bigl(P(Y=1) = \\tfrac{1}{3}\\bigr)`, lCx, 236, 24, 'formula', {
        color: P.white,
        a: a1,
        glow: 8,
      });
      g.tex(`\\operatorname{var}(X \\mid Y = 1)`, lCx, 362, 23, 'formula', {color: P.white, a: a1 * 0.92});
      g.tex(`\\textcolor{${P.purple}}{\\frac{1}{12}}`, lCx, 434, 42, 'formula', {a: a1, glow: 12});
    }

    // Right Square Data (SEG 06): Y = 2, P(Y = 2) = 2/3, var(X | Y = 2) = 1/12
    if (tY2Info > 0.008) {
      const a2 = ease(tY2Info);
      g.tex(`\\textcolor{${P.gold}}{Y = 2} \\quad \\bigl(P(Y=2) = \\tfrac{2}{3}\\bigr)`, rCx, 236, 24, 'formula', {
        color: P.white,
        a: a2,
        glow: 8,
      });
      g.tex(`\\operatorname{var}(X \\mid Y = 2)`, rCx, 362, 23, 'formula', {color: P.white, a: a2 * 0.92});
      g.tex(`\\textcolor{${P.purple}}{\\frac{1}{12}}`, rCx, 434, 42, 'formula', {a: a2, glow: 12});
    }

    // Center Neutral Reasoning Cue between the two squares (x = 960, y = 340..470)
    if (tSameVal > 0.008) {
      const aSV = ease(tSameVal);
      safeText(g, 'Same Value in Every Outcome', 960, 356, 23, 'anchor', {
        color: P.white,
        a: aSV * 0.94,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.purple}}{\\tfrac{1}{12}} \\;\\;\\text{vs.}\\;\\; \\textcolor{${P.purple}}{\\tfrac{1}{12}}`,
        960,
        406,
        28,
        'formula',
        {color: P.gloss, a: aSV},
      );
    }
    if (tSumOne > 0.008) {
      const aS1 = ease(tSumOne);
      drawVelvetRule(g, 742, 1178, 444, P.axis, {a: aS1 * 0.48, glow: 0});
      g.tex(
        `\\text{Weights: }\\; \\textcolor{${P.cyan}}{\\frac{1}{3}} + \\textcolor{${P.gold}}{\\frac{2}{3}} = 1`,
        960,
        494,
        28,
        'formula',
        {color: P.white, a: aS1, glow: 8},
      );
    }

    // ---- THREE 100% NEUTRAL, UNIFORMLY STYLED OPTIONS WITH UNIFORM P.gold RINGS ----
    // Positioned at y = 660 (bottom <= 700 << 760 timer zone top -> spotless (860..1060, 760..895)!)
    const optY = 660;
    const drawOption = (cx: number, letter: string, fracTex: string, tOpt: number) => {
      if (tOpt <= 0.008) return;
      const aO = ease(tOpt);
      const ringX = cx - 58;
      drawRing(g, ringX, optY, 24, P.gold, {st: 2.6, a: aO, glow: 10});
      safeText(g, letter, ringX, optY, 24, 'anchor', {color: P.gold, a: aO, weight: 700});
      g.tex(fracTex, cx + 28, optY, 40, 'formula', {color: P.white, a: clamp(tOpt * 1.4), write: tOpt, glow: 8});
    };
    drawOption(440, 'A', `\\frac{1}{12}`, tOptA);
    drawOption(960, 'B', `\\frac{1}{6}`, tOptB);
    drawOption(1480, 'C', `\\frac{5}{36}`, tOptC);
  },

  // --------------------------------------------------------------------------
  // s31: Zero-Integral Triumph: 1/12 Plus 2/9 Equals 11/36
  // frames=3931, speechFrames=3892, holdFrames=0, maxAnimFinish<=3877
  // --------------------------------------------------------------------------
  s31_piecewise_total_variance_win: (g, b) => {
    const intro = b.intro(0.45);
    const tAns = onAt(b, 26, 62); // SEG 01: "simply one twelfth[38..62]"
    const tSpikeMerge = onAt(b, 461, 160); // SEG 02: "1/12 whether Y=1 or 2"
    const tDetConst = onAt(b, 703, 78); // SEG 03: "deterministic constant[703..766] RV always 1/12"
    const tCollapseEq = onAt(b, 1040, 96); // SEG 04: "1/3 * 1/12 + 2/3 * 1/12 collapses back to 1/12"
    const tPhaseAssemble = onAt(b, 1434, 72); // SEG 05: "Now assemble[1454] both terms via LTV"
    const tLtvRow = onAt(b, 1513, 84); // SEG 05: "Law of Total Variance[1571..1613]"
    const tRuler = onAt(b, 1698, 76); // SEG 06: "denominator thirty six[1740..1806]"
    const tBar3 = onAt(b, 1822, 86); // SEG 06: "one twelfth is three thirty sixths[1882..1932]"
    const tBar8 = onAt(b, 1988, 96); // SEG 06: "two ninths is eight thirty sixths[2042..2085]"
    const tLock11 = onAt(b, 2195, 88); // SEG 07: "var(X) equals eleven thirty sixths[2296..2364]"
    const tCalcCheck = onAt(b, 2500, 96); // SEG 08: "60/36 - 49/36 = 11/36[2562..2798]"
    const tMixtures = onAt(b, 3457, 130); // SEG 11: "uniform or Gaussian pieces[3601..3674]" (finishes 3587 <= 3877)

    const [p1Out, p2In] = phaseSwap(tPhaseAssemble);
    const [calcOut, mixIn] = phaseSwap(tMixtures);

    // Top Hero Header (phaseSwap between Constant-RV Collapse & Total Variance Assembly!)
    if (intro > 0.005 && p1Out > 0.005) {
      safeText(g, 'Constant Conditional Variance  ·  Collapse', 960, 62, 33, 'anchor', {
        color: P.purple,
        a: intro * p1Out,
        weight: 700,
      });
    }
    if (p2In > 0.005) {
      safeText(g, 'Zero-Integral Triumph  ·  Law of Total Variance', 960, 62, 33, 'anchor', {
        color: P.gold,
        a: p2In,
        weight: 700,
      });
    }

    // =========================================================================
    // PHASE 1 (f = 0..1466): Constant Conditional Variance Collapse to 1/12!
    // =========================================================================
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      // Top confirmation banner (y = 162)
      if (tAns > 0.008) {
        const aAn = ease(tAns) * p1Out;
        drawPolyBand(g, 520, 120, 1400, 206, {fill: P.purple, fillAlpha: 0.13 * aAn, a: aAn});
        drawVelvetRule(g, 520, 1400, 118, P.purple, {a: aAn * 0.9, double: true, glow: 10});
        drawVelvetRule(g, 520, 1400, 208, P.purple, {a: aAn * 0.9, glow: 10});
        drawCheckMark(g, 728, 163, 18, P.green, {st: 3.0, a: aAn, glow: 10});
        g.tex(
          `\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr] \\;=\\; \\textcolor{${P.purple}}{\\frac{1}{12}}`,
          996,
          163,
          38,
          'formula',
          {color: P.white, a: clamp(tAns * 1.4) * p1Out, write: tAns, glow: 12},
        );
      }

      // Left Stage: Visual Probability Spike Collapse at x = 1/12 (two weights 1/3 & 2/3 stack to height 1!)
      const axSp = createAxes2D({
        x0: 185,
        x1: 845,
        y0: 710,
        y1: 315,
        xRange: [0, 0.25],
        yRange: [0, 1.18],
      });
      g.line([axSp.x0, axSp.y0, axSp.x1 + 18, axSp.y0], P.gloss, 2.3, a1 * 0.9, true, true);
      g.line([axSp.x0, axSp.y0, axSp.x0, axSp.y1 - 14], P.gloss, 2.3, a1 * 0.9, true, true);
      g.tex(`0`, axSp.px(0), axSp.y0 + 28, 21, 'formula', {color: P.gloss, a: a1 * 0.88});
      g.tex(`\\textcolor{${P.purple}}{\\tfrac{1}{12}}`, axSp.px(1 / 12), axSp.y0 + 34, 26, 'formula', {a: a1, glow: 10});
      g.tex(`\\operatorname{var}(X \\mid Y)`, axSp.x1 - 36, axSp.y0 + 36, 21, 'formula', {color: P.gloss, a: a1 * 0.88});

      for (const [yv, lbl] of [
        [1 / 3, '\\tfrac{1}{3}'],
        [2 / 3, '\\tfrac{2}{3}'],
        [1, '1'],
      ] as const) {
        const sy = axSp.py(yv);
        g.line([axSp.x0 - 6, sy, axSp.x0 + 5, sy], P.gloss, 1.8, a1 * 0.85);
        g.tex(lbl, axSp.x0 - 28, sy, 21, 'formula', {color: P.gloss, a: a1 * 0.88});
      }

      // Smooth merge: initially two side-by-side mass bars (1/3 cyan & 2/3 gold) converge & stack to exact height 1 at 1/12!
      const uM = ease(tSpikeMerge);
      const sxVal = axSp.px(1 / 12);
      const barW = 46;
      // Cyan block (mass 1/3): slides from left offset onto center bottom [0 .. 1/3]
      const cx1 = mix(sxVal - 58, sxVal, uM);
      const y1Bot = axSp.py(0);
      const y1Top = axSp.py(1 / 3);
      drawPolyBand(g, cx1 - barW * 0.5, y1Top, cx1 + barW * 0.5, y1Bot, {
        fill: P.cyan,
        fillAlpha: 0.42 * a1,
        a: a1,
        main: true,
      });
      g.path(
        [
          [cx1 - barW * 0.5, y1Bot],
          [cx1 - barW * 0.5, y1Top],
          [cx1 + barW * 0.5, y1Top],
          [cx1 + barW * 0.5, y1Bot],
        ],
        P.cyan,
        3.0,
        a1 * 0.95,
        true,
        false,
        10,
      );

      // Gold block (mass 2/3): slides from right offset and lifts smoothly to sit directly atop cyan [1/3 .. 1]!
      const cx2 = mix(sxVal + 58, sxVal, uM);
      const y2Bot = mix(axSp.py(0), axSp.py(1 / 3), uM);
      const y2Top = mix(axSp.py(2 / 3), axSp.py(1), uM);
      drawPolyBand(g, cx2 - barW * 0.5, y2Top, cx2 + barW * 0.5, y2Bot, {
        fill: P.gold,
        fillAlpha: 0.42 * a1,
        a: a1,
        main: true,
      });
      g.path(
        [
          [cx2 - barW * 0.5, y2Bot],
          [cx2 - barW * 0.5, y2Top],
          [cx2 + barW * 0.5, y2Top],
          [cx2 + barW * 0.5, y2Bot],
        ],
        P.gold,
        3.0,
        a1 * 0.95,
        true,
        false,
        10,
      );

      // Total probability 1 crown beacon once stacked
      if (uM > 0.65) {
        const aTop = ease((uM - 0.65) / 0.35) * p1Out;
        g.line([axSp.x0, axSp.py(1), sxVal - barW * 0.5, axSp.py(1)], P.purple, 1.8, aTop * 0.72, false, false, true);
        drawGlowDot(g, sxVal, axSp.py(1), 7.5, P.purple, {a: aTop, glow: 14, main: true});
        g.tex(`\\textcolor{${P.purple}}{P\\!\\left(\\operatorname{var}(X \\mid Y) = \\tfrac{1}{12}\\right) = 1}`, sxVal + 216, axSp.py(1) + 4, 22, 'formula', {
          a: aTop,
          glow: 8,
        });
      }

      // Right Stage of Phase 1 (x in [975..1845], rCx = 1410)
      g.line([935, 255, 935, 795], P.axis, 1.3, a1 * 0.42, false, false, true);
      const rCx = 1410;

      if (tDetConst > 0.008) {
        const aD = ease(tDetConst) * p1Out;
        safeText(g, 'Deterministic Constant Random Variable', rCx, 326, 25, 'anchor', {
          color: P.purple,
          a: aD,
          weight: 700,
        });
        g.tex(`\\operatorname{var}(X \\mid Y) \\;\\equiv\\; \\textcolor{${P.purple}}{\\frac{1}{12}} \\quad \\text{for all } Y`, rCx, 404, 33, 'formula', {
          color: P.white,
          a: clamp(tDetConst * 1.4) * p1Out,
          write: tDetConst,
          glow: 10,
        });
      }
      if (tCollapseEq > 0.008) {
        const aC = ease(tCollapseEq) * p1Out;
        drawVelvetRule(g, 1005, 1815, 478, P.axis, {a: aC * 0.45, glow: 0});
        g.tex(
          `\\textcolor{${P.cyan}}{\\frac{1}{3}}\\cdot\\frac{1}{12} + \\textcolor{${P.gold}}{\\frac{2}{3}}\\cdot\\frac{1}{12}`,
          rCx,
          550,
          31,
          'formula',
          {color: P.white, a: clamp(tCollapseEq * 1.4) * p1Out, write: tCollapseEq, glow: 8},
        );
        g.tex(
          `= \\left(\\textcolor{${P.cyan}}{\\frac{1}{3}} + \\textcolor{${P.gold}}{\\frac{2}{3}}\\right)\\!\\frac{1}{12} = 1\\cdot\\frac{1}{12} = \\textcolor{${P.purple}}{\\frac{1}{12}}`,
          rCx,
          644,
          31,
          'formula',
          {color: P.white, a: aC, glow: 10},
        );
      }
    }

    // =========================================================================
    // PHASE 2 (f >= 1474): 36-Tick Common-Denominator Assembly & 11/36 Lock!
    // =========================================================================
    if (p2In > 0.005) {
      // Row 1 (y = 166): Master LTV Substitution
      if (tLtvRow > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} = \\textcolor{${P.purple}}{\\frac{1}{12}} + \\textcolor{${P.green}}{\\frac{2}{9}}`,
          960,
          166,
          34,
          'formula',
          {color: P.white, a: clamp(tLtvRow * 1.4) * p2In, write: tLtvRow, glow: 10},
        );
      }

      // Row 2 (y = 266..482): Exact 36-Tick Common-Denominator Variance Ruler (0 .. 12/36, 120 px per 1/36!)
      const rX0 = 240;
      const tickStep = 120; // exact 120 px = 1/36! 12 ticks = 1440 px (x = 240..1680)!
      const rX1 = rX0 + 12 * tickStep; // 1680
      const barTop = 342;
      const barBot = 408;

      if (tRuler > 0.008) {
        const aR = ease(tRuler) * p2In;
        g.line([rX0, barBot, rX1 + 26, barBot], P.gloss, 2.4, aR * 0.9, true, true);
        for (let k = 0; k <= 12; k++) {
          const tx = rX0 + k * tickStep;
          const isMajor = k === 0 || k === 3 || k === 11 || k === 12;
          g.line([tx, barBot - (isMajor ? 10 : 6), tx, barBot + (isMajor ? 10 : 6)], isMajor ? P.white : P.gloss, isMajor ? 2.2 : 1.5, aR * (isMajor ? 0.92 : 0.65));
          if (k === 0 || k === 3 || k === 6 || k === 9 || k === 11 || k === 12) {
            const lbl = k === 0 ? '0' : `\\tfrac{${k}}{36}`;
            const col = k === 3 ? P.purple : k === 11 ? P.gold : P.gloss;
            g.tex(`\\textcolor{${col}}{${lbl}}`, tx, barBot + 34, 21, 'formula', {a: aR * 0.92});
          }
        }
      }

      // Violet segment: 3/36 = 1/12 (k = 0..3 -> 360px)
      if (tBar3 > 0.008) {
        const u3 = ease(tBar3);
        const xEnd3 = rX0 + 3 * tickStep * u3;
        drawPolyBand(g, rX0, barTop, xEnd3, barBot, {fill: P.purple, fillAlpha: 0.36 * u3 * p2In, a: p2In, main: true});
        g.path(
          [
            [rX0, barBot],
            [rX0, barTop],
            [xEnd3, barTop],
            [xEnd3, barBot],
          ],
          P.purple,
          3.4,
          u3 * p2In,
          true,
          false,
          12,
        );
        // Internal 1/36 subdivision lines
        for (let k = 1; k < 3; k++) {
          const sx = rX0 + k * tickStep;
          if (sx < xEnd3 - 4) g.line([sx, barTop + 3, sx, barBot - 2], P.purple, 1.3, u3 * p2In * 0.55);
        }
        drawBrace(g, rX0 + 4, rX0 + 3 * tickStep - 4, barTop - 12, {dir: 'up', depth: 12, color: P.purple, st: 2.0, a: u3 * p2In});
        g.tex(`\\textcolor{${P.purple}}{\\frac{1}{12} = \\frac{3}{36}}`, rX0 + 1.5 * tickStep, barTop - 52, 27, 'formula', {
          a: u3 * p2In,
          glow: 10,
        });
      }

      // Emerald segment: 8/36 = 2/9 (k = 3..11 -> 960px, exact 8:3 proportion!)
      if (tBar8 > 0.008) {
        const u8 = ease(tBar8);
        const xStart8 = rX0 + 3 * tickStep;
        const xEnd8 = xStart8 + 8 * tickStep * u8;
        drawPolyBand(g, xStart8, barTop, xEnd8, barBot, {fill: P.green, fillAlpha: 0.32 * u8 * p2In, a: p2In, main: true});
        g.path(
          [
            [xStart8, barBot],
            [xStart8, barTop],
            [xEnd8, barTop],
            [xEnd8, barBot],
          ],
          P.green,
          3.4,
          u8 * p2In,
          true,
          false,
          12,
        );
        for (let k = 4; k < 11; k++) {
          const sx = rX0 + k * tickStep;
          if (sx < xEnd8 - 4) g.line([sx, barTop + 3, sx, barBot - 2], P.green, 1.3, u8 * p2In * 0.5);
        }
        drawBrace(g, xStart8 + 4, rX0 + 11 * tickStep - 4, barTop - 12, {dir: 'up', depth: 12, color: P.green, st: 2.0, a: u8 * p2In});
        g.tex(`\\textcolor{${P.green}}{\\frac{2}{9} = \\frac{8}{36}}`, rX0 + 7 * tickStep, barTop - 52, 27, 'formula', {
          a: u8 * p2In,
          glow: 10,
        });
      }

      // Row 3 (y = 534..638): Hero Final Answer var(X) = 11/36 inside Gold Velvet Double Rules
      if (tLock11 > 0.008) {
        const aL = ease(tLock11) * p2In;
        drawGlowDot(g, rX0 + 11 * tickStep, barBot, 7.5, P.gold, {a: aL, glow: 14, main: true});
        drawPolyBand(g, 380, 514, 1540, 622, {fill: P.gold, fillAlpha: 0.13 * aL, a: aL});
        drawVelvetRule(g, 380, 1540, 512, P.gold, {a: aL * 0.94, double: true, glow: 10});
        drawVelvetRule(g, 380, 1540, 624, P.gold, {a: aL * 0.94, glow: 10});
        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\textcolor{${P.purple}}{\\frac{3}{36}} + \\textcolor{${P.green}}{\\frac{8}{36}} = \\textcolor{${P.gold}}{\\frac{11}{36}}`,
          960,
          568,
          40,
          'formula',
          {color: P.white, a: clamp(tLock11 * 1.4) * p2In, write: tLock11, glow: 14},
        );
      }

      // Row 4 Phase A (SEG 08-10): Brute-Force Calculus Cross-Check (60/36 - 49/36 = 11/36!)
      if (tCalcCheck > 0.008 && calcOut > 0.005) {
        const aCC = ease(tCalcCheck) * p2In * calcOut;
        drawCheckMark(g, 524, 728, 17, P.green, {st: 2.8, a: aCC, glow: 10});
        g.tex(
          `\\text{Direct Calculus Verification:}\\quad \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2 = \\frac{60}{36} - \\frac{49}{36} = \\textcolor{${P.gold}}{\\frac{11}{36}}`,
          1002,
          728,
          29,
          'formula',
          {color: P.gloss, a: clamp(tCalcCheck * 1.4) * p2In * calcOut, write: tCalcCheck, glow: 8},
        );
        safeText(g, 'Exact Match Without Writing One Integral', 960, 796, 22, 'gloss', {
          color: P.green,
          a: aCC * 0.92,
          weight: 700,
        });
      }

      // Row 4 Phase B (SEG 11): Universal Mixture Decomposition Principle (Uniform & Gaussian Pieces!)
      // (ZERO "Act 5" / "Next:" text per Hard Ban!)
      if (mixIn > 0.005) {
        const aM = mixIn * p2In;
        // Left miniature: Piecewise Uniform Blocks (x = 260..540, y = 690..800)
        const axU = createAxes2D({x0: 260, x1: 540, y0: 800, y1: 686, xRange: [0, 3], yRange: [0, 1]});
        g.line([axU.x0, axU.y0, axU.x1 + 10, axU.y0], P.gloss, 1.8, aM * 0.85, true, false);
        drawPdfSlab(g, axU, 0.1, 1.0, 0.42, P.cyan, {fillAlpha: 0.28, a: aM, st: 2.2, glow: 6, main: false});
        drawPdfSlab(g, axU, 1.0, 2.0, 0.82, P.gold, {fillAlpha: 0.28, a: aM, st: 2.2, glow: 6, main: false});
        drawPdfSlab(g, axU, 2.0, 2.9, 0.56, P.green, {fillAlpha: 0.28, a: aM, st: 2.2, glow: 6, main: false});
        safeText(g, 'Piecewise Uniforms', 400, 834, 20, 'anchor', {color: P.cyan, a: aM, weight: 700});

        // Center synthesis title (x = 960)
        safeText(g, 'Zero-Integral Mixture Decomposition', 960, 732, 27, 'anchor', {
          color: P.gold,
          a: aM,
          weight: 700,
        });
        safeText(g, 'Decompose Into Simple Building Blocks', 960, 782, 22, 'gloss', {
          color: P.gloss,
          a: aM * 0.92,
        });

        // Right miniature: Gaussian Mixture Bells (x = 1380..1660, y = 690..800)
        const axG = createAxes2D({x0: 1380, x1: 1660, y0: 800, y1: 686, xRange: [-3.5, 3.5], yRange: [0, 0.6]});
        g.line([axG.x0, axG.y0, axG.x1 + 10, axG.y0], P.gloss, 1.8, aM * 0.85, true, false);
        drawAreaUnder(g, axG, (x) => 0.55 * normalPdf(x, -1.25, 0.58), -3.2, 1.2, P.purple, {fillAlpha: 0.28, a: aM, steps: 40});
        drawCurve2D(g, axG, (x) => 0.55 * normalPdf(x, -1.25, 0.58), {xMin: -3.2, xMax: 1.2, color: P.purple, st: 2.6, a: aM, glow: 6, steps: 48, main: false});
        drawAreaUnder(g, axG, (x) => 0.72 * normalPdf(x, 1.15, 0.65), -1.2, 3.2, P.green, {fillAlpha: 0.28, a: aM, steps: 40});
        drawCurve2D(g, axG, (x) => 0.72 * normalPdf(x, 1.15, 0.65), {xMin: -1.2, xMax: 3.2, color: P.green, st: 2.6, a: aM, glow: 6, steps: 48, main: false});
        safeText(g, 'Gaussian Mixtures', 1520, 834, 20, 'anchor', {color: P.purple, a: aM, weight: 700});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s32: ARCHIVAL 300gsm COTTON-PAPER PLATE #2 (§ 4.3)
  // "Plate II · Variance Decomposition Codex · § 4.3"
  // - EXCLUSIVELY PAPER_INK (INK.*) inside g.paper([104, 64, 1712, 790], intro, 128)
  // - ZERO g.rect(), ZERO CJK, ZERO raw ASCII math in safeText!
  // - ALL animations settle STRICTLY BEFORE Math.floor(0.65 * 3932) = 2555
  //   (final animation finishes at f = 2540 < 2555 -> 60f static-shimmer = 0
  //    from 0.67 * frames = 2634 to end!)
  // --------------------------------------------------------------------------
  s32_variance_decomposition_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    if (intro <= 0.004) return;

    const tLeftCol = onAt(b, 392, 66); // SEG 02: left column classroom quiz blueprint (settles 458)
    const tQuizData = onAt(b, 722, 72); // SEG 03: 10 students avg 90 var 10 + 20 avg 60 var 20 (settles 794)
    const tQuizMath = onAt(b, 1111, 78); // SEG 04: E[X]=70 & var(X)=50/3 + 200 = 650/3 (settles 1189)
    const tQuizSketch = onAt(b, 1548, 84); // SEG 05: fountain ink undergrad/post-doc curves + slogan (settles 1632)
    const tRightCol = onAt(b, 1999, 72); // SEG 06: right column staircase density miniature (settles 2071)
    const tStairUnif = onAt(b, 2386, 66); // SEG 07: indicator Y + twin unit uniforms var=1/12 (settles 2452)
    const tStairFinal = onAt(b, 2468, 72); // Right zero-integral results 7/6 & 11/36 + bottom synthesis (settles 2540 < 2555!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y = 885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 128);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate II  ·  Variance Decomposition Codex', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 12  ·  § 4.3', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 601});

    // Center Hand-Inked Archival Vertical Spine
    if (tLeftCol > 0.005) {
      g.inkLine([960, py + 82, 960, py + 618], INK.faintRule, {
        st: 1.4,
        a: tLeftCol * 0.65,
        t: tLeftCol,
        wobble: 0.22,
        wetTip: false,
        seed: 603,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..940, center lCx = 546): Discrete Sections Quiz Blueprint
    // =========================================================================
    const lCx = 546;
    if (tLeftCol > 0.005) {
      g.watercolor([px + 48, py + 82, 790, 532], INK.prussianWash, {a: tLeftCol * 0.08, t: tLeftCol, seed: 607});
      safeText(g, '(I)  Discrete Sections  ·  Classroom Quiz', px + 64, py + 112, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftCol,
        align: 'left',
        weight: 700,
      });

      // Section 1 & Section 2 exact counts, means, variances (SEG 03)
      if (tQuizData > 0.005) {
        g.tex(
          `\\textcolor{${INK.prussian}}{\\text{Section 1:}}\\quad n_1 = 10,\\;\\; \\mu_1 = 90,\\;\\; v_1 = 10 \\quad (p_1 = \\tfrac{1}{3})`,
          lCx,
          py + 158,
          21,
          'formula',
          {color: INK.carbon, a: clamp(tQuizData * 1.3), write: tQuizData, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.ochre}}{\\text{Section 2:}}\\quad n_2 = 20,\\;\\; \\mu_2 = 60,\\;\\; v_2 = 20 \\quad (p_2 = \\tfrac{2}{3})`,
          lCx,
          py + 204,
          21,
          'formula',
          {color: INK.carbon, a: clamp(tQuizData * 1.3), write: tQuizData, ink: 'fountain'},
        );
      }

      // LIE Mean 70 & LTV Split 50/3 + 200 = 650/3 (SEG 04)
      if (tQuizMath > 0.005) {
        g.booktabsRule(px + 66, 928, py + 236, INK.faintRule, {a: tQuizMath * 0.65, t: tQuizMath, double: false, seed: 611});
        g.watercolor([px + 68, py + 248, 756, 128], INK.emeraldWash, {a: tQuizMath * 0.15, t: tQuizMath, seed: 617});
        g.tex(
          `\\mathbb{E}[X] = \\tfrac{1}{3}(90) + \\tfrac{2}{3}(60) = \\textcolor{${INK.emerald}}{70} \\qquad (\\text{LIE})`,
          lCx,
          py + 280,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tQuizMath * 1.3), write: tQuizMath, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.prussian}}{\\operatorname{var}(X)} = \\textcolor{${INK.iris}}{\\frac{50}{3}} + \\textcolor{${INK.emerald}}{200} = \\textcolor{${INK.ochre}}{\\frac{650}{3}}`,
          lCx,
          py + 340,
          28,
          'formula',
          {color: INK.carbon, a: clamp(tQuizMath * 1.3), write: tQuizMath, ink: 'fountain'},
        );
      }

      // Fountain-Ink Sketch of Undergrad / Section 2 / Post-Doc Curves + Within + Between Slogan (SEG 05)
      if (tQuizSketch > 0.005) {
        const aSk = ease(tQuizSketch);
        g.booktabsRule(px + 66, 928, py + 392, INK.faintRule, {a: aSk * 0.65, t: aSk, double: false, seed: 621});

        const axL0 = px + 92; // 196
        const axL1 = 900;
        const baseY = py + 544; // 608
        g.inkLine([axL0, baseY, axL1, baseY], INK.carbon, {st: 1.8, a: aSk * 0.9, t: aSk, arrow: true, wobble: 0.18, wetTip: false, seed: 627});

        // Three distinct fountain-inked Gaussian section curves
        drawInkedGaussian(g, axL0 + 18, axL0 + 210, baseY, 84, 0.5, 0.17, INK.prussian, INK.prussianWash, {a: aSk, t: aSk, seed: 631});
        drawInkedGaussian(g, axL0 + 244, axL0 + 448, baseY, 72, 0.5, 0.21, INK.ochre, INK.ochreWash, {a: aSk, t: aSk, seed: 641});
        drawInkedGaussian(g, axL0 + 480, axL0 + 666, baseY, 94, 0.5, 0.15, INK.emerald, INK.emeraldWash, {a: aSk, t: aSk, seed: 653});

        // Arching Between-Group peak bridge above curves (clear white breathing room below text!)
        const p1X = axL0 + 114;
        const p2X = axL0 + 346;
        const p3X = axL0 + 573;
        g.inkBezier([p1X, baseY - 94], [p1X + 120, baseY - 118], [p3X - 120, baseY - 118], [p3X, baseY - 102], INK.emerald, {
          st: 1.9,
          a: aSk * 0.9,
          t: aSk,
          arrow: true,
          wobble: 0.16,
          wetTip: false,
          seed: 661,
        });
        safeText(g, 'Between-Group', (p1X + p3X) * 0.5, baseY - 134, 20, 'gloss', {
          color: INK.emerald,
          a: aSk,
          weight: 700,
        });

        // Internal Within-Group hand-inked calipers inside all three curves
        const drawMiniInkCaliper = (cx: number, halfW: number, cy: number, sd: number) => {
          g.inkLine([cx - halfW, cy, cx + halfW, cy], INK.iris, {st: 2.1, a: aSk, t: aSk, wobble: 0.1, wetTip: false, seed: sd});
          g.inkLine([cx - halfW, cy - 5, cx - halfW, cy + 5], INK.iris, {st: 1.8, a: aSk, t: aSk, wobble: 0.08, wetTip: false, seed: sd + 1});
          g.inkLine([cx + halfW, cy - 5, cx + halfW, cy + 5], INK.iris, {st: 1.8, a: aSk, t: aSk, wobble: 0.08, wetTip: false, seed: sd + 2});
        };
        drawMiniInkCaliper(p1X, 24, baseY - 26, 673);
        drawMiniInkCaliper(p2X, 32, baseY - 24, 677);
        drawMiniInkCaliper(p3X, 22, baseY - 26, 681);

        // Clean plain-English labels beneath bells (zero raw ASCII math!)
        safeText(g, 'Undergrads', p1X, baseY + 20, 20, 'gloss', {color: INK.prussian, a: aSk * 0.92});
        safeText(g, 'Mid Section', p2X, baseY + 20, 20, 'gloss', {color: INK.ochre, a: aSk * 0.92});
        safeText(g, 'Post-Docs', p3X, baseY + 20, 20, 'gloss', {color: INK.emerald, a: aSk * 0.92});

        // Anchor Slogan (y = py + 592 = 656)
        safeText(g, 'Within-Group Spread  +  Between-Group Spread', lCx, py + 594, 20, 'anchor', {
          color: INK.sepia,
          a: aSk,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // RIGHT COLUMN (x = 976..1764, center rCx = 1370): Continuous Staircase Victory
    // =========================================================================
    const rCx = 1370;
    if (tRightCol > 0.005) {
      g.watercolor([976, py + 82, 788, 532], INK.goldWash, {a: tRightCol * 0.09, t: tRightCol, seed: 701});
      safeText(g, '(II)  Two-Step Staircase  ·  Zero-Integral Win', 992, py + 112, 22, 'gloss', {
        color: INK.ochre,
        a: tRightCol,
        align: 'left',
        weight: 700,
      });

      // Left Miniature: Exact 2:1 Staircase PDF on [0, 2] (width 94+94 = 188px, heights 36px & 72px!)
      const aR = ease(tRightCol);
      const stBaseY = py + 292; // 356
      const stX0 = 1028;
      const stX1 = stX0 + 96; // 1124
      const stX2 = stX1 + 96; // 1220
      const h1 = 36;
      const h2 = 72; // EXACT 2:1 height ratio!

      g.poly(
        [
          [stX0, stBaseY],
          [stX0, stBaseY - h1],
          [stX1, stBaseY - h1],
          [stX1, stBaseY],
        ],
        {fill: INK.prussianWash, fillAlpha: 0.34 * aR, a: aR, st: 0, main: false},
      );
      g.poly(
        [
          [stX1, stBaseY],
          [stX1, stBaseY - h2],
          [stX2, stBaseY - h2],
          [stX2, stBaseY],
        ],
        {fill: INK.ochreWash, fillAlpha: 0.34 * aR, a: aR, st: 0, main: false},
      );
      g.inkLine([stX0 - 12, stBaseY, stX2 + 24, stBaseY], INK.carbon, {st: 1.7, a: aR * 0.9, t: aR, arrow: true, wobble: 0.16, wetTip: false, seed: 709});
      g.inkLine([stX0, stBaseY + 6, stX0, stBaseY - 102], INK.carbon, {st: 1.7, a: aR * 0.9, t: aR, arrow: true, wobble: 0.16, wetTip: false, seed: 711});
      // Step outlines
      g.inkLine([stX0, stBaseY - h1, stX1, stBaseY - h1], INK.prussian, {st: 2.3, a: aR, t: aR, wobble: 0.12, wetTip: false, seed: 719});
      g.inkLine([stX1, stBaseY - h2, stX2, stBaseY - h2], INK.ochre, {st: 2.3, a: aR, t: aR, wobble: 0.12, wetTip: false, seed: 727});
      g.inkLine([stX2, stBaseY - h2, stX2, stBaseY], INK.ochre, {st: 2.0, a: aR, t: aR, wobble: 0.12, wetTip: false, seed: 733});
      // Dashed vermilion split at x = 1
      g.inkLine([stX1, stBaseY, stX1, stBaseY - 94], INK.vermilion, {st: 1.8, a: aR * 0.9, t: aR, dashed: true, wobble: 0.12, wetTip: false, seed: 739});

      g.tex(`\\tfrac{1}{3}`, stX0 - 20, stBaseY - h1, 18, 'formula', {color: INK.prussian, a: aR, ink: 'fountain'});
      g.tex(`\\tfrac{2}{3}`, stX0 - 20, stBaseY - h2, 18, 'formula', {color: INK.ochre, a: aR, ink: 'fountain'});
      g.tex(`0`, stX0, stBaseY + 20, 18, 'formula', {color: INK.carbon, a: aR, ink: 'fountain'});
      g.tex(`1`, stX1, stBaseY + 20, 18, 'formula', {color: INK.vermilion, a: aR, ink: 'fountain'});
      g.tex(`2`, stX2, stBaseY + 20, 18, 'formula', {color: INK.carbon, a: aR, ink: 'fountain'});
      g.tex(`f_X(x)`, stX0 + 46, stBaseY - 110, 19, 'formula', {color: INK.carbon, a: aR, ink: 'fountain'});

      // Right Miniature: Auxiliary Indicator Y -> Twin Exact 96x96 Unit Uniform Squares (SEG 07)
      if (tStairUnif > 0.005) {
        const aU = ease(tStairUnif);
        // Curved archival bridge arrow labeled Y
        g.inkBezier([stX2 + 30, stBaseY - 46], [stX2 + 56, stBaseY - 62], [stX2 + 82, stBaseY - 62], [stX2 + 112, stBaseY - 46], INK.vermilion, {
          st: 2.1,
          a: aU,
          t: aU,
          arrow: true,
          wobble: 0.16,
          wetTip: false,
          seed: 743,
        });
        g.tex(`\\textcolor{${INK.vermilion}}{Y}`, stX2 + 71, stBaseY - 82, 21, 'formula', {a: aU, ink: 'fountain'});

        // Twin exact 96 x 96 unit squares sitting side by side
        const sqS = 96;
        const u1X0 = 1364;
        const u1X1 = u1X0 + sqS; // 1460
        const u2X0 = 1544;
        const u2X1 = u2X0 + sqS; // 1640
        const uTop = stBaseY - sqS;

        // Square 1: Unif[0, 1]
        g.poly(
          [
            [u1X0, stBaseY],
            [u1X0, uTop],
            [u1X1, uTop],
            [u1X1, stBaseY],
          ],
          {fill: INK.prussianWash, fillAlpha: 0.28 * aU, a: aU, st: 0, main: false},
        );
        g.inkLine([u1X0 - 8, stBaseY, u1X1 + 12, stBaseY], INK.carbon, {st: 1.6, a: aU * 0.9, t: aU, wobble: 0.14, wetTip: false, seed: 751});
        g.inkLine([u1X0, stBaseY, u1X0, uTop], INK.prussian, {st: 2.1, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 757});
        g.inkLine([u1X0, uTop, u1X1, uTop], INK.prussian, {st: 2.2, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 761});
        g.inkLine([u1X1, uTop, u1X1, stBaseY], INK.prussian, {st: 2.1, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 769});
        g.tex(`Y = 1`, (u1X0 + u1X1) * 0.5, uTop - 22, 19, 'formula', {color: INK.prussian, a: aU, ink: 'fountain'});
        g.tex(`v = \\tfrac{1}{12}`, (u1X0 + u1X1) * 0.5, stBaseY - sqS * 0.5, 20, 'formula', {color: INK.iris, a: aU, ink: 'fountain'});
        g.tex(`[0, 1]`, (u1X0 + u1X1) * 0.5, stBaseY + 20, 18, 'formula', {color: INK.sepia, a: aU, ink: 'fountain'});

        // Square 2: Unif[1, 2]
        g.poly(
          [
            [u2X0, stBaseY],
            [u2X0, uTop],
            [u2X1, uTop],
            [u2X1, stBaseY],
          ],
          {fill: INK.ochreWash, fillAlpha: 0.28 * aU, a: aU, st: 0, main: false},
        );
        g.inkLine([u2X0 - 8, stBaseY, u2X1 + 12, stBaseY], INK.carbon, {st: 1.6, a: aU * 0.9, t: aU, wobble: 0.14, wetTip: false, seed: 773});
        g.inkLine([u2X0, stBaseY, u2X0, uTop], INK.ochre, {st: 2.1, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 787});
        g.inkLine([u2X0, uTop, u2X1, uTop], INK.ochre, {st: 2.2, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 797});
        g.inkLine([u2X1, uTop, u2X1, stBaseY], INK.ochre, {st: 2.1, a: aU, t: aU, wobble: 0.12, wetTip: false, seed: 809});
        g.tex(`Y = 2`, (u2X0 + u2X1) * 0.5, uTop - 22, 19, 'formula', {color: INK.ochre, a: aU, ink: 'fountain'});
        g.tex(`v = \\tfrac{1}{12}`, (u2X0 + u2X1) * 0.5, stBaseY - sqS * 0.5, 20, 'formula', {color: INK.iris, a: aU, ink: 'fountain'});
        g.tex(`(1, 2]`, (u2X0 + u2X1) * 0.5, stBaseY + 20, 18, 'formula', {color: INK.sepia, a: aU, ink: 'fountain'});

        // Probabilities caption below diagrams (y = py + 344 = 408)
        g.tex(
          `\\textcolor{${INK.prussian}}{P(Y = 1) = \\tfrac{1}{3}}, \\qquad \\textcolor{${INK.ochre}}{P(Y = 2) = \\tfrac{2}{3}}`,
          rCx,
          py + 348,
          21,
          'formula',
          {color: INK.carbon, a: aU, ink: 'fountain'},
        );
      }

      // Zero-Integral Staircase Summary + Bottom Two-World Synthesis Band (settles f = 2540 < 2555!)
      if (tStairFinal > 0.005) {
        g.booktabsRule(992, px + pw - 64, py + 378, INK.faintRule, {a: tStairFinal * 0.65, t: tStairFinal, double: false, seed: 811});
        g.tex(
          `\\mathbb{E}[X] = \\tfrac{1}{3}\\!\\cdot\\!\\tfrac{1}{2} + \\tfrac{2}{3}\\!\\cdot\\!\\tfrac{3}{2} = \\textcolor{${INK.emerald}}{\\frac{7}{6}}`,
          rCx,
          py + 418,
          24,
          'formula',
          {color: INK.carbon, a: clamp(tStairFinal * 1.3), write: tStairFinal, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.iris}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)] = \\tfrac{1}{12}}, \\qquad \\textcolor{${INK.emerald}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y]) = \\tfrac{2}{9}}`,
          rCx,
          py + 478,
          21,
          'formula',
          {color: INK.carbon, a: clamp(tStairFinal * 1.3), write: tStairFinal, ink: 'fountain'},
        );

        // Hero Highlighted Total Variance 11/36 Band
        g.watercolor([1008, py + 510, 724, 92], INK.emeraldWash, {a: tStairFinal * 0.2, t: tStairFinal, seed: 821});
        g.tex(
          `\\textcolor{${INK.prussian}}{\\operatorname{var}(X)} = \\textcolor{${INK.iris}}{\\frac{1}{12}} + \\textcolor{${INK.emerald}}{\\frac{2}{9}} = \\textcolor{${INK.ochre}}{\\frac{11}{36}}`,
          rCx,
          py + 556,
          31,
          'formula',
          {color: INK.carbon, a: clamp(tStairFinal * 1.3), write: tStairFinal, ink: 'fountain'},
        );

        // Bottom Full-Width Two-World Synthesis Band (y = py + 628..706 = 692..770)
        g.booktabsRule(px + 48, px + pw - 48, py + 628, INK.faintRule, {
          a: tStairFinal * 0.72,
          t: tStairFinal,
          double: false,
          seed: 823,
        });
        g.watercolor([px + 125, py + 642, pw - 250, 58], INK.goldWash, {
          a: tStairFinal * 0.18,
          t: tStairFinal,
          seed: 829,
        });
        g.tex(
          `\\text{Both Worlds:}\\quad \\textcolor{${INK.prussian}}{\\operatorname{var}(X)} = \\textcolor{${INK.iris}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${INK.emerald}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
          960,
          py + 672,
          26,
          'formula',
          {color: INK.carbon, a: clamp(tStairFinal * 1.3), write: tStairFinal, ink: 'fountain'},
        );
      }
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 839});
    safeText(g, 'Discrete Sections & Continuous Piecewise Densities', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.3', px + pw - 46, py + ph - 30, 19, 'source', {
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
