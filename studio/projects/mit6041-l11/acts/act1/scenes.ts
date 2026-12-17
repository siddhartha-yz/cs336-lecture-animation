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

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L11 Act 1
// (Pure #000000, ZERO box-slop, ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact CDF F_Z(z) for Z = Y / X where X, Y ~ i.i.d. Unif[0, 1]. */
function ratioCdf(z: number): number {
  if (z <= 0) return 0;
  if (z <= 1) return 0.5 * z;
  return 1 - 1 / (2 * z);
}

/** Exact PDF f_Z(z) for Z = Y / X where X, Y ~ i.i.d. Unif[0, 1]. */
function ratioPdf(z: number): number {
  if (z < 0) return 0;
  if (z <= 1) return 0.5;
  return 1 / (2 * z * z);
}

/** Exact expectation integrand z * f_Z(z) for Z = Y / X. */
function ratioIntegrand(z: number): number {
  if (z <= 0) return 0;
  if (z <= 1) return 0.5 * z;
  return 1 / (2 * z);
}

/** Smooth circular/elliptical arc polyline points. */
function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  segs = 44,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Pure g.poly translucent filled region beneath fn(x) over [xFrom, xTo]. */
function drawShadedUnder(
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
    st = 3.2,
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
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0 + 2, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, clamp(a * 0.96), true, false, glow);
    }
  }
}

/** Crisp vertical curly brace along x spanning [y0, y1] (pure Bezier + line). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    side = 'right' as 'left' | 'right',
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
  if (a <= 0.01 || span < 18) return;
  const s = side === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.16);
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

/** Crisp geometric checkmark path. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8} = {},
): void {
  if (a <= 0.01) return;
  g.path(
    [
      [cx - r * 0.72, cy + r * 0.05],
      [cx - r * 0.16, cy + r * 0.58],
      [cx + r * 0.84, cy - r * 0.58],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Crisp geometric right-angle corner mark (two perpendicular lines). */
function drawRightAngleMark(
  g: Stage,
  vx: number,
  vy: number,
  dx: number,
  dy: number,
  size: number,
  color: string,
  a = 1,
): void {
  if (a <= 0.01) return;
  const ux = Math.sign(dx) * size;
  const uy = Math.sign(dy) * size;
  g.path(
    [
      [vx + ux, vy],
      [vx + ux, vy + uy],
      [vx, vy + uy],
    ],
    color,
    2.0,
    clamp(a),
    false,
    false,
    4,
  );
}

/**
 * Exact 1:1 square coordinate stage for [0, 1]^2 (equal pixels per unit on x & y).
 * Draws axes passing strictly through (0, 0), crisp 0/1 ticks, and translucent unit-square boundary.
 */
function createUnitSquareAxes(ox: number, oy: number, sidePx: number, padLow = 0.08, padHigh = 0.24): Axes2D {
  const xMin = -padLow;
  const xMax = 1 + padHigh;
  const yMin = -padLow;
  const yMax = 1 + padHigh;
  return createAxes2D({
    x0: ox - padLow * sidePx,
    x1: ox + (1 + padHigh) * sidePx,
    y0: oy + padLow * sidePx,
    y1: oy - (1 + padHigh) * sidePx,
    xRange: [xMin, xMax],
    yRange: [yMin, yMax],
  });
}

function drawUnitSquareStage(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    showTicks = true,
    showSquareFill = 0.06,
    rightWallHighlight = 0,
    topWallHighlight = 0,
    leftWallHighlight = 0,
  }: {
    a?: number;
    showTicks?: boolean;
    showSquareFill?: number;
    rightWallHighlight?: number;
    topWallHighlight?: number;
    leftWallHighlight?: number;
  } = {},
): void {
  if (a <= 0.006) return;
  const x0 = ax.px(0);
  const x1 = ax.px(1);
  const y0 = ax.py(0);
  const y1 = ax.py(1);

  // Subtle translucent interior of [0,1]^2
  if (showSquareFill > 0.002) {
    g.poly(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      {fill: P.cyan, fillAlpha: showSquareFill, a: clamp(a), st: 0, main: false},
    );
  }

  // Subtle midpoint hairlines at x=0.5 and y=0.5
  const xm = ax.px(0.5);
  const ym = ax.py(0.5);
  g.line([xm, y0, xm, y1], P.axis, 1.0, a * 0.22, false, false, true);
  g.line([x0, ym, x1, ym], P.axis, 1.0, a * 0.22, false, false, true);

  // Coordinate axes passing through exact (0, 0)
  g.line([ax.x0, y0, ax.x1 + 14, y0], P.gloss, 2.4, a * 0.9, true, true);
  g.line([x0, ax.y0, x0, ax.y1 - 14], P.gloss, 2.4, a * 0.9, true, true);

  // Unit square outer edges (top and right walls, with smooth dual-layer highlights!)
  const [rwBase, rwHi] = crossfade(rightWallHighlight);
  if (rwBase > 0.01) g.line([x1, y0, x1, y1], P.cyan, 2.4, a * 0.85 * rwBase, false, true);
  if (rwHi > 0.01) g.line([x1, y0, x1, y1], P.gold, 4.2, a * rwHi, false, true, false, 12);

  const [twBase, twHi] = crossfade(topWallHighlight);
  if (twBase > 0.01) g.line([x0, y1, x1, y1], P.cyan, 2.4, a * 0.85 * twBase, false, true);
  if (twHi > 0.01) g.line([x0, y1, x1, y1], P.gold, 4.2, a * twHi, false, true, false, 12);

  if (leftWallHighlight > 0.01) {
    g.line([x0, y0, x0, y1], P.cyan, 3.8, a * leftWallHighlight, false, true, false, 10);
  }

  // Ticks & axis variable emblems
  if (showTicks) {
    g.line([x1, y0 - 5, x1, y0 + 6], P.gloss, 2.0, a * 0.9);
    g.line([x0 - 6, y1, x0 + 5, y1], P.gloss, 2.0, a * 0.9);
    safeText(g, '0', x0 - 18, y0 + 22, 21, 'number', {color: P.gloss, a: a * 0.88});
    safeText(g, '1', x1, y0 + 26, 22, 'number', {color: P.cyan, a: a * 0.95, weight: 700});
    safeText(g, '1', x0 - 22, y1, 22, 'number', {color: P.gold, a: a * 0.95, weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 34, y0, 26, 'formula', {a: a * 0.94});
    g.tex(`\\textcolor{${P.gold}}{y}`, x0, ax.y1 - 34, 26, 'formula', {a: a * 0.94});
  }
}

/**
 * Exact continuous lower region { (x,y) in [0,1]^2 : y <= z*x } polygon.
 * Uses 4 vertices continuously across z <= 1 and z > 1 so there is ZERO vertex pop at z = 1.
 */
function lowerRatioPoly(ax: Axes2D, z: number): Point[] {
  const zSafe = Math.max(0.002, z);
  const yRight = Math.min(1, zSafe);
  const xTop = Math.min(1, 1 / zSafe);
  return [
    [ax.px(0), ax.py(0)],
    [ax.px(1), ax.py(0)],
    [ax.px(1), ax.py(yRight)],
    [ax.px(xTop), ax.py(yRight)],
  ];
}

/** Exact deterministic 38-point correlated scatter cloud for s01 Pillar 3. */
const SCATTER_SEEDS: readonly [number, number][] = Array.from({length: 38}, (_, i) => {
  const u1 = ((Math.sin(i * 12.9898 + 1.7) * 43758.5453) % 1 + 1) % 1;
  const u2 = ((Math.sin(i * 78.233 + 4.3) * 19341.1234) % 1 + 1) % 1;
  // Box-Muller-like bounded normal pairs in [-1, 1]
  const r = Math.sqrt(-2 * Math.log(Math.max(0.08, u1))) * 0.36;
  const th = u2 * Math.PI * 2;
  return [Math.max(-0.92, Math.min(0.92, r * Math.cos(th))), Math.max(-0.92, Math.min(0.92, r * Math.sin(th)))];
});

/** Deterministic subtle sample points inside unit square for s02 / s03 / s04. */
function drawZeroOriginAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    xTicks = [] as readonly number[],
    yTicks = [] as readonly number[],
    yFmt = (v: number) => String(v),
    xLabel = 'z',
    yLabel = '',
    yLabelColor = P.gold as string,
  } = {},
): void {
  if (a <= 0.006) return;
  const xZero = ax.px(0);
  const yZero = ax.py(0);

  // Horizontal z-axis across full range
  g.line([ax.x0, yZero, ax.x1 + 16, yZero], P.gloss, 2.3, a * 0.9, true, true);
  // Vertical axis strictly at z = 0
  g.line([xZero, ax.y0 + 4, xZero, ax.y1 - 14], P.gloss, 2.3, a * 0.9, true, true);

  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, yZero - 5, sx, yZero + 6], P.gloss, 1.8, a * 0.85);
    if (xt !== 0) {
      safeText(g, String(xt), sx, yZero + 26, 20, 'number', {color: P.gloss, a: a * 0.9});
    } else {
      safeText(g, '0', sx - 16, yZero + 24, 20, 'number', {color: P.gloss, a: a * 0.85});
    }
  }
  for (const yt of yTicks) {
    const sy = ax.py(yt);
    g.line([xZero - 6, sy, xZero + 5, sy], P.gloss, 1.8, a * 0.85);
    safeText(g, yFmt(yt), xZero - 14, sy, 20, 'number', {color: P.gloss, a: a * 0.9, align: 'right'});
  }
  g.tex(`\\textcolor{${P.gold}}{${xLabel}}`, ax.x1 + 34, yZero, 24, 'formula', {a: a * 0.94});
  if (yLabel) {
    g.tex(`\\textcolor{${yLabelColor}}{${yLabel}}`, xZero - 48, ax.y1 - 24, 25, 'formula', {a: a * 0.95, glow: 6});
  }
}

