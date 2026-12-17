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
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Exact Analytical Probability & Pure-Geometry Helpers (0 g.rect(), 0 b.t)
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact composite Simpson numerical integration (n even). */
function integrate1D(fn: (x: number) => number, a: number, b: number, n = 48): number {
  if (b <= a) return 0;
  const steps = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / steps;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < steps; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * fn(a + i * h);
  }
  return (sum * h) / 3;
}

/** Raw smooth bimodal input density on [0, 4], normalized analytically once. */
function pdfXRaw(x: number): number {
  if (x <= 0 || x >= 4) return 0;
  return 0.58 * normalPdf(x, 1.45, 0.56) + 0.42 * normalPdf(x, 2.75, 0.52);
}
const PDF_X_NORM = integrate1D(pdfXRaw, 0, 4, 160);

/** Unit-area smooth density f_X(x) supported on [0, 4]. */
function pdfXMain(x: number): number {
  return pdfXRaw(x) / PDF_X_NORM;
}

/** Exact CDF F_X(x) = \int_0^x f_X(t) dt on [0, 4]. */
function cdfXMain(x: number): number {
  if (x <= 0) return 0;
  if (x >= 4) return 1;
  return clamp(integrate1D(pdfXMain, 0, x, 40));
}

/**
 * Strictly increasing smooth nonlinear transform on x in [0, 4]:
 *   g(x) = 0.22 x^2 + 0.32 x   (range [0, 4.80])
 *   g'(x) = 0.44 x + 0.32 > 0  (flat near 0 -> compresses width, raises f_Y; steep near 4 -> stretches width, lowers f_Y)
 */
const G_MAX_Y = 4.8;
function gMono(x: number): number {
  return 0.22 * x * x + 0.32 * x;
}
function gMonoDeriv(x: number): number {
  return 0.44 * x + 0.32;
}
function gMonoInv(y: number): number {
  if (y <= 0) return 0;
  return (-0.32 + Math.sqrt(0.32 * 0.32 + 0.88 * y)) / 0.44;
}

/** Exact derived PDF f_Y(y) = f_X(g^{-1}(y)) / g'(g^{-1}(y)) for Y = gMono(X). */
function pdfYMono(y: number): number {
  if (y <= 0.002 || y >= G_MAX_Y - 0.002) return 0;
  const x = gMonoInv(y);
  return pdfXMain(x) / gMonoDeriv(x);
}

/** Exact derived CDF F_Y(y) = F_X(g^{-1}(y)) for Y = gMono(X). */
function cdfYMono(y: number): number {
  if (y <= 0) return 0;
  if (y >= G_MAX_Y) return 1;
  return cdfXMain(gMonoInv(y));
}

/** Smooth non-monotonic folded curve on [0, 4] for s21/s22 preimage showcase. */
function gFold(x: number): number {
  return 0.75 * x + 0.40 + 0.95 * Math.sin(1.80 * x);
}

/** Exact derived PDF of Z = Y / X for X, Y iid Uniform[0, 1]. */
function pdfRatioYX(z: number): number {
  if (z <= 0) return 0;
  if (z <= 1) return 0.5;
  return 0.5 / (z * z);
}

/** Find exact sublevel intervals {x in [xMin, xMax] : fn(x) <= yCut} via fine scan + bisection. */
function findSublevelIntervals(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  yCut: number,
  samples = 160,
): [number, number][] {
  const out: [number, number][] = [];
  let inSeg = fn(xMin) <= yCut;
  let segStart = xMin;
  let prevX = xMin;
  let prevV = fn(xMin) - yCut;

  const bisect = (a: number, b: number, va: number): number => {
    let lo = a;
    let hi = b;
    let vlo = va;
    for (let k = 0; k < 14; k++) {
      const m = 0.5 * (lo + hi);
      const vm = fn(m) - yCut;
      if ((vlo <= 0 && vm <= 0) || (vlo > 0 && vm > 0)) {
        lo = m;
        vlo = vm;
      } else {
        hi = m;
      }
    }
    return 0.5 * (lo + hi);
  };

  for (let i = 1; i <= samples; i++) {
    const x = mix(xMin, xMax, i / samples);
    const v = fn(x) - yCut;
    if (inSeg && v > 0) {
      const root = bisect(prevX, x, prevV);
      out.push([segStart, root]);
      inSeg = false;
    } else if (!inSeg && v <= 0) {
      segStart = bisect(prevX, x, prevV);
      inSeg = true;
    }
    prevX = x;
    prevV = v;
  }
  if (inSeg) out.push([segStart, xMax]);
  return out;
}

/** Find exact band preimage intervals {x in [xMin, xMax] : yLo <= fn(x) <= yHi}. */
function findBandIntervals(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  yLo: number,
  yHi: number,
  samples = 200,
): [number, number][] {
  const out: [number, number][] = [];
  let inSeg = false;
  let start = xMin;
  for (let i = 0; i <= samples; i++) {
    const x = mix(xMin, xMax, i / samples);
    const v = fn(x);
    const hit = v >= yLo && v <= yHi;
    if (hit && !inSeg) {
      start = x;
      inSeg = true;
    } else if (!hit && inSeg) {
      out.push([start, x]);
      inSeg = false;
    }
  }
  if (inSeg) out.push([start, xMax]);
  return out;
}

function clampScreenX(x: number): number {
  return Math.max(66, Math.min(1854, x));
}

function clampScreenY(y: number): number {
  return Math.max(58, Math.min(846, y));
}

