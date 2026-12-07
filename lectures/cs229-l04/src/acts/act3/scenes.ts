// Stanford CS229 Lecture 4 · Act 3 (Scenes 21–30):
// Fixed-Variance Gaussian into Exponential Family, Archival 300gsm Cotton-Paper Plate (#24),
// 3D Optical Dispersion Crystal (#25), Concave MLE <-> Convex NLL (#26),
// Cumulant Question Q#2 (#27), Log-Partition Derivatives (#28),
// 3D Convex Bowl & PSD Hessian Proof (#29), Plugging Inputs x into GLM (#30).
// 100% True 3B1B v4 Pure-English Standard (0 CJK, 0 PPT clutter, 0-jitter locked 2D camera).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {
  SAFE,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  GLM_VEC_ROWS,
  INV_SQRT_2PI,
  MLE_ETA_STAR,
  MLE_PEAK_Y,
  MULTINOMIAL_BARS,
  NLL_MIN_Y,
  POISSON_BARS,
  betaPdf,
  complexDensity,
  crystalVertices,
  expPdf,
  gammaPdf,
  gaussianLogPart,
  gaussianPdf,
  logPartGrad,
  logPartSurfaceZ,
  logPartTangentZ,
  mleLogLik,
  mleLogLikDeriv,
  nllLoss,
  nllLossDeriv,
  sigmoid,
  softplus,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Helpers (pure 16+1 palette, zero idle oscillation)
// ---------------------------------------------------------------------------

function drawCurveFill(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  yBase: number,
  color: string,
  {
    color2,
    steps = 64,
    t = 1,
    fillAlpha = 0.16,
    a = 1,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    main = false,
  }: {
    color2?: string;
    steps?: number;
    t?: number;
    fillAlpha?: number;
    a?: number;
    xMin?: number;
    xMax?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.02) return;
  const xEnd = mix(xMin, xMax, u);
  const pts: Point[] = [[ax.px(xMin), ax.py(yBase)]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sy = Math.max(SAFE.top, Math.min(SAFE.bottom, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), ax.py(yBase)]);
  g.poly(pts, {fill: color, fill2: color2, fillAlpha, a, main});
}

function drawArrowProg(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number,
  color: string,
  {
    st = 2.6,
    a = 1,
    dashed = false,
    glow = 0,
    arrow = true,
    main = false,
  }: {
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    arrow?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  g.line([x0, y0, mix(x0, x1, u), mix(y0, y1, u)], color, st, a, arrow && u > 0.25, main, dashed, glow);
}

function drawTangent2D(
  g: Stage,
  ax: Axes2D,
  x0: number,
  y0: number,
  slope: number,
  halfSpan: number,
  color: string,
  {a = 1, st = 2.6, glow = 8, dashed = false}: {a?: number; st?: number; glow?: number; dashed?: boolean} = {},
): void {
  if (a <= 0) return;
  const xa = Math.max(ax.xRange[0], x0 - halfSpan);
  const xb = Math.min(ax.xRange[1], x0 + halfSpan);
  const ya = y0 + slope * (xa - x0);
  const yb = y0 + slope * (xb - x0);
  const syA = Math.max(ax.y1 - 8, Math.min(ax.y0 + 8, ax.py(ya)));
  const syB = Math.max(ax.y1 - 8, Math.min(ax.y0 + 8, ax.py(yb)));
  g.line([ax.px(xa), syA, ax.px(xb), syB], color, st, a, false, false, dashed, glow);
  drawGlowDot(g, ax.px(x0), ax.py(y0), 6.5, color, {a, glow: glow + 2});
}

/** 3D translucent optical dispersion crystal drawn via painter-sorted quads & crisp specular edges. */
function drawOpticalCrystal3D(g: Stage, cam: Cam3D, angleY: number, a: number): void {
  if (a <= 0) return;
  const v = crystalVertices(angleY);
  const quadFace = (
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    col: string,
    col2: string,
    alpha: number,
  ): Surface3DSpec => ({
    fn: (u, w) => [
      mix(mix(p0[0], p1[0], u), mix(p3[0], p2[0], u), w),
      mix(mix(p0[1], p1[1], u), mix(p3[1], p2[1], u), w),
      mix(mix(p0[2], p1[2], u), mix(p3[2], p2[2], u), w),
    ],
    uRange: [0, 1],
    vRange: [0, 1],
    opts: {
      nu: 4,
      nv: 4,
      color: col,
      color2: col2,
      wireColor: P.lightCyan,
      wireSt: 0.55,
      a: a * alpha,
      shadeStrength: 0.55,
      main: true,
    },
  });
  const triFace = (p0: Vec3, p1: Vec3, p2: Vec3, col: string, alpha: number): Surface3DSpec => ({
    fn: (u, w) => {
      const a0 = 1 - u;
      const a1 = u * (1 - w);
      const a2 = u * w;
      return [
        a0 * p0[0] + a1 * p1[0] + a2 * p2[0],
        a0 * p0[1] + a1 * p1[1] + a2 * p2[1],
        a0 * p0[2] + a1 * p1[2] + a2 * p2[2],
      ];
    },
    uRange: [0, 1],
    vRange: [0, 1],
    opts: {
      nu: 4,
      nv: 3,
      color: col,
      wireColor: P.white,
      wireSt: 0.4,
      a: a * alpha,
      shadeStrength: 0.5,
      main: true,
    },
  });

  drawSurfaces3D(g, cam, [
    quadFace(v[0], v[1], v[4], v[3], P.cyan, P.blue, 0.34),
    quadFace(v[1], v[2], v[5], v[4], P.lightCyan, P.cyan, 0.30),
    quadFace(v[2], v[0], v[3], v[5], P.blue, P.purple, 0.28),
    triFace(v[0], v[1], v[2], P.lightCyan, 0.24),
    triFace(v[3], v[4], v[5], P.white, 0.26),
  ]);

  const edges: readonly [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 0],
    [3, 4],
    [4, 5],
    [5, 3],
    [0, 3],
    [1, 4],
    [2, 5],
  ];
  for (const [i, j] of edges) {
    drawCurve3D(g, cam, [v[i], v[j]], P.lightCyan, {st: 2.2, a: a * 0.9, glow: 8, main: true});
  }
}

// ===========================================================================
// SCENE 21 (A3S01): l04_21_gaussian_fixed_variance_setup
// ===========================================================================
const S21_AX = createAxes2D({
  x0: 120,
  y0: 740,
  x1: 930,
  y1: 195,
  xRange: [-2.5, 5.5],
  yRange: [0, 0.78],
});

