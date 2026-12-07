// Stanford CS229 Lecture 4 · Act 3 (Scenes 21–30):
// Fixed-Variance Gaussian into Exponential Family, Scholarly Comparison Sheet (#24),
// 3D Optical Dispersion Crystal (#25), Concave MLE <-> Convex NLL (#26),
// Cumulant Question Q#2 (#27), Log-Partition Derivatives (#28),
// 3D Convex Bowl & PSD Hessian Proof (#29), Plugging Inputs x into GLM (#30).
// 100% Refined 3B1B Cinema v3 (16+1 palette, zero PPT cards, zero hard cuts).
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
import {texWithGloss} from '../../instruments';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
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
  bernoulliVar,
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
// Shared Geometric Helpers (pure 16+1 palette, zero banned identifiers)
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

/** 3D translucent dispersion crystal drawn via painter-sorted quads & crisp specular edges. */
function drawOpticalCrystal3D(g: Stage, cam: Cam3D, angleY: number, a: number): void {
  if (a <= 0) return;
  const v = crystalVertices(angleY);
  // Build 3 rectangular side faces + 2 triangular endcaps via painter-sorted quads
  const quadFace = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, col: string, col2: string, alpha: number): Surface3DSpec => ({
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

  // Crisp glowing optical crystal edges
  const edges: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 0],
    [3, 4], [4, 5], [5, 3],
    [0, 3], [1, 4], [2, 5],
  ];
  for (const [i, j] of edges) {
    drawCurve3D(g, cam, [v[i], v[j]], P.lightCyan, {st: 2.2, a: a * 0.9, glow: 8, main: true});
  }
}

// ===========================================================================
// SCENE 21 (A3S01): l04_21_gaussian_fixed_variance_setup
// ===========================================================================
const S21_AX = createAxes2D({
  x0: 135,
  y0: 735,
  x1: 915,
  y1: 215,
  xRange: [-2.5, 5.5],
  yRange: [0, 0.78],
});

