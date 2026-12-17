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
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSignalWave,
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
// Analytical Probability Models & Pure-Geometry Helpers (0 g.rect())
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact discrete PMFs on positive integer support {1, 2, 3, 4} (distinct asymmetric shapes). */
const PMF_X: readonly {k: number; p: number}[] = [
  {k: 1, p: 0.10},
  {k: 2, p: 0.20},
  {k: 3, p: 0.40},
  {k: 4, p: 0.30},
];

const PMF_Y: readonly {k: number; p: number}[] = [
  {k: 1, p: 0.40},
  {k: 2, p: 0.25},
  {k: 3, p: 0.20},
  {k: 4, p: 0.15},
];

function pmfXVal(k: number): number {
  const hit = PMF_X.find(d => d.k === k);
  return hit ? hit.p : 0;
}

function pmfYVal(k: number): number {
  const hit = PMF_Y.find(d => d.k === k);
  return hit ? hit.p : 0;
}

/** Exact discrete convolution p_W(w) = sum_x p_X(x) p_Y(w - x) (peaks uniquely at w = 5: 0.275). */
function pmfWVal(w: number): number {
  let sum = 0;
  for (const dx of PMF_X) {
    sum += dx.p * pmfYVal(w - dx.k);
  }
  return sum;
}

/** Exact triangular tent PDF for W = X + Y where X, Y iid Uniform[0, 1]. */
function uniformTentPdf(w: number): number {
  if (w <= 0 || w >= 2) return 0;
  return w <= 1 ? w : 2 - w;
}

function clampScreenX(x: number): number {
  return Math.max(66, Math.min(1854, x));
}

function clampScreenY(y: number): number {
  return Math.max(58, Math.min(846, y));
}

