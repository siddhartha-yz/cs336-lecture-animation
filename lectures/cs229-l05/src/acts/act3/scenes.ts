// Stanford CS229 Lecture 5 · Act 3 (Scenes 21–30):
// Gaussian Discriminant Analysis (GDA) Model, Joint Log-Likelihood, Closed-Form MLEs
// (Indicator Function phi, Means mu_0 & mu_1, Pooled Shared Sigma), Intuition vs Calculus Proof,
// Scholarly #F2F1EC GDA MLE Reference Sheet (#27), GDA vs Logistic Regression Same-Dataset Race (#28),
// Flagship 3D Twin Gaussian Bells: Shared Sigma Linear Seam (#29) vs Separate Sigmas Quadratic Boundary (#30).
// 100% Refined 3B1B Cinema v3 (VISUAL_CONSTITUTION_v3 compliant: 16+1 palette, zero PPT cards, zero hard cuts).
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
import {texWithGloss} from '../../instruments';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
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

/** Draw twin 3D bivariate Gaussian bells with unified painter sorting, floor contours, and seam curve. */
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
    yMaxScreen = 840,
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
// Cinema 3D Stage #2 Curtain-Raiser: Twin Shared-Sigma Bells + 3-Line GDA Model
// ===========================================================================
function paintS21(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.45);
  const tBern = on(b, 'bern', 42);
  const tPmf = on(b, 'pmf', 44);
  const tC0 = on(b, 'class0', 42);
  const tC1 = on(b, 'class1', 42);
  const tFour = on(b, 'fourParams', 40);
  const tShared = on(b, 'sharedSigma', 44);

  // Subtle living orbital camera for the left 3D stage (framed cleanly within x in [48..980], y <= 795)
  const orbitYaw = -0.26 + 0.08 * Math.sin((b.frame / 2110) * Math.PI * 1.4);
  const cam = makeCam3D({
    yaw: orbitYaw,
    pitch: 0.38,
    dist: 7.6,
    cx: 520,
    cy: 490,
    scale: 880,
    target: [0, 0, 0.48],
  });

  // Left 3D Stage: two identically shaped & oriented Gaussian bells rising at mu_0 and mu_1
  const h0 = ease(clamp((b.frame - 900) / 72));
  const h1 = ease(clamp((b.frame - 1266) / 72));
  // Subtle silhouette grid from f=0 so stage is immediately alive and passes bounds check cleanly
  drawTwinBells3D(g, cam, {
    mu0: BELL_MU0,
    mu1: BELL_MU1,
    s0: BELL_SIGMA_SHARED,
    s1: BELL_SIGMA_SHARED,
    zScale: 5.5,
    h0: Math.max(0.08 * intro, h0),
    h1: Math.max(0.08 * intro, h1),
    bell0A: mix(0.22, 0.78, h0) * intro,
    bell1A: mix(0.22, 0.78, h1) * intro,
    gridA: 0.30 * intro,
    contourA: 0.80 * intro,
    nu: 20,
    nv: 18,
  });

  // Floating 3D labels above peaks
  const top0 = cam.project([BELL_MU0[0], BELL_MU0[1], 1.72]);
  const top1 = cam.project([BELL_MU1[0], BELL_MU1[1], 1.72]);
  if (top0.visible && tC0 > 0) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\, \\textcolor{${P.gold}}{\\Sigma})`, top0.x - 16, Math.max(82, top0.y - 26), 27, 'formula', {
      a: tC0,
      color: P.white,
    });
  }
  if (top1.visible && tC1 > 0) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\, \\textcolor{${P.gold}}{\\Sigma})`, top1.x + 18, Math.max(82, top1.y - 26), 27, 'formula', {
      a: tC1,
      color: P.white,
    });
  }

  // Subtle vertical hairline separating 3D stage and algebraic specification (no card!)
  g.line([1015, 118, 1015, 768], P.axis, 1.2, intro * 0.32, false, false);

  // Right Algebraic Stage: Three-line GDA generative specification
  const rx = 1072;

  // Line 1: Bernoulli prior + PMF + compact Bernoulli prior proportion bar
  g.tex(`y \\sim \\operatorname{Bernoulli}(\\textcolor{${P.gold}}{\\phi})`, rx, 174, 38, 'formula', {
    align: 'left',
    a: tBern,
    write: tBern,
  });
  g.tex(
    `p(y) = \\textcolor{${P.gold}}{\\phi}^{y}\\,(1 - \\textcolor{${P.gold}}{\\phi})^{1 - y}`,
    rx + 26,
    244,
    30,
    'formula',
    {
      align: 'left',
      a: tPmf * 0.92,
      write: tPmf,
    },
  );

  // Compact luminous prior split bar (1 - phi coral vs phi cyan)
  const barX = rx + 26;
  const barY = 294;
  const barW = 540;
  const barH = 22;
  const phiW = barW * GDA_FIT.phi;
  if (tPmf > 0) {
    g.gradRect([barX, barY, barW - phiW - 3, barH], P.coral, P.orange, {
      a: tPmf * 0.85,
      line: P.coral,
      st: 1.2,
      main: true,
    });
    g.gradRect([barX + barW - phiW + 3, barY, phiW - 3, barH], P.blue, P.cyan, {
      a: tPmf * 0.85,
      line: P.cyan,
      st: 1.2,
      glow: 8,
      main: true,
    });
    g.tex(`1 - \\phi`, barX + (barW - phiW) * 0.5, barY + 42, 22, 'formula', {
      color: P.coral,
      a: tPmf * 0.9,
    });
    g.tex(`\\phi`, barX + barW - phiW * 0.5, barY + 42, 22, 'formula', {
      color: P.cyan,
      a: tPmf * 0.9,
    });
  }

  // Line 2: Class-0 Gaussian density
  g.tex(
    `x \\mid y = 0 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.coral}}{\\mu_0},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
    rx,
    438,
    38,
    'formula',
    {
      align: 'left',
      a: tC0,
      write: tC0,
    },
  );

  // Line 3: Class-1 Gaussian density
  g.tex(
    `x \\mid y = 1 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{\\mu_1},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
    rx,
    548,
    38,
    'formula',
    {
      align: 'left',
      a: tC1,
      write: tC1,
    },
  );

  // Golden shared-Sigma bracket connecting Line 2 & Line 3 on their right edge
  if (tShared > 0) {
    const bx = 1605;
    drawBracket(g, bx, 422, 564, 'right', {
      color: P.gold,
      st: 3.0,
      a: tShared,
      hook: 18,
      glow: 10,
      main: true,
    });
    g.line([bx + 2, 493, bx + 42, 493], P.gold, 2.4, tShared, false, false, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\text{Same } \\Sigma}`, bx + 54, 476, 26, 'formula', {
      align: 'left',
      a: tShared,
      glow: 6,
    });
    safeText(g, '两类共享同一协方差', bx + 54, 514, 21, 'gloss', {
      color: P.gold,
      a: tShared * 0.92,
      align: 'left',
    });
  }

  // Four-parameter summary line below
  if (tFour > 0) {
    g.line([rx, 632, 1790, 632], P.axis, 1.2, tFour * 0.45);
    g.tex(
      `\\Theta = \\left(\\textcolor{${P.gold}}{\\phi},\\; \\textcolor{${P.coral}}{\\mu_0},\\; \\textcolor{${P.cyan}}{\\mu_1},\\; \\textcolor{${P.gold}}{\\Sigma}\\right)`,
      rx + 320,
      698,
      36,
      'formula',
      {
        a: tFour,
        write: tFour,
        glow: 6 * tShared,
      },
    );
    safeText(g, '标量先验 · 两个 n 维均值 · 共享 n×n 协方差', rx + 320, 756, 21, 'gloss', {
      color: P.gloss,
      a: tFour * 0.9,
    });
  }

  // Bottom understated bilingual anchors
  bilingualAnchor(g, 'GDA Generative Model', '高斯判别分析设定', 490, 834, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Shared Covariance Σ', '共享协方差矩阵', 1420, 834, Math.max(intro * 0.55, tShared), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 22 (A3S02): l05_22_joint_log_likelihood
// Joint Log-Likelihood Expansion & Zero-Iteration Calculus Path
// ===========================================================================
function paintS22(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6});
  const intro = b.intro(0.45);
  const tParams = on(b, 'params', 36);
  const tJoint = on(b, 'joint', 46);
  const tProd = on(b, 'prod', 42);
  const tExpand = on(b, 'expand', 48);
  const tDeriv = on(b, 'deriv', 40);
  const tClosed = on(b, 'closed', 36);

  // Top-center unified Joint Log-Likelihood equation (Row 1) + subtle architectural accent rule
  g.line([230, 212, 1690, 212], P.purple, 1.4, intro * 0.36, false, true);
  g.tex(
    `\\ell\\!\\left(\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma}\\right) = \\log \\prod_{i=1}^{m} p\\!\\left(\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.gold}}{y^{(i)}};\\, \\phi, \\mu_0, \\mu_1, \\Sigma\\right)`,
    960,
    154,
    39,
    'formula',
    {
      a: Math.max(intro * 0.35, tJoint),
      write: tJoint,
      glow: 6 * tProd,
    },
  );

  // Expanded factored form (Row 2)
  g.tex(
    `= \\log \\prod_{i=1}^{m} \\textcolor{${P.purple}}{p\\!\\left(x^{(i)} \\mid y^{(i)};\\, \\mu_0, \\mu_1, \\Sigma\\right)}\\,\\textcolor{${P.gold}}{p\\!\\left(y^{(i)};\\, \\phi\\right)}`,
    960,
    296,
    38,
    'formula',
    {
      a: tExpand,
      write: tExpand,
      glow: 6 * tExpand,
    },
  );

  // Subtle factor annotations under Row 2
  if (tExpand > 0) {
    drawBracket(g, 830, 344, 344, 'left', {a: 0}); // noop guard
    // Glowing underline bars for Gaussian factor vs Bernoulli factor
    g.line([676, 352, 1184, 352], P.purple, 2.6, tExpand * 0.85, false, false, false, 6);
    safeText(g, '多元高斯类条件密度', 930, 382, 21, 'gloss', {color: P.purple, a: tExpand * 0.92});
    g.line([1208, 352, 1384, 352], P.gold, 2.6, tExpand * 0.85, false, false, false, 6);
    safeText(g, '伯努利先验', 1296, 382, 21, 'gloss', {color: P.gold, a: tExpand * 0.92});
  }

  // Real training set (x^(i), y^(i)) luminous sample ribbon across the middle (y = 446..504, main: true)
  const ribY = 468;
  const ribLeft = 186;
  const ribRight = 1734;
  const nShow = 12;
  const stepX = (ribRight - ribLeft) / (nShow - 1);
  // Subtle baseline track linking training pairs
  g.line([ribLeft - 24, ribY, ribRight + 24, ribY], P.axis, 1.5, intro * 0.45, false, true);
  for (let i = 0; i < nShow; i++) {
    const pt = SCAN_ORDER[i];
    const cx = ribLeft + i * stepX;
    const isPos = pt.y === 1;
    const col = isPos ? P.cyan : P.coral;
    const itemA = ease(clamp((b.frame - (40 + i * 10)) / 30)) * intro;
    if (itemA <= 0) continue;
    // Vertical data micro-bar representing feature x^(i) + glowing label dot
    const barH = 16 + pt.x[0] * 6.5;
    g.gradRect([cx - 10, ribY - barH - 6, 20, barH], col, isPos ? P.blue : P.orange, {
      dir: 'y',
      a: itemA * mix(0.55, 0.92, tProd),
      line: col,
      st: 1.2,
      glow: tProd > 0.2 ? 6 * tProd : 0,
      main: true,
    });
    drawGlowDot(g, cx, ribY + 18, 6.2, col, {a: itemA, glow: 7});
    g.tex(`(${pt.x[0].toFixed(1)},\\,${pt.y})`, cx, ribY + 46, 20, 'number', {
      color: P.gloss,
      a: itemA * 0.85,
    });
  }

  // Lower 3-Stage Calculus Pipeline (y = 588..768, open borderless vector geometry with gradRect accents, NO g.glass!)
  const pipeY = 676;
  const stageA = Math.max(intro * 0.48, tParams * 0.72, tDeriv);
  const c1x = 348;
  const c2x = 960;
  const c3x = 1568;

  // Stage 1: Log converts product to sum
  const s1Active = Math.max(0.45, tDeriv);
  g.gradRect([c1x - 178, pipeY - 62, 356, 6], P.blue, P.cyan, {
    a: stageA * s1Active,
    line: P.cyan,
    st: 1,
    glow: 8 * tDeriv,
    main: true,
  });
  g.tex(`\\log\\prod_{i=1}^{m} \\;\\longrightarrow\\; \\sum_{i=1}^{m}\\log`, c1x, pipeY - 12, 30, 'formula', {
    color: P.cyan,
    a: stageA * s1Active,
  });
  safeText(g, '取对数化连乘为求和', c1x, pipeY + 46, 22, 'gloss', {
    color: P.gloss,
    a: stageA * s1Active,
  });

  // Bezier connector 1 -> 2
  g.bezier([c1x + 196, pipeY - 10], [c1x + 260, pipeY - 34], [c2x - 270, pipeY - 34], [c2x - 208, pipeY - 10], P.gold, {
    st: 2.8,
    a: stageA * Math.max(0.45, tDeriv),
    t: Math.max(0.35, tDeriv),
    arrow: true,
    glow: 8 * tDeriv,
    main: true,
  });

  // Stage 2: Set partial gradients to 0
  const s2Active = Math.max(0.42, tDeriv);
  g.gradRect([c2x - 196, pipeY - 62, 392, 6], P.gold, P.orange, {
    a: stageA * s2Active,
    line: P.gold,
    st: 1,
    glow: 10 * tDeriv,
    main: true,
  });
  g.tex(
    `\\nabla_{\\phi,\\,\\mu_0,\\,\\mu_1,\\,\\Sigma}\\,\\ell = 0`,
    c2x,
    pipeY - 12,
    32,
    'formula',
    {
      color: P.gold,
      a: stageA * s2Active,
      write: tDeriv > 0 ? tDeriv : 1,
      glow: 8 * tDeriv,
    },
  );
  safeText(g, '对四组参数求偏导置零', c2x, pipeY + 46, 22, 'gloss', {
    color: P.gloss,
    a: stageA * s2Active,
  });

  // Bezier connector 2 -> 3
  g.bezier([c2x + 210, pipeY - 10], [c2x + 272, pipeY - 34], [c3x - 262, pipeY - 34], [c3x - 196, pipeY - 10], P.green, {
    st: 2.8,
    a: stageA * Math.max(0.42, tClosed),
    t: Math.max(0.35, tClosed),
    arrow: true,
    glow: 10 * tClosed,
    main: true,
  });

  // Stage 3: Exact Closed-Form Solution (0 iterations)
  const s3Active = Math.max(0.40, tClosed);
  g.gradRect([c3x - 182, pipeY - 62, 364, 6], P.green, P.cyan, {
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
    31,
    'formula',
    {
      a: stageA * s3Active,
      write: tClosed > 0 ? tClosed : 1,
      glow: 10 * tClosed,
    },
  );
  safeText(g, '一步闭式解析解 · 0 轮迭代', c3x, pipeY + 46, 22, 'anchor', {
    color: P.green,
    a: stageA * s3Active,
  });
  // Clean open footer track anchoring the 3-stage calculus flow
  g.line([c1x - 178, pipeY + 76, c3x + 182, pipeY + 76], P.axis, 1.2, stageA * 0.38, false, true);

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Joint Log-Likelihood', '联合对数似然', 490, 836, intro * 0.92, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Closed-Form MLE', '闭式极大似然解', 1430, 836, Math.max(intro * 0.55, tClosed), {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 23 (A3S03): l05_23_indicator_function_phi (SHOWCASE #1)
// Indicator Function 1{y^(i)=1} Scanner & Prior MLE phi = 7 / 16 = 0.4375
// ===========================================================================
function paintS23(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
  const intro = b.intro(0.45);
  const tInd = on(b, 'indicator', 42);
  const tTrue = on(b, 'trueOne', 34);
  const tFalse = on(b, 'falseZero', 34);
  const tPhi = on(b, 'formulaPhi', 44);
  const tSum = on(b, 'sumTerm', 40);
  const tCoin = on(b, 'coin', 40);
  const tRatio = on(b, 'ratio', 36);

  // Continuous floating-point scan beam sweeping across 16 samples during [340..1240]
  const scanT = ease(clamp((b.frame - 340) / 860));

  // Left Stage: 16 training samples in a clean 2-row × 8-column illuminated scanner array (x = 96..920)
  const leftX0 = 114;
  const colStep = 104;
  const rowY = [278, 512];
  const baselineOffset = 72;

  // Horizontal scan tracks for the two rows (main: true)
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

    // Smooth activation progress for sample idx as floating-point scanT passes it
    const itemProg = ease(clamp((scanT * 16 - idx) / 1.15));
    if (isPos) runningPos += itemProg;

    // Sample badge marker (vector dot/ring — NO grey box!)
    if (isPos) {
      drawGlowDot(g, cx, cy, 15, P.cyan, {a: intro * mix(0.62, 1, itemProg), glow: 8 + 8 * itemProg, main: true});
    } else {
      drawRing(g, cx, cy, 15, P.coral, {st: 3.2, a: intro * mix(0.62, 0.92, itemProg), glow: 6, main: true});
      g.dot(cx, cy, 5.5, P.coral, intro * 0.5, false, 0);
    }

    // Real sample label y=1 / y=0 above marker
    g.text(isPos ? '1' : '0', cx, cy - 34, 21, 'number', {
      color: isPos ? P.cyan : P.coral,
      a: intro * 0.92,
      weight: 700,
    });

    // Indicator output pulse below marker
    if (itemProg > 0.01) {
      const baseLineY = cy + baselineOffset;
      if (isPos) {
        const barH = 44 * itemProg;
        g.gradRect([cx - 11, baseLineY - barH, 22, barH], P.cyan, P.blue, {
          dir: 'y',
          a: itemProg * 0.92,
          line: P.lightCyan,
          st: 1.2,
          glow: 10 * itemProg,
          main: true,
        });
        g.text('+1', cx, baseLineY + 26, 22, 'number', {
          color: P.cyan,
          a: itemProg,
          weight: 700,
        });
      } else {
        g.line([cx - 12, baseLineY - 2, cx + 12, baseLineY - 2], P.coral, 2.4, itemProg * 0.55);
        g.text('0', cx, baseLineY + 26, 21, 'number', {
          color: P.axis,
          a: itemProg * 0.85,
        });
      }
    }
  }

  // Smooth floating-point golden scanner beam gliding along the active row
  if (scanT > 0.005 && scanT < 0.995) {
    const posF = scanT * 16;
    const isRow0 = posF < 8;
    const beamRow0A = 1 - ease(clamp((posF - 7.6) / 0.5));
    const beamRow1A = ease(clamp((posF - 7.9) / 0.5)) * (1 - ease(clamp((scanT - 0.94) / 0.06)));
    const x0 = mix(leftX0 - 20, leftX0 + 7 * colStep + 20, clamp(posF / 8));
    const x1 = mix(leftX0 - 20, leftX0 + 7 * colStep + 20, clamp((posF - 8) / 8));
    if (beamRow0A > 0.01) {
      g.line([x0, rowY[0] - 52, x0, rowY[0] + baselineOffset + 12], P.gold, 3.0, beamRow0A * 0.92, false, false, false, 14);
    }
    if (beamRow1A > 0.01 && !isRow0) {
      g.line([x1, rowY[1] - 52, x1, rowY[1] + baselineOffset + 12], P.gold, 3.0, beamRow1A * 0.92, false, false, false, 14);
    }
  }

  // Live Proportion Accumulator Strip below Left Array (y = 678..748)
  const accX = leftX0 - 20;
  const accW = 7 * colStep + 40;
  const accY = 682;
  const accH = 30;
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
  safeText(g, `正类计数 ${posDisplay} / 16  =  ${ratioDisplay}`, accX + accW * 0.5, accY + 62, 24, 'number', {
    color: P.gold,
    a: intro * Math.max(0.5, scanT),
    weight: 700,
  });

  // Subtle vertical divider
  g.line([970, 118, 970, 772], P.axis, 1.2, intro * 0.30);

  // Right Stage: Indicator Function Definition + Hero phi MLE + Coin Bias Analogy
  const rx = 1415;

  // Top-right: Indicator definition (pure English inside g.tex, ZERO CJK!)
  g.tex(
    `\\mathbf{1}\\{\\text{True}\\} = \\textcolor{${P.cyan}}{1}, \\qquad \\mathbf{1}\\{\\text{False}\\} = \\textcolor{${P.coral}}{0}`,
    rx,
    182,
    36,
    'formula',
    {
      a: Math.max(intro * 0.25, tInd),
      write: tInd,
      glow: 6 * Math.max(tTrue, tFalse),
    },
  );
  safeText(g, '指示函数 · 条件为真输出 1，为假输出 0', rx, 242, 22, 'gloss', {
    color: P.gloss,
    a: tInd * 0.92,
  });

  // Center-right: Hero Prior MLE Formula
  g.tex(
    `\\textcolor{${P.gold}}{\\phi} = \\frac{1}{m}\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}`,
    rx,
    404,
    50,
    'formula',
    {
      a: tPhi,
      write: tPhi,
      glow: 10 * tSum,
    },
  );

  // Subtle highlight underline under indicator term at sumTerm (plus open right-stage baseline)
  g.line([1075, 470, 1755, 470], P.axis, 1.2, Math.max(intro * 0.25, tPhi * 0.42), false, true);
  if (tSum > 0) {
    g.line([rx + 18, 470, rx + 266, 470], P.cyan, 2.6, tSum * 0.88, false, true, false, 8);
    safeText(g, '统计所有恶性正类样本个数', rx + 142, 502, 21, 'gloss', {
      color: P.cyan,
      a: tSum * 0.92,
    });
  }

  // Lower-right: Minimalist Coin Bias Frequency Gauge (y = 602..742)
  if (tCoin > 0) {
    const gx0 = 1075;
    const gx1 = 1755;
    const gy = 656;
    const markerX = mix(gx0, gx1, GDA_FIT.phi);

    // Open axis [0, 1] with luminous gold marker at phi = 0.4375
    g.line([gx0, gy, gx1, gy], P.gloss, 2.4, tCoin * 0.85, false, true);
    for (const [val, lbl] of [[0, '0'], [0.5, '0.5'], [1, '1']] as const) {
      const tx = mix(gx0, gx1, val);
      g.line([tx, gy - 8, tx, gy + 8], P.gloss, 1.8, tCoin * 0.8);
      g.text(lbl, tx, gy + 30, 21, 'number', {color: P.gloss, a: tCoin * 0.88});
    }
    // Luminous filled span [0 .. phi]
    g.gradRect([gx0, gy - 14, markerX - gx0, 28], P.gold, P.cyan, {
      a: tCoin * 0.78,
      line: P.gold,
      st: 1.4,
      glow: 10 * tRatio,
      main: true,
    });
    // Coin disc emblem at markerX
    drawRing(g, markerX, gy - 46, 20, P.gold, {st: 2.8, a: tCoin, glow: 10});
    g.tex(`\\phi = 0.44`, markerX + 94, gy - 46, 26, 'formula', {
      color: P.gold,
      a: tCoin * Math.max(0.65, tRatio),
      align: 'left',
    });
    safeText(g, '类比抛硬币正面频率 · 正类样本占比', rx, gy + 74, 22, 'gloss', {
      color: P.gold,
      a: tCoin * 0.92,
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Indicator Function 1{·}', '指示函数扫描', 515, 836, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Prior MLE · φ = Positive Fraction', '先验极大似然估计', 1415, 836, Math.max(intro * 0.55, tPhi), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 24 (A3S04): l05_24_mle_means_mu0_mu1
// Luminous Centroid Filaments for mu_0 (Benign) and mu_1 (Malignant)
// ===========================================================================
function paintS24(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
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
    x0: 138,
    y0: 742,
    x1: 892,
    y1: 146,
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
    a0: intro,
    a1: intro * class1Dim,
    radius: 8.5,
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
      g.line([sx, sy, ex, ey], P.coral, 2.0, tAvg * 0.62, false, false, false, 6);
    }
    drawRing(g, m0x, m0y, 17, P.coral, {st: 3.0, a: tAvg, glow: 12});
    drawGlowDot(g, m0x, m0y, 8.5, P.coral, {a: tAvg, glow: 14, coreRatio: 0.48});
    g.tex(`\\textcolor{${P.coral}}{\\mu_0}`, m0x - 42, m0y + 34, 30, 'formula', {a: tAvg, glow: 8});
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
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, m1x + 42, m1y + 34, 30, 'formula', {a: tMu1, glow: 8});
  }

  // Subtle vertical divider
  g.line([966, 124, 966, 766], P.axis, 1.2, intro * 0.28);

  // Right Algebraic Stage: Aligned mu_0 and mu_1 MLE formulas
  const rx = 1418;

  // Formula 1: Negative class mean mu_0
  g.tex(
    `\\textcolor{${P.coral}}{\\mu_0} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.coral}}{y^{(i)} = 0}\\right\\}\\,\\textcolor{${P.white}}{x^{(i)}}}{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.coral}}{y^{(i)} = 0}\\right\\}}`,
    rx,
    274,
    46,
    'formula',
    {
      a: tMu0,
      write: tMu0,
      glow: 6 * Math.max(tDenom, tNumer),
    },
  );

  // Clean non-overlapping callout tracks: numerator highlight ABOVE (y = 148), denominator highlight BELOW (y = 398)
  if (tNumer > 0) {
    g.line([rx - 148, 174, rx + 244, 174], P.gold, 2.2, tNumer * 0.85, false, true, false, 6);
    safeText(g, '分子：只累加良性样本特征向量 x', rx + 48, 142, 22, 'gloss', {
      color: P.gold,
      a: tNumer * 0.95,
    });
  }
  if (tDenom > 0) {
    g.line([rx - 102, 376, rx + 198, 376], P.coral, 2.2, tDenom * 0.85, false, true, false, 6);
    safeText(g, `分母：良性样本总数 = ${GDA_FIT.c0}`, rx + 48, 412, 22, 'gloss', {
      color: P.coral,
      a: tDenom * 0.95,
    });
  }

  // Subtle horizontal divider between mu_0 and mu_1
  g.line([1048, 466, 1796, 466], P.axis, 1.2, Math.max(intro * 0.25, tMu0 * 0.42), false, true);

  // Formula 2: Positive class mean mu_1
  g.tex(
    `\\textcolor{${P.cyan}}{\\mu_1} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}\\,\\textcolor{${P.white}}{x^{(i)}}}{\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${P.cyan}}{y^{(i)} = 1}\\right\\}}`,
    rx,
    598,
    46,
    'formula',
    {
      a: tMu1,
      write: tMu1,
      glow: 8 * tMu1,
    },
  );
  if (tMu1 > 0) {
    safeText(g, `正类质心 · 恶性样本总数 = ${GDA_FIT.c1}`, rx + 48, 720, 22, 'gloss', {
      color: P.cyan,
      a: tMu1 * 0.92,
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Class-0 Centroid μ₀', '负类特征质心', 498, 836, Math.max(intro * 0.65, tBenign), {
    size: 22,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Empirical Class Means', '样本均值闭式解', 1418, 836, Math.max(intro * 0.55, tMu0), {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 25 (A3S05): l05_25_mle_shared_covariance
// Centering Residuals x^(i) - mu_{y^(i)} to Origin & Fitting Pooled Sigma
// ===========================================================================
function paintS25(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
  const intro = b.intro(0.45);
  const tForm = on(b, 'covFormula', 50);
  const tSub = on(b, 'subscriptNote', 38);
  const tMu0 = on(b, 'subMu0', 40);
  const tMu1 = on(b, 'subMu1', 40);
  const tTrans = on(b, 'translate', 84);
  const tFit = on(b, 'fitEllipse', 54);
  const tBack = on(b, 'sharedBack', 50);

  // Top Unified Formula (centered x = 960, y = 104)
  g.tex(`\\textcolor{${P.gold}}{\\Sigma} = \\frac{1}{m}\\sum_{i=1}^{m}\\left(x^{(i)} - \\textcolor{${P.gold}}{\\mu_{y^{(i)}}}\\right)\\left(x^{(i)} - \\textcolor{${P.gold}}{\\mu_{y^{(i)}}}\\right)^T`, 960, 106, 42, 'formula', {
    a: Math.max(intro * 0.35, tForm),
    write: tForm,
    glow: 8 * tSub,
  });
  if (tSub > 0) {
    safeText(g, '每条样本减去自身所属类别均值：y=0 减 μ₀，y=1 减 μ₁', 960, 188, 22, 'gloss', {
      color: P.gold,
      a: tSub * 0.94,
    });
  }

  // Left Coordinate Stage: Original Feature Space with Centroids & Residual Vectors
  const axL = createAxes2D({
    x0: 118,
    y0: 752,
    x1: 834,
    y1: 238,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });

  // Residual deviation vectors from mu_0 (coral) and mu_1 (cyan)
  const lM0x = axL.px(GDA_FIT.mu0[0]);
  const lM0y = axL.py(GDA_FIT.mu0[1]);
  const lM1x = axL.px(GDA_FIT.mu1[0]);
  const lM1y = axL.py(GDA_FIT.mu1[1]);

  for (const pt of TUMOR_DATA) {
    const sx = axL.px(pt.x[0]);
    const sy = axL.py(pt.x[1]);
    if (pt.y === 0 && tMu0 > 0) {
      g.line([lM0x, lM0y, mix(lM0x, sx, tMu0), mix(lM0y, sy, tMu0)], P.coral, 1.9, tMu0 * 0.65, true);
    } else if (pt.y === 1 && tMu1 > 0) {
      g.line([lM1x, lM1y, mix(lM1x, sx, tMu1), mix(lM1y, sy, tMu1)], P.cyan, 1.9, tMu1 * 0.65, true);
    }
  }
  drawTumorScatter(g, axL, {a0: intro, a1: intro, radius: 7.5, glow: 7, main: true});
  drawGlowDot(g, lM0x, lM0y, 9, P.coral, {a: intro, glow: 12, coreRatio: 0.45});
  drawGlowDot(g, lM1x, lM1y, 9, P.cyan, {a: intro, glow: 12, coreRatio: 0.45});
  g.tex(`\\textcolor{${P.coral}}{\\mu_0}`, lM0x - 32, lM0y + 30, 24, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, lM1x + 34, lM1y + 30, 24, 'formula', {a: intro});

  // At sharedBack: stamp identical shared golden Sigma ellipses onto BOTH mu_0 and mu_1!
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

  // Center translation bridge arrow (x = 874..1046, y = 492)
  const bridgeA = Math.max(intro * 0.42, tTrans);
  g.bezier([872, 492], [928, 466], [992, 466], [1048, 492], P.gold, {
    st: 3.0,
    a: bridgeA,
    t: Math.max(0.3, tTrans),
    arrow: true,
    glow: 10 * tTrans,
    main: true,
  });
  g.tex(`x^{(i)} - \\mu_{y^{(i)}}`, 960, 444, 24, 'formula', {
    color: P.gold,
    a: bridgeA,
  });

  // Right Coordinate Stage: Origin-Centered Pooled Residual Space ([-2.5, 2.5] × [-2.5, 2.5])
  const axR = createAxes2D({
    x0: 1086,
    y0: 752,
    x1: 1802,
    y1: 238,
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

  // Smoothly gliding residual points: start offset at +/- cluster shift and glide right onto (0,0) at tTrans!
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
      drawRing(g, sx, sy, 7.5, P.coral, {st: 2.6, a: ptA, glow: 6, main: true});
    } else {
      drawGlowDot(g, sx, sy, 7.5, P.cyan, {a: ptA, glow: 7, main: true});
    }
    if (tTrans > 0.25) {
      g.line([ox, oy, sx, sy], pt.y === 0 ? P.coral : P.cyan, 1.3, (tTrans - 0.25) * 0.42);
    }
  }

  // Fitted pooled golden covariance ellipse + principal eigenvector axes at origin!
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
    g.tex(`\\textcolor{${P.gold}}{\\Sigma}`, axR.px(1.55), axR.py(1.45), 34, 'formula', {
      a: tFit,
      glow: 10,
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Subtract Own Mean μ', '各自去均值', 476, 836, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Pooled Covariance Σ', '原点叠合共享协方差', 1444, 836, Math.max(intro * 0.55, tFit), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 26 (A3S06): l05_26_intuition_vs_rigorous_mle
// Converging Dual Streams (Intuition vs Calculus Proof) + Zero-Iteration Speed
// ===========================================================================
function paintS26(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6});
  const intro = b.intro(0.45);
  const tIntu = on(b, 'intuition', 40);
  const tNot = on(b, 'notProof', 38);
  const tRig = on(b, 'rigorous', 42);
  const tZero = on(b, 'zeroGrad', 46);
  const tClosed = on(b, 'closedForm', 40);
  const tNoGd = on(b, 'noGD', 40);

  // Center Convergence Hub (cx = 960, cy = 326) — glowing open vector rings (ZERO g.glass cards!)
  const hubX = 960;
  const hubY = 322;
  drawRing(g, hubX, hubY, 134, P.gold, {st: 2.8, a: intro * mix(0.65, 1, tRig), glow: 12, main: true});
  drawRing(g, hubX, hubY, 146, P.gold, {st: 1.2, a: intro * 0.35, glow: 6});
  g.tex(
    `\\left(\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma}\\right)`,
    hubX,
    hubY - 6,
    36,
    'formula',
    {a: intro, glow: 8 * tRig},
  );
  safeText(g, '闭式 MLE 参数', hubX, hubY + 46, 21, 'gloss', {color: P.gold, a: intro * 0.92});

  // Left Stream: Intuition Path (dashed cyan/gloss flow)
  const lx = 340;
  const ly = 266;
  // Miniature coin + centroid balance vector icons (real geometric marks, main: true)
  const intuA = Math.max(intro * 0.65, tIntu);
  g.gradRect([lx - 210, ly - 98, 420, 5], P.cyan, P.blue, {a: intuA * 0.85, line: P.cyan, st: 1, main: true});
  safeText(g, '直觉启发 · Empirical Intuition', lx, ly - 56, 25, 'anchor', {
    color: P.cyan,
    a: intuA,
    weight: 700,
  });
  // Mini empirical proportion dots + centroid icon
  for (let i = 0; i < 6; i++) {
    const px = lx - 125 + i * 50;
    const isPos = i % 2 === 0;
    if (isPos) drawGlowDot(g, px, ly + 8, 8, P.cyan, {a: intuA * 0.9, glow: 6});
    else drawRing(g, px, ly + 8, 8, P.coral, {st: 2.4, a: intuA * 0.9, glow: 4});
  }
  safeText(g, '硬币占比 · 类内质心 · 去均值椭圆', lx, ly + 62, 21, 'gloss', {
    color: P.gloss,
    a: intuA * 0.9,
  });

  // Dashed Bezier from Left Intuition into Center Hub
  g.bezier([lx + 216, ly + 6], [645, ly + 6], [710, hubY - 12], [hubX - 154, hubY - 12], P.cyan, {
    st: 2.8,
    a: intuA * mix(0.88, 0.42, tNot),
    t: intuA,
    dashed: true,
    arrow: true,
    main: true,
  });

  // Coral methodological boundary stamp ("直觉 ≠ 数学证明")
  if (tNot > 0) {
    g.tex(`\\text{Intuition} \\neq \\text{Proof}`, lx, ly + 124, 28, 'formula', {
      color: P.coral,
      a: tNot,
      glow: 6,
    });
  }

  // Right Stream: Rigorous Calculus Proof (solid radiant gold flow)
  const rx = 1580;
  const ry = 266;
  const rigA = Math.max(intro * 0.42, tRig);
  g.gradRect([rx - 220, ry - 98, 440, 5], P.gold, P.orange, {
    a: rigA,
    line: P.gold,
    st: 1,
    glow: 10 * tRig,
    main: true,
  });
  safeText(g, '严格推导 · Calculus MLE Proof', rx, ry - 56, 25, 'anchor', {
    color: P.gold,
    a: rigA,
    weight: 700,
  });
  g.tex(
    `\\nabla_{\\phi,\\,\\mu_0,\\,\\mu_1,\\,\\Sigma}\\,\\ell = 0`,
    rx,
    ry + 10,
    34,
    'formula',
    {
      color: P.gold,
      a: Math.max(rigA * 0.72, tZero),
      write: tZero > 0 ? tZero : 1,
      glow: 10 * tZero,
    },
  );
  safeText(g, '联合对数似然求偏导 + 矩阵微积分', rx, ry + 68, 21, 'gloss', {
    color: P.gloss,
    a: rigA * 0.92,
  });

  // Solid glowing gold Bezier from Right Proof into Center Hub
  g.bezier([rx - 226, ry + 6], [1275, ry + 6], [1210, hubY - 12], [hubX + 154, hubY - 12], P.gold, {
    st: 3.6,
    a: rigA,
    t: Math.max(0.35, tRig),
    arrow: true,
    glow: 12 * tRig,
    main: true,
  });

  // Lower Execution Timeline Comparison (y = 556..776): Closed-Form 1-Pass vs Iterative GD Loops
  const barX0 = 420;
  const barX1 = 1710;
  const barW = barX1 - barX0;
  const compA = Math.max(intro * 0.32, tClosed);

  // Subtle horizontal divider above timeline
  g.line([170, 526, 1750, 526], P.axis, 1.2, compA * 0.45);

  // Row A: GDA Closed-Form (single luminous green/gold pulse!)
  const yGda = 602;
  safeText(g, 'GDA 闭式求解', barX0 - 28, yGda + 18, 24, 'anchor', {
    color: P.green,
    a: compA,
    align: 'right',
    weight: 700,
  });
  const gdaPulseW = 195 * Math.max(0.35, tClosed);
  // Subtle baseline track along bottom edge of GDA pulse (never crossing behind label text!)
  g.line([barX0, yGda + 42, barX1, yGda + 42], P.axis, 1.4, compA * 0.42, false, true);
  g.gradRect([barX0, yGda, gdaPulseW, 36], P.green, P.gold, {
    a: compA * 0.95,
    line: P.green,
    st: 1.5,
    glow: 12 * tClosed,
    main: true,
  });
  safeText(g, '1 次代数直算 · 0 轮迭代完工', barX0 + gdaPulseW + 26, yGda + 16, 22, 'anchor', {
    color: P.green,
    a: compA * Math.max(0.6, tClosed),
    align: 'left',
  });

  // Row B: Gradient Descent (chain of iterative ticks)
  const yGd = 708;
  safeText(g, '梯度下降迭代', barX0 - 28, yGd + 18, 24, 'anchor', {
    color: P.gloss,
    a: compA * 0.9,
    align: 'right',
  });
  g.line([barX0, yGd + 18, barX1, yGd + 18], P.axis, 1.6, compA * 0.45, false, true);
  const nLoops = 10;
  const cellW = (barW - 140) / nLoops;
  const gdDim = mix(0.88, 0.40, tNoGd);
  for (let k = 0; k < nLoops; k++) {
    const cx = barX0 + k * cellW;
    const blockA = ease(clamp((b.frame - (1520 + k * 14)) / 24));
    const effA = compA * Math.max(0.28, blockA) * gdDim;
    g.gradRect([cx, yGd + 4, cellW - 14, 28], P.blue, P.purple, {
      a: effA,
      line: P.blue,
      st: 1.1,
      main: true,
    });
    if (k < nLoops - 1) {
      // Tiny loop-step hop arc above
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

  // Clean coral cross-out line over GD bar when speaker stresses "完全不需要跑梯度下降循环迭代"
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

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Calculus MLE Proof', '微积分严格证明', 515, 836, intro * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Zero Iterations · Closed-Form', '无需迭代一步完工', 1415, 836, Math.max(intro * 0.5, tClosed), {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 27 (A3S07): l05_27_gda_mle_formulas_card (SHOWCASE #2 · WARM PAPER #2)
// Archival #F2F1EC Paper Sheet: All 4 GDA Closed-Form MLEs + Bayes Prediction
// ===========================================================================
function paintS27(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0025, ampY: 1.4});
  const intro = b.intro(0.45);
  const tTrain = on(b, 'trainPhase', 34);
  const tPhi = on(b, 'phiLine', 34);
  const tMu0 = on(b, 'mu0Line', 36);
  const tMu1 = on(b, 'mu1Line', 36);
  const tSig = on(b, 'sigmaLine', 38);
  const tTest = on(b, 'testPhase', 36);
  const tPred = on(b, 'bayesPred', 44);

  // Scholarly Warm Paper Reference Sheet (#F2F1EC, 84.2% wide, 83.4% high <= 86% cap, bottom y=828 <= 860!)
  const px = 152;
  const py = 86;
  const pw = 1616;
  const ph = 742;
  g.paper([px, py, pw, ph], intro);

  // High-contrast archival ink palette on #F2F1EC (ZERO light-on-light yellow/white!)
  const ink = P.bg;       // #000000
  const muted = P.axis;   // #666666
  const colPrior = P.orange; // #F25C3B (crisp warm accent on cream paper)
  const colC0 = P.coral;     // #E84C5C
  const colC1 = P.blue;      // #29ABCA
  const colBayes = P.purple; // #B87BFF
  const colCheck = P.green;  // #2EC492

  // Booktabs Top Header inside paper
  safeText(g, '高斯判别分析 · 闭式 MLE 与贝叶斯推断总表', px + 56, py + 48, 28, 'anchor', {
    color: ink,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'GDA Closed-Form MLE & Bayes Prediction', px + pw - 56, py + 48, 23, 'anchor', {
    color: muted,
    a: intro * 0.92,
    align: 'right',
  });
  g.line([px + 50, py + 80, px + pw - 50, py + 80], ink, 2.2, intro * 0.88);

  // Section 1 Label: Training — Four Closed-Form MLE Formulas (2 × 2 Grid)
  safeText(g, '训练阶段 · 四项闭式极大似然估计（Training MLEs）', px + 56, py + 114, 22, 'anchor', {
    color: muted,
    a: Math.max(intro * 0.65, tTrain),
    align: 'left',
    weight: 700,
  });

  // Clean 2×2 hairline grid divider inside Training block (generous vertical padding so tall fractions never touch labels!)
  const colLeftX = px + 56;
  const colMidX = px + pw * 0.5 + 16;
  const row1Y = py + 226;
  const row2Y = py + 408;
  g.line([px + pw * 0.5 - 12, py + 142, px + pw * 0.5 - 12, py + 482], muted, 1.0, intro * 0.35);
  g.line([px + 56, py + 318, px + pw - 56, py + 318], muted, 1.0, intro * 0.35);

  // Cell 1 (Top-Left): Prior phi
  const aPhi = Math.max(intro * 0.32, tPhi);
  g.line([colLeftX, row1Y - 64, colLeftX, row1Y + 58], colPrior, 4.2, aPhi * 0.92);
  safeText(g, '正类先验 · Class Prior', colLeftX + 22, row1Y - 58, 20, 'gloss', {
    color: muted,
    a: aPhi,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${colPrior}}{\\phi} = \\frac{1}{m}\\sum_{i=1}^{m} \\mathbf{1}\\!\\left\\{\\textcolor{${colC1}}{y^{(i)} = 1}\\right\\}`,
    colLeftX + 24,
    row1Y + 14,
    35,
    'formula',
    {
      color: ink,
      a: aPhi,
      align: 'left',
      write: tPhi > 0 ? tPhi : 1,
    },
  );

  // Cell 2 (Top-Right): Negative Class Mean mu_0
  const aMu0 = Math.max(intro * 0.32, tMu0);
  g.line([colMidX, row1Y - 64, colMidX, row1Y + 58], colC0, 4.2, aMu0 * 0.92);
  safeText(g, '负类均值 · Class-0 Mean', colMidX + 22, row1Y - 58, 20, 'gloss', {
    color: muted,
    a: aMu0,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${colC0}}{\\mu_0} = \\frac{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${colC0}}{y^{(i)}=0}\\right\\}x^{(i)}}{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${colC0}}{y^{(i)}=0}\\right\\}}`,
    colMidX + 24,
    row1Y + 18,
    32,
    'formula',
    {
      color: ink,
      a: aMu0,
      align: 'left',
      write: tMu0 > 0 ? tMu0 : 1,
    },
  );

  // Cell 3 (Bottom-Left): Positive Class Mean mu_1
  const aMu1 = Math.max(intro * 0.32, tMu1);
  g.line([colLeftX, row2Y - 64, colLeftX, row2Y + 58], colC1, 4.2, aMu1 * 0.92);
  safeText(g, '正类均值 · Class-1 Mean', colLeftX + 22, row2Y - 58, 20, 'gloss', {
    color: muted,
    a: aMu1,
    align: 'left',
  });
  g.tex(
    `\\textcolor{${colC1}}{\\mu_1} = \\frac{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${colC1}}{y^{(i)}=1}\\right\\}x^{(i)}}{\\sum_{i=1}^{m}\\mathbf{1}\\!\\left\\{\\textcolor{${colC1}}{y^{(i)}=1}\\right\\}}`,
    colLeftX + 24,
    row2Y + 18,
    32,
    'formula',
    {
      color: ink,
      a: aMu1,
      align: 'left',
      write: tMu1 > 0 ? tMu1 : 1,
    },
  );

  // Cell 4 (Bottom-Right): Shared Covariance Matrix Sigma
  const aSig = Math.max(intro * 0.32, tSig);
  g.line([colMidX, row2Y - 64, colMidX, row2Y + 58], colPrior, 4.2, aSig * 0.92);
  safeText(g, '共享协方差 · Shared Covariance', colMidX + 22, row2Y - 58, 20, 'gloss', {
    color: muted,
    a: aSig,
    align: 'left',
  });
  g.tex(`\\textcolor{${colPrior}}{\\Sigma} = \\frac{1}{m}\\sum_{i=1}^{m}\\left(x^{(i)}-\\mu_{y^{(i)}}\\right)\\left(x^{(i)}-\\mu_{y^{(i)}}\\right)^T`, colMidX + 24, row2Y + 16, 31, 'formula', {
    color: ink,
    a: aSig,
    align: 'left',
    write: tSig > 0 ? tSig : 1,
  });

  // Booktabs Midrule separating Training & Inference
  g.line([px + 50, py + 498, px + pw - 50, py + 498], ink, 1.8, intro * 0.78);

  // Section 2: Test Prediction — Bayes MAP Rule
  const aTest = Math.max(intro * 0.30, tTest);
  safeText(g, '测试阶段 · 贝叶斯最大后验预测（Bayes Prediction Rule）', px + 56, py + 528, 22, 'anchor', {
    color: muted,
    a: aTest,
    align: 'left',
    weight: 700,
  });

  g.line([px + 56, py + 566, px + 56, py + 654], colCheck, 4.4, Math.max(aTest * 0.5, tPred));
  g.tex(
    `\\hat{y} = \\arg\\max_{y \\in \\{0,\\,1\\}} p(y \\mid x) = \\arg\\max_{y \\in \\{0,\\,1\\}} \\textcolor{${colBayes}}{p(x \\mid y)}\\,\\textcolor{${colPrior}}{p(y)}`,
    px + 84,
    py + 606,
    40,
    'formula',
    {
      color: ink,
      a: Math.max(aTest * 0.55, tPred),
      align: 'left',
      write: tPred > 0 ? tPred : 1,
    },
  );
  safeText(g, '分母 p(x) 与类别 y 无关，求 arg max 时直接比较类条件高斯密度与先验乘积', px + 84, py + 662, 20, 'gloss', {
    color: muted,
    a: Math.max(aTest * 0.55, tPred) * 0.92,
    align: 'left',
  });

  // Bottom booktabs rule & scholarly citation inside paper margin
  g.line([px + 50, py + 694, px + pw - 50, py + 694], ink, 1.6, intro * 0.72);
  safeText(g, 'Zero Iterative Optimization · Exact Closed-Form', px + 56, py + 718, 19, 'source', {
    color: muted,
    a: intro * 0.88,
    align: 'left',
  });
  safeText(g, 'Ma & Ng, CS229 Notes §4.1.2, p. 40', px + pw - 56, py + 718, 19, 'source', {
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
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.45);
  const tLrStart = on(b, 'lrStart', 38);
  const tS1 = on(b, 'step1', 24);
  const tS2 = on(b, 'step2', 24);
  const tS4 = on(b, 'step4', 28);
  const tS20 = on(b, 'step20', 96);
  const tGda = on(b, 'gdaStart', 38);
  const tEll = on(b, 'ellipses', 54);
  const tGdaLine = on(b, 'gdaLine', 46);
  const tOverlay = on(b, 'overlay', 64);

  // Smooth continuous floating-point GD iteration index driven by exact cues: 0 -> 1 -> 2 -> 4 -> 20
  const gdStepFloat = tS1 * 1 + tS2 * 1 + tS4 * 2 + tS20 * 16;
  const curLrLine = sampleLrBoundary(gdStepFloat);
  const finalLrLine = LR_TRAJECTORY[20];
  const gdaLine: LinearBoundary = {w: GDA_FIT.w, b: GDA_FIT.b};

  // Whisper-thin vertical center separator (zero cards/frames!)
  g.line([960, 128, 960, 774], P.axis, 1.3, intro * 0.34);

  // Left Coordinate Plane: Logistic Regression (Discriminative)
  const axL = createAxes2D({
    x0: 122,
    y0: 748,
    x1: 874,
    y1: 204,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });
  drawTumorScatter(g, axL, {a0: intro, a1: intro, radius: 8.0, glow: 7, main: true});

  // Left Top Formula & live iteration counter
  texWithGloss(g, '逻辑回归', `p(y=1\\mid x) = \\sigma(\\theta^T x)`, 498, 120, 26, {
    texSize: 28,
    glossColor: P.green,
    texColor: P.white,
    a: Math.max(intro * 0.55, tLrStart),
    write: tLrStart > 0 ? tLrStart : 1,
  });
  const iterStr = gdStepFloat >= 19.6 ? '20' : gdStepFloat.toFixed(0);
  safeText(g, `梯度下降迭代：${iterStr} / 20 轮`, 498, 166, 22, 'number', {
    color: P.green,
    a: tLrStart * 0.94,
  });

  // Ghost trails of earlier GD snapshots (iter 0, 1, 2, 4)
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
    // Active luminous green logistic regression boundary sweeping smoothly!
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
    x0: 1046,
    y0: 748,
    x1: 1798,
    y1: 204,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, axR, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });

  // Right Top Formula & clean phaseSwap subtitle (switches cleanly into inline legend at overlay — ZERO plot overlap!)
  texWithGloss(g, '高斯判别分析', `p(y=1\\mid x) = 0.5`, 1422, 120, 26, {
    texSize: 28,
    glossColor: P.gold,
    texColor: P.white,
    a: Math.max(intro * 0.55, tGda),
    write: tGda > 0 ? tGda : 1,
  });
  const [gdaTagA, legA] = phaseSwap(tOverlay);
  if (gdaTagA > 0.01) {
    safeText(g, '闭式 MLE · 1 步直接拟合', 1422, 166, 22, 'anchor', {
      color: P.gold,
      a: tGda * 0.94 * gdaTagA,
    });
  }
  if (legA > 0.01) {
    g.line([1112, 166, 1152, 166], P.gold, 3.4, legA, false, false, false, 8);
    safeText(g, 'GDA 边界', 1164, 166, 21, 'anchor', {color: P.gold, a: legA, align: 'left'});
    g.line([1312, 166, 1352, 166], P.green, 3.0, legA, false, false, true, 8);
    safeText(g, '逻辑回归边界（斜率/截距微差）', 1364, 166, 21, 'anchor', {color: P.green, a: legA, align: 'left'});
  }

  // Twin identical-shape, identical-orientation Gaussian contour families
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

  drawTumorScatter(g, axR, {a0: intro, a1: intro, radius: 8.0, glow: 7, main: true});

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

  // At overlay: project the converged GREEN Logistic line onto the RIGHT GDA plot so both lines compare directly!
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

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Logistic Regression · 20 GD', '判别式迭代边界', 498, 836, intro * 0.92, {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'GDA · Distinct Linear Boundary', '生成式闭式边界', 1422, 836, Math.max(intro * 0.55, tGdaLine), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 29 (A3S09): l05_29_why_shared_sigma_linear (SHOWCASE #3 · FLAGSHIP 3D)
// Twin 3D Gaussian Bells (Shared Sigma) Slicing Cleanly into a Linear Seam
// ===========================================================================
function paintS29(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.45);
  const tLogR = on(b, 'logRatio', 50);
  const tQuad = on(b, 'quadTerms', 50);
  const tCancel = on(b, 'cancel', 44);
  const tLinRem = on(b, 'linearRem', 42);
  const tCut = on(b, 'linearCut', 56);

  // Top Algebraic Theater (y = 86..204, centered x = 960)
  // Row 1: Log-likelihood ratio with shared Sigma^{-1}
  g.tex(`\\log\\frac{p(x\\mid y=1)p(y=1)}{p(x\\mid y=0)p(y=0)} = -\\tfrac{1}{2}(x-\\textcolor{${P.cyan}}{\\mu_1})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}(x-\\textcolor{${P.cyan}}{\\mu_1}) + \\tfrac{1}{2}(x-\\textcolor{${P.coral}}{\\mu_0})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}(x-\\textcolor{${P.coral}}{\\mu_0}) + \\log\\frac{\\phi}{1-\\phi}`, 960, 98, 29, 'formula', {
    a: Math.max(intro * 0.35, tLogR),
    write: tLogR,
  });

  // Row 2: Expanded quadratic terms + linear remainder
  const row2Spec = {
    latex: `= \\textcolor{${P.coral}}{-\\tfrac{1}{2}x^T\\Sigma^{-1}x} \\;\\textcolor{${P.cyan}}{+\\;\\tfrac{1}{2}x^T\\Sigma^{-1}x} \\;+\\; (\\textcolor{${P.cyan}}{\\mu_1}-\\textcolor{${P.coral}}{\\mu_0})^T\\textcolor{${P.gold}}{\\Sigma^{-1}}x + c_0`,
  };
  const row2Y = 186;
  const row2Size = 35;
  g.tex(row2Spec.latex, 960, row2Y, row2Size, 'formula', {
    a: tQuad,
    write: tQuad,
    glow: 6 * tLinRem,
  });

  // Measure exact horizontal spans on Row 2 so diagonal cancellation slashes & linear highlight land with surgical precision!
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
      // Diagonal glowing gold cancellation strokes across both identical quadratic terms
      g.line([q1x0 + 4, row2Y + 20, mix(q1x0 + 4, q1x1, tCancel), mix(row2Y + 20, row2Y - 22, tCancel)], P.gold, 3.6, tCancel, false, false, false, 12);
      g.line([q2x0 - 2, row2Y + 20, mix(q2x0 - 2, q2x1, tCancel), mix(row2Y + 20, row2Y - 22, tCancel)], P.gold, 3.6, tCancel, false, false, false, 12);
      // Small cancellation arc linking the two cancelled terms with `= 0`
      const midCancelX = (q1x0 + q2x1) * 0.5;
      g.tex(`= 0`, midCancelX, row2Y + 52, 25, 'formula', {
        color: P.gold,
        a: tCancel * 0.95,
        glow: 8,
      });
    }

    if (tLinRem > 0) {
      const linX0 = q2x1 + 42;
      const linX1 = leftEdge + fullW;
      g.line([linX0, row2Y + 30, mix(linX0, linX1, tLinRem), row2Y + 30], P.gold, 3.0, tLinRem * 0.92, false, false, false, 10);
      safeText(g, '仅剩线性项 · 直线边界', (linX0 + linX1) * 0.5, row2Y + 58, 21, 'anchor', {
        color: P.gold,
        a: tLinRem * 0.95,
      });
    }
  }

  // Flagship 3D Twin-Gaussian Stage (cx = 960, cy = 508, generous velvety breathing room above y = 840 anchors!)
  const orbitYaw = -0.22 + 0.08 * Math.sin((b.frame / 1826) * Math.PI * 1.25);
  const cam = makeCam3D({
    yaw: orbitYaw,
    pitch: 0.34,
    dist: 7.55,
    cx: 960,
    cy: 508,
    scale: 1200,
    target: [0, 0, 0.46],
  });

  const zScale = 5.4;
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

  // Exact analytical linear boundary (shared Sigma, phi = 0.5) on floor AND 3D intersection ridge!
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

  // Translucent golden slicing curtain connecting the 3D ridge down to the straight floor seam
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
    // Glowing 3D intersection ridge curve
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: seamAlpha, glow: 14, main: true});
    // Razor-straight glowing golden linear boundary on the z = 0 floor!
    drawCurve3D(g, cam, floorPts, P.gold, {st: 4.4, a: seamAlpha, glow: 16, main: true});

    // Floating label cleanly outside the floor seam tip (zero grid perimeter graze!)
    const tip = cam.project([seam2D[0][0], seam2D[0][1], 0.02]);
    if (tip.visible) {
      g.tex(`\\textcolor{${P.gold}}{p(y=1\\mid x) = 0.5}`, Math.min(1680, tip.x + 158), Math.min(776, tip.y + 24), 26, 'formula', {
        a: seamAlpha,
        glow: 8,
      });
    }
  }

  // 3D peak tags placed cleanly on outer left/right shoulders (zero collision with top equation theater!)
  const p0Top = cam.project([BELL_MU0[0], BELL_MU0[1], 1.76]);
  const p1Top = cam.project([BELL_MU1[0], BELL_MU1[1], 1.76]);
  if (p0Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.gold}}{\\Sigma})`, p0Top.x - 165, Math.max(305, p0Top.y + 16), 27, 'formula', {a: intro * 0.95});
  }
  if (p1Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.gold}}{\\Sigma})`, p1Top.x + 172, Math.max(305, p1Top.y + 18), 27, 'formula', {a: intro * 0.95});
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Quadratic Terms Cancel', '共享 Σ 二次项精确抵消', 515, 840, Math.max(intro * 0.55, tCancel), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Linear Decision Seam', '笔直线性决策边界', 1415, 840, Math.max(intro * 0.55, tCut), {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// SCENE 30 (A3S10): l05_30_separate_sigmas_quadratic (SHOWCASE #4 · FLAGSHIP 3D)
// Separate Sigma_0 != Sigma_1 Morphing Linear Seam into Glowing Quadratic Curve
// ===========================================================================
function paintS30(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.45);
  const tSep = on(b, 'sepSigmas', 42);
  const tDouble = on(b, 'doubleParams', 44);
  const tNoCan = on(b, 'noCancel', 46);
  const tKeepQ = on(b, 'keepQuad', 48);
  const tBend = on(b, 'bendCurve', 60);

  // Smooth continuous morph from shared Sigma (morph = 0) to distinct Sigma_0 != Sigma_1 (morph = 1)
  // Begins morphing gently at sepSigmas (f=288) and completes full dramatic divergence by f=1020 (well before stableFrame 1060)
  const morph = ease(clamp((b.frame - 288) / 620));
  const curS0 = mixMat2(BELL_SIGMA_SHARED, BELL_SIGMA0_SEP, morph);
  const curS1 = mixMat2(BELL_SIGMA_SHARED, BELL_SIGMA1_SEP, morph);

  // Top Algebraic Theater with strict phaseSwap (ZERO ghost overlap!)
  const [phase1A, phase2A] = phaseSwap(tNoCan);
  if (phase1A > 0.01) {
    g.tex(
      `x \\mid y=0 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.coral}}{\\mu_0},\\;\\textcolor{${P.coral}}{\\Sigma_0}\\right), \\qquad x \\mid y=1 \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{\\mu_1},\\;\\textcolor{${P.purple}}{\\Sigma_1}\\right)`,
      960,
      118,
      36,
      'formula',
      {
        a: Math.max(intro * 0.45, tSep) * phase1A,
        write: tSep > 0 ? tSep : 1,
      },
    );
    safeText(g, '放宽共享假设：两类各自配备独立协方差矩阵（QDA）', 960, 178, 22, 'gloss', {
      color: P.gloss,
      a: tSep * phase1A * 0.92,
    });
  }
  if (phase2A > 0.01) {
    g.tex(`\\tfrac{1}{2}\\,x^T\\!\\left(\\textcolor{${P.coral}}{\\Sigma_0^{-1}} - \\textcolor{${P.purple}}{\\Sigma_1^{-1}}\\right)x \\;+\\; w^T x + b = 0`, 960, 116, 40, 'formula', {
      a: phase2A,
      write: tKeepQ > 0 ? tKeepQ : 1,
      glow: 10 * tBend,
    });
    safeText(g, '二次项不再抵消 · 决策边界弯曲成抛物 / 双曲二次曲线', 960, 180, 22, 'anchor', {
      color: P.gold,
      a: phase2A * 0.95,
    });
  }

  // Flagship 3D Stage shifted slightly left-of-center (cx = 805, cy = 506) with spotless margin above bottom anchors!
  const orbitYaw = -0.22 + 0.08 * Math.sin((b.frame / 1846) * Math.PI * 1.2);
  const cam = makeCam3D({
    yaw: orbitYaw,
    pitch: 0.34,
    dist: 7.75,
    cx: 805,
    cy: 506,
    scale: 1160,
    target: [0, 0, 0.46],
  });

  const zScale = 4.9;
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

  // Live morphing analytical decision boundary: straight line -> glowing parabolic/hyperbolic quadratic curve!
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
    // Both densities are equal along the exact decision boundary; evaluate p_0(x,y) for 3D ridge height
    const zVal = zScale * bivarGaussianPdf(bx, by, BELL_MU0, curS0);
    ridgePts.push([bx, by, zVal + 0.025]);
  }

  if (floorPts.length >= 2) {
    // Subtle translucent golden curtain along the curved quadratic intersection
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
    // Glowing 3D curved ridge
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: seamA, glow: 14, main: true});
    // Glowing golden quadratic boundary on the z = 0 floor!
    drawCurve3D(g, cam, floorPts, P.gold, {st: 4.8, a: seamA, glow: 18, main: true});
  }

  // 3D peak labels reflecting morphing Sigmas (generous clearance above peaks!)
  const p0Top = cam.project([BELL_MU0[0], BELL_MU0[1], 2.15]);
  const p1Top = cam.project([BELL_MU1[0], BELL_MU1[1], 1.28]);
  if (p0Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.coral}}{\\mu_0},\\,\\textcolor{${P.coral}}{\\Sigma_0})`, p0Top.x - 42, Math.max(232, p0Top.y - 26), 26, 'formula', {
      a: intro * 0.95,
    });
  }
  if (p1Top.visible) {
    g.tex(`\\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_1},\\,\\textcolor{${P.purple}}{\\Sigma_1})`, p1Top.x + 56, Math.max(270, p1Top.y - 28), 26, 'formula', {
      a: intro * 0.95,
    });
  }

  // Right-Side Compact Parameter-Cost Contrast (x = 1485..1852, y = 315..520, borderless gradRect bars — NO card!)
  if (tDouble > 0) {
    const bx = 1500;
    const maxW = 316;
    safeText(g, '协方差参数规模', bx, 322, 22, 'anchor', {
      color: P.gloss,
      a: tDouble,
      align: 'left',
      weight: 700,
    });

    // Bar 1: Shared Sigma (1x)
    const y1 = 368;
    g.tex(`\\text{Shared } \\Sigma`, bx, y1, 22, 'formula', {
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

    // Bar 2: Separate Sigma_0, Sigma_1 (2x)
    const y2 = 468;
    g.tex(`\\Sigma_0,\\; \\Sigma_1`, bx, y2, 22, 'formula', {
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
    safeText(g, '小样本更易过拟合', bx, y2 + 76, 20, 'gloss', {
      color: P.coral,
      a: tDouble * 0.92,
      align: 'left',
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'Separate Σ₀, Σ₁ · 2× Params', '独立协方差参数翻倍', 515, 840, Math.max(intro * 0.55, tSep), {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Quadratic Decision Boundary', '抛物 / 双曲二次边界', 1415, 840, Math.max(intro * 0.55, tBend), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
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
