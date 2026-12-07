// Stanford CS229 L03 · Act 1 (Locally Weighted Regression & Nonparametric Modeling)
// True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4.md):
// - 0 Han characters on canvas (100% pure English + LaTeX math)
// - 0 PPT headers, 0 bottom banners, 0 bilingualAnchor(), 0 g.glass() cards
// - 0-jitter locked 2D camera (zero breatheCam(), zero idle Math.sin oscillations; maxDelta=0 on settled windows)
// - Museum-grade 300gsm archival cotton-paper plate on Scene #03 (Ma & Ng, CS229 Notes §1.4)
import {
  drawAxes3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  EXTRAP_DATA,
  HOUSING_NONLINEAR,
  KD_CELLS,
  KD_POINTS,
  KD_QUERY,
  KD_RADIUS,
  KD_SPLITS,
  NOTES_P19_POINTS,
  S04_SCATTER,
  TAU_NOISY_DATA,
  WAVE_DATA,
  WAVE_GLOBAL_OLS,
  WAVE_LWR_ENVELOPE,
  WAVE_LWR_LARGE_TAU,
  WAVE_LWR_OPT_TAU,
  WAVE_LWR_SMALL_TAU,
  housingLinear,
  housingQuad,
  housingSqrt,
  lwrWeight,
  p19Deg1,
  p19Deg2,
  p19Deg5,
  solveLWR1D,
  type Pt2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometry Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

/** Draw a precomputed 2D polyline curve smoothly clipped to axes & revealed left-to-right by t in [0,1]. */
function drawSamples2D(
  g: Stage,
  ax: Axes2D,
  samples: readonly Pt2[],
  {
    color = P.cyan,
    st = 3.4,
    a = 1,
    t = 1,
    glow = 10,
    dashed = false,
    main = true,
  }: {
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.004 || samples.length < 2) return;
  const maxIdx = u * (samples.length - 1);
  const full = Math.floor(maxIdx);
  const frac = maxIdx - full;
  const pts: Point[] = [];
  const push = (xv: number, yv: number) => {
    const sy = ax.py(yv);
    if (sy >= ax.y1 - 14 && sy <= ax.y0 + 14) {
      pts.push([ax.px(xv), Math.max(48, Math.min(866, sy))]);
    }
  };
  for (let i = 0; i <= full && i < samples.length; i++) {
    push(samples[i][0], samples[i][1]);
  }
  if (frac > 0.001 && full + 1 < samples.length) {
    const [x0, y0] = samples[full];
    const [x1, y1] = samples[full + 1];
    push(mix(x0, x1, frac), mix(y0, y1, frac));
  }
  if (pts.length >= 2) {
    g.path(pts, color, st, a, main, dashed, glow);
  }
}

/** Draw a filled + outlined Gaussian bell curve over a 2D plot centered at xq with bandwidth tau. */
function drawGaussianBell2D(
  g: Stage,
  ax: Axes2D,
  xq: number,
  tau: number,
  heightInDataY: number,
  {
    color = P.gold,
    fill2 = P.orange,
    a = 1,
    fillAlpha = 0.22,
    st = 3.0,
    glow = 10,
    baseY = ax.yRange[0],
    steps = 96,
    main = false,
  }: {
    color?: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    baseY?: number;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const [xMin, xMax] = ax.xRange;
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = mix(xMin, xMax, i / steps);
    const w = lwrWeight(x, xq, tau);
    const y = baseY + w * heightInDataY;
    curvePts.push([ax.px(x), Math.max(48, Math.min(866, ax.py(y)))]);
  }
  const polyPts: Point[] = [
    [ax.px(xMin), ax.py(baseY)],
    ...curvePts,
    [ax.px(xMax), ax.py(baseY)],
  ];
  g.poly(polyPts, {fill: color, fill2, a, fillAlpha, main});
  g.path(curvePts, color, st, a * 0.96, main, false, glow);
}

/** Draw a local linear tangent segment centered around xq within [xMin, xMax] clipped to axes. */
function drawLocalTangent2D(
  g: Stage,
  ax: Axes2D,
  xq: number,
  intercept: number,
  slope: number,
  halfSpan: number,
  {
    color = P.green,
    st = 3.8,
    a = 1,
    t = 1,
    glow = 12,
    main = true,
  }: {
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  const xL = Math.max(ax.xRange[0] + 0.15, xq - halfSpan * u);
  const xR = Math.min(ax.xRange[1] - 0.15, xq + halfSpan * u);
  const clampY = (y: number) => Math.max(ax.yRange[0] + 0.08, Math.min(ax.yRange[1] - 0.08, y));
  const yL = clampY(intercept + slope * xL);
  const yR = clampY(intercept + slope * xR);
  g.line([ax.px(xL), ax.py(yL), ax.px(xR), ax.py(yR)], color, st, a, false, main, false, glow);
}

/** Archival fountain-pen ink axes on 300gsm cotton rag (PAPER_INK palette, zero glow). */
function drawCottonPaperAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    t = 1,
    xTicks = [0, 2, 4, 6] as readonly number[],
    yTicks = [0, 1, 2, 3, 4] as readonly number[],
    seedBase = 100,
  }: {
    a?: number;
    t?: number;
    xTicks?: readonly number[];
    yTicks?: readonly number[];
    seedBase?: number;
  } = {},
): void {
  if (a <= 0.005 || t <= 0.005) return;
  // Subtle archival ruled graph hairlines
  for (let i = 0; i < xTicks.length; i++) {
    const xt = xTicks[i];
    if (xt <= ax.xRange[0]) continue;
    const sx = ax.px(xt);
    g.inkLine([sx, ax.y0, sx, ax.y1], PAPER_INK.faintRule, {
      st: 0.9,
      a: a * 0.3,
      t,
      seed: seedBase + i * 7,
      wobble: 0.25,
      wetTip: false,
    });
  }
  for (let i = 0; i < yTicks.length; i++) {
    const yt = yTicks[i];
    if (yt <= ax.yRange[0]) continue;
    const sy = ax.py(yt);
    g.inkLine([ax.x0, sy, ax.x1, sy], PAPER_INK.faintRule, {
      st: 0.9,
      a: a * 0.3,
      t,
      seed: seedBase + 40 + i * 7,
      wobble: 0.25,
      wetTip: false,
    });
  }
  // Primary carbon-ink hand-ruled axes
  g.inkLine([ax.x0, ax.y0, ax.x1 + 12, ax.y0], PAPER_INK.carbon, {
    st: 2.1,
    a: a * 0.9,
    t,
    arrow: true,
    seed: seedBase + 81,
    wobble: 0.4,
    wetTip: true,
    main: true,
  });
  g.inkLine([ax.x0, ax.y0, ax.x0, ax.y1 - 12], PAPER_INK.carbon, {
    st: 2.1,
    a: a * 0.9,
    t,
    arrow: true,
    seed: seedBase + 82,
    wobble: 0.4,
    wetTip: true,
    main: true,
  });
  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.inkLine([sx, ax.y0 - 4, sx, ax.y0 + 4], PAPER_INK.carbon, {
      st: 1.5,
      a: a * 0.8,
      t,
      seed: seedBase + 100 + xt * 3,
      wobble: 0.2,
      wetTip: false,
    });
    g.text(String(xt), sx, ax.y0 + 23, 20, 'number', {color: PAPER_INK.sepia, a: a * 0.92 * t});
  }
  for (const yt of yTicks) {
    const sy = ax.py(yt);
    g.inkLine([ax.x0 - 4, sy, ax.x0 + 4, sy], PAPER_INK.carbon, {
      st: 1.5,
      a: a * 0.8,
      t,
      seed: seedBase + 130 + yt * 3,
      wobble: 0.2,
      wetTip: false,
    });
    g.text(String(yt), ax.x0 - 15, sy, 20, 'number', {
      color: PAPER_INK.sepia,
      a: a * 0.92 * t,
      align: 'right',
    });
  }
}

/** Crisp archival hand-inked cross marker for cotton paper plots. */
function drawInkCross(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
  seed: number,
): void {
  if (a <= 0.005) return;
  const d = r * 0.76;
  g.inkLine([x - d, y - d, x + d, y + d], color, {
    st: 2.4,
    a,
    seed,
    wobble: 0.35,
    wetTip: false,
  });
  g.inkLine([x + d, y - d, x - d, y + d], color, {
    st: 2.4,
    a,
    seed: seed + 17,
    wobble: 0.35,
    wetTip: false,
  });
}