/** Evaluate a point on a cubic Bezier curve at parameter u in [0, 1]. */
function cubicEval(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const m = 1 - t;
  return [
    m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p1[0],
    m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Smooth ellipse / circle polyline. */
function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0 = 0,
  a1 = Math.PI * 2,
  segs = 52,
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

/** Pure g.poly quadrilateral band (0 g.rect()). */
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
    const sy = Math.max(ax.y1 - 6, Math.min(yBase, ax.py(fn(xv))));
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

/**
 * Rotated horizontal PDF on a vertical y-axis (base at xAxis, density extending LEFTWARD).
 * Shares the EXACT vertical coordinate map ax.py(y) with the adjacent y = g(x) graph!
 */
function drawLeftPdfBand(
  g: Stage,
  ax: Axes2D,
  xAxis: number,
  maxWidth: number,
  densityMax: number,
  fn: (y: number) => number,
  yFrom: number,
  yTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    strokeColor,
    st = 3.0,
    dashed = false,
    glow = 10,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    strokeColor?: string;
    st?: number;
    dashed?: boolean;
    glow?: number;
  } = {},
): void {
  if (a <= 0.006 || yTo - yFrom <= 1e-4) return;
  const polyPts: Point[] = [[xAxis, ax.py(yFrom)]];
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const yv = mix(yFrom, yTo, i / steps);
    const w = clamp(fn(yv) / densityMax) * maxWidth;
    const pt: Point = [xAxis - w, ax.py(yv)];
    polyPts.push(pt);
    curvePts.push(pt);
  }
  polyPts.push([xAxis, ax.py(yTo)]);
  if (fillAlpha > 0.005) {
    g.poly(polyPts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  }
  if (strokeColor && curvePts.length >= 2) {
    g.path(curvePts, strokeColor, st, a * 0.96, true, dashed, glow);
  }
}

/** Crisp 3B1B vertical curly brace spanning yTop..yBot at baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  {
    side = 'left' as 'left' | 'right',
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

// ---------------------------------------------------------------------------
// Act 3 Scene Painters (s17 - s24) · 100% Frame-Locked to act3_sheet.txt
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s17: What Is a Derived Distribution (frames=3557, maxAnimFinish<=3503)
  // =========================================================================
  s17_derived_distributions_intro: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 258, 44); // "derived[258] distributions[300]"
    const tSec41 = onAt(b, 126, 40); // "Section[126] Four Point One[187]"
    const tKnownX = onAt(b, 668, 62); // "known[668] probability distribution of X[853]"
    const tFuncG = onAt(b, 972, 68); // "new variable Y[1042] ... deterministic function g[1249]"
    const tFlow = onAt(b, 1109, 130); // "passing[1109] X through deterministic function g[1249]"
    const tDeriveY = onAt(b, 1396, 76); // "derive[1396] the full distribution of Y[1516]"
    const tDerivedTag = onAt(b, 1847, 46); // "derived[1847] distribution[1888]"

    // Clean phase handoff from 1D f_X -> g -> f_Y theater into 3D Unit-Square Ratio Stage
    const [phase1Out, phase2In] = phaseSwap(onAt(b, 2205, 68)); // after "single random variable[2195]"

    const tGrid3D = onAt(b, 2324, 54); // "two[2324] variables X[2388] and Y[2405]"
    const tCombEq = onAt(b, 2479, 58); // "combination[2479] g of X and Y[2580]"
    const tTableRise = onAt(b, 2819, 86); // "uniform[2837] on the unit square[2905]"
    const tCamPan = onAt(b, 2837, 150); // Deterministic camera angle settle (0 idle drift!)
    const tRatioCut = onAt(b, 2981, 145); // "ratio[2988] Y over X[3056]" -> finishes 3126
    const tRatioEq = onAt(b, 2988, 58); // "ratio[2988] Y over X"
    const tRatioPdf = onAt(b, 3250, 96); // "target[3250] quantities are functions of random inputs[3379]" -> finishes 3346
    const tVitalGlow = onAt(b, 3445, 52); // "skill[3461] vital[3481]" -> finishes 3497 <= 3503

    // Quiet top anchor
    if (tSec41 > 0.005) {
      safeText(g, 'Section 4.1', 155, 72, 24, 'anchor', {color: P.gloss, a: tSec41 * 0.85, weight: 700});
    }
    if (tTitle > 0.005) {
      safeText(g, 'Derived Distributions', 960, 72, 34, 'anchor', {
        color: P.gold,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // ---- PHASE 1 (f = 0..2235): Living 1D Transformation Machine f_X -> g -> f_Y ----
    if (intro > 0.005 && phase1Out > 0.005) {
      const a1 = intro * phase1Out;

      // Left Axes: Known Input Density f_X(x)
      const axL = createAxes2D({
        x0: 108,
        x1: 628,
        y0: 700,
        y1: 350,
        xRange: [0, 4],
        yRange: [0, 0.58],
      });
      drawAxes2D(g, axL, {a: a1 * 0.84, gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 26, axL.y0, 26, 'formula', {a: a1 * 0.9});

      if (tKnownX > 0.005) {
        drawAreaUnder(g, axL, pdfXMain, 0.04, 3.96, P.cyan, {fill2: P.blue, fillAlpha: 0.24, a: a1 * tKnownX});
        drawCurve2D(g, axL, pdfXMain, {
          color: P.cyan,
          st: 4.0,
          a: a1 * tKnownX,
          t: clamp(tKnownX * 1.25),
          glow: 12,
        });
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 368, 305, 34, 'formula', {a: a1 * tKnownX, glow: 8});
        safeText(g, 'Known Input', 368, 766, 24, 'anchor', {color: P.lightCyan, a: a1 * tKnownX * 0.92, weight: 700});
      }

      // Center Transformation Aperture: Floating Curved Map y = g(x) (0 g.rect()!)
      if (tFuncG > 0.005) {
        const lcx = 960;
        const lcy = 525;
        const lr = 162;

        // Luminous circular lens aura
        const lensPts = ellipsePts(lcx, lcy, lr, lr, 0, Math.PI * 2, 60);
        g.poly(lensPts, {fill: P.gold, fillAlpha: 0.05, a: a1 * tFuncG, st: 0, main: false});
        drawRing(g, lcx, lcy, lr, P.gold, {st: 2.2, a: a1 * tFuncG * 0.65, glow: 10, segs: 60});

        // Exact curve y = g(x) inside lens
        const axG = createAxes2D({
          x0: lcx - 106,
          x1: lcx + 106,
          y0: lcy + 94,
          y1: lcy - 94,
          xRange: [0, 4],
          yRange: [0, G_MAX_Y],
        });
        g.line([axG.x0, axG.y0, axG.x1 + 10, axG.y0], P.axis, 1.6, a1 * tFuncG * 0.72, true);
        g.line([axG.x0, axG.y0, axG.x0, axG.y1 - 10], P.axis, 1.6, a1 * tFuncG * 0.72, true);
        drawCurve2D(g, axG, gMono, {
          color: P.gold,
          st: 4.0,
          a: a1 * tFuncG,
          t: clamp(tFuncG * 1.25),
          glow: 14,
        });

        g.tex(
          `\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.gold}}{g}(\\textcolor{${P.cyan}}{X})`,
          960,
          210,
          44,
          'formula',
          {a: a1 * clamp(tFuncG * 1.5), write: tFuncG, glow: 12},
        );
        safeText(g, 'Deterministic Map', 960, 766, 24, 'anchor', {color: P.gold, a: a1 * tFuncG * 0.9, weight: 700});

        // Curved cyan-to-gold streamlines flowing from f_X into lens and out to f_Y
        const lanes = [-54, 0, 54];
        lanes.forEach((dy, idx) => {
          const p0L: Point = [644, 525 + dy * 1.15];
          const c1L: Point = [705, 525 + dy * 0.85];
          const c2L: Point = [742, 525 + dy * 0.45];
          const p1L: Point = [790, 525 + dy * 0.35];
          g.bezier(p0L, c1L, c2L, p1L, P.cyan, {
            st: 2.4,
            a: a1 * tFuncG * 0.72,
            t: tFuncG,
            arrow: idx === 1,
            glow: 8,
          });

          if (tDeriveY > 0.005) {
            const p0R: Point = [1130, 525 + dy * 0.35];
            const c1R: Point = [1178, 525 + dy * 0.45];
            const c2R: Point = [1215, 525 + dy * 0.85];
            const p1R: Point = [1276, 525 + dy * 1.15];
            g.bezier(p0R, c1R, c2R, p1R, P.gold, {
              st: 2.4,
              a: a1 * tDeriveY * 0.78,
              t: tDeriveY,
              arrow: idx === 1,
              glow: 10,
            });
          }

          // Deterministic glowing probability droplets gliding through the map during SEG 04-05
          if (tFlow > 0.005 && tFlow < 0.995) {
            const u = clamp(tFlow * 1.15 - idx * 0.08);
            if (u > 0.01 && u < 0.99) {
              const pt = cubicEval(p0L, c1L, c2L, p1L, u);
              drawGlowDot(g, pt[0], pt[1], 5.5, P.cyan, {a: a1 * Math.sin(u * Math.PI), glow: 12});
            }
          }
        });
      }

      // Right Axes: Exact Derived Density f_Y(y) = f_X(g^{-1}(y)) / g'(g^{-1}(y))
      if (tDeriveY > 0.005) {
        const axR = createAxes2D({
          x0: 1292,
          x1: 1812,
          y0: 700,
          y1: 350,
          xRange: [0, G_MAX_Y],
          yRange: [0, 0.56],
        });
        drawAxes2D(g, axR, {a: a1 * tDeriveY * 0.86, gridAlpha: 0});
        g.tex(`\\textcolor{${P.gold}}{y}`, axR.x1 + 26, axR.y0, 26, 'formula', {a: a1 * tDeriveY * 0.9});

        drawAreaUnder(g, axR, pdfYMono, 0.04, G_MAX_Y - 0.04, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.28,
          a: a1 * tDeriveY,
        });
        drawCurve2D(g, axR, pdfYMono, {
          color: P.gold,
          st: 4.0,
          a: a1 * tDeriveY,
          t: clamp(tDeriveY * 1.25),
          glow: 14,
        });
        g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 1552, 305, 34, 'formula', {a: a1 * tDeriveY, glow: 10});

        if (tDerivedTag > 0.005) {
          safeText(g, 'Derived Distribution', 1552, 766, 24, 'anchor', {
            color: P.gold,
            a: a1 * tDerivedTag * 0.94,
            weight: 700,
          });
        }
      }
    }

    // ---- PHASE 2 (f = 2245..3503): cinema3d Stage #4 — Unit Square [0,1]^2 & Ratio Z = Y/X ----
    if (phase2In > 0.005) {
      const a2 = phase2In;
      const cam = makeCam3D({
        cx: 590,
        cy: 560,
        scale: 1280,
        dist: 4.5,
        yaw: mix(-0.92, -0.44, ease(tCamPan)),
        pitch: 0.46,
        target: [0.5, 0.5, 0.36],
      });

      const aGrid = a2 * Math.max(0.35, tGrid3D);
      drawGrid3D(g, cam, {
        xRange: [0, 1],
        yRange: [0, 1],
        z: 0,
        stepX: 0.25,
        stepY: 0.25,
        color: P.blue,
        borderColor: P.cyan,
        a: aGrid * 0.32,
        borderAlpha: aGrid * 0.85,
        st: 1.2,
      });
      drawAxes3D(g, cam, {
        xRange: [0, 1.22],
        yRange: [0, 1.22],
        zRange: [0, 1.28],
        origin: [0, 0, 0],
        ticks: 4,
        a: aGrid * 0.9,
        main: true,
      });

      // Projected 3D axis labels (strictly clamped to safe bounds, clean clearance from z-axis)
      const pX = cam.project([1.34, 0, 0]);
      const pY = cam.project([0, 1.34, 0]);
      const pZ = cam.project([-0.14, 0.04, 1.40]);
      if (pX.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, clampScreenX(pX.x), clampScreenY(pX.y), 26, 'formula', {a: aGrid});
      if (pY.visible) g.tex(`\\textcolor{${P.green}}{y}`, clampScreenX(pY.x), clampScreenY(pY.y), 26, 'formula', {a: aGrid});
      if (pZ.visible) {
        g.tex(`\\textcolor{${P.purple}}{f_{X,Y}}`, clampScreenX(pZ.x), clampScreenY(pZ.y), 24, 'formula', {a: aGrid});
      }

      // 3D Uniform Tabletop f_{X,Y}(x, y) = 1 on [0, 1]^2 + Sweeping Ratio Cutting Plane y = z * x!
      const hTable = ease(tTableRise);
      const zSlope = mix(0.18, 0.78, ease(tRatioCut));
      const surfaces: Surface3DSpec[] = [];

      if (tTableRise > 0.008) {
        // Uniform top plateau at z = hTable
        surfaces.push({
          fn: (_u, _v) => hTable,
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {
            nu: 12,
            nv: 12,
            color: P.purple,
            color2: P.cyan,
            wireColor: P.lightCyan,
            wireSt: 0.6,
            a: a2 * tTableRise * 0.62,
            shadeStrength: 0.35,
            yMaxScreen: 850,
            opacityFn: (u, v, _z, shade) => {
              const insideSmooth = clamp((zSlope * u - v) * 8 + 0.5) * ease(tRatioCut);
              const base = mix(0.56, 0.24, insideSmooth);
              return a2 * tTableRise * base * shade;
            },
          },
        });
        // Translucent vertical side walls of unit block
        surfaces.push({
          fn: (u, v): Vec3 => [u, 0, v * hTable],
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {nu: 8, nv: 6, color: P.blue, wireColor: P.cyan, wireSt: 0.45, a: a2 * tTableRise * 0.24, yMaxScreen: 850},
        });
        surfaces.push({
          fn: (u, v): Vec3 => [1, u, v * hTable],
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {nu: 8, nv: 6, color: P.purple, wireColor: P.lightCyan, wireSt: 0.45, a: a2 * tTableRise * 0.24, yMaxScreen: 850},
        });
      }

      // Golden vertical cutting plane y = zSlope * x sweeping across [0, 1]^2
      if (tRatioCut > 0.008) {
        const xEnd = zSlope <= 1 ? 1 : 1 / zSlope;
        const yEnd = Math.min(1, zSlope);
        surfaces.push({
          fn: (u, v): Vec3 => [u * xEnd, u * yEnd, v * (hTable + 0.16)],
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {
            nu: 10,
            nv: 6,
            color: P.gold,
            wireColor: P.gold,
            wireSt: 0.65,
            a: a2 * tRatioCut * 0.34,
            shadeStrength: 0.18,
            yMaxScreen: 850,
          },
        });
      }

      if (surfaces.length > 0) {
        drawSurfaces3D(g, cam, surfaces);
      }

      // Glowing golden wedge region {Y / X <= z} on the unit square floor + cutting ray
      if (tRatioCut > 0.008) {
        const wedge3: Vec3[] =
          zSlope <= 1
            ? [
                [0, 0, 0.012],
                [1, 0, 0.012],
                [1, zSlope, 0.012],
              ]
            : [
                [0, 0, 0.012],
                [1, 0, 0.012],
                [1, 1, 0.012],
                [1 / zSlope, 1, 0.012],
              ];
        const wedge2: Point[] = [];
        for (const p of wedge3) {
          const pr = cam.project(p);
          if (pr.visible) wedge2.push([pr.x, Math.min(850, pr.y)]);
        }
        if (wedge2.length >= 3) {
          g.poly(wedge2, {fill: P.gold, fill2: P.orange, fillAlpha: 0.42, line: P.gold, st: 2.2, a: a2 * tRatioCut, glow: 10});
        }
        const xEnd = zSlope <= 1 ? 1 : 1 / zSlope;
        const yEnd = Math.min(1, zSlope);
        drawCurve3D(
          g,
          cam,
          [
            [0, 0, hTable + 0.015],
            [xEnd, yEnd, hTable + 0.015],
          ],
          P.gold,
          {st: 3.6, a: a2 * tRatioCut * 0.96, glow: 14, main: true},
        );
      }

      // Right Stage: Multi-Variable Generalization + Ratio Preview PDF
      if (tCombEq > 0.005) {
        g.tex(
          `Z \\;=\\; \\textcolor{${P.gold}}{g}(\\textcolor{${P.cyan}}{X},\\, \\textcolor{${P.green}}{Y})`,
          1480,
          208,
          40,
          'formula',
          {a: a2 * clamp(tCombEq * 1.5), write: tCombEq, glow: 10},
        );
      }
      if (tTableRise > 0.005) {
        g.tex(
          `(\\textcolor{${P.cyan}}{X},\\,\\textcolor{${P.green}}{Y}) \\sim \\text{Unif}[0,1]^2`,
          1480,
          312,
          30,
          'formula',
          {a: a2 * clamp(tTableRise * 1.5), write: tTableRise, glow: 8},
        );
      }
      if (tRatioEq > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Z \\;=\\; \\frac{Y}{X}}`,
          1480,
          428,
          42,
          'formula',
          {a: a2 * clamp(tRatioEq * 1.5), write: tRatioEq, glow: 12},
        );
      }

      // Lower-Right Preview Plot: Exact Derived PDF of Z = Y / X (flat 1/2 on [0,1], 1/(2z^2) on [1,inf))
      if (tRatioPdf > 0.005) {
        const axZ = createAxes2D({
          x0: 1205,
          x1: 1795,
          y0: 785,
          y1: 545,
          xRange: [0, 3.6],
          yRange: [0, 0.65],
        });
        drawAxes2D(g, axZ, {
          a: a2 * tRatioPdf * 0.88,
          gridAlpha: 0,
          xTicks: [1, 2, 3],
        });
        g.tex(`\\textcolor{${P.gold}}{z}`, axZ.x1 + 24, axZ.y0, 24, 'formula', {a: a2 * tRatioPdf});
        drawAreaUnder(g, axZ, pdfRatioYX, 0.01, 3.55, P.gold, {
          fill2: P.purple,
          fillAlpha: 0.26,
          a: a2 * tRatioPdf,
          steps: 96,
        });
        drawCurve2D(g, axZ, pdfRatioYX, {
          color: P.gold,
          st: 3.8,
          a: a2 * tRatioPdf,
          t: clamp(tRatioPdf * 1.2),
          glow: mix(10, 18, tVitalGlow),
          steps: 108,
        });
        g.tex(`\\textcolor{${P.gold}}{f_Z(z)}`, axZ.px(1.65), axZ.py(0.52), 28, 'formula', {
          a: a2 * tRatioPdf,
          glow: 8,
        });
        safeText(g, 'Preview: Ratio PDF', 1500, 840, 22, 'anchor', {
          color: P.purple,
          a: a2 * tRatioPdf * 0.92,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s18: Do Not Derive When You Only Need Mean (frames=3432, maxAnimFinish<=3378)
  // =========================================================================
  s18_expectation_shortcut_caveat: (g, b) => {
    const intro = b.intro(0.6);
    const tWarnTitle = onAt(b, 223, 44); // "sharp[223] efficiency warning[276]"
    const tNeverDerive = onAt(b, 484, 52); // "never[484] derive the PDF of g(X)[623]"
    const tTargetMean = onAt(b, 785, 56); // "expected[793] value of g(X)[872]"

    // Upper Clumsy Detour Sequential Reveal (SEG 04)
    const tDetour1 = onAt(b, 974, 56); // "detour[974] computes F_Y[1067]"
    const tDetour2 = onAt(b, 1122, 54); // "differentiates[1122] to find f_Y[1217]"
    const tDetour3 = onAt(b, 1276, 62); // "integrates[1276] y times f_Y[1381]"
    const tRejectDetour = onAt(b, 1458, 56); // "never[1458] need that extra machinery[1513]"

    // Lower Express Shortcut (SEG 06-08)
    const tExpressRoad = onAt(b, 1664, 72); // "Expected[1664] Value Rule[1704] ... express shortcut[1830]"
    const tLotusEq = onAt(b, 1991, 88); // "Integrate[1991] g(x) f_X(x) dx[2131]"
    const tBeads = onAt(b, 1830, 175); // Glowing express droplets (finishes 2005)
    const tShortcutHalo = onAt(b, 2504, 54); // "never[2504] do unnecessary work ... shortcut[2627]"

    // Phase Handoff into SEG 09-10: When You DO Need the Full Distribution
    const [forkOut, fullDistIn] = phaseSwap(onAt(b, 2776, 60)); // "Derive[2792] the full distribution only when..."
    const tFullCurve = onAt(b, 2827, 74); // "distribution[2827]"
    const tTailShade = onAt(b, 2915, 68); // "tail[2915] probabilities[2932]"
    const tCurveGlow = onAt(b, 3001, 52); // "curves[3001]"
    const tEngineMap = onAt(b, 3260, 68); // "watch[3263] how cleanly the general engine works[3360]" -> finishes 3328 <= 3378

    // Top anchor smoothly swaps from "Efficiency Warning" to "When Full PDF Matters"
    if (tWarnTitle > 0.005 && forkOut > 0.005) {
      safeText(g, 'Efficiency Warning', 960, 70, 34, 'anchor', {
        color: P.coral,
        a: tWarnTitle * forkOut * 0.96,
        weight: 700,
      });
    }
    if (fullDistIn > 0.005) {
      safeText(g, 'When Full Distribution Matters', 960, 70, 34, 'anchor', {
        color: P.gold,
        a: fullDistIn * 0.96,
        weight: 700,
      });
    }

    // ---- PHASE 1 (f = 0..2805): Forked Curved Highway (Clumsy Detour vs. LOTUS Express) ----
    if (intro > 0.005 && forkOut > 0.005) {
      const a1 = intro * forkOut;

      // Left Origin: Open Mini Density Curve f_X(x) (0 g.rect()!)
      const axOrigin = createAxes2D({
        x0: 96,
        x1: 376,
        y0: 510,
        y1: 356,
        xRange: [0, 4],
        yRange: [0, 0.56],
      });
      drawAxes2D(g, axOrigin, {a: a1 * 0.85, gridAlpha: 0});
      drawAreaUnder(g, axOrigin, pdfXMain, 0.05, 3.95, P.cyan, {fill2: P.blue, fillAlpha: 0.28, a: a1});
      drawCurve2D(g, axOrigin, pdfXMain, {color: P.cyan, st: 3.6, a: a1, t: clamp(intro * 1.4), glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 236, 558, 34, 'formula', {a: a1, glow: 8});

      // Right Target Node: Expected Value E[g(X)]
      if (tTargetMean > 0.005) {
        const tx = 1690;
        const ty = 445;
        drawRing(g, tx, ty, 102 * ease(tTargetMean), P.gold, {
          st: 2.6,
          a: a1 * tTargetMean * mix(0.68, 0.96, tShortcutHalo),
          glow: mix(10, 18, tShortcutHalo),
          segs: 56,
        });
        g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{g(X)}]`, tx, ty, 38, 'formula', {
          a: a1 * clamp(tTargetMean * 1.5),
          write: tTargetMean,
          glow: 12,
        });
        if (tNeverDerive > 0.005) {
          safeText(g, 'Target: Mean Only', tx, ty + 138, 24, 'anchor', {
            color: P.gold,
            a: a1 * tTargetMean * 0.9,
            weight: 700,
          });
        }
      }

      // ---- UPPER CLUMSY DETOUR (f_X -> F_Y -> f_Y -> \int y f_Y dy) ----
      const detourDim = mix(1.0, 0.28, ease(tRejectDetour));
      if (tDetour1 > 0.005) {
        const aD1 = a1 * tDetour1 * detourDim;
        // Arc 0 -> Waystation 1 (660, 232)
        g.bezier([386, 405], [460, 275], [520, 232], [588, 232], P.coral, {
          st: 2.8,
          a: aD1,
          t: tDetour1,
          arrow: true,
          dashed: true,
          glow: 6,
        });
        drawRing(g, 660, 232, 48, P.coral, {st: 2.0, a: aD1 * 0.72, glow: 6});
        g.tex(`\\textcolor{${P.coral}}{F_Y(y)}`, 660, 232, 30, 'formula', {a: aD1});
      }

      if (tDetour2 > 0.005) {
        const aD2 = a1 * tDetour2 * detourDim;
        // Arc 1 -> Waystation 2 (1010, 208)
        g.bezier([716, 224], [800, 198], [870, 198], [952, 208], P.coral, {
          st: 2.8,
          a: aD2,
          t: tDetour2,
          arrow: true,
          dashed: true,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.coral}}{\\tfrac{d}{dy}}`, 835, 166, 22, 'formula', {a: aD2 * 0.9});
        drawRing(g, 1010, 208, 48, P.coral, {st: 2.0, a: aD2 * 0.72, glow: 6});
        g.tex(`\\textcolor{${P.coral}}{f_Y(y)}`, 1010, 208, 30, 'formula', {a: aD2});
      }

      if (tDetour3 > 0.005) {
        const aD3 = a1 * tDetour3 * detourDim;
        // Arc 2 -> Waystation 3 (1355, 250) -> Target
        g.bezier([1066, 214], [1145, 220], [1195, 234], [1245, 246], P.coral, {
          st: 2.8,
          a: aD3,
          t: tDetour3,
          arrow: true,
          dashed: true,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.coral}}{\\int y\\,f_Y(y)\\,dy}`, 1365, 252, 28, 'formula', {a: aD3});
        g.bezier([1485, 272], [1565, 295], [1615, 326], [1645, 355], P.coral, {
          st: 2.8,
          a: aD3,
          t: tDetour3,
          arrow: true,
          dashed: true,
          glow: 6,
        });
      }

      if (tRejectDetour > 0.005) {
        drawCross(g, 1010, 208, 56, P.coral, {st: 3.4, a: a1 * tRejectDetour * 0.92, glow: 12});
        safeText(g, 'Unnecessary Detour', 1010, 128, 24, 'anchor', {
          color: P.coral,
          a: a1 * tRejectDetour * 0.92,
          weight: 700,
        });
      }

      // ---- LOWER DIRECT EXPRESS ROAD (Expected Value Rule / LOTUS) ----
      if (tExpressRoad > 0.005) {
        const p0: Point = [392, 476];
        const c1: Point = [670, 610];
        const c2: Point = [1255, 610];
        const p1: Point = [1578, 478];

        g.bezier(p0, c1, c2, p1, P.green, {
          st: 5.0,
          a: a1 * tExpressRoad * 0.96,
          t: tExpressRoad,
          arrow: true,
          main: true,
          glow: mix(12, 20, tShortcutHalo),
        });
        safeText(g, 'Expected Value Rule (Ch. 3)', 960, 520, 26, 'anchor', {
          color: P.green,
          a: a1 * tExpressRoad * 0.96,
          weight: 700,
        });

        // Deterministic glowing beads streaming along express shortcut
        if (tBeads > 0.005 && tBeads < 0.995) {
          for (let k = 0; k < 4; k++) {
            const u = clamp(tBeads * 1.35 - k * 0.14);
            if (u > 0.01 && u < 0.99) {
              const pt = cubicEval(p0, c1, c2, p1, u);
              drawGlowDot(g, pt[0], pt[1], 6.5, P.white, {
                a: a1 * Math.sin(u * Math.PI),
                glow: 14,
                core: P.green,
                coreRatio: 0.45,
              });
            }
          }
        }
      }

      // Hero LOTUS Express Integral Formula
      if (tLotusEq > 0.005) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.gold}}{g(X)}] \\;=\\; \\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{g(x)}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
          960,
          712,
          44,
          'formula',
          {
            a: a1 * clamp(tLotusEq * 1.5),
            write: tLotusEq,
            glow: mix(10, 18, tShortcutHalo),
          },
        );
        if (tShortcutHalo > 0.005) {
          drawBrace(g, 620, 1300, 780, {
            dir: 'down',
            depth: 18,
            color: P.green,
            a: a1 * tShortcutHalo * 0.9,
            glow: 10,
          });
          safeText(g, 'Direct From Known Input — No Derived PDF', 960, 830, 24, 'anchor', {
            color: P.green,
            a: a1 * tShortcutHalo * 0.94,
            weight: 700,
          });
        }
      }
    }

    // ---- PHASE 2 (f = 2810..3378): When You Truly Need Full Curve & Tail Probabilities ----
    if (fullDistIn > 0.005) {
      const a2 = fullDistIn;
      const axFull = createAxes2D({
        x0: 330,
        x1: 1590,
        y0: 745,
        y1: 300,
        xRange: [0, G_MAX_Y],
        yRange: [0, 0.56],
      });
      drawAxes2D(g, axFull, {a: a2 * 0.88, gridAlpha: 0});
      g.tex(`\\textcolor{${P.gold}}{y}`, axFull.x1 + 30, axFull.y0, 28, 'formula', {a: a2 * 0.92});

      if (tFullCurve > 0.005) {
        drawAreaUnder(g, axFull, pdfYMono, 0.04, G_MAX_Y - 0.04, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.20,
          a: a2 * tFullCurve,
        });
        drawCurve2D(g, axFull, pdfYMono, {
          color: P.gold,
          st: 4.4,
          a: a2 * tFullCurve,
          t: clamp(tFullCurve * 1.25),
          glow: mix(10, 18, tCurveGlow),
        });
        g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, axFull.px(1.25), axFull.py(0.49), 38, 'formula', {
          a: a2 * tFullCurve,
          glow: 10,
        });
      }

      // Shaded right tail P(Y > c)
      if (tTailShade > 0.005) {
        const yCut = 2.65;
        drawAreaUnder(g, axFull, pdfYMono, yCut, G_MAX_Y - 0.04, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.52,
          a: a2 * tTailShade,
          lineColor: P.green,
          st: 3.0,
          glow: 12,
        });
        g.line(
          [axFull.px(yCut), axFull.y0, axFull.px(yCut), axFull.py(pdfYMono(yCut))],
          P.white,
          2.4,
          a2 * tTailShade * 0.9,
          false,
          true,
          true,
        );
        g.tex(`\\textcolor{${P.green}}{c}`, axFull.px(yCut), axFull.y0 + 32, 26, 'formula', {a: a2 * tTailShade});
        g.tex(`\\textcolor{${P.green}}{P(Y > c)}`, axFull.px(3.55), axFull.py(0.28), 32, 'formula', {
          a: a2 * tTailShade,
          glow: 10,
        });
        drawCalloutArc(
          g,
          [axFull.px(3.45), axFull.py(0.23)],
          [axFull.px(3.12), axFull.py(0.08)],
          {bend: 0.22, color: P.green, st: 2.2, a: a2 * tTailShade * 0.9, t: tTailShade, arrow: true, glow: 8},
        );
      }

      if (tEngineMap > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{f_X(x)} \\;\\xrightarrow{\\;\\textcolor{${P.gold}}{g}\\;}\\; \\textcolor{${P.gold}}{f_Y(y)}`,
          960,
          178,
          42,
          'formula',
          {a: a2 * clamp(tEngineMap * 1.5), write: tEngineMap, glow: 12},
        );
      }
    }
  },

  // =========================================================================
  // s19: Discrete Warm-Up: Collecting Preimages (frames=3803, maxAnimFinish<=3749)
  // =========================================================================
  s19_discrete_preimage_warmup: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 216, 44); // "crisp[216] discrete world[268]"
    const tXPoints = onAt(b, 391, 56); // "discrete[391] X takes isolated values[520]"
    const tXStems = onAt(b, 582, 68); // "known[582] probability mass function p_X[738]"
    const tArrows = onAt(b, 830, 88); // "function g[830] sends every input x along arrows[997] to y = g(x)[1192]"
    const tMapEq = onAt(b, 1108, 54); // "y[1108] equals g of x[1192]"
    const tPickTarget = onAt(b, 1273, 62); // "one[1273] target output value little y[1397]"
    const tAskMass = onAt(b, 1495, 52); // "mass[1495] p_Y(y)[1603]"
    const tBackTrace = onAt(b, 1969, 130); // "Trace[1969] every arrow of g backward[2064] ... x axis[2225]"
    const tCluster = onAt(b, 2299, 64); // "Several[2299] distinct inputs x converge[2396] ... same y[2540]"
    const [askOut, eventEqIn] = phaseSwap(onAt(b, 2593, 68)); // "event[2623] Y = y occurs iff X lands in preimage[3029]"
    const tPreimageTag = onAt(b, 2942, 48); // "inside[2942] that preimage set[3029]"
    const tProbEq = onAt(b, 3134, 66); // "events are identical[3161] ... probabilities strictly equal[3289]"
    const tStackSlide = onAt(b, 3383, 145); // "p_Y(y) simply sums p_X(x)[3572]" -> finishes 3528
    const tSumEq = onAt(b, 3440, 96); // "sums[3474] p_X(x) over all x where g(x) = y[3733]" -> finishes 3536 <= 3749

    // Quiet top anchor
    if (tTitle > 0.005) {
      safeText(g, 'Discrete Preimages', 960, 70, 34, 'anchor', {
        color: P.cyan,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // Exact Discrete Domain X (6 isolated inputs, masses sum exactly to 1.00)
    // Targets: 0 -> y_a (295), 1 -> target y* (475), 2 -> y_b (655)
    // Preimage of y* = {x_1, x_3, x_5}, masses 0.14 + 0.22 + 0.19 = 0.55!
    const xNodes = [
      {lbl: 'x_1', y: 215, p: 0.14, target: 1},
      {lbl: 'x_2', y: 315, p: 0.18, target: 0},
      {lbl: 'x_3', y: 415, p: 0.22, target: 1},
      {lbl: 'x_4', y: 515, p: 0.16, target: 2},
      {lbl: 'x_5', y: 615, p: 0.19, target: 1},
      {lbl: 'x_6', y: 715, p: 0.11, target: 2},
    ] as const;
    const yTargets = [
      {lbl: 'y_1', y: 295, isFocus: false},
      {lbl: 'y', y: 475, isFocus: true},
      {lbl: 'y_3', y: 655, isFocus: false},
    ] as const;

    const xAxis = 345;
    const yAxis = 775;
    const barScale = 640; // 1.00 mass -> 640px (exact 1:1 proportionality!)

    // Vertical X-Axis (left) & Y-Axis (center)
    g.line([xAxis, 165, xAxis, 775], P.gloss, 2.4, intro * 0.84, false, true);
    g.tex(`\\textcolor{${P.cyan}}{X}`, xAxis, 134, 30, 'formula', {a: intro * 0.92});
    if (tXStems > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{p_X(x)}`, 225, 134, 28, 'formula', {a: tXStems * 0.92, glow: 6});
    }

    if (tArrows > 0.005) {
      g.line([yAxis, 200, yAxis, 745], P.gloss, 2.4, tArrows * 0.84, false, true);
      g.tex(`\\textcolor{${P.gold}}{Y}`, yAxis, 162, 30, 'formula', {a: tArrows * 0.92});
      g.tex(`\\textcolor{${P.gold}}{g}`, 560, 178, 32, 'formula', {a: tArrows * 0.92, glow: 8});
    }

    // Forward Mapping Arrows g: x_i -> y_j (curved Bezier streams)
    if (tArrows > 0.005) {
      const nonFocusDim = mix(1.0, 0.16, ease(tPickTarget));
      xNodes.forEach((nd, i) => {
        const tgt = yTargets[nd.target];
        const isHit = tgt.isFocus;
        const p0: Point = [xAxis + 12, nd.y];
        const p1: Point = [yAxis - 14, tgt.y];
        const bendY = (nd.y - tgt.y) * 0.18 + (i % 2 === 0 ? -18 : 18);
        const c1: Point = [mix(p0[0], p1[0], 0.36), nd.y - bendY * 0.3];
        const c2: Point = [mix(p0[0], p1[0], 0.68), tgt.y + bendY * 0.35];

        const [aGold, aGreen] = crossfade(isHit ? tBackTrace : 0);
        const arrA = tArrows * (isHit ? 0.92 : 0.58 * nonFocusDim);
        if (aGold > 0.01) {
          g.bezier(p0, c1, c2, p1, P.gold, {
            st: isHit ? 2.8 : 1.8,
            a: arrA * aGold,
            t: tArrows,
            arrow: true,
            glow: isHit ? 8 : 0,
          });
        }
        if (isHit && aGreen > 0.01) {
          g.bezier(p0, c1, c2, p1, P.green, {
            st: 3.4,
            a: arrA * aGreen,
            t: 1,
            arrow: true,
            glow: 12,
          });
        }

        // Reverse luminous back-trace beam climbing backward from y* straight to preimage x_i!
        if (isHit && tBackTrace > 0.008) {
          g.bezier(p1, c2, c1, p0, P.gold, {
            st: 4.2,
            a: tBackTrace * 0.95,
            t: tBackTrace,
            arrow: true,
            glow: 14,
          });
          if (tBackTrace > 0.02 && tBackTrace < 0.98) {
            const btPt = cubicEval(p1, c2, c1, p0, ease(tBackTrace));
            drawGlowDot(g, btPt[0], btPt[1], 6.5, P.white, {a: 0.95, glow: 14, core: P.gold, coreRatio: 0.5});
          }
        }
      });
    }

    // Discrete X dots & Exact Proportional Horizontal PMF Bars extending LEFT from xAxis
    if (tXPoints > 0.005) {
      const nonFocusDim = mix(1.0, 0.24, ease(tCluster));
      xNodes.forEach((nd, i) => {
        const isHit = nd.target === 1;
        const nodeA = tXPoints * (isHit ? 1.0 : nonFocusDim);
        const barLen = nd.p * barScale * ease(tXStems);
        const [aCyan, aGold] = crossfade(isHit ? tCluster : 0);

        // Horizontal probability mass stem (pure line + glow dot, 0 g.rect()!)
        if (tXStems > 0.008) {
          const xTip = xAxis - barLen;
          if (aCyan > 0.01) {
            g.line([xAxis, nd.y, xTip, nd.y], P.cyan, 11, nodeA * aCyan * 0.85, false, true, false, 8);
            drawGlowDot(g, xTip, nd.y, 6.0, P.cyan, {a: nodeA * aCyan, glow: 10});
          }
          if (isHit && aGold > 0.01) {
            g.line([xAxis, nd.y, xTip, nd.y], P.gold, 12, nodeA * aGold * 0.95, false, true, false, 14);
            drawGlowDot(g, xTip, nd.y, 6.5, P.gold, {a: nodeA * aGold, glow: 14});
          }
          // Smooth dual-layer crossfade numeric mass readout at left tip
          if (aCyan > 0.01) {
            safeText(g, nd.p.toFixed(2), xTip - 40, nd.y, 20, 'number', {
              color: P.lightCyan,
              a: nodeA * tXStems * aCyan * 0.88,
              font: 'mono',
            });
          }
          if (isHit && aGold > 0.01) {
            safeText(g, nd.p.toFixed(2), xTip - 40, nd.y, 20, 'number', {
              color: P.gold,
              a: nodeA * tXStems * aGold * 0.94,
              font: 'mono',
            });
          }
        }

        // Input dot on X-axis (smooth radius + dual-layer color crossfade)
        const dotR = isHit ? mix(6.5, 8.0, ease(tCluster)) : 6.5;
        if (aCyan > 0.01) {
          drawGlowDot(g, xAxis, nd.y, dotR, P.cyan, {a: nodeA * aCyan, glow: 8});
        }
        if (isHit && aGold > 0.01) {
          drawGlowDot(g, xAxis, nd.y, dotR, P.gold, {a: nodeA * aGold, glow: 14});
        }
        if (isHit && tCluster > 0.01) {
          drawRing(g, xAxis, nd.y, 17 * ease(tCluster), P.gold, {st: 2.4, a: tCluster * 0.92, glow: 10});
        }
        // Clean symbol label above-left of axis dot (smooth color crossfade, 0 hard cut)
        if (aCyan > 0.01) {
          g.tex(`\\textcolor{${P.gloss}}{${nd.lbl}}`, xAxis - 24, nd.y - 26, 21, 'formula', {
            a: nodeA * aCyan * 0.9,
          });
        }
        if (isHit && aGold > 0.01) {
          g.tex(`\\textcolor{${P.gold}}{${nd.lbl}}`, xAxis - 24, nd.y - 26, 21, 'formula', {
            a: nodeA * aGold * 0.96,
            glow: 6,
          });
        }

        // Suppress unused index warning cleanly
        void i;
      });
    }

    // Preimage Set Anchor beneath X-axis once highlighted
    if (tPreimageTag > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\{x : g(x) = y\\}}`, 285, 818, 26, 'formula', {
        a: tPreimageTag * 0.95,
        glow: 8,
      });
    }

    // Output Y Dots & Exact Additive Stacked Mass Bar growing RIGHT from yAxis at y*
    if (tArrows > 0.005) {
      yTargets.forEach(tgt => {
        const isF = tgt.isFocus;
        const ya = tArrows * (isF ? 1.0 : mix(0.82, 0.25, ease(tPickTarget)));
        drawGlowDot(g, yAxis, tgt.y, isF ? 8.5 : 6.5, isF ? P.gold : P.gloss, {a: ya, glow: isF ? 14 : 4});
        if (isF && tPickTarget > 0.01) {
          drawRing(g, yAxis, tgt.y, 20 * ease(tPickTarget), P.gold, {st: 2.8, a: tPickTarget * 0.95, glow: 14});
        }
        g.tex(
          `\\textcolor{${isF ? P.gold : P.gloss}}{${tgt.lbl}}`,
          yAxis + (isF ? 22 : 34),
          tgt.y + (isF ? -34 : 0),
          isF ? 28 : 22,
          'formula',
          {a: ya, glow: isF ? 8 : 0},
        );
      });
    }

    // Animated Detach & Exact Head-to-Tail Stacking of the 3 Preimage Masses onto y*!
    if (tStackSlide > 0.005) {
      const preHits = xNodes.filter(n => n.target === 1); // 0.14, 0.22, 0.19 -> exact sum 0.55
      const segCols = [P.cyan, P.green, P.gold] as const;
      let accX = yAxis + 14;
      preHits.forEach((nd, idx) => {
        const segLen = nd.p * barScale;
        const u = ease(clamp(tStackSlide * 1.38 - idx * 0.18));
        if (u > 0.008) {
          // Interpolate bar endpoints smoothly from its X-axis position to its exact stacked slot on Y-axis!
          const sx0 = mix(xAxis - segLen, accX, u);
          const sx1 = mix(xAxis, accX + segLen, u);
          const sy = mix(nd.y, 475, u);
          const col = segCols[idx];
          g.line([sx0, sy, sx1, sy], col, 14, clamp(u * 1.4) * 0.94, false, true, false, 12);
          // White separator tick once landed
          if (u > 0.85 && idx > 0) {
            g.line([accX, 464, accX, 486], P.white, 2.2, ease((u - 0.85) / 0.15) * 0.9);
          }
        }
        accX += segLen;
      });
      // Exact total brace & readout once stacked
      const tBr = ease(clamp((tStackSlide - 0.65) / 0.35));
      if (tBr > 0.01) {
        drawBrace(g, yAxis + 14, accX, 496, {dir: 'down', depth: 18, color: P.gold, a: tBr, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{p_Y(y)} = 0.55`, (yAxis + 14 + accX) * 0.5, 548, 26, 'formula', {
          a: tBr,
          glow: 10,
        });
      }
    }

    // ---- RIGHT EQUATION STAGE (x = 1235..1855, centered at 1545) ----
    if (tMapEq > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.gold}}{g}(\\textcolor{${P.cyan}}{X})`, 1545, 200, 40, 'formula', {
        a: clamp(tMapEq * 1.5),
        write: tMapEq,
        glow: 10,
      });
    }
    if (tAskMass > 0.005 && askOut > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{p_Y(y)} \\;=\\; ?`, 1545, 340, 38, 'formula', {
        a: clamp(tAskMass * 1.5) * askOut,
        write: tAskMass,
        glow: 10,
      });
    }
    if (eventEqIn > 0.005) {
      g.tex(
        `\\{\\textcolor{${P.gold}}{Y = y}\\} \\;\\Longleftrightarrow\\; \\{\\textcolor{${P.cyan}}{X} \\in \\{x : g(x) = y\\}\\}`,
        1545,
        340,
        25,
        'formula',
        {a: eventEqIn, glow: 8},
      );
    }
    if (tProbEq > 0.005) {
      g.tex(
        `P(\\textcolor{${P.gold}}{Y = y}) \\;=\\; P(\\textcolor{${P.cyan}}{g(X) = y})`,
        1545,
        482,
        33,
        'formula',
        {a: clamp(tProbEq * 1.5), write: tProbEq, glow: 8},
      );
    }
    if (tSumEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{p_Y(y)} \\;=\\; \\sum_{\\{x\\,:\\,g(x)=y\\}} \\textcolor{${P.cyan}}{p_X(x)}`,
        1545,
        652,
        38,
        'formula',
        {a: clamp(tSumEq * 1.5), write: tSumEq, glow: 14},
      );
    }
  },

  // =========================================================================
  // s20: Why Pointwise Matching Fails Continuously (frames=4206, maxAnimFinish<=4152)
  // =========================================================================
  s20_continuous_point_failure: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 384, 44); // "watch[384] it fail[407]"
    const tPdfX = onAt(b, 580, 68); // "smooth[580] density f_X[660]"
    const tCurveG = onAt(b, 718, 76); // "Y[718] equals g of X[802] is also continuous[853]"
    const tGhostY = onAt(b, 816, 56); // "also[834] continuous[853]"
    const tPickY = onAt(b, 949, 54); // "one[949] isolated point y[1031]"
    const tTrace = onAt(b, 1087, 118); // "trace[1087] backward along curve g[1178] to matching point x[1278]"
    const tPointEq = onAt(b, 1510, 86); // "P[1528] of Y = y equals P of X = x[1772]"
    const tPinch = onAt(b, 2272, 128); // "continuous RV[2335] ... individual point has probability zero[2537]"
    const tCoralFlash = onAt(b, 2476, 54); // "exact[2476] probability zero[2537]"
    const tZeroEq = onAt(b, 2741, 56); // "zero[2741] equals zero[2800]"
    const tZeroRing = onAt(b, 2842, 46); // "telling[2842] us nothing[2869]"
    const tNeqEq = onAt(b, 3100, 74); // "blindly[3084] set f_Y(y) = f_X(x)[3289]"
    const tStretchBands = onAt(b, 3376, 136); // "curved[3354] function stretches or squeezes horizontal widths[3548]"
    const tMoveToSets = onAt(b, 3964, 88); // "zero[3964] measure points to sets of positive probability[4123]" -> finishes 4052 <= 4152

    // Quiet top anchor
    if (tTitle > 0.005) {
      safeText(g, 'Why Pointwise Matching Fails', 960, 68, 34, 'anchor', {
        color: P.coral,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // ---- UNIFIED 3-PANEL ALIGNED COORDINATE MACHINE ----
    // Main graph y = g(x) shares exact X-coords with f_X(x) below, and exact Y-coords with f_Y(y) to its left!
    const axG = createAxes2D({
      x0: 470,
      x1: 1060,
      y0: 515,
      y1: 155,
      xRange: [0, 4],
      yRange: [0, G_MAX_Y],
    });
    const axX = createAxes2D({
      x0: 470,
      x1: 1060,
      y0: 785,
      y1: 590,
      xRange: [0, 4],
      yRange: [0, 0.58],
    });
    const yAxisX = 385;
    const yPdfMaxW = 245;
    const yPdfMaxVal = 0.56;

    // 1. Bottom-aligned f_X(x)
    drawAxes2D(g, axX, {a: intro * 0.84, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 26, axX.y0, 24, 'formula', {a: intro * 0.9});
    if (tPdfX > 0.005) {
      drawAreaUnder(g, axX, pdfXMain, 0.04, 3.96, P.cyan, {fill2: P.blue, fillAlpha: 0.22, a: tPdfX});
      drawCurve2D(g, axX, pdfXMain, {color: P.cyan, st: 3.6, a: tPdfX, t: clamp(tPdfX * 1.25), glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.px(0.55), axX.py(0.47), 28, 'formula', {a: tPdfX, glow: 8});
    }

    // 2. Main graph y = g(x)
    drawAxes2D(g, axG, {a: intro * 0.84, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axG.x1 + 26, axG.y0, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, axG.x0 - 24, axG.y1 - 24, 24, 'formula', {a: intro * 0.9});
    if (tCurveG > 0.005) {
      drawCurve2D(g, axG, gMono, {color: P.gold, st: 4.0, a: tCurveG, t: clamp(tCurveG * 1.2), glow: 12});
      g.tex(`\\textcolor{${P.gold}}{y = g(x)}`, axG.px(2.82), axG.py(4.15), 28, 'formula', {a: tCurveG, glow: 8});
    }

    // 3. Left-aligned rotated f_Y(y) (dashed unknown ghost silhouette sharing axG.py(y)!)
    if (tGhostY > 0.005) {
      g.line([yAxisX, axG.y0, yAxisX, axG.y1 - 14], P.gloss, 2.2, tGhostY * 0.85, true, true);
      drawLeftPdfBand(g, axG, yAxisX, yPdfMaxW, yPdfMaxVal, pdfYMono, 0.04, G_MAX_Y - 0.04, P.gold, {
        fillAlpha: 0.10,
        a: tGhostY * 0.88,
        strokeColor: P.gold,
        st: 2.6,
        dashed: true,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 232, axG.y1 + 26, 28, 'formula', {a: tGhostY * 0.92, glow: 6});
    }

    // ---- POINTWISE TRACE AT ISOLATED POINT y_0 = g(2.15) ----
    const x0 = 2.15;
    const y0 = gMono(x0);
    const sx0 = axG.px(x0);
    const sy0 = axG.py(y0);
    const ptDim = mix(1.0, 0.22, ease(tStretchBands));

    if (tPickY > 0.005) {
      const [aGoldPt, aCorPt] = crossfade(tCoralFlash);

      // Pinching neighborhood collapsing strictly to width = 0!
      const halfY = mix(0.42, 0.0, ease(tPinch));
      if (halfY > 0.015 && tPinch > 0.01) {
        const xLo = gMonoInv(Math.max(0.05, y0 - halfY));
        const xHi = gMonoInv(Math.min(G_MAX_Y - 0.05, y0 + halfY));
        drawLeftPdfBand(g, axG, yAxisX, yPdfMaxW, yPdfMaxVal, pdfYMono, y0 - halfY, y0 + halfY, P.coral, {
          fillAlpha: 0.44,
          a: ptDim * tPinch * aGoldPt,
          steps: 24,
        });
        drawAreaUnder(g, axX, pdfXMain, xLo, xHi, P.coral, {
          fillAlpha: 0.44,
          a: ptDim * tPinch * aGoldPt,
          steps: 24,
        });
      }

      // Pin dot at y_0 on Y-axis + horizontal/vertical backward laser tracer to x_0 (smooth crossfade)
      if (aGoldPt > 0.01) {
        drawGlowDot(g, yAxisX, sy0, 7.0, P.gold, {a: ptDim * tPickY * aGoldPt, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{y}`, yAxisX + 24, sy0 - 18, 24, 'formula', {a: ptDim * tPickY * aGoldPt});
      }
      if (aCorPt > 0.01) {
        drawGlowDot(g, yAxisX, sy0, 7.5, P.coral, {a: ptDim * tPickY * aCorPt, glow: 14});
        g.tex(`\\textcolor{${P.coral}}{y}`, yAxisX + 24, sy0 - 18, 24, 'formula', {a: ptDim * tPickY * aCorPt});
      }

      if (tTrace > 0.005) {
        const uH = ease(clamp(tTrace * 2.0));
        const uV = ease(clamp((tTrace - 0.45) / 0.55));
        const fYWidth = clamp(pdfYMono(y0) / yPdfMaxVal) * yPdfMaxW;
        const paintLaser = (col: string, layerA: number) => {
          if (layerA <= 0.01) return;
          g.line([yAxisX, sy0, mix(yAxisX, sx0, uH), sy0], col, 2.8, layerA * 0.92, false, true, true, 10);
          g.line([yAxisX, sy0, yAxisX - fYWidth, sy0], col, 3.2, layerA * tPickY, false, true, false, 12);
          if (uH > 0.92) {
            drawRing(g, sx0, sy0, 11, col, {st: 2.4, a: layerA * ease((uH - 0.92) / 0.08), glow: 10});
          }
          if (uV > 0.01) {
            const curY = mix(sy0, axX.y0, uV);
            g.line([sx0, sy0, sx0, curY], col, 2.8, layerA * 0.92, false, true, true, 10);
            if (uV > 0.85) {
              const da = layerA * ease((uV - 0.85) / 0.15);
              const syFx = axX.py(pdfXMain(x0));
              g.line([sx0, axX.y0, sx0, syFx], col, 3.4, da, false, true, false, 12);
              drawGlowDot(g, sx0, axX.y0, 6.5, col, {a: da, glow: 12});
              g.tex(`\\textcolor{${col}}{x}`, sx0, axX.y0 + 30, 24, 'formula', {a: da});
            }
          }
        };
        paintLaser(P.gold, ptDim * aGoldPt);
        paintLaser(P.coral, ptDim * aCorPt);
      }
    }

    // ---- EXACT WIDTH DISTORTION COMPARISON (Flat Slope vs Steep Slope on SEG 09!) ----
    if (tStretchBands > 0.005) {
      const aS = tStretchBands;
      // Flat band: x in [0.45, 0.95] (dx = 0.50 -> dy = 0.314, SQUEEZED!)
      // Steep band: x in [2.85, 3.35] (dx = 0.50 -> dy = 0.842, 2.68x STRETCHED!)
      const bands = [
        {xA: 0.45, xB: 0.95, col: P.green, tag: 'Squeezed'},
        {xA: 2.85, xB: 3.35, col: P.coral, tag: 'Stretched'},
      ] as const;

      bands.forEach(bd => {
        const yA = gMono(bd.xA);
        const yB = gMono(bd.xB);
        const pxA = axG.px(bd.xA);
        const pxB = axG.px(bd.xB);
        const pyA = axG.py(yA);
        const pyB = axG.py(yB);

        // Input dx band on f_X(x)
        drawAreaUnder(g, axX, pdfXMain, bd.xA, bd.xB, bd.col, {
          fillAlpha: 0.48,
          a: aS,
          lineColor: bd.col,
          st: 2.4,
          steps: 24,
        });
        // Vertical projection shaft up to curve
        drawQuadBand(g, pxA, pyB, pxB, axG.y0, {fill: bd.col, fillAlpha: 0.14, a: aS});
        // Horizontal projection shaft left onto Y-axis
        drawQuadBand(g, yAxisX, pyB, pxA, pyA, {fill: bd.col, fillAlpha: 0.16, a: aS});
        // Exact mapped dy band on f_Y(y)
        drawLeftPdfBand(g, axG, yAxisX, yPdfMaxW, yPdfMaxVal, pdfYMono, yA, yB, bd.col, {
          fillAlpha: 0.52,
          a: aS,
          strokeColor: bd.col,
          st: 2.6,
          steps: 24,
        });
        // Vertical bar on Y-axis highlighting exact mapped width dy
        g.line([yAxisX, pyA, yAxisX, pyB], bd.col, 6.0, aS * 0.96, false, true, false, 10);
        // Horizontal bar on X-axis showing EQUAL input widths dx
        g.line([pxA, axX.y0, pxB, axX.y0], bd.col, 5.5, aS * 0.96, false, true, false, 10);
      });
      safeText(g, 'Equal Inputs → Unequal Outputs', 765, 838, 22, 'anchor', {
        color: P.gold,
        a: aS * 0.92,
        weight: 700,
      });
    }

    // ---- RIGHT ALGEBRAIC STAGE (x = 1150..1860, centered at 1505) ----
    if (tPointEq > 0.005) {
      g.tex(
        `P(\\textcolor{${P.gold}}{Y = y}) \\;=\\; P(\\textcolor{${P.cyan}}{X = x})`,
        1505,
        220,
        36,
        'formula',
        {a: clamp(tPointEq * 1.5), write: tPointEq, glow: 8},
      );
    }
    if (tZeroEq > 0.005) {
      g.tex(`\\textcolor{${P.coral}}{0 \\;=\\; 0}`, 1505, 348, 52, 'formula', {
        a: clamp(tZeroEq * 1.5),
        write: tZeroEq,
        glow: 14,
      });
      if (tZeroRing > 0.005) {
        g.path(ellipsePts(1505, 348, 98, 52, 0, Math.PI * 2, 56), P.coral, 2.8, tZeroRing * 0.88, false, false, 12);
        safeText(g, 'Zero Information', 1505, 446, 24, 'anchor', {
          color: P.coral,
          a: tZeroRing * 0.94,
          weight: 700,
        });
      }
    }
    if (tNeqEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} \\;\\textcolor{${P.coral}}{\\neq}\\; \\textcolor{${P.cyan}}{f_X(x)}`,
        1505,
        568,
        42,
        'formula',
        {a: clamp(tNeqEq * 1.5), write: tNeqEq, glow: 12},
      );
    }
    if (tMoveToSets > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{\\text{Point }(0)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\text{Set }(P > 0)}`,
        1505,
        718,
        32,
        'formula',
        {a: clamp(tMoveToSets * 1.5), write: tMoveToSets, glow: 12},
      );
    }
  },

  // =========================================================================
  // s21: Conserving Mass Over Intervals (frames=4017, maxAnimFinish<=3963)
  // =========================================================================
  s21_interval_mass_conservation: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 422, 44); // "genuine[422] interval[451]"
    const tStripOpen = onAt(b, 320, 110); // "point[320] y -> interval y to y+delta[658]"
    const tDeltaBrace = onAt(b, 565, 56); // "from[565] y to y plus delta[658]"
    const tPosEq = onAt(b, 755, 76); // "probability[755] ... strictly positive[972]"
    const tPullBack = onAt(b, 1140, 125); // "Pull[1140] target strip backward through g[1333] ... preimage[1468]"
    const tSamples = onAt(b, 1577, 175); // "Every sample[1577] pushing Y into strip must start in preimage[1844]"
    const tConserveEq = onAt(b, 1988, 92); // "mass strictly conserved[2030]: area under f_Y matches f_X[2333]"
    const tSlopeSteep = onAt(b, 2694, 155); // "Steep[2694] slopes stretch intervals wide and lower density[2860]"
    const tSteepTag = onAt(b, 2719, 48);
    const tSlopeFlat = onAt(b, 2920, 165); // "flat[2932] slopes squeeze mass tight and raise density[3098]"
    const tFlatTag = onAt(b, 2953, 48);

    // Phase Handoff into Folded Curve Complication & Semi-Infinite Pivot Preview (SEG 09-10)
    const [monoOut, foldIn] = phaseSwap(onAt(b, 3193, 62)); // "Yet[3193] juggling tiny warped strips grows awkward..."
    const tFoldRays = onAt(b, 3367, 92); // "whenever g[3386] bends or folds over itself[3488]"
    const tRayPreview = onAt(b, 3835, 96); // "big[3854] semi infinite intervals[3941]" -> finishes 3931 <= 3963
    const tRayFormula = onAt(b, 3854, 68); // finishes 3922 <= 3963

    if (tTitle > 0.005) {
      safeText(g, 'Interval Mass Conservation', 960, 68, 34, 'anchor', {
        color: P.green,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    const axG = createAxes2D({
      x0: 470,
      x1: 1060,
      y0: 515,
      y1: 155,
      xRange: [0, 4],
      yRange: [0, G_MAX_Y],
    });
    const axX = createAxes2D({
      x0: 470,
      x1: 1060,
      y0: 785,
      y1: 590,
      xRange: [0, 4],
      yRange: [0, 0.58],
    });
    const yAxisX = 385;
    const yPdfMaxW = 245;
    const yPdfMaxVal = 0.56;

    // ---- PHASE 1 (f = 0..3225): Exact Conserved Strip Pullback + Live Slope Slider ----
    if (intro > 0.005 && monoOut > 0.005) {
      const a1 = intro * monoOut;

      // Live input interval center slides from mid (1.80) -> steep right (2.95) -> flat left (0.80)
      const xMidSteep = mix(1.80, 2.95, ease(tSlopeSteep));
      const xCenter = mix(xMidSteep, 0.80, ease(tSlopeFlat));
      const halfDx = mix(0.01, 0.28, ease(tStripOpen));
      const x1 = xCenter - halfDx;
      const x2 = xCenter + halfDx;
      const y1 = gMono(x1);
      const y2 = gMono(x2);
      const exactMass = integrate1D(pdfXMain, x1, x2, 32);

      // Axes & base curves
      drawAxes2D(g, axX, {a: a1 * 0.84, gridAlpha: 0});
      drawAreaUnder(g, axX, pdfXMain, 0.04, 3.96, P.cyan, {fill2: P.blue, fillAlpha: 0.16, a: a1});
      drawCurve2D(g, axX, pdfXMain, {color: P.cyan, st: 3.4, a: a1, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.px(0.42), axX.py(0.49), 26, 'formula', {a: a1 * 0.9});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 26, axX.y0, 24, 'formula', {a: a1 * 0.9});

      drawAxes2D(g, axG, {a: a1 * 0.84, gridAlpha: 0});
      drawCurve2D(g, axG, gMono, {color: P.gold, st: 3.8, a: a1, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{y = g(x)}`, axG.px(2.86), axG.py(4.22), 26, 'formula', {a: a1 * 0.9});
      g.tex(`\\textcolor{${P.gold}}{y}`, axG.x0 - 24, axG.y1 - 24, 24, 'formula', {a: a1 * 0.9});

      g.line([yAxisX, axG.y0, yAxisX, axG.y1 - 14], P.gloss, 2.2, a1 * 0.85, true, true);
      drawLeftPdfBand(g, axG, yAxisX, yPdfMaxW, yPdfMaxVal, pdfYMono, 0.04, G_MAX_Y - 0.04, P.gold, {
        fillAlpha: 0.14,
        a: a1,
        strokeColor: P.gold,
        st: 3.2,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 212, axG.y1 + 24, 26, 'formula', {a: a1 * 0.9});

      // Shaded Target Strip [y_1, y_2] on f_Y(y)
      const py1 = axG.py(y1);
      const py2 = axG.py(y2);
      const px1 = axG.px(x1);
      const px2 = axG.px(x2);

      if (tStripOpen > 0.01) {
        drawLeftPdfBand(g, axG, yAxisX, yPdfMaxW, yPdfMaxVal, pdfYMono, y1, y2, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.58,
          a: a1 * tStripOpen,
          strokeColor: P.white,
          st: 2.6,
          glow: 12,
          steps: 28,
        });
        g.line([yAxisX, py1, yAxisX, py2], P.gold, 5.5, a1 * tStripOpen, false, true, false, 12);

        if (tDeltaBrace > 0.005) {
          drawVerticalBrace(g, yAxisX + 8, py2, py1, {
            side: 'right',
            depth: 14,
            color: P.gold,
            a: a1 * tDeltaBrace,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.gold}}{\\delta}`, yAxisX + 42, (py1 + py2) * 0.5, 24, 'formula', {
            a: a1 * tDeltaBrace,
            glow: 6,
          });
        }
      }

      // Pulling Strip Backward Through y = g(x) onto Exact Preimage [x_1, x_2]
      if (tPullBack > 0.005) {
        const uH = ease(clamp(tPullBack * 2.0));
        const uV = ease(clamp((tPullBack - 0.44) / 0.56));

        // Horizontal projection shaft from Y-axis to curve g
        drawQuadBand(g, yAxisX, py2, mix(yAxisX, px2, uH), py1, {
          fill: P.gold,
          fillAlpha: 0.16,
          a: a1 * uH,
        });
        g.line([yAxisX, py2, mix(yAxisX, px2, uH), py2], P.gold, 2.0, a1 * uH * 0.85, false, false, true);
        g.line([yAxisX, py1, mix(yAxisX, px1, uH), py1], P.gold, 2.0, a1 * uH * 0.85, false, false, true);

        // Vertical projection shaft dropping down onto f_X(x)
        if (uV > 0.01) {
          const yDrop = mix(py1, axX.y0, uV);
          drawQuadBand(g, px1, py2, px2, Math.min(axG.y0, yDrop), {
            fill: P.green,
            fillAlpha: 0.16,
            a: a1 * uV,
          });
          g.line([px1, py1, px1, yDrop], P.green, 2.2, a1 * uV * 0.88, false, false, true);
          g.line([px2, py2, px2, yDrop], P.green, 2.2, a1 * uV * 0.88, false, false, true);

          if (uV > 0.55) {
            const aAreaX = a1 * ease((uV - 0.55) / 0.45);
            drawAreaUnder(g, axX, pdfXMain, x1, x2, P.green, {
              fill2: P.cyan,
              fillAlpha: 0.58,
              a: aAreaX,
              lineColor: P.white,
              st: 2.6,
              glow: 12,
              steps: 28,
            });
            g.line([px1, axX.y0, px2, axX.y0], P.green, 5.5, aAreaX, false, true, false, 12);
            drawBrace(g, px1, px2, axX.y0 + 12, {dir: 'down', depth: 15, color: P.green, a: aAreaX, glow: 8});
            g.tex(`\\textcolor{${P.green}}{[x_1, x_2]}`, (px1 + px2) * 0.5, axX.y0 + 52, 23, 'formula', {
              a: aAreaX,
              glow: 6,
            });
          }
        }
      }

      // Luminous probability particles flowing from [x_1, x_2] through g(x) into [y_1, y_2]!
      if (tSamples > 0.005 && tSamples < 0.995) {
        for (let k = 0; k < 6; k++) {
          const frac = (k + 0.5) / 6;
          const xk = mix(x1, x2, frac);
          const yk = gMono(xk);
          const u = clamp(tSamples * 1.25 - k * 0.05);
          if (u > 0.01 && u < 0.99) {
            const sx = axG.px(xk);
            const syCurve = axG.py(yk);
            const syStart = axX.py(pdfXMain(xk) * 0.5);
            const px = u < 0.5 ? sx : mix(sx, yAxisX - 28, (u - 0.5) * 2);
            const py = u < 0.5 ? mix(syStart, syCurve, u * 2) : syCurve;
            drawGlowDot(g, px, py, 5.5, u < 0.5 ? P.green : P.gold, {
              a: a1 * Math.sin(u * Math.PI),
              glow: 12,
            });
          }
        }
      }

      // Right Stage: Positive Probability, Area Conservation & Exact Live Readout
      if (tPosEq > 0.005) {
        g.tex(
          `P(\\textcolor{${P.gold}}{y \\le Y \\le y+\\delta}) \\;>\\; \\textcolor{${P.green}}{0}`,
          1505,
          210,
          34,
          'formula',
          {a: a1 * clamp(tPosEq * 1.5), write: tPosEq, glow: 8},
        );
      }
      if (tConserveEq > 0.005) {
        g.tex(
          `\\int_{y}^{y+\\delta} \\textcolor{${P.gold}}{f_Y(u)}\\,du \\;=\\; \\int_{x_1}^{x_2} \\textcolor{${P.green}}{f_X(x)}\\,dx`,
          1505,
          355,
          32,
          'formula',
          {a: a1 * clamp(tConserveEq * 1.5), write: tConserveEq, glow: 12},
        );
        // Exact live equal-area readout (both numerically identical!)
        g.tex(
          `\\textcolor{${P.gold}}{${exactMass.toFixed(3)}} \\;=\\; \\textcolor{${P.green}}{${exactMass.toFixed(3)}}`,
          1505,
          470,
          36,
          'formula',
          {a: a1 * tConserveEq * 0.95, glow: 10},
        );
      }

      if (tSteepTag > 0.005) {
        g.tex(
          `\\text{Steep } g' \\;\\Rightarrow\\; \\text{Wide } \\delta,\\; \\textcolor{${P.coral}}{\\text{Low } f_Y}`,
          1505,
          605,
          27,
          'formula',
          {a: a1 * clamp(tSteepTag * 1.5), write: tSteepTag, glow: 8},
        );
      }
      if (tFlatTag > 0.005) {
        g.tex(
          `\\text{Flat } g' \\;\\Rightarrow\\; \\text{Tight } \\delta,\\; \\textcolor{${P.green}}{\\text{High } f_Y}`,
          1505,
          705,
          27,
          'formula',
          {a: a1 * clamp(tFlatTag * 1.5), write: tFlatTag, glow: 8},
        );
      }
    }

    // ---- PHASE 2 (f = 3230..3963): Folded Curve Hazard -> Semi-Infinite Ray Pivot ----
    if (foldIn > 0.005) {
      const a2 = foldIn;
      const axFold = createAxes2D({
        x0: 210,
        x1: 1080,
        y0: 710,
        y1: 200,
        xRange: [0, 4],
        yRange: [0, 4.4],
      });
      drawAxes2D(g, axFold, {a: a2 * 0.88, gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axFold.x1 + 26, axFold.y0, 26, 'formula', {a: a2 * 0.9});
      g.tex(`\\textcolor{${P.gold}}{y}`, axFold.x0 - 24, axFold.y1 - 24, 26, 'formula', {a: a2 * 0.9});

      drawCurve2D(g, axFold, gFold, {color: P.gold, st: 4.2, a: a2, glow: 12, steps: 140});
      g.tex(`\\textcolor{${P.gold}}{y = g(x)}`, axFold.px(3.38), axFold.py(3.85), 28, 'formula', {a: a2, glow: 8});

      // Tiny strip [1.62, 1.88] intersects folded curve in 3 disjoint warped preimages!
      const stripLo = 1.62;
      const stripHi = 1.88;
      const stripDim = mix(1.0, 0.25, ease(tRayPreview));
      if (tFoldRays > 0.005) {
        const pyHi = axFold.py(stripHi);
        const pyLo = axFold.py(stripLo);
        drawQuadBand(g, axFold.x0, pyHi, axFold.x1, pyLo, {
          fill: P.coral,
          fillAlpha: 0.20,
          a: a2 * tFoldRays * stripDim,
        });
        g.line([axFold.x0, pyHi, axFold.x1, pyHi], P.coral, 2.0, a2 * tFoldRays * stripDim * 0.85, false, false, true);
        g.line([axFold.x0, pyLo, axFold.x1, pyLo], P.coral, 2.0, a2 * tFoldRays * stripDim * 0.85, false, false, true);

        const segs = findBandIntervals(gFold, 0, 4, stripLo, stripHi, 220);
        segs.forEach(([xa, xb]) => {
          const pxa = axFold.px(xa);
          const pxb = axFold.px(xb);
          drawQuadBand(g, pxa, pyLo, pxb, axFold.y0, {
            fill: P.coral,
            fillAlpha: 0.26,
            a: a2 * tFoldRays * stripDim,
          });
          g.line([pxa, axFold.y0, pxb, axFold.y0], P.coral, 6.0, a2 * tFoldRays * stripDim, false, true, false, 10);
        });
        safeText(g, 'Folded Map: Multiple Warped Strips', 1500, 320, 26, 'anchor', {
          color: P.coral,
          a: a2 * tFoldRays * stripDim * 0.94,
          weight: 700,
        });
      }

      // Clean Mechanical Pivot Preview: Semi-Infinite Ray (-inf, y]
      if (tRayPreview > 0.005) {
        const yCut = 1.88;
        const pyCut = axFold.py(yCut);
        const yBotAnim = mix(pyCut, axFold.y0, ease(tRayPreview));
        drawQuadBand(g, axFold.x0, pyCut, axFold.x1, yBotAnim, {
          fill: P.gold,
          fillAlpha: 0.14,
          a: a2 * tRayPreview,
        });
        g.line([axFold.x0, pyCut, axFold.x0, yBotAnim], P.gold, 6.0, a2 * tRayPreview, false, true, false, 14);
        g.line([axFold.x0, pyCut, axFold.x1, pyCut], P.gold, 2.8, a2 * tRayPreview * 0.94, false, true, false, 10);
        g.tex(`\\textcolor{${P.gold}}{y}`, axFold.x0 - 30, pyCut, 26, 'formula', {a: a2 * tRayPreview});
      }

      if (tRayFormula > 0.005) {
        safeText(g, 'Mechanical Pivot', 1500, 455, 28, 'anchor', {
          color: P.gold,
          a: a2 * tRayFormula * 0.96,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.gold}}{(-\\infty,\\; y]}`, 1500, 560, 48, 'formula', {
          a: a2 * clamp(tRayFormula * 1.5),
          write: tRayFormula,
          glow: 14,
        });
      }
    }
  },

  // =========================================================================
  // s22: The Big-Interval CDF Pivot (frames=3994, maxAnimFinish<=3940)
  // =========================================================================
  s22_big_interval_cdf_pivot: (g, b) => {
    const intro = b.intro(0.6);
    const tAnchorInf = onAt(b, 209, 145); // "anchor[209] left endpoint permanently at minus infinity[360]"
    const tRayLabel = onAt(b, 512, 56); // "ray[512] of all y <= threshold y[720]"
    const tCdfTitle = onAt(b, 1021, 44); // "CDF[1034]"
    const tCdfEq = onAt(b, 997, 86); // "CDF[1034] capital F sub Y of y[1177]"
    const tEventEq = onAt(b, 1667, 88); // "event[1667] Y <= y matches event g(X) <= y[1948]"
    const tCeiling = onAt(b, 2040, 88); // "horizontal[2053] ceiling at height y across curve g[2203]"
    const tCollectSub = onAt(b, 2221, 78); // "collect[2252] every x sitting beneath it[2365]"
    const tDropPreimage = onAt(b, 2424, 92); // "preimage[2424] region on x axis[2516]"
    const tShadeX = onAt(b, 2918, 92); // "integrate[2918] f_X across that region[3034]"
    const tIntEq = onAt(b, 2936, 94); // "f_X across region -> F_Y(y)[3194]"
    const tDiffArrow = onAt(b, 3443, 62); // "only[3443] one calculus move remains[3511]"
    const tDiffEq = onAt(b, 3584, 96); // "Differentiate[3584] F_Y wrt y to recover f_Y(y)[3924]" -> finishes 3680 <= 3940

    if (tCdfTitle > 0.005) {
      safeText(g, 'The Big-Interval CDF Pivot', 960, 68, 34, 'anchor', {
        color: P.gold,
        a: tCdfTitle * 0.96,
        weight: 700,
      });
    }

    // ---- LEFT UNIFIED STAGE: Upper y = g(x) + Lower f_X(x) Sharing Exact x in [0, 4] ----
    const axG = createAxes2D({
      x0: 215,
      x1: 1085,
      y0: 495,
      y1: 145,
      xRange: [0, 4],
      yRange: [0, 4.4],
    });
    const axX = createAxes2D({
      x0: 215,
      x1: 1085,
      y0: 780,
      y1: 580,
      xRange: [0, 4],
      yRange: [0, 0.58],
    });

    const yThresh = 1.72;
    const pyThresh = axG.py(yThresh);
    const subIntervals = findSublevelIntervals(gFold, 0, 4, yThresh, 200);

    // Upper graph axes & folded curve y = g(x)
    drawAxes2D(g, axG, {a: intro * 0.86, gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axG.x1 + 26, axG.y0, 26, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, axG.x0 - 24, axG.y1 - 22, 26, 'formula', {a: intro * 0.9});
    drawCurve2D(g, axG, gFold, {color: P.gold, st: 3.8, a: intro * 0.86, t: clamp(intro * 1.4), glow: 10, steps: 140});
    g.tex(`\\textcolor{${P.gold}}{y = g(x)}`, axG.px(3.38), axG.py(3.92), 28, 'formula', {a: intro * 0.9, glow: 8});

    // Stretching Tiny Floating Strip on Y-Axis into Semi-Infinite Ray (-inf, y]!
    const yLowerVal = mix(1.30, 0.0, ease(tAnchorInf));
    const pyLower = mix(axG.py(yLowerVal), axG.y0 + 34, ease(tAnchorInf));
    g.line([axG.x0, pyThresh, axG.x0, pyLower], P.gold, 6.5, intro * 0.98, tAnchorInf > 0.7, true, false, 14);
    drawGlowDot(g, axG.x0, pyThresh, 7.0, P.gold, {a: intro, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{y}`, axG.x0 - 34, pyThresh, 28, 'formula', {a: intro, glow: 8});

    if (tAnchorInf > 0.5) {
      const infA = ease((tAnchorInf - 0.5) / 0.5);
      g.tex(`\\textcolor{${P.gold}}{-\\infty}`, axG.x0 - 44, axG.y0 + 28, 24, 'formula', {a: infA, glow: 6});
    }
    if (tRayLabel > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{Y \\le y}`, axG.x0 - 68, (pyThresh + axG.y0) * 0.5, 25, 'formula', {
        a: tRayLabel * 0.95,
        glow: 8,
      });
    }

    // Horizontal Ceiling at Height y Across Curve g + Sublevel Highlighting {x : g(x) <= y}
    if (tCeiling > 0.005) {
      const xReach = mix(axG.x0, axG.x1, ease(tCeiling));
      drawQuadBand(g, axG.x0, pyThresh, xReach, axG.y0, {
        fill: P.gold,
        fillAlpha: 0.10,
        a: tCeiling,
      });
      g.line([axG.x0, pyThresh, xReach, pyThresh], P.gold, 3.0, tCeiling * 0.96, false, true, true, 12);
    }

    // Highlight EVERY curve segment of g(x) sitting beneath the ceiling in radiant emerald!
    if (tCollectSub > 0.005) {
      subIntervals.forEach(([xa, xb]) => {
        drawCurve2D(g, axG, gFold, {
          color: P.green,
          st: 5.0,
          a: tCollectSub * 0.98,
          xMin: xa,
          xMax: xb,
          glow: 14,
          steps: 48,
        });
        // Glowing intersection rings where curve meets ceiling
        if (xa > 0.02) {
          drawGlowDot(g, axG.px(xa), pyThresh, 6.0, P.green, {a: tCollectSub, glow: 12});
        }
        if (xb < 3.98) {
          drawGlowDot(g, axG.px(xb), pyThresh, 6.0, P.green, {a: tCollectSub, glow: 12});
        }
      });
    }

    // Lower aligned f_X(x) axes & curve
    drawAxes2D(g, axX, {a: intro * 0.86, gridAlpha: 0});
    drawAreaUnder(g, axX, pdfXMain, 0.04, 3.96, P.cyan, {fill2: P.blue, fillAlpha: 0.16, a: intro});
    drawCurve2D(g, axX, pdfXMain, {color: P.cyan, st: 3.4, a: intro, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.px(3.55), axX.py(0.46), 28, 'formula', {a: intro * 0.92, glow: 6});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 26, axX.y0, 26, 'formula', {a: intro * 0.9});

    // Projecting exact preimage sub-intervals {x : g(x) <= y} down onto X-axis & integrating f_X!
    if (tDropPreimage > 0.005) {
      const yCur = mix(pyThresh, axX.y0, ease(tDropPreimage));
      subIntervals.forEach(([xa, xb]) => {
        const pxa = axG.px(xa);
        const pxb = axG.px(xb);
        // Translucent vertical emerald curtains connecting g(x) <= y straight to f_X(x)
        drawQuadBand(g, pxa, pyThresh, pxb, Math.min(axG.y0, yCur), {
          fill: P.green,
          fillAlpha: 0.16,
          a: tDropPreimage,
        });
        if (xa > 0.02) {
          g.line([pxa, pyThresh, pxa, yCur], P.green, 2.0, tDropPreimage * 0.85, false, false, true);
        }
        if (xb < 3.98) {
          g.line([pxb, pyThresh, pxb, yCur], P.green, 2.0, tDropPreimage * 0.85, false, false, true);
        }
        if (tDropPreimage > 0.65) {
          const barA = ease((tDropPreimage - 0.65) / 0.35);
          g.line([pxa, axX.y0, pxb, axX.y0], P.green, 6.5, barA, false, true, false, 14);
        }
        if (tShadeX > 0.005) {
          drawAreaUnder(g, axX, pdfXMain, xa, xb, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.56,
            a: tShadeX,
            lineColor: P.green,
            st: 2.8,
            glow: 12,
            steps: 36,
          });
        }
      });

      g.tex(`\\textcolor{${P.green}}{\\{x : g(x) \\le y\\}}`, 650, 834, 27, 'formula', {
        a: tDropPreimage * 0.96,
        glow: 10,
      });
    }

    // ---- RIGHT ALGEBRAIC PROGRESSION STAGE (x = 1170..1860, centered at 1515) ----
    if (tCdfEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} \\;=\\; P(\\textcolor{${P.gold}}{Y \\le y})`,
        1515,
        205,
        38,
        'formula',
        {a: clamp(tCdfEq * 1.5), write: tCdfEq, glow: 10},
      );
    }
    if (tEventEq > 0.005) {
      g.tex(
        `\\{\\textcolor{${P.gold}}{Y \\le y}\\} \\;\\Longleftrightarrow\\; \\{\\textcolor{${P.green}}{g(X) \\le y}\\}`,
        1515,
        335,
        32,
        'formula',
        {a: clamp(tEventEq * 1.5), write: tEventEq, glow: 10},
      );
    }
    if (tIntEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} \\;=\\; \\int_{\\{x\\,:\\,g(x)\\le y\\}} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1515,
        482,
        34,
        'formula',
        {a: clamp(tIntEq * 1.5), write: tIntEq, glow: 12},
      );
    }
    if (tDiffArrow > 0.005) {
      g.line([1515, 548, 1515, mix(548, 636, ease(tDiffArrow))], P.green, 3.2, tDiffArrow * 0.95, true, true, false, 10);
      g.tex(`\\textcolor{${P.green}}{\\tfrac{d}{dy}}`, 1565, 592, 26, 'formula', {a: tDiffArrow, glow: 8});
    }
    if (tDiffEq > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} \\;=\\; \\frac{d}{dy}\\,\\textcolor{${P.gold}}{F_Y(y)}`,
        1515,
        712,
        44,
        'formula',
        {a: clamp(tDiffEq * 1.5), write: tDiffEq, glow: 14},
      );
    }
  },

  // =========================================================================
  // s23: The Universal Two-Step Cookbook Procedure (frames=3797, maxAnimFinish<=3743)
  // =========================================================================
  s23_universal_two_step_recipe: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 179, 44); // "universal[179] two step cookbook procedure[296]"

    // Phase 1: Live Two-Stage CDF-to-PDF Machine (SEG 01-06)
    const tStep1Hdr = onAt(b, 373, 46); // "Step[373] One[374]"
    const tStep1Eq = onAt(b, 451, 86); // "cumulative[451] distribution F_Y(y) = P(g(X) <= y)[808]"
    const tSinglePt = onAt(b, 1271, 46); // "evaluating[1271] it at one single isolated number y[1432]"
    const tSingleNo = onAt(b, 1343, 44); // "single[1343] isolated number"
    const tSingleFade = offAt(b, 1495, 38); // Fade out single-point warning right as full curve sweeps
    const tFullSweep = onAt(b, 1502, 215); // "derive[1502] entire function F_Y(y) across every real y[1837]"
    const tAllRealBrace = onAt(b, 1692, 56); // "every[1692] real number y[1763]"
    const tStep2Hdr = onAt(b, 1907, 46); // "Step[1907] Two[1916]"
    const tStep2Eq = onAt(b, 1969, 76); // "differentiate[1969] ... extract density f_Y(y)[2288]"
    const tTangentGlide = onAt(b, 1995, 295); // Live tangent-slope ruler plotting f_Y(y) in real time (finishes 2290)

    // Phase Handoff into Phase 2: Universality Showcase (4 curve types + automatic handling!)
    const [machineOut, univIn] = phaseSwap(onAt(b, 2595, 62)); // after "fragile one line shortcut formulas[2606]"
    const tMiniInc = onAt(b, 2880, 52); // "increasing[2880]"
    const tMiniDec = onAt(b, 2933, 52); // "decreasing[2933]"
    const tMiniFold = onAt(b, 2976, 52); // "folded[2976]"
    const tMiniMulti = onAt(b, 3028, 56); // "multi[3028] variable maps[3076]"
    const tAutoCut = onAt(b, 3143, 44); // "Boundary[3143] cutoffs[3157]"
    const tAutoFlip = onAt(b, 3209, 44); // "sign[3209] flips[3211]"
    const tAutoPiece = onAt(b, 3253, 44); // "piecewise[3253] splits[3277]"
    const tMasterGlow = onAt(b, 3564, 72); // "two[3542] lines ... master engine of Section 4.1[3742]" -> finishes 3636 <= 3743

    if (tTitle > 0.005) {
      safeText(g, 'Universal Two-Step Method', 960, 66, 34, 'anchor', {
        color: P.gold,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // ---- PHASE 1 (f = 0..2625): Two-Stage Living CDF-to-PDF Engine ----
    if (intro > 0.005 && machineOut > 0.005) {
      const a1 = intro * machineOut;

      // Left Stage 1: Full-Axis CDF F_Y(y)
      const axCdf = createAxes2D({
        x0: 145,
        x1: 865,
        y0: 715,
        y1: 325,
        xRange: [-0.8, 5.5],
        yRange: [0, 1.15],
      });

      if (tStep1Hdr > 0.005) {
        safeText(g, 'Step 1 · Compute Full CDF', 505, 146, 26, 'anchor', {
          color: P.gold,
          a: a1 * tStep1Hdr * 0.96,
          weight: 700,
        });
      }
      if (tStep1Eq > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{F_Y(y)} \\;=\\; P(Y \\le y) \\;=\\; P(\\textcolor{${P.cyan}}{g(X)} \\le y)`,
          505,
          224,
          31,
          'formula',
          {a: a1 * clamp(tStep1Eq * 1.5), write: tStep1Eq, glow: 10},
        );
      }

      drawAxes2D(g, axCdf, {a: a1 * Math.max(0.4, tStep1Hdr) * 0.88, gridAlpha: 0, yTicks: [1]});
      g.tex(`\\textcolor{${P.gold}}{y}`, axCdf.x1 + 24, axCdf.y0, 24, 'formula', {a: a1 * 0.9});
      g.line([axCdf.x0, axCdf.py(1), axCdf.x1, axCdf.py(1)], P.axis, 1.4, a1 * 0.55, false, false, true);

      // Anti-pattern warning: single isolated number y_0 (SEG 04)
      if (tSinglePt > 0.005 && tSingleFade > 0.005) {
        const aS = a1 * tSinglePt * tSingleFade;
        const yOne = 1.9;
        const pxOne = axCdf.px(yOne);
        const pyOne = axCdf.py(cdfYMono(yOne));
        drawGlowDot(g, pxOne, pyOne, 8.0, P.coral, {a: aS, glow: 14});
        g.line([pxOne, axCdf.y0, pxOne, pyOne], P.coral, 2.0, aS * 0.78, false, false, true);
        if (tSingleNo > 0.005) {
          drawCross(g, pxOne, pyOne, 22, P.coral, {st: 3.0, a: aS * tSingleNo, glow: 10});
          safeText(g, 'Not One Number!', pxOne + 145, pyOne - 22, 23, 'anchor', {
            color: P.coral,
            a: aS * tSingleNo * 0.96,
            weight: 700,
          });
        }
      }

      // Full-Axis CDF Sweep Across All Real y in [-0.8, 5.5] (flat 0 -> active rise -> flat 1)
      if (tFullSweep > 0.005) {
        drawCurve2D(g, axCdf, cdfYMono, {
          color: P.gold,
          st: 4.4,
          a: a1 * clamp(tFullSweep * 1.4),
          t: ease(tFullSweep),
          glow: 14,
          steps: 140,
        });

        // Subtle active support boundary ticks at y = 0 and y = 4.8
        const x0Px = axCdf.px(0);
        const xMaxPx = axCdf.px(G_MAX_Y);
        g.line([x0Px, axCdf.y0 - 8, x0Px, axCdf.y0 + 8], P.gold, 2.2, a1 * tFullSweep * 0.85);
        g.line([xMaxPx, axCdf.y0 - 8, xMaxPx, axCdf.y0 + 8], P.gold, 2.2, a1 * tFullSweep * 0.85);

        if (tAllRealBrace > 0.005) {
          drawBrace(g, axCdf.x0 + 10, axCdf.x1 - 10, axCdf.y0 + 22, {
            dir: 'down',
            depth: 18,
            color: P.gold,
            a: a1 * tAllRealBrace * 0.9,
            glow: 8,
          });
          g.tex(`\\textcolor{${P.gold}}{\\forall\\, y \\in \\mathbb{R}}`, 505, axCdf.y0 + 74, 28, 'formula', {
            a: a1 * tAllRealBrace,
            glow: 8,
          });
        }
      }

      // Curved Bridge Arrow from Step 1 CDF to Step 2 PDF
      if (tStep2Hdr > 0.005) {
        drawCalloutArc(g, [890, 505], [1032, 505], {
          bend: -0.26,
          color: P.green,
          st: 3.2,
          a: a1 * tStep2Hdr * 0.95,
          t: tStep2Hdr,
          arrow: true,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.green}}{\\frac{d}{dy}}`, 961, 442, 30, 'formula', {
          a: a1 * tStep2Hdr,
          glow: 10,
        });
      }

      // Right Stage 2: Live Differentiated PDF f_Y(y) = d/dy F_Y(y)
      if (tStep2Hdr > 0.005) {
        const axPdf = createAxes2D({
          x0: 1055,
          x1: 1795,
          y0: 715,
          y1: 325,
          xRange: [-0.8, 5.5],
          yRange: [0, 0.56],
        });

        safeText(g, 'Step 2 · Differentiate', 1425, 146, 26, 'anchor', {
          color: P.green,
          a: a1 * tStep2Hdr * 0.96,
          weight: 700,
        });
        if (tStep2Eq > 0.005) {
          g.tex(
            `\\textcolor{${P.green}}{f_Y(y)} \\;=\\; \\frac{d}{dy}\\,\\textcolor{${P.gold}}{F_Y(y)}`,
            1425,
            224,
            34,
            'formula',
            {a: a1 * clamp(tStep2Eq * 1.5), write: tStep2Eq, glow: 12},
          );
        }

        drawAxes2D(g, axPdf, {a: a1 * tStep2Hdr * 0.88, gridAlpha: 0});
        g.tex(`\\textcolor{${P.green}}{y}`, axPdf.x1 + 24, axPdf.y0, 24, 'formula', {a: a1 * tStep2Hdr * 0.9});

        // Live Synchronized Tangent Ruler on Left CDF + Real-Time Slope Curve on Right PDF!
        if (tTangentGlide > 0.005) {
          const u = ease(tTangentGlide);
          const yCur = mix(-0.7, 5.4, u);

          // 1. Tangent-slope segment gliding smoothly along left F_Y(y)
          const slope = pdfYMono(yCur);
          const valF = cdfYMono(yCur);
          const halfSpan = 0.55;
          const pTanA: Point = [
            axCdf.px(yCur - halfSpan),
            clampScreenY(axCdf.py(valF - slope * halfSpan)),
          ];
          const pTanB: Point = [
            axCdf.px(yCur + halfSpan),
            clampScreenY(axCdf.py(valF + slope * halfSpan)),
          ];
          const tanFade = u < 0.96 ? 1.0 : ease((1.0 - u) / 0.04);
          if (tanFade > 0.01) {
            g.line([pTanA[0], pTanA[1], pTanB[0], pTanB[1]], P.green, 3.8, a1 * tanFade * 0.95, false, true, false, 12);
            drawGlowDot(g, axCdf.px(yCur), axCdf.py(valF), 7.0, P.white, {
              a: a1 * tanFade,
              glow: 14,
              core: P.green,
              coreRatio: 0.45,
            });
          }

          // 2. Right PDF traces synchronously from -0.8 up to yCur with glowing emerald fill!
          if (yCur > 0.02) {
            drawAreaUnder(g, axPdf, pdfYMono, 0.01, Math.min(G_MAX_Y - 0.02, yCur), P.green, {
              fill2: P.cyan,
              fillAlpha: 0.28,
              a: a1,
              steps: 96,
            });
          }
          drawCurve2D(g, axPdf, pdfYMono, {
            color: P.green,
            st: 4.4,
            a: a1,
            t: u,
            glow: 14,
            steps: 140,
          });
          if (tanFade > 0.01) {
            drawGlowDot(g, axPdf.px(yCur), axPdf.py(slope), 7.0, P.white, {
              a: a1 * tanFade,
              glow: 14,
              core: P.green,
              coreRatio: 0.45,
            });
          }
          g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, axPdf.px(1.55), axPdf.py(0.48), 32, 'formula', {
            a: a1 * clamp((u - 0.25) / 0.2),
            glow: 10,
          });
        }
      }
    }

    // ---- PHASE 2 (f = 2630..3743): Centered Two-Line Master Engine + 4 Universal Curve Vignettes ----
    if (univIn > 0.005) {
      const a2 = univIn;
      const gBoost = mix(10, 20, tMasterGlow);

      // Centered Hero Two-Line Engine (open pure black, zero boxes!)
      g.tex(
        `\\text{1.}\\quad \\textcolor{${P.gold}}{F_Y(y)} \\;=\\; P(\\textcolor{${P.cyan}}{g(X)} \\le y) \\qquad (\\forall\\, y \\in \\mathbb{R})`,
        960,
        178,
        38,
        'formula',
        {a: a2, glow: gBoost},
      );
      g.tex(
        `\\text{2.}\\quad \\textcolor{${P.green}}{f_Y(y)} \\;=\\; \\frac{d}{dy}\\,\\textcolor{${P.gold}}{F_Y(y)}`,
        960,
        278,
        40,
        'formula',
        {a: a2, glow: gBoost},
      );

      // Delicate golden horizon divider below the two-line master engine
      g.line([280, 344, 1640, 344], P.gold, 1.4, a2 * mix(0.32, 0.72, tMasterGlow), false, false, false, 6);

      // Four Living Mini Curve Vignettes (Increasing, Decreasing, Folded, Multi-Variable)
      // 1) Increasing (y = x^3)
      if (tMiniInc > 0.005) {
        const ax1 = createAxes2D({x0: 118, x1: 452, y0: 660, y1: 445, xRange: [0, 2], yRange: [0, 8.5]});
        drawAxes2D(g, ax1, {a: a2 * tMiniInc * 0.82, gridAlpha: 0});
        const yC = 3.6;
        const xC = Math.cbrt(yC);
        drawQuadBand(g, ax1.x0, ax1.py(yC), ax1.px(xC), ax1.y0, {fill: P.cyan, fillAlpha: 0.20, a: a2 * tMiniInc});
        g.line([ax1.x0, ax1.py(yC), ax1.x1, ax1.py(yC)], P.gold, 1.8, a2 * tMiniInc * 0.82, false, false, true);
        g.line([ax1.x0, ax1.y0, ax1.px(xC), ax1.y0], P.cyan, 5.0, a2 * tMiniInc, false, true, false, 8);
        drawCurve2D(g, ax1, x => x * x * x, {color: P.cyan, st: 3.4, a: a2 * tMiniInc, t: tMiniInc, glow: 10});
        safeText(g, 'Increasing', 285, 404, 24, 'anchor', {color: P.cyan, a: a2 * tMiniInc, weight: 700});
        if (tAutoCut > 0.005) {
          safeText(g, 'Boundary Cutoffs', 285, 720, 21, 'anchor', {color: P.green, a: a2 * tAutoCut * 0.94, weight: 700});
        }
      }

      // 2) Decreasing (t = 200/v normalized)
      if (tMiniDec > 0.005) {
        const ax2 = createAxes2D({x0: 548, x1: 882, y0: 660, y1: 445, xRange: [1, 4], yRange: [0, 4.5]});
        drawAxes2D(g, ax2, {a: a2 * tMiniDec * 0.82, gridAlpha: 0});
        const yC = 1.9;
        const xC = 3.8 / yC;
        drawQuadBand(g, ax2.px(xC), ax2.py(yC), ax2.x1, ax2.y0, {fill: P.coral, fillAlpha: 0.22, a: a2 * tMiniDec});
        g.line([ax2.x0, ax2.py(yC), ax2.x1, ax2.py(yC)], P.gold, 1.8, a2 * tMiniDec * 0.82, false, false, true);
        g.line([ax2.px(xC), ax2.y0, ax2.x1, ax2.y0], P.coral, 5.0, a2 * tMiniDec, false, true, false, 8);
        drawCurve2D(g, ax2, x => 3.8 / x, {color: P.coral, st: 3.4, a: a2 * tMiniDec, t: tMiniDec, glow: 10});
        safeText(g, 'Decreasing', 715, 404, 24, 'anchor', {color: P.coral, a: a2 * tMiniDec, weight: 700});
        if (tAutoFlip > 0.005) {
          safeText(g, 'Sign Flips', 715, 720, 21, 'anchor', {color: P.green, a: a2 * tAutoFlip * 0.94, weight: 700});
        }
      }

      // 3) Folded (parabola bowl y = (x-2)^2 + 0.5)
      if (tMiniFold > 0.005) {
        const ax3 = createAxes2D({x0: 978, x1: 1312, y0: 660, y1: 445, xRange: [0, 4], yRange: [0, 4.5]});
        drawAxes2D(g, ax3, {a: a2 * tMiniFold * 0.82, gridAlpha: 0});
        const yC = 2.1;
        const dxR = Math.sqrt(yC - 0.5);
        const xL = 2 - dxR;
        const xR = 2 + dxR;
        drawQuadBand(g, ax3.px(xL), ax3.py(yC), ax3.px(xR), ax3.y0, {fill: P.gold, fillAlpha: 0.22, a: a2 * tMiniFold});
        g.line([ax3.x0, ax3.py(yC), ax3.x1, ax3.py(yC)], P.gold, 1.8, a2 * tMiniFold * 0.82, false, false, true);
        g.line([ax3.px(xL), ax3.y0, ax3.px(xR), ax3.y0], P.gold, 5.0, a2 * tMiniFold, false, true, false, 8);
        drawCurve2D(g, ax3, x => (x - 2) * (x - 2) + 0.5, {
          color: P.gold,
          st: 3.4,
          a: a2 * tMiniFold,
          t: tMiniFold,
          glow: 10,
        });
        safeText(g, 'Folded', 1145, 404, 24, 'anchor', {color: P.gold, a: a2 * tMiniFold, weight: 700});
        if (tAutoPiece > 0.005) {
          safeText(g, 'Piecewise Splits', 1145, 720, 21, 'anchor', {color: P.green, a: a2 * tAutoPiece * 0.94, weight: 700});
        }
      }

      // 4) Multi-Variable (unit square wedge Y/X <= z)
      if (tMiniMulti > 0.005) {
        const ax4 = createAxes2D({x0: 1428, x1: 1712, y0: 660, y1: 445, xRange: [0, 1], yRange: [0, 1]});
        drawAxes2D(g, ax4, {a: a2 * tMiniMulti * 0.82, gridAlpha: 0});
        // Open unit square frame using pure g.path (0 g.rect()!)
        g.path(
          [
            [ax4.x0, ax4.y0],
            [ax4.x1, ax4.y0],
            [ax4.x1, ax4.y1],
            [ax4.x0, ax4.y1],
            [ax4.x0, ax4.y0],
          ],
          P.purple,
          2.0,
          a2 * tMiniMulti * 0.72,
        );
        // Shaded wedge y <= 0.72 * x
        g.poly(
          [
            [ax4.px(0), ax4.py(0)],
            [ax4.px(1), ax4.py(0)],
            [ax4.px(1), ax4.py(0.72)],
          ],
          {fill: P.purple, fill2: P.cyan, fillAlpha: 0.42, line: P.purple, st: 2.4, a: a2 * tMiniMulti, glow: 10},
        );
        safeText(g, 'Multi-Variable', 1570, 404, 24, 'anchor', {color: P.purple, a: a2 * tMiniMulti, weight: 700});
        if (tAutoPiece > 0.005) {
          safeText(g, '2D Regions', 1570, 720, 21, 'anchor', {color: P.green, a: a2 * tAutoPiece * 0.94, weight: 700});
        }
      }

      if (tMasterGlow > 0.005) {
        safeText(g, 'Master Engine · Section 4.1', 960, 818, 25, 'anchor', {
          color: P.gold,
          a: a2 * tMasterGlow * 0.96,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s24: Three Progressive Blackboard Masterpieces (frames=4114, maxAnimFinish<=4003)
  // =========================================================================
  s24_mechanics_and_roadmap: (g, b) => {
    const intro = b.intro(0.6);
    const tBlueprint = onAt(b, 151, 56); // "two[151] step blueprint is simple[223]"
    const tRoadmapHdr = onAt(b, 616, 48); // "three[616] progressively richer blackboard derivations[743]"

    // Pillar 1: Example 1 — Cubic Map Y = X^3 (SEG 03-04)
    const tEx1 = onAt(b, 814, 52); // "First[814]"
    const tEx1Unif = onAt(b, 917, 56); // "uniform[917] X on zero to two[1015]"
    const tEx1Cubic = onAt(b, 1076, 86); // "strictly[1076] increasing cubic map Y = X^3[1244]"
    const tEx1Eq = onAt(b, 1174, 54);
    const tEx1Beads = onAt(b, 1336, 120); // "shatters[1336] the myth that uniform inputs stay uniform[1476]"
    const tEx1Cutoff = onAt(b, 1624, 58); // "boundary[1624] cutoff trap[1681]"

    // Pillar 2: Example 2 — Highway Cruise Control T = 200 / V (SEG 05-06)
    const tEx2 = onAt(b, 1700, 52); // "Second[1700]"
    const tEx2Unif = onAt(b, 1910, 56); // "uniformly[1910] between thirty and sixty[2010]"
    const tEx2Eq = onAt(b, 2102, 54); // "T[2102] equals 200 over V[2191]"
    const tEx2Curve = onAt(b, 2256, 84); // "inverse[2256] speed is strictly decreasing[2335]"
    const tEx2Flip = onAt(b, 2440, 74); // "unveils[2440] a vital inequality reversal[2549]"

    // Pillar 3: Example 3 — Linear Map Y = aX + b & Normal Invariance (SEG 07-09)
    const tEx3 = onAt(b, 2635, 52); // "Finally[2635]"
    const tEx3Line = onAt(b, 2850, 78); // "linear[2850] functions[2887]"
    const tEx3Eq = onAt(b, 2918, 54); // "Y[2918] equals a X plus b[3008]"
    const tEx3Abs = onAt(b, 3234, 78); // "tame[3234] negative slopes via |a|[3360]"
    const tEx3Norm = onAt(b, 3492, 86); // "linear[3492] function of a normal RV remains normal[3655]"

    // Spotlight Finale Launching Straight Into Example 1 (SEG 10)
    const tSpotlight = onAt(b, 3802, 72); // "Example[3827] One cubing a uniform RV[3980]" -> finishes 3874 <= 4003

    // Opening ambient mathematical horizon line (immediate visual presence from frame 0)
    g.line([260, 174, 1660, 174], P.gold, 1.4, intro * mix(0.45, 0.25, ease(tEx1)), false, false, false, 6);

    // Top Header & Compact Two-Step Blueprint
    if (tRoadmapHdr > 0.005) {
      safeText(g, 'Three Blackboard Derivations', 960, 68, 34, 'anchor', {
        color: P.gold,
        a: tRoadmapHdr * 0.96,
        weight: 700,
      });
    }
    if (tBlueprint > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y) = P(g(X) \\le y)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{f_Y(y) = \\tfrac{d}{dy} F_Y(y)}`,
        960,
        136,
        28,
        'formula',
        {a: clamp(tBlueprint * 1.5) * mix(1.0, 0.72, ease(tEx1)), write: tBlueprint, glow: 8},
      );
    }

    // Subtle Vertical Spine Dividers Between the Three Open Stages (0 g.rect()!)
    if (tEx2 > 0.005) {
      g.line([655, 215, 655, 830], P.axis, 1.3, tEx2 * 0.42);
    }
    if (tEx3 > 0.005) {
      g.line([1265, 215, 1265, 830], P.axis, 1.3, tEx3 * 0.42);
    }

    const col1Glow = mix(10, 20, ease(tSpotlight));
    const othersDim = mix(1.0, 0.34, ease(tSpotlight));

    // =======================================================================
    // PILLAR 1 (Left, center 355): Example 1 — Cubic Map Y = X^3
    // =======================================================================
    if (tEx1 > 0.005) {
      const aC1 = tEx1;
      safeText(g, 'Example 1 · Increasing', 355, 224, 25, 'anchor', {
        color: P.cyan,
        a: aC1 * 0.96,
        weight: 700,
      });
      if (tEx1Eq > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.cyan}}{X^3}`, 355, 290, 38, 'formula', {
          a: aC1 * clamp(tEx1Eq * 1.5),
          write: tEx1Eq,
          glow: col1Glow,
        });
      }

      const ax1 = createAxes2D({
        x0: 130,
        x1: 580,
        y0: 575,
        y1: 355,
        xRange: [0, 2.3],
        yRange: [0, 9.2],
      });
      drawAxes2D(g, ax1, {a: aC1 * 0.85, gridAlpha: 0, xTicks: [1, 2], yTicks: [8]});

      // Uniform [0, 2] support glow on x-axis
      if (tEx1Unif > 0.005) {
        g.line([ax1.px(0), ax1.y0, ax1.px(2), ax1.y0], P.cyan, 6.0, aC1 * tEx1Unif, false, true, false, 10);
      }

      // Strictly increasing cubic curve y = x^3 on [0, 2]
      if (tEx1Cubic > 0.005) {
        drawCurve2D(g, ax1, x => x * x * x, {
          color: P.cyan,
          st: 4.0,
          a: aC1 * tEx1Cubic,
          t: clamp(tEx1Cubic * 1.15),
          xMin: 0,
          xMax: 2.0,
          glow: col1Glow,
        });
      }

      // Evenly spaced beads bouncing off y = x^3 to show bunching near y = 0 + non-uniform PDF silhouette
      if (tEx1Beads > 0.005) {
        for (let k = 1; k <= 7; k++) {
          const xk = (k / 7) * 2.0;
          const yk = xk * xk * xk;
          const u = ease(clamp(tEx1Beads * 1.4 - k * 0.05));
          const sx = mix(ax1.px(xk), ax1.x0, clamp((u - 0.5) * 2));
          const sy = mix(ax1.y0, ax1.py(yk), clamp(u * 2));
          drawGlowDot(g, sx, sy, 4.8, u > 0.5 ? P.gold : P.cyan, {a: aC1 * clamp(u * 2), glow: 8});
        }

        // Compact derived density silhouette 1/(6 y^{2/3}) below on [0, 8] with sharp cutoff cliff at y = 8!
        const ax1Pdf = createAxes2D({
          x0: 130,
          x1: 580,
          y0: 760,
          y1: 642,
          xRange: [0, 10],
          yRange: [0, 0.85],
        });
        drawAxes2D(g, ax1Pdf, {a: aC1 * tEx1Beads * 0.82, gridAlpha: 0});
        const cubicPdf = (y: number) => (y > 0.06 && y <= 8 ? Math.min(0.82, 1 / (6 * Math.pow(y, 2 / 3))) : 0);
        drawAreaUnder(g, ax1Pdf, cubicPdf, 0.08, 8.0, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.30,
          a: aC1 * tEx1Beads,
          steps: 72,
        });
        drawCurve2D(g, ax1Pdf, cubicPdf, {
          color: P.gold,
          st: 3.4,
          a: aC1 * tEx1Beads,
          xMin: 0.08,
          xMax: 8.0,
          glow: col1Glow,
        });

        // Coral Cutoff Cliff at y = 8
        if (tEx1Cutoff > 0.005) {
          const sx8 = ax1Pdf.px(8);
          g.line([sx8, ax1Pdf.y1 + 6, sx8, ax1Pdf.y0], P.coral, 2.8, aC1 * tEx1Cutoff * 0.95, false, true, true, 12);
          g.line([sx8, ax1Pdf.y0, ax1Pdf.x1, ax1Pdf.y0], P.coral, 3.6, aC1 * tEx1Cutoff * 0.92, false, true, false, 8);
          g.tex(`\\textcolor{${P.coral}}{\\text{Cutoff: } 0 \\le y \\le 8}`, 355, 816, 23, 'formula', {
            a: aC1 * tEx1Cutoff,
            glow: 8,
          });
        }
      }
    }

    // =======================================================================
    // PILLAR 2 (Center, center 960): Example 2 — Cruise Control T = 200 / V
    // =======================================================================
    if (tEx2 > 0.005) {
      const aC2 = tEx2 * othersDim;
      safeText(g, 'Example 2 · Decreasing', 960, 224, 25, 'anchor', {
        color: P.gold,
        a: aC2 * 0.96,
        weight: 700,
      });
      if (tEx2Eq > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{T} \\;=\\; \\frac{200}{\\textcolor{${P.cyan}}{V}}`, 960, 290, 36, 'formula', {
          a: aC2 * clamp(tEx2Eq * 1.5),
          write: tEx2Eq,
          glow: 10,
        });
      }

      const ax2 = createAxes2D({
        x0: 735,
        x1: 1185,
        y0: 575,
        y1: 355,
        xRange: [24, 66],
        yRange: [0, 7.8],
      });
      drawAxes2D(g, ax2, {a: aC2 * 0.85, gridAlpha: 0, xTicks: [30, 60]});

      // Uniform speed range [30, 60] mph
      if (tEx2Unif > 0.005) {
        g.line([ax2.px(30), ax2.y0, ax2.px(60), ax2.y0], P.cyan, 6.0, aC2 * tEx2Unif, false, true, false, 10);
      }

      // Strictly decreasing hyperbola t = 200 / v on [30, 60]
      if (tEx2Curve > 0.005) {
        drawCurve2D(g, ax2, v => 200 / v, {
          color: P.gold,
          st: 4.0,
          a: aC2 * tEx2Curve,
          t: clamp(tEx2Curve * 1.15),
          xMin: 30,
          xMax: 60,
          glow: 12,
        });
      }

      // Inequality reversal highlight: T <= t <=> V >= 200/t (right-tail!)
      if (tEx2Flip > 0.005) {
        const tCut = 4.5;
        const vCut = 200 / tCut; // 44.44 mph
        const pyT = ax2.py(tCut);
        const pxV = ax2.px(vCut);
        drawQuadBand(g, pxV, pyT, ax2.px(60), ax2.y0, {fill: P.coral, fillAlpha: 0.24, a: aC2 * tEx2Flip});
        g.line([ax2.x0, pyT, ax2.x1, pyT], P.gold, 2.0, aC2 * tEx2Flip * 0.85, false, false, true);
        g.line([pxV, pyT, pxV, ax2.y0], P.coral, 2.2, aC2 * tEx2Flip * 0.9, false, false, true);
        g.line([pxV, ax2.y0, ax2.px(60), ax2.y0], P.coral, 6.5, aC2 * tEx2Flip, false, true, false, 12);

        g.tex(
          `T \\le t \\;\\Longleftrightarrow\\; V \\;\\textcolor{${P.coral}}{\\ge}\\; \\frac{200}{t}`,
          960,
          712,
          27,
          'formula',
          {a: aC2 * clamp(tEx2Flip * 1.5), write: tEx2Flip, glow: 10},
        );
        safeText(g, 'Inequality Reversal', 960, 816, 23, 'anchor', {
          color: P.coral,
          a: aC2 * tEx2Flip * 0.94,
          weight: 700,
        });
      }
    }

    // =======================================================================
    // PILLAR 3 (Right, center 1565): Example 3 — Linear Y = aX + b & Normal
    // =======================================================================
    if (tEx3 > 0.005) {
      const aC3 = tEx3 * othersDim;
      safeText(g, 'Example 3 · Linear & Normal', 1565, 224, 25, 'anchor', {
        color: P.purple,
        a: aC3 * 0.96,
        weight: 700,
      });
      if (tEx3Eq > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.purple}}{a}\\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{b}`,
          1565,
          290,
          38,
          'formula',
          {a: aC3 * clamp(tEx3Eq * 1.5), write: tEx3Eq, glow: 10},
        );
      }

      const ax3 = createAxes2D({
        x0: 1340,
        x1: 1790,
        y0: 575,
        y1: 355,
        xRange: [-3, 5],
        yRange: [0, 0.72],
      });
      drawAxes2D(g, ax3, {a: aC3 * 0.85, gridAlpha: 0});

      // Phase A: Linear slope lines (+a violet, -a coral) crossfade cleanly into Normal bell stretch-and-shift!
      const [aLines, aBells] = crossfade(tEx3Norm);
      if (tEx3Line > 0.005 && aLines > 0.01) {
        // Positive-slope line y = aX + b (normalized to ax3 coords)
        drawCurve2D(g, ax3, x => 0.28 + 0.08 * x, {
          color: P.purple,
          st: 3.8,
          a: aC3 * tEx3Line * aLines,
          t: clamp(tEx3Line * 1.15),
          xMin: -2.4,
          xMax: 4.4,
          glow: 10,
        });
        // Negative-slope mirror line when taming negative slopes via |a|
        if (tEx3Abs > 0.005) {
          drawCurve2D(g, ax3, x => 0.42 - 0.08 * x, {
            color: P.coral,
            st: 3.2,
            a: aC3 * tEx3Abs * aLines * 0.92,
            t: clamp(tEx3Abs * 1.2),
            xMin: -2.4,
            xMax: 4.4,
            dashed: true,
            glow: 10,
          });
        }
      }

      // Phase B: Normal Invariance — Cyan Gaussian morphs smoothly into Stretched & Shifted Gold Gaussian!
      if (aBells > 0.01) {
        const uN = ease(tEx3Norm);
        // Input standard Normal N(0, 0.75^2)
        drawAreaUnder(g, ax3, x => normalPdf(x, -0.4, 0.68), -2.8, 2.2, P.cyan, {
          fillAlpha: 0.18,
          a: aC3 * aBells * 0.85,
        });
        drawCurve2D(g, ax3, x => normalPdf(x, -0.4, 0.68), {
          color: P.cyan,
          st: 3.0,
          a: aC3 * aBells * 0.85,
          xMin: -2.8,
          xMax: 2.2,
          glow: 8,
        });
        // Derived Normal N(a*mu + b, a^2*sigma^2)
        const mu2 = mix(-0.4, 2.1, uN);
        const sig2 = mix(0.68, 1.05, uN);
        drawAreaUnder(g, ax3, x => normalPdf(x, mu2, sig2), -2.5, 4.8, P.gold, {
          fill2: P.purple,
          fillAlpha: 0.30,
          a: aC3 * aBells,
        });
        drawCurve2D(g, ax3, x => normalPdf(x, mu2, sig2), {
          color: P.gold,
          st: 3.8,
          a: aC3 * aBells,
          xMin: -2.5,
          xMax: 4.8,
          glow: 12,
        });
      }

      if (tEx3Abs > 0.005) {
        g.tex(
          `f_Y(y) = \\frac{1}{\\textcolor{${P.coral}}{|a|}}\\,f_X\\!\\left(\\frac{y - b}{a}\\right)`,
          1565,
          708,
          26,
          'formula',
          {a: aC3 * clamp(tEx3Abs * 1.5), write: tEx3Abs, glow: 10},
        );
      }
      if (tEx3Norm > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\mathcal{N}} \\;\\xrightarrow{\\;aX+b\\;}\\; \\textcolor{${P.gold}}{\\mathcal{N}}`,
          1565,
          816,
          26,
          'formula',
          {a: aC3 * tEx3Norm, glow: 10},
        );
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
