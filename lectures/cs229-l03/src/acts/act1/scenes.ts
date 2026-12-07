// Stanford CS229 L03 · Act 1 (Locally Weighted Regression & Nonparametric Modeling)
// Refined 3B1B Cinema v3 — 100% VISUAL_CONSTITUTION_v3 compliant.
// 10 scenes: Lecture Roadmap, Nonlinear Feature Dilemma, Scholarly Warm Paper Card (#03, Ma & Ng §1.4),
// Parametric vs Nonparametric, Local Neighborhood Spotlight, Weighted Cost & 3D Radial Kernel,
// Signature Sliding Bell & Envelope Sweep, Deterministic Weight vs Gaussian PDF,
// Bandwidth τ Triptych, and Extrapolation / Low-Dim Scope / 2D KD-Tree Query Spotlight.
import {
  drawAxes3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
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
  type Axes2D,
} from '../../kit';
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
// Local Cinema v3 Geometry Helpers (100% PALETTE compliant, zero glass cards)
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

/** Draw an ink-on-paper 2D coordinate plot for archival warm paper cards (#F2F1EC). */
function drawPaperAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    xTicks = [0, 2, 4, 6] as readonly number[],
    yTicks = [0, 1, 2, 3, 4] as readonly number[],
    ink = P.bg,
    muted = P.axis,
  }: {
    a?: number;
    xTicks?: readonly number[];
    yTicks?: readonly number[];
    ink?: string;
    muted?: string;
  } = {},
): void {
  if (a <= 0.005) return;
  // Soft archival grid
  for (const xt of xTicks) {
    if (xt <= ax.xRange[0]) continue;
    const sx = ax.px(xt);
    g.line([sx, ax.y0, sx, ax.y1], muted, 0.9, a * 0.22);
  }
  for (const yt of yTicks) {
    if (yt <= ax.yRange[0]) continue;
    const sy = ax.py(yt);
    g.line([ax.x0, sy, ax.x1, sy], muted, 0.9, a * 0.22);
  }
  // Crisp axes
  g.line([ax.x0, ax.y0, ax.x1 + 10, ax.y0], ink, 2.0, a * 0.88, true, true);
  g.line([ax.x0, ax.y0, ax.x0, ax.y1 - 10], ink, 2.0, a * 0.88, true, true);
  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, ax.y0 - 4, sx, ax.y0 + 4], ink, 1.5, a * 0.78);
    g.text(String(xt), sx, ax.y0 + 22, 20, 'number', {color: muted, a: a * 0.92});
  }
  for (const yt of yTicks) {
    const sy = ax.py(yt);
    g.line([ax.x0 - 4, sy, ax.x0 + 4, sy], ink, 1.5, a * 0.78);
    g.text(String(yt), ax.x0 - 14, sy, 20, 'number', {color: muted, a: a * 0.92, align: 'right'});
  }
}