// ===========================================================================
// s01 · l03_01_lecture_roadmap (2360f)
// Four luminous geometric silhouettes linked by flowing bezier streams on pure black velvet:
// 1. Sliding Bell LWR -> 2. Vertical Gaussian Noise -> 3. Sigmoid S-Curve -> 4. Newton Tangent Ray
// ===========================================================================
function lectureRoadmap(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tPrev = on(b, 'prevLinReg', 44);
  const tFocus = on(b, 'focus', 44);
  const tLwr = on(b, 'lwr', 48);
  const tLwrGlide = on(b, 'lwr', 180);
  const tProb = on(b, 'prob', 48);
  const tLog = on(b, 'logreg', 48);
  const tNewt = on(b, 'newton', 48);

  const nodes: readonly [cx: number, cy: number][] = [
    [275, 485],
    [732, 415],
    [1188, 485],
    [1645, 415],
  ];

  // Subtle flowing causal stream connecting the four geometric silhouettes
  const streamAlphas = [
    Math.max(intro * 0.22, tProb * 0.92),
    Math.max(intro * 0.22, tLog * 0.92),
    Math.max(intro * 0.22, tNewt * 0.92),
  ];
  const streamCols = [P.gold, P.purple, P.cyan];
  for (let i = 0; i < 3; i++) {
    const [x0, y0] = nodes[i];
    const [x1, y1] = nodes[i + 1];
    const p0: Point = [x0 + 150, y0];
    const p1: Point = [x1 - 150, y1];
    const mx = (p0[0] + p1[0]) * 0.5;
    const prog =
      i === 0
        ? Math.max(tFocus * 0.35, tProb)
        : i === 1
          ? Math.max(tFocus * 0.35, tLog)
          : Math.max(tFocus * 0.35, tNewt);
    g.bezier(p0, [mx, y0], [mx, y1], p1, streamCols[i], {
      st: 2.8,
      a: streamAlphas[i] * 0.82,
      t: clamp(prog),
      arrow: prog > 0.75,
      glow: 10,
      main: true,
    });
  }

  // Subtle baseline horizon echoing L02 Linear Regression continuity
  const baseHalf = mix(0, 775, Math.max(intro * 0.5, tPrev));
  g.line([960 - baseHalf, 770, 960 + baseHalf, 770], P.axis, 1.4, Math.max(intro * 0.32, tPrev * 0.58), false, true);

  // --- Silhouette 1 (x=275, y=485): Locally Weighted Regression (Sliding Bell + Local Tangent) ---
  {
    const [cx, cy] = nodes[0];
    const a1 = Math.max(intro * 0.34, tPrev * 0.48, tLwr);
    const ax1 = createAxes2D({
      x0: cx - 138,
      y0: cy + 100,
      x1: cx + 138,
      y1: cy - 100,
      xRange: [0, 10],
      yRange: [0.5, 5.2],
    });
    g.line([ax1.x0, ax1.y0, ax1.x1 + 10, ax1.y0], P.gloss, 1.9, a1 * 0.76, true, true);
    g.line([ax1.x0, ax1.y0, ax1.x0, ax1.y1 - 10], P.gloss, 1.9, a1 * 0.76, true, true);
    // Faint previous global straight line from L02, dimming as LWR illuminates
    const linA = tPrev * (1 - tLwr * 0.74) * 0.68;
    drawCurve2D(g, ax1, x => WAVE_GLOBAL_OLS.intercept + WAVE_GLOBAL_OLS.slope * x, {
      color: P.blue,
      st: 2.2,
      a: linA,
      dashed: true,
      glow: 0,
      main: false,
    });
    // Deterministic single smooth glide (settles rock-steady for 0-shimmer!)
    const xq = mix(3.1, 6.2, tLwrGlide);
    drawGaussianBell2D(g, ax1, xq, 1.25, 2.35, {
      color: P.gold,
      fill2: P.orange,
      a: a1 * 0.86,
      fillAlpha: 0.22,
      st: 2.5,
      glow: 8,
    });
    drawSamples2D(g, ax1, WAVE_LWR_ENVELOPE, {
      color: P.cyan,
      st: 3.3,
      a: a1 * 0.96,
      t: Math.max(0.32, tLwr),
      glow: 10,
      main: true,
    });
    const fit = solveLWR1D(WAVE_DATA, xq, 1.1);
    drawLocalTangent2D(g, ax1, xq, fit.intercept, fit.slope, 1.75, {
      color: P.green,
      st: 3.2,
      a: tLwr * 0.96,
      glow: 10,
    });
    drawGlowDot(g, ax1.px(xq), ax1.py(fit.yHat), 5.6, P.gold, {a: tLwr, glow: 12});

    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = e^{-\\frac{(x^{(i)}-x)^2}{2\\tau^2}}`, cx, cy - 162, 29, 'formula', {
      a: clamp(tLwr * 1.4),
      write: tLwr,
      glow: 6,
    });
    safeText(g, 'Locally Weighted', cx, cy + 152, 23, 'anchor', {color: P.gold, a: a1, weight: 700});
  }

  // --- Silhouette 2 (x=732, y=415): Probabilistic View (Vertical Gaussian Bell Peaks along Line) ---
  {
    const [cx, cy] = nodes[1];
    const a2 = Math.max(intro * 0.28, tFocus * 0.45, tProb);
    const ax2 = createAxes2D({
      x0: cx - 138,
      y0: cy + 100,
      x1: cx + 138,
      y1: cy - 100,
      xRange: [0, 6],
      yRange: [0, 5],
    });
    g.line([ax2.x0, ax2.y0, ax2.x1 + 10, ax2.y0], P.gloss, 1.9, a2 * 0.76, true, true);
    g.line([ax2.x0, ax2.y0, ax2.x0, ax2.y1 - 10], P.gloss, 1.9, a2 * 0.76, true, true);
    drawCurve2D(g, ax2, x => 0.8 + 0.56 * x, {
      color: P.cyan,
      st: 3.1,
      a: a2 * 0.94,
      t: Math.max(0.3, tProb),
      glow: 8,
      main: true,
    });
    for (const bx of [1.4, 3.0, 4.6]) {
      const meanY = 0.8 + 0.56 * bx;
      const sx0 = ax2.px(bx);
      const lobePts: Point[] = [];
      for (let k = -24; k <= 24; k++) {
        const dy = (k / 24) * 1.35;
        const pdf = Math.exp(-(dy * dy) / 0.38);
        lobePts.push([sx0 + pdf * 46, ax2.py(meanY + dy)]);
      }
      g.poly([[sx0, ax2.py(meanY - 1.35)], ...lobePts, [sx0, ax2.py(meanY + 1.35)]], {
        fill: P.purple,
        fill2: P.magenta,
        a: a2 * 0.88,
        fillAlpha: 0.28,
        main: true,
      });
      g.path(lobePts, P.purple, 2.5, a2 * 0.96, true, false, 8);
      drawGlowDot(g, sx0, ax2.py(meanY), 4.4, P.white, {a: a2 * 0.92, glow: 6});
    }

    g.tex(`\\textcolor{${P.purple}}{p}(y\\mid x;\\theta) = \\mathcal{N}(\\theta^T x, \\sigma^2)`, cx, cy - 162, 27, 'formula', {
      a: clamp(tProb * 1.4),
      write: tProb,
      glow: 6,
    });
    safeText(g, 'Probabilistic View', cx, cy + 152, 23, 'anchor', {color: P.purple, a: a2, weight: 700});
  }

  // --- Silhouette 3 (x=1188, y=485): Logistic Regression (Sigmoid S-Curve) ---
  {
    const [cx, cy] = nodes[2];
    const a3 = Math.max(intro * 0.28, tFocus * 0.45, tLog);
    const ax3 = createAxes2D({
      x0: cx - 138,
      y0: cy + 100,
      x1: cx + 138,
      y1: cy - 100,
      xRange: [-5, 5],
      yRange: [-0.15, 1.15],
    });
    g.line([ax3.x0, ax3.py(0), ax3.x1 + 10, ax3.py(0)], P.gloss, 1.7, a3 * 0.76, true, true);
    g.line([ax3.px(0), ax3.y0, ax3.px(0), ax3.y1 - 8], P.gloss, 1.7, a3 * 0.76, true, true);
    g.line([ax3.x0, ax3.py(1), ax3.x1, ax3.py(1)], P.axis, 1.2, a3 * 0.46, false, false, true);
    g.line([ax3.x0, ax3.py(0.5), ax3.x1, ax3.py(0.5)], P.gold, 1.4, a3 * 0.54, false, false, true);
    drawCurve2D(g, ax3, z => 1 / (1 + Math.exp(-z)), {
      color: P.cyan,
      st: 3.5,
      a: a3 * 0.96,
      t: Math.max(0.3, tLog),
      glow: 12,
      main: true,
    });
    for (const px of [1.6, 2.7, 3.8]) drawRing(g, ax3.px(px), ax3.py(1), 6.2, P.green, {st: 2.5, a: a3 * 0.92, glow: 6});
    for (const nx of [-3.8, -2.6, -1.5]) drawCross(g, ax3.px(nx), ax3.py(0), 6.8, P.coral, {st: 2.5, a: a3 * 0.92, glow: 6});

    g.tex(`g(z) = \\frac{1}{1 + e^{-\\textcolor{${P.cyan}}{z}}}`, cx, cy - 162, 30, 'formula', {
      a: clamp(tLog * 1.4),
      write: tLog,
      glow: 6,
    });
    safeText(g, 'Logistic Regression', cx, cy + 152, 23, 'anchor', {color: P.cyan, a: a3, weight: 700});
  }

  // --- Silhouette 4 (x=1645, y=415): Newton's Method (Gold Tangent Shooting to Root) ---
  {
    const [cx, cy] = nodes[3];
    const a4 = Math.max(intro * 0.28, tFocus * 0.45, tNewt);
    const ax4 = createAxes2D({
      x0: cx - 138,
      y0: cy + 100,
      x1: cx + 138,
      y1: cy - 100,
      xRange: [0.5, 5.0],
      yRange: [-1.2, 6.2],
    });
    g.line([ax4.x0, ax4.py(0), ax4.x1 + 10, ax4.py(0)], P.gloss, 1.9, a4 * 0.78, true, true);
    g.line([ax4.x0, ax4.y0, ax4.x0, ax4.y1 - 8], P.gloss, 1.9, a4 * 0.76, true, true);
    const nf = (x: number) => 0.34 * (x - 1.3) * (x - 1.3) + 0.42 * (x - 1.3);
    drawCurve2D(g, ax4, nf, {color: P.lightCyan, st: 3.2, a: a4 * 0.94, glow: 8, main: true});
    const x0 = 4.3;
    const y0 = nf(x0);
    const df0 = 0.68 * (x0 - 1.3) + 0.42;
    const x1 = x0 - y0 / df0;
    g.line([ax4.px(x0), ax4.py(y0), ax4.px(x1), ax4.py(0)], P.gold, 2.9, a4 * 0.96, true, true, false, 12);
    g.line([ax4.px(x0), ax4.py(0), ax4.px(x0), ax4.py(y0)], P.axis, 1.4, a4 * 0.65, false, false, true);
    drawGlowDot(g, ax4.px(x0), ax4.py(y0), 5.2, P.gold, {a: a4, glow: 10});
    drawGlowDot(g, ax4.px(1.3), ax4.py(0), 6.4, P.green, {a: a4, glow: 12});

    g.tex(`\\theta := \\theta - \\textcolor{${P.gold}}{H^{-1}}\\nabla\\ell`, cx, cy - 162, 29, 'formula', {
      a: clamp(tNewt * 1.4),
      write: tNewt,
      glow: 6,
    });
    safeText(g, "Newton's Method", cx, cy + 152, 23, 'anchor', {color: P.gold, a: a4, weight: 700});
  }
}

// ===========================================================================
// s02 · l03_02_nonlinear_feature_dilemma (2485f)
// Left: Nonlinear housing scatter -> straight line underfit -> quadratic bends down -> sqrt(x) curve
// Right: Strictly phase-swapped notation, vector x^(i) in R^(n+1), J(theta), and candidate hypotheses
// ===========================================================================
const S02_AX = createAxes2D({
  x0: 140,
  y0: 778,
  x1: 1054,
  y1: 158,
  xRange: [0.2, 5.5],
  yRange: [0.5, 6.2],
});

function nonlinearFeatureDilemma(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tXY = on(b, 'sampleXY', 40);
  const tVec = on(b, 'vecN1', 42);
  const tDummy = on(b, 'dummyX0', 42);
  const tLin = on(b, 'focus', 48);
  const tCost = on(b, 'costJ', 46);
  const tCurved = on(b, 'curvedData', 48);
  const tQuad = on(b, 'quadBend', 52);
  const tDrop = on(b, 'quadDrop', 44);
  const tSqrt = on(b, 'sqrtFix', 52);

  // ---------------- LEFT STAGE: Curved Housing Scatter ----------------
  drawAxes2D(g, S02_AX, {
    a: intro * 0.94,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5, 6],
    xFmt: v => `${v}k`,
    yFmt: v => `$${v * 100}k`,
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}\\;\\text{(ft}^2\\text{)}`, S02_AX.x1 - 12, S02_AX.y0 + 54, 23, 'formula', {
    a: intro * 0.88,
    align: 'right',
  });
  g.tex(`\\textcolor{${P.green}}{y}`, S02_AX.x0 - 44, S02_AX.y1 - 8, 26, 'formula', {a: intro * 0.88});

  // Scatter points appear smoothly
  HOUSING_NONLINEAR.forEach(([x, y], i) => {
    const d = (i / HOUSING_NONLINEAR.length) * 0.45;
    const pa = ease((Math.max(intro * 0.55, tXY) - d * 0.7) / 0.45);
    if (pa <= 0.01) return;
    drawGlowDot(g, S02_AX.px(x), S02_AX.py(y), 5.8, P.lightCyan, {a: pa * 0.94, glow: 8, main: true});
  });

  // 1) Straight line fit (cyan) + coral residuals highlighting underfit when curvedData hits
  const linFadeOut = 1 - tQuad * 0.78;
  const linAlpha = tLin * linFadeOut;
  drawCurve2D(g, S02_AX, housingLinear, {
    color: P.cyan,
    st: 3.5,
    a: linAlpha * 0.95,
    t: tLin,
    glow: 10,
    xMin: 0.4,
    xMax: 5.3,
    main: true,
  });
  const residA = tCurved * (1 - tQuad);
  if (residA > 0.01) {
    for (const [x, y] of HOUSING_NONLINEAR) {
      const yh = housingLinear(x);
      g.line([S02_AX.px(x), S02_AX.py(y), S02_AX.px(x), S02_AX.py(yh)], P.coral, 2.3, residA * 0.84, false, false, true);
    }
  }

  // 2) Quadratic parabola (coral) bending downward absurdly at large x
  const quadAlpha = tQuad * (1 - tSqrt * 0.68);
  drawCurve2D(g, S02_AX, housingQuad, {
    color: P.coral,
    st: 3.7,
    a: quadAlpha * 0.96,
    t: tQuad,
    glow: 12,
    xMin: 0.4,
    xMax: 5.35,
    main: true,
  });
  const dropHighlightA = tDrop * (1 - tSqrt);
  if (dropHighlightA > 0.01) {
    const bx = S02_AX.px(4.95);
    const by = S02_AX.py(housingQuad(4.95));
    drawRing(g, bx, by, 28, P.coral, {st: 2.7, a: dropHighlightA * 0.92, glow: 12});
    g.line(
      [S02_AX.px(4.2), S02_AX.py(housingQuad(4.2)) - 22, bx + 18, by - 14],
      P.coral,
      2.8,
      dropHighlightA * 0.92,
      true,
      false,
      false,
      10,
    );
    safeText(g, 'Downward Bend', bx - 10, by - 54, 22, 'anchor', {color: P.coral, a: dropHighlightA, weight: 700});
  }

  // 3) Sqrt(x) monotonic curve (emerald green)
  drawCurve2D(g, S02_AX, housingSqrt, {
    color: P.green,
    st: 3.9,
    a: tSqrt * 0.98,
    t: tSqrt,
    glow: 12,
    xMin: 0.4,
    xMax: 5.35,
    main: true,
  });

  // ---------------- RIGHT STAGE: Strictly Phase-Swapped Notation & Hypotheses ----------------
  const rx = 1472;
  const [p1Out, p234In] = phaseSwap(tCurved);
  const [p2Out, p34In] = phaseSwap(tQuad);
  const [p3Out, p4In] = phaseSwap(tSqrt);

  const ph1A = intro * p1Out;
  const ph2A = p234In * p2Out;
  const ph3A = p34In * p3Out;
  const ph4A = p4In;

  // Phase 1: Notation recap
  if (ph1A > 0.01) {
    g.tex(`(\\textcolor{${P.cyan}}{x^{(i)}},\\; \\textcolor{${P.green}}{y^{(i)}})`, rx, 198, 35, 'formula', {
      a: ph1A * Math.max(0.4, tXY),
      write: 1,
      glow: 6,
    });
    const vecA = ph1A * Math.max(tVec, tDummy);
    if (vecA > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{x^{(i)}} =`, rx - 156, 355, 32, 'formula', {a: vecA, align: 'right'});
      drawBracket(g, rx - 130, 276, 434, 'left', {color: P.white, a: vecA, st: 2.5});
      drawBracket(g, rx - 10, 276, 434, 'right', {color: P.white, a: vecA, st: 2.5});
      g.tex(`\\textcolor{${P.gold}}{x_0 = 1}`, rx - 70, 312, 26, 'formula', {a: vecA, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{x_1}`, rx - 70, 358, 26, 'formula', {a: vecA});
      g.tex(`\\textcolor{${P.cyan}}{x_2}`, rx - 70, 404, 26, 'formula', {a: vecA});
      g.tex(`\\in \\mathbb{R}^{n+1}`, rx + 16, 355, 32, 'formula', {a: ph1A * tVec, align: 'left'});
      safeText(g, 'Intercept', rx + 138, 312, 21, 'gloss', {color: P.gold, a: ph1A * tDummy, align: 'left'});
    }
    if (tLin > 0.01) {
      g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, rx, 524, 37, 'formula', {
        a: ph1A * clamp(tLin * 1.4),
        write: tLin,
        glow: 8,
      });
    }
    if (tCost > 0.01) {
      g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}\\sum_{i=1}^{m}\\left(h_{\\theta}(x^{(i)}) - \\textcolor{${P.green}}{y^{(i)}}\\right)^2`, rx, 634, 30, 'formula', {
        a: ph1A * clamp(tCost * 1.4),
        write: tCost,
        glow: 6,
      });
    }
  }

  // Phase 2: Linear underfit highlight
  if (ph2A > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\theta_0 + \\theta_1 \\textcolor{${P.cyan}}{x}`, rx, 370, 38, 'formula', {
      a: ph2A,
      write: 1,
      glow: 8,
    });
    safeText(g, 'Nonlinear Trend', rx, 476, 25, 'anchor', {color: P.coral, a: ph2A, weight: 700});
  }

  // Phase 3: Quadratic feature bending down
  if (ph3A > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\theta_0 + \\theta_1 x \\textcolor{${P.coral}}{+ \\theta_2 x^2}`, rx, 370, 36, 'formula', {
      a: ph3A,
      write: 1,
      glow: 8,
    });
    safeText(g, 'Quadratic Bending', rx, 476, 25, 'anchor', {color: P.coral, a: ph3A, weight: 700});
  }

  // Phase 4: Sqrt / Log manual feature selection dilemma
  if (ph4A > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\theta_0 + \\theta_1 x \\textcolor{${P.green}}{+ \\theta_2 \\sqrt{x}}`, rx, 344, 36, 'formula', {
      a: ph4A,
      write: 1,
      glow: 8,
    });
    g.tex(`x_2 = \\textcolor{${P.green}}{\\sqrt{x}},\\quad \\log x,\\quad x^{2/3}\\;\\cdots`, rx, 444, 31, 'formula', {
      a: ph4A * 0.94,
      write: 1,
    });
    safeText(g, 'Feature Engineering', rx, 542, 25, 'anchor', {color: P.gold, a: ph4A, weight: 700});
  }

  // Minimal geometric basis glyph strip (phases 2-4)
  if (p234In > 0.01) {
    const legY = 678;
    const legA = p234In * 0.94;
    g.line([1165, 622, 1775, 622], P.axis, 1.2, legA * 0.45, false, true);
    // Cyan linear glyph
    g.line([1195, legY + 14, 1259, legY - 14], P.cyan, 3.0, legA * mix(0.95, 0.45, tQuad), false, true, false, 8);
    g.tex(`\\theta_1 x`, 1227, legY + 40, 23, 'formula', {color: P.cyan, a: legA * mix(0.95, 0.55, tQuad)});
    // Coral quadratic glyph
    g.bezier([1412, legY + 14], [1454, legY - 26], [1490, legY - 14], [1524, legY + 14], P.coral, {
      st: 3.0,
      a: legA * Math.max(0.28, tQuad * mix(1.0, 0.52, tSqrt)),
      glow: 8,
      main: true,
    });
    g.tex(`\\theta_2 x^2`, 1468, legY + 40, 23, 'formula', {color: P.coral, a: legA * Math.max(0.32, tQuad)});
    // Emerald sqrt glyph
    g.bezier([1658, legY + 16], [1674, legY - 8], [1710, legY - 16], [1752, legY - 18], P.green, {
      st: 3.2,
      a: legA * Math.max(0.25, tSqrt),
      glow: 10,
      main: true,
    });
    g.tex(`\\theta_2 \\sqrt{x}`, 1706, legY + 40, 23, 'formula', {color: P.green, a: legA * Math.max(0.28, tSqrt)});
  }
}

