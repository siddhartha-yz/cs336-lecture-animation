// Stanford CS229 L05 · Act 4 (Twin 3D Gaussian Bells -> Exact Logistic Sigmoid Cliff,
// Q#2 Hold Ring, One-Way Implication, 3D Exponential Family Funnel, Efficiency vs Robustness,
// Small Data vs Big Data Craft, and Closed-Form Speed -> Discrete Naive Bayes Bridge).
// 10 Refined 3B1B Cinema v3 scenes (l05_31..l05_40) — 100% VISUAL_CONSTITUTION_v3 compliant.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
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
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CONTINUOUS_SAMPLE_VEC,
  ECHO_NEG_2D,
  ECHO_POS_2D,
  EMAIL_VOCAB_TOKENS,
  MU0_1D,
  MU0_2D,
  MU1_1D,
  MU1_2D,
  NEG_SAMPLES_1D,
  NORMAL_DIR,
  POISSON_KS,
  POISSON_LAM0,
  POISSON_LAM1,
  POS_SAMPLES_1D,
  SCATTER_XS_Q2,
  SEAM_DIR,
  SIGMA_1D,
  accGdaLogScale,
  accLogLogScale,
  cliffSeamCurve3D,
  errGdaSkewedPoisson,
  errGdaTrueGauss,
  errLogSkewedPoisson,
  errLogTrueGauss,
  gammaLike,
  gauss1D,
  gauss2DShared,
  poissonPMF,
  posterior1D,
  seamLine3D,
  sigmoid,
  sigmoid2DExact,
  valleySeamCurve3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Vector Cinema v3 Helpers (100% PALETTE compliant, zero glass)
// ---------------------------------------------------------------------------

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
    v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
  ];
}

/** Filled area under a 1D curve on Axes2D with glowing top outline. */
function drawFilledCurve2D(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  fn: (x: number) => number,
  {
    color = P.cyan,
    fill2,
    fillAlpha = 0.2,
    st = 3.2,
    a = 1,
    scaleY = 1,
    glow = 10,
    steps = 92,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    main = true,
  }: {
    color?: string;
    fill2?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    scaleY?: number;
    glow?: number;
    steps?: number;
    xMin?: number;
    xMax?: number;
    main?: boolean;
  } = {},
): void {
  const sy = clamp(scaleY);
  if (a <= 0.005 || sy <= 0.005) return;
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const yv = fn(xv) * sy;
    curvePts.push([ax.px(xv), Math.max(SAFE.top, Math.min(ax.y0, ax.py(yv)))]);
  }
  const polyPts: Point[] = [
    [ax.px(xMin), ax.y0],
    ...curvePts,
    [ax.px(xMax), ax.y0],
  ];
  g.poly(polyPts, {fill: color, fill2, a, fillAlpha, st: 0, main});
  g.path(curvePts, color, st, a, main, false, glow);
}

/** Smooth circular translucent domain ring (Venn / logic regions). */
function drawLogicCircle(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  fill2: string,
  {
    a = 1,
    fillAlpha = 0.12,
    st = 3.2,
    glow = 12,
    segs = 64,
  }: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    segs?: number;
  } = {},
): void {
  if (a <= 0.005 || r <= 1) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, fill2, a, fillAlpha, st: 0, main: true});
  drawRing(g, cx, cy, r, color, {st, a, glow, segs, main: true});
}

/** Rotated 2D Gaussian contour ellipse for #31 opening echo. */
function drawEllipse2D(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  color: string,
  {st = 2.2, a = 1, glow = 6, segs = 48}: {st?: number; a?: number; glow?: number; segs?: number} = {},
): void {
  if (a <= 0.005) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  g.path(pts, color, st, a, false, false, glow);
}

/** Shared dual-axis 1D blackboard geometry used seamlessly across #31 (Phase 2) and #32. */
const AX_1D_LOWER = createAxes2D({
  x0: 210,
  y0: 762,
  x1: 1270,
  y1: 505,
  xRange: [-4.4, 4.4],
  yRange: [0, 0.44],
});

const AX_1D_UPPER = createAxes2D({
  x0: 210,
  y0: 425,
  x1: 1270,
  y1: 170,
  xRange: [-4.4, 4.4],
  yRange: [0, 1.0],
});

/** Paint the 1D twin Gaussian bells + samples on AX_1D_LOWER. */
function drawTwinBells1D(
  g: Stage,
  {
    axisA = 1,
    negA = 1,
    posA = 1,
    bellScale = 1,
    bellA = 1,
    showSigma = 0,
  }: {
    axisA?: number;
    negA?: number;
    posA?: number;
    bellScale?: number;
    bellA?: number;
    showSigma?: number;
  },
): void {
  const ax = AX_1D_LOWER;
  if (axisA > 0.005) {
    // Crisp horizontal x-axis
    g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.4, axisA, true, true);
    for (const xt of [-4, -2, 0, 2, 4]) {
      const sx = ax.px(xt);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, axisA * 0.8, false, false);
      g.text(String(xt), sx, ax.y0 + 26, 20, 'number', {color: P.gloss, a: axisA * 0.85});
    }
    g.tex('x', ax.x1 + 38, ax.y0, 28, 'formula', {color: P.white, a: axisA, align: 'left'});
  }

  // Negative samples (y = 0, coral hollow O)
  if (negA > 0.005) {
    for (let i = 0; i < NEG_SAMPLES_1D.length; i++) {
      const u = clamp(negA * 1.4 - i * 0.05);
      if (u <= 0.01) continue;
      const sx = ax.px(NEG_SAMPLES_1D[i]);
      drawRing(g, sx, ax.y0, 8.5, P.coral, {st: 2.8, a: ease(u), glow: 8});
    }
  }

  // Positive samples (y = 1, cyan cross X)
  if (posA > 0.005) {
    for (let i = 0; i < POS_SAMPLES_1D.length; i++) {
      const u = clamp(posA * 1.4 - i * 0.05);
      if (u <= 0.01) continue;
      const sx = ax.px(POS_SAMPLES_1D[i]);
      drawCross(g, sx, ax.y0, 9.5, P.cyan, {st: 3.0, a: ease(u), glow: 8});
    }
  }

  // Twin shared-variance Gaussian bells
  if (bellA > 0.005 && bellScale > 0.005) {
    drawFilledCurve2D(g, ax, x => gauss1D(x, MU0_1D, SIGMA_1D), {
      color: P.coral,
      fill2: P.orange,
      fillAlpha: 0.2,
      st: 3.4,
      a: bellA,
      scaleY: bellScale,
      glow: 10,
    });
    drawFilledCurve2D(g, ax, x => gauss1D(x, MU1_1D, SIGMA_1D), {
      color: P.cyan,
      fill2: P.blue,
      fillAlpha: 0.2,
      st: 3.4,
      a: bellA,
      scaleY: bellScale,
      glow: 10,
    });

    const lblA = bellA * ease((bellScale - 0.35) / 0.65);
    if (lblA > 0.01) {
      g.tex(`\\textcolor{${P.coral}}{p(x \\mid y=0)}`, ax.px(MU0_1D) - 18, ax.py(0.415), 25, 'formula', {
        a: lblA,
        align: 'center',
      });
      g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y=1)}`, ax.px(MU1_1D) + 18, ax.py(0.415), 25, 'formula', {
        a: lblA,
        align: 'center',
      });
    }

    // Equal-variance width indicators (shared sigma)
    if (showSigma > 0.01) {
      const yMid = ax.py(gauss1D(MU0_1D + SIGMA_1D, MU0_1D, SIGMA_1D) * bellScale);
      const xL0 = ax.px(MU0_1D - SIGMA_1D);
      const xR0 = ax.px(MU0_1D + SIGMA_1D);
      const xL1 = ax.px(MU1_1D - SIGMA_1D);
      const xR1 = ax.px(MU1_1D + SIGMA_1D);
      g.line([xL0, yMid, xR0, yMid], P.gold, 2.0, showSigma * 0.85, false, false, true, 6);
      g.line([xL1, yMid, xR1, yMid], P.gold, 2.0, showSigma * 0.85, false, false, true, 6);
      g.tex(`\\textcolor{${P.gold}}{\\sigma}`, ax.px(MU0_1D), yMid - 20, 22, 'formula', {a: showSigma});
      g.tex(`\\textcolor{${P.gold}}{\\sigma}`, ax.px(MU1_1D), yMid - 20, 22, 'formula', {a: showSigma});
    }
  }
}

/** Paint the upper posterior coordinate frame AX_1D_UPPER (0, 0.5, 1.0). */
function drawPosteriorAxes1D(g: Stage, a: number, yGrow = 1): void {
  if (a <= 0.005) return;
  const ax = AX_1D_UPPER;
  drawAxes2D(g, ax, {
    a,
    yGrow,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    axisColor: P.gloss,
    yGlowColor: P.green,
    yGlow: 0.45,
  });
  // Subtle horizontal dashed reference lines at y=0.5 and y=1.0
  const refA = a * ease((yGrow - 0.5) / 0.5);
  if (refA > 0.01) {
    g.line([ax.x0, ax.py(0.5), ax.x1, ax.py(0.5)], P.gold, 1.5, refA * 0.42, false, false, true);
    g.line([ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)], P.green, 1.5, refA * 0.32, false, false, true);
    g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x)}`, ax.x0 + 18, ax.y1 - 24, 27, 'formula', {
      a: refA,
      align: 'left',
    });
  }
}

