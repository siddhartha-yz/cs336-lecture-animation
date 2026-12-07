// Stanford CS229 Lecture 5 · Act 3 (Scenes 21–30) — True 3Blue1Brown v4 Pure-English Standard:
// Gaussian Discriminant Analysis (GDA) Model, Joint Log-Likelihood, Closed-Form MLEs
// (Indicator Function phi, Means mu_0 & mu_1, Pooled Shared Sigma), Intuition vs Calculus Proof,
// 300gsm Archival Cotton-Paper Plate #2 (#27), GDA vs Logistic Regression Same-Dataset Race (#28),
// Flagship 3D Twin Gaussian Bells: Shared Sigma Linear Seam (#29) vs Separate Sigmas Quadratic Curve (#30).
// 100% VISUAL_CONSTITUTION_v4 compliant: 0 CJK on screen, 0 bottom banners, 0 idle jitter, 16+1 palette + PAPER_INK.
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
import {measureTex} from '../../tex';
import {PAPER_INK} from '../../paper-texture';
import {
  SAFE,
  createAxes2D,
  drawAxes2D,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  BELL_MU0,
  BELL_MU1,
  BELL_SIGMA0_SEP,
  BELL_SIGMA1_SEP,
  BELL_SIGMA_SHARED,
  GDA_FIT,
  LR_TRAJECTORY,
  SCAN_ORDER,
  TUMOR_DATA,
  bivarGaussianPdf,
  clipLineToBox,
  eigen2Symmetric,
  ellipsePoints2D,
  mixMat2,
  sampleLrBoundary,
  traceDecisionBoundary2D,
  type LinearBoundary,
  type Mat2,
  type Vec2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Primitives (100% 16+1 palette, zero banned constructs)
// ---------------------------------------------------------------------------

/** Draw a 2D covariance contour ellipse on an Axes2D coordinate stage. */
function drawEllipse2D(
  g: Stage,
  ax: Axes2D,
  mu: Vec2,
  sigma: Mat2,
  radius: number,
  color: string,
  {
    st = 2.4,
    a = 1,
    glow = 6,
    dashed = false,
    fill,
    fillAlpha = 0,
    main = false,
    segs = 64,
  }: {
    st?: number;
    a?: number;
    glow?: number;
    dashed?: boolean;
    fill?: string;
    fillAlpha?: number;
    main?: boolean;
    segs?: number;
  } = {},
): void {
  if (a <= 0 || radius <= 0.01) return;
  const pts = ellipsePoints2D(mu, sigma, radius, segs).map(
    ([x, y]): Point => [ax.px(x), Math.max(SAFE.top, Math.min(SAFE.bottom, ax.py(y)))],
  );
  if (fill && fillAlpha > 0) {
    g.poly(pts, {fill, a, fillAlpha, main: false});
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Draw a clipped linear decision boundary inside an Axes2D box with smooth progress sweep t in [0..1]. */
function drawLinearBoundary2D(
  g: Stage,
  ax: Axes2D,
  line: LinearBoundary,
  color: string,
  {
    st = 3.4,
    a = 1,
    t = 1,
    glow = 10,
    dashed = false,
    main = true,
  }: {
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): readonly [Point, Point] | null {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return null;
  const seg = clipLineToBox(line, ax.xRange, ax.yRange);
  if (!seg) return null;
  const p0: Point = [ax.px(seg[0][0]), ax.py(seg[0][1])];
  const p1: Point = [ax.px(seg[1][0]), ax.py(seg[1][1])];
  const mid: Point = [mix(p0[0], p1[0], 0.5), mix(p0[1], p1[1], 0.5)];
  const q0: Point = [mix(mid[0], p0[0], u), mix(mid[1], p0[1], u)];
  const q1: Point = [mix(mid[0], p1[0], u), mix(mid[1], p1[1], u)];
  g.line([q0[0], q0[1], q1[0], q1[1]], color, st, a, false, main, dashed, glow);
  return [p0, p1];
}

/** Paint the shared 16-sample 2D clinical tumor scatter on an Axes2D plot. */
function drawTumorScatter(
  g: Stage,
  ax: Axes2D,
  {
    a0 = 1,
    a1 = 1,
    radius = 8.5,
    glow = 8,
    main = false,
  }: {a0?: number; a1?: number; radius?: number; glow?: number; main?: boolean} = {},
): void {
  for (const pt of TUMOR_DATA) {
    const sx = ax.px(pt.x[0]);
    const sy = ax.py(pt.x[1]);
    if (pt.y === 0) {
      if (a0 > 0) {
        drawRing(g, sx, sy, radius, P.coral, {st: 2.8, a: a0, glow: glow * 0.75, main});
        g.dot(sx, sy, radius * 0.36, P.coral, a0 * 0.55, false, 0);
      }
    } else {
      if (a1 > 0) {
        drawGlowDot(g, sx, sy, radius, P.cyan, {a: a1, glow, coreRatio: 0.34, main});
      }
    }
  }
}

/** Draw twin 3D bivariate Gaussian bells with unified painter sorting, floor contours, and peak drop pins. */
function drawTwinBells3D(
  g: Stage,
  cam: Cam3D,
  {
    mu0,
    mu1,
    s0,
    s1,
    zScale = 5.6,
    h0 = 1,
    h1 = 1,
    bell0A = 0.78,
    bell1A = 0.78,
    gridA = 0.30,
    contourA = 0.78,
    nu = 22,
    nv = 20,
    xRange = [-2.55, 2.55] as const,
    yRange = [-2.05, 2.05] as const,
    yMaxScreen = 845,
  }: {
    mu0: Vec2;
    mu1: Vec2;
    s0: Mat2;
    s1: Mat2;
    zScale?: number;
    h0?: number;
    h1?: number;
    bell0A?: number;
    bell1A?: number;
    gridA?: number;
    contourA?: number;
    nu?: number;
    nv?: number;
    xRange?: readonly [number, number];
    yRange?: readonly [number, number];
    yMaxScreen?: number;
  },
): void {
  drawGrid3D(g, cam, {
    xRange,
    yRange,
    z: 0,
    stepX: (xRange[1] - xRange[0]) / 8,
    stepY: (yRange[1] - yRange[0]) / 6,
    color: P.blue,
    borderColor: P.cyan,
    a: gridA,
    borderAlpha: gridA * 1.9,
    st: 1.15,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange,
    yRange,
    zRange: [0, 2.15],
    origin: [xRange[0], yRange[0], 0],
    ticks: 4,
    color: P.gloss,
    a: Math.min(1, gridA * 2.5),
    st: 1.9,
    main: true,
  });

  // Floor Gaussian covariance contours (z = 0.015)
  if (contourA > 0) {
    for (const r of [1.0, 1.7]) {
      if (h0 > 0.02) {
        const c0 = ellipsePoints2D(mu0, s0, r, 56)
          .filter(([x, y]) => x >= xRange[0] && x <= xRange[1] && y >= yRange[0] && y <= yRange[1])
          .map(([x, y]): Vec3 => [x, y, 0.015]);
        drawCurve3D(g, cam, c0, P.coral, {
          st: r === 1 ? 2.2 : 1.4,
          a: contourA * h0 * (r === 1 ? 0.92 : 0.45),
          glow: r === 1 ? 6 : 0,
        });
      }
      if (h1 > 0.02) {
        const c1 = ellipsePoints2D(mu1, s1, r, 56)
          .filter(([x, y]) => x >= xRange[0] && x <= xRange[1] && y >= yRange[0] && y <= yRange[1])
          .map(([x, y]): Vec3 => [x, y, 0.015]);
        drawCurve3D(g, cam, c1, P.cyan, {
          st: r === 1 ? 2.2 : 1.4,
          a: contourA * h1 * (r === 1 ? 0.92 : 0.45),
          glow: r === 1 ? 6 : 0,
        });
      }
    }
  }

  // Unified painter-sorted twin 3D Gaussian bells
  const surfaces: Surface3DSpec[] = [];
  if (h0 > 0.01 && bell0A > 0.01) {
    const peak0 = bivarGaussianPdf(mu0[0], mu0[1], mu0, s0);
    surfaces.push({
      fn: (x, y) => h0 * zScale * bivarGaussianPdf(x, y, mu0, s0),
      uRange: [Math.max(xRange[0], mu0[0] - 2.35), Math.min(xRange[1], mu0[0] + 2.35)],
      vRange: [Math.max(yRange[0], mu0[1] - 2.15), Math.min(yRange[1], mu0[1] + 2.15)],
      opts: {
        nu,
        nv,
        color: P.coral,
        color2: P.orange,
        wireColor: P.coral,
        wireSt: 0.72,
        a: bell0A,
        shadeStrength: 0.50,
        yMaxScreen,
        opacityFn: (_u, _v, z, shade) => {
          const normH = clamp(z / Math.max(0.05, h0 * zScale * peak0));
          return normH < 0.03 ? 0 : bell0A * shade * (0.28 + 0.72 * Math.pow(normH, 0.42));
        },
        main: true,
      },
    });
  }
  if (h1 > 0.01 && bell1A > 0.01) {
    const peak1 = bivarGaussianPdf(mu1[0], mu1[1], mu1, s1);
    surfaces.push({
      fn: (x, y) => h1 * zScale * bivarGaussianPdf(x, y, mu1, s1),
      uRange: [Math.max(xRange[0], mu1[0] - 2.55), Math.min(xRange[1], mu1[0] + 2.55)],
      vRange: [Math.max(yRange[0], mu1[1] - 2.30), Math.min(yRange[1], mu1[1] + 2.30)],
      opts: {
        nu,
        nv,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.72,
        a: bell1A,
        shadeStrength: 0.50,
        yMaxScreen,
        opacityFn: (_u, _v, z, shade) => {
          const normH = clamp(z / Math.max(0.05, h1 * zScale * peak1));
          return normH < 0.03 ? 0 : bell1A * shade * (0.28 + 0.72 * Math.pow(normH, 0.42));
        },
        main: true,
      },
    });
  }

  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Mean centroids projected on z=0 floor + peak drop pins
  if (h0 > 0.05) {
    const base0 = cam.project([mu0[0], mu0[1], 0]);
    const top0 = cam.project([mu0[0], mu0[1], h0 * zScale * bivarGaussianPdf(mu0[0], mu0[1], mu0, s0)]);
    if (base0.visible && top0.visible) {
      g.line([base0.x, base0.y, top0.x, top0.y], P.coral, 1.8, h0 * 0.62, false, false, true);
      drawGlowDot(g, base0.x, base0.y, 6.2, P.coral, {a: h0, glow: 9});
    }
  }
  if (h1 > 0.05) {
    const base1 = cam.project([mu1[0], mu1[1], 0]);
    const top1 = cam.project([mu1[0], mu1[1], h1 * zScale * bivarGaussianPdf(mu1[0], mu1[1], mu1, s1)]);
    if (base1.visible && top1.visible) {
      g.line([base1.x, base1.y, top1.x, top1.y], P.cyan, 1.8, h1 * 0.62, false, false, true);
      drawGlowDot(g, base1.x, base1.y, 6.2, P.cyan, {a: h1, glow: 9});
    }
  }
}

// ===========================================================================
// SCENE 21 (A3S01): l05_21_gda_model_equations
// Cinema 3D Stage #2 Opens: Twin Shared-Sigma Bells + 3-Line GDA Model
// ===========================================================================
function paintS21(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tBern = on(b, 'bern', 46);
  const tPmf = on(b, 'pmf', 46);
  const tC0 = on(b, 'class0', 48);
  const tC1 = on(b, 'class1', 48);
  const tShared = on(b, 'sharedSigma', 44);
  const tFour = on(b, 'fourParams', 46);

  // Deterministic eased 3D camera glide settling completely before stableFrames (1854 & 2868)
  const glide1 = onAt(b, 1302, 420);
  const glide2 = onAt(b, 1926, 480);
  const camYaw = mix(-0.32, -0.26, glide1) + mix(0, 0.05, glide2);
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: 0.37,
    dist: 7.45,
    cx: 516,
    cy: 486,
    scale: 940,
    target: [0, 0, 0.48],
  });

  // Left 3D Stage: congruent coral mu_0 and cyan mu_1 Gaussian bells lifting at exact voice cues
  const h0 = on(b, 'class0', 84);
  const h1 = on(b, 'class1', 84);
  drawTwinBells3D(g, cam, {
    mu0: BELL_MU0,
    mu1: BELL_MU1,
    s0: BELL_SIGMA_SHARED,
    s1: BELL_SIGMA_SHARED,
    zScale: 5.7,
    h0: Math.max(0.08 * intro, h0),
    h1: Math.max(0.08 * intro, h1),
    bell0A: mix(0.20, 0.80, h0) * intro,
    bell1A: mix(0.20, 0.80, h1) * intro,
    gridA: 0.32 * intro,
    contourA: 0.82 * intro,
    nu: 22,
    nv: 20,
  });

  // Floating 3D distribution tags above each peak
  const top0 = cam.project([BELL_MU0[0], BELL_MU0[1], 1.82]);
  const top1 = cam.project([BELL_MU1[0], BELL_MU1[1], 1.82]);
  if (top0.visible && tC0 > 0) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\, \\textcolor{${P.gold}}{\\Sigma})`, top0.x - 24, Math.max(88, top0.y - 26), 28, 'formula', {
      a: tC0,
      color: P.white,
    });
  }
  if (top1.visible && tC1 > 0) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\, \\textcolor{${P.gold}}{\\Sigma})`, top1.x + 24, Math.max(88, top1.y - 26), 28, 'formula', {
      a: tC1,
      color: P.white,
    });
  }

  // Whisper-thin vertical divider separating 3D stage and algebraic equations
  g.line([1018, 108, 1018, 796], P.axis, 1.2, intro * 0.30, false, false);

  // Right Algebraic Stage: Three-line GDA generative model
  const rx = 1072;

  // Equation 1: Bernoulli prior + PMF + luminous prior proportion bar
  g.tex(`y \\sim \\operatorname{Bernoulli}(\\textcolor{${P.gold}}{\\phi})`, rx, 166, 40, 'formula', {
    align: 'left',
    a: tBern,
    write: tBern,
  });
  g.tex(
    `p(y) = \\textcolor{${P.gold}}{\\phi}^{y}\\,(1 - \\textcolor{${P.gold}}{\\phi})^{1 - y}`,
    rx + 26,
    242,
    31,
    'formula',
    {
      align: 'left',
      a: tPmf * 0.94,
      write: tPmf,
    },
  );

  // Compact luminous prior bar (1 - phi coral vs phi cyan)
  const barX = rx + 26;
  const barY = 296;
  const barW = 550;
  const barH = 24;
  const phiW = barW * GDA_FIT.phi;
  if (tPmf > 0) {
    g.gradRect([barX, barY, barW - phiW - 3, barH], P.coral, P.orange, {
      a: tPmf * 0.86,
      line: P.coral,
      st: 1.2,
      main: true,
    });
    g.gradRect([barX + barW - phiW + 3, barY, phiW - 3, barH], P.blue, P.cyan, {
      a: tPmf * 0.86,
      line: P.cyan,
      st: 1.2,
      glow: 8,
      main: true,
    });
    g.tex(`1 - \\phi`, barX + (barW - phiW) * 0.5, barY + 46, 23, 'formula', {
      color: P.coral,
      a: tPmf * 0.92,
    });
    g.tex(`\\phi`, barX + barW - phiW * 0.5, barY + 46, 23, 'formula', {
      color: P.cyan,
      a: tPmf * 0.92,
    });
  }

  // Equation 2: Class-0 multivariate Gaussian
  g.tex(
    `x \\mid y = 0 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.coral}}{\\mu_0},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
    rx,
    448,
    40,
    'formula',
    {
      align: 'left',
      a: tC0,
      write: tC0,
    },
  );

  // Equation 3: Class-1 multivariate Gaussian
  g.tex(
    `x \\mid y = 1 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{\\mu_1},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
    rx,
    562,
    40,
    'formula',
    {
      align: 'left',
      a: tC1,
      write: tC1,
    },
  );

  // Golden shared-Sigma bracket connecting Equation 2 & Equation 3
  if (tShared > 0) {
    const bx = 1624;
    drawBracket(g, bx, 430, 580, 'right', {
      color: P.gold,
      st: 3.0,
      a: tShared,
      hook: 18,
      glow: 10,
      main: true,
    });
    g.line([bx + 2, 505, bx + 42, 505], P.gold, 2.4, tShared, false, false, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\text{Shared } \\Sigma}`, bx + 54, 505, 28, 'formula', {
      align: 'left',
      a: tShared,
      glow: 6,
    });
  }

  // Four-parameter set summary below hairline
  if (tFour > 0) {
    g.line([rx, 650, 1796, 650], P.axis, 1.2, tFour * 0.45);
    g.tex(
      `\\Theta = \\left(\\textcolor{${P.gold}}{\\phi},\\; \\textcolor{${P.coral}}{\\mu_0},\\; \\textcolor{${P.cyan}}{\\mu_1},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
      rx + 324,
      726,
      38,
      'formula',
      {
        a: tFour,
        write: tFour,
        glow: 8 * tFour,
      },
    );
  }
}

