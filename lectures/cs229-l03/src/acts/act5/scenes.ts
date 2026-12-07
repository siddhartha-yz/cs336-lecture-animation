// Stanford CS229 L03 · Act 5 (Logistic Gradient Ascent Derivation, LMS Paradox & Newton Bridge)
// True 3Blue1Brown v4 Pure-English Cinema Standard:
// - 0 CJK characters anywhere on canvas (100% pure English + LaTeX math)
// - 0 PPT clutter (no headers, no bilingualAnchor bottom banners, no prose sentences)
// - 0-jitter locked 2D camera (no breatheCam, no unbounded Math.sin oscillations; 60f static shimmer maxDelta = 0)
// - 10 scenes (l03_41..l03_50) tightly synced to English Orus word timings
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
  CLASSIFICATION_CORE,
  CLASSIFICATION_WITH_OUTLIER,
  HILL_GA_TRAJ_3D,
  HILL_PEAK,
  ITERATIVE_SIGMOID_SLOPES,
  VALLEY_GA_STEPS,
  VALLEY_LEVELS,
  VALLEY_NEWTON_STEPS,
  concaveLogLik1D,
  concaveLogLik1DSlope,
  hillHeight,
  linearFailedFit,
  logisticPred,
  sigmoid,
  sigmoidDeriv,
  valleyContourRing,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v3 / v4 Geometric Helpers (100% PALETTE compliant, zero glass cards)
// ---------------------------------------------------------------------------

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const mu = 1 - u;
  return [
    mu * mu * mu * p0[0] + 3 * mu * mu * u * c1[0] + 3 * mu * u * u * c2[0] + u * u * u * p1[0],
    mu * mu * mu * p0[1] + 3 * mu * mu * u * c1[1] + 3 * mu * u * u * c2[1] + u * u * u * p1[1],
  ];
}

function drawPolylineProgress(
  g: Stage,
  pts: readonly Point[],
  progress: number,
  color: string,
  st: number,
  a: number,
  glow = 0,
  main = true,
  dashed = false,
): Point | null {
  const u = clamp(progress);
  if (a <= 0.005 || pts.length < 2 || u <= 0.001) return null;
  const segCount = pts.length - 1;
  const total = u * segCount;
  const full = Math.floor(total);
  const frac = total - full;
  const out: Point[] = [];
  for (let i = 0; i <= Math.min(full, segCount); i++) {
    out.push(pts[i]);
  }
  let tip: Point = out[out.length - 1];
  if (full < segCount && frac > 0.001) {
    const aPt = pts[full];
    const bPt = pts[full + 1];
    tip = [mix(aPt[0], bPt[0], frac), mix(aPt[1], bPt[1], frac)];
    out.push(tip);
  }
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
  return tip;
}

function drawCheckmark(g: Stage, cx: number, cy: number, size: number, color: string, a: number, glow = 10): void {
  if (a <= 0.005) return;
  g.path(
    [
      [cx - size * 0.45, cy + size * 0.02],
      [cx - size * 0.1, cy + size * 0.42],
      [cx + size * 0.56, cy - size * 0.38],
    ],
    color,
    3.6,
    a,
    false,
    false,
    glow,
  );
}

// ===========================================================================
// s01 · l03_41_single_example_log_lik_deriv (2398f)
// Gradient ascent target -> single training example (x, y) -> partial derivative of single-example log-likelihood
// ===========================================================================
const S01_DATA_AX = createAxes2D({
  x0: 175,
  y0: 816,
  x1: 835,
  y1: 468,
  xRange: [0, 8.8],
  yRange: [-0.08, 1.12],
});

const S01_LIK_AX = createAxes2D({
  x0: 1085,
  y0: 816,
  x1: 1745,
  y1: 468,
  xRange: [-2.4, 3.2],
  yRange: [-1.8, 1.4],
});

