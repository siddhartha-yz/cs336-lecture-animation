import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurface3D,
  makeCam3D,
  mix,
  onAt,
  offAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Pure-Geometry Shared Primitives (ZERO g.rect() boxes!)
// ============================================================================

/** Crisp single/double typographic rule for dark velvet #000000 stages (g.booktabsRule uses multiply for cotton paper). */
function drawVelvetRule(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, double = false, glow = 6}: {a?: number; double?: boolean; glow?: number} = {},
): void {
  if (a <= 0.01) return;
  g.line([x0, y, x1, y], color, double ? 1.8 : 1.4, a, false, false, false, glow);
  if (double) {
    g.line([x0, y + 4.5, x1, y + 4.5], color, 0.95, a * 0.72, false, false, false, glow * 0.5);
  }
}

/** Axis-aligned quad drawn via g.poly (strictly zero g.rect() flowchart boxes). */
function drawPolyStrip(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    line,
    fillAlpha = 0.16,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, line, fillAlpha, st, a, glow, main},
  );
}

/** Smooth filled region beneath a 2D curve over [xStart, xEnd] via g.poly. */
function drawShadedUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {
    fillAlpha = 0.26,
    a = 1,
    steps = 64,
    lineColor,
    lineWidth = 1.2,
    yTopClamp = ax.y1,
  }: {
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    lineWidth?: number;
    yTopClamp?: number;
  } = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const val = fn(xv);
    const sy = Math.max(yTopClamp, Math.min(ax.y0, ax.py(Math.max(0, Number.isFinite(val) ? val : 0))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? lineWidth : 0, main: false});
}

function circlePoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segs = 48,
  a0 = 0,
  a1 = Math.PI * 2,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Glowing triangular center-of-gravity fulcrum (pure g.poly). */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  halfW: number,
  height: number,
  color: string,
  a: number,
  glow = 10,
): void {
  if (a <= 0.01) return;
  const pts: Point[] = [
    [cx, tipY],
    [cx - halfW, tipY + height],
    [cx + halfW, tipY + height],
  ];
  g.poly(pts, {fill: color, line: color, fillAlpha: 0.34, st: 2.2, a, glow, main: true});
}

/** Tapered luminous physical wooden/metallic stick rod drawn via g.poly + fiber lines (zero g.rect()). */
function drawStickRod(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  halfH: number,
  color: string,
  a: number,
  {glow = 10, fillAlpha = 0.28, showGrain = true}: {glow?: number; fillAlpha?: number; showGrain?: boolean} = {},
): void {
  if (a <= 0.01 || x1 <= x0 + 4) return;
  const bevel = Math.min(6, (x1 - x0) * 0.04);
  const pts: Point[] = [
    [x0 + bevel, cy - halfH],
    [x1 - bevel, cy - halfH],
    [x1, cy],
    [x1 - bevel, cy + halfH],
    [x0 + bevel, cy + halfH],
    [x0, cy],
  ];
  g.poly(pts, {fill: color, line: color, fillAlpha, st: 2.4, a, glow, main: true});
  if (showGrain && x1 - x0 > 32) {
    g.line([x0 + 14, cy - halfH * 0.35, x1 - 14, cy - halfH * 0.35], P.white, 1.0, a * 0.32);
    g.line([x0 + 22, cy + halfH * 0.32, x1 - 22, cy + halfH * 0.32], color, 1.0, a * 0.38);
  }
}

/** Crisp glowing vector checkmark drawn via g.path. */
function drawCheckmark(g: Stage, cx: number, cy: number, r: number, color: string, a: number, glow = 10): void {
  if (a <= 0.01) return;
  g.path(
    [
      [cx - r * 0.82, cy + r * 0.04],
      [cx - r * 0.22, cy + r * 0.62],
      [cx + r * 0.92, cy - r * 0.66],
    ],
    color,
    3.6,
    a,
    true,
    false,
    glow,
  );
}

/** Diagonal hatch strokes cleanly clipped inside upper zero-density triangle 0 <= x < y <= 1. */
function drawUpperTriangleHatch(g: Stage, ax: Axes2D, color: string, a: number, count = 8): void {
  if (a <= 0.01) return;
  for (let i = 1; i <= count; i++) {
    const c = i / (count + 1); // lines y - x = c inside [0,1]^2 -> from (0, c) to (1-c, 1)
    g.line([ax.px(0), ax.py(c), ax.px(1 - c), ax.py(1)], color, 1.2, a * 0.36, false, false, true);
  }
}

/** Safe weighted logarithmic integrand y * ln(1/y) with exact 0 limit at y = 0 and y = 1. */
function weightedLogPdf(y: number): number {
  if (y <= 1e-6 || y >= 1) return 0;
  return y * Math.log(1 / y);
}

/** Safe logarithmic density ln(1/y) clamped away from y = 0 singularity. */
function logMarginalPdf(y: number): number {
  if (y <= 1e-4) return 9.2;
  if (y >= 1) return 0;
  return Math.log(1 / y);
}

