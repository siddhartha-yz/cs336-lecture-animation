import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  ease,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Analytical Math & Pure-Geometry Helpers (True 3B1B v4 · ZERO g.rect())
// ---------------------------------------------------------------------------

/** Smooth strictly increasing map g(x) on x in [0, 3.1] with exact closed-form derivative & inverse. */
function gInc(x: number): number {
  return 0.14 + 0.14 * x + 0.29 * x * x;
}

function gIncPrime(x: number): number {
  return 0.14 + 0.58 * x;
}

function hInc(y: number): number {
  const disc = Math.max(0, 0.14 * 0.14 - 4 * 0.29 * (0.14 - y));
  return (-0.14 + Math.sqrt(disc)) / (2 * 0.29);
}

/** Smooth strictly decreasing hyperbola g(x) on x in [0.35, 3.2] (trip-time T = 200/V geometry). */
function gDec(x: number): number {
  return 3.15 / (x + 0.65);
}

function gDecPrime(x: number): number {
  const d = x + 0.65;
  return -3.15 / (d * d);
}

/**
 * Exact analytical flat-steep-flat S-curve g_S(x) mapping [-3, 3] strictly onto [0, 2]:
 *   s(x) = 1 / (1 + exp(-k * x)) + eps * x
 *   g_S(x) = 2 * (s(x) - s(-3)) / (s(3) - s(-3))
 * Guarantees g_S(-3) = 0, g_S(0) = 1, g_S(3) = 2, and exact finite bimodal PDF
 *   f_Y(g_S(x)) = (1/6) / g_S'(x)
 * with exact integral = 1.000000 and ~12.5x peak-to-trough U-shaped ratio.
 */
const SIG_K = 1.75;
const SIG_EPS = 0.028;

function sigRaw(x: number): number {
  return 1 / (1 + Math.exp(-SIG_K * x)) + SIG_EPS * x;
}

const SIG_MIN = sigRaw(-3);
const SIG_MAX = sigRaw(3);
const SIG_SPAN = SIG_MAX - SIG_MIN;

function gSigmoid(x: number): number {
  return (2 * (sigRaw(x) - SIG_MIN)) / SIG_SPAN;
}

function gSigmoidPrime(x: number): number {
  const s = 1 / (1 + Math.exp(-SIG_K * x));
  return (2 * (SIG_K * s * (1 - s) + SIG_EPS)) / SIG_SPAN;
}

/** Exact derived PDF f_Y(y) for X ~ Unif[-3, 3] under Y = gSigmoid(X), evaluated at y = gSigmoid(x). */
function sigmoidPdfAtX(x: number): number {
  return (1 / 6) / gSigmoidPrime(x);
}

/** Exact cubic PDF f_Y(y) = 1 / (6 * y^(2/3)) for X ~ Unif[0, 2], Y = X^3 on (0, 8]. */
function cubicPdf(y: number): number {
  if (y <= 1e-4 || y > 8) return 0;
  return 1 / (6 * Math.pow(y, 2 / 3));
}

/** Crisp vertical 3B1B vector curly brace spanning y0..y1 at horizontal baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'right' as 'left' | 'right',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const span = bot - top;
  if (a <= 0.01 || span < 14) return;
  const s = dir === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.14);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (bot - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, bot - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, bot - r], [xMid, bot - r * 0.4], [xMid, bot], [x, bot], color, {st, a, glow});
}

/** Filled polygon rectangle built strictly via g.poly (ZERO g.rect() calls). */
function drawPatchPoly(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  fill: string,
  {
    fill2,
    fillAlpha = 0.24,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(x1 - x0) < 1 || Math.abs(y1 - y0) < 1) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, fill2, fillAlpha, line, st, a, glow, main},
  );
}

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
    glow = 8,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, a * 0.96, true, false, glow);
    }
  }
}

/** Crisp vector checkmark inside a glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.4, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.4, a: a * 0.9, glow});
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    a,
    true,
    false,
    glow,
  );
}

/** Closed circle points for loupe apertures and masks. */
function circlePts(cx: number, cy: number, r: number, segs = 48): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