// ===========================================================================
// s03 · l03_03_underfit_overfit_polynomials (2514f) — 300gsm ARCHIVAL COTTON PAPER PLATE #1
// Museum-grade archival plate from Ma & Ng, CS229 Notes §1.4 (p. 19):
// x in [0, 7], y in [0, 4.5]: Deg-1 Underfitting | Deg-2 Good Fit | Deg-5 Overfitting
// Strictly PAPER_INK fountain-pen & watercolor palette, ZERO P.white on paper, ZERO CJK!
// ===========================================================================
const P19_AX1 = createAxes2D({x0: 210, y0: 668, x1: 602, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});
const P19_AX2 = createAxes2D({x0: 764, y0: 668, x1: 1156, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});
const P19_AX3 = createAxes2D({x0: 1318, y0: 668, x1: 1710, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});

function underfitOverfitPaper(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tAxes = on(b, 'axesRange', 44);
  const tLin = on(b, 'linear', 48);
  const tUnder = on(b, 'underfit', 36);
  const tQuad = on(b, 'quad', 48);
  const tDeg5 = on(b, 'deg5', 52);
  const tOver = on(b, 'overfit', 36);
  const allUnite = on(b, 'overfit', 48, 80);

  // 300gsm archival cotton rag sheet (w = 86.7%, h = 84.0% of ART_BOTTOM, bottom y=828 <= 868)
  const px = 128;
  const py = 80;
  const pw = 1664;
  const ph = 748;
  g.paper([px, py, pw, ph], intro, 303);

  // Classic double booktabs top rule + understated monograph title in warm carbon ink
  g.booktabsRule(px + 54, px + pw - 54, py + 40, PAPER_INK.carbon, {
    a: intro * 0.85,
    t: intro,
    double: true,
    seed: 31,
  });
  g.text('Polynomial Degree & Generalization', 960, py + 76, 27, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(px + 54, px + pw - 54, py + 110, PAPER_INK.faintRule, {
    a: intro * 0.72,
    t: intro,
    double: false,
    seed: 37,
  });

  // Focus weighting: spotlight each panel as narrated, then unite all 3 cleanly
  const w1 = mix(Math.max(0.42, tLin * (1 - tQuad * 0.45)), 1.0, allUnite);
  const w2 = mix(Math.max(0.42, tQuad * (1 - tDeg5 * 0.45)), 1.0, allUnite);
  const w3 = mix(Math.max(0.42, tDeg5), 1.0, allUnite);

  const panels: readonly {
    ax: Axes2D;
    cx: number;
    weight: number;
    tCurve: number;
    tTag: number;
    fn: (x: number) => number;
    inkColor: string;
    washColor: string;
    latex: string;
    label: string;
    xMin: number;
    xMax: number;
    seed: number;
  }[] = [
    {
      ax: P19_AX1,
      cx: 406,
      weight: w1,
      tCurve: tLin,
      tTag: tUnder,
      fn: p19Deg1,
      inkColor: PAPER_INK.prussian,
      washColor: PAPER_INK.prussianWash,
      latex: `y = \\theta_0 + \\theta_1 x`,
      label: 'Underfitting',
      xMin: 0.4,
      xMax: 6.25,
      seed: 101,
    },
    {
      ax: P19_AX2,
      cx: 960,
      weight: w2,
      tCurve: tQuad,
      tTag: tQuad,
      fn: p19Deg2,
      inkColor: PAPER_INK.emerald,
      washColor: PAPER_INK.emeraldWash,
      latex: `y = \\theta_0 + \\theta_1 x + \\theta_2 x^2`,
      label: 'Good Fit',
      xMin: 0.4,
      xMax: 6.55,
      seed: 202,
    },
    {
      ax: P19_AX3,
      cx: 1514,
      weight: w3,
      tCurve: tDeg5,
      tTag: tOver,
      fn: p19Deg5,
      inkColor: PAPER_INK.vermilion,
      washColor: PAPER_INK.vermilionWash,
      latex: `y = \\sum_{j=0}^{5} \\theta_j x^j`,
      label: 'Overfitting',
      xMin: 0.70,
      xMax: 6.18,
      seed: 303,
    },
  ];

  // Hand-drawn archival vertical column dividers
  g.inkLine([664, 232, 664, 756], PAPER_INK.faintRule, {
    st: 1.1,
    a: intro * 0.42,
    dashed: true,
    seed: 51,
    wobble: 0.3,
    wetTip: false,
  });
  g.inkLine([1218, 232, 1218, 756], PAPER_INK.faintRule, {
    st: 1.1,
    a: intro * 0.42,
    dashed: true,
    seed: 59,
    wobble: 0.3,
    wetTip: false,
  });

  for (const p of panels) {
    const pa = intro * Math.max(0.4, tAxes) * p.weight;

    // Translucent watercolor highlight wash behind the panel formula band
    g.watercolor([p.cx - 180, 212, 360, 74], p.washColor, {
      a: pa * Math.max(0.28, p.tCurve) * 0.24,
      t: Math.max(0.35, p.tCurve),
      style: 'wash',
      seed: p.seed + 5,
      pooling: 0.9,
    });

    // Fountain-pen LaTeX formula in warm archival carbon ink
    g.tex(p.latex, p.cx, 250, 26, 'formula', {
      color: PAPER_INK.carbon,
      a: pa * Math.max(0.6, p.tCurve),
      write: 1,
      ink: 'fountain',
    });

    drawCottonPaperAxes(g, p.ax, {
      a: pa,
      t: Math.max(0.45, tAxes),
      xTicks: [0, 2, 4, 6],
      yTicks: [0, 1, 2, 3, 4],
      seedBase: p.seed,
    });

    // Exact 6 data points in crisp carbon fountain-pen cross marks
    NOTES_P19_POINTS.forEach(([dx, dy], idx) => {
      drawInkCross(g, p.ax.px(dx), p.ax.py(dy), 7.8, PAPER_INK.carbon, pa * 0.94, p.seed + 50 + idx * 11);
    });

    // Exact OLS fitted polynomial in archival colored fountain-pen ink (zero neon glow on paper!)
    if (p.tCurve > 0.01) {
      drawCurve2D(g, p.ax, p.fn, {
        steps: 140,
        color: p.inkColor,
        st: 3.5,
        a: pa * clamp(p.tCurve * 1.3),
        t: p.tCurve,
        glow: 0,
        xMin: p.xMin,
        xMax: p.xMax,
        main: true,
      });
    }

    // Hand-brushed watercolor underline + pure English archival diagnosis label
    const tagA = intro * Math.max(0.32, p.tTag) * p.weight;
    g.watercolor([p.cx - 108, 750, 216, 11], p.washColor, {
      a: tagA * 0.42,
      t: Math.max(0.25, p.tTag),
      style: 'underline',
      seed: p.seed + 77,
      pooling: 1.0,
    });
    g.text(p.label, p.cx, 738, 24, 'anchor', {
      color: p.inkColor,
      a: tagA,
      weight: 700,
    });
  }

  // Bottom booktabs rule & scholarly attribution in sepia ink
  g.booktabsRule(px + 54, px + pw - 54, py + ph - 52, PAPER_INK.faintRule, {
    a: intro * 0.65,
    t: intro,
    double: false,
    seed: 71,
  });
  g.text('Ma & Ng, CS229 Notes §1.4', px + pw - 56, py + ph - 26, 19, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s04 · l03_04_parametric_vs_nonparametric (2431f)
// Left: Parametric (dataset compresses via zoomRibbon into n+1 gold pearls -> dataset erased, predictions run)
// Right: Nonparametric (full real scatter stays luminous & scales linearly with m, zero idle shimmer)
// ===========================================================================
function parametricVsNonparametric(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tTerms = on(b, 'terms', 42);
  const tFix = on(b, 'paramFix', 48);
  const tDiscard = on(b, 'focus', 52);
  const tPred = on(b, 'paramPredict', 44);
  const tNonP = on(b, 'nonparam', 48);
  const tKeep = on(b, 'keepData', 48);
  const tGrow = on(b, 'keepData', 220);
  const tLinM = on(b, 'linearM', 48);
  const tQueryGlide = on(b, 'nonparam', 200);

  // Subtle center vertical dashed hairline
  g.line([960, 96, 960, 824], P.axis, 1.5, intro * 0.62, false, true, true);

  // ---------------- LEFT HALF: Parametric ----------------
  const leftA = Math.max(intro * 0.55, tTerms);
  safeText(g, 'Parametric', 480, 108, 28, 'anchor', {color: P.cyan, a: leftA, weight: 700});

  // Mini training dataset scatter plot — fades away cleanly when erased!
  const dsKeepA = leftA * (1 - tDiscard * 0.96);
  const axL = createAxes2D({x0: 226, y0: 400, x1: 734, y1: 192, xRange: [0, 1], yRange: [0, 1]});
  if (dsKeepA > 0.01) {
    g.line([axL.x0, axL.y0, axL.x1 + 8, axL.y0], P.gloss, 1.8, dsKeepA * 0.74, true, true);
    g.line([axL.x0, axL.y0, axL.x0, axL.y1 - 8], P.gloss, 1.8, dsKeepA * 0.74, true, true);
    for (const [ux, uy] of S04_SCATTER) {
      drawGlowDot(g, axL.px(ux), axL.py(uy), 4.7, P.cyan, {a: dsKeepA * 0.9, glow: 6, main: true});
    }
    drawCurve2D(g, axL, x => 0.17 + 0.72 * x, {color: P.gold, st: 2.7, a: dsKeepA * tFix, glow: 8, main: false});
    safeText(g, 'Training Set', 480, 168, 21, 'gloss', {color: P.lightCyan, a: dsKeepA * 0.9});
  }
  if (tDiscard > 0.05) {
    const ghostA = ease((tDiscard - 0.15) / 0.85);
    safeText(g, 'Dataset Erased', 480, 296, 23, 'anchor', {color: P.gloss, a: ghostA * 0.86});
  }

  // Luminous funnel zoomRibbon compressing data -> fixed n+1 gold pearls
  const ribbonA = tFix * (1 - tDiscard * 0.72);
  if (ribbonA > 0.01) {
    g.zoomRibbon([256, 704, 416], [316, 644, 504], P.cyan, {
      fill2: P.gold,
      line: P.gold,
      st: 1.6,
      a: ribbonA * 0.9,
      fillAlpha: 0.22,
      t: tFix,
      glow: 8,
    });
  }

  // Fixed (n+1) Golden Parameter Pearls
  const pearlA = Math.max(intro * 0.25, tFix);
  const pearlXs = [310, 415, 520, 650];
  const pearlTex = ['\\theta_0', '\\theta_1', '\\theta_2', '\\theta_n'];
  pearlXs.forEach((px, idx) => {
    if (idx === 3) {
      g.tex('\\cdots', 585, 544, 28, 'formula', {color: P.gold, a: pearlA * 0.9});
    }
    drawRing(g, px, 544, 30, P.gold, {st: 2.7, a: pearlA * 0.96, glow: 12, main: true});
    g.tex(pearlTex[idx], px, 544, 26, 'formula', {color: P.gold, a: pearlA});
  });

  // Independent prediction arrow running solely from theta
  if (tPred > 0.01) {
    g.bezier([480, 588], [480, 628], [480, 638], [480, 676], P.green, {
      st: 3.1,
      a: tPred * 0.94,
      t: tPred,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 480, 718, 33, 'formula', {
      a: tPred,
      write: 1,
      glow: 8,
    });
  }
  g.tex(`\\text{Fixed Memory}\\;\\; O(\\textcolor{${P.gold}}{n + 1})`, 480, 792, 26, 'formula', {
    color: P.gloss,
    a: Math.max(tFix * 0.5, tPred),
    write: 1,
  });

  // ---------------- RIGHT HALF: Nonparametric ----------------
  const rightA = Math.max(intro * 0.28, tNonP);
  safeText(g, 'Nonparametric', 1440, 108, 28, 'anchor', {color: P.gold, a: rightA, weight: 700});

  const expandX = mix(1555, 1792, Math.max(tKeep * 0.4, tGrow));
  const axR = createAxes2D({x0: 1085, y0: 545, x1: expandX, y1: 204, xRange: [0, 10], yRange: [0.5, 5.2]});
  g.line([axR.x0, axR.y0, axR.x1 + 10, axR.y0], P.gloss, 2.0, rightA * 0.85, true, true);
  g.line([axR.x0, axR.y0, axR.x0, axR.y1 - 10], P.gloss, 2.0, rightA * 0.85, true, true);

  // Deterministic single smooth query glide (settles rock-steady!)
  const qx = mix(3.4, 6.4, tQueryGlide);
  drawGaussianBell2D(g, axR, qx, 1.15, 2.4, {
    color: P.gold,
    fill2: P.orange,
    a: rightA * 0.86,
    fillAlpha: 0.2,
    st: 2.6,
    glow: 8,
    main: true,
  });

  WAVE_DATA.forEach(([x, y], i) => {
    const visibleRatio = mix(0.55, 1.0, Math.max(tKeep * 0.45, tGrow));
    const idxNorm = i / WAVE_DATA.length;
    const pa = ease((visibleRatio - idxNorm * 0.85) / 0.15) * rightA;
    if (pa <= 0.01) return;
    const w = lwrWeight(x, qx, 1.15);
    const sx = axR.px(x);
    const sy = axR.py(y);
    const [cA, gA] = crossfade(w);
    drawGlowDot(g, sx, sy, mix(4.2, 6.4, w), P.cyan, {
      a: pa * mix(0.45, 0.98, w) * cA,
      glow: 4,
      main: true,
    });
    drawGlowDot(g, sx, sy, mix(4.2, 6.4, w), P.gold, {
      a: pa * mix(0.45, 0.98, w) * gA,
      glow: 10,
      main: true,
    });
    const rayA = tKeep * ease((w - 0.18) / 0.45) * 0.52;
    if (rayA > 0.01) {
      g.line([axR.px(qx), axR.y0 + 36, sx, sy], P.gold, 1.4, rayA, false, false, true);
    }
  });

  const qFit = solveLWR1D(WAVE_DATA, qx, 1.15);
  drawLocalTangent2D(g, axR, qx, qFit.intercept, qFit.slope, 1.65, {
    color: P.green,
    st: 3.3,
    a: rightA * 0.95,
    glow: 10,
  });
  drawGlowDot(g, axR.px(qx), axR.y0 + 36, 7.0, P.gold, {a: rightA, glow: 12});
  g.tex(`\\textcolor{${P.gold}}{x_{\\text{query}}}`, axR.px(qx) + 18, axR.y0 + 38, 24, 'formula', {
    a: rightA,
    align: 'left',
  });

  // Storage growth bar (g.gradRect) directly illustrating O(m) linear memory scaling
  const barA = Math.max(tKeep * 0.65, tLinM);
  if (barA > 0.01) {
    const barW = mix(180, 600, Math.max(tKeep * 0.35, tGrow));
    g.gradRect([1085, 650, barW, 34], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.4,
      a: barA * 0.92,
      glow: 8,
      main: true,
    });
    const mCount = Math.round(mix(200, 5000, Math.max(tKeep * 0.35, tGrow)));
    safeText(g, `m = ${mCount.toLocaleString('en-US')}`, 1085 + barW + 18, 667, 22, 'number', {
      color: P.gold,
      a: barA,
      align: 'left',
    });
  }

  g.tex(`\\text{Linear Storage}\\;\\; O(\\textcolor{${P.gold}}{m})`, 1440, 792, 26, 'formula', {
    color: P.gloss,
    a: Math.max(rightA * 0.55, tKeep),
    write: 1,
  });
}

// ===========================================================================
// s05 · l03_05_local_neighborhood_intuition (2366f)
// Sliding LWR Gaussian Bell Window & Local Tangent Line (x_A emerald -> glides -> x_B coral)
// ===========================================================================
const S05_AX = createAxes2D({
  x0: 152,
  y0: 782,
  x1: 1768,
  y1: 184,
  xRange: [0.1, 10.0],
  yRange: [0.6, 5.4],
});

function localNeighborhoodIntuition(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGlobal = on(b, 'globalLin', 48);
  const tQuery = on(b, 'focus', 48);
  const tLocal = on(b, 'localFocus', 48);
  const tGreen = on(b, 'greenFit', 46);
  const tMove = on(b, 'moveQuery', 70);
  const tCoral = on(b, 'coralFit', 36);

  const xA = 2.85;
  const xB = 7.35;
  const tau = 0.95;
  const xCur = mix(xA, xB, tMove);

  // Top floating formula: strictly phase-swapped from global linear to local query prediction
  const [globOut, locIn] = phaseSwap(tQuery);
  if (tGlobal * globOut > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 100, 39, 'formula', {
      a: tGlobal * globOut,
      write: 1,
      glow: 8,
    });
  }
  if (locIn > 0.01) {
    g.tex(`\\hat{y}(\\textcolor{${P.gold}}{x}) = \\theta(\\textcolor{${P.gold}}{x})^T x,\\quad \\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(x^{(i)}-x)^2}{2\\tau^2}\\right)`, 960, 100, 34, 'formula', {
      a: locIn * 0.98,
      write: 1,
      glow: 6,
    });
  }

  // Heroic wide 2D coordinate stage (occupying 85%+ of canvas)
  drawAxes2D(g, S05_AX, {
    a: intro * 0.94,
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.11,
    main: true,
  });

  // 1) Global rigid OLS straight line (dims to subtle 0.20 ghost once LWR spotlight opens)
  const globLineA = tGlobal * mix(0.94, 0.2, tQuery);
  drawCurve2D(g, S05_AX, x => WAVE_GLOBAL_OLS.intercept + WAVE_GLOBAL_OLS.slope * x, {
    color: P.blue,
    st: 3.1,
    a: globLineA,
    t: tGlobal,
    dashed: true,
    glow: 6,
    xMin: 0.4,
    xMax: 9.6,
    main: true,
  });

  // 2) Luminous translucent Golden Gaussian Bell Window sliding smoothly with xCur
  const bellA = Math.max(tQuery * 0.72, tLocal);
  if (bellA > 0.01) {
    drawGaussianBell2D(g, S05_AX, xCur, tau, 3.0, {
      color: P.gold,
      fill2: P.orange,
      a: bellA * 0.94,
      fillAlpha: 0.23,
      st: 3.3,
      glow: 12,
      main: true,
    });
  }

  // 3) Nonlinear scatter points: locally illuminated inside Gaussian window, dimmed outside
  const spotStrength = Math.max(tQuery * 0.4, tLocal);
  WAVE_DATA.forEach(([x, y], i) => {
    const d = (i / WAVE_DATA.length) * 0.35;
    const appear = ease((intro - d * 0.65) / 0.45);
    if (appear <= 0.01) return;
    const w = lwrWeight(x, xCur, tau);
    const sx = S05_AX.px(x);
    const sy = S05_AX.py(y);
    const baseAlpha = mix(0.88, mix(0.2, 1.0, w), spotStrength);
    const r = mix(5.6, mix(4.2, 8.4, w), spotStrength);
    const [cA, gA] = crossfade(spotStrength * w);
    drawGlowDot(g, sx, sy, r, P.cyan, {a: appear * baseAlpha * cA, glow: 6, main: true});
    drawGlowDot(g, sx, sy, r, P.gold, {a: appear * baseAlpha * gA, glow: 14, main: true});
  });

  // 4) Preserved ghost of first emerald green local tangent at xA once cursor glides to xB
  const fitA = solveLWR1D(WAVE_DATA, xA, tau);
  if (tMove > 0.15) {
    const ghostA = ease((tMove - 0.15) / 0.5) * 0.38;
    drawLocalTangent2D(g, S05_AX, xA, fitA.intercept, fitA.slope, 1.95, {
      color: P.green,
      st: 3.0,
      a: ghostA,
      glow: 6,
      main: false,
    });
    drawGlowDot(g, S05_AX.px(xA), S05_AX.py(fitA.yHat), 6.0, P.green, {a: ghostA * 1.4, glow: 8});
  }

  // 5) Active live local linear tangent (smooth crossfade: emerald green at xA -> coral at xB)
  const fitCur = solveLWR1D(WAVE_DATA, xCur, tau);
  const [greenA, coralA] = crossfade(tCoral);
  const tanA = tGreen;
  if (tanA > 0.01) {
    drawLocalTangent2D(g, S05_AX, xCur, fitCur.intercept, fitCur.slope, 2.08, {
      color: P.green,
      st: 4.3,
      a: tanA * greenA * 0.98,
      t: tGreen,
      glow: 14,
      main: true,
    });
    drawLocalTangent2D(g, S05_AX, xCur, fitCur.intercept, fitCur.slope, 2.08, {
      color: P.coral,
      st: 4.3,
      a: tanA * coralA * 0.98,
      t: 1,
      glow: 14,
      main: true,
    });
  }

  // 6) Golden vertical probe & glowing prediction bead at (xCur, yHat)
  if (tQuery > 0.01) {
    drawProbe2D(g, S05_AX, xCur, fitCur.yHat, {
      a: tQuery,
      vProgress: Math.max(tQuery * 0.65, tGreen),
      hProgress: 0,
      color: P.gold,
      glow: 12,
    });
    g.tex(`\\textcolor{${P.gold}}{x}`, S05_AX.px(xCur), S05_AX.y0 + 54, 29, 'formula', {
      a: tQuery,
      glow: 8,
    });
  }
}

// ===========================================================================
// s06 · l03_06_weighted_cost_and_kernel (3085f)
// Top: Single-call color-coded WLS objective & output h_theta(x) = theta^T x
// Bottom-Left: 1D bell -> phase-swaps into true cinema3d.ts 3D radial 2-feature Gaussian bell surface
// Bottom-Right: 1D Gaussian kernel w^(i) -> vector inner-product generalization (x^(i)-x)^T(x^(i)-x)
// ===========================================================================
function weightedCostAndKernel(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMin = on(b, 'queryMin', 44);
  const tWls = on(b, 'wlsSum', 54);
  const tOut = on(b, 'outputPred', 46);
  const tKern = on(b, 'kernelExp', 52);
  const tVec = on(b, 'vecNorm', 52);
  const tOrbit = on(b, 'vecNorm', 180);

  // ---------------- TOP HERO: Single-Call Color-Coded WLS Objective ----------------
  // Clean mutually exclusive handoff before WLS writes
  const preWlsA = intro * off(b, 'wlsSum', 44, -56);
  if (preWlsA > 0.01) {
    safeText(g, 'Weighted Least Squares', 960, 148, 30, 'anchor', {color: P.gold, a: preWlsA, weight: 700});
  }
  if (tWls > 0.01) {
    g.tex(`\\min_{\\textcolor{${P.gold}}{\\theta}} \\sum_{i=1}^{m} \\textcolor{${P.gold}}{w^{(i)}} \\left(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}}\\right)^2`, 960, 148, 45, 'formula', {
      a: clamp(tWls * 1.4),
      write: tWls,
      glow: 8,
    });
  }

  // Output prediction formula cleanly underneath top objective
  if (tOut > 0.01) {
    g.tex(`\\text{Output}\\;\\; h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 260, 34, 'formula', {
      a: clamp(tOut * 1.4),
      write: tOut,
      glow: 6,
    });
  }

  // Subtle horizontal hairline divider separating objective from kernel apparatus
  g.line([160, 322, 1760, 322], P.axis, 1.2, Math.max(intro * 0.35, tMin * 0.6), false, true);

  // ---------------- BOTTOM-LEFT: 1D Distance Gauge -> True 3D Radial Kernel Surface ----------------
  const [d1Out, d3In] = phaseSwap(tVec);
  const ax1d = createAxes2D({x0: 152, y0: 744, x1: 848, y1: 420, xRange: [-3.2, 3.2], yRange: [0, 1.25]});

  if (d1Out > 0.01) {
    const a1d = Math.max(intro * 0.65, tKern) * d1Out;
    drawAxes2D(g, ax1d, {
      a: a1d * 0.9,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.12,
      main: true,
    });
    drawGaussianBell2D(g, ax1d, 0, 1.0, 1.0, {
      color: P.gold,
      fill2: P.orange,
      a: a1d * 0.95,
      fillAlpha: 0.26,
      st: 3.5,
      glow: 12,
      main: true,
    });
    const sampleX = 1.25;
    const sampleW = lwrWeight(sampleX, 0, 1.0);
    g.line([ax1d.px(0), ax1d.y0 - 16, ax1d.px(sampleX), ax1d.y0 - 16], P.cyan, 2.8, a1d * 0.92, true, false, false, 8);
    g.line([ax1d.px(sampleX), ax1d.y0, ax1d.px(sampleX), ax1d.py(sampleW)], P.gold, 2.4, a1d * 0.9, false, false, true);
    drawGlowDot(g, ax1d.px(sampleX), ax1d.py(sampleW), 6.5, P.gold, {a: a1d, glow: 12});
    g.tex(`\\textcolor{${P.cyan}}{x^{(i)}-x}`, ax1d.px(sampleX * 0.52), ax1d.y0 - 40, 23, 'formula', {a: a1d});
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}}`, ax1d.px(sampleX) + 38, ax1d.py(sampleW) - 10, 25, 'formula', {a: a1d});
    safeText(g, 'Weight Kernel', 505, 816, 23, 'anchor', {color: P.gold, a: Math.max(intro * 0.45, tKern) * d1Out, weight: 700});
  }

  // True 3D radial bell surface w(x_1, x_2) = exp(-||x^(i)-x||^2 / (2 tau^2)) when vecNorm triggers!
  if (d3In > 0.01) {
    // Deterministic single smooth orbit settle (zero idle Math.sin shimmer!)
    const yaw = mix(-0.96, -0.58, tOrbit);
    const cam = makeCam3D({
      yaw,
      pitch: 0.48,
      dist: 6.1,
      cx: 505,
      cy: 534,
      scale: 540,
      target: [0, 0, 0.38],
    });
    drawGrid3D(g, cam, {
      xRange: [-2.0, 2.0],
      yRange: [-2.0, 2.0],
      z: 0,
      stepX: 0.8,
      stepY: 0.8,
      color: P.blue,
      borderColor: P.cyan,
      a: d3In * 0.38,
      borderAlpha: d3In * 0.82,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.0, 2.0],
      yRange: [-2.0, 2.0],
      zRange: [0, 1.55],
      origin: [-2.0, -2.0, 0],
      ticks: 4,
      color: P.gloss,
      a: d3In * 0.84,
      main: true,
    });
    drawSurface3D(
      g,
      cam,
      (u, v) => 1.42 * Math.exp(-(u * u + v * v) / 1.45),
      [-1.95, 1.95],
      [-1.95, 1.95],
      {
        nu: 24,
        nv: 24,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.68,
        a: d3In * 0.8,
        shadeStrength: 0.5,
        yMaxScreen: 775,
        main: true,
      },
    );
    const peakP = cam.project([0, 0, 1.42]);
    if (peakP.visible) {
      drawGlowDot(g, peakP.x, peakP.y, 6.2, P.white, {a: d3In, glow: 12});
    }
    safeText(g, 'Radial Kernel', 505, 816, 23, 'anchor', {color: P.gold, a: d3In, weight: 700});
  }

  // ---------------- BOTTOM-RIGHT: 1D Exponential Kernel & Vector Inner-Product Promotion ----------------
  const rx = 1368;
  if (tKern > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - x)^2}{2\\textcolor{${P.gold}}{\\tau}^2}\\right)`, rx, 480, 40, 'formula', {
      a: clamp(tKern * 1.4),
      write: tKern,
      glow: 8,
    });
  }

  if (tVec > 0.01) {
    g.bezier([rx, 558], [rx, 590], [rx, 600], [rx, 626], P.cyan, {
      st: 2.9,
      a: tVec * 0.92,
      t: tVec,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - x)^T (\\textcolor{${P.cyan}}{x^{(i)}} - x)}{2\\textcolor{${P.gold}}{\\tau}^2}\\right)`, rx, 704, 37, 'formula', {
      a: clamp(tVec * 1.4),
      write: tVec,
      glow: 8,
    });
    safeText(g, 'Vector Norm', rx, 816, 23, 'anchor', {color: P.cyan, a: tVec, weight: 700});
  }
}

