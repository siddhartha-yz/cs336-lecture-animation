import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Cam3D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry & Exact Analytical Probability Helpers (0 g.rect())
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Smooth bimodal 1D density on [0, 6] (unit integral). */
function pdfXBase(x: number): number {
  return 0.54 * normalPdf(x, 2.05, 0.72) + 0.46 * normalPdf(x, 4.05, 0.72);
}

/** Shifted conditional 1D density for s25 conditional-universe morph. */
function pdfXCondDemo(x: number): number {
  return 0.28 * normalPdf(x, 1.85, 0.58) + 0.72 * normalPdf(x, 3.68, 0.64);
}

/** Smooth unimodal 1D density for Y in s25/s28. */
function pdfYBase(y: number): number {
  return normalPdf(y, 1.35, 0.62);
}

/** Exact numerical integral via composite Simpson's rule (n even). */
function integrate1D(fn: (x: number) => number, a: number, b: number, n = 120): number {
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * fn(a + i * h);
  }
  return (sum * h) / 3;
}

/**
 * Exact normalized correlated 2-component bivariate Gaussian mixture for s29-s31.
 *   f_{X,Y}(x,y) = sum_k w_k * N(x; mu_xk, sig_xk) * N(y; mu_yk + beta_k*(x-mu_xk), tau_k)
 * Properties:
 *   - Total 3D volume = 1.000 exactly.
 *   - Analytical marginal f_X(x) = sum_k w_k * N(x; mu_xk, sig_xk).
 *   - At x = 0.20 (central): bimodal slice with two clear peaks & trough, f_X(0.20) ~ 0.44.
 *   - At x = 2.05 (far tail): whisper-thin ripple (f_X(2.05) ~ 0.031) that inflates ~32x
 *     into a razor-sharp conditional spike (peak ~ 1.25, exact Area = 1.000) when divided by f_X(x)!
 */
function jointCorrelated(x: number, y: number): number {
  const c1 = 0.54 * normalPdf(x, -0.35, 0.80) * normalPdf(y, -0.78 + 0.42 * (x + 0.35), 0.44);
  const c2 = 0.46 * normalPdf(x, 0.55, 0.72) * normalPdf(y, 0.82 + 0.35 * (x - 0.55), 0.32);
  return c1 + c2;
}

function marginalCorrelatedX(x: number): number {
  return 0.54 * normalPdf(x, -0.35, 0.80) + 0.46 * normalPdf(x, 0.55, 0.72);
}

function conditionalCorrelatedYGivenX(x: number, y: number): number {
  const fx = marginalCorrelatedX(x);
  return fx > 1e-8 ? jointCorrelated(x, y) / fx : 0;
}

/** Smooth ellipse / circle polyline. */
function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0 = 0,
  a1 = Math.PI * 2,
  segs = 56,
  rot = 0,
): Point[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * c - ly * s, cy + lx * s + ly * c]);
  }
  return pts;
}

