// Stanford CS229 Spring 2026 · Lecture 8 · Act 2 (Stochastic Optimization & High-Dimensional Non-Convex Geometry)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   - ZERO CJK on canvas (100% pure geometry + MathJax g.tex + ultra-sparse 1-3 word English labels)
//   - ZERO jitter: 100% locked 2D camera, finite eased motions settling to 60-frame static-shimmer = 0
//   - ZERO cotton-paper plates in Act 2 (pure #000000 velvet mathematical cinema stage)
//   - Question #1 (s05 why_sgd_high_dim_question) keeps (960, 831) pristine for the 180f gold countdown arc
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CORRELATED_SHEAF_ANGLES,
  CORRELATED_SHEAF_LENGTHS,
  FULL_GD_MEAN_VEC,
  FULL_GD_SAMPLE_VECS,
  GD_TRAJECTORY,
  GLOBAL_MIN_X,
  GLOBAL_MIN_Y,
  HESSIAN_EIGENVALUES,
  LOCAL_MIN_X,
  LOCAL_MIN_Y,
  MINIBATCH_SELECTED_INDICES,
  SADDLE_NEG_CURVE,
  SADDLE_POS_CURVE,
  SGD_TRAJECTORY,
  UNBIASED_FAN_VECS,
  UNBIASED_MEAN_VEC,
  contourRing,
  nonConvexLoss1D,
  saddleSurface,
  samplePolyline,
  slicePolyline,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE compliant, zero jitter)
// ---------------------------------------------------------------------------

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {
    st = 3.0,
    a = 1,
    segs = 48,
    dashed = false,
    glow = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.004) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

function drawArrowHead(
  g: Stage,
  tipX: number,
  tipY: number,
  ang: number,
  color: string,
  {size = 13, a = 1, glow = 0}: {size?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.005) return;
  const spread = 0.44;
  const p1: Point = [tipX - Math.cos(ang - spread) * size, tipY - Math.sin(ang - spread) * size];
  const p2: Point = [tipX - Math.cos(ang + spread) * size, tipY - Math.sin(ang + spread) * size];
  g.poly([[tipX, tipY], p1, p2], {fill: color, a, fillAlpha: 1, glow, main: false});
}

