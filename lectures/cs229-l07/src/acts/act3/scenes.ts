// Stanford CS229 L07 · Act 3 (Regularization, Ridge Regression & Spectral Geometry)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese characters on canvas: pure mathematical notation + ultra-sparse 1-3 word English labels.
//   2) ZERO jitter: 100% locked 2D camera (zero breatheCam oscillation), zero idle sine wobble -> 60-frame maxDelta = 0.
//   3) TRUE 3B1B ultra-minimal geometry: ZERO PPT headers, ZERO bottom banners, ZERO bilingualAnchor, ZERO g.glass().
//   4) Museum-grade 300gsm archival cotton-paper + watercolor wash + fountain-pen ink plate on s25!
//   5) Clean Question #2 stage on s23 with generous clearance around (960, 831) for the 180f countdown ring.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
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
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CAT_OUTLINE,
  EIGEN_SPECTRUM,
  LAYERNORM_RAW_VECS,
  NULL_DIR_3D,
  OLS_MIN,
  THETA0_3D,
  THETA0_NORM,
  affineLinePt,
  cleanInversionWave,
  gauss1D,
  quantizedInversionWave,
  ridgeMinimizer,
  ridgeSurface3D,
  ridgeTestError,
  rotatedEllipsePts,
  rowPlane3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v4 Geometric Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawFilledBell(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  fn: (x: number) => number,
  color: string,
  {
    steps = 80,
    fillAlpha = 0.22,
    st = 3.0,
    a = 1,
    t = 1,
    glow = 8,
    main = true,
  }: {
    steps?: number;
    fillAlpha?: number;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.005) return;
  const [xMin, xMax] = ax.xRange;
  const xEnd = mix(xMin, xMax, u);
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sy = Math.max(SAFE.top, Math.min(ax.y0, ax.py(fn(xv))));
    curvePts.push([ax.px(xv), sy]);
  }
  if (curvePts.length < 2) return;
  const polyPts: Point[] = [
    [curvePts[0][0], ax.y0],
    ...curvePts,
    [curvePts[curvePts.length - 1][0], ax.y0],
  ];
  g.poly(polyPts, {fill: color, a: a * fillAlpha, fillAlpha: 1, main});
  g.path(curvePts, color, st, a, main, false, glow);
}

function drawSphereWire3D(
  g: Stage,
  cam: ReturnType<typeof makeCam3D>,
  radius: number,
  color: string,
  a: number,
  {st = 1.8, glow = 6, main = false}: {st?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || radius <= 0.04) return;
  const segs = 44;
  // Equatorial circle (z = 0)
  const eq: Vec3[] = [];
  const m1: Vec3[] = [];
  const m2: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th) * radius;
    const s = Math.sin(th) * radius;
    eq.push([c, s, 0]);
    m1.push([c, 0, s]);
    m2.push([0, c, s]);
  }
  drawCurve3D(g, cam, eq, color, {st, a, glow, main});
  drawCurve3D(g, cam, m1, color, {st: st * 0.85, a: a * 0.72, dashed: true, glow: glow * 0.5});
  drawCurve3D(g, cam, m2, color, {st: st * 0.85, a: a * 0.62, dashed: true, glow: glow * 0.5});
}

