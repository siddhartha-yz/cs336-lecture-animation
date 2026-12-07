// Stanford CS229 L07 · Act 6 (Statistical Learning Theory: Hoeffding, Uniform Convergence, VC Dimension & Unification)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas: pure living geometry, single-call colored g.tex, sparse EN labels.
//   2) ZERO jitter: locked 2D camera (zero idle sine wobble) -> 60-frame static-shimmer = 0 on settled windows.
//   3) Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen derivation Plate #3 on s55.
//   4) Cinematic 3D perspective horizon starfield via cinema3d.ts on s60 closing bridge.
import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  COMPASS_NODES,
  HOEFF_GAMMA,
  HOEFF_PHI,
  HORIZON_STARS,
  HYP_PIPES,
  PAC_SAMPLES,
  PIPE_GAMMA,
  PROOF_VALS,
  SHATTER_8,
  TRI_PTS,
  UNION_DISCS,
  doubleDescentRisk,
  hoeffDensity,
  pacBoundaryY,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, zero jitter)
// ---------------------------------------------------------------------------

function circlePoints(cx: number, cy: number, rx: number, ry = rx, segs = 48): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

function drawFilledDisc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  {
    line = fill,
    st = 2.2,
    a = 1,
    fillAlpha = 0.22,
    glow = 8,
    main = true,
    segs = 44,
  }: {
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
    segs?: number;
  } = {},
): void {
  if (a <= 0.004 || r <= 0.5) return;
  const pts = circlePoints(cx, cy, r, r, segs).slice(0, segs);
  g.poly(pts, {fill, line, st, a, fillAlpha, glow, main});
}

function drawAreaUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xA: number,
  xB: number,
  {
    fill = P.coral,
    a = 1,
    fillAlpha = 0.34,
    steps = 36,
    main = false,
  }: {
    fill?: string;
    a?: number;
    fillAlpha?: number;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004 || xB <= xA) return;
  const pts: Point[] = [[ax.px(xA), ax.y0]];
  for (let i = 0; i <= steps; i++) {
    const x = mix(xA, xB, i / steps);
    pts.push([ax.px(x), Math.max(ax.y1, Math.min(ax.y0, ax.py(fn(x))))]);
  }
  pts.push([ax.px(xB), ax.y0]);
  g.poly(pts, {fill, a, fillAlpha, main});
}

// ===========================================================================
// s51 · s51_from_intuition_to_guarantees (2638f)
// Symmetric PAC binary classification stage:
//   Left:  Finite training sample S -> empirical error \hat{\varepsilon}(h)
//   Right: Population distribution D -> true generalization error \varepsilon(h)
//   Center: i.i.d. sampling arcs + hero ERM equation \hat{h} = argmin \hat{\varepsilon}(h)
// ===========================================================================
function fromIntuitionToGuarantees(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFin = on(b, 'finite', 44);
  const tPac = on(b, 'pac', 44);
  const tBin = on(b, 'binary', 48);
  const tIid = on(b, 'iid', 52);
  const tEmp = on(b, 'empErr', 48);
  const tGen = on(b, 'genErr', 48);
  const tErm = on(b, 'erm', 50);

  // Sparse top label (y = 82)
  safeText(g, 'PAC Framework', 960, 82, 26, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.4, tPac) * 0.92,
    weight: 700,
  });

  // Hero ERM equation writes cleanly at top-center on 'erm' cue
  if (tErm > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\hat{h}} = \\arg\\min_{h \\in \\mathcal{H}} \\textcolor{${P.cyan}}{\\hat{\\varepsilon}(h)}`,
      960,
      152,
      40,
      'formula',
      {color: P.white, a: clamp(tErm * 2.2), write: tErm, glow: 8},
    );
    safeText(g, 'ERM', 960, 212, 22, 'anchor', {
      color: P.gold,
      a: tErm * 0.95,
      weight: 700,
    });
  }

  // --- Left Panel: Finite Sample S (x: 130..750, y: 260..670) ---
  const leftAx = createAxes2D({
    x0: 148,
    x1: 735,
    y0: 665,
    y1: 270,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  const leftA = Math.max(intro * 0.68, tFin);
  drawAxes2D(g, leftAx, {
    a: leftA * 0.88,
    xTicks: [0, 0.5, 1],
    yTicks: [0, 0.5, 1],
    xFmt: (v) => v.toFixed(1),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  safeText(g, 'Finite Sample S', (leftAx.x0 + leftAx.x1) * 0.5, 240, 26, 'anchor', {
    color: P.cyan,
    a: leftA * 0.96,
    weight: 700,
  });

  // Subtle shaded half-spaces split by linear classifier h (shifts slightly to ERM optimal on tErm)
  if (tBin > 0.005) {
    const shift = mix(0.05, 0, tErm);
    const yL = pacBoundaryY(0) + shift;
    const yR = pacBoundaryY(1) + shift;
    const pL: Point = [leftAx.px(0), leftAx.py(yL)];
    const pR: Point = [leftAx.px(1), leftAx.py(yR)];

    g.poly([[leftAx.x0, leftAx.y1], [leftAx.x1, leftAx.y1], pR, pL], {
      fill: P.cyan,
      a: tBin * 0.95,
      fillAlpha: 0.09,
      main: false,
    });
    g.poly([[leftAx.x0, leftAx.y0], pL, pR, [leftAx.x1, leftAx.y0]], {
      fill: P.coral,
      a: tBin * 0.95,
      fillAlpha: 0.09,
      main: false,
    });

    // Dual-layer crossfade of classifier boundary from white h -> luminous gold h_hat on ERM cue
    const [aWhite, aGold] = crossfade(tErm);
    if (aWhite > 0.01) {
      g.line([pL[0], pL[1], pR[0], pR[1]], P.white, 3.0, tBin * aWhite * 0.92, false, true, false, 8);
    }
    if (aGold > 0.01) {
      g.line([pL[0], pL[1], pR[0], pR[1]], P.gold, 3.6, tBin * aGold * 0.98, false, true, false, 14);
    }
    g.tex(
      tErm > 0.5 ? `\\textcolor{${P.gold}}{\\hat{h}}` : 'h',
      pR[0] - 28,
      pR[1] - 26,
      26,
      'formula',
      {color: P.white, a: tBin * 0.95},
    );
  }

  // Binary training points (n = 16); highlight the 2 misclassified points on tEmp
  PAC_SAMPLES.forEach((pt, idx) => {
    const ptA = leftA * ease((b.frame - 160 - idx * 5) / 26);
    if (ptA <= 0.005) return;
    const sx = leftAx.px(pt.x);
    const sy = leftAx.py(pt.y);
    if (pt.label === 0) {
      drawGlowDot(g, sx, sy, 7.2, P.cyan, {a: ptA, glow: 8, main: false});
    } else {
      drawCross(g, sx, sy, 8.0, P.coral, {st: 3.0, a: ptA, glow: 8, main: false});
    }
    if (pt.mistake && tEmp > 0.01) {
      drawRing(g, sx, sy, 16.5, P.gold, {st: 2.6, a: tEmp * 0.95, glow: 12});
    }
  });

  // Left bottom empirical error formula (y = 770 << 890)
  if (tEmp > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\hat{\\varepsilon}(h)} = \\frac{1}{n}\\sum_{i=1}^{n} \\mathbf{1}\\{h(x^{(i)}) \\neq y^{(i)}\\}`,
      442,
      775,
      30,
      'formula',
      {color: P.white, a: clamp(tEmp * 2.2), write: tEmp},
    );
  }

  // --- Right Panel: Population Distribution D (centered at 1468, 468) ---
  const popCx = 1468;
  const popCy = 468;
  const popR = 196;
  const rightA = Math.max(intro * 0.62, tPac);

  // Concentric luminous distribution rings for D
  drawFilledDisc(g, popCx, popCy, popR, P.blue, {
    line: P.lightCyan,
    st: 2.4,
    a: rightA * 0.92,
    fillAlpha: 0.12,
    glow: 10,
    main: true,
  });
  drawFilledDisc(g, popCx, popCy, popR * 0.68, P.cyan, {
    line: P.cyan,
    st: 1.4,
    a: rightA * 0.65,
    fillAlpha: 0.09,
    glow: 4,
    main: false,
  });
  drawFilledDisc(g, popCx, popCy, popR * 0.36, P.lightCyan, {
    line: P.lightCyan,
    st: 1.2,
    a: rightA * 0.55,
    fillAlpha: 0.09,
    glow: 4,
    main: false,
  });

  // Decision boundary slicing through Population Disk D + coral true-misclassification wedge
  if (tBin > 0.005) {
    const ang1 = -0.38;
    const ang2 = Math.PI - 0.38;
    const bx1 = popCx + Math.cos(ang1) * popR;
    const by1 = popCy + Math.sin(ang1) * popR;
    const bx2 = popCx + Math.cos(ang2) * popR;
    const by2 = popCy + Math.sin(ang2) * popR;

    // Shaded true misclassification wedge between true frontier (ang1+0.32) and classifier h (ang1)
    if (tGen > 0.005) {
      const wedgeA: Point[] = [[popCx, popCy]];
      const wSteps = 18;
      for (let i = 0; i <= wSteps; i++) {
        const th = mix(ang1, ang1 + 0.36, i / wSteps);
        wedgeA.push([popCx + Math.cos(th) * popR, popCy + Math.sin(th) * popR]);
      }
      g.poly(wedgeA, {fill: P.coral, line: P.coral, st: 1.8, a: tGen * 0.92, fillAlpha: 0.36, glow: 8, main: false});

      const wedgeB: Point[] = [[popCx, popCy]];
      for (let i = 0; i <= wSteps; i++) {
        const th = mix(ang2, ang2 + 0.36, i / wSteps);
        wedgeB.push([popCx + Math.cos(th) * popR, popCy + Math.sin(th) * popR]);
      }
      g.poly(wedgeB, {fill: P.coral, line: P.coral, st: 1.8, a: tGen * 0.92, fillAlpha: 0.36, glow: 8, main: false});
    }

    const [aW, aG] = crossfade(tErm);
    if (aW > 0.01) g.line([bx2, by2, bx1, by1], P.white, 3.0, tBin * aW * 0.92, false, true, false, 8);
    if (aG > 0.01) g.line([bx2, by2, bx1, by1], P.gold, 3.6, tBin * aG * 0.98, false, true, false, 14);
  }

  safeText(g, 'Population', popCx - 20, 240, 26, 'anchor', {
    color: P.lightCyan,
    a: rightA * 0.96,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{\\mathcal{D}}`, popCx + 68, 240, 28, 'formula', {
    a: rightA * 0.96,
  });

  // Right bottom generalization error formula (y = 775 << 890)
  if (tGen > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{\\varepsilon(h)} = \\mathbb{P}_{(x,y)\\sim\\mathcal{D}}\\bigl[h(x) \\neq y\\bigr]`,
      popCx,
      775,
      30,
      'formula',
      {color: P.white, a: clamp(tGen * 2.2), write: tGen},
    );
  }

  // --- Center Bridge: Three glowing i.i.d. draw Bezier arcs from D -> S ---
  if (tIid > 0.005) {
    const arcOffsets = [-64, 0, 64];
    arcOffsets.forEach((dy, idx) => {
      const aT = ease((tIid * 1.2 - idx * 0.12) / 0.78);
      if (aT <= 0.005) return;
      g.bezier(
        [popCx - popR - 14, popCy + dy * 0.7],
        [1110, popCy + dy * 1.15 - 24],
        [890, popCy + dy * 1.15 - 24],
        [leftAx.x1 + 22, popCy + dy * 0.7],
        P.lightCyan,
        {st: 2.5, a: aT * 0.86, t: aT, arrow: true, glow: 8, main: false},
      );
    });
    g.tex(`\\textcolor{${P.lightCyan}}{\\text{i.i.d. } n \\text{ draws}}`, 995, popCy - 110, 25, 'formula', {
      a: tIid * 0.95,
    });
  }
}

