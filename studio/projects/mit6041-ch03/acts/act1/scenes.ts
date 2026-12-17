import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawGlowDot,
  drawHistogram,
  drawRing,
  ease,
  mix,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Helpers (True 3B1B v4 — 100% polygon/path/curve primitives)
// ---------------------------------------------------------------------------

function circlePts(
  cx: number,
  cy: number,
  r: number,
  a0 = 0,
  a1 = Math.PI * 2,
  segs = 64,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

/** Filled glowing integral polygon beneath fn(x) over [xFrom, xTo] on a 2D coordinate stage. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
    glow = 8,
    fill2,
  }: {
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
  const yBase = ax.py(ax.yRange[0]);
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

/** Shaded vertical quadrilateral strip on Axes2D using g.poly (zero box slop). */
function drawShadedStrip(
  g: Stage,
  ax: Axes2D,
  x0: number,
  x1: number,
  yTop: number,
  color: string,
  {
    fillAlpha = 0.34,
    a = 1,
    lineColor = color,
    st = 2.2,
    glow = 8,
  }: {
    fillAlpha?: number;
    a?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008 || x1 <= x0 || yTop <= 0) return;
  const sx0 = ax.px(x0);
  const sx1 = ax.px(x1);
  const yBase = ax.py(ax.yRange[0]);
  const sy = Math.max(ax.y1 - 4, ax.py(yTop));
  const quad: Point[] = [
    [sx0, yBase],
    [sx0, sy],
    [sx1, sy],
    [sx1, yBase],
  ];
  g.poly(quad, {fill: color, fillAlpha, line: lineColor, st, a, glow, main: true});
}

/** Glowing 3B1B Spinning Wheel of Fortune on [0, 1) with radial ticks, sector highlight, and needle. */
function drawWheelOfFortune(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  value01: number,
  {
    a = 1,
    rimColor = P.cyan as string,
    needleColor = P.gold as string,
    highlightCenter,
    highlightWidth = 0,
    highlightColor = P.gold as string,
    highlightAlpha = 0,
    showLabels = true,
  }: {
    a?: number;
    rimColor?: string;
    needleColor?: string;
    highlightCenter?: number;
    highlightWidth?: number;
    highlightColor?: string;
    highlightAlpha?: number;
    showLabels?: boolean;
  } = {},
): void {
  if (a <= 0.008) return;

  // Translucent dark-cyan glass-free wheel body & concentric precision rings
  const disc = circlePts(cx, cy, r, 0, Math.PI * 2, 64);
  g.poly(disc, {fill: rimColor, fillAlpha: 0.08, a, st: 0, main: false});
  drawRing(g, cx, cy, r * 0.72, P.axis, {st: 1.2, a: a * 0.42, glow: 0, segs: 48});
  drawRing(g, cx, cy, r * 0.36, P.axis, {st: 1.0, a: a * 0.32, glow: 0, segs: 36});
  drawRing(g, cx, cy, r, rimColor, {st: 3.0, a: a * 0.94, glow: 10, segs: 64, main: true});

  // Optional glowing highlighted sector wedge around [highlightCenter - w/2, highlightCenter + w/2]
  if (highlightCenter !== undefined && highlightWidth > 0.002 && highlightAlpha > 0.01) {
    const a0 = -Math.PI * 0.5 + (highlightCenter - highlightWidth * 0.5) * Math.PI * 2;
    const a1 = -Math.PI * 0.5 + (highlightCenter + highlightWidth * 0.5) * Math.PI * 2;
    const arcPts = circlePts(cx, cy, r - 2, a0, a1, 24);
    const wedge: Point[] = [[cx, cy], ...arcPts];
    g.poly(wedge, {fill: highlightColor, fillAlpha: 0.28, a: a * highlightAlpha, st: 0, main: false});
    g.path(arcPts, highlightColor, 4.2, a * highlightAlpha, false, false, 12);
  }

  // 40 radial ticks around [0, 1) (every 0.025; major ticks every 0.25)
  const ticks = 40;
  for (let i = 0; i < ticks; i++) {
    const u = i / ticks;
    const th = -Math.PI * 0.5 + u * Math.PI * 2;
    const isQuarter = i % 10 === 0;
    const isEighth = i % 5 === 0;
    const rIn = isQuarter ? r * 0.84 : isEighth ? r * 0.89 : r * 0.93;
    g.line(
      [cx + Math.cos(th) * rIn, cy + Math.sin(th) * rIn, cx + Math.cos(th) * r, cy + Math.sin(th) * r],
      isQuarter ? P.white : P.gloss,
      isQuarter ? 2.4 : 1.3,
      a * (isQuarter ? 0.92 : 0.55),
      false,
      false,
    );
  }

  // Crisp cardinal labels around wheel: 0, 0.25, 0.5, 0.75
  if (showLabels) {
    const pad = r + 26;
    safeText(g, '0', cx, cy - pad, 22, 'number', {color: P.gloss, a: a * 0.92, weight: 700});
    safeText(g, '0.25', cx + pad + 12, cy, 21, 'number', {color: P.gloss, a: a * 0.88});
    safeText(g, '0.5', cx, cy + pad, 22, 'number', {color: P.gold, a: a * 0.94, weight: 700});
    safeText(g, '0.75', cx - pad - 12, cy, 21, 'number', {color: P.gloss, a: a * 0.88});
  }

  // Rotating luminous pointer needle + triangular tip + spindle hub
  const theta = -Math.PI * 0.5 + value01 * Math.PI * 2;
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  const nx = -uy;
  const ny = ux;
  const tailX = cx - ux * r * 0.18;
  const tailY = cy - uy * r * 0.18;
  const tipX = cx + ux * r * 0.88;
  const tipY = cy + uy * r * 0.88;
  const baseX = cx + ux * r * 0.72;
  const baseY = cy + uy * r * 0.72;

  g.line([tailX, tailY, baseX, baseY], needleColor, 3.8, a, false, true, false, 10);
  g.poly(
    [
      [tipX, tipY],
      [baseX + nx * 8.5, baseY + ny * 8.5],
      [baseX - nx * 8.5, baseY - ny * 8.5],
    ],
    {fill: needleColor, fillAlpha: 0.96, line: P.white, st: 1.0, a, glow: 12, main: true},
  );
  drawGlowDot(g, cx, cy, 7.5, needleColor, {a, glow: 12});
}

/** Glowing golden triangular fulcrum pivot for center-of-gravity visual proof. */
function drawFulcrumTriangle(
  g: Stage,
  tipX: number,
  tipY: number,
  baseW: number,
  h: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const half = baseW * 0.5;
  const pts: Point[] = [
    [tipX, tipY],
    [tipX + half, tipY + h],
    [tipX - half, tipY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.28, line: color, st: 2.8, a, glow, main: true});
  // Crisp base shadow line
  g.line([tipX - half - 14, tipY + h, tipX + half + 14, tipY + h], P.gloss, 2.0, a * 0.7);
  drawGlowDot(g, tipX, tipY, 5.5, color, {a, glow: glow + 2});
}

// Smooth skewed bimodal PDF used in s03
function bimodalPdf(x: number): number {
  return (
    0.34 * Math.exp(-Math.pow((x - 1.95) / 0.85, 2)) +
    0.24 * Math.exp(-Math.pow((x - 4.05) / 1.05, 2))
  );
}

// Exact Gamma(3, 1) PDF: f(x) = (x^2 / 2) e^{-x}, Area = 1, Mode = 2, E[X] = 3.0, var(X) = 3.0
function gamma3Pdf(x: number): number {
  if (x <= 0) return 0;
  return 0.5 * x * x * Math.exp(-x);
}

// Smooth S-curve PDF for s01 right panel
function smoothContPdf(x: number): number {
  return 1.35 * Math.exp(-Math.pow((x - 0.36) / 0.22, 2)) + 0.82 * Math.exp(-Math.pow((x - 0.72) / 0.18, 2));
}

// ---------------------------------------------------------------------------
// Act 1 Scenes (s01..s08)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // -------------------------------------------------------------------------
  // s01: From Discrete Sums to Continuous Space
  // -------------------------------------------------------------------------
  s01_continuum_leap: (g, b) => {
    const intro = b.intro(0.5);
    const tDisc = on(b, 'discrete', 54);
    const tCont = on(b, 'continuum', 60);
    const tWheel = on(b, 'wheel', 54);
    const tBreak = on(b, 'breakdown', 54);
    const tBridge = on(b, 'bridge', 54);
    const tCalc = on(b, 'calculus', 54);

    // Left Stage: Discrete PMF glowing bar-islands
    const axDisc = createAxes2D({
      x0: 120,
      x1: 685,
      y0: 610,
      y1: 215,
      xRange: [-0.6, 6.6],
      yRange: [0, 0.36],
    });
    const discAlpha = intro * mix(1, 0.52, tBreak * 0.7);
    safeText(g, 'Discrete PMF', 402, 118, 28, 'anchor', {
      color: P.cyan,
      a: intro * mix(1, 0.65, tBreak),
      weight: 700,
    });
    drawAxes2D(g, axDisc, {
      a: discAlpha,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3],
      gridAlpha: 0.12,
    });

    // Binomial(6, 0.5) discrete probability mass bars
    const binom = [1 / 64, 6 / 64, 15 / 64, 20 / 64, 15 / 64, 6 / 64, 1 / 64];
    const bars = binom.map((p, k) => ({
      x: k,
      h: p,
      color: k === 3 ? P.gold : P.cyan,
      glow: k === 3 ? 10 : 6,
    }));
    drawHistogram(g, axDisc, bars, {
      a: discAlpha,
      widthFrac: 0.46,
      t: clamp(intro * 0.25 + tDisc * 0.75),
    });

    // Glowing mass dots hovering atop each discrete island
    if (tDisc > 0.05) {
      binom.forEach((p, k) => {
        const dotA = discAlpha * ease(clamp(tDisc * 1.4 - k * 0.08));
        drawGlowDot(g, axDisc.px(k), axDisc.py(p), 5.5, k === 3 ? P.gold : P.lightCyan, {
          a: dotA,
          glow: 10,
        });
      });
    }

    // Left sum formula (y = 735, clean separation below x-ticks at y=637)
    if (tDisc > 0.02) {
      g.tex(`\\sum_{x} \\textcolor{${P.cyan}}{p_X(x)} = 1`, 402, 738, 36, 'formula', {
        a: clamp(tDisc * 1.4) * mix(1, 0.58, tBreak),
        write: tDisc,
        glow: 6,
      });
    }

    // Center Luminous Curved Transition: Sums -> Integrals
    if (tCont > 0.01) {
      drawCalloutArc(g, [720, 410], [1120, 360], {
        bend: -0.22,
        color: P.gold,
        st: 3.0,
        a: tCont * 0.92,
        t: tCont,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\sum} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\int}`, 920, 265, 44, 'formula', {
        a: clamp(tCont * 1.5),
        write: tCont,
        glow: 10,
      });
    }

    // Center-Lower: Principles That Carry Over Intact (bridge cue -> calculus cue)
    const [brOut, calcIn] = phaseSwap(tCalc);
    if (tBridge > 0.01 && brOut > 0.01) {
      const ba = tBridge * brOut;
      safeText(g, 'Principles Preserved', 920, 520, 23, 'anchor', {
        color: P.green,
        a: ba,
        weight: 700,
      });
      g.tex(`\\mathbb{E}[X],\\; \\operatorname{var}(X)`, 920, 588, 30, 'formula', {
        color: P.white,
        a: ba,
        glow: 6,
      });
      safeText(g, 'Conditioning · Bayes', 920, 650, 22, 'anchor', {
        color: P.gloss,
        a: ba,
      });
    }
    if (calcIn > 0.01) {
      safeText(g, 'Sums → Calculus', 920, 540, 26, 'anchor', {
        color: P.gold,
        a: calcIn,
        weight: 700,
      });
      g.tex(`P(X = x) = 0`, 920, 616, 32, 'formula', {
        color: P.coral,
        a: calcIn,
        glow: 8,
      });
    }

    // Right Stage: Spinning Wheel of Fortune + Smooth Continuous PDF Curve
    if (tCont > 0.01) {
      safeText(g, 'Continuous Continuum', 1475, 118, 28, 'anchor', {
        color: P.gold,
        a: tCont,
        weight: 700,
      });
    }

    if (tWheel > 0.01) {
      // Smooth continuous spin easing gently to a stop near 0.37 before scene end
      const spinSpan = Math.max(1, b.row.frames - 120 - 1209);
      const uSpin = clamp((b.frame - 1209) / spinSpan);
      const easedSpin = 1 - Math.pow(1 - uSpin, 2.4);
      const wheelVal = (0.08 + easedSpin * 2.29) % 1;

      drawWheelOfFortune(g, 1475, 318, 118, wheelVal, {
        a: tWheel,
        rimColor: P.gold,
        needleColor: P.cyan,
        highlightCenter: wheelVal,
        highlightWidth: 0.06,
        highlightColor: P.cyan,
        highlightAlpha: 0.45 * tWheel,
      });

      // Smooth Continuous PDF wave directly below wheel (cleanly clear of bottom tick at y=462)
      const axCont = createAxes2D({
        x0: 1180,
        x1: 1775,
        y0: 645,
        y1: 518,
        xRange: [0, 1],
        yRange: [0, 1.65],
      });
      drawAxes2D(g, axCont, {
        a: tWheel * 0.92,
        xTicks: [0, 0.5, 1],
        yTicks: [],
        gridAlpha: 0.08,
      });
      drawShadedArea(g, axCont, smoothContPdf, 0, mix(0.02, 1, tWheel), P.gold, {
        fill2: P.cyan,
        fillAlpha: 0.24,
        a: tWheel,
        lineColor: P.gold,
        st: 3.4,
        glow: 10,
      });

      // Continuous integral normalization formula at bottom right
      const tInt = on(b, 'breakdown', 52);
      if (tInt > 0.01) {
        g.tex(`\\int_{0}^{1} \\textcolor{${P.gold}}{f_X(x)}\\,dx = 1`, 1475, 745, 36, 'formula', {
          a: clamp(tInt * 1.4),
          write: tInt,
          glow: 8,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s02: Why Every Single Point Has Probability Zero
  // -------------------------------------------------------------------------
  s02_zero_point_paradox: (g, b) => {
    const intro = b.intro(0.5);
    const tTarget = on(b, 'target', 60);
    const tEps = on(b, 'epsilon', 56);
    const tZero = on(b, 'zeroProof', 56);
    const tPar = on(b, 'paradox', 56);
    const tRes = on(b, 'resolution', 56);
    const tWin = on(b, 'window', 64);

    // Left Hero: Spinning Wheel settling smoothly onto x = 0.5000...
    const spinToTarget = ease(clamp((b.frame - 10) / 560));
    const wheelVal = (0.12 + spinToTarget * 1.38) % 1; // lands cleanly at 0.50

    // Shrinking angular highlight on the wheel mirroring the real-line delta window
    const collapseU = ease(clamp((b.frame - 520) / 960));
    const reopenU = ease(tWin);
    const deltaVal = mix(mix(0.32, 0.008, collapseU), 0.14, reopenU);

    drawWheelOfFortune(g, 385, 415, 178, wheelVal, {
      a: intro,
      rimColor: P.cyan,
      needleColor: P.gold,
      highlightCenter: 0.5,
      highlightWidth: Math.max(0.014, deltaVal * 0.55),
      highlightColor: tRes > 0.1 ? P.green : P.gold,
      highlightAlpha: tTarget * 0.85,
    });
    safeText(g, 'Wheel on [0, 1]', 385, 685, 25, 'anchor', {
      color: P.cyan,
      a: intro * 0.9,
      weight: 700,
    });

    // Zoomed-In Real Line [0, 1] on the Right Stage
    const xL = 760;
    const xR = 1790;
    const lineY = 445;
    const px = (v: number) => mix(xL, xR, v);
    const midX = px(0.5);

    // Subtle visual bridge curves from wheel bottom (0.5) to zoomed real line
    if (tTarget > 0.02) {
      drawCalloutArc(g, [385 + 32, 595], [midX - 60, lineY + 34], {
        bend: 0.18,
        color: P.gold,
        st: 1.8,
        a: tTarget * 0.45,
        t: tTarget,
        arrow: false,
        dashed: true,
        glow: 4,
      });
    }

    // Whole interval emerald glow during paradox ("probability of the whole interval equals one")
    if (tPar > 0.01) {
      const wholeA = tPar * (1 - tRes * 0.55);
      g.poly(
        [
          [xL, lineY - 14],
          [xR, lineY - 14],
          [xR, lineY + 14],
          [xL, lineY + 14],
        ],
        {fill: P.green, fillAlpha: 0.18, a: wholeA, st: 0, main: false},
      );
      g.line([xL, lineY, xR, lineY], P.green, 5.0, wholeA * 0.85, false, false, false, 12);
    }

    // Base real-line axis [0, 1] with crisp ticks
    g.line([xL - 16, lineY, xR + 22, lineY], P.gloss, 2.8, intro, true, true);
    for (const tv of [0, 0.25, 0.5, 0.75, 1]) {
      const sx = px(tv);
      const isMid = tv === 0.5;
      g.line([sx, lineY - 10, sx, lineY + 10], isMid ? P.gold : P.gloss, isMid ? 2.6 : 1.8, intro * 0.9);
      safeText(g, String(tv), sx, lineY + 42, 22, 'number', {
        color: isMid ? P.gold : P.gloss,
        a: intro * 0.94,
        weight: isMid ? 700 : 400,
      });
    }

    // Contradiction visual: many tiny coral epsilon spikes shooting up if every point had P(x)=eps > 0
    const epsSpikeVis = tEps * (1 - tZero);
    if (epsSpikeVis > 0.01) {
      const count = 33;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const sx = px(u);
        const spikeH = mix(18, 92, ease(clamp((b.frame - 920) / 420))) * epsSpikeVis;
        g.line([sx, lineY - 4, sx, lineY - 4 - spikeH], P.coral, 2.6, epsSpikeVis * 0.86, false, false, false, 6);
        drawGlowDot(g, sx, lineY - 4 - spikeH, 3.2, P.coral, {a: epsSpikeVis * 0.9, glow: 6});
      }
    }

    // Glowing Shrinking / Re-opening Interval [0.5 - delta/2, 0.5 + delta/2]
    if (tTarget > 0.01) {
      const sx0 = px(0.5 - deltaVal * 0.5);
      const sx1 = px(0.5 + deltaVal * 0.5);
      const [colGold, colGreen] = crossfade(tRes);
      const bandH = 24;

      if (colGold > 0.01) {
        g.poly(
          [
            [sx0, lineY - bandH],
            [sx1, lineY - bandH],
            [sx1, lineY + bandH],
            [sx0, lineY + bandH],
          ],
          {fill: P.gold, fillAlpha: 0.28, line: P.gold, st: 2.2, a: tTarget * colGold, glow: 10, main: true},
        );
      }
      if (colGreen > 0.01) {
        g.poly(
          [
            [sx0, lineY - bandH],
            [sx1, lineY - bandH],
            [sx1, lineY + bandH],
            [sx0, lineY + bandH],
          ],
          {fill: P.green, fillAlpha: 0.30, line: P.green, st: 2.4, a: tTarget * colGreen, glow: 10, main: true},
        );
      }

      // Single target point x = 0.5 luminous pinpoint
      const [ptGold, ptCoral] = crossfade(tZero * (1 - tRes));
      drawGlowDot(g, midX, lineY, 7.5, P.gold, {a: tTarget * ptGold, glow: 14});
      drawGlowDot(g, midX, lineY, 8.5, P.coral, {a: tTarget * ptCoral, glow: 16});

      // Curly brace & callout arc highlighting window width delta
      if (tWin > 0.02) {
        drawBrace(g, sx0, sx1, lineY + 66, {
          dir: 'down',
          depth: 20,
          color: P.green,
          st: 2.4,
          a: tWin,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{\\delta}`, midX, lineY + 118, 34, 'formula', {
          a: tWin,
          glow: 8,
        });
        drawCalloutArc(g, [midX + 165, 255], [sx1 + 4, lineY - bandH - 6], {
          bend: 0.2,
          color: P.green,
          st: 2.4,
          a: tWin * 0.92,
          t: tWin,
          arrow: true,
          glow: 8,
        });
      }
    }

    // Top-Right Formula Choreography (5 strictly non-overlapping phaseSwap stages at y = 165)
    const [p1Out, p2In] = phaseSwap(tEps);
    const [p2Out, p3In] = phaseSwap(tZero);
    const [p3Out, p4In] = phaseSwap(tPar);
    const [p4Out, p5In] = phaseSwap(tRes);

    const a1 = tTarget * p1Out;
    const a2 = p2In * p2Out;
    const a3 = p3In * p3Out;
    const a4 = p4In * p4Out;
    const a5 = p5In;

    if (a1 > 0.01) {
      g.tex(`P\\!\\left(X = \\textcolor{${P.gold}}{0.500000\\ldots}\\right)`, 1275, 165, 44, 'formula', {
        a: a1,
        write: tTarget,
        glow: 8,
      });
    }
    if (a2 > 0.01) {
      g.tex(`\\sum_{\\text{uncountable}} \\textcolor{${P.coral}}{\\varepsilon} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{\\infty} > 1`, 1275, 165, 40, 'formula', {
        a: a2,
        glow: 10,
      });
    }
    if (a3 > 0.01) {
      g.tex(`P(X = \\textcolor{${P.gold}}{x}) = \\textcolor{${P.coral}}{0}`, 1275, 165, 52, 'formula', {
        a: a3,
        glow: 12,
      });
    }
    if (a4 > 0.01) {
      g.tex(`P(X = x) = \\textcolor{${P.coral}}{0} \\quad\\text{yet}\\quad P(X \\in [0, 1]) = \\textcolor{${P.green}}{1}`, 1275, 165, 36, 'formula', {
        a: a4,
        glow: 10,
      });
    }
    if (a5 > 0.01) {
      g.tex(
        `P\\!\\left(x - \\tfrac{\\delta}{2} \\le X \\le x + \\tfrac{\\delta}{2}\\right) \\approx \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{\\delta}`,
        1275,
        165,
        36,
        'formula',
        {a: a5, glow: 10},
      );
    }

    // Bottom-Right Crisp Conceptual Anchor (y = 700, 140px clear of delta label at y=559)
    const [bOut, bIn] = phaseSwap(tRes);
    if (tZero > 0.01 && bOut > 0.01) {
      safeText(g, 'Isolated Point Probability = 0', 1275, 700, 26, 'anchor', {
        color: P.coral,
        a: tZero * bOut,
        weight: 700,
      });
    }
    if (bIn > 0.01) {
      safeText(g, 'Measure Intervals, Not Isolated Points', 1275, 700, 26, 'anchor', {
        color: P.green,
        a: bIn,
        weight: 700,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s03: Probability Density Functions as Area
  // -------------------------------------------------------------------------
  s03_pdf_density_area: (g, b) => {
    const intro = b.intro(0.5);
    const tRod = on(b, 'rod', 54);
    const tIntArea = on(b, 'interval', 64);
    const tIntegral = on(b, 'integral', 52);
    const tEnd = on(b, 'endpoints', 52);
    const tDelta = on(b, 'deltaStrip', 60);

    // Hero Plot: Smooth Asymmetric Bimodal PDF Curve
    const ax = createAxes2D({
      x0: 140,
      x1: 1140,
      y0: 635,
      y1: 185,
      xRange: [0, 6],
      yRange: [0, 0.52],
    });
    drawAxes2D(g, ax, {
      a: intro,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3, 0.4, 0.5],
      gridAlpha: 0.11,
    });

    // Draw smooth bimodal PDF curve
    drawCurve2D(g, ax, bimodalPdf, {
      color: P.cyan,
      st: 4.0,
      a: intro,
      t: clamp(intro * 0.2 + on(b, 'intro', 72, 12) * 0.8),
      glow: 12,
      steps: 110,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(1.95), ax.py(0.42), 34, 'formula', {
      a: intro,
      glow: 8,
    });

    // Physics Analogy: Continuous density-graded metal rod underneath x-axis (fades out cleanly before deltaStrip)
    const rodVis = tRod * (1 - tEnd);
    if (rodVis > 0.01) {
      const segs = 36;
      const rodY0 = 735;
      const rodY1 = 763;
      for (let i = 0; i < segs; i++) {
        const xv0 = (i / segs) * 6;
        const xv1 = ((i + 1) / segs) * 6;
        const dens = bimodalPdf((xv0 + xv1) * 0.5) / 0.36;
        const sx0 = ax.px(xv0);
        const sx1 = ax.px(xv1);
        g.poly(
          [
            [sx0, rodY0],
            [sx1, rodY0],
            [sx1, rodY1],
            [sx0, rodY1],
          ],
          {fill: P.gold, fillAlpha: 0.1 + 0.78 * clamp(dens), a: rodVis, st: 0, main: false},
        );
      }
      g.line([ax.x0, rodY0, ax.x1, rodY0], P.gloss, 1.4, rodVis * 0.6);
      g.line([ax.x0, rodY1, ax.x1, rodY1], P.gloss, 1.4, rodVis * 0.6);
      safeText(g, 'Mass Density Along Rod (kg / m)', 640, 796, 22, 'anchor', {
        color: P.gold,
        a: rodVis * 0.92,
      });
    }

    // Filled Shaded Glowing Integral Polygon between a = 1.5 and b = 3.5
    const aVal = 1.5;
    const bVal = 3.5;
    if (tIntArea > 0.01) {
      const sweepEnd = mix(aVal + 0.02, bVal, ease(tIntArea));
      const areaDim = mix(1, 0.36, tDelta);
      drawShadedArea(g, ax, bimodalPdf, aVal, sweepEnd, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.34 * areaDim,
        a: tIntArea,
        lineColor: P.gold,
        st: 3.2,
        glow: 10 * areaDim,
      });

      // Vertical boundary lines at a and b (pulse coral during endpoints to prove 1D line has 0 area)
      const [bGold, bCoral] = crossfade(tEnd * (1 - tDelta));
      const drawBound = (xv: number, lbl: string) => {
        const sx = ax.px(xv);
        const sy = ax.py(bimodalPdf(xv));
        if (bGold > 0.01) {
          g.line([sx, ax.y0, sx, sy], P.gold, 2.4, tIntArea * bGold * areaDim, false, false, true, 6);
          drawGlowDot(g, sx, ax.y0, 5.5, P.gold, {a: tIntArea * bGold * areaDim, glow: 8});
        }
        if (bCoral > 0.01) {
          g.line([sx, ax.y0, sx, sy], P.coral, 3.2, tIntArea * bCoral, false, false, false, 12);
          drawRing(g, sx, ax.y0, 8.5, P.coral, {st: 2.6, a: tIntArea * bCoral, glow: 10});
        }
        g.tex(`\\textcolor{${P.gold}}{${lbl}}`, sx, 712, 28, 'formula', {
          a: tIntArea * (1 - rodVis * 0.9),
          glow: 6,
        });
      };
      drawBound(aVal, 'a');
      if (tIntArea > 0.35) {
        drawBound(bVal, 'b');
      }
    }

    // Razor-thin Vertical Delta-Strip at x0 = 4.25, width delta = 0.24
    if (tDelta > 0.01) {
      const xStrip = 4.22;
      const dStrip = 0.26;
      const hStrip = bimodalPdf(xStrip + dStrip * 0.5);
      drawShadedStrip(g, ax, xStrip, xStrip + dStrip, hStrip, P.gold, {
        fillAlpha: 0.48,
        a: tDelta,
        lineColor: P.gold,
        st: 2.6,
        glow: 12,
      });
      // Curly brace below delta-strip (clear of integer ticks 4 & 5 at y=662)
      drawBrace(g, ax.px(xStrip), ax.px(xStrip + dStrip), 686, {
        dir: 'down',
        depth: 18,
        color: P.gold,
        st: 2.2,
        a: tDelta,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, ax.px(xStrip + dStrip * 0.5), 734, 28, 'formula', {
        a: tDelta,
        glow: 6,
      });

      // Curved callout arc from right formula to the razor-thin golden delta strip
      drawCalloutArc(g, [1275, 515], [ax.px(xStrip + dStrip) + 6, ax.py(hStrip * 0.65)], {
        bend: 0.18,
        color: P.gold,
        st: 2.6,
        a: tDelta * 0.95,
        t: tDelta,
        arrow: true,
        glow: 10,
      });
    }

    // Right Formula Stage (centered at x = 1525, completely clear of plot x1 = 1140)
    safeText(g, 'Probability Density Function', 1525, 118, 26, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Upper-Right Slot (y = 290): phaseSwap from Physics Density Analogy -> Definite Integral
    const [ph1Out, ph2In] = phaseSwap(tIntegral);
    if (tRod > 0.01 && ph1Out > 0.01) {
      safeText(g, 'Probability per Unit Length', 1525, 255, 25, 'anchor', {
        color: P.white,
        a: tRod * ph1Out,
      });
      g.tex(`\\text{Density} = \\frac{\\text{Probability}}{\\text{Length}}`, 1525, 338, 34, 'formula', {
        color: P.gold,
        a: tRod * ph1Out,
        glow: 6,
      });
    }
    if (ph2In > 0.01) {
      g.tex(
        `P(\\textcolor{${P.gold}}{a} \\le X \\le \\textcolor{${P.gold}}{b}) = \\int_{\\textcolor{${P.gold}}{a}}^{\\textcolor{${P.gold}}{b}} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        1525,
        295,
        36,
        'formula',
        {a: ph2In, glow: 10},
      );
    }

    // Lower-Right Slot (y = 515): phaseSwap from Strict vs Weak Endpoints -> Delta-Strip Approximation
    const [endOut, delIn] = phaseSwap(tDelta);
    if (tEnd > 0.01 && endOut > 0.01) {
      const ea = tEnd * endOut;
      g.tex(`P(a < X < b) = P(a \\le X \\le b)`, 1525, 505, 31, 'formula', {
        color: P.green,
        a: ea,
        glow: 8,
      });
      safeText(g, 'Single Endpoints Carry Zero Area', 1525, 585, 23, 'anchor', {
        color: P.coral,
        a: ea,
      });
    }
    if (delIn > 0.01) {
      g.tex(
        `P(x \\le X \\le x + \\textcolor{${P.gold}}{\\delta}) \\approx \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{\\delta}`,
        1525,
        515,
        30,
        'formula',
        {a: delIn, glow: 10},
      );
      safeText(g, 'Height × Width = Local Probability', 1525, 595, 23, 'anchor', {
        color: P.gold,
        a: delIn,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s04: Valid PDFs and Heights Above One
  // -------------------------------------------------------------------------
  s04_pdf_axioms_above_one: (g, b) => {
    const intro = b.intro(0.5);
    const tAx1 = on(b, 'axiom1', 48);
    const tAx2 = on(b, 'axiom2', 48);
    const tMyth = on(b, 'myth', 52);
    const tHalf = on(b, 'compressHalf', 90);
    const tTenth = on(b, 'compressTenth', 90);

    // Left Stage: Dynamic Uniform Compression [0, 1] -> [0, 0.5] -> [0, 0.1]
    // Height h = 1/w skyrockets 1 -> 2 -> 10 while Area = w * h stays strictly locked at 1.00!
    const ax = createAxes2D({
      x0: 155,
      x1: 1015,
      y0: 685,
      y1: 145,
      xRange: [-0.12, 1.18],
      yRange: [0, 11.2],
    });
    drawAxes2D(g, ax, {
      a: intro,
      xTicks: [0, 0.5, 1],
      yTicks: [1, 2, 5, 10],
      gridAlpha: 0.11,
    });

    // Smooth live width w and exact inverse height h = 1 / w
    const wMid = mix(1.0, 0.5, ease(tHalf));
    const wCur = mix(wMid, 0.1, ease(tTenth));
    const hCur = 1.0 / wCur;

    // Dashed coral reference horizon at f_X(x) = 1 to make heights > 1 unmistakable
    const yOne = ax.py(1);
    g.line([ax.x0, yOne, ax.x1, yOne], P.coral, 2.0, intro * 0.72, false, false, true, 4);
    safeText(g, 'Height = 1', ax.x1 - 10, yOne - 22, 20, 'anchor', {
      color: P.coral,
      a: intro * 0.85,
      align: 'right',
    });

    // Dual-layer color crossfade across the 3 compression regimes (Cyan -> Gold -> Magenta)
    const [aCyan, aGoldRaw] = crossfade(tHalf);
    const [aGoldScale, aMag] = crossfade(tTenth);
    const aGold = aGoldRaw * aGoldScale;

    if (aCyan > 0.01) {
      drawShadedStrip(g, ax, 0, wCur, hCur, P.cyan, {
        fillAlpha: 0.34,
        a: intro * aCyan,
        lineColor: P.cyan,
        st: 3.0,
        glow: 10,
      });
    }
    if (aGold > 0.01) {
      drawShadedStrip(g, ax, 0, wCur, hCur, P.gold, {
        fillAlpha: 0.36,
        a: intro * aGold,
        lineColor: P.gold,
        st: 3.2,
        glow: 12,
      });
    }
    if (aMag > 0.01) {
      drawShadedStrip(g, ax, 0, wCur, hCur, P.magenta, {
        fillAlpha: 0.38,
        a: intro * aMag,
        lineColor: P.magenta,
        st: 3.4,
        glow: 14,
      });
    }

    // Glowing peak marker dot + curly brace beneath active base [0, wCur]
    const peakCol = tTenth > 0.5 ? P.magenta : tHalf > 0.5 ? P.gold : P.cyan;
    drawGlowDot(g, ax.px(wCur), ax.py(hCur), 6.5, peakCol, {a: intro, glow: 12});

    drawBrace(g, ax.px(0), ax.px(wCur), 734, {
      dir: 'down',
      depth: 18,
      color: peakCol,
      st: 2.2,
      a: intro,
      glow: 6,
    });

    // Clean phaseSwap base readout below brace (y = 795, rock-steady horizontal center)
    const [w1Out, w2In] = phaseSwap(tHalf);
    const [w2Out, w3In] = phaseSwap(tTenth);
    if (w1Out > 0.01) {
      safeText(g, 'Base = 1.0 · Height = 1.0 · Area = 1.00', 585, 796, 23, 'anchor', {
        color: P.cyan,
        a: intro * w1Out,
        weight: 700,
      });
    }
    if (w2In * w2Out > 0.01) {
      safeText(g, 'Base = 0.5 · Height = 2.0 · Area = 1.00', 585, 796, 23, 'anchor', {
        color: P.gold,
        a: w2In * w2Out,
        weight: 700,
      });
    }
    if (w3In > 0.01) {
      safeText(g, 'Base = 0.1 · Height = 10.0 · Area = 1.00', 585, 796, 23, 'anchor', {
        color: P.magenta,
        a: w3In,
        weight: 700,
      });
    }

    // Callout arc linking right equation panel directly to the soaring peak once compressed
    if (tHalf > 0.1) {
      drawCalloutArc(g, [1175, 530], [ax.px(wCur) + 12, ax.py(hCur) + 4], {
        bend: -0.18,
        color: peakCol,
        st: 2.4,
        a: tHalf * 0.9,
        t: tHalf,
        arrow: true,
        glow: 8,
      });
    }

    // Right Panel: Two Axioms + Myth Buster & Compression Derivation (x = 1485)
    if (tAx1 > 0.01) {
      safeText(g, 'Axiom 1 · Non-Negativity', 1485, 118, 25, 'anchor', {
        color: P.cyan,
        a: tAx1,
        weight: 700,
      });
      g.tex(`f_X(x) \\ge 0 \\quad \\forall x \\in \\mathbb{R}`, 1485, 184, 36, 'formula', {
        a: clamp(tAx1 * 1.4),
        write: tAx1,
        glow: 6,
      });
    }

    if (tAx2 > 0.01) {
      safeText(g, 'Axiom 2 · Normalization', 1485, 274, 25, 'anchor', {
        color: P.gold,
        a: tAx2,
        weight: 700,
      });
      g.tex(`\\int_{-\\infty}^{\\infty} f_X(x)\\,dx = \\textcolor{${P.gold}}{1}`, 1485, 350, 38, 'formula', {
        a: clamp(tAx2 * 1.4),
        write: tAx2,
        glow: 8,
      });
    }

    // Lower-Right Stage (y = 530..630): phaseSwap Myth -> Height 2 -> Height 10
    const [m1Out, m2In] = phaseSwap(tHalf);
    const [m2Out, m3In] = phaseSwap(tTenth);

    const aMyth = tMyth * m1Out;
    const aHalf = m2In * m2Out;
    const aTenth = m3In;

    if (aMyth > 0.01) {
      g.tex(`f_X(x) \\le 1`, 1485, 520, 46, 'formula', {
        color: P.coral,
        a: aMyth,
        glow: 8,
      });
      // Crisp coral strike-through slashing the myth
      const slashT = ease(clamp((b.frame - 1860) / 36));
      if (slashT > 0.01) {
        g.line(
          [1370, 550, mix(1370, 1600, slashT), mix(550, 490, slashT)],
          P.coral,
          4.2,
          aMyth,
          false,
          false,
          false,
          10,
        );
      }
      safeText(g, 'Myth: Density Can Exceed 1', 1485, 610, 25, 'anchor', {
        color: P.coral,
        a: aMyth,
        weight: 700,
      });
    }

    if (aHalf > 0.01) {
      g.tex(`\\text{Uniform}[0, 0.5]:\\; f_X(x) = \\textcolor{${P.gold}}{2} > 1`, 1485, 525, 34, 'formula', {
        a: aHalf,
        glow: 10,
      });
      g.tex(`\\text{Area} = 0.5 \\times 2 = \\textcolor{${P.green}}{1}`, 1485, 618, 34, 'formula', {
        color: P.green,
        a: aHalf,
        glow: 6,
      });
    }

    if (aTenth > 0.01) {
      g.tex(`\\text{Uniform}[0, 0.1]:\\; f_X(x) = \\textcolor{${P.magenta}}{10} \\gg 1`, 1485, 525, 34, 'formula', {
        a: aTenth,
        glow: 12,
      });
      g.tex(`\\text{Area} = 0.1 \\times 10 = \\textcolor{${P.green}}{1}`, 1485, 618, 34, 'formula', {
        color: P.green,
        a: aTenth,
        glow: 6,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s05: Expectation as Center of Gravity
  // -------------------------------------------------------------------------
  s05_expectation_gravity: (g, b) => {
    const intro = b.intro(0.5);
    const tEx = on(b, 'exDef', 52);
    const tFulc = on(b, 'fulcrum', 64);
    const tBal = on(b, 'balance', 135);
    const tRule = on(b, 'evRule', 52);
    const tVar = on(b, 'variance', 52);
    const tShort = on(b, 'shortcut', 52);

    // Left Hero: Physical Skewed Metal Lamina Gamma(3,1) Balanced on a Golden Fulcrum
    // Exact properties: Mode = 2.0, Center of Gravity E[X] = 3.0, Area = 1.0
    const ax = createAxes2D({
      x0: 125,
      x1: 1060,
      y0: 575,
      y1: 175,
      xRange: [0, 8],
      yRange: [0, 0.36],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.85,
      xTicks: [0, 1, 2, 4, 5, 6, 7, 8],
      yTicks: [0.1, 0.2, 0.3],
      gridAlpha: 0.1,
    });

    // Fulcrum slides smoothly from mode x = 2.0 into exact center of gravity x = 3.0
    const fulcrumX = mix(2.0, 3.0, ease(tBal));
    const pivPx = ax.px(fulcrumX);
    const pivPy = ax.y0;
    // Physical tipping angle: right-heavy (+0.072 rad) when fulcrum is at 2.0, leveling smoothly to 0 at 3.0
    const tiltRad = 0.072 * tFulc * (1 - ease(tBal));
    const cosT = Math.cos(tiltRad);
    const sinT = Math.sin(tiltRad);
    const rot = (x: number, y: number): Point => {
      const dx = x - pivPx;
      const dy = y - pivPy;
      return [pivPx + dx * cosT - dy * sinT, pivPy + dx * sinT + dy * cosT];
    };

    // Build rotated metal lamina polygon (g.poly) & upper curve
    const steps = 96;
    const polyPts: Point[] = [rot(ax.px(0), ax.y0)];
    const curvePts: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const xv = (i / steps) * 8;
      const pt = rot(ax.px(xv), ax.py(gamma3Pdf(xv)));
      polyPts.push(pt);
      curvePts.push(pt);
    }
    polyPts.push(rot(ax.px(8), ax.y0));

    g.poly(polyPts, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.26, a: intro, st: 0, main: true});
    g.path(curvePts, P.cyan, 3.8, intro, true, false, 10);
    // Rigid metallic beam baseline attached to lamina bottom
    const beamL = rot(ax.px(0), ax.y0);
    const beamR = rot(ax.px(8), ax.y0);
    g.line([beamL[0], beamL[1], beamR[0], beamR[1]], P.lightCyan, 3.2, intro * 0.9, false, false, false, 6);

    // Subtle Mode marker at x = 2.0 (showing mode != center of gravity for skewed PDF)
    const modePt = rot(ax.px(2.0), ax.py(gamma3Pdf(2.0)));
    drawGlowDot(g, modePt[0], modePt[1], 5.5, P.lightCyan, {a: intro * 0.85, glow: 8});
    safeText(g, 'Peak (Mode = 2)', ax.px(2.0), ax.py(0.325), 21, 'anchor', {
      color: P.lightCyan,
      a: intro * 0.85,
    });

    // Golden Triangular Fulcrum Pivot underneath baseline
    if (tFulc > 0.01) {
      drawFulcrumTriangle(g, pivPx, pivPy + 2, 74, 72, P.gold, {a: tFulc, glow: 12});

      // Equilibrium vertical plumb line & golden balance halo as fulcrum locks into E[X] = 3.0
      const eqGlow = ease(clamp((tBal - 0.72) / 0.28));
      if (eqGlow > 0.01) {
        g.line([ax.px(3.0), ax.y0, ax.px(3.0), ax.py(gamma3Pdf(3.0))], P.gold, 2.8, eqGlow * 0.95, false, false, true, 10);
        drawRing(g, ax.px(3.0), ax.y0, 14, P.gold, {st: 2.6, a: eqGlow, glow: 12});
      }

      // Clean Center-of-Gravity label cleanly below fulcrum base (y = 708)
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]} = 3.0`, ax.px(3.0), 708, 34, 'formula', {
        a: tFulc,
        glow: 10,
      });
      safeText(g, 'Center of Gravity', ax.px(3.0), 768, 23, 'anchor', {
        color: P.gold,
        a: tFulc * 0.9,
        weight: 700,
      });
    }

    // Right Formula Stage (centered at x = 1505, wide 110px gutter from plot x1 = 1060)
    // Slot 1: Expectation Integral (y = 175)
    if (tEx > 0.01) {
      safeText(g, 'Expected Value', 1505, 112, 25, 'anchor', {
        color: P.gold,
        a: tEx,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]} = \\int_{-\\infty}^{\\infty} x\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`, 1505, 184, 38, 'formula', {
        a: clamp(tEx * 1.4),
        write: tEx,
        glow: 10,
      });
    }

    // Slot 2: Expected Value Rule (y = 408)
    if (tRule > 0.01) {
      safeText(g, 'Expected Value Rule', 1505, 332, 25, 'anchor', {
        color: P.cyan,
        a: tRule,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{g(X)}] = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{g(x)}\\,f_X(x)\\,dx`,
        1505,
        408,
        33,
        'formula',
        {a: clamp(tRule * 1.4), write: tRule, glow: 8},
      );
    }

    // Slot 3: Variance -> Shortcut Formula via clean phaseSwap (y = 635)
    const [vDefOut, vShortIn] = phaseSwap(tShort);
    if (tVar > 0.01) {
      safeText(g, 'Variance', 1505, 558, 25, 'anchor', {
        color: P.green,
        a: tVar,
        weight: 700,
      });
    }
    if (tVar > 0.01 && vDefOut > 0.01) {
      g.tex(`\\operatorname{var}(X) = \\mathbb{E}\\!\\left[(X - \\mathbb{E}[X])^2\\right]`, 1505, 636, 33, 'formula', {
        color: P.green,
        a: clamp(tVar * 1.4) * vDefOut,
        write: tVar,
        glow: 8,
      });
    }
    if (vShortIn > 0.01) {
      g.tex(`\\operatorname{var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2`, 1505, 636, 35, 'formula', {
        color: P.gold,
        a: vShortIn,
        glow: 10,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s06: The Continuous Uniform Distribution
  // -------------------------------------------------------------------------
  s06_uniform_continuous: (g, b) => {
    const intro = b.intro(0.5);
    const tEqD = on(b, 'equalDelta', 54);
    const tHeight = on(b, 'height', 50);
    const tMid = on(b, 'midpoint', 54);
    const tVar = on(b, 'variance', 52);
    const tVarRes = on(b, 'varResult', 56);
    const tUnit = on(b, 'unitCase', 54);

    // Left Hero: Clean Uniform[a, b] Plateau on [1.0, 4.6]
    const ax = createAxes2D({
      x0: 195,
      x1: 1065,
      y0: 615,
      y1: 205,
      xRange: [0, 5.8],
      yRange: [0, 0.50],
    });
    drawAxes2D(g, ax, {
      a: intro,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0.08,
    });

    const aVal = 1.0;
    const bVal = 4.6;
    const midVal = (aVal + bVal) * 0.5;
    const hVal = 1 / (bVal - aVal); // 0.2778

    // Plateau polygon + crisp top horizontal line + zero wings
    drawShadedStrip(g, ax, aVal, bVal, hVal, P.cyan, {
      fillAlpha: 0.22,
      a: intro,
      lineColor: P.cyan,
      st: 3.4,
      glow: 10,
    });
    g.line([ax.x0, ax.y0, ax.px(aVal), ax.y0], P.cyan, 3.0, intro * 0.85);
    g.line([ax.px(bVal), ax.y0, ax.x1, ax.y0], P.cyan, 3.0, intro * 0.85);

    // Endpoint ticks & crisp a, b labels
    for (const [xv, lbl] of [
      [aVal, 'a'],
      [bVal, 'b'],
    ] as const) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 6, sx, ax.y0 + 8], P.white, 2.2, intro);
      g.tex(lbl, sx, ax.y0 + 38, 30, 'formula', {color: P.white, a: intro});
    }

    // Height dashed guide & 1/(b - a) tick on y-axis
    if (tHeight > 0.01) {
      const syH = ax.py(hVal);
      g.line([ax.x0, syH, ax.px(aVal), syH], P.cyan, 2.0, tHeight * 0.85, false, false, true, 4);
      drawGlowDot(g, ax.x0, syH, 5.0, P.cyan, {a: tHeight, glow: 8});
      g.tex(`\\frac{1}{b - a}`, ax.x0 - 54, syH, 30, 'formula', {
        color: P.cyan,
        a: tHeight,
        glow: 6,
      });
    }

    // Two Sliding Equal-Width Delta-Intervals carrying identical glowing area
    if (tEqD > 0.01) {
      const slideU = ease(clamp((b.frame - 960) / 560));
      const dW = 0.62;
      const x1L = mix(1.22, 1.88, slideU);
      const x2L = mix(3.75, 2.98, slideU);

      drawShadedStrip(g, ax, x1L, x1L + dW, hVal, P.gold, {
        fillAlpha: 0.42,
        a: tEqD,
        lineColor: P.gold,
        st: 2.6,
        glow: 10,
      });
      drawShadedStrip(g, ax, x2L, x2L + dW, hVal, P.green, {
        fillAlpha: 0.42,
        a: tEqD,
        lineColor: P.green,
        st: 2.6,
        glow: 10,
      });

      const syTop = ax.py(hVal);
      drawBrace(g, ax.px(x1L), ax.px(x1L + dW), syTop - 14, {
        dir: 'up',
        depth: 16,
        color: P.gold,
        st: 2.2,
        a: tEqD,
        glow: 6,
      });
      drawBrace(g, ax.px(x2L), ax.px(x2L + dW), syTop - 14, {
        dir: 'up',
        depth: 16,
        color: P.green,
        st: 2.2,
        a: tEqD,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, ax.px(x1L + dW * 0.5), syTop - 56, 28, 'formula', {a: tEqD});
      g.tex(`\\textcolor{${P.green}}{\\delta}`, ax.px(x2L + dW * 0.5), syTop - 56, 28, 'formula', {a: tEqD});
      safeText(g, 'Identical Width → Identical Area', ax.px(midVal), syTop - 118, 24, 'anchor', {
        color: P.white,
        a: tEqD * 0.92,
      });
    }

    // Center-of-Gravity Midpoint Fulcrum at (a + b) / 2
    if (tMid > 0.01) {
      const mx = ax.px(midVal);
      g.line([mx, ax.y0, mx, ax.py(hVal)], P.gold, 2.4, tMid * 0.9, false, false, true, 8);
      drawFulcrumTriangle(g, mx, ax.y0 + 2, 62, 60, P.gold, {a: tMid, glow: 10});
      g.tex(`\\frac{a + b}{2}`, mx, ax.y0 + 114, 32, 'formula', {
        color: P.gold,
        a: tMid,
        glow: 8,
      });
    }

    // Right Derivation Panel (x = 1495, spotless gutter from ax.x1 = 1065)
    safeText(g, 'Uniform(a, b)', 1495, 108, 28, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    if (tHeight > 0.01) {
      g.tex(`f_X(x) = \\frac{1}{b - a}, \\quad x \\in [a, b]`, 1495, 195, 34, 'formula', {
        a: clamp(tHeight * 1.4),
        write: tHeight,
        glow: 6,
      });
    }

    if (tMid > 0.01) {
      g.tex(`\\mathbb{E}[X] = \\frac{a + b}{2}`, 1495, 340, 38, 'formula', {
        color: P.gold,
        a: clamp(tMid * 1.4),
        write: tMid,
        glow: 8,
      });
    }

    // Bottom-Right Variance Derivation via phaseSwap (y = 525..705)
    const [vDerOut, vResIn] = phaseSwap(tVarRes);
    if (tVar > 0.01 && vDerOut > 0.01) {
      const va = tVar * vDerOut;
      g.tex(`\\mathbb{E}[X^2] = \\int_{a}^{b} \\frac{x^2}{b - a}\\,dx = \\frac{a^2 + ab + b^2}{3}`, 1495, 510, 27, 'formula', {
        color: P.lightCyan,
        a: va,
        glow: 6,
      });
      g.tex(`\\operatorname{var}(X) = \\mathbb{E}[X^2] - \\left(\\frac{a + b}{2}\\right)^2`, 1495, 622, 31, 'formula', {
        color: P.gloss,
        a: va,
      });
    }

    if (vResIn > 0.01) {
      g.tex(`\\operatorname{var}(X) = \\frac{(b - a)^2}{12}`, 1495, 530, 44, 'formula', {
        color: P.green,
        a: vResIn,
        glow: 10,
      });
    }

    if (tUnit > 0.01) {
      g.tex(
        `[0, 1]:\\; \\mathbb{E}[X] = \\frac{1}{2},\\; \\operatorname{var}(X) = \\frac{1}{12}`,
        1495,
        690,
        32,
        'formula',
        {color: P.gold, a: clamp(tUnit * 1.4), write: tUnit, glow: 8},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s07: The Exponential Distribution & Waiting Times
  // -------------------------------------------------------------------------
  s07_exponential_waiting: (g, b) => {
    const intro = b.intro(0.5);
    const tDecay = on(b, 'decay', 60);
    const tTail = on(b, 'tail', 58);
    const tMom = on(b, 'moments', 56);
    const tVar = on(b, 'variance', 52);
    const tArr = on(b, 'arrivals', 60);

    // Main Plot: Exponential(lambda) Decay Family (lambda = 0.5, 1.0, 2.0)
    const ax = createAxes2D({
      x0: 150,
      x1: 1110,
      y0: 560,
      y1: 135,
      xRange: [0, 5.2],
      yRange: [0, 2.2],
    });
    drawAxes2D(g, ax, {
      a: intro,
      xTicks: [0, 1, 2, 3, 4, 5],
      yTicks: [0.5, 1.0, 1.5, 2.0],
      gridAlpha: 0.11,
    });

    const expFn = (lam: number) => (x: number) => lam * Math.exp(-lam * x);

    // Glowing Shaded Survival Tail P(X > x) = e^{-lambda x} for hero lambda = 1.0
    const xThresh = 1.5;
    if (tTail > 0.01) {
      drawShadedArea(g, ax, expFn(1.0), xThresh, mix(xThresh + 0.04, 5.2, ease(tTail)), P.green, {
        fillAlpha: 0.30,
        a: tTail,
        lineColor: P.green,
        st: 2.8,
        glow: 10,
      });
      const sxT = ax.px(xThresh);
      const syT = ax.py(expFn(1.0)(xThresh));
      g.line([sxT, ax.y0, sxT, syT], P.green, 2.4, tTail, false, false, true, 8);
      drawGlowDot(g, sxT, syT, 6.0, P.green, {a: tTail, glow: 12});

      // Callout arc & crisp tail formula floating cleanly in open upper-right quadrant of plot
      drawCalloutArc(g, [ax.px(3.25), ax.py(1.18)], [ax.px(2.45), ax.py(0.14)], {
        bend: -0.22,
        color: P.green,
        st: 2.4,
        a: tTail * 0.94,
        t: tTail,
        arrow: true,
        glow: 8,
      });
      g.tex(`e^{-\\lambda x}`, ax.px(3.5), ax.py(1.32), 34, 'formula', {
        color: P.green,
        a: tTail,
        glow: 8,
      });
    }

    // Hero curve lambda = 1.0 (Cyan)
    drawCurve2D(g, ax, expFn(1.0), {
      color: P.cyan,
      st: 4.0,
      a: intro,
      t: clamp(intro * 0.2 + tDecay * 0.8),
      glow: 12,
      steps: 100,
    });
    drawGlowDot(g, ax.px(0), ax.py(1.0), 6.0, P.cyan, {a: intro * clamp(tDecay + 0.2), glow: 10});
    g.tex(`\\lambda = 1`, ax.px(1.22), ax.py(0.82), 26, 'formula', {
      color: P.cyan,
      a: clamp(intro * 0.3 + tDecay * 0.7),
    });

    // Comparison curves lambda = 2.0 (Gold, double rate -> half wait) & lambda = 0.5 (Purple)
    if (tMom > 0.01) {
      drawCurve2D(g, ax, expFn(2.0), {
        color: P.gold,
        st: 3.2,
        a: tMom * 0.94,
        t: tMom,
        glow: 10,
        steps: 100,
      });
      drawGlowDot(g, ax.px(0), ax.py(2.0), 5.5, P.gold, {a: tMom, glow: 10});
      g.tex(`\\lambda = 2`, ax.px(0.68), ax.py(1.78), 26, 'formula', {
        color: P.gold,
        a: tMom,
      });

      drawCurve2D(g, ax, expFn(0.5), {
        color: P.purple,
        st: 3.0,
        a: tMom * 0.88,
        t: tMom,
        glow: 6,
        steps: 100,
      });
      drawGlowDot(g, ax.px(0), ax.py(0.5), 5.0, P.purple, {a: tMom, glow: 8});
      g.tex(`\\lambda = 0.5`, ax.px(3.55), ax.py(0.46), 26, 'formula', {
        color: P.purple,
        a: tMom,
      });
    }

    // Animated Arrival Timeline Below Plot (y = 735, huge 148px clearance below x-ticks at 587)
    if (tArr > 0.01) {
      const railY = 738;
      safeText(g, 'Memoryless Waiting Times', 150, 684, 23, 'anchor', {
        color: P.gold,
        a: tArr,
        align: 'left',
        weight: 700,
      });
      g.line([150, railY, 1110, railY], P.gloss, 2.4, tArr * 0.85, true, false);

      // Smooth time scanner gliding left -> right across arrivals
      const scanU = ease(clamp((b.frame - 2680) / 460));
      const scanX = mix(150, 1085, scanU);
      g.line([150, railY, scanX, railY], P.gold, 3.6, tArr * 0.9, false, false, false, 8);

      const arrivals = [0.55, 1.38, 2.72, 3.18, 4.25, 4.82];
      arrivals.forEach((tv) => {
        const sx = ax.px(tv);
        const lit = ease(clamp((scanX - sx + 30) / 45));
        drawRing(g, sx, railY, 11, P.gold, {st: 2.0, a: tArr * lit * 0.8, glow: 8});
        drawGlowDot(g, sx, railY, 6.2, P.gold, {a: tArr * (0.25 + 0.75 * lit), glow: 12});
      });

      // Curly braces marking two inter-arrival waiting gaps X_1 and X_2
      if (scanU > 0.35) {
        const bA = ease(clamp((scanU - 0.35) / 0.25)) * tArr;
        drawBrace(g, ax.px(0.55), ax.px(1.38), railY + 18, {
          dir: 'down',
          depth: 16,
          color: P.cyan,
          st: 2.0,
          a: bA,
          glow: 6,
        });
        g.tex(`X_1`, ax.px(0.965), railY + 62, 26, 'formula', {color: P.cyan, a: bA});

        drawBrace(g, ax.px(1.38), ax.px(2.72), railY + 18, {
          dir: 'down',
          depth: 16,
          color: P.gold,
          st: 2.0,
          a: bA,
          glow: 6,
        });
        g.tex(`X_2`, ax.px(2.05), railY + 62, 26, 'formula', {color: P.gold, a: bA});
      }
    }

    // Right Formula Stage (centered at x = 1510, wide 120px gutter from ax.x1 = 1110)
    safeText(g, 'Exponential(λ)', 1510, 118, 28, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    if (tDecay > 0.01) {
      g.tex(`f_X(x) = \\lambda e^{-\\lambda x}, \\quad x \\ge 0`, 1510, 235, 35, 'formula', {
        a: clamp(tDecay * 1.4),
        write: tDecay,
        glow: 8,
      });
    }

    if (tTail > 0.01) {
      g.tex(`P(X > x) = e^{-\\lambda x}`, 1510, 385, 36, 'formula', {
        color: P.green,
        a: clamp(tTail * 1.4),
        write: tTail,
        glow: 10,
      });
    }

    if (tMom > 0.01) {
      g.tex(`\\mathbb{E}[X] = \\frac{1}{\\lambda}`, 1510, 545, 42, 'formula', {
        color: P.gold,
        a: clamp(tMom * 1.4),
        write: tMom,
        glow: 10,
      });
    }

    if (tVar > 0.01) {
      g.tex(`\\operatorname{var}(X) = \\frac{1}{\\lambda^2}`, 1510, 705, 42, 'formula', {
        color: P.lightCyan,
        a: clamp(tVar * 1.4),
        write: tVar,
        glow: 8,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s08: Continuous Memorylessness & Tail Rescaling (Visual Proof!)
  // -------------------------------------------------------------------------
  s08_exponential_memoryless: (g, b) => {
    const intro = b.intro(0.5);
    const tSurv = on(b, 'survivedS', 54);
    const tCond = on(b, 'condAsk', 54);
    const tCancel = on(b, 'cancel', 54);
    const tFact = on(b, 'cancelDone', 54);
    const tClimax = on(b, 'climax', 54);
    const tSlice = on(b, 'sliceRescale', 72);
    const tLift = on(b, 'tailLift', 140);
    const tSnap = on(b, 'tailSnap', 150);

    // Main Plot: Exponential(lambda = 0.85) for crisp vertical visual rescaling!
    const lam = 0.85;
    const sVal = 1.4;
    const tVal = 1.4;
    const stVal = sVal + tVal; // 2.8
    const rescaleFactor = Math.exp(lam * sVal); // ~3.287
    const expPdf = (x: number) => lam * Math.exp(-lam * x);

    const ax = createAxes2D({
      x0: 145,
      x1: 1105,
      y0: 650,
      y1: 165,
      xRange: [0, 5.2],
      yRange: [0, 1.08],
    });
    drawAxes2D(g, ax, {
      a: intro,
      xTicks: [],
      yTicks: [0.25, 0.5, 0.75, 1.0],
      gridAlpha: 0.1,
    });

    // Ghost reference outline of the original curve f_X(x) preserved throughout rescaling so snap-back is unmistakable!
    drawCurve2D(g, ax, expPdf, {
      color: P.cyan,
      st: 2.2,
      a: intro * mix(0.95, 0.38, tSurv),
      dashed: tSlice > 0.25,
      glow: tSlice > 0.25 ? 4 : 10,
      steps: 100,
    });

    // Left Portion [0, s]: dims when conditioned on X > s, then slices cleanly away at sliceRescale!
    const leftAlive = intro * (1 - tSlice);
    if (leftAlive > 0.01) {
      drawShadedArea(g, ax, expPdf, 0, sVal, P.cyan, {
        fillAlpha: mix(0.26, 0.09, tSurv),
        a: leftAlive,
        lineColor: P.cyan,
        st: mix(3.6, 2.0, tSurv),
        glow: mix(10, 2, tSurv),
      });
    }

    // Surviving Tail [s, 5.2] — Smoothly Scales Vertically by e^{lambda s} & Shifts Left by s!
    const liftU = ease(tLift);
    const snapU = ease(tSnap);
    const scaleY = mix(1, rescaleFactor, liftU);
    const shiftX = mix(0, sVal, snapU);

    // Draw transformed surviving tail polygon + glowing top curve
    const tailSteps = 84;
    const tailEndU = 5.2 - sVal + shiftX; // stays neatly inside [0, 5.2]
    const tailPoly: Point[] = [[ax.px(sVal - shiftX), ax.y0]];
    const tailCurve: Point[] = [];
    for (let i = 0; i <= tailSteps; i++) {
      const u = (i / tailSteps) * tailEndU; // u >= 0 elapsed after s
      const xPlot = sVal - shiftX + u;
      if (xPlot > 5.2) break;
      const yPlot = expPdf(sVal + u) * scaleY;
      const pt: Point = [ax.px(xPlot), Math.max(ax.y1 - 4, ax.py(yPlot))];
      tailPoly.push(pt);
      tailCurve.push(pt);
    }
    if (tailPoly.length >= 2) {
      const lastX = tailPoly[tailPoly.length - 1][0];
      tailPoly.push([lastX, ax.y0]);
      const [colCyan, colGreen] = crossfade(tSurv);
      if (colCyan > 0.01) {
        g.poly(tailPoly, {fill: P.cyan, fillAlpha: 0.26, a: intro * colCyan, st: 0, main: true});
      }
      if (colGreen > 0.01) {
        g.poly(tailPoly, {fill: P.green, fillAlpha: 0.30, a: intro * colGreen, st: 0, main: true});
        g.path(tailCurve, P.green, 4.0, intro * colGreen, true, false, 12);
      }
    }

    // Joint sub-tail [s + t, 5.2] highlighted in luminous gold before the slice-and-lift animation
    const subTailVis = tCond * (1 - tSlice);
    if (subTailVis > 0.01) {
      drawShadedArea(g, ax, expPdf, stVal, 5.2, P.gold, {
        fillAlpha: 0.40,
        a: subTailVis,
        lineColor: P.gold,
        st: 3.4,
        glow: 12,
      });
    }

    // Vertical Slicing Blade at x = s & Marker at x = s + t (fades cleanly to 0 as tail lifts)
    const sliceMarkerA = tSurv * (1 - tLift);
    if (sliceMarkerA > 0.01) {
      const sxS = ax.px(sVal);
      g.line([sxS, ax.y0, sxS, ax.py(expPdf(sVal)) - 22], P.coral, 2.8, sliceMarkerA, false, false, true, 8);
      drawGlowDot(g, sxS, ax.py(expPdf(sVal)), 6.0, P.coral, {a: sliceMarkerA, glow: 12});
      g.tex(`\\textcolor{${P.coral}}{s}`, sxS, ax.y0 + 36, 30, 'formula', {a: sliceMarkerA});
    }

    if (subTailVis > 0.01) {
      const sxST = ax.px(stVal);
      g.line([sxST, ax.y0, sxST, ax.py(expPdf(stVal)) - 14], P.gold, 2.4, subTailVis, false, false, true, 8);
      drawGlowDot(g, sxST, ax.py(expPdf(stVal)), 6.0, P.gold, {a: subTailVis, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{s + t}`, sxST, ax.y0 + 36, 28, 'formula', {a: subTailVis});

      // Curly braces showing elapsed s and additional wait t (cleanly below s / s+t labels at y=714)
      drawBrace(g, ax.px(0), ax.px(sVal), ax.y0 + 62, {
        dir: 'down',
        depth: 16,
        color: P.coral,
        st: 2.0,
        a: subTailVis,
        glow: 4,
      });
      drawBrace(g, ax.px(sVal), ax.px(stVal), ax.y0 + 62, {
        dir: 'down',
        depth: 16,
        color: P.gold,
        st: 2.0,
        a: subTailVis,
        glow: 6,
      });
      safeText(g, 'Elapsed s', ax.px(sVal * 0.5), ax.y0 + 108, 21, 'anchor', {
        color: P.coral,
        a: subTailVis,
      });
      safeText(g, 'Extra Wait t', ax.px(sVal + tVal * 0.5), ax.y0 + 108, 21, 'anchor', {
        color: P.gold,
        a: subTailVis,
      });
    }

    // Celebratory Snap-Back Confirmation once rescaled tail locks pixel-for-pixel onto f_X(t)
    const snapDone = ease(clamp((tSnap - 0.65) / 0.35));
    if (snapDone > 0.01) {
      drawGlowDot(g, ax.px(0), ax.py(lam), 8.5, P.gold, {a: snapDone, glow: 16});
      drawRing(g, ax.px(0), ax.py(lam), 16, P.gold, {st: 2.6, a: snapDone, glow: 12});
      safeText(g, 'Rescaled Tail Snaps Onto Identical Curve', ax.px(2.55), ax.y0 + 96, 24, 'anchor', {
        color: P.green,
        a: snapDone,
        weight: 700,
      });
      // Vertical lift indicator arrow during active lift
    }
    if (tLift > 0.05 && snapDone < 0.95) {
      const liftLabelA = Math.min(1, tLift * 2) * (1 - snapDone);
      const curXLeft = ax.px(sVal - shiftX);
      const curYTop = ax.py(expPdf(sVal) * scaleY);
      drawCalloutArc(g, [curXLeft + 105, curYTop - 28], [curXLeft + 8, curYTop + 6], {
        bend: -0.2,
        color: P.green,
        st: 2.2,
        a: liftLabelA * 0.9,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\times\\,e^{\\lambda s}`, curXLeft + 165, curYTop - 36, 30, 'formula', {
        color: P.green,
        a: liftLabelA,
        glow: 8,
      });
    }

    // Right Algebraic Derivation Stage (centered at x = 1525, wide 125px gutter from ax.x1 = 1105)
    safeText(g, 'Memoryless Property', 1525, 112, 28, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Step 1: Conditional tail probability statement (y = 228)
    if (tCond > 0.01) {
      g.tex(`P(X > s + t \\mid X > s)`, 1525, 228, 36, 'formula', {
        a: clamp(tCond * 1.4),
        write: tCond,
        glow: 8,
      });
    }

    // Step 2: 3-stage mutually exclusive phaseSwap at y = 395: Ratio -> Factor Cancel -> e^{-lambda t}
    const [r1Out, r2In] = phaseSwap(tFact);
    const [r2Out, r3In] = phaseSwap(tClimax);

    const aRatio = tCancel * r1Out;
    const aFact = r2In * r2Out;
    const aFinal = r3In;

    if (aRatio > 0.01) {
      g.tex(`= \\frac{P(X > s + t)}{P(X > s)} = \\frac{e^{-\\lambda(s + t)}}{e^{-\\lambda s}}`, 1525, 395, 34, 'formula', {
        color: P.cyan,
        a: aRatio,
        glow: 8,
      });
    }
    if (aFact > 0.01) {
      g.tex(
        `= \\frac{\\textcolor{${P.coral}}{e^{-\\lambda s}} \\cdot \\textcolor{${P.gold}}{e^{-\\lambda t}}}{\\textcolor{${P.coral}}{e^{-\\lambda s}}}`,
        1525,
        395,
        40,
        'formula',
        {a: aFact, glow: 10},
      );
    }
    if (aFinal > 0.01) {
      g.tex(`= \\textcolor{${P.gold}}{e^{-\\lambda t}} = P(X > t)`, 1525, 395, 42, 'formula', {
        a: aFinal,
        glow: 12,
      });
    }

    // Step 3: Geometric Tail Rescaling Identity (y = 585..650)
    if (tSlice > 0.01) {
      safeText(g, 'Geometric Tail Rescaling', 1525, 540, 25, 'anchor', {
        color: P.green,
        a: tSlice,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{e^{\\lambda s}} \\cdot \\lambda e^{-\\lambda(s + t)} = \\lambda e^{-\\lambda t}`,
        1525,
        625,
        34,
        'formula',
        {a: clamp(tSlice * 1.4), write: tSlice, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