// ===========================================================================
// s07 · l03_07_weight_decay_mechanics (2652f) — SIGNATURE SWEEPING ENVELOPE APPARATUS
// Top: Formula + Near vs Far exact weight readouts
// Middle: Sliding Gaussian bell + real-time local tangent + weaving glowing nonlinear envelope
// Bottom: 1-to-1 aligned live g.gradRect weight bars w^(i) in [0, 1] directly under every point!
// ===========================================================================
const S07_PLOT = createAxes2D({
  x0: 158,
  y0: 594,
  x1: 1762,
  y1: 226,
  xRange: [0.1, 10.0],
  yRange: [0.6, 5.4],
});
const S07_BARS = createAxes2D({
  x0: 158,
  y0: 814,
  x1: 1762,
  y1: 662,
  xRange: [0.1, 10.0],
  yRange: [0, 1.05],
});

function weightDecayMechanics(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tQuery = on(b, 'queryPos', 44);
  const tNear = on(b, 'nearPoint', 44);
  const tFar = on(b, 'focus', 46);
  const tZero = on(b, 'farZero', 44);
  const tSlope = on(b, 'localSlope', 110);
  const tSweep = on(b, 'sweepCurve', 240);

  const tau = 0.85;
  // Query position: rests rock-steady at x=3.20 during Near/Far, glides 3.20->1.05 at localSlope,
  // then sweeps smoothly 1.05->9.15 during sweepCurve and settles completely by f=2568!
  const xStart = mix(3.2, 1.05, tSlope);
  const xq = mix(xStart, 9.15, tSweep);

  // ---------------- TOP BAND: Formula & Strictly Phase-Swapped Near/Far Mechanics ----------------
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.gold}}{x})^2}{2\\tau^2}\\right)`, 520, 120, 36, 'formula', {
    a: Math.max(intro * 0.85, tQuery),
    write: 1,
    glow: 6,
  });

  const [nearOut, farEnvIn] = phaseSwap(tFar);
  const [farOut, envIn] = phaseSwap(on(b, 'localSlope', 44));
  const nearA = tNear * nearOut;
  const farA = farEnvIn * farOut;
  const envA = envIn;

  if (nearA > 0.01) {
    g.tex(`|\\textcolor{${P.cyan}}{x^{(i)}}-\\textcolor{${P.gold}}{x}| \\approx 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{w^{(i)}} \\approx e^0 = 1`, 1365, 120, 33, 'formula', {
      a: nearA,
      write: 1,
      glow: 8,
    });
  }
  if (farA > 0.01) {
    g.tex(`|\\textcolor{${P.cyan}}{x^{(i)}}-\\textcolor{${P.gold}}{x}| \\gg \\tau \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{w^{(i)}} \\approx 0`, 1365, 120, 33, 'formula', {
      a: farA * Math.max(0.55, tZero),
      write: 1,
      glow: 8,
    });
  }
  if (envA > 0.01) {
    g.tex(`\\hat{y}(\\textcolor{${P.gold}}{x}) \\;\\longrightarrow\\; \\text{Smooth Envelope}`, 1365, 120, 33, 'formula', {
      color: P.green,
      a: envA,
      write: 1,
      glow: 8,
    });
  }

  // ---------------- MIDDLE PLOT: Sliding Bell + Tangent + Weaving Envelope ----------------
  drawAxes2D(g, S07_PLOT, {
    a: intro * 0.92,
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    yTicks: [1, 3, 5],
    gridAlpha: 0.1,
    main: true,
  });

  drawGaussianBell2D(g, S07_PLOT, xq, tau, 3.15, {
    color: P.gold,
    fill2: P.orange,
    a: intro * 0.92,
    fillAlpha: 0.22,
    st: 3.1,
    glow: 10,
    main: true,
  });

  if (tSweep > 0.01) {
    const sweepRatio = clamp((xq - 0.55) / (9.48 - 0.55));
    drawSamples2D(g, S07_PLOT, WAVE_LWR_ENVELOPE, {
      color: P.cyan,
      st: 3.9,
      a: clamp(tSweep * 4) * 0.96,
      t: sweepRatio,
      glow: 14,
      main: true,
    });
  }

  const fit = solveLWR1D(WAVE_DATA, xq, tau);
  drawLocalTangent2D(g, S07_PLOT, xq, fit.intercept, fit.slope, 1.55, {
    color: P.green,
    st: 3.9,
    a: intro * 0.96,
    glow: 12,
    main: true,
  });

  // Bottom 1-to-1 aligned weight spectrum bars
  drawAxes2D(g, S07_BARS, {
    a: intro * 0.86,
    xTicks: [],
    yTicks: [0, 1],
    gridAlpha: 0.08,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}}`, S07_BARS.x0 - 44, (S07_BARS.y0 + S07_BARS.y1) * 0.5, 25, 'formula', {
    a: intro * 0.92,
  });

  const qScreenX = S07_PLOT.px(xq);
  g.line([qScreenX, S07_PLOT.y1 + 12, qScreenX, S07_BARS.y0], P.gold, 2.0, intro * 0.74, false, false, true, 8);
  drawRing(g, qScreenX, S07_PLOT.py(fit.yHat), 10.5, P.gold, {st: 2.8, a: intro, glow: 12});
  g.dot(qScreenX, S07_PLOT.py(fit.yHat), 4.3, P.white, intro, false, 6);

  WAVE_DATA.forEach(([x, y]) => {
    const w = lwrWeight(x, xq, tau);
    const sx = S07_PLOT.px(x);
    const sy = S07_PLOT.py(y);
    const [cA, gA] = crossfade(w);
    const ptA = mix(0.22, 1.0, w);
    const r = mix(4.2, 7.8, w);
    drawGlowDot(g, sx, sy, r, P.cyan, {a: intro * ptA * cA, glow: 4});
    drawGlowDot(g, sx, sy, r, P.gold, {a: intro * ptA * gA, glow: 12});

    const barH = Math.max(3, (S07_BARS.y0 - S07_BARS.py(1.0)) * w);
    const barW = 24;
    const barAlpha = intro * mix(0.28, 0.96, w);
    const [bCoolA, bGoldA] = crossfade(ease((w - 0.12) / 0.45));
    g.gradRect([sx - barW * 0.5, S07_BARS.y0 - barH, barW, barH], P.blue, P.cyan, {
      dir: 'y',
      line: P.axis,
      st: 1.0,
      a: barAlpha * bCoolA,
      glow: 0,
      main: true,
    });
    g.gradRect([sx - barW * 0.5, S07_BARS.y0 - barH, barW, barH], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.0,
      a: barAlpha * bGoldA,
      glow: 10 * bGoldA,
      main: true,
    });
  });

  // Spotlight rings on one near sample (x=3.18) and one far sample (x=8.52) when discussed
  if (nearA > 0.02) {
    const nx = S07_PLOT.px(3.18);
    const ny = S07_PLOT.py(3.48);
    drawRing(g, nx, ny, 18, P.gold, {st: 2.6, a: nearA, glow: 12});
    g.tex(`\\textcolor{${P.gold}}{w \\approx 1}`, nx, ny - 36, 24, 'formula', {a: nearA, glow: 6});
  }
  if (farA > 0.02) {
    const fx = S07_PLOT.px(8.52);
    const fy = S07_PLOT.py(3.38);
    drawRing(g, fx, fy, 18, P.coral, {st: 2.6, a: farA, glow: 12});
    g.tex(`\\textcolor{${P.coral}}{w \\approx 0}`, fx, fy - 36, 24, 'formula', {a: farA, glow: 6});
  }
}