// ===========================================================================
// s52 · s52_two_lemmas_hoeffding_union (2271f)
// Left:  Union Bound (k=5 overlapping glowing discs + union vs sum bar + formula)
// Right: Hoeffding Inequality (Bernoulli(phi) empirical mean tightening as n grows, tails collapsing)
// ===========================================================================
function twoLemmasHoeffdingUnion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLem = on(b, 'lemmas', 40);
  const tUnion = on(b, 'union', 54);
  const tUnionEq = on(b, 'unionEq', 48);
  const tHoeff = on(b, 'hoeffding', 46);
  const tCoin = on(b, 'coin', 50);
  const tDev = on(b, 'deviate', 48);
  const tExp = on(b, 'expDecay', 48);
  const tDecay = on(b, 'decaying', 110);

  // Subtle vertical stage divider
  g.line([960, 108, 960, 830], P.axis, 1.6, Math.max(intro * 0.45, tLem) * 0.48, false, false, true);

  // --- LEFT STAGE: UNION BOUND ---
  const uA = Math.max(intro * 0.55, tUnion);
  safeText(g, 'Union Bound', 485, 114, 30, 'anchor', {
    color: P.cyan,
    a: uA * 0.96,
    weight: 700,
  });

  const discColors = [P.cyan, P.blue, P.purple, P.green, P.gold] as const;
  const discLabelOffsets: readonly [number, number][] = [
    [-16, -6],
    [0, -14],
    [16, -12],
    [-8, 12],
    [10, 14],
  ];
  UNION_DISCS.forEach((d, idx) => {
    const dT = ease((tUnion * 1.35 - idx * 0.14) / 0.65);
    const vis = Math.max(intro * 0.28, dT);
    if (vis <= 0.005) return;
    drawFilledDisc(g, d.cx, d.cy, d.r * (0.85 + 0.15 * vis), discColors[idx], {
      line: discColors[idx],
      st: 2.3,
      a: vis * 0.94,
      fillAlpha: 0.20,
      glow: 8,
      main: true,
    });
    const [lox, loy] = discLabelOffsets[idx];
    g.tex(d.latex, d.cx + lox, d.cy + loy, 24, 'formula', {
      color: P.white,
      a: vis * 0.95,
    });
  });

  // Clean area comparison strip beneath Venn cluster (y = 560..635): Union Area <= Sum of Areas
  if (tUnionEq > 0.005) {
    const barX = 185;
    const barW = 590;
    const unionFillW = barW * 0.64 * tUnionEq;
    g.gradRect([barX, 558, unionFillW, 24], P.cyan, P.purple, {
      a: tUnionEq * 0.92,
      line: P.white,
      st: 1.2,
      glow: 6,
      main: false,
    });
    safeText(g, 'Union', barX - 18, 570, 21, 'gloss', {
      color: P.lightCyan,
      a: tUnionEq * 0.92,
      align: 'right',
    });

    // Sum of individual disjoint bar segments (strictly wider!)
    const segW = (barW / 5) * tUnionEq;
    for (let i = 0; i < 5; i++) {
      g.data([barX + i * segW, 602, Math.max(1, segW - 4), 24], discColors[i], tUnionEq * 0.85, 4);
    }
    safeText(g, 'Sum', barX - 18, 614, 21, 'gloss', {
      color: P.gold,
      a: tUnionEq * 0.92,
      align: 'right',
    });

    // Union Bound formula (y = 745 << 890)
    g.tex(
      `\\mathbb{P}\\!\\left(\\textcolor{${P.cyan}}{\\bigcup_{i=1}^{k} A_{i}}\\right) \\le \\textcolor{${P.gold}}{\\sum_{i=1}^{k} \\mathbb{P}(A_{i})}`,
      485,
      745,
      34,
      'formula',
      {color: P.white, a: clamp(tUnionEq * 2.2), write: tUnionEq},
    );
  }

  // --- RIGHT STAGE: HOEFFDING INEQUALITY ---
  const hA = Math.max(intro * 0.35, tHoeff);
  safeText(g, 'Hoeffding Inequality', 1435, 114, 30, 'anchor', {
    color: P.gold,
    a: hA * 0.96,
    weight: 700,
  });

  const ax = createAxes2D({
    x0: 1065,
    x1: 1805,
    y0: 575,
    y1: 235,
    xRange: [0.15, 1.0],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, ax, {
    a: hA * 0.9,
    xTicks: [0.2, 0.4, 0.6, 0.8, 1.0],
    yTicks: [],
    xFmt: (v) => v.toFixed(1),
    gridAlpha: 0.08,
    main: true,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{\\hat{\\phi}}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: hA * 0.9});

  // True coin mean phi = 0.60 vertical golden guide
  const phiX = ax.px(HOEFF_PHI);
  g.line([phiX, ax.y0, phiX, ax.y1 + 10], P.gold, 2.2, Math.max(hA * 0.5, tCoin) * 0.9, false, false, true, 6);
  g.tex(`\\textcolor{${P.gold}}{\\phi}`, phiX, ax.y1 - 16, 26, 'formula', {
    a: Math.max(hA * 0.5, tCoin) * 0.95,
  });

  // Smooth sample size n ramp: starts at n=14 on tCoin, then smoothly sharpens n=14 -> n=78 on tDecay
  const curN = mix(14, 78, tDecay);
  const densityFn = (x: number) => hoeffDensity(x, curN);

  if (tCoin > 0.005) {
    // Tolerance band [phi - gamma, phi + gamma] + coral outer tails
    if (tDev > 0.005) {
      const xLo = HOEFF_PHI - HOEFF_GAMMA;
      const xHi = HOEFF_PHI + HOEFF_GAMMA;
      const sxLo = ax.px(xLo);
      const sxHi = ax.px(xHi);

      // Soft cyan safe center fill
      drawAreaUnderCurve(g, ax, densityFn, xLo, xHi, {
        fill: P.cyan,
        a: tDev * 0.85,
        fillAlpha: 0.16,
      });
      // Luminous coral outer tails exceeding +-gamma (visibly crush to ~0 as curN -> 78!)
      drawAreaUnderCurve(g, ax, densityFn, 0.15, xLo, {
        fill: P.coral,
        a: tDev * 0.98,
        fillAlpha: 0.46,
      });
      drawAreaUnderCurve(g, ax, densityFn, xHi, 1.0, {
        fill: P.coral,
        a: tDev * 0.98,
        fillAlpha: 0.46,
      });

      g.line([sxLo, ax.y0, sxLo, ax.y1 + 35], P.coral, 2.0, tDev * 0.85, false, false, true);
      g.line([sxHi, ax.y0, sxHi, ax.y1 + 35], P.coral, 2.0, tDev * 0.85, false, false, true);

      g.tex(`\\phi - \\gamma`, sxLo, ax.y0 + 54, 22, 'formula', {color: P.coral, a: tDev * 0.92});
      g.tex(`\\phi + \\gamma`, sxHi, ax.y0 + 54, 22, 'formula', {color: P.coral, a: tDev * 0.92});
    }

    // Sampling distribution bell curve
    drawCurve2D(g, ax, densityFn, {
      steps: 120,
      color: P.cyan,
      st: 3.6,
      a: tCoin * 0.96,
      t: tCoin,
      glow: 10,
      main: true,
    });

    // Clean sample-size indicator top-right of plot
    g.tex(`\\mathrm{Bernoulli}(\\phi),\\; n = ${Math.round(curN)}`, 1670, 215, 24, 'formula', {
      color: P.lightCyan,
      a: tCoin * 0.94,
    });
  }

  // Hoeffding inequality formula (y = 745 << 890)
  if (tExp > 0.005) {
    g.tex(
      `\\mathbb{P}\\bigl(|\\hat{\\phi} - \\phi| > \\gamma\\bigr) \\le \\textcolor{${P.coral}}{2\\exp(-2\\gamma^{2} n)}`,
      1435,
      745,
      32,
      'formula',
      {color: P.white, a: clamp(tExp * 2.2), write: tExp},
    );
  }
}