// ===========================================================================
// SCENE 1 (#31): l05_31_plotting_posterior_setup (1889f)
// ===========================================================================
function s31_plottingPosteriorSetup(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  // Strict mutually exclusive phaseSwap between Phase 1 (2D linear boundary echo) and Phase 2 (1D setup)
  const swapT = ease((b.frame - 740) / 140);
  const [p1A, p2A] = phaseSwap(swapT);

  // --- Phase 1 (0..802): Twin 2D Linear Boundary Echo + Golden Mathematical Bridge ---
  if (p1A > 0.005) {
    const a1 = intro * p1A;
    const linA = on(b, 'linear', 40);
    const bridgeT = on(b, 'bridge', 52);

    const axLeft = createAxes2D({x0: 210, y0: 660, x1: 710, y1: 220, xRange: [-2.4, 2.4], yRange: [-2.4, 2.4]});
    const axRight = createAxes2D({x0: 1210, y0: 660, x1: 1710, y1: 220, xRange: [-2.4, 2.4], yRange: [-2.4, 2.4]});

    drawAxes2D(g, axLeft, {a: a1 * 0.85, gridAlpha: 0.1, axisColor: P.axis});
    drawAxes2D(g, axRight, {a: a1 * 0.85, gridAlpha: 0.1, axisColor: P.axis});

    // Scatter points in both panels
    for (const [x, y] of ECHO_NEG_2D) {
      drawRing(g, axLeft.px(x), axLeft.py(y), 7, P.coral, {st: 2.4, a: a1 * 0.9, glow: 6});
      drawRing(g, axRight.px(x), axRight.py(y), 7, P.coral, {st: 2.4, a: a1 * 0.9, glow: 6});
    }
    for (const [x, y] of ECHO_POS_2D) {
      drawCross(g, axLeft.px(x), axLeft.py(y), 7.5, P.cyan, {st: 2.6, a: a1 * 0.9, glow: 6});
      drawCross(g, axRight.px(x), axRight.py(y), 7.5, P.cyan, {st: 2.6, a: a1 * 0.9, glow: 6});
    }

    // Left panel: GDA shared-Sigma elliptical contours
    for (const sc of [0.55, 1.0, 1.45]) {
      drawEllipse2D(g, axLeft.px(-1.15), axLeft.py(-0.8), 62 * sc, 40 * sc, -0.45, P.coral, {
        st: 1.8,
        a: a1 * 0.65,
        glow: 4,
      });
      drawEllipse2D(g, axLeft.px(1.15), axLeft.py(0.8), 62 * sc, 40 * sc, -0.45, P.cyan, {
        st: 1.8,
        a: a1 * 0.65,
        glow: 4,
      });
    }

    // Identical golden linear decision boundary in both panels
    if (linA > 0.01) {
      const lP0: Point = [axLeft.px(-1.55), axLeft.py(2.05)];
      const lP1: Point = [axLeft.px(1.55), axLeft.py(-2.05)];
      const rP0: Point = [axRight.px(-1.55), axRight.py(2.05)];
      const rP1: Point = [axRight.px(1.55), axRight.py(-2.05)];
      g.line(
        [lP0[0], lP0[1], mix(lP0[0], lP1[0], linA), mix(lP0[1], lP1[1], linA)],
        P.gold,
        3.6,
        a1 * linA,
        false,
        true,
        false,
        12,
      );
      g.line(
        [rP0[0], rP0[1], mix(rP0[0], rP1[0], linA), mix(rP0[1], rP1[1], linA)],
        P.gold,
        3.6,
        a1 * linA,
        false,
        true,
        false,
        12,
      );
    }

    bilingualAnchor(g, 'GDA', '高斯判别分析', 460, 725, a1, {size: 26, enColor: P.cyan});
    bilingualAnchor(g, 'Logistic Regression', '逻辑回归', 1460, 725, a1, {size: 26, enColor: P.green});

    // Luminous golden bridge connecting the two identical linear boundaries
    if (bridgeT > 0.01) {
      g.bezier([730, 440], [880, 345], [1040, 345], [1190, 440], P.gold, {
        st: 3.4,
        a: a1 * bridgeT,
        t: bridgeT,
        arrow: true,
        glow: 14,
        main: true,
      });
      g.bezier([1190, 440], [1040, 535], [880, 535], [730, 440], P.gold, {
        st: 2.2,
        a: a1 * bridgeT * 0.55,
        t: bridgeT,
        dashed: true,
        glow: 8,
      });
      bilingualAnchor(g, 'Exact Bridge', '严格数学桥梁', 960, 320, a1 * bridgeT, {
        size: 26,
        enColor: P.gold,
        zhColor: P.white,
      });
      g.tex(`\\textcolor{${P.gold}}{\\theta^T x = 0}`, 960, 440, 32, 'formula', {
        a: a1 * bridgeT,
        write: on(b, 'bridge', 46),
        glow: 8,
      });
    }
  }

  // --- Phase 2 (818..1889): 1D Blackboard Thought Experiment Setup ---
  if (p2A > 0.005) {
    const negA = on(b, 'neg', 44);
    const posA = on(b, 'pos', 44);
    const phiA = on(b, 'phi', 40);
    const bellT = on(b, 'bells', 60);
    const postT = on(b, 'posterior', 54);

    // Lower twin-bell axis + samples + bells
    drawTwinBells1D(g, {
      axisA: p2A,
      negA: p2A * negA,
      posA: p2A * posA,
      bellScale: bellT,
      bellA: p2A * ease(bellT * 1.6),
      showSigma: p2A * ease((bellT - 0.55) / 0.45),
    });

    // Upper posterior plot frame ready to draw p(y=1|x)
    drawPosteriorAxes1D(g, p2A * postT, postT);

    // Top-right prior & parameter balance display (borderless pure-vector instrument!)
    if (phiA > 0.01) {
      const rx = 1580;
      g.tex(`\\textcolor{${P.gold}}{\\phi = 0.5}`, rx, 250, 36, 'formula', {
        a: p2A * phiA,
        write: on(b, 'phi', 42),
        glow: 8,
      });
      // Balanced 50/50 prior split bar (coral + cyan gradRect)
      const bw = 280;
      const bx = rx - bw * 0.5;
      g.gradRect([bx, 294, bw * 0.5 * phiA, 22], P.coral, P.orange, {
        line: P.coral,
        st: 1.4,
        a: p2A * phiA * 0.9,
        glow: 6,
      });
      g.gradRect([rx, 294, bw * 0.5 * phiA, 22], P.blue, P.cyan, {
        line: P.cyan,
        st: 1.4,
        a: p2A * phiA * 0.9,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.coral}}{y=0\\;(50\\%)}`, rx - 76, 344, 21, 'formula', {a: p2A * phiA * 0.9});
      g.tex(`\\textcolor{${P.cyan}}{y=1\\;(50\\%)}`, rx + 76, 344, 21, 'formula', {a: p2A * phiA * 0.9});
    }

    // Shared parameter summary at right-middle once bells appear
    if (bellT > 0.15) {
      const ba = p2A * ease((bellT - 0.15) / 0.6);
      g.tex(`\\textcolor{${P.coral}}{\\mu_0},\\;\\textcolor{${P.cyan}}{\\mu_1},\\;\\textcolor{${P.gold}}{\\sigma^2}\\;\\text{fixed}`, 1580, 560, 28, 'formula', {
        a: ba,
      });
      bilingualAnchor(g, 'Shared Variance', '共享方差', 1580, 616, ba, {
        size: 23,
        enColor: P.gold,
      });
    }

    // Bottom clean bilingual anchors (y=835, spotless clearance above y=890!)
    bilingualAnchor(g, '1D Twin Gaussians', '一维双高斯', 510, 836, p2A * Math.max(negA, 0.35), {
      size: 24,
      enColor: P.cyan,
    });
    bilingualAnchor(g, 'Plot Posterior Curve', '逐点描摹后验', 1580, 836, p2A * postT, {
      size: 24,
      enColor: P.green,
    });
  }
}

// ===========================================================================
// SCENE 2 (#32): l05_32_sweeping_left_mid_right (1811f)
// ===========================================================================
function s32_sweepingLeftMidRight(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const axLow = AX_1D_LOWER;
  const axUp = AX_1D_UPPER;

  // Seamless continuation of the exact same 1D dual axes from #31
  drawTwinBells1D(g, {
    axisA: 1,
    negA: 1,
    posA: 1,
    bellScale: 1,
    bellA: 1,
    showSigma: 0.45,
  });
  drawPosteriorAxes1D(g, 1, 1);

  // Top-center unified color-coded Bayes ratio formula (single g.tex call!)
  const formulaA = on(b, 'sweep', 36);
  g.tex(
    `\\textcolor{${P.green}}{p(y=1 \\mid x)} = \\frac{\\textcolor{${P.cyan}}{p(x \\mid y=1)}\\,\\textcolor{${P.gold}}{\\phi}}{\\textcolor{${P.cyan}}{p(x \\mid y=1)}\\,\\textcolor{${P.gold}}{\\phi} + \\textcolor{${P.coral}}{p(x \\mid y=0)}\\,\\textcolor{${P.gold}}{(1-\\phi)}}`,
    960,
    82,
    31,
    'formula',
    {a: formulaA, write: on(b, 'sweep', 48), glow: 6},
  );

  // Smooth continuous floating-point golden probe trajectory across 3 stops:
  // Stop 1 (farLeft ~288..890): x = -3.15
  // Glide 1 -> 2 (912..1030): x = -3.15 -> 0.0
  // Stop 2 (midProbe ~1030..1535): x = 0.0
  // Glide 2 -> 3 (1535..1650): x = 0.0 -> +3.15
  const xL = -3.15;
  const xM = 0.0;
  const xR = 3.15;
  const tToMid = ease((b.frame - 905) / 115);
  const tToRight = ease((b.frame - 1530) / 115);
  const probeX = mix(mix(xL, xM, tToMid), xR, tToRight);
  const probeA = on(b, 'farLeft', 38);

  const d0 = gauss1D(probeX, MU0_1D, SIGMA_1D);
  const d1 = gauss1D(probeX, MU1_1D, SIGMA_1D);
  const postVal = posterior1D(probeX);

  // Active golden vertical laser scanning across BOTH lower bells and upper posterior axis
  if (probeA > 0.01) {
    const sx = axLow.px(probeX);
    const syPost = axUp.py(postVal);
    const sy0 = axLow.py(d0);
    const sy1 = axLow.py(d1);

    // Continuous vertical laser beam from lower x-axis up to posterior point
    g.line([sx, axLow.y0, sx, syPost], P.gold, 2.2, probeA * 0.72, false, false, true, 8);
    // Horizontal guide to upper y-axis
    g.line([sx, syPost, axUp.x0, syPost], P.green, 1.8, probeA * 0.55, false, false, true, 6);

    // Live vertical density stalks on the two bells (slightly offset +-3px so both stay crystal clear!)
    g.line([sx - 3, axLow.y0, sx - 3, sy0], P.coral, 4.2, probeA * 0.95, false, true, false, 8);
    g.line([sx + 3, axLow.y0, sx + 3, sy1], P.cyan, 4.2, probeA * 0.95, false, true, false, 8);
    drawGlowDot(g, sx - 3, sy0, 6.5, P.coral, {a: probeA, glow: 10});
    drawGlowDot(g, sx + 3, sy1, 6.5, P.cyan, {a: probeA, glow: 10});

    // Active probe bead on x-axis & upper posterior plot
    drawGlowDot(g, sx, axLow.y0, 7.5, P.gold, {a: probeA, glow: 12});
    drawRing(g, sx, syPost, 14, P.gold, {st: 2.6, a: probeA, glow: 10});
    drawGlowDot(g, sx, syPost, 7.5, P.green, {a: probeA, glow: 14, main: true});
  }

  // Permanent glowing landmark beacons as each stop locks in
  const lock1 = on(b, 'focus', 36);
  const lock2 = on(b, 'midHalf', 36);
  const lock3 = on(b, 'nearOne', 36);

  if (lock1 > 0.01) {
    const px = axUp.px(xL);
    const py = axUp.py(posterior1D(xL));
    drawGlowDot(g, px, py, 9.5, P.green, {a: lock1, glow: 14, main: true});
    safeText(g, '0.00', px, py - 28, 25, 'number', {color: P.green, a: lock1, weight: 700});
    bilingualAnchor(g, 'Far Left', '极左端', px + 4, py - 66, lock1, {size: 21, enColor: P.coral});
  }
  if (lock2 > 0.01) {
    const px = axUp.px(xM);
    const py = axUp.py(0.5);
    drawGlowDot(g, px, py, 10.5, P.gold, {a: lock2, glow: 16, main: true});
    drawGlowDot(g, px, py, 5.5, P.green, {a: lock2, glow: 8});
    safeText(g, '0.50', px + 26, py - 26, 26, 'number', {color: P.gold, a: lock2, align: 'left', weight: 700});
    bilingualAnchor(g, 'Midpoint', '对称中点', px + 26, py + 28, lock2, {
      size: 21,
      enColor: P.gold,
      align: 'left',
    });
  }
  if (lock3 > 0.01) {
    const px = axUp.px(xR);
    const py = axUp.py(posterior1D(xR));
    drawGlowDot(g, px, py, 9.5, P.green, {a: lock3, glow: 14, main: true});
    safeText(g, '1.00', px, py + 32, 25, 'number', {color: P.green, a: lock3, weight: 700});
    bilingualAnchor(g, 'Far Right', '极右端', px - 10, py + 68, lock3, {size: 21, enColor: P.cyan});
  }

  // Right-side Live Bayes Ratio Meter (pure borderless 3B1B instrument, x=1365..1845)
  if (probeA > 0.01) {
    const rx0 = 1385;
    const barW = 390;
    const maxD = 0.4;
    const w0 = clamp(d0 / maxD) * barW;
    const w1 = clamp(d1 / maxD) * barW;

    // Bar 1: Positive likelihood p(x | y=1)
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y=1)}`, rx0, 262, 25, 'formula', {a: probeA, align: 'left'});
    g.text(d1.toFixed(3), rx0 + barW, 262, 23, 'number', {color: P.cyan, a: probeA, align: 'right'});
    g.line([rx0, 290, rx0 + barW, 290], P.axis, 1.5, probeA * 0.5);
    if (w1 > 1) {
      g.gradRect([rx0, 296, w1, 28], P.blue, P.cyan, {line: P.cyan, st: 1.2, a: probeA, glow: 8});
    }

    // Bar 2: Negative likelihood p(x | y=0)
    g.tex(`\\textcolor{${P.coral}}{p(x \\mid y=0)}`, rx0, 386, 25, 'formula', {a: probeA, align: 'left'});
    g.text(d0.toFixed(3), rx0 + barW, 386, 23, 'number', {color: P.coral, a: probeA, align: 'right'});
    g.line([rx0, 414, rx0 + barW, 414], P.axis, 1.5, probeA * 0.5);
    if (w0 > 1) {
      g.gradRect([rx0, 420, w0, 28], P.coral, P.orange, {line: P.coral, st: 1.2, a: probeA, glow: 8});
    }

    // Divider line
    g.line([rx0, 500, rx0 + barW, 500], P.axis, 1.5, probeA * 0.6, false, false, true);

    // Bar 3: Resulting Posterior Ratio p(y=1 | x)
    g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x)}`, rx0, 548, 28, 'formula', {a: probeA, align: 'left'});
    g.text(postVal.toFixed(2), rx0 + barW, 548, 34, 'number', {
      color: P.green,
      a: probeA,
      align: 'right',
      weight: 700,
    });
    // Track frame + glowing green fill
    g.line([rx0, 596, rx0 + barW, 596], P.axis, 2, probeA * 0.5);
    g.line([rx0 + barW * 0.5, 586, rx0 + barW * 0.5, 636], P.gold, 1.8, probeA * 0.65, false, false, true);
    if (postVal > 0.004) {
      g.gradRect([rx0, 598, barW * postVal, 34], P.green, P.lightCyan, {
        line: P.green,
        st: 1.5,
        a: probeA,
        glow: 12,
      });
    }
    g.text('0.0', rx0, 656, 20, 'number', {color: P.gloss, a: probeA * 0.85, align: 'left'});
    g.text('0.5', rx0 + barW * 0.5, 656, 20, 'number', {color: P.gold, a: probeA * 0.9, align: 'center'});
    g.text('1.0', rx0 + barW, 656, 20, 'number', {color: P.gloss, a: probeA * 0.85, align: 'right'});

    bilingualAnchor(g, 'Bayes Ratio Meter', '实时贝叶斯比值', rx0 + barW * 0.5, 730, probeA, {
      size: 23,
      enColor: P.gold,
    });
  }
}

// ===========================================================================
// SCENE 3 (#33): l05_33_twin_bells_intersection_3d (1608f)
// ===========================================================================
function s33_twinBellsIntersection3D(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const liftT = on(b, 'lift3d', 85);
  const bellsT = on(b, 'bells3d', 70);
  const coralHi = on(b, 'coralBell', 34);
  const cyanHi = on(b, 'cyanBell', 34);
  const seamT = on(b, 'seamHalf', 52);
  const gridT = on(b, 'denseGrid', 48);
  const waveT = on(b, 'greenWave', 170);

  // Smooth orbital perspective rising into full 3D cinema view
  const progress = b.frame / b.row.frames;
  const yaw = mix(-0.46, -0.26, ease(progress));
  const pitch = mix(0.22, 0.32, liftT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.8,
    cx: 960,
    cy: 432,
    scale: 1120,
    target: [0, 0, 0.48],
    lightDir: [0.46, -0.55, 0.7],
  });

  // Base 2D feature plane grid + 3D axes
  drawGrid3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-2.1, 2.1],
    z: 0,
    stepX: 0.65,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-2.1, 2.1],
    zRange: [0, 1.55],
    origin: [-2.6, -2.1, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 2.0,
    main: true,
  });

  // Axis labels projected in 3D space
  const pX = cam.project([2.82, -2.1, 0]);
  const pY = cam.project([-2.6, 2.35, 0]);
  const pZ = cam.project([-2.6, -2.1, 1.72]);
  if (pX.visible) g.tex('x_1', pX.x, pX.y, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  if (pY.visible) g.tex('x_2', pY.x, pY.y, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  if (pZ.visible) g.tex('p', pZ.x, pZ.y, 25, 'formula', {color: P.green, a: intro * 0.9});

  // Painter-sorted twin 3D Gaussian bells with identical shared Sigma!
  const bellH = 1.38 * bellsT;
  if (bellH > 0.02) {
    const dimForWave = mix(1, 0.52, ease((waveT - 0.1) / 0.6));
    drawSurfaces3D(g, cam, [
      {
        fn: (x, y) => gauss2DShared(x, y, MU0_2D, bellH),
        uRange: [-2.55, 2.55],
        vRange: [-2.05, 2.05],
        opts: {
          nu: 24,
          nv: 22,
          color: P.coral,
          color2: P.orange,
          wireColor: P.coral,
          wireSt: 0.65,
          a: intro * (0.48 + 0.24 * coralHi) * dimForWave,
          opacityFn: (_u, _v, z, shade) =>
            intro * (0.48 + 0.24 * coralHi) * dimForWave * shade * clamp(z / 0.16),
        },
      },
      {
        fn: (x, y) => gauss2DShared(x, y, MU1_2D, bellH),
        uRange: [-2.55, 2.55],
        vRange: [-2.05, 2.05],
        opts: {
          nu: 24,
          nv: 24,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: intro * (0.48 + 0.24 * cyanHi) * dimForWave,
          opacityFn: (_u, _v, z, shade) =>
            intro * (0.48 + 0.24 * cyanHi) * dimForWave * shade * clamp(z / 0.16),
        },
      },
    ]);

    // Floating 3D labels cleanly elevated above the two peaks with generous dot clearance
    const pk0 = cam.project([MU0_2D[0] - 0.18, MU0_2D[1], bellH + 0.42]);
    const pk1 = cam.project([MU1_2D[0] + 0.25, MU1_2D[1], bellH + 0.62]);
    if (pk0.visible && coralHi > 0.02) {
      g.tex(`\\textcolor{${P.coral}}{p(x \\mid y=0)}`, pk0.x, pk0.y, 26, 'formula', {a: intro * coralHi});
    }
    if (pk1.visible && cyanHi > 0.02) {
      g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y=1)}`, pk1.x, pk1.y, 26, 'formula', {a: intro * cyanHi});
    }
  }

  // Straight golden 0.5 intersection seam on base plane AND valley curve
  if (seamT > 0.01) {
    const baseSeam = seamLine3D(0.015, 2.45 * seamT, 28);
    const valSeam = valleySeamCurve3D(bellH, 2.25 * seamT, 32);
    drawCurve3D(g, cam, baseSeam, P.gold, {st: 4.0, a: intro * seamT, glow: 14, main: true});
    drawCurve3D(g, cam, valSeam, P.yellow, {st: 2.8, a: intro * seamT * 0.9, glow: 12});

    const pSeamEnd = cam.project([SEAM_DIR[0] * 2.55, SEAM_DIR[1] * 2.55, 0.12]);
    if (pSeamEnd.visible) {
      g.tex(`\\textcolor{${P.gold}}{p = 0.5}`, Math.min(1800, pSeamEnd.x + 28), Math.min(820, pSeamEnd.y), 25, 'formula', {
        a: intro * seamT,
        align: 'left',
      });
    }
  }

  // Orthogonal dense sampling slices across the seam
  if (gridT > 0.01) {
    const sliceOffsets = [-1.5, -0.75, 0, 0.75, 1.5];
    for (const sOff of sliceOffsets) {
      const p0: Vec3 = [SEAM_DIR[0] * sOff - NORMAL_DIR[0] * 2.2, SEAM_DIR[1] * sOff - NORMAL_DIR[1] * 2.2, 0.012];
      const p1: Vec3 = [SEAM_DIR[0] * sOff + NORMAL_DIR[0] * 2.2, SEAM_DIR[1] * sOff + NORMAL_DIR[1] * 2.2, 0.012];
      drawCurve3D(g, cam, [p0, p1], P.green, {st: 1.5, a: intro * gridT * 0.42, dashed: true});
    }
  }

  // Luminous emerald-green wave of posterior points rising from 0 -> 0.5 -> 1 across the 3D grid!
  if (waveT > 0.01) {
    const sCount = 7;
    const nCount = 13;
    for (let si = 0; si < sCount; si++) {
      const sOff = mix(-1.85, 1.85, si / (sCount - 1));
      const rowPts: Vec3[] = [];
      for (let ni = 0; ni < nCount; ni++) {
        const frac = ni / (nCount - 1);
        const nOff = mix(-2.25, 2.25, frac);
        const reveal = clamp((waveT * 1.25 - frac * 0.82) / 0.22);
        if (reveal <= 0.01) continue;
        const x = SEAM_DIR[0] * sOff + NORMAL_DIR[0] * nOff;
        const y = SEAM_DIR[1] * sOff + NORMAL_DIR[1] * nOff;
        const zTarget = sigmoid2DExact(x, y, 1.46);
        const zCur = zTarget * ease(reveal);
        rowPts.push([x, y, zCur]);
        const pr = cam.project([x, y, zCur]);
        if (pr.visible && pr.y < 855) {
          drawGlowDot(g, pr.x, pr.y, mix(3.4, 5.4, ease(reveal)), P.green, {
            a: intro * ease(reveal) * 0.94,
            glow: 9,
          });
        }
      }
      if (rowPts.length >= 2) {
        drawCurve3D(g, cam, rowPts, P.green, {st: 1.6, a: intro * 0.48, glow: 6});
      }
    }
  }

  // Top unified mathematical equation (single g.tex call, zero box!)
  g.tex(
    `\\textcolor{${P.coral}}{\\mathcal{N}(\\mu_0,\\Sigma)} \\;\\cap\\; \\textcolor{${P.cyan}}{\\mathcal{N}(\\mu_1,\\Sigma)} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{p(y=1 \\mid x)}`,
    960,
    72,
    32,
    'formula',
    {a: intro, write: on(b, 'lift3d', 52), glow: 6},
  );

  // Understated floating bottom anchors strictly above y=868
  bilingualAnchor(g, 'Twin 3D Gaussian Bells', '三维等协方差双峰', 380, 836, intro * bellsT, {
    size: 24,
    enColor: P.cyan,
  });
  bilingualAnchor(g, 'Dense Posterior Sweep', '密集后验采样浪潮', 1540, 836, intro * Math.max(seamT * 0.5, waveT), {
    size: 24,
    enColor: P.green,
  });
}

