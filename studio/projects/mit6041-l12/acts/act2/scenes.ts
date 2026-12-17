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
// Shared Analytical Math & Pure-Geometry Helpers (True 3B1B v4 · ZERO g.rect())
// ---------------------------------------------------------------------------

/** Normalized Gaussian density with exact mean mu and standard deviation sigma (exact area = 1). */
function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D (ZERO g.rect()). */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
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

/** Crisp emerald/gold balance-fulcrum triangle supporting a distribution's center of mass. */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const h = size * 0.92;
  const halfW = size * 0.68;
  g.poly(
    [
      [cx, tipY + 1],
      [cx - halfW, tipY + h],
      [cx + halfW, tipY + h],
    ],
    {fill: color, fillAlpha: 0.34, line: color, st: 2.2, a, glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 4.4, color, {a, glow});
}

/** Precision 3B1B caliper measuring spread +/- half-span around a fulcrum (ZERO boxes). */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 18,
    a = 1,
    t = 1,
    st = 2.8,
    glow = 10,
  }: {jawH?: number; a?: number; t?: number; st?: number; glow?: number} = {},
): void {
  const u = ease(t);
  if (a <= 0.008 || u <= 0.01) return;
  const xm = (xLeft + xRight) * 0.5;
  const curL = mix(xm, xLeft, u);
  const curR = mix(xm, xRight, u);
  if (curR - curL < 4) return;

  // Main caliper beam extending symmetrically from fulcrum
  g.line([curL, y, curR, y], color, st, a, false, true, false, glow);
  // Left & right machined caliper jaws
  g.line([curL, y - jawH, curL, y + jawH], color, st, a, false, true, false, glow);
  g.line([curR, y - jawH, curR, y + jawH], color, st, a, false, true, false, glow);
  // Subtle outward arrowhead chevrons near jaws once sufficiently open
  if (curR - curL > 28) {
    const ch = Math.min(8, (curR - curL) * 0.16);
    g.path(
      [
        [curL + ch, y - ch * 0.65],
        [curL + 1, y],
        [curL + ch, y + ch * 0.65],
      ],
      color,
      st * 0.85,
      a,
      false,
      false,
      glow * 0.6,
    );
    g.path(
      [
        [curR - ch, y - ch * 0.65],
        [curR - 1, y],
        [curR - ch, y + ch * 0.65],
      ],
      color,
      st * 0.85,
      a,
      false,
      false,
      glow * 0.6,
    );
  }
}