// ===========================================================================
// s21 · s21_regularization_framework (2611f)
// Dual Frequentist Contours + Bayesian Prior Unification
// ===========================================================================
function s21RegularizationFramework(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLoss = on(b, 'loss', 42);
  const wObj = on(b, 'obj', 52);
  const tPen = on(b, 'penalty', 44);
  const tFocus = on(b, 'focus', 42);
  const tLamZero = on(b, 'lamZero', 44);
  const tTie = on(b, 'tieBreak', 54);
  const tFreq = on(b, 'freq', 46);
  const tBayes = on(b, 'bayes', 56);
  const tModest = on(b, 'modest', 46);

  // Top single color-coded equation (Notes Eq. 9.1)
  if (wObj > 0.005) {
    g.tex(
      `J_\\lambda(\\theta) = \\textcolor{${P.cyan}}{J(\\theta)} + \\textcolor{${P.gold}}{\\lambda\\, R(\\theta)}`,
      960,
      98,
      46,
      'formula',
      {a: clamp(wObj * 2.0), write: wObj, glow: 8 * Math.max(tPen, tFocus)},
    );
  }

  // --- LEFT STAGE: 2D Parameter Space Contours (Frequentist Tradeoff) ---
  const lx0 = 110;
  const lx1 = 865;
  const ly0 = 815;
  const ly1 = 195;
  const ox = 355;
  const oy = 595;
  const scale = 172;

  // Coordinate axes centered at origin (0, 0)
  const axA = Math.max(intro * 0.75, tLoss);
  g.line([lx0, oy, lx1, oy], P.gloss, 2.2, axA * 0.85, true, true);
  g.line([ox, ly0, ox, ly1], P.gloss, 2.2, axA * 0.85, true, true);
  g.tex('\\theta_1', lx1 + 32, oy, 24, 'formula', {color: P.gloss, a: axA * 0.9});
  g.tex('\\theta_2', ox, ly1 - 26, 24, 'formula', {color: P.gloss, a: axA * 0.9});

  // Concentric golden complexity penalty balls R(theta) = ||theta||_2^2 (full smooth closed loops!)
  const penA = Math.max(intro * 0.2, tPen * 0.92, tFocus);
  const radii = [0.44, 0.82, 1.14];
  if (penA > 0.005) {
    radii.forEach((r, idx) => {
      const rr = r * scale;
      const isActive = idx === 1;
      const ringA = penA * (isActive ? 0.92 : 0.44);
      const pts = rotatedEllipsePts(ox, oy, rr, rr, 0, 72);
      g.path(pts, P.gold, isActive ? 3.0 : 1.7, ringA, isActive, idx === 2, isActive ? 10 * tFocus : 0);
    });
    safeText(g, 'Complexity Penalty', ox + 175, oy + 168, 22, 'anchor', {
      color: P.gold,
      a: penA * 0.94,
      weight: 700,
    });
  }

  // Tilted cyan empirical risk ellipses centered at OLS_MIN (full smooth closed loops!)
  const olsSx = ox + OLS_MIN[0] * scale;
  const olsSy = oy - OLS_MIN[1] * scale;
  const ellA = Math.max(intro * 0.65, tLoss);
  const ellLevels = [0.22, 0.44, 0.68, 0.90];
  ellLevels.forEach((lv, idx) => {
    const rx = lv * scale * 0.68;
    const ry = lv * scale * 1.38;
    const pts = rotatedEllipsePts(olsSx, olsSy, rx, ry, -0.54, 72);
    g.path(pts, P.cyan, idx === 2 ? 2.8 : 1.8, ellA * (idx === 2 ? 0.9 : 0.48), idx === 2, false, idx === 2 ? 8 * tFreq : 0);
  });
  safeText(g, 'Data Fit', olsSx + 12, olsSy - 165, 22, 'anchor', {
    color: P.cyan,
    a: ellA * 0.95,
    weight: 700,
  });

  // Shrinkage trajectory curve from OLS_MIN (rho=0) to origin (rho=inf)
  const pathPts: Point[] = [];
  const pathSteps = 32;
  for (let i = 0; i <= pathSteps; i++) {
    const u = i / pathSteps;
    const rho = Math.pow(u, 2.2) * 3.6;
    const [t1, t2] = ridgeMinimizer(rho);
    pathPts.push([ox + t1 * scale, oy - t2 * scale]);
  }
  const trajA = Math.max(tPen * 0.55, tTie);
  if (trajA > 0.005) {
    g.path(pathPts, P.white, 2.0, trajA * 0.6, false, true);
  }

  // Animated solution point: starts at OLS (lam=0), gently pulled along path at tieBreak, settles at sweet tangency
  const rhoNow = mix(0, 0.04, tPen) * (1 - tLamZero) + mix(0, 0.36, tTie) + mix(0, 0.14, tFreq);
  const [curT1, curT2] = ridgeMinimizer(rhoNow);
  const curSx = ox + curT1 * scale;
  const curSy = oy - curT2 * scale;

  // OLS dot always visible as reference
  drawGlowDot(g, olsSx, olsSy, 6.5, P.cyan, {a: ellA * 0.9, glow: 10});
  g.tex('\\hat{\\theta}_{\\mathrm{OLS}}', olsSx + 52, olsSy - 18, 22, 'formula', {
    color: P.lightCyan,
    a: ellA * 0.92,
  });

  // Active regularized dot
  const [cyanDot, goldDot] = crossfade(tTie);
  if (cyanDot > 0.01) {
    drawGlowDot(g, curSx, curSy, 8.5, P.cyan, {a: ellA * cyanDot, glow: 12});
  }
  if (goldDot > 0.01) {
    drawGlowDot(g, curSx, curSy, 9.0, P.gold, {a: ellA * goldDot, glow: 16, main: true});
    drawRing(g, curSx, curSy, 16, P.gold, {st: 2.2, a: ellA * goldDot * 0.85, glow: 10});
    g.tex('\\hat{\\theta}_{\\lambda}', curSx - 54, curSy - 26, 25, 'formula', {
      color: P.gold,
      a: goldDot * 0.96,
    });
  }

  // Subtle vertical hairline separator
  g.line([960, 210, 960, 795], P.axis, 1.4, Math.max(intro * 0.25, tBayes * 0.55), false, false, true);

  // --- RIGHT STAGE: Bayesian Prior + Likelihood -> Posterior Unification ---
  const rAx = createAxes2D({
    x0: 1050,
    y0: 760,
    x1: 1795,
    y1: 245,
    xRange: [-2.6, 3.4],
    yRange: [0, 1.25],
  });
  const bayesBase = Math.max(intro * 0.25, tBayes);
  drawAxes2D(g, rAx, {
    a: bayesBase * 0.92,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex('\\theta', rAx.x1 + 36, rAx.y0, 24, 'formula', {color: P.gloss, a: bayesBase * 0.9});

  // Zero-mean Gaussian prior p(theta) (purple)
  const priorMu = 0.0;
  const priorSig = 0.95;
  drawFilledBell(g, rAx, x => 0.84 * gauss1D(x, priorMu, priorSig), P.purple, {
    fillAlpha: 0.2,
    st: 3.0,
    a: bayesBase,
    t: Math.max(intro * 0.35, tBayes),
    glow: 10 * tBayes,
    main: true,
  });

  // Likelihood p(S | theta) centered at theta_OLS = 1.95 (cyan)
  const likMu = 1.95;
  const likSig = 0.82;
  drawFilledBell(g, rAx, x => 0.90 * gauss1D(x, likMu, likSig), P.cyan, {
    fillAlpha: 0.18,
    st: 3.0,
    a: bayesBase * 0.95,
    t: Math.max(intro * 0.35, tBayes),
    glow: 8,
    main: true,
  });

  // Combined Posterior product peaked cleanly between prior (0) and likelihood (1.95)
  if (tModest > 0.005 || tBayes > 0.35) {
    const postA = Math.max(ease((tBayes - 0.35) / 0.55), tModest);
    const postMu = 1.12;
    const postSig = 0.62;
    drawFilledBell(g, rAx, x => 1.08 * gauss1D(x, postMu, postSig), P.gold, {
      fillAlpha: 0.24,
      st: 3.4,
      a: postA,
      t: postA,
      glow: 14 * Math.max(postA * 0.6, tModest),
      main: true,
    });
    drawProbe2D(g, rAx, postMu, 1.08, {a: postA, vProgress: postA, color: P.gold, glow: 12});
    safeText(g, 'Modest Weights', rAx.px(postMu), rAx.py(1.18), 22, 'anchor', {
      color: P.gold,
      a: postA * 0.96,
      weight: 700,
    });
  }

  safeText(g, 'Prior', rAx.px(-0.85), rAx.py(0.92), 22, 'anchor', {
    color: P.purple,
    a: bayesBase * 0.94,
    weight: 700,
  });
  safeText(g, 'Likelihood', rAx.px(2.45), rAx.py(0.96), 22, 'anchor', {
    color: P.cyan,
    a: bayesBase * 0.94,
    weight: 700,
  });
}

// ===========================================================================
// s22 · s22_ridge_regression_objective (2334f)
// Cinema 3D Loss Surface Morph + Synchronized rho Dial + Test Error Sweet Spot
// ===========================================================================
function s22RidgeRegressionObjective(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wRidge = on(b, 'ridge', 52);
  const tResid = on(b, 'resid', 44);
  const tAddPen = on(b, 'addPen', 60);
  const tFocus = on(b, 'focus', 64);
  const tExtZero = on(b, 'extZero', 58);
  const tExtInf = on(b, 'extInf', 64);
  const tSweet = on(b, 'sweet', 38);

  // Top single color-coded Ridge equation
  if (wRidge > 0.005) {
    g.tex(`\\min_{\\theta}\\; \\textcolor{${P.cyan}}{\\sum_{i=1}^{n} \\left(y^{(i)} - \\theta^T x^{(i)}\\right)^2} + \\textcolor{${P.gold}}{\\rho \\|\\theta\\|_2^2}`, 960, 92, 36, 'formula', {
      a: clamp(wRidge * 2.0),
      write: wRidge,
      glow: 8 * tAddPen,
    });
  }

  // Smooth normalized rho dial position u in [0, 1] strictly synchronized with narration:
  // 0.0 (OLS valley) -> 0.42 (penalty added & origin pull) -> 0.02 (extZero) -> 0.92 (extInf) -> 0.46 (sweet spot)
  const u1 = mix(0.0, 0.24, tAddPen);
  const u2 = mix(u1, 0.48, tFocus);
  const u3 = mix(u2, 0.02, tExtZero);
  const u4 = mix(u3, 0.92, tExtInf);
  const rhoU = mix(u4, 0.46, tSweet);
  // Map u in [0, 1] -> physical rho in [0, 2.4]
  const rhoVal = Math.pow(rhoU, 1.75) * 2.4;

  // --- LEFT HERO 3D STAGE: Cinema 3D Elongated OLS Valley -> Convex Ridge Bowl ---
  const cam = makeCam3D({
    yaw: -0.64,
    pitch: 0.44,
    dist: 5.8,
    cx: 615,
    cy: 472,
    scale: 820,
    target: [0.25, 0.15, 0.55],
  });

  const stageA = Math.max(intro * 0.85, tResid);
  drawGrid3D(g, cam, {
    xRange: [-1.6, 1.8],
    yRange: [-1.4, 1.8],
    z: 0,
    stepX: 0.68,
    stepY: 0.64,
    color: P.blue,
    borderColor: P.cyan,
    a: stageA * 0.28,
    borderAlpha: stageA * 0.65,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.6, 1.8],
    yRange: [-1.4, 1.8],
    zRange: [0, 1.9],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: stageA * 0.8,
    main: true,
  });

  // Origin crosshair marker on floor (0, 0, 0)
  const o3 = cam.project([0, 0, 0]);
  if (o3.visible) {
    drawRing(g, o3.x, o3.y, 8, P.gold, {st: 2.0, a: stageA * 0.85, glow: 6});
  }

  // Floor projection of smooth shrinkage curve from OLS_MIN -> (0, 0)
  const floorCurve: Vec3[] = [];
  for (let i = 0; i <= 28; i++) {
    const f = i / 28;
    const r = Math.pow(f, 2.0) * 3.8;
    const [t1, t2] = ridgeMinimizer(r);
    floorCurve.push([t1, t2, 0.015]);
  }
  drawCurve3D(g, cam, floorCurve, P.gold, {
    st: 2.6,
    a: Math.max(stageA * 0.35, tFocus * 0.9),
    dashed: true,
    glow: 8 * tFocus,
  });

  // 3D loss surface: smooth dual-color blend as rho rises (cyan OLS valley -> gold-kissed Ridge bowl)
  const surfaceFn = (u: number, v: number) => ridgeSurface3D(u, v, rhoVal) * 0.46;
  drawSurface3D(g, cam, surfaceFn, [-1.45, 1.75], [-1.25, 1.75], {
    nu: 18,
    nv: 18,
    color: P.cyan,
    color2: P.gold,
    wireColor: P.lightCyan,
    wireSt: 0.72,
    a: stageA * 0.62,
    zClip: [0, 2.2],
    yMaxScreen: 775,
    main: true,
  });

  // Exact analytical minimizer dot riding inside the 3D bowl + drop line to floor
  const [m1, m2] = ridgeMinimizer(rhoVal);
  const mz = Math.min(2.0, ridgeSurface3D(m1, m2, rhoVal) * 0.46);
  const pTop = cam.project([m1, m2, mz]);
  const pFloor = cam.project([m1, m2, 0]);
  if (pTop.visible && pFloor.visible) {
    g.line([pTop.x, pTop.y, pFloor.x, pFloor.y], P.gold, 2.2, stageA * 0.9, false, false, true, 8);
    drawGlowDot(g, pFloor.x, pFloor.y, 5.5, P.gold, {a: stageA * 0.9, glow: 8});
    drawGlowDot(g, pTop.x, pTop.y, 9.0, P.gold, {a: stageA, glow: 16, main: true});
    drawRing(g, pTop.x, pTop.y, 16, P.white, {st: 2.0, a: stageA * 0.75, glow: 8});
  }

  // Bottom-left horizontal rho slider gauge (y = 824, well above 890)
  const slX0 = 230;
  const slX1 = 1010;
  const slY = 824;
  const slA = Math.max(intro * 0.5, tAddPen);
  g.line([slX0, slY, slX1, slY], P.axis, 3.2, slA * 0.85, false, true);
  const knobX = mix(slX0, slX1, rhoU);
  g.line([slX0, slY, knobX, slY], P.gold, 4.0, slA * 0.95, false, false, false, 10);
  drawGlowDot(g, knobX, slY, 9.5, P.gold, {a: slA, glow: 14});
  g.tex('\\rho = 0', slX0, slY + 34, 21, 'formula', {color: P.cyan, a: slA * 0.9});
  g.tex('\\rho^*', mix(slX0, slX1, 0.46), slY + 34, 22, 'formula', {color: P.gold, a: slA * Math.max(0.55, tSweet)});
  g.tex('\\rho \\to \\infty', slX1, slY + 34, 21, 'formula', {color: P.orange, a: slA * 0.9});

  safeText(g, 'Ridge Objective', 310, 198, 23, 'anchor', {color: P.cyan, a: stageA * 0.94, weight: 700});
  safeText(g, 'Origin Shrinkage', 880, 742, 22, 'anchor', {
    color: P.gold,
    a: Math.max(tAddPen * 0.6, tFocus) * 0.95,
    weight: 700,
  });

  // --- RIGHT COMPANION PLOT: Test Error vs rho (Variance -> Sweet Spot -> Bias) ---
  const errAx = createAxes2D({
    x0: 1275,
    y0: 745,
    x1: 1795,
    y1: 270,
    xRange: [0, 1],
    yRange: [0, 1.05],
  });
  const errA = Math.max(intro * 0.45, tFocus * 0.95);
  drawAxes2D(g, errAx, {
    a: errA,
    xTicks: [0, 0.46, 1],
    xFmt: v => (v === 0 ? '0' : v === 1 ? 'High' : 'Opt'),
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  safeText(g, 'Test Error', 1535, 225, 24, 'anchor', {color: P.white, a: errA * 0.95, weight: 700});
  g.tex('\\rho', errAx.x1 + 36, errAx.y0, 24, 'formula', {color: P.gold, a: errA * 0.92});

  // Left high-variance segment (coral) + right high-bias segment (orange) meeting at sweet spot
  drawCurve2D(g, errAx, ridgeTestError, {
    xMin: 0,
    xMax: 0.46,
    color: P.coral,
    st: 3.6,
    a: errA,
    t: errA,
    glow: 10,
    main: true,
  });
  drawCurve2D(g, errAx, ridgeTestError, {
    xMin: 0.46,
    xMax: 1.0,
    color: P.orange,
    st: 3.6,
    a: errA,
    t: errA,
    glow: 10,
    main: true,
  });

  // Synchronized live probe tracking rhoU along the U-curve
  const errNow = ridgeTestError(rhoU);
  drawProbe2D(g, errAx, rhoU, errNow, {
    a: errA,
    vProgress: errA,
    color: P.gold,
    glow: 14,
  });

  // Sweet spot callout ring at minimum u = 0.46
  if (tSweet > 0.01) {
    const sx = errAx.px(0.46);
    const sy = errAx.py(ridgeTestError(0.46));
    drawRing(g, sx, sy, 18, P.green, {st: 2.6, a: tSweet * 0.95, glow: 14});
    safeText(g, 'Sweet Spot', sx, sy - 42, 23, 'anchor', {color: P.green, a: tSweet, weight: 700});
  }
}

// ===========================================================================
// s23 · s23_underdetermined_nullspace_question (2559f + 180f QUESTION HOLD!)
// 3D Underdetermined Affine Solution Line — Clean Space at (960, 831)
// ===========================================================================
function s23UnderdeterminedNullspaceQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tUnder = on(b, 'under', 44);
  const tRank = on(b, 'rankDef', 48);
  const tFocus = on(b, 'focus', 46);
  const tTheta0 = on(b, 'theta0', 44);
  const tAddV = on(b, 'addV', 54);
  const wEq = on(b, 'eqIdent', 48);
  const tTies = on(b, 'ties', 52);
  const tQuest = on(b, 'question', 56);

  // Top centered invariance identity (strictly y <= 115)
  if (wEq > 0.005) {
    g.tex(
      `X(\\textcolor{${P.green}}{\\theta_0} + \\textcolor{${P.coral}}{v}) = X\\textcolor{${P.green}}{\\theta_0} \\quad (\\textcolor{${P.cyan}}{n < d})`,
      960,
      88,
      38,
      'formula',
      {a: clamp(wEq * 2.0), write: wEq, glow: 8 * tTies},
    );
  }

  // --- LEFT COMPACT UNDERDETERMINED MATRIX SHAPE X (n x d, n < d) ---
  const mA = Math.max(intro * 0.65, tUnder);
  const mx = 115;
  const my = 278;
  const mw = 310;
  const mh = 112;
  g.gradRect([mx, my, mw, mh], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: mA * 0.34,
    main: true,
  });
  drawBracket(g, mx - 10, my - 4, my + mh + 4, 'left', {color: P.white, st: 2.6, a: mA * 0.9, hook: 14});
  drawBracket(g, mx + mw + 10, my - 4, my + mh + 4, 'right', {color: P.white, st: 2.6, a: mA * 0.9, hook: 14});
  g.tex('X \\in \\mathbb{R}^{n \\times d}', mx + mw * 0.5, my + mh * 0.5, 30, 'formula', {
    color: P.white,
    a: mA * 0.96,
  });
  // Dimension ticks n (short) and d (wide)
  g.tex('n', mx - 34, my + mh * 0.5, 24, 'formula', {color: P.lightCyan, a: mA * 0.92});
  g.tex('d', mx + mw * 0.5, my - 28, 24, 'formula', {color: P.gold, a: mA * 0.92});
  safeText(g, 'Underdetermined', mx + mw * 0.5, my + mh + 46, 22, 'anchor', {
    color: P.cyan,
    a: mA * 0.94,
    weight: 700,
  });
  g.tex('n < d', mx + mw * 0.5, my + mh + 86, 26, 'formula', {
    color: P.gold,
    a: mA * 0.95,
  });

  // Null space condition tag cleanly placed on lower-left (y <= 620)
  if (tFocus > 0.01) {
    g.tex(
      `\\textcolor{${P.coral}}{v} \\in \\mathrm{Null}(X):\\; X\\textcolor{${P.coral}}{v} = 0`,
      mx + mw * 0.5,
      588,
      26,
      'formula',
      {color: P.white, a: tFocus * 0.96},
    );
  }

  // --- CENTER-RIGHT 3D LINEAR SUBSPACE STAGE (strictly y in [150, 755]) ---
  // Leaves generous open black clearance around (960, 831) for the 180f gold countdown arc!
  const cam = makeCam3D({
    yaw: -0.58,
    pitch: 0.36,
    dist: 5.9,
    cx: 1120,
    cy: 448,
    scale: 820,
    target: [0.25, 0.0, 0.35],
  });

  const stage3A = Math.max(intro * 0.72, tRank);
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.72,
    stepY: 0.72,
    color: P.blue,
    borderColor: P.axis,
    a: stage3A * 0.24,
    borderAlpha: stage3A * 0.55,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [-0.2, 1.85],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: stage3A * 0.78,
    main: true,
  });

  // Origin O marker
  const oP = cam.project([0, 0, 0]);
  if (oP.visible) {
    drawGlowDot(g, oP.x, oP.y, 6.0, P.white, {a: stage3A * 0.92, glow: 8});
    g.tex('0', oP.x - 24, oP.y + 18, 22, 'formula', {color: P.gloss, a: stage3A * 0.85});
  }

  // Infinite luminous cyan affine solution line L = theta0 + Null(X)
  const lineA = Math.max(stage3A * 0.45, tFocus);
  const linePts: Vec3[] = [];
  const lineHalf = 1.65 * ease(clamp(0.35 + 0.65 * tFocus));
  for (let i = 0; i <= 32; i++) {
    linePts.push(affineLinePt(mix(-lineHalf, lineHalf, i / 32)));
  }
  drawCurve3D(g, cam, linePts, P.cyan, {
    st: 4.0,
    a: lineA,
    glow: 14 * Math.max(tFocus, tTies),
    main: true,
  });

  // Subtle dashed parallel null-space line through the origin
  const nullOriginPts: Vec3[] = [
    [-1.1 * NULL_DIR_3D[0], -1.1 * NULL_DIR_3D[1], -1.1 * NULL_DIR_3D[2]],
    [1.1 * NULL_DIR_3D[0], 1.1 * NULL_DIR_3D[1], 1.1 * NULL_DIR_3D[2]],
  ];
  drawCurve3D(g, cam, nullOriginPts, P.lightCyan, {
    st: 1.8,
    a: lineA * 0.52,
    dashed: true,
  });

  // Anchor solution theta0 (bright green)
  const p0 = cam.project(THETA0_3D);
  if (tTheta0 > 0.01 && p0.visible) {
    drawGlowDot(g, p0.x, p0.y, 8.2, P.green, {a: tTheta0, glow: 14, main: true});
    g.tex('\\theta_0', p0.x - 32, p0.y - 26, 25, 'formula', {color: P.green, a: tTheta0});
  }

  // Sliding coral null-space vector v along the affine line
  if (tAddV > 0.01) {
    const vLen = mix(0.05, 1.08, tAddV);
    const pV = cam.project(affineLinePt(vLen));
    if (p0.visible && pV.visible) {
      g.line([p0.x, p0.y, pV.x, pV.y], P.coral, 3.8, tAddV, true, true, false, 12);
      drawGlowDot(g, pV.x, pV.y, 7.6, P.coral, {a: tAddV, glow: 12});
      g.tex('\\theta_0 + v', pV.x + 56, pV.y - 18, 24, 'formula', {color: P.coral, a: tAddV});
    }
  }

  // Seven luminous candidate tie points distributed evenly along the infinite line
  if (tTies > 0.01) {
    const tieOffsets = [-1.42, -0.96, -0.48, 0.0, 0.48, 0.96, 1.42];
    tieOffsets.forEach((s, idx) => {
      const localA = ease((tTies - idx * 0.06) / 0.55);
      const tp = cam.project(affineLinePt(s));
      if (localA > 0.01 && tp.visible) {
        drawRing(g, tp.x, tp.y, 11, P.cyan, {st: 2.2, a: localA * 0.92, glow: 10});
        drawGlowDot(g, tp.x, tp.y, 4.6, P.white, {a: localA, glow: 8});
      }
    });
  }

  // Suspenseful golden concentric L2 norm spheres expanding from origin toward the line!
  // Freezes rock-solid cleanly before speechEnd -> 0 shimmer during the 180f hold window!
  if (tQuest > 0.01) {
    const rOuter = mix(0.32, THETA0_NORM * 0.88, tQuest);
    drawSphereWire3D(g, cam, rOuter * 0.55, P.gold, tQuest * 0.42, {st: 1.5, glow: 4});
    drawSphereWire3D(g, cam, rOuter, P.gold, tQuest * 0.82, {st: 2.2, glow: 10, main: true});
    g.tex('\\rho \\|\\theta\\|_2^2\\; ?', 1640, 210, 32, 'formula', {
      color: P.gold,
      a: tQuest * 0.96,
      glow: 10,
    });
  }

  safeText(g, 'Null Space', 1590, 560, 23, 'anchor', {
    color: P.cyan,
    a: lineA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s24 · s24_orthogonality_minimum_norm (2512f)
// 3D Orthogonal Pythagorean Proof + Contracting Norm Sphere -> Unique theta_0
// ===========================================================================
function s24OrthogonalityMinimumNorm(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSplit = on(b, 'split', 46);
  const tRow = on(b, 'rowSpace', 48);
  const tNull = on(b, 'nullVec', 50);
  const tOrtho = on(b, 'ortho', 46);
  const wFocus = on(b, 'focus', 52);
  const tInf = on(b, 'inflates', 48);
  const tCrush = on(b, 'crush', 72);
  const tPinv = on(b, 'pinv', 42);

  // --- LEFT 3D ORTHOGONAL GEOMETRY STAGE (cx = 595, cy = 465) ---
  const cam = makeCam3D({
    yaw: -0.58,
    pitch: 0.36,
    dist: 5.8,
    cx: 595,
    cy: 465,
    scale: 820,
    target: [0.28, 0.0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.7, 1.7],
    z: 0,
    stepX: 0.68,
    stepY: 0.68,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.22,
    borderAlpha: intro * 0.5,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.7, 1.7],
    zRange: [-0.2, 1.85],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    main: true,
  });

  // Subtle translucent emerald Row(X) plane through origin & theta0
  const planeA = Math.max(tRow * 0.32, tOrtho * 0.44);
  if (planeA > 0.01) {
    drawSurface3D(g, cam, (u, v) => rowPlane3D(u, v), [-0.5, 1.75], [-1.1, 1.1], {
      nu: 10,
      nv: 10,
      color: P.green,
      wireColor: P.green,
      wireSt: 0.65,
      a: planeA,
      shadeStrength: 0.25,
      yMaxScreen: 840,
      main: true,
    });
  }

  // Infinite cyan affine solution line theta0 + Null(X)
  const linePts: Vec3[] = [];
  for (let i = 0; i <= 32; i++) {
    linePts.push(affineLinePt(mix(-1.55, 1.55, i / 32)));
  }
  drawCurve3D(g, cam, linePts, P.cyan, {st: 3.4, a: intro * 0.88, glow: 10, main: true});

  // Current length of null-space component v: starts at 1.12, crushes smoothly to 0 on tCrush!
  const vMag = mix(1.12, 0.0, tCrush);
  const pO = cam.project([0, 0, 0]);
  const p0 = cam.project(THETA0_3D);
  const pSum = cam.project(affineLinePt(vMag));

  // Contracting golden L2 sphere of radius sqrt(||theta0||^2 + ||v||^2) -> ||theta0||
  const curNorm = Math.hypot(THETA0_NORM, vMag);
  const sphA = Math.max(tInf * 0.85, tCrush * 0.92);
  if (sphA > 0.01) {
    drawSphereWire3D(g, cam, curNorm, P.gold, sphA, {st: 2.4, glow: 12, main: true});
  }

  // Green perpendicular vector theta0 (Row Space)
  if (pO.visible && p0.visible) {
    const rowA = Math.max(intro * 0.5, tRow);
    const [gLayer, goldLayer] = crossfade(tCrush);
    if (gLayer > 0.01) {
      g.line([pO.x, pO.y, p0.x, p0.y], P.green, 4.2, rowA * gLayer, true, true, false, 12);
      drawGlowDot(g, p0.x, p0.y, mix(8.0, 11.0, tCrush), P.green, {
        a: rowA * gLayer,
        glow: 12,
        main: true,
      });
    }
    if (goldLayer > 0.01) {
      g.line([pO.x, pO.y, p0.x, p0.y], P.gold, 4.8, rowA * goldLayer, true, true, false, 18);
      drawGlowDot(g, p0.x, p0.y, mix(8.0, 11.0, tCrush), P.gold, {
        a: rowA * goldLayer,
        glow: 20,
        main: true,
      });
    }
    g.tex('\\theta_0', (pO.x + p0.x) * 0.5 - 38, (pO.y + p0.y) * 0.5 + 16, 26, 'formula', {
      color: P.green,
      a: rowA,
    });
  }

  // Coral orthogonal null-space vector v along affine line + white hypotenuse theta = theta0 + v
  const vecVis = Math.max(intro * 0.3, tNull) * (1 - ease((tCrush - 0.72) / 0.28));
  if (vecVis > 0.01 && vMag > 0.03 && pO.visible && p0.visible && pSum.visible) {
    g.line([p0.x, p0.y, pSum.x, pSum.y], P.coral, 4.0, vecVis, true, true, false, 12);
    g.line([pO.x, pO.y, pSum.x, pSum.y], P.white, 2.8, vecVis * 0.85, true, false, true, 6);
    drawGlowDot(g, pSum.x, pSum.y, 7.2, P.coral, {a: vecVis, glow: 10});
    g.tex('v', (p0.x + pSum.x) * 0.5 + 18, (p0.y + pSum.y) * 0.5 - 24, 26, 'formula', {
      color: P.coral,
      a: vecVis,
    });

    // Crisp 3D projected right-angle square bracket at theta0
    const sq = 0.22;
    const pA = cam.project([
      THETA0_3D[0] - (sq / THETA0_NORM) * THETA0_3D[0],
      THETA0_3D[1] - (sq / THETA0_NORM) * THETA0_3D[1],
      THETA0_3D[2] - (sq / THETA0_NORM) * THETA0_3D[2],
    ]);
    const pB = cam.project([
      THETA0_3D[0] - (sq / THETA0_NORM) * THETA0_3D[0] + sq * NULL_DIR_3D[0],
      THETA0_3D[1] - (sq / THETA0_NORM) * THETA0_3D[1] + sq * NULL_DIR_3D[1],
      THETA0_3D[2] - (sq / THETA0_NORM) * THETA0_3D[2] + sq * NULL_DIR_3D[2],
    ]);
    const pC = cam.project(affineLinePt(sq));
    if (pA.visible && pB.visible && pC.visible) {
      g.path(
        [
          [pA.x, pA.y],
          [pB.x, pB.y],
          [pC.x, pC.y],
        ],
        P.gold,
        2.4,
        vecVis * Math.max(0.5, tOrtho),
        false,
        false,
        8,
      );
    }
  }

  // Labels on left 3D stage
  safeText(g, 'Orthogonal Split', 330, 128, 24, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.6, tSplit),
    weight: 700,
  });
  safeText(g, 'Minimum Norm', 595, 818, 25, 'anchor', {
    color: P.gold,
    a: Math.max(tInf * 0.35, tCrush),
    weight: 700,
  });

  // --- RIGHT ANALYTICAL STAGE (x: 1125..1845, clean open space) ---
  const rx = 1485;

  // Line 1: Orthogonal decomposition
  if (tSplit > 0.01) {
    g.tex(
      `\\theta = \\textcolor{${P.green}}{\\theta_0} + \\textcolor{${P.coral}}{v}, \\qquad \\textcolor{${P.green}}{\\theta_0} \\perp \\textcolor{${P.coral}}{v}`,
      rx,
      195,
      36,
      'formula',
      {a: tSplit, glow: 8 * tOrtho},
    );
  }

  // Line 2: Pythagorean squared-norm expansion (Write animation on cue 'focus')
  if (wFocus > 0.005) {
    g.tex(`\\|\\textcolor{${P.green}}{\\theta_0} + \\textcolor{${P.coral}}{v}\\|_2^2 = \\|\\textcolor{${P.green}}{\\theta_0}\\|_2^2 + \\|\\textcolor{${P.coral}}{v}\\|_2^2`, rx, 325, 36, 'formula', {
      a: clamp(wFocus * 2.0),
      write: wFocus,
      glow: 10 * tInf,
    });
  }

  // Live Stacked Squared-Norm Energy Gauge (x: 1245..1725, y: 445..520)
  const barA = Math.max(wFocus * 0.85, tInf);
  if (barA > 0.01) {
    const bx = 1235;
    const by = 455;
    const bh = 46;
    const maxW = 500;
    const baseSq = THETA0_NORM * THETA0_NORM;
    const vSq = vMag * vMag;
    const maxSq = baseSq + 1.12 * 1.12;
    const wBase = (baseSq / maxSq) * maxW;
    const wV = (vSq / maxSq) * maxW;

    g.gradRect([bx, by, wBase, bh], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 1.6,
      a: barA * 0.92,
      glow: 8 * tCrush,
      main: true,
    });
    if (wV > 2) {
      g.gradRect([bx + wBase + 4, by, wV, bh], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 1.6,
        a: barA * 0.92,
        glow: 10 * tInf * (1 - tCrush),
        main: true,
      });
    }
    g.tex('\\|\\theta_0\\|_2^2', bx + wBase * 0.5, by + bh + 34, 24, 'formula', {
      color: P.green,
      a: barA,
    });
    if (wV > 36) {
      g.tex('+\\;\\|v\\|_2^2', bx + wBase + 4 + wV * 0.5, by + bh + 34, 24, 'formula', {
        color: P.coral,
        a: barA * (1 - tCrush),
      });
    }
  }

  // Line 3: Minimum-norm collapse & Moore-Penrose pseudoinverse (clean fade-in, zero write stall)
  if (tCrush > 0.05) {
    const resA = ease((tCrush - 0.05) / 0.65);
    g.tex(
      `\\textcolor{${P.coral}}{v} \\to 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{\\hat{\\theta}_{\\min}} = \\textcolor{${P.green}}{\\theta_0}`,
      rx,
      648,
      36,
      'formula',
      {a: resA, glow: 12 * resA},
    );
  }
  if (tPinv > 0.01) {
    g.tex(`\\hat{\\theta}_{\\min} = X^+ y`, rx, 756, 34, 'formula', {
      color: P.gold,
      a: tPinv * 0.96,
      glow: 10 * tPinv,
    });
  }
}

