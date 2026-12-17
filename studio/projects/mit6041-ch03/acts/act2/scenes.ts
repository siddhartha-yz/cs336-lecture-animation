import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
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
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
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

/** Smooth continuous non-trivial bimodal density (area = 1.0) for the universal CDF bridge. */
function bridgePdf(t: number): number {
  return 0.62 * normalPdf(t, -0.65, 0.78) + 0.38 * normalPdf(t, 1.05, 0.68);
}

function bridgeCdf(x: number): number {
  return 0.62 * normalCdf(x, -0.65, 0.78) + 0.38 * normalCdf(x, 1.05, 0.68);
}

/** Smooth filled region beneath a 2D curve (uses g.poly, zero rectangular box slop). */
function drawShadedUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {fillAlpha = 0.26, a = 1, steps = 64, lineColor}: {fillAlpha?: number; a?: number; steps?: number; lineColor?: string} = {},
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
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? 1.2 : 0, main: false});
}

function circlePoints(cx: number, cy: number, rx: number, ry: number, segs = 48, a0 = 0, a1 = Math.PI * 2): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Luminous 2.5D spinning metallic fair coin for Tsitsiklis's Mixed RV Game. */
function drawFairCoin(g: Stage, cx: number, cy: number, r: number, spinPhase: number, a: number): void {
  if (a <= 0.01) return;
  const cosFlip = Math.cos(spinPhase);
  const rx = Math.max(10, Math.abs(cosFlip) * r);
  const thickness = 11;
  const rimPts = circlePoints(cx, cy + thickness * 0.45, rx, r, 40);
  g.poly(rimPts, {fill: P.orange, fillAlpha: 0.28, a, st: 0, main: false});
  const facePts = circlePoints(cx, cy, rx, r, 48);
  g.poly(facePts, {fill: P.gold, fillAlpha: 0.16, a, st: 0, main: false});
  g.path(facePts, P.gold, 3.0, a * 0.96, true, false, 12);
  if (rx > 24) {
    const innerPts = circlePoints(cx, cy, rx * 0.78, r * 0.78, 36);
    g.path(innerPts, P.yellow, 1.5, a * 0.55, false, true, 4);
  }
  if (rx > 46) {
    const labelA = clamp((rx - 46) / 28) * a;
    safeText(g, '$0.50', cx, cy, 28, 'number', {color: P.gold, a: labelA, weight: 700});
  }
}

/** Luminous continuous Wheel of Fortune for Unif[0, 1]. */
function drawWheelOfFortune(g: Stage, cx: number, cy: number, r: number, angle: number, a: number): void {
  if (a <= 0.01) return;
  const disc = circlePoints(cx, cy, r, r, 56);
  g.poly(disc, {fill: P.cyan, fillAlpha: 0.08, a, st: 0, main: false});
  drawRing(g, cx, cy, r, P.cyan, {st: 3.0, a: a * 0.94, glow: 10, segs: 56, main: true});
  drawRing(g, cx, cy, r * 0.84, P.axis, {st: 1.1, a: a * 0.4, glow: 0, segs: 40});

  for (let i = 0; i < 12; i++) {
    const th = -Math.PI * 0.5 + (i / 12) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const r0 = r * (isMajor ? 0.74 : 0.84);
    g.line(
      [cx + Math.cos(th) * r0, cy + Math.sin(th) * r0, cx + Math.cos(th) * r, cy + Math.sin(th) * r],
      isMajor ? P.lightCyan : P.axis,
      isMajor ? 2.2 : 1.3,
      a * (isMajor ? 0.85 : 0.45),
    );
  }

  // Cardinal uniform value markers around the dial
  safeText(g, '0 / 1', cx, cy - r - 24, 20, 'number', {color: P.lightCyan, a: a * 0.9});
  safeText(g, '0.25', cx + r + 34, cy, 20, 'number', {color: P.lightCyan, a: a * 0.9});
  safeText(g, '0.5', cx, cy + r + 24, 20, 'number', {color: P.lightCyan, a: a * 0.9});
  safeText(g, '0.75', cx - r - 36, cy, 20, 'number', {color: P.lightCyan, a: a * 0.9});

  // Rotating pointer arrow
  const tipX = cx + Math.cos(angle) * (r * 0.78);
  const tipY = cy + Math.sin(angle) * (r * 0.78);
  g.line([cx, cy, tipX, tipY], P.gold, 3.4, a * 0.96, true, true, false, 10);
  drawGlowDot(g, cx, cy, 7, P.gold, {a, glow: 12});
}