function drawVector(
  g: Stage,
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  color: string,
  {
    st = 2.6,
    a = 1,
    t = 1,
    dashed = false,
    glow = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    t?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  g.line([x0, y0, x0 + dx * u, y0 + dy * u], color, st, a, u > 0.12, main, dashed, glow);
}

function drawLossContours(
  g: Stage,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  a: number,
  {main = true}: {main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const levels = [
    {k: 0.16, col: P.gold, alpha: 0.56, st: 2.0},
    {k: 0.30, col: P.lightCyan, alpha: 0.44, st: 1.8},
    {k: 0.46, col: P.cyan, alpha: 0.36, st: 1.6},
    {k: 0.64, col: P.blue, alpha: 0.30, st: 1.5},
    {k: 0.82, col: P.blue, alpha: 0.24, st: 1.4},
    {k: 1.00, col: P.purple, alpha: 0.22, st: 1.3},
  ];
  for (const lv of levels) {
    const pts = contourRing(cx, cy, scaleX * lv.k, scaleY * lv.k, -0.34, 0.09, 72);
    g.path(pts, lv.col, lv.st, a * lv.alpha, main && lv.k >= 0.82, false, lv.k <= 0.18 ? 6 : 0);
  }
  drawGlowDot(g, cx, cy, 4.5, P.gold, {a: a * 0.72, glow: 8});
}

// ===========================================================================
// s01 · full_gradient_descent_rule (2888f)
// ===========================================================================
function fullGradientDescentRule(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLoss = on(b, 'lossAvg', 54);
  const tAssign = on(b, 'assign', 42);
  const tRule = on(b, 'rule', 56);
  const tAlpha = on(b, 'alphaCue', 52);
  const tLin = on(b, 'linearity', 54);
  const tAllN = on(b, 'allN', 46);
  const tAvg = on(b, 'avgAll', 48); // settles cleanly at 2760 (< stableFrame 2800)

  // Left-Center non-convex contour field of J(theta)
  const basinX = 485;
  const basinY = 525;
  drawLossContours(g, basinX, basinY, 435, 260, intro, {main: true});

  // Subtle coordinate guide ticks for parameter space
  g.line([115, 795, 1085, 795], P.axis, 1.4, intro * 0.45, true, true);
  g.line([115, 795, 115, 160], P.axis, 1.4, intro * 0.45, true, true);
  g.tex('\\theta_1', 1072, 822, 24, 'formula', {color: P.gloss, a: intro * 0.75});
  g.tex('\\theta_2', 82, 178, 24, 'formula', {color: P.gloss, a: intro * 0.75});

  // Current parameter theta -> smoothly steps downhill along -alpha * grad J(theta)
  const startX = 815;
  const startY = 342;
  const stepDx = -FULL_GD_MEAN_VEC[0] * 1.18;
  const stepDy = -FULL_GD_MEAN_VEC[1] * 1.18;
  const curX = mix(startX, startX + stepDx, tAvg);
  const curY = mix(startY, startY + stepDy, tAvg);

  // Per-example gradient vectors blooming from theta (coalescing smoothly into mean vector)
  const fanA = Math.max(intro * 0.25, tLoss) * mix(1, 0.22, tAvg);
  if (fanA > 0.01) {
    for (let i = 0; i < FULL_GD_SAMPLE_VECS.length; i++) {
      const [vx, vy] = FULL_GD_SAMPLE_VECS[i];
      const grow = ease(clamp((tLoss * 1.35) - i * 0.03));
      const highlight = mix(0.42, 0.92, tAllN);
      const ax = mix(vx, FULL_GD_MEAN_VEC[0], tAvg * 0.85);
      const ay = mix(vy, FULL_GD_MEAN_VEC[1], tAvg * 0.85);
      drawVector(g, startX, startY, ax, ay, P.cyan, {
        st: mix(1.8, 2.5, tAllN),
        a: fanA * highlight,
        t: Math.max(0.28 * intro, grow),
        glow: 6 * tAllN,
      });
    }
  }

  // Exact full gradient vector (bold white) + downhill step vector (-alpha grad J)
  const meanA = Math.max(tLoss * 0.72, tRule, tAvg);
  drawVector(g, startX, startY, FULL_GD_MEAN_VEC[0], FULL_GD_MEAN_VEC[1], P.white, {
    st: 4.0,
    a: meanA * mix(0.88, 0.45, tAvg),
    t: Math.max(tLoss, tRule),
    glow: 12,
    main: true,
  });
  if (tLoss > 0.4) {
    g.tex('\\nabla_\\theta J(\\theta)', startX + FULL_GD_MEAN_VEC[0] + 24, startY + FULL_GD_MEAN_VEC[1] - 12, 27, 'formula', {
      color: P.white,
      a: ease((tLoss - 0.4) / 0.6) * mix(1, 0.55, tAvg),
      align: 'left',
    });
  }

  // Downhill step arrow in orange-gold
  if (tAlpha > 0.01) {
    drawVector(g, startX, startY, stepDx, stepDy, P.orange, {
      st: 4.4,
      a: tAlpha,
      t: tAlpha,
      glow: 14,
      main: true,
    });
    g.tex('-\\alpha \\nabla_\\theta J(\\theta)', startX + stepDx * 0.52 + 24, startY + stepDy * 0.52 + 44, 28, 'formula', {
      color: P.orange,
      a: tAlpha,
      align: 'left',
    });
  }

  // Ghost at previous theta once step executes
  if (tAvg > 0.02) {
    drawRing(g, startX, startY, 10, P.gloss, {st: 1.8, a: tAvg * 0.55});
    g.line([startX, startY, curX, curY], P.gold, 2.2, tAvg * 0.7, false, false, true);
  }

  // Live parameter point theta
  drawRing(g, curX, curY, 14, P.gold, {st: 2.4, a: intro * 0.9, glow: 10});
  drawGlowDot(g, curX, curY, 7.2, P.white, {a: intro, glow: 14, main: true});
  g.tex('\\theta', curX - 28, curY - 18, 30, 'formula', {color: P.gold, a: intro});

  // Right Mathematical Derivation Column (clean open velvet, no box clutter)
  const rx = 1485;
  // Subtle structural horizontal guide anchors (give balanced geometry width)
  g.line([1215, 295, 1755, 295], P.axis, 1.4, intro * 0.35, false, true);
  g.line([1215, 488, 1755, 488], P.axis, 1.4, Math.max(intro * 0.2, tRule * 0.42), false, true);

  if (tLoss > 0.005) {
    g.tex(
      `J(\\theta) = \\frac{1}{n}\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{J^{(i)}(\\theta)}`,
      rx,
      208,
      38,
      'formula',
      {a: clamp(tLoss * 1.5), write: tLoss, glow: 6},
    );
  }

  if (tRule > 0.005) {
    g.tex(
      `\\theta \\;\\textcolor{${P.gold}}{:=}\\; \\theta - \\textcolor{${P.orange}}{\\alpha}\\,\\textcolor{${P.white}}{\\nabla_\\theta J(\\theta)}`,
      rx,
      392,
      44,
      'formula',
      {a: clamp(tRule * 1.5), write: tRule, glow: 10},
    );
  }

  // Golden callout accent pointing cleanly to := Assignment
  if (tAssign > 0.01) {
    const assignX = 1368;
    drawRing(g, assignX, 392, 26, P.gold, {st: 2.0, a: tAssign * 0.62, glow: 12});
    g.line([assignX, 362, assignX, 326], P.gold, 2.0, tAssign * 0.85, false, false, false, 6);
    safeText(g, 'Assignment', assignX, 314, 21, 'anchor', {color: P.gold, a: tAssign, weight: 700});
  }

  if (tLin > 0.005) {
    g.tex(
      `\\nabla_\\theta J(\\theta) = \\frac{1}{n}\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\nabla_\\theta J^{(i)}(\\theta)}`,
      rx,
      582,
      36,
      'formula',
      {a: clamp(tLin * 1.5), write: tLin, glow: 8},
    );
  }

  // Sparse label anchored cleanly beneath contour stage
  safeText(g, 'Gradient Descent', basinX, 842, 24, 'anchor', {color: P.lightCyan, a: intro * 0.92, weight: 700});
}

// ===========================================================================
// s02 · sgd_single_example_update (2735f)
// ===========================================================================
function sgdSingleExampleUpdate(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAlg = on(b, 'alg1', 46);
  const tSample = on(b, 'sampleJ', 48);
  const tGrad = on(b, 'gradJ', 48);
  const tUpd = on(b, 'updateTheta', 54);
  const tNoisy = on(b, 'noisy', 52);

  // Top-left sampling distribution & top-right single-example update rule
  if (tSample > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{j} \\sim \\mathrm{Unif}\\{1,\\dots,n\\}`,
      425,
      104,
      36,
      'formula',
      {a: clamp(tSample * 1.5), write: tSample, glow: 8},
    );
  }
  if (tUpd > 0.005) {
    g.tex(
      `\\theta := \\theta - \\textcolor{${P.orange}}{\\alpha}\\,\\textcolor{${P.cyan}}{\\nabla_\\theta J^{(j)}(\\theta)}`,
      1330,
      104,
      40,
      'formula',
      {a: clamp(tUpd * 1.5), write: tUpd, glow: 10},
    );
  }

  // Left-Center Contour Map (visual continuity with s01)
  const basinX = 505;
  const basinY = 455;
  drawLossContours(g, basinX, basinY, 375, 215, intro, {main: true});

  const theta0X = 760;
  const theta0Y = 326;
  // True full downhill direction (toward basin) vs skewed noisy single-example step
  const trueDx = -148;
  const trueDy = 86;
  const sgdDx = -98;
  const sgdDy = 134; // ~36 deg off true downhill

  const curX = mix(theta0X, theta0X + sgdDx, tUpd);
  const curY = mix(theta0Y, theta0Y + sgdDy, tUpd);

  // Ghost memory of n full vectors quickly fading out as SGD focuses on single j
  const ghostFade = intro * off(b, 'sampleJ', 44) * 0.42;
  if (ghostFade > 0.01) {
    for (let i = 0; i < FULL_GD_SAMPLE_VECS.length; i++) {
      const [vx, vy] = FULL_GD_SAMPLE_VECS[i];
      drawVector(g, theta0X, theta0Y, vx * 0.68, vy * 0.68, P.blue, {st: 1.5, a: ghostFade});
    }
  }

  // Single-example gradient vector (uphill) & step vector (downhill)
  if (tGrad > 0.01) {
    drawVector(g, theta0X, theta0Y, -sgdDx * 0.85, -sgdDy * 0.85, P.cyan, {
      st: 3.4,
      a: tGrad * mix(1, 0.55, tUpd),
      t: tGrad,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\nabla_\\theta J^{(j)}(\\theta)}`, theta0X - sgdDx * 0.85 + 22, theta0Y - sgdDy * 0.85 - 8, 28, 'formula', {
      a: tGrad,
      align: 'left',
    });
  }

  if (tUpd > 0.01) {
    drawVector(g, theta0X, theta0Y, sgdDx, sgdDy, P.lightCyan, {
      st: 4.0,
      a: tUpd,
      t: tUpd,
      glow: 12,
      main: true,
    });
    drawRing(g, theta0X, theta0Y, 9, P.gloss, {st: 1.8, a: tUpd * 0.55});
  }

  // Noisy angle comparison vs true downhill direction
  if (tNoisy > 0.01) {
    drawVector(g, theta0X, theta0Y, trueDx, trueDy, P.white, {
      st: 2.6,
      a: tNoisy * 0.78,
      t: tNoisy,
      dashed: true,
    });
    const angTrue = Math.atan2(trueDy, trueDx);
    const angSgd = Math.atan2(sgdDy, sgdDx);
    drawArcPath(g, theta0X, theta0Y, 64, angSgd, angTrue, P.coral, {
      st: 2.8,
      a: tNoisy * 0.9,
      glow: 8,
    });
    safeText(g, 'True Downhill', theta0X + trueDx - 14, theta0Y + trueDy - 18, 20, 'gloss', {
      color: P.gloss,
      a: tNoisy * 0.9,
      align: 'right',
    });
  }

  drawRing(g, curX, curY, 13, P.gold, {st: 2.4, a: intro * 0.9, glow: 10});
  drawGlowDot(g, curX, curY, 6.8, P.white, {a: intro, glow: 14, main: true});
  g.tex('\\theta', curX - 24, curY - 22, 28, 'formula', {color: P.gold, a: intro});

  // Right Side: Clean Per-Step Cost Contrast (Full GD = n vs SGD = 1)
  const bx0 = 1235;
  const barMaxW = 470;
  const compA = Math.max(intro * 0.35, tAlg);
  g.line([bx0, 275, bx0, 560], P.axis, 2.0, compA * 0.7, false, true);

  // Full GD cost bar (dims once SGD samples j)
  const fullBarA = compA * mix(0.85, 0.35, tSample);
  g.gradRect([bx0 + 4, 315, barMaxW, 46], P.axis, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.4,
    a: fullBarA,
    main: true,
  });
  safeText(g, 'Full GD', bx0 + 8, 294, 22, 'anchor', {color: P.gloss, a: fullBarA, align: 'left'});
  g.tex('n\\text{ gradients}', bx0 + barMaxW, 294, 24, 'formula', {color: P.coral, a: fullBarA, align: 'right'});

  // SGD cost bar (1/n sliver glowing bright cyan)
  const sgdBarA = Math.max(compA * 0.35, tSample);
  g.gradRect([bx0 + 4, 455, 28, 46], P.cyan, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 2.0,
    a: sgdBarA,
    glow: 12 * tSample,
    main: true,
  });
  safeText(g, 'Single-Example Step', bx0 + 8, 432, 22, 'anchor', {color: P.cyan, a: sgdBarA, align: 'left', weight: 700});
  g.tex('1\\text{ gradient}', bx0 + 52, 478, 26, 'formula', {color: P.gold, a: sgdBarA, align: 'left'});

  // Bottom Dataset Index Strip (1, 2, ..., j, ..., n)
  const stripY = 748;
  const xStart = 210;
  const xEnd = 1710;
  const count = 16;
  const pickIdx = 9; // index j

  g.line([xStart - 28, stripY, xEnd + 28, stripY], P.axis, 1.8, intro * 0.55, false, true);

  // Golden sampling probe smoothly glides from index 2 -> index 9 (no jitter after settling!)
  const probeIdx = mix(2, pickIdx, tSample);
  const probeX = mix(xStart, xEnd, probeIdx / (count - 1));

  for (let i = 0; i < count; i++) {
    const nx = mix(xStart, xEnd, i / (count - 1));
    const isPick = i === pickIdx;
    const [dimA, litA] = crossfade(isPick ? tSample : 0);
    if (isPick) {
      drawGlowDot(g, nx, stripY, 7.5, P.cyan, {a: intro * dimA * 0.72, glow: 6});
      drawGlowDot(g, nx, stripY, 10.5, P.gold, {a: litA, glow: 16, main: true});
      drawRing(g, nx, stripY, 20, P.gold, {st: 2.4, a: litA * 0.9, glow: 10});
    } else {
      const restA = intro * mix(0.72, 0.22, tSample);
      g.dot(nx, stripY, 6.2, P.blue, restA, false, 0);
    }
  }

  // Probe pointer chevron above strip
  if (tSample > 0.01) {
    g.line([probeX, stripY - 46, probeX, stripY - 24], P.gold, 2.8, tSample, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{j}`, probeX, stripY + 42, 30, 'formula', {a: tSample});
  }
  g.tex('1', xStart, stripY + 40, 24, 'formula', {color: P.gloss, a: intro * 0.8});
  g.tex('n', xEnd, stripY + 40, 24, 'formula', {color: P.gloss, a: intro * 0.8});

  // Luminous bezier conduit linking sampled index j up to parameter point theta
  if (tSample > 0.25) {
    const condT = ease((tSample - 0.25) / 0.75);
    const jx = mix(xStart, xEnd, pickIdx / (count - 1));
    g.bezier([jx, stripY - 22], [jx - 40, 580], [theta0X + 160, 520], [theta0X + 12, theta0Y + 14], P.cyan, {
      st: 2.6,
      a: condT * 0.78,
      t: condT,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  safeText(g, 'Uniform Sample j', 960, 840, 24, 'anchor', {color: P.gold, a: Math.max(intro * 0.4, tSample), weight: 700});
}

// ===========================================================================
// s03 · unbiased_gradient_expectation (2734f)
// ===========================================================================
function unbiasedGradientExpectation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tExp = on(b, 'expEq', 64);
  const tFull = on(b, 'fullArrow', 56);
  const tFan = on(b, 'blueFan', 64);
  const tAvg = on(b, 'avgBack', 62);
  const tTrack = on(b, 'tracks', 86); // settles at 2558 (< stableFrame 2620)

  // Top Center Hero Identity (single g.tex)
  if (tExp > 0.005) {
    g.tex(
      `\\mathbb{E}_{j}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_\\theta J^{(j)}(\\theta)}\\right] = \\frac{1}{n}\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\nabla_\\theta J^{(i)}(\\theta)} = \\textcolor{${P.white}}{\\nabla_\\theta J(\\theta)}`,
      960,
      104,
      38,
      'formula',
      {a: clamp(tExp * 1.5), write: tExp, glow: 8},
    );
  }

  // Subtle vertical stage divider
  g.line([960, 195, 960, 810], P.axis, 1.4, intro * 0.32, false, false);

  // ---------------- LEFT ARENA: Vector Fan & Exact Unbiased Mean ----------------
  const ox = 435;
  const oy = 505;
  // Subtle polar compass circles centered at theta
  drawRing(g, ox, oy, 125, P.axis, {st: 1.2, a: intro * 0.34, main: true});
  drawRing(g, ox, oy, 245, P.axis, {st: 1.2, a: intro * 0.28, main: true});
  g.line([ox - 275, oy, ox + 365, oy], P.axis, 1.2, intro * 0.30, false, true);
  g.line([ox, oy - 255, ox, oy + 255], P.axis, 1.2, intro * 0.30, false, true);

  // Fan of 14 blue stochastic vectors (including 2 coral backward vectors)
  const fanVis = Math.max(intro * 0.16, tFan);
  if (fanVis > 0.01) {
    for (let i = 0; i < UNBIASED_FAN_VECS.length; i++) {
      const [vx, vy] = UNBIASED_FAN_VECS[i];
      const isBack = vx < 0;
      const grow = ease(clamp(tFan * 1.35 - i * 0.028));
      const tVec = Math.max(0.22 * intro, grow);
      // As tAvg progresses, subtle lateral cancellation lines fade in
      drawVector(g, ox, oy, vx, vy, isBack ? P.coral : P.cyan, {
        st: isBack ? 2.4 : 2.1,
        a: fanVis * mix(0.76, 0.42, tAvg),
        t: tVec,
        glow: isBack ? 8 : 5,
      });
      // Lateral cancellation projection toward the mean tip
      if (tAvg > 0.05) {
        const tx = ox + vx;
        const ty = oy + vy;
        const mx = ox + UNBIASED_MEAN_VEC[0];
        const my = oy + UNBIASED_MEAN_VEC[1];
        g.line([tx, ty, mix(tx, mx, tAvg), mix(ty, my, tAvg)], isBack ? P.coral : P.blue, 1.2, tAvg * 0.32, false, false, true);
      }
    }
  }

  // Exact White Mean Vector (Full Gradient)
  const meanA = Math.max(intro * 0.45, tFull);
  const meanLen = Math.max(0.45 * intro, tFull);
  drawVector(g, ox, oy, UNBIASED_MEAN_VEC[0], UNBIASED_MEAN_VEC[1], P.white, {
    st: 4.8,
    a: meanA,
    t: meanLen,
    glow: 14,
    main: true,
  });

  // Centroid lock ring at tip of white mean arrow when averaged
  if (tAvg > 0.05) {
    const tipX = ox + UNBIASED_MEAN_VEC[0];
    const tipY = oy + UNBIASED_MEAN_VEC[1];
    drawRing(g, tipX, tipY, mix(34, 15, tAvg), P.gold, {st: 2.8, a: tAvg, glow: 14});
    drawGlowDot(g, tipX, tipY, 5.5, P.gold, {a: tAvg, glow: 12});
    g.tex(`\\textcolor{${P.white}}{\\nabla_\\theta J(\\theta)}`, tipX + 26, tipY + 4, 28, 'formula', {
      a: tAvg,
      align: 'left',
    });
  }

  drawGlowDot(g, ox, oy, 7.5, P.gold, {a: intro, glow: 12, main: true});
  g.tex('\\theta', ox - 28, oy + 26, 28, 'formula', {color: P.gold, a: intro});

  safeText(g, 'Unbiased Estimate', 475, 838, 24, 'anchor', {color: P.cyan, a: intro * 0.94, weight: 700});

  // ---------------- RIGHT ARENA: Smooth GD vs Jagged SGD Trajectory ----------------
  const rBasinX = 1320;
  const rBasinY = 555;
  drawLossContours(g, rBasinX, rBasinY, 375, 215, intro, {main: true});

  // Smooth white GD curve
  const gdT = Math.max(intro * 0.32, tFull);
  const gdPts = slicePolyline(GD_TRAJECTORY, gdT);
  if (gdPts.length >= 2) {
    g.path(gdPts, P.white, 3.8, Math.max(intro * 0.5, tFull), true, false, 10);
    const head = samplePolyline(GD_TRAJECTORY, gdT);
    drawGlowDot(g, head[0], head[1], 6.0, P.white, {a: Math.max(intro * 0.5, tFull), glow: 10});
  }

  // Jagged bright cyan SGD trajectory tracking the white GD spine
  if (tTrack > 0.01) {
    const sgdPts = slicePolyline(SGD_TRAJECTORY, tTrack);
    if (sgdPts.length >= 2) {
      g.path(sgdPts, P.cyan, 2.8, tTrack * 0.96, true, false, 10);
      const sHead = samplePolyline(SGD_TRAJECTORY, tTrack);
      drawGlowDot(g, sHead[0], sHead[1], 6.4, P.cyan, {a: tTrack, glow: 14});
    }
  }

  // Clean minimalist legend inside right arena top-right
  g.line([1560, 224, 1612, 224], P.white, 3.6, meanA, false, false, false, 8);
  safeText(g, 'Full GD', 1626, 224, 21, 'anchor', {color: P.white, a: meanA, align: 'left'});
  if (tTrack > 0.05) {
    g.line([1560, 260, 1612, 260], P.cyan, 3.0, tTrack, false, false, false, 8);
    safeText(g, 'SGD', 1626, 260, 21, 'anchor', {color: P.cyan, a: tTrack, align: 'left'});
  }

  safeText(g, 'Trajectory Tracking', 1425, 838, 24, 'anchor', {color: P.lightCyan, a: intro * 0.94, weight: 700});
}

// ===========================================================================
// s04 · trillion_tokens_scale_cost (2725f)
// ===========================================================================
function trillionTokensScaleCost(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tScale = on(b, 'scaleCue', 46);
  const t2015 = on(b, 'y2015', 52);
  const t2026 = on(b, 'y2026', 62);
  const tImp = on(b, 'impossible', 48);
  const tCorr = on(b, 'correlated', 56);
  const tWash = on(b, 'washOut', 52); // settles at 2554 (< stableFrame 2620)

  // ---------------- LEFT ARENA: Logarithmic Scale Monument (10^0 .. 10^12) ----------------
  const axX0 = 195;
  const axX1 = 1135;
  const axY = 710;
  const rulerA = Math.max(intro * 0.65, tScale);

  // Horizontal log-10 ruler + vertical decade gridlines
  g.line([axX0, axY, axX1 + 24, axY], P.gloss, 2.2, rulerA, true, true);
  const decades = [0, 3, 6, 9, 12];
  for (const d of decades) {
    const sx = mix(axX0, axX1, d / 12);
    g.line([sx, 210, sx, axY], P.axis, 1.2, rulerA * 0.28, false, d === 0 || d === 12);
    g.line([sx, axY - 6, sx, axY + 8], P.gloss, 2.0, rulerA * 0.85);
    g.tex(`10^{${d}}`, sx, axY + 40, 24, 'formula', {color: P.gloss, a: rulerA * 0.9});
  }

  // Upper Track: 2015 · 1M (10^6 Examples)
  const y15 = 300;
  const hBar = 72;
  const w15 = (axX1 - axX0) * 0.5; // 10^6 is halfway on 0..12 log scale
  if (t2015 > 0.01) {
    g.gradRect([axX0, y15, w15 * t2015, hBar], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.8,
      a: t2015,
      glow: 10,
      main: true,
    });
    safeText(g, '2015', axX0 - 24, y15 + hBar * 0.5, 26, 'anchor', {
      color: P.cyan,
      a: t2015,
      align: 'right',
      weight: 700,
    });
    if (t2015 > 0.45) {
      const la = ease((t2015 - 0.45) / 0.55);
      g.tex(`\\textcolor{${P.cyan}}{10^{6}}\\text{ Examples}`, axX0 + w15 + 24, y15 + hBar * 0.5, 30, 'formula', {
        a: la,
        align: 'left',
      });
    }
  }

  // Lower Track: 2026 · 1T (10^12 Tokens)
  const y26 = 490;
  const w26 = axX1 - axX0;
  if (t2026 > 0.01) {
    g.gradRect([axX0, y26, w26 * t2026, hBar], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: t2026,
      glow: 14,
      main: true,
    });
    safeText(g, '2026', axX0 - 24, y26 + hBar * 0.5, 26, 'anchor', {
      color: P.gold,
      a: t2026,
      align: 'right',
      weight: 700,
    });
    if (t2026 > 0.45) {
      const la = ease((t2026 - 0.45) / 0.55);
      g.tex(`\\textcolor{${P.gold}}{10^{12}}\\text{ Tokens}`, axX1 - 20, y26 - 30, 32, 'formula', {
        a: la,
        align: 'right',
      });
    }
  }

  // 6-Order-of-Magnitude Gap Bracket (10^6 -> 10^12)
  if (tImp > 0.01) {
    const xMid = axX0 + w15;
    const brY = 432;
    g.line([xMid, brY, axX1, brY], P.coral, 2.4, tImp * 0.9, false, false, true, 8);
    g.line([xMid, y15 + hBar + 10, xMid, brY], P.coral, 1.8, tImp * 0.75);
    g.line([axX1, brY, axX1, y26 - 10], P.coral, 1.8, tImp * 0.75);
    g.tex(`\\textcolor{${P.coral}}{\\times 10^{6}}`, (xMid + axX1) * 0.5, brY - 26, 32, 'formula', {
      a: tImp,
      write: tImp,
      glow: 10,
    });
  }

  safeText(g, '1M (2015) vs 1T (2026)', (axX0 + axX1) * 0.5, 835, 24, 'anchor', {
    color: P.gold,
    a: rulerA,
    weight: 700,
  });

  // ---------------- RIGHT ARENA: Highly Correlated Gradient Sheaf ----------------
  const sx0 = 1320;
  const sy0 = 600;
  const baseAng = -0.66; // pointing cleanly up-right
  const rightStandby = intro * 0.25;
  const sheafA = Math.max(rightStandby, tCorr);

  // Subtle target cone arc in right arena (keeps stableFrame width balanced cleanly)
  drawArcPath(g, sx0, sy0, 290, baseAng - 0.34, baseAng + 0.34, P.axis, {
    st: 1.6,
    a: sheafA * 0.45,
    dashed: true,
    main: true,
  });
  drawGlowDot(g, sx0, sy0, 7.5, P.gold, {a: Math.max(intro * 0.5, tCorr), glow: 12, main: true});
  g.tex('\\theta', sx0 - 26, sy0 + 24, 28, 'formula', {color: P.gold, a: Math.max(intro * 0.5, tCorr)});

  // 18 tightly correlated cyan per-example vectors
  if (tCorr > 0.01) {
    const picked = new Set([4, 8, 12]);
    for (let i = 0; i < CORRELATED_SHEAF_ANGLES.length; i++) {
      const ang = baseAng + CORRELATED_SHEAF_ANGLES[i];
      const len = CORRELATED_SHEAF_LENGTHS[i];
      const grow = ease(clamp(tCorr * 1.35 - i * 0.02));
      const isSub = picked.has(i);
      const vecA = isSub ? tCorr * 0.95 : tCorr * mix(0.68, 0.24, tWash);
      drawVector(g, sx0, sy0, Math.cos(ang) * len, Math.sin(ang) * len, isSub && tWash > 0.05 ? P.gold : P.cyan, {
        st: isSub ? 3.0 : 1.9,
        a: vecA,
        t: grow,
        glow: isSub ? 10 : 4,
        main: i === 8,
      });
    }
  }

  // Shared downhill signal vector (white consensus direction)
  if (tWash > 0.01) {
    const meanLen = 315;
    drawVector(g, sx0, sy0, Math.cos(baseAng) * meanLen, Math.sin(baseAng) * meanLen, P.white, {
      st: 4.4,
      a: tWash,
      t: tWash,
      glow: 14,
      main: true,
    });
  }

  safeText(g, 'Correlated Gradients', 1530, 835, 24, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.35, tCorr),
    weight: 700,
  });
}

// ===========================================================================
// s05 · why_sgd_high_dim_question (2541f + 180f hold · QUESTION #1)
// Keep (960, 831) r=34 completely clear for the auto-mounted #FFD43B timer!
// ===========================================================================
function whySgdHighDimQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tCurve = on(b, 'drawCurve', 64);
  const tSlide = on(b, 'slideTrap', 110);
  const tNoise = on(b, 'noiseArc', 66);
  const tReject = on(b, 'rejectCue', 56);
  const tPause = on(b, 'pauseCue', 52); // settles at 2056 (>>380f static before hold ends!)

  // Main 1D Non-Convex Axes strictly bounded within y in [180, 695]
  // leaving y in [750, 890] 100% pure black velvet for the (960, 831) countdown ring!
  const ax = createAxes2D({
    x0: 210,
    y0: 695,
    x1: 1710,
    y1: 205,
    xRange: [0.3, 9.7],
    yRange: [0.2, 5.4],
  });

  drawAxes2D(g, ax, {
    a: intro * 0.88,
    gridAlpha: 0.10,
    xTicks: [],
    yTicks: [],
    main: true,
  });
  g.tex('\\theta', ax.x1 + 42, ax.y0, 28, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('J(\\theta)', ax.x0 - 52, ax.y1 - 8, 28, 'formula', {color: P.gloss, a: intro * 0.9});

  // Subtle shaded area beneath the 1D non-convex curve
  const curveT = Math.max(intro * 0.18, tCurve);
  if (curveT > 0.02) {
    const fillPts: Point[] = [[ax.px(0.3), ax.y0]];
    const xEnd = mix(0.3, 9.7, curveT);
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const xv = mix(0.3, xEnd, i / steps);
      fillPts.push([ax.px(xv), Math.max(185, Math.min(ax.y0, ax.py(nonConvexLoss1D(xv))))]);
    }
    fillPts.push([ax.px(xEnd), ax.y0]);
    g.poly(fillPts, {fill: P.blue, fill2: P.purple, a: curveT * 0.20, fillAlpha: 1, main: false});
  }

  // Sculpted 1D Non-Convex Loss Curve
  drawCurve2D(g, ax, nonConvexLoss1D, {
    steps: 120,
    color: P.cyan,
    st: 4.2,
    a: intro,
    t: curveT,
    glow: 12,
    main: true,
  });

  // Local Minimum Trap markers
  const locX = ax.px(LOCAL_MIN_X);
  const locY = ax.py(LOCAL_MIN_Y);
  const globX = ax.px(GLOBAL_MIN_X);
  const globY = ax.py(GLOBAL_MIN_Y);

  // Iterate ball smoothly rolls down left slope (x=0.88 -> LOCAL_MIN_X) with a tiny damped settle
  const startBallX = 0.88;
  const damp = Math.sin(tSlide * Math.PI * 2.5) * Math.exp(-tSlide * 4.2) * (1 - tSlide) * 0.24;
  const ballXVal = mix(startBallX, LOCAL_MIN_X, tSlide) + damp;
  const ballYVal = nonConvexLoss1D(ballXVal);
  const bx = ax.px(ballXVal);
  const by = ax.py(ballYVal);

  if (tCurve > 0.35) {
    const ba = ease((tCurve - 0.35) / 0.45);
    drawGlowDot(g, bx, by - 10, 10.5, P.cyan, {a: ba, glow: 16, main: true});
    drawRing(g, bx, by - 10, 16, P.white, {st: 2.0, a: ba * 0.72});
  }

  // Horizontal zero-gradient tangent & coral trap halo once settled in local minimum
  const trappedA = ease((tSlide - 0.65) / 0.35);
  if (trappedA > 0.01) {
    g.line([locX - 96, locY, locX + 96, locY], P.coral, 2.6, trappedA * 0.9, false, false, false, 8);
    drawRing(g, locX, locY - 10, 28, P.coral, {st: 2.4, a: trappedA * 0.85, glow: 10});
    g.tex(`\\textcolor{${P.coral}}{J'(\\theta) = 0}`, locX, locY + 46, 28, 'formula', {
      a: trappedA,
      write: trappedA,
    });
    safeText(g, 'Local Minimum Trap', locX, locY + 86, 22, 'anchor', {
      color: P.coral,
      a: trappedA,
      weight: 700,
    });
  }

  // Deep Global Minimum marker on the right
  const globA = ease((tCurve - 0.72) / 0.28);
  if (globA > 0.01) {
    drawRing(g, globX, globY, 13, P.green, {st: 2.6, a: globA * 0.9, glow: 10});
    drawGlowDot(g, globX, globY, 5.2, P.green, {a: globA, glow: 10});
    safeText(g, 'Global Minimum', globX, ax.y0 + 26, 22, 'anchor', {
      color: P.green,
      a: globA * 0.92,
      weight: 700,
    });
  }

  // Tentative dashed noise-hop arc over barrier -> fades & gently crossed out on rejectCue
  if (tNoise > 0.01) {
    const hopA = tNoise * mix(0.86, 0.18, tReject);
    g.bezier(
      [locX + 10, locY - 22],
      [locX + 165, 210],
      [globX - 185, 200],
      [globX - 14, globY - 24],
      P.gold,
      {st: 2.8, a: hopA, t: tNoise, arrow: true, dashed: true, glow: 8 * (1 - tReject)},
    );
    if (tReject > 0.05) {
      const cx = (locX + globX) * 0.5;
      const cy = 278;
      g.line([cx - 18, cy - 18, cx + 18, cy + 18], P.coral, 3.2, tReject * 0.88, false, false, false, 8);
      g.line([cx + 18, cy - 18, cx - 18, cy + 18], P.coral, 3.2, tReject * 0.88, false, false, false, 8);
    }
  }

  // Top Socratic Question Prompt (appears on Pause cue, well above plot & far from (960, 831) timer!)
  if (tPause > 0.01) {
    safeText(g, 'Why no trap in high dimensions?', 960, 84, 34, 'question', {
      color: P.gold,
      a: tPause,
      weight: 700,
    });
    g.tex(`\\theta \\in \\mathbb{R}^{d},\\quad d \\sim 10^{6}\\text{ to }10^{11}`, 960, 142, 30, 'formula', {
      color: P.lightCyan,
      a: clamp(tPause * 1.4),
      write: tPause,
    });
  }
}