function paintS21(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tVar = on(b, 'introVar', 42);
  const tInv = on(b, 'mleInvariant', 44);
  const tFix = on(b, 'fixVar', 42);
  const tUnit = on(b, 'unitVar', 46);
  const fadeOthers = off(b, 'unitVar', 44);
  const tPdf = on(b, 'pdfWrite', 52);

  const mu = 1.5;

  // Left 2D Gaussian probability stage
  drawAxes2D(g, S21_AX, {
    a: intro,
    xTicks: [-2, 0, 2, 4],
    yTicks: [0.2, 0.4, 0.6],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.13,
  });
  g.tex(`y`, S21_AX.x1 + 32, S21_AX.y0, 26, 'formula', {color: P.gloss, a: intro});
  g.tex(`p(y;\\mu)`, S21_AX.x0 - 14, S21_AX.y1 - 36, 25, 'formula', {
    color: P.gloss,
    a: intro,
    align: 'left',
  });

  // Invariant golden mean axis mu = 1.5
  const muPx = S21_AX.px(mu);
  g.line([muPx, S21_AX.y0, muPx, S21_AX.y1 + 12], P.gold, 2.4, intro * 0.9, false, true, true, 8);
  drawGlowDot(g, muPx, S21_AX.y0, 6, P.gold, {a: intro, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\mu}`, muPx, S21_AX.y0 + 54, 28, 'formula', {color: P.gold, a: intro});

  // Narrow (sigma^2 = 0.35, purple dashed) & wide (sigma^2 = 2.6, coral dashed) sibling bells
  const otherA = tVar * fadeOthers;
  if (otherA > 0.01) {
    drawCurve2D(g, S21_AX, y => gaussianPdf(y, mu, 0.35), {
      color: P.purple,
      st: 2.6,
      a: otherA * 0.86,
      t: tVar,
      dashed: true,
      glow: 6,
      main: false,
    });
    drawCurve2D(g, S21_AX, y => gaussianPdf(y, mu, 2.6), {
      color: P.coral,
      st: 2.6,
      a: otherA * 0.86,
      t: tVar,
      dashed: true,
      glow: 6,
      main: false,
    });
    g.tex(`\\sigma^2 = 0.35`, S21_AX.px(mu + 0.92), S21_AX.py(0.64), 22, 'formula', {
      color: P.purple,
      a: otherA * 0.92,
      align: 'left',
    });
    g.tex(`\\sigma^2 = 2.6`, S21_AX.px(mu + 2.05), S21_AX.py(0.22), 22, 'formula', {
      color: P.coral,
      a: otherA * 0.92,
      align: 'left',
    });
  }

  // Hero unit-variance Gaussian bell (sigma^2 = 1)
  const unitFillA = mix(0.11, 0.25, tUnit);
  drawCurveFill(g, S21_AX, y => gaussianPdf(y, mu, 1.0), 0, P.cyan, {
    color2: P.blue,
    t: intro,
    fillAlpha: unitFillA,
    a: intro,
    main: true,
  });
  drawCurve2D(g, S21_AX, y => gaussianPdf(y, mu, 1.0), {
    color: P.cyan,
    st: mix(3.4, 4.4, tUnit),
    a: intro,
    t: intro,
    glow: mix(8, 16, tUnit),
    main: true,
  });

  // Summit dot at (mu, 1/sqrt(2pi))
  const peakY = S21_AX.py(INV_SQRT_2PI);
  drawGlowDot(g, muPx, peakY, 7.5, P.gold, {a: intro, glow: 14, main: true});

  // Inflection caliper bracket showing sigma^2 = 1 once variance locks
  const sigmaY = S21_AX.py(gaussianPdf(mu + 1, mu, 1.0));
  const xL = S21_AX.px(mu - 1);
  const xR = S21_AX.px(mu + 1);
  if (tFix > 0.01) {
    g.line([xL, sigmaY, xR, sigmaY], P.gold, 2.2, tFix * 0.94, false, false, false, 8);
    g.line([xL, sigmaY - 9, xL, sigmaY + 9], P.gold, 2.2, tFix * 0.94);
    g.line([xR, sigmaY - 9, xR, sigmaY + 9], P.gold, 2.2, tFix * 0.94);
    g.tex(`\\sigma^2 = 1`, xR + 18, sigmaY, 24, 'formula', {
      color: P.gold,
      a: tFix,
      align: 'left',
    });
  }

  safeText(g, 'Canonical Mean μ', 525, 834, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.9,
  });

  // Right-hand pure-black mathematical derivation (zero cards/boxes)
  g.line([1010, 185, 1010, 770], P.axis, 1.2, intro * 0.42, false, true, true);

  // Upper right: MLE invariance in sigma^2
  const invA = mix(0.22, 1, tInv);
  g.line([1062, 224, 1062, 336], P.gold, 3.6, invA, false, true, false, 10);
  g.tex(`\\arg\\max_{\\theta}\\;\\ell(\\theta;\\,\\sigma^2) \\;=\\; \\arg\\min_{\\theta}\\;\\sum_{i}(y^{(i)}-\\theta^T x^{(i)})^2`,
    1440,
    264,
    26,
    'formula',
    {color: P.white, a: invA},
  );
  safeText(g, 'MLE Invariant in σ²', 1088, 318, 21, 'gloss', {
    color: P.gloss,
    a: invA * 0.92,
    align: 'left',
  });

  // Middle right: Lock sigma^2 = 1
  if (tFix > 0.01) {
    drawArrowProg(g, 1440, 356, 1440, 422, tFix, P.gold, {st: 2.6, a: tFix * 0.9, glow: 8, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\sigma^2 = 1}`, 1440, 468, 38, 'formula', {
      color: P.gold,
      a: tFix,
      glow: 8,
    });
    safeText(g, 'Fixed σ² = 1', 1440, 514, 21, 'anchor', {
      color: P.lightCyan,
      a: tFix * 0.92,
    });
  }

  // Lower right: Canonical unit-variance Gaussian PDF (unified color-coded g.tex)
  if (tPdf > 0.01) {
    g.line([1062, 560, 1818, 560], P.cyan, 1.6, tPdf * 0.55, false, true, false, 6);
    g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}}\\exp\\!\\left(-\\frac{1}{2}\\,(y - \\textcolor{${P.gold}}{\\mu})^2\\right)`,
      1440,
      646,
      36,
      'formula',
      {color: P.white, a: tPdf, write: tPdf, glow: 6},
    );
    g.line([1062, 722, 1818, 722], P.cyan, 1.6, tPdf * 0.55, false, true, false, 6);
    safeText(g, 'Gaussian PDF', 1440, 764, 22, 'anchor', {
      color: P.lightCyan,
      a: tPdf * 0.94,
    });
  }
}

// ===========================================================================
// SCENE 22 (A3S02): l04_22_gaussian_square_expansion
// ===========================================================================
function paintS22(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tExp = on(b, 'expandEq', 48);
  const tY2 = on(b, 'termY2', 30);
  const tMuY = on(b, 'termMuY', 30);
  const tMu2 = on(b, 'termMu2', 30);
  const tFocus = on(b, 'focus', 38);
  const tFactor = on(b, 'factorOut', 54);
  const tSplit = on(b, 'splitResult', 48);
  const tFront = on(b, 'frontPart', 36);
  const tBack = on(b, 'backPart', 36);

  // Subtle ambient framing hairlines (main: true geometry spanning wide & balanced)
  g.line([145, 114, 1775, 114], P.axis, 1.2, intro * 0.36, false, true);
  g.line([145, 818, 1775, 818], P.axis, 1.2, intro * 0.36, false, true);

  // Row 1 (y=194): Starting unit-variance Gaussian PDF
  g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}}\\exp\\!\\left(\\textcolor{${P.cyan}}{-\\frac{1}{2}(y - \\mu)^2}\\right)`,
    960,
    194,
    46,
    'formula',
    {color: P.white, a: intro},
  );

  // Translucent cyan zoomRibbon funneling exponent down into the expansion row
  g.zoomRibbon([1018, 1286, 240], [585, 1345, 344], P.cyan, {
    fill2: P.blue,
    line: P.cyan,
    st: 1.5,
    a: tExp * 0.72,
    fillAlpha: 0.14,
    t: tExp,
    main: true,
    glow: 6,
  });

  // Row 2 (y=396): Complete-square algebraic expansion
  if (tExp > 0.01) {
    g.tex(`-\\frac{1}{2}(y - \\textcolor{${P.gold}}{\\mu})^2 \\;=\\; \\textcolor{${P.green}}{-\\frac{1}{2}y^2} \\;+\\; \\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} \\;-\\; \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}`,
      960,
      396,
      46,
      'formula',
      {color: P.white, a: tExp, write: tExp, glow: 5},
    );

    if (tY2 > 0.01) {
      g.line([922, 446, 1054, 446], P.green, 3.4, tY2 * 0.95, false, true, false, 10);
      safeText(g, 'Factor Out y²', 988, 476, 21, 'anchor', {color: P.green, a: tY2 * 0.94});
    }
    if (tMuY > 0.01) {
      g.line([1106, 446, 1188, 446], P.gold, 3.4, tMuY * 0.95, false, true, false, 10);
      safeText(g, 'Cross Term', 1147, 476, 21, 'anchor', {color: P.gold, a: tMuY * 0.94});
    }
    if (tMu2 > 0.01) {
      g.line([1232, 446, 1346, 446], P.purple, 3.4, tMu2 * 0.95, false, true, false, 10);
      safeText(g, 'Pure μ²', 1289, 476, 21, 'anchor', {color: P.purple, a: tMu2 * 0.94});
    }
  }

  // Exponential product rule cue
  if (tFocus > 0.01) {
    g.tex(`\\exp(u + v) = \\exp(u)\\cdot\\exp(v)`, 325, 514, 26, 'formula', {
      color: P.lightCyan,
      a: tFocus * 0.9,
    });
  }

  // Glowing green Bezier factoring conduit carrying -y^2/2 out to front beside 1/sqrt(2pi)
  if (tFactor > 0.01) {
    const p0: Point = [988, 496];
    const c1: Point = [940, 566];
    const c2: Point = [846, 542];
    const p1: Point = [824, 602];
    g.bezier(p0, c1, c2, p1, P.green, {st: 3.4, a: tFactor * 0.92, t: tFactor, arrow: true, main: true, glow: 12});

    // Bounded glowing orb glides once during factoring and fades cleanly to 0 upon arrival
    const u = tFactor;
    const om = 1 - u;
    const ox = om ** 3 * p0[0] + 3 * om ** 2 * u * c1[0] + 3 * om * u ** 2 * c2[0] + u ** 3 * p1[0];
    const oy = om ** 3 * p0[1] + 3 * om ** 2 * u * c1[1] + 3 * om * u ** 2 * c2[1] + u ** 3 * p1[1];
    const orbA = Math.sin(Math.PI * u);
    if (orbA > 0.02) {
      drawGlowDot(g, ox, oy, 11, P.green, {a: orbA * 0.95, glow: 18});
    }

    // Companion purple conduit carrying remaining exponent terms rightward
    g.bezier([1248, 496], [1262, 550], [1246, 568], [1232, 602], P.purple, {
      st: 2.8,
      a: tFactor * 0.82,
      t: tFactor,
      arrow: true,
      main: true,
      glow: 8,
    });
  }

  // Row 3 (y=678): Factored Exponential-Family Form
  if (tSplit > 0.01) {
    g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}\\exp\\!\\left(-\\frac{1}{2}y^2\\right)} \\cdot \\exp\\!\\left(\\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} - \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}\\right)`,
      960,
      678,
      44,
      'formula',
      {color: P.white, a: tSplit, write: tSplit, glow: 6},
    );

    if (tFront > 0.01) {
      g.line([704, 738, 1048, 738], P.green, 3.2, tFront * 0.92, false, true, false, 10);
      g.tex(`\\textcolor{${P.green}}{b(y)}`, 876, 774, 28, 'formula', {color: P.green, a: tFront});
    }
    if (tBack > 0.01) {
      g.line([1082, 738, 1418, 738], P.purple, 3.2, tBack * 0.92, false, true, false, 10);
      g.tex(`\\textcolor{${P.purple}}{\\exp(\\eta T(y) - a(\\eta))}`, 1250, 774, 26, 'formula', {
        color: P.purple,
        a: tBack,
      });
    }
  }

  safeText(g, 'Expand Square', 250, 396, 21, 'gloss', {color: P.gloss, a: tExp * 0.82});
  safeText(g, 'Exp Form', 250, 678, 21, 'gloss', {color: P.lightCyan, a: tSplit * 0.88});
}

// ===========================================================================
// SCENE 23 (A3S03): l04_23_gaussian_pattern_match
// ===========================================================================
const S23_AX = createAxes2D({
  x0: 1095,
  y0: 760,
  x1: 1805,
  y1: 420,
  xRange: [-2.6, 2.6],
  yRange: [0, 3.6],
});

function paintS23(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tAlign = on(b, 'alignTop', 44);
  const tB = on(b, 'matchB', 42);
  const tT = on(b, 'matchT', 36);
  const tEta = on(b, 'matchEta', 40);
  const tA = on(b, 'matchA', 44);
  const tPara = on(b, 'parabola', 52);

  // Top Alignment Rail: Master Template vs Factored Gaussian
  g.tex(`p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
    960,
    126,
    45,
    'formula',
    {color: P.white, a: intro},
  );

  // Glowing vertical alignment filaments
  const guideA = tAlign * 0.78;
  if (guideA > 0.01) {
    g.line([848, 168, 864, 222], P.green, 2.4, guideA, true, true, true, 6);
    g.line([1018, 168, 1114, 222], P.gold, 2.4, guideA, true, true, true, 6);
    g.line([1090, 168, 1148, 222], P.cyan, 2.4, guideA, true, true, true, 6);
    g.line([1230, 168, 1242, 222], P.purple, 2.4, guideA, true, true, true, 6);
  }

  g.tex(`p(y;\\mu) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}e^{-y^2/2}}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} - \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}\\right)`,
    960,
    272,
    44,
    'formula',
    {color: P.white, a: tAlign},
  );

  g.line([110, 342, 1810, 342], P.axis, 1.3, intro * 0.42, false, true);

  // Left 3-Slot Component Matrix (borderless glowing vertical hairlines, zero cards)
  // Slot 1: b(y)
  const bA = Math.max(intro * 0.16, tB);
  g.line([135, 394, 135, 502], P.green, 4.2, bA, false, true, false, 10);
  if (tB > 0.01) {
    g.tex(`\\textcolor{${P.green}}{b(y)} = \\frac{1}{\\sqrt{2\\pi}}e^{-y^2/2}`, 168, 434, 36, 'formula', {
      color: P.white,
      a: tB,
      align: 'left',
      write: tB,
    });
    safeText(g, 'Base Measure', 168, 490, 21, 'gloss', {
      color: P.gloss,
      a: tB * 0.9,
      align: 'left',
    });
  }

  // Slot 2: T(y)
  const tTA = Math.max(intro * 0.16, tT);
  g.line([135, 538, 135, 638], P.cyan, 4.2, tTA, false, true, false, 10);
  if (tT > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{T(y)} = y`, 168, 576, 38, 'formula', {
      color: P.white,
      a: tT,
      align: 'left',
      write: tT,
    });
    safeText(g, 'Sufficient Statistic', 168, 626, 21, 'gloss', {
      color: P.gloss,
      a: tT * 0.9,
      align: 'left',
    });
  }

  // Slot 3: eta = mu (1:1 Identity spotlight)
  const etaA = Math.max(intro * 0.16, tEta);
  g.line([135, 674, 135, 786], P.gold, 4.2, etaA, false, true, false, 12);
  if (tEta > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\eta} = \\textcolor{${P.gold}}{\\mu}`, 168, 718, 44, 'formula', {
      color: P.gold,
      a: tEta,
      align: 'left',
      write: tEta,
      glow: 8,
    });
    safeText(g, 'Identity η = μ', 168, 774, 22, 'anchor', {
      color: P.gold,
      a: tEta * 0.94,
      align: 'left',
    });
  }

  // Right Stage: Luminous Purple Quadratic Parabola a(eta) = 1/2 eta^2
  const plotA = Math.max(intro * 0.22, tA);
  drawAxes2D(g, S23_AX, {
    a: plotA,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.12,
  });
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, S23_AX.x1 + 28, S23_AX.y0, 26, 'formula', {color: P.gold, a: plotA});
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)}`, S23_AX.x0 - 12, S23_AX.y1 - 30, 26, 'formula', {
    color: P.purple,
    a: plotA,
    align: 'left',
  });

  const drawProg = Math.max(0.12, Math.max(tA, tPara));
  drawCurveFill(g, S23_AX, gaussianLogPart, 0, P.purple, {
    color2: P.magenta,
    t: drawProg,
    fillAlpha: 0.17,
    a: plotA,
    main: true,
  });
  drawCurve2D(g, S23_AX, gaussianLogPart, {
    color: P.purple,
    st: 4.0,
    a: plotA,
    t: drawProg,
    glow: 14,
    main: true,
  });

  // Bounded tangent sweep settling rock-steady at eta = 1.15 (zero idle shimmer!)
  if (tPara > 0.01) {
    const glide = on(b, 'parabola', 96);
    const etaProbe = mix(-1.25, 1.15, glide);
    const yProbe = gaussianLogPart(etaProbe);
    drawTangent2D(g, S23_AX, etaProbe, yProbe, etaProbe, 0.85, P.gold, {
      a: tPara * 0.92,
      st: 2.6,
      glow: 8,
    });
  }

  if (tA > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\frac{1}{2}\\textcolor{${P.gold}}{\\eta}^2`, 1450, 418, 40, 'formula', {
      color: P.white,
      a: tA,
      write: tA,
      glow: 8,
    });
  }
  safeText(g, 'Gaussian Verified', 1450, 834, 22, 'anchor', {
    color: P.purple,
    a: plotA * 0.92,
  });
}