// ============================================================================
// ACT 2 SCENES (s09 .. s16)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s09: The Cumulative Distribution Function (CDF) — Universal Bridge
  // --------------------------------------------------------------------------
  s09_cdf_universal_bridge: (g, b) => {
    const intro = b.intro(0.5);
    const tDef = on(b, 'cdfDef', 48);
    const tSweep = on(b, 'sweep', 480);
    const tLimits = on(b, 'limits', 48);
    const tFtc = on(b, 'ftc', 48);
    const tSettle = on(b, 'ftc', 96);

    const [defOut, ftcIn] = phaseSwap(tFtc);

    // Top hero equation: universal definition -> Fundamental Theorem of Calculus
    if (intro > 0.005 && tDef < 0.99) {
      const [introOut, defIn] = phaseSwap(tDef);
      if (introOut > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\text{Discrete PMF }\\sum} \\quad\\longleftrightarrow\\quad \\textcolor{${P.gold}}{\\text{Universal CDF}} \\quad\\longleftrightarrow\\quad \\textcolor{${P.green}}{\\text{Continuous PDF }\\int}`,
          960,
          86,
          32,
          'formula',
          {a: intro * introOut, glow: 6},
        );
      }
      if (defIn > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}(X \\le x) = \\int_{-\\infty}^{x} \\textcolor{${P.cyan}}{f_X(t)}\\,dt`,
          960,
          86,
          40,
          'formula',
          {a: defIn * defOut, glow: 10},
        );
      }
    } else if (defOut > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}(X \\le x) = \\int_{-\\infty}^{x} \\textcolor{${P.cyan}}{f_X(t)}\\,dt`,
        960,
        86,
        40,
        'formula',
        {a: defOut, glow: 10},
      );
    }

    if (ftcIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\int_{-\\infty}^{x} \\textcolor{${P.cyan}}{f_X(t)}\\,dt \\qquad\\Longleftrightarrow\\qquad \\textcolor{${P.cyan}}{f_X(x)} = \\frac{d}{dx}\\textcolor{${P.gold}}{F_X(x)}`,
        960,
        86,
        36,
        'formula',
        {a: ftcIn, glow: 10},
      );
    }

    // Synchronized stacked dual coordinate axes
    const topAx = createAxes2D({
      x0: 190,
      x1: 1210,
      y0: 420,
      y1: 205,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.50],
    });
    const botAx = createAxes2D({
      x0: 190,
      x1: 1210,
      y0: 795,
      y1: 525,
      xRange: [-3.2, 3.2],
      yRange: [0, 1.12],
    });

    // Sweeping probe x: starts at -1.2, sweeps smoothly across [-2.85, 2.85], then settles at 0.55 for FTC slope
    const xBeforeSweep = mix(-2.2, -1.1, ease(tDef));
    const xDuringSweep = mix(-2.85, 2.85, ease(tSweep));
    const xMid = mix(xBeforeSweep, xDuringSweep, clamp(tSweep * 6));
    const xProbe = mix(xMid, 0.55, ease(tSettle));

    // Top PDF stage
    drawAxes2D(g, topAx, {
      a: intro * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.10,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(t)}`, 122, 224, 28, 'formula', {a: intro * 0.95});
    safeText(g, 'Density (PDF)', 1130, 212, 22, 'anchor', {color: P.cyan, a: intro * 0.9, align: 'right', weight: 700});

    // Shaded sweeping area under PDF up to xProbe
    drawShadedUnderCurve(g, topAx, bridgePdf, -3.2, xProbe, P.cyan, {
      fillAlpha: 0.28,
      a: intro,
      steps: 72,
    });
    drawCurve2D(g, topAx, bridgePdf, {
      color: P.cyan,
      st: 3.6,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 120,
    });

    // Bottom CDF stage
    drawAxes2D(g, botAx, {
      a: intro * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.10,
    });
    g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, 122, 542, 28, 'formula', {a: intro * 0.95});
    safeText(g, 'Cumulative Area (CDF)', 225, 536, 22, 'anchor', {color: P.gold, a: intro * 0.9, align: 'left', weight: 700});

    // Asymptote line at F_X = 1
    const yOne = botAx.py(1);
    g.line([botAx.x0, yOne, botAx.x1, yOne], P.green, 1.8, intro * 0.55, false, false, true);

    // Faint ghost full CDF + glowing live traced CDF up to xProbe
    drawCurve2D(g, botAx, bridgeCdf, {
      color: P.axis,
      st: 1.8,
      a: intro * 0.35,
      dashed: true,
      glow: 0,
      steps: 100,
    });
    const probeFrac = clamp((xProbe - -3.2) / 6.4);
    drawCurve2D(g, botAx, bridgeCdf, {
      color: P.gold,
      st: 4.0,
      a: intro,
      t: Math.max(0.02, probeFrac),
      glow: 12,
      steps: 120,
    });

    // Vertical golden tracking beam connecting PDF probe to CDF curve
    const sx = topAx.px(xProbe);
    const pdfVal = bridgePdf(xProbe);
    const cdfVal = bridgeCdf(xProbe);
    const topY = topAx.py(pdfVal);
    const botY = botAx.py(cdfVal);

    g.line([sx, topY, sx, botAx.y0], P.gold, 2.2, intro * 0.85, false, false, true, 8);
    drawGlowDot(g, sx, topY, 6.5, P.cyan, {a: intro, glow: 12});
    drawGlowDot(g, sx, botY, 7.5, P.gold, {a: intro, glow: 14, main: true});
    // Horizontal readout line on CDF
    g.line([botAx.x0, botY, sx, botY], P.gold, 1.8, intro * 0.65, false, false, true);

    // FTC tangent slope segment on bottom CDF curve once settled
    if (tFtc > 0.01) {
      const dxTan = 0.72;
      const xA = xProbe - dxTan;
      const xB = xProbe + dxTan;
      const yA = cdfVal - pdfVal * dxTan;
      const yB = cdfVal + pdfVal * dxTan;
      g.line([botAx.px(xA), botAx.py(yA), botAx.px(xB), botAx.py(yB)], P.green, 3.4, tFtc * 0.96, false, true, false, 12);
      g.tex(`\\text{slope} = \\textcolor{${P.cyan}}{f_X(x)}`, botAx.px(xB) + 88, botAx.py(yB) - 10, 22, 'formula', {
        color: P.green,
        a: tFtc,
        glow: 6,
      });
    }

    // Right column: Clean floating mathematical axioms (zero boxes, generous vertical spacing)
    g.line([1290, 200, 1290, 815], P.axis, 1.2, intro * 0.38, false, false, true);

    if (tDef > 0.01) {
      safeText(g, 'Monotonicity', 1580, 240, 24, 'anchor', {color: P.gold, a: tDef, weight: 700});
      g.tex(`x_1 \\le x_2 \\;\\Longrightarrow\\; F_X(x_1) \\le F_X(x_2)`, 1580, 304, 24, 'formula', {
        color: P.white,
        a: clamp(tDef * 1.4),
        write: tDef,
      });
    }

    if (tLimits > 0.01) {
      safeText(g, 'Boundary Limits', 1580, 424, 24, 'anchor', {color: P.green, a: tLimits, weight: 700});
      g.tex(`\\lim_{x \\to -\\infty} F_X(x) = 0`, 1580, 488, 26, 'formula', {
        color: P.lightCyan,
        a: clamp(tLimits * 1.4),
        write: tLimits,
      });
      g.tex(`\\lim_{x \\to +\\infty} F_X(x) = 1`, 1580, 558, 26, 'formula', {
        color: P.green,
        a: clamp(tLimits * 1.4),
        write: tLimits,
      });
    }

    if (tFtc > 0.01) {
      safeText(g, 'Derivative Recovers PDF', 1580, 678, 24, 'anchor', {color: P.cyan, a: tFtc, weight: 700});
      g.tex(`\\frac{d}{dx}\\textcolor{${P.gold}}{F_X(x)} = \\textcolor{${P.cyan}}{f_X(x)}`, 1580, 748, 32, 'formula', {
        color: P.white,
        a: clamp(tFtc * 1.4),
        write: tFtc,
        glow: 8,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s10: Question Hold — Right-Continuity at a Discrete Jump (holdFrames: 180)
  // SPOTLESS #000000 in (880..1040, 770..885), ZERO shimmer during hold!
  // --------------------------------------------------------------------------
  s10_cdf_jump_question: (g, b) => {
    const intro = b.intro(0.45);
    const tDie = on(b, 'die', 48);
    const tStair = on(b, 'staircase', 160);
    const tZoom = on(b, 'zoom', 54);
    const tPrompt = on(b, 'prompt', 48);

    const [defOut, promptIn] = phaseSwap(tPrompt);

    // Top slot: exact CDF definition -> question prompt (clean phaseSwap, zero overlap)
    if (intro > 0.005 && defOut > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}(X \\le x), \\qquad X \\sim \\text{Fair Die } \\{1, 2, 3, 4, 5, 6\\}`,
        960,
        84,
        34,
        'formula',
        {a: clamp(intro * 1.4) * defOut, write: intro, glow: 6},
      );
    }
    if (promptIn > 0.005) {
      g.tex(
        `\\text{At } x = 1,\\ \\text{is } \\textcolor{${P.gold}}{F_X(1)} \\text{ equal to } \\textcolor{${P.coral}}{0} \\text{ or } \\textcolor{${P.green}}{\\tfrac{1}{6}}\\text{?}`,
        960,
        84,
        38,
        'formula',
        {a: promptIn, glow: 10},
      );
    }

    // Left stage: Fair Six-Sided Die Staircase CDF strictly within y in [185, 675]
    // Bottom of ticks: 650 + 27 + 14 = 691 << 770 (huge clearance above timer zone!)
    const ax = createAxes2D({
      x0: 168,
      x1: 1120,
      y0: 650,
      y1: 215,
      xRange: [-0.35, 6.75],
      yRange: [0, 1.12],
    });

    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1],
      yFmt: (v) => {
        const k = Math.round(v * 6);
        if (k === 0) return '0';
        if (k === 6) return '1';
        return `${k}/6`;
      },
      gridAlpha: 0.11,
    });
    g.tex(`\\textcolor{${P.cyan}}{F_X(x)}`, 104, 215, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Discrete Die Staircase', 644, 174, 24, 'anchor', {color: P.lightCyan, a: tDie, weight: 700});

    // Draw flat steps for k = 0..6 progressively left-to-right
    const steps: {xA: number; xB: number; h: number}[] = [
      {xA: -0.35, xB: 1, h: 0},
      {xA: 1, xB: 2, h: 1 / 6},
      {xA: 2, xB: 3, h: 2 / 6},
      {xA: 3, xB: 4, h: 3 / 6},
      {xA: 4, xB: 5, h: 4 / 6},
      {xA: 5, xB: 6, h: 5 / 6},
      {xA: 6, xB: 6.75, h: 1},
    ];

    steps.forEach((seg, idx) => {
      const segT = ease(clamp(tStair * 7 - idx * 0.85));
      if (segT <= 0.01) return;
      const sx0 = ax.px(seg.xA);
      const sx1 = mix(sx0, ax.px(seg.xB), segT);
      const sy = ax.py(seg.h);
      g.line([sx0, sy, sx1, sy], P.cyan, 3.8, segT * 0.96, false, true, false, 8);
      if (idx > 0 && idx <= 6) {
        const prevY = ax.py((idx - 1) / 6);
        g.line([sx0, prevY, sx0, sy], P.axis, 1.5, segT * 0.65, false, false, true);
        if (idx === 1) {
          // Ambiguous mystery rings at x = 1 so the question doesn't spoil the answer!
          drawRing(g, sx0, prevY, 7.5, P.coral, {st: 2.6, a: segT, glow: 8});
          drawRing(g, sx0, sy, 7.5, P.green, {st: 2.6, a: segT, glow: 8});
        } else {
          drawRing(g, sx0, prevY, 5.5, P.cyan, {st: 2.0, a: segT * 0.72, glow: 0});
          drawGlowDot(g, sx0, sy, 5.5, P.cyan, {a: segT * 0.9, glow: 6});
        }
      }
    });

    // Golden inspection target ring around the cliff at x = 1
    const cliffX = ax.px(1);
    const cliffMidY = ax.py(1 / 12);
    if (tZoom > 0.01) {
      drawRing(g, cliffX, cliffMidY, 44, P.gold, {st: 2.6, a: tZoom * 0.92, glow: 10});

      // Right stage: Zoomed glowing magnifying circle centered at (1520, 445), r = 212
      // Bottom edge = 445 + 212 = 657 << 770 -> (880..1040, 770..885) stays 100% pure black!
      const lCx = 1520;
      const lCy = 445;
      const lR = 212;

      // Magnifying beam rays connecting inspection ring to lens perimeter
      g.line([cliffX + 34, cliffMidY - 28, lCx - lR * 0.78, lCy - lR * 0.62], P.gold, 1.6, tZoom * 0.45, false, false, true);
      g.line([cliffX + 34, cliffMidY + 28, lCx - lR * 0.78, lCy + lR * 0.62], P.gold, 1.6, tZoom * 0.45, false, false, true);

      // Lens dark velvet interior + luminous golden outer ring
      const lensDisc = circlePoints(lCx, lCy, lR, lR, 64);
      g.poly(lensDisc, {fill: P.bg, fillAlpha: 0.96, a: tZoom, st: 0, main: false});
      g.poly(lensDisc, {fill: P.gold, fillAlpha: 0.05, a: tZoom, st: 0, main: false});
      drawRing(g, lCx, lCy, lR, P.gold, {st: 3.4, a: tZoom * 0.96, glow: 12, segs: 64, main: true});

      safeText(g, 'Cliff at x = 1', lCx, 192, 24, 'anchor', {color: P.gold, a: tZoom, weight: 700});

      // Vertical reference line x = 1 inside lens
      g.line([lCx, lCy - 165, lCx, lCy + 160], P.axis, 1.8, tZoom * 0.65, false, false, true);

      const yLow = lCy + 88;
      const yHigh = lCy - 88;

      // Lower flat segment (left of x = 1, height = 0)
      g.line([lCx - 168, yLow, lCx - 14, yLow], P.cyan, 4.4, tZoom * 0.95, false, true, false, 8);
      // Upper flat segment (right of x = 1, height = 1/6)
      g.line([lCx + 14, yHigh, lCx + 168, yHigh], P.cyan, 4.4, tZoom * 0.95, false, true, false, 8);

      // Vertical jump arrow inside lens
      g.line([lCx, yLow - 18, lCx, yHigh + 20], P.gold, 2.8, tZoom * 0.9, true, false, true, 8);

      // Candidate lower dot at (1, 0) — coral
      g.dot(lCx, yLow, 12, P.bg, tZoom);
      drawRing(g, lCx, yLow, 12, P.coral, {st: 3.4, a: tZoom, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{0\\,?}`, lCx + 58, yLow, 30, 'formula', {a: tZoom, glow: 6});

      // Candidate upper dot at (1, 1/6) — emerald
      g.dot(lCx, yHigh, 12, P.bg, tZoom);
      drawRing(g, lCx, yHigh, 12, P.green, {st: 3.4, a: tZoom, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{6}\\,?}`, lCx - 64, yHigh, 30, 'formula', {a: tZoom, glow: 6});

      // x = 1 anchor cleanly inside lower rim of lens
      g.tex(`\\textcolor{${P.gold}}{x = 1}`, lCx, lCy + 174, 24, 'formula', {a: tZoom});
    }
  },

  // --------------------------------------------------------------------------
  // s11: Tsitsiklis's Mixed Random Variable Game (Coin + Wheel -> Hybrid CDF)
  // --------------------------------------------------------------------------
  s11_mixed_rv_coin_wheel: (g, b) => {
    const intro = b.intro(0.45);
    const tResolve = on(b, 'resolve', 42);
    const tGame = on(b, 'gameStart', 54);
    const tWheel = on(b, 'wheel', 48);
    const tMixed = on(b, 'climax', 48);
    const tClimb = on(b, 'cdfClimb', 520);

    const [answerOut, gameIn] = phaseSwap(tGame);

    // Phase 1 (0 .. gameStart): Crisp resolution of right-continuity at x = 1
    if (intro > 0.005 && answerOut > 0.005) {
      const a1 = intro * answerOut;
      g.tex(
        `\\textcolor{${P.gold}}{F_X(1)} = \\mathbb{P}(X \\le 1) = \\textcolor{${P.green}}{\\tfrac{1}{6}} \\qquad (\\text{Right-Continuous})`,
        960,
        118,
        38,
        'formula',
        {a: a1, glow: 10},
      );

      const cx = 960;
      const cy = 490;
      const yLow = cy + 125;
      const yHigh = cy - 125;

      drawRing(g, cx, cy, 248, P.green, {st: 3.0, a: a1 * 0.78, glow: 10, segs: 64});
      g.line([cx, cy - 190, cx, cy + 190], P.axis, 1.8, a1 * 0.55, false, false, true);
      g.line([cx - 205, yLow, cx - 14, yLow], P.cyan, 4.8, a1 * 0.94, false, true, false, 8);
      g.line([cx + 14, yHigh, cx + 205, yHigh], P.cyan, 4.8, a1 * 0.94, false, true, false, 8);
      g.line([cx, yLow - 18, cx, yHigh + 20], P.gold, 2.8, a1 * 0.85, true, false, true, 8);

      // Hollow lower dot vs solid filled upper dot!
      g.dot(cx, yLow, 12, P.bg, a1);
      drawRing(g, cx, yLow, 12, P.axis, {st: 3.0, a: a1 * 0.9, glow: 0});
      g.tex(`\\textcolor{${P.axis}}{0}`, cx + 52, yLow, 28, 'formula', {a: a1 * 0.85});

      drawGlowDot(g, cx, yHigh, 13 * clamp(0.4 + 0.6 * tResolve), P.green, {a: a1, glow: 16, main: true});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{6}}`, cx - 64, yHigh, 34, 'formula', {a: a1, glow: 8});
      safeText(g, 'Upper Dot Filled', cx, cy + 292, 26, 'anchor', {color: P.green, a: a1 * tResolve, weight: 700});
    }

    // Phase 2 (gameStart .. end): Tsitsiklis's Mixed RV Game
    if (gameIn > 0.005) {
      // Top concise formula
      g.tex(
        `\\text{Mixed Payout: }\\; \\textcolor{${P.gold}}{\\tfrac{1}{2}\\,\\text{Coin } (\\$0.50)} \\;+\\; \\textcolor{${P.cyan}}{\\tfrac{1}{2}\\,\\text{Wheel } \\mathrm{Unif}[0,1]}`,
        960,
        82,
        34,
        'formula',
        {a: gameIn, glow: 8},
      );

      // Left stage: Fair Coin (top) + Spinning Wheel of Fortune (bottom)
      const spinT = clamp((b.frame - 1235) / 1400);
      const coinSpin = ease(spinT) * Math.PI * 4;
      const wheelAngle = -Math.PI * 0.5 + ease(clamp((b.frame - 1921) / 1500)) * Math.PI * 5.35;

      // Coin at (300, 295)
      drawFairCoin(g, 300, 295, 74, coinSpin, gameIn);
      safeText(g, 'Fair Coin', 300, 186, 24, 'anchor', {color: P.gold, a: gameIn, weight: 700});
      g.tex(`p = \\tfrac{1}{2} \\;\\to\\; \\$0.50`, 495, 295, 26, 'formula', {
        color: P.gold,
        a: gameIn,
        align: 'left',
        glow: 6,
      });

      // Wheel of Fortune at (300, 640)
      if (tWheel > 0.01) {
        const aW = gameIn * tWheel;
        drawWheelOfFortune(g, 300, 640, 96, wheelAngle, aW);
        safeText(g, 'Wheel of Fortune', 300, 472, 24, 'anchor', {color: P.cyan, a: aW, weight: 700});
        g.tex(`p = \\tfrac{1}{2} \\;\\to\\; \\mathrm{Unif}[0,1]`, 495, 640, 24, 'formula', {
          color: P.cyan,
          a: aW,
          align: 'left',
          glow: 6,
        });
      }

      // Subtle divider between physical game and CDF stage
      g.line([820, 175, 820, 815], P.axis, 1.2, gameIn * 0.35, false, false, true);

      // Right stage: Hybrid Mixed CDF Plot
      const ax = createAxes2D({
        x0: 935,
        x1: 1775,
        y0: 785,
        y1: 215,
        xRange: [-0.15, 1.18],
        yRange: [0, 1.12],
      });

      drawAxes2D(g, ax, {
        a: gameIn * 0.92,
        xTicks: [0, 0.5, 1],
        yTicks: [0, 0.25, 0.5, 0.75, 1],
        gridAlpha: 0.12,
      });
      g.tex(`\\textcolor{${P.white}}{F_X(x)}`, 872, 224, 26, 'formula', {a: gameIn * 0.95});
      safeText(g, 'Hybrid Mixed CDF', 1355, 174, 24, 'anchor', {color: P.green, a: gameIn * clamp(0.4 + 0.6 * tMixed), weight: 700});

      const x0p = ax.px(0);
      const xHalf = ax.px(0.5);
      const xOne = ax.px(1);
      const xEnd = ax.px(1.18);
      const xNeg = ax.px(-0.15);

      const y0p = ax.py(0);
      const yQ = ax.py(0.25);
      const y3Q = ax.py(0.75);
      const y1p = ax.py(1);

      // Subtle guide lines for 0.25, 0.75, 1.0 and x = 0.5
      g.line([xHalf, y0p, xHalf, y3Q], P.axis, 1.4, gameIn * 0.45, false, false, true);
      g.line([ax.x0, yQ, xHalf, yQ], P.axis, 1.3, gameIn * 0.4, false, false, true);
      g.line([ax.x0, y3Q, xHalf, y3Q], P.axis, 1.3, gameIn * 0.4, false, false, true);
      g.line([ax.x0, y1p, xEnd, y1p], P.green, 1.3, gameIn * 0.35, false, false, true);

      // Segment progression: preview softly at tMixed, then trace boldly on cdfClimb!
      const pSeg1 = Math.max(tMixed * 0.35, ease(clamp(tClimb / 0.36)));
      const pJump = ease(clamp((tClimb - 0.36) / 0.26));
      const pSeg2 = ease(clamp((tClimb - 0.62) / 0.38));

      // Flat zero for x < 0
      g.line([xNeg, y0p, x0p, y0p], P.cyan, 3.6, gameIn * 0.85, false, false, false, 6);

      // Piece 1: linear climb (0, 0) -> (0.5, 0.25) with slope 1/2
      if (pSeg1 > 0.01) {
        const curX = mix(x0p, xHalf, pSeg1);
        const curY = mix(y0p, yQ, pSeg1);
        g.line([x0p, y0p, curX, curY], P.cyan, 4.2, gameIn * 0.96, false, true, false, 10);
        if (pSeg1 > 0.75) {
          const la = gameIn * ease((pSeg1 - 0.75) / 0.25);
          g.tex(`\\text{slope } \\tfrac{1}{2}`, mix(x0p, xHalf, 0.52), mix(y0p, yQ, 0.52) + 46, 22, 'formula', {
            color: P.cyan,
            a: la,
          });
        }
      }

      // Hollow circle at (0.5, 0.25) & Vertical Discrete Leap +0.5 -> Filled Gold Dot at (0.5, 0.75)
      if (pJump > 0.01) {
        g.dot(xHalf, yQ, 8.5, P.bg, gameIn * pJump);
        drawRing(g, xHalf, yQ, 8.5, P.cyan, {st: 2.8, a: gameIn * pJump, glow: 6});

        const leapY = mix(yQ - 10, y3Q + 10, pJump);
        g.line([xHalf, yQ - 10, xHalf, leapY], P.gold, 4.2, gameIn * pJump, pJump > 0.5, true, false, 14);
        g.tex(`+\\tfrac{1}{2}`, xHalf + 54, (yQ + y3Q) * 0.5, 30, 'formula', {
          color: P.gold,
          a: gameIn * pJump,
          glow: 10,
        });

        if (pJump > 0.82) {
          const da = gameIn * ease((pJump - 0.82) / 0.18);
          drawGlowDot(g, xHalf, y3Q, 9.5, P.gold, {a: da, glow: 16, main: true});
          // Curved callout arc linking the Coin directly to the +0.5 discrete jump!
          drawCalloutArc(g, [745, 295], [xHalf - 16, (yQ + y3Q) * 0.5 - 10], {
            bend: -0.18,
            color: P.gold,
            st: 2.2,
            a: da * 0.75,
            t: da,
            dashed: true,
            glow: 8,
          });
        }
      }

      // Piece 2: linear climb (0.5, 0.75) -> (1, 1), then flat at 1
      if (pSeg2 > 0.01) {
        const tRamp = clamp(pSeg2 / 0.78);
        const curX = mix(xHalf, xOne, tRamp);
        const curY = mix(y3Q, y1p, tRamp);
        g.line([xHalf, y3Q, curX, curY], P.cyan, 4.2, gameIn * 0.96, false, true, false, 10);
        if (pSeg2 > 0.78) {
          const tFlat = ease((pSeg2 - 0.78) / 0.22);
          g.line([xOne, y1p, mix(xOne, xEnd, tFlat), y1p], P.green, 4.0, gameIn * 0.95, false, true, false, 8);
          drawGlowDot(g, xOne, y1p, 6.5, P.green, {a: gameIn * tFlat, glow: 10});
          g.tex(`\\text{slope } \\tfrac{1}{2}`, mix(xHalf, xOne, 0.48), mix(y3Q, y1p, 0.48) - 42, 22, 'formula', {
            color: P.cyan,
            a: gameIn * tFlat,
          });
        }
      }
    }
  },

  // --------------------------------------------------------------------------
  // s12: Sculpting the Standard Normal Bell Curve (4-Stage Living Morph)
  // --------------------------------------------------------------------------
  s12_sculpting_gaussian: (g, b) => {
    const intro = b.intro(0.5);
    const tS1 = on(b, 'stage1', 54);
    const tS2 = on(b, 'stage2', 64);
    const tS3 = on(b, 'stage3', 78);
    const tTails = on(b, 'tails', 54);
    const tS4 = on(b, 'stage4', 72);

    // Mutually exclusive 5-way header envelope via phaseSwap (zero overlap)
    const [introOut, s1In] = phaseSwap(tS1);
    const [s1Out, s2In] = phaseSwap(tS2);
    const [s2Out, s3In] = phaseSwap(tS3);
    const [s3Out, s4In] = phaseSwap(tS4);

    if (intro > 0.005 && introOut > 0.005) {
      safeText(g, 'Sculpting the Gaussian Bell Curve', 960, 88, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * introOut,
        weight: 700,
      });
    }
    if (s1In > 0.005 && s1Out > 0.005) {
      g.tex(`\\text{Move 1:}\\quad \\textcolor{${P.cyan}}{y = \\frac{x^2}{2}}`, 960, 88, 42, 'formula', {
        a: s1In * s1Out,
        glow: 8,
      });
    }
    if (s2In > 0.005 && s2Out > 0.005) {
      g.tex(`\\text{Move 2:}\\quad \\textcolor{${P.coral}}{y = -\\frac{x^2}{2}}`, 960, 88, 42, 'formula', {
        a: s2In * s2Out,
        glow: 8,
      });
    }
    if (s3In > 0.005 && s3Out > 0.005) {
      g.tex(`\\text{Move 3:}\\quad \\textcolor{${P.gold}}{y = e^{-x^2/2}}`, 960, 88, 44, 'formula', {
        a: s3In * s3Out,
        glow: 10,
      });
    }
    if (s4In > 0.005) {
      g.tex(
        `\\text{Move 4:}\\quad \\textcolor{${P.green}}{f_Z(x) = \\frac{1}{\\sqrt{2\\pi}}\\,e^{-x^2/2}}`,
        960,
        88,
        44,
        'formula',
        {a: s4In, glow: 12},
      );
    }

    // Smoothly shift vertical coordinate window as the flipped parabola exponentiates into a positive bell!
    const yMin = mix(-2.15, -0.14, ease(tS3));
    const yMax = mix(2.15, 1.18, ease(tS3));
    const ax = createAxes2D({
      x0: 210,
      x1: 1710,
      y0: 810,
      y1: 205,
      xRange: [-3.6, 3.6],
      yRange: [yMin, yMax],
    });

    // Draw horizontal x-axis at mathematical y = 0 and vertical y-axis at x = 0
    const yZero = ax.py(0);
    const xZero = ax.px(0);
    g.line([ax.x0, yZero, ax.x1 + 18, yZero], P.gloss, 2.4, intro * 0.88, true, true);
    g.line([xZero, ax.y0, xZero, ax.y1 - 16], P.gloss, 2.4, intro * 0.88, true, true);

    for (const xt of [-3, -2, -1, 1, 2, 3]) {
      const sx = ax.px(xt);
      g.line([sx, yZero - 5, sx, yZero + 6], P.gloss, 1.8, intro * 0.78);
      g.text(String(xt), sx, Math.min(846, yZero + 28), 21, 'number', {color: P.gloss, a: intro * 0.85});
    }

    // Tick at y = 1 when visible in positive bell phase
    if (tS3 > 0.25) {
      const aTick = ease((tS3 - 0.25) / 0.45);
      const y1Px = ax.py(1);
      g.line([xZero - 7, y1Px, xZero + 7, y1Px], P.gold, 2.0, aTick * 0.85);
      g.text('1', xZero - 22, y1Px, 21, 'number', {color: P.gold, a: aTick * 0.9, align: 'right'});
    }

    // Living morphed function across all 4 stages
    const morphFn = (x: number): number => {
      const f1 = 0.5 * x * x;
      const f2 = -0.5 * x * x;
      const f3 = Math.exp(-0.5 * x * x);
      const f4 = INV_SQRT_2PI * f3;
      const m12 = mix(f1, f2, ease(tS2));
      const m23 = mix(m12, f3, ease(tS3));
      return mix(m23, f4, ease(tS4));
    };

    // During intro before stage1, draw a soft silhouette of the final Standard Normal bell fading out smoothly
    if (introOut > 0.01) {
      drawCurve2D(g, ax, (x) => normalPdf(x) * 2.2, {
        color: P.lightCyan,
        st: 2.6,
        a: intro * introOut * 0.55,
        dashed: true,
        glow: 6,
      });
    }

    // Stage 4 glowing emerald unit-area fill under the normalized bell
    if (tS4 > 0.05) {
      const aFill = ease((tS4 - 0.05) / 0.65);
      drawShadedUnderCurve(g, ax, morphFn, -3.55, 3.55, P.green, {
        fillAlpha: 0.24,
        a: aFill,
        steps: 80,
      });
    }

    // Comparison curve e^{-|x|} during tails cue (fades out cleanly before Stage 4)
    const tailsVis = tTails * s3Out;
    if (tailsVis > 0.01) {
      drawCurve2D(g, ax, (x) => Math.exp(-Math.abs(x)), {
        color: P.coral,
        st: 2.4,
        a: tailsVis * 0.78,
        dashed: true,
        glow: 4,
        steps: 110,
      });
      g.tex(`\\textcolor{${P.coral}}{e^{-|x|}} \\text{ (slower decay)}`, ax.px(2.45), ax.py(0.28), 24, 'formula', {
        a: tailsVis,
      });
      drawCalloutArc(g, [ax.px(2.1), ax.py(0.24)], [ax.px(1.8), ax.py(Math.exp(-1.8)) - 6], {
        bend: 0.22,
        color: P.coral,
        st: 2.0,
        a: tailsVis * 0.85,
        t: tailsVis,
      });
    }

    // Dual-layer smooth color crossfades across Stages 1 -> 2 -> 3 -> 4 (zero ternary snaps!)
    if (tS1 > 0.01) {
      const [c1Out, c2In] = crossfade(tS2);
      const [c2Out, c3In] = crossfade(tS3);
      const [c3Out, c4In] = crossfade(tS4);

      const aCyan = tS1 * c1Out;
      const aCoral = tS1 * c2In * c2Out;
      const aGold = tS1 * c3In * c3Out;
      const aGreen = tS1 * c4In;

      if (aCyan > 0.01) drawCurve2D(g, ax, morphFn, {color: P.cyan, st: 4.0, a: aCyan, t: clamp(tS1 * 1.3), glow: 10, steps: 120});
      if (aCoral > 0.01) drawCurve2D(g, ax, morphFn, {color: P.coral, st: 4.0, a: aCoral, glow: 10, steps: 120});
      if (aGold > 0.01) drawCurve2D(g, ax, morphFn, {color: P.gold, st: 4.2, a: aGold, glow: 12, steps: 120});
      if (aGreen > 0.01) drawCurve2D(g, ax, morphFn, {color: P.green, st: 4.4, a: aGreen, glow: 14, steps: 120});

      // Peak anchor dot at x = 0
      const peakY = ax.py(morphFn(0));
      if (aGold > 0.01) drawGlowDot(g, xZero, peakY, 7.5, P.gold, {a: aGold, glow: 14});
      if (aGreen > 0.01) drawGlowDot(g, xZero, peakY, 7.5, P.green, {a: aGreen, glow: 14});
    }

    // Stage 4 clean annotations: Peak 1/sqrt(2pi) & Total Area = 1
    if (s4In > 0.05) {
      const aNote = ease((s4In - 0.05) / 0.6);
      const peakPx = ax.py(INV_SQRT_2PI);
      g.tex(`\\frac{1}{\\sqrt{2\\pi}} \\approx 0.399`, xZero + 185, peakPx - 28, 26, 'formula', {
        color: P.green,
        a: aNote,
        glow: 6,
      });
      drawCalloutArc(g, [xZero + 76, peakPx - 24], [xZero + 12, peakPx - 4], {
        bend: -0.18,
        color: P.green,
        st: 2.0,
        a: aNote * 0.85,
        t: aNote,
      });
      g.tex(`\\textcolor{${P.gold}}{\\text{Total Area} = 1}`, xZero, ax.py(0.16), 30, 'formula', {
        a: aNote,
        glow: 10,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s13: 3D Polar Gaussian Integral Mountain (cinema3d.ts) -> I = sqrt(2 pi)
  // --------------------------------------------------------------------------
  s13_gaussian_polar_sqrt2pi: (g, b) => {
    const intro = b.intro(0.45);
    const tOneD = on(b, 'oneD', 48);
    const tSquare = on(b, 'square', 64);
    const tMtn = on(b, 'mountain', 96);
    const tPolar = on(b, 'polar', 64);
    const tEval = on(b, 'eval', 54);
    const tSweep = on(b, 'eval', 240);
    const tFinal = on(b, 'eval', 54, 340);

    const [eq1Out, eq2In] = phaseSwap(tSquare);

    // Hero top floating equation (1D -> 2D squared integral)
    if (tOneD > 0.005 && eq1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{I} = \\int_{-\\infty}^{\\infty} e^{-x^2/2}\\,dx`,
        960,
        82,
        40,
        'formula',
        {a: clamp(tOneD * 1.4) * eq1Out, write: tOneD, glow: 8},
      );
    }
    if (eq2In > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{I^2} = \\iint_{\\mathbb{R}^2} e^{-(x^2 + y^2)/2}\\,dx\\,dy`,
        960,
        82,
        40,
        'formula',
        {a: eq2In, glow: 10},
      );
    }

    // Deterministic 3D camera (smooth rotation ONLY during mountain/polar transitions; zero idle wobble!)
    const cam = makeCam3D({
      cx: 590,
      cy: 478,
      scale: 730,
      dist: 6.2,
      yaw: mix(-0.82, -0.46, ease(tMtn)),
      pitch: mix(0.42, 0.56, ease(tPolar)),
    });

    // Base 3D xy floor grid & axes (strictly above y = 840 -> spotless subtitle band!)
    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      z: 0,
      stepX: 0.525,
      stepY: 0.525,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.24,
      borderAlpha: intro * 0.55,
    });
    drawAxes3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      zRange: [0, 1.35],
      origin: [-2.1, -2.1, 0],
      a: intro * 0.85,
      main: true,
    });

    const pX = cam.project([2.35, -2.1, 0]);
    const pY = cam.project([-2.1, 2.35, 0]);
    const pZ = cam.project([-2.1, -2.1, 1.52]);
    g.tex(`\\textcolor{${P.lightCyan}}{x}`, pX.x, pX.y, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.lightCyan}}{y}`, pY.x, pY.y, 24, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{z}`, pZ.x, pZ.y, 24, 'formula', {a: intro * 0.9});

    // 1D Gaussian curve in y = 0 plane (and twin x = 0 curve when squaring!)
    if (tOneD > 0.01) {
      const xPts: Vec3[] = [];
      for (let i = 0; i <= 56; i++) {
        const u = mix(-2.05, 2.05, i / 56);
        xPts.push([u, 0, Math.exp(-0.5 * u * u)]);
      }
      drawCurve3D(g, cam, xPts, P.cyan, {st: 3.4, a: tOneD * 0.92, glow: 10});
    }
    if (tSquare > 0.01) {
      const yPts: Vec3[] = [];
      for (let i = 0; i <= 56; i++) {
        const v = mix(-2.05, 2.05, i / 56);
        yPts.push([0, v, Math.exp(-0.5 * v * v)]);
      }
      drawCurve3D(g, cam, yPts, P.lightCyan, {st: 3.0, a: tSquare * 0.85, glow: 8});
    }

    // 3D circularly symmetric Gaussian Bell Mountain: z = e^{-(x^2 + y^2)/2}
    if (tSquare > 0.04) {
      const surfA = ease((tSquare - 0.04) / 0.72);
      const lift = ease(clamp(tSquare * 0.6 + tMtn * 0.4));
      drawSurface3D(
        g,
        cam,
        (u, v) => lift * Math.exp(-0.5 * (u * u + v * v)),
        [-2.05, 2.05],
        [-2.05, 2.05],
        {
          nu: 20,
          nv: 20,
          color: P.blue,
          color2: P.purple,
          wireColor: P.cyan,
          wireSt: 0.7,
          a: surfA * 0.64,
          yMaxScreen: 870,
          main: true,
        },
      );
    }

    // Glowing golden concentric polar rings (on xy floor AND hugging the 3D mountain!)
    if (tPolar > 0.01) {
      const radii = [0.45, 0.90, 1.35, 1.80];
      radii.forEach((rad, idx) => {
        const rA = ease(clamp(tPolar * 1.4 - idx * 0.14));
        if (rA <= 0.01) return;
        const floorPts: Vec3[] = [];
        const bellPts: Vec3[] = [];
        const zRing = Math.exp(-0.5 * rad * rad) + 0.018;
        for (let k = 0; k <= 54; k++) {
          const th = (k / 54) * Math.PI * 2;
          const cx3 = Math.cos(th) * rad;
          const cy3 = Math.sin(th) * rad;
          floorPts.push([cx3, cy3, 0.012]);
          bellPts.push([cx3, cy3, zRing]);
        }
        const isHero = idx === 1;
        drawCurve3D(g, cam, floorPts, P.gold, {
          st: isHero ? 2.6 : 1.5,
          a: rA * (isHero ? 0.92 : 0.48),
          glow: isHero ? 8 : 3,
        });
        drawCurve3D(g, cam, bellPts, P.gold, {
          st: isHero ? 3.2 : 1.9,
          a: rA * (isHero ? 0.98 : 0.62),
          glow: isHero ? 12 : 4,
        });
      });

      // Sweeping radial spoke illustrating the 0 -> 2pi angular integration!
      const sweepAng = mix(0.35, 0.35 + Math.PI * 2, ease(tSweep));
      const spokePts: Vec3[] = [];
      for (let i = 0; i <= 24; i++) {
        const r = mix(0, 2.0, i / 24);
        spokePts.push([Math.cos(sweepAng) * r, Math.sin(sweepAng) * r, Math.exp(-0.5 * r * r) + 0.025]);
      }
      drawCurve3D(g, cam, spokePts, P.green, {st: 3.4, a: tPolar * 0.95, glow: 10});
      const tip = cam.project([Math.cos(sweepAng) * 0.9, Math.sin(sweepAng) * 0.9, Math.exp(-0.5 * 0.81) + 0.025]);
      drawGlowDot(g, tip.x, tip.y, 6, P.gold, {a: tPolar, glow: 12});
    }

    // Right column: Clean vertical polar derivation (zero boxes, ample vertical spacing)
    g.line([1145, 170, 1145, 825], P.axis, 1.2, intro * 0.35, false, false, true);

    if (tSquare > 0.01) {
      safeText(g, 'Polar Substitution', 1510, 206, 24, 'anchor', {color: P.gold, a: tSquare, weight: 700});
      g.tex(
        `x^2 + y^2 = \\textcolor{${P.cyan}}{r^2}, \\qquad dx\\,dy = \\textcolor{${P.gold}}{r\\,dr\\,d\\theta}`,
        1510,
        282,
        28,
        'formula',
        {a: clamp(tSquare * 1.4), write: tSquare},
      );
    }

    if (tPolar > 0.01) {
      g.tex(
        `I^2 = \\int_{0}^{2\\pi}\\!\\!\\int_{0}^{\\infty} e^{-r^2/2}\\,\\textcolor{${P.gold}}{r}\\,dr\\,d\\theta`,
        1510,
        408,
        32,
        'formula',
        {a: clamp(tPolar * 1.4), write: tPolar, glow: 8},
      );
    }

    if (tEval > 0.01) {
      g.tex(
        `\\int_{0}^{\\infty} r\\,e^{-r^2/2}\\,dr = \\Big[-e^{-r^2/2}\\Big]_0^{\\infty} = \\textcolor{${P.green}}{1}`,
        1510,
        542,
        28,
        'formula',
        {a: clamp(tEval * 1.4), write: tEval},
      );
      g.tex(`I^2 = 2\\pi \\cdot 1 = \\textcolor{${P.gold}}{2\\pi}`, 1510, 646, 34, 'formula', {
        a: clamp(tEval * 1.4),
        write: tEval,
        glow: 8,
      });
    }

    if (tFinal > 0.01) {
      g.tex(`\\textcolor{${P.green}}{I = \\sqrt{2\\pi}}`, 1510, 756, 48, 'formula', {
        a: clamp(tFinal * 1.4),
        write: tFinal,
        glow: 14,
      });
      drawBrace(g, 1365, 1655, 804, {dir: 'down', depth: 16, color: P.green, st: 2.2, a: tFinal * 0.9, glow: 8});
    }
  },

  // --------------------------------------------------------------------------
  // s14: General Normal & Linear Transformation Invariance
  // --------------------------------------------------------------------------
  s14_normal_linear_invariance: (g, b) => {
    const intro = b.intro(0.45);
    const tGen = on(b, 'general', 54);
    const tForm = on(b, 'formula', 54);
    const tSlide = on(b, 'slideMu', 340);
    const tScale = on(b, 'scaleSigma', 380);
    const tLin = on(b, 'linear', 64);

    const [zOut, formIn] = phaseSwap(tForm);
    const [formOut, linIn] = phaseSwap(tLin);

    // Top floating hero equation across the 3 phases
    if (intro > 0.005 && zOut > 0.005) {
      g.tex(`\\text{Standard Normal:}\\quad \\textcolor{${P.cyan}}{Z \\sim \\mathcal{N}(0, 1)}`, 960, 90, 40, 'formula', {
        a: intro * zOut,
        glow: 8,
      });
    }
    if (formIn > 0.005 && formOut > 0.005) {
      g.tex(
        `f_X(x) = \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.gold}}{\\sigma}}\\,\\exp\\!\\left(-\\frac{(x - \\textcolor{${P.cyan}}{\\mu})^2}{2\\textcolor{${P.gold}}{\\sigma}^2}\\right)`,
        960,
        92,
        38,
        'formula',
        {a: formIn * formOut, glow: 10},
      );
    }
    if (linIn > 0.005) {
      g.tex(
        `X \\sim \\mathcal{N}(\\mu, \\sigma^2) \\;\\Longrightarrow\\; \\textcolor{${P.green}}{Y = aX + b} \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{a\\mu + b},\\; \\textcolor{${P.gold}}{a^2\\sigma^2}\\right)`,
        960,
        92,
        36,
        'formula',
        {a: linIn, glow: 10},
      );
    }

    // Main 2D coordinate stage
    const ax = createAxes2D({
      x0: 150,
      x1: 1770,
      y0: 760,
      y1: 230,
      xRange: [-4.8, 6.8],
      yRange: [0, 0.56],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [-4, -2, 0, 2, 4, 6],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.10,
    });

    // Subtle dashed Standard Normal reference curve once general parameters appear
    if (tGen > 0.01) {
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
        color: P.axis,
        st: 1.8,
        a: tGen * 0.55 * formOut,
        dashed: true,
        glow: 0,
        steps: 100,
      });
    }

    // Phase A (before linear invariance): single living bell with animated mu & sigma
    if (formOut > 0.01) {
      // Smooth piecewise mu trajectory during slideMu: 0 -> +2.4 -> -1.1 -> +1.5
      let mu = 0;
      if (tSlide > 0) {
        if (tSlide < 0.38) mu = mix(0, 2.4, ease(tSlide / 0.38));
        else if (tSlide < 0.72) mu = mix(2.4, -1.1, ease((tSlide - 0.38) / 0.34));
        else mu = mix(-1.1, 1.5, ease((tSlide - 0.72) / 0.28));
      }

      // Smooth piecewise sigma trajectory during scaleSigma: 1.0 -> 2.05 -> 0.78 -> 1.45
      let sigma = 1.0;
      if (tScale > 0) {
        if (tScale < 0.42) sigma = mix(1.0, 2.05, ease(tScale / 0.42));
        else if (tScale < 0.76) sigma = mix(2.05, 0.78, ease((tScale - 0.42) / 0.34));
        else sigma = mix(0.78, 1.45, ease((tScale - 0.76) / 0.24));
      }

      const aLive = intro * formOut;
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, mu, sigma), -4.75, 6.75, P.cyan, {
        fillAlpha: 0.22,
        a: aLive,
        steps: 90,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, mu, sigma), {
        color: P.cyan,
        st: 4.2,
        a: aLive,
        glow: 12,
        steps: 120,
      });

      // Vertical mean center line at x = mu
      const xMu = ax.px(mu);
      const yPeak = ax.py(normalPdf(mu, mu, sigma));
      g.line([xMu, ax.y0, xMu, yPeak], P.cyan, 2.2, aLive * 0.85, false, false, true, 6);
      drawGlowDot(g, xMu, yPeak, 6.5, P.cyan, {a: aLive, glow: 12});
      g.tex(`\\mu = ${mu.toFixed(1)}`, xMu, yPeak - 36, 26, 'formula', {color: P.cyan, a: aLive});

      // Inflection-point width brace for sigma (exact mathematical inflection height = peak * e^{-1/2})
      if (tGen > 0.05) {
        const aSig = ease((tGen - 0.05) / 0.5) * formOut;
        const yInf = ax.py(normalPdf(mu + sigma, mu, sigma));
        const xR = ax.px(mu + sigma);
        drawBrace(g, xMu, xR, yInf, {dir: 'up', depth: 15, color: P.gold, st: 2.2, a: aSig, glow: 8});
        g.tex(`\\sigma = ${sigma.toFixed(2)}`, (xMu + xR) * 0.5, yInf - 38, 24, 'formula', {
          color: P.gold,
          a: aSig,
          glow: 6,
        });
      }

      // Constant area lock readout
      if (tScale > 0.05) {
        const aArea = ease((tScale - 0.05) / 0.25) * formOut;
        g.tex(`\\textcolor{${P.green}}{\\text{Area} = 1.000 \\;(\\text{invariant})}`, 1520, 275, 26, 'formula', {
          a: aArea,
          glow: 8,
        });
      }
    }

    // Phase B (linear invariance): Original X ~ N(mu, sigma^2) mapped to Y = aX + b ~ N(a*mu + b, a^2 sigma^2)
    if (linIn > 0.01) {
      const muX = -1.3;
      const sigX = 0.85;
      const muY = 3.1;
      const sigY = 1.60;

      // Original X bell (cyan)
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muX, sigX), -4.75, 2.5, P.cyan, {
        fillAlpha: 0.20,
        a: linIn,
        steps: 70,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, muX, sigX), {
        color: P.cyan,
        st: 3.8,
        a: linIn,
        glow: 10,
        steps: 100,
      });
      const xPeakX = ax.px(muX);
      const yPeakX = ax.py(normalPdf(muX, muX, sigX));
      g.line([xPeakX, ax.y0, xPeakX, yPeakX], P.cyan, 2.0, linIn * 0.78, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(\\mu, \\sigma^2)}`, xPeakX, yPeakX - 38, 26, 'formula', {a: linIn});

      // Transformed Y = aX + b bell (emerald)
      drawShadedUnderCurve(g, ax, (x) => normalPdf(x, muY, sigY), -2.2, 6.75, P.green, {
        fillAlpha: 0.22,
        a: linIn,
        steps: 80,
      });
      drawCurve2D(g, ax, (x) => normalPdf(x, muY, sigY), {
        color: P.green,
        st: 4.2,
        a: linIn,
        glow: 12,
        steps: 110,
      });
      const xPeakY = ax.px(muY);
      const yPeakY = ax.py(normalPdf(muY, muY, sigY));
      g.line([xPeakY, ax.y0, xPeakY, yPeakY], P.green, 2.0, linIn * 0.78, false, false, true);
      g.tex(`\\textcolor{${P.green}}{Y = aX + b}`, xPeakY, yPeakY - 40, 28, 'formula', {a: linIn, glow: 8});

      // Golden mapping arc from X peak to Y peak
      drawCalloutArc(g, [xPeakX + 95, yPeakX + 8], [xPeakY - 85, yPeakY - 8], {
        bend: -0.22,
        color: P.gold,
        st: 2.8,
        a: linIn * 0.94,
        t: linIn,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{aX + b}`, (xPeakX + xPeakY) * 0.5 + 10, 262, 26, 'formula', {a: linIn, glow: 6});

      // Inflection brace on Y showing scaled spread |a| sigma
      const yInfY = ax.py(normalPdf(muY + sigY, muY, sigY));
      drawBrace(g, xPeakY, ax.px(muY + sigY), yInfY, {dir: 'up', depth: 15, color: P.gold, st: 2.2, a: linIn, glow: 8});
      g.tex(`|a|\\sigma`, (xPeakY + ax.px(muY + sigY)) * 0.5, yInfY - 36, 24, 'formula', {color: P.gold, a: linIn});
    }
  },

  // --------------------------------------------------------------------------
  // s15: 300gsm Archival Cotton-Paper Plate #1 — Standardization & Phi Table
  // ONLY PAPER_INK inside g.paper(...); ZERO idle motion once settled!
  // --------------------------------------------------------------------------
  s15_normal_plate: (g, b) => {
    const intro = b.intro(0.45);
    const tStd = on(b, 'stdKey', 44);
    const tPhi = on(b, 'phiDef', 44);
    const tSym = on(b, 'sym', 44); // Finishes at f = 3010 << 3293 (0 shimmer!)

    const px = 128;
    const py = 82;
    const pw = 1664;
    const ph = 778;
    g.paper([px, py, pw, ph], intro);

    // Header & double booktabs top rule
    safeText(g, 'Theorem  ·  Standardization & The Standard Normal', px + 52, py + 58, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Chapter 3', px + pw - 52, py + 58, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.85,
      align: 'right',
    });
    g.booktabsRule(px + 48, px + pw - 48, py + 90, INK.carbon, {a: intro * 0.9, double: true});

    // Left Derivation Column (px + 52 .. px + 1040)
    const leftCenter = px + 565;

    // Step 1: Standardization Transform Z = (X - mu) / sigma
    const a1 = Math.max(intro * 0.95, tStd);
    g.watercolor([px + 255, py + 132, 650, 114], INK.prussianWash, {a: tStd * 0.16, seed: 19});
    safeText(g, '(1) Standardization', px + 56, py + 162, 22, 'gloss', {
      color: INK.prussian,
      a: a1,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\textcolor{${INK.prussian}}{Z} = \\frac{X - \\textcolor{${INK.ochre}}{\\mu}}{\\textcolor{${INK.vermilion}}{\\sigma}} \\;\\sim\\; \\mathcal{N}(0, 1)`,
      leftCenter,
      py + 198,
      40,
      'formula',
      {color: INK.carbon, a: clamp(a1 * 1.4), write: intro, ink: 'fountain'},
    );

    g.booktabsRule(px + 56, px + 1035, py + 286, INK.faintRule, {a: tPhi * 0.65, double: false});

    // Step 2: Universal Cumulative Lookup via Phi(z)
    if (tPhi > 0.01) {
      g.watercolor([px + 255, py + 318, 650, 108], INK.goldWash, {a: tPhi * 0.22, seed: 37});
      safeText(g, '(2) Universal Lookup', px + 56, py + 350, 22, 'gloss', {
        color: INK.emerald,
        a: tPhi,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\mathbb{P}(X \\le x) = \\textcolor{${INK.emerald}}{\\Phi}\\!\\left(\\frac{x - \\mu}{\\sigma}\\right)`,
        leftCenter,
        py + 378,
        38,
        'formula',
        {color: INK.carbon, a: clamp(tPhi * 1.4), write: tPhi, ink: 'fountain'},
      );
      g.tex(
        `\\Phi(z) = \\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{z} e^{-t^2/2}\\,dt`,
        leftCenter,
        py + 468,
        26,
        'formula',
        {color: INK.sepia, a: tPhi * 0.92, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 56, px + 1035, py + 522, INK.faintRule, {a: tSym * 0.65, double: false});

    // Step 3: Symmetry of the Standard Normal Bell
    if (tSym > 0.01) {
      g.watercolor([px + 255, py + 556, 650, 102], INK.vermilionWash, {a: tSym * 0.14, seed: 53});
      safeText(g, '(3) Bell Symmetry', px + 56, py + 590, 22, 'gloss', {
        color: INK.vermilion,
        a: tSym,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.vermilion}}{\\Phi(-z)} = 1 - \\textcolor{${INK.emerald}}{\\Phi(z)}`,
        leftCenter,
        py + 610,
        42,
        'formula',
        {color: INK.carbon, a: clamp(tSym * 1.4), write: tSym, ink: 'fountain'},
      );
    }

    // Vertical faint archival margin rule separating derivation & hand-inked bell sketch
    g.inkLine([px + 1068, py + 124, px + 1068, py + ph - 98], INK.faintRule, {st: 1.4, a: intro * 0.55, wobble: 0.3});

    // Right Column: Hand-Inked Shaded Standard Normal Bell Sketch (100% PAPER_INK)
    const skAx = createAxes2D({
      x0: px + 1110,
      x1: px + pw - 62,
      y0: py + 508,
      y1: py + 228,
      xRange: [-3.1, 3.1],
      yRange: [0, 0.46],
    });
    safeText(g, 'Standard Normal Bell', (skAx.x0 + skAx.x1) * 0.5, py + 162, 22, 'gloss', {
      color: INK.sepia,
      a: intro * 0.9,
      weight: 700,
    });

    // Shaded area to the left of z = 0.85 in botanical emerald watercolor wash
    const zMark = 0.85;
    if (intro > 0.05) {
      const aWash = Math.max(intro * 0.5, tPhi);
      drawShadedUnderCurve(g, skAx, (t) => normalPdf(t, 0, 1), -3.05, zMark, INK.emeraldWash, {
        fillAlpha: 0.28,
        a: aWash,
        steps: 48,
      });
    }
    // Symmetric negative tail shading when Step 3 arrives
    if (tSym > 0.01) {
      drawShadedUnderCurve(g, skAx, (t) => normalPdf(t, 0, 1), -3.05, -zMark, INK.vermilionWash, {
        fillAlpha: 0.34,
        a: tSym,
        steps: 28,
      });
    }

    // Hand-inked baseline axis and center vertical axis
    g.inkLine([skAx.x0 - 8, skAx.y0, skAx.x1 + 12, skAx.y0], INK.carbon, {st: 2.0, a: intro * 0.88, arrow: true, wobble: 0.45});
    g.inkLine([skAx.px(0), skAx.y0, skAx.px(0), skAx.py(0.43)], INK.faintRule, {st: 1.4, a: intro * 0.65, dashed: true, wobble: 0.35});

    // Hand-inked Gaussian bell curve using fountain-pen inkLine segments
    const bellSegs = 44;
    for (let i = 0; i < bellSegs; i++) {
      const xA = mix(-3.05, 3.05, i / bellSegs);
      const xB = mix(-3.05, 3.05, (i + 1) / bellSegs);
      g.inkLine(
        [skAx.px(xA), skAx.py(normalPdf(xA)), skAx.px(xB), skAx.py(normalPdf(xB))],
        INK.prussian,
        {st: 2.8, a: intro * 0.94, wobble: 0.25, wetTip: false},
      );
    }

    // Vertical ink markers at z and -z
    const sxZ = skAx.px(zMark);
    const syZ = skAx.py(normalPdf(zMark));
    g.inkLine([sxZ, skAx.y0, sxZ, syZ], INK.emerald, {st: 2.2, a: Math.max(intro * 0.65, tPhi), wobble: 0.35});
    g.tex(`0`, skAx.px(0), skAx.y0 + 30, 22, 'formula', {color: INK.carbon, a: intro * 0.9, ink: 'fountain'});
    g.tex(`z`, sxZ, skAx.y0 + 30, 24, 'formula', {color: INK.emerald, a: Math.max(intro * 0.7, tPhi), ink: 'fountain'});
    g.tex(`\\Phi(z)`, skAx.px(-0.2), skAx.py(0.15), 26, 'formula', {
      color: INK.emerald,
      a: Math.max(intro * 0.65, tPhi),
      ink: 'fountain',
    });

    if (tSym > 0.01) {
      const sxNeg = skAx.px(-zMark);
      const syNeg = skAx.py(normalPdf(-zMark));
      g.inkLine([sxNeg, skAx.y0, sxNeg, syNeg], INK.vermilion, {st: 2.2, a: tSym * 0.92, dashed: true, wobble: 0.35});
      g.tex(`-z`, sxNeg, skAx.y0 + 30, 24, 'formula', {color: INK.vermilion, a: tSym, ink: 'fountain'});
    }

    // Bottom booktabs rule & pure English textbook citation strictly inside plate
    g.booktabsRule(px + 48, px + pw - 48, py + ph - 72, INK.carbon, {a: intro * 0.85, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.3', px + pw - 52, py + ph - 36, 20, 'source', {
      color: INK.sepia,
      a: ease(intro) * 0.88,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s16: Tsitsiklis's Exact Board Problem — Twin Bells & Phi Table Lookup
  // --------------------------------------------------------------------------
  s16_normal_board_example: (g, b) => {
    const intro = b.intro(0.45);
    const tTab = on(b, 'tableEx', 48);
    const tSetup = on(b, 'setupX', 54);
    const tEv = on(b, 'eventX', 48);
    const tStd = on(b, 'standardize', 64);
    const tLook = on(b, 'lookup', 54);

    const [p1Out, p2In] = phaseSwap(tSetup);
    const [p2Out, p3In] = phaseSwap(tStd);
    const [p3Out, p4In] = phaseSwap(tLook);

    // Top floating hero equation across the 4 clear narrative beats (zero overlap!)
    if (intro > 0.005 && p1Out > 0.005) {
      g.tex(
        `\\text{Standard Normal Table:}\\quad \\textcolor{${P.green}}{\\Phi(0.63) = 0.7357}`,
        960,
        84,
        40,
        'formula',
        {a: clamp(Math.max(intro * 0.6, tTab * 1.4)) * p1Out, write: tTab > 0.01 ? tTab : intro, glow: 8},
      );
    }
    if (p2In > 0.005 && p2Out > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(\\mu = 2,\\; \\sigma^2 = 16)} \\quad\\Longrightarrow\\quad \\textcolor{${P.gold}}{\\sigma = \\sqrt{16} = 4}`,
        960,
        84,
        38,
        'formula',
        {a: p2In * p2Out, glow: 8},
      );
    }
    if (p3In > 0.005 && p3Out > 0.005) {
      g.tex(
        `\\mathbb{P}(\\textcolor{${P.cyan}}{X \\le 3}) = \\mathbb{P}\\!\\left(\\textcolor{${P.green}}{Z} \\le \\frac{3 - 2}{4}\\right) = \\textcolor{${P.gold}}{\\Phi(0.25)}`,
        960,
        84,
        38,
        'formula',
        {a: p3In * p3Out, glow: 10},
      );
    }
    if (p4In > 0.005) {
      g.tex(
        `\\mathbb{P}(\\textcolor{${P.cyan}}{X \\le 3}) = \\textcolor{${P.gold}}{\\Phi(0.25)} = \\textcolor{${P.green}}{0.5987}`,
        960,
        84,
        44,
        'formula',
        {a: p4In, glow: 12},
      );
    }

    // Left Bell: General Normal X ~ N(mu = 2, sigma^2 = 16)
    const axL = createAxes2D({
      x0: 105,
      x1: 835,
      y0: 660,
      y1: 300,
      xRange: [-10, 14],
      yRange: [0, 0.125],
    });
    // Right Bell: Standard Normal Z ~ N(0, 1)
    const axR = createAxes2D({
      x0: 1085,
      x1: 1815,
      y0: 660,
      y1: 300,
      xRange: [-3.4, 3.4],
      yRange: [0, 0.46],
    });

    // --- LEFT PANEL: X ~ N(2, 16) ---
    if (tSetup > 0.01) {
      drawAxes2D(g, axL, {
        a: tSetup * 0.9,
        xTicks: [-6, -2, 2, 6, 10],
        yTicks: [],
        gridAlpha: 0.09,
      });
      g.tex(`\\textcolor{${P.cyan}}{X \\sim \\mathcal{N}(2,\\, 4^2)}`, 470, 250, 28, 'formula', {a: tSetup, glow: 6});

      // Shaded area X <= 3 sweeping in cleanly on eventX
      if (tEv > 0.01) {
        const xHi = mix(-10, 3, ease(tEv));
        drawShadedUnderCurve(g, axL, (x) => normalPdf(x, 2, 4), -10, xHi, P.cyan, {
          fillAlpha: 0.28,
          a: tEv,
          steps: 64,
        });
      }

      drawCurve2D(g, axL, (x) => normalPdf(x, 2, 4), {
        color: P.cyan,
        st: 4.0,
        a: tSetup,
        t: clamp(tSetup * 1.3),
        glow: 10,
        steps: 100,
      });

      // Mean mu = 2 & inflection brace sigma = 4
      const xMuL = axL.px(2);
      const yPeakL = axL.py(normalPdf(2, 2, 4));
      g.line([xMuL, axL.y0, xMuL, yPeakL], P.axis, 1.8, tSetup * 0.72, false, false, true);
      const yInfL = axL.py(normalPdf(6, 2, 4));
      drawBrace(g, xMuL, axL.px(6), yInfL, {dir: 'up', depth: 14, color: P.gold, st: 2.0, a: tSetup * 0.9, glow: 6});
      g.tex(`\\sigma = 4`, axL.px(4.55), yInfL - 34, 22, 'formula', {color: P.gold, a: tSetup});

      // Threshold x = 3
      if (tEv > 0.01) {
        const x3 = axL.px(3);
        const y3 = axL.py(normalPdf(3, 2, 4));
        g.line([x3, axL.y0, x3, y3], P.gold, 3.0, tEv * 0.96, false, true, false, 10);
        drawGlowDot(g, x3, y3, 7, P.gold, {a: tEv, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{x = 3}`, x3 + 48, axL.y0 - 26, 24, 'formula', {a: tEv, glow: 6});
        g.tex(`\\mathbb{P}(X \\le 3)`, 470, 778, 30, 'formula', {color: P.cyan, a: tEv, glow: 6});
      }
    }

    // --- RIGHT PANEL: Z ~ N(0, 1) ---
    drawAxes2D(g, axR, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [],
      gridAlpha: 0.09,
    });
    g.tex(`\\textcolor{${P.green}}{Z \\sim \\mathcal{N}(0,\\, 1)}`, 1450, 250, 28, 'formula', {a: intro, glow: 6});

    // Active threshold z glides smoothly from 0.63 (initial table reading) to 0.25 (standardized X <= 3)
    const zActive = mix(0.63, 0.25, ease(tStd));
    const zSweepEnd = mix(-3.4, zActive, ease(clamp(Math.max(tTab, intro * 0.35))));

    drawShadedUnderCurve(g, axR, (z) => normalPdf(z, 0, 1), -3.4, zSweepEnd, P.green, {
      fillAlpha: 0.28,
      a: clamp(tTab + intro * 0.4),
      steps: 64,
    });
    drawCurve2D(g, axR, (z) => normalPdf(z, 0, 1), {
      color: P.green,
      st: 4.0,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 100,
    });

    // Faint ghost marker at z = 0.63 once standardized to 0.25 so both reference values remain clear
    if (tStd > 0.05) {
      const x63 = axR.px(0.63);
      const y63 = axR.py(normalPdf(0.63));
      g.line([x63, axR.y0, x63, y63], P.axis, 1.8, tStd * 0.55, false, false, true);
    }

    // Active z vertical threshold bar & glowing point
    if (tTab > 0.05) {
      const xz = axR.px(zActive);
      const yz = axR.py(normalPdf(zActive));
      g.line([xz, axR.y0, xz, yz], P.gold, 3.0, tTab * 0.96, false, true, false, 10);
      drawGlowDot(g, xz, yz, 7, P.gold, {a: tTab, glow: 12});

      // Clean non-overlapping readout of active z inside/near axis
      if (p2Out > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{z = 0.63}`, xz + 72, axR.y0 - 28, 24, 'formula', {a: tTab * p2Out});
      }
      if (p3In > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{z = 0.25}`, xz + 74, axR.y0 - 28, 24, 'formula', {a: p3In, glow: 6});
      }
    }

    // Bottom right twin readouts: Phi(0.63) = 0.7357 & Phi(0.25) = 0.5987 (widely separated!)
    if (tTab > 0.15) {
      const aRef = ease((tTab - 0.15) / 0.5);
      g.tex(`\\Phi(0.63) = 0.7357`, 1665, 778, 26, 'formula', {
        color: P.lightCyan,
        a: aRef * mix(1.0, 0.78, ease(tStd)),
      });
    }
    if (tLook > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\Phi(0.25) = 0.5987}`, 1245, 778, 30, 'formula', {
        a: clamp(tLook * 1.4),
        write: tLook,
        glow: 10,
      });
    }

    // --- SWEEPING GOLDEN STANDARDIZATION ARROW (X = 3  |-->  Z = 0.25) ---
    if (tStd > 0.01) {
      const pStart: Point = [axL.px(3) + 12, axL.py(normalPdf(3, 2, 4)) - 12];
      const pEnd: Point = [axR.px(0.25) - 14, axR.py(normalPdf(0.25)) - 14];
      drawCalloutArc(g, pStart, pEnd, {
        bend: -0.13,
        color: P.gold,
        st: 3.4,
        a: tStd * 0.96,
        t: tStd,
        arrow: true,
        glow: 12,
      });
      g.tex(`z = \\frac{3 - 2}{4} = 0.25`, 960, 174, 30, 'formula', {
        color: P.gold,
        a: tStd,
        glow: 10,
      });
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