// ===========================================================================
// s06 · hessian_saddle_geometry (2607f) — CINEMA v4 3D SADDLE SHOWPIECE!
// ===========================================================================
function hessianSaddleGeometry(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTwo = on(b, 'twoCond', 56);
  const tHess = on(b, 'hessCond', 48);
  const tKac = on(b, 'kacRice', 52);
  const tSaddle = on(b, 'saddleCue', 54);
  const tSki = on(b, 'skiCue', 76); // finishes by 2368 -> 239f 100% static!

  // Smooth finite monotonic 3D camera sweep (0..2360 -> 100% locked afterward, zero shimmer!)
  const orbitT = ease(clamp(b.frame / 2360));
  const cam = makeCam3D({
    yaw: mix(-0.84, -0.44, orbitT),
    pitch: mix(0.42, 0.48, orbitT),
    dist: 4.65,
    cx: 650,
    cy: 438,
    scale: 930,
    target: [0, 0, -0.05],
    lightDir: [0.46, -0.52, 0.72],
  });

  // Base 3D reference grid below the saddle
  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: -0.82,
    stepX: 0.4,
    stepY: 0.4,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.22,
    borderAlpha: intro * 0.56,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [-0.82, 0.88],
    origin: [-1.2, -1.2, -0.82],
    ticks: 4,
    color: P.axis,
    a: intro * 0.65,
    st: 1.8,
    main: true,
  });

  // Full 3D Hyperbolic Paraboloid Saddle Surface z = 0.52 * (u^2 - v^2)
  drawSurface3D(g, cam, saddleSurface, [-1.2, 1.2], [-1.2, 1.2], {
    nu: 24,
    nv: 24,
    color: P.blue,
    color2: P.purple,
    wireColor: P.cyan,
    wireSt: 0.75,
    a: intro * 0.72,
    shadeStrength: 0.52,
    yMaxScreen: 855,
    main: true,
  });

  // Principal Curvature Slice 1: Positive curvature upward parabola (lambda_1 > 0, Emerald Green)
  drawCurve3D(g, cam, SADDLE_POS_CURVE, P.green, {
    st: 4.2,
    a: intro * mix(0.88, 1, tHess),
    glow: 12,
    main: true,
  });

  // Principal Curvature Slice 2: Negative curvature escape valley (lambda_2 < 0, Coral)
  drawCurve3D(g, cam, SADDLE_NEG_CURVE, P.coral, {
    st: 4.4,
    a: intro * mix(0.85, 1, tSaddle),
    glow: 14,
    main: true,
  });

  // Saddle Critical Point at Origin (0, 0, 0)
  const originP = cam.project([0, 0, 0.02]);
  if (originP.visible) {
    drawRing(g, originP.x, originP.y, 15, P.gold, {st: 2.6, a: intro * 0.92, glow: 12});
    drawGlowDot(g, originP.x, originP.y, 6.2, P.white, {a: intro, glow: 12});
  }

  // Projected principal curvature labels near ends of the two curves
  const posTip = cam.project([1.18, 0, saddleSurface(1.18, 0) + 0.16]);
  if (posTip.visible && tHess > 0.05) {
    g.tex(`\\textcolor{${P.green}}{\\lambda_1 > 0}`, posTip.x + 14, posTip.y - 12, 26, 'formula', {
      a: tHess,
      align: 'left',
    });
  }
  const negTip = cam.project([0, -1.18, saddleSurface(0, -1.18) - 0.04]);
  if (negTip.visible && tSaddle > 0.05) {
    g.tex(`\\textcolor{${P.coral}}{\\lambda_2 < 0}`, negTip.x + 28, Math.min(812, negTip.y - 4), 26, 'formula', {
      a: tSaddle,
      align: 'left',
    });
  }

  // Skier-particle escaping dramatically down the front negative-curvature coral valley
  const escapeT = clamp(tSaddle * 0.25 + tSki * 0.75);
  if (escapeT > 0.01) {
    const vCur = mix(-0.05, -1.14, escapeT);
    const trailPts: Vec3[] = [];
    for (let i = 0; i <= 24; i++) {
      const vi = mix(-0.05, vCur, i / 24);
      trailPts.push([0, vi, saddleSurface(0, vi) + 0.03]);
    }
    drawCurve3D(g, cam, trailPts, P.cyan, {st: 4.2, a: escapeT, glow: 14});
    const ballP = cam.project([0, vCur, saddleSurface(0, vCur) + 0.05]);
    if (ballP.visible) {
      drawGlowDot(g, ballP.x, ballP.y, 9.2, P.cyan, {a: escapeT, glow: 18});
      drawRing(g, ballP.x, ballP.y, 14.5, P.white, {st: 2.0, a: escapeT * 0.85});
    }
  }

  // ---------------- RIGHT MATHEMATICAL PANEL: Conditions & Hessian Spectrum ----------------
  const rx = 1525;
  if (tTwo > 0.005) {
    g.tex(
      `\\nabla J(\\theta) = 0,\\quad \\textcolor{${P.gold}}{H(\\theta) \\succeq 0}`,
      rx,
      172,
      36,
      'formula',
      {a: clamp(tTwo * 1.5), write: tTwo, glow: 8},
    );
  }
  if (tHess > 0.005) {
    g.tex(
      `\\forall i \\in \\{1,\\dots,d\\}:\\; \\textcolor{${P.green}}{\\lambda_i(H) \\ge 0}`,
      rx,
      260,
      30,
      'formula',
      {a: clamp(tHess * 1.5), write: tHess, glow: 6},
    );
  }

  // Hessian Eigenvalue Spectrum Strip
  const specX0 = 1280;
  const specX1 = 1775;
  const specMid = (specX0 + specX1) * 0.5;
  const specY = 495;
  const specA = Math.max(intro * 0.32, tHess);

  // Translucent negative vs positive half-axis bands
  g.gradRect([specX0, specY - 26, specMid - specX0, 52], P.coral, P.bg, {
    dir: 'x',
    line: P.coral,
    st: 1.0,
    a: specA * mix(0.22, 0.42, tSaddle),
    main: true,
  });
  g.gradRect([specMid, specY - 26, specX1 - specMid, 52], P.bg, P.green, {
    dir: 'x',
    line: P.green,
    st: 1.0,
    a: specA * 0.30,
    main: true,
  });

  // Real eigenvalue axis + zero tick
  g.line([specX0 - 10, specY, specX1 + 14, specY], P.gloss, 2.2, specA * 0.9, true, true);
  g.line([specMid, specY - 40, specMid, specY + 40], P.white, 2.2, specA * 0.85);
  g.tex('0', specMid, specY + 60, 24, 'formula', {color: P.white, a: specA * 0.9});
  g.tex(`\\textcolor{${P.coral}}{\\lambda < 0}`, specX0 + 82, specY - 56, 26, 'formula', {a: specA});
  g.tex(`\\textcolor{${P.green}}{\\lambda > 0}`, specX1 - 82, specY - 56, 26, 'formula', {a: specA});

  // d Eigenvalue dots scattering across negative & positive half-axes
  for (let i = 0; i < HESSIAN_EIGENVALUES.length; i++) {
    const lam = HESSIAN_EIGENVALUES[i];
    const ex = mix(specMid, lam < 0 ? specX0 + 18 : specX1 - 18, Math.abs(lam));
    const isNeg = lam < 0;
    const dotAppear = ease(clamp(specA * 1.4 - i * 0.025));
    const col = isNeg ? P.coral : P.green;
    drawGlowDot(g, ex, specY, isNeg ? 6.8 : 5.4, col, {
      a: dotAppear * (isNeg ? mix(0.7, 1, tSaddle) : 0.85),
      glow: isNeg ? 14 * Math.max(0.4, tSaddle) : 6,
    });
  }

  safeText(g, 'Hessian Spectrum', rx, 616, 23, 'anchor', {color: P.lightCyan, a: specA, weight: 700});

  if (tKac > 0.01) {
    safeText(g, 'Kac-Rice', rx, 690, 24, 'anchor', {color: P.gold, a: tKac, weight: 700});
  }
  safeText(g, 'Saddle Point', 655, 840, 24, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.45, tSaddle),
    weight: 700,
  });
}