// ===========================================================================
// s01 · l03_01_lecture_roadmap (1797f)
// Four luminous geometric silhouettes linked by flowing bezier streams on pure black velvet:
// 1. Sliding Bell LWR -> 2. Vertical Gaussian Noise -> 3. Sigmoid S-Curve -> 4. Newton Tangent Ray
// ===========================================================================
function lectureRoadmap(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.6);
  const tPrev = on(b, 'prevLinReg', 42);
  const tFocus = on(b, 'focus', 44);
  const tLwr = on(b, 'lwr', 48);
  const tProb = on(b, 'prob', 48);
  const tLog = on(b, 'logreg', 48);
  const tNewt = on(b, 'newton', 38);

  // Subtle flowing causal stream connecting the four geometric silhouettes
  const nodes: readonly [cx: number, cy: number][] = [
    [275, 455],
    [732, 395],
    [1188, 455],
    [1645, 395],
  ];

  const streamAlphas = [
    Math.max(intro * 0.22, tProb * 0.9),
    Math.max(intro * 0.22, tLog * 0.9),
    Math.max(intro * 0.22, tNewt * 0.9),
  ];
  const streamCols = [P.gold, P.purple, P.cyan];
  for (let i = 0; i < 3; i++) {
    const [x0, y0] = nodes[i];
    const [x1, y1] = nodes[i + 1];
    const p0: Point = [x0 + 148, y0];
    const p1: Point = [x1 - 148, y1];
    const mx = (p0[0] + p1[0]) * 0.5;
    const prog = i === 0 ? Math.max(tFocus * 0.35, tProb) : i === 1 ? Math.max(tFocus * 0.35, tLog) : Math.max(tFocus * 0.35, tNewt);
    g.bezier(p0, [mx, y0], [mx, y1], p1, streamCols[i], {
      st: 2.6,
      a: streamAlphas[i] * 0.78,
      t: clamp(prog),
      arrow: prog > 0.75,
      glow: 10,
      main: true,
    });
  }

  // Subtle baseline anchor ribbon echoing L02 Linear Regression continuity
  const baseHalf = mix(0, 770, Math.max(intro * 0.55, tPrev));
  g.line([960 - baseHalf, 725, 960 + baseHalf, 725], P.axis, 1.4, Math.max(intro * 0.35, tPrev * 0.6), false, true);

  // --- Silhouette 1 (x=275, y=455): Locally Weighted Regression (Sliding Bell + Local Tangent) ---
  {
    const [cx, cy] = nodes[0];
    const a1 = Math.max(intro * 0.32, tPrev * 0.45, tLwr);
    const ax1 = createAxes2D({x0: cx - 132, y0: cy + 92, x1: cx + 132, y1: cy - 92, xRange: [0, 10], yRange: [0.5, 5.2]});
    g.line([ax1.x0, ax1.y0, ax1.x1 + 10, ax1.y0], P.gloss, 1.8, a1 * 0.72, true, true);
    g.line([ax1.x0, ax1.y0, ax1.x0, ax1.y1 - 10], P.gloss, 1.8, a1 * 0.72, true, true);
    // Faint previous global straight line from L02, dimming as LWR illuminates
    const linA = tPrev * (1 - tLwr * 0.72) * 0.65;
    drawCurve2D(g, ax1, x => WAVE_GLOBAL_OLS.intercept + WAVE_GLOBAL_OLS.slope * x, {
      color: P.blue,
      st: 2.0,
      a: linA,
      dashed: true,
      glow: 0,
      main: false,
    });
    // Animated query bell sliding gently
    const xq = 5.2 + 1.8 * Math.sin(b.frame / 72);
    drawGaussianBell2D(g, ax1, xq, 1.25, 2.3, {color: P.gold, fill2: P.orange, a: a1 * 0.85, fillAlpha: 0.22, st: 2.4, glow: 8});
    drawSamples2D(g, ax1, WAVE_LWR_ENVELOPE, {color: P.cyan, st: 3.2, a: a1 * 0.96, t: Math.max(0.35, tLwr), glow: 10, main: true});
    const fit = solveLWR1D(WAVE_DATA, xq, 1.1);
    drawLocalTangent2D(g, ax1, xq, fit.intercept, fit.slope, 1.7, {color: P.green, st: 3.0, a: tLwr * 0.95, glow: 10});
    drawGlowDot(g, ax1.px(xq), ax1.py(fit.yHat), 5.5, P.gold, {a: tLwr, glow: 12});

    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = e^{-\\frac{(x^{(i)}-x)^2}{2\\tau^2}}`, cx, cy - 148, 28, 'formula', {
      a: clamp(tLwr * 1.4),
      write: tLwr,
      glow: 6,
    });
    bilingualAnchor(g, 'Locally Weighted', '局部加权回归', cx, cy + 148, a1, {size: 21, enColor: P.gold, zhColor: P.gloss});
  }

  // --- Silhouette 2 (x=732, y=395): Probabilistic View (Vertical Gaussian Bell Peaks along Line) ---
  {
    const [cx, cy] = nodes[1];
    const a2 = Math.max(intro * 0.28, tFocus * 0.45, tProb);
    const ax2 = createAxes2D({x0: cx - 132, y0: cy + 92, x1: cx + 132, y1: cy - 92, xRange: [0, 6], yRange: [0, 5]});
    g.line([ax2.x0, ax2.y0, ax2.x1 + 10, ax2.y0], P.gloss, 1.8, a2 * 0.72, true, true);
    g.line([ax2.x0, ax2.y0, ax2.x0, ax2.y1 - 10], P.gloss, 1.8, a2 * 0.72, true, true);
    drawCurve2D(g, ax2, x => 0.8 + 0.56 * x, {color: P.cyan, st: 3.0, a: a2 * 0.92, t: Math.max(0.3, tProb), glow: 8, main: true});
    // 3 vertical Gaussian density lobes perched sideways along the regression line
    for (const bx of [1.4, 3.0, 4.6]) {
      const meanY = 0.8 + 0.56 * bx;
      const sx0 = ax2.px(bx);
      const lobePts: Point[] = [];
      for (let k = -24; k <= 24; k++) {
        const dy = (k / 24) * 1.35;
        const pdf = Math.exp(-(dy * dy) / 0.38);
        lobePts.push([sx0 + pdf * 44, ax2.py(meanY + dy)]);
      }
      g.poly([[sx0, ax2.py(meanY - 1.35)], ...lobePts, [sx0, ax2.py(meanY + 1.35)]], {
        fill: P.purple,
        fill2: P.magenta,
        a: a2 * 0.88,
        fillAlpha: 0.28,
        main: true,
      });
      g.path(lobePts, P.purple, 2.4, a2 * 0.95, true, false, 8);
      drawGlowDot(g, sx0, ax2.py(meanY), 4.2, P.white, {a: a2 * 0.9, glow: 6});
    }

    g.tex(`\\textcolor{${P.purple}}{p}(y\\mid x;\\theta) = \\mathcal{N}(\\theta^T x, \\sigma^2)`, cx, cy - 148, 26, 'formula', {
      a: clamp(tProb * 1.4),
      write: tProb,
      glow: 6,
    });
    bilingualAnchor(g, 'Probabilistic View', '概率解释', cx, cy + 148, a2, {size: 21, enColor: P.purple, zhColor: P.gloss});
  }

  // --- Silhouette 3 (x=1188, y=455): Logistic Regression (Sigmoid S-Curve) ---
  {
    const [cx, cy] = nodes[2];
    const a3 = Math.max(intro * 0.28, tFocus * 0.45, tLog);
    const ax3 = createAxes2D({x0: cx - 132, y0: cy + 92, x1: cx + 132, y1: cy - 92, xRange: [-5, 5], yRange: [-0.15, 1.15]});
    g.line([ax3.x0, ax3.py(0), ax3.x1 + 10, ax3.py(0)], P.gloss, 1.6, a3 * 0.72, true, true);
    g.line([ax3.px(0), ax3.y0, ax3.px(0), ax3.y1 - 8], P.gloss, 1.6, a3 * 0.72, true, true);
    g.line([ax3.x0, ax3.py(1), ax3.x1, ax3.py(1)], P.axis, 1.2, a3 * 0.45, false, false, true);
    g.line([ax3.x0, ax3.py(0.5), ax3.x1, ax3.py(0.5)], P.gold, 1.3, a3 * 0.5, false, false, true);
    drawCurve2D(g, ax3, z => 1 / (1 + Math.exp(-z)), {color: P.cyan, st: 3.4, a: a3 * 0.96, t: Math.max(0.3, tLog), glow: 12, main: true});
    // Positive & negative class markers
    for (const px of [1.6, 2.7, 3.8]) drawRing(g, ax3.px(px), ax3.py(1), 6, P.green, {st: 2.4, a: a3 * 0.92, glow: 6});
    for (const nx of [-3.8, -2.6, -1.5]) drawCross(g, ax3.px(nx), ax3.py(0), 6.5, P.coral, {st: 2.4, a: a3 * 0.92, glow: 6});

    g.tex(`g(z) = \\frac{1}{1 + e^{-\\textcolor{${P.cyan}}{z}}}`, cx, cy - 148, 29, 'formula', {
      a: clamp(tLog * 1.4),
      write: tLog,
      glow: 6,
    });
    bilingualAnchor(g, 'Logistic Regression', '逻辑回归', cx, cy + 148, a3, {size: 21, enColor: P.cyan, zhColor: P.gloss});
  }

  // --- Silhouette 4 (x=1645, y=395): Newton's Method (Gold Tangent Shooting to Root) ---
  {
    const [cx, cy] = nodes[3];
    const a4 = Math.max(intro * 0.28, tFocus * 0.45, tNewt);
    const ax4 = createAxes2D({x0: cx - 132, y0: cy + 92, x1: cx + 132, y1: cy - 92, xRange: [0.5, 5.0], yRange: [-1.2, 6.2]});
    g.line([ax4.x0, ax4.py(0), ax4.x1 + 10, ax4.py(0)], P.gloss, 1.8, a4 * 0.78, true, true);
    g.line([ax4.x0, ax4.y0, ax4.x0, ax4.y1 - 8], P.gloss, 1.8, a4 * 0.72, true, true);
    const nf = (x: number) => 0.34 * (x - 1.3) * (x - 1.3) + 0.42 * (x - 1.3);
    drawCurve2D(g, ax4, nf, {color: P.lightCyan, st: 3.0, a: a4 * 0.94, glow: 8, main: true});
    // Tangent ray from x0=4.3 -> x1=2.66 -> root 1.3
    const x0 = 4.3;
    const y0 = nf(x0);
    const df0 = 0.68 * (x0 - 1.3) + 0.42;
    const x1 = x0 - y0 / df0;
    g.line([ax4.px(x0), ax4.py(y0), ax4.px(x1), ax4.py(0)], P.gold, 2.8, a4 * 0.95, true, true, false, 12);
    g.line([ax4.px(x0), ax4.py(0), ax4.px(x0), ax4.py(y0)], P.axis, 1.4, a4 * 0.65, false, false, true);
    drawGlowDot(g, ax4.px(x0), ax4.py(y0), 5.0, P.gold, {a: a4, glow: 10});
    drawGlowDot(g, ax4.px(1.3), ax4.py(0), 6.2, P.green, {a: a4, glow: 12});

    // Late cue (1740/1797): use write: 1 with clean opacity fade so never half-written!
    g.tex(`\\theta := \\theta - \\textcolor{${P.gold}}{H^{-1}}\\nabla\\ell`, cx, cy - 148, 28, 'formula', {
      a: Math.max(tFocus * 0.3, tNewt),
      write: 1,
      glow: 6,
    });
    bilingualAnchor(g, "Newton's Method", '牛顿法', cx, cy + 148, a4, {size: 21, enColor: P.gold, zhColor: P.gloss});
  }

  // Subtle bottom synthesis line (zero "Act" / "Next" labels)
  const botA = Math.max(intro * 0.45, tFocus);
  bilingualAnchor(g, 'Supervised Learning Progression', '监督学习演进脉络', 960, 796, botA, {
    size: 23,
    enColor: P.white,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s02 · l03_02_nonlinear_feature_dilemma (2486f)
// Left: Nonlinear housing scatter -> straight line underfit -> quadratic bends down -> sqrt(x) curve
// Right: Strictly phase-swapped notation, vector x^(i) in R^(n+1), J(theta), and candidate hypotheses
// ===========================================================================
const S02_AX = createAxes2D({
  x0: 138,
  y0: 734,
  x1: 1046,
  y1: 184,
  xRange: [0.2, 5.5],
  yRange: [0.5, 6.2],
});

function nonlinearFeatureDilemma(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
  const intro = b.intro(0.55);
  const tXY = on(b, 'sampleXY', 40);
  const tDummy = on(b, 'dummyX0', 42);
  const tVec = on(b, 'vecN1', 42);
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
  g.tex(`\\textcolor{${P.cyan}}{x}\\;\\text{(ft}^2\\text{)}`, S02_AX.x1 - 12, S02_AX.y0 + 54, 22, 'formula', {
    a: intro * 0.88,
    align: 'right',
  });
  g.tex(`\\textcolor{${P.green}}{y}`, S02_AX.x0 - 44, S02_AX.y1 - 8, 25, 'formula', {a: intro * 0.88});

  // Scatter points appear smoothly
  HOUSING_NONLINEAR.forEach(([x, y], i) => {
    const d = (i / HOUSING_NONLINEAR.length) * 0.45;
    const pa = ease((Math.max(intro * 0.55, tXY) - d * 0.7) / 0.45);
    if (pa <= 0.01) return;
    drawGlowDot(g, S02_AX.px(x), S02_AX.py(y), 5.6, P.lightCyan, {a: pa * 0.94, glow: 8, main: true});
  });

  // 1) Straight line fit (cyan) + coral residuals highlighting underfit when curvedData hits
  const linFadeOut = 1 - tQuad * 0.78;
  const linAlpha = tLin * linFadeOut;
  drawCurve2D(g, S02_AX, housingLinear, {
    color: P.cyan,
    st: 3.4,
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
      g.line([S02_AX.px(x), S02_AX.py(y), S02_AX.px(x), S02_AX.py(yh)], P.coral, 2.2, residA * 0.82, false, false, true);
    }
  }

  // 2) Quadratic parabola (coral) bending downward absurdly at large x
  const quadAlpha = tQuad * (1 - tSqrt * 0.68);
  drawCurve2D(g, S02_AX, housingQuad, {
    color: P.coral,
    st: 3.6,
    a: quadAlpha * 0.96,
    t: tQuad,
    glow: 12,
    xMin: 0.4,
    xMax: 5.35,
    main: true,
  });
  // Highlight absurd downward bend zone at x=4.6..5.35 (fades cleanly to 0 once sqrt arrives)
  const dropHighlightA = tDrop * (1 - tSqrt);
  if (dropHighlightA > 0.01) {
    const bx = S02_AX.px(4.95);
    const by = S02_AX.py(housingQuad(4.95));
    drawRing(g, bx, by, 28, P.coral, {st: 2.6, a: dropHighlightA * 0.9, glow: 12});
    g.line([S02_AX.px(4.2), S02_AX.py(housingQuad(4.2)) - 22, bx + 18, by - 14], P.coral, 2.8, dropHighlightA * 0.92, true, false, false, 10);
    safeText(g, '高面积处下弯', bx - 10, by - 52, 21, 'anchor', {color: P.coral, a: dropHighlightA});
  }

  // 3) Sqrt(x) monotonic curve (emerald green)
  drawCurve2D(g, S02_AX, housingSqrt, {
    color: P.green,
    st: 3.8,
    a: tSqrt * 0.98,
    t: tSqrt,
    glow: 12,
    xMin: 0.4,
    xMax: 5.35,
    main: true,
  });

  // ---------------- RIGHT STAGE: Strictly Phase-Swapped Notation & Hypotheses ----------------
  const rx = 1465;
  // Phase 1 (0..1446): Sample vector x^(i) in R^(n+1) with dummy x_0=1 + linear hypothesis & J(theta)
  // Phase 2 (1446..1776): Curved data -> linear hypothesis inadequate
  // Phase 3 (1776..2172): Quadratic hypothesis with downward bend
  // Phase 4 (2172..2486): Sqrt / Log manual feature dilemma
  const [p1Out, p234In] = phaseSwap(tCurved);
  const [p2Out, p34In] = phaseSwap(tQuad);
  const [p3Out, p4In] = phaseSwap(tSqrt);

  const ph1A = intro * p1Out;
  const ph2A = p234In * p2Out;
  const ph3A = p34In * p3Out;
  const ph4A = p4In;

  // Phase 1: Notation recap
  if (ph1A > 0.01) {
    g.tex(`(\\textcolor{${P.cyan}}{x^{(i)}},\\; \\textcolor{${P.green}}{y^{(i)}})`, rx, 200, 34, 'formula', {
      a: ph1A * Math.max(0.4, tXY),
      write: 1,
      glow: 6,
    });
    // Column vector [1, x_1, x_2]^T
    const vecA = ph1A * Math.max(tDummy, tVec);
    if (vecA > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{x^{(i)}} =`, rx - 160, 355, 32, 'formula', {a: vecA, align: 'right'});
      drawBracket(g, rx - 134, 278, 432, 'left', {color: P.white, a: vecA, st: 2.4});
      drawBracket(g, rx - 14, 278, 432, 'right', {color: P.white, a: vecA, st: 2.4});
      g.tex(`\\textcolor{${P.gold}}{x_0 = 1}`, rx - 74, 312, 26, 'formula', {a: vecA, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{x_1}`, rx - 74, 358, 26, 'formula', {a: vecA});
      g.tex(`\\textcolor{${P.cyan}}{x_2}`, rx - 74, 404, 26, 'formula', {a: vecA});
      g.tex(`\\in \\mathbb{R}^{n+1}`, rx + 12, 355, 32, 'formula', {a: ph1A * tVec, align: 'left'});
      safeText(g, '哑特征截距', rx + 125, 312, 20, 'gloss', {color: P.gold, a: ph1A * tDummy, align: 'left'});
    }
    // Linear hypothesis + J(theta)
    if (tLin > 0.01) {
      g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, rx, 520, 36, 'formula', {
        a: ph1A * clamp(tLin * 1.4),
        write: tLin,
        glow: 8,
      });
    }
    if (tCost > 0.01) {
      g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}\\sum_{i=1}^{m}\\left(h_{\\theta}(x^{(i)}) - \\textcolor{${P.green}}{y^{(i)}}\\right)^2`, rx, 624, 29, 'formula', {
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
    bilingualAnchor(g, 'Nonlinear Trend', '非线性弯曲趋势', rx, 476, ph2A, {
      size: 24,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }

  // Phase 3: Quadratic feature bending down
  if (ph3A > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\theta_0 + \\theta_1 x \\textcolor{${P.coral}}{+ \\theta_2 x^2}`, rx, 370, 36, 'formula', {
      a: ph3A,
      write: 1,
      glow: 8,
    });
    bilingualAnchor(g, 'Quadratic Bending', '二次项高区折返', rx, 476, ph3A, {
      size: 24,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }

  // Phase 4: Sqrt / Log manual feature selection dilemma
  if (ph4A > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(x) = \\theta_0 + \\theta_1 x \\textcolor{${P.green}}{+ \\theta_2 \\sqrt{x}}`, rx, 344, 36, 'formula', {
      a: ph4A,
      write: 1,
      glow: 8,
    });
    g.tex(`x_2 = \\textcolor{${P.green}}{\\sqrt{x}},\\quad \\log x,\\quad x^{2/3}\\;\\cdots`, rx, 444, 31, 'formula', {
      a: ph4A * 0.92,
      write: 1,
    });
    bilingualAnchor(g, 'Feature Engineering', '人工特征构造难题', rx, 548, ph4A, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Subtle right-zone luminous basis comparison strip (gives visual symmetry & clear legend across phases 2-4)
  if (p234In > 0.01) {
    const legY = 668;
    const legA = p234In * 0.92;
    g.line([1160, 616, 1770, 616], P.axis, 1.2, legA * 0.45, false, true);
    // Cyan linear glyph
    g.line([1188, legY + 14, 1252, legY - 14], P.cyan, 3.0, legA * mix(0.95, 0.45, tQuad), false, true, false, 8);
    g.tex(`\\theta_1 x`, 1220, legY + 38, 22, 'formula', {color: P.cyan, a: legA * mix(0.95, 0.55, tQuad)});
    // Coral quadratic bending glyph
    g.bezier([1406, legY + 14], [1448, legY - 26], [1484, legY - 14], [1518, legY + 14], P.coral, {
      st: 3.0,
      a: legA * Math.max(0.28, tQuad * mix(1.0, 0.52, tSqrt)),
      glow: 8,
      main: true,
    });
    g.tex(`\\theta_2 x^2`, 1462, legY + 38, 22, 'formula', {color: P.coral, a: legA * Math.max(0.32, tQuad)});
    // Emerald sqrt concave rising glyph
    g.bezier([1654, legY + 16], [1670, legY - 8], [1706, legY - 16], [1748, legY - 18], P.green, {
      st: 3.2,
      a: legA * Math.max(0.25, tSqrt),
      glow: 10,
      main: true,
    });
    g.tex(`\\theta_2 \\sqrt{x}`, 1702, legY + 38, 22, 'formula', {color: P.green, a: legA * Math.max(0.28, tSqrt)});
  }

  // Subtle bottom legend for active curves
  bilingualAnchor(g, 'Linear vs Nonlinear Basis', '线性与非线性基函数对照', 592, 822, intro * 0.88, {
    size: 22,
    enColor: P.white,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s03 · l03_03_underfit_overfit_polynomials (2493f) — WARM PAPER CARD #1 (#F2F1EC)
// Showcase PNG #1: Scholarly triptych from Ma & Ng, CS229 Notes §1.4 (p. 19)
// x in [0, 7], y in [0, 4.5]: Deg-1 Underfitting | Deg-2 Good Fit | Deg-5 Overfitting
// ===========================================================================
const P19_AX1 = createAxes2D({x0: 210, y0: 668, x1: 602, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});
const P19_AX2 = createAxes2D({x0: 764, y0: 668, x1: 1156, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});
const P19_AX3 = createAxes2D({x0: 1318, y0: 668, x1: 1710, y1: 312, xRange: [0, 7], yRange: [0, 4.5]});

function underfitOverfitPaper(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0022, ampY: 1.0});
  const intro = b.intro(0.55);
  const tAxes = on(b, 'axesRange', 44);
  const tLin = on(b, 'linear', 48);
  const tUnder = on(b, 'underfit', 36);
  const tQuad = on(b, 'quad', 48);
  const tDeg5 = on(b, 'deg5', 52);
  const tOver = on(b, 'overfit', 36);

  // Archival warm paper sheet (#F2F1EC + 1px #C8C6BE border)
  // w = 1664/1920 = 86.7%, h = 748/890 = 84.0% (strictly within [0.48..0.92] x [0.38..0.86], bottom y=830 <= 868)
  const px = 128;
  const py = 82;
  const pw = 1664;
  const ph = 748;
  g.paper([px, py, pw, ph], intro);

  const ink = P.bg;
  const muted = P.axis;

  // Booktabs archival top header inside sheet
  g.line([px + 54, py + 40, px + pw - 54, py + 40], muted, 1.2, intro * 0.42);
  bilingualAnchor(g, 'Polynomial Degree & Generalization', '多项式阶数与泛化权衡', 960, py + 76, intro * 0.96, {
    size: 26,
    enColor: ink,
    zhColor: muted,
    weight: 700,
  });
  g.line([px + 54, py + 110, px + pw - 54, py + 110], muted, 1.1, intro * 0.35);

  // Subtle focus weights: spotlight each panel as narrated, then unite all 3 cleanly after tOver
  const allUnite = onAt(b, 1820, 46);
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
    color: string;
    latex: string;
    en: string;
    zh: string;
    xMin: number;
    xMax: number;
  }[] = [
    {
      ax: P19_AX1,
      cx: 406,
      weight: w1,
      tCurve: tLin,
      tTag: tUnder,
      fn: p19Deg1,
      color: P.blue,
      latex: `y = \\theta_0 + \\theta_1 x`,
      en: 'Underfitting',
      zh: '欠拟合',
      xMin: 0.4,
      xMax: 6.25,
    },
    {
      ax: P19_AX2,
      cx: 960,
      weight: w2,
      tCurve: tQuad,
      tTag: tQuad,
      fn: p19Deg2,
      color: P.green,
      latex: `y = \\theta_0 + \\theta_1 x + \\theta_2 x^2`,
      en: 'Good Fit',
      zh: '恰当拟合',
      xMin: 0.4,
      xMax: 6.55,
    },
    {
      ax: P19_AX3,
      cx: 1514,
      weight: w3,
      tCurve: tDeg5,
      tTag: tOver,
      fn: p19Deg5,
      color: P.coral,
      latex: `y = \\sum_{j=0}^{5} \\theta_j x^j`,
      en: 'Overfitting',
      zh: '过拟合',
      xMin: 0.70,
      xMax: 6.18,
    },
  ];

  // Subtle vertical archival column hairlines between the 3 plots
  g.line([664, 240, 664, 756], muted, 1.0, intro * 0.25, false, false, true);
  g.line([1218, 240, 1218, 756], muted, 1.0, intro * 0.25, false, false, true);

  for (const p of panels) {
    const pa = intro * Math.max(0.38, tAxes) * p.weight;
    // Top polynomial formula in dark crisp scholarly ink
    g.tex(p.latex, p.cx, 250, 26, 'formula', {
      color: ink,
      a: pa * Math.max(0.55, p.tCurve),
      write: 1,
    });

    drawPaperAxes(g, p.ax, {a: pa, xTicks: [0, 2, 4, 6], yTicks: [0, 1, 2, 3, 4]});

    // Plot the exact 6 data points (crisp dark-ink diagonal crosses matching CS229 Notes!)
    for (const [dx, dy] of NOTES_P19_POINTS) {
      drawCross(g, p.ax.px(dx), p.ax.py(dy), 7.5, ink, {st: 2.6, a: pa * 0.92, glow: 0});
    }

    // Exact fitted curve
    if (p.tCurve > 0.01) {
      drawCurve2D(g, p.ax, p.fn, {
        steps: 140,
        color: p.color,
        st: 3.4,
        a: pa * clamp(p.tCurve * 1.3),
        t: p.tCurve,
        glow: 0,
        xMin: p.xMin,
        xMax: p.xMax,
        main: true,
      });
    }

    // Bottom bilingual diagnosis label
    bilingualAnchor(g, p.en, p.zh, p.cx, 738, intro * Math.max(0.28, p.tTag) * p.weight, {
      size: 22,
      enColor: p.color,
      zhColor: ink,
      weight: 700,
    });
  }

  // Bottom archival hairline & exact CS229 scholarly attribution
  g.line([px + 54, py + ph - 52, px + pw - 54, py + ph - 52], muted, 1.0, intro * 0.35);
  g.text('Ma & Ng, CS229 Notes §1.4', px + pw - 56, py + ph - 26, 19, 'source', {
    color: muted,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s04 · l03_04_parametric_vs_nonparametric (1940f)
// Left: Parametric (dataset compresses via zoomRibbon into n+1 gold pearls -> dataset discarded, predictions run)
// Right: Nonparametric (full real scatter + numeric rows stay luminous & scale linearly with m)
// ===========================================================================
function parametricVsNonparametric(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5});
  const intro = b.intro(0.55);
  const tTerms = on(b, 'terms', 42);
  const tFix = on(b, 'paramFix', 48);
  const tDiscard = on(b, 'focus', 52);
  const tPred = on(b, 'paramPredict', 44);
  const tNonP = on(b, 'nonparam', 48);
  const tKeep = on(b, 'keepData', 48);
  const tLinM = on(b, 'linearM', 44);

  // Subtle center vertical dashed hairline
  g.line([960, 118, 960, 818], P.axis, 1.5, intro * 0.62, false, true, true);

  // ---------------- LEFT HALF: Parametric Learning ----------------
  const leftA = Math.max(intro * 0.55, tTerms);
  bilingualAnchor(g, 'Parametric Learning', '参数学习', 480, 118, leftA, {
    size: 26,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });

  // Mini training dataset scatter plot (x: 205..755, y: 184..408) — fades away cleanly when discarded!
  const dsKeepA = leftA * (1 - tDiscard * 0.96);
  const axL = createAxes2D({x0: 230, y0: 396, x1: 730, y1: 192, xRange: [0, 1], yRange: [0, 1]});
  if (dsKeepA > 0.01) {
    g.line([axL.x0, axL.y0, axL.x1 + 8, axL.y0], P.gloss, 1.8, dsKeepA * 0.72, true, true);
    g.line([axL.x0, axL.y0, axL.x0, axL.y1 - 8], P.gloss, 1.8, dsKeepA * 0.72, true, true);
    for (const [ux, uy] of S04_SCATTER) {
      drawGlowDot(g, axL.px(ux), axL.py(uy), 4.6, P.cyan, {a: dsKeepA * 0.9, glow: 6, main: true});
    }
    drawCurve2D(g, axL, x => 0.17 + 0.72 * x, {color: P.gold, st: 2.6, a: dsKeepA * tFix, glow: 8, main: false});
    safeText(g, 'Training Set (m samples)', 480, 174, 20, 'gloss', {color: P.lightCyan, a: dsKeepA * 0.9});
  }
  // Clean borderless floating status once dataset dissolves (zero placeholder rectangle!)
  if (tDiscard > 0.05) {
    const ghostA = ease((tDiscard - 0.15) / 0.85);
    bilingualAnchor(g, 'Dataset Discarded', '训练集可安全丢弃', 480, 294, ghostA * 0.88, {
      size: 22,
      enColor: P.gloss,
      zhColor: P.axis,
    });
  }

  // Luminous funnel zoomRibbon compressing data -> fixed n+1 gold pearls
  const ribbonA = tFix * (1 - tDiscard * 0.72);
  if (ribbonA > 0.01) {
    g.zoomRibbon([260, 700, 412], [320, 640, 500], P.cyan, {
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
      g.tex('\\cdots', 585, 540, 28, 'formula', {color: P.gold, a: pearlA * 0.9});
    }
    drawRing(g, px, 540, 30, P.gold, {st: 2.6, a: pearlA * 0.95, glow: 12, main: true});
    g.tex(pearlTex[idx], px, 540, 26, 'formula', {color: P.gold, a: pearlA});
  });

  // Independent prediction arrow running solely from theta
  if (tPred > 0.01) {
    g.bezier([480, 584], [480, 624], [480, 634], [480, 670], P.green, {
      st: 3.0,
      a: tPred * 0.92,
      t: tPred,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 480, 712, 32, 'formula', {
      a: tPred,
      write: 1,
      glow: 8,
    });
  }
  texWithGloss(g, '固定存储', `O(\\textcolor{${P.gold}}{n + 1})`, 480, 786, 22, {
    texSize: 27,
    glossColor: P.gloss,
    texColor: P.white,
    a: Math.max(tFix * 0.5, tPred),
  });

  // ---------------- RIGHT HALF: Nonparametric Learning ----------------
  const rightA = Math.max(intro * 0.28, tNonP);
  bilingualAnchor(g, 'Nonparametric Learning', '非参数学习', 1440, 118, rightA, {
    size: 26,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });

  // Persistent expanding training set (scales visually as m grows!)
  const growU = ease((b.frame - 1560) / 300);
  const expandX = mix(1560, 1790, Math.max(tKeep * 0.45, growU));
  const axR = createAxes2D({x0: 1085, y0: 545, x1: expandX, y1: 210, xRange: [0, 10], yRange: [0.5, 5.2]});
  g.line([axR.x0, axR.y0, axR.x1 + 10, axR.y0], P.gloss, 2.0, rightA * 0.85, true, true);
  g.line([axR.x0, axR.y0, axR.x0, axR.y1 - 10], P.gloss, 2.0, rightA * 0.85, true, true);

  // Subtle glowing retention perimeter bracket (NOT a grey box: live point cloud with query rays)
  const qx = 5.4 + 1.6 * Math.sin(b.frame / 64);
  drawGaussianBell2D(g, axR, qx, 1.15, 2.4, {color: P.gold, fill2: P.orange, a: rightA * 0.85, fillAlpha: 0.2, st: 2.6, glow: 8, main: true});

  WAVE_DATA.forEach(([x, y], i) => {
    const visibleRatio = mix(0.55, 1.0, Math.max(tKeep * 0.5, growU));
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
    // Live query attention rays from query x to retained training points
    const rayA = tKeep * ease((w - 0.18) / 0.45) * 0.52;
    if (rayA > 0.01) {
      g.line([axR.px(qx), axR.y0 + 36, sx, sy], P.gold, 1.4, rayA, false, false, true);
    }
  });

  // Live query node feeding directly into full retained dataset
  const qFit = solveLWR1D(WAVE_DATA, qx, 1.15);
  drawLocalTangent2D(g, axR, qx, qFit.intercept, qFit.slope, 1.6, {color: P.green, st: 3.2, a: rightA * 0.94, glow: 10});
  drawGlowDot(g, axR.px(qx), axR.y0 + 36, 7.0, P.gold, {a: rightA, glow: 12});
  g.tex(`\\textcolor{${P.gold}}{x_{\\text{query}}}`, axR.px(qx) + 18, axR.y0 + 38, 24, 'formula', {a: rightA, align: 'left'});

  // Storage growth bar (g.gradRect) directly illustrating O(m) linear memory scaling
  const barA = Math.max(tKeep * 0.65, tLinM);
  if (barA > 0.01) {
    const barW = mix(180, 620, Math.max(tKeep * 0.35, growU));
    g.gradRect([1085, 650, barW, 34], P.gold, P.orange, {dir: 'x', line: P.gold, st: 1.4, a: barA * 0.9, glow: 8, main: true});
    const mCount = Math.round(mix(200, 5000, Math.max(tKeep * 0.35, growU)));
    safeText(g, `m = ${mCount.toLocaleString('en-US')}`, 1085 + barW + 18, 667, 22, 'number', {
      color: P.gold,
      a: barA,
      align: 'left',
    });
  }

  texWithGloss(g, '线性存储', `O(\\textcolor{${P.gold}}{m})`, 1440, 786, 22, {
    texSize: 27,
    glossColor: P.gloss,
    texColor: P.white,
    a: Math.max(rightA * 0.55, tKeep),
  });
}

// ===========================================================================
// s05 · l03_05_local_neighborhood_intuition (1931f) — SHOWCASE PNG #2
// Sliding LWR Gaussian Bell Window & Local Tangent Line (x_A emerald -> glides -> x_B coral)
// ===========================================================================
const S05_AX = createAxes2D({
  x0: 156,
  y0: 746,
  x1: 1764,
  y1: 196,
  xRange: [0.1, 10.0],
  yRange: [0.6, 5.4],
});

function localNeighborhoodIntuition(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0032, ampY: 1.5});
  const intro = b.intro(0.55);
  const tGlobal = on(b, 'globalLin', 48);
  const tQuery = on(b, 'focus', 48);
  const tLocal = on(b, 'localFocus', 48);
  const tGreen = on(b, 'greenFit', 46);
  const tMove = on(b, 'moveQuery', 110);
  const tCoral = on(b, 'coralFit', 44);

  const xA = 2.85;
  const xB = 7.35;
  const tau = 0.95;
  const xCur = mix(xA, xB, tMove);

  // Top floating formula: strictly phase-swapped from global linear to local query prediction
  const [globOut, locIn] = phaseSwap(tQuery);
  if (tGlobal * globOut > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 108, 38, 'formula', {
      a: tGlobal * globOut,
      write: 1,
      glow: 8,
    });
  }
  if (locIn > 0.01) {
    g.tex(`\\hat{y}(\\textcolor{${P.gold}}{x}) = \\theta(\\textcolor{${P.gold}}{x})^T x,\\quad \\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(x^{(i)}-x)^2}{2\\tau^2}\\right)`, 960, 108, 33, 'formula', {
      a: locIn * 0.96,
      write: 1,
      glow: 6,
    });
  }

  // Heroic wide 2D coordinate stage
  drawAxes2D(g, S05_AX, {
    a: intro * 0.94,
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.11,
    main: true,
  });

  // 1) Global rigid OLS straight line (dims to subtle 0.18 ghost once LWR spotlight opens)
  const globLineA = tGlobal * mix(0.92, 0.20, tQuery);
  drawCurve2D(g, S05_AX, x => WAVE_GLOBAL_OLS.intercept + WAVE_GLOBAL_OLS.slope * x, {
    color: P.blue,
    st: 3.0,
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
    drawGaussianBell2D(g, S05_AX, xCur, tau, 2.95, {
      color: P.gold,
      fill2: P.orange,
      a: bellA * 0.92,
      fillAlpha: 0.22,
      st: 3.2,
      glow: 12,
      main: true,
    });
  }

  // 3) Nonlinear scatter points: locally illuminated inside Gaussian window, dimmed outside!
  const spotStrength = Math.max(tQuery * 0.4, tLocal);
  WAVE_DATA.forEach(([x, y], i) => {
    const d = (i / WAVE_DATA.length) * 0.35;
    const appear = ease((intro - d * 0.65) / 0.45);
    if (appear <= 0.01) return;
    const w = lwrWeight(x, xCur, tau);
    const sx = S05_AX.px(x);
    const sy = S05_AX.py(y);
    const baseAlpha = mix(0.88, mix(0.20, 1.0, w), spotStrength);
    const r = mix(5.5, mix(4.2, 8.2, w), spotStrength);
    // Smooth dual-layer color crossfade (cyan -> gold) based on local weight!
    const [cA, gA] = crossfade(spotStrength * w);
    drawGlowDot(g, sx, sy, r, P.cyan, {a: appear * baseAlpha * cA, glow: 6, main: true});
    drawGlowDot(g, sx, sy, r, P.gold, {a: appear * baseAlpha * gA, glow: 14, main: true});
  });

  // 4) Preserved ghost of first emerald green local tangent at xA once cursor glides to xB
  const fitA = solveLWR1D(WAVE_DATA, xA, tau);
  if (tMove > 0.15) {
    const ghostA = ease((tMove - 0.15) / 0.5) * 0.36;
    drawLocalTangent2D(g, S05_AX, xA, fitA.intercept, fitA.slope, 1.95, {
      color: P.green,
      st: 3.0,
      a: ghostA,
      glow: 6,
      main: false,
    });
    drawGlowDot(g, S05_AX.px(xA), S05_AX.py(fitA.yHat), 6.0, P.green, {a: ghostA * 1.4, glow: 8});
  }

  // 5) Active live local linear tangent (smooth crossfade: emerald green at xA -> coral at xB!)
  const fitCur = solveLWR1D(WAVE_DATA, xCur, tau);
  const [greenA, coralA] = crossfade(tCoral);
  const tanA = tGreen;
  if (tanA > 0.01) {
    drawLocalTangent2D(g, S05_AX, xCur, fitCur.intercept, fitCur.slope, 2.05, {
      color: P.green,
      st: 4.2,
      a: tanA * greenA * 0.98,
      t: tGreen,
      glow: 14,
      main: true,
    });
    drawLocalTangent2D(g, S05_AX, xCur, fitCur.intercept, fitCur.slope, 2.05, {
      color: P.coral,
      st: 4.2,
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
    // Query label moving smoothly beneath x-axis
    g.tex(`\\textcolor{${P.gold}}{x}`, S05_AX.px(xCur), S05_AX.y0 + 54, 28, 'formula', {
      a: tQuery,
      glow: 8,
    });
  }

  // Bottom understated bilingual anchor
  bilingualAnchor(g, 'Local Neighborhood & Tangent Fit', '局部邻域与局部线性拟合', 960, 836, Math.max(intro * 0.45, tQuery), {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s06 · l03_06_weighted_cost_and_kernel (1879f)
// Top: Single-call color-coded WLS objective & output h_theta(x) = theta^T x
// Bottom-Left: 1D bell -> morphs/blooms into true cinema3d.ts 3D radial 2-feature Gaussian bell surface!
// Bottom-Right: 1D Gaussian kernel w^(i) -> vector inner-product generalization (x^(i)-x)^T(x^(i)-x)
// ===========================================================================
function weightedCostAndKernel(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4});
  const intro = b.intro(0.55);
  const tMin = on(b, 'queryMin', 44);
  const tWls = on(b, 'wlsSum', 54);
  const tOut = on(b, 'outputPred', 46);
  const tKern = on(b, 'kernelExp', 52);
  const tVec = on(b, 'vecNorm', 52);

  // ---------------- TOP HERO: Single-Call Color-Coded WLS Objective ----------------
  // Clean mutually exclusive handoff: intro anchor fades to 0 by f=512 before WLS writes at f=522
  const preWlsA = intro * (1 - onAt(b, 468, 44));
  if (preWlsA > 0.01) {
    bilingualAnchor(g, 'Weighted Least Squares', '加权最小二乘', 960, 154, preWlsA, {
      size: 28,
      enColor: P.gold,
      zhColor: P.white,
    });
  }
  if (tWls > 0.01) {
    g.tex(`\\min_{\\textcolor{${P.gold}}{\\theta}} \\sum_{i=1}^{m} \\textcolor{${P.gold}}{w^{(i)}} \\left(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}}\\right)^2`, 960, 154, 44, 'formula', {
      a: clamp(tWls * 1.4),
      write: tWls,
      glow: 8,
    });
  }

  // Output prediction formula cleanly underneath top objective
  if (tOut > 0.01) {
    g.tex(`\\text{Output}\\;\\; h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 268, 33, 'formula', {
      a: clamp(tOut * 1.4),
      write: tOut,
      glow: 6,
    });
  }

  // Subtle horizontal hairline divider separating objective from kernel apparatus
  g.line([160, 332, 1760, 332], P.axis, 1.2, Math.max(intro * 0.35, tMin * 0.6), false, true);

  // ---------------- BOTTOM-LEFT: 1D Distance Gauge -> True 3D Radial Kernel Surface (cinema3d.ts) ----------------
  const [d1Out, d3In] = phaseSwap(tVec);
  const ax1d = createAxes2D({x0: 152, y0: 726, x1: 842, y1: 422, xRange: [-3.2, 3.2], yRange: [0, 1.25]});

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
      st: 3.4,
      glow: 12,
      main: true,
    });
    // Live distance bracket showing |x^(i) - x|
    const sampleX = 1.25;
    const sampleW = lwrWeight(sampleX, 0, 1.0);
    g.line([ax1d.px(0), ax1d.y0 - 16, ax1d.px(sampleX), ax1d.y0 - 16], P.cyan, 2.8, a1d * 0.92, true, false, false, 8);
    g.line([ax1d.px(sampleX), ax1d.y0, ax1d.px(sampleX), ax1d.py(sampleW)], P.gold, 2.4, a1d * 0.9, false, false, true);
    drawGlowDot(g, ax1d.px(sampleX), ax1d.py(sampleW), 6.5, P.gold, {a: a1d, glow: 12});
    g.tex(`\\textcolor{${P.cyan}}{x^{(i)}-x}`, ax1d.px(sampleX * 0.52), ax1d.y0 - 40, 23, 'formula', {a: a1d});
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}}`, ax1d.px(sampleX) + 38, ax1d.py(sampleW) - 10, 25, 'formula', {a: a1d});
  }

  // True 3D radial bell surface w(x_1, x_2) = exp(-||x^(i)-x||^2 / (2 tau^2)) when vecNorm triggers!
  if (d3In > 0.01) {
    const yaw = -0.68 + 0.16 * Math.sin(b.frame / 95);
    const cam = makeCam3D({
      yaw,
      pitch: 0.48,
      dist: 6.2,
      cx: 505,
      cy: 526,
      scale: 525,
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
      a: d3In * 0.36,
      borderAlpha: d3In * 0.8,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.0, 2.0],
      yRange: [-2.0, 2.0],
      zRange: [0, 1.55],
      origin: [-2.0, -2.0, 0],
      ticks: 4,
      color: P.gloss,
      a: d3In * 0.82,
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
        wireSt: 0.65,
        a: d3In * 0.78,
        shadeStrength: 0.5,
        yMaxScreen: 760,
        main: true,
      },
    );
    const peakP = cam.project([0, 0, 1.42]);
    if (peakP.visible) {
      drawGlowDot(g, peakP.x, peakP.y, 6.0, P.white, {a: d3In, glow: 12});
    }
    bilingualAnchor(g, 'Radial Vector Kernel', '高维径向权重曲面', 505, 796, d3In, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  } else {
    bilingualAnchor(g, '1D Weight Kernel', '一维指数权重核', 505, 796, Math.max(intro * 0.45, tKern) * d1Out, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // ---------------- BOTTOM-RIGHT: 1D Exponential Kernel & Vector Inner-Product Promotion ----------------
  const rx = 1365;
  if (tKern > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - x)^2}{2\\textcolor{${P.gold}}{\\tau}^2}\\right)`, rx, 482, 39, 'formula', {
      a: clamp(tKern * 1.4),
      write: tKern,
      glow: 8,
    });
  }

  if (tVec > 0.01) {
    g.bezier([rx, 558], [rx, 588], [rx, 598], [rx, 622], P.cyan, {
      st: 2.8,
      a: tVec * 0.9,
      t: tVec,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - x)^T (\\textcolor{${P.cyan}}{x^{(i)}} - x)}{2\\textcolor{${P.gold}}{\\tau}^2}\\right)`, rx, 696, 36, 'formula', {
      a: clamp(tVec * 1.4),
      write: tVec,
      glow: 8,
    });
    bilingualAnchor(g, 'Vector Norm Generalization', '高维欧氏距离平方推广', rx, 796, tVec, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s07 · l03_07_weight_decay_mechanics (2124f) — SIGNATURE SWEEPING ENVELOPE APPARATUS
// Top: Formula + Near vs Far exact weight readouts
// Middle: Sliding Gaussian bell + real-time local tangent + weaving glowing nonlinear envelope
// Bottom: 1-to-1 aligned live g.gradRect weight bars w^(i) in [0, 1] directly under every point!
// ===========================================================================
const S07_PLOT = createAxes2D({
  x0: 162,
  y0: 576,
  x1: 1758,
  y1: 236,
  xRange: [0.1, 10.0],
  yRange: [0.6, 5.4],
});
const S07_BARS = createAxes2D({
  x0: 162,
  y0: 766,
  x1: 1758,
  y1: 632,
  xRange: [0.1, 10.0],
  yRange: [0, 1.05],
});

function weightDecayMechanics(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0028, ampY: 1.2});
  const intro = b.intro(0.55);
  const tQuery = on(b, 'queryPos', 44);
  const tNear = on(b, 'nearPoint', 44);
  const tFar = on(b, 'focus', 46);
  const tZero = on(b, 'farZero', 44);
  const tSlope = on(b, 'localSlope', 44);
  const tSweep = on(b, 'sweepCurve', 260); // smooth continuous sweep across the entire plot!

  const tau = 0.85;
  // Query position: rests cleanly at x=3.20 during Near/Far explanation, then glides smoothly 1.05 -> 9.15 during sweep!
  const xPre = mix(3.20, 1.05, ease((b.frame - 1720) / 86));
  const xq = b.frame < 1806 ? xPre : mix(1.05, 9.15, tSweep);

  // ---------------- TOP BAND: Formula & Strictly Phase-Swapped Near/Far Mechanics ----------------
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(\\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.gold}}{x})^2}{2\\tau^2}\\right)`, 520, 132, 35, 'formula', {
    a: Math.max(intro * 0.85, tQuery),
    write: 1,
    glow: 6,
  });

  const [nearOut, farEnvIn] = phaseSwap(tFar);
  const [farOut, envIn] = phaseSwap(tSlope);
  const nearA = tNear * nearOut;
  const farA = farEnvIn * farOut;
  const envA = envIn;

  if (nearA > 0.01) {
    g.tex(`|\\textcolor{${P.cyan}}{x^{(i)}}-\\textcolor{${P.gold}}{x}| \\approx 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{w^{(i)}} \\approx e^0 = 1`, 1365, 132, 32, 'formula', {
      a: nearA,
      write: 1,
      glow: 8,
    });
  }
  if (farA > 0.01) {
    g.tex(`|\\textcolor{${P.cyan}}{x^{(i)}}-\\textcolor{${P.gold}}{x}| \\gg \\tau \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{w^{(i)}} \\approx 0`, 1365, 132, 32, 'formula', {
      a: farA * Math.max(0.55, tZero),
      write: 1,
      glow: 8,
    });
  }
  if (envA > 0.01) {
    g.tex(`\\hat{y}(\\textcolor{${P.gold}}{x}) \\;\\longrightarrow\\; \\text{Smooth Nonlinear Envelope}`, 1365, 132, 30, 'formula', {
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

  // Translucent sliding golden Gaussian bell
  drawGaussianBell2D(g, S07_PLOT, xq, tau, 3.1, {
    color: P.gold,
    fill2: P.orange,
    a: intro * 0.9,
    fillAlpha: 0.22,
    st: 3.0,
    glow: 10,
    main: true,
  });

  // Weaving nonlinear LWR envelope curve trailing smoothly behind xq during sweep!
  if (tSweep > 0.01) {
    const sweepRatio = clamp((xq - 0.55) / (9.48 - 0.55));
    drawSamples2D(g, S07_PLOT, WAVE_LWR_ENVELOPE, {
      color: P.cyan,
      st: 3.8,
      a: clamp(tSweep * 4) * 0.96,
      t: sweepRatio,
      glow: 14,
      main: true,
    });
  }

  // Live local tangent line computed via exact solveLWR1D
  const fit = solveLWR1D(WAVE_DATA, xq, tau);
  drawLocalTangent2D(g, S07_PLOT, xq, fit.intercept, fit.slope, 1.55, {
    color: P.green,
    st: 3.8,
    a: intro * 0.96,
    glow: 12,
    main: true,
  });

  // Scatter points & 1-to-1 aligned bottom weight spectrum bars!
  drawAxes2D(g, S07_BARS, {
    a: intro * 0.85,
    xTicks: [],
    yTicks: [0, 1],
    gridAlpha: 0.08,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}}`, S07_BARS.x0 - 44, (S07_BARS.y0 + S07_BARS.y1) * 0.5, 24, 'formula', {
    a: intro * 0.92,
  });

  // Vertical query laser line bridging top plot and bottom weight spectrum
  const qScreenX = S07_PLOT.px(xq);
  g.line([qScreenX, S07_PLOT.y1 + 12, qScreenX, S07_BARS.y0], P.gold, 2.0, intro * 0.72, false, false, true, 8);
  drawRing(g, qScreenX, S07_PLOT.py(fit.yHat), 10.5, P.gold, {st: 2.8, a: intro, glow: 12});
  g.dot(qScreenX, S07_PLOT.py(fit.yHat), 4.2, P.white, intro, false, 6);

  WAVE_DATA.forEach(([x, y]) => {
    const w = lwrWeight(x, xq, tau);
    const sx = S07_PLOT.px(x);
    const sy = S07_PLOT.py(y);
    const [cA, gA] = crossfade(w);
    const ptA = mix(0.22, 1.0, w);
    const r = mix(4.2, 7.6, w);
    drawGlowDot(g, sx, sy, r, P.cyan, {a: intro * ptA * cA, glow: 4});
    drawGlowDot(g, sx, sy, r, P.gold, {a: intro * ptA * gA, glow: 12});

    // Bottom aligned weight bar (g.gradRect) height = exact w^(i) in [0, 1] with smooth color crossfade!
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
    safeText(g, 'w ≈ 1.00', nx, ny - 34, 21, 'number', {color: P.gold, a: nearA});
  }
  if (farA > 0.02) {
    const fx = S07_PLOT.px(8.52);
    const fy = S07_PLOT.py(3.38);
    drawRing(g, fx, fy, 18, P.coral, {st: 2.6, a: farA, glow: 12});
    safeText(g, 'w ≈ 0.00', fx, fy - 34, 21, 'number', {color: P.coral, a: farA});
  }

  bilingualAnchor(g, 'Distance-Based Weight Filtering & Envelope', '距离衰减滤波与非线性包络', 960, 834, intro * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s08 · l03_08_bell_not_gaussian_pdf (1801f)
// Symmetrical Mathematical Contrast:
// Left (Gold): LWR Deterministic Weight w^(i) peaking at 1.0, integral = sqrt(2*pi)*tau != 1
// Right (Purple): True Gaussian PDF p(eps) with 1/(sqrt(2*pi)*sigma), integral strictly = 1
// ===========================================================================
const S08_AX_L = createAxes2D({x0: 144, y0: 668, x1: 866, y1: 318, xRange: [-3.5, 3.5], yRange: [0, 1.22]});
const S08_AX_R = createAxes2D({x0: 1054, y0: 668, x1: 1776, y1: 318, xRange: [-3.5, 3.5], yRange: [0, 1.22]});

function bellNotGaussianPdf(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4});
  const intro = b.intro(0.55);
  const tPeak = on(b, 'bellPeak', 44);
  const tNotG = on(b, 'focus', 46);
  const tTrue = on(b, 'trueGauss', 48);
  const tArea1 = on(b, 'areaOne', 44);
  const tNot1 = on(b, 'notAreaOne', 44);
  const tDet = on(b, 'detWeight', 42);

  // Gentle synchronized width breathing so viewer SEES:
  // Left curve keeps peak FIXED at 1.0 (area changes!), Right curve scales peak inversely so area stays FIXED at 1.0!
  const breath = 1.0 + 0.24 * Math.sin(b.frame / 76);
  const tauLive = 1.05 * breath;
  const sigLive = 0.85 * breath;

  // Central divider & glowing coral != symbol
  g.line([960, 128, 960, 786], P.axis, 1.4, intro * 0.55, false, true, true);
  if (tNotG > 0.01) {
    drawRing(g, 960, 492, 34, P.coral, {st: 2.8, a: tNotG * 0.92, glow: 14, main: true});
    g.tex(`\\textcolor{${P.coral}}{\\neq}`, 960, 492, 42, 'formula', {a: tNotG, glow: 10});
  }

  // ---------------- LEFT: LWR Deterministic Weight w^(i) ----------------
  const leftA = Math.max(intro * 0.72, tPeak);
  g.tex(`\\textcolor{${P.gold}}{w^{(i)}} = \\exp\\!\\left(-\\frac{(x^{(i)}-x)^2}{2\\tau^2}\\right)`, 505, 172, 34, 'formula', {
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
  // Peak = 1.0 dashed golden ceiling
  g.line([S08_AX_L.x0, S08_AX_L.py(1.0), S08_AX_L.x1, S08_AX_L.py(1.0)], P.gold, 1.8, tPeak * 0.78, false, false, true);
  drawGaussianBell2D(g, S08_AX_L, 0, tauLive, 1.0, {
    color: P.gold,
    fill2: P.orange,
    a: leftA * 0.95,
    fillAlpha: 0.24,
    st: 3.6,
    glow: 12,
    main: true,
  });
  drawGlowDot(g, S08_AX_L.px(0), S08_AX_L.py(1.0), 6.2, P.gold, {a: tPeak, glow: 12});
  safeText(g, 'Peak = 1.0', S08_AX_L.px(0) + 18, S08_AX_L.py(1.0) - 24, 21, 'number', {
    color: P.gold,
    a: tPeak * 0.94,
    align: 'left',
  });

  // Area != 1 formula cleanly nested inside tall golden bell base
  if (tNot1 > 0.01) {
    g.tex(`\\int w(u)\\,du = \\sqrt{2\\pi}\\,\\tau \\textcolor{${P.coral}}{\\neq 1}`, 505, 606, 25, 'formula', {
      a: clamp(tNot1 * 1.4),
      write: tNot1,
      glow: 6,
    });
  }
  bilingualAnchor(g, 'Deterministic Weight', '确定性加权系数', 505, 756, Math.max(leftA * 0.65, tDet), {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, 'w ∈ (0, 1] · Not a Random Variable', 505, 804, 20, 'gloss', {
    color: P.gloss,
    a: Math.max(tNot1 * 0.65, tDet),
  });

  // ---------------- RIGHT: True Gaussian Probability Density Function ----------------
  const rightA = Math.max(intro * 0.3, tTrue);
  g.tex(`\\textcolor{${P.purple}}{p(\\varepsilon)} = \\textcolor{${P.cyan}}{\\frac{1}{\\sqrt{2\\pi}\\,\\sigma}} \\exp\\!\\left(-\\frac{\\varepsilon^2}{2\\sigma^2}\\right)`, 1415, 172, 33, 'formula', {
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
    a: rightA * 0.95,
    fillAlpha: 0.28,
    st: 3.6,
    glow: 12,
    main: true,
  });
  drawGlowDot(g, S08_AX_R.px(0), S08_AX_R.py(pdfPeak), 5.8, P.purple, {a: rightA, glow: 10});
  safeText(g, `Peak = ${pdfPeak.toFixed(2)}`, S08_AX_R.px(0) + 18, S08_AX_R.py(pdfPeak) - 24, 21, 'number', {
    color: P.purple,
    a: rightA * 0.94,
    align: 'left',
  });

  // Area == 1 formula hovering cleanly in open space above the low PDF bell with a delicate pointer (zero curve graze!)
  if (tArea1 > 0.01) {
    g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{p(\\varepsilon)}\\,d\\varepsilon = \\textcolor{${P.green}}{1}`, 1415, 408, 28, 'formula', {
      a: clamp(tArea1 * 1.4),
      write: tArea1,
      glow: 8,
    });
    g.line([1415, 452, 1415, S08_AX_R.py(pdfPeak) - 46], P.purple, 1.8, tArea1 * 0.65, true, false, true);
  }
  bilingualAnchor(g, 'Gaussian PDF', '高斯概率密度函数', 1415, 756, rightA, {
    size: 24,
    enColor: P.purple,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, 'Normalized Density · Area = 1', 1415, 804, 20, 'gloss', {
    color: P.gloss,
    a: Math.max(rightA * 0.4, tArea1),
  });
}

// ===========================================================================
// s09 · l03_09_bandwidth_tau_tradeoff (1951f) — SHOWCASE PNG #3
// Bandwidth τ Triptych: Continuous τ slider + 3 synchronized live-computed LWR regimes
// Left: Large τ=3.2 (Over-Smoothing) | Center: Optimal τ=0.85 (Balanced Fit) | Right: Small τ=0.22 (Jagged Overfit)
// ===========================================================================
const S09_AX_L = createAxes2D({x0: 112, y0: 716, x1: 604, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});
const S09_AX_C = createAxes2D({x0: 714, y0: 716, x1: 1206, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});
const S09_AX_R = createAxes2D({x0: 1316, y0: 716, x1: 1808, y1: 360, xRange: [0.2, 9.8], yRange: [0.7, 5.3]});

function bandwidthTauTradeoff(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.3});
  const intro = b.intro(0.55);
  const tKnob = on(b, 'tauKnob', 48);
  const tLarge = on(b, 'focus', 48);
  const tSmall = on(b, 'tauSmall', 48);
  const tOpt = on(b, 'tauOptimal', 44);

  // ---------------- TOP HERO FORMULA: Highlighting 2 tau^2 ----------------
  g.tex(`w^{(i)} = \\exp\\!\\left(-\\frac{(x^{(i)} - x)^2}{\\textcolor{${P.gold}}{2\\tau^2}}\\right)`, 960, 112, 40, 'formula', {
    a: intro * 0.98,
    write: 1,
    glow: 8 + tKnob * 6,
  });

  // ---------------- CONTINUOUS BANDWIDTH SLIDER TRACK (y = 212) ----------------
  const slX0 = 420;
  const slX1 = 1500;
  const slY = 214;
  g.line([slX0, slY, slX1, slY], P.axis, 3.0, intro * 0.72, false, true);
  // 3 tick landmarks along slider: Large τ=3.2 (left), Optimal τ=0.62 (center), Small τ=0.14 (right)
  const tickPos = [slX0 + 80, 960, slX1 - 80];
  const tickCol = [P.blue, P.green, P.coral];
  const tickLbl = ['\\tau = 3.2', '\\tau = 0.62', '\\tau = 0.14'];
  tickPos.forEach((tx, idx) => {
    g.dot(tx, slY, 6.0, tickCol[idx], intro * 0.9, false, 8);
    g.tex(tickLbl[idx], tx, slY + 34, 24, 'formula', {color: tickCol[idx], a: intro * 0.92});
  });

  // Smooth continuous slider bead position following the narration!
  // Opening: breathes around center -> glides left to Large -> glides right to Small -> glides smoothly back to Optimal!
  let beadX = 960 + 140 * Math.sin(b.frame / 52) * (1 - tLarge);
  if (tLarge > 0) beadX = mix(beadX, tickPos[0], tLarge);
  if (tSmall > 0) beadX = mix(beadX, tickPos[2], tSmall);
  if (tOpt > 0) beadX = mix(beadX, tickPos[1], tOpt);

  drawRing(g, beadX, slY, 14, P.gold, {st: 3.0, a: Math.max(intro * 0.5, tKnob), glow: 14});
  g.dot(beadX, slY, 5.5, P.white, Math.max(intro * 0.5, tKnob), false, 8);

  // ---------------- THREE-COLUMN BANDWIDTH TRIPTYCH ----------------
  const allShown = tOpt;
  const aLeft = mix(Math.max(intro * 0.34, tLarge * (1 - tSmall * 0.52)), 0.84, allShown);
  const aCenter = mix(Math.max(intro * 0.72, tKnob) * (1 - tLarge * 0.45), 1.0, allShown);
  const aRight = mix(Math.max(intro * 0.34, tSmall), 0.84, allShown);

  const panels: readonly {
    ax: Axes2D;
    cx: number;
    alpha: number;
    tau: number;
    curve: readonly Pt2[];
    tCurve: number;
    color: string;
    en: string;
    zh: string;
    texTitle: string;
  }[] = [
    {
      ax: S09_AX_L,
      cx: 358,
      alpha: aLeft,
      tau: 3.2,
      curve: WAVE_LWR_LARGE_TAU,
      tCurve: Math.max(intro * 0.45, tLarge),
      color: P.blue,
      en: 'Over-Smoothing',
      zh: '宽窗欠拟合',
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
      en: 'Balanced Fit',
      zh: '恰当带宽',
      texTitle: `\\text{Optimal}\\;\\;\\textcolor{${P.green}}{\\tau = 0.62}`,
    },
    {
      ax: S09_AX_R,
      cx: 1562,
      alpha: aRight,
      tau: 0.14,
      curve: WAVE_LWR_SMALL_TAU,
      tCurve: Math.max(intro * 0.45, tSmall),
      color: P.coral,
      en: 'Jagged Overfit',
      zh: '窄窗锯齿过拟合',
      texTitle: `\\text{Small}\\;\\;\\textcolor{${P.coral}}{\\tau = 0.14}`,
    },
  ];

  // Subtle dashed vertical dividers between the 3 columns
  g.line([658, 314, 658, 822], P.axis, 1.2, intro * 0.35, false, false, true);
  g.line([1262, 314, 1262, 822], P.axis, 1.2, intro * 0.35, false, false, true);

  for (const p of panels) {
    g.tex(p.texTitle, p.cx, 318, 27, 'formula', {a: p.alpha, write: 1, glow: 6});

    drawAxes2D(g, p.ax, {
      a: p.alpha * 0.86,
      xTicks: [2, 5, 8],
      yTicks: [1, 3, 5],
      gridAlpha: 0.1,
      main: true,
    });

    // Bell window centered at x=5.0 showing dramatic width difference (wide flat vs balanced vs razor needle!)
    drawGaussianBell2D(g, p.ax, 5.0, p.tau, 2.35, {
      color: P.gold,
      fill2: P.orange,
      a: p.alpha * 0.88,
      fillAlpha: 0.20,
      st: 2.6,
      glow: 8,
      main: true,
    });

    // Realistic noisy wave scatter points
    for (const [x, y] of TAU_NOISY_DATA) {
      drawGlowDot(g, p.ax.px(x), p.ax.py(y), 3.9, P.lightCyan, {a: p.alpha * 0.78, glow: 3});
    }

    // Real precomputed exact LWR fit curve!
    drawSamples2D(g, p.ax, p.curve, {
      color: p.color,
      st: 3.6,
      a: p.alpha * 0.98,
      t: p.tCurve,
      glow: 12,
      main: true,
    });

    bilingualAnchor(g, p.en, p.zh, p.cx, 796, p.alpha, {
      size: 22,
      enColor: p.color,
      zhColor: P.gloss,
      weight: 700,
    });
  }
}

// ===========================================================================
// s10 · l03_10_lwr_scope_and_limits (2224f) — SHOWCASE PNG #4
// Upper-Left: Extrapolation Uncertainty Fan | Lower-Left: Gaussian vs Compact Triangular Kernel
// Upper-Right: Low-Dim Sweet Spot Scope Map (m vs n) | Lower-Right: True 2D KD-Tree Query Spotlight!
// ===========================================================================
const S10_EXTRAP = createAxes2D({x0: 132, y0: 404, x1: 846, y1: 146, xRange: [0.4, 9.4], yRange: [0.6, 5.2]});
const S10_KERN = createAxes2D({x0: 132, y0: 766, x1: 846, y1: 536, xRange: [-2.6, 2.6], yRange: [0, 1.2]});
const S10_SCOPE = createAxes2D({x0: 1030, y0: 404, x1: 1800, y1: 146, xRange: [1.5, 7.5], yRange: [0.2, 3.2]});

function lwrScopeAndLimits(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0028, ampY: 1.2});
  const intro = b.intro(0.55);
  const tExtrap = on(b, 'extrap', 48);
  const tKern = on(b, 'focus', 48);
  const tCost = on(b, 'cost', 46);
  const tLowDim = on(b, 'lowDim', 48);
  const tMillion = on(b, 'million', 48);
  const tKd = on(b, 'kdTree', 42);

  // Subtle vertical center divider separating Left (Limits & Kernels) from Right (Complexity & KD-Tree)
  g.line([920, 114, 920, 822], P.axis, 1.3, intro * 0.52, false, true, true);

  // ---------------- UPPER-LEFT: Extrapolation Uncertainty Fan ----------------
  const extA = Math.max(intro * 0.72, tExtrap);
  bilingualAnchor(g, 'Extrapolation Limit', '数据范围外的外推局限', 489, 108, extA, {
    size: 23,
    enColor: P.coral,
    zhColor: P.white,
    weight: 700,
  });
  drawAxes2D(g, S10_EXTRAP, {
    a: extA * 0.88,
    xTicks: [2, 4, 6, 8],
    yTicks: [1, 3, 5],
    gridAlpha: 0.1,
    main: true,
  });
  // Support boundary dashed line at x = 6.0
  g.line([S10_EXTRAP.px(6.0), S10_EXTRAP.y1, S10_EXTRAP.px(6.0), S10_EXTRAP.y0], P.coral, 1.8, extA * 0.72, false, false, true);

  // Translucent coral divergence fan for x in [6.0, 9.2]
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
    g.poly(fanPoly, {fill: P.coral, fill2: P.orange, a: tExtrap * 0.85, fillAlpha: 0.22, main: true});
    g.path(upperPts, P.coral, 2.2, tExtrap * 0.88, false, true, 6);
    g.path(lowerPts, P.coral, 2.2, tExtrap * 0.88, false, true, 6);
    g.path(midPts, P.coral, 2.4, tExtrap * 0.92, false, true, 8);
    safeText(g, '外推发散区', S10_EXTRAP.px(7.75), S10_EXTRAP.py(1.45), 20, 'anchor', {color: P.coral, a: tExtrap});
  }

  // Training points & reliable emerald LWR fit inside [0.8, 6.0]
  for (const [x, y] of EXTRAP_DATA) {
    drawGlowDot(g, S10_EXTRAP.px(x), S10_EXTRAP.py(y), 4.8, P.lightCyan, {a: extA * 0.9, glow: 6});
  }
  drawCurve2D(g, S10_EXTRAP, x => solveLWR1D(EXTRAP_DATA, x, 0.85).yHat, {
    steps: 64,
    color: P.green,
    st: 3.4,
    a: extA * 0.96,
    glow: 10,
    xMin: 0.8,
    xMax: 6.0,
    main: true,
  });

  // ---------------- LOWER-LEFT: Gaussian Kernel vs Compact Triangular Kernel ----------------
  const kernA = Math.max(intro * 0.35, tKern);
  bilingualAnchor(g, 'Kernel Variants', '自适应与三角紧支核', 489, 496, kernA, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });
  drawAxes2D(g, S10_KERN, {
    a: kernA * 0.86,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0, 1],
    gridAlpha: 0.1,
    main: true,
  });
  // Gold smooth Gaussian bell
  drawGaussianBell2D(g, S10_KERN, 0, 0.85, 1.0, {
    color: P.gold,
    fill2: P.orange,
    a: kernA * 0.72,
    fillAlpha: 0.14,
    st: 2.6,
    glow: 6,
  });
  // Cyan compact-support Triangular (tent) kernel hitting exact zero at |u| >= R = 1.6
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
  g.path(triPts, P.cyan, 3.2, kernA * 0.96, true, false, 10);
  drawGlowDot(g, S10_KERN.px(-1.6), S10_KERN.py(0), 5.0, P.cyan, {a: kernA, glow: 8});
  drawGlowDot(g, S10_KERN.px(1.6), S10_KERN.py(0), 5.0, P.cyan, {a: kernA, glow: 8});
  safeText(g, '半径外归 0', S10_KERN.px(1.88), S10_KERN.py(0.32), 20, 'gloss', {color: P.cyan, a: kernA});

  // ---------------- UPPER-RIGHT: Low-Dim Sweet Spot Scope Map (m vs n) ----------------
  const scopeA = Math.max(intro * 0.32, tCost, tLowDim);
  bilingualAnchor(g, 'Low-Dim Sweet Spot', '低维适用区间', 1415, 108, scopeA, {
    size: 23,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });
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

  // Emerald Low-Dim Sweet Spot box (n=2..4, m=100..5,000)
  const sweetA = Math.max(scopeA * 0.55, tLowDim);
  const swX0 = S10_SCOPE.px(1.9);
  const swX1 = S10_SCOPE.px(3.85);
  const swY0 = S10_SCOPE.py(1.15);
  const swY1 = S10_SCOPE.py(0.25);
  g.gradRect([swX0, swY0, swX1 - swX0, swY1 - swY0], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: sweetA * 0.82,
    glow: 10,
    main: true,
  });
  safeText(g, 'n = 2, 3, 4 · 100–5,000', (swX0 + swX1) * 0.5, (swY0 + swY1) * 0.5, 20, 'anchor', {
    color: P.bg,
    a: sweetA * 0.96,
    weight: 700,
  });

  // Million-scale KD-Tree zone on the right (m = 1M..10M) with generous horizontal label padding
  const kdZoneA = Math.max(scopeA * 0.28, tMillion, tKd);
  const kdX0 = S10_SCOPE.px(5.32);
  const kdX1 = S10_SCOPE.px(7.44);
  g.gradRect([kdX0, swY0, kdX1 - kdX0, swY1 - swY0], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.0,
    a: kdZoneA * 0.78,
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
  const ky0 = 516;
  const kw = 770;
  const kh = 276;
  const mapX = (u: number) => kx0 + u * kw;
  const mapY = (v: number) => ky0 + (1 - v) * kh;

  bilingualAnchor(g, 'KD-Tree Query Spotlight', 'KD 树空间索引聚光剪枝', 1415, 488, kA, {
    size: 22,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });

  // Outer clean spatial domain frame
  g.rect([kx0, ky0, kw, kh], P.gloss, 1.8, kA * 0.78, true);

  // Highlighted leaf cells intersecting the query search radius!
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

  // Recursive KD-tree alternating vertical (cyan) & horizontal (blue) partition lines
  for (const sp of KD_SPLITS) {
    const col = sp.axis === 'x' ? P.cyan : P.blue;
    const lw = Math.max(1.1, 2.3 - sp.depth * 0.35);
    if (sp.axis === 'x') {
      g.line([mapX(sp.pos), mapY(sp.min), mapX(sp.pos), mapY(sp.max)], col, lw, kA * 0.68, false, true);
    } else {
      g.line([mapX(sp.min), mapY(sp.pos), mapX(sp.max), mapY(sp.pos)], col, lw, kA * 0.68, false, true);
    }
  }

  // Data points inside KD-tree: bright emerald/gold inside query radius, dimmed pruned outside!
  for (const [px, py] of KD_POINTS) {
    const dist = Math.hypot(px - qx, py - qy);
    const inBall = dist <= KD_RADIUS;
    const sx = mapX(px);
    const sy = mapY(py);
    const [dimA, litA] = crossfade(inBall ? spotA : 0);
    drawGlowDot(g, sx, sy, 4.0, P.cyan, {a: kA * mix(0.68, 0.22, spotA) * dimA, glow: 3});
    drawGlowDot(g, sx, sy, 6.2, P.green, {a: kA * litA, glow: 12});
  }

  // Query spotlight circle & central golden query beacon
  if (spotA > 0.01) {
    const qsx = mapX(qx);
    const qsy = mapY(qy);
    const radPx = KD_RADIUS * kh * 1.12;
    drawRing(g, qsx, qsy, radPx, P.gold, {st: 2.8, a: spotA * 0.94, glow: 14, segs: 40, main: true});
    drawGlowDot(g, qsx, qsy, 7.2, P.gold, {a: spotA, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{x}`, qsx + 18, qsy - 16, 24, 'formula', {a: spotA, glow: 8});
  }

  // Subtle bottom caption under KD-tree
  safeText(g, '仅检索命中叶节点 · O(log m) 邻域定位', 1415, 824, 21, 'gloss', {
    color: P.gold,
    a: Math.max(kA * 0.45, spotA),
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
