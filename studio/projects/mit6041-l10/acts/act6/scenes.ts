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
  drawGrid3D,
  drawRing,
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
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Mathematical Models & Pure-Geometry Helpers (ZERO g.rect() boxes!)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Exact normalized Gaussian density N(mu, sigma^2). */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/**
 * Exact unit-area asymmetric "weird-shaped" continuous PDF supported on [-1, 2]:
 *   u = (x + 1) / 3 in [0, 1], dx = 3 du.
 *   B(3, 8) = 1/360 and B(7, 3) = 1/252, so:
 *   int_{-1}^{2} weirdPdf(x) dx = 3 * (0.66 * 120 / 360 + 0.34 * 84 / 252) = 0.66 + 0.34 = 1.000000 exact!
 *   Tall left peak ~0.671 at x = -0.33, deep valley ~0.266 at x = 0.50, lower right hump ~0.323 at x = 1.25.
 *   Strong left-right asymmetry makes horizontal mirroring (a < 0) unmistakably clear!
 */
function weirdPdf(x: number): number {
  if (x <= -1 || x >= 2) return 0;
  const u = (x + 1) / 3;
  const v = 1 - u;
  const u2 = u * u;
  const v2 = v * v;
  const peakL = 0.66 * 120 * u2 * v2 * v2 * v2 * v; // u^2 (1 - u)^7
  const peakR = 0.34 * 84 * u2 * u2 * u2 * v2; // u^6 (1 - u)^2
  return peakL + peakR;
}

/** Exact cruise-control derived density f_T(t) = 20 / (3 t^2) on [10/3, 20/3]. */
function cruisePdf(t: number): number {
  if (t < 10 / 3 || t > 20 / 3) return 0;
  return 20 / (3 * t * t);
}

/** Crisp single or double typographic rule on pure #000000 velvet stages. */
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

/** Axis-aligned quad drawn strictly via g.poly (zero g.rect() flowchart boxes). */
function drawPolyStrip(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    line,
    fillAlpha = 0.14,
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
  if (a <= 0.008) return;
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

/** Smooth filled region between fn(x) and baseline y = 0 (works for both positive & negative curves!). */
function drawSignedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {
    fillAlpha = 0.26,
    a = 1,
    steps = 80,
    fill2,
  }: {
    fillAlpha?: number;
    a?: number;
    steps?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || xEnd <= xStart + 1e-4) return;
  const yZero = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yZero]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const val = fn(xv);
    const sy = Math.max(ax.y1 - 4, Math.min(ax.y0 + 4, ax.py(Number.isFinite(val) ? val : 0)));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yZero]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: false});
}