// ============================================================================
// ACT 6 SCENES — MARGINAL f_Y, LOG SINGULARITY, PLATE III, E[Y]=l/4 & FINALE
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Finding Marginal f_Y(y) — Respect the Triangular Support!
  // Left: Exact square [0, l]^2 with violet lower triangle (0 <= y <= x <= l)
  //       and coral forbidden upper zone (x < y, f = 0); horizontal slice at y
  //       sweeps glowing emerald fiber strictly across [y, l] with drawBrace.
  // Right: General marginal rule -> Tsitsiklis's blind-limit warning (crossed
  //        out) -> exact locked integral f_Y(y) = int_y^l (1/(lx)) dx.
  // --------------------------------------------------------------------------
  s41_marginal_y_limits: (g, b) => {
    const intro = b.intro(0.5);
    const tSeekY = onAt(b, 385, 54); // "marginal[385] density[409] f_Y(y)[466..509]"
    const tRule = onAt(b, 751, 56); // "marginalization[751] rule[790]"
    const tGenInt = onAt(b, 1070, 72); // "integrate[1070] out x[1196] from -inf[1248] to +inf[1327]"
    const tCompat = onAt(b, 1469, 72); // "length[1469] y[1484] ... different first breaks x[1666]"
    const tWarn = onAt(b, 1969, 52); // "famous[1980] exam[2010] warning[2041]"
    const tWrong = onAt(b, 2117, 68); // "blindly[2117] copy 1/(lx) ... [0, l][2419..2438]"
    const tStrike = onAt(b, 2360, 44); // coral strike-through on wrong integral
    const tSlice = onAt(b, 2508, 60); // "Fix[2508] a horizontal[2534] slice[2560] at height y[2612]"
    const tZeroZone = onAt(b, 2845, 72); // "left[2845] of diagonal[2872] x=y ... strictly zero[3050..3071]"
    const tSweepFiber = onAt(b, 3377, 92); // "locks[3377] our horizontal[3427] integration[3450]"
    const tBraceLim = onAt(b, 3518, 68); // "from[3518] x=y[3551..3583] up to x=l[3646..3672]"
    const tLockInt = onAt(b, 3535, 92); // exact integral reveal (finishes 3627 <= 3686)

    const [h1Out, h2In] = phaseSwap(tSeekY);

    // Top Hero Header (strictly mutually exclusive via phaseSwap)
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'The Broken Stick  ·  Next Calculation', 960, 76, 32, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005) {
      g.tex(
        `\\text{Finding Marginal Density }\\; \\textcolor{${P.green}}{f_Y(y)} \\;\\text{ of the Final Piece }\\; \\textcolor{${P.green}}{Y}`,
        960,
        78,
        34,
        'formula',
        {color: P.white, a: h2In, glow: 10},
      );
    }

    // LEFT STAGE: Exact Geometric Square [0, l]^2 (540 x 540 px -> exact 45-deg diagonal!)
    const ax = createAxes2D({
      x0: 155,
      x1: 695,
      y0: 725,
      y1: 185,
      xRange: [0, 1.0],
      yRange: [0, 1.0],
    });

    const p00: Point = [ax.px(0), ax.py(0)];
    const p10: Point = [ax.px(1), ax.py(0)];
    const p11: Point = [ax.px(1), ax.py(1)];
    const p01: Point = [ax.px(0), ax.py(1)];

    // Shaded lower triangle (valid support 0 <= y <= x <= l)
    g.poly([p00, p10, p11], {
      fill: P.purple,
      line: P.purple,
      fillAlpha: 0.24,
      st: 2.0,
      a: intro * 0.94,
      main: true,
    });

    // Upper triangle (forbidden zero-density zone x < y)
    const upperFillA = mix(0.04, 0.2, tZeroZone);
    g.poly([p00, p11, p01], {
      fill: P.coral,
      fillAlpha: upperFillA,
      st: 0,
      a: intro,
      main: false,
    });
    if (tZeroZone > 0.01) {
      drawUpperTriangleHatch(g, ax, P.coral, tZeroZone, 7);
    }

    // Crisp outer right & top boundary walls of [0, l]^2
    g.line([p10[0], p10[1], p11[0], p11[1]], P.cyan, 2.2, intro * 0.72, false, false, true);
    g.line([p01[0], p01[1], p11[0], p11[1]], P.gloss, 1.6, intro * 0.45, false, false, true);

    // Coordinate axes
    drawAxes2D(g, ax, {
      a: intro * 0.94,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
      axisColor: P.gloss,
    });
    // Clean symbolic ticks 0 and l on both axes
    g.line([ax.px(1), ax.y0 - 6, ax.px(1), ax.y0 + 7], P.cyan, 2.2, intro * 0.9);
    g.tex(`\\textcolor{${P.cyan}}{\\ell}`, ax.px(1), ax.y0 + 30, 26, 'formula', {a: intro * 0.94});
    g.tex(`0`, ax.px(0) - 20, ax.y0 + 24, 22, 'formula', {color: P.gloss, a: intro * 0.88});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 28, 'formula', {a: intro * 0.95});

    g.line([ax.x0 - 7, ax.py(1), ax.x0 + 6, ax.py(1)], P.green, 2.2, intro * 0.9);
    g.tex(`\\textcolor{${P.green}}{\\ell}`, ax.x0 - 26, ax.py(1), 26, 'formula', {a: intro * 0.94});
    g.tex(`\\textcolor{${P.green}}{y}`, ax.x0, ax.y1 - 36, 28, 'formula', {a: intro * 0.95});

    // Crisp white diagonal y = x
    g.line([p00[0], p00[1], p11[0], p11[1]], P.white, 2.6, intro * 0.92, false, true, true, 8);
    g.tex(`x = y`, ax.px(0.62), ax.py(0.71), 23, 'formula', {color: P.white, a: intro * 0.92, glow: 6});

    // Joint density label cleanly in lower-right interior of lower triangle
    g.tex(`f_{X,Y} = \\frac{1}{\\ell x}`, ax.px(0.74), ax.py(0.16), 25, 'formula', {
      color: P.purple,
      a: intro * 0.95,
      glow: 6,
    });

    // Upper-triangle zero-density callout (x < y)
    if (tZeroZone > 0.01) {
      g.tex(`\\textcolor{${P.coral}}{f_{X,Y} = 0}`, ax.px(0.27), ax.py(0.81), 26, 'formula', {
        a: tZeroZone,
        glow: 8,
      });
      safeText(g, 'x < y  (impossible)', ax.px(0.27), ax.py(0.71), 20, 'anchor', {
        color: P.coral,
        a: tZeroZone * 0.92,
        weight: 700,
      });
    }

    // Horizontal slice height y0 = 0.44 * l
    const ySlice = 0.44;
    const sySlice = ax.py(ySlice);
    const sxDiag = ax.px(ySlice);
    const sxWall = ax.px(1.0);

    // Compatible first breaks x along the horizontal line (during SEG 05 before full slice lock)
    const tCompatFade = tCompat * offAt(b, 2500, 44);
    if (tCompatFade > 0.01) {
      g.line([ax.px(0), sySlice, sxWall, sySlice], P.green, 1.6, tCompatFade * 0.45, false, false, true);
      for (const xSample of [0.52, 0.66, 0.8, 0.93]) {
        drawGlowDot(g, ax.px(xSample), sySlice, 6, P.cyan, {a: tCompatFade * 0.92, glow: 10});
      }
      drawGlowDot(g, ax.px(0), sySlice, 6, P.green, {a: tCompatFade, glow: 10});
      g.tex(`\\textcolor{${P.green}}{y}`, ax.px(0) - 26, sySlice, 26, 'formula', {a: tCompatFade, glow: 8});
    }

    // Locked horizontal slice at height y (SEG 08..10)
    if (tSlice > 0.01) {
      // Fixed height dot & y-label on vertical axis
      drawGlowDot(g, ax.px(0), sySlice, 6.5, P.green, {a: tSlice, glow: 12, main: true});
      g.tex(`\\textcolor{${P.green}}{y}`, ax.px(0) - 26, sySlice, 26, 'formula', {a: tSlice, glow: 8});

      // Left forbidden segment [0, y]: dim dashed coral stopping dead at diagonal x = y
      const leftColor = P.coral;
      g.line([ax.px(0), sySlice, sxDiag, sySlice], leftColor, 2.4, tSlice * mix(0.45, 0.85, tZeroZone), false, false, true);
      if (tZeroZone > 0.01) {
        drawCross(g, (ax.px(0) + sxDiag) * 0.5, sySlice, 10, P.coral, {st: 2.8, a: tZeroZone, glow: 8});
      }

      // Faint guide across [y, l] before active fiber sweeps
      g.line([sxDiag, sySlice, sxWall, sySlice], P.green, 2.0, tSlice * 0.42, false, false, true);

      // Diagonal entry ring at (y, y)
      drawRing(g, sxDiag, sySlice, 10, P.gold, {st: 2.6, a: tSlice, glow: 10});
      drawGlowDot(g, sxDiag, sySlice, 4.5, P.white, {a: tSlice, glow: 8});

      // Blazing emerald horizontal integration fiber sweeping strictly from x = y to x = l!
      if (tSweepFiber > 0.01) {
        const sxCur = mix(sxDiag, sxWall, tSweepFiber);
        // Subtle glowing ribbon band around the horizontal fiber
        drawPolyStrip(g, sxDiag, sySlice - 7, sxCur, sySlice + 7, {
          fill: P.green,
          fillAlpha: 0.24 * tSweepFiber,
          a: tSweepFiber,
        });
        g.line([sxDiag, sySlice, sxCur, sySlice], P.green, 4.2, tSweepFiber * 0.98, false, true, false, 14);
        drawGlowDot(g, sxCur, sySlice, 7.5, P.gold, {a: tSweepFiber, glow: 14, main: true});
      }

      // Crisp drawBrace marking exact integration range [y, l] beneath fiber + drop tick to x = y!
      if (tBraceLim > 0.01) {
        g.line([sxDiag, sySlice + 8, sxDiag, ax.y0], P.gold, 1.8, tBraceLim * 0.68, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{y}`, sxDiag, ax.y0 + 30, 25, 'formula', {a: tBraceLim, glow: 8});

        drawBrace(g, sxDiag + 4, sxWall - 4, sySlice + 14, {
          dir: 'down',
          depth: 16,
          color: P.gold,
          st: 2.4,
          a: tBraceLim,
          glow: 8,
        });
        g.tex(`x \\in [\\textcolor{${P.gold}}{y},\\, \\textcolor{${P.cyan}}{\\ell}]`, (sxDiag + sxWall) * 0.5, sySlice + 56, 24, 'formula', {
          color: P.white,
          a: tBraceLim,
          glow: 8,
        });
      }
    }

    // Bottom-left caption beneath x-axis (pure g.tex so \ell renders calligraphically!)
    g.tex(`\\text{Triangular Support }\\; 0 \\le y \\le x \\le \\ell`, 425, 804, 22, 'formula', {
      color: P.gloss,
      a: intro * 0.9,
    });

    // Subtle vertical divider between geometry & algebra
    g.line([835, 160, 835, 815], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE (x in [890, 1840], center cx = 1365): General Rule -> Exam Trap -> Exact Limits
    const rCx = 1365;

    if (tRule > 0.01) {
      safeText(g, 'Marginalization Rule (Integrate Out x)', rCx, 174, 23, 'anchor', {
        color: P.lightCyan,
        a: tRule,
        weight: 700,
      });
    }
    if (tGenInt > 0.01) {
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(x, y)}\\,dx`,
        rCx,
        246,
        36,
        'formula',
        {color: P.white, a: clamp(tGenInt * 1.4), write: tGenInt, glow: 8},
      );
    }

    // Exam Caution: Blindly copying 1/(lx) over [0, l]
    if (tWarn > 0.01) {
      drawVelvetRule(g, 955, 1775, 316, P.axis, {a: tWarn * 0.55});
      safeText(g, "Tsitsiklis's Exam Caution", rCx, 356, 24, 'anchor', {
        color: P.coral,
        a: tWarn,
        weight: 700,
      });
    }
    if (tWrong > 0.01) {
      const dimAfterLock = mix(1.0, 0.46, tLockInt);
      g.tex(
        `\\int_{0}^{\\ell} \\frac{1}{\\ell x}\\,dx \\quad (\\text{WRONG!})`,
        rCx,
        436,
        34,
        'formula',
        {color: P.coral, a: clamp(tWrong * 1.4) * dimAfterLock, write: tWrong, glow: 6},
      );
      if (tStrike > 0.01) {
        const sX0 = 1135;
        const sX1 = mix(sX0, 1595, tStrike);
        g.line([sX0, 456, sX1, 414], P.coral, 3.2, tStrike * dimAfterLock * 0.96, false, false, false, 8);
        drawCross(g, 1640, 436, 13, P.coral, {st: 3.0, a: tStrike * dimAfterLock, glow: 8});
        safeText(g, 'Includes zero-density zone x < y!', rCx, 496, 21, 'anchor', {
          color: P.coral,
          a: tStrike * dimAfterLock * 0.94,
        });
      }
    }

    // Locked True Marginal Integral (open 3B1B booktabs glow band — zero rectangular box borders!)
    if (tLockInt > 0.01) {
      drawPolyStrip(g, 955, 578, 1775, 730, {
        fill: P.green,
        fillAlpha: 0.10 * tLockInt,
        st: 0,
        a: tLockInt,
      });
      drawVelvetRule(g, 955, 1775, 576, P.green, {a: tLockInt * 0.85, double: true, glow: 8});
      drawVelvetRule(g, 955, 1775, 732, P.green, {a: tLockInt * 0.85, glow: 8});
      g.tex(`\\text{Locked to Active Support }\\; x \\in [y,\\, \\ell]`, rCx, 606, 22, 'formula', {
        color: P.gold,
        a: tLockInt,
      });
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\int_{\\textcolor{${P.gold}}{y}}^{\\textcolor{${P.cyan}}{\\ell}} \\frac{1}{\\ell x}\\,dx`,
        rCx,
        674,
        42,
        'formula',
        {color: P.white, a: clamp(tLockInt * 1.4), write: tLockInt, glow: 12},
      );
      g.tex(`\\text{for }\\; 0 < \\textcolor{${P.green}}{y} \\le \\textcolor{${P.cyan}}{\\ell}`, rCx, 776, 26, 'formula', {
        color: P.gloss,
        a: tLockInt * 0.95,
      });

      // Curved callout arc feeding the right wall of the emerald fiber straight into the integral limits!
      drawCalloutArc(g, [sxWall + 14, sySlice], [944, 656], {
        bend: -0.18,
        color: P.gold,
        st: 2.6,
        a: tLockInt * 0.92,
        t: tLockInt,
        arrow: true,
        glow: 10,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s42: Integrating 1/(lx) into the Logarithmic Marginal PDF
  // Left (Aligned Twin Panels):
  //   Top: Compact [0, l]^2 support triangle with horizontal chord [y, l]
  //   Bottom: Directly x-aligned profile 1/(lx) shaded emerald over [y, l]!
  // Right: Crisp 3-line calculus cascade resolving to (1/l) ln(l/y) + 0 else.
  // --------------------------------------------------------------------------
  s42_logarithmic_marginal_pdf: (g, b) => {
    const intro = b.intro(0.5);
    const tSlideY = onAt(b, 634, 240); // "Fix[634] any final length y ... 0 < y <= l[854]" -> settles 874
    const tEq1 = onAt(b, 931, 82); // "f[931] sub Y of y ... integral from y to l of 1/(lx) dx[1261]"
    const tPull = onAt(b, 1534, 78); // "pull[1534] one over l cleanly outside[1619]"
    const tAnti = onAt(b, 2069, 78); // "antiderivative[2069] is natural logarithm of x[2191]"
    const tSub = onAt(b, 2482, 72); // phaseSwap -> "Substituting[2482] ... (1/l)(ln l - ln y)[2578..2804]"
    const tLogRule = onAt(b, 2890, 88); // "quotient[2890] rule of logarithms ... (1/l) ln(l/y)[3176]"
    const tDomPos = onAt(b, 3228, 56); // "for[3228] 0 < y <= l[3379]"
    const tDomZero = onAt(b, 3427, 48); // "and[3427] zero everywhere else[3472]" (finishes 3475 <= 3487)

    const [antiOut, subIn] = phaseSwap(tSub);

    // Top Hero Header
    g.tex(
      `\\text{Evaluating the Marginal Integral: }\\; \\textcolor{${P.green}}{f_Y(y)} = \\int_y^{\\ell} \\frac{1}{\\ell x}\\,dx`,
      960,
      74,
      34,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT UPPER PANEL: Compact Square [0, l]^2 (350 x 350 px, aligned in x with profile below!)
    const xLeft0 = 185;
    const xLeft1 = 535;
    const axSq = createAxes2D({
      x0: xLeft0,
      x1: xLeft1,
      y0: 505,
      y1: 155,
      xRange: [0, 1.0],
      yRange: [0, 1.0],
    });

    const yVal = mix(0.56, 0.30, tSlideY);
    const sxY = axSq.px(yVal);
    const syY = axSq.py(yVal);
    const sxL = axSq.px(1.0);

    // Lower triangle (valid) & upper triangle (zero)
    g.poly(
      [
        [axSq.px(0), axSq.py(0)],
        [axSq.px(1), axSq.py(0)],
        [axSq.px(1), axSq.py(1)],
      ],
      {fill: P.purple, line: P.purple, fillAlpha: 0.22, st: 1.8, a: intro * 0.94},
    );
    g.poly(
      [
        [axSq.px(0), axSq.py(0)],
        [axSq.px(1), axSq.py(1)],
        [axSq.px(0), axSq.py(1)],
      ],
      {fill: P.coral, fillAlpha: 0.14, st: 0, a: intro, main: false},
    );
    drawUpperTriangleHatch(g, axSq, P.coral, intro * 0.72, 5);
    g.line([axSq.px(0), axSq.py(0), axSq.px(1), axSq.py(1)], P.white, 2.0, intro * 0.85, false, false, true);
    g.line([sxL, axSq.py(0), sxL, axSq.py(1)], P.cyan, 1.8, intro * 0.65, false, false, true);

    drawAxes2D(g, axSq, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.cyan}}{x}`, axSq.x1 + 36, axSq.y0, 24, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.green}}{y}`, axSq.x0, axSq.y1 - 30, 24, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.green}}{\\ell}`, axSq.x0 - 22, axSq.py(1), 22, 'formula', {a: intro * 0.9});
    g.tex(`0`, axSq.px(0.24), axSq.py(0.76), 24, 'formula', {color: P.coral, a: intro * 0.88});

    // Active horizontal strip at height y inside lower triangle
    g.line([axSq.px(0), syY, sxY, syY], P.coral, 1.8, intro * 0.45, false, false, true);
    drawPolyStrip(g, sxY, syY - 5, sxL, syY + 5, {fill: P.green, fillAlpha: 0.28, a: intro});
    g.line([sxY, syY, sxL, syY], P.green, 3.8, intro * 0.98, false, true, false, 12);
    drawGlowDot(g, axSq.px(0), syY, 5.5, P.green, {a: intro, glow: 10});
    drawGlowDot(g, sxY, syY, 6, P.gold, {a: intro, glow: 10});
    drawGlowDot(g, sxL, syY, 6, P.cyan, {a: intro, glow: 10});
    g.tex(`\\textcolor{${P.green}}{y}`, axSq.px(0) - 24, syY, 24, 'formula', {a: intro, glow: 6});

    // LEFT LOWER PANEL: Directly x-aligned profile x -> 1/(lx) shaded emerald across [y, l]!
    const axProf = createAxes2D({
      x0: xLeft0,
      x1: xLeft1,
      y0: 765,
      y1: 580,
      xRange: [0, 1.0],
      yRange: [0, 4.8],
    });

    // Vertical projection rays linking (y, y) & (l, y) down to the 1/(lx) slice integral!
    g.line([sxY, syY + 6, sxY, axProf.y0], P.gold, 1.8, intro * 0.7, false, false, true);
    g.line([sxL, syY + 6, sxL, axProf.y0], P.cyan, 1.6, intro * 0.55, false, false, true);

    drawAxes2D(g, axProf, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    g.tex(`\\textcolor{${P.purple}}{\\frac{1}{\\ell x}}`, axProf.x0 - 42, axProf.y1 + 26, 22, 'formula', {
      a: intro * 0.94,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{y}`, sxY, axProf.y0 + 26, 23, 'formula', {a: intro, glow: 6});
    g.tex(`\\textcolor{${P.cyan}}{\\ell}`, sxL, axProf.y0 + 26, 23, 'formula', {a: intro, glow: 6});

    // Shaded area under 1/(lx) strictly from x = y to x = l
    drawShadedUnderCurve(g, axProf, (x) => 1 / Math.max(0.2, x), yVal, 1.0, P.green, {
      fillAlpha: 0.34,
      a: intro,
      steps: 48,
      yTopClamp: axProf.y1,
    });

    // Hyperbolic profile curve 1/(lx) along [0.21, 1.0]
    drawCurve2D(g, axProf, (x) => 1 / Math.max(0.2, x), {
      xMin: 0.21,
      xMax: 1.0,
      color: P.purple,
      st: 3.4,
      a: intro * 0.96,
      glow: 10,
      steps: 72,
    });
    // Vertical slice walls bounding [y, l]
    const syAtY = Math.max(axProf.y1, axProf.py(1 / yVal));
    const syAtL = axProf.py(1.0);
    g.line([sxY, axProf.y0, sxY, syAtY], P.gold, 2.4, intro * 0.92);
    g.line([sxL, axProf.y0, sxL, syAtL], P.cyan, 2.4, intro * 0.92);
    g.tex(`\\text{Shaded Area} = \\textcolor{${P.green}}{f_Y(y)}`, 360, 828, 23, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
      glow: 6,
    });

    // Center vertical divider
    g.line([690, 150, 690, 835], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE (x in [760, 1840], center rCx = 1300): Crisp 3-Line Calculus Cascade
    const rCx = 1300;
    const lblX = 775;

    // Step 1: Set up the integral with exact limits
    if (tEq1 > 0.01) {
      safeText(g, '(1) Lock Limits', lblX, 206, 21, 'anchor', {
        color: P.lightCyan,
        a: tEq1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\int_{\\textcolor{${P.gold}}{y}}^{\\textcolor{${P.cyan}}{\\ell}} \\frac{1}{\\ell x}\\,dx`,
        rCx + 60,
        206,
        38,
        'formula',
        {color: P.white, a: clamp(tEq1 * 1.4), write: tEq1, glow: 8},
      );
    }

    // Step 2: Factor constant 1/l outside
    if (tPull > 0.01) {
      drawVelvetRule(g, 770, 1815, 274, P.axis, {a: tPull * 0.36, glow: 0});
      safeText(g, '(2) Factor Constant', lblX, 342, 21, 'anchor', {
        color: P.gold,
        a: tPull,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{1}{\\ell}} \\int_{\\textcolor{${P.gold}}{y}}^{\\textcolor{${P.cyan}}{\\ell}} \\frac{1}{x}\\,dx`,
        rCx + 60,
        342,
        38,
        'formula',
        {color: P.white, a: clamp(tPull * 1.4), write: tPull, glow: 8},
      );
    }

    // Step 3: Antiderivative ln(x) -> Endpoint substitution (phaseSwap!)
    if (tAnti > 0.01) {
      drawVelvetRule(g, 770, 1815, 410, P.axis, {a: tAnti * 0.36, glow: 0});
      if (antiOut > 0.005) {
        safeText(g, '(3) Antiderivative', lblX, 480, 21, 'anchor', {
          color: P.cyan,
          a: tAnti * antiOut,
          align: 'left',
          weight: 700,
        });
        g.tex(
          `= \\frac{1}{\\ell}\\,\\Bigl[\\,\\textcolor{${P.cyan}}{\\ln x}\\,\\Bigr]_{\\textcolor{${P.gold}}{y}}^{\\textcolor{${P.cyan}}{\\ell}}`,
          rCx + 60,
          480,
          38,
          'formula',
          {color: P.white, a: clamp(tAnti * 1.4) * antiOut, write: tAnti, glow: 8},
        );
      }
      if (subIn > 0.005) {
        safeText(g, '(3) Endpoints', lblX, 480, 21, 'anchor', {
          color: P.cyan,
          a: subIn,
          align: 'left',
          weight: 700,
        });
        g.tex(
          `= \\frac{1}{\\ell}\\,\\Bigl(\\ln \\textcolor{${P.cyan}}{\\ell} - \\ln \\textcolor{${P.gold}}{y}\\Bigr)`,
          rCx + 60,
          480,
          38,
          'formula',
          {color: P.white, a: subIn, glow: 10},
        );
      }
    }

    // Step 4: Hero Quotient Rule Result + Domain Condition (open booktabs glow band!)
    if (tLogRule > 0.01) {
      drawPolyStrip(g, 830, 580, 1790, 718, {
        fill: P.green,
        fillAlpha: 0.11 * tLogRule,
        st: 0,
        a: tLogRule,
      });
      drawVelvetRule(g, 830, 1790, 578, P.green, {a: tLogRule * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 830, 1790, 720, P.green, {a: tLogRule * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\textcolor{${P.green}}{\\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right)}`,
        1310,
        649,
        46,
        'formula',
        {color: P.white, a: clamp(tLogRule * 1.4), write: tLogRule, glow: 14},
      );
    }

    // Domain Conditions strictly below hero band (y = 774, cleanly separated!)
    if (tDomPos > 0.01) {
      g.tex(`\\text{for }\\; \\textcolor{${P.green}}{0 < y \\le \\ell}`, 1105, 774, 28, 'formula', {
        color: P.white,
        a: clamp(tDomPos * 1.4),
        write: tDomPos,
        glow: 8,
      });
    }
    if (tDomZero > 0.01) {
      drawGlowDot(g, 1340, 774, 3.5, P.gloss, {a: tDomZero * 0.7, glow: 0});
      g.tex(`\\textcolor{${P.coral}}{0 \\;\\text{ otherwise}}`, 1535, 774, 28, 'formula', {
        a: clamp(tDomZero * 1.4),
        write: tDomZero,
        glow: 10,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s43: Zero at l, Blowing Up at Zero — Iconic Logarithmic Singularity
  // Full-stage luminous emerald curve f_Y(y) = (1/l) ln(l/y) across (0, l]:
  //   - Brief ghost contrast against flat 1/l uniform & linear triangle
  //   - Clean touchdown at (l, 0) (ln 1 = 0)
  //   - Golden tracer climbs up toward +inf along vertical asymptote y -> 0+
  //   - Shaded emerald area sweeps to exact Total Area = 1.000!
  // --------------------------------------------------------------------------
  s43_log_singularity_shape: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 35, 110); // "marginal[35] density ... across zero to l[512]"
    const tGhosts = onAt(b, 827, 64) * offAt(b, 1175, 44); // "flat[827] roof ... straight triangle[1120]"
    const tRightEnd = onAt(b, 1237, 64); // "right[1237] endpoint at y = l[1315]"
    const tLn1 = onAt(b, 1486, 60); // "natural log[1504] of one is zero[1553]"
    const tTwoSnaps = onAt(b, 1889, 64) * offAt(b, 2145, 44); // "whole stick ... both random snaps near far right tip"
    const tGlideLeft = onAt(b, 2194, 260); // "glide[2194] leftward toward zero[2263..2468]" -> settles 2454
    const tAsymp = onAt(b, 2599, 76); // "explodes[2599] ... plus infinity[2860]"
    const tAsympEq = onAt(b, 2780, 64); // "climbing steeply[2780] toward +inf"
    const tAboveOne = onAt(b, 3121, 58); // "density[3121] above[3146] one[3164] lesson"
    const tAreaSweep = onAt(b, 3400, 130); // "total[3400] area from zero to l[3486]" -> settles 3530
    const tAreaEq = onAt(b, 3534, 72); // "equals[3534] exact probability one[3622]"
    const tStubs = onAt(b, 3680, 64); // "concentrating[3680] mass near short stubs[3773]" (finishes 3744 <= 3799)

    // Top Hero Header
    g.tex(
      `\\text{Logarithmic Marginal Density: }\\; \\textcolor{${P.green}}{f_Y(y) = \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right)}`,
      960,
      74,
      36,
      'formula',
      {color: P.white, a: intro, glow: 12},
    );

    // LEFT MAIN COORDINATE STAGE (x in [180, 1270], y in [175, 745])
    const ax = createAxes2D({
      x0: 185,
      x1: 1255,
      y0: 745,
      y1: 185,
      xRange: [0, 1.12],
      yRange: [0, 3.6],
    });

    drawAxes2D(g, ax, {
      a: intro * 0.94,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
      axisColor: P.gloss,
    });

    // Clean symbolic x-ticks: 0, l/4, l/2, 3l/4, l
    const xMarks: {v: number; tex: string; col: string}[] = [
      {v: 0, tex: `0`, col: P.gloss},
      {v: 0.25, tex: `\\ell/4`, col: P.gloss},
      {v: 0.5, tex: `\\ell/2`, col: P.gloss},
      {v: 0.75, tex: `3\\ell/4`, col: P.gloss},
      {v: 1.0, tex: `\\ell`, col: P.cyan},
    ];
    for (const xm of xMarks) {
      const sx = ax.px(xm.v);
      if (xm.v > 0) {
        g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], P.gloss, 1.8, intro * 0.85);
        g.line([sx, ax.y0, sx, ax.y1], P.axis, 0.9, intro * 0.14);
      }
      g.tex(xm.tex, sx, ax.y0 + 32, 22, 'formula', {color: xm.col, a: intro * 0.92});
    }
    g.tex(`\\textcolor{${P.green}}{y}`, ax.x1 + 32, ax.y0, 26, 'formula', {a: intro * 0.95});

    // Clean symbolic y-ticks: 1/l, 2/l, 3/l
    for (const yv of [1, 2, 3]) {
      const sy = ax.py(yv);
      g.line([ax.x0 - 7, sy, ax.x0 + 5, sy], P.gloss, 1.8, intro * 0.85);
      g.line([ax.x0, sy, ax.px(1.0), sy], P.axis, 0.9, intro * 0.14);
      g.tex(`\\frac{${yv}}{\\ell}`, ax.x0 - 34, sy, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    }
    g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, ax.x0 - 24, ax.y1 - 38, 25, 'formula', {a: intro * 0.95});

    // Brief ghost contrast: flat 1/l uniform slab & straight triangle (SEG 03)
    if (tGhosts > 0.01) {
      g.line([ax.px(0), ax.py(1), ax.px(1), ax.py(1)], P.cyan, 2.6, tGhosts * 0.75, false, false, true, 6);
      g.line([ax.px(1), ax.py(1), ax.px(1), ax.py(0)], P.cyan, 2.0, tGhosts * 0.6, false, false, true);
      g.tex(`\\text{Flat Uniform } 1/\\ell`, ax.px(0.68), ax.py(1.22), 21, 'formula', {color: P.cyan, a: tGhosts * 0.88});

      g.line([ax.px(0), ax.py(2), ax.px(1), ax.py(0)], P.purple, 2.4, tGhosts * 0.7, false, false, true, 6);
      g.tex(`\\text{Straight Triangle}`, ax.px(0.42), ax.py(1.62), 21, 'formula', {color: P.purple, a: tGhosts * 0.85});
    }

    // Horizontal height = 1/l benchmark (when echoing L08's density-can-exceed-1 lesson)
    if (tAboveOne > 0.01) {
      g.line([ax.px(0), ax.py(1), ax.px(1.02), ax.py(1)], P.gold, 2.0, tAboveOne * 0.72, false, false, true, 6);
      g.tex(`\\text{Height} > \\tfrac{1}{\\ell} \\;\\text{(Legal!)}`, ax.px(0.56), ax.py(1.18), 22, 'formula', {
        color: P.gold,
        a: tAboveOne * 0.92,
      });
    }

    // Translucent emerald area curtain sweeping smoothly under f_Y(y) (SEG 11)
    const yMinPlot = Math.exp(-3.58); // ~0.02788 -> exact top of yRange (3.6)
    if (tAreaSweep > 0.01) {
      const yEndShade = mix(yMinPlot, 1.0, tAreaSweep);
      // Include narrow vertical asymptote sliver [0, yMinPlot] up to plot roof so visual mass looks complete
      drawPolyStrip(g, ax.px(0), ax.y1, ax.px(yMinPlot), ax.y0, {
        fill: P.green,
        fillAlpha: 0.28 * tAreaSweep,
        a: tAreaSweep,
      });
      drawShadedUnderCurve(g, ax, logMarginalPdf, yMinPlot, yEndShade, P.green, {
        fillAlpha: 0.30,
        a: tAreaSweep,
        steps: 90,
        yTopClamp: ax.y1,
      });

      // Exact cumulative area integral_0^y (1/l) ln(l/t) dt = y (1 - ln y)
      const cumArea = yEndShade * (1 - Math.log(yEndShade));
      const areaStr = (tAreaSweep >= 0.995 ? 1.0 : cumArea).toFixed(3);
      g.tex(`\\text{Area} = \\textcolor{${P.gold}}{${areaStr}}`, ax.px(0.32), ax.py(0.55), 30, 'formula', {
        color: P.white,
        a: clamp(tAreaSweep * 2.2),
        glow: 10,
      });
    }

    // Iconic Emerald Logarithmic Curve f_Y(y) = ln(1/y) across [yMinPlot, 1.0]
    if (tCurve > 0.01) {
      const pts: Point[] = [];
      const steps = 110;
      const uMax = tCurve;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * uMax;
        // Exponential spacing in y gives ultra-smooth points along the steep left climb!
        const yv = Math.pow(yMinPlot, 1 - u);
        const fv = logMarginalPdf(yv);
        pts.push([ax.px(yv), Math.max(ax.y1, ax.py(fv))]);
      }
      if (pts.length >= 2) {
        g.path(pts, P.green, 4.2, clamp(tCurve * 1.8), true, false, 12);
      }
    }

    // Right Endpoint (l, 0) Glow Ring & Touchdown
    if (tRightEnd > 0.01) {
      const sx1 = ax.px(1.0);
      const sy0 = ax.py(0);
      drawRing(g, sx1, sy0, 14, P.white, {st: 2.8, a: tRightEnd, glow: 12});
      drawGlowDot(g, sx1, sy0, 6.5, P.green, {a: tRightEnd, glow: 14, main: true});
      if (tLn1 > 0.01) {
        g.tex(`\\ln(1) = 0`, sx1 - 24, sy0 - 46, 25, 'formula', {color: P.white, a: tLn1, glow: 8});
      }
    }

    // Compact Mini Physical Stick showing why surviving near-intact needs both breaks near tip (SEG 06)
    if (tTwoSnaps > 0.01) {
      const sX0 = 665;
      const sX1 = 1185;
      const sY = 265;
      drawStickRod(g, sX0, sX1, sY, 9, P.cyan, tTwoSnaps * 0.9, {glow: 8});
      const snap1 = mix(sX0, sX1, 0.92);
      const snap2 = mix(sX0, sX1, 0.87);
      g.line([snap1, sY - 22, snap1, sY + 22], P.gold, 2.8, tTwoSnaps, false, false, false, 10);
      g.line([snap2, sY - 22, snap2, sY + 22], P.green, 2.8, tTwoSnaps, false, false, false, 10);
      safeText(g, 'Both snaps near right tip (very rare!)', (sX0 + sX1) * 0.5, sY - 38, 20, 'anchor', {
        color: P.gold,
        a: tTwoSnaps,
        weight: 700,
      });
    }

    // Glowing Golden Tracer Gliding Leftward Up the Singularity Spire (SEG 07..09)
    if (tGlideLeft > 0.01) {
      const yTrace = Math.pow(0.038, tGlideLeft); // smoothly glides from y = 1.0 -> y = 0.038!
      const fTrace = logMarginalPdf(yTrace);
      const tx = ax.px(yTrace);
      const ty = Math.max(ax.y1 + 4, ax.py(fTrace));
      drawRing(g, tx, ty, 13, P.gold, {st: 2.6, a: clamp(tGlideLeft * 3), glow: 12});
      drawGlowDot(g, tx, ty, 6.5, P.gold, {a: clamp(tGlideLeft * 3), glow: 16, main: true});
    }

    // Golden Vertical Asymptote Arrow climbing toward +infinity along y -> 0+!
    if (tAsymp > 0.01) {
      const axX = ax.px(0) + 16;
      const yStartArr = ax.py(2.2);
      const yEndArr = mix(yStartArr, ax.y1 - 8, tAsymp);
      g.line([axX, yStartArr, axX, yEndArr], P.gold, 3.6, tAsymp * 0.98, true, true, false, 14);
      g.tex(`\\textcolor{${P.gold}}{+\\infty}`, axX + 54, ax.y1 - 2, 32, 'formula', {
        a: tAsymp,
        glow: 14,
      });
    }

    // Mass-near-short-stubs brace cleanly beneath left quarter [0, l/4]
    if (tStubs > 0.01) {
      drawBrace(g, ax.px(0.01), ax.px(0.25), ax.y0 + 54, {
        dir: 'down',
        depth: 13,
        color: P.gold,
        st: 2.2,
        a: tStubs,
        glow: 8,
      });
      safeText(g, 'Dense mass near short stubs', ax.px(0.14), ax.y0 + 94, 21, 'anchor', {
        color: P.gold,
        a: tStubs,
        weight: 700,
      });
    }

    // Vertical divider separating main plot & right telemetry column
    g.line([1330, 160, 1330, 825], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT TELEMETRY COLUMN (x in [1370, 1850], center rcX = 1605)
    const rcX = 1605;

    // Insight 1: Right Endpoint
    if (tRightEnd > 0.01) {
      safeText(g, 'Right Endpoint', rcX, 200, 23, 'anchor', {color: P.lightCyan, a: tRightEnd, weight: 700});
      g.tex(`y = \\ell \\implies f_Y(\\ell) = \\frac{1}{\\ell}\\ln(1) = 0`, rcX, 266, 24, 'formula', {
        color: P.white,
        a: clamp(tRightEnd * 1.4),
        write: tRightEnd,
        glow: 6,
      });
    }

    // Insight 2: Vertical Asymptote
    if (tAsympEq > 0.01) {
      drawVelvetRule(g, 1380, 1830, 336, P.axis, {a: tAsympEq * 0.5, glow: 0});
      safeText(g, 'Logarithmic Singularity', rcX, 384, 23, 'anchor', {color: P.gold, a: tAsympEq, weight: 700});
      g.tex(`y \\to 0^+ \\implies \\textcolor{${P.gold}}{f_Y(y) \\to +\\infty}`, rcX, 452, 26, 'formula', {
        color: P.white,
        a: clamp(tAsympEq * 1.4),
        write: tAsympEq,
        glow: 10,
      });
      if (tAboveOne > 0.01) {
        safeText(g, 'Density can exceed 1 (L08)', rcX, 512, 20, 'anchor', {
          color: P.gloss,
          a: tAboveOne * 0.94,
        });
      }
    }

    // Insight 3: Total Area Still Equals Exact 1 (open booktabs glow band!)
    if (tAreaEq > 0.01) {
      drawPolyStrip(g, 1380, 592, 1830, 742, {
        fill: P.green,
        fillAlpha: 0.10 * tAreaEq,
        st: 0,
        a: tAreaEq,
      });
      drawVelvetRule(g, 1380, 1830, 590, P.green, {a: tAreaEq * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1380, 1830, 744, P.green, {a: tAreaEq * 0.88, glow: 8});
      safeText(g, 'Exact Probability Conservation', rcX, 624, 20, 'anchor', {
        color: P.green,
        a: tAreaEq,
        weight: 700,
      });
      g.tex(
        `\\int_{0}^{\\ell} \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right) dy = \\textcolor{${P.gold}}{1}`,
        rcX,
        694,
        30,
        'formula',
        {color: P.white, a: clamp(tAreaEq * 1.4), write: tAreaEq, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s44: ARCHIVAL 300gsm COTTON-PAPER PLATE #3 (Section 3.5)
  // - Uses ONLY PAPER_INK as INK inside g.paper([110, 74, 1700, 780], intro, 604199)
  // - ZERO g.rect() boxes
  // - ALL animations settle STRICTLY BEFORE Math.floor(3541 * 0.67) = 2372
  //   (final animation settles at f = 2354!) -> 60-frame static-shimmer = 0!
  // --------------------------------------------------------------------------
  s44_conditioning_stick_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    const tUpperHdr = onAt(b, 637, 48); // "Across[637] the upper ledger ... three pillars" -> settles 685
    const tCondPdf = onAt(b, 884, 60); // "conditional[884] PDF[902]" -> settles 944
    const tMultRule = onAt(b, 1244, 60); // "Continuous[1259] Multiplication[1289] Rule" -> settles 1304
    const tCondExp = onAt(b, 1663, 64); // "conditional[1684] expectation[1711]" -> settles 1727
    const tLowerRule = onAt(b, 2141, 44); // "Beneath[2141] the booktabs[2171] rule" -> settles 2185
    const tQ1 = onAt(b, 2180, 62); // Quartet item 1 (joint PDF) -> settles 2242
    const tQ2 = onAt(b, 2215, 62); // Quartet item 2 (conditional mean) -> settles 2277
    const tQ3 = onAt(b, 2250, 62); // Quartet item 3 (marginal log PDF) -> settles 2312
    const tQ4 = onAt(b, 2285, 64); // Quartet item 4 (unconditional mean l/4) -> settles 2349
    const tSketches = onAt(b, 2292, 62); // Right-hand ink sketches -> settles 2354 (< 2372!)

    const px = 110;
    const py = 74;
    const pw = 1700;
    const ph = 780;
    g.paper([px, py, pw, ph], intro, 604199);

    // Header & double booktabs rule
    safeText(g, 'Plate III  ·  Conditioning & Broken Stick', px + 48, py + 48, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 9  ·  § 3.5', px + pw - 48, py + 48, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 78, INK.carbon, {a: intro * 0.9, double: true});

    // ========================================================================
    // UPPER LEDGER: Three Universal Pillars of Continuous Conditioning
    // ========================================================================
    if (tUpperHdr > 0.01) {
      safeText(g, 'I.  Three Pillars of Continuous Conditioning', px + 50, py + 110, 21, 'gloss', {
        color: INK.sepia,
        a: tUpperHdr,
        align: 'left',
        weight: 700,
      });
    }

    const col1X = px + 290; // 400
    const col2X = px + 840; // 950
    const col3X = px + 1405; // 1515

    // Subtle vertical archival dividers in upper ledger
    g.inkLine([px + 560, py + 132, px + 560, py + 294], INK.faintRule, {st: 1.2, a: tMultRule * 0.55, wobble: 0.25});
    g.inkLine([px + 1120, py + 132, px + 1120, py + 294], INK.faintRule, {st: 1.2, a: tCondExp * 0.55, wobble: 0.25});

    // Pillar (1): Conditional PDF
    if (tCondPdf > 0.01) {
      g.watercolor([px + 58, py + 168, 466, 110], INK.emeraldWash, {a: tCondPdf * 0.16, t: tCondPdf, seed: 60411});
      safeText(g, '(1) Conditional PDF', col1X, py + 152, 20, 'gloss', {
        color: INK.emerald,
        a: tCondPdf,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{f_{Y|X}(y \\mid x)} = \\frac{f_{X,Y}(x, y)}{f_X(x)}`,
        col1X,
        py + 228,
        29,
        'formula',
        {color: INK.carbon, a: clamp(tCondPdf * 1.4), write: tCondPdf, ink: 'fountain'},
      );
    }

    // Pillar (2): Continuous Multiplication Rule
    if (tMultRule > 0.01) {
      g.watercolor([px + 586, py + 168, 508, 110], INK.prussianWash, {a: tMultRule * 0.16, t: tMultRule, seed: 60412});
      safeText(g, '(2) Multiplication Rule', col2X, py + 152, 20, 'gloss', {
        color: INK.prussian,
        a: tMultRule,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{f_{X,Y}(x, y)} = f_X(x)\\,f_{Y|X}(y \\mid x)`,
        col2X,
        py + 228,
        27,
        'formula',
        {color: INK.carbon, a: clamp(tMultRule * 1.4), write: tMultRule, ink: 'fountain'},
      );
    }

    // Pillar (3): Conditional Expectation
    if (tCondExp > 0.01) {
      g.watercolor([px + 1146, py + 168, 504, 110], INK.goldWash, {a: tCondExp * 0.2, t: tCondExp, seed: 60413});
      safeText(g, '(3) Conditional Expectation', col3X, py + 152, 20, 'gloss', {
        color: INK.ochre,
        a: tCondExp,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.ochre}}{\\mathbb{E}[Y \\mid X = x]} = \\int_{-\\infty}^{\\infty} y\\,f_{Y|X}(y \\mid x)\\,dy`,
        col3X,
        py + 228,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tCondExp * 1.4), write: tCondExp, ink: 'fountain'},
      );
    }

    // Mid-plate horizontal booktabs divider
    g.booktabsRule(px + 44, px + pw - 44, py + 314, INK.carbon, {a: tLowerRule * 0.72, double: false});

    // ========================================================================
    // LOWER LEDGER LEFT: Complete Broken Stick Quartet
    // ========================================================================
    if (tLowerRule > 0.01) {
      safeText(g, 'II.  The Broken Stick Quartet', px + 50, py + 346, 21, 'gloss', {
        color: INK.sepia,
        a: tLowerRule,
        align: 'left',
        weight: 700,
      });
    }

    const qLblX = px + 54;
    const qEqX = px + 558;

    // Quartet (1): Joint PDF on lower triangle
    if (tQ1 > 0.01) {
      g.watercolor([px + 242, py + 374, 628, 62], INK.irisWash, {a: tQ1 * 0.14, t: tQ1, seed: 60414});
      safeText(g, 'Joint PDF', qLblX, py + 405, 20, 'gloss', {
        color: INK.iris,
        a: tQ1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.iris}}{f_{X,Y}(x, y)} = \\frac{1}{\\ell x}, \\quad 0 \\le y \\le x \\le \\ell`,
        qEqX,
        py + 405,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tQ1 * 1.4), write: tQ1, ink: 'fountain'},
      );
    }

    // Quartet (2): Conditional Expectation
    if (tQ2 > 0.01) {
      g.watercolor([px + 242, py + 452, 628, 60], INK.ochreWash, {a: tQ2 * 0.14, t: tQ2, seed: 60415});
      safeText(g, 'Cond. Mean', qLblX, py + 482, 20, 'gloss', {
        color: INK.ochre,
        a: tQ2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.ochre}}{\\mathbb{E}[Y \\mid X = x]} = \\frac{x}{2}`,
        qEqX,
        py + 482,
        27,
        'formula',
        {color: INK.carbon, a: clamp(tQ2 * 1.4), write: tQ2, ink: 'fountain'},
      );
    }

    // Quartet (3): Marginal Logarithmic PDF
    if (tQ3 > 0.01) {
      g.watercolor([px + 242, py + 530, 628, 64], INK.emeraldWash, {a: tQ3 * 0.15, t: tQ3, seed: 60416});
      safeText(g, 'Marginal PDF', qLblX, py + 562, 20, 'gloss', {
        color: INK.emerald,
        a: tQ3,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{f_Y(y)} = \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right), \\quad 0 < y \\le \\ell`,
        qEqX,
        py + 562,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tQ3 * 1.4), write: tQ3, ink: 'fountain'},
      );
    }

    // Quartet (4): Unconditional Mean E[Y] = l/4
    if (tQ4 > 0.01) {
      g.watercolor([px + 242, py + 616, 628, 68], INK.goldWash, {a: tQ4 * 0.24, t: tQ4, seed: 60417});
      safeText(g, 'Final Mean', qLblX, py + 650, 20, 'gloss', {
        color: INK.vermilion,
        a: tQ4,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.vermilion}}{\\mathbb{E}[Y]} = \\frac{1}{\\ell}\\int_0^{\\ell} y\\ln\\!\\left(\\frac{\\ell}{y}\\right) dy = \\textcolor{${INK.vermilion}}{\\frac{\\ell}{4}}`,
        qEqX,
        py + 650,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tQ4 * 1.4), write: tQ4, ink: 'fountain'},
      );
    }

    // Vertical archival divider between quartet formulas & hand-inked marginalia sketches
    g.inkLine([px + 908, py + 332, px + 908, py + 694], INK.faintRule, {st: 1.4, a: tLowerRule * 0.58, wobble: 0.3});

    // ========================================================================
    // LOWER LEDGER RIGHT: Two Hand-Inked Archival Marginalia Sketches
    // ========================================================================
    if (tSketches > 0.01) {
      // Sketch A: Hand-Inked Lower-Triangle Support + Midpoint Ridge y = x/2
      const skAx = createAxes2D({
        x0: px + 972,
        x1: px + 1222,
        y0: py + 636,
        y1: py + 386,
        xRange: [0, 1],
        yRange: [0, 1],
      });
      g.tex(`0 \\le y \\le x \\le \\ell`, px + 1097, py + 356, 22, 'formula', {
        color: INK.iris,
        a: tSketches,
        ink: 'fountain',
      });
      // Soft iris watercolor fill in lower triangle
      g.poly(
        [
          [skAx.px(0), skAx.py(0)],
          [skAx.px(1), skAx.py(0)],
          [skAx.px(1), skAx.py(1)],
        ],
        {fill: INK.irisWash, fillAlpha: 0.24, a: tSketches, st: 0, main: false},
      );
      // Hand-inked axes, square walls, diagonal x=y, and vermilion midpoint ridge y = x/2
      g.inkLine([skAx.px(0), skAx.py(0), skAx.px(1) + 14, skAx.py(0)], INK.carbon, {st: 2.0, a: tSketches * 0.9, arrow: true, wobble: 0.3});
      g.inkLine([skAx.px(0), skAx.py(0), skAx.px(0), skAx.py(1) - 14], INK.carbon, {st: 2.0, a: tSketches * 0.9, arrow: true, wobble: 0.3});
      g.inkLine([skAx.px(1), skAx.py(0), skAx.px(1), skAx.py(1)], INK.faintRule, {st: 1.4, a: tSketches * 0.72, dashed: true, wobble: 0.2});
      g.inkLine([skAx.px(0), skAx.py(1), skAx.px(1), skAx.py(1)], INK.faintRule, {st: 1.4, a: tSketches * 0.6, dashed: true, wobble: 0.2});
      g.inkLine([skAx.px(0), skAx.py(0), skAx.px(1), skAx.py(1)], INK.prussian, {st: 2.2, a: tSketches * 0.92, wobble: 0.25});
      g.inkLine([skAx.px(0), skAx.py(0), skAx.px(1), skAx.py(0.5)], INK.vermilion, {st: 2.4, a: tSketches * 0.96, dashed: true, wobble: 0.22});

      g.tex(`\\ell`, skAx.px(1), skAx.py(0) + 24, 21, 'formula', {color: INK.carbon, a: tSketches, ink: 'fountain'});
      g.tex(`\\ell`, skAx.px(0) - 20, skAx.py(1), 21, 'formula', {color: INK.carbon, a: tSketches, ink: 'fountain'});
      g.tex(`y=x/2`, skAx.px(0.68), skAx.py(0.18), 19, 'formula', {color: INK.vermilion, a: tSketches, ink: 'fountain'});
      g.tex(`0`, skAx.px(0.28), skAx.py(0.72), 20, 'formula', {color: INK.sepia, a: tSketches * 0.85, ink: 'fountain'});

      // Sketch B: Hand-Inked Logarithmic Spike f_Y(y) + Fulcrum at l/4
      const skLog = createAxes2D({
        x0: px + 1340,
        x1: px + 1630,
        y0: py + 636,
        y1: py + 386,
        xRange: [0, 1.08],
        yRange: [0, 3.4],
      });
      g.tex(`f_Y(y) = \\tfrac{1}{\\ell}\\ln(\\ell/y)`, px + 1485, py + 356, 22, 'formula', {
        color: INK.emerald,
        a: tSketches,
        ink: 'fountain',
      });

      const yMinSk = Math.exp(-3.35);
      drawShadedUnderCurve(g, skLog, logMarginalPdf, yMinSk, 1.0, INK.emeraldWash, {
        fillAlpha: 0.26,
        a: tSketches,
        steps: 44,
        yTopClamp: skLog.y1,
      });

      g.inkLine([skLog.px(0), skLog.py(0), skLog.px(1.08), skLog.py(0)], INK.carbon, {st: 2.0, a: tSketches * 0.9, arrow: true, wobble: 0.3});
      g.inkLine([skLog.px(0), skLog.py(0), skLog.px(0), skLog.py(3.4) - 10], INK.carbon, {st: 2.0, a: tSketches * 0.9, arrow: true, wobble: 0.3});

      // Hand-inked log curve segments
      const lSegs = 36;
      for (let i = 0; i < lSegs; i++) {
        const yA = Math.pow(yMinSk, 1 - i / lSegs);
        const yB = Math.pow(yMinSk, 1 - (i + 1) / lSegs);
        g.inkLine(
          [skLog.px(yA), Math.max(skLog.y1, skLog.py(logMarginalPdf(yA))), skLog.px(yB), Math.max(skLog.y1, skLog.py(logMarginalPdf(yB)))],
          INK.emerald,
          {st: 2.8, a: tSketches * 0.96, wobble: 0.16, wetTip: false},
        );
      }

      // Hand-inked golden fulcrum triangle at y = l/4
      const sxQ = skLog.px(0.25);
      drawFulcrum(g, sxQ, skLog.py(0) + 2, 10, 16, INK.ochre, tSketches * 0.95, 0);
      g.inkLine([sxQ, skLog.py(0), sxQ, skLog.py(logMarginalPdf(0.25))], INK.ochre, {st: 1.6, a: tSketches * 0.78, dashed: true, wobble: 0.2});
      g.tex(`\\ell/4`, sxQ, skLog.py(0) + 34, 21, 'formula', {color: INK.ochre, a: tSketches, ink: 'fountain'});
      g.tex(`\\ell`, skLog.px(1.0), skLog.py(0) + 24, 21, 'formula', {color: INK.carbon, a: tSketches, ink: 'fountain'});
      g.tex(`\\text{Area}=1`, skLog.px(0.58), skLog.py(1.55), 20, 'formula', {color: INK.emerald, a: tSketches * 0.92, ink: 'fountain'});
    }

    // Bottom Double Booktabs Rule & Archival Textbook Citation (y <= 838!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 66, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.5', px + pw - 48, py + ph - 32, 20, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s45: Computing Unconditional E[Y] = l/4 via Integration by Parts
  // Left: Weighted integrand y * f_Y(y) = (y/l) ln(l/y) vanishes smoothly at
  //       BOTH y = 0 and y = l, balancing cleanly on a golden fulcrum at l/4!
  // Right: Integration by parts (u = ln(l/y), dv = y dy) -> antiderivative ->
  //        boundary log term vanishes -> exact golden gem E[Y] = l/4!
  // --------------------------------------------------------------------------
  s45_expected_y_by_parts: (g, b) => {
    const intro = b.intro(0.5);
    const tDefInt = onAt(b, 745, 84); // "integrate[745] y * (1/l) ln(l/y) dy from 0 to l[1080]"
    const tMorphHump = onAt(b, 773, 120); // smoothly morphs f_Y(y) -> bounded hump y f_Y(y)
    const tPullL = onAt(b, 1565, 64); // phaseSwap -> "Pull[1565] 1/l outside[1624]"
    const tChooseU = onAt(b, 1681, 64); // "choose[1681] u = ln(l/y)[1810]"
    const tChooseDv = onAt(b, 1856, 60); // "set[1856] dv = y dy[1955]"
    const tDu = onAt(b, 2071, 64); // "gives[2071] du = -(1/y) dy[2232]"
    const tV = onAt(b, 2324, 60); // "integrating[2292] gives v = y^2/2[2444]"
    const tAntiParts = onAt(b, 2617, 92); // "antiderivative[2627] y^2/(2l) ln(l/y) + y^2/(4l)[3002]"
    const tCrush = onAt(b, 3217, 76); // "At y = l[3217] ln(1) vanishes[3306] ... y^2 crushes log[3539]"
    const tFinalGem = onAt(b, 3588, 84); // "purely[3588] l^2/(4l)[3703]"
    const tFulcrum = onAt(b, 3739, 92); // "simplifies[3739] to the gem l/4[3854]" (finishes 3831 <= 3864)

    const [eq1Out, eq2In] = phaseSwap(tPullL);

    // Top Hero Header
    g.tex(
      `\\text{Computing Unconditional Mean: }\\; \\textcolor{${P.gold}}{\\mathbb{E}[Y]} = \\int_0^{\\ell} y\\,\\textcolor{${P.green}}{f_Y(y)}\\,dy`,
      960,
      74,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT STAGE: Smooth Bounded Weighted Integrand y * f_Y(y) = (y/l) ln(l/y) + Fulcrum at l/4
    const yMaxLive = mix(2.2, 0.50, tMorphHump);
    const ax = createAxes2D({
      x0: 145,
      x1: 865,
      y0: 665,
      y1: 235,
      xRange: [0, 1.08],
      yRange: [0, yMaxLive],
    });

    drawAxes2D(g, ax, {a: intro * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
    for (const [xv, lbl, col] of [
      [0, `0`, P.gloss],
      [0.25, `\\ell/4`, P.gold],
      [0.5, `\\ell/2`, P.gloss],
      [1.0, `\\ell`, P.cyan],
    ] as const) {
      const sx = ax.px(xv);
      if (xv > 0) g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], col, 1.8, intro * 0.85);
      g.tex(lbl, sx, ax.y0 + (xv === 0.25 ? 48 : 34), 22, 'formula', {color: col, a: intro * 0.92});
    }
    g.tex(`\\textcolor{${P.green}}{y}`, ax.x1 + 28, ax.y0, 26, 'formula', {a: intro * 0.95});

    // Plot header (phaseSwap between f_Y(y) and weighted integrand y f_Y(y))
    const [pHdr1Out, pHdr2In] = phaseSwap(tMorphHump);
    if (intro > 0.005 && pHdr1Out > 0.005) {
      g.tex(`\\textcolor{${P.green}}{f_Y(y) = \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right)}`, 505, 186, 26, 'formula', {
        a: intro * pHdr1Out,
        glow: 8,
      });
    }
    if (pHdr2In > 0.005) {
      g.tex(`\\text{Weighted Integrand }\\; \\textcolor{${P.gold}}{y\\,f_Y(y)} = \\frac{y}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right)`, 505, 186, 25, 'formula', {
        color: P.white,
        a: pHdr2In,
        glow: 8,
      });
    }

    // Ghost emerald f_Y(y) receding smoothly to 0 as weighted integrand emerges (zero stray ghost hairline)
    const logGhostA = mix(0.96, 0.0, tMorphHump);
    const yMinG = Math.exp(-yMaxLive * 0.98);
    if (logGhostA > 0.01) {
      const ptsG: Point[] = [];
      for (let i = 0; i <= 72; i++) {
        const yv = Math.pow(Math.max(0.02, yMinG), 1 - i / 72);
        const fv = logMarginalPdf(yv);
        if (fv <= yMaxLive) ptsG.push([ax.px(yv), ax.py(fv)]);
      }
      if (ptsG.length >= 2) {
        g.path(ptsG, P.green, mix(3.8, 1.8, tMorphHump), intro * logGhostA, false, false, mix(10, 0, tMorphHump));
      }
    }

    // Weighted bounded hump y * (1/l) ln(l/y) (tames the singularity right down to 0 at y = 0!)
    if (tMorphHump > 0.01) {
      drawShadedUnderCurve(g, ax, weightedLogPdf, 0, 1.0, P.gold, {
        fillAlpha: 0.26 * tMorphHump,
        a: tMorphHump,
        steps: 80,
      });
      drawCurve2D(g, ax, weightedLogPdf, {
        xMin: 0,
        xMax: 1.0,
        color: P.gold,
        st: 4.0,
        a: tMorphHump,
        t: tMorphHump,
        glow: 12,
        steps: 100,
      });
      g.tex(`\\text{Area} = \\textcolor{${P.gold}}{\\mathbb{E}[Y]}`, ax.px(0.39), ax.py(0.14), 26, 'formula', {
        color: P.white,
        a: clamp((tMorphHump - 0.3) * 2),
        glow: 8,
      });
    }

    // Vanishing boundary endpoints at BOTH y = 0 and y = l (SEG 09)
    if (tCrush > 0.01) {
      drawRing(g, ax.px(0), ax.py(0), 12, P.cyan, {st: 2.6, a: tCrush, glow: 10});
      drawRing(g, ax.px(1), ax.py(0), 12, P.cyan, {st: 2.6, a: tCrush, glow: 10});
      safeText(g, '0 at both ends!', 505, 782, 22, 'anchor', {
        color: P.lightCyan,
        a: tCrush,
        weight: 700,
      });
    }

    // Radiant Golden Center-of-Gravity Fulcrum rising at y = l/4! (SEG 10)
    if (tFulcrum > 0.01) {
      const sxQ = ax.px(0.25);
      const syTop = ax.py(weightedLogPdf(0.25));
      g.line([sxQ, ax.y0, sxQ, syTop], P.gold, 2.8, tFulcrum * 0.92, false, true, true, 10);
      drawGlowDot(g, sxQ, syTop, 7, P.gold, {a: tFulcrum, glow: 14, main: true});
      const tipY = mix(ax.y0 + 26, ax.y0 + 4, tFulcrum);
      drawFulcrum(g, sxQ, tipY, 15, 22, P.gold, tFulcrum, 12);
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y] = \\ell/4}`, sxQ + 148, ax.y1 + 26, 28, 'formula', {
        a: tFulcrum,
        glow: 12,
      });
      drawCalloutArc(g, [sxQ + 72, ax.y1 + 48], [sxQ + 6, syTop - 10], {
        bend: 0.22,
        color: P.gold,
        st: 2.2,
        a: tFulcrum * 0.88,
        t: tFulcrum,
        arrow: true,
        glow: 8,
      });
    }

    // Center vertical divider
    g.line([930, 155, 930, 825], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE (x in [975, 1850], center rCx = 1410): Clean Integration by Parts Cascade
    const rCx = 1410;

    // Step 1: Integral Definition -> Factor 1/l & Highlight u, dv (phaseSwap!)
    if (tDefInt > 0.01 && eq1Out > 0.005) {
      g.tex(
        `\\mathbb{E}[Y] = \\int_0^{\\ell} y \\cdot \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right) dy`,
        rCx,
        204,
        34,
        'formula',
        {color: P.white, a: clamp(tDefInt * 1.4) * eq1Out, write: tDefInt, glow: 8},
      );
    }
    if (eq2In > 0.005) {
      g.tex(
        `\\mathbb{E}[Y] = \\frac{1}{\\ell} \\int_0^{\\ell} \\textcolor{${P.cyan}}{\\ln\\!\\left(\\frac{\\ell}{y}\\right)} \\cdot \\textcolor{${P.green}}{y\\,dy}`,
        rCx,
        204,
        34,
        'formula',
        {color: P.white, a: eq2In, glow: 10},
      );
    }

    // Step 2: Clean Booktabs Integration-by-Parts Substitution Table (ZERO boxes!)
    if (tChooseU > 0.01) {
      drawVelvetRule(g, 1020, 1800, 272, P.gloss, {a: tChooseU * 0.52, glow: 0});
      g.tex(`\\textcolor{${P.cyan}}{u = \\ln\\!\\left(\\frac{\\ell}{y}\\right)}`, 1215, 326, 29, 'formula', {
        a: clamp(tChooseU * 1.4),
        write: tChooseU,
        glow: 8,
      });
    }
    if (tChooseDv > 0.01) {
      g.tex(`\\textcolor{${P.green}}{dv = y\\,dy}`, 1610, 326, 29, 'formula', {
        a: clamp(tChooseDv * 1.4),
        write: tChooseDv,
        glow: 8,
      });
    }
    if (tDu > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{du = -\\frac{1}{y}\\,dy}`, 1215, 412, 29, 'formula', {
        a: clamp(tDu * 1.4),
        write: tDu,
        glow: 8,
      });
    }
    if (tV > 0.01) {
      g.tex(`\\textcolor{${P.green}}{v = \\frac{y^2}{2}}`, 1610, 412, 29, 'formula', {
        a: clamp(tV * 1.4),
        write: tV,
        glow: 8,
      });
      drawVelvetRule(g, 1020, 1800, 464, P.gloss, {a: tV * 0.52, glow: 0});
    }

    // Step 3: Antiderivative [ (y^2/(2l)) ln(l/y) + y^2/(4l) ]_0^l
    if (tAntiParts > 0.01) {
      g.tex(
        `= \\left[\\,\\textcolor{${P.cyan}}{\\frac{y^2}{2\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right)} + \\textcolor{${P.gold}}{\\frac{y^2}{4\\ell}}\\,\\right]_0^{\\ell}`,
        rCx,
        546,
        36,
        'formula',
        {color: P.white, a: clamp(tAntiParts * 1.4), write: tAntiParts, glow: 8},
      );
    }

    // Boundary log term cancellation (strictly over the cyan log term, zero overlap on '=' or '[')
    if (tCrush > 0.01) {
      const cX0 = 1288;
      const cX1 = mix(cX0, 1456, tCrush);
      g.line([cX0, 574, cX1, 518], P.coral, 3.0, tCrush * 0.92, false, false, false, 8);
      g.tex(`\\textcolor{${P.coral}}{0 - 0 = 0}`, 1372, 626, 24, 'formula', {
        a: tCrush,
        glow: 8,
      });
    }

    // Step 4: Radiant Golden Gem E[Y] = l^2 / (4l) = l / 4 (open booktabs gold band!)
    if (tFinalGem > 0.01) {
      drawPolyStrip(g, 1060, 680, 1760, 804, {
        fill: P.gold,
        fillAlpha: mix(0.09, 0.16, tFulcrum) * tFinalGem,
        st: 0,
        a: tFinalGem,
      });
      drawVelvetRule(g, 1060, 1760, 678, P.gold, {a: tFinalGem * 0.88, double: true, glow: 10});
      drawVelvetRule(g, 1060, 1760, 806, P.gold, {a: tFinalGem * 0.88, glow: 10});
      g.tex(
        `\\mathbb{E}[Y] = \\frac{\\ell^2}{4\\ell} = \\textcolor{${P.gold}}{\\frac{\\ell}{4}}`,
        rCx,
        742,
        46,
        'formula',
        {color: P.white, a: clamp(tFinalGem * 1.4), write: tFinalGem, glow: 14},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s46: QUESTION HOLD #3 (holdFrames = 180 = 3.0s)
  // "Does Reasoning on the Average Always Work?"
  // - Clocks strictly frozen via bLock at freezeF = row.frames - 15 (3122)
  // - ZERO b.t references, ZERO spoiling of (A) vs (B)
  // - Spotless #000000 clearance in (880..1040, 770..885) around (960, 843)!
  // --------------------------------------------------------------------------
  s46_reasoning_average_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3122: all visual state locked bit-identical across holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.45);
    const tStick0 = onAt(bLock, 1192, 56); // "break[1192] a stick of length l[1243]"
    const tStick1 = onAt(bLock, 1352, 64); // "on average[1366] you keep l/2[1439]"
    const tStick2 = onAt(bLock, 1656, 68); // "on average[1664] you keep half again[1724] ... l/4[1980]"
    const tTwoSec = onAt(bLock, 1998, 48); // "two[2016] seconds[2034] flat[2053]"
    const tName = onAt(bLock, 2312, 56); // "reasoning[2312] on the average[2365]"
    const tPlugEq = onAt(bLock, 2412, 76); // "plugging[2412] E[X] directly into a formula[2528]"
    const tPause = onAt(bLock, 2596, 48); // "Pause[2596] for three seconds[2642]"
    const tQuestion = onAt(bLock, 2775, 56); // phaseSwap -> h2In rises at 2806 ("does[2810] reasoning...")
    const tOptA = onAt(bLock, 2888, 52); // "always[2888] yield exact expectation" (settles 2940 << 3122)
    const tOptB = onAt(bLock, 2990, 52); // "every[3037] function" (settles 3042 << 3122)

    const [h1Out, h2In] = phaseSwap(tQuestion);

    // Top Hero Header (y = 78, far above countdown zone)
    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\text{The Tempting Shortcut: }\\; \\textcolor{${P.gold}}{\\mathbb{E}[Y] = \\frac{\\ell}{4}}`,
        960,
        78,
        38,
        'formula',
        {color: P.white, a: intro * h1Out, glow: 10},
      );
    }
    if (h2In > 0.005) {
      g.tex(
        `\\text{Does }\\; \\textcolor{${P.gold}}{\\mathbb{E}[g(X)] = g\\bigl(\\mathbb{E}[X]\\bigr)} \\;\\text{ Always Hold?}`,
        960,
        78,
        38,
        'formula',
        {color: P.white, a: h2In, glow: 12},
      );
    }

    // LEFT STAGE (x in [120, 880], y in [165, 620]): Physical 3-Stick Halving Cascade
    const sx0 = 155;
    const fullW = 640;

    // Gentle intro silhouette of the l/4 result before shortcut stick cascade starts
    const introEchoOut = offAt(bLock, 1130, 48);
    if (intro > 0.01 && introEchoOut > 0.01) {
      drawStickRod(g, sx0, sx0 + fullW, 380, 12, P.purple, intro * introEchoOut * 0.45, {glow: 6});
      drawStickRod(g, sx0, sx0 + fullW * 0.25, 380, 12, P.gold, intro * introEchoOut * 0.96, {glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y] = \\frac{\\ell}{4}}`, sx0 + fullW * 0.5, 456, 36, 'formula', {
        a: intro * introEchoOut,
        glow: 10,
      });
    }

    // Stick 0: Original length l
    if (tStick0 > 0.01) {
      drawStickRod(g, sx0, sx0 + fullW, 232, 12, P.white, tStick0 * 0.92, {glow: 8, fillAlpha: 0.18});
      drawBrace(g, sx0, sx0 + fullW, 212, {dir: 'up', depth: 13, color: P.lightCyan, st: 2.0, a: tStick0, glow: 6});
      g.tex(`\\textcolor{${P.lightCyan}}{\\ell}`, sx0 + fullW * 0.5, 174, 28, 'formula', {a: tStick0, glow: 6});
    }

    // Stick 1: First random break -> average length l/2
    if (tStick1 > 0.01) {
      const midX = sx0 + fullW * 0.5;
      drawCalloutArc(g, [sx0 + fullW * 0.72, 250], [midX + 18, 364], {
        bend: -0.22,
        color: P.gold,
        st: 2.4,
        a: tStick1 * 0.9,
        t: tStick1,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{\\times\\tfrac{1}{2}}`, sx0 + fullW * 0.72, 312, 24, 'formula', {a: tStick1, glow: 8});

      // Discarded right half ghost
      drawPolyStrip(g, midX, 364, sx0 + fullW, 386, {fill: P.axis, fillAlpha: 0.12 * tStick1, a: tStick1});
      g.line([midX, 356, midX, 394], P.cyan, 2.4, tStick1, false, false, true);
      // Surviving average half [0, l/2]
      drawStickRod(g, sx0, midX, 375, 12, P.cyan, tStick1 * 0.96, {glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X] = \\frac{\\ell}{2}}`, midX + 150, 375, 28, 'formula', {
        a: tStick1,
        glow: 8,
      });
    }

    // Stick 2: Second random break -> average length l/4
    if (tStick2 > 0.01) {
      const qX = sx0 + fullW * 0.25;
      const midX = sx0 + fullW * 0.5;
      drawCalloutArc(g, [sx0 + fullW * 0.38, 394], [qX + 14, 506], {
        bend: -0.24,
        color: P.gold,
        st: 2.4,
        a: tStick2 * 0.9,
        t: tStick2,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{\\times\\tfrac{1}{2}}`, sx0 + fullW * 0.43, 454, 24, 'formula', {a: tStick2, glow: 8});

      drawPolyStrip(g, qX, 506, midX, 528, {fill: P.axis, fillAlpha: 0.12 * tStick2, a: tStick2});
      g.line([qX, 498, qX, 536], P.gold, 2.4, tStick2, false, false, true);
      drawStickRod(g, sx0, qX, 517, 12, P.gold, tStick2 * 0.98, {glow: 12});
      g.tex(`\\frac{1}{2}\\cdot\\frac{\\ell}{2} = \\textcolor{${P.gold}}{\\frac{\\ell}{4}}`, midX + 125, 517, 30, 'formula', {
        color: P.white,
        a: tStick2,
        glow: 10,
      });
    }

    if (tTwoSec > 0.01) {
      safeText(g, 'Half of a Half  —  Two Seconds Flat!', 475, 594, 22, 'anchor', {
        color: P.gold,
        a: tTwoSec,
        weight: 700,
      });
    }

    // Center divider stopping strictly at y = 615 (massive 155px clearance above y = 770 timer zone!)
    g.line([960, 170, 960, 615], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE (x in [1020, 1820], center 1420, y in [170, 615]): Reasoning on the Average
    const rCx = 1420;

    if (tName > 0.01) {
      safeText(g, 'Reasoning on the Average', rCx, 214, 27, 'anchor', {
        color: P.gold,
        a: tName,
        weight: 700,
      });
      drawVelvetRule(g, 1140, 1700, 248, P.gloss, {a: tName * 0.55, glow: 0});
    }

    if (tPlugEq > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathbb{E}[g(X)]} \\;\\stackrel{?}{=}\\; \\textcolor{${P.gold}}{g\\bigl(\\mathbb{E}[X]\\bigr)}`,
        rCx,
        368,
        46,
        'formula',
        {color: P.white, a: clamp(tPlugEq * 1.4), write: tPlugEq, glow: 12},
      );
      safeText(g, 'Mean of outputs', 1245, 456, 21, 'anchor', {color: P.cyan, a: tPlugEq * 0.94, weight: 700});
      safeText(g, 'Output of mean', 1595, 456, 21, 'anchor', {color: P.gold, a: tPlugEq * 0.94, weight: 700});
    }

    if (tPause > 0.01) {
      safeText(g, 'Pause 3s  ·  Test Your Instincts', rCx, 548, 22, 'anchor', {
        color: P.gloss,
        a: tPause * 0.94,
        weight: 700,
      });
    }

    // BALANCED UNSPOILED OPTIONS — Open 3B1B velvet bands + circular letter rings (ZERO boxes, spotless timer zone!)
    // Option A sits strictly inside x in [210, 740], y in [674, 754]
    if (tOptA > 0.01) {
      drawPolyStrip(g, 215, 680, 735, 748, {
        fill: P.cyan,
        fillAlpha: 0.08 * tOptA,
        st: 0,
        a: tOptA,
      });
      drawVelvetRule(g, 215, 735, 678, P.cyan, {a: tOptA * 0.78, glow: 6});
      drawVelvetRule(g, 215, 735, 750, P.cyan, {a: tOptA * 0.78, glow: 6});
      drawRing(g, 286, 714, 21, P.cyan, {st: 2.2, a: tOptA * 0.92, glow: 8});
      safeText(g, 'A', 286, 714, 24, 'anchor', {color: P.cyan, a: tOptA, weight: 700});
      safeText(g, 'Yes — Always Exact', 514, 714, 26, 'anchor', {
        color: P.white,
        a: tOptA,
        weight: 700,
      });
    }

    // Option B sits strictly inside x in [1180, 1710], y in [674, 754]
    if (tOptB > 0.01) {
      drawPolyStrip(g, 1185, 680, 1705, 748, {
        fill: P.cyan,
        fillAlpha: 0.08 * tOptB,
        st: 0,
        a: tOptB,
      });
      drawVelvetRule(g, 1185, 1705, 678, P.cyan, {a: tOptB * 0.78, glow: 6});
      drawVelvetRule(g, 1185, 1705, 750, P.cyan, {a: tOptB * 0.78, glow: 6});
      drawRing(g, 1256, 714, 21, P.cyan, {st: 2.2, a: tOptB * 0.92, glow: 8});
      safeText(g, 'B', 1256, 714, 24, 'anchor', {color: P.cyan, a: tOptB, weight: 700});
      safeText(g, 'No — Can Fail', 1484, 714, 26, 'anchor', {
        color: P.white,
        a: tOptB,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s47: Why Linearity Saved Us — and Tsitsiklis's Closing Nonlinearity Warning
  // Top: Emerald checkmark locking "(B) No — Linearity Saved Us!"
  // Left: Straight emerald ramp E[Y|X] = (1/2)X showing exact midpoint match
  //       E[Y] = (1/2)E[X] = l/4.
  // Right: Convex coral parabola g(x) = x^2 (with brief 1/x echo) displaying
  //        the secant chord strictly above the curve: E[X^2] > (E[X])^2!
  // --------------------------------------------------------------------------
  s47_linearity_warning: (g, b) => {
    const intro = b.intro(0.5);
    const tVerdict = onAt(b, 72, 56); // "emphatic[72] no[110]"
    const tRidge = onAt(b, 754, 68); // "straight[799] ridge[818]"
    const tCondEq = onAt(b, 1027, 68); // "E[Y | X] = (1/2) X[1208]"
    const tLinMatch = onAt(b, 1418, 84); // "strictly[1418] linear[1444] ... passes through linear maps[1688]"
    const tIterated = onAt(b, 1792, 82); // "iterated[1792] expectations ... (1/2)(l/2) = l/4[2191]"
    const tLinRule = onAt(b, 2263, 56); // "Linearity[2263] alone saved[2316] the shortcut"
    const tNonlin = onAt(b, 2532, 74); // "bends[2562] into a nonlinear[2614] curve[2647]"
    const tInvGhost = onAt(b, 2946, 56) * offAt(b, 3090, 44); // brief "1/X[2953..2996]" ghost curve
    const tNeq = onAt(b, 3108, 72); // "E[g(X)] != g(E[X])[3281]"
    const tJensen = onAt(b, 3340, 84); // "positive[3370] variance[3398] ... E[X^2] > (E[X])^2[3646]"
    const tVigilant = onAt(b, 3710, 64); // "Stay[3710] vigilant whenever a formula curves[3809]" (finishes 3774 <= 3834)

    // Top Hero Resolution Verdict
    if (tVerdict > 0.01) {
      drawCheckmark(g, 686, 72, 16, P.green, tVerdict, 12);
      safeText(g, '(B)  No — Linearity Saved Us!', 985, 72, 34, 'anchor', {
        color: P.green,
        a: tVerdict,
        weight: 700,
      });
      drawVelvetRule(g, 420, 1500, 110, P.gloss, {a: tVerdict * 0.45, glow: 0});
    }

    // ========================================================================
    // LEFT STAGE: Linear Ramp E[Y | X] = (1/2) X — Midpoint Matches Exactly!
    // ========================================================================
    const axL = createAxes2D({
      x0: 175,
      x1: 845,
      y0: 590,
      y1: 230,
      xRange: [0, 1.1],
      yRange: [0, 0.72],
    });

    if (tRidge > 0.01) {
      safeText(g, 'Linear Map:  Shortcut Exact', 510, 162, 24, 'anchor', {
        color: P.green,
        a: tRidge,
        weight: 700,
      });
      drawAxes2D(g, axL, {a: tRidge * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 26, axL.y0, 24, 'formula', {a: tRidge * 0.92});
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[Y\\mid X]}`, axL.x0 + 50, axL.y1 - 24, 22, 'formula', {a: tRidge * 0.92});

      // Straight emerald line g(x) = 0.5 x
      drawCurve2D(g, axL, (x) => 0.5 * x, {
        xMin: 0,
        xMax: 1.0,
        color: P.green,
        st: 4.2,
        a: tRidge,
        t: tRidge,
        glow: 12,
        steps: 40,
      });
    }

    if (tCondEq > 0.01) {
      g.tex(`\\textcolor{${P.green}}{g(x) = \\frac{1}{2}x}`, axL.px(0.84), axL.py(0.56), 26, 'formula', {
        a: clamp(tCondEq * 1.4),
        write: tCondEq,
        glow: 8,
      });
    }

    // Two symmetric x-samples (0.2, 0.8) -> outputs (0.1, 0.4) -> midpoint lands dead-on (0.5, 0.25)!
    if (tLinMatch > 0.01) {
      const x1 = 0.2;
      const x2 = 0.8;
      const xm = 0.5;
      for (const xv of [x1, x2]) {
        const yv = 0.5 * xv;
        const sx = axL.px(xv);
        const sy = axL.py(yv);
        g.line([sx, axL.y0, sx, sy], P.cyan, 1.8, tLinMatch * 0.65, false, false, true);
        g.line([sx, sy, axL.x0, sy], P.green, 1.8, tLinMatch * 0.65, false, false, true);
        drawGlowDot(g, sx, sy, 6, P.cyan, {a: tLinMatch, glow: 10});
        drawGlowDot(g, sx, axL.y0, 5, P.cyan, {a: tLinMatch, glow: 6});
        drawGlowDot(g, axL.x0, sy, 5, P.green, {a: tLinMatch, glow: 6});
      }

      // Midpoint E[X] = l/2 -> E[Y] = l/4 lies RIGHT ON the straight line!
      const sxM = axL.px(xm);
      const syM = axL.py(0.25);
      g.line([sxM, axL.y0, sxM, syM], P.gold, 2.6, tLinMatch * 0.94, false, true, true, 8);
      g.line([sxM, syM, axL.x0, syM], P.gold, 2.6, tLinMatch * 0.94, false, true, true, 8);
      drawRing(g, sxM, syM, 14, P.gold, {st: 2.8, a: tLinMatch, glow: 12});
      drawGlowDot(g, sxM, syM, 6.5, P.gold, {a: tLinMatch, glow: 14, main: true});
      drawCheckmark(g, sxM + 42, syM - 28, 12, P.green, tLinMatch, 10);

      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]=\\tfrac{\\ell}{2}}`, sxM, axL.y0 + 30, 22, 'formula', {
        a: tLinMatch,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{\\ell}{4}}`, axL.x0 - 28, syM, 24, 'formula', {
        a: tLinMatch,
        glow: 8,
      });
    }

    // Bottom-Left Equations (y = 708, y = 790)
    if (tIterated > 0.01) {
      g.tex(
        `\\mathbb{E}[Y] = \\tfrac{1}{2}\\mathbb{E}[X] = \\tfrac{1}{2}\\!\\left(\\tfrac{\\ell}{2}\\right) = \\textcolor{${P.gold}}{\\frac{\\ell}{4}}`,
        510,
        706,
        30,
        'formula',
        {color: P.white, a: clamp(tIterated * 1.4), write: tIterated, glow: 10},
      );
    }
    if (tLinRule > 0.01) {
      drawPolyStrip(g, 200, 758, 820, 822, {
        fill: P.green,
        fillAlpha: 0.10 * tLinRule,
        st: 0,
        a: tLinRule,
      });
      drawVelvetRule(g, 200, 820, 756, P.green, {a: tLinRule * 0.85, glow: 8});
      drawVelvetRule(g, 200, 820, 824, P.green, {a: tLinRule * 0.85, glow: 8});
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[aX + b] = a\\,\\mathbb{E}[X] + b}`,
        510,
        790,
        27,
        'formula',
        {a: tLinRule, glow: 8},
      );
    }

    // Vertical Center Divider
    g.line([960, 150, 960, 830], P.axis, 1.3, intro * 0.44, false, false, true);

    // ========================================================================
    // RIGHT STAGE: Nonlinear Convex Curve g(x) = x^2 — Visible Jensen Gap!
    // ========================================================================
    const axR = createAxes2D({
      x0: 1085,
      x1: 1765,
      y0: 590,
      y1: 230,
      xRange: [0, 2.15],
      yRange: [0, 4.1],
    });

    if (tNonlin > 0.01) {
      safeText(g, 'Nonlinear Curve:  Shortcut Fails!', 1425, 162, 24, 'anchor', {
        color: P.coral,
        a: tNonlin,
        weight: 700,
      });
      drawAxes2D(g, axR, {a: tNonlin * 0.92, xTicks: [], yTicks: [], gridAlpha: 0, axisColor: P.gloss});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axR.x1 + 26, axR.y0, 24, 'formula', {a: tNonlin * 0.92});
      g.tex(`\\textcolor{${P.coral}}{g(x)}`, axR.x0 + 26, axR.y1 - 24, 24, 'formula', {a: tNonlin * 0.92});

      // Brief hyperbola 1/x ghost during SEG 09 mention of "1/X or X^2"
      if (tInvGhost > 0.01) {
        drawCurve2D(g, axR, (x) => 1 / Math.max(0.26, x), {
          xMin: 0.27,
          xMax: 2.0,
          color: P.purple,
          st: 2.4,
          a: tInvGhost * 0.72,
          dashed: true,
          glow: 6,
          steps: 56,
        });
        g.tex(`1/x`, axR.px(0.46), axR.py(2.85), 22, 'formula', {color: P.purple, a: tInvGhost * 0.85});
      }

      // Bold Convex Coral Parabola g(x) = x^2
      drawCurve2D(g, axR, (x) => x * x, {
        xMin: 0,
        xMax: 1.98,
        color: P.coral,
        st: 4.2,
        a: tNonlin,
        t: tNonlin,
        glow: 12,
        steps: 80,
      });
      g.tex(`\\textcolor{${P.coral}}{g(x) = x^2}`, axR.px(1.42), axR.py(3.64), 26, 'formula', {
        a: tNonlin,
        glow: 8,
      });
    }

    // Secant Chord & Jensen Gap: x1 = 0.2 (y = 0.04), x2 = 1.8 (y = 3.24) -> midpoint x = 1.0:
    //   Curve height g(E[X]) = 1.00   vs   Chord height E[X^2] = 1.64  (huge 0.64 vertical gap!)
    if (tJensen > 0.01) {
      const p1: Point = [axR.px(0.2), axR.py(0.04)];
      const p2: Point = [axR.px(1.8), axR.py(3.24)];
      const sxMid = axR.px(1.0);
      const syCurve = axR.py(1.0);
      const syChord = axR.py(1.64);

      // Dashed vertical guides at x1, x2, and E[X] = 1.0
      g.line([p1[0], axR.y0, p1[0], p1[1]], P.cyan, 1.6, tJensen * 0.55, false, false, true);
      g.line([p2[0], axR.y0, p2[0], p2[1]], P.cyan, 1.6, tJensen * 0.55, false, false, true);
      g.line([sxMid, axR.y0, sxMid, syChord], P.gloss, 1.8, tJensen * 0.65, false, false, true);

      // Luminous White/Gold Secant Chord strictly ABOVE the parabola!
      g.line([p1[0], p1[1], p2[0], p2[1]], P.gold, 2.8, tJensen * 0.92, false, true, false, 10);
      drawGlowDot(g, p1[0], p1[1], 6, P.cyan, {a: tJensen, glow: 8});
      drawGlowDot(g, p2[0], p2[1], 6, P.cyan, {a: tJensen, glow: 8});

      // Output of average: g(E[X]) = (E[X])^2 on the curve (cyan)
      drawGlowDot(g, sxMid, syCurve, 7, P.cyan, {a: tJensen, glow: 12, main: true});
      // Average of outputs: E[X^2] on the secant chord above (gold)
      drawGlowDot(g, sxMid, syChord, 7.5, P.gold, {a: tJensen, glow: 14, main: true});

      // Glowing Coral Vertical Jensen Gap Arrow between (E[X])^2 and E[X^2]!
      g.line([sxMid, syCurve - 6, sxMid, syChord + 6], P.coral, 4.4, tJensen, true, true, false, 14);
      drawCross(g, sxMid - 28, (syCurve + syChord) * 0.5, 9, P.coral, {st: 2.6, a: tJensen, glow: 8});

      // Horizontal readouts cleanly to left/right without colliding with parabola
      g.line([sxMid, syChord, axR.x0, syChord], P.gold, 1.8, tJensen * 0.72, false, false, true);
      g.line([sxMid, syCurve, axR.x0, syCurve], P.cyan, 1.8, tJensen * 0.72, false, false, true);

      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X^2]}`, axR.x0 - 44, syChord, 22, 'formula', {a: tJensen, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{(\\mathbb{E}[X])^2}`, axR.x0 - 52, syCurve + 8, 20, 'formula', {a: tJensen, glow: 6});
      g.tex(`\\textcolor{${P.gloss}}{\\mathbb{E}[X]}`, sxMid, axR.y0 + 28, 22, 'formula', {a: tJensen});
      g.tex(`\\text{Gap} = \\operatorname{var}(X) > 0`, axR.px(1.42), axR.py(0.58), 20, 'formula', {
        color: P.coral,
        a: tJensen,
        glow: 8,
      });
      drawCalloutArc(g, [axR.px(1.22), axR.py(0.74)], [sxMid + 12, (syCurve + syChord) * 0.5 + 4], {
        bend: -0.22,
        color: P.coral,
        st: 1.8,
        a: tJensen * 0.85,
        t: tJensen,
        arrow: true,
        glow: 6,
      });
    }

    // Bottom-Right Warning Equations (y = 706, y = 790)
    if (tNeq > 0.01) {
      g.tex(
        `\\textcolor{${P.coral}}{\\mathbb{E}[g(X)] \\;\\neq\\; g\\bigl(\\mathbb{E}[X]\\bigr)}`,
        1425,
        706,
        32,
        'formula',
        {a: clamp(tNeq * 1.4), write: tNeq, glow: 10},
      );
    }
    if (tJensen > 0.01) {
      drawPolyStrip(g, 1080, 758, 1770, 822, {
        fill: P.coral,
        fillAlpha: mix(0.09, 0.16, tVigilant) * tJensen,
        st: 0,
        a: tJensen,
      });
      drawVelvetRule(g, 1080, 1770, 756, P.coral, {a: tJensen * 0.85, glow: 8});
      drawVelvetRule(g, 1080, 1770, 824, P.coral, {a: tJensen * 0.85, glow: 8});
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[X^2] > \\bigl(\\mathbb{E}[X]\\bigr)^2} \\quad (\\operatorname{var}(X) > 0)`,
        1425,
        790,
        26,
        'formula',
        {color: P.white, a: tJensen, glow: 10},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s48: Lecture 9 Grand Finale Constellation (ZERO g.rect() boxes!)
  // Pure-geometry unified elliptical constellation uniting all 6 pillars of
  // 2D Continuous Probability around a luminous central core f_{X,Y}(x, y):
  //   1. Top-Left:     Mini cinema3d Joint PDF Surface & Volume
  //   2. Top-Right:    Marginal Strips (f_X, f_Y)
  //   3. Far-Right:    Continuous Independence (f_X * f_Y)
  //   4. Far-Left:     Buffon's Needle (2l / pi d) & Monte Carlo Cloud
  //   5. Bottom-Right: 3D Slice Conditioning (f_{Y|X} = f_{X,Y} / f_X)
  //   6. Bottom-Left:  The Broken Stick Triumph (1/(lx) -> log -> l/4)
  // All animations settle calmly by f = 4332 (<= 4393) before the 90f finale!
  // --------------------------------------------------------------------------
  s48_l09_grand_constellation: (g, b) => {
    const intro = b.intro(0.55);
    const tN1 = onAt(b, 660, 84); // "lifting[660] probability ... 3D ... joint density[907]"
    const tN2 = onAt(b, 1595, 84); // "Integrating[1595] along thin strips ... marginal densities[1740]"
    const tN3 = onAt(b, 2020, 84); // "factoring[2020] ... f_X times f_Y ... independence[2345]"
    const tN4 = onAt(b, 2473, 84); // "Buffon's[2506] needle 2l/(pi d) ... eight paper clips[2801]"
    const tMC = onAt(b, 2930, 64); // "Monte[2940] Carlo[2952] ... 100-dimensional integrals[3065]"
    const tN5 = onAt(b, 3200, 84); // "slicing[3200] ... renormalizing to area one ... conditioning[3515]"
    const tN6 = onAt(b, 3611, 84); // "Multiplication[3611] Rule ... Broken Stick[3746] triumph"
    const tN6Payoff = onAt(b, 4038, 72); // "logarithmic[4038] marginal ... exact mean l/4[4220]"
    const tUnify = onAt(b, 4244, 88); // "glowing[4296] Chapter[4338] Three[4358] map[4382]" (finishes 4332 <= 4393)

    const [coreLblOut, coreLblIn] = phaseSwap(tUnify);

    // Top Serene Header
    safeText(g, 'Lecture 9  ·  2D Continuous Probability Map', 960, 62, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    drawVelvetRule(g, 520, 1400, 96, P.gold, {a: intro * 0.55, glow: 8});

    // Clean Outer Constellation Perimeter Arcs (stop strictly at node rings — ZERO crossing over titles or formulas!)
    if (tUnify > 0.01) {
      // Top crown arc: Node 1 (440, 238, r=90) -> Node 2 (1480, 238, r=90)
      drawCalloutArc(g, [536, 206], [1384, 206], {
        bend: 0.12,
        color: P.gold,
        st: 2.0,
        a: tUnify * 0.58,
        t: tUnify,
        arrow: false,
        glow: 10,
      });
      // Bottom crown arc: Node 6 (575, 720, r=78) -> Node 5 (1345, 720, r=78)
      drawCalloutArc(g, [658, 744], [1262, 744], {
        bend: -0.10,
        color: P.gold,
        st: 2.0,
        a: tUnify * 0.58,
        t: tUnify,
        arrow: false,
        glow: 10,
      });
      // Left outer sweep: Node 1 -> Node 4 (strictly outside both rings and labels!)
      drawCalloutArc(g, [354, 266], [238, 412], {
        bend: 0.16,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.48,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Right outer sweep: Node 2 -> Node 3
      drawCalloutArc(g, [1566, 266], [1682, 412], {
        bend: -0.16,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.48,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Lower-left sweep: Node 4 -> Node 6
      drawCalloutArc(g, [310, 578], [496, 718], {
        bend: -0.12,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.48,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Lower-right sweep: Node 3 -> Node 5
      drawCalloutArc(g, [1610, 578], [1424, 718], {
        bend: 0.12,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.48,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
    }

    // ========================================================================
    // CENTRAL RADIANT CORE: f_{X,Y}(x, y) at (960, 446)
    // ========================================================================
    const cX = 960;
    const cY = 446;
    const coreDisk = circlePoints(cX, cY, 108, 108, 56);
    g.poly(coreDisk, {fill: P.purple, fillAlpha: mix(0.10, 0.16, tUnify), a: intro, st: 0, main: false});
    drawRing(g, cX, cY, 108, P.gold, {st: 2.8, a: intro * 0.92, glow: 14});
    drawRing(g, cX, cY, 124, P.cyan, {st: 1.3, a: intro * mix(0.42, 0.78, tUnify), glow: 8});
    g.tex(`\\textcolor{${P.gold}}{f_{X,Y}(x, y)}`, cX, cY - 14, 34, 'formula', {a: intro, glow: 12});

    if (intro > 0.005 && coreLblOut > 0.005) {
      safeText(g, '2D Continuous', cX, cY + 34, 21, 'anchor', {
        color: P.lightCyan,
        a: intro * coreLblOut * 0.94,
        weight: 700,
      });
    }
    if (coreLblIn > 0.005) {
      safeText(g, 'Chapter 3 Map', cX, cY + 34, 21, 'anchor', {
        color: P.gold,
        a: coreLblIn,
        weight: 700,
      });
    }

    // ========================================================================
    // NODE 1 (Top-Left · 440, 238): Mini cinema3d Joint PDF Surface & Volume
    // ========================================================================
    if (tN1 > 0.01) {
      const nX = 440;
      const nY = 238;
      drawCalloutArc(g, [cX - 96, cY - 58], [nX + 112, nY + 36], {
        bend: 0.16,
        color: P.cyan,
        st: 2.2,
        a: tN1 * 0.82,
        t: tN1,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 90, P.cyan, {st: 2.0, a: tN1 * 0.65, glow: 10});
      g.poly(circlePoints(nX, nY, 90, 90, 44), {fill: P.cyan, fillAlpha: 0.06 * tN1, a: tN1, st: 0, main: false});

      // Mini 3D Bivariate Gaussian Hill via cinema3d (static yaw/pitch -> 0 hard-cut / 0 shimmer!)
      const cam1 = makeCam3D({
        yaw: -0.68,
        pitch: 0.48,
        dist: 5.4,
        cx: nX,
        cy: nY + 6,
        scale: 280,
        target: [0, 0, 0.35],
      });
      drawGrid3D(g, cam1, {
        xRange: [-1.1, 1.1],
        yRange: [-1.1, 1.1],
        stepX: 0.55,
        stepY: 0.55,
        color: P.blue,
        borderColor: P.cyan,
        a: tN1 * 0.28,
        borderAlpha: tN1 * 0.65,
        st: 0.9,
      });
      drawSurface3D(
        g,
        cam1,
        (u, v) => 1.05 * Math.exp(-1.15 * (u * u + v * v)),
        [-1.05, 1.05],
        [-1.05, 1.05],
        {
          nu: 10,
          nv: 10,
          color: P.cyan,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.55,
          a: tN1 * 0.72,
          yMaxScreen: 340,
        },
      );

      safeText(g, 'Joint PDF Volume', nX, 128, 22, 'anchor', {color: P.cyan, a: tN1, weight: 700});
      g.tex(`\\iint_S f_{X,Y}(x,y)\\,dx\\,dy = P(S)`, nX, 354, 22, 'formula', {
        color: P.white,
        a: clamp(tN1 * 1.4),
        write: tN1,
        glow: 6,
      });
    }

    // ========================================================================
    // NODE 2 (Top-Right · 1480, 238): Marginalization Strips (f_X, f_Y)
    // ========================================================================
    if (tN2 > 0.01) {
      const nX = 1480;
      const nY = 238;
      drawCalloutArc(g, [cX + 96, cY - 58], [nX - 112, nY + 36], {
        bend: -0.16,
        color: P.green,
        st: 2.2,
        a: tN2 * 0.82,
        t: tN2,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 90, P.green, {st: 2.0, a: tN2 * 0.65, glow: 10});
      g.poly(circlePoints(nX, nY, 90, 90, 44), {fill: P.green, fillAlpha: 0.06 * tN2, a: tN2, st: 0, main: false});

      // Mini contour rings + glowing vertical integration strip + mini marginal bell beneath
      drawRing(g, nX, nY - 12, 46, P.purple, {st: 1.4, a: tN2 * 0.55, glow: 4});
      drawRing(g, nX, nY - 12, 26, P.purple, {st: 1.6, a: tN2 * 0.75, glow: 6});
      drawPolyStrip(g, nX + 8, nY - 62, nX + 22, nY + 36, {
        fill: P.green,
        line: P.green,
        fillAlpha: 0.34,
        st: 1.6,
        a: tN2,
        glow: 8,
      });
      // Mini 1D marginal curve below strip
      const mPts: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = (i / 28) * 2 - 1;
        mPts.push([nX + u * 54, nY + 62 - 22 * Math.exp(-3.2 * u * u)]);
      }
      g.path(mPts, P.green, 2.6, tN2 * 0.96, false, false, 8);
      drawGlowDot(g, nX + 15, nY + 62 - 22 * Math.exp(-3.2 * 0.08), 4.5, P.gold, {a: tN2, glow: 10});

      safeText(g, 'Marginal Strips', nX, 128, 22, 'anchor', {color: P.green, a: tN2, weight: 700});
      g.tex(`f_X = \\int f_{X,Y}\\,dy,\\;\\; f_Y = \\int f_{X,Y}\\,dx`, nX, 354, 21, 'formula', {
        color: P.white,
        a: clamp(tN2 * 1.4),
        write: tN2,
        glow: 6,
      });
    }

    // ========================================================================
    // NODE 3 (Far-Right · 1665, 504): Continuous Independence f_{X,Y} = f_X f_Y
    // ========================================================================
    if (tN3 > 0.01) {
      const nX = 1665;
      const nY = 504;
      drawCalloutArc(g, [cX + 124, cY + 12], [nX - 96, nY - 6], {
        bend: -0.1,
        color: P.purple,
        st: 2.2,
        a: tN3 * 0.82,
        t: tN3,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 84, P.purple, {st: 2.0, a: tN3 * 0.68, glow: 10});
      g.poly(circlePoints(nX, nY, 84, 84, 44), {fill: P.purple, fillAlpha: 0.07 * tN3, a: tN3, st: 0, main: false});

      // Separable product mesh: horizontal & vertical orthogonal profile waves intersecting cleanly
      for (const dy of [-28, 0, 28]) {
        const sc = dy === 0 ? 1.0 : 0.55;
        const pts: Point[] = [];
        for (let i = 0; i <= 24; i++) {
          const u = (i / 24) * 2 - 1;
          pts.push([nX + u * 54, nY + dy - 18 * sc * Math.exp(-3.0 * u * u)]);
        }
        g.path(pts, P.cyan, dy === 0 ? 2.6 : 1.6, tN3 * (dy === 0 ? 0.95 : 0.55), false, false, dy === 0 ? 8 : 0);
      }
      for (const dx of [-26, 0, 26]) {
        g.line([nX + dx, nY - 42, nX + dx, nY + 42], P.gold, 1.4, tN3 * 0.45, false, false, true);
      }

      safeText(g, 'Independence', nX, 398, 22, 'anchor', {color: P.purple, a: tN3, weight: 700});
      g.tex(`f_{X,Y} = f_X(x)\\,f_Y(y)`, nX, 614, 22, 'formula', {
        color: P.white,
        a: clamp(tN3 * 1.4),
        write: tN3,
        glow: 6,
      });
    }

    // ========================================================================
    // NODE 4 (Far-Left · 255, 504): Buffon's Needle & Monte Carlo Integration
    // ========================================================================
    if (tN4 > 0.01) {
      const nX = 255;
      const nY = 504;
      drawCalloutArc(g, [cX - 124, cY + 12], [nX + 96, nY - 6], {
        bend: 0.1,
        color: P.gold,
        st: 2.2,
        a: tN4 * 0.82,
        t: tN4,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 84, P.gold, {st: 2.0, a: tN4 * 0.68, glow: 10});
      g.poly(circlePoints(nX, nY, 84, 84, 44), {fill: P.gold, fillAlpha: 0.06 * tN4, a: tN4, st: 0, main: false});

      // Mini parallel Buffon lines
      for (const dy of [-34, 0, 34]) {
        g.line([nX - 60, nY + dy, nX + 60, nY + dy], P.gloss, 1.4, tN4 * 0.62);
      }
      // Crossing golden needle + non-crossing cyan needle
      g.line([nX - 28, nY - 14, nX + 18, nY + 16], P.gold, 3.4, tN4 * 0.98, false, true, false, 12);
      drawGlowDot(g, nX - 7, nY, 4.5, P.white, {a: tN4, glow: 10});
      g.line([nX - 42, nY + 14, nX - 14, nY + 26], P.cyan, 2.4, tN4 * 0.82);

      // Monte Carlo random scatter constellation sparks (ignite on SEG 08)
      if (tMC > 0.01) {
        const mcPts: [number, number, string][] = [
          [28, -22, P.green],
          [42, 12, P.cyan],
          [-34, -46, P.gold],
          [12, 46, P.green],
          [46, -10, P.gold],
          [-46, -16, P.cyan],
          [22, 24, P.green],
          [-16, -28, P.gold],
        ];
        for (const [dx, dy, col] of mcPts) {
          drawGlowDot(g, nX + dx, nY + dy, 3.6, col, {a: tMC * 0.95, glow: 8});
        }
      }

      safeText(g, 'Buffon & Monte Carlo', nX, 398, 22, 'anchor', {color: P.gold, a: tN4, weight: 700});
      g.tex(`P(\\text{hit}) = \\frac{2\\ell}{\\pi d}`, nX, 614, 24, 'formula', {
        color: P.white,
        a: clamp(tN4 * 1.4),
        write: tN4,
        glow: 8,
      });
    }

    // ========================================================================
    // NODE 5 (Bottom-Right · 1345, 720): 3D Slice Conditioning & Renormalization
    // ========================================================================
    if (tN5 > 0.01) {
      const nX = 1345;
      const nY = 720;
      drawCalloutArc(g, [cX + 86, cY + 78], [nX - 96, nY - 46], {
        bend: 0.14,
        color: P.cyan,
        st: 2.2,
        a: tN5 * 0.82,
        t: tN5,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 78, P.cyan, {st: 2.0, a: tN5 * 0.68, glow: 10});
      g.poly(circlePoints(nX, nY, 78, 78, 44), {fill: P.cyan, fillAlpha: 0.06 * tN5, a: tN5, st: 0, main: false});

      // Raw low tail slice (dim cyan) -> renormalized tall golden unit-area spire!
      const rawSlice: Point[] = [];
      const renormSlice: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = (i / 28) * 2 - 1;
        const gVal = Math.exp(-4.5 * u * u);
        rawSlice.push([nX + u * 52, nY + 34 - 16 * gVal]);
        renormSlice.push([nX + u * 52, nY + 34 - 62 * gVal]);
      }
      g.line([nX - 54, nY + 34, nX + 54, nY + 34], P.gloss, 1.5, tN5 * 0.72);
      g.path(rawSlice, P.cyan, 1.8, tN5 * 0.52, false, true);
      g.poly([[nX - 52, nY + 34], ...renormSlice, [nX + 52, nY + 34]], {
        fill: P.gold,
        fillAlpha: 0.24,
        a: tN5,
        st: 0,
        main: false,
      });
      g.path(renormSlice, P.gold, 3.0, tN5 * 0.98, true, false, 10);
      g.line([nX, nY + 14, nX, nY - 22], P.white, 2.0, tN5 * 0.85, true);

      safeText(g, '3D Slice Conditioning', nX, 622, 22, 'anchor', {color: P.lightCyan, a: tN5, weight: 700});
      g.tex(`f_{Y|X}(y\\mid x) = \\frac{f_{X,Y}(x, y)}{f_X(x)}`, nX, 828, 22, 'formula', {
        color: P.white,
        a: clamp(tN5 * 1.4),
        write: tN5,
        glow: 6,
      });
    }

    // ========================================================================
    // NODE 6 (Bottom-Left · 575, 720): The Broken Stick Triumph (Sail -> Log -> l/4)
    // ========================================================================
    if (tN6 > 0.01) {
      const nX = 575;
      const nY = 720;
      drawCalloutArc(g, [cX - 86, cY + 78], [nX + 96, nY - 46], {
        bend: -0.14,
        color: P.gold,
        st: 2.2,
        a: tN6 * 0.82,
        t: tN6,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 78, P.gold, {st: 2.2, a: tN6 * 0.75, glow: 12});
      g.poly(circlePoints(nX, nY, 78, 78, 44), {fill: P.gold, fillAlpha: 0.07 * tN6, a: tN6, st: 0, main: false});

      // Mini 3D Sail Triangle + Emerald Log Spike + Golden Fulcrum inside Node 6!
      const sPts: Point[] = [
        [nX - 46, nY + 26],
        [nX + 46, nY + 26],
        [nX + 46, nY - 14],
      ];
      g.poly(sPts, {fill: P.purple, line: P.purple, fillAlpha: 0.28, st: 1.6, a: tN6, main: false});
      // Mini emerald log spike climbing along left edge + golden midpoint ridge y = x/2
      g.line([nX - 46, nY + 26, nX + 46, nY + 6], P.gold, 2.0, tN6 * 0.85, false, false, true, 6);
      const logPts: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const yv = Math.pow(0.05, 1 - u);
        logPts.push([mix(nX - 46, nX + 46, yv), nY + 26 - Math.min(62, Math.log(1 / yv) * 20)]);
      }
      g.path(logPts, P.green, 3.2, tN6 * 0.96, true, false, 10);
      drawFulcrum(g, nX - 23, nY + 28, 9, 13, P.gold, tN6Payoff * 0.98, 10);

      safeText(g, 'The Broken Stick', nX, 622, 22, 'anchor', {color: P.gold, a: tN6, weight: 700});
      g.tex(
        `\\frac{1}{\\ell x} \\;\\to\\; \\frac{1}{\\ell}\\ln\\!\\left(\\frac{\\ell}{y}\\right) \\;\\to\\; \\textcolor{${P.gold}}{\\frac{\\ell}{4}}`,
        nX,
        828,
        22,
        'formula',
        {color: P.white, a: clamp(tN6Payoff * 1.4), write: tN6Payoff, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