function singleExampleLogLikDeriv(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGrad = on(b, 'gradAscent', 44);
  const tFocus = on(b, 'focus', 44);
  const tSingle = on(b, 'singleSample', 46);
  const tLog = on(b, 'logLik', 46);
  const tSecond = on(b, 'secondTerm', 44);
  const tPart = on(b, 'partialOp', 36);

  // --- Upper Symbolic Stage (y = 104..372) ---
  const topY = mix(186, 106, tSingle);
  const topDim = mix(1, 0.36, tLog);
  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha\\,\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`,
    960,
    topY,
    48,
    'formula',
    {a: intro * topDim, write: onAt(b, 12, 44), glow: 8 * Math.max(tGrad, tFocus) * (1 - tLog * 0.7)},
  );

  // Subtle purple-cyan ribbon fanning down from partial ell / partial theta_j to single-example starting point
  if (tLog > 0.01) {
    g.zoomRibbon([1000, 1180, topY + 42], [250, 1670, 214], P.purple, {
      fill2: P.cyan,
      line: P.purple,
      st: 1.4,
      a: tLog * 0.42,
      fillAlpha: 0.1,
      t: tLog,
      main: true,
    });
  }

  // Main Single-Example Log-Likelihood Derivative Starting Equation (y = 290)
  if (tLog > 0.005) {
    const [aFirst, aFull] = crossfade(tSecond);
    if (aFirst > 0.005) {
      g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.purple}}{\\ell(\\theta)} = \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\Bigl[\\textcolor{${P.green}}{y}\\log \\textcolor{${P.cyan}}{g(\\theta^T x)} \\;\\textcolor{${P.axis}}{+\\; (1-y)\\log\\bigl(1-g(\\theta^T x)\\bigr)}\\Bigr]`,
        960,
        290,
        36,
        'formula',
        {a: tLog * aFirst, write: on(b, 'logLik', 46)},
      );
    }
    if (aFull > 0.005) {
      g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.purple}}{\\ell(\\theta)} = \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\Bigl[\\textcolor{${P.green}}{y}\\log \\textcolor{${P.cyan}}{g(\\theta^T x)} + (1-\\textcolor{${P.green}}{y})\\log\\bigl(1-\\textcolor{${P.cyan}}{g(\\theta^T x)}\\bigr)\\Bigr]`,
        960,
        290,
        36,
        'formula',
        {a: tLog * aFull, write: 1, glow: 7 * tPart},
      );
    }
    // Rock-steady golden cursor underlines beneath both partial/partial theta_j operators
    if (tPart > 0.01) {
      g.line([532, 358, 594, 358], P.gold, 2.8, tPart * 0.94, false, true, false, 12);
      drawGlowDot(g, 563, 358, 5.2, P.gold, {a: tPart, glow: 12});
      g.line([714, 358, 774, 358], P.gold, 2.8, tPart * 0.94, false, true, false, 12);
      drawGlowDot(g, 744, 358, 5.2, P.gold, {a: tPart, glow: 12});
    }
  }

  // Horizontal hairline separating symbolic stage from dual geometric stage
  g.line([170, 420, 1750, 420], P.axis, 1.3, intro * 0.45, false, true);

  // --- Lower-Left Stage: m samples condense to 1 hero training example (x, y) ---
  drawAxes2D(g, S01_DATA_AX, {
    a: intro * 0.9,
    xTicks: [2, 4, 6, 8],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, S01_DATA_AX, logisticPred, {color: P.cyan, st: 3.4, a: intro * 0.95, glow: 10, main: true});
  g.tex(`x`, S01_DATA_AX.x1 + 32, S01_DATA_AX.y0, 24, 'formula', {color: P.gloss, a: intro * 0.9, align: 'left'});
  g.tex(`y`, S01_DATA_AX.x0, S01_DATA_AX.y1 - 30, 24, 'formula', {color: P.green, a: intro * 0.9});

  CLASSIFICATION_CORE.forEach(([sx, sy], idx) => {
    const isHero = idx === 5; // (5.4, 1)
    const itemA = isHero ? intro : intro * mix(0.88, 0.18, tSingle);
    const px = S01_DATA_AX.px(sx);
    const py = S01_DATA_AX.py(sy);
    if (sy === 1) {
      drawGlowDot(g, px, py, isHero ? 8.4 : 5.4, P.green, {a: itemA, glow: isHero ? 14 : 5, main: isHero});
    } else {
      drawCross(g, px, py, 5.8, P.coral, {st: 2.6, a: itemA, glow: 4});
    }
    if (isHero) {
      const gy = S01_DATA_AX.py(logisticPred(sx));
      g.line([px, py, px, gy], P.gold, 2.8, Math.max(intro * 0.4, tSingle), false, true, true, 10);
      drawGlowDot(g, px, gy, 5.4, P.cyan, {a: Math.max(intro * 0.5, tSingle), glow: 10});
      if (tSingle > 0.01) {
        drawRing(g, px, py, 16, P.gold, {st: 2.4, a: tSingle * 0.94, glow: 12});
        g.tex(`(x,\\,y)`, px + 24, py - 4, 24, 'formula', {color: P.green, a: tSingle, align: 'left'});
        g.tex(`g(\\theta^T x)`, px + 24, gy + 18, 22, 'formula', {color: P.cyan, a: tSingle, align: 'left'});
      }
    }
  });

  // --- Lower-Right Stage: Concave 1D Log-Likelihood ell(theta_j) & Settled Slope Probe ---
  drawAxes2D(g, S01_LIK_AX, {
    a: intro * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [-1, 0, 1],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, S01_LIK_AX, concaveLogLik1D, {color: P.purple, st: 3.6, a: intro * 0.95, glow: 10, main: true});
  g.tex(`\\theta_j`, S01_LIK_AX.x1 + 32, S01_LIK_AX.y0, 24, 'formula', {color: P.gold, a: intro * 0.9, align: 'left'});

  // Bounded climb along concave hill settling cleanly before frame 1914 (0 shimmer on reading tail)
  const probeTh = mix(-1.28, -0.32, ease(clamp((b.frame - 114) / 1800)));
  const probeY = concaveLogLik1D(probeTh);
  const slope = concaveLogLik1DSlope(probeTh);
  const tA = Math.max(intro * 0.45, tGrad);
  const dTh = 0.72;
  const tyA = Math.min(S01_LIK_AX.y0 - 4, Math.max(S01_LIK_AX.y1 + 4, S01_LIK_AX.py(probeY - slope * dTh)));
  const tyB = Math.min(S01_LIK_AX.y0 - 4, Math.max(S01_LIK_AX.y1 + 4, S01_LIK_AX.py(probeY + slope * dTh)));
  g.line([S01_LIK_AX.px(probeTh - dTh), tyA, S01_LIK_AX.px(probeTh + dTh), tyB], P.gold, 2.8, tA, true, true, false, 12);
  drawProbe2D(g, S01_LIK_AX, probeTh, probeY, {a: tA, vProgress: 1, hProgress: 0, color: P.gold, glow: 10});
  g.tex(`\\ell(\\theta)`, 1695, 512, 28, 'formula', {color: P.purple, a: intro * 0.94, align: 'right'});
  g.tex(`\\frac{\\partial \\ell}{\\partial \\theta_j} > 0`, 1255, 504, 25, 'formula', {color: P.gold, a: tA, align: 'left'});
}

// ===========================================================================
// s02 · l03_42_chain_rule_log_terms (2296f)
// Outer log chain-rule peel -> Coral inner minus sign flip from d/dg log(1-g) -> Factor out partial g / partial theta_j
// ===========================================================================
function chainRuleLogTerms(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tChain = on(b, 'chain', 42);
  const t1 = on(b, 'term1', 44);
  const t1Res = on(b, 'term1Res', 44);
  const t2 = on(b, 'term2', 44);
  const tFlip = on(b, 'minusFlip', 48);
  const tFactor = on(b, 'factorOut', 48);

  // --- Row 1: Carried-over starting formula (y = 104) ---
  const topDim = mix(0.92, 0.34, t1);
  g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\Bigl[\\textcolor{${P.green}}{y}\\log \\textcolor{${P.cyan}}{g(\\theta^T x)} + (1-\\textcolor{${P.green}}{y})\\log\\bigl(1-\\textcolor{${P.cyan}}{g(\\theta^T x)}\\bigr)\\Bigr]`,
    960,
    104,
    36,
    'formula',
    {a: intro * topDim, write: 1},
  );

  // Dual branching bezier streams peeling Term 1 (left) and Term 2 (right)
  const laneDim = mix(1, 0.34, tFactor);
  if (t1 > 0.01) {
    g.bezier([760, 146], [710, 200], [560, 198], [520, 250], P.cyan, {
      st: 2.2,
      a: t1 * 0.85 * laneDim,
      t: t1,
      arrow: true,
      glow: 8,
      main: true,
    });
  }
  if (t2 > 0.01) {
    g.bezier([1160, 146], [1210, 200], [1360, 198], [1400, 250], P.coral, {
      st: 2.2,
      a: t2 * 0.85 * laneDim,
      t: t2,
      arrow: true,
      glow: 8,
      main: true,
    });
  }

  // --- Middle Dual Chain-Rule Lanes (y = 266..442) ---
  if (t1 > 0.005) {
    g.tex(`\\frac{d}{du}\\log u = \\frac{1}{u}`, 510, 266, 26, 'formula', {
      color: P.lightCyan,
      a: t1 * 0.85 * laneDim,
    });
  }
  if (t1Res > 0.005) {
    g.tex(`\\frac{\\textcolor{${P.green}}{y}}{\\textcolor{${P.cyan}}{g(\\theta^T x)}}\\cdot\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.cyan}}{g(\\theta^T x)}`,
      510,
      366,
      38,
      'formula',
      {a: t1Res * laneDim, write: on(b, 'term1Res', 44), glow: 6 * (1 - t2 * 0.6)},
    );
    g.line([230, 440, 790, 440], P.cyan, 1.6, t1Res * 0.55 * laneDim, false, true);
  }

  // Right lane (cx = 1405): Term 2 derivative with luminous coral inner minus sign flip
  if (t2 > 0.005) {
    const [aRuleBase, aRuleFlip] = crossfade(tFlip);
    if (aRuleBase > 0.005) {
      g.tex(`\\frac{d}{dg}\\log(1 - g) = \\frac{-1}{1 - g}`, 1405, 266, 26, 'formula', {
        color: P.gloss,
        a: t2 * aRuleBase * 0.88 * laneDim,
      });
    }
    if (aRuleFlip > 0.005) {
      g.tex(`\\frac{d}{dg}\\log(1 - g) = \\textcolor{${P.coral}}{-}\\frac{1}{1 - g}`, 1405, 266, 28, 'formula', {
        color: P.white,
        a: t2 * aRuleFlip * laneDim,
        glow: 10,
      });
    }

    const [aT2Pre, aT2Post] = crossfade(tFlip);
    if (aT2Pre > 0.005) {
      g.tex(`+\\,(1-\\textcolor{${P.green}}{y})\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\log\\bigl(1-\\textcolor{${P.cyan}}{g(\\theta^T x)}\\bigr)`,
        1405,
        366,
        32,
        'formula',
        {a: t2 * aT2Pre * laneDim, write: on(b, 'term2', 42)},
      );
    }
    if (aT2Post > 0.005) {
      g.tex(`\\textcolor{${P.coral}}{-}\\,\\frac{1-\\textcolor{${P.green}}{y}}{1-\\textcolor{${P.cyan}}{g(\\theta^T x)}}\\cdot\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.cyan}}{g(\\theta^T x)}`,
        1405,
        366,
        38,
        'formula',
        {a: t2 * aT2Post * laneDim, write: 1, glow: 8 * (1 - tFactor * 0.6)},
      );
      const burstR = mix(10, 32, tFlip);
      drawRing(g, 1198, 366, burstR, P.coral, {st: 2.2, a: (1 - tFlip * 0.55) * aT2Post * laneDim, glow: 14});
      g.bezier([1430, 292], [1345, 306], [1255, 306], [1206, 338], P.coral, {
        st: 2.6,
        a: tFlip * 0.9 * laneDim,
        t: tFlip,
        arrow: true,
        glow: 12,
        main: true,
      });
    }
    g.line([1115, 440, 1695, 440], P.coral, 1.6, t2 * 0.55 * laneDim, false, true);
  }

  // --- Lower Chain-Rule Peel Schematic (Phase 1) -> Clean phaseSwap into Unified Factored Equation (Phase 2) ---
  const [peelOut, factIn] = phaseSwap(tFactor);

  if (peelOut > 0.005) {
    const chainA = Math.max(intro * 0.55, tChain) * peelOut;
    const nodeXs = [360, 740, 1180, 1560] as const;
    const nodeCols = [P.gold, P.lightCyan, P.cyan, P.purple] as const;
    const nodeTex = [{latex: `\\theta_j`}, {latex: `\\theta^T x`}, {latex: `g(\\theta^T x)`}, {latex: `\\log(\\cdot)`}] as const;
    const cy = 668;
    for (let i = 0; i < 3; i++) {
      g.line([nodeXs[i] + 72, cy, nodeXs[i + 1] - 72, cy], nodeCols[i + 1], 2.6, chainA * 0.85, true, true, false, 8);
    }
    g.bezier([1560, cy - 54], [1360, cy - 134], [960, cy - 134], [740, cy - 54], P.gold, {
      st: 2.2,
      a: chainA * 0.78,
      t: Math.max(0.25, tChain),
      arrow: true,
      dashed: true,
      glow: 8,
      main: true,
    });
    nodeXs.forEach((nx, i) => {
      drawRing(g, nx, cy, 54, nodeCols[i], {st: 2.2, a: chainA * 0.9, glow: 10, main: true});
      g.tex(nodeTex[i].latex, nx, cy, 27, 'formula', {color: nodeCols[i], a: chainA});
    });
    safeText(g, 'Chain Rule', 1150, cy - 144, 22, 'anchor', {color: P.gold, a: chainA * 0.92});
  }

  if (factIn > 0.005) {
    g.bezier([620, 448], [750, 526], [1085, 526], [1195, 594], P.gold, {
      st: 2.2,
      a: factIn * 0.85,
      t: factIn,
      arrow: true,
      dashed: true,
      glow: 10,
      main: true,
    });
    g.bezier([1540, 448], [1485, 520], [1345, 530], [1255, 594], P.gold, {
      st: 2.2,
      a: factIn * 0.85,
      t: factIn,
      arrow: true,
      dashed: true,
      glow: 10,
      main: true,
    });

    const span = 640 * factIn;
    g.line([960 - span, 578, 960 + span, 578], P.axis, 1.4, factIn * 0.5, false, true);
    g.tex(`= \\left(\\frac{\\textcolor{${P.green}}{y}}{\\textcolor{${P.cyan}}{g(\\theta^T x)}} \\;\\textcolor{${P.coral}}{-}\\; \\frac{1-\\textcolor{${P.green}}{y}}{1-\\textcolor{${P.cyan}}{g(\\theta^T x)}}\\right)\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.cyan}}{g(\\theta^T x)}`,
      960,
      684,
      46,
      'formula',
      {a: factIn, write: on(b, 'factorOut', 46, 26), glow: 8},
    );
    g.line([960 - span * 0.8, 774, 960 + span * 0.8, 774], P.gold, 2.2, factIn * 0.76, false, true, false, 8);
  }
}