function paintS21(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tVar = on(b, 'introVar', 42);
  const tInv = on(b, 'mleInvariant', 44);
  const tFix = on(b, 'fixVar', 42);
  const tUnit = on(b, 'unitVar', 46);
  const fadeOthers = off(b, 'unitVar', 44);
  const tPdf = on(b, 'pdfWrite', 52);

  const mu = 1.5;

  // Left 2D coordinate stage
  drawAxes2D(g, S21_AX, {
    a: intro,
    xTicks: [-2, 0, 2, 4],
    yTicks: [0.2, 0.4, 0.6],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.13,
  });
  g.tex(`y`, S21_AX.x1 + 32, S21_AX.y0, 26, 'formula', {color: P.gloss, a: intro});
  g.tex(`p(y;\\mu)`, S21_AX.x0 - 16, S21_AX.y1 - 34, 24, 'formula', {
    color: P.gloss,
    a: intro,
    align: 'left',
  });

  // Fixed golden mean vertical axis mu = 1.5 — invariant across all sigma^2
  const muPx = S21_AX.px(mu);
  g.line([muPx, S21_AX.y0, muPx, S21_AX.y1 + 12], P.gold, 2.4, intro * 0.9, false, true, true, 8);
  drawGlowDot(g, muPx, S21_AX.y0, 6, P.gold, {a: intro, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\mu}`, muPx, S21_AX.y0 + 54, 28, 'formula', {color: P.gold, a: intro});

  // Narrow bell (sigma^2 = 0.35, purple dashed) and wide bell (sigma^2 = 2.6, coral dashed)
  const otherA = tVar * fadeOthers;
  if (otherA > 0.01) {
    drawCurve2D(g, S21_AX, y => gaussianPdf(y, mu, 0.35), {
      color: P.purple,
      st: 2.6,
      a: otherA * 0.85,
      t: tVar,
      dashed: true,
      glow: 6,
      main: false,
    });
    drawCurve2D(g, S21_AX, y => gaussianPdf(y, mu, 2.6), {
      color: P.coral,
      st: 2.6,
      a: otherA * 0.85,
      t: tVar,
      dashed: true,
      glow: 6,
      main: false,
    });
    g.tex(`\\sigma^2 = 0.35`, S21_AX.px(mu + 0.95), S21_AX.py(0.64), 22, 'formula', {
      color: P.purple,
      a: otherA * 0.9,
      align: 'left',
    });
    g.tex(`\\sigma^2 = 2.6`, S21_AX.px(mu + 2.1), S21_AX.py(0.22), 22, 'formula', {
      color: P.coral,
      a: otherA * 0.9,
      align: 'left',
    });
  }

  // Standard unit-variance Gaussian bell (sigma^2 = 1) — luminous cyan centerpiece
  const unitFillA = mix(0.11, 0.24, tUnit);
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

  // Peak marker at (mu, 1/sqrt(2pi))
  const peakY = S21_AX.py(INV_SQRT_2PI);
  drawGlowDot(g, muPx, peakY, 7.5, P.gold, {a: intro, glow: 14, main: true});

  // Inflection width bracket showing sigma = 1 once fixed variance locks in
  const sigmaY = S21_AX.py(gaussianPdf(mu + 1, mu, 1.0));
  const xL = S21_AX.px(mu - 1);
  const xR = S21_AX.px(mu + 1);
  if (tFix > 0.01) {
    g.line([xL, sigmaY, xR, sigmaY], P.gold, 2.2, tFix * 0.92, false, false, false, 8);
    g.line([xL, sigmaY - 9, xL, sigmaY + 9], P.gold, 2.2, tFix * 0.92);
    g.line([xR, sigmaY - 9, xR, sigmaY + 9], P.gold, 2.2, tFix * 0.92);
    g.tex(`\\sigma^2 = 1`, xR + 18, sigmaY, 24, 'formula', {
      color: P.gold,
      a: tFix,
      align: 'left',
    });
  }

  // Right-hand analytical stage: MLE invariance + fixed-variance PDF
  // Crisp vertical divider glow
  g.line([995, 195, 995, 760], P.axis, 1.3, intro * 0.45, false, true, true);

  // Upper right: MLE invariance diagram (theta* unchanged by sigma^2)
  const invA = mix(0.28, 1, tInv);
  g.gradRect([1045, 215, 750, 138], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.6,
    a: invA * 0.18,
    glow: 6,
    main: true,
  });
  g.line([1045, 215, 1045, 353], P.gold, 3.6, invA, false, true, false, 10);
  g.tex(`\\arg\\max_{\\theta}\\;\\ell(\\theta;\\,\\sigma^2) \\;=\\; \\arg\\min_{\\theta}\\;\\sum_{i}(y^{(i)}-\\theta^T x^{(i)})^2`,
    1425,
    264,
    25,
    'formula',
    {color: P.white, a: invA},
  );
  texWithGloss(g, '常数方差不影响最优参数', `\\theta^*`, 1425, 318, 23, {
    texSize: 25,
    glossColor: P.gloss,
    texColor: P.gold,
    a: invA * 0.95,
  });

  // Middle right: Lock-in of sigma^2 = 1
  if (tFix > 0.01) {
    drawArrowProg(g, 1425, 370, 1425, 434, tFix, P.gold, {st: 2.6, a: tFix * 0.9, glow: 8, main: true});
    texWithGloss(g, '固定单位方差', `\\sigma^2 = 1`, 1425, 474, 27, {
      texSize: 30,
      glossColor: P.cyan,
      texColor: P.gold,
      a: tFix,
    });
  }

  // Lower right: Canonical fixed-variance Gaussian PDF (unified color-coded g.tex!)
  if (tPdf > 0.01) {
    g.line([1045, 540, 1795, 540], P.cyan, 1.8, tPdf * 0.55, false, true, false, 6);
    g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}}\\exp\\!\\left(-\\frac{1}{2}\\,(y - \\textcolor{${P.gold}}{\\mu})^2\\right)`,
      1425,
      628,
      36,
      'formula',
      {color: P.white, a: tPdf, write: tPdf, glow: 6},
    );
    g.line([1045, 704, 1795, 704], P.cyan, 1.8, tPdf * 0.55, false, true, false, 6);
    bilingualAnchor(g, 'Fixed Variance Gaussian PDF', '固定方差高斯密度', 1425, 748, tPdf * 0.95, {
      size: 22,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  bilingualAnchor(g, 'Canonical Mean μ', '固定方差高斯钟形曲线', 525, 832, intro * 0.92, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 22 (A3S02): l04_22_gaussian_square_expansion
// ===========================================================================
function paintS22(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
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

  // Subtle ambient reference rails (main: true geometry spanning wide & balanced)
  g.line([145, 118, 1775, 118], P.axis, 1.2, intro * 0.38, false, true);
  g.line([145, 796, 1775, 796], P.axis, 1.2, intro * 0.38, false, true);

  // Row 1 (y=198): Starting Gaussian Density
  g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}}\\exp\\!\\left(\\textcolor{${P.cyan}}{-\\frac{1}{2}(y - \\mu)^2}\\right)`,
    960,
    198,
    44,
    'formula',
    {color: P.white, a: intro},
  );
  // Soft cyan zoomRibbon connecting exponent down into the expansion row
  g.zoomRibbon([1040, 1405, 244], [385, 1535, 344], P.cyan, {
    fill2: P.blue,
    line: P.cyan,
    st: 1.5,
    a: tExp * 0.72,
    fillAlpha: 0.14,
    t: tExp,
    main: true,
    glow: 6,
  });

  // Row 2 (y=396): Exact Complete-Square Algebraic Expansion (unified single g.tex!)
  if (tExp > 0.01) {
    g.tex(`-\\frac{1}{2}(y - \\textcolor{${P.gold}}{\\mu})^2 \\;=\\; \\textcolor{${P.green}}{-\\frac{1}{2}y^2} \\;+\\; \\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} \\;-\\; \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}`,
      960,
      396,
      44,
      'formula',
      {color: P.white, a: tExp, write: tExp, glow: 5},
    );

    // Synchronized color-coded term underline highlights (aligned dead-center under each term!)
    if (tY2 > 0.01) {
      g.line([915, 444, 1035, 444], P.green, 3.4, tY2 * 0.95, false, true, false, 10);
      safeText(g, '纯 y 项', 975, 472, 21, 'anchor', {color: P.green, a: tY2 * 0.92});
    }
    if (tMuY > 0.01) {
      g.line([1092, 444, 1172, 444], P.gold, 3.4, tMuY * 0.95, false, true, false, 10);
      safeText(g, '交叉项', 1132, 472, 21, 'anchor', {color: P.gold, a: tMuY * 0.92});
    }
    if (tMu2 > 0.01) {
      g.line([1218, 444, 1344, 444], P.purple, 3.4, tMu2 * 0.95, false, true, false, 10);
      safeText(g, '纯 μ 项', 1281, 472, 21, 'anchor', {color: P.purple, a: tMu2 * 0.92});
    }
  }

  // Exponential product rule cue + graceful sweeping green arc factoring e^(-y^2/2) to front!
  if (tFocus > 0.01) {
    g.tex(`\\exp(u + v) = \\exp(u)\\cdot\\exp(v)`, 320, 496, 25, 'formula', {
      color: P.lightCyan,
      a: tFocus * 0.88,
    });
  }

  if (tFactor > 0.01) {
    const p0: Point = [975, 490];
    const c1: Point = [935, 558];
    const c2: Point = [845, 535];
    const p1: Point = [825, 594];
    g.bezier(p0, c1, c2, p1, P.green, {st: 3.4, a: tFactor * 0.92, t: tFactor, arrow: true, main: true, glow: 12});

    // Moving green luminous orb gliding smoothly along the cubic bezier (pure floating-point!)
    const u = tFactor;
    const om = 1 - u;
    const ox = om ** 3 * p0[0] + 3 * om ** 2 * u * c1[0] + 3 * om * u ** 2 * c2[0] + u ** 3 * p1[0];
    const oy = om ** 3 * p0[1] + 3 * om ** 2 * u * c1[1] + 3 * om * u ** 2 * c2[1] + u ** 3 * p1[1];
    const orbA = Math.sin(Math.PI * u);
    if (orbA > 0.02) {
      drawGlowDot(g, ox, oy, 11, P.green, {a: orbA * 0.95, glow: 18});
    }

    // Companion purple-gold conduit carrying the remaining exponent terms to the right factor
    g.bezier([1240, 490], [1255, 545], [1238, 560], [1226, 594], P.purple, {
      st: 2.8,
      a: tFactor * 0.82,
      t: tFactor,
      arrow: true,
      main: true,
      glow: 8,
    });
  }

  // Row 3 (y=668): Final Factored Exponential-Family Form (single unified g.tex!)
  if (tSplit > 0.01) {
    g.tex(`p(y;\\textcolor{${P.gold}}{\\mu}) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}\\exp\\!\\left(-\\frac{1}{2}y^2\\right)} \\cdot \\exp\\!\\left(\\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} - \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}\\right)`,
      960,
      668,
      42,
      'formula',
      {color: P.white, a: tSplit, write: tSplit, glow: 6},
    );

    // Crisp luminous underline brackets aligned dead-center under b(y) and exp(...)
    if (tFront > 0.01) {
      g.line([714, 728, 1044, 728], P.green, 3.2, tFront * 0.92, false, true, false, 10);
      texWithGloss(g, '基础测度', `b(y)`, 879, 760, 23, {
        texSize: 26,
        glossColor: P.gloss,
        texColor: P.green,
        a: tFront,
      });
    }
    if (tBack > 0.01) {
      g.line([1074, 728, 1396, 728], P.purple, 3.2, tBack * 0.92, false, true, false, 10);
      texWithGloss(g, '指数规范核', `\\exp(\\eta T(y) - a(\\eta))`, 1235, 760, 23, {
        texSize: 25,
        glossColor: P.gloss,
        texColor: P.purple,
        a: tBack,
      });
    }
  }

  bilingualAnchor(g, 'Expand Square & Factor Out Pure y²', '完全平方展开与拆分纯 y 项', 960, 836, intro * 0.92, {
    size: 23,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 23 (A3S03): l04_23_gaussian_pattern_match
// ===========================================================================
const S23_AX = createAxes2D({
  x0: 1120,
  y0: 760,
  x1: 1790,
  y1: 425,
  xRange: [-2.6, 2.6],
  yRange: [0, 3.6],
});

function paintS23(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tGauss = onAt(b, 120, 44);
  const tB = on(b, 'matchB', 42);
  const tT = on(b, 'matchT', 36);
  const tEta = on(b, 'matchEta', 40);
  const tA = on(b, 'matchA', 44);
  const tPara = on(b, 'parabola', 54);

  // Top Alignment Rail: Template vs Factored Gaussian (single g.tex per row!)
  g.tex(`p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
    960,
    132,
    44,
    'formula',
    {color: P.white, a: intro},
  );

  // Glowing vertical alignment guides connecting template to Gaussian (dead-center on each colored term!)
  const guideA = tGauss * 0.72;
  if (guideA > 0.01) {
    g.line([852, 174, 868, 224], P.green, 2.4, guideA, true, true, true, 6);
    g.line([1018, 174, 1110, 224], P.gold, 2.4, guideA, true, true, true, 6);
    g.line([1088, 174, 1142, 224], P.cyan, 2.4, guideA, true, true, true, 6);
    g.line([1226, 174, 1236, 224], P.purple, 2.4, guideA, true, true, true, 6);
  }

  g.tex(`p(y;\\mu) = \\textcolor{${P.green}}{\\frac{1}{\\sqrt{2\\pi}}e^{-y^2/2}}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\mu}\\textcolor{${P.cyan}}{y} - \\textcolor{${P.purple}}{\\frac{1}{2}\\mu^2}\\right)`,
    960,
    274,
    43,
    'formula',
    {color: P.white, a: tGauss},
  );

  g.line([115, 342, 1805, 342], P.axis, 1.3, intro * 0.45, false, true);

  // Left 3-Slot Component Matrix (clean borderless glowing accent bars — ZERO g.glass cards!)
  // Slot 1: b(y) (Green)
  const bA = Math.max(intro * 0.16, tB);
  g.line([135, 392, 135, 500], P.green, 4.2, bA, false, true, false, 10);
  if (tB > 0.01) {
    g.tex(`\\textcolor{${P.green}}{b(y)} = \\frac{1}{\\sqrt{2\\pi}}e^{-y^2/2}`, 168, 434, 34, 'formula', {
      color: P.white,
      a: tB,
      align: 'left',
      write: tB,
    });
    safeText(g, '基础测度 · Base Measure（不含 η）', 168, 488, 21, 'gloss', {
      color: P.gloss,
      a: tB * 0.92,
      align: 'left',
    });
  }

  // Slot 2: T(y) (Cyan)
  const tTA = Math.max(intro * 0.16, tT);
  g.line([135, 536, 135, 636], P.cyan, 4.2, tTA, false, true, false, 10);
  if (tT > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{T(y)} = y`, 168, 574, 36, 'formula', {
      color: P.white,
      a: tT,
      align: 'left',
      write: tT,
    });
    safeText(g, '充分统计量 · Sufficient Statistic', 168, 624, 21, 'gloss', {
      color: P.gloss,
      a: tT * 0.92,
      align: 'left',
    });
  }

  // Slot 3: eta = mu (Gold — 1:1 Identity Map!)
  const etaA = Math.max(intro * 0.16, tEta);
  g.line([135, 672, 135, 782], P.gold, 4.2, etaA, false, true, false, 12);
  if (tEta > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\eta} = \\textcolor{${P.gold}}{\\mu}`, 168, 714, 42, 'formula', {
      color: P.gold,
      a: tEta,
      align: 'left',
      write: tEta,
      glow: 8,
    });
    // Subtle 1:1 Identity badge right beside eta = mu
    g.gradRect([365, 692, 236, 44], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: tEta * 0.22,
      glow: 6,
      main: false,
    });
    safeText(g, '1:1 恒等映射', 483, 714, 22, 'anchor', {color: P.gold, a: tEta, weight: 700});
    safeText(g, '自然参数直接等于均值 · Identity Natural Parameter', 168, 768, 21, 'gloss', {
      color: P.gloss,
      a: tEta * 0.92,
      align: 'left',
    });
  }

  // Right Visual Stage: Clean Purple Quadratic Parabola a(eta) = 1/2 eta^2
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
    fillAlpha: 0.16,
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

  // Smooth gliding tangent point on the parabola once parabola is revealed
  if (tPara > 0.01) {
    const ph = (b.frame - 1590) / 140;
    const etaProbe = 1.45 * Math.sin(ph + 0.55);
    const yProbe = gaussianLogPart(etaProbe);
    drawTangent2D(g, S23_AX, etaProbe, yProbe, etaProbe, 0.85, P.gold, {
      a: tPara * 0.9,
      st: 2.5,
      glow: 8,
    });
  }

  // Formula above the right parabola
  if (tA > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\frac{1}{2}\\textcolor{${P.gold}}{\\eta}^2`, 1455, 424, 38, 'formula', {
      color: P.white,
      a: tA,
      write: tA,
      glow: 8,
    });
  }
  bilingualAnchor(g, 'Quadratic Log-Partition · Gaussian Verified', '二次对数配分抛物线', 1455, 832, plotA * 0.94, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 24 (A3S04): l04_24_bernoulli_gaussian_comparison (WARM PAPER CARD #2!)
// ===========================================================================
function paintS24(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.45);
  const tT = on(b, 'rowT', 36);
  const tB = on(b, 'rowB', 36);
  const tEta = on(b, 'rowEta', 36);
  const tA = on(b, 'rowA', 36);
  const tUnk = on(b, 'unknownVar', 42);
  const tVec = on(b, 'vecEta', 48);

  // Scholarly Warm Archival Paper Sheet (#F2F1EC, 84.6% wide, 83.4% high <= 86% cap!)
  const px = 148;
  const py = 92;
  const pw = 1624;
  const ph = 742;
  g.paper([px, py, pw, ph], intro);

  // High-contrast archival ink palette (ZERO light-on-light text!)
  const ink = P.bg; // #000000
  const muted = P.axis; // #666666
  const colBern = P.purple;
  const colGaus = P.blue;
  const colMatch = P.green;

  // Booktabs header + canonical template
  safeText(g, '指数族规范构件对照 · Exponential Family Canonical Table', px + 56, py + 48, 26, 'anchor', {
    color: ink,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.tex(`p(y;\\eta) = b(y)\\exp\\!\\left(\\eta^T T(y) - a(\\eta)\\right)`, px + pw - 56, py + 48, 26, 'formula', {
    color: ink,
    a: intro * 0.92,
    align: 'right',
  });
  g.line([px + 50, py + 78, px + pw - 50, py + 78], ink, 2.2, intro * 0.85);

  // Column layout
  const cComp = px + 185;
  const cBern = px + 635;
  const cGaus = px + 1225;

  // Table Column Headers
  safeText(g, '构件 · Role', cComp, py + 110, 22, 'anchor', {color: muted, a: intro, weight: 700});
  safeText(g, '伯努利分布 · Bernoulli(φ)', cBern, py + 110, 24, 'anchor', {color: colBern, a: intro, weight: 700});
  safeText(g, '固定方差高斯 · Gaussian(μ, σ² = 1)', cGaus, py + 110, 24, 'anchor', {color: colGaus, a: intro, weight: 700});
  g.line([px + 50, py + 136, px + pw - 50, py + 136], ink, 1.4, intro * 0.7);
  // Subtle vertical hairlines
  g.line([px + 330, py + 88, px + 330, py + 536], muted, 1.0, intro * 0.32);
  g.line([px + 935, py + 88, px + 935, py + 536], muted, 1.0, intro * 0.32);

  // 4 Canonical Rows (generous 98px row height, zero overlap!)
  const yR1 = py + 188; // b(y)
  const yR2 = py + 286; // T(y)
  const yR3 = py + 384; // eta
  const yR4 = py + 484; // a(eta)

  // Row 1: b(y)
  const r1A = mix(0.45, 1, tB) * intro;
  g.tex(`\\textcolor{${colMatch}}{b(y)}`, cComp, yR1, 32, 'formula', {color: ink, a: r1A});
  safeText(g, '基础测度', cComp, yR1 + 32, 20, 'gloss', {color: muted, a: r1A * 0.9});
  g.tex(`1`, cBern, yR1, 34, 'formula', {color: ink, a: r1A});
  g.tex(`\\frac{1}{\\sqrt{2\\pi}}\\,e^{-y^2/2}`, cGaus, yR1, 34, 'formula', {color: ink, a: r1A});
  g.line([px + 50, py + 238, px + pw - 50, py + 238], muted, 1.0, intro * 0.35);

  // Row 2: T(y) — shared identity highlight!
  const r2A = mix(0.45, 1, tT) * intro;
  g.tex(`\\textcolor{${colGaus}}{T(y)}`, cComp, yR2, 32, 'formula', {color: ink, a: r2A});
  safeText(g, '充分统计量', cComp, yR2 + 32, 20, 'gloss', {color: muted, a: r2A * 0.9});
  g.tex(`y`, cBern, yR2, 36, 'formula', {color: ink, a: r2A});
  g.tex(`y`, cGaus, yR2, 36, 'formula', {color: ink, a: r2A});
  // Subtle green twin-match connector between the two y's (cleanly off vertical hairline at x=1083!)
  g.line([cBern + 52, yR2, cGaus - 52, yR2], colMatch, 1.8, tT * intro * 0.65, false, false, true);
  safeText(g, '同构共享', 980, yR2 - 22, 20, 'anchor', {color: colMatch, a: tT * intro * 0.95, weight: 700});
  g.line([px + 50, py + 336, px + pw - 50, py + 336], muted, 1.0, intro * 0.35);

  // Row 3: eta
  const r3A = mix(0.45, 1, tEta) * intro;
  g.tex(`\\eta`, cComp, yR3, 34, 'formula', {color: ink, a: r3A});
  safeText(g, '自然参数', cComp, yR3 + 32, 20, 'gloss', {color: muted, a: r3A * 0.9});
  g.tex(`\\log\\frac{\\phi}{1-\\phi} \\quad\\Big(\\phi = \\frac{1}{1+e^{-\\eta}}\\Big)`, cBern, yR3, 30, 'formula', {
    color: ink,
    a: r3A,
  });
  g.tex(`\\mu`, cGaus, yR3, 36, 'formula', {color: ink, a: r3A});
  g.line([px + 50, py + 434, px + pw - 50, py + 434], muted, 1.0, intro * 0.35);

  // Row 4: a(eta) + miniature archival ink sparklines!
  const r4A = mix(0.45, 1, tA) * intro;
  g.tex(`\\textcolor{${colBern}}{a(\\eta)}`, cComp, yR4, 32, 'formula', {color: ink, a: r4A});
  safeText(g, '对数配分函数', cComp, yR4 + 32, 20, 'gloss', {color: muted, a: r4A * 0.9});
  g.tex(`\\log(1 + e^{\\eta})`, cBern - 75, yR4, 33, 'formula', {color: ink, a: r4A});
  g.tex(`\\frac{1}{2}\\,\\eta^2`, cGaus - 75, yR4, 34, 'formula', {color: ink, a: r4A});

  // Mini softplus sparkline beside Bernoulli a(eta)
  const spAx = createAxes2D({
    x0: cBern + 115,
    y0: yR4 + 26,
    x1: cBern + 235,
    y1: yR4 - 28,
    xRange: [-3, 3],
    yRange: [0, 3.3],
  });
  g.line([spAx.x0, spAx.y0, spAx.x1, spAx.y0], muted, 1.2, r4A * 0.7);
  drawCurve2D(g, spAx, softplus, {color: colBern, st: 2.6, a: r4A, glow: 0, main: false});

  // Mini parabola sparkline beside Gaussian a(eta)
  const paAx = createAxes2D({
    x0: cGaus + 95,
    y0: yR4 + 26,
    x1: cGaus + 215,
    y1: yR4 - 28,
    xRange: [-2.2, 2.2],
    yRange: [0, 2.6],
  });
  g.line([paAx.x0, paAx.y0, paAx.x1, paAx.y0], muted, 1.2, r4A * 0.7);
  drawCurve2D(g, paAx, gaussianLogPart, {color: colGaus, st: 2.6, a: r4A, glow: 0, main: false});

  // Heavy booktabs bottom rule of main table
  g.line([px + 50, py + 538, px + pw - 50, py + 538], ink, 2.2, intro * 0.85);

  // Bottom Archival Extension Footnote: Unknown Variance sigma^2 -> 2D Natural Parameter!
  const unkA = Math.max(intro * 0.25, tUnk);
  safeText(g, '拓展 · 未知方差高斯（σ² 未知时依然属于指数族）', px + 56, py + 586, 22, 'anchor', {
    color: P.coral,
    a: unkA,
    align: 'left',
    weight: 700,
  });
  if (tVec > 0.01) {
    g.tex(`\\textcolor{${ink}}{\\eta = \\left(\\frac{\\mu}{\\sigma^2},\\;-\\frac{1}{2\\sigma^2}\\right)^T \\in \\mathbb{R}^2, \\qquad T(y) = (y,\\;y^2)^T}`,
      960,
      py + 648,
      31,
      'formula',
      {color: ink, a: tVec, write: tVec},
    );
  }

  // Archival source signature bottom-right
  safeText(g, 'Ma & Ng, CS229 Notes §3.1', px + pw - 56, py + ph - 28, 19, 'source', {
    color: muted,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// SCENE 25 (A3S05): l04_25_exp_family_zoo_prism (3D OPTICAL CRYSTAL #2!)
// ===========================================================================
function paintS25(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const tMother = onAt(b, 40, 48);
  const tGauss = on(b, 'gaussBeam', 42);
  const tBern = on(b, 'bernBeam', 42);
  const tPois = on(b, 'poisBeam', 42);
  const tGamma = on(b, 'gammaBeam', 42);
  const tWarn = on(b, 'notSame', 40);
  const tBeta = on(b, 'betaBeam', 42);
  const tMulti = on(b, 'multiBeam', 42);

  // 3D Camera centered on the suspended optical crystal at (665, 445)
  const spin = 0.24 * Math.sin(b.frame / 190) + 0.16;
  const cam = makeCam3D({
    yaw: -0.58 + 0.18 * Math.sin(b.frame / 230),
    pitch: 0.34,
    dist: 4.9,
    cx: 665,
    cy: 445,
    scale: 640,
    lightDir: [0.45, -0.55, 0.72],
  });

  // Left incoming white-gold mother beam into crystal face
  g.zoomRibbon([66, 76, 445], [568, 588, 445], P.gold, {
    fill2: P.white,
    line: P.white,
    st: 1.4,
    a: intro * 0.55,
    fillAlpha: 0.22,
    t: intro,
    main: true,
    glow: 12,
  });
  g.line([62, 445, 588, 445], P.white, 4.4, intro * 0.96, false, true, false, 18);
  g.line([62, 445, 588, 445], P.gold, 2.0, intro * 0.88, false, false, false, 10);

  // Mother equation floating gracefully above incident beam with generous clearance from crystal!
  if (tMother > 0.01) {
    g.tex(`p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
      268,
      362,
      24,
      'formula',
      {color: P.white, a: tMother, write: tMother, glow: 6},
    );
  }
  bilingualAnchor(g, 'Exponential Family', '指数族母公式', 268, 512, intro * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // Centerpiece 3D Optical Dispersion Crystal (cinema3d.ts)
  drawOpticalCrystal3D(g, cam, spin, intro);

  // 6 Refracted Spectral Beams & Real Mathematical Mini-Distributions
  const exitX = 755;
  const exitY = 445;
  const plotX0 = 1095;
  const plotX1 = 1315;
  const domX = 1380;
  const lblX = 1468;

  const specs: readonly {
    y: number;
    t: number;
    color: string;
    latex: string;
    en: string;
    zh: string;
    drawMini: (ax: Axes2D, a: number) => void;
  }[] = [
    {
      y: 124,
      t: Math.max(intro * 0.35, tGauss),
      color: P.cyan,
      latex: `\\mathbb{R}`,
      en: 'Gaussian',
      zh: '高斯 · 连续实数',
      drawMini: (ax, a) => {
        drawCurveFill(g, ax, x => gaussianPdf(x, 0, 0.85), 0, P.cyan, {fillAlpha: 0.22, a, steps: 40});
        drawCurve2D(g, ax, x => gaussianPdf(x, 0, 0.85), {color: P.cyan, st: 2.8, a, glow: 8, steps: 44, main: false});
      },
    },
    {
      y: 248,
      t: Math.max(intro * 0.35, tBern),
      color: P.blue,
      latex: `\\{0,1\\}`,
      en: 'Bernoulli',
      zh: '伯努利 · 二值结果',
      drawMini: (ax, a) => {
        const vals: readonly [number, number][] = [[-1.1, 0.36], [1.1, 0.64]];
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
      y: 372,
      t: Math.max(intro * 0.35, tPois),
      color: P.green,
      latex: `\\mathbb{Z}_{\\ge 0}`,
      en: 'Poisson',
      zh: '泊松 · 计数事件',
      drawMini: (ax, a) => {
        for (const bar of POISSON_BARS) {
          const sx = mix(ax.x0 + 12, ax.x1 - 12, bar.k / 8);
          const h = (ax.y0 - ax.y1) * (bar.p / 0.25);
          g.data([sx - 6, ax.y0 - h, 12, h], P.green, a * 0.88, 4);
        }
      },
    },
    {
      y: 496,
      t: Math.max(intro * 0.35, tGamma),
      color: P.gold,
      latex: `\\mathbb{R}_{>0}`,
      en: 'Gamma / Exp',
      zh: '伽马与指数分布',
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
      y: 620,
      t: Math.max(intro * 0.35, tBeta),
      color: P.pink,
      latex: `[0,1]`,
      en: 'Beta / Dirichlet',
      zh: '贝塔与狄利克雷',
      drawMini: (ax, a) => {
        drawCurveFill(g, ax, x => betaPdf(x, 2.3, 5.2), 0, P.pink, {fillAlpha: 0.2, a, steps: 40});
        drawCurve2D(g, ax, x => betaPdf(x, 2.3, 5.2), {color: P.pink, st: 2.8, a, glow: 8, steps: 44, main: false});
      },
    },
    {
      y: 744,
      t: Math.max(intro * 0.35, tMulti),
      color: P.purple,
      latex: `\\{1..k\\}`,
      en: 'Multinomial',
      zh: '多项分布 · k 分类',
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
    // Refracted bezier light beam from crystal right face to mini-distribution
    g.bezier(
      [exitX, exitY + (i - 2.5) * 16],
      [exitX + 135, mix(exitY, sp.y, 0.45)],
      [plotX0 - 115, sp.y],
      [plotX0 - 16, sp.y],
      sp.color,
      {st: 3.0, a: a * 0.88, t: a, arrow: true, main: true, glow: 10},
    );

    // Clean baseline + real distribution silhouette
    const ax = createAxes2D({
      x0: plotX0,
      y0: sp.y + 34,
      x1: plotX1,
      y1: sp.y - 36,
      xRange: xRanges[i],
      yRange: yRanges[i],
    });
    g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.axis, 1.4, a * 0.75, false, true);
    sp.drawMini(ax, a);

    // Domain math + crisp bilingual anchor
    g.tex(sp.latex, domX, sp.y, 24, 'formula', {color: sp.color, a: a * 0.95});
    bilingualAnchor(g, sp.en, sp.zh, lblX, sp.y, a, {
      size: 21,
      enColor: sp.color,
      zhColor: P.gloss,
      align: 'left',
      gap: 10,
    });
  });

  // Crucial pedagogy callout: Exponential distribution != Exponential Family!
  if (tWarn > 0.01) {
    g.line([1095, 548, 1848, 548], P.coral, 2.4, tWarn * 0.9, false, false, false, 10);
    bilingualAnchor(g, 'Exponential ≠ Exp. Family', '指数分布仅为指数族一员', 1472, 567, tWarn, {
      size: 20,
      enColor: P.coral,
      zhColor: P.gold,
    });
  }
}