// ===========================================================================
// s25 · s25_ridge_spectral_shrinkage_plate (2419f)
// 300gsm ARCHIVAL COTTON PAPER + WATERCOLOR + FOUNTAIN-PEN INK PLATE #2!
// ===========================================================================
function s25RidgeSpectralShrinkagePlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wClosed = on(b, 'closedForm', 52);
  const tClosed = on(b, 'closedForm', 44);
  const tWhyInv = on(b, 'whyInv', 44);
  const wPsd = on(b, 'focus', 48);
  const tPsd = on(b, 'focus', 44);
  const tShift = on(b, 'shift', 64);
  const tFullRank = on(b, 'fullRank', 42);
  const wDecay = on(b, 'weightDecay', 52);
  const tDecay = on(b, 'weightDecay', 44);

  // Tactile 300gsm sheet settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 468]);
  }

  // 300gsm Arches archival cotton rag sheet (86.5% wide, 83.6% high, y = 96..840 << 890)
  const px = 130;
  const py = 96;
  const pw = 1660;
  const ph = 744;
  g.paper([px, py, pw, ph], intro, 22907);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prus = PAPER_INK.prussian;
  const emer = PAPER_INK.emerald;
  const ochr = PAPER_INK.ochre;

  // --- Scholarly Masthead + Double Booktabs Rule ---
  safeText(g, 'Ridge Regression · Spectral Shift & Weight Decay', 960, 144, 29, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(215, 1705, 178, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 2501,
  });

  // --- ROW 1 (y = 250): Closed-Form Ridge Estimator ---
  const r1LabelA = Math.max(intro * 0.72, tClosed);
  g.watercolor([215, 224, 7, 52], prus, {
    a: r1LabelA * 0.92,
    t: r1LabelA,
    style: 'bar',
    seed: 2503,
    pooling: 0.85,
  });
  safeText(g, 'Closed-Form Ridge', 240, 250, 23, 'anchor', {
    color: prus,
    a: r1LabelA * 0.96,
    align: 'left',
    weight: 700,
  });

  const eq1Spec = {latex: `\\textcolor{${prus}}{\\hat{\\theta}_{\\rho}} = \\left(\\textcolor{${ink}}{X^T X} + \\textcolor{${ochr}}{\\rho I}\\right)^{-1} X^T y`};
  const eq1X = 1110;
  const eq1Y = 250;
  if (wClosed > 0.55) {
    const washP = ease((wClosed - 0.55) / 0.45);
    const eq1W = measureTex(eq1Spec.latex, 46).width;
    g.watercolor([eq1X - eq1W * 0.5 - 16, eq1Y - 32, eq1W + 32, 64], PAPER_INK.prussianWash, {
      a: 0.46,
      t: washP,
      style: 'wash',
      seed: 2507,
      pooling: 0.85,
    });
  }
  if (wClosed > 0.005) {
    g.tex(eq1Spec.latex, eq1X, eq1Y, 46, 'formula', {
      color: ink,
      a: clamp(wClosed * 2.2),
      write: wClosed,
      ink: 'fountain',
    });
  }

  g.booktabsRule(215, 1705, 326, ruleInk, {
    a: intro * 0.6,
    t: ease(clamp((b.frame - 16) / 50)),
    double: false,
    seed: 2511,
  });

  // --- ROW 2 (y = 354..582): PSD Eigenvalue Shift (Left Spectrum + Right Diagonal Matrix) ---
  const r2A = Math.max(tWhyInv * 0.55, tPsd);
  if (r2A > 0.005) {
    g.watercolor([215, 370, 7, 52], emer, {
      a: r2A * 0.92,
      t: r2A,
      style: 'bar',
      seed: 2513,
      pooling: 0.85,
    });
    safeText(g, 'PSD Shift', 240, 396, 23, 'anchor', {
      color: emer,
      a: r2A * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Row 2 main theorem formula (left-center)
  const eq2 = `\\textcolor{${ink}}{\\lambda_i \\ge 0} \\;\\Longrightarrow\\; \\textcolor{${emer}}{\\lambda_i + \\rho > 0}`;
  if (wPsd > 0.005) {
    if (tShift > 0.25) {
      const sp = ease((tShift - 0.25) / 0.6);
      g.watercolor([650, 366, 290, 58], PAPER_INK.emeraldWash, {
        a: 0.55 * sp,
        t: sp,
        style: 'wash',
        seed: 2517,
        pooling: 0.88,
      });
    }
    g.tex(eq2, 680, 396, 40, 'formula', {
      color: ink,
      a: clamp(wPsd * 2.2),
      write: wPsd,
      ink: 'fountain',
    });
  }

  // Hand-inked real spectral number line (x: 245..1020, y = 516)
  if (r2A > 0.01) {
    const axX0 = 255;
    const axX1 = 1015;
    const axY = 516;
    const zeroX = 365;
    const unitPx = 390;

    g.inkLine([axX0, axY, axX1, axY], ink, {
      st: 2.2,
      a: r2A * 0.88,
      t: r2A,
      arrow: true,
      seed: 2521,
      wobble: 0.5,
    });
    // Zero vertical hairline
    g.inkLine([zeroX, axY - 34, zeroX, axY + 26], PAPER_INK.vermilion, {
      st: 1.8,
      a: r2A * 0.82,
      dashed: true,
      seed: 2523,
      wobble: 0.4,
    });
    g.tex('0', zeroX, axY + 42, 22, 'formula', {color: PAPER_INK.vermilion, a: r2A, ink: 'fountain'});

    // Four sample PSD eigenvalues smoothly shifting right by +rho = 0.28
    const rawLams = [0.0, 0.14, 0.52, 1.08];
    const rhoShift = 0.28;
    rawLams.forEach((lv, idx) => {
      const xOrig = zeroX + lv * unitPx;
      const xDest = zeroX + (lv + rhoShift) * unitPx;
      const xCur = mix(xOrig, xDest, tShift);
      // Ghost origin tick
      g.dot(xOrig, axY, 4.5, sepia, r2A * 0.48);
      // Shift arc
      if (tShift > 0.04) {
        g.inkBezier(
          [xOrig, axY - 6],
          [mix(xOrig, xDest, 0.35), axY - 40],
          [mix(xOrig, xDest, 0.65), axY - 40],
          [xDest, axY - 8],
          ochr,
          {st: 1.8, a: tShift * 0.78, t: tShift, arrow: true, seed: 2530 + idx, wobble: 0.6},
        );
      }
      // Active shifted eigenvalue dot (smooth dual-layer crossfade)
      const [prusA, emerA] = crossfade(tShift);
      if (prusA > 0.01) g.dot(xCur, axY, 7.2, prus, r2A * 0.96 * prusA);
      if (emerA > 0.01) g.dot(xCur, axY, 7.2, emer, r2A * 0.96 * emerA);
    });
    if (tShift > 0.3) {
      g.tex('+\\rho', zeroX + 0.14 * unitPx, axY - 52, 22, 'formula', {
        color: ochr,
        a: ease((tShift - 0.3) / 0.5),
        ink: 'fountain',
      });
    }
  }

  // Right column of Row 2: Hand-inked Diagonal Spectrum Matrix (Lambda + rho I) + Full Rank badge
  if (r2A > 0.02) {
    g.inkLine([1075, 355, 1075, 576], ruleInk, {
      st: 1.2,
      a: r2A * 0.55,
      t: r2A,
      seed: 2541,
      wobble: 0.4,
      wetTip: false,
    });
    const matCx = 1390;
    const matY = 468;
    if (tFullRank > 0.05) {
      g.watercolor([matCx - 240, matY - 76, 480, 152], PAPER_INK.emeraldWash, {
        a: tFullRank * 0.34,
        t: tFullRank,
        style: 'wash',
        seed: 2543,
        pooling: 0.78,
      });
    }
    g.tex(
      `\\Lambda + \\rho I = \\mathrm{diag}\\!\\left(\\textcolor{${emer}}{\\lambda_1 + \\rho},\\; \\dots,\\; \\textcolor{${emer}}{\\lambda_d + \\rho}\\right)`,
      matCx,
      matY - 12,
      28,
      'formula',
      {color: ink, a: r2A * 0.96, ink: 'fountain'},
    );
    safeText(g, 'Strictly Positive · Full Rank', matCx, matY + 56, 22, 'anchor', {
      color: emer,
      a: Math.max(tShift * 0.4, tFullRank) * 0.96,
      weight: 700,
    });
  }

  g.booktabsRule(215, 1705, 598, ruleInk, {
    a: intro * 0.6,
    t: ease(clamp((b.frame - 28) / 50)),
    double: false,
    seed: 2551,
  });

  // --- ROW 3 (y = 682): Gradient Descent Equivalence -> Weight Decay (Eq. 9.2) ---
  const r3A = Math.max(intro * 0.2, tDecay);
  if (r3A > 0.005) {
    g.watercolor([215, 656, 7, 52], ochr, {
      a: r3A * 0.92,
      t: r3A,
      style: 'bar',
      seed: 2557,
      pooling: 0.85,
    });
    safeText(g, 'Weight Decay', 240, 676, 23, 'anchor', {
      color: ochr,
      a: r3A * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Eq. 9.2', 240, 708, 19, 'source', {
      color: sepia,
      a: r3A * 0.9,
      align: 'left',
    });
  }

  const eq3 = `\\theta \\;\\leftarrow\\; \\textcolor{${ochr}}{(1 - \\eta \\lambda)}\\,\\theta \\;-\\; \\eta\\,\\textcolor{${prus}}{\\nabla J(\\theta)}`;
  const eq3X = 1110;
  const eq3Y = 684;
  if (wDecay > 0.55) {
    const washP = ease((wDecay - 0.55) / 0.45);
    g.watercolor([eq3X - 185, eq3Y - 30, 175, 60], PAPER_INK.ochreWash, {
      a: 0.52,
      t: washP,
      style: 'wash',
      seed: 2561,
      pooling: 0.86,
    });
  }
  if (wDecay > 0.005) {
    g.tex(eq3, eq3X, eq3Y, 44, 'formula', {
      color: ink,
      a: clamp(wDecay * 2.2),
      write: wDecay,
      ink: 'fountain',
    });
  }

  // Bottom-right scholarly provenance citation (100% pure ASCII English)
  safeText(g, 'Re, CS229 Spring 2026 L6; Ma & Ng, Ch. 9.1, pp. 137-138', 1715, 804, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s26 · s26_weak_eigenvalues_and_conditioning (2533f)
// Dual Log-Scale Eigenvalue Spectrum & 1/(lambda_i + rho) Noise Amplification
// ===========================================================================
function s26WeakEigenvaluesAndConditioning(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFull = on(b, 'fullRank', 42);
  const tTiny = on(b, 'tiny', 46);
  const tFocus = on(b, 'focus', 48);
  const wBillion = on(b, 'tenBillion', 42);
  const tBillion = on(b, 'tenBillion', 44);
  const tAddRho = on(b, 'addRho', 56);
  const tCollapse = on(b, 'collapse', 64);
  const tWin = on(b, 'win', 44);

  // Smooth physical shift rho: 0 -> 0.1 during tCollapse (shelf enters at tAddRho)
  const rhoNow = mix(0.0, 0.1, tCollapse);

  // --- LOWER CHAMBER: Log-scale Eigenvalues log10(lambda_i + rho) in [-11, 2] ---
  const cleanBotAx = createAxes2D({
    x0: 230,
    y0: 810,
    x1: 1290,
    y1: 525,
    xRange: [0.3, 6.7],
    yRange: [-11, 2],
  });
  drawAxes2D(g, cleanBotAx, {
    a: Math.max(intro * 0.85, tFull),
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  for (const exp of [-10, -5, -1, 1]) {
    const sy = cleanBotAx.py(exp);
    g.line([cleanBotAx.x0, sy, cleanBotAx.x1, sy], P.axis, 1, intro * 0.22);
    g.tex(`10^{${exp}}`, cleanBotAx.x0 - 18, sy, 20, 'formula', {
      color: P.gloss,
      a: intro * 0.88,
      align: 'right',
    });
  }
  safeText(g, 'Eigenvalues', 238, 498, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    align: 'left',
    weight: 700,
  });

  // --- UPPER CHAMBER: Log-scale Noise Gain log10(1 / (lambda_i + rho)) in [-1, 11] ---
  const topAx = createAxes2D({
    x0: 230,
    y0: 428,
    x1: 1290,
    y1: 118,
    xRange: [0.3, 6.7],
    yRange: [-1.5, 11],
  });
  const topA = Math.max(intro * 0.35, tFocus);
  drawAxes2D(g, topAx, {
    a: topA,
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  for (const exp of [0, 3, 6, 10]) {
    const sy = topAx.py(exp);
    g.line([topAx.x0, sy, topAx.x1, sy], P.axis, 1, topA * 0.22);
    g.tex(`10^{${exp}}`, topAx.x0 - 18, sy, 20, 'formula', {
      color: exp === 10 ? P.coral : P.gloss,
      a: topA * 0.9,
      align: 'right',
    });
  }
  safeText(g, 'Noise Gain', 238, 88, 22, 'anchor', {
    color: P.coral,
    a: topA * 0.95,
    align: 'left',
    weight: 700,
  });

  // Bars across the 6 eigen-directions
  const barW = 92;
  const [fragCoral, fragGreen] = crossfade(tCollapse);
  EIGEN_SPECTRUM.forEach((eb, i) => {
    const cx = cleanBotAx.px(eb.idx);
    const effLam = eb.lam + rhoNow;
    const logLam = Math.log10(Math.max(1e-11, effLam));
    const logGain = Math.log10(Math.max(0.05, 1 / effLam));
    const isFragile = i === EIGEN_SPECTRUM.length - 1;

    // Lower eigenvalue bar
    const yTopBot = cleanBotAx.py(logLam);
    const hBot = Math.max(8, cleanBotAx.y0 - yTopBot);
    if (isFragile) {
      if (fragCoral > 0.01) {
        g.gradRect([cx - barW * 0.5, yTopBot, barW, hBot], P.coral, P.orange, {
          dir: 'y',
          line: P.coral,
          st: 1.8,
          a: intro * fragCoral,
          glow: 12 * tTiny,
          main: true,
        });
      }
      if (fragGreen > 0.01) {
        g.gradRect([cx - barW * 0.5, yTopBot, barW, hBot], P.gold, P.green, {
          dir: 'y',
          line: P.gold,
          st: 1.8,
          a: intro * fragGreen,
          glow: 14,
          main: true,
        });
      }
    } else {
      g.gradRect([cx - barW * 0.5, yTopBot, barW, hBot], P.lightCyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 1.4,
        a: intro * 0.84,
        main: i === 0,
      });
    }
    g.tex(eb.labelTex, cx, cleanBotAx.y0 + 28, 22, 'formula', {
      color: isFragile ? P.gold : P.gloss,
      a: intro * 0.92,
    });

    // Upper inverted amplification bar
    if (topA > 0.01) {
      const yTopGain = topAx.py(Math.min(10.5, logGain));
      const hGain = Math.max(8, topAx.y0 - yTopGain);
      if (isFragile) {
        if (fragCoral > 0.01) {
          g.gradRect([cx - barW * 0.5, yTopGain, barW, hGain], P.coral, P.orange, {
            dir: 'y',
            line: P.coral,
            st: 2.0,
            a: topA * fragCoral,
            glow: 18 * tBillion,
            main: true,
          });
        }
        if (fragGreen > 0.01) {
          g.gradRect([cx - barW * 0.5, yTopGain, barW, hGain], P.green, P.cyan, {
            dir: 'y',
            line: P.green,
            st: 2.0,
            a: topA * fragGreen,
            glow: 14,
            main: true,
          });
        }
      } else {
        g.gradRect([cx - barW * 0.5, yTopGain, barW, hGain], P.cyan, P.blue, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.4,
          a: topA * 0.72,
          main: false,
        });
      }
    }
  });

  // Golden horizontal spectral floor shelf rho = 0.1 sweeping across the bottom spectrum
  if (tAddRho > 0.01) {
    const shelfY = cleanBotAx.py(-1); // log10(0.1) = -1
    const shelfX1 = mix(cleanBotAx.x0, cleanBotAx.x1, tAddRho);
    g.line([cleanBotAx.x0, shelfY, shelfX1, shelfY], P.gold, 3.2, tAddRho * 0.96, false, true, true, 12);
    g.tex('\\rho = 0.1', cleanBotAx.x1 + 14, shelfY, 24, 'formula', {
      color: P.gold,
      a: tAddRho,
      align: 'left',
    });
  }

  // --- RIGHT ANALYTICAL READOUT COLUMN (x: 1380..1855) ---
  const rx = 1615;
  safeText(g, 'Conditioning', rx, 130, 25, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.65, tFocus),
    weight: 700,
  });

  // Strictly mutually exclusive phaseSwap between unregularized 10^10 blowup and regularized 10!
  const [blowA, safeA] = phaseSwap(tCollapse);
  if (wBillion > 0.005 && blowA > 0.005) {
    g.tex(
      `\\frac{1}{\\lambda_6} = \\frac{1}{10^{-10}} = \\textcolor{${P.coral}}{10^{10}}`,
      rx,
      270,
      36,
      'formula',
      {a: clamp(wBillion * 2.0) * blowA, write: wBillion, glow: 14 * blowA},
    );
  }
  if (safeA > 0.005) {
    g.tex(
      `\\frac{1}{\\lambda_6 + \\rho} = \\frac{1}{10^{-10} + 0.1} \\approx \\textcolor{${P.green}}{10}`,
      rx,
      270,
      34,
      'formula',
      {a: safeA, glow: 14 * safeA},
    );
  }

  // Bottom-right asymmetry summary: Tiny Bias vs 10^9x Variance Drop
  if (tWin > 0.01) {
    const gy = 565;
    safeText(g, 'Tiny Bias', rx - 150, gy - 26, 22, 'anchor', {
      color: P.gold,
      a: tWin,
      align: 'left',
      weight: 700,
    });
    g.gradRect([rx - 150, gy, 58 * tWin, 24], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.4,
      a: tWin * 0.92,
      main: false,
    });
    g.tex('+0.1', rx - 76, gy + 12, 22, 'formula', {color: P.gold, a: tWin, align: 'left'});

    safeText(g, 'Variance Drop', rx - 150, gy + 82, 22, 'anchor', {
      color: P.green,
      a: tWin,
      align: 'left',
      weight: 700,
    });
    g.gradRect([rx - 150, gy + 108, 340 * tWin, 28], P.cyan, P.green, {
      dir: 'x',
      line: P.green,
      st: 1.6,
      a: tWin * 0.95,
      glow: 12 * tWin,
      main: true,
    });
    g.tex('10^{10} \\to 10', rx, gy + 170, 30, 'formula', {color: P.green, a: tWin});
  }
}

// ===========================================================================
// s27 · s27_numerical_precision_and_fp8 (2804f)
// Parallel FP64 / FP32 / FP8 Bit Rulers + Ill-Conditioned Wave Stabilization
// ===========================================================================
function s27NumericalPrecisionAndFp8(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wKarp = on(b, 'karpathy', 48);
  const tPrec = on(b, 'precision', 44);
  const tCond = on(b, 'cond', 46);
  const tFocus = on(b, 'focus', 48);
  const tFp32 = on(b, 'fp32', 44);
  const tFp8 = on(b, 'fp8', 52);
  const tComp = on(b, 'compound', 50);
  const tStab = on(b, 'stabilize', 64);

  // Top condition-number regularization equation
  if (wKarp > 0.005) {
    g.tex(`\\kappa(X^T X + \\textcolor{${P.gold}}{\\rho} I) = \\frac{\\lambda_{\\max} + \\textcolor{${P.gold}}{\\rho}}{\\lambda_{\\min} + \\textcolor{${P.gold}}{\\rho}}`, 960, 94, 36, 'formula', {
      a: clamp(wKarp * 2.0),
      write: wKarp,
      glow: 8 * tStab,
    });
  }

  // Three parallel precision lanes (y = 265, 475, 685), zero card borders!
  const laneX0 = 235;
  const laneW = 660;
  const waveX0 = 1045;
  const waveX1 = 1805;
  const waveAmp = 54;

  type LaneCfg = {
    name: string;
    bits: number;
    y: number;
    color: string;
    a: number;
    quantStep: number;
    condAmp: number;
    splitNote: string;
    isFp8?: boolean;
  };

  const lanes: LaneCfg[] = [
    {
      name: 'FP64',
      bits: 64,
      y: 268,
      color: P.cyan,
      a: Math.max(intro * 0.72, tPrec * 0.85, tFocus),
      quantStep: 0.015,
      condAmp: 0.06,
      splitNote: '1 + 11 + 52',
    },
    {
      name: 'FP32',
      bits: 32,
      y: 476,
      color: P.blue,
      a: Math.max(intro * 0.65, tPrec * 0.82, tFp32),
      quantStep: 0.045,
      condAmp: 0.14,
      splitNote: '1 + 8 + 23',
    },
    {
      name: 'FP8',
      bits: 8,
      y: 686,
      color: P.gold,
      a: Math.max(intro * 0.55, tPrec * 0.75, tFp8),
      quantStep: 0.28,
      condAmp: mix(0.88, 0.08, tStab) * Math.max(0.45, tComp),
      splitNote: '3 + 5',
      isFp8: true,
    },
  ];

  const [fp8Coral, fp8Green] = crossfade(tStab);

  lanes.forEach((ln, idx) => {
    const la = ln.a;
    if (la <= 0.01) return;

    // Left precision label
    safeText(g, ln.name, 138, ln.y, 28, 'anchor', {
      color: ln.color,
      a: la,
      weight: 700,
    });
    safeText(g, ln.splitNote, 138, ln.y + 34, 20, 'number', {
      color: P.gloss,
      a: la * 0.82,
    });

    // Precision bit ruler: fine 64 / 32 / coarse 8 cells
    const cellGap = ln.bits === 64 ? 2.2 : ln.bits === 32 ? 3.5 : 8.5;
    const cellW = (laneW - cellGap * (ln.bits - 1)) / ln.bits;
    const cellH = ln.isFp8 ? 50 : 38;
    for (let k = 0; k < ln.bits; k++) {
      const cx = laneX0 + k * (cellW + cellGap);
      const isExp = ln.isFp8 ? k >= 1 && k <= 5 : ln.bits === 32 ? k >= 1 && k <= 8 : k >= 1 && k <= 11;
      const cellCol = k === 0 ? P.white : isExp ? ln.color : P.lightCyan;
      g.data([cx, ln.y - cellH * 0.5, Math.max(3, cellW), cellH], cellCol, la * (ln.isFp8 ? 0.88 : 0.72), ln.isFp8 ? 6 * tFp8 : 0);
    }

    // Conduit arrow from bit ruler -> inversion output wave
    g.line([laneX0 + laneW + 24, ln.y, waveX0 - 24, ln.y], ln.color, 2.4, la * 0.82, true, false);

    // Output wave baseline
    g.line([waveX0, ln.y, waveX1, ln.y], P.axis, 1.4, la * 0.45, false, idx === 0 || idx === 2, true);

    // Reconstructed inversion wave trace
    const waveProg = clamp(0.25 * intro + 0.75 * Math.max(tCond, ln.isFp8 ? tFp8 : tFocus));
    const steps = 96;
    const pts: Point[] = [];
    for (let s = 0; s <= steps; s++) {
      const u = (s / steps) * waveProg;
      const sx = mix(waveX0, waveX1, u);
      const val = quantizedInversionWave(u, ln.quantStep, ln.condAmp);
      const sy = Math.max(ln.y - 84, Math.min(ln.y + 84, ln.y - val * waveAmp));
      pts.push([sx, sy]);
    }
    if (pts.length >= 2) {
      if (ln.isFp8) {
        // Reference ideal wave faintly behind FP8
        const refPts: Point[] = [];
        for (let s = 0; s <= 64; s++) {
          const u = (s / 64) * waveProg;
          refPts.push([mix(waveX0, waveX1, u), ln.y - cleanInversionWave(u) * waveAmp]);
        }
        g.path(refPts, P.axis, 1.4, la * 0.45, false, true);
        // Crossfade jagged coral quantization swings -> calm luminous green stabilized wave!
        if (fp8Coral > 0.01) {
          g.path(pts, P.coral, 3.4, la * fp8Coral, true, false, 14 * tComp);
        }
        if (fp8Green > 0.01) {
          g.path(pts, P.green, 3.6, la * fp8Green, true, false, 14);
        }
      } else {
        g.path(pts, ln.color, 3.0, la * 0.94, true, false, 8);
      }
    }
  });

  // Golden +rho stabilizer pulse arriving on FP8 channel at tStab
  if (tStab > 0.01) {
    const gateX = 970;
    const gateY = 686;
    drawRing(g, gateX, gateY, 26, P.gold, {st: 2.8, a: tStab, glow: 14});
    g.tex('+\\rho', gateX, gateY, 22, 'formula', {color: P.gold, a: tStab});
    safeText(g, 'Stabilized', 1685, 782, 23, 'anchor', {
      color: P.green,
      a: tStab * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s28 · s28_l1_lasso_and_sparsity (2511f)
// Classic 2D (theta1, theta2) Twin Comparison: L2 Circle vs L1 LASSO Diamond
// ===========================================================================
function s28L1LassoAndSparsity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wL2 = on(b, 'l2Start', 44);
  const tFocus = on(b, 'focus', 44);
  const tL0 = on(b, 'l0', 46);
  const wL1 = on(b, 'l1', 46);
  const tL1 = on(b, 'l1', 46);
  const tCorners = on(b, 'corners', 64);
  const tKernel = on(b, 'kernel', 48);

  const lCx = 495;
  const rCx = 1365;
  const cy = 532;
  const rBall = 158;
  const axSpan = 255;

  // Top twin constraint equations (generous clearance above ellipses!)
  if (wL2 > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\|\\theta\\|_2^2 \\le c}`, lCx, 78, 40, 'formula', {
      a: clamp(wL2 * 2.0),
      write: wL2,
      glow: 8 * tKernel,
    });
  }
  if (wL1 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\|\\theta\\|_1 \\le c}`, rCx, 78, 40, 'formula', {
      a: clamp(wL1 * 2.0),
      write: wL1,
      glow: 10 * tCorners,
    });
  }

  // Helper to draw a clean 2D parameter plane + expanding empirical risk ellipses
  const olsDx = 136;
  const olsDy = -212; // upper-right quadrant in screen space
  const expand = mix(0.28, 1.0, tCorners);

  const paintPlane = (cx: number, a: number) => {
    g.line([cx - axSpan, cy, cx + axSpan, cy], P.gloss, 2.2, a * 0.85, true, true);
    g.line([cx, cy + axSpan * 0.88, cx, cy - axSpan], P.gloss, 2.2, a * 0.85, true, true);
    g.tex('\\theta_1', cx + axSpan + 34, cy, 24, 'formula', {color: P.gloss, a: a * 0.9});
    g.tex('\\theta_2', cx, cy - axSpan - 26, 24, 'formula', {color: P.gloss, a: a * 0.9});
  };

  // --- LEFT PLANE: L2 Ridge Circle (Smooth Nonzero Tangency) ---
  const leftA = Math.max(intro * 0.82, wL2);
  paintPlane(lCx, leftA);

  const circlePts = rotatedEllipsePts(lCx, cy, rBall, rBall, 0, 72);
  g.poly(circlePts, {
    fill: P.green,
    line: P.green,
    st: 3.0,
    a: leftA * 0.9,
    fillAlpha: 0.16,
    glow: 10 * tKernel,
    main: true,
  });

  // Expanding cyan OLS ellipses on left plane (kissing circle at interior point)
  const ellLevelsL = [0.24, 0.50, 0.76, 1.02];
  ellLevelsL.forEach((lv, idx) => {
    const s = lv * expand;
    const pts = rotatedEllipsePts(lCx + olsDx, cy + olsDy, s * 96, s * 140, -0.46, 64);
    g.path(pts, P.cyan, idx === 3 ? 2.8 : 1.7, leftA * (idx === 3 ? 0.9 : 0.46), idx === 3, false, idx === 3 ? 8 : 0);
  });
  drawGlowDot(g, lCx + olsDx, cy + olsDy, 6.0, P.cyan, {a: leftA, glow: 8});

  // Interior smooth tangency point on circle (angle ~ 64 deg -> both coords strictly nonzero)
  const tangAng = -1.12;
  const txL = lCx + Math.cos(tangAng) * rBall;
  const tyL = cy + Math.sin(tangAng) * rBall;
  if (tCorners > 0.2) {
    const ca = ease((tCorners - 0.2) / 0.6);
    g.line([txL, tyL, txL, cy], P.green, 1.8, ca * 0.8, false, false, true);
    g.line([txL, tyL, lCx, tyL], P.green, 1.8, ca * 0.8, false, false, true);
    drawGlowDot(g, txL, tyL, 9.0, P.green, {a: ca, glow: 16, main: true});
    drawRing(g, txL, tyL, 16, P.white, {st: 2.0, a: ca * 0.8});
  }
  safeText(g, 'L2 Ridge', lCx, 804, 24, 'anchor', {color: P.green, a: leftA * 0.95, weight: 700});
  if (tKernel > 0.01) {
    g.tex('\\langle \\theta, \\theta \\rangle', lCx - 175, cy + 150, 26, 'formula', {
      color: P.lightCyan,
      a: tKernel,
    });
    safeText(g, 'Kernel Ready', lCx - 175, cy + 190, 21, 'anchor', {
      color: P.lightCyan,
      a: tKernel * 0.94,
      weight: 700,
    });
  }

  // --- RIGHT PLANE: L1 LASSO Diamond (Exact Corner Sparsity theta_1 = 0) ---
  const rightA = Math.max(intro * 0.35, tFocus * 0.65, tL1);
  paintPlane(rCx, rightA);

  const diamondPts: Point[] = [
    [rCx, cy - rBall],
    [rCx + rBall, cy],
    [rCx, cy + rBall],
    [rCx - rBall, cy],
  ];
  g.poly(diamondPts, {
    fill: P.gold,
    line: P.gold,
    st: 3.2,
    a: rightA * 0.94,
    fillAlpha: 0.16,
    glow: 12 * tCorners,
    main: true,
  });

  // Expanding cyan OLS ellipses colliding squarely with top corner (rCx, cy - rBall)!
  const ellLevelsR = [0.24, 0.50, 0.76, 1.06];
  ellLevelsR.forEach((lv, idx) => {
    const s = lv * expand;
    const pts = rotatedEllipsePts(rCx + olsDx, cy + olsDy, s * 96, s * 140, -0.46, 64);
    g.path(pts, P.cyan, idx === 3 ? 2.8 : 1.7, rightA * (idx === 3 ? 0.9 : 0.46), idx === 3, false, idx === 3 ? 8 : 0);
  });
  drawGlowDot(g, rCx + olsDx, cy + olsDy, 6.0, P.cyan, {a: rightA, glow: 8});

  // Exact corner tangency at (0, rBall) -> theta_1 = 0!
  if (tCorners > 0.2) {
    const ca = ease((tCorners - 0.2) / 0.6);
    const vx = rCx;
    const vy = cy - rBall;
    g.line([rCx, cy, vx, vy], P.gold, 3.6, ca * 0.9, false, false, false, 10);
    drawGlowDot(g, vx, vy, 10.0, P.gold, {a: ca, glow: 18, main: true});
    drawRing(g, vx, vy, 18, P.white, {st: 2.2, a: ca * 0.85, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{\\theta_1 = 0}`, vx - 120, vy - 18, 28, 'formula', {
      a: ca,
      glow: 10,
    });
    safeText(g, 'Sparsity', vx - 120, vy + 22, 22, 'anchor', {
      color: P.gold,
      a: ca * 0.95,
      weight: 700,
    });
  }
  safeText(g, 'L1 LASSO', rCx, 804, 24, 'anchor', {color: P.gold, a: rightA * 0.95, weight: 700});

  // Compact lower-right discrete L0 non-convex cross-axis glyph (zero overlap with diamond)
  if (tL0 > 0.01) {
    const lx = 1755;
    const ly = 720;
    const lr = 52;
    g.line([lx - lr, ly, lx + lr, ly], P.coral, 3.2, tL0 * 0.9, false, false, false, 8);
    g.line([lx, ly - lr, lx, ly + lr], P.coral, 3.2, tL0 * 0.9, false, false, false, 8);
    drawGlowDot(g, lx, ly, 5.2, P.white, {a: tL0, glow: 6});
    g.tex('\\|\\theta\\|_0', lx, ly - lr - 22, 24, 'formula', {color: P.coral, a: tL0});
    safeText(g, 'Non-Convex', lx, ly + lr + 24, 20, 'anchor', {color: P.coral, a: tL0 * 0.92});
  }
}

// ===========================================================================
// s29 · s29_modern_regularizers_toolkit (2665f)
// Frameless 4-Quadrant Pure-Vector Theater: Dropout, LayerNorm, Augment, Decay
// ===========================================================================
function s29ModernRegularizersToolkit(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWiden = on(b, 'widen', 44);
  const tDrop = on(b, 'dropout', 56);
  const tFocus = on(b, 'focus', 44);
  const tLn = on(b, 'layernorm', 60);
  const tAug = on(b, 'augment', 48);
  const tCat = on(b, 'cat', 56);
  const tDecay = on(b, 'decay', 60);

  // Subtle frameless quadrant crosshairs (ZERO cards, ZERO boxes!)
  const crossA = Math.max(intro * 0.45, tWiden);
  g.line([960, 88, 960, 838], P.axis, 1.5, crossA * 0.42, false, true);
  g.line([120, 464, 1800, 464], P.axis, 1.5, crossA * 0.42, false, true);

  // --- Q1 TOP-LEFT (cx = 520, cy = 260): Dropout Neural Subnetwork ---
  const q1A = Math.max(intro * 0.72, tDrop);
  const lXs = [320, 520, 720];
  const lYs: readonly (readonly number[])[] = [
    [186, 260, 334],
    [150, 222, 296, 368],
    [186, 260, 334],
  ];
  const droppedHidden = new Set([1, 3]); // deterministically silenced hidden units

  // Edges
  for (let i = 0; i < lYs[0].length; i++) {
    for (let j = 0; j < lYs[1].length; j++) {
      const dead = droppedHidden.has(j);
      const ea = q1A * (dead ? mix(0.45, 0.06, tDrop) : mix(0.45, 0.78, tDrop));
      g.line([lXs[0], lYs[0][i], lXs[1], lYs[1][j]], dead ? P.axis : P.cyan, dead ? 1.2 : 2.0, ea);
    }
  }
  for (let j = 0; j < lYs[1].length; j++) {
    for (let k = 0; k < lYs[2].length; k++) {
      const dead = droppedHidden.has(j);
      const ea = q1A * (dead ? mix(0.45, 0.06, tDrop) : mix(0.45, 0.78, tDrop));
      g.line([lXs[1], lYs[1][j], lXs[2], lYs[2][k]], dead ? P.axis : P.cyan, dead ? 1.2 : 2.0, ea);
    }
  }
  // Nodes
  lXs.forEach((nx, li) => {
    lYs[li].forEach((ny, ni) => {
      const dead = li === 1 && droppedHidden.has(ni);
      if (dead) {
        drawRing(g, nx, ny, 14, P.axis, {st: 2.0, a: q1A * mix(0.85, 0.32, tDrop)});
        if (tDrop > 0.05) {
          const d = 10 * tDrop;
          g.line([nx - d, ny - d, nx + d, ny + d], P.coral, 2.8, tDrop * 0.95, false, false, false, 8);
          g.line([nx + d, ny - d, nx - d, ny + d], P.coral, 2.8, tDrop * 0.95, false, false, false, 8);
        }
      } else {
        drawGlowDot(g, nx, ny, 12, li === 1 ? P.gold : P.cyan, {
          a: q1A,
          glow: 10 * Math.max(tDrop, tFocus),
          main: li === 0 && ni === 0,
        });
      }
    });
  });
  safeText(g, 'Dropout', 520, 422, 24, 'anchor', {color: P.cyan, a: q1A * 0.95, weight: 700});

  // --- Q2 TOP-RIGHT (cx = 1400, cy = 260): LayerNorm Unit Circle Projection ---
  const q2Cx = 1400;
  const q2Cy = 256;
  const q2R = 104;
  const q2A = Math.max(intro * 0.55, tLn);
  drawRing(g, q2Cx, q2Cy, q2R, P.lightCyan, {
    st: 2.8,
    a: q2A * 0.92,
    glow: 12 * tLn,
    main: true,
  });
  drawGlowDot(g, q2Cx, q2Cy, 5.0, P.white, {a: q2A * 0.85, glow: 6});

  LAYERNORM_RAW_VECS.forEach(([ang, rawR]) => {
    const rCur = mix(rawR, 1.0, tLn) * q2R;
    const tx = q2Cx + Math.cos(ang) * rCur;
    const ty = q2Cy + Math.sin(ang) * rCur;
    const ghostX = q2Cx + Math.cos(ang) * rawR * q2R;
    const ghostY = q2Cy + Math.sin(ang) * rawR * q2R;
    if (tLn > 0.05) {
      g.line([tx, ty, ghostX, ghostY], P.axis, 1.4, q2A * tLn * 0.45, false, false, true);
      g.dot(ghostX, ghostY, 3.6, P.axis, q2A * tLn * 0.5);
    }
    const [rawCol, normCol] = crossfade(tLn);
    if (rawCol > 0.01) {
      g.line([q2Cx, q2Cy, tx, ty], P.orange, 2.8, q2A * rawCol, true, false, false, 6);
      drawGlowDot(g, tx, ty, 5.8, P.orange, {a: q2A * rawCol, glow: 8});
    }
    if (normCol > 0.01) {
      g.line([q2Cx, q2Cy, tx, ty], P.lightCyan, 2.8, q2A * normCol, true, false, false, 10);
      drawGlowDot(g, tx, ty, 5.8, P.gold, {a: q2A * normCol, glow: 8});
    }
  });
  safeText(g, 'LayerNorm', q2Cx, 422, 24, 'anchor', {color: P.lightCyan, a: q2A * 0.95, weight: 700});

  // --- Q3 BOTTOM-LEFT (cx = 520, cy = 655): Data Augmentation (Geometric Cat + Invariant Label) ---
  const q3A = Math.max(intro * 0.5, tAug);
  const catCx = 415;
  const catCy = 652;
  const catRot = mix(0, 0.24, tCat); // smooth deterministic +13.8 deg rotation -> settles rock-solid!
  const catScale = mix(72, 84, tCat);
  const cR = Math.cos(catRot);
  const sR = Math.sin(catRot);
  const catPts: Point[] = CAT_OUTLINE.map(([x, y]) => [
    catCx + (x * cR - y * sR) * catScale,
    catCy + (x * sR + y * cR) * catScale,
  ]);
  g.poly(catPts, {
    fill: P.purple,
    line: P.purple,
    st: 3.0,
    a: q3A * 0.94,
    fillAlpha: 0.16,
    glow: 10 * tCat,
    main: true,
  });
  // Minimalist cat eyes & nose rotated with contour
  const catFeat = (fx: number, fy: number): Point => [
    catCx + (fx * cR - fy * sR) * catScale,
    catCy + (fx * sR + fy * cR) * catScale,
  ];
  const [leX, leY] = catFeat(-0.28, -0.02);
  const [reX, reY] = catFeat(0.28, -0.02);
  const [noX, noY] = catFeat(0.0, 0.22);
  drawGlowDot(g, leX, leY, 4.8, P.gold, {a: q3A, glow: 6});
  drawGlowDot(g, reX, reY, 4.8, P.gold, {a: q3A, glow: 6});
  drawGlowDot(g, noX, noY, 3.8, P.pink, {a: q3A, glow: 4});

  // Unwavering invariant label arrow -> "cat"
  g.line([catCx + 108, catCy, 646, catCy], P.gold, 3.0, q3A * 0.92, true, false, false, 10 * tCat);
  g.tex('y = \\mathrm{cat}', 735, catCy, 32, 'formula', {
    color: P.gold,
    a: q3A * 0.96,
    glow: 8 * tCat,
  });
  safeText(g, 'Augmentation', 520, 818, 24, 'anchor', {color: P.purple, a: q3A * 0.95, weight: 700});

  // --- Q4 BOTTOM-RIGHT (cx = 1400, cy = 655): Weight Decay Inward Origin Pull ---
  const q4Cx = 1355;
  const q4Cy = 682;
  const q4A = Math.max(intro * 0.5, tDecay);
  // Concentric faint norm rings around origin
  drawRing(g, q4Cx, q4Cy, 68, P.axis, {st: 1.4, a: q4A * 0.5});
  drawRing(g, q4Cx, q4Cy, 134, P.axis, {st: 1.4, a: q4A * 0.42});
  drawGlowDot(g, q4Cx, q4Cy, 6.0, P.white, {a: q4A * 0.92, glow: 8});

  // Original parameter vector theta -> decayed vector (1 - eta*lambda)*theta
  const rawDx = 198;
  const rawDy = -114;
  const decFactor = mix(1.0, 0.68, tDecay);
  const curDx = rawDx * decFactor;
  const curDy = rawDy * decFactor;

  // Faint ghost of unregularized tip
  g.line([q4Cx, q4Cy, q4Cx + rawDx, q4Cy + rawDy], P.axis, 2.0, q4A * 0.55, false, false, true);
  drawGlowDot(g, q4Cx + rawDx, q4Cy + rawDy, 5.0, P.axis, {a: q4A * 0.65});

  // Active shrunken cyan parameter arrow
  g.line([q4Cx, q4Cy, q4Cx + curDx, q4Cy + curDy], P.green, 4.0, q4A * 0.96, true, true, false, 12);
  drawGlowDot(g, q4Cx + curDx, q4Cy + curDy, 7.5, P.green, {a: q4A, glow: 12});

  // Golden inward shrinkage arrow from old tip toward new tip
  if (tDecay > 0.08) {
    g.line(
      [q4Cx + rawDx, q4Cy + rawDy, q4Cx + curDx + 10, q4Cy + curDy - 6],
      P.gold,
      3.4,
      tDecay,
      true,
      false,
      false,
      12,
    );
    g.tex('(1 - \\eta \\lambda)\\theta', q4Cx + 175, q4Cy - 148, 26, 'formula', {
      color: P.gold,
      a: tDecay * 0.96,
    });
  }
  safeText(g, 'Weight Decay', 1400, 818, 24, 'anchor', {color: P.green, a: q4A * 0.95, weight: 700});
}

// ===========================================================================
// s30 · s30_bayesian_map_equivalence (2653f)
// Gaussian Prior x Likelihood -> MAP Mode = L2 Ridge Equivalence
// ===========================================================================
function s30BayesianMapEquivalence(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tBayes = on(b, 'bayes', 44);
  const tFreq = on(b, 'freq', 48);
  const tPrior = on(b, 'prior', 50);
  const wFocus = on(b, 'focus', 48);
  const tFocus = on(b, 'focus', 52);
  const tMode = on(b, 'mapMode', 50);
  const wGauss = on(b, 'gaussEq', 48);
  const wRidge = on(b, 'ridgeEq', 46);
  const tRidge = on(b, 'ridgeEq', 48);

  // --- LEFT STAGE: Gaussian Prior x Likelihood -> Golden Posterior + MAP Plumb Needle ---
  const ax = createAxes2D({
    x0: 125,
    y0: 755,
    x1: 980,
    y1: 215,
    xRange: [-2.6, 3.6],
    yRange: [0, 1.3],
  });
  drawAxes2D(g, ax, {
    a: Math.max(intro * 0.85, tBayes),
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex('\\theta', ax.x1 + 38, ax.y0, 26, 'formula', {color: P.gloss, a: intro * 0.92});

  // Zero reference vertical line
  const zeroX = ax.px(0);
  g.line([zeroX, ax.y0, zeroX, ax.y1 + 20], P.axis, 1.4, intro * 0.42, false, false, true);

  // 1) Likelihood p(S | theta) centered at theta_MLE = 2.05 (cyan)
  const mleMu = 2.05;
  const mleSig = 0.80;
  const likA = Math.max(intro * 0.65, tFreq);
  drawFilledBell(g, ax, x => 0.88 * gauss1D(x, mleMu, mleSig), P.cyan, {
    fillAlpha: 0.18,
    st: 3.2,
    a: likA,
    t: likA,
    glow: 10,
    main: true,
  });
  g.tex('\\hat{\\theta}_{\\mathrm{MLE}}', ax.px(mleMu), ax.y0 + 52, 22, 'formula', {
    color: P.cyan,
    a: likA * 0.92,
  });
  safeText(g, 'Likelihood', ax.px(2.45), ax.py(0.98), 22, 'anchor', {
    color: P.cyan,
    a: likA * 0.95,
    weight: 700,
  });

  // 2) Zero-mean Gaussian Prior p(theta) = N(0, tau^2 I) (purple)
  const priorSig = 1.02;
  const priA = Math.max(intro * 0.25, tPrior);
  if (priA > 0.01) {
    drawFilledBell(g, ax, x => 0.82 * gauss1D(x, 0, priorSig), P.purple, {
      fillAlpha: 0.22,
      st: 3.2,
      a: priA,
      t: priA,
      glow: 10 * tPrior,
      main: true,
    });
    safeText(g, 'Gaussian Prior', ax.px(-0.85), ax.py(0.94), 22, 'anchor', {
      color: P.purple,
      a: priA * 0.95,
      weight: 700,
    });
  }

  // 3) Golden Posterior p(theta | S) proportional to Likelihood * Prior
  const mapMu = (mleMu / (mleSig * mleSig)) / (1 / (mleSig * mleSig) + 1 / (priorSig * priorSig));
  const mapSig = 1 / Math.sqrt(1 / (mleSig * mleSig) + 1 / (priorSig * priorSig));
  if (tFocus > 0.01) {
    drawFilledBell(g, ax, x => 1.12 * gauss1D(x, mapMu, mapSig), P.gold, {
      fillAlpha: 0.25,
      st: 3.8,
      a: tFocus,
      t: tFocus,
      glow: 16 * Math.max(tFocus, tMode),
      main: true,
    });
  }

  // 4) Golden plumb needle locking onto theta_MAP + subtle shrinkage arrow from MLE -> MAP
  if (tMode > 0.01) {
    const mapX = ax.px(mapMu);
    const mapY = ax.py(1.12);
    g.line([mapX, mapY, mapX, mix(mapY, ax.y0, tMode)], P.gold, 3.0, tMode * 0.95, false, true, false, 12);
    drawGlowDot(g, mapX, mapY, 9.0, P.gold, {a: tMode, glow: 16});
    drawGlowDot(g, mapX, ax.y0, 7.2, P.gold, {a: tMode, glow: 12});
    g.tex('\\theta_{\\mathrm{MAP}}', mapX, ax.y0 + 52, 24, 'formula', {
      color: P.gold,
      a: tMode,
      glow: 8,
    });
    safeText(g, 'MAP Estimate', mapX, mapY - 34, 24, 'anchor', {
      color: P.gold,
      a: tMode,
      weight: 700,
    });
    // Horizontal pull arrow from MLE to MAP
    const pullY = ax.y0 - 24;
    g.line([ax.px(mleMu) - 10, pullY, mix(ax.px(mleMu) - 10, mapX + 12, tMode), pullY], P.gold, 2.4, tMode * 0.85, true);
  }

  // --- RIGHT STAGE: Progressive Log-MAP -> L2 Ridge Derivation Cascade ---
  const rx = 1465;

  // Step 1: Bayes MAP objective (Write on 'focus')
  if (wFocus > 0.005) {
    g.tex(
      `\\theta_{\\mathrm{MAP}} = \\arg\\max_{\\theta}\\; \\textcolor{${P.cyan}}{p(S \\mid \\theta)}\\,\\textcolor{${P.purple}}{p(\\theta)}`,
      rx,
      240,
      34,
      'formula',
      {a: clamp(wFocus * 2.0), write: wFocus, glow: 8},
    );
    g.line([1165, 315, 1765, 315], P.axis, 1.4, wFocus * 0.42, false, true);
  }

  // Step 2: Log-posterior expansion (fades cleanly after mode)
  if (tMode > 0.05) {
    const mA = ease((tMode - 0.05) / 0.7);
    g.tex(
      `= \\arg\\max_{\\theta}\\; \\textcolor{${P.cyan}}{\\log p(S \\mid \\theta)} + \\textcolor{${P.purple}}{\\log p(\\theta)}`,
      rx,
      395,
      33,
      'formula',
      {a: mA},
    );
  }

  // Step 3: Gaussian prior -> exact L2 quadratic penalty (Write on 'gaussEq')
  if (wGauss > 0.005) {
    g.tex(`= \\arg\\max_{\\theta}\\; \\textcolor{${P.cyan}}{\\log p(S \\mid \\theta)} - \\textcolor{${P.gold}}{\\frac{1}{2\\tau^2}\\,\\|\\theta\\|_2^2}`, rx, 555, 33, 'formula', {
      a: clamp(wGauss * 2.0),
      write: wGauss,
      glow: 12 * tRidge,
    });
  }

  // Bottom equivalence bridge: Gaussian precision <-> Ridge penalty
  if (wRidge > 0.005) {
    g.line([1210, 668, 1720, 668], P.gold, 1.6, tRidge * 0.55, false, true, true);
    g.tex(`\\textcolor{${P.purple}}{\\mathcal{N}(0,\\, \\tau^2 I)} \\;\\Longleftrightarrow\\; \\textcolor{${P.gold}}{\\rho = \\frac{1}{2\\tau^2}}`, rx, 746, 36, 'formula', {
      a: clamp(wRidge * 2.0),
      write: wRidge,
      glow: 14 * tRidge,
    });
  }
}

// ---------------------------------------------------------------------------
// Act 3 Scene Dispatch Table
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  s21_regularization_framework: s21RegularizationFramework,
  s22_ridge_regression_objective: s22RidgeRegressionObjective,
  s23_underdetermined_nullspace_question: s23UnderdeterminedNullspaceQuestion,
  s24_orthogonality_minimum_norm: s24OrthogonalityMinimumNorm,
  s25_ridge_spectral_shrinkage_plate: s25RidgeSpectralShrinkagePlate,
  s26_weak_eigenvalues_and_conditioning: s26WeakEigenvaluesAndConditioning,
  s27_numerical_precision_and_fp8: s27NumericalPrecisionAndFp8,
  s28_l1_lasso_and_sparsity: s28L1LassoAndSparsity,
  s29_modern_regularizers_toolkit: s29ModernRegularizersToolkit,
  s30_bayesian_map_equivalence: s30BayesianMapEquivalence,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