// ===========================================================================
// s03 · l03_43_sigmoid_cancellation_magic (2564f) — SHOWCASE PNG #1 (#43)
// Luminous dual-denominator cancellation beams (gold g(theta^T x) & purple 1-g(theta^T x))
// ===========================================================================
function sigmoidCancellationMagic(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tExp = on(b, 'expand', 44);
  const tSig = on(b, 'sigDeriv', 46);
  const tFocus = on(b, 'focus', 44);
  const tInner = on(b, 'innerXj', 44);
  const tCan1 = on(b, 'cancel1', 64);
  const tCan2 = on(b, 'cancel2', 64);
  const tEvap = on(b, 'evaporate', 40);
  const tCollapse = on(b, 'evaporate', 44, 6);

  // --- Row 1 (y = 98): Carried-over factored equation from s02 ---
  const topDim = mix(0.92, 0.28, tSig);
  g.tex(`\\left(\\frac{\\textcolor{${P.green}}{y}}{\\textcolor{${P.cyan}}{g(\\theta^T x)}} \\;\\textcolor{${P.coral}}{-}\\; \\frac{1-\\textcolor{${P.green}}{y}}{1-\\textcolor{${P.cyan}}{g(\\theta^T x)}}\\right)\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}}\\,\\textcolor{${P.cyan}}{g(\\theta^T x)}`,
    960,
    98,
    34,
    'formula',
    {a: intro * topDim, write: 1},
  );

  // Pure LaTeX sigmoid derivative identity callout flanking upper right
  const idA = tSig * mix(0.95, 0.58, tEvap);
  if (idA > 0.01) {
    g.zoomRibbon([1072, 1236, 134], [1008, 1342, 244], P.gold, {
      fill2: P.purple,
      line: P.gold,
      st: 1.4,
      a: tSig * mix(0.48, 0.16, tEvap),
      fillAlpha: 0.1,
      t: tSig,
      main: true,
    });
    g.tex(`g'(z) = \\textcolor{${P.gold}}{g(z)}\\textcolor{${P.purple}}{(1 - g(z))}`, 1580, 174, 27, 'formula', {
      color: P.white,
      a: idA,
      glow: 6,
    });
  }

  // --- Row 2 (y = 324): HERO UNIFIED SINGLE-CALL CANCELLATION EQUATION ---
  if (tExp > 0.005) {
    const [aAlive, aGhost] = crossfade(tEvap);
    if (aAlive > 0.005) {
      g.tex(`\\left(\\frac{\\textcolor{${P.green}}{y}}{\\textcolor{${P.gold}}{g(\\theta^T x)}} \\;\\textcolor{${P.coral}}{-}\\; \\frac{1-\\textcolor{${P.green}}{y}}{\\textcolor{${P.purple}}{1-g(\\theta^T x)}}\\right)\\cdot\\textcolor{${P.gold}}{g(\\theta^T x)}\\,\\textcolor{${P.purple}}{\\bigl(1-g(\\theta^T x)\\bigr)}\\,\\textcolor{${P.cyan}}{x_j}`,
        960,
        324,
        39,
        'formula',
        {a: tExp * aAlive, write: on(b, 'expand', 48), glow: 6 * tFocus},
      );
    }
    if (aGhost > 0.005) {
      g.tex(`\\left(\\frac{\\textcolor{${P.green}}{y}}{\\textcolor{${P.axis}}{g(\\theta^T x)}} \\;\\textcolor{${P.coral}}{-}\\; \\frac{1-\\textcolor{${P.green}}{y}}{\\textcolor{${P.axis}}{1-g(\\theta^T x)}}\\right)\\cdot\\textcolor{${P.axis}}{g(\\theta^T x)}\\,\\textcolor{${P.axis}}{\\bigl(1-g(\\theta^T x)\\bigr)}\\,\\textcolor{${P.cyan}}{x_j}`,
        960,
        324,
        39,
        'formula',
        {a: tExp * aGhost, write: 1},
      );
    }

    // --- BEAM #1 (GOLD): g(theta^T x) arcs overhead from right factor (1068) to 1st denominator (622) ---
    if (tCan1 > 0.005) {
      const p0: Point = [1068, 290];
      const c1: Point = [980, 186];
      const c2: Point = [712, 186];
      const p1: Point = [622, 326];
      const beam1A = tCan1 * mix(1, 0.65, tEvap);
      g.bezier(p0, c1, c2, p1, P.gold, {
        st: 3.4,
        a: beam1A * 0.95,
        t: tCan1,
        arrow: true,
        glow: 16,
        main: true,
      });
      const [bx1, by1] = cubicPt(p0, c1, c2, p1, tCan1);
      drawGlowDot(g, bx1, by1, mix(8.2, 4.4, tEvap), P.gold, {a: beam1A, glow: 18});

      const hit1 = ease((tCan1 - 0.65) / 0.35);
      if (hit1 > 0.01) {
        const sA = hit1 * mix(0.98, 0.74, tEvap);
        g.line([562, 382, 682, 334], P.gold, 3.2, sA, false, true, false, 14);
        g.line([1008, 348, 1128, 300], P.gold, 3.2, sA, false, true, false, 14);
        drawRing(g, 622, 358, mix(14, 42, hit1), P.gold, {st: 2.2, a: (1 - hit1 * 0.55) * sA, glow: 16});
        drawRing(g, 1068, 324, mix(14, 38, hit1), P.gold, {st: 2.0, a: (1 - hit1 * 0.58) * sA, glow: 14});
      }
    }

    // --- BEAM #2 (PURPLE): (1 - g(theta^T x)) arcs underneath from right factor (1236) to 2nd denominator (854) ---
    if (tCan2 > 0.005) {
      const p0: Point = [1236, 358];
      const c1: Point = [1160, 470];
      const c2: Point = [930, 470];
      const p1: Point = [854, 390];
      const beam2A = tCan2 * mix(1, 0.7, tEvap);
      g.bezier(p0, c1, c2, p1, P.purple, {
        st: 3.4,
        a: beam2A * 0.95,
        t: tCan2,
        arrow: true,
        glow: 16,
        main: true,
      });
      const [bx2, by2] = cubicPt(p0, c1, c2, p1, tCan2);
      drawGlowDot(g, bx2, by2, mix(8.2, 4.4, tEvap), P.purple, {a: beam2A, glow: 18});

      const hit2 = ease((tCan2 - 0.65) / 0.35);
      if (hit2 > 0.01) {
        const sA = hit2 * mix(0.98, 0.74, tEvap);
        g.line([772, 382, 938, 334], P.purple, 3.2, sA, false, true, false, 14);
        g.line([1142, 348, 1332, 300], P.purple, 3.2, sA, false, true, false, 14);
        drawRing(g, 854, 358, mix(14, 44, hit2), P.purple, {st: 2.2, a: (1 - hit2 * 0.55) * sA, glow: 16});
        drawRing(g, 1236, 324, mix(14, 40, hit2), P.purple, {st: 2.0, a: (1 - hit2 * 0.58) * sA, glow: 14});
      }
    }

    // Rock-steady cyan halo ring around surviving inner derivative x_j
    if (tInner > 0.01) {
      drawRing(g, 1368, 328, 28, P.cyan, {st: 2.2, a: tInner * mix(0.88, 0.5, tCollapse), glow: 10});
    }
  }

  // --- Lower Stage (y = 505..820): Sigmoid Derivative Geometry -> Clean phaseSwap into Collapsed Product ---
  const stageBotA = Math.max(intro * 0.55, tSig);
  if (stageBotA > 0.01) {
    const [insetOut, prodIn] = phaseSwap(tCollapse);
    if (insetOut > 0.01) {
      const miniAx = createAxes2D({
        x0: 420,
        y0: 802,
        x1: 1500,
        y1: 536,
        xRange: [-5.5, 5.5],
        yRange: [0, 1.08],
      });
      drawAxes2D(g, miniAx, {
        a: stageBotA * insetOut * 0.88,
        xTicks: [-4, -2, 0, 2, 4],
        yTicks: [0.25, 0.5, 1],
        gridAlpha: 0.1,
        main: true,
      });
      drawCurve2D(g, miniAx, sigmoid, {color: P.gold, st: 3.2, a: stageBotA * insetOut * 0.92, glow: 10, main: true});
      drawCurve2D(g, miniAx, (z) => 1 - sigmoid(z), {
        color: P.purple,
        st: 2.6,
        a: stageBotA * insetOut * 0.78,
        dashed: true,
        glow: 6,
        main: true,
      });
      drawCurve2D(g, miniAx, sigmoidDeriv, {color: P.cyan, st: 3.6, a: tSig * insetOut * 0.96, glow: 12, main: true});
      g.tex(`g(z)`, 1465, 522, 25, 'formula', {color: P.gold, a: stageBotA * insetOut, align: 'right'});
      g.tex(`1 - g(z)`, 490, 522, 25, 'formula', {color: P.purple, a: stageBotA * insetOut, align: 'left'});
      g.tex(`g'(z) = g(z)(1-g(z))`, 1255, 670, 25, 'formula', {color: P.cyan, a: tSig * insetOut, align: 'center'});
    }

    if (prodIn > 0.005) {
      g.zoomRibbon([555, 1365, 464], [585, 1335, 588], P.green, {
        fill2: P.cyan,
        line: P.lightCyan,
        st: 1.5,
        a: prodIn * 0.54,
        fillAlpha: 0.13,
        t: prodIn,
        main: true,
      });
      const fSpan = 670 * prodIn;
      g.line([960 - fSpan, 592, 960 + fSpan, 592], P.gold, 1.8, prodIn * 0.62, false, true);
      g.tex(`= \\Bigl[\\textcolor{${P.green}}{y}\\textcolor{${P.purple}}{\\bigl(1 - g(\\theta^T x)\\bigr)} \\;\\textcolor{${P.coral}}{-}\\; (1 - \\textcolor{${P.green}}{y})\\textcolor{${P.gold}}{g(\\theta^T x)}\\Bigr]\\,\\textcolor{${P.cyan}}{x_j}`,
        960,
        692,
        48,
        'formula',
        {a: prodIn, write: on(b, 'evaporate', 40, 28), glow: 10},
      );
      g.line([960 - fSpan * 0.84, 778, 960 + fSpan * 0.84, 778], P.cyan, 2.2, prodIn * 0.82, false, true, false, 10);
    }
  }
}