// ===========================================================================
// SCENE 22 (A3S02): l05_22_joint_log_likelihood
// Joint Log-Likelihood Factorization & 3-Stage Zero-Iteration Calculus Flow
// ===========================================================================
function paintS22(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSamples = on(b, 'samples', 40);
  const tJoint = on(b, 'joint', 48);
  const tProd = on(b, 'prod', 44);
  const tExpand = on(b, 'expand', 48);
  const tLogStep = on(b, 'logStep', 36);
  const tDeriv = on(b, 'deriv', 42);
  const tClosed = on(b, 'closed', 42);

  // Subtle architectural accent rule framing the upper equation theater
  g.line([210, 224, 1710, 224], P.purple, 1.4, intro * 0.34, false, true);

  // Row 1: Unified Joint Log-Likelihood equation
  g.tex(
    `\\ell\\!\\left(\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma}\\right) = \\log \\prod_{i=1}^{m} p\\!\\left(\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.gold}}{y^{(i)}};\\, \\phi, \\mu_0, \\mu_1, \\Sigma\\right)`,
    960,
    158,
    40,
    'formula',
    {
      a: tJoint,
      write: tJoint,
      glow: 6 * tProd,
    },
  );

  // Row 2: Factored generative form p(x|y) p(y)
  g.tex(
    `= \\log \\prod_{i=1}^{m} \\textcolor{${P.purple}}{p\\!\\left(x^{(i)} \\mid y^{(i)};\\, \\mu_0, \\mu_1, \\Sigma\\right)}\\,\\textcolor{${P.gold}}{p\\!\\left(y^{(i)};\\, \\phi\\right)}`,
    960,
    308,
    40,
    'formula',
    {
      a: tExpand,
      write: tExpand,
      glow: 6 * tExpand,
    },
  );

  // Sparse factor underlines below Row 2 (surgically aligned to Gaussian vs Bernoulli factors)
  if (tExpand > 0) {
    g.line([748, 368, 1172, 368], P.purple, 2.6, tExpand * 0.85, false, false, false, 6);
    safeText(g, 'Class-Conditional Gaussian', 960, 398, 21, 'gloss', {color: P.purple, a: tExpand * 0.92});
    g.line([1192, 368, 1344, 368], P.gold, 2.6, tExpand * 0.85, false, false, false, 6);
    safeText(g, 'Bernoulli Prior', 1268, 398, 21, 'gloss', {color: P.gold, a: tExpand * 0.92});
  }

  // Middle Training Set (x^(i), y^(i)) luminous sample ribbon (y = 492)
  const ribY = 500;
  const ribLeft = 176;
  const ribRight = 1744;
  const nShow = 12;
  const stepX = (ribRight - ribLeft) / (nShow - 1);
  g.line([ribLeft - 24, ribY, ribRight + 24, ribY], P.axis, 1.5, intro * 0.45, false, true);
  for (let i = 0; i < nShow; i++) {
    const pt = SCAN_ORDER[i];
    const cx = ribLeft + i * stepX;
    const isPos = pt.y === 1;
    const col = isPos ? P.cyan : P.coral;
    const itemA = onAt(b, 40 + i * 12, 30) * Math.max(intro * 0.55, tSamples);
    if (itemA <= 0) continue;
    const barH = 18 + pt.x[0] * 7.2;
    g.gradRect([cx - 11, ribY - barH - 6, 22, barH], col, isPos ? P.blue : P.orange, {
      dir: 'y',
      a: itemA * mix(0.58, 0.94, tProd),
      line: col,
      st: 1.2,
      glow: tProd > 0.2 ? 6 * tProd : 0,
      main: true,
    });
    drawGlowDot(g, cx, ribY + 18, 6.4, col, {a: itemA, glow: 7});
    g.tex(`(${pt.x[0].toFixed(1)},\\,${pt.y})`, cx, ribY + 48, 20, 'number', {
      color: P.gloss,
      a: itemA * 0.86,
    });
  }

  // Lower 3-Stage Calculus Pipeline (y = 706, open borderless vector geometry)
  const pipeY = 710;
  const stageA = Math.max(intro * 0.45, tJoint * 0.72, tLogStep);
  const c1x = 344;
  const c2x = 960;
  const c3x = 1572;

  // Stage 1: Log converts product to sum
  const s1Active = mix(0.45, 1, tLogStep);
  g.gradRect([c1x - 184, pipeY - 62, 368, 6], P.blue, P.cyan, {
    a: stageA * s1Active,
    line: P.cyan,
    st: 1,
    glow: 8 * tLogStep,
    main: true,
  });
  g.tex(`\\log\\prod_{i=1}^{m} \\;\\longrightarrow\\; \\sum_{i=1}^{m}\\log`, c1x, pipeY - 12, 31, 'formula', {
    color: P.cyan,
    a: stageA * s1Active,
  });
  safeText(g, 'Log-Sum', c1x, pipeY + 46, 22, 'gloss', {
    color: P.gloss,
    a: stageA * s1Active,
  });

  // Bezier connector 1 -> 2
  g.bezier([c1x + 198, pipeY - 10], [c1x + 260, pipeY - 34], [c2x - 270, pipeY - 34], [c2x - 210, pipeY - 10], P.gold, {
    st: 2.8,
    a: stageA * mix(0.42, 1, tDeriv),
    t: mix(0.35, 1, tDeriv),
    arrow: true,
    glow: 8 * tDeriv,
    main: true,
  });

  // Stage 2: Set partial gradients to 0
  const s2Active = mix(0.40, 1, tDeriv);
  g.gradRect([c2x - 198, pipeY - 62, 396, 6], P.gold, P.orange, {
    a: stageA * s2Active,
    line: P.gold,
    st: 1,
    glow: 10 * tDeriv,
    main: true,
  });
  g.tex(`\\nabla_{\\phi,\\,\\mu_0,\\,\\mu_1,\\,\\Sigma}\\,\\ell = 0`, c2x, pipeY - 12, 33, 'formula', {
    color: P.gold,
    a: stageA * s2Active,
    glow: 8 * tDeriv,
  });
  safeText(g, 'Zero Gradient', c2x, pipeY + 46, 22, 'gloss', {
    color: P.gloss,
    a: stageA * s2Active,
  });

  // Bezier connector 2 -> 3
  g.bezier([c2x + 212, pipeY - 10], [c2x + 272, pipeY - 34], [c3x - 262, pipeY - 34], [c3x - 198, pipeY - 10], P.green, {
    st: 2.8,
    a: stageA * mix(0.40, 1, tClosed),
    t: mix(0.35, 1, tClosed),
    arrow: true,
    glow: 10 * tClosed,
    main: true,
  });

  // Stage 3: Exact Closed-Form Solution
  const s3Active = mix(0.38, 1, tClosed);
  g.gradRect([c3x - 186, pipeY - 62, 372, 6], P.green, P.cyan, {
    a: stageA * s3Active,
    line: P.green,
    st: 1,
    glow: 12 * tClosed,
    main: true,
  });
  g.tex(
    `\\left(\\textcolor{${P.gold}}{\\hat{\\phi}},\\,\\textcolor{${P.coral}}{\\hat{\\mu}_0},\\,\\textcolor{${P.cyan}}{\\hat{\\mu}_1},\\,\\textcolor{${P.gold}}{\\hat{\\Sigma}}\\right)`,
    c3x,
    pipeY - 12,
    32,
    'formula',
    {
      a: stageA * s3Active,
      glow: 10 * tClosed,
    },
  );
  safeText(g, 'Closed Form', c3x, pipeY + 46, 22, 'anchor', {
    color: P.green,
    a: stageA * s3Active,
  });

  // Clean open footer track anchoring the 3-stage calculus flow
  g.line([c1x - 184, pipeY + 78, c3x + 186, pipeY + 78], P.axis, 1.2, stageA * 0.38, false, true);
}

