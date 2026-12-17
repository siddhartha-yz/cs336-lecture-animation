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

// ============================================================================
// Exact Mathematical Models & Pure-Geometry Helpers (ZERO g.rect() Box Slop!)
// ============================================================================

/** Exact CDF F_Y(y) = (1/2) * y^(1/3) on [0, 8] for Y = X^3, X ~ Uniform[0, 2]. */
function cubicCdf(y: number): number {
  if (y <= 0) return 0;
  if (y >= 8) return 1;
  return 0.5 * Math.cbrt(y);
}

/** Exact analytical formula 1 / (6 * y^(2/3)) for y > 0 (unbounded above near 0+). */
function cubicPdfRaw(y: number): number {
  if (y <= 1e-4) return 100;
  return 1 / (6 * Math.pow(y, 2 / 3));
}

/** Exact piecewise PDF f_Y(y) = 1 / (6 * y^(2/3)) on (0, 8], and 0 outside. */
function cubicPdfPiecewise(y: number): number {
  if (y <= 1e-4 || y > 8) return 0;
  return 1 / (6 * Math.pow(y, 2 / 3));
}

/** Crisp single/double typographic rule for pure velvet #000000 stages. */
function drawVelvetRule(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, double = false, glow = 6}: {a?: number; double?: boolean; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  g.line([x0, y, x1, y], color, double ? 1.8 : 1.4, a, false, false, false, glow);
  if (double) {
    g.line([x0, y + 4.5, x1, y + 4.5], color, 0.95, a * 0.72, false, false, false, glow * 0.5);
  }
}

/** Axis-aligned quad built strictly via g.poly (0 g.rect() box slop). */
function drawPolyStrip(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    fill2,
    line,
    fillAlpha = 0.16,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(x1 - x0) < 0.8 || Math.abs(y1 - y0) < 0.8) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, fill2, line, fillAlpha, st, a, glow, main},
  );
}

/** Crisp vertical 3B1B vector curly brace spanning y0..y1 at horizontal baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'left' as 'left' | 'right',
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
  if (a <= 0.008 || span < 14) return;
  const s = dir === 'right' ? 1 : -1;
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

/** Crisp vector checkmark with halo ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.4, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.2, a: a * 0.9, glow});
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

/** Smooth filled region beneath fn(y) over [xStart, xEnd], log-dense near vertical asymptotes. */
function drawShadedUnderSpike(
  g: Stage,
  ax: Axes2D,
  fn: (y: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    a = 1,
    steps = 76,
    yTopClamp = ax.y1,
    includeZeroSliver = false,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    yTopClamp?: number;
    includeZeroSliver?: boolean;
  } = {},
): void {
  if (a <= 0.008 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [];
  if (includeZeroSliver) {
    pts.push([ax.px(0), yBase]);
    pts.push([ax.px(0), yTopClamp]);
    pts.push([ax.px(xStart), yTopClamp]);
  } else {
    pts.push([ax.px(xStart), yBase]);
  }
  const useLog = xStart > 0 && xStart < 0.5 && xEnd > xStart * 2;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const xv = useLog ? xStart * Math.pow(xEnd / xStart, u) : mix(xStart, xEnd, u);
    const val = fn(xv);
    const sy = Math.max(yTopClamp, Math.min(yBase, ax.py(Math.max(0, Number.isFinite(val) ? val : 0))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: false});
}

/** Log-sampled smooth curve for vertical asymptote f(y) = 1/(6 y^(2/3)) so the steep climb is ultra-crisp. */
function drawSpikeCurve(
  g: Stage,
  ax: Axes2D,
  xMinPlot: number,
  xMaxPlot: number,
  {
    color = P.gold as string,
    st = 4.2,
    a = 1,
    t = 1,
    glow = 12,
    dashed = false,
    steps = 110,
    main = true,
    fn = cubicPdfRaw,
  }: {
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    steps?: number;
    main?: boolean;
    fn?: (y: number) => number;
  } = {},
): void {
  const uMax = clamp(t);
  if (a <= 0.008 || uMax <= 0.004 || xMaxPlot <= xMinPlot) return;
  const pts: Point[] = [];
  const ratio = xMaxPlot / Math.max(1e-4, xMinPlot);
  const n = Math.max(8, Math.round(steps * uMax));
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * uMax;
    const yv = xMinPlot * Math.pow(ratio, u);
    const fv = fn(yv);
    const sy = Math.max(ax.y1, Math.min(ax.y0, ax.py(fv)));
    pts.push([ax.px(yv), sy]);
  }
  if (pts.length >= 2) {
    g.path(pts, color, st, a, main, dashed, glow);
  }
}

/** Exact threshold y where 1 / (6 y^(2/3)) reaches yMax on an axis. */
function spikeTopY(yMax: number): number {
  return Math.pow(1 / (6 * yMax), 1.5);
}