// ===========================================================================
// SCENE 4 (#34): l05_34_posterior_shape_question (kind="question", 1288f + 180f hold!)
// CRITICAL: Keep (960, 831) 100% SPOTLESS for the 180f #FFD43B countdown ring!
// Keep ALL visual marks strictly y <= 760!
// ===========================================================================
function s34_posteriorShapeQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.4);
  const sTrackT = on(b, 'sTrack', 65);
  const z0A = on(b, 'ptZero', 34);
  const zHalfA = on(b, 'ptHalf', 34);
  const zOneA = on(b, 'ptOne', 34);
  const curveHintA = on(b, 'smoothCurve', 44);
  const approxA = on(b, 'approxSig', 40);
  const exactA = on(b, 'exactEq', 40);

  // Subtle breathing that keeps total height safely <= 760
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5, pivot: [960, 440]});

  // Main upper-mid stage strictly inside y ∈ [225, 735] — massive clearance above (960, 831)!
  const ax = createAxes2D({
    x0: 270,
    y0: 710,
    x1: 1650,
    y1: 245,
    xRange: [-4.2, 4.2],
    yRange: [0, 1.0],
  });

  // Subtle translucent twin Gaussian silhouettes resting on bottom of the plot (y=560..710)
  const bellAx = createAxes2D({
    x0: 270,
    y0: 710,
    x1: 1650,
    y1: 545,
    xRange: [-4.2, 4.2],
    yRange: [0, 0.42],
  });
  drawFilledCurve2D(g, bellAx, x => gauss1D(x, MU0_1D, SIGMA_1D), {
    color: P.coral,
    fill2: P.orange,
    fillAlpha: 0.11,
    st: 2.0,
    a: intro * 0.42,
    glow: 4,
  });
  drawFilledCurve2D(g, bellAx, x => gauss1D(x, MU1_1D, SIGMA_1D), {
    color: P.cyan,
    fill2: P.blue,
    fillAlpha: 0.11,
    st: 2.0,
    a: intro * 0.42,
    glow: 4,
  });

  // Main posterior axes
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.11,
    axisColor: P.gloss,
    yGlowColor: P.green,
    yGlow: 0.35,
  });
  g.line([ax.x0, ax.py(0.5), ax.x1, ax.py(0.5)], P.gold, 1.5, intro * 0.4, false, false, true);
  g.line([ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)], P.green, 1.5, intro * 0.28, false, false, true);
  g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x)}`, ax.x0 + 18, ax.y1 - 18, 26, 'formula', {
    a: intro,
    align: 'left',
  });
  g.tex('x', ax.x1 + 36, ax.y0, 26, 'formula', {color: P.white, a: intro, align: 'left'});

  // Soft pulsing dashed mystery envelope (NOT yet a solid curve — viewer pauses & predicts!)
  if (curveHintA > 0.01) {
    const pulse = 0.85 + 0.15 * Math.sin(b.frame * 0.08);
    drawCurve2D(g, ax, x => posterior1D(x), {
      color: P.green,
      st: 2.6,
      a: intro * curveHintA * 0.46 * pulse,
      t: curveHintA,
      dashed: true,
      glow: 8,
    });
  }

  // Dense sparkling sequence of 25 glowing emerald-green posterior scatter dots
  for (let i = 0; i < SCATTER_XS_Q2.length; i++) {
    const xv = SCATTER_XS_Q2[i];
    const frac = i / (SCATTER_XS_Q2.length - 1);
    const dotA = ease((sTrackT * 1.3 - frac * 0.75) / 0.25);
    if (dotA <= 0.01) continue;
    const sx = ax.px(xv);
    const sy = ax.py(posterior1D(xv));
    drawGlowDot(g, sx, sy, 7.2, P.green, {a: intro * dotA, glow: 12, main: true});
  }

  // Three key landmark rings (0, 0.5, 1) lighting up in sync with voice
  if (z0A > 0.01) {
    const px = ax.px(-3.6);
    const py = ax.py(posterior1D(-3.6));
    drawRing(g, px, py, 14, P.coral, {st: 2.6, a: z0A, glow: 10});
    safeText(g, '0', px, py - 30, 25, 'number', {color: P.coral, a: z0A, weight: 700});
  }
  if (zHalfA > 0.01) {
    const px = ax.px(0);
    const py = ax.py(0.5);
    drawRing(g, px, py, 16, P.gold, {st: 2.8, a: zHalfA, glow: 12});
    safeText(g, '0.5', px + 44, py - 24, 26, 'number', {color: P.gold, a: zHalfA, weight: 700});
  }
  if (zOneA > 0.01) {
    const px = ax.px(3.6);
    const py = ax.py(posterior1D(3.6));
    drawRing(g, px, py, 14, P.cyan, {st: 2.6, a: zOneA, glow: 10});
    safeText(g, '1', px, py + 34, 25, 'number', {color: P.cyan, a: zOneA, weight: 700});
  }

  // Top floating contrast question (y=72..148, well above ax.y1=245!)
  if (approxA > 0.01) {
    bilingualAnchor(g, 'Merely Similar', '只是形似 Sigmoid', 560, 82, approxA, {
      size: 26,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.cyan}}{p(y=1 \\mid x) \\approx \\sigma(\\theta^T x)}`, 560, 142, 30, 'formula', {
      a: approxA,
    });
  }
  if (exactA > 0.01) {
    g.text('vs', 960, 110, 26, 'question', {color: P.axis, a: exactA * 0.9});
    bilingualAnchor(g, 'Algebraically Exact', '代数严格相等', 1360, 82, exactA, {
      size: 26,
      enColor: P.gold,
      zhColor: P.white,
    });
    g.tex(`\\textcolor{${P.gold}}{p(y=1 \\mid x) \\stackrel{?}{=} \\frac{1}{1 + e^{-\\theta^T x}}}`, 1360, 142, 30, 'formula', {
      a: exactA,
      glow: 8,
    });
  }
  // NOTE: y=760..885 intentionally 100% empty so (960, 831) #FFD43B countdown ring shines on pure black velvet!
}