// ===========================================================================
// s04 · l03_44_algebraic_collapse_to_residual (2718f)
// Expand bracket -> -y g and +y g collide & annihilate to 0 -> Collapse to luminous (y - h_theta(x)) x_j
// ===========================================================================
function algebraicCollapseToResidual(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tExp = on(b, 'expand', 44);
  const tPlus = on(b, 'plusYg', 44);
  const tFocus = on(b, 'focus', 42);
  const tCancel = on(b, 'cancelCross', 56);
  const tCollapse = on(b, 'collapse', 48);
  const tFinal = on(b, 'finalEq', 48);

  // --- Row 1 (y = 100): Carried-over clean product from s03 ---
  const topDim = mix(0.95, 0.3, tExp);
  g.tex(`\\Bigl[\\textcolor{${P.green}}{y}\\bigl(1 - g(\\theta^T x)\\bigr) - (1 - \\textcolor{${P.green}}{y})g(\\theta^T x)\\Bigr]\\,\\textcolor{${P.cyan}}{x_j}`,
    960,
    100,
    36,
    'formula',
    {a: intro * topDim, write: 1},
  );

  // --- Row 2 (y = 290): Expanded Bracket + Luminous Cross-Term Annihilation ---
  if (tExp > 0.005) {
    const [aPre, aPost] = crossfade(tCancel);
    if (aPre > 0.005) {
      g.tex(`= \\Bigl[\\textcolor{${P.green}}{y} \\;\\textcolor{${P.coral}}{-\\; y\\,g(\\theta^T x)} \\;-\\; \\textcolor{${P.cyan}}{g(\\theta^T x)} \\;\\textcolor{${P.green}}{+\\; y\\,g(\\theta^T x)}\\Bigr]\\,\\textcolor{${P.cyan}}{x_j}`,
        960,
        290,
        42,
        'formula',
        {a: tExp * aPre, write: on(b, 'expand', 44), glow: 6 * tPlus},
      );
    }
    if (aPost > 0.005) {
      g.tex(`= \\Bigl[\\textcolor{${P.green}}{y} \\;\\textcolor{${P.axis}}{-\\; y\\,g(\\theta^T x)} \\;-\\; \\textcolor{${P.cyan}}{g(\\theta^T x)} \\;\\textcolor{${P.axis}}{+\\; y\\,g(\\theta^T x)}\\Bigr]\\,\\textcolor{${P.cyan}}{x_j}`,
        960,
        290,
        42,
        'formula',
        {a: tExp * aPost, write: 1},
      );
    }

    if (tFocus > 0.005) {
      const arcProg = Math.max(tFocus * 0.55, tCancel);
      const arcFade = mix(1, 0.52, tFinal);
      g.bezier([768, 256], [798, 192], [860, 188], [918, 188], P.coral, {
        st: 3.0,
        a: arcProg * 0.92 * arcFade,
        t: arcProg,
        arrow: true,
        glow: 14,
        main: true,
      });
      g.bezier([1192, 256], [1162, 192], [1065, 188], [1002, 188], P.green, {
        st: 3.0,
        a: arcProg * 0.92 * arcFade,
        t: arcProg,
        arrow: true,
        glow: 14,
        main: true,
      });

      if (tCancel > 0.02) {
        drawRing(g, 960, 188, mix(10, 38, tCancel), P.gold, {
          st: 2.2,
          a: (1 - tCancel * 0.55) * arcFade,
          glow: 16,
        });
        g.tex(`= 0`, 960, 188, 28, 'formula', {color: P.gold, a: tCancel * arcFade, glow: 12});

        g.line([678, 314, 868, 266], P.coral, 3.0, tCancel * 0.92 * arcFade, false, true, false, 12);
        g.line([1094, 314, 1292, 266], P.green, 3.0, tCancel * 0.92 * arcFade, false, true, false, 12);
      }
    }
  }

  // --- Middle Collapse Funnel (y = 354..496) ---
  const funA = Math.max(tExp * 0.35, tCollapse);
  if (funA > 0.01) {
    g.zoomRibbon([450, 1470, 354], [640, 1280, 492], P.purple, {
      fill2: P.cyan,
      line: P.lightCyan,
      st: 1.5,
      a: funA * 0.45,
      fillAlpha: 0.11,
      t: Math.max(0.35, tCollapse),
      main: true,
    });
    if (tCollapse > 0.02) {
      g.tex(`h_\\theta(x) \\equiv g(\\theta^T x)`, 960, 424, 27, 'formula', {
        color: P.cyan,
        a: tCollapse * 0.94,
        glow: 6,
      });
    }
  }

  // --- Monumental Final Derivative Result (y = 588) ---
  const resPreA = Math.max(tCancel * 0.35, tFinal);
  if (resPreA > 0.01) {
    const lineW = 580 * Math.max(0.3, tFinal);
    g.line([960 - lineW, 502, 960 + lineW, 502], P.gold, 1.8, resPreA * 0.62, false, true);
  }
  if (tFinal > 0.005) {
    g.tex(`\\frac{\\partial \\textcolor{${P.purple}}{\\ell(\\theta)}}{\\partial \\textcolor{${P.gold}}{\\theta_j}} = \\Bigl(\\textcolor{${P.green}}{y} - \\textcolor{${P.cyan}}{h_\\theta(x)}\\Bigr)\\,\\textcolor{${P.gold}}{x_j}`,
      960,
      588,
      58,
      'formula',
      {a: tFinal, write: on(b, 'finalEq', 48), glow: 12},
    );
    const barW = 470 * tFinal;
    g.line([960 - barW, 666, 960 + barW, 666], P.cyan, 2.2, tFinal * 0.8, false, true, false, 10);
  }

  // --- Bottom Dual Residual & Feature Gauge (y = 720..826) ---
  const gaugeA = Math.max(intro * 0.55, tCancel);
  // Bounded smooth glide settling at f = 2400 (0 shimmer on reading tail)
  const hX = mix(545, 645, ease(clamp((b.frame - 2040) / 360)));
  g.line([220, 774, 820, 774], P.axis, 2.2, gaugeA * 0.8, false, true);
  g.line([220, 764, 220, 784], P.gloss, 2.0, gaugeA * 0.85);
  g.line([820, 764, 820, 784], P.gloss, 2.0, gaugeA * 0.85);
  g.text('0', 220, 808, 21, 'number', {color: P.gloss, a: gaugeA * 0.88});
  g.text('1', 820, 808, 21, 'number', {color: P.gloss, a: gaugeA * 0.88});
  g.gradRect([hX, 762, 820 - hX, 24], P.cyan, P.green, {dir: 'x', line: P.green, st: 1.5, a: gaugeA * 0.88, glow: 8, main: true});
  drawGlowDot(g, hX, 774, 7.0, P.cyan, {a: gaugeA, glow: 12});
  drawGlowDot(g, 820, 774, 7.0, P.green, {a: gaugeA, glow: 12});
  g.tex(`h_\\theta(x)`, hX, 736, 23, 'formula', {color: P.cyan, a: gaugeA});
  g.tex(`y = 1`, 820, 736, 23, 'formula', {color: P.green, a: gaugeA});
  g.tex(`y - h_\\theta(x)`, (hX + 820) * 0.5, 814, 23, 'formula', {color: P.green, a: gaugeA});

  // Right gauge: Feature Weight Multiplier x_j
  g.line([1100, 774, 1700, 774], P.axis, 2.2, gaugeA * 0.8, false, true);
  g.gradRect([1100, 762, 420, 24], P.gold, P.orange, {dir: 'x', line: P.gold, st: 1.5, a: gaugeA * 0.85, glow: 8, main: true});
  drawGlowDot(g, 1520, 774, 7.0, P.gold, {a: gaugeA, glow: 12});
  g.tex(`x_j`, 1310, 736, 26, 'formula', {color: P.gold, a: gaugeA});
  safeText(g, 'Feature Weight', 1400, 814, 21, 'anchor', {color: P.gloss, a: gaugeA * 0.9});
}