// ============================================================================
// ACT 4 SCENES (s25_cubic_setup_and_range .. s32_two_step_cdf_plate)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s25: Example One — Cubing a Uniform Variable & Locking the Exact Range [0, 8]
  // frames=3643, speechFrames=3604, maxAnimFinish<=3589
  // --------------------------------------------------------------------------
  s25_cubic_setup_and_range: (g, b) => {
    const intro = b.intro(0.5);
    const tUnifRange = onAt(b, 457, 64); // "X[457] is uniformly distributed across [0, 2]"
    const tBaseBrace = onAt(b, 755, 56); // "base[755] has length two"
    const tSlabRise = onAt(b, 862, 84); // "enclose[862] unit area ... height equals one half"
    const tHeightLbl = onAt(b, 1021, 58); // "height[1021] equals one half on zero to two"
    const tCubicAxes = onAt(b, 1289, 64); // "derived[1289] variable capital Y"
    const tHeaderSwap = onAt(b, 1375, 58); // "Y[1375] as the cube of X, Y = X^3"
    const tCubicCurve = onAt(b, 1457, 110); // "cube[1457] of X namely Y equals X cubed"
    const tHabit = onAt(b, 1906, 60); // "golden[1906] habit first find exact range of Y"
    const tEndpoints = onAt(b, 2177, 58); // "both[2177] endpoints of X's support"
    const tLowMap = onAt(b, 2574, 72); // "zero[2574] cubed maps cleanly to zero"
    const tHighUp = onAt(b, 2777, 52); // "two[2777] cubed climbs to eight"
    const tHighLeft = onAt(b, 2815, 58); // "climbs[2820] to eight[2843]"
    const tRangeLock = onAt(b, 2974, 74); // "Y lives[2974] exclusively inside zero to eight"
    const tImpossible = onAt(b, 3198, 60); // "outside[3198] are impossible[3241]"
    const tFooterGlow = onAt(b, 3353, 68); // "range[3353] zero to eight glowing clearly" (finishes 3421 <= 3589)

    const [h1Out, h2In] = phaseSwap(tHeaderSwap);
    const [rSubOut, rSubIn] = phaseSwap(tHabit);

    // Top Hero Header (phaseSwap — zero overlap)
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Derived Distributions  ·  Example 1', 960, 74, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X}^3 \\qquad (\\textcolor{${P.cyan}}{X} \\sim \\mathrm{Uniform}[0, 2])`,
        960,
        74,
        36,
        'formula',
        {color: P.white, a: h2In, glow: 10},
      );
    }

    // LEFT STAGE: Input Uniform[0, 2] PDF f_X(x) = 1/2
    safeText(g, 'Known Input Density', 475, 162, 23, 'anchor', {
      color: P.cyan,
      a: intro * 0.94,
      weight: 700,
    });

    const axX = createAxes2D({
      x0: 155,
      x1: 795,
      y0: 595,
      y1: 235,
      xRange: [-0.25, 2.35],
      yRange: [0, 0.78],
    });

    drawAxes2D(g, axX, {
      a: intro * 0.92,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
      axisColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 32, axX.y0, 26, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.x0, axX.y1 - 34, 24, 'formula', {a: intro * 0.95});

    const sx0 = axX.px(0);
    const sx1 = axX.px(1);
    const sx2 = axX.px(2);
    const syHalf = axX.py(0.5);

    // Clean x-axis ticks 0, 1, 2
    for (const [xv, lbl] of [
      [0, '0'],
      [1, '1'],
      [2, '2'],
    ] as const) {
      const sx = axX.px(xv);
      g.line([sx, axX.y0 - 5, sx, axX.y0 + 7], P.gloss, 1.8, intro * 0.85);
      g.tex(lbl, sx, axX.y0 + 30, 23, 'formula', {color: P.gloss, a: intro * 0.92});
    }

    // Highlighted support interval [0, 2] on x-axis
    if (tUnifRange > 0.008) {
      g.line([sx0, axX.y0, mix(sx0, sx2, ease(tUnifRange)), axX.y0], P.cyan, 4.4, tUnifRange, false, true, false, 10);
      drawGlowDot(g, sx0, axX.y0, 5.5, P.cyan, {a: tUnifRange, glow: 8});
      drawGlowDot(g, sx2, axX.y0, 5.5, P.cyan, {a: tUnifRange, glow: 8});
    }

    // Base length = 2 brace underneath [0, 2]
    if (tBaseBrace > 0.008) {
      drawBrace(g, sx0 + 2, sx2 - 2, axX.y0 + 50, {
        dir: 'down',
        depth: 14,
        color: P.lightCyan,
        st: 2.2,
        a: tBaseBrace,
        glow: 6,
      });
      g.tex(`\\text{base} = 2`, (sx0 + sx2) * 0.5, axX.y0 + 92, 24, 'formula', {
        color: P.lightCyan,
        a: tBaseBrace,
        glow: 6,
      });
    }

    // Flat Uniform[0, 2] density slab rising smoothly to exact height 1/2
    if (tSlabRise > 0.008) {
      const curTopY = mix(axX.y0, syHalf, ease(tSlabRise));
      drawPolyStrip(g, sx0, curTopY, sx2, axX.y0, {
        fill: P.cyan,
        fillAlpha: 0.24 * tSlabRise,
        a: tSlabRise,
        main: true,
      });
      // Vertical walls & luminous flat roof
      g.line([sx0, axX.y0, sx0, curTopY], P.cyan, 2.8, tSlabRise * 0.95);
      g.line([sx2, axX.y0, sx2, curTopY], P.cyan, 2.8, tSlabRise * 0.95);
      g.line([sx0, curTopY, sx2, curTopY], P.cyan, 4.2, tSlabRise, false, true, false, 12);

      // Area = 2 * (1/2) = 1 inside plateau
      g.tex(`\\text{Area} = 2 \\times \\tfrac{1}{2} = \\textcolor{${P.green}}{1}`, (sx0 + sx2) * 0.5, (syHalf + axX.y0) * 0.5, 26, 'formula', {
        color: P.white,
        a: clamp((tSlabRise - 0.35) * 1.8),
        glow: 8,
      });
    }

    // Height tick 1/2 & formula label above plateau
    if (tHeightLbl > 0.008) {
      g.line([axX.x0 - 7, syHalf, axX.x0 + 6, syHalf], P.cyan, 2.0, tHeightLbl * 0.9);
      g.line([axX.x0, syHalf, sx0, syHalf], P.cyan, 1.5, tHeightLbl * 0.55, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, axX.x0 - 30, syHalf, 26, 'formula', {
        a: tHeightLbl,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x) = \\tfrac{1}{2}}`, (sx0 + sx2) * 0.5, syHalf - 46, 28, 'formula', {
        a: clamp(tHeightLbl * 1.4),
        write: tHeightLbl,
        glow: 10,
      });
    }

    // Lower-left locked support reminder (SEG 10, strictly y <= 845!)
    if (tFooterGlow > 0.008) {
      drawPolyStrip(g, 155, 756, 795, 836, {
        fill: P.gold,
        fillAlpha: 0.10 * tFooterGlow,
        a: tFooterGlow,
      });
      drawVelvetRule(g, 155, 795, 754, P.gold, {a: tFooterGlow * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 155, 795, 838, P.gold, {a: tFooterGlow * 0.88, glow: 8});
      g.tex(
        `\\text{Exact Support: }\\; \\textcolor{${P.gold}}{0 \\le Y \\le 8}`,
        475,
        798,
        30,
        'formula',
        {color: P.white, a: clamp(tFooterGlow * 1.4), write: tFooterGlow, glow: 12},
      );
    }

    // Center subtle divider
    g.line([885, 155, 885, 840], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE: Strictly Rising Cubic Map y = x^3 ([0, 2] -> [0, 8])
    if (tCubicAxes > 0.008) {
      if (rSubOut > 0.005) {
        safeText(g, 'Cubic Transformation', 1435, 162, 23, 'anchor', {
          color: P.gold,
          a: tCubicAxes * rSubOut,
          weight: 700,
        });
      }
      if (rSubIn > 0.005) {
        safeText(g, 'Golden Habit  ·  Find Range of Y First', 1435, 162, 23, 'anchor', {
          color: P.gold,
          a: rSubIn,
          weight: 700,
        });
      }

      const axC = createAxes2D({
        x0: 1105,
        x1: 1790,
        y0: 740,
        y1: 225,
        xRange: [0, 2.25],
        yRange: [0, 9.0],
      });

      drawAxes2D(g, axC, {
        a: tCubicAxes * 0.94,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
        axisColor: P.gloss,
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, axC.x1 + 32, axC.y0, 26, 'formula', {a: tCubicAxes * 0.95});
      g.tex(`\\textcolor{${P.gold}}{y}`, axC.x0, axC.y1 - 32, 26, 'formula', {a: tCubicAxes * 0.95});

      // Clean x-ticks 0, 1, 2
      g.tex(`0`, axC.px(0) - 22, axC.y0 + 26, 22, 'formula', {color: P.gloss, a: tCubicAxes * 0.9});
      for (const xv of [1, 2]) {
        const sx = axC.px(xv);
        g.line([sx, axC.y0 - 5, sx, axC.y0 + 7], P.gloss, 1.8, tCubicAxes * 0.85);
        g.tex(String(xv), sx, axC.y0 + 30, 23, 'formula', {color: xv === 2 ? P.cyan : P.gloss, a: tCubicAxes * 0.92});
      }

      // Highlight x-support [0, 2] along horizontal axis
      g.line([axC.px(0), axC.y0, axC.px(2), axC.y0], P.cyan, 3.8, tCubicAxes * 0.85, false, false, false, 6);

      // Smoothly rising cubic curve y = x^3 over x in [0, 2]
      if (tCubicCurve > 0.008) {
        drawCurve2D(g, axC, (x) => x * x * x, {
          xMin: 0,
          xMax: 2,
          color: P.gold,
          st: 4.4,
          a: tCubicCurve,
          t: ease(tCubicCurve),
          glow: 12,
          steps: 96,
        });
        g.tex(`\\textcolor{${P.gold}}{y = x^3}`, axC.px(1.22), axC.py(5.8), 32, 'formula', {
          a: clamp((tCubicCurve - 0.35) * 1.8),
          glow: 10,
        });
      }

      // Both x-endpoint beacons (x = 0 and x = 2)
      if (tEndpoints > 0.008) {
        drawRing(g, axC.px(0), axC.y0, 11, P.cyan, {st: 2.4, a: tEndpoints, glow: 8});
        drawRing(g, axC.px(2), axC.y0, 11, P.cyan, {st: 2.4, a: tEndpoints, glow: 8});
        drawGlowDot(g, axC.px(0), axC.y0, 5.5, P.cyan, {a: tEndpoints, glow: 10});
        drawGlowDot(g, axC.px(2), axC.y0, 5.5, P.cyan, {a: tEndpoints, glow: 10});
      }

      // Lower boundary mapping: 0^3 = 0
      if (tLowMap > 0.008) {
        drawRing(g, axC.px(0), axC.py(0), 15, P.gold, {st: 2.8, a: tLowMap, glow: 12});
        drawGlowDot(g, axC.px(0), axC.py(0), 6.5, P.gold, {a: tLowMap, glow: 14, main: true});
        g.tex(`\\textcolor{${P.gold}}{0^3 = 0}`, axC.px(0.56), axC.py(1.45), 25, 'formula', {
          a: clamp(tLowMap * 1.4),
          write: tLowMap,
          glow: 8,
        });
        drawCalloutArc(g, [axC.px(0.36), axC.py(1.1)], [axC.px(0) + 14, axC.py(0) - 10], {
          bend: 0.22,
          color: P.gold,
          st: 2.0,
          a: tLowMap * 0.85,
          t: tLowMap,
          arrow: true,
          glow: 6,
        });
      }

      // Upper boundary mapping: x = 2 rises to (2, 8) -> projects horizontally to y = 8
      const sx2c = axC.px(2);
      const sy8c = axC.py(8);
      if (tHighUp > 0.008) {
        const curY = mix(axC.y0, sy8c, ease(tHighUp));
        g.line([sx2c, axC.y0, sx2c, curY], P.gold, 2.6, tHighUp * 0.9, false, false, true, 8);
        if (tHighUp > 0.7) {
          const da = ease((tHighUp - 0.7) / 0.3);
          drawGlowDot(g, sx2c, sy8c, 7.5, P.gold, {a: da, glow: 14, main: true});
          drawRing(g, sx2c, sy8c, 13, P.white, {st: 2.2, a: da, glow: 10});
        }
      }
      if (tHighLeft > 0.008) {
        const curX = mix(sx2c, axC.x0, ease(tHighLeft));
        g.line([sx2c, sy8c, curX, sy8c], P.gold, 2.6, tHighLeft * 0.92, false, false, true, 8);
        if (tHighLeft > 0.75) {
          const da = ease((tHighLeft - 0.75) / 0.25);
          drawGlowDot(g, axC.x0, sy8c, 7.0, P.gold, {a: da, glow: 14, main: true});
        }
        g.line([axC.x0 - 7, sy8c, axC.x0 + 6, sy8c], P.gold, 2.4, tHighLeft);
        g.tex(`\\textcolor{${P.gold}}{8}`, axC.x0 - 28, sy8c, 26, 'formula', {a: tHighLeft, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{2^3 = 8}`, axC.px(1.78), sy8c - 34, 26, 'formula', {
          a: clamp(tHighLeft * 1.4),
          write: tHighLeft,
          glow: 10,
        });
      }

      // Locked golden vertical range bar [0, 8] + brace Y in [0, 8]
      if (tRangeLock > 0.008) {
        const barTop = mix(axC.y0, sy8c, ease(tRangeLock));
        g.line([axC.x0, axC.y0, axC.x0, barTop], P.gold, 5.4, tRangeLock, false, true, false, 14);
        drawVerticalBrace(g, axC.x0 - 44, sy8c + 2, axC.y0 - 2, {
          dir: 'left',
          depth: 18,
          color: P.gold,
          st: 2.4,
          a: tRangeLock,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{Y \\in [0, 8]}`, axC.x0 - 128, (sy8c + axC.y0) * 0.5, 24, 'formula', {
          a: tRangeLock,
          glow: 10,
        });
      }

      // Values outside [0, 8] impossible (coral warning above y = 8)
      if (tImpossible > 0.008) {
        const syOut = axC.py(8.62);
        g.line([axC.x0, sy8c - 6, axC.x0, axC.y1 - 4], P.coral, 2.4, tImpossible * 0.72, false, false, true);
        drawCross(g, axC.x0, syOut, 8, P.coral, {st: 2.6, a: tImpossible, glow: 8});
        g.tex(`y > 8\\;\\text{impossible}`, axC.px(0.58), syOut - 2, 22, 'formula', {
          color: P.coral,
          a: tImpossible * 0.94,
          glow: 6,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s26: Watching the Cubic Map Warp Probability (20 Living Beads -> Traffic Jam)
  // frames=4036, speechFrames=3997, maxAnimFinish<=3982
  // --------------------------------------------------------------------------
  s26_cubic_geometry_stretch: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 182, 100); // "how[182] y = x^3 warps uniform points"
    const tSplitLeft = onAt(b, 901, 56); // "Ten[901] beads sit inside zero to one"
    const tSplitRight = onAt(b, 1054, 56); // "other[1054] ten sit inside one to two"
    const tJam = onAt(b, 1712, 66); // "dramatic[1712] traffic jam piling up beside zero"
    const tOneCubed = onAt(b, 1998, 60); // "one[1998] cubed is still one"
    const tLowHalf = onAt(b, 2148, 68); // "lower[2148] half crams into zero to one"
    const tLowBrace = onAt(b, 2400, 62); // "short[2400] segment holds one eighth ... 50%"
    const tHighBrace = onAt(b, 2908, 64); // "upper[2908] ten beads stretch across one to eight"
    const tHighStat = onAt(b, 3269, 64); // "Seven[3241] eighths[3269] share same 50%"
    const tPredict = onAt(b, 3756, 80); // "geometry[3744] predicts[3756] towering spike & thin tail" (finishes 3836 <= 3982)

    // Top Hero Header
    g.tex(
      `\\text{Geometric Warping: }\\; \\textcolor{${P.gold}}{y} = \\textcolor{${P.cyan}}{x}^3 \\;\\text{ on }\\; \\textcolor{${P.cyan}}{[0, 2]}`,
      960,
      72,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT HERO CUBIC STAGE (x0=270..1155, y0=730..165)
    const ax = createAxes2D({
      x0: 270,
      x1: 1155,
      y0: 730,
      y1: 165,
      xRange: [0, 2.12],
      yRange: [0, 8.6],
    });

    drawAxes2D(g, ax, {
      a: intro * 0.94,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
      axisColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 32, ax.y0, 26, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x0, ax.y1 - 30, 26, 'formula', {a: intro * 0.95});

    const sx0 = ax.px(0);
    const sx1 = ax.px(1);
    const sx2 = ax.px(2);
    const sy0 = ax.py(0);
    const sy1 = ax.py(1);
    const sy8 = ax.py(8);

    // Ticks on x and y axes
    g.tex(`0`, sx0 - 22, sy0 + 24, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    g.line([sx1, sy0 - 5, sx1, sy0 + 7], P.gloss, 1.8, intro * 0.85);
    g.tex(`1`, sx1, sy0 + 28, 22, 'formula', {color: P.gloss, a: intro * 0.92});
    g.line([sx2, sy0 - 5, sx2, sy0 + 7], P.cyan, 2.0, intro * 0.9);
    g.tex(`2`, sx2, sy0 + 28, 22, 'formula', {color: P.cyan, a: intro * 0.92});

    g.line([sx0 - 7, sy1, sx0 + 6, sy1], P.gold, 2.0, intro * 0.85);
    g.tex(`1`, sx0 - 24, sy1, 22, 'formula', {color: P.gold, a: intro * 0.92});
    g.line([sx0 - 7, sy8, sx0 + 6, sy8], P.gold, 2.2, intro * 0.9);
    g.tex(`8`, sx0 - 24, sy8, 23, 'formula', {color: P.gold, a: intro * 0.95});

    // Subtle traffic-jam glow corridor along y in [0, 1]
    if (tJam > 0.008) {
      drawPolyStrip(g, sx0 - 10, sy1, sx0 + 18, sy0, {
        fill: P.gold,
        fillAlpha: 0.28 * tJam,
        a: tJam,
        glow: 10,
      });
    }

    // Subtle equal-width bin separators along x in [0, 2]
    const nBeads = 20;
    const tBinsA = onAt(b, 515, 70);
    if (tBinsA > 0.008) {
      for (let i = 1; i < nBeads; i++) {
        const bx = ax.px(i * 0.1);
        g.line([bx, sy0 - 4, bx, sy0 + 4], P.cyan, 1.1, tBinsA * 0.35);
      }
    }

    // Luminous cubic curve y = x^3 on [0, 2]
    if (tCurve > 0.008) {
      drawCurve2D(g, ax, (x) => x * x * x, {
        xMin: 0,
        xMax: 2,
        color: P.gold,
        st: 4.2,
        a: tCurve * 0.96,
        t: ease(tCurve),
        glow: 12,
        steps: 100,
      });
      g.tex(`\\textcolor{${P.gold}}{y = x^3}`, ax.px(1.42), ax.py(6.25), 32, 'formula', {
        a: clamp((tCurve - 0.3) * 1.8),
        glow: 10,
      });
    }

    // Key landmark (1, 1): 1^3 = 1 (label tucked cleanly in open black space above-left of curve!)
    if (tOneCubed > 0.008) {
      g.line([sx1, sy0, sx1, sy1], P.gold, 2.2, tOneCubed * 0.78, false, false, true, 6);
      g.line([sx1, sy1, sx0, sy1], P.gold, 2.4, tOneCubed * 0.88, false, false, true, 8);
      drawRing(g, sx1, sy1, 11, P.gold, {st: 2.5, a: tOneCubed, glow: 10});
      drawGlowDot(g, sx1, sy1, 5.5, P.white, {a: tOneCubed, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{1^3 = 1}`, sx1 - 74, sy1 - 46, 25, 'formula', {
        a: clamp(tOneCubed * 1.4),
        write: tOneCubed,
        glow: 8,
      });
    }

    // 20 Evenly Spaced Living Beads: spawn on [0, 2] -> fire UP to y=x^3 -> bounce LEFT onto y-axis!
    for (let i = 0; i < nBeads; i++) {
      const xv = (i + 0.5) * 0.1; // exact centers 0.05..1.95 (10 in [0,1], 10 in [1,2])
      const yv = xv * xv * xv;
      const isLower = i < 10;

      const tSpawn = onAt(b, 515 + i * 10, 36); // all 20 appear smoothly across SEG 02 (515..741)
      if (tSpawn <= 0.008) continue;

      const uUp = ease(onAt(b, 1260 + i * 7, 108)); // smoothly rises upward (SEG 04)
      const uBounce = ease(onAt(b, 1415 + i * 7, 130)); // smoothly bounces horizontally onto y-axis!

      const bx0 = ax.px(xv);
      const by0 = sy0;
      const byHit = ax.py(yv);

      // Keep subtle anchor bead on x-axis so viewer remembers the uniform input!
      g.dot(bx0, by0, 4.2, P.cyan, tSpawn * mix(0.95, 0.34, uUp), false, 4);

      // Luminous bounce trajectory L-rays
      if (uUp > 0.01) {
        const curRayY = mix(by0, byHit, uUp);
        const rayCol = isLower ? P.gold : P.lightCyan;
        g.line([bx0, by0, bx0, curRayY], rayCol, 1.3, tSpawn * 0.28, false, false, true);
      }
      if (uBounce > 0.01) {
        const curRayX = mix(bx0, sx0, uBounce);
        const rayCol = isLower ? P.gold : P.lightCyan;
        g.line([bx0, byHit, curRayX, byHit], rayCol, 1.3, tSpawn * 0.34, false, false, true);
      }

      // Live traveling bead position (max velocity < 9 px/frame -> zero hard cuts!)
      const curX = mix(bx0, sx0, uBounce);
      const curY = mix(by0, byHit, uUp);

      // Dual-layer color crossfade (cyan -> gold for lower 10 jammed beads!)
      if (isLower) {
        const [aCy, aGo] = crossfade(uBounce);
        if (aCy > 0.01) drawGlowDot(g, curX, curY, 5.8, P.cyan, {a: tSpawn * aCy, glow: 8});
        if (aGo > 0.01) drawGlowDot(g, curX, curY, 6.0, P.gold, {a: tSpawn * aGo, glow: 11, main: i === 5});
      } else {
        drawGlowDot(g, curX, curY, 5.8, P.lightCyan, {a: tSpawn * 0.96, glow: 9, main: i === 15});
      }
    }

    // Horizontal braces below x-axis: 10 beads in [0, 1] & 10 beads in [1, 2]
    if (tSplitLeft > 0.008) {
      drawBrace(g, sx0 + 3, sx1 - 3, sy0 + 46, {
        dir: 'down',
        depth: 13,
        color: P.gold,
        st: 2.2,
        a: tSplitLeft,
        glow: 6,
      });
      safeText(g, '10 beads (50%)', (sx0 + sx1) * 0.5, sy0 + 84, 21, 'anchor', {
        color: P.gold,
        a: tSplitLeft,
        weight: 700,
      });
    }
    if (tSplitRight > 0.008) {
      drawBrace(g, sx1 + 3, sx2 - 3, sy0 + 46, {
        dir: 'down',
        depth: 13,
        color: P.lightCyan,
        st: 2.2,
        a: tSplitRight,
        glow: 6,
      });
      safeText(g, '10 beads (50%)', (sx1 + sx2) * 0.5, sy0 + 84, 21, 'anchor', {
        color: P.lightCyan,
        a: tSplitRight,
        weight: 700,
      });
    }

    // Vertical braces left of y-axis: [0, 1]: 50% (jammed!) vs [1, 8]: 50% (stretched!)
    if (tLowBrace > 0.008) {
      drawVerticalBrace(g, sx0 - 40, sy1 + 2, sy0 - 2, {
        dir: 'left',
        depth: 14,
        color: P.gold,
        st: 2.4,
        a: tLowBrace,
        glow: 10,
      });
      safeText(g, '[0, 1] · 50%', 134, (sy1 + sy0) * 0.5, 22, 'anchor', {
        color: P.gold,
        a: tLowBrace,
        weight: 700,
      });
    }
    if (tHighBrace > 0.008) {
      drawVerticalBrace(g, sx0 - 40, sy8 + 2, sy1 - 4, {
        dir: 'left',
        depth: 16,
        color: P.lightCyan,
        st: 2.4,
        a: tHighBrace,
        glow: 8,
      });
      safeText(g, '[1, 8] · 50%', 134, (sy8 + sy1) * 0.5, 22, 'anchor', {
        color: P.lightCyan,
        a: tHighBrace,
        weight: 700,
      });
    }

    // Center divider
    g.line([1230, 155, 1230, 840], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT TELEMETRY COLUMN (x in [1270, 1855], center rCx = 1565)
    const rCx = 1565;

    if (tLowHalf > 0.008) {
      safeText(g, 'Span vs. Probability Mass', rCx, 174, 23, 'anchor', {
        color: P.gloss,
        a: tLowHalf,
        weight: 700,
      });

      // Row 1: [0, 1] -> 1/8 of span, 50% of mass!
      safeText(g, 'Segment [0, 1]  (Traffic Jam)', 1295, 226, 21, 'anchor', {
        color: P.gold,
        a: tLowHalf,
        align: 'left',
        weight: 700,
      });
      // Exact proportional 1/8 span bar (width 64 of 512px)
      drawPolyStrip(g, 1295, 248, 1295 + 64, 276, {
        fill: P.gold,
        line: P.gold,
        fillAlpha: 0.42,
        st: 2.2,
        a: tLowHalf,
        glow: 10,
      });
      g.line([1295 + 64, 262, 1295 + 512, 262], P.axis, 1.4, tLowHalf * 0.55, false, false, true);
      if (tLowBrace > 0.008) {
        g.tex(`\\tfrac{1}{8}\\text{ span} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{50\\%\\text{ mass}}`, rCx, 316, 26, 'formula', {
          color: P.white,
          a: clamp(tLowBrace * 1.4),
          write: tLowBrace,
          glow: 8,
        });
      }
    }

    if (tHighStat > 0.008) {
      // Row 2: [1, 8] -> 7/8 of span, same 50% of mass!
      safeText(g, 'Segment [1, 8]  (Stretched Thin)', 1295, 376, 21, 'anchor', {
        color: P.lightCyan,
        a: tHighStat,
        align: 'left',
        weight: 700,
      });
      // Exact proportional 7/8 span bar (width 448 of 512px)
      g.line([1295, 412, 1295 + 64, 412], P.axis, 1.4, tHighStat * 0.55, false, false, true);
      drawPolyStrip(g, 1295 + 64, 398, 1295 + 512, 426, {
        fill: P.lightCyan,
        line: P.lightCyan,
        fillAlpha: 0.22,
        st: 2.0,
        a: tHighStat,
        glow: 6,
      });
      g.tex(`\\tfrac{7}{8}\\text{ span} \\;\\longrightarrow\\; \\textcolor{${P.lightCyan}}{50\\%\\text{ mass}}`, rCx, 466, 26, 'formula', {
        color: P.white,
        a: clamp(tHighStat * 1.4),
        write: tHighStat,
        glow: 6,
      });
    }

    // Lower-right Geometric Forecast Silhouette (SEG 10)
    if (tPredict > 0.008) {
      drawVelvetRule(g, 1285, 1845, 512, P.axis, {a: tPredict * 0.52, glow: 0});
      safeText(g, 'Geometry Predicts', rCx, 548, 23, 'anchor', {
        color: P.gold,
        a: tPredict,
        weight: 700,
      });

      const axP = createAxes2D({
        x0: 1315,
        x1: 1825,
        y0: 782,
        y1: 582,
        xRange: [0, 8.6],
        yRange: [0, 0.72],
      });
      drawAxes2D(g, axP, {a: tPredict * 0.88, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.tex(`0`, axP.px(0) - 18, axP.y0 + 24, 20, 'formula', {color: P.gloss, a: tPredict * 0.9});
      g.tex(`1`, axP.px(1), axP.y0 + 26, 20, 'formula', {color: P.gold, a: tPredict * 0.92});
      g.tex(`8`, axP.px(8), axP.y0 + 26, 20, 'formula', {color: P.lightCyan, a: tPredict * 0.92});

      const yTop = spikeTopY(0.72);
      drawShadedUnderSpike(g, axP, cubicPdfPiecewise, yTop, 1.0, P.gold, {
        fillAlpha: 0.34,
        a: tPredict,
        includeZeroSliver: true,
      });
      drawShadedUnderSpike(g, axP, cubicPdfPiecewise, 1.0, 8.0, P.lightCyan, {
        fillAlpha: 0.24,
        a: tPredict,
      });
      drawSpikeCurve(g, axP, yTop, 8.0, {
        color: P.gold,
        st: 3.6,
        a: tPredict,
        t: ease(tPredict),
        glow: 10,
        steps: 80,
      });
      g.line([axP.px(8), axP.py(cubicPdfRaw(8)), axP.px(8), axP.y0], P.gold, 2.4, tPredict * 0.9);
      safeText(g, 'Spike near 0', 1455, 616, 20, 'anchor', {color: P.gold, a: tPredict, weight: 700});
      safeText(g, 'Thin tail to 8', 1685, 704, 20, 'anchor', {color: P.lightCyan, a: tPredict, weight: 700});
    }
  },

  // --------------------------------------------------------------------------
  // s27: QUESTION HOLD #2 — Does Uniform Input Stay Uniform?
  // kind="question", frames=3360, speechFrames=3360, holdFrames=180
  // - STRICTLY frozen via bLock at freezeF = row.frames - 15 (3345) -> 0 shimmer!
  // - Timer zone (860..1060, 755..895) & subtitle zone (y>=885) 100% SPOTLESS #000000!
  // - NEVER draws its own countdown arc! NEVER spoils the answer!
  // --------------------------------------------------------------------------
  s27_uniform_cube_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3345: 100% static before speechEnd & across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tAxes = onAt(bLock, 460, 62); // "seductive[460] claim many students make"
    const tLeftSlab = onAt(bLock, 760, 72); // "X is[760] uniform on zero to two ... equally likely"
    const tMapArc = onAt(bLock, 1213, 74); // "y equals[1213] x cubed pairs one to one"
    const tGhostFlat = onAt(bLock, 1728, 72); // "conclude[1728] every value of y equally likely"
    const tBeadsHint = onAt(bLock, 2143, 64); // "bouncing[2143] beads ... equal width intervals"
    const tGhostCurve = onAt(bLock, 2711, 68); // "two[2711] ghost candidates pulsing[2783] over [0, 8]"
    const tPromptSwap = onAt(bLock, 2905, 58); // "Since[2905] every X in [0, 2] ... must Y = X^3"
    const tCandA = onAt(bLock, 3145, 56); // finishes 3201 << 3345
    const tCandB = onAt(bLock, 3225, 56); // finishes 3281 << 3345

    // Finite gentle antiphase pulse ONLY during 2750..3150, settling cleanly to exact 0 before 3150 (< 3345)!
    const pulseU = clamp((bLock.frame - 2750) / 400);
    const pulseWave = pulseU > 0 && pulseU < 1 ? Math.sin(pulseU * Math.PI * 2) * Math.sin(pulseU * Math.PI) : 0;

    const [hOut, hIn] = phaseSwap(tPromptSwap);

    // Top Hero Header (y = 82)
    if (intro > 0.005 && hOut > 0.005) {
      safeText(g, 'Intuition Check  ·  A Tempting Trap', 960, 82, 34, 'anchor', {
        color: P.gold,
        a: intro * hOut,
        weight: 700,
      });
    }
    if (hIn > 0.005) {
      g.tex(
        `\\text{If }\\; \\textcolor{${P.cyan}}{X \\sim \\mathrm{Unif}[0, 2]}, \\;\\text{ must }\\; \\textcolor{${P.gold}}{Y = X^3} \\;\\text{ be }\\; \\mathrm{Unif}[0, 8]\\,?`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: hIn, glow: 10},
      );
    }

    // --- LEFT PANEL: Input X ~ Uniform[0, 2] (strictly y in [170..685]) ---
    if (tAxes > 0.008) {
      safeText(g, 'Input  X', 430, 174, 24, 'anchor', {color: P.cyan, a: tAxes, weight: 700});
      const axL = createAxes2D({
        x0: 155,
        x1: 715,
        y0: 610,
        y1: 235,
        xRange: [-0.2, 2.3],
        yRange: [0, 0.78],
      });
      drawAxes2D(g, axL, {a: tAxes * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 30, axL.y0, 25, 'formula', {a: tAxes * 0.94});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axL.x0, axL.y1 - 30, 23, 'formula', {a: tAxes * 0.94});

      for (const [xv, lbl] of [
        [0, '0'],
        [1, '1'],
        [2, '2'],
      ] as const) {
        const sx = axL.px(xv);
        g.line([sx, axL.y0 - 5, sx, axL.y0 + 7], P.gloss, 1.8, tAxes * 0.85);
        g.tex(lbl, sx, axL.y0 + 28, 22, 'formula', {color: P.gloss, a: tAxes * 0.92});
      }

      if (tLeftSlab > 0.008) {
        const sx0 = axL.px(0);
        const sx2 = axL.px(2);
        const syHalf = axL.py(0.5);
        const curY = mix(axL.y0, syHalf, ease(tLeftSlab));
        drawPolyStrip(g, sx0, curY, sx2, axL.y0, {
          fill: P.cyan,
          fillAlpha: 0.25 * tLeftSlab,
          a: tLeftSlab,
          main: true,
        });
        g.line([sx0, axL.y0, sx0, curY], P.cyan, 2.6, tLeftSlab * 0.92);
        g.line([sx2, axL.y0, sx2, curY], P.cyan, 2.6, tLeftSlab * 0.92);
        g.line([sx0, curY, sx2, curY], P.cyan, 4.0, tLeftSlab, false, true, false, 10);
        g.tex(`\\tfrac{1}{2}`, axL.x0 - 28, syHalf, 25, 'formula', {color: P.cyan, a: tLeftSlab});
        g.tex(`\\textcolor{${P.cyan}}{f_X(x) = \\tfrac{1}{2}}`, (sx0 + sx2) * 0.5, syHalf - 40, 27, 'formula', {
          a: tLeftSlab,
          glow: 8,
        });
        safeText(g, 'Equally likely on [0, 2]', (sx0 + sx2) * 0.5, (syHalf + axL.y0) * 0.5, 22, 'anchor', {
          color: P.white,
          a: tLeftSlab * 0.92,
        });

        // Evenly spaced sample dots along [0, 2]
        for (let i = 0; i < 8; i++) {
          const dx = (i + 0.5) * 0.25;
          drawGlowDot(g, axL.px(dx), axL.y0, 4.6, P.cyan, {a: tLeftSlab * 0.92, glow: 6});
        }
      }
    }

    // --- CENTER BIJECTION BRIDGE (strictly y in [310..480], >280px ABOVE timer zone!) ---
    if (tMapArc > 0.008) {
      drawCalloutArc(g, [752, 412], [1002, 412], {
        bend: -0.22,
        color: P.gold,
        st: 3.0,
        a: tMapArc * 0.95,
        t: ease(tMapArc),
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{Y = X^3}`, 877, 344, 30, 'formula', {a: tMapArc, glow: 10});
      safeText(g, '1-to-1 map', 877, 444, 21, 'anchor', {color: P.gloss, a: tMapArc * 0.9, weight: 700});
    }

    // --- RIGHT PANEL: Output Y on [0, 8] with TWO Competing Neutral Ghosts (y in [170..695]) ---
    if (tAxes > 0.008) {
      safeText(g, 'Output  Y  on  [0, 8]', 1440, 174, 24, 'anchor', {color: P.gold, a: tAxes, weight: 700});
      const axR = createAxes2D({
        x0: 1075,
        x1: 1805,
        y0: 610,
        y1: 235,
        xRange: [0, 8.6],
        yRange: [0, 0.56],
      });
      drawAxes2D(g, axR, {a: tAxes * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.tex(`\\textcolor{${P.gold}}{y}`, axR.x1 + 30, axR.y0, 25, 'formula', {a: tAxes * 0.94});
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)\\,?}`, axR.x0, axR.y1 - 30, 23, 'formula', {a: tAxes * 0.94});

      for (const [yv, lbl] of [
        [0, '0'],
        [1, '1'],
        [8, '8'],
      ] as const) {
        const sx = axR.px(yv);
        if (yv > 0) g.line([sx, axR.y0 - 5, sx, axR.y0 + 7], P.gloss, 1.8, tAxes * 0.85);
        g.tex(lbl, sx, axR.y0 + 28, 22, 'formula', {color: P.gloss, a: tAxes * 0.92});
      }

      // Subtle mapped beads hint along y-axis + equal-width probes [0,1] vs [7,8]
      if (tBeadsHint > 0.008) {
        for (let i = 0; i < 8; i++) {
          const dx = (i + 0.5) * 0.25;
          const dy = dx * dx * dx;
          drawGlowDot(g, axR.px(dy), axR.y0, 4.8, P.gold, {a: tBeadsHint * 0.9, glow: 7});
        }
        drawBrace(g, axR.px(0) + 2, axR.px(1) - 2, axR.y0 + 48, {
          dir: 'down',
          depth: 10,
          color: P.gold,
          st: 2.0,
          a: tBeadsHint * 0.88,
        });
        drawBrace(g, axR.px(7) + 2, axR.px(8) - 2, axR.y0 + 48, {
          dir: 'down',
          depth: 10,
          color: P.lightCyan,
          st: 2.0,
          a: tBeadsHint * 0.88,
        });
        safeText(g, 'width 1', axR.px(0.5), axR.y0 + 78, 20, 'anchor', {color: P.gold, a: tBeadsHint * 0.86});
        safeText(g, 'width 1', axR.px(7.5), axR.y0 + 78, 20, 'anchor', {color: P.lightCyan, a: tBeadsHint * 0.86});
      }

      // Ghost Candidate A: Flat Uniform[0, 8] height 1/8
      if (tGhostFlat > 0.008) {
        const flatBoost = 1 + 0.22 * pulseWave;
        const aFlat = clamp(tGhostFlat * 0.82 * flatBoost);
        const syFlat = axR.py(1 / 8);
        drawPolyStrip(g, axR.px(0), syFlat, axR.px(8), axR.y0, {
          fill: P.lightCyan,
          fillAlpha: 0.14 * aFlat,
          a: aFlat,
        });
        g.line([axR.px(0), syFlat, axR.px(8), syFlat], P.lightCyan, 3.0, aFlat, false, false, true, 8);
        g.line([axR.px(8), syFlat, axR.px(8), axR.y0], P.lightCyan, 2.4, aFlat * 0.85, false, false, true);
        g.tex(`\\text{Flat } \\tfrac{1}{8}\\,?`, axR.px(5.2), syFlat - 36, 25, 'formula', {
          color: P.lightCyan,
          a: aFlat,
          glow: 6,
        });
      }

      // Ghost Candidate B: Steep Curved Ramp Crowding near 0
      if (tGhostCurve > 0.008) {
        const curveBoost = 1 - 0.22 * pulseWave;
        const aCurve = clamp(tGhostCurve * 0.84 * curveBoost);
        const yTop = spikeTopY(0.56);
        drawShadedUnderSpike(g, axR, cubicPdfPiecewise, yTop, 8.0, P.gold, {
          fillAlpha: 0.14 * aCurve,
          a: aCurve,
          includeZeroSliver: true,
        });
        drawSpikeCurve(g, axR, yTop, 8.0, {
          color: P.gold,
          st: 3.2,
          a: aCurve,
          t: ease(tGhostCurve),
          glow: 9,
          dashed: true,
          steps: 96,
        });
        g.tex(`\\text{Non-uniform}\\,?`, axR.px(2.45), axR.py(0.41), 25, 'formula', {
          color: P.gold,
          a: aCurve,
          glow: 6,
        });
      }
    }

    // --- TWO SYMMETRIC NEUTRAL CANDIDATES (strictly far left <= 720 & far right >= 1200!) ---
    // Center corridor (840..1080, 740..895) stays 100% SPOTLESS #000000 for the 3.0s gold countdown arc!
    if (tCandA > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(A)}}\\;\\; \\text{Yes — Uniform on } [0, 8]`,
        455,
        782,
        32,
        'formula',
        {color: P.white, a: clamp(tCandA * 1.4), write: tCandA, glow: 8},
      );
    }
    if (tCandB > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(B)}}\\;\\; \\text{No — Crowded near } 0`,
        1465,
        782,
        32,
        'formula',
        {color: P.white, a: clamp(tCandB * 1.4), write: tCandB, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s28: Step One — Translating the Cubic CDF (F_Y(y) = (1/2) y^(1/3))
  // frames=4130, speechFrames=4091, maxAnimFinish<=4076
  // --------------------------------------------------------------------------
  s28_cubic_step1_cdf: (g, b) => {
    const intro = b.intro(0.5);
    const tStepHdr = onAt(b, 356, 56); // "Step[356] One with the CDF definition"
    const tEq1 = onAt(b, 522, 82); // "F_Y(y) = P(Y <= y)"
    const tEq2 = onAt(b, 863, 66); // phaseSwap -> "Substitute Y = X^3: P(X^3 <= y)"
    const tCubeRoot = onAt(b, 1253, 66); // phaseSwap -> "cube roots: P(X <= y^(1/3))"
    const tMonoNote = onAt(b, 1504, 58); // "strictly[1504] increasing ... inequality sign stays intact"
    const tFocusFx = onAt(b, 1996, 62); // "stare[1996] at flat uniform density f_X"
    const tShadeRect = onAt(b, 2552, 84); // "probability[2552] equals shaded rectangle [0, y^(1/3)]"
    const tCdfFormula = onAt(b, 3056, 86); // "yields F_Y(y) = (1/2) y^(1/3)"
    const tCdfPlot = onAt(b, 3359, 280); // "smooth[3376] concave curve rises from (0,0) to (8,1)"
    const tLowFlat = onAt(b, 3845, 58); // "F_Y stays[3874] zero below zero"
    const tHighFlat = onAt(b, 3960, 68); // "plateaus[3977] permanently at one above eight" (finishes 4028 <= 4076)

    const [h1Out, h2In] = phaseSwap(tStepHdr);
    const [e1Out, e2In] = phaseSwap(tEq2);
    const [e2Out, e3In] = phaseSwap(tCubeRoot);

    // Top Hero Header
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Decisive No  ·  Proving It with the Two-Step Method', 960, 72, 33, 'anchor', {
        color: P.gold,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005) {
      g.tex(
        `\\text{Step 1 · Translating the Cubic CDF: }\\; \\textcolor{${P.green}}{F_Y(y)} = P(\\textcolor{${P.gold}}{Y} \\le y)`,
        960,
        72,
        34,
        'formula',
        {color: P.white, a: h2In, glow: 10},
      );
    }

    // LEFT COLUMN (x0=175..815): Synchronized Upper f_X(x) & Lower y = x^3 Projection
    const xL0 = 175;
    const xL1 = 815;
    const axX = createAxes2D({
      x0: xL0,
      x1: xL1,
      y0: 425,
      y1: 195,
      xRange: [0, 2.28],
      yRange: [0, 0.72],
    });
    const axMap = createAxes2D({
      x0: xL0,
      x1: xL1,
      y0: 790,
      y1: 550,
      xRange: [0, 2.28],
      yRange: [0, 8.8],
    });

    const yThresh = 3.375; // exact cube of 1.5 -> x = y^(1/3) = 1.50 (cleanly separated from 0 and 2!)
    const xCut = 1.5;
    const sx0 = axX.px(0);
    const sxCut = axX.px(xCut);
    const sx2 = axX.px(2);
    const syHalf = axX.py(0.5);

    const fxLit = mix(0.58, 1.0, tFocusFx);

    // Upper-left f_X(x) = 1/2 on [0, 2]
    drawAxes2D(g, axX, {a: intro * fxLit * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 28, axX.y0, 24, 'formula', {a: intro * fxLit});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.x0, axX.y1 - 28, 22, 'formula', {a: intro * fxLit});
    g.tex(`0`, sx0 - 18, axX.y0 + 26, 21, 'formula', {color: P.gloss, a: intro * fxLit});
    g.tex(`2`, sx2, axX.y0 + 26, 21, 'formula', {color: P.cyan, a: intro * fxLit});
    g.line([axX.x0 - 6, syHalf, axX.x0 + 5, syHalf], P.cyan, 2.0, intro * fxLit);
    g.tex(`\\tfrac{1}{2}`, axX.x0 - 28, syHalf, 24, 'formula', {color: P.cyan, a: intro * fxLit});

    // Translucent cyan Uniform[0, 2] outline
    drawPolyStrip(g, sx0, syHalf, sx2, axX.y0, {
      fill: P.cyan,
      fillAlpha: 0.14 * fxLit,
      a: intro * fxLit,
    });
    g.line([sx0, axX.y0, sx0, syHalf], P.cyan, 2.4, intro * fxLit * 0.9);
    g.line([sx2, axX.y0, sx2, syHalf], P.cyan, 2.4, intro * fxLit * 0.9);
    g.line([sx0, syHalf, sx2, syHalf], P.cyan, 3.6, intro * fxLit, false, true, false, 8);

    // Emerald shaded rectangle [0, y^(1/3)] under f_X(x) = 1/2
    if (tShadeRect > 0.008) {
      const curRightX = mix(sx0, sxCut, ease(tShadeRect));
      drawPolyStrip(g, sx0, syHalf, curRightX, axX.y0, {
        fill: P.green,
        fillAlpha: 0.34 * tShadeRect,
        a: tShadeRect,
        main: true,
      });
      g.line([curRightX, axX.y0, curRightX, syHalf], P.gold, 3.0, tShadeRect, false, false, false, 8);
      drawGlowDot(g, curRightX, axX.y0, 6.0, P.gold, {a: tShadeRect, glow: 10});

      drawBrace(g, sx0 + 2, sxCut - 2, axX.y0 + 40, {
        dir: 'down',
        depth: 13,
        color: P.gold,
        st: 2.2,
        a: tShadeRect,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{y^{1/3}}`, (sx0 + sxCut) * 0.5, axX.y0 + 78, 25, 'formula', {
        a: tShadeRect,
        glow: 8,
      });

      if (tCdfFormula > 0.008) {
        g.tex(`\\textcolor{${P.white}}{\\tfrac{1}{2}\\,y^{1/3}}`, (sx0 + sxCut) * 0.5, (syHalf + axX.y0) * 0.5, 28, 'formula', {
          a: tCdfFormula,
          glow: 8,
        });
      }
    }

    // Lower-left directly x-aligned cubic curve y = x^3
    drawAxes2D(g, axMap, {a: intro * 0.88, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axMap.x1 + 28, axMap.y0, 23, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, axMap.x0, axMap.y1 - 26, 23, 'formula', {a: intro * 0.9});
    g.tex(`0`, sx0 - 18, axMap.y0 + 26, 21, 'formula', {color: P.gloss, a: intro * 0.88});
    g.tex(`2`, sx2, axMap.y0 + 26, 21, 'formula', {color: P.cyan, a: intro * 0.88});

    drawCurve2D(g, axMap, (x) => x * x * x, {
      xMin: 0,
      xMax: 2,
      color: P.gold,
      st: 3.6,
      a: intro * 0.94,
      glow: 10,
      steps: 84,
    });
    g.tex(`\\textcolor{${P.gold}}{y = x^3}`, axMap.px(1.06), axMap.py(6.6), 25, 'formula', {a: intro * 0.9});

    // Horizontal threshold y -> hits y = x^3 -> shoots straight up to x = y^(1/3)
    if (tCubeRoot > 0.008) {
      const syT = axMap.py(yThresh);
      const hx = mix(sx0, sxCut, ease(tCubeRoot));
      g.line([sx0, syT, hx, syT], P.gold, 2.4, tCubeRoot * 0.9, false, false, true, 6);
      drawGlowDot(g, sx0, syT, 5.5, P.gold, {a: tCubeRoot, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{y}`, sx0 - 30, syT, 24, 'formula', {a: tCubeRoot, glow: 6});

      if (tCubeRoot > 0.5) {
        const upU = ease((tCubeRoot - 0.5) / 0.5);
        drawGlowDot(g, sxCut, syT, 6.5, P.gold, {a: upU, glow: 12});
        const topBeamY = mix(syT, axX.y0 + 2, upU);
        g.line([sxCut, syT, sxCut, topBeamY], P.gold, 2.2, upU * 0.78, false, false, true, 6);
        g.tex(`\\textcolor{${P.gold}}{y^{1/3}}`, sxCut, axMap.y0 + 28, 22, 'formula', {a: upU, glow: 6});
      }
    }

    // Center divider
    g.line([905, 150, 905, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE (x in [955, 1850], center rCx = 1405): Progressive Algebra + Live Concave CDF Plot
    const rCx = 1405;

    // Row 1 (y = 196): 3-Stage Mutually Exclusive phaseSwap Chain
    if (tEq1 > 0.008 && e1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{F_Y(y)} = P(\\textcolor{${P.gold}}{Y} \\le \\textcolor{${P.gold}}{y})`,
        rCx,
        196,
        36,
        'formula',
        {color: P.white, a: clamp(tEq1 * 1.4) * e1Out, write: tEq1, glow: 8},
      );
    }
    if (e2In > 0.005 && e2Out > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{F_Y(y)} = P(\\textcolor{${P.cyan}}{X}^3 \\le \\textcolor{${P.gold}}{y})`,
        rCx,
        196,
        36,
        'formula',
        {color: P.white, a: e2In * e2Out, glow: 10},
      );
    }
    if (e3In > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{F_Y(y)} = P\\!\\left(\\textcolor{${P.cyan}}{X} \\le \\textcolor{${P.gold}}{y^{1/3}}\\right)`,
        rCx,
        196,
        38,
        'formula',
        {color: P.white, a: e3In, glow: 10},
      );
    }

    // Strict monotonicity confirmation beneath Row 1 (y = 256)
    if (tMonoNote > 0.008) {
      g.tex(
        `\\text{Cube root strictly increasing }\\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\le \\text{ stays intact}}`,
        rCx,
        256,
        22,
        'formula',
        {color: P.gloss, a: tMonoNote},
      );
    }

    // Row 2 (y = 334): Hero Locked CDF Formula inside open velvet booktabs rules
    if (tCdfFormula > 0.008) {
      drawPolyStrip(g, 995, 294, 1815, 376, {
        fill: P.green,
        fillAlpha: 0.11 * tCdfFormula,
        a: tCdfFormula,
      });
      drawVelvetRule(g, 995, 1815, 292, P.green, {a: tCdfFormula * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 995, 1815, 378, P.green, {a: tCdfFormula * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.green}}{F_Y(y)} = \\textcolor{${P.green}}{\\frac{1}{2}\\,y^{1/3}} \\qquad (0 \\le y \\le 8)`,
        rCx,
        335,
        38,
        'formula',
        {color: P.white, a: clamp(tCdfFormula * 1.4), write: tCdfFormula, glow: 12},
      );
    }

    // Lower-Right Live Concave CDF Plot F_Y(y) across [-1.6, 10.6]
    const axF = createAxes2D({
      x0: 1030,
      x1: 1815,
      y0: 765,
      y1: 455,
      xRange: [-1.6, 10.6],
      yRange: [0, 1.18],
    });
    const tPlotFrame = clamp(tCdfFormula * 0.7 + tCdfPlot * 0.3);
    if (tPlotFrame > 0.008) {
      const fx0 = axF.px(0);
      const fy0 = axF.py(0);
      const fyHalf = axF.py(0.5);
      const fy1 = axF.py(1.0);

      // Axes centered at y = 0 (showing negative y < 0 and y > 8 clearly!)
      g.line([axF.x0, fy0, axF.x1 + 16, fy0], P.gloss, 2.2, tPlotFrame * 0.9, true, true);
      g.line([fx0, fy0, fx0, axF.y1 - 14], P.gloss, 2.2, tPlotFrame * 0.9, true, true);
      g.tex(`\\textcolor{${P.gold}}{y}`, axF.x1 + 32, fy0, 24, 'formula', {a: tPlotFrame * 0.94});
      g.tex(`\\textcolor{${P.green}}{F_Y(y)}`, fx0, axF.y1 - 30, 23, 'formula', {a: tPlotFrame * 0.94});

      // Vertical reference ticks 1/2 and 1
      g.line([fx0 - 6, fyHalf, fx0 + 5, fyHalf], P.gloss, 1.8, tPlotFrame * 0.85);
      g.tex(`\\tfrac{1}{2}`, fx0 - 28, fyHalf, 22, 'formula', {color: P.gloss, a: tPlotFrame * 0.9});
      g.line([fx0 - 6, fy1, fx0 + 5, fy1], P.green, 2.0, tPlotFrame * 0.9);
      g.line([fx0, fy1, axF.px(8), fy1], P.axis, 1.2, tPlotFrame * 0.45, false, false, true);
      g.tex(`1`, fx0 - 24, fy1, 23, 'formula', {color: P.green, a: tPlotFrame * 0.95});

      // Horizontal ticks 0, 1, 8
      g.tex(`0`, fx0 - 16, fy0 + 26, 21, 'formula', {color: P.gloss, a: tPlotFrame * 0.9});
      g.line([axF.px(1), fy0 - 5, axF.px(1), fy0 + 6], P.gloss, 1.8, tPlotFrame * 0.85);
      g.tex(`1`, axF.px(1), fy0 + 28, 21, 'formula', {color: P.gloss, a: tPlotFrame * 0.9});
      g.line([axF.px(8), fy0 - 5, axF.px(8), fy0 + 6], P.gold, 2.0, tPlotFrame * 0.92);
      g.tex(`8`, axF.px(8), fy0 + 28, 22, 'formula', {color: P.gold, a: tPlotFrame * 0.95});

      // Live Concave Curve F_Y(y) = (1/2) y^(1/3) on [0, 8]
      if (tCdfPlot > 0.008) {
        const uCurve = ease(tCdfPlot);
        // Sample densely near 0 so infinite-slope takeoff from (0,0) looks smooth and exact!
        const pts: Point[] = [];
        const steps = 110;
        const maxSteps = Math.max(2, Math.round(steps * uCurve));
        for (let i = 0; i <= maxSteps; i++) {
          const s = (i / steps);
          const yv = 8 * s * s * s; // exact cube spacing -> linear in x = y^(1/3) -> ultra-smooth at origin!
          pts.push([axF.px(yv), axF.py(cubicCdf(yv))]);
        }
        if (pts.length >= 2) {
          g.path(pts, P.green, 4.2, clamp(tCdfPlot * 2), true, false, 12);
        }

        // Live tracking dot sweeping along (0,0) -> (8,1)
        const yLive = 8 * uCurve * uCurve * uCurve;
        const sxCur = axF.px(yLive);
        const syCur = axF.py(cubicCdf(yLive));
        drawGlowDot(g, sxCur, syCur, 7.0, P.gold, {a: clamp(tCdfPlot * 2), glow: 14, main: true});

        // Landmark (1, 1/2) once passed
        if (uCurve > 0.5) {
          const aMid = ease((uCurve - 0.5) / 0.16);
          g.line([axF.px(1), fy0, axF.px(1), fyHalf], P.gloss, 1.4, aMid * 0.55, false, false, true);
          drawGlowDot(g, axF.px(1), fyHalf, 5.5, P.green, {a: aMid, glow: 8});
        }
        // Landmark (8, 1) once reached
        if (uCurve > 0.92) {
          const aEnd = ease((uCurve - 0.92) / 0.08);
          g.line([axF.px(8), fy0, axF.px(8), fy1], P.gold, 1.8, aEnd * 0.72, false, false, true);
          drawRing(g, axF.px(8), fy1, 11, P.gold, {st: 2.4, a: aEnd, glow: 10});
          g.tex(`(8, 1)`, axF.px(8), fy1 - 30, 22, 'formula', {color: P.gold, a: aEnd, glow: 6});
        }
      }

      // Completeness rays: 0 below 0, permanent plateau 1 above 8
      if (tLowFlat > 0.008) {
        const lx = mix(fx0, axF.x0, ease(tLowFlat));
        g.line([fx0, fy0, lx, fy0], P.green, 4.0, tLowFlat, false, true, false, 10);
        g.tex(`0`, axF.px(-0.85), fy0 - 26, 22, 'formula', {color: P.green, a: tLowFlat});
      }
      if (tHighFlat > 0.008) {
        const rx = mix(axF.px(8), axF.x1, ease(tHighFlat));
        g.line([axF.px(8), fy1, rx, fy1], P.green, 4.0, tHighFlat, false, true, false, 10);
        g.tex(`1`, axF.px(9.4), fy1 - 28, 22, 'formula', {color: P.green, a: tHighFlat, glow: 6});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s29: Step Two — Differentiating into a Vertical Spike (1 / (6 y^(2/3)))
  // frames=3980, speechFrames=3941, maxAnimFinish<=3926
  // --------------------------------------------------------------------------
  s29_cubic_step2_derivative: (g, b) => {
    const intro = b.intro(0.5);
    const tDiffOp = onAt(b, 533, 72); // "Differentiate[496] our cumulative[548] distribution -> f_Y(y)"
    const tPullExp = onAt(b, 880, 72); // "Pull[859] down[880] exponent one third ... one sixth"
    const tSubExp = onAt(b, 1312, 64); // phaseSwap -> "Subtract[1262] one ... minus two thirds"
    const tFinalForm = onAt(b, 1732, 82); // "gives[1732] f_Y(y) = 1 / (6 y^(2/3))"
    const tCurveUnfurl = onAt(b, 2112, 130); // "dramatic[2124] shape unfurling across axes"
    const tAsymp = onAt(b, 2554, 72); // "shooting[2554] density skyward toward plus infinity"
    const tTanAppear = onAt(b, 2790, 48); // "tangent[2804] sliding along concave CDF above"
    const tTanLeft = onAt(b, 2835, 235); // glides left toward 0+ (near vertical! settles 3070)
    const tTanRight = onAt(b, 3240, 260); // "Moving[3205] right[3264] ... waterfall" (settles 3500)
    const tSuspTail = onAt(b, 3731, 92); // "long[3745] tail sweeping indefinitely off to right" (finishes 3823 <= 3926)

    const [pOut, pIn] = phaseSwap(tSubExp);

    // Top Hero Header
    g.tex(
      `\\text{Step 2 · Differentiating }\\; \\textcolor{${P.green}}{F_Y(y)} \\;\\text{ into }\\; \\textcolor{${P.gold}}{f_Y(y)}`,
      960,
      70,
      35,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT TWIN x-ALIGNED STACKED AXES (x0=185..1075, xRange=[0, 11.5])
    const axF = createAxes2D({
      x0: 185,
      x1: 1075,
      y0: 412,
      y1: 168,
      xRange: [0, 11.5],
      yRange: [0, 1.18],
    });
    const axf = createAxes2D({
      x0: 185,
      x1: 1075,
      y0: 785,
      y1: 492,
      xRange: [0, 11.5],
      yRange: [0, 0.72],
    });

    // Upper Panel: Concave CDF F_Y(y) = (1/2) y^(1/3)
    drawAxes2D(g, axF, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.green}}{F_Y(y)}`, axF.x0, axF.y1 - 26, 22, 'formula', {a: intro * 0.94});
    g.tex(`\\textcolor{${P.gold}}{y}`, axF.x1 + 26, axF.y0, 23, 'formula', {a: intro * 0.9});
    g.line([axF.x0 - 6, axF.py(1), axF.x0 + 5, axF.py(1)], P.green, 1.8, intro * 0.85);
    g.tex(`1`, axF.x0 - 24, axF.py(1), 21, 'formula', {color: P.green, a: intro * 0.9});
    g.line([axF.px(8), axF.y0 - 4, axF.px(8), axF.y0 + 5], P.gloss, 1.6, intro * 0.75);
    g.tex(`8`, axF.px(8), axF.y0 + 24, 20, 'formula', {color: P.gloss, a: intro * 0.85});

    // Plot smooth concave CDF on [0, 8] + flat 1 plateau
    const cdfPts: Point[] = [];
    for (let i = 0; i <= 96; i++) {
      const s = i / 96;
      const yv = 8 * s * s * s;
      cdfPts.push([axF.px(yv), axF.py(cubicCdf(yv))]);
    }
    g.path(cdfPts, P.green, 3.8, intro * 0.95, true, false, 10);
    g.line([axF.px(8), axF.py(1), axF.px(11.3), axF.py(1)], P.green, 3.0, intro * 0.55, false, false, true);
    g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{2}\\,y^{1/3}}`, axF.px(5.2), axF.py(0.62), 25, 'formula', {a: intro * 0.92});

    // Lower Panel: Derived PDF f_Y(y) = 1 / (6 y^(2/3))
    const aLowAx = clamp(intro * 0.45 + tDiffOp * 0.55);
    drawAxes2D(g, axf, {a: aLowAx * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, axf.x0, axf.y1 - 26, 22, 'formula', {a: aLowAx * 0.95});
    g.tex(`\\textcolor{${P.gold}}{y}`, axf.x1 + 26, axf.y0, 23, 'formula', {a: aLowAx * 0.92});

    g.tex(`0`, axf.px(0) - 20, axf.y0 + 24, 21, 'formula', {color: P.gloss, a: aLowAx * 0.9});
    for (const yv of [1, 8]) {
      const sx = axf.px(yv);
      g.line([sx, axf.y0 - 5, sx, axf.y0 + 7], P.gloss, 1.8, aLowAx * 0.85);
      g.tex(String(yv), sx, axf.y0 + 28, 22, 'formula', {color: yv === 8 ? P.gold : P.gloss, a: aLowAx * 0.92});
    }
    // Reference y-ticks 1/6 and 1/2
    for (const [fv, lbl] of [
      [1 / 6, `\\tfrac{1}{6}`],
      [0.5, `\\tfrac{1}{2}`],
    ] as const) {
      const sy = axf.py(fv);
      g.line([axf.x0 - 6, sy, axf.x0 + 5, sy], P.gloss, 1.6, aLowAx * 0.8);
      g.tex(lbl, axf.x0 - 28, sy, 21, 'formula', {color: P.gloss, a: aLowAx * 0.88});
    }

    // Main golden waterfall curve f_Y(y) = 1/(6 y^(2/3)) on [yTop, 8.0]
    const yTop = spikeTopY(0.72);
    if (tCurveUnfurl > 0.008) {
      drawShadedUnderSpike(g, axf, cubicPdfRaw, yTop, mix(yTop + 0.05, 8.0, ease(tCurveUnfurl)), P.gold, {
        fillAlpha: 0.22 * tCurveUnfurl,
        a: tCurveUnfurl,
        includeZeroSliver: true,
      });
      drawSpikeCurve(g, axf, yTop, 8.0, {
        color: P.gold,
        st: 4.2,
        a: tCurveUnfurl,
        t: ease(tCurveUnfurl),
        glow: 12,
        steps: 110,
      });
    }

    // Suspicious tail sweeping endlessly past y = 8 -> y = 11.3 (SEG 10 cliffhanger!)
    if (tSuspTail > 0.008) {
      const tailEnd = mix(8.0, 11.35, ease(tSuspTail));
      drawCurve2D(g, axf, cubicPdfRaw, {
        xMin: 8.0,
        xMax: tailEnd,
        color: P.coral,
        st: 3.8,
        a: tSuspTail * 0.96,
        glow: 12,
        dashed: true,
        steps: 42,
      });
      const tipX = axf.px(tailEnd);
      const tipY = axf.py(cubicPdfRaw(tailEnd));
      drawGlowDot(g, tipX, tipY, 6.0, P.coral, {a: tSuspTail, glow: 12});
      drawRing(g, axf.px(9.75), axf.py(0.18), 22, P.coral, {st: 2.6, a: tSuspTail, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{?}`, axf.px(9.75), axf.py(0.18), 30, 'formula', {a: tSuspTail, glow: 10});
    }

    // Vertical asymptote rocket arrow at y -> 0+
    if (tAsymp > 0.008) {
      const axX = axf.px(0) + 18;
      const yA0 = axf.py(0.40);
      const yA1 = mix(yA0, axf.y1 - 6, ease(tAsymp));
      g.line([axX, yA0, axX, yA1], P.gold, 3.6, tAsymp, true, true, false, 14);
      g.tex(`\\textcolor{${P.gold}}{+\\infty}`, axX + 54, axf.y1 + 2, 30, 'formula', {
        a: tAsymp,
        glow: 14,
      });
    }

    // Live Sliding Tangent Ruler on Upper CDF synced vertically to Lower PDF! (SEG 08..09)
    if (tTanAppear > 0.008) {
      // Smoothly slides 3.2 -> 0.10 (near vertical!) -> 6.2 (flat waterfall!)
      const y1 = mix(3.2, 0.10, ease(tTanLeft));
      const yTan = mix(y1, 6.2, ease(tTanRight));
      const fTan = cubicPdfRaw(yTan);
      const FTan = cubicCdf(yTan);

      const txF = axF.px(yTan);
      const tyF = axF.py(FTan);
      const tyf = Math.max(axf.y1 + 4, axf.py(fTan));

      // Compute exact screen-space tangent unit vector on axF!
      const pxPerY = (axF.x1 - axF.x0) / (axF.xRange[1] - axF.xRange[0]);
      const pyPerF = (axF.y1 - axF.y0) / (axF.yRange[1] - axF.yRange[0]); // negative
      const vx = pxPerY;
      const vy = fTan * pyPerF;
      const vLen = Math.hypot(vx, vy) || 1;
      const segHalf = 58;
      const ux = (vx / vLen) * segHalf;
      const uy = (vy / vLen) * segHalf;

      // Vertical alignment ray linking upper CDF slope directly down to lower PDF height!
      g.line([txF, tyF + 8, txF, tyf - 8], P.gold, 1.8, tTanAppear * 0.65, false, false, true, 6);

      // Glowing golden tangent segment on CDF
      g.line([txF - ux, tyF - uy, txF + ux, tyF + uy], P.gold, 3.6, tTanAppear, false, true, false, 12);
      drawGlowDot(g, txF, tyF, 6.5, P.gold, {a: tTanAppear, glow: 14, main: true});
      drawGlowDot(g, txF, tyf, 7.0, P.gold, {a: tTanAppear, glow: 16, main: true});
      drawRing(g, txF, tyf, 12, P.white, {st: 2.0, a: tTanAppear * 0.85, glow: 8});

      // Fixed clean slope badge in open upper-right of axF (never collides with moving tangent!)
      g.tex(`\\text{slope} = \\textcolor{${P.gold}}{${fTan.toFixed(2)}}`, axF.px(9.2), axF.py(0.32), 24, 'formula', {
        color: P.white,
        a: tTanAppear * 0.94,
        glow: 8,
      });
    }

    // Center divider
    g.line([1130, 150, 1130, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT POWER-RULE CALCULUS CASCADE (x in [1175, 1855], center rCx = 1515)
    const rCx = 1515;

    // Row 1: Secured CDF
    g.tex(`\\textcolor{${P.green}}{F_Y(y)} = \\frac{1}{2}\\,y^{1/3}`, rCx, 198, 34, 'formula', {
      color: P.white,
      a: intro * 0.95,
      glow: 8,
    });

    // Row 2: Derivative operator
    if (tDiffOp > 0.008) {
      drawVelvetRule(g, 1205, 1825, 248, P.axis, {a: tDiffOp * 0.36, glow: 0});
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\frac{d}{dy}\\!\\left(\\frac{1}{2}\\,y^{1/3}\\right)`,
        rCx,
        304,
        34,
        'formula',
        {color: P.white, a: clamp(tDiffOp * 1.4), write: tDiffOp, glow: 8},
      );
    }

    // Row 3: Power-rule pull-down -> exponent subtraction (phaseSwap!)
    if (tPullExp > 0.008 && pOut > 0.005) {
      g.tex(
        `= \\frac{1}{2} \\cdot \\textcolor{${P.gold}}{\\frac{1}{3}}\\,y^{\\frac{1}{3} - 1}`,
        rCx,
        408,
        36,
        'formula',
        {color: P.white, a: clamp(tPullExp * 1.4) * pOut, write: tPullExp, glow: 8},
      );
    }
    if (pIn > 0.005) {
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{1}{6}}\\,y^{\\textcolor{${P.coral}}{-2/3}}`,
        rCx,
        408,
        38,
        'formula',
        {color: P.white, a: pIn, glow: 10},
      );
    }

    // Row 4: Hero Golden Formula inside open velvet booktabs rules
    if (tFinalForm > 0.008) {
      drawPolyStrip(g, 1210, 496, 1820, 636, {
        fill: P.gold,
        fillAlpha: 0.11 * tFinalForm,
        a: tFinalForm,
      });
      drawVelvetRule(g, 1210, 1820, 494, P.gold, {a: tFinalForm * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1210, 1820, 638, P.gold, {a: tFinalForm * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y) = \\frac{1}{6\\,y^{2/3}}}`,
        rCx,
        566,
        48,
        'formula',
        {color: P.white, a: clamp(tFinalForm * 1.4), write: tFinalForm, glow: 14},
      );
    }

    // Row 5: Vertical blowup readout
    if (tAsymp > 0.008) {
      g.tex(
        `y \\to 0^+ \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{f_Y(y) \\to +\\infty}`,
        rCx,
        708,
        28,
        'formula',
        {color: P.white, a: clamp(tAsymp * 1.4), write: tAsymp, glow: 10},
      );
    }

    // Row 6: Cliffhanger tail caution
    if (tSuspTail > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\text{Wait: what happens for }\\; y > 8\\,?}`,
        rCx,
        792,
        25,
        'formula',
        {a: tSuspTail, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s30: Tsitsiklis's Classroom Trap — The Sharp Vertical Cutoff at y = 8
  // frames=3516, speechFrames=3477, maxAnimFinish<=3462
  // --------------------------------------------------------------------------
  s30_cubic_cutoff_trap: (g, b) => {
    const intro = b.intro(0.5);
    const tSketch = onAt(b, 176, 155); // "sketches[176] 1/(6 y^(2/3)) trailing endlessly rightward"
    const tChallenge = onAt(b, 583, 56) * offAt(b, 2310, 48); // "spot[583] what is wrong" -> clears before SEG 08!
    const tCallout8 = onAt(b, 908, 66); // "Y[908] only takes values from zero to eight"
    const tTraceBack = onAt(b, 1134, 62); // "Trace back to Step[1134] One"
    const tBoundX = onAt(b, 1796, 68); // "cube[1796] root y^(1/3) inside [0, 2]"
    const tBoundY = onAt(b, 2096, 68); // "Cubing[2082] those[2096] bounds locks y in [0, 8]"
    const tCdfConst = onAt(b, 2419, 66); // "Past y=8 CDF[2423] stays constant at 1 -> derivative 0"
    const tDropCliff = onAt(b, 2722, 68); // "Drop sharp[2722] vertical cliff at y = 8"
    const tFlatten = onAt(b, 2862, 110); // "flatten[2862] illegal coral tail down onto axis"
    const tPiecewise = onAt(b, 3234, 88); // "never[3234] write PDF without support range" (finishes 3322 <= 3462)

    // Top Hero Header
    safeText(g, "Tsitsiklis's Classroom Trap  ·  The Cutoff at 8", 960, 74, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // LEFT MAIN STAGE (x0=175..1235, y0=735..195): Exact yRange [0, 0.52] so 1/24 cliff is 43px tall!
    const ax = createAxes2D({
      x0: 175,
      x1: 1235,
      y0: 735,
      y1: 195,
      xRange: [0, 14.5],
      yRange: [0, 0.52],
    });

    drawAxes2D(g, ax, {a: intro * 0.94, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x1 + 30, ax.y0, 26, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, ax.x0, ax.y1 - 30, 25, 'formula', {a: intro * 0.95});

    const sx0 = ax.px(0);
    const sx8 = ax.px(8);
    const sx14 = ax.px(14.1);
    const syCliff = ax.py(1 / 24); // ~691.7 (43.3px cleanly above axis 735!)

    // Clean x-ticks 0, 1, 8, 12
    g.tex(`0`, sx0 - 20, ax.y0 + 26, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    for (const yv of [1, 8, 12]) {
      const sx = ax.px(yv);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], yv === 8 ? P.gold : P.gloss, yv === 8 ? 2.4 : 1.8, intro * 0.9);
      g.tex(String(yv), sx, ax.y0 + 30, 23, 'formula', {color: yv === 8 ? P.gold : P.gloss, a: intro * 0.94});
    }
    // Vertical reference ticks 1/24 (appears on cliff) and 1/6
    g.line([ax.x0 - 6, ax.py(1 / 6), ax.x0 + 5, ax.py(1 / 6)], P.gloss, 1.8, intro * 0.85);
    g.tex(`\\tfrac{1}{6}`, ax.x0 - 30, ax.py(1 / 6), 22, 'formula', {color: P.gloss, a: intro * 0.9});

    // Subtle shaded valid region (0, 8]
    const yTop = spikeTopY(0.52);
    if (tSketch > 0.008) {
      const xValidEnd = Math.min(8.0, mix(yTop + 0.05, 14.1, ease(tSketch)));
      if (xValidEnd > yTop + 0.05) {
        drawShadedUnderSpike(g, ax, cubicPdfRaw, yTop, xValidEnd, P.gold, {
          fillAlpha: 0.22 * tSketch,
          a: tSketch,
          includeZeroSliver: true,
        });
      }
      // Valid gold curve across (yTop, 8.0]
      const validFrac = clamp((mix(yTop, 14.1, ease(tSketch)) - yTop) / (8.0 - yTop));
      drawSpikeCurve(g, ax, yTop, 8.0, {
        color: P.gold,
        st: 4.4,
        a: tSketch,
        t: validFrac,
        glow: 12,
        steps: 100,
      });

      // Illegal tail y in [8.0, 14.1]: draws gold (with matching gold shade!) -> crossfades coral -> flattens to 0!
      const tailFrac = clamp((mix(yTop, 14.1, ease(tSketch)) - 8.0) / (14.1 - 8.0));
      if (tailFrac > 0.01) {
        const tailMax = mix(8.0, 14.1, tailFrac);
        const flatScale = 1 - ease(tFlatten);
        const liveTailFn = (y: number) => cubicPdfRaw(y) * flatScale;

        // Dual-layer color crossfade gold -> coral on BOTH shade and curve of the illegal tail
        const [aTailGold, aTailCoral] = crossfade(tCallout8);
        if (flatScale > 0.01) {
          if (aTailGold > 0.01) {
            drawShadedUnderSpike(g, ax, liveTailFn, 8.0, tailMax, P.gold, {
              fillAlpha: 0.22 * aTailGold * flatScale,
              a: tSketch * aTailGold * flatScale,
              steps: 42,
            });
          }
          if (aTailCoral > 0.01) {
            drawShadedUnderSpike(g, ax, liveTailFn, 8.0, tailMax, P.coral, {
              fillAlpha: 0.24 * aTailCoral * flatScale,
              a: aTailCoral * flatScale,
              steps: 42,
            });
          }
        }
        if (aTailGold > 0.01) {
          drawCurve2D(g, ax, liveTailFn, {
            xMin: 8.0,
            xMax: tailMax,
            color: P.gold,
            st: 4.0,
            a: aTailGold,
            glow: 10,
            steps: 52,
          });
        }
        if (aTailCoral > 0.01) {
          drawCurve2D(g, ax, liveTailFn, {
            xMin: 8.0,
            xMax: tailMax,
            color: P.coral,
            st: 4.2,
            a: aTailCoral,
            glow: 10,
            steps: 52,
          });
        }

        // Rightward continuation arrow (fades out cleanly as tail flattens to 0, smooth dual-layer color crossfade!)
        const aEndArr = clamp((tailFrac - 0.85) / 0.15) * (1 - ease(tFlatten));
        if (aEndArr > 0.01) {
          const endY = ax.py(liveTailFn(14.1));
          if (aTailGold > 0.01) {
            g.line([sx14 - 8, endY, sx14 + 22, endY], P.gold, 3.2, aEndArr * aTailGold, true, false, false, 8);
          }
          if (aTailCoral > 0.01) {
            g.line([sx14 - 8, endY, sx14 + 22, endY], P.coral, 3.2, aEndArr * aTailCoral, true, false, false, 8);
          }
        }
      }
    }

    // Classroom Challenge Beacon over y > 8 (SEG 02..07, zero box tint, dissolves cleanly BEFORE tCdfConst!)
    if (tChallenge > 0.008) {
      safeText(g, 'Spot the Drawing Flaw', ax.px(11.1), 475, 25, 'anchor', {
        color: P.coral,
        a: tChallenge,
        weight: 700,
      });
      drawRing(g, ax.px(11.1), 548, 24, P.coral, {st: 2.8, a: tChallenge, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{?}`, ax.px(11.1), 548, 32, 'formula', {a: tChallenge, glow: 10});
    }

    // Constant CDF -> Zero Derivative Insight cleanly above y > 8 (SEG 08..10)
    if (tCdfConst > 0.008) {
      g.tex(
        `y > 8 : \\;\\; \\textcolor{${P.green}}{F_Y(y) = 1} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{f_Y(y) = 0}`,
        ax.px(11.15),
        420,
        26,
        'formula',
        {color: P.white, a: clamp(tCdfConst * 1.4), write: tCdfConst, glow: 8},
      );
    }

    // Sharp White Vertical Cutoff Wall Dropping at y = 8! (SEG 09)
    if (tDropCliff > 0.008) {
      const wallBot = mix(ax.y1 + 20, ax.y0, ease(tDropCliff));
      g.line([sx8, ax.y1 + 20, sx8, wallBot], P.white, 2.6, tDropCliff * 0.72, false, false, true, 8);
      // Solid bright vertical cliff drop segment from (8, 1/24) down to (8, 0)
      g.line([sx8, syCliff, sx8, ax.y0], P.white, 3.6, tDropCliff, false, true, false, 10);
      drawGlowDot(g, sx8, syCliff, 6.5, P.gold, {a: tDropCliff, glow: 14, main: true});
      drawRing(g, sx8, ax.y0, 7.0, P.coral, {st: 2.6, a: tDropCliff, glow: 8});

      // Exact cliff height readout f_Y(8) = 1/24
      g.tex(`\\textcolor{${P.gold}}{f_Y(8) = \\tfrac{1}{24}}`, sx8 + 106, syCliff - 72, 24, 'formula', {
        a: tDropCliff,
        glow: 8,
      });
      drawCalloutArc(g, [sx8 + 64, syCliff - 48], [sx8 + 9, syCliff - 6], {
        bend: 0.22,
        color: P.gold,
        st: 2.0,
        a: tDropCliff * 0.9,
        t: tDropCliff,
        arrow: true,
        glow: 6,
      });
    }

    // Flattened zero ray callout along y > 8
    if (tFlatten > 0.65) {
      const aZero = ease((tFlatten - 0.65) / 0.35);
      g.tex(`\\textcolor{${P.coral}}{f_Y(y) = 0}`, ax.px(11.6), ax.y0 - 38, 25, 'formula', {
        a: aZero,
        glow: 8,
      });
    }

    // Center divider
    g.line([1290, 150, 1290, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT COLUMN (x in [1335, 1855], center rCx = 1595): Domain Trace & Piecewise Answer
    const rCx = 1595;

    if (tTraceBack > 0.008) {
      safeText(g, 'Step 1 Domain Trace', rCx, 188, 24, 'anchor', {
        color: P.lightCyan,
        a: tTraceBack,
        weight: 700,
      });
    }
    if (tBoundX > 0.008) {
      g.tex(`0 \\le \\textcolor{${P.cyan}}{y^{1/3}} \\le 2`, rCx, 266, 34, 'formula', {
        color: P.white,
        a: clamp(tBoundX * 1.4),
        write: tBoundX,
        glow: 8,
      });
      // Mini cyan support bar [0, 2]
      g.line([1455, 326, 1735, 326], P.cyan, 4.0, tBoundX * 0.85, false, false, false, 8);
      drawGlowDot(g, 1455, 326, 5.5, P.cyan, {a: tBoundX});
      drawGlowDot(g, 1735, 326, 5.5, P.cyan, {a: tBoundX});
    }
    if (tBoundY > 0.008) {
      g.tex(`\\Longleftrightarrow \\;\\; 0 \\le \\textcolor{${P.gold}}{y} \\le \\textcolor{${P.gold}}{8}`, rCx, 408, 34, 'formula', {
        color: P.white,
        a: clamp(tBoundY * 1.4),
        write: tBoundY,
        glow: 10,
      });
      // Graceful curved callout arc connecting y <= 8 directly to the y = 8 cliff wall!
      drawCalloutArc(g, [1405, 408], [sx8 + 14, 240], {
        bend: 0.24,
        color: P.gold,
        st: 2.2,
        a: tBoundY * 0.85,
        t: ease(tBoundY),
        arrow: true,
        glow: 8,
      });
    }

    // Complete Piecewise Density Lock (SEG 10)
    if (tPiecewise > 0.008) {
      drawPolyStrip(g, 1338, 524, 1852, 742, {
        fill: P.gold,
        fillAlpha: 0.10 * tPiecewise,
        a: tPiecewise,
      });
      drawVelvetRule(g, 1338, 1852, 522, P.gold, {a: tPiecewise * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1338, 1852, 744, P.gold, {a: tPiecewise * 0.88, glow: 8});

      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\begin{cases} \\dfrac{1}{6\\,y^{2/3}}, & 0 < y \\le 8 \\\\[10pt] \\textcolor{${P.coral}}{0}, & \\text{otherwise} \\end{cases}`,
        rCx,
        634,
        32,
        'formula',
        {color: P.white, a: clamp(tPiecewise * 1.4), write: tPiecewise, glow: 12},
      );
      safeText(g, 'Always State Exact Support', rCx, 794, 22, 'anchor', {
        color: P.gold,
        a: tPiecewise,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s31: Verifying Exact Unit Area Under an Infinite Spike + 50/50 Bead Split
  // frames=4006, speechFrames=3967, maxAnimFinish<=3952
  // --------------------------------------------------------------------------
  s31_cubic_area_verification: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 353, 105); // "f_Y(y) = 1/(6 y^(2/3)) on (0, 8] and 0 outside"
    const tBlowup = onAt(b, 1054, 72); // "valid PDF can exceed[1085] one ... blow up to infinity"
    const tDemand = onAt(b, 1502, 64); // "exact[1502] total area equal to one"
    const tIntStart = onAt(b, 1736, 72); // "improper[1736] integral from zero to eight"
    const tAnti = onAt(b, 2186, 76); // "antiderivative is our CDF[2186] (1/2) y^(1/3)"
    const tSweepArea = onAt(b, 2407, 170); // "Plugging in eight[2407] ... locking area at exact unity"
    const tEval1 = onAt(b, 2453, 86); // "(1/2)(2) - 0 = 1"
    const tDivGhost = onAt(b, 2951, 56) * offAt(b, 3235, 44); // "without cutoff[2964] ... diverge to infinity"
    const tSplit50 = onAt(b, 3302, 86); // "Integrating[3280] from zero[3314] to one gives exact one half"
    const tHarmony = onAt(b, 3725, 72); // "Calculus, boundary discipline, geometry in harmony" (finishes 3797 <= 3952)

    // Top Hero Header
    safeText(g, 'Sanity Check  ·  Unit Area Under an Infinite Spike', 960, 74, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // LEFT MAIN PLOT (x0=175..1095, y0=720..190, xRange=[0, 9.4], yRange=[0, 0.72])
    const ax = createAxes2D({
      x0: 175,
      x1: 1095,
      y0: 720,
      y1: 190,
      xRange: [0, 9.4],
      yRange: [0, 0.72],
    });

    drawAxes2D(g, ax, {a: intro * 0.94, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x1 + 28, ax.y0, 26, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, ax.x0, ax.y1 - 30, 24, 'formula', {a: intro * 0.95});

    const sx0 = ax.px(0);
    const sx1 = ax.px(1);
    const sx8 = ax.px(8);
    const syCliff = ax.py(1 / 24);
    const yTop = spikeTopY(0.72);

    // Clean x-ticks 0, 1, 8
    g.tex(`0`, sx0 - 20, ax.y0 + 26, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    for (const yv of [1, 8]) {
      const sx = ax.px(yv);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], yv === 8 ? P.gold : P.gloss, 2.0, intro * 0.9);
      g.tex(String(yv), sx, ax.y0 + 28, 22, 'formula', {color: yv === 8 ? P.gold : P.gloss, a: intro * 0.94});
    }
    // Reference y-ticks 1/6 and 1/2
    for (const [fv, lbl] of [
      [1 / 6, `\\tfrac{1}{6}`],
      [0.5, `\\tfrac{1}{2}`],
    ] as const) {
      const sy = ax.py(fv);
      g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], P.gloss, 1.8, intro * 0.85);
      g.tex(lbl, ax.x0 - 28, sy, 21, 'formula', {color: P.gloss, a: intro * 0.9});
    }

    // Sweeping Shaded Area: Emerald full unit area -> Dual-layer crossfade into 50/50 Gold [0,1] + Cyan [1,8]!
    if (tSweepArea > 0.008) {
      const [aFullEm, aSplit] = crossfade(tSplit50);
      const ySweepEnd = mix(yTop + 0.02, 8.0, ease(tSweepArea));

      if (aFullEm > 0.01) {
        drawShadedUnderSpike(g, ax, cubicPdfPiecewise, yTop, ySweepEnd, P.green, {
          fillAlpha: 0.30 * aFullEm,
          a: tSweepArea * aFullEm,
          includeZeroSliver: true,
        });
        const cumArea = tSweepArea >= 0.995 ? 1.0 : cubicCdf(ySweepEnd);
        g.tex(
          `\\text{Area} = \\textcolor{${P.gold}}{${cumArea.toFixed(3)}}`,
          ax.px(3.6),
          ax.py(0.32),
          32,
          'formula',
          {color: P.white, a: clamp(tSweepArea * 2.0) * aFullEm, glow: 10},
        );
      }

      if (aSplit > 0.01) {
        // [0, 1] bright gold (exact Area = 0.50)
        drawShadedUnderSpike(g, ax, cubicPdfPiecewise, yTop, 1.0, P.gold, {
          fillAlpha: 0.36 * aSplit,
          a: aSplit,
          includeZeroSliver: true,
        });
        // [1, 8] cool cyan (exact Area = 0.50)
        drawShadedUnderSpike(g, ax, cubicPdfPiecewise, 1.0, 8.0, P.cyan, {
          fillAlpha: 0.28 * aSplit,
          a: aSplit,
        });

        // Crisp vertical split wall at y = 1
        g.line([sx1, ax.y0, sx1, ax.py(1 / 6)], P.white, 3.0, aSplit, false, true, false, 8);
        drawGlowDot(g, sx1, ax.py(1 / 6), 5.5, P.white, {a: aSplit, glow: 10});

        // Clean region readouts & bottom braces
        g.tex(`\\textcolor{${P.gold}}{\\text{Area} = 0.50}`, ax.px(1.75), ax.py(0.38), 26, 'formula', {
          a: aSplit,
          glow: 8,
        });
        drawCalloutArc(g, [ax.px(1.2), ax.py(0.34)], [ax.px(0.42), ax.py(0.24)], {
          bend: 0.2,
          color: P.gold,
          st: 2.0,
          a: aSplit * 0.9,
          t: aSplit,
          arrow: true,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.cyan}}{\\text{Area} = 0.50}`, ax.px(4.4), ax.py(0.22), 26, 'formula', {
          a: aSplit,
          glow: 8,
        });
        drawCalloutArc(g, [ax.px(4.3), ax.py(0.18)], [ax.px(4.1), ax.py(0.06)], {
          bend: -0.15,
          color: P.cyan,
          st: 2.0,
          a: aSplit * 0.9,
          t: aSplit,
          arrow: true,
          glow: 6,
        });

        drawBrace(g, sx0 + 2, sx1 - 2, ax.y0 + 44, {
          dir: 'down',
          depth: 13,
          color: P.gold,
          st: 2.2,
          a: aSplit,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{50\\%}`, (sx0 + sx1) * 0.5, ax.y0 + 82, 22, 'formula', {a: aSplit, glow: 6});

        drawBrace(g, sx1 + 4, sx8 - 2, ax.y0 + 44, {
          dir: 'down',
          depth: 13,
          color: P.cyan,
          st: 2.2,
          a: aSplit,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.cyan}}{50\\%}`, (sx1 + sx8) * 0.5, ax.y0 + 82, 22, 'formula', {a: aSplit, glow: 6});
      }
    }

    // Crisp Piecewise Golden Curve f_Y(y) on (0, 8] + cliff at 8 + zero outside
    if (tCurve > 0.008) {
      drawSpikeCurve(g, ax, yTop, 8.0, {
        color: P.gold,
        st: 4.4,
        a: tCurve,
        t: ease(tCurve),
        glow: 12,
        steps: 105,
      });
      // Vertical cliff at y = 8 & zero floor for y > 8
      if (tCurve > 0.85) {
        const aEnd = ease((tCurve - 0.85) / 0.15);
        g.line([sx8, syCliff, sx8, ax.y0], P.white, 3.0, aEnd, false, true, false, 8);
        drawGlowDot(g, sx8, syCliff, 6.0, P.gold, {a: aEnd, glow: 12});
        drawRing(g, sx8, ax.y0, 6.5, P.coral, {st: 2.2, a: aEnd});
        g.line([sx8 + 6, ax.y0, ax.px(9.2), ax.y0], P.coral, 3.6, aEnd * 0.9);
      }
    }

    // Vertical asymptote beacon (valid density can blow up to +inf!)
    if (tBlowup > 0.008) {
      const axX = sx0 + 18;
      g.line([axX, ax.py(0.44), axX, ax.y1 - 6], P.gold, 3.4, tBlowup, true, true, false, 14);
      g.tex(`\\textcolor{${P.gold}}{+\\infty}`, axX + 52, ax.y1 + 2, 28, 'formula', {a: tBlowup, glow: 12});
      g.tex(`\\text{Height} \\to +\\infty \\;\\;(\\text{Valid!})`, ax.px(3.6), ax.py(0.61), 24, 'formula', {
        color: P.gold,
        a: tBlowup * 0.94,
        glow: 8,
      });
    }

    // Brief coral divergence ghost if cutoff at 8 were omitted (SEG 08, fades out before 50/50 split!)
    if (tDivGhost > 0.008) {
      drawCurve2D(g, ax, cubicPdfRaw, {
        xMin: 8.0,
        xMax: 9.3,
        color: P.coral,
        st: 3.4,
        a: tDivGhost * 0.92,
        dashed: true,
        glow: 10,
        steps: 24,
      });
      g.tex(`\\int_{0}^{\\infty} \\frac{dy}{6\\,y^{2/3}} = +\\infty`, ax.px(6.7), ax.py(0.36), 25, 'formula', {
        color: P.coral,
        a: tDivGhost,
        glow: 8,
      });
      safeText(g, 'Diverges without cutoff!', ax.px(6.7), ax.py(0.26), 21, 'anchor', {
        color: P.coral,
        a: tDivGhost,
        weight: 700,
      });
    }

    // Center divider
    g.line([1145, 150, 1145, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT CALCULUS VERIFICATION COLUMN (x in [1185, 1855], center rCx = 1525)
    const rCx = 1525;

    if (tCurve > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{f_Y(y)} = \\frac{1}{6\\,y^{2/3}} \\quad (0 < y \\le 8)`, rCx, 194, 29, 'formula', {
        color: P.white,
        a: clamp(tCurve * 1.4),
        write: tCurve,
        glow: 8,
      });
    }

    if (tDemand > 0.008) {
      drawVelvetRule(g, 1215, 1835, 240, P.axis, {a: tDemand * 0.4, glow: 0});
      g.tex(
        `\\text{Requirement: }\\; \\int_{-\\infty}^{\\infty} f_Y(y)\\,dy = \\textcolor{${P.green}}{1}`,
        rCx,
        290,
        27,
        'formula',
        {color: P.white, a: clamp(tDemand * 1.4), write: tDemand, glow: 8},
      );
    }

    if (tIntStart > 0.008) {
      g.tex(`\\int_{0}^{8} \\frac{1}{6}\\,y^{-2/3}\\,dy`, rCx, 382, 34, 'formula', {
        color: P.white,
        a: clamp(tIntStart * 1.4),
        write: tIntStart,
        glow: 8,
      });
    }

    if (tAnti > 0.008) {
      g.tex(`= \\left[\\,\\textcolor{${P.green}}{\\frac{1}{2}\\,y^{1/3}}\\,\\right]_{0}^{8}`, rCx, 476, 34, 'formula', {
        color: P.white,
        a: clamp(tAnti * 1.4),
        write: tAnti,
        glow: 8,
      });
    }

    if (tEval1 > 0.008) {
      drawPolyStrip(g, 1215, 536, 1835, 622, {
        fill: P.green,
        fillAlpha: 0.11 * tEval1,
        a: tEval1,
      });
      drawVelvetRule(g, 1215, 1835, 534, P.green, {a: tEval1 * 0.85, double: true, glow: 8});
      drawVelvetRule(g, 1215, 1835, 624, P.green, {a: tEval1 * 0.85, glow: 8});
      drawCheckMark(g, 1272, 579, 17, P.green, {st: 3.0, a: tEval1, glow: 10});
      g.tex(`= \\frac{1}{2}(2) - 0 = \\textcolor{${P.gold}}{1}`, rCx + 24, 579, 36, 'formula', {
        color: P.white,
        a: clamp(tEval1 * 1.4),
        write: tEval1,
        glow: 12,
      });
    }

    if (tSplit50 > 0.008) {
      g.tex(
        `\\int_{0}^{1} f_Y(y)\\,dy = \\frac{1}{2}(1)^{1/3} = \\textcolor{${P.gold}}{\\frac{1}{2}}`,
        rCx,
        700,
        30,
        'formula',
        {color: P.white, a: clamp(tSplit50 * 1.4), write: tSplit50, glow: 10},
      );
    }

    if (tHarmony > 0.008) {
      safeText(g, 'Calculus  ·  Boundaries  ·  Geometry', rCx, 792, 23, 'anchor', {
        color: P.green,
        a: tHarmony,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s32: ARCHIVAL 300gsm COTTON-PAPER PLATE #2 (Section 4.1)
  // "Plate II · The Two-Step CDF Codex · § 4.1"
  // - Uses ONLY PAPER_INK as INK inside g.paper([110, 72, 1700, 782], intro, 604104)
  // - ZERO g.rect() boxes, ZERO CJK!
  // - ALL animations settle STRICTLY BEFORE Math.floor(0.65 * 3927) = 2552
  //   (final animation finishes at f = 2546!) -> 60-frame static-shimmer = 0!
  // --------------------------------------------------------------------------
  s32_two_step_cdf_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    const tLeftHdr = onAt(b, 448, 48); // "Across[448] the left column ... bridge" -> settles 496
    const tDiscrete = onAt(b, 811, 60); // "Discrete[811] variables sum p_X ..." -> settles 871
    const tContFail = onAt(b, 1198, 60); // "Continuous[1198] variables break ... zero equals zero" -> settles 1258
    const tStep1 = onAt(b, 1596, 62); // "Step[1596] One evaluates F_Y(y) = P(g(X) <= y)" -> settles 1658
    const tStep2 = onAt(b, 2028, 62); // "Step[2028] Two differentiates F_Y to obtain f_Y" -> settles 2090
    const tLotus = onAt(b, 2296, 54); // "remembering[2282] ... LOTUS[2322]" -> settles 2350
    const tRightHdr = onAt(b, 2450, 44); // Right column opens smoothly as SEG 07 arrives -> settles 2494
    const tRightEqs = onAt(b, 2472, 54); // Blueprint equations -> settles 2526
    const tRightSketch = onAt(b, 2492, 54); // Hand-inked waterfall & vermilion cliff -> settles 2546 (< 2552!)

    const px = 110;
    const py = 72;
    const pw = 1700;
    const ph = 782;
    g.paper([px, py, pw, ph], intro, 604104);

    // Header & double booktabs rule
    safeText(g, 'Plate II  ·  The Two-Step CDF Codex', px + 48, py + 46, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 10  ·  § 4.1', px + pw - 48, py + 46, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 76, INK.carbon, {a: intro * 0.9, double: true});

    // Center archival hand-inked vertical spine dividing the two monograph columns
    const divX = px + 845; // 955
    g.inkLine([divX, py + 94, divX, py + ph - 82], INK.faintRule, {
      st: 1.4,
      a: intro * 0.62,
      wobble: 0.25,
    });

    // ========================================================================
    // LEFT COLUMN (px + 48 .. divX - 30, center lCx = 538): Universal CDF Engine
    // ========================================================================
    const lX0 = px + 50; // 160
    const lW = 758;
    const lCx = lX0 + lW * 0.5; // 539

    if (tLeftHdr > 0.008) {
      safeText(g, 'I.  The Universal Two-Step CDF Method', lX0, py + 110, 21, 'gloss', {
        color: INK.sepia,
        a: tLeftHdr,
        align: 'left',
        weight: 700,
      });
    }

    // (A) Discrete Preimage Sum
    if (tDiscrete > 0.008) {
      g.watercolor([lX0, py + 136, lW, 98], INK.prussianWash, {a: tDiscrete * 0.16, t: tDiscrete, seed: 10411});
      safeText(g, 'Discrete Preimage Sum', lX0 + 14, py + 158, 20, 'gloss', {
        color: INK.prussian,
        a: tDiscrete,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{p_Y(y)} = \\sum_{\\{x \\,:\\, g(x) = y\\}} p_X(x)`,
        lCx + 28,
        py + 195,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tDiscrete * 1.4), write: tDiscrete, ink: 'fountain'},
      );
    }

    // (B) Continuous Pointwise Collapse (0 = 0)
    if (tContFail > 0.008) {
      g.watercolor([lX0, py + 248, lW, 72], INK.vermilionWash, {a: tContFail * 0.14, t: tContFail, seed: 10412});
      safeText(g, 'Continuous Point Collapse', lX0 + 14, py + 266, 20, 'gloss', {
        color: INK.vermilion,
        a: tContFail,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `P(Y = y) = \\textcolor{${INK.vermilion}}{0 = 0} = P(X = x) \\;\\Longrightarrow\\; \\text{Use CDF}`,
        lCx + 24,
        py + 300,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tContFail * 1.4), write: tContFail, ink: 'fountain'},
      );
    }

    // Step 1: Cumulative Distribution Function for all real y
    if (tStep1 > 0.008) {
      g.watercolor([lX0, py + 334, lW, 98], INK.emeraldWash, {a: tStep1 * 0.18, t: tStep1, seed: 10413});
      safeText(g, 'Step 1  ·  Compute CDF Everywhere', lX0 + 14, py + 354, 20, 'gloss', {
        color: INK.emerald,
        a: tStep1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{F_Y(y)} = P(Y \\le y) = P\\bigl(g(X) \\le y\\bigr) \\quad (\\forall\\, y \\in \\mathbb{R})`,
        lCx,
        py + 402,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tStep1 * 1.4), write: tStep1, ink: 'fountain'},
      );
    }

    // Step 2: Differentiate on Active Support
    if (tStep2 > 0.008) {
      g.watercolor([lX0, py + 450, lW, 96], INK.goldWash, {a: tStep2 * 0.22, t: tStep2, seed: 10414});
      safeText(g, 'Step 2  ·  Differentiate & Lock Support', lX0 + 14, py + 470, 20, 'gloss', {
        color: INK.ochre,
        a: tStep2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.ochre}}{f_Y(y)} = \\frac{d}{dy}\\,\\textcolor{${INK.emerald}}{F_Y(y)} \\quad \\text{(0 outside support)}`,
        lCx,
        py + 516,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tStep2 * 1.4), write: tStep2, ink: 'fountain'},
      );
    }

    // LOTUS Shortcut Caveat
    if (tLotus > 0.008) {
      g.booktabsRule(lX0, lX0 + lW, py + 566, INK.faintRule, {a: tLotus * 0.72, double: false});
      g.watercolor([lX0, py + 584, lW, 100], INK.irisWash, {a: tLotus * 0.13, t: tLotus, seed: 10415});
      safeText(g, 'Mean-Only Shortcut (LOTUS)', lX0 + 14, py + 604, 20, 'gloss', {
        color: INK.iris,
        a: tLotus,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.iris}}{\\mathbb{E}[g(X)]} = \\int_{-\\infty}^{\\infty} g(x)\\,f_X(x)\\,dx`,
        lCx,
        py + 654,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tLotus * 1.4), write: tLotus, ink: 'fountain'},
      );
    }

    // ========================================================================
    // RIGHT COLUMN (divX + 34 .. px + pw - 48, center rCx = 1376): Y = X^3 Blueprint
    // ========================================================================
    const rX0 = divX + 34; // 989
    const rW = px + pw - 48 - rX0; // 773
    const rCx = rX0 + rW * 0.5; // 1375.5

    if (tRightHdr > 0.008) {
      g.tex(
        `\\text{II. Blueprint: }\\; \\textcolor{${INK.prussian}}{Y = X^3}, \\quad X \\sim \\mathrm{Unif}[0, 2]`,
        rX0,
        py + 110,
        22,
        'formula',
        {color: INK.sepia, a: tRightHdr, align: 'left', ink: 'fountain'},
      );
    }

    if (tRightEqs > 0.008) {
      // Blueprint Line 1: Cube-Root Translation & CDF
      g.watercolor([rX0, py + 138, rW, 74], INK.prussianWash, {a: tRightEqs * 0.15, t: tRightEqs, seed: 10416});
      g.tex(
        `0 \\le y \\le 8 : \\;\\; \\textcolor{${INK.emerald}}{F_Y(y)} = P(X \\le y^{1/3}) = \\frac{1}{2}\\,y^{1/3}`,
        rCx,
        py + 175,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tRightEqs * 1.4), write: tRightEqs, ink: 'fountain'},
      );

      // Blueprint Line 2: Piecewise Waterfall PDF with Cutoff
      g.watercolor([rX0, py + 224, rW, 80], INK.goldWash, {a: tRightEqs * 0.2, t: tRightEqs, seed: 10417});
      g.tex(
        `\\textcolor{${INK.ochre}}{f_Y(y)} = \\frac{1}{6\\,y^{2/3}} \\;\\;(0 < y \\le 8), \\quad \\textcolor{${INK.vermilion}}{0 \\;\\text{otherwise}}`,
        rCx,
        py + 264,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tRightEqs * 1.4), write: tRightEqs, ink: 'fountain'},
      );

      // Blueprint Line 3: Exact Unit Area & 50/50 Bead Split
      g.tex(
        `\\int_{0}^{8} f_Y(y)\\,dy = \\textcolor{${INK.emerald}}{1}, \\qquad \\int_{0}^{1} f_Y(y)\\,dy = \\textcolor{${INK.prussian}}{\\frac{1}{2}}`,
        rCx,
        py + 338,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tRightEqs * 1.4), write: tRightEqs, ink: 'fountain'},
      );
    }

    // Hand-Inked Archival Waterfall Plot with Prussian/Emerald Area Split & Vermilion Cliff at y = 8
    if (tRightSketch > 0.008) {
      const skAx = createAxes2D({
        x0: rX0 + 56,
        x1: rX0 + rW - 36,
        y0: py + 644,
        y1: py + 414,
        xRange: [0, 11.2],
        yRange: [0, 0.54],
      });

      const yTopSk = spikeTopY(0.54);
      const sx1 = skAx.px(1);
      const sx8 = skAx.px(8);
      const syCliff = skAx.py(1 / 24);

      // Archival watercolor-tinted area split: [0, 1] Prussian (50%) & [1, 8] Emerald (50%)
      drawShadedUnderSpike(g, skAx, cubicPdfPiecewise, yTopSk, 1.0, INK.prussianWash, {
        fillAlpha: 0.34,
        a: tRightSketch,
        steps: 36,
        yTopClamp: skAx.y1,
        includeZeroSliver: true,
      });
      drawShadedUnderSpike(g, skAx, cubicPdfPiecewise, 1.0, 8.0, INK.emeraldWash, {
        fillAlpha: 0.24,
        a: tRightSketch,
        steps: 44,
        yTopClamp: skAx.y1,
      });

      // Hand-inked coordinate axes with calligraphic arrows
      g.inkLine([skAx.px(0), skAx.py(0), skAx.x1 + 14, skAx.py(0)], INK.carbon, {
        st: 2.0,
        a: tRightSketch * 0.92,
        t: tRightSketch,
        arrow: true,
        wobble: 0.28,
      });
      g.inkLine([skAx.px(0), skAx.py(0), skAx.px(0), skAx.y1 - 12], INK.carbon, {
        st: 2.0,
        a: tRightSketch * 0.92,
        t: tRightSketch,
        arrow: true,
        wobble: 0.28,
      });

      // Hand-inked waterfall curve 1/(6 y^(2/3)) across (yTopSk, 8.0]
      const segs = 42;
      const ratio = 8.0 / yTopSk;
      for (let i = 0; i < segs; i++) {
        const yA = yTopSk * Math.pow(ratio, i / segs);
        const yB = yTopSk * Math.pow(ratio, (i + 1) / segs);
        g.inkLine(
          [
            skAx.px(yA),
            Math.max(skAx.y1, skAx.py(cubicPdfRaw(yA))),
            skAx.px(yB),
            Math.max(skAx.y1, skAx.py(cubicPdfRaw(yB))),
          ],
          INK.ochre,
          {st: 2.8, a: tRightSketch * 0.96, wobble: 0.14, wetTip: false},
        );
      }

      // Vertical split hairline at y = 1
      g.inkLine([sx1, skAx.py(0), sx1, skAx.py(1 / 6)], INK.prussian, {
        st: 1.8,
        a: tRightSketch * 0.85,
        dashed: true,
        wobble: 0.18,
      });

      // Vermilion Cutoff Cliff at y = 8 & Flat 0 Ray Past 8!
      g.inkLine([sx8, syCliff, sx8, skAx.py(0)], INK.vermilion, {
        st: 3.0,
        a: tRightSketch,
        wobble: 0.16,
      });
      g.inkLine([sx8, skAx.py(0), skAx.px(11.0), skAx.py(0)], INK.vermilion, {
        st: 3.0,
        a: tRightSketch * 0.92,
        wobble: 0.18,
      });
      g.dot(sx8, syCliff, 4.8, INK.ochre, tRightSketch);
      drawRing(g, sx8, skAx.py(0), 5.5, INK.vermilion, {st: 2.0, a: tRightSketch, glow: 0});

      // Archival Fountain-Ink Labels (cleanly separated!)
      g.tex(`+\\infty`, skAx.px(0) + 40, skAx.y1 + 6, 22, 'formula', {color: INK.ochre, a: tRightSketch, ink: 'fountain'});
      g.tex(`50\\%`, skAx.px(1.68), skAx.py(0.32), 20, 'formula', {color: INK.prussian, a: tRightSketch, ink: 'fountain'});
      g.inkBezier(
        [skAx.px(1.26), skAx.py(0.28)],
        [skAx.px(0.92), skAx.py(0.24)],
        [skAx.px(0.72), skAx.py(0.19)],
        [skAx.px(0.50), skAx.py(0.14)],
        INK.prussian,
        {st: 1.5, a: tRightSketch * 0.85, arrow: true, wobble: 0.25},
      );
      g.tex(`50\\%`, skAx.px(4.35), skAx.py(0.22), 20, 'formula', {color: INK.emerald, a: tRightSketch, ink: 'fountain'});
      g.inkBezier(
        [skAx.px(4.35), skAx.py(0.17)],
        [skAx.px(4.35), skAx.py(0.13)],
        [skAx.px(4.25), skAx.py(0.09)],
        [skAx.px(4.15), skAx.py(0.05)],
        INK.emerald,
        {st: 1.5, a: tRightSketch * 0.85, arrow: true, wobble: 0.22},
      );
      g.tex(`\\text{Cliff } \\tfrac{1}{24} \\to 0`, skAx.px(9.1), skAx.py(0.24), 20, 'formula', {
        color: INK.vermilion,
        a: tRightSketch,
        ink: 'fountain',
      });
      g.inkBezier(
        [skAx.px(8.75), skAx.py(0.19)],
        [skAx.px(8.45), skAx.py(0.14)],
        [skAx.px(8.25), skAx.py(0.10)],
        [sx8 + 6, syCliff - 4],
        INK.vermilion,
        {st: 1.5, a: tRightSketch * 0.88, arrow: true, wobble: 0.22},
      );

      // Axis ticks 0, 1, 8 and y label
      g.tex(`0`, skAx.px(0) - 16, skAx.py(0) + 24, 20, 'formula', {color: INK.carbon, a: tRightSketch, ink: 'fountain'});
      g.tex(`1`, sx1, skAx.py(0) + 24, 20, 'formula', {color: INK.prussian, a: tRightSketch, ink: 'fountain'});
      g.tex(`8`, sx8, skAx.py(0) + 24, 20, 'formula', {color: INK.vermilion, a: tRightSketch, ink: 'fountain'});
      g.tex(`y`, skAx.x1 + 26, skAx.py(0), 21, 'formula', {color: INK.carbon, a: tRightSketch, ink: 'fountain'});
    }

    // Bottom Double Booktabs Rule & Archival Textbook Citation (y <= 828!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 64, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.1', px + pw - 48, py + ph - 30, 20, 'source', {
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
