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
  drawSignalWave,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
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
// Exact Mathematical Models & Pure-Geometry Helpers (Zero g.rect(), Zero Box Slop)
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact cubic-derived density f_Y(y) = 1 / (6 * y^(2/3)) on (0, 8] for X ~ Uniform[0, 2]. */
function cubicSpikePdf(y: number): number {
  if (y <= 0.015 || y > 8) return 0;
  return 1 / (6 * Math.pow(y, 2 / 3));
}

// Exact Conjugate Gaussian-Gaussian Model for s02, s07, s08:
//   X ~ N(0, 1.0^2),  Y | X=x ~ N(x, 0.75^2)
//   => Y ~ N(0, 1.25^2),  X | Y=y ~ N(0.64 * y, 0.60^2)
const BAYES_SIG_X = 1.0;
const BAYES_SIG_W = 0.75;
const BAYES_SIG_Y = Math.hypot(BAYES_SIG_X, BAYES_SIG_W); // exact 1.25
const BAYES_Y0 = 0.55;
const BAYES_FY0 = normalPdf(BAYES_Y0, 0, BAYES_SIG_Y); // exact 0.28969...
const BAYES_MU_POST = (BAYES_SIG_X * BAYES_SIG_X * BAYES_Y0) / (BAYES_SIG_Y * BAYES_SIG_Y); // exact 0.352
const BAYES_SIG_POST = (BAYES_SIG_X * BAYES_SIG_W) / BAYES_SIG_Y; // exact 0.60

function bayesJoint2D(x: number, y: number): number {
  return normalPdf(x, 0, BAYES_SIG_X) * normalPdf(y, x, BAYES_SIG_W);
}

function bayesUnnormSlice(x: number, yObs = BAYES_Y0): number {
  return bayesJoint2D(x, yObs);
}

function bayesPosterior(x: number, yObs = BAYES_Y0): number {
  const muP = (BAYES_SIG_X * BAYES_SIG_X * yObs) / (BAYES_SIG_Y * BAYES_SIG_Y);
  return normalPdf(x, muP, BAYES_SIG_POST);
}

// Exact Resistor Current Model for s06:
//   X ~ N(3.0, 0.85^2),  W ~ N(0, 0.65^2),  Y = X + W,  observed y = 4.2 mA
//   => mu_post = 3.7573 mA,  sig_post = 0.5162 mA
const RES_MU_X = 3.0;
const RES_SIG_X = 0.85;
const RES_SIG_W = 0.65;
const RES_Y_OBS = 4.2;
const RES_VAR_X = RES_SIG_X * RES_SIG_X;
const RES_VAR_W = RES_SIG_W * RES_SIG_W;
const RES_VAR_POST = (RES_VAR_X * RES_VAR_W) / (RES_VAR_X + RES_VAR_W);
const RES_SIG_POST = Math.sqrt(RES_VAR_POST);
const RES_MU_POST = RES_VAR_POST * (RES_MU_X / RES_VAR_X + RES_Y_OBS / RES_VAR_W);

/** Smooth closed ellipse polygon points. */
function ellipsePts(cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = Math.PI * 2, segs = 56): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Filled polygon area beneath fn(x) over [xFrom, xTo] relative to baseline yRef. */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    yRef = ax.yRange[0],
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.4,
    glow = 8,
    fill2,
  }: {
    yRef?: number;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(yRef);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(ax.y0 + 4, ax.py(fn(xv))));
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

/** Smoothly draws a calligraphic resistor zigzag along y = cy from x0 to x1 (zero g.rect()!). */
function drawResistorZigzag(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  {
    peaks = 6,
    amp = 30,
    color = P.cyan as string,
    st = 3.8,
    a = 1,
    glow = 12,
  } = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [[x0, cy]];
  const step = (x1 - x0) / (peaks * 2);
  for (let i = 0; i < peaks; i++) {
    const xPeak = x0 + (i * 2 + 0.5) * step;
    const xVal = x0 + (i * 2 + 1.5) * step;
    pts.push([xPeak, cy - amp]);
    pts.push([xVal, cy + amp]);
  }
  pts.push([x1, cy]);
  g.path(pts, color, st, a, true, false, glow);
}

/** Minimal geometric airplane silhouette drawn strictly via polygons (zero g.rect()!). */
function drawAirplaneGlyph(
  g: Stage,
  cx: number,
  cy: number,
  scale: number,
  color: string,
  a: number,
): void {
  if (a <= 0.008) return;
  const s = scale;
  // Sleek swept-wing aircraft pointing upper-right
  const fuselage: Point[] = [
    [cx + 22 * s, cy - 10 * s],
    [cx + 6 * s, cy - 2 * s],
    [cx + 8 * s, cy + 16 * s],
    [cx + 1 * s, cy + 19 * s],
    [cx - 4 * s, cy + 2 * s],
    [cx - 18 * s, cy + 8 * s],
    [cx - 19 * s, cy + 15 * s],
    [cx - 24 * s, cy + 16 * s],
    [cx - 23 * s, cy + 6 * s],
    [cx - 29 * s, cy + 2 * s],
    [cx - 25 * s, cy - 2 * s],
    [cx - 19 * s, cy + 1 * s],
    [cx - 8 * s, cy - 6 * s],
    [cx - 16 * s, cy - 20 * s],
    [cx - 9 * s, cy - 22 * s],
    [cx + 4 * s, cy - 9 * s],
  ];
  g.poly(fuselage, {fill: color, fillAlpha: 0.72, line: P.white, st: 1.5, a, glow: 10, main: true});
}

/** Bespoke semicircular analog ammeter dial with radial ticks and pivoting needle (zero g.rect()!). */
function drawAnalogAmmeter(
  g: Stage,
  cx: number,
  cy: number,
  radius: number,
  needleVal: number,
  {
    vMin = 0,
    vMax = 6,
    a = 1,
    locked = 0,
  }: {
    vMin?: number;
    vMax?: number;
    a?: number;
    locked?: number;
  } = {},
): void {
  if (a <= 0.008) return;
  const startAng = Math.PI * 1.12;
  const endAng = Math.PI * 1.88;
  // Translucent dial face sector
  const arcPts = ellipsePts(cx, cy, radius, radius, startAng, endAng, 48);
  const facePts: Point[] = [[cx, cy], ...arcPts];
  g.poly(facePts, {fill: P.cyan, fillAlpha: 0.07, a, st: 0, main: false});
  g.path(arcPts, P.gloss, 2.8, a * 0.9, true, false, 6);
  g.path(ellipsePts(cx, cy, radius * 0.84, radius * 0.84, startAng, endAng, 36), P.axis, 1.2, a * 0.45);

  // Radial scale ticks for 0..6 mA
  for (let v = vMin; v <= vMax; v++) {
    const u = (v - vMin) / (vMax - vMin);
    const ang = mix(startAng, endAng, u);
    const rIn = radius * 0.84;
    const rOut = radius * 0.99;
    g.line(
      [cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn, cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut],
      P.white,
      2.2,
      a * 0.85,
    );
    const rLbl = radius * 1.15;
    safeText(g, String(v), cx + Math.cos(ang) * rLbl, cy + Math.sin(ang) * rLbl, 20, 'number', {
      color: P.gloss,
      a: a * 0.88,
    });
  }

  // Smooth pivoting golden needle
  const frac = clamp((needleVal - vMin) / (vMax - vMin));
  const nAng = mix(startAng, endAng, frac);
  const nx = cx + Math.cos(nAng) * (radius * 0.82);
  const ny = cy + Math.sin(nAng) * (radius * 0.82);
  const nCol = P.gold;
  g.line([cx, cy, nx, ny], nCol, mix(3.2, 4.2, locked), a * 0.98, true, true, false, mix(8, 14, locked));
  drawGlowDot(g, cx, cy, 8, P.gold, {a, glow: 10});
  if (locked > 0.02) {
    drawRing(g, nx, ny, 12 * locked, P.gold, {st: 2.2, a: a * locked, glow: 10});
  }
}