// ===========================================================================
// SCENE 23 (A3S03): l05_23_indicator_function_phi
// Indicator Function 1{y^(i)=1} Scanner & Prior MLE phi = 7 / 16 = 0.4375
// ===========================================================================
function paintS23(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tInd = on(b, 'indicator', 44);
  const tTrue = on(b, 'trueOne', 34);
  const tFalse = on(b, 'falseZero', 34);
  const tPhi = on(b, 'formulaPhi', 46);
  const tSum = on(b, 'sumTerm', 40);
  const tCoin = on(b, 'coin', 42);
  const tRatio = on(b, 'ratio', 38);

  // Continuous floating-point scan beam sweeping across 16 samples during [366..1260]
  // Completely settled at scanT = 1 by f = 1260 (well before stableFrame 1350!)
  const scanT = onAt(b, 366, 894);

  // Left Stage: 16 training samples in a 2-row × 8-column illuminated scanner array
  const leftX0 = 112;
  const colStep = 104;
  const rowY = [276, 520];
  const baselineOffset = 74;

  for (const ry of rowY) {
    g.line([leftX0 - 30, ry + baselineOffset, leftX0 + 7 * colStep + 30, ry + baselineOffset], P.axis, 1.8, intro * 0.65, false, true);
  }

  let runningPos = 0;
  for (let idx = 0; idx < 16; idx++) {
    const sample = SCAN_ORDER[idx];
    const row = idx < 8 ? 0 : 1;
    const col = idx % 8;
    const cx = leftX0 + col * colStep;
    const cy = rowY[row];
    const isPos = sample.y === 1;

    const itemProg = ease(clamp((scanT * 16 - idx) / 1.15));
    if (isPos) runningPos += itemProg;

    if (isPos) {
      drawGlowDot(g, cx, cy, 15.5, P.cyan, {a: intro * mix(0.62, 1, itemProg), glow: 8 + 8 * itemProg, main: true});
    } else {
      drawRing(g, cx, cy, 15.5, P.coral, {st: 3.2, a: intro * mix(0.62, 0.92, itemProg), glow: 6, main: true});
      g.dot(cx, cy, 5.5, P.coral, intro * 0.5, false, 0);
    }

    g.text(isPos ? '1' : '0', cx, cy - 36, 21, 'number', {
      color: isPos ? P.cyan : P.coral,
      a: intro * 0.92,
      weight: 700,
    });

    if (itemProg > 0.01) {
      const baseLineY = cy + baselineOffset;
      if (isPos) {
        const barH = 46 * itemProg;
        g.gradRect([cx - 11, baseLineY - barH, 22, barH], P.cyan, P.blue, {
          dir: 'y',
          a: itemProg * 0.92,
          line: P.lightCyan,
          st: 1.2,
          glow: 10 * itemProg,
          main: true,
        });
        g.text('+1', cx, baseLineY + 28, 22, 'number', {
          color: P.cyan,
          a: itemProg,
          weight: 700,
        });
      } else {
        g.line([cx - 12, baseLineY - 2, cx + 12, baseLineY - 2], P.coral, 2.4, itemProg * 0.55);
        g.text('0', cx, baseLineY + 28, 21, 'number', {
          color: P.axis,
          a: itemProg * 0.85,
        });
      }
    }
  }

  // Smooth floating-point golden scanner beam gliding across the active row
  if (scanT > 0.005 && scanT < 0.995) {
    const posF = scanT * 16;
    const isRow0 = posF < 8;
    const beamRow0A = 1 - ease(clamp((posF - 7.6) / 0.5));
    const beamRow1A = ease(clamp((posF - 7.9) / 0.5)) * (1 - ease(clamp((scanT - 0.94) / 0.06)));
    const x0 = mix(leftX0 - 20, leftX0 + 7 * colStep + 20, clamp(posF / 8));
    const x1 = mix(leftX0 - 20, leftX0 + 7 * colStep + 20, clamp((posF - 8) / 8));
    if (beamRow0A > 0.01) {
      g.line([x0, rowY[0] - 54, x0, rowY[0] + baselineOffset + 12], P.gold, 3.0, beamRow0A * 0.92, false, false, false, 14);
    }
    if (beamRow1A > 0.01 && !isRow0) {
      g.line([x1, rowY[1] - 54, x1, rowY[1] + baselineOffset + 12], P.gold, 3.0, beamRow1A * 0.92, false, false, false, 14);
    }
  }

  // Live Proportion Accumulator Strip below Left Array
  const accX = leftX0 - 20;
  const accW = 7 * colStep + 40;
  const accY = 702;
  const accH = 32;
  const fillFrac = runningPos / 16;
  g.rect([accX, accY, accW, accH], P.axis, 1.6, intro * 0.72, true);
  if (fillFrac > 0.004) {
    g.gradRect([accX + 2, accY + 2, (accW - 4) * fillFrac, accH - 4], P.blue, P.cyan, {
      a: intro * 0.92,
      line: P.cyan,
      st: 1.2,
      glow: 10,
      main: true,
    });
  }
  const posDisplay = scanT >= 0.99 ? '7' : runningPos.toFixed(0);
  const ratioDisplay = scanT >= 0.99 ? '0.4375' : fillFrac.toFixed(2);
  safeText(g, `Positive: ${posDisplay} / 16 = ${ratioDisplay}`, accX + accW * 0.5, accY + 64, 24, 'number', {
    color: P.gold,
    a: intro * mix(0.45, 1, scanT),
    weight: 700,
  });

  // Subtle vertical divider
  g.line([970, 114, 970, 792], P.axis, 1.2, intro * 0.30);

  // Right Stage: Indicator Function Definition + Hero phi MLE + Coin Bias Gauge
  const rx = 1418;

  // Top-right: Indicator definition
  g.tex(
    `\\mathbf{1}\\{\\text{True}\\} = \\textcolor{${P.cyan}}{1}, \\qquad \\mathbf{1}\\{\\text{False}\\} = \\textcolor{${P.coral}}{0}`,
    rx,
    188,
    38,
    'formula',
    {
      a: tInd,
      write: tInd,
      glow: 6 * Math.max(tTrue, tFalse),
    },
  );
  safeText(g, 'Indicator Function', rx, 250, 22, 'gloss', {
    color: P.gloss,
    a: tInd * 0.90,
  });

  // Center-right: Hero Prior MLE Formula
  g.tex(
    `\\textcolor{${P.gold}}{\\phi} = \\frac{1}{m}\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}`,
    rx,
    416,
    52,
    'formula',
    {
      a: tPhi,
      write: tPhi,
      glow: 10 * tSum,
    },
  );

  // Subtle highlight underline under indicator term at sumTerm
  g.line([1072, 486, 1764, 486], P.axis, 1.2, Math.max(intro * 0.25, tPhi * 0.42), false, true);
  if (tSum > 0) {
    g.line([rx + 18, 486, rx + 276, 486], P.cyan, 2.8, tSum * 0.90, false, true, false, 8);
    safeText(g, 'Positive Count', rx + 147, 518, 21, 'gloss', {
      color: P.cyan,
      a: tSum * 0.92,
    });
  }

  // Lower-right: Minimalist Coin Bias Frequency Gauge
  if (tCoin > 0) {
    const gx0 = 1072;
    const gx1 = 1764;
    const gy = 678;
    const markerX = mix(gx0, gx1, GDA_FIT.phi);

    g.line([gx0, gy, gx1, gy], P.gloss, 2.4, tCoin * 0.85, false, true);
    for (const [val, lbl] of [[0, '0'], [0.5, '0.5'], [1, '1']] as const) {
      const tx = mix(gx0, gx1, val);
      g.line([tx, gy - 8, tx, gy + 8], P.gloss, 1.8, tCoin * 0.8);
      g.text(lbl, tx, gy + 32, 21, 'number', {color: P.gloss, a: tCoin * 0.88});
    }
    g.gradRect([gx0, gy - 14, markerX - gx0, 28], P.gold, P.cyan, {
      a: tCoin * 0.80,
      line: P.gold,
      st: 1.4,
      glow: 10 * tRatio,
      main: true,
    });
    drawRing(g, markerX, gy - 48, 20, P.gold, {st: 2.8, a: tCoin, glow: 10});
    g.tex(`\\phi = 0.44`, markerX + 94, gy - 48, 27, 'formula', {
      color: P.gold,
      a: tCoin * mix(0.65, 1, tRatio),
      align: 'left',
    });
    safeText(g, 'Positive Fraction', rx, gy + 74, 22, 'gloss', {
      color: P.gold,
      a: tCoin * 0.92,
    });
  }
}