// ===========================================================================
// s07 · minibatch_variance_gpu_tradeoff (2510f)
// ===========================================================================
function minibatchVarianceGpuTradeoff(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tExt = on(b, 'extremes', 46);
  const tGpu = on(b, 'gpuCluster', 52);
  const tAlg2 = on(b, 'alg2', 56);
  const tSampleB = on(b, 'sampleB', 54);
  const tPar = on(b, 'parallel', 68); // settles at 2180 (< stableFrame 2400)

  // Top Hero Equation (Algorithm 2 Mini-Batch SGD)
  if (tAlg2 > 0.005) {
    g.tex(`\\theta := \\theta - \\frac{\\textcolor{${P.orange}}{\\alpha}}{\\textcolor{${P.gold}}{B}} \\sum_{k=1}^{\\textcolor{${P.gold}}{B}} \\textcolor{${P.cyan}}{\\nabla_\\theta J^{(j_k)}(\\theta)}`, 960, 106, 40, 'formula', {
      a: clamp(tAlg2 * 1.5),
      write: tAlg2,
      glow: 10,
    });
  }

  // ---------------- LEFT STAGE: Dataset Pool & Sampling B Without Replacement ----------------
  const dsX = 250;
  const dsY0 = 260;
  const dsY1 = 720;
  const nPool = 16;
  const selectedSet = new Set(MINIBATCH_SELECTED_INDICES);

  g.line([dsX - 75, dsY0 - 16, dsX - 75, dsY1 + 16], P.axis, 1.8, intro * 0.55, false, true);
  g.line([dsX + 75, dsY0 - 16, dsX + 75, dsY1 + 16], P.axis, 1.8, intro * 0.55, false, true);

  for (let i = 0; i < nPool; i++) {
    const sy = mix(dsY0, dsY1, i / (nPool - 1));
    const isSingle = i === 7;
    const isBatch = selectedSet.has(i);
    // Single-example mode highlights only index 7; Mini-batch mode highlights 8 distinct indices
    const singleLit = isSingle ? tGpu * (1 - tSampleB) : 0;
    const batchLit = isBatch ? tSampleB : 0;
    const active = clamp(singleLit + batchLit);

    if (active > 0.02) {
      drawGlowDot(g, dsX, sy, mix(5.5, 8.2, active), isSingle && tSampleB < 0.5 ? P.coral : P.gold, {
        a: active,
        glow: 12,
        main: i === 1 || i === 14,
      });
    }
    g.dot(dsX, sy, 5.2, P.blue, intro * mix(0.65, 0.22, tSampleB) * (1 - active * 0.8), false, 0);
  }
  safeText(g, 'Mini-Batch B', dsX, 792, 24, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.45, tSampleB),
    weight: 700,
  });

  // ---------------- CENTER STAGE: 10,000 GPUs Parallel Matrix (12 x 8 Tiles) ----------------
  const cols = 12;
  const rows = 8;
  const gx0 = 585;
  const gy0 = 262;
  const cellW = 54;
  const cellH = 54;
  const gap = 6;
  const gridW = cols * cellW + (cols - 1) * gap;
  const gridH = rows * cellH + (rows - 1) * gap;
  const gxMid = gx0 + gridW * 0.5;

  g.rect([gx0 - 14, gy0 - 14, gridW + 28, gridH + 28], P.axis, 1.6, Math.max(intro * 0.5, tGpu) * 0.7, true);
  safeText(g, '10,000 GPUs', gxMid, 212, 24, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.45, tGpu),
    weight: 700,
  });

  // Mode readout swap (B = 1 starving vs Mini-Batch B saturated)
  const [b1A, bParA] = phaseSwap(tPar);
  if (tGpu > 0.05 && b1A > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{B = 1}`, gxMid, 792, 28, 'formula', {a: tGpu * b1A});
  }
  if (bParA > 0.01) {
    safeText(g, 'GPU Parallelism', gxMid, 792, 24, 'anchor', {
      color: P.green,
      a: bParA,
      weight: 700,
    });
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = gx0 + c * (cellW + gap);
      const ty = gy0 + r * (cellH + gap);
      const isLeadTile = r === 3 && c === 0;
      const waveDelay = (c * 0.045 + r * 0.03);
      const parLit = ease(clamp(tPar * 1.45 - waveDelay));

      // Idle dark tile base
      g.data([tx, ty, cellW, cellH], P.axis, intro * 0.16 * (1 - parLit * 0.7));

      // Single-example starving highlight (ONLY 1 tile lit during B = 1!)
      if (isLeadTile && tGpu > 0.01 && parLit < 0.99) {
        g.data([tx, ty, cellW, cellH], P.coral, tGpu * (1 - parLit), 14);
      }
      // Full parallel saturation under Mini-Batch B
      if (parLit > 0.01) {
        g.gradRect([tx, ty, cellW, cellH], P.cyan, P.green, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.0,
          a: parLit * 0.88,
          glow: (c + r) % 5 === 0 ? 8 : 0,
          main: (r === 0 && c === 0) || (r === rows - 1 && c === cols - 1),
        });
      }
    }
  }

  // Smooth data fibers from sampled dataset indices -> GPU cluster
  for (let idx = 0; idx < MINIBATCH_SELECTED_INDICES.length; idx++) {
    const i = MINIBATCH_SELECTED_INDICES[idx];
    const sy = mix(dsY0, dsY1, i / (nPool - 1));
    const ty = gy0 + idx * (cellH + gap) + cellH * 0.5;
    const isSingle = i === 7;
    const fiberA = isSingle ? Math.max(tGpu * 0.85, tSampleB * 0.8) : tSampleB * 0.78;
    if (fiberA > 0.01) {
      g.bezier([dsX + 14, sy], [dsX + 165, sy], [gx0 - 125, ty], [gx0 - 16, ty], isSingle && tSampleB < 0.3 ? P.coral : P.cyan, {
        st: 2.0,
        a: fiberA,
        t: isSingle ? Math.max(tGpu, tSampleB) : tSampleB,
        glow: 6,
      });
    }
  }

  // ---------------- RIGHT STAGE: Parallel Gradient Averaging -> Clean Step ----------------
  const avgX = 1545;
  const avgY = 492;
  const outVis = Math.max(intro * 0.35, tExt);

  // Parallel output streams from GPU cluster converging to 1/B averaging node
  for (let r = 0; r < rows; r++) {
    const fy = gy0 + r * (cellH + gap) + cellH * 0.5;
    const isLead = r === 3;
    const streamA = isLead ? Math.max(tGpu * 0.8, tPar * 0.85) : tPar * 0.75;
    if (streamA > 0.01) {
      g.bezier([gx0 + gridW + 16, fy], [gx0 + gridW + 115, fy], [avgX - 85, avgY], [avgX - 30, avgY], isLead && tPar < 0.3 ? P.coral : P.green, {
        st: 2.1,
        a: streamA,
        t: isLead ? Math.max(tGpu, tPar) : tPar,
        glow: 6,
      });
    }
  }

  // Averaging Hub
  drawRing(g, avgX, avgY, 34, P.gold, {st: 2.8, a: outVis, glow: 12, main: true});
  g.tex('\\frac{1}{B}', avgX, avgY, 26, 'formula', {color: P.gold, a: outVis});

  // High-variance B=1 step arrow vs Clean low-variance Mini-Batch arrow
  if (tGpu > 0.05) {
    drawVector(g, avgX + 38, avgY, 175, -108, P.coral, {
      st: 2.6,
      a: tGpu * mix(0.9, 0.25, tPar),
      t: tGpu,
      dashed: true,
    });
  }
  if (tPar > 0.05) {
    drawVector(g, avgX + 38, avgY, 205, 0, P.white, {
      st: 4.8,
      a: tPar,
      t: tPar,
      glow: 14,
      main: true,
    });
  }

  safeText(g, 'Low-Variance Step', 1625, 792, 24, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.35, tPar),
    weight: 700,
  });
}

// ===========================================================================
// s08 · general_loss_optimizer_loop (2511f)
// ===========================================================================
function generalLossOptimizerLoop(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBlue = on(b, 'blueprint', 46);
  const tMod = on(b, 'modelLoss', 50);
  const tMb = on(b, 'minibatch', 50);
  const tUnsup = on(b, 'unsup', 52);
  const tYGone = on(b, 'yGone', 58);
  const tSame = on(b, 'sameLoop', 54);
  const tEvery = on(b, 'everySys', 52); // settles at 2212 (< stableFrame 2400)

  const cx = 960;
  const cy = 462;
  const R = 232;

  // Four glowing circular conduit arcs connecting West -> North -> East -> South -> West
  const arcBaseA = Math.max(intro * 0.42, tBlue);
  const gapRad = 0.27;
  const quadrants: readonly [number, number, string, number][] = [
    [Math.PI + gapRad, Math.PI * 1.5 - gapRad, P.cyan, Math.max(arcBaseA, tMod)],       // W -> N
    [Math.PI * 1.5 + gapRad, Math.PI * 2 - gapRad, P.gold, Math.max(arcBaseA, tMb)],    // N -> E
    [gapRad, Math.PI * 0.5 - gapRad, P.green, Math.max(arcBaseA, tMb)],                 // E -> S
    [Math.PI * 0.5 + gapRad, Math.PI - gapRad, P.lightCyan, Math.max(arcBaseA, tSame)], // S -> W
  ];

  for (const [a0, a1, col, qa] of quadrants) {
    drawArcPath(g, cx, cy, R, a0, a1, col, {st: 3.6, a: qa * 0.9, glow: 10, main: true});
    const tipX = cx + Math.cos(a1) * R;
    const tipY = cy + Math.sin(a1) * R;
    drawArrowHead(g, tipX, tipY, a1 + Math.PI * 0.5, col, {size: 13, a: qa, glow: 8});
  }

  // Subtle central parameter emblem
  drawRing(g, cx, cy, 52, P.gold, {st: 2.2, a: arcBaseA * 0.72, glow: 10});
  g.tex('\\theta', cx, cy, 40, 'formula', {color: P.gold, a: arcBaseA});

  // Station 1 (West): Differentiable Model
  const wx = cx - R - 80;
  const wy = cy;
  drawGlowDot(g, cx - R, cy, 10, P.cyan, {a: Math.max(arcBaseA, tMod), glow: 14, main: true});
  safeText(g, 'Model', wx - 16, wy - 28, 24, 'anchor', {color: P.cyan, a: Math.max(arcBaseA, tMod), align: 'right', weight: 700});
  if (tMod > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}`, wx - 16, wy + 18, 32, 'formula', {
      a: clamp(tMod * 1.5),
      write: tMod,
      align: 'right',
    });
  }

  // Station 2 (North): Per-Example Loss (phaseSwap smoothly drops y^(i) on yGone!)
  drawGlowDot(g, cx, cy - R, 10, P.gold, {a: Math.max(arcBaseA, tMod), glow: 14, main: true});
  safeText(g, 'Per-Example Loss', cx, cy - R - 92, 24, 'anchor', {color: P.gold, a: Math.max(arcBaseA, tMod), weight: 700});
  const [supLossA, unsupLossA] = phaseSwap(tYGone);
  if (supLossA > 0.01 && tMod > 0.05) {
    g.tex(
      `J^{(i)}(\\theta) = \\ell\\!\\left(h_\\theta(x^{(i)}),\\;\\textcolor{${P.coral}}{y^{(i)}}\\right)`,
      cx,
      cy - R - 46,
      32,
      'formula',
      {a: tMod * supLossA, write: 1},
    );
  }
  if (unsupLossA > 0.01) {
    g.tex(
      `J^{(i)}(\\theta) = \\ell\\!\\left(\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\right)`,
      cx,
      cy - R - 46,
      32,
      'formula',
      {a: unsupLossA, write: 1, glow: 8},
    );
  }

  // Station 3 (East): Mini-Batch Average
  const ex = cx + R + 42;
  drawGlowDot(g, cx + R, cy, 10, P.gold, {a: Math.max(arcBaseA, tMb), glow: 14, main: true});
  safeText(g, 'Mini-Batch Avg', ex, cy - 30, 24, 'anchor', {color: P.gold, a: Math.max(arcBaseA, tMb), align: 'left', weight: 700});
  if (tMb > 0.005) {
    g.tex(`\\frac{1}{B}\\sum_{k=1}^{B} \\nabla_\\theta J^{(j_k)}(\\theta)`, ex, cy + 20, 28, 'formula', {
      color: P.lightCyan,
      a: clamp(tMb * 1.5),
      write: tMb,
      align: 'left',
    });
  }

  // Station 4 (South): Gradient Step
  drawGlowDot(g, cx, cy + R, 10, P.green, {a: Math.max(arcBaseA, tMb), glow: 14, main: true});
  safeText(g, 'Gradient Step', cx, cy + R + 42, 24, 'anchor', {color: P.green, a: Math.max(arcBaseA, tMb), weight: 700});
  g.tex(`\\theta := \\theta - \\alpha \\hat{g}`, cx, cy + R + 88, 32, 'formula', {
    color: P.white,
    a: Math.max(arcBaseA * 0.5, tMb),
  });

  // Left Input Streams: x^(i) (permanent cyan) + y^(i) (coral, vanishes cleanly on yGone!)
  const inX0 = 175;
  const inX1 = 445;
  g.line([inX0, cy - 42, inX1, cy - 42], P.cyan, 3.0, intro * 0.92, true, true, false, 8);
  g.tex(`\\textcolor{${P.cyan}}{x^{(i)}}`, inX0 - 24, cy - 42, 32, 'formula', {a: intro, align: 'right'});

  const yFeedA = intro * off(b, 'yGone', 54);
  if (yFeedA > 0.01) {
    g.line([inX0, cy + 52, inX1, cy + 52], P.coral, 3.0, yFeedA * 0.92, true, false, false, 8);
    g.tex(`\\textcolor{${P.coral}}{y^{(i)}}`, inX0 - 24, cy + 52, 32, 'formula', {a: yFeedA, align: 'right'});
    safeText(g, 'Label', (inX0 + inX1) * 0.5, cy + 84, 20, 'gloss', {color: P.coral, a: yFeedA * 0.85});
  }

  // Right Mode Indicators (Supervised & Unsupervised riding on the exact same loop)
  const mx = 1650;
  const supBadgeA = intro * mix(0.92, 0.52, tUnsup) + tEvery * 0.44;
  const unsupBadgeA = Math.max(intro * 0.22, tUnsup);
  drawGlowDot(g, mx - 115, 222, 6.5, P.cyan, {a: clamp(supBadgeA), glow: 10, main: true});
  safeText(g, 'Supervised', mx - 96, 222, 23, 'anchor', {color: P.cyan, a: clamp(supBadgeA), align: 'left', weight: 700});

  drawGlowDot(g, mx - 115, 274, 6.5, P.purple, {a: unsupBadgeA, glow: 12 * tUnsup, main: true});
  safeText(g, 'Unsupervised', mx - 96, 274, 23, 'anchor', {color: P.purple, a: unsupBadgeA, align: 'left', weight: 700});

  safeText(g, 'Unified Loop', 275, 832, 24, 'anchor', {color: P.lightCyan, a: arcBaseA, weight: 700});
}