// ===========================================================================
// SCENE 26 (A3S06): l04_26_mle_concavity_nll_convexity
// ===========================================================================
const S26_LEFT = createAxes2D({
  x0: 118,
  y0: 710,
  x1: 810,
  y1: 255,
  xRange: [-2.6, 4.1],
  yRange: [-2.4, -0.35],
});

const S26_RIGHT = createAxes2D({
  x0: 1110,
  y0: 710,
  x1: 1802,
  y1: 255,
  xRange: [-2.6, 4.1],
  yRange: [0.35, 2.4],
});

function paintS26(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tConc = on(b, 'concavePeak', 42);
  const tFlip = on(b, 'flipArc', 50);
  const tNll = on(b, 'nllBowl', 48);
  const tConv = on(b, 'convexLaw', 42);
  const tGlob = on(b, 'globalOpt', 44);

  // LEFT STAGE: Strictly Concave Log-Likelihood Dome l(eta)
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

  // Top-left unified MLE formula
  g.tex(`\\ell(\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.gold}}{\\eta}^T T(y) - \\textcolor{${P.purple}}{a(\\eta)} + \\log \\textcolor{${P.green}}{b(y)}`,
    464,
    144,
    30,
    'formula',
    {color: P.white, a: intro},
  );

  // Concave dome curve & translucent fill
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

  // Animated supporting tangent gliding ABOVE the concave dome
  const probePhase = b.frame / 135;
  const etaSlide = MLE_ETA_STAR + 1.85 * Math.sin(probePhase);
  drawTangent2D(g, S26_LEFT, etaSlide, mleLogLik(etaSlide), mleLogLikDeriv(etaSlide), 1.05, P.lightCyan, {
    a: intro * 0.72,
    st: 2.2,
    dashed: true,
    glow: 6,
  });

  // Unique global maximum summit marker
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
  bilingualAnchor(g, 'Concave MLE', '极大似然恒为凹函数', 464, 782, intro * 0.94, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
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

  // Top-right unified NLL formula
  if (tNll > 0.01) {
    g.tex(`-\\ell(\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.purple}}{a(\\eta)} - \\textcolor{${P.gold}}{\\eta}^T T(y) - \\log \\textcolor{${P.green}}{b(y)}`,
      1456,
      144,
      30,
      'formula',
      {color: P.white, a: tNll, write: tNll, glow: 5},
    );
  }

  // Convex bowl curve & translucent emerald glow
  const bowlProg = Math.max(0.15, tNll);
  drawCurveFill(g, S26_RIGHT, nllLoss, 2.4, P.green, {
    color2: P.cyan,
    t: bowlProg,
    fillAlpha: 0.13,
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

  // Supporting tangent line gliding BELOW the convex bowl!
  if (tConv > 0.01) {
    drawTangent2D(g, S26_RIGHT, etaSlide, nllLoss(etaSlide), nllLossDeriv(etaSlide), 1.05, P.gold, {
      a: tConv * 0.78,
      st: 2.2,
      dashed: true,
      glow: 6,
    });
  }

  // Unique Global Minimum Valley marker (zero local traps!)
  if (tConv > 0.01) {
    drawProbe2D(g, S26_RIGHT, MLE_ETA_STAR, NLL_MIN_Y, {
      a: tConv,
      vProgress: tConv,
      color: P.gold,
      glow: 14,
    });
    const pulseR = 14 + 10 * ((b.frame % 90) / 90);
    const pulseA = tGlob * (1 - (b.frame % 90) / 90);
    if (pulseA > 0.02) {
      drawRing(g, S26_RIGHT.px(MLE_ETA_STAR), S26_RIGHT.py(NLL_MIN_Y), pulseR, P.gold, {
        st: 2.0,
        a: pulseA * 0.85,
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

  bilingualAnchor(g, 'Convex NLL', '负对数似然恒为凸函数', 1456, 782, rightA * 0.94, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });

  if (tGlob > 0.01) {
    bilingualAnchor(g, 'Unique Global Optimum · Zero Local Minima', '唯一全局最优解 · 零局部极小值陷阱', 960, 838, tGlob, {
      size: 23,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// SCENE 27 (A3S07): l04_27_log_partition_moments_question (QUESTION #2!)
// CRITICAL: Keep (960, 831) spotless (y <= 755 for ALL marks!) for 180f gold ring!
// ===========================================================================
const S27_AX = createAxes2D({
  x0: 120,
  y0: 475,
  x1: 720,
  y1: 225,
  xRange: [-3.2, 3.6],
  yRange: [0, 0.48],
});

function paintS27(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5, pivot: [960, 400]});
  const intro = b.intro(0.45);
  const tInt = on(b, 'intPain', 46);
  const tInf = on(b, 'infInt', 42);
  const tDimLeft = mix(1, 0.34, on(b, 'logPart', 44));
  const tLogP = on(b, 'logPart', 44);
  const tAsk = on(b, 'pauseAsk', 38);
  const tOp = on(b, 'operatorSlot', 44);

  // Top centered question prompt (only shown cleanly once question arrives; strictly <= y=120)
  if (tAsk > 0.01) {
    safeText(g, '能否绕开繁琐积分，直接从 a(η) 读出期望与方差？', 960, 108, 30, 'question', {
      color: P.gold,
      a: tAsk,
      weight: 700,
    });
  }

  // LEFT STAGE (x: 100..760, y: 205..725): Classical heavy integral route (dims softly at logPart)
  const leftA = intro * tDimLeft;
  drawAxes2D(g, S27_AX, {
    a: leftA * 0.9,
    xTicks: [-2, 0, 2],
    gridAlpha: 0.08,
    main: true,
  });

  // Dense Riemann vertical slices under complex multimodal density
  const nSlices = 24;
  for (let i = 0; i < nSlices; i++) {
    const xv = mix(-2.9, 3.3, (i + 0.5) / nSlices);
    const sx = S27_AX.px(xv);
    const sy = S27_AX.py(complexDensity(xv));
    g.line([sx, S27_AX.y0, sx, sy], P.coral, 2.2, leftA * tInt * 0.42, false, false);
  }
  drawCurve2D(g, S27_AX, complexDensity, {
    color: P.coral,
    st: 3.2,
    a: leftA,
    t: intro,
    glow: 6,
    main: true,
  });

  // Classical intimidating integral formulas
  if (tInt > 0.01) {
    g.tex(`\\mathbb{E}[y] = \\int_{-\\infty}^{\\infty} y\\,p(y;\\eta)\\,dy`,
      420,
      562,
      30,
      'formula',
      {color: P.white, a: leftA * tInt, write: tInt},
    );
  }
  g.tex(`\\operatorname{Var}(y) = \\int_{-\\infty}^{\\infty} (y-\\mu)^2\\,p(y;\\eta)\\,dy`,
    420,
    638,
    28,
    'formula',
    {color: P.gloss, a: leftA * Math.max(0.2, tInf)},
  );
  bilingualAnchor(g, 'Heavy Classical Integration', '传统无穷积分或级数求和', 420, 712, leftA * 0.92, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });

  // Gentle vertical separator
  g.line([820, 200, 820, 715], P.axis, 1.3, intro * 0.36, false, true, true);

  // RIGHT STAGE (x: 880..1820, y: 205..725): Radiant a(eta) -> [ ? ] -> E[y] & Var(y)
  const rightA = Math.max(intro * 0.28, tLogP);
  const cxA = 1045;
  const cyA = 448;

  // Concentric purple-gold radiant halo around a(eta) (NOT a card!)
  const breatheR = 82 + 4 * Math.sin(b.frame / 28);
  drawRing(g, cxA, cyA, breatheR, P.purple, {st: 2.8, a: rightA * 0.85, glow: 16, main: true});
  drawRing(g, cxA, cyA, breatheR + 18, P.gold, {st: 1.5, a: rightA * 0.45, glow: 10});
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)}`, cxA, cyA, 54, 'formula', {
    color: P.purple,
    a: rightA,
    glow: 14,
  });
  safeText(g, '对数配分函数', cxA, cyA + 128, 22, 'anchor', {color: P.purple, a: rightA * 0.95});

  // Two luminous mystery operator slots [ ? ] branching to E[y] and Var(y)
  const opA = Math.max(rightA * 0.3, tOp);
  const slotX = 1365;
  const topY = 326;
  const botY = 570;

  // Upper branch: a(eta) -> [ ? ] -> E[y]
  g.bezier([cxA + 92, cyA - 28], [1195, cyA - 72], [1240, topY], [slotX - 66, topY], P.cyan, {
    st: 3.0,
    a: opA * 0.9,
    t: opA,
    arrow: true,
    main: true,
    glow: 10,
  });
  g.rect([slotX - 58, topY - 40, 116, 80], P.gold, 2.6, opA, true, true, 12);
  g.tex(`\\textcolor{${P.gold}}{?}`, slotX, topY, 44, 'formula', {color: P.gold, a: opA, glow: 12});
  drawArrowProg(g, slotX + 68, topY, 1552, topY, opA, P.cyan, {st: 3.0, a: opA * 0.9, glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[y]}`, 1675, topY, 46, 'formula', {color: P.cyan, a: opA, glow: 10});
  safeText(g, '期望均值', 1675, topY + 52, 21, 'gloss', {color: P.gloss, a: opA * 0.9});

  // Lower branch: a(eta) -> [ ? ] -> Var(y)
  g.bezier([cxA + 92, cyA + 28], [1195, cyA + 72], [1240, botY], [slotX - 66, botY], P.green, {
    st: 3.0,
    a: opA * 0.9,
    t: opA,
    arrow: true,
    main: true,
    glow: 10,
  });
  g.rect([slotX - 58, botY - 40, 116, 80], P.gold, 2.6, opA, true, true, 12);
  g.tex(`\\textcolor{${P.gold}}{?}`, slotX, botY, 44, 'formula', {color: P.gold, a: opA, glow: 12});
  drawArrowProg(g, slotX + 68, botY, 1552, botY, opA, P.green, {st: 3.0, a: opA * 0.9, glow: 10, main: true});
  g.tex(`\\textcolor{${P.green}}{\\operatorname{Var}(y)}`, 1675, botY, 44, 'formula', {color: P.green, a: opA, glow: 10});
  safeText(g, '分布方差', 1675, botY + 52, 21, 'gloss', {color: P.gloss, a: opA * 0.9});

  bilingualAnchor(g, 'Power of a(η) · Pause & Think', '微积分捷径 · 思考时间', 1365, 712, opA * 0.94, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  // NOTE: Everything strictly ends at y <= 735! (960, 831) is 100% spotless for the 180f gold countdown ring!
}

// ===========================================================================
// SCENE 28 (A3S08): l04_28_derivatives_of_log_partition
// ===========================================================================
const S28_GAUSS_AX = createAxes2D({
  x0: 118,
  y0: 725,
  x1: 495,
  y1: 445,
  xRange: [-2.4, 2.4],
  yRange: [0, 3.2],
});

const S28_BERN_AX = createAxes2D({
  x0: 1042,
  y0: 725,
  x1: 1418,
  y1: 445,
  xRange: [-3.4, 3.4],
  yRange: [0, 3.6],
});

function paintS28(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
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

  // TOP MASTER CUMULANT THEOREM (y = 112..282)
  if (tDiff > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[y;\\eta]} = \\textcolor{${P.gold}}{\\frac{\\partial}{\\partial \\eta}}\\,\\textcolor{${P.purple}}{a(\\eta)}, \\qquad \\textcolor{${P.green}}{\\operatorname{Var}(y;\\eta)} = \\textcolor{${P.gold}}{\\frac{\\partial^2}{\\partial \\eta^2}}\\,\\textcolor{${P.purple}}{a(\\eta)}`,
      960,
      154,
      46,
      'formula',
      {color: P.white, a: tDiff, write: tDiff, glow: 8},
    );
  }
  // Subtle semantic underlines under 1st and 2nd derivative equations
  g.line([335, 224, 860, 224], P.cyan, 2.4, Math.max(intro * 0.2, tD1) * 0.85, false, true, false, 8);
  bilingualAnchor(g, '1st Derivative = Mean', '一阶导得均值', 598, 256, Math.max(intro * 0.2, tD1), {
    size: 21,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  g.line([1040, 224, 1615, 224], P.green, 2.4, Math.max(intro * 0.2, tD2) * 0.85, false, true, false, 8);
  bilingualAnchor(g, '2nd Derivative = Variance', '二阶导得方差', 1328, 256, Math.max(intro * 0.2, tD2), {
    size: 21,
    enColor: P.green,
    zhColor: P.gloss,
  });

  g.line([95, 312, 1825, 312], P.axis, 1.3, intro * 0.45, false, true);
  g.line([960, 342, 960, 825], P.axis, 1.3, intro * 0.42, false, true, true);

  // LEFT LIVE VERIFICATION: GAUSSIAN a(eta) = 1/2 eta^2
  const gA = Math.max(intro * 0.25, tGauss);
  bilingualAnchor(g, 'Gaussian (σ² = 1)', '高斯当场验算', 485, 368, gA, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.white,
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
    fillAlpha: 0.15,
    a: gA,
    main: true,
  });
  drawCurve2D(g, S28_GAUSS_AX, gaussianLogPart, {color: P.purple, st: 3.6, a: gA, glow: 12, main: true});
  const gEta = 1.45 * Math.sin(b.frame / 110);
  drawTangent2D(g, S28_GAUSS_AX, gEta, gaussianLogPart(gEta), gEta, 0.85, P.gold, {a: gA * 0.92, glow: 8});

  // 3-step vertical differentiation chain for Gaussian (x = 715)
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

  // RIGHT LIVE VERIFICATION: BERNOULLI a(eta) = log(1 + e^eta)
  const bA = Math.max(intro * 0.2, tBern);
  bilingualAnchor(g, 'Bernoulli (φ)', '伯努利当场验算', 1435, 368, bA, {
    size: 24,
    enColor: P.purple,
    zhColor: P.white,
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
    fillAlpha: 0.15,
    a: bA,
    main: true,
  });
  drawCurve2D(g, S28_BERN_AX, softplus, {color: P.purple, st: 3.6, a: bA, glow: 12, main: true});
  const bEta = 2.0 * Math.sin(b.frame / 115 + 0.9);
  drawTangent2D(g, S28_BERN_AX, bEta, softplus(bEta), sigmoid(bEta), 1.1, P.gold, {a: bA * 0.92, glow: 8});

  // Live curvature badge showing bernoulliVar peak at eta=0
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

  // Subtle live readout of curvature > 0 under right plot
  const curVar = bernoulliVar(bEta);
  texWithGloss(g, '实时二阶曲率', `a''(\\eta) = ${curVar.toFixed(2)} > 0`, 1230, 804, 21, {
    texSize: 22,
    glossColor: P.gloss,
    texColor: P.green,
    a: bA * 0.9,
  });
  texWithGloss(g, '恒定二阶曲率', `a''(\\eta) = 1.00 > 0`, 306, 804, 21, {
    texSize: 22,
    glossColor: P.gloss,
    texColor: P.green,
    a: gA * 0.9,
  });
}

// ===========================================================================
// SCENE 29 (A3S09): l04_29_hessian_and_convexity_proof (3D CONVEX BOWL STAGE!)
// ===========================================================================
function paintS29(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.45);
  const tVec = on(b, 'vecEta', 40);
  const tGrad = on(b, 'gradCue', 46);
  const tHess = on(b, 'hessCue', 46);
  const tPsd = on(b, 'psdCue', 46);
  const tQed = on(b, 'qedCue', 42);

  // LEFT 3D MATHEMATICAL STAGE (cinema3d.ts): Strictly Convex Log-Partition Surface a(eta_1, eta_2)
  const yaw = -0.66 + 0.28 * Math.sin(b.frame / 260);
  const cam = makeCam3D({
    yaw,
    pitch: 0.46,
    dist: 6.4,
    cx: 560,
    cy: 486,
    scale: 740,
    target: [0, 0, 0.78],
    lightDir: [0.46, -0.52, 0.72],
  });

  // Floor (eta_1, eta_2) coordinate grid at z = 0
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

  // Axis labels projected cleanly into screen space
  const pE1 = cam.project([2.05, -1.8, 0]);
  const pE2 = cam.project([-1.8, 2.05, 0]);
  const pZ = cam.project([-1.8, -1.8, 2.48]);
  if (pE1.visible) g.tex(`\\eta_1`, pE1.x, pE1.y, 24, 'formula', {color: P.cyan, a: intro * 0.92});
  if (pE2.visible) g.tex(`\\eta_2`, pE2.x, pE2.y, 24, 'formula', {color: P.cyan, a: intro * 0.92});
  if (pZ.visible) g.tex(`a(\\eta)`, pZ.x, Math.max(SAFE.top + 20, pZ.y), 26, 'formula', {color: P.purple, a: intro * 0.95});

  // Orbiting contact point on the 3D convex bowl for the supporting tangent plane
  const orb = b.frame / 170;
  const p1 = 0.65 * Math.cos(orb);
  const p2 = 0.65 * Math.sin(orb);
  const pz = logPartSurfaceZ(p1, p2);
  const [g1, g2] = logPartGrad(p1, p2);

  // Unified painter-sorted 3D pass: Convex Bowl + Supporting Golden Tangent Plane strictly underneath!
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
        a: intro * 0.68,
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
        a: tGrad * 0.42,
        shadeStrength: 0.3,
        yMaxScreen: 860,
        main: false,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Orthogonal upward-curving principal curvature slices in vibrant green (showing PSD curvature in all directions!)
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

  bilingualAnchor(g, 'Strictly Convex Surface a(η₁, η₂)', '高维严格凸碗曲面与支撑切平面', 565, 836, intro * 0.94, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });

  // RIGHT VECTOR CALCULUS PROOF STACK (x: 1125..1855, y: 120..825)
  g.line([1095, 125, 1095, 815], P.axis, 1.3, intro * 0.42, false, true, true);
  const rx = 1485;

  // Step 1: Vector Gradient = E[T(y)]
  const g1A = Math.max(intro * 0.2, tGrad);
  g.line([1145, 152, 1145, 258], P.gold, 4.0, g1A, false, true, false, 10);
  g.line([1145, 272, 1820, 272], P.gold, 1.4, g1A * 0.35, false, true);
  if (tGrad > 0.01) {
    g.tex(`\\nabla_{\\eta}\\,\\textcolor{${P.purple}}{a(\\eta)} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}\\!\\left[T(y)\\right]}`,
      rx,
      190,
      38,
      'formula',
      {color: P.white, a: tGrad, write: tGrad, glow: 6},
    );
    bilingualAnchor(g, 'Gradient = Mean Vector', '梯度即充分统计量期望', rx, 246, tGrad * 0.92, {
      size: 21,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Step 2: Hessian = Cov(T(y)) >= 0
  const hA = Math.max(intro * 0.16, tHess);
  g.line([1145, 324, 1145, 434], P.green, 4.0, hA, false, true, false, 10);
  g.line([1145, 448, 1820, 448], P.green, 1.4, hA * 0.35, false, true);
  if (tHess > 0.01) {
    g.tex(`\\nabla_{\\eta}^{2}\\,\\textcolor{${P.purple}}{a(\\eta)} \\;=\\; \\textcolor{${P.green}}{\\operatorname{Cov}\\!\\left(T(y)\\right)} \\;\\textcolor{${P.cyan}}{\\succeq\\; 0}`,
      rx,
      364,
      37,
      'formula',
      {color: P.white, a: tHess, write: tHess, glow: 8},
    );
    bilingualAnchor(g, 'Hessian = Covariance (PSD)', 'Hessian 即半正定协方差矩阵', rx, 422, tHess * 0.92, {
      size: 21,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }

  // Step 3: Quadratic Form Proof of PSD
  if (tPsd > 0.01) {
    g.line([1145, 498, 1145, 608], P.cyan, 4.0, tPsd, false, true, false, 10);
    g.tex(`\\forall v \\in \\mathbb{R}^d,\\quad v^T \\nabla_{\\eta}^2 a(\\eta)\\, v = \\operatorname{Var}\\!\\left(v^T T(y)\\right) \\ge 0`,
      rx,
      542,
      27,
      'formula',
      {color: P.white, a: tPsd, write: tPsd},
    );
    safeText(g, '任意方向方差非负 · Positive Semidefinite Everywhere', rx, 594, 21, 'gloss', {
      color: P.lightCyan,
      a: tPsd * 0.92,
    });
  }

  // Step 4: Q.E.D. Convexity Guarantee
  if (tQed > 0.01) {
    g.gradRect([1145, 668, 690, 118], P.purple, P.green, {
      dir: 'x',
      line: P.green,
      st: 1.8,
      a: tQed * 0.2,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)}\\ \\text{convex} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{-\\ell(\\eta)}\\ \\text{convex}`,
      rx,
      714,
      34,
      'formula',
      {color: P.white, a: tQed, write: tQed, glow: 8},
    );
    bilingualAnchor(g, 'Convexity Proven from First Principles', '底层锁死全局凸性', rx, 764, tQed * 0.95, {
      size: 21,
      enColor: P.green,
      zhColor: P.gloss,
    });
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
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const tYOnly = on(b, 'yOnly', 36);
  const tXMiss = on(b, 'xMissing', 38);
  const tLin = on(b, 'linModel', 44);
  const tConn = on(b, 'connectEta', 48);
  const tSuper = on(b, 'superpower', 44);
  const tGlm = on(b, 'glmReveal', 46);

  // TOP BRIDGE EQUATION: Strictly mutually exclusive phaseSwap from y-only to GLM conditional density!
  const [topOldA, topNewA] = phaseSwap(tConn);
  if (topOldA > 0.01) {
    g.tex(`p(y;\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta^T}T(y) - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
      1485,
      138,
      32,
      'formula',
      {color: P.white, a: intro * topOldA * 0.92},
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

  // LEFT STAGE (x: 110..620): Missing covariate socket -> smoothly morphs via crossfade into live x & theta vectors!
  const [missA, vecA] = crossfade(tLin);

  // Dim cyan dotted socket before x enters
  if (missA > 0.01) {
    const pulse = 0.55 + 0.35 * Math.sin(b.frame / 18);
    g.rect([155, 345, 360, 225], P.cyan, 2.4, intro * missA * (0.45 + 0.45 * tXMiss * pulse), true, true, 8);
    g.tex(`\\textcolor{${P.cyan}}{x} =\\ ?`, 335, 440, 48, 'formula', {
      color: P.cyan,
      a: intro * missA * Math.max(0.45, tXMiss),
      glow: 10,
    });
    bilingualAnchor(g, 'Missing Input x', '尚未登台的输入特征', 335, 520, intro * missA * Math.max(0.45, tXMiss), {
      size: 21,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // Live Feature Vector x (cyan, upper-left) & Parameter Vector theta (gold, lower-left) — ZERO wire crossings!
  if (vecA > 0.01) {
    const vL = 215;
    const vR = 445;

    // Upper vector: x (y = 228..424)
    drawBracket(g, vL, 228, 424, 'left', {color: P.cyan, st: 2.8, a: vecA, glow: 8});
    drawBracket(g, vR, 228, 424, 'right', {color: P.cyan, st: 2.8, a: vecA, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{x} =`, vL - 44, 326, 34, 'formula', {color: P.cyan, a: vecA, glow: 8});

    // Lower vector: theta (y = 468..664)
    drawBracket(g, vL, 468, 664, 'left', {color: P.gold, st: 2.8, a: vecA, glow: 8});
    drawBracket(g, vR, 468, 664, 'right', {color: P.gold, st: 2.8, a: vecA, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{\\theta} =`, vL - 44, 566, 34, 'formula', {color: P.gold, a: vecA, glow: 8});

    GLM_VEC_ROWS.forEach((row, idx) => {
      const ryX = 258 + idx * 45;
      const ryT = 498 + idx * 45;
      const liveShift = tSuper * 0.14 * Math.sin(b.frame / 55 + idx * 1.3);
      const xW = clamp(row.xBar + liveShift) * 116;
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

  // CENTER LINEAR COUPLER (x = 735, y = 446): symmetrical clean conduits from x & theta -> theta^T x!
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

    // Radiant circular inner-product coupler node
    drawRing(g, cx, cy, 62, P.gold, {st: 3.2, a: vecA, glow: 14, main: true});
    drawRing(g, cx, cy, 74, P.cyan, {st: 1.5, a: vecA * 0.55, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x}`, cx, cy, 34, 'formula', {
      color: P.gold,
      a: vecA,
      glow: 8,
    });
    safeText(g, '线性内积', cx, cy + 98, 21, 'anchor', {color: P.gold, a: vecA * 0.92});
  }

  // Optical power beam snapping into the Exponential Family eta socket!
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

    // Animated flowing energy pulse traveling smoothly along the coupler beam
    const pulseU = (b.frame % 60) / 60;
    const pulseX = mix(bx0 + 12, bx1 - 18, pulseU);
    drawGlowDot(g, pulseX, cy, 6.5, P.white, {a: tConn * Math.sin(Math.PI * pulseU), glow: 14});
  }

  // RIGHT STAGE: Exponential Family Conditional Distribution Engine p(y | x; theta)
  const liveEta = tSuper > 0.01 ? 0.5 + 1.55 * Math.sin((b.frame - 1176) / 115) : 0.5;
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

  // Smooth crossfade from purple isolated y-only bell -> vibrant green powered GLM conditional prediction!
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

  // Live expectation probe h_theta(x) = E[T(y)|x] sliding with eta = theta^T x!
  const probeX = S30_DIST_AX.px(liveEta);
  const probeY = S30_DIST_AX.py(INV_SQRT_2PI);
  g.line([probeX, S30_DIST_AX.y0, probeX, probeY], P.gold, 2.4, Math.max(intro * 0.6, tYOnly), false, false, true, 8);
  drawGlowDot(g, probeX, probeY, 7.5, P.gold, {a: intro, glow: 14});
  if (tSuper > 0.01) {
    g.tex(`h_{\\theta}(x) = \\mathbb{E}[T(y)\\mid x]`, S30_DIST_AX.px(0.5), 322, 27, 'formula', {
      color: P.green,
      a: tSuper,
      glow: 8,
    });
  }

  // BOTTOM 3-PILLAR GLM DESIGN PREVIEW (borderless glowing top hairlines, strictly y <= 848!)
  const pY = 738;
  const pA = Math.max(tConn * 0.35, tGlm);
  if (pA > 0.01) {
    const pillars: readonly {cx: number; col: string; latex: string; zh: string}[] = [
      {cx: 350, col: P.purple, latex: `y \\mid x;\\theta \\sim \\text{ExpFamily}(\\eta)`, zh: '1. 指数族条件分布'},
      {cx: 960, col: P.gold, latex: `\\eta = \\theta^T x`, zh: '2. 线性自然参数'},
      {cx: 1570, col: P.green, latex: `h_{\\theta}(x) = \\mathbb{E}[T(y)\\mid x]`, zh: '3. 广义线性模型 · GLM'},
    ];
    for (const pl of pillars) {
      g.line([pl.cx - 210, pY, pl.cx + 210, pY], pl.col, 2.6, pA * 0.85, false, true, false, 8);
      g.tex(pl.latex, pl.cx, pY + 40, 27, 'formula', {color: P.white, a: pA});
      safeText(g, pl.zh, pl.cx, pY + 86, 22, 'anchor', {color: pl.col, a: pA, weight: 700});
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