// ===========================================================================
// s05 · l03_45_stochastic_and_batch_ascent (2468f) — SHOWCASE PNG #2 (#45 · 3D Hill Climax!)
// Stochastic Gradient Ascent (gold alpha spotlight) + m-sample stream + 3D concave ascent hill -> Batch Gradient Ascent
// ===========================================================================
function stochasticAndBatchAscent(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tSga = on(b, 'sga', 46);
  const tAlpha = on(b, 'alphaIn', 42);
  const tAlphaSpot = on(b, 'alphaHighlight', 48);
  const tBatchIntro = on(b, 'batchIntro', 48);
  const tBatch = on(b, 'batchRule', 48);

  // --- Upper Tier (y = 104..248): Stochastic Gradient Ascent (Single Sample i) ---
  const sgaDim = mix(1, 0.72, tBatch);
  safeText(g, 'Stochastic', 150, 120, 23, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.65, tSga) * sgaDim,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
    960,
    186,
    46,
    'formula',
    {a: Math.max(intro * 0.85, tSga) * sgaDim, write: onAt(b, 14, 46), glow: 8 * tAlpha * (1 - tBatch * 0.5)},
  );

  // Celebrated Andrew Ng chalkboard alpha spotlight ring (rock-steady radius)
  const alphaRingA = Math.max(tAlpha * 0.45, tAlphaSpot) * mix(1, 0.82, tBatch);
  if (alphaRingA > 0.01) {
    const ax = 868;
    const ay = 186;
    drawRing(g, ax, ay, 29, P.gold, {st: 2.6, a: alphaRingA, glow: 14, main: true});
    g.line([ax, ay - 31, ax, 118], P.gold, 2.0, alphaRingA * 0.85, false, false, true, 10);
    safeText(g, 'Learning Rate', ax, 92, 22, 'anchor', {color: P.gold, a: alphaRingA, weight: 700});
  }

  // --- Middle Tier (y = 280..565): Left m-sample summation stream + Right 3D Concave Ascent Hill ---
  const streamA = Math.max(intro * 0.5, tBatchIntro);
  g.line([130, 266, 1080, 266], P.axis, 1.2, streamA * 0.45, false, true);

  const sampleYs = [312, 362, 412, 462, 512] as const;
  const sampleClasses: readonly (0 | 1)[] = [1, 0, 1, 1, 0];
  const sampleLabels = [
    {latex: `(x^{(1)},\\,y^{(1)})`},
    {latex: `(x^{(2)},\\,y^{(2)})`},
    {latex: `(x^{(i)},\\,y^{(i)})`},
    {latex: `\\vdots`},
    {latex: `(x^{(m)},\\,y^{(m)})`},
  ] as const;
  const sumHubX = 875;
  const sumHubY = 412;

  sampleYs.forEach((sy, idx) => {
    const isEllipsis = idx === 3;
    const isHero = idx === 2;
    const rowA = isHero ? Math.max(intro * 0.8, tSga) : streamA * mix(0.28, 0.95, tBatchIntro);
    if (isEllipsis) {
      g.tex(`\\vdots`, 265, sy - 4, 22, 'formula', {color: P.gloss, a: rowA * 0.8});
      return;
    }
    const col = sampleClasses[idx] === 1 ? P.green : P.coral;
    if (sampleClasses[idx] === 1) {
      drawGlowDot(g, 195, sy, isHero ? 8.0 : 6.2, col, {a: rowA, glow: isHero ? 14 : 8, main: true});
    } else {
      drawCross(g, 195, sy, 6.4, col, {st: 2.6, a: rowA, glow: 8, main: true});
    }
    g.tex(sampleLabels[idx].latex, 235, sy, 23, 'formula', {color: isHero ? P.white : P.gloss, a: rowA, align: 'left'});

    const barW = [148, 92, 178, 0, 118][idx];
    const barCol = sampleClasses[idx] === 1 ? P.cyan : P.purple;
    g.gradRect([408, sy - 9, barW, 18], barCol, P.gold, {
      dir: 'x',
      line: barCol,
      st: 1.2,
      a: rowA * 0.85,
      glow: isHero ? 10 : 4,
      main: true,
    });
    g.bezier([408 + barW + 14, sy], [690, sy], [740, sumHubY], [sumHubX - 42, sumHubY], col, {
      st: isHero ? 2.6 : 1.8,
      a: rowA * mix(0.35, 0.85, tBatchIntro),
      t: Math.max(isHero ? 1 : 0.3, tBatchIntro),
      arrow: true,
      glow: isHero ? 10 : 4,
      main: true,
    });
  });

  // Glowing purple Sigma summation hub at (875, 412) feeding down into Batch Rule
  const hubA = Math.max(tSga * 0.3, tBatchIntro);
  if (hubA > 0.01) {
    drawRing(g, sumHubX, sumHubY, 44, P.purple, {st: 2.6, a: hubA * 0.92, glow: 14, main: true});
    g.tex(`\\sum_{i=1}^{m}`, sumHubX, sumHubY, 27, 'formula', {color: P.purple, a: hubA, glow: 10});
    if (tBatch > 0.01) {
      g.zoomRibbon([sumHubX - 28, sumHubX + 28, sumHubY + 48], [842, 912, 622], P.purple, {
        fill2: P.gold,
        line: P.purple,
        st: 1.5,
        a: tBatch * 0.56,
        fillAlpha: 0.16,
        t: tBatch,
        main: true,
      });
    }
  }

  // Right Panel (x = 1140..1800, y = 210..590): True 3D Concave Log-Likelihood Hill
  // Bounded yaw glide settling completely at f = 1970 (0 shimmer on reading tail)
  const hillA = Math.max(intro * 0.84, tSga);
  const cam3 = makeCam3D({
    yaw: mix(-0.74, -0.5, ease(clamp((b.frame - 120) / 1850))),
    pitch: 0.48,
    dist: 5.95,
    cx: 1515,
    cy: 374,
    scale: 478,
    target: [0, 0, 0.72],
  });
  drawGrid3D(g, cam3, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.9,
    stepY: 0.9,
    color: P.blue,
    borderColor: P.cyan,
    a: hillA * 0.28,
    borderAlpha: hillA * 0.55,
    st: 1.0,
    main: true,
  });
  drawAxes3D(g, cam3, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 2.1],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: hillA * 0.58,
    st: 1.6,
    main: true,
  });
  drawSurface3D(g, cam3, hillHeight, [-1.75, 1.75], [-1.75, 1.75], {
    nu: 18,
    nv: 18,
    color: P.purple,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: hillA * 0.64,
    shadeStrength: 0.45,
    yMaxScreen: 598,
    main: true,
  });

  // Animated 3D Gradient Ascent Trajectory climbing straight up the concave hill to peak (settles at f = 1960)
  const climbT = ease(clamp((b.frame - 180) / 1780));
  const trajCount = Math.max(2, Math.floor(climbT * (HILL_GA_TRAJ_3D.length - 1)) + 1);
  const fracSeg = climbT * (HILL_GA_TRAJ_3D.length - 1) - Math.floor(climbT * (HILL_GA_TRAJ_3D.length - 1));
  const active3D: Vec3[] = HILL_GA_TRAJ_3D.slice(0, trajCount);
  if (trajCount < HILL_GA_TRAJ_3D.length && fracSeg > 0.001) {
    const a3 = HILL_GA_TRAJ_3D[trajCount - 1];
    const b3 = HILL_GA_TRAJ_3D[trajCount];
    active3D.push([mix(a3[0], b3[0], fracSeg), mix(a3[1], b3[1], fracSeg), mix(a3[2], b3[2], fracSeg)]);
  }
  drawCurve3D(g, cam3, active3D, P.gold, {st: 3.4, a: hillA * 0.96, glow: 14, main: true});
  const tip3 = active3D[active3D.length - 1];
  const tipProj = cam3.project(tip3);
  if (tipProj.visible) {
    drawGlowDot(g, tipProj.x, tipProj.y, 7.2, P.gold, {a: hillA, glow: 16});
  }
  const peakProj = cam3.project([HILL_PEAK[0], HILL_PEAK[1], hillHeight(HILL_PEAK[0], HILL_PEAK[1]) + 0.06]);
  if (peakProj.visible) {
    drawGlowDot(g, peakProj.x, peakProj.y, 6.2, P.green, {a: hillA * 0.95, glow: 12});
    g.tex(`\\theta^*`, peakProj.x + 22, peakProj.y - 12, 24, 'formula', {color: P.green, a: hillA * 0.95, align: 'left'});
  }
  g.tex(`\\ell(\\theta_0, \\theta_1)`, 1728, 266, 27, 'formula', {color: P.purple, a: hillA * 0.94, align: 'right'});

  // --- Lower Tier (y = 618..804): Monumental Batch Gradient Ascent Rule ---
  if (tBatch > 0.005) {
    const fSpan = 700 * tBatch;
    g.line([960 - fSpan, 616, 960 + fSpan, 616], P.purple, 1.8, tBatch * 0.62, false, true);
    safeText(g, 'Batch', 150, 648, 23, 'anchor', {
      color: P.gold,
      a: tBatch * 0.95,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\textcolor{${P.purple}}{\\sum_{i=1}^{m}}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      960,
      714,
      52,
      'formula',
      {a: tBatch, write: on(b, 'batchRule', 48), glow: 12},
    );
    g.line([960 - fSpan * 0.88, 798, 960 + fSpan * 0.88, 798], P.gold, 2.2, tBatch * 0.82, false, true, false, 10);
  }
}

// ===========================================================================
// s06 · l03_46_compare_lms_and_logistic (2642f)
// Align Linear LMS (minus flipped inside) directly above Logistic Ascent + Cyan-Gold Laser Scanner
// ===========================================================================
function compareLmsAndLogistic(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tLms = on(b, 'lmsIn', 44);
  const tLog = on(b, 'logIn', 44);
  const tFlip = on(b, 'flipSign', 50);
  const tScan = on(b, 'scanStart', 30);
  const tIdent = on(b, 'identical', 42);

  const eqX = 1130;
  const row1Y = 278;
  const row2Y = 516;

  // --- Row 1 (y = 278): Linear Regression LMS ---
  safeText(g, 'Linear LMS', 104, row1Y, 26, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.78, tLms),
    align: 'left',
    weight: 700,
  });

  // Clean phaseSwap when minus sign folds into residual parenthesis
  const [lmsRawA, lmsFlipA] = phaseSwap(tFlip);
  if (lmsRawA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} \\;\\textcolor{${P.coral}}{-}\\; \\textcolor{${P.gold}}{\\alpha}\\sum_{i=1}^{m}\\Bigl(\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})} - \\textcolor{${P.green}}{y^{(i)}}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      eqX,
      row1Y,
      44,
      'formula',
      {a: Math.max(intro * 0.85, tLms) * lmsRawA, write: onAt(b, 14, 44)},
    );
  }
  if (lmsFlipA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\sum_{i=1}^{m}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      eqX,
      row1Y,
      44,
      'formula',
      {a: lmsFlipA, write: 1, glow: 8 * tIdent},
    );
  }

  // Curved sign-flip arc above Row 1 during flipSign
  const flipHintA = tFlip * (1 - tScan);
  if (flipHintA > 0.01) {
    g.bezier([916, row1Y - 58], [1035, row1Y - 122], [1185, row1Y - 122], [1295, row1Y - 58], P.gold, {
      st: 2.4,
      a: flipHintA * 0.88,
      t: tFlip,
      arrow: true,
      glow: 10,
      main: true,
    });
    safeText(g, 'Sign Flip', 1105, row1Y - 124, 22, 'anchor', {color: P.gold, a: flipHintA * 0.94});
  }

  // Framing horizontal rails
  g.line([104, 182, 1816, 182], P.axis, 1.3, intro * 0.42, false, true);
  g.line([104, 622, 1816, 622], P.axis, 1.3, intro * 0.42, false, true);

  // --- Row 2 (y = 516): Logistic Regression Batch Gradient Ascent ---
  const logA = Math.max(intro * 0.35, tLog);
  safeText(g, 'Logistic Ascent', 104, row2Y, 26, 'anchor', {
    color: P.purple,
    a: logA,
    align: 'left',
    weight: 700,
  });
  if (tLog > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\sum_{i=1}^{m}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
      eqX,
      row2Y,
      44,
      'formula',
      {a: tLog, write: on(b, 'logIn', 46), glow: 8 * tIdent},
    );
  }

  // --- Vertical Cyan-Gold Laser Scanner synced to "Scan@2064" -> settles by 2494 ---
  const scanProg = ease(clamp((b.frame - 2064) / 380));
  const scanVis = tScan * (1 - ease(clamp((b.frame - 2444) / 50)));
  const scanX = mix(640, 1650, scanProg);

  if (scanVis > 0.005) {
    g.poly(
      [
        [scanX - 38, 186],
        [scanX, 186],
        [scanX, 618],
        [scanX - 38, 618],
      ],
      {fill: P.cyan, a: scanVis * 0.16, fillAlpha: 1, main: false},
    );
    g.line([scanX, 184, scanX, 620], P.gold, 3.0, scanVis * 0.95, false, true, false, 16);
    drawGlowDot(g, scanX, row1Y, 6.8, P.gold, {a: scanVis, glow: 14});
    drawGlowDot(g, scanX, row2Y, 6.8, P.cyan, {a: scanVis, glow: 14});
  }

  // 5 Token-by-Token Vertical Lock-On Connectors aligned under each symbol group
  const tokenCols = [
    {x: 966, latex: `+`, tag: 'Sign', col: P.gold, padTop: 44},
    {x: 1006, latex: `\\alpha`, tag: 'Rate', col: P.gold, padTop: 44},
    {x: 1054, latex: `\\sum_{i=1}^{m}`, tag: 'Sum', col: P.purple, padTop: 62},
    {x: 1272, latex: `y^{(i)} - h_\\theta(x^{(i)})`, tag: 'Residual', col: P.green, padTop: 48},
    {x: 1438, latex: `x_j^{(i)}`, tag: 'Feature', col: P.cyan, padTop: 48},
  ] as const;

  const midY = (row1Y + row2Y) * 0.5;
  tokenCols.forEach((tok) => {
    const passT = ease(clamp((scanX - (tok.x - 36)) / 72));
    const lockA = Math.max(tScan * passT, tIdent);
    if (lockA > 0.01) {
      g.line([tok.x, row1Y + tok.padTop, tok.x, midY - 20], tok.col, 2.0, lockA * 0.82, false, true, true, 8);
      g.line([tok.x, midY + 20, tok.x, row2Y - 56], tok.col, 2.0, lockA * 0.82, false, true, true, 8);
      drawRing(g, tok.x, midY, 17, tok.col, {st: 2.0, a: lockA * 0.9, glow: 10});
      g.tex(`=`, tok.x, midY, 22, 'formula', {color: P.white, a: lockA});
    }
  });

  // --- Lower Token Alignment Strip (y = 708..786) ---
  const stripA = Math.max(tLog * 0.45, tIdent);
  const stripXs = [360, 620, 910, 1265, 1585] as const;
  tokenCols.forEach((tok, idx) => {
    const passT = ease(clamp((scanX - (tok.x - 36)) / 72));
    const aItem = Math.max(stripA * 0.25, tScan * passT, tIdent);
    const sx = stripXs[idx];
    g.tex(tok.latex, sx, 712, 28, 'formula', {color: tok.col, a: aItem, glow: 6 * tIdent});
    safeText(g, tok.tag, sx, 774, 21, 'anchor', {color: P.gloss, a: aItem * 0.9});
    if (idx < 4) {
      drawGlowDot(g, (stripXs[idx] + stripXs[idx + 1]) * 0.5, 712, 3.2, P.axis, {a: aItem * 0.7});
    }
  });
}