// ===========================================================================
// SCENE 24 (A3S04): l05_24_mle_means_mu0_mu1
// Luminous Centroid Filaments for mu_0 (Benign) and mu_1 (Malignant)
// ===========================================================================
function paintS24(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tBenign = on(b, 'benignGroup', 40);
  const tAvg = on(b, 'avgIntuition', 48);
  const tMu0 = on(b, 'mu0Formula', 48);
  const tDenom = on(b, 'denom', 36);
  const tNumer = on(b, 'numer', 36);
  const tFilter = on(b, 'filterOut', 38);
  const tMu1 = on(b, 'mu1Reveal', 48);

  // Left 2D Feature Coordinate Stage
  const ax = createAxes2D({
    x0: 132,
    y0: 766,
    x1: 896,
    y1: 128,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.14,
  });
  g.tex(`x_1`, ax.x1 + 22, ax.y0 + 28, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`x_2`, ax.x0 - 34, ax.y1 - 8, 26, 'formula', {color: P.gloss, a: intro * 0.9});

  // Smooth dim-out of class 1 during benign filtering, restoring cleanly at mu1Reveal
  const class1Dim = mix(1, 0.22, tFilter) + (1 - mix(1, 0.22, tFilter)) * tMu1;
  drawTumorScatter(g, ax, {
    a0: intro * mix(0.85, 1, tBenign),
    a1: intro * class1Dim,
    radius: 8.8,
    glow: 8,
    main: true,
  });

  // Coral light filaments converging from all y=0 points into exact centroid mu_0
  const m0x = ax.px(GDA_FIT.mu0[0]);
  const m0y = ax.py(GDA_FIT.mu0[1]);
  if (tAvg > 0) {
    for (const pt of TUMOR_DATA) {
      if (pt.y !== 0) continue;
      const sx = ax.px(pt.x[0]);
      const sy = ax.py(pt.x[1]);
      const ex = mix(sx, m0x, tAvg);
      const ey = mix(sy, m0y, tAvg);
      g.line([sx, sy, ex, ey], P.coral, 2.0, tAvg * 0.64, false, false, false, 6);
    }
    drawRing(g, m0x, m0y, 17, P.coral, {st: 3.0, a: tAvg, glow: 12});
    drawGlowDot(g, m0x, m0y, 8.5, P.coral, {a: tAvg, glow: 14, coreRatio: 0.48});
    g.tex(`\\textcolor{${P.coral}}{\\mu_0}`, m0x - 42, m0y + 34, 31, 'formula', {a: tAvg, glow: 8});
  }

  // Cyan light filaments converging from all y=1 points into exact centroid mu_1
  const m1x = ax.px(GDA_FIT.mu1[0]);
  const m1y = ax.py(GDA_FIT.mu1[1]);
  if (tMu1 > 0) {
    for (const pt of TUMOR_DATA) {
      if (pt.y !== 1) continue;
      const sx = ax.px(pt.x[0]);
      const sy = ax.py(pt.x[1]);
      const ex = mix(sx, m1x, tMu1);
      const ey = mix(sy, m1y, tMu1);
      g.line([sx, sy, ex, ey], P.cyan, 2.0, tMu1 * 0.68, false, false, false, 6);
    }
    drawRing(g, m1x, m1y, 17, P.cyan, {st: 3.0, a: tMu1, glow: 12});
    drawGlowDot(g, m1x, m1y, 8.5, P.cyan, {a: tMu1, glow: 14, coreRatio: 0.48});
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, m1x + 42, m1y + 34, 31, 'formula', {a: tMu1, glow: 8});
  }

  // Subtle vertical divider
  g.line([966, 114, 966, 788], P.axis, 1.2, intro * 0.28);

  // Right Algebraic Stage: Aligned mu_0 and mu_1 MLE formulas
  const rx = 1420;

  // Formula 1: Negative class mean mu_0
  g.tex(
    `\\textcolor{${P.coral}}{\\mu_0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.coral}}{y^{(i)} = 0}\\right\\}\\,\\textcolor{${P.white}}{x^{(i)}}}{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.coral}}{y^{(i)} = 0}\\right\\}}`,
    rx,
    274,
    48,
    'formula',
    {
      a: tMu0,
      write: tMu0,
      glow: 6 * Math.max(tDenom, tNumer),
    },
  );

  // Clean non-overlapping callout tracks: numerator highlight ABOVE, denominator highlight BELOW
  if (tNumer > 0) {
    g.line([rx - 154, 172, rx + 252, 172], P.gold, 2.4, tNumer * 0.88, false, true, false, 6);
    safeText(g, 'Benign Sum', rx + 49, 138, 22, 'gloss', {
      color: P.gold,
      a: tNumer * 0.95,
    });
  }
  if (tDenom > 0) {
    g.line([rx - 104, 380, rx + 202, 380], P.coral, 2.4, tDenom * 0.88, false, true, false, 6);
    safeText(g, `Benign Count = ${GDA_FIT.c0}`, rx + 49, 418, 22, 'gloss', {
      color: P.coral,
      a: tDenom * 0.95,
    });
  }

  // Subtle horizontal divider between mu_0 and mu_1
  g.line([1048, 480, 1796, 480], P.axis, 1.2, Math.max(intro * 0.25, tMu0 * 0.42), false, true);

  // Formula 2: Positive class mean mu_1
  g.tex(
    `\\textcolor{${P.cyan}}{\\mu_1} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}\\,\\textcolor{${P.white}}{x^{(i)}}}{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}}`,
    rx,
    622,
    48,
    'formula',
    {
      a: tMu1,
      write: tMu1,
      glow: 8 * tMu1,
    },
  );
  if (tMu1 > 0) {
    safeText(g, `Malignant Count = ${GDA_FIT.c1}`, rx + 49, 750, 22, 'gloss', {
      color: P.cyan,
      a: tMu1 * 0.92,
    });
  }
}

// ===========================================================================
// SCENE 25 (A3S05): l05_25_mle_shared_covariance
// Centering Residuals x^(i) - mu_{y^(i)} to Origin & Fitting Pooled Sigma
// ===========================================================================
function paintS25(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tForm = on(b, 'covFormula', 50);
  const tSub = on(b, 'subscriptNote', 38);
  const tMu0 = on(b, 'subMu0', 40);
  const tMu1 = on(b, 'subMu1', 40);
  const tTrans = on(b, 'translate', 84);
  const tFit = on(b, 'fitEllipse', 54);
  const tBack = on(b, 'sharedBack', 48);

  // Top Unified Formula (centered x = 960, y = 112)
  g.tex(`\\textcolor{${P.gold}}{\\Sigma} = \\frac{1}{m}\\sum_{i=1}^{m}\\left(x^{(i)} - \\textcolor{${P.gold}}{\\mu_{y^{(i)}}}\\right)\\left(x^{(i)} - \\textcolor{${P.gold}}{\\mu_{y^{(i)}}}\\right)^T`, 960, 112, 43, 'formula', {
    a: tForm,
    write: tForm,
    glow: 8 * tSub,
  });
  if (tSub > 0) {
    safeText(g, 'Center by Own Class Mean', 960, 194, 22, 'gloss', {
      color: P.gold,
      a: tSub * 0.94,
    });
  }

  // Left Coordinate Stage: Original Feature Space with Centroids & Residual Vectors
  const axL = createAxes2D({
    x0: 118,
    y0: 786,
    x1: 834,
    y1: 248,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });

  const lM0x = axL.px(GDA_FIT.mu0[0]);
  const lM0y = axL.py(GDA_FIT.mu0[1]);
  const lM1x = axL.px(GDA_FIT.mu1[0]);
  const lM1y = axL.py(GDA_FIT.mu1[1]);

  for (const pt of TUMOR_DATA) {
    const sx = axL.px(pt.x[0]);
    const sy = axL.py(pt.x[1]);
    if (pt.y === 0 && tMu0 > 0) {
      g.line([lM0x, lM0y, mix(lM0x, sx, tMu0), mix(lM0y, sy, tMu0)], P.coral, 2.0, tMu0 * 0.68, true);
    } else if (pt.y === 1 && tMu1 > 0) {
      g.line([lM1x, lM1y, mix(lM1x, sx, tMu1), mix(lM1y, sy, tMu1)], P.cyan, 2.0, tMu1 * 0.68, true);
    }
  }
  drawTumorScatter(g, axL, {a0: intro, a1: intro, radius: 7.8, glow: 7, main: true});
  drawGlowDot(g, lM0x, lM0y, 9, P.coral, {a: intro, glow: 12, coreRatio: 0.45});
  drawGlowDot(g, lM1x, lM1y, 9, P.cyan, {a: intro, glow: 12, coreRatio: 0.45});
  g.tex(`\\textcolor{${P.coral}}{\\mu_0}`, lM0x - 32, lM0y + 30, 25, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, lM1x + 34, lM1y + 30, 25, 'formula', {a: intro});

  // At sharedBack: stamp identical shared golden Sigma ellipses onto BOTH mu_0 and mu_1
  if (tBack > 0) {
    for (const r of [1.0, 1.75]) {
      drawEllipse2D(g, axL, GDA_FIT.mu0, GDA_FIT.sigma, r * tBack, P.gold, {
        st: r === 1 ? 2.8 : 1.7,
        a: tBack * (r === 1 ? 0.92 : 0.48),
        glow: r === 1 ? 10 : 0,
      });
      drawEllipse2D(g, axL, GDA_FIT.mu1, GDA_FIT.sigma, r * tBack, P.gold, {
        st: r === 1 ? 2.8 : 1.7,
        a: tBack * (r === 1 ? 0.92 : 0.48),
        glow: r === 1 ? 10 : 0,
      });
    }
  }

  // Center translation bridge arrow
  const bridgeA = Math.max(intro * 0.42, tTrans);
  g.bezier([872, 514], [928, 488], [992, 488], [1048, 514], P.gold, {
    st: 3.0,
    a: bridgeA,
    t: Math.max(0.3, tTrans),
    arrow: true,
    glow: 10 * tTrans,
    main: true,
  });
  g.tex(`x^{(i)} - \\mu_{y^{(i)}}`, 960, 464, 24, 'formula', {
    color: P.gold,
    a: bridgeA,
  });

  // Right Coordinate Stage: Origin-Centered Pooled Residual Space
  const axR = createAxes2D({
    x0: 1086,
    y0: 786,
    x1: 1802,
    y1: 248,
    xRange: [-2.5, 2.5],
    yRange: [-2.5, 2.5],
  });
  drawAxes2D(g, axR, {
    a: intro * 0.85,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.12,
  });

  // Origin crosshair at (0, 0)
  const ox = axR.px(0);
  const oy = axR.py(0);
  g.line([axR.x0, oy, axR.x1, oy], P.axis, 1.4, intro * 0.55, false, false, true);
  g.line([ox, axR.y0, ox, axR.y1], P.axis, 1.4, intro * 0.55, false, false, true);
  drawGlowDot(g, ox, oy, 5.5, P.gold, {a: intro * 0.88, glow: 8});

  // Smoothly gliding residual points onto (0,0) at tTrans
  for (const pt of TUMOR_DATA) {
    const mu = pt.y === 0 ? GDA_FIT.mu0 : GDA_FIT.mu1;
    const rx = pt.x[0] - mu[0];
    const ry = pt.x[1] - mu[1];
    const preShiftX = pt.y === 0 ? -0.92 : 0.92;
    const preShiftY = pt.y === 0 ? -0.68 : 0.68;
    const curX = mix(rx + preShiftX, rx, tTrans);
    const curY = mix(ry + preShiftY, ry, tTrans);
    const sx = axR.px(curX);
    const sy = axR.py(curY);
    const ptA = intro * mix(0.42, 0.96, tTrans);
    if (pt.y === 0) {
      drawRing(g, sx, sy, 7.8, P.coral, {st: 2.6, a: ptA, glow: 6, main: true});
    } else {
      drawGlowDot(g, sx, sy, 7.8, P.cyan, {a: ptA, glow: 7, main: true});
    }
    if (tTrans > 0.25) {
      g.line([ox, oy, sx, sy], pt.y === 0 ? P.coral : P.cyan, 1.3, (tTrans - 0.25) * 0.42);
    }
  }

  // Fitted pooled golden covariance ellipse + principal eigenvector axes at origin
  if (tFit > 0) {
    drawEllipse2D(g, axR, [0, 0], GDA_FIT.sigma, 1.0 * tFit, P.gold, {
      st: 3.2,
      a: tFit * 0.95,
      glow: 12,
      fill: P.gold,
      fillAlpha: 0.10 * tFit,
      main: true,
    });
    drawEllipse2D(g, axR, [0, 0], GDA_FIT.sigma, 1.85 * tFit, P.gold, {
      st: 2.0,
      a: tFit * 0.62,
      dashed: true,
      glow: 6,
    });
    const eig = eigen2Symmetric(GDA_FIT.sigma);
    const len1 = Math.sqrt(eig.l1) * 1.65 * tFit;
    const len2 = Math.sqrt(eig.l2) * 1.65 * tFit;
    const ca = Math.cos(eig.angle);
    const sa = Math.sin(eig.angle);
    g.line([ox, oy, axR.px(len1 * ca), axR.py(len1 * sa)], P.gold, 2.6, tFit * 0.92, true, false, false, 8);
    g.line([ox, oy, axR.px(-len2 * sa), axR.py(len2 * ca)], P.gold, 2.2, tFit * 0.72, true, false, false, 6);
    g.tex(`\\textcolor{${P.gold}}{\\text{Pooled }\\Sigma}`, axR.px(1.25), axR.py(1.62), 28, 'formula', {
      a: tFit,
      glow: 10,
    });
  }
}

