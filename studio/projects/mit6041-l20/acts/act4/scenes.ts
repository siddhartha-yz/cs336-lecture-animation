import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawBrace,
  drawCalloutArc,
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

// ---------------------------------------------------------------------------
// 1. Exact Analytical Distributions & Math Utilities
// ---------------------------------------------------------------------------

/** Standard normal PDF N(mu, sigma^2) with exact area = 1. */
function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Exact Binomial(n, p) PMF table computed iteratively without overflow. */
function buildBinomialPmf(n: number, p: number): number[] {
  const probs = new Array<number>(n + 1).fill(0);
  probs[0] = Math.pow(1 - p, n);
  const ratio = p / (1 - p);
  for (let k = 0; k < n; k++) {
    probs[k + 1] = probs[k] * ((n - k) / (k + 1)) * ratio;
  }
  return probs;
}

const BINOM_12_P4 = buildBinomialPmf(12, 0.4);
const BINOM_40_P4 = buildBinomialPmf(40, 0.4);

// ---------------------------------------------------------------------------
// 2. Pure-Geometry Drawing Primitives (ZERO g.rect() Anywhere!)
// ---------------------------------------------------------------------------

/** Clean 2D axes with generous arrowhead tip clearance (>= +26px) and zero dashed arrows. */
function drawCleanAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    xTicks = [] as readonly number[],
    yTicks = [] as readonly number[],
    xFmt = (v: number) => String(v),
    yFmt = (v: number) => String(v),
    showY = true,
    xTipExtra = 28,
    yTipExtra = 22,
    axisColor = P.gloss as string,
    tickSize = 20,
    tickOffsetY = 26,
  } = {},
): void {
  if (a <= 0.008) return;
  g.line([ax.x0, ax.y0, ax.x1 + xTipExtra, ax.y0], axisColor, 2.3, a, true, true);
  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], axisColor, 1.8, a * 0.86, false, false);
    g.text(xFmt(xt), sx, ax.y0 + tickOffsetY, tickSize, 'number', {color: P.gloss, a: a * 0.92});
  }
  if (showY) {
    g.line([ax.x0, ax.y0, ax.x0, ax.y1 - yTipExtra], axisColor, 2.3, a, true, true);
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], axisColor, 1.8, a * 0.86, false, false);
      g.text(yFmt(yt), ax.x0 - 16, sy, tickSize, 'number', {color: P.gloss, a: a * 0.92, align: 'right'});
    }
  }
}

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D. */
function drawShadedArea(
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
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(fn(xv))));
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

/** Sleek proportional horizontal bar drawn via polygon + luminous edge accents (ZERO g.rect()). */
function drawPolyBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.42,
    a = 1,
    glow = 10,
  }: {fill2?: string; fillAlpha?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || x1 - x0 < 2) return;
  const yT = yCenter - height * 0.5;
  const yB = yCenter + height * 0.5;
  g.poly(
    [
      [x0, yT],
      [x1, yT],
      [x1, yB],
      [x0, yB],
    ],
    {fill: color, fill2, fillAlpha, a, st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.2, a * 0.94, false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.3, a * 0.52, false, false, false, glow * 0.3);
  g.line([x1, yT, x1, yB], color, 2.8, a * 0.98, false, true, false, glow);
}

/** Sleek filled polygon quad helper (ZERO g.rect()). */
function drawQuadFill(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.25,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || w <= 1 || h <= 1) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill: color, fill2, fillAlpha, line, st, a, glow, main},
  );
}