// ===========================================================================
// SCENE 24 (A3S04): l04_24_bernoulli_gaussian_comparison
// MUSEUM-GRADE 300gsm ARCHIVAL COTTON-PAPER PLATE #2 (ZERO CJK, PAPER_INK!)
// ===========================================================================
function paintS24(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tT = on(b, 'rowT', 36);
  const tB = on(b, 'rowB', 36);
  const tEta = on(b, 'rowEta', 36);
  const tA = on(b, 'rowA', 36);
  const tUnk = on(b, 'unknownVar', 42);
  const tVec = on(b, 'vecEta', 48);
  const tDisp = on(b, 'dispTau', 40);

  // 300gsm Archival Cotton Paper Sheet (84.6% wide, bottom y=844 <= 860!)
  const px = 148;
  const py = 84;
  const pw = 1624;
  const ph = 760;
  g.paper([px, py, pw, ph], intro, 22924);

  const cComp = px + 190;
  const cBern = px + 635;
  const cGaus = px + 1235;

  // Subtle botanical watercolor column-header washes under archival text
  g.watercolor([px + 365, py + 86, 540, 46], PAPER_INK.irisWash, {
    a: intro * 0.22,
    t: intro,
    style: 'wash',
    seed: 2401,
  });
  g.watercolor([px + 965, py + 86, 540, 46], PAPER_INK.prussianWash, {
    a: intro * 0.22,
    t: intro,
    style: 'wash',
    seed: 2402,
  });

  // Masthead title & master exponential-family template (fountain-pen carbon ink)
  safeText(g, 'Bernoulli vs. Gaussian', px + 56, py + 46, 28, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.tex(`p(y;\\eta) = b(y)\\exp\\!\\left(\\eta^T T(y) - a(\\eta)\\right)`, px + pw - 56, py + 46, 27, 'formula', {
    color: PAPER_INK.carbon,
    a: intro * 0.94,
    align: 'right',
    ink: 'fountain',
  });
  g.booktabsRule(px + 50, px + pw - 50, py + 76, PAPER_INK.carbon, {
    a: intro * 0.9,
    t: intro,
    double: true,
    seed: 241,
  });

  // Column headers
  safeText(g, 'Component', cComp, py + 110, 22, 'anchor', {color: PAPER_INK.sepia, a: intro, weight: 700});
  safeText(g, 'Bernoulli (φ)', cBern, py + 110, 25, 'anchor', {color: PAPER_INK.iris, a: intro, weight: 700});
  safeText(g, 'Gaussian (σ² = 1)', cGaus, py + 110, 25, 'anchor', {color: PAPER_INK.prussian, a: intro, weight: 700});
  g.booktabsRule(px + 50, px + pw - 50, py + 138, PAPER_INK.carbon, {
    a: intro * 0.78,
    t: intro,
    double: false,
    seed: 242,
  });

  // Delicate fountain-pen vertical guides
  g.inkLine([px + 340, py + 88, px + 340, py + 534], PAPER_INK.faintRule, {
    st: 1.1,
    a: intro * 0.42,
    wobble: 0.3,
    wetTip: false,
    seed: 243,
  });
  g.inkLine([px + 942, py + 88, px + 942, py + 534], PAPER_INK.faintRule, {
    st: 1.1,
    a: intro * 0.42,
    wobble: 0.3,
    wetTip: false,
    seed: 244,
  });

  const yR1 = py + 188; // b(y)
  const yR2 = py + 286; // T(y)
  const yR3 = py + 384; // eta
  const yR4 = py + 484; // a(eta)

  // Row 1: Base Measure b(y)
  const r1A = mix(0.42, 1, tB) * intro;
  g.tex(`\\textcolor{${PAPER_INK.emerald}}{b(y)}`, cComp, yR1, 32, 'formula', {
    color: PAPER_INK.carbon,
    a: r1A,
    ink: 'fountain',
  });
  safeText(g, 'Base Measure', cComp, yR1 + 31, 19, 'source', {color: PAPER_INK.sepia, a: r1A * 0.9});
  g.tex(`1`, cBern, yR1, 34, 'formula', {color: PAPER_INK.carbon, a: r1A, ink: 'fountain'});
  g.tex(`\\frac{1}{\\sqrt{2\\pi}}\\,e^{-y^2/2}`, cGaus, yR1, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: r1A,
    ink: 'fountain',
  });
  g.inkLine([px + 52, py + 238, px + pw - 52, py + 238], PAPER_INK.faintRule, {
    st: 1.0,
    a: intro * 0.38,
    wobble: 0.25,
    wetTip: false,
    seed: 245,
  });

  // Row 2: Sufficient Statistic T(y) = y (emerald watercolor wash uniting both columns!)
  const r2A = mix(0.42, 1, tT) * intro;
  if (tT > 0.01) {
    g.watercolor([px + 370, yR2 - 28, 1135, 56], PAPER_INK.emeraldWash, {
      a: tT * intro * 0.22,
      t: tT,
      style: 'wash',
      seed: 2406,
    });
  }
  g.tex(`\\textcolor{${PAPER_INK.prussian}}{T(y)}`, cComp, yR2, 32, 'formula', {
    color: PAPER_INK.carbon,
    a: r2A,
    ink: 'fountain',
  });
  safeText(g, 'Sufficient Stat', cComp, yR2 + 31, 19, 'source', {color: PAPER_INK.sepia, a: r2A * 0.9});
  g.tex(`y`, cBern, yR2, 36, 'formula', {color: PAPER_INK.carbon, a: r2A, ink: 'fountain'});
  g.tex(`y`, cGaus, yR2, 36, 'formula', {color: PAPER_INK.carbon, a: r2A, ink: 'fountain'});
  g.inkLine([cBern + 54, yR2, cGaus - 54, yR2], PAPER_INK.emerald, {
    st: 1.8,
    a: tT * intro * 0.72,
    t: tT,
    dashed: true,
    wobble: 0.4,
    seed: 246,
  });
  safeText(g, 'Same Template', 1083, yR2 - 24, 20, 'anchor', {
    color: PAPER_INK.emerald,
    a: tT * intro * 0.96,
    weight: 700,
  });
  g.inkLine([px + 52, py + 336, px + pw - 52, py + 336], PAPER_INK.faintRule, {
    st: 1.0,
    a: intro * 0.38,
    wobble: 0.25,
    wetTip: false,
    seed: 247,
  });

  // Row 3: Natural Parameter eta
  const r3A = mix(0.42, 1, tEta) * intro;
  g.tex(`\\textcolor{${PAPER_INK.ochre}}{\\eta}`, cComp, yR3, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: r3A,
    ink: 'fountain',
  });
  safeText(g, 'Natural Param', cComp, yR3 + 31, 19, 'source', {color: PAPER_INK.sepia, a: r3A * 0.9});
  g.tex(`\\log\\frac{\\phi}{1-\\phi} \\quad\\Big(\\phi = \\frac{1}{1+e^{-\\eta}}\\Big)`, cBern, yR3, 30, 'formula', {
    color: PAPER_INK.carbon,
    a: r3A,
    ink: 'fountain',
  });
  g.tex(`\\mu`, cGaus, yR3, 36, 'formula', {color: PAPER_INK.carbon, a: r3A, ink: 'fountain'});
  g.inkLine([px + 52, py + 434, px + pw - 52, py + 434], PAPER_INK.faintRule, {
    st: 1.0,
    a: intro * 0.38,
    wobble: 0.25,
    wetTip: false,
    seed: 248,
  });

  // Row 4: Log-Partition a(eta) + archival fountain-pen sparklines
  const r4A = mix(0.42, 1, tA) * intro;
  g.tex(`\\textcolor{${PAPER_INK.iris}}{a(\\eta)}`, cComp, yR4, 32, 'formula', {
    color: PAPER_INK.carbon,
    a: r4A,
    ink: 'fountain',
  });
  safeText(g, 'Log-Partition', cComp, yR4 + 31, 19, 'source', {color: PAPER_INK.sepia, a: r4A * 0.9});
  g.tex(`\\log(1 + e^{\\eta})`, cBern - 72, yR4, 33, 'formula', {
    color: PAPER_INK.carbon,
    a: r4A,
    ink: 'fountain',
  });
  g.tex(`\\frac{1}{2}\\,\\eta^2`, cGaus - 72, yR4, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: r4A,
    ink: 'fountain',
  });

  // Archival softplus sparkline beside Bernoulli a(eta)
  const spAx = createAxes2D({
    x0: cBern + 112,
    y0: yR4 + 26,
    x1: cBern + 236,
    y1: yR4 - 28,
    xRange: [-3, 3],
    yRange: [0, 3.3],
  });
  g.inkLine([spAx.x0, spAx.y0, spAx.x1, spAx.y0], PAPER_INK.faintRule, {
    st: 1.2,
    a: r4A * 0.8,
    wobble: 0.3,
    wetTip: false,
    seed: 251,
  });
  drawCurve2D(g, spAx, softplus, {color: PAPER_INK.iris, st: 2.6, a: r4A, glow: 0, main: false});

  // Archival quadratic sparkline beside Gaussian a(eta)
  const paAx = createAxes2D({
    x0: cGaus + 92,
    y0: yR4 + 26,
    x1: cGaus + 216,
    y1: yR4 - 28,
    xRange: [-2.2, 2.2],
    yRange: [0, 2.6],
  });
  g.inkLine([paAx.x0, paAx.y0, paAx.x1, paAx.y0], PAPER_INK.faintRule, {
    st: 1.2,
    a: r4A * 0.8,
    wobble: 0.3,
    wetTip: false,
    seed: 252,
  });
  drawCurve2D(g, paAx, gaussianLogPart, {color: PAPER_INK.prussian, st: 2.6, a: r4A, glow: 0, main: false});

  // Heavy double booktabs closing rule
  g.booktabsRule(px + 50, px + pw - 50, py + 536, PAPER_INK.carbon, {
    a: intro * 0.9,
    t: intro,
    double: true,
    seed: 249,
  });

  // Lower Archival Margin Note: Unknown Variance sigma^2 -> 2D eta & dispersion tau
  const unkA = Math.max(intro * 0.25, tUnk);
  if (tUnk > 0.01) {
    g.watercolor([px + 50, py + 566, pw - 100, 126], PAPER_INK.ochreWash, {
      a: tUnk * intro * 0.16,
      t: tUnk,
      style: 'wash',
      seed: 2410,
    });
  }
  safeText(g, 'Unknown σ² → ℝ²', px + 68, py + 592, 23, 'anchor', {
    color: PAPER_INK.vermilion,
    a: unkA,
    align: 'left',
    weight: 700,
  });

  if (tVec > 0.01) {
    g.tex(`\\eta = \\left(\\frac{\\mu}{\\sigma^2},\\;-\\frac{1}{2\\sigma^2}\\right)^T \\in \\mathbb{R}^2, \\qquad T(y) = (y,\\;y^2)^T`,
      px + 720,
      py + 650,
      30,
      'formula',
      {color: PAPER_INK.carbon, a: tVec, write: tVec, ink: 'fountain'},
    );
  }
  if (tDisp > 0.01) {
    g.inkLine([px + 1230, py + 608, px + 1230, py + 682], PAPER_INK.faintRule, {
      st: 1.2,
      a: tDisp * 0.65,
      wobble: 0.3,
      wetTip: false,
      seed: 253,
    });
    safeText(g, 'Dispersion τ', px + 1410, py + 618, 20, 'anchor', {
      color: PAPER_INK.ochre,
      a: tDisp,
      weight: 700,
    });
    g.tex(`c(\\tau) = \\sigma^2`, px + 1410, py + 662, 28, 'formula', {
      color: PAPER_INK.carbon,
      a: tDisp,
      write: tDisp,
      ink: 'fountain',
    });
  }

  // Archival source signature bottom-right
  safeText(g, 'Ma & Ng, CS229 Notes §3.1', px + pw - 56, py + ph - 26, 19, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// SCENE 25 (A3S05): l04_25_exp_family_zoo_prism (3D OPTICAL PRISM #2!)
// ===========================================================================
function paintS25(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tMother = onAt(b, 40, 48);
  const tGauss = on(b, 'gaussBeam', 42);
  const tBern = on(b, 'bernBeam', 42);
  const tPois = on(b, 'poisBeam', 42);
  const tGamma = on(b, 'gammaBeam', 42);
  const tWarn = on(b, 'notSame', 40);
  const tBeta = on(b, 'betaBeam', 42);
  const tMulti = on(b, 'multiBeam', 42);

  // Smooth bounded 3D orbital glide across the scene, settling into a poised hero pose
  const orbitT = ease((b.frame - 30) / 2360);
  const spin = mix(-0.18, 0.38, orbitT);
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.40, orbitT),
    pitch: 0.34,
    dist: 4.9,
    cx: 650,
    cy: 445,
    scale: 640,
    lightDir: [0.45, -0.55, 0.72],
  });

  // Left incoming white-gold mother beam into crystal face
  g.zoomRibbon([66, 76, 445], [552, 572, 445], P.gold, {
    fill2: P.white,
    line: P.white,
    st: 1.4,
    a: intro * 0.55,
    fillAlpha: 0.22,
    t: intro,
    main: true,
    glow: 12,
  });
  g.line([62, 445, 572, 445], P.white, 4.4, intro * 0.96, false, true, false, 18);
  g.line([62, 445, 572, 445], P.gold, 2.0, intro * 0.88, false, false, false, 10);

  // Mother formula floating above incident beam with generous clearance from crystal
  if (tMother > 0.01) {
    g.tex(`p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
      244,
      344,
      24,
      'formula',
      {color: P.white, a: tMother, write: tMother, glow: 6},
    );
  }
  safeText(g, 'Exponential Family', 268, 508, 22, 'anchor', {
    color: P.gold,
    a: intro * 0.92,
  });

  // Centerpiece 3D Optical Dispersion Crystal (cinema3d.ts)
  drawOpticalCrystal3D(g, cam, spin, intro);

  // 6 Refracted Spectral Beams & Real Mathematical Mini-Distributions
  const exitX = 740;
  const exitY = 445;
  const plotX0 = 1075;
  const plotX1 = 1310;
  const domX = 1392;
  const lblX = 1488;

  const specs: readonly {
    y: number;
    t: number;
    color: string;
    latex: string;
    label: string;
    drawMini: (ax: Axes2D, a: number) => void;
  }[] = [
    {
      y: 114,
      t: Math.max(intro * 0.3, tGauss),
      color: P.cyan,
      latex: `\\mathbb{R}`,
      label: 'Gaussian',
      drawMini: (ax, a) => {
        drawCurveFill(g, ax, x => gaussianPdf(x, 0, 0.85), 0, P.cyan, {fillAlpha: 0.22, a, steps: 40});
        drawCurve2D(g, ax, x => gaussianPdf(x, 0, 0.85), {color: P.cyan, st: 2.8, a, glow: 8, steps: 44, main: false});
      },
    },
    {
      y: 232,
      t: Math.max(intro * 0.3, tBern),
      color: P.blue,
      latex: `\\{0,1\\}`,
      label: 'Bernoulli',
      drawMini: (ax, a) => {
        const vals: readonly [number, number][] = [
          [-1.1, 0.36],
          [1.1, 0.64],
        ];
        for (const [xv, pv] of vals) {
          const sx = ax.px(xv);
          const sy = ax.py(pv);
          g.gradRect([sx - 15, sy, 30, ax.y0 - sy], P.blue, P.cyan, {
            dir: 'y',
            line: P.lightCyan,
            st: 1.4,
            a: a * 0.88,
            glow: 6,
            main: false,
          });
        }
      },
    },
    {
      y: 350,
      t: Math.max(intro * 0.3, tPois),
      color: P.green,
      latex: `\\mathbb{Z}_{\\ge 0}`,
      label: 'Poisson · Counts',
      drawMini: (ax, a) => {
        for (const bar of POISSON_BARS) {
          const sx = mix(ax.x0 + 12, ax.x1 - 12, bar.k / 8);
          const h = (ax.y0 - ax.y1) * (bar.p / 0.25);
          g.data([sx - 6, ax.y0 - h, 12, h], P.green, a * 0.88, 4);
        }
      },
    },
    {
      y: 468,
      t: Math.max(intro * 0.3, tGamma),
      color: P.gold,
      latex: `\\mathbb{R}_{>0}`,
      label: 'Gamma · Exp',
      drawMini: (ax, a) => {
        drawCurveFill(g, ax, x => gammaPdf(x, 2.4, 1.15), 0, P.gold, {fillAlpha: 0.2, a, steps: 40});
        drawCurve2D(g, ax, x => gammaPdf(x, 2.4, 1.15), {color: P.gold, st: 2.8, a, glow: 8, steps: 44, main: false});
        drawCurve2D(g, ax, x => expPdf(x, 0.62) * 0.58, {
          color: P.orange,
          st: 2.1,
          a: a * 0.85,
          dashed: true,
          glow: 4,
          steps: 36,
          main: false,
        });
      },
    },
    {
      y: 626,
      t: Math.max(intro * 0.3, tBeta),
      color: P.pink,
      latex: `[0,1]`,
      label: 'Beta · Dirichlet',
      drawMini: (ax, a) => {
        drawCurveFill(g, ax, x => betaPdf(x, 2.3, 5.2), 0, P.pink, {fillAlpha: 0.2, a, steps: 40});
        drawCurve2D(g, ax, x => betaPdf(x, 2.3, 5.2), {color: P.pink, st: 2.8, a, glow: 8, steps: 44, main: false});
      },
    },
    {
      y: 748,
      t: Math.max(intro * 0.3, tMulti),
      color: P.purple,
      latex: `\\{1,\\dots,k\\}`,
      label: 'Multinomial',
      drawMini: (ax, a) => {
        const cols = [P.cyan, P.purple, P.green, P.gold];
        MULTINOMIAL_BARS.forEach((bar, idx) => {
          const sx = mix(ax.x0 + 24, ax.x1 - 24, idx / 3);
          const h = (ax.y0 - ax.y1) * (bar.p / 0.5);
          g.data([sx - 12, ax.y0 - h, 24, h], cols[idx], a * 0.9, 5);
        });
      },
    },
  ];

  const xRanges: readonly (readonly [number, number])[] = [
    [-3.0, 3.0],
    [-2.2, 2.2],
    [0, 8],
    [0, 7.5],
    [0, 1],
    [0, 4],
  ];
  const yRanges: readonly (readonly [number, number])[] = [
    [0, 0.48],
    [0, 0.78],
    [0, 1.0],
    [0, 0.38],
    [0, 1.15],
    [0, 1.0],
  ];

  specs.forEach((sp, i) => {
    const a = sp.t;
    if (a <= 0.01) return;
    g.bezier(
      [exitX, exitY + (i - 2.5) * 16],
      [exitX + 135, mix(exitY, sp.y, 0.45)],
      [plotX0 - 115, sp.y],
      [plotX0 - 16, sp.y],
      sp.color,
      {st: 3.0, a: a * 0.88, t: a, arrow: true, main: true, glow: 10},
    );

    const ax = createAxes2D({
      x0: plotX0,
      y0: sp.y + 32,
      x1: plotX1,
      y1: sp.y - 34,
      xRange: xRanges[i],
      yRange: yRanges[i],
    });
    g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.axis, 1.4, a * 0.75, false, true);
    sp.drawMini(ax, a);

    g.tex(sp.latex, domX, sp.y, 24, 'formula', {color: sp.color, a: a * 0.95});
    safeText(g, sp.label, lblX, sp.y, 23, 'anchor', {
      color: sp.color,
      a,
      align: 'left',
      weight: 700,
    });
  });

  // Generous clearance slot (y = 524..568) between Gamma/Exp (468) and Beta (626)
  if (tWarn > 0.01) {
    g.line([1075, 528, 1795, 528], P.coral, 2.2, tWarn * 0.9, false, false, false, 10);
    safeText(g, 'Exp ≠ Exp-Family', 1435, 554, 22, 'anchor', {
      color: P.coral,
      a: tWarn,
      weight: 700,
    });
  }
}

// ===========================================================================
// SCENE 26 (A3S06): l04_26_mle_concavity_nll_convexity
// ===========================================================================
const S26_LEFT = createAxes2D({
  x0: 112,
  y0: 716,
  x1: 804,
  y1: 250,
  xRange: [-2.6, 4.1],
  yRange: [-2.4, -0.35],
});

const S26_RIGHT = createAxes2D({
  x0: 1116,
  y0: 716,
  x1: 1808,
  y1: 250,
  xRange: [-2.6, 4.1],
  yRange: [0.35, 2.4],
});

function paintS26(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tConc = on(b, 'concavePeak', 42);
  const tFlip = on(b, 'flipArc', 50);
  const tNll = on(b, 'nllBowl', 48);
  const tConv = on(b, 'convexLaw', 42);
  const tGlob = on(b, 'globalOpt', 44);

  // LEFT STAGE: Strictly Concave Log-Likelihood Arch l(eta)
  drawAxes2D(g, S26_LEFT, {
    a: intro,
    xTicks: [-2, 0, 2, 4],
    yTicks: [-2.0, -1.5, -1.0, -0.5],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, S26_LEFT.x1 + 26, S26_LEFT.y0, 25, 'formula', {color: P.gold, a: intro});
  g.tex(`\\ell(\\eta)`, S26_LEFT.x0 - 12, S26_LEFT.y1 - 30, 26, 'formula', {
    color: P.cyan,
    a: intro,
    align: 'left',
  });

  g.tex(`\\ell(\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.gold}}{\\eta}^T T(y) - \\textcolor{${P.purple}}{a(\\eta)} + \\log \\textcolor{${P.green}}{b(y)}`,
    458,
    138,
    31,
    'formula',
    {color: P.white, a: intro},
  );

  const domeProg = Math.max(0.2, intro);
  drawCurveFill(g, S26_LEFT, mleLogLik, -2.4, P.cyan, {
    color2: P.blue,
    t: domeProg,
    fillAlpha: 0.17,
    a: intro,
    main: true,
  });
  drawCurve2D(g, S26_LEFT, mleLogLik, {
    color: P.cyan,
    st: 4.0,
    a: intro,
    t: domeProg,
    glow: 14,
    main: true,
  });

  // Bounded supporting tangent sweeping up to the concave summit & settling rock-steady!
  const leftGlide = ease((b.frame - 160) / 1180);
  const etaLeft = mix(-1.45, MLE_ETA_STAR, leftGlide);
  drawTangent2D(g, S26_LEFT, etaLeft, mleLogLik(etaLeft), mleLogLikDeriv(etaLeft), 1.05, P.lightCyan, {
    a: intro * 0.78,
    st: 2.2,
    dashed: true,
    glow: 6,
  });

  if (tConc > 0.01) {
    drawProbe2D(g, S26_LEFT, MLE_ETA_STAR, MLE_PEAK_Y, {
      a: tConc,
      vProgress: tConc,
      color: P.gold,
      glow: 14,
    });
    g.tex(`\\max_{\\eta}\\,\\ell(\\eta)`, S26_LEFT.px(MLE_ETA_STAR) + 22, S26_LEFT.py(MLE_PEAK_Y) - 26, 25, 'formula', {
      color: P.gold,
      a: tConc,
      align: 'left',
      glow: 6,
    });
  }
  safeText(g, 'Concave MLE', 458, 786, 23, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    weight: 700,
  });

  // CENTER MIRROR-FLIP ARC: -1 inversion
  const flipA = Math.max(intro * 0.18, tFlip);
  g.bezier([848, 412], [925, 340], [995, 340], [1072, 412], P.gold, {
    st: 3.4,
    a: flipA,
    t: Math.max(0.15, tFlip),
    arrow: true,
    main: true,
    glow: 12,
  });
  g.bezier([1072, 528], [995, 600], [925, 600], [848, 528], P.green, {
    st: 2.6,
    a: flipA * 0.75,
    t: Math.max(0.15, tFlip),
    arrow: true,
    dashed: true,
    glow: 8,
  });
  g.tex(`\\times\\,(-1)`, 960, 470, 30, 'formula', {color: P.gold, a: flipA, glow: 8});

  // RIGHT STAGE: Strictly Convex Negative Log-Likelihood Bowl NLL(eta)
  const rightA = Math.max(intro * 0.16, tNll);
  drawAxes2D(g, S26_RIGHT, {
    a: rightA,
    xTicks: [-2, 0, 2, 4],
    yTicks: [0.5, 1.0, 1.5, 2.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, S26_RIGHT.x1 + 26, S26_RIGHT.y0, 25, 'formula', {color: P.gold, a: rightA});
  g.tex(`-\\ell(\\eta)`, S26_RIGHT.x0 - 12, S26_RIGHT.y1 - 30, 26, 'formula', {
    color: P.green,
    a: rightA,
    align: 'left',
  });

  if (tNll > 0.01) {
    g.tex(`-\\ell(\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.purple}}{a(\\eta)} - \\textcolor{${P.gold}}{\\eta}^T T(y) - \\log \\textcolor{${P.green}}{b(y)}`,
      1462,
      138,
      31,
      'formula',
      {color: P.white, a: tNll, write: tNll, glow: 5},
    );
  }

  const bowlProg = Math.max(0.15, tNll);
  drawCurveFill(g, S26_RIGHT, nllLoss, 2.4, P.green, {
    color2: P.cyan,
    t: bowlProg,
    fillAlpha: 0.14,
    a: rightA,
    main: true,
  });
  drawCurve2D(g, S26_RIGHT, nllLoss, {
    color: P.green,
    st: 4.0,
    a: rightA,
    t: bowlProg,
    glow: 14,
    main: true,
  });

  // Bounded supporting tangent gliding down the convex valley & settling rock-steady at eta*!
  if (tNll > 0.01) {
    const rightGlide = on(b, 'nllBowl', 520);
    const etaRight = mix(2.75, MLE_ETA_STAR, rightGlide);
    drawTangent2D(g, S26_RIGHT, etaRight, nllLoss(etaRight), nllLossDeriv(etaRight), 1.05, P.gold, {
      a: tNll * 0.82,
      st: 2.2,
      dashed: true,
      glow: 6,
    });
  }

  // Unique Global Minimum Valley marker (bounded confirmation halo, zero infinite modulo loop!)
  if (tConv > 0.01) {
    drawProbe2D(g, S26_RIGHT, MLE_ETA_STAR, NLL_MIN_Y, {
      a: tConv,
      vProgress: tConv,
      color: P.gold,
      glow: 14,
    });
    const bloom = on(b, 'globalOpt', 64);
    if (bloom > 0.01 && bloom < 0.99) {
      drawRing(g, S26_RIGHT.px(MLE_ETA_STAR), S26_RIGHT.py(NLL_MIN_Y), mix(14, 30, bloom), P.gold, {
        st: 2.2,
        a: (1 - bloom) * 0.9,
        glow: 10,
      });
    }
    g.tex(`\\min_{\\eta}\\,(-\\ell(\\eta))`, S26_RIGHT.px(MLE_ETA_STAR), S26_RIGHT.py(NLL_MIN_Y) - 68, 25, 'formula', {
      color: P.gold,
      a: tConv,
      align: 'center',
      glow: 6,
    });
  }

  safeText(g, 'Convex NLL', 1462, 786, 23, 'anchor', {
    color: P.green,
    a: rightA * 0.94,
    weight: 700,
  });

  if (tGlob > 0.01) {
    safeText(g, 'Global Minimum', 960, 836, 24, 'anchor', {
      color: P.gold,
      a: tGlob,
      weight: 700,
    });
  }
}

// ===========================================================================
// SCENE 27 (A3S07): l04_27_log_partition_moments_question (QUESTION #2!)
// CRITICAL: Keep (960, 843) spotless (all marks <= y=760) & 100% frozen during hold!
// ===========================================================================
const S27_AX = createAxes2D({
  x0: 118,
  y0: 455,
  x1: 725,
  y1: 205,
  xRange: [-3.2, 3.6],
  yRange: [0, 0.48],
});

function paintS27(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tLogIntro = on(b, 'logPartIntro', 42);
  const tInt = on(b, 'intPain', 46);
  const tInf = on(b, 'infInt', 42);
  const tLogP = on(b, 'logPart', 44);
  const tDimLeft = mix(1, 0.30, tLogP);
  const tAsk = on(b, 'pauseAsk', 38);
  const tOp = on(b, 'operatorSlot', 44);

  // LEFT STAGE (x: 100..755, y: 185..725): Heavy classical integral route
  const leftA = intro * tDimLeft;
  drawAxes2D(g, S27_AX, {
    a: leftA * 0.9,
    xTicks: [-2, 0, 2],
    gridAlpha: 0.08,
    main: true,
  });

  const nSlices = 24;
  for (let i = 0; i < nSlices; i++) {
    const xv = mix(-2.9, 3.3, (i + 0.5) / nSlices);
    const sx = S27_AX.px(xv);
    const sy = S27_AX.py(complexDensity(xv));
    g.line([sx, S27_AX.y0, sx, sy], P.coral, 2.2, leftA * tInt * 0.44, false, false);
  }
  drawCurve2D(g, S27_AX, complexDensity, {
    color: P.coral,
    st: 3.2,
    a: leftA,
    t: intro,
    glow: 6,
    main: true,
  });

  if (tInt > 0.01) {
    g.tex(`\\mathbb{E}[y] = \\int_{-\\infty}^{\\infty} y\\,p(y;\\eta)\\,dy`, 420, 548, 31, 'formula', {
      color: P.white,
      a: leftA * tInt,
      write: tInt,
    });
  }
  g.tex(`\\operatorname{Var}(y) = \\int_{-\\infty}^{\\infty} (y-\\mu)^2\\,p(y;\\eta)\\,dy`, 420, 626, 28, 'formula', {
    color: P.gloss,
    a: leftA * Math.max(0.2, tInf),
  });
  safeText(g, 'Skip Integration', 420, 706, 22, 'anchor', {
    color: P.coral,
    a: leftA * 0.94,
    weight: 700,
  });

  // Clean vertical separator
  g.line([815, 175, 815, 715], P.axis, 1.3, intro * 0.36, false, true, true);

  // RIGHT STAGE (x: 880..1820, y: 175..725): Radiant a(eta) -> [ ? ] -> E[y] & Var(y)
  const rightA = Math.max(intro * 0.24, Math.max(tLogIntro * 0.65, tLogP));
  const cxA = 1045;
  const cyA = 432;

  // Rock-steady concentric purple-gold halo (zero idle sine breathing -> maxDelta=0 during hold!)
  const ringGrow = mix(0.88, 1.0, tLogP);
  drawRing(g, cxA, cyA, 82 * ringGrow, P.purple, {st: 3.0, a: rightA * 0.88, glow: 16, main: true});
  drawRing(g, cxA, cyA, 100 * ringGrow, P.gold, {st: 1.6, a: rightA * 0.5, glow: 10});
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)}`, cxA, cyA, 56, 'formula', {
    color: P.purple,
    a: rightA,
    glow: 14,
  });
  safeText(g, 'Secret of a(η)', cxA, cyA + 132, 22, 'anchor', {
    color: P.purple,
    a: rightA * 0.95,
    weight: 700,
  });

  // Two luminous mystery operator slots [ ? ] branching to E[y] and Var(y)
  const opA = Math.max(rightA * 0.28, tOp);
  const slotX = 1365;
  const topY = 308;
  const botY = 556;

  // Upper branch: a(eta) -> [ ? ] -> E[y]
  g.bezier([cxA + 96, cyA - 28], [1195, cyA - 74], [1240, topY], [slotX - 66, topY], P.cyan, {
    st: 3.0,
    a: opA * 0.92,
    t: opA,
    arrow: true,
    main: true,
    glow: 10,
  });
  g.rect([slotX - 58, topY - 40, 116, 80], P.gold, 2.6, opA, true, true, 12);
  g.tex(`\\textcolor{${P.gold}}{?}`, slotX, topY, 44, 'formula', {color: P.gold, a: opA, glow: 12});
  drawArrowProg(g, slotX + 68, topY, 1552, topY, opA, P.cyan, {st: 3.0, a: opA * 0.92, glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[y]}`, 1678, topY, 46, 'formula', {color: P.cyan, a: opA, glow: 10});
  safeText(g, 'Mean', 1678, topY + 54, 21, 'gloss', {color: P.gloss, a: opA * 0.9});

  // Lower branch: a(eta) -> [ ? ] -> Var(y)
  g.bezier([cxA + 96, cyA + 28], [1195, cyA + 74], [1240, botY], [slotX - 66, botY], P.green, {
    st: 3.0,
    a: opA * 0.92,
    t: opA,
    arrow: true,
    main: true,
    glow: 10,
  });
  g.rect([slotX - 58, botY - 40, 116, 80], P.gold, 2.6, opA, true, true, 12);
  g.tex(`\\textcolor{${P.gold}}{?}`, slotX, botY, 44, 'formula', {color: P.gold, a: opA, glow: 12});
  drawArrowProg(g, slotX + 68, botY, 1552, botY, opA, P.green, {st: 3.0, a: opA * 0.92, glow: 10, main: true});
  g.tex(`\\textcolor{${P.green}}{\\operatorname{Var}(y)}`, 1678, botY, 44, 'formula', {color: P.green, a: opA, glow: 10});
  safeText(g, 'Variance', 1678, botY + 54, 21, 'gloss', {color: P.gloss, a: opA * 0.9});

  // Single bounded highlight sweep on operator slots before settling cleanly before f=2350
  const pulseSweep = on(b, 'operatorSlot', 90);
  if (pulseSweep > 0.01 && pulseSweep < 0.99) {
    const glowRingA = Math.sin(Math.PI * pulseSweep) * 0.85;
    drawRing(g, slotX, topY, mix(36, 62, pulseSweep), P.gold, {st: 2.0, a: glowRingA, glow: 10});
    drawRing(g, slotX, botY, mix(36, 62, pulseSweep), P.gold, {st: 2.0, a: glowRingA, glow: 10});
  }

  // Sparse Pause & Think prompt cleanly at y = 744, leaving 65px+ above the (960, 843) gold countdown ring!
  if (tAsk > 0.01) {
    safeText(g, 'Pause & Think', 960, 744, 24, 'question', {
      color: P.gold,
      a: tAsk,
      weight: 700,
    });
  }
}

// ===========================================================================
// SCENE 28 (A3S08): l04_28_derivatives_of_log_partition
// ===========================================================================
const S28_GAUSS_AX = createAxes2D({
  x0: 118,
  y0: 726,
  x1: 495,
  y1: 446,
  xRange: [-2.4, 2.4],
  yRange: [0, 3.2],
});

const S28_BERN_AX = createAxes2D({
  x0: 1042,
  y0: 726,
  x1: 1418,
  y1: 446,
  xRange: [-3.4, 3.4],
  yRange: [0, 3.6],
});

function paintS28(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tDiff = on(b, 'diffReveal', 46);
  const tD1 = on(b, 'firstDeriv', 40);
  const tD2 = on(b, 'secondDeriv', 40);
  const tGauss = on(b, 'focus', 42);
  const tGD1 = on(b, 'gD1', 36);
  const tGD2 = on(b, 'gD2', 36);
  const tBern = on(b, 'bernCheck', 42);
  const tBD1 = on(b, 'bD1', 36);
  const tBD2 = on(b, 'bD2', 32);

  // TOP MASTER CUMULANT THEOREM
  if (tDiff > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[y;\\eta]} = \\textcolor{${P.gold}}{\\frac{\\partial}{\\partial \\eta}}\\,\\textcolor{${P.purple}}{a(\\eta)}, \\qquad \\textcolor{${P.green}}{\\operatorname{Var}(y;\\eta)} = \\textcolor{${P.gold}}{\\frac{\\partial^2}{\\partial \\eta^2}}\\,\\textcolor{${P.purple}}{a(\\eta)}`,
      960,
      152,
      46,
      'formula',
      {color: P.white, a: tDiff, write: tDiff, glow: 8},
    );
  }
  g.line([335, 222, 860, 222], P.cyan, 2.4, Math.max(intro * 0.2, tD1) * 0.85, false, true, false, 8);
  safeText(g, "a'(η) = E[y]", 598, 256, 22, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.2, tD1),
    weight: 700,
  });

  g.line([1040, 222, 1615, 222], P.green, 2.4, Math.max(intro * 0.2, tD2) * 0.85, false, true, false, 8);
  safeText(g, "a''(η) = Var(y)", 1328, 256, 22, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.2, tD2),
    weight: 700,
  });

  g.line([95, 308, 1825, 308], P.axis, 1.3, intro * 0.45, false, true);
  g.line([960, 338, 960, 825], P.axis, 1.3, intro * 0.42, false, true, true);

  // LEFT LIVE VERIFICATION: GAUSSIAN a(eta) = 1/2 eta^2
  const gA = Math.max(intro * 0.22, tGauss);
  safeText(g, 'Gaussian (σ² = 1)', 485, 366, 24, 'anchor', {
    color: P.cyan,
    a: gA,
    weight: 700,
  });

  drawAxes2D(g, S28_GAUSS_AX, {
    a: gA,
    xTicks: [-2, 0, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.1,
  });
  drawCurveFill(g, S28_GAUSS_AX, gaussianLogPart, 0, P.purple, {
    color2: P.cyan,
    fillAlpha: 0.16,
    a: gA,
    main: true,
  });
  drawCurve2D(g, S28_GAUSS_AX, gaussianLogPart, {color: P.purple, st: 3.6, a: gA, glow: 12, main: true});

  // Bounded tangent glide settling cleanly at eta = 1.15
  const gGlide = on(b, 'focus', 340);
  const gEta = mix(-1.35, 1.15, gGlide);
  drawTangent2D(g, S28_GAUSS_AX, gEta, gaussianLogPart(gEta), gEta, 0.85, P.gold, {a: gA * 0.92, glow: 8});

  const gx = 715;
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\frac{1}{2}\\eta^2`, gx, 466, 33, 'formula', {color: P.white, a: gA});
  if (tGD1 > 0.01) {
    drawArrowProg(g, gx, 504, gx, 558, tGD1, P.gold, {st: 2.5, a: tGD1, glow: 8});
    g.tex(`\\frac{\\partial}{\\partial\\eta}`, gx + 48, 532, 22, 'formula', {color: P.gold, a: tGD1 * 0.9});
    g.tex(`\\textcolor{${P.cyan}}{a'(\\eta)} = \\eta = \\mu`, gx, 594, 33, 'formula', {color: P.white, a: tGD1});
  }
  if (tGD2 > 0.01) {
    drawArrowProg(g, gx, 632, gx, 686, tGD2, P.green, {st: 2.5, a: tGD2, glow: 8});
    g.tex(`\\frac{\\partial}{\\partial\\eta}`, gx + 48, 660, 22, 'formula', {color: P.green, a: tGD2 * 0.9});
    g.tex(`\\textcolor{${P.green}}{a''(\\eta)} = 1 = \\sigma^2`, gx, 724, 33, 'formula', {
      color: P.white,
      a: tGD2,
      glow: 6,
    });
  }
  g.tex(`\\textcolor{${P.green}}{a''(\\eta) = 1 > 0}`, 306, 804, 24, 'formula', {color: P.green, a: gA * 0.9});

  // RIGHT LIVE VERIFICATION: BERNOULLI a(eta) = log(1 + e^eta)
  const bA = Math.max(intro * 0.18, tBern);
  safeText(g, 'Bernoulli (φ)', 1435, 366, 24, 'anchor', {
    color: P.purple,
    a: bA,
    weight: 700,
  });

  drawAxes2D(g, S28_BERN_AX, {
    a: bA,
    xTicks: [-2, 0, 2],
    yTicks: [1, 2, 3],
    gridAlpha: 0.1,
  });
  drawCurveFill(g, S28_BERN_AX, softplus, 0, P.purple, {
    color2: P.magenta,
    fillAlpha: 0.16,
    a: bA,
    main: true,
  });
  drawCurve2D(g, S28_BERN_AX, softplus, {color: P.purple, st: 3.6, a: bA, glow: 12, main: true});

  // Bounded tangent glide settling cleanly at eta = 0.0 (peak Bernoulli variance 0.25)
  const bGlide = on(b, 'bernCheck', 360);
  const bEta = mix(-1.8, 0.0, bGlide);
  drawTangent2D(g, S28_BERN_AX, bEta, softplus(bEta), sigmoid(bEta), 1.1, P.gold, {a: bA * 0.92, glow: 8});

  const bx = 1650;
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\log(1+e^{\\eta})`, bx, 466, 31, 'formula', {color: P.white, a: bA});
  if (tBD1 > 0.01) {
    drawArrowProg(g, bx, 504, bx, 558, tBD1, P.gold, {st: 2.5, a: tBD1, glow: 8});
    g.tex(`\\frac{\\partial}{\\partial\\eta}`, bx + 48, 532, 22, 'formula', {color: P.gold, a: tBD1 * 0.9});
    g.tex(`\\textcolor{${P.cyan}}{a'(\\eta)} = \\frac{1}{1+e^{-\\eta}} = \\phi`, bx, 594, 30, 'formula', {
      color: P.white,
      a: tBD1,
    });
  }
  if (tBD2 > 0.01) {
    drawArrowProg(g, bx, 632, bx, 686, tBD2, P.green, {st: 2.5, a: tBD2, glow: 8});
    g.tex(`\\frac{\\partial}{\\partial\\eta}`, bx + 48, 660, 22, 'formula', {color: P.green, a: tBD2 * 0.9});
    g.tex(`\\textcolor{${P.green}}{a''(\\eta)} = \\phi(1-\\phi)`, bx, 724, 31, 'formula', {
      color: P.white,
      a: tBD2,
      glow: 6,
    });
  }
  g.tex(`\\textcolor{${P.green}}{a''(\\eta) = \\phi(1-\\phi) > 0}`, 1230, 804, 24, 'formula', {
    color: P.green,
    a: bA * 0.9,
  });
}