// ===========================================================================
// SCENE 5 (#35): l05_35_exact_sigmoid_proof_sketch (2291f) — CORE 3D CLIMAX #2
// Twin 3D Gaussian Bells -> Crystalline 3D Logistic Sigmoid Cliff + Right Algebraic Proof
// ===========================================================================
function s35_exactSigmoidProofSketch(g: Stage, b: Clock): void {
  const intro = b.intro(0.4);
  const exactA = on(b, 'exact', 44);
  const divPosA = on(b, 'divPos', 42);
  const oneOverA = on(b, 'oneOverExp', 44);
  const cancelT = on(b, 'cancel', 48);
  const linearA = on(b, 'linearRem', 42);
  const stdA = on(b, 'stdForm', 48);
  const cliffA = on(b, 'cliff', 54);

  // Strictly mutually exclusive phaseSwap across 3 right-panel derivation steps (ZERO overlap!)
  const swap12 = ease((b.frame - 745) / 80); // Step 1 -> Step 2 around sharedSigma@804
  const [step1Out, step2In] = phaseSwap(swap12);
  const swap23 = ease((b.frame - 1465) / 80); // Step 2 -> Step 3 around augment@1514
  const [step2Out, step3In] = phaseSwap(swap23);

  const s1A = divPosA * step1Out;
  const s2A = step2In * step2Out;
  const s3A = step3In;

  // --- LEFT STAGE (x=50..960): 3D Twin Gaussian Bells -> Exact 3D Logistic Sigmoid Cliff ---
  const prog = b.frame / b.row.frames;
  const yaw = mix(-0.62, -0.34, ease(prog));
  const pitch = mix(0.45, 0.52, ease(prog));
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 7.4,
    cx: 505,
    cy: 435,
    scale: 670,
    target: [0, 0, 0.52],
    lightDir: [0.44, -0.58, 0.68],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.45, 2.45],
    yRange: [-2.45, 2.45],
    z: 0,
    stepX: 0.82,
    stepY: 0.82,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.62,
    st: 1.0,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.45, 2.45],
    yRange: [-2.45, 2.45],
    zRange: [0, 1.65],
    origin: [-2.45, -2.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.7,
    st: 1.8,
  });

  // Twin translucent Gaussian bells gently recede as the emerald 3D Sigmoid cliff locks in!
  const cliffBuild = clamp(0.28 + 0.45 * exactA + 0.27 * cliffA);
  const bellOpacity = mix(0.42, 0.22, cliffA);

  drawSurfaces3D(g, cam, [
    {
      fn: (x, y) => gauss2DShared(x, y, MU0_2D, 1.25),
      uRange: [-2.45, 2.45],
      vRange: [-2.45, 2.45],
      opts: {
        nu: 18,
        nv: 18,
        color: P.coral,
        color2: P.orange,
        wireColor: P.coral,
        wireSt: 0.55,
        a: intro * bellOpacity,
        opacityFn: (_u, _v, z, shade) => intro * bellOpacity * shade * clamp(z / 0.18),
      },
    },
    {
      fn: (x, y) => gauss2DShared(x, y, MU1_2D, 1.25),
      uRange: [-2.45, 2.45],
      vRange: [-2.45, 2.45],
      opts: {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: intro * bellOpacity,
        opacityFn: (_u, _v, z, shade) => intro * bellOpacity * shade * clamp(z / 0.18),
      },
    },
    {
      fn: (x, y) => sigmoid2DExact(x, y, 1.46 * cliffBuild),
      uRange: [-2.45, 2.45],
      vRange: [-2.45, 2.45],
      opts: {
        nu: 24,
        nv: 20,
        color: P.green,
        color2: P.lightCyan,
        wireColor: P.green,
        wireSt: 0.72,
        a: intro * mix(0.5, 0.82, cliffA),
        shadeStrength: 0.52,
      },
    },
  ]);

  // Glowing golden 0.5 seam on base plane AND riding across the inflection ridge of the Sigmoid cliff!
  drawCurve3D(g, cam, seamLine3D(0.015, 2.4, 26), P.gold, {st: 2.6, a: intro * 0.65, dashed: true, glow: 8});
  drawCurve3D(g, cam, cliffSeamCurve3D(1.46 * cliffBuild, 2.38, 30), P.gold, {
    st: 4.2,
    a: intro * 0.96,
    glow: 15,
    main: true,
  });

  // Glowing normal direction arrow theta orthogonal to the cliff face
  const pN0 = cam.project([0, 0, 1.46 * cliffBuild * 0.5 + 0.04]);
  const pN1 = cam.project([NORMAL_DIR[0] * 1.15, NORMAL_DIR[1] * 1.15, 1.46 * cliffBuild * 0.5 + 0.04]);
  if (pN0.visible && pN1.visible) {
    g.line([pN0.x, pN0.y, pN1.x, pN1.y], P.gold, 3.2, intro * stdA, true, true, false, 12);
    g.tex(`\\textcolor{${P.gold}}{\\theta}`, pN1.x + 18, pN1.y - 8, 28, 'formula', {a: intro * stdA});
  }

  // Left stage floating anchor
  bilingualAnchor(g, 'Exact Logistic Sigmoid Cliff', '精确逻辑 Sigmoid 悬崖', 505, 832, intro * exactA, {
    size: 24,
    enColor: P.green,
  });

  // --- RIGHT STAGE (x=990..1865): Unified Single-Call Algebraic Magic ---
  const rx = 1425;

  // Hero Target Formula pinned cleanly at top-right (y=124)
  g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x)} = \\frac{1}{1 + \\exp(-\\textcolor{${P.gold}}{\\theta^T}\\,\\textcolor{${P.cyan}}{x})}`, rx, 126, 34, 'formula', {
    a: intro * exactA,
    write: on(b, 'exact', 48),
    glow: 8,
  });
  g.line([1045, 206, 1805, 206], P.axis, 1.4, intro * exactA * 0.55, false, true, true);

  // Step 1 (divPos -> sharedSigma): Divide numerator & denominator by positive term
  if (s1A > 0.005) {
    g.tex(`p(y=1 \\mid x) = \\frac{\\textcolor{${P.cyan}}{p(x \\mid y=1)\\phi}}{\\textcolor{${P.cyan}}{p(x \\mid y=1)\\phi} + \\textcolor{${P.coral}}{p(x \\mid y=0)(1-\\phi)}}`, rx, 335, 27, 'formula', {a: s1A});
    if (oneOverA > 0.01) {
      g.line([rx, 408, rx, 464], P.gold, 2.4, s1A * oneOverA, true, false, false, 8);
      g.tex(`= \\frac{1}{1 + \\dfrac{\\textcolor{${P.coral}}{p(x \\mid y=0)(1-\\phi)}}{\\textcolor{${P.cyan}}{p(x \\mid y=1)\\phi}}}`, rx, 552, 30, 'formula', {
        a: s1A * oneOverA,
        write: on(b, 'oneOverExp', 44),
      });
    }
    bilingualAnchor(g, 'Divide by Positive Term', '分子分母同除正类项', rx, 692, s1A, {
      size: 24,
      enColor: P.cyan,
    });
  }

  // Step 2 (sharedSigma -> augment): Quadratic Terms Cancel Cleanly!
  if (s2A > 0.005) {
    g.tex(`\\text{Shared } \\textcolor{${P.gold}}{\\Sigma}: \\quad \\ln\\frac{\\textcolor{${P.coral}}{p_0(x)}}{\\textcolor{${P.cyan}}{p_1(x)}}`, rx, 295, 28, 'formula', {
      a: s2A,
    });

    // Full expanded exponent difference — single unified g.tex call!
    g.tex(`= \\textcolor{${P.coral}}{-\\tfrac{1}{2}x^T\\Sigma^{-1}x} \\;\\textcolor{${P.cyan}}{+\\tfrac{1}{2}x^T\\Sigma^{-1}x} + \\textcolor{${P.gold}}{w^T x + b}`, rx, 405, 29, 'formula', {a: s2A});

    // Animated glowing golden diagonal cancellation strokes pixel-aligned over both quadratic terms!
    if (cancelT > 0.01) {
      const yMid = 405;
      const x1a = 1212;
      const x1b = 1354;
      const x2a = 1380;
      const x2b = 1524;
      g.line(
        [x1a, yMid + 22, mix(x1a, x1b, cancelT), mix(yMid + 22, yMid - 22, cancelT)],
        P.gold,
        3.6,
        s2A * cancelT,
        false,
        true,
        false,
        12,
      );
      g.line(
        [x2a, yMid + 22, mix(x2a, x2b, cancelT), mix(yMid + 22, yMid - 22, cancelT)],
        P.gold,
        3.6,
        s2A * cancelT,
        false,
        true,
        false,
        12,
      );
      g.tex(`\\textcolor{${P.gold}}{= 0}`, 1368, yMid - 48, 25, 'formula', {a: s2A * cancelT});
    }

    if (linearA > 0.01) {
      g.line([rx, 466, rx, 520], P.green, 2.4, s2A * linearA, true, false, false, 8);
      g.tex(`= \\textcolor{${P.gold}}{w^T}\\textcolor{${P.cyan}}{x} + \\textcolor{${P.gold}}{b}`, rx, 575, 34, 'formula', {
        a: s2A * linearA,
        write: on(b, 'linearRem', 42),
        glow: 8,
      });
    }

    bilingualAnchor(g, 'Quadratic Cancellation', '二次项严丝合缝抵消', rx, 692, s2A, {
      size: 24,
      enColor: P.gold,
    });
  }

  // Step 3 (augment -> end): Augmented x_0 = 1 -> Exact Standard Logistic Form
  if (s3A > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{x} = [\\textcolor{${P.gold}}{1},\\, x_1,\\, \\dots,\\, x_n]^T, \\qquad \\textcolor{${P.gold}}{\\theta} = f(\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma})`, rx, 365, 29, 'formula', {a: s3A});

    if (stdA > 0.01) {
      g.line([rx, 438, rx, 512], P.green, 2.6, s3A * stdA, true, false, false, 10);
      g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x;\\,\\phi,\\mu_0,\\mu_1,\\Sigma) = \\frac{1}{1 + e^{-\\theta^T x}}}`, rx, 586, 30, 'formula', {
        a: s3A * stdA,
        write: on(b, 'stdForm', 46),
        glow: 10,
      });
    }

    bilingualAnchor(g, 'Augmented Intercept', '增广常数项归入标准式', rx, 704, s3A, {
      size: 24,
      enColor: P.gold,
    });
  }
}

// ===========================================================================
// SCENE 6 (#36): l05_36_one_way_implication_logic (2117f)
// ===========================================================================
function s36_oneWayImplicationLogic(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const gdaA = on(b, 'gdaDomain', 44);
  const bernA = on(b, 'bernPrior', 40);
  const fwdT = on(b, 'focus', 48);
  const logA = on(b, 'logDomain', 44);
  const revT = on(b, 'notReverse', 46);
  const noGaussA = on(b, 'noGaussReq', 42);
  const oneWayA = on(b, 'oneWay', 46);
  const strongA = on(b, 'stronger', 38);
  const weakA = on(b, 'weaker', 38);

  // Top unified logic headline (appears cleanly at oneWay@1716, single g.tex call!)
  if (oneWayA > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\text{GDA}} \\;\\textcolor{${P.gold}}{\\Longrightarrow}\\; \\textcolor{${P.green}}{\\text{Logistic}} \\qquad\\qquad \\textcolor{${P.green}}{\\text{Logistic}} \\;\\textcolor{${P.coral}}{\\not\\Longrightarrow}\\; \\textcolor{${P.cyan}}{\\text{GDA}}`,
      960,
      86,
      36,
      'formula',
      {a: intro * oneWayA, write: on(b, 'oneWay', 46), glow: 8},
    );
  }

  // Left Logic Domain: GDA (Compact, Specific — Stronger Assumptions)
  const lx = 465;
  const cy = 455;
  const rLeft = 215;
  const leftVis = intro * Math.max(0.28, gdaA);
  drawLogicCircle(g, lx, cy, rLeft, P.cyan, P.blue, {a: leftVis, fillAlpha: 0.11, st: 3.2, glow: 12});
  drawRing(g, lx, cy, rLeft - 14, P.gold, {st: 1.4, a: leftVis * bernA * 0.55, glow: 4});

  g.tex(`\\textcolor{${P.cyan}}{x \\mid y \\sim \\mathcal{N}(\\mu_y,\\,\\Sigma)}`, lx, cy - 68, 28, 'formula', {
    a: leftVis,
  });
  g.tex(`\\textcolor{${P.gold}}{y \\sim \\mathrm{Bernoulli}(\\phi)}`, lx, cy - 6, 27, 'formula', {
    a: leftVis * Math.max(0.2, bernA),
  });

  // Miniature twin-bell emblem etched inside bottom of Left Domain
  const miniBellAx = createAxes2D({
    x0: lx - 115,
    y0: cy + 125,
    x1: lx + 115,
    y1: cy + 44,
    xRange: [-4, 4],
    yRange: [0, 0.44],
  });
  drawFilledCurve2D(g, miniBellAx, x => gauss1D(x, -1.35, 1.0), {
    color: P.coral,
    fillAlpha: 0.22,
    st: 2.2,
    a: leftVis * 0.85,
    glow: 5,
  });
  drawFilledCurve2D(g, miniBellAx, x => gauss1D(x, 1.35, 1.0), {
    color: P.cyan,
    fillAlpha: 0.22,
    st: 2.2,
    a: leftVis * 0.85,
    glow: 5,
  });

  // Right Logic Domain: Logistic Posterior (Vast, General — Weaker Assumptions)
  const rx = 1425;
  const rRight = 270;
  const rightVis = intro * Math.max(0.22, logA);
  drawLogicCircle(g, rx, cy, rRight, P.green, P.lightCyan, {a: rightVis, fillAlpha: 0.1, st: 3.4, glow: 14});

  g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x) = \\frac{1}{1 + e^{-\\theta^T x}}}`, rx, cy - 58, 32, 'formula', {
    a: rightVis,
  });

  // Miniature radiant green Sigmoid curve etched inside Right Domain
  const miniSigAx = createAxes2D({
    x0: rx - 145,
    y0: cy + 132,
    x1: rx + 145,
    y1: cy + 28,
    xRange: [-4.5, 4.5],
    yRange: [0, 1],
  });
  g.line([miniSigAx.x0, miniSigAx.y0, miniSigAx.x1, miniSigAx.y0], P.axis, 1.4, rightVis * 0.55);
  g.line([miniSigAx.x0, miniSigAx.py(0.5), miniSigAx.x1, miniSigAx.py(0.5)], P.gold, 1.2, rightVis * 0.4, false, false, true);
  drawCurve2D(g, miniSigAx, x => sigmoid(x * 1.15), {
    color: P.green,
    st: 3.4,
    a: rightVis,
    glow: 12,
  });

  // Subtle ghost icons inside Right Domain showing many non-Gaussian families live here (appears at noGaussReq)
  if (noGaussA > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\text{Gaussian, Poisson, Exp Family, } \\dots}`, rx, cy + 178, 22, 'formula', {
      a: rightVis * noGaussA * 0.88,
    });
  }

  // --- Central Implication Arrows (x=710..1125) ---
  const ax0 = 708;
  const ax1 = 1126;
  const midX = (ax0 + ax1) * 0.5;

  // Top Forward Implication (Always Holds, Golden/Green Double Arrow)
  if (fwdT > 0.01) {
    const curX = mix(ax0, ax1, fwdT);
    g.line([ax0, 384, curX, 384], P.gold, 3.6, intro * fwdT, false, true, false, 12);
    g.line([ax0, 398, curX, 398], P.gold, 3.6, intro * fwdT, false, true, false, 12);
    if (fwdT > 0.72) {
      const ha = ease((fwdT - 0.72) / 0.28);
      g.path(
        [
          [ax1 - 22, 368],
          [ax1 + 6, 391],
          [ax1 - 22, 414],
        ],
        P.gold,
        4.2,
        intro * ha,
        true,
        false,
        14,
      );
    }
    bilingualAnchor(g, 'Strictly Implies', '严格单向推出', midX, 322, intro * fwdT, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
    });
  }

  // Bottom Reverse Arrow (Crossed Out in Glowing Coral!)
  if (revT > 0.01) {
    const curX = mix(ax1, ax0, revT);
    g.line([ax1, 535, curX, 535], P.coral, 3.2, intro * revT * 0.82, true, false, true, 8);
    const xMarkA = ease((revT - 0.45) / 0.55);
    if (xMarkA > 0.01) {
      drawCross(g, midX, 535, 32, P.coral, {st: 5.0, a: intro * xMarkA, glow: 14, main: true});
    }
    bilingualAnchor(g, 'Converse Fails', '反向绝不成立', midX, 602, intro * revT, {
      size: 24,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }

  // Bottom Domain Comparisons (Stronger vs Weaker Assumptions, y=785)
  bilingualAnchor(g, 'Stronger Assumptions', '更强建模假设', lx, 785, intro * Math.max(0.55, strongA), {
    size: 26,
    enColor: P.cyan,
    zhColor: P.white,
  });
  bilingualAnchor(g, 'Weaker Assumptions', '更弱建模假设', rx, 785, intro * Math.max(0.55, Math.max(oneWayA * 0.85, weakA)), {
    size: 26,
    enColor: P.green,
    zhColor: P.white,
  });
}

// ===========================================================================
// SCENE 7 (#37): l05_37_poisson_and_exp_family_funnel (2390f) — 3D EXP FAMILY FUNNEL
// ===========================================================================
function s37_poissonAndExpFamilyFunnel(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const poisA = on(b, 'poisson', 44);
  const lam0A = on(b, 'lam0', 34);
  const lam1A = on(b, 'lam1', 34);
  const sigA = on(b, 'sameSig', 52);
  const expA = on(b, 'expFam', 48);
  const convT = on(b, 'converge', 75);
  const robustA = on(b, 'robustAll', 42);

  // --- TOP ROW: 3 Distinct Distribution Family Sources (x=360, 960, 1560; y=92..300) ---

  // 1. Left Source: Gaussian N(mu_y, Sigma)
  const gX = 360;
  const gAx = createAxes2D({x0: gX - 155, y0: 256, x1: gX + 155, y1: 146, xRange: [-4.2, 4.2], yRange: [0, 0.44]});
  g.line([gAx.x0, gAx.y0, gAx.x1, gAx.y0], P.axis, 1.6, intro * 0.7);
  drawFilledCurve2D(g, gAx, x => gauss1D(x, -1.4, 1.0), {
    color: P.coral,
    fillAlpha: 0.2,
    st: 2.4,
    a: intro * 0.9,
    glow: 6,
  });
  drawFilledCurve2D(g, gAx, x => gauss1D(x, 1.4, 1.0), {
    color: P.cyan,
    fillAlpha: 0.2,
    st: 2.4,
    a: intro * 0.9,
    glow: 6,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\mathcal{N}(\\mu_0,\\Sigma),\\;\\mathcal{N}(\\mu_1,\\Sigma)}`, gX, 98, 25, 'formula', {
    a: intro,
  });
  bilingualAnchor(g, 'Gaussian', '高斯分布', gX, 294, intro, {size: 22, enColor: P.cyan});

  // 2. Center Source: Discrete Poisson(lambda_0), Poisson(lambda_1)
  const pX = 960;
  const pVis = intro * Math.max(0.25, poisA);
  const pAx = createAxes2D({x0: pX - 175, y0: 256, x1: pX + 175, y1: 144, xRange: [-0.6, 9.6], yRange: [0, 0.34]});
  g.line([pAx.x0, pAx.y0, pAx.x1, pAx.y0], P.axis, 1.6, pVis * 0.8);
  for (const k of POISSON_KS) {
    const sx = pAx.px(k);
    const h0 = pAx.y0 - pAx.py(poissonPMF(k, POISSON_LAM0));
    const h1 = pAx.y0 - pAx.py(poissonPMF(k, POISSON_LAM1));
    if (h0 > 1 && lam0A > 0.01) {
      g.gradRect([sx - 10, pAx.y0 - h0 * lam0A, 9, h0 * lam0A], P.coral, P.orange, {
        line: P.coral,
        st: 1.0,
        a: pVis * lam0A,
        glow: 6,
      });
    }
    if (h1 > 1 && lam1A > 0.01) {
      g.gradRect([sx + 1, pAx.y0 - h1 * lam1A, 9, h1 * lam1A], P.gold, P.yellow, {
        line: P.gold,
        st: 1.0,
        a: pVis * lam1A,
        glow: 6,
      });
    }
  }
  g.tex(
    `\\textcolor{${P.coral}}{\\mathrm{Poisson}(\\lambda_0)},\\;\\textcolor{${P.gold}}{\\mathrm{Poisson}(\\lambda_1)}`,
    pX,
    98,
    25,
    'formula',
    {a: pVis},
  );
  bilingualAnchor(g, 'Poisson Counts', '泊松计数分布', pX, 294, pVis, {size: 22, enColor: P.gold});

  // 3. Right Source: General Shared Exponential Family (different natural params eta_0, eta_1)
  const eX = 1560;
  const eVis = intro * Math.max(0.22, expA);
  const eAx = createAxes2D({x0: eX - 155, y0: 256, x1: eX + 155, y1: 146, xRange: [0, 8.2], yRange: [0, 0.42]});
  g.line([eAx.x0, eAx.y0, eAx.x1, eAx.y0], P.axis, 1.6, eVis * 0.8);
  drawFilledCurve2D(g, eAx, x => gammaLike(x, 2, 0.9), {
    color: P.magenta,
    fillAlpha: 0.2,
    st: 2.4,
    a: eVis,
    glow: 6,
  });
  drawFilledCurve2D(g, eAx, x => gammaLike(x, 3, 1.3), {
    color: P.purple,
    fillAlpha: 0.22,
    st: 2.4,
    a: eVis,
    glow: 6,
  });
  g.tex(`\\textcolor{${P.purple}}{b(x)\\exp(\\eta_y^T T(x) - a(\\eta_y))}`, eX, 98, 24, 'formula', {a: eVis});
  bilingualAnchor(g, 'Shared Exponential Family', '同族指数族分布', eX, 294, eVis, {size: 22, enColor: P.purple});

  // --- CENTER: 3D Translucent Rotating Bayes Funnel (cinema3d.ts!) ---
  const funnelYaw = -0.45 + (b.frame / 60) * 0.16;
  const camFunnel = makeCam3D({
    yaw: funnelYaw,
    pitch: 0.36,
    dist: 6.1,
    cx: 960,
    cy: 472,
    scale: 660,
    target: [0, 0, 0.1],
    lightDir: [0.4, -0.5, 0.76],
  });

  // Parametric funnel: u in [0, 2*PI], v in [0, 1] (top wide rim r=2.05 tapering smoothly to throat r=0.42)
  drawSurface3D(
    g,
    camFunnel,
    (th, v): Vec3 => {
      const r = 0.42 + 1.63 * Math.pow(v, 1.45);
      const z = mix(-0.72, 0.82, v);
      return [r * Math.cos(th), r * Math.sin(th), z];
    },
    [0, Math.PI * 2],
    [0, 1],
    {
      nu: 24,
      nv: 10,
      color: P.purple,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.62,
      a: intro * 0.34,
      shadeStrength: 0.45,
    },
  );

  // Glowing golden throat & rim rings on the 3D funnel
  const rimPts: Vec3[] = [];
  const throatPts: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    rimPts.push([2.05 * Math.cos(th), 2.05 * Math.sin(th), 0.82]);
    throatPts.push([0.42 * Math.cos(th), 0.42 * Math.sin(th), -0.72]);
  }
  drawCurve3D(g, camFunnel, rimPts, P.purple, {st: 2.2, a: intro * 0.65, glow: 8});
  drawCurve3D(g, camFunnel, throatPts, P.green, {st: 3.0, a: intro * Math.max(0.45, sigA), glow: 12});

  // Three luminous converging cubic-bezier streams pouring from top sources through the 3D funnel!
  const streamLeftT = intro * Math.max(0.55, convT);
  const streamMidT = intro * Math.max(poisA * 0.55, sigA);
  const streamRightT = intro * Math.max(expA * 0.55, convT);

  const pL0: Point = [gX, 320];
  const pLC1: Point = [gX, 445];
  const pLC2: Point = [890, 455];
  const pL1: Point = [948, 598];

  const pM0: Point = [pX, 320];
  const pMC1: Point = [pX, 445];
  const pMC2: Point = [pX, 515];
  const pM1: Point = [pX, 598];

  const pR0: Point = [eX, 320];
  const pRC1: Point = [eX, 445];
  const pRC2: Point = [1030, 455];
  const pR1: Point = [972, 598];

  g.bezier(pL0, pLC1, pLC2, pL1, P.cyan, {st: 3.4, a: streamLeftT * 0.9, t: streamLeftT, glow: 11, main: true});
  g.bezier(pM0, pMC1, pMC2, pM1, P.gold, {st: 3.6, a: streamMidT * 0.95, t: streamMidT, glow: 12, main: true});
  g.bezier(pR0, pRC1, pRC2, pR1, P.purple, {st: 3.4, a: streamRightT * 0.9, t: streamRightT, glow: 11, main: true});

  // Animated luminous energy particles flowing continuously down the active streams into the funnel!
  const phase = (b.frame / 90) % 1;
  for (let k = 0; k < 3; k++) {
    const u = (phase + k / 3) % 1;
    const edgeFade = Math.sin(u * Math.PI);
    if (streamLeftT > 0.4) {
      const [bx, by] = cubicPt(pL0, pLC1, pLC2, pL1, u);
      drawGlowDot(g, bx, by, 5.2, P.cyan, {a: streamLeftT * edgeFade, glow: 10});
    }
    if (streamMidT > 0.4) {
      const [bx, by] = cubicPt(pM0, pMC1, pMC2, pM1, u);
      drawGlowDot(g, bx, by, 5.5, P.gold, {a: streamMidT * edgeFade, glow: 10});
    }
    if (streamRightT > 0.4) {
      const [bx, by] = cubicPt(pR0, pRC1, pRC2, pR1, u);
      drawGlowDot(g, bx, by, 5.2, P.purple, {a: streamRightT * edgeFade, glow: 10});
    }
  }

  // Clean Bayes Funnel callout placed well clear of the right purple bezier stream!
  bilingualAnchor(g, 'Bayes Funnel', '贝叶斯漏斗', 1420, 535, intro * Math.max(0.4, sigA), {
    size: 24,
    enColor: P.lightCyan,
  });

  // --- BOTTOM OUTPUT: Single Radiant Emerald-Green Logistic Sigmoid Curve (y=612..842) ---
  const outA = intro * Math.max(0.28, sigA);
  const outAx = createAxes2D({
    x0: 665,
    y0: 812,
    x1: 1255,
    y1: 626,
    xRange: [-4.5, 4.5],
    yRange: [0, 1],
  });
  drawAxes2D(g, outAx, {
    a: outA * 0.85,
    yTicks: [0, 0.5, 1],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.1,
    axisColor: P.gloss,
  });
  g.line([outAx.x0, outAx.py(0.5), outAx.x1, outAx.py(0.5)], P.gold, 1.4, outA * 0.45, false, false, true);
  drawCurve2D(g, outAx, x => sigmoid(x * 1.1), {
    color: P.green,
    st: 4.2,
    a: outA,
    t: Math.max(0.35, sigA),
    glow: 16,
    main: true,
  });

  // Left & Right balanced annotations flanking the output Sigmoid (generous clearance from 0.5 tick!)
  bilingualAnchor(g, 'Same Logistic Form', '精准汇入同一逻辑函数', 318, 720, outA, {
    size: 23,
    enColor: P.green,
    zhColor: P.white,
  });
  g.tex(`\\textcolor{${P.green}}{p(y=1 \\mid x) = \\frac{1}{1 + e^{-\\theta^T x}}}`, 1325, 718, 30, 'formula', {
    a: outA,
    align: 'left',
    write: on(b, 'sameSig', 46),
    glow: 8,
  });
  if (robustA > 0.01) {
    bilingualAnchor(g, 'Distribution Agnostic', '不挑底层分布 · 稳健通吃', 1560, 796, robustA, {
      size: 22,
      enColor: P.gold,
    });
  }
}

// ===========================================================================
// SCENE 8 (#38): l05_38_efficiency_vs_robustness_tradeoff (2115f)
// ===========================================================================
function s38_efficiencyVsRobustnessTradeoff(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const leftPlotA = on(b, 'trueGauss', 44);
  const gdaCurveT = on(b, 'gdaEff', 75);
  const asympA = on(b, 'asympOpt', 44);
  const rightPlotA = on(b, 'skewed', 44);
  const poisPreviewA = on(b, 'poisData', 40);
  const misspecT = on(b, 'misspec', 70);
  const logWinsT = on(b, 'logWins', 70);

  // Subtle vertical central divider between the two statistical worlds
  g.line([960, 105, 960, 815], P.axis, 1.4, intro * 0.42, false, false, true);

  // =========================================================================
  // LEFT WORLD (x=135..880): True Data IS Gaussian -> GDA Asymptotically Efficient
  // =========================================================================
  const lVis = intro * Math.max(0.3, leftPlotA);

  // Miniature 3D twin Gaussian bells cleanly hovering above left plot (y=75..230, zero touch on y=272!)
  const camMini = makeCam3D({
    yaw: -0.58 + Math.sin(b.frame * 0.01) * 0.08,
    pitch: 0.42,
    dist: 7.2,
    cx: 505,
    cy: 158,
    scale: 245,
    target: [0, 0, 0.42],
  });
  drawGrid3D(g, camMini, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    z: 0,
    stepX: 1.2,
    stepY: 1.2,
    color: P.blue,
    borderColor: P.cyan,
    a: lVis * 0.25,
    borderAlpha: lVis * 0.55,
    st: 0.8,
  });
  drawSurfaces3D(g, camMini, [
    {
      fn: (x, y) => gauss2DShared(x, y, MU0_2D, 1.3),
      uRange: [-2.3, 2.3],
      vRange: [-2.3, 2.3],
      opts: {nu: 14, nv: 14, color: P.coral, wireColor: P.coral, wireSt: 0.45, a: lVis * 0.65},
    },
    {
      fn: (x, y) => gauss2DShared(x, y, MU1_2D, 1.3),
      uRange: [-2.3, 2.3],
      vRange: [-2.3, 2.3],
      opts: {nu: 14, nv: 14, color: P.cyan, wireColor: P.lightCyan, wireSt: 0.45, a: lVis * 0.65},
    },
  ]);

  bilingualAnchor(g, 'True Data: Gaussian', '真实分布：高斯', 505, 272, lVis, {
    size: 26,
    enColor: P.cyan,
    zhColor: P.white,
  });

  const axL = createAxes2D({
    x0: 175,
    y0: 752,
    x1: 865,
    y1: 332,
    xRange: [1.2, 3.6],
    yRange: [0, 0.42],
  });
  drawAxes2D(g, axL, {
    a: lVis,
    xTicks: [1.3, 2.0, 2.7, 3.3],
    yTicks: [0.1, 0.2, 0.3, 0.4],
    xFmt: v => (v < 1.5 ? '20' : v < 2.3 ? '100' : v < 3.0 ? '500' : '2,000'),
    yFmt: v => `${Math.round(v * 100)}%`,
    gridAlpha: 0.12,
    axisColor: P.gloss,
  });
  safeText(g, 'Test Error', axL.x0 + 12, axL.y1 - 24, 21, 'anchor', {color: P.gloss, a: lVis, align: 'left'});
  g.tex('m', axL.x1 + 28, axL.y0, 24, 'formula', {color: P.white, a: lVis, align: 'left'});

  // Bayes optimal floor line
  g.line([axL.x0, axL.py(0.075), axL.x1, axL.py(0.075)], P.gold, 1.5, lVis * 0.5, false, false, true);

  // Shaded cyan data-efficiency advantage region between Logistic and GDA at small m
  if (asympA > 0.01) {
    const gapPts: Point[] = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const lm = mix(1.3, 2.65, i / steps);
      gapPts.push([axL.px(lm), axL.py(errLogTrueGauss(lm))]);
    }
    for (let i = steps; i >= 0; i--) {
      const lm = mix(1.3, 2.65, i / steps);
      gapPts.push([axL.px(lm), axL.py(errGdaTrueGauss(lm))]);
    }
    g.poly(gapPts, {fill: P.cyan, fill2: P.blue, a: lVis * asympA, fillAlpha: 0.18, st: 0});
  }

  // Curves: Logistic (green) & GDA (cyan — clearly lower error on small m!)
  drawCurve2D(g, axL, errLogTrueGauss, {
    color: P.green,
    st: 3.4,
    a: lVis * 0.92,
    t: gdaCurveT,
    glow: 8,
  });
  drawCurve2D(g, axL, errGdaTrueGauss, {
    color: P.cyan,
    st: 4.0,
    a: lVis,
    t: gdaCurveT,
    glow: 14,
    main: true,
  });

  // Clean curve labels at right ends + small-sample efficiency callout
  if (gdaCurveT > 0.75) {
    const la = ease((gdaCurveT - 0.75) / 0.25);
    safeText(g, 'Logistic', axL.px(3.52), axL.py(errLogTrueGauss(3.52)) - 22, 22, 'anchor', {
      color: P.green,
      a: lVis * la,
      align: 'right',
    });
    safeText(g, 'GDA', axL.px(3.52), axL.py(errGdaTrueGauss(3.52)) + 24, 23, 'anchor', {
      color: P.cyan,
      a: lVis * la,
      align: 'right',
      weight: 700,
    });
  }
  if (asympA > 0.01) {
    bilingualAnchor(g, 'Higher Data Efficiency', '渐近最优 · 更高数据效率', 540, 405, lVis * asympA, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.white,
    });
  }

  // =========================================================================
  // RIGHT WORLD (x=1040..1825): True Data IS Skewed Poisson -> Logistic Robust Winner
  // =========================================================================
  const rVis = intro * Math.max(0.22, rightPlotA);

  // Miniature skewed Poisson histogram above right plot (y=120..232)
  const miniPoisAx = createAxes2D({
    x0: 1270,
    y0: 232,
    x1: 1580,
    y1: 118,
    xRange: [-0.6, 9.6],
    yRange: [0, 0.34],
  });
  g.line([miniPoisAx.x0, miniPoisAx.y0, miniPoisAx.x1, miniPoisAx.y0], P.axis, 1.4, rVis * 0.7);
  for (const k of POISSON_KS) {
    const sx = miniPoisAx.px(k);
    const h0 = (miniPoisAx.y0 - miniPoisAx.py(poissonPMF(k, POISSON_LAM0))) * Math.max(0.35, poisPreviewA);
    const h1 = (miniPoisAx.y0 - miniPoisAx.py(poissonPMF(k, POISSON_LAM1))) * Math.max(0.35, poisPreviewA);
    if (h0 > 1) g.gradRect([sx - 9, miniPoisAx.y0 - h0, 8, h0], P.coral, P.orange, {line: P.coral, st: 0.8, a: rVis * 0.9});
    if (h1 > 1) g.gradRect([sx + 1, miniPoisAx.y0 - h1, 8, h1], P.purple, P.magenta, {line: P.purple, st: 0.8, a: rVis * 0.9});
  }

  bilingualAnchor(g, 'True Data: Skewed Poisson', '真实分布：偏态泊松', 1425, 272, rVis, {
    size: 26,
    enColor: P.coral,
    zhColor: P.white,
  });

  const axR = createAxes2D({
    x0: 1095,
    y0: 752,
    x1: 1785,
    y1: 332,
    xRange: [1.2, 3.6],
    yRange: [0, 0.42],
  });
  drawAxes2D(g, axR, {
    a: rVis,
    xTicks: [1.3, 2.0, 2.7, 3.3],
    yTicks: [0.1, 0.2, 0.3, 0.4],
    xFmt: v => (v < 1.5 ? '20' : v < 2.3 ? '100' : v < 3.0 ? '500' : '2,000'),
    yFmt: v => `${Math.round(v * 100)}%`,
    gridAlpha: 0.12,
    axisColor: P.gloss,
  });
  safeText(g, 'Test Error', axR.x0 + 12, axR.y1 - 24, 21, 'anchor', {color: P.gloss, a: rVis, align: 'left'});
  g.tex('m', axR.x1 + 28, axR.y0, 24, 'formula', {color: P.white, a: rVis, align: 'left'});

  // Misspecified GDA flat coral error plateau (0.245)
  g.line([axR.x0, axR.py(0.245), axR.x1, axR.py(0.245)], P.coral, 1.6, rVis * misspecT * 0.55, false, false, true);

  // GDA curve (coral — stalls permanently on high misspecification floor!)
  drawCurve2D(g, axR, errGdaSkewedPoisson, {
    color: P.coral,
    st: 3.6,
    a: rVis,
    t: misspecT,
    dashed: false,
    glow: 10,
  });

  // Logistic Regression curve (green — overtakes GDA and plunges to low error!)
  drawCurve2D(g, axR, errLogSkewedPoisson, {
    color: P.green,
    st: 4.2,
    a: rVis,
    t: logWinsT,
    glow: 14,
    main: true,
  });

  // Labels placed with generous clearance away from both curves
  if (misspecT > 0.72) {
    const ma = ease((misspecT - 0.72) / 0.28);
    safeText(g, 'GDA (Misspecified)', axR.px(3.52), axR.py(0.245) - 24, 22, 'anchor', {
      color: P.coral,
      a: rVis * ma,
      align: 'right',
      weight: 700,
    });
  }
  if (logWinsT > 0.72) {
    const wa = ease((logWinsT - 0.72) / 0.28);
    safeText(g, 'Logistic (Robust)', axR.px(3.52), axR.py(errLogSkewedPoisson(3.52)) + 26, 23, 'anchor', {
      color: P.green,
      a: rVis * wa,
      align: 'right',
      weight: 700,
    });
    bilingualAnchor(g, 'Robust to Misspecification', '模型稳健 · 大数据胜出', 1365, 695, rVis * wa, {
      size: 21,
      enColor: P.green,
      zhColor: P.white,
    });
  }

  // Bottom horizontal training-size caption strictly above y=868
  bilingualAnchor(g, 'Training Set Size', '训练样本量', 505, 834, lVis, {size: 22, enColor: P.gloss});
  bilingualAnchor(g, 'Training Set Size', '训练样本量', 1425, 834, rVis, {size: 22, enColor: P.gloss});
}

// ===========================================================================
// SCENE 9 (#39): l05_39_small_data_vs_big_data_craft (2276f)
// Sample Efficiency vs Robustness Curve across 50-100 vs 1,000,000 (ImageNet)
// ===========================================================================
function s39_smallDataVsBigDataCraft(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const priorA = on(b, 'priorSrc', 42);
  const dataA = on(b, 'dataSrc', 42);
  const imgA = on(b, 'imagenet', 46);
  const bigA = on(b, 'bigData', 48);
  const logA = on(b, 'logCommon', 56);
  const small50A = on(b, 'small50', 48);
  const edgeA = on(b, 'domainEdge', 46);
  const softA = on(b, 'softmax', 46);

  // --- TOP BAND (y=68..198): Two Fundamental Sources of Knowledge Converging ---
  const topA = intro * Math.max(0.35, priorA);
  bilingualAnchor(g, 'Prior Assumptions', '先验建模假设', 385, 86, intro * priorA, {
    size: 25,
    enColor: P.gold,
    zhColor: P.white,
  });
  bilingualAnchor(g, 'Statistical Data', '训练数据规律', 1535, 86, intro * dataA, {
    size: 25,
    enColor: P.green,
    zhColor: P.white,
  });
  g.bezier([615, 92], [770, 92], [830, 148], [935, 152], P.gold, {
    st: 2.8,
    a: intro * priorA * 0.88,
    t: priorA,
    arrow: true,
    glow: 10,
  });
  g.bezier([1305, 92], [1150, 92], [1090, 148], [985, 152], P.green, {
    st: 2.8,
    a: intro * dataA * 0.88,
    t: dataA,
    arrow: true,
    glow: 10,
  });
  if (Math.max(priorA, dataA) > 0.25) {
    drawGlowDot(g, 960, 152, 8.5, P.white, {a: topA, glow: 12});
    bilingualAnchor(g, 'Two Knowledge Sources', '两大知识来源', 960, 194, intro * Math.min(priorA, dataA), {
      size: 22,
      enColor: P.gloss,
    });
  }

  // --- MAIN STAGE (y=265..645): Logarithmic Sample-Size Efficiency vs Robustness Curve ---
  const ax = createAxes2D({
    x0: 230,
    y0: 626,
    x1: 1690,
    y1: 270,
    xRange: [1.0, 6.2],
    yRange: [0.5, 1.0],
  });

  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [0.6, 0.7, 0.8, 0.9, 1.0],
    xFmt: v =>
      v === 1
        ? '10'
        : v === 2
          ? '100'
          : v === 3
            ? '1,000'
            : v === 4
              ? '10,000'
              : v === 5
                ? '100,000'
                : '1,000,000',
    yFmt: v => `${Math.round(v * 100)}%`,
    gridAlpha: 0.12,
    axisColor: P.gloss,
  });
  safeText(g, 'Accuracy', ax.x0 - 16, ax.y1 - 24, 22, 'anchor', {color: P.gloss, a: intro, align: 'right'});

  // Shaded Small-Data Regime Band (50 - 100 Clinical Records, log10(50)=1.70 to log10(100)=2.00)
  if (small50A > 0.01) {
    const x50 = ax.px(1.7);
    const x100 = ax.px(2.0);
    g.gradRect([x50 - 16, ax.y1 + 6, x100 - x50 + 32, ax.y0 - ax.y1 - 6], P.gold, P.cyan, {
      dir: 'y',
      line: P.gold,
      st: 1.6,
      a: intro * small50A * 0.24,
      glow: 8,
    });
    g.line([x50, ax.y0, x50, ax.y1 + 6], P.gold, 2.0, intro * small50A * 0.8, false, false, true);
    g.line([x100, ax.y0, x100, ax.y1 + 6], P.gold, 2.0, intro * small50A * 0.8, false, false, true);

    // Clear spotlight dot on GDA small-data win
    const gx = ax.px(1.85);
    const gyGda = ax.py(accGdaLogScale(1.85));
    const gyLog = ax.py(accLogLogScale(1.85));
    drawGlowDot(g, gx, gyGda, 8.5, P.cyan, {a: intro * small50A, glow: 14, main: true});
    drawGlowDot(g, gx, gyLog, 6.5, P.green, {a: intro * small50A * 0.85, glow: 8});
    g.line([gx, gyGda + 12, gx, gyLog - 12], P.gold, 2.6, intro * small50A, true, false, false, 8);
    bilingualAnchor(g, '50-100 Clinical Records', '50–100 份医院病历', 575, 240, intro * small50A, {
      size: 21,
      enColor: P.gold,
      zhColor: P.white,
    });
  }

  // Shaded Big-Data Regime Band (1,000,000 ImageNet, log10(1e6)=6.0)
  if (imgA > 0.01) {
    const x1M = ax.px(6.0);
    g.gradRect([x1M - 85, ax.y1 + 6, 130, ax.y0 - ax.y1 - 6], P.green, P.lightCyan, {
      dir: 'y',
      line: P.green,
      st: 1.6,
      a: intro * imgA * 0.22,
      glow: 8,
    });
    drawProbe2D(g, ax, 6.0, accLogLogScale(6.0), {
      a: intro * bigA,
      vProgress: bigA,
      hProgress: 0,
      color: P.green,
      glow: 14,
    });
    bilingualAnchor(g, 'ImageNet · 1,000,000', '百万级大数据场景', 1495, 240, intro * imgA, {
      size: 21,
      enColor: P.green,
      zhColor: P.white,
    });
  }

  // Draw the two iconic continuous curves across the full log10(m) axis
  const curveT = Math.max(0.28, Math.max(bigA, logA));
  drawCurve2D(g, ax, accGdaLogScale, {
    color: P.cyan,
    st: 4.0,
    a: intro,
    t: curveT,
    glow: 12,
    main: true,
  });
  drawCurve2D(g, ax, accLogLogScale, {
    color: P.green,
    st: 4.0,
    a: intro,
    t: curveT,
    glow: 12,
    main: true,
  });

  // Crisp inline curve identifiers positioned cleanly in open space (zero band or curve overlap!)
  if (curveT > 0.5) {
    const ca = ease((curveT - 0.5) / 0.4);
    safeText(g, 'GDA (Strong Assumptions)', ax.px(4.35), ax.py(accGdaLogScale(4.35)) + 36, 22, 'anchor', {
      color: P.cyan,
      a: intro * ca,
      weight: 700,
    });
    safeText(g, 'Logistic (Weak Assumptions)', ax.px(4.1), ax.py(accLogLogScale(4.1)) - 30, 22, 'anchor', {
      color: P.green,
      a: intro * ca,
      weight: 700,
    });
  }

  // --- LOWER PROPORTIONAL KNOWLEDGE BARS (y=696..765) ---
  // Left bar under 50-100: Assumptions dominate (72% Gold + 28% Green)
  if (edgeA > 0.01) {
    const bx = 290;
    const bw = 390;
    const by = 708;
    g.gradRect([bx, by, bw * 0.72 * edgeA, 24], P.gold, P.orange, {line: P.gold, st: 1.2, a: intro * edgeA, glow: 8});
    g.gradRect([bx + bw * 0.72 * edgeA, by, bw * 0.28 * edgeA, 24], P.green, P.lightCyan, {
      line: P.green,
      st: 1.2,
      a: intro * edgeA,
      glow: 6,
    });
    bilingualAnchor(g, 'Domain Knowledge Edge', '领域假设主导优势', bx + bw * 0.5, 760, intro * edgeA, {
      size: 21,
      enColor: P.gold,
    });
  }

  // Right bar under 1,000,000: Massive Data dominates (15% Gold + 85% Green)
  if (logA > 0.01) {
    const bx = 1240;
    const bw = 390;
    const by = 708;
    g.gradRect([bx, by, bw * 0.15 * logA, 24], P.gold, P.orange, {line: P.gold, st: 1.2, a: intro * logA, glow: 6});
    g.gradRect([bx + bw * 0.15 * logA, by, bw * 0.85 * logA, 24], P.green, P.lightCyan, {
      line: P.green,
      st: 1.2,
      a: intro * logA,
      glow: 8,
    });
    bilingualAnchor(g, 'Data Volume Dominates', '海量数据主导胜出', bx + bw * 0.5, 760, intro * logA, {
      size: 21,
      enColor: P.green,
    });
  }

  // Bottom-center multi-class GDA <-> Softmax footnote strictly above y=868
  if (softA > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\text{Multi-Class GDA}} \\;\\longleftrightarrow\\; \\textcolor{${P.green}}{\\text{Softmax Regression}}`,
      960,
      834,
      27,
      'formula',
      {a: intro * softA, write: on(b, 'softmax', 42), glow: 6},
    );
  }
}