/** Filled translucent polygon beneath fn(x) on Axes2D (0 g.rect()). */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
    glow = 8,
    yBaseVal,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    yBaseVal?: number;
  } = {},
): void {
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(yBaseVal ?? ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(yBase, ax.py(fn(xv))));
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

/** Pure g.poly quadrilateral band/patch (replaces g.rect() completely). */
function drawQuadBand(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    fillAlpha = 0.24,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.006 || Math.abs(x1 - x0) < 0.5 || Math.abs(y1 - y0) < 0.5) return;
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

/** Crisp 3B1B vertical curly brace spanning yTop..yBot at baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  {
    side = 'right' as 'left' | 'right',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(yTop, yBot);
  const bot = Math.max(yTop, yBot);
  const span = bot - top;
  if (a <= 0.01 || span < 12) return;
  const s = side === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.18);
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

/** Draws a projected translucent 3D vertical slice curtain + luminous top crest at fixed X = xVal. */
function drawSliceRibbon3D(
  g: Stage,
  cam: Cam3D,
  xVal: number,
  yRange: readonly [number, number],
  zFn: (y: number) => number,
  {
    fillColor = P.gold,
    fill2,
    crestColor = P.gold,
    fillAlpha = 0.28,
    a = 1,
    crestSt = 3.6,
    glow = 10,
    steps = 56,
    yMaxScreen = 855,
  }: {
    fillColor?: string;
    fill2?: string;
    crestColor?: string;
    fillAlpha?: number;
    a?: number;
    crestSt?: number;
    glow?: number;
    steps?: number;
    yMaxScreen?: number;
  } = {},
): void {
  if (a <= 0.008) return;
  const [y0, y1] = yRange;
  const crest3: Vec3[] = [];
  const polyPts: Point[] = [];

  for (let i = 0; i <= steps; i++) {
    const yv = mix(y0, y1, i / steps);
    const zv = Math.max(0, zFn(yv));
    crest3.push([xVal, yv, zv + 0.015]);
    const prTop = cam.project([xVal, yv, zv]);
    if (prTop.visible) {
      polyPts.push([prTop.x, Math.min(yMaxScreen, prTop.y)]);
    }
  }
  for (let i = steps; i >= 0; i--) {
    const yv = mix(y0, y1, i / steps);
    const prBot = cam.project([xVal, yv, 0]);
    if (prBot.visible) {
      polyPts.push([prBot.x, Math.min(yMaxScreen, prBot.y)]);
    }
  }

  if (polyPts.length >= 4 && fillAlpha > 0.005) {
    g.poly(polyPts, {fill: fillColor, fill2, fillAlpha, a, st: 0, main: true});
  }
  drawCurve3D(g, cam, crest3, crestColor, {st: crestSt, a: a * 0.96, glow, main: true});
}

/** Animated glowing diagonal cancellation stroke across a formula factor. */
function drawCancelSlash(
  g: Stage,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  {color = P.coral as string, st = 3.8, a = 1, t = 1, glow = 12} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const x0 = cx - halfW;
  const y0 = cy + halfH;
  const x1 = mix(x0, cx + halfW, u);
  const y1 = mix(y0, cy - halfH, u);
  g.line([x0, y0, x1, y1], color, st, a, false, true, false, glow);
}

/** Draws clean 3D axis labels projected gently past axis endpoints. */
function drawAxisLabels3D(
  g: Stage,
  cam: Cam3D,
  a: number,
  {
    xPos = [2.62, -2.35, 0] as Vec3,
    yPos = [-2.35, 2.62, 0] as Vec3,
    zPos = [-2.35, -2.35, 2.04] as Vec3,
    zLatex = `\\textcolor{${P.cyan}}{f_{X,Y}}`,
  } = {},
): void {
  if (a <= 0.01) return;
  const px = cam.project(xPos);
  const py = cam.project(yPos);
  const pz = cam.project(zPos);
  if (px.visible) {
    g.tex(`\\textcolor{${P.cyan}}{x}`, clampScreenX(px.x), clampScreenY(px.y), 26, 'formula', {a: a * 0.92});
  }
  if (py.visible) {
    g.tex(`\\textcolor{${P.green}}{y}`, clampScreenX(py.x), clampScreenY(py.y), 26, 'formula', {a: a * 0.92});
  }
  if (pz.visible) {
    g.tex(zLatex, clampScreenX(pz.x), clampScreenY(pz.y), 24, 'formula', {a: a * 0.92});
  }
}

function clampScreenX(x: number): number {
  return Math.max(76, Math.min(1844, x));
}

function clampScreenY(y: number): number {
  return Math.max(66, Math.min(842, y));
}

// ---------------------------------------------------------------------------
// Act 4 Scene Painters (s25 - s32) · 100% Frame-Locked to act4_sheet.txt
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s25: The Zero-Probability Conditioning Subtlety (frames=4075, max<=4021)
  // =========================================================================
  s25_zero_prob_conditioning: (g, b) => {
    const intro = b.intro(0.6);
    const tCondTitle = onAt(b, 228, 44); // "conditioning[228]"
    const tIntroX = onAt(b, 388, 36); // "X[388]"
    const tIntroArc = onAt(b, 440, 44); // "observed[440] value"
    const tIntroY = onAt(b, 535, 36); // "Y[556]"

    // Clean phase handoff from opening motif to main two-tier stage at "Recall[619]"
    const [introOut, stageIn] = phaseSwap(onAt(b, 595, 58));

    // Top sparse anchor
    if (tCondTitle > 0.005) {
      safeText(g, 'Continuous Conditioning', 960, 80, 32, 'anchor', {
        color: P.gold,
        a: tCondTitle * 0.94,
        weight: 700,
      });
    }

    // ---- OPENING MOTIF (f = 0..625): Twin Continuous Density Orbs X | Y ----
    if (intro > 0.005 && introOut > 0.005) {
      const a0 = intro * introOut;
      const axIntroL = createAxes2D({x0: 290, x1: 790, y0: 615, y1: 350, xRange: [0, 6], yRange: [0, 0.55]});
      const axIntroR = createAxes2D({x0: 1130, x1: 1630, y0: 615, y1: 350, xRange: [-0.8, 3.5], yRange: [0, 0.78]});

      drawAxes2D(g, axIntroL, {a: a0 * 0.72, gridAlpha: 0});
      drawAreaUnder(g, axIntroL, pdfXBase, 0.2, 5.8, P.cyan, {fill2: P.blue, fillAlpha: 0.22, a: a0});
      drawCurve2D(g, axIntroL, pdfXBase, {color: P.cyan, st: 3.8, a: a0, t: clamp(intro * 1.4), glow: 12});

      drawAxes2D(g, axIntroR, {a: a0 * 0.72, gridAlpha: 0});
      drawAreaUnder(g, axIntroR, pdfYBase, -0.6, 3.3, P.green, {fill2: P.cyan, fillAlpha: 0.22, a: a0});
      drawCurve2D(g, axIntroR, pdfYBase, {color: P.green, st: 3.8, a: a0, t: clamp(intro * 1.4), glow: 12});

      if (tIntroX > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{X}`, 540, 290, 44, 'formula', {a: a0 * tIntroX, glow: 10});
      }
      if (tIntroY > 0.005) {
        g.tex(`\\textcolor{${P.green}}{Y}`, 1380, 290, 44, 'formula', {a: a0 * tIntroY, glow: 10});
      }
      if (tIntroArc > 0.005) {
        drawCalloutArc(g, [1110, 455], [815, 455], {
          bend: -0.22,
          color: P.gold,
          st: 3.0,
          a: a0 * tIntroArc * 0.92,
          t: tIntroArc,
          arrow: true,
          glow: 10,
        });
        safeText(g, 'Observed Y', 960, 392, 24, 'anchor', {color: P.gold, a: a0 * tIntroArc, weight: 700});
      }
    }

    // ---- MAIN TWO-TIER STAGE (f = 625..4021) ----
    if (stageIn > 0.005) {
      const tCurve = onAt(b, 691, 52); // "density[691]"
      const tStrip = onAt(b, 880, 48); // "tiny[880] intervals[910]"
      const tBrace = onAt(b, 1145, 42); // "x[1111] and[1145] x plus delta[1188]"
      const tEq1 = onAt(b, 1243, 74); // "approximately[1243] f sub X of x times delta[1390]"
      const tCondLabel = onAt(b, 1643, 48); // "f sub X given Y[1643]"
      const tCondMorph = onAt(b, 1945, 68); // "conditional[1963] universe[1991]"
      const tKnownY = onAt(b, 2053, 40); // "Y[2053] is known[2082]"
      const tEq2 = onAt(b, 2246, 76); // "by[2246] delta[2261] ... approximate[2302]"
      const tApproxSpot = onAt(b, 2797, 46); // "approximately[2797] equal[2834] sign[2864]"
      const tNotExact = onAt(b, 2897, 40); // "rather[2897] than exact equality[2947]"

      const tFadeEq1 = offAt(b, 3015, 42); // Clear top-right before Classical P(A|B)
      const tClassical = onAt(b, 3119, 64); // "divides[3119] P of A intersect B by P of B[3281]"
      const tPBZero = onAt(b, 3428, 42); // "P[3428] of B equals zero[3484]"

      const [leftXOut, leftYIn] = phaseSwap(onAt(b, 3530, 56)); // "For continuous Y[3541]"
      const tPinch = onAt(b, 3634, 138); // "exact[3634] point Y equals y carries probability zero[3809]"
      const tZeroArea = onAt(b, 3784, 44); // "probability[3784] zero[3809]"
      const [eq3Out, eqParadoxIn] = phaseSwap(onAt(b, 3864, 54)); // "collapsing[3864] naive division into 0/0[3961]"
      const tParadoxRing = onAt(b, 3955, 46); // "zero[3961] over zero[4003]" -> ends 4001 <= 4021

      const axL = createAxes2D({
        x0: 118,
        x1: 842,
        y0: 678,
        y1: 278,
        xRange: [0, 6],
        yRange: [0, 0.56],
      });

      // LEFT PANEL PHASE 1: f_X(x) -> conditional universe f_{X|Y}(x|y) with delta strip
      if (leftXOut > 0.005) {
        const aL = stageIn * leftXOut;
        drawAxes2D(g, axL, {a: aL * 0.82, gridAlpha: 0});

        const morphU = ease(tCondMorph);
        const curFn = (x: number) => mix(pdfXBase(x), pdfXCondDemo(x), morphU);
        const [aCyan, aGold] = crossfade(tCondMorph);

        if (tCurve > 0.005) {
          if (aCyan > 0.01) {
            drawAreaUnder(g, axL, curFn, 0.15, 5.85, P.cyan, {fill2: P.blue, fillAlpha: 0.16, a: aL * tCurve * aCyan});
            drawCurve2D(g, axL, curFn, {
              color: P.cyan,
              st: 3.8,
              a: aL * tCurve * aCyan,
              t: clamp(tCurve * 1.25),
              glow: 10,
            });
          }
          if (aGold > 0.01) {
            drawAreaUnder(g, axL, curFn, 0.15, 5.85, P.gold, {fill2: P.orange, fillAlpha: 0.16, a: aL * tCurve * aGold});
            drawCurve2D(g, axL, curFn, {color: P.gold, st: 3.8, a: aL * tCurve * aGold, glow: 12});
          }

          // Smooth swap of curve label: f_X(x) -> f_{X|Y}(x|y)
          const [lblXOut, lblCondIn] = phaseSwap(tCondLabel);
          if (lblXOut > 0.005) {
            g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 238, 326, 34, 'formula', {
              a: aL * tCurve * lblXOut,
              glow: 8,
            });
          }
          if (lblCondIn > 0.005) {
            g.tex(`\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}`, 278, 326, 34, 'formula', {
              a: aL * lblCondIn,
              glow: 10,
            });
          }
        }

        // Tiny glowing [x, x + delta] strip
        if (tStrip > 0.005) {
          const xA = 3.10;
          const xB = 3.48;
          if (aCyan > 0.01) {
            drawAreaUnder(g, axL, curFn, xA, xB, P.cyan, {
              fillAlpha: 0.52,
              a: aL * tStrip * aCyan,
              lineColor: P.white,
              st: 2.6,
              glow: 10,
              steps: 20,
            });
          }
          if (aGold > 0.01) {
            drawAreaUnder(g, axL, curFn, xA, xB, P.gold, {
              fillAlpha: 0.54,
              a: aL * tStrip * aGold,
              lineColor: P.white,
              st: 2.6,
              glow: 12,
              steps: 20,
            });
          }
          g.line([axL.px(xA), axL.y0, axL.px(xA), axL.py(curFn(xA))], P.white, 2.0, aL * tStrip * 0.85, false, false, true);
          g.line([axL.px(xB), axL.y0, axL.px(xB), axL.py(curFn(xB))], P.white, 2.0, aL * tStrip * 0.85, false, false, true);

          if (tBrace > 0.005) {
            drawBrace(g, axL.px(xA), axL.px(xB), axL.y0 + 14, {
              dir: 'down',
              depth: 18,
              color: P.gold,
              a: aL * tBrace,
              glow: 8,
            });
            g.tex(`\\textcolor{${P.gold}}{\\delta}`, axL.px((xA + xB) * 0.5), axL.y0 + 58, 28, 'formula', {
              a: aL * tBrace,
              glow: 6,
            });
            g.tex(`\\textcolor{${P.gloss}}{x}`, axL.px(xA) - 24, axL.y0 + 28, 24, 'formula', {a: aL * tBrace});
            g.tex(`\\textcolor{${P.gloss}}{x+\\delta}`, axL.px(xB) + 54, axL.y0 + 28, 24, 'formula', {a: aL * tBrace});
          }
        }

        if (tKnownY > 0.005) {
          g.tex(`\\textcolor{${P.green}}{Y = y}`, 724, 326, 30, 'formula', {a: aL * tKnownY, glow: 8});
        }

        g.tex(`\\textcolor{${P.gloss}}{x}`, axL.x1 + 30, axL.y0, 26, 'formula', {a: aL * 0.88});
      }

      // LEFT PANEL PHASE 2: Continuous Y density collapsing to single point Y = y (Area = 0)
      if (leftYIn > 0.005) {
        const aY = stageIn * leftYIn;
        const axY = createAxes2D({
          x0: 118,
          x1: 842,
          y0: 678,
          y1: 278,
          xRange: [-0.8, 3.5],
          yRange: [0, 0.78],
        });
        drawAxes2D(g, axY, {a: aY * 0.85, gridAlpha: 0});
        drawAreaUnder(g, axY, pdfYBase, -0.65, 3.35, P.green, {fill2: P.cyan, fillAlpha: 0.14, a: aY});
        drawCurve2D(g, axY, pdfYBase, {color: P.green, st: 3.6, a: aY, glow: 10});
        g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, 235, 326, 34, 'formula', {a: aY, glow: 8});
        g.tex(`\\textcolor{${P.gloss}}{y}`, axY.x1 + 30, axY.y0, 26, 'formula', {a: aY * 0.88});

        // Pinching interval around y0 = 1.35 -> zero-width coral needle!
        const y0 = 1.35;
        const halfW = mix(0.72, 0.0, ease(tPinch));
        const [aGrnPinch, aCorPinch] = crossfade(onAt(b, 3758, 48));

        if (halfW > 0.015) {
          drawAreaUnder(g, axY, pdfYBase, y0 - halfW, y0 + halfW, P.green, {
            fillAlpha: 0.45,
            a: aY * aGrnPinch,
            lineColor: P.white,
            st: 2.2,
            steps: 36,
          });
        }
        const sx0 = axY.px(y0);
        const syPeak = axY.py(pdfYBase(y0));
        // Razor-thin zero-width line at Y = y
        g.line([sx0, axY.y0, sx0, syPeak], P.green, 3.2, aY * aGrnPinch, false, true, false, 10);
        g.line([sx0, axY.y0, sx0, syPeak], P.coral, 3.6, aY * aCorPinch, false, true, false, 14);
        drawGlowDot(g, sx0, axY.y0, 6.5, P.coral, {a: aY * aCorPinch, glow: 14});
        g.tex(`\\textcolor{${P.coral}}{Y = y}`, sx0, axY.y0 + 36, 28, 'formula', {a: aY * 0.96, glow: 8});

        if (tZeroArea > 0.005) {
          g.tex(`\\textcolor{${P.coral}}{\\text{Width} = 0 \\;\\Rightarrow\\; P(Y = y) = 0}`, 480, 788, 30, 'formula', {
            a: aY * clamp(tZeroArea * 1.4),
            write: tZeroArea,
            glow: 10,
          });
        }
      }

      // RIGHT STAGE: Algebraic Derivation & Breakdown to 0 / 0
      // Row 1 (y = 262): Ordinary density rule (fades out at f=3015 before Classical Bayes)
      if (tEq1 > 0.005 && tFadeEq1 > 0.005) {
        g.tex(
          `P(x \\le X \\le x+\\delta) \\;\\approx\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\delta`,
          1405,
          262,
          34,
          'formula',
          {a: stageIn * clamp(tEq1 * 1.5) * tFadeEq1, write: tEq1, glow: 8},
        );
      }

      // Row 2 (y = 408): Desired conditional density rule
      if (tEq2 > 0.005) {
        g.tex(
          `P(x \\le X \\le x+\\delta \\mid \\textcolor{${P.green}}{Y = y}) \\;\\textcolor{${P.gold}}{\\approx}\\; \\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}\\,\\delta`,
          1390,
          408,
          31,
          'formula',
          {a: stageIn * clamp(tEq2 * 1.5), write: tEq2, glow: 10},
        );
      }

      // Spotlight on the \approx sign during "writes an approximately equal sign rather than exact equality"
      if (tApproxSpot > 0.005 && tFadeEq1 > 0.005) {
        const aSpot = stageIn * tApproxSpot * tFadeEq1;
        drawRing(g, 1488, 408, 28, P.gold, {st: 2.6, a: aSpot * 0.92, glow: 12});
        if (tNotExact > 0.005) {
          safeText(g, 'Why Approximate?', 1488, 500, 25, 'anchor', {
            color: P.gold,
            a: aSpot * tNotExact,
            weight: 700,
          });
          drawCalloutArc(g, [1488, 476], [1488, 442], {
            bend: 0.0,
            color: P.gold,
            st: 2.2,
            a: aSpot * tNotExact * 0.85,
            t: tNotExact,
            arrow: true,
            glow: 8,
          });
        }
      }

      // Row 3 (y = 618): Classical Conditional Probability -> 0 / 0 Paradox!
      if (tClassical > 0.005 && eq3Out > 0.005) {
        const aCl = stageIn * eq3Out;
        g.tex(
          `P(A \\mid B) \\;=\\; \\frac{P(A \\cap B)}{\\textcolor{${P.coral}}{P(B)}}`,
          1400,
          608,
          44,
          'formula',
          {a: aCl * clamp(tClassical * 1.5), write: tClassical, glow: 8},
        );
        if (tPBZero > 0.005) {
          g.tex(`\\textcolor{${P.coral}}{P(B) = 0 \\;\\Longrightarrow\\; \\text{Breaks Down}}`, 1400, 742, 32, 'formula', {
            a: aCl * clamp(tPBZero * 1.5),
            write: tPBZero,
            glow: 10,
          });
        }
      }

      if (eqParadoxIn > 0.005) {
        const aPx = stageIn * eqParadoxIn;
        g.tex(
          `\\frac{P(x \\le X \\le x+\\delta,\\; Y = y)}{P(Y = y)} \\;=\\; \\frac{\\textcolor{${P.coral}}{0}}{\\textcolor{${P.coral}}{0}}`,
          1390,
          608,
          38,
          'formula',
          {a: aPx, glow: 12},
        );
        if (tParadoxRing > 0.005) {
          drawRing(g, 1646, 608, 48, P.coral, {st: 3.0, a: aPx * tParadoxRing * 0.94, glow: 14});
          drawCross(g, 1702, 566, 14, P.coral, {st: 3.2, a: aPx * tParadoxRing, glow: 12});
          safeText(g, '0 / 0 Undefined!', 1400, 744, 34, 'anchor', {
            color: P.coral,
            a: aPx * tParadoxRing,
            weight: 700,
          });
        }
      }
    }
  },

  // =========================================================================
  // s26: Conditioning on an Infinitesimal Band (frames=4123, max<=4069)
  // =========================================================================
  s26_infinitesimal_band_limit: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 307, 44); // "positive[307] probability[329] neighborhood[371]"
    const tExactLine = onAt(b, 511, 44); // "capital[511] Y equals little y[613]"
    const tBandOpen = onAt(b, 948, 62); // "thin[961] horizontal[979] band[1015]"
    const tBandBrace = onAt(b, 1128, 42); // "plus[1128] delta[1140] two[1154]"
    const tVal13 = onAt(b, 1444, 46); // "Y equals[1444] one[1466] point three[1497]"
    const tShrink = onAt(b, 2059, 92); // "delta[2059] two shrinks[2095] toward zero[2135]"
    const tPosProb = onAt(b, 2290, 52); // "positive[2290] probability[2320]"
    const tFadeEarlyEq = offAt(b, 2595, 42); // Clear early notes before "inspect the ratio[2612]"
    const tRatioLHS = onAt(b, 2636, 56); // "ratio[2648]"
    const tXStrip = onAt(b, 2840, 56); // "X[2840] lands in x to x plus delta one[2980]"
    const tXBrace = onAt(b, 2956, 38); // "plus[2956] delta one[2980]"
    const tRatioExact = onAt(b, 2863, 72); // "lands[2863] ... while Y lands[3056]"
    const tGoldPatch = onAt(b, 3236, 48); // "tiny[3236] rectangular[3254] patch[3293]"
    const tLoupe = onAt(b, 3293, 52); // "patch[3293]"
    const tNumNote = onAt(b, 3409, 64); // "approximately[3409] f_{X,Y}(x,y) d1 d2[3649]"
    const tDenPulse = onAt(b, 3743, 48); // "denominator[3743] ... band's marginal[3824]"
    const tDenNote = onAt(b, 3800, 52); // "band's[3800] marginal probability[3842]"
    const [notesOut, finalRatioIn] = phaseSwap(onAt(b, 3915, 68)); // "approximately f_Y(y) delta_2[3907..4058]" -> ends 3983 <= 4069

    // Quiet top anchor
    if (tTitle > 0.005) {
      safeText(g, 'Positive-Probability Band', 960, 74, 30, 'anchor', {
        color: P.green,
        a: tTitle * 0.94,
        weight: 700,
      });
    }

    // ---- LEFT STAGE: 2D (x, y) Joint-Density Contour Plane ----
    const ax = createAxes2D({
      x0: 170,
      x1: 876,
      y0: 760,
      y1: 175,
      xRange: [0, 3.2],
      yRange: [0, 2.6],
    });

    drawAxes2D(g, ax, {a: intro * 0.88, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 28, ax.y0, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.green}}{y}`, ax.x0, ax.y1 - 34, 26, 'formula', {a: intro * 0.92});

    // Concentric tilted topographic density rings of f_{X,Y}(x, y)
    const cCx = ax.px(1.62);
    const cCy = ax.py(1.32);
    const rings = [
      {rx: 265, ry: 175, fillA: 0.05, st: 1.3, col: P.blue},
      {rx: 205, ry: 132, fillA: 0.07, st: 1.5, col: P.blue},
      {rx: 148, ry: 95, fillA: 0.09, st: 1.7, col: P.cyan},
      {rx: 94, ry: 60, fillA: 0.11, st: 1.9, col: P.lightCyan},
      {rx: 46, ry: 29, fillA: 0.14, st: 2.1, col: P.purple},
    ];
    rings.forEach((rg, idx) => {
      const pts = ellipsePts(cCx, cCy, rg.rx, rg.ry, 0, Math.PI * 2, 60, -0.34);
      g.poly(pts, {fill: rg.col, fillAlpha: rg.fillA, a: intro * 0.92, st: 0, main: false});
      g.path(pts, rg.col, rg.st, intro * (0.40 + idx * 0.10), false, false, 4);
    });
    g.tex(`\\textcolor{${P.lightCyan}}{f_{X,Y}(x,y)}`, ax.px(0.55), ax.py(2.36), 26, 'formula', {
      a: intro * 0.88,
      glow: 6,
    });

    // Horizontal conditioning band [y, y + delta_2] around y = 1.3
    const yBase = 1.30;
    const d2Full = mix(0.42, 0.23, ease(tShrink));
    const d2Cur = d2Full * ease(tBandOpen);
    const syLo = ax.py(yBase);
    const syHi = ax.py(yBase + d2Cur);

    // Exact line Y = y before opening into band (smooth dashed -> solid crossfade)
    // Coherent symbolic [y, y+delta_2] <-> concrete aside [1.3, 1.3+delta_2] (f=1444..2595) <-> symbolic [y, y+delta_2]
    const [ySymOut, yNumIn] = phaseSwap(tVal13);
    const [yNumOut, ySymBackIn] = phaseSwap(onAt(b, 2595, 48));
    const aTickSym = ySymOut + ySymBackIn;
    const aTickNum = yNumIn * yNumOut;

    if (tExactLine > 0.005) {
      const [aDashY, aSolidY] = crossfade(tBandOpen);
      if (aDashY > 0.01) {
        g.line([ax.x0, syLo, ax.x1, syLo], P.green, 2.4, tExactLine * aDashY * 0.92, false, true, true, 8);
      }
      if (aSolidY > 0.01) {
        g.line([ax.x0, syLo, ax.x1, syLo], P.green, 2.4, tExactLine * aSolidY * 0.92, false, true, false, 8);
      }
      if (aTickSym > 0.005) {
        g.tex(`\\textcolor{${P.green}}{y}`, ax.x0 - 30, syLo, 26, 'formula', {a: tExactLine * aTickSym});
      }
      if (aTickNum > 0.005) {
        g.tex(`\\textcolor{${P.green}}{1.3}`, ax.x0 - 34, syLo, 26, 'formula', {a: tExactLine * aTickNum, glow: 6});
      }
    }

    if (tBandOpen > 0.008) {
      const denBoost = mix(0.22, 0.42, ease(tDenPulse));
      drawQuadBand(g, ax.x0, syHi, ax.x1, syLo, {
        fill: P.green,
        fillAlpha: denBoost,
        a: tBandOpen,
        main: true,
      });
      g.line([ax.x0, syHi, ax.x1, syHi], P.green, 2.6, tBandOpen * 0.95, false, true, false, 10);
      g.line([ax.x0, syLo, ax.x1, syLo], P.green, 2.6, tBandOpen * 0.95, false, true, false, 10);

      if (tBandBrace > 0.005) {
        drawVerticalBrace(g, ax.x1 + 10, syHi, syLo, {
          side: 'right',
          depth: 16,
          color: P.green,
          a: tBandBrace,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{\\delta_2}`, ax.x1 + 52, (syLo + syHi) * 0.5, 26, 'formula', {
          a: tBandBrace,
          glow: 6,
        });
        if (aTickSym > 0.005) {
          g.tex(`\\textcolor{${P.green}}{y+\\delta_2}`, ax.x0 - 52, syHi - 4, 22, 'formula', {
            a: tBandBrace * aTickSym * 0.9,
          });
        }
        if (aTickNum > 0.005) {
          g.tex(`\\textcolor{${P.green}}{1.3+\\delta_2}`, ax.x0 - 62, syHi - 4, 21, 'formula', {
            a: tBandBrace * aTickNum * 0.92,
            glow: 6,
          });
        }
      }
    }

    // Vertical cyan strip [x, x + delta_1]
    const xBase = 1.52;
    const d1Cur = 0.28;
    const sxLo = ax.px(xBase);
    const sxHi = ax.px(xBase + d1Cur);
    if (tXStrip > 0.005) {
      drawQuadBand(g, sxLo, ax.y1, sxHi, ax.y0, {
        fill: P.cyan,
        fillAlpha: 0.20,
        a: tXStrip,
        main: true,
      });
      g.line([sxLo, ax.y1, sxLo, ax.y0], P.cyan, 2.4, tXStrip * 0.92, false, true, false, 8);
      g.line([sxHi, ax.y1, sxHi, ax.y0], P.cyan, 2.4, tXStrip * 0.92, false, true, false, 8);
      g.tex(`\\textcolor{${P.cyan}}{x}`, sxLo - 18, ax.y0 + 26, 24, 'formula', {a: tXStrip});
      if (tXBrace > 0.005) {
        drawBrace(g, sxLo, sxHi, ax.y0 + 16, {dir: 'down', depth: 16, color: P.cyan, a: tXBrace, glow: 8});
        g.tex(`\\textcolor{${P.cyan}}{\\delta_1}`, (sxLo + sxHi) * 0.5, ax.y0 + 56, 26, 'formula', {
          a: tXBrace,
          glow: 6,
        });
      }
    }

    // Glowing Golden Intersection Patch [x, x+d1] x [y, y+d2] + Circular Magnifying Loupe!
    if (tGoldPatch > 0.005) {
      drawQuadBand(g, sxLo, syHi, sxHi, syLo, {
        fill: P.gold,
        fillAlpha: 0.68,
        line: P.white,
        st: 2.8,
        a: tGoldPatch,
        glow: 14,
        main: true,
      });
    }

    if (tLoupe > 0.005) {
      const lcx = 758;
      const lcy = 278;
      const lr = 86;
      const patchCx = (sxLo + sxHi) * 0.5;
      const patchCy = (syLo + syHi) * 0.5;
      // Subtle sightlines from golden patch to loupe rim
      g.line([patchCx, syHi, lcx - lr * 0.68, lcy + lr * 0.68], P.gold, 1.5, tLoupe * 0.52, false, false, true);
      g.line([sxHi, patchCy, lcx + lr * 0.42, lcy + lr * 0.86], P.gold, 1.5, tLoupe * 0.52, false, false, true);

      // Loupe circular aperture (pure polygon + ring, zero g.rect())
      const circle = ellipsePts(lcx, lcy, lr, lr, 0, Math.PI * 2, 56);
      g.poly(circle, {fill: P.bg, fillAlpha: 0.90, a: tLoupe, st: 0, main: true});
      drawRing(g, lcx, lcy, lr, P.gold, {st: 2.8, a: tLoupe * 0.94, glow: 12, segs: 56});

      // Magnified golden patch inside loupe
      const pw = 66;
      const ph = 46;
      drawQuadBand(g, lcx - pw * 0.5, lcy - ph * 0.5, lcx + pw * 0.5, lcy + ph * 0.5, {
        fill: P.gold,
        fillAlpha: 0.46,
        line: P.gold,
        st: 2.4,
        a: tLoupe,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\delta_1}`, lcx, lcy + ph * 0.5 + 22, 22, 'formula', {a: tLoupe});
      g.tex(`\\textcolor{${P.green}}{\\delta_2}`, lcx + pw * 0.5 + 24, lcy, 22, 'formula', {a: tLoupe});
    }

    // ---- RIGHT STAGE: Step-by-Step Ratio Derivation ----
    // Early notes (f = 1015..2635) fade out cleanly before main ratio
    if (tBandOpen > 0.005 && tFadeEarlyEq > 0.005) {
      const aE = tBandOpen * tFadeEarlyEq;
      g.tex(`B = \\{\\,\\textcolor{${P.green}}{y \\le Y \\le y + \\delta_2}\\,\\}`, 1420, 290, 38, 'formula', {
        a: aE * clamp(tBandOpen * 1.4),
        write: tBandOpen,
        glow: 8,
      });
      if (tShrink > 0.005) {
        g.tex(`\\textcolor{${P.green}}{\\delta_2 \\to 0^+}`, 1420, 415, 36, 'formula', {
          a: aE * clamp(tShrink * 1.5),
          write: tShrink,
          glow: 8,
        });
      }
      if (tPosProb > 0.005) {
        g.tex(`P(\\textcolor{${P.green}}{y \\le Y \\le y + \\delta_2}) \\;>\\; 0`, 1420, 540, 36, 'formula', {
          a: aE * clamp(tPosProb * 1.5),
          write: tPosProb,
          glow: 10,
        });
      }
    }

    // Main Conditional Neighborhood Ratio (f = 2636..4069)
    if (tRatioLHS > 0.005) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{x \\le X \\le x+\\delta_1} \\mid \\textcolor{${P.green}}{y \\le Y \\le y+\\delta_2})`,
        1415,
        215,
        32,
        'formula',
        {a: clamp(tRatioLHS * 1.5), write: tRatioLHS, glow: 8},
      );
    }

    if (tRatioExact > 0.005) {
      g.tex(
        `=\\; \\frac{P(\\textcolor{${P.cyan}}{x \\le X \\le x+\\delta_1},\\; \\textcolor{${P.green}}{y \\le Y \\le y+\\delta_2})}{P(\\textcolor{${P.green}}{y \\le Y \\le y+\\delta_2})}`,
        1415,
        375,
        30,
        'formula',
        {a: clamp(tRatioExact * 1.4), write: tRatioExact, glow: 8},
      );
    }

    // Interim Patch & Band notes swap cleanly into final quotient via phaseSwap
    if (tNumNote > 0.005 && notesOut > 0.005) {
      g.tex(
        `\\text{Patch} \\;\\approx\\; \\textcolor{${P.gold}}{f_{X,Y}(x,y)\\,\\delta_1\\delta_2}`,
        1415,
        555,
        34,
        'formula',
        {a: clamp(tNumNote * 1.5) * notesOut, write: tNumNote, glow: 10},
      );
      if (tDenNote > 0.005) {
        g.tex(
          `\\text{Band} \\;\\approx\\; \\textcolor{${P.green}}{f_Y(y)\\,\\delta_2}`,
          1415,
          680,
          34,
          'formula',
          {a: clamp(tDenNote * 1.5) * notesOut, write: tDenNote, glow: 10},
        );
      }
    }

    if (finalRatioIn > 0.005) {
      g.tex(
        `\\approx\\; \\frac{\\textcolor{${P.gold}}{f_{X,Y}(x,y)\\,\\delta_1\\delta_2}}{\\textcolor{${P.green}}{f_Y(y)\\,\\delta_2}}`,
        1415,
        608,
        46,
        'formula',
        {a: finalRatioIn, glow: 12},
      );
      drawCalloutArc(g, [850, 290], [1235, 560], {
        bend: -0.18,
        color: P.gold,
        st: 2.2,
        a: finalRatioIn * 0.72,
        t: finalRatioIn,
        arrow: true,
        glow: 8,
      });
    }
  },

  // =========================================================================
  // s27: The Conditional PDF Law (frames=4066, max<=4012)
  // =========================================================================
  s27_conditional_pdf_formula: (g, b) => {
    const intro = b.intro(0.55);
    const tLHS = onAt(b, 432, 64); // "probability[432] f_{X|Y}(x|y) delta_1[692]"
    const tRHS = onAt(b, 868, 72); // "band ratio[888] ... joint density * d1 d2 / f_Y d2[1295]"
    const tCancelD2 = onAt(b, 1446, 52); // "delta two[1446] cancels[1466]"
    const tCancelD1 = onAt(b, 1717, 52); // "delta one[1717] cancels[1742]"
    const tVanish = onAt(b, 1891, 64); // "limit[1891] as both deltas vanish[1958]"

    const [p1Out, p2In] = phaseSwap(onAt(b, 2005, 62)); // "defines[1981] the conditional PDF[2045]"
    const tHeroLaw = onAt(b, 2145, 76); // "f_{X|Y}(x|y)[2154] equals[2292] f_{X,Y}/f_Y[2665]"
    const tPosCond = onAt(b, 2705, 48); // "whenever f_Y(y) is strictly positive[2821]"
    const tDiscTwin = onAt(b, 3182, 58); // "discrete[3182] dictionary[3206]"
    const tBridge = onAt(b, 3360, 56); // "replace every discrete PMF letter p[3422]"
    const tContTwin = onAt(b, 3485, 58); // "continuous[3475] PDF letter f[3564]"
    const tLimitNote = onAt(b, 3913, 54); // "infinitesimal[3913] neighborhood limit[3986]" -> ends 3967 <= 4012

    // ---- PHASE 1: Visual Cancellation Theater (f = 0..2035) ----
    if (p1Out > 0.005) {
      const a1 = intro * p1Out;
      safeText(g, 'Infinitesimal Cancellation', 960, 86, 32, 'anchor', {
        color: P.gold,
        a: a1 * 0.94,
        weight: 700,
      });

      // Living miniature geometric anchor beneath equations: shrinking (delta_1, delta_2) patch
      const shrinkD2 = mix(1.0, 0.22, ease(tCancelD2));
      const shrinkD1 = mix(1.0, 0.22, ease(tCancelD1));
      const vanish = 1 - ease(tVanish);
      const axMini = createAxes2D({
        x0: 710,
        x1: 1210,
        y0: 785,
        y1: 555,
        xRange: [0, 3],
        yRange: [0, 2],
      });
      drawAxes2D(g, axMini, {a: a1 * 0.72, gridAlpha: 0});
      const yM0 = axMini.py(0.85);
      const yM1 = axMini.py(0.85 + 0.56 * shrinkD2 * vanish);
      const xM0 = axMini.px(1.25);
      const xM1 = axMini.px(1.25 + 0.66 * shrinkD1 * vanish);
      drawQuadBand(g, axMini.x0, yM1, axMini.x1, yM0, {fill: P.green, fillAlpha: 0.20, a: a1 * (0.35 + 0.65 * tRHS)});
      drawQuadBand(g, xM0, axMini.y1, xM1, axMini.y0, {fill: P.cyan, fillAlpha: 0.18, a: a1 * (0.35 + 0.65 * tLHS)});
      drawQuadBand(g, xM0, yM1, xM1, yM0, {
        fill: P.gold,
        fillAlpha: 0.60,
        line: P.white,
        st: 2.0,
        a: a1,
        glow: 10,
      });
      drawGlowDot(g, axMini.px(1.25), axMini.py(0.85), 5.5, P.gold, {a: a1 * ease(tVanish), glow: 14});
      safeText(g, 'Neighborhood Limit', 960, 826, 22, 'anchor', {color: P.gloss, a: a1 * 0.85});

      // Phase-swapped algebraic states with animated glowing vector cancellation slashes (0 overlap!)
      const tSlashD2 = onAt(b, 1466, 44); // "cancels[1466] immediately between top and bottom"
      const [s0Out, s2In] = phaseSwap(onAt(b, 1625, 56)); // Collapse delta_2 away as "Next interval width delta one" starts
      const tSlashD1 = onAt(b, 1742, 44); // "cancels[1742] from both sides"

      // State 0: LHS appears at f=432, full ratio at f=868 (via clean phaseSwap from LHS-only -> full eq)
      const [lhsOnlyOut, fullEqIn] = phaseSwap(tRHS);

      if (tLHS > 0.005 && lhsOnlyOut > 0.005 && s0Out > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}\\,\\textcolor{${P.cyan}}{\\delta_1}`,
          960,
          330,
          50,
          'formula',
          {a: a1 * clamp(tLHS * 1.5) * lhsOnlyOut * s0Out, write: tLHS, glow: 10},
        );
      }

      if (fullEqIn > 0.005 && s0Out > 0.005) {
        const aFull = a1 * fullEqIn * s0Out;
        g.tex(
          `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}\\,\\textcolor{${P.cyan}}{\\delta_1} \\;\\approx\\; \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,\\textcolor{${P.cyan}}{\\delta_1}\\,\\textcolor{${P.green}}{\\delta_2}}{\\textcolor{${P.green}}{f_Y(y)\\,\\delta_2}}`,
          960,
          330,
          48,
          'formula',
          {a: aFull, glow: 10},
        );
        // Animated coral slashes through numerator & denominator delta_2
        if (tSlashD2 > 0.005) {
          drawCancelSlash(g, 1283, 286, 26, 24, {color: P.coral, a: aFull * tSlashD2, t: tSlashD2});
          drawCancelSlash(g, 1213, 372, 26, 24, {color: P.coral, a: aFull * tSlashD2, t: tSlashD2});
          safeText(g, 'Band Width Cancels', 960, 472, 26, 'anchor', {
            color: P.green,
            a: aFull * tSlashD2,
            weight: 700,
          });
        }
      }

      // State 2: delta_2 gone -> animated coral slashes strike delta_1 from both sides!
      if (s2In > 0.005) {
        const aS2 = a1 * s2In;
        g.tex(
          `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}\\,\\textcolor{${P.cyan}}{\\delta_1} \\;\\approx\\; \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,\\textcolor{${P.cyan}}{\\delta_1}}{\\textcolor{${P.green}}{f_Y(y)}}`,
          960,
          330,
          48,
          'formula',
          {a: aS2, glow: 10},
        );
        if (tSlashD1 > 0.005) {
          drawCancelSlash(g, 877, 330, 26, 24, {color: P.coral, a: aS2 * tSlashD1, t: tSlashD1});
          drawCancelSlash(g, 1255, 286, 26, 24, {color: P.coral, a: aS2 * tSlashD1, t: tSlashD1});
          safeText(g, 'Interval Width Cancels', 960, 472, 26, 'anchor', {
            color: P.cyan,
            a: aS2 * tSlashD1,
            weight: 700,
          });
        }
      }
    }

    // ---- PHASE 2: Hero Conditional PDF Law + Discrete/Continuous Twin Bridge ----
    if (p2In > 0.005) {
      safeText(g, 'Conditional PDF Law', 960, 82, 32, 'anchor', {
        color: P.gold,
        a: p2In * 0.96,
        weight: 700,
      });

      // Soft luminous elliptical spotlight aura behind hero law (zero rectangular box)
      const aura = ellipsePts(960, 265, 360, 108, 0, Math.PI * 2, 64);
      g.poly(aura, {fill: P.gold, fillAlpha: 0.055, a: p2In * tHeroLaw, st: 0, main: false});
      g.path(aura, P.gold, 1.4, p2In * tHeroLaw * 0.34, false, false, 10);

      if (tHeroLaw > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.green}}{f_Y(y)}}`,
          960,
          265,
          60,
          'formula',
          {a: p2In * clamp(tHeroLaw * 1.4), write: tHeroLaw, glow: 12},
        );
      }

      if (tPosCond > 0.005) {
        g.tex(`\\text{defined whenever }\\; \\textcolor{${P.green}}{f_Y(y) > 0}`, 960, 412, 32, 'formula', {
          a: p2In * clamp(tPosCond * 1.5),
          write: tPosCond,
          glow: 8,
        });
      }

      // Lower Twin Comparison Stage (y = 540..720)
      if (tDiscTwin > 0.005) {
        safeText(g, 'Discrete PMF', 495, 536, 26, 'anchor', {
          color: P.lightCyan,
          a: p2In * tDiscTwin,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.lightCyan}}{p_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.lightCyan}}{p_{X,Y}(x,y)}}{\\textcolor{${P.lightCyan}}{p_Y(y)}}`,
          495,
          642,
          38,
          'formula',
          {a: p2In * clamp(tDiscTwin * 1.4), write: tDiscTwin, glow: 8},
        );
      }

      if (tBridge > 0.005) {
        drawCalloutArc(g, [760, 642], [1160, 642], {
          bend: -0.22,
          color: P.gold,
          st: 3.0,
          a: p2In * tBridge * 0.92,
          t: tBridge,
          arrow: true,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.lightCyan}}{p} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{f}`, 960, 540, 36, 'formula', {
          a: p2In * clamp(tBridge * 1.4),
          write: tBridge,
          glow: 10,
        });
      }

      if (tContTwin > 0.005) {
        safeText(g, 'Continuous PDF', 1425, 536, 26, 'anchor', {
          color: P.gold,
          a: p2In * tContTwin,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.green}}{f_Y(y)}}`,
          1425,
          642,
          38,
          'formula',
          {a: p2In * clamp(tContTwin * 1.4), write: tContTwin, glow: 10},
        );
      }

      if (tLimitNote > 0.005) {
        g.tex(
          `\\lim_{\\delta_1,\\delta_2 \\to 0} \\frac{f_{X,Y}(x,y)\\,\\delta_1\\delta_2}{f_Y(y)\\,\\delta_2}`,
          960,
          796,
          28,
          'formula',
          {color: P.gloss, a: p2In * clamp(tLimitNote * 1.5), write: tLimitNote, glow: 6},
        );
      }
    }
  },

  // =========================================================================
  // s28: Independence Through Conditioning (frames=3817, max<=3763)
  // =========================================================================
  s28_independence_via_conditioning: (g, b) => {
    const intro = b.intro(0.55);
    const tDefEq = onAt(b, 853, 68); // "f_{X,Y}(x,y) = f_X(x) f_Y(y)[853..1194]"
    const tIntuit = onAt(b, 1348, 46); // "independence[1348] means knowing Y never alters..."
    const tSlice1Move = onAt(b, 1399, 130); // Slide y1 smoothly across separable plane
    const [step0Out, step1In] = phaseSwap(onAt(b, 1830, 56)); // "Begin[1836] with our conditional density formula"
    const [step1Out, step2In] = phaseSwap(onAt(b, 2179, 56)); // "Substitute[2179] f_X(x) f_Y(y) straight into numerator"
    const tSlice2Appear = onAt(b, 2557, 56); // "Wherever[2557] f_Y(y) is positive"
    const tSlashFY = onAt(b, 2785, 48); // "cancels[2790] cleanly above and below"
    const tNorm = onAt(b, 2790, 140); // Both raw slices scale vertically by 1/f_Y(y) to lock onto f_X(x)!
    const [step3Out, step4In] = phaseSwap(onAt(b, 3005, 56)); // "All that remains is f_{X|Y}(x|y) = f_X(x)[3022]"
    const tIdenticalNote = onAt(b, 3320, 44); // "Conditional and marginal densities match identically"
    const tFinalSlide = onAt(b, 3350, 360); // Live twin slice glide while right curve stays locked! ends 3710 <= 3763

    safeText(g, 'Independence via Conditioning', 960, 74, 30, 'anchor', {
      color: P.cyan,
      a: intro * 0.94,
      weight: 700,
    });

    // ---- TOP ZONE (y = 140..340): Crisp Multi-Step Algebraic Proof (phaseSwap, 0 overlap) ----
    if (tDefEq > 0.005 && step0Out > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} \\;=\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_Y(y)}`,
        960,
        214,
        48,
        'formula',
        {a: clamp(tDefEq * 1.4) * step0Out, write: tDefEq, glow: 10},
      );
      if (tIntuit > 0.005) {
        safeText(g, 'Separable Joint Density', 960, 302, 24, 'anchor', {
          color: P.gloss,
          a: tIntuit * step0Out * 0.9,
        });
      }
    }

    if (step1In > 0.005 && step1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)} \\;=\\; \\frac{\\textcolor{${P.purple}}{f_{X,Y}(x,y)}}{\\textcolor{${P.green}}{f_Y(y)}}`,
        960,
        218,
        48,
        'formula',
        {a: step1In * step1Out, glow: 10},
      );
    }

    if (step2In > 0.005 && step3Out > 0.005) {
      const aS23 = step2In * step3Out;
      g.tex(
        `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_Y(y)}}{\\textcolor{${P.green}}{f_Y(y)}}`,
        960,
        218,
        48,
        'formula',
        {a: aS23, glow: 10},
      );
      if (tSlashFY > 0.005) {
        drawCancelSlash(g, 1178, 178, 58, 24, {color: P.coral, a: aS23 * tSlashFY, t: tSlashFY});
        drawCancelSlash(g, 1112, 258, 58, 24, {color: P.coral, a: aS23 * tSlashFY, t: tSlashFY});
      }
    }

    if (step4In > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)} \\;=\\; \\textcolor{${P.cyan}}{f_X(x)}`,
        960,
        214,
        56,
        'formula',
        {a: step4In, glow: 14},
      );
      if (tIdenticalNote > 0.005) {
        safeText(g, 'Identical for Every y', 960, 304, 25, 'anchor', {
          color: P.gold,
          a: step4In * tIdenticalNote,
          weight: 700,
        });
      }
    }

    // ---- LOWER ZONE (y = 395..835): Live Dual Sliding y-Slices Locking onto Identical f_X(x) ----
    const axPlane = createAxes2D({
      x0: 155,
      x1: 835,
      y0: 792,
      y1: 424,
      xRange: [0, 6],
      yRange: [0, 2.8],
    });
    const axRight = createAxes2D({
      x0: 1110,
      x1: 1810,
      y0: 792,
      y1: 424,
      xRange: [0, 6],
      yRange: [0, 0.56],
    });

    // Left: Separable (x, y) contour plane (axis-aligned twin-peak product!)
    drawAxes2D(g, axPlane, {a: intro * 0.85, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axPlane.x1 + 26, axPlane.y0, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.green}}{y}`, axPlane.x0, axPlane.y1 - 28, 24, 'formula', {a: intro * 0.9});
    safeText(g, 'Joint Slices', 495, 834, 22, 'anchor', {color: P.gloss, a: intro * 0.88});

    // Axis-aligned twin product-density contour lobes centered at (2.05, 1.35) and (4.05, 1.35)
    const centersX = [2.05, 4.05];
    centersX.forEach(cxVal => {
      const scx = axPlane.px(cxVal);
      const scy = axPlane.py(1.35);
      [
        {rx: 122, ry: 125, aF: 0.07, col: P.blue},
        {rx: 84, ry: 86, aF: 0.10, col: P.cyan},
        {rx: 46, ry: 48, aF: 0.14, col: P.purple},
      ].forEach(c => {
        const pts = ellipsePts(scx, scy, c.rx, c.ry, 0, Math.PI * 2, 48, 0);
        g.poly(pts, {fill: c.col, fillAlpha: c.aF, a: intro, st: 0, main: false});
        g.path(pts, c.col, 1.4, intro * 0.45);
      });
    });

    // Two live sliding y-slice coordinates
    const y1 = mix(mix(0.85, 1.45, ease(tSlice1Move)), 1.05, ease(tFinalSlide));
    const y2 = mix(2.22, 1.88, ease(tFinalSlide));
    const fy1 = pdfYBase(y1);
    const fy2 = pdfYBase(y2);

    // Draw horizontal slice 1 (gold) on left plane
    const sy1 = axPlane.py(y1);
    g.line([axPlane.x0, sy1, axPlane.x1, sy1], P.gold, 2.8, intro * 0.94, false, true, false, 10);
    drawGlowDot(g, axPlane.x0, sy1, 5.5, P.gold, {a: intro, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{y_1}`, axPlane.x0 - 34, sy1, 24, 'formula', {a: intro * 0.94});

    // Draw horizontal slice 2 (green, in the upper tail of Y) on left plane
    if (tSlice2Appear > 0.005) {
      const sy2 = axPlane.py(y2);
      g.line([axPlane.x0, sy2, axPlane.x1, sy2], P.green, 2.8, tSlice2Appear * 0.94, false, true, false, 10);
      drawGlowDot(g, axPlane.x0, sy2, 5.5, P.green, {a: tSlice2Appear, glow: 10});
      g.tex(`\\textcolor{${P.green}}{y_2}`, axPlane.x0 - 34, sy2, 24, 'formula', {a: tSlice2Appear * 0.94});
    }

    // Curved bridge from left slices to right conditional comparator
    drawCalloutArc(g, [860, 608], [1072, 608], {
      bend: -0.20,
      color: P.gold,
      st: 2.6,
      a: intro * 0.85,
      t: clamp(intro * 1.4),
      arrow: true,
      glow: 8,
    });
    if (tNorm > 0.005) {
      g.tex(`\\div\\, \\textcolor{${P.green}}{f_Y(y)}`, 966, 540, 26, 'formula', {
        a: clamp(tNorm * 1.6),
        glow: 8,
      });
    }

    // Right: Conditional X-Density Comparator (shows raw slices inflating to snap identically onto f_X(x)!)
    drawAxes2D(g, axRight, {a: intro * 0.88, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axRight.x1 + 26, axRight.y0, 24, 'formula', {a: intro * 0.9});
    safeText(g, 'Renormalized Slices', 1460, 834, 22, 'anchor', {color: P.gold, a: intro * 0.9, weight: 700});

    // Reference unconditional cyan marginal f_X(x)
    drawAreaUnder(g, axRight, pdfXBase, 0.15, 5.85, P.cyan, {fillAlpha: 0.14, a: intro});
    drawCurve2D(g, axRight, pdfXBase, {color: P.cyan, st: 4.2, a: intro * 0.92, glow: 12});
    if (step3Out > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axRight.px(1.25), axRight.py(0.46), 28, 'formula', {
        a: intro * 0.95 * step3Out,
        glow: 8,
      });
    }

    // Live scaling of slice 1 and slice 2: raw f_X(x)*f_Y(y_k) -> exact f_X(x)
    // Smooth crossfade from dashed raw slice -> solid renormalized curve (0 hard-cut key flips!)
    const normU = ease(tNorm);
    const [aDashN, aSolidN] = crossfade(tNorm);
    const scale1 = mix(fy1, 1.0, normU);
    const scale2 = mix(fy2, 1.0, normU);

    // Slice 1 curve (gold): starts at raw height f_X(x)*f_Y(y1), locks smoothly onto f_X(x)
    if (aDashN > 0.01) {
      drawCurve2D(g, axRight, x => pdfXBase(x) * scale1, {
        color: P.gold,
        st: 2.6,
        a: intro * 0.92 * aDashN,
        dashed: true,
        glow: 6,
      });
    }
    if (aSolidN > 0.01) {
      drawCurve2D(g, axRight, x => pdfXBase(x) * scale1, {
        color: P.gold,
        st: 3.8,
        a: intro * 0.96 * aSolidN,
        dashed: false,
        glow: 14,
      });
    }

    // Slice 2 curve (green): starts very short in the tail f_X(x)*f_Y(y2), surges upward to lock onto f_X(x)!
    if (tSlice2Appear > 0.005) {
      if (aDashN > 0.01) {
        drawCurve2D(g, axRight, x => pdfXBase(x) * scale2, {
          color: P.green,
          st: 2.6,
          a: tSlice2Appear * 0.92 * aDashN,
          dashed: true,
          glow: 8,
        });
      }
      if (aSolidN > 0.01) {
        drawCurve2D(g, axRight, x => pdfXBase(x) * scale2, {
          color: P.green,
          st: 2.8,
          a: tSlice2Appear * 0.72 * aSolidN,
          dashed: false,
          glow: 8,
        });
      }
    }

    // Coincidence badge once locked onto f_X(x)
    if (step4In > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y_1)} = \\textcolor{${P.green}}{f_{X|Y}(x \\mid y_2)} = \\textcolor{${P.cyan}}{f_X(x)}`,
        1460,
        452,
        25,
        'formula',
        {a: step4In * 0.95, glow: 10},
      );
    }
  },

  // =========================================================================
  // s29: HERO 3D Slicing Theater (frames=4467, max<=4413)
  // =========================================================================
  s29_3d_slicing_theater: (g, b) => {
    const intro = b.intro(0.6);
    const tPlaneGrid = onAt(b, 449, 54); // "Floating[449] above the horizontal x y plane[568]"
    const tSurfRise = onAt(b, 679, 78); // "joint[679] density surface[739]"
    const tSurfEq = onAt(b, 806, 64); // "z[806] equals f_{X,Y}(x,y)[995]"
    const tVolNote = onAt(b, 1098, 56); // "volume[1098] ... equals one[1184]"
    const tVolFade = offAt(b, 1610, 44);
    const tFixedX = onAt(b, 1850, 56); // "fixed[1878] value little x[1969]"
    const tCamPan = onAt(b, 2051, 130); // Smooth deterministic orbital pan ONLY during plane entry!
    const tKnifeDrop = onAt(b, 2180, 96); // "drives[2180] a translucent vertical slicing plane[2345]"
    const tFrontFade = onAt(b, 2261, 84); // Front half gently reduces opacity to reveal cut
    const tCutGlow = onAt(b, 2693, 64); // "glowing[2693] cut curve[2743]"
    const tYGlide = onAt(b, 2936, 132); // "y[2936] ranges freely[2981]"
    const tProf2D = onAt(b, 3137, 56); // "Notice[3137] what that silhouette[3168]"
    const tPeaks = onAt(b, 3563, 48); // "tall[3563] peaks[3569]"
    const tLikely = onAt(b, 3751, 40); // "likely[3781]"
    const tTrough = onAt(b, 3920, 46); // "low[3920] troughs[3948]"
    const tUnlikely = onAt(b, 3998, 38); // "unlikely[3998]"
    const tPropEq = onAt(b, 4219, 68); // "captures[4219] exact relative shape[4324]" -> ends 4287 <= 4413

    const xSlice = 0.20;
    const zScale = 3.2;
    const surfGain = ease(tSurfRise);
    const frontDim = ease(tFrontFade);

    // Deterministic 3D camera (zero sinusoidal shimmer!)
    const cam = makeCam3D({
      cx: 620,
      cy: 550,
      scale: 940,
      dist: 8.6,
      yaw: mix(-0.88, -0.64, ease(tCamPan)),
      pitch: 0.45,
      target: [0, 0, 0.46],
    });

    // Top-left hero surface equation
    if (tSurfEq > 0.005) {
      g.tex(`z \\;=\\; \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 390, 92, 42, 'formula', {
        a: clamp(tSurfEq * 1.4),
        write: tSurfEq,
        glow: 10,
      });
    }
    if (tVolNote > 0.005 && tVolFade > 0.005) {
      g.tex(
        `\\iint \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy \\;=\\; \\textcolor{${P.gold}}{1}`,
        1495,
        92,
        34,
        'formula',
        {a: clamp(tVolNote * 1.5) * tVolFade, write: tVolNote, glow: 8},
      );
    }

    // 3D Floor Grid & Axes
    const aGrid = Math.max(intro * 0.35, tPlaneGrid);
    drawGrid3D(g, cam, {
      xRange: [-2.3, 2.3],
      yRange: [-2.3, 2.3],
      z: 0,
      stepX: 0.766,
      stepY: 0.766,
      color: P.blue,
      borderColor: P.cyan,
      a: aGrid * 0.28,
      borderAlpha: aGrid * 0.65,
      st: 1.0,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.3, 2.3],
      yRange: [-2.3, 2.3],
      zRange: [0, 1.65],
      a: aGrid * 0.88,
      ticks: 4,
      main: true,
    });
    drawAxisLabels3D(g, cam, aGrid);

    // Fixed line X = x_0 glowing on the (x, y) floor
    if (tFixedX > 0.005) {
      const floorLine: Vec3[] = [];
      for (let i = 0; i <= 32; i++) {
        floorLine.push([xSlice, mix(-2.3, 2.3, i / 32), 0.015]);
      }
      drawCurve3D(g, cam, floorLine, P.gold, {st: 3.4, a: tFixedX * 0.94, glow: 12});
      const pTag = cam.project([xSlice, -2.55, 0]);
      if (pTag.visible) {
        g.tex(`\\textcolor{${P.gold}}{X = x}`, clampScreenX(pTag.x), clampScreenY(pTag.y), 25, 'formula', {
          a: tFixedX * 0.95,
          glow: 8,
        });
      }
    }

    // Painter-sorted 3D Joint Surface + Translucent Vertical Golden Slicing Glass Plane!
    const surfaces: Surface3DSpec[] = [];
    if (tSurfRise > 0.008) {
      surfaces.push({
        fn: (u, v) => jointCorrelated(u, v) * zScale * surfGain,
        uRange: [-2.25, 2.25],
        vRange: [-2.25, 2.25],
        opts: {
          nu: 20,
          nv: 20,
          color: P.blue,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: 0.72,
          shadeStrength: 0.48,
          yMaxScreen: 855,
          opacityFn: (u, _v, _z, shade) => {
            // Smoothly dim the camera-facing front side (u > xSlice) so the slice shines!
            const isFront = u > xSlice ? 1 : 0;
            const baseA = mix(0.74, 0.22, isFront * frontDim);
            return tSurfRise * baseA * shade;
          },
        },
      });
    }

    if (tKnifeDrop > 0.008) {
      const zTop = 1.62;
      const zBot = mix(zTop - 0.04, 0, ease(tKnifeDrop));
      surfaces.push({
        fn: (u, v): Vec3 => [xSlice, u, v],
        uRange: [-2.25, 2.25],
        vRange: [zBot, zTop],
        opts: {
          nu: 14,
          nv: 8,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.5,
          a: tKnifeDrop * 0.20,
          shadeStrength: 0.15,
          yMaxScreen: 855,
        },
      });
    }

    if (surfaces.length > 0) {
      drawSurfaces3D(g, cam, surfaces);
    }

    // Glowing 3D cross-section ribbon & cut curve along X = xSlice
    if (tCutGlow > 0.005) {
      drawSliceRibbon3D(g, cam, xSlice, [-2.25, 2.25], y => jointCorrelated(xSlice, y) * zScale * surfGain, {
        fillColor: P.gold,
        fill2: P.orange,
        crestColor: P.gold,
        fillAlpha: 0.36,
        a: tCutGlow,
        crestSt: 4.4,
        glow: 14,
        yMaxScreen: 855,
      });

      // Live golden probe gliding along y over the cut curve when "y ranges freely"
      if (tYGlide > 0.005) {
        const yProbe = mix(-1.85, 1.75, ease(tYGlide));
        const zProbe = jointCorrelated(xSlice, yProbe) * zScale * surfGain;
        const p3 = cam.project([xSlice, yProbe, zProbe + 0.02]);
        const pFade = offAt(b, 3140, 44);
        if (p3.visible && pFade > 0.01) {
          drawGlowDot(g, clampScreenX(p3.x), clampScreenY(p3.y), 7.5, P.white, {
            a: tYGlide * pFade,
            glow: 14,
            core: P.gold,
            coreRatio: 0.5,
          });
        }
      }
    }

    // ---- RIGHT ADJACENT 2D SILHOUETTE PROFILE STAGE ----
    if (tProf2D > 0.005) {
      const ax2 = createAxes2D({
        x0: 1245,
        x1: 1830,
        y0: 745,
        y1: 355,
        xRange: [-2.3, 2.3],
        yRange: [0, 0.52],
      });

      // Graceful curved projection arc linking 3D cut to 2D profile
      const pCutRef = cam.project([xSlice, 1.1, jointCorrelated(xSlice, 1.1) * zScale]);
      if (pCutRef.visible) {
        drawCalloutArc(g, [clampScreenX(pCutRef.x) + 14, clampScreenY(pCutRef.y)], [1232, 520], {
          bend: -0.22,
          color: P.gold,
          st: 2.6,
          a: tProf2D * 0.85,
          t: tProf2D,
          arrow: true,
          glow: 10,
        });
      }

      drawAxes2D(g, ax2, {a: tProf2D * 0.88, gridAlpha: 0});
      g.tex(`\\textcolor{${P.green}}{y}`, ax2.x1 + 24, ax2.y0, 24, 'formula', {a: tProf2D * 0.92});
      safeText(g, 'Slice Silhouette', 1538, 795, 24, 'anchor', {
        color: P.gold,
        a: tProf2D * 0.92,
        weight: 700,
      });

      const sliceFn = (yv: number) => jointCorrelated(xSlice, yv);
      drawAreaUnder(g, ax2, sliceFn, -2.25, 2.25, P.gold, {fill2: P.orange, fillAlpha: 0.28, a: tProf2D});
      drawCurve2D(g, ax2, sliceFn, {
        color: P.gold,
        st: 4.0,
        a: tProf2D,
        t: clamp(tProf2D * 1.25),
        glow: 12,
      });

      // Peak highlights ("tall peaks ... likely y")
      if (tPeaks > 0.005) {
        const yP1 = -0.54;
        const yP2 = 0.70;
        const px1 = ax2.px(yP1);
        const py1 = ax2.py(sliceFn(yP1));
        const px2 = ax2.px(yP2);
        const py2 = ax2.py(sliceFn(yP2));

        g.line([px1, ax2.y0, px1, py1], P.green, 2.2, tPeaks * 0.85, false, false, true, 6);
        drawGlowDot(g, px1, py1, 7.5, P.green, {a: tPeaks, glow: 14});
        g.line([px2, ax2.y0, px2, py2], P.green, 2.2, tPeaks * 0.85, false, false, true, 6);
        drawGlowDot(g, px2, py2, 7.5, P.green, {a: tPeaks, glow: 14});

        if (tLikely > 0.005) {
          safeText(g, 'Likely y', px2 + 78, py2 - 28, 22, 'anchor', {
            color: P.green,
            a: tLikely,
            weight: 700,
          });
        }
      }

      // Valley highlight ("low troughs ... unlikely y")
      if (tTrough > 0.005) {
        const yTr = 0.14;
        const pxT = ax2.px(yTr);
        const pyT = ax2.py(sliceFn(yTr));
        g.line([pxT, ax2.y0, pxT, pyT], P.coral, 2.2, tTrough * 0.85, false, false, true, 6);
        drawGlowDot(g, pxT, pyT, 7.0, P.coral, {a: tTrough, glow: 12});
        if (tUnlikely > 0.005) {
          g.line([pxT, pyT - 12, pxT, pyT - 128], P.coral, 1.8, tUnlikely * 0.72, false, false, true);
          safeText(g, 'Unlikely y', pxT, pyT - 150, 22, 'anchor', {
            color: P.coral,
            a: tUnlikely,
            weight: 700,
          });
        }
      }
    }

    // Proportional Shape Formula cleanly above 2D profile
    if (tPropEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)} \\;\\propto\\; \\textcolor{${P.cyan}}{f_{X,Y}(x, y)}`,
        1538,
        245,
        36,
        'formula',
        {a: clamp(tPropEq * 1.4), write: tPropEq, glow: 12},
      );
    }
  },

  // =========================================================================
  // s30: Raw Slice Area Equals the Marginal (frames=3812, max<=3758)
  // =========================================================================
  s30_slice_area_is_marginal: (g, b) => {
    const intro = b.intro(0.55);
    const tAreaFill = onAt(b, 546, 130); // "area[546] underneath that slice[612]"
    const tIntEq1 = onAt(b, 684, 68); // "integrating[653] the joint density[700]"
    const [int1Out, int2In] = phaseSwap(onAt(b, 1488, 56)); // "yields[1488] the marginal density f_X(x)[1602]"
    const tMargCurve = onAt(b, 1517, 68); // Glowing cyan marginal curve along front 3D wall
    const tNotOne = onAt(b, 1795, 44); // "not[1795] equal to one[1846]"
    const tSweepLeft = onAt(b, 1932, 110); // "Sweep[1918] our slicing plane"
    const tSweepHeart = onAt(b, 2233, 95); // "Near[2233] the heart[2257]"
    const tCentralPlot = onAt(b, 2245, 56); // Upper 2D inspector: central slice x1 = 0.20
    const tCentralArea = onAt(b, 2544, 48); // "substantial[2544] area f_X(x)"
    const tSweepTail = onAt(b, 2915, 160); // "Slide[2915] the plane far into the outer tail[3007]"
    const tTailPlot = onAt(b, 2974, 56); // Lower 2D inspector: far-tail slice x2 = 2.05
    const tTailArea = onAt(b, 3233, 48); // "minuscule[3233] area f_X(x)"
    const tFailAxiom = onAt(b, 3648, 52); // "fails[3648] the unit area axiom[3736]" -> ends 3700 <= 3758

    const x1 = 0.20;
    const x2 = 2.05;
    const zScale = 3.2;

    // Smooth deterministic slicing plane sweep: 0.20 -> -0.65 -> 0.20 (heart) -> 2.05 (far tail)
    const xCur = mix(
      mix(mix(x1, -0.65, ease(tSweepLeft)), x1, ease(tSweepHeart)),
      x2,
      ease(tSweepTail),
    );

    const cam = makeCam3D({
      cx: 585,
      cy: 552,
      scale: 910,
      dist: 8.6,
      yaw: -0.64,
      pitch: 0.45,
      target: [0, 0, 0.46],
    });

    safeText(g, 'Raw Slice Area = Marginal', 585, 84, 30, 'anchor', {
      color: P.cyan,
      a: intro * 0.94,
      weight: 700,
    });

    // ---- LEFT TWO-THIRDS: 3D Surface + Moving Slice + Front-Wall Marginal f_X(x) ----
    drawGrid3D(g, cam, {
      xRange: [-2.3, 2.3],
      yRange: [-2.3, 2.3],
      z: 0,
      stepX: 0.766,
      stepY: 0.766,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.26,
      borderAlpha: intro * 0.60,
      st: 1.0,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.3, 2.3],
      yRange: [-2.3, 2.3],
      zRange: [0, 1.65],
      a: intro * 0.86,
      ticks: 4,
      main: true,
    });
    drawAxisLabels3D(g, cam, intro);

    // 3D Surface + Active Slicing Glass Plane
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => jointCorrelated(u, v) * zScale,
        uRange: [-2.25, 2.25],
        vRange: [-2.25, 2.25],
        opts: {
          nu: 18,
          nv: 18,
          color: P.blue,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.6,
          a: intro * 0.44,
          shadeStrength: 0.45,
          yMaxScreen: 855,
          opacityFn: (u, _v, _z, shade) => {
            const frontFrac = ease((u - xCur + 0.45) / 0.90);
            return intro * mix(0.56, 0.22, frontFrac) * shade;
          },
        },
      },
      {
        fn: (u, v): Vec3 => [xCur, u, v],
        uRange: [-2.25, 2.25],
        vRange: [0, 1.55],
        opts: {
          nu: 12,
          nv: 6,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.45,
          a: intro * 0.16,
          shadeStrength: 0.12,
          yMaxScreen: 855,
        },
      },
    ]);

    // Retain a luminous ghost ribbon at central x1 once the plane slides out to the tail
    if (tSweepTail > 0.08) {
      const aGhost = ease((tSweepTail - 0.08) / 0.35);
      drawSliceRibbon3D(g, cam, x1, [-2.25, 2.25], y => jointCorrelated(x1, y) * zScale, {
        fillColor: P.gold,
        crestColor: P.gold,
        fillAlpha: 0.16,
        a: aGhost * 0.62,
        crestSt: 2.6,
        glow: 6,
        yMaxScreen: 855,
      });
    }

    // Active slice shaded ribbon (crossfade from gold -> coral when reaching far tail!)
    const [aGoldSlice, aCoralSlice] = crossfade(tSweepTail);
    const fillStrength = mix(0.20, 0.44, ease(tAreaFill));
    if (aGoldSlice > 0.01) {
      drawSliceRibbon3D(g, cam, xCur, [-2.25, 2.25], y => jointCorrelated(xCur, y) * zScale, {
        fillColor: P.gold,
        fill2: P.orange,
        crestColor: P.gold,
        fillAlpha: fillStrength,
        a: intro * aGoldSlice,
        crestSt: 4.2,
        glow: 14,
        yMaxScreen: 855,
      });
    }
    if (aCoralSlice > 0.01) {
      drawSliceRibbon3D(g, cam, xCur, [-2.25, 2.25], y => jointCorrelated(xCur, y) * zScale, {
        fillColor: P.coral,
        crestColor: P.coral,
        fillAlpha: fillStrength,
        a: intro * aCoralSlice,
        crestSt: 4.2,
        glow: 14,
        yMaxScreen: 855,
      });
    }

    // Glowing Cyan Marginal Profile f_X(x) plotted along front wall y = -2.30!
    if (tMargCurve > 0.005) {
      const margPts: Vec3[] = [];
      const nM = 56;
      const uLim = ease(tMargCurve);
      for (let i = 0; i <= nM; i++) {
        const xv = mix(-2.25, mix(-2.25, 2.25, uLim), i / nM);
        margPts.push([xv, -2.30, marginalCorrelatedX(xv) * 2.1]);
      }
      drawCurve3D(g, cam, margPts, P.cyan, {st: 3.6, a: tMargCurve * 0.96, glow: 12, main: true});
      const pCurM = cam.project([xCur, -2.30, marginalCorrelatedX(xCur) * 2.1]);
      if (pCurM.visible) {
        drawGlowDot(g, clampScreenX(pCurM.x), clampScreenY(pCurM.y), 7.0, P.cyan, {a: tMargCurve, glow: 14});
      }
    }

    // ---- RIGHT STAGE: Integral Identity + Dual-Slice Side-by-Side Comparison ----
    if (tIntEq1 > 0.005 && int1Out > 0.005) {
      g.tex(
        `\\text{Area} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dy`,
        1515,
        142,
        34,
        'formula',
        {a: clamp(tIntEq1 * 1.4) * int1Out, write: tIntEq1, glow: 8},
      );
    }

    if (int2In > 0.005) {
      g.tex(
        `\\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dy \\;=\\; \\textcolor{${P.cyan}}{f_X(x)}`,
        1515,
        142,
        34,
        'formula',
        {a: int2In, glow: 10},
      );
    }

    if (tNotOne > 0.005) {
      g.tex(`\\textcolor{${P.coral}}{f_X(x) \\ne 1}`, 1515, 232, 34, 'formula', {
        a: clamp(tNotOne * 1.5),
        write: tNotOne,
        glow: 10,
      });
    }

    // Dual 2D Raw-Slice Plots on IDENTICAL vertical scale [0, 0.50]!
    const axTop = createAxes2D({
      x0: 1245,
      x1: 1815,
      y0: 495,
      y1: 315,
      xRange: [-2.3, 2.3],
      yRange: [0, 0.50],
    });
    const axBot = createAxes2D({
      x0: 1245,
      x1: 1815,
      y0: 752,
      y1: 572,
      xRange: [-2.3, 2.3],
      yRange: [0, 0.50],
    });

    const fX1 = marginalCorrelatedX(x1); // ~0.44
    const fX2 = marginalCorrelatedX(x2); // ~0.03

    // Upper Plot: Central Slice at x_1 = 0.20 (Tall, Wide, Area ~ 0.44)
    if (tCentralPlot > 0.005) {
      drawAxes2D(g, axTop, {a: tCentralPlot * 0.85, gridAlpha: 0});
      drawAreaUnder(g, axTop, y => jointCorrelated(x1, y), -2.25, 2.25, P.gold, {
        fill2: P.orange,
        fillAlpha: 0.34,
        a: tCentralPlot,
      });
      drawCurve2D(g, axTop, y => jointCorrelated(x1, y), {
        color: P.gold,
        st: 3.6,
        a: tCentralPlot,
        t: clamp(tCentralPlot * 1.25),
        glow: 12,
      });
      safeText(g, 'Center Slice', 1338, 326, 22, 'anchor', {color: P.gold, a: tCentralPlot, weight: 700});
      g.tex(`\\textcolor{${P.gloss}}{y}`, axTop.x1 + 22, axTop.y0, 22, 'formula', {a: tCentralPlot * 0.85});
      if (tCentralArea > 0.005) {
        g.tex(
          `\\text{Area} = \\textcolor{${P.cyan}}{f_X(x_1)} \\approx \\textcolor{${P.gold}}{${fX1.toFixed(2)}}`,
          1675,
          326,
          24,
          'formula',
          {a: clamp(tCentralArea * 1.5), glow: 8},
        );
      }
    }

    // Lower Plot: Far-Tail Slice at x_2 = 2.05 (Same scale -> Tiny Flat Ripple! Area ~ 0.03)
    if (tTailPlot > 0.005) {
      drawAxes2D(g, axBot, {a: tTailPlot * 0.85, gridAlpha: 0});
      drawAreaUnder(g, axBot, y => jointCorrelated(x2, y), -2.25, 2.25, P.coral, {
        fillAlpha: 0.48,
        a: tTailPlot,
      });
      drawCurve2D(g, axBot, y => jointCorrelated(x2, y), {
        color: P.coral,
        st: 3.4,
        a: tTailPlot,
        t: clamp(tTailPlot * 1.25),
        glow: 12,
      });
      safeText(g, 'Far-Tail Slice', 1348, 586, 22, 'anchor', {color: P.coral, a: tTailPlot, weight: 700});
      g.tex(`\\textcolor{${P.gloss}}{y}`, axBot.x1 + 22, axBot.y0, 22, 'formula', {a: tTailPlot * 0.85});
      if (tTailArea > 0.005) {
        g.tex(
          `\\text{Area} = \\textcolor{${P.cyan}}{f_X(x_2)} \\approx \\textcolor{${P.coral}}{${fX2.toFixed(2)}}`,
          1675,
          586,
          24,
          'formula',
          {a: clamp(tTailArea * 1.5), glow: 8},
        );
      }
    }

    if (tFailAxiom > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{\\text{Raw Slices Fail } \\int = 1}`,
        1525,
        822,
        28,
        'formula',
        {a: clamp(tFailAxiom * 1.5), write: tFailAxiom, glow: 10},
      );
    }
  },

  // =========================================================================
  // s31: TSITSIKLIS'S SIGNATURE MASTER VISUAL — Renormalizing Every Slice!
  // (frames=3702, max<=3648)
  // =========================================================================
  s31_renormalizing_every_slice: (g, b) => {
    const intro = b.intro(0.55);
    const tHeroFormula = onAt(b, 60, 68); // "denominator[60] of our conditional PDF formula[168]"
    const tUnitRule = onAt(b, 604, 54); // "total probability[604] across all y must equal one[770]"
    const tDivNote = onAt(b, 840, 48); // "divide[840] each raw slice by its own area f_X(x)"
    const tScaleCenter = onAt(b, 1465, 145); // "purely[1465] scales vertically until area locks onto one[1772]"
    const tFamilyNorm = onAt(b, 1950, 140); // "entire family of slices[1950] renormalize together[2016]"
    const [pane1Out, pane2In] = phaseSwap(onAt(b, 2152, 56)); // "Best[2152] of all, look far out in the tail[2263]"
    const tTailSpot = onAt(b, 2249, 52); // Spotlight on tiny flat tail slice in 3D
    const tTailLift = onAt(b, 2815, 175); // "f_X(x)[2815] lifts[2878] dramatically into tall razor-sharp spike[3062]"
    const tMultBadge = onAt(b, 2850, 48); // Scaling factor badge
    const tQuoteAnchor = onAt(b, 3337, 56); // "this single picture of slicing and renormalizing[3403]" -> ends 3393 <= 3648

    // Top Hero Equation
    if (tHeroFormula > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}}{\\textcolor{${P.green}}{f_X(x)}}`,
        960,
        96,
        50,
        'formula',
        {a: clamp(tHeroFormula * 1.4), write: tHeroFormula, glow: 12},
      );
    }
    if (tUnitRule > 0.005) {
      g.tex(
        `\\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)}\\,dy \\;=\\; \\textcolor{${P.green}}{1}`,
        960,
        192,
        28,
        'formula',
        {a: clamp(tUnitRule * 1.5), write: tUnitRule, glow: 8},
      );
    }

    // ---- LEFT STAGE: 3D Joint Hill with 5 Parallel Slices (Tail Slice Rockets to Tall Spike!) ----
    const cam = makeCam3D({
      cx: 535,
      cy: 615,
      scale: 840,
      dist: 9.0,
      yaw: -0.66,
      pitch: 0.42,
      target: [0.15, 0, 0.72],
    });

    drawGrid3D(g, cam, {
      xRange: [-2.2, 2.3],
      yRange: [-2.2, 2.2],
      z: 0,
      stepX: 0.75,
      stepY: 0.733,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.24,
      borderAlpha: intro * 0.56,
      st: 0.9,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.2, 2.3],
      yRange: [-2.2, 2.2],
      zRange: [0, 2.2],
      a: intro * 0.82,
      ticks: 4,
      main: true,
    });
    drawAxisLabels3D(g, cam, intro, {
      xPos: [2.58, -2.2, 0],
      yPos: [-2.2, 2.52, 0],
      zPos: [-2.2, -2.2, 2.38],
      zLatex: `\\textcolor{${P.gold}}{f_{Y|X}}`,
    });

    // Translucent ghost of original 3D joint surface so the slices stand out vividly
    const zScaleRaw = 1.68;
    const zScaleCond = 1.68;
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => jointCorrelated(u, v) * zScaleRaw,
        uRange: [-2.15, 2.2],
        vRange: [-2.15, 2.15],
        opts: {
          nu: 16,
          nv: 16,
          color: P.blue,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.45,
          a: intro * mix(0.32, 0.14, ease(tFamilyNorm)),
          shadeStrength: 0.4,
          yMaxScreen: 855,
        },
      },
    ]);

    // 5 parallel slices across the mountain (ordered back-to-front for clean 3D painter depth!)
    const sliceXs = [-1.25, -0.45, 0.20, 1.05, 2.05];
    const famU = ease(tFamilyNorm);
    const tailU = ease(tTailLift);

    sliceXs.forEach((xs, idx) => {
      const isTail = idx === sliceXs.length - 1;
      const uLift = isTail ? tailU : famU;
      const rawFn = (y: number) => jointCorrelated(xs, y) * zScaleRaw;
      const condFn = (y: number) => conditionalCorrelatedYGivenX(xs, y) * zScaleCond;
      const curZ = (y: number) => mix(rawFn(y), condFn(y), uLift);

      // Crossfade color smoothly from cyan -> green/gold as each slice achieves Area = 1
      const [aRaw, aUnit] = crossfade(isTail ? tTailLift : tFamilyNorm);
      if (aRaw > 0.01) {
        drawSliceRibbon3D(g, cam, xs, [-2.15, 2.15], curZ, {
          fillColor: isTail ? P.coral : P.cyan,
          crestColor: isTail ? P.coral : P.lightCyan,
          fillAlpha: isTail ? 0.45 : 0.26,
          a: intro * aRaw,
          crestSt: isTail ? 3.8 : 3.0,
          glow: isTail ? 12 : 8,
          yMaxScreen: 855,
        });
      }
      if (aUnit > 0.01) {
        drawSliceRibbon3D(g, cam, xs, [-2.15, 2.15], curZ, {
          fillColor: isTail ? P.gold : P.green,
          fill2: isTail ? P.orange : P.cyan,
          crestColor: isTail ? P.gold : P.green,
          fillAlpha: isTail ? 0.40 : 0.28,
          a: intro * aUnit,
          crestSt: isTail ? 4.6 : 3.4,
          glow: isTail ? 16 : 10,
          yMaxScreen: 855,
        });
      }
    });

    // Spotlight pointer onto the whisper-thin far-tail slice in 3D before & during its surge
    if (tTailSpot > 0.005) {
      const tailPeakY = 1.35;
      const tailPeakZ = mix(
        jointCorrelated(2.05, tailPeakY) * zScaleRaw,
        conditionalCorrelatedYGivenX(2.05, tailPeakY) * zScaleCond,
        tailU,
      );
      const pTail = cam.project([2.05, tailPeakY, tailPeakZ + 0.04]);
      if (pTail.visible) {
        const px = clampScreenX(pTail.x);
        const py = clampScreenY(pTail.y);
        drawRing(g, px, py, mix(24, 16, tailU), P.gold, {st: 2.6, a: tTailSpot * 0.92, glow: 12});
        drawGlowDot(g, px, py, 6.0, P.gold, {a: tTailSpot, glow: 14});
      }
      const pTailBase = cam.project([2.05, -2.35, 0]);
      if (pTailBase.visible) {
        safeText(g, 'Far Tail', clampScreenX(pTailBase.x) + 46, clampScreenY(pTailBase.y) + 14, 22, 'anchor', {
          color: P.gold,
          a: tTailSpot * 0.94,
          weight: 700,
        });
      }
    }

    // ---- RIGHT STAGE: Live 2D Vertical Scaling & Area-Lock Theater ----
    const axR = createAxes2D({
      x0: 1170,
      x1: 1835,
      y0: 740,
      y1: 310,
      xRange: [-2.2, 2.4],
      yRange: [0, 1.38],
    });
    drawAxes2D(g, axR, {a: intro * 0.86, gridAlpha: 0});
    g.tex(`\\textcolor{${P.green}}{y}`, axR.x1 + 22, axR.y0, 24, 'formula', {a: intro * 0.9});

    // Phase R1 (f = 0..2180): Central Slice x = 0.20 scaling vertically by 1/f_X(0.20)
    if (pane1Out > 0.005) {
      const aR1 = intro * pane1Out;
      const xCent = 0.20;
      const fXCent = marginalCorrelatedX(xCent); // ~0.44
      const u1 = ease(tScaleCenter);
      const rawCent = (y: number) => jointCorrelated(xCent, y);
      const curCent = (y: number) => mix(rawCent(y), conditionalCorrelatedYGivenX(xCent, y), u1);
      const [aRaw1, aGold1] = crossfade(tScaleCenter);

      // Dashed ghost of original raw slice
      drawCurve2D(g, axR, rawCent, {color: P.cyan, st: 2.2, a: aR1 * 0.55, dashed: true});

      if (aRaw1 > 0.01) {
        drawAreaUnder(g, axR, curCent, -2.15, 2.35, P.cyan, {fillAlpha: 0.28, a: aR1 * aRaw1});
        drawCurve2D(g, axR, curCent, {color: P.cyan, st: 3.6, a: aR1 * aRaw1, glow: 10});
      }
      if (aGold1 > 0.01) {
        drawAreaUnder(g, axR, curCent, -2.15, 2.35, P.gold, {fill2: P.green, fillAlpha: 0.28, a: aR1 * aGold1});
        drawCurve2D(g, axR, curCent, {color: P.gold, st: 4.0, a: aR1 * aGold1, glow: 14});
      }

      // Vertical stretch arrows at peaks during inflation
      if (tScaleCenter > 0.05) {
        [-0.54, 0.70].forEach(yp => {
          const sx = axR.px(yp);
          const yFrom = axR.py(rawCent(yp));
          const yTo = axR.py(curCent(yp));
          if (yFrom - yTo > 12) {
            g.line([sx, yFrom - 4, sx, yTo + 6], P.gold, 2.6, aR1 * tScaleCenter * 0.9, true, false, false, 10);
          }
        });
      }

      safeText(g, 'Center Slice', 1320, 322, 24, 'anchor', {color: P.cyan, a: aR1, weight: 700});
      const liveArea1 = mix(fXCent, 1.0, u1).toFixed(2);
      g.tex(
        `\\text{Area} = \\textcolor{${P.gold}}{${liveArea1}}`,
        1690,
        322,
        28,
        'formula',
        {a: aR1, glow: 8},
      );
      if (tDivNote > 0.005) {
        g.tex(
          `\\div\\, \\textcolor{${P.green}}{f_X(x)} \\approx \\times ${(1 / fXCent).toFixed(1)}`,
          1502,
          266,
          26,
          'formula',
          {a: aR1 * clamp(tDivNote * 1.5), glow: 8},
        );
      }
    }

    // Phase R2 (f = 2180..3648): Dramatic Far-Tail Whisper-Thin Ripple -> Razor-Sharp Golden Spire!
    if (pane2In > 0.005) {
      const aR2 = pane2In;
      const xTail = 2.05;
      const fXTail = marginalCorrelatedX(xTail); // ~0.031
      const rawTail = (y: number) => jointCorrelated(xTail, y);
      const condTail = (y: number) => conditionalCorrelatedYGivenX(xTail, y);
      const curTail = (y: number) => mix(rawTail(y), condTail(y), tailU);
      const [aCor2, aGold2] = crossfade(tTailLift);

      // Ghost of original whisper-thin raw tail ripple along bottom
      drawCurve2D(g, axR, rawTail, {color: P.coral, st: 2.2, a: aR2 * 0.72, dashed: true});

      if (aCor2 > 0.01) {
        drawAreaUnder(g, axR, curTail, -2.15, 2.35, P.coral, {fillAlpha: 0.42, a: aR2 * aCor2});
        drawCurve2D(g, axR, curTail, {color: P.coral, st: 3.6, a: aR2 * aCor2, glow: 12});
      }
      if (aGold2 > 0.01) {
        drawAreaUnder(g, axR, curTail, -2.15, 2.35, P.gold, {fill2: P.orange, fillAlpha: 0.34, a: aR2 * aGold2});
        drawCurve2D(g, axR, curTail, {color: P.gold, st: 4.4, a: aR2 * aGold2, glow: 16});
      }

      // Dramatic upward golden inflation arrows flanking the spiking peak at y = 1.35
      if (tTailLift > 0.04) {
        const yBotA = axR.py(rawTail(1.35)) - 10;
        const yTopA = axR.py(curTail(1.35)) + 16;
        if (yBotA - yTopA > 18) {
          g.line([axR.px(0.68), yBotA, axR.px(0.68), yTopA], P.gold, 2.8, aR2 * tTailLift * 0.88, true, false, false, 10);
          g.line([axR.px(1.98), yBotA, axR.px(1.98), yTopA], P.gold, 2.8, aR2 * tTailLift * 0.88, true, false, false, 10);
        }
      }

      const [lblRipOut, lblSpkIn] = phaseSwap(onAt(b, 2850, 56));
      if (lblRipOut > 0.005) {
        safeText(g, 'Raw Tail Ripple', 1330, 322, 24, 'anchor', {color: P.coral, a: aR2 * lblRipOut, weight: 700});
      }
      if (lblSpkIn > 0.005) {
        safeText(g, 'Far-Tail Spike', 1320, 322, 24, 'anchor', {color: P.gold, a: aR2 * lblSpkIn, weight: 700});
      }
      const liveArea2 = mix(fXTail, 1.0, tailU).toFixed(2);
      g.tex(
        `\\text{Area} = \\textcolor{${P.gold}}{${liveArea2}}`,
        1690,
        322,
        28,
        'formula',
        {a: aR2, glow: 10},
      );

      if (tMultBadge > 0.005) {
        g.tex(
          `\\div\\, \\textcolor{${P.green}}{f_X(x)} \\approx \\textcolor{${P.gold}}{\\times ${Math.round(1 / fXTail)}}`,
          1390,
          440,
          30,
          'formula',
          {a: aR2 * clamp(tMultBadge * 1.5), glow: 10},
        );
      }
    }

    // Closing signature anchor
    if (tQuoteAnchor > 0.005) {
      safeText(g, 'Slice, Then Renormalize to Area 1', 1502, 818, 25, 'anchor', {
        color: P.gold,
        a: tQuoteAnchor * 0.96,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s32: Conditioning a Single Density on an Event A (frames=4157, max<=4046)
  // =========================================================================
  s32_conditional_pdf_given_event: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 378, 46); // "conditioning[378] a single continuous variable X on event A[584]"
    const tPosA = onAt(b, 760, 46); // "P[760] of A exceeds zero[820]"
    const tNoParadox = onAt(b, 887, 44); // "no zero over zero subtlety[956]"
    const tCurve = onAt(b, 1104, 62); // "Begin[1104] with unconditional density curve f_X(x)[1289]"
    const tFullArea = onAt(b, 1331, 52); // "enclosing[1331] total area one[1390]"
    const tEventA = onAt(b, 1584, 54); // "event[1584] A has occurred[1626]"
    const tBraceA = onAt(b, 1783, 44); // "interval[1808] or subset A[1873]"
    const tContract = onAt(b, 1988, 56); // "universe[1988] contracts onto A alone[2093]"
    const tZeroOut = onAt(b, 2390, 125); // "conditional density drops flat to zero outside A[2550]"
    const tZeroTags = onAt(b, 2483, 44); // "zero[2497] outside A[2550]"
    const tRelPins = onAt(b, 2749, 48); // "relative[2749] likelihoods stay unchanged[2822]"
    const tAreaPA = onAt(b, 3185, 52); // "holds[3185] area P of A[3254]"
    const tLift = onAt(b, 3361, 168); // "divide[3361] by P(A) ... lifts total area right back to one[3572]"
    const tPiecewise = onAt(b, 3631, 96); // "f_{X|A}(x)[3631] equals f_X(x)/P(A) inside A and zero otherwise[4020]"
    const tCallout = onAt(b, 3776, 56); // "equals[3739] f_X(x) over P(A)[3900]"
    const tUnitVerify = onAt(b, 3931, 54); // "inside A ... zero otherwise" -> ends 3985 <= 4046

    // Event interval A = [2.20, 4.45] with exact analytical probability P(A)
    const aLo = 2.20;
    const aHi = 4.45;
    const pA = integrate1D(pdfXBase, aLo, aHi, 120); // ~0.51
    const invPA = 1 / pA; // ~1.96

    const collapseU = ease(tZeroOut);
    const liftU = ease(tLift);
    const scaleInside = mix(1.0, invPA, liftU);

    // Top anchor
    if (tTitle > 0.005) {
      safeText(g, 'Conditioning on an Event A', 960, 76, 32, 'anchor', {
        color: P.green,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // ---- LEFT/CENTER GRAND 2D DENSITY STAGE ----
    const ax = createAxes2D({
      x0: 122,
      x1: 1110,
      y0: 710,
      y1: 210,
      xRange: [0, 6],
      yRange: [0, 0.90],
    });

    const aAx = Math.max(intro * 0.45, tCurve);
    drawAxes2D(g, ax, {a: aAx * 0.88, gridAlpha: 0});
    g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 28, ax.y0, 26, 'formula', {a: aAx * 0.92});

    if (tCurve > 0.005) {
      const [aCyanOut, aGrnIn] = crossfade(tContract);
      const [aGrnInside, aGoldInside] = crossfade(tLift);

      // Quiet dashed ghost of original unconditional f_X(x) once tails start collapsing
      if (tZeroOut > 0.01) {
        drawCurve2D(g, ax, pdfXBase, {
          color: P.cyan,
          st: 2.0,
          a: tZeroOut * 0.36,
          dashed: true,
        });
      }

      // OUTSIDE A: Left tail [0.1, aLo] and Right tail [aHi, 5.9] collapsing smoothly flat to 0!
      const tailFactor = 1 - collapseU;
      const tailFn = (x: number) => pdfXBase(x) * tailFactor;
      const aTailStroke = tCurve * mix(1.0, 0.32, collapseU);

      if (tailFactor > 0.01) {
        drawAreaUnder(g, ax, tailFn, 0.10, aLo, P.cyan, {
          fillAlpha: 0.20 * ease(tFullArea) * tailFactor,
          a: tCurve * aCyanOut,
          steps: 44,
        });
        drawAreaUnder(g, ax, tailFn, aHi, 5.90, P.cyan, {
          fillAlpha: 0.20 * ease(tFullArea) * tailFactor,
          a: tCurve * aCyanOut,
          steps: 44,
        });
      }
      drawCurve2D(g, ax, tailFn, {
        color: P.cyan,
        st: 3.6,
        a: aTailStroke * (1 - collapseU * 0.85),
        t: clamp(tCurve * 1.25),
        xMin: 0.10,
        xMax: aLo,
        glow: 10 * tailFactor,
      });
      drawCurve2D(g, ax, tailFn, {
        color: P.cyan,
        st: 3.6,
        a: aTailStroke * (1 - collapseU * 0.85),
        t: clamp(tCurve * 1.25),
        xMin: aHi,
        xMax: 5.90,
        glow: 10 * tailFactor,
      });

      // Flat zeroed-out coral rays along axis outside A
      if (tZeroOut > 0.15) {
        const aZeroRay = ease((tZeroOut - 0.15) / 0.55);
        g.line([ax.px(0.10), ax.y0, ax.px(aLo), ax.y0], P.coral, 3.8, aZeroRay * 0.90, false, true, false, 8);
        g.line([ax.px(aHi), ax.y0, ax.px(5.90), ax.y0], P.coral, 3.8, aZeroRay * 0.90, false, true, false, 8);
      }

      if (tZeroTags > 0.005) {
        g.tex(`\\textcolor{${P.coral}}{0}`, ax.px(1.10), ax.y0 - 30, 28, 'formula', {a: tZeroTags, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{0}`, ax.px(5.20), ax.y0 - 30, 28, 'formula', {a: tZeroTags, glow: 8});
      }

      // INSIDE A: Surviving piece [aLo, aHi] smoothly crossfading cyan -> emerald -> gold & lifting by 1/P(A)!
      const insideFn = (x: number) => pdfXBase(x) * scaleInside;
      const insideFillBase = 0.24 * ease(Math.max(tFullArea, tEventA));

      if (aCyanOut > 0.01) {
        drawAreaUnder(g, ax, insideFn, aLo, aHi, P.cyan, {
          fillAlpha: insideFillBase,
          a: tCurve * aCyanOut,
          steps: 56,
        });
        drawCurve2D(g, ax, insideFn, {
          color: P.cyan,
          st: 3.8,
          a: tCurve * aCyanOut,
          t: clamp(tCurve * 1.25),
          xMin: aLo,
          xMax: aHi,
          glow: 10,
        });
      }

      if (aGrnIn > 0.01) {
        if (aGrnInside > 0.01) {
          drawAreaUnder(g, ax, insideFn, aLo, aHi, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.34,
            a: tCurve * aGrnIn * aGrnInside,
            steps: 56,
          });
          drawCurve2D(g, ax, insideFn, {
            color: P.green,
            st: 4.0,
            a: tCurve * aGrnIn * aGrnInside,
            xMin: aLo,
            xMax: aHi,
            glow: 12,
          });
        }
        if (aGoldInside > 0.01) {
          drawAreaUnder(g, ax, insideFn, aLo, aHi, P.gold, {
            fill2: P.green,
            fillAlpha: 0.32,
            a: tCurve * aGrnIn * aGoldInside,
            steps: 56,
          });
          drawCurve2D(g, ax, insideFn, {
            color: P.gold,
            st: 4.4,
            a: tCurve * aGrnIn * aGoldInside,
            xMin: aLo,
            xMax: aHi,
            glow: 14,
          });
        }
      }

      // Vertical boundary jump walls at endpoints of A
      if (tEventA > 0.005) {
        const sxLo = ax.px(aLo);
        const sxHi = ax.px(aHi);
        const syLo = ax.py(insideFn(aLo));
        const syHi = ax.py(insideFn(aHi));
        g.line([sxLo, ax.y0, sxLo, syLo], P.green, 2.6, tEventA * aGrnInside * 0.9, false, false, true, 8);
        g.line([sxHi, ax.y0, sxHi, syHi], P.green, 2.6, tEventA * aGrnInside * 0.9, false, false, true, 8);
        g.line([sxLo, ax.y0, sxLo, syLo], P.gold, 3.0, tEventA * aGoldInside * 0.94, false, true, true, 10);
        g.line([sxHi, ax.y0, sxHi, syHi], P.gold, 3.0, tEventA * aGoldInside * 0.94, false, true, true, 10);
        // Highlighted emerald interval A on x-axis
        g.line([sxLo, ax.y0, sxHi, ax.y0], P.green, 5.0, tEventA * 0.96, false, true, false, 12);

        if (tBraceA > 0.005) {
          drawBrace(g, sxLo, sxHi, ax.y0 + 16, {
            dir: 'down',
            depth: 22,
            color: P.green,
            a: tBraceA,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.green}}{A}`, (sxLo + sxHi) * 0.5, ax.y0 + 68, 34, 'formula', {
            a: tBraceA,
            glow: 10,
          });
        }
      }

      // Relative-likelihood preservation pins inside A (before lift starts)
      if (tRelPins > 0.005) {
        const pinFade = offAt(b, 3360, 40);
        if (pinFade > 0.01) {
          const xa = 2.68;
          const xb = 3.98;
          const sxa = ax.px(xa);
          const sxb = ax.px(xb);
          g.line([sxa, ax.y0, sxa, ax.py(insideFn(xa))], P.white, 2.2, tRelPins * pinFade * 0.78, false, false, true);
          g.line([sxb, ax.y0, sxb, ax.py(insideFn(xb))], P.white, 2.2, tRelPins * pinFade * 0.78, false, false, true);
          drawGlowDot(g, sxa, ax.py(insideFn(xa)), 6.5, P.gold, {a: tRelPins * pinFade, glow: 12});
          drawGlowDot(g, sxb, ax.py(insideFn(xb)), 6.5, P.gold, {a: tRelPins * pinFade, glow: 12});
        }
      }

      // Upward golden lift arrows during division by P(A)
      if (tLift > 0.04) {
        [2.65, 3.35, 4.02].forEach(xp => {
          const sx = ax.px(xp);
          const yFrom = ax.py(pdfXBase(xp));
          const yTo = ax.py(insideFn(xp));
          if (yFrom - yTo > 16) {
            g.line([sx, yFrom - 5, sx, yTo + 8], P.gold, 2.6, tLift * 0.90, true, false, false, 10);
          }
        });
      }

      // Curve top-left legend (smooth swap f_X(x) -> f_{X|A}(x) when lifted)
      const [lblBaseOut, lblCondIn] = phaseSwap(tLift);
      if (lblBaseOut > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 255, 252, 34, 'formula', {
          a: tCurve * lblBaseOut,
          glow: 8,
        });
      }
      if (lblCondIn > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{f_{X|A}(x)}`, 270, 252, 36, 'formula', {
          a: lblCondIn,
          glow: 12,
        });
      }

      // Live Area readout cleanly above center-left of graph (fades Total Area = 1 out BEFORE tails drop to 0!)
      const aFullFade = offAt(b, 2340, 48);
      if (tFullArea > 0.005 && aFullFade > 0.005) {
        g.tex(`\\text{Total Area} = \\textcolor{${P.cyan}}{1}`, 620, 252, 30, 'formula', {
          a: tFullArea * aFullFade,
          glow: 8,
        });
      }
      if (tAreaPA > 0.005) {
        const curArea = mix(pA, 1.0, liftU).toFixed(2);
        g.tex(`\\text{Area on } A = \\textcolor{${P.gold}}{${curArea}}`, 650, 252, 30, 'formula', {
          a: tAreaPA,
          glow: 10,
        });
      }
    }

    // ---- RIGHT EQUATION STAGE (x = 1200..1855) ----
    if (tPosA > 0.005) {
      g.tex(`\\textcolor{${P.green}}{P(A) > 0}`, 1510, 200, 38, 'formula', {
        a: clamp(tPosA * 1.5),
        write: tPosA,
        glow: 10,
      });
    }
    if (tNoParadox > 0.005) {
      safeText(g, 'No 0 / 0 Subtlety', 1510, 272, 24, 'anchor', {
        color: P.gloss,
        a: tNoParadox * 0.92,
        weight: 700,
      });
    }

    if (tAreaPA > 0.005) {
      g.tex(
        `\\int_A \\textcolor{${P.cyan}}{f_X(x)}\\,dx \\;=\\; \\textcolor{${P.green}}{P(A)} \\approx ${pA.toFixed(2)}`,
        1510,
        368,
        32,
        'formula',
        {a: clamp(tAreaPA * 1.4), write: tAreaPA, glow: 8},
      );
    }

    if (tPiecewise > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X|A}(x)} \\;=\\; \\begin{cases} \\frac{\\textcolor{${P.cyan}}{f_X(x)}}{\\textcolor{${P.green}}{P(A)}}, & x \\in A \\\\[4pt] \\textcolor{${P.coral}}{0}, & x \\notin A \\end{cases}`,
        1510,
        566,
        38,
        'formula',
        {a: clamp(tPiecewise * 1.4), write: tPiecewise, glow: 12},
      );
    }

    if (tCallout > 0.005) {
      drawCalloutArc(g, [ax.px(4.15), ax.py(pdfXBase(4.15) * invPA) + 6], [1225, 530], {
        bend: -0.22,
        color: P.gold,
        st: 2.6,
        a: tCallout * 0.86,
        t: tCallout,
        arrow: true,
        glow: 10,
      });
    }

    if (tUnitVerify > 0.005) {
      g.tex(
        `\\int_A \\textcolor{${P.gold}}{f_{X|A}(x)}\\,dx \\;=\\; \\textcolor{${P.green}}{1}`,
        1510,
        758,
        32,
        'formula',
        {a: clamp(tUnitVerify * 1.5), write: tUnitVerify, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