// ===========================================================================
// s07 · l03_47_same_rule_paradox_question (2053f + 180f hold) — Q#2 & SHOWCASE PNG #3 (#47)
// CRITICAL: Keep y > 755 COMPLETELY SPOTLESS for the 180f #FFD43B countdown ring at (960, 843)!
// CRITICAL: 100% rock-steady frozen scene artwork (0 shimmer, maxDelta = 0) during pre-hold tail & 180f hold!
// ===========================================================================
const S07_LIN_AX = createAxes2D({
  x0: 155,
  y0: 682,
  x1: 725,
  y1: 434,
  xRange: [0, 12.2],
  yRange: [-0.12, 1.15],
});

const S07_LOG_AX = createAxes2D({
  x0: 1195,
  y0: 682,
  x1: 1765,
  y1: 434,
  xRange: [0, 12.2],
  yRange: [-0.12, 1.15],
});

function sameRuleParadoxQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tPose = on(b, 'poseQ', 44);
  const tLin = on(b, 'linFail', 46);
  const tSig = on(b, 'focus', 46);
  const tCircle = on(b, 'fullCircle', 44);
  const tAsk = on(b, 'askSame', 44);
  const tUnder = on(b, 'underneath', 46);

  // --- Upper Twin Equations (y = 132 & y = 252) ---
  const eqX = 1090;
  const y1 = 132;
  const y2 = 252;

  safeText(g, 'Linear LMS', 392, y1, 24, 'anchor', {color: P.lightCyan, a: intro * 0.92, align: 'right', weight: 700});
  safeText(g, 'Logistic Ascent', 392, y2, 24, 'anchor', {color: P.purple, a: intro * 0.92, align: 'right', weight: 700});

  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\sum_{i=1}^{m}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
    eqX,
    y1,
    40,
    'formula',
    {a: intro, write: 1},
  );
  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.gold}}{\\alpha}\\sum_{i=1}^{m}\\Bigl(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\Bigr)\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`,
    eqX,
    y2,
    40,
    'formula',
    {a: intro, write: 1},
  );

  // Rock-steady Dashed Golden Spotlight Frame around the exact h_theta(x^(i)) column across BOTH rows
  const spotA = Math.max(tPose * 0.35, tCircle * 0.65, tUnder);
  if (spotA > 0.01) {
    g.rect([1178, 86, 138, 214], P.gold, 2.8, spotA * 0.95, true, true, 14);
    g.bezier([1247, 304], [1247, 376], [960, 344], [960, 444], P.gold, {
      st: 2.6,
      a: spotA * 0.9,
      t: Math.max(0.4, tUnder),
      arrow: true,
      dashed: true,
      glow: 12,
      main: true,
    });
  }

  // Subtle horizontal separator hairline at y = 344
  g.line([140, 344, 1780, 344], P.axis, 1.2, intro * 0.38, false, true);

  // --- Lower-Left Evidence Plot (x = 155..725, y = 434..682): Linear Regression Failure ---
  const linPlotA = Math.max(intro * 0.35, tLin);
  drawAxes2D(g, S07_LIN_AX, {
    a: linPlotA * 0.88,
    xTicks: [2, 6, 10],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.1,
    main: true,
  });
  g.line([S07_LIN_AX.x0, S07_LIN_AX.py(0.5), S07_LIN_AX.x1, S07_LIN_AX.py(0.5)], P.axis, 1.4, linPlotA * 0.65, false, false, true);
  drawCurve2D(g, S07_LIN_AX, linearFailedFit, {color: P.coral, st: 3.2, a: linPlotA * 0.95, t: Math.max(0.45, tLin), glow: 10, main: true});
  CLASSIFICATION_WITH_OUTLIER.forEach(([sx, sy], idx) => {
    const px = S07_LIN_AX.px(sx);
    const py = S07_LIN_AX.py(sy);
    if (sy === 1) {
      drawGlowDot(g, px, py, idx === 9 ? 7.2 : 5.4, idx === 9 ? P.gold : P.green, {a: linPlotA * 0.9, glow: idx === 9 ? 12 : 6});
    } else {
      drawCross(g, px, py, 5.4, P.coral, {st: 2.4, a: linPlotA * 0.9, glow: 5});
    }
  });
  safeText(g, 'Linear Fails', 440, 742, 22, 'anchor', {color: P.coral, a: linPlotA * 0.95, weight: 700});

  // --- Lower-Right Evidence Plot (x = 1195..1765, y = 434..682): Logistic Sigmoid Success ---
  const logPlotA = Math.max(intro * 0.35, tSig);
  drawAxes2D(g, S07_LOG_AX, {
    a: logPlotA * 0.88,
    xTicks: [2, 6, 10],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.1,
    main: true,
  });
  g.line([S07_LOG_AX.x0, S07_LOG_AX.py(0.5), S07_LOG_AX.x1, S07_LOG_AX.py(0.5)], P.axis, 1.4, logPlotA * 0.65, false, false, true);
  drawCurve2D(g, S07_LOG_AX, logisticPred, {color: P.cyan, st: 3.4, a: logPlotA * 0.96, t: Math.max(0.45, tSig), glow: 12, main: true});
  CLASSIFICATION_WITH_OUTLIER.forEach(([sx, sy], idx) => {
    const px = S07_LOG_AX.px(sx);
    const py = S07_LOG_AX.py(sy);
    if (sy === 1) {
      drawGlowDot(g, px, py, idx === 9 ? 7.2 : 5.4, idx === 9 ? P.gold : P.green, {a: logPlotA * 0.9, glow: idx === 9 ? 12 : 6});
    } else {
      drawCross(g, px, py, 5.4, P.coral, {st: 2.4, a: logPlotA * 0.9, glow: 5});
    }
  });
  safeText(g, 'Sigmoid Fit', 1480, 742, 22, 'anchor', {color: P.cyan, a: logPlotA * 0.95, weight: 700});

  // --- Center Thought Stage (x = 960, y = 468..718) — Generous velvet dark space above (960, 843)! ---
  const qA = Math.max(tPose * 0.6, tAsk);
  drawRing(g, 960, 502, 40, P.gold, {st: 2.6, a: qA * 0.92, glow: 14, main: true});
  g.text('?', 960, 505, 48, 'question', {color: P.gold, a: qA, weight: 700});
  safeText(g, 'Same Algorithm?', 960, 588, 28, 'question', {color: P.gold, a: qA, weight: 700});
  safeText(g, 'What Changed?', 960, 636, 24, 'question', {color: P.white, a: qA * 0.95});
  g.line([960, 668, 960, 718], P.gold, 2.0, tUnder * 0.68, true, false, true, 8);
}

// ===========================================================================
// s08 · l03_48_nonlinear_h_and_history (2418f)
// Curtain reveal of h_theta(x): Linear theta^T x vs Nonlinear Sigmoid 1/(1+e^-theta^T x) + Early Debate & GLM Lineage
// ===========================================================================
const S08_LIN_AX = createAxes2D({
  x0: 175,
  y0: 642,
  x1: 795,
  y1: 422,
  xRange: [-4, 4],
  yRange: [-0.6, 1.6],
});

const S08_SIG_AX = createAxes2D({
  x0: 1125,
  y0: 642,
  x1: 1745,
  y1: 422,
  xRange: [-5.5, 5.5],
  yRange: [-0.15, 1.2],
});

function nonlinearHAndHistory(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tRev = on(b, 'revealH', 44);
  const tNot = on(b, 'notSame', 42);
  const tLin = on(b, 'linKernel', 46);
  const tLog = on(b, 'logKernel', 46);
  const tFoc = on(b, 'focus', 44);
  const tHist = on(b, 'history', 48);
  const tGlm = on(b, 'glmHint', 48);

  // --- Top Shared Surface Shell (y = 104) ---
  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha\\sum_{i=1}^{m}\\Bigl(y^{(i)} - \\textcolor{${P.gold}}{h_\\theta(x^{(i)})}\\Bigr)\\,x_j^{(i)}`,
    960,
    104,
    38,
    'formula',
    {a: intro * 0.72, write: 1},
  );
  g.rect([1036, 68, 146, 70], P.gold, 2.2, Math.max(intro * 0.65, tRev), true, true, 10);

  // --- Diverging Curtain-Reveal zoomRibbons from h_theta(x^(i)) down to Left & Right Kernels ---
  if (tLin > 0.01) {
    g.zoomRibbon([1040, 1106, 142], [290, 680, 260], P.lightCyan, {
      fill2: P.blue,
      line: P.lightCyan,
      st: 1.6,
      a: tLin * 0.45,
      fillAlpha: 0.12,
      t: tLin,
      main: true,
    });
  }
  if (tLog > 0.01) {
    g.zoomRibbon([1112, 1178, 142], [1230, 1640, 260], P.green, {
      fill2: P.cyan,
      line: P.green,
      st: 1.6,
      a: tLog * 0.48,
      fillAlpha: 0.14,
      t: tLog,
      main: true,
    });
  }

  // --- Left Kernel: Linear h_theta(x) = theta^T x (cx = 485) ---
  if (tLin > 0.005) {
    g.tex(`\\textcolor{${P.lightCyan}}{h_\\theta(x)} = \\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x}`, 485, 322, 48, 'formula', {
      a: tLin,
      write: on(b, 'linKernel', 44),
      glow: 8,
    });
    drawAxes2D(g, S08_LIN_AX, {
      a: tLin * 0.88,
      xTicks: [-3, 0, 3],
      yTicks: [0, 1],
      gridAlpha: 0.1,
      main: true,
    });
    g.line([S08_LIN_AX.x0, S08_LIN_AX.py(0), S08_LIN_AX.x1, S08_LIN_AX.py(0)], P.axis, 1.3, tLin * 0.55, false, false, true);
    g.line([S08_LIN_AX.x0, S08_LIN_AX.py(1), S08_LIN_AX.x1, S08_LIN_AX.py(1)], P.axis, 1.3, tLin * 0.55, false, false, true);
    drawCurve2D(g, S08_LIN_AX, (z) => 0.5 + 0.34 * z, {color: P.lightCyan, st: 3.4, a: tLin * 0.96, t: tLin, glow: 10, main: true});
    safeText(g, 'Unbounded', 278, 452, 21, 'anchor', {color: P.coral, a: tLin * 0.95, align: 'left'});
    safeText(g, 'Linear', 485, 704, 23, 'anchor', {color: P.lightCyan, a: tLin * 0.95, weight: 700});
  }

  // --- Right Kernel: Nonlinear Sigmoid h_theta(x) = 1 / (1 + e^-theta^T x) (cx = 1435) ---
  if (tLog > 0.005) {
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x)} = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{x}}}`,
      1435,
      322,
      46,
      'formula',
      {a: tLog, write: on(b, 'logKernel', 46), glow: 10 * Math.max(0.5, tFoc)},
    );
    drawAxes2D(g, S08_SIG_AX, {
      a: tLog * 0.88,
      xTicks: [-4, 0, 4],
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.1,
      main: true,
    });
    g.line([S08_SIG_AX.x0, S08_SIG_AX.py(0), S08_SIG_AX.x1, S08_SIG_AX.py(0)], P.coral, 1.4, tLog * 0.55, false, false, true);
    g.line([S08_SIG_AX.x0, S08_SIG_AX.py(1), S08_SIG_AX.x1, S08_SIG_AX.py(1)], P.green, 1.4, tLog * 0.65, false, false, true);
    drawCurve2D(g, S08_SIG_AX, sigmoid, {color: P.green, st: 3.6, a: tLog * 0.98, t: tLog, glow: 14, main: true});
    safeText(g, 'Bounded (0, 1)', 1730, 520, 21, 'anchor', {color: P.green, a: tLog * 0.95, align: 'right'});
    safeText(g, 'Nonlinear Sigmoid', 1435, 704, 23, 'anchor', {color: P.green, a: tLog * 0.95, weight: 700});
  }

  // --- Center Not-Equal Divider (x = 960) ---
  if (tNot > 0.01) {
    g.line([960, 272, 960, 434], P.axis, 1.6, tNot * 0.55, false, true);
    g.line([960, 526, 960, 682], P.axis, 1.6, tNot * 0.55, false, true);
    drawRing(g, 960, 480, 34, P.coral, {st: 2.6, a: tNot * 0.92, glow: 12});
    g.tex(`\\neq`, 960, 480, 38, 'formula', {color: P.coral, a: tNot, glow: 10});
  }

  // --- Bottom Conceptual Lineage Timeline (y = 786) ---
  const tlA = Math.max(tLin * 0.25, tHist);
  if (tlA > 0.01) {
    const ty = 786;
    const xA = 280;
    const xB = 960;
    const xC = 1640;
    g.line([xA, ty, mix(xA, xB, tHist), ty], P.lightCyan, 2.2, tlA * 0.85, false, true);
    if (tGlm > 0.01) {
      g.line([xB, ty, mix(xB, xC, tGlm), ty], P.purple, 2.8, tGlm * 0.95, true, true, false, 12);
    }

    drawGlowDot(g, xA, ty, 7.0, P.lightCyan, {a: tlA, glow: 10});
    safeText(g, 'LMS & Logistic', xA, ty + 36, 21, 'anchor', {color: P.lightCyan, a: tlA * 0.92});

    if (tHist > 0.02) {
      drawGlowDot(g, xB, ty, 7.6, P.gold, {a: tHist, glow: 12});
      safeText(g, 'Early Debate', xB, ty + 36, 21, 'anchor', {color: P.gold, a: tHist * 0.95, weight: 700});
    }

    if (tGlm > 0.02) {
      drawRing(g, xC, ty, 16, P.purple, {st: 2.4, a: tGlm * 0.95, glow: 14});
      drawGlowDot(g, xC, ty, 7.2, P.purple, {a: tGlm, glow: 14});
      safeText(g, 'GLM Family', xC, ty + 36, 21, 'anchor', {color: P.purple, a: tGlm, weight: 700});
    }
  }
}

// ===========================================================================
// s09 · l03_49_no_closed_form_normal_eq (2583f) — SHOWCASE PNG #4 (#49)
// Linear Closed-Form Normal Equations vs Logistic Transcendental Lock-in (No Closed Form)
// ===========================================================================
const S09_LIN_AX = createAxes2D({
  x0: 175,
  y0: 744,
  x1: 765,
  y1: 526,
  xRange: [0, 8],
  yRange: [0, 8],
});

const S09_LOG_AX = createAxes2D({
  x0: 1125,
  y0: 744,
  x1: 1745,
  y1: 526,
  xRange: [-5.5, 5.5],
  yRange: [0, 1.08],
});

const S09_REG_PTS: readonly (readonly [number, number])[] = [
  [1.1, 1.8],
  [2.2, 2.9],
  [3.4, 3.6],
  [4.5, 4.9],
  [5.8, 5.6],
  [6.9, 6.8],
];

function noClosedFormNormalEq(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tLin = on(b, 'linAnalogy', 42);
  const tNorm = on(b, 'normalEq', 44);
  const tAsk = on(b, 'logAsk', 44);
  const tNo = on(b, 'noExist', 42);
  const tFocus = on(b, 'focus', 44);
  const tTrap = on(b, 'thetaTrapped', 48);
  const tTrans = on(b, 'transcendental', 46);
  const tIter = on(b, 'iterative', 46);

  // Sleek vertical center divider (x = 920)
  g.line([920, 86, 920, 822], P.axis, 1.4, intro * 0.55, false, true);

  // =========================================================================
  // LEFT COLUMN (cx = 470): Linear Regression -> Analytic 1-Step Normal Equations
  // =========================================================================
  const leftDim = mix(1, 0.54, tTrap);
  safeText(g, 'Normal Equations', 470, 102, 26, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.85, tLin) * leftDim,
    weight: 700,
  });

  g.tex(`\\nabla_\\theta J(\\theta) = X^T X\\textcolor{${P.gold}}{\\theta} - X^T y = \\vec{0}`, 470, 206, 35, 'formula', {
    a: Math.max(intro * 0.85, tLin) * leftDim * mix(1, 0.68, tNorm),
    write: onAt(b, 14, 42),
  });

  if (tNorm > 0.01) {
    g.zoomRibbon([380, 560, 248], [320, 620, 328], P.green, {
      fill2: P.cyan,
      line: P.green,
      st: 1.5,
      a: tNorm * 0.45 * leftDim,
      fillAlpha: 0.14,
      t: tNorm,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta} = (X^T X)^{-1} X^T y`, 445, 388, 45, 'formula', {
      a: tNorm * leftDim,
      write: on(b, 'normalEq', 44),
      glow: 8 * (1 - tTrap * 0.5),
    });
    drawCheckmark(g, 742, 388, 36, P.green, tNorm * leftDim, 12);
    g.tex(`h_\\theta(x) = \\theta^T x`, 470, 464, 26, 'formula', {color: P.lightCyan, a: tNorm * 0.88 * leftDim});
  }

  drawAxes2D(g, S09_LIN_AX, {
    a: Math.max(intro * 0.7, tLin) * leftDim * 0.85,
    xTicks: [2, 4, 6],
    yTicks: [2, 6],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, S09_LIN_AX, (x) => 0.85 + 0.84 * x, {
    color: P.green,
    st: 3.2,
    a: Math.max(intro * 0.6, tNorm) * leftDim,
    t: Math.max(0.3, tNorm),
    glow: 10,
    main: true,
  });
  S09_REG_PTS.forEach(([sx, sy]) => {
    drawGlowDot(g, S09_LIN_AX.px(sx), S09_LIN_AX.py(sy), 5.6, P.lightCyan, {a: Math.max(intro * 0.7, tLin) * leftDim, glow: 6});
  });
  safeText(g, 'Closed-Form Inverse', 470, 812, 22, 'anchor', {color: P.green, a: Math.max(intro * 0.5, tNorm) * leftDim});

  // =========================================================================
  // RIGHT COLUMN (cx = 1425): Logistic Regression -> Transcendental System (No Closed Form!)
  // =========================================================================
  const rightA = Math.max(intro * 0.35, tAsk);
  safeText(g, 'Logistic Stationary', 1425, 102, 26, 'anchor', {
    color: P.coral,
    a: rightA,
    weight: 700,
  });

  if (tAsk > 0.005) {
    g.tex(`\\sum_{i=1}^{m}\\left(\\textcolor{${P.green}}{y^{(i)}} - \\frac{1}{1 + e^{-\\textcolor{${P.coral}}{\\theta}^T x^{(i)}}}\\right)x^{(i)} = \\vec{0}`,
      1425,
      230,
      36,
      'formula',
      {a: Math.max(tAsk * 0.75, tFocus), write: on(b, 'logAsk', 46), glow: 8 * tTrap},
    );
  }

  // Rock-steady Radiant Coral Cage around e^{-\theta^T x^{(i)}} + entangled braids
  if (tTrap > 0.01) {
    const lockX = 1477;
    const lockY = 262;
    g.rect([1414, 232, 126, 56], P.coral, 2.5, tTrap * 0.94, true, true, 12);

    const braidXs = [1255, 1345, 1435, 1525, 1615] as const;
    braidXs.forEach((bx, idx) => {
      g.bezier([lockX, lockY + 28], [mix(lockX, bx, 0.5), 344], [bx, 358], [1425, 428], idx % 2 === 0 ? P.coral : P.purple, {
        st: 2.0,
        a: tTrap * 0.78,
        t: tTrap,
        glow: 8,
        main: true,
      });
    });

    const noInvA = Math.max(tNo * 0.5, tTrans);
    if (noInvA > 0.01) {
      drawRing(g, 1425, 430, 30, P.coral, {st: 2.6, a: noInvA * 0.92, glow: 12});
      drawCross(g, 1425, 430, 22, P.coral, {st: 3.0, a: noInvA * 0.95, glow: 12});
      safeText(g, 'No Closed Form', 1425, 486, 22, 'anchor', {color: P.coral, a: noInvA * 0.96, weight: 700});
    }
  }

  // Lower-right mini Sigmoid iterative progression plot
  drawAxes2D(g, S09_LOG_AX, {
    a: rightA * 0.88,
    xTicks: [-4, 0, 4],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.1,
    main: true,
  });
  ITERATIVE_SIGMOID_SLOPES.forEach((kSlope, idx) => {
    const isFinal = idx === ITERATIVE_SIGMOID_SLOPES.length - 1;
    const curveA = isFinal ? rightA * 0.96 : rightA * (0.24 + idx * 0.12);
    const col = isFinal ? P.cyan : P.purple;
    drawCurve2D(g, S09_LOG_AX, (z) => sigmoid(kSlope * z), {
      color: col,
      st: isFinal ? 3.4 : 1.8,
      a: curveA,
      t: Math.max(0.35, tFocus),
      glow: isFinal ? 12 : 4,
      dashed: !isFinal,
      main: isFinal,
    });
  });

  // Bounded iteration dot glide settling at f = 2324 (0 shimmer on reading tail)
  const iterProg = ease(clamp((b.frame - 1944) / 380));
  const dotZ = mix(-2.2, 2.2, iterProg);
  drawGlowDot(g, S09_LOG_AX.px(dotZ), S09_LOG_AX.py(sigmoid(1.35 * dotZ)), 6.6, P.gold, {
    a: Math.max(tTrap * 0.5, tIter),
    glow: 12,
  });
  safeText(g, 'Iterative Optimizer', 1435, 812, 22, 'anchor', {
    color: P.cyan,
    a: Math.max(tTrap * 0.55, tIter),
  });
}