// ===========================================================================
// SCENE 26 (A3S06): l05_26_intuition_vs_rigorous_mle
// Converging Dual Streams (Intuition vs Calculus Proof) + Zero-Iteration Speed
// ===========================================================================
function paintS26(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tIntu = on(b, 'intuition', 40);
  const tNot = on(b, 'notProof', 38);
  const tRig = on(b, 'rigorous', 42);
  const tZero = on(b, 'zeroGrad', 46);
  const tClosed = on(b, 'closedForm', 40);
  const tNoGd = on(b, 'noGD', 36);

  // Center Convergence Hub — glowing open vector rings
  const hubX = 960;
  const hubY = 330;
  drawRing(g, hubX, hubY, 138, P.gold, {st: 2.8, a: intro * mix(0.65, 1, tRig), glow: 12, main: true});
  drawRing(g, hubX, hubY, 150, P.gold, {st: 1.2, a: intro * 0.35, glow: 6});
  g.tex(
    `\\left(\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma}\\right)`,
    hubX,
    hubY - 6,
    38,
    'formula',
    {a: intro, glow: 8 * tRig},
  );
  safeText(g, 'Closed-Form MLE', hubX, hubY + 48, 21, 'gloss', {color: P.gold, a: intro * 0.92});

  // Left Stream: Intuition Path (dashed cyan flow)
  const lx = 340;
  const ly = 272;
  const intuA = Math.max(intro * 0.65, tIntu);
  g.gradRect([lx - 204, ly - 96, 408, 5], P.cyan, P.blue, {a: intuA * 0.85, line: P.cyan, st: 1, main: true});
  safeText(g, 'Intuition', lx, ly - 54, 27, 'anchor', {
    color: P.cyan,
    a: intuA,
    weight: 700,
  });
  for (let i = 0; i < 6; i++) {
    const px = lx - 125 + i * 50;
    const isPos = i % 2 === 0;
    if (isPos) drawGlowDot(g, px, ly + 10, 8.5, P.cyan, {a: intuA * 0.9, glow: 6});
    else drawRing(g, px, ly + 10, 8.5, P.coral, {st: 2.4, a: intuA * 0.9, glow: 4});
  }
  safeText(g, 'Fractions & Centroids', lx, ly + 64, 21, 'gloss', {
    color: P.gloss,
    a: intuA * 0.9,
  });

  // Dashed Bezier from Left Intuition into Center Hub
  g.bezier([lx + 210, ly + 8], [645, ly + 8], [710, hubY - 12], [hubX - 158, hubY - 12], P.cyan, {
    st: 2.8,
    a: intuA * mix(0.88, 0.42, tNot),
    t: intuA,
    dashed: true,
    arrow: true,
    main: true,
  });

  // Coral methodological boundary stamp
  if (tNot > 0) {
    g.tex(`\\text{Intuition} \\neq \\text{Proof}`, lx, ly + 128, 30, 'formula', {
      color: P.coral,
      a: tNot,
      glow: 6,
    });
  }

  // Right Stream: Rigorous Calculus Proof (solid radiant gold flow)
  const rx = 1580;
  const ry = 272;
  const rigA = Math.max(intro * 0.42, tRig);
  g.gradRect([rx - 216, ry - 96, 432, 5], P.gold, P.orange, {
    a: rigA,
    line: P.gold,
    st: 1,
    glow: 10 * tRig,
    main: true,
  });
  safeText(g, 'Calculus MLE', rx, ry - 54, 27, 'anchor', {
    color: P.gold,
    a: rigA,
    weight: 700,
  });
  g.tex(`\\nabla_{\\phi,\\,\\mu_0,\\,\\mu_1,\\,\\Sigma}\\,\\ell = 0`, rx, ry + 12, 35, 'formula', {
    color: P.gold,
    a: Math.max(rigA * 0.72, tZero),
    glow: 10 * tZero,
  });
  safeText(g, 'Matrix Derivatives', rx, ry + 70, 21, 'gloss', {
    color: P.gloss,
    a: rigA * 0.92,
  });

  // Solid glowing gold Bezier from Right Proof into Center Hub
  g.bezier([rx - 222, ry + 8], [1275, ry + 8], [1210, hubY - 12], [hubX + 158, hubY - 12], P.gold, {
    st: 3.6,
    a: rigA,
    t: Math.max(0.35, tRig),
    arrow: true,
    glow: 12 * tRig,
    main: true,
  });

  // Lower Execution Timeline Comparison: Closed-Form 1-Pass vs Iterative GD Loops
  const barX0 = 420;
  const barX1 = 1710;
  const barW = barX1 - barX0;
  const compA = Math.max(intro * 0.34, tClosed);

  g.line([170, 542, 1750, 542], P.axis, 1.2, compA * 0.45);

  // Row A: GDA Closed-Form (single luminous green/gold pulse)
  const yGda = 622;
  safeText(g, 'GDA', barX0 - 32, yGda + 18, 25, 'anchor', {
    color: P.green,
    a: compA,
    align: 'right',
    weight: 700,
  });
  const gdaPulseW = 200 * mix(0.35, 1, tClosed);
  g.line([barX0, yGda + 42, barX1, yGda + 42], P.axis, 1.4, compA * 0.42, false, true);
  g.gradRect([barX0, yGda, gdaPulseW, 36], P.green, P.gold, {
    a: compA * 0.95,
    line: P.green,
    st: 1.5,
    glow: 12 * tClosed,
    main: true,
  });
  safeText(g, 'Zero Iterations', barX0 + gdaPulseW + 28, yGda + 18, 23, 'anchor', {
    color: P.green,
    a: compA * mix(0.6, 1, tClosed),
    align: 'left',
  });

  // Row B: Gradient Descent (chain of iterative ticks)
  const yGd = 736;
  safeText(g, 'Gradient Descent', barX0 - 32, yGd + 18, 24, 'anchor', {
    color: P.gloss,
    a: compA * 0.9,
    align: 'right',
  });
  g.line([barX0, yGd + 18, barX1, yGd + 18], P.axis, 1.6, compA * 0.45, false, true);
  const nLoops = 10;
  const cellW = (barW - 140) / nLoops;
  const gdDim = mix(0.88, 0.38, tNoGd);
  for (let k = 0; k < nLoops; k++) {
    const cx = barX0 + k * cellW;
    const blockA = onAt(b, 2046 + k * 14, 24);
    const effA = compA * Math.max(0.28, blockA) * gdDim;
    g.gradRect([cx, yGd + 4, cellW - 14, 28], P.blue, P.purple, {
      a: effA,
      line: P.blue,
      st: 1.1,
      main: true,
    });
    if (k < nLoops - 1) {
      g.bezier(
        [cx + (cellW - 14) * 0.5, yGd + 2],
        [cx + cellW * 0.75, yGd - 18],
        [cx + cellW * 0.95, yGd - 18],
        [cx + cellW + 10, yGd + 2],
        P.gloss,
        {st: 1.4, a: effA * 0.72, arrow: true},
      );
    }
  }
  g.tex(`\\cdots\\; T\\text{ iters}`, barX1 - 118, yGd + 18, 24, 'formula', {
    color: P.gloss,
    a: compA * gdDim,
    align: 'left',
  });

  // Coral cross-out line over GD bar at noGD
  if (tNoGd > 0) {
    g.line(
      [barX0 - 10, yGd + 18, mix(barX0 - 10, barX1 - 10, tNoGd), yGd + 18],
      P.coral,
      3.4,
      tNoGd * 0.88,
      false,
      false,
      false,
      8,
    );
  }
}