/** Hand-inked sampled curve on 300gsm archival cotton paper (strictly PAPER_INK.*). */
function drawInkCurve(
  g: Stage,
  pts: readonly Point[],
  color: string,
  {st = 2.0, a = 1, t = 1, wobble = 0.2, seed = 1}: {st?: number; a?: number; t?: number; wobble?: number; seed?: number} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01 || pts.length < 2) return;
  const totalSegs = pts.length - 1;
  const maxF = u * totalSegs;
  for (let i = 0; i < totalSegs; i++) {
    const segT = clamp(maxF - i);
    if (segT <= 0.005) break;
    const p0 = pts[i];
    const p1 = pts[i + 1];
    g.inkLine([p0[0], p0[1], p1[0], p1[1]], color, {
      st,
      a,
      t: segT,
      wobble,
      wetTip: false,
      seed: seed + i * 7,
    });
  }
}

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09..s16) — Monotonic Shortcut, Q2 Hold, Cotton-Paper Plate #1
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: A Direct Shortcut From Density to Density
  // frames=3516, speechFrames=3477, maxAnimFinish<=3462
  // =========================================================================
  s09_monotonic_shortcut_motivation: (g, b) => {
    const intro = b.intro(0.5);
    const tTwoStep = onAt(b, 43, 66); // "CDF method solves every derived distribution" (43..306)
    const tBypassQ = onAt(b, 523, 66); // "special cases where we can bypass the CDF completely" (523..706)
    const tDirectBridge = onAt(b, 871, 84); // "when Y = g(X) is strictly monotonic, one formula leaps straight from f_X to f_Y" (871..1200)
    const tMonoBadge = onAt(b, 1024, 66); // "one formula leaps straight from f_X to f_Y" (1024..1200)
    const tPhaseCurve = onAt(b, 1432, 72); // "It reveals deep geometric intuition..." (1432..1705)
    const tCurveDraw = onAt(b, 1510, 84); // smooth strictly increasing curve y = g(x)
    const tOneToOne = onAt(b, 2088, 72); // "strictly monotonic curves establish a strict one to one pairing" (2088..2414)
    const tSweep = onAt(b, 2149, 250); // sweeps unique (x, y) pairing along curve (settles 2399)
    const tInverse = onAt(b, 2521, 90); // "Every reachable y traces back to a single unique x through x = h(y)" (2521..2824)
    const tNoFold = onAt(b, 2886, 84); // "No distant regions of x ever fold on top of each other inside y" (2886..3070)
    const tMicroPreview = onAt(b, 3260, 110); // "track tiny probability intervals directly across the curve" (3260..3455, settles 3370 <= 3462)

    const [p1Out, p2In] = phaseSwap(tPhaseCurve);

    // ---- PHASE 1 (f = 0 .. 1464): Two-Step CDF Detour vs Direct Monotonic Shortcut ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'Bypassing the Two-Step CDF Detour', 960, 74, 34, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Left Input Density Node (f_X) and Right Output Density Node (f_Y) — pure luminous geometry, ZERO boxes!
      const lx = 330;
      const rx = 1590;
      const ny = 520;

      // Miniature glowing cyan density silhouette under f_X(x)
      const axIn = createAxes2D({x0: 190, x1: 470, y0: 660, y1: 550, xRange: [-2.2, 2.2], yRange: [0, 0.5]});
      const bellIn = (u: number) => 0.42 * Math.exp(-0.65 * u * u);
      drawAxes2D(g, axIn, {a: a1 * 0.72, xTicks: [], yTicks: [], gridAlpha: 0});
      drawShadedArea(g, axIn, bellIn, -2.1, 2.1, P.cyan, {fillAlpha: 0.22, a: a1, steps: 56});
      drawCurve2D(g, axIn, bellIn, {color: P.cyan, st: 3.4, a: a1, glow: 10, steps: 56});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, lx, ny - 26, 46, 'formula', {a: a1, glow: 10});

      // Miniature glowing gold warped density silhouette under f_Y(y)
      const axOut = createAxes2D({x0: 1450, x1: 1730, y0: 660, y1: 550, xRange: [-2.2, 2.2], yRange: [0, 0.5]});
      const bellOut = (u: number) => 0.22 * Math.exp(-1.4 * (u + 0.9) * (u + 0.9)) + 0.36 * Math.exp(-0.9 * (u - 0.65) * (u - 0.65));
      drawAxes2D(g, axOut, {a: a1 * 0.72, xTicks: [], yTicks: [], gridAlpha: 0});
      drawShadedArea(g, axOut, bellOut, -2.1, 2.1, P.gold, {fillAlpha: 0.22, a: a1, steps: 56});
      drawCurve2D(g, axOut, bellOut, {color: P.gold, st: 3.4, a: a1, glow: 10, steps: 56});
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, rx, ny - 26, 46, 'formula', {a: a1, glow: 10});

      // Upper 2-Step CDF Detour Arc: f_X -> F_Y -> f_Y (dims smoothly when bypass question & shortcut arrive)
      if (tTwoStep > 0.005) {
        const cdfDim = mix(1.0, 0.34, ease(tDirectBridge));
        const aDet = a1 * tTwoStep * cdfDim;
        const midX = 960;
        const midY = 258;

        g.tex(`\\textcolor{${P.gloss}}{F_Y(y) = P(g(X) \\le y)}`, midX, midY, 34, 'formula', {
          a: aDet,
          glow: 4 * cdfDim,
        });
        safeText(g, 'Step 1: Integrate CDF', 505, 250, 22, 'gloss', {color: P.gloss, a: aDet * 0.9});
        safeText(g, 'Step 2: Differentiate', 1415, 250, 22, 'gloss', {color: P.gloss, a: aDet * 0.9});

        drawCalloutArc(g, [lx + 72, ny - 64], [midX - 210, midY + 14], {
          bend: -0.22,
          color: P.gloss,
          st: 2.6,
          a: aDet,
          t: tTwoStep,
          dashed: true,
          arrow: false,
          glow: 4 * cdfDim,
        });
        drawCalloutArc(g, [midX + 210, midY + 14], [rx - 72, ny - 64], {
          bend: -0.22,
          color: P.gloss,
          st: 2.6,
          a: aDet,
          t: tTwoStep,
          dashed: true,
          arrow: false,
          glow: 4 * cdfDim,
        });

        // Subtle coral bypass slash across F_Y when Tsitsiklis asks "bypass the CDF completely?"
        if (tBypassQ > 0.005) {
          const [qA, bA] = crossfade(tDirectBridge);
          if (qA > 0.008) {
            safeText(g, 'Bypass the CDF?', midX, 370, 26, 'anchor', {
              color: P.gold,
              a: a1 * tBypassQ * qA,
              weight: 700,
            });
          }
          if (bA > 0.008) {
            g.line([midX - 180, midY + 24, midX + 180, midY - 24], P.coral, 3.0, a1 * bA * 0.65, false, false, false, 6);
          }
        }
      }

      // Direct Golden Shortcut Bridge cutting straight from f_X(x) to f_Y(y)
      if (tDirectBridge > 0.005) {
        const uBr = ease(tDirectBridge);
        const bx0 = lx + 112;
        const bx1 = rx - 112;
        const bEnd = mix(bx0, bx1, uBr);
        g.line([bx0, ny - 26, bEnd, ny - 26], P.gold, 5.2, a1 * tDirectBridge, uBr > 0.35, true, false, 16);
        if (uBr <= 0.4) {
          drawGlowDot(g, bEnd, ny - 26, 7.0, P.gold, {a: a1 * tDirectBridge * (1 - uBr / 0.4), glow: 14});
        }

        if (tMonoBadge > 0.005) {
          g.tex(
            `\\textcolor{${P.purple}}{Y = g(X)} \\quad\\text{strictly monotonic}`,
            960,
            ny - 84,
            34,
            'formula',
            {color: P.white, a: a1 * clamp(tMonoBadge * 1.4), write: tMonoBadge, glow: 10},
          );
          safeText(g, 'Direct Density-to-Density Formula', 960, 622, 26, 'anchor', {
            color: P.gold,
            a: a1 * tMonoBadge,
            weight: 700,
          });
        }
      }
    }

    // ---- PHASE 2 (f = 1472 .. 3516): Strict 1-to-1 Pairing & Unique Inverse x = h(y) ----
    if (p2In > 0.004) {
      const a2 = p2In;

      safeText(g, 'Strict Monotonicity  ·  One-to-One Pairing', 960, 72, 34, 'anchor', {
        color: P.purple,
        a: a2,
        weight: 700,
      });

      // Left Isotropic Monotonic Curve Stage (x0=175..855, y0=755..175 -> 200 px/unit approx)
      const ax = createAxes2D({
        x0: 175,
        x1: 855,
        y0: 755,
        y1: 175,
        xRange: [0, 3.2],
        yRange: [0, 3.2],
      });
      drawAxes2D(g, ax, {a: a2 * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 32, ax.y0, 26, 'formula', {a: a2 * 0.92});
      g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 36, 26, 'formula', {a: a2 * 0.92});

      // Strictly increasing curve y = g(x)
      if (tCurveDraw > 0.005) {
        drawCurve2D(g, ax, gInc, {
          color: P.purple,
          st: 4.4,
          a: a2 * tCurveDraw,
          t: tCurveDraw,
          xMin: 0.05,
          xMax: 2.95,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.purple}}{y = g(x)}`, ax.px(1.88), ax.py(gInc(2.5)) - 22, 30, 'formula', {
          a: a2 * clamp(tCurveDraw * 1.4),
          write: tCurveDraw,
          glow: 8,
        });
      }

      // Live sweeping 1-to-1 vertical & horizontal probe rays
      if (tSweep > 0.005) {
        const xProbe = mix(0.68, 2.38, ease(tSweep));
        const yProbe = gInc(xProbe);
        const pxP = ax.px(xProbe);
        const pyP = ax.py(yProbe);
        const probeDim = mix(1.0, 0.25, ease(tMicroPreview));

        // Vertical cyan ray x -> (x, y)
        g.line([pxP, ax.y0, pxP, pyP], P.cyan, 2.4, a2 * tSweep * 0.88 * probeDim, false, false, true);
        // Horizontal gold ray (x, y) -> y
        g.line([pxP, pyP, ax.x0, pyP], P.gold, 2.4, a2 * tSweep * 0.88 * probeDim, false, false, true);
        drawGlowDot(g, pxP, ax.y0, 6.5, P.cyan, {a: a2 * tSweep * probeDim, glow: 10});
        drawGlowDot(g, ax.x0, pyP, 6.5, P.gold, {a: a2 * tSweep * probeDim, glow: 10});
        drawGlowDot(g, pxP, pyP, 8.5, P.white, {a: a2 * tSweep * probeDim, glow: 14, main: true});
        drawRing(g, pxP, pyP, 14, P.purple, {st: 2.2, a: a2 * tSweep * probeDim, glow: 8});

        // Reverse inverse arrow highlight from y -> curve -> x
        if (tInverse > 0.005 && probeDim > 0.05) {
          const invU = ease(tInverse);
          const hxEnd = mix(ax.x0, pxP, clamp(invU * 1.6));
          g.line([ax.x0, pyP, hxEnd, pyP], P.gold, 3.6, a2 * tInverse * probeDim, invU > 0.2, false, false, 12);
          const vyU = ease(clamp((invU - 0.45) / 0.55));
          if (vyU > 0.01) {
            g.line([pxP, pyP, pxP, mix(pyP, ax.y0, vyU)], P.cyan, 3.6, a2 * vyU * probeDim, vyU > 0.3, false, false, 12);
          }
          g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0 - 28, pyP, 26, 'formula', {a: a2 * tInverse * probeDim});
          g.tex(`\\textcolor{${P.cyan}}{x = h(y)}`, pxP, ax.y0 + 34, 24, 'formula', {a: a2 * tInverse * probeDim});
        }
      }

      // Preview micro-interval pairing directly across the curve (bridging cleanly into s10!)
      if (tMicroPreview > 0.005) {
        const uM = ease(tMicroPreview);
        const xa = 1.95;
        const xb = 2.25;
        const ya = gInc(xa);
        const yb = gInc(xb);
        const pxa = ax.px(xa);
        const pxb = ax.px(xb);
        const pya = ax.py(ya);
        const pyb = ax.py(yb);

        // Cyan vertical strip up to curve
        g.poly(
          [
            [pxa, ax.y0],
            [pxb, ax.y0],
            [pxb, mix(ax.y0, pyb, uM)],
            [pxa, mix(ax.y0, pya, uM)],
          ],
          {fill: P.cyan, fillAlpha: 0.24, a: a2 * tMicroPreview, st: 0, main: true},
        );
        g.line([pxa, ax.y0, pxb, ax.y0], P.cyan, 7.0, a2 * tMicroPreview, false, true, false, 12);
        // Coral horizontal strip onto y-axis
        const hU = ease(clamp((uM - 0.35) / 0.65));
        if (hU > 0.01) {
          g.poly(
            [
              [pxa, pya],
              [pxb, pyb],
              [mix(pxb, ax.x0, hU), pyb],
              [mix(pxa, ax.x0, hU), pya],
            ],
            {fill: P.coral, fillAlpha: 0.24, a: a2 * hU, st: 0, main: true},
          );
          g.line([ax.x0, pya, ax.x0, pyb], P.coral, 7.0, a2 * hU, false, true, false, 12);
        }
      }

      // ---- RIGHT STAGE (x = 995..1845): 1-to-1 Laws + Non-Monotonic Folding Contrast ----
      g.line([968, 150, 968, 825], P.axis, 1.3, a2 * 0.42, false, false, true);
      const rx = 1410;

      if (tOneToOne > 0.005) {
        safeText(g, 'Unique Bijection', rx, 178, 25, 'anchor', {
          color: P.cyan,
          a: a2 * tOneToOne,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{x} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{y = g(x)}`,
          rx,
          250,
          38,
          'formula',
          {color: P.white, a: a2 * clamp(tOneToOne * 1.4), write: tOneToOne, glow: 10},
        );
      }

      if (tInverse > 0.005) {
        safeText(g, 'Unique Inverse Recovery', rx, 344, 24, 'anchor', {
          color: P.gold,
          a: a2 * tInverse,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{x} = \\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y}) = \\textcolor{${P.purple}}{g^{-1}}(\\textcolor{${P.gold}}{y})`,
          rx,
          416,
          36,
          'formula',
          {color: P.white, a: a2 * clamp(tInverse * 1.4), write: tInverse, glow: 10},
        );
      }

      // Non-Monotonic Folding Counter-Sketch (y = 505..815) cleanly struck through!
      if (tNoFold > 0.005) {
        const aF = a2 * tNoFold;
        g.line([1045, 492, 1775, 492], P.axis, 1.2, aF * 0.45, false, false, true);
        safeText(g, 'No Folding Overlaps Allowed', rx, 536, 24, 'anchor', {
          color: P.coral,
          a: aF,
          weight: 700,
        });

        const axFold = createAxes2D({
          x0: 1175,
          x1: 1645,
          y0: 760,
          y1: 584,
          xRange: [-2.1, 2.1],
          yRange: [-0.15, 2.2],
        });
        // Dashed axes (arrow=false) + solid parabola
        g.line([axFold.x0, axFold.py(0), axFold.x1, axFold.py(0)], P.axis, 1.8, aF * 0.78, false, false, true);
        g.line([axFold.px(0), axFold.y0, axFold.px(0), axFold.y1], P.axis, 1.8, aF * 0.78, false, false, true);
        drawCurve2D(g, axFold, u => 0.48 * u * u, {
          color: P.coral,
          st: 3.2,
          a: aF * 0.85,
          t: tNoFold,
          xMin: -2.0,
          xMax: 2.0,
          glow: 8,
        });
        // Horizontal probe hitting TWO x values (-1.45, +1.45) at same y
        const yHit = 0.48 * 1.45 * 1.45;
        const pyHit = axFold.py(yHit);
        g.line([axFold.px(-1.75), pyHit, axFold.px(1.75), pyHit], P.gold, 2.0, aF * 0.82, false, false, true);
        drawGlowDot(g, axFold.px(-1.45), pyHit, 7.0, P.coral, {a: aF, glow: 10});
        drawGlowDot(g, axFold.px(1.45), pyHit, 7.0, P.coral, {a: aF, glow: 10});
        g.tex(`\\textcolor{${P.coral}}{x_1}`, axFold.px(-1.45), axFold.py(0) + 28, 22, 'formula', {a: aF});
        g.tex(`\\textcolor{${P.coral}}{x_2}`, axFold.px(1.45), axFold.py(0) + 28, 22, 'formula', {a: aF});
        drawCross(g, 1716, 668, 22, P.coral, {st: 3.6, a: aF, glow: 10});
      }
    }
  },

  // =========================================================================
  // s10: Micro-Interval Stretch and Local Slope
  // frames=3943, speechFrames=3904, maxAnimFinish<=3889
  // =========================================================================
  s10_interval_stretch_derivation: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 40, 84); // "strictly increasing curve y = g(x)" (40..202)
    const tBlueStrip = onAt(b, 368, 72); // "tiny blue interval on the x axis from x to x + delta" (368..575)
    const tMapRed = onAt(b, 640, 96); // "Map both endpoints up through g(x) onto a matching red interval" (640..884)
    const tEquiv = onAt(b, 1063, 72); // "X falls in the blue strip if and only if Y falls in the red strip" (1063..1267)
    const tEqualMass = onAt(b, 1342, 66); // "Identical events must carry identical probability mass" (1342..1464)
    const tBlueProb = onAt(b, 1582, 72); // "blue strip's probability equals f_X(x) times delta" (1582..1856)
    const tRedProb = onAt(b, 1919, 72); // "red strip's probability equals f_Y(y) times the red length" (1919..2154)
    const tLoupe = onAt(b, 2441, 90); // "No, the curve's local slope stretches or shrinks it" (2441..2575)
    const tSlopeLen = onAt(b, 2756, 84); // "shifts y by roughly delta times slope dg by dx" (2756..2957)
    const tEquate = onAt(b, 3054, 84); // "Equating both interval probabilities gives f_X(x) delta = f_Y(y) delta (dg/dx)" (3054..3482)
    const tCancel = onAt(b, 3554, 66); // "Canceling delta from both sides" (3554..3622)
    const tLockLaw = onAt(b, 3671, 84); // "locks f_X(x) = f_Y(y) times dg by dx" (3671..3869, settles 3755 <= 3889)

    safeText(g, 'Micro-Interval Conservation · Local Slope', 960, 70, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: True 1:1 Isotropic Axes (200 px per math unit on BOTH x and y!) ----
    const ax = createAxes2D({
      x0: 190,
      x1: 830, // 640 px over [0, 3.2] -> 200 px/unit
      y0: 750,
      y1: 150, // 600 px over [0, 3.0] -> 200 px/unit
      xRange: [0, 3.2],
      yRange: [0, 3.0],
    });
    drawAxes2D(g, ax, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 30, ax.y0, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.coral}}{y}`, ax.x0, ax.y1 - 36, 26, 'formula', {a: intro * 0.92});

    // Strictly increasing curve y = g(x) = 0.14 + 0.14x + 0.29x^2
    if (tCurve > 0.005) {
      drawCurve2D(g, ax, gInc, {
        color: P.purple,
        st: 4.2,
        a: tCurve,
        t: tCurve,
        xMin: 0.04,
        xMax: 2.92,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.purple}}{y = g(x)}`, ax.px(1.96), ax.py(gInc(2.58)) - 22, 28, 'formula', {
        a: clamp(tCurve * 1.4),
        write: tCurve,
        glow: 8,
      });
    }

    // Exact analytical micro-interval [x0, x0 + delta] -> [y0, y1]
    // x0 = 2.08, delta = 0.28 -> x1 = 2.36
    // y0 = gInc(2.08) = 1.6858, y1 = gInc(2.36) = 2.0856 -> Delta y = 0.3998 = 1.428 * delta (visibly stretched 1.43x!)
    const x0 = 2.08;
    const delta = 0.28;
    const x1 = x0 + delta;
    const y0 = gInc(x0);
    const y1 = gInc(x1);
    const px0 = ax.px(x0);
    const px1 = ax.px(x1);
    const py0 = ax.py(y0);
    const py1 = ax.py(y1);

    // Blue interval on x-axis
    if (tBlueStrip > 0.005) {
      g.line([px0, ax.y0, px1, ax.y0], P.cyan, 8.0, tBlueStrip, false, true, false, 14);
      g.line([px0, ax.y0 - 8, px0, ax.y0 + 8], P.cyan, 2.4, tBlueStrip);
      g.line([px1, ax.y0 - 8, px1, ax.y0 + 8], P.cyan, 2.4, tBlueStrip);
      drawBrace(g, px0, px1, ax.y0 + 14, {dir: 'down', depth: 15, color: P.cyan, st: 2.2, a: tBlueStrip, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{\\delta}`, (px0 + px1) * 0.5, ax.y0 + 54, 26, 'formula', {
        a: tBlueStrip,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, px0 - 20, ax.y0 + 26, 22, 'formula', {a: tBlueStrip * 0.9});
    }

    // Projection up through curve onto taller red interval on y-axis
    if (tMapRed > 0.005) {
      const upU = ease(clamp(tMapRed * 1.55));
      const leftU = ease(clamp((tMapRed - 0.35) / 0.65));

      // Vertical cyan strip from x-axis up to curve
      g.poly(
        [
          [px0, ax.y0],
          [px1, ax.y0],
          [px1, mix(ax.y0, py1, upU)],
          [px0, mix(ax.y0, py0, upU)],
        ],
        {fill: P.cyan, fillAlpha: 0.22, a: tMapRed, st: 0, main: true},
      );
      g.line([px0, ax.y0, px0, mix(ax.y0, py0, upU)], P.cyan, 2.0, tMapRed * 0.85, false, false, true);
      g.line([px1, ax.y0, px1, mix(ax.y0, py1, upU)], P.cyan, 2.0, tMapRed * 0.85, false, false, true);

      // Horizontal coral strip from curve across to y-axis
      if (leftU > 0.01) {
        g.poly(
          [
            [px0, py0],
            [px1, py1],
            [mix(px1, ax.x0, leftU), py1],
            [mix(px0, ax.x0, leftU), py0],
          ],
          {fill: P.coral, fillAlpha: 0.22, a: leftU, st: 0, main: true},
        );
        g.line([px0, py0, mix(px0, ax.x0, leftU), py0], P.coral, 2.0, leftU * 0.85, false, false, true);
        g.line([px1, py1, mix(px1, ax.x0, leftU), py1], P.coral, 2.0, leftU * 0.85, false, false, true);

        // Glowing red interval segment on y-axis + left vertical brace
        g.line([ax.x0, py0, ax.x0, py1], P.coral, 8.0, leftU, false, true, false, 14);
        g.line([ax.x0 - 8, py0, ax.x0 + 8, py0], P.coral, 2.4, leftU);
        g.line([ax.x0 - 8, py1, ax.x0 + 8, py1], P.coral, 2.4, leftU);
        drawVerticalBrace(g, ax.x0 - 14, py1, py0, {
          dir: 'left',
          depth: 15,
          color: P.coral,
          st: 2.2,
          a: leftU,
          glow: 6,
        });

        // Smooth phaseSwap on left-axis length label: \Delta y -> \delta \frac{dg}{dx}
        const [dyOut, dgdIn] = phaseSwap(tSlopeLen);
        if (dyOut > 0.008) {
          g.tex(`\\textcolor{${P.coral}}{\\Delta y}`, ax.x0 - 66, (py0 + py1) * 0.5, 26, 'formula', {
            a: leftU * dyOut,
            glow: 8,
          });
        }
        if (dgdIn > 0.008) {
          g.tex(`\\textcolor{${P.coral}}{\\delta\\,\\tfrac{dg}{dx}}`, ax.x0 - 78, (py0 + py1) * 0.5, 25, 'formula', {
            a: leftU * dgdIn,
            glow: 8,
          });
        }
      }

      // Highlighted exact curve patch dot
      drawGlowDot(g, px0, py0, 5.5, P.gold, {a: upU, glow: 10});
      drawGlowDot(g, px1, py1, 5.5, P.gold, {a: upU, glow: 10});
    }

    // ---- LOCAL TANGENT MAGNIFYING LOUPE (pure vector circular lens in upper-left open sky!) ----
    if (tLoupe > 0.005) {
      const aL = tLoupe;
      const lxC = 374;
      const lyC = 310;
      const lR = 122;

      // Subtle tangent leader rays connecting the micro-patch on the curve to the loupe rim
      g.line([px0 - 6, py0 - 8, lxC + lR * 0.72, lyC + lR * 0.68], P.gold, 1.5, aL * 0.55, false, false, true);
      g.line([px1 - 10, py1 - 4, lxC + lR * 0.94, lyC - lR * 0.25], P.gold, 1.5, aL * 0.55, false, false, true);

      // Dark circular interior mask + radiant gold optical ring (ZERO g.rect()!)
      const lensPts = circlePts(lxC, lyC, lR, 56);
      g.poly(lensPts, {fill: P.bg, fillAlpha: 0.94, a: aL, st: 0, main: false});
      drawRing(g, lxC, lyC, lR, P.gold, {st: 2.6, a: aL * 0.92, glow: 10});

      // Exact zoomed slope triangle inside loupe: exact slope = gIncPrime(2.22) = 1.428!
      const triW = 72;
      const triH = triW * gIncPrime(x0 + delta * 0.5); // 102.8 px (exact analytical tangent!)
      const tx0 = lxC - triW * 0.68;
      const ty0 = lyC + triH * 0.44;
      const tx1 = tx0 + triW;
      const ty1 = ty0 - triH;

      // Translucent gold interior triangle
      g.poly(
        [
          [tx0, ty0],
          [tx1, ty0],
          [tx1, ty1],
        ],
        {fill: P.gold, fillAlpha: 0.14, a: aL, st: 0, main: false},
      );
      // Base \delta (cyan)
      g.line([tx0, ty0, tx1, ty0], P.cyan, 4.0, aL, false, true, false, 10);
      // Vertical rise \delta * dg/dx (coral)
      g.line([tx1, ty0, tx1, ty1], P.coral, 4.0, aL, false, true, false, 10);
      // Tangent hypotenuse (violet/gold)
      g.line([tx0 - 12, ty0 + 12 * gIncPrime(x0 + delta * 0.5), tx1 + 10, ty1 - 10 * gIncPrime(x0 + delta * 0.5)], P.purple, 3.8, aL, false, true, false, 12);
      drawGlowDot(g, tx0, ty0, 5.0, P.gold, {a: aL, glow: 8});
      drawGlowDot(g, tx1, ty1, 5.0, P.gold, {a: aL, glow: 8});

      // Crisp loupe triangle annotations (comfortably inside rim with generous margin)
      g.tex(`\\textcolor{${P.cyan}}{\\delta}`, (tx0 + tx1) * 0.5, ty0 + 24, 24, 'formula', {a: aL});
      g.tex(`\\textcolor{${P.purple}}{\\tfrac{dg}{dx}}`, tx0 - 16, (ty0 + ty1) * 0.5 - 12, 23, 'formula', {a: aL});
      if (tSlopeLen > 0.005) {
        g.tex(`\\textcolor{${P.coral}}{\\delta\\tfrac{dg}{dx}}`, tx1 + 42, (ty0 + ty1) * 0.5, 22, 'formula', {
          a: tSlopeLen,
          glow: 6,
        });
      }
    }

    // ---- RIGHT ALGEBRAIC DERIVATION STAGE (x = 940..1855) ----
    g.line([925, 146, 925, 832], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1390;

    // Row 1 (y = 186): Equivalent Events -> Equal Probabilities (phaseSwap)
    const [evOut, eqMassIn] = phaseSwap(tEqualMass);
    if (tEquiv > 0.005 && evOut > 0.005) {
      safeText(g, 'One-to-One Event Equivalence', rx, 140, 21, 'gloss', {
        color: P.gloss,
        a: tEquiv * evOut,
        weight: 700,
      });
      g.tex(
        `\\{\\textcolor{${P.cyan}}{x \\le X \\le x+\\delta}\\} \\;\\iff\\; \\{\\textcolor{${P.coral}}{y \\le Y \\le y+\\Delta y}\\}`,
        rx,
        192,
        29,
        'formula',
        {color: P.white, a: clamp(tEquiv * 1.4) * evOut, write: tEquiv, glow: 8},
      );
    }
    if (eqMassIn > 0.005) {
      safeText(g, 'Identical Events Carry Equal Probability', rx, 140, 21, 'gloss', {
        color: P.green,
        a: eqMassIn,
        weight: 700,
      });
      g.tex(
        `P\\bigl(\\textcolor{${P.cyan}}{x \\le X \\le x+\\delta}\\bigr) \\;=\\; P\\bigl(\\textcolor{${P.coral}}{y \\le Y \\le y+\\Delta y}\\bigr)`,
        rx,
        192,
        29,
        'formula',
        {color: P.white, a: eqMassIn, glow: 8},
      );
    }

    // Row 2 (y = 296): Blue Strip Area
    if (tBlueProb > 0.005) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{\\text{blue strip}}) \\;\\approx\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.cyan}}{\\delta}`,
        rx,
        296,
        32,
        'formula',
        {color: P.white, a: clamp(tBlueProb * 1.4), write: tBlueProb, glow: 8},
      );
    }

    // Row 3 (y = 398): Red Strip Area -> Substitutes \Delta y = \delta (dg/dx) via phaseSwap!
    const [redRawOut, redSlopeIn] = phaseSwap(tSlopeLen);
    if (tRedProb > 0.005 && redRawOut > 0.005) {
      g.tex(
        `P(\\textcolor{${P.coral}}{\\text{red strip}}) \\;\\approx\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.coral}}{\\Delta y}`,
        rx,
        398,
        32,
        'formula',
        {color: P.white, a: clamp(tRedProb * 1.4) * redRawOut, write: tRedProb, glow: 8},
      );
    }
    if (redSlopeIn > 0.005) {
      g.tex(
        `P(\\textcolor{${P.coral}}{\\text{red strip}}) \\;\\approx\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.coral}}{\\delta}\\,\\textcolor{${P.purple}}{\\frac{dg}{dx}}`,
        rx,
        398,
        32,
        'formula',
        {color: P.white, a: redSlopeIn, glow: 8},
      );
    }

    // Row 4 (y = 562): Equate Both Sides + Animated Coral Cancellation Slashes on BOTH \delta glyphs
    if (tEquate > 0.005) {
      g.line([1000, 482, 1785, 482], P.axis, 1.3, tEquate * 0.55, false, false, true);
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.cyan}}{\\delta} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.coral}}{\\delta}\\,\\textcolor{${P.purple}}{\\frac{dg}{dx}}`,
        rx,
        562,
        36,
        'formula',
        {color: P.white, a: clamp(tEquate * 1.4), write: tEquate, glow: 10},
      );
      if (tCancel > 0.005) {
        const cU = ease(tCancel);
        // Exact \delta glyph centers measured via compileTex at (1390, 562, size=36):
        const d1x = 1320.8;
        const d2x = 1496.5;
        const dy = 561.4;
        g.line([d1x - 13, dy + 18, mix(d1x - 13, d1x + 13, cU), mix(dy + 18, dy - 18, cU)], P.coral, 3.8, cU, false, true, false, 10);
        g.line([d2x - 13, dy + 18, mix(d2x - 13, d2x + 13, cU), mix(dy + 18, dy - 18, cU)], P.coral, 3.8, cU, false, true, false, 10);
      }
    }

    // Row 5 (y = 758): Hero Core Balance Identity (settles 3755 <= 3889)
    if (tLockLaw > 0.005) {
      g.line([1000, 654, 1785, 654], P.gold, 1.8, tLockLaw * 0.72, false, false, false, 8);
      safeText(g, 'Monotonic Density Balance', rx, 686, 22, 'anchor', {
        color: P.gold,
        a: tLockLaw,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.purple}}{\\frac{dg}{dx}}`,
        rx,
        762,
        42,
        'formula',
        {color: P.white, a: clamp(tLockLaw * 1.4), write: tLockLaw, glow: 14},
      );
    }
  },

  // =========================================================================
  // s11: Eliminating X Through the Inverse Function
  // frames=3559, speechFrames=3520, maxAnimFinish<=3505
  // =========================================================================
  s11_eliminating_x_via_inverse: (g, b) => {
    const intro = b.intro(0.5);
    const tColorXY = onAt(b, 536, 66); // "both little x and little y sit inside the same equation" (536..701)
    const tCaution = onAt(b, 875, 66); // "x and y are never free independent arguments here" (875..1051)
    const tLockedPair = onAt(b, 1115, 78); // "locked pair tied directly together by y = g(x)" (1115..1343)
    const tSlideFwd = onAt(b, 1420, 120); // "Fix any x and y is fixed at g(x)" (1420..1564)
    const tSlideInv = onAt(b, 1643, 140); // "Conversely fix any y and x is recovered through x = h(y)" (1643..1912)
    const tGoalY = onAt(b, 2068, 66); // "explicit formula for f_Y purely as a function of y" (2068..2270)
    const tDivide = onAt(b, 2350, 78); // "Move the slope dg/dx to the denominator" (2350..2467)
    const tSubArc = onAt(b, 2531, 78); // "replace every x with h(y)" (2531..2629)
    const tForm1 = onAt(b, 2723, 96); // "f_Y(y) = f_X(h(y)) / g'(h(y))" (2723..3088)
    const tForm2 = onAt(b, 3164, 96); // "By the inverse derivative rule... f_X(h(y)) * dh/dy" (3164..3480, settles 3260 <= 3505)

    // Top Floating Header & Hero Identity (smoothly color-binds x -> cyan, y -> gold via crossfade)
    safeText(g, 'Eliminating x via the Unique Inverse', 960, 68, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    const [neutA, colA] = crossfade(tColorXY);
    if (neutA > 0.008) {
      g.tex(
        `\\textcolor{${P.white}}{f_X(x)} \\;=\\; \\textcolor{${P.white}}{f_Y(y)}\\,\\textcolor{${P.white}}{\\frac{dg}{dx}}(\\textcolor{${P.white}}{x})`,
        960,
        152,
        42,
        'formula',
        {color: P.white, a: intro * neutA, glow: 6},
      );
    }
    if (colA > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.purple}}{\\frac{dg}{dx}}(\\textcolor{${P.cyan}}{x})`,
        960,
        152,
        42,
        'formula',
        {color: P.white, a: intro * colA, glow: 10},
      );
    }

    // Subtle warning badge swapping into locked-pair badge directly beneath top identity
    const [cautOut, lockIn] = phaseSwap(tLockedPair);
    if (tCaution > 0.005 && cautOut > 0.005) {
      safeText(g, 'x and y Are Never Independent Arguments', 960, 224, 24, 'anchor', {
        color: P.coral,
        a: tCaution * cautOut,
        weight: 700,
      });
    }
    if (lockIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{y} = \\textcolor{${P.purple}}{g}(\\textcolor{${P.cyan}}{x}) \\quad\\iff\\quad \\textcolor{${P.cyan}}{x} = \\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y})`,
        960,
        228,
        30,
        'formula',
        {color: P.white, a: lockIn, glow: 8},
      );
    }

    // ---- LEFT STAGE (x = 135..835, y = 290..800): Live Locked-Pair Bijection Curve ----
    const ax = createAxes2D({
      x0: 175,
      x1: 815,
      y0: 765,
      y1: 295,
      xRange: [0, 3.2],
      yRange: [0, 3.2],
    });
    drawAxes2D(g, ax, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 28, ax.y0, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 30, 24, 'formula', {a: intro * 0.9});
    drawCurve2D(g, ax, gInc, {color: P.purple, st: 4.0, a: intro, xMin: 0.05, xMax: 2.95, glow: 12});
    g.tex(`\\textcolor{${P.purple}}{y = g(x)}`, ax.px(1.88), ax.py(gInc(2.5)) - 22, 26, 'formula', {a: intro * 0.92});

    // Live locked point (x, y) sliding forward when fixing x, then traced backward from fixed y via h(y)
    const xCur = mix(mix(1.35, 2.32, ease(tSlideFwd)), hInc(1.32), ease(tSlideInv));
    const yCur = gInc(xCur);
    const pxC = ax.px(xCur);
    const pyC = ax.py(yCur);

    const aPair = intro * clamp(0.45 + 0.55 * tLockedPair);
    g.line([pxC, ax.y0, pxC, pyC], P.cyan, 2.8, aPair * 0.9, false, false, true);
    g.line([pxC, pyC, ax.x0, pyC], P.gold, 2.8, aPair * 0.9, false, false, true);
    drawGlowDot(g, pxC, ax.y0, 7.0, P.cyan, {a: aPair, glow: 12});
    drawGlowDot(g, ax.x0, pyC, 7.0, P.gold, {a: aPair, glow: 12});
    drawGlowDot(g, pxC, pyC, 9.0, P.white, {a: aPair, glow: 14, main: true});
    drawRing(g, pxC, pyC, 15, P.purple, {st: 2.4, a: aPair, glow: 8});

    // Clean dynamic axis labels using phaseSwap between forward x->g(x) and inverse y->h(y)
    const [fwdLblOut, invLblIn] = phaseSwap(tSlideInv);
    if (fwdLblOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{x}`, pxC, ax.y0 + 30, 24, 'formula', {a: aPair * fwdLblOut});
      g.tex(`\\textcolor{${P.gold}}{g(x)}`, ax.x0 - 44, pyC, 24, 'formula', {a: aPair * fwdLblOut});
    }
    if (invLblIn > 0.008) {
      // Glowing inverse arrows: gold from y-axis -> curve, cyan from curve -> x-axis
      g.line([ax.x0, pyC, pxC, pyC], P.gold, 3.6, invLblIn, true, false, false, 10);
      g.line([pxC, pyC, pxC, ax.y0], P.cyan, 3.6, invLblIn, true, false, false, 10);
      g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0 - 28, pyC, 24, 'formula', {a: invLblIn});
      g.tex(`\\textcolor{${P.cyan}}{h(y)}`, pxC, ax.y0 + 30, 24, 'formula', {a: invLblIn});
    }

    // ---- RIGHT STAGE (x = 945..1855): Eliminating x Step-by-Step ----
    g.line([920, 286, 920, 825], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1395;

    // Step 1 (y = 356): Isolate f_Y(y) = f_X(x) / g'(x)
    if (tGoalY > 0.005) {
      safeText(g, 'Goal: Pure Function of y Only', rx, 306, 22, 'anchor', {
        color: P.gold,
        a: tGoalY,
        weight: 700,
      });
    }
    if (tDivide > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X(x)}}{\\textcolor{${P.purple}}{g'}(\\textcolor{${P.cyan}}{x})}`,
        rx,
        396,
        38,
        'formula',
        {color: P.white, a: clamp(tDivide * 1.4), write: tDivide, glow: 8},
      );
    }

    // Curved substitution arc linking x = h(y) down to hero formula #1
    if (tSubArc > 0.005) {
      drawCalloutArc(g, [rx + 148, 404], [rx + 188, 536], {
        bend: -0.42,
        color: P.purple,
        st: 2.6,
        a: tSubArc,
        t: tSubArc,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{x} \\leftarrow \\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y})`, rx + 298, 470, 26, 'formula', {
        color: P.white,
        a: clamp(tSubArc * 1.4),
        write: tSubArc,
        glow: 8,
      });
    }

    // Step 2 (y = 562): Hero Increasing Density Formula #1
    if (tForm1 > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X}\\bigl(\\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y})\\bigr)}{\\textcolor{${P.purple}}{g'}\\bigl(\\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y})\\bigr)}`,
        rx,
        566,
        40,
        'formula',
        {color: P.white, a: clamp(tForm1 * 1.4), write: tForm1, glow: 12},
      );
    }

    // Step 3 (y = 746): Equivalent Inverse Derivative Form (settles 3260 <= 3505)
    if (tForm2 > 0.005) {
      g.line([1045, 658, 1745, 658], P.green, 1.6, tForm2 * 0.65, false, false, false, 6);
      safeText(g, 'Inverse Derivative Form', rx, 692, 22, 'anchor', {
        color: P.green,
        a: tForm2,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\textcolor{${P.cyan}}{f_X}\\bigl(\\textcolor{${P.purple}}{h}(\\textcolor{${P.gold}}{y})\\bigr)\\,\\textcolor{${P.green}}{\\frac{dh}{dy}}`,
        rx,
        768,
        38,
        'formula',
        {color: P.white, a: clamp(tForm2 * 1.4), write: tForm2, glow: 12},
      );
    }
  },

  // =========================================================================
  // s12: Direct Recheck on the Cubic Map Y = X Cubed
  // frames=3775, speechFrames=3736, maxAnimFinish<=3721
  // =========================================================================
  s12_cubic_direct_recheck: (g, b) => {
    const intro = b.intro(0.5);
    const tCubicDraw = onAt(b, 372, 90); // "g(x) = x^3 is strictly increasing across the entire real axis" (372..628)
    const tInv = onAt(b, 706, 78); // "Inverting y = x^3 gives unique inverse x = y^{1/3}" (706..972)
    const tSlope = onAt(b, 1060, 78); // "Differentiating x^3 gives local slope dg/dx = 3x^2" (1060..1325)
    const tBal = onAt(b, 1427, 78); // "Write our balance relation f_X(x) = f_Y(y) * 3x^2" (1427..1716)
    const tDiv = onAt(b, 1750, 72); // "Send 3x^2 to the denominator so f_Y = f_X / (3x^2)" (1750..2028)
    const tSubX = onAt(b, 2089, 72); // "eliminate x by substituting x = y^{1/3} everywhere" (2089..2310)
    const tSubEq = onAt(b, 2400, 90); // "x^2 becomes y^{2/3}, we get f_X(y^{1/3}) / (3 y^{2/3})" (2400..2785)
    const tUnif = onAt(b, 2876, 84); // "For X uniform on [0, 2], f_X = 1/2 for y in [0, 8]" (2876..3182)
    const tFinal = onAt(b, 3253, 96); // "Dividing gives 1/(6 y^{2/3}) on (0, 8] and zero outside" (3253..3500)
    const tCheck = onAt(b, 3551, 72); // "matches Lecture Ten's CDF answer without a single integral" (3551..3702, settles 3623 <= 3721)

    safeText(g, 'Instant Recheck  ·  Cubic Map', 960, 68, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-LEFT STAGE: Strictly Increasing Cubic Curve y = x^3 (x = 120..825, y = 148..485) ----
    const axCub = createAxes2D({
      x0: 145,
      x1: 815,
      y0: 472,
      y1: 152,
      xRange: [-1.1, 2.35],
      yRange: [-1.6, 9.2],
    });
    // Zero-origin axes inside the cubic stage
    const zx = axCub.px(0);
    const zy = axCub.py(0);
    g.line([axCub.x0, zy, axCub.x1 + 16, zy], P.gloss, 2.2, intro * 0.88, true, true);
    g.line([zx, axCub.y0, zx, axCub.y1 - 14], P.gloss, 2.2, intro * 0.88, true, true);
    g.tex(`\\textcolor{${P.cyan}}{x}`, axCub.x1 + 32, zy, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, zx, axCub.y1 - 30, 24, 'formula', {a: intro * 0.9});

    // Full real-axis cubic curve y = x^3
    if (tCubicDraw > 0.005) {
      drawCurve2D(g, axCub, u => u * u * u, {
        color: P.purple,
        st: 3.8,
        a: tCubicDraw * mix(1.0, 0.48, ease(tUnif)),
        t: tCubicDraw,
        xMin: -1.05,
        xMax: 2.08,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.purple}}{y = x^3}`, axCub.px(1.22), axCub.py(6.6), 28, 'formula', {
        a: clamp(tCubicDraw * 1.4),
        write: tCubicDraw,
        glow: 8,
      });
    }

    // Active Uniform domain highlight x in [0, 2] -> y in [0, 8]
    if (tUnif > 0.005) {
      drawCurve2D(g, axCub, u => u * u * u, {
        color: P.gold,
        st: 4.8,
        a: tUnif,
        t: tUnif,
        xMin: 0,
        xMax: 2.0,
        glow: 14,
      });
      const px2 = axCub.px(2);
      const py8 = axCub.py(8);
      g.line([zx, zy, px2, zy], P.cyan, 5.4, tUnif, false, true, false, 10);
      g.line([px2, zy, px2, py8], P.gold, 2.0, tUnif * 0.78, false, false, true);
      g.line([px2, py8, zx, py8], P.gold, 2.0, tUnif * 0.78, false, false, true);
      drawGlowDot(g, px2, py8, 7.5, P.gold, {a: tUnif, glow: 14});
      g.tex(`2`, px2, zy + 28, 22, 'formula', {color: P.cyan, a: tUnif});
      g.tex(`8`, zx - 26, py8, 22, 'formula', {color: P.gold, a: tUnif});
    }

    // Tangent slope segment at x = 1.45 when slope 3x^2 is discussed
    if (tSlope > 0.005) {
      const xs = 1.42;
      const ys = xs * xs * xs;
      const m = 3 * xs * xs;
      const dx = 0.28;
      g.line(
        [axCub.px(xs - dx), axCub.py(ys - m * dx), axCub.px(xs + dx), axCub.py(ys + m * dx)],
        P.green,
        3.2,
        tSlope * 0.92,
        false,
        false,
        false,
        10,
      );
      drawGlowDot(g, axCub.px(xs), axCub.py(ys), 6.5, P.green, {a: tSlope, glow: 12});
    }

    // ---- LOWER-LEFT DUAL DENSITY PLOTS: Input f_X(x) = 1/2 (Left) & Output f_Y(y) = 1/(6 y^{2/3}) (Right) ----
    if (tUnif > 0.005) {
      const axFx = createAxes2D({
        x0: 125,
        x1: 420,
        y0: 785,
        y1: 585,
        xRange: [-0.3, 2.5],
        yRange: [0, 0.75],
      });
      drawAxes2D(g, axFx, {a: tUnif * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      drawPatchPoly(g, axFx.px(0), axFx.py(0.5), axFx.px(2), axFx.y0, P.cyan, {
        fillAlpha: 0.26,
        line: P.cyan,
        st: 3.4,
        a: tUnif,
        glow: 10,
        main: true,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x) = \\tfrac{1}{2}}`, 275, 558, 24, 'formula', {a: tUnif, glow: 6});
      g.tex(`0`, axFx.px(0), axFx.y0 + 26, 20, 'formula', {color: P.gloss, a: tUnif});
      g.tex(`2`, axFx.px(2), axFx.y0 + 26, 20, 'formula', {color: P.cyan, a: tUnif});
      g.tex(`\\tfrac{1}{2}`, axFx.x0 - 26, axFx.py(0.5), 21, 'formula', {color: P.cyan, a: tUnif});
    }

    if (tFinal > 0.005) {
      const axFy = createAxes2D({
        x0: 495,
        x1: 865,
        y0: 785,
        y1: 565,
        xRange: [0, 9.4],
        yRange: [0, 1.05],
      });
      drawAxes2D(g, axFy, {a: tFinal * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      // Exact soaring curve 1/(6 y^(2/3)) over [0.07, 8] + crisp drop cliff at y = 8 + zero tail on (8, 9.2]
      drawShadedArea(g, axFy, cubicPdf, 0.07, 8.0, P.gold, {fill2: P.orange, fillAlpha: 0.28, a: tFinal, steps: 96});
      drawCurve2D(g, axFy, cubicPdf, {
        color: P.gold,
        st: 4.0,
        a: tFinal,
        t: tFinal,
        xMin: 0.07,
        xMax: 8.0,
        glow: 12,
        steps: 96,
      });
      const px8 = axFy.px(8);
      const pyCliff = axFy.py(cubicPdf(8));
      g.line([px8, pyCliff, px8, axFy.y0], P.gold, 2.2, tFinal * 0.85, false, false, true);
      g.line([px8, axFy.y0, axFy.px(9.2), axFy.y0], P.gold, 3.6, tFinal * 0.9, false, false, false, 6);
      drawGlowDot(g, px8, pyCliff, 5.5, P.gold, {a: tFinal, glow: 10});

      g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 710, 558, 26, 'formula', {a: tFinal, glow: 8});
      g.tex(`0`, axFy.px(0), axFy.y0 + 26, 20, 'formula', {color: P.gloss, a: tFinal});
      g.tex(`8`, px8, axFy.y0 + 26, 22, 'formula', {color: P.gold, a: tFinal});
    }

    // ---- RIGHT ALGEBRAIC VERIFICATION COLUMN (x = 940..1855) ----
    g.line([922, 146, 922, 832], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1390;

    // Row 1 (y = 186): Inverse & Local Slope side-by-side cleanly
    if (tInv > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x} = \\textcolor{${P.purple}}{y^{1/3}}`, 1170, 192, 34, 'formula', {
        color: P.white,
        a: clamp(tInv * 1.4),
        write: tInv,
        glow: 8,
      });
    }
    if (tSlope > 0.005) {
      g.tex(`\\textcolor{${P.green}}{\\frac{dg}{dx}} = \\textcolor{${P.green}}{3x^2}`, 1605, 192, 34, 'formula', {
        color: P.white,
        a: clamp(tSlope * 1.4),
        write: tSlope,
        glow: 8,
      });
    }

    // Row 2 (y = 326): Balance -> Divide by 3x^2 via phaseSwap
    const [balOut, divIn] = phaseSwap(tDiv);
    if (tBal > 0.005 && balOut > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\cdot \\textcolor{${P.green}}{3x^2}`,
        rx,
        326,
        38,
        'formula',
        {color: P.white, a: clamp(tBal * 1.4) * balOut, write: tBal, glow: 8},
      );
    }
    if (divIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X(x)}}{\\textcolor{${P.green}}{3x^2}}`,
        rx,
        326,
        40,
        'formula',
        {color: P.white, a: divIn, glow: 8},
      );
    }

    // Curved substitution callout arc when replacing x = y^{1/3}
    if (tSubX > 0.005) {
      drawCalloutArc(g, [1170, 232], [1165, 452], {
        bend: 0.28,
        color: P.purple,
        st: 2.4,
        a: tSubX,
        t: tSubX,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.purple}}{x^2 = y^{2/3}}`, 1070, 412, 24, 'formula', {a: tSubX, glow: 6});
    }

    // Row 3 (y = 486): Substituted General Cubic Formula
    if (tSubEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X}\\bigl(\\textcolor{${P.purple}}{y^{1/3}}\\bigr)}{\\textcolor{${P.green}}{3\\,y^{2/3}}}`,
        rx + 42,
        486,
        40,
        'formula',
        {color: P.white, a: clamp(tSubEq * 1.4), write: tSubEq, glow: 10},
      );
    }

    // Row 4 (y = 690): Final Hero Answer for Unif[0, 2] + Zero-Integral Checkmark (settles 3623 <= 3721)
    if (tFinal > 0.005) {
      g.line([1000, 586, 1790, 586], P.gold, 1.8, tFinal * 0.72, false, false, false, 8);
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\tfrac{1}{2}}{3\\,y^{2/3}} \\;=\\; \\textcolor{${P.gold}}{\\frac{1}{6\\,y^{2/3}}} \\qquad (0 < y \\le 8)`,
        rx,
        676,
        36,
        'formula',
        {color: P.white, a: clamp(tFinal * 1.4), write: tFinal, glow: 12},
      );
    }
    if (tCheck > 0.005) {
      drawCheckMark(g, 1142, 784, 19, P.green, {st: 3.4, a: tCheck, glow: 10});
      safeText(g, 'Exact Match · Zero Integrals Needed', 1425, 784, 25, 'anchor', {
        color: P.green,
        a: tCheck,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s13: INTERACTIVE QUESTION HOLD #2 — Flat-Steep-Flat Transformation Intuition
  // kind="question", frames=3106, speechFrames=3106, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (3091) -> 0 shimmer in hold!
  // - (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
  // - ZERO spoilers: all 3 candidate sketches styled identically & neutrally!
  // =========================================================================
  s13_flat_steep_sigmoid_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3091: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tUniformX = onAt(bLock, 467, 66); // "broad flat uniform density across its horizontal domain" (467..638)
    const tSCurve = onAt(bLock, 763, 96); // "strictly increasing S curve g(x) rising smoothly from zero to two" (763..1027)
    const tLeftFlat = onAt(bLock, 1348, 72); // "On the left g(x) runs very flat near height zero" (1348..1628)
    const tMidSteep = onAt(bLock, 1690, 72); // "In the middle g(x) shoots steeply upward through heights near one" (1690..1909)
    const tRightFlat = onAt(bLock, 1980, 72); // "On the right g(x) flattens out again near height two" (1980..2194)
    const tDarts = onAt(bLock, 2290, 108); // "dropping uniform darts onto the x axis and recording Y = g(X)" (2290..2604)
    const tPromptSwap = onAt(bLock, 2657, 52); // "Where will f_Y pile up tallest..." (2657..2768)
    const tOptA = onAt(bLock, 2820, 46); // "at one central peak" (2820..2867, settles 2866)
    const tOptB = onAt(bLock, 2908, 46); // "uniformly" (2908..2954, settles 2954)
    const tOptC = onAt(bLock, 2999, 54); // "or at two peaks near zero and two" (2999..3085, settles 3053 <= 3091!)

    const [hdrOut, promptIn] = phaseSwap(tPromptSwap);

    // Top Header Slot (y = 66)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Flat-Steep-Flat Monotonic Map', 960, 66, 33, 'anchor', {
        color: P.purple,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (promptIn > 0.005) {
      safeText(g, 'Where Will the Output Density Pile Up Tallest?', 960, 66, 34, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // ---- LEFT HERO S-CURVE STAGE (strictly x in [120..1040], y in [150..695] << 760!) ----
    const ax = createAxes2D({
      x0: 185,
      x1: 1015,
      y0: 530,
      y1: 170,
      xRange: [-3.25, 3.25],
      yRange: [0, 2.15],
    });
    drawAxes2D(g, ax, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 28, ax.y0, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 32, 24, 'formula', {a: intro * 0.9});

    // Horizontal dashed reference heights y = 1 and y = 2 (arrow=false!)
    for (const yv of [0, 1, 2]) {
      const sy = ax.py(yv);
      if (yv > 0) {
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.3, intro * 0.45, false, false, true);
      }
      g.tex(`${yv}`, ax.x0 - 28, sy, 22, 'formula', {color: P.gloss, a: intro * 0.92});
    }

    // Broad flat uniform cyan slab f_X(x) directly beneath the x-axis (y = 562..624 << 760!)
    if (tUniformX > 0.005) {
      const ux0 = ax.px(-3);
      const ux1 = ax.px(3);
      const uy0 = 570;
      const uy1 = 626;
      drawPatchPoly(g, ux0, uy0, ux1, uy1, P.cyan, {
        fillAlpha: 0.24,
        line: P.cyan,
        st: 2.8,
        a: tUniformX,
        glow: 10,
        main: true,
      });
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\text{Uniform}}`, (ux0 + ux1) * 0.5, uy1 + 36, 26, 'formula', {
        a: clamp(tUniformX * 1.4),
        write: tUniformX,
        glow: 6,
      });
    }

    // Three stretch visual highlight ribbons on the S-curve (left flat, middle steep, right flat)
    if (tLeftFlat > 0.005) {
      drawPatchPoly(g, ax.px(-3.0), ax.py(0.28), ax.px(-1.25), ax.y0, P.cyan, {
        fillAlpha: 0.14,
        a: tLeftFlat,
        st: 0,
      });
      safeText(g, 'Flat Near 0', ax.px(-2.15), ax.py(0.56), 22, 'anchor', {
        color: P.lightCyan,
        a: tLeftFlat,
        weight: 700,
      });
    }
    if (tMidSteep > 0.005) {
      drawPatchPoly(g, ax.px(-0.85), ax.py(1.75), ax.px(0.85), ax.py(0.25), P.gold, {
        fillAlpha: 0.1,
        a: tMidSteep,
        st: 0,
      });
      safeText(g, 'Steep Climb', ax.px(0.95), ax.py(0.98), 22, 'anchor', {
        color: P.gold,
        a: tMidSteep,
        weight: 700,
      });
    }
    if (tRightFlat > 0.005) {
      drawPatchPoly(g, ax.px(1.25), ax.py(2.06), ax.px(3.0), ax.py(1.72), P.cyan, {
        fillAlpha: 0.14,
        a: tRightFlat,
        st: 0,
      });
      safeText(g, 'Flat Near 2', ax.px(2.15), ax.py(1.48), 22, 'anchor', {
        color: P.lightCyan,
        a: tRightFlat,
        weight: 700,
      });
    }

    // Strictly increasing S-shaped curve y = g(x) rising smoothly from 0 to 2
    if (tSCurve > 0.005) {
      drawCurve2D(g, ax, gSigmoid, {
        color: P.purple,
        st: 4.6,
        a: tSCurve,
        t: tSCurve,
        xMin: -3.0,
        xMax: 3.0,
        glow: 14,
        steps: 108,
      });
      g.tex(`\\textcolor{${P.purple}}{y = g(x)}`, ax.px(-1.05), ax.py(1.88), 28, 'formula', {
        a: clamp(tSCurve * 1.4),
        write: tSCurve,
        glow: 8,
      });
    }

    // Evenly spaced uniform darts dropping onto x-axis & stopping cleanly ON the curve (ZERO answer spoiler!)
    if (tDarts > 0.005) {
      const dartXs = [-2.5, -1.875, -1.25, -0.625, 0, 0.625, 1.25, 1.875, 2.5];
      dartXs.forEach((dx, idx) => {
        const prog = ease(clamp(tDarts * 1.45 - idx * 0.05));
        if (prog <= 0.01) return;
        const sx = ax.px(dx);
        const sy = ax.py(gSigmoid(dx));
        const curY = mix(ax.y0, sy, prog);
        g.line([sx, ax.y0, sx, curY], P.white, 1.3, prog * 0.34, false, false, true);
        drawGlowDot(g, sx, ax.y0, 4.8, P.cyan, {a: prog * 0.9, glow: 8});
        drawGlowDot(g, sx, curY, 5.2, P.white, {a: prog * 0.85, glow: 8});
      });
    }

    // ---- RIGHT STAGE: THREE IDENTICALLY STYLED NEUTRAL CANDIDATES (x in [1155..1830], y in [160..715]) ----
    // Completely clears BOTH countdown zone (860..1060, 760..895) AND subtitle zone y = 885..1080!
    g.line([1105, 152, 1105, 718], P.axis, 1.2, intro * 0.36, false, false, true);

    const drawNeutralCandidate = (
      topY: number,
      botY: number,
      tag: string,
      fn: (yVal: number) => number,
      yMax: number,
      tVis: number,
    ) => {
      if (tVis <= 0.005) return;
      const axOpt = createAxes2D({
        x0: 1205,
        x1: 1795,
        y0: botY,
        y1: topY + 34,
        xRange: [0, 2],
        yRange: [0, yMax],
      });
      safeText(g, tag, 1500, topY + 10, 23, 'anchor', {color: P.white, a: tVis, weight: 700});
      g.line([axOpt.x0, axOpt.y0, axOpt.x1 + 26, axOpt.y0], P.gloss, 2.0, tVis * 0.85, true, false);
      for (const tk of [0, 1, 2]) {
        const tx = axOpt.px(tk);
        g.line([tx, axOpt.y0 - 4, tx, axOpt.y0 + 5], P.gloss, 1.6, tVis * 0.8);
        g.tex(`${tk}`, tx, axOpt.y0 + 22, 19, 'formula', {color: P.gloss, a: tVis * 0.88});
      }
      drawShadedArea(g, axOpt, fn, 0.02, 1.98, P.lightCyan, {fillAlpha: 0.18, a: tVis, steps: 64});
      drawCurve2D(g, axOpt, fn, {
        color: P.white,
        st: 3.2,
        a: tVis,
        t: tVis,
        xMin: 0.02,
        xMax: 1.98,
        glow: 6,
        steps: 64,
      });
    };

    // Option (A): Central Unimodal Peak at y = 1
    drawNeutralCandidate(
      146,
      292,
      '(A)  One Central Peak at 1',
      y => 0.92 * Math.exp(-4.5 * (y - 1) * (y - 1)),
      1.1,
      tOptA,
    );
    // Option (B): Flat Uniform Density across [0, 2]
    drawNeutralCandidate(342, 488, '(B)  Uniform Across [0, 2]', () => 0.5, 1.1, tOptB);
    // Option (C): Two End Peaks near 0 and 2 (identical styling — zero bias/spoiler!)
    drawNeutralCandidate(
      538,
      684,
      '(C)  Two Peaks Near 0 and 2',
      y => 0.18 + 0.78 * Math.pow(y - 1, 4),
      1.1,
      tOptC,
    );
  },

  // =========================================================================
  // s14: Inverse Slope Geometry: Flat Means Tall Density
  // frames=3670, speechFrames=3631, maxAnimFinish<=3616
  // =========================================================================
  s14_inverse_slope_bimodal_reveal: (g, b) => {
    const intro = b.intro(0.45);
    const tBeadRise = onAt(b, 106, 150); // "evenly spaced cyan beads lift off the x axis, strike the S curve" (106..286)
    const tBeadBounce = onAt(b, 263, 150); // "strike the S curve and land on the y axis" (263..378)
    const tRevealU = onAt(b, 557, 114); // "f_Y builds two tall U shaped peaks near zero and two" (557..814)
    const tValley = onAt(b, 910, 72); // "Between them sits a low wide valley near one" (910..1124)
    const tLeftBand = onAt(b, 1435, 84); // "wide left plateau... cram tightly beside y = 0" (1435..1756)
    const tRightBand = onAt(b, 1831, 84); // "wide right plateau... jams tightly beside y = 2" (1831..2112)
    const tMidBand = onAt(b, 2204, 84); // "thin strip of x beneath steep center climb... sparse intermediate" (2204..2496)
    const tInvLaw = onAt(b, 2735, 90); // "f_Y is inversely proportional to slope dg/dx" (2735..2954)
    const tFlatTall = onAt(b, 3028, 72); // "Where g is flat, slope is tiny and density skyrockets" (3028..3172)
    const tSteepThin = onAt(b, 3264, 72); // "Where g is steep, slope is huge and density spreads thin" (3264..3427)
    const tCubicEcho = onAt(b, 3505, 84); // "explaining why X cubed spiked at zero too" (3505..3607, settles 3589 <= 3616)

    const [hInvOut, hInvIn] = phaseSwap(tInvLaw);
    if (intro > 0.008 && hInvOut > 0.008) {
      safeText(g, 'S-Curve Density Mapping', 960, 68, 33, 'anchor', {
        color: P.gold,
        a: intro * hInvOut,
        weight: 700,
      });
    }
    if (hInvIn > 0.008) {
      safeText(g, 'Inverse Slope · Flat Means Tall Density', 960, 68, 33, 'anchor', {
        color: P.green,
        a: hInvIn,
        weight: 700,
      });
    }

    // ---- LEFT S-CURVE STAGE & RIGHT ALIGNED VERTICAL-Y DENSITY STAGE (exact shared py(y)!) ----
    const yTop = 160;
    const yBot = 626;
    const axS = createAxes2D({
      x0: 185,
      x1: 1005,
      y0: yBot,
      y1: yTop,
      xRange: [-3.2, 3.2],
      yRange: [0, 2.08],
    });
    const axFY = createAxes2D({
      x0: 1130,
      x1: 1805,
      y0: yBot,
      y1: yTop,
      xRange: [0, 2.85], // horizontal axis = exact analytical density f_Y(y)
      yRange: [0, 2.08], // IDENTICAL vertical y-range to axS!
    });

    // Shared horizontal guide lines at y = 0, 1, 2 (dashed, arrow=false!)
    for (const yv of [0, 1, 2]) {
      const sy = axS.py(yv);
      if (yv > 0) {
        g.line([axS.x0, sy, axFY.x1, sy], P.axis, 1.2, intro * 0.36, false, false, true);
      }
      g.tex(`${yv}`, axS.x0 - 26, sy, 22, 'formula', {color: P.gloss, a: intro * 0.9});
      g.tex(`${yv}`, axFY.x0 - 26, sy, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    }

    drawAxes2D(g, axS, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axS.x1 + 26, axS.y0, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, axS.x0, axS.y1 - 30, 24, 'formula', {a: intro * 0.9});

    // Right density axes (vertical = y, horizontal = f_Y(y))
    drawAxes2D(g, axFY, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, axFY.x1 - 16, axFY.y0 + 34, 25, 'formula', {a: intro * 0.92, glow: 6});
    g.tex(`\\textcolor{${P.gold}}{y}`, axFY.x0, axFY.y1 - 30, 24, 'formula', {a: intro * 0.9});

    // Flat Uniform cyan slab beneath x-axis (y = 656..696)
    drawPatchPoly(g, axS.px(-3), 656, axS.px(3), 694, P.cyan, {
      fillAlpha: 0.22,
      line: P.cyan,
      st: 2.2,
      a: intro,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x) = \\text{const}}`, axS.px(0), 675, 22, 'formula', {a: intro * 0.92});

    // Plateau / Steep region mapping highlights (each spotlights its segment cleanly, then clears before final formula!)
    const aLeftBand = tLeftBand * offAt(b, 1810, 48);
    if (aLeftBand > 0.008) {
      const yL0 = axS.py(gSigmoid(-3.0));
      const yL1 = axS.py(gSigmoid(-1.25));
      g.poly(
        [
          [axS.px(-3.0), axS.y0],
          [axS.px(-1.25), axS.y0],
          [axS.px(-1.25), yL1],
          [axFY.x0, yL1],
          [axFY.x0, yL0],
          [axS.px(-3.0), yL0],
        ],
        {fill: P.gold, fillAlpha: 0.16, a: aLeftBand, st: 0},
      );
    }
    const aRightBand = tRightBand * offAt(b, 2175, 48);
    if (aRightBand > 0.008) {
      const yR0 = axS.py(gSigmoid(1.25));
      const yR1 = axS.py(gSigmoid(3.0));
      g.poly(
        [
          [axS.px(1.25), axS.y0],
          [axS.px(3.0), axS.y0],
          [axS.px(3.0), yR1],
          [axFY.x0, yR1],
          [axFY.x0, yR0],
          [axS.px(1.25), yR0],
        ],
        {fill: P.gold, fillAlpha: 0.16, a: aRightBand, st: 0},
      );
    }
    const aMidBand = tMidBand * offAt(b, 2600, 56);
    if (aMidBand > 0.008) {
      const yM0 = axS.py(gSigmoid(-0.75));
      const yM1 = axS.py(gSigmoid(0.75));
      g.poly(
        [
          [axS.px(-0.75), axS.y0],
          [axS.px(0.75), axS.y0],
          [axS.px(0.75), yM1],
          [axFY.x0, yM1],
          [axFY.x0, yM0],
          [axS.px(-0.75), yM0],
        ],
        {fill: P.coral, fillAlpha: 0.15, a: aMidBand, st: 0},
      );
    }

    // Violet S-Curve y = g(x)
    drawCurve2D(g, axS, gSigmoid, {
      color: P.purple,
      st: 4.4,
      a: intro,
      xMin: -3.0,
      xMax: 3.0,
      glow: 12,
      steps: 108,
    });
    g.tex(`\\textcolor{${P.purple}}{y = g(x)}`, axS.px(-1.1), axS.py(1.85), 26, 'formula', {a: intro * 0.92, glow: 6});

    // ---- 30 EVENLY SPACED CYAN BEADS: Rise -> Strike S-Curve -> Bounce onto Vertical y-Axis ----
    const N_BEADS = 30;
    for (let i = 0; i < N_BEADS; i++) {
      const xv = mix(-2.9, 2.9, i / (N_BEADS - 1));
      const yv = gSigmoid(xv);
      const sx = axS.px(xv);
      const sy = axS.py(yv);

      // Smooth per-bead wave progress (all settle cleanly by f = 413)
      const uUp = ease(clamp(tBeadRise * 1.45 - (i / N_BEADS) * 0.45));
      const uAcross = ease(clamp(tBeadBounce * 1.45 - (i / N_BEADS) * 0.45));

      // Persistent faint uniform origin tick on x-axis
      drawGlowDot(g, sx, axS.y0, 3.6, P.cyan, {a: intro * 0.72, glow: 4});

      // Faint trajectory ray once bead rises/bounces
      if (uUp > 0.02) {
        const curY = mix(axS.y0, sy, uUp);
        g.line([sx, axS.y0, sx, curY], P.cyan, 1.1, intro * uUp * 0.24);
      }
      if (uAcross > 0.02) {
        const curX = mix(sx, axFY.x0, uAcross);
        g.line([sx, sy, curX, sy], P.cyan, 1.15, intro * uAcross * 0.28);
        // Active bead moving onto y-axis, piling up visually near 0 and 2!
        drawGlowDot(g, curX, sy, 4.8, P.cyan, {a: intro * 0.94, glow: 9});
      } else if (uUp > 0.02) {
        const curY = mix(axS.y0, sy, uUp);
        drawGlowDot(g, sx, curY, 5.0, P.cyan, {a: intro * 0.94, glow: 10});
      }
    }

    // ---- EXACT ANALYTICAL U-SHAPED BIMODAL DENSITY f_Y(y) = (1/6) / g_S'(h(y)) ----
    if (tRevealU > 0.005) {
      const uRev = ease(tRevealU);
      const steps = 112;
      const polyPts: Point[] = [[axFY.x0, axFY.py(0)]];
      const curvePts: Point[] = [];
      for (let i = 0; i <= steps; i++) {
        const xv = mix(-3.0, 3.0, i / steps);
        const yv = gSigmoid(xv);
        const fv = sigmoidPdfAtX(xv) * uRev;
        const px = Math.min(axFY.x1, axFY.px(fv));
        const py = axFY.py(yv);
        polyPts.push([px, py]);
        curvePts.push([px, py]);
      }
      polyPts.push([axFY.x0, axFY.py(2.0)]);

      g.poly(polyPts, {fill: P.green, fill2: P.cyan, fillAlpha: 0.28, a: tRevealU, st: 0, main: true});
      g.path(curvePts, P.green, 4.4, tRevealU, true, false, 14);

      safeText(g, 'Tall Peak', axFY.px(2.15), axFY.py(1.86), 21, 'anchor', {
        color: P.green,
        a: tRevealU,
        weight: 700,
      });
      safeText(g, 'Tall Peak', axFY.px(2.15), axFY.py(0.14), 21, 'anchor', {
        color: P.green,
        a: tRevealU,
        weight: 700,
      });
    }

    if (tValley > 0.005) {
      drawCalloutArc(g, [axFY.px(1.25), axFY.py(1.0)], [axFY.px(0.32), axFY.py(1.0)], {
        bend: 0.0,
        color: P.coral,
        st: 2.2,
        a: tValley,
        t: tValley,
        arrow: true,
        glow: 6,
      });
      safeText(g, 'Low Valley', axFY.px(1.82), axFY.py(1.0), 22, 'anchor', {
        color: P.coral,
        a: tValley,
        weight: 700,
      });
    }

    // ---- LOWER FORMULA SYNTHESIS BAND (y = 735..850, 35+ px clear of y = 885!) ----
    if (tInvLaw > 0.005) {
      g.line([135, 728, 1785, 728], P.axis, 1.3, tInvLaw * 0.48, false, false, true);
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} \\;\\propto\\; \\frac{1}{\\textcolor{${P.purple}}{dg/dx}}`,
        365,
        800,
        38,
        'formula',
        {color: P.white, a: clamp(tInvLaw * 1.4), write: tInvLaw, glow: 12},
      );
    }

    if (tFlatTall > 0.005) {
      g.tex(
        `\\text{Flat } \\textcolor{${P.purple}}{g} \\;\\Rightarrow\\; \\textcolor{${P.green}}{\\text{Tall } f_Y}`,
        885,
        774,
        28,
        'formula',
        {color: P.white, a: clamp(tFlatTall * 1.4), write: tFlatTall, glow: 8},
      );
    }
    if (tSteepThin > 0.005) {
      g.tex(
        `\\text{Steep } \\textcolor{${P.purple}}{g} \\;\\Rightarrow\\; \\textcolor{${P.coral}}{\\text{Thin } f_Y}`,
        885,
        830,
        28,
        'formula',
        {color: P.white, a: clamp(tSteepThin * 1.4), write: tSteepThin, glow: 8},
      );
    }

    if (tCubicEcho > 0.005) {
      g.line([1215, 744, 1215, 852], P.axis, 1.2, tCubicEcho * 0.45, false, false, true);
      g.tex(
        `\\textcolor{${P.gold}}{y = x^3}:\\; g'(0) = 0 \\;\\Rightarrow\\; \\textcolor{${P.gold}}{f_Y(0^+) = \\infty}`,
        1535,
        800,
        28,
        'formula',
        {color: P.white, a: clamp(tCubicEcho * 1.4), write: tCubicEcho, glow: 10},
      );
    }
  },

  // =========================================================================
  // s15: Decreasing Maps and the Absolute Value Jacobian
  // frames=4103, speechFrames=4064, maxAnimFinish<=4049
  // =========================================================================
  s15_decreasing_abs_jacobian: (g, b) => {
    const intro = b.intro(0.5);
    const tFlipDec = onAt(b, 390, 96); // "What if g(x) is strictly decreasing instead..." (390..484)
    const tTrip = onAt(b, 532, 66); // "like trip time 200/V" (532..626)
    const tMicro = onAt(b, 690, 90); // "Every micro interval on x still maps 1-to-1 onto y" (690..994)
    const tNegDisp = onAt(b, 1088, 96); // "Advancing x by +delta moves y downward by negative displacement delta * dg/dx" (1088..1448)
    const tNoNeg = onAt(b, 1534, 66); // "Yet lengths and densities can never be negative" (1534..1645)
    const tAbsLen = onAt(b, 1739, 84); // "positive length of the red y interval equals delta * |dg/dx|" (1739..2005)
    const tPhaseUnify = onAt(b, 2084, 72); // "Wrapping the derivative in absolute value bars unifies all strictly monotonic maps" (2084..2374)
    const tHero1 = onAt(b, 2473, 96); // "f_Y(y) = f_X(h(y)) / |g'(h(y))|" (2473..2808)
    const tHero2 = onAt(b, 2923, 96); // "Equivalently f_Y(y) = f_X(h(y)) * |dh/dy|" (2923..3221)
    const tLinear = onAt(b, 3319, 84); // "Test linear map Y = aX + b: slope is a, inverse is (y-b)/a" (3319..3646)
    const tRecover = onAt(b, 3744, 96); // "Immediately recover Lecture Ten's law (1/|a|) f_X((y-b)/a)" (3744..4045, settles 3840 <= 4049)

    safeText(g, 'Decreasing Maps  ·  Absolute Value Jacobian', 960, 68, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT ISOTROPIC STAGE (x = 185..835, y = 155..755) ----
    const ax = createAxes2D({
      x0: 195,
      x1: 835,
      y0: 752,
      y1: 160,
      xRange: [0, 3.2],
      yRange: [0, 3.1],
    });
    drawAxes2D(g, ax, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 28, ax.y0, 25, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.coral}}{y}`, ax.x0, ax.y1 - 32, 25, 'formula', {a: intro * 0.9});

    // Smooth morph from strictly increasing gInc to strictly decreasing gDec (ZERO hard cuts!)
    const uFlip = ease(tFlipDec);
    const curFn = (xv: number) => mix(gInc(xv), gDec(xv), uFlip);
    const [incColA, decColA] = crossfade(tFlipDec);

    if (incColA > 0.008) {
      drawCurve2D(g, ax, curFn, {
        color: P.purple,
        st: 4.4,
        a: intro * incColA,
        xMin: 0.42,
        xMax: 2.95,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.purple}}{\\frac{dg}{dx} > 0}`, ax.px(2.25), ax.py(2.48), 28, 'formula', {
        a: intro * incColA,
        glow: 8,
      });
    }
    if (decColA > 0.008) {
      drawCurve2D(g, ax, curFn, {
        color: P.coral,
        st: 4.4,
        a: intro * decColA,
        xMin: 0.42,
        xMax: 3.02,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.coral}}{\\frac{dg}{dx} < 0}`, ax.px(2.35), ax.py(1.48), 28, 'formula', {
        a: intro * decColA,
        glow: 8,
      });
    }

    // Brief floating trip-time cue T = 200 / V (fades smoothly once micro-interval displacement focuses)
    const tripFade = tTrip * offAt(b, 1020, 48);
    if (tripFade > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{T = \\frac{200}{V}}`, ax.px(1.75), ax.py(2.42), 30, 'formula', {
        a: tripFade,
        glow: 8,
      });
    }

    // Decreasing Micro-Interval Projection: x0 = 0.72 -> x1 = 1.00 (delta = 0.28)
    // y0 = gDec(0.72) = 2.299, y1 = gDec(1.00) = 1.909 -> y moves DOWNWARD by -0.390!
    if (tMicro > 0.005) {
      const x0 = 0.72;
      const x1 = 1.02;
      const y0 = gDec(x0); // higher (2.299)
      const y1 = gDec(x1); // lower  (1.886)
      const px0 = ax.px(x0);
      const px1 = ax.px(x1);
      const py0 = ax.py(y0); // smaller screen y (higher)
      const py1 = ax.py(y1); // larger screen y (lower)

      const upU = ease(clamp(tMicro * 1.5));
      const leftU = ease(clamp((tMicro - 0.35) / 0.65));

      // Cyan x-interval + vertical strip
      g.poly(
        [
          [px0, ax.y0],
          [px1, ax.y0],
          [px1, mix(ax.y0, py1, upU)],
          [px0, mix(ax.y0, py0, upU)],
        ],
        {fill: P.cyan, fillAlpha: 0.22, a: tMicro, st: 0, main: true},
      );
      g.line([px0, ax.y0, px1, ax.y0], P.cyan, 8.0, tMicro, false, true, false, 14);
      g.line([px0, ax.y0, px0, mix(ax.y0, py0, upU)], P.cyan, 2.0, tMicro * 0.85, false, false, true);
      g.line([px1, ax.y0, px1, mix(ax.y0, py1, upU)], P.cyan, 2.0, tMicro * 0.85, false, false, true);

      // Rightward +delta arrow below x-axis
      g.line([px0, ax.y0 + 24, px1, ax.y0 + 24], P.cyan, 3.0, tMicro, true, false, false, 8);
      g.tex(`\\textcolor{${P.cyan}}{+\\delta}`, (px0 + px1) * 0.5, ax.y0 + 54, 24, 'formula', {a: tMicro});

      // Horizontal coral strip onto y-axis
      if (leftU > 0.01) {
        g.poly(
          [
            [px0, py0],
            [px1, py1],
            [mix(px1, ax.x0, leftU), py1],
            [mix(px0, ax.x0, leftU), py0],
          ],
          {fill: P.coral, fillAlpha: 0.24, a: leftU, st: 0, main: true},
        );
        g.line([px0, py0, mix(px0, ax.x0, leftU), py0], P.coral, 2.0, leftU * 0.85, false, false, true);
        g.line([px1, py1, mix(px1, ax.x0, leftU), py1], P.coral, 2.0, leftU * 0.85, false, false, true);
        g.line([ax.x0, py0, ax.x0, py1], P.coral, 8.0, leftU, false, true, false, 14);
        drawGlowDot(g, px0, py0, 5.5, P.gold, {a: leftU, glow: 10});
        drawGlowDot(g, px1, py1, 5.5, P.gold, {a: leftU, glow: 10});
      }

      // Orientation-reversal downward arrow vs positive absolute-value brace (phaseSwap)
      const [negOut, absIn] = phaseSwap(tAbsLen);
      if (tNegDisp > 0.005 && negOut > 0.005) {
        const dU = ease(tNegDisp);
        g.line([ax.x0 - 24, py0, ax.x0 - 24, mix(py0, py1, dU)], P.coral, 3.6, tNegDisp * negOut, true, false, false, 10);
        g.tex(`\\textcolor{${P.coral}}{\\Delta y < 0}`, ax.x0 - 88, (py0 + py1) * 0.5, 24, 'formula', {
          a: tNegDisp * negOut,
          glow: 8,
        });
      }
      if (absIn > 0.005) {
        drawVerticalBrace(g, ax.x0 - 16, py0, py1, {
          dir: 'left',
          depth: 15,
          color: P.gold,
          st: 2.4,
          a: absIn,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{\\delta\\Bigl|\\tfrac{dg}{dx}\\Bigr|}`, ax.x0 - 88, (py0 + py1) * 0.5, 25, 'formula', {
          a: absIn,
          glow: 10,
        });
      }
    }

    // ---- RIGHT STAGE (x = 935..1855): Sign Fix -> Unified Monotonic Law -> Linear Map Recovery ----
    g.line([922, 146, 922, 832], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1390;

    const [signOut, unifyIn] = phaseSwap(tPhaseUnify);

    // Phase R1: Negative Displacement -> Positive Length |dg/dx|
    if (signOut > 0.005) {
      if (tNegDisp > 0.005) {
        safeText(g, 'Negative Displacement for Decreasing g', rx, 200, 23, 'anchor', {
          color: P.coral,
          a: tNegDisp * signOut,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.coral}}{\\Delta y} \\;\\approx\\; \\delta\\,\\textcolor{${P.coral}}{\\frac{dg}{dx}} \\;<\\; 0`,
          rx,
          286,
          36,
          'formula',
          {color: P.white, a: clamp(tNegDisp * 1.4) * signOut, write: tNegDisp, glow: 8},
        );
      }
      if (tNoNeg > 0.005) {
        g.tex(
          `\\text{Length} > 0, \\qquad \\textcolor{${P.gold}}{f_Y(y)} \\ge 0`,
          rx,
          420,
          32,
          'formula',
          {color: P.gloss, a: clamp(tNoNeg * 1.4) * signOut, write: tNoNeg},
        );
      }
      if (tAbsLen > 0.005) {
        g.line([1015, 504, 1765, 504], P.gold, 1.6, tAbsLen * signOut * 0.65, false, false, false, 6);
        safeText(g, 'Positive Interval Length', rx, 558, 24, 'anchor', {
          color: P.gold,
          a: tAbsLen * signOut,
          weight: 700,
        });
        g.tex(
          `\\text{Red Length} \\;=\\; \\textcolor{${P.cyan}}{\\delta}\\,\\textcolor{${P.gold}}{\\Bigl|\\frac{dg}{dx}\\Bigr|}`,
          rx,
          652,
          40,
          'formula',
          {color: P.white, a: clamp(tAbsLen * 1.4) * signOut, write: tAbsLen, glow: 12},
        );
      }
    }

    // Phase R2: Unified Strictly Monotonic Law + Instant Linear Map Y = aX + b Recovery!
    if (unifyIn > 0.005) {
      safeText(g, 'Unified Strictly Monotonic Law', rx, 174, 25, 'anchor', {
        color: P.gold,
        a: unifyIn,
        weight: 700,
      });

      if (tHero1 > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X}\\bigl(\\textcolor{${P.purple}}{h}(y)\\bigr)}{\\textcolor{${P.gold}}{\\left|\\,g'\\bigl(h(y)\\bigr)\\,\\right|}}`,
          rx,
          280,
          42,
          'formula',
          {color: P.white, a: unifyIn * clamp(tHero1 * 1.4), write: tHero1, glow: 14},
        );
      }

      if (tHero2 > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\textcolor{${P.cyan}}{f_X}\\bigl(\\textcolor{${P.purple}}{h}(y)\\bigr)\\,\\textcolor{${P.green}}{\\Bigl|\\frac{dh}{dy}\\Bigr|}`,
          rx,
          424,
          38,
          'formula',
          {color: P.white, a: unifyIn * clamp(tHero2 * 1.4), write: tHero2, glow: 12},
        );
      }

      // Linear Map Verification Y = aX + b (settles 3840 <= 4049)
      if (tLinear > 0.005) {
        g.line([1000, 514, 1785, 514], P.axis, 1.3, unifyIn * tLinear * 0.55, false, false, true);
        safeText(g, 'Linear Check  ·  Lecture 10 Recovery', rx, 558, 22, 'anchor', {
          color: P.cyan,
          a: unifyIn * tLinear,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.purple}}{Y = aX + b} \\;\\implies\\; g'=a,\\;\\; h(y) = \\frac{y - b}{a}`,
          rx,
          632,
          29,
          'formula',
          {color: P.white, a: unifyIn * clamp(tLinear * 1.4), write: tLinear, glow: 6},
        );
      }

      if (tRecover > 0.005) {
        drawCheckMark(g, 1055, 756, 19, P.green, {st: 3.4, a: unifyIn * tRecover, glow: 10});
        g.tex(
          `\\textcolor{${P.gold}}{f_Y(y)} \\;=\\; \\textcolor{${P.green}}{\\frac{1}{|a|}}\\,\\textcolor{${P.cyan}}{f_X}\\!\\left(\\frac{y - b}{a}\\right)`,
          rx + 28,
          756,
          38,
          'formula',
          {color: P.white, a: unifyIn * clamp(tRecover * 1.4), write: tRecover, glow: 12},
        );
      }
    }
  },

  // =========================================================================
  // s16: 300gsm Archival Cotton-Paper Plate #1 · Ratio & Monotonic Jacobian (§4.1)
  // frames=4429, speechFrames=4333
  // - EXCLUSIVELY PAPER_INK.* inside the plate + fountain-pen g.tex
  // - ALL animations settle STRICTLY BEFORE floor(0.65 * 4429) = 2878!
  //   (last cue tPlateFinish finishes at f = 2852 < 2878 -> 60f shimmer = 0!)
  // =========================================================================
  s16_ratio_monotonic_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftCol = onAt(b, 373, 72); // SEG 02: left column Z = Y/X unit-square derivation (settles 445)
    const tCase1 = onAt(b, 754, 78); // SEG 03: 0 <= z <= 1 triangle -> z/2, density 1/2 (settles 832)
    const tCase2 = onAt(b, 1194, 78); // SEG 04: z > 1 complement -> 1 - 1/(2z), tail 1/(2z^2) (settles 1272)
    const tInsights = onAt(b, 1700, 78); // SEG 05: E[Z] = infinity & X perp Y => Y perp 1/X (settles 1778)
    const tRightCol = onAt(b, 2214, 78); // SEG 06: right column strictly monotonic shortcut + stretch sketch (settles 2292)
    const tMonoLaw = onAt(b, 2572, 84); // SEG 07: master Jacobian law f_Y(y) = f_X(h(y)) / |g'(h(y))| (settles 2656)
    const tPlateFinish = onAt(b, 2768, 84); // U-shaped watercolor sketch + scope band (settles 2852 < 2878!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y=885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 114);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate I  ·  Two-Variable Ratios & Monotonic Maps', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 11  ·  § 4.1', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 201});

    // Center Vertical Spine
    if (tLeftCol > 0.005) {
      g.inkLine([960, py + 82, 960, py + 634], INK.faintRule, {
        st: 1.4,
        a: tLeftCol * 0.65,
        t: tLeftCol,
        wobble: 0.24,
        wetTip: false,
        seed: 203,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..940): Two-Variable Ratio Z = Y / X on [0, 1]^2
    // =========================================================================
    if (tLeftCol > 0.005) {
      g.watercolor([px + 48, py + 82, 790, 546], INK.prussianWash, {a: tLeftCol * 0.09, t: tLeftCol, seed: 207});
      g.tex(
        `\\text{(I)  Two-Variable Ratio}\\;\\cdot\\; Z = Y / X`,
        px + 64,
        py + 112,
        22,
        'formula',
        {color: INK.prussian, a: tLeftCol, align: 'left', ink: 'fountain'},
      );

      // Hand-Inked Unit Square [0, 1]^2 Sketch (left top corner: clean daylight below heading!)
      const sx0 = px + 88;
      const sy0 = py + 172;
      const sq = 142;
      const sx1 = sx0 + sq;
      const sy1 = sy0 + sq;

      // Subtle paper wash inside square
      g.watercolor([sx0, sy0, sq, sq], INK.prussianWash, {a: tLeftCol * 0.16, seed: 211});
      // Unit square perimeter & coordinate axes
      g.inkLine([sx0 - 10, sy1, sx1 + 18, sy1], INK.carbon, {st: 1.7, a: tLeftCol * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 213});
      g.inkLine([sx0, sy1 + 10, sx0, sy0 - 18], INK.carbon, {st: 1.7, a: tLeftCol * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 217});
      g.inkLine([sx0, sy0, sx1, sy0], INK.sepia, {st: 1.5, a: tLeftCol * 0.85, wobble: 0.22, wetTip: false, seed: 219});
      g.inkLine([sx1, sy0, sx1, sy1], INK.sepia, {st: 1.5, a: tLeftCol * 0.85, wobble: 0.22, wetTip: false, seed: 221});
      g.tex(`1`, sx1, sy1 + 18, 18, 'formula', {color: INK.sepia, a: tLeftCol, ink: 'fountain'});
      g.tex(`1`, sx0 - 16, sy0, 18, 'formula', {color: INK.sepia, a: tLeftCol, ink: 'fountain'});
      g.tex(`x`, sx1 + 26, sy1 + 2, 18, 'formula', {color: INK.prussian, a: tLeftCol, ink: 'fountain'});
      g.tex(`y`, sx0 + 16, sy0 - 18, 18, 'formula', {color: INK.ochre, a: tLeftCol, ink: 'fountain'});

      // Case 1 Overlay inside Unit Square: lower-right triangle y <= z x (z = 0.62)
      if (tCase1 > 0.005) {
        const yHit1 = sy1 - 0.62 * sq;
        g.poly(
          [
            [sx0, sy1],
            [sx1, sy1],
            [sx1, yHit1],
          ],
          {fill: INK.emeraldWash, fillAlpha: 0.36, a: tCase1, st: 0},
        );
        g.inkLine([sx0, sy1, sx1, yHit1], INK.emerald, {st: 2.2, a: tCase1, t: tCase1, wobble: 0.18, wetTip: false, seed: 223});
        g.dot(sx1, yHit1, 3.6, INK.emerald, tCase1);

        // Case 1 Formula Block beside unit square (cx = 650, y = py + 190)
        g.tex(
          `\\textcolor{${INK.emerald}}{0 \\le z \\le 1}:\\;\\; F_Z(z) = \\frac{z}{2},\\;\\; f_Z(z) = \\frac{1}{2}`,
          652,
          py + 192,
          24,
          'formula',
          {color: INK.carbon, a: clamp(tCase1 * 1.3), write: tCase1, ink: 'fountain'},
        );
      }

      // Case 2 Overlay inside Unit Square: dashed ray z = 2.1 hitting top wall (1/z, 1) + vermilion complement
      if (tCase2 > 0.005) {
        const xHit2 = sx0 + (1 / 2.1) * sq;
        g.poly(
          [
            [sx0, sy1],
            [sx0, sy0],
            [xHit2, sy0],
          ],
          {fill: INK.vermilionWash, fillAlpha: 0.34, a: tCase2, st: 0},
        );
        g.inkLine([sx0, sy1, xHit2, sy0], INK.vermilion, {
          st: 2.0,
          a: tCase2,
          t: tCase2,
          dashed: true,
          wobble: 0.18,
          wetTip: false,
          seed: 229,
        });
        g.dot(xHit2, sy0, 3.6, INK.vermilion, tCase2);

        // Case 2 Formula Block (cx = 650, y = py + 286)
        g.tex(
          `\\textcolor{${INK.vermilion}}{z > 1}:\\;\\; F_Z(z) = 1 - \\frac{1}{2z},\\;\\; f_Z(z) = \\frac{1}{2z^2}`,
          652,
          py + 288,
          24,
          'formula',
          {color: INK.carbon, a: clamp(tCase2 * 1.3), write: tCase2, ink: 'fountain'},
        );
      }

      // Two Sharp Insights Band at Lower-Left (y = py + 372..614)
      if (tInsights > 0.005) {
        g.booktabsRule(px + 68, 926, py + 368, INK.faintRule, {a: tInsights * 0.65, t: tInsights, double: false, seed: 233});
        g.watercolor([px + 68, py + 388, 756, 224], INK.ochreWash, {a: tInsights * 0.12, t: tInsights, seed: 239});

        safeText(g, 'Heavy-Tail & Independence Insights', px + 80, py + 414, 20, 'gloss', {
          color: INK.ochre,
          a: tInsights,
          align: 'left',
          weight: 700,
        });
        g.tex(
          `\\textcolor{${INK.vermilion}}{\\mathbb{E}[Z]} = \\frac{1}{4} + \\frac{1}{2}\\int_1^{\\infty} \\frac{dz}{z} = \\textcolor{${INK.vermilion}}{+\\infty}`,
          548,
          py + 486,
          26,
          'formula',
          {color: INK.carbon, a: clamp(tInsights * 1.3), write: tInsights, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.prussian}}{X \\perp Y} \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{Y \\perp \\tfrac{1}{X}}, \\qquad \\mathbb{E}\\!\\left[\\frac{Y}{X}\\right] = \\mathbb{E}[Y]\\,\\mathbb{E}\\!\\left[\\frac{1}{X}\\right]`,
          548,
          py + 572,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tInsights * 1.3), write: tInsights, ink: 'fountain'},
        );
      }
    }

    // =========================================================================
    // RIGHT COLUMN (x = 976..1764): Strictly Monotonic Direct Density Shortcut
    // =========================================================================
    if (tRightCol > 0.005) {
      g.watercolor([976, py + 82, 788, 546], INK.irisWash, {a: tRightCol * 0.09, t: tRightCol, seed: 241});
      g.tex(
        `\\text{(II)  Strictly Monotonic Maps}\\;\\cdot\\; Y = g(X)`,
        992,
        py + 112,
        22,
        'formula',
        {color: INK.iris, a: tRightCol, align: 'left', ink: 'fountain'},
      );

      // Hand-Inked Micro-Interval Stretch Sketch (top-right: cx = 1096, y = py + 150..308)
      const mx0 = 1018;
      const my0 = py + 306;
      const mw = 170;
      const mh = 148;
      g.watercolor([mx0, my0 - mh, mw, mh], INK.irisWash, {a: tRightCol * 0.16, seed: 247});
      g.inkLine([mx0 - 8, my0, mx0 + mw + 14, my0], INK.carbon, {st: 1.7, a: tRightCol * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 251});
      g.inkLine([mx0, my0 + 8, mx0, my0 - mh - 12], INK.carbon, {st: 1.7, a: tRightCol * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 257});

      // Hand-inked strictly increasing curve y = g(x)
      const monoPts: Point[] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        monoPts.push([mx0 + u * mw, my0 - (0.08 + 0.16 * u + 0.72 * u * u) * mh]);
      }
      drawInkCurve(g, monoPts, INK.iris, {st: 2.3, a: tRightCol * 0.95, t: tRightCol, seed: 263});

      // Blue x-interval & taller vermilion y-interval
      const bxA = mx0 + 0.62 * mw;
      const bxB = mx0 + 0.78 * mw;
      const byA = my0 - (0.08 + 0.16 * 0.62 + 0.72 * 0.62 * 0.62) * mh;
      const byB = my0 - (0.08 + 0.16 * 0.78 + 0.72 * 0.78 * 0.78) * mh;
      g.inkLine([bxA, my0, bxB, my0], INK.prussian, {st: 4.5, a: tRightCol, wobble: 0.1, wetTip: false, seed: 269});
      g.inkLine([mx0, byA, mx0, byB], INK.vermilion, {st: 4.5, a: tRightCol, wobble: 0.1, wetTip: false, seed: 271});
      g.inkLine([bxA, my0, bxA, byA], INK.prussian, {st: 1.2, a: tRightCol * 0.7, dashed: true, wobble: 0.15, wetTip: false, seed: 277});
      g.inkLine([bxB, my0, bxB, byB], INK.prussian, {st: 1.2, a: tRightCol * 0.7, dashed: true, wobble: 0.15, wetTip: false, seed: 281});
      g.inkLine([bxA, byA, mx0, byA], INK.vermilion, {st: 1.2, a: tRightCol * 0.7, dashed: true, wobble: 0.15, wetTip: false, seed: 283});
      g.inkLine([bxB, byB, mx0, byB], INK.vermilion, {st: 1.2, a: tRightCol * 0.7, dashed: true, wobble: 0.15, wetTip: false, seed: 293});
      g.tex(`\\delta`, (bxA + bxB) * 0.5, my0 + 20, 19, 'formula', {color: INK.prussian, a: tRightCol, ink: 'fountain'});
      g.tex(`\\delta|g'|`, mx0 - 26, (byA + byB) * 0.5, 18, 'formula', {color: INK.vermilion, a: tRightCol, ink: 'fountain'});

      // Micro-conservation balance right beside stretch diagram (cx = 1495, y = py + 230)
      g.tex(
        `\\textcolor{${INK.prussian}}{f_X(x)}\\,\\delta \\;=\\; \\textcolor{${INK.ochre}}{f_Y(y)}\\,\\delta\\,\\textcolor{${INK.vermilion}}{\\Bigl|\\frac{dg}{dx}\\Bigr|}`,
        1492,
        py + 228,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
    }

    // Master Monotonic Jacobian Theorem (y = py + 392)
    if (tMonoLaw > 0.005) {
      g.booktabsRule(992, px + pw - 64, py + 340, INK.faintRule, {a: tMonoLaw * 0.65, t: tMonoLaw, double: false, seed: 307});
      g.watercolor([998, py + 354, 744, 108], INK.goldWash, {a: tMonoLaw * 0.2, t: tMonoLaw, seed: 311});
      g.tex(
        `\\textcolor{${INK.ochre}}{f_Y(y)} = \\frac{\\textcolor{${INK.prussian}}{f_X}\\bigl(\\textcolor{${INK.iris}}{h}(y)\\bigr)}{\\textcolor{${INK.vermilion}}{|\\,g'(h(y))\\,|}} = \\textcolor{${INK.prussian}}{f_X}\\bigl(\\textcolor{${INK.iris}}{h}(y)\\bigr)\\,\\textcolor{${INK.emerald}}{\\Bigl|\\frac{dh}{dy}\\Bigr|}`,
        1370,
        py + 408,
        28,
        'formula',
        {color: INK.carbon, a: clamp(tMonoLaw * 1.3), write: tMonoLaw, ink: 'fountain'},
      );
    }

    // Hand-Inked U-Shaped Bimodal Watercolor Thumbnail + Bottom Scope Rule (settles f = 2852 < 2878!)
    if (tPlateFinish > 0.005) {
      // Paired mini-sketches at lower-right (y = py + 482..616): Flat-Steep-Flat S-Curve -> U-Shaped Bimodal Density
      const sX0 = 1020;
      const sY0 = py + 602;
      const sW = 165;
      const sH = 104;
      g.watercolor([sX0, sY0 - sH, sW, sH], INK.irisWash, {a: tPlateFinish * 0.16, seed: 313});
      g.inkLine([sX0 - 6, sY0, sX0 + sW + 10, sY0], INK.carbon, {st: 1.5, a: tPlateFinish * 0.85, wobble: 0.2, wetTip: false, seed: 317});
      g.inkLine([sX0, sY0 + 6, sX0, sY0 - sH - 8], INK.carbon, {st: 1.5, a: tPlateFinish * 0.85, wobble: 0.2, wetTip: false, seed: 331});
      const sPts: Point[] = [];
      for (let i = 0; i <= 16; i++) {
        const xv = mix(-3, 3, i / 16);
        sPts.push([sX0 + (i / 16) * sW, sY0 - (gSigmoid(xv) / 2.0) * (sH - 8) - 4]);
      }
      drawInkCurve(g, sPts, INK.iris, {st: 2.3, a: tPlateFinish * 0.94, t: tPlateFinish, seed: 337});

      // Ink connecting arrow between S-curve and U-shaped bimodal density
      g.inkLine([sX0 + sW + 18, sY0 - sH * 0.5, sX0 + sW + 58, sY0 - sH * 0.5], INK.ochre, {
        st: 2.0,
        a: tPlateFinish * 0.92,
        t: tPlateFinish,
        arrow: true,
        wobble: 0.18,
        wetTip: false,
        seed: 347,
      });

      // U-shaped bimodal watercolor sketch (uX0 = 1255..1435)
      const uX0 = 1260;
      const uY0 = py + 602;
      const uW = 170;
      const uH = 104;
      g.watercolor([uX0, uY0 - uH, uW, uH], INK.emeraldWash, {a: tPlateFinish * 0.2, seed: 349});
      g.inkLine([uX0 - 6, uY0, uX0 + uW + 10, uY0], INK.carbon, {st: 1.5, a: tPlateFinish * 0.85, wobble: 0.2, wetTip: false, seed: 353});
      const uPts: Point[] = [];
      const uPoly: Point[] = [[uX0 + 4, uY0]];
      for (let i = 0; i <= 20; i++) {
        const xv = mix(-2.75, 2.75, i / 20);
        const yv = gSigmoid(xv);
        const fv = Math.min(2.6, sigmoidPdfAtX(xv));
        const pxU = uX0 + 6 + (yv / 2.0) * (uW - 12);
        const pyU = uY0 - (fv / 2.7) * (uH - 10) - 4;
        uPts.push([pxU, pyU]);
        uPoly.push([pxU, pyU]);
      }
      uPoly.push([uX0 + uW - 4, uY0]);
      g.poly(uPoly, {fill: INK.emeraldWash, fillAlpha: 0.34, a: tPlateFinish, st: 0});
      drawInkCurve(g, uPts, INK.emerald, {st: 2.3, a: tPlateFinish * 0.95, t: tPlateFinish, seed: 359});

      // Concise inverse-slope law beside the U-shaped thumbnail (cx = 1600)
      g.tex(`\\textcolor{${INK.emerald}}{f_Y \\propto \\frac{1}{|g'|}}`, 1600, py + 528, 25, 'formula', {
        a: clamp(tPlateFinish * 1.3),
        write: tPlateFinish,
        ink: 'fountain',
      });
      safeText(g, 'Flat Slope  →  Tall Peak', 1600, py + 586, 20, 'gloss', {
        color: INK.sepia,
        a: tPlateFinish,
        weight: 700,
      });

      // Bottom Full-Width Scope Rule Band (y = py + 642..712)
      g.booktabsRule(px + 48, px + pw - 48, py + 642, INK.faintRule, {
        a: tPlateFinish * 0.72,
        t: tPlateFinish,
        double: false,
        seed: 367,
      });
      g.watercolor([px + 140, py + 654, pw - 280, 56], INK.goldWash, {
        a: tPlateFinish * 0.18,
        t: tPlateFinish,
        seed: 373,
      });
      g.tex(
        `\\text{Scope:}\\quad \\textcolor{${INK.prussian}}{\\text{Strictly Monotonic}} \\;\\Rightarrow\\; \\text{Direct Jacobian} \\qquad\\big|\\qquad \\textcolor{${INK.ochre}}{\\text{Any Map}} \\;\\Rightarrow\\; \\text{Two-Step CDF}`,
        960,
        py + 684,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tPlateFinish * 1.3), write: tPlateFinish, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 379});
    safeText(g, 'Derived Distributions · Ratios & Monotonic Maps', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.1', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