// ============================================================================
// ACT 1 SCENES — s01_l11_opening_agenda .. s08_ratio_vote_resolution
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s01: Chapter Four Roadmap and Study Warning
  // frames=3770, speechFrames=3731, holdFrames=0, maxAnimFinish<=3716
  // --------------------------------------------------------------------------
  s01_l11_opening_agenda: (g, b) => {
    const intro = b.intro(0.5);
    const tRecap1D = onAt(b, 419, 72); // 419..736: "single variable Y equals g of X"
    const tTo2D = onAt(b, 845, 76); // 845..1061: "step into two dimensions ... three core pillars of Chapter Four"
    const tCh4 = onAt(b, 966, 68); // "three core pillars of Chapter Four"
    const tP1 = onAt(b, 1136, 72); // "First we derive the ratio Z = Y / X on the unit square"
    const tP1Ray = onAt(b, 1234, 90); // "Z equals Y over X on the unit square"
    const tMono = onAt(b, 1506, 80); // "unlock a direct density shortcut for strictly monotonic maps"
    const tP2 = onAt(b, 1816, 72); // "centerpiece the sum of two independent variables W = X + Y"
    const tP2Eq = onAt(b, 2024, 64); // "W equals X plus Y"
    const tFlipSlide = onAt(b, 2262, 130); // "flip and slide convolution"
    const tConvSwap = onAt(b, 2320, 64); // swap W = X + Y -> f_W = f_X * f_Y
    const tNormSum = onAt(b, 2456, 84); // "independent normals add to a normal"
    const tP3 = onAt(b, 2634, 76); // "Section Four Point Two measures linear dependence"
    const tCorrTight = onAt(b, 2833, 96); // "via covariance and correlation"
    const tAdviceLine = onAt(b, 3164, 76); // "one candid piece of advice"
    const tSubtle = onAt(b, 3341, 68); // "conceptually subtler than earlier units"
    const tReadBook = onAt(b, 3516, 72); // "read the textbook carefully before jumping into the problem sets" (finishes 3588 <= 3716!)

    const [recapOut, pillarsIn] = phaseSwap(tTo2D);
    const [p2SumOut, p2ConvIn] = phaseSwap(tConvSwap);

    // ---- Top Minimalist Header ----
    safeText(g, 'MIT 6.041  ·  Lecture 11', 960, 56, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    safeText(g, 'Derived Distributions, Convolution & Covariance', 960, 100, 34, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- BRIEF 1D RECAP (f = 419..878, exits cleanly before 3-pillar Chapter 4 stage!) ----
    if (tRecap1D > 0.008 && recapOut > 0.008) {
      const a1 = ease(tRecap1D) * recapOut;
      safeText(g, 'Lecture 10 Recap', 960, 186, 24, 'gloss', {color: P.gloss, a: a1 * 0.88, weight: 700});
      g.tex(`\\textcolor{${P.gold}}{Y} \\;=\\; \\textcolor{${P.purple}}{g}(\\textcolor{${P.cyan}}{X})`, 960, 250, 44, 'formula', {
        a: clamp(tRecap1D * 1.4) * recapOut,
        write: tRecap1D,
        glow: 10,
      });

      // Left 1D density f_X(x) -> Violet lens g(x) -> Right 1D density f_Y(y)
      const axIn = createAxes2D({x0: 320, x1: 720, y0: 620, y1: 380, xRange: [-2.6, 2.6], yRange: [0, 0.55]});
      drawAxes2D(g, axIn, {a: a1 * 0.88, xTicks: [], yTicks: [], gridAlpha: 0.06});
      drawShadedUnder(g, axIn, (x) => normalPdf(x, 0, 0.95), -2.5, 2.5, P.cyan, {fillAlpha: 0.28, a: a1});
      drawCurve2D(g, axIn, (x) => normalPdf(x, 0, 0.95), {color: P.cyan, st: 3.6, a: a1, t: tRecap1D, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 520, 346, 28, 'formula', {a: a1, glow: 6});

      drawRing(g, 960, 500, 74, P.purple, {st: 2.2, a: a1 * 0.65, glow: 10, segs: 48});
      const lensPts: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        lensPts.push([mix(912, 1008, u), mix(544, 456, ease(u))]);
      }
      g.path(lensPts, P.purple, 3.6, a1 * 0.96, true, false, 10);
      drawCalloutArc(g, [752, 500], [872, 500], {bend: 0, color: P.gold, st: 2.6, a: a1, t: tRecap1D, glow: 8});
      drawCalloutArc(g, [1048, 500], [1168, 500], {bend: 0, color: P.gold, st: 2.6, a: a1, t: tRecap1D, glow: 8});

      const axOut = createAxes2D({x0: 1200, x1: 1600, y0: 620, y1: 380, xRange: [-2.6, 2.6], yRange: [0, 0.55]});
      drawAxes2D(g, axOut, {a: a1 * 0.88, xTicks: [], yTicks: [], gridAlpha: 0.06});
      drawShadedUnder(g, axOut, (x) => normalPdf(x, 0.45, 0.72) * 0.85, -2.5, 2.5, P.gold, {fillAlpha: 0.28, a: a1});
      drawCurve2D(g, axOut, (x) => normalPdf(x, 0.45, 0.72) * 0.85, {color: P.gold, st: 3.6, a: a1, t: tRecap1D, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 1400, 346, 28, 'formula', {a: a1, glow: 6});
    }

    // ---- THREE CORE PILLARS OF CHAPTER FOUR ----
    if (pillarsIn > 0.008) {
      if (tCh4 > 0.008) {
        safeText(g, 'Chapter 4  ·  Three Core Pillars', 960, 152, 23, 'gloss', {
          color: P.gold,
          a: ease(tCh4) * pillarsIn * 0.9,
          weight: 700,
        });
      }

      // Subtle vertical hairlines separating the three clean geometric arenas
      const divA = pillarsIn * 0.34;
      g.line([640, 210, 640, 725], P.axis, 1.4, divA, false, false, true);
      g.line([1280, 210, 1280, 725], P.axis, 1.4, divA, false, false, true);

      // ---- PILLAR 1 (Left, cx = 340): Two-RV Ratio Z = Y / X & Monotonic Shortcut ----
      if (tP1 > 0.008) {
        const a1 = ease(tP1) * pillarsIn;
        const axSq = createUnitSquareAxes(220, 518, 224, 0.06, 0.16);
        drawUnitSquareStage(g, axSq, {a: a1, showTicks: false, showSquareFill: 0.07});
        safeText(g, '1', axSq.px(1), axSq.py(0) + 22, 20, 'number', {color: P.cyan, a: a1 * 0.88});
        safeText(g, '1', axSq.px(0) - 18, axSq.py(1), 20, 'number', {color: P.gold, a: a1 * 0.88});

        if (tP1Ray > 0.008) {
          const zDemo = mix(0.05, 0.68, ease(tP1Ray));
          g.poly(lowerRatioPoly(axSq, zDemo), {
            fill: P.green,
            fill2: P.cyan,
            fillAlpha: 0.32,
            a: a1 * tP1Ray,
            st: 0,
            main: true,
          });
          g.line([axSq.px(0), axSq.py(0), axSq.px(1.12), axSq.py(1.12 * zDemo)], P.gold, 3.6, a1 * tP1Ray, false, true, false, 12);
          drawGlowDot(g, axSq.px(1), axSq.py(zDemo), 5.5, P.gold, {a: a1 * tP1Ray, glow: 12});

          g.tex(`\\textcolor{${P.gold}}{Z} = \\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}`, 340, 214, 34, 'formula', {
            a: clamp(tP1Ray * 1.4) * pillarsIn,
            write: tP1Ray,
            glow: 10,
          });
        }

        if (tMono > 0.008) {
          const aM = ease(tMono) * pillarsIn;
          g.tex(
            `\\textcolor{${P.purple}}{f_Y(y)} = \\frac{f_X(h(y))}{|g'(h(y))|}`,
            340,
            596,
            24,
            'formula',
            {color: P.white, a: clamp(tMono * 1.4) * pillarsIn, write: tMono, glow: 6},
          );
          // Tiny monotonic S-curve glint beside emblem
          const mPts: Point[] = [];
          for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            mPts.push([mix(156, 202, u), mix(614, 578, ease(u))]);
          }
          g.path(mPts, P.purple, 2.8, aM * 0.9, true, false, 8);
        }

        safeText(g, 'Two-RV Maps', 340, 672, 26, 'anchor', {color: P.gold, a: a1, weight: 700});
        safeText(g, '§ 4.1', 340, 712, 21, 'gloss', {color: P.gloss, a: a1 * 0.85, weight: 700});
      }

      // ---- PILLAR 2 (Center, cx = 960): Flip-and-Slide Convolution & Normal Sum ----
      if (tP2 > 0.008) {
        const a2 = ease(tP2) * pillarsIn;
        const axConv = createAxes2D({
          x0: 716,
          x1: 1204,
          y0: 518,
          y1: 286,
          xRange: [-3.2, 3.8],
          yRange: [0, 0.56],
        });
        drawAxes2D(g, axConv, {a: a2 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0.06});

        const [pulseFade, bellFade] = crossfade(tNormSum);

        // Stationary cyan pulse + flipped sliding coral/gold pulse
        if (pulseFade > 0.008) {
          const aP = a2 * pulseFade;
          drawShadedUnder(g, axConv, (x) => normalPdf(x, -0.6, 0.78), -3.0, 2.2, P.cyan, {fillAlpha: 0.24, a: aP});
          drawCurve2D(g, axConv, (x) => normalPdf(x, -0.6, 0.78), {color: P.cyan, st: 3.4, a: aP, t: tP2, glow: 8});

          const slideShift = mix(2.2, -0.1, ease(tFlipSlide));
          drawShadedUnder(g, axConv, (x) => normalPdf(x, slideShift, 0.78), -2.4, 3.6, P.gold, {fillAlpha: 0.24, a: aP});
          drawCurve2D(g, axConv, (x) => normalPdf(x, slideShift, 0.78), {color: P.gold, st: 3.4, a: aP, t: tP2, glow: 8});

          // Live overlap area between the two pulses glows emerald
          if (tFlipSlide > 0.05) {
            drawShadedUnder(
              g,
              axConv,
              (x) => Math.min(normalPdf(x, -0.6, 0.78), normalPdf(x, slideShift, 0.78)),
              -2.5,
              3.2,
              P.green,
              {fillAlpha: 0.44, a: aP * tFlipSlide},
            );
          }
        }

        // Morphs smoothly into summed Gaussian bell N(mu_X + mu_Y, sig_X^2 + sig_Y^2)
        if (bellFade > 0.008) {
          const aB = a2 * bellFade;
          drawCurve2D(g, axConv, (x) => normalPdf(x, -0.6, 0.78), {color: P.cyan, st: 2.2, a: aB * 0.45, dashed: true});
          drawCurve2D(g, axConv, (x) => normalPdf(x, 0.9, 0.78), {color: P.gold, st: 2.2, a: aB * 0.45, dashed: true});
          drawShadedUnder(g, axConv, (x) => normalPdf(x, 0.3, 1.10) * 1.15, -3.1, 3.7, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.34,
            a: aB,
          });
          drawCurve2D(g, axConv, (x) => normalPdf(x, 0.3, 1.10) * 1.15, {color: P.green, st: 4.0, a: aB, glow: 12});
        }

        if (tP2Eq > 0.008 && p2SumOut > 0.008) {
          g.tex(`\\textcolor{${P.green}}{W} = \\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{Y}`, 960, 214, 34, 'formula', {
            a: clamp(tP2Eq * 1.4) * p2SumOut * pillarsIn,
            write: tP2Eq,
            glow: 10,
          });
        }
        if (p2ConvIn > 0.008) {
          g.tex(`\\textcolor{${P.green}}{f_W} = \\textcolor{${P.cyan}}{f_X} * \\textcolor{${P.gold}}{f_Y}`, 960, 214, 34, 'formula', {
            a: p2ConvIn * pillarsIn,
            glow: 10,
          });
        }
        if (tNormSum > 0.008) {
          g.tex(
            `\\mathcal{N} + \\mathcal{N} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\mathcal{N}}`,
            960,
            596,
            26,
            'formula',
            {color: P.white, a: clamp(tNormSum * 1.4) * pillarsIn, write: tNormSum, glow: 8},
          );
        }

        safeText(g, 'Convolution', 960, 672, 26, 'anchor', {color: P.green, a: a2, weight: 700});
        safeText(g, '§ 4.1', 960, 712, 21, 'gloss', {color: P.gloss, a: a2 * 0.85, weight: 700});
      }

      // ---- PILLAR 3 (Right, cx = 1580): Tilted Scatter Cloud, Covariance & Correlation ----
      if (tP3 > 0.008) {
        const a3 = ease(tP3) * pillarsIn;
        const scCx = 1580;
        const scCy = 402;
        const scR = 112;
        // Centered crosshair axes
        g.line([scCx - scR - 20, scCy, scCx + scR + 24, scCy], P.gloss, 2.0, a3 * 0.82, true, true);
        g.line([scCx, scCy + scR + 12, scCx, scCy - scR - 18], P.gloss, 2.0, a3 * 0.82, true, true);

        const tight = ease(tCorrTight);
        const rho = mix(0.15, 0.88, tight);
        const orth = Math.sqrt(Math.max(0.04, 1 - rho * rho));

        // Tilted major axis trend line fades in as cloud tightens
        if (tight > 0.05) {
          g.line([scCx - 104, scCy + 90, scCx + 104, scCy - 90], P.purple, 2.4, a3 * tight * 0.72, false, false, true, 8);
        }

        SCATTER_SEEDS.forEach(([z1, z2], idx) => {
          const sx = scCx + z1 * 105;
          const yVal = rho * z1 + orth * z2;
          const sy = scCy - yVal * 92;
          const ptA = a3 * ease(clamp(tP3 * 1.6 - (idx / SCATTER_SEEDS.length) * 0.45));
          const col = z1 * yVal >= 0 ? P.purple : P.lightCyan;
          drawGlowDot(g, sx, sy, 4.4, col, {a: ptA * 0.92, glow: 6});
        });

        if (tCorrTight > 0.008) {
          g.tex(
            `\\textcolor{${P.purple}}{\\mathrm{cov}(X,Y)},\\;\\; \\textcolor{${P.gold}}{\\rho}`,
            1580,
            214,
            32,
            'formula',
            {a: clamp(tCorrTight * 1.4) * pillarsIn, write: tCorrTight, glow: 10},
          );
          g.tex(`-1 \\le \\textcolor{${P.gold}}{\\rho(X,Y)} \\le 1`, 1580, 596, 25, 'formula', {
            color: P.white,
            a: clamp(tCorrTight * 1.4) * pillarsIn,
            write: tCorrTight,
            glow: 6,
          });
        }

        safeText(g, 'Covariance', 1580, 672, 26, 'anchor', {color: P.purple, a: a3, weight: 700});
        safeText(g, '§ 4.2', 1580, 712, 21, 'gloss', {color: P.gloss, a: a3 * 0.85, weight: 700});
      }
    }

    // ---- Bottom Study Advice Accent (y = 762..834 << 885) ----
    if (tAdviceLine > 0.008) {
      const aAdv = ease(tAdviceLine);
      const halfW = 540 * aAdv;
      g.line([960 - halfW, 764, 960 + halfW, 764], P.gold, 1.8, aAdv * 0.62, false, false, false, 6);
      drawGlowDot(g, 960, 764, 4.5, P.gold, {a: aAdv, glow: 10});

      const [subOut, readIn] = phaseSwap(tReadBook);
      if (tSubtle > 0.008 && subOut > 0.008) {
        safeText(g, 'Conceptually Subtler Terrain Ahead', 960, 814, 26, 'anchor', {
          color: P.gloss,
          a: ease(tSubtle) * subOut,
          weight: 700,
        });
      }
      if (readIn > 0.008) {
        safeText(g, 'Read Ch. 4 Carefully Before Problem Sets', 960, 814, 27, 'anchor', {
          color: P.gold,
          a: readIn,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s02: Ratio Z = Y / X on the Unit Square — HERO cinema3d STAGE #1!
  // frames=3626, speechFrames=3587, holdFrames=0, maxAnimFinish<=3572
  // --------------------------------------------------------------------------
  s02_ratio_unit_square_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tBaseGrid = onAt(b, 360, 84); // "Let X and Y be jointly continuous and uniform on the unit square"
    const tTabletop = onAt(b, 659, 108); // "joint PDF is a flat tabletop of height one over [0,1]^2"
    const tJointEq = onAt(b, 709, 72); // right ledger f_{X,Y}(x,y) = 1
    const tMarginals = onAt(b, 1025, 90); // "X and Y are independent and each is uniform on [0,1]"
    const tIndepEq = onAt(b, 1068, 70);
    const tAreaRule = onAt(b, 1507, 80); // "every event's probability is just its area"
    const tAreaPatchOut = offAt(b, 3260, 48); // smoothly clear generic patch right before golden ray sweeps!
    const tRatioDef = onAt(b, 1895, 72); // "define a new random variable as their ratio Z = Y / X"
    const tFindFz = onAt(b, 2100, 66); // "find the density f_Z"
    const tCookbook = onAt(b, 2456, 68); // "exact same two step cookbook still works"
    const tStep1 = onAt(b, 2660, 78); // "Step one computes F_Z(z) = P(Z <= z)"
    const tStep2 = onAt(b, 2984, 78); // "Step two differentiates F_Z ... to extract f_Z(z)"
    const tOrbit = onAt(b, 720, 1780); // silky deterministic 3D orbit settling at f=2500 << 3572
    const tSweepRay = onAt(b, 3340, 180); // "sweep a golden ray across the unit square" (finishes 3520 <= 3572!)

    const [findOut, cookIn] = phaseSwap(tCookbook);

    // Top Hero Header
    safeText(g, 'Ratio of Two Uniform Variables', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HERO STAGE: 3D Uniform[0,1]^2 Tabletop (cinema3d.ts!) ----
    if (tBaseGrid > 0.008) {
      const aG = ease(tBaseGrid);
      const yaw = mix(-0.76, -0.52, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.44,
        dist: 4.5,
        cx: 545,
        cy: 505,
        scale: 1260,
        target: [0.5, 0.5, 0.48],
        lightDir: [0.46, -0.52, 0.72],
      });

      // Floor coordinate grid on z = 0 over [0, 1]^2 (exact 1:1 square)
      drawGrid3D(g, cam, {
        xRange: [0, 1],
        yRange: [0, 1],
        z: 0,
        stepX: 0.25,
        stepY: 0.25,
        color: P.blue,
        borderColor: P.cyan,
        a: aG * 0.36,
        borderAlpha: aG * 0.82,
        st: 1.2,
      });

      drawAxes3D(g, cam, {
        xRange: [0, 1.32],
        yRange: [0, 1.32],
        zRange: [0, 1.38],
        origin: [0, 0, 0],
        ticks: 0,
        color: P.gloss,
        a: aG * 0.9,
        st: 2.2,
      });

      // 3D Axis labels & unit ticks
      const pX = cam.project([1.44, 0, 0]);
      const pY = cam.project([0, 1.44, 0]);
      const pZ = cam.project([0, 0, 1.50]);
      const p1x = cam.project([1, -0.10, 0]);
      const p1y = cam.project([-0.10, 1, 0]);
      const p1z = cam.project([-0.10, 0, 1]);
      if (pX.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, pX.x, pX.y, 26, 'formula', {a: aG});
      if (pY.visible) g.tex(`\\textcolor{${P.gold}}{y}`, pY.x, pY.y, 26, 'formula', {a: aG});
      if (pZ.visible) g.tex(`\\textcolor{${P.lightCyan}}{f_{X,Y}}`, pZ.x, pZ.y, 24, 'formula', {a: aG});
      if (p1x.visible) safeText(g, '1', p1x.x, p1x.y + 8, 21, 'number', {color: P.cyan, a: aG * 0.92, weight: 700});
      if (p1y.visible) safeText(g, '1', p1y.x - 6, p1y.y + 4, 21, 'number', {color: P.gold, a: aG * 0.92, weight: 700});
      if (p1z.visible && tTabletop > 0.1) {
        safeText(g, '1', p1z.x - 26, p1z.y - 2, 21, 'number', {color: P.lightCyan, a: aG * ease(tTabletop), weight: 700});
      }

      // Marginal Uniform[0,1] ribbons along offset back planes (confirming independence!)
      if (tMarginals > 0.008) {
        const aM = ease(tMarginals);
        const hM = 0.56 * aM;
        // Cyan marginal f_X(x) at y = 1.24
        const mxPts: Vec3[] = [
          [0, 1.24, 0],
          [0, 1.24, hM],
          [1, 1.24, hM],
          [1, 1.24, 0],
        ];
        const mx2d = mxPts.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
        if (mx2d.length === 4) {
          g.poly(mx2d, {fill: P.cyan, fillAlpha: 0.22, a: aM, st: 0, main: false});
          drawCurve3D(g, cam, [mxPts[1], mxPts[2]], P.cyan, {st: 3.4, a: aM, glow: 8});
        }
        // Gold marginal f_Y(y) at x = 1.24
        const myPts: Vec3[] = [
          [1.24, 0, 0],
          [1.24, 0, hM],
          [1.24, 1, hM],
          [1.24, 1, 0],
        ];
        const my2d = myPts.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
        if (my2d.length === 4) {
          g.poly(my2d, {fill: P.gold, fillAlpha: 0.22, a: aM, st: 0, main: false});
          drawCurve3D(g, cam, [myPts[1], myPts[2]], P.gold, {st: 3.4, a: aM, glow: 8});
        }
      }

      // Generic event patch A on z=0 floor & lifted to z=1 tabletop (SEG 05: P(A) = Area(A))
      const aPatch = ease(tAreaRule) * tAreaPatchOut;
      if (aPatch > 0.008) {
        const floorPatch: Point[] = [];
        const topPatch: Point[] = [];
        const segs = 28;
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2;
          const rx = 0.24 + 0.04 * Math.cos(3 * th);
          const ry = 0.20 + 0.03 * Math.sin(2 * th);
          const px3 = 0.56 + rx * Math.cos(th);
          const py3 = 0.44 + ry * Math.sin(th);
          const pf = cam.project([px3, py3, 0.005]);
          const pt = cam.project([px3, py3, 1.005]);
          if (pf.visible) floorPatch.push([pf.x, pf.y]);
          if (pt.visible) topPatch.push([pt.x, pt.y]);
        }
        if (floorPatch.length >= 3) {
          g.poly(floorPatch, {fill: P.green, fillAlpha: 0.36, line: P.green, st: 2.4, a: aPatch, glow: 8});
        }
        if (topPatch.length >= 3) {
          g.poly(topPatch, {fill: P.green, fillAlpha: 0.26, line: P.green, st: 2.0, a: aPatch, glow: 8});
        }
        // Subtle vertical volume pillars around event A
        for (let k = 0; k < 4; k++) {
          const th = (k / 4) * Math.PI * 2 + 0.4;
          const rx = 0.24 + 0.04 * Math.cos(3 * th);
          const ry = 0.20 + 0.03 * Math.sin(2 * th);
          drawCurve3D(
            g,
            cam,
            [
              [0.56 + rx * Math.cos(th), 0.44 + ry * Math.sin(th), 0],
              [0.56 + rx * Math.cos(th), 0.44 + ry * Math.sin(th), 1],
            ],
            P.green,
            {st: 1.4, a: aPatch * 0.6, dashed: true},
          );
        }
        const pALbl = cam.project([0.56, 0.44, 0.02]);
        if (pALbl.visible) {
          g.tex(`\\textcolor{${P.green}}{A}`, pALbl.x, pALbl.y, 26, 'formula', {a: aPatch, glow: 8});
        }
      }

      // 3D Uniform Tabletop Plateau of height 1 over [0,1]x[0,1] (painter-sorted!)
      if (tTabletop > 0.008) {
        const hNow = ease(tTabletop);
        const tabletopFade = mix(0.62, 0.36, ease(tSweepRay));
        const surfaces: Surface3DSpec[] = [
          // Top flat plateau z = hNow
          {
            fn: (u, v): Vec3 => [u, v, hNow],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {
              nu: 8,
              nv: 8,
              color: P.cyan,
              color2: P.blue,
              wireColor: P.lightCyan,
              wireSt: 0.7,
              a: hNow * tabletopFade,
              shadeStrength: 0.32,
              yMaxScreen: 870,
            },
          },
          // Translucent vertical side curtains along all 4 sides of the unit cube
          {
            fn: (u, v): Vec3 => [u, 0, v * hNow],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 6, nv: 4, color: P.blue, a: hNow * tabletopFade * 0.34, shadeStrength: 0.3, yMaxScreen: 870},
          },
          {
            fn: (u, v): Vec3 => [1, u, v * hNow],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 6, nv: 4, color: P.cyan, a: hNow * tabletopFade * 0.30, shadeStrength: 0.3, yMaxScreen: 870},
          },
          {
            fn: (u, v): Vec3 => [u, 1, v * hNow],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 6, nv: 4, color: P.blue, a: hNow * tabletopFade * 0.24, shadeStrength: 0.3, yMaxScreen: 870},
          },
          {
            fn: (u, v): Vec3 => [0, u, v * hNow],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 6, nv: 4, color: P.blue, a: hNow * tabletopFade * 0.24, shadeStrength: 0.3, yMaxScreen: 870},
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Luminous top perimeter rim and vertical corner edges
        const topRim: Vec3[] = [
          [0, 0, hNow],
          [1, 0, hNow],
          [1, 1, hNow],
          [0, 1, hNow],
          [0, 0, hNow],
        ];
        drawCurve3D(g, cam, topRim, P.lightCyan, {st: 2.6, a: hNow * 0.88, glow: 8, main: true});
        for (const [cx3, cy3] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ] as const) {
          drawCurve3D(
            g,
            cam,
            [
              [cx3, cy3, 0],
              [cx3, cy3, hNow],
            ],
            P.cyan,
            {st: 1.5, a: hNow * 0.55, dashed: true},
          );
        }
      }

      // SEG 11: Sweeping Golden Ray y = z*x slicing cleanly through the 3D tabletop!
      if (tSweepRay > 0.008) {
        const aRay = ease(tSweepRay);
        const zCur = mix(0.06, 0.72, aRay);

        // Emerald lower triangle on floor z = 0
        const floorTri3: readonly Vec3[] = [
          [0, 0, 0.01],
          [1, 0, 0.01],
          [1, zCur, 0.01],
        ];
        const floorTri: Point[] = floorTri3
          .map((v) => cam.project(v))
          .filter((p) => p.visible)
          .map((p): Point => [p.x, p.y]);
        if (floorTri.length === 3) {
          g.poly(floorTri, {fill: P.green, fillAlpha: 0.44, a: aRay, st: 0, main: true});
        }

        // Translucent golden slicing curtain along y = z*x from z = 0 up to z = 1
        const curtain3: readonly Vec3[] = [
          [0, 0, 0],
          [1, zCur, 0],
          [1, zCur, 1],
          [0, 0, 1],
        ];
        const curtainPts: Point[] = curtain3
          .map((v) => cam.project(v))
          .filter((p) => p.visible)
          .map((p): Point => [p.x, p.y]);
        if (curtainPts.length === 4) {
          g.poly(curtainPts, {fill: P.gold, fillAlpha: 0.24, a: aRay, st: 0, main: true});
        }

        // Luminous golden floor & tabletop slice rays
        drawCurve3D(
          g,
          cam,
          [
            [0, 0, 0.01],
            [1, zCur, 0.01],
          ],
          P.gold,
          {st: 4.0, a: aRay, glow: 14, main: true},
        );
        drawCurve3D(
          g,
          cam,
          [
            [0, 0, 1.01],
            [1, zCur, 1.01],
          ],
          P.gold,
          {st: 3.6, a: aRay, glow: 12, main: true},
        );
        drawCurve3D(
          g,
          cam,
          [
            [1, zCur, 0],
            [1, zCur, 1],
          ],
          P.gold,
          {st: 2.6, a: aRay * 0.9, glow: 8},
        );

        const pRayTip = cam.project([1.14, zCur, 1.08]);
        if (pRayTip.visible) {
          g.tex(`\\textcolor{${P.gold}}{y = zx}`, pRayTip.x, pRayTip.y, 26, 'formula', {a: aRay, glow: 8});
        }
      }
    }

    // ---- RIGHT MATHEMATICAL LEDGER (cx = 1465, floating g.tex, ZERO boxes!) ----
    const rx = 1465;

    if (tJointEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} = 1 \\quad (x,y \\in [0,1])`,
        rx,
        186,
        30,
        'formula',
        {color: P.white, a: clamp(tJointEq * 1.4), write: tJointEq, glow: 8},
      );
    }

    if (tIndepEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X} \\perp \\textcolor{${P.gold}}{Y}, \\quad \\mathrm{Unif}[0,1]`,
        rx,
        268,
        30,
        'formula',
        {color: P.white, a: clamp(tIndepEq * 1.4), write: tIndepEq, glow: 8},
      );
    }

    if (tAreaRule > 0.008) {
      g.tex(
        `P\\bigl((X,Y) \\in \\textcolor{${P.green}}{A}\\bigr) = \\textcolor{${P.green}}{\\mathrm{Area}(A)}`,
        rx,
        352,
        30,
        'formula',
        {color: P.white, a: clamp(tAreaRule * 1.4), write: tAreaRule, glow: 8},
      );
    }

    if (tRatioDef > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{Z} \\;=\\; \\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}`, rx, 466, 44, 'formula', {
        color: P.white,
        a: clamp(tRatioDef * 1.4),
        write: tRatioDef,
        glow: 12,
      });
    }

    // Smooth phaseSwap from "Find f_Z(z)" -> "Two-Step Cookbook"
    if (tFindFz > 0.008 && findOut > 0.008) {
      g.tex(`\\text{Find }\\; \\textcolor{${P.gold}}{f_Z(z)}`, rx, 580, 32, 'formula', {
        color: P.white,
        a: clamp(tFindFz * 1.4) * findOut,
        write: tFindFz,
        glow: 8,
      });
    }

    if (cookIn > 0.008) {
      g.line([1175, 536, 1755, 536], P.gold, 1.8, cookIn * 0.55, false, false, false, 6);
      safeText(g, 'Two-Step Cookbook', rx, 578, 25, 'anchor', {color: P.gold, a: cookIn, weight: 700});
    }

    if (tStep1 > 0.008) {
      g.tex(
        `\\text{1.}\\;\\; \\textcolor{${P.gold}}{F_Z(z)} = P(Z \\le z) \\quad (\\forall\\, z \\in \\mathbb{R})`,
        rx,
        652,
        29,
        'formula',
        {color: P.white, a: clamp(tStep1 * 1.4), write: tStep1, glow: 8},
      );
    }

    if (tStep2 > 0.008) {
      g.tex(
        `\\text{2.}\\;\\; \\textcolor{${P.green}}{f_Z(z)} = \\frac{d}{dz}\\,\\textcolor{${P.gold}}{F_Z(z)}`,
        rx,
        754,
        32,
        'formula',
        {color: P.white, a: clamp(tStep2 * 1.4), write: tStep2, glow: 10},
      );
      drawCalloutArc(g, [1185, 666], [1185, 742], {
        bend: 0.42,
        color: P.gold,
        st: 2.2,
        a: ease(tStep2) * 0.85,
        t: tStep2,
        glow: 8,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s03: Case One: Slope Between Zero and One
  // frames=3911, speechFrames=3872, holdFrames=0, maxAnimFinish<=3857
  // --------------------------------------------------------------------------
  s03_ratio_case1_slope_le_1: (g, b) => {
    const intro = b.intro(0.5);
    const tEv1 = onAt(b, 185, 68); // "event Z less than or equal to z"
    const tEv2Swap = onAt(b, 545, 72); // "gives Y over X less than or equal to z"
    const tPosX = onAt(b, 779, 68); // "Since X is positive inside the square"
    const tEv3 = onAt(b, 1195, 76); // "becomes Y less than or equal to z times X"
    const tRay = onAt(b, 1489, 92); // "boundary line y equals z x passing through the origin"
    const tSamplePt = onAt(b, 1848, 72); // "pair (x, y) satisfies Y/X <= z when it falls below this ray"
    const tShade = onAt(b, 2146, 86); // "falls below this ray"
    const tCase1 = onAt(b, 2377, 72); // "slopes z between zero and one"
    const tDiag = onAt(b, 2450, 76); // "below the main diagonal"
    const tSweep1 = onAt(b, 2460, 140); // gentle visual sweep within (0, 1) settling at z = 0.64 by f=2600
    const tHitWall = onAt(b, 2660, 76); // "hits the right wall x equals one at height y equals z"
    const tTriDims = onAt(b, 3050, 80); // "clean right triangle of base one and height z"
    const tAreaEq = onAt(b, 3293, 78); // "area is one half times one times z = z / 2"
    const tFinalLock = onAt(b, 3581, 84); // "F_Z(z) = z / 2 throughout [0, 1]" (finishes 3665 <= 3857!)

    const [ev1Out, ev2In] = phaseSwap(tEv2Swap);

    // Exact slope z in [0, 1]: starts 0.64, gently probes down to 0.44 and back to 0.64
    const sw = ease(tSweep1);
    const zSlope = 0.64 - 0.18 * Math.sin(sw * Math.PI);

    // Top Hero Header
    safeText(g, 'Case 1: Slope Between 0 and 1', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT EXACT 1:1 UNIT SQUARE STAGE (450px x 450px!) ----
    const ax = createUnitSquareAxes(208, 722, 450, 0.08, 0.24);
    drawUnitSquareStage(g, ax, {
      a: intro,
      showTicks: true,
      showSquareFill: 0.06,
      rightWallHighlight: tHitWall,
    });

    // Shaded Emerald Right Triangle below y = z*x
    if (tShade > 0.008) {
      g.poly(lowerRatioPoly(ax, zSlope), {
        fill: P.green,
        fill2: P.cyan,
        fillAlpha: 0.30,
        a: ease(tShade),
        st: 0,
        main: true,
      });
    }

    // Dashed Main Diagonal y = x (z = 1, arrow=false!)
    if (tDiag > 0.008) {
      const aD = ease(tDiag);
      g.line([ax.px(0), ax.py(0), ax.px(1.12), ax.py(1.12)], P.gloss, 2.0, aD * 0.66, false, false, true);
      drawRing(g, ax.px(1), ax.py(1), 8, P.gloss, {st: 2.0, a: aD * 0.85, glow: 4});
      g.tex(`\\textcolor{${P.gloss}}{z = 1}`, ax.px(1.14), ax.py(1.16), 22, 'formula', {a: aD * 0.88});
    }

    // Golden Boundary Ray y = z*x shooting from origin (0, 0)
    if (tRay > 0.008) {
      const uR = ease(tRay);
      const xEnd = 1.04 * uR;
      const yEnd = zSlope * xEnd;
      g.line([ax.px(0), ax.py(0), ax.px(xEnd), ax.py(yEnd)], P.gold, 4.0, uR, false, true, false, 12);
      drawGlowDot(g, ax.px(0), ax.py(0), 6.0, P.gold, {a: uR, glow: 10});

      // Small slope-angle arc near origin
      const ang = Math.atan2(-zSlope, 1); // screen y-down
      g.path(arcPts(ax.px(0), ax.py(0), 62, 62, ang, 0, 20), P.gold, 2.0, uR * 0.72, false, false, 4);

      if (uR > 0.65) {
        const aLbl = ease((uR - 0.65) / 0.35);
        g.tex(`\\textcolor{${P.gold}}{y = zx}`, ax.px(0.54), ax.py(0.54 * zSlope) - 44, 27, 'formula', {
          a: aLbl,
          glow: 8,
        });
      }
    }

    // Representative sample point (x, y) falling below the ray (clears smoothly before final area text)
    const aPt = ease(tSamplePt) * offAt(b, 3260, 48);
    if (aPt > 0.008) {
      const pxS = ax.px(0.68);
      const pyS = ax.py(0.24);
      drawGlowDot(g, pxS, pyS, 6.5, P.green, {a: aPt, glow: 12});
      drawRing(g, pxS, pyS, 13, P.green, {st: 2.0, a: aPt * 0.8, glow: 6});
      g.tex(`(x, y)`, pxS + 44, pyS + 2, 23, 'formula', {color: P.white, a: aPt * 0.94});
    }

    // Hit Right Wall at (1, z)
    if (tHitWall > 0.008) {
      const aH = ease(tHitWall);
      const hx = ax.px(1);
      const hy = ax.py(zSlope);
      drawRing(g, hx, hy, 13, P.gold, {st: 2.6, a: aH, glow: 12});
      drawGlowDot(g, hx, hy, 5.5, P.white, {a: aH, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{(1,\\, z)}`, hx + 68, hy - 18, 26, 'formula', {a: aH, glow: 8});
    }

    // Right Triangle Dimension Braces: base = 1 and height = z + right-angle corner mark
    if (tTriDims > 0.008) {
      const aTri = ease(tTriDims);
      drawRightAngleMark(g, ax.px(1), ax.py(0), -1, -1, 18, P.green, aTri * 0.92);

      // Base = 1 brace below y = 0 (y = 772, text at y = 816 << 885!)
      drawBrace(g, ax.px(0), ax.px(1), ax.py(0) + 50, {
        dir: 'down',
        depth: 16,
        color: P.cyan,
        st: 2.2,
        a: aTri,
        glow: 6,
      });
      g.tex(`\\text{base} = \\textcolor{${P.cyan}}{1}`, (ax.px(0) + ax.px(1)) * 0.5, ax.py(0) + 94, 24, 'formula', {
        color: P.white,
        a: aTri,
        glow: 6,
      });

      // Height = z vertical brace along right wall x = 1 from y=0 to y=z
      drawVerticalBrace(g, ax.px(1) + 16, ax.py(zSlope), ax.py(0), {
        side: 'right',
        depth: 16,
        color: P.gold,
        st: 2.2,
        a: aTri,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{z}`, ax.px(1) + 56, (ax.py(0) + ax.py(zSlope)) * 0.5, 28, 'formula', {
        a: aTri,
        glow: 8,
      });
    }

    // Clean interior area badge z/2 inside emerald triangle at climax
    if (tFinalLock > 0.008) {
      g.tex(`\\textcolor{${P.white}}{\\frac{z}{2}}`, ax.px(0.70), ax.py(0.20), 30, 'formula', {
        a: ease(tFinalLock) * 0.95,
        glow: 8,
      });
    }

    // ---- RIGHT ALGEBRAIC DERIVATION LEDGER (cx = 1385) ----
    const rx = 1385;

    // Row 1 (y = 196): P(Z <= z) -> phaseSwap -> P(Y/X <= z)
    if (tEv1 > 0.008 && ev1Out > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; P(\\textcolor{${P.gold}}{Z} \\le z)`, rx, 196, 38, 'formula', {
        color: P.white,
        a: clamp(tEv1 * 1.4) * ev1Out,
        write: tEv1,
        glow: 10,
      });
    }
    if (ev2In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; P\\!\\left(\\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}} \\le z\\right)`,
        rx,
        196,
        38,
        'formula',
        {color: P.white, a: ev2In, glow: 10},
      );
    }

    // Row 2 (y = 304): Positivity guard X > 0 preserves inequality direction
    if (tPosX > 0.008) {
      drawCheckMark(g, 1168, 304, 15, P.green, {st: 3.0, a: ease(tPosX), glow: 8});
      g.tex(
        `\\textcolor{${P.cyan}}{X > 0} \\quad\\Longrightarrow\\quad \\text{direction preserved}`,
        rx + 28,
        304,
        27,
        'formula',
        {color: P.gloss, a: clamp(tPosX * 1.4), write: tPosX, glow: 6},
      );
    }

    // Row 3 (y = 408): Clean linear half-plane event P(Y <= zX)
    if (tEv3 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; P(\\textcolor{${P.gold}}{Y} \\le \\textcolor{${P.gold}}{z}\\,\\textcolor{${P.cyan}}{X})`,
        rx,
        408,
        38,
        'formula',
        {color: P.white, a: clamp(tEv3 * 1.4), write: tEv3, glow: 10},
      );
    }

    // Row 4 (y = 516): Regime badge 0 <= z <= 1
    if (tCase1 > 0.008) {
      g.line([1060, 470, 1710, 470], P.axis, 1.4, ease(tCase1) * 0.55);
      g.tex(`\\text{Regime 1:}\\quad \\textcolor{${P.gold}}{0 \\le z \\le 1}`, rx, 518, 30, 'formula', {
        color: P.white,
        a: clamp(tCase1 * 1.4),
        write: tCase1,
        glow: 8,
      });
    }

    // Row 5 (y = 626): Right-triangle area computation
    if (tAreaEq > 0.008) {
      g.tex(
        `\\mathrm{Area} = \\tfrac{1}{2} \\cdot \\textcolor{${P.cyan}}{1} \\cdot \\textcolor{${P.gold}}{z} = \\textcolor{${P.green}}{\\frac{z}{2}}`,
        rx,
        626,
        35,
        'formula',
        {color: P.white, a: clamp(tAreaEq * 1.4), write: tAreaEq, glow: 10},
      );
    }

    // Row 6 (y = 754): Locked Case 1 CDF Formula
    if (tFinalLock > 0.008) {
      const aL = ease(tFinalLock);
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; \\textcolor{${P.green}}{\\frac{z}{2}} \\qquad (0 \\le z \\le 1)`,
        rx,
        754,
        38,
        'formula',
        {color: P.white, a: clamp(tFinalLock * 1.4), write: tFinalLock, glow: 12},
      );
      g.line([1115, 804, 1655, 804], P.green, 2.2, aL * 0.72, false, false, false, 8);
    }
  },

  // --------------------------------------------------------------------------
  // s04: Case Two: Slope Greater Than One and Zero Floor
  // frames=3618, speechFrames=3579, holdFrames=0, maxAnimFinish<=3564
  // --------------------------------------------------------------------------
  s04_ratio_case2_slope_gt_1: (g, b) => {
    const intro = b.intro(0.5);
    const tAskAll = onAt(b, 98, 58); // "whether z over two holds for every positive slope z"
    const tSwing = onAt(b, 373, 195); // "once z exceeds one the ray swings past corner (1, 1)"
    const tTopWall = onAt(b, 654, 72); // "exits through the top wall y equals one"
    const tQuadEdge = onAt(b, 904, 76); // "four sided shape filling most of the square"
    const tCompTri = onAt(b, 1292, 92); // "subtract the small white triangle in the upper left corner"
    const tSolveTop = onAt(b, 1747, 84); // "Setting y/x = z with y = 1 yields x = 1/z"
    const tSlipIn = onAt(b, 2177, 44); // "catches a quick board slip from 1/x to 1/z"
    const tSlipSlash = onAt(b, 2245, 36);
    const tSlipOut = offAt(b, 2345, 42);
    const tTriH = onAt(b, 2417, 66); // "upper left triangle has height one"
    const tTriB = onAt(b, 2498, 66); // "and base one over z"
    const tTriArea = onAt(b, 2592, 72); // "giving area one over two z"
    const tCase2Lock = onAt(b, 2820, 84); // "F_Z(z) = 1 - 1 / (2z) for z > 1"
    const tNegZero = onAt(b, 3322, 84); // "negative ratio is impossible so F_Z = 0 below zero" (finishes 3406 <= 3564!)

    const [askOut, case2In] = phaseSwap(onAt(b, 340, 68));

    // Smooth continuous slope swing from z = 0.64 past corner (1, 1) to z = 2.0 (1/z = 0.50 exact!)
    const zSlope = mix(0.64, 2.0, ease(tSwing));
    const cornerPass = clamp(1 - Math.abs(zSlope - 1.0) / 0.25);

    // Top Hero Header
    safeText(g, 'Case 2: Slope Greater Than 1', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT EXACT 1:1 UNIT SQUARE STAGE (450px x 450px!) ----
    const ax = createUnitSquareAxes(208, 722, 450, 0.08, 0.24);
    drawUnitSquareStage(g, ax, {
      a: intro,
      showTicks: true,
      showSquareFill: 0.05,
      topWallHighlight: tTopWall,
      leftWallHighlight: tTriH * 0.75,
    });

    // Main diagonal reference y = x (z = 1, dashed, arrow=false)
    g.line([ax.px(0), ax.py(0), ax.px(1.12), ax.py(1.12)], P.gloss, 1.8, intro * 0.50, false, false, true);
    drawRing(g, ax.px(1), ax.py(1), mix(7, 15, cornerPass), P.gold, {
      st: mix(1.8, 3.0, cornerPass),
      a: intro * mix(0.55, 0.98, cornerPass),
      glow: mix(4, 14, cornerPass),
    });
    g.tex(`(1, 1)`, ax.px(1) + 46, ax.py(1) + 4, 22, 'formula', {
      color: P.gloss,
      a: intro * 0.85,
    });

    // Continuous 4-vertex emerald lower region (zero hard-cut across z = 1!)
    const lowerPts = lowerRatioPoly(ax, zSlope);
    g.poly(lowerPts, {
      fill: P.green,
      fill2: P.cyan,
      fillAlpha: 0.28,
      a: intro,
      st: 0,
      main: true,
    });

    // Subtle glowing emerald outline tracing the 4-sided lower quadrilateral on SEG 04
    if (tQuadEdge > 0.008) {
      g.poly(lowerPts, {
        line: P.green,
        st: 3.0,
        a: ease(tQuadEdge) * mix(0.95, 0.45, ease(tCompTri)),
        fillAlpha: 0,
        glow: 10,
      });
    }

    // Upper-left complementary white triangle (0,0) -> (0,1) -> (1/z, 1)
    if (tCompTri > 0.008 && zSlope > 1.02) {
      const aC = ease(tCompTri);
      const xTop = 1 / zSlope;
      const compPts: Point[] = [
        [ax.px(0), ax.py(0)],
        [ax.px(0), ax.py(1)],
        [ax.px(xTop), ax.py(1)],
      ];
      g.poly(compPts, {
        fill: P.white,
        fill2: P.coral,
        fillAlpha: 0.22,
        line: P.white,
        st: 2.8,
        a: aC,
        glow: 8,
        main: true,
      });
      if (tTriH > 0.008) {
        drawRightAngleMark(g, ax.px(0), ax.py(1), 1, 1, 18, P.white, ease(tTriH) * 0.9);
      }
      if (tTriArea > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{\\frac{1}{2z}}`, ax.px(0.17), ax.py(0.73), 27, 'formula', {
          a: ease(tTriArea),
          glow: 8,
        });
      }
    }

    // Sweeping Golden Boundary Ray y = z*x extending cleanly slightly past unit square
    const rayLenMax = zSlope <= 1 ? 1.05 : 1.05 / zSlope;
    g.line([ax.px(0), ax.py(0), ax.px(rayLenMax), ax.py(zSlope * rayLenMax)], P.gold, 4.0, intro, false, true, false, 12);
    drawGlowDot(g, ax.px(0), ax.py(0), 6.0, P.gold, {a: intro, glow: 10});

    // Top-wall intersection dot (1/z, 1)
    if (tTopWall > 0.008) {
      const aT = ease(tTopWall);
      const xInt = Math.min(1, 1 / zSlope);
      const sx = ax.px(xInt);
      const sy = ax.py(1);
      drawRing(g, sx, sy, 13, P.gold, {st: 2.6, a: aT, glow: 12});
      drawGlowDot(g, sx, sy, 5.5, P.white, {a: aT, glow: 10});
      if (tSolveTop > 0.008 && tTriB < 0.98) {
        // Show (1/z, 1) cleanly on the open left side of the ray until the top brace takes over
        const aCoord = ease(tSolveTop) * offAt(b, 2480, 42);
        if (aCoord > 0.008) {
          g.tex(`\\textcolor{${P.gold}}{\\left(\\tfrac{1}{z},\\, 1\\right)}`, sx - 52, sy - 46, 25, 'formula', {
            a: aCoord,
            glow: 8,
          });
        }
      }
    }

    // Charming board slip catch: 1/x -> slashed -> 1/z (SEG 08, cleanly positioned right of top dot!)
    const aSlip = ease(tSlipIn) * tSlipOut;
    if (aSlip > 0.008) {
      const slipX = ax.px(0.84);
      const slipY = ax.py(1) - 46;
      g.tex(`\\textcolor{${P.coral}}{\\tfrac{1}{x}}`, slipX, slipY, 26, 'formula', {a: aSlip, glow: 6});
      if (tSlipSlash > 0.008) {
        const uSl = ease(tSlipSlash);
        g.line(
          [slipX - 18, slipY + 18, mix(slipX - 18, slipX + 18, uSl), mix(slipY + 18, slipY - 18, uSl)],
          P.coral,
          3.0,
          aSlip * uSl,
          false,
          false,
          false,
          8,
        );
        drawCalloutArc(g, [slipX - 24, slipY - 4], [ax.px(0.5) - 6, slipY - 4], {
          bend: 0.22,
          color: P.gold,
          st: 2.2,
          a: aSlip * uSl,
          t: uSl,
          glow: 8,
        });
      }
    }

    // Upper-Left Triangle Dimension Braces: height = 1 (left of x=0) and base = 1/z (above y=1)
    if (tTriH > 0.008) {
      const aH = ease(tTriH);
      drawVerticalBrace(g, ax.px(0) - 38, ax.py(1), ax.py(0), {
        side: 'left',
        depth: 16,
        color: P.cyan,
        st: 2.2,
        a: aH,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.cyan}}{1}`, ax.px(0) - 74, (ax.py(0) + ax.py(1)) * 0.5, 26, 'formula', {
        a: aH,
        glow: 6,
      });
    }
    if (tTriB > 0.008) {
      const aB = ease(tTriB);
      const xTop = 1 / zSlope;
      drawBrace(g, ax.px(0), ax.px(xTop), ax.py(1) - 18, {
        dir: 'up',
        depth: 16,
        color: P.gold,
        st: 2.2,
        a: aB,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\frac{1}{z}}`, (ax.px(0) + ax.px(xTop)) * 0.5, ax.py(1) - 74, 27, 'formula', {
        a: aB,
        glow: 8,
      });
    }

    // Clean interior 1 - 1/(2z) badge inside lower emerald quadrilateral at lock
    if (tCase2Lock > 0.008) {
      g.tex(`\\textcolor{${P.white}}{1 - \\frac{1}{2z}}`, ax.px(0.62), ax.py(0.36), 28, 'formula', {
        a: ease(tCase2Lock) * 0.95,
        glow: 8,
      });
    }

    // ---- RIGHT ALGEBRAIC DERIVATION LEDGER (cx = 1385) ----
    const rx = 1385;

    // Row 1 (y = 192): Question "z/2 for all z?" -> phaseSwap -> "Regime 2: z > 1"
    if (tAskAll > 0.008 && askOut > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{F_Z(z)} = \\frac{z}{2} \\quad (\\forall\\, z > 0)\\;\\;?`, rx, 192, 34, 'formula', {
        color: P.white,
        a: clamp(tAskAll * 1.4) * askOut,
        write: tAskAll,
        glow: 8,
      });
    }
    if (case2In > 0.008) {
      g.tex(`\\text{Regime 2:}\\quad \\textcolor{${P.gold}}{z > 1}`, rx, 192, 34, 'formula', {
        color: P.white,
        a: case2In,
        glow: 10,
      });
    }

    // Row 2 (y = 286): Complement strategy
    if (tCompTri > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; 1 - \\mathrm{Area}(\\triangle_{\\mathrm{UL}})`,
        rx,
        286,
        32,
        'formula',
        {color: P.white, a: clamp(tCompTri * 1.4), write: tCompTri, glow: 8},
      );
    }

    // Row 3 (y = 386): Solving top-wall intersection y = 1
    if (tSolveTop > 0.008) {
      g.tex(
        `\\frac{y}{x} = z,\\;\\; y = 1 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{x = \\frac{1}{z}}`,
        rx,
        386,
        32,
        'formula',
        {color: P.white, a: clamp(tSolveTop * 1.4), write: tSolveTop, glow: 8},
      );
    }

    // Row 4 (y = 492): Upper-left triangle area
    if (tTriArea > 0.008) {
      g.tex(
        `\\mathrm{Area}(\\triangle_{\\mathrm{UL}}) = \\tfrac{1}{2} \\cdot \\textcolor{${P.cyan}}{1} \\cdot \\textcolor{${P.gold}}{\\frac{1}{z}} = \\textcolor{${P.coral}}{\\frac{1}{2z}}`,
        rx,
        492,
        31,
        'formula',
        {color: P.white, a: clamp(tTriArea * 1.4), write: tTriArea, glow: 8},
      );
    }

    // Row 5 (y = 612): Locked Case 2 CDF Formula
    if (tCase2Lock > 0.008) {
      const a2 = ease(tCase2Lock);
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; \\textcolor{${P.green}}{1 - \\frac{1}{2z}} \\qquad (z > 1)`,
        rx,
        612,
        36,
        'formula',
        {color: P.white, a: clamp(tCase2Lock * 1.4), write: tCase2Lock, glow: 12},
      );
      g.line([1095, 658, 1675, 658], P.green, 2.0, a2 * 0.65, false, false, false, 6);
    }

    // Row 6 (y = 744): Negative floor F_Z(z) = 0 for z < 0
    if (tNegZero > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Z(z)} \\;=\\; \\textcolor{${P.gloss}}{0} \\qquad (z < 0)`,
        rx,
        744,
        34,
        'formula',
        {color: P.white, a: clamp(tNegZero * 1.4), write: tNegZero, glow: 8},
      );
      g.tex(`\\textcolor{${P.cyan}}{X},\\,\\textcolor{${P.gold}}{Y} > 0 \\;\\implies\\; Z \\ge 0`, rx, 812, 24, 'formula', {
        color: P.gloss,
        a: ease(tNegZero) * 0.9,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s05: From Piecewise CDF to the Inverse-Square Tail
  // frames=3725, speechFrames=3686, holdFrames=0, maxAnimFinish<=3671
  // --------------------------------------------------------------------------
  s05_ratio_cdf_to_pdf: (g, b) => {
    const intro = b.intro(0.5);
    const tCdfNeg = onAt(b, 383, 84); // "every negative z the curve sits completely flat along zero"
    const tCdfMid = onAt(b, 644, 110); // "From zero to one it climbs linearly at slope 1/2 to height 1/2"
    const tCdfTail = onAt(b, 980, 136); // "Beyond one 1 - 1/(2z) bends smoothly toward asymptote one"
    const tContCdf = onAt(b, 1343, 76); // "At z = 1 both pieces give 1/2 confirming continuity"
    const tStep2 = onAt(b, 1678, 84); // "Step two simply differentiates each smooth piece"
    const tPdfNeg = onAt(b, 1964, 72); // "Below zero the derivative stays zero"
    const tPdfMid = onAt(b, 2130, 145); // "Between zero and one differentiating z/2 yields a flat plateau of height 1/2"
    const tPdfTail = onAt(b, 2519, 175); // "For z above one ... produces +1/(2z^2)"
    const tContPdf = onAt(b, 2963, 72); // "Even the density joins continuously at one"
    const tNorm1 = onAt(b, 3456, 62); // "one half on zero to one"
    const tNorm2 = onAt(b, 3552, 66); // "plus one half in the tail"
    const tNormEq = onAt(b, 3564, 72); // "equals one" (finishes 3636 <= 3671!)

    // Top Hero Header
    safeText(g, 'Piecewise CDF to Inverse-Square Density', 960, 56, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- SYNCHRONIZED STACKED DUAL-PLOT STAGE (x in [175..1145], shared z in [-1.2, 5.2]) ----
    const axCdf = createAxes2D({
      x0: 175,
      x1: 1145,
      y0: 426,
      y1: 156,
      xRange: [-1.2, 5.2],
      yRange: [0, 1.15],
    });
    const axPdf = createAxes2D({
      x0: 175,
      x1: 1145,
      y0: 814,
      y1: 556,
      xRange: [-1.2, 5.2],
      yRange: [0, 0.65],
    });

    // Upper CDF Axes
    drawZeroOriginAxes(g, axCdf, {
      a: intro * 0.92,
      xTicks: [-1, 0, 1, 2, 3, 4, 5],
      yTicks: [0.5, 1],
      yFmt: (v) => (Math.abs(v - 0.5) < 0.01 ? '1/2' : '1'),
      xLabel: 'z',
      yLabel: 'F_Z(z)',
      yLabelColor: P.cyan,
    });

    // Horizontal asymptote y = 1 on CDF (dashed, arrow=false!)
    if (tCdfTail > 0.008) {
      g.line([axCdf.px(0), axCdf.py(1), axCdf.x1, axCdf.py(1)], P.gloss, 1.8, ease(tCdfTail) * 0.52, false, false, true);
    }

    // CDF Piece 1: z < 0 -> 0
    if (tCdfNeg > 0.008) {
      const u = ease(tCdfNeg);
      g.line([axCdf.px(-1.2), axCdf.py(0), axCdf.px(mix(-1.2, 0, u)), axCdf.py(0)], P.cyan, 4.0, u, false, true, false, 10);
    }

    // CDF Piece 2: 0 <= z <= 1 -> z / 2
    if (tCdfMid > 0.008) {
      const u = ease(tCdfMid);
      g.line([axCdf.px(0), axCdf.py(0), axCdf.px(u), axCdf.py(0.5 * u)], P.gold, 4.2, u, false, true, false, 12);
    }

    // CDF Piece 3: z > 1 -> 1 - 1/(2z)
    if (tCdfTail > 0.008) {
      drawCurve2D(g, axCdf, ratioCdf, {
        xMin: 1,
        xMax: 5.15,
        color: P.cyan,
        st: 4.2,
        a: ease(tCdfTail),
        t: tCdfTail,
        glow: 12,
        steps: 96,
      });
    }

    // Continuity spotlight at (1, 1/2) on CDF
    if (tContCdf > 0.008) {
      const aC = ease(tContCdf);
      const sx1 = axCdf.px(1);
      const sy1 = axCdf.py(0.5);
      g.line([sx1, axCdf.py(0), sx1, sy1], P.green, 1.8, aC * 0.65, false, false, true);
      drawRing(g, sx1, sy1, 12, P.green, {st: 2.6, a: aC, glow: 12});
      drawGlowDot(g, sx1, sy1, 5.2, P.white, {a: aC, glow: 8});
      g.tex(`\\textcolor{${P.green}}{(1,\\, \\tfrac{1}{2})}`, sx1 + 52, sy1 + 26, 23, 'formula', {a: aC, glow: 6});
    }

    // ---- LOWER PDF STAGE (f_Z(z) = d/dz F_Z(z)) ----
    if (tStep2 > 0.008) {
      const a2 = ease(tStep2);
      drawZeroOriginAxes(g, axPdf, {
        a: a2 * 0.92,
        xTicks: [-1, 0, 1, 2, 3, 4, 5],
        yTicks: [0.5],
        yFmt: () => '1/2',
        xLabel: 'z',
        yLabel: 'f_Z(z)',
        yLabelColor: P.gold,
      });

      // Vertical dashed alignment seam at z = 1 connecting upper & lower plots
      g.line([axPdf.px(1), axCdf.py(0.5) + 12, axPdf.px(1), axPdf.py(0)], P.axis, 1.5, a2 * 0.45, false, false, true);
    }

    // Live Tangent-Slope Ruler sweeping across F_Z(z) while carving f_Z(z) below!
    const drawTangentProbe = (zProbe: number, probeA: number) => {
      if (probeA <= 0.008) return;
      const sx = axCdf.px(zProbe);
      const sy = axCdf.py(ratioCdf(zProbe));
      const slope = ratioPdf(zProbe);
      const dz = 0.42;
      const pL: Point = [axCdf.px(zProbe - dz), axCdf.py(ratioCdf(zProbe) - slope * dz)];
      const pR: Point = [axCdf.px(zProbe + dz), axCdf.py(ratioCdf(zProbe) + slope * dz)];
      g.line([pL[0], pL[1], pR[0], pR[1]], P.gold, 3.2, probeA * 0.95, false, true, false, 10);
      drawGlowDot(g, sx, sy, 5.5, P.gold, {a: probeA, glow: 12});

      const pyPdf = axPdf.py(slope);
      g.line([sx, sy, sx, pyPdf], P.gold, 1.8, probeA * 0.55, false, false, true);
      drawGlowDot(g, sx, pyPdf, 5.5, P.gold, {a: probeA, glow: 12});
    };

    // PDF Piece 1: z < 0 -> 0
    if (tPdfNeg > 0.008) {
      const u = ease(tPdfNeg);
      const zCur = mix(-1.15, -0.04, u);
      g.line([axPdf.px(-1.2), axPdf.py(0), axPdf.px(mix(-1.2, 0, u)), axPdf.py(0)], P.gloss, 3.8, u, false, true, false, 6);
      drawTangentProbe(zCur, u * offAt(b, 2060, 28));
    }

    // PDF Piece 2: 0 <= z <= 1 -> flat golden plateau 1/2
    if (tPdfMid > 0.008) {
      const u = ease(tPdfMid);
      const zEnd = mix(0.02, 1.0, u);
      const [goldFillA, greenFillA] = crossfade(tNorm1);
      if (goldFillA > 0.008) {
        drawShadedUnder(g, axPdf, () => 0.5, 0, zEnd, P.gold, {fill2: P.cyan, fillAlpha: 0.28, a: u * goldFillA, steps: 24});
      }
      if (greenFillA > 0.008) {
        drawShadedUnder(g, axPdf, () => 0.5, 0, zEnd, P.green, {fill2: P.gold, fillAlpha: 0.36, a: u * greenFillA, steps: 24});
      }
      g.line([axPdf.px(0), axPdf.py(0.5), axPdf.px(zEnd), axPdf.py(0.5)], P.gold, 4.2, u, false, true, false, 12);
      g.line([axPdf.px(0), axPdf.py(0), axPdf.px(0), axPdf.py(0.5)], P.gold, 2.2, u * 0.85, false, false, true);
      drawTangentProbe(zEnd, u * offAt(b, 2320, 32));
    }

    // PDF Piece 3: z > 1 -> inverse-square tail 1 / (2 z^2)
    if (tPdfTail > 0.008) {
      const u = ease(tPdfTail);
      const zEnd = mix(1.02, 5.15, u);
      const [cyanFillA, greenFillA] = crossfade(tNorm2);
      if (cyanFillA > 0.008) {
        drawShadedUnder(g, axPdf, ratioPdf, 1, zEnd, P.cyan, {fill2: P.purple, fillAlpha: 0.28, a: u * cyanFillA, steps: 80});
      }
      if (greenFillA > 0.008) {
        drawShadedUnder(g, axPdf, ratioPdf, 1, zEnd, P.green, {fill2: P.cyan, fillAlpha: 0.36, a: u * greenFillA, steps: 80});
      }
      drawCurve2D(g, axPdf, ratioPdf, {
        xMin: 1,
        xMax: 5.15,
        color: P.cyan,
        st: 4.2,
        a: u,
        t: u,
        glow: 12,
        steps: 96,
      });
      drawTangentProbe(zEnd, u * offAt(b, 2760, 42));
    }

    // Continuous join at (1, 1/2) on PDF
    if (tContPdf > 0.008) {
      const aP = ease(tContPdf);
      drawRing(g, axPdf.px(1), axPdf.py(0.5), 11, P.green, {st: 2.6, a: aP, glow: 12});
      drawGlowDot(g, axPdf.px(1), axPdf.py(0.5), 5.0, P.white, {a: aP, glow: 8});
    }

    // Interior normalization area badges (1/2 + 1/2 = 1)
    if (tNorm1 > 0.008) {
      g.tex(`\\textcolor{${P.white}}{\\tfrac{1}{2}}`, axPdf.px(0.5), axPdf.py(0.24), 28, 'formula', {
        a: ease(tNorm1),
        glow: 8,
      });
    }
    if (tNorm2 > 0.008) {
      g.tex(`\\textcolor{${P.white}}{\\tfrac{1}{2}}`, axPdf.px(1.75), axPdf.py(0.11), 26, 'formula', {
        a: ease(tNorm2),
        glow: 8,
      });
    }

    // ---- RIGHT SYNCHRONIZED PIECEWISE FORMULAS (cx = 1545, crisp aligned cases with braces!) ----
    const rx = 1545;
    const bx = 1388;
    const exprX = 1412;

    // Upper right: F_Z(z) = { ... }
    if (tCdfNeg > 0.008) {
      const aFn = ease(tCdfNeg);
      g.tex(`\\textcolor{${P.cyan}}{F_Z(z)} =`, 1300, 274, 28, 'formula', {a: aFn, glow: 6});
      drawVerticalBrace(g, bx, 174, 386, {side: 'left', depth: 15, color: P.cyan, st: 2.0, a: aFn * 0.85, glow: 6});
      g.tex(`\\textcolor{${P.gloss}}{0}, \\qquad\\qquad\\; z < 0`, exprX, 194, 26, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tCdfNeg * 1.4),
        write: tCdfNeg,
      });
    }
    if (tCdfMid > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\frac{z}{2}}, \\qquad\\qquad 0 \\le z \\le 1`, exprX, 274, 28, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tCdfMid * 1.4),
        write: tCdfMid,
        glow: 6,
      });
    }
    if (tCdfTail > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{1 - \\frac{1}{2z}}, \\qquad z > 1`, exprX, 360, 28, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tCdfTail * 1.4),
        write: tCdfTail,
        glow: 6,
      });
    }

    // Derivative bridge arrow d/dz between F_Z and f_Z
    if (tStep2 > 0.008) {
      const aD = ease(tStep2);
      g.line([1455, 422, 1455, 496], P.gold, 2.8, aD * 0.92, true, true, false, 8);
      g.tex(`\\textcolor{${P.gold}}{\\frac{d}{dz}}`, 1510, 458, 28, 'formula', {a: aD, glow: 8});
    }

    // Lower right: f_Z(z) = { ... }
    if (tPdfNeg > 0.008) {
      const aPn = ease(tPdfNeg);
      g.tex(`\\textcolor{${P.gold}}{f_Z(z)} =`, 1300, 638, 28, 'formula', {a: aPn, glow: 6});
      drawVerticalBrace(g, bx, 538, 748, {side: 'left', depth: 15, color: P.gold, st: 2.0, a: aPn * 0.85, glow: 6});
      g.tex(`\\textcolor{${P.gloss}}{0}, \\qquad\\qquad\\; z < 0`, exprX, 558, 26, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tPdfNeg * 1.4),
        write: tPdfNeg,
      });
    }
    if (tPdfMid > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\frac{1}{2}}, \\qquad\\qquad 0 \\le z \\le 1`, exprX, 638, 28, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tPdfMid * 1.4),
        write: tPdfMid,
        glow: 8,
      });
    }
    if (tPdfTail > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\frac{1}{2z^2}}, \\qquad\\quad z > 1`, exprX, 722, 28, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(tPdfTail * 1.4),
        write: tPdfTail,
        glow: 8,
      });
    }

    // Exact total-area normalization equation
    if (tNormEq > 0.008) {
      g.tex(
        `\\text{Area} = \\textcolor{${P.gold}}{\\tfrac{1}{2}} + \\textcolor{${P.cyan}}{\\tfrac{1}{2}} = \\textcolor{${P.green}}{1}`,
        rx,
        812,
        30,
        'formula',
        {color: P.white, a: clamp(tNormEq * 1.4), write: tNormEq, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s06: Heavy Tails and Infinite Expected Value
  // frames=3920, speechFrames=3881, holdFrames=0, maxAnimFinish<=3866
  // --------------------------------------------------------------------------
  s06_ratio_infinite_expectation: (g, b) => {
    const intro = b.intro(0.5);
    const tRecapPlanar = onAt(b, 398, 72); // "computing a planar probability area during step one"
    const tRecapOut = offAt(b, 645, 48); // clear recap badge cleanly before follow-up
    const tAskE = onAt(b, 1076, 72); // "What is the expected value E[Z]"
    const tDefE = onAt(b, 1470, 76); // "E[Z] integrates z * f_Z(z) from 0 to infinity"
    const tMorph = onAt(b, 1525, 136); // visually multiply every height f_Z(z) by z -> z * f_Z(z)!
    const tSplit = onAt(b, 1812, 74); // "Split that integral cleanly at z = 1 into two pieces"
    const tPart1 = onAt(b, 2087, 84); // "From 0 to 1 integrating z * 1/2 gives finite 1/4"
    const tPart2 = onAt(b, 2491, 88); // "From 1 to infinity z * 1/(2z^2) simplifies to 1/(2z)"
    const tLogSweep = onAt(b, 2820, 250); // "integral of 1/z is ln z which climbs to infinity" (finishes 3070)
    const tLogEq = onAt(b, 2886, 78);
    const tInfLock = onAt(b, 3260, 84); // "expected value of our ratio Z equals plus infinity"
    const tReassure = onAt(b, 3643, 78); // "slowly decaying density tail naturally yields an infinite mean" (finishes 3721 <= 3866!)

    const [askOut, defIn] = phaseSwap(tDefE);

    const [hInfOut, hInfIn] = phaseSwap(tInfLock);

    // Top Hero Header (neutral until tInfLock reveals +infty at f=3260)
    if (intro > 0.008 && hInfOut > 0.008) {
      safeText(g, 'Expected Value of the Ratio', 960, 56, 34, 'anchor', {
        color: P.gold,
        a: intro * hInfOut,
        weight: 700,
      });
    }
    if (hInfIn > 0.008) {
      safeText(g, 'Heavy Tails & Infinite Expected Value', 960, 56, 34, 'anchor', {
        color: P.coral,
        a: hInfIn,
        weight: 700,
      });
    }

    // ---- LEFT INTEGRAND & DIVERGENCE STAGE (x in [145..1125], z in [0..11.5]) ----
    const ax = createAxes2D({
      x0: 155,
      x1: 1115,
      y0: 760,
      y1: 215,
      xRange: [-0.3, 11.6],
      yRange: [0, 0.62],
    });

    drawZeroOriginAxes(g, ax, {
      a: intro * 0.92,
      xTicks: [0, 1, 2, 4, 6, 8, 10],
      yTicks: [0.25, 0.5],
      yFmt: (v) => (Math.abs(v - 0.5) < 0.01 ? '1/2' : '1/4'),
      xLabel: 'z',
      yLabel: '',
    });

    // Dynamic y-axis label swaps smoothly from f_Z(z) -> z f_Z(z)
    const [fyOut, zfyIn] = phaseSwap(tMorph);
    if (fyOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{f_Z(z)}`, ax.px(0) - 42, ax.y1 - 30, 26, 'formula', {a: intro * fyOut, glow: 6});
    }
    if (zfyIn > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{z\\,f_Z(z)}`, ax.px(0) - 34, ax.y1 - 30, 26, 'formula', {a: zfyIn, glow: 8});
    }

    const uM = ease(tMorph);
    const liveCurve = (z: number) => mix(ratioPdf(z), ratioIntegrand(z), uM);

    // Ghost reference of original f_Z(z) = 1/(2z^2) left behind as z*f_Z(z) lifts dramatically above it!
    if (uM > 0.04) {
      drawCurve2D(g, ax, ratioPdf, {
        xMin: 1.0,
        xMax: 11.4,
        color: P.cyan,
        st: 2.2,
        a: uM * 0.42,
        dashed: true,
        steps: 84,
      });
      if (uM > 0.65) {
        const aRef = ease((uM - 0.65) / 0.35);
        g.tex(`\\textcolor{${P.cyan}}{f_Z(z) = \\tfrac{1}{2z^2}}`, ax.px(3.55), ax.py(0.088), 21, 'formula', {
          a: aRef * 0.78,
        });
      }
    }

    // Part 1 [0, 1]: Smoothly morphing from flat 1/2 slab -> triangle z/2 (illuminates emerald on tPart1!)
    const [p1Pre, p1Em] = crossfade(tPart1);
    if (p1Pre > 0.008) {
      drawShadedUnder(g, ax, liveCurve, 0, 1, P.gold, {fillAlpha: 0.24, a: intro * p1Pre, steps: 24});
    }
    if (p1Em > 0.008) {
      drawShadedUnder(g, ax, liveCurve, 0, 1, P.green, {fill2: P.gold, fillAlpha: 0.40, a: p1Em, steps: 24});
    }

    // Part 2 [1, M]: Growing coral harmonic tail area under 1/(2z) as upper bound M marches rightward!
    const mLimit = mix(1.02, 11.2, ease(tLogSweep));
    if (tMorph < 0.98) {
      drawShadedUnder(g, ax, liveCurve, 1, 11.4, P.cyan, {fillAlpha: 0.22 * (1 - uM), a: intro, steps: 80});
    }
    if (tPart2 > 0.008) {
      drawShadedUnder(g, ax, ratioIntegrand, 1, 11.4, P.coral, {
        fillAlpha: mix(0.14, 0.09, ease(tLogSweep)),
        a: ease(tPart2),
        steps: 80,
      });
    }
    if (tLogSweep > 0.008) {
      drawShadedUnder(g, ax, ratioIntegrand, 1, mLimit, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.42,
        a: ease(clamp(tLogSweep * 3)),
        steps: 88,
      });
      // Advancing glowing upper-limit cursor z = M
      const sxM = ax.px(mLimit);
      const syM = ax.py(ratioIntegrand(mLimit));
      g.line([sxM, ax.py(0), sxM, syM - 18], P.coral, 2.8, ease(clamp(tLogSweep * 3)), false, true, false, 10);
      drawGlowDot(g, sxM, ax.py(0), 6.0, P.coral, {a: ease(clamp(tLogSweep * 3)), glow: 12});
      g.tex(`\\textcolor{${P.coral}}{M}`, sxM, ax.py(0) + 52, 25, 'formula', {
        a: ease(clamp(tLogSweep * 3)),
        glow: 8,
      });
    }

    // Main continuous curve strokes (smoothly crossfading cyan/gold -> emerald/coral!)
    const [tailC1, tailC2] = crossfade(tPart2);
    if (tailC1 > 0.008) {
      drawCurve2D(g, ax, liveCurve, {xMin: 0, xMax: 1, color: P.gold, st: 4.0, a: intro * tailC1, glow: 10, steps: 24});
      drawCurve2D(g, ax, liveCurve, {xMin: 1, xMax: 11.4, color: P.cyan, st: 4.0, a: intro * tailC1, glow: 10, steps: 96});
    }
    if (tailC2 > 0.008) {
      drawCurve2D(g, ax, liveCurve, {xMin: 0, xMax: 1, color: P.green, st: 4.0, a: tailC2, glow: 10, steps: 24});
      drawCurve2D(g, ax, liveCurve, {xMin: 1, xMax: 11.4, color: P.coral, st: 4.4, a: tailC2, glow: 14, steps: 96});
    }

    // Vertical split line at z = 1
    if (tSplit > 0.008) {
      const aS = ease(tSplit);
      g.line([ax.px(1), ax.py(0), ax.px(1), ax.py(0.54)], P.gold, 2.6, aS * 0.9, false, false, true, 8);
      drawGlowDot(g, ax.px(1), ax.py(0.5), 5.5, P.gold, {a: aS, glow: 10});
    }

    // Labels for finite 1/4 triangle & harmonic tail 1/(2z)
    if (tPart1 > 0.008) {
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{4}}`, ax.px(0.68), ax.py(0.14), 26, 'formula', {
        a: ease(tPart1),
        glow: 8,
      });
    }
    if (tPart2 > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{\\frac{1}{2z}}`, ax.px(3.2), ax.py(0.24), 30, 'formula', {
        a: ease(tPart2),
        glow: 10,
      });
    }

    // ---- COMPACT LOGARITHMIC BLOWUP INSET (upper empty quadrant x in [550..1085], y in [210..420]) ----
    if (tLogSweep > 0.008) {
      const aIn = ease(clamp(tLogSweep * 2.4));
      const axLog = createAxes2D({
        x0: 575,
        x1: 1075,
        y0: 416,
        y1: 222,
        xRange: [1, 11.5],
        yRange: [0, 1.45],
      });
      drawAxes2D(g, axLog, {a: aIn * 0.78, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`M`, axLog.x1 + 38, axLog.y0, 21, 'formula', {color: P.coral, a: aIn * 0.9});
      g.tex(`\\textcolor{${P.coral}}{\\tfrac{1}{2}\\ln M}`, axLog.x0 + 58, axLog.y1 - 14, 24, 'formula', {
        a: aIn,
        glow: 8,
      });
      // Dashed ceilings crossed relentlessly by (1/2) ln(M)
      g.line([axLog.x0, axLog.py(0.6), axLog.x1, axLog.py(0.6)], P.axis, 1.2, aIn * 0.4, false, false, true);
      g.line([axLog.x0, axLog.py(1.1), axLog.x1, axLog.py(1.1)], P.axis, 1.2, aIn * 0.4, false, false, true);

      drawCurve2D(g, axLog, (m) => 0.5 * Math.log(Math.max(1, m)), {
        xMin: 1,
        xMax: mLimit,
        color: P.coral,
        st: 3.6,
        a: aIn,
        glow: 12,
        steps: 64,
      });
      const tipX = axLog.px(mLimit);
      const tipY = axLog.py(0.5 * Math.log(Math.max(1, mLimit)));
      drawGlowDot(g, tipX, tipY, 5.5, P.coral, {a: aIn, glow: 14});
      if (tLogSweep > 0.72) {
        const aUp = ease((tLogSweep - 0.72) / 0.28);
        g.tex(`\\textcolor{${P.coral}}{\\to +\\infty}`, axLog.x1 - 36, axLog.y1 + 14, 24, 'formula', {
          a: aUp,
          glow: 10,
        });
      }
    }

    // Brief planar-area recap cue in upper-right before E[Z] derivation (f = 398..693)
    const aRec = ease(tRecapPlanar) * tRecapOut;
    if (aRec > 0.008) {
      g.tex(`\\text{2D Area} \\;\\longrightarrow\\; F_Z(z) \\;\\longrightarrow\\; f_Z(z)`, 1515, 224, 26, 'formula', {
        color: P.gloss,
        a: aRec,
      });
    }

    // ---- RIGHT EXPECTATION DERIVATION LEDGER (cx = 1525) ----
    const rx = 1525;

    // Row 1 (y = 198): E[Z] = ? -> phaseSwap -> integral definition
    if (tAskE > 0.008 && askOut > 0.008) {
      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{Z}] \\;=\\; \\mathbb{E}\\!\\left[\\frac{Y}{X}\\right] \\;=\\; ?`, rx, 198, 36, 'formula', {
        color: P.white,
        a: clamp(tAskE * 1.4) * askOut,
        write: tAskE,
        glow: 10,
      });
    }
    if (defIn > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Z}] \\;=\\; \\int_0^{\\infty} z\\,f_Z(z)\\,dz`,
        rx,
        198,
        36,
        'formula',
        {color: P.white, a: defIn, glow: 10},
      );
    }

    // Row 2 (y = 314): Split at z = 1
    if (tSplit > 0.008) {
      g.tex(
        `= \\int_0^1 \\textcolor{${P.green}}{\\tfrac{1}{2}z}\\,dz \\;+\\; \\int_1^{\\infty} \\textcolor{${P.coral}}{\\frac{1}{2z}}\\,dz`,
        rx,
        314,
        33,
        'formula',
        {color: P.white, a: clamp(tSplit * 1.4), write: tSplit, glow: 8},
      );
    }

    // Row 3 (y = 432): Finite first piece = 1/4
    if (tPart1 > 0.008) {
      g.tex(
        `\\int_0^1 \\tfrac{1}{2}z\\,dz \\;=\\; \\textcolor{${P.green}}{\\frac{1}{4}} \\quad (\\text{finite})`,
        rx,
        432,
        31,
        'formula',
        {color: P.white, a: clamp(tPart1 * 1.4), write: tPart1, glow: 8},
      );
    }

    // Row 4 (y = 546): Divergent harmonic tail = (1/2) ln M -> +infinity
    if (tLogEq > 0.008) {
      g.tex(
        `\\int_1^M \\frac{1}{2z}\\,dz = \\textcolor{${P.coral}}{\\tfrac{1}{2}\\ln M} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{+\\infty}`,
        rx,
        546,
        30,
        'formula',
        {color: P.white, a: clamp(tLogEq * 1.4), write: tLogEq, glow: 10},
      );
    }

    // Row 5 (y = 674): Hero Lock E[Z] = +infinity
    if (tInfLock > 0.008) {
      const aI = ease(tInfLock);
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Z}] \\;=\\; \\textcolor{${P.green}}{\\tfrac{1}{4}} + \\textcolor{${P.coral}}{\\infty} \\;=\\; \\textcolor{${P.coral}}{+\\infty}`,
        rx,
        674,
        38,
        'formula',
        {color: P.white, a: clamp(tInfLock * 1.4), write: tInfLock, glow: 14},
      );
      g.line([1245, 722, 1805, 722], P.coral, 2.0, aI * 0.65, false, false, false, 8);
    }

    // Row 6 (y = 786): Reassuring takeaway
    if (tReassure > 0.008) {
      g.tex(
        `\\text{Slow Tail Decay} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{\\mathbb{E}[Z] = \\infty}`,
        rx,
        786,
        26,
        'formula',
        {color: P.gloss, a: clamp(tReassure * 1.4), write: tReassure, glow: 6},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s07: QUESTION HOLD #1 — MIT Classroom Vote on E[Y / X]
  // kind="question", frames=3149, speechFrames=3149, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (3134) via bLock -> 0 shimmer!
  // - (860..1060, 760..895) AND y = 885..1080 stay 100% SPOTLESS #000000!
  // - All 3 candidates (A), (B), (C) stay 100% neutral & unbiased (ZERO spoilers!).
  // --------------------------------------------------------------------------
  s07_ratio_average_vote_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3134: bit-identical across all 180 hold frames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tRecallSq = onAt(bLock, 358, 72); // "Recall X and Y are independent uniform variables on [0,1]"
    const tRecallEq = onAt(bLock, 452, 76); // "uniform variables on zero to one with Z = Y / X"
    const tPrompt = onAt(bLock, 822, 68); // "three candidate statements about E[Y/X] on the board"
    const tOptA = onAt(bLock, 1085, 64); // "Option A reasons on the averages"
    const tOptAEq = onAt(bLock, 1254, 72); // "claiming E[Y/X] = E[Y] / E[X]"
    const tOptB = onAt(bLock, 1530, 64); // "Option B factors the product"
    const tOptBEq = onAt(bLock, 1672, 72); // "claiming E[Y/X] = E[Y] * E[1/X]"
    const tOptC = onAt(bLock, 1991, 64); // "Option C rejects both formulas"
    const tOptCEq = onAt(bLock, 2122, 68); // "says none of the above is true"
    const tHintInf = onAt(bLock, 2390, 72); // "Keep our freshly proved fact that E[Z] = infinity close at hand"
    const tHintIndep = onAt(bLock, 2650, 72); // "what independence does and does not allow inside expectations"

    // Brief symmetric spotlight rings on SEG 09 ("Option A, Option B, or Option C"), all settling to 0 by f=3132 <= 3134!
    const pulseA = onAt(bLock, 2988, 16) * offAt(bLock, 3012, 18); // finishes 3030
    const pulseB = onAt(bLock, 3035, 16) * offAt(bLock, 3064, 18); // finishes 3082
    const pulseC = onAt(bLock, 3098, 14) * offAt(bLock, 3116, 16); // finishes 3132 <= 3134!

    // Top Hero Header
    safeText(g, 'MIT Classroom Vote', 960, 58, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-LEFT EXACT 1:1 UNIT SQUARE GEOMETRIC ANCHOR (184px x 184px, y in [124..340]) ----
    if (tRecallSq > 0.008) {
      const aSq = ease(tRecallSq);
      const axMini = createUnitSquareAxes(180, 326, 180, 0.06, 0.16);
      drawUnitSquareStage(g, axMini, {a: aSq, showTicks: false, showSquareFill: 0.08});
      g.poly(lowerRatioPoly(axMini, 0.65), {fill: P.green, fillAlpha: 0.24, a: aSq, st: 0, main: false});
      g.line([axMini.px(0), axMini.py(0), axMini.px(1.08), axMini.py(1.08 * 0.65)], P.gold, 3.0, aSq, false, true, false, 8);
      safeText(g, '1', axMini.px(1), axMini.py(0) + 20, 20, 'number', {color: P.cyan, a: aSq * 0.9});
      safeText(g, '1', axMini.px(0) - 18, axMini.py(1), 20, 'number', {color: P.gold, a: aSq * 0.9});
    }

    // ---- UPPER-CENTER GIVEN CONDITIONS & PROMPT (y in [168..310]) ----
    if (tRecallEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X},\\;\\textcolor{${P.gold}}{Y} \\;\\stackrel{\\mathrm{i.i.d.}}{\\sim}\\; \\mathrm{Unif}[0,1], \\qquad \\textcolor{${P.gold}}{Z} = \\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}`,
        1040,
        178,
        36,
        'formula',
        {color: P.white, a: clamp(tRecallEq * 1.4), write: tRecallEq, glow: 8},
      );
    }

    if (tPrompt > 0.008) {
      const aPr = ease(tPrompt);
      g.line([500, 244, 1580, 244], P.axis, 1.4, aPr * 0.5);
      g.tex(
        `\\text{Which statement about }\\; \\mathbb{E}\\!\\left[\\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}\\right] \\;\\text{ is true?}`,
        1040,
        304,
        33,
        'formula',
        {color: P.white, a: clamp(tPrompt * 1.4), write: tPrompt, glow: 8},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, EQUAL-WEIGHT CANDIDATES (y in [390..605] << 760!) ----
    const drawCandidateRing = (cx: number, letter: string, a: number, pulse: number) => {
      if (a <= 0.008) return;
      drawRing(g, cx, 412, 26, P.gold, {st: mix(2.5, 3.8, pulse), a, glow: mix(8, 16, pulse)});
      safeText(g, letter, cx, 412, 26, 'anchor', {color: P.white, a, weight: 700});
    };

    // Subtle equal vertical separators between A | B | C
    if (tOptB > 0.008) {
      g.line([655, 396, 655, 598], P.axis, 1.3, ease(tOptB) * 0.35, false, false, true);
    }
    if (tOptC > 0.008) {
      g.line([1265, 396, 1265, 598], P.axis, 1.3, ease(tOptC) * 0.35, false, false, true);
    }

    // Candidate (A): cx = 360
    if (tOptA > 0.008) {
      drawCandidateRing(360, 'A', ease(tOptA), pulseA);
    }
    if (tOptAEq > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}\\right] = \\frac{\\mathbb{E}[\\textcolor{${P.gold}}{Y}]}{\\mathbb{E}[\\textcolor{${P.cyan}}{X}]}`,
        360,
        512,
        34,
        'formula',
        {color: P.white, a: clamp(tOptAEq * 1.4), write: tOptAEq, glow: mix(6, 14, pulseA)},
      );
      safeText(g, 'Ratio of Averages', 360, 594, 21, 'gloss', {color: P.gloss, a: ease(tOptAEq) * 0.88});
    }

    // Candidate (B): cx = 960
    if (tOptB > 0.008) {
      drawCandidateRing(960, 'B', ease(tOptB), pulseB);
    }
    if (tOptBEq > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}}\\right] = \\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\cdot \\mathbb{E}\\!\\left[\\frac{1}{\\textcolor{${P.cyan}}{X}}\\right]`,
        960,
        512,
        34,
        'formula',
        {color: P.white, a: clamp(tOptBEq * 1.4), write: tOptBEq, glow: mix(6, 14, pulseB)},
      );
      safeText(g, 'Product of Expectations', 960, 594, 21, 'gloss', {color: P.gloss, a: ease(tOptBEq) * 0.88});
    }

    // Candidate (C): cx = 1560
    if (tOptC > 0.008) {
      drawCandidateRing(1560, 'C', ease(tOptC), pulseC);
    }
    if (tOptCEq > 0.008) {
      g.tex(`\\text{None of the above}`, 1560, 512, 34, 'formula', {
        color: P.white,
        a: clamp(tOptCEq * 1.4),
        write: tOptCEq,
        glow: mix(6, 14, pulseC),
      });
      safeText(g, 'Neither Equality Holds', 1560, 594, 21, 'gloss', {color: P.gloss, a: ease(tOptCEq) * 0.88});
    }

    // ---- SYMMETRIC NEUTRAL RECALL ANCHORS AT y = 690 (STRICTLY ABOVE y=760 & LEFT/RIGHT OF 860..1060!) ----
    if (tHintInf > 0.008) {
      g.tex(`\\text{Recall:}\\quad \\mathbb{E}[\\textcolor{${P.gold}}{Z}] = +\\infty`, 460, 690, 28, 'formula', {
        color: P.gloss,
        a: clamp(tHintInf * 1.4),
        write: tHintInf,
        glow: 6,
      });
    }
    if (tHintIndep > 0.008) {
      g.tex(`\\text{Given:}\\quad \\textcolor{${P.cyan}}{X} \\perp \\textcolor{${P.gold}}{Y}`, 1460, 690, 28, 'formula', {
        color: P.gloss,
        a: clamp(tHintIndep * 1.4),
        write: tHintIndep,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s08: Functions of Independent Variables Stay Independent
  // frames=3614, speechFrames=3518, holdFrames=0, maxAnimFinish<=3503
  // --------------------------------------------------------------------------
  s08_ratio_vote_resolution: (g, b) => {
    const intro = b.intro(0.5);
    const tVoteC = onAt(b, 110, 56); // "Option C won the student vote"
    const tVoteCOut = offAt(b, 385, 44);
    const tRevealB = onAt(b, 388, 72); // "Option B is strictly true"
    const tFailC = onAt(b, 514, 68); // "so Option C is actually false"
    const tFailA = onAt(b, 655, 68); // "Option A fails immediately"
    const tACalc = onAt(b, 758, 78); // "E[Y]/E[X] = (1/2)/(1/2) = 1"
    const tNonlin = onAt(b, 1091, 92); // "never reason on the average for nonlinear functions"
    const tRewriteB = onAt(b, 1513, 74); // "writing Y/X as the product Y * (1/X)"
    const tChanBase = onAt(b, 1828, 78); // "X and Y are independent so Y reveals zero information about X"
    const tMapInv = onAt(b, 2188, 78); // "Y reveals zero information about 1/X either"
    const tYInvIndep = onAt(b, 2333, 68); // "Y and 1/X are independent"
    const tGeneral = onAt(b, 2648, 76); // "any g(X) is independent of any h(Y)"
    const tProdRule = onAt(b, 2927, 78); // "expectation of a product equals the product of expectations"
    const tSealVal = onAt(b, 3278, 84); // "1/2 times integral of 1/x reproduces infinity" (finishes 3362 <= 3503!)

    const [indep1Out, indepGenIn] = phaseSwap(tGeneral);

    // Top Hero Header
    safeText(g, 'Functions of Independent Variables', 960, 54, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- TOP VOTE VERDICT STRIP (y = 148, smooth crossfade colors — ZERO ternary snaps!) ----
    const [aNeut, aBad] = crossfade(tFailA);
    const [bNeut, bGood] = crossfade(tRevealB);
    const [cNeut, cBad] = crossfade(tFailC);

    // Option A verdict (cx = 340)
    if (aNeut > 0.008) {
      drawRing(g, 205, 148, 20, P.gold, {st: 2.2, a: intro * aNeut});
      safeText(g, 'A', 205, 148, 22, 'anchor', {color: P.white, a: intro * aNeut, weight: 700});
      g.tex(`\\mathbb{E}[Y/X] = \\tfrac{\\mathbb{E}[Y]}{\\mathbb{E}[X]}`, 355, 148, 26, 'formula', {
        color: P.white,
        a: intro * aNeut,
      });
    }
    if (aBad > 0.008) {
      drawCross(g, 205, 148, 16, P.coral, {st: 3.2, a: aBad, glow: 8});
      g.tex(`\\mathbb{E}[Y/X] = \\tfrac{\\mathbb{E}[Y]}{\\mathbb{E}[X]}`, 355, 148, 26, 'formula', {
        color: P.coral,
        a: aBad * 0.72,
      });
    }

    // Option B verdict (cx = 960)
    if (bNeut > 0.008) {
      drawRing(g, 790, 148, 20, P.gold, {st: 2.2, a: intro * bNeut});
      safeText(g, 'B', 790, 148, 22, 'anchor', {color: P.white, a: intro * bNeut, weight: 700});
      g.tex(`\\mathbb{E}[Y/X] = \\mathbb{E}[Y]\\,\\mathbb{E}[1/X]`, 975, 148, 26, 'formula', {
        color: P.white,
        a: intro * bNeut,
      });
    }
    if (bGood > 0.008) {
      drawCheckMark(g, 790, 148, 18, P.green, {st: 3.6, a: bGood, glow: 12});
      g.tex(`\\mathbb{E}[Y/X] = \\mathbb{E}[Y]\\,\\mathbb{E}[1/X]`, 975, 148, 26, 'formula', {
        color: P.green,
        a: bGood,
        glow: 12,
      });
    }

    // Option C verdict (cx = 1580)
    const voteHalo = ease(tVoteC) * tVoteCOut;
    if (voteHalo > 0.008) {
      drawRing(g, 1445, 148, 28, P.gold, {st: 2.4, a: voteHalo * 0.85, glow: 12});
      safeText(g, 'Class Majority', 1595, 198, 20, 'gloss', {color: P.gold, a: voteHalo * 0.92, weight: 700});
    }
    if (cNeut > 0.008) {
      drawRing(g, 1445, 148, 20, P.gold, {st: 2.2, a: intro * cNeut});
      safeText(g, 'C', 1445, 148, 22, 'anchor', {color: P.white, a: intro * cNeut, weight: 700});
      g.tex(`\\text{None of the above}`, 1595, 148, 25, 'formula', {color: P.white, a: intro * cNeut});
    }
    if (cBad > 0.008) {
      drawCross(g, 1445, 148, 16, P.coral, {st: 3.2, a: cBad, glow: 8});
      g.tex(`\\text{None of the above}`, 1595, 148, 25, 'formula', {color: P.axis, a: cBad * 0.65});
    }

    // Subtle horizontal & vertical arena hairlines
    g.line([110, 224, 1810, 224], P.axis, 1.4, intro * 0.45);
    g.line([715, 242, 715, 834], P.axis, 1.4, ease(tRewriteB) * 0.45, false, false, true);

    // ---- LEFT STAGE (x in [115..680]): WHY OPTION A FAILS (NONLINEARITY OF 1/x) ----
    if (tACalc > 0.008) {
      g.tex(
        `\\frac{\\mathbb{E}[Y]}{\\mathbb{E}[X]} = \\frac{1/2}{1/2} = \\textcolor{${P.coral}}{1} \\ne \\textcolor{${P.gold}}{\\infty}`,
        405,
        296,
        33,
        'formula',
        {color: P.white, a: clamp(tACalc * 1.4), write: tACalc, glow: 10},
      );
    }

    if (tNonlin > 0.008) {
      const aN = ease(tNonlin);
      const axInv = createAxes2D({
        x0: 165,
        x1: 635,
        y0: 716,
        y1: 398,
        xRange: [0, 1.12],
        yRange: [0, 8.8],
      });
      drawAxes2D(g, axInv, {
        a: aN * 0.88,
        xTicks: [0.5, 1],
        yTicks: [2],
        xFmt: (v) => (Math.abs(v - 0.5) < 0.01 ? '1/2' : '1'),
        gridAlpha: 0.06,
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, axInv.x1 + 38, axInv.y0, 24, 'formula', {a: aN});
      g.tex(`\\textcolor{${P.coral}}{1/x}`, axInv.x0 + 36, axInv.y1 - 20, 25, 'formula', {a: aN, glow: 8});

      // Shaded divergent area beneath 1/x on (0.115, 1]
      drawShadedUnder(g, axInv, (x) => Math.min(8.6, 1 / Math.max(0.08, x)), 0.118, 1.0, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.28,
        a: aN,
        steps: 64,
      });
      drawCurve2D(g, axInv, (x) => 1 / Math.max(0.08, x), {
        xMin: 0.118,
        xMax: 1.0,
        color: P.coral,
        st: 3.8,
        a: aN,
        t: tNonlin,
        glow: 12,
        steps: 72,
      });

      // Average evaluation point (1/2, 2) vs explosive blowup near x -> 0+
      const sxHalf = axInv.px(0.5);
      const syTwo = axInv.py(2);
      g.line([sxHalf, axInv.y0, sxHalf, syTwo], P.gold, 2.0, aN * 0.8, false, false, true);
      g.line([axInv.x0, syTwo, sxHalf, syTwo], P.gold, 2.0, aN * 0.8, false, false, true);
      drawGlowDot(g, sxHalf, syTwo, 6.0, P.gold, {a: aN, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{g(\\mathbb{E}[X]) = 2}`, sxHalf + 92, syTwo - 16, 22, 'formula', {a: aN, glow: 6});

      g.tex(`\\mathbb{E}[g(X)] \\ne g(\\mathbb{E}[X])`, 405, 804, 29, 'formula', {
        color: P.coral,
        a: clamp(tNonlin * 1.4),
        write: tNonlin,
        glow: 8,
      });
    }

    // ---- RIGHT STAGE (x in [765..1845]): INDEPENDENCE OF FUNCTIONS PROOF FOR OPTION B ----
    const rx = 1295;

    // Row 1 (y = 286): Rewrite Y/X as product Y * (1/X)
    if (tRewriteB > 0.008) {
      g.tex(
        `\\frac{\\textcolor{${P.gold}}{Y}}{\\textcolor{${P.cyan}}{X}} \\;=\\; \\textcolor{${P.gold}}{Y} \\cdot \\left(\\frac{1}{\\textcolor{${P.cyan}}{X}}\\right)`,
        rx,
        286,
        36,
        'formula',
        {color: P.white, a: clamp(tRewriteB * 1.4), write: tRewriteB, glow: 10},
      );
    }

    // Parallel Independence Channels (y in [365..555], ZERO boxes!)
    if (tChanBase > 0.008) {
      const aCh = ease(tChanBase);
      const yTop = 398;
      const yMid = 462;
      const yBot = 526;

      // Left input nodes X (cyan) & Y (gold)
      drawRing(g, 875, yTop, 28, P.cyan, {st: 2.5, a: aCh, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{X}`, 875, yTop, 30, 'formula', {a: aCh, glow: 8});

      drawRing(g, 875, yBot, 28, P.gold, {st: 2.5, a: aCh, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{Y}`, 875, yBot, 30, 'formula', {a: aCh, glow: 8});

      // Glowing emerald independence isolation barrier split cleanly around both \perp emblems!
      g.line([812, yMid, 850, yMid], P.green, 2.2, aCh * 0.78, false, false, true, 8);
      g.tex(`\\textcolor{${P.green}}{\\perp}`, 875, yMid, 24, 'formula', {a: aCh, glow: 8});
      const seg2End = mix(945, 1140, ease(tMapInv));
      g.line([900, yMid, seg2End, yMid], P.green, 2.2, aCh * 0.78, false, false, true, 8);
      if (tMapInv > 0.008) {
        g.line([1190, yMid, mix(1192, 1258, ease(tMapInv)), yMid], P.green, 2.2, ease(tMapInv) * 0.78, false, false, true, 8);
      }

      // Transformed parallel channel outputs (1/X, Y) -> phaseSwap -> (g(X), h(Y))
      if (tMapInv > 0.008) {
        const aM = ease(tMapInv);
        g.line([912, yTop, 1110, yTop], P.cyan, 2.8, aM * 0.92, true, true, false, 8);
        g.line([912, yBot, 1110, yBot], P.gold, 2.8, aM * 0.92, true, true, false, 8);

        drawRing(g, 1165, yTop, 32, P.cyan, {st: 2.5, a: aM, glow: 10});
        drawRing(g, 1165, yBot, 32, P.gold, {st: 2.5, a: aM, glow: 10});
        g.tex(`\\textcolor{${P.green}}{\\perp}`, 1165, yMid, 24, 'formula', {a: aM, glow: 8});

        if (indep1Out > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{X}}`, 1165, yTop, 28, 'formula', {a: aM * indep1Out, glow: 8});
          g.tex(`\\textcolor{${P.gold}}{Y}`, 1165, yBot, 28, 'formula', {a: aM * indep1Out, glow: 8});
        }
        if (indepGenIn > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{g(X)}`, 1165, yTop, 23, 'formula', {a: indepGenIn, glow: 8});
          g.tex(`\\textcolor{${P.gold}}{h(Y)}`, 1165, yBot, 23, 'formula', {a: indepGenIn, glow: 8});
        }
      }

      // Right channel summary: Y perp 1/X -> phaseSwap -> General Theorem X perp Y => g(X) perp h(Y)
      if (tYInvIndep > 0.008 && indep1Out > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} \\;\\textcolor{${P.green}}{\\perp}\\; \\frac{1}{\\textcolor{${P.cyan}}{X}}`,
          1545,
          yMid,
          36,
          'formula',
          {color: P.white, a: clamp(tYInvIndep * 1.4) * indep1Out, write: tYInvIndep, glow: 10},
        );
      }
      if (indepGenIn > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{X} \\perp \\textcolor{${P.gold}}{Y} \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{g(X)} \\perp \\textcolor{${P.gold}}{h(Y)}`,
          1555,
          yMid,
          30,
          'formula',
          {color: P.green, a: indepGenIn, glow: 12},
        );
      }
    }

    // Row 3 (y = 636): Product-of-expectations factorization (Option B locked!)
    if (tProdRule > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\textcolor{${P.gold}}{Y} \\cdot \\frac{1}{\\textcolor{${P.cyan}}{X}}\\right] \\;=\\; \\mathbb{E}[\\textcolor{${P.gold}}{Y}] \\cdot \\mathbb{E}\\!\\left[\\frac{1}{\\textcolor{${P.cyan}}{X}}\\right]`,
        rx,
        636,
        34,
        'formula',
        {color: P.green, a: clamp(tProdRule * 1.4), write: tProdRule, glow: 12},
      );
    }

    // Row 4 (y = 768): Exact value reconciliation (1/2) * integral_0^1 (1/x) dx = +infinity!
    if (tSealVal > 0.008) {
      const aV = ease(tSealVal);
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{1}{2}} \\cdot \\int_0^1 \\frac{1}{\\textcolor{${P.cyan}}{x}}\\,dx \\;=\\; \\frac{1}{2} \\cdot \\textcolor{${P.coral}}{\\infty} \\;=\\; \\textcolor{${P.coral}}{+\\infty}`,
        rx,
        768,
        34,
        'formula',
        {color: P.white, a: clamp(tSealVal * 1.4), write: tSealVal, glow: 12},
      );
      g.line([920, 824, 1670, 824], P.green, 2.2, aV * 0.7, false, false, false, 8);
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