/** Cumulative standard normal helper (Abramowitz & Stegun 7.1.26) for live area integral readout in s08. */
function erfApprox(x: number): number {
  const s = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return s * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(x: number, mu = 0, sigma = 1): number {
  return 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
}

// ---------------------------------------------------------------------------
// Act 1 Scenes: s01_l10_opening_agenda .. s08_normalizing_denominator_integral
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // -------------------------------------------------------------------------
  // s01: Two Pillars of Lecture Ten (3609f, speech=3570, maxAnimFinish<=3555)
  // -------------------------------------------------------------------------
  s01_l10_opening_agenda: (g, b) => {
    const intro = b.intro(0.5);
    const tBridge = onAt(b, 305, 84); // "bridges[305] Chapter Three into Chapter Four"
    const tPillar1 = onAt(b, 553, 90); // "statistical[553] inference[593] ... continuous and mixed Bayes' rule"
    const tMixed = onAt(b, 716, 72); // "mixed[716] Bayes' rule"
    const tCore = onAt(b, 1073, 108); // "joint[1073] and conditional[1115] densities unlock its full conceptual core"
    const tPillar2 = onAt(b, 1463, 90); // "launch[1463] into a vital new topic derived[1589] distributions"
    const tFxGx = onAt(b, 1741, 90); // "distribution[1741] of X[1763] and a function g[1830] of X"
    const tDeriveY = onAt(b, 1957, 90); // "derive[1957] the exact probability density[2051] of capital Y"
    const tSpike = onAt(b, 2308, 108); // "nonlinear[2308] maps bend uniform inputs into towering spikes[2510]"
    const tSwapLinear = onAt(b, 2587, 72); // "how linear[2604] maps prove ... normal[2785] bell stays strictly normal"
    const tNormalShift = onAt(b, 2713, 110); // "affine[2713] shift of a normal bell stays strictly normal[2891]"
    const tWorkhorse = onAt(b, 3040, 84); // "mechanical[3040] skill ... workhorse[3180]"
    const tSections = onAt(b, 3421, 90); // "Section Three Point Six[3472] and Section Four Point One[3552]" (finishes 3511 <= 3555)

    const [spikeOut, normIn] = phaseSwap(tSwapLinear);

    // ---- Top Minimal Title ----
    safeText(g, 'MIT 6.041  ·  Lecture 10', 960, 62, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    safeText(g, "Continuous Bayes' Rule  &  Derived Distributions", 960, 106, 36, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // Delicate vertical divider + Chapter 3 -> Chapter 4 luminous arch
    if (tBridge > 0.005) {
      const aBr = ease(tBridge);
      g.line([960, 198, 960, 840], P.axis, 1.5, aBr * 0.45, false, false, true);
      drawCalloutArc(g, [820, 182], [1100, 182], {
        bend: -0.14,
        color: P.gold,
        st: 2.2,
        a: aBr * 0.72,
        t: aBr,
        arrow: true,
        glow: 8,
      });
      safeText(g, 'Ch. 3', 775, 182, 21, 'gloss', {color: P.gold, a: aBr * 0.85, weight: 700});
      safeText(g, 'Ch. 4', 1145, 182, 21, 'gloss', {color: P.cyan, a: aBr * 0.85, weight: 700});
    }

    // ---- LEFT PILLAR (x in [105..875]): §3.6 Statistical Inference ----
    if (tPillar1 > 0.005) {
      const aL = ease(tPillar1);
      // Hero emblem
      g.tex(`\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}`, 490, 240, 42, 'formula', {
        a: clamp(tPillar1 * 1.4),
        write: tPillar1,
        glow: 10,
      });

      const axL = createAxes2D({
        x0: 148,
        x1: 832,
        y0: 662,
        y1: 356,
        xRange: [-2.8, 3.0],
        yRange: [0, 0.76],
      });
      drawAxes2D(g, axL, {a: aL * 0.86, xTicks: [], yTicks: [], gridAlpha: 0.08});
      g.tex(`x`, axL.x1 + 26, axL.y0, 24, 'formula', {color: P.cyan, a: aL * 0.9});

      // Prior cyan curve f_X(x)
      const priorFn = (x: number) => normalPdf(x, 0, BAYES_SIG_X);
      const priorDim = mix(1.0, 0.46, ease(tCore));
      drawAreaUnder(g, axL, priorFn, -2.6, 2.8, P.cyan, {fillAlpha: 0.18 * priorDim, a: aL, steps: 72});
      drawCurve2D(g, axL, priorFn, {
        color: P.cyan,
        st: 3.4,
        a: aL * priorDim,
        t: clamp(tPillar1 * 1.25),
        glow: 8,
      });

      // Subtle mixed discrete ghost stems on "mixed Bayes' rule"
      if (tMixed > 0.005) {
        const aMx = ease(tMixed) * mix(0.85, 0.35, ease(tCore));
        const xs = [-1.6, -0.8, 0.0, 0.8, 1.6];
        xs.forEach((xv, i) => {
          const rise = ease(clamp(tMixed * 1.4 - i * 0.09));
          const sx = axL.px(xv);
          const sy = axL.py(priorFn(xv) * 0.85 * rise);
          g.line([sx, axL.y0, sx, sy], P.lightCyan, 2.2, aMx * rise, false, false, true);
          drawGlowDot(g, sx, sy, 4.5, P.lightCyan, {a: aMx * rise, glow: 6});
        });
      }

      // Observation needle -> reverse golden inference arc -> sharpened emerald posterior!
      if (tCore > 0.005) {
        const aC = ease(tCore);
        const obsX = axL.px(1.55);
        g.line([obsX, axL.y0, obsX, axL.y1 + 22], P.gold, 2.4, aC * 0.9, false, false, true, 8);
        drawGlowDot(g, obsX, axL.y0, 6.5, P.gold, {a: aC, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{y}`, obsX, axL.y0 + 34, 24, 'formula', {a: aC, glow: 6});

        // Reverse inference wave curving from observation y back onto the updated posterior peak
        const postFn = (x: number) => bayesPosterior(x, 1.15);
        const peakX = axL.px((BAYES_SIG_X * BAYES_SIG_X * 1.15) / (BAYES_SIG_Y * BAYES_SIG_Y));
        const peakY = axL.py(postFn((BAYES_SIG_X * BAYES_SIG_X * 1.15) / (BAYES_SIG_Y * BAYES_SIG_Y)));
        drawCalloutArc(g, [obsX - 8, axL.y1 + 54], [peakX + 20, peakY + 12], {
          bend: 0.28,
          color: P.gold,
          st: 2.8,
          a: aC * 0.92,
          t: aC,
          arrow: true,
          glow: 10,
        });

        drawAreaUnder(g, axL, (x) => postFn(x) * aC, -1.8, 2.8, P.green, {
          fill2: P.gold,
          fillAlpha: 0.30,
          a: aC,
          steps: 72,
        });
        drawCurve2D(g, axL, (x) => postFn(x) * aC, {
          color: P.green,
          st: 4.0,
          a: aC,
          glow: 12,
        });
      }

      safeText(g, 'Statistical Inference', 490, 756, 28, 'anchor', {color: P.gold, a: aL, weight: 700});
    }

    // ---- RIGHT PILLAR (x in [1045..1830]): §4.1 Derived Distributions ----
    if (tPillar2 > 0.005) {
      const aR = ease(tPillar2);
      if (tFxGx > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} = \\textcolor{${P.purple}}{g}(\\textcolor{${P.cyan}}{X}) \\;\\longmapsto\\; \\textcolor{${P.cyan}}{f_Y(y)}`,
          1435,
          240,
          38,
          'formula',
          {a: clamp(tFxGx * 1.4), write: tFxGx, glow: 10},
        );
      }

      // Phase R1: Uniform[0, 2] -> cubic lens x^3 -> towering golden spike f_Y(y) = 1/(6 y^(2/3))
      if (tFxGx > 0.005 && spikeOut > 0.005) {
        const aS = ease(tFxGx) * spikeOut;

        // Input Uniform[0,2] mini-axis
        const axIn = createAxes2D({
          x0: 1052,
          x1: 1326,
          y0: 662,
          y1: 420,
          xRange: [-0.3, 2.4],
          yRange: [0, 0.72],
        });
        drawAxes2D(g, axIn, {a: aS * 0.85, xTicks: [0, 2], yTicks: [], gridAlpha: 0.06});
        drawAreaUnder(g, axIn, () => 0.5, 0, 2, P.cyan, {fillAlpha: 0.30, a: aS, steps: 24});
        g.line([axIn.px(0), axIn.py(0.5), axIn.px(2), axIn.py(0.5)], P.cyan, 3.8, aS, false, true, false, 10);
        g.line([axIn.px(0), axIn.y0, axIn.px(0), axIn.py(0.5)], P.cyan, 2.2, aS * 0.85, false, false, true);
        g.line([axIn.px(2), axIn.y0, axIn.px(2), axIn.py(0.5)], P.cyan, 2.2, aS * 0.85, false, false, true);
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 1188, 376, 26, 'formula', {a: aS, glow: 6});

        // Glowing transformation lens g(x) = x^3 framed cleanly inside the violet aperture ring
        const lensPts: Point[] = [];
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          lensPts.push([mix(1374, 1472, u), mix(568, 472, u * u * u)]);
        }
        drawRing(g, 1423, 520, 72, P.purple, {st: 1.8, a: aS * 0.46, glow: 8, segs: 48});
        g.path(lensPts, P.purple, 3.4, aS * 0.95, true, false, 10);
        g.tex(`\\textcolor{${P.purple}}{g(x)}`, 1423, 376, 26, 'formula', {a: aS, glow: 8});

        if (tDeriveY > 0.005) {
          const aD = ease(tDeriveY) * spikeOut;
          drawCalloutArc(g, [1330, 520], [1352, 520], {bend: 0, color: P.gold, st: 2.4, a: aD, t: aD, arrow: true});
          drawCalloutArc(g, [1496, 520], [1524, 520], {bend: 0, color: P.gold, st: 2.4, a: aD, t: aD, arrow: true});

          // Output derived spike axis
          const axOut = createAxes2D({
            x0: 1538,
            x1: 1834,
            y0: 662,
            y1: 356,
            xRange: [-0.4, 8.8],
            yRange: [0, 1.35],
          });
          drawAxes2D(g, axOut, {a: aD * 0.86, xTicks: [0, 8], yTicks: [], gridAlpha: 0.06});
          g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 1705, 376, 26, 'formula', {a: aD, glow: 8});

          if (tSpike > 0.005) {
            const spU = ease(tSpike);
            drawAreaUnder(g, axOut, (y) => Math.min(1.32, cubicSpikePdf(y) * spU), 0.045, 8.0, P.gold, {
              fill2: P.coral,
              fillAlpha: 0.34,
              a: aD * spU,
              steps: 96,
            });
            drawCurve2D(g, axOut, (y) => Math.min(1.32, cubicSpikePdf(y) * spU), {
              xMin: 0.045,
              xMax: 8.0,
              color: P.gold,
              st: 3.8,
              a: aD * spU,
              glow: 12,
              steps: 96,
            });
            // Crisp vertical cutoff cliff at y = 8
            g.line([axOut.px(8), axOut.y0, axOut.px(8), axOut.py(cubicSpikePdf(8) * spU)], P.coral, 2.6, aD * spU);
          }
        }
      }

      // Phase R2: Affine linear map of a Normal bell stays strictly Normal!
      if (normIn > 0.005) {
        const aN = normIn * aR;
        const shiftU = ease(tNormalShift);
        const axLin = createAxes2D({
          x0: 1068,
          x1: 1824,
          y0: 662,
          y1: 356,
          xRange: [-3.5, 6.5],
          yRange: [0, 0.50],
        });
        drawAxes2D(g, axLin, {a: aN * 0.86, xTicks: [0, 3], yTicks: [], gridAlpha: 0.08});

        // Original cyan Normal(0, 1) bell
        drawAreaUnder(g, axLin, (x) => normalPdf(x, 0, 1.0), -3.2, 3.2, P.cyan, {
          fillAlpha: 0.22 * mix(1, 0.55, shiftU),
          a: aN,
          steps: 72,
        });
        drawCurve2D(g, axLin, (x) => normalPdf(x, 0, 1.0), {
          color: P.cyan,
          st: 3.4,
          a: aN * mix(1, 0.65, shiftU),
          glow: 8,
        });

        // Smoothly morphing affine-shifted Normal(a*mu+b, a^2*sigma^2) with a=1.5, b=3.0 (exact Area=1!)
        const muNow = mix(0, 3.0, shiftU);
        const sigNow = mix(1.0, 1.5, shiftU);
        drawAreaUnder(g, axLin, (x) => normalPdf(x, muNow, sigNow), -3.2, 6.4, P.green, {
          fill2: P.gold,
          fillAlpha: 0.30 * shiftU,
          a: aN * shiftU,
          steps: 80,
        });
        drawCurve2D(g, axLin, (x) => normalPdf(x, muNow, sigNow), {
          color: P.green,
          st: 4.0,
          a: aN * shiftU,
          glow: 12,
        });

        // Translating golden arrow between peaks
        if (shiftU > 0.05) {
          const p0x = axLin.px(0);
          const p1x = axLin.px(muNow);
          drawCalloutArc(g, [p0x, axLin.py(0.41)], [Math.max(p0x + 24, p1x), axLin.py(normalPdf(muNow, muNow, sigNow)) - 14], {
            bend: -0.26,
            color: P.gold,
            st: 2.6,
            a: aN * shiftU,
            t: shiftU,
            arrow: true,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.purple}}{aX + b} \\sim \\textcolor{${P.green}}{\\mathcal{N}}`, 1595, 392, 30, 'formula', {
            a: aN * shiftU,
            glow: 8,
          });
        }
      }

      safeText(g, 'Derived PDFs', 1435, 756, 28, 'anchor', {color: P.cyan, a: aR, weight: 700});
    }

    // Subtle unifying golden cadence arc on "workhorse of probability"
    if (tWorkhorse > 0.005) {
      const aW = ease(tWorkhorse);
      drawGlowDot(g, 960, 512, 6.5, P.gold, {a: aW * 0.9, glow: 14});
      drawRing(g, 960, 512, 22 * aW, P.gold, {st: 1.8, a: aW * 0.55, glow: 8});
    }

    // Textbook Section Anchors (§3.6 and §4.1) — finishes f=3511 <= 3555
    if (tSections > 0.005) {
      const aSec = ease(tSections);
      safeText(g, '§ 3.6', 490, 818, 26, 'gloss', {color: P.gold, a: aSec, weight: 700});
      safeText(g, '§ 4.1', 1435, 818, 26, 'gloss', {color: P.cyan, a: aSec, weight: 700});
    }
  },

  // -------------------------------------------------------------------------
  // s02: Discrete-to-Continuous Dictionary Recap — HERO cinema3d STAGE #1!
  // (3589f, speech=3550, maxAnimFinish<=3535)
  // -------------------------------------------------------------------------
  s02_discrete_continuous_recap: (g, b) => {
    const intro = b.intro(0.5);
    const tDisc = onAt(b, 356, 84); // "Discrete[356] variables obey a joint mass function p_{X,Y}[502]"
    const tDiscFact = onAt(b, 614, 90); // "factored[614] via the multiplication rule ... p_X times p_{Y|X}"
    const tDiscMarg = onAt(b, 1058, 90); // "Summing[1058] across all y recovers the marginal p_X(x)[1225]"
    const tCont = onAt(b, 1342, 108); // "continuous[1342] world ... trade every p for f and every sum for an integral"
    const tContInt = onAt(b, 1540, 90); // "sum for an integral[1602]"
    const tRate = onAt(b, 1706, 84); // "densities[1706] are probabilities per unit length or area[1884]"
    const tRateOut = offAt(b, 2110, 54); // clear patch rate callout before conditional density focus
    const tCondFocus = onAt(b, 2143, 84); // "conditional[2143] density f_{X|Y}(x|y)[2232]"
    const tFixY = onAt(b, 2432, 108); // "fixing[2432] y[2471] first ... one variable curve[2663] over x"
    const tRescale = onAt(b, 2852, 120); // "dividing[2852] by f_Y(y)[2890] simply rescales that joint slice to unit area[3160]"
    const tOrbit = onAt(b, 1500, 1650); // silky deterministic 3D orbit settling cleanly at f=3150
    const tUniv = onAt(b, 3271, 96); // "expectations[3271] variances[3336] and CDFs[3379] bridge both universes" (finishes 3367 <= 3535)

    const [discEq1Out, discEq2In] = phaseSwap(tDiscFact);
    const [contEq1Out, contEq2In] = phaseSwap(tCondFocus);

    // Top Header
    safeText(g, 'Discrete-to-Continuous Dictionary', 960, 64, 32, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: Discrete Joint Mass Lattice p_{X,Y}(x,y) ----
    const leftDim = mix(1.0, 0.34, ease(tCondFocus));
    if (tDisc > 0.005) {
      const aD = ease(tDisc) * leftDim;
      // Top-left equation (swaps cleanly from p_{X,Y} -> factored product)
      if (discEq1Out > 0.005) {
        g.tex(`\\textcolor{${P.lightCyan}}{p_{X,Y}(x,y)}`, 420, 146, 36, 'formula', {
          a: clamp(tDisc * 1.4) * discEq1Out * leftDim,
          write: tDisc,
          glow: 8,
        });
      }
      if (discEq2In > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{p_{X,Y}} = \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{p_{Y|X}(y \\mid x)}`,
          420,
          146,
          30,
          'formula',
          {a: discEq2In * leftDim, glow: 8},
        );
      }

      // Clean 3D isometric discrete PMF stem constellation on left (cinema3d!)
      const camL = makeCam3D({
        yaw: -0.66,
        pitch: 0.46,
        dist: 8.6,
        cx: 415,
        cy: 472,
        scale: 660,
        target: [0, 0, 0.38],
      });
      drawGrid3D(g, camL, {
        xRange: [-1.8, 1.8],
        yRange: [-1.8, 1.8],
        z: 0,
        stepX: 0.9,
        stepY: 0.9,
        color: P.axis,
        borderColor: P.lightCyan,
        a: aD * 0.28,
        borderAlpha: aD * 0.56,
        st: 1.0,
      });

      const xs = [-1.35, -0.45, 0.45, 1.35];
      const ys = [-1.35, -0.45, 0.45, 1.35];
      const margU = ease(tDiscMarg);

      xs.forEach((xv, xi) => {
        let colSum = 0;
        ys.forEach((yv, yi) => {
          const val = bayesJoint2D(xv, yv) * 6.4;
          colSum += val * 0.34;
          const rise = ease(clamp(tDisc * 1.45 - (xi + yi) * 0.05));
          const p0 = camL.project([xv, yv, 0]);
          const p1 = camL.project([xv, yv, val * rise]);
          if (p0.visible && p1.visible) {
            g.line([p0.x, p0.y, p1.x, p1.y], P.lightCyan, 3.2, aD * rise * 0.92, false, true, false, 6);
            drawGlowDot(g, p1.x, p1.y, 5.2, P.lightCyan, {a: aD * rise, glow: 10});
          }
        });
        // Projected marginal p_X(x) bar along front edge y = -1.8 on tDiscMarg
        if (margU > 0.005) {
          const m0 = camL.project([xv, -1.8, 0]);
          const m1 = camL.project([xv, -1.8, colSum * margU]);
          if (m0.visible && m1.visible) {
            g.line([m0.x, m0.y, m1.x, m1.y], P.cyan, 4.6, aD * margU, false, true, false, 10);
            drawGlowDot(g, m1.x, m1.y, 6.2, P.cyan, {a: aD * margU, glow: 12});
          }
        }
      });

      if (tDiscMarg > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{p_X(x)} = \\sum_y \\textcolor{${P.purple}}{p_{X,Y}(x,y)}`,
          420,
          734,
          30,
          'formula',
          {a: clamp(tDiscMarg * 1.4) * leftDim, write: tDiscMarg, glow: 8},
        );
      }
    }

    // ---- CENTER BRIDGE: p -> f, \sum -> \int ----
    if (tCont > 0.005) {
      const aBr = ease(tCont) * mix(1.0, 0.38, ease(tCondFocus));
      drawCalloutArc(g, [705, 420], [890, 420], {
        bend: -0.24,
        color: P.gold,
        st: 2.6,
        a: aBr * 0.9,
        t: aBr,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{p} \\to \\textcolor{${P.cyan}}{f}`, 798, 342, 30, 'formula', {
        a: aBr,
        glow: 8,
      });
      if (tContInt > 0.005) {
        g.tex(`\\textcolor{${P.lightCyan}}{\\sum} \\to \\textcolor{${P.gold}}{\\int}`, 798, 494, 30, 'formula', {
          a: ease(tContInt) * mix(1.0, 0.38, ease(tCondFocus)),
          glow: 8,
        });
      }
    }

    // ---- RIGHT HERO STAGE: 3D Joint Surface f_{X,Y}(x,y) + Vertical Conditional Slice & Unit-Area Lift! ----
    if (tCont > 0.005) {
      const aC = ease(tCont);
      const yawR = mix(-0.78, -0.50, ease(tOrbit));
      const camR = makeCam3D({
        yaw: yawR,
        pitch: 0.44,
        dist: 8.6,
        cx: 1385,
        cy: 446,
        scale: 710,
        target: [0, 0, 0.62],
        lightDir: [0.44, -0.58, 0.68],
      });

      // Top-right equation swaps cleanly from joint factorization -> conditional density definition
      if (contEq1Out > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{f_{X,Y}} = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}`,
          1385,
          146,
          30,
          'formula',
          {a: clamp(tCont * 1.4) * contEq1Out, write: tCont, glow: 8},
        );
      }
      if (contEq2In > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.purple}}{f_{X,Y}(x,y)}}{\\textcolor{${P.gold}}{f_Y(y)}}`,
          1385,
          148,
          36,
          'formula',
          {a: contEq2In, glow: 12},
        );
      }

      drawGrid3D(g, camR, {
        xRange: [-2.2, 2.2],
        yRange: [-2.2, 2.2],
        z: 0,
        stepX: 0.7333,
        stepY: 0.7333,
        color: P.blue,
        borderColor: P.cyan,
        a: aC * 0.28,
        borderAlpha: aC * 0.60,
        st: 1.0,
      });
      drawAxes3D(g, camR, {
        xRange: [-2.35, 2.35],
        yRange: [-2.35, 2.35],
        zRange: [0, 2.35],
        origin: [-2.2, -2.2, 0],
        ticks: 0,
        color: P.gloss,
        a: aC * 0.85,
        st: 2.0,
      });

      const pX = camR.project([2.62, -2.2, 0]);
      const pY = camR.project([-2.2, 2.62, 0]);
      if (pX.visible) g.tex(`x`, Math.min(1840, pX.x), Math.min(670, pX.y), 24, 'formula', {color: P.cyan, a: aC});
      if (pY.visible) g.tex(`y`, Math.min(1840, pY.x), Math.min(670, pY.y), 24, 'formula', {color: P.gold, a: aC});

      // Exact visual z-scaling Z_SCALE = 3.3 applied uniformly to surface, unnormalized slice & normalized posterior!
      const Z_SCALE = 3.3;
      const surfFade = mix(0.62, 0.30, ease(tFixY));
      drawSurface3D(g, camR, (u, v) => bayesJoint2D(u, v) * Z_SCALE * aC, [-2.15, 2.15], [-2.15, 2.15], {
        nu: 22,
        nv: 22,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.58,
        a: aC * surfFade,
        shadeStrength: 0.48,
        yMaxScreen: 760,
      });

      // Unit-area density patch flash on tRate ("probabilities per unit length or area")
      if (tRate > 0.005 && tRateOut > 0.005) {
        const aRt = ease(tRate) * tRateOut;
        const sq = [
          camR.project([-0.25, -0.25, 0.02]),
          camR.project([0.25, -0.25, 0.02]),
          camR.project([0.25, 0.25, 0.02]),
          camR.project([-0.25, 0.25, 0.02]),
        ].filter((p) => p.visible);
        if (sq.length === 4) {
          g.poly(
            sq.map((p) => [p.x, p.y] as Point),
            {fill: P.gold, fillAlpha: 0.56, line: P.gold, st: 2.2, a: aRt, glow: 10},
          );
        }
        safeText(g, 'Prob / Unit Area', 1730, 294, 22, 'anchor', {color: P.gold, a: aRt, weight: 700});
      }

      // Fixed y = BAYES_Y0 vertical slice plane + unit-area rescale lift!
      if (tFixY > 0.005) {
        const aSl = ease(tFixY);
        const liftU = ease(tRescale);

        // Translucent golden cutting wall along y = BAYES_Y0
        const wall = [
          camR.project([-2.15, BAYES_Y0, 0]),
          camR.project([2.15, BAYES_Y0, 0]),
          camR.project([2.15, BAYES_Y0, 2.25]),
          camR.project([-2.15, BAYES_Y0, 2.25]),
        ].filter((p) => p.visible);
        if (wall.length === 4) {
          g.poly(
            wall.map((p) => [p.x, p.y] as Point),
            {fill: P.gold, fillAlpha: 0.09, line: P.gold, st: 1.4, a: aSl * 0.72, main: false},
          );
        }

        // Unnormalized slice curve x -> f_{X,Y}(x, y0)
        const slice3D: Vec3[] = [];
        const sliceCurtain: Point[] = [];
        const pS0 = camR.project([-2.15, BAYES_Y0, 0]);
        if (pS0.visible) sliceCurtain.push([pS0.x, pS0.y]);
        for (let i = 0; i <= 48; i++) {
          const xv = mix(-2.15, 2.15, i / 48);
          const zv = bayesUnnormSlice(xv, BAYES_Y0) * Z_SCALE;
          slice3D.push([xv, BAYES_Y0, zv]);
          const pr = camR.project([xv, BAYES_Y0, zv]);
          if (pr.visible) sliceCurtain.push([pr.x, pr.y]);
        }
        const pS1 = camR.project([2.15, BAYES_Y0, 0]);
        if (pS1.visible) sliceCurtain.push([pS1.x, pS1.y]);

        if (sliceCurtain.length >= 3) {
          g.poly(sliceCurtain, {
            fill: P.gold,
            fillAlpha: mix(0.42, 0.22, liftU),
            a: aSl,
            st: 0,
            main: true,
          });
        }
        drawCurve3D(g, camR, slice3D, P.gold, {st: 3.4, a: aSl * mix(1, 0.65, liftU), glow: 10, main: true});

        // Smooth exact rescale lift by 1 / f_Y(y0) into unit-area emerald posterior curve!
        if (liftU > 0.005) {
          const scaleNow = mix(1.0, 1 / BAYES_FY0, liftU);
          const post3D: Vec3[] = [];
          const postCurtain: Point[] = [];
          if (pS0.visible) postCurtain.push([pS0.x, pS0.y]);
          for (let i = 0; i <= 48; i++) {
            const xv = mix(-2.15, 2.15, i / 48);
            const zv = bayesUnnormSlice(xv, BAYES_Y0) * scaleNow * Z_SCALE;
            post3D.push([xv, BAYES_Y0, zv]);
            const pr = camR.project([xv, BAYES_Y0, zv]);
            if (pr.visible) postCurtain.push([pr.x, pr.y]);
          }
          if (pS1.visible) postCurtain.push([pS1.x, pS1.y]);
          if (postCurtain.length >= 3) {
            g.poly(postCurtain, {fill: P.green, fillAlpha: 0.28 * liftU, a: aSl * liftU, st: 0, main: true});
          }
          drawCurve3D(g, camR, post3D, P.green, {st: 4.0, a: aSl * liftU, glow: 12, main: true});

          // Crisp vertical emerald lift arrow at the mode
          const mBot = camR.project([BAYES_MU_POST, BAYES_Y0, bayesUnnormSlice(BAYES_MU_POST) * Z_SCALE]);
          const mTop = camR.project([BAYES_MU_POST, BAYES_Y0, bayesUnnormSlice(BAYES_MU_POST) * scaleNow * Z_SCALE]);
          if (mBot.visible && mTop.visible) {
            g.line([mBot.x, mBot.y, mTop.x, mTop.y], P.green, 2.4, aSl * liftU * 0.9, true, false, true, 8);
          }
          safeText(g, 'Unit Area = 1', 1730, 294, 24, 'anchor', {color: P.green, a: aSl * liftU, weight: 700});
        }
      }

      // Bottom-right marginal integral formula (cleanly separated beneath 3D grid!)
      if (tContInt > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{f_X(x)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(x,y)}\\,dy`,
          1385,
          734,
          30,
          'formula',
          {a: clamp(tContInt * 1.4), write: tContInt, glow: 8},
        );
      }
    }

    // ---- BOTTOM UNIVERSAL BRIDGE: E[X], var(X), F_X(x) (y = 824, 116px clear of y=708!) ----
    if (tUniv > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[X]} \\quad\\cdot\\quad \\textcolor{${P.cyan}}{\\mathrm{var}(X)} \\quad\\cdot\\quad \\textcolor{${P.green}}{F_X(x)}`,
        960,
        824,
        34,
        'formula',
        {a: clamp(tUniv * 1.4), write: tUniv, glow: 10},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s03: The Universal Inference Pipeline (3774f, speech=3735, maxAnimFinish<=3720)
  // -------------------------------------------------------------------------
  s03_inference_black_box: (g, b) => {
    const intro = b.intro(0.5);
    const tWave = onAt(b, 329, 96); // "infer[329] unseen realities from noisy indirect measurements"
    const tThree = onAt(b, 754, 84); // "three[823] stage[841] pipeline[856]"
    const tHiddenX = onAt(b, 1012, 90); // "unobserved[1012] random variable X[1102] ... hidden state"
    const tPrior = onAt(b, 1327, 96); // "prior[1327] beliefs ... PMF p_X[1457] or PDF f_X[1549]"
    const tPriorEq = onAt(b, 1428, 96);
    const tChannel = onAt(b, 1722, 108); // "X[1722] enters a noisy[1754] physical channel or measuring instrument"
    const tObsY = onAt(b, 2054, 96); // "observable[2054] measurement Y[2112] ... numerical value we actually record"
    const tFwd = onAt(b, 2494, 84); // "known[2494] forward model[2513]"
    const tCondEq = onAt(b, 2746, 96); // "conditional PMF p_{Y|X}[2804] or PDF f_{Y|X}[2953]"
    const tBehave = onAt(b, 3070, 120); // "specifies[3070] how measurement Y behaves whenever true world state equals x[3342]"
    const tReady = onAt(b, 3445, 96); // "both prior[3445] and forward model[3496] specified"
    const tInferBack = onAt(b, 3530, 96); // "infer[3680] backward[3696]" (finishes 3626 <= 3720)

    // Finite deterministic motion progress settling cleanly at f=3680 (zero late-frame shimmer)
    const flowPhase = ease(onAt(b, 1680, 1980)) * 7.5;

    // Header
    safeText(g, 'Universal Inference Pipeline', 960, 72, 36, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Subtle open signal horizon before nodes materialize
    if (tWave > 0.005) {
      drawSignalWave(g, 130, 1790, 472, {
        amp: 16,
        cycles: 7,
        phase: flowPhase * 0.6,
        noiseAmp: 4,
        color: P.axis,
        st: 1.4,
        a: ease(tWave) * mix(0.45, 0.14, ease(tThree)),
        glow: 0,
      });
    }

    // Three organic circular loci (ZERO g.rect() boxes!)
    const lx = 330;
    const cx = 960;
    const rx = 1590;
    const cy = 472;
    const R = 176;

    if (tThree > 0.005) {
      const a3 = ease(tThree);
      drawRing(g, lx, cy, R, P.cyan, {st: 1.8, a: a3 * 0.34, glow: 6, segs: 64});
      drawRing(g, cx, cy, R, P.coral, {st: 1.8, a: a3 * 0.34, glow: 6, segs: 64});
      drawRing(g, rx, cy, R, P.gold, {st: 1.8, a: a3 * 0.34, glow: 6, segs: 64});
    }

    // ---- STAGE 1 (LEFT, cx=330): Hidden Random Variable X & Prior ----
    if (tHiddenX > 0.005) {
      const aX = ease(tHiddenX);
      const readyBoost = 1 + 0.12 * ease(tReady);
      // Translucent veil disc + dashed mysterious perimeter
      const veil = ellipsePts(lx, cy, R * 0.94, R * 0.94, 0, Math.PI * 2, 56);
      g.poly(veil, {fill: P.cyan, fillAlpha: 0.065 * readyBoost, a: aX, st: 0, main: false});
      g.path(veil, P.cyan, 2.4, aX * 0.78, false, true, 10);

      g.tex(`\\textcolor{${P.cyan}}{X}`, lx, 212, 46, 'formula', {a: aX, glow: 12});
      safeText(g, 'Hidden State', lx, 266, 23, 'gloss', {color: P.lightCyan, a: aX * 0.92, weight: 700});

      // Prior curve f_X + discrete ghost stems inside Stage 1
      if (tPrior > 0.005) {
        const aP = ease(tPrior);
        const axP = createAxes2D({
          x0: lx - 126,
          x1: lx + 126,
          y0: cy + 72,
          y1: cy - 82,
          xRange: [-2.6, 2.6],
          yRange: [0, 0.46],
        });
        drawAxes2D(g, axP, {a: aP * 0.78, xTicks: [], yTicks: [], gridAlpha: 0});
        const pFn = (x: number) => normalPdf(x, 0, 1.0);
        drawAreaUnder(g, axP, pFn, -2.5, 2.5, P.cyan, {fillAlpha: 0.28, a: aP, steps: 56});
        drawCurve2D(g, axP, pFn, {color: P.cyan, st: 3.6, a: aP, t: aP, glow: 10});

        // Discrete ghost stems p_X
        [-1.6, -0.8, 0, 0.8, 1.6].forEach((xv, i) => {
          const sr = ease(clamp(tPrior * 1.4 - i * 0.08));
          const sx = axP.px(xv);
          const sy = axP.py(pFn(xv) * 0.84 * sr);
          g.line([sx, axP.y0, sx, sy], P.lightCyan, 2.0, aP * sr * 0.65, false, false, true);
          drawGlowDot(g, sx, sy, 3.8, P.lightCyan, {a: aP * sr * 0.8, glow: 6});
        });

        // Highlight specific true state x when explaining Y | X = x
        if (tBehave > 0.005) {
          const aB = ease(tBehave);
          const tx = axP.px(0.85);
          const ty = axP.py(pFn(0.85));
          g.line([tx, axP.y0, tx, ty], P.gold, 2.8, aB, false, true, false, 10);
          drawGlowDot(g, tx, axP.y0, 6.0, P.gold, {a: aB, glow: 12});
          g.tex(`\\textcolor{${P.gold}}{x}`, tx, axP.y0 + 28, 22, 'formula', {a: aB, glow: 6});
        }

        safeText(g, 'Prior Belief', lx, 706, 23, 'gloss', {color: P.cyan, a: aP, weight: 700});
      }

      if (tPriorEq > 0.005) {
        g.tex(
          `\\textcolor{${P.lightCyan}}{p_X(x)} \\;\\text{ or }\\; \\textcolor{${P.cyan}}{f_X(x)}`,
          lx,
          766,
          30,
          'formula',
          {a: clamp(tPriorEq * 1.4), write: tPriorEq, glow: 8},
        );
      }
    }

    // ---- STAGE 2 (CENTER, cx=960): Living Noisy Optical / Wave Interference Aperture ----
    if (tChannel > 0.005) {
      const aCh = ease(tChannel);
      // Incoming signal stream X -> Channel
      drawCalloutArc(g, [lx + R + 12, cy], [cx - R - 12, cy], {
        bend: 0,
        color: P.cyan,
        st: 3.4,
        a: aCh * 0.92,
        t: aCh,
        arrow: true,
        glow: 10,
      });

      // Concentric glowing interference rings (zero rectangular box!)
      const apDisc = ellipsePts(cx, cy, R * 0.92, R * 0.92, 0, Math.PI * 2, 56);
      g.poly(apDisc, {fill: P.coral, fill2: P.purple, fillAlpha: 0.08, a: aCh, st: 0, main: false});
      drawRing(g, cx, cy, R * 0.92, P.coral, {st: 2.2, a: aCh * 0.72, glow: 10, segs: 60});
      drawRing(g, cx, cy, R * 0.62, P.gold, {st: 1.4, a: aCh * 0.42, glow: 6, segs: 48});

      // Dual turbulent harmonic noise waves inside aperture
      drawSignalWave(g, cx - 135, cx + 135, cy - 32, {
        amp: 24,
        cycles: 3.5,
        phase: flowPhase * 1.3,
        noiseAmp: 14,
        color: P.coral,
        st: 2.4,
        a: aCh * 0.86,
        glow: 10,
      });
      drawSignalWave(g, cx - 135, cx + 135, cy + 32, {
        amp: 22,
        cycles: 4.0,
        phase: -flowPhase * 1.1 + 0.9,
        noiseAmp: 12,
        color: P.gold,
        st: 2.2,
        a: aCh * 0.78,
        glow: 8,
      });

      // Stochastic scatter rays fanning out inside the instrument
      for (let k = -2; k <= 2; k++) {
        const yEnd = cy + k * 42;
        g.bezier(
          [cx - 128, cy],
          [cx - 32, cy + k * 14],
          [cx + 42, cy + k * 34],
          [cx + 132, yEnd],
          k === 0 ? P.green : P.gold,
          {st: k === 0 ? 2.6 : 1.5, a: aCh * (k === 0 ? 0.85 : 0.45), t: aCh, glow: k === 0 ? 8 : 3},
        );
      }

      safeText(g, 'Noisy Instrument', cx, 266, 23, 'gloss', {color: P.coral, a: aCh * 0.92, weight: 700});
    }

    // Known Forward Model emerald halo & equation
    if (tFwd > 0.005) {
      const aF = ease(tFwd);
      drawRing(g, cx, cy, R * 1.04, P.green, {st: 2.8, a: aF * 0.85, glow: 12, segs: 64});
      safeText(g, 'Forward Model', cx, 706, 23, 'anchor', {color: P.green, a: aF, weight: 700});
    }
    if (tCondEq > 0.005) {
      g.tex(
        `\\textcolor{${P.lightCyan}}{p_{Y|X}(y \\mid x)} \\;\\text{ or }\\; \\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}`,
        cx,
        766,
        30,
        'formula',
        {a: clamp(tCondEq * 1.4), write: tCondEq, glow: 10},
      );
    }

    // ---- STAGE 3 (RIGHT, cx=1590): Observable Measurement Y ----
    if (tObsY > 0.005) {
      const aY = ease(tObsY);
      // Outgoing stream Channel -> Observed Y
      drawCalloutArc(g, [cx + R + 12, cy], [rx - R - 12, cy], {
        bend: 0,
        color: P.gold,
        st: 3.4,
        a: aY * 0.92,
        t: aY,
        arrow: true,
        glow: 10,
      });

      const obsDisc = ellipsePts(rx, cy, R * 0.94, R * 0.94, 0, Math.PI * 2, 56);
      g.poly(obsDisc, {fill: P.gold, fillAlpha: 0.07, a: aY, st: 0, main: false});
      drawRing(g, rx, cy, R * 0.94, P.gold, {st: 2.6, a: aY * 0.9, glow: 10, segs: 64});

      g.tex(`\\textcolor{${P.gold}}{Y}`, rx, 212, 46, 'formula', {a: aY, glow: 12});
      safeText(g, 'Observed Data', rx, 266, 23, 'gloss', {color: P.gold, a: aY * 0.92, weight: 700});

      // Crisp 1D measurement readout axis inside Stage 3
      const axY = createAxes2D({
        x0: rx - 126,
        x1: rx + 126,
        y0: cy + 54,
        y1: cy - 82,
        xRange: [-2.6, 2.6],
        yRange: [0, 0.62],
      });
      drawAxes2D(g, axY, {a: aY * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});

      // Conditional distribution of Y given true state x on tBehave
      if (tBehave > 0.005) {
        const aB = ease(tBehave);
        const yLikFn = (y: number) => normalPdf(y, 0.85, 0.72);
        drawAreaUnder(g, axY, yLikFn, -1.6, 2.5, P.green, {fillAlpha: 0.28, a: aB, steps: 56});
        drawCurve2D(g, axY, yLikFn, {color: P.green, st: 3.4, a: aB, t: aB, glow: 10});
      }

      // Concrete recorded reading needle landing at y = 1.15
      const yPinX = axY.px(1.15);
      g.line([yPinX, axY.y0, yPinX, cy - 58], P.gold, 3.2, aY, false, true, false, 12);
      drawGlowDot(g, yPinX, axY.y0, 7.0, P.gold, {a: aY, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{y}`, yPinX, axY.y0 + 30, 24, 'formula', {a: aY, glow: 8});

      safeText(g, 'Recorded Reading', rx, 706, 23, 'gloss', {color: P.gold, a: aY, weight: 700});
      g.tex(`\\textcolor{${P.gold}}{Y = y}`, rx, 766, 30, 'formula', {a: aY, glow: 8});
    }

    // ---- FINALE PREVIEW: Golden Reverse Inference Arch (Y -> X, cleanly below title!) ----
    if (tInferBack > 0.005) {
      const aBk = ease(tInferBack);
      drawCalloutArc(g, [rx - 44, 188], [lx + 44, 188], {
        bend: 0.055,
        color: P.gold,
        st: 3.2,
        a: aBk * 0.94,
        t: aBk,
        arrow: true,
        dashed: true,
        glow: 12,
      });
      safeText(g, 'Infer Backward', 960, 174, 25, 'anchor', {color: P.gold, a: aBk, weight: 700});
    }
  },

  // -------------------------------------------------------------------------
  // s04: Reversing Conditioning to the Posterior (3725f, speech=3686, maxAnimFinish<=3671)
  // -------------------------------------------------------------------------
  s04_posterior_reversing_arrow: (g, b) => {
    const intro = b.intro(0.5);
    const tReadY = onAt(b, 221, 84); // "concrete[221] reading[241] y[264]"
    const tTurn = onAt(b, 346, 90); // "turn[346] around ... reveals about hidden X[560]"
    const tNotPrior = onAt(b, 960, 84); // "not[960] our stale[1003] prior[1020] distribution"
    const tSwapPoint = onAt(b, 1234, 66); // "Nor[1234] is it a single brittle point guess[1354]"
    const tPointFade = offAt(b, 1520, 48); // dissolve point guess before full posterior rises
    const tPosterior = onAt(b, 1651, 108); // "full[1651] posterior[1675] distribution of X given our observation"
    const tDiscOut = onAt(b, 1925, 90); // "discrete[1925] X ... conditional mass function p_{X|Y}[2117]"
    const tContOut = onAt(b, 2272, 90); // "continuous[2272] X ... conditional density curve f_{X|Y}[2525]"
    const tSwapRev = onAt(b, 2610, 66); // transition right stage cleanly into Cause <-> Data arrow reversal
    const tFwdArrow = onAt(b, 2663, 96); // "sensor model runs forward[2716] from cause to data as Y|X[2852]"
    const tRevArrow = onAt(b, 2970, 108); // "Bayesian inference reverses[2995] that arrow ... flipping Y|X into X|Y"
    const tSummary = onAt(b, 3452, 96); // "exact[3494] reversal across discrete and continuous worlds" (finishes 3548 <= 3671)

    const [notPriorOut, notPointIn] = phaseSwap(tSwapPoint);
    const [right1Out, right2In] = phaseSwap(tSwapRev);

    // Header
    safeText(g, 'Reversing Conditioning to the Posterior', 960, 68, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x in [110..960]): Belief Space over Hidden X ----
    const axX = createAxes2D({
      x0: 132,
      x1: 938,
      y0: 668,
      y1: 248,
      xRange: [-2.8, 3.2],
      yRange: [0, 0.78],
    });
    drawAxes2D(g, axX, {
      a: intro * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [],
      gridAlpha: 0.08,
    });
    g.tex(`x`, axX.x1 + 28, axX.y0, 26, 'formula', {color: P.cyan, a: intro * 0.92});

    // Prior curve f_X(x) = N(0, 1.0^2)
    const priorFn = (x: number) => normalPdf(x, 0, BAYES_SIG_X);
    const postObs = 1.35; // exact mu_post = 0.64 * 1.35 = 0.864, sig_post = 0.60, peak = 0.665
    const postFn = (x: number) => bayesPosterior(x, postObs);
    const postPeakX = 0.64 * postObs;

    const priorAlpha = mix(0.95, 0.42, ease(tPosterior));
    drawAreaUnder(g, axX, priorFn, -2.7, 3.0, P.cyan, {fillAlpha: 0.20 * priorAlpha, a: intro, steps: 72});
    drawCurve2D(g, axX, priorFn, {color: P.cyan, st: 3.4, a: intro * priorAlpha, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.px(-1.42), axX.py(0.32), 28, 'formula', {
      a: intro * priorAlpha,
      glow: 6,
    });

    // Subtle coral cross on stale prior when Tsitsiklis says "not our stale prior"
    if (tNotPrior > 0.005 && notPriorOut > 0.005) {
      const aNP = ease(tNotPrior) * notPriorOut;
      drawCross(g, axX.px(0), axX.py(0.20), 26, P.coral, {st: 3.4, a: aNP, glow: 10});
    }

    // Single brittle point guess dissolving away
    if (notPointIn > 0.005 && tPointFade > 0.005) {
      const aPt = notPointIn * tPointFade;
      const gx = axX.px(postPeakX);
      g.line([gx, axX.y0, gx, axX.py(0.56)], P.coral, 3.6, aPt, false, true, false, 10);
      drawGlowDot(g, gx, axX.y0, 7.5, P.coral, {a: aPt, glow: 12});
      drawCross(g, gx, axX.py(0.56) - 24, 18, P.coral, {st: 3.0, a: aPt, glow: 8});
    }

    // Radiant full emerald posterior curve f_{X|Y}(x|y) rising cleanly!
    if (tPosterior > 0.005) {
      const pU = ease(tPosterior);
      drawAreaUnder(g, axX, (x) => postFn(x) * pU, -1.6, 3.1, P.green, {
        fill2: P.gold,
        fillAlpha: 0.32,
        a: pU,
        steps: 80,
      });
      drawCurve2D(g, axX, (x) => postFn(x) * pU, {color: P.green, st: 4.2, a: pU, glow: 12});
      g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`, axX.px(2.15), axX.py(0.58), 30, 'formula', {
        a: pU,
        glow: 10,
      });
      safeText(g, 'Complete Posterior Distribution', 535, 764, 26, 'anchor', {
        color: P.green,
        a: pU,
        weight: 700,
      });
    }

    // ---- RIGHT STAGE PHASE 1 (f = 0 .. 2640): Reading y, Contrasts & Discrete/Continuous Output ----
    if (right1Out > 0.005) {
      // Concrete observation reading needle Y = y (upper-right)
      if (tReadY > 0.005) {
        const aR = ease(tReadY) * right1Out;
        const yLineY = 270;
        g.line([1120, yLineY, 1790, yLineY], P.gloss, 2.2, aR * 0.85, true);
        const yDotX = 1560;
        g.line([yDotX, yLineY - 56, yDotX, yLineY], P.gold, 3.6, aR, true, true, false, 12);
        drawGlowDot(g, yDotX, yLineY, 8.0, P.gold, {a: aR, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{Y = y}`, yDotX, yLineY - 82, 34, 'formula', {a: aR, glow: 10});
        safeText(g, 'Concrete Measurement', 1455, 326, 22, 'gloss', {color: P.gold, a: aR * 0.9, weight: 700});
      }

      // Curiosity -> Reverse golden arc sweeping from Y = y back to X-axis (smooth dashed -> solid crossfade!)
      if (tTurn > 0.005) {
        const aArc = ease(tTurn) * right1Out;
        const bold = ease(tPosterior);
        const [aDash, aSolid] = crossfade(bold);
        const arcEnd: Point = [axX.px(postPeakX) + 18, axX.py(0.68)];
        if (aDash > 0.01) {
          drawCalloutArc(g, [1470, 224], arcEnd, {
            bend: 0.22,
            color: P.gold,
            st: 2.2,
            a: aArc * 0.62 * aDash,
            t: aArc,
            arrow: true,
            dashed: true,
            glow: 6,
          });
        }
        if (aSolid > 0.01) {
          drawCalloutArc(g, [1470, 224], arcEnd, {
            bend: 0.22,
            color: P.gold,
            st: 3.8,
            a: aArc * 0.96 * aSolid,
            t: aArc,
            arrow: true,
            dashed: false,
            glow: 12,
          });
        }
      }

      // Contrast 1: Not Stale Prior
      if (tNotPrior > 0.005 && notPriorOut > 0.005) {
        const a1 = ease(tNotPrior) * notPriorOut * right1Out;
        safeText(g, 'Not the Stale Prior', 1455, 490, 28, 'anchor', {color: P.coral, a: a1, weight: 700});
        safeText(g, 'Ignores New Evidence', 1455, 536, 22, 'gloss', {color: P.gloss, a: a1 * 0.88});
      }

      // Contrast 2: Not Single Point Guess
      if (notPointIn > 0.005 && tPointFade > 0.005) {
        const a2 = notPointIn * tPointFade * right1Out;
        safeText(g, 'Not a Single Point Guess', 1455, 490, 28, 'anchor', {color: P.coral, a: a2, weight: 700});
        safeText(g, 'Discards Uncertainty', 1455, 536, 22, 'gloss', {color: P.gloss, a: a2 * 0.88});
      }

      // Output Forms: Discrete p_{X|Y} & Continuous f_{X|Y} (cleanly side by side)
      if (tDiscOut > 0.005) {
        const aDo = ease(tDiscOut) * right1Out;
        safeText(g, 'Discrete X', 1245, 460, 24, 'gloss', {color: P.lightCyan, a: aDo, weight: 700});
        g.tex(`\\textcolor{${P.lightCyan}}{p_{X|Y}(x \\mid y)}`, 1245, 534, 34, 'formula', {
          a: clamp(tDiscOut * 1.4) * right1Out,
          write: tDiscOut,
          glow: 8,
        });
        // Crisp discrete stem mini-preview underneath
        const stemHeights = [18, 42, 74, 52, 22];
        g.line([1155, 676, 1335, 676], P.axis, 1.8, aDo * 0.8);
        stemHeights.forEach((h, i) => {
          const sx = 1175 + i * 35;
          g.line([sx, 676, sx, 676 - h * aDo], P.lightCyan, 3.2, aDo * 0.92, false, false, false, 6);
          drawGlowDot(g, sx, 676 - h * aDo, 4.2, P.lightCyan, {a: aDo, glow: 8});
        });
      }

      if (tContOut > 0.005) {
        const aCo = ease(tContOut) * right1Out;
        safeText(g, 'Continuous X', 1650, 460, 24, 'gloss', {color: P.green, a: aCo, weight: 700});
        g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`, 1650, 534, 34, 'formula', {
          a: clamp(tContOut * 1.4) * right1Out,
          write: tContOut,
          glow: 10,
        });
        // Crisp continuous bell mini-preview underneath
        const miniAx = createAxes2D({
          x0: 1555,
          x1: 1745,
          y0: 676,
          y1: 590,
          xRange: [-2.4, 2.4],
          yRange: [0, 0.62],
        });
        g.line([1555, 676, 1745, 676], P.axis, 1.8, aCo * 0.8);
        drawAreaUnder(g, miniAx, (x) => normalPdf(x, 0.25, 0.72), -2.2, 2.2, P.green, {
          fillAlpha: 0.34,
          a: aCo,
          steps: 44,
        });
        drawCurve2D(g, miniAx, (x) => normalPdf(x, 0.25, 0.72), {color: P.green, st: 3.2, a: aCo, glow: 10});
      }
    }

    // ---- RIGHT STAGE PHASE 2 (f >= 2650): Iconic Conditioning Arrow Reversal (Y|X => X|Y) ----
    if (right2In > 0.005) {
      const aR2 = right2In;
      const xNode = 1175;
      const yNode = 1715;
      const nodeY = 474;

      // Cause node X (cyan) & Data node Y (gold)
      drawRing(g, xNode, nodeY, 56, P.cyan, {st: 2.8, a: aR2, glow: 10, segs: 48});
      g.tex(`\\textcolor{${P.cyan}}{X}`, xNode, nodeY, 40, 'formula', {a: aR2, glow: 10});
      safeText(g, 'Cause', xNode, nodeY + 86, 22, 'gloss', {color: P.cyan, a: aR2 * 0.9, weight: 700});

      drawRing(g, yNode, nodeY, 56, P.gold, {st: 2.8, a: aR2, glow: 10, segs: 48});
      g.tex(`\\textcolor{${P.gold}}{Y}`, yNode, nodeY, 40, 'formula', {a: aR2, glow: 10});
      safeText(g, 'Data', yNode, nodeY + 86, 22, 'gloss', {color: P.gold, a: aR2 * 0.9, weight: 700});

      // Upper Forward Sensor Arc: X -> Y (Y | X)
      if (tFwdArrow > 0.005) {
        const aFw = aR2 * ease(tFwdArrow) * mix(1.0, 0.42, ease(tRevArrow));
        drawCalloutArc(g, [xNode + 44, nodeY - 46], [yNode - 44, nodeY - 46], {
          bend: -0.28,
          color: P.cyan,
          st: 3.2,
          a: aFw,
          t: ease(tFwdArrow),
          arrow: true,
          glow: 10,
        });
        safeText(g, 'Forward Sensor Model', 1445, 236, 23, 'gloss', {color: P.cyan, a: aFw, weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{Y \\mid X}`, 1445, 290, 36, 'formula', {a: aFw, glow: 8});
      }

      // Lower Radiant Reverse Bayesian Arc: Y -> X (X | Y)
      if (tRevArrow > 0.005) {
        const aRv = aR2 * ease(tRevArrow);
        drawCalloutArc(g, [yNode - 44, nodeY + 46], [xNode + 44, nodeY + 46], {
          bend: -0.28,
          color: P.gold,
          st: 4.2,
          a: aRv,
          t: ease(tRevArrow),
          arrow: true,
          glow: 14,
        });
        g.tex(`\\textcolor{${P.gold}}{X \\mid Y}`, 1445, 668, 42, 'formula', {
          a: clamp(tRevArrow * 1.4) * aR2,
          write: tRevArrow,
          glow: 12,
        });
        safeText(g, 'Bayesian Posterior', 1445, 726, 24, 'anchor', {color: P.gold, a: aRv, weight: 700});
      }

      // Grand Bottom Summary Equivalence
      if (tSummary > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{Y \\mid X} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{X \\mid Y}`,
          1445,
          808,
          36,
          'formula',
          {a: clamp(tSummary * 1.4) * aR2, write: tSummary, glow: 12},
        );
      }
    }
  },

  // -------------------------------------------------------------------------
  // s05: Case One: Discrete Bayes and Radar (3645f, speech=3606, maxAnimFinish<=3591)
  // -------------------------------------------------------------------------
  s05_discrete_bayes_radar: (g, b) => {
    const intro = b.intro(0.5);
    const tQuad = onAt(b, 119, 96); // "discrete[119] or continuous ... four[288] quadrants"
    const tCase1 = onAt(b, 392, 84); // "Case One[404] ... both hidden X and measurement Y are discrete"
    const tJointSym = onAt(b, 781, 84); // "symmetry[781] of the joint mass function p_{X,Y}[925]"
    const tFactFwd = onAt(b, 1085, 96); // "Factoring forward gives prior p_X times likelihood p_{Y|X}"
    const tFactRev = onAt(b, 1484, 96); // "Factoring in reverse gives marginal p_Y times posterior p_{X|Y}"
    const tSwapBayes = onAt(b, 1830, 66); // "Dividing[1846] by p_Y(y) immediately recovers discrete Bayes' rule"
    const tBayesEq = onAt(b, 1883, 96);
    const tDenom = onAt(b, 2238, 108); // "denominator p_Y(y) sums p_X times p_{Y|X} over all x'"
    const tSwapRadar = onAt(b, 2620, 66); // left panel swaps cleanly from 4-quadrant compass to MIT Radar Scope
    const tRadar = onAt(b, 2680, 96); // "classic radar[2728] model ... binary X ... airplane[2900] is present"
    const tBeep = onAt(b, 2980, 96); // "Discrete Y[3012] ... radar screen beeped[3134] or stayed silent[3190]"
    const tSweep = onAt(b, 2700, 780); // finite smooth radar sweep settling cleanly at f=3480
    const tMulti = onAt(b, 3340, 110); // "arbitrary multi-valued variables[3490] beyond binary flags" (finishes 3450 <= 3591)

    const [hdr1Out, hdr2In] = phaseSwap(tCase1);
    const [alg1Out, alg2In] = phaseSwap(tSwapBayes);
    const [left1Out, left2In] = phaseSwap(tSwapRadar);

    // ---- Top Header (zero spoiler!) ----
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Four Quadrants of Bayesian Inference', 960, 68, 34, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Case 1  ·  Discrete X, Discrete Y', 960, 68, 34, 'anchor', {
        color: P.lightCyan,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT STAGE PHASE 1: Pure Hairline 2x2 Quadrant Compass (Zero g.rect()!) ----
    if (tQuad > 0.005 && left1Out > 0.005) {
      const aQ = ease(tQuad) * left1Out;
      const qx = 415;
      const qy = 468;
      const half = 240;

      // Subtle axes dividing X (left/right) and Y (top/bottom)
      g.line([qx - half, qy, qx + half, qy], P.gloss, 2.0, aQ * 0.72);
      g.line([qx, qy - half, qx, qy + half], P.gloss, 2.0, aQ * 0.72);

      safeText(g, 'Discrete X', qx - half * 0.5, qy - half - 32, 22, 'gloss', {color: P.lightCyan, a: aQ, weight: 700});
      safeText(g, 'Continuous X', qx + half * 0.5, qy - half - 32, 22, 'gloss', {color: P.cyan, a: aQ * 0.72});
      safeText(g, 'Disc. Y', qx - half - 22, qy - half * 0.5, 21, 'gloss', {
        color: P.gold,
        a: aQ,
        align: 'right',
        weight: 700,
      });
      safeText(g, 'Cont. Y', qx - half - 22, qy + half * 0.5, 21, 'gloss', {
        color: P.gloss,
        a: aQ * 0.72,
        align: 'right',
      });

      // Highlight Quadrant 1 (Discrete X, Discrete Y) via glowing ring + soft disc!
      const c1 = ease(tCase1);
      const q1x = qx - half * 0.5;
      const q1y = qy - half * 0.5;
      if (c1 > 0.005) {
        const disc = ellipsePts(q1x, q1y, 92, 92, 0, Math.PI * 2, 48);
        g.poly(disc, {fill: P.gold, fillAlpha: 0.16 * c1, a: aQ * c1, st: 0, main: true});
        drawRing(g, q1x, q1y, 92 * c1, P.gold, {st: 2.8, a: aQ * c1, glow: 12, segs: 48});
      }
      g.tex(`\\textcolor{${P.gold}}{p_{X|Y}}`, q1x, q1y, 32, 'formula', {a: aQ * mix(0.65, 1.0, c1), glow: 10 * c1});

      // Remaining 3 quadrants softly previewed (dimmed when Case 1 locks)
      const dimOthers = mix(0.62, 0.28, c1);
      g.tex(`f_{X|Y}`, qx + half * 0.5, qy + half * 0.5, 26, 'formula', {color: P.cyan, a: aQ * dimOthers});
      g.tex(`p_{X|Y}`, qx - half * 0.5, qy + half * 0.5, 26, 'formula', {color: P.green, a: aQ * dimOthers});
      g.tex(`f_{X|Y}`, qx + half * 0.5, qy - half * 0.5, 26, 'formula', {color: P.purple, a: aQ * dimOthers});
    }

    // ---- LEFT STAGE PHASE 2: Classic MIT Circular Radar Scope ----
    if (left2In > 0.005 && tRadar > 0.005) {
      const aRad = left2In * ease(tRadar);
      const rCx = 415;
      const rCy = 466;
      const rMax = 212;

      // Translucent scope interior & concentric range rings
      const scopePts = ellipsePts(rCx, rCy, rMax, rMax, 0, Math.PI * 2, 64);
      g.poly(scopePts, {fill: P.green, fillAlpha: 0.06, a: aRad, st: 0, main: false});
      drawRing(g, rCx, rCy, rMax, P.green, {st: 2.8, a: aRad * 0.92, glow: 10, segs: 64});
      drawRing(g, rCx, rCy, rMax * 0.66, P.green, {st: 1.4, a: aRad * 0.42, segs: 56});
      drawRing(g, rCx, rCy, rMax * 0.33, P.green, {st: 1.2, a: aRad * 0.34, segs: 44});
      g.line([rCx - rMax, rCy, rCx + rMax, rCy], P.green, 1.2, aRad * 0.30, false, false, true);
      g.line([rCx, rCy - rMax, rCx, rCy + rMax], P.green, 1.2, aRad * 0.30, false, false, true);

      // Sweeping emerald radar beam wedge (finite deterministic sweep settling cleanly at f=3480)
      const swAng = mix(-Math.PI * 0.85, Math.PI * 0.38, ease(tSweep));
      const trailPts: Point[] = [[rCx, rCy], ...ellipsePts(rCx, rCy, rMax, rMax, swAng - 0.55, swAng, 18)];
      g.poly(trailPts, {fill: P.green, fillAlpha: 0.24, a: aRad, st: 0, main: false});
      g.line(
        [rCx, rCy, rCx + Math.cos(swAng) * rMax, rCy + Math.sin(swAng) * rMax],
        P.green,
        3.2,
        aRad * 0.96,
        false,
        true,
        false,
        12,
      );
      drawGlowDot(g, rCx, rCy, 5.5, P.green, {a: aRad, glow: 10});

      // Minimal geometric airplane silhouette inside scope (X = 1)
      const airX = rCx + 68;
      const airY = rCy - 72;
      drawAirplaneGlyph(g, airX, airY, 1.18, P.cyan, aRad);

      // Golden radar beep pulse rings on tBeep
      if (tBeep > 0.005) {
        const aBp = ease(tBeep) * left2In;
        drawRing(g, airX, airY, mix(14, 52, aBp), P.gold, {st: 2.6, a: aBp * 0.86, glow: 12});
        drawRing(g, airX, airY, mix(26, 82, aBp), P.gold, {st: 1.6, a: aBp * 0.45, glow: 6});
        safeText(g, 'Beep  /  Silent', rCx, 152, 23, 'gloss', {color: P.gold, a: aBp, weight: 700});
        g.tex(`\\textcolor{${P.gold}}{Y \\in \\{0, 1\\}}`, rCx, 200, 30, 'formula', {a: aBp, glow: 8});
      }

      g.tex(`\\textcolor{${P.cyan}}{X \\in \\{0, 1\\}}`, rCx, 728, 30, 'formula', {a: aRad, glow: 8});
      safeText(g, 'Airplane  /  Empty', rCx, 778, 23, 'gloss', {color: P.cyan, a: aRad * 0.92, weight: 700});
    }

    // ---- RIGHT STAGE: Symmetric Factorization -> Discrete Bayes' Rule -> Multi-Valued Extension ----
    // Phase R1: Symmetric Multiplication Rule
    if (tJointSym > 0.005 && alg1Out > 0.005) {
      g.tex(`\\textcolor{${P.purple}}{p_{X,Y}(x,y)}`, 1310, 212, 40, 'formula', {
        a: clamp(tJointSym * 1.4) * alg1Out,
        write: tJointSym,
        glow: 10,
      });

      if (tFactFwd > 0.005) {
        safeText(g, 'Forward Factorization', 1310, 294, 22, 'gloss', {color: P.cyan, a: ease(tFactFwd) * alg1Out, weight: 700});
        g.tex(
          `\\textcolor{${P.purple}}{p_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{p_{Y|X}(y \\mid x)}`,
          1310,
          354,
          34,
          'formula',
          {a: clamp(tFactFwd * 1.4) * alg1Out, write: tFactFwd, glow: 8},
        );
      }

      if (tFactRev > 0.005) {
        safeText(g, 'Reverse Factorization', 1310, 446, 22, 'gloss', {color: P.gold, a: ease(tFactRev) * alg1Out, weight: 700});
        g.tex(
          `\\textcolor{${P.purple}}{p_{X,Y}(x,y)} = \\textcolor{${P.gold}}{p_Y(y)}\\,\\textcolor{${P.lightCyan}}{p_{X|Y}(x \\mid y)}`,
          1310,
          506,
          34,
          'formula',
          {a: clamp(tFactRev * 1.4) * alg1Out, write: tFactRev, glow: 8},
        );
      }
    }

    // Phase R2: Hero Discrete Bayes' Rule + Total Probability Denominator + Multi-Valued Stems
    if (alg2In > 0.005) {
      safeText(g, "Discrete Bayes' Rule", 1310, 174, 24, 'gloss', {color: P.gold, a: alg2In, weight: 700});
      if (tBayesEq > 0.005) {
        g.tex(
          `\\textcolor{${P.lightCyan}}{p_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{p_{Y|X}(y \\mid x)}}{\\textcolor{${P.gold}}{p_Y(y)}}`,
          1310,
          282,
          44,
          'formula',
          {a: clamp(tBayesEq * 1.4) * alg2In, write: tBayesEq, glow: 12},
        );
      }

      if (tDenom > 0.005) {
        const aDn = ease(tDenom) * alg2In;
        drawCalloutArc(g, [1448, 358], [1220, 444], {
          bend: 0.22,
          color: P.gold,
          st: 2.2,
          a: aDn * 0.85,
          t: aDn,
          arrow: true,
          glow: 8,
        });
        g.tex(
          `\\textcolor{${P.gold}}{p_Y(y)} = \\sum_{x'} \\textcolor{${P.cyan}}{p_X(x')}\\,\\textcolor{${P.green}}{p_{Y|X}(y \\mid x')}`,
          1310,
          482,
          34,
          'formula',
          {a: clamp(tDenom * 1.4) * alg2In, write: tDenom, glow: 10},
        );
      }

      // Multi-valued discrete posterior PMF stems (exact sum = 0.05 + 0.14 + 0.36 + 0.25 + 0.13 + 0.07 = 1.00!)
      if (tMulti > 0.005) {
        const aM = ease(tMulti) * alg2In;
        const axM = createAxes2D({
          x0: 935,
          x1: 1685,
          y0: 762,
          y1: 580,
          xRange: [0.3, 6.7],
          yRange: [0, 0.42],
        });
        drawAxes2D(g, axM, {
          a: aM * 0.86,
          xTicks: [1, 2, 3, 4, 5, 6],
          yTicks: [],
          gridAlpha: 0.06,
        });
        const probs = [0.05, 0.14, 0.36, 0.25, 0.13, 0.07];
        probs.forEach((p, idx) => {
          const rise = ease(clamp(tMulti * 1.4 - idx * 0.07));
          const sx = axM.px(idx + 1);
          const sy = axM.py(p * rise);
          const col = idx === 2 ? P.gold : P.lightCyan;
          g.line([sx, axM.y0, sx, sy], col, 4.4, aM * rise * 0.94, false, true, false, 8);
          drawGlowDot(g, sx, sy, 7.2, col, {a: aM * rise, glow: 12});
        });
        safeText(g, 'Arbitrary Multi-Valued X', 1310, 826, 24, 'anchor', {
          color: P.green,
          a: aM,
          weight: 700,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s06: Case Two: Resistor Current and Analog Noise (3854f, speech=3815, maxAnimFinish<=3800)
  // -------------------------------------------------------------------------
  s06_resistor_current_model: (g, b) => {
    const intro = b.intro(0.5);
    const tCircuit = onAt(b, 540, 90); // "concrete[540] circuit[560] measurement"
    const tCurrent = onAt(b, 721, 96); // "unknown signal X[738] ... electrical current flowing through a resistor"
    const tPrior = onAt(b, 1091, 96); // "prior belief ... smooth density curve f_X(x)[1241]"
    const tAmmeter = onAt(b, 1404, 96); // "analog[1404] ammeter[1426] ... continuous dial[1570]"
    const tNoiseW = onAt(b, 1637, 108); // "Thermal[1637] fluctuations inject continuous Gaussian noise W[1841]"
    const tEqYW = onAt(b, 2066, 96); // "observed reading Y[2066] equals true current X plus random noise W"
    const tCondY = onAt(b, 2494, 96); // "measurement follows a Gaussian density f_{Y|X}[2635]"
    const tSettle = onAt(b, 2773, 108); // "needle[2773] settles[2789] on a concrete value y[2869]"
    const tPost = onAt(b, 3180, 120); // "entire[3180] posterior[3205] curve f_{X|Y}[3298] plotted over x"
    const tPeak = onAt(b, 3536, 108); // "Peaks[3494] ... pinpoint[3578] where true current most likely lives" (finishes 3644 <= 3800)

    // Deterministic current & thermal motion settling smoothly before f=3750
    const flowU = ease(onAt(b, 740, 2950));
    const noisePhase = ease(onAt(b, 1650, 1250)) * 9.0;
    const settleU = ease(tSettle);

    // Header
    safeText(g, 'Case 2  ·  Continuous X, Continuous Y', 960, 64, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- UPPER STAGE: Calligraphic Resistor Circuit -> Thermal Noise W -> Analog Ammeter ----
    const wireY = 304;
    if (tCircuit > 0.005) {
      const aC = ease(tCircuit);
      // Left terminal & lead wire into resistor -> directly into summing junction
      drawRing(g, 148, wireY, 9, P.cyan, {st: 2.6, a: aC, glow: 8});
      g.line([157, wireY, 270, wireY], P.cyan, 3.2, aC * 0.92, false, true, false, 8);
      drawResistorZigzag(g, 270, 520, wireY, {peaks: 6, amp: 28, color: P.cyan, st: 3.8, a: aC, glow: 12});
      g.line([520, wireY, 968, wireY], P.cyan, 3.2, aC * 0.92, true, true, false, 8);
      safeText(g, 'Resistor', 395, 368, 22, 'gloss', {color: P.lightCyan, a: aC * 0.88, weight: 700});
    }

    // Flowing unknown current beads along wire (X)
    if (tCurrent > 0.005) {
      const aI = ease(tCurrent);
      for (let i = 0; i < 6; i++) {
        const u = (flowU * 3.2 + i / 6) % 1;
        const bx = mix(170, 950, u);
        // Follow zigzag elevation subtly inside [270, 520]
        const inRes = bx >= 270 && bx <= 520;
        const by = inRes ? wireY - Math.sin(((bx - 270) / 250) * Math.PI * 12) * 26 : wireY;
        drawGlowDot(g, bx, by, 5.2, P.cyan, {a: aI * 0.92, glow: 12});
      }
      g.tex(`\\textcolor{${P.cyan}}{X}`, 395, 224, 36, 'formula', {a: aI, glow: 10});
      safeText(g, 'True Current', 395, 178, 22, 'gloss', {color: P.cyan, a: aI * 0.9, weight: 700});
    }

    // Thermal Gaussian noise W injected into the measurement junction (x in [815..1185])
    if (tNoiseW > 0.005) {
      const aW = ease(tNoiseW);
      drawRing(g, 995, wireY, 22, P.coral, {st: 2.4, a: aW, glow: 10});
      safeText(g, '+', 995, wireY, 26, 'anchor', {color: P.white, a: aW, weight: 700});

      // Mini Gaussian noise halo curve hovering directly above the + junction
      const axW = createAxes2D({
        x0: 875,
        x1: 1115,
        y0: 248,
        y1: 162,
        xRange: [-2.4, 2.4],
        yRange: [0, 0.72],
      });
      drawAreaUnder(g, axW, (w) => normalPdf(w, 0, RES_SIG_W), -2.2, 2.2, P.coral, {
        fillAlpha: 0.30,
        a: aW,
        steps: 44,
      });
      drawCurve2D(g, axW, (w) => normalPdf(w, 0, RES_SIG_W), {color: P.coral, st: 3.0, a: aW, t: aW, glow: 10});
      g.line([995, 250, 995, wireY - 24], P.coral, 2.2, aW * 0.9, true, false, false, 8);
      g.tex(`\\textcolor{${P.coral}}{W \\sim \\mathcal{N}(0,\\,\\sigma^2)}`, 995, 134, 26, 'formula', {
        a: clamp(tNoiseW * 1.4),
        write: tNoiseW,
        glow: 8,
      });

      // Jittered noisy wire from junction to ammeter
      drawSignalWave(g, 1020, 1352, wireY, {
        amp: 10 * (1 - settleU * 0.55),
        cycles: 4.5,
        phase: noisePhase,
        noiseAmp: 12 * (1 - settleU * 0.7),
        color: P.gold,
        st: 2.8,
        a: aW * 0.92,
        glow: 10,
      });
    }

    // Analog Ammeter Dial (upper-right, cx = 1560, cy = 330)
    if (tAmmeter > 0.005) {
      const aAm = ease(tAmmeter);
      // Needle flutters around reading before settling smoothly onto y = 4.2 mA
      const flutter = Math.sin(noisePhase * 2.1) * 0.55 * ease(tNoiseW) * (1 - settleU);
      const needleNow = mix(3.15, RES_Y_OBS, settleU) + flutter;
      drawAnalogAmmeter(g, 1560, 338, 138, needleNow, {vMin: 0, vMax: 6, a: aAm, locked: settleU});
      safeText(g, 'Analog Ammeter', 1560, 150, 23, 'gloss', {color: P.gold, a: aAm * 0.92, weight: 700});
      if (settleU > 0.02) {
        g.tex(`\\textcolor{${P.gold}}{Y = y}`, 1560, 392, 30, 'formula', {a: settleU, glow: 10});
      }
    }

    // Center hero physical model equation: Y = X + W (well above the lower-axis inference arc!)
    if (tEqYW > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X} + \\textcolor{${P.coral}}{W}`, 995, 386, 38, 'formula', {
        a: clamp(tEqYW * 1.4),
        write: tEqYW,
        glow: 10,
      });
    }

    // ---- LOWER-LEFT STAGE: Prior f_X(x) -> Updated Exact Posterior f_{X|Y}(x|y) ----
    const axL = createAxes2D({
      x0: 128,
      x1: 892,
      y0: 782,
      y1: 506,
      xRange: [0, 6],
      yRange: [0, 0.88],
    });
    if (tPrior > 0.005) {
      const aPr = ease(tPrior);
      drawAxes2D(g, axL, {
        a: aPr * 0.88,
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: [],
        gridAlpha: 0.08,
      });
      g.tex(`x`, axL.x1 + 26, axL.y0, 24, 'formula', {color: P.cyan, a: aPr * 0.92});

      const priorFn = (x: number) => normalPdf(x, RES_MU_X, RES_SIG_X);
      const dimPr = mix(1.0, 0.44, ease(tPost));
      drawAreaUnder(g, axL, priorFn, 0.2, 5.8, P.cyan, {fillAlpha: 0.22 * dimPr, a: aPr, steps: 72});
      drawCurve2D(g, axL, priorFn, {color: P.cyan, st: 3.6, a: aPr * dimPr, t: clamp(tPrior * 1.25), glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axL.px(1.55), axL.py(0.46), 28, 'formula', {
        a: clamp(tPrior * 1.4) * dimPr,
        write: tPrior,
        glow: 8,
      });
      safeText(g, 'Current Space (mA)', 510, 840, 22, 'gloss', {color: P.gloss, a: aPr * 0.88});
    }

    // ---- LOWER-RIGHT STAGE: Sensor Likelihood f_{Y|X}(y|x) & Pinned Observation y = 4.2 ----
    const axR = createAxes2D({
      x0: 1055,
      x1: 1815,
      y0: 782,
      y1: 506,
      xRange: [0, 6],
      yRange: [0, 0.88],
    });
    if (tCondY > 0.005) {
      const aCy = ease(tCondY);
      drawAxes2D(g, axR, {
        a: aCy * 0.88,
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: [],
        gridAlpha: 0.08,
      });
      g.tex(`y`, axR.x1 + 26, axR.y0, 24, 'formula', {color: P.gold, a: aCy * 0.92});

      const likFn = (y: number) => normalPdf(y, RES_MU_X, RES_SIG_W);
      drawAreaUnder(g, axR, likFn, 0.5, 5.5, P.green, {fillAlpha: 0.22, a: aCy, steps: 72});
      drawCurve2D(g, axR, likFn, {color: P.green, st: 3.6, a: aCy, t: clamp(tCondY * 1.25), glow: 10});
      g.line([axR.px(RES_MU_X), axR.y0, axR.px(RES_MU_X), axR.py(likFn(RES_MU_X))], P.cyan, 1.8, aCy * 0.65, false, false, true);
      g.tex(`\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}`, axR.px(1.55), axR.py(0.62), 28, 'formula', {
        a: clamp(tCondY * 1.4),
        write: tCondY,
        glow: 8,
      });
      safeText(g, 'Measurement Space (mA)', 1435, 840, 22, 'gloss', {color: P.gloss, a: aCy * 0.88});

      // Pinned concrete reading laser beam at y = 4.2 mA
      if (settleU > 0.005) {
        const sxObs = axR.px(RES_Y_OBS);
        g.line([sxObs, axR.y0, sxObs, axR.y1 + 26], P.gold, 3.0, settleU * 0.94, false, true, false, 12);
        drawGlowDot(g, sxObs, axR.y0, 7.0, P.gold, {a: settleU, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{y}`, sxObs + 24, axR.y1 + 48, 26, 'formula', {a: settleU, glow: 8});
      }
    }

    // ---- EXACT POSTERIOR CURVE f_{X|Y}(x|y) + Peak Pinpoint on Lower-Left Axis ----
    if (tPost > 0.005) {
      const pU = ease(tPost);
      const postFn = (x: number) => normalPdf(x, RES_MU_POST, RES_SIG_POST);
      const peakX = axL.px(RES_MU_POST);
      const peakY = axL.py(postFn(RES_MU_POST));

      // Reverse golden inference arc sweeping cleanly BELOW Y = X + W onto the emerald posterior peak!
      drawCalloutArc(g, [axR.px(RES_Y_OBS) - 14, axR.y1 + 56], [peakX + 22, peakY + 18], {
        bend: 0.10,
        color: P.gold,
        st: 2.8,
        a: pU * 0.88,
        t: pU,
        arrow: true,
        glow: 10,
      });

      drawAreaUnder(g, axL, (x) => postFn(x) * pU, 1.4, 5.8, P.green, {
        fill2: P.gold,
        fillAlpha: 0.34,
        a: pU,
        steps: 72,
      });
      drawCurve2D(g, axL, (x) => postFn(x) * pU, {color: P.green, st: 4.2, a: pU, glow: 12});
      g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`, axL.px(5.05), axL.py(0.64), 28, 'formula', {
        a: clamp(tPost * 1.4),
        write: tPost,
        glow: 10,
      });

      // Peak pinpoint beacon at exact posterior mode 3.76 mA (cleanly left of arc, finishes f=3644 <= 3800)
      if (tPeak > 0.005) {
        const aPk = ease(tPeak);
        g.line([peakX, axL.y0, peakX, peakY], P.gold, 2.4, aPk * 0.9, false, false, true, 8);
        drawGlowDot(g, peakX, peakY, 7.5, P.gold, {a: aPk, glow: 14});
        safeText(g, 'Most Likely Current', peakX - 118, peakY - 34, 22, 'anchor', {
          color: P.gold,
          a: aPk,
          weight: 700,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s07: Deriving Continuous Bayes' Rule — HERO cinema3d STAGE #2!
  // (3973f, speech=3934, maxAnimFinish<=3919)
  // -------------------------------------------------------------------------
  s07_continuous_bayes_derivation: (g, b) => {
    const intro = b.intro(0.5);
    const tMirror = onAt(b, 367, 84); // "algebra mirrors[367] the discrete proof"
    const tTradeF = onAt(b, 569, 66); // "trading[542] every p[587] for f[629]"
    const tJoint3D = onAt(b, 844, 120); // "joint[844] surface f_{X,Y}[924] factors two exact ways"
    const tFwd = onAt(b, 1211, 96); // "Forward it equals prior f_X(x) times likelihood f_{Y|X}(y|x)"
    const tRev = onAt(b, 1626, 96); // "In reverse it equals marginal f_Y(y) times posterior f_{X|Y}"
    const tBayesTitle = onAt(b, 2131, 78); // "yields Continuous Bayes' Rule[2162]"
    const tBayesEq = onAt(b, 2323, 108); // "f_{X|Y} = f_X f_{Y|X} / f_Y(y)"
    const tOrbit = onAt(b, 2780, 960); // "Watch[2780] what this equation performs geometrically" (settles f=3740)
    const tSlice = onAt(b, 3121, 120); // "Pinning[3121] observation Y = y slices a thin vertical profile"
    const tSliceLbl = onAt(b, 3341, 84);
    const tLift = onAt(b, 3544, 150); // "Dividing[3544] by slice area f_Y(y) lifts[3704] it into unit area"
    const tUnitEq = onAt(b, 3769, 84); // "unit[3776] area posterior curve over x" (finishes 3853 <= 3919)

    const [pfOut, pfIn] = phaseSwap(tTradeF);

    // Header
    safeText(g, "Deriving Continuous Bayes' Rule", 960, 66, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HERO 3D STAGE (cinema3d.ts): Bivariate Surface -> Slice Y=y -> Lift by 1/f_Y(y) ----
    const Z_SCALE = 3.35;
    const cam = makeCam3D({
      yaw: mix(-0.74, -0.46, ease(tOrbit)),
      pitch: mix(0.45, 0.36, ease(tOrbit)),
      dist: 8.5,
      cx: 530,
      cy: 536,
      scale: 810,
      target: [0, 0, 0.72],
      lightDir: [0.46, -0.58, 0.68],
    });

    const a3D = Math.max(intro * 0.25, ease(tJoint3D));
    drawGrid3D(g, cam, {
      xRange: [-2.25, 2.25],
      yRange: [-2.25, 2.25],
      z: 0,
      stepX: 0.75,
      stepY: 0.75,
      color: P.blue,
      borderColor: P.cyan,
      a: a3D * 0.28,
      borderAlpha: a3D * 0.62,
      st: 1.0,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.4, 2.4],
      yRange: [-2.4, 2.4],
      zRange: [0, 2.45],
      origin: [-2.25, -2.25, 0],
      ticks: 0,
      color: P.gloss,
      a: a3D * 0.85,
      st: 2.0,
    });

    const pAxX = cam.project([2.68, -2.25, 0]);
    const pAxY = cam.project([-2.25, 2.68, 0]);
    const pAxZ = cam.project([-2.25, -2.25, 2.62]);
    if (pAxX.visible) g.tex(`x`, Math.max(64, pAxX.x), Math.min(820, pAxX.y), 24, 'formula', {color: P.cyan, a: a3D});
    if (pAxY.visible) g.tex(`y`, Math.max(64, pAxY.x), Math.min(820, pAxY.y), 24, 'formula', {color: P.gold, a: a3D});
    if (pAxZ.visible) g.tex(`f`, pAxZ.x, Math.max(142, pAxZ.y), 24, 'formula', {color: P.purple, a: a3D});

    if (tJoint3D > 0.005) {
      const sGrow = ease(tJoint3D);
      const surfAlpha = mix(0.60, 0.26, ease(tSlice));
      drawSurface3D(g, cam, (u, v) => bayesJoint2D(u, v) * Z_SCALE * sGrow, [-2.2, 2.2], [-2.2, 2.2], {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.62,
        a: sGrow * surfAlpha,
        shadeStrength: 0.48,
        yMaxScreen: 845,
      });
    }

    // Pinning Y = y0 vertical plane + unnormalized golden slice + exact 1/f_Y(y0) emerald posterior lift!
    if (tSlice > 0.005) {
      const slU = ease(tSlice);
      const liftU = ease(tLift);

      // Vertical translucent cutting plane at y = BAYES_Y0
      const wall = [
        cam.project([-2.2, BAYES_Y0, 0]),
        cam.project([2.2, BAYES_Y0, 0]),
        cam.project([2.2, BAYES_Y0, 2.38]),
        cam.project([-2.2, BAYES_Y0, 2.38]),
      ].filter((p) => p.visible);
      if (wall.length === 4) {
        g.poly(
          wall.map((p) => [p.x, p.y] as Point),
          {fill: P.gold, fillAlpha: 0.09, line: P.gold, st: 1.5, a: slU * 0.72, main: false},
        );
      }

      // Pin marker Y = y on y-axis
      const pPin = cam.project([-2.25, BAYES_Y0, 0.02]);
      if (pPin.visible) {
        drawGlowDot(g, pPin.x, pPin.y, 6.5, P.gold, {a: slU, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{Y = y}`, Math.max(92, pPin.x - 62), Math.min(820, pPin.y + 8), 24, 'formula', {
          a: slU,
          glow: 8,
        });
      }

      // Unnormalized slice curve x -> f_{X,Y}(x, y0)
      const slicePts: Vec3[] = [];
      const slicePoly: Point[] = [];
      const p0 = cam.project([-2.2, BAYES_Y0, 0]);
      if (p0.visible) slicePoly.push([p0.x, p0.y]);
      for (let i = 0; i <= 54; i++) {
        const xv = mix(-2.2, 2.2, i / 54);
        const zv = bayesUnnormSlice(xv, BAYES_Y0) * Z_SCALE * slU;
        slicePts.push([xv, BAYES_Y0, zv]);
        const pr = cam.project([xv, BAYES_Y0, zv]);
        if (pr.visible) slicePoly.push([pr.x, pr.y]);
      }
      const p1 = cam.project([2.2, BAYES_Y0, 0]);
      if (p1.visible) slicePoly.push([p1.x, p1.y]);

      if (slicePoly.length >= 3) {
        g.poly(slicePoly, {fill: P.gold, fillAlpha: mix(0.46, 0.22, liftU), a: slU, st: 0, main: true});
      }
      drawCurve3D(g, cam, slicePts, P.gold, {st: 3.8, a: slU * mix(1, 0.68, liftU), glow: 12, main: true});

      // Exact lifting transformation by 1 / f_Y(y0) -> unit-area emerald posterior curve!
      if (liftU > 0.005) {
        const sc = mix(1.0, 1 / BAYES_FY0, liftU);
        const postPts: Vec3[] = [];
        const postPoly: Point[] = [];
        if (p0.visible) postPoly.push([p0.x, p0.y]);
        for (let i = 0; i <= 54; i++) {
          const xv = mix(-2.2, 2.2, i / 54);
          const zv = bayesUnnormSlice(xv, BAYES_Y0) * sc * Z_SCALE;
          postPts.push([xv, BAYES_Y0, zv]);
          const pr = cam.project([xv, BAYES_Y0, zv]);
          if (pr.visible) postPoly.push([pr.x, pr.y]);
        }
        if (p1.visible) postPoly.push([p1.x, p1.y]);
        if (postPoly.length >= 3) {
          g.poly(postPoly, {fill: P.green, fillAlpha: 0.30 * liftU, a: liftU, st: 0, main: true});
        }
        drawCurve3D(g, cam, postPts, P.green, {st: 4.4, a: liftU, glow: 14, main: true});

        // Vertical emerald lift guide rays along the slice
        for (const xRib of [-0.4, BAYES_MU_POST, 1.1]) {
          const zLo = bayesUnnormSlice(xRib, BAYES_Y0) * Z_SCALE;
          const zHi = zLo * sc;
          const qLo = cam.project([xRib, BAYES_Y0, zLo]);
          const qHi = cam.project([xRib, BAYES_Y0, zHi]);
          if (qLo.visible && qHi.visible) {
            g.line([qLo.x, qLo.y, qHi.x, qHi.y], P.green, 2.2, liftU * 0.85, true, false, true, 8);
          }
        }
      }
    }

    // ---- RIGHT STAGE: Step-by-Step Algebraic Proof & Geometric Interpretation ----
    const rx = 1425;

    // Top-right p -> f analogy morph
    if (tMirror > 0.005 && pfOut > 0.005) {
      safeText(g, 'Discrete Proof Template', rx, 146, 22, 'gloss', {
        color: P.lightCyan,
        a: ease(tMirror) * pfOut,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.lightCyan}}{p_{X|Y}} = \\frac{\\textcolor{${P.cyan}}{p_X}\\,\\textcolor{${P.green}}{p_{Y|X}}}{\\textcolor{${P.gold}}{p_Y}}`,
        rx,
        204,
        30,
        'formula',
        {a: clamp(tMirror * 1.4) * pfOut, write: tMirror, glow: 6},
      );
    }
    if (pfIn > 0.005) {
      safeText(g, 'Trade Every p for f', rx, 146, 22, 'gloss', {color: P.gold, a: pfIn, weight: 700});
      g.tex(`\\textcolor{${P.lightCyan}}{p} \\;\\longmapsto\\; \\textcolor{${P.cyan}}{f}`, rx, 198, 30, 'formula', {
        a: pfIn,
        glow: 8,
      });
    }

    // Two exact factorizations of the joint surface f_{X,Y}(x, y)
    if (tFwd > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}`,
        rx,
        294,
        31,
        'formula',
        {a: clamp(tFwd * 1.4), write: tFwd, glow: 8},
      );
    }
    if (tRev > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{f_{X,Y}(x,y)} = \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`,
        rx,
        378,
        31,
        'formula',
        {a: clamp(tRev * 1.4), write: tRev, glow: 8},
      );
    }

    // Hero Continuous Bayes' Rule
    if (tBayesTitle > 0.005) {
      safeText(g, "Continuous Bayes' Rule", rx, 456, 25, 'anchor', {
        color: P.gold,
        a: ease(tBayesTitle),
        weight: 700,
      });
    }
    if (tBayesEq > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}}{\\textcolor{${P.gold}}{f_Y(y)}}`,
        rx,
        556,
        42,
        'formula',
        {a: clamp(tBayesEq * 1.4), write: tBayesEq, glow: 12},
      );
    }

    // Geometric Slice & Unit-Area Lift Readouts (lower-right, well below y=556)
    if (tSliceLbl > 0.005) {
      g.tex(
        `\\text{Slice Area} = \\textcolor{${P.gold}}{f_Y(y)}`,
        rx,
        694,
        30,
        'formula',
        {a: clamp(tSliceLbl * 1.4), write: tSliceLbl, glow: 8},
      );
    }
    if (tUnitEq > 0.005) {
      g.tex(
        `\\int_{-\\infty}^{\\infty} \\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}\\,dx = \\textcolor{${P.gold}}{1}`,
        rx,
        792,
        34,
        'formula',
        {a: clamp(tUnitEq * 1.4), write: tUnitEq, glow: 12},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s08: Computing the Normalizing Denominator (3766f, speech=3670, maxAnimFinish<=3655)
  // -------------------------------------------------------------------------
  s08_normalizing_denominator_integral: (g, b) => {
    const intro = b.intro(0.5);
    const tAsk = onAt(b, 193, 90); // "where[193] do we get the denominator f_Y(y)[276]"
    const tGiven = onAt(b, 487, 90); // "hand us only prior f_X[538] and sensor model f_{Y|X}[679]"
    const tMarg = onAt(b, 1103, 96); // "integrating[1103] any joint density over x recovers marginal of Y"
    const tTptLbl = onAt(b, 1572, 78); // "continuous Total Probability Theorem[1615]"
    const tDenomEq = onAt(b, 1745, 108); // "f_Y(y) equals the integral of f_X(t) f_{Y|X}(y|t) dt"
    const tConst = onAt(b, 2411, 90); // "y is fixed[2411] ... one positive constant[2568]"
    const tShape = onAt(b, 2659, 96); // "Every peak[2659] and tail[2707] ... lives purely inside the numerator"
    const tSweep = onAt(b, 3056, 175); // "measures[3072] the total area[3130] sitting beneath unnormalized numerator"
    const tLift = onAt(b, 3362, 165); // "Dividing[3306] by it rescales[3378] our posterior smoothly to unit probability one"
    const tLockOne = onAt(b, 3546, 78); // "exact[3546] unit[3570] probability one[3625]" (finishes 3624 <= 3655)

    // Header
    safeText(g, 'Computing the Normalizing Denominator', 960, 66, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT 2D STAGE (x in [118..960]): Unnormalized Numerator -> Area Sweep -> Exact 1/f_Y(y) Lift ----
    const ax = createAxes2D({
      x0: 128,
      x1: 948,
      y0: 760,
      y1: 196,
      xRange: [-2.6, 3.0],
      yRange: [0, 0.76],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0.2, 0.4, 0.6],
      gridAlpha: 0.08,
    });
    g.tex(`x`, ax.x1 + 26, ax.y0, 26, 'formula', {color: P.cyan, a: intro * 0.92});

    // Two given ingredients: prior f_X(x) & likelihood x -> f_{Y|X}(y0|x) (softly fade back when numerator takes focus)
    if (tGiven > 0.005) {
      const aG = ease(tGiven) * mix(0.88, 0.24, ease(tDenomEq));
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, BAYES_SIG_X), {
        color: P.cyan,
        st: 2.6,
        a: aG,
        t: clamp(tGiven * 1.25),
        dashed: true,
        glow: 6,
      });
      drawCurve2D(g, ax, (x) => normalPdf(BAYES_Y0, x, BAYES_SIG_W), {
        color: P.lightCyan,
        st: 2.6,
        a: aG,
        t: clamp(tGiven * 1.25),
        dashed: true,
        glow: 6,
      });
      const aGivenLbl = ease(tGiven) * offAt(b, 1705, 60);
      if (aGivenLbl > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(-1.45), ax.py(0.32), 24, 'formula', {a: aGivenLbl * 0.9});
        g.tex(`\\textcolor{${P.lightCyan}}{f_{Y|X}(y \\mid x)}`, ax.px(1.88), ax.py(0.46), 24, 'formula', {
          a: aGivenLbl * 0.9,
        });
      }
    }

    // Exact unnormalized numerator product: h(x) = f_X(x) * f_{Y|X}(y0 | x)
    // Peak at x* = BAYES_MU_POST = 0.352, height = 0.1926, exact total area = BAYES_FY0 = 0.2897
    if (tDenomEq > 0.005) {
      const aNum = ease(tDenomEq);
      const liftU = ease(tLift);
      const sweepU = ease(tSweep);

      // Sweeping golden integration area beneath unnormalized numerator
      if (sweepU > 0.005) {
        const xCursor = mix(-2.45, 2.85, sweepU);
        drawAreaUnder(g, ax, (x) => bayesUnnormSlice(x, BAYES_Y0), -2.45, xCursor, P.gold, {
          fillAlpha: mix(0.40, 0.18, liftU),
          a: aNum * sweepU,
          steps: 80,
        });
        // Sweeping golden integration needle (fades smoothly once sweep finishes and lift begins)
        const needleA = sweepU * (1 - liftU);
        if (needleA > 0.01) {
          const cxPx = ax.px(xCursor);
          g.line([cxPx, ax.y0, cxPx, ax.py(bayesUnnormSlice(xCursor, BAYES_Y0)) - 22], P.gold, 2.8, needleA, false, true, false, 10);
          drawGlowDot(g, cxPx, ax.y0, 5.5, P.gold, {a: needleA, glow: 10});
        }

        // Exact live integral area readout matching shaded geometry 1:1 (converges to exact 0.29!)
        const cumArea =
          BAYES_FY0 *
          (normalCdf(xCursor, BAYES_MU_POST, BAYES_SIG_POST) - normalCdf(-2.45, BAYES_MU_POST, BAYES_SIG_POST));
        const areaA = sweepU * mix(1.0, 0.55, liftU);
        g.tex(`\\text{Area} = \\textcolor{${P.gold}}{${cumArea.toFixed(2)}}`, ax.px(2.26), ax.py(0.11), 24, 'formula', {
          a: areaA,
          glow: 8,
        });
      }

      // Unnormalized numerator curve (gold)
      drawCurve2D(g, ax, (x) => bayesUnnormSlice(x, BAYES_Y0), {
        color: P.gold,
        st: 3.6,
        a: aNum * mix(1.0, 0.62, liftU),
        t: aNum,
        glow: 10,
      });

      // Exact mode vertical rail proving peak x* stays invariant under constant rescaling!
      if (tShape > 0.005) {
        const aSh = ease(tShape);
        const modePx = ax.px(BAYES_MU_POST);
        const curPeakY = ax.py(bayesUnnormSlice(BAYES_MU_POST, BAYES_Y0) * mix(1.0, 1 / BAYES_FY0, liftU));
        g.line([modePx, ax.y0, modePx, curPeakY], P.gold, 2.0, aSh * 0.72, false, false, true);
        drawGlowDot(g, modePx, ax.py(bayesUnnormSlice(BAYES_MU_POST, BAYES_Y0)), 5.8, P.gold, {
          a: aSh * mix(1.0, 0.6, liftU),
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.gold}}{f_X(x)\\,f_{Y|X}(y \\mid x)}`,
          ax.px(2.14),
          ax.py(0.26),
          23,
          'formula',
          {a: aSh * mix(1.0, 0.65, liftU), glow: 6},
        );
      }

      // Smooth EXACT rescaling by 1 / f_Y(y) = 3.452x into radiant emerald unit-area posterior!
      if (liftU > 0.005) {
        const scaleFactor = mix(1.0, 1 / BAYES_FY0, liftU);
        const liftedFn = (x: number) => bayesUnnormSlice(x, BAYES_Y0) * scaleFactor;
        drawAreaUnder(g, ax, liftedFn, -2.45, 2.85, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.30 * liftU,
          a: liftU,
          steps: 88,
        });
        drawCurve2D(g, ax, liftedFn, {color: P.green, st: 4.4, a: liftU, glow: 14});

        // Upward rescaling arrows linking unnormalized curve to lifted posterior
        for (const xArr of [-0.15, BAYES_MU_POST, 0.85]) {
          const sx = ax.px(xArr);
          const yLo = ax.py(bayesUnnormSlice(xArr, BAYES_Y0));
          const yHi = ax.py(liftedFn(xArr));
          g.line([sx, yLo - 4, sx, yHi + 6], P.green, 2.4, liftU * 0.88, true, false, false, 8);
        }

        // Lifted posterior curve label + exact Area = 1 lock
        g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`, ax.px(-1.32), ax.py(0.62), 30, 'formula', {
          a: liftU,
          glow: 10,
        });
        if (tLockOne > 0.005) {
          const aOne = ease(tLockOne);
          drawGlowDot(g, ax.px(BAYES_MU_POST), ax.py(bayesPosterior(BAYES_MU_POST, BAYES_Y0)), 7.5, P.green, {
            a: aOne,
            glow: 14,
          });
          g.tex(`\\text{Area} = \\textcolor{${P.green}}{1}`, ax.px(1.88), ax.py(0.58), 32, 'formula', {
            a: aOne,
            glow: 12,
          });
        }
      }
    }

    // ---- RIGHT STAGE (x in [1035..1855]): Marginalization -> Continuous Total Probability -> Normalization ----
    const rx = 1445;

    // Top-right Bayes' Rule with subtle golden highlight on denominator f_Y(y)
    if (tAsk > 0.005) {
      const aAsk = ease(tAsk);
      g.tex(
        `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}}{\\textcolor{${P.gold}}{f_Y(y)}}`,
        rx,
        192,
        36,
        'formula',
        {a: clamp(tAsk * 1.4), write: tAsk, glow: 10},
      );
      // Soft golden spotlight ring centered cleanly around denominator f_Y(y)
      const ringA = aAsk * mix(0.85, 0.25, ease(tDenomEq));
      drawRing(g, rx + 96, 224, 34, P.gold, {st: 2.0, a: ringA, glow: 8, segs: 40});
    }

    // Step 1: Marginalization from Lecture 9
    if (tMarg > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(t,y)}\\,dt`,
        rx,
        326,
        32,
        'formula',
        {a: clamp(tMarg * 1.4), write: tMarg, glow: 8},
      );
    }

    // Step 2: Continuous Total Probability Theorem
    if (tTptLbl > 0.005) {
      safeText(g, 'Continuous Total Probability', rx, 412, 23, 'anchor', {
        color: P.gold,
        a: ease(tTptLbl),
        weight: 700,
      });
    }
    if (tDenomEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(t)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid t)}\\,dt`,
        rx,
        494,
        33,
        'formula',
        {a: clamp(tDenomEq * 1.4), write: tDenomEq, glow: 10},
      );
    }

    // Step 3: Constant for fixed y
    if (tConst > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = c > 0 \\quad (\\text{fixed } y)`,
        rx,
        604,
        29,
        'formula',
        {a: clamp(tConst * 1.4), write: tConst, glow: 8},
      );
    }

    // Step 4: Proportionality (all shape lives in numerator)
    if (tShape > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} \\;\\propto\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}`,
        rx,
        696,
        30,
        'formula',
        {a: clamp(tShape * 1.4), write: tShape, glow: 8},
      );
    }

    // Step 5: Exact unit normalization lock (finishes f=3624 <= 3655)
    if (tLockOne > 0.005) {
      g.tex(
        `\\int_{-\\infty}^{\\infty} \\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}\\,dx = \\textcolor{${P.gold}}{1}`,
        rx,
        796,
        34,
        'formula',
        {a: clamp(tLockOne * 1.4), write: tLockOne, glow: 12},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