/** Evaluate a cubic Bezier point at u in [0, 1]. */
function cubicEval(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const m = 1 - t;
  return [
    m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p1[0],
    m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Smooth circle / ellipse polyline. */
function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0 = 0,
  a1 = Math.PI * 2,
  segs = 48,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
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
    st = 2.8,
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

/** Crisp 3B1B lollipop PMF stem (vertical shaft + luminous cap dot, 0 g.rect()). */
function drawStem(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  color: string,
  {
    a = 1,
    st = 4.6,
    dotR = 7.2,
    glow = 10,
    grow = 1,
  }: {
    a?: number;
    st?: number;
    dotR?: number;
    glow?: number;
    grow?: number;
  } = {},
): void {
  const gAmt = clamp(grow);
  if (a <= 0.006 || gAmt <= 0.006) return;
  const sx = ax.px(xVal);
  const sy0 = ax.py(ax.yRange[0]);
  const sy1 = mix(sy0, ax.py(yVal), gAmt);
  if (Math.abs(sy0 - sy1) > 1.5) {
    g.line([sx, sy0, sx, sy1], color, st, a * 0.94, false, true, false, glow * 0.7);
  }
  drawGlowDot(g, sx, sy1, dotR * Math.min(1, 0.45 + 0.55 * gAmt), color, {
    a,
    glow,
    core: P.white,
    coreRatio: 0.36,
    main: true,
  });
}

/** Pure geometric vector scissors (two crossing blades + two finger rings, 0 g.rect()). */
function drawScissors(
  g: Stage,
  cx: number,
  cy: number,
  {
    scale = 1,
    angle = 0,
    open = 0.28,
    color = P.white as string,
    accent = P.gold as string,
    a = 1,
    glow = 8,
  } = {},
): void {
  if (a <= 0.006) return;
  const bladeLen = 46 * scale;
  const handleLen = 28 * scale;
  const ringR = 11 * scale;

  const rotPt = (lx: number, ly: number): Point => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [cx + lx * c - ly * s, cy + lx * s + ly * c];
  };

  const half = open;
  const b1 = rotPt(Math.cos(half) * bladeLen, Math.sin(half) * bladeLen);
  const b2 = rotPt(Math.cos(-half) * bladeLen, Math.sin(-half) * bladeLen);
  const h1 = rotPt(-Math.cos(half) * handleLen, -Math.sin(half) * handleLen);
  const h2 = rotPt(-Math.cos(-half) * handleLen, -Math.sin(-half) * handleLen);
  const r1 = rotPt(-Math.cos(half) * (handleLen + ringR), -Math.sin(half) * (handleLen + ringR));
  const r2 = rotPt(-Math.cos(-half) * (handleLen + ringR), -Math.sin(-half) * (handleLen + ringR));

  // Crossing blades
  g.line([h1[0], h1[1], b1[0], b1[1]], color, 3.2 * scale, a * 0.96, false, true, false, glow);
  g.line([h2[0], h2[1], b2[0], b2[1]], color, 3.2 * scale, a * 0.96, false, true, false, glow);

  // Finger rings + golden pivot pin
  drawRing(g, r1[0], r1[1], ringR, accent, {st: 2.6 * scale, a: a * 0.94, glow: glow * 0.7});
  drawRing(g, r2[0], r2[1], ringR, accent, {st: 2.6 * scale, a: a * 0.94, glow: glow * 0.7});
  drawGlowDot(g, cx, cy, 4.2 * scale, accent, {a, glow: glow * 0.8});
}

// ---------------------------------------------------------------------------
// Act 3 Scene Painters (s17 - s24) · 100% Frame-Locked to act3_sheet.txt
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s17: Adding Two Independent Random Variables (frames=3372, maxAnimFinish<=3318)
  // =========================================================================
  s17_sum_independent_setup: (g, b) => {
    const intro = b.intro(0.6);
    const tTitle = onAt(b, 226, 48); // "adding[226] two independent random variables[323]"
    const tDefW = onAt(b, 409, 54); // "W[409] equals X[463] plus Y[506]"
    const tXCurve = onAt(b, 463, 56); // "X[463]"
    const tYCurve = onAt(b, 506, 56); // "Y[506]"
    const tIndep = onAt(b, 602, 48); // "strictly[602] independent[625]"

    // Real-world trio (SEG 04)
    const tApp1 = onAt(b, 1012, 54); // "Sequential[1012] service times add delays[1086]"
    const tApp2 = onAt(b, 1151, 56); // "noisy[1151] receivers add signal plus noise[1256]"
    const tApp3 = onAt(b, 1320, 56); // "portfolios[1320] add independent returns[1403]"
    const tAppsDim = onAt(b, 1496, 48); // "Given[1496] the distributions..."

    // Goal & continuous target (SEG 05-06)
    const tStreams = onAt(b, 1519, 76); // "distributions[1519] of X and Y"
    const tTargetW = onAt(b, 1637, 72); // "goal[1637] exact distribution of W[1757]"
    const tContTarget = onAt(b, 1924, 68); // "continuous[1924] density f_W(w)[2066]"

    // Phase 1 -> Phase 2 handoff: Discrete Lattice Warm-Up + Dictionary Bridge (SEG 07-10)
    const [p1Out, p2In] = phaseSwap(onAt(b, 2124, 68)); // "Yet[2124] Tsitsiklis opens with a discrete warm up"
    const tLattice = onAt(b, 2215, 72); // "discrete[2215] ... two dimensional integer lattice[2341]"
    const tCountGlow = onAt(b, 2518, 64); // "crystal clear[2518] counting intuition[2593]"
    const tDict = onAt(b, 2911, 74); // "dictionary[2920] lift straight into continuous integrals[3047]"
    const tSlicePreview = onAt(b, 3223, 76); // "slice[3235] across the sum event[3314]" -> finishes 3299 <= 3318

    // Quiet top section anchor & header
    safeText(g, 'Section 4.1', 155, 68, 24, 'anchor', {color: P.gloss, a: intro * 0.85, weight: 700});
    if (tTitle > 0.005) {
      safeText(g, 'Sum of Independent Variables', 960, 68, 34, 'anchor', {
        color: P.gold,
        a: tTitle * 0.96,
        weight: 700,
      });
    }

    // ---- PHASE 1 (f = 0..2155): Independent Sum Pipeline + Real-World Vignettes ----
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      // Hero Equation W = X + Y & Independence Tag
      if (tDefW > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{W} \\;=\\; \\textcolor{${P.cyan}}{X} \\;+\\; \\textcolor{${P.gold}}{Y}`,
          830,
          154,
          44,
          'formula',
          {a: a1 * clamp(tDefW * 1.5), write: tDefW, glow: 12},
        );
      }
      if (tIndep > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{X} \\;\\perp\\; \\textcolor{${P.gold}}{Y}`,
          1205,
          154,
          36,
          'formula',
          {a: a1 * clamp(tIndep * 1.5), write: tIndep, glow: 10},
        );
      }

      // Left-Top Axes: Known Distribution of X (cyan)
      if (tXCurve > 0.005) {
        const axX = createAxes2D({
          x0: 118,
          x1: 568,
          y0: 368,
          y1: 222,
          xRange: [0, 4],
          yRange: [0, 0.95],
        });
        drawAxes2D(g, axX, {a: a1 * tXCurve * 0.84, gridAlpha: 0});
        const fnX = (x: number) => normalPdf(x, 1.75, 0.54);
        drawAreaUnder(g, axX, fnX, 0.08, 3.92, P.cyan, {fill2: P.blue, fillAlpha: 0.25, a: a1 * tXCurve});
        drawCurve2D(g, axX, fnX, {color: P.cyan, st: 3.8, a: a1 * tXCurve, t: clamp(tXCurve * 1.2), glow: 12});
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 510, 248, 30, 'formula', {a: a1 * tXCurve, glow: 8});
      }

      // Left-Bottom Axes: Known Distribution of Y (gold)
      if (tYCurve > 0.005) {
        const axY = createAxes2D({
          x0: 118,
          x1: 568,
          y0: 562,
          y1: 416,
          xRange: [0, 4],
          yRange: [0, 0.95],
        });
        drawAxes2D(g, axY, {a: a1 * tYCurve * 0.84, gridAlpha: 0});
        const fnY = (y: number) => normalPdf(y, 2.05, 0.58);
        drawAreaUnder(g, axY, fnY, 0.08, 3.92, P.gold, {fill2: P.orange, fillAlpha: 0.24, a: a1 * tYCurve});
        drawCurve2D(g, axY, fnY, {color: P.gold, st: 3.8, a: a1 * tYCurve, t: clamp(tYCurve * 1.2), glow: 12});
        g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, 510, 442, 30, 'formula', {a: a1 * tYCurve, glow: 8});
      }

      // Center Luminous Summation Aperture "+" (pure circle + cross, 0 g.rect())
      if (tDefW > 0.005) {
        const scx = 815;
        const scy = 398;
        const sr = 46;
        g.poly(ellipsePts(scx, scy, sr, sr, 0, Math.PI * 2, 44), {
          fill: P.green,
          fillAlpha: 0.08,
          a: a1 * tDefW,
          st: 0,
        });
        drawRing(g, scx, scy, sr, P.green, {st: 2.6, a: a1 * tDefW * 0.9, glow: 12, segs: 44});
        g.line([scx - 19, scy, scx + 19, scy], P.white, 3.6, a1 * tDefW, false, true, false, 10);
        g.line([scx, scy - 19, scx, scy + 19], P.white, 3.6, a1 * tDefW, false, true, false, 10);

        // Curved streamlines from X & Y into "+"
        const pX0: Point = [586, 308];
        const cX1: Point = [655, 308];
        const cX2: Point = [705, 355];
        const pX1: Point = [764, 386];
        g.bezier(pX0, cX1, cX2, pX1, P.cyan, {
          st: 2.8,
          a: a1 * Math.max(tXCurve * 0.55, tStreams * 0.9),
          t: tXCurve,
          arrow: true,
          glow: 8,
        });

        const pY0: Point = [586, 488];
        const cY1: Point = [655, 488];
        const cY2: Point = [705, 441];
        const pY1: Point = [764, 410];
        g.bezier(pY0, cY1, cY2, pY1, P.gold, {
          st: 2.8,
          a: a1 * Math.max(tYCurve * 0.55, tStreams * 0.9),
          t: tYCurve,
          arrow: true,
          glow: 8,
        });

        // Traveling probability pulses along streamlines during SEG 05
        if (tStreams > 0.01 && tStreams < 0.99) {
          const u = ease(tStreams);
          const qX = cubicEval(pX0, cX1, cX2, pX1, u);
          const qY = cubicEval(pY0, cY1, cY2, pY1, u);
          const pulseA = Math.sin(u * Math.PI);
          drawGlowDot(g, qX[0], qX[1], 6.5, P.cyan, {a: a1 * pulseA, glow: 14});
          drawGlowDot(g, qY[0], qY[1], 6.5, P.gold, {a: a1 * pulseA, glow: 14});
        }
      }

      // Output Stream & Exact Sum Density f_W(w) = N(1.75+2.05, sqrt(0.54^2+0.58^2))
      if (tTargetW > 0.005) {
        g.bezier([868, 398], [945, 398], [1005, 398], [1085, 398], P.green, {
          st: 3.0,
          a: a1 * tTargetW * 0.92,
          t: tTargetW,
          arrow: true,
          glow: 12,
        });

        const axW = createAxes2D({
          x0: 1115,
          x1: 1795,
          y0: 525,
          y1: 265,
          xRange: [0.6, 7.0],
          yRange: [0, 0.65],
        });
        drawAxes2D(g, axW, {a: a1 * tTargetW * 0.86, gridAlpha: 0});
        g.tex(`\\textcolor{${P.green}}{w}`, axW.x1 + 24, axW.y0, 24, 'formula', {a: a1 * tTargetW * 0.9});

        const sigW = Math.hypot(0.54, 0.58);
        const fnW = (w: number) => normalPdf(w, 3.8, sigW);

        // Smooth crossfade from dashed target outline -> luminous filled continuous f_W(w)
        const [aGhost, aSolid] = crossfade(tContTarget);
        if (aGhost > 0.01) {
          drawCurve2D(g, axW, fnW, {
            color: P.green,
            st: 3.0,
            a: a1 * tTargetW * aGhost * 0.82,
            t: clamp(tTargetW * 1.2),
            dashed: true,
            glow: 8,
          });
        }
        if (aSolid > 0.01) {
          drawAreaUnder(g, axW, fnW, 0.8, 6.8, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.30,
            a: a1 * aSolid,
          });
          drawCurve2D(g, axW, fnW, {
            color: P.green,
            st: 4.4,
            a: a1 * aSolid,
            glow: 16,
          });
        }
        const [aAsk, aFw] = phaseSwap(tContTarget);
        if (aAsk > 0.01) {
          g.tex(`\\textcolor{${P.green}}{W = X + Y}`, 1455, 246, 30, 'formula', {
            a: a1 * tTargetW * aAsk,
            glow: 8,
          });
        }
        if (aFw > 0.01) {
          g.tex(`\\textcolor{${P.green}}{f_W(w)}`, 1455, 246, 36, 'formula', {
            a: a1 * aFw,
            glow: 14,
          });
        }
      }

      // Lower Band (y = 635..820): Three Open Real-World Motifs (0 g.rect()!)
      const appsScaleA = mix(1.0, 0.28, ease(tAppsDim));

      // Motif 1: Sequential Service Delays (left, cx = 365)
      if (tApp1 > 0.005) {
        const aM1 = a1 * tApp1 * appsScaleA;
        const yBar = 720;
        const xStart = 165;
        const xMid = 345;
        const xEnd = 565;
        g.line([xStart, yBar, xMid - 4, yBar], P.cyan, 8.0, aM1 * 0.92, false, true, false, 10);
        g.line([xMid + 4, yBar, xEnd, yBar], P.gold, 8.0, aM1 * 0.92, false, true, false, 10);
        drawGlowDot(g, xStart, yBar, 5.5, P.cyan, {a: aM1, glow: 8});
        drawGlowDot(g, xMid, yBar, 5.5, P.white, {a: aM1, glow: 8});
        drawGlowDot(g, xEnd, yBar, 5.5, P.gold, {a: aM1, glow: 8});
        drawBrace(g, xStart, xEnd, yBar + 16, {dir: 'down', depth: 18, color: P.green, a: aM1 * 0.9});
        safeText(g, 'Service Delays', 365, 668, 23, 'anchor', {color: P.lightCyan, a: aM1, weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{T_1} + \\textcolor{${P.gold}}{T_2}`, 365, 782, 24, 'formula', {a: aM1});
      }

      // Motif 2: Signal + Noise (center, cx = 960)
      if (tApp2 > 0.005) {
        const aM2 = a1 * tApp2 * appsScaleA;
        drawSignalWave(g, 745, 920, 722, {amp: 20, cycles: 2.5, color: P.cyan, st: 2.8, a: aM2 * 0.92, glow: 8});
        g.tex(`+`, 950, 722, 26, 'formula', {color: P.white, a: aM2 * 0.9});
        drawSignalWave(g, 980, 1175, 722, {
          amp: 14,
          cycles: 3.0,
          noiseAmp: 15,
          color: P.coral,
          st: 2.4,
          a: aM2 * 0.9,
          glow: 8,
        });
        safeText(g, 'Signal + Noise', 960, 668, 23, 'anchor', {color: P.gold, a: aM2, weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{S} + \\textcolor{${P.coral}}{N}`, 960, 782, 24, 'formula', {a: aM2});
      }

      // Motif 3: Independent Portfolio Returns (right, cx = 1555)
      if (tApp3 > 0.005) {
        const aM3 = a1 * tApp3 * appsScaleA;
        const yBase = 738;
        g.line([1355, yBase, 1755, yBase], P.axis, 1.6, aM3 * 0.65);
        g.line([1375, yBase, 1545, yBase - 32], P.cyan, 3.8, aM3 * 0.94, true, true, false, 8);
        g.line([1545, yBase - 32, 1730, yBase - 68], P.gold, 3.8, aM3 * 0.94, true, true, false, 8);
        g.line([1375, yBase, 1730, yBase - 68], P.green, 2.4, aM3 * 0.78, false, false, true, 6);
        safeText(g, 'Portfolio Returns', 1555, 668, 23, 'anchor', {color: P.green, a: aM3, weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{R_1} + \\textcolor{${P.gold}}{R_2}`, 1555, 782, 24, 'formula', {a: aM3});
      }
    }

    // ---- PHASE 2 (f = 2160..3318): Discrete Integer Lattice -> Continuous Dictionary Bridge ----
    if (p2In > 0.005) {
      const a2 = p2In;

      // Left Stage: 2D Integer Lattice Warm-Up
      const axLat = createAxes2D({
        x0: 155,
        x1: 735,
        y0: 760,
        y1: 235,
        xRange: [-0.3, 5.4],
        yRange: [-0.3, 5.4],
      });
      safeText(g, 'Discrete Warm-Up', 445, 152, 27, 'anchor', {color: P.cyan, a: a2 * 0.96, weight: 700});
      drawAxes2D(g, axLat, {
        a: a2 * Math.max(0.35, tLattice) * 0.88,
        gridAlpha: 0,
        xTicks: [0, 1, 2, 3, 4, 5],
        yTicks: [0, 1, 2, 3, 4, 5],
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, axLat.x1 + 26, axLat.y0, 26, 'formula', {a: a2 * 0.9});
      g.tex(`\\textcolor{${P.gold}}{y}`, axLat.x0, axLat.y1 - 36, 26, 'formula', {a: a2 * 0.9});

      if (tLattice > 0.005) {
        for (let ix = 0; ix <= 5; ix++) {
          for (let iy = 0; iy <= 5; iy++) {
            const onDiag = ix + iy === 4;
            const prog = ease(clamp(tLattice * 1.45 - (ix + iy) * 0.045));
            if (prog <= 0.01) continue;
            const sx = axLat.px(ix);
            const sy = axLat.py(iy);
            const boost = onDiag ? ease(tSlicePreview) : 0;
            const dimOff = onDiag ? 1.0 : mix(1.0, 0.36, ease(tSlicePreview));
            const r = mix(5.5, 9.2, boost);
            const [aBase, aGold] = crossfade(boost);
            if (aBase > 0.01) {
              drawGlowDot(g, sx, sy, r, P.lightCyan, {
                a: a2 * prog * dimOff * aBase * mix(0.75, 0.95, ease(tCountGlow)),
                glow: mix(5, 11, ease(tCountGlow)),
              });
            }
            if (aGold > 0.01) {
              drawGlowDot(g, sx, sy, r, P.gold, {a: a2 * prog * aGold, glow: 16});
              drawRing(g, sx, sy, 14.5, P.gold, {st: 2.2, a: a2 * aGold * 0.85, glow: 8});
            }
          }
        }
      }

      // Preview diagonal slice x + y = w at SEG 10
      if (tSlicePreview > 0.005) {
        const pA: Point = [axLat.px(-0.2), axLat.py(4.2)];
        const pB: Point = [axLat.px(4.2), axLat.py(-0.2)];
        const curB: Point = [mix(pA[0], pB[0], ease(tSlicePreview)), mix(pA[1], pB[1], ease(tSlicePreview))];
        g.line([pA[0], pA[1], curB[0], curB[1]], P.gold, 3.8, a2 * tSlicePreview * 0.94, false, true, false, 14);
        g.tex(`\\textcolor{${P.gold}}{x + y = w}`, axLat.px(3.35), axLat.py(2.25), 30, 'formula', {
          a: a2 * tSlicePreview,
          glow: 10,
        });
      }

      // Center Dictionary Bridge Arcs (SEG 09) — labels cleanly outside curved arcs (zero line crossing!)
      if (tDict > 0.005) {
        safeText(g, 'Dictionary', 960, 290, 25, 'anchor', {color: P.gold, a: a2 * tDict * 0.96, weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{p} \\;\\longrightarrow\\; \\textcolor{${P.green}}{f}`, 960, 356, 32, 'formula', {
          a: a2 * tDict,
          glow: 10,
        });
        drawCalloutArc(g, [795, 438], [1125, 438], {
          bend: -0.15,
          color: P.cyan,
          st: 2.8,
          a: a2 * tDict * 0.92,
          t: tDict,
          arrow: true,
          glow: 10,
        });

        drawCalloutArc(g, [795, 540], [1125, 540], {
          bend: 0.15,
          color: P.gold,
          st: 2.8,
          a: a2 * tDict * 0.92,
          t: tDict,
          arrow: true,
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.gold}}{\\sum_{x}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\int\\!dx}`,
          960,
          648,
          32,
          'formula',
          {a: a2 * tDict, glow: 10},
        );
      }

      // Right Stage: Continuous Integral Destination (fades in on Dictionary lift)
      if (tDict > 0.005) {
        safeText(g, 'Continuous Target', 1475, 152, 27, 'anchor', {color: P.green, a: a2 * tDict * 0.96, weight: 700});
        const axC = createAxes2D({
          x0: 1185,
          x1: 1765,
          y0: 660,
          y1: 355,
          xRange: [-3.2, 3.2],
          yRange: [0, 0.45],
        });
        drawAxes2D(g, axC, {a: a2 * tDict * 0.85, gridAlpha: 0});
        g.tex(`\\textcolor{${P.green}}{w}`, axC.x1 + 24, axC.y0, 24, 'formula', {a: a2 * tDict * 0.9});
        const bell = (w: number) => normalPdf(w, 0, 1.05);
        drawAreaUnder(g, axC, bell, -3.0, 3.0, P.green, {fill2: P.cyan, fillAlpha: 0.28, a: a2 * tDict});
        drawCurve2D(g, axC, bell, {color: P.green, st: 4.0, a: a2 * tDict, t: tDict, glow: 14});

        g.tex(
          `\\textcolor{${P.green}}{f_W(w)} = \\int \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{f_Y(w-x)}\\,dx`,
          1475,
          755,
          28,
          'formula',
          {a: a2 * clamp(tDict * 1.4), write: tDict, glow: 10},
        );
      }
    }
  },

  // =========================================================================
  // s18: Summing Along the Anti-Diagonal Line (frames=3624, maxAnimFinish<=3570)
  // =========================================================================
  s18_discrete_diagonal_sum: (g, b) => {
    const intro = b.intro(0.6);
    const tAsk3 = onAt(b, 480, 54); // "probability[480] that X plus Y equals three[617]"
    const tGrid = onAt(b, 694, 60); // "Plot[694] every possible integer pair..."
    const tDots = onAt(b, 894, 68); // "as dots[894] on the two dimensional lattice[967]"

    // Four pairs along x + y = 3 (SEG 05)
    const tP03 = onAt(b, 1256, 36); // "zero[1256] three[1291]"
    const tP12 = onAt(b, 1330, 36); // "one[1330] two[1348]"
    const tP21 = onAt(b, 1388, 36); // "two[1388] one[1409]"
    const tP30 = onAt(b, 1446, 36); // "three[1446] zero[1463]"
    const tDiag3 = onAt(b, 1528, 62); // "along[1528] one anti diagonal[1619]"
    const tEq3 = onAt(b, 1766, 50); // "x[1766] plus y equals three[1855]"
    const tDimOff = onAt(b, 1907, 52); // "no[1907] point off it can[1961]"
    const tDisjoint = onAt(b, 2110, 56); // "disjoint[2110] outcomes[2137]"
    const tSum3 = onAt(b, 2215, 64); // "add[2215] the probabilities along this diagonal[2324]"

    // Generalize to arbitrary w: slide diagonal 3 -> 5 (SEG 08-10)
    const tGenSwap = onAt(b, 2480, 62); // "any[2496] integer w[2536]"
    const [aW3, aWGen] = phaseSwap(tGenSwap);
    const tTags3Out = offAt(b, 2500, 44);
    const tSlideW = onAt(b, 2590, 140); // "sliding[2590] the diagonal to x plus y equals w[2742]" -> finishes 2730
    const tFixX = onAt(b, 2884, 56); // "X[2884] takes value x[2940]"
    const tCompY = onAt(b, 3047, 64); // "exact[3047] complement w minus x[3160]"
    const tSumSwap = onAt(b, 2940, 56);
    const [aSum3Out, aCompEqIn] = phaseSwap(tSumSwap);
    const tFinalSum = onAt(b, 3433, 72); // "reducing[3433] our search to a clean sum over x[3557]" -> finishes 3505 <= 3570

    const wCur = mix(3.0, 5.0, ease(tSlideW));

    // ---- LEFT STAGE: 2D Integer Lattice (x, y) in {0..5}^2 ----
    const ax = createAxes2D({
      x0: 150,
      x1: 790,
      y0: 785,
      y1: 165,
      xRange: [-0.3, 5.5],
      yRange: [-0.3, 5.5],
    });
    drawAxes2D(g, ax, {
      a: intro * Math.max(0.4, tGrid) * 0.9,
      gridAlpha: 0,
      xTicks: [0, 1, 2, 3, 4, 5],
      yTicks: [0, 1, 2, 3, 4, 5],
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 28, ax.y0, 28, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 36, 28, 'formula', {a: intro * 0.92});

    // Plot all 36 lattice dots (0..5)^2
    if (tDots > 0.005) {
      for (let ix = 0; ix <= 5; ix++) {
        for (let iy = 0; iy <= 5; iy++) {
          const sx = ax.px(ix);
          const sy = ax.py(iy);
          const appear = ease(clamp(tDots * 1.5 - (ix + iy) * 0.045));
          if (appear <= 0.01) continue;

          // Determine smooth highlight level for w=3 pair or active sliding diagonal wCur
          let hi3 = 0;
          if (ix === 0 && iy === 3) hi3 = tP03;
          else if (ix === 1 && iy === 2) hi3 = tP12;
          else if (ix === 2 && iy === 1) hi3 = tP21;
          else if (ix === 3 && iy === 0) hi3 = tP30;

          const distLine = Math.abs(ix + iy - wCur);
          const hiSlide = clamp(1 - distLine * 1.45) * ease(tSlideW);
          const hi = clamp(Math.max(hi3 * (1 - ease(tSlideW)), hiSlide));

          const offFade = mix(1.0, 0.25, ease(tDimOff) * (1 - hi));
          const rad = mix(5.5, 9.8, hi);
          const [aBase, aHi] = crossfade(hi);

          if (aBase > 0.01) {
            drawGlowDot(g, sx, sy, rad, P.lightCyan, {a: appear * offFade * aBase * 0.85, glow: 5});
          }
          if (aHi > 0.01) {
            drawGlowDot(g, sx, sy, rad, P.gold, {a: appear * aHi, glow: 16});
          }

          // Disjoint emerald outcome rings on active diagonal dots
          const ringA = hi * ease(tDisjoint);
          if (ringA > 0.01) {
            drawRing(g, sx, sy, 15.5, P.green, {st: 2.3, a: ringA * 0.88, glow: 8});
          }
        }
      }
    }

    // Glowing Anti-Diagonal Line x + y = wCur (slides smoothly from 3 -> 5!)
    if (tDiag3 > 0.005) {
      const xStart = Math.max(-0.25, wCur - 5.35);
      const xEnd = Math.min(5.35, wCur + 0.25);
      const pA: Point = [ax.px(xStart), ax.py(wCur - xStart)];
      const pB: Point = [ax.px(xEnd), ax.py(wCur - xEnd)];
      const curEnd: Point = [mix(pA[0], pB[0], ease(tDiag3)), mix(pA[1], pB[1], ease(tDiag3))];
      g.line([pA[0], pA[1], curEnd[0], curEnd[1]], P.gold, 3.8, tDiag3 * 0.94, false, true, false, 14);
    }

    // Specific coordinate tags for (0,3), (1,2), (2,1), (3,0) — cleanly offset (+44, -22) and faded before slide
    if (tTags3Out > 0.005) {
      const pairs3: readonly {ix: number; iy: number; t: number; dx: number; dy: number}[] = [
        {ix: 0, iy: 3, t: tP03, dx: 48, dy: -22},
        {ix: 1, iy: 2, t: tP12, dx: 48, dy: -22},
        {ix: 2, iy: 1, t: tP21, dx: 48, dy: -22},
        {ix: 3, iy: 0, t: tP30, dx: 46, dy: -28},
      ];
      for (const p of pairs3) {
        const aTag = p.t * tTags3Out;
        if (aTag > 0.01) {
          g.tex(`(${p.ix},${p.iy})`, ax.px(p.ix) + p.dx, ax.py(p.iy) + p.dy, 22, 'formula', {
            color: P.gold,
            a: aTag * 0.96,
            glow: 6,
          });
        }
      }
    }

    // Generalized Representative Point (x, w - x) at (2, 3) on w = 5 diagonal (SEG 09-10)
    if (tFixX > 0.005) {
      const rx = 2;
      const ry = 3;
      const sx = ax.px(rx);
      const sy = ax.py(ry);
      // Dashed cyan drop-line down to x-axis (arrow=false!)
      const dropY = mix(sy, ax.y0, ease(tFixX));
      g.line([sx, sy, sx, dropY], P.cyan, 2.6, tFixX * 0.92, false, false, true, 8);
      drawGlowDot(g, sx, ax.y0, 6.2, P.cyan, {a: tFixX, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{x}`, sx + 24, ax.y0 - 24, 24, 'formula', {a: tFixX, glow: 8});

      // Dashed gold projection left to y = w - x (arrow=false!)
      if (tCompY > 0.005) {
        const projX = mix(sx, ax.x0, ease(tCompY));
        g.line([sx, sy, projX, sy], P.gold, 2.6, tCompY * 0.92, false, false, true, 8);
        drawGlowDot(g, ax.x0, sy, 6.2, P.gold, {a: tCompY, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{w - x}`, ax.x0 + 52, sy - 24, 23, 'formula', {a: tCompY, glow: 8});

        // Radiant focus ring & callout tag (x, w - x)
        drawRing(g, sx, sy, 20, P.white, {st: 2.6, a: tCompY * 0.92, glow: 12});
        drawCalloutArc(g, [sx + 84, sy - 58], [sx + 19, sy - 15], {
          bend: -0.22,
          color: P.gold,
          st: 2.2,
          a: tCompY * 0.9,
          t: tCompY,
          arrow: true,
          glow: 8,
        });
        g.tex(
          `(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.gold}}{w - x})`,
          sx + 132,
          sy - 74,
          26,
          'formula',
          {a: tCompY, glow: 10},
        );
      }
    }

    // ---- RIGHT STAGE: Progressive Algebraic Derivation (x = 950..1830) ----
    const rcx = 1380;
    safeText(g, 'Anti-Diagonal Sum Event', rcx, 96, 32, 'anchor', {color: P.gold, a: intro * 0.96, weight: 700});
    g.line([1030, 134, 1730, 134], P.axis, 1.4, intro * 0.48);

    // Target Event: P(X + Y = 3) -> phaseSwap -> P(X + Y = w)
    if (tAsk3 > 0.005 && aW3 > 0.01) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{Y} = \\textcolor{${P.gold}}{3})`,
        rcx,
        220,
        40,
        'formula',
        {a: clamp(tAsk3 * 1.5) * aW3, write: tAsk3, glow: 12},
      );
    }
    if (aWGen > 0.01) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{Y} = \\textcolor{${P.green}}{w})`,
        rcx,
        220,
        40,
        'formula',
        {a: aWGen, glow: 12},
      );
    }

    // Anti-Diagonal Line Equation: x + y = 3 -> phaseSwap -> x + y = w
    if (tEq3 > 0.005 && aW3 > 0.01) {
      g.tex(
        `\\text{Diagonal:}\\quad \\textcolor{${P.cyan}}{x} + \\textcolor{${P.gold}}{y} = \\textcolor{${P.gold}}{3}`,
        rcx,
        326,
        34,
        'formula',
        {a: clamp(tEq3 * 1.5) * aW3, write: tEq3, glow: 10},
      );
    }
    if (aWGen > 0.01) {
      g.tex(
        `\\text{Diagonal:}\\quad \\textcolor{${P.cyan}}{x} + \\textcolor{${P.gold}}{y} = \\textcolor{${P.green}}{w}`,
        rcx,
        326,
        34,
        'formula',
        {a: aWGen, glow: 10},
      );
    }

    // Middle Slot (y = 468): Disjoint Sum for w=3 -> phaseSwap -> Complement y = w - x
    if (tDisjoint > 0.005 && aSum3Out > 0.01) {
      g.tex(
        `\\textcolor{${P.green}}{\\text{Disjoint pairs:}}`,
        rcx,
        420,
        25,
        'formula',
        {a: tDisjoint * aSum3Out * 0.92},
      );
    }
    if (tSum3 > 0.005 && aSum3Out > 0.01) {
      g.tex(
        `P(0,3) + P(1,2) + P(2,1) + P(3,0) + \\cdots`,
        rcx,
        482,
        28,
        'formula',
        {a: clamp(tSum3 * 1.5) * aSum3Out, write: tSum3, glow: 10},
      );
    }
    if (aCompEqIn > 0.01 && tCompY > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{X = x} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{Y = w - x}`,
        rcx,
        458,
        36,
        'formula',
        {a: aCompEqIn * clamp(tCompY * 1.5), write: tCompY, glow: 12},
      );
    }

    // Climax 1D Sum Over x (y = 635)
    if (tFinalSum > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{P(W = w)} \\;=\\; \\sum_{x} P(\\textcolor{${P.cyan}}{X = x},\\; \\textcolor{${P.gold}}{Y = w - x})`,
        rcx,
        620,
        33,
        'formula',
        {a: clamp(tFinalSum * 1.5), write: tFinalSum, glow: 14},
      );
      drawBrace(g, 1145, 1615, 672, {dir: 'down', depth: 18, color: P.green, a: tFinalSum * 0.88});
      safeText(g, 'One-Dimensional Sum', rcx, 732, 24, 'anchor', {
        color: P.green,
        a: tFinalSum * 0.94,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s19: Discrete Convolution Formula (frames=4028, maxAnimFinish<=3974)
  // =========================================================================
  s19_discrete_convolution_formula: (g, b) => {
    const intro = b.intro(0.6);
    const tJointSum = onAt(b, 540, 58); // "p_W(w)[540] sums joint probabilities[685]"
    const tIndepBadge = onAt(b, 1067, 54); // "independence[1067] turns this sum into a master formula"
    const tFactorEq = onAt(b, 1417, 58); // "joint[1417] probability factors cleanly into a product[1567]"
    const tMarginals = onAt(b, 1352, 62); // "independent[1352]"

    // Concrete point (2, 1) -> general (x, w - x) via phaseSwap
    const tEx21 = onAt(b, 1705, 50); // "point[1705] two comma one[1751] contributes p_X(2) p_Y(1)"
    const tGenTerm = onAt(b, 2066, 52); // "every[2066] diagonal point contributes p_X(x) p_Y(w-x)"
    const [aFactOnly, aEx21In] = phaseSwap(tEx21);
    const [aBeforeGen, aGenIn] = phaseSwap(tGenTerm);

    const tSweepDiag = onAt(b, 2430, 86); // "Summing[2430] across all x"
    const tMasterEq = onAt(b, 2767, 78); // "p_W(w) = sum_x p_X(x) p_Y(w - x)[2767..3166]"

    // Phase 2: Binary Operator & Scissors Preview (SEG 09-10)
    const [p1Out, p2In] = phaseSwap(onAt(b, 3255, 62)); // "Tsitsiklis[3271] frames convolution as a binary operator"
    const tOpIn = onAt(b, 3443, 62); // "feed in two PMFs[3486]"
    const tOpOut = onAt(b, 3540, 68); // "get one new PMF[3595]"
    const tScissorTease = onAt(b, 3848, 86); // "vivid graphical recipe[3848] with a pair of scissors[3956]" -> finishes 3934 <= 3974

    // Top Header
    safeText(g, 'Discrete Convolution', 960, 66, 34, 'anchor', {color: P.gold, a: intro * 0.96, weight: 700});

    // ---- PHASE 1 (f = 0..3285): Lattice Factorization + Master Formula ----
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      // Left Lattice (x, y) in {0..4}^2 with Marginal PMF Glow
      const axL = createAxes2D({
        x0: 145,
        x1: 665,
        y0: 765,
        y1: 245,
        xRange: [-0.3, 4.4],
        yRange: [-0.3, 4.4],
      });
      drawAxes2D(g, axL, {
        a: a1 * 0.88,
        gridAlpha: 0,
        xTicks: [0, 1, 2, 3, 4],
        yTicks: [0, 1, 2, 3, 4],
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 26, axL.y0, 26, 'formula', {a: a1 * 0.9});
      g.tex(`\\textcolor{${P.gold}}{y}`, axL.x0, axL.y1 - 34, 26, 'formula', {a: a1 * 0.9});

      // Diagonal line x + y = 3
      g.line([axL.px(-0.2), axL.py(3.2), axL.px(3.2), axL.py(-0.2)], P.gold, 3.2, a1 * 0.85, false, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{x + y = w}`, axL.px(2.95), axL.py(1.65), 24, 'formula', {a: a1 * 0.9, glow: 8});

      // Subtle marginal ticks glowing along x (cyan) and y (gold) once independence fires
      if (tMarginals > 0.005) {
        for (let k = 1; k <= 4; k++) {
          drawGlowDot(g, axL.px(k), axL.y0, 5.2, P.cyan, {a: a1 * tMarginals * 0.85, glow: 8});
          drawGlowDot(g, axL.x0, axL.py(k), 5.2, P.gold, {a: a1 * tMarginals * 0.85, glow: 8});
        }
      }

      // Lattice dots: diagonal points light up sequentially on tSweepDiag
      for (let ix = 0; ix <= 4; ix++) {
        for (let iy = 0; iy <= 4; iy++) {
          const sx = axL.px(ix);
          const sy = axL.py(iy);
          const onDiag = ix + iy === 3;
          const is21 = ix === 2 && iy === 1;
          if (!onDiag) {
            drawGlowDot(g, sx, sy, 4.6, P.lightCyan, {a: a1 * 0.25, glow: 0});
          } else {
            const sweepHi = ease(clamp(tSweepDiag * 1.6 - ix * 0.18));
            const focus21 = is21 ? aEx21In * aBeforeGen : 0;
            const dotCol = is21 && focus21 > 0.05 ? P.gold : P.gold;
            drawGlowDot(g, sx, sy, mix(7.5, 10.5, Math.max(focus21, sweepHi)), dotCol, {
              a: a1 * 0.96,
              glow: mix(10, 18, Math.max(focus21, sweepHi)),
            });
            if (sweepHi > 0.01) {
              drawRing(g, sx, sy, 15.5, P.green, {st: 2.3, a: a1 * sweepHi * 0.9, glow: 8});
            }
          }
        }
      }

      // Spotlight projections for concrete node (2, 1) during SEG 05
      const aSpot21 = a1 * aEx21In * aBeforeGen;
      if (aSpot21 > 0.01) {
        const sx2 = axL.px(2);
        const sy1 = axL.py(1);
        g.line([sx2, sy1, sx2, axL.y0], P.cyan, 2.8, aSpot21 * 0.92, false, false, true, 8);
        g.line([sx2, sy1, axL.x0, sy1], P.gold, 2.8, aSpot21 * 0.92, false, false, true, 8);
        drawRing(g, sx2, sy1, 18, P.white, {st: 2.6, a: aSpot21 * 0.95, glow: 12});
        g.tex(`(2, 1)`, sx2 + 44, sy1 - 24, 24, 'formula', {color: P.gold, a: aSpot21, glow: 8});
        g.tex(`\\textcolor{${P.cyan}}{p_X(2)}`, sx2 + 48, axL.y0 - 26, 22, 'formula', {a: aSpot21, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{p_Y(1)}`, axL.x0 + 54, sy1 - 22, 22, 'formula', {a: aSpot21, glow: 8});
      }

      // General point (x, w - x) spotlight during SEG 06-08
      if (aGenIn > 0.01) {
        const sx1 = axL.px(1);
        const sy2 = axL.py(2);
        g.line([sx1, sy2, sx1, axL.y0], P.cyan, 2.4, a1 * aGenIn * 0.85, false, false, true, 8);
        g.line([sx1, sy2, axL.x0, sy2], P.gold, 2.4, a1 * aGenIn * 0.85, false, false, true, 8);
        g.tex(
          `(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.gold}}{w-x})`,
          sx1 + 66,
          sy2 - 30,
          24,
          'formula',
          {a: a1 * aGenIn, glow: 8},
        );
      }

      // ---- RIGHT DERIVATION COLUMN (x = 800..1850) ----
      const rcx = 1320;

      // Line 1: Joint probability sum (SEG 02)
      if (tJointSum > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{p_W(w)} \\;=\\; \\sum_{x} P(\\textcolor{${P.cyan}}{X = x},\\; \\textcolor{${P.gold}}{Y = w - x})`,
          rcx,
          196,
          34,
          'formula',
          {a: a1 * clamp(tJointSum * 1.5), write: tJointSum, glow: 10},
        );
      }

      // Independence Bridge Badge & Downward Arc (SEG 03)
      if (tIndepBadge > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{X} \\;\\perp\\; \\textcolor{${P.gold}}{Y}\\quad (\\text{Independence})`,
          rcx + 150,
          302,
          28,
          'formula',
          {color: P.green, a: a1 * tIndepBadge, glow: 10},
        );
        drawCalloutArc(g, [rcx - 45, 248], [rcx - 45, 362], {
          bend: 0.25,
          color: P.green,
          st: 2.8,
          a: a1 * tIndepBadge * 0.92,
          t: tIndepBadge,
          arrow: true,
          glow: 10,
        });
      }

      // Line 2 (y = 424): Product Factorization -> (2, 1) Concrete Term -> General Term (strict phaseSwap!)
      if (tFactorEq > 0.005 && aFactOnly > 0.01) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{X = x},\\, \\textcolor{${P.gold}}{Y = w - x}) \\;=\\; \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.gold}}{p_Y(w - x)}`,
          rcx,
          424,
          31,
          'formula',
          {a: a1 * clamp(tFactorEq * 1.5) * aFactOnly, write: tFactorEq, glow: 10},
        );
      }
      if (aEx21In > 0.01 && aBeforeGen > 0.01) {
        g.tex(
          `(2, 1) \\;\\longmapsto\\; \\textcolor{${P.cyan}}{p_X(2)}\\cdot\\textcolor{${P.gold}}{p_Y(1)}`,
          rcx,
          424,
          36,
          'formula',
          {a: a1 * aEx21In * aBeforeGen, glow: 12},
        );
      }
      if (aGenIn > 0.01) {
        g.tex(
          `(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.gold}}{w - x}) \\;\\longmapsto\\; \\textcolor{${P.cyan}}{p_X(x)}\\cdot\\textcolor{${P.gold}}{p_Y(w - x)}`,
          rcx,
          424,
          34,
          'formula',
          {a: a1 * aGenIn, glow: 12},
        );
      }

      // Climax Hero Formula: Discrete Convolution (y = 635, SEG 08)
      if (tMasterEq > 0.005) {
        g.line([860, 520, 1780, 520], P.gold, 1.5, a1 * tMasterEq * 0.55, false, false, false, 6);
        g.tex(
          `\\textcolor{${P.green}}{p_W(w)} \\;=\\; \\sum_{x} \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.gold}}{p_Y(w - x)}`,
          rcx,
          632,
          44,
          'formula',
          {a: a1 * clamp(tMasterEq * 1.5), write: tMasterEq, glow: 16},
        );
        drawBrace(g, 1020, 1620, 700, {dir: 'down', depth: 18, color: P.gold, a: a1 * tMasterEq * 0.9});
        safeText(g, 'Discrete Convolution Formula', rcx, 762, 25, 'anchor', {
          color: P.gold,
          a: a1 * tMasterEq * 0.96,
          weight: 700,
        });
      }
    }

    // ---- PHASE 2 (f = 3290..3974): Binary Operator + Scissors Teaser ----
    if (p2In > 0.005) {
      const a2 = p2In;

      // Top operator notation
      g.tex(
        `\\textcolor{${P.green}}{p_W} \\;=\\; \\textcolor{${P.cyan}}{p_X} \\;\\textcolor{${P.gold}}{\\ast}\\; \\textcolor{${P.gold}}{p_Y}`,
        960,
        152,
        42,
        'formula',
        {a: a2, glow: 14},
      );

      // Left-Top Mini Stem PMF p_X
      const axX = createAxes2D({x0: 125, x1: 585, y0: 410, y1: 240, xRange: [0, 5], yRange: [0, 0.48]});
      drawAxes2D(g, axX, {a: a2 * Math.max(0.35, tOpIn) * 0.85, gridAlpha: 0, xTicks: [1, 2, 3, 4]});
      for (const d of PMF_X) {
        drawStem(g, axX, d.k, d.p, P.cyan, {a: a2 * Math.max(0.4, tOpIn), grow: Math.max(0.4, tOpIn), st: 4.5, dotR: 6.5});
      }
      g.tex(`\\textcolor{${P.cyan}}{p_X}`, 195, 255, 30, 'formula', {a: a2, glow: 8});

      // Left-Bottom Mini Stem PMF p_Y
      const axY = createAxes2D({x0: 125, x1: 585, y0: 720, y1: 550, xRange: [0, 5], yRange: [0, 0.48]});
      drawAxes2D(g, axY, {a: a2 * Math.max(0.35, tOpIn) * 0.85, gridAlpha: 0, xTicks: [1, 2, 3, 4]});
      for (const d of PMF_Y) {
        drawStem(g, axY, d.k, d.p, P.gold, {a: a2 * Math.max(0.4, tOpIn), grow: Math.max(0.4, tOpIn), st: 4.5, dotR: 6.5});
      }
      g.tex(`\\textcolor{${P.gold}}{p_Y}`, 345, 560, 30, 'formula', {a: a2, glow: 8});

      // Center Convolution Operator "*" Aperture (pure circle, 0 g.rect())
      const ocx = 875;
      const ocy = 485;
      g.poly(ellipsePts(ocx, ocy, 52, 52, 0, Math.PI * 2, 48), {fill: P.gold, fillAlpha: 0.08, a: a2, st: 0});
      drawRing(g, ocx, ocy, 52, P.gold, {st: 2.8, a: a2 * 0.94, glow: 14, segs: 48});
      g.tex(`\\textcolor{${P.gold}}{\\ast}`, ocx, ocy + 4, 52, 'formula', {a: a2, glow: 14});
      safeText(g, 'Binary Operator', ocx, 580, 23, 'anchor', {color: P.gold, a: a2 * 0.92, weight: 700});

      // Curved Input & Output Streamlines
      g.bezier([608, 330], [700, 330], [755, 445], [818, 468], P.cyan, {
        st: 2.8,
        a: a2 * Math.max(0.4, tOpIn) * 0.9,
        t: Math.max(0.3, tOpIn),
        arrow: true,
        glow: 10,
      });
      g.bezier([608, 640], [700, 640], [755, 525], [818, 502], P.gold, {
        st: 2.8,
        a: a2 * Math.max(0.4, tOpIn) * 0.9,
        t: Math.max(0.3, tOpIn),
        arrow: true,
        glow: 10,
      });

      if (tOpOut > 0.005) {
        g.bezier([935, 485], [1000, 485], [1055, 485], [1125, 485], P.green, {
          st: 3.2,
          a: a2 * tOpOut * 0.94,
          t: tOpOut,
          arrow: true,
          glow: 12,
        });

        // Right Output Synthesized PMF p_W(w) on w = 1..9
        const axW = createAxes2D({x0: 1155, x1: 1810, y0: 660, y1: 315, xRange: [1, 9], yRange: [0, 0.34]});
        drawAxes2D(g, axW, {a: a2 * tOpOut * 0.88, gridAlpha: 0, xTicks: [2, 3, 4, 5, 6, 7, 8]});
        for (let w = 2; w <= 8; w++) {
          const prog = ease(clamp(tOpOut * 1.45 - (w - 2) * 0.06));
          drawStem(g, axW, w, pmfWVal(w), P.green, {a: a2 * prog, grow: prog, st: 5.0, dotR: 7.2, glow: 12});
        }
        g.tex(`\\textcolor{${P.green}}{p_W(w)}`, 1482, 290, 34, 'formula', {a: a2 * tOpOut, glow: 12});
      }

      // Scissors Teaser Gliding Beside p_Y (SEG 10)
      if (tScissorTease > 0.005) {
        const uS = ease(tScissorTease);
        const scX = mix(640, 565, uS);
        const scY = 635;
        const snip = 0.22 + 0.14 * Math.cos(uS * Math.PI * 2);
        drawScissors(g, scX, scY, {scale: 1.05, angle: Math.PI, open: snip, a: a2 * tScissorTease, glow: 12});
        safeText(g, 'Scissors Recipe', 565, 792, 23, 'anchor', {
          color: P.gold,
          a: a2 * tScissorTease * 0.94,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s20: Tsitsiklis's Scissors Demo: Flipping at w = 0 (frames=3839, maxAnimFinish<=3785)
  // =========================================================================
  s20_flip_scissors_w0: (g, b) => {
    const intro = b.intro(0.6);
    const tScissorsIntro = onAt(b, 242, 62); // "imaginary pair of scissors[274]"
    const tTopX = onAt(b, 541, 60); // "p_X(x)[541] on top[600]"
    const tBotY = onAt(b, 672, 60); // "p_Y(y)[672] below[730]"
    const tSumGen = onAt(b, 848, 56); // "evaluate convolution sum[860]"
    const tSetW0 = onAt(b, 1286, 54); // "set w equals zero[1286..1338]"
    const tPlugW0 = onAt(b, 1540, 66); // "sum_x p_X(x) p_Y(-x)[1548..1794]"
    const tMinusHi = onAt(b, 1864, 58); // "minus sign inside p_Y(-x)[1864..2003]"
    const tCutOut = onAt(b, 2500, 96); // "Cut out[2500] p_Y with your scissors[2581]"
    const tFlip = onAt(b, 2640, 126); // "flip[2640] it horizontally across the vertical axis[2754]" -> finishes 2766
    const tRays = onAt(b, 2863, 96); // "cross multiply[2863] every top stem with flipped stem..."
    const tZeroOverlap = onAt(b, 3338, 68); // "sits left of zero with zero overlap[3474]"
    const tOutAxis = onAt(b, 3550, 56); // "every product zero[3550]"
    const tRecordW0 = onAt(b, 3644, 72); // "record p_W(0) = 0[3644..3744]" -> finishes 3716 <= 3785

    const [aGenHdr, aW0Hdr] = phaseSwap(tSetW0);
    const [aBeforePlug, aPlugEq] = phaseSwap(tPlugW0);
    const [aLabelY, aLabelFlipY] = phaseSwap(onAt(b, 2680, 58));

    // Shared Horizontal Coordinate System across all three axes: x in [-5, 6]
    const X_RANGE: readonly [number, number] = [-5, 6];
    const AX_X0 = 155;
    const AX_X1 = 1485;

    // ---- TOP FORMULA STAGE (y = 74) ----
    if (intro > 0.005 && aGenHdr > 0.01) {
      if (tSumGen < 0.01) {
        safeText(g, 'Graphical Convolution', 960, 74, 34, 'anchor', {
          color: P.gold,
          a: intro * aGenHdr * 0.96,
          weight: 700,
        });
      } else {
        const [aTit, aEq] = phaseSwap(tSumGen);
        if (aTit > 0.01) {
          safeText(g, 'Graphical Convolution', 960, 74, 34, 'anchor', {
            color: P.gold,
            a: intro * aGenHdr * aTit * 0.96,
            weight: 700,
          });
        }
        if (aEq > 0.01) {
          g.tex(
            `\\textcolor{${P.green}}{p_W(w)} \\;=\\; \\sum_{x} \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.gold}}{p_Y(w - x)}`,
            960,
            78,
            34,
            'formula',
            {a: aGenHdr * aEq, glow: 10},
          );
        }
      }
    }
    if (aW0Hdr > 0.01 && aBeforePlug > 0.01) {
      g.tex(
        `\\text{Anchor Case:}\\quad \\textcolor{${P.gold}}{w = 0}`,
        960,
        78,
        36,
        'formula',
        {a: aW0Hdr * aBeforePlug, glow: 12},
      );
    }
    if (aPlugEq > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{w = 0}:\\quad \\textcolor{${P.green}}{p_W(0)} \\;=\\; \\sum_{x} \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.coral}}{p_Y(-x)}`,
        960,
        78,
        36,
        'formula',
        {a: aPlugEq, glow: mix(10, 18, ease(tMinusHi))},
      );
    }

    // ---- UPPER AXIS: Stationary p_X(x) on {1, 2, 3, 4} ----
    const axX = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 330,
      y1: 165,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    const xZeroPx = axX.px(0);

    // Subtle vertical zero mirror guide spanning top & middle axes
    const mirrorA = Math.max(intro * 0.22, ease(tMinusHi) * 0.72, ease(tFlip) * 0.92);
    g.line([xZeroPx, 152, xZeroPx, 610], P.gold, mix(1.4, 2.8, ease(tFlip)), mirrorA, false, false, true, ease(tFlip) * 10);

    if (tTopX > 0.005) {
      drawAxes2D(g, axX, {
        a: tTopX * 0.88,
        gridAlpha: 0,
        xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5],
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 26, axX.y0, 24, 'formula', {a: tTopX * 0.9});
      for (const d of PMF_X) {
        const gStem = ease(clamp(tTopX * 1.4 - (d.k - 1) * 0.08));
        drawStem(g, axX, d.k, d.p, P.cyan, {a: tTopX, grow: gStem, st: 5.0, dotR: 7.5, glow: 12});
      }
      g.tex(`\\textcolor{${P.cyan}}{p_X(x)}`, 1675, 248, 34, 'formula', {a: tTopX, glow: 10});
    }

    // ---- LOWER AXIS: p_Y(y) -> Scissors Cut -> Horizontal Mirror Flip p_Y(-x) ----
    const axY = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 595,
      y1: 430,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    if (tBotY > 0.005) {
      drawAxes2D(g, axY, {
        a: tBotY * 0.88,
        gridAlpha: 0,
        xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5],
      });

      // Right label: p_Y(y) -> phaseSwap -> p_Y(-x)
      if (aLabelY > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{p_Y(y)}`, 1675, 512, 34, 'formula', {a: tBotY * aLabelY, glow: 10});
      }
      if (aLabelFlipY > 0.01) {
        g.tex(`\\textcolor{${P.coral}}{p_Y(-x)}`, 1675, 512, 34, 'formula', {a: aLabelFlipY, glow: 12});
      }

      // Scissors Cutout Dashed Perimeter around p_Y on [0.55, 4.45] before flip completes
      const cutVis = tCutOut * (1 - ease(clamp((tFlip - 0.15) / 0.45)));
      if (cutVis > 0.01) {
        const cx0 = axY.px(0.55);
        const cx1 = axY.px(4.45);
        const cy0 = axY.y1 + 6;
        const cy1 = axY.y0 + 6;
        g.path(
          [
            [cx0, cy1],
            [cx0, cy0],
            [cx1, cy0],
            [cx1, cy1],
            [cx0, cy1],
          ],
          P.gold,
          2.0,
          cutVis * 0.82,
          false,
          true,
          8,
        );
      }

      // Animated Scissors: gentle intro gesture (SEG 01) + live snipping cut across p_Y (SEG 08)
      const introScA = tScissorsIntro * offAt(b, 480, 44);
      if (introScA > 0.01) {
        drawScissors(g, 960, 455, {
          scale: 1.4,
          angle: -0.35,
          open: 0.25 + 0.12 * Math.sin(ease(tScissorsIntro) * Math.PI),
          a: introScA,
          glow: 14,
        });
      }
      if (cutVis > 0.01) {
        const uCut = ease(tCutOut);
        const scX = mix(axY.px(4.45), axY.px(0.55), uCut);
        const scY = axY.y1 + 6;
        const snip = 0.16 + 0.16 * Math.abs(Math.sin(uCut * Math.PI * 3));
        drawScissors(g, scX, scY, {scale: 0.95, angle: Math.PI, open: snip, a: cutVis, glow: 12});
      }

      // True 180-degree Horizontal Reflection Across Vertical Axis x = 0!
      // Each stem k in {1..4} glides smoothly via k * cos(u * pi) from +k to -k with dual-layer gold->coral crossfade
      const uFlip = ease(tFlip);
      const flipCos = Math.cos(uFlip * Math.PI);
      const [aGold, aCoral] = crossfade(tFlip);

      for (const d of PMF_Y) {
        const gStem = ease(clamp(tBotY * 1.4 - (d.k - 1) * 0.08));
        const xPos = d.k * flipCos;
        if (aGold > 0.01) {
          drawStem(g, axY, xPos, d.p, P.gold, {a: tBotY * aGold, grow: gStem, st: 5.0, dotR: 7.5, glow: 12});
        }
        if (aCoral > 0.01) {
          drawStem(g, axY, xPos, d.p, P.coral, {a: tBotY * aCoral, grow: gStem, st: 5.0, dotR: 7.5, glow: 12});
        }
      }

      // Delicate curved reflection arcs over the vertical axis during the flip
      const arcGlow = Math.sin(uFlip * Math.PI);
      if (arcGlow > 0.02) {
        for (const k of [1, 2, 3, 4]) {
          drawCalloutArc(g, [axY.px(k), axY.py(pmfYVal(k))], [axY.px(-k), axY.py(pmfYVal(k))], {
            bend: 0.24,
            color: P.coral,
            st: 1.8,
            a: arcGlow * 0.65,
            arrow: true,
            glow: 6,
          });
        }
      }
    }

    // ---- VERTICAL CROSS-MULTIPLICATION ALIGNMENT RAYS (SEG 09-10, cleanly clearing axX ticks!) ----
    if (tRays > 0.005) {
      const yClearTicks = axX.y0 + 44;
      // Positive x = 1..4: top has p_X(x) > 0, bottom has p_Y(-x) = 0
      for (const k of [1, 2, 3, 4]) {
        const sx = axX.px(k);
        const botY = mix(yClearTicks, axY.y0, ease(tRays));
        g.line([sx, yClearTicks, sx, botY], P.cyan, 1.8, tRays * 0.56, false, false, true, 4);
        drawRing(g, sx, axY.y0, 5.5, P.axis, {st: 1.8, a: tRays * 0.85, glow: 0});
      }
      // Negative x = -4..-1: bottom has p_Y(-x) > 0, top has p_X(x) = 0
      for (const k of [-4, -3, -2, -1]) {
        const sx = axX.px(k);
        const botY = axY.py(pmfYVal(-k)) - 10;
        const topY = mix(botY, yClearTicks, ease(tRays));
        g.line([sx, botY, sx, topY], P.coral, 1.8, tRays * 0.56, false, false, true, 4);
        drawRing(g, sx, axX.y0, 5.5, P.axis, {st: 1.8, a: tRays * 0.85, glow: 0});
      }
    }

    // Zero Overlap Status Anchor on Right Margin (clean vertical separation from p_Y and p_W!)
    if (tZeroOverlap > 0.005) {
      safeText(g, 'Zero Overlap', 1675, 650, 26, 'anchor', {
        color: P.coral,
        a: tZeroOverlap * 0.96,
        weight: 700,
      });
    }

    // ---- BOTTOM OUTPUT AXIS: Recording p_W(0) = 0 (SEG 11) ----
    if (tOutAxis > 0.005) {
      const axW = createAxes2D({
        x0: AX_X0,
        x1: AX_X1,
        y0: 815,
        y1: 705,
        xRange: X_RANGE,
        yRange: [0, 0.34],
      });
      drawAxes2D(g, axW, {
        a: tOutAxis * 0.88,
        gridAlpha: 0,
        xTicks: [0, 1, 2, 3, 4, 5],
      });
      g.tex(`\\textcolor{${P.green}}{w}`, axW.x1 + 26, axW.y0, 24, 'formula', {a: tOutAxis * 0.9});

      if (tRecordW0 > 0.005) {
        drawGlowDot(g, axW.px(0), axW.y0, 9.0, P.green, {a: tRecordW0, glow: 16});
        drawRing(g, axW.px(0), axW.y0, 16.0, P.gold, {st: 2.4, a: tRecordW0 * 0.9, glow: 10});
        g.tex(`\\textcolor{${P.green}}{p_W(0) = 0}`, 1675, 760, 34, 'formula', {
          a: clamp(tRecordW0 * 1.5),
          write: tRecordW0,
          glow: 14,
        });
      }
    }
  },

  // =========================================================================
  // s21: Sliding the Flipped Plot to w = 5 (frames=4114, maxAnimFinish<=4060)
  // =========================================================================
  s21_shift_and_multiply_w5: (g, b) => {
    const intro = b.intro(0.6);
    const tW5Badge = onAt(b, 274, 48); // "w[274] equals five[307]"
    const tRewrite = onAt(b, 416, 60); // "Rewrite p_Y(5 - x)[416..530]"
    const tRewriteRhs = onAt(b, 631, 64); // "as p_Y(-(x - 5))[631..788]"

    // Rigid rightward shift 0 -> 5 (SEG 03-04)
    const tSlide = onAt(b, 1102, 468); // "slides[1102] ... straight underneath x equals five[1588]" -> finishes 1570
    const shift = 5.0 * ease(tSlide);

    // Column-by-column exact alignments (SEG 06-08)
    const tCol1 = onAt(b, 1958, 48); // "x = 1 ... y = 4"
    const tCol2 = onAt(b, 2117, 48); // "under 2 sits 3"
    const tCol3 = onAt(b, 2257, 48); // "x = 3 ... y = 2"
    const tCol4 = onAt(b, 2394, 48); // "under 4 sits 1"
    const tAllSum5 = onAt(b, 2557, 56); // "sums identically to five[2628]"

    // Cross-multiply equation & product drop (SEG 09-11)
    const tProdSwap = onAt(b, 2900, 56); // "cross multiply aligned pairs[2929]"
    const [aTopRewrite, aTopProd] = phaseSwap(tProdSwap);
    const tProd1 = onAt(b, 3073, 56); // "p_X(1) p_Y(4)"
    const tProd2 = onAt(b, 3266, 56); // "p_X(2) p_Y(3)"
    const tMissZero = onAt(b, 3497, 56); // "Any column missing a stem contributes zero[3611]"
    const tBuildW5 = onAt(b, 3724, 170); // "Adding all positive products drops p_W(5)[3919]" -> finishes 3894
    const tLabelW5 = onAt(b, 3919, 66); // "p_W(5)[3919..3974]" -> finishes 3985 <= 4060

    // Shared Horizontal Scale across all 3 tiers: x in [-5, 7] (110 px/unit!)
    const X_RANGE: readonly [number, number] = [-5, 7];
    const AX_X0 = 135;
    const AX_X1 = 1455;

    // ---- TOP FORMULA BAR (y = 78) ----
    if (intro > 0.005 && aTopRewrite > 0.01) {
      const [aPre, aRew] = phaseSwap(tRewrite);
      if (aPre > 0.01) {
        g.tex(
          `\\text{Classroom Example:}\\quad \\textcolor{${P.gold}}{w = 5}`,
          960,
          78,
          36,
          'formula',
          {a: Math.max(intro * 0.7, tW5Badge) * aPre * aTopRewrite, glow: 12},
        );
      }
      if (aRew > 0.01) {
        const [aLeftOnly, aFullEq] = phaseSwap(tRewriteRhs);
        if (aLeftOnly > 0.01) {
          g.tex(`\\textcolor{${P.coral}}{p_Y(5 - x)}`, 960, 78, 38, 'formula', {
            a: aRew * aLeftOnly * aTopRewrite,
            glow: 12,
          });
        }
        if (aFullEq > 0.01) {
          g.tex(
            `\\textcolor{${P.coral}}{p_Y(5 - x)} \\;=\\; \\textcolor{${P.coral}}{p_Y\\!\\big(-(x - \\textcolor{${P.gold}}{5})\\big)}`,
            960,
            78,
            38,
            'formula',
            {a: aFullEq * aTopRewrite, glow: 14},
          );
        }
      }
    }
    if (aTopProd > 0.01) {
      g.tex(
        `\\textcolor{${P.green}}{p_W(5)} = \\textcolor{${P.cyan}}{p_X(1)}\\textcolor{${P.coral}}{p_Y(4)} + \\textcolor{${P.cyan}}{p_X(2)}\\textcolor{${P.coral}}{p_Y(3)} + \\textcolor{${P.cyan}}{p_X(3)}\\textcolor{${P.coral}}{p_Y(2)} + \\textcolor{${P.cyan}}{p_X(4)}\\textcolor{${P.coral}}{p_Y(1)}`,
        960,
        78,
        29,
        'formula',
        {a: aTopProd, glow: 12},
      );
    }

    // ---- TIER 1: Upper Axis p_X(x) ----
    const axX = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 304,
      y1: 152,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    drawAxes2D(g, axX, {
      a: intro * 0.88,
      gridAlpha: 0,
      xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 24, axX.y0, 24, 'formula', {a: intro * 0.9});
    for (const d of PMF_X) {
      drawStem(g, axX, d.k, d.p, P.cyan, {a: intro, st: 5.0, dotR: 7.4, glow: 12});
    }
    g.tex(`\\textcolor{${P.cyan}}{p_X(x)}`, 1675, 228, 34, 'formula', {a: intro, glow: 10});

    // ---- TIER 2: Lower Axis — Rigidly Sliding Flipped Cutout p_Y(w - x) ----
    const axY = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 568,
      y1: 416,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    drawAxes2D(g, axY, {
      a: intro * 0.88,
      gridAlpha: 0,
      xTicks: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
    });
    const [aNegX, aShift5] = phaseSwap(tSlide);
    if (intro > 0.008 && aNegX > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{p_Y(-x)}`, 1675, 492, 32, 'formula', {
        a: intro * aNegX,
        glow: 12,
      });
    }
    if (aShift5 > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{p_Y(5 - x)}`, 1675, 492, 32, 'formula', {
        a: aShift5,
        glow: 12,
      });
    }

    // Golden Shift Vector +5 tracking the 0-tick cleanly BELOW the axY tick row (y=595) and ABOVE axW (y=706)!
    const xOrig0 = axY.px(0);
    const xOrigCur = axY.px(shift);
    if (tSlide > 0.01) {
      g.line([xOrig0, axY.y0 + 62, xOrigCur, axY.y0 + 62], P.gold, 3.4, tSlide * 0.94, true, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{+5}`, (xOrig0 + xOrigCur) * 0.5, axY.y0 + 88, 24, 'formula', {
        a: clamp((tSlide - 0.12) / 0.25),
        glow: 10,
      });
    }
    // Glowing golden marker on the flipped graph's own zero tick (travels from 0 -> 5!)
    drawGlowDot(g, xOrigCur, axY.y0, 7.5, P.gold, {a: intro, glow: 14});
    if (tSlide > 0.75) {
      const a5 = ease((tSlide - 0.75) / 0.25);
      g.line([axX.px(5), axX.y0 + 38, axY.px(5), axY.y0 - 12], P.gold, 2.0, a5 * 0.72, false, false, true, 6);
    }

    // Sliding coral stems at x = shift - k (each carries its original y-index k in {4, 3, 2, 1}!)
    for (const d of PMF_Y) {
      const xPos = shift - d.k;
      drawStem(g, axY, xPos, d.p, P.coral, {a: intro, st: 5.0, dotR: 7.4, glow: 12});
      if (tSlide > 0.82) {
        const aTag = ease((tSlide - 0.82) / 0.18);
        g.tex(`\\textcolor{${P.coral}}{y=${d.k}}`, axY.px(xPos), axY.py(d.p) - 24, 19, 'formula', {
          a: aTag * 0.9,
          glow: 4,
        });
      }
    }

    // ---- EXACT VERTICAL PAIRING BEAMS & SUM=5 BADGES (SEG 06-09) ----
    const cols: readonly {x: number; y: number; t: number; prodHi: number}[] = [
      {x: 1, y: 4, t: tCol1, prodHi: tProd1},
      {x: 2, y: 3, t: tCol2, prodHi: tProd2},
      {x: 3, y: 2, t: tCol3, prodHi: tBuildW5},
      {x: 4, y: 1, t: tCol4, prodHi: tBuildW5},
    ];
    for (const col of cols) {
      if (col.t <= 0.005) continue;
      const sx = axX.px(col.x);
      const yTop = axX.py(pmfXVal(col.x));
      const yBot = axY.py(pmfYVal(col.y));
      const [aGoldBeam, aGreenBeam] = crossfade(col.prodHi);

      // Luminous pairing beam cleanly framed BELOW axX ticks (y=346) and AROUND the 1+4=5 badge (y=376)!
      const yBeamStart = axX.y0 + 44; // 348
      const yBadgeTop = 360;
      const yBadgeBot = 394;
      const yBeamEnd = yBot - 36;
      if (aGoldBeam > 0.01) {
        if (yBadgeTop > yBeamStart + 2) {
          g.line([sx, yBeamStart, sx, yBadgeTop], P.gold, 2.8, col.t * aGoldBeam * 0.82, false, false, true, 10);
        }
        if (yBeamEnd > yBadgeBot + 2) {
          g.line([sx, yBadgeBot, sx, yBeamEnd], P.gold, 2.8, col.t * aGoldBeam * 0.82, false, false, true, 10);
        }
      }
      if (aGreenBeam > 0.01) {
        if (yBadgeTop > yBeamStart + 2) {
          g.line([sx, yBeamStart, sx, yBadgeTop], P.green, 3.6, col.t * aGreenBeam * 0.94, false, false, true, 14);
        }
        if (yBeamEnd > yBadgeBot + 2) {
          g.line([sx, yBadgeBot, sx, yBeamEnd], P.green, 3.6, col.t * aGreenBeam * 0.94, false, false, true, 14);
        }
      }

      // Crisp alignment sum badge positioned cleanly in the middle corridor (y = 376, below axX ticks y=331!)
      g.tex(
        `${col.x}+${col.y}=5`,
        sx,
        376,
        20,
        'formula',
        {
          color: P.gold,
          a: col.t * mix(0.92, 1.0, ease(tAllSum5)),
          glow: mix(6, 14, ease(tAllSum5)),
        },
      );
    }

    // Missing-stem zero probes at x = 0 and x = 5 (SEG 10)
    if (tMissZero > 0.005) {
      for (const mx of [0, 5]) {
        const sx = axX.px(mx);
        g.line([sx, axX.y0 + 44, sx, axY.y0 - 12], P.axis, 1.6, tMissZero * 0.62, false, false, true);
        drawRing(g, sx, axX.y0, 5.5, P.coral, {st: 2.0, a: tMissZero * 0.85, glow: 4});
      }
      safeText(g, 'Missing Stem: Zero', 1675, 650, 23, 'anchor', {
        color: P.gloss,
        a: tMissZero * 0.92,
        weight: 700,
      });
    }

    // ---- TIER 3: Output Axis p_W(w) — Stacking Exact Product Stem at w = 5 (SEG 11) ----
    const axW = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 826,
      y1: 706,
      xRange: X_RANGE,
      yRange: [0, 0.34],
    });
    drawAxes2D(g, axW, {
      a: intro * 0.88,
      gridAlpha: 0,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
    });
    g.tex(`\\textcolor{${P.green}}{w}`, axW.x1 + 24, axW.y0, 24, 'formula', {a: intro * 0.9});
    // Previously recorded p_W(0) = 0
    drawGlowDot(g, axW.px(0), axW.y0, 6.2, P.green, {a: intro * 0.78, glow: 8});

    if (tBuildW5 > 0.005) {
      const w5Val = pmfWVal(5); // exact 0.275
      const sx5 = axW.px(5);
      // Flowing emerald product droplets from columns 1..4 converging onto w = 5
      if (tBuildW5 > 0.02 && tBuildW5 < 0.95) {
        const uDrop = ease(tBuildW5);
        for (let i = 0; i < 4; i++) {
          const p0: Point = [axY.px(i + 1), axY.y0 + 4];
          const p1: Point = [sx5, axW.py(w5Val)];
          const c1: Point = [p0[0], mix(p0[1], p1[1], 0.55)];
          const c2: Point = [sx5, mix(p0[1], p1[1], 0.55)];
          const pt = cubicEval(p0, c1, c2, p1, clamp(uDrop * 1.25 - i * 0.06));
          drawGlowDot(g, pt[0], pt[1], 5.8, P.green, {a: Math.sin(uDrop * Math.PI), glow: 12});
        }
      }

      drawStem(g, axW, 5, w5Val, P.green, {
        a: clamp(tBuildW5 * 1.5),
        grow: ease(tBuildW5),
        st: 6.0,
        dotR: 9.0,
        glow: 16,
      });

      if (tLabelW5 > 0.005) {
        g.tex(`\\textcolor{${P.green}}{p_W(5) = 0.275}`, 1675, 760, 32, 'formula', {
          a: clamp(tLabelW5 * 1.5),
          write: tLabelW5,
          glow: 14,
        });
      }
    }
  },

  // =========================================================================
  // s22: The Four-Step Graphical Convolution Choreography (frames=3696, maxAnimFinish<=3642)
  // =========================================================================
  s22_four_step_convolution_mechanics: (g, b) => {
    const intro = b.intro(0.6);
    const tStep1 = onAt(b, 355, 52); // "Step one[355] stack[397] p_X and p_Y vertically"
    const tStep2 = onAt(b, 702, 52); // "Step two[702] flip[763] lower graph p_Y horizontally across zero"
    const tFlip = onAt(b, 763, 128); // Smooth horizontal reflection across 0
    const tStep3 = onAt(b, 996, 52); // "Step three[996] shift[1152] flipped plot rightward by w"
    const tDemoShift = onAt(b, 1152, 124); // Demo shift 0 -> 3
    const tStep4 = onAt(b, 1374, 52); // "Step four[1374] cross multiply[1432] and sum[1572]"
    const tDemoMul = onAt(b, 1432, 92);

    // Full Sweep Choreography w: 3 -> 0 -> 3 -> 5.5 -> 9 (100% smooth monotonic pieces, synced to SEG 06-09!)
    const tReset0 = onAt(b, 1750, 150); // Return cleanly from demo w=3 to start w=0
    const tSweepEnter = onAt(b, 1940, 440); // SEG 06-07: w: 0 -> 3.0 (enters from left, small stems)
    const tSweepPeak = onAt(b, 2400, 380); // SEG 08: w: 3.0 -> 5.4 (maximum overlap, tall central peak at w=5!)
    const tSweepExit = onAt(b, 2800, 310); // SEG 09: w: 5.4 -> 9.0 (exits right edge, fades back to 0) -> finishes 3110

    // Symmetry Finale (SEG 10)
    const tSym = onAt(b, 3188, 66); // "symmetry[3188] flipping p_X instead of p_Y[3239..3361]"
    const tSymFlipX = onAt(b, 3240, 140); // Visual ghost mirror of p_X confirming commutativity!
    const tSymEq = onAt(b, 3510, 68); // "X + Y = Y + X[3523..3632]" -> finishes 3578 <= 3642

    // Compute exact continuous shift wCur (zero sudden jumps!)
    let wCur = 3.0 * ease(tDemoShift);
    wCur += -3.0 * ease(tReset0);
    wCur += 3.0 * ease(tSweepEnter);
    wCur += 2.4 * ease(tSweepPeak);
    wCur += 3.6 * ease(tSweepExit);

    // Maximum w swept during the live movie (so output stems stay permanently painted once reached!)
    const wSweepReached = 3.0 * ease(tSweepEnter) + 2.4 * ease(tSweepPeak) + 3.6 * ease(tSweepExit);

    // ---- TOP HEADER (y = 66) ----
    const [aMainTitle, aSymTitle] = phaseSwap(tSym);
    if (intro > 0.005 && aMainTitle > 0.01) {
      safeText(g, 'Four-Step Convolution Choreography', 1120, 66, 32, 'anchor', {
        color: P.gold,
        a: intro * aMainTitle * 0.96,
        weight: 700,
      });
    }
    if (aSymTitle > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{p_X} \\ast \\textcolor{${P.gold}}{p_Y} \\;=\\; \\textcolor{${P.gold}}{p_Y} \\ast \\textcolor{${P.cyan}}{p_X}`,
        1120,
        68,
        36,
        'formula',
        {a: aSymTitle, glow: 14},
      );
    }

    // ---- LEFT HAIRLINE 4-STEP CHECKLIST SPINE (x = 76..380, ZERO boxes!) ----
    g.line([96, 200, 96, 610], P.axis, 1.8, intro * 0.52);

    const stepsMeta: readonly {label: string; y: number; t: number; col: string}[] = [
      {label: '1. Stack', y: 220, t: tStep1, col: P.cyan},
      {label: '2. Flip', y: 342, t: tStep2, col: P.coral},
      {label: '3. Shift Right', y: 464, t: tStep3, col: P.gold},
      {label: '4. Multiply & Sum', y: 586, t: tStep4, col: P.green},
    ];
    for (const sm of stepsMeta) {
      if (sm.t <= 0.005) continue;
      drawGlowDot(g, 96, sm.y, 7.5, sm.col, {a: sm.t, glow: 12});
      safeText(g, sm.label, 124, sm.y, 24, 'anchor', {
        color: sm.col,
        a: sm.t * 0.96,
        align: 'left',
        weight: 700,
      });
    }

    // Live w readout & Commutativity law below left checklist
    if (tStep3 > 0.005) {
      const wDisp = Math.max(0, wCur).toFixed(1);
      g.tex(`\\textcolor{${P.gold}}{w = ${wDisp}}`, 218, 706, 36, 'formula', {
        a: tStep3 * offAt(b, 3180, 48),
        glow: 12,
      });
    }
    if (tSymEq > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{X} + \\textcolor{${P.gold}}{Y} = \\textcolor{${P.gold}}{Y} + \\textcolor{${P.cyan}}{X}`, 225, 725, 28, 'formula', {
        a: clamp(tSymEq * 1.5),
        write: tSymEq,
        glow: 12,
      });
    }

    // ---- RIGHT MECHANICAL STAGE (x = 460..1810, shared xRange: [-4.5, 9.6]) ----
    const X_RANGE: readonly [number, number] = [-4.5, 9.6];
    const AX_X0 = 465;
    const AX_X1 = 1805;

    // Tier 1: Stationary Cyan p_X(x)
    const axX = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 298,
      y1: 138,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    if (tStep1 > 0.005) {
      drawAxes2D(g, axX, {
        a: tStep1 * 0.86,
        gridAlpha: 0,
        xTicks: [-4, -2, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      });
      // Subtle symmetry echo: during SEG 10, a gentle ghost mirror of p_X reflects to show commutativity!
      const uSymX = ease(tSymFlipX);
      const symCos = Math.cos(uSymX * Math.PI);
      for (const d of PMF_X) {
        drawStem(g, axX, d.k, d.p, P.cyan, {a: tStep1, grow: tStep1, st: 4.8, dotR: 7.0, glow: 12});
        if (uSymX > 0.02) {
          drawStem(g, axX, d.k * symCos, d.p, P.lightCyan, {
            a: Math.sin(uSymX * Math.PI) * 0.65,
            st: 3.2,
            dotR: 5.5,
            glow: 8,
          });
        }
      }
      g.tex(`\\textcolor{${P.cyan}}{p_X(x)}`, 535, 162, 28, 'formula', {a: tStep1, glow: 8});
    }

    // Tier 2: Flipped & Sweeping Coral p_Y(w - x)
    const axY = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 545,
      y1: 385,
      xRange: X_RANGE,
      yRange: [0, 0.48],
    });
    if (tStep1 > 0.005) {
      drawAxes2D(g, axY, {
        a: tStep1 * 0.86,
        gridAlpha: 0,
        xTicks: [-4, -2, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      });

      const uFlip = ease(tFlip);
      const flipCos = Math.cos(uFlip * Math.PI);
      const [aGold, aCoral] = crossfade(tFlip);

      // Zero mirror line during Step 2 flip
      g.line([axY.px(0), axY.y1 - 8, axY.px(0), axY.y0 + 8], P.gold, 2.0, tStep2 * 0.55, false, false, true);

      // Origin tracker dot on the sliding flipped cutout at x = wCur
      if (tStep3 > 0.005) {
        drawGlowDot(g, axY.px(wCur), axY.y0, 6.8, P.gold, {a: tStep3 * 0.92, glow: 12});
      }

      for (const d of PMF_Y) {
        const xPos = d.k * flipCos + wCur;
        if (aGold > 0.01) {
          drawStem(g, axY, xPos, d.p, P.gold, {a: tStep1 * aGold, grow: tStep1, st: 4.8, dotR: 7.0, glow: 12});
        }
        if (aCoral > 0.01) {
          drawStem(g, axY, xPos, d.p, P.coral, {a: tStep1 * aCoral, grow: tStep1, st: 4.8, dotR: 7.0, glow: 12});
        }
      }

      const [aLblY, aLblFlip] = phaseSwap(onAt(b, 800, 56));
      if (aLblY > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{p_Y(y)}`, 545, 408, 28, 'formula', {a: tStep1 * aLblY, glow: 8});
      }
      if (aLblFlip > 0.01) {
        g.tex(`\\textcolor{${P.coral}}{p_Y(w - x)}`, 560, 408, 28, 'formula', {a: aLblFlip, glow: 10});
      }

      // Live vertical emerald overlap pairing beams between p_X and p_Y(w - x)
      const beamGate = Math.max(ease(tDemoMul) * (1 - ease(tReset0)), ease(tSweepEnter) * (1 - ease(tSym)));
      if (beamGate > 0.01) {
        for (const dx of PMF_X) {
          // Check proximity of any flipped stem (wCur - dy.k) to dx.k
          for (const dy of PMF_Y) {
            const alignedX = wCur - dy.k;
            const closeness = clamp(1 - Math.abs(alignedX - dx.k) * 2.4);
            if (closeness > 0.02) {
              const sx = axX.px(dx.k);
              g.line(
                [sx, axX.py(dx.p) + 8, sx, axY.py(dy.p) - 8],
                P.green,
                3.0,
                beamGate * closeness * 0.86,
                false,
                false,
                true,
                10,
              );
            }
          }
        }
      }
    }

    // Tier 3: Live Synthesized Output PMF p_W(w) on w = 0..9 (SEG 05-10)
    const axW = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 816,
      y1: 625,
      xRange: X_RANGE,
      yRange: [0, 0.34],
    });
    if (tStep4 > 0.005) {
      drawAxes2D(g, axW, {
        a: tStep4 * 0.88,
        gridAlpha: 0,
        xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      });
      g.tex(`\\textcolor{${P.green}}{p_W(w)}`, 545, 650, 30, 'formula', {a: tStep4, glow: 12});

      // Vertical plumb tracker dropping from current wCur on middle axis onto bottom output axis
      const plumbA = ease(tSweepEnter) * (1 - ease(tSym));
      if (plumbA > 0.01) {
        const sxW = axW.px(wCur);
        g.line([sxW, axY.y0 + 34, sxW, axW.y0], P.gold, 2.0, plumbA * 0.65, false, false, true, 6);
        drawGlowDot(g, sxW, axW.y0, 5.5, P.gold, {a: plumbA * 0.9, glow: 10});
      }

      // Demo stem at w=3 during Step 4 before reset, then every integer w=0..9 rises smoothly during the sweep!
      for (let w = 0; w <= 9; w++) {
        const val = pmfWVal(w);
        const sweepProg = ease(clamp((wSweepReached - (w - 0.38)) / 0.56));
        const demo3Prog = w === 3 ? ease(tDemoMul) * (1 - ease(tReset0)) : 0;
        const prog = Math.max(sweepProg, demo3Prog);
        if (prog <= 0.006) continue;

        const isPeak = w === 5;
        if (val > 0) {
          drawStem(g, axW, w, val, P.green, {
            a: tStep4 * clamp(prog * 1.4),
            grow: prog,
            st: isPeak ? 6.2 : 5.0,
            dotR: isPeak ? 9.2 : 7.0,
            glow: isPeak ? 18 : 10,
          });
          if (isPeak && sweepProg > 0.65) {
            const pA = ease((sweepProg - 0.65) / 0.35);
            drawRing(g, axW.px(5), axW.py(val), 17, P.gold, {st: 2.4, a: pA * 0.92, glow: 12});
          }
        } else {
          drawGlowDot(g, axW.px(w), axW.y0, 5.5, P.green, {a: tStep4 * prog * 0.72, glow: 6});
        }
      }
    }
  },

  // =========================================================================
  // s23: Continuous Convolution Integral & 3D Diagonal Slice (cinema3d #2!)
  // (frames=4166, maxAnimFinish<=4112)
  // =========================================================================
  s23_continuous_convolution_integral: (g, b) => {
    const intro = b.intro(0.6);

    // Phase 1: Dictionary Morph (Discrete -> Continuous Integral, SEG 01-04)
    const tDictP2F = onAt(b, 529, 86); // "trade PMFs p for PDFs f[529..655]"
    const tDictSum2Int = onAt(b, 725, 76); // "trade sums for integrals[725..773]"
    const tContEq = onAt(b, 1217, 84); // "f_W(w) = integral f_X(x) f_Y(w-x) dx[1217..1699]"

    // Phase 1 -> Phase 2 handoff: cinema3d Stage #2 (SEG 05-10)
    const [p1Out, p2In] = phaseSwap(onAt(b, 1820, 68)); // "what this integral measures in three dimensional space[1926]"
    const tAxes3D = onAt(b, 1926, 62); // "three dimensional space[1926]"
    const tCamPan = onAt(b, 2040, 260); // Deterministic smooth settle (0 idle drift!)
    const tSurfRise = onAt(b, 2119, 98); // "independent joint surface f_X(x) f_Y(y)[2144..2374]"
    const tCurtain = onAt(b, 2530, 88); // "slices a glowing diagonal curtain x + y = w[2530..2776]"
    const tSamplePt = onAt(b, 2872, 74); // "pairs x with y = w - x at height f_X(x)f_Y(w-x)[2872..3283]"
    const tSweep3D = onAt(b, 3383, 240); // "Integrating across that diagonal ridge computes slice area f_W(w)" -> finishes 3623
    const tOutPlot = onAt(b, 3354, 62);
    const tCdfNote = onAt(b, 3798, 68); // "textbook proves this formally via CDF differentiation[3749..3874]" -> finishes 3866 <= 4112

    // Quiet Top Title
    safeText(g, 'Continuous Convolution', 960, 62, 34, 'anchor', {color: P.gold, a: intro * 0.96, weight: 700});

    // ---- PHASE 1 (f = 0..1850): Discrete-to-Continuous Dictionary Morph ----
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      const axM = createAxes2D({
        x0: 210,
        x1: 1710,
        y0: 472,
        y1: 185,
        xRange: [-1.5, 7.5],
        yRange: [0, 0.50],
      });
      drawAxes2D(g, axM, {a: a1 * 0.86, gridAlpha: 0, xTicks: [0, 1, 2, 3, 4, 5, 6]});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axM.x1 + 26, axM.y0, 26, 'formula', {a: a1 * 0.9});

      // Smooth crossfade from discrete stems -> continuous smooth PDFs f_X(x) & f_Y(w - x)
      const [aDisc, aCont] = crossfade(tDictP2F);
      if (aDisc > 0.01) {
        for (const d of PMF_X) {
          drawStem(g, axM, d.k, d.p, P.cyan, {a: a1 * aDisc, st: 5.2, dotR: 7.5, glow: 10});
        }
        for (const d of PMF_Y) {
          drawStem(g, axM, 5 - d.k + 0.12, d.p, P.coral, {a: a1 * aDisc * 0.86, st: 4.4, dotR: 6.5, glow: 10});
        }
      }
      if (aCont > 0.01) {
        const fx = (x: number) => normalPdf(x, 2.7, 0.96);
        const fyFlip = (x: number) => normalPdf(5.0 - x, 2.0, 1.02);
        const prod = (x: number) => fx(x) * fyFlip(x) * 2.2;

        drawAreaUnder(g, axM, fx, -1.2, 7.2, P.cyan, {fillAlpha: 0.16, a: a1 * aCont});
        drawCurve2D(g, axM, fx, {color: P.cyan, st: 3.8, a: a1 * aCont, glow: 12});

        drawAreaUnder(g, axM, fyFlip, -1.2, 7.2, P.coral, {fillAlpha: 0.16, a: a1 * aCont});
        drawCurve2D(g, axM, fyFlip, {color: P.coral, st: 3.8, a: a1 * aCont, glow: 12});

        // Luminous emerald product integrand f_X(x) f_Y(w - x) shaded underneath!
        drawAreaUnder(g, axM, prod, -1.0, 7.0, P.green, {fill2: P.gold, fillAlpha: 0.36, a: a1 * aCont * Math.max(0.4, tDictSum2Int)});
        drawCurve2D(g, axM, prod, {color: P.green, st: 3.6, a: a1 * aCont * Math.max(0.4, tDictSum2Int), glow: 14});

        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axM.px(1.6), axM.py(0.42), 30, 'formula', {a: a1 * aCont, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{f_Y(w - x)}`, axM.px(4.45), axM.py(0.42), 30, 'formula', {a: a1 * aCont, glow: 8});
      }

      // Dictionary Callout Tags (y = 556)
      if (tDictP2F > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{p} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{f}`, 640, 558, 32, 'formula', {
          a: a1 * tDictP2F,
          glow: 10,
        });
      }
      if (tDictSum2Int > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sum_{x}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\int_{-\\infty}^{\\infty} \\cdots\\,dx}`,
          1260,
          558,
          32,
          'formula',
          {a: a1 * tDictSum2Int, glow: 10},
        );
      }

      // Bottom Master Formula: Discrete Sum -> phaseSwap -> Continuous Convolution Integral!
      const [aOldSum, aNewInt] = phaseSwap(tContEq);
      if (aOldSum > 0.01) {
        g.tex(
          `\\textcolor{${P.green}}{p_W(w)} \\;=\\; \\sum_{x} \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.coral}}{p_Y(w - x)}`,
          960,
          712,
          42,
          'formula',
          {a: a1 * aOldSum, glow: 12},
        );
      }
      if (aNewInt > 0.01) {
        g.tex(
          `\\textcolor{${P.green}}{f_W(w)} \\;=\\; \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.coral}}{f_Y(w - x)}\\,dx`,
          960,
          712,
          44,
          'formula',
          {a: a1 * aNewInt, glow: 16},
        );
      }
    }

    // ---- PHASE 2 (f = 1855..4112): cinema3d Stage #2 — 3D Joint Surface & Diagonal Slice Curtain ----
    if (p2In > 0.005) {
      const a2 = p2In;

      // Exact independent bivariate Gaussian joint surface: f_X(x) * f_Y(y), sigma = 0.92
      const SIG = 0.92;
      const Z_SCALE = 7.4;
      const jointZ = (x: number, y: number) => normalPdf(x, 0, SIG) * normalPdf(y, 0, SIG) * Z_SCALE;
      const convPdf = (w: number) => normalPdf(w, 0, Math.SQRT2 * SIG);

      // Smooth diagonal sweep w: starts at 0.55, sweeps smoothly -2.1 -> +0.65 during SEG 09!
      const uSw = ease(tSweep3D);
      const wSlice = uSw <= 0.001 ? 0.55 : uSw < 0.22 ? mix(0.55, -2.1, ease(uSw / 0.22)) : mix(-2.1, 0.72, ease((uSw - 0.22) / 0.78));

      const cam = makeCam3D({
        cx: 590,
        cy: 458,
        scale: 1050,
        dist: 7.9,
        yaw: mix(-0.88, -0.56, ease(tCamPan)),
        pitch: 0.48,
        target: [0, 0, 0.42],
      });

      const aGrid = a2 * Math.max(0.35, tAxes3D);
      drawGrid3D(g, cam, {
        xRange: [-2.4, 2.4],
        yRange: [-2.4, 2.4],
        z: 0,
        stepX: 0.8,
        stepY: 0.8,
        color: P.blue,
        borderColor: P.cyan,
        a: aGrid * 0.28,
        borderAlpha: aGrid * 0.78,
        st: 1.1,
      });
      drawAxes3D(g, cam, {
        xRange: [-2.6, 2.75],
        yRange: [-2.6, 2.75],
        zRange: [0, 1.75],
        origin: [-2.4, -2.4, 0],
        ticks: 4,
        a: aGrid * 0.86,
        main: true,
      });

      // Projected 3D axis labels (strictly clamped to safe bounds!)
      const pX3 = cam.project([2.95, -2.4, 0]);
      const pY3 = cam.project([-2.4, 2.95, 0]);
      const pZ3 = cam.project([-2.4, -2.4, 1.95]);
      if (pX3.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, clampScreenX(pX3.x), clampScreenY(pX3.y), 26, 'formula', {a: aGrid});
      if (pY3.visible) g.tex(`\\textcolor{${P.gold}}{y}`, clampScreenX(pY3.x), clampScreenY(pY3.y), 26, 'formula', {a: aGrid});
      if (pZ3.visible) {
        g.tex(`\\textcolor{${P.purple}}{f_X f_Y}`, clampScreenX(pZ3.x) + 12, clampScreenY(pZ3.y), 24, 'formula', {a: aGrid});
      }

      // Painter-sorted 3D Surfaces: Joint Hill + Golden Diagonal Cutting Plane + Radiant Emerald Slice Area Curtain!
      const hRise = ease(tSurfRise);
      const surfaces: Surface3DSpec[] = [];

      if (tSurfRise > 0.008) {
        surfaces.push({
          fn: (u, v) => hRise * jointZ(u, v),
          uRange: [-2.4, 2.4],
          vRange: [-2.4, 2.4],
          opts: {
            nu: 24,
            nv: 24,
            color: P.purple,
            color2: P.cyan,
            wireColor: P.lightCyan,
            wireSt: 0.55,
            a: a2 * tSurfRise * 0.62,
            shadeStrength: 0.44,
            yMaxScreen: 845,
            opacityFn: (u, v, _z, shade) => {
              // Gently dim front half of surface when diagonal slice curtain shines inside
              const frontDim = clamp((u + v - wSlice) * 2.2 + 0.5) * ease(tCurtain);
              const base = mix(0.62, 0.24, frontDim);
              return a2 * tSurfRise * base * shade;
            },
          },
        });
      }

      // Diagonal slice x + y = wSlice inside [-2.4, 2.4]^2
      const xLo = Math.max(-2.4, wSlice - 2.4);
      const xHi = Math.min(2.4, wSlice + 2.4);
      if (tCurtain > 0.008 && xHi - xLo > 0.1) {
        // 1. Translucent golden cutting plane x + y = w
        surfaces.push({
          fn: (u, v): Vec3 => {
            const x = mix(xLo, xHi, u);
            return [x, wSlice - x, v * 1.56];
          },
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {
            nu: 12,
            nv: 6,
            color: P.gold,
            wireColor: P.gold,
            wireSt: 0.55,
            a: a2 * tCurtain * 0.19,
            shadeStrength: 0.15,
            yMaxScreen: 845,
          },
        });

        // 2. Radiant Emerald Cross-Section Curtain beneath the diagonal ridge (EXACT slice area = f_W(w)!)
        surfaces.push({
          fn: (u, v): Vec3 => {
            const x = mix(xLo, xHi, u);
            const y = wSlice - x;
            return [x, y, v * hRise * jointZ(x, y)];
          },
          uRange: [0, 1],
          vRange: [0, 1],
          opts: {
            nu: 24,
            nv: 8,
            color: P.green,
            color2: P.gold,
            wireColor: P.green,
            wireSt: 0.65,
            a: a2 * tCurtain * 0.78,
            shadeStrength: 0.2,
            yMaxScreen: 845,
          },
        });
      }

      if (surfaces.length > 0) {
        drawSurfaces3D(g, cam, surfaces);
      }

      // Luminous golden ridge curve & diagonal base line along x + y = wSlice
      if (tCurtain > 0.008 && xHi - xLo > 0.1) {
        const ridgePts: Vec3[] = [];
        for (let i = 0; i <= 40; i++) {
          const x = mix(xLo, xHi, i / 40);
          const y = wSlice - x;
          ridgePts.push([x, y, hRise * jointZ(x, y) + 0.02]);
        }
        drawCurve3D(g, cam, ridgePts, P.gold, {st: 4.0, a: a2 * tCurtain * 0.98, glow: 14, main: true});
        drawCurve3D(
          g,
          cam,
          [
            [xLo, wSlice - xLo, 0.015],
            [xHi, wSlice - xHi, 0.015],
          ],
          P.gold,
          {st: 2.8, a: a2 * tCurtain * 0.88, glow: 10},
        );

        // Spotlight vertical height stem at sample x0 = wSlice * 0.5 + 0.35 (SEG 08)
        const aPt = a2 * tSamplePt * (1 - ease(clamp(tSweep3D * 2.5)));
        if (aPt > 0.01) {
          const xs = 0.65;
          const ys = wSlice - xs;
          const zs = hRise * jointZ(xs, ys);
          drawCurve3D(
            g,
            cam,
            [
              [xs, ys, 0.01],
              [xs, ys, zs],
            ],
            P.white,
            {st: 3.4, a: aPt * 0.96, glow: 12},
          );
          const prBase = cam.project([xs, ys, 0.01]);
          const prTop = cam.project([xs, ys, zs]);
          if (prBase.visible) drawGlowDot(g, prBase.x, prBase.y, 6.2, P.gold, {a: aPt, glow: 12});
          if (prTop.visible) drawGlowDot(g, prTop.x, prTop.y, 7.2, P.white, {a: aPt, glow: 14, core: P.green});
        }
      }

      // ---- RIGHT COMPANION PANEL (x = 1200..1845) ----
      const rcx = 1520;
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.coral}}{f_Y(w-x)}\\,dx`,
        rcx,
        166,
        28,
        'formula',
        {a: a2, glow: 12},
      );

      if (tSurfRise > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{f_{X,Y}(x, y)} \\;=\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{f_Y(y)}`,
          rcx,
          266,
          28,
          'formula',
          {a: a2 * clamp(tSurfRise * 1.5), write: tSurfRise, glow: 10},
        );
      }

      if (tCurtain > 0.005) {
        g.tex(
          `\\text{Curtain:}\\quad \\textcolor{${P.gold}}{x + y = w} \\;\\iff\\; y = w - x`,
          rcx,
          354,
          26,
          'formula',
          {a: a2 * clamp(tCurtain * 1.5), write: tCurtain, glow: 10},
        );
      }

      // Lower-Right 2D Output Plot: Live Slice Area -> f_W(w) (SEG 09)
      if (tOutPlot > 0.005) {
        const axOut = createAxes2D({
          x0: 1235,
          x1: 1805,
          y0: 718,
          y1: 500,
          xRange: [-3.2, 3.2],
          yRange: [0, 0.36],
        });
        drawAxes2D(g, axOut, {a: a2 * tOutPlot * 0.88, gridAlpha: 0, xTicks: [-2, 0, 2]});
        g.tex(`\\textcolor{${P.green}}{w}`, axOut.x1 + 24, axOut.y0, 24, 'formula', {a: a2 * tOutPlot * 0.9});
        g.tex(`\\textcolor{${P.green}}{f_W(w)} = \\text{Slice Area}`, rcx, 456, 26, 'formula', {
          a: a2 * tOutPlot,
          glow: 10,
        });

        // Trace f_W(w) across [-3.0, 3.0] as the diagonal sweeps
        const traceU = uSw < 0.22 ? 0.01 : clamp((uSw - 0.22) / 0.78);
        const wPlotMax = mix(-2.2, 3.0, ease(traceU));
        if (wPlotMax > -2.1) {
          drawAreaUnder(g, axOut, convPdf, -2.8, wPlotMax, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.28,
            a: a2 * tOutPlot,
            steps: 72,
          });
          drawCurve2D(g, axOut, convPdf, {
            color: P.green,
            st: 4.0,
            a: a2 * tOutPlot,
            xMin: -2.8,
            xMax: wPlotMax,
            glow: 14,
          });
        }
        // Live dot tracking the current 3D diagonal curtain position wSlice
        const sxCur = axOut.px(wSlice);
        const syCur = axOut.py(convPdf(wSlice));
        g.line([sxCur, axOut.y0, sxCur, syCur], P.gold, 2.2, a2 * tOutPlot * 0.88, false, false, true, 6);
        drawGlowDot(g, sxCur, syCur, 7.2, P.gold, {a: a2 * tOutPlot, glow: 14, core: P.white});
      }

      // Formal CDF Differentiation Bridge Note (SEG 10)
      if (tCdfNote > 0.005) {
        g.tex(
          `F_W(w) = \\iint_{x+y \\le w} f_X(x)\\,f_Y(y)\\,dx\\,dy`,
          rcx,
          814,
          24,
          'formula',
          {color: P.gloss, a: a2 * clamp(tCdfNote * 1.5), write: tCdfNote, glow: 6},
        );
      }
    }
  },

  // =========================================================================
  // s24: Continuous Flip-and-Slide: Two Uniforms Form a Tent
  // (frames=4228, maxAnimFinish<=4117)
  // =========================================================================
  s24_uniform_tent_convolution_demo: (g, b) => {
    const intro = b.intro(0.6);
    const tSetup = onAt(b, 397, 56); // "X and Y independent uniform on zero to one[397..632]"
    const tBoxX = onAt(b, 743, 62); // "flat rectangular box of height one on zero to one[757..960]"
    const tBoxY = onAt(b, 845, 58); // companion f_Y slab before flip
    const tFlipY = onAt(b, 1103, 126); // "Flip f_Y onto minus one to zero[1103..1247]"
    const tDemoSlide = onAt(b, 1307, 170); // "slide it right by w onto w minus one to w[1307..1496]" (0 -> 0.58)
    const tOverlapEq = onAt(b, 1702, 58); // "integral of their product is just their overlap length[1702..1838]"

    // Exact Piecewise Regime Sweeps (100% smooth continuous motion, zero snaps!)
    const tMoveNeg = onAt(b, 1907, 150); // SEG 06: slide left to w = -0.35 (0.58 -> -0.35, zero overlap!)
    const tCaseNeg = onAt(b, 2218, 52); // "so f_W equals zero[2218..2284]"
    const tSweep01 = onAt(b, 2358, 390); // SEG 07: glide w: -0.35 -> 1.0 (linear ramp f_W(w) = w!)
    const tCase01 = onAt(b, 2668, 54); // "f_W(w) = w[2668..2773]"
    const tSweep12 = onAt(b, 2861, 360); // SEG 08: glide w: 1.0 -> 2.0 (linear descent f_W(w) = 2 - w!)
    const tCase12 = onAt(b, 3096, 54); // "f_W(w) = 2 - w[3096..3236]"
    const tSweepGt2 = onAt(b, 3311, 210); // SEG 09: glide w: 2.0 -> 2.58 (boxes separate, density = 0)
    const tCaseGt2 = onAt(b, 3521, 52); // "drops back to zero[3539..3583]"
    const tReturnPeak = onAt(b, 3810, 210); // SEG 10: settle sliding box right onto peak w = 1.0! -> finishes 4020
    const tPeakBadge = onAt(b, 3962, 74); // "continuous triangular tent peaking at one[3962..4114]" -> finishes 4036 <= 4117

    // Compute exact continuous wCur for the sliding box [wCur - 1, wCur]
    let wCur = 0.58 * ease(tDemoSlide);
    wCur += (-0.35 - 0.58) * ease(tMoveNeg);
    wCur += (1.0 - -0.35) * ease(tSweep01);
    wCur += (2.0 - 1.0) * ease(tSweep12);
    wCur += (2.58 - 2.0) * ease(tSweepGt2);
    wCur += (1.0 - 2.58) * ease(tReturnPeak);

    // Monotonic trace frontier for the lower triangular tent plot (never erases when returning to peak!)
    const wTraced =
      -0.35 +
      1.35 * ease(tSweep01) +
      1.0 * ease(tSweep12) +
      0.58 * ease(tSweepGt2);

    // Top Header
    safeText(g, 'Uniform Convolution · Section 4.1', 960, 62, 34, 'anchor', {
      color: P.gold,
      a: intro * 0.96,
      weight: 700,
    });

    // ---- LEFT/CENTER SHARED AXIS LAYOUT (xRange: [-1.45, 3.25], x0=135, x1=1195 -> 225.5 px/unit) ----
    const X_RANGE: readonly [number, number] = [-1.45, 3.25];
    const AX_X0 = 135;
    const AX_X1 = 1195;

    // ---- UPPER STAGE: Stationary Cyan Slab f_X on [0, 1] + Flipped Sliding Coral Slab f_Y(w - x) ----
    const axTop = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 416,
      y1: 185,
      xRange: X_RANGE,
      yRange: [0, 1.38],
    });
    drawAxes2D(g, axTop, {
      a: intro * 0.88,
      gridAlpha: 0,
      xTicks: [-1, 0, 1, 2, 3],
      yTicks: [1],
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, axTop.x1 + 26, axTop.y0, 24, 'formula', {a: intro * 0.9});

    // Subtle vertical mirror guide at x = 0 during flip
    const mirA = tFlipY * offAt(b, 1290, 48);
    if (mirA > 0.01) {
      g.line([axTop.px(0), axTop.y1 - 10, axTop.px(0), axTop.y0 + 8], P.gold, 2.4, mirA * 0.85, false, false, true, 8);
    }

    // 1) Stationary Cyan Slab f_X(x) = 1 on [0, 1] (pure g.poly via drawQuadBand — 0 g.rect()!)
    if (tBoxX > 0.005) {
      const hX = ease(tBoxX);
      const sx0 = axTop.px(0);
      const sx1 = axTop.px(1);
      const syTop = axTop.py(hX);
      const syBot = axTop.y0;
      drawQuadBand(g, sx0, syTop, sx1, syBot, {
        fill: P.cyan,
        fill2: P.blue,
        fillAlpha: 0.24,
        a: tBoxX,
        main: true,
      });
      g.path(
        [
          [sx0, syBot],
          [sx0, syTop],
          [sx1, syTop],
          [sx1, syBot],
        ],
        P.cyan,
        3.6,
        tBoxX * 0.96,
        true,
        false,
        12,
      );
      // Zero-outside horizontal emphasis along x < 0 and x > 1
      g.line([axTop.x0, syBot, sx0, syBot], P.cyan, 2.2, tBoxX * 0.45);
      g.line([sx1, syBot, axTop.x1, syBot], P.cyan, 2.2, tBoxX * 0.45);
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axTop.px(0.5), axTop.py(1.16), 28, 'formula', {
        a: tBoxX,
        glow: 10,
      });
    }

    // 2) Flipped & Sliding Slab f_Y(w - x) = 1 on [wCur - 1, wCur] (pure g.poly, 0 g.rect()!)
    if (tBoxY > 0.005) {
      // Exact horizontal mirror reflection across x = 0 during tFlipY: [0, 1] -> [-1, 0], then rigid shift +wCur!
      const uFlip = ease(tFlipY);
      const refEnd = Math.cos(uFlip * Math.PI); // 1 -> -1 smoothly
      const rawA = Math.min(0, refEnd) + wCur;
      const rawB = Math.max(0, refEnd) + wCur;
      const sxA = axTop.px(rawA);
      const sxB = axTop.px(rawB);
      const syTop = axTop.py(0.98 * ease(tBoxY));
      const syBot = axTop.y0;

      const [aGoldSlab, aCoralSlab] = crossfade(tFlipY);
      const slabWidthA = ease(clamp(Math.abs(sxB - sxA) / 14));
      if (aGoldSlab > 0.01) {
        if (Math.abs(sxB - sxA) > 0.6) {
          drawQuadBand(g, sxA, syTop, sxB, syBot, {
            fill: P.gold,
            fillAlpha: 0.16 * slabWidthA,
            a: tBoxY * aGoldSlab,
          });
        }
        g.path(
          [
            [sxA, syBot],
            [sxA, syTop],
            [sxB, syTop],
            [sxB, syBot],
          ],
          P.gold,
          3.2,
          tBoxY * aGoldSlab * 0.92,
          true,
          true,
          10,
        );
      }
      if (aCoralSlab > 0.01) {
        if (Math.abs(sxB - sxA) > 0.6) {
          drawQuadBand(g, sxA, syTop, sxB, syBot, {
            fill: P.coral,
            fill2: P.orange,
            fillAlpha: 0.24 * slabWidthA,
            a: tBoxY * aCoralSlab,
            main: true,
          });
        }
        g.path(
          [
            [sxA, syBot],
            [sxA, syTop],
            [sxB, syTop],
            [sxB, syBot],
          ],
          P.coral,
          3.6,
          tBoxY * aCoralSlab * 0.96,
          true,
          false,
          12,
        );
      }

      // Endpoint tags [w-1, w] riding cleanly below the sliding box during demo slide
      const showEndTags = tDemoSlide * offAt(b, 1875, 45);
      if (showEndTags > 0.01) {
        g.tex(`\\textcolor{${P.coral}}{w-1}`, sxA, axTop.y0 + 54, 21, 'formula', {a: showEndTags, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{w}`, sxB, axTop.y0 + 54, 22, 'formula', {a: showEndTags, glow: 8});
      }

      // 3) EXACT LIVE OVERLAP INTERSECTION [max(0, wCur-1), min(1, wCur)] in RADIANT EMERALD!
      const ovGate = ease(clamp((tFlipY - 0.90) / 0.10));
      if (ovGate > 0.005) {
        const ovL = Math.max(0, rawA);
        const ovR = Math.min(1, rawB);
        const ovLen = Math.max(0, ovR - ovL);
        const ovSmooth = ovGate * ease(clamp(ovLen / 0.05));
        if (ovLen > 0.004 && ovSmooth > 0.006) {
          const ox0 = axTop.px(ovL);
          const ox1 = axTop.px(ovR);
          const oyTop = axTop.py(1.0);
          drawQuadBand(g, ox0, oyTop, ox1, syBot, {
            fill: P.green,
            fill2: P.cyan,
            fillAlpha: 0.44,
            line: P.green,
            st: 3.4,
            a: ovSmooth * 0.96,
            glow: 14,
            main: true,
          });
          // Curly brace smoothly ramps opacity as overlap widens (0 hard pop!)
          const braceA = ovSmooth * ease(clamp((ox1 - ox0 - 16) / 36));
          if (braceA > 0.01 && ox1 - ox0 > 14) {
            drawBrace(g, ox0, ox1, axTop.y0 + 46, {
              dir: 'down',
              depth: 16,
              color: P.green,
              st: 2.4,
              a: braceA * 0.94,
              glow: 8,
            });
          }
        }
      }

      // Label f_Y(w - x) painted AFTER emerald overlap fill so it stays razor crisp even at full overlap!
      if (tFlipY > 0.72) {
        const aFY = ease((tFlipY - 0.72) / 0.28);
        const midSlabX = axTop.px(0.5 * (rawA + rawB));
        g.tex(`\\textcolor{${P.coral}}{f_Y(w-x)}`, midSlabX, axTop.py(0.50), 25, 'formula', {
          a: aFY * 0.98,
          glow: 10,
        });
      }
    }

    // ---- LOWER STAGE: Exact Triangular Tent PDF f_W(w) on [0, 2] (0 -> 1 -> 0) ----
    const axBot = createAxes2D({
      x0: AX_X0,
      x1: AX_X1,
      y0: 810,
      y1: 565,
      xRange: X_RANGE,
      yRange: [0, 1.28],
    });
    const aBot = Math.max(intro * 0.4, ease(tOverlapEq));
    drawAxes2D(g, axBot, {
      a: aBot * 0.88,
      gridAlpha: 0,
      xTicks: [-1, 0, 1, 2, 3],
      yTicks: [1],
    });
    g.tex(`\\textcolor{${P.green}}{w}`, axBot.x1 + 26, axBot.y0, 24, 'formula', {a: aBot * 0.9});
    g.tex(`\\textcolor{${P.green}}{f_W(w)}`, axBot.px(-0.85), axBot.py(1.08), 30, 'formula', {
      a: aBot * 0.95,
      glow: 10,
    });

    // Vertical golden plumb line linking right edge wCur of sliding box directly to (wCur, f_W(wCur)) below!
    if (tMoveNeg > 0.01) {
      const sxW = axBot.px(wCur);
      const tentVal = uniformTentPdf(wCur);
      const syW = axBot.py(tentVal);
      g.line([sxW, axTop.y0 + 8, sxW, syW], P.gold, 2.2, tMoveNeg * 0.78, false, false, true, 8);

      // Trace the EXACT triangular tent piecewise from -1.35 up to wTraced!
      if (wTraced > -0.34) {
        // Left zero segment [-1.35, min(0, wTraced)]
        const negEnd = Math.min(0, wTraced);
        if (negEnd > -1.35) {
          g.line([axBot.px(-1.35), axBot.y0, axBot.px(negEnd), axBot.y0], P.coral, 3.6, 0.9, false, true, false, 8);
        }

        // Exact emerald triangular area polygon under tent up to min(2, wTraced)
        if (wTraced > 0.004) {
          const wCap = Math.min(2.0, wTraced);
          const polyPts: Point[] = [[axBot.px(0), axBot.y0]];
          const curvePts: Point[] = [[axBot.px(0), axBot.y0]];
          if (wCap <= 1.0) {
            const pCur: Point = [axBot.px(wCap), axBot.py(wCap)];
            polyPts.push(pCur, [axBot.px(wCap), axBot.y0]);
            curvePts.push(pCur);
          } else {
            const pPeak: Point = [axBot.px(1.0), axBot.py(1.0)];
            const pCur: Point = [axBot.px(wCap), axBot.py(2.0 - wCap)];
            polyPts.push(pPeak, pCur, [axBot.px(wCap), axBot.y0]);
            curvePts.push(pPeak, pCur);
          }
          g.poly(polyPts, {
            fill: P.green,
            fill2: P.cyan,
            fillAlpha: mix(0.32, 0.42, ease(tPeakBadge)),
            a: 0.95,
            st: 0,
            main: true,
          });
          g.path(curvePts, P.green, 4.4, 0.98, true, false, mix(12, 18, ease(tPeakBadge)));
        }

        // Right zero tail [2, wTraced] for w > 2
        if (wTraced > 2.004) {
          g.line([axBot.px(2.0), axBot.y0, axBot.px(wTraced), axBot.y0], P.coral, 3.6, 0.92, false, true, false, 8);
        }
      }

      // Live glowing bead riding on the tent curve at (wCur, f_W(wCur))
      drawGlowDot(g, sxW, syW, 8.2, P.gold, {a: tMoveNeg, glow: 16, core: P.white});
    }

    // Peak Star Highlight at (1, 1) during finale (SEG 10)
    if (tPeakBadge > 0.005) {
      const px1 = axBot.px(1.0);
      const py1 = axBot.py(1.0);
      drawRing(g, px1, py1, 18 * ease(tPeakBadge), P.gold, {st: 2.6, a: tPeakBadge * 0.96, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{(1, 1)}`, px1 + 54, py1 - 14, 24, 'formula', {
        a: tPeakBadge,
        glow: 10,
      });
    }

    // ---- RIGHT ALGEBRAIC COMPANION COLUMN (x = 1280..1860, pure open black) ----
    const rcx = 1568;

    if (tSetup > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{X},\\,\\textcolor{${P.gold}}{Y} \\stackrel{\\text{i.i.d.}}{\\sim} \\text{Unif}[0, 1]`,
        rcx,
        158,
        30,
        'formula',
        {a: clamp(tSetup * 1.5), write: tSetup, glow: 10},
      );
    }

    if (tOverlapEq > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_W(w)} = \\text{Len}\\big([0,1] \\cap [w-1, w]\\big)`,
        rcx,
        252,
        24,
        'formula',
        {a: clamp(tOverlapEq * 1.5), write: tOverlapEq, glow: 10},
      );
      g.line([1315, 304, 1825, 304], P.axis, 1.4, tOverlapEq * 0.52);
    }

    // Four Piecewise Regimes Revealed Live On Spoken Words (generous 88px spacing, ZERO collisions!)
    if (tCaseNeg > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{w < 0}:\\quad f_W(w) = 0`,
        rcx,
        366,
        28,
        'formula',
        {a: clamp(tCaseNeg * 1.5), write: tCaseNeg, glow: 8},
      );
    }
    if (tCase01 > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{0 \\le w \\le 1}:\\quad f_W(w) = w`,
        rcx,
        456,
        28,
        'formula',
        {a: clamp(tCase01 * 1.5), write: tCase01, glow: 12},
      );
    }
    if (tCase12 > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{1 \\le w \\le 2}:\\quad f_W(w) = 2 - w`,
        rcx,
        546,
        28,
        'formula',
        {a: clamp(tCase12 * 1.5), write: tCase12, glow: 12},
      );
    }
    if (tCaseGt2 > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{w > 2}:\\quad f_W(w) = 0`,
        rcx,
        636,
        28,
        'formula',
        {a: clamp(tCaseGt2 * 1.5), write: tCaseGt2, glow: 8},
      );
    }

    // Finale Smoothing Power & Exact Unit Area Verification (SEG 10)
    if (tPeakBadge > 0.005) {
      g.line([1315, 696, 1825, 696], P.gold, 1.5, tPeakBadge * 0.65, false, false, false, 6);
      g.tex(
        `\\text{Area} = \\tfrac{1}{2} \\cdot 2 \\cdot 1 = \\textcolor{${P.gold}}{1}`,
        rcx,
        754,
        30,
        'formula',
        {a: clamp(tPeakBadge * 1.5), write: tPeakBadge, glow: 12},
      );
      safeText(g, 'Continuous Triangular Tent', rcx, 818, 24, 'anchor', {
        color: P.green,
        a: tPeakBadge * 0.96,
        weight: 700,
      });
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