// ===========================================================================
// s53 · s53_finite_hypothesis_uniform_convergence (2505f)
// Left-center: k = 8 parallel hypothesis tolerance pipes h_1..h_k locked within +-gamma
// Right:       Sample complexity n vs k comparing linear O(k) vs remarkably flat O(log k)
// Top:         Phase-swapped single-h Hoeffding -> all-k Uniform Convergence bound
// ===========================================================================
function finiteHypothesisUniformConvergence(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFin = on(b, 'finiteH', 48);
  const tSingle = on(b, 'singleH', 46);
  const tHoeffS = on(b, 'hoeffSingle', 48);
  const tUnionAll = on(b, 'unionAll', 56);
  const tLogK = on(b, 'logK', 52);

  // Sparse label top-left
  safeText(g, 'Uniform Convergence', 295, 86, 26, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.6, tFin) * 0.95,
    weight: 700,
  });

  // Top hero formula (y = 148): phaseSwap cleanly from single-h Hoeffding to all-k Uniform Convergence
  const [aSingleEq, aAllEq] = phaseSwap(tUnionAll);
  if (tHoeffS > 0.005 && aSingleEq > 0.01) {
    g.tex(
      `\\mathbb{P}\\bigl(|\\hat{\\varepsilon}(h_{i}) - \\varepsilon(h_{i})| > \\gamma\\bigr) \\le \\textcolor{${P.coral}}{2\\exp(-2\\gamma^{2} n)}`,
      960,
      148,
      33,
      'formula',
      {color: P.white, a: clamp(tHoeffS * 2.0) * aSingleEq, write: tHoeffS},
    );
  }
  if (aAllEq > 0.01) {
    g.tex(
      `\\mathbb{P}\\bigl(\\forall h \\in \\mathcal{H},\\; |\\hat{\\varepsilon}(h) - \\varepsilon(h)| \\le \\gamma\\bigr) \\ge 1 - \\textcolor{${P.gold}}{2k}\\exp(-2\\gamma^{2} n)`,
      960,
      148,
      32,
      'formula',
      {color: P.white, a: clamp(aAllEq * 2.0), write: aAllEq},
    );
  }

  // --- Left-Center Stage: k = 8 Vertical Error Tolerance Pipes (x: 115..1125, y: 245..760) ---
  const pipeAx = createAxes2D({
    x0: 130,
    x1: 1110,
    y0: 745,
    y1: 255,
    xRange: [0.3, 8.7],
    yRange: [0, 0.50],
  });
  const pipeA = Math.max(intro * 0.72, tFin);
  drawAxes2D(g, pipeAx, {
    a: pipeA * 0.88,
    xTicks: [],
    yTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.09,
    main: true,
  });
  safeText(g, 'Error', 130, 212, 22, 'gloss', {color: P.gloss, a: pipeA * 0.9});

  HYP_PIPES.forEach((hp, idx) => {
    const isFocus = hp.idx === 3;
    const pRise = ease((tFin * 1.25 - idx * 0.07) / 0.55);
    const vis = Math.max(intro * 0.45, pRise);
    if (vis <= 0.005) return;

    // Emphasize h_3 during singleH, then illuminate all pipes uniformly during unionAll
    const dimFactor = isFocus
      ? 1.0
      : mix(1.0, mix(0.28, 1.0, tUnionAll), tSingle);
    const sx = pipeAx.px(hp.idx);
    const syTrue = pipeAx.py(hp.trueErr);
    const syTop = pipeAx.py(hp.trueErr + PIPE_GAMMA);
    const syBot = pipeAx.py(hp.trueErr - PIPE_GAMMA);
    const syEmp = pipeAx.py(hp.empErr);
    const halfW = 34;

    // Cyan tolerance tube [epsilon - gamma, epsilon + gamma]
    const tubeA = vis * dimFactor * (isFocus ? Math.max(0.35, tSingle) : Math.max(0.22, tUnionAll));
    if (tubeA > 0.01) {
      g.gradRect([sx - halfW, syTop, halfW * 2, syBot - syTop], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: isFocus && tUnionAll < 0.5 ? 2.4 : 1.6,
        a: tubeA * 0.82,
        glow: isFocus || tUnionAll > 0.5 ? 8 : 0,
        main: true,
      });
    }

    // Gold true generalization error bar epsilon(h_i)
    g.line([sx - halfW - 6, syTrue, sx + halfW + 6, syTrue], P.gold, 3.0, vis * dimFactor * 0.95, false, true, false, 6);

    // Empirical training error dot \hat{\varepsilon}(h_i) inside the safe corridor
    const dotA = vis * dimFactor;
    drawGlowDot(g, sx, syEmp, 7.2, P.white, {a: dotA, glow: 10, core: P.cyan, coreRatio: 0.55});

    // Hypothesis label h_i below axis
    g.tex(
      hp.idx === 8 ? 'h_k' : `h_${hp.idx}`,
      sx,
      pipeAx.y0 + 34,
      24,
      'formula',
      {color: isFocus && tUnionAll < 0.5 ? P.gold : P.gloss, a: vis * Math.max(0.45, dimFactor)},
    );
  });

  // Compact legend keys along top of pipe stage (y = 228)
  g.line([430, 228, 466, 228], P.gold, 3.2, pipeA * 0.95);
  g.tex(`\\textcolor{${P.gold}}{\\varepsilon(h_i)}`, 510, 228, 24, 'formula', {a: pipeA * 0.95});
  drawGlowDot(g, 620, 228, 6.2, P.white, {a: pipeA * 0.95, glow: 8, core: P.cyan, coreRatio: 0.55});
  g.tex(`\\textcolor{${P.cyan}}{\\hat{\\varepsilon}(h_i)}`, 668, 228, 24, 'formula', {a: pipeA * 0.95});
  g.tex(`\\textcolor{${P.lightCyan}}{\\pm\\gamma \\text{ tube}}`, 825, 228, 24, 'formula', {
    a: Math.max(tSingle, tUnionAll) * 0.95,
  });

  // --- Right Panel: O(k) vs O(log k) Sample Complexity Plot (x: 1235..1805, y: 265..655) ---
  const logAx = createAxes2D({
    x0: 1250,
    x1: 1805,
    y0: 655,
    y1: 270,
    xRange: [1, 100],
    yRange: [0, 100],
  });
  const logPanelA = Math.max(intro * 0.35, tUnionAll * 0.65, tLogK);
  drawAxes2D(g, logAx, {
    a: logPanelA * 0.9,
    xTicks: [1, 50, 100],
    yTicks: [],
    xFmt: (v) => String(v),
    gridAlpha: 0.08,
    main: true,
  });
  g.tex('k', logAx.x1 + 34, logAx.y0, 24, 'formula', {color: P.gloss, a: logPanelA * 0.9});
  g.tex('n', logAx.x0 - 22, logAx.y1 - 20, 24, 'formula', {color: P.gloss, a: logPanelA * 0.9});

  // Dashed steep linear k curve (coral)
  drawCurve2D(g, logAx, (k) => k * 0.92, {
    color: P.coral,
    st: 2.6,
    a: logPanelA * 0.72,
    t: Math.max(0.25, tLogK),
    dashed: true,
    glow: 4,
    main: false,
  });
  g.tex(`\\textcolor{${P.coral}}{O(k)}`, logAx.px(74), logAx.py(84), 24, 'formula', {a: tLogK * 0.9});

  // Flat luminous O(log k) curve (green/cyan)
  drawCurve2D(g, logAx, (k) => 11.5 * Math.log(k + 1), {
    color: P.green,
    st: 4.0,
    a: logPanelA * 0.98,
    t: Math.max(0.25, tLogK),
    glow: 12,
    main: true,
  });
  safeText(g, 'O(log k)', logAx.px(66), logAx.py(28), 26, 'anchor', {
    color: P.green,
    a: tLogK * 0.98,
    weight: 700,
  });

  // Sample complexity formula bottom-right (y = 770 << 890)
  if (tLogK > 0.005) {
    g.tex(
      `n \\ge \\frac{1}{2\\gamma^{2}}\\log\\frac{2k}{\\delta}`,
      1525,
      775,
      34,
      'formula',
      {color: P.green, a: clamp(tLogK * 2.2), write: tLogK},
    );
  }
}