// ===========================================================================
// SCENE 10 (#40): l05_40_computational_speed_bridge (1934f)
// Landing AI 1-Pass Closed-Form Speed -> Continuous R^n to Discrete {0,1}^{|V|} Naive Bayes
// ===========================================================================
function s40_computationalSpeedBridge(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);
  const fastA = on(b, 'fastSpeed', 42);
  const landA = on(b, 'landingAi', 44);
  const iterT = on(b, 'manyModels', 95);
  const onePassT = on(b, 'onePass', 64);
  const meanCovA = on(b, 'meanCov', 44);
  const doneA = on(b, 'doneFit', 36);
  const contA = on(b, 'continuous', 46);
  const discT = on(b, 'discrete', 56);
  const nbA = on(b, 'naiveBayes', 48);

  // Smoothly glide & compact left speed tracks from full-center stage (280..1600) to left split (125..855) as right bridge enters!
  const splitT = on(b, 'continuous', 64);
  const leftDim = mix(1.0, 0.3, splitT);

  // =========================================================================
  // LEFT STAGE: Engineering Speed Race (Full center -> left half on continuous@1428)
  // =========================================================================
  const lx0 = mix(290, 125, splitT);
  const barW = mix(1240, 725, splitT);

  // Track 1: Logistic Regression (Iterative Gradient / Newton Loops)
  const tr1Y = 232;
  bilingualAnchor(g, 'Logistic Regression', '迭代优化求解', lx0 + barW * 0.5, tr1Y - 46, intro * leftDim, {
    size: 25,
    enColor: P.green,
  });
  g.rect([lx0, tr1Y, barW, 44], P.axis, 1.8, intro * leftDim * 0.7);
  // Slow multi-step iterative bar progress (continuous float, zero snap!)
  const iterProg = clamp(0.12 + 0.68 * iterT);
  g.gradRect([lx0 + 2, tr1Y + 2, (barW - 4) * iterProg, 40], P.green, P.blue, {
    line: P.green,
    st: 1.2,
    a: intro * leftDim * 0.78,
    glow: 6,
  });
  // Rotating iteration ring indicator on right of Track 1
  const spinAng = (b.frame / 60) * 3.8;
  const loopCx = lx0 + barW + 46;
  const loopCy = tr1Y + 22;
  drawRing(g, loopCx, loopCy, 18, P.green, {st: 2.2, a: intro * leftDim * 0.7, glow: 6});
  drawGlowDot(g, loopCx + Math.cos(spinAng) * 18, loopCy + Math.sin(spinAng) * 18, 4.5, P.yellow, {
    a: intro * leftDim,
    glow: 8,
  });

  // Track 2: GDA Closed-Form Single Pass (Blazing 1-Pass Fill!)
  const tr2Y = 408;
  bilingualAnchor(g, 'GDA · Fast Closed-Form Fit', '单趟闭式极速求解', lx0 + barW * 0.5, tr2Y - 46, intro * leftDim * Math.max(0.4, fastA), {
    size: 26,
    enColor: P.cyan,
    zhColor: P.white,
  });
  g.rect([lx0, tr2Y, barW, 48], P.cyan, 2.0, intro * leftDim * 0.85);
  if (onePassT > 0.01) {
    g.gradRect([lx0 + 2, tr2Y + 2, (barW - 4) * onePassT, 44], P.cyan, P.gold, {
      line: P.gold,
      st: 1.6,
      a: intro * leftDim,
      glow: 14,
      main: true,
    });
  }
  if (doneA > 0.01) {
    safeText(g, '1 Pass', lx0 + barW + 56, tr2Y + 24, 24, 'number', {
      color: P.gold,
      a: intro * leftDim * doneA,
      weight: 700,
    });
  }

  // Closed-form sufficient statistics formula under Track 2
  if (meanCovA > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\phi},\\;\\textcolor{${P.coral}}{\\mu_0},\\;\\textcolor{${P.cyan}}{\\mu_1},\\;\\textcolor{${P.gold}}{\\Sigma} \\;\\longrightarrow\\; \\text{0 Iterations}`,
      lx0 + barW * 0.5,
      522,
      29,
      'formula',
      {a: intro * leftDim * meanCovA, write: on(b, 'meanCov', 44), glow: 6},
    );
  }

  // Landing AI rapid parallel model fleet bars (visualizing fitting massive batches of models)
  if (landA > 0.01) {
    bilingualAnchor(g, 'Landing AI · Massive Parallel Fits', '海量模型极速拟合', lx0 + barW * 0.5, 622, intro * leftDim * landA, {
      size: 23,
      enColor: P.gold,
    });
    const fleetN = 12;
    const cellW = (barW - (fleetN - 1) * 10) / fleetN;
    for (let i = 0; i < fleetN; i++) {
      const u = ease(clamp((onePassT * 1.35 - i * 0.045) / 0.3));
      const bx = lx0 + i * (cellW + 10);
      const bh = 68 * Math.max(0.12, u);
      g.gradRect([bx, 738 - bh, cellW, bh], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 1.2,
        a: intro * leftDim * landA * (0.35 + 0.65 * u),
        glow: u > 0.85 ? 8 : 0,
      });
    }
  }

  // Subtle vertical divider between Left Engineering Speed & Right Continuous->Discrete Bridge
  if (contA > 0.01) {
    g.line([985, 115, 985, 815], P.axis, 1.4, intro * contA * 0.55, false, false, true);
  }

  // =========================================================================
  // RIGHT STAGE (x=1030..1855): Continuous R^n -> Discrete {0, 1}^{|V|} Email Vector
  // =========================================================================
  if (contA > 0.01) {
    const rCx = 1445;

    // Top: Continuous real-valued feature vector x in R^n (GDA's domain)
    g.tex(`\\text{GDA}: \\quad \\textcolor{${P.cyan}}{x \\in \\mathbb{R}^n}`, rCx, 134, 30, 'formula', {
      a: intro * contA,
    });

    // Real continuous number vector with crisp brackets + floating-point numbers
    const vecY = 228;
    const vecSpan = 560;
    const vecX0 = rCx - vecSpan * 0.5;
    drawBracket(g, vecX0, vecY - 34, vecY + 34, 'left', {color: P.cyan, st: 2.8, a: intro * contA, glow: 6});
    drawBracket(g, vecX0 + vecSpan, vecY - 34, vecY + 34, 'right', {color: P.cyan, st: 2.8, a: intro * contA, glow: 6});
    for (let i = 0; i < CONTINUOUS_SAMPLE_VEC.length; i++) {
      const vx = mix(vecX0 + 62, vecX0 + vecSpan - 62, i / (CONTINUOUS_SAMPLE_VEC.length - 1));
      g.text(CONTINUOUS_SAMPLE_VEC[i].toFixed(2), vx, vecY, 26, 'number', {
        color: P.lightCyan,
        a: intro * contA,
      });
    }

    // Smooth continuous waveform accent beneath R^n vector
    const waveAx = createAxes2D({
      x0: rCx - 240,
      y0: 318,
      x1: rCx + 240,
      y1: 274,
      xRange: [0, 6.28],
      yRange: [-1.2, 1.2],
    });
    drawCurve2D(g, waveAx, t => Math.sin(t * 1.4) * 0.8 + Math.cos(t * 2.3) * 0.35, {
      color: P.cyan,
      st: 2.4,
      a: intro * contA * 0.85,
      glow: 8,
    });

    // Center Zoom Ribbon transforming Continuous -> Discrete (generous width around bilingual label!)
    if (discT > 0.01) {
      g.zoomRibbon([rCx - 255, rCx + 255, 336], [rCx - 335, rCx + 335, 434], P.cyan, {
        fill2: P.purple,
        line: P.purple,
        st: 2.0,
        a: intro * discT,
        fillAlpha: 0.24,
        t: discT,
        glow: 10,
      });
      bilingualAnchor(g, 'Continuous to Discrete', '连续特征转离散词元', rCx, 385, intro * discT, {
        size: 21,
        enColor: P.white,
        zhColor: P.lightCyan,
      });

      // Bottom: Real Email Vocabulary Binary Vector x in {0, 1}^{|V|} (Zero placeholder lines!)
      g.tex(`\\textcolor{${P.purple}}{x \\in \\{0,\\, 1\\}^{|V|}}`, rCx, 482, 32, 'formula', {
        a: intro * discT,
        write: on(b, 'discrete', 44),
        glow: 8,
      });

      // 8 crisp email vocabulary token cells in 2 balanced columns (4 rows x 2 cols)
      const colXs = [1085, 1475];
      const rowY0 = 542;
      const rowStep = 56;
      for (let i = 0; i < EMAIL_VOCAB_TOKENS.length; i++) {
        const tok = EMAIL_VOCAB_TOKENS[i];
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const cx = colXs[col];
        const cy = rowY0 + row * rowStep;
        const u = ease(clamp((discT * 1.35 - i * 0.06) / 0.35));
        if (u <= 0.01) continue;

        // Real token word (mono font)
        g.text(tok.word, cx, cy, 23, 'sample', {
          color: tok.bit === 1 ? P.white : P.gloss,
          a: intro * u * (tok.bit === 1 ? 0.96 : 0.62),
          align: 'left',
          font: 'mono',
        });

        // Glowing binary indicator cell (1 = luminous purple gradRect, 0 = crisp hollow outline)
        const bx = cx + 195;
        if (tok.bit === 1) {
          g.gradRect([bx, cy - 18, 52, 36], P.purple, P.magenta, {
            line: P.purple,
            st: 1.5,
            a: intro * u,
            glow: 10,
          });
          g.text('1', bx + 26, cy, 24, 'number', {color: P.white, a: intro * u, weight: 700});
        } else {
          g.rect([bx, cy - 18, 52, 36], P.axis, 1.6, intro * u * 0.72);
          g.text('0', bx + 26, cy, 24, 'number', {color: P.axis, a: intro * u * 0.85});
        }
      }
    }

    // Floating Naive Bayes arrival anchor strictly above y=868 (ZERO "Act 5" or "Next:"!)
    if (nbA > 0.01) {
      bilingualAnchor(g, 'Naive Bayes', '朴素贝叶斯 · 文本生成模型', rCx, 824, intro * nbA, {
        size: 27,
        enColor: P.purple,
        zhColor: P.white,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Act 4 Scene Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l05_31_plotting_posterior_setup: s31_plottingPosteriorSetup,
  l05_32_sweeping_left_mid_right: s32_sweepingLeftMidRight,
  l05_33_twin_bells_intersection_3d: s33_twinBellsIntersection3D,
  l05_34_posterior_shape_question: s34_posteriorShapeQuestion,
  l05_35_exact_sigmoid_proof_sketch: s35_exactSigmoidProofSketch,
  l05_36_one_way_implication_logic: s36_oneWayImplicationLogic,
  l05_37_poisson_and_exp_family_funnel: s37_poissonAndExpFamilyFunnel,
  l05_38_efficiency_vs_robustness_tradeoff: s38_efficiencyVsRobustnessTradeoff,
  l05_39_small_data_vs_big_data_craft: s39_smallDataVsBigDataCraft,
  l05_40_computational_speed_bridge: s40_computationalSpeedBridge,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
