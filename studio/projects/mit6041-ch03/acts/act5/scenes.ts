import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawProbe2D,
  drawRing,
  drawSurface3D,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry & Exact Probability Helpers (ZERO g.rect() anywhere!)
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function stdNorm(z: number): number {
  return INV_SQRT_2PI * Math.exp(-0.5 * z * z);
}

function normPdf(x: number, mu: number, sigma: number): number {
  return stdNorm((x - mu) / sigma) / sigma;
}

function bivarGauss(x: number, y: number, rho: number): number {
  const omr2 = 1 - rho * rho;
  const q = (x * x - 2 * rho * x * y + y * y) / (2 * omr2);
  return Math.exp(-q) / (2 * Math.PI * Math.sqrt(omr2));
}

// Normalized skewed waiting-time density on [0, 8] for s33
const WAIT_X_MAX = 8;
const WAIT_RAW = (x: number) => (x <= 0 ? 0 : x * x * Math.exp(-0.85 * x));
const WAIT_Z = (() => {
  const n = 400;
  let sum = 0;
  const dx = WAIT_X_MAX / n;
  for (let i = 0; i < n; i++) {
    sum += WAIT_RAW((i + 0.5) * dx) * dx;
  }
  return sum;
})();
const waitingPdf = (x: number) => WAIT_RAW(x) / WAIT_Z;
const WAIT_A = 2.0;
const WAIT_B = 5.0;
const WAIT_PA = (() => {
  const n = 300;
  let sum = 0;
  const dx = (WAIT_B - WAIT_A) / n;
  for (let i = 0; i < n; i++) {
    sum += waitingPdf(WAIT_A + (i + 0.5) * dx) * dx;
  }
  return sum;
})();

/** Fill a quadrilateral region using g.poly (NEVER g.rect). */
function fillQuad(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  {
    fillAlpha = 0.25,
    a = 1,
    line,
    st = 0,
    glow = 0,
    main = false,
  }: {fillAlpha?: number; a?: number; line?: string; st?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || w <= 0.5 || h <= 0.5) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill: color, fillAlpha, a, line, st, glow, main},
  );
}

/** Smoothly shaded area under a 1D curve fn(x) down to baseline y = 0. */
function fillCurveArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  {fillAlpha = 0.24, a = 1, steps = 64, line, st = 0, glow = 0, main = false}: {
    fillAlpha?: number;
    a?: number;
    steps?: number;
    line?: string;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || xMax <= xMin) return;
  const pts: Point[] = [[ax.px(xMin), ax.py(0)]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const sy = Math.max(ax.y1 - 6, Math.min(ax.y0, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xMax), ax.py(0)]);
  g.poly(pts, {fill: color, fillAlpha, a, line, st, glow, main});
}

/** Exact iso-density contour ellipse of correlated bivariate Gaussian in 2D Axes space. */
function contourEllipsePts(ax: Axes2D, radius: number, rho: number, segs = 64): Point[] {
  const s = Math.sqrt(Math.max(1e-6, 1 - rho * rho));
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const x = radius * Math.cos(th);
    const y = radius * (rho * Math.cos(th) + s * Math.sin(th));
    pts.push([ax.px(x), ax.py(y)]);
  }
  return pts;
}

/** Regular polygon approximation of a circle for translucent disc fills. */
function circlePolyPts(cx: number, cy: number, r: number, segs = 64): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

/** Deterministic Halton sequence in (0, 1) for uniform disc / triangle scatter points. */
function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

// Precomputed 28 deterministic uniform darts inside the unit disc x^2 + y^2 <= 0.90^2
const DISC_DARTS: readonly [number, number][] = (() => {
  const pts: [number, number][] = [];
  for (let k = 1; pts.length < 28 && k < 200; k++) {
    const ux = halton(k, 2) * 2 - 1;
    const uy = halton(k, 3) * 2 - 1;
    if (ux * ux + uy * uy <= 0.84) {
      pts.push([ux, uy]);
    }
  }
  return pts;
})();

// Precomputed 18 deterministic pairs strictly inside the broken-stick triangle 0 < y < x < 1
const TRI_SAMPLES: readonly [number, number][] = (() => {
  const pts: [number, number][] = [];
  for (let k = 1; k <= 18; k++) {
    const u = 0.14 + 0.80 * halton(k + 3, 2);
    const v = 0.10 + 0.82 * halton(k + 3, 3);
    const x = Math.max(u, v);
    const y = Math.min(u, v) * 0.92;
    if (x - y > 0.05) pts.push([x, y]);
  }
  return pts;
})();

// Bimodal mixture prior & conditional slice model for s36 (exact analytic marginal!)
function s36PriorY(y: number): number {
  return 0.56 * normPdf(y, -0.82, 0.55) + 0.44 * normPdf(y, 0.85, 0.55);
}
function s36CondXGivenY(x: number, y: number): number {
  return normPdf(x, 0.68 * y, 0.58);
}
function s36Joint(x: number, y: number): number {
  return s36PriorY(y) * s36CondXGivenY(x, y);
}
function s36MarginalX(x: number): number {
  const sTot = Math.sqrt(0.58 * 0.58 + 0.68 * 0.68 * 0.55 * 0.55);
  return 0.56 * normPdf(x, 0.68 * -0.82, sTot) + 0.44 * normPdf(x, 0.68 * 0.85, sTot);
}