// ===========================================================================
// s08 · l03_08_bell_not_gaussian_pdf (2345f)
// Symmetrical Mathematical Contrast:
// Left (Gold): LWR Deterministic Weight w^(i) peaking at 1.0, integral = sqrt(2*pi)*tau != 1
// Right (Purple): True Gaussian PDF p(eps) with 1/(sqrt(2*pi)*sigma), integral strictly = 1
// ===========================================================================
const S08_AX_L = createAxes2D({x0: 140, y0: 696, x1: 868, y1: 312, xRange: [-3.5, 3.5], yRange: [0, 1.22]});
const S08_AX_R = createAxes2D({x0: 1052, y0: 696, x1: 1780, y1: 312, xRange: [-3.5, 3.5], yRange: [0, 1.22]});

function bellNotGaussianPdf(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPeak = on(b, 'bellPeak', 44);
  const tNotG = on(b, 'focus', 46);
  const tTrue = on(b, 'trueGauss', 48);
  const tArea1 = on(b, 'areaOne', 44);
  const tNot1 = on(b, 'notAreaOne', 44);
  const tDet = on(b, 'detWeight', 42);

  // Single deterministic width modulation (widens at trueGauss, settles completely before areaOne -> 0 shimmer!)
  const widthPulse = on(b, 'trueGauss', 160) * (1 - on(b, 'areaOne', 110));
  const tauLive = mix(1.02, 1.34, widthPulse);
  const sigLive = mix(0.84, 1.12, widthPulse);

  // Central divider & glowing coral != symbol
  g.line([960, 118, 960, 810], P.axis, 1.4, intro * 0.56, false, true, true);
  if (tNotG > 0.01) {
    drawRing(g, 960, 504, 34, P.coral, {st: 2.9, a: tNotG * 0.94, glow: 14, main: true});
    g.tex(`\\textcolor{${P.coral}}{\\neq}`, 960, 504, 42, 'formula', {a: tNotG, glow: 10});
  }

  // ---------------- LEFT: LWR Deterministic Weight w^(i) ----------------
  const leftA = Math.max(intro * 0.72, tPeak);
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(x^{(i)}-x)^2}{2\\tau^2}\\right)`, 504, 166, 35, 'formula', {
    a: leftA,
    write: 1,
    glow: 8,
  });
  drawAxes2D(g, S08_AX_L, {
    a: leftA * 0.92,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.11,
    main: true,
  });
  g.line([S08_AX_L.x0, S08_AX_L.py(1.0), S08_AX_L.x1, S08_AX_L.py(1.0)], P.gold, 1.8, tPeak * 0.78, false, false, true);
  drawGaussianBell2D(g, S08_AX_L, 0, tauLive, 1.0, {
    color: P.gold,
    fill2: P.orange,
    a: leftA * 0.96,
    fillAlpha: 0.24,
    st: 3.7,
    glow: 12,
    main: true,
  });
  drawGlowDot(g, S08_AX_L.px(0), S08_AX_L.py(1.0), 6.2, P.gold, {a: tPeak, glow: 12});
  safeText(g, 'Peak = 1.0', S08_AX_L.px(0) + 18, S08_AX_L.py(1.0) - 24, 21, 'number', {
    color: P.gold,
    a: tPeak * 0.94,
    align: 'left',
  });

  if (tNot1 > 0.01) {
    g.tex(`\\int w(u)\\,du = \\sqrt{2\\pi}\\,\\tau \\textcolor{${P.coral}}{\\neq 1}`, 504, 626, 26, 'formula', {
      a: clamp(tNot1 * 1.4),
      write: tNot1,
      glow: 6,
    });
  }
  safeText(g, 'Deterministic Weight', 504, 788, 25, 'anchor', {
    color: P.gold,
    a: Math.max(leftA * 0.65, tDet),
    weight: 700,
  });

  // ---------------- RIGHT: True Gaussian Probability Density Function ----------------
  const rightA = Math.max(intro * 0.3, tTrue);
  g.tex(`\\textcolor{${P.purple}}{p(\\varepsilon)} = \\textcolor{${P.cyan}}{\\frac{1}{\\sqrt{2\\pi}\\,\\sigma}} \\exp\\!\\left(-\\frac{\\varepsilon^2}{2\\sigma^2}\\right)`, 1416, 166, 34, 'formula', {
    a: clamp(rightA * 1.3),
    write: tTrue > 0.01 ? tTrue : 1,
    glow: 8,
  });
  drawAxes2D(g, S08_AX_R, {
    a: rightA * 0.92,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.11,
    main: true,
  });

  const pdfPeak = 1 / (Math.sqrt(2 * Math.PI) * sigLive);
  drawGaussianBell2D(g, S08_AX_R, 0, sigLive, pdfPeak, {
    color: P.purple,
    fill2: P.magenta,
    a: rightA * 0.96,
    fillAlpha: 0.28,
    st: 3.7,
    glow: 12,
    main: true,
  });
  drawGlowDot(g, S08_AX_R.px(0), S08_AX_R.py(pdfPeak), 5.8, P.purple, {a: rightA, glow: 10});
  safeText(g, `Peak = ${pdfPeak.toFixed(2)}`, S08_AX_R.px(0) + 18, S08_AX_R.py(pdfPeak) - 24, 21, 'number', {
    color: P.purple,
    a: rightA * 0.94,
    align: 'left',
  });

  if (tArea1 > 0.01) {
    g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{p(\\varepsilon)}\\,d\\varepsilon = \\textcolor{${P.green}}{1}`, 1416, 412, 29, 'formula', {
      a: clamp(tArea1 * 1.4),
      write: tArea1,
      glow: 8,
    });
    g.line([1416, 456, 1416, S08_AX_R.py(pdfPeak) - 46], P.purple, 1.8, tArea1 * 0.68, true, false, true);
  }
  safeText(g, 'Gaussian PDF', 1416, 788, 25, 'anchor', {
    color: P.purple,
    a: rightA,
    weight: 700,
  });
}

