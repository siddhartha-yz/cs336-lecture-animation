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
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Abramowitz & Stegun 7.1.26 error function approximation (max err < 1.5e-7). */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number, mu = 0, sigma = 1): number {
  return 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
}

/** Smooth filled region beneath a 2D curve using g.poly (zero g.rect() boxes). */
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
  }: {fillAlpha?: number; a?: number; steps?: number; lineColor?: string; lineWidth?: number} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? lineWidth : 0, main: false});
}

/** Axis-aligned quad polygon helper (uses g.poly, strictly zero g.rect() boxes). */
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

/** Evaluate a cubic Bezier point at parameter u in [0, 1]. */
function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const s = 1 - t;
  const x = s * s * s * p0[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * p1[0];
  const y = s * s * s * p0[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * p1[1];
  return [x, y];
}

/** Smooth ramp helper for arbitrary numeric frame (allows freezing clock cleanly on question holds). */
function rampAt(frame: number, startFrame: number, dur = 36): number {
  return ease((frame - startFrame) / Math.max(1, dur));
}

/**
 * Clean booktabs-style Standard Normal Phi(z) lookup table using g.booktabsRule + g.poly highlights.
 * Strictly zero g.rect() calls.
 */
function drawPhiBooktabsTable(
  g: Stage,
  {
    x0,
    y0,
    rows,
    cols,
    rowH = 56,
    labelColW = 104,
    colW = 126,
    a = 1,
    headerColHi = 0,
    headerRowHi = 0,
    targetRowIdx = -1,
    targetColIdx = -1,
    rowHi = 0,
    colHi = 0,
    cellHi = 0,
    cellColor = P.gold as string,
  }: {
    x0: number;
    y0: number;
    rows: readonly number[];
    cols: readonly number[];
    rowH?: number;
    labelColW?: number;
    colW?: number;
    a?: number;
    headerColHi?: number;
    headerRowHi?: number;
    targetRowIdx?: number;
    targetColIdx?: number;
    rowHi?: number;
    colHi?: number;
    cellHi?: number;
    cellColor?: string;
  },
): {tableW: number; tableH: number; cellCenter: Point | null} {
  const tableW = labelColW + cols.length * colW;
  const headerH = 54;
  const tableH = headerH + rows.length * rowH;
  if (a <= 0.01) return {tableW, tableH, cellCenter: null};

  const xRight = x0 + tableW;
  const yMid = y0 + headerH;
  const yBot = y0 + tableH;

  // Optional subtle highlight of the first-decimal (left) column & second-decimal (top) row
  if (headerColHi > 0.01) {
    drawPolyStrip(g, x0, yMid, x0 + labelColW, yBot, {
      fill: P.cyan,
      fillAlpha: 0.12 * headerColHi,
      a,
    });
  }
  if (headerRowHi > 0.01) {
    drawPolyStrip(g, x0 + labelColW, y0, xRight, yMid, {
      fill: P.green,
      fillAlpha: 0.12 * headerRowHi,
      a,
    });
  }

  // Active row scan band
  if (targetRowIdx >= 0 && rowHi > 0.01) {
    const ry0 = yMid + targetRowIdx * rowH + 3;
    const ry1 = ry0 + rowH - 6;
    drawPolyStrip(g, x0, ry0, xRight, ry1, {
      fill: P.cyan,
      fillAlpha: 0.18 * rowHi,
      a,
    });
  }

  // Active column scan band
  if (targetColIdx >= 0 && colHi > 0.01) {
    const cx0 = x0 + labelColW + targetColIdx * colW + 3;
    const cx1 = cx0 + colW - 6;
    drawPolyStrip(g, cx0, y0, cx1, yBot, {
      fill: P.gold,
      fillAlpha: 0.16 * colHi,
      a,
    });
  }

  // Active intersection cell glow (g.poly outline + luminous fill, zero g.rect())
  let cellCenter: Point | null = null;
  if (targetRowIdx >= 0 && targetColIdx >= 0) {
    const cx0 = x0 + labelColW + targetColIdx * colW + 4;
    const cx1 = cx0 + colW - 8;
    const ry0 = yMid + targetRowIdx * rowH + 4;
    const ry1 = ry0 + rowH - 8;
    cellCenter = [(cx0 + cx1) * 0.5, (ry0 + ry1) * 0.5];
    if (cellHi > 0.01) {
      drawPolyStrip(g, cx0, ry0, cx1, ry1, {
        fill: cellColor,
        line: cellColor,
        fillAlpha: 0.28 * cellHi,
        st: 2.6,
        a: a * cellHi,
        glow: 12,
        main: true,
      });
    }
  }

  // Crisp booktabs horizontal rules + single subtle vertical header divider
  g.booktabsRule(x0, xRight, y0, P.gloss, {a: a * 0.88, double: true});
  g.line([x0, yMid, xRight, yMid], P.gloss, 1.8, a * 0.78);
  g.booktabsRule(x0, xRight, yBot, P.gloss, {a: a * 0.88, double: true});
  g.line([x0 + labelColW, y0 + 4, x0 + labelColW, yBot - 4], P.axis, 1.4, a * 0.55);

  // Subtle horizontal hairlines between rows
  for (let r = 1; r < rows.length; r++) {
    const ry = yMid + r * rowH;
    g.line([x0, ry, xRight, ry], P.axis, 0.8, a * 0.24);
  }

  // Corner header "z"
  g.tex(`z`, x0 + labelColW * 0.5, y0 + headerH * 0.5, 25, 'formula', {
    color: P.gold,
    a: a * 0.96,
  });

  // Top column headers (.00, .01, ...)
  cols.forEach((cVal, ci) => {
    const cx = x0 + labelColW + (ci + 0.5) * colW;
    const cy = y0 + headerH * 0.5;
    const isTarget = ci === targetColIdx && colHi > 0.01;
    const lbl = `.${String(Math.round(cVal * 100)).padStart(2, '0')}`;
    if (isTarget) {
      const [aBase, aLit] = crossfade(colHi);
      if (aBase > 0.01) {
        safeText(g, lbl, cx, cy, 22, 'number', {color: P.gloss, a: a * aBase, font: 'mono', weight: 700});
      }
      if (aLit > 0.01) {
        safeText(g, lbl, cx, cy, 24, 'number', {color: P.gold, a: a * aLit, font: 'mono', weight: 700});
      }
    } else {
      safeText(g, lbl, cx, cy, 22, 'number', {
        color: headerRowHi > 0.3 ? P.green : P.gloss,
        a: a * 0.92,
        font: 'mono',
        weight: 700,
      });
    }
  });

  // Rows & numerical entries
  rows.forEach((rVal, ri) => {
    const ry = yMid + (ri + 0.5) * rowH;
    const isTargetRow = ri === targetRowIdx && rowHi > 0.01;
    const rLbl = rVal.toFixed(1);
    if (isTargetRow) {
      const [aBase, aLit] = crossfade(rowHi);
      if (aBase > 0.01) {
        safeText(g, rLbl, x0 + labelColW * 0.5, ry, 22, 'number', {
          color: P.lightCyan,
          a: a * aBase,
          font: 'mono',
          weight: 700,
        });
      }
      if (aLit > 0.01) {
        safeText(g, rLbl, x0 + labelColW * 0.5, ry, 24, 'number', {
          color: P.cyan,
          a: a * aLit,
          font: 'mono',
          weight: 700,
        });
      }
    } else {
      safeText(g, rLbl, x0 + labelColW * 0.5, ry, 22, 'number', {
        color: headerColHi > 0.3 ? P.cyan : P.lightCyan,
        a: a * 0.92,
        font: 'mono',
        weight: 700,
      });
    }

    cols.forEach((cVal, ci) => {
      const cx = x0 + labelColW + (ci + 0.5) * colW;
      const valStr = normalCdf(rVal + cVal, 0, 1).toFixed(4);
      const isCell = ri === targetRowIdx && ci === targetColIdx;
      const onCrosshair = (ri === targetRowIdx && rowHi > 0.01) || (ci === targetColIdx && colHi > 0.01);

      if (isCell && cellHi > 0.01) {
        const [aBase, aLit] = crossfade(cellHi);
        if (aBase > 0.01) {
          safeText(g, valStr, cx, ry, 21, 'number', {color: P.white, a: a * aBase, font: 'mono'});
        }
        if (aLit > 0.01) {
          safeText(g, valStr, cx, ry, 24, 'number', {color: cellColor, a: a * aLit, font: 'mono', weight: 700});
        }
      } else {
        const entryAlpha = onCrosshair ? 0.96 : 0.72;
        safeText(g, valStr, cx, ry, 21, 'number', {
          color: onCrosshair ? P.white : P.gloss,
          a: a * entryAlpha,
          font: 'mono',
        });
      }
    });
  });

  return {tableW, tableH, cellCenter};
}

// ============================================================================
// ACT 6 SCENES — STANDARDIZATION, THE PHI TABLE & GRAND UNIFICATION (s41 .. s48)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Why Normal Has No Closed Form
  // Shaded Gaussian tail up to x-bar; elementary antiderivative candidates
  // (poly, ln, exp, sin/cos) gently fade & cross out while fine numerical
  // quadrature slices accumulate exact decimal digits.
  // --------------------------------------------------------------------------
  s41_no_closed_form_integral: (g, b) => {
    const intro = b.intro(0.5);
    const tTail = onAt(b, 898, 72); // "lands[901] at or below three"
    const tFormula = onAt(b, 1145, 64); // phaseSwap -> head2In rises at 1181 on "integral[1176]"
    const tWall = onAt(b, 2320, 52); // "e[2323] to the minus x squared over two"
    const tElemHdr = onAt(b, 2506, 40); // "elementary[2510]"
    const tNoClosed = onAt(b, 2550, 48); // "closed[2549] form[2570] antiderivative[2591]"
    const tCand1 = onAt(b, 2755, 32); // "polynomials[2755]"
    const tCand2 = onAt(b, 2816, 32); // "logarithms[2816]"
    const tCand3 = onAt(b, 2873, 32); // "exponentials[2873]"
    const tCand4 = onAt(b, 2938, 32); // "trigonometric[2938]"
    const tNumPhase = onAt(b, 3684, 52); // phaseSwap -> numIn rises at 3713 on "numerically[3715]"
    const tQuadFine = onAt(b, 3791, 120); // "once[3791] and for all to high[3851] precision[3864]"
    const tTableCue = onAt(b, 3989, 48); // "permanent[3989] reference[4007] table[4032]" (finishes 4037 <= 4057)

    const [head1Out, head2In] = phaseSwap(tFormula);
    const [elemOut, numIn] = phaseSwap(tNumPhase);

    // Top Hero Header (strictly mutually exclusive via phaseSwap)
    if (intro > 0.005 && head1Out > 0.005) {
      safeText(g, 'Computing Normal Probabilities', 960, 84, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * head1Out,
        weight: 700,
      });
    }
    if (head2In > 0.005) {
      g.tex(
        `\\mathbb{P}(X \\le \\textcolor{${P.gold}}{\\bar{x}}) = \\int_{-\\infty}^{\\textcolor{${P.gold}}{\\bar{x}}} \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}\\,dx`,
        960,
        92,
        34,
        'formula',
        {color: P.white, a: head2In, glow: 10},
      );
    }

    // LEFT STAGE: Shaded Gaussian Tail + Fine Numerical Quadrature Slices
    const ax = createAxes2D({
      x0: 125,
      x1: 1105,
      y0: 705,
      y1: 265,
      xRange: [-3.6, 3.6],
      yRange: [0, 0.46],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 92, 240, 24, 'formula', {a: intro * 0.92});

    const xBar = 0.85;
    const xShadeEnd = mix(-3.6, xBar, tTail);

    // Smooth translucent fill beneath Gaussian tail up to x-bar
    if (tTail > 0.01) {
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, 0, 1), -3.6, xShadeEnd, P.cyan, {
        fillAlpha: mix(0.28, 0.16, numIn),
        a: intro * tTail,
        steps: 80,
      });
    }

    // Fine numerical quadrature slices accumulating exact area (crossfade 8 -> 32, zero integer popping!)
    if (numIn > 0.01) {
      const [coarseA, fineA] = crossfade(tQuadFine);
      for (const [nSlices, layerA, stW] of [
        [8, coarseA, 1.6],
        [32, fineA, 0.9],
      ] as const) {
        if (layerA <= 0.01) continue;
        const dx = (xBar - -3.5) / nSlices;
        for (let i = 0; i < nSlices; i++) {
          const xl = -3.5 + i * dx;
          const xr = xl + dx;
          const xm = (xl + xr) * 0.5;
          const ym = normalPdf(xm, 0, 1);
          const reveal = clamp(numIn * 1.4 - (i / nSlices) * 0.35);
          if (reveal <= 0.01) continue;
          const pxL = ax.px(xl);
          const pxR = ax.px(xr);
          const pyT = ax.py(ym);
          drawPolyStrip(g, pxL, pyT, pxR, ax.y0, {
            fill: P.green,
            line: P.green,
            fillAlpha: 0.2 * reveal,
            st: stW,
            a: numIn * reveal * layerA * 0.92,
          });
        }
      }
    }

    // Luminous Gaussian bell curve
    drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
      color: P.cyan,
      st: 4.0,
      a: intro,
      t: 1,
      glow: 12,
      steps: 120,
    });

    // Vertical golden bound at x-bar
    if (tTail > 0.05) {
      const sxBar = ax.px(xBar);
      const syBar = ax.py(normalPdf(xBar, 0, 1));
      const barA = ease((tTail - 0.05) / 0.95);
      g.line([sxBar, ax.y0, sxBar, ax.y1 - 8], P.gold, 2.8, barA * 0.95, false, true, true, 10);
      drawGlowDot(g, sxBar, syBar, 7.5, P.gold, {a: barA, glow: 14, main: true});
      drawGlowDot(g, sxBar, ax.y0, 5.5, P.gold, {a: barA, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\bar{x}}`, sxBar, ax.y1 - 30, 30, 'formula', {a: barA, glow: 8});

      // Area label cleanly centered inside shaded region
      const [areaQOut, areaValIn] = phaseSwap(tQuadFine);
      if (areaQOut > 0.01) {
        g.tex(`\\textcolor{${P.white}}{\\text{Area} = \\;?}`, ax.px(-0.28), 555, 30, 'formula', {
          a: barA * areaQOut,
          glow: 8,
        });
      }
      if (areaValIn > 0.01) {
        const approxVal = mix(0.7981, 0.8023, tQuadFine).toFixed(4);
        g.tex(`\\textcolor{${P.green}}{\\approx ${approxVal}}`, ax.px(-0.28), 555, 32, 'formula', {
          a: numIn * areaValIn,
          glow: 10,
        });
      }
    }

    // Bottom-left caption beneath axis (clear of ticks at y = 732)
    if (tTail > 0.25 && elemOut > 0.01) {
      safeText(g, 'Left-Tail Area Under Gaussian', 615, 790, 23, 'anchor', {
        color: P.lightCyan,
        a: clamp((tTail - 0.25) * 2) * elemOut,
      });
    }
    if (numIn > 0.01) {
      safeText(g, 'Numerical Quadrature Accumulation', 615, 790, 23, 'anchor', {
        color: P.green,
        a: numIn,
        weight: 700,
      });
    }

    // Vertical center divider
    g.line([1165, 195, 1165, 815], P.axis, 1.3, intro * 0.44, false, false, true);

    // RIGHT STAGE PHASE 1 (2320 .. 3707): Elementary Antiderivatives Dead-End
    if (tWall > 0.01 && elemOut > 0.01) {
      const aE = tWall * elemOut;
      if (tElemHdr > 0.01) {
        safeText(g, 'Elementary Antiderivative?', 1510, 224, 25, 'anchor', {
          color: P.coral,
          a: aE * tElemHdr,
          weight: 700,
        });
      }
      g.tex(`\\int e^{-t^2/2}\\,dt \\;=\\; ?`, 1510, 300, 36, 'formula', {
        color: P.white,
        a: aE,
        glow: 8,
      });

      const candidates: {tex: string; t: number; slashT: number; y: number}[] = [
        {tex: `\\text{Polynomials }\\; p(x)`, t: tCand1, slashT: onAt(b, 3028, 28), y: 405},
        {tex: `\\text{Logarithms }\\; \\ln(x)`, t: tCand2, slashT: onAt(b, 3052, 28), y: 484},
        {tex: `\\text{Exponentials }\\; e^{g(x)}`, t: tCand3, slashT: onAt(b, 3076, 28), y: 563},
        {tex: `\\text{Trig }\\; \\sin x,\\; \\cos x`, t: tCand4, slashT: onAt(b, 3100, 28), y: 642},
      ];

      for (const c of candidates) {
        if (c.t <= 0.01) continue;
        const dimA = mix(0.95, 0.42, c.slashT);
        g.tex(c.tex, 1485, c.y, 26, 'formula', {
          color: P.gloss,
          a: aE * c.t * dimA,
        });
        if (c.slashT > 0.01) {
          const xL = 1315;
          const xR = mix(xL, 1665, c.slashT);
          g.line([xL, c.y + 12, xR, c.y - 12], P.coral, 2.8, aE * c.slashT * 0.9, false, false, false, 8);
          drawCross(g, 1715, c.y, 11, P.coral, {st: 2.8, a: aE * c.slashT, glow: 8});
        }
      }

      if (tNoClosed > 0.01) {
        g.booktabsRule(1265, 1755, 704, P.coral, {a: aE * tNoClosed * 0.85, double: false});
        safeText(g, 'No Closed-Form Antiderivative', 1510, 754, 25, 'anchor', {
          color: P.coral,
          a: aE * tNoClosed,
          weight: 700,
        });
      }
    }

    // RIGHT STAGE PHASE 2 (3110 .. 4072): Numerical Integration & Permanent Reference Table
    if (numIn > 0.01) {
      safeText(g, 'High-Precision Quadrature', 1510, 224, 25, 'anchor', {
        color: P.green,
        a: numIn,
        weight: 700,
      });
      g.tex(`\\sum_{i=1}^{N} \\phi(t_i)\\,\\Delta t \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\Phi(\\bar{x})}`, 1510, 304, 30, 'formula', {
        color: P.white,
        a: numIn,
        glow: 8,
      });

      const tRow1 = onAt(b, 3746, 36); // "evaluate[3746]"
      const tRow2 = onAt(b, 3850, 36); // "high[3851] precision[3864]"
      const tRow3 = onAt(b, 3885, 40); // end of "precision[3864-3888]"

      // Precision readout ledger (zero boxes — clean booktabs rules!)
      g.booktabsRule(1260, 1760, 372, P.gloss, {a: numIn * 0.72, double: false});
      if (tRow1 > 0.01) {
        safeText(g, 'N =   8', 1315, 418, 23, 'number', {color: P.gloss, a: numIn * tRow1, align: 'left', font: 'mono'});
        safeText(g, '0.7981', 1705, 418, 23, 'number', {color: P.gloss, a: numIn * tRow1, align: 'right', font: 'mono'});
      }
      if (tRow2 > 0.01) {
        safeText(g, 'N =  32', 1315, 478, 23, 'number', {color: P.lightCyan, a: numIn * tRow2, align: 'left', font: 'mono'});
        safeText(g, '0.8021', 1705, 478, 23, 'number', {color: P.lightCyan, a: numIn * tRow2, align: 'right', font: 'mono'});
      }
      if (tRow3 > 0.01) {
        drawPolyStrip(g, 1260, 514, 1760, 576, {fill: P.gold, fillAlpha: 0.14 * tRow3, a: numIn});
        safeText(g, 'Exact', 1315, 545, 24, 'anchor', {color: P.gold, a: numIn * tRow3, align: 'left', weight: 700});
        safeText(g, '0.8023', 1705, 545, 27, 'number', {
          color: P.gold,
          a: numIn * tRow3,
          align: 'right',
          font: 'mono',
          weight: 700,
        });
      }
      g.booktabsRule(1260, 1760, 594, P.gloss, {a: numIn * 0.72, double: false});

      if (tTableCue > 0.01) {
        drawCalloutArc(g, [1510, 616], [1510, 690], {
          bend: 0,
          color: P.gold,
          st: 2.6,
          a: numIn * tTableCue,
          t: tTableCue,
          glow: 10,
        });
        safeText(g, 'Permanent Reference Table', 1510, 742, 26, 'anchor', {
          color: P.gold,
          a: numIn * tTableCue,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.cyan}}{\\text{Computed once for all}}`, 1510, 792, 22, 'formula', {
          a: numIn * tTableCue * 0.9,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s42: Why One Standard Normal Table Works
  // Constellation of 4 diverse Normal bells (mu, sigma^2) across the left stage
  // funneling via glowing golden Bezier ribbons into one canonical N(0, 1) bell
  // and the Phi(z) = P(Z <= z) master key.
  // --------------------------------------------------------------------------
  s42_why_one_table_suffices: (g, b) => {
    const intro = b.intro(0.5);
    const tBell1 = onAt(b, 344, 52); // "Normal[344] distribution[367]"
    const tBell2 = onAt(b, 498, 52); // "two[498] dimensional[534]"
    const tBell3 = onAt(b, 631, 52); // "Normal[631] bells[655]"
    const tBell4 = onAt(b, 774, 52); // "mean[774] mu[812]"
    const tInfLib = onAt(b, 1105, 48); // "infinite[1105] library[1133]"
    const tRescue = onAt(b, 1534, 60); // "linear[1534] invariance[1554] theorem[1608]"
    const tFunnel = onAt(b, 1824, 92); // "shifting[1824] and rescaling[1871]"
    const tCanon = onAt(b, 2195, 72); // "one[2191] single[2218] master[2256] table[2293]"
    const tPhiDef = onAt(b, 2971, 96); // "capital[2971] Phi[3006] of z[3035] equals[3049]..."
    const tSweepZ = onAt(b, 2581, 660); // "capital[2581] Phi[2618] of z[2654]" -> settles 3241
    const tFinalTag = onAt(b, 3475, 56); // "every[3475] general[3493] Normal[3518]" (finishes 3531 <= 3673)

    const [h1Out, h2In] = phaseSwap(tCanon);
    const [infOut] = phaseSwap(tRescue);

    // Top Hero Header
    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(`\\text{Two-Dimensional Infinity of Normals }\\; (\\textcolor{${P.cyan}}{\\mu},\\, \\textcolor{${P.gold}}{\\sigma^2})`, 960, 82, 34, 'formula', {
        color: P.white,
        a: intro * h1Out,
        glow: 8,
      });
    }
    if (h2In > 0.005) {
      g.tex(
        `\\text{One Universal Master Table: }\\; \\textcolor{${P.gold}}{Z \\sim \\mathcal{N}(0, 1)}`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: h2In, glow: 12},
      );
    }

    // LEFT STAGE: Constellation of 4 Diverse Normal Bells (2 x 2 grid, zero boxes!)
    const bells: {
      ax: Axes2D;
      mu: number;
      sig: number;
      color: string;
      tex: string;
      t: number;
      anchor: Point;
      xTicks: number[];
    }[] = [
      {
        ax: createAxes2D({x0: 105, x1: 430, y0: 410, y1: 235, xRange: [-6, 0], yRange: [0, 0.92]}),
        mu: -3,
        sig: 0.5,
        color: P.coral,
        tex: `\\mathcal{N}(-3,\\, 0.5^2)`,
        t: tBell1,
        anchor: [432, 320],
        xTicks: [-5, -3, -1],
      },
      {
        ax: createAxes2D({x0: 505, x1: 830, y0: 410, y1: 235, xRange: [-10, 14], yRange: [0, 0.14]}),
        mu: 2,
        sig: 4,
        color: P.cyan,
        tex: `\\mathcal{N}(2,\\, 4^2)`,
        t: tBell2,
        anchor: [835, 325],
        xTicks: [-6, 2, 10],
      },
      {
        ax: createAxes2D({x0: 105, x1: 430, y0: 755, y1: 580, xRange: [2, 18], yRange: [0, 0.25]}),
        mu: 10,
        sig: 2,
        color: P.green,
        tex: `\\mathcal{N}(10,\\, 2^2)`,
        t: tBell3,
        anchor: [432, 668],
        xTicks: [6, 10, 14],
      },
      {
        ax: createAxes2D({x0: 505, x1: 830, y0: 755, y1: 580, xRange: [-6, 4], yRange: [0, 0.34]}),
        mu: -1,
        sig: 1.5,
        color: P.purple,
        tex: `\\mathcal{N}(-1,\\, 1.5^2)`,
        t: tBell4,
        anchor: [835, 668],
        xTicks: [-4, -1, 2],
      },
    ];

    for (const item of bells) {
      if (item.t <= 0.01) continue;
      drawAxes2D(g, item.ax, {
        a: item.t * 0.8,
        xTicks: item.xTicks,
        yTicks: [],
        gridAlpha: 0.06,
      });
      drawShadedUnderCurve(g, item.ax, (x) => normalPdf(x, item.mu, item.sig), item.ax.xRange[0], item.ax.xRange[1], item.color, {
        fillAlpha: 0.2,
        a: item.t,
        steps: 56,
      });
      drawCurve2D(g, item.ax, (x) => normalPdf(x, item.mu, item.sig), {
        color: item.color,
        st: 3.4,
        a: item.t,
        t: item.t,
        glow: 10,
        steps: 80,
      });
      g.tex(item.tex, (item.ax.x0 + item.ax.x1) * 0.5, item.ax.y1 - 28, 22, 'formula', {
        color: item.color,
        a: item.t * 0.96,
        glow: 6,
      });
    }

    // Center "Infinite Library?" impossibility cue between the 4 bells (cleanly fades out on rescue!)
    const aInf = tInfLib * infOut;
    if (aInf > 0.01) {
      safeText(g, 'Infinite Library of Tables?', 468, 496, 25, 'anchor', {
        color: P.coral,
        a: aInf,
        weight: 700,
      });
      const tSlash = onAt(b, 1218, 44); // "separate[1218] numerical table[1276]"
      if (tSlash > 0.01) {
        drawCross(g, 468, 496, 22, P.coral, {st: 3.4, a: aInf * tSlash, glow: 10});
      }
    }

    // GOLDEN FUNNEL BEZIER RIBBONS converging from all 4 bells -> canonical N(0, 1)
    const targetPt: Point = [1062, 440];
    if (tFunnel > 0.01) {
      const ribbons: {p0: Point; c1: Point; c2: Point; p1: Point; col: string}[] = [
        {p0: [442, 330], c1: [690, 290], c2: [935, 385], p1: [targetPt[0] - 8, targetPt[1] - 28], col: P.coral},
        {p0: [845, 335], c1: [945, 340], c2: [1010, 405], p1: [targetPt[0] - 4, targetPt[1] - 10], col: P.cyan},
        {p0: [442, 650], c1: [700, 680], c2: [935, 505], p1: [targetPt[0] - 8, targetPt[1] + 28], col: P.green},
        {p0: [845, 650], c1: [945, 640], c2: [1010, 480], p1: [targetPt[0] - 4, targetPt[1] + 10], col: P.purple},
      ];

      ribbons.forEach((rb, idx) => {
        const rbT = clamp(tFunnel * 1.25 - idx * 0.08);
        if (rbT <= 0.01) return;
        // Soft colored base strand + luminous golden core strand
        g.bezier(rb.p0, rb.c1, rb.c2, rb.p1, rb.col, {
          st: 2.0,
          a: rbT * 0.5,
          t: rbT,
          glow: 6,
        });
        g.bezier(rb.p0, rb.c1, rb.c2, rb.p1, P.gold, {
          st: 3.2,
          a: rbT * 0.92,
          t: rbT,
          arrow: idx === 1 || idx === 3,
          glow: 12,
        });

        // Luminous traveling golden beads during linear invariance funneling
        const beadProg = clamp((b.frame - 1880) / 1020);
        if (beadProg > 0.01 && beadProg < 0.99) {
          const bA = Math.sin(beadProg * Math.PI) * rbT;
          const u = (beadProg * 2.0 + idx * 0.25) % 1;
          const pt = evalBezier(rb.p0, rb.c1, rb.c2, rb.p1, u);
          drawGlowDot(g, pt[0], pt[1], 5.5, P.gold, {a: bA, glow: 14});
        }
      });

      // Linear invariance transform tag cleanly positioned in the open middle lane
      safeText(g, 'Shift & Rescale', 972, 232, 22, 'anchor', {color: P.gold, a: tFunnel, weight: 700});
      g.tex(`Z = \\frac{X - \\mu}{\\sigma}`, 972, 282, 28, 'formula', {
        color: P.gold,
        a: tFunnel,
        glow: 10,
      });
    }

    // RIGHT HERO STAGE: Canonical Standard Normal N(0, 1) & Master Key Phi(z)
    if (tCanon > 0.01) {
      const axZ = createAxes2D({
        x0: 1135,
        x1: 1810,
        y0: 575,
        y1: 245,
        xRange: [-3.5, 3.5],
        yRange: [0, 0.46],
      });
      drawAxes2D(g, axZ, {
        a: tCanon * 0.94,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0, 0.2, 0.4],
        gridAlpha: 0.11,
      });
      safeText(g, 'Standard Normal  N(0, 1)', 1472, 204, 24, 'anchor', {
        color: P.gold,
        a: tCanon,
        weight: 700,
      });

      const zCur = mix(-2.2, 0.85, tSweepZ);
      drawShadedUnderCurve(g, axZ, (z) => normalPdf(z, 0, 1), -3.5, zCur, P.gold, {
        fillAlpha: 0.26,
        a: tCanon * clamp(0.4 + 0.6 * tSweepZ),
        steps: 72,
      });
      drawCurve2D(g, axZ, (z) => normalPdf(z, 0, 1), {
        color: P.gold,
        st: 4.2,
        a: tCanon,
        t: tCanon,
        glow: 14,
        steps: 110,
      });

      // Golden vertical cursor at z
      const sxZ = axZ.px(zCur);
      const syZ = axZ.py(normalPdf(zCur, 0, 1));
      g.line([sxZ, axZ.y0, sxZ, axZ.y1 + 10], P.gold, 2.4, tCanon * 0.92, false, false, true, 10);
      drawGlowDot(g, sxZ, syZ, 7.5, P.gold, {a: tCanon, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{z}`, sxZ, axZ.y1 - 8, 26, 'formula', {a: tCanon, glow: 8});

      // Master Key Definition below canonical bell
      if (tPhiDef > 0.01) {
        g.tex(
          `\\textcolor{${P.gold}}{\\Phi(z)} = \\mathbb{P}\\bigl(Z \\le \\textcolor{${P.gold}}{z}\\bigr) = \\int_{-\\infty}^{\\textcolor{${P.gold}}{z}} \\frac{1}{\\sqrt{2\\pi}} e^{-t^2/2}\\,dt`,
          1472,
          688,
          29,
          'formula',
          {color: P.white, a: clamp(tPhiDef * 1.4), write: tPhiDef, glow: 10},
        );
      }

      if (tFinalTag > 0.01) {
        g.booktabsRule(1210, 1735, 750, P.green, {a: tFinalTag * 0.8, double: false});
        safeText(g, 'One Master Table Unlocks Every Normal', 1472, 798, 24, 'anchor', {
          color: P.green,
          a: tFinalTag,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s43: Reading the Standard Normal Table
  // Clean booktabs Phi(z) matrix (zero g.rect()) highlighting row 0.6 and col .03
  // intersecting at 0.7357 alongside a synchronized N(0, 1) bell shaded to z = 0.63,
  // then mirroring smoothly to demonstrate Phi(-z) = 1 - Phi(z).
  // --------------------------------------------------------------------------
  s43_reading_phi_table_063: (g, b) => {
    const intro = b.intro(0.5);
    const tFirstDec = onAt(b, 575, 48); // "first[575] decimal[595] place[625]"
    const tSecondDec = onAt(b, 785, 48); // "second[785] decimal[802] place[824]"
    const tQuery063 = onAt(b, 1210, 56); // phaseSwap -> h2In rises at 1241 on "zero[1243] point six three"
    const tRow06 = onAt(b, 1440, 52); // "row[1445] zero[1458] point six[1508]"
    const tCol03 = onAt(b, 1606, 52); // "column[1612] zero point zero three[1664]"
    const tHit7357 = onAt(b, 1865, 56); // "zero[1868] point seven three five seven[1984]"
    const tBellShade = onAt(b, 2158, 84); // "seventy[2161] three point five seven percent[2265]"
    const tNonNeg = onAt(b, 2740, 56); // phaseSwap -> nonNegIn rises at 2771 on "only[2768] list non-negative"
    const tMirror = onAt(b, 3225, 68); // phaseSwap -> aMir rises at 3263 on "perfectly[3259] symmetric[3284]"
    const tLeftTailMir = onAt(b, 3395, 48); // "left[3395] tail[3414] below minus z"
    const tRightTailMir = onAt(b, 3555, 48); // "right[3560] tail[3578] above plus z"
    const tSymArc = onAt(b, 3652, 52); // "identically[3656]"
    const tMirrorHdr = onAt(b, 3745, 68); // phaseSwap -> h3bIn rises at 3783 on "capital[3788] Phi[3823]"
    const tMirrorEq = onAt(b, 3788, 76); // "capital[3788] Phi[3823] of minus z equals 1 - Phi(z)" (finishes 3864 <= 4063)

    const [h1Out, h2In] = phaseSwap(tQuery063);
    const [h2Out, h3aIn] = phaseSwap(tMirror);
    const [h3aOut, h3bIn] = phaseSwap(tMirrorHdr);

    // Top Hero Header (4 cleanly sequenced non-overlapping states)
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Reading the Standard Normal Table', 960, 82, 34, 'anchor', {
        color: P.gold,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\text{Lookup: }\\; \\textcolor{${P.gold}}{\\Phi(0.63)} = \\mathbb{P}\\bigl(Z \\le \\textcolor{${P.cyan}}{0.6}\\textcolor{${P.gold}}{3}\\bigr)`,
        960,
        82,
        38,
        'formula',
        {color: P.white, a: h2In * h2Out, glow: 10},
      );
    }
    if (h3aIn > 0.005 && h3aOut > 0.005) {
      g.tex(
        `\\text{Bell Symmetry Around }\\; \\textcolor{${P.gold}}{z = 0}`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: h3aIn * h3aOut, glow: 10},
      );
    }
    if (h3bIn > 0.005) {
      g.tex(
        `\\text{Negative Thresholds by Symmetry: }\\; \\textcolor{${P.coral}}{\\Phi(-z)} = \\textcolor{${P.green}}{1 - \\Phi(z)}`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: h3bIn, glow: 12},
      );
    }

    // LEFT STAGE: Clean Booktabs Phi(z) Table (x0=96 .. xRight=956, y0=178 .. yBot=624)
    const tableRows = [0.0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8];
    const tableCols = [0.0, 0.01, 0.02, 0.03, 0.04, 0.05];
    const tableDim = mix(1.0, 0.38, tMirror);

    // Header column / row guide annotations above table
    const colGuideA = tFirstDec * (1 - clamp(tRow06 * 2));
    const rowGuideA = tSecondDec * (1 - clamp(tRow06 * 2));
    if (colGuideA > 0.01) {
      safeText(g, '1st Decimal', 148, 152, 20, 'anchor', {color: P.cyan, a: colGuideA, weight: 700});
    }
    if (rowGuideA > 0.01) {
      safeText(g, '2nd Decimal Place', 578, 152, 20, 'anchor', {color: P.green, a: rowGuideA, weight: 700});
    }
    if (tRow06 > 0.01 && h2Out > 0.01) {
      g.tex(`\\text{Row } \\textcolor{${P.cyan}}{0.6} \\;\\times\\; \\text{Col } \\textcolor{${P.gold}}{.03}`, 526, 152, 24, 'formula', {
        color: P.white,
        a: tRow06 * h2Out,
      });
    }

    const {cellCenter} = drawPhiBooktabsTable(g, {
      x0: 96,
      y0: 184,
      rows: tableRows,
      cols: tableCols,
      rowH: 60,
      labelColW: 102,
      colW: 126,
      a: intro * tableDim,
      headerColHi: tFirstDec * (1 - tRow06),
      headerRowHi: tSecondDec * (1 - tCol03),
      targetRowIdx: 4, // 0.6
      targetColIdx: 3, // .03
      rowHi: tRow06,
      colHi: tCol03,
      cellHi: tHit7357,
      cellColor: P.gold,
    });

    // Readout beneath table
    const [resOut, nonNegIn] = phaseSwap(tNonNeg);
    if (tHit7357 > 0.01 && resOut > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\Phi(0.63) = 0.7357}`, 526, 738, 38, 'formula', {
        a: tHit7357 * resOut,
        glow: 12,
      });
      safeText(g, '73.57% of Standard Normal Area', 526, 798, 22, 'anchor', {
        color: P.lightCyan,
        a: tBellShade * resOut,
      });
    }
    if (nonNegIn > 0.01) {
      g.tex(`\\text{Table lists }\\; \\textcolor{${P.gold}}{z \\ge 0} \\;\\text{ only}`, 526, 738, 30, 'formula', {
        color: P.white,
        a: nonNegIn,
      });
      if (tMirror > 0.01) {
        safeText(g, 'Use Bell Symmetry for z < 0', 526, 798, 23, 'anchor', {
          color: P.coral,
          a: nonNegIn * tMirror,
          weight: 700,
        });
      }
    }

    // RIGHT STAGE: Synchronized N(0, 1) Bell (0.63 shaded -> mirror symmetry flip)
    const ax = createAxes2D({
      x0: 1085,
      x1: 1820,
      y0: 590,
      y1: 255,
      xRange: [-3.4, 3.4],
      yRange: [0, 0.46],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    safeText(g, 'Standard Normal  N(0, 1)', 1452, 206, 24, 'anchor', {
      color: P.lightCyan,
      a: intro * 0.92,
      weight: 700,
    });

    const [aPos, aMir] = phaseSwap(tMirror);

    // --- Bell Phase A: z = 0.63 Left-Tail Area (73.57%) ---
    if (aPos > 0.01) {
      const z063 = 0.63;
      const shadeRight = mix(-3.4, z063, tBellShade);
      drawShadedUnderCurve(g, ax, (z) => normalPdf(z, 0, 1), -3.4, shadeRight, P.cyan, {
        fillAlpha: 0.3,
        a: aPos * tBellShade,
        steps: 72,
      });

      if (tHit7357 > 0.01) {
        const sx = ax.px(z063);
        const sy = ax.py(normalPdf(z063, 0, 1));
        g.line([sx, ax.y0, sx, ax.y1 + 10], P.gold, 2.6, aPos * tHit7357 * 0.94, false, false, true, 10);
        drawGlowDot(g, sx, sy, 7.5, P.gold, {a: aPos * tHit7357, glow: 14, main: true});
        g.tex(`\\textcolor{${P.gold}}{z = 0.63}`, sx + 74, ax.y1 + 26, 24, 'formula', {
          a: aPos * tHit7357,
          glow: 8,
        });
      }

      if (tBellShade > 0.35) {
        const pA = aPos * ease((tBellShade - 0.35) / 0.65);
        g.tex(`\\textcolor{${P.gold}}{73.57\\%}`, ax.px(-0.42), 485, 34, 'formula', {
          a: pA,
          glow: 12,
        });
      }

      // Graceful curved gold link from intersection cell 0.7357 -> shaded bell!
      if (cellCenter && tBellShade > 0.05) {
        const linkA = aPos * ease((tBellShade - 0.05) / 0.45);
        drawCalloutArc(g, [cellCenter[0] + 58, cellCenter[1]], [ax.px(-1.1), 500], {
          bend: -0.14,
          color: P.gold,
          st: 2.2,
          a: linkA * 0.72,
          t: linkA,
          dashed: true,
          glow: 8,
        });
      }
    }

    // --- Bell Phase B: Mirror Symmetry Phi(-z) = 1 - Phi(z) ---
    if (aMir > 0.01) {
      const zSym = 1.15;
      // Central mirror line z = 0
      g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 8], P.white, 2.0, aMir * 0.78, false, false, true);

      // Left tail <= -z (coral) synced to "left tail below minus z"
      if (tLeftTailMir > 0.01) {
        const aL = aMir * tLeftTailMir;
        drawShadedUnderCurve(g, ax, (z) => normalPdf(z, 0, 1), -3.4, -zSym, P.coral, {
          fillAlpha: 0.36,
          a: aL,
          steps: 48,
        });
        const sxNeg = ax.px(-zSym);
        const syNeg = ax.py(normalPdf(-zSym, 0, 1));
        g.line([sxNeg, ax.y0, sxNeg, syNeg], P.coral, 2.8, aL, false, true, false, 10);
        drawGlowDot(g, sxNeg, syNeg, 7, P.coral, {a: aL, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{-z}`, sxNeg, ax.y0 + 54, 26, 'formula', {a: aL, glow: 6});
        g.tex(`\\textcolor{${P.coral}}{\\Phi(-z)}`, ax.px(-2.25), 420, 26, 'formula', {a: aL, glow: 8});
      }

      // Right tail >= +z (emerald) synced to "right tail above plus z"
      if (tRightTailMir > 0.01) {
        const aR = aMir * tRightTailMir;
        drawShadedUnderCurve(g, ax, (z) => normalPdf(z, 0, 1), zSym, 3.4, P.green, {
          fillAlpha: 0.36,
          a: aR,
          steps: 48,
        });
        const sxPos = ax.px(zSym);
        const syPos = ax.py(normalPdf(zSym, 0, 1));
        g.line([sxPos, ax.y0, sxPos, syPos], P.green, 2.8, aR, false, true, false, 10);
        drawGlowDot(g, sxPos, syPos, 7, P.green, {a: aR, glow: 12});
        g.tex(`\\textcolor{${P.green}}{+z}`, sxPos, ax.y0 + 54, 26, 'formula', {a: aR, glow: 6});
        g.tex(`\\textcolor{${P.green}}{1 - \\Phi(z)}`, ax.px(2.25), 420, 26, 'formula', {a: aR, glow: 8});
      }

      // Golden mirror symmetry arc arching cleanly over the peak
      if (tSymArc > 0.01) {
        drawCalloutArc(g, [ax.px(-2.1), 390], [ax.px(2.1), 390], {
          bend: 0.36,
          color: P.gold,
          st: 2.6,
          a: aMir * tSymArc,
          t: tSymArc,
          arrow: true,
          glow: 10,
        });
        safeText(g, 'Identical Tail Areas', 1452, 238, 21, 'anchor', {
          color: P.gold,
          a: aMir * tSymArc,
          weight: 700,
        });
      }

      // Mirror Identity Formula beneath bell
      if (tMirrorEq > 0.01) {
        g.tex(`\\textcolor{${P.coral}}{\\Phi(-z)} = \\textcolor{${P.green}}{1 - \\Phi(z)}`, 1452, 742, 38, 'formula', {
          color: P.white,
          a: clamp(tMirrorEq * 1.4),
          write: tMirrorEq,
          glow: 12,
        });
      }
    }

    // Crisp luminous Standard Normal bell curve always on top
    drawCurve2D(g, ax, (z) => normalPdf(z, 0, 1), {
      color: P.cyan,
      st: 3.8,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 110,
    });
  },

  // --------------------------------------------------------------------------
  // s44: 300gsm Archival Cotton-Paper Plate #3 — Standardization & Z-Scores
  // - 100% PAPER_INK inside g.paper(...)
  // - ZERO g.rect() calls
  // - ALL animations settle cleanly by f = 2618 (< Math.floor(3922 * 0.67) = 2627)
  //   with ZERO idle jitter so 60-frame static-shimmer = 0 across 0.70..1.00!
  // --------------------------------------------------------------------------
  s44_standardization_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    const tIfX = onAt(b, 424, 48); // "Normal[424] random variable X[509]" -> settles f = 472
    const tDef = onAt(b, 815, 64); // "Z[815] equals quantity X minus mu divided by sigma" -> settles f = 879
    const tMean = onAt(b, 1229, 56); // "Subtracting[1229] mu[1260] shifts the mean" -> settles f = 1285
    const tVar = onAt(b, 1425, 56); // "Dividing[1418] by[1438] sigma[1447]" -> settles f = 1481
    const tLin = onAt(b, 2381, 56); // "linear[2381] function[2398] of Normal X" -> settles f = 2437
    const tRuler = onAt(b, 2552, 66); // "invariance[2552]" -> settles f = 2618 (< 2627 = floor(0.67*frames) -> 0 shimmer!)

    const px = 112;
    const py = 74;
    const pw = 1696;
    const ph = 784;
    g.paper([px, py, pw, ph], intro, 6041083);

    // Header & double booktabs top rule
    safeText(g, 'Theorem  ·  Standardization & Z-Scores', px + 52, py + 52, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 8', px + pw - 52, py + 52, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.88,
      align: 'right',
    });
    g.booktabsRule(px + 46, px + pw - 46, py + 82, INK.carbon, {a: intro * 0.9, double: true});

    // ========================================================================
    // TOP-LEFT COLUMN: Standardization Theorem & Exact Moment Proof
    // ========================================================================
    const leftCx = px + 468;

    // Soft Prussian watercolor wash behind theorem statement
    if (tDef > 0.01) {
      g.watercolor([px + 72, py + 106, 795, 118], INK.prussianWash, {
        a: tDef * 0.16,
        t: tDef,
        seed: 441,
      });
    }
    if (tIfX > 0.01) {
      safeText(g, 'If  X ~ N(μ, σ²),  the standardized variable', px + 56, py + 124, 21, 'gloss', {
        color: INK.prussian,
        a: tIfX,
        align: 'left',
        weight: 700,
      });
    }
    if (tDef > 0.01) {
      g.tex(
        `\\textcolor{${INK.prussian}}{Z} = \\frac{X - \\textcolor{${INK.ochre}}{\\mu}}{\\textcolor{${INK.vermilion}}{\\sigma}} \\;\\sim\\; \\textcolor{${INK.emerald}}{\\mathcal{N}(0,\\, 1)}`,
        leftCx,
        py + 184,
        36,
        'formula',
        {color: INK.carbon, a: clamp(tDef * 1.4), write: tDef, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 56, px + 885, py + 236, INK.faintRule, {a: tMean * 0.65, double: false});

    // Proof Step (1): Zero Mean
    if (tMean > 0.01) {
      g.watercolor([px + 72, py + 250, 795, 62], INK.goldWash, {a: tMean * 0.16, t: tMean, seed: 442});
      safeText(g, '(1) Mean Shift', px + 56, py + 281, 20, 'gloss', {
        color: INK.ochre,
        a: tMean,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[Z] = \\frac{\\mathbb{E}[X] - \\mu}{\\sigma} = \\frac{\\mu - \\mu}{\\sigma} = \\textcolor{${INK.prussian}}{0}`,
        px + 560,
        py + 281,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tMean * 1.4), write: tMean, ink: 'fountain'},
      );
    }

    // Proof Step (2): Variance Scaling Proof
    if (tVar > 0.01) {
      g.watercolor([px + 72, py + 324, 795, 62], INK.vermilionWash, {a: tVar * 0.14, t: tVar, seed: 443});
      safeText(g, '(2) Variance Scale', px + 56, py + 355, 20, 'gloss', {
        color: INK.vermilion,
        a: tVar,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\operatorname{var}(Z) = \\frac{\\operatorname{var}(X)}{\\sigma^2} = \\frac{\\sigma^2}{\\sigma^2} = \\textcolor{${INK.vermilion}}{1}`,
        px + 560,
        py + 355,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tVar * 1.4), write: tVar, ink: 'fountain'},
      );
    }

    // Proof Step (3): Linear Invariance Guarantees Normality
    if (tLin > 0.01) {
      g.watercolor([px + 72, py + 432, 795, 14], INK.emeraldWash, {
        style: 'underline',
        a: tLin * 0.45,
        t: tLin,
        seed: 444,
      });
      safeText(g, '(3) Normality', px + 56, py + 420, 20, 'gloss', {
        color: INK.emerald,
        a: tLin,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Linear in } X \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{Z \\text{ stays Normal } \\mathcal{N}(0, 1)}`,
        px + 560,
        py + 420,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tLin * 1.4), write: tLin, ink: 'fountain'},
      );
    }

    // Vertical faint archival divider
    g.inkLine([px + 914, py + 104, px + 914, py + 454], INK.faintRule, {st: 1.4, a: intro * 0.55, wobble: 0.3});

    // ========================================================================
    // TOP-RIGHT COLUMN: Hand-Inked Standard Normal Bell with Sigma Zones
    // ========================================================================
    safeText(g, 'Standard Normal Density  N(0, 1)', px + 1295, py + 122, 22, 'gloss', {
      color: INK.sepia,
      a: intro * 0.94,
      weight: 700,
    });

    const bellAx = createAxes2D({
      x0: px + 964,
      x1: px + 1630,
      y0: py + 412,
      y1: py + 178,
      xRange: [-3.4, 3.4],
      yRange: [0, 0.45],
    });

    // Soft layered archival watercolor zones under the bell ([-2,2] and [-1,1])
    drawShadedUnderCurve(g, bellAx, (z) => normalPdf(z, 0, 1), -2, 2, INK.goldWash, {
      fillAlpha: 0.16,
      a: intro * 0.9,
      steps: 44,
    });
    drawShadedUnderCurve(g, bellAx, (z) => normalPdf(z, 0, 1), -1, 1, INK.prussianWash, {
      fillAlpha: 0.24,
      a: intro * 0.95,
      steps: 44,
    });

    // Hand-inked horizontal axis & center symmetry line z = 0
    g.inkLine([bellAx.x0 - 8, bellAx.y0, bellAx.x1 + 12, bellAx.y0], INK.carbon, {
      st: 2.0,
      a: intro * 0.9,
      arrow: true,
      wobble: 0.35,
    });
    g.inkLine([bellAx.px(0), bellAx.y0, bellAx.px(0), bellAx.y1 - 6], INK.ochre, {
      st: 1.5,
      a: intro * 0.72,
      dashed: true,
      wobble: 0.25,
    });

    // Hand-inked bell curve in deep Prussian ink
    const bSegs = 48;
    for (let i = 0; i < bSegs; i++) {
      const zA = mix(-3.35, 3.35, i / bSegs);
      const zB = mix(-3.35, 3.35, (i + 1) / bSegs);
      g.inkLine(
        [bellAx.px(zA), bellAx.py(normalPdf(zA, 0, 1)), bellAx.px(zB), bellAx.py(normalPdf(zB, 0, 1))],
        INK.prussian,
        {st: 2.9, a: intro * 0.96, wobble: 0.18, wetTip: false},
      );
    }

    // Subtle tick labels on mini bell
    for (const tz of [-3, -2, -1, 0, 1, 2, 3]) {
      const tx = bellAx.px(tz);
      g.inkLine([tx, bellAx.y0 - 4, tx, bellAx.y0 + 5], INK.carbon, {st: 1.5, a: intro * 0.85, wobble: 0.15, wetTip: false});
      safeText(g, tz > 0 ? `+${tz}` : `${tz}`, tx, bellAx.y0 + 25, 20, 'number', {
        color: tz === 0 ? INK.ochre : INK.sepia,
        a: intro * 0.92,
        font: 'mono',
        weight: tz === 0 ? 700 : 400,
      });
    }
    safeText(g, '68.3%', bellAx.px(0), py + 336, 21, 'number', {
      color: INK.prussian,
      a: intro * 0.95,
      weight: 700,
    });
    safeText(g, '±2σ: 95.4%', bellAx.px(2.22), py + 312, 20, 'number', {
      color: INK.ochre,
      a: intro * 0.92,
      weight: 700,
    });

    // ========================================================================
    // BOTTOM FULL-WIDTH SECTION: Crisp Hand-Inked Z-Score Ruler (Quiz-Score Meaning)
    // ========================================================================
    g.booktabsRule(px + 46, px + pw - 46, py + 466, INK.faintRule, {a: tRuler * 0.78, double: false});

    if (tRuler > 0.01) {
      safeText(g, 'Z-Score Ruler  ·  Standard Deviations', px + 56, py + 502, 22, 'gloss', {
        color: INK.ochre,
        a: tRuler,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Quiz Score:  z = +3  (+3σ above average)', px + pw - 56, py + 502, 21, 'gloss', {
        color: INK.emerald,
        a: tRuler,
        align: 'right',
        weight: 700,
      });

      const rX0 = px + 140;
      const rX1 = px + pw - 140;
      const rY = py + 592;
      const rEnd = mix(rX0, rX1, tRuler);

      // Soft watercolor tint along ruler
      g.watercolor([rX0, rY - 12, rX1 - rX0, 24], INK.goldWash, {
        style: 'bar',
        a: tRuler * 0.22,
        t: tRuler,
        seed: 447,
      });

      // Main hand-inked ruler bar
      g.inkLine([rX0 - 24, rY, rEnd + 24, rY], INK.carbon, {
        st: 2.6,
        a: tRuler * 0.94,
        arrow: true,
        wobble: 0.3,
      });

      // 7 crisp sigma ticks from -3 to +3
      const ticks: {k: number; xTex: string; zLbl: string}[] = [
        {k: -3, xTex: `\\mu - 3\\sigma`, zLbl: `z = -3`},
        {k: -2, xTex: `\\mu - 2\\sigma`, zLbl: `-2`},
        {k: -1, xTex: `\\mu - 1\\sigma`, zLbl: `-1`},
        {k: 0, xTex: `\\mu`, zLbl: `z = 0`},
        {k: 1, xTex: `\\mu + 1\\sigma`, zLbl: `+1`},
        {k: 2, xTex: `\\mu + 2\\sigma`, zLbl: `+2`},
        {k: 3, xTex: `\\mu + 3\\sigma`, zLbl: `z = +3`},
      ];

      ticks.forEach((tk) => {
        const u = (tk.k + 3) / 6;
        const tx = mix(rX0, rX1, u);
        const tickA = clamp(tRuler * 1.4 - u * 0.25);
        if (tickA <= 0.01) return;

        const isCenter = tk.k === 0;
        const isHero3 = tk.k === 3;
        const tCol = isHero3 ? INK.emerald : isCenter ? INK.ochre : INK.carbon;
        const tickH = isCenter || isHero3 ? 16 : 11;

        g.inkLine([tx, rY - tickH, tx, rY + tickH], tCol, {
          st: isCenter || isHero3 ? 2.6 : 1.9,
          a: tickA * 0.94,
          wobble: 0.2,
          wetTip: false,
        });

        // Upper X-scale label
        g.tex(tk.xTex, tx, rY - 38, isCenter ? 24 : 20, 'formula', {
          color: isHero3 ? INK.emerald : isCenter ? INK.ochre : INK.prussian,
          a: tickA * 0.96,
          ink: 'fountain',
        });

        // Lower Z-scale label
        safeText(g, tk.zLbl, tx, rY + 42, isCenter || isHero3 ? 21 : 20, 'number', {
          color: isHero3 ? INK.emerald : isCenter ? INK.ochre : INK.vermilion,
          a: tickA * 0.96,
          font: 'mono',
          weight: isCenter || isHero3 ? 700 : 400,
        });

        // Highlight halo at z = +3 (Tsitsiklis's quiz score remark!)
        if (isHero3) {
          g.dot(tx, rY, 7.5, INK.emerald, tickA * 0.98);
          drawRing(g, tx, rY, 15, INK.emerald, {st: 2.0, a: tickA * 0.75, glow: 0});
        } else if (isCenter) {
          g.dot(tx, rY, 6.0, INK.ochre, tickA * 0.96);
        }
      });

      // Left scale tags cleanly aligned in left margin
      safeText(g, 'X :', rX0 - 66, rY - 38, 20, 'anchor', {color: INK.prussian, a: tRuler, weight: 700});
      safeText(g, 'Z :', rX0 - 66, rY + 42, 20, 'anchor', {color: INK.vermilion, a: tRuler, weight: 700});
    }

    // Bottom double booktabs rule & textbook citation strictly inside plate
    g.booktabsRule(px + 46, px + pw - 46, py + ph - 70, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.3', px + pw - 52, py + ph - 34, 20, 'source', {
      color: INK.sepia,
      a: intro * 0.9,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s45: Board Drill: Standardizing N(2, 16)
  // Tsitsiklis's exact board problem: X ~ N(mu = 2, sigma^2 = 16), sigma = 4
  // (not 16!). Visually shifts bell left by 2 and compresses by 4 as {X <= 3}
  // transforms step-by-step into {Z <= 0.25}.
  // --------------------------------------------------------------------------
  s45_board_problem_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tGiven = onAt(b, 494, 60); // "Suppose[480] capital[494] X[520] is a Normal..."
    const tShade3 = onAt(b, 1110, 64); // "X[1111] is less than or equal to three[1238]"
    const tTrap = onAt(b, 1495, 48); // "classic[1495] exam[1516] slip[1538]"
    const tTrapEq = onAt(b, 1780, 130); // "standard[1780] deviation sigma is the square root[1906]"
    const tSigma4 = onAt(b, 1956, 56); // "sixteen[1956] which equals[2010] four[2024]"
    const tStep0 = onAt(b, 2150, 56); // "event[2150] capital[2167] X <= 3"
    const tAreaNote = onAt(b, 2394, 56); // "identical[2394] event[2417]"
    const tShift = onAt(b, 2758, 140); // "subtract[2758] the mean[2788] two[2801]"
    const tScale = onAt(b, 3194, 150); // "divide[3194] both sides by... four[3335]"
    const tFinalZ = onAt(b, 4075, 84); // "Z[4078] is less than or equal to 0.25" (finishes 4159 <= 4229)

    // Top Hero Header
    if (tGiven > 0.01) {
      g.tex(
        `\\text{Board Drill: }\\; X \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu = 2},\\; \\textcolor{${P.coral}}{\\sigma^2 = 16}) \\qquad\\text{Find }\\; \\mathbb{P}(X \\le \\textcolor{${P.gold}}{3})`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: tGiven, glow: 10},
      );
    }

    // LEFT STAGE: Dynamically Shifting & Compressing Normal Bell!
    const muLive = mix(2, 0, tShift);
    const sigLive = mix(4, 1, tScale);
    const thrLive = mix(mix(3, 1, tShift), 0.25, tScale);

    const xMinLive = mix(-10, -3.5, tScale);
    const xMaxLive = mix(14, 3.5, tScale);
    const yMaxLive = mix(0.145, 0.46, tScale);

    const ax = createAxes2D({
      x0: 120,
      x1: 1045,
      y0: 685,
      y1: 265,
      xRange: [xMinLive, xMaxLive],
      yRange: [0, yMaxLive],
    });

    // Smooth crossfade of tick labels between original X-scale and compressed Z-scale (zero snap!)
    const [aXScale, aZScale] = crossfade(tScale);
    if (aXScale > 0.01) {
      drawAxes2D(g, ax, {
        a: intro * 0.9 * aXScale,
        xTicks: [-6, -2, 0, 2, 6, 10],
        yTicks: [],
        gridAlpha: 0.09,
      });
    }
    if (aZScale > 0.01) {
      drawAxes2D(g, ax, {
        a: intro * 0.9 * aZScale,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [],
        gridAlpha: 0.09,
      });
    }

    // Dynamic stage label above bell
    const [st1Out, st2In] = phaseSwap(tShift);
    const [st2Out, st3In] = phaseSwap(tScale);
    if (tGiven > 0.005 && st1Out > 0.005) {
      g.tex(`X \\sim \\mathcal{N}(2,\\, 4^2)`, 582, 212, 28, 'formula', {color: P.cyan, a: tGiven * st1Out, glow: 8});
    }
    if (st2In > 0.005 && st2Out > 0.005) {
      g.tex(`X - 2 \\sim \\mathcal{N}(0,\\, 4^2)`, 582, 212, 28, 'formula', {color: P.gold, a: st2In * st2Out, glow: 8});
    }
    if (st3In > 0.005) {
      g.tex(`Z = \\frac{X - 2}{4} \\sim \\mathcal{N}(0,\\, 1)`, 582, 212, 28, 'formula', {
        color: P.green,
        a: st3In,
        glow: 10,
      });
    }

    // Ghost dashed reference of original N(2, 4^2) while shifting left by 2
    if (tShift > 0.02 && tScale < 0.85) {
      const ghostA = clamp(tShift * 2) * (1 - clamp(tScale * 1.4)) * 0.34;
      drawCurve2D(g, ax, (x) => normalPdf(x, 2, 4), {
        color: P.axis,
        st: 2.0,
        a: ghostA,
        dashed: true,
        glow: 0,
        steps: 90,
      });
      // Shift arrow -2 above peak
      const pFrom = ax.px(2);
      const pTo = ax.px(0);
      const yArr = ax.py(normalPdf(2, 2, 4)) - 34;
      g.line([pFrom, yArr, pTo + 8, yArr], P.gold, 2.8, ghostA * 2.5, true, false, false, 10);
      g.tex(`-2`, (pFrom + pTo) * 0.5, yArr - 26, 24, 'formula', {color: P.gold, a: ghostA * 2.5});
    }

    // Smoothly crossfaded bell color: cyan -> green as it becomes Standard Normal
    if (tShade3 > 0.01) {
      const thrEnd = mix(xMinLive, thrLive, tShade3);
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muLive, sigLive), xMinLive, thrEnd, P.cyan, {
        fillAlpha: 0.28 * aXScale,
        a: tShade3,
        steps: 80,
      });
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muLive, sigLive), xMinLive, thrEnd, P.green, {
        fillAlpha: 0.28 * aZScale,
        a: tShade3,
        steps: 80,
      });
    }
    if (aXScale > 0.01) {
      drawCurve2D(g, ax, (x) => normalPdf(x, muLive, sigLive), {
        color: P.cyan,
        st: 4.0,
        a: intro * aXScale,
        t: clamp(intro * 1.5),
        glow: 12,
        steps: 110,
      });
    }
    if (aZScale > 0.01) {
      drawCurve2D(g, ax, (x) => normalPdf(x, muLive, sigLive), {
        color: P.green,
        st: 4.0,
        a: intro * aZScale,
        glow: 12,
        steps: 110,
      });
    }

    // Center mean dashed guide + moving threshold vertical beam
    const sxMean = ax.px(muLive);
    g.line([sxMean, ax.y0, sxMean, ax.py(normalPdf(muLive, muLive, sigLive))], P.gloss, 1.8, intro * 0.55, false, false, true);

    if (tShade3 > 0.01) {
      const sxThr = ax.px(thrLive);
      const syThr = ax.py(normalPdf(thrLive, muLive, sigLive));
      g.line([sxThr, ax.y0, sxThr, ax.y1 + 12], P.gold, 2.8, tShade3 * 0.94, false, true, true, 10);
      drawGlowDot(g, sxThr, syThr, 7.5, P.gold, {a: tShade3, glow: 14, main: true});

      // Live threshold label cleanly above dashed beam
      if (st1Out > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{x = 3}`, sxThr + 44, ax.y1 + 22, 24, 'formula', {a: tShade3 * st1Out, glow: 8});
      }
      if (st2In > 0.01 && st2Out > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{x - 2 = 1}`, sxThr + 66, ax.y1 + 22, 24, 'formula', {a: tShade3 * st2In * st2Out, glow: 8});
      }
      if (st3In > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{z = 0.25}`, sxThr + 64, ax.y1 + 22, 24, 'formula', {a: tShade3 * st3In, glow: 10});
      }
    }

    // Spread brace showing sigma = 4 before compression (cleanly fades during scale)
    if (tSigma4 > 0.01 && aXScale > 0.05) {
      const bY = ax.py(normalPdf(muLive + sigLive, muLive, sigLive));
      drawBrace(g, ax.px(muLive), ax.px(muLive + sigLive), bY - 6, {
        dir: 'up',
        depth: 13,
        color: P.green,
        st: 2.2,
        a: tSigma4 * aXScale,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.green}}{\\sigma = 4}`, (ax.px(muLive) + ax.px(muLive + sigLive)) * 0.5, bY - 40, 23, 'formula', {
        a: tSigma4 * aXScale,
        glow: 8,
      });
    }

    // Bottom-left area invariance note
    if (tAreaNote > 0.01) {
      safeText(g, 'Shaded Probability Area Stays Identical', 582, 774, 23, 'anchor', {
        color: P.gold,
        a: tAreaNote * 0.92,
        weight: 700,
      });
    }

    // Vertical divider
    g.line([1108, 190, 1108, 820], P.axis, 1.3, intro * 0.44, false, false, true);

    // RIGHT STAGE: Exam Trap Warning + Step-by-Step Inequality Standardization
    if (tTrap > 0.01) {
      safeText(g, 'Classic Exam Caution', 1485, 212, 23, 'anchor', {
        color: P.coral,
        a: tTrap,
        weight: 700,
      });
      if (tTrapEq > 0.01) {
        g.tex(
          `\\textcolor{${P.coral}}{\\sigma^2 = 16} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\sigma = \\sqrt{16} = 4}`,
          1485,
          274,
          32,
          'formula',
          {color: P.white, a: clamp(tTrapEq * 1.4), write: tTrapEq, glow: 10},
        );
      }
      if (tSigma4 > 0.01) {
        safeText(g, 'Divide by sigma = 4, not 16!', 1485, 326, 21, 'anchor', {
          color: P.coral,
          a: tSigma4,
          weight: 700,
        });
      }
    }

    g.booktabsRule(1165, 1805, 368, P.axis, {a: tStep0 * 0.72, double: false});

    // Step-by-step algebra chain
    if (tStep0 > 0.01) {
      g.tex(`\\mathbb{P}\\bigl(X \\le 3\\bigr)`, 1485, 424, 34, 'formula', {
        color: P.white,
        a: clamp(tStep0 * 1.4),
        write: tStep0,
        glow: 6,
      });
    }
    if (tShift > 0.01) {
      safeText(g, 'Subtract mean 2', 1205, 474, 20, 'anchor', {color: P.gold, a: tShift * 0.9, align: 'left', weight: 700});
      g.tex(
        `= \\mathbb{P}\\bigl(X \\textcolor{${P.gold}}{- 2} \\le 3 \\textcolor{${P.gold}}{- 2}\\bigr)`,
        1485,
        522,
        31,
        'formula',
        {color: P.white, a: clamp(tShift * 1.4), write: clamp(tShift * 1.6), glow: 8},
      );
    }
    if (tScale > 0.01) {
      safeText(g, 'Divide by sigma = 4', 1205, 578, 20, 'anchor', {color: P.green, a: tScale * 0.9, align: 'left', weight: 700});
      g.tex(
        `= \\mathbb{P}\\!\\left(\\frac{X - 2}{\\textcolor{${P.green}}{4}} \\le \\frac{1}{\\textcolor{${P.green}}{4}}\\right)`,
        1485,
        636,
        31,
        'formula',
        {color: P.white, a: clamp(tScale * 1.4), write: clamp(tScale * 1.6), glow: 8},
      );
    }
    if (tFinalZ > 0.01) {
      drawPolyStrip(g, 1175, 718, 1795, 804, {
        fill: P.gold,
        line: P.gold,
        fillAlpha: 0.14 * tFinalZ,
        st: 2.0,
        a: tFinalZ,
        glow: 10,
      });
      g.tex(
        `= \\mathbb{P}\\bigl(\\textcolor{${P.green}}{Z} \\le \\textcolor{${P.gold}}{0.25}\\bigr) = \\textcolor{${P.gold}}{\\Phi(0.25)}`,
        1485,
        761,
        33,
        'formula',
        {color: P.white, a: clamp(tFinalZ * 1.4), write: tFinalZ, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s46: QUESTION HOLD #3 — Quick Drill: Left-Tail Symmetry P(X <= 0)
  // kind: "question", holdFrames: 180.
  // - Countdown zone x in [810, 1110], y in [700, 960] stays 100% SPOTLESS #000000!
  // - All visual motion settles cleanly before freezeF = row.frames - 15 (3265)
  //   so there is ZERO shimmer during the final breath and the 180f hold!
  // --------------------------------------------------------------------------
  s46_negative_z_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3265 (= speechFrames - 15); story.ts holds shot.frames-1 across holdFrames
    const f = Math.min(b.frame, freezeF);

    const intro = ease(f / 28);
    const tDist = rampAt(f, 493, 56); // "same[493] Normal[520] distribution[539]"
    const tLeftTail = rampAt(f, 1253, 68); // "X[1253] falls[1274] at or below[1336] zero[1361]"
    const tHalfSig = rampAt(f, 1592, 52); // "half[1592] a standard deviation[1637] to the left[1690]"
    const tStd = rampAt(f, 1775, 68); // "Standardizing[1775] zero[1808]"
    const tStdEq = rampAt(f, 1860, 76); // "z[1860] equals zero minus two divided by four"
    const tNegHalf = rampAt(f, 2101, 56); // "minus[2101] zero[2132] point five zero[2194]"
    const tCuePhi = rampAt(f, 2410, 64); // "capital[2410] Phi[2431] of plus 0.50 equals 0.6915"
    const tPrompt = rampAt(f, 2996, 64); // phaseSwap -> h2In rises at 3032 on "what[3030] is the exact probability", settles 3060 << 3265

    const [h1Out, h2In] = phaseSwap(tPrompt);

    // Top Hero Header (y = 84, completely above y = 700)
    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\text{Same Distribution: }\\; X \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu = 2},\\; \\textcolor{${P.green}}{\\sigma^2 = 16}) \\quad (\\sigma = 4)`,
        960,
        84,
        36,
        'formula',
        {color: P.white, a: intro * h1Out, glow: 8},
      );
    }
    if (h2In > 0.005) {
      g.tex(
        `\\text{Given } \\textcolor{${P.cyan}}{\\Phi(0.50) = 0.6915},\\quad \\text{what is } \\textcolor{${P.gold}}{\\mathbb{P}(X \\le 0)}\\text{?}`,
        960,
        84,
        38,
        'formula',
        {color: P.white, a: h2In, glow: 12},
      );
    }

    // LEFT STAGE: Original Bell X ~ N(2, 4^2)
    // Strictly inside x in [120, 775] (<< 810) and y in [200, 635] (<< 700)!
    const axX = createAxes2D({
      x0: 125,
      x1: 775,
      y0: 595,
      y1: 270,
      xRange: [-10, 14],
      yRange: [0, 0.135],
    });
    drawAxes2D(g, axX, {
      a: intro * 0.9,
      xTicks: [-6, -2, 0, 2, 6, 10],
      yTicks: [],
      gridAlpha: 0.09,
    });
    safeText(g, 'Original Bell  N(2, 4²)', 450, 206, 23, 'anchor', {
      color: P.cyan,
      a: Math.max(intro * 0.75, tDist),
      weight: 700,
    });

    // Mean line at x = 2
    const x2Px = axX.px(2);
    g.line([x2Px, axX.y0, x2Px, axX.py(normalPdf(2, 2, 4))], P.gloss, 1.8, intro * 0.62, false, false, true);
    g.tex(`\\mu = 2`, x2Px + 42, axX.y1 + 14, 21, 'formula', {color: P.gloss, a: intro * 0.88});

    // Left tail X <= 0 shaded coral
    if (tLeftTail > 0.01) {
      const shadeX = mix(-10, 0, tLeftTail);
      drawShadedUnderCurve(g, axX, (x) => normalPdf(x, 2, 4), -10, shadeX, P.coral, {
        fillAlpha: 0.34,
        a: tLeftTail,
        steps: 60,
      });
      const x0Px = axX.px(0);
      const y0Px = axX.py(normalPdf(0, 2, 4));
      g.line([x0Px, axX.y0, x0Px, axX.y1 + 28], P.coral, 2.8, tLeftTail * 0.96, false, true, true, 10);
      drawGlowDot(g, x0Px, y0Px, 7, P.coral, {a: tLeftTail, glow: 12, main: true});
      g.tex(`\\textcolor{${P.coral}}{x = 0}`, x0Px - 44, axX.y1 + 38, 22, 'formula', {a: tLeftTail, glow: 8});

      // Brace showing -2 = -0.5 sigma offset from mean (synced to "half a standard deviation to the left")
      if (tHalfSig > 0.01) {
        drawBrace(g, x0Px, x2Px, 294, {dir: 'up', depth: 12, color: P.gold, st: 2.0, a: tHalfSig, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{-0.5\\sigma}`, (x0Px + x2Px) * 0.5, 254, 22, 'formula', {
          a: tHalfSig,
          glow: 6,
        });
      }
    }

    drawCurve2D(g, axX, (x) => normalPdf(x, 2, 4), {
      color: P.cyan,
      st: 3.8,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 100,
    });

    // Bottom-left prompt strictly left of x = 810 (centered at x = 450), synced with h2In on "what is the exact probability"
    if (h2In > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{P}(X \\le 0) = \\;?}`, 450, 748, 36, 'formula', {
        a: h2In,
        glow: 12,
      });
    }

    // UPPER CENTER BRIDGE (strictly above y = 370 << 700, zero intrusion into countdown zone!)
    if (tStd > 0.01) {
      drawCalloutArc(g, [792, 390], [1128, 390], {
        bend: 0.22,
        color: P.gold,
        st: 2.6,
        a: tStd * 0.92,
        t: tStd,
        arrow: true,
        glow: 10,
      });
      if (tStdEq > 0.01) {
        g.tex(`z = \\frac{0 - 2}{4} = \\textcolor{${P.coral}}{-0.50}`, 960, 292, 26, 'formula', {
          color: P.white,
          a: clamp(tStdEq * 1.4),
          write: tStdEq,
          glow: 8,
        });
      }
    }

    // RIGHT STAGE: Standardized Bell Z ~ N(0, 1)
    // Strictly inside x in [1145, 1800] (>> 1110) and y in [200, 635] (<< 700)!
    if (tStd > 0.01) {
      const axZ = createAxes2D({
        x0: 1145,
        x1: 1795,
        y0: 595,
        y1: 270,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.45],
      });
      drawAxes2D(g, axZ, {
        a: tStd * 0.9,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [],
        gridAlpha: 0.09,
      });
      safeText(g, 'Standard Normal  N(0, 1)', 1470, 206, 23, 'anchor', {
        color: P.gold,
        a: tStd,
        weight: 700,
      });

      // Mirror axis z = 0
      g.line([axZ.px(0), axZ.y0, axZ.px(0), axZ.y1 + 10], P.gloss, 1.6, tStd * 0.58, false, false, true);

      // Coral shaded left tail Z <= -0.50 synced to "minus zero point five zero"
      if (tNegHalf > 0.01) {
        const aNeg = tStd * tNegHalf;
        drawShadedUnderCurve(g, axZ, (z) => normalPdf(z, 0, 1), -3.4, -0.5, P.coral, {
          fillAlpha: 0.36,
          a: aNeg,
          steps: 56,
        });
        const sxNeg = axZ.px(-0.5);
        const syNeg = axZ.py(normalPdf(-0.5, 0, 1));
        g.line([sxNeg, axZ.y0, sxNeg, axZ.y1 + 26], P.coral, 2.8, aNeg * 0.96, false, true, true, 10);
        drawGlowDot(g, sxNeg, syNeg, 7, P.coral, {a: aNeg, glow: 12, main: true});
        g.tex(`\\textcolor{${P.coral}}{-0.50}`, sxNeg - 48, axZ.y1 + 38, 22, 'formula', {a: aNeg, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{?}`, axZ.px(-1.35), 510, 34, 'formula', {a: aNeg, glow: 10});
      }

      // Reference cue at +0.50 showing Phi(+0.50) = 0.6915
      if (tCuePhi > 0.01) {
        const sxPos = axZ.px(0.5);
        const syPos = axZ.py(normalPdf(0.5, 0, 1));
        g.line([sxPos, axZ.y0, sxPos, syPos], P.cyan, 2.4, tCuePhi * 0.92, false, false, true, 8);
        drawGlowDot(g, sxPos, syPos, 6.5, P.cyan, {a: tCuePhi, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{+0.50}`, sxPos + 50, axZ.y1 + 38, 22, 'formula', {a: tCuePhi, glow: 6});
      }

      drawCurve2D(g, axZ, (z) => normalPdf(z, 0, 1), {
        color: P.gold,
        st: 3.8,
        a: tStd,
        t: tStd,
        glow: 10,
        steps: 100,
      });

      // Bottom-right reference cue strictly right of x = 1110 (centered at x = 1470)
      if (tCuePhi > 0.01) {
        g.tex(`\\textcolor{${P.cyan}}{\\Phi(0.50) = 0.6915}`, 1470, 748, 34, 'formula', {
          a: tCuePhi,
          glow: 10,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s47: Completing Both Table Lookups
  // Phase 1: Reveals P(X <= 0) = 1 - 0.6915 = 0.3085.
  // Phase 2A: Booktabs lookup for P(X <= 3) = Phi(0.25), row 0.2 x col .05 = 0.5987.
  // Phase 2B: Twin synchronized bells N(2, 4^2) and N(0, 1) displaying identical
  //           shaded area 0.5987 side by side.
  // --------------------------------------------------------------------------
  s47_board_problem_phi_025: (g, b) => {
    const intro = b.intro(0.45);
    const tSym1 = onAt(b, 160, 64); // "symmetry[158] gives capital Phi of minus 0.50 = 1 - Phi(0.50)"
    const tSym2 = onAt(b, 607, 56); // "one[607] minus[631] 0.6915[650-761]"
    const tSym3Hdr = onAt(b, 800, 56); // phaseSwap header ? -> 0.3085 ("equaling[793] exactly[812] zero[836]")
    const tSym3 = onAt(b, 836, 54); // "zero[836] point three zero eight five[943]"
    const tUnder31 = onAt(b, 1002, 48); // "just[1002] under thirty one percent[1056]"

    const tPhase2 = onAt(b, 1245, 68); // "Now[1242] return[1272] to Tsitsiklis's blackboard problem"
    const tRow02 = onAt(b, 2062, 52); // "row[2068] zero point two[2123]"
    const tCol05 = onAt(b, 2212, 52); // "column[2218] zero point zero five[2293]"
    const tHit5987 = onAt(b, 2465, 56); // "zero[2471] point five nine eight seven[2552]"

    const tPhase2B = onAt(b, 2635, 68); // phaseSwap -> p2BIn rises at 2673 on "glow[2677] side by side"
    const tTwinShadeL = onAt(b, 2826, 84); // "shaded[2826] area below x = 3 under N(2, 16)"
    const tTwinShadeR = onAt(b, 3145, 84); // "shaded[3145] area below z = 0.25 under N(0, 1)"
    const tTwinEq = onAt(b, 3560, 76); // "exact[3560] probability 0.5987" (finishes 3636 <= 4010)

    const [p1Out, p2In] = phaseSwap(tPhase2);
    const [p2AOut, p2BIn] = phaseSwap(tPhase2B);
    const [p1QOut, p1AnsIn] = phaseSwap(tSym3Hdr);

    // ========================================================================
    // PHASE 1 (0 .. 1275): Negative-Tail Symmetry Resolution -> 0.3085
    // ========================================================================
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      if (p1QOut > 0.01) {
        g.tex(
          `\\textcolor{${P.coral}}{\\mathbb{P}(X \\le 0)} = \\textcolor{${P.coral}}{\\Phi(-0.50)} = \\;?`,
          960,
          84,
          40,
          'formula',
          {color: P.white, a: a1 * p1QOut, glow: 10},
        );
      }
      if (p1AnsIn > 0.01) {
        g.tex(
          `\\textcolor{${P.coral}}{\\mathbb{P}(X \\le 0)} = \\textcolor{${P.coral}}{\\Phi(-0.50)} = \\textcolor{${P.green}}{0.3085}`,
          960,
          84,
          40,
          'formula',
          {color: P.white, a: a1 * p1AnsIn, glow: 12},
        );
      }

      // Left stage: Symmetric N(0, 1) bell with matching left & right tails (30.85%)
      const ax1 = createAxes2D({
        x0: 135,
        x1: 940,
        y0: 660,
        y1: 265,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.45],
      });
      drawAxes2D(g, ax1, {
        a: a1 * 0.9,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0, 0.2, 0.4],
        gridAlpha: 0.1,
      });
      safeText(g, 'Symmetric Tails of N(0, 1)', 538, 214, 24, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      g.line([ax1.px(0), ax1.y0, ax1.px(0), ax1.y1], P.gloss, 1.6, a1 * 0.6, false, false, true);
      drawShadedUnderCurve(g, ax1, (z) => normalPdf(z, 0, 1), -3.4, -0.5, P.coral, {
        fillAlpha: 0.36,
        a: a1,
        steps: 56,
      });
      drawShadedUnderCurve(g, ax1, (z) => normalPdf(z, 0, 1), 0.5, 3.4, P.green, {
        fillAlpha: 0.32,
        a: a1 * tSym1,
        steps: 56,
      });
      drawCurve2D(g, ax1, (z) => normalPdf(z, 0, 1), {
        color: P.cyan,
        st: 3.8,
        a: a1,
        glow: 10,
        steps: 100,
      });

      g.line([ax1.px(-0.5), ax1.y0, ax1.px(-0.5), ax1.py(normalPdf(-0.5, 0, 1))], P.coral, 2.8, a1, false, true, false, 10);
      g.line([ax1.px(0.5), ax1.y0, ax1.px(0.5), ax1.py(normalPdf(0.5, 0, 1))], P.green, 2.8, a1 * tSym1, false, true, false, 10);
      drawCalloutArc(g, [ax1.px(-1.45), 425], [ax1.px(1.45), 425], {
        bend: 0.35,
        color: P.gold,
        st: 2.4,
        a: a1 * tSym1,
        t: tSym1,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.coral}}{30.85\\%}`, ax1.px(-1.45), 555, 28, 'formula', {a: a1 * tSym3, glow: 8});
      g.tex(`\\textcolor{${P.green}}{30.85\\%}`, ax1.px(1.45), 555, 28, 'formula', {a: a1 * tSym3, glow: 8});
      g.tex(`-0.50`, ax1.px(-0.5), 716, 22, 'formula', {color: P.coral, a: a1});
      g.tex(`+0.50`, ax1.px(0.5), 716, 22, 'formula', {color: P.green, a: a1 * tSym1});

      // Right stage: Clean 3-line symmetry calculation
      g.line([1015, 200, 1015, 760], P.axis, 1.3, a1 * 0.44, false, false, true);
      safeText(g, 'Left-Tail Symmetry', 1435, 224, 25, 'anchor', {color: P.gold, a: a1, weight: 700});

      if (tSym1 > 0.01) {
        g.tex(`\\Phi(-0.50) = 1 - \\Phi(0.50)`, 1435, 330, 34, 'formula', {
          color: P.white,
          a: a1 * clamp(tSym1 * 1.4),
          write: tSym1,
          glow: 8,
        });
      }
      if (tSym2 > 0.01) {
        g.tex(`= 1 - \\textcolor{${P.cyan}}{0.6915}`, 1435, 445, 36, 'formula', {
          color: P.white,
          a: a1 * clamp(tSym2 * 1.4),
          write: tSym2,
          glow: 8,
        });
      }
      if (tSym3 > 0.01) {
        drawPolyStrip(g, 1170, 528, 1700, 622, {
          fill: P.green,
          line: P.green,
          fillAlpha: 0.16 * tSym3,
          st: 2.2,
          a: a1 * tSym3,
          glow: 10,
        });
        g.tex(`= \\textcolor{${P.green}}{0.3085}`, 1435, 575, 44, 'formula', {
          color: P.white,
          a: a1 * clamp(tSym3 * 1.4),
          write: tSym3,
          glow: 14,
        });
        if (tUnder31 > 0.01) {
          safeText(g, 'Just Under 31% Below Zero', 1435, 682, 23, 'anchor', {
            color: P.coral,
            a: a1 * tUnder31,
            weight: 700,
          });
        }
      }
    }

    // ========================================================================
    // PHASE 2A (1283 .. 2665): Booktabs Table Lookup for Phi(0.25) = 0.5987
    // ========================================================================
    if (p2In > 0.005 && p2AOut > 0.005) {
      const a2A = p2In * p2AOut;
      const [qOut, ansIn] = phaseSwap(tHit5987);

      if (qOut > 0.01) {
        g.tex(
          `\\text{Board Problem: }\\; \\mathbb{P}(X \\le 3) = \\textcolor{${P.gold}}{\\Phi(0.25)} = \\;?`,
          960,
          82,
          38,
          'formula',
          {color: P.white, a: a2A * qOut, glow: 10},
        );
      }
      if (ansIn > 0.01) {
        g.tex(
          `\\text{Board Problem: }\\; \\mathbb{P}(X \\le 3) = \\textcolor{${P.gold}}{\\Phi(0.25)} = \\textcolor{${P.green}}{0.5987}`,
          960,
          82,
          38,
          'formula',
          {color: P.white, a: a2A * ansIn, glow: 12},
        );
      }

      // Left booktabs table: rows 0.0..0.6, cols .00..05 -> Row 0.2 x Col .05 = 0.5987
      if (tRow02 > 0.01) {
        g.tex(`\\text{Row } \\textcolor{${P.cyan}}{0.2} \\;\\times\\; \\text{Col } \\textcolor{${P.gold}}{.05}`, 526, 152, 24, 'formula', {
          color: P.white,
          a: a2A * tRow02,
        });
      }

      drawPhiBooktabsTable(g, {
        x0: 96,
        y0: 184,
        rows: [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
        cols: [0.0, 0.01, 0.02, 0.03, 0.04, 0.05],
        rowH: 60,
        labelColW: 102,
        colW: 126,
        a: a2A,
        targetRowIdx: 2, // 0.2
        targetColIdx: 5, // .05
        rowHi: tRow02,
        colHi: tCol05,
        cellHi: tHit5987,
        cellColor: P.green,
      });

      if (tHit5987 > 0.01) {
        g.tex(`\\textcolor{${P.green}}{\\Phi(0.25) = 0.5987}`, 526, 742, 38, 'formula', {
          a: a2A * tHit5987,
          glow: 12,
        });
      }

      // Right synchronized Standard Normal bell shaded to z = 0.25
      const axR = createAxes2D({
        x0: 1085,
        x1: 1820,
        y0: 590,
        y1: 255,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.46],
      });
      drawAxes2D(g, axR, {
        a: a2A * 0.92,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0, 0.2, 0.4],
        gridAlpha: 0.1,
      });
      safeText(g, 'Standard Normal  N(0, 1)', 1452, 206, 24, 'anchor', {
        color: P.green,
        a: a2A,
        weight: 700,
      });

      drawShadedUnderCurve(g, axR, (z) => normalPdf(z, 0, 1), -3.4, 0.25, P.green, {
        fillAlpha: 0.32,
        a: a2A,
        steps: 72,
      });
      drawCurve2D(g, axR, (z) => normalPdf(z, 0, 1), {
        color: P.green,
        st: 4.0,
        a: a2A,
        glow: 12,
        steps: 100,
      });

      const sx025 = axR.px(0.25);
      const sy025 = axR.py(normalPdf(0.25, 0, 1));
      g.line([sx025, axR.y0, sx025, axR.y1 + 10], P.gold, 2.8, a2A * 0.95, false, true, true, 10);
      drawGlowDot(g, sx025, sy025, 7.5, P.gold, {a: a2A, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{z = 0.25}`, sx025 + 78, axR.y1 + 26, 25, 'formula', {a: a2A, glow: 8});

      if (tHit5987 > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{0.5987}`, axR.px(-0.55), 485, 34, 'formula', {
          a: a2A * tHit5987,
          glow: 12,
        });
      }
    }

    // ========================================================================
    // PHASE 2B (2670 .. 4025): Twin Synchronized Bells N(2, 4^2) vs N(0, 1)
    // ========================================================================
    if (p2BIn > 0.005) {
      g.tex(
        `\\text{Identical Shaded Area: }\\; \\textcolor{${P.cyan}}{\\mathcal{N}(2,\\, 4^2)} \\;\\longleftrightarrow\\; \\textcolor{${P.green}}{\\mathcal{N}(0,\\, 1)}`,
        960,
        82,
        36,
        'formula',
        {color: P.white, a: p2BIn, glow: 12},
      );

      // Left Twin Bell: X ~ N(2, 4^2), shaded up to x = 3
      const axL = createAxes2D({
        x0: 115,
        x1: 845,
        y0: 635,
        y1: 280,
        xRange: [-10, 14],
        yRange: [0, 0.135],
      });
      drawAxes2D(g, axL, {
        a: p2BIn * 0.92,
        xTicks: [-6, -2, 2, 6, 10],
        yTicks: [],
        gridAlpha: 0.1,
      });
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(2,\\, 16)}`, 480, 224, 28, 'formula', {
        a: p2BIn,
        glow: 8,
      });

      const xShade = mix(-10, 3, tTwinShadeL);
      if (tTwinShadeL > 0.01) {
        drawShadedUnderCurve(g, axL, (x) => normalPdf(x, 2, 4), -10, xShade, P.cyan, {
          fillAlpha: 0.32,
          a: p2BIn * clamp(tTwinShadeL * 2),
          steps: 72,
        });
      }
      drawCurve2D(g, axL, (x) => normalPdf(x, 2, 4), {
        color: P.cyan,
        st: 4.0,
        a: p2BIn,
        glow: 12,
        steps: 100,
      });

      const sx3 = axL.px(3);
      const sy3 = axL.py(normalPdf(3, 2, 4));
      g.line([sx3, axL.y0, sx3, axL.y1 + 12], P.gold, 2.8, p2BIn * 0.95, false, true, true, 10);
      drawGlowDot(g, sx3, sy3, 7.5, P.gold, {a: p2BIn, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{x = 3}`, sx3 + 56, axL.y1 + 26, 25, 'formula', {a: p2BIn, glow: 8});
      if (tTwinEq > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{0.5987}`, axL.px(-0.2), 535, 34, 'formula', {
          a: p2BIn * tTwinEq,
          glow: 12,
        });
      }

      // Right Twin Bell: Z ~ N(0, 1), shaded up to z = 0.25
      const axR = createAxes2D({
        x0: 1075,
        x1: 1805,
        y0: 635,
        y1: 280,
        xRange: [-3, 3],
        yRange: [0, 0.46],
      });
      drawAxes2D(g, axR, {
        a: p2BIn * 0.92,
        xTicks: [-2, -1, 0, 1, 2],
        yTicks: [],
        gridAlpha: 0.1,
      });
      g.tex(`\\textcolor{${P.green}}{Z \\sim \\mathcal{N}(0,\\, 1)}`, 1440, 224, 28, 'formula', {
        a: p2BIn,
        glow: 8,
      });

      const zShade = mix(-3, 0.25, tTwinShadeR);
      if (tTwinShadeR > 0.01) {
        drawShadedUnderCurve(g, axR, (z) => normalPdf(z, 0, 1), -3, zShade, P.green, {
          fillAlpha: 0.32,
          a: p2BIn * clamp(tTwinShadeR * 2),
          steps: 72,
        });
      }
      drawCurve2D(g, axR, (z) => normalPdf(z, 0, 1), {
        color: P.green,
        st: 4.0,
        a: p2BIn,
        glow: 12,
        steps: 100,
      });

      const sxZ = axR.px(0.25);
      const syZ = axR.py(normalPdf(0.25, 0, 1));
      g.line([sxZ, axR.y0, sxZ, axR.y1 + 12], P.gold, 2.8, p2BIn * 0.95, false, true, true, 10);
      drawGlowDot(g, sxZ, syZ, 7.5, P.gold, {a: p2BIn, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{z = 0.25}`, sxZ + 72, axR.y1 + 26, 25, 'formula', {a: p2BIn, glow: 8});
      if (tTwinEq > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{0.5987}`, axR.px(-0.55), 535, 34, 'formula', {
          a: p2BIn * tTwinEq,
          glow: 12,
        });
      }

      // Center Golden Equivalence Emblem + Top Standardization Arc
      drawRing(g, 960, 468, 42, P.gold, {st: 2.8, a: p2BIn * 0.9, glow: 12});
      drawRing(g, 960, 468, 54, P.gold, {st: 1.2, a: p2BIn * 0.45, glow: 6});
      g.tex(`=`, 960, 468, 42, 'formula', {color: P.gold, a: p2BIn, glow: 12});

      drawCalloutArc(g, [820, 274], [1100, 274], {
        bend: 0.2,
        color: P.gold,
        st: 2.4,
        a: p2BIn * 0.9,
        t: p2BIn,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{Z = \\tfrac{X - 2}{4}}`, 960, 212, 24, 'formula', {a: p2BIn, glow: 8});

      // Grand Bottom Identity
      if (tTwinEq > 0.01) {
        g.booktabsRule(360, 1560, 718, P.gold, {a: p2BIn * tTwinEq * 0.72, double: false});
        g.tex(
          `\\textcolor{${P.cyan}}{\\mathbb{P}(X \\le 3)} \\;=\\; \\textcolor{${P.green}}{\\mathbb{P}(Z \\le 0.25)} \\;=\\; \\textcolor{${P.gold}}{0.5987}`,
          960,
          776,
          40,
          'formula',
          {color: P.white, a: p2BIn * clamp(tTwinEq * 1.4), write: tTwinEq, glow: 14},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s48: Chapter 2 vs Chapter 3 & Lecture 9
  // Tsitsiklis's closing grand Rosetta Stone — clean booktabs two-column
  // alignment of Chapter 2 Discrete (p_X, sum, E, var, F_X) vs Chapter 3
  // Continuous (f_X, int, E, var, F_X), opening two radiant horizon portals
  // to Lecture 9: Joint PDFs f_{X,Y}(x,y) and Conditional PDFs f_{X|Y}(x|y).
  // --------------------------------------------------------------------------
  s48_ch2_ch3_grand_map: (g, b) => {
    const intro = b.intro(0.5);
    const tColLeft = onAt(b, 559, 48); // "Chapter[559] Two[578] on the left[634]"
    const tColRight = onAt(b, 674, 48); // "Chapter[674] Three[691] on the right[722]"

    // Left (Discrete) row reveals synced to exact spoken concepts in S03 [1036..1410]
    const tD1 = onAt(b, 1036, 48); // "probability[1036] mass[1056] functions[1084] p_X"
    const tD2 = onAt(b, 1198, 44); // "probabilities[1198-1224]"
    const tD3 = onAt(b, 1264, 44); // "expectations[1264-1289]"
    const tD4 = onAt(b, 1316, 48); // "variances[1316-1343] are computed with sums"

    // Right (Continuous) row reveals synced to exact spoken concepts in S04 [1630..1946]
    const tC1 = onAt(b, 1630, 48); // "probability[1630] density[1650] functions[1686] f_X"
    const tC2 = onAt(b, 1810, 44); // "exact[1810] same[1830] quantities[1847]"
    const tC3 = onAt(b, 1855, 44); // "quantities... are computed[1884]"
    const tC4 = onAt(b, 1901, 46); // "with[1901] integrals[1916-1946]"

    // Unifying CDF bridge synced to S04 [2003..2381]
    const tCdf = onAt(b, 2003, 64); // "Cumulative[2003] Distribution[2023] Function[2060] F_X"

    // Lecture 9 Horizon Portals synced to S05–S06 [2666..3709] (strictly <= 3710 = speechFrames - 15)
    const tHorizon = onAt(b, 2666, 56); // "await[2666] their continuous[2702] counterparts[2730]"
    const tJoint = onAt(b, 2813, 60); // "joint[2813] probability mass functions[2875]"
    const tCond = onAt(b, 3026, 60); // "conditional[3026] probability mass functions[3108]"
    const tJointPdf = onAt(b, 3198, 52); // "joint[3198] densities[3217]"
    const tCondPdf = onAt(b, 3260, 52); // "conditional[3260] densities[3286]"
    const tRates = onAt(b, 3675, 34); // "in[3677] Lecture[3691] Nine[3701]" (finishes 3709 <= 3710)

    // Top Hero Header
    safeText(g, 'MIT 6.041  ·  Probability Rosetta Stone', 960, 74, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Booktabs Two-Column Rosetta Stone (x in [115, 1805], y in [124, 588], ZERO g.rect()!)
    const xL = 115;
    const xR = 1805;
    const xLbl = 142;
    const xDisc = 695;
    const xMid = 1045;
    const xCont = 1415;

    g.booktabsRule(xL, xR, 124, P.gloss, {a: intro * 0.9, double: true});
    safeText(g, 'Concept', xLbl, 156, 22, 'anchor', {color: P.gloss, a: intro * 0.9, align: 'left', weight: 700});
    if (tColLeft > 0.01) {
      safeText(g, 'Chapter 2  ·  Discrete', xDisc, 156, 24, 'anchor', {
        color: P.cyan,
        a: tColLeft,
        weight: 700,
      });
    }
    if (tColRight > 0.01) {
      safeText(g, 'Chapter 3  ·  Continuous', xCont, 156, 24, 'anchor', {
        color: P.green,
        a: tColRight,
        weight: 700,
      });
    }
    g.line([xL, 186, xR, 186], P.gloss, 1.8, intro * 0.8);

    const rows: {
      label: string;
      y: number;
      disc: string;
      cont: string;
      tD: number;
      tC: number;
      isCdf?: boolean;
    }[] = [
      {
        label: 'Law',
        y: 226,
        disc: `\\text{PMF }\\; \\textcolor{${P.cyan}}{p_X(x)}`,
        cont: `\\text{PDF }\\; \\textcolor{${P.green}}{f_X(x)}`,
        tD: tD1,
        tC: tC1,
      },
      {
        label: 'Event Prob',
        y: 300,
        disc: `\\mathbb{P}(X \\in A) = \\sum_{x \\in A} \\textcolor{${P.cyan}}{p_X(x)}`,
        cont: `\\mathbb{P}(X \\in A) = \\int_{A} \\textcolor{${P.green}}{f_X(x)}\\,dx`,
        tD: tD2,
        tC: tC2,
      },
      {
        label: 'Expectation',
        y: 374,
        disc: `\\mathbb{E}[X] = \\sum_{x} x\\,\\textcolor{${P.cyan}}{p_X(x)}`,
        cont: `\\mathbb{E}[X] = \\int_{-\\infty}^{\\infty} x\\,\\textcolor{${P.green}}{f_X(x)}\\,dx`,
        tD: tD3,
        tC: tC3,
      },
      {
        label: 'Variance',
        y: 448,
        disc: `\\operatorname{var}(X) = \\sum_{x} (x-\\mu)^2 \\textcolor{${P.cyan}}{p_X(x)}`,
        cont: `\\operatorname{var}(X) = \\int_{-\\infty}^{\\infty} (x-\\mu)^2 \\textcolor{${P.green}}{f_X(x)}\\,dx`,
        tD: tD4,
        tC: tC4,
      },
      {
        label: 'Unifying CDF',
        y: 534,
        disc: `\\textcolor{${P.gold}}{F_X(x)} = \\sum_{k \\le x} p_X(k)`,
        cont: `\\textcolor{${P.gold}}{F_X(x)} = \\int_{-\\infty}^{x} f_X(t)\\,dt`,
        tD: tCdf,
        tC: tCdf,
        isCdf: true,
      },
    ];

    rows.forEach((r, idx) => {
      if (idx > 0 && idx < 4) {
        g.line([xL, r.y - 37, xR, r.y - 37], P.axis, 0.9, intro * 0.28);
      }
      if (r.isCdf) {
        g.line([xL, 490, xR, 490], P.gold, 1.5, tCdf * 0.65);
        drawPolyStrip(g, xL, 494, xR, 574, {fill: P.gold, fillAlpha: 0.11 * tCdf, a: tCdf});
      }

      const rowVis = Math.max(r.tD, r.tC);
      if (rowVis > 0.01) {
        safeText(g, r.label, xLbl, r.y, 21, 'anchor', {
          color: r.isCdf ? P.gold : P.gloss,
          a: rowVis * 0.94,
          align: 'left',
          weight: r.isCdf ? 700 : 400,
        });
      }
      if (r.tD > 0.01) {
        g.tex(r.disc, xDisc, r.y, 26, 'formula', {
          color: P.white,
          a: clamp(r.tD * 1.4),
          write: r.tD,
          glow: r.isCdf ? 10 : 6,
        });
      }
      if (r.tC > 0.01) {
        g.tex(r.cont, xCont, r.y, 26, 'formula', {
          color: P.white,
          a: clamp(r.tC * 1.4),
          write: r.tC,
          glow: r.isCdf ? 10 : 6,
        });
        // Luminous gold correspondence arrow between Chapter 2 and Chapter 3
        g.tex(r.isCdf ? `\\equiv` : `\\longleftrightarrow`, xMid, r.y, 24, 'formula', {
          color: P.gold,
          a: r.tC * 0.9,
          glow: 8,
        });
      }
    });

    g.booktabsRule(xL, xR, 582, P.gloss, {a: intro * 0.9, double: true});

    // ========================================================================
    // TWO RADIANT HORIZON PORTALS TO LECTURE 9 (y in [610, 845])
    // ========================================================================
    if (tHorizon > 0.01) {
      safeText(g, 'Lecture 9 Horizon  ·  Multivariate Worlds', 960, 620, 23, 'anchor', {
        color: P.gold,
        a: tHorizon,
        weight: 700,
      });
    }

    // Left Radiant Portal: Joint PDFs f_{X,Y}(x, y)
    if (tJoint > 0.01) {
      const pCx = 540;
      const pCy = 746;
      const outer = circlePoints(pCx, pCy, 320, 80, 64);
      const inner = circlePoints(pCx, pCy, 296, 66, 64);
      g.poly(outer, {fill: P.cyan, fillAlpha: 0.09 * tJoint, a: tJoint, st: 0, main: false});
      g.poly(inner, {fill: P.purple, fillAlpha: 0.08 * tJoint, a: tJoint, st: 0, main: false});
      g.path(outer, P.cyan, 2.8, tJoint * 0.92, true, false, 14);
      g.path(inner, P.purple, 1.4, tJoint * 0.6, false, true, 8);

      // Flow arc descending from Rosetta Stone into Joint Portal
      drawCalloutArc(g, [695, 586], [pCx, pCy - 84], {
        bend: 0.12,
        color: P.cyan,
        st: 2.2,
        a: tJoint * 0.85,
        t: tJoint,
        arrow: true,
        glow: 10,
      });

      g.tex(`p_{X,Y}(x,y)`, pCx - 168, pCy - 10, 23, 'formula', {color: P.gloss, a: tJoint * 0.85});
      if (tJointPdf > 0.01) {
        g.tex(`\\longrightarrow`, pCx - 54, pCy - 10, 24, 'formula', {color: P.gold, a: tJointPdf, glow: 8});
        g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,\\, y)}`, pCx + 106, pCy - 10, 32, 'formula', {
          a: clamp(tJointPdf * 1.4),
          write: tJointPdf,
          glow: 12,
        });
        safeText(g, 'Joint PDFs', pCx, pCy + 34, 22, 'anchor', {
          color: P.lightCyan,
          a: tJointPdf,
          weight: 700,
        });
      }
    }

    // Right Radiant Portal: Conditional PDFs f_{X|Y}(x|y)
    if (tCond > 0.01) {
      const pCx = 1380;
      const pCy = 746;
      const outer = circlePoints(pCx, pCy, 320, 80, 64);
      const inner = circlePoints(pCx, pCy, 296, 66, 64);
      g.poly(outer, {fill: P.gold, fillAlpha: 0.09 * tCond, a: tCond, st: 0, main: false});
      g.poly(inner, {fill: P.green, fillAlpha: 0.08 * tCond, a: tCond, st: 0, main: false});
      g.path(outer, P.gold, 2.8, tCond * 0.92, true, false, 14);
      g.path(inner, P.green, 1.4, tCond * 0.6, false, true, 8);

      // Flow arc descending from Rosetta Stone into Conditional Portal
      drawCalloutArc(g, [1415, 586], [pCx, pCy - 84], {
        bend: -0.12,
        color: P.gold,
        st: 2.2,
        a: tCond * 0.85,
        t: tCond,
        arrow: true,
        glow: 10,
      });

      g.tex(`p_{X\\mid Y}(x\\mid y)`, pCx - 168, pCy - 10, 23, 'formula', {color: P.gloss, a: tCond * 0.85});
      if (tCondPdf > 0.01) {
        g.tex(`\\longrightarrow`, pCx - 50, pCy - 10, 24, 'formula', {color: P.gold, a: tCondPdf, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{f_{X\\mid Y}(x\\mid y)}`, pCx + 110, pCy - 10, 32, 'formula', {
          a: clamp(tCondPdf * 1.4),
          write: tCondPdf,
          glow: 12,
        });
        safeText(g, 'Conditional PDFs', pCx, pCy + 34, 22, 'anchor', {
          color: P.gold,
          a: tCondPdf,
          weight: 700,
        });
      }
    }

    // Center subtle unifying spark between both Lecture 9 portals
    if (tRates > 0.01) {
      drawGlowDot(g, 960, 746, 6.5, P.gold, {a: tRates, glow: 14});
      safeText(g, 'Lecture 9', 960, 786, 21, 'anchor', {color: P.gold, a: tRates, weight: 700});
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