// ===========================================================================
// SCENE 27 (A3S07): l05_27_gda_mle_formulas_card (300gsm Archival Cotton Paper #2)
// Museum-Grade 300gsm Cotton-Paper Spread: 4 Closed-Form MLEs + Bayes Prediction
// ===========================================================================
function paintS27(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTrain = on(b, 'trainPhase', 36);
  const tPhi = on(b, 'phiLine', 40);
  const tMu0 = on(b, 'mu0Line', 40);
  const tMu1 = on(b, 'mu1Line', 40);
  const tSig = on(b, 'sigmaLine', 42);
  const tTest = on(b, 'testPhase', 38);
  const tPred = on(b, 'bayesPred', 46);
  const tPost = on(b, 'posterior', 40);

  // 300gsm Archival Cotton-Paper Sheet (84.6% wide, 84.0% high <= 86% cap, bottom y = 824 <= 860!)
  const px = 148;
  const py = 76;
  const pw = 1624;
  const ph = 748;
  g.paper([px, py, pw, ph], intro, 27);

  // Archival Fountain-Pen & Watercolor Ink Palette (NEVER P.white on paper!)
  const ink = PAPER_INK.carbon;
  const muted = PAPER_INK.sepia;
  const rule = PAPER_INK.faintRule;

  // Top Header + Classic Booktabs Double Rule
  safeText(g, 'GDA Closed-Form MLE', px + 56, py + 46, 30, 'anchor', {
    color: ink,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Training & Bayes Prediction', px + pw - 56, py + 46, 22, 'anchor', {
    color: muted,
    a: intro * 0.90,
    align: 'right',
  });
  g.booktabsRule(px + 52, px + pw - 52, py + 76, ink, {a: intro * 0.92, t: intro, double: true, seed: 271});

  // Section 1 Label: Training MLEs
  const aTrain = Math.max(intro * 0.55, tTrain);
  safeText(g, 'TRAINING · FOUR CLOSED-FORM ESTIMATES', px + 56, py + 114, 20, 'anchor', {
    color: muted,
    a: aTrain,
    align: 'left',
    weight: 700,
  });

  // Subtle hand-drawn fountain-pen grid dividers inside 2×2 MLE spread
  const colLeftX = px + 56;
  const colMidX = px + pw * 0.5 + 18;
  const row1Y = py + 226;
  const row2Y = py + 408;
  g.inkLine([px + pw * 0.5 - 10, py + 142, px + pw * 0.5 - 10, py + 482], rule, {
    st: 1.2,
    a: intro * 0.52,
    t: intro,
    seed: 272,
    wobble: 0.4,
    wetTip: false,
  });
  g.inkLine([px + 56, py + 318, px + pw - 56, py + 318], rule, {
    st: 1.2,
    a: intro * 0.52,
    t: intro,
    seed: 273,
    wobble: 0.4,
    wetTip: false,
  });

  // Cell 1 (Top-Left): Prior phi
  const aPhi = Math.max(intro * 0.28, tPhi);
  if (tPhi > 0) {
    g.watercolor([colLeftX + 16, row1Y - 38, 520, 92], PAPER_INK.goldWash, {
      a: tPhi * 0.36,
      t: tPhi,
      style: 'wash',
      seed: 274,
    });
  }
  g.watercolor([colLeftX, row1Y - 64, 7, 122], PAPER_INK.ochre, {
    a: aPhi * 0.85,
    t: aPhi,
    style: 'bar',
    seed: 275,
  });
  safeText(g, 'Class Prior', colLeftX + 24, row1Y - 56, 20, 'gloss', {
    color: muted,
    a: aPhi,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${PAPER_INK.ochre}}{\\phi} = \\frac{1}{m}\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${PAPER_INK.prussian}}{y^{(i)} = 1}\\right\\}`,
    colLeftX + 26,
    row1Y + 14,
    36,
    'formula',
    {
      color: ink,
      a: aPhi,
      align: 'left',
      ink: 'fountain',
    },
  );

  // Cell 2 (Top-Right): Negative Class Mean mu_0
  const aMu0 = Math.max(intro * 0.28, tMu0);
  if (tMu0 > 0) {
    g.watercolor([colMidX + 16, row1Y - 40, 560, 114], PAPER_INK.vermilionWash, {
      a: tMu0 * 0.30,
      t: tMu0,
      style: 'wash',
      seed: 276,
    });
  }
  g.watercolor([colMidX, row1Y - 64, 7, 122], PAPER_INK.vermilion, {
    a: aMu0 * 0.85,
    t: aMu0,
    style: 'bar',
    seed: 277,
  });
  safeText(g, 'Class-0 Mean', colMidX + 24, row1Y - 56, 20, 'gloss', {
    color: muted,
    a: aMu0,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${PAPER_INK.vermilion}}{\\mu_0} = \\frac{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${PAPER_INK.vermilion}}{y^{(i)}=0}\\right\\}x^{(i)}}{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${PAPER_INK.vermilion}}{y^{(i)}=0}\\right\\}}`,
    colMidX + 26,
    row1Y + 16,
    33,
    'formula',
    {
      color: ink,
      a: aMu0,
      align: 'left',
      ink: 'fountain',
    },
  );

  // Cell 3 (Bottom-Left): Positive Class Mean mu_1
  const aMu1 = Math.max(intro * 0.28, tMu1);
  if (tMu1 > 0) {
    g.watercolor([colLeftX + 16, row2Y - 40, 560, 114], PAPER_INK.prussianWash, {
      a: tMu1 * 0.30,
      t: tMu1,
      style: 'wash',
      seed: 278,
    });
  }
  g.watercolor([colLeftX, row2Y - 64, 7, 122], PAPER_INK.prussian, {
    a: aMu1 * 0.85,
    t: aMu1,
    style: 'bar',
    seed: 279,
  });
  safeText(g, 'Class-1 Mean', colLeftX + 24, row2Y - 56, 20, 'gloss', {
    color: muted,
    a: aMu1,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${PAPER_INK.prussian}}{\\mu_1} = \\frac{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${PAPER_INK.prussian}}{y^{(i)}=1}\\right\\}x^{(i)}}{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${PAPER_INK.prussian}}{y^{(i)}=1}\\right\\}}`,
    colLeftX + 26,
    row2Y + 16,
    33,
    'formula',
    {
      color: ink,
      a: aMu1,
      align: 'left',
      ink: 'fountain',
    },
  );

  // Cell 4 (Bottom-Right): Shared Covariance Matrix Sigma
  const aSig = Math.max(intro * 0.28, tSig);
  if (tSig > 0) {
    g.watercolor([colMidX + 16, row2Y - 38, 668, 92], PAPER_INK.ochreWash, {
      a: tSig * 0.32,
      t: tSig,
      style: 'wash',
      seed: 280,
    });
  }
  g.watercolor([colMidX, row2Y - 64, 7, 122], PAPER_INK.ochre, {
    a: aSig * 0.85,
    t: aSig,
    style: 'bar',
    seed: 281,
  });
  safeText(g, 'Shared Covariance', colMidX + 24, row2Y - 56, 20, 'gloss', {
    color: muted,
    a: aSig,
    align: 'left',
  });
  g.tex(`\\textcolor{${PAPER_INK.ochre}}{\\Sigma} = \\frac{1}{m}\\sum_{i=1}^{m}\\left(x^{(i)}-\\mu_{y^{(i)}}\\right)\\left(x^{(i)}-\\mu_{y^{(i)}}\\right)^T`, colMidX + 26, row2Y + 16, 31, 'formula', {
    color: ink,
    a: aSig,
    align: 'left',
    ink: 'fountain',
  });

  // Booktabs Midrule separating Training & Inference
  g.booktabsRule(px + 52, px + pw - 52, py + 498, ink, {a: intro * 0.82, t: intro, double: false, seed: 282});

  // Section 2: Test Inference — Bayes Prediction
  const aTest = Math.max(intro * 0.28, tTest);
  safeText(g, 'INFERENCE · BAYES PREDICTION', px + 56, py + 532, 20, 'anchor', {
    color: muted,
    a: aTest,
    align: 'left',
    weight: 700,
  });

  const aPred = Math.max(aTest * 0.50, tPred);
  if (tPred > 0) {
    g.watercolor([px + 78, py + 566, 924, 92], PAPER_INK.emeraldWash, {
      a: tPred * 0.30,
      t: tPred,
      style: 'wash',
      seed: 283,
    });
  }
  g.watercolor([px + 56, py + 564, 7, 94], PAPER_INK.emerald, {
    a: aPred * 0.88,
    t: aPred,
    style: 'bar',
    seed: 284,
  });
  g.tex(
    `\\hat{y} = \\arg\\max_{y \\in \\{0,\\,1\\}} p(y \\mid x) = \\arg\\max_{y \\in \\{0,\\,1\\}} \\textcolor{${PAPER_INK.iris}}{p(x \\mid y)}\\,\\textcolor{${PAPER_INK.ochre}}{p(y)}`,
    px + 84,
    py + 608,
    39,
    'formula',
    {
      color: ink,
      a: aPred,
      align: 'left',
      ink: 'fountain',
    },
  );

  // Right-side normalized posterior note revealed cleanly at `posterior`
  if (tPost > 0) {
    g.inkBezier(
      [px + 1046, py + 608],
      [px + 1086, py + 586],
      [px + 1118, py + 586],
      [px + 1152, py + 608],
      PAPER_INK.iris,
      {st: 2.0, a: tPost * 0.85, t: tPost, arrow: true, seed: 285},
    );
    g.tex(
      `p(y\\mid x) = \\frac{\\textcolor{${PAPER_INK.iris}}{p(x\\mid y)}\\,\\textcolor{${PAPER_INK.ochre}}{p(y)}}{p(x)}`,
      px + 1174,
      py + 608,
      29,
      'formula',
      {
        color: ink,
        a: tPost,
        align: 'left',
        ink: 'fountain',
      },
    );
  }

  // Bottom booktabs rule & archival citation inside cotton-paper margin
  g.booktabsRule(px + 52, px + pw - 52, py + 694, ink, {a: intro * 0.84, t: intro, double: false, seed: 286});
  safeText(g, 'Exact Closed-Form · Zero Iterations', px + 56, py + 722, 19, 'source', {
    color: muted,
    a: intro * 0.86,
    align: 'left',
  });
  safeText(g, 'Ma & Ng, CS229 Notes §4.1.2, p. 40', px + pw - 56, py + 722, 19, 'source', {
    color: muted,
    a: intro * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// SCENE 28 (A3S08): l05_28_gda_vs_logreg_visual_race
// Dual-Pane Same-Dataset Race: Logistic Regression (20 GD) vs GDA (Closed-Form)
// ===========================================================================
function paintS28(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tLrStart = on(b, 'lrStart', 38);
  const tS1 = on(b, 'step1', 18);
  const tS2 = on(b, 'step2', 24);
  const tS4 = on(b, 'step4', 28);
  const tS20 = on(b, 'step20', 96);
  const tGda = on(b, 'gdaStart', 38);
  const tEll = on(b, 'ellipses', 54);
  const tGdaLine = on(b, 'gdaLine', 46);
  const tOverlay = on(b, 'overlay', 54);

  // Smooth continuous floating-point GD iteration index: 0 -> 1 -> 2 -> 4 -> 20
  const gdStepFloat = tS1 * 1 + tS2 * 1 + tS4 * 2 + tS20 * 16;
  const curLrLine = sampleLrBoundary(gdStepFloat);
  const finalLrLine = LR_TRAJECTORY[20];
  const gdaLine: LinearBoundary = {w: GDA_FIT.w, b: GDA_FIT.b};

  // Whisper-thin vertical center separator
  g.line([960, 118, 960, 804], P.axis, 1.3, intro * 0.34);

  // Left Coordinate Plane: Logistic Regression (Discriminative)
  const axL = createAxes2D({
    x0: 118,
    y0: 786,
    x1: 878,
    y1: 214,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });
  drawTumorScatter(g, axL, {a0: intro, a1: intro, radius: 8.2, glow: 7, main: true});

  // Left Top Label + Formula + live GD counter
  safeText(g, 'Logistic Regression', 330, 118, 26, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.55, tLrStart),
    weight: 700,
  });
  g.tex(`p(y=1\\mid x) = \\sigma(\\theta^T x)`, 636, 118, 28, 'formula', {
    color: P.white,
    a: Math.max(intro * 0.55, tLrStart),
  });
  const iterStr = gdStepFloat >= 19.6 ? '20' : gdStepFloat.toFixed(0);
  safeText(g, `GD Iter ${iterStr} / 20`, 498, 168, 22, 'number', {
    color: P.green,
    a: tLrStart * 0.94,
  });

  // Ghost trails of earlier GD snapshots
  if (tLrStart > 0) {
    drawLinearBoundary2D(g, axL, LR_TRAJECTORY[0], P.gloss, {
      st: 1.8,
      a: tLrStart * mix(0.65, 0.20, tS1),
      dashed: true,
      glow: 0,
      main: false,
    });
    if (tS1 > 0.2) {
      drawLinearBoundary2D(g, axL, LR_TRAJECTORY[1], P.blue, {
        st: 1.6,
        a: tS1 * mix(0.55, 0.20, tS2),
        dashed: true,
        glow: 0,
        main: false,
      });
    }
    if (tS2 > 0.2) {
      drawLinearBoundary2D(g, axL, LR_TRAJECTORY[2], P.blue, {
        st: 1.6,
        a: tS2 * mix(0.55, 0.22, tS4),
        dashed: true,
        glow: 0,
        main: false,
      });
    }
    if (tS4 > 0.2) {
      drawLinearBoundary2D(g, axL, LR_TRAJECTORY[4], P.lightCyan, {
        st: 1.8,
        a: tS4 * mix(0.60, 0.26, tS20),
        dashed: true,
        glow: 0,
        main: false,
      });
    }
    drawLinearBoundary2D(g, axL, curLrLine, P.green, {
      st: 3.8,
      a: tLrStart,
      t: tLrStart,
      glow: 12,
      main: true,
    });
  }

  // Right Coordinate Plane: GDA (Generative)
  const axR = createAxes2D({
    x0: 1042,
    y0: 786,
    x1: 1802,
    y1: 214,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axR, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });

  // Right Top Label + Formula + clean phaseSwap legend at overlay
  safeText(g, 'GDA', 1244, 118, 26, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.55, tGda),
    weight: 700,
  });
  g.tex(`p(y=1\\mid x) = 0.5`, 1492, 118, 28, 'formula', {
    color: P.white,
    a: Math.max(intro * 0.55, tGda),
  });
  const [gdaTagA, legA] = phaseSwap(tOverlay);
  if (gdaTagA > 0.01) {
    safeText(g, 'Closed-Form MLE', 1422, 168, 22, 'anchor', {
      color: P.gold,
      a: tGda * 0.94 * gdaTagA,
    });
  }
  if (legA > 0.01) {
    g.line([1156, 168, 1200, 168], P.gold, 3.4, legA, false, false, false, 8);
    safeText(g, 'GDA', 1214, 168, 22, 'anchor', {color: P.gold, a: legA, align: 'left'});
    g.line([1356, 168, 1400, 168], P.green, 3.0, legA, false, false, true, 8);
    safeText(g, 'Logistic (Distinct Line)', 1414, 168, 22, 'anchor', {color: P.green, a: legA, align: 'left'});
  }

  // Twin congruent Gaussian contour ellipses
  if (tEll > 0) {
    for (const r of [1.0, 1.65, 2.25]) {
      const layerA = tEll * (r === 1 ? 0.92 : r === 1.65 ? 0.58 : 0.30);
      drawEllipse2D(g, axR, GDA_FIT.mu0, GDA_FIT.sigma, r * tEll, P.coral, {
        st: r === 1 ? 2.6 : 1.7,
        a: layerA,
        glow: r === 1 ? 8 : 0,
        fill: r === 1 ? P.coral : undefined,
        fillAlpha: r === 1 ? 0.08 * tEll : 0,
      });
      drawEllipse2D(g, axR, GDA_FIT.mu1, GDA_FIT.sigma, r * tEll, P.cyan, {
        st: r === 1 ? 2.6 : 1.7,
        a: layerA,
        glow: r === 1 ? 8 : 0,
        fill: r === 1 ? P.cyan : undefined,
        fillAlpha: r === 1 ? 0.08 * tEll : 0,
      });
    }
    drawGlowDot(g, axR.px(GDA_FIT.mu0[0]), axR.py(GDA_FIT.mu0[1]), 6.5, P.coral, {a: tEll, glow: 10});
    drawGlowDot(g, axR.px(GDA_FIT.mu1[0]), axR.py(GDA_FIT.mu1[1]), 6.5, P.cyan, {a: tEll, glow: 10});
  }

  drawTumorScatter(g, axR, {a0: intro, a1: intro, radius: 8.2, glow: 7, main: true});

  // Golden GDA decision boundary
  if (tGdaLine > 0) {
    drawLinearBoundary2D(g, axR, gdaLine, P.gold, {
      st: 3.8,
      a: tGdaLine,
      t: tGdaLine,
      glow: 12,
      main: true,
    });
  }

  // Project converged GREEN Logistic line onto the RIGHT GDA plot at overlay
  if (tOverlay > 0) {
    drawLinearBoundary2D(g, axR, finalLrLine, P.green, {
      st: 3.2,
      a: tOverlay * 0.96,
      t: tOverlay,
      dashed: true,
      glow: 10,
      main: false,
    });
  }
}

// ===========================================================================
// SCENE 29 (A3S09): l05_29_why_shared_sigma_linear (FLAGSHIP 3D STAGE #2)
// Twin 3D Gaussian Bells (Shared Sigma) Slicing Cleanly into a Linear Seam
// ===========================================================================
function paintS29(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tLogR = on(b, 'logRatio', 48);
  const tQuad = on(b, 'quadTerms', 48);
  const tCancel = on(b, 'cancel', 44);
  const tLinRem = on(b, 'linearRem', 42);
  const tCut = on(b, 'linearCut', 54);

  // Top Algebraic Theater (y = 92..246, centered x = 960)
  g.tex(`\\log\\frac{p(x\\mid y=1)p(y=1)}{p(x\\mid y=0)p(y=0)} = -\\tfrac{1}{2}(x-\\textcolor{${P.cyan}}{\\mu_1})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}(x-\\textcolor{${P.cyan}}{\\mu_1}) + \\tfrac{1}{2}(x-\\textcolor{${P.coral}}{\\mu_0})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}(x-\\textcolor{${P.coral}}{\\mu_0}) + \\log\\frac{\\phi}{1-\\phi}`, 960, 98, 29, 'formula', {
    a: tLogR,
    write: tLogR,
  });

  // Row 2: Expanded quadratic terms + linear remainder
  const row2Spec = {
    latex: `= \\textcolor{${P.coral}}{-\\tfrac{1}{2}x^T\\Sigma^{-1}x} \\;\\textcolor{${P.cyan}}{+\\;\\tfrac{1}{2}x^T\\Sigma^{-1}x} \\;+\\; (\\textcolor{${P.cyan}}{\\mu_1}-\\textcolor{${P.coral}}{\\mu_0})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}x + c_0`,
  };
  const row2Y = 188;
  const row2Size = 36;
  g.tex(row2Spec.latex, 960, row2Y, row2Size, 'formula', {
    a: tQuad,
    write: tQuad,
    glow: 6 * tLinRem,
  });

  // Measure exact horizontal spans on Row 2 for surgical cancellation slashes & linear underline
  if (tCancel > 0 || tLinRem > 0) {
    const fullW = measureTex(row2Spec.latex, row2Size).width;
    const leftEdge = 960 - fullW * 0.5;
    const eqPrefixW = measureTex(`=`, row2Size).width + 16;
    const prefix1W = measureTex(`= -\\tfrac{1}{2}x^T\\Sigma^{-1}x`, row2Size).width;
    const prefix2W = measureTex(`= -\\tfrac{1}{2}x^T\\Sigma^{-1}x \\;+\\;\\tfrac{1}{2}x^T\\Sigma^{-1}x`, row2Size).width;

    const q1x0 = leftEdge + eqPrefixW;
    const q1x1 = leftEdge + prefix1W;
    const q2x0 = q1x1 + 14;
    const q2x1 = leftEdge + prefix2W;

    if (tCancel > 0) {
      g.line([q1x0 + 4, row2Y + 20, mix(q1x0 + 4, q1x1, tCancel), mix(row2Y + 20, row2Y - 22, tCancel)], P.gold, 3.6, tCancel, false, false, false, 12);
      g.line([q2x0 - 2, row2Y + 20, mix(q2x0 - 2, q2x1, tCancel), mix(row2Y + 20, row2Y - 22, tCancel)], P.gold, 3.6, tCancel, false, false, false, 12);
      const midCancelX = (q1x0 + q2x1) * 0.5;
      g.tex(`= 0`, midCancelX, row2Y + 52, 26, 'formula', {
        color: P.gold,
        a: tCancel * 0.95,
        glow: 8,
      });
    }

    if (tLinRem > 0) {
      const linX0 = q2x1 + 42;
      const linX1 = leftEdge + fullW;
      g.line([linX0, row2Y + 30, mix(linX0, linX1, tLinRem), row2Y + 30], P.gold, 3.0, tLinRem * 0.92, false, false, false, 10);
      safeText(g, 'Linear Boundary', (linX0 + linX1) * 0.5, row2Y + 58, 22, 'anchor', {
        color: P.gold,
        a: tLinRem * 0.95,
      });
    }
  }

  // Flagship 3D Twin-Gaussian Stage — smooth deterministic yaw glide settling completely by f=1200 (0 shimmer!)
  const camYaw = mix(-0.30, -0.20, onAt(b, 120, 1080));
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: 0.34,
    dist: 7.45,
    cx: 960,
    cy: 534,
    scale: 1240,
    target: [0, 0, 0.46],
  });

  const zScale = 5.5;
  drawTwinBells3D(g, cam, {
    mu0: BELL_MU0,
    mu1: BELL_MU1,
    s0: BELL_SIGMA_SHARED,
    s1: BELL_SIGMA_SHARED,
    zScale,
    h0: intro,
    h1: intro,
    bell0A: 0.74 * intro,
    bell1A: 0.74 * intro,
    gridA: 0.30 * intro,
    contourA: 0.80 * intro,
    nu: 24,
    nv: 22,
  });

  // Exact analytical linear boundary (shared Sigma, phi = 0.5) on floor & 3D intersection ridge
  const seam2D = traceDecisionBoundary2D(
    BELL_MU0,
    BELL_MU1,
    BELL_SIGMA_SHARED,
    BELL_SIGMA_SHARED,
    0.5,
    [-2.52, 2.52],
    [-2.02, 2.02],
    80,
  );
  const seamAlpha = Math.max(intro * 0.42, tCancel * 0.85, tCut);
  const seamProgress = Math.max(0.45 * intro, tCut, tCancel * 0.85);
  const nActive = Math.max(2, Math.floor(seam2D.length * seamProgress));
  const floorPts: Vec3[] = [];
  const ridgePts: Vec3[] = [];
  for (let i = 0; i < nActive; i++) {
    const [bx, by] = seam2D[i];
    floorPts.push([bx, by, 0.02]);
    const zVal = zScale * bivarGaussianPdf(bx, by, BELL_MU0, BELL_SIGMA_SHARED);
    ridgePts.push([bx, by, zVal + 0.025]);
  }

  if (seamAlpha > 0.05 && floorPts.length >= 2) {
    for (let i = 0; i < floorPts.length - 1; i += 2) {
      const f0 = cam.project(floorPts[i]);
      const f1 = cam.project(floorPts[Math.min(floorPts.length - 1, i + 2)]);
      const r0 = cam.project(ridgePts[i]);
      const r1 = cam.project(ridgePts[Math.min(ridgePts.length - 1, i + 2)]);
      if (f0.visible && f1.visible && r0.visible && r1.visible) {
        g.poly(
          [
            [f0.x, f0.y],
            [f1.x, f1.y],
            [r1.x, r1.y],
            [r0.x, r0.y],
          ],
          {fill: P.gold, a: seamAlpha * 0.20, fillAlpha: 1, main: false},
        );
      }
    }
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: seamAlpha, glow: 14, main: true});
    drawCurve3D(g, cam, floorPts, P.gold, {st: 4.4, a: seamAlpha, glow: 16, main: true});

    const tip = cam.project([seam2D[0][0], seam2D[0][1], 0.02]);
    if (tip.visible) {
      g.tex(`\\textcolor{${P.gold}}{p(y=1\\mid x) = 0.5}`, Math.min(1680, tip.x + 166), Math.min(816, tip.y + 24), 27, 'formula', {
        a: seamAlpha,
        glow: 8,
      });
    }
  }

  // 3D peak tags placed cleanly on outer shoulders
  const p0Top = cam.project([BELL_MU0[0], BELL_MU0[1], 1.76]);
  const p1Top = cam.project([BELL_MU1[0], BELL_MU1[1], 1.76]);
  if (p0Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.gold}}{\\Sigma})`, p0Top.x - 168, Math.max(312, p0Top.y + 18), 28, 'formula', {a: intro * 0.95});
  }
  if (p1Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma})`, p1Top.x + 176, Math.max(312, p1Top.y + 18), 28, 'formula', {a: intro * 0.95});
  }
}

// ===========================================================================
// SCENE 30 (A3S10): l05_30_separate_sigmas_quadratic (FLAGSHIP 3D STAGE #2)
// Separate Sigma_0 != Sigma_1 Morphing Linear Seam into Glowing Quadratic Curve
// ===========================================================================
function paintS30(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSep = on(b, 'sepSigmas', 44);
  const tDouble = on(b, 'doubleParams', 44);
  const tNoCan = on(b, 'noCancel', 46);
  const tKeepQ = on(b, 'keepQuad', 48);
  const tBend = on(b, 'bendCurve', 58);

  // Smooth continuous morph from shared Sigma (morph = 0) to distinct Sigma_0 != Sigma_1 (morph = 1)
  // Begins at sepSigmas (528) and finishes cleanly at f = 1320 (well before stableFrame 1500!)
  const morph = onAt(b, 528, 792);
  const curS0 = mixMat2(BELL_SIGMA_SHARED, BELL_SIGMA0_SEP, morph);
  const curS1 = mixMat2(BELL_SIGMA_SHARED, BELL_SIGMA1_SEP, morph);

  // Top Algebraic Theater with strict phaseSwap (ZERO ghost overlap)
  const [phase1A, phase2A] = phaseSwap(tNoCan);
  if (phase1A > 0.01) {
    g.tex(
      `x \\mid y=0 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.coral}}{\\mu_0},\\;\\textcolor{${P.coral}}{\\Sigma_0}\\right), \\qquad x \\mid y=1 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{\\mu_1},\\;\\textcolor{${P.purple}}{\\Sigma_1}\\right)`,
      960,
      118,
      37,
      'formula',
      {
        a: Math.max(intro * 0.45, tSep) * phase1A,
      },
    );
    safeText(g, 'Separate Covariances (QDA)', 960, 180, 22, 'gloss', {
      color: P.gloss,
      a: tSep * phase1A * 0.92,
    });
  }
  if (phase2A > 0.01) {
    g.tex(`\\tfrac{1}{2}\\,x^T\\!\\left(\\textcolor{${P.coral}}{\\Sigma_0^{-1}} - \\textcolor{${P.purple}}{\\Sigma_1^{-1}}\\right)x \\;+\\; w^T x + b = 0`, 960, 116, 41, 'formula', {
      a: phase2A,
      glow: 10 * Math.max(tKeepQ, tBend),
    });
    safeText(g, 'Quadratic Curve', 960, 182, 23, 'anchor', {
      color: P.gold,
      a: phase2A * 0.95,
    });
  }

  // Flagship 3D Stage — smooth deterministic yaw glide settling by f=1320 (0 shimmer on stableFrames!)
  const camYaw = mix(-0.20, -0.28, morph);
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: 0.34,
    dist: 7.65,
    cx: 792,
    cy: 534,
    scale: 1200,
    target: [0, 0, 0.46],
  });

  const zScale = 5.0;
  drawTwinBells3D(g, cam, {
    mu0: BELL_MU0,
    mu1: BELL_MU1,
    s0: curS0,
    s1: curS1,
    zScale,
    h0: intro,
    h1: intro,
    bell0A: 0.76 * intro,
    bell1A: 0.72 * intro,
    gridA: 0.30 * intro,
    contourA: 0.84 * intro,
    nu: 24,
    nv: 22,
  });

  // Live morphing analytical decision boundary: straight line -> glowing quadratic conic curve
  const seam2D = traceDecisionBoundary2D(
    BELL_MU0,
    BELL_MU1,
    curS0,
    curS1,
    0.5,
    [-2.52, 2.52],
    [-2.02, 2.02],
    92,
  );
  const seamA = Math.max(intro * 0.85, tBend);
  const floorPts: Vec3[] = [];
  const ridgePts: Vec3[] = [];
  for (const [bx, by] of seam2D) {
    floorPts.push([bx, by, 0.02]);
    const zVal = zScale * bivarGaussianPdf(bx, by, BELL_MU0, curS0);
    ridgePts.push([bx, by, zVal + 0.025]);
  }

  if (floorPts.length >= 2) {
    for (let i = 0; i < floorPts.length - 1; i += 2) {
      const f0 = cam.project(floorPts[i]);
      const f1 = cam.project(floorPts[Math.min(floorPts.length - 1, i + 2)]);
      const r0 = cam.project(ridgePts[i]);
      const r1 = cam.project(ridgePts[Math.min(ridgePts.length - 1, i + 2)]);
      if (f0.visible && f1.visible && r0.visible && r1.visible) {
        g.poly(
          [
            [f0.x, f0.y],
            [f1.x, f1.y],
            [r1.x, r1.y],
            [r0.x, r0.y],
          ],
          {fill: P.gold, a: seamA * 0.22, fillAlpha: 1, main: false},
        );
      }
    }
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: seamA, glow: 14, main: true});
    drawCurve3D(g, cam, floorPts, P.gold, {st: 4.8, a: seamA, glow: 18, main: true});
  }

  // 3D peak labels reflecting separate Sigmas
  const p0Top = cam.project([BELL_MU0[0], BELL_MU0[1], 2.18]);
  const p1Top = cam.project([BELL_MU1[0], BELL_MU1[1], 1.30]);
  if (p0Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.coral}}{\\Sigma_0})`, p0Top.x - 42, Math.max(242, p0Top.y - 26), 27, 'formula', {
      a: intro * 0.95,
    });
  }
  if (p1Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.purple}}{\\Sigma_1})`, p1Top.x + 56, Math.max(276, p1Top.y - 28), 27, 'formula', {
      a: intro * 0.95,
    });
  }

  // Right-Side Compact Parameter-Cost Contrast (borderless gradRect bars)
  if (tDouble > 0) {
    const bx = 1492;
    const maxW = 316;
    safeText(g, 'Covariance Params', bx, 336, 22, 'anchor', {
      color: P.gloss,
      a: tDouble,
      align: 'left',
      weight: 700,
    });

    const y1 = 386;
    g.tex(`\\text{Shared } \\Sigma`, bx, y1, 23, 'formula', {
      color: P.gold,
      a: tDouble,
      align: 'left',
    });
    g.gradRect([bx, y1 + 18, maxW * 0.5 * tDouble, 26], P.gold, P.orange, {
      a: tDouble * 0.9,
      line: P.gold,
      st: 1.2,
      main: true,
    });
    g.text('1×', bx + maxW * 0.5 + 14, y1 + 31, 22, 'number', {
      color: P.gold,
      a: tDouble,
      align: 'left',
      weight: 700,
    });

    const y2 = 492;
    g.tex(`\\Sigma_0,\\; \\Sigma_1`, bx, y2, 23, 'formula', {
      color: P.purple,
      a: tDouble,
      align: 'left',
    });
    g.gradRect([bx, y2 + 18, maxW * tDouble, 26], P.coral, P.purple, {
      a: tDouble * 0.95,
      line: P.purple,
      st: 1.2,
      glow: 10 * tDouble,
      main: true,
    });
    g.text('2×', bx + maxW + 14, y2 + 31, 22, 'number', {
      color: P.coral,
      a: tDouble,
      align: 'left',
      weight: 700,
    });
    safeText(g, '2× Parameters', bx, y2 + 78, 21, 'gloss', {
      color: P.coral,
      a: tDouble * 0.92,
      align: 'left',
    });
  }
}

// ===========================================================================
// Act 3 Registry & Export
// ===========================================================================
const scenes: Record<string, Draw> = {
  l05_21_gda_model_equations: paintS21,
  l05_22_joint_log_likelihood: paintS22,
  l05_23_indicator_function_phi: paintS23,
  l05_24_mle_means_mu0_mu1: paintS24,
  l05_25_mle_shared_covariance: paintS25,
  l05_26_intuition_vs_rigorous_mle: paintS26,
  l05_27_gda_mle_formulas_card: paintS27,
  l05_28_gda_vs_logreg_visual_race: paintS28,
  l05_29_why_shared_sigma_linear: paintS29,
  l05_30_separate_sigmas_quadratic: paintS30,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