// ---------------------------------------------------------------------------
// Scene 33: Conditioning a Continuous RV on an Event A (Rising Emerald Tide)
// ---------------------------------------------------------------------------
function drawS33CondOnEvent(g: Stage, b: Clock): void {
  const intro = b.intro(0.65);
  const tEventA = on(b, 'eventA', 46);
  const tInterval = on(b, 'interval', 48);
  const tZeroOut = on(b, 'zeroOut', 54);
  const tChopped = on(b, 'chopped', 54);
  const tClimax = on(b, 'climax', 48);
  const tFormula = on(b, 'formula', 52);
  // Majestic smooth rising-tide lift starting after formula and finishing cleanly by risingTide + 190
  const tLift = ease(clamp((b.frame - 2950) / 560));
  const tArrows = on(b, 'risingTide', 44) * (1 - ease(clamp((b.frame - 3600) / 80)));

  const [eq1Out, eq2In] = phaseSwap(tFormula);

  // Top Hero Equation (mutually exclusive phaseSwap, y = 92)
  if (intro > 0.01 && eq1Out > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{f_X(x)} \\quad \\text{given} \\quad \\textcolor{${P.gold}}{A = [2,\\, 5]}, \\quad P(A) > 0`,
      960,
      92,
      36,
      'formula',
      {a: clamp(intro * 1.4) * eq1Out, write: intro, glow: 6},
    );
  }
  if (eq2In > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{f_{X\\mid A}(x)} = \\frac{\\textcolor{${P.cyan}}{f_X(x)}}{\\textcolor{${P.gold}}{P(A)}}, \\quad x \\in A \\qquad (0 \\text{ elsewhere})`,
      960,
      92,
      38,
      'formula',
      {a: eq2In, glow: 10},
    );
  }

  // Main 2D PDF Stage
  const ax = createAxes2D({
    x0: 190,
    x1: 1295,
    y0: 710,
    y1: 235,
    xRange: [0, WAIT_X_MAX],
    yRange: [0, 0.68],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 4, 5, 6, 8],
    yTicks: [0.2, 0.4, 0.6],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex(`x`, ax.x1 + 42, ax.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`\\textcolor{${P.cyan}}{f(x)}`, ax.x0, ax.y1 - 36, 26, 'formula', {a: intro * 0.9});

  // Outside-A curve & fill fade down cleanly when zeroed out
  const outAlpha = mix(1, 0.14, ease(tZeroOut));
  const outCurveFn = (x: number) => waitingPdf(x) * mix(1, 0.0, ease(tZeroOut));

  // Faint ghost of original outside-A wings
  if (tZeroOut > 0.05) {
    drawCurve2D(g, ax, waitingPdf, {xMin: 0, xMax: WAIT_A, color: P.axis, st: 1.8, a: intro * tZeroOut * 0.35, dashed: true, glow: 0, main: false});
    drawCurve2D(g, ax, waitingPdf, {xMin: WAIT_B, xMax: WAIT_X_MAX, color: P.axis, st: 1.8, a: intro * tZeroOut * 0.35, dashed: true, glow: 0, main: false});
  }

  // Active outside-A area & curve collapsing smoothly to zero
  if (intro > 0.01) {
    fillCurveArea(g, ax, outCurveFn, 0, WAIT_A, P.cyan, {fillAlpha: 0.16 * outAlpha, a: intro});
    fillCurveArea(g, ax, outCurveFn, WAIT_B, WAIT_X_MAX, P.cyan, {fillAlpha: 0.16 * outAlpha, a: intro});
    drawCurve2D(g, ax, outCurveFn, {xMin: 0, xMax: WAIT_A, color: P.cyan, st: 3.0, a: intro * outAlpha, glow: 6 * outAlpha, main: false});
    drawCurve2D(g, ax, outCurveFn, {xMin: WAIT_B, xMax: WAIT_X_MAX, color: P.cyan, st: 3.0, a: intro * outAlpha, glow: 6 * outAlpha, main: false});
  }

  // Highlight zeroed floor outside A in soft coral
  if (tZeroOut > 0.05) {
    g.line([ax.px(0), ax.y0, ax.px(WAIT_A), ax.y0], P.coral, 3.4, tZeroOut * 0.78, false, false, false, 6);
    g.line([ax.px(WAIT_B), ax.y0, ax.px(WAIT_X_MAX), ax.y0], P.coral, 3.4, tZeroOut * 0.78, false, false, false, 6);
    g.tex(`0`, ax.px(6.6), ax.y0 - 34, 26, 'formula', {color: P.coral, a: tZeroOut * 0.88});
  }

  // Inside event A = [2, 5]: rising emerald tide from factor 1 -> 1 / P(A)
  const scaleFactor = mix(1, 1 / WAIT_PA, tLift);
  const liftedPdf = (x: number) => waitingPdf(x) * scaleFactor;

  // Original dashed ghost inside A once tide lifts
  if (tLift > 0.03) {
    drawCurve2D(g, ax, waitingPdf, {
      xMin: WAIT_A,
      xMax: WAIT_B,
      color: P.cyan,
      st: 2.2,
      a: 0.65 * clamp(tLift * 2),
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  // Dual-layer smooth color crossfade (cyan -> glowing emerald tide!)
  const tideMix = ease(tLift);
  if (1 - tideMix > 0.01) {
    fillCurveArea(g, ax, liftedPdf, WAIT_A, WAIT_B, P.cyan, {
      fillAlpha: mix(0.18, 0.30, tInterval),
      a: intro * (1 - tideMix),
    });
    drawCurve2D(g, ax, liftedPdf, {
      xMin: WAIT_A,
      xMax: WAIT_B,
      color: P.cyan,
      st: 3.8,
      a: intro * (1 - tideMix),
      glow: 10,
    });
  }
  if (tideMix > 0.01) {
    fillCurveArea(g, ax, liftedPdf, WAIT_A, WAIT_B, P.green, {
      fillAlpha: 0.34,
      a: tideMix,
      main: true,
    });
    drawCurve2D(g, ax, liftedPdf, {
      xMin: WAIT_A,
      xMax: WAIT_B,
      color: P.green,
      st: 4.2,
      a: tideMix,
      glow: 14,
      main: true,
    });
  }

  // Event A vertical golden boundary curtains & bottom curly brace
  const aBound = Math.max(tEventA * 0.45, tInterval);
  if (aBound > 0.01) {
    const sxA = ax.px(WAIT_A);
    const sxB = ax.px(WAIT_B);
    const topA = ax.py(liftedPdf(WAIT_A));
    const topB = ax.py(liftedPdf(WAIT_B));
    g.line([sxA, ax.y0, sxA, topA], P.gold, 2.4, aBound * 0.88, false, false, true, 6);
    g.line([sxB, ax.y0, sxB, topB], P.gold, 2.4, aBound * 0.88, false, false, true, 6);
    drawGlowDot(g, sxA, ax.y0, 6, P.gold, {a: aBound, glow: 10});
    drawGlowDot(g, sxB, ax.y0, 6, P.gold, {a: aBound, glow: 10});
    drawBrace(g, sxA, sxB, 768, {dir: 'down', depth: 16, color: P.gold, a: aBound, glow: 6});
    g.tex(`\\textcolor{${P.gold}}{A = [2,\\, 5]}`, (sxA + sxB) * 0.5, 824, 26, 'formula', {a: aBound});
  }

  // Upward glowing emerald lift arrows inside A during the rising tide
  if (tLift > 0.08) {
    const arrowA = clamp(tLift * 1.8) * mix(0.85, 0.48, clamp((tLift - 0.85) / 0.15)) + tArrows * 0.35;
    const xs = [2.45, 3.25, 4.15];
    for (const xv of xs) {
      const yFrom = ax.py(waitingPdf(xv)) - 4;
      const yTo = ax.py(liftedPdf(xv)) + 8;
      if (yFrom - yTo > 18) {
        g.line([ax.px(xv), yFrom, ax.px(xv), yTo], P.gold, 2.6, clamp(arrowA), true, false, false, 8);
      }
    }
  }

  // Callout arc pointing to the 1 / P(A) vertical stretch factor
  if (tLift > 0.28) {
    const aCall = ease((tLift - 0.28) / 0.35);
    const peakX = ax.px(2.45);
    const peakY = ax.py(liftedPdf(2.45));
    drawCalloutArc(g, [1110, 290], [peakX + 26, peakY + 12], {
      bend: -0.22,
      color: P.gold,
      a: aCall,
      t: aCall,
      glow: 8,
    });
    g.tex(`\\times\\,\\frac{1}{\\textcolor{${P.gold}}{P(A)}}`, 1175, 286, 30, 'formula', {color: P.green, a: aCall, glow: 6});
  }

  // Right-Side Live Total-Area Gauge (pure g.poly + g.line, ZERO g.rect()!)
  const gx = 1525;
  const gw = 112;
  const gBot = 710;
  const gTop = 275;
  const gH = gBot - gTop;

  const currentArea = mix(1.0, WAIT_PA, ease(tZeroOut)) * (1 - tLift) + 1.0 * tLift;
  const barH = gH * currentArea;

  if (intro > 0.01) {
    safeText(g, 'Total Area', gx + gw * 0.5, 224, 24, 'anchor', {color: P.gloss, a: intro, weight: 700});
    // Left/right subtle vertical vessel guide rails + bottom floor
    g.line([gx, gTop, gx, gBot], P.axis, 1.8, intro * 0.65);
    g.line([gx + gw, gTop, gx + gw, gBot], P.axis, 1.8, intro * 0.65);
    g.line([gx - 10, gBot, gx + gw + 10, gBot], P.gloss, 2.2, intro * 0.85);
    // Dashed 1.00 reference line
    g.line([gx - 12, gTop, gx + gw + 18, gTop], P.gold, 1.8, intro * 0.72, false, false, true);
    safeText(g, '1.0', gx + gw + 46, gTop, 21, 'number', {color: P.gold, a: intro * 0.9, align: 'left'});
    safeText(g, '0.0', gx + gw + 46, gBot, 21, 'number', {color: P.gloss, a: intro * 0.8, align: 'left'});

    // P(A) mark when chopped
    if (tChopped > 0.05) {
      const yPA = gBot - gH * WAIT_PA;
      g.line([gx - 10, yPA, gx + gw + 14, yPA], P.coral, 1.6, tChopped * 0.75, false, false, true);
      g.tex(`P(A)`, gx + gw + 58, yPA, 22, 'formula', {color: P.coral, a: tChopped * 0.9});
    }

    // Dual-layer liquid gauge fill (cyan -> coral/gold when < 1 -> emerald when restored to 1!)
    const colA = mix(1, 0, ease(tChopped)) + tideMix;
    const isLow = ease(tChopped) * (1 - tideMix);
    if (1 - tideMix > 0.01) {
      fillQuad(g, gx + 4, gBot - barH, gw - 8, barH, isLow > 0.4 ? P.gold : P.cyan, {
        fillAlpha: 0.48,
        a: intro * (1 - tideMix) * clamp(colA + isLow),
        glow: 6,
      });
    }
    if (tideMix > 0.01) {
      fillQuad(g, gx + 4, gBot - barH, gw - 8, barH, P.green, {
        fillAlpha: 0.56,
        a: tideMix,
        glow: 10,
      });
    }
    // Crisp glowing meniscus line at top of liquid
    g.line(
      [gx + 4, gBot - barH, gx + gw - 4, gBot - barH],
      tideMix > 0.5 ? P.green : isLow > 0.4 ? P.gold : P.cyan,
      3.4,
      intro * 0.95,
      false,
      false,
      false,
      10,
    );

    // Live numeric readout cleanly below gauge (safeText strips numbers in hard-cut detector)
    safeText(g, currentArea.toFixed(2), gx + gw * 0.5, 766, 30, 'number', {
      color: tideMix > 0.5 ? P.green : isLow > 0.4 ? P.gold : P.cyan,
      a: intro * clamp(0.85 + 0.15 * tClimax),
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 34: Conditioning on Y = y via the Thin Delta Slab
// ---------------------------------------------------------------------------
function drawS34CondPdfDeltaSlab(g: Stage, b: Clock): void {
  const intro = b.intro(0.65);
  const tParadox = on(b, 'paradox', 48);
  const tSlab = on(b, 'slab', 52);
  const tStrip = on(b, 'strip', 48);
  const tPatch = on(b, 'patch', 52);
  const tRatio = on(b, 'ratio', 52);
  const tCancel = on(b, 'cancel', 52);
  const tLimit = on(b, 'limit', 56);
  const tShrink = ease(clamp((b.frame - 3739) / 280));

  const [topOut, topIn] = phaseSwap(tSlab);
  const [step1Out, step2In] = phaseSwap(tCancel);
  const [step2Out, step3In] = phaseSwap(tLimit);

  // Left 2D Joint Density Contour Plane
  const ax = createAxes2D({
    x0: 150,
    x1: 860,
    y0: 750,
    y1: 185,
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
  });
  drawAxes2D(g, ax, {
    a: intro,
    gridAlpha: 0.08,
  });
  g.tex(`x`, ax.x1 + 36, ax.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`y`, ax.x0, ax.y1 - 34, 26, 'formula', {color: P.gloss, a: intro * 0.9});

  // 5 concentric tilted bivariate Gaussian iso-contours (rho = 0.58)
  const rho = 0.58;
  const radii = [0.55, 0.98, 1.42, 1.85, 2.22];
  radii.forEach((r, idx) => {
    const pts = contourEllipsePts(ax, r, rho, 72);
    const col = idx < 2 ? P.cyan : P.blue;
    g.path(pts, col, idx === 0 ? 2.6 : 1.7, intro * (0.72 - idx * 0.11), idx === 0, false, idx === 0 ? 8 : 2);
  });
  g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, ax.px(-1.35), ax.py(1.88), 28, 'formula', {a: intro * 0.9});

  // Exact y coordinate and dynamic delta thickness (opens cleanly, then shrinks in the limit!)
  const y0 = 0.45;
  const x0 = 0.55;
  const delta = mix(0.46, 0.10, tShrink) * ease(tSlab);

  // Zero-width coral paradox line Y = y (fades softly once slab opens)
  if (tParadox > 0.01) {
    const lineA = tParadox * mix(0.95, 0.32, ease(tSlab));
    g.line([ax.x0, ax.py(y0), ax.x1, ax.py(y0)], P.coral, 2.6, lineA, false, false, true, 8);
    g.tex(`y`, ax.x0 - 26, ax.py(y0), 24, 'formula', {color: P.gold, a: tParadox});
  }

  // Razor-thin horizontal gold delta-slab: y <= Y <= y + delta
  if (tSlab > 0.02 && delta > 0.01) {
    const syBot = ax.py(y0);
    const syTop = ax.py(y0 + delta);
    const slabH = Math.max(2, syBot - syTop);
    fillQuad(g, ax.x0, syTop, ax.x1 - ax.x0, slabH, P.gold, {
      fillAlpha: 0.22,
      a: tSlab,
      glow: 6,
      main: true,
    });
    g.line([ax.x0, syBot, ax.x1, syBot], P.gold, 2.4, tSlab * 0.92, false, false, false, 8);
    g.line([ax.x0, syTop, ax.x1, syTop], P.gold, 2.4, tSlab * 0.92, false, false, false, 8);

    // Side thickness indicator on right edge of axes
    const tickX = ax.x1 + 18;
    g.line([tickX, syTop, tickX, syBot], P.gold, 2.2, tSlab * 0.9);
    g.line([tickX - 5, syTop, tickX + 5, syTop], P.gold, 2.0, tSlab * 0.9);
    g.line([tickX - 5, syBot, tickX + 5, syBot], P.gold, 2.0, tSlab * 0.9);
    g.tex(`\\delta`, tickX + 26, (syTop + syBot) * 0.5, 24, 'formula', {color: P.gold, a: tSlab});

    if (tStrip > 0.05 && tShrink < 0.65) {
      const stripFade = tStrip * (1 - ease((tShrink - 0.25) / 0.4));
      g.tex(`y+\\delta`, ax.x0 - 48, syTop - 6, 20, 'formula', {color: P.gold, a: stripFade * 0.9});
    }
  }

  // Glowing emerald delta x delta patch intersecting the slab at (x0, y0)
  if (tPatch > 0.02 && delta > 0.01) {
    const sxL = ax.px(x0);
    const sxR = ax.px(x0 + delta);
    const syB = ax.py(y0);
    const syT = ax.py(y0 + delta);
    const pw = Math.max(3, sxR - sxL);
    const ph = Math.max(3, syB - syT);

    // Vertical drop lines down to x-axis
    g.line([sxL, syB, sxL, ax.y0], P.green, 1.8, tPatch * 0.68, false, false, true);
    g.line([sxR, syB, sxR, ax.y0], P.green, 1.8, tPatch * 0.68, false, false, true);
    g.tex(`x`, sxL, ax.y0 + 28, 24, 'formula', {color: P.green, a: tPatch});

    // Emerald patch via g.poly (NO g.rect!)
    fillQuad(g, sxL, syT, pw, ph, P.green, {
      fillAlpha: 0.68,
      a: tPatch,
      line: P.white,
      st: 2.0,
      glow: 14,
      main: true,
    });
    drawGlowDot(g, (sxL + sxR) * 0.5, (syT + syB) * 0.5, 4.5, P.white, {a: tPatch, glow: 10});

    // Callout arcs connecting patch & slab directly into the ratio terms while Step 1 is visible
    const arcA = tRatio * step1Out;
    if (arcA > 0.02) {
      drawCalloutArc(g, [(sxL + sxR) * 0.5 + 14, syT - 6], [1235, 392], {
        bend: -0.22,
        color: P.green,
        a: arcA * 0.9,
        t: tRatio,
        glow: 8,
      });
      drawCalloutArc(g, [ax.x1 - 35, syB + 8], [1245, 466], {
        bend: 0.20,
        color: P.gold,
        a: arcA * 0.9,
        t: tRatio,
        glow: 8,
      });
    }
  }

  // Right Algebraic Derivation Column (cx = 1410, strictly mutually exclusive phaseSwaps!)
  const rx = 1410;

  // Top Header Anchor (Paradox -> Delta Slab)
  if (tParadox > 0.01 && topOut > 0.01) {
    safeText(g, 'Zero-Probability Paradox', rx, 108, 26, 'anchor', {color: P.coral, a: tParadox * topOut, weight: 700});
    g.tex(`\\textcolor{${P.coral}}{P(Y = y) = 0}`, rx, 176, 36, 'formula', {
      a: clamp(tParadox * 1.4) * topOut,
      write: tParadox,
      glow: 8,
    });
  }
  if (topIn > 0.01) {
    safeText(g, 'Condition on Positive-Area Slab', rx, 108, 26, 'anchor', {color: P.gold, a: topIn, weight: 700});
    g.tex(`\\textcolor{${P.gold}}{y \\le Y \\le y + \\delta}`, rx, 176, 34, 'formula', {
      a: topIn,
      glow: 6,
    });
  }

  // Main Derivation Stage (Step 1: Ratio -> Step 2: Cancel delta -> Step 3: Rigorous Limit!)
  if (tRatio > 0.01 && step1Out > 0.01) {
    const a1 = clamp(tRatio * 1.4) * step1Out;
    g.tex(
      `P\\bigl(X \\in [x, x+\\delta] \\mid Y \\in [y, y+\\delta]\\bigr)`,
      rx,
      305,
      24,
      'formula',
      {color: P.gloss, a: a1},
    );
    g.tex(
      `\\approx \\frac{\\textcolor{${P.green}}{f_{X,Y}(x,y)\\,\\delta^2}}{\\textcolor{${P.gold}}{f_Y(y)\\,\\delta}}`,
      rx,
      432,
      48,
      'formula',
      {a: a1, write: tRatio, glow: 10},
    );
  }

  if (step2In > 0.01 && step2Out > 0.01) {
    const a2 = step2In * step2Out;
    safeText(g, 'One Factor of Delta Cancels', rx, 305, 25, 'anchor', {color: P.green, a: a2, weight: 700});
    g.tex(
      `\\approx \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.gold}}{f_Y(y)}}\\,\\textcolor{${P.green}}{\\delta}`,
      rx,
      432,
      50,
      'formula',
      {a: a2, glow: 10},
    );
  }

  if (step3In > 0.01) {
    g.tex(`\\delta \\to 0^+`, rx, 302, 32, 'formula', {color: P.gold, a: step3In, glow: 6});
    g.tex(
      `\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.gold}}{f_Y(y)}}`,
      rx,
      442,
      48,
      'formula',
      {a: step3In, glow: 12},
    );
    drawBrace(g, 1185, 1635, 534, {dir: 'down', depth: 18, color: P.green, a: step3In, glow: 6});
    safeText(g, 'Conditional PDF Definition', rx, 594, 26, 'anchor', {color: P.green, a: step3In, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// Scene 35: Slicing the 3D Joint Surface Along Y = y (Iconic Glass Slicer!)
// ---------------------------------------------------------------------------
function drawS35Slicing3DMountain(g: Stage, b: Clock): void {
  const intro = b.intro(0.65);
  const tMtn = on(b, 'mountain', 54);
  const tSlice = on(b, 'sliceCut', 54);
  const tExtract = on(b, 'extract', 52);
  const tAreaFY = on(b, 'areaFY', 48);
  const tRescale = on(b, 'rescale', 68);
  const tSweep = ease(clamp((b.frame - 3011) / 520));

  const rho = 0.62;
  const zScale = 6.2;

  // Smooth deterministic slide across y during sweep, completely settled by frame 3531!
  let ySlice = 0.75;
  if (tSweep > 0) {
    if (tSweep < 0.38) {
      ySlice = mix(0.75, -1.0, ease(tSweep / 0.38));
    } else if (tSweep < 0.78) {
      ySlice = mix(-1.0, 1.15, ease((tSweep - 0.38) / 0.40));
    } else {
      ySlice = mix(1.15, 0.35, ease((tSweep - 0.78) / 0.22));
    }
  }

  // Top Hero Formula (y = 84)
  g.tex(
    `\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.gold}}{f_Y(y)}}`,
    960,
    84,
    42,
    'formula',
    {a: clamp(intro * 1.4), write: intro, glow: 8},
  );

  // Left 3D Cinema3D Stage: Tilted Bivariate Gaussian Mountain + Glowing Gold Glass Slicer
  const cam = makeCam3D({
    cx: 545,
    cy: 550,
    scale: 690,
    yaw: mix(-0.76, -0.58, ease(tSlice)),
    pitch: 0.48,
    dist: 5.8,
  });

  drawGrid3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    z: 0,
    stepX: 0.55,
    stepY: 0.55,
    color: P.axis,
    borderColor: P.blue,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zRange: [0, 1.45],
    a: intro * 0.85,
  });

  const pX = cam.project([2.48, -2.2, 0]);
  const pY = cam.project([-2.2, 2.48, 0]);
  const pZ = cam.project([-2.65, -2.2, 1.56]);
  g.tex(`x`, pX.x, pX.y, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`y`, pY.x, pY.y, 24, 'formula', {color: P.gold, a: intro * 0.9});
  g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}}`, pZ.x, pZ.y, 24, 'formula', {a: intro * 0.9});

  // Painter-sorted 3D mountain + intersecting vertical gold glass plane
  const mtnScale = ease(tMtn);
  const surfSpecs = [];
  if (mtnScale > 0.01) {
    surfSpecs.push({
      fn: (u: number, v: number) => zScale * mtnScale * bivarGauss(u, v, rho),
      uRange: [-2.2, 2.2] as const,
      vRange: [-2.2, 2.2] as const,
      opts: {
        nu: 18,
        nv: 18,
        color: P.blue,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.7,
        a: 0.64 * mtnScale,
        yMaxScreen: 855,
      },
    });
  }
  if (tSlice > 0.02) {
    const glassZ = 1.42 * ease(tSlice);
    surfSpecs.push({
      fn: (u: number, v: number): Vec3 => [u, ySlice, v],
      uRange: [-2.2, 2.2] as const,
      vRange: [0, glassZ] as const,
      opts: {
        nu: 12,
        nv: 6,
        color: P.gold,
        wireColor: P.gold,
        wireSt: 0.55,
        a: 0.22 * tSlice,
        shadeStrength: 0.15,
        yMaxScreen: 855,
        main: false,
      },
    });
  }
  if (surfSpecs.length > 0) {
    drawSurfaces3D(g, cam, surfSpecs);
  }

  // Luminous golden glass border + exact 3D intersection slice curve on the mountain
  if (tSlice > 0.02) {
    const gz = 1.42 * ease(tSlice);
    drawCurve3D(
      g,
      cam,
      [
        [-2.2, ySlice, 0],
        [2.2, ySlice, 0],
        [2.2, ySlice, gz],
        [-2.2, ySlice, gz],
        [-2.2, ySlice, 0],
      ],
      P.gold,
      {st: 2.0, a: tSlice * 0.78, glow: 6},
    );

    const slicePts: Vec3[] = [];
    for (let i = 0; i <= 56; i++) {
      const xv = mix(-2.2, 2.2, i / 56);
      slicePts.push([xv, ySlice, zScale * mtnScale * bivarGauss(xv, ySlice, rho) + 0.015]);
    }
    drawCurve3D(g, cam, slicePts, P.gold, {st: 4.2, a: tSlice, glow: 14, main: true});
  }

  // Connecting golden bridge arc from 3D slice to right-hand 2D conditional curve
  if (tExtract > 0.02) {
    drawCalloutArc(g, [930, 495], [1148, 495], {
      bend: -0.22,
      color: P.gold,
      a: tExtract * 0.9,
      t: tExtract,
      glow: 8,
    });
  }

  // Right 2D Extracted Conditional Curve Stage
  const ax = createAxes2D({
    x0: 1185,
    x1: 1820,
    y0: 745,
    y1: 270,
    xRange: [-2.6, 2.6],
    yRange: [0, 0.68],
  });

  if (tExtract > 0.01) {
    drawAxes2D(g, ax, {
      a: tExtract,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0.2, 0.4, 0.6],
      yFmt: v => v.toFixed(1),
      gridAlpha: 0.12,
    });
    g.tex(`x`, ax.x1 + 32, ax.y0, 24, 'formula', {color: P.gloss, a: tExtract * 0.9});

    // Family ghost curves appear cleanly as the glass slicer sweeps past y = -1.0, 0.0, 1.0
    const condSigma = Math.sqrt(1 - rho * rho);
    const ghosts: readonly [number, number][] = [
      [-1.0, clamp((tSweep - 0.34) / 0.12)],
      [0.0, clamp((tSweep - 0.56) / 0.12)],
      [1.0, clamp((tSweep - 0.72) / 0.12)],
    ];
    for (const [gy, ga] of ghosts) {
      if (ga > 0.01) {
        drawCurve2D(g, ax, x => normPdf(x, rho * gy, condSigma), {
          color: P.lightCyan,
          st: 2.0,
          a: ease(ga) * 0.42,
          dashed: true,
          glow: 2,
          main: false,
        });
      }
    }

    const fy = stdNorm(ySlice);
    const rawSlice = (x: number) => bivarGauss(x, ySlice, rho);
    const normSlice = (x: number) => bivarGauss(x, ySlice, rho) / fy;
    const rescaleU = ease(tRescale);
    const liveCurve = (x: number) => mix(rawSlice(x), normSlice(x), rescaleU);

    // Dashed golden ghost of raw cross-section once rescaled
    if (rescaleU > 0.05) {
      drawCurve2D(g, ax, rawSlice, {
        color: P.gold,
        st: 2.0,
        a: tExtract * 0.55 * clamp(rescaleU * 2),
        dashed: true,
        glow: 0,
        main: false,
      });
    }

    // Smooth dual-layer crossfade: gold raw slice (area f_Y(y)) -> emerald normalized density (area 1.00)
    if (1 - rescaleU > 0.01) {
      fillCurveArea(g, ax, liveCurve, -2.55, 2.55, P.gold, {
        fillAlpha: 0.28,
        a: tExtract * (1 - rescaleU),
      });
      drawCurve2D(g, ax, liveCurve, {
        color: P.gold,
        st: 3.8,
        a: tExtract * (1 - rescaleU),
        glow: 10,
      });
    }
    if (rescaleU > 0.01) {
      fillCurveArea(g, ax, liveCurve, -2.55, 2.55, P.green, {
        fillAlpha: 0.30,
        a: tExtract * rescaleU,
        main: true,
      });
      drawCurve2D(g, ax, liveCurve, {
        color: P.green,
        st: 4.2,
        a: tExtract * rescaleU,
        glow: 14,
        main: true,
      });
    }

    // Top-right area status (mutually exclusive phaseSwap between Area = f_Y(y) and Area = 1.00!)
    const [areaOut, areaIn] = phaseSwap(tRescale);
    if (tAreaFY > 0.01 && areaOut > 0.01) {
      g.tex(`\\text{Area} = \\textcolor{${P.gold}}{f_Y(y)}`, 1502, 214, 30, 'formula', {
        a: tAreaFY * areaOut,
        glow: 6,
      });
    }
    if (areaIn > 0.01) {
      g.tex(`\\text{Area} = \\textcolor{${P.green}}{1.00}`, 1502, 214, 30, 'formula', {
        a: areaIn,
        glow: 8,
      });
    }

    // Live numeric y coordinate readout cleanly below x-ticks (safeText avoids hard-cut false triggers)
    const signStr = ySlice >= 0 ? '+' : '-';
    safeText(g, `y = ${signStr}${Math.abs(ySlice).toFixed(2)}`, 1502, 818, 26, 'number', {
      color: P.gold,
      a: tExtract,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 36: Multiplication Rule & Continuous Total Probability Theorem
// ---------------------------------------------------------------------------
function drawS36MultRuleTotalProb(g: Stage, b: Clock): void {
  const intro = b.intro(0.65);
  const tMult = on(b, 'multRule', 52);
  const tSym = on(b, 'focus', 48);
  const tPrior = on(b, 'buildPrior', 54);
  const tCond = on(b, 'buildCond', 68);
  const tErect = on(b, 'erect3D', 64);
  const tClimax = on(b, 'climax', 54);
  const tTotal = on(b, 'totalProb', 52);
  const tBlend = on(b, 'blendShadow', 64);

  const [eq1Out, eq2In] = phaseSwap(tClimax);

  // Top Hero Equation (Multiplication Rule -> phaseSwap -> Total Probability Theorem)
  if (tMult > 0.01 && eq1Out > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} = \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)}`,
      960,
      84,
      42,
      'formula',
      {a: clamp(tMult * 1.4) * eq1Out, write: tMult, glow: 8},
    );
  }
  if (tSym > 0.01 && eq1Out > 0.01) {
    g.tex(
      `= \\textcolor{${P.purple}}{f_X(x)}\\,\\textcolor{${P.lightCyan}}{f_{Y\\mid X}(y\\mid x)}`,
      960,
      158,
      32,
      'formula',
      {a: clamp(tSym * 1.4) * eq1Out, write: tSym, glow: 6},
    );
  }
  if (eq2In > 0.01) {
    g.tex(
      `\\textcolor{${P.purple}}{f_X(x)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)}\\,dy`,
      960,
      84,
      40,
      'formula',
      {a: eq2In, glow: 10},
    );
    if (tTotal > 0.05) {
      drawBrace(g, 912, 1236, 144, {dir: 'down', depth: 15, color: P.gold, a: tTotal * eq2In, glow: 6});
      safeText(g, 'Weighted Conditional Slices', 1074, 186, 22, 'anchor', {
        color: P.gold,
        a: tTotal * eq2In,
        weight: 700,
      });
    }
  }

  // Left 3D Construction Stage: Prior f_Y(y) x Conditional Ribs -> 3D Joint Surface -> Marginal Shadow
  const cam = makeCam3D({
    cx: 560,
    cy: 520,
    scale: 625,
    yaw: mix(-0.74, -0.58, ease(tErect)),
    pitch: 0.46,
    dist: 6.0,
  });

  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.axis,
    borderColor: P.blue,
    a: intro * 0.25,
    borderAlpha: intro * 0.62,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    zRange: [0, 1.45],
    a: intro * 0.85,
  });

  const pX = cam.project([2.68, -2.4, 0]);
  const pY = cam.project([-2.4, 2.68, 0]);
  const pZ = cam.project([-2.4, -2.4, 1.65]);
  g.tex(`x`, pX.x, pX.y, 24, 'formula', {color: P.purple, a: intro * 0.9});
  g.tex(`y`, pY.x, pY.y, 24, 'formula', {color: P.gold, a: intro * 0.9});
  g.tex(`z`, pZ.x, pZ.y, 24, 'formula', {color: P.gloss, a: intro * 0.85});

  const zJointScale = 5.2;

  // 1. Prior curve f_Y(y) erected along the back wall x = -2.4
  if (tPrior > 0.01) {
    const priorPts: Vec3[] = [];
    for (let i = 0; i <= 60; i++) {
      const yv = mix(-2.3, 2.3, i / 60);
      priorPts.push([-2.4, yv, 2.2 * ease(tPrior) * s36PriorY(yv)]);
    }
    drawCurve3D(g, cam, priorPts, P.gold, {st: 3.6, a: tPrior, glow: 10, main: true});
  }

  // 2. Full translucent 3D joint surface woven smoothly over the ribs
  if (tErect > 0.01) {
    const surfA = ease(tErect);
    drawSurface3D(g, cam, (u, v) => zJointScale * surfA * s36Joint(u, v), [-2.35, 2.35], [-2.35, 2.35], {
      nu: 18,
      nv: 18,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: 0.56 * surfA,
      yMaxScreen: 855,
    });
  }

  // 3. Discrete weighted conditional slice ribs f_Y(y_k) f_{X|Y}(x|y_k) along y_k
  const sliceYs = [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5];
  if (tCond > 0.01) {
    sliceYs.forEach((yk, idx) => {
      const prog = ease(clamp(tCond * 1.45 - (idx / sliceYs.length) * 0.45));
      if (prog <= 0.01) return;
      const rib: Vec3[] = [];
      for (let i = 0; i <= 48; i++) {
        const xv = mix(-2.3, 2.3, i / 48);
        rib.push([xv, yk, zJointScale * prog * s36Joint(xv, yk) + 0.015]);
      }
      drawCurve3D(g, cam, rib, P.green, {st: 2.8, a: prog * 0.92, glow: 8, main: true});
    });
  }

  // 4. Front wall marginal shadow curve f_X(x) glowing in violet along y = -2.4
  if (tBlend > 0.01) {
    const shadowPts: Vec3[] = [];
    for (let i = 0; i <= 60; i++) {
      const xv = mix(-2.3, 2.3, i / 60);
      shadowPts.push([xv, -2.4, 2.8 * ease(tBlend) * s36MarginalX(xv)]);
    }
    drawCurve3D(g, cam, shadowPts, P.purple, {st: 4.0, a: tBlend, glow: 12, main: true});

    // Bridge arc from 3D marginal shadow to right-hand 2D blending panel
    drawCalloutArc(g, [955, 635], [1152, 628], {
      bend: 0.22,
      color: P.purple,
      a: tBlend * 0.9,
      t: tBlend,
      glow: 8,
    });
  }

  // Right 2D Blending Panel: Weighted Slices -> Marginal Shadow f_X(x)
  const ax = createAxes2D({
    x0: 1210,
    x1: 1825,
    y0: 755,
    y1: 300,
    xRange: [-2.6, 2.6],
    yRange: [0, 0.48],
  });

  if (tCond > 0.05) {
    const panelA = ease(clamp((tCond - 0.05) / 0.4));
    drawAxes2D(g, ax, {
      a: panelA,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0.2, 0.4],
      yFmt: v => v.toFixed(1),
      gridAlpha: 0.12,
    });
    g.tex(`x`, ax.x1 + 30, ax.y0, 24, 'formula', {color: P.gloss, a: panelA * 0.9});

    // Individual weighted slices w_k * f_{X|Y}(x|y_k)
    const dyWeight = 0.5;
    sliceYs.forEach((yk, idx) => {
      const w = dyWeight * s36PriorY(yk);
      const prog = ease(clamp(tCond * 1.4 - (idx / sliceYs.length) * 0.4));
      if (prog <= 0.01) return;
      drawCurve2D(g, ax, x => w * s36CondXGivenY(x, yk), {
        color: idx % 2 === 0 ? P.green : P.gold,
        st: 1.9,
        a: prog * mix(0.75, 0.42, ease(tBlend)),
        glow: 3,
        main: false,
      });
    });

    // Blended sum: radiant violet marginal density f_X(x)
    if (tBlend > 0.01) {
      const mFn = (x: number) => ease(tBlend) * s36MarginalX(x);
      fillCurveArea(g, ax, mFn, -2.55, 2.55, P.purple, {fillAlpha: 0.28, a: tBlend, main: true});
      drawCurve2D(g, ax, mFn, {color: P.purple, st: 4.2, a: tBlend, glow: 14, main: true});
      g.tex(`\\textcolor{${P.purple}}{f_X(x)}`, 1518, 250, 32, 'formula', {a: tBlend, glow: 8});
    } else {
      g.tex(`\\textcolor{${P.gold}}{f_Y(y_k)}\\,\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y_k)}`, 1518, 250, 26, 'formula', {
        a: panelA * (1 - ease(clamp((b.frame - 3100) / 70))),
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 37: The Unit Disc Independence Trap (kind: "question", holdFrames: 180)
// CRITICAL: Keep (880..1040, 770..885) 100% SPOTLESS #000000!
//           NEVER draw own timer arc! ZERO motion during hold (60f shimmer = 0)!
// ---------------------------------------------------------------------------
function drawS37DiscIndependenceQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.6);
  const tIndep = on(b, 'indepRule', 48);
  const tDisc = on(b, 'unitDisc', 56);
  const tCyl = on(b, 'climax', 72);
  const tFlat = on(b, 'flatTop', 48);
  const tPrompt = on(b, 'prompt', 48, -60);

  const [hdrOut, hdrIn] = phaseSwap(tPrompt);

  // Top Header / Question Prompt (y = 82, 50 chars <= 52!)
  if (intro > 0.01 && hdrOut > 0.01) {
    safeText(g, 'Independence Intuition Check', 960, 82, 34, 'anchor', {
      color: P.gold,
      a: intro * hdrOut,
      weight: 700,
    });
  }
  if (hdrIn > 0.01) {
    safeText(g, 'Uniform on the Unit Disc: Are X and Y Independent?', 960, 82, 36, 'question', {
      color: P.gold,
      a: hdrIn,
      weight: 700,
    });
  }

  // Independence slicing criterion cleanly centered above panels (y = 166)
  if (tIndep > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)} \\stackrel{?}{=} \\textcolor{${P.cyan}}{f_X(x)}`,
      960,
      166,
      32,
      'formula',
      {a: clamp(tIndep * 1.4), write: tIndep, glow: 8},
    );
  }

  // Center subtle dashed vertical divider stopping at y = 640 (130px clear of timer zone!)
  g.line([960, 238, 960, 640], P.axis, 1.4, intro * 0.45, false, false, true);

  // LEFT STAGE: 2D Glowing Unit Disc x^2 + y^2 <= 1 with Uniform Darts (strictly y <= 675!)
  const dCx = 480;
  const dCy = 435;
  const dR = 158;

  if (intro > 0.01) {
    // Clean coordinate axes through disc center
    g.line([dCx - dR - 36, dCy, dCx + dR + 40, dCy], P.gloss, 2.0, intro * 0.72, true);
    g.line([dCx, dCy + dR + 30, dCx, dCy - dR - 34], P.gloss, 2.0, intro * 0.72, true);
    g.tex(`x`, dCx + dR + 58, dCy, 24, 'formula', {color: P.gloss, a: intro * 0.85});
    g.tex(`y`, dCx, dCy - dR - 54, 24, 'formula', {color: P.gloss, a: intro * 0.85});

    // Translucent cyan filled disc + glowing rim
    const discAlpha = mix(0.28, 1.0, ease(tDisc));
    g.poly(circlePolyPts(dCx, dCy, dR, 64), {
      fill: P.cyan,
      fillAlpha: 0.16,
      a: intro * discAlpha,
      main: true,
    });
    drawRing(g, dCx, dCy, dR, P.cyan, {st: 3.2, a: intro * discAlpha, glow: 10, segs: 64, main: true});

    // Deterministic uniform Halton darts (settle completely by unitDisc + 95, well before hold!)
    if (tDisc > 0.02) {
      DISC_DARTS.forEach(([ux, uy], idx) => {
        const dp = ease(clamp(tDisc * 1.65 - (idx / DISC_DARTS.length) * 0.65));
        if (dp <= 0.01) return;
        drawGlowDot(g, dCx + ux * dR, dCy - uy * dR, 5.0 * dp, idx % 3 === 0 ? P.gold : P.lightCyan, {
          a: dp * 0.92,
          glow: 8,
        });
      });
    }

    g.tex(`\\textcolor{${P.cyan}}{x^2 + y^2 \\le 1}`, dCx, 658, 30, 'formula', {a: intro * discAlpha, glow: 6});
  }

  // RIGHT STAGE: 3D Flat Circular Cylinder of Constant Height 1/pi (strictly y <= 675!)
  // Camera yaw stops moving completely at climax + 72 (frame 2154), > 1100 frames before hold!
  const cylGrow = ease(tCyl);
  const cam = makeCam3D({
    cx: 1425,
    cy: 465,
    scale: 600,
    yaw: mix(-0.82, -0.58, cylGrow),
    pitch: 0.50,
    dist: 5.8,
  });

  if (tDisc > 0.05) {
    const baseA = ease(clamp((tDisc - 0.05) / 0.5));
    drawGrid3D(g, cam, {
      xRange: [-1.35, 1.35],
      yRange: [-1.35, 1.35],
      z: 0,
      stepX: 0.45,
      stepY: 0.45,
      color: P.axis,
      borderColor: P.blue,
      a: baseA * 0.24,
      borderAlpha: baseA * 0.55,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.35, 1.35],
      yRange: [-1.35, 1.35],
      zRange: [0, 1.15],
      a: baseA * 0.80,
    });

    // Base unit circle on z = 0
    const baseRing: Vec3[] = [];
    for (let i = 0; i <= 56; i++) {
      const th = (i / 56) * Math.PI * 2;
      baseRing.push([Math.cos(th), Math.sin(th), 0.005]);
    }
    drawCurve3D(g, cam, baseRing, P.cyan, {st: 2.4, a: baseA * 0.85, glow: 6});

    // Rising flat circular cylinder wall + flat constant roof at z = hCyl
    const hCyl = 0.78 * cylGrow;
    if (hCyl > 0.015) {
      drawSurfaces3D(g, cam, [
        {
          fn: (th, z): Vec3 => [Math.cos(th), Math.sin(th), z],
          uRange: [0, Math.PI * 2],
          vRange: [0, hCyl],
          opts: {
            nu: 28,
            nv: 5,
            color: P.blue,
            color2: P.cyan,
            wireColor: P.lightCyan,
            wireSt: 0.55,
            a: 0.58 * cylGrow,
            yMaxScreen: 660,
          },
        },
        {
          fn: (r, th): Vec3 => [r * Math.cos(th), r * Math.sin(th), hCyl],
          uRange: [0, 1],
          vRange: [0, Math.PI * 2],
          opts: {
            nu: 6,
            nv: 28,
            color: P.cyan,
            color2: P.gold,
            wireColor: P.gold,
            wireSt: 0.55,
            a: mix(0.68, 0.82, ease(tFlat)) * cylGrow,
            shadeStrength: 0.2,
            yMaxScreen: 660,
          },
        },
      ]);

      // Glowing golden top rim around the flat plateau
      const topRing: Vec3[] = [];
      for (let i = 0; i <= 56; i++) {
        const th = (i / 56) * Math.PI * 2;
        topRing.push([Math.cos(th), Math.sin(th), hCyl + 0.01]);
      }
      drawCurve3D(g, cam, topRing, P.gold, {st: 3.2, a: cylGrow * 0.96, glow: 10, main: true});
    }

    if (tCyl > 0.15) {
      const aEq = ease((tCyl - 0.15) / 0.45);
      g.tex(`\\textcolor{${P.gold}}{f_{X,Y}(x,y) = \\frac{1}{\\pi}}`, 1425, 658, 30, 'formula', {
        a: aEq,
        glow: 8,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 38: Resolving the Unit-Disc Trap (Wide Cyan Chord vs Pinched Coral Tower)
// ---------------------------------------------------------------------------
function drawS38DiscTrapResolved(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tNo = on(b, 'noDependent', 42);
  const tSlice0 = on(b, 'sliceZero', 52);
  const tSlideRim = on(b, 'sliceRim', 70);
  const tPinched = on(b, 'pinched', 48);
  const tTower = on(b, 'climax', 62);
  const tNonRect = on(b, 'nonRect', 52);

  const [topOut, topIn] = phaseSwap(tNonRect);

  // Top Headline & Conclusion (y = 76 and y = 142)
  if (tNo > 0.01 && topOut > 0.01) {
    safeText(g, 'NO — X and Y Are Strongly Dependent', 960, 76, 36, 'anchor', {
      color: P.coral,
      a: tNo * topOut,
      weight: 700,
    });
    g.tex(
      `\\textcolor{${P.cyan}}{f_{Y\\mid X}(y\\mid 0)} \\neq \\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid 0.9)}`,
      960,
      142,
      32,
      'formula',
      {a: clamp(tNo * 1.4) * topOut, write: tNo, glow: 6},
    );
  }
  if (topIn > 0.01) {
    safeText(g, 'Independence Requires a Cartesian Rectangle', 960, 76, 36, 'anchor', {
      color: P.gold,
      a: topIn,
      weight: 700,
    });
    g.tex(`\\operatorname{supp}(f_{X,Y}) = \\textcolor{${P.green}}{A \\times B}`, 960, 142, 32, 'formula', {
      a: topIn,
      glow: 8,
    });
  }

  // CENTER UNIT DISC KNIFE STAGE (cx = 960, cy = 480, R = 148)
  const dCx = 960;
  const dCy = 480;
  const dR = 148;
  const xRim = mix(0.0, 0.9, ease(tSlideRim));
  const halfChordRim = Math.sqrt(Math.max(0.001, 1 - xRim * xRim));

  // Coordinate crosshairs
  g.line([dCx - dR - 26, dCy, dCx + dR + 30, dCy], P.axis, 1.8, intro * 0.72, true);
  g.line([dCx, dCy + dR + 24, dCx, dCy - dR - 28], P.axis, 1.8, intro * 0.72, true);

  // Translucent unit disc
  g.poly(circlePolyPts(dCx, dCy, dR, 64), {
    fill: P.blue,
    fillAlpha: 0.14,
    a: intro,
    main: true,
  });
  drawRing(g, dCx, dCy, dR, P.lightCyan, {st: 2.6, a: intro * 0.85, glow: 6, segs: 64});

  // Cyan vertical slice at x = 0 (full diameter [-1, +1])
  if (tSlice0 > 0.01) {
    g.line([dCx, dCy - dR - 22, dCx, dCy + dR + 22], P.cyan, 1.8, tSlice0 * 0.55, false, false, true);
    g.line([dCx, dCy - dR, dCx, dCy + dR], P.cyan, 5.0, tSlice0, false, true, false, 12);
    drawGlowDot(g, dCx, dCy - dR, 5.5, P.cyan, {a: tSlice0, glow: 10});
    drawGlowDot(g, dCx, dCy + dR, 5.5, P.cyan, {a: tSlice0, glow: 10});
    g.tex(`x = 0`, dCx - 64, 676, 24, 'formula', {color: P.cyan, a: tSlice0});
  }

  // Coral vertical knife sliding to x = 0.9 near the rim (pinched chord [-0.436, +0.436])
  if (tSlideRim > 0.01) {
    const sxRim = dCx + xRim * dR;
    const dyRim = halfChordRim * dR;
    g.line([sxRim, dCy - dR - 22, sxRim, dCy + dR + 22], P.coral, 1.8, tSlideRim * 0.6, false, false, true);
    g.line([sxRim, dCy - dyRim, sxRim, dCy + dyRim], P.coral, 5.2, tSlideRim, false, true, false, 14);
    drawGlowDot(g, sxRim, dCy - dyRim, 5.5, P.coral, {a: tSlideRim, glow: 10});
    drawGlowDot(g, sxRim, dCy + dyRim, 5.5, P.coral, {a: tSlideRim, glow: 10});
    if (tPinched > 0.05) {
      g.tex(`x = 0.9`, dCx + 82, 676, 24, 'formula', {color: P.coral, a: tPinched});
    }
  }

  // Non-rectangular support comparison: emerald Cartesian rectangle (4 g.line edges, ZERO g.rect!)
  if (tNonRect > 0.02) {
    const rA = ease(tNonRect);
    const xL = dCx - dR;
    const xR = dCx + dR;
    const yT = dCy - dR;
    const yB = dCy + dR;
    g.line([xL, yT, xR, yT], P.green, 2.6, rA * 0.85, false, false, true, 8);
    g.line([xR, yT, xR, yB], P.green, 2.6, rA * 0.85, false, false, true, 8);
    g.line([xR, yB, xL, yB], P.green, 2.6, rA * 0.85, false, false, true, 8);
    g.line([xL, yB, xL, yT], P.green, 2.6, rA * 0.85, false, false, true, 8);
    // Corner voids highlight where circle misses the rectangle!
    drawCross(g, xL + 22, yT + 22, 9, P.coral, {st: 2.6, a: rA * 0.88, glow: 6});
    drawCross(g, xR - 22, yT + 22, 9, P.coral, {st: 2.6, a: rA * 0.88, glow: 6});
    drawCross(g, xL + 22, yB - 22, 9, P.coral, {st: 2.6, a: rA * 0.88, glow: 6});
    drawCross(g, xR - 22, yB - 22, 9, P.coral, {st: 2.6, a: rA * 0.88, glow: 6});
  }

  // LEFT EXTRACTED SLICE: x = 0 -> Wide Uniform[-1, 1] at height 0.50
  const axL = createAxes2D({
    x0: 135,
    x1: 635,
    y0: 715,
    y1: 275,
    xRange: [-1.3, 1.3],
    yRange: [0, 1.4],
  });
  if (tSlice0 > 0.02) {
    drawAxes2D(g, axL, {
      a: tSlice0,
      xTicks: [-1, 0, 1],
      yTicks: [0.5, 1.0],
      yFmt: v => v.toFixed(1),
      gridAlpha: 0.12,
    });
    g.tex(`y`, axL.x1 + 30, axL.y0, 24, 'formula', {color: P.gloss, a: tSlice0 * 0.9});

    const pL = axL.px(-1);
    const pR = axL.px(1);
    const pTop = axL.py(0.5 * ease(tSlice0));
    fillQuad(g, pL, pTop, pR - pL, axL.y0 - pTop, P.cyan, {fillAlpha: 0.30, a: tSlice0, main: true});
    g.path(
      [
        [pL, axL.y0],
        [pL, pTop],
        [pR, pTop],
        [pR, axL.y0],
      ],
      P.cyan,
      3.8,
      tSlice0,
      true,
      false,
      10,
    );

    g.tex(`\\textcolor{${P.cyan}}{f_{Y\\mid X}(y\\mid 0) = \\tfrac{1}{2}}`, 385, 224, 30, 'formula', {
      a: tSlice0,
      glow: 6,
    });
    g.tex(`y \\in [-1,\\; 1]`, 385, 790, 26, 'formula', {color: P.cyan, a: tSlice0});
    drawCalloutArc(g, [dCx - 14, dCy - 56], [axL.x1 + 12, 475], {
      bend: 0.18,
      color: P.cyan,
      a: tSlice0 * 0.85,
      t: tSlice0,
      glow: 6,
    });
  }

  // RIGHT EXTRACTED SLICE: x = 0.9 -> Pinched Uniform[-0.436, +0.436] shooting up to height 1.147!
  const axR = createAxes2D({
    x0: 1285,
    x1: 1785,
    y0: 715,
    y1: 275,
    xRange: [-1.3, 1.3],
    yRange: [0, 1.4],
  });
  if (tSlideRim > 0.05) {
    const rPanelA = ease(clamp((tSlideRim - 0.05) / 0.45));
    drawAxes2D(g, axR, {
      a: rPanelA,
      xTicks: [-1, 0, 1],
      yTicks: [0.5, 1.0],
      yFmt: v => v.toFixed(1),
      gridAlpha: 0.12,
    });
    g.tex(`y`, axR.x1 + 30, axR.y0, 24, 'formula', {color: P.gloss, a: rPanelA * 0.9});

    // Dashed cyan baseline height = 0.50 for dramatic scale contrast
    g.line([axR.x0, axR.py(0.5), axR.x1, axR.py(0.5)], P.cyan, 1.6, rPanelA * 0.52, false, false, true);

    const hTower = mix(0.5, 1 / (2 * Math.sqrt(1 - 0.9 * 0.9)), ease(tTower));
    const qL = axR.px(-halfChordRim);
    const qR = axR.px(halfChordRim);
    const qTop = axR.py(hTower);
    fillQuad(g, qL, qTop, qR - qL, axR.y0 - qTop, P.coral, {fillAlpha: 0.36, a: rPanelA, main: true});
    g.path(
      [
        [qL, axR.y0],
        [qL, qTop],
        [qR, qTop],
        [qR, axR.y0],
      ],
      P.coral,
      4.0,
      rPanelA,
      true,
      false,
      12,
    );

    if (tTower > 0.15) {
      const aTopR = ease((tTower - 0.15) / 0.45);
      g.tex(`\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid 0.9) \\approx 1.15}`, 1535, 224, 30, 'formula', {
        a: aTopR,
        glow: 8,
      });
    }
    if (tPinched > 0.05) {
      g.tex(`y \\in [-0.436,\\; +0.436]`, 1535, 790, 26, 'formula', {color: P.coral, a: tPinched});
    }
    drawCalloutArc(g, [dCx + xRim * dR + 14, dCy - 10], [axR.x0 - 14, 475], {
      bend: -0.18,
      color: P.coral,
      a: rPanelA * 0.85,
      t: rPanelA,
      glow: 6,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 39: Conditional Expectation & Law of Iterated Expectations
// ---------------------------------------------------------------------------
function drawS39CondExpectationIterated(g: Stage, b: Clock): void {
  const intro = b.intro(0.6);
  const tCog = on(b, 'centerGravity', 50);
  const tDef = on(b, 'defCondExp', 52);
  const tTrace = on(b, 'traceCurve', 84);
  const tRand = on(b, 'randomVar', 52);
  const tClimax = on(b, 'climax', 56);
  const tLaw = on(b, 'iteratedLaw', 56);

  const [mid1Out, mid2In] = phaseSwap(tRand);
  const [mid2Out, mid3In] = phaseSwap(tClimax);

  // LEFT 2D STAGE: Tilted Contours + Balanced Conditional Slices + Golden Regression Line
  const ax = createAxes2D({
    x0: 145,
    x1: 990,
    y0: 760,
    y1: 155,
    xRange: [-2.6, 2.6],
    yRange: [-2.6, 2.6],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.10,
  });
  g.tex(`x`, ax.x1 + 32, ax.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`y`, ax.x0, ax.y1 - 34, 26, 'formula', {color: P.gloss, a: intro * 0.9});

  const rho = 0.72;
  const condSigma = Math.sqrt(1 - rho * rho);
  const radii = [0.55, 1.0, 1.45, 1.90, 2.30];
  radii.forEach((r, idx) => {
    const pts = contourEllipsePts(ax, r, rho, 72);
    g.path(pts, idx < 2 ? P.cyan : P.blue, idx === 0 ? 2.4 : 1.5, intro * (0.64 - idx * 0.10), false, false, idx === 0 ? 6 : 0);
  });

  // 5 Horizontal Conditional Slices with Glowing Golden Center-of-Gravity Fulcrums!
  const levels = [0.7, -1.4, -0.7, 0.0, 1.4];
  levels.forEach((yk, idx) => {
    const sliceA = idx === 0 ? ease(tCog) : ease(clamp(tTrace * 1.45 - ((idx - 1) / 4) * 0.55));
    if (sliceA <= 0.01) return;

    const mu = rho * yk;
    const syBase = ax.py(yk);
    const bellScale = 0.72;

    // Subtle horizontal slice baseline
    g.line([ax.px(-2.45), syBase, ax.px(2.45), syBase], P.green, 1.3, sliceA * 0.36, false, false, true);

    // Emerald conditional bell profile sitting right on y = yk
    const bellPts: Point[] = [];
    const fillPts: Point[] = [[ax.px(-2.35), syBase]];
    for (let i = 0; i <= 56; i++) {
      const xv = mix(-2.35, 2.35, i / 56);
      const h = bellScale * normPdf(xv, mu, condSigma);
      const pt: Point = [ax.px(xv), ax.py(yk + h)];
      bellPts.push(pt);
      fillPts.push(pt);
    }
    fillPts.push([ax.px(2.35), syBase]);
    g.poly(fillPts, {fill: P.green, fillAlpha: 0.18, a: sliceA, main: false});
    g.path(bellPts, P.green, 2.4, sliceA * 0.90, false, false, 6);

    // Golden balance fulcrum triangle directly beneath conditional mean E[X | Y = yk]
    const cxMean = ax.px(mu);
    g.poly(
      [
        [cxMean, syBase + 2],
        [cxMean - 9, syBase + 16],
        [cxMean + 9, syBase + 16],
      ],
      {fill: P.gold, fillAlpha: 0.92, a: sliceA, glow: 8, main: false},
    );
    drawGlowDot(g, cxMean, syBase, 5.5, P.gold, {a: sliceA, glow: 12, main: true});
  });

  // Luminous Golden Regression Line x = E[X | Y = y] = rho * y sweeping through every fulcrum!
  if (tTrace > 0.05) {
    const prog = ease(clamp((tTrace - 0.05) / 0.85));
    const yStart = -2.1;
    const yEnd = mix(-2.1, 2.1, prog);
    g.line(
      [ax.px(rho * yStart), ax.py(yStart), ax.px(rho * yEnd), ax.py(yEnd)],
      P.gold,
      3.8,
      prog * 0.96,
      false,
      true,
      false,
      12,
    );
    if (prog > 0.72) {
      const lA = ease((prog - 0.72) / 0.28);
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y=y]}`, ax.px(1.55), ax.py(2.38), 24, 'formula', {
        a: lA,
        glow: 6,
      });
    }
  }

  // Overall weighted average converging to unconditional grand mean E[X] = 0
  if (tClimax > 0.02) {
    const cA = ease(tClimax);
    const gx0 = ax.px(0);
    const gy0 = ax.py(0);
    for (const yk of [-1.4, -0.7, 0.7, 1.4]) {
      const mx = ax.px(rho * yk);
      const my = ax.py(yk);
      g.line([mx, my, mix(mx, gx0, cA), mix(my, gy0, cA)], P.cyan, 1.8, cA * 0.65, true, false, true);
    }
    drawRing(g, gx0, gy0, 18 * cA, P.green, {st: 3.0, a: cA, glow: 12});
    drawGlowDot(g, gx0, gy0, 7.5 * cA, P.white, {a: cA, glow: 14, main: true});
    g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X]}`, gx0 + 62, gy0 + 38, 28, 'formula', {a: cA, glow: 8});
  }

  // Callout arc from y = 0.7 golden fulcrum to top-right definition
  if (tDef > 0.02 && mid1Out > 0.02) {
    drawCalloutArc(g, [ax.px(rho * 0.7) + 14, ax.py(0.7) - 10], [1125, 185], {
      bend: -0.18,
      color: P.gold,
      a: tDef * mid1Out * 0.85,
      t: tDef,
      glow: 6,
    });
  }

  // RIGHT DERIVATION & ITERATED EXPECTATIONS COLUMN (cx = 1465)
  const rx = 1465;

  // 1. Definition of Conditional Expectation (y = 175)
  if (tDef > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y=y]} = \\int_{-\\infty}^{\\infty} x\\,\\textcolor{${P.green}}{f_{X\\mid Y}(x\\mid y)}\\,dx`,
      rx,
      175,
      28,
      'formula',
      {a: clamp(tDef * 1.4), write: tDef, glow: 8},
    );
  }

  // 2. Middle Conceptual Pivot (Function of y -> Random Variable -> Weighted Integral)
  if (tTrace > 0.25 && mid1Out > 0.01) {
    const aM1 = ease((tTrace - 0.25) / 0.35) * mid1Out;
    g.tex(`g(y) = \\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y=y]}`, rx, 365, 34, 'formula', {a: aM1, glow: 6});
    safeText(g, 'Deterministic Function of y', rx, 430, 23, 'anchor', {color: P.gloss, a: aM1});
  }
  if (mid2In > 0.01 && mid2Out > 0.01) {
    const aM2 = mid2In * mid2Out;
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y]}`, rx, 365, 42, 'formula', {a: aM2, glow: 10});
    safeText(g, 'Random Variable (Depends on Y)', rx, 430, 23, 'anchor', {color: P.cyan, a: aM2, weight: 700});
  }
  if (mid3In > 0.01) {
    g.tex(
      `\\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y=y]}\\,\\textcolor{${P.cyan}}{f_Y(y)}\\,dy`,
      rx,
      375,
      30,
      'formula',
      {a: mid3In, glow: 8},
    );
  }

  // 3. Crown Theorem: Law of Iterated Expectations (y = 595 + drawBrace!)
  if (tLaw > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{\\mathbb{E}[X]} = \\mathbb{E}\\!\\bigl[\\,\\textcolor{${P.gold}}{\\mathbb{E}[X\\mid Y]}\\,\\bigr]`,
      rx,
      595,
      46,
      'formula',
      {a: clamp(tLaw * 1.4), write: tLaw, glow: 12},
    );
    drawBrace(g, 1215, 1715, 658, {dir: 'down', depth: 18, color: P.gold, a: tLaw, glow: 8});
    safeText(g, 'Law of Iterated Expectations', rx, 718, 26, 'anchor', {
      color: P.gold,
      a: tLaw,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 40: Setting Up Tsitsiklis's Broken Stick (Act 5 -> Act 6 Bridge)
// ---------------------------------------------------------------------------
function drawS40StickIntro(g: Stage, b: Clock): void {
  const intro = b.intro(0.6);
  const tStick = on(b, 'showStick', 52);
  const tBreak1 = on(b, 'firstBreak', 64);
  const tKeep1 = on(b, 'keepLeft', 50);
  const tBreak2 = on(b, 'secondBreak', 64);
  const tTri = on(b, 'triangle', 60);
  const tLog = on(b, 'teaseLog', 58);

  // Title Anchor (y = 74)
  safeText(g, "Tsitsiklis's Broken Stick", 960, 74, 36, 'anchor', {
    color: P.gold,
    a: intro,
    weight: 700,
  });

  // UPPER HALF: Living Animated Glowing Wooden Rod Snapping at X then at Y!
  const rodX0 = 260;
  const rodX1 = 1660;
  const rodLen = rodX1 - rodX0;
  const rodY = 224;
  const rodH = 26;

  const xFrac = 0.64;
  const yFrac = 0.36; // 0.5625 * 0.64 -> strictly inside 0 < y < x < 1!
  const xSnap = rodX0 + xFrac * rodLen;
  const ySnap = rodX0 + yFrac * rodLen;

  const stickVis = mix(0.28, 1.0, ease(tStick));
  const snap1 = ease(tBreak1);
  const discard1 = ease(tKeep1);
  const snap2 = ease(tBreak2);

  // Helper to paint a glowing beveled rod segment using g.poly (NO g.rect!)
  const drawRodSeg = (xA: number, xB: number, cy: number, color: string, a: number, glow = 8) => {
    if (a <= 0.01 || xB - xA < 4) return;
    const h2 = rodH * 0.5;
    const ch = 4;
    g.poly(
      [
        [xA + ch, cy - h2],
        [xB - ch, cy - h2],
        [xB, cy - h2 + ch],
        [xB, cy + h2 - ch],
        [xB - ch, cy + h2],
        [xA + ch, cy + h2],
        [xA, cy + h2 - ch],
        [xA, cy - h2 + ch],
      ],
      {fill: color, fillAlpha: 0.42, line: color, st: 2.6, a, glow, main: true},
    );
    // Crisp interior wood-grain highlight lines
    g.line([xA + 10, cy - 4, xB - 10, cy - 4], P.white, 1.1, a * 0.35);
    g.line([xA + 14, cy + 5, xB - 14, cy + 5], P.orange, 1.1, a * 0.32);
  };

  // Endpoint labels 0 and l
  g.tex(`0`, rodX0 - 26, rodY, 26, 'formula', {color: P.gloss, a: intro * stickVis});
  g.tex(`l`, rodX1 + 52, rodY - 4, 26, 'formula', {color: P.gold, a: intro * stickVis});

  // Segment 1: [0, Y] — survives both snaps and turns radiant emerald on second break!
  const seg1Color = snap2 > 0.5 ? P.green : snap1 > 0.5 ? P.cyan : P.gold;
  drawRodSeg(rodX0, snap2 > 0.05 ? ySnap - 4 * snap2 : snap1 > 0.05 ? xSnap - 4 * snap1 : rodX1, rodY, seg1Color, intro * stickVis, 10);

  // Segment 2: [Y, X] — appears cleanly once second break splits [0, X]
  if (snap2 > 0.05) {
    const midOffX = 12 * snap2;
    const midOffY = 10 * snap2;
    drawRodSeg(ySnap + midOffX, xSnap - 4 + midOffX, rodY + midOffY, P.cyan, intro * mix(0.85, 0.28, snap2), 4);
  }

  // Segment 3: [X, l] — breaks off at X, drifts down-right, fades to faint discarded ghost!
  if (snap1 > 0.05) {
    const offX = 28 * discard1;
    const offY = 22 * discard1;
    const discA = intro * mix(0.92, 0.16, discard1);
    drawRodSeg(xSnap + 6 + offX, rodX1 + offX, rodY + offY, P.orange, discA, 2);
  }

  // First break fracture bolt & X marker
  if (snap1 > 0.02) {
    const bx = mix(rodX0 + 180, xSnap, clamp(snap1 * 1.6));
    g.line([bx, rodY - 26, bx - 5, rodY - 4], P.cyan, 3.0, snap1, false, false, false, 10);
    g.line([bx - 5, rodY - 4, bx + 5, rodY + 4], P.white, 2.8, snap1, false, false, false, 12);
    g.line([bx + 5, rodY + 4, bx, rodY + 26], P.cyan, 3.0, snap1, false, false, false, 10);
    drawGlowDot(g, bx, rodY, 6, P.cyan, {a: snap1, glow: 14});

    drawBrace(g, rodX0, xSnap, 260, {dir: 'down', depth: 15, color: P.cyan, a: snap1, glow: 6});
    g.tex(`\\textcolor{${P.cyan}}{X} \\sim \\operatorname{Unif}(0,\\, l)`, (rodX0 + xSnap) * 0.5, 314, 26, 'formula', {
      a: snap1,
      glow: 6,
    });
  }

  // Second break fracture bolt & Y marker
  if (snap2 > 0.02) {
    const by = mix(rodX0 + 80, ySnap, clamp(snap2 * 1.6));
    g.line([by, rodY - 24, by - 4, rodY - 4], P.green, 3.0, snap2, false, false, false, 10);
    g.line([by - 4, rodY - 4, by + 4, rodY + 4], P.white, 2.8, snap2, false, false, false, 12);
    g.line([by + 4, rodY + 4, by, rodY + 24], P.green, 3.0, snap2, false, false, false, 10);
    drawGlowDot(g, by, rodY, 6, P.green, {a: snap2, glow: 14});

    drawBrace(g, rodX0, ySnap, 182, {dir: 'up', depth: 14, color: P.green, a: snap2, glow: 6});
    g.tex(
      `\\textcolor{${P.green}}{Y \\mid X} \\sim \\operatorname{Unif}(0,\\, \\textcolor{${P.cyan}}{X})`,
      (rodX0 + ySnap) * 0.5,
      138,
      25,
      'formula',
      {a: snap2, glow: 6},
    );
  }

  // BOTTOM-LEFT: Glowing Shaded Lower Triangular Support Domain 0 <= y <= x <= l
  const axTri = createAxes2D({
    x0: 255,
    x1: 790,
    y0: 810,
    y1: 415,
    xRange: [0, 1.12],
    yRange: [0, 1.12],
  });

  if (tTri > 0.01) {
    const ta = ease(tTri);
    drawAxes2D(g, axTri, {
      a: ta,
      gridAlpha: 0.08,
    });
    // Crisp symbolic ticks at l on both axes
    g.line([axTri.px(1), axTri.y0 - 5, axTri.px(1), axTri.y0 + 5], P.gloss, 2.0, ta * 0.85);
    g.tex(`l`, axTri.px(1), axTri.y0 + 28, 24, 'formula', {color: P.gold, a: ta});
    g.line([axTri.x0 - 5, axTri.py(1), axTri.x0 + 5, axTri.py(1)], P.gloss, 2.0, ta * 0.85);
    g.tex(`l`, axTri.x0 - 26, axTri.py(1), 24, 'formula', {color: P.gold, a: ta});
    g.tex(`x`, axTri.x1 + 32, axTri.y0, 26, 'formula', {color: P.cyan, a: ta});
    g.tex(`y`, axTri.x0, axTri.y1 - 32, 26, 'formula', {color: P.green, a: ta});

    // Shaded glowing lower triangle (0,0) -> (l,0) -> (l,l)
    const p00: Point = [axTri.px(0), axTri.py(0)];
    const p10: Point = [axTri.px(1), axTri.py(0)];
    const p11: Point = [axTri.px(1), axTri.py(1)];
    g.poly([p00, p10, p11], {
      fill: P.cyan,
      fill2: P.green,
      fillAlpha: 0.24,
      line: P.green,
      st: 3.0,
      a: ta,
      glow: 10,
      main: true,
    });
    // Dashed golden diagonal boundary y = x
    g.line([p00[0], p00[1], p11[0], p11[1]], P.gold, 2.8, ta, false, false, true, 8);
    g.tex(`y = x`, axTri.px(0.62), axTri.py(0.76), 24, 'formula', {color: P.gold, a: ta});
    g.tex(`y > x`, axTri.px(0.28), axTri.py(0.84), 24, 'formula', {color: P.coral, a: ta * 0.72});
    g.tex(`0 \\le y \\le x \\le l`, axTri.px(0.48), axTri.y0 + 34, 24, 'formula', {color: P.gold, a: ta});

    // Scatter deterministic valid (X, Y) samples strictly inside lower triangle
    TRI_SAMPLES.forEach(([sx, sy], idx) => {
      const sp = ease(clamp(tTri * 1.5 - (idx / TRI_SAMPLES.length) * 0.5));
      if (sp <= 0.01) return;
      drawGlowDot(g, axTri.px(sx), axTri.py(sy), 3.8 * sp, P.lightCyan, {a: sp * 0.78, glow: 5});
    });

    // Hero plotted point (X, Y) mapped directly from the broken stick via curved callout arc!
    drawProbe2D(g, axTri, xFrac, yFrac, {a: ta, vProgress: ta, hProgress: ta, color: P.gold, glow: 10});
    drawCalloutArc(g, [ySnap + 22, 344], [axTri.px(xFrac) + 12, axTri.py(yFrac) - 12], {
      bend: -0.22,
      color: P.gold,
      a: ta * 0.85,
      t: ta,
      glow: 8,
    });
  }

  // BOTTOM-RIGHT: Joint Density Construction & Logarithmic Marginal Preview
  const rx = 1410;
  if (tBreak2 > 0.15) {
    const aF1 = ease((tBreak2 - 0.15) / 0.45);
    g.tex(
      `\\textcolor{${P.cyan}}{f_X(x)} = \\frac{1}{l}, \\qquad \\textcolor{${P.green}}{f_{Y\\mid X}(y\\mid x)} = \\frac{1}{x}`,
      rx,
      462,
      30,
      'formula',
      {a: aF1, glow: 6},
    );
  }
  if (tTri > 0.12) {
    const aF2 = ease((tTri - 0.12) / 0.45);
    g.tex(
      `\\textcolor{${P.gold}}{f_{X,Y}(x,y)} = \\frac{1}{l\\,x}, \\quad 0 \\le y \\le x \\le l`,
      rx,
      572,
      34,
      'formula',
      {a: aF2, glow: 10},
    );
  }

  // Compact glowing logarithmic marginal curve f_Y(y) = (1/l) ln(l/y) preview (y <= 835)
  if (tLog > 0.02) {
    const la = ease(tLog);
    const axLog = createAxes2D({
      x0: 1150,
      x1: 1670,
      y0: 810,
      y1: 655,
      xRange: [0, 1.08],
      yRange: [0, 2.8],
    });
    drawAxes2D(g, axLog, {a: la * 0.85, gridAlpha: 0});
    g.tex(`y`, axLog.x1 + 28, axLog.y0, 22, 'formula', {color: P.gloss, a: la * 0.85});
    const logFn = (y: number) => Math.min(2.75, Math.max(0, Math.log(1 / Math.max(0.065, y))));
    fillCurveArea(g, axLog, logFn, 0.068, 1.0, P.green, {fillAlpha: 0.28, a: la});
    drawCurve2D(g, axLog, logFn, {xMin: 0.068, xMax: 1.0, color: P.green, st: 3.6, a: la, t: la, glow: 12});
    g.tex(`\\textcolor{${P.green}}{f_Y(y) = \\frac{1}{l}\\ln\\!\\left(\\frac{l}{y}\\right)}`, 1515, 704, 26, 'formula', {
      a: la,
      glow: 8,
    });
  }
}

const SCENES: Record<string, Draw> = {
  s33_cond_on_event: drawS33CondOnEvent,
  s34_cond_pdf_delta_slab: drawS34CondPdfDeltaSlab,
  s35_slicing_3d_mountain: drawS35Slicing3DMountain,
  s36_mult_rule_total_prob: drawS36MultRuleTotalProb,
  s37_disc_independence_question: drawS37DiscIndependenceQuestion,
  s38_disc_trap_resolved: drawS38DiscTrapResolved,
  s39_cond_expectation_iterated: drawS39CondExpectationIterated,
  s40_act5_to_act6_stick_intro: drawS40StickIntro,
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