// ===========================================================================
// s09 · l03_09_bandwidth_tau_tradeoff (2604f)
// Bandwidth τ Triptych: Continuous τ slider + 3 synchronized live-computed LWR regimes
// Left: Large τ=3.2 (Over-Smoothing) | Center: Optimal τ=0.62 (Balanced Fit) | Right: Small τ=0.14 (Jagged Overfit)
// ===========================================================================
const S09_AX_L = createAxes2D({x0: 110, y0: 742, x1: 604, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});
const S09_AX_C = createAxes2D({x0: 713, y0: 742, x1: 1207, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});
const S09_AX_R = createAxes2D({x0: 1316, y0: 742, x1: 1810, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});

function bandwidthTauTradeoff(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tKnob = on(b, 'tauKnob', 48);
  const tLarge = on(b, 'focus', 48);
  const tSmall = on(b, 'tauSmall', 48);
  const tOpt = on(b, 'tauOptimal', 48);

  // ---------------- TOP HERO FORMULA: Highlighting 2 tau^2 ----------------
  g.tex(`w^{(i)} = \\exp\\!\\left(-\\frac{(x^{(i)} - x)^2}{\\textcolor{${P.gold}}{2\\tau^2}}\\right)`, 960, 108, 41, 'formula', {
    a: intro * 0.98,
    write: 1,
    glow: 8 + tKnob * 6,
  });

  // ---------------- CONTINUOUS BANDWIDTH SLIDER TRACK (y = 208) ----------------
  const slX0 = 420;
  const slX1 = 1500;
  const slY = 208;
  g.line([slX0, slY, slX1, slY], P.axis, 3.0, intro * 0.74, false, true);
  const tickPos = [slX0 + 80, 960, slX1 - 80];
  const tickCol = [P.blue, P.green, P.coral];
  const tickLbl = ['\\tau = 3.2', '\\tau = 0.62', '\\tau = 0.14'];
  tickPos.forEach((tx, idx) => {
    g.dot(tx, slY, 6.2, tickCol[idx], intro * 0.92, false, 8);
    g.tex(tickLbl[idx], tx, slY + 34, 24, 'formula', {color: tickCol[idx], a: intro * 0.94});
  });

  // Deterministic continuous slider bead glide (zero Math.sin idle oscillation!)
  let beadX = tickPos[1];
  beadX = mix(beadX, tickPos[0], tLarge);
  beadX = mix(beadX, tickPos[2], tSmall);
  beadX = mix(beadX, tickPos[1], tOpt);

  drawRing(g, beadX, slY, 14, P.gold, {st: 3.0, a: Math.max(intro * 0.55, tKnob), glow: 14});
  g.dot(beadX, slY, 5.6, P.white, Math.max(intro * 0.55, tKnob), false, 8);

  // ---------------- THREE-COLUMN BANDWIDTH TRIPTYCH ----------------
  const allShown = tOpt;
  const aLeft = mix(Math.max(intro * 0.34, tLarge * (1 - tSmall * 0.52)), 0.86, allShown);
  const aCenter = mix(Math.max(intro * 0.72, tKnob) * (1 - tLarge * 0.45), 1.0, allShown);
  const aRight = mix(Math.max(intro * 0.34, tSmall), 0.86, allShown);

  const panels: readonly {
    ax: Axes2D;
    cx: number;
    alpha: number;
    tau: number;
    curve: readonly Pt2[];
    tCurve: number;
    color: string;
    label: string;
    texTitle: string;
  }[] = [
    {
      ax: S09_AX_L,
      cx: 357,
      alpha: aLeft,
      tau: 3.2,
      curve: WAVE_LWR_LARGE_TAU,
      tCurve: Math.max(intro * 0.45, tLarge),
      color: P.blue,
      label: 'Over-Smoothing',
      texTitle: `\\text{Large}\\;\\;\\textcolor{${P.blue}}{\\tau = 3.2}`,
    },
    {
      ax: S09_AX_C,
      cx: 960,
      alpha: aCenter,
      tau: 0.62,
      curve: WAVE_LWR_OPT_TAU,
      tCurve: Math.max(intro * 0.65, tOpt),
      color: P.green,
      label: 'Balanced Fit',
      texTitle: `\\text{Optimal}\\;\\;\\textcolor{${P.green}}{\\tau = 0.62}`,
    },
    {
      ax: S09_AX_R,
      cx: 1563,
      alpha: aRight,
      tau: 0.14,
      curve: WAVE_LWR_SMALL_TAU,
      tCurve: Math.max(intro * 0.45, tSmall),
      color: P.coral,
      label: 'Jagged Overfit',
      texTitle: `\\text{Small}\\;\\;\\textcolor{${P.coral}}{\\tau = 0.14}`,
    },
  ];

  g.line([658, 314, 658, 836], P.axis, 1.2, intro * 0.36, false, false, true);
  g.line([1262, 314, 1262, 836], P.axis, 1.2, intro * 0.36, false, false, true);

  for (const p of panels) {
    g.tex(p.texTitle, p.cx, 316, 27, 'formula', {a: p.alpha, write: 1, glow: 6});

    drawAxes2D(g, p.ax, {
      a: p.alpha * 0.88,
      xTicks: [2, 5, 8],
      yTicks: [1, 3, 5],
      gridAlpha: 0.1,
      main: true,
    });

    drawGaussianBell2D(g, p.ax, 5.0, p.tau, 2.35, {
      color: P.gold,
      fill2: P.orange,
      a: p.alpha * 0.88,
      fillAlpha: 0.2,
      st: 2.6,
      glow: 8,
      main: true,
    });

    for (const [x, y] of TAU_NOISY_DATA) {
      drawGlowDot(g, p.ax.px(x), p.ax.py(y), 4.0, P.lightCyan, {a: p.alpha * 0.78, glow: 3});
    }

    drawSamples2D(g, p.ax, p.curve, {
      color: p.color,
      st: 3.7,
      a: p.alpha * 0.98,
      t: p.tCurve,
      glow: 12,
      main: true,
    });

    safeText(g, p.label, p.cx, 814, 24, 'anchor', {color: p.color, a: p.alpha, weight: 700});
  }
}