// ===========================================================================
// s54 · s54_erm_excess_risk_triangle (2350f)
// Horizontal error number line executing the exact 3-line inequality relay:
//   eps(h_hat) <= emp(h_hat)+gamma <= emp(h*)+gamma <= eps(h*)+2*gamma
// Lower panel: complete colored bound + Bias vs Variance balance as H subset H' grows
// ===========================================================================
function ermExcessRiskTriangle(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tChain = on(b, 'chain', 44);
  const tPick = on(b, 'ermPick', 44);
  const tS1 = on(b, 'step1', 48);
  const tS2 = on(b, 'step2', 48);
  const tS3 = on(b, 'step3', 48);
  const tEnl = on(b, 'enlarge', 56);

  safeText(g, '3-Line Proof', 240, 92, 28, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tChain) * 0.95,
    weight: 700,
  });

  // --- Top 3-Line Relay Chain Equation (y = 165) ---
  // Smoothly builds the 3-step inequality via phaseSwap across step1 -> step2 -> step3
  const [a1Out, a2In] = phaseSwap(tS2);
  const [a2Out, a3In] = phaseSwap(tS3);
  if (tS1 > 0.005 && a1Out > 0.01) {
    g.tex(
      `\\textcolor{${P.white}}{\\varepsilon(\\hat{h})} \\le \\textcolor{${P.cyan}}{\\hat{\\varepsilon}(\\hat{h}) + \\gamma}`,
      960,
      165,
      36,
      'formula',
      {color: P.white, a: clamp(tS1 * 2.2) * a1Out, write: tS1},
    );
  }
  if (a2In * a2Out > 0.01) {
    g.tex(
      `\\varepsilon(\\hat{h}) \\le \\textcolor{${P.cyan}}{\\hat{\\varepsilon}(\\hat{h}) + \\gamma} \\le \\textcolor{${P.green}}{\\hat{\\varepsilon}(h^{*}) + \\gamma}`,
      960,
      165,
      36,
      'formula',
      {color: P.white, a: a2In * a2Out},
    );
  }
  if (a3In > 0.01) {
    g.tex(
      `\\varepsilon(\\hat{h}) \\le \\hat{\\varepsilon}(\\hat{h}) + \\gamma \\le \\hat{\\varepsilon}(h^{*}) + \\gamma \\le \\textcolor{${P.gold}}{\\varepsilon(h^{*}) + 2\\gamma}`,
      960,
      165,
      34,
      'formula',
      {color: P.white, a: a3In},
    );
  }

  // --- Middle Hero Two-Rail Error Diagram (x: 175..1745, y = 230..570) ---
  const lineY = 425;
  const empY = 568;
  const xMin = 175;
  const xMax = 1745;
  const toX = (val: number) => mix(xMin, xMax, (val - 0.10) / 0.24); // maps [0.10..0.34] -> [175..1745]

  const axisA = Math.max(intro * 0.72, tChain);
  // Top rail: True generalization error & upper-bound relay chain
  g.line([xMin, lineY, xMax + 24, lineY], P.gloss, 2.8, axisA * 0.92, true, true);
  safeText(g, 'True', xMin - 24, lineY, 21, 'gloss', {color: P.gold, a: axisA * 0.88, align: 'right'});

  // Bottom rail: Empirical training error reference (anchors ERM ordering emp(h_hat) <= emp(h*))
  g.line([xMin, empY, xMax + 24, empY], P.axis, 2.2, axisA * 0.75, true, true, true);
  safeText(g, 'Train', xMin - 24, empY, 21, 'gloss', {color: P.cyan, a: axisA * 0.88, align: 'right'});

  // Exact monotone coordinates on the error line
  const xBest = toX(PROOF_VALS.epsHStar);                      // 0.14
  const xEmpHat = toX(PROOF_VALS.empHHat);                     // 0.16
  const xEmpStar = toX(PROOF_VALS.empHStar);                   // 0.19
  const xEpsHat = toX(PROOF_VALS.epsHHat);                     // 0.22
  const xEmpHatG = toX(PROOF_VALS.empHHat + PROOF_VALS.gamma); // 0.24
  const xEmpStarG = toX(PROOF_VALS.empHStar + PROOF_VALS.gamma); // 0.27
  const xBest2G = toX(PROOF_VALS.epsHStar + 2 * PROOF_VALS.gamma); // 0.30

  // Best-in-class anchor epsilon(h*) & empirical dots on lower rail
  if (tPick > 0.005) {
    drawGlowDot(g, xBest, lineY, 8.5, P.gold, {a: tPick, glow: 12, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\varepsilon(h^{*})}`, xBest, lineY + 38, 25, 'formula', {a: tPick * 0.96});

    // ERM true error epsilon(h_hat)
    drawGlowDot(g, xEpsHat, lineY, 8.5, P.white, {a: tPick, glow: 10, main: true});
    g.tex(`\\varepsilon(\\hat{h})`, xEpsHat, lineY + 38, 25, 'formula', {color: P.white, a: tPick * 0.96});

    // Lower rail empirical errors: emp(h_hat) <= emp(h*)
    drawGlowDot(g, xEmpHat, empY, 7.5, P.cyan, {a: tPick, glow: 10, main: true});
    g.tex(`\\textcolor{${P.cyan}}{\\hat{\\varepsilon}(\\hat{h})}`, xEmpHat, empY + 34, 23, 'formula', {a: tPick * 0.92});

    drawGlowDot(g, xEmpStar, empY, 7.5, P.green, {a: tPick, glow: 10, main: true});
    g.tex(`\\textcolor{${P.green}}{\\hat{\\varepsilon}(h^{*})}`, xEmpStar, empY + 34, 23, 'formula', {a: tPick * 0.92});
  }

  // Hop 1: eps(h_hat) -> emp(h_hat) + gamma (Uniform Convergence)
  if (tS1 > 0.005) {
    // Dashed corridor connecting emp(h_hat) on lower rail to eps(h_hat) on upper rail
    g.line([xEmpHat, empY - 10, xEpsHat, lineY + 10], P.cyan, 1.8, tS1 * 0.65, false, false, true);
    g.bezier(
      [xEpsHat, lineY - 10],
      [(xEpsHat + xEmpHatG) * 0.5, lineY - 110],
      [(xEpsHat + xEmpHatG) * 0.5, lineY - 110],
      [xEmpHatG, lineY - 10],
      P.cyan,
      {st: 3.4, a: tS1 * 0.95, t: tS1, arrow: true, glow: 10, main: true},
    );
    drawGlowDot(g, xEmpHatG, lineY, 7.8, P.cyan, {a: tS1, glow: 10, main: true});
    g.tex(`\\textcolor{${P.cyan}}{+\\gamma}`, (xEpsHat + xEmpHatG) * 0.5, lineY - 104, 24, 'formula', {a: tS1 * 0.96});
    g.tex(`\\textcolor{${P.cyan}}{\\hat{\\varepsilon}(\\hat{h}) + \\gamma}`, xEmpHatG + 20, lineY + 80, 22, 'formula', {
      a: tS1 * 0.9,
    });
  }

  // Hop 2: emp(h_hat)+gamma -> emp(h*)+gamma (ERM optimality: emp(h_hat) <= emp(h*))
  if (tS2 > 0.005) {
    // Highlight ERM ordering on the lower empirical rail
    g.line([xEmpHat + 10, empY, xEmpStar - 10, empY], P.green, 3.2, tS2 * 0.95, true, true, false, 8);
    g.bezier(
      [xEmpHatG, lineY - 10],
      [(xEmpHatG + xEmpStarG) * 0.5, lineY - 134],
      [(xEmpHatG + xEmpStarG) * 0.5, lineY - 134],
      [xEmpStarG, lineY - 10],
      P.green,
      {st: 3.4, a: tS2 * 0.95, t: tS2, arrow: true, glow: 10, main: true},
    );
    drawGlowDot(g, xEmpStarG, lineY, 7.8, P.green, {a: tS2, glow: 10, main: true});
    safeText(g, 'ERM', (xEmpHatG + xEmpStarG) * 0.5, lineY - 124, 22, 'anchor', {
      color: P.green,
      a: tS2 * 0.96,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.green}}{\\hat{\\varepsilon}(h^{*}) + \\gamma}`, xEmpStarG, lineY + 38, 23, 'formula', {
      a: tS2 * 0.92,
    });
  }

  // Hop 3: emp(h*)+gamma -> eps(h*) + 2*gamma (Uniform Convergence again)
  if (tS3 > 0.005) {
    g.line([xEmpStar, empY - 10, xBest, lineY + 10], P.gold, 1.8, tS3 * 0.65, false, false, true);
    g.bezier(
      [xEmpStarG, lineY - 10],
      [(xEmpStarG + xBest2G) * 0.5, lineY - 110],
      [(xEmpStarG + xBest2G) * 0.5, lineY - 110],
      [xBest2G, lineY - 10],
      P.gold,
      {st: 3.4, a: tS3 * 0.95, t: tS3, arrow: true, glow: 12, main: true},
    );
    drawGlowDot(g, xBest2G, lineY, 8.8, P.gold, {a: tS3, glow: 14, main: true});
    g.tex(`\\textcolor{${P.gold}}{+\\gamma}`, (xEmpStarG + xBest2G) * 0.5, lineY - 104, 24, 'formula', {a: tS3 * 0.96});
    g.tex(`\\textcolor{${P.gold}}{\\varepsilon(h^{*}) + 2\\gamma}`, xBest2G + 18, lineY + 80, 25, 'formula', {
      a: tS3 * 0.98,
    });

    // Glowing span bar from eps(h*) to eps(h*) + 2*gamma showing total 2*gamma slack
    g.line([xBest, 238, xBest2G, 238], P.gold, 2.4, tS3 * 0.78, false, true, true, 6);
    g.line([xBest, 230, xBest, 246], P.gold, 2.4, tS3 * 0.78, false, true);
    g.line([xBest2G, 230, xBest2G, 246], P.gold, 2.4, tS3 * 0.78, false, true);
    g.tex(`\\textcolor{${P.gold}}{2\\gamma}`, (xBest + xBest2G) * 0.5, 214, 25, 'formula', {a: tS3 * 0.92});
  }

  // --- Bottom Panel (y = 650..840): Complete Generalization Bound + H subset H' Tradeoff ---
  if (tEnl > 0.005) {
    // Left: Complete colored single-call g.tex bound
    g.tex(
      `\\varepsilon(\\hat{h}) \\le \\textcolor{${P.gold}}{\\min_{h \\in \\mathcal{H}} \\varepsilon(h)} + \\textcolor{${P.cyan}}{2\\sqrt{\\frac{1}{2n}\\log\\frac{2k}{\\delta}}}`,
      580,
      748,
      36,
      'formula',
      {color: P.white, a: clamp(tEnl * 2.2), write: tEnl, glow: 6},
    );

    // Right: Animated Bias-down / Variance-up balance as H expands to H'
    const bx = 1235;
    safeText(g, 'Formal Tradeoff', 1485, 650, 25, 'anchor', {
      color: P.white,
      a: tEnl * 0.95,
      weight: 700,
    });
    g.tex(`\\mathcal{H} \\subset \\mathcal{H}'`, 1670, 650, 25, 'formula', {
      color: P.lightCyan,
      a: tEnl * 0.95,
    });

    const expand = ease((tEnl - 0.25) / 0.75);
    const biasW = mix(270, 128, expand);
    const varW = mix(118, 285, expand);

    // Gold Bias bar shrinking
    g.gradRect([bx + 115, 694, biasW, 32], P.orange, P.gold, {
      a: tEnl * 0.94,
      line: P.gold,
      st: 1.5,
      glow: 8,
      main: true,
    });
    safeText(g, 'Bias', bx + 96, 710, 23, 'anchor', {color: P.gold, a: tEnl * 0.95, align: 'right', weight: 700});
    g.tex(`\\textcolor{${P.gold}}{\\downarrow}`, bx + 132 + biasW, 710, 27, 'formula', {a: expand * 0.95});

    // Cyan Variance bar growing
    g.gradRect([bx + 115, 756, varW, 32], P.blue, P.cyan, {
      a: tEnl * 0.94,
      line: P.cyan,
      st: 1.5,
      glow: 8,
      main: true,
    });
    safeText(g, 'Variance', bx + 96, 772, 23, 'anchor', {color: P.cyan, a: tEnl * 0.95, align: 'right', weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{\\uparrow}`, bx + 132 + varW, 772, 27, 'formula', {a: expand * 0.95});
  }
}

// ===========================================================================
// s55 · s55_vc_uniform_convergence_plate (2380f)
// 300gsm ARCHIVAL COTTON PAPER + WATERCOLOR + FOUNTAIN-PEN DERIVATION PLATE #3!
// Grounded in Vapnik; Ma & Ng, CS229 Notes, Ch. 8.3, pp. 131-136.
// ZERO CJK, ZERO jitter, pure PAPER_INK calligraphy & watercolor washes.
// ===========================================================================
function vcUniformConvergencePlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tInf = on(b, 'infinite', 46);
  const tHeur = on(b, 'heuristic', 54);
  const tFocus = on(b, 'focus', 44);
  const tReparam = on(b, 'reparam', 52);
  const tVap = on(b, 'vapnik', 52);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (ends at y = 850 << 890)
  const px = 130;
  const py = 95;
  const pw = 1660;
  const ph = 755;
  g.paper([px, py, pw, ph], intro, 22955);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colPruss = PAPER_INK.prussian;
  const colVerm = PAPER_INK.vermilion;
  const colEmer = PAPER_INK.emerald;
  const colOchre = PAPER_INK.ochre;

  // --- Scholarly Masthead + Double Hand-Ruled Booktabs Rule ---
  safeText(g, 'From Finite Classes to VC Dimension', 960, 140, 30, 'anchor', {
    color: ink,
    a: Math.max(intro * 0.9, tInf) * 0.96,
    weight: 700,
  });
  g.booktabsRule(220, 1700, 174, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 46)),
    double: true,
    seed: 5501,
  });

  // --- Band I (y = 264): 64-Bit Floating-Point Heuristic ---
  const y1 = 264;
  if (tHeur > 0.005) {
    g.watercolor([224, y1 - 36, 8, 72], colPruss, {
      a: tHeur * 0.95,
      t: tHeur,
      style: 'bar',
      seed: 5507,
      pooling: 0.88,
    });
    safeText(g, '64-Bit Heuristic', 254, y1 - 10, 25, 'anchor', {
      color: colPruss,
      a: tHeur * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'IEEE-754 Doubles', 254, y1 + 20, 20, 'gloss', {
      color: sepia,
      a: tHeur * 0.86,
      align: 'left',
    });

    const heurTex = `|\\mathcal{H}| \\le \\textcolor{${colPruss}}{2^{64d}} \\;\\Longrightarrow\\; n = \\textcolor{${colPruss}}{O_{\\gamma,\\delta}(d)}`;
    const mHeur = measureTex(heurTex, 38);
    const wash1 = ease((tFocus - 0.1) / 0.65);
    if (wash1 > 0.01) {
      g.watercolor([1095 - mHeur.width * 0.5 - 18, y1 - 34, mHeur.width + 36, 68], PAPER_INK.prussianWash, {
        a: 0.44,
        t: wash1,
        style: 'wash',
        seed: 5513,
        pooling: 0.75,
      });
    }
    g.tex(heurTex, 1095, y1, 38, 'formula', {
      color: ink,
      a: clamp(tHeur * 2.2),
      write: tHeur,
      ink: 'fountain',
    });
  }

  g.booktabsRule(220, 1700, 344, ruleInk, {
    a: tHeur * 0.62,
    t: tHeur,
    double: false,
    seed: 5519,
  });

  // --- Band II (y = 456): Reparameterization Trap ---
  const y2 = 456;
  if (tReparam > 0.005) {
    g.watercolor([224, y2 - 44, 8, 88], colVerm, {
      a: tReparam * 0.95,
      t: tReparam,
      style: 'bar',
      seed: 5527,
      pooling: 0.88,
    });
    safeText(g, 'Reparameterization', 254, y2 - 12, 25, 'anchor', {
      color: colVerm,
      a: tReparam * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Parameter Count Trap', 254, y2 + 18, 20, 'gloss', {
      color: sepia,
      a: tReparam * 0.86,
      align: 'left',
    });

    const repTex = `\\theta_{i} = \\textcolor{${colVerm}}{u_{i}^{2} - v_{i}^{2}} \\quad:\\quad d + 1 \\;\\longrightarrow\\; \\textcolor{${colVerm}}{2d + 2}`;
    const mRep = measureTex(repTex, 34);
    const wash2 = ease((tReparam - 0.35) / 0.65);
    if (wash2 > 0.01) {
      g.watercolor([925 - mRep.width * 0.5 - 16, y2 - 32, mRep.width + 32, 64], PAPER_INK.vermilionWash, {
        a: 0.42,
        t: wash2,
        style: 'wash',
        seed: 5531,
        pooling: 0.72,
      });
    }
    g.tex(repTex, 925, y2, 34, 'formula', {
      color: ink,
      a: clamp(tReparam * 2.2),
      write: tReparam,
      ink: 'fountain',
    });

    // Right mini fountain-pen schematic: two parameterizations map to the exact same classifier family H
    const diagX = 1480;
    g.inkBezier([1340, y2 - 22], [1395, y2 - 36], [1425, y2 - 14], [diagX - 24, y2 - 4], colPruss, {
      st: 2.2,
      a: tReparam * 0.88,
      t: tReparam,
      arrow: true,
      seed: 5539,
    });
    g.inkBezier([1340, y2 + 22], [1395, y2 + 36], [1425, y2 + 14], [diagX - 24, y2 + 4], colVerm, {
      st: 2.2,
      a: tReparam * 0.88,
      t: tReparam,
      arrow: true,
      seed: 5543,
    });
    g.watercolor([diagX - 10, y2 - 30, 178, 60], PAPER_INK.goldWash, {
      a: tReparam * 0.55,
      t: tReparam,
      style: 'wash',
      seed: 5557,
      pooling: 0.65,
    });
    g.tex(`\\text{Same } \\textcolor{${colOchre}}{\\mathcal{H}}`, diagX + 78, y2, 28, 'formula', {
      color: ink,
      a: tReparam * 0.96,
      ink: 'fountain',
    });
  }

  g.booktabsRule(220, 1700, 558, ruleInk, {
    a: tReparam * 0.62,
    t: tReparam,
    double: false,
    seed: 5563,
  });

  // --- Band III (y = 682): Vapnik Theorem & Intrinsic VC Complexity ---
  const y3 = 682;
  if (tVap > 0.005) {
    g.watercolor([224, y3 - 44, 8, 88], colEmer, {
      a: tVap * 0.95,
      t: tVap,
      style: 'bar',
      seed: 5569,
      pooling: 0.88,
    });
    safeText(g, 'Vapnik Theorem', 254, y3 - 12, 25, 'anchor', {
      color: colEmer,
      a: tVap * 0.96,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'Intrinsic Complexity', 254, y3 + 18, 20, 'gloss', {
      color: sepia,
      a: tVap * 0.86,
      align: 'left',
    });

    const vcTex = `n = O_{\\gamma,\\delta}\\!\\bigl(\\textcolor{${colEmer}}{\\mathrm{VC}(\\mathcal{H})}\\bigr) \\quad\\text{independent of parameterization}`;
    const mVc = measureTex(vcTex, 33);
    const wash3 = ease((tVap - 0.3) / 0.7);
    if (wash3 > 0.01) {
      g.watercolor([1095 - mVc.width * 0.5 - 18, y3 - 34, mVc.width + 36, 68], PAPER_INK.emeraldWash, {
        a: 0.44,
        t: wash3,
        style: 'wash',
        seed: 5573,
        pooling: 0.78,
      });
      g.watercolor([1095 - mVc.width * 0.5 - 6, y3 + 32, mVc.width + 12, 10], PAPER_INK.goldWash, {
        a: 0.75,
        t: wash3,
        style: 'underline',
        seed: 5581,
        pooling: 0.9,
      });
    }
    g.tex(vcTex, 1095, y3, 33, 'formula', {
      color: ink,
      a: clamp(tVap * 2.2),
      write: tVap,
      ink: 'fountain',
    });
  }

  // Archival source signature bottom-right (y = 824 << 890)
  safeText(g, 'Vapnik; Ma & Ng, CS229 Notes, Ch. 8.3, pp. 131-136', px + pw - 52, py + ph - 22, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s56 · s56_shattering_and_vc_dimension (2118f)
// Left 2x4 Grid: All 2^3 = 8 binary labelings of 3 triangle vertices cleanly shattered by gold lines!
// Top-Right:     3 collinear points (+ - +) fail -> yet 1 shattered triple still proves VC >= 3
// Bottom-Right:  4 points in XOR checkerboard -> no straight line works -> VC(H) = 3!
// ===========================================================================
function shatteringAndVcDimension(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tShat = on(b, 'shatterDef', 44);
  const tVc = on(b, 'vcDef', 46);
  const tTri = on(b, 'tri8', 68);
  const tCol = on(b, 'collinear', 52);
  const tFour = on(b, 'fourFail', 56);

  // Top-left header label
  safeText(g, 'Shattering 8 / 8', 595, 96, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.7, tShat) * 0.96,
    weight: 700,
  });

  // Compact VC definition at top-right (y = 96)
  if (tVc > 0.005) {
    g.tex(
      `\\mathrm{VC}(\\mathcal{H}) = \\max\\{D : 2^{D}\\text{ labelings realized}\\}`,
      1495,
      96,
      25,
      'formula',
      {color: P.lightCyan, a: clamp(tVc * 2.2), write: tVc},
    );
  }

  // --- Left 2x4 Grid of All 8 Triangle Labelings (x: 115..1075, y: 180..790) ---
  const colW = 246;
  const rowH = 305;
  const startX = 225;
  const startY = 325;
  const rad = 92;

  SHATTER_8.forEach((sc, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = startX + col * colW;
    const cy = startY + row * rowH;

    // Gentle staggered reveal across the 8 cases on tri8 cue (already softly visible from shatterDef)
    const cellVis = Math.max(intro * 0.55, tShat * 0.78, ease((tTri * 1.4 - idx * 0.08) / 0.55));
    const lineT = ease((tTri * 1.5 - idx * 0.10) / 0.48);

    // Subtle circular stage halo (zero wireframe boxes!)
    drawRing(g, cx, cy, rad + 10, P.axis, {st: 1.3, a: cellVis * 0.38, glow: 0, main: true});

    // Golden linear separator line cleanly separating the two classes
    if (lineT > 0.01) {
      const [lx0, ly0, lx1, ly1] = sc.line;
      const sx0 = cx + lx0 * rad;
      const sy0 = cy - ly0 * rad;
      const sx1 = cx + lx1 * rad;
      const sy1 = cy - ly1 * rad;
      g.line([sx0, sy0, mix(sx0, sx1, lineT), mix(sy0, sy1, lineT)], P.gold, 3.2, lineT * 0.96, false, true, false, 10);
    }

    // 3 non-collinear triangle vertices (cyan dot = 0, coral cross = 1)
    TRI_PTS.forEach(([vx, vy], vi) => {
      const sx = cx + vx * rad;
      const sy = cy - vy * rad;
      if (sc.labels[vi] === 0) {
        drawGlowDot(g, sx, sy, 8.2, P.cyan, {a: cellVis, glow: 8, main: false});
      } else {
        drawCross(g, sx, sy, 8.8, P.coral, {st: 3.2, a: cellVis, glow: 8, main: false});
      }
    });
  });

  // Subtle vertical separator between 8-grid and right diagnostic column
  g.line([1135, 148, 1135, 830], P.axis, 1.5, Math.max(intro * 0.35, tCol) * 0.45, false, false, true);

  // --- Top-Right: 3 Collinear Points Fail (+ - +), yet VC >= 3 ---
  const colCx = 1495;
  const colCy = 305;
  if (tCol > 0.005) {
    safeText(g, 'Collinear Triple', colCx, 192, 25, 'anchor', {
      color: P.gloss,
      a: tCol * 0.94,
      weight: 700,
    });
    // Subtle collinear baseline
    g.line([colCx - 175, colCy, colCx + 175, colCy], P.axis, 1.4, tCol * 0.45, false, false, true);
    // Dashed failed attempted cut line (coral)
    g.line([colCx - 45, colCy - 72, colCx + 68, colCy + 72], P.coral, 2.6, tCol * 0.85, false, false, true, 6);

    // Alternating labels: cyan, coral, cyan
    drawGlowDot(g, colCx - 125, colCy, 10, P.cyan, {a: tCol, glow: 10, main: true});
    drawCross(g, colCx, colCy, 10.5, P.coral, {st: 3.4, a: tCol, glow: 10, main: true});
    drawGlowDot(g, colCx + 125, colCy, 10, P.cyan, {a: tCol, glow: 10, main: true});

    g.tex(`\\exists\\text{ triple} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\mathrm{VC}(\\mathcal{H}) \\ge 3}`, colCx, 412, 26, 'formula', {
      color: P.white,
      a: tCol * 0.96,
    });
  }

  // --- Bottom-Right: 4 Points in XOR Checkerboard Fail -> VC(H) = 3 ---
  const xorCx = 1495;
  const xorCy = 640;
  if (tFour > 0.005) {
    safeText(g, '4 Points Fail', xorCx, 504, 27, 'anchor', {
      color: P.coral,
      a: tFour * 0.96,
      weight: 700,
    });

    // Dashed attempted line rotating smoothly from angle 0.25 -> 0.95 then settling (zero idle oscillation!)
    const ang = mix(0.22, 0.92, tFour);
    const len = 135;
    g.line(
      [xorCx - Math.cos(ang) * len, xorCy - Math.sin(ang) * len, xorCx + Math.cos(ang) * len, xorCy + Math.sin(ang) * len],
      P.coral,
      2.8,
      tFour * 0.88,
      false,
      false,
      true,
      8,
    );

    // 4 XOR vertices (square)
    const dx = 92;
    const dy = 74;
    drawGlowDot(g, xorCx - dx, xorCy - dy, 10.5, P.cyan, {a: tFour, glow: 10, main: true});
    drawCross(g, xorCx + dx, xorCy - dy, 11.0, P.coral, {st: 3.5, a: tFour, glow: 10, main: true});
    drawCross(g, xorCx - dx, xorCy + dy, 11.0, P.coral, {st: 3.5, a: tFour, glow: 10, main: true});
    drawGlowDot(g, xorCx + dx, xorCy + dy, 10.5, P.cyan, {a: tFour, glow: 10, main: true});

    // Final crisp verdict VC(H) = 3 (y = 805 << 890)
    safeText(g, 'VC(H) = 3', xorCx, 804, 34, 'anchor', {
      color: P.gold,
      a: ease((tFour - 0.35) / 0.65) * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s57 · s57_vapnik_theorem_linear_scaling (2467f)
// Top:   Vapnik uniform convergence theorem hero g.tex
// Left:  Linear sample scaling n = O(VC(H)) vs D = VC(H)
// Right: Double-descent frontier marking Classical Boundary vs Modern Implicit Bias
// ===========================================================================
function vapnikTheoremLinearScaling(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tHero = on(b, 'vapnikHero', 52);
  const tBound = on(b, 'bound', 48);
  const tLin = on(b, 'linearN', 52);
  const tScaleD = on(b, 'scalesD', 46);
  const tBnd = on(b, 'boundary', 56);

  // --- Top Hero Vapnik Theorem Formula (y = 148) ---
  if (Math.max(intro * 0.5, tHero) > 0.005) {
    g.tex(
      `\\varepsilon(\\hat{h}) \\le \\varepsilon(h^{*}) + O\\!\\left(\\sqrt{\\frac{\\textcolor{${P.cyan}}{D}}{n}\\log\\frac{n}{\\textcolor{${P.cyan}}{D}} + \\frac{1}{n}\\log\\frac{1}{\\delta}}\\right)`,
      960,
      146,
      36,
      'formula',
      {color: P.white, a: clamp(Math.max(intro * 0.6, tHero * 2.0)), write: Math.max(tHero, tBound)},
    );
    g.tex(`\\textcolor{${P.cyan}}{D = \\mathrm{VC}(\\mathcal{H})}`, 960, 232, 26, 'formula', {
      a: Math.max(tHero * 0.7, tBound) * 0.96,
    });
  }

  // --- Left Plot: Linear Sample Complexity n = O(VC(H)) (x: 130..885, y: 315..785) ---
  const leftAx = createAxes2D({
    x0: 145,
    x1: 875,
    y0: 765,
    y1: 325,
    xRange: [0, 10],
    yRange: [0, 10],
  });
  const leftA = Math.max(intro * 0.65, tBound, tLin);
  drawAxes2D(g, leftAx, {
    a: leftA * 0.9,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 5, 10],
    gridAlpha: 0.09,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{D = \\mathrm{VC}(\\mathcal{H})}`, 510, 822, 25, 'formula', {a: leftA * 0.95});
  safeText(g, 'Samples n', 112, 298, 22, 'gloss', {color: P.gloss, a: leftA * 0.9, align: 'left'});

  // Shaded feasible generalization cone above n >= C * D
  if (tLin > 0.005) {
    const xEnd = mix(0, 10, tLin);
    const conePts: Point[] = [
      [leftAx.px(0), leftAx.py(0)],
      [leftAx.px(0), leftAx.py(10)],
      [leftAx.px(xEnd), leftAx.py(10)],
      [leftAx.px(xEnd), leftAx.py(0.84 * xEnd)],
    ];
    g.poly(conePts, {fill: P.cyan, a: tLin * 0.9, fillAlpha: 0.14, main: false});
    drawCurve2D(g, leftAx, (d) => 0.84 * d, {
      color: P.cyan,
      st: 4.0,
      a: tLin * 0.98,
      t: tLin,
      glow: 12,
      main: true,
    });
    safeText(g, 'n = O(VC(H))', leftAx.px(5.6), leftAx.py(6.8), 28, 'anchor', {
      color: P.cyan,
      a: tLin * 0.98,
      weight: 700,
    });
  }

  // Secondary scaling note D = d + 1 for linear classifiers
  if (tScaleD > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{D \\approx d + 1 \\;\\Longrightarrow\\; n \\propto d}`, leftAx.px(6.4), leftAx.py(2.4), 26, 'formula', {
      a: tScaleD * 0.96,
    });
  }

  // --- Right Plot: Classical Boundary vs Modern Overparameterized Regime (x: 1030..1805, y: 315..785) ---
  const rightAx = createAxes2D({
    x0: 1045,
    x1: 1795,
    y0: 765,
    y1: 325,
    xRange: [0.1, 2.45],
    yRange: [0, 1.0],
  });
  const rightA = Math.max(intro * 0.42, tScaleD * 0.65, tBnd);
  drawAxes2D(g, rightAx, {
    a: rightA * 0.9,
    xTicks: [0.5, 1.0, 1.5, 2.0],
    yTicks: [],
    xFmt: (v) => (v === 1.0 ? 'd = n' : v.toFixed(1)),
    gridAlpha: 0.08,
    main: true,
  });
  safeText(g, 'Test Risk', 1020, 298, 22, 'gloss', {color: P.gloss, a: rightA * 0.9, align: 'left'});

  const threshX = rightAx.px(1.0);
  // Classical uniform convergence shaded zone (left of d=n)
  g.poly(
    [
      [rightAx.x0, rightAx.y1],
      [threshX, rightAx.y1],
      [threshX, rightAx.y0],
      [rightAx.x0, rightAx.y0],
    ],
    {fill: P.cyan, a: rightA * 0.85, fillAlpha: 0.09, main: false},
  );
  // Modern implicit bias zone (right of d=n)
  if (tBnd > 0.005) {
    g.poly(
      [
        [threshX, rightAx.y1],
        [rightAx.x1, rightAx.y1],
        [rightAx.x1, rightAx.y0],
        [threshX, rightAx.y0],
      ],
      {fill: P.gold, a: tBnd * 0.9, fillAlpha: 0.09, main: false},
    );
  }

  // Interpolation threshold dashed line
  g.line([threshX, rightAx.y0, threshX, rightAx.y1], P.gold, 2.2, rightA * 0.9, false, false, true, 8);

  // Double descent curve (cyan classical left, gold modern right)
  drawCurve2D(g, rightAx, doubleDescentRisk, {
    xMin: 0.1,
    xMax: 1.0,
    color: P.cyan,
    st: 3.6,
    a: rightA * 0.95,
    t: Math.max(0.4, tLin),
    glow: 10,
    main: true,
  });
  if (tBnd > 0.005) {
    drawCurve2D(g, rightAx, doubleDescentRisk, {
      xMin: 1.0,
      xMax: 2.45,
      color: P.gold,
      st: 3.8,
      a: tBnd * 0.98,
      t: tBnd,
      glow: 12,
      main: true,
    });
  }

  safeText(g, 'Classical Boundary', (rightAx.x0 + threshX) * 0.5, 344, 24, 'anchor', {
    color: P.cyan,
    a: rightA * 0.95,
    weight: 700,
  });
  safeText(g, 'Implicit Bias', (threshX + rightAx.x1) * 0.5, 344, 24, 'anchor', {
    color: P.gold,
    a: tBnd * 0.98,
    weight: 700,
  });
}

// ===========================================================================
// s58 · s58_unifying_classical_and_modern (2765f)
// Grand panoramic unified map:
//   Central Double-Descent spine bisected at x = 960 (d = n)
//   Left wing (Classical d < n):  Bias-Variance | Ridge Spectrum | VC Dimension
//   Right wing (Modern d >> n):   Weight Norm | Implicit Bias / Flat Minima | ImageNet-V2 Shift
// ===========================================================================
function unifyingClassicalAndModern(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tUni = on(b, 'unified', 52);
  const tLeft = on(b, 'leftSide', 44);
  const tBV = on(b, 'bvStar', 46);
  const tRidge = on(b, 'ridgeStar', 46);
  const tVC = on(b, 'vcStar', 46);
  const tRight = on(b, 'rightSide', 50);
  const tNorm = on(b, 'normStar', 46);
  const tImp = on(b, 'implicitStar', 46);
  const tV2 = on(b, 'v2Star', 46);

  // Full-stage panoramic double-descent coordinate frame (d/n in [0.1, 2.3], threshold at 1.0 -> x = 960)
  // Solve x0, x1 so px(1.0) = 960: (1.0 - 0.1) / (2.3 - 0.1) = 0.9/2.2 -> let's use xRange [0.0, 2.0] so px(1.0) === 960!
  const ax = createAxes2D({
    x0: 130,
    x1: 1790,
    y0: 785,
    y1: 230,
    xRange: [0.0, 2.0],
    yRange: [0, 1.02],
  });
  const spineA = Math.max(intro * 0.72, tUni);
  const midX = ax.px(1.0); // exactly 960!

  // Soft atmospheric wing washes
  g.poly([[ax.x0, ax.y1 - 40], [midX, ax.y1 - 40], [midX, ax.y0], [ax.x0, ax.y0]], {
    fill: P.cyan,
    a: Math.max(spineA * 0.4, tLeft) * 0.9,
    fillAlpha: 0.06,
    main: false,
  });
  if (tRight > 0.005) {
    g.poly([[midX, ax.y1 - 40], [ax.x1, ax.y1 - 40], [ax.x1, ax.y0], [midX, ax.y0]], {
      fill: P.gold,
      a: tRight * 0.9,
      fillAlpha: 0.06,
      main: false,
    });
  }

  // Panoramic baseline & central golden threshold spine d = n
  g.line([ax.x0, ax.y0, ax.x1 + 16, ax.y0], P.gloss, 2.4, spineA * 0.85, true, true);
  g.line([midX, ax.y0, midX, 145], P.gold, 2.6, spineA * 0.92, false, true, true, 10);
  g.tex(`\\textcolor{${P.gold}}{d = n}`, midX, 114, 28, 'formula', {a: spineA * 0.98});

  // Top wing headers (pure EN, concise)
  safeText(g, 'Classical d < n', 530, 114, 30, 'anchor', {
    color: P.cyan,
    a: Math.max(spineA * 0.55, tLeft) * 0.98,
    weight: 700,
  });
  safeText(g, 'Modern d >> n', 1390, 114, 30, 'anchor', {
    color: P.gold,
    a: Math.max(spineA * 0.3, tRight) * 0.98,
    weight: 700,
  });

  // Grand double-descent spine curve (smoothly sweeps left wing then right wing)
  drawCurve2D(g, ax, (u) => doubleDescentRisk(u), {
    xMin: 0.12,
    xMax: 1.0,
    color: P.cyan,
    st: 4.2,
    a: spineA * 0.96,
    t: Math.max(0.35, tUni),
    glow: 12,
    main: true,
  });
  drawCurve2D(g, ax, (u) => doubleDescentRisk(u), {
    xMin: 1.0,
    xMax: 1.96,
    color: P.gold,
    st: 4.2,
    a: Math.max(spineA * 0.35, tRight) * 0.98,
    t: Math.max(0.35, tRight),
    glow: 12,
    main: true,
  });

  // Helper to paint a luminous constellation star + dashed tether to the spine + micro-emblem
  const paintStar = (
    cx: number,
    cy: number,
    spineU: number,
    color: string,
    title: string,
    a: number,
    drawGlyph: () => void,
  ) => {
    if (a <= 0.005) return;
    const tx = ax.px(spineU);
    const ty = ax.py(doubleDescentRisk(Math.max(0.12, spineU)));
    g.bezier([cx, cy + 46], [cx, mix(cy + 46, ty, 0.55)], [tx, mix(cy + 46, ty, 0.45)], [tx, ty], color, {
      st: 1.8,
      a: a * 0.62,
      t: a,
      dashed: true,
      glow: 4,
      main: false,
    });
    drawGlowDot(g, tx, ty, 6.2, color, {a, glow: 10});
    drawRing(g, cx, cy, 38, color, {st: 2.2, a: a * 0.88, glow: 10, main: true});
    drawGlyph();
    safeText(g, title, cx, cy - 58, 23, 'anchor', {
      color,
      a: a * 0.96,
      weight: 700,
    });
  };

  // --- Left Wing: 3 Classical Stars ---
  // 1) Bias-Variance (tiny U-curve glyph inside ring)
  paintStar(270, 265, 0.46, P.cyan, 'Bias-Variance', tBV, () => {
    const pts: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      const gx = 270 - 22 + 44 * f;
      const gy = 276 - 24 * Math.pow(2 * f - 1, 2);
      pts.push([gx, gy]);
    }
    g.path(pts, P.cyan, 2.8, tBV, false, false, 6);
  });

  // 2) Ridge Spectrum (tiny lifted eigenvalue bars inside ring)
  paintStar(535, 345, 0.72, P.lightCyan, 'Ridge Spectrum', tRidge, () => {
    const hs = [14, 22, 32];
    hs.forEach((h, i) => {
      g.data([535 - 18 + i * 14, 345 + 16 - h, 8, h], P.lightCyan, tRidge * 0.95, 4);
    });
  });

  // 3) VC Dimension (tiny shattered triangle + gold cut inside ring)
  paintStar(775, 255, 0.88, P.green, 'VC Dimension', tVC, () => {
    g.line([755, 260, 795, 248], P.gold, 2.4, tVC, false, false, false, 6);
    g.dot(775, 238, 4.5, P.cyan, tVC);
    g.dot(760, 268, 4.5, P.coral, tVC);
    g.dot(790, 268, 4.5, P.coral, tVC);
  });

  // --- Right Wing: 3 Modern Stars ---
  // 4) Weight Norm (tiny L2 circle norm contour inside ring)
  paintStar(1175, 265, 1.24, P.purple, 'Weight Norm', tNorm, () => {
    drawRing(g, 1175, 265, 18, P.purple, {st: 2.2, a: tNorm, glow: 6});
    g.line([1155, 275, 1195, 248], P.gold, 2.2, tNorm);
  });

  // 5) Implicit Bias / Flat Minima (tiny wide flat loss basin inside ring)
  paintStar(1425, 345, 1.54, P.gold, 'Flat Minima', tImp, () => {
    const pts: Point[] = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const gx = 1425 - 24 + 48 * f;
      const u = 2 * f - 1;
      const gy = 356 - 24 * Math.pow(u, 4);
      pts.push([gx, gy]);
    }
    g.path(pts, P.gold, 2.8, tImp, false, false, 6);
  });

  // 6) ImageNet-V2 Shift (tiny linear rank-preserving diagonal inside ring)
  paintStar(1675, 265, 1.82, P.coral, 'ImageNet-V2', tV2, () => {
    g.line([1657, 282, 1693, 248], P.axis, 1.5, tV2 * 0.7, false, false, true);
    g.line([1657, 288, 1693, 256], P.coral, 2.6, tV2, false, false, false, 6);
    g.dot(1666, 280, 3.2, P.white, tV2);
    g.dot(1676, 271, 3.2, P.white, tV2);
    g.dot(1686, 262, 3.2, P.white, tV2);
  });

  // Bottom axis caption
  g.tex(`\\text{Model Complexity } d / n`, 960, 828, 25, 'formula', {color: P.gloss, a: spineA * 0.9});
}

// ===========================================================================
// s59 · s59_practitioner_diagnostic_playbook (2553f)
// Five-node luminous closed-loop engineering compass (ZERO card frames!):
//   Random Draw S -> Train vs. Dev Gap -> Explicit / Implicit Reg -> k-Fold / Hyperband -> Sacred Test Check
//   Central three minimalist pillars: Diagnose | Regularize | Validate
// ===========================================================================
function practitionerDiagnosticPlaybook(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFlow = on(b, 'workflow', 48);
  const tDraw = on(b, 'draw', 46);
  const tGap = on(b, 'gap', 46);
  const tReg = on(b, 'reg', 48);
  const tSacred = on(b, 'sacred', 48);
  const tVal = on(b, 'val', 48);
  const tHyp = on(b, 'hyperband', 44);

  const baseA = Math.max(intro * 0.65, tFlow);
  const nodeAlphas = [
    Math.max(baseA * 0.45, tDraw),
    Math.max(baseA * 0.45, tGap),
    Math.max(baseA * 0.45, tReg),
    Math.max(baseA * 0.45, tVal),
    Math.max(baseA * 0.45, tSacred),
  ];
  const nodeColors = [P.cyan, P.coral, P.purple, P.green, P.gold] as const;

  // Center luminous pillars (Diagnose / Regularize / Validate)
  const cx = 960;
  const cy = 472;
  drawRing(g, cx, cy, 134, P.axis, {st: 1.5, a: baseA * 0.45, glow: 0, main: false});

  safeText(g, 'Diagnose', cx, cy - 42, 27, 'anchor', {
    color: P.cyan,
    a: Math.max(baseA * 0.35, tGap) * 0.96,
    weight: 700,
  });
  safeText(g, 'Regularize', cx, cy + 2, 27, 'anchor', {
    color: P.purple,
    a: Math.max(baseA * 0.35, tReg) * 0.96,
    weight: 700,
  });
  safeText(g, 'Validate', cx, cy + 46, 27, 'anchor', {
    color: P.green,
    a: Math.max(baseA * 0.35, tVal) * 0.96,
    weight: 700,
  });

  // Soft glowing curved Bezier flow arrows linking the 5 compass nodes clockwise
  for (let i = 0; i < 5; i++) {
    const nA = COMPASS_NODES[i];
    const nB = COMPASS_NODES[(i + 1) % 5];
    const dx = nB.x - nA.x;
    const dy = nB.y - nA.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const rPad = 76;
    const p0: Point = [nA.x + ux * rPad, nA.y + uy * rPad];
    const p1: Point = [nB.x - ux * rPad, nB.y - uy * rPad];
    // Outward curve normal from compass center
    const mx = (p0[0] + p1[0]) * 0.5;
    const my = (p0[1] + p1[1]) * 0.5;
    const ox = mx - cx;
    const oy = my - cy;
    const oLen = Math.hypot(ox, oy) || 1;
    const bulge = 46;
    const c1: Point = [mix(p0[0], mx, 0.7) + (ox / oLen) * bulge, mix(p0[1], my, 0.7) + (oy / oLen) * bulge];
    const c2: Point = [mix(p1[0], mx, 0.7) + (ox / oLen) * bulge, mix(p1[1], my, 0.7) + (oy / oLen) * bulge];
    const flowA = Math.max(baseA * 0.38, Math.min(nodeAlphas[i], nodeAlphas[(i + 1) % 5]));
    g.bezier(p0, c1, c2, p1, nodeColors[i], {
      st: 3.0,
      a: flowA * 0.85,
      t: Math.max(0.3, flowA),
      arrow: true,
      glow: 8,
      main: true,
    });
  }

  // Paint the 5 compass rings, custom geometric glyphs, and crisp EN labels
  COMPASS_NODES.forEach((node, idx) => {
    const a = nodeAlphas[idx];
    const col = nodeColors[idx];
    const r = 56;
    drawFilledDisc(g, node.x, node.y, r, col, {
      line: col,
      st: 3.0,
      a: a * 0.96,
      fillAlpha: 0.14,
      glow: 12,
      main: true,
    });

    // Iconic minimal geometric glyph inside each node ring
    if (idx === 0) {
      // Random Draw S: scattered sample cloud
      const pts: [number, number][] = [[-22, -12], [-6, -20], [16, -14], [-14, 12], [6, 4], [22, 14]];
      for (const [px, py] of pts) {
        drawGlowDot(g, node.x + px, node.y + py, 4.5, P.cyan, {a, glow: 6});
      }
    } else if (idx === 1) {
      // Train vs Dev Gap: dual bars + gap arrow
      g.data([node.x - 24, node.y + 4, 14, 22], P.cyan, a * 0.92, 4);
      g.data([node.x + 10, node.y - 20, 14, 46], P.coral, a * 0.92, 4);
    } else if (idx === 2) {
      // Explicit / Implicit Reg: L2 ball + L1 diamond contour
      drawRing(g, node.x, node.y, 26, P.purple, {st: 2.2, a, glow: 6});
      g.poly(
        [
          [node.x, node.y - 26],
          [node.x + 26, node.y],
          [node.x, node.y + 26],
          [node.x - 26, node.y],
        ],
        {line: P.lightCyan, st: 2.0, a: a * 0.92, fillAlpha: 0},
      );
    } else if (idx === 3) {
      // k-Fold / Hyperband: halving bracket bars
      const ws = [48, 32, 18];
      ws.forEach((w, bi) => {
        g.data([node.x - 24, node.y - 22 + bi * 18, w, 10], bi === 2 ? P.gold : P.green, a * 0.95, 5);
      });
      if (tHyp > 0.05) {
        drawRing(g, node.x, node.y, r + 10, P.gold, {st: 2.0, a: tHyp * 0.85, glow: 10});
      }
    } else if (idx === 4) {
      // Sacred Test Check: diamond seal
      g.poly(
        [
          [node.x, node.y - 26],
          [node.x + 24, node.y],
          [node.x, node.y + 26],
          [node.x - 24, node.y],
        ],
        {fill: P.gold, line: P.gold, st: 2.6, a: a * 0.95, fillAlpha: 0.28, glow: 10},
      );
      drawGlowDot(g, node.x, node.y, 5.5, P.white, {a, glow: 8});
    }

    // Label placement outside the compass perimeter with generous clearance
    if (idx === 0) {
      safeText(g, node.label, node.x, node.y - 84, 26, 'anchor', {color: col, a: a * 0.98, weight: 700});
    } else if (idx === 1) {
      safeText(g, node.label, node.x + 76, node.y, 25, 'anchor', {color: col, a: a * 0.98, align: 'left', weight: 700});
    } else if (idx === 2) {
      safeText(g, node.label, node.x + 74, node.y + 18, 25, 'anchor', {color: col, a: a * 0.98, align: 'left', weight: 700});
    } else if (idx === 3) {
      safeText(g, node.label, node.x - 74, node.y + 18, 25, 'anchor', {color: col, a: a * 0.98, align: 'right', weight: 700});
    } else {
      safeText(g, node.label, node.x - 76, node.y, 25, 'anchor', {color: col, a: a * 0.98, align: 'right', weight: 700});
    }
  });
}

// ===========================================================================
// s60 · s60_closing_and_horizon (2541f + 90f serene closing hold)
// Luminous Generalization core surrounded by 4 miniature lecture constellations
// (Quadratic + Bias-Variance, Ridge Spectrum, Double Descent, VC Shattering),
// opening onto a serene 3D perspective starlight horizon into the next chapters of CS229.
// Settles completely by f = 2496 -> 0 shimmer across final hold window!
// ===========================================================================
function closingAndHorizon(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tCore = on(b, 'question', 48);
  const tQuad = on(b, 'quad', 50);
  const tRidge = on(b, 'ridge', 50);
  const tDD = on(b, 'dd', 50);
  const tVC = on(b, 'vc', 50);
  const tPart = on(b, 'parting', 56);
  const tHoriz = on(b, 'horizon', 64);
  const tCs229 = on(b, 'cs229', 36); // completes at 2460 + 36 = 2496 < 2541!

  // Deterministic quiet starfield above the horizon
  const starA = Math.max(intro * 0.4, tPart);
  for (const [sx, sy, sr] of HORIZON_STARS) {
    g.dot(sx, sy, sr, P.lightCyan, starA * 0.55, false, 4);
  }

  // --- 3D Perspective Starlight Horizon Grid via cinema3d.ts (rises gently on 'horizon' cue) ---
  if (tHoriz > 0.005) {
    const cam3d = makeCam3D({
      yaw: 0,
      pitch: 0.22,
      fov: 1.0,
      dist: 6.0,
      cx: 960,
      cy: 565,
      scale: 880,
      target: [0, 2.5, 0],
    });
    drawGrid3D(g, cam3d, {
      xRange: [-3.6, 3.6],
      yRange: [0.4, 8.2],
      z: -0.60,
      stepX: 0.72,
      stepY: 0.78,
      color: P.blue,
      borderColor: P.cyan,
      a: tHoriz * 0.34,
      borderAlpha: tHoriz * 0.55,
      st: 1.15,
      main: true,
    });

    // Luminous 3D golden horizon highway arc extending forward into the next chapters
    const roadPts: Vec3[] = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      roadPts.push([0, mix(0.4, 8.2, f), -0.59]);
    }
    drawCurve3D(g, cam3d, roadPts, P.gold, {
      st: 2.6,
      a: tHoriz * 0.78,
      dashed: true,
      glow: 10,
      main: false,
    });

    // Crisp horizontal vanishing horizon beam
    g.line([140, 516, 1780, 516], P.gold, 1.8, tHoriz * 0.65, false, false, true, 8);
  }

  // --- Central Luminous Generalization Core ---
  const coreX = 960;
  const coreY = mix(415, 312, tHoriz);
  const coreA = Math.max(intro * 0.85, tCore);

  drawFilledDisc(g, coreX, coreY, 132, P.cyan, {
    line: P.lightCyan,
    st: 1.8,
    a: coreA * 0.58,
    fillAlpha: 0.08,
    glow: 14,
    main: true,
  });
  drawRing(g, coreX, coreY, 168, P.gold, {st: 1.5, a: coreA * 0.42, glow: 8, main: false});
  safeText(g, 'Generalization', coreX, coreY - 6, 36, 'anchor', {
    color: P.white,
    a: coreA * 0.98,
    weight: 700,
  });

  // --- Four Miniature Lecture Constellations Orbiting the Core ---
  const orbitShiftY = mix(0, -78, tHoriz);
  const drawConstellation = (
    cx: number,
    cy: number,
    color: string,
    title: string,
    a: number,
    drawMini: (x: number, y: number) => void,
  ) => {
    if (a <= 0.005) return;
    // Soft Bezier ray into central core
    const dx = coreX - cx;
    const dy = coreY - cy;
    const d = Math.hypot(dx, dy) || 1;
    g.bezier(
      [cx + (dx / d) * 72, cy + (dy / d) * 72],
      [mix(cx, coreX, 0.45), mix(cy, coreY, 0.35)],
      [mix(cx, coreX, 0.65), mix(cy, coreY, 0.65)],
      [coreX - (dx / d) * 144, coreY - (dy / d) * 144],
      color,
      {st: 1.8, a: a * Math.max(0.42, tPart * 0.78), t: a, dashed: true, glow: 6, main: false},
    );
    drawFilledDisc(g, cx, cy, 62, color, {
      line: color,
      st: 2.4,
      a: a * 0.94,
      fillAlpha: 0.12,
      glow: 10,
      main: true,
    });
    drawMini(cx, cy);
    safeText(g, title, cx, cy + 84, 22, 'anchor', {
      color,
      a: a * 0.94,
      weight: 700,
    });
  };

  // 1) Top-Left: Quadratic & Bias-Variance Decomposition
  drawConstellation(355, 225 + orbitShiftY, P.cyan, 'Bias-Variance', tQuad, (x, y) => {
    const pts: Point[] = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      pts.push([x - 36 + 72 * f, y + 20 - 40 * Math.pow(2 * f - 1, 2) + 8]);
    }
    g.path(pts, P.cyan, 2.8, tQuad, false, false, 6);
    g.dot(x - 22, y + 6, 3.8, P.gold, tQuad);
    g.dot(x + 2, y + 22, 3.8, P.gold, tQuad);
    g.dot(x + 24, y + 2, 3.8, P.gold, tQuad);
  });

  // 2) Lower-Left: Ridge Eigenvalue Spectrum & Bayesian Prior
  drawConstellation(275, 485 + orbitShiftY, P.purple, 'Ridge Spectrum', tRidge, (x, y) => {
    const hs = [18, 28, 40, 26];
    hs.forEach((h, i) => {
      g.data([x - 30 + i * 16, y + 24 - h, 10, h], P.purple, tRidge * 0.92, 4);
    });
    g.line([x - 34, y + 10, x + 34, y + 10], P.gold, 2.0, tRidge * 0.85, false, false, true);
  });

  // 3) Top-Right: Double Descent & ImageNet-V2
  drawConstellation(1565, 225 + orbitShiftY, P.gold, 'Double Descent', tDD, (x, y) => {
    const pts: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = mix(0.12, 2.2, i / 24);
      pts.push([x - 38 + (76 * i) / 24, y + 24 - doubleDescentRisk(u) * 48]);
    }
    g.path(pts, P.gold, 2.8, tDD, false, false, 8);
  });

  // 4) Lower-Right: VC Shattering Geometry
  drawConstellation(1645, 485 + orbitShiftY, P.green, 'VC Shattering', tVC, (x, y) => {
    g.line([x - 34, y + 6, x + 34, y - 10], P.gold, 2.6, tVC, false, false, false, 6);
    drawGlowDot(g, x, y - 24, 5.2, P.cyan, {a: tVC, glow: 6});
    drawCross(g, x - 22, y + 20, 5.5, P.coral, {st: 2.4, a: tVC, glow: 6});
    drawCross(g, x + 22, y + 20, 5.5, P.coral, {st: 2.4, a: tVC, glow: 6});
  });

  // Serene closing CS229 horizon emblem (y = 824 << 890)
  if (tCs229 > 0.005 || tHoriz > 0.35) {
    const cA = Math.max(ease((tHoriz - 0.35) / 0.65) * 0.72, tCs229);
    safeText(g, 'CS229', 960, 818, 34, 'anchor', {
      color: P.gold,
      a: cA * 0.96,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Act 6 Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  s51_from_intuition_to_guarantees: fromIntuitionToGuarantees,
  s52_two_lemmas_hoeffding_union: twoLemmasHoeffdingUnion,
  s53_finite_hypothesis_uniform_convergence: finiteHypothesisUniformConvergence,
  s54_erm_excess_risk_triangle: ermExcessRiskTriangle,
  s55_vc_uniform_convergence_plate: vcUniformConvergencePlate,
  s56_shattering_and_vc_dimension: shatteringAndVcDimension,
  s57_vapnik_theorem_linear_scaling: vapnikTheoremLinearScaling,
  s58_unifying_classical_and_modern: unifyingClassicalAndModern,
  s59_practitioner_diagnostic_playbook: practitionerDiagnosticPlaybook,
  s60_closing_and_horizon: closingAndHorizon,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