// ===========================================================================
// s09 · two_fundamental_questions (2543f)
// ===========================================================================
function twoFundamentalQuestions(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTwo = on(b, 'twoQ', 46);
  const tQ1 = on(b, 'q1', 54);
  const tQ2 = on(b, 'q2', 54);
  const tBp = on(b, 'backprop', 48);
  const tToday = on(b, 'todayQ1', 56); // settles at 2414 (< stableFrame 2460)

  // Center hairline divider
  g.line([960, 150, 960, 795], P.axis, 1.5, intro * mix(0.45, 0.22, tToday), false, false);

  // ---------------- LEFT SANCTUARY: 1. Architecture (Bright Cyan Focus) ----------------
  const lcx = 500;
  const lA = Math.max(intro * 0.42, tTwo * 0.65, tQ1);
  // Subtle radiant perimeter frame highlighting Today's protagonist
  g.rect([195, 170, 610, 625], P.cyan, mix(1.4, 3.0, tToday), lA * mix(0.32, 0.92, tToday), true, false, 14 * tToday);

  // Deeply composed neural architecture emblem (4 layered vertical columns, forward cyan flow)
  const lCols = [285, 428, 572, 715];
  const lNodes: readonly (readonly number[])[] = [
    [290, 385, 480],
    [255, 340, 425, 510],
    [255, 340, 425, 510],
    [335, 435],
  ];
  for (let c = 0; c < lCols.length - 1; c++) {
    for (const yA of lNodes[c]) {
      for (const yB of lNodes[c + 1]) {
        g.bezier(
          [lCols[c], yA],
          [mix(lCols[c], lCols[c + 1], 0.45), yA],
          [mix(lCols[c], lCols[c + 1], 0.55), yB],
          [lCols[c + 1], yB],
          c === 1 ? P.lightCyan : P.cyan,
          {st: 1.7, a: lA * mix(0.36, 0.62, tToday), glow: 4 * tToday},
        );
      }
    }
  }
  for (let c = 0; c < lCols.length; c++) {
    for (const ny of lNodes[c]) {
      drawGlowDot(g, lCols[c], ny, 7.2, c === lCols.length - 1 ? P.gold : P.cyan, {
        a: lA,
        glow: 10 + 6 * tToday,
        main: c === 0 || c === lCols.length - 1,
      });
    }
  }

  // Hero Equation for Q1
  if (tQ1 > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\bar{h}_\\theta(x)}`, lcx, 608, 56, 'formula', {
      a: clamp(tQ1 * 1.5),
      write: tQ1,
      glow: 12 * Math.max(0.4, tToday),
    });
  }
  safeText(g, '1. Architecture', lcx, 700, 30, 'anchor', {color: P.cyan, a: lA, weight: 700});
  if (tToday > 0.01) {
    safeText(g, 'Today', lcx, 754, 23, 'anchor', {color: P.gold, a: tToday, weight: 700});
  }

  // ---------------- RIGHT SANCTUARY: 2. Backpropagation (Gold Standby) ----------------
  const rcx = 1420;
  const rBase = Math.max(intro * 0.35, tTwo * 0.6, tQ2);
  const rDim = mix(1, 0.38, tToday);
  const rA = rBase * rDim;

  g.rect([1115, 170, 610, 625], P.gold, 1.5, rA * 0.38, true);

  // Reverse-mode gradient graph emblem (right-to-left gold backward flow)
  const rCols = [1205, 1348, 1492, 1635];
  for (let c = 0; c < rCols.length - 1; c++) {
    for (const yA of lNodes[c]) {
      for (const yB of lNodes[c + 1]) {
        g.line([rCols[c + 1], yB, rCols[c], yA], P.gold, 1.6, rA * 0.42, c === 0, false, false, 4);
      }
    }
  }
  for (let c = 0; c < rCols.length; c++) {
    for (const ny of lNodes[c]) {
      drawGlowDot(g, rCols[c], ny, 6.8, c === 0 ? P.orange : P.gold, {
        a: rA,
        glow: 8,
        main: c === 0 || c === rCols.length - 1,
      });
    }
  }

  // Hero Equation for Q2
  if (tQ2 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J^{(i)}(\\theta)}`, rcx, 608, 52, 'formula', {
      a: clamp(tQ2 * 1.5) * rDim,
      write: tQ2,
      glow: 8 * rDim,
    });
  }
  safeText(g, '2. Backpropagation', rcx, 700, 30, 'anchor', {color: P.gold, a: rA, weight: 700});
  if (tBp > 0.01) {
    safeText(g, 'Next Lecture', rcx, 754, 23, 'anchor', {color: P.gloss, a: tBp * rDim});
  }
}