// ===========================================================================
// s10 · l03_10_lwr_scope_and_limits (2658f)
// Upper-Left: Extrapolation Uncertainty Fan | Lower-Left: Gaussian vs Compact Triangular Kernel
// Upper-Right: Low-Dim Sweet Spot Scope Map (m vs n) | Lower-Right: True 2D KD-Tree Query Spotlight
// ===========================================================================
const S10_EXTRAP = createAxes2D({x0: 132, y0: 404, x1: 846, y1: 146, xRange: [0.4, 9.4], yRange: [0.6, 5.2]});
const S10_KERN = createAxes2D({x0: 132, y0: 786, x1: 846, y1: 544, xRange: [-2.6, 2.6], yRange: [0, 1.2]});
const S10_SCOPE = createAxes2D({x0: 1030, y0: 404, x1: 1800, y1: 146, xRange: [1.5, 7.5], yRange: [0.2, 3.2]});

function lwrScopeAndLimits(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tExtrap = on(b, 'extrap', 48);
  const tKern = on(b, 'focus', 48);
  const tCost = on(b, 'cost', 46);
  const tLowDim = on(b, 'lowDim', 48);
  const tMillion = on(b, 'million', 48);
  const tKd = on(b, 'kdTree', 48);

  // Subtle vertical center divider
  g.line([920, 104, 920, 836], P.axis, 1.3, intro * 0.52, false, true, true);

  // ---------------- UPPER-LEFT: Extrapolation Uncertainty Fan ----------------
  const extA = Math.max(intro * 0.72, tExtrap);
  safeText(g, 'Extrapolation Limit', 489, 102, 24, 'anchor', {color: P.coral, a: extA, weight: 700});
  drawAxes2D(g, S10_EXTRAP, {
    a: extA * 0.88,
    xTicks: [2, 4, 6, 8],
    yTicks: [1, 3, 5],
    gridAlpha: 0.1,
    main: true,
  });
  g.line([S10_EXTRAP.px(6.0), S10_EXTRAP.y1, S10_EXTRAP.px(6.0), S10_EXTRAP.y0], P.coral, 1.8, extA * 0.72, false, false, true);

  if (tExtrap > 0.02) {
    const xEnd = mix(6.0, 9.15, tExtrap);
    const fanPoly: Point[] = [];
    const upperPts: Point[] = [];
    const lowerPts: Point[] = [];
    const midPts: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const xv = mix(6.0, xEnd, i / 28);
      const dx = xv - 6.0;
      const yBase = 3.65 + 0.28 * dx;
      const spread = 0.24 * dx * dx;
      upperPts.push([S10_EXTRAP.px(xv), Math.max(142, S10_EXTRAP.py(Math.min(5.1, yBase + spread)))]);
      lowerPts.push([S10_EXTRAP.px(xv), Math.min(404, S10_EXTRAP.py(Math.max(0.75, yBase - spread * 0.85)))]);
      midPts.push([S10_EXTRAP.px(xv), S10_EXTRAP.py(Math.min(5.0, yBase))]);
    }
    fanPoly.push(...upperPts, ...[...lowerPts].reverse());
    g.poly(fanPoly, {fill: P.coral, fill2: P.orange, a: tExtrap * 0.86, fillAlpha: 0.22, main: true});
    g.path(upperPts, P.coral, 2.2, tExtrap * 0.88, false, true, 6);
    g.path(lowerPts, P.coral, 2.2, tExtrap * 0.88, false, true, 6);
    g.path(midPts, P.coral, 2.5, tExtrap * 0.92, false, true, 8);
    safeText(g, 'Divergence', S10_EXTRAP.px(7.75), S10_EXTRAP.py(1.45), 21, 'anchor', {color: P.coral, a: tExtrap});
  }

  for (const [x, y] of EXTRAP_DATA) {
    drawGlowDot(g, S10_EXTRAP.px(x), S10_EXTRAP.py(y), 4.9, P.lightCyan, {a: extA * 0.9, glow: 6});
  }
  drawCurve2D(g, S10_EXTRAP, x => solveLWR1D(EXTRAP_DATA, x, 0.85).yHat, {
    steps: 64,
    color: P.green,
    st: 3.5,
    a: extA * 0.96,
    glow: 10,
    xMin: 0.8,
    xMax: 6.0,
    main: true,
  });

  // ---------------- LOWER-LEFT: Gaussian Kernel vs Compact Triangular Kernel ----------------
  const kernA = Math.max(intro * 0.35, tKern);
  safeText(g, 'Kernel Variants', 489, 500, 24, 'anchor', {color: P.cyan, a: kernA, weight: 700});
  drawAxes2D(g, S10_KERN, {
    a: kernA * 0.86,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0, 1],
    gridAlpha: 0.1,
    main: true,
  });
  drawGaussianBell2D(g, S10_KERN, 0, 0.85, 1.0, {
    color: P.gold,
    fill2: P.orange,
    a: kernA * 0.72,
    fillAlpha: 0.14,
    st: 2.6,
    glow: 6,
  });
  const triPts: Point[] = [
    [S10_KERN.px(-2.4), S10_KERN.py(0)],
    [S10_KERN.px(-1.6), S10_KERN.py(0)],
    [S10_KERN.px(0), S10_KERN.py(1.0)],
    [S10_KERN.px(1.6), S10_KERN.py(0)],
    [S10_KERN.px(2.4), S10_KERN.py(0)],
  ];
  g.poly(
    [
      [S10_KERN.px(-1.6), S10_KERN.py(0)],
      [S10_KERN.px(0), S10_KERN.py(1.0)],
      [S10_KERN.px(1.6), S10_KERN.py(0)],
    ],
    {fill: P.cyan, fill2: P.blue, a: kernA * 0.9, fillAlpha: 0.22, main: true},
  );
  g.path(triPts, P.cyan, 3.3, kernA * 0.96, true, false, 10);
  drawGlowDot(g, S10_KERN.px(-1.6), S10_KERN.py(0), 5.2, P.cyan, {a: kernA, glow: 8});
  drawGlowDot(g, S10_KERN.px(1.6), S10_KERN.py(0), 5.2, P.cyan, {a: kernA, glow: 8});
  g.tex(`\\textcolor{${P.cyan}}{w = 0}`, S10_KERN.px(2.02), S10_KERN.py(0.32), 23, 'formula', {a: kernA});

  // ---------------- UPPER-RIGHT: Low-Dim Sweet Spot Scope Map (m vs n) ----------------
  const scopeA = Math.max(intro * 0.32, tCost, tLowDim);
  safeText(g, 'Low-Dim Sweet Spot', 1415, 102, 24, 'anchor', {color: P.green, a: scopeA, weight: 700});
  drawAxes2D(g, S10_SCOPE, {
    a: scopeA * 0.88,
    xTicks: [2, 3, 4, 5, 6, 7],
    yTicks: [0.5, 1.5, 2.5],
    xFmt: v => (v === 2 ? '100' : v === 3 ? '1K' : v === 4 ? '10K' : v === 5 ? '100K' : v === 6 ? '1M' : '10M'),
    yFmt: v => (v === 0.5 ? '2–4' : v === 1.5 ? '30' : '300'),
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`m`, S10_SCOPE.x1 + 14, S10_SCOPE.y0 + 26, 22, 'formula', {color: P.gloss, a: scopeA * 0.9});
  g.tex(`n`, S10_SCOPE.x0 - 38, S10_SCOPE.y1 - 8, 22, 'formula', {color: P.gloss, a: scopeA * 0.9});

  const sweetA = Math.max(scopeA * 0.55, tLowDim);
  const swX0 = S10_SCOPE.px(1.9);
  const swX1 = S10_SCOPE.px(3.85);
  const swY0 = S10_SCOPE.py(1.15);
  const swY1 = S10_SCOPE.py(0.25);
  g.gradRect([swX0, swY0, swX1 - swX0, swY1 - swY0], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: sweetA * 0.84,
    glow: 10,
    main: true,
  });
  safeText(g, 'n = 2, 3, 4 · 100–5K', (swX0 + swX1) * 0.5, (swY0 + swY1) * 0.5, 20, 'anchor', {
    color: P.bg,
    a: sweetA * 0.96,
    weight: 700,
  });

  const kdZoneA = Math.max(scopeA * 0.28, tMillion, tKd);
  const kdX0 = S10_SCOPE.px(5.32);
  const kdX1 = S10_SCOPE.px(7.44);
  g.gradRect([kdX0, swY0, kdX1 - kdX0, swY1 - swY0], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.0,
    a: kdZoneA * 0.8,
    glow: 10,
    main: true,
  });
  safeText(g, '1M–10M · KD-Tree', (kdX0 + kdX1) * 0.5, (swY0 + swY1) * 0.5, 20, 'anchor', {
    color: P.bg,
    a: kdZoneA * 0.96,
    weight: 700,
  });

  // ---------------- LOWER-RIGHT: True 2D KD-Tree Spatial Partition Spotlight ----------------
  const kA = Math.max(intro * 0.32, tMillion, tKd);
  const kx0 = 1030;
  const ky0 = 524;
  const kw = 770;
  const kh = 276;
  const mapX = (u: number) => kx0 + u * kw;
  const mapY = (v: number) => ky0 + (1 - v) * kh;

  safeText(g, 'KD-Tree Scaling', 1415, 496, 24, 'anchor', {color: P.gold, a: kA, weight: 700});
  g.rect([kx0, ky0, kw, kh], P.gloss, 1.8, kA * 0.78, true);

  const [qx, qy] = KD_QUERY;
  const spotA = Math.max(tMillion * 0.55, tKd);
  for (const cell of KD_CELLS) {
    const cx = Math.max(cell.x0, Math.min(cell.x1, qx));
    const cy = Math.max(cell.y0, Math.min(cell.y1, qy));
    const hit = Math.hypot(cx - qx, cy - qy) <= KD_RADIUS;
    if (hit && spotA > 0.01) {
      const rx0 = mapX(cell.x0);
      const rx1 = mapX(cell.x1);
      const ry0 = mapY(cell.y1);
      const ry1 = mapY(cell.y0);
      g.poly(
        [
          [rx0, ry0],
          [rx1, ry0],
          [rx1, ry1],
          [rx0, ry1],
        ],
        {fill: P.gold, fill2: P.green, line: P.gold, st: 1.6, a: spotA * 0.9, fillAlpha: 0.22, glow: 8, main: true},
      );
    }
  }

  for (const sp of KD_SPLITS) {
    const col = sp.axis === 'x' ? P.cyan : P.blue;
    const lw = Math.max(1.1, 2.3 - sp.depth * 0.35);
    if (sp.axis === 'x') {
      g.line([mapX(sp.pos), mapY(sp.min), mapX(sp.pos), mapY(sp.max)], col, lw, kA * 0.68, false, true);
    } else {
      g.line([mapX(sp.min), mapY(sp.pos), mapX(sp.max), mapY(sp.pos)], col, lw, kA * 0.68, false, true);
    }
  }

  for (const [px, py] of KD_POINTS) {
    const dist = Math.hypot(px - qx, py - qy);
    const inBall = dist <= KD_RADIUS;
    const sx = mapX(px);
    const sy = mapY(py);
    const [dimA, litA] = crossfade(inBall ? spotA : 0);
    drawGlowDot(g, sx, sy, 4.0, P.cyan, {a: kA * mix(0.68, 0.22, spotA) * dimA, glow: 3});
    drawGlowDot(g, sx, sy, 6.2, P.green, {a: kA * litA, glow: 12});
  }

  if (spotA > 0.01) {
    const qsx = mapX(qx);
    const qsy = mapY(qy);
    const radPx = KD_RADIUS * kh * 1.12;
    drawRing(g, qsx, qsy, radPx, P.gold, {st: 2.8, a: spotA * 0.94, glow: 14, segs: 40, main: true});
    drawGlowDot(g, qsx, qsy, 7.2, P.gold, {a: spotA, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{x}`, qsx + 18, qsy - 16, 24, 'formula', {a: spotA, glow: 8});
  }

  g.tex(`O(\\log m)\\;\\text{Query}`, 1415, 834, 24, 'formula', {
    color: P.gold,
    a: Math.max(kA * 0.45, spotA),
    write: 1,
  });
}

// ===========================================================================
// Act 1 Registry & Export
// ===========================================================================
const scenes: Record<string, Draw> = {
  l03_01_lecture_roadmap: lectureRoadmap,
  l03_02_nonlinear_feature_dilemma: nonlinearFeatureDilemma,
  l03_03_underfit_overfit_polynomials: underfitOverfitPaper,
  l03_04_parametric_vs_nonparametric: parametricVsNonparametric,
  l03_05_local_neighborhood_intuition: localNeighborhoodIntuition,
  l03_06_weighted_cost_and_kernel: weightedCostAndKernel,
  l03_07_weight_decay_mechanics: weightDecayMechanics,
  l03_08_bell_not_gaussian_pdf: bellNotGaussianPdf,
  l03_09_bandwidth_tau_tradeoff: bandwidthTauTradeoff,
  l03_10_lwr_scope_and_limits: lwrScopeAndLimits,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
