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
// Exact Analytical Models & Pure-Geometry Helpers (ZERO g.rect() Box Slop!)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);
const INV_2PI = 1 / (2 * Math.PI);

/** Exact 1D Gaussian PDF N(mu, sigma^2). */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact isotropic 2D standard normal joint PDF f_{X,Y}(x, y) with sigma = 1. */
function bivariateStdNormal(x: number, y: number): number {
  return INV_2PI * Math.exp(-0.5 * (x * x + y * y));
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

/** Translucent backdrop ribbon built strictly via g.poly (0 g.rect() calls). */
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

/** Smooth filled area beneath fn(x) over [xFrom, xTo] relative to baseline yRef. */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    yRef = 0,
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 80,
    main = false,
  }: {
    yRef?: number;
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || xTo <= xFrom + 1e-4) return;
  const yBase = ax.py(yRef);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 2, Math.min(ax.y0 + 2, ax.py(Math.max(yRef, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main});
}

/** Crisp vertical 3B1B vector curly brace spanning y0..y1 at horizontal baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'left' as 'left' | 'right',
    depth = 14,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const span = bot - top;
  if (a <= 0.008 || span < 14) return;
  const s = dir === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.16);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (bot - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, bot - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, bot - r], [xMid, bot - r * 0.4], [xMid, bot], [x, bot], color, {st, a, glow});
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

/** Exact rotated ellipse points in pixel coordinates (1:1 isometric pxPerUnit!). */
function rotatedEllipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thetaRad = 0,
  segs = 84,
  uMax = 1,
): Point[] {
  const u = clamp(uMax);
  const ct = Math.cos(thetaRad);
  const st = Math.sin(thetaRad);
  const n = Math.max(4, Math.round(segs * u));
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const phi = (i / segs) * Math.PI * 2;
    const lx = rx * Math.cos(phi);
    const ly = ry * Math.sin(phi);
    // Screen y points downward, so positive math angle theta rotates counterclockwise (+x toward -y).
    const sx = cx + lx * ct + ly * st;
    const sy = cy - lx * st + ly * ct;
    pts.push([sx, sy]);
  }
  return pts;
}

/** Hand-inked rotated ellipse rendered on archival cotton paper via g.inkLine segments. */
function drawInkedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thetaRad: number,
  color: string,
  {
    st = 2.0,
    a = 1,
    t = 1,
    segs = 44,
    wobble = 0.16,
  }: {
    st?: number;
    a?: number;
    t?: number;
    segs?: number;
    wobble?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01) return;
  const pts = rotatedEllipsePts(cx, cy, rx, ry, thetaRad, segs, u);
  for (let i = 0; i < pts.length - 1; i++) {
    g.inkLine([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]], color, {
      st,
      a,
      t: 1,
      wobble,
      wetTip: false,
      seed: 4100 + i * 17,
    });
  }
}

/** Draw clean centered Cartesian coordinate axes (arrow=true ONLY on solid axes, never dashed!). */
function drawCenteredAxes(
  g: Stage,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  {
    a = 1,
    axisColor = P.gloss as string,
    xLbl = 'x',
    yLbl = 'y',
    xColor = P.cyan as string,
    yColor = P.gold as string,
    gridStep = 0,
    gridAlpha = 0.09,
  } = {},
): void {
  if (a <= 0.008) return;
  if (gridStep > 10 && gridAlpha > 0) {
    const nX = Math.floor((halfW - 14) / gridStep);
    const nY = Math.floor((halfH - 14) / gridStep);
    for (let i = -nX; i <= nX; i++) {
      if (i === 0) continue;
      const gx = cx + i * gridStep;
      g.line([gx, cy - halfH + 14, gx, cy + halfH - 14], P.axis, 1.0, a * gridAlpha);
    }
    for (let j = -nY; j <= nY; j++) {
      if (j === 0) continue;
      const gy = cy + j * gridStep;
      g.line([cx - halfW + 14, gy, cx + halfW - 14, gy], P.axis, 1.0, a * gridAlpha);
    }
  }
  // Solid coordinate axes with crisp arrows
  g.line([cx - halfW, cy, cx + halfW, cy], axisColor, 2.2, a * 0.88, true, true);
  g.line([cx, cy + halfH, cx, cy - halfH], axisColor, 2.2, a * 0.88, true, true);
  g.tex(xLbl, cx + halfW + 24, cy, 25, 'formula', {color: xColor, a: a * 0.94});
  g.tex(yLbl, cx, cy - halfH - 26, 25, 'formula', {color: yColor, a: a * 0.94});
}