// ===========================================================================
// s10 · l03_50_baby_steps_to_newton_bridge (2489f) — SHOWCASE PNG #5 (#50)
// Narrow-valley elliptical contours: Cyan First-Order GA (~1,000 tiny zigzags) vs Gold Newton's Method (~10 giant leaps)
// ===========================================================================
const S10_GA_AX = createAxes2D({
  x0: 112,
  y0: 752,
  x1: 868,
  y1: 196,
  xRange: [-4.6, 4.6],
  yRange: [-3.2, 3.2],
});

const S10_NW_AX = createAxes2D({
  x0: 1052,
  y0: 752,
  x1: 1808,
  y1: 196,
  xRange: [-4.6, 4.6],
  yRange: [-3.2, 3.2],
});

function babyStepsToNewtonBridge(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tGa = on(b, 'gaSteps', 42);
  const tNarrow = on(b, 'narrowValley', 46);
  const tNewton = on(b, 'newtonLeap', 52);
  const tTen = on(b, 'tenSteps', 44);
  const tCost = on(b, 'costTradeoff', 46);

  const drawValleyContours = (ax: typeof S10_GA_AX, alpha: number, tint: string) => {
    g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.2, alpha * 0.42, false, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.2, alpha * 0.42, false, true);

    VALLEY_LEVELS.forEach((lvl, i) => {
      const ring = valleyContourRing(lvl, 90).map(([x, y]): Point => [ax.px(x), ax.py(y)]);
      const ringA = alpha * mix(0.75, 0.28, i / (VALLEY_LEVELS.length - 1));
      g.path(ring, i === 0 ? P.green : tint, i === 0 ? 2.0 : 1.4, ringA, true, false, i === 0 ? 8 : 0);
    });
    const sx = ax.px(0);
    const sy = ax.py(0);
    drawRing(g, sx, sy, 14, P.green, {st: 2.2, a: alpha * 0.9, glow: 12});
    drawGlowDot(g, sx, sy, 5.8, P.green, {a: alpha, glow: 14});
    g.tex(`\\theta^*`, sx + 28, sy - 24, 24, 'formula', {color: P.green, a: alpha * 0.95, align: 'left'});
  };

  // =========================================================================
  // LEFT ARENA (x = 112..868): First-Order Gradient Ascent Zigzag Baby Steps
  // =========================================================================
  const leftDim = mix(1, 0.74, tTen);
  drawValleyContours(S10_GA_AX, intro * leftDim, P.blue);

  const gaPts: Point[] = VALLEY_GA_STEPS.map(([x, y]) => [S10_GA_AX.px(x), S10_GA_AX.py(y)]);
  const gaProg = ease(clamp((b.frame - 510) / 700));
  const gaTip = drawPolylineProgress(g, gaPts, Math.max(0.06, gaProg), P.cyan, 2.8, Math.max(intro * 0.65, tGa) * leftDim, 10, true);
  if (gaTip) {
    drawGlowDot(g, gaTip[0], gaTip[1], 7.4, P.cyan, {a: Math.max(intro * 0.75, tGa) * leftDim, glow: 16});
  }
  drawGlowDot(g, gaPts[0][0], gaPts[0][1], 5.6, P.lightCyan, {a: intro * leftDim, glow: 8});

  const gaIterVal = Math.max(1, Math.round(mix(1, 1000, ease(clamp((b.frame - 510) / 678)))));
  const gaIterStr = gaIterVal >= 1000 ? '1,000' : String(gaIterVal);
  safeText(g, 'Gradient Ascent', 490, 92, 24, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.85, tGa) * leftDim,
    weight: 700,
  });
  safeText(g, `Iterations: ${gaIterStr}`, 490, 140, 30, 'number', {
    color: P.cyan,
    a: Math.max(intro * 0.8, tGa) * leftDim,
    weight: 700,
  });
  g.tex(`\\theta := \\theta + \\alpha\\nabla\\ell(\\theta)`, 490, 814, 30, 'formula', {
    color: P.lightCyan,
    a: Math.max(intro * 0.78, tNarrow) * leftDim,
  });

  // =========================================================================
  // RIGHT ARENA (x = 1052..1808): Second-Order Newton's Method Curvature Leaps
  // =========================================================================
  const rightA = Math.max(intro * 0.42, tNewton);
  drawValleyContours(S10_NW_AX, rightA, P.purple);

  const nwPts: Point[] = VALLEY_NEWTON_STEPS.map(([x, y]) => [S10_NW_AX.px(x), S10_NW_AX.py(y)]);
  drawGlowDot(g, nwPts[0][0], nwPts[0][1], 6.4, P.gold, {a: rightA, glow: 12});

  const leapMaster = ease(clamp((b.frame - 1440) / 420));
  for (let i = 0; i < nwPts.length - 1; i++) {
    const segT = ease(clamp(leapMaster * (nwPts.length - 1) - i));
    if (segT <= 0.005) continue;
    const pA = nwPts[i];
    const pB = nwPts[i + 1];
    const mx = (pA[0] + pB[0]) * 0.5;
    const my = (pA[1] + pB[1]) * 0.5;
    const dx = pB[0] - pA[0];
    const dy = pB[1] - pA[1];
    const arch = 0.24 * Math.hypot(dx, dy);
    const c1: Point = [mix(pA[0], mx, 0.65), mix(pA[1], my, 0.65) - arch];
    const c2: Point = [mix(mx, pB[0], 0.35), mix(my, pB[1], 0.35) - arch];

    g.bezier(pA, c1, c2, pB, P.gold, {
      st: 3.6,
      a: tNewton * 0.96,
      t: segT,
      arrow: true,
      glow: 16,
      main: true,
    });
    if (segT > 0.92) {
      drawGlowDot(g, pB[0], pB[1], i === nwPts.length - 2 ? 8.2 : 6.4, i === nwPts.length - 2 ? P.green : P.gold, {
        a: tNewton * ease((segT - 0.92) / 0.08),
        glow: 16,
      });
    } else {
      const [bx, by] = cubicPt(pA, c1, c2, pB, segT);
      drawGlowDot(g, bx, by, 7.6, P.gold, {a: tNewton, glow: 18});
    }
  }

  const nwIterVal = Math.max(1, Math.round(mix(1, 10, leapMaster)));
  const nwLabel = leapMaster > 0.92 ? 'Iterations: ~10' : `Iterations: ${nwIterVal}`;
  safeText(g, "Newton's Method", 1430, 92, 24, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.4, tNewton),
    weight: 700,
  });
  safeText(g, nwLabel, 1430, 140, 30, 'number', {
    color: P.gold,
    a: Math.max(intro * 0.35, tNewton),
    weight: 700,
  });

  const [hBase, hCost] = crossfade(tCost);
  if (hBase > 0.01) {
    g.tex(`\\theta := \\theta - H^{-1}\\nabla\\ell(\\theta)`, 1430, 814, 30, 'formula', {
      color: P.gold,
      a: rightA * hBase,
    });
  }
  if (hCost > 0.01) {
    g.tex(`\\theta := \\theta - \\textcolor{${P.coral}}{H^{-1}}\\nabla\\ell(\\theta)`, 1430, 814, 32, 'formula', {
      color: P.gold,
      a: rightA * hCost,
      glow: 10,
    });
  }

  // =========================================================================
  // CENTER COMPRESSION BRIDGE (x = 960): 100x speedup ring
  // =========================================================================
  g.line([960, 196, 960, 420], P.axis, 1.4, intro * 0.45, false, true);
  g.line([960, 530, 960, 752], P.axis, 1.4, intro * 0.45, false, true);
  if (tTen > 0.01) {
    drawRing(g, 960, 474, 44, P.gold, {st: 2.6, a: tTen * 0.92, glow: 14, main: true});
    g.text('100×', 960, 476, 28, 'number', {color: P.gold, a: tTen, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// Scene Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l03_41_single_example_log_lik_deriv: singleExampleLogLikDeriv,
  l03_42_chain_rule_log_terms: chainRuleLogTerms,
  l03_43_sigmoid_cancellation_magic: sigmoidCancellationMagic,
  l03_44_algebraic_collapse_to_residual: algebraicCollapseToResidual,
  l03_45_stochastic_and_batch_ascent: stochasticAndBatchAscent,
  l03_46_compare_lms_and_logistic: compareLmsAndLogistic,
  l03_47_same_rule_paradox_question: sameRuleParadoxQuestion,
  l03_48_nonlinear_h_and_history: nonlinearHAndHistory,
  l03_49_no_closed_form_normal_eq: noClosedFormNormalEq,
  l03_50_baby_steps_to_newton_bridge: babyStepsToNewtonBridge,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