/** Precision 3B1B caliper measuring horizontal span [xLeft, xRight] at height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 11,
    a = 1,
    t = 1,
    st = 2.4,
    glow = 8,
  }: {jawH?: number; a?: number; t?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xm = (xLeft + xRight) * 0.5;
  const curL = mix(xm, xLeft, u);
  const curR = mix(xm, xRight, u);
  if (curR - curL < 4) return;
  g.line([curL, y, curR, y], color, st, a, false, true, false, glow);
  g.line([curL, y - jawH, curL, y + jawH], color, st, a, false, true, false, glow);
  g.line([curR, y - jawH, curR, y + jawH], color, st, a, false, true, false, glow);
}

/** Crisp vector checkmark inside a glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.0, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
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

/** Smooth circular arc path between angles [a0, a1] (radians, standard screen coords). */
function drawArcSegment(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 4.0, a = 1, glow = 8, steps = 48, main = true}: {st?: number; a?: number; glow?: number; steps?: number; main?: boolean} = {},
): void {
  if (a <= 0.008 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const th = mix(a0, a1, i / steps);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Filled annular wedge sector between inner radius r0 and outer radius r1 across [a0, a1]. */
function drawArcWedge(
  g: Stage,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number,
  color: string,
  {fillAlpha = 0.28, a = 1, steps = 28}: {fillAlpha?: number; a?: number; steps?: number} = {},
): void {
  if (a <= 0.008 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const th = mix(a0, a1, i / steps);
    pts.push([cx + Math.cos(th) * r1, cy + Math.sin(th) * r1]);
  }
  for (let i = steps; i >= 0; i--) {
    const th = mix(a0, a1, i / steps);
    pts.push([cx + Math.cos(th) * r0, cy + Math.sin(th) * r0]);
  }
  g.poly(pts, {fill: color, fillAlpha, a, st: 0, main: false});
}

/** Draw exact Binomial(n, p) histogram bars in standardized z coordinates (ZERO g.rect()). */
function drawStdBinomBars(
  g: Stage,
  ax: Axes2D,
  n: number,
  p: number,
  probs: readonly number[],
  color: string,
  {
    fill2,
    fillAlpha = 0.34,
    st = 1.8,
    a = 1,
    glow = 6,
    highlightK = -1,
    highlightT = 0,
    highlightColor = P.gold as string,
  }: {
    fill2?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    highlightK?: number;
    highlightT?: number;
    highlightColor?: string;
  } = {},
): void {
  if (a <= 0.008) return;
  const mu = n * p;
  const sigma = Math.sqrt(n * p * (1 - p));
  const halfDz = 0.5 / sigma;
  const [zMin, zMax] = ax.xRange;
  const yBase = ax.py(ax.yRange[0]);

  for (let k = 0; k <= n; k++) {
    const pk = probs[k];
    if (pk <= 1e-5) continue;
    const zk = (k - mu) / sigma;
    const zL = Math.max(zMin, zk - halfDz);
    const zR = Math.min(zMax, zk + halfDz);
    if (zR <= zL) continue;
    const h = pk * sigma;
    const xL = ax.px(zL) + 0.7;
    const xR = ax.px(zR) - 0.7;
    const yT = Math.max(ax.y1 + 2, ax.py(h));
    if (xR - xL < 1 || yBase - yT < 1) continue;

    const isHi = k === highlightK && highlightT > 0.008;
    const [baseA, hiA] = isHi ? crossfade(highlightT) : [1, 0];

    if (baseA > 0.008) {
      g.poly(
        [
          [xL, yBase],
          [xL, yT],
          [xR, yT],
          [xR, yBase],
        ],
        {fill: color, fill2, fillAlpha, a: a * baseA, st: 0, main: false},
      );
      if (st > 0) {
        g.path(
          [
            [xL, yBase],
            [xL, yT],
            [xR, yT],
            [xR, yBase],
          ],
          color,
          st,
          a * baseA * 0.85,
          false,
          false,
          glow,
        );
      }
    }

    if (hiA > 0.008) {
      g.poly(
        [
          [xL, yBase],
          [xL, yT],
          [xR, yT],
          [xR, yBase],
        ],
        {fill: highlightColor, fill2: P.green, fillAlpha: 0.52, a: a * hiA, st: 0, main: true},
      );
      g.path(
        [
          [xL, yBase],
          [xL, yT],
          [xR, yT],
          [xR, yBase],
        ],
        highlightColor,
        2.6,
        a * hiA,
        true,
        false,
        12,
      );
    }
  }
}

/** Smooth hand-inked curve across an archival cotton-paper miniature. */
function drawInkCurve(
  g: Stage,
  pts: Point[],
  color: string,
  {st = 2.2, a = 1, t = 1, dashed = false}: {st?: number; a?: number; t?: number; dashed?: boolean} = {},
): void {
  const u = clamp(t);
  if (a <= 0.008 || u <= 0.01 || pts.length < 2) return;
  const endIdx = Math.max(1, Math.min(pts.length - 1, Math.floor((pts.length - 1) * u)));
  const sub = pts.slice(0, endIdx + 1);
  if (sub.length >= 2) {
    g.path(sub, color, st, a, false, dashed, 0);
  }
}

/** Smooth watercolor-tinted area under a curve on archival cotton paper (strictly PAPER_INK.*). */
function drawPaperBellArea(
  g: Stage,
  ax: Axes2D,
  xFrom: number,
  xTo: number,
  color: string,
  {fillAlpha = 0.24, a = 1, steps = 40}: {fillAlpha?: number; a?: number; steps?: number} = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    pts.push([ax.px(xv), Math.max(ax.y1, Math.min(yBase, ax.py(normalPdf(xv, 0, 1))))]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, st: 0, main: false});
}

// ---------------------------------------------------------------------------
// 3. Act 4 Scenes (s25..s32) — Forward & Backward Polling, CLT Modes, Plate #2
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s25: Forward Polling Check at n = 10,000 -> 4.56%
  // frames=3890, speechFrames=3851, all animations settle <= 3818 (72f calm hold!)
  // =========================================================================
  s25_polling_forward_10000: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ZERO spoilers, ALL finish <= 3818!)
    const tTry10k = onAt(b, 283, 66); // SEG 01: "n[283] equals[300] ten[314] thousand[335]"
    const tFiveX = onAt(b, 472, 66); // SEG 02: "five[472] times[487] smaller[504]"
    const tCheb50k = onAt(b, 544, 66); // SEG 02: "Chebyshev's[544] fifty[576] thousand[595]"
    const tSwapCutoff = onAt(b, 886, 56); // SEG 03: "zero[886] point[908] zero[935] two[957] square[973] root[1003] of[1015] n[1022]"
    const tCutoffW = onAt(b, 916, 78);
    const tSwapSqrt = onAt(b, 1118, 56); // SEG 04: "ten[1118] thousand[1132] is[1156] one[1166] hundred[1177]"
    const tSqrtW = onAt(b, 1156, 66);
    const tSwapTwo = onAt(b, 1345, 56); // SEG 04: "equals[1345] a[1373] crisp[1393] two[1399]"
    const tTwoW = onAt(b, 1378, 66);
    const tMarkers2 = onAt(b, 1399, 66); // drop symmetric -2 and +2 golden lasers on bell
    const tSwapTail = onAt(b, 1674, 56); // SEG 05: "P[1674] of[1715] absolute[1727] Z[1748] ... two[1824]"
    const tTailW = onAt(b, 1715, 78);
    const tSwapRightPanel = onAt(b, 1969, 60); // SEG 06: "table[1969] step[1987]" -> swap 5x bar to Normal Table
    const tSwapSym = onAt(b, 2372, 56); // SEG 07: "equals[2372] twice[2400] right[2425] tail[2448] P(Z >= 2)"
    const tSymW = onAt(b, 2400, 78);
    const tSwapCdf = onAt(b, 2858, 56); // SEG 08: "rewrite P(Z >= 2) as one[2888] minus[2912] Phi[2941] of[2975] two[2980]"
    const tCdfW = onAt(b, 2888, 78);
    const tScanTable = onAt(b, 3066, 96); // SEG 09: "z[3066] equals[3082] two[3097] in standard normal table[3158]"
    const tPhi2Val = onAt(b, 3218, 72); // SEG 09: "Phi[3218] of two equals 0.9772"
    const tDoubleStep = onAt(b, 3443, 66); // SEG 10: "one[3443] minus[3461] zero[3481] point nine seven seven two"
    const tRes0456 = onAt(b, 3598, 66); // SEG 10: "zero[3598] point zero four five six[3690]"
    const tRes456Pct = onAt(b, 3758, 60); // SEG 10: "four[3758] point five six percent[3818]" (settles 3818 <= 3824!)

    // Strictly disjoint phaseSwap chain for hero equation slot (x = 680, y = 148)
    const [eq1Out, eq2In] = phaseSwap(tSwapCutoff);
    const [eq2Out, eq3In] = phaseSwap(tSwapSqrt);
    const [eq3Out, eq4In] = phaseSwap(tSwapTwo);
    const [eq4Out, eq5In] = phaseSwap(tSwapTail);
    const [eq5Out, eq6In] = phaseSwap(tSwapSym);
    const [eq6Out, eq7In] = phaseSwap(tSwapCdf);

    const [rightBarOut, rightTableIn] = phaseSwap(tSwapRightPanel);

    // ---- Top Minimalist Header ----
    safeText(g, 'Forward Polling Check', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- HERO EQUATION SLOT ABOVE BELL (cx = 680, y = 148, ZERO overlaps!) ----
    if (tTry10k > 0.005 && eq1Out > 0.008) {
      g.tex(`\\text{Test Drive:}\\quad \\textcolor{${P.cyan}}{n = 10{,}000}`, 680, 148, 38, 'formula', {
        color: P.white,
        a: clamp(tTry10k * 1.4) * eq1Out,
        write: tTry10k,
        glow: 12,
      });
    }
    if (eq2In > 0.008 && eq2Out > 0.008 && tCutoffW > 0.005) {
      g.tex(
        `\\text{Cutoff:}\\quad \\textcolor{${P.gold}}{0.02\\sqrt{n}} = 0.02\\sqrt{\\textcolor{${P.cyan}}{10{,}000}}`,
        680,
        148,
        36,
        'formula',
        {color: P.white, a: clamp(tCutoffW * 1.4) * eq2In * eq2Out, write: tCutoffW, glow: 12},
      );
    }
    if (eq3In > 0.008 && eq3Out > 0.008 && tSqrtW > 0.005) {
      g.tex(
        `\\sqrt{\\textcolor{${P.cyan}}{10{,}000}} = \\textcolor{${P.cyan}}{100}`,
        680,
        148,
        38,
        'formula',
        {color: P.white, a: clamp(tSqrtW * 1.4) * eq3In * eq3Out, write: tSqrtW, glow: 12},
      );
    }
    if (eq4In > 0.008 && eq4Out > 0.008 && tTwoW > 0.005) {
      g.tex(
        `0.02 \\times \\textcolor{${P.cyan}}{100} = \\textcolor{${P.gold}}{2}`,
        680,
        148,
        40,
        'formula',
        {color: P.white, a: clamp(tTwoW * 1.4) * eq4In * eq4Out, write: tTwoW, glow: 14},
      );
    }
    if (eq5In > 0.008 && eq5Out > 0.008 && tTailW > 0.005) {
      g.tex(
        `P\\bigl(\\textcolor{${P.coral}}{|Z| \\ge 2}\\bigr)`,
        680,
        148,
        42,
        'formula',
        {color: P.white, a: clamp(tTailW * 1.4) * eq5In * eq5Out, write: tTailW, glow: 14},
      );
    }
    if (eq6In > 0.008 && eq6Out > 0.008 && tSymW > 0.005) {
      g.tex(
        `P(|Z| \\ge 2) = \\textcolor{${P.coral}}{2\\,P(Z \\ge 2)}`,
        680,
        148,
        38,
        'formula',
        {color: P.white, a: clamp(tSymW * 1.4) * eq6In * eq6Out, write: tSymW, glow: 14},
      );
    }
    if (eq7In > 0.008 && tCdfW > 0.005) {
      g.tex(
        `P(|Z| \\ge 2) = \\textcolor{${P.coral}}{2\\bigl(1 - \\textcolor{${P.green}}{\\Phi(2)}\\bigr)}`,
        680,
        148,
        38,
        'formula',
        {color: P.white, a: clamp(tCdfW * 1.4) * eq7In, write: tCdfW, glow: 14},
      );
    }

    // ---- LEFT MAIN STAGE: EMERALD STANDARD NORMAL BELL N(0, 1) ----
    const ax = createAxes2D({
      x0: 120,
      x1: 1200,
      y0: 682,
      y1: 278,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.44],
    });
    drawCleanAxes(g, ax, {
      a: intro * 0.92,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      showY: false,
      xTipExtra: 30,
    });
    g.tex(`z`, ax.x1 + 48, ax.y0, 24, 'formula', {color: P.gloss, a: intro * 0.9});

    // Center symmetry mirror axis at 0 (dashed, arrow: false!)
    const symHi = Math.max(tSwapSym * 0.85, 0);
    g.line(
      [ax.px(0), ax.y0, ax.px(0), ax.y1 - 8],
      P.gloss,
      mix(1.4, 2.4, symHi),
      intro * mix(0.42, 0.85, symHi),
      false,
      false,
      true,
      mix(0, 8, symHi),
    );
    g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, 1120, 314, 29, 'formula', {
      a: intro * 0.92,
      glow: 10,
    });

    // Cumulative emerald shading (-inf, 2] when CDF rewrite hits (SEG 08)
    if (tCdfW > 0.008) {
      const aCum = ease(tCdfW);
      drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), -3.45, 2.0, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.24,
        a: aCum,
        steps: 80,
      });
      g.tex(`\\textcolor{${P.green}}{\\Phi(2)}`, ax.px(-0.62), ax.py(0.18), 32, 'formula', {
        a: aCum * 0.94,
        glow: 10,
      });
    }

    // Twin outer coral wings |Z| >= 2 illuminate on SEG 05!
    if (tTailW > 0.008) {
      const aWings = ease(tTailW);
      drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), -3.45, -2.0, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.52,
        a: aWings,
        steps: 36,
        glow: 12,
      });
      drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), 2.0, 3.45, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.52,
        a: aWings,
        steps: 36,
        glow: 12,
      });
    }

    // Crisp emerald bell curve on top
    drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
      xMin: -3.45,
      xMax: 3.45,
      color: P.green,
      st: 3.8,
      a: intro,
      glow: 12,
      steps: 100,
    });

    // Symmetric golden vertical markers at z = -2 and z = +2 (SEG 04)
    if (tMarkers2 > 0.008) {
      const uM = ease(tMarkers2);
      const sxL = ax.px(-2);
      const sxR = ax.px(2);
      const sy2 = ax.py(normalPdf(2, 0, 1));
      const yCur = mix(ax.y1 + 20, ax.y0, uM);
      g.line([sxL, yCur, sxL, Math.min(yCur, sy2)], P.gold, 3.0, uM, false, true, false, 10);
      g.line([sxR, yCur, sxR, Math.min(yCur, sy2)], P.gold, 3.0, uM, false, true, false, 10);
      g.line([sxL, ax.y0, sxL, sy2], P.gold, 3.0, uM, false, true, false, 10);
      g.line([sxR, ax.y0, sxR, sy2], P.gold, 3.0, uM, false, true, false, 10);
      drawGlowDot(g, sxL, sy2, 6.2, P.gold, {a: uM, glow: 14});
      drawGlowDot(g, sxR, sy2, 6.2, P.gold, {a: uM, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{-2}`, sxL, ax.y0 + 58, 25, 'formula', {a: uM, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{+2}`, sxR, ax.y0 + 58, 25, 'formula', {a: uM, glow: 8});
    }

    // Symmetry reflection arc + twin tail callouts (SEG 07 -> SEG 08)
    if (tSymW > 0.008) {
      const aSym = ease(tSymW);
      drawCalloutArc(g, [ax.px(-2.45), ax.py(0.11)], [ax.px(2.45), ax.py(0.11)], {
        bend: -0.2,
        color: P.gold,
        st: 2.2,
        a: aSym * (1 - ease(tCdfW)),
        t: tSymW,
        glow: 8,
      });

      const [rTailOut, cdfTailIn] = phaseSwap(tSwapCdf);
      if (rTailOut > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{P(Z \\ge 2)}`, ax.px(2.65), ax.py(0.18), 24, 'formula', {
          a: aSym * rTailOut,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.coral}}{P(Z \\le -2)}`, ax.px(-2.65), ax.py(0.18), 24, 'formula', {
          a: aSym * rTailOut,
          glow: 8,
        });
      }
      if (cdfTailIn > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(2)}`, ax.px(2.65), ax.py(0.18), 24, 'formula', {
          a: cdfTailIn,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(2)}`, ax.px(-2.65), ax.py(0.18), 24, 'formula', {
          a: cdfTailIn,
          glow: 10,
        });
      }
      drawCalloutArc(g, [ax.px(2.58), ax.py(0.14)], [ax.px(2.28), ax.py(0.025)], {
        bend: 0.14,
        color: P.coral,
        st: 2.0,
        a: aSym * 0.86,
        t: tSymW,
        glow: 6,
      });
      drawCalloutArc(g, [ax.px(-2.58), ax.py(0.14)], [ax.px(-2.28), ax.py(0.025)], {
        bend: -0.14,
        color: P.coral,
        st: 2.0,
        a: aSym * 0.86,
        t: tSymW,
        glow: 6,
      });
    }

    // ---- RIGHT PANEL HAIRLINE SPINE (x = 1286) ----
    if (tFiveX > 0.005 || rightTableIn > 0.005) {
      g.line([1286, 132, 1286, 822], P.axis, 1.4, Math.max(tFiveX, rightTableIn) * 0.52, false, false, true);
    }

    // ---- RIGHT PANEL PHASE 1: Chebyshev 50,000 vs Test Drive 10,000 (5x smaller!) ----
    if (tFiveX > 0.005 && rightBarOut > 0.008) {
      const aR1 = rightBarOut;
      const bx0 = 1344;
      const maxW = 460; // 50,000 = 460px, 10,000 = 92px (exact 1:1!)
      safeText(g, 'Sample Size Preview', 1584, 214, 24, 'anchor', {color: P.gloss, a: tFiveX * aR1, weight: 700});

      if (tCheb50k > 0.005) {
        safeText(g, 'Chebyshev', bx0, 294, 21, 'gloss', {color: P.coral, align: 'left', a: tCheb50k * aR1, weight: 700});
        drawPolyBar(g, bx0, bx0 + maxW * ease(tCheb50k), 336, 40, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.44,
          a: tCheb50k * aR1,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{50{,}000}`, bx0 + maxW, 294, 23, 'formula', {
          align: 'right',
          a: tCheb50k * aR1,
          glow: 8,
        });
      }

      safeText(g, 'CLT Test', bx0, 424, 21, 'gloss', {color: P.cyan, align: 'left', a: tFiveX * aR1, weight: 700});
      drawPolyBar(g, bx0, bx0 + (maxW * 0.2) * ease(tFiveX), 466, 40, P.cyan, {
        fill2: P.green,
        fillAlpha: 0.48,
        a: tFiveX * aR1,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.cyan}}{10{,}000}`, bx0 + maxW * 0.2 + 18, 466, 23, 'formula', {
        align: 'left',
        a: tFiveX * aR1,
        glow: 8,
      });

      if (tCheb50k > 0.008) {
        drawCaliper(g, bx0 + maxW * 0.2, bx0 + maxW, 546, P.gold, {a: tCheb50k * aR1, t: tCheb50k, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{5\\times \\text{ smaller}}`, bx0 + maxW * 0.6, 594, 26, 'formula', {
          a: tCheb50k * aR1,
          glow: 10,
        });
      }
    }

    // ---- RIGHT PANEL PHASE 2: Minimalist Standard Normal Table Grid & Final 4.56% Readout ----
    if (rightTableIn > 0.008) {
      const aT = rightTableIn;
      const tblLeft = 1326;
      const tblRight = 1838;
      const tblTop = 186;
      const colXs = [1376, 1514, 1648, 1780]; // z header, .00, .01, .02
      const rowYs = [226, 286, 344, 402, 460]; // hdr, 1.8, 1.9, 2.0, 2.1

      safeText(g, 'Standard Normal Table', 1582, 148, 24, 'anchor', {color: P.gold, a: aT, weight: 700});

      // Crisp minimalist hairlines (ZERO g.rect()!)
      g.line([tblLeft, tblTop, tblRight, tblTop], P.gloss, 2.0, aT * 0.82);
      g.line([tblLeft, 256, tblRight, 256], P.axis, 1.5, aT * 0.68);
      g.line([tblLeft, 492, tblRight, 492], P.gloss, 2.0, aT * 0.82);
      g.line([1434, tblTop, 1434, 492], P.axis, 1.4, aT * 0.62);

      // Column headers
      const colHdrs = ['z', '.00', '.01', '.02'];
      colHdrs.forEach((ch, ci) => {
        const isHit = ci === 1;
        const hi = isHit ? ease(tScanTable) : 0;
        const [dimA, hiA] = crossfade(hi);
        if (dimA > 0.008) {
          safeText(g, ch, colXs[ci], rowYs[0], 21, 'number', {
            color: ci === 0 ? P.gloss : P.gloss,
            a: aT * dimA * 0.9,
            font: 'mono',
            weight: 700,
          });
        }
        if (hiA > 0.008) {
          safeText(g, ch, colXs[ci], rowYs[0], 22, 'number', {
            color: P.gold,
            a: aT * hiA,
            font: 'mono',
            weight: 700,
          });
        }
      });

      const rows: readonly [string, readonly string[]][] = [
        ['1.8', ['0.9641', '0.9649', '0.9656']],
        ['1.9', ['0.9713', '0.9719', '0.9726']],
        ['2.0', ['0.9772', '0.9778', '0.9783']],
        ['2.1', ['0.9821', '0.9826', '0.9830']],
      ];

      // Smoothly gliding golden cursor descending column .00 from row 1.8 -> 2.0 (SEG 09)
      if (tScanTable > 0.008) {
        const uScan = ease(tScanTable);
        const curY = mix(rowYs[1], rowYs[3], uScan);
        const curX = colXs[1];
        // Soft row + col crosshair strips (g.poly, ZERO g.rect()!)
        drawQuadFill(g, tblLeft + 4, curY - 22, tblRight - tblLeft - 8, 44, P.gold, {
          fillAlpha: 0.14 * uScan,
          a: aT,
        });
        drawQuadFill(g, curX - 58, 258, 116, 230, P.gold, {
          fillAlpha: 0.12 * uScan,
          a: aT,
        });
        // Locked target emerald highlight on (2.0, .00) = 0.9772
        if (tPhi2Val > 0.008) {
          drawQuadFill(g, curX - 58, rowYs[3] - 22, 116, 44, P.green, {
            fillAlpha: 0.34,
            line: P.gold,
            st: 2.2,
            a: aT * ease(tPhi2Val),
            glow: 12,
          });
        }
      }

      // Table entries
      rows.forEach(([rLbl, vals], ri) => {
        const ry = rowYs[ri + 1];
        const isRow2 = ri === 2;
        const rHi = isRow2 ? ease(tScanTable) : 0;
        const [rDim, rOn] = crossfade(rHi);
        if (rDim > 0.008) {
          safeText(g, rLbl, colXs[0], ry, 21, 'number', {color: P.gloss, a: aT * rDim * 0.9, font: 'mono', weight: 700});
        }
        if (rOn > 0.008) {
          safeText(g, rLbl, colXs[0], ry, 22, 'number', {color: P.gold, a: aT * rOn, font: 'mono', weight: 700});
        }
        vals.forEach((val, ci) => {
          const isTarget = ri === 2 && ci === 0;
          const vHi = isTarget ? ease(tPhi2Val) : 0;
          const [vDim, vOn] = crossfade(vHi);
          if (vDim > 0.008) {
            safeText(g, val, colXs[ci + 1], ry, 20, 'number', {
              color: P.gloss,
              a: aT * vDim * 0.85,
              font: 'mono',
            });
          }
          if (vOn > 0.008) {
            safeText(g, val, colXs[ci + 1], ry, 22, 'number', {
              color: P.green,
              a: aT * vOn,
              font: 'mono',
              weight: 700,
            });
          }
        });
      });

      // Step-by-step arithmetic cascade below table (y = 556, 640, 756 << 885!)
      if (tPhi2Val > 0.005) {
        g.tex(`\\textcolor{${P.green}}{\\Phi(2) = 0.9772}`, 1582, 556, 30, 'formula', {
          a: clamp(tPhi2Val * 1.4) * aT,
          write: tPhi2Val,
          glow: 12,
        });
      }

      if (tDoubleStep > 0.005) {
        const [d1Out, d2In] = phaseSwap(tRes0456);
        if (d1Out > 0.008) {
          g.tex(`2(1 - 0.9772)`, 1582, 646, 30, 'formula', {
            color: P.white,
            a: clamp(tDoubleStep * 1.4) * d1Out * aT,
            write: tDoubleStep,
            glow: 10,
          });
        }
        if (d2In > 0.008) {
          g.tex(`2(1 - 0.9772) = \\textcolor{${P.coral}}{0.0456}`, 1582, 646, 30, 'formula', {
            color: P.white,
            a: d2In * aT,
            glow: 12,
          });
        }
      }

      if (tRes456Pct > 0.005) {
        g.line([1380, 700, 1784, 700], P.green, 1.8, tRes456Pct * 0.72 * aT, false, false, false, 8);
        g.tex(`\\text{Error Bound:}\\;\\; \\textcolor{${P.green}}{4.56\\%}`, 1582, 764, 34, 'formula', {
          color: P.white,
          a: clamp(tRes456Pct * 1.4) * aT,
          write: tRes456Pct,
          glow: 14,
        });
      }
    }
  },

  // =========================================================================
  // s26: Beating the 5% Spec & Reversing Direction
  // frames=3400, speechFrames=3361, all animations settle <= 3332 (68f calm hold!)
  // =========================================================================
  s26_leeway_below_five_percent: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ALL finish <= 3332!)
    const tAt10k = onAt(b, 218, 66); // SEG 02: "n[218] equals[232] ten[247] thousand[264]"
    const tErr456 = onAt(b, 451, 72); // SEG 02: "four[451] point five six percent[536]"
    const tCheb50k = onAt(b, 733, 72); // SEG 03: "Chebyshev's[733] fifty[782] thousand[805]"
    const tFactor5 = onAt(b, 844, 66); // SEG 03: "factor[852] of[865] five[877]"
    const tSpec5 = onAt(b, 1021, 66); // SEG 04: "five[1021] percent[1038] error[1062] ceiling[1081]"
    const tBelow = onAt(b, 1292, 66); // SEG 05: "sits[1292] comfortably[1309] below[1344] five point zero zero"
    const tCostNote = onAt(b, 1657, 66); // SEG 06: "interview[1657] costs[1684] real[1710] money[1735]"
    const tSurplus = onAt(b, 1886, 66); // SEG 07: "surplus[1886] leeway[1914]"
    const tPushLower = onAt(b, 2258, 72); // SEG 08: "smaller[2258] can we push sample size n"
    const tHit5 = onAt(b, 2419, 66); // SEG 08: "hitting[2419] five[2438] percent[2462] right on the nose"
    const tReversePipe = onAt(b, 2687, 72); // SEG 09: "run normal table pipeline in reverse[2850]"
    const tDimForward = onAt(b, 2935, 60); // SEG 10: "Instead of starting with n"
    const tPin005 = onAt(b, 3187, 60); // SEG 10: "zero[3187] point zero five[3226]"
    const tSolveBack = onAt(b, 3278, 54); // SEG 10: "solve[3278] backwards[3294] for[3322] n[3337]" (settles 3332 <= 3334!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Beating the Spec  ·  Room to Optimize', 960, 52, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x = 120..1070): EXACT 1:1 PROPORTIONAL SAMPLE-SIZE BAR GAUGE ----
    const bx0 = 152;
    const maxW = 860; // EXACT 1:1 scale: 50,000 -> 860px, 10,000 -> 172px!
    const axisY = 502;
    const axBar = createAxes2D({
      x0: bx0,
      x1: bx0 + maxW,
      y0: axisY,
      y1: 210,
      xRange: [0, 50000],
      yRange: [0, 1],
    });
    drawCleanAxes(g, axBar, {
      a: Math.max(intro * 0.5, tAt10k) * 0.88,
      xTicks: [0, 10000, 20000, 30000, 40000, 50000],
      xFmt: (v) => (v === 0 ? '0' : `${v / 1000}k`),
      showY: false,
      xTipExtra: 28,
    });
    safeText(g, 'Voters', bx0 + maxW + 46, axisY + 26, 20, 'gloss', {
      color: P.gloss,
      align: 'left',
      a: Math.max(intro * 0.5, tAt10k) * 0.85,
    });

    // Chebyshev 50,000 Coral Bar (y = 286, FULL 860px!)
    if (tCheb50k > 0.005) {
      const uC = ease(tCheb50k);
      safeText(g, 'Chebyshev Bound', bx0, 234, 22, 'anchor', {
        color: P.coral,
        align: 'left',
        a: tCheb50k,
        weight: 700,
      });
      drawPolyBar(g, bx0, bx0 + maxW * uC, 286, 52, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.44,
        a: tCheb50k,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.coral}}{50{,}000}`, bx0 + maxW, 234, 26, 'formula', {
        align: 'right',
        a: tCheb50k,
        glow: 8,
      });
    }

    // CLT 10,000 Emerald/Cyan Bar (y = 414, EXACT 172px = 1/5 of 860px!)
    if (tAt10k > 0.005) {
      const u10 = ease(tAt10k);
      const w10 = maxW * 0.2;
      safeText(g, 'CLT Test Drive', bx0, 372, 22, 'anchor', {
        color: P.green,
        align: 'left',
        a: tAt10k,
        weight: 700,
      });
      drawPolyBar(g, bx0, bx0 + w10 * u10, 418, 50, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.48,
        a: tAt10k,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.green}}{n = 10{,}000}`, bx0 + w10 + 22, 418, 27, 'formula', {
        align: 'left',
        a: tAt10k,
        glow: 10,
      });

      // Subtle golden leftward optimization nudge when asking "how much smaller?" (SEG 08)
      if (tPushLower > 0.008) {
        const uP = ease(tPushLower);
        const xFrom = bx0 + w10;
        const xTarget = bx0 + w10 * 0.86;
        g.line([xFrom, 450, mix(xFrom, xTarget, uP), 450], P.gold, 3.0, uP, true, true, false, 12);
        safeText(g, 'Can shrink n further', bx0 + w10 + 18, 466, 20, 'gloss', {
          color: P.gold,
          align: 'left',
          a: uP,
          weight: 700,
        });
      }
    }

    // 5x Collapse Caliper spanning [10,000 .. 50,000] (SEG 03, cleanly above CLT Test Drive!)
    if (tFactor5 > 0.008) {
      const w10 = maxW * 0.2;
      drawCaliper(g, bx0 + w10, bx0 + maxW, 336, P.gold, {a: tFactor5, t: tFactor5, jawH: 9, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{5\\times \\text{ collapse}}`, bx0 + w10 + (maxW - w10) * 0.56, 384, 28, 'formula', {
        a: tFactor5,
        glow: 12,
      });
    }

    // Cost whisper below sample-size axis (SEG 06)
    if (tCostNote > 0.005) {
      safeText(g, 'Every extra interview costs budget & time', 582, 560, 21, 'gloss', {
        color: P.gloss,
        a: tCostNote * 0.9,
      });
    }

    // ---- VERTICAL HAIRLINE SPINE (x = 1166) ----
    g.line([1166, 134, 1166, 564], P.axis, 1.4, intro * 0.48, false, false, true);

    // ---- RIGHT STAGE (cx = 1524, cy = 432, R = 204): PRECISION ERROR RISK DIAL ----
    const dCx = 1524;
    const dCy = 432;
    const dR = 204;
    const maxPct = 8.0; // dial spans 0% (PI) -> 8% (2*PI)
    const pctToAngle = (pct: number) => Math.PI + (clamp(pct / maxPct)) * Math.PI;

    safeText(g, 'Polling Error Risk Dial', dCx, 152, 25, 'anchor', {
      color: P.white,
      a: intro * 0.92,
      weight: 700,
    });

    // Base metallic dial track (0% .. 8%)
    drawArcSegment(g, dCx, dCy, dR, Math.PI, Math.PI * 2, P.axis, {st: 8.0, a: intro * 0.42, glow: 0, main: false});

    // Tick marks 0%, 2%, 4%, 6%, 8%
    for (const pTick of [0, 2, 4, 6, 8]) {
      const ang = pctToAngle(pTick);
      const xA = dCx + Math.cos(ang) * (dR - 12);
      const yA = dCy + Math.sin(ang) * (dR - 12);
      const xB = dCx + Math.cos(ang) * (dR + 10);
      const yB = dCy + Math.sin(ang) * (dR + 10);
      g.line([xA, yA, xB, yB], P.gloss, 2.0, intro * 0.85);
      const xL = dCx + Math.cos(ang) * (dR + 34);
      const yL = dCy + Math.sin(ang) * (dR + 34);
      safeText(g, `${pTick}%`, xL, yL, 20, 'number', {color: P.gloss, a: intro * 0.88});
    }

    // Coral over-spec danger zone (5%..8%) + Golden 5.00% Spec Ceiling Line (SEG 04)
    if (tSpec5 > 0.008) {
      const a5 = pctToAngle(5.0);
      const a8 = pctToAngle(8.0);
      drawArcWedge(g, dCx, dCy, dR - 24, dR + 4, a5, a8, P.coral, {fillAlpha: 0.24, a: tSpec5});
      drawArcSegment(g, dCx, dCy, dR, a5, a8, P.coral, {st: 6.0, a: tSpec5 * 0.88, glow: 10});

      const gx0 = dCx + Math.cos(a5) * (dR - 36);
      const gy0 = dCy + Math.sin(a5) * (dR - 36);
      const gx1 = dCx + Math.cos(a5) * (dR + 22);
      const gy1 = dCy + Math.sin(a5) * (dR + 22);
      g.line([gx0, gy0, gx1, gy1], P.gold, 4.0, tSpec5, false, true, false, 14);
      g.tex(`\\textcolor{${P.gold}}{5.00\\%\\text{ Spec}}`, dCx + Math.cos(a5) * (dR + 68) + 28, dCy + Math.sin(a5) * (dR + 58) - 8, 22, 'formula', {
        a: tSpec5,
        glow: 10,
      });
    }

    // Surplus Leeway golden wedge [4.56% .. 5.00%] (SEG 05 & SEG 07)
    if (tBelow > 0.008) {
      const a456 = pctToAngle(4.56);
      const a5 = pctToAngle(5.0);
      drawArcWedge(g, dCx, dCy, dR - 38, dR + 2, a456, a5, P.gold, {fillAlpha: 0.44, a: tBelow});
      if (tSurplus > 0.008) {
        drawCalloutArc(
          g,
          [dCx - 82, dCy - 102],
          [dCx + Math.cos(pctToAngle(4.74)) * (dR - 22), dCy + Math.sin(pctToAngle(4.74)) * (dR - 22)],
          {
            bend: -0.22,
            color: P.gold,
            st: 2.2,
            a: tSurplus,
            t: tSurplus,
            glow: 8,
          },
        );
        safeText(g, 'Surplus Leeway', dCx - 96, dCy - 74, 20, 'anchor', {
          color: P.gold,
          a: tSurplus,
          weight: 700,
        });
      }
    }

    // Live Emerald Error Needle sweeping from 0% -> 4.56% (SEG 02)
    if (tErr456 > 0.008) {
      const curPct = mix(0, 4.56, ease(tErr456));
      const ang = pctToAngle(curPct);
      drawArcSegment(g, dCx, dCy, dR, Math.PI, ang, P.green, {st: 8.5, a: tErr456, glow: 14});
      const nx = dCx + Math.cos(ang) * (dR - 22);
      const ny = dCy + Math.sin(ang) * (dR - 22);
      g.line([dCx, dCy, nx, ny], P.green, 4.2, tErr456, false, true, false, 12);
      drawGlowDot(g, nx, ny, 6.2, P.green, {a: tErr456, glow: 14});
      drawGlowDot(g, dCx, dCy, 8.5, P.white, {a: tErr456, glow: 10});

      // Target ghost needle gliding from 4.56% right onto 5.00% spec line (SEG 08)
      if (tHit5 > 0.008) {
        const gAng = pctToAngle(mix(4.56, 5.0, ease(tHit5)));
        const tx = dCx + Math.cos(gAng) * (dR - 18);
        const ty = dCy + Math.sin(gAng) * (dR - 18);
        g.line([dCx, dCy, tx, ty], P.gold, 3.0, tHit5 * 0.9, false, false, true, 10);
        drawGlowDot(g, tx, ty, 5.8, P.gold, {a: tHit5, glow: 14});
      }

      // Digital readout below hub (cx = 1524, y = 498 & 548)
      const [r1Out, r2In] = phaseSwap(tBelow);
      if (r1Out > 0.008) {
        g.tex(`\\textcolor{${P.green}}{4.56\\%}`, dCx, 506, 38, 'formula', {
          a: clamp(tErr456 * 1.4) * r1Out,
          write: tErr456,
          glow: 12,
        });
      }
      if (r2In > 0.008) {
        g.tex(`\\textcolor{${P.green}}{4.56\\%} < \\textcolor{${P.gold}}{5.00\\%}`, dCx, 506, 34, 'formula', {
          color: P.white,
          a: r2In,
          glow: 12,
        });
      }
    }

    // ---- BOTTOM STAGE (y = 602..846): REVERSE-TABLE DIRECTIONAL PIPELINE ARC ----
    if (tReversePipe > 0.005) {
      const aP = ease(tReversePipe);
      g.line([132, 602, 1788, 602], P.axis, 1.4, aP * 0.52, false, false, true);

      const xL = 440;
      const xM = 960;
      const xR = 1480;
      const yNode = 724;

      // Forward dim top arc (n -> Phi -> P)
      const fwdAlpha = aP * mix(0.82, 0.28, ease(tDimForward));
      drawCalloutArc(g, [xL + 66, yNode - 24], [xM - 66, yNode - 24], {
        bend: -0.18,
        color: P.cyan,
        st: 2.2,
        a: fwdAlpha,
        t: tReversePipe,
        glow: 6,
      });
      drawCalloutArc(g, [xM + 66, yNode - 24], [xR - 66, yNode - 24], {
        bend: -0.18,
        color: P.green,
        st: 2.2,
        a: fwdAlpha,
        t: tReversePipe,
        glow: 6,
      });
      safeText(g, 'Forward: n to Risk', xM, 640, 20, 'gloss', {color: P.gloss, a: fwdAlpha});

      // Three clean compass nodes (ZERO boxes!)
      drawRing(g, xL, yNode, 44, P.cyan, {st: 2.8, a: aP, glow: 10});
      drawRing(g, xM, yNode, 44, P.gold, {st: 2.8, a: aP, glow: 12});
      drawRing(g, xR, yNode, 44, P.coral, {st: 2.8, a: aP, glow: 10});

      const [nLblOut, nSolveIn] = phaseSwap(tSolveBack);
      if (nLblOut > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{n}`, xL, yNode, 32, 'formula', {a: aP * nLblOut, glow: 10});
      }
      if (nSolveIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{n = ?}`, xL, yNode, 27, 'formula', {a: nSolveIn, glow: 14});
      }
      g.tex(`\\textcolor{${P.gold}}{\\Phi}`, xM, yNode, 34, 'formula', {a: aP, glow: 12});

      const [pLblOut, pPinIn] = phaseSwap(tPin005);
      if (pLblOut > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{P}`, xR, yNode, 32, 'formula', {a: aP * pLblOut, glow: 10});
      }
      if (pPinIn > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{0.05}`, xR, yNode, 27, 'formula', {a: pPinIn, glow: 14});
      }

      // Radiant golden Reverse-Table directional arcs (RIGHT -> LEFT!)
      const revStart = Math.max(tReversePipe * 0.55, tPin005);
      drawCalloutArc(g, [xR - 66, yNode + 26], [xM + 66, yNode + 26], {
        bend: -0.18,
        color: P.gold,
        st: 3.4,
        a: aP * clamp(revStart * 1.4),
        t: revStart,
        glow: 14,
      });
      if (tSolveBack > 0.008) {
        drawCalloutArc(g, [xM - 66, yNode + 26], [xL + 66, yNode + 26], {
          bend: -0.18,
          color: P.gold,
          st: 3.6,
          a: tSolveBack,
          t: tSolveBack,
          glow: 14,
        });
      }
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Reverse Table:}\\;\\; P = 0.05 \\;\\xrightarrow{\\;\\Phi^{-1}\\;}\\; z^* \\;\\longrightarrow\\; n}`,
        xM,
        826,
        26,
        'formula',
        {a: clamp(tPin005 * 1.3), write: tPin005, glow: 12},
      );
    }
  },

  // =========================================================================
  // s27: Inverting the Normal Table to Critical Value z* = 1.96
  // frames=4240, speechFrames=4201, all animations settle <= 4112 (128f calm hold!)
  // =========================================================================
  s27_polling_backward_196: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ZERO spoilers, ALL settle <= 4112!)
    const tEq1 = onAt(b, 167, 84); // SEG 01: "P(|Z| >= 0.02 sqrt(n)) = 0.05"
    const tBell = onAt(b, 592, 72); // SEG 02: "Draw the standard normal bell"
    const tTails = onAt(b, 726, 72); // SEG 02: "shade both outer tails beyond ±z*"
    const tCombined05 = onAt(b, 1276, 60); // SEG 03: "combined probability 0.05"
    const tSwapHalf = onAt(b, 1660, 56); // SEG 04: "right tail holds half... 0.025" (0.025 appears at 1704!)
    const tHalfW = onAt(b, 1704, 66);
    const tLeftCum = onAt(b, 1872, 78); // SEG 05: "cumulative area to the left of z*"
    const tSwapCum1 = onAt(b, 2027, 54); // SEG 05: "equals 1 - 0.025"
    const tCum1W = onAt(b, 2054, 66);
    const tSwapCum975 = onAt(b, 2194, 54); // SEG 05: "or 0.975" (0.975 appears at 2224!)
    const tCum975W = onAt(b, 2224, 66);
    const tTable = onAt(b, 2470, 72); // SEG 06: "printed standard normal table"
    const tScan = onAt(b, 2706, 210); // SEG 07: crosshair glides inside table interior -> lands on 0.9750 at 2916!
    const tLock9750 = onAt(b, 2928, 60); // SEG 07: "0.9750" locked
    const tProjRow = onAt(b, 3086, 60); // SEG 08: "row 1.9"
    const tProjCol = onAt(b, 3156, 60); // SEG 08: "column 0.06"
    const tSwap196 = onAt(b, 3688, 56); // SEG 09: "z* = 1.96"
    const tReveal196 = onAt(b, 3716, 66);
    const tCenter95 = onAt(b, 3845, 72); // SEG 10: "Ninety five percent lives inside ±1.96"
    const tBrace196 = onAt(b, 4052, 60); // SEG 10: "±1.96 standard deviations" (settles 4112 <= 4174!)

    // Disjoint phaseSwap chain for hero formula slot (cx = 960, y = 138)
    const [e1Out, e2In] = phaseSwap(tSwapHalf);
    const [e2Out, e3In] = phaseSwap(tSwapCum1);
    const [e3Out, e4In] = phaseSwap(tSwapCum975);
    const [e4Out, e5In] = phaseSwap(tSwap196);

    // ---- Top Minimalist Header ----
    safeText(g, 'Backward Design  ·  Inverting the Normal Table', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- HERO EQUATION SLOT (cx = 960, y = 138, ZERO overlaps!) ----
    if (tEq1 > 0.005 && e1Out > 0.008) {
      g.tex(
        `P\\bigl(|Z| \\ge \\textcolor{${P.gold}}{0.02\\sqrt{n}}\\bigr) = \\textcolor{${P.coral}}{0.05}`,
        960,
        138,
        38,
        'formula',
        {color: P.white, a: clamp(tEq1 * 1.4) * e1Out, write: tEq1, glow: 12},
      );
    }
    if (e2In > 0.008 && e2Out > 0.008 && tHalfW > 0.005) {
      g.tex(
        `P(Z \\ge \\textcolor{${P.gold}}{z^*}) = \\frac{0.05}{2} = \\textcolor{${P.coral}}{0.025}`,
        960,
        138,
        38,
        'formula',
        {color: P.white, a: clamp(tHalfW * 1.4) * e2In * e2Out, write: tHalfW, glow: 12},
      );
    }
    if (e3In > 0.008 && e3Out > 0.008 && tCum1W > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\Phi(z^*)} = 1 - \\textcolor{${P.coral}}{0.025}`,
        960,
        138,
        38,
        'formula',
        {color: P.white, a: clamp(tCum1W * 1.4) * e3In * e3Out, write: tCum1W, glow: 12},
      );
    }
    if (e4In > 0.008 && e4Out > 0.008 && tCum975W > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\Phi(z^*)} = 1 - 0.025 = \\textcolor{${P.green}}{0.9750}`,
        960,
        138,
        38,
        'formula',
        {color: P.white, a: clamp(tCum975W * 1.4) * e4In * e4Out, write: tCum975W, glow: 14},
      );
    }
    if (e5In > 0.008 && tReveal196 > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{1.96}) = 0.9750 \\quad\\implies\\quad \\textcolor{${P.gold}}{z^* = 1.96}`,
        960,
        138,
        40,
        'formula',
        {color: P.white, a: clamp(tReveal196 * 1.4) * e5In, write: tReveal196, glow: 16},
      );
    }

    // ---- LEFT STAGE: STANDARD NORMAL BELL N(0, 1) (x = 96..996, y0 = 678, y1 = 290) ----
    const ax = createAxes2D({
      x0: 96,
      x1: 980,
      y0: 678,
      y1: 290,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.44],
    });
    if (tBell > 0.005) {
      const aB = ease(tBell);
      drawCleanAxes(g, ax, {
        a: aB * 0.9,
        xTicks: [-3, -1, 0, 1, 3],
        showY: false,
        xTipExtra: 28,
      });
      g.line([ax.px(0), ax.y0, ax.px(0), ax.y1 - 8], P.gloss, 1.5, aB * 0.46, false, false, true);
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, 894, 318, 27, 'formula', {a: aB * 0.92, glow: 10});

      const zCrit = 1.96;

      // Cumulative emerald shading: (-inf, +1.96] during SEG 05..09, then crossfades left tail back to coral on SEG 10!
      if (tLeftCum > 0.008) {
        const uCum = ease(tLeftCum);
        const [cumFullA, centralOnlyA] = crossfade(tCenter95);
        if (cumFullA > 0.008) {
          drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), -3.45, zCrit, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.28,
            a: uCum * cumFullA,
            steps: 80,
          });
        }
        if (centralOnlyA > 0.008) {
          drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), -zCrit, zCrit, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.34,
            a: uCum * centralOnlyA,
            steps: 72,
            glow: 10,
          });
        }
      }

      // Twin outer coral wings: both active in SEG 02..04, left wing softens during cumulative Phi view, returns bright on SEG 10!
      if (tTails > 0.008) {
        const aT = ease(tTails);
        const leftWingWeight = mix(1.0, 0.3, ease(tLeftCum)) * (1 - ease(tCenter95)) + ease(tCenter95);
        drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), -3.45, -zCrit, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.5 * leftWingWeight,
          a: aT,
          steps: 36,
          glow: 10,
        });
        drawShadedArea(g, ax, (x) => normalPdf(x, 0, 1), zCrit, 3.45, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.52,
          a: aT,
          steps: 36,
          glow: 12,
        });
      }

      // Radiant emerald bell curve on top
      drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
        xMin: -3.45,
        xMax: 3.45,
        color: P.green,
        st: 3.8,
        a: aB,
        t: tBell,
        glow: 12,
        steps: 100,
      });

      // Vertical threshold markers at -z* and +z* (swap smoothly to -1.96 / +1.96 at SEG 09!)
      if (tTails > 0.008) {
        const aM = ease(tTails);
        const sxL = ax.px(-zCrit);
        const sxR = ax.px(zCrit);
        const syC = ax.py(normalPdf(zCrit, 0, 1));
        g.line([sxL, ax.y0, sxL, syC], P.gold, 3.0, aM, false, true, false, 10);
        g.line([sxR, ax.y0, sxR, syC], P.gold, 3.0, aM, false, true, false, 10);
        drawGlowDot(g, sxL, syC, 6.2, P.gold, {a: aM, glow: 14});
        drawGlowDot(g, sxR, syC, 6.2, P.gold, {a: aM, glow: 14});

        const [zSymOut, zNumIn] = phaseSwap(tSwap196);
        if (zSymOut > 0.008) {
          g.tex(`\\textcolor{${P.gold}}{-z^*}`, sxL, ax.y0 + 36, 25, 'formula', {a: aM * zSymOut, glow: 8});
          g.tex(`\\textcolor{${P.gold}}{+z^*}`, sxR, ax.y0 + 36, 25, 'formula', {a: aM * zSymOut, glow: 8});
        }
        if (zNumIn > 0.008) {
          g.tex(`\\textcolor{${P.gold}}{-1.96}`, sxL, ax.y0 + 36, 25, 'formula', {a: zNumIn, glow: 12});
          g.tex(`\\textcolor{${P.gold}}{+1.96}`, sxR, ax.y0 + 36, 25, 'formula', {a: zNumIn, glow: 12});
        }
      }

      // Tail probability callouts: Combined 0.05 (SEG 03) -> phaseSwap to 0.025 + 0.025 (SEG 04)
      if (tCombined05 > 0.008) {
        const [c05Out, c025In] = phaseSwap(tSwapHalf);
        if (c05Out > 0.008) {
          const a05 = ease(tCombined05) * c05Out;
          g.tex(`\\text{Two Tails Combined} = \\textcolor{${P.coral}}{0.05}`, ax.px(0), 776, 27, 'formula', {
            color: P.white,
            a: a05,
            glow: 10,
          });
          drawCalloutArc(g, [ax.px(-1.35), 762], [ax.px(-2.38), ax.py(0.02)], {
            bend: -0.22,
            color: P.coral,
            st: 2.0,
            a: a05 * 0.85,
            t: tCombined05,
            glow: 6,
          });
          drawCalloutArc(g, [ax.px(1.35), 762], [ax.px(2.38), ax.py(0.02)], {
            bend: 0.22,
            color: P.coral,
            st: 2.0,
            a: a05 * 0.85,
            t: tCombined05,
            glow: 6,
          });
        }
        if (c025In > 0.008) {
          const a25 = c025In;
          g.tex(`\\textcolor{${P.coral}}{0.025}`, ax.px(-2.72), ax.py(0.16), 25, 'formula', {a: a25, glow: 10});
          g.tex(`\\textcolor{${P.coral}}{0.025}`, ax.px(2.72), ax.py(0.16), 25, 'formula', {a: a25, glow: 10});
          drawCalloutArc(g, [ax.px(-2.66), ax.py(0.125)], [ax.px(-2.3), ax.py(0.024)], {
            bend: -0.15,
            color: P.coral,
            st: 2.0,
            a: a25 * 0.85,
            t: c025In,
            glow: 6,
          });
          drawCalloutArc(g, [ax.px(2.66), ax.py(0.125)], [ax.px(2.3), ax.py(0.024)], {
            bend: 0.15,
            color: P.coral,
            st: 2.0,
            a: a25 * 0.85,
            t: c025In,
            glow: 6,
          });
        }
      }

      // Interior Bell Area Readout: 0.9750 (SEG 05..09) -> phaseSwap to 95% (SEG 10!)
      if (tCum975W > 0.008) {
        const [a975Out, a95In] = phaseSwap(tCenter95);
        if (a975Out > 0.008) {
          g.tex(`\\textcolor{${P.green}}{0.9750}`, ax.px(-0.12), ax.py(0.18), 34, 'formula', {
            a: ease(tCum975W) * a975Out,
            glow: 12,
          });
        }
        if (a95In > 0.008) {
          g.tex(`\\textcolor{${P.green}}{95\\%}`, ax.px(0), ax.py(0.18), 38, 'formula', {
            a: a95In,
            glow: 14,
          });
        }
      }

      // Bottom Golden Bracket for ±1.96 standard deviations (SEG 10)
      if (tBrace196 > 0.008) {
        const uBr = ease(tBrace196);
        drawBrace(g, ax.px(-zCrit), ax.px(zCrit), 748, {
          dir: 'down',
          depth: 18,
          color: P.gold,
          st: 2.4,
          a: uBr,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.gold}}{\\pm 1.96\\,\\sigma} \\quad (\\textcolor{${P.green}}{95\\%\\text{ Mass}})`, ax.px(0), 806, 26, 'formula', {
          color: P.white,
          a: uBr,
          glow: 10,
        });
      }
    }

    // ---- RIGHT STAGE: SLEEK MINIMALIST NORMAL TABLE GRID (x = 1068..1846, y = 248..696) ----
    if (tTable > 0.005) {
      const aTb = ease(tTable);
      g.line([1040, 212, 1040, 822], P.axis, 1.4, aTb * 0.48, false, false, true);

      safeText(g, 'Interior Reverse Lookup', 1456, 224, 24, 'anchor', {color: P.gold, a: aTb, weight: 700});

      const tblL = 1072;
      const tblR = 1844;
      const tblTop = 262;
      const hdrBot = 324;
      const tblBot = 620;
      const colXs = [1124, 1252, 1384, 1516, 1648, 1780]; // z, .04, .05, .06, .07, .08
      const rowYs = [292, 366, 438, 510, 582]; // header, 1.7, 1.8, 1.9, 2.0

      // Clean minimalist hairlines (ZERO g.rect()!)
      g.line([tblL, tblTop, tblR, tblTop], P.gloss, 2.0, aTb * 0.84);
      g.line([tblL, hdrBot, tblR, hdrBot], P.axis, 1.5, aTb * 0.72);
      g.line([tblL, tblBot, tblR, tblBot], P.gloss, 2.0, aTb * 0.84);
      g.line([1182, tblTop, 1182, tblBot], P.axis, 1.5, aTb * 0.68);

      const cols = ['z', '.04', '.05', '.06', '.07', '.08'];
      const grid: readonly [string, readonly string[]][] = [
        ['1.7', ['.9591', '.9599', '.9608', '.9616', '.9625']],
        ['1.8', ['.9671', '.9678', '.9686', '.9693', '.9699']],
        ['1.9', ['.9738', '.9744', '.9750', '.9756', '.9761']],
        ['2.0', ['.9793', '.9798', '.9803', '.9808', '.9812']],
      ];

      // Target cell is row index 2 ('1.9' -> rowYs[3]=510), col index 3 ('.06' -> colXs[3]=1516)!
      const targetX = colXs[3];
      const targetY = rowYs[3];

      // Glowing golden crosshair scanning INSIDE the table body -> locks squarely onto 0.9750!
      if (tScan > 0.008) {
        const uS = clamp(tScan);
        // Smooth 3-leg interior path: (1.7, .04) -> (1.8, .05) -> (1.9, .05) -> (1.9, .06)
        const leg1 = ease(clamp(uS / 0.36));
        const leg2 = ease(clamp((uS - 0.36) / 0.32));
        const leg3 = ease(clamp((uS - 0.68) / 0.32));
        const cx = mix(mix(mix(colXs[1], colXs[2], leg1), colXs[2], leg2), targetX, leg3);
        const cy = mix(mix(mix(rowYs[1], rowYs[2], leg1), targetY, leg2), targetY, leg3);

        // Subtle crosshair guide lines inside interior body
        g.line([1188, cy, tblR - 6, cy], P.gold, 1.4, aTb * 0.42 * (1 - ease(tProjRow) * 0.5), false, false, true);
        g.line([cx, hdrBot + 6, cx, tblBot - 6], P.gold, 1.4, aTb * 0.42 * (1 - ease(tProjCol) * 0.5), false, false, true);

        // Moving golden scanner reticle (fades into locked cell highlight at tLock9750)
        const reticleA = aTb * (1 - ease(tLock9750) * 0.65);
        drawRing(g, cx, cy, 32, P.gold, {st: 2.2, a: reticleA, glow: 10});
      }

      // Locked target cell 0.9750 polygon highlight (ZERO g.rect()!)
      if (tLock9750 > 0.008) {
        const aL = ease(tLock9750) * aTb;
        drawQuadFill(g, targetX - 58, targetY - 26, 116, 52, P.green, {
          fillAlpha: 0.32,
          line: P.gold,
          st: 2.4,
          a: aL,
          glow: 14,
        });
      }

      // Outward golden highlight band + gutter-border rail projecting LEFT to row 1.9 (ZERO digit strikethrough!)
      if (tProjRow > 0.008) {
        const uR = ease(tProjRow);
        const bandX = mix(targetX - 58, tblL + 4, uR);
        drawQuadFill(g, bandX, targetY - 26, targetX - 58 - bandX, 52, P.gold, {fillAlpha: 0.14, a: uR * aTb});
        drawQuadFill(g, tblL + 4, targetY - 26, 106, 52, P.gold, {fillAlpha: 0.22, a: uR * aTb});
        // Crisp horizontal golden rail running cleanly along the empty TOP gutter border of row 1.9!
        const railY = targetY - 26;
        g.line([targetX - 58, railY, mix(targetX - 58, colXs[0] + 28, uR), railY], P.gold, 2.8, uR * aTb, true, true, false, 12);
        drawRing(g, colXs[0], targetY, 26, P.gold, {st: 2.6, a: uR * aTb, glow: 12});
      }

      // Outward golden highlight band + gutter-border rail projecting UP to column .06 (ZERO digit strikethrough!)
      if (tProjCol > 0.008) {
        const uC = ease(tProjCol);
        const bandY = mix(targetY - 26, tblTop + 4, uC);
        drawQuadFill(g, targetX - 58, bandY, 116, targetY - 26 - bandY, P.gold, {fillAlpha: 0.14, a: uC * aTb});
        drawQuadFill(g, targetX - 52, tblTop + 4, 104, 56, P.gold, {fillAlpha: 0.22, a: uC * aTb});
        // Crisp vertical golden rail running cleanly along the empty LEFT gutter border of column .06!
        const railX = targetX - 58;
        g.line([railX, targetY - 26, railX, mix(targetY - 26, rowYs[0] + 20, uC)], P.gold, 2.8, uC * aTb, true, true, false, 12);
        drawRing(g, targetX, rowYs[0], 26, P.gold, {st: 2.6, a: uC * aTb, glow: 12});
      }

      // Column header labels
      cols.forEach((cLbl, ci) => {
        const isHit = ci === 3;
        const hi = isHit ? ease(tProjCol) : 0;
        const [dA, hA] = crossfade(hi);
        if (dA > 0.008) {
          safeText(g, cLbl, colXs[ci], rowYs[0], 20, 'number', {color: P.gloss, a: aTb * dA * 0.9, font: 'mono', weight: 700});
        }
        if (hA > 0.008) {
          safeText(g, cLbl, colXs[ci], rowYs[0], 22, 'number', {color: P.gold, a: aTb * hA, font: 'mono', weight: 700});
        }
      });

      // Row headers + interior table values
      grid.forEach(([rLbl, vals], ri) => {
        const ry = rowYs[ri + 1];
        const isRowHit = ri === 2;
        const rHi = isRowHit ? ease(tProjRow) : 0;
        const [rDim, rOn] = crossfade(rHi);
        if (rDim > 0.008) {
          safeText(g, rLbl, colXs[0], ry, 20, 'number', {color: P.gloss, a: aTb * rDim * 0.9, font: 'mono', weight: 700});
        }
        if (rOn > 0.008) {
          safeText(g, rLbl, colXs[0], ry, 22, 'number', {color: P.gold, a: aTb * rOn, font: 'mono', weight: 700});
        }

        vals.forEach((val, ci) => {
          const isTarget = ri === 2 && ci === 2; // (1.9, .06) = .9750!
          const vHi = isTarget ? ease(tLock9750) : 0;
          const [vDim, vOn] = crossfade(vHi);
          if (vDim > 0.008) {
            safeText(g, val, colXs[ci + 1], ry, 20, 'number', {color: P.gloss, a: aTb * vDim * 0.84, font: 'mono'});
          }
          if (vOn > 0.008) {
            safeText(g, val, colXs[ci + 1], ry, 22, 'number', {color: P.gold, a: aTb * vOn, font: 'mono', weight: 700});
          }
        });
      });

      // Bottom synthesis readout beneath table: 1.9 + 0.06 -> z* = 1.96 (SEG 09)
      if (tReveal196 > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{1.9} + \\textcolor{${P.gold}}{0.06} \\;=\\; \\textcolor{${P.gold}}{1.96}`,
          1456,
          700,
          36,
          'formula',
          {color: P.white, a: clamp(tReveal196 * 1.4) * aTb, write: tReveal196, glow: 14},
        );
        safeText(g, 'Iconic 95% Critical Constant', 1456, 766, 23, 'anchor', {
          color: P.green,
          a: ease(tReveal196) * aTb,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s28: Solving Exactly for n = 9,604 & 5x Victory Over Chebyshev
  // frames=3718, speechFrames=3679, all animations settle <= 3640 (78f calm hold!)
  // =========================================================================
  s28_solving_9604_victory: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ALL settle <= 3640!)
    const tStep1 = onAt(b, 136, 78); // SEG 01: "0.02 sqrt(n) = 1.96"
    const tStep2Div = onAt(b, 555, 66); // SEG 02: "1.96 over 0.02"
    const tSwap98 = onAt(b, 739, 54); // SEG 02: "equals exactly ninety eight[775]"
    const tStep3Sq = onAt(b, 990, 56); // SEG 03: "ninety eight squared"
    const tSwap9604 = onAt(b, 1054, 54); // SEG 03: "equals 9,604[1079]"
    const tCompIn = onAt(b, 1243, 60); // SEG 04: "Compare two polling numbers side by side"
    const tComp10k = onAt(b, 1438, 66); // SEG 05: "ten thousand voters -> 4.56%"
    const tTrim396 = onAt(b, 1716, 72); // SEG 06: "Trimming 396 interviews down to 9,604"
    const tHit5Spec = onAt(b, 1985, 60); // SEG 06: "hits five percent spec on the dot"
    const tSwapArena = onAt(b, 2194, 60); // SEG 07: "beside Lecture 19's Chebyshev bound on one shared scale"
    const tChebBar = onAt(b, 2534, 72); // SEG 08: "Chebyshev demanded fifty thousand voters"
    const tThreeSpike = onAt(b, 2743, 66); // SEG 08: "bizarre three spike distributions"
    const tCltBar = onAt(b, 2894, 72); // SEG 09: "The CLT recognizes..."
    const tBellMini = onAt(b, 3180, 66); // SEG 09: "overwhelmingly bell shaped"
    const tSlash = onAt(b, 3361, 72); // SEG 10: "from fifty thousand down to 9,604"
    const tFivefold = onAt(b, 3580, 60); // SEG 10: "over fivefold savings" (settles 3640 <= 3652!)

    const [s2DivOut, s2ResIn] = phaseSwap(tSwap98);
    const [s3SqOut, s3ResIn] = phaseSwap(tSwap9604);
    const [m1Out, m2In] = phaseSwap(tSwapArena);

    // ---- Top Minimalist Header ----
    safeText(g, 'Exact Sample-Size Unlock', 960, 52, 34, 'anchor', {
      color: P.green,
      a: intro,
      weight: 700,
    });

    // ---- TOP ALGEBRAIC DERIVATION RAIL (y = 156, ZERO overlaps!) ----
    // Step 1: 0.02 sqrt(n) = 1.96 (cx = 340)
    if (tStep1 > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{0.02\\sqrt{n}} = \\textcolor{${P.gold}}{1.96}`, 340, 156, 36, 'formula', {
        color: P.white,
        a: clamp(tStep1 * 1.4),
        write: tStep1,
        glow: 12,
      });
    }

    // Step 2: sqrt(n) = 1.96 / 0.02 -> sqrt(n) = 98 (cx = 920)
    if (tStep2Div > 0.005) {
      const aA1 = ease(tStep2Div);
      g.line([538, 156, mix(538, 696, aA1), 156], P.gloss, 2.4, aA1 * 0.85, true, false);
      g.tex(`\\div 0.02`, 617, 126, 21, 'formula', {color: P.gloss, a: aA1 * 0.88});

      if (s2DivOut > 0.008) {
        g.tex(`\\sqrt{n} = \\frac{1.96}{0.02}`, 920, 156, 35, 'formula', {
          color: P.white,
          a: clamp(tStep2Div * 1.4) * s2DivOut,
          write: tStep2Div,
          glow: 10,
        });
      }
      if (s2ResIn > 0.008) {
        g.tex(`\\sqrt{n} = \\textcolor{${P.cyan}}{98}`, 920, 156, 38, 'formula', {
          color: P.white,
          a: s2ResIn,
          glow: 12,
        });
      }
    }

    // Step 3: n = 98^2 -> n = 98^2 = 9,604 (cx = 1510)
    if (tStep3Sq > 0.005) {
      const aA2 = ease(tStep3Sq);
      g.line([1100, 156, mix(1100, 1258, aA2), 156], P.gloss, 2.4, aA2 * 0.85, true, false);
      g.tex(`(\\cdot)^2`, 1179, 126, 21, 'formula', {color: P.gloss, a: aA2 * 0.88});

      if (s3SqOut > 0.008) {
        g.tex(`n = \\textcolor{${P.cyan}}{98}^2`, 1510, 156, 38, 'formula', {
          color: P.white,
          a: clamp(tStep3Sq * 1.4) * s3SqOut,
          write: tStep3Sq,
          glow: 12,
        });
      }
      if (s3ResIn > 0.008) {
        g.tex(`\\textcolor{${P.green}}{n = 98^2 = 9{,}604}`, 1510, 156, 40, 'formula', {
          a: s3ResIn,
          glow: 16,
        });
      }
    }

    // Horizontal hairline separating algebra rail from main stage
    if (tCompIn > 0.005) {
      g.line([120, 232, 1800, 232], P.axis, 1.4, tCompIn * 0.52, false, false, true);
    }

    // ---- MAIN STAGE PHASE 1 (SEG 04..06): 10,000 (4.56%) vs 9,604 (5.00%) ----
    if (tCompIn > 0.005 && m1Out > 0.008) {
      const a1 = m1Out;
      safeText(g, 'Trimming the Surplus Leeway', 960, 286, 28, 'anchor', {
        color: P.cyan,
        a: tCompIn * a1,
        weight: 700,
      });

      // Zoomed horizontal gauge spanning 9,000 .. 10,000 (so 396 interviews pop visually!)
      const zX0 = 360;
      const zW = 1120; // 0 .. 10,000 proportional bar with highlighted 396 trim!
      // Exact 1:1 from 0..10,000: 10,000 = 1120px, 9,604 = 1075.65px, 396 = 44.35px
      if (tComp10k > 0.005) {
        const u10 = ease(tComp10k);
        safeText(g, 'Forward Trial', zX0 - 28, 412, 23, 'anchor', {
          color: P.cyan,
          align: 'right',
          a: tComp10k * a1,
          weight: 700,
        });
        drawPolyBar(g, zX0, zX0 + zW * u10, 412, 54, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.44,
          a: tComp10k * a1,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.cyan}}{10{,}000} \\quad (\\textcolor{${P.green}}{4.56\\%})`, zX0 + zW + 28, 412, 26, 'formula', {
          color: P.white,
          align: 'left',
          a: tComp10k * a1,
          glow: 10,
        });
      }

      if (tTrim396 > 0.005) {
        const uTr = ease(tTrim396);
        const w9604 = zW * (9604 / 10000);
        safeText(g, 'Backward Exact', zX0 - 28, 560, 23, 'anchor', {
          color: P.green,
          align: 'right',
          a: tTrim396 * a1,
          weight: 700,
        });
        drawPolyBar(g, zX0, zX0 + w9604 * uTr, 560, 54, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.5,
          a: tTrim396 * a1,
          glow: 14,
        });
        // Dashed gold vertical drop marking trimmed 396-voter slice!
        g.line([zX0 + w9604, 376, zX0 + w9604, 608], P.gold, 2.2, uTr * a1 * 0.88, false, false, true);
        drawQuadFill(g, zX0 + w9604, 533, zW - w9604, 54, P.gold, {fillAlpha: 0.24, a: uTr * a1});
        drawCalloutArc(g, [zX0 + w9604 - 50, 678], [zX0 + w9604 + (zW - w9604) * 0.5, 594], {
          bend: 0.16,
          color: P.gold,
          st: 2.2,
          a: uTr * a1,
          t: tTrim396,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{-396 \\text{ interviews trimmed}}`, zX0 + w9604 - 160, 706, 26, 'formula', {
          a: uTr * a1,
          glow: 10,
        });

        const [bLblOut, bSpecIn] = phaseSwap(tHit5Spec);
        if (bLblOut > 0.008) {
          g.tex(`\\textcolor{${P.green}}{9{,}604}`, zX0 + zW + 28, 560, 27, 'formula', {
            align: 'left',
            a: tTrim396 * bLblOut * a1,
            glow: 12,
          });
        }
        if (bSpecIn > 0.008) {
          g.tex(`\\textcolor{${P.green}}{9{,}604} \\quad (\\textcolor{${P.gold}}{5.00\\%\\text{ exact}})`, zX0 + zW + 28, 560, 26, 'formula', {
            color: P.white,
            align: 'left',
            a: bSpecIn * a1,
            glow: 12,
          });
        }
      }
    }

    // ---- MAIN STAGE PHASE 2 (SEG 07..10): SHARED 1:1 SCALE (50,000 vs 9,604 = 19.2%) ----
    if (m2In > 0.008) {
      const a2 = m2In;
      const barX0 = 266;
      const barMaxW = 1220; // EXACT 1:1 scale: 50,000 = 1220px, 9,604 = 234.34px (19.208%!)
      const axS = createAxes2D({
        x0: barX0,
        x1: barX0 + barMaxW,
        y0: 570,
        y1: 280,
        xRange: [0, 50000],
        yRange: [0, 1],
      });
      drawCleanAxes(g, axS, {
        a: a2 * 0.9,
        xTicks: [0, 10000, 20000, 30000, 40000, 50000],
        xFmt: (v) => (v === 0 ? '0' : `${v / 1000}k`),
        showY: false,
        xTipExtra: 30,
      });
      safeText(g, 'Voters', barX0 + barMaxW + 46, 596, 20, 'gloss', {color: P.gloss, align: 'left', a: a2 * 0.85});

      // Chebyshev 50,000 Coral Bar (y = 354, EXACT 1220px)
      if (tChebBar > 0.005) {
        const uCh = ease(tChebBar);
        safeText(g, 'Chebyshev', barX0 - 24, 354, 24, 'anchor', {
          color: P.coral,
          align: 'right',
          a: tChebBar * a2,
          weight: 700,
        });
        drawPolyBar(g, barX0, barX0 + barMaxW * uCh, 354, 58, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.44,
          a: tChebBar * a2,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{50{,}000}`, barX0 + barMaxW + 26, 354, 29, 'formula', {
          align: 'left',
          a: tChebBar * a2,
          glow: 10,
        });
      }

      // CLT 9,604 Emerald Bar (y = 486, EXACT 234.34px = 19.2%!)
      if (tCltBar > 0.005) {
        const uCl = ease(tCltBar);
        const wClt = barMaxW * (9604 / 50000); // 234.34 px
        safeText(g, 'CLT', barX0 - 24, 486, 26, 'anchor', {
          color: P.green,
          align: 'right',
          a: tCltBar * a2,
          weight: 700,
        });
        drawPolyBar(g, barX0, barX0 + wClt * uCl, 486, 58, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.52,
          a: tCltBar * a2,
          glow: 14,
        });
        g.tex(`\\textcolor{${P.green}}{9{,}604}`, barX0 + wClt + 24, 486, 30, 'formula', {
          align: 'left',
          a: tCltBar * a2,
          glow: 12,
        });

        // Dramatic golden slash compression arrow + >5x cheaper savings readout in wide open space right of 9,604 bar!
        if (tSlash > 0.008) {
          const uSl = ease(tSlash);
          const sStart = barX0 + barMaxW;
          const sEnd = barX0 + wClt + 148;
          g.line([sStart, 444, mix(sStart, sEnd, uSl), 444], P.gold, 3.2, uSl * a2, true, true, false, 12);
        }
        if (tFivefold > 0.005) {
          const u5 = ease(tFivefold);
          const sEnd = barX0 + wClt + 148;
          const midSav = (sEnd + barX0 + barMaxW) * 0.5;
          drawCheckMark(g, midSav - 216, 496, 18, P.green, {st: 3.0, a: u5 * a2, glow: 10});
          g.tex(
            `\\textcolor{${P.gold}}{19.2\\%\\text{ width}} \\;\\cdot\\; \\textcolor{${P.green}}{> 5\\times \\text{ cheaper}}`,
            midSav + 20,
            496,
            28,
            'formula',
            {color: P.white, a: clamp(tFivefold * 1.4) * a2, write: tFivefold, glow: 12},
          );
        }
      }

      // ---- LOWER WHY-IT-WINS MINIATURES (y = 656..836): 3-Spike vs Bell ----
      if (tThreeSpike > 0.005 || tBellMini > 0.005) {
        g.line([960, 650, 960, 838], P.axis, 1.3, Math.max(tThreeSpike, tBellMini) * a2 * 0.45, false, false, true);
      }

      // Left Miniature: Chebyshev's Bizarre 3-Spike Distribution (SEG 08)
      if (tThreeSpike > 0.005) {
        const aSp = ease(tThreeSpike) * a2;
        const axSp = createAxes2D({
          x0: 156,
          x1: 516,
          y0: 814,
          y1: 682,
          xRange: [-3, 3],
          yRange: [0, 1],
        });
        g.line([axSp.x0, axSp.y0, axSp.x1 + 24, axSp.y0], P.gloss, 1.8, aSp * 0.85, true, false);
        const spikes: readonly [number, number][] = [
          [-2.2, 0.34],
          [0, 0.86],
          [2.2, 0.34],
        ];
        spikes.forEach(([sx, sh]) => {
          const px = axSp.px(sx);
          const py = axSp.py(sh * aSp);
          g.line([px, axSp.y0, px, py], P.coral, 3.8, aSp, false, true, false, 10);
          drawGlowDot(g, px, py, 5.2, P.coral, {a: aSp, glow: 12});
        });
        safeText(g, 'Guards Bizarre 3-Spike Laws', 562, 738, 22, 'anchor', {
          color: P.coral,
          align: 'left',
          a: aSp,
          weight: 700,
        });
        safeText(g, 'Distribution-free worst case', 562, 774, 20, 'gloss', {
          color: P.gloss,
          align: 'left',
          a: aSp * 0.85,
        });
      }

      // Right Miniature: CLT Smooth Emerald Bell of Summed Bernoullis (SEG 09)
      if (tBellMini > 0.005) {
        const aBl = ease(tBellMini) * a2;
        const axBl = createAxes2D({
          x0: 1018,
          x1: 1378,
          y0: 814,
          y1: 682,
          xRange: [-3.2, 3.2],
          yRange: [0, 0.44],
        });
        g.line([axBl.x0, axBl.y0, axBl.x1 + 24, axBl.y0], P.gloss, 1.8, aBl * 0.85, true, false);
        drawShadedArea(g, axBl, (x) => normalPdf(x, 0, 1), -3.1, 3.1, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.28,
          a: aBl,
          steps: 56,
        });
        drawCurve2D(g, axBl, (x) => normalPdf(x, 0, 1), {
          xMin: -3.1,
          xMax: 3.1,
          color: P.green,
          st: 3.4,
          a: aBl,
          t: tBellMini,
          glow: 10,
          steps: 64,
        });
        safeText(g, 'Sum of Bernoullis is Bell', 1424, 738, 22, 'anchor', {
          color: P.green,
          align: 'left',
          a: aBl,
          weight: 700,
        });
        safeText(g, 'Rapid Gaussian tail decay', 1424, 774, 20, 'gloss', {
          color: P.gloss,
          align: 'left',
          a: aBl * 0.85,
        });
      }
    }
  },

  // =========================================================================
  // s29: Newspaper ±3% Mystery Solved (9,604 / 9 = 1,067 Voters!)
  // frames=4195, speechFrames=4156, all animations settle <= 4075 (120f calm hold!)
  // =========================================================================
  s29_newspaper_three_percent_mystery_solved: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ALL settle <= 4075!)
    const tNewsBand = onAt(b, 589, 72); // SEG 02: "one[589] thousand[625] to[655] twelve[671] hundred[685]"
    const tBracket1 = onAt(b, 856, 72); // SEG 03: "accuracy[856] ... plus or minus three percent"
    const tCheb5556 = onAt(b, 1046, 72); // SEG 03: "Chebyshev[1046] ... five thousand five fifty six[1175]"
    const tClt9604 = onAt(b, 1555, 66); // SEG 04: "CLT[1555] formula[1583]"
    const tGenRule = onAt(b, 1778, 84); // SEG 05: "2 epsilon sqrt(n) = 1.96"
    const tInvSq = onAt(b, 2245, 84); // SEG 06: "scales inversely with epsilon squared: (1.96 / 2 eps)^2"
    const tWiden3x = onAt(b, 2611, 96); // SEG 07: "Tripling[2611] tolerance epsilon from 1% to 3%"
    const tDiv9 = onAt(b, 2914, 72); // SEG 07: "three[2914] squared[2933] namely[2978] nine[2989]"
    const tStartBar3 = onAt(b, 3084, 54); // SEG 08: "Divide 9,604 by nine"
    const tCompress = onAt(b, 3168, 128); // SEG 08: exact 9x compression finishes right at 3296 ("one thousand sixty seven")!
    const tPop1067 = onAt(b, 3296, 66); // SEG 08: "one[3296] thousand[3309] sixty[3344] seven[3365]"
    const tNewsMatch = onAt(b, 3580, 72); // SEG 09: "matches[3580] the front page of the daily newspaper"
    const tCltQuiet = onAt(b, 4009, 66); // SEG 10: "CLT[4009] working quietly" (settles 4075 <= 4129!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Newspaper Poll Mystery  ·  Solved', 960, 52, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-LEFT STAGE (x = 120..860, y = 118..348): WIDENING GOLDEN ACCURACY BRACKET ----
    if (tBracket1 > 0.005) {
      const aBr = ease(tBracket1);
      const uW = ease(tWiden3x);
      const axTol = createAxes2D({
        x0: 140,
        x1: 820,
        y0: 234,
        y1: 148,
        xRange: [-4.2, 4.2],
        yRange: [0, 1],
      });
      safeText(g, 'Accuracy Margin', 480, 132, 23, 'anchor', {color: P.gold, a: aBr, weight: 700});
      drawCleanAxes(g, axTol, {
        a: aBr * 0.85,
        xTicks: [-3, -1, 0, 1, 3],
        xFmt: (v) => (v === 0 ? 'f' : `${v > 0 ? '+' : ''}${v}%`),
        showY: false,
        xTipExtra: 26,
      });

      // Live golden tolerance bracket widening EXACTLY 3x from [-1%, +1%] -> [-3%, +3%]!
      const epsLive = mix(1.0, 3.0, uW);
      const xL = axTol.px(-epsLive);
      const xR = axTol.px(epsLive);
      drawQuadFill(g, xL, 174, xR - xL, 58, P.gold, {fillAlpha: 0.2, a: aBr});
      g.line([xL, 174, xL, 234], P.gold, 3.4, aBr, false, true, false, 12);
      g.line([xR, 174, xR, 234], P.gold, 3.4, aBr, false, true, false, 12);
      drawCaliper(g, xL, xR, 174, P.gold, {a: aBr, t: tBracket1, jawH: 10, glow: 12});

      const [e1Out, e3In] = phaseSwap(tWiden3x);
      if (e1Out > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\epsilon = \\pm 1\\%}`, 480, 306, 27, 'formula', {a: aBr * e1Out, glow: 10});
      }
      if (e3In > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\epsilon = \\pm 3\\%} \\quad (\\textcolor{${P.cyan}}{3\\times\\text{ wider}})`, 480, 306, 27, 'formula', {
          color: P.white,
          a: e3In,
          glow: 12,
        });
      }
    }

    // ---- UPPER-RIGHT STAGE (x = 920..1820, y = 118..348): INVERSE-SQUARE SCALING LAW ----
    if (tGenRule > 0.005) {
      g.line([892, 124, 892, 344], P.axis, 1.4, tGenRule * 0.48, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{2\\epsilon\\sqrt{n}} = \\textcolor{${P.gold}}{1.96}`, 1368, 150, 34, 'formula', {
        color: P.white,
        a: clamp(tGenRule * 1.4),
        write: tGenRule,
        glow: 12,
      });
    }
    if (tInvSq > 0.005) {
      g.tex(
        `n = \\left(\\frac{1.96}{2\\textcolor{${P.gold}}{\\epsilon}}\\right)^2 \\;\\propto\\; \\frac{1}{\\textcolor{${P.gold}}{\\epsilon^2}}`,
        1368,
        234,
        33,
        'formula',
        {color: P.white, a: clamp(tInvSq * 1.4), write: tInvSq, glow: 12},
      );
    }
    if (tDiv9 > 0.005) {
      g.tex(
        `\\epsilon \\times 3 \\quad\\implies\\quad n \\div 3^2 = n \\div \\textcolor{${P.green}}{9}`,
        1368,
        318,
        30,
        'formula',
        {color: P.white, a: clamp(tDiv9 * 1.4), write: tDiv9, glow: 12},
      );
    }

    // Horizontal hairline above main proportional arena
    g.line([120, 376, 1800, 376], P.axis, 1.4, Math.max(intro * 0.4, tNewsBand) * 0.5, false, false, true);

    // ---- MAIN 1:1 PROPORTIONAL BAR ARENA (0 .. 10,000 voters across x = 276..1776 = 1500px!) ----
    const barX0 = 276;
    const barSpan = 1500; // EXACT 0.15 px per voter!
    const vToX = (voters: number) => barX0 + (voters / 10000) * barSpan;
    const axisY = 746;

    const axV = createAxes2D({
      x0: barX0,
      x1: barX0 + barSpan,
      y0: axisY,
      y1: 416,
      xRange: [0, 10000],
      yRange: [0, 1],
    });
    drawCleanAxes(g, axV, {
      a: Math.max(intro * 0.5, tNewsBand) * 0.9,
      xTicks: [0, 1000, 2000, 4000, 6000, 8000, 10000],
      xFmt: (v) => (v === 0 ? '0' : `${v / 1000}k`),
      showY: false,
      xTipExtra: 28,
    });

    // Vertical Cyan Target Band: Real-World Newspaper Polls [1,000 .. 1,200] (EXACT 1:1!)
    if (tNewsBand > 0.005) {
      const aNb = ease(tNewsBand);
      const nX0 = vToX(1000); // 426
      const nX1 = vToX(1200); // 456
      const matchBoost = ease(tNewsMatch);
      drawQuadFill(g, nX0, 424, nX1 - nX0, axisY - 424, P.cyan, {
        fill2: P.green,
        fillAlpha: mix(0.24, 0.44, matchBoost),
        a: aNb,
      });
      g.line([nX0, 424, nX0, axisY], P.cyan, mix(1.6, 2.6, matchBoost), aNb * 0.86, false, false, true);
      g.line([nX1, 424, nX1, axisY], P.cyan, mix(1.6, 2.6, matchBoost), aNb * 0.86, false, false, true);

      // Newspaper Band Header & Callout Arc (top of band, clear of all bars!)
      safeText(g, 'Newspaper Polls: 1,000–1,200', 558, 406, 22, 'anchor', {
        color: P.cyan,
        align: 'left',
        a: aNb,
        weight: 700,
      });
      drawCalloutArc(g, [548, 406], [nX1 + 4, 434], {
        bend: -0.18,
        color: P.cyan,
        st: 2.0,
        a: aNb * 0.9,
        t: tNewsBand,
        glow: 8,
      });
    }

    // Row 1 (y = 486): Chebyshev ±3% Coral Bar = 5,556 voters (EXACT 833.4 px!)
    if (tCheb5556 > 0.005) {
      const uC = ease(tCheb5556);
      const xEnd = mix(barX0, vToX(5556), uC);
      g.tex(`\\text{Chebyshev } (\\pm 3\\%)`, barX0 - 22, 486, 21, 'formula', {
        color: P.coral,
        align: 'right',
        a: tCheb5556,
      });
      drawPolyBar(g, barX0, xEnd, 486, 48, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.44,
        a: tCheb5556,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.coral}}{5{,}556}`, vToX(5556) + 22, 486, 27, 'formula', {
        align: 'left',
        a: tCheb5556,
        glow: 8,
      });
    }

    // Row 2 (y = 584): CLT ±1% Reference Bar = 9,604 voters (EXACT 1440.6 px!)
    if (tClt9604 > 0.005) {
      const u96 = ease(tClt9604);
      const xEnd = mix(barX0, vToX(9604), u96);
      g.tex(`\\text{CLT } (\\pm 1\\%)`, barX0 - 22, 584, 22, 'formula', {
        color: P.gloss,
        align: 'right',
        a: tClt9604,
      });
      drawPolyBar(g, barX0, xEnd, 584, 46, P.cyan, {
        fill2: P.blue,
        fillAlpha: mix(0.42, 0.24, ease(tCompress)),
        a: tClt9604,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{9{,}604}`, vToX(9604) + 18, 584, 26, 'formula', {
        align: 'left',
        a: tClt9604,
        glow: 8,
      });
    }

    // Row 3 (y = 682): CLT ±3% Live Compression Bar: 9,604 -> 1,067 (EXACT 1:1 9x collapse into [1000..1200]!)
    if (tStartBar3 > 0.005) {
      const a3 = ease(tStartBar3);
      const uCmp = ease(tCompress);
      const liveVoters = mix(9604, 1067, uCmp);
      const xLive = vToX(liveVoters); // finishes at 436.05 — SMACK IN THE MIDDLE of [426..456]!

      g.tex(`\\textcolor{${P.green}}{\\text{CLT } (\\pm 3\\%)}`, barX0 - 22, 682, 23, 'formula', {
        align: 'right',
        a: a3,
        glow: 10,
      });
      drawPolyBar(g, barX0, xLive, 682, 54, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.56,
        a: a3,
        glow: 14,
      });

      // Live compression sweep trail + golden ÷9 arrow
      if (uCmp > 0.02) {
        const x9604 = vToX(9604);
        g.line([x9604, 636, mix(x9604, xLive + 24, uCmp), 636], P.gold, 2.8, a3 * uCmp, true, true, false, 10);
      }

      // Dynamic counter during collapse -> clean phaseSwap to exact 9604 / 9 = 1,067 verdict!
      const [liveOut, verdictIn] = phaseSwap(tPop1067);
      if (liveOut > 0.008) {
        g.tex(
          `\\text{${Math.round(liveVoters).toLocaleString('en-US')}}`,
          Math.min(1680, xLive + 24),
          682,
          27,
          'formula',
          {color: P.gold, align: 'left', a: a3 * liveOut, glow: 10},
        );
      }
      if (verdictIn > 0.008) {
        drawGlowDot(g, vToX(1067), 682, 7.5, P.gold, {a: verdictIn, glow: 16});
        drawRing(g, vToX(1067), 682, 16, P.green, {st: 2.4, a: verdictIn, glow: 12});
        g.tex(
          `\\frac{9{,}604}{9} \\approx \\textcolor{${P.green}}{1{,}067\\text{ voters}}`,
          500,
          682,
          31,
          'formula',
          {color: P.white, align: 'left', a: verdictIn, glow: 14},
        );
      }

      // Direct Match Checkmark Badge right of 1,067 verdict (SEG 09)
      if (tNewsMatch > 0.008) {
        const uM = ease(tNewsMatch);
        drawCheckMark(g, 990, 682, 19, P.green, {st: 3.0, a: uM, glow: 12});
        safeText(g, 'Exact Real-World Match', 1026, 682, 25, 'anchor', {
          color: P.green,
          align: 'left',
          a: uM,
          weight: 700,
        });
      }
    }

    // Bottom quiet CLT takeaway line (SEG 10, y = 826 << 885!)
    if (tCltQuiet > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\pm 3\\%} \\text{ at } 95\\% \\text{ confidence} \\;\\iff\\; \\textcolor{${P.green}}{n \\approx 1{,}067} \\text{ via CLT}`,
        960,
        826,
        29,
        'formula',
        {color: P.white, a: clamp(tCltQuiet * 1.4), write: tCltQuiet, glow: 12},
      );
    }
  },

  // =========================================================================
  // s30: Two Canonical Modes of the CLT (Dual-Track Hairline-Split Compass)
  // frames=3716, speechFrames=3677, all animations settle <= 3548 (168f calm hold!)
  // =========================================================================
  s30_two_modes_of_clt: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ALL settle <= 3548!)
    const tTwoModes = onAt(b, 713, 66); // SEG 02: "one of two canonical modes"
    const tFwdHdr = onAt(b, 934, 66); // SEG 03: "Forward Calculation"
    const tFwdN = onAt(b, 1265, 60); // SEG 04: "sample size n and cutoff given upfront"
    const tFwdZ = onAt(b, 1648, 60); // SEG 05: "standardize into z"
    const tFwdPhi = onAt(b, 1752, 60); // SEG 05: "read Phi of z"
    const tFwdProb = onAt(b, 1840, 60); // SEG 05: "obtain a probability" + 10,000 -> 4.56%
    const tBwdHdr = onAt(b, 1962, 66); // SEG 06: "Backward Design"
    const tBwdRisk = onAt(b, 2381, 60); // SEG 07: "target reliability or max error risk upfront"
    const tBwdInv = onAt(b, 2608, 60); // SEG 08: "invert normal table"
    const tBwdZstar = onAt(b, 2695, 60); // SEG 08: "find critical z*"
    const tBwdSolveN = onAt(b, 2917, 60); // SEG 08: "solve for n" + 5% -> 1.96 -> 9,604
    const tSumFwd = onAt(b, 3023, 54); // SEG 09: "Forward finds risk from size"
    const tSumBwd = onAt(b, 3176, 54); // SEG 09: "backward designs size from risk"
    const tMasterBoth = onAt(b, 3476, 72); // SEG 10: "CLT engineering calculation" (settles 3548 <= 3650!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Two Canonical Modes of the CLT', 960, 52, 35, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- CENTER ARCHITECTURAL HAIRLINE SPINE (y = 466, ZERO boxes!) ----
    if (tTwoModes > 0.005) {
      const uSp = ease(tTwoModes);
      g.line([mix(960, 112, uSp), 466, mix(960, 1808, uSp), 466], P.gloss, 1.8, tTwoModes * 0.65, false, false, false, 6);
    }

    // Four symmetrically aligned column centers for both tracks
    const colX = [278, 732, 1188, 1642] as const;
    const nodeR = 46;

    // Helper for sleek compass node (luminous concentric ring + glow dot + label, ZERO g.rect()!)
    const drawTrackNode = (
      cx: number,
      cy: number,
      col: string,
      latex: string,
      caption: string,
      tIn: number,
      boost = 0,
    ) => {
      if (tIn <= 0.005) return;
      const u = ease(tIn);
      const r = mix(34, nodeR, u);
      drawRing(g, cx, cy, r, col, {st: mix(2.6, 3.6, boost), a: u, glow: mix(10, 16, boost)});
      drawRing(g, cx, cy, r + 9, col, {st: 1.1, a: u * mix(0.32, 0.58, boost), glow: 6});
      g.tex(latex, cx, cy, 30, 'formula', {color: col, a: u, glow: mix(8, 14, boost)});
      safeText(g, caption, cx, cy + 74, 22, 'anchor', {color: P.white, a: u * 0.94, weight: 700});
    };

    const drawFlowLink = (
      xFrom: number,
      xTo: number,
      cy: number,
      col: string,
      opLatex: string,
      tIn: number,
    ) => {
      if (tIn <= 0.005) return;
      const u = ease(tIn);
      const xA = xFrom + nodeR + 18;
      const xB = xTo - nodeR - 18;
      g.line([xA, cy, mix(xA, xB, u), cy], col, 3.0, u * 0.92, true, true, false, 10);
      g.tex(opLatex, (xA + xB) * 0.5, cy - 30, 21, 'formula', {color: P.gloss, a: u * 0.92});
    };

    // =========================================================================
    // TOP TRACK (y = 252): FORWARD MODE (Known n -> z -> Phi(z) -> Probability)
    // =========================================================================
    const yTop = 252;
    if (tFwdHdr > 0.005) {
      safeText(g, 'Mode I  ·  Forward Mode', 124, 134, 26, 'anchor', {
        color: P.cyan,
        align: 'left',
        a: tFwdHdr,
        weight: 700,
      });
    }
    if (tSumFwd > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{\\text{Size}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\text{Risk}}`, 1796, 134, 25, 'formula', {
        align: 'right',
        a: clamp(tSumFwd * 1.4),
        write: tSumFwd,
        glow: 10,
      });
    }

    const fwdBoost = ease(tSumFwd);
    drawTrackNode(colX[0], yTop, P.cyan, `n`, 'Known Size', tFwdN, fwdBoost);
    drawFlowLink(colX[0], colX[1], yTop, P.gold, `\\text{standardize}`, tFwdZ);
    drawTrackNode(colX[1], yTop, P.gold, `z`, 'Standard Score', tFwdZ, fwdBoost);
    drawFlowLink(colX[1], colX[2], yTop, P.green, `\\text{table}`, tFwdPhi);
    drawTrackNode(colX[2], yTop, P.green, `\\Phi(z)`, 'Normal CDF', tFwdPhi, fwdBoost);
    drawFlowLink(colX[2], colX[3], yTop, P.green, `\\text{tail}`, tFwdProb);
    drawTrackNode(colX[3], yTop, P.green, `P`, 'Probability', tFwdProb, fwdBoost);

    // Concrete Forward Example Line (y = 408)
    if (tFwdProb > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{10{,}000} \\;\\longmapsto\\; \\textcolor{${P.gold}}{z = 2} \\;\\longmapsto\\; \\textcolor{${P.green}}{\\Phi(2) = 0.9772} \\;\\longmapsto\\; \\textcolor{${P.green}}{4.56\\%}`,
        960,
        408,
        28,
        'formula',
        {color: P.white, a: clamp(tFwdProb * 1.4), write: tFwdProb, glow: 12},
      );
    }

    // =========================================================================
    // BOTTOM TRACK (y = 618): BACKWARD MODE (Target P -> Phi^-1 -> z* -> Sample Size n)
    // =========================================================================
    const yBot = 618;
    if (tBwdHdr > 0.005) {
      safeText(g, 'Mode II  ·  Backward Mode', 124, 512, 26, 'anchor', {
        color: P.gold,
        align: 'left',
        a: tBwdHdr,
        weight: 700,
      });
    }
    if (tSumBwd > 0.005) {
      g.tex(`\\textcolor{${P.coral}}{\\text{Risk}} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\text{Size}}`, 1796, 512, 25, 'formula', {
        align: 'right',
        a: clamp(tSumBwd * 1.4),
        write: tSumBwd,
        glow: 10,
      });
    }

    const bwdBoost = ease(tSumBwd);
    drawTrackNode(colX[0], yBot, P.coral, `\\alpha`, 'Target Risk', tBwdRisk, bwdBoost);
    drawFlowLink(colX[0], colX[1], yBot, P.purple, `\\text{invert}`, tBwdInv);
    drawTrackNode(colX[1], yBot, P.purple, `\\Phi^{-1}`, 'Reverse Table', tBwdInv, bwdBoost);
    drawFlowLink(colX[1], colX[2], yBot, P.gold, `\\text{read}`, tBwdZstar);
    drawTrackNode(colX[2], yBot, P.gold, `z^*`, 'Critical Value', tBwdZstar, bwdBoost);
    drawFlowLink(colX[2], colX[3], yBot, P.cyan, `\\text{solve}`, tBwdSolveN);
    drawTrackNode(colX[3], yBot, P.cyan, `n`, 'Sample Size', tBwdSolveN, bwdBoost);

    // Concrete Backward Example Line (y = 770)
    if (tBwdSolveN > 0.005) {
      g.tex(
        `\\textcolor{${P.coral}}{5\\%} \\;\\longmapsto\\; \\textcolor{${P.purple}}{\\Phi^{-1}(0.975)} \\;\\longmapsto\\; \\textcolor{${P.gold}}{z^* = 1.96} \\;\\longmapsto\\; \\textcolor{${P.cyan}}{n = 9{,}604}`,
        960,
        770,
        28,
        'formula',
        {color: P.white, a: clamp(tBwdSolveN * 1.4), write: tBwdSolveN, glow: 12},
      );
    }

    // Final synthesis golden rail at bottom (SEG 10, y = 834 << 885!)
    if (tMasterBoth > 0.005) {
      const uM = ease(tMasterBoth);
      g.line([280, 810, mix(280, 1640, uM), 810], P.gold, 1.4, uM * 0.62, false, false, false, 8);
      safeText(g, 'Dual CLT Workflow  ·  Risk & Design', 960, 842, 23, 'anchor', {
        color: P.gold,
        a: uM,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s31: Gateway to the General Binomial Distribution (Bernoulli(p) -> Binomial(n,p) -> N(0,1))
  // frames=3962, speechFrames=3923, all animations settle <= 3821 (141f calm hold!)
  // =========================================================================
  s31_binomial_gateway_transition: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-clock anchors from act4_sheet.txt (ZERO "Act 5"/"Next:" bumpers, ALL settle <= 3821!)
    const tBernF = onAt(b, 499, 72); // SEG 02: "X_i independent Bernoulli with success prob f"
    const tSumSn = onAt(b, 996, 72); // SEG 03: "Adding n copies produces S_n, a binomial"
    const tMorphP = onAt(b, 1170, 72); // SEG 03: "parameters n and p" (morphs f -> p!)
    const tHistIn = onAt(b, 1344, 78); // SEG 04: "CLT applies directly to every binomial with fixed p"
    const tMean = onAt(b, 1874, 72); // SEG 06: "mean of binomial S_n equals np"
    const tVar = onAt(b, 2112, 72); // SEG 07: "variance equals np(1 - p)"
    const tStd = onAt(b, 2323, 72); // SEG 07: "standard deviation is sqrt(np(1 - p))"
    const tZn = onAt(b, 2646, 96); // SEG 08: "Z_n = (S_n - np) / sqrt(np(1 - p))"
    const tGrowN = onAt(b, 3124, 150); // SEG 09: "As n grows..." morphs Binomial(12,0.4) -> Binomial(40,0.4)
    const tBellLock = onAt(b, 3268, 84); // SEG 09: "converges cleanly to standard normal CDF Phi"
    const tPhiGlow = onAt(b, 3446, 54); // SEG 09: "Phi[3446]"
    const tIntegers = onAt(b, 3595, 60); // SEG 10: "strictly integer values"
    const tHalfHint = onAt(b, 3755, 66); // SEG 10: "half unit trick" (settles 3821 <= 3896!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Generalizing to the Binomial Distribution', 960, 52, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- TOP LIVING STREAM: CYAN BERNOULLI(f -> p) PULSES SUMMING INTO S_n ----
    if (tBernF > 0.005) {
      const aStream = ease(tBernF);
      const bits = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1];
      const sx0 = 176;
      const sxStep = 86;
      const sy = 186;

      // Label above Bernoulli stream smoothly phaseSwaps f -> p at SEG 03!
      const [fOut, pIn] = phaseSwap(tMorphP);
      if (fOut > 0.008) {
        g.tex(
          `X_i \\sim \\mathrm{Bernoulli}(\\textcolor{${P.cyan}}{f}) \\quad (\\text{independent voters})`,
          648,
          122,
          25,
          'formula',
          {color: P.white, a: aStream * fOut, glow: 8},
        );
      }
      if (pIn > 0.008) {
        g.tex(
          `X_i \\sim \\mathrm{Bernoulli}(\\textcolor{${P.cyan}}{p}) \\quad (\\text{general success prob})`,
          648,
          122,
          25,
          'formula',
          {color: P.white, a: pIn, glow: 10},
        );
      }

      // Deterministic Bernoulli coin pulses (0 = hollow ring, 1 = glowing cyan pulse)
      bits.forEach((bit, idx) => {
        const px = sx0 + idx * sxStep;
        const pAnim = ease(clamp(tBernF * 1.45 - idx * 0.035));
        if (pAnim <= 0.008) return;
        if (bit === 1) {
          drawRing(g, px, sy, 22, P.cyan, {st: 2.4, a: pAnim * 0.92, glow: 10});
          drawGlowDot(g, px, sy, 14, P.cyan, {a: pAnim * 0.34, glow: 12, coreRatio: 0});
          safeText(g, '1', px, sy, 21, 'number', {color: P.white, a: pAnim, font: 'mono', weight: 700});
        } else {
          drawRing(g, px, sy, 20, P.axis, {st: 1.8, a: pAnim * 0.72, glow: 0});
          safeText(g, '0', px, sy, 20, 'number', {color: P.gloss, a: pAnim * 0.78, font: 'mono'});
        }
        // Flowing connection rail toward Summation Prism when S_n activates (SEG 03)
        if (tSumSn > 0.008 && idx < bits.length - 1) {
          g.line([px + 24, sy, px + sxStep - 24, sy], P.cyan, 1.5, ease(tSumSn) * 0.45, false, false, false, 4);
        }
      });

      // Summation Prism & S_n ~ Binomial(n, p) right of stream (SEG 03)
      if (tSumSn > 0.008) {
        const uS = ease(tSumSn);
        const prismX = 1280;
        g.line([sx0 + (bits.length - 1) * sxStep + 28, sy, mix(sx0 + (bits.length - 1) * sxStep + 28, prismX - 44, uS), sy], P.cyan, 2.8, uS, true, true, false, 10);
        drawRing(g, prismX, sy, 34, P.gold, {st: 2.8, a: uS, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{\\Sigma}`, prismX, sy, 32, 'formula', {a: uS, glow: 10});
        g.line([prismX + 40, sy, mix(prismX + 40, 1404, uS), sy], P.gold, 2.8, uS, true, true, false, 10);

        const [snOnlyOut, binomIn] = phaseSwap(tMorphP);
        if (snOnlyOut > 0.008) {
          g.tex(`S_n = \\sum_{i=1}^n X_i`, 1612, sy, 28, 'formula', {
            color: P.cyan,
            a: uS * snOnlyOut,
            glow: 10,
          });
        }
        if (binomIn > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{S_n \\sim \\mathrm{Binomial}(n, p)}`, 1612, sy, 27, 'formula', {
            a: binomIn,
            glow: 12,
          });
        }
      }
    }

    // Horizontal hairline separating stream from lower analytical theater
    if (tHistIn > 0.005) {
      g.line([112, 260, 1808, 260], P.axis, 1.4, tHistIn * 0.48, false, false, true);
    }

    // ---- LOWER-LEFT STAGE (x = 120..1040, y = 292..834): EXACT BINOMIAL(n, p) -> N(0, 1) ----
    if (tHistIn > 0.005) {
      const aH = ease(tHistIn);
      const ax = createAxes2D({
        x0: 136,
        x1: 1018,
        y0: 710,
        y1: 334,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.48],
      });
      drawCleanAxes(g, ax, {
        a: aH * 0.9,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        showY: false,
        xTipExtra: 28,
      });
      g.tex(`z`, ax.x1 + 44, ax.y0, 24, 'formula', {color: P.gloss, a: aH * 0.9});

      // Stage caption cleanly above left plot (y = 304)
      const [n12Out, n40In] = phaseSwap(tGrowN);
      if (n12Out > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{\\mathrm{Binomial}(n = 12,\\; p = 0.4)}`, 578, 304, 24, 'formula', {
          a: aH * n12Out,
          glow: 8,
        });
      }
      if (n40In > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\mathrm{Binomial}(n = 40,\\; p = 0.4)} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`,
          578,
          304,
          24,
          'formula',
          {color: P.white, a: n40In, glow: 10},
        );
      }

      // Smooth crossfade from n=12 bars -> n=40 bars (ZERO ternary snaps!)
      const [b12A, b40A] = crossfade(tGrowN);
      if (b12A > 0.008) {
        drawStdBinomBars(g, ax, 12, 0.4, BINOM_12_P4, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.34,
          st: 1.8,
          a: aH * b12A,
          glow: 6,
        });
      }
      if (b40A > 0.008) {
        drawStdBinomBars(g, ax, 40, 0.4, BINOM_40_P4, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.32,
          st: 1.5,
          a: aH * b40A,
          glow: 6,
          highlightK: 17, // k = 17 -> z = (17 - 16) / sqrt(9.6) = +0.323
          highlightT: tHalfHint,
          highlightColor: P.gold,
        });
      }

      // Standard Normal Bell N(0, 1) locks over the Binomial bars (SEG 09)
      if (tBellLock > 0.008) {
        const aBell = ease(tBellLock);
        drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
          xMin: -3.35,
          xMax: 3.35,
          color: P.green,
          st: 4.0,
          a: aBell,
          t: tBellLock,
          glow: 14,
          steps: 100,
        });
      }
      if (tPhiGlow > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)\\; /\\; \\Phi}`, ax.px(-2.22), ax.py(0.36), 25, 'formula', {
          a: ease(tPhiGlow),
          glow: 12,
        });
      }

      // Discrete Integer Tick Dots along axis base (SEG 10: "strictly integer values")
      if (tIntegers > 0.008) {
        const aInt = ease(tIntegers);
        const mu40 = 16;
        const sig40 = Math.sqrt(9.6);
        for (let k = 8; k <= 24; k++) {
          const zk = (k - mu40) / sig40;
          if (zk < -3.2 || zk > 3.2) continue;
          drawGlowDot(g, ax.px(zk), ax.y0, 3.6, P.cyan, {a: aInt * 0.9, glow: 6});
        }
        g.tex(`S_n \\in \\{0, 1, 2, \\dots, n\\}`, 578, 796, 25, 'formula', {
          color: P.cyan,
          a: aInt,
          glow: 8,
        });
      }

      // Pure Geometric ±1/2 Unit Window Hint around highlighted bar k = 17 (SEG 10, ZERO "Act 5"/"Next:" text!)
      if (tHalfHint > 0.008) {
        const uHalf = ease(tHalfHint);
        const mu40 = 16;
        const sig40 = Math.sqrt(9.6);
        const zL = (16.5 - mu40) / sig40;
        const zR = (17.5 - mu40) / sig40;
        const xL = ax.px(zL);
        const xR = ax.px(zR);
        const yBarTop = ax.py(BINOM_40_P4[17] * sig40);
        drawCaliper(g, xL, xR, yBarTop - 20, P.gold, {a: uHalf, t: tHalfHint, jawH: 8, st: 2.4, glow: 12});
        drawCalloutArc(g, [ax.px(1.65), ax.py(0.42)], [(xL + xR) * 0.5 + 8, yBarTop - 26], {
          bend: -0.18,
          color: P.gold,
          st: 2.2,
          a: uHalf,
          t: tHalfHint,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.gold}}{\\pm \\tfrac{1}{2}\\text{ unit window}}`, ax.px(2.15), ax.py(0.44), 23, 'formula', {
          a: uHalf,
          glow: 12,
        });
      }
    }

    // ---- LOWER-RIGHT STAGE (x = 1110..1856): EXACT MOMENTS & Z_n STANDARDIZATION ----
    if (tMean > 0.005) {
      g.line([1096, 286, 1096, 830], P.axis, 1.4, tMean * 0.48, false, false, true);

      // Row 1: Mean (y = 344)
      g.tex(`\\mathbb{E}[S_n] = \\textcolor{${P.cyan}}{np}`, 1474, 344, 34, 'formula', {
        color: P.white,
        a: clamp(tMean * 1.4),
        write: tMean,
        glow: 12,
      });
    }

    if (tVar > 0.005) {
      // Row 2: Variance (y = 432)
      g.tex(`\\operatorname{var}(S_n) = \\textcolor{${P.gold}}{np(1 - p)}`, 1474, 432, 34, 'formula', {
        color: P.white,
        a: clamp(tVar * 1.4),
        write: tVar,
        glow: 12,
      });
    }

    if (tStd > 0.005) {
      // Row 3: Standard Deviation (y = 522)
      g.tex(`\\sigma_{S_n} = \\textcolor{${P.gold}}{\\sqrt{np(1 - p)}}`, 1474, 522, 34, 'formula', {
        color: P.white,
        a: clamp(tStd * 1.4),
        write: tStd,
        glow: 12,
      });
    }

    if (tZn > 0.005) {
      g.line([1154, 578, 1796, 578], P.gold, 1.5, tZn * 0.56, false, false, true);
      // Row 4: Exact Standardized Z_n (y = 668)
      g.tex(
        `\\textcolor{${P.gold}}{Z_n} = \\frac{\\textcolor{${P.cyan}}{S_n} - \\textcolor{${P.cyan}}{np}}{\\textcolor{${P.gold}}{\\sqrt{np(1 - p)}}}`,
        1474,
        668,
        36,
        'formula',
        {color: P.white, a: clamp(tZn * 1.4), write: tZn, glow: 14},
      );
    }

    if (tBellLock > 0.005) {
      // Row 5: Limiting Normal Convergence Lock (y = 790)
      g.tex(
        `Z_n \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\mathcal{N}(0, 1)} \\qquad \\bigl(P(Z_n \\le c) \\to \\textcolor{${P.green}}{\\Phi(c)}\\bigr)`,
        1474,
        790,
        26,
        'formula',
        {color: P.white, a: clamp(tBellLock * 1.4), write: tBellLock, glow: 12},
      );
    }
  },

  // =========================================================================
  // s32: 300gsm Archival Cotton-Paper Plate #2 · Applied CLT Field Manual (§5.4)
  // frames=4445, speechFrames=4349
  // - STRICTLY PAPER_INK.* + ink: 'fountain' g.tex, 0 CJK, 0 g.rect()
  // - ALL motion settles STRICTLY BEFORE floor(0.65 * 4445) = 2889!
  //   (Last cue tRightBody finishes at f = 2858 < 2889 -> 60f settled shimmer = 0!)
  // =========================================================================
  s32_applied_clt_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftEx55 = onAt(b, 388, 72); // SEG 02: Example 5.5 Cargo Plane (settles 460)
    const tLeftMoments = onAt(b, 874, 72); // SEG 03: total mean 2750, sigma 129.9 (settles 946)
    const tLeftZ = onAt(b, 1350, 64); // SEG 04a: z = (3000 - 2750)/129.9 = 1.92 (settles 1414)
    const tLeftRisk = onAt(b, 1561, 64); // SEG 04b: overload risk 2.74% (settles 1625)
    const tLeftFwd = onAt(b, 1858, 60); // SEG 05a: Forward Mode rail (settles 1918)
    const tLeftBwd = onAt(b, 1980, 60); // SEG 05b: Backward Mode rail (settles 2040)
    const tRightHdr = onAt(b, 2220, 72); // SEG 06: Polling Conquest header & booktabs frame (settles 2292)
    const tRightBody = onAt(b, 2762, 96); // SEG 07..10: Polling table + watercolor z*=1.96 bell (settles 2858 < 2889!)

    // Full-frame 300gsm archival cotton-paper specimen: x in [96..1824], y in [64..856] (y=885..1080 spotless #000000!)
    const px = 96;
    const py = 64;
    const pw = 1728;
    const ph = 792;
    g.paper([px, py, pw, ph], intro, 2055);

    // Top Header & Double Booktabs Rule (matches Plate #1 s16 verbatim!)
    safeText(g, 'Plate II  ·  Applied CLT Field Manual', px + 46, py + 38, 26, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 20  ·  § 5.4', px + pw - 46, py + 38, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.92,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 66, INK.carbon, {a: intro * 0.92, double: true, seed: 801});

    // Vertical Two-Column Monograph Spine (x = 960, y = py+82 .. py+ph-74)
    if (tLeftEx55 > 0.005) {
      g.inkLine([960, py + 82, 960, py + ph - 74], INK.faintRule, {
        st: 1.4,
        a: tLeftEx55 * 0.62,
        t: tLeftEx55,
        wobble: 0.22,
        wetTip: false,
        seed: 803,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 142..938): Example 5.5 Cargo Plane + Forward & Backward Rails
    // =========================================================================
    if (tLeftEx55 > 0.005) {
      g.watercolor([px + 46, py + 82, 796, 628], INK.prussianWash, {a: tLeftEx55 * 0.06, t: tLeftEx55, seed: 809});
      safeText(g, '(I)  Example 5.5  ·  Cargo Plane', px + 62, py + 108, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftEx55,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `n = 100,\\;\\; X_i \\sim \\text{Uniform}[5, 50]\\text{ lbs}`,
        px + 824,
        py + 108,
        19,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tLeftEx55 * 1.3), write: tLeftEx55, ink: 'fountain'},
      );
    }

    // Moment Scaling Block (SEG 03)
    if (tLeftMoments > 0.005) {
      g.watercolor([px + 64, py + 136, 760, 100], INK.prussianWash, {a: tLeftMoments * 0.14, t: tLeftMoments, seed: 819});
      g.tex(
        `\\mu = 27.5,\\;\\; \\sigma^2 = 168.75 \\;\\implies\\; \\textcolor{${INK.prussian}}{\\mathbb{E}[S_{100}] = 2{,}750\\text{ lbs}}`,
        540,
        py + 166,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftMoments * 1.3), write: tLeftMoments, ink: 'fountain'},
      );
      g.tex(
        `\\operatorname{var}(S_{100}) = 16{,}875 \\;\\implies\\; \\textcolor{${INK.ochre}}{\\sigma_{S_{100}} = 129.9\\text{ lbs}}`,
        540,
        py + 210,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tLeftMoments * 1.3), write: tLeftMoments, ink: 'fountain'},
      );
    }

    // Standardization & Overload Risk Result (SEG 04a & 04b)
    if (tLeftZ > 0.005) {
      g.watercolor([px + 64, py + 252, 760, 118], INK.vermilionWash, {a: tLeftZ * 0.15, t: tLeftZ, seed: 827});
      g.tex(
        `z = \\frac{3{,}000 - 2{,}750}{129.9} \\approx \\textcolor{${INK.ochre}}{1.92}`,
        540,
        py + 288,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tLeftZ * 1.3), write: tLeftZ, ink: 'fountain'},
      );
    }
    if (tLeftRisk > 0.005) {
      g.tex(
        `P(S_{100} > 3{,}000) \\approx 1 - \\Phi(1.92) = \\textcolor{${INK.vermilion}}{2.74\\%}`,
        540,
        py + 344,
        23,
        'formula',
        {color: INK.carbon, a: clamp(tLeftRisk * 1.3), write: tLeftRisk, ink: 'fountain'},
      );
    }

    // Twin Workflow Rails: Forward Mode vs Backward Mode (SEG 05a & 05b)
    if (tLeftFwd > 0.005) {
      g.booktabsRule(px + 64, 922, py + 394, INK.faintRule, {a: tLeftFwd * 0.65, t: tLeftFwd, double: false, seed: 833});
      safeText(g, 'Two Canonical CLT Modes', px + 68, py + 422, 21, 'gloss', {
        color: INK.prussian,
        a: tLeftFwd,
        align: 'left',
        weight: 700,
      });

      // Forward Mode Rail (y = py + 452..556)
      g.watercolor([px + 64, py + 452, 760, 102], INK.emeraldWash, {a: tLeftFwd * 0.16, t: tLeftFwd, seed: 839});
      g.watercolor([px + 64, py + 452, 8, 102], INK.emerald, {a: tLeftFwd * 0.85, t: tLeftFwd, style: 'bar', seed: 841});
      safeText(g, 'Forward Mode  ·  Size to Probability', px + 88, py + 476, 20, 'gloss', {
        color: INK.emerald,
        a: tLeftFwd,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `n,\\, c \\;\\longrightarrow\\; z \\;\\xrightarrow{\\;\\Phi\\;}\\; \\textcolor{${INK.emerald}}{P} \\qquad (10{,}000 \\mapsto 4.56\\%)`,
        px + 88,
        py + 522,
        21,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tLeftFwd * 1.3), write: tLeftFwd, ink: 'fountain'},
      );
    }

    if (tLeftBwd > 0.005) {
      // Backward Mode Rail (y = py + 574..678)
      g.watercolor([px + 64, py + 574, 760, 102], INK.irisWash, {a: tLeftBwd * 0.16, t: tLeftBwd, seed: 851});
      g.watercolor([px + 64, py + 574, 8, 102], INK.iris, {a: tLeftBwd * 0.85, t: tLeftBwd, style: 'bar', seed: 853});
      safeText(g, 'Backward Mode  ·  Risk to Sample Size', px + 88, py + 598, 20, 'gloss', {
        color: INK.iris,
        a: tLeftBwd,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Risk } \\alpha \\;\\xrightarrow{\\;\\Phi^{-1}\\;}\\; \\textcolor{${INK.ochre}}{z^*} \\;\\longrightarrow\\; \\textcolor{${INK.prussian}}{n} \\qquad (5\\% \\mapsto 1.96 \\mapsto 9{,}604)`,
        px + 88,
        py + 644,
        20,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tLeftBwd * 1.3), write: tLeftBwd, ink: 'fountain'},
      );
    }

    // =========================================================================
    // RIGHT COLUMN (x = 980..1778): Polling Conquest Booktabs Table + Watercolor Bell
    // Settles 100% by f = 2858 < 2889 = floor(0.65 * 4445) -> 60f shimmer = 0!
    // =========================================================================
    const tbX0 = 998;
    const tbX1 = 1758;
    const tbTop = py + 214;
    const tbMid = py + 256;
    const tbBot = py + 398;
    const colX = [tbX0 + 88, tbX0 + 276, tbX0 + 462, tbX0 + 654];

    if (tRightHdr > 0.005) {
      g.watercolor([980, py + 82, 798, 628], INK.goldWash, {a: tRightHdr * 0.07, t: tRightHdr, seed: 857});
      safeText(g, '(II)  Polling Conquest', 996, py + 108, 22, 'gloss', {
        color: INK.ochre,
        a: tRightHdr,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\text{Worst-Case Bound:}\\;\\; \\textcolor{${INK.ochre}}{\\sigma = \\sqrt{f(1-f)} \\le \\tfrac{1}{2}}`,
        px + pw - 60,
        py + 108,
        19,
        'formula',
        {color: INK.sepia, align: 'right', a: clamp(tRightHdr * 1.3), write: tRightHdr, ink: 'fountain'},
      );

      g.watercolor([996, py + 130, 764, 68], INK.goldWash, {a: tRightHdr * 0.22, t: tRightHdr, seed: 861});
      g.tex(
        `95\\%\\text{ Rule:}\\quad \\textcolor{${INK.ochre}}{2\\epsilon\\sqrt{n} = 1.96} \\;\\implies\\; n = \\left(\\frac{0.98}{\\epsilon}\\right)^2`,
        1378,
        py + 164,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightHdr * 1.3), write: tRightHdr, ink: 'fountain'},
      );

      // Booktabs Polling Conquest Table Skeleton & Column Headers
      g.booktabsRule(tbX0, tbX1, tbTop, INK.carbon, {a: tRightHdr * 0.88, t: tRightHdr, double: false, seed: 871});
      g.booktabsRule(tbX0, tbX1, tbMid, INK.faintRule, {a: tRightHdr * 0.72, t: tRightHdr, double: false, seed: 877});
      g.booktabsRule(tbX0, tbX1, tbBot, INK.carbon, {a: tRightHdr * 0.88, t: tRightHdr, double: false, seed: 881});

      safeText(g, 'Margin', colX[0], tbTop + 21, 20, 'gloss', {color: INK.sepia, a: tRightHdr, weight: 700});
      safeText(g, 'Chebyshev', colX[1], tbTop + 21, 20, 'gloss', {color: INK.vermilion, a: tRightHdr, weight: 700});
      safeText(g, 'CLT', colX[2], tbTop + 21, 20, 'gloss', {color: INK.emerald, a: tRightHdr, weight: 700});
      safeText(g, 'Gain', colX[3], tbTop + 21, 20, 'gloss', {color: INK.ochre, a: tRightHdr, weight: 700});
    }

    // Complete Table Rows + Hand-Inked z* = 1.96 Watercolor Two-Tail Bell (settles 2858 < 2889!)
    if (tRightBody > 0.005) {
      // Soft washes behind the two comparison rows
      g.watercolor([tbX0 + 4, tbMid + 8, tbX1 - tbX0 - 8, 56], INK.prussianWash, {a: tRightBody * 0.14, t: tRightBody, seed: 889});
      g.watercolor([tbX0 + 4, tbMid + 76, tbX1 - tbX0 - 8, 56], INK.emeraldWash, {a: tRightBody * 0.16, t: tRightBody, seed: 893});

      // Row 1: ±1% Margin
      g.tex(`\\pm 1\\%`, colX[0], tbMid + 36, 20, 'formula', {color: INK.carbon, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.vermilion}}{50{,}000}`, colX[1], tbMid + 36, 20, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{9{,}604}`, colX[2], tbMid + 36, 21, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.ochre}}{5.2\\times\\text{ fewer}}`, colX[3], tbMid + 36, 19, 'formula', {a: tRightBody, ink: 'fountain'});

      // Row 2: ±3% Newspaper Standard
      g.tex(`\\pm 3\\%`, colX[0], tbMid + 104, 20, 'formula', {color: INK.carbon, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.vermilion}}{5{,}556}`, colX[1], tbMid + 104, 20, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{1{,}067}`, colX[2], tbMid + 104, 21, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.emerald}}{\\div 9\\;\\text{(News)}}`, colX[3], tbMid + 104, 19, 'formula', {a: tRightBody, ink: 'fountain'});

      // ---- HAND-INKED WATERCOLOR z* = 1.96 TWO-TAIL BELL (py + 414 .. py + 698) ----
      g.tex(
        `\\text{Critical Constant } \\textcolor{${INK.ochre}}{z^* = 1.96} \\quad (\\textcolor{${INK.emerald}}{95\\%}\\text{ Central Mass})`,
        1378,
        py + 428,
        20,
        'formula',
        {color: INK.carbon, a: tRightBody, ink: 'fountain'},
      );

      const axBell = createAxes2D({
        x0: 1036,
        x1: 1716,
        y0: py + 616,
        y1: py + 462,
        xRange: [-3.3, 3.3],
        yRange: [0, 0.44],
      });

      // Soft watercolor central emerald mass [-1.96, +1.96] + vermilion twin 0.025 outer tails!
      drawPaperBellArea(g, axBell, -1.96, 1.96, INK.emeraldWash, {fillAlpha: 0.25, a: tRightBody, steps: 48});
      drawPaperBellArea(g, axBell, -3.25, -1.96, INK.vermilionWash, {fillAlpha: 0.38, a: tRightBody, steps: 24});
      drawPaperBellArea(g, axBell, 1.96, 3.25, INK.vermilionWash, {fillAlpha: 0.38, a: tRightBody, steps: 24});

      // Fountain-pen baseline axis & center mirror tick
      g.inkLine([axBell.x0, axBell.y0, axBell.x1 + 14, axBell.y0], INK.carbon, {
        st: 1.7,
        a: tRightBody * 0.92,
        t: tRightBody,
        arrow: true,
        wobble: 0.18,
        wetTip: false,
        seed: 911,
      });

      // Hand-inked emerald normal curve
      const bellPts: Point[] = [];
      for (let i = 0; i <= 72; i++) {
        const zv = mix(-3.25, 3.25, i / 72);
        bellPts.push([axBell.px(zv), axBell.py(normalPdf(zv, 0, 1))]);
      }
      drawInkCurve(g, bellPts, INK.emerald, {st: 2.6, a: tRightBody * 0.96, t: tRightBody});

      // Hand-inked ochre vertical critical lines at -1.96 and +1.96
      const sxL = axBell.px(-1.96);
      const sxR = axBell.px(1.96);
      const syC = axBell.py(normalPdf(1.96, 0, 1));
      g.inkLine([sxL, axBell.y0, sxL, syC], INK.ochre, {st: 2.2, a: tRightBody, t: tRightBody, wobble: 0.12, wetTip: false, seed: 917});
      g.inkLine([sxR, axBell.y0, sxR, syC], INK.ochre, {st: 2.2, a: tRightBody, t: tRightBody, wobble: 0.12, wetTip: false, seed: 919});
      g.dot(sxL, syC, 3.6, INK.ochre, tRightBody);
      g.dot(sxR, syC, 3.6, INK.ochre, tRightBody);

      // Clean archival ink annotations + delicate fountain-pen pointers to vermilion tails!
      g.tex(`\\textcolor{${INK.emerald}}{95\\%}`, axBell.px(0), py + 558, 24, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.vermilion}}{0.025}`, axBell.px(-2.62), py + 540, 19, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.vermilion}}{0.025}`, axBell.px(2.62), py + 540, 19, 'formula', {a: tRightBody, ink: 'fountain'});
      g.inkBezier(
        [axBell.px(-2.58), py + 556],
        [axBell.px(-2.52), py + 584],
        [axBell.px(-2.38), py + 598],
        [axBell.px(-2.26), py + 608],
        INK.vermilion,
        {st: 1.4, a: tRightBody * 0.85, t: tRightBody, arrow: true, wobble: 0.14, wetTip: false, seed: 923},
      );
      g.inkBezier(
        [axBell.px(2.58), py + 556],
        [axBell.px(2.52), py + 584],
        [axBell.px(2.38), py + 598],
        [axBell.px(2.26), py + 608],
        INK.vermilion,
        {st: 1.4, a: tRightBody * 0.85, t: tRightBody, arrow: true, wobble: 0.14, wetTip: false, seed: 929},
      );
      g.tex(`\\textcolor{${INK.ochre}}{-1.96}`, sxL, py + 644, 18, 'formula', {a: tRightBody, ink: 'fountain'});
      g.tex(`0`, axBell.px(0), py + 644, 18, 'formula', {color: INK.sepia, a: tRightBody, ink: 'fountain'});
      g.tex(`\\textcolor{${INK.ochre}}{+1.96}`, sxR, py + 644, 18, 'formula', {a: tRightBody, ink: 'fountain'});

      g.tex(
        `\\Phi(1.96) = 1 - 0.025 = \\textcolor{${INK.emerald}}{0.9750}`,
        1378,
        py + 686,
        20,
        'formula',
        {color: INK.carbon, a: tRightBody, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 828 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 60, INK.carbon, {a: intro * 0.9, double: true, seed: 937});
    safeText(g, 'Applied CLT Field Manual: Shipping & Polling', px + 46, py + ph - 28, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 5.4', px + pw - 46, py + ph - 28, 19, 'source', {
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