// ===========================================================================
// SCENE 29 (A3S09): l04_29_hessian_and_convexity_proof (3D CONVEX BOWL STAGE!)
// ===========================================================================
function paintS29(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tVec = on(b, 'vecEta', 40);
  const tGrad = on(b, 'gradCue', 46);
  const tHess = on(b, 'hessCue', 46);
  const tPsd = on(b, 'psdCue', 46);
  const tQed = on(b, 'qedCue', 42);

  // LEFT 3D MATHEMATICAL STAGE (cinema3d.ts): Strictly Convex Log-Partition Surface a(eta_1, eta_2)
  // Smooth bounded orbital glide decelerating into a poised hero pose by f = 2320
  const orbitT = ease((b.frame - 30) / 2290);
  const yaw = mix(-0.88, -0.44, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch: 0.46,
    dist: 6.4,
    cx: 555,
    cy: 482,
    scale: 745,
    target: [0, 0, 0.78],
    lightDir: [0.46, -0.52, 0.72],
  });

  // Floor (eta_1, eta_2) coordinate grid
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.34,
    borderAlpha: intro * 0.8,
    st: 1.2,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 2.25],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    st: 2.0,
    main: true,
  });

  const pE1 = cam.project([2.05, -1.8, 0]);
  const pE2 = cam.project([-1.8, 2.05, 0]);
  const pZ = cam.project([-1.8, -1.8, 2.48]);
  if (pE1.visible) g.tex(`\\eta_1`, pE1.x, pE1.y, 24, 'formula', {color: P.cyan, a: intro * 0.92});
  if (pE2.visible) g.tex(`\\eta_2`, pE2.x, pE2.y, 24, 'formula', {color: P.cyan, a: intro * 0.92});
  if (pZ.visible) g.tex(`a(\\eta)`, pZ.x, Math.max(SAFE.top + 20, pZ.y), 26, 'formula', {color: P.purple, a: intro * 0.95});

  // Gliding contact point on the 3D convex bowl
  const orb = mix(-0.55, 2.25, orbitT);
  const p1 = 0.65 * Math.cos(orb);
  const p2 = 0.65 * Math.sin(orb);
  const pz = logPartSurfaceZ(p1, p2);
  const [g1, g2] = logPartGrad(p1, p2);

  // Unified painter-sorted 3D pass: Convex Bowl + Supporting Golden Tangent Plane strictly underneath
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, v) => logPartSurfaceZ(u, v),
      uRange: [-1.65, 1.65],
      vRange: [-1.65, 1.65],
      opts: {
        nu: 20,
        nv: 20,
        color: P.purple,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.72,
        a: intro * 0.7,
        shadeStrength: 0.52,
        yMaxScreen: 860,
        main: true,
      },
    },
  ];
  if (tGrad > 0.01) {
    const span = 0.78;
    surfaces.push({
      fn: (u, v) => logPartTangentZ(u, v, p1, p2) - 0.025,
      uRange: [p1 - span, p1 + span],
      vRange: [p2 - span, p2 + span],
      opts: {
        nu: 6,
        nv: 6,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.9,
        a: tGrad * 0.44,
        shadeStrength: 0.3,
        yMaxScreen: 860,
        main: false,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Orthogonal upward-curving principal curvature slices in vibrant green
  if (tHess > 0.01) {
    const curveU: Vec3[] = [];
    const curveV: Vec3[] = [];
    for (let i = 0; i <= 24; i++) {
      const s = mix(-1.55, 1.55, i / 24);
      curveU.push([s, p2, logPartSurfaceZ(s, p2) + 0.02]);
      curveV.push([p1, s, logPartSurfaceZ(p1, s) + 0.02]);
    }
    drawCurve3D(g, cam, curveU, P.green, {st: 3.4, a: tHess * 0.95, glow: 10, main: true});
    drawCurve3D(g, cam, curveV, P.green, {st: 3.4, a: tHess * 0.95, glow: 10, main: true});
  }

  // Glowing golden contact point + 3D tangent gradient arrow
  const pContact = cam.project([p1, p2, pz + 0.03]);
  const pGradEnd = cam.project([p1 + g1 * 0.85, p2 + g2 * 0.85, pz + (g1 * g1 + g2 * g2) * 0.85 + 0.03]);
  if (pContact.visible && tVec > 0.01) {
    drawGlowDot(g, pContact.x, pContact.y, 7.5, P.gold, {a: tVec, glow: 14});
    if (pGradEnd.visible && tGrad > 0.01) {
      g.line([pContact.x, pContact.y, pGradEnd.x, pGradEnd.y], P.gold, 3.2, tGrad, true, false, false, 12);
    }
  }

  safeText(g, 'Convex Surface a(η)', 555, 834, 22, 'anchor', {
    color: P.purple,
    a: intro * 0.92,
  });

  // RIGHT VECTOR CALCULUS PROOF STACK (borderless glowing hairlines + crisp g.tex)
  g.line([1095, 120, 1095, 815], P.axis, 1.3, intro * 0.42, false, true, true);
  const rx = 1485;

  // Step 1: Vector Gradient = E[T(y)]
  const g1A = Math.max(intro * 0.2, tGrad);
  g.line([1145, 148, 1145, 256], P.gold, 4.0, g1A, false, true, false, 10);
  g.line([1145, 270, 1820, 270], P.gold, 1.4, g1A * 0.35, false, true);
  if (tGrad > 0.01) {
    g.tex(`\\nabla_{\\eta}\\,\\textcolor{${P.purple}}{a(\\eta)} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}\\!\\left[T(y)\\right]}`,
      rx,
      188,
      39,
      'formula',
      {color: P.white, a: tGrad, write: tGrad, glow: 6},
    );
    safeText(g, 'Gradient = Mean', rx, 244, 21, 'anchor', {color: P.gold, a: tGrad * 0.92});
  }

  // Step 2: Hessian = Cov(T(y)) >= 0
  const hA = Math.max(intro * 0.16, tHess);
  g.line([1145, 322, 1145, 434], P.green, 4.0, hA, false, true, false, 10);
  g.line([1145, 448, 1820, 448], P.green, 1.4, hA * 0.35, false, true);
  if (tHess > 0.01) {
    g.tex(`\\nabla_{\\eta}^{2}\\,\\textcolor{${P.purple}}{a(\\eta)} \\;=\\; \\textcolor{${P.green}}{\\operatorname{Cov}\\!\\left(T(y)\\right)} \\;\\textcolor{${P.cyan}}{\\succeq\\; 0}`,
      rx,
      364,
      38,
      'formula',
      {color: P.white, a: tHess, write: tHess, glow: 8},
    );
    safeText(g, 'Hessian = Cov (PSD)', rx, 422, 21, 'anchor', {color: P.green, a: tHess * 0.92});
  }

  // Step 3: Quadratic Form Proof of PSD
  if (tPsd > 0.01) {
    g.line([1145, 498, 1145, 606], P.cyan, 4.0, tPsd, false, true, false, 10);
    g.tex(`\\forall v \\in \\mathbb{R}^d,\\quad v^T \\nabla_{\\eta}^2 a(\\eta)\\, v = \\operatorname{Var}\\!\\left(v^T T(y)\\right) \\ge 0`,
      rx,
      540,
      27,
      'formula',
      {color: P.white, a: tPsd, write: tPsd},
    );
    safeText(g, 'Positive Semidefinite', rx, 592, 21, 'gloss', {color: P.lightCyan, a: tPsd * 0.92});
  }

  // Step 4: Q.E.D. Convexity Proof (crisp luminous rails, zero card clutter)
  if (tQed > 0.01) {
    g.line([1145, 668, 1825, 668], P.green, 2.0, tQed * 0.72, false, true, false, 8);
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)}\\ \\text{convex} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{-\\ell(\\eta)}\\ \\text{convex}`,
      rx,
      718,
      35,
      'formula',
      {color: P.white, a: tQed, write: tQed, glow: 8},
    );
    g.line([1145, 764, 1825, 764], P.green, 2.0, tQed * 0.72, false, true, false, 8);
    safeText(g, 'Convexity Proof', rx, 796, 22, 'anchor', {color: P.green, a: tQed * 0.96, weight: 700});
  }
}

// ===========================================================================
// SCENE 30 (A3S10): l04_30_from_y_alone_to_inputs_x
// ===========================================================================
const S30_DIST_AX = createAxes2D({
  x0: 1180,
  y0: 635,
  x1: 1790,
  y1: 375,
  xRange: [-3.5, 4.5],
  yRange: [0, 0.48],
});

function paintS30(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tYOnly = on(b, 'yOnly', 36);
  const tXMiss = on(b, 'xMissing', 38);
  const tLin = on(b, 'linModel', 44);
  const tConn = on(b, 'connectEta', 48);
  const tSuper = on(b, 'superpower', 44);
  const tGlm = on(b, 'glmReveal', 46);

  // TOP BRIDGE EQUATION: Strictly phase-exclusive swap from y-only to GLM conditional density
  const [topOldA, topNewA] = phaseSwap(tConn);
  if (topOldA > 0.01) {
    g.tex(`p(y;\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}T(y) - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
      1485,
      138,
      33,
      'formula',
      {color: P.white, a: intro * topOldA * 0.94},
    );
  }
  if (topNewA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\eta} = \\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x} \\quad\\Longrightarrow\\quad p(y \\mid \\textcolor{${P.cyan}}{x};\\,\\textcolor{${P.gold}}{\\theta}) = \\textcolor{${P.green}}{b(y)}\\exp\\!\\left((\\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x})T(y) - \\textcolor{${P.purple}}{a(\\theta^T x)}\\right)`,
      960,
      138,
      34,
      'formula',
      {color: P.white, a: topNewA, write: topNewA, glow: 6},
    );
  }

  // LEFT STAGE: Missing covariate socket -> smooth crossfade into live x & theta vectors
  const [missA, vecA] = crossfade(tLin);

  if (missA > 0.01) {
    const highlightA = mix(0.48, 0.92, tXMiss);
    g.rect([155, 345, 360, 225], P.cyan, 2.4, intro * missA * highlightA, true, true, 8);
    g.tex(`\\textcolor{${P.cyan}}{x} =\\ ?`, 335, 440, 48, 'formula', {
      color: P.cyan,
      a: intro * missA * Math.max(0.45, tXMiss),
      glow: 10,
    });
    safeText(g, 'Covariates x', 335, 520, 22, 'anchor', {
      color: P.cyan,
      a: intro * missA * Math.max(0.45, tXMiss),
    });
  }

  // Purposeful bounded shift driving eta = theta^T x once coupled, settling cleanly before stableFrames!
  const etaDrive = on(b, 'superpower', 320);

  if (vecA > 0.01) {
    const vL = 215;
    const vR = 445;

    // Upper vector: x (cyan)
    drawBracket(g, vL, 228, 424, 'left', {color: P.cyan, st: 2.8, a: vecA, glow: 8});
    drawBracket(g, vR, 228, 424, 'right', {color: P.cyan, st: 2.8, a: vecA, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{x} =`, vL - 44, 326, 34, 'formula', {color: P.cyan, a: vecA, glow: 8});

    // Lower vector: theta (gold)
    drawBracket(g, vL, 468, 664, 'left', {color: P.gold, st: 2.8, a: vecA, glow: 8});
    drawBracket(g, vR, 468, 664, 'right', {color: P.gold, st: 2.8, a: vecA, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{\\theta} =`, vL - 44, 566, 34, 'formula', {color: P.gold, a: vecA, glow: 8});

    const targetDelta = [0.10, 0.04, 0.16, -0.06];
    GLM_VEC_ROWS.forEach((row, idx) => {
      const ryX = 258 + idx * 45;
      const ryT = 498 + idx * 45;
      const xW = clamp(row.xBar + targetDelta[idx] * etaDrive) * 116;
      const thW = row.thBar * 116;
      g.tex(`x_${row.idx}`, vL + 42, ryX, 24, 'formula', {color: P.cyan, a: vecA});
      g.gradRect([vL + 84, ryX - 9, xW, 18], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.0,
        a: vecA * 0.88,
        glow: 5,
        main: false,
      });
      g.tex(`\\theta_${row.idx}`, vL + 42, ryT, 24, 'formula', {color: P.gold, a: vecA});
      g.gradRect([vL + 84, ryT - 9, thW, 18], P.orange, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 1.0,
        a: vecA * 0.88,
        glow: 5,
        main: false,
      });
    });
  }

  // CENTER LINEAR COUPLER (x = 735, y = 446)
  const cx = 735;
  const cy = 446;
  if (vecA > 0.01) {
    g.bezier([458, 326], [568, 326], [590, 424], [cx - 72, cy - 18], P.cyan, {
      st: 3.0,
      a: vecA * 0.9,
      t: vecA,
      arrow: true,
      main: true,
      glow: 10,
    });
    g.bezier([458, 566], [568, 566], [590, 468], [cx - 72, cy + 18], P.gold, {
      st: 3.0,
      a: vecA * 0.9,
      t: vecA,
      arrow: true,
      main: true,
      glow: 10,
    });

    drawRing(g, cx, cy, 62, P.gold, {st: 3.2, a: vecA, glow: 14, main: true});
    drawRing(g, cx, cy, 74, P.cyan, {st: 1.5, a: vecA * 0.55, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x}`, cx, cy, 34, 'formula', {
      color: P.gold,
      a: vecA,
      glow: 8,
    });
    safeText(g, 'Linear Coupler', cx, cy + 98, 21, 'anchor', {color: P.gold, a: vecA * 0.92});
  }

  // Optical power beam snapping into the Exponential Family eta port
  if (tConn > 0.01) {
    const bx0 = cx + 76;
    const bx1 = 1110;
    g.zoomRibbon([bx0, bx0 + 18, cy], [bx1 - 14, bx1, cy], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.6,
      a: tConn * 0.55,
      fillAlpha: 0.2,
      t: tConn,
      main: true,
      glow: 10,
    });
    drawArrowProg(g, bx0, cy, bx1, cy, tConn, P.gold, {st: 4.0, a: tConn, glow: 14, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\eta = \\theta^T x}`, (bx0 + bx1) * 0.5, cy - 36, 26, 'formula', {
      color: P.gold,
      a: tConn,
      glow: 8,
    });

    // Bounded light pulse traveling once across coupler beam on connection
    const pulseU = on(b, 'connectEta', 90);
    if (pulseU > 0.01 && pulseU < 0.99) {
      const pulseX = mix(bx0 + 12, bx1 - 18, pulseU);
      drawGlowDot(g, pulseX, cy, 6.5, P.white, {a: Math.sin(Math.PI * pulseU), glow: 14});
    }
  }

  // RIGHT STAGE: Exponential Family Conditional Distribution Engine p(y | x; theta)
  const liveEta = mix(0.45, 1.95, etaDrive);
  drawAxes2D(g, S30_DIST_AX, {
    a: intro,
    xTicks: [-2, 0, 2, 4],
    yTicks: [0.2, 0.4],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex(`y`, S30_DIST_AX.x1 + 24, S30_DIST_AX.y0, 24, 'formula', {color: P.gloss, a: intro});
  if (topOldA > 0.01) {
    g.tex(`p(y;\\eta)`, S30_DIST_AX.x0 - 8, S30_DIST_AX.y1 - 30, 24, 'formula', {
      color: P.purple,
      a: intro * topOldA,
      align: 'left',
    });
  }
  if (topNewA > 0.01) {
    g.tex(`p(y\\mid x;\\theta)`, S30_DIST_AX.x0 - 8, S30_DIST_AX.y1 - 30, 24, 'formula', {
      color: P.green,
      a: intro * topNewA,
      align: 'left',
    });
  }

  const [isoA, glmA] = crossfade(tSuper);
  if (isoA > 0.01) {
    drawCurveFill(g, S30_DIST_AX, y => gaussianPdf(y, liveEta, 1.0), 0, P.purple, {
      color2: P.blue,
      fillAlpha: 0.18,
      a: intro * isoA,
      main: true,
    });
    drawCurve2D(g, S30_DIST_AX, y => gaussianPdf(y, liveEta, 1.0), {
      color: P.purple,
      st: 3.8,
      a: intro * isoA,
      glow: 12,
      main: true,
    });
  }
  if (glmA > 0.01) {
    drawCurveFill(g, S30_DIST_AX, y => gaussianPdf(y, liveEta, 1.0), 0, P.green, {
      color2: P.cyan,
      fillAlpha: 0.22,
      a: intro * glmA,
      main: true,
    });
    drawCurve2D(g, S30_DIST_AX, y => gaussianPdf(y, liveEta, 1.0), {
      color: P.green,
      st: 4.2,
      a: intro * glmA,
      glow: 16,
      main: true,
    });
  }

  const probeX = S30_DIST_AX.px(liveEta);
  const probeY = S30_DIST_AX.py(INV_SQRT_2PI);
  g.line([probeX, S30_DIST_AX.y0, probeX, probeY], P.gold, 2.4, Math.max(intro * 0.6, tYOnly), false, false, true, 8);
  drawGlowDot(g, probeX, probeY, 7.5, P.gold, {a: intro, glow: 14});
  if (tSuper > 0.01) {
    g.tex(`h_{\\theta}(x) = \\mathbb{E}[T(y)\\mid x]`, S30_DIST_AX.px(0.65), 322, 27, 'formula', {
      color: P.green,
      a: tSuper,
      glow: 8,
    });
  }

  // Lower 3-pillar GLM architecture equations (sparse English tags, strictly y <= 848)
  const pY = 738;
  const pA = Math.max(tConn * 0.35, tGlm);
  if (pA > 0.01) {
    const pillars: readonly {cx: number; col: string; latex: string; label: string}[] = [
      {cx: 350, col: P.purple, latex: `y \\mid x;\\theta \\sim \\text{ExpFamily}(\\eta)`, label: 'Exp Family'},
      {cx: 960, col: P.gold, latex: `\\eta = \\theta^T x`, label: 'Linear Parameter'},
      {cx: 1570, col: P.green, latex: `h_{\\theta}(x) = \\mathbb{E}[T(y)\\mid x]`, label: 'GLMs'},
    ];
    for (const pl of pillars) {
      g.line([pl.cx - 210, pY, pl.cx + 210, pY], pl.col, 2.6, pA * 0.85, false, true, false, 8);
      g.tex(pl.latex, pl.cx, pY + 40, 27, 'formula', {color: P.white, a: pA});
      safeText(g, pl.label, pl.cx, pY + 86, 22, 'anchor', {color: pl.col, a: pA, weight: 700});
    }
  }
}

// ---------------------------------------------------------------------------
// Act 3 Scene Registry & Entrypoint
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l04_21_gaussian_fixed_variance_setup: paintS21,
  l04_22_gaussian_square_expansion: paintS22,
  l04_23_gaussian_pattern_match: paintS23,
  l04_24_bernoulli_gaussian_comparison: paintS24,
  l04_25_exp_family_zoo_prism: paintS25,
  l04_26_mle_concavity_nll_convexity: paintS26,
  l04_27_log_partition_moments_question: paintS27,
  l04_28_derivatives_of_log_partition: paintS28,
  l04_29_hessian_and_convexity_proof: paintS29,
  l04_30_from_y_alone_to_inputs_x: paintS30,
};

export const paintAct3 = (g: Stage, b: Clock): void => scenes[b.row.id](g, b);