/** Crisp glowing vector checkmark drawn via g.path. */
function drawCheckmark(g: Stage, cx: number, cy: number, r: number, color: string, a: number, glow = 10): void {
  if (a <= 0.008) return;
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

/** Closed circle polygon points for constellation halos. */
function circlePoints(cx: number, cy: number, rx: number, ry: number, segs = 48): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Hand-inked sampled curve over a 2D axis on archival 300gsm cotton paper. */
function drawInkCurve2D(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  {
    steps = 36,
    st = 2.4,
    a = 1,
    t = 1,
    dashed = false,
    seed = 41,
  }: {
    steps?: number;
    st?: number;
    a?: number;
    t?: number;
    dashed?: boolean;
    seed?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xEnd = mix(xMin, xMax, u);
  const segCount = Math.max(2, Math.round(steps * u));
  for (let i = 0; i < segCount; i++) {
    const xa = mix(xMin, xEnd, i / segCount);
    const xb = mix(xMin, xEnd, (i + 1) / segCount);
    const ya = Math.max(ax.y1, Math.min(ax.y0, ax.py(fn(xa))));
    const yb = Math.max(ax.y1, Math.min(ax.y0, ax.py(fn(xb))));
    g.inkLine([ax.px(xa), ya, ax.px(xb), yb], color, {
      st,
      a,
      dashed,
      wobble: 0.16,
      wetTip: false,
      seed: seed + i * 7,
    });
  }
}

// ============================================================================
// ACT 6 SCENES — LINEAR MAPS Y = aX + b, NEGATIVE SLOPES, NORMAL INVARIANCE,
// ARCHIVAL PLATE III & LECTURE 10 GRAND CONSTELLATION
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Proof by Picture — Stretching X to Z = 2X
  // frames=3989 | speechFrames=3950 | maxAnimFinish<=3935
  // --------------------------------------------------------------------------
  s41_linear_stretch_2x: (g, b) => {
    const intro = b.intro(0.5);
    const tTitleLin = onAt(b, 248, 60); // "linear[248] transformations ... Y = aX + b[325..397]"
    const tEx2x5 = onAt(b, 690, 64); // "Y[690] equals two[745] X[770] plus five[790]"
    const tFxCurve = onAt(b, 893, 96); // "weirdly[893] shaped density f_X[1014..1031]"
    const tSuppX = onAt(b, 1085, 62); // "between minus one[1090] and plus two[1153]"
    const tStepZ = onAt(b, 1484, 60); // "doubled variable Z[1484] equals two[1538] X[1564]"
    const tStretch = onAt(b, 1681, 165); // "stretches[1681] outward from [-1,2] to [-2,4][1889..1960]"
    const tNewSupp = onAt(b, 1889, 64); // "to minus two[1889] through four[1960]"
    const tUnits = onAt(b, 2128, 60); // "changes measurement units[2128..2148] ... twice as wide"
    const tArgZ2 = onAt(b, 2662, 72); // "puts z[2662] over two[2707] inside f_X[2755]"
    const tNever2z = onAt(b, 2808, 52); // "never[2808] two[2816] z[2842]"
    const tTest4 = onAt(b, 2898, 84); // "Test z[2898] = 4[2935]: 4/2 lands back on x = 2[3118]"
    const tAreaAlarm = onAt(b, 3289, 68); // "doubles[3289] enclosed area[3353] from one up to two[3432]"
    const tSquash = onAt(b, 3581, 110); // "squash[3581] height by one half[3636]"
    const tFinalEq = onAt(b, 3685, 110); // "f_{2X}(z) = (1/2) f_X(z/2)" (settles 3795 <= 3935!)

    const [hdr1Out, hdr2In] = phaseSwap(tEx2x5);
    const [suppOldOut, suppNewIn] = phaseSwap(tNewSupp);
    const [areaWarnOut, areaOkIn] = phaseSwap(tSquash);

    // Top Hero Header (y = 72)
    if (intro > 0.005 && hdr1Out > 0.005) {
      g.tex(
        `\\text{Linear Transformations: }\\; \\textcolor{${P.gold}}{Y = aX + b}`,
        960,
        72,
        36,
        'formula',
        {color: P.white, a: intro * clamp(tTitleLin * 1.4 + 0.001) * hdr1Out, write: tTitleLin, glow: 10},
      );
    }
    if (hdr2In > 0.005) {
      g.tex(
        `\\text{Proof by Picture: }\\; \\textcolor{${P.gold}}{Y = 2X + 5} \\quad\\cdot\\quad \\textcolor{${P.cyan}}{\\text{Step 1: } Z = 2X}`,
        960,
        72,
        34,
        'formula',
        {color: P.white, a: hdr2In, glow: 10},
      );
    }

    // LEFT GEOMETRIC STAGE: x in [-2.6, 4.6], y in [0, 0.80]
    const ax = createAxes2D({
      x0: 120,
      x1: 1155,
      y0: 668,
      y1: 222,
      xRange: [-2.6, 4.6],
      yRange: [0, 0.80],
    });

    // Horizontal axis & crisp integer ticks -2..4
    g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.5, intro * 0.92, true, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 14], P.axis, 1.5, intro * 0.52, true, false, true);
    for (const xv of [-2, -1, 0, 1, 2, 3, 4]) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], P.gloss, 1.8, intro * 0.82);
      g.tex(String(xv), sx, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: intro * 0.88});
    }
    const [axLblX, axLblZ] = phaseSwap(tStretch);
    if (intro > 0.005 && axLblX > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: intro * axLblX});
    }
    if (axLblZ > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{z}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: axLblZ});
    }

    // Original weird-shaped cyan density f_X(x) on [-1, 2]
    const stretchU = ease(tStretch);
    const squashU = ease(tSquash);
    const origDim = mix(1.0, 0.34, stretchU);

    if (tFxCurve > 0.008) {
      if (origDim > 0.05) {
        drawSignedArea(g, ax, weirdPdf, -1, 2, P.cyan, {
          fillAlpha: 0.24 * origDim,
          a: tFxCurve,
          steps: 80,
        });
        drawCurve2D(g, ax, weirdPdf, {
          xMin: -1,
          xMax: 2,
          color: P.cyan,
          st: mix(4.2, 2.2, stretchU),
          a: tFxCurve * origDim,
          t: tFxCurve,
          dashed: false,
          glow: mix(12, 3, stretchU),
          steps: 96,
        });
      }
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(-0.33), ax.py(0.73), 26, 'formula', {
        a: tFxCurve * mix(1.0, 0.52, stretchU),
        glow: 6,
      });
    }

    // Support [-1, 2] -> [-2, 4] brace cleanly below axis ticks (y = 724)
    if (tSuppX > 0.008 && suppOldOut > 0.008) {
      drawGlowDot(g, ax.px(-1), ax.y0, 6.5, P.cyan, {a: tSuppX * suppOldOut, glow: 10});
      drawGlowDot(g, ax.px(2), ax.y0, 6.5, P.cyan, {a: tSuppX * suppOldOut, glow: 10});
      drawBrace(g, ax.px(-1), ax.px(2), 722, {
        dir: 'down',
        depth: 16,
        color: P.cyan,
        st: 2.3,
        a: tSuppX * suppOldOut,
        glow: 6,
      });
      g.tex(`\\text{Support } [-1,\\, 2]`, ax.px(0.5), 774, 24, 'formula', {
        color: P.cyan,
        a: tSuppX * suppOldOut,
        glow: 6,
      });
    }

    // Live Stretched & Area-Conserving Squashed Curve Z = 2X
    if (tStretch > 0.008) {
      const curScale = mix(1.0, 2.0, stretchU);
      const curHeight = mix(1.0, 0.5, squashU);
      const curArea = curScale * curHeight; // exact: 1.00 -> 2.00 -> 1.00!
      const liveFn = (z: number) => curHeight * weirdPdf(z / curScale);
      const xLo = -1 * curScale;
      const xHi = 2 * curScale;

      // Smooth 3-stage color crossfade: gold (stretching) -> coral (area=2 alarm) -> emerald (squashed area=1)
      const alarmIn = ease(tAreaAlarm);
      const [goldA, postGoldA] = crossfade(alarmIn);
      const [coralA, greenA] = crossfade(squashU);
      const wGold = goldA;
      const wCoral = postGoldA * coralA;
      const wGreen = postGoldA * greenA;

      if (wGold > 0.01) {
        drawSignedArea(g, ax, liveFn, xLo, xHi, P.gold, {fillAlpha: 0.24 * wGold, a: tStretch, steps: 96});
        drawCurve2D(g, ax, liveFn, {xMin: xLo, xMax: xHi, color: P.gold, st: 4.2, a: tStretch * wGold, glow: 12, steps: 100});
      }
      if (wCoral > 0.01) {
        drawSignedArea(g, ax, liveFn, xLo, xHi, P.coral, {fillAlpha: 0.26 * wCoral, a: tStretch, steps: 96});
        drawCurve2D(g, ax, liveFn, {xMin: xLo, xMax: xHi, color: P.coral, st: 4.4, a: tStretch * wCoral, glow: 14, steps: 100});
      }
      if (wGreen > 0.01) {
        drawSignedArea(g, ax, liveFn, xLo, xHi, P.green, {fillAlpha: 0.28 * wGreen, a: tStretch, steps: 96});
        drawCurve2D(g, ax, liveFn, {xMin: xLo, xMax: xHi, color: P.green, st: 4.4, a: tStretch * wGreen, glow: 14, steps: 100});
      }

      // Outward 2x stretch arrows along the two endpoints (fade cleanly once squashing starts)
      const stretchArrA = tStretch * offAt(b, 3260, 48);
      if (stretchArrA > 0.01) {
        g.line([ax.px(-1), ax.y0 - 20, ax.px(xLo), ax.y0 - 20], P.gold, 2.8, stretchArrA * 0.9, true, false, false, 8);
        g.line([ax.px(2), ax.y0 - 20, ax.px(xHi), ax.y0 - 20], P.gold, 2.8, stretchArrA * 0.9, true, false, false, 8);
      }

      // Faint un-squashed upper coral ghost + vertical downward 1/2 compression arrows during squash!
      if (squashU > 0.01) {
        const ghostFull = (z: number) => weirdPdf(z / 2);
        drawCurve2D(g, ax, ghostFull, {
          xMin: -2,
          xMax: 4,
          color: P.coral,
          st: 1.8,
          a: squashU * 0.36,
          dashed: true,
          glow: 0,
          steps: 80,
        });
        for (const zArrow of [-0.67, 2.5]) {
          const yTop = ax.py(weirdPdf(zArrow / 2));
          const yBot = ax.py(0.5 * weirdPdf(zArrow / 2));
          const sxA = ax.px(zArrow);
          g.line([sxA, yTop + 6, sxA, mix(yTop + 8, yBot - 8, squashU)], P.green, 3.0, squashU * 0.94, true, false, false, 10);
        }
        g.tex(`\\textcolor{${P.green}}{\\times\\tfrac{1}{2}}`, ax.px(-0.67) - 46, ax.py(0.50), 24, 'formula', {
          a: squashU,
          glow: 8,
        });
      }

      // Live Top-Left Area Meter cleanly above plot (y = 166, zero curve overlap!)
      const areaStr = curArea.toFixed(2);
      if (wGold > 0.01) {
        g.tex(`\\text{Enclosed Area} = \\textcolor{${P.gold}}{${areaStr}}`, 360, 166, 26, 'formula', {
          color: P.white,
          a: tStretch * wGold,
          glow: 8,
        });
      }
      if (wCoral > 0.01) {
        g.tex(`\\text{Enclosed Area} = \\textcolor{${P.coral}}{${areaStr}}`, 360, 166, 26, 'formula', {
          color: P.white,
          a: tStretch * wCoral,
          glow: 10,
        });
      }
      if (wGreen > 0.01) {
        g.tex(`\\text{Enclosed Area} = \\textcolor{${P.green}}{${areaStr}}`, 360, 166, 26, 'formula', {
          color: P.white,
          a: tStretch * wGreen,
          glow: 10,
        });
      }
    }

    // Stretched support brace [-2, 4] cleanly below ticks (y = 722)
    if (suppNewIn > 0.008) {
      drawGlowDot(g, ax.px(-2), ax.y0, 7, P.gold, {a: suppNewIn, glow: 12});
      drawGlowDot(g, ax.px(4), ax.y0, 7, P.gold, {a: suppNewIn, glow: 12});
      drawBrace(g, ax.px(-2), ax.px(4), 722, {
        dir: 'down',
        depth: 16,
        color: P.gold,
        st: 2.4,
        a: suppNewIn,
        glow: 8,
      });
      g.tex(`\\text{Stretched Support } [-2,\\, 4] \\;\\; (2\\times \\text{wide})`, ax.px(1.0), 774, 24, 'formula', {
        color: P.gold,
        a: suppNewIn,
        glow: 6,
      });
    }

    // Endpoint test arc: z = 4 -> 4/2 = 2 back on original cyan curve!
    if (tTest4 > 0.008) {
      const aTest = tTest4 * offAt(b, 3540, 48);
      if (aTest > 0.008) {
        drawRing(g, ax.px(4), ax.y0, 13, P.gold, {st: 2.6, a: aTest, glow: 10});
        drawRing(g, ax.px(2), ax.y0, 13, P.cyan, {st: 2.6, a: aTest, glow: 10});
        drawCalloutArc(g, [ax.px(4), ax.y0 - 16], [ax.px(2), ax.y0 - 16], {
          bend: 0.42,
          color: P.gold,
          st: 2.6,
          a: aTest * 0.94,
          t: tTest4,
          arrow: true,
          glow: 10,
        });
        g.tex(`\\frac{4}{2} = 2`, ax.px(3.0), ax.py(0.32), 25, 'formula', {
          color: P.gold,
          a: aTest,
          glow: 8,
        });
      }
    }

    // Vertical stage divider
    g.line([1218, 150, 1218, 825], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT ALGEBRAIC TELEMETRY COLUMN (x in [1255..1855], cx = 1555)
    const rCx = 1555;

    if (tStepZ > 0.008) {
      g.tex(`\\text{Step 1: }\\; \\textcolor{${P.gold}}{Z = 2X}`, rCx, 186, 32, 'formula', {
        color: P.white,
        a: clamp(tStepZ * 1.4),
        write: tStepZ,
        glow: 8,
      });
    }
    if (tUnits > 0.008) {
      safeText(g, 'Unit Change · 2× Horizontal Stretch', rCx, 244, 21, 'anchor', {
        color: P.gloss,
        a: tUnits * 0.94,
        weight: 700,
      });
      drawVelvetRule(g, 1280, 1830, 282, P.axis, {a: tUnits * 0.5, glow: 0});
    }

    // Middle-school argument check: f_X(z/2) vs struck-out f_X(2z)
    if (tArgZ2 > 0.008) {
      drawCheckmark(g, 1320, 344, 13, P.green, tArgZ2, 10);
      g.tex(`\\textcolor{${P.green}}{f_X\\!\\left(\\frac{z}{2}\\right)}`, 1435, 344, 34, 'formula', {
        a: clamp(tArgZ2 * 1.4),
        write: tArgZ2,
        glow: 8,
      });
    }
    if (tNever2z > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{f_X(2z)}`, 1705, 344, 32, 'formula', {
        a: tNever2z * 0.72,
        glow: 4,
      });
      g.line([1645, 362, mix(1645, 1768, tNever2z), 326], P.coral, 3.0, tNever2z * 0.95, false, false, false, 8);
      drawCross(g, 1796, 344, 11, P.coral, {st: 2.6, a: tNever2z, glow: 6});
    }

    if (tTest4 > 0.008) {
      g.tex(`z = 4 \\;\\Longrightarrow\\; \\frac{z}{2} = 2`, rCx, 434, 26, 'formula', {
        color: P.lightCyan,
        a: clamp(tTest4 * 1.4),
        write: tTest4,
        glow: 6,
      });
      drawVelvetRule(g, 1280, 1830, 480, P.axis, {a: tTest4 * 0.48, glow: 0});
    }

    // Area conservation swap: Coral Area = 2 -> Emerald Squash Height x 1/2
    if (tAreaAlarm > 0.008 && areaWarnOut > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{\\text{Area} = 2 \\neq 1}`, rCx, 542, 32, 'formula', {
        a: clamp(tAreaAlarm * 1.4) * areaWarnOut,
        write: tAreaAlarm,
        glow: 10,
      });
    }
    if (areaOkIn > 0.008) {
      g.tex(`\\textcolor{${P.green}}{\\text{Height} \\times \\tfrac{1}{2}} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\text{Area} = 1}`, rCx, 542, 27, 'formula', {
        color: P.white,
        a: areaOkIn,
        glow: 10,
      });
    }

    // Hero Booktabs Final Formula Band (y = 636..772)
    if (tFinalEq > 0.008) {
      drawPolyStrip(g, 1268, 636, 1842, 770, {
        fill: P.green,
        fillAlpha: 0.11 * tFinalEq,
        st: 0,
        a: tFinalEq,
      });
      drawVelvetRule(g, 1268, 1842, 634, P.green, {a: tFinalEq * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1268, 1842, 772, P.green, {a: tFinalEq * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.green}}{f_{2X}(z)} = \\textcolor{${P.gold}}{\\frac{1}{2}}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{z}{2}\\right)}`,
        rCx,
        703,
        40,
        'formula',
        {color: P.white, a: clamp(tFinalEq * 1.4), write: tFinalEq, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s42: Proof by Picture — Rigid Shift +5 to Y = 2X + 5 & Positive Conjecture
  // frames=4213 | speechFrames=4174 | maxAnimFinish<=4159
  // --------------------------------------------------------------------------
  s42_linear_shift_plus_5: (g, b) => {
    const intro = b.intro(0.5);
    const tMove2 = onAt(b, 180, 66); // "add[180] constant five ... Y = 2X + 5[342..432]"
    const tSlide = onAt(b, 690, 210); // "sliding[690] rigidly[809] five[862] units right[899]"
    const tSuppShift = onAt(b, 1140, 72); // "onto plus three[1176] through plus nine[1235]"
    const tAreaLock = onAt(b, 1536, 66); // "total[1536] area stays locked at exact one[1657]"
    const tArgAsk = onAt(b, 1776, 64); // "encode[1776] a rightward shift by five inside argument"
    const tSubY5 = onAt(b, 2095, 72); // "replace[2095] z[2118] by y[2166] minus five[2197]"
    const tCheck9 = onAt(b, 2497, 84); // "endpoint y = 9[2544]: (9-5)/2 = 2[2834]"
    const tConcrete = onAt(b, 2928, 96); // "Y = 2X + 5 has density (1/2) f_X((y-5)/2)[3073..3259]"
    const tGenMap = onAt(b, 3344, 76); // "Replacing 2 by positive a[3412] and 5 by arbitrary b[3527]"
    const tConjecture = onAt(b, 3738, 110); // "f_Y(y) = (1/a) f_X((y-b)/a)" (settles 3848 <= 4159!)

    const [suppOldOut, suppNewIn] = phaseSwap(tSuppShift);
    const [askOut, subIn] = phaseSwap(tSubY5);

    // Top Hero Header
    g.tex(
      `\\text{Proof by Picture: }\\; \\textcolor{${P.gold}}{Y = 2X + 5} \\quad\\cdot\\quad \\textcolor{${P.gold}}{\\text{Step 2: Rigid Shift } +5}`,
      960,
      72,
      34,
      'formula',
      {color: P.white, a: intro * clamp(0.45 + 0.55 * tMove2), glow: 10},
    );

    // LEFT GEOMETRIC STAGE: Wide number line [-2.8, 10.2], y in [0, 0.54]
    const ax = createAxes2D({
      x0: 112,
      x1: 1162,
      y0: 666,
      y1: 230,
      xRange: [-2.8, 10.2],
      yRange: [0, 0.54],
    });

    g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.5, intro * 0.92, true, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 12], P.axis, 1.4, intro * 0.45, false, false, true);
    for (const xv of [-2, 0, 2, 3, 4, 6, 9]) {
      const sx = ax.px(xv);
      const isKey = xv === -2 || xv === 4 || xv === 3 || xv === 9;
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], isKey ? P.white : P.gloss, 1.8, intro * 0.85);
      g.tex(String(xv), sx, ax.y0 + 28, 21, 'formula', {
        color: xv === 3 || xv === 9 ? P.gold : xv === -2 || xv === 4 ? P.green : P.gloss,
        a: intro * 0.9,
      });
    }
    g.tex(`\\textcolor{${P.gold}}{y}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: intro * 0.94});

    // Emerald f_{2X}(z) = (1/2) f_X(z/2) on [-2, 4] (dims gracefully to ghost as gold shifts right)
    const slideU = ease(tSlide);
    const shiftVal = 5.0 * slideU;
    const baseFn = (z: number) => 0.5 * weirdPdf(z / 2);
    const ghostDim = mix(1.0, 0.34, slideU);

    drawSignedArea(g, ax, baseFn, -2, 4, P.green, {fillAlpha: 0.24 * ghostDim, a: intro, steps: 80});
    drawCurve2D(g, ax, baseFn, {
      xMin: -2,
      xMax: 4,
      color: P.green,
      st: mix(4.2, 2.2, slideU),
      a: intro * ghostDim,
      glow: mix(12, 3, slideU),
      steps: 90,
    });
    g.tex(`\\textcolor{${P.green}}{f_{2X}(z)}`, ax.px(-1.35), ax.py(0.35), 24, 'formula', {
      a: intro * mix(1.0, 0.62, slideU),
      glow: 6,
    });

    // Live rigidly translated curve f_Y(y) = (1/2) f_X((y - shiftVal)/2)
    if (tSlide > 0.008) {
      const shiftedFn = (y: number) => 0.5 * weirdPdf((y - shiftVal) / 2);
      const xLo = -2 + shiftVal;
      const xHi = 4 + shiftVal;

      drawSignedArea(g, ax, shiftedFn, xLo, xHi, P.gold, {
        fill2: P.green,
        fillAlpha: 0.28,
        a: tSlide,
        steps: 96,
      });
      drawCurve2D(g, ax, shiftedFn, {
        xMin: xLo,
        xMax: xHi,
        color: P.gold,
        st: 4.4,
        a: tSlide,
        glow: 14,
        steps: 100,
      });

      // Rigid translation vector arrow +5 cleanly above both peaks (-0.67 -> 4.33)!
      const yPeak = ax.py(0.425);
      const sxFrom = ax.px(-0.67);
      const sxTo = ax.px(-0.67 + shiftVal);
      g.line([sxFrom, yPeak, sxTo, yPeak], P.gold, 3.4, tSlide * 0.96, true, true, false, 12);
      drawGlowDot(g, sxFrom, yPeak, 4.5, P.green, {a: tSlide * 0.85, glow: 6});
      if (slideU > 0.15) {
        g.tex(`\\textcolor{${P.gold}}{+5}`, (sxFrom + sxTo) * 0.5, yPeak - 28, 28, 'formula', {
          a: clamp((slideU - 0.15) * 2.5),
          glow: 10,
        });
      }
      g.tex(`\\textcolor{${P.gold}}{f_{2X+5}(y)}`, ax.px(5.85), ax.py(0.36), 25, 'formula', {
        a: clamp((slideU - 0.55) * 3.0),
        glow: 10,
      });
    }

    // Support brace swap: [-2, 4] -> [3, 9]
    if (intro > 0.008 && suppOldOut > 0.008) {
      drawBrace(g, ax.px(-2), ax.px(4), 720, {
        dir: 'down',
        depth: 16,
        color: P.green,
        st: 2.3,
        a: intro * suppOldOut,
        glow: 6,
      });
      g.tex(`\\text{Support } [-2,\\, 4]`, ax.px(1.0), 772, 24, 'formula', {
        color: P.green,
        a: intro * suppOldOut,
      });
    }
    if (suppNewIn > 0.008) {
      drawGlowDot(g, ax.px(3), ax.y0, 7, P.gold, {a: suppNewIn, glow: 12});
      drawGlowDot(g, ax.px(9), ax.y0, 7, P.gold, {a: suppNewIn, glow: 12});
      drawBrace(g, ax.px(3), ax.px(9), 720, {
        dir: 'down',
        depth: 16,
        color: P.gold,
        st: 2.4,
        a: suppNewIn,
        glow: 8,
      });
      g.tex(`\\text{Shifted Support } [3,\\, 9] \\;\\; (\\text{Width} = 6)`, ax.px(6.0), 772, 24, 'formula', {
        color: P.gold,
        a: suppNewIn,
        glow: 6,
      });
    }

    // Constant Area = 1.00 lock readout cleanly above plot (y = 166)
    if (tAreaLock > 0.008) {
      drawCheckmark(g, 200, 166, 13, P.green, tAreaLock, 10);
      g.tex(`\\text{Rigid Shift} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\text{Area} = 1.00 \\;\\text{(Locked)}}`, 470, 166, 25, 'formula', {
        color: P.white,
        a: clamp(tAreaLock * 1.4),
        write: tAreaLock,
        glow: 8,
      });
    }

    // Endpoint y = 9 highlight ring on plot during check
    if (tCheck9 > 0.008) {
      drawRing(g, ax.px(9), ax.y0, 14, P.gold, {st: 2.8, a: tCheck9, glow: 12});
      drawGlowDot(g, ax.px(9), ax.y0, 5.5, P.white, {a: tCheck9, glow: 10});
    }

    // Center divider
    g.line([1218, 148, 1218, 825], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT ALGEBRA COLUMN (cx = 1555)
    const rCx = 1555;

    // Row 1 (y = 200): Argument shift encoding (phaseSwap)
    if (tArgAsk > 0.008 && askOut > 0.008) {
      g.tex(`\\text{Shift right by } +5: \\quad z \\;\\mapsto\\; \\textcolor{${P.gold}}{?}`, rCx, 200, 28, 'formula', {
        color: P.white,
        a: clamp(tArgAsk * 1.4) * askOut,
        write: tArgAsk,
      });
    }
    if (subIn > 0.008) {
      g.tex(`\\text{Replace }\\; \\textcolor{${P.green}}{z} \\;\\longmapsto\\; \\textcolor{${P.gold}}{y - 5}`, rCx, 200, 32, 'formula', {
        color: P.white,
        a: subIn,
        glow: 10,
      });
    }

    // Row 2 (y = 304): Endpoint sanity check y = 9 -> (9 - 5)/2 = 2
    if (tCheck9 > 0.008) {
      drawVelvetRule(g, 1275, 1835, 252, P.axis, {a: tCheck9 * 0.45, glow: 0});
      g.tex(`y = 9 \\;\\Longrightarrow\\; \\frac{9 - 5}{2} = \\frac{4}{2} = \\textcolor{${P.cyan}}{2}`, rCx, 308, 27, 'formula', {
        color: P.white,
        a: clamp(tCheck9 * 1.4),
        write: tCheck9,
        glow: 8,
      });
    }

    // Row 3 (y = 428): Concrete density for Y = 2X + 5
    if (tConcrete > 0.008) {
      drawVelvetRule(g, 1275, 1835, 362, P.axis, {a: tConcrete * 0.45, glow: 0});
      g.tex(
        `\\textcolor{${P.gold}}{f_{2X+5}(y)} = \\frac{1}{2}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - 5}{2}\\right)}`,
        rCx,
        432,
        34,
        'formula',
        {color: P.white, a: clamp(tConcrete * 1.4), write: tConcrete, glow: 10},
      );
    }

    // Row 4 (y = 540): Symbolic upgrade 2 -> a > 0, 5 -> b
    if (tGenMap > 0.008) {
      drawVelvetRule(g, 1275, 1835, 492, P.axis, {a: tGenMap * 0.45, glow: 0});
      g.tex(
        `2 \\;\\longrightarrow\\; \\textcolor{${P.purple}}{a > 0} \\qquad\\; 5 \\;\\longrightarrow\\; \\textcolor{${P.gold}}{b}`,
        rCx,
        544,
        27,
        'formula',
        {color: P.gloss, a: clamp(tGenMap * 1.4), write: tGenMap, glow: 6},
      );
    }

    // Row 5 (y = 626..770): Candidate General Formula (a > 0)
    if (tConjecture > 0.008) {
      drawPolyStrip(g, 1262, 622, 1848, 766, {
        fill: P.purple,
        fillAlpha: 0.12 * tConjecture,
        st: 0,
        a: tConjecture,
      });
      drawVelvetRule(g, 1262, 1848, 620, P.purple, {a: tConjecture * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 1262, 1848, 768, P.purple, {a: tConjecture * 0.88, glow: 8});
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\textcolor{${P.purple}}{\\frac{1}{a}}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        694,
        40,
        'formula',
        {color: P.white, a: clamp(tConjecture * 1.4), write: tConjecture, glow: 12},
      );
      g.tex(`\\text{Candidate Law for }\\; \\textcolor{${P.purple}}{a > 0}`, rCx, 814, 24, 'formula', {
        color: P.gloss,
        a: tConjecture * 0.94,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s43: Formal Two-Step Proof for Positive Slope (a > 0)
  // frames=4119 | speechFrames=4080 | maxAnimFinish<=4065
  // --------------------------------------------------------------------------
  s43_linear_formal_positive_a: (g, b) => {
    const intro = b.intro(0.5);
    const tLineGraph = onAt(b, 430, 84); // "explicit assumption[454] slope a is strictly positive[583]"
    const tStep1 = onAt(b, 751, 68); // "Step One[751] ... F_Y(y) = P(Y <= y)[910..1120]"
    const tSubLin = onAt(b, 1211, 78); // "Substitute Y = aX + b[1211] ... P(aX + b <= y)[1454]"
    const tIsolate = onAt(b, 1697, 84); // "Subtract b, divide by positive a[1838]"
    const tKeepSign = onAt(b, 2040, 84); // "inequality direction stays untouched[2143]: X <= (y-b)/a"
    const tCdfLock = onAt(b, 2578, 84); // "X's own CDF[2623] evaluated at (y-b)/a"
    const tStep2 = onAt(b, 2848, 66); // "Step Two[2848] differentiates ... chain rule[3061]"
    const tOuter = onAt(b, 3187, 80); // "outer derivative[3187] turns F_X into f_X[3331]"
    const tInner = onAt(b, 3385, 76); // "inner derivative[3394] brings out one over a[3562]"
    const tFinal = onAt(b, 3682, 108); // "f_Y(y) = (1/a) f_X((y-b)/a)" (settles 3790 <= 4065!)

    const [l1aOut, l1bIn] = phaseSwap(tSubLin);
    const [l2aOut, l2bIn] = phaseSwap(tCdfLock);
    const [chain1Out, chain2In] = phaseSwap(tInner);

    // Top Hero Header
    g.tex(
      `\\text{Formal Two-Step Proof: }\\; \\textcolor{${P.gold}}{Y = aX + b} \\quad (\\textcolor{${P.green}}{a > 0})`,
      960,
      72,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // LEFT GEOMETRIC STAGE: Strictly Increasing Line y = ax + b (a > 0)
    const ax = createAxes2D({
      x0: 155,
      x1: 760,
      y0: 668,
      y1: 215,
      xRange: [-1.2, 3.8],
      yRange: [-0.8, 4.8],
    });

    const aSlope = 1.15;
    const bInt = 0.75;
    const yThresh = 3.28;
    const xPre = (yThresh - bInt) / aSlope; // exact 2.20

    if (tLineGraph > 0.008) {
      // Origin axes inside the plot
      const sx0 = ax.px(0);
      const sy0 = ax.py(0);
      g.line([ax.x0, sy0, ax.x1 + 18, sy0], P.gloss, 2.3, tLineGraph * 0.9, true, true);
      g.line([sx0, ax.y0, sx0, ax.y1 - 16], P.gloss, 2.3, tLineGraph * 0.9, true, true);
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 34, sy0, 25, 'formula', {a: tLineGraph * 0.92});
      g.tex(`\\textcolor{${P.gold}}{y}`, sx0, ax.y1 - 34, 25, 'formula', {a: tLineGraph * 0.92});

      // Rising linear map y = ax + b in radiant violet
      drawCurve2D(g, ax, (x) => aSlope * x + bInt, {
        xMin: -1.1,
        xMax: 3.45,
        color: P.purple,
        st: 4.2,
        a: tLineGraph,
        t: tLineGraph,
        glow: 12,
        steps: 64,
      });
      g.tex(`\\textcolor{${P.purple}}{y = ax + b}`, ax.px(2.15), ax.py(4.36), 25, 'formula', {
        a: tLineGraph,
        glow: 8,
      });
      safeText(g, 'Strictly Increasing (a > 0)', 460, 174, 22, 'anchor', {
        color: P.green,
        a: tLineGraph,
        weight: 700,
      });
    }

    // Step 1 Geometry: Lower y-ray (Y <= y) projecting through increasing line onto left x-ray (X <= (y-b)/a)
    if (tStep1 > 0.008) {
      const syT = ax.py(yThresh);
      const sxP = ax.px(xPre);
      const sxAxis = ax.px(0);
      const syAxis = ax.py(0);

      // Shaded half-plane beneath y = yThresh up to the rising line
      drawPolyStrip(g, ax.x0, syT, sxP, ax.y0, {
        fill: P.gold,
        fillAlpha: 0.09 * tStep1,
        a: tStep1,
      });
      // Highlighted golden lower ray on y-axis (Y <= y)
      g.line([sxAxis, ax.y0, sxAxis, syT], P.gold, 5.0, tStep1 * 0.96, false, true, false, 12);
      drawGlowDot(g, sxAxis, syT, 7, P.gold, {a: tStep1, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{y}`, sxAxis - 28, syT, 26, 'formula', {a: tStep1, glow: 8});

      // Horizontal trace to intersection point ((y-b)/a, y)
      if (tIsolate > 0.008) {
        const curX = mix(sxAxis, sxP, ease(tIsolate));
        g.line([sxAxis, syT, curX, syT], P.gold, 2.4, tIsolate * 0.9, false, false, true, 6);
        drawRing(g, sxP, syT, 11, P.white, {st: 2.6, a: tIsolate, glow: 10});
        drawGlowDot(g, sxP, syT, 5, P.gold, {a: tIsolate, glow: 10});

        // Vertical drop to x-axis at (y - b)/a
        const curY = mix(syT, syAxis, ease(tIsolate));
        g.line([sxP, syT, sxP, curY], P.cyan, 2.4, tIsolate * 0.9, false, false, true, 6);
        drawGlowDot(g, sxP, syAxis, 7, P.cyan, {a: tIsolate, glow: 12});
        g.tex(`\\textcolor{${P.cyan}}{\\frac{y-b}{a}}`, sxP, syAxis + 42, 24, 'formula', {
          a: tIsolate,
          glow: 8,
        });
      }

      // Left preimage ray X <= (y - b)/a along x-axis (direction preserved!)
      if (tKeepSign > 0.008) {
        const xRayEnd = mix(sxP, ax.x0, ease(tKeepSign));
        g.line([sxP, syAxis, xRayEnd, syAxis], P.cyan, 5.2, tKeepSign * 0.98, true, true, false, 12);
        g.tex(`\\textcolor{${P.cyan}}{X \\le \\tfrac{y-b}{a}}`, ax.px(0.85), syAxis - 28, 22, 'formula', {
          a: tKeepSign,
          glow: 8,
        });
      }
    }

    if (tKeepSign > 0.008) {
      safeText(g, 'Direction Preserved: Left Ray → Left Ray', 460, 766, 21, 'anchor', {
        color: P.lightCyan,
        a: tKeepSign * 0.94,
        weight: 700,
      });
    }

    // Vertical divider
    g.line([838, 150, 838, 825], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT PROOF COLUMN (x in [880..1855], cx = 1368)
    const rCx = 1368;

    // Step 1 Header & Algebra
    if (tStep1 > 0.008) {
      safeText(g, 'Step 1  ·  Translate CDF into X-Space', 895, 168, 22, 'anchor', {
        color: P.cyan,
        a: tStep1,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{a > 0}`, 1810, 168, 24, 'formula', {a: tStep1, align: 'right', glow: 8});
    }

    // Line 1a -> 1b (phaseSwap extends cleanly in place)
    if (tStep1 > 0.008 && l1aOut > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} = P(Y \\le y)`,
        rCx,
        242,
        34,
        'formula',
        {color: P.white, a: clamp(tStep1 * 1.4) * l1aOut, write: tStep1, glow: 8},
      );
    }
    if (l1bIn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} = P(Y \\le y) = P(\\textcolor{${P.purple}}{aX + b} \\le y)`,
        rCx,
        242,
        34,
        'formula',
        {color: P.white, a: l1bIn, glow: 8},
      );
    }

    // Line 2a -> 2b (divide by a > 0 keeps <=, locks F_X((y-b)/a))
    if (tKeepSign > 0.008 && l2aOut > 0.008) {
      g.tex(
        `= P\\!\\left(\\textcolor{${P.cyan}}{X} \\;\\textcolor{${P.green}}{\\le}\\; \\frac{y - b}{a}\\right)`,
        rCx,
        342,
        35,
        'formula',
        {color: P.white, a: clamp(tKeepSign * 1.4) * l2aOut, write: tKeepSign, glow: 8},
      );
    }
    if (l2bIn > 0.008) {
      g.tex(
        `= P\\!\\left(\\textcolor{${P.cyan}}{X} \\;\\textcolor{${P.green}}{\\le}\\; \\frac{y - b}{a}\\right) = \\textcolor{${P.cyan}}{F_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        342,
        35,
        'formula',
        {color: P.white, a: l2bIn, glow: 10},
      );
    }

    // Step 2 Header & Chain Rule Differentiation
    if (tStep2 > 0.008) {
      drawVelvetRule(g, 895, 1835, 412, P.axis, {a: tStep2 * 0.55, glow: 0});
      safeText(g, 'Step 2  ·  Differentiate via Chain Rule', 895, 452, 22, 'anchor', {
        color: P.gold,
        a: tStep2,
        align: 'left',
        weight: 700,
      });
    }

    if (tOuter > 0.008) {
      if (chain1Out > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{f_Y(y)} = \\frac{d}{dy}\\,\\textcolor{${P.cyan}}{F_X\\!\\left(\\frac{y - b}{a}\\right)} = \\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)} \\cdot \\textcolor{${P.gloss}}{\\frac{d}{dy}\\!\\left(\\frac{y - b}{a}\\right)}`,
          rCx,
          536,
          30,
          'formula',
          {color: P.white, a: clamp(tOuter * 1.4) * chain1Out, write: tOuter, glow: 8},
        );
      }
      g.tex(`\\text{Outer: } F_X' = f_X`, 1170, 624, 22, 'formula', {color: P.cyan, a: tOuter * 0.94});
      drawCalloutArc(g, [1258, 622], [1468, 578], {
        bend: 0.22,
        color: P.cyan,
        st: 1.9,
        a: tOuter * 0.85,
        t: tOuter,
        arrow: true,
        glow: 6,
      });
    }

    if (chain2In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\frac{d}{dy}\\,\\textcolor{${P.cyan}}{F_X\\!\\left(\\frac{y - b}{a}\\right)} = \\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)} \\cdot \\textcolor{${P.gold}}{\\frac{1}{a}}`,
        rCx,
        536,
        33,
        'formula',
        {color: P.white, a: chain2In, glow: 8},
      );
      g.tex(`\\text{Inner: } \\frac{d}{dy}\\!\\left(\\frac{y - b}{a}\\right) = \\frac{1}{a}`, 1605, 624, 22, 'formula', {
        color: P.gold,
        a: chain2In * 0.96,
      });
      drawCalloutArc(g, [1660, 594], [1705, 566], {
        bend: 0.2,
        color: P.gold,
        st: 1.9,
        a: chain2In * 0.85,
        t: chain2In,
        arrow: true,
        glow: 6,
      });
    }

    // Hero Final Match Band (y = 684..812)
    if (tFinal > 0.008) {
      drawPolyStrip(g, 960, 684, 1780, 810, {
        fill: P.green,
        fillAlpha: 0.11 * tFinal,
        st: 0,
        a: tFinal,
      });
      drawVelvetRule(g, 960, 1780, 682, P.green, {a: tFinal * 0.88, double: true, glow: 8});
      drawVelvetRule(g, 960, 1780, 812, P.green, {a: tFinal * 0.88, glow: 8});
      drawCheckmark(g, 1028, 747, 15, P.green, tFinal, 10);
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\textcolor{${P.purple}}{\\frac{1}{a}}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)} \\qquad (a > 0)`,
        1405,
        747,
        36,
        'formula',
        {color: P.white, a: clamp(tFinal * 1.4), write: tFinal, glow: 12},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s44: QUESTION HOLD #4 (holdFrames = 180 = 3.0s)
  // "When the Slope Turns Negative"
  // - STRICTLY frozen at freezeF = row.frames - 15 (3154) via bLock!
  // - Spotless #000000 in (860..1060, 760..895) AND y = 885..1080!
  // - ZERO custom countdown circle, ZERO spoilers!
  // --------------------------------------------------------------------------
  s44_negative_slope_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3154: bit-identical frozen state across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tNegCase = onAt(bLock, 451, 70); // "strictly negative[451..475], a = -2 in Y = -2X + 5"
    const tNaive = onAt(bLock, 1034, 72); // "plugs a = -2 blindly[1034] into (1/a) f_X"
    const tFlipDown = onAt(bLock, 1384, 140); // "flips[1384] density curve upside down below axis"
    const tAxiom1 = onAt(bLock, 1721, 66); // "Axiom One[1690..1721] forbids negative values"
    const tProof1 = onAt(bLock, 2071, 56); // "Inspect the three lines[2071..2083] across right side"
    const tProof2 = onAt(bLock, 2125, 56);
    const tProof3 = onAt(bLock, 2180, 56);
    const tHint = onAt(bLock, 2359, 60); // "Remember our highway twist[2359]"
    const tAskHdr = onAt(bLock, 2699, 66); // "can (1/a) f_X still hold ... which step breaks"
    const tStepPrompt = onAt(bLock, 3024, 64); // "which exact algebraic step breaks" (settles 3088 <= 3154!)

    const [hdr1Out, hdr2In] = phaseSwap(tAskHdr);

    // Top Header (y = 70)
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Diagnostic Check  ·  When Slope Turns Negative', 960, 70, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'When a < 0, which exact algebraic step breaks?', 960, 70, 35, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // LEFT STAGE (strictly x in [105..885], y in [150..725] << 760!)
    if (tNegCase > 0.008) {
      g.tex(`Y = \\textcolor{${P.coral}}{-2}X + 5 \\qquad (\\textcolor{${P.coral}}{a = -2 < 0})`, 495, 164, 28, 'formula', {
        color: P.white,
        a: clamp(tNegCase * 1.4),
        write: tNegCase,
        glow: 8,
      });
    }

    // Symmetric vertical axis [-0.44, 0.44] with zero-line right across middle (y = 415)
    const ax = createAxes2D({
      x0: 115,
      x1: 870,
      y0: 605,
      y1: 225,
      xRange: [-0.4, 9.6],
      yRange: [-0.44, 0.44],
    });
    const yZero = ax.py(0); // 415

    // Subtle coral forbidden zone beneath y = 0 once curve flips down
    const flipU = ease(tFlipDown);
    if (flipU > 0.01) {
      drawPolyStrip(g, ax.x0, yZero + 1, ax.x1, ax.y0, {
        fill: P.coral,
        fillAlpha: 0.09 * flipU,
        a: flipU,
      });
    }

    // Crisp horizontal zero-axis & ticks 1, 3, 5, 7, 9
    g.line([ax.x0, yZero, ax.x1 + 14, yZero], P.white, 2.4, intro * 0.92, true, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 8], P.axis, 1.6, intro * 0.65, false, false, true);
    for (const xv of [1, 3, 5, 7, 9]) {
      const sx = ax.px(xv);
      g.line([sx, yZero - 5, sx, yZero + 5], P.gloss, 1.6, intro * 0.78);
      g.tex(String(xv), sx, yZero - 22, 19, 'formula', {color: P.gloss, a: intro * 0.8});
    }
    g.tex(`0`, ax.px(0) - 20, yZero - 20, 20, 'formula', {color: P.gloss, a: intro * 0.85});
    g.tex(`y`, ax.x1 + 28, yZero, 24, 'formula', {color: P.gloss, a: intro * 0.9});

    // Morphing density: positive (1/2) f_X((y-5)/2) on [3, 9] -> naive negative -(1/2) f_X((y-5)/(-2)) on [1, 7] BELOW axis!
    const posFn = (y: number) => 0.5 * weirdPdf((y - 5) / 2);
    const negNaiveFn = (y: number) => -0.5 * weirdPdf((y - 5) / -2);
    // Smoothly blend vertical amplitude + horizontal domain so curve visibly inverts upside down below zero!
    const liveNegFn = (y: number) => {
      const aCur = mix(0.5, -0.5, flipU);
      const u = mix((y - 5) / 2, (y - 5) / -2, flipU);
      return aCur * weirdPdf(u);
    };
    const [gA, cA] = crossfade(flipU);
    if (gA > 0.01) {
      drawSignedArea(g, ax, flipU > 0.005 ? liveNegFn : posFn, 0.8, 9.2, P.gold, {fillAlpha: 0.24 * gA, a: intro, steps: 96});
      drawCurve2D(g, ax, flipU > 0.005 ? liveNegFn : posFn, {
        xMin: 0.8,
        xMax: 9.2,
        color: P.gold,
        st: 4.0,
        a: intro * gA,
        glow: 10,
        steps: 104,
      });
    }
    if (cA > 0.01) {
      drawSignedArea(g, ax, flipU >= 0.995 ? negNaiveFn : liveNegFn, 0.8, 9.2, P.coral, {fillAlpha: 0.28 * cA, a: intro, steps: 96});
      drawCurve2D(g, ax, flipU >= 0.995 ? negNaiveFn : liveNegFn, {
        xMin: 0.8,
        xMax: 9.2,
        color: P.coral,
        st: 4.4,
        a: intro * cA,
        glow: 14,
        steps: 104,
      });
    }

    // Axiom 1 Violation Alarm cleanly inside lower-left below axis (y = 560, clear of peak at x = 5.67!)
    if (tAxiom1 > 0.008) {
      drawCross(g, 192, 540, 14, P.coral, {st: 3.2, a: tAxiom1, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{f_Y(y) < 0}`, 296, 540, 27, 'formula', {a: tAxiom1, glow: 10});
      safeText(g, 'Axiom 1 Violated!', 280, 584, 20, 'anchor', {
        color: P.coral,
        a: tAxiom1 * 0.95,
        weight: 700,
      });
    }

    // Blind plug-in formula strictly at y = 678 (bottom <= 716 << 760!)
    if (tNaive > 0.008) {
      g.tex(
        `\\text{Blind plug-in: }\\; \\textcolor{${P.coral}}{-\\frac{1}{2}}\\,f_X\\!\\left(\\frac{y - 5}{-2}\\right) \\;\\stackrel{?}{=}\\; f_Y(y)`,
        495,
        678,
        27,
        'formula',
        {color: P.white, a: clamp(tNaive * 1.4), write: tNaive, glow: 8},
      );
    }

    // Center divider stops strictly at y = 670 (90px ABOVE the y = 760..895 countdown zone!)
    g.line([960, 155, 960, 670], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT STAGE: Three IDENTICALLY STYLED proof lines (ZERO spoilers!) — x in [1035..1850], y <= 730 << 760!
    const rCx = 1465;

    if (tProof1 > 0.008) {
      safeText(g, 'Positive-Slope Proof (3 Steps)', rCx, 166, 24, 'anchor', {
        color: P.lightCyan,
        a: tProof1,
        weight: 700,
      });
      drawVelvetRule(g, 1065, 1845, 202, P.axis, {a: tProof1 * 0.55, glow: 0});

      // Step (1)
      drawRing(g, 1086, 278, 21, P.cyan, {st: 2.2, a: tProof1 * 0.92, glow: 8});
      safeText(g, '1', 1086, 278, 22, 'number', {color: P.cyan, a: tProof1, weight: 700});
      g.tex(`F_Y(y) = P(aX + b \\le y)`, 1465, 278, 32, 'formula', {
        color: P.white,
        a: clamp(tProof1 * 1.4),
        write: tProof1,
        glow: 6,
      });
    }

    if (tProof2 > 0.008) {
      drawVelvetRule(g, 1135, 1820, 342, P.axis, {a: tProof2 * 0.3, glow: 0});
      // Step (2) — styled 100% identically to (1) & (3)!
      drawRing(g, 1086, 408, 21, P.cyan, {st: 2.2, a: tProof2 * 0.92, glow: 8});
      safeText(g, '2', 1086, 408, 22, 'number', {color: P.cyan, a: tProof2, weight: 700});
      g.tex(`= P\\!\\left(X \\le \\frac{y - b}{a}\\right) = F_X\\!\\left(\\frac{y - b}{a}\\right)`, 1465, 408, 31, 'formula', {
        color: P.white,
        a: clamp(tProof2 * 1.4),
        write: tProof2,
        glow: 6,
      });
    }

    if (tProof3 > 0.008) {
      drawVelvetRule(g, 1135, 1820, 474, P.axis, {a: tProof3 * 0.3, glow: 0});
      // Step (3) — styled 100% identically to (1) & (2)!
      drawRing(g, 1086, 540, 21, P.cyan, {st: 2.2, a: tProof3 * 0.92, glow: 8});
      safeText(g, '3', 1086, 540, 22, 'number', {color: P.cyan, a: tProof3, weight: 700});
      g.tex(`f_Y(y) = \\frac{d}{dy}F_X\\!\\left(\\frac{y - b}{a}\\right) = \\frac{1}{a}\\,f_X\\!\\left(\\frac{y - b}{a}\\right)`, 1465, 540, 28, 'formula', {
        color: P.white,
        a: clamp(tProof3 * 1.4),
        write: tProof3,
        glow: 6,
      });
    }

    if (tHint > 0.008) {
      safeText(g, 'Recall: Decreasing Monotonic Maps', rCx, 632, 22, 'anchor', {
        color: P.gloss,
        a: tHint * 0.92,
        weight: 700,
      });
    }

    // Neutral Step-Choice Prompt strictly at x = 1465, y = 696 (completely clear of (860..1060, 760..895)!)
    if (tStepPrompt > 0.008) {
      g.tex(
        `\\text{Which step fails?}\\quad \\textcolor{${P.gold}}{(1)} \\;\\;\\cdot\\;\\; \\textcolor{${P.gold}}{(2)} \\;\\;\\cdot\\;\\; \\textcolor{${P.gold}}{(3)}`,
        rCx,
        696,
        28,
        'formula',
        {color: P.white, a: clamp(tStepPrompt * 1.4), write: tStepPrompt, glow: 8},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s45: Rescuing Negative Slopes with 1/|a| & Master Linear Transform Law
  // frames=3986 | speechFrames=3947 | maxAnimFinish<=3932
  // --------------------------------------------------------------------------
  s45_negative_slope_abs_a: (g, b) => {
    const intro = b.intro(0.5);
    const tBreakStep = onAt(b, 337, 72); // "breaks[337] right where we divide[401] by negative a[641]"
    const tFlipSign = onAt(b, 972, 76); // "flips[972] the inequality sign[1016]"
    const tEventGe = onAt(b, 1181, 76); // "X >= (y-b)/a[1211..1375]"
    const tOneMinus = onAt(b, 1636, 84); // "equals one minus F_X((y-b)/a)[1636..1825]"
    const tDiffNeg = onAt(b, 1933, 92); // "chain rule: 1 vanishes, leaving -(1/a) f_X((y-b)/a)"
    const tFlipUp = onAt(b, 2088, 130); // curve flips cleanly right back ABOVE zero!
    const tAbsReveal = onAt(b, 2477, 84); // "a < 0 -> -a = |a| > 0[2477..2698]"
    const tMasterLaw = onAt(b, 3120, 115); // "f_Y(y) = (1/|a|) f_X((y-b)/a)[3120..3515]"
    const tMirrorShow = onAt(b, 3634, 110); // "mirrors[3691] horizontally ... unit area" (settles 3744 <= 3932!)

    const [hdr0Out, hdr1In] = phaseSwap(tBreakStep);
    const [hdr1Out, hdr2In] = phaseSwap(tFlipSign);
    const [ineq1Out, ineq2In] = phaseSwap(tFlipSign);
    const [ineq2Out, ineq3In] = phaseSwap(tEventGe);
    const [ev1Out, ev2In] = phaseSwap(tOneMinus);

    // Top Hero Resolution Header (neutral on intro -> Step (2) Breaks at f=337 -> Flips the Sign at f=972!)
    if (intro > 0.005 && hdr0Out > 0.005) {
      safeText(g, 'Rescuing Negative Slopes  ·  a < 0', 960, 72, 34, 'anchor', {
        color: P.gold,
        a: intro * hdr0Out,
        weight: 700,
      });
    }
    if (hdr1In > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Step (2) Breaks  ·  Dividing by Negative a', 960, 72, 33, 'anchor', {
        color: P.coral,
        a: hdr1In * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      drawCheckmark(g, 520, 72, 15, P.green, hdr2In, 10);
      safeText(g, 'Step (2) Breaks  ·  Dividing by a < 0 Flips the Sign', 990, 72, 32, 'anchor', {
        color: P.green,
        a: hdr2In,
        weight: 700,
      });
    }

    // LEFT GEOMETRIC STAGE: Upside-down coral flips back ABOVE zero into emerald unit-area mirror!
    const ax = createAxes2D({
      x0: 112,
      x1: 865,
      y0: 650,
      y1: 222,
      xRange: [-0.4, 9.6],
      yRange: [-0.44, 0.44],
    });
    const yZero = ax.py(0); // 436
    const upU = ease(tFlipUp);

    // Horizontal axis & ticks
    g.line([ax.x0, yZero, ax.x1 + 16, yZero], P.white, 2.4, intro * 0.92, true, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 10], P.axis, 1.5, intro * 0.62, false, false, true);
    for (const xv of [1, 3, 5, 7, 9]) {
      const sx = ax.px(xv);
      g.line([sx, yZero - 5, sx, yZero + 5], P.gloss, 1.6, intro * 0.8);
      g.tex(String(xv), sx, yZero + 24, 19, 'formula', {
        color: xv === 1 || xv === 7 ? P.green : P.gloss,
        a: intro * 0.85,
      });
    }
    g.tex(`y`, ax.x1 + 30, yZero, 24, 'formula', {color: P.gloss, a: intro * 0.9});

    // Live vertical reflection from -0.5 (coral) back up to +0.5 (emerald) on support [1, 7]!
    const ampCur = mix(-0.5, 0.5, upU);
    const liveFlipFn = (y: number) => ampCur * weirdPdf((y - 5) / -2);
    const [coralA, greenA] = crossfade(upU);

    if (coralA > 0.01) {
      drawSignedArea(g, ax, liveFlipFn, 1, 7, P.coral, {fillAlpha: 0.28 * coralA, a: intro, steps: 92});
      drawCurve2D(g, ax, liveFlipFn, {xMin: 1, xMax: 7, color: P.coral, st: 4.2, a: intro * coralA, glow: 14, steps: 96});
    }
    if (greenA > 0.01) {
      drawSignedArea(g, ax, liveFlipFn, 1, 7, P.green, {fillAlpha: 0.28 * greenA, a: intro, steps: 92});
      drawCurve2D(g, ax, liveFlipFn, {xMin: 1, xMax: 7, color: P.green, st: 4.4, a: intro * greenA, glow: 14, steps: 96});
    }

    // Subtle dashed positive-slope ghost (2X + 5 on [3, 9]) + mirror arc on SEG 10!
    if (tMirrorShow > 0.008) {
      const posGhost = (y: number) => 0.5 * weirdPdf((y - 5) / 2);
      drawCurve2D(g, ax, posGhost, {
        xMin: 3,
        xMax: 9,
        color: P.cyan,
        st: 2.2,
        a: tMirrorShow * 0.45,
        dashed: true,
        glow: 4,
        steps: 80,
      });
      // Mirror symmetry vertical axis at y = 5 (since 5 + 2X vs 5 - 2X reflect cleanly around y = 5!)
      const sxMirror = ax.px(5);
      g.line([sxMirror, ax.y1 + 24, sxMirror, yZero], P.gold, 1.8, tMirrorShow * 0.72, false, false, true);
      // Curved mirror arrow jumping tall peak from y = 4.33 (a=+2) to y = 5.67 (a=-2)!
      drawCalloutArc(g, [ax.px(4.33), ax.py(0.355)], [ax.px(5.67), ax.py(0.355)], {
        bend: -0.45,
        color: P.gold,
        st: 2.4,
        a: tMirrorShow * 0.94,
        t: tMirrorShow,
        arrow: true,
        glow: 10,
      });
      safeText(g, 'Horizontal Mirror · Strictly ≥ 0', 488, 174, 22, 'anchor', {
        color: P.green,
        a: tMirrorShow,
        weight: 700,
      });
    }

    // Live plot status below axis (phaseSwap from coral alarm -> emerald Area = 1.00!)
    const [badOut, goodIn] = phaseSwap(tFlipUp);
    if (intro > 0.008 && badOut > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{-\\tfrac{1}{2}\\,f_X < 0 \\;\\text{(Illegal)}}`, 488, 728, 26, 'formula', {
        a: intro * badOut,
        glow: 8,
      });
    }
    if (goodIn > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{f_{-2X+5}(y) = \\tfrac{1}{2}\\,f_X\\!\\left(\\tfrac{y-5}{-2}\\right)} \\quad (\\textcolor{${P.gold}}{\\text{Area} = 1})`,
        488,
        728,
        24,
        'formula',
        {color: P.white, a: goodIn, glow: 8},
      );
      g.tex(`\\text{Support } [1,\\, 7] \\;\\text{ (flipped endpoints)}`, 488, 788, 22, 'formula', {
        color: P.gloss,
        a: goodIn * 0.9,
      });
    }

    // Vertical divider
    g.line([905, 148, 905, 828], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT PROOF COLUMN (x in [945..1855], cx = 1400)
    const rCx = 1400;

    // Step (2) Inequality Reversal — cleanly gated across tBreakStep (f=337) -> tFlipSign (f=972) -> tEventGe (f=1181)!
    if (tBreakStep > 0.008 && ineq1Out > 0.008) {
      safeText(g, 'Step (2): Divide Inequality by a < 0', rCx, 166, 22, 'anchor', {
        color: P.coral,
        a: tBreakStep * ineq1Out,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.purple}}{aX + b} \\le y \\qquad (\\div\\,\\textcolor{${P.coral}}{a < 0})`,
        rCx,
        246,
        32,
        'formula',
        {color: P.white, a: clamp(tBreakStep * 1.4) * ineq1Out, write: tBreakStep, glow: 8},
      );
    }
    if (ineq2In > 0.008) {
      safeText(g, 'Dividing by Negative a Flips Inequality', rCx, 166, 22, 'anchor', {
        color: P.coral,
        a: ineq2In,
        weight: 700,
      });
    }
    if (ineq2In > 0.008 && ineq2Out > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{aX + b} \\le y \\quad\\xrightarrow{\\;\\div\\,\\textcolor{${P.coral}}{a < 0}\\;}\\quad \\textcolor{${P.coral}}{\\le \\;\\longmapsto\\; \\ge}`,
        rCx,
        246,
        32,
        'formula',
        {color: P.white, a: ineq2In * ineq2Out, glow: 8},
      );
    }
    if (ineq3In > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{aX + b} \\le y \\quad\\xrightarrow{\\;\\div\\,\\textcolor{${P.coral}}{a < 0}\\;}\\quad X \\;\\textcolor{${P.coral}}{\\ge}\\; \\frac{y - b}{a}`,
        rCx,
        246,
        32,
        'formula',
        {color: P.white, a: ineq3In, glow: 8},
      );
      drawRing(g, 1537, 246, 24, P.coral, {st: 2.6, a: ineq3In * 0.85, glow: 10});
    }

    // Right-Tail Event -> 1 - F_X((y-b)/a) (phaseSwap!)
    if (tEventGe > 0.008 && ev1Out > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} = P\\!\\left(X \\;\\textcolor{${P.coral}}{\\ge}\\; \\frac{y - b}{a}\\right)`,
        rCx,
        352,
        33,
        'formula',
        {color: P.white, a: clamp(tEventGe * 1.4) * ev1Out, write: tEventGe, glow: 8},
      );
    }
    if (ev2In > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{F_Y(y)} = P\\!\\left(X \\ge \\frac{y - b}{a}\\right) = \\textcolor{${P.gold}}{1} - \\textcolor{${P.cyan}}{F_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        352,
        32,
        'formula',
        {color: P.white, a: ev2In, glow: 10},
      );
    }

    // Chain Rule Differentiation: constant 1 vanishes -> -(1/a) f_X((y-b)/a)
    if (tDiffNeg > 0.008) {
      drawVelvetRule(g, 965, 1835, 412, P.axis, {a: tDiffNeg * 0.45, glow: 0});
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\frac{d}{dy}\\!\\left[1 - F_X\\!\\left(\\frac{y - b}{a}\\right)\\right] = \\textcolor{${P.gold}}{-\\frac{1}{a}}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        472,
        30,
        'formula',
        {color: P.white, a: clamp(tDiffNeg * 1.4), write: tDiffNeg, glow: 8},
      );
    }

    // Absolute Value Bridge: a < 0 => -a = |a| > 0
    if (tAbsReveal > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{a < 0} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{-a = |a| > 0}`,
        rCx,
        568,
        31,
        'formula',
        {color: P.white, a: clamp(tAbsReveal * 1.4), write: tAbsReveal, glow: 10},
      );
    }

    // HERO MASTER LINEAR TRANSFORM LAW (y = 636..790)
    if (tMasterLaw > 0.008) {
      drawPolyStrip(g, 975, 636, 1825, 788, {
        fill: P.gold,
        fillAlpha: 0.13 * tMasterLaw,
        st: 0,
        a: tMasterLaw,
      });
      drawVelvetRule(g, 975, 1825, 634, P.gold, {a: tMasterLaw * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 975, 1825, 790, P.gold, {a: tMasterLaw * 0.92, glow: 10});
      safeText(g, 'Master Linear Transform Law  (All Nonzero a)', rCx, 666, 21, 'anchor', {
        color: P.gold,
        a: tMasterLaw,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\textcolor{${P.green}}{\\frac{1}{|a|}}\\,\\textcolor{${P.cyan}}{f_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        734,
        44,
        'formula',
        {color: P.white, a: clamp(tMasterLaw * 1.4), write: tMasterLaw, glow: 14},
      );
      g.tex(`\\text{Valid for every }\\; \\textcolor{${P.green}}{a \\neq 0}`, rCx, 826, 24, 'formula', {
        color: P.gloss,
        a: tMasterLaw * 0.94,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s46: 3-Line Proof — Linear Functions of Normals Are Normal
  // frames=4811 | speechFrames=4772 | maxAnimFinish<=4757
  // --------------------------------------------------------------------------
  s46_normal_linear_invariance: (g, b) => {
    const intro = b.intro(0.5);
    const tClaim = onAt(b, 572, 72); // "any linear function of a normal stays normal[572..718]"
    const tRecall = onAt(b, 822, 64); // "Master Linear Transform Law[822] ... three crisp lines[1028]"
    const tBellX = onAt(b, 1180, 96); // "normal X of mean mu and variance sigma^2[1180..1334]"
    const tFxDef = onAt(b, 1456, 84); // "prefactor 1 / (sqrt(2 pi) sigma)[1456..1608]"
    const tMorphBell = onAt(b, 1728, 170); // "Set Y = aX + b[1709..1810]" -> stretches & shifts Gaussian!
    const tLine1 = onAt(b, 2022, 108); // "plug directly into (1/|a|) f_X((y-b)/a)[2022..2299]"
    const tFrontMerge = onAt(b, 2516, 84); // "front factors combine into 1/(sqrt(2 pi) |a| sigma)[2516..2729]"
    const tExpNum = onAt(b, 2946, 92); // "(y-b)/a - mu = (y - (a mu + b)) / a[2946..3314]"
    const tLine3 = onAt(b, 3496, 108); // "turning 2 sigma^2 into 2 (|a| sigma)^2[3496..3794]"
    const tReadOff = onAt(b, 4046, 96); // "exact normal bell with mean a mu + b, std |a| sigma[4046..4344]"
    const tMirrorBell = onAt(b, 4580, 115); // "mirroring[4580] stays inside Gaussian family" (settles 4695 <= 4757!)

    // Top Hero Header
    g.tex(
      `\\text{Normal Linear Invariance: }\\; \\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(\\mu,\\, \\sigma^2)} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{Y = aX + b}`,
      960,
      68,
      34,
      'formula',
      {color: P.white, a: intro * clamp(0.45 + 0.55 * tClaim), glow: 10},
    );

    // LEFT GEOMETRIC STAGE: Exact Analytical Gaussian Bells (height = 1 / (|a| sigma sqrt(2 pi)))
    const ax = createAxes2D({
      x0: 96,
      x1: 830,
      y0: 632,
      y1: 215,
      xRange: [-2.8, 7.6],
      yRange: [0, 0.56],
    });

    // Exact model parameters:
    //   X ~ N(1.0, 0.8^2)  -> peak height = 0.4987
    //   Y = 1.75 X + 2.0 ~ N(3.75, 1.4^2) -> peak height = 0.2850 (exact 1/1.75 ratio!)
    //   Mirrored a = -1.75, b = 2.0 -> N(0.25, 1.4^2) -> SAME exact peak height = 0.2850!
    const muX = 1.0;
    const sigX = 0.8;
    const aPos = 1.75;
    const bShift = 2.0;
    const morphU = ease(tMorphBell);

    // Horizontal axis
    g.line([ax.x0, ax.y0, ax.x1 + 16, ax.y0], P.gloss, 2.4, intro * 0.9, true, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 12], P.axis, 1.3, intro * 0.42, false, false, true);

    // Cyan Input Gaussian X ~ N(mu, sigma^2)
    if (tBellX > 0.008) {
      const bellX = (x: number) => normalPdf(x, muX, sigX);
      const xDim = mix(1.0, 0.45, morphU);
      drawSignedArea(g, ax, bellX, -2.5, 4.6, P.cyan, {fillAlpha: 0.24 * xDim, a: tBellX, steps: 96});
      drawCurve2D(g, ax, bellX, {
        xMin: -2.5,
        xMax: 4.6,
        color: P.cyan,
        st: mix(4.2, 2.5, morphU),
        a: tBellX * xDim,
        t: tBellX,
        glow: mix(12, 4, morphU),
        steps: 100,
      });

      // Mean line mu & width brace sigma
      const sxMu = ax.px(muX);
      const syPeakX = ax.py(normalPdf(muX, muX, sigX));
      g.line([sxMu, ax.y0, sxMu, syPeakX], P.cyan, 1.8, tBellX * xDim * 0.85, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, sxMu, ax.y0 + 30, 24, 'formula', {a: tBellX, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(-0.65), ax.py(0.45), 25, 'formula', {
        a: tBellX * mix(1.0, 0.65, morphU),
        glow: 6,
      });
      // Width brace sigma cleanly inside translucent cyan bell interior
      const yInfX = ax.py(0.24);
      drawBrace(g, sxMu + 3, ax.px(muX + sigX) - 3, yInfX, {
        dir: 'down',
        depth: 12,
        color: P.cyan,
        st: 2.0,
        a: tBellX * xDim,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\sigma}`, ax.px(muX + sigX * 0.5), yInfX + 34, 22, 'formula', {
        a: tBellX * xDim,
      });
    }

    // Live Stretched & Shifted Golden Gaussian Y = aX + b (exact 1/(|a| sigma sqrt(2 pi)) peak!)
    if (tMorphBell > 0.008) {
      const curMu = mix(muX, aPos * muX + bShift, morphU);
      const curSig = mix(sigX, aPos * sigX, morphU);
      const bellY = (y: number) => normalPdf(y, curMu, curSig);

      drawSignedArea(g, ax, bellY, -2.6, 7.5, P.gold, {
        fill2: P.green,
        fillAlpha: 0.25,
        a: tMorphBell,
        steps: 104,
      });
      drawCurve2D(g, ax, bellY, {
        xMin: -2.6,
        xMax: 7.5,
        color: P.gold,
        st: 4.4,
        a: tMorphBell,
        glow: 14,
        steps: 112,
      });

      const sxMuY = ax.px(curMu);
      const syPeakY = ax.py(normalPdf(curMu, curMu, curSig));
      g.line([sxMuY, ax.y0, sxMuY, syPeakY], P.gold, 2.0, tMorphBell * 0.85, false, false, true);
      if (morphU > 0.45) {
        const lblA = clamp((morphU - 0.45) * 2.5);
        g.tex(`\\textcolor{${P.gold}}{f_Y(y)}`, ax.px(5.85), ax.py(0.32), 26, 'formula', {a: lblA, glow: 8});
      }

      // Derived mean a*mu + b & standard deviation brace |a| sigma gated cleanly on tReadOff (f=4046)!
      if (tReadOff > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{a\\mu + b}`, sxMuY, ax.y0 + 30, 24, 'formula', {a: tReadOff, glow: 8});
        const yInfY = ax.py(0.16);
        drawBrace(g, sxMuY + 4, ax.px(curMu + curSig) - 4, yInfY, {
          dir: 'down',
          depth: 13,
          color: P.green,
          st: 2.2,
          a: tReadOff,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{|a|\\sigma}`, ax.px(curMu + curSig * 0.5), yInfY + 36, 23, 'formula', {
          a: tReadOff,
          glow: 8,
        });
      }
    }

    // Mirrored negative-a Gaussian silhouette (a = -1.75, b = 2.0 -> N(0.25, 1.4^2), SAME peak height!)
    if (tMirrorBell > 0.008) {
      const bellMir = (y: number) => normalPdf(y, -aPos * muX + bShift, aPos * sigX);
      drawCurve2D(g, ax, bellMir, {
        xMin: -2.7,
        xMax: 4.5,
        color: P.purple,
        st: 2.8,
        a: tMirrorBell * 0.82,
        dashed: true,
        glow: 10,
        steps: 90,
      });
      g.tex(`\\textcolor{${P.purple}}{a < 0 \\text{ (mirrored)}}`, ax.px(-1.62), ax.py(0.32), 20, 'formula', {
        a: tMirrorBell * 0.94,
        glow: 6,
      });
    }

    // Left bottom payoff anchor (y = 758, cleanly below ticks y = 662)
    if (tMirrorBell > 0.008) {
      drawCheckmark(g, 200, 760, 14, P.green, tMirrorBell, 10);
      safeText(g, 'Lecture 8 Promise Fulfilled · Closed Family', 495, 760, 22, 'anchor', {
        color: P.green,
        a: tMirrorBell,
        weight: 700,
      });
    }

    // Vertical divider
    g.line([868, 136, 868, 830], P.axis, 1.3, intro * 0.42, false, false, true);

    // RIGHT 3-LINE ALGEBRAIC PROOF COLUMN (x in [900..1860], cx = 1380)
    const rCx = 1380;

    // Recall Master Linear Law (y = 144)
    if (tRecall > 0.008) {
      g.tex(
        `\\text{Master Law: }\\; f_Y(y) = \\frac{1}{|a|}\\,f_X\\!\\left(\\frac{y - b}{a}\\right)`,
        rCx,
        144,
        24,
        'formula',
        {color: P.gloss, a: clamp(tRecall * 1.4), write: tRecall},
      );
      drawVelvetRule(g, 925, 1835, 182, P.axis, {a: tRecall * 0.45, glow: 0});
    }

    // Input Gaussian PDF f_X(x) (y = 228)
    if (tFxDef > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\exp\\!\\left(-\\frac{(x - \\mu)^2}{2\\sigma^2}\\right)`,
        rCx,
        230,
        26,
        'formula',
        {color: P.white, a: clamp(tFxDef * 1.4), write: tFxDef, glow: 6},
      );
    }

    // LINE 1: Plug (y - b)/a directly into Master Linear Law (y = 338)
    if (tLine1 > 0.008) {
      safeText(g, '(1)', 924, 338, 21, 'number', {color: P.gold, a: tLine1, weight: 700});
      g.tex(
        `f_Y(y) = \\textcolor{${P.green}}{\\frac{1}{|a|}}\\cdot\\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\exp\\!\\left(-\\frac{\\left(\\frac{y - b}{a} - \\mu\\right)^2}{2\\sigma^2}\\right)`,
        1400,
        338,
        26,
        'formula',
        {color: P.white, a: clamp(tLine1 * 1.4), write: tLine1, glow: 8},
      );
    }

    // LINE 2: Two cleanly separated side-by-side simplifications (y = 452, > 150px gap!)
    if (tFrontMerge > 0.008) {
      safeText(g, '(2)', 924, 452, 21, 'number', {color: P.gold, a: tFrontMerge, weight: 700});
      g.tex(
        `\\text{Front: }\\; \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.green}}{|a|\\sigma}}`,
        1120,
        452,
        24,
        'formula',
        {color: P.white, a: clamp(tFrontMerge * 1.4), write: tFrontMerge, glow: 8},
      );
    }
    if (tExpNum > 0.008) {
      g.tex(
        `\\frac{y - b}{a} - \\mu = \\frac{y - (\\textcolor{${P.gold}}{a\\mu + b})}{a}`,
        1590,
        452,
        25,
        'formula',
        {color: P.lightCyan, a: clamp(tExpNum * 1.4), write: tExpNum, glow: 8},
      );
    }

    // LINE 3: Move a^2 into denominator -> exact Normal bell density (y = 568)
    if (tLine3 > 0.008) {
      safeText(g, '(3)', 924, 568, 21, 'number', {color: P.gold, a: tLine3, weight: 700});
      g.tex(
        `\\textcolor{${P.gold}}{f_Y(y)} = \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.green}}{(|a|\\sigma)}}\\exp\\!\\left(-\\frac{\\bigl(y - (\\textcolor{${P.gold}}{a\\mu + b})\\bigr)^2}{2\\,\\textcolor{${P.green}}{(|a|\\sigma)^2}}\\right)`,
        1400,
        568,
        25,
        'formula',
        {color: P.white, a: clamp(tLine3 * 1.4), write: tLine3, glow: 10},
      );
    }

    // HERO CLOSURE BAND: Y = aX + b ~ N(a mu + b, a^2 sigma^2) (y = 656..784)
    if (tReadOff > 0.008) {
      drawPolyStrip(g, 945, 656, 1835, 784, {
        fill: P.gold,
        fillAlpha: 0.13 * tReadOff,
        st: 0,
        a: tReadOff,
      });
      drawVelvetRule(g, 945, 1835, 654, P.gold, {a: tReadOff * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 945, 1835, 786, P.gold, {a: tReadOff * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.gold}}{Y = aX + b} \\;\\sim\\; \\mathcal{N}\\!\\bigl(\\textcolor{${P.gold}}{a\\mu + b},\\;\\; \\textcolor{${P.green}}{a^2\\sigma^2}\\bigr)`,
        1390,
        720,
        36,
        'formula',
        {color: P.white, a: clamp(tReadOff * 1.4), write: tReadOff, glow: 14},
      );
      g.tex(
        `\\text{Mean } \\textcolor{${P.gold}}{a\\mu + b} \\qquad\\cdot\\qquad \\text{Std. Dev. } \\textcolor{${P.green}}{|a|\\sigma}`,
        1390,
        826,
        24,
        'formula',
        {color: P.gloss, a: tReadOff * 0.95},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s47: ARCHIVAL 300gsm COTTON-PAPER PLATE #3 (Section 4.1)
  // frames=4880 | speechFrames=4841 | floor(0.65 * 4880) = 3172
  // - EXCLUSIVELY PAPER_INK as INK inside g.paper([104, 64, 1712, 790], ...)
  // - ZERO g.rect() boxes, fountain-pen g.tex, watercolor washes & booktabs rules
  // - ALL animations settle STRICTLY BEFORE f = 3172 (last ends f = 3165!)
  //   -> 60-frame static-shimmer = 0 across the entire final third!
  // --------------------------------------------------------------------------
  s47_linear_normal_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftCol = onAt(b, 431, 60); // "Down[431] the left column[473]" -> settles 491
    const tCruise = onAt(b, 702, 82); // "Top left[702] archives cruise control T = 200/V" -> settles 784
    const tCruisePdf = onAt(b, 1135, 76); // "density 20/(3 t^2)[1178..1262]" -> settles 1211
    const tLinearPic = onAt(b, 1484, 88); // "Bottom left[1484] picture proof for 2X + 5" -> settles 1572
    const tRightHdr = onAt(b, 2039, 64); // "Across the right column[2074] Master Linear Law" -> settles 2103
    const tMasterEq = onAt(b, 2419, 88); // "f_Y(y) = (1/|a|) f_X((y-b)/a)[2419..2850]" -> settles 2507
    const tDualNote = onAt(b, 2897, 72); // "unifying positive and negative slopes[2897..3011]" -> settles 2969
    const tNormalAll = onAt(b, 3113, 52); // "Beneath it[3113] rests 3-line closure proof" -> settles 3165 < 3172!

    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 604103);

    // Top Archival Header & Double Booktabs Rule
    safeText(g, 'Plate III  ·  Derived Distributions & Affine Laws', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 10  ·  § 4.1', px + pw - 46, py + 40, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 301});

    // Center Vertical Archival Column Spine (x = 944)
    if (tLeftCol > 0.005) {
      g.inkLine([944, py + 82, 944, py + 716], INK.faintRule, {
        st: 1.4,
        a: tLeftCol * 0.62,
        t: tLeftCol,
        wobble: 0.25,
        wetTip: false,
        seed: 307,
      });
    }

    // =========================================================================
    // LEFT COLUMN TOP: I. Decreasing Map Benchmark — Cruise Control T = 200/V
    // =========================================================================
    if (tCruise > 0.005) {
      safeText(g, 'I.  Decreasing Reversal  ·  Cruise Control', px + 50, py + 104, 21, 'gloss', {
        color: INK.vermilion,
        a: tCruise,
        align: 'left',
        weight: 700,
      });
      g.watercolor([px + 48, py + 126, 766, 250], INK.vermilionWash, {a: tCruise * 0.13, t: tCruise, seed: 311});

      g.tex(`T = \\frac{200}{V}, \\quad V \\sim \\text{Unif}[30,\\, 60]`, px + 292, py + 166, 23, 'formula', {
        color: INK.carbon,
        a: clamp(tCruise * 1.4),
        write: tCruise,
        ink: 'fountain',
      });
      g.tex(
        `P(T \\le t) = P\\!\\left(V \\textcolor{${INK.vermilion}}{\\ge} \\frac{200}{t}\\right) = 2 - \\frac{20}{3t}`,
        px + 292,
        py + 236,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tCruise * 1.4), write: tCruise, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch A: f_T(t) = 20 / (3 t^2) on [10/3, 20/3] with 4:1 drop
      const skC = createAxes2D({
        x0: px + 548,
        x1: px + 786,
        y0: py + 344,
        y1: py + 168,
        xRange: [2.6, 7.4],
        yRange: [0, 0.72],
      });
      drawSignedArea(g, skC, cruisePdf, 10 / 3, 20 / 3, INK.vermilionWash, {fillAlpha: 0.25, a: tCruise, steps: 36});
      g.inkLine([skC.x0, skC.y0, skC.x1 + 10, skC.y0], INK.carbon, {st: 1.8, a: tCruise * 0.88, arrow: true, wobble: 0.22, wetTip: false, seed: 313});
      g.inkLine([skC.x0, skC.y0, skC.x0, skC.y1 - 8], INK.carbon, {st: 1.8, a: tCruise * 0.88, arrow: true, wobble: 0.22, wetTip: false, seed: 317});
      drawInkCurve2D(g, skC, cruisePdf, 10 / 3, 20 / 3, INK.vermilion, {steps: 28, st: 2.6, a: tCruise, t: tCruise, seed: 331});
      // Crisp cliff walls at 10/3 and 20/3
      g.inkLine([skC.px(10 / 3), skC.y0, skC.px(10 / 3), skC.py(0.6)], INK.vermilion, {st: 1.8, a: tCruise * 0.82, dashed: true, wobble: 0.16, wetTip: false, seed: 337});
      g.inkLine([skC.px(20 / 3), skC.y0, skC.px(20 / 3), skC.py(0.15)], INK.vermilion, {st: 1.8, a: tCruise * 0.82, dashed: true, wobble: 0.16, wetTip: false, seed: 347});
      g.tex(`\\tfrac{10}{3}`, skC.px(10 / 3), skC.y0 + 22, 18, 'formula', {color: INK.carbon, a: tCruise, ink: 'fountain'});
      g.tex(`\\tfrac{20}{3}`, skC.px(20 / 3), skC.y0 + 22, 18, 'formula', {color: INK.carbon, a: tCruise, ink: 'fountain'});
      g.tex(`\\text{Area}=1`, skC.px(5.1), skC.py(0.42), 18, 'formula', {color: INK.vermilion, a: tCruise * 0.92, ink: 'fountain'});
    }

    if (tCruisePdf > 0.005) {
      g.tex(
        `\\textcolor{${INK.vermilion}}{f_T(t) = \\frac{20}{3t^2}}, \\quad \\frac{10}{3} \\le t \\le \\frac{20}{3}`,
        px + 292,
        py + 318,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tCruisePdf * 1.4), write: tCruisePdf, ink: 'fountain'},
      );
    }

    // Mid-Left Booktabs Rule
    if (tLinearPic > 0.005) {
      g.booktabsRule(px + 48, 920, py + 394, INK.faintRule, {a: tLinearPic * 0.72, t: tLinearPic, double: false, seed: 353});

      // =========================================================================
      // LEFT COLUMN BOTTOM: II. Picture Proof — Stretch, Squash & Shift (2X + 5)
      // =========================================================================
      safeText(g, 'II.  Proof by Picture  ·  Y = 2X + 5', px + 50, py + 428, 21, 'gloss', {
        color: INK.prussian,
        a: tLinearPic,
        align: 'left',
        weight: 700,
      });
      g.watercolor([px + 48, py + 450, 766, 256], INK.prussianWash, {a: tLinearPic * 0.13, t: tLinearPic, seed: 359});

      // Hand-inked Mini-Sketch B: f_X on [-1,2] -> f_{2X} on [-2,4] -> f_{2X+5} on [3,9]
      const skL = createAxes2D({
        x0: px + 88,
        x1: px + 778,
        y0: py + 602,
        y1: py + 468,
        xRange: [-2.6, 9.8],
        yRange: [0, 0.76],
      });
      g.inkLine([skL.x0, skL.y0, skL.x1 + 12, skL.y0], INK.carbon, {st: 1.8, a: tLinearPic * 0.88, arrow: true, wobble: 0.22, wetTip: false, seed: 367});

      // Original f_X on [-1, 2] (Prussian)
      drawSignedArea(g, skL, weirdPdf, -1, 2, INK.prussianWash, {fillAlpha: 0.24, a: tLinearPic, steps: 36});
      drawInkCurve2D(g, skL, weirdPdf, -1, 2, INK.prussian, {steps: 32, st: 2.3, a: tLinearPic, t: tLinearPic, seed: 373});

      // Stretched & squashed f_{2X} on [-2, 4] (Emerald dashed)
      drawInkCurve2D(g, skL, (z) => 0.5 * weirdPdf(z / 2), -2, 4, INK.emerald, {steps: 34, st: 2.0, a: tLinearPic * 0.85, t: tLinearPic, dashed: true, seed: 379});

      // Shifted f_{2X+5} on [3, 9] (Ochre solid + watercolor fill)
      drawSignedArea(g, skL, (y) => 0.5 * weirdPdf((y - 5) / 2), 3, 9, INK.ochreWash, {fillAlpha: 0.26, a: tLinearPic, steps: 36});
      drawInkCurve2D(g, skL, (y) => 0.5 * weirdPdf((y - 5) / 2), 3, 9, INK.ochre, {steps: 34, st: 2.6, a: tLinearPic, t: tLinearPic, seed: 383});

      // +5 ink translation arrow & crisp support ticks
      g.inkLine([skL.px(1.2), skL.py(0.56), skL.px(6.0), skL.py(0.56)], INK.ochre, {st: 1.9, a: tLinearPic * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 389});
      g.tex(`+5`, skL.px(3.6), skL.py(0.66), 19, 'formula', {color: INK.ochre, a: tLinearPic, ink: 'fountain'});
      g.tex(`f_X`, skL.px(-1.42), skL.py(0.64), 19, 'formula', {color: INK.prussian, a: tLinearPic, ink: 'fountain'});
      g.tex(`f_{2X+5}`, skL.px(6.8), skL.py(0.46), 19, 'formula', {color: INK.ochre, a: tLinearPic, ink: 'fountain'});
      for (const [xv, col] of [[-1, INK.prussian], [2, INK.prussian], [3, INK.ochre], [9, INK.ochre]] as const) {
        g.tex(String(xv), skL.px(xv), skL.y0 + 21, 18, 'formula', {color: col, a: tLinearPic * 0.9, ink: 'fountain'});
      }

      g.tex(
        `\\textcolor{${INK.ochre}}{f_{2X+5}(y)} = \\frac{1}{2}\\,\\textcolor{${INK.prussian}}{f_X\\!\\left(\\frac{y - 5}{2}\\right)} \\qquad (\\text{Area} = 1)`,
        px + 432,
        py + 670,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tLinearPic * 1.4), write: tLinearPic, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN TOP: III. Master Linear Transform Law (All Nonzero a)
    // =========================================================================
    const rCx = 1365;
    if (tRightHdr > 0.005) {
      safeText(g, 'III.  Master Linear Transform Law  (a ≠ 0)', 974, py + 104, 21, 'gloss', {
        color: INK.ochre,
        a: tRightHdr,
        align: 'left',
        weight: 700,
      });
      g.watercolor([972, py + 128, 792, 134], INK.goldWash, {a: tRightHdr * 0.24, t: tRightHdr, seed: 397});
    }

    if (tMasterEq > 0.005) {
      g.tex(
        `\\textcolor{${INK.prussian}}{f_Y(y)} = \\textcolor{${INK.vermilion}}{\\frac{1}{|a|}}\\,\\textcolor{${INK.carbon}}{f_X\\!\\left(\\frac{y - b}{a}\\right)}`,
        rCx,
        py + 194,
        38,
        'formula',
        {color: INK.carbon, a: clamp(tMasterEq * 1.4), write: tMasterEq, ink: 'fountain'},
      );
    }

    if (tDualNote > 0.005) {
      g.tex(
        `\\textcolor{${INK.emerald}}{a > 0}:\\;\\; F_Y(y) = F_X\\!\\left(\\frac{y - b}{a}\\right) \\;\\Longrightarrow\\; +\\frac{1}{a}`,
        rCx,
        py + 298,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tDualNote * 1.4), write: tDualNote, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.vermilion}}{a < 0}:\\;\\; F_Y(y) = 1 - F_X\\!\\left(\\frac{y - b}{a}\\right) \\;\\Longrightarrow\\; -\\frac{1}{a} = \\frac{1}{|a|}`,
        rCx,
        py + 354,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tDualNote * 1.4), write: tDualNote, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN BOTTOM: IV. Normal Linear Invariance (settles f = 3165 < 3172!)
    // =========================================================================
    if (tNormalAll > 0.005) {
      g.booktabsRule(968, px + pw - 48, py + 394, INK.faintRule, {a: tNormalAll * 0.72, t: tNormalAll, double: false, seed: 401});
      safeText(g, 'IV.  Normal Linear Invariance  ·  3-Line Proof', 974, py + 428, 21, 'gloss', {
        color: INK.emerald,
        a: tNormalAll,
        align: 'left',
        weight: 700,
      });
      g.watercolor([972, py + 450, 792, 166], INK.emeraldWash, {a: tNormalAll * 0.14, t: tNormalAll, seed: 409});

      g.tex(
        `f_Y(y) = \\frac{1}{|a|\\sqrt{2\\pi}\\,\\sigma}\\exp\\!\\left(-\\frac{\\bigl((y - b)/a - \\mu\\bigr)^2}{2\\sigma^2}\\right)`,
        rCx,
        py + 492,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tNormalAll * 1.4), write: tNormalAll, ink: 'fountain'},
      );
      g.tex(
        `= \\frac{1}{\\sqrt{2\\pi}\\,(|a|\\sigma)}\\exp\\!\\left(-\\frac{\\bigl(y - (a\\mu + b)\\bigr)^2}{2\\,a^2\\sigma^2}\\right)`,
        rCx,
        py + 572,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tNormalAll * 1.4), write: tNormalAll, ink: 'fountain'},
      );

      // Concluding Gold-Wash Archival Theorem Band
      g.watercolor([994, py + 632, 746, 72], INK.goldWash, {a: tNormalAll * 0.26, t: tNormalAll, seed: 419});
      g.tex(
        `\\textcolor{${INK.prussian}}{X \\sim \\mathcal{N}(\\mu,\\, \\sigma^2)} \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{aX + b \\sim \\mathcal{N}(a\\mu + b,\\; a^2\\sigma^2)}`,
        rCx,
        py + 668,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tNormalAll * 1.4), write: tNormalAll, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 421});
    safeText(g, 'Cutoffs · Reversals · Negative Slopes · Normal Closure', px + 46, py + ph - 30, 19, 'source', {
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

  // --------------------------------------------------------------------------
  // s48: Lecture 10 Grand Constellation — 6-Node Twin-Hemisphere Finale
  // frames=4799 | speechFrames=4709 | maxAnimFinish<=4694
  // - Pure #000000 cosmos, ZERO g.rect() boxes, uniform P(...) notation!
  // --------------------------------------------------------------------------
  s48_l10_grand_constellation: (g, b) => {
    const intro = b.intro(0.55);
    const tWestHub = onAt(b, 362, 84); // "western[362] sky shines §3.6 Bayesian Inference[536]"
    const tN1 = onAt(b, 790, 84); // "radar[790] blips and resistor[874] currents"
    const tN2 = onAt(b, 962, 84); // "noisy[962] digital bits and dim photon[1085] counters"
    const tN3 = onAt(b, 1456, 84); // "letter[1456] rule: discrete p & sum, continuous f & int"
    const tEastHub = onAt(b, 1882, 84); // "eastern[1882] sky glows §4.1 Derived Distributions[2039]"
    const tN4 = onAt(b, 2158, 88); // "universal two-step[2158] CDF engine: P(g(X)<=y), f_Y=F_Y'"
    const tN5 = onAt(b, 2800, 88); // "X cubed[2800], 200/V[2870] ... cutoffs & reversals"
    const tN6 = onAt(b, 2962, 88); // "aX + b[2962] ... |a| and Normal invariance[3299]"
    const tLotus = onAt(b, 3482, 80); // "efficiency[3482] rule: Expected Value Rule[3683]"
    const tL11 = onAt(b, 3851, 96); // "Lecture Eleven[3851]: Y/X, convolutions, covariance"
    const tUnify = onAt(b, 4435, 96); // "Thank you ... Continuous Bayes & Derived Distributions" (settles 4531 <= 4694!)

    const [coreOut, coreIn] = phaseSwap(tUnify);

    // Subtle deterministic background starfield (static coordinates -> 0 shimmer!)
    const stars: readonly [number, number, number][] = [
      [110, 120, 1.8], [215, 295, 1.4], [142, 690, 1.7], [338, 792, 1.5],
      [690, 265, 1.5], [755, 585, 1.4], [1165, 265, 1.5], [1205, 585, 1.4],
      [1785, 128, 1.8], [1710, 302, 1.4], [1795, 695, 1.7], [1595, 795, 1.5],
      [815, 148, 1.3], [1105, 148, 1.3], [655, 455, 1.5], [1265, 455, 1.5],
    ];
    for (const [sx, sy, sr] of stars) {
      g.dot(sx, sy, sr, P.gloss, intro * 0.42);
    }

    // Top Serene Header
    safeText(g, 'MIT 6.041  ·  Lecture 10 Grand Constellation', 960, 56, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    drawVelvetRule(g, 520, 1400, 88, P.gold, {a: intro * 0.55, glow: 8});

    // Twin Hemisphere Celestial Titles (clear of all 6 node rings & central core!)
    if (tWestHub > 0.008) {
      safeText(g, '§ 3.6  ·  Bayesian Inference', 755, 146, 22, 'anchor', {
        color: P.cyan,
        a: tWestHub,
        weight: 700,
      });
    }
    if (tEastHub > 0.008) {
      safeText(g, '§ 4.1  ·  Derived Distributions', 1165, 146, 22, 'anchor', {
        color: P.gold,
        a: tEastHub,
        weight: 700,
      });
    }

    // Outer Celestial Perimeter Arcs (bloom cleanly on tUnify, zero crossing over text!)
    if (tUnify > 0.008) {
      // Top crown arc: Node 1 (455, 214) -> Node 4 (1465, 214)
      drawCalloutArc(g, [548, 186], [1372, 186], {
        bend: 0.09,
        color: P.gold,
        st: 1.9,
        a: tUnify * 0.56,
        t: tUnify,
        arrow: false,
        glow: 10,
      });
      // Left outer sweep: Node 1 -> Node 2
      drawCalloutArc(g, [368, 242], [244, 396], {
        bend: 0.16,
        color: P.cyan,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Lower-left outer sweep: Node 2 -> Node 3 (starts cleanly below Node 2 formula, curves strictly outside!)
      drawCalloutArc(g, [238, 638], [408, 712], {
        bend: -0.18,
        color: P.cyan,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Right outer sweep: Node 4 -> Node 5
      drawCalloutArc(g, [1552, 242], [1676, 396], {
        bend: -0.16,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
      // Lower-right outer sweep: Node 5 -> Node 6 (starts cleanly below Node 5 formula, curves strictly outside!)
      drawCalloutArc(g, [1682, 638], [1512, 712], {
        bend: 0.18,
        color: P.gold,
        st: 1.8,
        a: tUnify * 0.5,
        t: tUnify,
        arrow: false,
        dashed: true,
        glow: 8,
      });
    }

    // =========================================================================
    // CENTRAL RADIANT CORE: Unifying Bridge at (960, 424)
    // =========================================================================
    const cX = 960;
    const cY = 424;
    g.poly(circlePoints(cX, cY, 108, 108, 56), {
      fill: P.purple,
      fillAlpha: mix(0.10, 0.17, tUnify),
      a: intro,
      st: 0,
      main: false,
    });
    drawRing(g, cX, cY, 108, P.gold, {st: 2.8, a: intro * 0.92, glow: 14});
    drawRing(g, cX, cY, 124, P.cyan, {st: 1.3, a: intro * mix(0.42, 0.78, tUnify), glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{f_{X|Y}} \\;\\cdot\\; \\textcolor{${P.gold}}{f_Y}`, cX, cY - 16, 36, 'formula', {
      a: intro,
      glow: 12,
    });

    if (intro > 0.005 && coreOut > 0.005) {
      safeText(g, 'Bayes & Derived', cX, cY + 34, 21, 'anchor', {
        color: P.lightCyan,
        a: intro * coreOut * 0.94,
        weight: 700,
      });
    }
    if (coreIn > 0.005) {
      safeText(g, 'Lecture 10 Map', cX, cY + 34, 21, 'anchor', {
        color: P.gold,
        a: coreIn,
        weight: 700,
      });
    }

    // =========================================================================
    // NODE 1 (Top-Left · 455, 216): Radar & Resistor · Pure Bayes (DD & CC)
    // =========================================================================
    if (tN1 > 0.008) {
      const nX = 455;
      const nY = 216;
      drawCalloutArc(g, [cX - 96, cY - 56], [nX + 102, nY + 34], {
        bend: 0.14,
        color: P.cyan,
        st: 2.2,
        a: tN1 * 0.82,
        t: tN1,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 82, P.cyan, {st: 2.0, a: tN1 * 0.68, glow: 10});
      g.poly(circlePoints(nX, nY, 82, 82, 44), {fill: P.cyan, fillAlpha: 0.06 * tN1, a: tN1, st: 0, main: false});

      // Mini static 3D joint Bayes surface inside Node 1 (static camera -> 0 shimmer!)
      const cam1 = makeCam3D({
        yaw: -0.66,
        pitch: 0.48,
        dist: 5.5,
        cx: nX,
        cy: nY + 6,
        scale: 255,
        target: [0, 0, 0.35],
      });
      drawGrid3D(g, cam1, {
        xRange: [-1.05, 1.05],
        yRange: [-1.05, 1.05],
        stepX: 0.525,
        stepY: 0.525,
        color: P.blue,
        borderColor: P.cyan,
        a: tN1 * 0.28,
        borderAlpha: tN1 * 0.62,
        st: 0.85,
      });
      drawSurface3D(
        g,
        cam1,
        (u, v) => 1.0 * Math.exp(-1.2 * (u * u + (v - 0.55 * u) * (v - 0.55 * u))),
        [-1.0, 1.0],
        [-1.0, 1.0],
        {
          nu: 10,
          nv: 10,
          color: P.cyan,
          color2: P.green,
          wireColor: P.lightCyan,
          wireSt: 0.5,
          a: tN1 * 0.72,
          yMaxScreen: 305,
        },
      );

      safeText(g, 'Radar & Resistor Bayes', nX, 114, 21, 'anchor', {color: P.cyan, a: tN1, weight: 700});
      g.tex(`f_{X|Y} = \\frac{f_X\\,f_{Y|X}}{f_Y}`, nX, 326, 22, 'formula', {
        color: P.white,
        a: clamp(tN1 * 1.4),
        write: tN1,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 2 (Far-Left · 235, 488): Noisy Bits & Photons (Mixed Bayes DC & CD)
    // =========================================================================
    if (tN2 > 0.008) {
      const nX = 235;
      const nY = 488;
      drawCalloutArc(g, [cX - 124, cY + 14], [nX + 94, nY - 10], {
        bend: 0.1,
        color: P.green,
        st: 2.2,
        a: tN2 * 0.82,
        t: tN2,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 80, P.green, {st: 2.0, a: tN2 * 0.68, glow: 10});
      g.poly(circlePoints(nX, nY, 80, 80, 44), {fill: P.green, fillAlpha: 0.06 * tN2, a: tN2, st: 0, main: false});

      // Twin overlapping Gaussian bells + vertical 3:1 reading line + photon stems
      g.line([nX - 56, nY + 26, nX + 56, nY + 26], P.gloss, 1.4, tN2 * 0.72);
      const bell0Pts: Point[] = [];
      const bell1Pts: Point[] = [];
      for (let i = 0; i <= 26; i++) {
        const u = (i / 26) * 2 - 1;
        bell0Pts.push([nX + u * 52, nY + 26 - 46 * Math.exp(-5.0 * (u + 0.34) * (u + 0.34))]);
        bell1Pts.push([nX + u * 52, nY + 26 - 46 * Math.exp(-5.0 * (u - 0.34) * (u - 0.34))]);
      }
      g.path(bell0Pts, P.cyan, 2.4, tN2 * 0.9, false, false, 6);
      g.path(bell1Pts, P.gold, 2.4, tN2 * 0.95, false, false, 8);
      g.line([nX + 12, nY + 26, nX + 12, nY - 22], P.green, 2.4, tN2 * 0.95, false, false, false, 8);
      drawGlowDot(g, nX + 12, nY - 18, 4.5, P.gold, {a: tN2, glow: 10});
      drawGlowDot(g, nX + 12, nY + 12, 4.0, P.cyan, {a: tN2, glow: 8});

      safeText(g, 'Mixed Bits & Photons', nX, 386, 21, 'anchor', {color: P.green, a: tN2, weight: 700});
      g.tex(`p_{X|Y} = \\frac{p_X\\,f_{Y|X}}{f_Y}`, nX, 594, 22, 'formula', {
        color: P.white,
        a: clamp(tN2 * 1.4),
        write: tN2,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 3 (Bottom-Left · 485, 710): Tsitsiklis's Letter Rule (p, sum <-> f, int)
    // =========================================================================
    if (tN3 > 0.008) {
      const nX = 485;
      const nY = 710;
      drawCalloutArc(g, [cX - 88, cY + 78], [nX + 88, nY - 46], {
        bend: -0.14,
        color: P.lightCyan,
        st: 2.2,
        a: tN3 * 0.82,
        t: tN3,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 74, P.lightCyan, {st: 2.0, a: tN3 * 0.72, glow: 10});
      g.poly(circlePoints(nX, nY, 74, 74, 44), {fill: P.cyan, fillAlpha: 0.06 * tN3, a: tN3, st: 0, main: false});

      // Discrete cyan stems on left half bridging to continuous gold wave on right half
      g.line([nX - 50, nY + 22, nX + 50, nY + 22], P.gloss, 1.4, tN3 * 0.7);
      for (const [dx, h] of [[-40, 22], [-26, 42], [-12, 28]] as const) {
        g.line([nX + dx, nY + 22, nX + dx, nY + 22 - h], P.cyan, 2.8, tN3 * 0.92, false, false, false, 6);
        drawGlowDot(g, nX + dx, nY + 22 - h, 4.0, P.cyan, {a: tN3, glow: 8});
      }
      const wPts: Point[] = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        wPts.push([mix(nX + 4, nX + 48, u), nY + 22 - 42 * Math.sin(u * Math.PI) * Math.sin(u * Math.PI)]);
      }
      g.path(wPts, P.gold, 2.8, tN3 * 0.96, false, false, 8);

      safeText(g, 'The Letter Rule', nX, 616, 21, 'anchor', {color: P.lightCyan, a: tN3, weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{p,\\;\\sum} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{f,\\;\\int}`, nX, 812, 23, 'formula', {
        color: P.white,
        a: clamp(tN3 * 1.4),
        write: tN3,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 4 (Top-Right · 1465, 216): Universal Two-Step CDF Engine
    // =========================================================================
    if (tN4 > 0.008) {
      const nX = 1465;
      const nY = 216;
      drawCalloutArc(g, [cX + 96, cY - 56], [nX - 102, nY + 34], {
        bend: -0.14,
        color: P.gold,
        st: 2.2,
        a: tN4 * 0.82,
        t: tN4,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 82, P.gold, {st: 2.0, a: tN4 * 0.72, glow: 10});
      g.poly(circlePoints(nX, nY, 82, 82, 44), {fill: P.gold, fillAlpha: 0.06 * tN4, a: tN4, st: 0, main: false});

      // Mini S-shaped rising CDF curve + glowing golden tangent-slope ruler
      g.line([nX - 54, nY + 30, nX + 54, nY + 30], P.gloss, 1.4, tN4 * 0.72);
      g.line([nX - 54, nY + 30, nX - 54, nY - 40], P.gloss, 1.4, tN4 * 0.72);
      const cdfPts: Point[] = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const s = 1 / (1 + Math.exp(-6.5 * (u - 0.5)));
        cdfPts.push([mix(nX - 48, nX + 48, u), mix(nY + 26, nY - 32, s)]);
      }
      g.path(cdfPts, P.cyan, 2.8, tN4 * 0.94, false, false, 8);
      // Tangent slope bar at midpoint
      g.line([nX - 24, nY + 18, nX + 24, nY - 24], P.gold, 3.0, tN4 * 0.98, false, true, false, 10);
      drawGlowDot(g, nX, nY - 3, 5.0, P.white, {a: tN4, glow: 10});

      safeText(g, 'Two-Step CDF Engine', nX, 114, 21, 'anchor', {color: P.gold, a: tN4, weight: 700});
      g.tex(`F_Y(y)=P(g(X)\\le y),\\; f_Y=F_Y'`, nX, 326, 20, 'formula', {
        color: P.white,
        a: clamp(tN4 * 1.4),
        write: tN4,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 5 (Far-Right · 1685, 488): Nonlinear Warps & Reversals (X^3 & 200/V)
    // =========================================================================
    if (tN5 > 0.008) {
      const nX = 1685;
      const nY = 488;
      drawCalloutArc(g, [cX + 124, cY + 14], [nX - 94, nY - 10], {
        bend: -0.1,
        color: P.coral,
        st: 2.2,
        a: tN5 * 0.82,
        t: tN5,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 80, P.coral, {st: 2.0, a: tN5 * 0.72, glow: 10});
      g.poly(circlePoints(nX, nY, 80, 80, 44), {fill: P.coral, fillAlpha: 0.06 * tN5, a: tN5, st: 0, main: false});

      // Mini cubic 1/(6 y^{2/3}) spire with cutoff cliff wall + descending 20/(3 t^2) curve
      g.line([nX - 54, nY + 30, nX + 54, nY + 30], P.gloss, 1.4, tN5 * 0.72);
      const spPts: Point[] = [];
      for (let i = 0; i <= 22; i++) {
        const u = 0.08 + (i / 22) * 0.76;
        spPts.push([mix(nX - 48, nX + 36, u), nY + 30 - Math.min(62, 10 / Math.pow(u, 0.7))]);
      }
      g.path(spPts, P.gold, 2.8, tN5 * 0.96, false, false, 8);
      // Crisp coral cutoff cliff wall
      g.line([nX + 36, nY + 30, nX + 36, nY - 22], P.coral, 2.4, tN5 * 0.92, false, false, true, 8);
      // Descending hyperbola stroke
      const hypPts: Point[] = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        hypPts.push([mix(nX - 24, nX + 32, u), nY + 30 - 40 / ((1 + u) * (1 + u))]);
      }
      g.path(hypPts, P.coral, 2.4, tN5 * 0.9, false, false, 8);

      safeText(g, 'Cutoffs & Reversals', nX, 386, 21, 'anchor', {color: P.coral, a: tN5, weight: 700});
      g.tex(`Y = X^3, \\quad T = \\tfrac{200}{V}`, nX, 594, 22, 'formula', {
        color: P.white,
        a: clamp(tN5 * 1.4),
        write: tN5,
        glow: 6,
      });
    }

    // =========================================================================
    // NODE 6 (Bottom-Right · 1435, 710): Linear Law 1/|a| & Normal Invariance
    // =========================================================================
    if (tN6 > 0.008) {
      const nX = 1435;
      const nY = 710;
      drawCalloutArc(g, [cX + 88, cY + 78], [nX - 88, nY - 46], {
        bend: 0.14,
        color: P.purple,
        st: 2.2,
        a: tN6 * 0.82,
        t: tN6,
        arrow: true,
        glow: 8,
      });

      drawRing(g, nX, nY, 74, P.purple, {st: 2.0, a: tN6 * 0.74, glow: 10});
      g.poly(circlePoints(nX, nY, 74, 74, 44), {fill: P.purple, fillAlpha: 0.07 * tN6, a: tN6, st: 0, main: false});

      // Mini Gaussian stretch: narrow cyan bell -> wider golden shifted bell!
      g.line([nX - 50, nY + 26, nX + 50, nY + 26], P.gloss, 1.4, tN6 * 0.72);
      const g1Pts: Point[] = [];
      const g2Pts: Point[] = [];
      for (let i = 0; i <= 26; i++) {
        const u = (i / 26) * 2 - 1;
        g1Pts.push([nX + u * 48, nY + 26 - 50 * Math.exp(-10.0 * (u + 0.36) * (u + 0.36))]);
        g2Pts.push([nX + u * 48, nY + 26 - 30 * Math.exp(-3.6 * (u - 0.24) * (u - 0.24))]);
      }
      g.path(g1Pts, P.cyan, 2.2, tN6 * 0.85, false, false, 6);
      g.poly([[nX - 48, nY + 26], ...g2Pts, [nX + 48, nY + 26]], {fill: P.gold, fillAlpha: 0.22, a: tN6, st: 0, main: false});
      g.path(g2Pts, P.gold, 2.8, tN6 * 0.98, true, false, 10);

      safeText(g, 'Linear & Normal Law', nX, 616, 21, 'anchor', {color: P.purple, a: tN6, weight: 700});
      g.tex(`\\frac{1}{|a|}f_X\\!\\left(\\frac{y-b}{a}\\right) \\;\\Rightarrow\\; \\mathcal{N}`, nX, 812, 22, 'formula', {
        color: P.white,
        a: clamp(tN6 * 1.4),
        write: tN6,
        glow: 8,
      });
    }

    // =========================================================================
    // CENTER EFFICIENCY RULE (LOTUS) at (960, 628) — Zero overlap!
    // =========================================================================
    if (tLotus > 0.008) {
      drawVelvetRule(g, 805, 1115, 588, P.green, {a: tLotus * 0.72, glow: 6});
      safeText(g, 'Efficiency Rule · Mean Only', 960, 614, 20, 'anchor', {
        color: P.green,
        a: tLotus,
        weight: 700,
      });
      g.tex(`\\mathbb{E}[g(X)] = \\int g(x)\\,f_X(x)\\,dx`, 960, 668, 25, 'formula', {
        color: P.white,
        a: clamp(tLotus * 1.4),
        write: tLotus,
        glow: 8,
      });
    }

    // =========================================================================
    // LECTURE 11 HORIZON RAY at (960, 822) — Cleanly clear of Node 3 & Node 6!
    // =========================================================================
    if (tL11 > 0.008) {
      const hw = 245 * ease(tL11);
      g.line([960 - hw, 782, 960 + hw, 782], P.gold, 1.8, tL11 * 0.78, false, false, false, 8);
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Lecture 11}} \\;\\longrightarrow\\; Y/X,\\;\\; X + Y,\\;\\; \\operatorname{cov}(X, Y)`,
        960,
        824,
        22,
        'formula',
        {color: P.lightCyan, a: clamp(tL11 * 1.4), write: tL11, glow: 8},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