// ===========================================================================
// s10 · architecture_bridge_to_neurons (2544f)
// ===========================================================================
function architectureBridgeToNeurons(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNotes = on(b, 'notesRef', 46);
  const tRelu = on(b, 'reluCue', 48);
  const tMlp = on(b, 'mlpCue', 48);
  const tAct = on(b, 'actCue', 46);
  const tRes = on(b, 'resCue', 48);
  const tNorm = on(b, 'normCue', 48);
  const tConv = on(b, 'convCue', 48);
  const tTrans = on(b, 'transCue', 56);
  // Closing spotlight gently embraces Node #1 (ReLU Neuron) as bridge to Act 3 (2290..2410 -> static by 2410)
  const tBridge = onAt(b, 2290, 96);

  const spineY = 470;
  const xs = [230, 520, 810, 1100, 1390, 1680] as const;

  // Horizontal evolution spine across all 6 stages (spans 76% width immediately for clean framing)
  g.line([xs[0] - 85, spineY, xs[5] + 85, spineY], P.axis, 1.6, intro * 0.32, false, true);
  // Subtle top/bottom structural rail guides so height is generous at both stableFrames
  g.line([xs[0] - 60, 225, xs[5] + 60, 225], P.axis, 1.0, intro * 0.16, false, true);
  g.line([xs[0] - 60, 715, xs[5] + 60, 715], P.axis, 1.0, intro * 0.16, false, true);

  // Illuminated progression segments between consecutive modules
  const segTriggers = [tMlp, tRes, tNorm, tConv, tTrans];
  const segColors = [P.cyan, P.lightCyan, P.green, P.gold, P.orange];
  for (let i = 0; i < 5; i++) {
    const st = segTriggers[i];
    if (st > 0.01) {
      const xA = xs[i] + 92;
      const xB = xs[i + 1] - 92;
      g.line([xA, spineY, mix(xA, xB, st), spineY], segColors[i], 2.8, st * mix(0.85, 0.42, tBridge), true, false, false, 6);
    }
  }

  // Top-left ReLU equation milestone above Node 1
  if (tRelu > 0.005) {
    g.tex(`\\mathrm{ReLU}(t) = \\max\\{t,\\, 0\\}`, 345, 138, 36, 'formula', {
      color: P.cyan,
      a: clamp(tRelu * 1.5),
      write: tRelu,
      glow: 10,
    });
  }
  if (tNotes > 0.01) {
    safeText(g, 'Notes Ch. 7.2 - 7.3', 1650, 138, 22, 'anchor', {
      color: P.gloss,
      a: tNotes * mix(0.85, 0.45, tBridge),
      align: 'right',
    });
  }

  const otherDim = mix(1, 0.44, tBridge);

  // --- Module 1 (x = 230): Single ReLU Neuron (Hero Focus -> Act 3!) ---
  const a1 = Math.max(intro * 0.35, tRelu);
  const x1 = xs[0];
  drawRing(g, x1, spineY, mix(78, 92, tBridge), P.cyan, {
    st: mix(2.2, 3.6, tBridge),
    a: a1 * mix(0.65, 1.0, tBridge),
    glow: 12 + 8 * tBridge,
    main: true,
  });
  // Crisp mini ReLU kinked hockey-stick plot inside the circle
  g.line([x1 - 54, spineY + 26, x1 + 54, spineY + 26], P.axis, 1.4, a1 * 0.65);
  g.line([x1, spineY + 42, x1, spineY - 46], P.axis, 1.4, a1 * 0.65);
  g.path(
    [
      [x1 - 48, spineY + 26],
      [x1, spineY + 26],
      [x1 + 46, spineY - 36],
    ],
    P.cyan,
    4.0,
    a1,
    true,
    false,
    12,
  );
  drawGlowDot(g, x1, spineY + 26, 6.2, P.gold, {a: a1, glow: 14});
  safeText(g, 'ReLU Neuron', x1, 615, 24, 'anchor', {color: P.cyan, a: a1, weight: 700});
  if (tBridge > 0.05) {
    safeText(g, 'Single Neuron', x1, 662, 21, 'anchor', {color: P.gold, a: tBridge, weight: 700});
  }

  // --- Module 2 (x = 520): MLP + Smooth Activations ---
  const a2 = Math.max(intro * 0.22, tMlp) * otherDim;
  const x2 = xs[1];
  const mlpXs = [x2 - 46, x2, x2 + 46];
  const mlpYs = [
    [spineY - 34, spineY + 34],
    [spineY - 48, spineY, spineY + 48],
    [spineY - 26, spineY + 26],
  ];
  for (let c = 0; c < 2; c++) {
    for (const ya of mlpYs[c]) {
      for (const yb of mlpYs[c + 1]) {
        g.line([mlpXs[c], ya, mlpXs[c + 1], yb], P.lightCyan, 1.5, a2 * 0.65);
      }
    }
  }
  for (let c = 0; c < 3; c++) {
    for (const ny of mlpYs[c]) drawGlowDot(g, mlpXs[c], ny, 5.4, P.lightCyan, {a: a2, glow: 8});
  }
  // Smooth gated activation accent wave above MLP on actCue
  if (tAct > 0.02) {
    const wavePts: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = mix(-2.2, 2.2, i / 24);
      const swish = u / (1 + Math.exp(-1.7 * u));
      wavePts.push([x2 + u * 22, spineY - 108 - swish * 18]);
    }
    g.path(wavePts, P.gold, 2.6, tAct * otherDim, false, false, 8);
  }
  safeText(g, 'MLP', x2, 615, 24, 'anchor', {color: P.lightCyan, a: a2, weight: 700});

  // --- Module 3 (x = 810): ResNet Skip Connection ---
  const a3 = Math.max(intro * 0.22, tRes) * otherDim;
  const x3 = xs[2];
  g.gradRect([x3 - 42, spineY - 58, 84, 34], P.green, P.cyan, {dir: 'x', line: P.green, st: 1.6, a: a3 * 0.85});
  g.gradRect([x3 - 42, spineY + 12, 84, 34], P.green, P.cyan, {dir: 'x', line: P.green, st: 1.6, a: a3 * 0.85});
  g.line([x3, spineY - 24, x3, spineY + 12], P.white, 2.0, a3 * 0.8);
  // Skip-connection emerald arc bypassing the blocks
  g.bezier([x3, spineY - 76], [x3 + 88, spineY - 76], [x3 + 88, spineY + 68], [x3 + 16, spineY + 68], P.gold, {
    st: 3.2,
    a: a3,
    arrow: true,
    glow: 10,
  });
  drawRing(g, x3, spineY + 68, 13, P.gold, {st: 2.2, a: a3, glow: 8});
  g.text('+', x3, spineY + 68, 22, 'anchor', {color: P.gold, a: a3, weight: 700});
  safeText(g, 'ResNet', x3, 615, 24, 'anchor', {color: P.green, a: a3, weight: 700});

  // --- Module 4 (x = 1100): LayerNorm / RMSNorm Unit Sphere ---
  const a4 = Math.max(intro * 0.22, tNorm) * otherDim;
  const x4 = xs[3];
  drawRing(g, x4, spineY, 64, P.gold, {st: 2.8, a: a4, glow: 10});
  const normAngs = [-2.5, -1.6, -0.7, 0.2, 1.1, 2.1, 2.9];
  for (let i = 0; i < normAngs.length; i++) {
    const ang = normAngs[i];
    const rRaw = i % 2 === 0 ? 94 : 34;
    const rCur = mix(rRaw, 64, tNorm);
    const px = x4 + Math.cos(ang) * rCur;
    const py = spineY + Math.sin(ang) * rCur;
    g.line([x4, spineY, px, py], P.gold, 1.6, a4 * 0.55);
    drawGlowDot(g, px, py, 5.2, P.gold, {a: a4, glow: 8});
  }
  safeText(g, 'LayerNorm', x4, 615, 23, 'anchor', {color: P.gold, a: a4, weight: 700});
  safeText(g, 'RMSNorm', x4, 650, 21, 'gloss', {color: P.gloss, a: a4 * 0.85});

  // --- Module 5 (x = 1390): Conv Sliding Filter ---
  const a5 = Math.max(intro * 0.22, tConv) * otherDim;
  const x5 = xs[4];
  const nTaps = 7;
  for (let i = 0; i < nTaps; i++) {
    const tx = mix(x5 - 66, x5 + 66, i / (nTaps - 1));
    const inKernel = i >= 2 && i <= 4;
    g.data([tx - 8, spineY + 14, 16, 36], inKernel ? P.orange : P.blue, a5 * (inKernel ? 0.92 : 0.45), inKernel ? 8 : 0);
  }
  // Sliding 3-tap kernel bracket & output node
  g.rect([x5 - 33, spineY + 8, 66, 48], P.orange, 2.2, a5 * 0.9, false, false, 8);
  g.line([x5 - 22, spineY + 8, x5, spineY - 46], P.orange, 1.8, a5 * 0.8);
  g.line([x5, spineY + 8, x5, spineY - 46], P.orange, 1.8, a5 * 0.8);
  g.line([x5 + 22, spineY + 8, x5, spineY - 46], P.orange, 1.8, a5 * 0.8);
  drawGlowDot(g, x5, spineY - 50, 7.2, P.orange, {a: a5, glow: 10});
  safeText(g, 'Conv', x5, 615, 24, 'anchor', {color: P.orange, a: a5, weight: 700});

  // --- Module 6 (x = 1680): Transformers (Distant All-to-All Attention Halo) ---
  const a6 = Math.max(intro * 0.20, tTrans * 0.85) * otherDim;
  const x6 = xs[5];
  drawRing(g, x6, spineY, 68, P.purple, {st: 2.0, a: a6 * 0.72, glow: 12});
  const tokPts: Point[] = Array.from({length: 6}, (_, i) => {
    const th = -Math.PI * 0.5 + (i / 6) * Math.PI * 2;
    return [x6 + Math.cos(th) * 54, spineY + Math.sin(th) * 54] as Point;
  });
  for (let i = 0; i < tokPts.length; i++) {
    for (let j = i + 1; j < tokPts.length; j++) {
      g.line([tokPts[i][0], tokPts[i][1], tokPts[j][0], tokPts[j][1]], P.purple, 1.3, a6 * 0.46);
    }
  }
  for (const [tx, ty] of tokPts) drawGlowDot(g, tx, ty, 5.2, P.pink, {a: a6, glow: 8});
  safeText(g, 'Transformers', x6, 615, 24, 'anchor', {color: P.purple, a: a6, weight: 700});

  safeText(g, 'Modern Modules', 960, 836, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.85, 0.55, tBridge),
    weight: 700,
  });
}

// ===========================================================================
// Export Act 2 Painter
// ===========================================================================
const scenes: Record<string, Draw> = {
  full_gradient_descent_rule: fullGradientDescentRule,
  sgd_single_example_update: sgdSingleExampleUpdate,
  unbiased_gradient_expectation: unbiasedGradientExpectation,
  trillion_tokens_scale_cost: trillionTokensScaleCost,
  why_sgd_high_dim_question: whySgdHighDimQuestion,
  hessian_saddle_geometry: hessianSaddleGeometry,
  minibatch_variance_gpu_tradeoff: minibatchVarianceGpuTradeoff,
  general_loss_optimizer_loop: generalLossOptimizerLoop,
  two_fundamental_questions: twoFundamentalQuestions,
  architecture_bridge_to_neurons: architectureBridgeToNeurons,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