/** Crisp vector checkmark inside a glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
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

/** Deterministic classroom student dot layout for s15 preview (20 gold + 10 cyan = 30 students). */
const PREVIEW_STUDENTS: readonly {x: number; dy: number; isSec1: boolean}[] = [
  // Section 2 (20 warm gold dots centered around 60, organic vertical jitter)
  {x: 49.5, dy: -18, isSec1: false},
  {x: 52.0, dy: -36, isSec1: false},
  {x: 53.6, dy: -14, isSec1: false},
  {x: 55.2, dy: -52, isSec1: false},
  {x: 56.4, dy: -26, isSec1: false},
  {x: 57.5, dy: -66, isSec1: false},
  {x: 58.3, dy: -40, isSec1: false},
  {x: 59.1, dy: -16, isSec1: false},
  {x: 59.8, dy: -76, isSec1: false},
  {x: 60.2, dy: -52, isSec1: false},
  {x: 60.7, dy: -28, isSec1: false},
  {x: 61.3, dy: -64, isSec1: false},
  {x: 62.1, dy: -42, isSec1: false},
  {x: 62.8, dy: -18, isSec1: false},
  {x: 63.7, dy: -56, isSec1: false},
  {x: 64.9, dy: -32, isSec1: false},
  {x: 66.2, dy: -46, isSec1: false},
  {x: 67.5, dy: -20, isSec1: false},
  {x: 69.0, dy: -34, isSec1: false},
  {x: 71.0, dy: -16, isSec1: false},
  // Section 1 (10 tight bright cyan dots centered around 90)
  {x: 85.4, dy: -18, isSec1: true},
  {x: 86.9, dy: -38, isSec1: true},
  {x: 88.1, dy: -20, isSec1: true},
  {x: 89.0, dy: -56, isSec1: true},
  {x: 89.8, dy: -34, isSec1: true},
  {x: 90.4, dy: -70, isSec1: true},
  {x: 91.0, dy: -46, isSec1: true},
  {x: 91.8, dy: -22, isSec1: true},
  {x: 92.9, dy: -40, isSec1: true},
  {x: 94.6, dy: -18, isSec1: true},
];

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09..s16) — Conditional Variance, Q1 Hold, 4.5-Line Proof, Plate #1
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: Conditional Variance as a Concrete Number
  // frames=3973, speechFrames=3934, maxAnimFinish<=3919
  // =========================================================================
  s09_cond_var_as_number: (g, b) => {
    const intro = b.intro(0.5);
    const tCondUniv = onAt(b, 485, 72); // SEG 02: "conditional universe where I have revealed Y = y" (485..684)
    const tCurve = onAt(b, 845, 90); // SEG 03: "X obeys its conditional PMF or conditional PDF" (845..1021)
    const tPmfPdf = onAt(b, 931, 66); // SEG 03: "PMF or conditional PDF" (931..1021)
    const tMean = onAt(b, 1192, 84); // SEG 04: "carries a mean ... E[X | Y = y]" (1192..1457)
    const tSpread = onAt(b, 1576, 84); // SEG 05: "carries a spread around that mean, its variance" (1576..1766)
    const tDefEq = onAt(b, 1902, 108); // SEG 06: "Formally var(X | Y = y) averages squared deviations..." (1902..2190)
    const tCondProb = onAt(b, 2248, 72); // SEG 07: "computed strictly using conditional probabilities" (2248..2338)
    const tCaliper = onAt(b, 2449, 108); // SEG 08: "Picture a violet caliper measuring how wide..." (2449..2743)
    const tTypeCheck = onAt(b, 2856, 84); // SEG 09: "Check the object's type ... one nonnegative number" (2856..3176)
    const tNumEq = onAt(b, 3272, 84); // SEG 10: "var(X | Y = y) is once again an equality between numbers" (3272..3497)
    const tSettle = onAt(b, 3674, 90); // SEG 11: "immediately compute one definite measure" (3674..3910, settles 3764 <= 3919)

    // Top anchor header (pure English, <= 48 chars)
    safeText(g, 'Conditional Variance  ·  Inside a Fixed Slice', 960, 68, 34, 'anchor', {
      color: P.purple,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HERO STAGE: Single Conditional Universe Slice at Y = y (x = 120..920) ----
    const ax = createAxes2D({
      x0: 145,
      x1: 890,
      y0: 618,
      y1: 240,
      xRange: [0, 8],
      yRange: [0, 0.48],
    });
    drawAxes2D(g, ax, {a: intro * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 30, ax.y0, 26, 'formula', {a: intro * 0.92});

    // Pinned Conditional Universe Marker: Y = y (golden horizon accent, ZERO boxes)
    if (tCondUniv > 0.005) {
      drawGlowDot(g, 232, 166, 7.5, P.gold, {a: tCondUniv, glow: 14});
      drawRing(g, 232, 166, 15, P.gold, {st: 2.0, a: tCondUniv * 0.85, glow: 8});
      g.tex(`\\text{Conditional Universe: }\\; \\textcolor{${P.gold}}{Y = y}\\;\\;(\\text{fixed})`, 520, 166, 26, 'formula', {
        color: P.white,
        a: clamp(tCondUniv * 1.4),
        write: tCondUniv,
        glow: 8,
      });
      g.line([145, 206, 890, 206], P.gold, 1.4, tCondUniv * 0.48, false, false, true);
    }

    // Exact Conditional Density f_{X|Y}(x | y) with mu = 4.2, sigma = 1.15
    const mu = 4.2;
    const sig = 1.15;
    const pdf = (xv: number) => normalPdf(xv, mu, sig);

    if (tCurve > 0.005) {
      drawShadedArea(g, ax, pdf, 0.4, 7.8, P.cyan, {fillAlpha: 0.16, a: tCurve, steps: 80});
      drawCurve2D(g, ax, pdf, {
        color: P.cyan,
        st: 4.2,
        a: tCurve,
        t: tCurve,
        xMin: 0.4,
        xMax: 7.8,
        glow: 12,
        steps: 88,
      });
    }

    if (tPmfPdf > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X\\mid Y}(x \\mid y)}\\;\\;\\text{or}\\;\\;\\textcolor{${P.lightCyan}}{p_{X\\mid Y}(x \\mid y)}`,
        686,
        262,
        24,
        'formula',
        {color: P.gloss, a: clamp(tPmfPdf * 1.4), write: tPmfPdf, glow: 6},
      );
    }

    // Shaded conditional-probability deviation band [mu - sig, mu + sig] when spread arrives
    const pxMu = ax.px(mu);
    const pxL = ax.px(mu - sig);
    const pxR = ax.px(mu + sig);
    const pyPeak = ax.py(pdf(mu));

    if (tSpread > 0.005) {
      const sU = ease(tSpread);
      drawShadedArea(g, ax, pdf, mu - sig * sU, mu + sig * sU, P.purple, {
        fillAlpha: 0.24,
        a: tSpread,
        steps: 56,
      });
    }

    // Subtle golden probability-weight contour stems when "strictly using conditional probabilities" hits
    if (tCondProb > 0.005) {
      const sampleXs = [1.9, 2.5, 3.1, 3.7, 4.7, 5.3, 5.9, 6.5];
      sampleXs.forEach((sxVal, idx) => {
        const prog = ease(clamp(tCondProb * 1.45 - idx * 0.05));
        if (prog <= 0.01) return;
        const sx = ax.px(sxVal);
        const sy = ax.py(pdf(sxVal));
        g.line([sx, ax.y0, sx, mix(ax.y0, sy, prog)], P.gold, 1.5, prog * 0.48, false, false, true);
        drawGlowDot(g, sx, mix(ax.y0, sy, prog), 3.6, P.gold, {a: prog * 0.78, glow: 6});
      });
    }

    // Emerald Fulcrum at E[X | Y = y]
    if (tMean > 0.005) {
      const mU = ease(tMean);
      g.line([pxMu, mix(ax.y0, pyPeak, mU), pxMu, ax.y0], P.green, 2.6, tMean * 0.92, false, false, true, 8);
      drawFulcrum(g, pxMu, ax.y0, 22 * mU, P.green, {a: tMean, glow: 12});
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = y]}`, pxMu, ax.y0 + 54, 26, 'formula', {
        a: clamp(tMean * 1.4),
        write: tMean,
        glow: 8,
      });
      safeText(g, 'Emerald Fulcrum', pxMu, ax.y0 + 96, 21, 'gloss', {
        color: P.green,
        a: tMean * 0.88,
      });
    }

    // Glowing Violet Precision Caliper stretching symmetrically around the emerald fulcrum
    if (tCaliper > 0.005) {
      const calY = ax.py(pdf(mu + sig) * 0.54);
      drawCaliper(g, pxL, pxR, calY, P.purple, {jawH: 18, a: tCaliper, t: tCaliper, st: 3.4, glow: 14});
      drawBrace(g, pxL, pxR, calY - 22, {dir: 'up', depth: 14, color: P.purple, st: 2.2, a: tCaliper, glow: 8});
      g.tex(`\\textcolor{${P.purple}}{\\text{Spread}}`, pxMu, calY - 56, 23, 'formula', {
        a: clamp(tCaliper * 1.4),
        write: tCaliper,
        glow: 8,
      });
    }

    // ---- RIGHT ALGEBRAIC & TYPE-CHECK STAGE (x = 970..1865) ----
    g.line([950, 146, 950, 825], P.axis, 1.3, intro * 0.44, false, false, true);
    const rx = 1418;

    if (tDefEq > 0.005) {
      safeText(g, 'Formal Conditional Definition', rx, 178, 25, 'anchor', {
        color: P.purple,
        a: tDefEq,
        weight: 700,
      });
      // Clean two-line single-call TeX definition (generous margins inside x = 975..1860!)
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = y)}`, rx, 248, 34, 'formula', {
        a: clamp(tDefEq * 1.4),
        write: tDefEq,
        glow: 10,
      });
      g.tex(
        `=\\; \\mathbb{E}\\!\\left[\\bigl(\\textcolor{${P.cyan}}{X} - \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = y]}\\bigr)^2 \\;\\middle|\\; \\textcolor{${P.gold}}{Y = y}\\right]`,
        rx,
        336,
        30,
        'formula',
        {color: P.white, a: clamp(tDefEq * 1.4), write: tDefEq, glow: 8},
      );
    }

    if (tCondProb > 0.005) {
      drawCalloutArc(g, [1565, 424], [1605, 368], {
        bend: 0.28,
        color: P.gold,
        st: 2.2,
        a: tCondProb,
        t: tCondProb,
        arrow: true,
        glow: 6,
      });
      safeText(g, 'Uses Conditional Probabilities Only', rx + 24, 446, 22, 'gloss', {
        color: P.gold,
        a: tCondProb,
        weight: 700,
      });
    }

    // Lower-Right Type Verification Band (y = 502..820)
    if (tTypeCheck > 0.005) {
      g.line([1015, 504, 1820, 504], P.axis, 1.3, tTypeCheck * 0.52, false, false, true);
      safeText(g, 'Object Type Check', rx, 548, 25, 'anchor', {
        color: P.cyan,
        a: tTypeCheck,
        weight: 700,
      });
      g.tex(
        `\\text{Fix }\\textcolor{${P.gold}}{y} \\;\\Longrightarrow\\; \\text{1 Curve} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\text{1 Number}} \\ge 0`,
        rx,
        626,
        28,
        'formula',
        {color: P.white, a: clamp(tTypeCheck * 1.4), write: tTypeCheck, glow: 8},
      );
    }

    if (tNumEq > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = y)} \\;=\\; \\textcolor{${P.gold}}{v(y)}`,
        rx,
        730,
        38,
        'formula',
        {color: P.white, a: clamp(tNumEq * 1.4), write: tNumEq, glow: 12},
      );
      safeText(g, 'Equality Between Plain Numbers', rx, 792, 23, 'anchor', {
        color: P.gold,
        a: tNumEq,
        weight: 700,
      });
    }

    // Final crisp input-to-output golden pulse when "Tell me little y..." settles
    if (tSettle > 0.005) {
      drawCheckMark(g, 1086, 730, 19, P.gold, {st: 3.0, a: tSettle, glow: 10});
    }
  },

  // =========================================================================
  // s10: Mental Gymnastics Repeated: var(X | Y) as a Random Variable
  // frames=3796, speechFrames=3757, maxAnimFinish<=3742
  // =========================================================================
  s10_cond_var_as_rv: (g, b) => {
    const intro = b.intro(0.5);
    const tRewind = onAt(b, 314, 84); // SEG 02: "Rewind to before experiment runs, leaving Y unspecified" (314..542)
    const tSlice1 = onAt(b, 812, 66); // SEG 03: "y sub one" (812..850)
    const tSlice2 = onAt(b, 882, 66); // SEG 03: "y sub two" (882..899)
    const tSlice3 = onAt(b, 934, 66); // SEG 03: "y sub three" (934..955)
    const tTinyVar = onAt(b, 1086, 84); // SEG 04: "tall and narrow with tiny variance" (1086..1182)
    const tHugeVar = onAt(b, 1280, 84); // SEG 04: "spreads flat with huge variance" (1280..1375)
    const tDepends = onAt(b, 1684, 78); // SEG 05: "honest reply is it depends on Y" (1684..1793)
    const tPromote = onAt(b, 1903, 96); // SEG 06: "var(X | Y) in capital letters defines an abstract random variable" (1903..2220)
    const tRevealLink = onAt(b, 2351, 78); // SEG 07: "determined the instant capital Y is revealed" (2351..2480)
    const tRealize = onAt(b, 2610, 96); // SEG 08: "Whenever Y realizes little y, takes exact number var(X | Y = y)" (2610..2972)
    const tDist = onAt(b, 3198, 96); // SEG 09: "function of Y with its own full probability distribution" (3198..3355)
    const tTeaseE = onAt(b, 3587, 96); // SEG 10: "what happens when we take its expectation" (3587..3709, settles 3683 <= 3742)

    safeText(g, 'Conditional Variance as a Random Variable', 960, 64, 33, 'anchor', {
      color: P.purple,
      a: intro,
      weight: 700,
    });

    // Subtle pre-experiment golden banner strip (NO boxes!)
    if (tRewind > 0.005) {
      g.tex(`\\text{Before Experiment: }\\; \\textcolor{${P.gold}}{Y}\\;\\text{ Unspecified}`, 960, 124, 24, 'formula', {
        color: P.gloss,
        a: clamp(tRewind * 1.4),
        write: tRewind,
        glow: 6,
      });
    }

    // ---- UPPER STAGE (y = 175..468): THREE EXACT NORMALIZED CONDITIONAL SLICES (y1, y2, y3) ----
    // Same yRange [0, 1.15] across all three so tall-narrow vs flat-wide conservation is 100% physically authentic!
    const slices: readonly {
      x0: number;
      x1: number;
      sub: string;
      sigma: number;
      tVis: number;
      tCal: number;
      tag: string;
      tagColor: string;
    }[] = [
      {x0: 120, x1: 600, sub: 'y_1', sigma: 0.37, tVis: tSlice1, tCal: tTinyVar, tag: 'Tiny Variance', tagColor: P.lightCyan},
      {x0: 720, x1: 1200, sub: 'y_2', sigma: 0.78, tVis: tSlice2, tCal: tTinyVar, tag: 'Medium Spread', tagColor: P.gloss},
      {x0: 1320, x1: 1800, sub: 'y_3', sigma: 1.48, tVis: tSlice3, tCal: tHugeVar, tag: 'Huge Variance', tagColor: P.purple},
    ];

    slices.forEach(sl => {
      if (sl.tVis <= 0.005) return;
      const ax = createAxes2D({
        x0: sl.x0,
        x1: sl.x1,
        y0: 416,
        y1: 190,
        xRange: [-4.2, 4.2],
        yRange: [0, 1.12],
      });
      const fn = (u: number) => normalPdf(u, 0, sl.sigma);
      const cx = ax.px(0);

      // Clean horizontal x-baseline + golden slice title
      g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.gloss, 2.0, sl.tVis * 0.85, true, false);
      g.tex(`\\textcolor{${P.gold}}{Y = ${sl.sub}}`, cx, 178, 25, 'formula', {
        a: clamp(sl.tVis * 1.4),
        write: sl.tVis,
        glow: 6,
      });

      drawShadedArea(g, ax, fn, -4.0, 4.0, P.cyan, {fillAlpha: 0.16, a: sl.tVis, steps: 68});
      drawCurve2D(g, ax, fn, {
        color: P.cyan,
        st: 3.8,
        a: sl.tVis,
        t: sl.tVis,
        xMin: -4.0,
        xMax: 4.0,
        glow: 10,
        steps: 72,
      });
      drawFulcrum(g, cx, ax.y0, 14, P.green, {a: sl.tVis, glow: 8});

      // Dynamic violet variance caliper sized strictly proportionally to sigma!
      if (sl.tCal > 0.005) {
        const pxL = ax.px(-sl.sigma);
        const pxR = ax.px(sl.sigma);
        const calY = ax.y0 - 44;
        drawShadedArea(g, ax, fn, -sl.sigma, sl.sigma, P.purple, {fillAlpha: 0.28, a: sl.tCal, steps: 40});
        drawCaliper(g, pxL, pxR, calY, P.purple, {jawH: 13, a: sl.tCal, t: sl.tCal, st: 2.8, glow: 10});
        safeText(g, sl.tag, cx, 464, 21, 'gloss', {color: sl.tagColor, a: sl.tCal, weight: 700});
      }
    });

    // ---- CONVERGING GOLDEN FLOW ARCS (strictly inside upper gutter y = 482..538, ZERO text crossings!) ----
    if (tDepends > 0.005) {
      g.line([115, 502, 1805, 502], P.axis, 1.2, tDepends * 0.45, false, false, true);
      const sources: readonly number[] = [360, 960, 1560];
      sources.forEach(sx => {
        g.bezier([sx, 484], [sx, 514], [540, 506], [540, 536], P.gold, {
          st: 1.8,
          a: tDepends * 0.65,
          t: tDepends,
          dashed: true,
          arrow: false,
          glow: 4,
        });
      });
      drawGlowDot(g, 540, 536, 4.8, P.gold, {a: tDepends * 0.85, glow: 8});
    }

    // ---- LOWER-LEFT STAGE (x = 120..920, y = 540..845): Number -> Capital-Y Random Variable Promotion ----
    if (tDepends > 0.005) {
      const [numOut, rvIn] = phaseSwap(tPromote);
      if (numOut > 0.008) {
        safeText(g, 'Depends on Which Y Occurs', 540, 594, 24, 'anchor', {
          color: P.gold,
          a: tDepends * numOut,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = y)}`, 540, 672, 40, 'formula', {
          a: tDepends * numOut,
          glow: 10,
        });
      }
      if (rvIn > 0.008) {
        safeText(g, 'Abstract Random Variable', 540, 586, 25, 'anchor', {
          color: P.purple,
          a: rvIn,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid \\textcolor{${P.gold}}{Y})}`, 540, 666, 48, 'formula', {
          a: rvIn,
          glow: 14,
        });
      }
    }

    // Next-question expectation tease at lower-left (y = 780)
    if (tTeaseE > 0.005) {
      drawCalloutArc(g, [540, 708], [540, 746], {
        bend: 0,
        color: P.gold,
        st: 2.2,
        a: tTeaseE,
        t: tTeaseE,
        arrow: true,
        glow: 8,
      });
      g.tex(
        `\\text{Take Expectation: }\\;\\; \\textcolor{${P.gold}}{\\mathbb{E}\\bigl[}\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}\\textcolor{${P.gold}}{\\bigr]} \\;=\\; \\textcolor{${P.gold}}{?}`,
        540,
        792,
        32,
        'formula',
        {color: P.white, a: clamp(tTeaseE * 1.4), write: tTeaseE, glow: 12},
      );
    }

    // ---- LOWER-RIGHT STAGE (x = 995..1825, y = 540..845): Realization Rule & Induced PMF ----
    if (tRevealLink > 0.005) {
      g.line([968, 528, 968, 838], P.axis, 1.3, tRevealLink * 0.45, false, false, true);
    }

    if (tRealize > 0.005) {
      safeText(g, 'Realization Rule', 1400, 562, 23, 'anchor', {
        color: P.gold,
        a: tRealize,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{Y = y} \\;\\longmapsto\\; \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = y)} = v(y)`,
        1400,
        622,
        29,
        'formula',
        {color: P.white, a: clamp(tRealize * 1.4), write: tRealize, glow: 8},
      );
    }

    // Induced probability distribution of v(Y) (3 clean discrete stems inheriting p_Y(y_k))
    if (tDist > 0.005) {
      const axPmf = createAxes2D({
        x0: 1085,
        x1: 1715,
        y0: 800,
        y1: 688,
        xRange: [0, 4.2],
        yRange: [0, 0.56],
      });
      g.line([axPmf.x0, axPmf.y0, axPmf.x1 + 14, axPmf.y0], P.gloss, 2.0, tDist * 0.85, true, false);
      const stems: readonly {x: number; h: number; tex: string}[] = [
        {x: 0.65, h: 0.34, tex: 'v(y_1)'},
        {x: 1.75, h: 0.46, tex: 'v(y_2)'},
        {x: 3.45, h: 0.2, tex: 'v(y_3)'},
      ];
      stems.forEach((stItem, idx) => {
        const prog = ease(clamp(tDist * 1.45 - idx * 0.14));
        if (prog <= 0.01) return;
        const sx = axPmf.px(stItem.x);
        const sy = axPmf.py(stItem.h * prog);
        g.line([sx, axPmf.y0, sx, sy], P.purple, 5.2, prog, false, true, false, 10);
        drawGlowDot(g, sx, sy, 6.2, P.purple, {a: prog, glow: 12});
        g.tex(`\\textcolor{${P.purple}}{${stItem.tex}}`, sx, axPmf.y0 + 30, 21, 'formula', {a: prog});
      });
      g.tex(`\\textcolor{${P.gloss}}{\\text{Distribution of } v(Y)}`, 1400, 678, 21, 'formula', {a: tDist * 0.9});
    }
  },

  // =========================================================================
  // s11: Question Hold #1 — Does Total Variance Always Equal E[var(X | Y)]?
  // kind=question | frames=3200 | speechFrames=3200 | holdFrames=180
  // ZERO-DEFECT FREEZE:
  // - bLock freezes 100% at f = 3185 (<= speechFrames - 15) -> 0 moving px in 180f hold!
  // - (860..1060, 760..895) & y = 885..1080 100% SPOTLESS #000000!
  // - Completely neutral & unbiased options (ZERO spoilers!)
  // =========================================================================
  s11_naive_variance_trap_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3185: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tLieRef = onAt(bLock, 350, 84); // SEG 02: "E[E[X | Y]] = E[X]" (350..618)
    const tGuessEq = onAt(bLock, 774, 84); // SEG 03: "tempting to guess same one-term rule governs variance" (774..932)
    const tAxes = onAt(bLock, 1100, 72); // SEG 04: "inspect the glowing geometric clue on our canvas" (1100..1235)
    const tSpikes = onAt(bLock, 1393, 96); // SEG 05: "two razor thin cyan spikes... near 10 and 90" (1393..1638)
    const tTinyWithin = onAt(bLock, 1830, 84); // SEG 06: "conditional variance is nearly zero in both worlds" (1830..2050)
    const tChasm = onAt(bLock, 2262, 96); // SEG 07: "X leaps back and forth across an 80-unit chasm" (2262..2393)
    const tCompare = onAt(bLock, 2532, 78); // SEG 08: "Compare tiny spread inside vs massive global spread" (2532..2770)
    const tPrompt = onAt(bLock, 2910, 72); // SEG 09: "is total variance var(X) always equal to E[var(X|Y)]" (2910..3174)
    const tOptions = onAt(bLock, 3046, 78); // SEG 09: neutral options settle at f = 3124 <= 3185!

    const [hdrOut, promptIn] = phaseSwap(tPrompt);

    // Top Header Slot (y = 64, strictly plain English <= 48 chars)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Intuition Check  ·  A Classic Variance Trap', 960, 64, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (promptIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Does This Always Hold?', 960, 64, 33, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // ---- UPPER EQUATION COMPARISON BAR (y = 166) ----
    if (tLieRef > 0.005) {
      drawCheckMark(g, 206, 166, 18, P.green, {st: 3.0, a: tLieRef, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr] \\;=\\; \\mathbb{E}[X]}`, 520, 166, 36, 'formula', {
        a: clamp(tLieRef * 1.4),
        write: tLieRef,
        glow: 10,
      });
    }

    if (tGuessEq > 0.005) {
      g.line([770, 166, 1090, 166], P.gloss, 2.0, tGuessEq * 0.65, false, false, true);
      safeText(g, 'Analogy?', 930, 138, 20, 'gloss', {color: P.gloss, a: tGuessEq * 0.85});
      // Candidate law styled neutrally in crisp white/gold (ZERO coral spoiler!)
      g.tex(
        `\\operatorname{var}(X) \\;\\stackrel{\\textcolor{${P.gold}}{?}}{=}\\; \\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]`,
        1390,
        166,
        36,
        'formula',
        {color: P.white, a: clamp(tGuessEq * 1.4), write: tGuessEq, glow: 10},
      );
    }

    // ---- CENTER GEOMETRIC CLUE: TWIN RAZOR-THIN SPIKES AT x = 10 & x = 90 (y = 260..618 << 760!) ----
    if (tAxes > 0.005) {
      const ax = createAxes2D({
        x0: 210,
        x1: 1710,
        y0: 540,
        y1: 280,
        xRange: [0, 100],
        yRange: [0, 0.28],
      });
      g.line([ax.x0, ax.y0, ax.x1 + 24, ax.y0], P.gloss, 2.4, tAxes * 0.9, true, true);
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: tAxes * 0.9});

      for (const tk of [0, 10, 50, 90, 100]) {
        const tx = ax.px(tk);
        g.line([tx, ax.y0 - 6, tx, ax.y0 + 7], P.gloss, 1.8, tAxes * 0.82);
        g.tex(`${tk}`, tx, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: tAxes * 0.88});
      }

      // Two razor-thin cyan spikes at x = 10 and x = 90 (sigma = 1.65)
      if (tSpikes > 0.005) {
        const sU = ease(tSpikes);
        const spike1 = (xv: number) => normalPdf(xv, 10, 1.65) * sU;
        const spike2 = (xv: number) => normalPdf(xv, 90, 1.65) * sU;

        drawShadedArea(g, ax, spike1, 3, 17, P.cyan, {fillAlpha: 0.34, a: tSpikes, steps: 48});
        drawCurve2D(g, ax, spike1, {color: P.cyan, st: 4.0, a: tSpikes, xMin: 3, xMax: 17, glow: 14, steps: 56});

        drawShadedArea(g, ax, spike2, 83, 97, P.cyan, {fillAlpha: 0.34, a: tSpikes, steps: 48});
        drawCurve2D(g, ax, spike2, {color: P.cyan, st: 4.0, a: tSpikes, xMin: 83, xMax: 97, glow: 14, steps: 56});

        g.tex(`\\textcolor{${P.gold}}{Y = 1}`, ax.px(10), 266, 25, 'formula', {a: tSpikes, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{Y = 2}`, ax.px(90), 266, 25, 'formula', {a: tSpikes, glow: 8});
      }

      // Tiny conditional variance calipers around each razor-thin spike
      if (tTinyWithin > 0.005) {
        const calY = 472;
        const c1L = ax.px(10 - 2.3);
        const c1R = ax.px(10 + 2.3);
        const c2L = ax.px(90 - 2.3);
        const c2R = ax.px(90 + 2.3);
        drawCaliper(g, c1L, c1R, calY, P.purple, {jawH: 13, a: tTinyWithin, t: tTinyWithin, st: 2.6, glow: 10});
        drawCaliper(g, c2L, c2R, calY, P.purple, {jawH: 13, a: tTinyWithin, t: tTinyWithin, st: 2.6, glow: 10});

        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 1) \\approx 0}`, ax.px(10) + 122, 608, 24, 'formula', {
          a: clamp(tTinyWithin * 1.4),
          write: tTinyWithin,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y = 2) \\approx 0}`, ax.px(90) - 122, 608, 24, 'formula', {
          a: clamp(tTinyWithin * 1.4),
          write: tTinyWithin,
          glow: 6,
        });
      }

      // 80-Unit Chasm Span between x = 10 and x = 90 (kept cleanly around y = 370..430)
      if (tChasm > 0.005) {
        const uCh = ease(tChasm);
        const x10 = ax.px(10) + 34;
        const x90 = ax.px(90) - 34;
        const xm = (x10 + x90) * 0.5;
        const curL = mix(xm, x10, uCh);
        const curR = mix(xm, x90, uCh);
        const chasmY = 424;

        g.line([curL, chasmY, curR, chasmY], P.gold, 3.2, tChasm, false, true, false, 12);
        // Outward arrows on both ends of the chasm
        if (uCh > 0.35) {
          g.path(
            [
              [curL + 12, chasmY - 8],
              [curL, chasmY],
              [curL + 12, chasmY + 8],
            ],
            P.gold,
            3.0,
            tChasm,
            false,
            false,
            10,
          );
          g.path(
            [
              [curR - 12, chasmY - 8],
              [curR, chasmY],
              [curR - 12, chasmY + 8],
            ],
            P.gold,
            3.0,
            tChasm,
            false,
            false,
            10,
          );
        }
        g.tex(`\\textcolor{${P.gold}}{80\\text{-Unit Chasm}}`, 960, 382, 30, 'formula', {
          a: clamp(tChasm * 1.4),
          write: tChasm,
          glow: 10,
        });
      }

      if (tCompare > 0.005) {
        safeText(g, 'Tiny Local Spread  vs.  Massive Global Span', 960, 476, 23, 'gloss', {
          color: P.white,
          a: tCompare * 0.9,
          weight: 700,
        });
      }
    }

    // ---- TWO COMPLETELY SYMMETRIC, NEUTRAL CANDIDATE OPTIONS (y = 706 << 760!) ----
    // Clears BOTH timer zone (860..1060, 760..895) AND subtitle zone (y = 885..1080) with > 50px margin!
    if (tOptions > 0.005) {
      const drawNeutralChoice = (cx: number, label: string) => {
        safeText(g, label, cx, 706, 28, 'anchor', {
          color: P.white,
          a: tOptions,
          weight: 700,
        });
        g.line([cx - 175, 732, cx + 175, 732], P.gloss, 2.2, tOptions * 0.72, false, false, false, 4);
      };
      drawNeutralChoice(520, '(A)  Yes, always equal');
      drawNeutralChoice(1400, '(B)  No, not in general');
    }
  },

  // =========================================================================
  // s12: Unveiling the Two-Term Law of Total Variance & Proof Launchpad (Line A)
  // frames=3964, speechFrames=3925, maxAnimFinish<=3910
  // =========================================================================
  s12_ltv_statement_and_setup: (g, b) => {
    const intro = b.intro(0.45);
    const tReject = onAt(b, 73, 66); // SEG 01: "resounding no, twin spikes expose why" (73..280)
    const tZeroAvg = onAt(b, 412, 78); // SEG 02: "Averaging two near-zero conditional variances returns nearly zero" (412..569)
    const tGapMiss = onAt(b, 620, 84); // SEG 02: "missing the huge gap between the spikes" (620..713)
    const tPhaseLtv = onAt(b, 1037, 72); // SEG 04: "Here stands the Law of Total Variance" (1037..1158)
    const tHeroLtv = onAt(b, 1205, 114); // SEG 05: "var(X) = E[var(X | Y)] + var(E[X | Y])" (1205..1504)
    const tSlogan1 = onAt(b, 1675, 72); // SEG 06: "expected conditional variance" (1675..1738)
    const tSlogan2 = onAt(b, 1794, 72); // SEG 06: "variance of conditional expectation" (1794..1866)
    const tCompareLie = onAt(b, 1998, 84); // SEG 07: "Unlike LIE, variance splits across two distinct terms" (1998..2279)
    const tProofStage = onAt(b, 2548, 72); // SEG 08: "runs a crisp 4.5-line algebraic proof" (2548..2678)
    const tLegend = onAt(b, 3157, 78); // SEG 10: "plain number or a random variable" (3157..3373)
    const tLineA = onAt(b, 3488, 66); // SEG 11: "launch from Line A, our familiar variance shortcut" (3488..3593)
    const tLineAEq = onAt(b, 3667, 108); // SEG 12: "var(X) = E[X^2] - (E[X])^2" (3667..3896, settles 3775 <= 3910)

    const [p1Out, p2In] = phaseSwap(tPhaseLtv);

    // ---- PHASE 1 (f = 0..1072): Refuting the Naive Conjecture on the Twin Spikes ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'Resounding No  ·  Why the One-Term Rule Fails', 960, 68, 33, 'anchor', {
        color: P.coral,
        a: a1,
        weight: 700,
      });

      // Struck-through naive formula at y = 180
      g.tex(
        `\\operatorname{var}(X) \\;=\\; \\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]`,
        960,
        180,
        42,
        'formula',
        {color: P.white, a: a1 * mix(1.0, 0.52, ease(tReject)), glow: 8},
      );
      if (tReject > 0.005) {
        const uR = ease(tReject);
        g.line([635, 208, mix(635, 1285, uR), mix(208, 152, uR)], P.coral, 4.4, a1 * tReject, false, true, false, 14);
        drawCross(g, 1345, 180, 22, P.coral, {st: 3.8, a: a1 * tReject, glow: 12});
      }

      // Twin spikes counterexample diagram (y = 320..590)
      const ax = createAxes2D({
        x0: 250,
        x1: 1670,
        y0: 575,
        y1: 315,
        xRange: [0, 100],
        yRange: [0, 0.28],
      });
      g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.2, a1 * 0.88, true, false);
      for (const tk of [10, 50, 90]) {
        const tx = ax.px(tk);
        g.line([tx, ax.y0 - 5, tx, ax.y0 + 6], P.gloss, 1.8, a1 * 0.8);
        g.tex(`${tk}`, tx, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: a1 * 0.88});
      }
      const sp1 = (xv: number) => normalPdf(xv, 10, 1.65);
      const sp2 = (xv: number) => normalPdf(xv, 90, 1.65);
      drawShadedArea(g, ax, sp1, 3, 17, P.cyan, {fillAlpha: 0.3, a: a1, steps: 40});
      drawCurve2D(g, ax, sp1, {color: P.cyan, st: 3.8, a: a1, xMin: 3, xMax: 17, glow: 10, steps: 44});
      drawShadedArea(g, ax, sp2, 83, 97, P.cyan, {fillAlpha: 0.3, a: a1, steps: 40});
      drawCurve2D(g, ax, sp2, {color: P.cyan, st: 3.8, a: a1, xMin: 83, xMax: 97, glow: 10, steps: 44});

      if (tZeroAvg > 0.005) {
        g.tex(`\\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)] \\approx 0}`, 520, 695, 34, 'formula', {
          a: a1 * clamp(tZeroAvg * 1.4),
          write: tZeroAvg,
          glow: 10,
        });
        safeText(g, 'Average of Two Tiny Spreads', 520, 756, 22, 'gloss', {color: P.purple, a: a1 * tZeroAvg});
      }

      if (tGapMiss > 0.005) {
        const x10 = ax.px(10) + 34;
        const x90 = ax.px(90) - 34;
        drawCaliper(g, x10, x90, 442, P.green, {jawH: 18, a: a1 * tGapMiss, t: tGapMiss, st: 3.6, glow: 14});
        g.tex(`\\textcolor{${P.green}}{\\text{Missing: } \\operatorname{var}(\\mathbb{E}[X \\mid Y]) \\gg 0}`, 1360, 695, 34, 'formula', {
          a: a1 * clamp(tGapMiss * 1.4),
          write: tGapMiss,
          glow: 12,
        });
        safeText(g, 'Huge Gap Between Conditional Means', 1360, 756, 22, 'gloss', {color: P.green, a: a1 * tGapMiss});
      }
    }

    // ---- PHASE 2 (f = 1077..3964): Law of Total Variance + Proof Launchpad (Line A) ----
    if (p2In > 0.004) {
      const a2 = p2In;

      safeText(g, 'The Law of Total Variance', 960, 68, 36, 'anchor', {
        color: P.gold,
        a: a2,
        weight: 700,
      });

      // Grand Hero Law of Total Variance centered cleanly at y = 205
      if (tHeroLtv > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[X \\mid Y]\\bigr)}`,
          960,
          204,
          48,
          'formula',
          {color: P.white, a: a2 * clamp(tHeroLtv * 1.4), write: tHeroLtv, glow: 14},
        );
      }

      // Twin Slogan Braces directly beneath exact measured RHS terms (y = 256..325)
      if (tSlogan1 > 0.005) {
        drawBrace(g, 732, 1038, 256, {dir: 'down', depth: 18, color: P.purple, st: 2.4, a: a2 * tSlogan1, glow: 8});
        safeText(g, 'Expected Conditional Variance', 870, 310, 22, 'anchor', {
          color: P.purple,
          a: a2 * tSlogan1,
          weight: 700,
        });
      }
      if (tSlogan2 > 0.005) {
        drawBrace(g, 1114, 1412, 256, {dir: 'down', depth: 18, color: P.green, st: 2.4, a: a2 * tSlogan2, glow: 8});
        safeText(g, 'Variance of Conditional Expectation', 1278, 310, 22, 'anchor', {
          color: P.green,
          a: a2 * tSlogan2,
          weight: 700,
        });
      }

      // Lower Stage Phase Swap: LIE 1-Term vs LTV 2-Term Comparison -> 4.5-Line Proof Launchpad (Line A)
      const [cmpOut, prfIn] = phaseSwap(tProofStage);

      // Sub-Phase 2A: LIE vs LTV Contrast (f = 1998..2580)
      if (tCompareLie > 0.005 && cmpOut > 0.005) {
        const aC = a2 * tCompareLie * cmpOut;
        g.line([210, 412, 1710, 412], P.axis, 1.3, aC * 0.5, false, false, true);

        safeText(g, 'One Term', 460, 488, 24, 'anchor', {color: P.gloss, a: aC, weight: 700});
        g.tex(`\\mathbb{E}[X] \\;=\\; \\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr]`, 460, 566, 36, 'formula', {
          color: P.gloss,
          a: aC,
        });

        g.line([960, 456, 960, 680], P.axis, 1.3, aC * 0.45, false, false, true);

        safeText(g, 'Two Distinct Terms', 1420, 488, 24, 'anchor', {color: P.gold, a: aC, weight: 700});
        g.tex(
          `\\textcolor{${P.purple}}{\\text{Within Spread}} \\;+\\; \\textcolor{${P.green}}{\\text{Between Spread}}`,
          1420,
          566,
          34,
          'formula',
          {color: P.white, a: aC, glow: 10},
        );
        // Subtle twin geometric glyphs centered cleanly beneath "Within Spread" & "Between Spread"
        drawCaliper(g, 1190, 1338, 646, P.purple, {jawH: 12, a: aC, t: 1, st: 2.6, glow: 8});
        drawCaliper(g, 1450, 1672, 646, P.green, {jawH: 12, a: aC, t: 1, st: 2.6, glow: 8});
      }

      // Sub-Phase 2B: 4.5-Line Algebraic Proof Launchpad & Line (a) (f = 2588..3964)
      if (prfIn > 0.005) {
        const aP = a2 * prfIn;
        g.line([180, 392, 1740, 392], P.gold, 1.5, aP * 0.55, false, false, true);
        safeText(g, 'The 4.5-Line Algebraic Proof', 960, 444, 29, 'anchor', {
          color: P.gold,
          a: aP,
          weight: 700,
        });

        // Object-Type Legend (Number vs Random Variable)
        if (tLegend > 0.005) {
          drawGlowDot(g, 420, 532, 6.5, P.cyan, {a: aP * tLegend, glow: 10});
          g.tex(
            `\\text{Plain Number: }\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X],\\; \\operatorname{var}(X)}`,
            655,
            532,
            26,
            'formula',
            {color: P.gloss, a: aP * clamp(tLegend * 1.4), write: tLegend},
          );
          drawGlowDot(g, 1088, 532, 6.5, P.purple, {a: aP * tLegend, glow: 10});
          g.tex(
            `\\text{Random Variable: }\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]},\\; \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}`,
            1392,
            532,
            26,
            'formula',
            {color: P.gloss, a: aP * clamp(tLegend * 1.4), write: tLegend},
          );
        }

        // Line (a): Universal Variance Shortcut
        if (tLineA > 0.005) {
          safeText(g, 'Starting Identity', 960, 624, 23, 'gloss', {color: P.gold, a: aP * tLineA, weight: 700});
        }
        if (tLineAEq > 0.005) {
          g.tex(
            `\\textcolor{${P.gold}}{\\text{(a)}}\\qquad \\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\mathbb{E}[X^2] \\;-\\; \\bigl(\\mathbb{E}[X]\\bigr)^2`,
            960,
            718,
            46,
            'formula',
            {color: P.white, a: aP * clamp(tLineAEq * 1.4), write: tLineAEq, glow: 14},
          );
          g.line([485, 774, 1435, 774], P.gold, 2.0, aP * tLineAEq * 0.55, false, false, false, 8);
        }
      }
    }
  },

  // =========================================================================
  // s13: Proof Lines (b) and (c) — Entering the Conditional Universe & LIE Collapse
  // frames=3521, speechFrames=3482, maxAnimFinish<=3467
  // =========================================================================
  s13_ltv_proof_step1_cond_universe: (g, b) => {
    const intro = b.intro(0.45);
    const tCondStep = onAt(b, 444, 84); // SEG 02: "same math must work inside conditional universe given Y" (444..600)
    const tLineB = onAt(b, 847, 108); // SEG 03-04: "produces Line B: var(X|Y) = E[X^2|Y] - (E[X|Y])^2" (847..1288)
    const tWrapE = onAt(b, 1753, 96); // SEG 06: "Take outer expectation E across both sides" (1753..1886)
    const tLeftTerm = onAt(b, 2036, 72); // SEG 07: "On the left sits our exact first term E[var(X|Y)]" (2036..2177)
    const tCollapseLie = onAt(b, 2389, 108); // SEG 08: "LIE collapses E[E[X^2|Y]] straight into E[X^2]" (2389..2646)
    const tLineCLock = onAt(b, 2746, 84); // SEG 09: "That locks Line C..." (2746..3181)
    const tCoralTwin = onAt(b, 3280, 96); // SEG 10: "strange coral trailing term waiting for its exact twin" (3280..3449, settles 3376 <= 3467)

    safeText(g, 'The 4.5-Line Proof  ·  Conditional Universe', 960, 64, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT ALGEBRAIC LADDER (x = 95..1250) & RIGHT UNIVERSE VISUALIZER (x = 1310..1835) ----
    g.line([1278, 134, 1278, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // ROW 1 (y = 188): Line (a) — Unconditional Shortcut
    g.tex(
      `\\textcolor{${P.gold}}{\\text{(a)}}\\quad \\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\mathbb{E}[X^2] \\;-\\; \\bigl(\\mathbb{E}[X]\\bigr)^2`,
      125,
      188,
      36,
      'formula',
      {color: P.white, align: 'left', a: intro * mix(1.0, 0.72, ease(tLineB)), glow: 8},
    );
    // Right Miniature #1: Single Unconditional Universe Curve
    {
      const axA = createAxes2D({x0: 1355, x1: 1795, y0: 242, y1: 148, xRange: [-3.2, 3.2], yRange: [0, 0.45]});
      g.line([axA.x0, axA.y0, axA.x1, axA.y0], P.gloss, 1.6, intro * 0.72, true, false);
      drawShadedArea(g, axA, u => normalPdf(u, 0, 1.05), -3.0, 3.0, P.cyan, {fillAlpha: 0.18, a: intro * 0.85, steps: 48});
      drawCurve2D(g, axA, u => normalPdf(u, 0, 1.05), {color: P.cyan, st: 2.8, a: intro * 0.9, xMin: -3.0, xMax: 3.0, glow: 6, steps: 48});
      safeText(g, 'Any Valid Universe  (Numbers)', 1575, 272, 20, 'gloss', {color: P.gloss, a: intro * 0.88});
    }

    // Transition Arrow (a) -> (b): Condition on Y
    if (tCondStep > 0.005) {
      drawCalloutArc(g, [315, 232], [315, 330], {
        bend: 0.22,
        color: P.gold,
        st: 2.6,
        a: tCondStep,
        t: tCondStep,
        arrow: true,
        glow: 8,
      });
      safeText(g, 'Condition on Y', 455, 282, 22, 'anchor', {color: P.gold, a: tCondStep, weight: 700});

      // Right Miniature #2: Three Conditional Slices in the Y-Universe (ZERO boxes)
      const sliceSpecs = [
        {x0: 1335, x1: 1475, sig: 0.48},
        {x0: 1505, x1: 1645, sig: 0.85},
        {x0: 1675, x1: 1815, sig: 1.32},
      ];
      sliceSpecs.forEach((s, i) => {
        const prog = ease(clamp(tCondStep * 1.4 - i * 0.15));
        if (prog <= 0.01) return;
        const axS = createAxes2D({x0: s.x0, x1: s.x1, y0: 448, y1: 354, xRange: [-3.2, 3.2], yRange: [0, 0.9]});
        g.line([axS.x0, axS.y0, axS.x1, axS.y0], P.gloss, 1.4, prog * 0.72, false, false);
        drawShadedArea(g, axS, u => normalPdf(u, 0, s.sig), -3, 3, P.purple, {fillAlpha: 0.2, a: prog, steps: 32});
        drawCurve2D(g, axS, u => normalPdf(u, 0, s.sig), {color: P.purple, st: 2.4, a: prog, xMin: -3, xMax: 3, glow: 6, steps: 36});
      });
      safeText(g, 'Conditional Universe  (RVs of Y)', 1575, 480, 20, 'gloss', {color: P.purple, a: tCondStep * 0.92, weight: 700});
    }

    // ROW 2 (y = 398): Line (b) — Conditional Random Variable Identity
    if (tLineB > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(b)}}\\quad \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)} \\;=\\; \\mathbb{E}[X^2 \\mid Y] \\;-\\; \\bigl(\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}\\bigr)^2`,
        125,
        398,
        36,
        'formula',
        {color: P.white, align: 'left', a: clamp(tLineB * 1.4), write: tLineB, glow: 10},
      );
    }

    // Transition Arrow (b) -> (c): Apply Outer Expectation E[·]
    if (tWrapE > 0.005) {
      drawCalloutArc(g, [315, 444], [315, 558], {
        bend: 0.22,
        color: P.gold,
        st: 2.6,
        a: tWrapE,
        t: tWrapE,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\text{Apply Outer } \\textcolor{${P.gold}}{\\mathbb{E}[\\,\\cdot\\,]}`, 495, 502, 24, 'formula', {
        color: P.gold,
        a: clamp(tWrapE * 1.4),
        write: tWrapE,
        glow: 6,
      });

      // ROW 3 (y = 632): Pre-Collapse Wrapped Step -> Clean phaseSwap -> Locked Line (c)
      const [preOut, postIn] = phaseSwap(tCollapseLie);

      if (preOut > 0.008) {
        g.tex(
          `\\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}\\bigl[\\mathbb{E}[X^2 \\mid Y]\\bigr]} \\;-\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]}`,
          125,
          632,
          34,
          'formula',
          {color: P.white, align: 'left', a: clamp(tWrapE * 1.4) * preOut, write: tWrapE, glow: 10},
        );
      }

      if (postIn > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\text{(c)}}\\quad \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X^2]} \\;-\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]}`,
          125,
          632,
          36,
          'formula',
          {color: P.white, align: 'left', a: postIn, glow: 12},
        );
      }

      // First LTV Term Brace on Left of Row 3 (smoothly tracks E[var(X|Y)] across phaseSwap!)
      if (tLeftTerm > 0.005) {
        const uCol = ease(tCollapseLie);
        const bx0 = mix(125, 205, uCol);
        const bx1 = mix(325, 416, uCol);
        drawBrace(g, bx0, bx1, 682, {dir: 'down', depth: 15, color: P.purple, st: 2.2, a: tLeftTerm, glow: 8});
        safeText(g, 'First LTV Term', (bx0 + bx1) * 0.5, 724, 21, 'anchor', {color: P.purple, a: tLeftTerm, weight: 700});
      }
    }

    // Right Stage LIE Contraction Badge (y = 580..725)
    if (tCollapseLie > 0.005) {
      safeText(g, 'Iterated Expectations Collapse', 1575, 578, 22, 'anchor', {
        color: P.gold,
        a: tCollapseLie,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}\\bigl[\\mathbb{E}[X^2 \\mid Y]\\bigr]} \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X^2]}`,
        1575,
        648,
        30,
        'formula',
        {color: P.white, a: clamp(tCollapseLie * 1.4), write: tCollapseLie, glow: 10},
      );
      if (tLineCLock > 0.005) {
        safeText(g, 'Line (c) Locked  (Plain Numbers)', 1575, 718, 20, 'gloss', {
          color: P.cyan,
          a: tLineCLock,
          weight: 700,
        });
      }
    }

    // Coral Spotlight on the exact measured Trailing Term -E[(E[X|Y])^2] awaiting its twin!
    if (tCoralTwin > 0.005) {
      drawBrace(g, 633, 871, 682, {dir: 'down', depth: 16, color: P.coral, st: 2.6, a: tCoralTwin, glow: 12});
      safeText(g, 'Awaiting Its Exact Twin', 752, 726, 22, 'anchor', {
        color: P.coral,
        a: tCoralTwin,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s14: Proof Lines (d) and (e) — Summoning the Twin & The Clean Cancellation
  // frames=4320, speechFrames=4281, maxAnimFinish<=4266
  // =========================================================================
  s14_ltv_proof_step2_cancellation: (g, b) => {
    const intro = b.intro(0.45);
    const tDefineZ = onAt(b, 184, 90); // SEG 01: "view E[X|Y] simply as one variable Z" (184..439)
    const tVarZ = onAt(b, 550, 96); // SEG 02: "var(Z) = E[Z^2] - (E[Z])^2" (550..866)
    const tSubFirst = onAt(b, 1010, 96); // SEG 03: "Replacing Z by E[X|Y] makes first term E[(E[X|Y])^2]" (1010..1343)
    const tHighlightEZ = onAt(b, 1441, 66); // SEG 04: "What about E[Z] in the second term" (1441..1540)
    const tLieCollapse = onAt(b, 1798, 96); // SEG 05: "By LIE once more, E[E[X|Y]] = E[X]" (1798..2042)
    const tLineD = onAt(b, 2155, 108); // SEG 06-07: "Thus Line D locks cleanly..." (2155..2732)
    const tStackPhase = onAt(b, 2814, 72); // SEG 08: "Now stack Line C directly above Line D..." (2814..2975)
    const tAddBar = onAt(b, 3023, 66); // SEG 08: "and add them term by term" (3023..3092)
    const tSlash = onAt(b, 3368, 96); // SEG 09: "minus and plus copies annihilate cleanly to zero" (3368..3504)
    const tSurvive = onAt(b, 3589, 108); // SEG 10: "All that survives is E[X^2] - (E[X])^2" (3589..3810)
    const tEqualsVar = onAt(b, 3870, 90); // SEG 10: "which equals var(X)" (3870..3936)
    const tQed = onAt(b, 4126, 90); // SEG 11: "4.5 crisp lines of algebra, LTV is proved" (4126..4249, settles 4216 <= 4266)

    const [p1Out, p2In] = phaseSwap(tStackPhase);

    // ---- PHASE 1 (f = 0..2850): Deriving Line (d) via Z := E[X | Y] ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'The 4.5-Line Proof  ·  Summoning the Twin', 960, 64, 32, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Step 1: Let Z := E[X | Y]
      if (tDefineZ > 0.005) {
        g.tex(
          `\\text{Let}\\quad \\textcolor{${P.green}}{Z} \\;:=\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}`,
          960,
          172,
          42,
          'formula',
          {color: P.white, a: a1 * clamp(tDefineZ * 1.4), write: tDefineZ, glow: 12},
        );
        safeText(g, 'One Single Random Variable', 960, 228, 22, 'gloss', {
          color: P.green,
          a: a1 * tDefineZ * 0.9,
          weight: 700,
        });
      }

      // Step 2: Apply Variance Shortcut to Z
      if (tVarZ > 0.005) {
        g.tex(
          `\\operatorname{var}(\\textcolor{${P.green}}{Z}) \\;=\\; \\mathbb{E}[\\textcolor{${P.green}}{Z}^2] \\;-\\; \\bigl(\\mathbb{E}[\\textcolor{${P.green}}{Z}]\\bigr)^2`,
          960,
          324,
          42,
          'formula',
          {color: P.white, a: a1 * clamp(tVarZ * 1.4), write: tVarZ, glow: 10},
        );
      }

      // Step 3: Substitute Z = E[X | Y] -> reveal coral +E[(E[X|Y])^2] & LIE collapse on second term
      if (tSubFirst > 0.005) {
        drawCalloutArc(g, [960, 372], [960, 434], {
          bend: 0,
          color: P.green,
          st: 2.4,
          a: a1 * tSubFirst,
          t: tSubFirst,
          arrow: true,
          glow: 8,
        });
        g.tex(
          `\\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} \\;=\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]} \\;-\\; \\bigl(\\textcolor{${P.gold}}{\\mathbb{E}[\\mathbb{E}[X \\mid Y]]}\\bigr)^2`,
          960,
          488,
          38,
          'formula',
          {color: P.white, a: a1 * clamp(tSubFirst * 1.4), write: tSubFirst, glow: 10},
        );
        drawBrace(g, 823, 1077, 536, {dir: 'down', depth: 14, color: P.coral, st: 2.2, a: a1 * tSubFirst, glow: 10});
        safeText(g, 'Positive Coral Twin', 950, 576, 21, 'anchor', {
          color: P.coral,
          a: a1 * tSubFirst,
          weight: 700,
        });
      }

      // Step 4: Spotlight & LIE Collapse of E[E[X | Y]] -> E[X]
      if (tHighlightEZ > 0.005) {
        drawBrace(g, 1136, 1382, 536, {dir: 'down', depth: 14, color: P.gold, st: 2.2, a: a1 * tHighlightEZ, glow: 8});
      }
      if (tLieCollapse > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr]} \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]} \\quad (\\text{LIE})`,
          1285,
          592,
          26,
          'formula',
          {color: P.gloss, a: a1 * clamp(tLieCollapse * 1.4), write: tLieCollapse, glow: 8},
        );
      }

      // Step 5: Locked Line (d) at lower stage (y = 746)
      if (tLineD > 0.005) {
        g.line([230, 660, 1690, 660], P.gold, 1.5, a1 * tLineD * 0.55, false, false, true);
        g.tex(
          `\\textcolor{${P.gold}}{\\text{(d)}}\\quad \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} \\;=\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]} \\;-\\; \\bigl(\\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\bigr)^2`,
          960,
          748,
          42,
          'formula',
          {color: P.white, a: a1 * clamp(tLineD * 1.4), write: tLineD, glow: 12},
        );
      }
    }

    // ---- PHASE 2 (f = 2855..4320): Vertical Alignment (c) + (d), Twin Coral Slashes, Q.E.D. ----
    if (p2In > 0.004) {
      const a2 = p2In;

      safeText(g, 'The 4.5-Line Proof  ·  Clean Cancellation', 960, 64, 33, 'anchor', {
        color: P.gold,
        a: a2,
        weight: 700,
      });

      // Exact aligned vertical addition tableau centered cleanly on stage (left x = 355):
      // Line (c) uses \; before '=' so '=' and the stacked coral cross-terms -E[(E[X|Y])^2] & +E[(E[X|Y])^2]
      // align directly in the exact same horizontal column [900..1156]!
      const dimAfterCancel = mix(1.0, 0.72, ease(tSlash));

      // Line (c) at y = 238
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(c)}}\\quad \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]}\\; \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X^2]} \\;-\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]}`,
        355,
        238,
        38,
        'formula',
        {color: P.white, align: 'left', a: a2 * dimAfterCancel, glow: 8},
      );

      // Line (d) directly below at y = 360, using \phantom{\mathbb{E}[X^2]} to align +E[(E[X|Y])^2] straight beneath -E[(E[X|Y])^2]!
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(d)}}\\quad \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} \\;=\\; \\phantom{\\mathbb{E}[X^2]} \\;+\\; \\textcolor{${P.coral}}{\\mathbb{E}\\!\\left[(\\mathbb{E}[X \\mid Y])^2\\right]} \\;-\\; \\bigl(\\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\bigr)^2`,
        355,
        360,
        38,
        'formula',
        {color: P.white, align: 'left', a: a2 * dimAfterCancel, glow: 8},
      );

      // Summation "+" and sweeping horizontal golden summation bar at y = 438
      if (tAddBar > 0.005) {
        const uBar = ease(tAddBar);
        g.tex(`\\textcolor{${P.gold}}{+}`, 295, 360, 42, 'formula', {a: a2 * tAddBar, glow: 12});
        g.line([325, 438, mix(325, 1615, uBar), 438], P.gold, 3.2, a2 * tAddBar, false, true, false, 12);
      }

      // Twin Diagonal Coral Cancellation Slashes striking ONLY the vertically stacked coral cross-terms!
      if (tSlash > 0.005) {
        const uSl = ease(tSlash);
        // Exact measured column of E[(E[X|Y])^2]: x in [896..1156]
        const sx0 = 892;
        const sx1 = 1160;
        // Slash 1 across Line (c)'s -E[(E[X|Y])^2]
        g.line([sx0, 268, mix(sx0, sx1, uSl), mix(268, 206, uSl)], P.coral, 4.2, a2 * tSlash, false, true, false, 14);
        // Slash 2 across Line (d)'s +E[(E[X|Y])^2]
        g.line([sx0, 390, mix(sx0, sx1, uSl), mix(390, 328, uSl)], P.coral, 4.2, a2 * tSlash, false, true, false, 14);

        // Crisp annihilation indicator centered right above the slashed column
        g.tex(`\\textcolor{${P.coral}}{\\text{Cancel to } 0}`, 1026, 158, 26, 'formula', {
          a: a2 * clamp(tSlash * 1.4),
          write: tSlash,
          glow: 10,
        });
      }

      // Surviving Sum directly below the summation bar (y = 532)
      if (tSurvive > 0.005) {
        g.tex(
          `\\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X^2]} \\;-\\; \\bigl(\\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\bigr)^2`,
          960,
          532,
          38,
          'formula',
          {color: P.white, a: a2 * clamp(tSurvive * 1.4), write: tSurvive, glow: 10},
        );
      }

      // Final Identification = var(X) & Radiant Law of Total Variance Lock (y = 734)
      if (tEqualsVar > 0.005) {
        drawBrace(g, 1095, 1401, 578, {dir: 'down', depth: 16, color: P.cyan, st: 2.4, a: a2 * tEqualsVar, glow: 10});
        g.tex(`\\textcolor{${P.cyan}}{=\\; \\operatorname{var}(X)}`, 1248, 622, 28, 'formula', {
          a: a2 * clamp(tEqualsVar * 1.4),
          write: tEqualsVar,
          glow: 10,
        });

        g.tex(
          `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(X \\mid Y)\\bigr]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[X \\mid Y]\\bigr)}`,
          960,
          734,
          46,
          'formula',
          {color: P.white, a: a2 * clamp(tEqualsVar * 1.4), write: tEqualsVar, glow: 16},
        );
      }

      // Q.E.D. Seal (settles f = 4216 <= 4266)
      if (tQed > 0.005) {
        drawCheckMark(g, 288, 734, 21, P.gold, {st: 3.4, a: a2 * tQed, glow: 12});
        g.line([360, 796, 1560, 796], P.gold, 2.0, a2 * tQed * 0.65, false, false, false, 8);
        safeText(g, 'Law of Total Variance  ·  Proved in 4.5 Lines', 960, 828, 24, 'anchor', {
          color: P.gold,
          a: a2 * tQed,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s15: Proof Fluency vs. Living Intuition (Inference Preview & Classroom Bridge)
  // frames=3475, speechFrames=3436, maxAnimFinish<=3421
  // =========================================================================
  s15_proof_without_intuition_bridge: (g, b) => {
    const intro = b.intro(0.45);
    const tStepBack = onAt(b, 396, 84); // SEG 02: "proofs that conveys almost zero intuition" (396..502)
    const tFluency = onAt(b, 726, 78); // SEG 03-04: "workout in symbol fluency, never confuse RV with number" (726..949)
    const tDivider = onAt(b, 1159, 66); // SEG 05: "what a law feels like in the real world" (1159..1295)
    const tInferHdr = onAt(b, 1472, 72); // SEG 06: "deep interpretation awaiting us in statistical inference" (1472..1615)
    const tEstimator = onAt(b, 1739, 96); // SEG 07: "viewing E[X|Y] as an optimal estimator of X from Y" (1739..1954)
    const tErrorLeg = onAt(b, 2021, 90); // SEG 08: "conditional variance measures mean squared estimation error" (2021..2168)
    const tPythag = onAt(b, 2372, 96); // SEG 09: "turns total variance into signal variance plus irreducible noise variance" (2372..2608)
    const tQuizHdr = onAt(b, 2816, 78); // SEG 10: "vivid classroom quiz example to make both terms click" (2816..3030)
    const tDots = onAt(b, 3104, 150); // SEG 11: "thirty ordinary students turn nested expectations into meaning" (3104..3402, settles 3254 <= 3421)

    safeText(g, 'From Symbol Fluency to Living Intuition', 960, 64, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x = 90..695): Compact 4.5-Line Proof Receding Softly ----
    const boardDim = mix(0.96, 0.44, ease(tStepBack));
    safeText(g, 'The Chalkboard Proof', 392, 154, 24, 'anchor', {
      color: P.gloss,
      a: intro * boardDim,
      weight: 700,
    });
    const proofLines: readonly [string, number][] = [
      [`\\text{(a)}\\; \\operatorname{var}(X) = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2`, 228],
      [`\\text{(b)}\\; \\operatorname{var}(X \\mid Y) = \\mathbb{E}[X^2 \\mid Y] - (\\mathbb{E}[X \\mid Y])^2`, 300],
      [`\\text{(c)}\\; \\mathbb{E}[\\operatorname{var}(X \\mid Y)] = \\mathbb{E}[X^2] - \\mathbb{E}[(\\mathbb{E}[X \\mid Y])^2]`, 372],
      [`\\text{(d)}\\; \\operatorname{var}(\\mathbb{E}[X \\mid Y]) = \\mathbb{E}[(\\mathbb{E}[X \\mid Y])^2] - (\\mathbb{E}[X])^2`, 444],
      [`\\textcolor{${P.cyan}}{\\operatorname{var}(X)} = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`, 526],
    ];
    proofLines.forEach(([tex, py], idx) => {
      g.tex(tex, 108, py, idx === 4 ? 23 : 20, 'formula', {
        color: P.white,
        align: 'left',
        a: intro * (idx === 4 ? mix(1.0, 0.65, ease(tStepBack)) : boardDim),
      });
    });

    if (tStepBack > 0.005) {
      g.line([112, 586, 668, 586], P.axis, 1.2, tStepBack * 0.55, false, false, true);
      safeText(g, 'Algebraic Cancellation  ·  Low Intuition', 390, 636, 22, 'gloss', {
        color: P.coral,
        a: tStepBack * 0.92,
        weight: 700,
      });
    }

    if (tFluency > 0.005) {
      drawCheckMark(g, 165, 728, 17, P.green, {st: 3.0, a: tFluency, glow: 8});
      safeText(g, 'Symbol Fluency Mastered', 415, 712, 23, 'anchor', {
        color: P.green,
        a: tFluency,
        weight: 700,
      });
      safeText(g, 'Random Variables  vs.  Fixed Numbers', 415, 750, 20, 'gloss', {
        color: P.gloss,
        a: tFluency * 0.9,
      });
    }

    // Vertical stage divider
    if (tDivider > 0.005) {
      g.line([725, 134, 725, 836], P.gold, 1.4, tDivider * 0.45, false, false, true);
    }

    // ---- UPPER-RIGHT HORIZON (x = 760..1840, y = 135..500): Statistical Inference Orthogonal Decomposition ----
    if (tInferHdr > 0.005) {
      safeText(g, 'Future Horizon  ·  Statistical Inference', 1300, 152, 26, 'anchor', {
        color: P.cyan,
        a: tInferHdr,
        weight: 700,
      });
    }

    // Orthogonal Right-Triangle Signal + Noise Geometry (origin O, estimator E, true target X)
    const ox = 825;
    const oy = 428;
    const ex = 1155;
    const ey = oy;
    const xx = ex;
    const xy = 224;

    if (tEstimator > 0.005) {
      const uE = ease(tEstimator);
      // Measurement subspace baseline (dashed, arrow=false!)
      g.line([ox - 24, oy, ex + 54, oy], P.axis, 1.6, tEstimator * 0.65, false, false, true);
      // Signal Estimator Leg: O -> \hat{X} = E[X | Y]
      const curEx = mix(ox, ex, uE);
      g.line([ox, oy, curEx, ey], P.green, 4.4, tEstimator, uE > 0.35, true, false, 12);
      drawGlowDot(g, ox, oy, 5.5, P.white, {a: tEstimator, glow: 8});
      if (uE > 0.5) {
        drawGlowDot(g, ex, ey, 7.0, P.green, {a: ease((uE - 0.5) / 0.5), glow: 12});
      }
      g.tex(`\\textcolor{${P.green}}{\\hat{X} = \\mathbb{E}[X \\mid Y]}`, (ox + ex) * 0.5, oy + 36, 25, 'formula', {
        a: clamp(tEstimator * 1.4),
        write: tEstimator,
        glow: 8,
      });
      safeText(g, 'Optimal Estimator', (ox + ex) * 0.5, oy + 72, 20, 'gloss', {
        color: P.green,
        a: tEstimator * 0.9,
      });
    }

    if (tErrorLeg > 0.005) {
      const uErr = ease(tErrorLeg);
      const curXy = mix(ey, xy, uErr);
      // Perpendicular Estimation Error Leg: \hat{X} -> X
      g.line([ex, ey, xx, curXy], P.purple, 4.4, tErrorLeg, uErr > 0.35, true, false, 12);
      // Right-angle orthogonality square tick at (ex, ey)
      const sq = 16;
      g.path(
        [
          [ex - sq, ey],
          [ex - sq, ey - sq],
          [ex, ey - sq],
        ],
        P.gold,
        2.0,
        tErrorLeg * 0.85,
        false,
        false,
        6,
      );
      if (uErr > 0.5) {
        drawGlowDot(g, xx, xy, 7.5, P.cyan, {a: ease((uErr - 0.5) / 0.5), glow: 14});
        g.tex(`\\textcolor{${P.cyan}}{X}`, xx + 24, xy - 4, 28, 'formula', {
          a: ease((uErr - 0.5) / 0.5),
          glow: 10,
        });
      }
      g.tex(`\\textcolor{${P.purple}}{X - \\hat{X}}`, ex + 64, (ey + xy) * 0.5, 25, 'formula', {
        a: clamp(tErrorLeg * 1.4),
        write: tErrorLeg,
        glow: 8,
      });
    }

    if (tPythag > 0.005) {
      const uH = ease(tPythag);
      // Translucent orthogonal interior triangle
      g.poly(
        [
          [ox, oy],
          [ex, ey],
          [xx, xy],
        ],
        {fill: P.cyan, fillAlpha: 0.1, a: tPythag, st: 0, main: false},
      );
      // Total Variance Hypotenuse: O -> X
      g.line([ox, oy, mix(ox, xx, uH), mix(oy, xy, uH)], P.cyan, 4.0, tPythag, uH > 0.35, true, false, 12);

      // Signal + Irreducible Noise Formula Stack (x = 1565, cleanly right of triangle!)
      g.tex(`\\textcolor{${P.cyan}}{\\operatorname{var}(X)}`, 1565, 240, 32, 'formula', {
        a: clamp(tPythag * 1.4),
        write: tPythag,
        glow: 10,
      });
      g.tex(
        `=\\; \\textcolor{${P.green}}{\\operatorname{var}(\\hat{X})} \\;+\\; \\textcolor{${P.purple}}{\\mathbb{E}[(X - \\hat{X})^2]}`,
        1565,
        312,
        29,
        'formula',
        {color: P.white, a: clamp(tPythag * 1.4), write: tPythag, glow: 10},
      );
      g.tex(
        `\\textcolor{${P.green}}{\\text{Signal}} \\;+\\; \\textcolor{${P.purple}}{\\text{Irreducible Noise}}`,
        1565,
        396,
        28,
        'formula',
        {color: P.white, a: clamp(tPythag * 1.4), write: tPythag, glow: 8},
      );
    }

    // ---- LOWER-RIGHT HORIZON (x = 760..1840, y = 532..845): Classroom Quiz Bridge (30 Student Dots) ----
    if (tQuizHdr > 0.005) {
      g.line([768, 536, 1835, 536], P.axis, 1.3, tQuizHdr * 0.5, false, false, true);
      safeText(g, 'Concrete Intuition Now  ·  Classroom Quiz', 1300, 582, 27, 'anchor', {
        color: P.gold,
        a: tQuizHdr,
        weight: 700,
      });
    }

    if (tDots > 0.005) {
      const axQ = createAxes2D({
        x0: 815,
        x1: 1795,
        y0: 766,
        y1: 650,
        xRange: [35, 100],
        yRange: [0, 1],
      });
      g.line([axQ.x0, axQ.y0, axQ.x1 + 18, axQ.y0], P.gloss, 2.2, tDots * 0.88, true, false);
      for (const tk of [50, 60, 70, 80, 90, 100]) {
        const tx = axQ.px(tk);
        g.line([tx, axQ.y0 - 5, tx, axQ.y0 + 6], P.gloss, 1.6, tDots * 0.78);
        g.tex(`${tk}`, tx, axQ.y0 + 28, 20, 'formula', {color: P.gloss, a: tDots * 0.85});
      }

      // 30 Ordinary Student Dots Blooming Organically in Two Distinct Sections
      PREVIEW_STUDENTS.forEach((stDot, idx) => {
        const prog = ease(clamp(tDots * 1.55 - (idx / PREVIEW_STUDENTS.length) * 0.55));
        if (prog <= 0.01) return;
        const sx = axQ.px(stDot.x);
        const sy = axQ.y0 + stDot.dy * prog;
        const col = stDot.isSec1 ? P.cyan : P.gold;
        drawGlowDot(g, sx, sy, 6.2 * prog, col, {a: prog * 0.94, glow: 10});
      });

      safeText(g, '20 Students  (Mid Cluster)', axQ.px(60), 648, 21, 'anchor', {
        color: P.gold,
        a: tDots,
        weight: 700,
      });
      safeText(g, '10 Students  (High Cluster)', axQ.px(90), 648, 21, 'anchor', {
        color: P.cyan,
        a: tDots,
        weight: 700,
      });
      safeText(g, '30 Ordinary Students  ·  Score Line', 1305, 830, 21, 'gloss', {
        color: P.gloss,
        a: tDots * 0.9,
      });
    }
  },

  // =========================================================================
  // s16: 300gsm Archival Cotton-Paper Plate #1 · LIE & LTV Codex (§4.3)
  // frames=4001, speechFrames=3905
  // - EXCLUSIVELY PAPER_INK.* inside the plate + fountain-pen g.tex
  // - ALL animations settle STRICTLY BEFORE floor(0.65 * 4001) = 2600!
  //   (last cue tSlashes finishes at f = 2594 < 2600 -> 60f shimmer = 0!)
  // =========================================================================
  s16_lie_ltv_laws_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLeftCol = onAt(b, 402, 72); // SEG 02: left column numbers -> RVs (settles 474)
    const tNumToRv = onAt(b, 688, 84); // SEG 03: fixed Y=y number vs open Y RV g(Y) (settles 772)
    const tLie = onAt(b, 1152, 84); // SEG 04: EVR -> LIE E[E[X|Y]] = E[X] (settles 1236)
    const tStick = onAt(b, 1687, 90); // SEG 05: hand-inked broken-stick triangle -> l/4 (settles 1777)
    const tRightCol = onAt(b, 2098, 90); // SEG 06: right column var(X|Y) + cancellation proof (settles 2188)
    const tSlashes = onAt(b, 2522, 72); // SEG 07: vermilion slashes + LTV lock + compass (settles 2594 < 2600!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y=885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 124);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate I  ·  Iterated Expectation & Variance', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 12  ·  § 4.3', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 401});

    // Center Vertical Spine
    if (tLeftCol > 0.005) {
      g.inkLine([960, py + 82, 960, py + 616], INK.faintRule, {
        st: 1.4,
        a: tLeftCol * 0.65,
        t: tLeftCol,
        wobble: 0.24,
        wetTip: false,
        seed: 403,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..940): Numbers -> Random Variables, LIE & Broken Stick
    // =========================================================================
    if (tLeftCol > 0.005) {
      g.watercolor([px + 48, py + 82, 790, 530], INK.prussianWash, {a: tLeftCol * 0.08, t: tLeftCol, seed: 407});
      safeText(g, '(I)  Numbers to Random Variables & LIE', px + 64, py + 112, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftCol,
        align: 'left',
        weight: 700,
      });

      // Number -> Random Variable Elevation (y = py + 158..236)
      if (tNumToRv > 0.005) {
        g.tex(
          `\\textcolor{${INK.ochre}}{Y = y} \\;\\longmapsto\\; \\textcolor{${INK.emerald}}{\\mathbb{E}[X \\mid Y = y]} = g(y) \\quad (\\text{number})`,
          548,
          py + 162,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tNumToRv * 1.3), write: tNumToRv, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.ochre}}{\\text{Open } Y} \\;\\longmapsto\\; \\textcolor{${INK.emerald}}{\\mathbb{E}[X \\mid Y]} = g(Y) \\quad (\\text{random variable})`,
          548,
          py + 218,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tNumToRv * 1.3), write: tNumToRv, ink: 'fountain'},
        );
      }

      // Law of Iterated Expectations via Expected Value Rule (y = py + 266..398)
      if (tLie > 0.005) {
        g.booktabsRule(px + 68, 926, py + 258, INK.faintRule, {a: tLie * 0.65, t: tLie, double: false, seed: 411});
        g.watercolor([px + 72, py + 270, 744, 128], INK.emeraldWash, {a: tLie * 0.16, t: tLie, seed: 419});

        g.tex(
          `\\mathbb{E}[g(Y)] \\;=\\; \\sum_y \\mathbb{E}[X \\mid Y = y]\\,P(Y = y) \\qquad (\\text{EVR})`,
          548,
          py + 300,
          22,
          'formula',
          {color: INK.sepia, a: clamp(tLie * 1.3), write: tLie, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.emerald}}{\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr]} \\;=\\; \\textcolor{${INK.prussian}}{\\mathbb{E}[X]}`,
          548,
          py + 364,
          31,
          'formula',
          {color: INK.carbon, a: clamp(tLie * 1.3), write: tLie, ink: 'fountain'},
        );
      }

      // Hand-Inked Broken-Stick Triangle Miniature & Two-Line Victory (y = py + 422..600)
      if (tStick > 0.005) {
        g.booktabsRule(px + 68, 926, py + 416, INK.faintRule, {a: tStick * 0.65, t: tStick, double: false, seed: 421});
        safeText(g, 'Broken Stick  ·  Two-Line Solution', px + 68, py + 444, 20, 'gloss', {
          color: INK.ochre,
          a: tStick,
          align: 'left',
          weight: 700,
        });

        // Hand-inked right triangle 0 <= x <= y <= l (clean daylight below heading!)
        const tx0 = px + 96;
        const tyBot = py + 596;
        const triS = 104;
        const tx1 = tx0 + triS;
        const tyTop = tyBot - triS;

        // Filled right triangle (vertices: (0,0), (0,l), (l,l) -> 0 <= x <= y <= l)
        g.poly(
          [
            [tx0, tyBot],
            [tx0, tyTop],
            [tx1, tyTop],
          ],
          {fill: INK.prussianWash, fillAlpha: 0.28, a: tStick, st: 0},
        );
        // Axes (x horizontal, y vertical)
        g.inkLine([tx0 - 8, tyBot, tx1 + 18, tyBot], INK.carbon, {st: 1.6, a: tStick * 0.9, arrow: true, wobble: 0.18, wetTip: false, seed: 431});
        g.inkLine([tx0, tyBot + 8, tx0, tyTop - 16], INK.carbon, {st: 1.6, a: tStick * 0.9, arrow: true, wobble: 0.18, wetTip: false, seed: 433});
        // Top wall y = l & hypotenuse x = y
        g.inkLine([tx0, tyTop, tx1, tyTop], INK.prussian, {st: 1.8, a: tStick * 0.92, t: tStick, wobble: 0.18, wetTip: false, seed: 439});
        g.inkLine([tx0, tyBot, tx1, tyTop], INK.prussian, {st: 2.0, a: tStick * 0.94, t: tStick, wobble: 0.18, wetTip: false, seed: 443});
        // Glowing emerald conditional-midpoint ridge x = y / 2 (from (0,0) to (l/2, l))
        const midTopX = tx0 + triS * 0.5;
        g.inkLine([tx0, tyBot, midTopX, tyTop], INK.emerald, {st: 2.2, a: tStick, t: tStick, dashed: true, wobble: 0.16, wetTip: false, seed: 449});
        // Ochre balance dot at (l/4, l/2)
        g.dot(tx0 + triS * 0.25, tyBot - triS * 0.5, 4.2, INK.ochre, tStick);

        g.tex(`x`, tx1 + 26, tyBot + 2, 18, 'formula', {color: INK.prussian, a: tStick, ink: 'fountain'});
        g.tex(`y`, tx0 + 18, tyTop - 16, 18, 'formula', {color: INK.ochre, a: tStick, ink: 'fountain'});
        g.tex(`l`, tx0 - 16, tyTop + 2, 18, 'formula', {color: INK.sepia, a: tStick, ink: 'fountain'});

        // Two-line broken-stick algebra right beside the triangle (cx = 648)
        g.tex(
          `\\textcolor{${INK.emerald}}{\\mathbb{E}[X \\mid Y]} = \\frac{\\textcolor{${INK.ochre}}{Y}}{2}, \\qquad \\textcolor{${INK.ochre}}{Y} \\sim \\text{Unif}[0, l]`,
          648,
          py + 506,
          23,
          'formula',
          {color: INK.carbon, a: clamp(tStick * 1.3), write: tStick, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.prussian}}{\\mathbb{E}[X]} = \\mathbb{E}\\!\\left[\\frac{Y}{2}\\right] = \\frac{1}{2}\\cdot\\frac{l}{2} = \\textcolor{${INK.ochre}}{\\frac{l}{4}}`,
          648,
          py + 572,
          26,
          'formula',
          {color: INK.carbon, a: clamp(tStick * 1.3), write: tStick, ink: 'fountain'},
        );
      }
    }

    // =========================================================================
    // RIGHT COLUMN (x = 976..1764): Sister RV var(X|Y) & Complete Cancellation Proof
    // =========================================================================
    if (tRightCol > 0.005) {
      g.watercolor([976, py + 82, 788, 530], INK.irisWash, {a: tRightCol * 0.08, t: tRightCol, seed: 457});
      safeText(g, '(II)  Conditional Variance & 4.5-Line Proof', 992, py + 112, 22, 'gloss', {
        color: INK.iris,
        a: tRightCol,
        align: 'left',
        weight: 700,
      });

      // Sister RV Definition (cx = 1370, y = py + 166)
      g.tex(
        `\\textcolor{${INK.iris}}{\\operatorname{var}(X \\mid Y)} \\;=\\; \\mathbb{E}\\!\\left[(X - \\mathbb{E}[X \\mid Y])^2 \\mid Y\\right]`,
        1370,
        py + 166,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
      g.booktabsRule(992, px + pw - 64, py + 210, INK.faintRule, {a: tRightCol * 0.65, t: tRightCol, double: false, seed: 461});

      // Aligned 4.5-Line Cancellation Proof Block: (b), (c), (d) (left-aligned x = 1004)
      g.tex(
        `\\textcolor{${INK.ochre}}{\\text{(b)}}\\;\\; \\textcolor{${INK.iris}}{\\operatorname{var}(X \\mid Y)} = \\mathbb{E}[X^2 \\mid Y] - (\\mathbb{E}[X \\mid Y])^2`,
        1004,
        py + 252,
        22,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.ochre}}{\\text{(c)}}\\;\\; \\textcolor{${INK.iris}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]}\\, = \\mathbb{E}[X^2] - \\textcolor{${INK.vermilion}}{\\mathbb{E}[(\\mathbb{E}[X \\mid Y])^2]}`,
        1004,
        py + 318,
        22,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.ochre}}{\\text{(d)}}\\;\\; \\textcolor{${INK.emerald}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])} = \\phantom{\\mathbb{E}[X^2]} + \\textcolor{${INK.vermilion}}{\\mathbb{E}[(\\mathbb{E}[X \\mid Y])^2]} - (\\mathbb{E}[X])^2`,
        1004,
        py + 382,
        22,
        'formula',
        {color: INK.carbon, align: 'left', a: clamp(tRightCol * 1.3), write: tRightCol, ink: 'fountain'},
      );
    }

    // Vermilion Cancellation Slashes, Hero LTV Lock & Bottom Mental Compass (settles f = 2594 < 2600!)
    if (tSlashes > 0.005) {
      // Twin hand-inked vermilion slashes across ONLY the vertically aligned vermilion cross-terms in (c) and (d)
      const vX0 = 1276;
      const vX1 = 1430;
      g.inkLine([vX0, py + 334, vX1, py + 300], INK.vermilion, {
        st: 2.6,
        a: tSlashes,
        t: tSlashes,
        wobble: 0.22,
        wetTip: false,
        seed: 463,
      });
      g.inkLine([vX0, py + 398, vX1, py + 364], INK.vermilion, {
        st: 2.6,
        a: tSlashes,
        t: tSlashes,
        wobble: 0.22,
        wetTip: false,
        seed: 467,
      });
      g.tex(`\\textcolor{${INK.vermilion}}{\\text{cancel}}`, 1515, py + 318, 19, 'formula', {
        a: tSlashes,
        ink: 'fountain',
      });

      // Summation hairline + radiant gold-wash hero Law of Total Variance
      g.booktabsRule(992, px + pw - 64, py + 422, INK.carbon, {a: tSlashes * 0.8, t: tSlashes, double: false, seed: 479});
      g.watercolor([994, py + 438, 748, 114], INK.goldWash, {a: tSlashes * 0.22, t: tSlashes, seed: 487});
      g.tex(
        `\\textcolor{${INK.prussian}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${INK.iris}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} \\;+\\; \\textcolor{${INK.emerald}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
        1370,
        py + 494,
        29,
        'formula',
        {color: INK.carbon, a: clamp(tSlashes * 1.3), write: tSlashes, ink: 'fountain'},
      );

      // Subtle hand-inked twin-spread gloss beneath LTV
      safeText(g, 'Within-World Spread  +  Between-World Spread', 1370, py + 584, 20, 'gloss', {
        color: INK.sepia,
        a: tSlashes * 0.92,
        weight: 700,
      });

      // Bottom Full-Width Mental Compass Band (y = py + 626..704)
      g.booktabsRule(px + 48, px + pw - 48, py + 626, INK.faintRule, {
        a: tSlashes * 0.72,
        t: tSlashes,
        double: false,
        seed: 491,
      });
      g.watercolor([px + 135, py + 640, pw - 270, 58], INK.goldWash, {
        a: tSlashes * 0.18,
        t: tSlashes,
        seed: 499,
      });
      g.tex(
        `\\text{Mental Compass:}\\quad \\textcolor{${INK.emerald}}{\\text{Expectation}} \\;\\Rightarrow\\; \\text{1 Term (LIE)} \\qquad\\mid\\qquad \\textcolor{${INK.iris}}{\\text{Variance}} \\;\\Rightarrow\\; \\text{2 Terms (LTV)}`,
        960,
        py + 670,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tSlashes * 1.3), write: tSlashes, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 503});
    safeText(g, 'Conditional Expectation & Variance as Random Variables', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.3', px + pw - 46, py + ph - 30, 19, 'source', {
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