// ============================================================================
// ACT 4 SCENES (s25_bivariate_independent_normal_pdf .. s32_convolution_normal_plate)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s25: Joint Density of Two Independent Normals
  // frames=4215, speechFrames=4176, maxAnimFinish<=4161
  // --------------------------------------------------------------------------
  s25_bivariate_independent_normal_pdf: (g, b) => {
    const intro = b.intro(0.5);
    const tXBell = onAt(b, 469, 68); // "X[469] ... independent normals"
    const tYBell = onAt(b, 511, 68); // "Y[511] ... independent normals"
    const tMeans = onAt(b, 650, 68); // "means[650] mu_X and mu_Y"
    const tVars = onAt(b, 797, 72); // "variances[797] sigma_X^2 and sigma_Y^2"
    const tIndep = onAt(b, 1408, 66); // "independence[1408] ... product"
    const tFullProd = onAt(b, 1574, 72); // "product[1574] f_X(x) times f_Y(y)"
    const tPrefactor = onAt(b, 1915, 70); // "yields[1915] 1 / (2 pi sigma_X sigma_Y)"
    const tExpAdd = onAt(b, 2225, 68); // "exponentials[2225] adds their exponents"
    const tMerged = onAt(b, 2486, 76); // "Inside[2486] sits -(x-mu_X)^2/(2sigma_X^2) ..."
    const tTermX = onAt(b, 2538, 66); // highlight x-term
    const tTermY = onAt(b, 2819, 66); // highlight y-term
    const tSig = onAt(b, 3120, 66); // "unmistakable[3120] algebraic signature of independence"
    const tNoCross = onAt(b, 3448, 70); // "No[3448] cross product term mixing x and y"
    const tTopoSwap = onAt(b, 3863, 70); // phaseSwap -> "visualize[3871] ... topographic level contours"
    const tTopoRings = onAt(b, 4045, 86); // finishes 4131 <= 4161

    const [hOut, hIn] = phaseSwap(tIndep);
    const [sigOut, topoIn] = phaseSwap(tTopoSwap);

    // Top Hero Header (phaseSwap)
    if (intro > 0.005 && hOut > 0.005) {
      safeText(g, 'Independent Bivariate Normal', 960, 66, 34, 'anchor', {
        color: P.purple,
        a: intro * hOut,
        weight: 700,
      });
    }
    if (hIn > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{f_Y(y)} \\qquad (\\textcolor{${P.cyan}}{X} \\perp \\textcolor{${P.gold}}{Y})`,
        960,
        66,
        35,
        'formula',
        {color: P.white, a: hIn, glow: 10},
      );
    }

    // LEFT COLUMN: Exact 1:1 Analytical Marginal Normal Bells (shared yRange [0, 0.62]!)
    // X ~ N(mu_X = 1.20, sigma_X = 1.20) -> peak 0.3325 (broader, shorter)
    // Y ~ N(mu_Y = 0.80, sigma_Y = 0.75) -> peak 0.5319 (narrower, taller)
    const muX = 1.2;
    const sigX = 1.2;
    const muY = 0.8;
    const sigY = 0.75;

    const axX = createAxes2D({
      x0: 145,
      x1: 735,
      y0: 425,
      y1: 205,
      xRange: [-2.6, 5.0],
      yRange: [0, 0.62],
    });
    const axY = createAxes2D({
      x0: 145,
      x1: 735,
      y0: 765,
      y1: 545,
      xRange: [-2.6, 5.0],
      yRange: [0, 0.62],
    });

    // Upper-left: f_X(x)
    const aX = clamp(intro * 0.45 + tXBell * 0.55);
    drawAxes2D(g, axX, {a: aX * 0.9, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 28, axX.y0, 24, 'formula', {a: aX * 0.94});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.x0 + 4, axX.y1 - 28, 23, 'formula', {a: aX * 0.94});

    if (tXBell > 0.008) {
      drawAreaUnder(g, axX, (x) => normalPdf(x, muX, sigX) * ease(tXBell), -2.4, 4.8, P.cyan, {
        fillAlpha: 0.22 * tXBell,
        a: tXBell,
        main: true,
      });
      drawCurve2D(g, axX, (x) => normalPdf(x, muX, sigX) * ease(tXBell), {
        xMin: -2.4,
        xMax: 4.8,
        color: P.cyan,
        st: 3.8,
        a: tXBell,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(\\mu_X,\\,\\sigma_X^2)}`, 575, 224, 24, 'formula', {
        a: clamp(tXBell * 1.4),
        write: tXBell,
        glow: 8,
      });
    }
    if (tMeans > 0.008) {
      const sxm = axX.px(muX);
      const sym = axX.py(normalPdf(muX, muX, sigX));
      g.line([sxm, axX.y0, sxm, sym], P.cyan, 1.8, tMeans * 0.78, false, false, true);
      drawGlowDot(g, sxm, axX.y0, 5.2, P.cyan, {a: tMeans, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{\\mu_X}`, sxm, axX.y0 + 28, 23, 'formula', {a: tMeans, glow: 6});
    }
    if (tVars > 0.008) {
      const syInfl = axX.py(normalPdf(muX + sigX, muX, sigX));
      g.line([axX.px(muX), syInfl, axX.px(muX + sigX), syInfl], P.lightCyan, 2.4, tVars * 0.92, true, false, false, 6);
      g.tex(`\\textcolor{${P.lightCyan}}{\\sigma_X}`, axX.px(muX + sigX * 0.5), syInfl + 22, 22, 'formula', {a: tVars});
    }

    // Lower-left: f_Y(y)
    const aY = clamp(intro * 0.45 + tYBell * 0.55);
    drawAxes2D(g, axY, {a: aY * 0.9, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.gold}}{y}`, axY.x1 + 28, axY.y0, 24, 'formula', {a: aY * 0.94});
    g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, axY.x0 + 4, axY.y1 - 28, 23, 'formula', {a: aY * 0.94});

    if (tYBell > 0.008) {
      drawAreaUnder(g, axY, (y) => normalPdf(y, muY, sigY) * ease(tYBell), -2.4, 4.8, P.gold, {
        fillAlpha: 0.22 * tYBell,
        a: tYBell,
        main: true,
      });
      drawCurve2D(g, axY, (y) => normalPdf(y, muY, sigY) * ease(tYBell), {
        xMin: -2.4,
        xMax: 4.8,
        color: P.gold,
        st: 3.8,
        a: tYBell,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{Y \\sim \\mathcal{N}(\\mu_Y,\\,\\sigma_Y^2)}`, 575, 564, 24, 'formula', {
        a: clamp(tYBell * 1.4),
        write: tYBell,
        glow: 8,
      });
    }
    if (tMeans > 0.008) {
      const symx = axY.px(muY);
      const symy = axY.py(normalPdf(muY, muY, sigY));
      g.line([symx, axY.y0, symx, symy], P.gold, 1.8, tMeans * 0.78, false, false, true);
      drawGlowDot(g, symx, axY.y0, 5.2, P.gold, {a: tMeans, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\mu_Y}`, symx, axY.y0 + 28, 23, 'formula', {a: tMeans, glow: 6});
    }
    if (tVars > 0.008) {
      const syInflY = axY.py(normalPdf(muY + sigY, muY, sigY));
      g.line([axY.px(muY), syInflY, axY.px(muY + sigY), syInflY], P.gold, 2.4, tVars * 0.92, true, false, false, 6);
      g.tex(`\\textcolor{${P.gold}}{\\sigma_Y}`, axY.px(muY + sigY) + 28, syInflY, 22, 'formula', {a: tVars});
    }

    // Center Curved Filaments Joining f_X and f_Y via Independence Multiplication
    if (tIndep > 0.008) {
      const aI = ease(tIndep);
      drawCalloutArc(g, [752, 330], [858, 456], {
        bend: -0.22,
        color: P.cyan,
        st: 2.4,
        a: aI * 0.88,
        t: aI,
        arrow: true,
        glow: 8,
      });
      drawCalloutArc(g, [752, 650], [858, 504], {
        bend: 0.22,
        color: P.gold,
        st: 2.4,
        a: aI * 0.88,
        t: aI,
        arrow: true,
        glow: 8,
      });
      drawRing(g, 872, 480, 22, P.purple, {st: 2.4, a: aI, glow: 10});
      g.tex(`\\times`, 872, 480, 28, 'formula', {color: P.white, a: aI, glow: 8});
      g.line([896, 480, 944, 480], P.purple, 2.6, aI * 0.9, true, false, false, 8);
    }

    // RIGHT COLUMN: Algebraic Multiplication & Independence Signature (x in [965..1855], rCx = 1410)
    const rCx = 1410;

    // Row 1 (y = 192): Product of two 1D Normal PDFs
    if (tFullProd > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{1}{\\sqrt{2\\pi}\\,\\sigma_X}\\,e^{-\\frac{(x-\\mu_X)^2}{2\\sigma_X^2}}} \\;\\cdot\\; \\textcolor{${P.gold}}{\\frac{1}{\\sqrt{2\\pi}\\,\\sigma_Y}\\,e^{-\\frac{(y-\\mu_Y)^2}{2\\sigma_Y^2}}}`,
        rCx,
        192,
        28,
        'formula',
        {color: P.white, a: clamp(tFullProd * 1.4), write: tFullProd, glow: 8},
      );
    }

    // Row 2 (y = 294): Prefactor Multiplication (left) & Exponential Addition Law (right)
    if (tPrefactor > 0.008) {
      g.tex(
        `\\frac{1}{\\sqrt{2\\pi}\\sigma_X} \\cdot \\frac{1}{\\sqrt{2\\pi}\\sigma_Y} = \\textcolor{${P.purple}}{\\frac{1}{2\\pi\\sigma_X\\sigma_Y}}`,
        1200,
        294,
        24,
        'formula',
        {color: P.gloss, a: clamp(tPrefactor * 1.4), write: tPrefactor, glow: 6},
      );
    }
    if (tExpAdd > 0.008) {
      g.tex(
        `e^{A}\\cdot e^{B} = \\textcolor{${P.purple}}{e^{A+B}}`,
        1675,
        294,
        27,
        'formula',
        {color: P.gloss, a: clamp(tExpAdd * 1.4), write: tExpAdd, glow: 8},
      );
    }

    // Row 3 (y = 432): Hero Merged Independent Bivariate Normal Joint PDF inside velvet double rules
    if (tMerged > 0.008) {
      drawPolyBand(g, 976, 362, 1844, 502, {
        fill: P.purple,
        fillAlpha: 0.11 * tMerged,
        a: tMerged,
      });
      drawVelvetRule(g, 976, 1844, 360, P.purple, {a: tMerged * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 976, 1844, 504, P.purple, {a: tMerged * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\frac{1}{2\\pi\\sigma_X\\sigma_Y}\\exp\\!\\left(\\textcolor{${P.cyan}}{-\\frac{(x-\\mu_X)^2}{2\\sigma_X^2}} \\;\\textcolor{${P.gold}}{-\\frac{(y-\\mu_Y)^2}{2\\sigma_Y^2}}\\right)`,
        rCx,
        432,
        27,
        'formula',
        {color: P.white, a: clamp(tMerged * 1.4), write: tMerged, glow: 10},
      );
      if (tTermX > 0.008) {
        drawBrace(g, 1390, 1554, 480, {dir: 'down', depth: 11, color: P.cyan, st: 2.0, a: tTermX * 0.9, glow: 6});
      }
      if (tTermY > 0.008) {
        drawBrace(g, 1574, 1726, 480, {dir: 'down', depth: 11, color: P.gold, st: 2.0, a: tTermY * 0.9, glow: 6});
      }
    }

    // Lower-Right Phase A (SEG 08-09): Algebraic Signature of Independence (no x*y cross term!)
    if (tSig > 0.008 && sigOut > 0.005) {
      const aS = ease(tSig) * sigOut;
      safeText(g, 'Algebraic Signature of Independence', rCx, 566, 25, 'anchor', {
        color: P.purple,
        a: aS,
        weight: 700,
      });

      if (tNoCross > 0.008) {
        const aNC = ease(tNoCross) * sigOut;
        // Left: Crossed-out coral xy cross-product term
        drawCross(g, 1110, 660, 18, P.coral, {st: 3.4, a: aNC, glow: 10});
        g.tex(`\\textcolor{${P.coral}}{\\text{No } x\\,y \\text{ cross term}}`, 1255, 660, 29, 'formula', {
          a: aNC,
          glow: 8,
        });

        // Subtle divider dot
        g.line([1448, 616, 1448, 712], P.axis, 1.4, aNC * 0.45, false, false, true);

        // Right: Pure x^2 + pure y^2 terms only
        g.tex(`\\textcolor{${P.cyan}}{(x - \\mu_X)^2} \\;+\\; \\textcolor{${P.gold}}{(y - \\mu_Y)^2}`, 1656, 660, 27, 'formula', {
          color: P.white,
          a: aNC,
          glow: 8,
        });
        safeText(g, 'Pure separated quadratic terms only', rCx, 756, 23, 'gloss', {
          color: P.gloss,
          a: aNC * 0.92,
        });
      }
    }

    // Lower-Right Phase B (SEG 10): Topographic Level Contours Preview (exact ratio sigX : sigY = 1.6 : 1!)
    if (topoIn > 0.005) {
      const aT = topoIn;
      safeText(g, 'Topographic Level Contours', rCx, 536, 25, 'anchor', {
        color: P.purple,
        a: aT,
        weight: 700,
      });

      const cxT = rCx;
      const cyT = 716;
      drawCenteredAxes(g, cxT, cyT, 240, 100, {
        a: aT * 0.85,
        xLbl: 'x',
        yLbl: 'y',
        gridStep: 0,
      });

      const pxU = 68; // 1:1 isometric pixel-per-unit scale
      const ringKs = [0.55, 0.95, 1.35, 1.75];
      const ringCols = [P.gold, P.lightCyan, P.purple, P.blue];
      ringKs.forEach((k, idx) => {
        const uRing = ease(clamp(tTopoRings * 1.45 - idx * 0.14));
        if (uRing <= 0.01) return;
        const pts = rotatedEllipsePts(cxT + 22, cyT - 12, sigX * k * pxU, sigY * k * pxU, 0, 72, uRing);
        g.path(pts, ringCols[idx], idx === 0 ? 3.0 : 2.4, aT * mix(0.95, 0.62, idx / 3), true, false, idx === 0 ? 10 : 6);
      });
      drawGlowDot(g, cxT + 22, cyT - 12, 5.5, P.gold, {a: aT * ease(tTopoRings), glow: 12});
      g.tex(`(\\mu_X, \\mu_Y)`, cxT + 102, cyT + 18, 20, 'formula', {color: P.white, a: aT * ease(tTopoRings)});
    }
  },

  // --------------------------------------------------------------------------
  // s26: Level Contours — Concentric Circles and Axis-Aligned Ellipses
  // frames=4327, speechFrames=4288, maxAnimFinish<=4273
  // --------------------------------------------------------------------------
  s26_level_contours_ellipses: (g, b) => {
    const intro = b.intro(0.5);
    const tContours = onAt(b, 322, 92); // "Trace[322] its level contours"
    const tMonoExp = onAt(b, 716, 74); // "prefactor constant ... exponential strictly monotonic"
    const tQuadEq = onAt(b, 1114, 72); // "f_{X,Y} stays constant where quadratic sum = c"
    const tLeftTerm = onAt(b, 1601, 74); // "left[1601] term (x-mu_X)^2/(2sigma_X^2)"
    const tRightTerm = onAt(b, 1958, 74); // "right[1958] term (y-mu_Y)^2/(2sigma_Y^2) summing to c"
    const tEllipseId = onAt(b, 2424, 74); // "identifies[2424] ellipse centered at (mu_X, mu_Y)"
    const tAxisAlign = onAt(b, 2850, 82); // "no xy cross[2850] term ... principal axes align strictly"
    const tCircleMorph = onAt(b, 3329, 130); // "sigma_X[3329] = sigma_Y -> perfect circle[3599]"
    const tRipple = onAt(b, 3680, 170); // "Lowering[3680] height slices outward through nested concentric rings"
    const tLiftHint = onAt(b, 4043, 120); // "lift[4043] nested floor rings straight upward into 3D space" (finishes 4163 <= 4273)

    const [modeOut, modeIn] = phaseSwap(tCircleMorph);

    // Top Hero Header
    safeText(g, 'Level Contours  ·  Constant-Density Curves', 960, 64, 33, 'anchor', {
      color: P.purple,
      a: intro,
      weight: 700,
    });

    // LEFT HERO STAGE: 1:1 Isometric (x, y) Plane (cx = 540, cy = 490)
    const cx = 540;
    const cy = 490;
    const halfW = 390;
    const halfH = 315;
    const pxU = 112; // STRICT 1:1 pxPerUnit on BOTH x and y axes!

    drawCenteredAxes(g, cx, cy, halfW, halfH, {
      a: intro * 0.92,
      gridStep: 56,
      gridAlpha: 0.08,
    });

    // Center mean point (mu_X, mu_Y) offset slightly from origin so general mean is visually authentic
    const mx = cx + 48;
    const my = cy - 36;

    // Exact semi-axis evolution: starts as axis-aligned ellipse (sigX=1.36, sigY=0.82),
    // smoothly morphs to exact circle (sigX=1.08, sigY=1.08) on SEG 09!
    const uCirc = ease(tCircleMorph);
    const curSigX = mix(1.36, 1.08, uCirc);
    const curSigY = mix(0.82, 1.08, uCirc);

    // Dashed principal axes through (mu_X, mu_Y) parallel to coordinate axes (arrow = false!)
    if (tAxisAlign > 0.008) {
      const aAx = ease(tAxisAlign);
      const spanX = mix(0, 310, aAx);
      const spanY = mix(0, 235, aAx);
      g.line([mx - spanX, my, mx + spanX, my], P.cyan, 1.8, aAx * 0.56, false, false, true);
      g.line([mx, my - spanY, mx, my + spanY], P.gold, 1.8, aAx * 0.56, false, false, true);
    }

    // Concentric Level Contour Rings (5 rings; inner 3 appear on tContours, outer 2 ripple outward on tRipple!)
    const ringScales = [0.52, 0.92, 1.32, 1.68, 2.04]; // exact sqrt(2c) multipliers
    const ringColors = [P.gold, P.lightCyan, P.purple, P.purple, P.blue];

    ringScales.forEach((k, idx) => {
      const aBase = idx < 3
        ? ease(clamp(tContours * 1.4 - idx * 0.16))
        : ease(clamp(tRipple * 1.5 - (idx - 3) * 0.32));
      if (aBase <= 0.008) return;

      const rx = curSigX * k * pxU;
      const ry = curSigY * k * pxU;
      const pts = rotatedEllipsePts(mx, my, rx, ry, 0, 88, idx < 3 ? ease(clamp(tContours * 1.3 - idx * 0.12)) : 1);

      // Subtle translucent density core wash on innermost 2 rings
      if (idx === 0) {
        g.poly(pts, {fill: P.gold, fillAlpha: 0.12 * aBase, a: aBase, st: 0, main: false});
      } else if (idx === 1) {
        g.poly(pts, {fill: P.purple, fillAlpha: 0.08 * aBase, a: aBase, st: 0, main: false});
      }

      // Vertical 3D lift preview shimmer filaments on SEG 11 ("lift straight upward into 3D space")
      if (tLiftHint > 0.008 && idx < 4) {
        const liftDy = mix(0, 34 - idx * 6, ease(tLiftHint));
        const lifted = rotatedEllipsePts(mx, my - liftDy, rx, ry, 0, 80, 1);
        g.path(lifted, ringColors[idx], 1.6, aBase * ease(tLiftHint) * 0.45, false, true, 4);
        const anchorAngs = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
        for (const ang of anchorAngs) {
          const bx = mx + Math.cos(ang) * rx;
          const by = my + Math.sin(ang) * ry;
          g.line([bx, by, bx, by - liftDy], ringColors[idx], 1.3, aBase * ease(tLiftHint) * 0.4, false, false, true);
        }
      }

      g.path(
        pts,
        ringColors[idx],
        idx === 1 ? 3.8 : 2.6,
        aBase * (idx === 1 ? 0.98 : mix(0.92, 0.54, idx / 4)),
        idx === 1,
        false,
        idx === 1 ? 12 : 6,
      );
    });

    // Mean center beacon (mu_X, mu_Y) — placed cleanly outside ALL 5 contour rings with crisp leader!
    if (tContours > 0.008) {
      const aM = ease(tContours);
      drawGlowDot(g, mx, my, 6.2, P.gold, {a: aM, glow: 12, main: true});
      if (tEllipseId > 0.008) {
        drawRing(g, mx, my, 13 * ease(tEllipseId), P.gold, {st: 2.2, a: ease(tEllipseId) * 0.85, glow: 8});
      }
      g.tex(`(\\mu_X, \\mu_Y)`, cx - 228, cy + 128, 22, 'formula', {
        color: P.white,
        a: aM * 0.94,
        glow: 6,
      });
      drawCalloutArc(g, [cx - 176, cy + 110], [mx - 10, my + 9], {
        bend: -0.14,
        color: P.gold,
        st: 1.5,
        a: aM * 0.72,
        t: aM,
        arrow: true,
      });
    }

    // Exact Semi-Axis Measurements on Middle Contour (k = 1.32 -> rx = curSigX * 1.32 * pxU, ry = curSigY * 1.32 * pxU)
    // Braces & labels sit cleanly OUTSIDE contour rings and fade via modeOut before circle radius enters!
    const refRx = curSigX * 1.32 * pxU;
    const refRy = curSigY * 1.32 * pxU;

    if (tLeftTerm > 0.008) {
      const aL = ease(tLeftTerm) * modeOut;
      if (aL > 0.008) {
        g.line([mx, my, mx + refRx, my], P.cyan, 3.2, aL, false, false, false, 8);
        drawGlowDot(g, mx + refRx, my, 5.5, P.cyan, {a: aL, glow: 10});
        g.line([mx + refRx, my + 6, mx + refRx, my + refRy + 12], P.cyan, 1.3, aL * 0.55, false, false, true);
        drawBrace(g, mx + 4, mx + refRx - 4, my + refRy + 16, {dir: 'down', depth: 12, color: P.cyan, st: 2.0, a: aL});
        g.tex(`\\textcolor{${P.cyan}}{\\propto\\,\\sigma_X}`, mx + refRx * 0.5, my + refRy + 48, 22, 'formula', {a: aL, glow: 6});
      }
    }
    if (tRightTerm > 0.008) {
      const aR = ease(tRightTerm) * modeOut;
      if (aR > 0.008) {
        g.line([mx, my, mx, my - refRy], P.gold, 3.2, aR, false, false, false, 8);
        drawGlowDot(g, mx, my - refRy, 5.5, P.gold, {a: aR, glow: 10});
        g.line([mx + 6, my - refRy, mx + refRx + 12, my - refRy], P.gold, 1.3, aR * 0.55, false, false, true);
        drawVerticalBrace(g, mx + refRx + 16, my - refRy + 4, my - 4, {dir: 'right', depth: 12, color: P.gold, st: 2.0, a: aR});
        g.tex(`\\textcolor{${P.gold}}{\\propto\\,\\sigma_Y}`, mx + refRx + 36, my - refRy * 0.5, 22, 'formula', {
          a: aR,
          align: 'left',
          glow: 6,
        });
      }
    }

    // Equal-radius circular callout after morph settles (SEG 09)
    if (modeIn > 0.005) {
      const rCirc = 1.08 * 1.32 * pxU;
      const rx45 = rCirc * Math.SQRT1_2;
      g.line([mx, my, mx + rx45, my - rx45], P.gold, 3.0, modeIn * 0.92, false, false, false, 10);
      drawGlowDot(g, mx + rx45, my - rx45, 5.5, P.gold, {a: modeIn, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{r = \\sigma\\sqrt{2c}}`, mx + rx45 + 16, my - rx45 - 24, 23, 'formula', {
        a: modeIn,
        align: 'left',
        glow: 8,
      });
    }

    // Center divider
    g.line([992, 140, 992, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT ANALYTICAL COLUMN (x in [1035..1860], center rCx = 1448)
    const rCx = 1448;

    // Step 1 (y = 178): Constant Joint Density Definition
    if (tContours > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\text{const}`,
        rCx,
        178,
        34,
        'formula',
        {color: P.white, a: clamp(tContours * 1.4), write: tContours, glow: 8},
      );
    }

    // Step 2 (y = 250): Strictly Monotonic Exponential Bridge
    if (tMonoExp > 0.008) {
      g.tex(
        `\\text{Constant prefactor} \\;\\&\\; \\text{strictly monotonic } \\exp(\\cdot)`,
        rCx,
        250,
        22,
        'formula',
        {color: P.gloss, a: ease(tMonoExp)},
      );
    }

    // Step 3 (y = 368): Hero Quadratic Contour Equation inside open velvet double rules
    if (tQuadEq > 0.008) {
      drawPolyBand(g, 1044, 306, 1852, 430, {
        fill: P.purple,
        fillAlpha: 0.11 * tQuadEq,
        a: tQuadEq,
      });
      drawVelvetRule(g, 1044, 1852, 304, P.purple, {a: tQuadEq * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1044, 1852, 432, P.purple, {a: tQuadEq * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{(x - \\mu_X)^2}{2\\sigma_X^2}} \\;+\\; \\textcolor{${P.gold}}{\\frac{(y - \\mu_Y)^2}{2\\sigma_Y^2}} = \\textcolor{${P.purple}}{c}`,
        rCx,
        368,
        34,
        'formula',
        {color: P.white, a: clamp(tQuadEq * 1.4), write: tQuadEq, glow: 10},
      );
    }

    // Step 4 (y = 516): Geometric Classification (phaseSwap: Axis-Aligned Ellipse -> Perfect Circle!)
    if (tEllipseId > 0.008 && modeOut > 0.005) {
      const aE = ease(tEllipseId) * modeOut;
      safeText(g, 'Axis-Aligned Ellipse', rCx, 496, 28, 'anchor', {
        color: P.purple,
        a: aE,
        weight: 700,
      });
      g.tex(
        `\\text{Centered at } (\\mu_X, \\mu_Y)`,
        rCx,
        552,
        24,
        'formula',
        {color: P.gloss, a: aE},
      );
      if (tAxisAlign > 0.008) {
        g.tex(
          `\\text{No } x y \\text{ cross term} \\;\\Longrightarrow\\; \\text{axes align with } x, y`,
          rCx,
          604,
          23,
          'formula',
          {color: P.white, a: ease(tAxisAlign) * modeOut, glow: 6},
        );
      }
    }
    if (modeIn > 0.005) {
      safeText(g, 'Equal Variances  ·  Perfect Circles', rCx, 496, 28, 'anchor', {
        color: P.gold,
        a: modeIn,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.cyan}}{\\sigma_X} = \\textcolor{${P.gold}}{\\sigma_Y} \\;\\Longrightarrow\\; (x - \\mu_X)^2 + (y - \\mu_Y)^2 = r^2`,
        rCx,
        556,
        25,
        'formula',
        {color: P.white, a: modeIn, glow: 8},
      );
    }

    // Step 5 (y = 640..815): Descending Height Slices vs Expanding Concentric Rings Gauge (SEG 10-11)
    if (tRipple > 0.008) {
      const aRp = ease(tRipple);
      drawVelvetRule(g, 1085, 1810, 616, P.axis, {a: aRp * 0.42, glow: 0});
      safeText(g, 'Lowering Elevation Slices Outward', rCx, 654, 23, 'anchor', {
        color: P.lightCyan,
        a: aRp,
        weight: 700,
      });

      // Clean descending height bars (drawn strictly with g.line, zero g.rect!)
      const barY = 740;
      const levels = [
        {x: 1170, col: P.gold, lbl: 'h_1', h: 56},
        {x: 1355, col: P.lightCyan, lbl: 'h_2', h: 38},
        {x: 1540, col: P.purple, lbl: 'h_3', h: 22},
        {x: 1725, col: P.blue, lbl: 'h_4', h: 10},
      ];
      levels.forEach((lv, i) => {
        const uL = ease(clamp(tRipple * 1.45 - i * 0.16));
        if (uL <= 0.01) return;
        const rDot = 8 + i * 5;
        drawRing(g, lv.x, barY, rDot, lv.col, {st: 2.2, a: uL * 0.92, glow: 6});
        drawGlowDot(g, lv.x, barY, 3.6, lv.col, {a: uL, glow: 6});
        g.tex(lv.lbl, lv.x, barY + 46, 22, 'formula', {color: lv.col, a: uL});
      });
      // Descending arrow across levels
      drawCalloutArc(g, [1205, 694], [1695, 706], {
        bend: -0.06,
        color: P.gloss,
        st: 1.8,
        a: aRp * 0.72,
        t: aRp,
        arrow: true,
      });
      g.tex(`\\text{Lower } h \\;\\Longleftrightarrow\\; \\text{Larger } c`, rCx, 824, 24, 'formula', {
        color: P.white,
        a: aRp * 0.94,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s27: HERO cinema3d STAGE #3 — The Three-Dimensional Gaussian Bell
  // frames=3788, speechFrames=3749, maxAnimFinish<=3734
  // --------------------------------------------------------------------------
  s27_3d_bivariate_bell: (g, b) => {
    const intro = b.intro(0.5);
    const tStage = onAt(b, 137, 80); // "Tsitsiklis[137] projects a 3D plot"
    const t1DBell = onAt(b, 466, 88); // "single[466] normal variable ... 1D bell-shaped curve"
    const tBellRise = onAt(b, 743, 180); // "In[743] two dimensions ... real 3D bell in ordinary space"
    const tPeak = onAt(b, 1183, 84); // "smooth[1183] peak rises directly over (mu_X, mu_Y)"
    const tZeroSym = onAt(b, 1591, 84); // "zero[1608] mean and equal variance ... origin (0, 0)"
    const tSliceHi = onAt(b, 2130, 74); // "high[2137]"
    const tSliceMid = onAt(b, 2178, 74); // "medium[2178]"
    const tSliceLo = onAt(b, 2221, 74); // "low[2221] elevations"
    const tProject = onAt(b, 2468, 120); // "contour[2468] ring and projects[2549] straight down onto floor plane"
    const tCrownFocus = onAt(b, 2740, 76); // "High[2718] near crown ... tight small circle"
    const tSkirtFocus = onAt(b, 3088, 96); // "flaring[3090] skirt ... wider contours ... decays to zero"
    const tEllipBridge = onAt(b, 3544, 130); // "intuition[3544] on those elliptical floor contours" (finishes 3674 <= 3734)

    // Smooth deterministic 3D camera orbit settling cleanly at f = 3420 (<< 3734, 0 late shimmer!)
    const tOrbit = onAt(b, 160, 3260);
    const yaw = mix(-0.74, -0.44, ease(tOrbit));
    const pitch = mix(0.47, 0.39, ease(tOrbit));

    const [meanOut, zeroIn] = phaseSwap(tZeroSym);

    // Top Hero Header
    safeText(g, 'The Three-Dimensional Gaussian Bell', 960, 62, 34, 'anchor', {
      color: P.purple,
      a: intro,
      weight: 700,
    });

    // ---- LEFT-CENTER HERO 3D STAGE (cinema3d.ts!) ----
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: 8.6,
      cx: 675,
      cy: 472,
      scale: 930,
      target: [0, 0, 0.78],
      lightDir: [0.42, -0.58, 0.70],
    });

    // Exact visual z-scale: peak f(0,0) = 1/(2pi) ≈ 0.15915 -> peak Z = 2.387 (sculptural 3D bell!)
    const Z_SCALE = 15.0;
    const zPeak = INV_2PI * Z_SCALE;

    // 3 Exact Horizontal Slicing Elevations (z_k = zPeak * exp(-r_k^2 / 2))
    const slices = [
      {r: 0.62, z: zPeak * Math.exp(-0.5 * 0.62 * 0.62), col: P.gold, t: tSliceHi, focus: tCrownFocus},
      {r: 1.24, z: zPeak * Math.exp(-0.5 * 1.24 * 1.24), col: P.lightCyan, t: tSliceMid, focus: 0},
      {r: 1.92, z: zPeak * Math.exp(-0.5 * 1.92 * 1.92), col: P.purple, t: tSliceLo, focus: tSkirtFocus},
    ];

    const aStage = clamp(intro * 0.4 + tStage * 0.6);

    // Floor Grid & 3D Axes
    drawGrid3D(g, cam, {
      xRange: [-2.6, 2.6],
      yRange: [-2.6, 2.6],
      z: 0,
      stepX: 0.8667,
      stepY: 0.8667,
      color: P.blue,
      borderColor: P.cyan,
      a: aStage * 0.26,
      borderAlpha: aStage * 0.58,
      st: 1.0,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.75, 2.75],
      yRange: [-2.75, 2.75],
      zRange: [0, 2.75],
      origin: [-2.6, -2.6, 0],
      ticks: 0,
      color: P.gloss,
      a: aStage * 0.86,
      st: 2.0,
    });

    // Crisp 3D Axis Tip Labels (safely clamped inside canvas)
    const pAxX = cam.project([3.05, -2.6, 0]);
    const pAxY = cam.project([-2.6, 3.05, 0]);
    const pAxZ = cam.project([-2.6, -2.6, 2.98]);
    if (pAxX.visible) g.tex(`x`, Math.min(1260, pAxX.x), Math.min(820, pAxX.y), 24, 'formula', {color: P.cyan, a: aStage});
    if (pAxY.visible) g.tex(`y`, Math.max(85, pAxY.x), Math.min(820, pAxY.y), 24, 'formula', {color: P.gold, a: aStage});
    if (pAxZ.visible) {
      g.tex(`f_{X,Y}(x,y)`, Math.max(120, pAxZ.x - 42), Math.max(120, pAxZ.y - 14), 22, 'formula', {
        color: P.purple,
        a: aStage * 0.94,
      });
    }

    // Floor Projected Concentric Contour Rings (z = 0, drawn beneath surface so bell hovers above!)
    const uProj = ease(tProject);
    if (uProj > 0.008) {
      slices.forEach((sl) => {
        const aSl = ease(sl.t) * uProj;
        if (aSl <= 0.008) return;
        const floorPts: Vec3[] = [];
        const segs = 64;
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2;
          floorPts.push([sl.r * Math.cos(th), sl.r * Math.sin(th), 0.01]);
        }
        drawCurve3D(g, cam, floorPts, sl.col, {
          st: mix(2.6, 4.0, ease(sl.focus)),
          a: aSl * 0.95,
          glow: mix(6, 14, ease(sl.focus)),
          main: true,
        });
      });
    }

    // 1D Bell-Shaped Profile Curve along y = 0 (SEG 02: rises first, then blooms into full 3D bell!)
    const uBell = ease(tBellRise);
    if (t1DBell > 0.008) {
      const a1D = ease(t1DBell) * mix(1.0, 0.35, uBell);
      const profPts: Vec3[] = [];
      for (let i = 0; i <= 56; i++) {
        const xv = mix(-2.55, 2.55, i / 56);
        profPts.push([xv, 0, bivariateStdNormal(xv, 0) * Z_SCALE * ease(t1DBell)]);
      }
      drawCurve3D(g, cam, profPts, P.cyan, {st: 3.6, a: a1D, glow: 12, main: true});
    }

    // Unified Painter-Sorted 3D Surfaces: Bivariate Gaussian Bell + 3 Translucent Horizontal Slicing Planes!
    if (uBell > 0.008) {
      const surfaces: Surface3DSpec[] = [
        {
          fn: (u, v) => bivariateStdNormal(u, v) * Z_SCALE * uBell,
          uRange: [-2.55, 2.55],
          vRange: [-2.55, 2.55],
          opts: {
            nu: 26,
            nv: 26,
            color: P.purple,
            color2: P.cyan,
            wireColor: P.lightCyan,
            wireSt: 0.56,
            a: mix(0.76, 0.52, clamp(tSliceHi * 0.65)) * uBell,
            shadeStrength: 0.52,
            yMaxScreen: 874,
            main: true,
          },
        },
      ];

      // Add translucent horizontal slicing planes intersecting the bell cleanly in unified depth order!
      slices.forEach((sl) => {
        const aPl = ease(sl.t);
        if (aPl <= 0.008) return;
        const span = Math.min(2.45, sl.r + 0.55);
        surfaces.push({
          fn: (u, v) => [u, v, sl.z],
          uRange: [-span, span],
          vRange: [-span, span],
          opts: {
            nu: 8,
            nv: 8,
            color: sl.col,
            wireColor: sl.col,
            wireSt: 0.35,
            a: aPl * mix(0.16, 0.24, ease(sl.focus)),
            shadeStrength: 0.15,
            yMaxScreen: 874,
            main: false,
          },
        });
      });

      drawSurfaces3D(g, cam, surfaces);
    }

    // Luminous 3D Intersection Contour Rings + Vertical Projection Drop Filaments (arrow=false!)
    slices.forEach((sl) => {
      const aSl = ease(sl.t);
      if (aSl <= 0.008) return;
      const ring3D: Vec3[] = [];
      const segs = 64;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        ring3D.push([sl.r * Math.cos(th), sl.r * Math.sin(th), sl.z]);
      }
      drawCurve3D(g, cam, ring3D, sl.col, {
        st: mix(3.2, 4.4, ease(sl.focus)),
        a: aSl,
        glow: mix(10, 16, ease(sl.focus)),
        main: true,
      });

      // Vertical dashed drop filaments projecting elevated contour ring down onto floor plane
      if (uProj > 0.008) {
        for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
          const px3 = sl.r * Math.cos(ang);
          const py3 = sl.r * Math.sin(ang);
          const pTop = cam.project([px3, py3, sl.z]);
          const pBot = cam.project([px3, py3, mix(sl.z, 0.01, uProj)]);
          if (pTop.visible && pBot.visible) {
            g.line([pTop.x, pTop.y, pBot.x, pBot.y], sl.col, 1.4, aSl * uProj * 0.56, false, false, true);
          }
        }
      }
    });

    // Peak Apex Beacon -> Straight Down to Floor Mean Origin
    if (tPeak > 0.008) {
      const aPk = ease(tPeak);
      const pApex = cam.project([0, 0, zPeak * uBell]);
      const pFloor = cam.project([0, 0, 0]);
      if (pApex.visible && pFloor.visible) {
        g.line([pApex.x, pApex.y, pFloor.x, pFloor.y], P.gold, 2.2, aPk * 0.85, false, false, true, 8);
        drawGlowDot(g, pApex.x, pApex.y, 7.0, P.gold, {a: aPk, glow: 14, main: true});
        drawRing(g, pApex.x, pApex.y, 13, P.white, {st: 2.0, a: aPk * 0.8, glow: 8});
        drawGlowDot(g, pFloor.x, pFloor.y, 5.8, P.gold, {a: aPk, glow: 10});
      }
    }

    // ---- RIGHT ANALYTICAL SIDEBAR (x in [1330..1865], center rCx = 1598) ----
    g.line([1298, 135, 1298, 845], P.axis, 1.3, intro * 0.4, false, false, true);
    const rCx = 1598;

    // Row 1 (y = 186): Peak Location & Symmetry Equation (phaseSwap: general mean -> origin (0,0)!)
    if (tPeak > 0.008 && meanOut > 0.005) {
      g.tex(`\\text{Peak over }\\; (\\textcolor{${P.cyan}}{\\mu_X},\\,\\textcolor{${P.gold}}{\\mu_Y})`, rCx, 186, 28, 'formula', {
        color: P.white,
        a: clamp(tPeak * 1.4) * meanOut,
        write: tPeak,
        glow: 8,
      });
    }
    if (zeroIn > 0.005) {
      g.tex(`\\mu_X = \\mu_Y = 0, \\quad \\sigma_X = \\sigma_Y`, rCx, 168, 25, 'formula', {
        color: P.gold,
        a: zeroIn,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.purple}}{f_{X,Y}} = \\frac{1}{2\\pi\\sigma^2}\\,e^{-\\frac{x^2 + y^2}{2\\sigma^2}}`, rCx, 232, 27, 'formula', {
        color: P.white,
        a: zeroIn,
        glow: 8,
      });
    }

    // Row 2 (y = 325..590): Three Slicing Elevations Legend (High / Medium / Low)
    if (tSliceHi > 0.008) {
      drawVelvetRule(g, 1340, 1850, 294, P.axis, {a: ease(tSliceHi) * 0.45, glow: 0});
      safeText(g, 'Horizontal Slicing Planes', rCx, 330, 24, 'anchor', {
        color: P.white,
        a: ease(tSliceHi),
        weight: 700,
      });

      const legItems = [
        {y: 396, col: P.gold, title: 'High  ·  Tight Crown Ring', t: tSliceHi, focus: tCrownFocus, r: 9},
        {y: 468, col: P.lightCyan, title: 'Medium  ·  Mid-Bell Ring', t: tSliceMid, focus: 0, r: 14},
        {y: 540, col: P.purple, title: 'Low  ·  Wide Flaring Skirt', t: tSliceLo, focus: tSkirtFocus, r: 19},
      ];
      legItems.forEach((it) => {
        const aIt = ease(it.t);
        if (aIt <= 0.008) return;
        const boost = ease(it.focus);
        drawRing(g, 1378, it.y, it.r, it.col, {st: mix(2.2, 3.2, boost), a: aIt, glow: mix(6, 14, boost)});
        safeText(g, it.title, 1422, it.y, 22, 'anchor', {
          color: it.col,
          a: aIt * mix(0.84, 1.0, boost),
          align: 'left',
          weight: 700,
        });
      });
    }

    // Row 3 (y = 638..825): Exponential Decay & Elliptical Contours Bridge (SEG 09-10)
    if (tSkirtFocus > 0.008) {
      drawVelvetRule(g, 1340, 1850, 602, P.axis, {a: ease(tSkirtFocus) * 0.42, glow: 0});
      g.tex(`r \\to \\infty \\;\\Longrightarrow\\; f_{X,Y} \\to 0`, rCx, 650, 25, 'formula', {
        color: P.gloss,
        a: ease(tSkirtFocus),
      });
    }
    if (tEllipBridge > 0.008) {
      const aBr = ease(tEllipBridge);
      // Clean elliptical preview thumbnail hinting at unequal variances next!
      const ex = rCx;
      const ey = 758;
      for (const k of [0.42, 0.72, 1.0]) {
        const pts = rotatedEllipsePts(ex, ey, 118 * k, 52 * k, 0, 56, aBr);
        g.path(pts, P.purple, 2.2, aBr * 0.85, false, false, 6);
      }
      drawGlowDot(g, ex, ey, 4.5, P.gold, {a: aBr, glow: 8});
      safeText(g, 'Unequal Variances?', rCx, 836, 22, 'anchor', {
        color: P.gold,
        a: aBr,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s28: QUESTION HOLD #3 — Reading Variances From Elliptical Contours
  // kind="question", frames=3739, speechFrames=3739, holdFrames=180
  // - STRICTLY frozen via bLock at freezeF = row.frames - 15 (3724) -> 0 shimmer!
  // - Timer zone (860..1060, 760..895) & subtitle zone (y>=885) 100% SPOTLESS #000000!
  // - NEVER draws custom countdown arc! ALL 3 options 100% neutral & unbiased!
  // --------------------------------------------------------------------------
  s28_ellipse_variance_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3724: 100% frozen before speechEnd & across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tCenter = onAt(bLock, 415, 66); // "independent[415] normal centered at (mu_X, mu_Y)"
    const tEllipses = onAt(bLock, 750, 96); // "nested[750] axis-aligned contour ellipses across (x, y) plane"
    const tWideNarrow = onAt(bLock, 1088, 84); // "stretches[1088] wider along x and narrows along y"
    const tWalkRing = onAt(bLock, 1489, 260); // single ring constant density walk (1489..1749)
    const tCompareEN = onAt(bLock, 1848, 86); // "Compare[1848] far eastern point against northernmost point"
    const tDenoms = onAt(bLock, 2416, 76); // "Cross[2416] check ... ellipse denominators 2sigma_X^2 and 2sigma_Y^2"
    const tPromptSwap = onAt(bLock, 3223, 62); // "For[3223] horizontally stretched ellipses which holds?"
    const tOptA = onAt(bLock, 3372, 56); // finishes 3428 << 3724
    const tOptB = onAt(bLock, 3574, 56); // finishes 3630 << 3724
    const tOptC = onAt(bLock, 3654, 54); // finishes 3708 << 3724!

    const [hOut, hIn] = phaseSwap(tPromptSwap);

    // Top Hero Question Header (y = 70)
    if (intro > 0.005 && hOut > 0.005) {
      safeText(g, 'Contour Question  ·  Unequal Variances', 960, 70, 34, 'anchor', {
        color: P.gold,
        a: intro * hOut,
        weight: 700,
      });
    }
    if (hIn > 0.005) {
      g.tex(
        `\\text{Horizontally stretched ellipses: which variance relation holds?}`,
        960,
        70,
        34,
        'formula',
        {color: P.white, a: hIn, glow: 10},
      );
    }

    // ---- LEFT HERO STAGE: 1:1 Isometric (x, y) Plane strictly inside x in [125..1015], y in [145..735]! ----
    // Leaves (860..1060, 760..895) 100% SPOTLESS #000000!
    const cx = 560;
    const cy = 448;
    const halfW = 395;
    const halfH = 262;
    const pxU = 104; // EXACT 1:1 isometric pixel-per-unit scale

    drawCenteredAxes(g, cx, cy, halfW, halfH, {
      a: intro * 0.92,
      gridStep: 52,
      gridAlpha: 0.08,
    });

    const mx = cx + 18;
    const my = cy - 12;

    // Horizontally stretched ellipses: exact analytical ratio sigX : sigY = 1.62 : 0.74 (2.19 : 1)
    const sigX = 1.62;
    const sigY = 0.74;
    const ringKs = [0.68, 1.24, 1.78];

    if (tEllipses > 0.008) {
      ringKs.forEach((k, idx) => {
        const uR = ease(clamp(tEllipses * 1.4 - idx * 0.16));
        if (uR <= 0.01) return;
        const rx = sigX * k * pxU;
        const ry = sigY * k * pxU;
        const pts = rotatedEllipsePts(mx, my, rx, ry, 0, 88, uR);
        if (idx === 0) {
          g.poly(pts, {fill: P.purple, fillAlpha: 0.10 * uR, a: uR, st: 0, main: false});
        }
        g.path(
          pts,
          P.purple,
          idx === 1 ? 3.8 : 2.6,
          uR * (idx === 1 ? 0.98 : 0.74),
          idx === 1,
          false,
          idx === 1 ? 12 : 6,
        );
      });
    }

    // Mean center point (mu_X, mu_Y) — tucked cleanly in the open annulus clear of both inner & middle ellipses
    if (tCenter > 0.008) {
      const aC = ease(tCenter);
      drawGlowDot(g, mx, my, 6.2, P.gold, {a: aC, glow: 12, main: true});
      g.tex(`(\\mu_X, \\mu_Y)`, cx - 66, cy + 50, 20, 'formula', {color: P.white, a: aC * 0.92});
    }

    // Middle ring reference radii (k = 1.24)
    const rxMid = sigX * 1.24 * pxU; // ~208.9px
    const ryMid = sigY * 1.24 * pxU; // ~95.4px

    // Subtle double-headed width/height guide cues (neutral styling!)
    if (tWideNarrow > 0.008) {
      const aWN = ease(tWideNarrow) * offAt(bLock, 1820, 48);
      if (aWN > 0.008) {
        drawBrace(g, mx - rxMid, mx + rxMid, my + ryMid + 14, {dir: 'down', depth: 13, color: P.gloss, st: 2.0, a: aWN});
        safeText(g, 'wide', mx, my + ryMid + 50, 21, 'anchor', {color: P.gloss, a: aWN, weight: 700});
        drawVerticalBrace(g, mx - rxMid - 14, my - ryMid, my + ryMid, {dir: 'left', depth: 12, color: P.gloss, st: 2.0, a: aWN});
        safeText(g, 'narrow', mx - rxMid - 64, my, 21, 'anchor', {color: P.gloss, a: aWN, weight: 700});
      }
    }

    // Single-ring constant-density orbit dot gliding once smoothly to Easternmost point (finishes f=1749)
    if (tWalkRing > 0.008) {
      const aW = ease(clamp(tWalkRing * 4));
      const ang = mix(-Math.PI * 1.5, 0, ease(tWalkRing)); // ends smoothly at angle 0 (far Eastern point!)
      const wx = mx + rxMid * Math.cos(ang);
      const wy = my - ryMid * Math.sin(ang);
      drawGlowDot(g, wx, wy, 7.2, P.gold, {a: aW, glow: 14, main: true});
      drawRing(g, wx, wy, 12, P.white, {st: 2.0, a: aW * 0.85, glow: 8});
      g.tex(`f_{X,Y} = \\text{const}`, mx + rxMid + 54, my - ryMid - 34, 22, 'formula', {
        color: P.purple,
        a: aW * 0.94,
        glow: 6,
      });
    }

    // Equal-weight comparison: Far Eastern Point vs Northernmost Point on the SAME contour!
    if (tCompareEN > 0.008) {
      const aEN = ease(tCompareEN);
      const ex = mx + rxMid;
      const ey = my;
      const nx = mx;
      const ny = my - ryMid;

      // Dashed distance lines (arrow = false!) — both rendered identically neutral in white/gloss!
      g.line([mx, my, mix(mx, ex, aEN), ey], P.white, 2.4, aEN * 0.85, false, false, true, 6);
      g.line([mx, my, nx, mix(my, ny, aEN)], P.white, 2.4, aEN * 0.85, false, false, true, 6);

      drawGlowDot(g, ex, ey, 7.0, P.gold, {a: aEN, glow: 14, main: true});
      drawGlowDot(g, nx, ny, 7.0, P.gold, {a: aEN, glow: 14, main: true});
      drawRing(g, nx, ny, 12, P.white, {st: 2.0, a: aEN * 0.85, glow: 8});

      safeText(g, 'East', ex + 42, ey - 18, 22, 'anchor', {color: P.white, a: aEN, weight: 700});
      safeText(g, 'North', nx + 20, ny - 6, 22, 'anchor', {color: P.white, a: aEN, align: 'left', weight: 700});
    }

    // ---- RIGHT ANALYTICAL PROMPT & 3 COMPLETELY NEUTRAL OPTIONS (strictly x >= 1115, y <= 730!) ----
    g.line([1072, 145, 1072, 735], P.axis, 1.3, intro * 0.42, false, false, true);
    const rCx = 1472;

    if (tCenter > 0.008) {
      g.tex(`X, Y \\;\\text{independent Normals}`, rCx, 190, 27, 'formula', {
        color: P.gloss,
        a: ease(tCenter),
      });
    }

    if (tDenoms > 0.008) {
      drawVelvetRule(g, 1135, 1810, 240, P.axis, {a: ease(tDenoms) * 0.42, glow: 0});
      g.tex(
        `\\frac{(x - \\mu_X)^2}{\\textcolor{${P.gold}}{2\\sigma_X^2}} \\;+\\; \\frac{(y - \\mu_Y)^2}{\\textcolor{${P.gold}}{2\\sigma_Y^2}} = c`,
        rCx,
        312,
        34,
        'formula',
        {color: P.white, a: clamp(tDenoms * 1.4), write: tDenoms, glow: 8},
      );
      drawVelvetRule(g, 1135, 1810, 386, P.axis, {a: ease(tDenoms) * 0.42, glow: 0});
    }

    // THREE 100% NEUTRAL, SYMMETRICALLY STYLED OPTIONS (ZERO SPOILERS! Strictly y <= 695 & x >= 1150!)
    if (tOptA > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(A)}}\\qquad \\sigma_X^2 > \\sigma_Y^2`,
        rCx,
        466,
        36,
        'formula',
        {color: P.white, a: clamp(tOptA * 1.4), write: tOptA, glow: 8},
      );
    }
    if (tOptB > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(B)}}\\qquad \\sigma_Y^2 > \\sigma_X^2`,
        rCx,
        558,
        36,
        'formula',
        {color: P.white, a: clamp(tOptB * 1.4), write: tOptB, glow: 8},
      );
    }
    if (tOptC > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(C)}}\\qquad \\sigma_X^2 = \\sigma_Y^2`,
        rCx,
        650,
        36,
        'formula',
        {color: P.white, a: clamp(tOptC * 1.4), write: tOptC, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s29: Resolution (sigma_X^2 > sigma_Y^2) & Tilted Dependent Normals Bridge
  // frames=3683, speechFrames=3644, maxAnimFinish<=3629
  // --------------------------------------------------------------------------
  s29_ellipse_and_tilted_normals: (g, b) => {
    const intro = b.intro(0.5);
    const tConfirm = onAt(b, 108, 72); // "unambiguously[108] mean sigma_X^2 > sigma_Y^2"
    const tExcursion = onAt(b, 498, 76); // "large[500] excursion in X ... smaller excursion in Y"
    const tSemiAxes = onAt(b, 916, 76); // "horizontal[916] semi-axes scale with sigma_X ... vertical with sigma_Y"
    const tVertMorph = onAt(b, 1337, 135); // "If sigma_Y^2 were larger ... elongate vertically[1573]"
    const tPhaseRotate = onAt(b, 1678, 74); // "Tsitsiklis[1678] rotates the picture -> seed for covariance"
    const tSquashTilt = onAt(b, 1970, 260); // "squashing[1970] bell along one side and rotating diagonally[2250]"
    const tDiagAxis = onAt(b, 2329, 76); // "tilt[2424] upward from lower-left to upper-right"
    const tIndepQ = onAt(b, 2698, 72); // "when contours tilt diagonally can X and Y still be independent?"
    const tNoDep = onAt(b, 2965, 76); // "No[2965] larger X systematically predicts larger Y"
    const tBridge = onAt(b, 3282, 86); // "Tilted[3282] bells signal dependent normals -> closure then covariance" (finishes 3368 <= 3629)

    const [p1Out, p2In] = phaseSwap(tPhaseRotate);

    // Top Hero Header (phaseSwap)
    if (intro > 0.005 && p1Out > 0.005) {
      g.tex(
        `\\text{Horizontally Stretched} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\sigma_X^2 > \\sigma_Y^2}`,
        960,
        66,
        36,
        'formula',
        {color: P.white, a: intro * p1Out, glow: 12},
      );
    }
    if (p2In > 0.005) {
      g.tex(
        `\\text{Tilted Ellipses} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{\\text{Dependent Normals}}`,
        960,
        66,
        36,
        'formula',
        {color: P.white, a: p2In, glow: 12},
      );
    }

    // ---- LEFT 1:1 ISOMETRIC STAGE (cx = 540, cy = 492) ----
    const cx = 540;
    const cy = 492;
    const halfW = 390;
    const halfH = 310;
    const pxU = 108;

    drawCenteredAxes(g, cx, cy, halfW, halfH, {
      a: intro * 0.92,
      gridStep: 54,
      gridAlpha: 0.08,
    });

    // Smooth continuous shape choreography:
    // Stage 1 (0..1337): Horizontal ellipse (1.64, 0.74, theta=0)
    // Stage 2 (1337..1970): Vertical contrast (0.74, 1.64, theta=0)
    // Stage 3 (1970..2230): Squashed & rotated diagonally +40 deg (1.76, 0.60, theta=0.70 rad)
    const uVert = ease(tVertMorph);
    const uTilt = ease(tSquashTilt);

    const sigX12 = mix(1.64, 0.74, uVert);
    const sigY12 = mix(0.74, 1.64, uVert);
    const curA = mix(sigX12, 1.76, uTilt);
    const curB = mix(sigY12, 0.60, uTilt);
    const curTheta = mix(0, 0.70, uTilt); // +40.1 deg (lower-left -> upper-right!)

    // Smooth dual-layer color crossfade (P.purple -> P.coral, ZERO ternary snap!)
    const [aPurp, aCor] = crossfade(tSquashTilt);
    const ringKs = [0.64, 1.18, 1.72];

    ringKs.forEach((k, idx) => {
      const rx = curA * k * pxU;
      const ry = curB * k * pxU;
      const pts = rotatedEllipsePts(cx, cy, rx, ry, curTheta, 88, 1);
      const st = idx === 1 ? 3.8 : 2.6;
      const baseA = intro * (idx === 1 ? 0.98 : 0.72);
      if (aPurp > 0.008) {
        if (idx === 0) g.poly(pts, {fill: P.purple, fillAlpha: 0.12 * aPurp, a: intro * aPurp, st: 0, main: false});
        g.path(pts, P.purple, st, baseA * aPurp, idx === 1, false, idx === 1 ? 12 : 6);
      }
      if (aCor > 0.008) {
        if (idx === 0) g.poly(pts, {fill: P.coral, fillAlpha: 0.14 * aCor, a: intro * aCor, st: 0, main: false});
        g.path(pts, P.coral, st, baseA * aCor, idx === 1, false, idx === 1 ? 12 : 6);
      }
    });

    drawGlowDot(g, cx, cy, 6.0, P.gold, {a: intro, glow: 10});

    // Phase 1 Excursion & Semi-Axis Measurements on Middle Ring (fade smoothly BEFORE vertical morph!)
    const aMeas = ease(tExcursion) * offAt(b, 1300, 44);
    if (aMeas > 0.008) {
      const rxM = 1.64 * 1.18 * pxU;
      const ryM = 0.74 * 1.18 * pxU;
      g.line([cx, cy, cx + rxM, cy], P.cyan, 3.2, aMeas, false, false, false, 8);
      drawGlowDot(g, cx + rxM, cy, 6.4, P.cyan, {a: aMeas, glow: 12});
      g.line([cx, cy, cx, cy - ryM], P.gold, 3.2, aMeas, false, false, false, 8);
      drawGlowDot(g, cx, cy - ryM, 6.4, P.gold, {a: aMeas, glow: 12});

      if (tSemiAxes > 0.008) {
        const aSA = ease(tSemiAxes) * offAt(b, 1300, 44);
        drawBrace(g, cx + 4, cx + rxM - 4, cy + 10, {dir: 'down', depth: 12, color: P.cyan, st: 2.0, a: aSA});
        g.tex(`\\textcolor{${P.cyan}}{\\sigma_X\\sqrt{2c}}`, cx + rxM * 0.52, cy + 48, 22, 'formula', {a: aSA});
        drawVerticalBrace(g, cx - 12, cy - ryM + 4, cy - 4, {dir: 'left', depth: 12, color: P.gold, st: 2.0, a: aSA});
        g.tex(`\\textcolor{${P.gold}}{\\sigma_Y\\sqrt{2c}}`, cx - 84, cy - ryM * 0.5, 22, 'formula', {a: aSA});
      }
    }

    // Phase 2 Tilted Principal Diagonal Axis (arrow = false!) + Conditional Prediction Probes (large X -> large Y!)
    if (tDiagAxis > 0.008) {
      const aDg = ease(tDiagAxis);
      const lenD = 320 * aDg;
      const dxD = Math.cos(0.70) * lenD;
      const dyD = Math.sin(0.70) * lenD;
      g.line([cx - dxD, cy + dyD, cx + dxD, cy - dyD], P.coral, 2.0, aDg * 0.65, false, false, true);
    }

    if (tNoDep > 0.008) {
      const aPr = ease(tNoDep);
      // Conditional vertical slice at large positive x_0 -> hits ellipse center-line at large positive y_0!
      const xProbe = 1.65 * pxU;
      const yProbe = xProbe * Math.tan(0.70) * 0.86; // conditional mean E[Y | X = xProbe] along tilted ridge!
      const pxS = cx + xProbe;
      const pyS = cy - yProbe;

      // Vertical dashed cyan slice from x-axis up to tilted ridge, bouncing horizontally to gold y-axis!
      g.line([pxS, cy, pxS, mix(cy, pyS, aPr)], P.cyan, 2.6, aPr * 0.9, false, false, true, 8);
      drawGlowDot(g, pxS, cy, 6.2, P.cyan, {a: aPr, glow: 10});
      g.tex(`\\text{large } x`, pxS, cy + 32, 22, 'formula', {color: P.cyan, a: aPr});

      const aH = ease(clamp(tNoDep * 1.4 - 0.3));
      if (aH > 0.008) {
        g.line([pxS, pyS, mix(pxS, cx, aH), pyS], P.gold, 2.6, aH * 0.92, false, false, true, 8);
        drawGlowDot(g, pxS, pyS, 7.0, P.coral, {a: aH, glow: 14, main: true});
        drawGlowDot(g, cx, pyS, 6.4, P.gold, {a: aH, glow: 12});
        g.tex(`\\text{large } y`, cx - 64, pyS, 22, 'formula', {color: P.gold, a: aH});
      }
    }

    // Center divider
    g.line([992, 140, 992, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT STAGE (x in [1035..1855], center rCx = 1445) ----
    const rCx = 1445;

    // Right Phase 1 (SEG 01..04): Answer Confirmation & Vertical Contrast
    if (tConfirm > 0.008 && p1Out > 0.005) {
      const a1 = ease(tConfirm) * p1Out;
      drawPolyBand(g, 1085, 174, 1805, 266, {fill: P.green, fillAlpha: 0.12 * a1, a: a1});
      drawVelvetRule(g, 1085, 1805, 172, P.green, {a: a1 * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1085, 1805, 268, P.green, {a: a1 * 0.88, glow: 8});
      drawCheckMark(g, 1306, 220, 18, P.green, {st: 3.2, a: a1, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\sigma_X^2 > \\sigma_Y^2}`, rCx + 24, 220, 42, 'formula', {
        a: a1,
        glow: 12,
      });

      if (tExcursion > 0.008) {
        const aEx = ease(tExcursion) * p1Out;
        g.tex(
          `\\text{Equal density: }\\; \\text{large } \\Delta X \\;\\Longleftrightarrow\\; \\text{small } \\Delta Y`,
          rCx,
          354,
          24,
          'formula',
          {color: P.white, a: aEx, glow: 6},
        );
      }
      if (tSemiAxes > 0.008) {
        const aSA = ease(tSemiAxes) * p1Out;
        g.tex(
          `a_x = \\textcolor{${P.cyan}}{\\sigma_X}\\sqrt{2c}, \\qquad a_y = \\textcolor{${P.gold}}{\\sigma_Y}\\sqrt{2c}`,
          rCx,
          468,
          29,
          'formula',
          {color: P.white, a: aSA, glow: 8},
        );
      }
      if (tVertMorph > 0.008) {
        const aV = ease(tVertMorph) * p1Out;
        drawVelvetRule(g, 1110, 1780, 560, P.axis, {a: aV * 0.45, glow: 0});
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma_Y^2 > \\sigma_X^2} \\;\\Longrightarrow\\; \\text{Vertically Elongated}`,
          rCx,
          640,
          27,
          'formula',
          {color: P.white, a: aV, glow: 8},
        );
      }
    }

    // Right Phase 2 (SEG 05..10): Rotation Breaks Independence -> Bridge to Covariance!
    if (p2In > 0.005) {
      safeText(g, 'Squash & Rotate Diagonally', rCx, 198, 28, 'anchor', {
        color: P.coral,
        a: p2In,
        weight: 700,
      });
      g.tex(`\\text{Principal axes no longer align with } x, y`, rCx, 260, 24, 'formula', {
        color: P.gloss,
        a: p2In * ease(tDiagAxis),
      });

      if (tIndepQ > 0.008) {
        drawVelvetRule(g, 1085, 1805, 314, P.axis, {a: ease(tIndepQ) * 0.42, glow: 0});
        g.tex(`\\text{Can } X \\text{ and } Y \\text{ still be independent?}`, rCx, 368, 27, 'formula', {
          color: P.white,
          a: clamp(tIndepQ * 1.4),
          write: tIndepQ,
        });
      }

      if (tNoDep > 0.008) {
        const aN = ease(tNoDep);
        drawPolyBand(g, 1085, 424, 1805, 558, {fill: P.coral, fillAlpha: 0.12 * aN, a: aN});
        drawVelvetRule(g, 1085, 1805, 422, P.coral, {a: aN * 0.88, double: true, glow: 8});
        drawVelvetRule(g, 1085, 1805, 560, P.coral, {a: aN * 0.88, glow: 8});
        drawCross(g, 1216, 472, 16, P.coral, {st: 3.4, a: aN, glow: 10});
        g.tex(`\\textcolor{${P.coral}}{\\text{No!}} \\quad \\text{Large } X \\text{ predicts large } Y`, rCx + 28, 472, 29, 'formula', {
          color: P.white,
          a: aN,
          glow: 10,
        });
        g.tex(`\\text{Nonzero } \\textcolor{${P.coral}}{x\\,y} \\text{ cross term in exponent}`, rCx, 528, 24, 'formula', {
          color: P.gloss,
          a: aN,
        });
      }

      if (tBridge > 0.008) {
        const aBr = ease(tBridge);
        g.tex(
          `\\textcolor{${P.green}}{X + Y \\text{ Closure}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\mathrm{cov}(X, Y)}`,
          rCx,
          686,
          30,
          'formula',
          {color: P.white, a: clamp(tBridge * 1.4), write: tBridge, glow: 10},
        );
        safeText(g, 'Sum of Independent Normals', rCx, 760, 23, 'gloss', {
          color: P.green,
          a: aBr * 0.92,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s30: Convolving Two Independent Gaussian Bells (Completing the Square)
  // frames=4625, speechFrames=4586, maxAnimFinish<=4571
  // --------------------------------------------------------------------------
  s30_convolving_two_normals: (g, b) => {
    const intro = b.intro(0.5);
    const tZeroMean = onAt(b, 578, 68); // "set[578] both means to zero first"
    const tSetup = onAt(b, 719, 76); // "X ~ N(0, sigma_X^2), Y ~ N(0, sigma_Y^2)"
    const tSeekW = onAt(b, 1310, 68); // "exact[1310] density f_W(w) for W = X + Y"
    const tConvInt = onAt(b, 1672, 74); // "Plug[1672] both normal densities into continuous convolution integral"
    const tSlide1 = onAt(b, 1745, 780); // smooth flip-slide sweep w: -3.2 -> +1.15 (settles 2525)
    const tExpMerge = onAt(b, 1987, 74); // phaseSwap -> "merges[2070] -x^2/(2sigma_X^2) - (w-x)^2/(2sigma_Y^2)"
    const tCompSq = onAt(b, 2816, 74); // "complete[2816] the square in x while treating w as fixed"
    const tSplitExp = onAt(b, 3049, 76); // "separates[3094] cleanly into pure w term & perfect square in x"
    const tPullOut = onAt(b, 3553, 80); // "pure w exponential pulls[3553] outside the integral"
    const tSlide2 = onAt(b, 3472, 840); // completes convolution sweep w: +1.15 -> +3.40 (settles 4312)
    const tConstInt = onAt(b, 4051, 76); // "remaining[4051] Gaussian integral over x evaluates to clean constant"
    const tFinalPdf = onAt(b, 4274, 86); // "leaving[4274] exact normal density variance sigma_X^2 + sigma_Y^2" (finishes 4360 <= 4571)

    const [intOut, mergedIn] = phaseSwap(tExpMerge);

    // Exact Analytical Gaussian Convolution Parameters (1:1 Shared Vertical Scale!)
    // sigX = 0.85 (peak 0.4693), sigY = 1.10 (peak 0.3627)
    // => sigW = sqrt(0.85^2 + 1.10^2) = 1.39014 (peak 0.2870)
    const sigX = 0.85;
    const sigY = 1.10;
    const sigW = Math.hypot(sigX, sigY);
    const wCur = mix(mix(-3.2, 1.15, ease(tSlide1)), 3.4, ease(tSlide2));

    // Top Hero Header
    g.tex(
      `\\text{Normal Convolution: }\\; \\textcolor{${P.green}}{W} = \\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{Y} \\qquad (\\mu_X = \\mu_Y = 0)`,
      960,
      64,
      33,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // ---- LEFT COLUMN: Twin x-Aligned Continuous Convolution Plots (x in [125..845]) ----
    const axTop = createAxes2D({
      x0: 125,
      x1: 845,
      y0: 422,
      y1: 185,
      xRange: [-4.4, 4.4],
      yRange: [0, 0.54],
    });
    const axBot = createAxes2D({
      x0: 125,
      x1: 845,
      y0: 785,
      y1: 548,
      xRange: [-4.4, 4.4],
      yRange: [0, 0.54],
    });

    // Upper Plot: Stationary f_X(x) & Sliding Flipped f_Y(w - x) + Live Overlap Product
    drawAxes2D(g, axTop, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.line([axTop.px(0), axTop.y0, axTop.px(0), axTop.y1], P.axis, 1.3, intro * 0.5, false, false, true);
    g.tex(`x`, axTop.x1 + 26, axTop.y0, 23, 'formula', {color: P.cyan, a: intro * 0.92});
    g.tex(`0`, axTop.px(0), axTop.y0 + 24, 20, 'formula', {color: P.gloss, a: intro * 0.88});

    if (tSetup > 0.008) {
      const aS = ease(tSetup);
      // Stationary cyan bell f_X(x)
      drawAreaUnder(g, axTop, (x) => normalPdf(x, 0, sigX) * aS, -4.2, 4.2, P.cyan, {
        fillAlpha: 0.16 * aS,
        a: aS,
      });
      drawCurve2D(g, axTop, (x) => normalPdf(x, 0, sigX) * aS, {
        xMin: -4.2,
        xMax: 4.2,
        color: P.cyan,
        st: 3.4,
        a: aS,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axTop.px(-1.65), axTop.py(0.45), 23, 'formula', {a: aS, glow: 6});
    }

    if (tConvInt > 0.008) {
      const aC = ease(tConvInt);
      // Sliding gold bell f_Y(w - x) centered at x = wCur
      drawAreaUnder(g, axTop, (x) => normalPdf(wCur - x, 0, sigY) * aC, -4.2, 4.2, P.gold, {
        fillAlpha: 0.14 * aC,
        a: aC,
      });
      drawCurve2D(g, axTop, (x) => normalPdf(wCur - x, 0, sigY) * aC, {
        xMin: -4.2,
        xMax: 4.2,
        color: P.gold,
        st: 3.4,
        a: aC,
        glow: 10,
      });
      // Exact product overlap integrand f_X(x) * f_Y(w - x) (emerald fill under product!)
      drawAreaUnder(g, axTop, (x) => normalPdf(x, 0, sigX) * normalPdf(wCur - x, 0, sigY) * 2.2 * aC, -4.2, 4.2, P.green, {
        fillAlpha: 0.42 * aC,
        a: aC,
        main: true,
      });

      // Vertical alignment ray at x = wCur linking upper slide directly to lower output dot!
      const sxW = axTop.px(wCur);
      g.line([sxW, axTop.y1 + 12, sxW, axBot.y0], P.gold, 1.8, aC * 0.65, false, false, true);
      drawGlowDot(g, sxW, axTop.y0, 5.5, P.gold, {a: aC, glow: 10});

      g.tex(`\\textcolor{${P.gold}}{f_Y(w - x)}`, axTop.px(2.45), axTop.py(0.45), 23, 'formula', {a: aC, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{w = ${wCur.toFixed(1)}}`, 216, 198, 22, 'formula', {a: aC, glow: 6});
    }

    // Lower Plot: Output Convolved Density f_W(w) = N(0, sigma_X^2 + sigma_Y^2)
    const aBot = clamp(tZeroMean * 0.35 + tSeekW * 0.65);
    if (aBot > 0.008) {
      drawAxes2D(g, axBot, {a: aBot * 0.9, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.line([axBot.px(0), axBot.y0, axBot.px(0), axBot.y1], P.axis, 1.3, aBot * 0.5, false, false, true);
      g.tex(`w`, axBot.x1 + 26, axBot.y0, 23, 'formula', {color: P.green, a: aBot * 0.94});
      g.tex(`\\textcolor{${P.green}}{f_W(w)}`, axBot.x0 + 4, axBot.y1 - 28, 23, 'formula', {a: aBot * 0.94});
      g.tex(`0`, axBot.px(0), axBot.y0 + 24, 20, 'formula', {color: P.gloss, a: aBot * 0.88});

      // Faint cyan reference outline of narrower f_X so widening of f_W is unmistakably clear!
      drawCurve2D(g, axBot, (x) => normalPdf(x, 0, sigX), {
        xMin: -4.2,
        xMax: 4.2,
        color: P.cyan,
        st: 1.6,
        a: aBot * 0.34,
        dashed: true,
        glow: 0,
      });

      if (tConvInt > 0.008) {
        const aW = ease(tConvInt);
        const wEnd = mix(wCur, 4.2, ease(tFinalPdf));
        drawAreaUnder(g, axBot, (w) => normalPdf(w, 0, sigW), -4.2, wEnd, P.green, {
          fillAlpha: 0.28 * aW,
          a: aW,
          main: true,
        });
        drawCurve2D(g, axBot, (w) => normalPdf(w, 0, sigW), {
          xMin: -4.2,
          xMax: wEnd,
          color: P.green,
          st: 4.2,
          a: aW,
          glow: 12,
        });

        // Live glowing pen dot tracing f_W(w) as the bell glides
        const dotA = aW * offAt(b, 4340, 44);
        if (dotA > 0.008) {
          const fwNow = normalPdf(wCur, 0, sigW);
          drawGlowDot(g, axBot.px(wCur), axBot.py(fwNow), 7.2, P.green, {a: dotA, glow: 14, main: true});
          drawRing(g, axBot.px(wCur), axBot.py(fwNow), 12, P.white, {st: 2.0, a: dotA * 0.85});
        }

        if (tFinalPdf > 0.008) {
          g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0,\\; \\sigma_X^2 + \\sigma_Y^2)}`, axBot.px(2.15), axBot.py(0.39), 24, 'formula', {
            a: ease(tFinalPdf),
            glow: 10,
          });
        }
      }
    }

    // Center divider
    g.line([895, 138, 895, 838], P.axis, 1.3, intro * 0.42, false, false, true);

    // ---- RIGHT ALGEBRAIC CASCADE: Completing the Square (x in [930..1860], rCx = 1395) ----
    const rCx = 1395;

    // Row 1 (y = 186): Continuous Convolution -> Merged Exponential Integrand (phaseSwap!)
    if (tConvInt > 0.008 && intOut > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{f_Y(w - x)}\\,dx`,
        rCx,
        186,
        32,
        'formula',
        {color: P.white, a: clamp(tConvInt * 1.4) * intOut, write: tConvInt, glow: 8},
      );
    }
    if (mergedIn > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\frac{1}{2\\pi\\sigma_X\\sigma_Y} \\int_{-\\infty}^{\\infty} \\exp\\!\\left(\\textcolor{${P.cyan}}{-\\frac{x^2}{2\\sigma_X^2}} \\textcolor{${P.gold}}{- \\frac{(w-x)^2}{2\\sigma_Y^2}}\\right) dx`,
        rCx,
        186,
        24,
        'formula',
        {color: P.white, a: mergedIn, glow: 8},
      );
    }

    // Row 2 (y = 266..406): Completing the Square in x (treating w as fixed)
    if (tCompSq > 0.008) {
      drawVelvetRule(g, 955, 1835, 240, P.axis, {a: ease(tCompSq) * 0.4, glow: 0});
      g.tex(`\\text{Complete the square in } \\textcolor{${P.cyan}}{x} \\text{ (treating } \\textcolor{${P.gold}}{w} \\text{ fixed):}`, rCx, 276, 23, 'formula', {
        color: P.gloss,
        a: ease(tCompSq),
      });
    }
    if (tSplitExp > 0.008) {
      g.tex(
        `-\\frac{x^2}{2\\sigma_X^2} - \\frac{(w-x)^2}{2\\sigma_Y^2} = \\textcolor{${P.green}}{-\\frac{w^2}{2(\\sigma_X^2 + \\sigma_Y^2)}} - \\textcolor{${P.cyan}}{\\frac{(x - m_w)^2}{2s^2}}`,
        rCx,
        344,
        25,
        'formula',
        {color: P.white, a: clamp(tSplitExp * 1.4), write: tSplitExp, glow: 8},
      );
      g.tex(
        `m_w = \\frac{\\sigma_X^2}{\\sigma_X^2 + \\sigma_Y^2}\\,w, \\qquad s^2 = \\frac{\\sigma_X^2\\sigma_Y^2}{\\sigma_X^2 + \\sigma_Y^2}`,
        rCx,
        412,
        22,
        'formula',
        {color: P.gloss, a: ease(tSplitExp) * 0.9},
      );
    }

    // Row 3 (y = 516..618): Pure w Factor Pulls Outside Integral + Gaussian Integral = Constant
    if (tPullOut > 0.008) {
      drawVelvetRule(g, 955, 1835, 460, P.axis, {a: ease(tPullOut) * 0.4, glow: 0});
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\textcolor{${P.green}}{\\exp\\!\\left(-\\frac{w^2}{2(\\sigma_X^2 + \\sigma_Y^2)}\\right)} \\cdot \\frac{1}{2\\pi\\sigma_X\\sigma_Y}\\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{e^{-\\frac{(x-m_w)^2}{2s^2}}}\\,dx`,
        rCx,
        522,
        24,
        'formula',
        {color: P.white, a: clamp(tPullOut * 1.4), write: tPullOut, glow: 10},
      );
    }
    if (tConstInt > 0.008) {
      const aCI = ease(tConstInt);
      drawBrace(g, 1418, 1766, 566, {dir: 'down', depth: 12, color: P.cyan, st: 2.0, a: aCI, glow: 6});
      g.tex(`= \\frac{1}{\\sqrt{2\\pi(\\sigma_X^2 + \\sigma_Y^2)}} \\;\\;(\\text{constant in } w)`, 1592, 616, 22, 'formula', {
        color: P.lightCyan,
        a: aCI,
        glow: 6,
      });
    }

    // Row 4 (y = 746): Hero Final Convolved Normal PDF inside velvet double rules
    if (tFinalPdf > 0.008) {
      const aF = ease(tFinalPdf);
      drawPolyBand(g, 958, 678, 1832, 814, {fill: P.green, fillAlpha: 0.12 * aF, a: aF});
      drawVelvetRule(g, 958, 1832, 676, P.green, {a: aF * 0.9, double: true, glow: 8});
      drawVelvetRule(g, 958, 1832, 816, P.green, {a: aF * 0.9, glow: 8});
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\frac{1}{\\sqrt{2\\pi(\\sigma_X^2 + \\sigma_Y^2)}}\\,\\exp\\!\\left(-\\frac{w^2}{2(\\sigma_X^2 + \\sigma_Y^2)}\\right)`,
        rCx,
        746,
        28,
        'formula',
        {color: P.white, a: clamp(tFinalPdf * 1.4), write: tFinalPdf, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s31: Closure of Independent Normals Under Addition (General Means & Surprise)
  // frames=4008, speechFrames=3969, maxAnimFinish<=3954
  // --------------------------------------------------------------------------
  s31_normal_sum_closure_theorem: (g, b) => {
    const intro = b.intro(0.5);
    const tZeroRecap = onAt(b, 326, 76); // "Convolving[326] zero-mean independent normals yields N(0, sigma_X^2+sigma_Y^2)"
    const tNonzeroShift = onAt(b, 866, 290); // "allow[860] arbitrary nonzero means mu_X, mu_Y ... shift by mu_X + mu_Y"
    const tShiftArc = onAt(b, 1117, 120); // "shift[1117] zero-mean sum by constant mu_X + mu_Y"
    const tLinearNote = onAt(b, 1408, 72); // "Lecture[1408] Ten's linear invariance keeps bell intact"
    const tTheorem = onAt(b, 1840, 88); // "for any independent normals X and Y, W = X + Y stays strictly normal"
    const tPillar1 = onAt(b, 2938, 66); // "Means[2938] always add by linearity"
    const tPillar2 = onAt(b, 3044, 66); // "variances[3044] always add under independence"
    const tPillar3 = onAt(b, 3234, 80); // "genuine[3206] marvel[3234]: Gaussian bell shape itself survives convolution"
    const tLinComb = onAt(b, 3752, 92); // "any[3752] linear combination of independent normals remains strictly normal" (finishes 3844 <= 3954)

    // Top Hero Header
    safeText(g, 'Closure of Independent Normals Under Addition', 960, 62, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- UPPER PANORAMIC BELL STAGE: Exact Pythagorean Variances (0.8^2 + 0.6^2 = 1.0^2!) ----
    // Zero-mean -> Arbitrary means: mu_X: 0 -> -1.4, mu_Y: 0 -> +3.4  ==>  mu_W = mu_X + mu_Y: 0 -> +2.0!
    // Exact peaks on yRange [0, 0.72]: f_Y=0.6649, f_X=0.4987, f_W=0.3989 (1:1 analytical!)
    const sigX = 0.8;
    const sigY = 0.6;
    const sigW = 1.0; // exact sqrt(0.64 + 0.36) = 1.00!
    const uShift = ease(tNonzeroShift);
    const muX = mix(0, -1.4, uShift);
    const muY = mix(0, 3.4, uShift);
    const muW = muX + muY; // exact 0 -> +2.0!

    const ax = createAxes2D({
      x0: 180,
      x1: 1740,
      y0: 446,
      y1: 150,
      xRange: [-4.4, 6.2],
      yRange: [0, 0.72],
    });

    drawAxes2D(g, ax, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 + 8], P.axis, 1.3, intro * 0.45, false, false, true);
    g.tex(`0`, ax.px(0), ax.y0 + 26, 21, 'formula', {color: P.gloss, a: intro * 0.88});

    // Ghosted zero-mean emerald bell N(0, sigma_X^2 + sigma_Y^2) stays faintly anchored at 0 during shift!
    if (tZeroRecap > 0.008 && uShift > 0.02) {
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, sigW), {
        xMin: -3.6,
        xMax: 3.6,
        color: P.green,
        st: 2.0,
        a: ease(tZeroRecap) * uShift * 0.36,
        dashed: true,
        glow: 0,
      });
    }

    // Input cyan bell X ~ N(mu_X, sigma_X^2)
    drawAreaUnder(g, ax, (x) => normalPdf(x, muX, sigX), -4.2, 6.0, P.cyan, {
      fillAlpha: 0.16 * intro,
      a: intro,
    });
    drawCurve2D(g, ax, (x) => normalPdf(x, muX, sigX), {
      xMin: -4.2,
      xMax: 6.0,
      color: P.cyan,
      st: 3.2,
      a: intro * 0.92,
      glow: 8,
    });

    // Input gold bell Y ~ N(mu_Y, sigma_Y^2)
    drawAreaUnder(g, ax, (x) => normalPdf(x, muY, sigY), -4.2, 6.0, P.gold, {
      fillAlpha: 0.16 * intro,
      a: intro,
    });
    drawCurve2D(g, ax, (x) => normalPdf(x, muY, sigY), {
      xMin: -4.2,
      xMax: 6.0,
      color: P.gold,
      st: 3.2,
      a: intro * 0.92,
      glow: 8,
    });

    // Convolved emerald bell W = X + Y ~ N(mu_X + mu_Y, sigma_X^2 + sigma_Y^2)
    if (tZeroRecap > 0.008) {
      const aW = ease(tZeroRecap);
      drawAreaUnder(g, ax, (x) => normalPdf(x, muW, sigW) * aW, -4.2, 6.0, P.green, {
        fillAlpha: 0.28 * aW,
        a: aW,
        main: true,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, muW, sigW) * aW, {
        xMin: -4.2,
        xMax: 6.0,
        color: P.green,
        st: 4.4,
        a: aW,
        glow: 14,
      });
    }

    // Clean mean ticks & curve tags (fading in cleanly once shifted apart so ZERO collisions!)
    const aSepLbls = ease(clamp((uShift - 0.55) / 0.45));
    if (aSepLbls > 0.008) {
      const sxX = ax.px(-1.4);
      const sxW = ax.px(2.0);
      const sxY = ax.px(3.4);

      g.line([sxX, ax.y0, sxX, ax.py(normalPdf(-1.4, -1.4, sigX))], P.cyan, 1.6, aSepLbls * 0.6, false, false, true);
      g.line([sxW, ax.y0, sxW, ax.py(normalPdf(2.0, 2.0, sigW))], P.green, 1.8, aSepLbls * 0.72, false, false, true);
      g.line([sxY, ax.y0, sxY, ax.py(normalPdf(3.4, 3.4, sigY))], P.gold, 1.6, aSepLbls * 0.6, false, false, true);

      drawGlowDot(g, sxX, ax.y0, 5.2, P.cyan, {a: aSepLbls, glow: 8});
      drawGlowDot(g, sxW, ax.y0, 6.0, P.green, {a: aSepLbls, glow: 12});
      drawGlowDot(g, sxY, ax.y0, 5.2, P.gold, {a: aSepLbls, glow: 8});

      g.tex(`\\textcolor{${P.cyan}}{\\mu_X}`, sxX, ax.y0 + 28, 22, 'formula', {a: aSepLbls});
      g.tex(`\\textcolor{${P.green}}{\\mu_X + \\mu_Y}`, sxW, ax.y0 + 28, 22, 'formula', {a: aSepLbls, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{\\mu_Y}`, sxY, ax.y0 + 28, 22, 'formula', {a: aSepLbls});

      g.tex(`\\textcolor{${P.cyan}}{f_X}`, sxX - 125, ax.py(0.45), 25, 'formula', {a: aSepLbls, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{f_Y}`, sxY + 110, ax.py(0.55), 25, 'formula', {a: aSepLbls, glow: 6});
      g.tex(`\\textcolor{${P.green}}{f_{X+Y}}`, sxW - 88, ax.py(0.42), 26, 'formula', {a: aSepLbls, glow: 10});
    }

    // Golden rigid translation arc from 0 -> mu_X + mu_Y (Lecture 10 linear invariance!)
    if (tShiftArc > 0.008) {
      const aArc = ease(tShiftArc);
      drawCalloutArc(g, [ax.px(0), ax.py(normalPdf(0, 0, sigW)) - 12], [ax.px(2.0), ax.py(normalPdf(2.0, 2.0, sigW)) - 12], {
        bend: -0.28,
        color: P.gold,
        st: 2.6,
        a: aArc * 0.92,
        t: aArc,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{+\\,(\\mu_X + \\mu_Y)}`, ax.px(1.0), ax.py(0.675), 24, 'formula', {
        a: aArc,
        glow: 8,
      });
    }
    if (tLinearNote > 0.008) {
      safeText(g, 'Rigid Shift · Shape Preserved', ax.px(4.9), ax.py(0.65), 21, 'anchor', {
        color: P.gloss,
        a: ease(tLinearNote) * 0.92,
        weight: 700,
      });
    }

    // ---- HERO GAUSSIAN CLOSURE THEOREM LOCK (y = 510..616) ----
    if (tTheorem > 0.008) {
      const aTh = ease(tTheorem);
      drawPolyBand(g, 160, 512, 1760, 614, {fill: P.green, fillAlpha: 0.12 * aTh, a: aTh});
      drawVelvetRule(g, 160, 1760, 510, P.green, {a: aTh * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 160, 1760, 616, P.green, {a: aTh * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(\\mu_X, \\sigma_X^2)}, \\;\\; \\textcolor{${P.gold}}{Y \\sim \\mathcal{N}(\\mu_Y, \\sigma_Y^2)}, \\;\\; X \\perp Y \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.green}}{X + Y \\sim \\mathcal{N}(\\mu_X + \\mu_Y,\\; \\sigma_X^2 + \\sigma_Y^2)}`,
        960,
        563,
        29,
        'formula',
        {color: P.white, a: clamp(tTheorem * 1.4), write: tTheorem, glow: 12},
      );
    }

    // ---- THREE-PILLAR INSIGHT ROW (y = 668..752): Expected vs Genuine Marvel! ----
    if (tPillar1 > 0.008) {
      const a1 = ease(tPillar1);
      g.tex(`\\mathbb{E}[X + Y] = \\mu_X + \\mu_Y`, 390, 676, 26, 'formula', {color: P.cyan, a: a1, glow: 6});
      safeText(g, 'Expected by linearity', 390, 728, 21, 'gloss', {color: P.gloss, a: a1 * 0.88});
    }
    if (tPillar2 > 0.008) {
      const a2 = ease(tPillar2);
      g.line([675, 650, 675, 746], P.axis, 1.2, a2 * 0.42, false, false, true);
      g.tex(`\\mathrm{var}(X + Y) = \\sigma_X^2 + \\sigma_Y^2`, 960, 676, 26, 'formula', {color: P.gold, a: a2, glow: 6});
      safeText(g, 'Expected by independence', 960, 728, 21, 'gloss', {color: P.gloss, a: a2 * 0.88});
    }
    if (tPillar3 > 0.008) {
      const a3 = ease(tPillar3);
      g.line([1245, 650, 1245, 746], P.axis, 1.2, a3 * 0.42, false, false, true);
      drawCheckMark(g, 1348, 676, 15, P.green, {st: 2.8, a: a3, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\text{Gaussian shape survives!}}`, 1556, 676, 27, 'formula', {
        a: a3,
        glow: 12,
      });
      safeText(g, 'The genuine marvel', 1530, 728, 21, 'anchor', {color: P.green, a: a3, weight: 700});
    }

    // ---- LECTURE 10 + 11 LINEAR COMBINATION COROLLARY (y = 824) ----
    if (tLinComb > 0.008) {
      const aLC = ease(tLinComb);
      drawVelvetRule(g, 360, 1560, 778, P.axis, {a: aLC * 0.4, glow: 0});
      g.tex(
        `\\text{Any independent linear combination: }\\;\\; \\textcolor{${P.gold}}{\\sum_{i} a_i X_i + b} \\;\\sim\\; \\textcolor{${P.green}}{\\mathcal{N}}`,
        960,
        824,
        29,
        'formula',
        {color: P.white, a: clamp(tLinComb * 1.4), write: tLinComb, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s32: ARCHIVAL 300gsm COTTON-PAPER PLATE #2 (§ 4.1)
  // "Plate II · Convolution & Gaussian Closure · § 4.1"
  // - Uses ONLY PAPER_INK (INK.*) inside g.paper([110, 72, 1700, 782], intro, 604114)
  // - ZERO g.rect() boxes, ZERO CJK!
  // - ALL animations settle STRICTLY BEFORE Math.floor(0.65 * 4810) = 3126
  //   (final animation finishes at f = 3070!) -> 60-frame static-shimmer = 0!
  // --------------------------------------------------------------------------
  s32_convolution_normal_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    const tLeftHdr = onAt(b, 524, 48); // SEG 02: "left[557] column..." -> settles 572
    const tDiscConv = onAt(b, 1032, 62); // SEG 03: "Discrete[1032] convolution..." -> settles 1094
    const tContConv = onAt(b, 1421, 62); // SEG 04: "Continuous[1421] convolution..." -> settles 1483
    const tStepsHdr = onAt(b, 1859, 54); // SEG 05: "four-step[1896] graphical blueprint" -> settles 1913
    const tStep1 = onAt(b, 2042, 42); // "Stack[2042]" -> settles 2084
    const tStep2 = onAt(b, 2075, 42); // "Flip[2075]" -> settles 2117
    const tStep3 = onAt(b, 2128, 42); // "Shift[2128] by w" -> settles 2170
    const tStep4 = onAt(b, 2202, 46); // "Cross[2209] Multiply[2226]" -> settles 2248
    const tTentInset = onAt(b, 2304, 68); // SEG 06: "watercolor[2312] inset ... triangular tent" -> settles 2372
    const tRightHdr = onAt(b, 2743, 46); // SEG 07: "right[2758] column seals bivariate normal & closure" -> settles 2789
    const tBivNormal = onAt(b, 2795, 58); // Bivariate independent Normal PDF -> settles 2853
    const tClosure = onAt(b, 2885, 62); // Gaussian sum closure theorem -> settles 2947
    const tEllipSketches = onAt(b, 2990, 80); // Hand-inked axis-aligned & tilted bridge ellipses -> settles 3070 (< 3126!)

    const px = 110;
    const py = 72;
    const pw = 1700;
    const ph = 782;
    g.paper([px, py, pw, ph], intro, 604114);

    // Header & double archival booktabs rule
    safeText(g, 'Plate II  ·  Convolution & Gaussian Closure', px + 48, py + 46, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 11  ·  § 4.1', px + pw - 48, py + 46, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 76, INK.carbon, {a: intro * 0.9, double: true});

    // Center hand-inked archival vertical spine dividing the two columns
    const divX = px + 845; // 955
    g.inkLine([divX, py + 94, divX, py + ph - 80], INK.faintRule, {
      st: 1.4,
      a: intro * 0.62,
      t: 1,
      wobble: 0.24,
      wetTip: false,
    });

    // ========================================================================
    // LEFT COLUMN (px + 50 .. divX - 30, center lCx = 539): Convolution Codex
    // ========================================================================
    const lX0 = px + 50; // 160
    const lW = 758;
    const lCx = lX0 + lW * 0.5; // 539

    if (tLeftHdr > 0.008) {
      g.tex(
        `\\text{I. Independent Sums: }\\; \\textcolor{${INK.prussian}}{W = X + Y} \\quad (X \\perp Y)`,
        lX0,
        py + 110,
        22,
        'formula',
        {color: INK.sepia, a: tLeftHdr, align: 'left', ink: 'fountain'},
      );
    }

    // (A) Discrete Convolution Formula
    if (tDiscConv > 0.008) {
      g.watercolor([lX0, py + 134, lW, 88], INK.prussianWash, {a: tDiscConv * 0.16, t: tDiscConv, seed: 11401});
      safeText(g, 'Discrete Convolution', lX0 + 14, py + 154, 20, 'gloss', {
        color: INK.prussian,
        a: tDiscConv,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{p_W(w)} = \\sum_{x} p_X(x)\\,p_Y(w - x)`,
        lCx + 34,
        py + 190,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tDiscConv * 1.4), write: tDiscConv, ink: 'fountain'},
      );
    }

    // (B) Continuous Convolution Integral
    if (tContConv > 0.008) {
      g.watercolor([lX0, py + 234, lW, 92], INK.emeraldWash, {a: tContConv * 0.17, t: tContConv, seed: 11402});
      safeText(g, 'Continuous Convolution', lX0 + 14, py + 254, 20, 'gloss', {
        color: INK.emerald,
        a: tContConv,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{f_W(w)} = \\int_{-\\infty}^{\\infty} f_X(x)\\,f_Y(w - x)\\,dx`,
        lCx + 34,
        py + 292,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tContConv * 1.4), write: tContConv, ink: 'fountain'},
      );
    }

    // (C) Four-Step Mechanical Blueprint: Stack -> Flip -> Shift w -> Cross-Multiply
    if (tStepsHdr > 0.008) {
      g.booktabsRule(lX0, lX0 + lW, py + 342, INK.faintRule, {a: tStepsHdr * 0.72, double: false});
      safeText(g, 'Four-Step Graphical Blueprint', lX0 + 10, py + 368, 20, 'gloss', {
        color: INK.ochre,
        a: tStepsHdr,
        align: 'left',
        weight: 700,
      });

      const stepY = py + 412;
      const steps = [
        {x: lX0 + 68, lbl: '1. Stack', t: tStep1, col: INK.prussian, wash: INK.prussianWash},
        {x: lX0 + 236, lbl: '2. Flip', t: tStep2, col: INK.vermilion, wash: INK.vermilionWash},
        {x: lX0 + 420, lbl: '3. Shift', t: tStep3, col: INK.ochre, wash: INK.goldWash},
        {x: lX0 + 642, lbl: '4. Multiply & Sum', t: tStep4, col: INK.emerald, wash: INK.emeraldWash},
      ];
      steps.forEach((st, idx) => {
        const aSt = ease(st.t);
        if (aSt <= 0.008) return;
        const wUnder = idx === 3 ? 174 : 96;
        g.watercolor([st.x - wUnder * 0.5, stepY + 12, wUnder, 9], st.wash, {
          a: aSt * 0.45,
          t: aSt,
          style: 'underline',
          seed: 11410 + idx * 7,
        });
        safeText(g, st.lbl, st.x, stepY, 20, 'anchor', {
          color: st.col,
          a: aSt,
          weight: 700,
        });
        if (idx < 3) {
          const nextX = steps[idx + 1].x;
          const xStart = st.x + (idx === 0 ? 52 : 50);
          const xEnd = nextX - (idx === 2 ? 108 : 54);
          g.inkBezier(
            [xStart, stepY - 2],
            [mix(xStart, xEnd, 0.35), stepY - 12],
            [mix(xStart, xEnd, 0.65), stepY - 12],
            [xEnd, stepY - 2],
            INK.sepia,
            {st: 1.5, a: aSt * 0.85, t: aSt, arrow: true, wobble: 0.2, wetTip: false},
          );
        }
      });
    }

    // (D) Watercolor Uniform-to-Tent Inset (two Unif[0,1] boxes -> symmetric triangular tent on [0, 2]!)
    if (tTentInset > 0.008) {
      const aIn = ease(tTentInset);
      const baseY = py + 654;

      // Left mini-axes: Two overlapping Uniform[0, 1] slabs (Prussian + Ochre watercolor washes)
      const uAx0 = lX0 + 36;
      const uAx1 = lX0 + 306;
      const uTop = py + 528;
      g.inkLine([uAx0, baseY, uAx1 + 14, baseY], INK.carbon, {st: 1.9, a: aIn * 0.9, t: aIn, arrow: true, wobble: 0.2, wetTip: false});
      g.inkLine([uAx0 + 34, baseY, uAx0 + 34, uTop - 16], INK.carbon, {st: 1.9, a: aIn * 0.9, t: aIn, arrow: true, wobble: 0.2, wetTip: false});

      // Prussian slab f_X on [0, 1]
      const ux0 = uAx0 + 34;
      const ux1 = ux0 + 112;
      const uH = 92;
      g.watercolor([ux0, baseY - uH, 112, uH], INK.prussianWash, {a: aIn * 0.42, t: aIn, seed: 11421});
      g.inkLine([ux0, baseY - uH, ux1, baseY - uH], INK.prussian, {st: 2.3, a: aIn, t: aIn, wobble: 0.14, wetTip: false});
      g.inkLine([ux1, baseY - uH, ux1, baseY], INK.prussian, {st: 2.0, a: aIn, t: aIn, wobble: 0.14, wetTip: false});

      // Shifted Ochre slab f_Y(w - x) overlapping cleanly
      const oy0 = ux0 + 58;
      const oy1 = oy0 + 112;
      g.watercolor([oy0, baseY - uH + 10, 112, uH - 10], INK.ochreWash, {a: aIn * 0.40, t: aIn, seed: 11422});
      g.inkLine([oy0, baseY - uH + 10, oy1, baseY - uH + 10], INK.ochre, {st: 2.2, a: aIn, t: aIn, dashed: true, wobble: 0.14, wetTip: false});
      g.inkLine([oy0, baseY - uH + 10, oy0, baseY], INK.ochre, {st: 1.8, a: aIn, t: aIn, dashed: true, wobble: 0.14, wetTip: false});
      g.inkLine([oy1, baseY - uH + 10, oy1, baseY], INK.ochre, {st: 1.8, a: aIn, t: aIn, dashed: true, wobble: 0.14, wetTip: false});

      g.tex(`\\mathrm{Unif}[0,1] * \\mathrm{Unif}[0,1]`, (uAx0 + uAx1) * 0.5 + 12, py + 482, 20, 'formula', {
        color: INK.prussian,
        a: aIn,
        ink: 'fountain',
      });
      g.tex(`0`, ux0, baseY + 24, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});
      g.tex(`1`, ux1, baseY + 24, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});
      g.tex(`x`, uAx1 + 22, baseY, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});

      // Convolution bridge arrow ->
      g.inkBezier(
        [uAx1 + 32, baseY - 52],
        [uAx1 + 58, baseY - 64],
        [uAx1 + 78, baseY - 64],
        [uAx1 + 102, baseY - 52],
        INK.emerald,
        {st: 2.1, a: aIn, t: aIn, arrow: true, wobble: 0.18, wetTip: false},
      );

      // Right mini-axes: Exact Symmetric Triangular Tent on [0, 2] peaking at (1, 1)
      const tAx0 = lX0 + 448;
      const tAx1 = lX0 + 728;
      const tx0 = tAx0 + 26;
      const tx1 = tx0 + 104;
      const tx2 = tx0 + 208;
      const tPeakY = baseY - 104;

      g.poly(
        [
          [tx0, baseY],
          [tx1, tPeakY],
          [tx2, baseY],
        ],
        {fill: INK.emeraldWash, fillAlpha: 0.30 * aIn, a: aIn, st: 0, main: false},
      );
      g.inkLine([tAx0, baseY, tAx1 + 12, baseY], INK.carbon, {st: 1.9, a: aIn * 0.9, t: aIn, arrow: true, wobble: 0.2, wetTip: false});
      g.inkLine([tx0, baseY, tx0, uTop - 16], INK.carbon, {st: 1.9, a: aIn * 0.9, t: aIn, arrow: true, wobble: 0.2, wetTip: false});
      g.inkLine([tx0, baseY, tx1, tPeakY], INK.emerald, {st: 2.8, a: aIn, t: aIn, wobble: 0.14, wetTip: false});
      g.inkLine([tx1, tPeakY, tx2, baseY], INK.emerald, {st: 2.8, a: aIn, t: aIn, wobble: 0.14, wetTip: false});
      g.inkLine([tx1, baseY, tx1, tPeakY], INK.faintRule, {st: 1.4, a: aIn * 0.72, t: aIn, dashed: true, wobble: 0.14, wetTip: false});
      g.dot(tx1, tPeakY, 4.2, INK.emerald, aIn);

      safeText(g, 'Symmetric Tent', (tx0 + tx2) * 0.5, py + 482, 20, 'anchor', {
        color: INK.emerald,
        a: aIn,
        weight: 700,
      });
      g.tex(`0`, tx0, baseY + 24, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});
      g.tex(`1`, tx1, baseY + 24, 19, 'formula', {color: INK.emerald, a: aIn, ink: 'fountain'});
      g.tex(`2`, tx2, baseY + 24, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});
      g.tex(`w`, tAx1 + 22, baseY, 19, 'formula', {color: INK.carbon, a: aIn, ink: 'fountain'});
    }

    // ========================================================================
    // RIGHT COLUMN (divX + 34 .. px + pw - 48, center rCx = 1375.5): Normals
    // ========================================================================
    const rX0 = divX + 34; // 989
    const rW = px + pw - 48 - rX0; // 773
    const rCx = rX0 + rW * 0.5; // 1375.5

    if (tRightHdr > 0.008) {
      safeText(g, 'II.  Bivariate Normals & Gaussian Closure', rX0, py + 110, 21, 'gloss', {
        color: INK.sepia,
        a: tRightHdr,
        align: 'left',
        weight: 700,
      });
    }

    // (A) Independent Bivariate Normal Joint PDF
    if (tBivNormal > 0.008) {
      g.watercolor([rX0, py + 134, rW, 108], INK.irisWash, {a: tBivNormal * 0.15, t: tBivNormal, seed: 11431});
      safeText(g, 'Independent Bivariate Normal Joint PDF', rX0 + 14, py + 154, 20, 'gloss', {
        color: INK.iris,
        a: tBivNormal,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `f_{X,Y}(x,y) = \\frac{1}{2\\pi\\sigma_X\\sigma_Y}\\exp\\!\\left(-\\frac{(x-\\mu_X)^2}{2\\sigma_X^2} - \\frac{(y-\\mu_Y)^2}{2\\sigma_Y^2}\\right)`,
        rCx,
        py + 202,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tBivNormal * 1.4), write: tBivNormal, ink: 'fountain'},
      );
    }

    // (B) Gaussian Sum Closure Theorem
    if (tClosure > 0.008) {
      g.watercolor([rX0, py + 256, rW, 114], INK.goldWash, {a: tClosure * 0.22, t: tClosure, seed: 11432});
      safeText(g, 'Gaussian Sum Closure Theorem', rX0 + 14, py + 276, 20, 'gloss', {
        color: INK.ochre,
        a: tClosure,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{X} \\perp \\textcolor{${INK.ochre}}{Y} \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{X + Y \\sim \\mathcal{N}(\\mu_X + \\mu_Y,\\; \\sigma_X^2 + \\sigma_Y^2)}`,
        rCx,
        py + 324,
        23,
        'formula',
        {color: INK.carbon, a: clamp(tClosure * 1.4), write: tClosure, ink: 'fountain'},
      );
      g.tex(
        `\\text{Any linear combination } \\sum a_i X_i + b \\text{ stays Normal}`,
        rCx,
        py + 394,
        20,
        'formula',
        {color: INK.sepia, a: ease(tClosure), ink: 'fountain'},
      );
    }

    // (C) Twin Hand-Inked Elliptical Contour Miniatures: Axis-Aligned (Indep) -> Tilted Bridge (Dep §4.2!)
    if (tEllipSketches > 0.008) {
      const aSk = ease(tEllipSketches);
      g.booktabsRule(rX0, rX0 + rW, py + 422, INK.faintRule, {a: aSk * 0.72, double: false});

      // Left Miniature: Axis-Aligned Ellipses (Independent, width ~ sigma_X, height ~ sigma_Y)
      const axCx = rX0 + 178;
      const axCy = py + 566;
      g.inkLine([axCx - 144, axCy, axCx + 144, axCy], INK.faintRule, {st: 1.4, a: aSk * 0.75, t: aSk, dashed: true, wobble: 0.16, wetTip: false});
      g.inkLine([axCx, axCy + 96, axCx, axCy - 96], INK.faintRule, {st: 1.4, a: aSk * 0.75, t: aSk, dashed: true, wobble: 0.16, wetTip: false});

      // Exact axis-aligned ellipses (rx : ry = 2.05 : 1)
      const innerA = rotatedEllipsePts(axCx, axCy, 52, 25, 0, 44, 1);
      g.poly(innerA, {fill: INK.irisWash, fillAlpha: 0.24 * aSk, a: aSk, st: 0, main: false});
      drawInkedEllipse(g, axCx, axCy, 52, 25, 0, INK.iris, {st: 2.2, a: aSk, t: aSk});
      drawInkedEllipse(g, axCx, axCy, 92, 45, 0, INK.prussian, {st: 2.0, a: aSk * 0.9, t: aSk});
      drawInkedEllipse(g, axCx, axCy, 128, 62, 0, INK.iris, {st: 1.7, a: aSk * 0.72, t: aSk});
      g.dot(axCx, axCy, 4.0, INK.prussian, aSk);

      safeText(g, 'Axis-Aligned  ·  Independent', axCx, py + 454, 20, 'anchor', {
        color: INK.iris,
        a: aSk,
        weight: 700,
      });
      g.tex(`\\sigma_X^2 > \\sigma_Y^2 \\;\\text{(no } xy \\text{ term)}`, axCx, py + 678, 20, 'formula', {
        color: INK.prussian,
        a: aSk,
        ink: 'fountain',
      });

      // Curved Archival Bridge Arrow from Independent -> Dependent (§4.2!)
      g.inkBezier(
        [rX0 + 356, axCy - 10],
        [rX0 + 382, axCy - 26],
        [rX0 + 408, axCy - 26],
        [rX0 + 434, axCy - 10],
        INK.vermilion,
        {st: 2.1, a: aSk, t: aSk, arrow: true, wobble: 0.18, wetTip: false},
      );

      // Right Miniature: Lower-Corner Rotated Tilted Ellipse Bridge -> § 4.2 Covariance & Correlation!
      const tCx = rX0 + 592;
      const tCy = py + 566;
      const tiltRad = 0.68; // +39 deg diagonal tilt
      g.inkLine([tCx - 132, tCy, tCx + 132, tCy], INK.faintRule, {st: 1.4, a: aSk * 0.72, t: aSk, dashed: true, wobble: 0.16, wetTip: false});
      g.inkLine([tCx, tCy + 96, tCx, tCy - 96], INK.faintRule, {st: 1.4, a: aSk * 0.72, t: aSk, dashed: true, wobble: 0.16, wetTip: false});

      const innerT = rotatedEllipsePts(tCx, tCy, 48, 20, tiltRad, 44, 1);
      g.poly(innerT, {fill: INK.vermilionWash, fillAlpha: 0.26 * aSk, a: aSk, st: 0, main: false});
      drawInkedEllipse(g, tCx, tCy, 48, 20, tiltRad, INK.vermilion, {st: 2.3, a: aSk, t: aSk});
      drawInkedEllipse(g, tCx, tCy, 88, 36, tiltRad, INK.ochre, {st: 2.0, a: aSk * 0.9, t: aSk});
      drawInkedEllipse(g, tCx, tCy, 122, 50, tiltRad, INK.vermilion, {st: 1.7, a: aSk * 0.72, t: aSk});
      g.dot(tCx, tCy, 4.0, INK.vermilion, aSk);

      safeText(g, 'Tilted  ·  Dependent', tCx, py + 454, 20, 'anchor', {
        color: INK.vermilion,
        a: aSk,
        weight: 700,
      });
      g.tex(`\\mathrm{cov}(X,Y),\\; \\rho \\;\\;(\\text{Sec. } 4.2)`, tCx, py + 678, 20, 'formula', {
        color: INK.vermilion,
        a: aSk,
        ink: 'fountain',
      });
    }

    // Bottom Double Booktabs Rule & Archival Textbook Citation (y <= 828!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 64, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.1', px + pw - 48, py + ph - 30, 20, 'source', {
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
