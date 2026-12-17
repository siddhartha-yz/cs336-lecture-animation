import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Cam3D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L20 Act 5
// (Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact Binomial(n, p) PMF via stable recurrence (zero factorial overflow). */
function buildBinomialPmf(n: number, p: number): number[] {
  const pmf = new Array<number>(n + 1).fill(0);
  const q = 1 - p;
  pmf[0] = Math.pow(q, n);
  for (let k = 1; k <= n; k++) {
    pmf[k] = pmf[k - 1] * ((n - k + 1) / k) * (p / q);
  }
  return pmf;
}

const BINOM_36: readonly number[] = buildBinomialPmf(36, 0.5);
const BINOM_16: readonly number[] = buildBinomialPmf(16, 0.5);

/** Exact discrete convolution for Act 2 Period-3 callback {1, 4, 7} (mu=32, sigma=6 at n=8). */
const PERIOD3_S8: readonly {k: number; p: number}[] = (() => {
  const base = [0.25, 0, 0, 0.5, 0, 0, 0.25]; // support {1, 4, 7}
  let cur = [...base];
  for (let step = 1; step < 8; step++) {
    const next = new Array<number>(cur.length + base.length - 1).fill(0);
    for (let i = 0; i < cur.length; i++) {
      if (cur[i] === 0) continue;
      for (let j = 0; j < base.length; j++) next[i + j] += cur[i] * base[j];
    }
    cur = next;
  }
  return cur.map((p, idx) => ({k: 8 + idx, p}));
})();

/** Smooth edge-margin fade preventing abrupt 3D quad clipping (zero hard cuts). */
function smoothEdge(val: number, edge0: number, edge1: number): number {
  return ease((val - edge0) / (edge1 - edge0));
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
    fillAlpha = 0.26,
    a = 1,
    steps = 72,
    lineColor,
    st = 3.0,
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
    const sy = Math.max(ax.y1 - 6, Math.min(ax.y0 + 1, ax.py(Math.max(0, fn(xv)))));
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

/** Pure g.poly unit-width discrete bar spanning [xL, xR] from 0 to h (ZERO g.rect()!). */
function drawPolyBar(
  g: Stage,
  ax: Axes2D,
  xL: number,
  xR: number,
  h: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.34,
    lineColor = color,
    st = 2.0,
    a = 1,
    glow = 6,
    padPx = 1.2,
    main = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    lineColor?: string;
    st?: number;
    a?: number;
    glow?: number;
    padPx?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.006 || h <= 1e-6) return;
  const pxL = ax.px(xL) + padPx;
  const pxR = ax.px(xR) - padPx;
  if (pxR - pxL < 1.5) return;
  const yB = ax.py(0);
  const yT = Math.max(ax.y1 - 4, ax.py(h));
  if (yB - yT < 1) return;
  const pts: Point[] = [
    [pxL, yB],
    [pxL, yT],
    [pxR, yT],
    [pxR, yB],
  ];
  g.poly(pts, {fill: color, fill2, fillAlpha, line: lineColor, st, a: clamp(a), glow, main});
}

/** Clean horizontal & optional vertical axis with generous +28px arrowhead clearance. */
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
    axisColor = P.gloss as string,
    gridAlpha = 0.1,
    tickSize = 20,
    tickOffset = 28,
    xTipExtra = 28,
    yTipExtra = 20,
  } = {},
): void {
  if (a <= 0.008) return;
  if (gridAlpha > 0 && showY) {
    for (const xt of xTicks) {
      const sx = ax.px(xt);
      if (sx > ax.x0 + 4 && sx <= ax.x1 + 1) {
        g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, a * gridAlpha, false, false);
      }
    }
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      if (sy < ax.y0 - 4 && sy >= ax.y1 - 1) {
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.0, a * gridAlpha, false, false);
      }
    }
  }
  const lastTickX = xTicks.length > 0 ? Math.max(ax.x1, ax.px(xTicks[xTicks.length - 1]) + xTipExtra) : ax.x1 + xTipExtra;
  const xEnd = Math.min(1856, Math.max(ax.x1 + xTipExtra, lastTickX));
  g.line([ax.x0, ax.y0, xEnd, ax.y0], axisColor, 2.3, a * 0.92, true, true);
  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], axisColor, 1.7, a * 0.84);
    safeText(g, xFmt(xt), sx, ax.y0 + tickOffset, tickSize, 'number', {
      color: P.gloss,
      a: a * 0.92,
    });
  }
  if (showY) {
    g.line([ax.x0, ax.y0, ax.x0, ax.y1 - yTipExtra], axisColor, 2.3, a * 0.92, true, true);
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], axisColor, 1.7, a * 0.84);
      safeText(g, yFmt(yt), ax.x0 - 15, sy, tickSize, 'number', {
        color: P.gloss,
        a: a * 0.92,
        align: 'right',
      });
    }
  }
}

/** Luminous triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {w = 22, h = 14, color = P.gold as string, fillAlpha = 0.34, a = 1, glow = 10} = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.0, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 3.6, P.white, {a: clamp(a * 0.95), glow: glow * 0.7});
}

/** Precision 3B1B caliper measuring horizontal span [xLeft, xRight] at height y. */
function drawCaliper(
  g: Stage,
  xLeft: number,
  xRight: number,
  y: number,
  color: string,
  {
    jawH = 9,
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

/** Pure-poly horizontal proportional metric bar (ZERO g.rect()!). */
function drawHBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.36,
    a = 1,
    glow = 8,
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
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.0, a * 0.92, false, true, false, glow);
  g.line([x0, yB, x1, yB], color, 1.3, a * 0.5, false, false, false, 0);
  g.line([x1, yT, x1, yB], color, 2.6, a * 0.96, false, true, false, glow);
  g.line([x0, yT, x0, yB], color, 1.6, a * 0.72, false, false, false, 0);
}

// ----------------------------------------------------------------------------
// Unified 3D Painter-Sorted Quad Collector for s34 (cinema3d Stage #3)
// Renders 3D Binomial(36, 0.5) Cathedral Prisms + Emerald N(18, 9) Veil + Golden Guillotine
// in ONE unified depth pass with smooth stage-edge feathering (ZERO hard cuts, ZERO bleed!)
// ----------------------------------------------------------------------------

type CathedralQuad = {
  pts: Point[];
  depth: number;
  fill: string;
  fill2?: string;
  line?: string;
  st: number;
  a: number;
  fillAlpha: number;
  glow: number;
  main: boolean;
};

function normVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dotVec3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function pushQuad3D(
  cam: Cam3D,
  out: CathedralQuad[],
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  {
    fill,
    fill2,
    line,
    st = 1.0,
    a = 0.72,
    fillAlpha = 1.0,
    shadeStrength = 0.44,
    glow = 0,
    main = true,
  }: {
    fill: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    shadeStrength?: number;
    glow?: number;
    main?: boolean;
  },
): void {
  if (a <= 0.008) return;
  const s0 = cam.project(p0);
  const s1 = cam.project(p1);
  const s2 = cam.project(p2);
  const s3 = cam.project(p3);
  if (!s0.visible || !s1.visible || !s2.visible || !s3.visible) return;

  const minX = Math.min(s0.x, s1.x, s2.x, s3.x);
  const maxX = Math.max(s0.x, s1.x, s2.x, s3.x);
  const minY = Math.min(s0.y, s1.y, s2.y, s3.y);
  const maxY = Math.max(s0.y, s1.y, s2.y, s3.y);
  // Smooth boundary feathering strictly inside Left 3D Stage (x in [52, 1188], y in [96, 846])
  const edgeFade =
    smoothEdge(minX, 52, 118) *
    smoothEdge(1188 - maxX, 0, 68) *
    smoothEdge(minY, 96, 146) *
    smoothEdge(846 - maxY, 0, 56);
  if (edgeFade <= 0.01) return;

  const d1: Vec3 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  const d2: Vec3 = [p3[0] - p1[0], p3[1] - p1[1], p3[2] - p1[2]];
  const n = normVec3(crossVec3(d1, d2));
  const lambert = Math.abs(dotVec3(n, cam.lightDir));
  const shade = 1 - shadeStrength + shadeStrength * lambert;
  const quadA = clamp(a * shade * edgeFade);
  if (quadA <= 0.01) return;

  out.push({
    pts: [
      [s0.x, s0.y],
      [s1.x, s1.y],
      [s2.x, s2.y],
      [s3.x, s3.y],
    ],
    depth: (s0.depth + s1.depth + s2.depth + s3.depth) * 0.25,
    fill,
    fill2,
    line,
    st,
    a: quadA,
    fillAlpha,
    glow,
    main,
  });
}

function pushPrism3D(
  cam: Cam3D,
  out: CathedralQuad[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  zTop: number,
  {
    fill,
    fill2,
    line,
    st = 1.25,
    a = 0.72,
    fillAlpha = 0.78,
    glow = 0,
    leftWallScale = 1,
    rightWallScale = 1,
  }: {
    fill: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    leftWallScale?: number;
    rightWallScale?: number;
  },
): void {
  if (a <= 0.008 || zTop <= 0.01) return;
  const b00: Vec3 = [x0, y0, 0];
  const b10: Vec3 = [x1, y0, 0];
  const b11: Vec3 = [x1, y1, 0];
  const b01: Vec3 = [x0, y1, 0];
  const t00: Vec3 = [x0, y0, zTop];
  const t10: Vec3 = [x1, y0, zTop];
  const t11: Vec3 = [x1, y1, zTop];
  const t01: Vec3 = [x0, y1, zTop];

  // Top roof face (brightest)
  pushQuad3D(cam, out, t00, t10, t11, t01, {
    fill,
    fill2,
    line,
    st: st * 1.15,
    a: clamp(a * 1.08),
    fillAlpha: clamp(fillAlpha * 1.05),
    shadeStrength: 0.28,
    glow,
  });
  // Front wall (y = y1)
  pushQuad3D(cam, out, b01, b11, t11, t01, {
    fill,
    fill2,
    line,
    st,
    a,
    fillAlpha,
    shadeStrength: 0.42,
    glow: glow * 0.5,
  });
  // Back wall (y = y0)
  pushQuad3D(cam, out, b00, b10, t10, t00, {
    fill,
    fill2,
    line,
    st: st * 0.8,
    a: a * 0.72,
    fillAlpha: fillAlpha * 0.85,
    shadeStrength: 0.52,
  });
  // Left wall (x = x0)
  if (leftWallScale > 0.008) {
    pushQuad3D(cam, out, b00, b01, t01, t00, {
      fill,
      fill2,
      line,
      st: st * 0.9,
      a: a * 0.86 * leftWallScale,
      fillAlpha,
      shadeStrength: 0.48,
    });
  }
  // Right wall (x = x1)
  if (rightWallScale > 0.008) {
    pushQuad3D(cam, out, b10, b11, t11, t10, {
      fill,
      fill2,
      line,
      st: st * 0.9,
      a: a * 0.92 * rightWallScale,
      fillAlpha,
      shadeStrength: 0.38,
    });
  }
}

// ============================================================================
// ACT 5 SCENES — s33_binomial_36_naive_clt .. s40_local_binomial_vs_general_cdf
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s33: Binomial(36, 0.5) — Naive CLT Walkthrough (P(S_36 <= 21) approx 0.8413)
  // frames=3690, speechFrames=3651, maxAnimFinish<=3620 -> 60f shimmer = 0!
  // --------------------------------------------------------------------------
  s33_binomial_36_naive_clt: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 3604 << 3630!)
    const tSetup = onAt(b, 409, 90); // SEG 02: "n[409] equals 36 ... p = 1/2 ... Binomial(36, 1/2)"
    const tBars = onAt(b, 488, 120); // SEG 02: "fair[488] coin flips ... S_36 is binomial"
    const tGoal = onAt(b, 1110, 96); // SEG 03: "P[1110] of S_36 <= 21"
    const tStep1 = onAt(b, 1333, 66); // SEG 04: "Step[1333] one computes exact mean and sd"
    const tMean = onAt(b, 1624, 96); // SEG 05: "E[1624] of S_36 = 36 * 1/2 = 18"
    const tVar = onAt(b, 1926, 96); // SEG 06: "Variance[1926] = np(1-p) = 36 * 1/4 = 9"
    const tSigma = onAt(b, 2300, 96); // SEG 07: "square[2300] root ... sd of 3[2467]"
    const tStep2 = onAt(b, 2551, 72); // SEG 08: "Step[2551] two standardizes S_36 <= 21"
    const tZOne = onAt(b, 2910, 72); // SEG 09: "(21 - 18)/3 = 3/3 = 1[3172]"
    const tPhi1 = onAt(b, 3342, 84); // SEG 10: "Phi[3342] of one"
    const tVal8413 = onAt(b, 3532, 56); // SEG 10: "zero[3532] point eight four one three" (finishes 3588!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Binomial(36, 1/2)  ·  Naive CLT Calculation', 960, 50, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- Persistent Top Setup Strip (y = 112) ----
    if (tSetup > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{S_{36}} \\sim \\mathrm{Binomial}(\\textcolor{${P.cyan}}{36},\\; \\tfrac{1}{2})`,
        540,
        112,
        29,
        'formula',
        {color: P.white, a: clamp(tSetup * 1.4), write: tSetup, glow: 8},
      );
    }
    if (tGoal > 0.008) {
      g.tex(
        `\\text{Target: } P(\\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{21})`,
        1390,
        112,
        29,
        'formula',
        {color: P.white, a: clamp(tGoal * 1.4), write: tGoal, glow: 10},
      );
    }
    g.line([190, 152, 1730, 152], P.axis, 1.2, Math.max(ease(tSetup), ease(tGoal)) * 0.5);

    // ---- UPPER DERIVATION SLOT (y = 178..348): phaseSwap Step 1 Moments -> Step 2 Standardization ----
    const [step1Out, step2In] = phaseSwap(tStep2);

    // Phase 1 (SEG 04-07): Step 1 Exact Integer Moments (3 crisp columns!)
    if (tStep1 > 0.008 && step1Out > 0.008) {
      const a1 = ease(tStep1) * step1Out;
      safeText(g, 'Step 1  ·  Exact Moments', 960, 184, 23, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      if (tMean > 0.008) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.cyan}}{S_{36}}] = 36 \\cdot \\tfrac{1}{2} = \\textcolor{${P.gold}}{18}`,
          395,
          264,
          31,
          'formula',
          {color: P.white, a: clamp(tMean * 1.4) * step1Out, write: tMean, glow: 10},
        );
      }
      if (tVar > 0.008) {
        g.tex(
          `\\operatorname{var}(\\textcolor{${P.cyan}}{S_{36}}) = 36 \\cdot \\tfrac{1}{4} = \\textcolor{${P.gold}}{9}`,
          975,
          264,
          31,
          'formula',
          {color: P.white, a: clamp(tVar * 1.4) * step1Out, write: tVar, glow: 10},
        );
      }
      if (tSigma > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma_{S_{36}}} = \\sqrt{9} = \\textcolor{${P.gold}}{3}`,
          1530,
          264,
          31,
          'formula',
          {color: P.white, a: clamp(tSigma * 1.4) * step1Out, write: tSigma, glow: 12},
        );
      }
    }

    // Phase 2 (SEG 08-10): Step 2 Standardize & Naive CLT Lookup -> Phi(1) = 0.8413
    if (step2In > 0.008) {
      safeText(g, 'Step 2  ·  Standardize & Apply Naive CLT', 960, 180, 23, 'anchor', {
        color: P.green,
        a: step2In,
        weight: 700,
      });

      // Row 1 (y = 248): phaseSwap raw standardization -> Z_36 <= 1
      const [zRawOut, zSimpIn] = phaseSwap(tZOne);
      if (zRawOut > 0.008) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{21}) = P\\!\\left(\\frac{\\textcolor{${P.cyan}}{S_{36}} - 18}{3} \\le \\frac{\\textcolor{${P.gold}}{21} - 18}{3}\\right)`,
          960,
          248,
          32,
          'formula',
          {color: P.white, a: step2In * zRawOut, glow: 10},
        );
      }
      if (zSimpIn > 0.008) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{21}) = P\\!\\left(\\textcolor{${P.gold}}{Z_{36}} \\le \\frac{21 - 18}{3}\\right) = P(\\textcolor{${P.gold}}{Z_{36}} \\le \\textcolor{${P.gold}}{1})`,
          960,
          248,
          32,
          'formula',
          {color: P.white, a: step2In * zSimpIn, glow: 12},
        );
      }

      // Row 2 (y = 330): phaseSwap Phi(1) -> Phi(1) = 0.8413
      const [phiOut, valIn] = phaseSwap(tVal8413);
      if (tPhi1 > 0.008 && phiOut > 0.008) {
        g.tex(
          `P(\\textcolor{${P.gold}}{Z_{36}} \\le \\textcolor{${P.gold}}{1}) \\approx \\textcolor{${P.green}}{\\Phi(1)}`,
          960,
          330,
          35,
          'formula',
          {color: P.white, a: clamp(tPhi1 * 1.4) * step2In * phiOut, write: tPhi1, glow: 12},
        );
      }
      if (valIn > 0.008) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{21}) \\approx \\textcolor{${P.green}}{\\Phi(1)} = \\textcolor{${P.gold}}{0.8413}`,
          960,
          330,
          36,
          'formula',
          {color: P.white, a: step2In * valIn, glow: 14},
        );
        g.line([630, 366, mix(630, 1290, ease(tVal8413)), 366], P.gold, 2.2, step2In * valIn * 0.8, false, false, false, 10);
      }
    }

    // ---- LOWER HERO STAGE (x = 180..1740, y = 408..748): Exact Binomial(36, 0.5) Histogram ----
    if (tBars > 0.008) {
      const aH = ease(tBars);
      const ax = createAxes2D({
        x0: 190,
        x1: 1720,
        y0: 744,
        y1: 408,
        xRange: [7.5, 28.5],
        yRange: [0, 0.155],
      });
      const bellFn = (x: number) => normalPdf(x, 18, 3);

      drawCleanAxes(g, ax, {
        a: aH,
        xTicks: [9, 12, 15, 18, 21, 24, 27],
        yTicks: [],
        showY: false,
        tickSize: 21,
        tickOffset: 28,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.cyan}}{k}`, ax.x1 + 48, ax.y0, 25, 'formula', {a: aH});

      // Exact unit-width Binomial(36, 0.5) bars k = 8..28 (smooth dual-layer crossfade on k > 21!)
      const uGoal = ease(tGoal);
      const uPhi = ease(tPhi1);
      for (let k = 8; k <= 28; k++) {
        const pVal = BINOM_36[k];
        const stagger = ease(clamp(aH * 1.45 - Math.abs(k - 18) * 0.035));
        if (stagger <= 0.01) continue;
        const hCur = pVal * stagger;
        if (k <= 21) {
          const fillA = mix(0.32, 0.42, uGoal) * mix(1.0, 0.62, uPhi);
          drawPolyBar(g, ax, k - 0.5, k + 0.5, hCur, P.cyan, {
            fill2: P.blue,
            fillAlpha: fillA,
            lineColor: P.cyan,
            st: 1.9,
            a: stagger * 0.94,
            glow: mix(4, 10, uGoal),
            padPx: 1.4,
          });
        } else {
          // Right tail bars smoothly dim via mix() once target <= 21 locks (zero ternary snap!)
          const rightA = stagger * mix(0.92, 0.34, uGoal);
          drawPolyBar(g, ax, k - 0.5, k + 0.5, hCur, P.blue, {
            fillAlpha: mix(0.3, 0.14, uGoal),
            lineColor: P.lightCyan,
            st: 1.4,
            a: rightA,
            glow: 0,
            padPx: 1.4,
          });
        }
      }

      // Approximating emerald Normal(18, 9) bell + left shaded area up to x = 21 (SEG 10)
      if (tPhi1 > 0.008) {
        drawShadedUnder(g, ax, bellFn, 7.6, 21.0, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.24,
          a: uPhi,
          steps: 84,
        });
        drawCurve2D(g, ax, bellFn, {
          xMin: 7.6,
          xMax: 28.4,
          color: P.green,
          st: 3.8,
          a: uPhi,
          t: tPhi1,
          glow: 12,
          steps: 108,
        });
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}`, 360, 444, 27, 'formula', {
          a: uPhi,
          glow: 10,
        });
      }

      // Golden Mean Fulcrum & Vertical Symmetry Line at k = 18 (SEG 05)
      if (tMean > 0.008) {
        const aM = ease(tMean);
        const px18 = ax.px(18);
        g.line([px18, ax.y0, px18, ax.py(BINOM_36[18]) - 18], P.gold, 2.2, aM * 0.78, false, false, true, 6);
        drawFulcrum(g, px18, ax.y0, {w: 20, h: 13, color: P.gold, a: aM, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{\\mu = 18}`, px18, 396, 24, 'formula', {
          a: aM,
          glow: 8,
        });
      }

      // Golden 1-Sigma Caliper spanning [18, 21] (SEG 07)
      if (tSigma > 0.008) {
        const aSig = ease(tSigma);
        const px18 = ax.px(18);
        const px21 = ax.px(21);
        const yCal = 456;
        drawCaliper(g, px18, px21, yCal, P.gold, {jawH: 8, a: aSig, t: tSigma, st: 2.6, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{+1\\sigma = 3}`, (px18 + px21) * 0.5, yCal - 26, 23, 'formula', {
          a: aSig,
          glow: 8,
        });
      }

      // Golden Vertical Cutoff Laser at k = 21 (SEG 03..10)
      if (tGoal > 0.008) {
        const px21 = ax.px(21);
        const yTop21 = mix(ax.y0, 424, uGoal);
        g.line([px21, ax.y0, px21, yTop21], P.gold, 3.2, uGoal * 0.94, false, true, true, 12);
        drawGlowDot(g, px21, ax.y0, 6.2, P.gold, {a: uGoal, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{k = 21}`, px21 + 52, 434, 24, 'formula', {
          a: uGoal,
          glow: 10,
        });
      }

      // Shaded Area Readout Phi(1) = 0.8413 cleanly inside bell interior (SEG 10)
      if (tVal8413 > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\Phi(1) = 0.8413}`, ax.px(15.2), 662, 26, 'formula', {
          a: ease(tVal8413),
          glow: 12,
        });
      }

      // Parallel Standardized Z-Axis Ruler cleanly below k ticks (y = 824, bottom <= 852 << 885!)
      if (step2In > 0.008) {
        const yZ = 824;
        g.line([ax.x0, yZ, ax.x1 + 28, yZ], P.gold, 1.8, step2In * 0.7, true, false);
        g.tex(`\\textcolor{${P.gold}}{Z}`, ax.x1 + 48, yZ, 23, 'formula', {a: step2In});

        for (const zv of [-3, -2, -1, 0, 1, 2, 3]) {
          const sx = ax.px(18 + zv * 3);
          g.line([sx, yZ - 5, sx, yZ + 5], P.gold, 1.6, step2In * 0.82);
          const lbl = zv > 0 ? `+${zv}` : String(zv);
          safeText(g, lbl, sx, yZ + 24, 20, 'number', {color: P.gold, a: step2In * 0.9});
        }

        if (tZOne > 0.008) {
          const aZ1 = ease(tZOne);
          const sx1 = ax.px(21);
          g.line([sx1, ax.y0 + 44, sx1, yZ - 7], P.gold, 2.0, aZ1 * 0.72, false, false, true);
          drawGlowDot(g, sx1, yZ, 6.4, P.gold, {a: aZ1, glow: 14});
        }
      }
    }
  },

  // --------------------------------------------------------------------------
  // s34: Exact Binomial Gap & Bar 21 Bisection — cinema3d STAGE #3!
  // frames=4268, speechFrames=4229, maxAnimFinish<=4200 (3D orbit settles f=3374 -> 60f shimmer = 0!)
  // --------------------------------------------------------------------------
  s34_exact_binomial_gap: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 4060 << 4208!)
    const tStage3D = onAt(b, 102, 96); // SEG 01: "how[102] close did 0.8413 land"
    const tSumHdr = onAt(b, 563, 72); // SEG 02: "sum[563] exact binomial PMF k=0..21"
    const tSumForm = onAt(b, 853, 96); // SEG 03: "Adding[853] C(36,k)(0.5)^36"
    const tExactVal = onAt(b, 1271, 72); // SEG 03: "zero[1271] point eight seven eight five"
    const tCompare = onAt(b, 1459, 68); // SEG 04: "Compare[1459] side by side"
    const tCompNaive = onAt(b, 1550, 72); // SEG 04: "naive[1550] CLT gave 0.8413"
    const tCompExact = onAt(b, 1775, 72); // SEG 04: "exact[1775] 0.8785"
    const tGap = onAt(b, 1982, 84); // SEG 05: "nearly[1982] 3.7 percentage point gap"
    const tZoomCam = onAt(b, 2654, 720); // SEG 07-08: "Zoom[2654] into binomial histogram..." (settles f=3374!)
    const tVeil = onAt(b, 2753, 120); // SEG 07: "overlaid[2753] by approximating normal curve N(18, 9)"
    const tUnitBar = onAt(b, 3142, 96); // SEG 08: "centered[3142] inside unit width bar [k-1/2, k+1/2]"
    const tGuillotine = onAt(b, 3530, 120); // SEG 09: "normal[3530] curve up to 21 drops guillotine[3691]"
    const tChop = onAt(b, 3876, 120); // SEG 10: "chopping[3876] off ... right half [21, 21.5]" (finishes 3996!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Exact Binomial Cathedral  ·  The Missing Slice', 960, 50, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Vertical divider separating Left 3D Cathedral from Right Analytical Column
    g.line([1218, 114, 1218, 840], P.axis, 1.3, intro * 0.5, false, false, true);

    // ---- LEFT HERO: cinema3d STAGE #3 — 3D Binomial(36, 0.5) Cathedral & N(18, 9) Veil ----
    if (tStage3D > 0.008) {
      const a3 = ease(tStage3D);
      const uZoom = ease(tZoomCam);
      const uVeil = ease(tVeil);
      const uGuillo = ease(tGuillotine);
      const uChop = ease(tChop);

      // Smooth 3D camera zoom & orbit from elevated overview straight onto Bar 21 (settles 100% at f=3374!)
      const yaw = mix(-0.46, -0.25, uZoom);
      const pitch = mix(0.38, 0.25, uZoom);
      const dist = mix(10.6, 6.2, uZoom);
      const targetX = mix(0.24, 1.32, uZoom);
      const targetZ = mix(0.84, 0.78, uZoom);

      const cam = makeCam3D({
        yaw,
        pitch,
        dist,
        cx: 612,
        cy: 556,
        scale: 1200,
        target: [targetX, 0, targetZ],
        lightDir: [0.42, -0.56, 0.74],
      });

      const wx = (k: number) => (k - 18) * 0.44;
      const wz = (p: number) => p * 18.0;
      const halfBarW = 0.22; // exact unit width 1.0 in world units = 0.44
      const barY = 0.34;
      const veilY = 0.52;

      // Subtle 3D floor grid beneath cathedral (fades gently at edges via visible projection)
      const gridMinX = mix(wx(10.5), wx(17.5), uZoom);
      const gridMaxX = mix(wx(25.5), wx(24.5), uZoom);
      drawGrid3D(g, cam, {
        xRange: [gridMinX, gridMaxX],
        yRange: [-0.72, 0.72],
        z: 0,
        stepX: 0.44,
        stepY: 0.36,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.24,
        borderAlpha: a3 * 0.55,
        st: 1.0,
      });

      // Clean 3D Coordinate Axes anchored near left side of current view (fades out smoothly on zoom -> spotless!)
      drawAxes3D(g, cam, {
        xRange: [gridMinX, gridMaxX + 0.12],
        yRange: [-0.72, 0.78],
        zRange: [0, 2.65],
        origin: [gridMinX, -0.72, 0],
        ticks: 4,
        color: P.gloss,
        a: a3 * 0.72 * (1 - uZoom),
        st: 1.8,
      });

      // Collect ALL 3D cathedral bar prisms + emerald N(18, 9) veil + golden guillotine in ONE painter pass!
      const quads: CathedralQuad[] = [];

      // 1) Discrete 3D Binomial(36, 0.5) Cathedral Prisms (k = 11..25)
      for (let k = 11; k <= 25; k++) {
        const h = wz(BINOM_36[k]) * a3;
        const xL = wx(k) - halfBarW + 0.012;
        const xR = wx(k) + halfBarW - 0.012;

        if (k === 21) {
          // Split Bar 21 precisely at x = 21.0 so its right half [21, 21.5] turns glowing coral when chopped!
          const xMid = wx(21);
          const [rightCyanA, rightCoralA] = crossfade(tChop);
          // Left half [20.5, 21.0]: captured cyan pillar
          pushPrism3D(cam, quads, xL, xMid - 0.003, -barY, barY, h, {
            fill: P.cyan,
            fill2: P.blue,
            line: P.lightCyan,
            st: 1.5,
            a: a3 * 0.88,
            fillAlpha: 0.82,
            glow: 6,
            rightWallScale: uChop,
          });
          // Right half [21.0, 21.5]: seamless cyan -> chopped coral half-bar (smoothly offsets outward +0.05!)
          const sep = mix(0, 0.045, uChop);
          if (rightCyanA > 0.01) {
            pushPrism3D(cam, quads, xMid + sep, xR + sep, -barY, barY, h, {
              fill: P.cyan,
              fill2: P.blue,
              line: P.lightCyan,
              st: 1.5,
              a: a3 * 0.88 * rightCyanA,
              fillAlpha: 0.82,
              glow: 6,
              leftWallScale: uChop,
            });
          }
          if (rightCoralA > 0.01) {
            pushPrism3D(cam, quads, xMid + sep, xR + sep, -barY, barY, h, {
              fill: P.coral,
              fill2: P.orange,
              line: P.coral,
              st: 2.0,
              a: a3 * 0.96 * rightCoralA,
              fillAlpha: 0.9,
              glow: 14,
            });
          }
        } else if (k < 21) {
          // Bars k <= 20: glowing cyan cathedral pillars
          pushPrism3D(cam, quads, xL, xR, -barY, barY, h, {
            fill: P.cyan,
            fill2: P.blue,
            line: P.lightCyan,
            st: 1.2,
            a: a3 * mix(0.84, 0.62, uZoom),
            fillAlpha: 0.72,
          });
        } else {
          // Bars k >= 22: cool muted sapphire pillars outside P(S_36 <= 21)
          pushPrism3D(cam, quads, xL, xR, -barY, barY, h, {
            fill: P.blue,
            line: P.axis,
            st: 1.0,
            a: a3 * 0.34,
            fillAlpha: 0.42,
          });
        }
      }

      // 2) Translucent Emerald Approximating Normal Veil N(18, 9) gliding over bar tops!
      const veilVis = mix(0.32, 0.94, uVeil);
      if (a3 * veilVis > 0.02) {
        const nu = 38;
        const nv = 6;
        const kStart = 10.8;
        const kEnd = 25.2;
        for (let i = 0; i < nu; i++) {
          const ka = mix(kStart, kEnd, i / nu);
          const kb = mix(kStart, kEnd, (i + 1) / nu);
          const xa = wx(ka);
          const xb = wx(kb);
          const za = wz(normalPdf(ka, 18, 3)) * a3 + 0.03;
          const zb = wz(normalPdf(kb, 18, 3)) * a3 + 0.03;
          const isCaptured = (ka + kb) * 0.5 <= 21.0;
          const baseAlpha = (isCaptured ? 0.34 : 0.14) * a3 * veilVis;
          for (let j = 0; j < nv; j++) {
            const ya = mix(-veilY, veilY, j / nv);
            const yb = mix(-veilY, veilY, (j + 1) / nv);
            pushQuad3D(cam, quads, [xa, ya, za], [xb, ya, zb], [xb, yb, zb], [xa, yb, za], {
              fill: P.green,
              fill2: isCaptured ? P.cyan : P.green,
              line: P.green,
              st: 0.65,
              a: baseAlpha,
              fillAlpha: 0.85,
              shadeStrength: 0.35,
            });
          }
        }
      }

      // 3) Descending Golden Guillotine Plane at x = 21.0 bisecting Bar 21 (SEG 09-10)
      if (uGuillo > 0.008) {
        const xCut = wx(21);
        const zBladeBot = mix(2.35, 0.0, uGuillo);
        const zBladeTop = 2.38;
        pushQuad3D(
          cam,
          quads,
          [xCut, -0.68, zBladeBot],
          [xCut, 0.68, zBladeBot],
          [xCut, 0.68, zBladeTop],
          [xCut, -0.68, zBladeTop],
          {
            fill: P.gold,
            line: P.gold,
            st: 2.2,
            a: uGuillo * 0.36,
            fillAlpha: 0.8,
            shadeStrength: 0.15,
            glow: 10,
          },
        );
      }

      // Unified painter's sort (back to front)
      quads.sort((qA, qB) => qB.depth - qA.depth);
      for (const q of quads) {
        g.poly(q.pts, {
          fill: q.fill,
          fill2: q.fill2,
          line: q.line,
          st: q.st,
          a: q.a,
          fillAlpha: q.fillAlpha,
          glow: q.glow,
          main: q.main,
        });
      }

      // Luminous emerald N(18, 9) front ridge crest curve along front of veil
      const ridgePts: Vec3[] = [];
      for (let i = 0; i <= 72; i++) {
        const kv = mix(11.0, 25.0, i / 72);
        const pr = cam.project([wx(kv), veilY, wz(normalPdf(kv, 18, 3)) * a3 + 0.04]);
        if (pr.visible && pr.x >= 72 && pr.x <= 1168 && pr.y >= 112 && pr.y <= 824) {
          ridgePts.push([wx(kv), veilY, wz(normalPdf(kv, 18, 3)) * a3 + 0.04]);
        }
      }
      if (ridgePts.length >= 2) {
        drawCurve3D(g, cam, ridgePts, P.green, {
          st: 3.8,
          a: a3 * mix(0.45, 0.96, uVeil),
          glow: 12,
          main: true,
        });
      }

      // Crisp golden laser edge on the front of the descending guillotine blade at x = 21.0
      if (uGuillo > 0.008) {
        const xCut = wx(21);
        const zBot = mix(2.35, 0.0, uGuillo);
        drawCurve3D(
          g,
          cam,
          [
            [xCut, 0.68, 2.38],
            [xCut, 0.68, zBot],
            [xCut, -0.68, zBot],
          ],
          P.gold,
          {st: 3.4, a: uGuillo, glow: 14, main: true},
        );
      }

      // Clean projected integer labels on front edge of 3D floor (fades smoothly near borders!)
      const floorTicks = [15, 18, 20, 21, 22, 24];
      for (const k of floorTicks) {
        const pr = cam.project([wx(k), 0.78, 0]);
        if (!pr.visible) continue;
        const fEdge = smoothEdge(pr.x, 125, 195) * smoothEdge(1150 - pr.x, 0, 70) * smoothEdge(815 - pr.y, 0, 45);
        if (fEdge <= 0.05) continue;
        const is21 = k === 21;
        safeText(g, String(k), pr.x, pr.y + 18, is21 ? 24 : 20, 'number', {
          color: is21 ? P.gold : P.gloss,
          a: a3 * fEdge * (is21 ? 1.0 : 0.84),
          weight: is21 ? 700 : 400,
        });
      }

      // Projected unit-bar bracket [20.5, 21.5] cleanly below 3D floor edge (zero guillotine grazing!)
      if (tUnitBar > 0.008) {
        const aUb = ease(tUnitBar);
        const p205 = cam.project([wx(20.5), 0.76, 0]);
        const p215 = cam.project([wx(21.5), 0.76, 0]);
        if (p205.visible && p215.visible) {
          const yBr = 776;
          drawCaliper(g, p205.x, p215.x, yBr, P.gold, {
            jawH: 8,
            a: aUb,
            t: tUnitBar,
            st: 2.6,
            glow: 10,
          });
          g.tex(
            `\\textcolor{${P.gold}}{[20.5,\\; 21.5]}`,
            (p205.x + p215.x) * 0.5,
            814,
            24,
            'formula',
            {a: aUb, glow: 10},
          );
        }
      }

      // Floating 3D Veil Tag cleanly at upper-left open pocket (zero overlap with bars!)
      if (uVeil > 0.02) {
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}\\;\\text{ veil}`, 255, 148, 26, 'formula', {
          color: P.gloss,
          a: uVeil,
          glow: 10,
        });
      }

      // Coral Callout Arc pointing cleanly to the chopped-off right half [21, 21.5] of Bar 21 (SEG 10)
      if (uChop > 0.02) {
        const pHalfTop = cam.project([wx(21.32), 0.18, wz(BINOM_36[21]) * 0.78]);
        if (pHalfTop.visible) {
          drawCalloutArc(g, [995, 240], [pHalfTop.x + 12, pHalfTop.y - 6], {
            bend: -0.18,
            color: P.coral,
            st: 2.8,
            a: uChop,
            t: tChop,
            glow: 12,
          });
          g.tex(`\\textcolor{${P.coral}}{[21.0,\\; 21.5]\\text{ chopped}}`, 995, 210, 25, 'formula', {
            a: uChop,
            glow: 12,
          });
        }
      }

      // Subtle 3D Stage Caption (y = 842 << 885!)
      safeText(g, '3D Binomial(36, 1/2) Cathedral', 290, 842, 21, 'gloss', {
        color: P.lightCyan,
        a: a3 * 0.85,
        weight: 700,
      });
    }

    // ---- RIGHT ANALYTICAL COLUMN (rx = 1545, x = 1245..1855) ----
    const rx = 1545;

    // Section 1: Exact Binomial Sum (y = 136..256)
    if (tSumHdr > 0.008) {
      safeText(g, 'Exact Binomial Sum (22 Terms)', rx, 136, 22, 'anchor', {
        color: P.cyan,
        a: ease(tSumHdr),
        weight: 700,
      });
    }
    const [sumExprOut, sumValIn] = phaseSwap(tExactVal);
    if (tSumForm > 0.008 && sumExprOut > 0.008) {
      g.tex(
        `\\sum_{k=0}^{21} \\binom{36}{k}(0.5)^{36}`,
        rx,
        214,
        32,
        'formula',
        {color: P.white, a: clamp(tSumForm * 1.4) * sumExprOut, write: tSumForm, glow: 10},
      );
    }
    if (sumValIn > 0.008) {
      g.tex(
        `\\sum_{k=0}^{21} \\binom{36}{k}(0.5)^{36} = \\textcolor{${P.cyan}}{0.8785}`,
        rx,
        214,
        30,
        'formula',
        {color: P.white, a: sumValIn, glow: 12},
      );
    }

    // Section 2: Side-by-Side Comparison & -0.0372 Shortfall (y = 296..518)
    if (tCompare > 0.008) {
      const aCmp = ease(tCompare);
      g.line([1262, 280, 1828, 280], P.axis, 1.2, aCmp * 0.52);
      safeText(g, 'Naive CLT vs. Exact Truth', rx, 314, 22, 'anchor', {
        color: P.gloss,
        a: aCmp,
        weight: 700,
      });
    }
    if (tCompNaive > 0.008) {
      const aN = ease(tCompNaive);
      safeText(g, 'Naive CLT', 1272, 368, 22, 'gloss', {color: P.gold, a: aN, align: 'left', weight: 700});
      drawHBar(g, 1418, mix(1418, 1702, aN), 368, 24, P.gold, {fillAlpha: 0.34, a: aN, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{0.8413}`, 1778, 368, 25, 'formula', {a: aN, glow: 8});
    }
    if (tCompExact > 0.008) {
      const aE = ease(tCompExact);
      safeText(g, 'Exact PMF', 1272, 428, 22, 'gloss', {color: P.cyan, a: aE, align: 'left', weight: 700});
      drawHBar(g, 1418, mix(1418, 1726, aE), 428, 24, P.cyan, {fillAlpha: 0.4, a: aE, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{0.8785}`, 1778, 428, 25, 'formula', {a: aE, glow: 10});
    }
    if (tGap > 0.008) {
      const aG = ease(tGap);
      g.tex(
        `\\textcolor{${P.coral}}{\\Delta = -0.0372}\\;\\;(\\textcolor{${P.coral}}{3.7\\%\\text{ shortfall}})`,
        rx,
        494,
        28,
        'formula',
        {color: P.white, a: clamp(tGap * 1.4), write: tGap, glow: 12},
      );
      g.line([1312, 526, mix(1312, 1778, aG), 526], P.coral, 2.0, aG * 0.72, false, false, false, 8);
    }

    // Section 3: Geometric Diagnosis — Bar 21 Bisection (y = 562..826)
    if (tUnitBar > 0.008) {
      const aU = ease(tUnitBar);
      g.line([1262, 554, 1828, 554], P.axis, 1.2, aU * 0.52);
      safeText(g, 'Unit-Width Bar Anatomy', rx, 592, 23, 'anchor', {
        color: P.green,
        a: aU,
        weight: 700,
      });
      g.tex(
        `\\text{Bar } \\textcolor{${P.cyan}}{k} \\;\\longleftrightarrow\\; [k - \\tfrac{1}{2},\\; k + \\tfrac{1}{2}]`,
        rx,
        658,
        28,
        'formula',
        {color: P.white, a: clamp(tUnitBar * 1.4), write: tUnitBar, glow: 8},
      );
    }
    if (tGuillotine > 0.008) {
      g.tex(
        `\\text{Slice at } \\textcolor{${P.gold}}{21.0} \\text{ bisects } [20.5,\\; 21.5]`,
        rx,
        732,
        26,
        'formula',
        {color: P.white, a: clamp(tGuillotine * 1.4), write: tGuillotine, glow: 10},
      );
    }
    if (tChop > 0.008) {
      g.tex(
        `\\text{Discarded right half: } \\textcolor{${P.coral}}{[21.0,\\; 21.5]}`,
        rx,
        804,
        27,
        'formula',
        {color: P.white, a: clamp(tChop * 1.4), write: tChop, glow: 14},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s35: Question Hold #3 — Three Equivalent Events & Choosing the Continuous Cutoff
  // kind=question | frames=3879 | speechFrames=3879 | holdFrames=180
  // ZERO-DEFECT FREEZE & NEUTRALITY:
  // - bLock freezes 100% at f = 3864 (<= 3879 - 15) -> 0 moving px across 180f hold!
  // - ALL 3 candidate lasers (21.0, 21.5, 22.0) AND all 3 option rings (A, B, C) are 100% NEUTRAL!
  // - (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // - NO custom countdown circle (engine mounts #FFD43B arc at (960, 843)).
  // --------------------------------------------------------------------------
  s35_three_equivalent_events_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3864 <= 3879 - 15
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    // Exact word-locked triggers from act5_sheet.txt (ALL settle <= 3849 <= 3864!)
    const tBars = onAt(bLock, 346, 96); // SEG 02: "S_36 is strictly integer-valued"
    const tEquiv = onAt(bLock, 833, 108); // SEG 03: "{S_36 <= 21} = {S_36 < 22} = {S_36 <= 21.5}"
    const tBell = onAt(bLock, 1418, 96); // SEG 04: "continuous normal curve N(18, 9)"
    const tCut21 = onAt(bLock, 1878, 84); // SEG 05: "Stopping at 21 gives 0.8413"
    const tCut22 = onAt(bLock, 2300, 84); // SEG 06: "Running to 22 gives Phi(4/3) near 0.9088"
    const tCut215 = onAt(bLock, 2825, 84); // SEG 07: "exact vertical boundary separating bar 21 from bar 22"
    const tHelperOut = offAt(bLock, 3130, 48); // fades SEG 05-06 readout hints cleanly BEFORE question so all 3 lasers are 100% identical!
    const tAsk = onAt(bLock, 3182, 84); // SEG 08: "Which continuous cutoff captures bar 21..."
    const tOpt1 = onAt(bLock, 3604, 44); // SEG 09: "twenty one point zero[3604]" (settles 3648)
    const tOpt2 = onAt(bLock, 3686, 44); // SEG 09: "twenty one point five[3686]" (settles 3730)
    const tOpt3 = onAt(bLock, 3805, 44); // SEG 09: "twenty two point zero[3805]" (settles 3849 <= 3864!)

    // ---- Top Minimalist Header ----
    const [hdrOut, askHdrIn] = phaseSwap(tAsk);
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'The Clever Skeptic  ·  Three Equivalent Events', 960, 48, 32, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (askHdrIn > 0.005) {
      safeText(g, 'Pause and Predict  ·  Choose the Continuous Cutoff', 960, 48, 32, 'anchor', {
        color: P.gold,
        a: askHdrIn,
        weight: 700,
      });
    }

    // ---- Equivalence Formula Strip (y = 104, strictly clear of stage!) ----
    if (tEquiv > 0.005) {
      g.tex(
        `\\{\\textcolor{${P.cyan}}{S_{36}} \\le 21\\} \\;=\\; \\{\\textcolor{${P.cyan}}{S_{36}} < 22\\} \\;=\\; \\{\\textcolor{${P.cyan}}{S_{36}} \\le 21.5\\}`,
        960,
        104,
        29,
        'formula',
        {color: P.white, a: clamp(tEquiv * 1.4), write: tEquiv, glow: 8},
      );
    }

    // ---- CENTER ULTRA-CRISP ZOOMED CROSS-SECTION OF BARS 20, 21, 22 (y = 158..480) ----
    if (tBars > 0.005) {
      const aB = ease(tBars);
      const ax = createAxes2D({
        x0: 270,
        x1: 1650,
        y0: 472,
        y1: 174,
        xRange: [19.2, 22.8],
        yRange: [0, 0.132],
      });
      const bellFn = (x: number) => normalPdf(x, 18, 3);

      drawCleanAxes(g, ax, {
        a: aB,
        xTicks: [20, 21, 22],
        yTicks: [],
        showY: false,
        tickSize: 22,
        tickOffset: 28,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 48, ax.y0, 24, 'formula', {a: aB});

      // Exact unit-width bars 20 ([19.5, 20.5]), 21 ([20.5, 21.5]), 22 ([21.5, 22.5]) — crisp & symmetric!
      for (const k of [20, 21, 22] as const) {
        const h = BINOM_36[k] * aB;
        drawPolyBar(g, ax, k - 0.5, k + 0.5, h, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.22,
          lineColor: P.cyan,
          st: 2.4,
          a: aB * 0.94,
          glow: 6,
          padPx: 2.0,
        });
        // Uniformly offset left-of-center inside each bar so candidate lasers at 21.0 & 22.0 never cross text!
        safeText(g, `Bar ${k}`, ax.px(k - 0.26), 438, 22, 'anchor', {
          color: P.lightCyan,
          a: aB * 0.92,
          weight: 700,
        });
      }

      // Uniform faint half-integer floor ticks at 19.5, 20.5, 21.5, 22.5 (100% symmetric across all 3 bars!)
      for (const hm of [19.5, 20.5, 21.5, 22.5]) {
        const sx = ax.px(hm);
        g.line([sx, ax.y0 - 4, sx, ax.y0 + 7], P.axis, 1.4, aB * 0.72);
      }

      // Glowing emerald N(18, 9) curve sweeping smoothly across bars 20, 21, 22 (SEG 04)
      if (tBell > 0.005) {
        const aN = ease(tBell);
        drawShadedUnder(g, ax, bellFn, 19.22, 22.78, P.green, {
          fillAlpha: 0.11,
          a: aN,
          steps: 76,
        });
        drawCurve2D(g, ax, bellFn, {
          xMin: 19.22,
          xMax: 22.78,
          color: P.green,
          st: 4.0,
          a: aN,
          t: tBell,
          glow: 14,
          steps: 96,
        });
        g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}`, 1546, 212, 26, 'formula', {
          a: aN,
          glow: 10,
        });
      }

      // Helper for 100% IDENTICAL, NEUTRAL golden candidate lasers (ZERO favoritism on 21.5!)
      const drawCandidateLaser = (xVal: number, label: string, prog: number) => {
        if (prog <= 0.005) return;
        const u = ease(prog);
        const sx = ax.px(xVal);
        const syTop = mix(ax.y0, 186, u);
        g.line([sx, ax.y0, sx, syTop], P.gold, 3.0, u * 0.94, false, true, true, 10);
        drawGlowDot(g, sx, ax.y0, 6.0, P.gold, {a: u, glow: 12});
        drawGlowDot(g, sx, ax.py(bellFn(xVal)), 5.4, P.gold, {a: u, glow: 10});
        safeText(g, label, sx, 162, 23, 'number', {
          color: P.gold,
          a: u,
          weight: 700,
        });
      };

      drawCandidateLaser(21.0, '21.0', tCut21);
      drawCandidateLaser(22.0, '22.0', tCut22);
      drawCandidateLaser(21.5, '21.5', tCut215);

      // Transient SEG 05-06 area notes (fade out cleanly BEFORE question prompt -> 100% neutral pause!)
      if (tCut21 > 0.005 && tHelperOut > 0.005) {
        g.tex(`\\textcolor{${P.gloss}}{0.8413}`, ax.px(21.0), 212, 21, 'formula', {
          a: ease(tCut21) * tHelperOut * 0.9,
        });
      }
      if (tCut22 > 0.005 && tHelperOut > 0.005) {
        g.tex(`\\textcolor{${P.gloss}}{0.9088}`, ax.px(22.0), 212, 21, 'formula', {
          a: ease(tCut22) * tHelperOut * 0.9,
        });
      }
    }

    // ---- QUESTION PROMPT (y = 564, strictly clear of options & timer zone!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\text{Which continuous cutoff captures bar } 21 \\text{ without invading bar } 22\\text{?}`,
        960,
        564,
        28,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 10},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, IDENTICAL P.gold OPTION RINGS (y = 638 / 696, bot 712 << 760!) ----
    // Zone (860..1060, 760..895) AND y = 885..1080 stay 100% SPOTLESS #000000!
    const drawNeutralOption = (cx: number, letter: string, label: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 638, 23, P.gold, {st: 2.8, a: alpha, glow: 8});
      safeText(g, letter, cx, 638, 23, 'anchor', {color: P.gold, a: alpha, weight: 700});
      safeText(g, label, cx, 696, 26, 'number', {color: P.white, a: alpha, weight: 700});
    };
    drawNeutralOption(420, 'A', '21.0', tOpt1);
    drawNeutralOption(960, 'B', '21.5', tOpt2);
    drawNeutralOption(1500, 'C', '22.0', tOpt3);
  },

  // --------------------------------------------------------------------------
  // s36: Zero-Spoiler Resolution & The +1/2 Continuity Correction Miracle
  // frames=3695, speechFrames=3656, maxAnimFinish<=3625 -> 60f shimmer = 0!
  // CRITICAL ZERO-SPOILER RULE:
  // - f = 0..126: ALL 3 option rings (21.0, 21.5, 22.0) render 100% IDENTICAL neutral P.white + neutral header!
  // - Exact spoken answer onset f = 127 ("twenty[127] one point five"): smooth mix + crossfade -> P.gold!
  // --------------------------------------------------------------------------
  s36_half_correction_miracle: (g, b) => {
    const intro = b.intro(0.42);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 3460 << 3635!)
    const tWin = onAt(b, 127, 68); // SEG 01: exact onset "twenty[127] one[152] point[164] five[185]"
    const tSweep = onAt(b, 202, 114); // SEG 01: "captures[202] the entire unit bar of 21 cleanly"
    const tSwapStd = onAt(b, 536, 72); // SEG 02: "replace[536] 21 with 21.5 in our standardization"
    const tNum = onAt(b, 1060, 84); // SEG 04: "numerator[1060] becomes 21.5 - 18 = 3.5"
    const tDiv = onAt(b, 1348, 96); // SEG 05: "Dividing[1348] 3.5/3 = 1 + 0.5/3 approx 1.17"
    const tPhi117 = onAt(b, 1992, 84); // SEG 06: "Phi[1992] of 1.17"
    const tVal8790 = onAt(b, 2196, 80); // SEG 07: "returns 0.8790[2196]"
    const tScore = onAt(b, 2375, 90); // SEG 08: "Compare[2375] corrected vs exact 0.8785"
    const tErrDrop = onAt(b, 2826, 102); // SEG 09: "slashed[2826] error 0.0372 -> 0.0005"
    const tLeap74 = onAt(b, 3286, 108); // SEG 10: "seventy[3286] four fold leap ... +/- 1/2" (finishes 3394!)

    // ---- Top Minimalist Header (100% NEUTRAL P.white for f = 0..126!) ----
    const [hdrWhiteA, hdrGoldA] = crossfade(tWin);
    if (intro > 0.005 && hdrWhiteA > 0.005) {
      safeText(g, 'Resolution  ·  Continuity Cutoff Check', 960, 50, 33, 'anchor', {
        color: P.white,
        a: intro * hdrWhiteA,
        weight: 700,
      });
    }
    if (intro > 0.005 && hdrGoldA > 0.005) {
      safeText(g, 'Resolution  ·  Continuity Cutoff Check', 960, 50, 33, 'anchor', {
        color: P.gold,
        a: intro * hdrGoldA,
        weight: 700,
      });
    }

    // ---- TOP STAGE (y = 110..324): phaseSwap 3 Option Rings -> Live Standardization ----
    const [optsOut, stdIn] = phaseSwap(tSwapStd);

    // Phase 1 (f = 0..568): ZERO-SPOILER OPTION RESOLUTION
    if (intro > 0.004 && optsOut > 0.004) {
      const aO = intro * optsOut;
      const uWin = ease(tWin);
      const [winWhiteA, winGoldA] = crossfade(tWin);
      const dimSide = mix(1.0, 0.32, uWin);

      // Option A: 21.0 — 100% IDENTICAL neutral P.white for f = 0..126, then dims & crossed out!
      drawRing(g, 420, 152, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'A', 420, 152, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, '21.0', 420, 210, 26, 'number', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 420, 152, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }

      // Option B: 21.5 — 100% IDENTICAL neutral P.white for f = 0..126, then smooth mix + crossfade -> P.gold!
      const rWin = mix(22, 28, uWin);
      const stWin = mix(2.4, 3.6, uWin);
      const glowWin = mix(4, 16, uWin);
      if (winWhiteA > 0.005) {
        drawRing(g, 960, 152, rWin, P.white, {st: stWin, a: aO * winWhiteA, glow: glowWin});
        safeText(g, 'B', 960, 152, 23, 'anchor', {color: P.white, a: aO * winWhiteA, weight: 700});
        safeText(g, '21.5', 960, 210, 26, 'number', {color: P.white, a: aO * winWhiteA, weight: 700});
      }
      if (winGoldA > 0.005) {
        drawRing(g, 960, 152, rWin, P.gold, {st: stWin, a: aO * winGoldA, glow: glowWin});
        safeText(g, 'B', 960, 152, 23, 'anchor', {color: P.gold, a: aO * winGoldA, weight: 700});
        safeText(g, '21.5', 960, 210, 26, 'number', {color: P.gold, a: aO * winGoldA, weight: 700});
      }
      if (tWin > 0.005) {
        drawCheckMark(g, 1024, 152, 17, P.green, {st: 3.2, a: aO * tWin, glow: 12});
      }
      if (tSweep > 0.005) {
        safeText(g, 'Midpoint Captures Full Bar 21', 960, 256, 22, 'gloss', {
          color: P.green,
          a: aO * ease(tSweep),
          weight: 700,
        });
      }

      // Option C: 22.0 — 100% IDENTICAL neutral P.white for f = 0..126, then dims & crossed out!
      drawRing(g, 1500, 152, 22, P.white, {st: 2.4, a: aO * dimSide, glow: 4});
      safeText(g, 'C', 1500, 152, 23, 'anchor', {color: P.white, a: aO * dimSide, weight: 700});
      safeText(g, '22.0', 1500, 210, 26, 'number', {color: P.white, a: aO * dimSide, weight: 700});
      if (tWin > 0.005) {
        drawCross(g, 1500, 152, 20, P.coral, {st: 3.0, a: aO * tWin * 0.86, glow: 8});
      }
    }

    // Phase 2 (f = 576..3695): Live Continuity-Corrected Standardization & Phi(1.17) = 0.8790
    if (stdIn > 0.005) {
      // Row 1 (y = 156): 3-stage phaseSwap: raw fraction -> 3.5/3 -> 1 + 0.5/3 approx 1.17
      const [z1Out, z2In] = phaseSwap(tNum);
      const [z2Out, z3In] = phaseSwap(tDiv);
      if (z1Out > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{z} = \\frac{\\textcolor{${P.gold}}{21.5} - 18}{3}`,
          960,
          156,
          38,
          'formula',
          {color: P.white, a: stdIn * z1Out, glow: 12},
        );
      }
      if (z2In > 0.005 && z2Out > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{z} = \\frac{\\textcolor{${P.gold}}{21.5} - 18}{3} = \\frac{\\textcolor{${P.gold}}{3.5}}{3}`,
          960,
          156,
          38,
          'formula',
          {color: P.white, a: stdIn * z2In * z2Out, glow: 12},
        );
      }
      if (z3In > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{z} = \\frac{\\textcolor{${P.gold}}{21.5} - 18}{3} = 1 + \\frac{0.5}{3} \\approx \\textcolor{${P.gold}}{1.17}`,
          960,
          156,
          37,
          'formula',
          {color: P.white, a: stdIn * z3In, glow: 14},
        );
      }

      // Row 2 (y = 266): phaseSwap Phi(1.17) -> Phi(1.17) = 0.8790
      const [phiOut, valIn] = phaseSwap(tVal8790);
      if (tPhi117 > 0.005 && phiOut > 0.005) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{36}} \\le 21.5) \\approx \\textcolor{${P.green}}{\\Phi(1.17)}`,
          960,
          266,
          36,
          'formula',
          {color: P.white, a: clamp(tPhi117 * 1.4) * stdIn * phiOut, write: tPhi117, glow: 12},
        );
      }
      if (valIn > 0.005) {
        g.tex(
          `P(\\textcolor{${P.cyan}}{S_{36}} \\le 21.5) \\approx \\textcolor{${P.green}}{\\Phi(1.17)} = \\textcolor{${P.green}}{0.8790}`,
          960,
          266,
          38,
          'formula',
          {color: P.white, a: stdIn * valIn, glow: 16},
        );
        g.line([590, 304, mix(590, 1330, ease(tVal8790)), 304], P.green, 2.2, stdIn * valIn * 0.8, false, false, false, 10);
      }
    }

    // ---- LOWER DUAL STAGE (y = 356..844): Left Bar-21 Emerald Fill Sweep | Right Scoreboard ----
    const ax = createAxes2D({
      x0: 136,
      x1: 1030,
      y0: 750,
      y1: 392,
      xRange: [19.3, 22.7],
      yRange: [0, 0.132],
    });
    const bellFn = (x: number) => normalPdf(x, 18, 3);
    const uSweep = ease(tSweep);

    // Subtle horizontal separator above lower stage
    g.line([110, 336, 1810, 336], P.axis, 1.2, intro * 0.45);

    drawCleanAxes(g, ax, {
      a: intro,
      xTicks: [20, 21, 22],
      yTicks: [],
      showY: false,
      tickSize: 21,
      tickOffset: 28,
      xTipExtra: 28,
    });
    g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 46, ax.y0, 24, 'formula', {a: intro});

    // Bars 20, 21, 22 — 100% IDENTICAL neutral cyan for f = 0..126, then Bar 22 dims smoothly via crossfade!
    const [b22CyanA, b22DimA] = crossfade(tSweep);
    for (const k of [20, 21, 22] as const) {
      const h = BINOM_36[k];
      if (k === 22) {
        if (b22CyanA > 0.008) {
          drawPolyBar(g, ax, k - 0.5, k + 0.5, h, P.cyan, {
            fill2: P.blue,
            fillAlpha: 0.24,
            lineColor: P.cyan,
            st: 2.2,
            a: intro * 0.92 * b22CyanA,
            glow: 4,
            padPx: 1.8,
          });
          safeText(g, `Bar ${k}`, ax.px(k - 0.26), 716, 20, 'anchor', {
            color: P.lightCyan,
            a: intro * 0.92 * b22CyanA,
            weight: 700,
          });
        }
        if (b22DimA > 0.008) {
          drawPolyBar(g, ax, k - 0.5, k + 0.5, h, P.blue, {
            fill2: P.blue,
            fillAlpha: 0.12,
            lineColor: P.lightCyan,
            st: 1.8,
            a: intro * 0.34 * b22DimA,
            glow: 0,
            padPx: 1.8,
          });
          safeText(g, `Bar ${k}`, ax.px(k - 0.26), 716, 20, 'anchor', {
            color: P.gloss,
            a: intro * 0.42 * b22DimA,
            weight: 700,
          });
        }
      } else {
        drawPolyBar(g, ax, k - 0.5, k + 0.5, h, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.24,
          lineColor: P.cyan,
          st: k === 21 ? mix(2.2, 2.7, uSweep) : 2.2,
          a: intro * 0.92,
          glow: k === 21 ? mix(4, 10, uSweep) : 4,
          padPx: 1.8,
        });
        safeText(g, `Bar ${k}`, ax.px(k - 0.26), 716, 20, 'anchor', {
          color: P.lightCyan,
          a: intro * 0.92,
          weight: 700,
        });
      }
    }

    // Soft ambient left area up to 21.0 (only illuminates after answer onset so f=0..126 stays neutral!)
    if (tWin > 0.008) {
      drawShadedUnder(g, ax, bellFn, 19.32, 21.0, P.cyan, {
        fillAlpha: 0.2,
        a: ease(tWin),
        steps: 56,
      });
    }

    // Radiant Emerald Sweep across the Missing Right Half [21.0, 21.5] (SEG 01: captures[202])!
    if (uSweep > 0.008) {
      const xRightCur = mix(21.005, 21.5, uSweep);
      drawShadedUnder(g, ax, bellFn, 21.0, xRightCur, P.green, {
        fill2: P.green,
        fillAlpha: 0.56,
        a: uSweep,
        steps: 44,
        lineColor: P.green,
        st: 4.0,
        glow: 14,
      });

      // Golden +1/2 continuity brace cleanly above [21.0, 21.5]
      const px21 = ax.px(21.0);
      const px215 = ax.px(21.5);
      drawBrace(g, px21, px215, 424, {
        dir: 'up',
        depth: 16,
        color: P.gold,
        st: 2.6,
        a: uSweep,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{+\\tfrac{1}{2}}`, (px21 + px215) * 0.5, 384, 27, 'formula', {
        a: uSweep,
        glow: 12,
      });

      // Old 21.0 dashed guide vs new radiant golden 21.5 cutoff laser
      g.line([px21, ax.y0, px21, 446], P.axis, 2.0, uSweep * 0.72, false, false, true);
      g.line([px215, ax.y0, px215, 442], P.gold, 3.4, uSweep, false, true, true, 12);
      drawGlowDot(g, px215, ax.y0, 6.4, P.gold, {a: uSweep, glow: 14});
      drawGlowDot(g, px215, ax.py(bellFn(21.5)), 5.8, P.green, {a: uSweep, glow: 12});

      // Clean 21.5 tick label right below axis (shifted clear of 21 and 22!)
      safeText(g, '21.5', px215, ax.y0 + 28, 22, 'number', {
        color: P.gold,
        a: uSweep,
        weight: 700,
      });
    }

    // Main emerald N(18, 9) bell curve
    drawCurve2D(g, ax, bellFn, {
      xMin: 19.32,
      xMax: 22.68,
      color: P.green,
      st: 3.8,
      a: intro,
      glow: 12,
      steps: 96,
    });
    g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}`, 255, 386, 25, 'formula', {
      a: intro,
      glow: 8,
    });

    // Clean Z-shift annotation below left ticks (y = 824 << 885!)
    if (tDiv > 0.008) {
      const aDz = ease(tDiv);
      g.tex(
        `\\textcolor{${P.gloss}}{z: 1.00} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{1.17}`,
        ax.px(21.25),
        824,
        24,
        'formula',
        {a: aDz, glow: 10},
      );
    }

    // ---- RIGHT PRECISION SCOREBOARD (x = 1126..1846, rx = 1490, ZERO boxes!) ----
    if (tScore > 0.008) {
      const aSc = ease(tScore);
      const rx = 1490;
      g.line([1126, 362, 1126, 840], P.axis, 1.3, aSc * 0.5, false, false, true);

      safeText(g, 'Accuracy Leap  ·  Error Audit', rx, 392, 24, 'anchor', {
        color: P.gold,
        a: aSc,
        weight: 700,
      });

      // Row 1: Naive CLT (0.8413, error 0.0372)
      safeText(g, 'Naive (21.0)', 1164, 466, 22, 'gloss', {color: P.coral, a: aSc, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.coral}}{0.8413}`, 1446, 466, 27, 'formula', {a: aSc});
      g.tex(`\\textcolor{${P.coral}}{\\text{err } 0.0372}`, 1692, 466, 24, 'formula', {a: aSc});
      drawHBar(g, 1164, mix(1164, 1790, aSc), 500, 12, P.coral, {fillAlpha: 0.42, a: aSc, glow: 8});

      // Row 2: Continuity Corrected (0.8790, error 0.0005 -> tiny 10px bar!)
      safeText(g, 'Corrected (21.5)', 1164, 558, 22, 'gloss', {color: P.green, a: aSc, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.green}}{0.8790}`, 1446, 558, 27, 'formula', {a: aSc, glow: 10});
      g.tex(`\\textcolor{${P.green}}{\\text{err } 0.0005}`, 1692, 558, 24, 'formula', {a: aSc, glow: 10});
      drawHBar(g, 1164, mix(1164, 1176, aSc), 592, 12, P.green, {fillAlpha: 0.72, a: aSc, glow: 12});

      // Row 3: Exact Binomial Benchmark (0.8785)
      safeText(g, 'Exact Binomial', 1164, 650, 22, 'gloss', {color: P.cyan, a: aSc, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{0.8785}`, 1446, 650, 27, 'formula', {a: aSc, glow: 8});
      safeText(g, 'Exact Truth', 1692, 650, 21, 'gloss', {color: P.cyan, a: aSc, weight: 700});

      // Error Slash Headline (SEG 09)
      if (tErrDrop > 0.008) {
        g.line([1174, 696, 1806, 696], P.axis, 1.2, ease(tErrDrop) * 0.55);
        g.tex(
          `\\text{Error: } \\textcolor{${P.coral}}{0.0372} \\;\\longrightarrow\\; \\textcolor{${P.green}}{0.0005}`,
          rx,
          742,
          31,
          'formula',
          {color: P.white, a: clamp(tErrDrop * 1.4), write: tErrDrop, glow: 12},
        );
      }

      // 74x Tighter Victory Line (SEG 10, y = 816 << 885!)
      if (tLeap74 > 0.008) {
        const a74 = ease(tLeap74);
        g.tex(
          `\\textcolor{${P.gold}}{74\\times\\text{ tighter}} \\quad (\\pm\\tfrac{1}{2}\\text{ continuity correction})`,
          rx,
          816,
          27,
          'formula',
          {color: P.white, a: clamp(tLeap74 * 1.4), write: tLeap74, glow: 14},
        );
        g.line([1218, 848, mix(1218, 1762, a74), 848], P.gold, 2.0, a74 * 0.75, false, false, false, 8);
      }
    }
  },

  // --------------------------------------------------------------------------
  // s37: Rescuing Single-Point Probability P(S_36 = 19) — Needle -> [18.5, 19.5] Slab!
  // frames=3724, speechFrames=3685, maxAnimFinish<=3655 -> 60f shimmer = 0!
  // --------------------------------------------------------------------------
  s37_single_point_pmf_problem: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 3450 << 3664!)
    const tGoal19 = onAt(b, 586, 84); // SEG 02: "P[586] of S_36 equals 19[708]"
    const tStage = onAt(b, 858, 96); // SEG 03: "S_36 as continuous normal at exact point 19"
    const tNeedle = onAt(b, 1086, 84); // SEG 03: "exact[1086] point 19[1133]"
    const tZero = onAt(b, 1205, 84); // SEG 04: "every[1205] continuous distribution assigns 0[1368]"
    const tNeedleOut = offAt(b, 1890, 56); // cleanly dismisses coral Area=0 callout before emerald expansion!
    const tEquiv19 = onAt(b, 2063, 96); // SEG 07: "S_36 = 19 identical to [18.5, 19.5]"
    const tExpand = onAt(b, 2238, 132); // SEG 07: "identical[2238] to falling between 18.5 and 19.5"
    const tNearest = onAt(b, 2587, 96); // SEG 08: "allocate[2587] continuous normal area to nearest integer"
    const tBar19Match = onAt(b, 2921, 96); // SEG 09: "18.5 to 19.5 belongs strictly to 19, unit width"
    const tSlabEq = onAt(b, 3338, 96); // SEG 10: "Integrating[3338] across green unit slab" (finishes 3434!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Individual PMF Approximation  ·  Half-Unit Lens', 960, 50, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- UPPER FORMULA SLOT (y = 136): Clean 3-Phase phaseSwap! ----
    const [p1Out, p2In] = phaseSwap(tZero);
    const [p2Out, p3In] = phaseSwap(tEquiv19);

    if (tGoal19 > 0.008 && p1Out > 0.008) {
      g.tex(
        `\\text{Single Integer Target: } P(\\textcolor{${P.cyan}}{S_{36}} = \\textcolor{${P.gold}}{19})`,
        960,
        136,
        36,
        'formula',
        {color: P.white, a: clamp(tGoal19 * 1.4) * p1Out, write: tGoal19, glow: 12},
      );
    }

    if (p2In > 0.008 && p2Out > 0.008) {
      g.tex(
        `P(\\textcolor{${P.green}}{X_{\\text{normal}}} = \\textcolor{${P.coral}}{19}) = \\int_{19}^{19} f(x)\\,dx = \\textcolor{${P.coral}}{0}`,
        960,
        136,
        36,
        'formula',
        {color: P.white, a: p2In * p2Out, glow: 12},
      );
      drawCross(g, 1384, 136, 18, P.coral, {st: 3.2, a: p2In * p2Out * 0.92, glow: 10});
    }

    if (p3In > 0.008) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{S_{36}} = \\textcolor{${P.gold}}{19}) \\;=\\; P\\!\\left(\\textcolor{${P.gold}}{18.5} \\le \\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{19.5}\\right)`,
        960,
        136,
        36,
        'formula',
        {color: P.white, a: p3In, glow: 14},
      );
    }

    // Secondary Nearest-Integer Principle Row (y = 220, SEG 08-10)
    if (tNearest > 0.008) {
      g.tex(
        `\\text{Nearest-integer allocation: } [\\textcolor{${P.gold}}{k - \\tfrac{1}{2}},\\; \\textcolor{${P.gold}}{k + \\tfrac{1}{2}}] \\;\\longmapsto\\; \\textcolor{${P.cyan}}{k}`,
        960,
        220,
        27,
        'formula',
        {color: P.gloss, a: clamp(tNearest * 1.4), write: tNearest, glow: 8},
      );
    }

    // ---- HERO GEOMETRIC STAGE (x = 180..1740, y = 318..752): Coral Needle -> Expanding Emerald Unit Slab! ----
    if (tStage > 0.008) {
      const aS = ease(tStage);
      const ax = createAxes2D({
        x0: 190,
        x1: 1730,
        y0: 748,
        y1: 318,
        xRange: [15.3, 22.7],
        yRange: [0, 0.155],
      });
      const bellFn = (x: number) => normalPdf(x, 18, 3);
      const uExp = ease(tExpand);
      const uNear = ease(tNearest);
      const uMatch = ease(tBar19Match);

      drawCleanAxes(g, ax, {
        a: aS,
        xTicks: [16, 17, 18, 19, 20, 21, 22],
        yTicks: [],
        showY: false,
        tickSize: 22,
        tickOffset: 28,
        xTipExtra: 28,
      });
      g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 48, ax.y0, 25, 'formula', {a: aS});

      // Exact Binomial(36, 0.5) bars k = 16..22 (Bar 19 rises vividly as match locks!)
      for (let k = 16; k <= 22; k++) {
        const is19 = k === 19;
        const barA = is19 ? aS * mix(0.45, 0.96, uMatch) : aS * mix(0.36, 0.24, uExp);
        drawPolyBar(g, ax, k - 0.5, k + 0.5, BINOM_36[k], is19 ? P.cyan : P.blue, {
          fill2: P.blue,
          fillAlpha: is19 ? mix(0.18, 0.26, uMatch) : 0.14,
          lineColor: is19 ? P.cyan : P.axis,
          st: is19 ? mix(1.8, 3.0, uMatch) : 1.3,
          a: barA,
          glow: is19 ? mix(2, 12, uMatch) : 0,
          padPx: 1.6,
        });
      }

      // Soft ambient emerald bell body
      drawShadedUnder(g, ax, bellFn, 15.35, 22.65, P.green, {
        fillAlpha: 0.1,
        a: aS,
        steps: 88,
      });

      // Nearest-integer half-unit partition guides across ALL integers (SEG 08)
      if (uNear > 0.008) {
        for (const hm of [16.5, 17.5, 18.5, 19.5, 20.5, 21.5]) {
          const sx = ax.px(hm);
          const syTop = ax.py(bellFn(hm));
          const is19Edge = hm === 18.5 || hm === 19.5;
          g.line([sx, ax.y0, sx, syTop], is19Edge ? P.gold : P.axis, is19Edge ? 2.4 : 1.3, uNear * (is19Edge ? 0.9 : 0.5), false, false, true);
          g.line([sx, ax.y0 - 5, sx, ax.y0 + 7], is19Edge ? P.gold : P.axis, 1.6, uNear * 0.85);
        }
      }

      // EXPANDING EMERALD UNIT SLAB: smoothly sweeps outward from x = 19.0 -> [18.5, 19.5] (SEG 07-10)!
      if (uExp > 0.008) {
        const halfW = mix(0.015, 0.5, uExp);
        const xL = 19 - halfW;
        const xR = 19 + halfW;
        drawShadedUnder(g, ax, bellFn, xL, xR, P.green, {
          fill2: P.green,
          fillAlpha: 0.48,
          a: uExp,
          steps: 56,
          lineColor: P.green,
          st: 4.2,
          glow: 16,
        });

        // Twin gliding golden boundary lasers moving outward from 19.0 -> 18.5 & 19.5!
        const pxL = ax.px(xL);
        const pxR = ax.px(xR);
        g.line([pxL, ax.y0, pxL, ax.py(bellFn(xL)) - 22], P.gold, 3.0, uExp, false, true, true, 12);
        g.line([pxR, ax.y0, pxR, ax.py(bellFn(xR)) - 22], P.gold, 3.0, uExp, false, true, true, 12);
        drawGlowDot(g, pxL, ax.y0, 6.2, P.gold, {a: uExp, glow: 14});
        drawGlowDot(g, pxR, ax.y0, 6.2, P.gold, {a: uExp, glow: 14});

        // Crisp half-unit boundary numbers 18.5 & 19.5 cleanly below axis (y = 816 << 885!)
        const aLbls = ease(clamp((uExp - 0.55) / 0.45));
        if (aLbls > 0.01) {
          safeText(g, '18.5', ax.px(18.5), 812, 22, 'number', {color: P.gold, a: aLbls, weight: 700});
          safeText(g, '19.5', ax.px(19.5), 812, 22, 'number', {color: P.gold, a: aLbls, weight: 700});
          drawBrace(g, ax.px(18.5), ax.px(19.5), 344, {
            dir: 'up',
            depth: 16,
            color: P.gold,
            st: 2.6,
            a: aLbls,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.gold}}{\\text{width } = 1\\;(\\pm\\tfrac{1}{2})}`, ax.px(19), 302, 24, 'formula', {
            a: aLbls,
            glow: 10,
          });
        }
      }

      // Main emerald N(18, 9) curve
      drawCurve2D(g, ax, bellFn, {
        xMin: 15.35,
        xMax: 22.65,
        color: P.green,
        st: 4.0,
        a: aS,
        t: tStage,
        glow: 14,
        steps: 108,
      });
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}`, 340, 368, 28, 'formula', {
        a: aS,
        glow: 10,
      });

      // Beat 1: Infinitesimally Thin Coral Needle at x = 19.0 (fades smoothly into golden center guide!)
      if (tNeedle > 0.008) {
        const aNd = ease(tNeedle);
        const px19 = ax.px(19);
        const py19 = ax.py(bellFn(19));
        const [coralNeedleA, fadeNeedleA] = crossfade(tExpand);
        if (coralNeedleA > 0.008) {
          const yDrop = mix(py19, ax.y0, aNd);
          g.line([px19, py19, px19, yDrop], P.coral, 3.6, aNd * coralNeedleA, false, true, false, 14);
          drawGlowDot(g, px19, ax.y0, 6.4, P.coral, {a: aNd * coralNeedleA, glow: 14});
          drawGlowDot(g, px19, py19, 5.8, P.coral, {a: aNd * coralNeedleA, glow: 12});
        }
        if (fadeNeedleA > 0.008) {
          g.line([px19, ax.y0, px19, py19], P.cyan, 1.8, fadeNeedleA * 0.55, false, false, true);
          drawGlowDot(g, px19, ax.y0, 5.4, P.cyan, {a: fadeNeedleA * 0.9, glow: 10});
        }

        // Coral Area = 0 Callout Arc (clears cleanly before emerald slab arrives -> 0 collision!)
        if (tZero > 0.008 && tNeedleOut > 0.008) {
          const aZ = ease(tZero) * tNeedleOut;
          drawCalloutArc(g, [1395, 424], [px19 + 12, mix(py19, ax.y0, 0.42)], {
            bend: -0.16,
            color: P.coral,
            st: 2.6,
            a: aZ,
            t: tZero,
            glow: 10,
          });
          g.tex(`\\textcolor{${P.coral}}{\\text{Width } = 0 \\implies \\text{Area } = 0}`, 1440, 394, 26, 'formula', {
            a: aZ,
            glow: 10,
          });
        }
      }

      // Beat 3: Inward nearest-integer arrows inside [18.5, 19.5] pointing to 19 (SEG 09)
      if (uMatch > 0.008) {
        const px185 = ax.px(18.5);
        const px19 = ax.px(19.0);
        const px195 = ax.px(19.5);
        g.line([px185 + 10, 690, mix(px185 + 10, px19 - 14, uMatch), 690], P.gold, 2.6, uMatch * 0.9, true, false, false, 8);
        g.line([px195 - 10, 690, mix(px195 - 10, px19 + 14, uMatch), 690], P.gold, 2.6, uMatch * 0.9, true, false, false, 8);
        safeText(g, 'Bar 19', px19, 646, 23, 'anchor', {color: P.white, a: uMatch, weight: 700});
      }

      // Beat 4: Emerald Integral Approximation Callout Arc (SEG 10, right open pocket!)
      if (tSlabEq > 0.008) {
        const aSl = ease(tSlabEq);
        const pSlabTarget: Point = [ax.px(19.48), ax.py(bellFn(19.3) * 0.62)];
        drawCalloutArc(g, [1430, 444], pSlabTarget, {
          bend: -0.16,
          color: P.green,
          st: 2.8,
          a: aSl,
          t: tSlabEq,
          glow: 12,
        });
        g.tex(
          `\\int_{\\textcolor{${P.gold}}{18.5}}^{\\textcolor{${P.gold}}{19.5}} f_{\\mathcal{N}}(x)\\,dx \\approx P(\\textcolor{${P.cyan}}{S_{36}} = \\textcolor{${P.gold}}{19})`,
          1455,
          404,
          26,
          'formula',
          {color: P.white, a: aSl, glow: 12},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s38: Two-Sided Standardization & Exact Calculation for P(S_36 = 19)
  // frames=4644, speechFrames=4605, maxAnimFinish<=4575 -> 60f shimmer = 0!
  // --------------------------------------------------------------------------
  s38_pmf_19_calculation: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 4525 << 4584!)
    const tWindow = onAt(b, 522, 84); // SEG 02: "18.5 <= S_36 <= 19.5"
    const tStdAll = onAt(b, 856, 90); // SEG 03: "Standardize all three sides (-18, /3)"
    const tLeftZ = onAt(b, 1307, 84); // SEG 04: "0.5/3 approx 0.17"
    const tRightZ = onAt(b, 1696, 84); // SEG 05: "1.5/3 = 0.50"
    const tCltZ = onAt(b, 2076, 90); // SEG 06: "Z_36 -> standard normal Z in [0.17, 0.50]"
    const tCdfSub = onAt(b, 2779, 96); // SEG 07: "Phi(0.50) - Phi(0.17)"
    const tTable = onAt(b, 3127, 96); // SEG 08: "0.6915 - 0.5675 = 0.1240"
    const tExact19 = onAt(b, 3719, 96); // SEG 09: "C(36, 19)(0.5)^36 = 0.1251"
    const tUnround = onAt(b, 4184, 96); // SEG 10: "unrounded 1/6 -> 0.1253"
    const tMatch3 = onAt(b, 4429, 96); // SEG 10: "matching exact truth to three decimal places" (finishes 4525!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Exact Mechanics  ·  Single-Bar PMF Calculation', 960, 50, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Vertical spine separating Left Visual Bell Pipeline from Right Algebraic Ladder
    g.line([1044, 114, 1044, 844], P.axis, 1.3, intro * 0.48, false, false, true);

    // ---- LEFT DUAL-BELL STAGE (x = 96..988) ----
    // Upper Plot (y = 140..388): Raw S_36 space N(18, 9) with [18.5, 19.5] slab over Bar 19
    const axTop = createAxes2D({
      x0: 112,
      x1: 944,
      y0: 382,
      y1: 144,
      xRange: [13.5, 22.5],
      yRange: [0, 0.155],
    });
    const rawBell = (x: number) => normalPdf(x, 18, 3);

    drawCleanAxes(g, axTop, {
      a: intro,
      xTicks: [15, 18, 19, 21],
      yTicks: [],
      showY: false,
      tickSize: 20,
      tickOffset: 26,
      xTipExtra: 26,
    });
    g.tex(`\\textcolor{${P.cyan}}{S_{36}}`, axTop.x1 + 48, axTop.y0, 23, 'formula', {a: intro});

    for (let k = 14; k <= 22; k++) {
      const is19 = k === 19;
      drawPolyBar(g, axTop, k - 0.5, k + 0.5, BINOM_36[k], is19 ? P.cyan : P.blue, {
        fillAlpha: is19 ? 0.34 : 0.16,
        lineColor: is19 ? P.cyan : P.axis,
        st: is19 ? 2.4 : 1.2,
        a: intro * (is19 ? 0.94 : 0.45),
        glow: is19 ? 8 : 0,
        padPx: 1.4,
      });
    }
    if (tWindow > 0.008) {
      const aW = ease(tWindow);
      drawShadedUnder(g, axTop, rawBell, 18.5, 19.5, P.green, {
        fillAlpha: 0.48,
        a: aW,
        steps: 36,
        lineColor: P.green,
        st: 3.6,
        glow: 12,
      });
      g.line([axTop.px(18.5), axTop.y0, axTop.px(18.5), axTop.py(rawBell(18.5))], P.gold, 2.4, aW, false, false, true);
      g.line([axTop.px(19.5), axTop.y0, axTop.px(19.5), axTop.py(rawBell(19.5))], P.gold, 2.4, aW, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{[18.5,\\; 19.5]}`, axTop.px(20.9), 192, 23, 'formula', {a: aW, glow: 8});
    }
    drawCurve2D(g, axTop, rawBell, {
      xMin: 13.6,
      xMax: 22.4,
      color: P.green,
      st: 3.4,
      a: intro,
      glow: 10,
      steps: 88,
    });
    g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(18,\\; 9)}`, 245, 168, 24, 'formula', {a: intro});

    // Vertical Standardization Connector Arrow (y = 428..484, crisp clearance below tick 18!)
    if (tStdAll > 0.008) {
      const aSt = ease(tStdAll);
      g.line([528, 428, 528, mix(428, 484, aSt)], P.gold, 3.0, aSt, true, true, false, 10);
      g.tex(`\\textcolor{${P.gold}}{Z_{36} = \\tfrac{S_{36} - 18}{3}}`, 695, 454, 24, 'formula', {a: aSt, glow: 8});
    }

    // Lower Plot (y = 516..772): Standardized N(0, 1) Bell & CDF Subtraction Geometry
    if (tStdAll > 0.008) {
      const aSt = ease(tStdAll);
      const axBot = createAxes2D({
        x0: 112,
        x1: 944,
        y0: 768,
        y1: 520,
        xRange: [-1.5, 1.5],
        yRange: [0, 0.46],
      });
      const stdBell = (z: number) => normalPdf(z, 0, 1);

      drawCleanAxes(g, axBot, {
        a: aSt,
        xTicks: [-1, 0, 1],
        yTicks: [],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
      });
      g.tex(`\\textcolor{${P.gold}}{z}`, axBot.x1 + 44, axBot.y0, 24, 'formula', {a: aSt});

      // Soft ambient bell body
      drawShadedUnder(g, axBot, stdBell, -1.48, 1.48, P.green, {fillAlpha: 0.1, a: aSt, steps: 80});

      // Soft cyan left-of-0.17 region illustrating subtracted Phi(0.17) when CDF subtraction arrives (SEG 07)
      if (tCdfSub > 0.008) {
        drawShadedUnder(g, axBot, stdBell, -1.48, 0.17, P.cyan, {
          fillAlpha: 0.18,
          a: ease(tCdfSub),
          steps: 56,
        });
      }

      // Radiant Emerald Target Strip [0.17, 0.50] (SEG 06-10)
      if (tCltZ > 0.008) {
        const aCl = ease(tCltZ);
        drawShadedUnder(g, axBot, stdBell, 0.17, 0.5, P.green, {
          fill2: P.green,
          fillAlpha: 0.58,
          a: aCl,
          steps: 36,
          lineColor: P.green,
          st: 4.0,
          glow: 14,
        });
      }

      drawCurve2D(g, axBot, stdBell, {
        xMin: -1.48,
        xMax: 1.48,
        color: P.green,
        st: 3.8,
        a: aSt,
        t: tStdAll,
        glow: 12,
        steps: 96,
      });
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0,\\; 1)}`, 242, 542, 24, 'formula', {a: aSt});

      // Left cutoff z = 0.17 (SEG 04)
      if (tLeftZ > 0.008) {
        const aL = ease(tLeftZ);
        const pxL = axBot.px(0.17);
        g.line([pxL, axBot.y0, pxL, axBot.py(stdBell(0.17)) - 12], P.gold, 2.8, aL, false, true, true, 10);
        drawGlowDot(g, pxL, axBot.y0, 5.8, P.gold, {a: aL, glow: 12});
        safeText(g, '0.17', pxL - 6, 824, 21, 'number', {color: P.gold, a: aL, weight: 700});
      }

      // Right cutoff z = 0.50 (SEG 05)
      if (tRightZ > 0.008) {
        const aR = ease(tRightZ);
        const pxR = axBot.px(0.5);
        g.line([pxR, axBot.y0, pxR, axBot.py(stdBell(0.5)) - 12], P.gold, 2.8, aR, false, true, true, 10);
        drawGlowDot(g, pxR, axBot.y0, 5.8, P.gold, {a: aR, glow: 12});
        safeText(g, '0.50', pxR + 8, 824, 21, 'number', {color: P.gold, a: aR, weight: 700});
      }

      // Visual CDF Subtraction Brackets above lower bell (SEG 07)
      if (tCdfSub > 0.008) {
        const aCs = ease(tCdfSub);
        const xMin = axBot.px(-1.42);
        const pxL = axBot.px(0.17);
        const pxR = axBot.px(0.5);
        // Upper emerald ray -> Phi(0.50)
        g.line([xMin, 504, mix(xMin, pxR, aCs), 504], P.green, 2.6, aCs, false, true, false, 8);
        g.line([pxR, 496, pxR, 512], P.green, 2.6, aCs);
        g.tex(`\\textcolor{${P.green}}{\\Phi(0.50)}`, pxR + 62, 504, 22, 'formula', {a: aCs, glow: 8});
        // Inner cyan bar -> - Phi(0.17)
        g.line([xMin, 676, mix(xMin, pxL, aCs), 676], P.cyan, 2.2, aCs * 0.9, false, false, false, 6);
        g.tex(`\\textcolor{${P.cyan}}{\\Phi(0.17)}`, axBot.px(-0.62), 648, 22, 'formula', {a: aCs, glow: 6});
      }
    }

    // ---- RIGHT ALGEBRAIC LADDER (rx = 1480, x = 1084..1860, ZERO overlaps!) ----
    const rx = 1480;

    // Row 1 (y = 146): Equivalent unit window
    if (tWindow > 0.008) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{S_{36}} = 19) = P(\\textcolor{${P.gold}}{18.5} \\le \\textcolor{${P.cyan}}{S_{36}} \\le \\textcolor{${P.gold}}{19.5})`,
        rx,
        146,
        30,
        'formula',
        {color: P.white, a: clamp(tWindow * 1.4), write: tWindow, glow: 10},
      );
    }

    // Row 2 (y = 254): phaseSwap 3-side standardization -> 0.5/3 <= Z_36 <= 1.5/3 (0.17 .. 0.50)
    const [rawStdOut, simpStdIn] = phaseSwap(tRightZ);
    if (tStdAll > 0.008 && rawStdOut > 0.008) {
      g.tex(
        `\\frac{18.5 - 18}{3} \\le \\frac{\\textcolor{${P.cyan}}{S_{36}} - 18}{3} \\le \\frac{19.5 - 18}{3}`,
        rx,
        254,
        30,
        'formula',
        {color: P.white, a: clamp(tStdAll * 1.4) * rawStdOut, write: tStdAll, glow: 10},
      );
    }
    if (simpStdIn > 0.008) {
      g.tex(
        `\\frac{0.5}{3} \\le \\textcolor{${P.gold}}{Z_{36}} \\le \\frac{1.5}{3} \\;\\implies\\; \\textcolor{${P.gold}}{0.17} \\le \\textcolor{${P.gold}}{Z_{36}} \\le \\textcolor{${P.gold}}{0.50}`,
        rx,
        254,
        29,
        'formula',
        {color: P.white, a: simpStdIn, glow: 12},
      );
    }

    // Row 3 (y = 366): phaseSwap CLT interval -> Phi(0.50) - Phi(0.17)
    const [cltIntOut, cdfDiffIn] = phaseSwap(tCdfSub);
    if (tCltZ > 0.008 && cltIntOut > 0.008) {
      g.tex(
        `\\approx P(\\textcolor{${P.gold}}{0.17} \\le \\textcolor{${P.green}}{Z} \\le \\textcolor{${P.gold}}{0.50})`,
        rx,
        366,
        33,
        'formula',
        {color: P.white, a: clamp(tCltZ * 1.4) * cltIntOut, write: tCltZ, glow: 12},
      );
    }
    if (cdfDiffIn > 0.008) {
      g.tex(
        `\\approx \\textcolor{${P.green}}{\\Phi(0.50)} - \\textcolor{${P.cyan}}{\\Phi(0.17)}`,
        rx,
        366,
        35,
        'formula',
        {color: P.white, a: cdfDiffIn, glow: 14},
      );
    }

    // Row 4 (y = 468): Standard Normal Table Subtraction = 0.1240
    if (tTable > 0.008) {
      const aTb = ease(tTable);
      g.tex(
        `= \\textcolor{${P.green}}{0.6915} - \\textcolor{${P.cyan}}{0.5675} = \\textcolor{${P.gold}}{0.1240}`,
        rx,
        468,
        35,
        'formula',
        {color: P.white, a: clamp(tTable * 1.4), write: tTable, glow: 14},
      );
      g.line([1190, 506, mix(1190, 1770, aTb), 506], P.gold, 2.2, aTb * 0.78, false, false, false, 10);
    }

    // Row 5 (y = 602): Exact Binomial Value = 0.1251 (SEG 09)
    if (tExact19 > 0.008) {
      g.line([1116, 540, 1844, 540], P.axis, 1.2, ease(tExact19) * 0.55);
      g.tex(
        `\\text{Exact: } \\binom{36}{19}(0.5)^{36} = \\textcolor{${P.cyan}}{0.1251}`,
        rx,
        602,
        32,
        'formula',
        {color: P.white, a: clamp(tExact19 * 1.4), write: tExact19, glow: 12},
      );
    }

    // Row 6 (y = 706): Unrounded 1/6 Precision = 0.1253 (SEG 10)
    if (tUnround > 0.008) {
      g.tex(
        `\\text{Unrounded: } \\Phi(\\tfrac{1}{2}) - \\Phi(\\tfrac{1}{6}) = \\textcolor{${P.green}}{0.1253}`,
        rx,
        706,
        30,
        'formula',
        {color: P.white, a: clamp(tUnround * 1.4), write: tUnround, glow: 12},
      );
    }

    // Row 7 (y = 798 << 885): 3-Decimal Match Verification (SEG 10)
    if (tMatch3 > 0.008) {
      const aM3 = ease(tMatch3);
      drawCheckMark(g, 1188, 798, 16, P.green, {st: 3.0, a: aM3, glow: 12});
      safeText(g, 'Matches Exact Truth to 3 Decimal Places', 1506, 798, 24, 'anchor', {
        color: P.green,
        a: aM3,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s39: History Reversed — 300-Year Golden Arc & De Moivre–Laplace Stirling Morph
  // frames=3881, speechFrames=3842, maxAnimFinish<=3812 -> 60f shimmer = 0!
  // --------------------------------------------------------------------------
  s39_de_moivre_laplace_history: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 3760 << 3821!)
    const tToday = onAt(b, 482, 84); // SEG 02: "general CLT -> binomial PMF trick"
    const tFlip = onAt(b, 869, 96); // SEG 03: "exact opposite unfolded 300 years ago"
    const t1733 = onAt(b, 1100, 96); // SEG 04: "1733 · Abraham de Moivre (p = 1/2)"
    const tFact = onAt(b, 1502, 96); // SEG 05: "massive factorials ... asymptotic algebra"
    const tExp = onAt(b, 2062, 110); // SEG 06: "bell shaped exponential exp(-z^2/2)"
    const t1812 = onAt(b, 2396, 96); // SEG 07: "1812 · Pierre-Simon Laplace (arbitrary p)"
    const t20th = onAt(b, 2897, 96); // SEG 08: "generalize into universal CDF CLT"
    const tBirth = onAt(b, 3361, 120); // SEG 09: "birthplace of the entire CLT" (damped 1-cycle aura!)
    const tTheorem = onAt(b, 3661, 96); // SEG 10: "De Moivre-Laplace theorem" (finishes 3757!)

    // ---- Top Minimalist Header ----
    safeText(g, 'History Reversed  ·  Three Hundred Years of the CLT', 960, 50, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER STAGE (y = 104..394): phaseSwap Modern Lecture Order -> 300-Year Golden Historical Arc ----
    const [todayOut, histIn] = phaseSwap(tFlip);

    // Brief SEG 02 view: Modern Pedagogical Order (General CLT -> Binomial PMF)
    if (tToday > 0.008 && todayOut > 0.008) {
      const aTd = ease(tToday) * todayOut;
      safeText(g, 'Modern Classroom Order', 960, 146, 24, 'anchor', {color: P.gloss, a: aTd, weight: 700});
      drawRing(g, 580, 250, 26, P.green, {st: 2.8, a: aTd, glow: 10});
      safeText(g, 'General CLT', 580, 314, 26, 'anchor', {color: P.green, a: aTd, weight: 700});
      g.line([650, 250, mix(650, 1270, aTd), 250], P.gloss, 3.0, aTd, true, true, false, 8);
      drawRing(g, 1340, 250, 26, P.cyan, {st: 2.8, a: aTd, glow: 10});
      safeText(g, 'Binomial PMF Trick', 1340, 314, 26, 'anchor', {color: P.cyan, a: aTd, weight: 700});
    }

    // Grand 300-Year Golden Historical Arc (SEG 03..10): 1733 -> 1812 -> 20th Century!
    if (histIn > 0.008) {
      const p1733: Point = [340, 264];
      const p1812: Point = [960, 188];
      const p20th: Point = [1580, 264];

      // Ambient faint celestial horizon guide (terminates cleanly at outer ring rims!)
      const p1733R: Point = [p1733[0] + 25, p1733[1] - 7];
      const p1812L: Point = [p1812[0] - 26, p1812[1]];
      const p1812R: Point = [p1812[0] + 26, p1812[1]];
      const p20thL: Point = [p20th[0] - 25, p20th[1] - 7];
      g.bezier(p1733R, [560, 198], [740, 188], p1812L, P.axis, {st: 1.5, a: histIn * 0.45, dashed: true});
      g.bezier(p1812R, [1180, 188], [1360, 198], p20thL, P.axis, {st: 1.5, a: histIn * 0.45, dashed: true});

      // Luminous golden arc 1733 -> 1812 (kisses outer ring cleanly without piercing dot!)
      if (t1812 > 0.008) {
        g.bezier(p1733R, [560, 198], [740, 188], p1812L, P.gold, {
          st: 3.8,
          a: histIn * ease(t1812),
          t: t1812,
          arrow: true,
          glow: 14,
          main: true,
        });
      }

      // Luminous golden-emerald arc 1812 -> 20th Century (kisses outer ring cleanly!)
      if (t20th > 0.008) {
        g.bezier(p1812R, [1180, 188], [1360, 198], p20thL, P.green, {
          st: 3.8,
          a: histIn * ease(t20th),
          t: t20th,
          arrow: true,
          glow: 14,
          main: true,
        });
      }

      // Milestone 1: 1733 · Abraham de Moivre (p = 1/2)
      if (t1733 > 0.008) {
        const a1 = ease(t1733) * histIn;
        const uBirth = ease(tBirth);
        const pulse = Math.sin(uBirth * Math.PI); // returns cleanly to 0 at uBirth = 1!
        drawRing(g, p1733[0], p1733[1], 24 + pulse * 10, P.gold, {st: 3.2, a: a1, glow: 14});
        if (pulse > 0.01) {
          drawRing(g, p1733[0], p1733[1], 34 + pulse * 18, P.gold, {st: 1.6, a: a1 * pulse * 0.72, glow: 12});
        }
        drawGlowDot(g, p1733[0], p1733[1], 9.0, P.gold, {a: a1, glow: 16});
        safeText(g, '1733', p1733[0], 190, 32, 'number', {color: P.gold, a: a1, weight: 700});
        safeText(g, 'Abraham de Moivre', p1733[0], 322, 24, 'anchor', {color: P.white, a: a1, weight: 700});
        g.tex(`\\text{Fair coins: } \\textcolor{${P.cyan}}{p = \\tfrac{1}{2}}`, p1733[0], 362, 24, 'formula', {
          color: P.gloss,
          a: a1,
        });
        if (uBirth > 0.02) {
          safeText(g, 'Birthplace of CLT', p1733[0], 144, 21, 'gloss', {
            color: P.gold,
            a: uBirth * histIn,
            weight: 700,
          });
        }
      }

      // Milestone 2: 1812 · Pierre-Simon Laplace (general p)
      if (t1812 > 0.008) {
        const a2 = ease(t1812) * histIn;
        drawRing(g, p1812[0], p1812[1], 24, P.cyan, {st: 3.2, a: a2, glow: 14});
        drawGlowDot(g, p1812[0], p1812[1], 8.8, P.cyan, {a: a2, glow: 14});
        safeText(g, '1812', p1812[0], 122, 32, 'number', {color: P.cyan, a: a2, weight: 700});
        safeText(g, 'Pierre-Simon Laplace', p1812[0], 246, 24, 'anchor', {color: P.white, a: a2, weight: 700});
        g.tex(`\\text{General } \\textcolor{${P.cyan}}{p \\in (0, 1)}`, p1812[0], 286, 24, 'formula', {
          color: P.gloss,
          a: a2,
        });
      }

      // Milestone 3: 20th Century · General CDF CLT
      if (t20th > 0.008) {
        const a3 = ease(t20th) * histIn;
        drawRing(g, p20th[0], p20th[1], 24, P.green, {st: 3.2, a: a3, glow: 14});
        drawGlowDot(g, p20th[0], p20th[1], 8.8, P.green, {a: a3, glow: 14});
        safeText(g, '20th Century', p20th[0], 190, 29, 'anchor', {color: P.green, a: a3, weight: 700});
        safeText(g, 'General CDF CLT', p20th[0], 322, 24, 'anchor', {color: P.white, a: a3, weight: 700});
        g.tex(`\\text{Any finite } \\textcolor{${P.green}}{\\mu,\\; \\sigma^2}`, p20th[0], 362, 24, 'formula', {
          color: P.gloss,
          a: a3,
        });
      }
    }

    // ---- LOWER STAGE (y = 434..748): Stirling's Algebraic Morph (Binomial Factorials -> Gaussian Bell!) ----
    if (tFact > 0.008) {
      const aF = ease(tFact);
      const uExp = ease(tExp);
      g.line([140, 416, 1780, 416], P.axis, 1.2, aF * 0.5);

      // Left: Discrete Binomial Factorial Formula
      safeText(g, 'Discrete Binomial PMF', 410, 462, 23, 'anchor', {color: P.cyan, a: aF, weight: 700});
      const [fairOut, genIn] = phaseSwap(t1812);
      if (fairOut > 0.008) {
        g.tex(
          `\\binom{n}{k}\\left(\\tfrac{1}{2}\\right)^n = \\frac{n!}{k!\\,(n-k)!\\,2^n}`,
          410,
          566,
          31,
          'formula',
          {color: P.white, a: clamp(tFact * 1.4) * fairOut, write: tFact, glow: 10},
        );
      }
      if (genIn > 0.008) {
        g.tex(
          `\\binom{n}{k}\\,\\textcolor{${P.cyan}}{p}^k(1-\\textcolor{${P.cyan}}{p})^{n-k}`,
          410,
          566,
          33,
          'formula',
          {color: P.white, a: genIn, glow: 12},
        );
      }
      safeText(g, 'Asymptotic Stirling Algebra', 410, 666, 22, 'gloss', {color: P.purple, a: aF, weight: 700});

      // Center Live Visual Morph: Discrete Binomial Stems -> Radiant Emerald Gaussian Bell!
      const axM = createAxes2D({
        x0: 760,
        x1: 1160,
        y0: 684,
        y1: 472,
        xRange: [2, 14],
        yRange: [0, 0.23],
      });
      g.line([axM.x0, axM.y0, axM.x1 + 16, axM.y0], P.gloss, 1.8, aF * 0.8, true, false);

      // Binomial(16, 0.5) cyan stems gently yield spotlight to emerging Gaussian bell
      for (let k = 3; k <= 13; k++) {
        const px = axM.px(k);
        const py = axM.py(BINOM_16[k]);
        const stemA = aF * mix(0.95, 0.48, uExp);
        g.line([px, axM.y0, px, py], P.cyan, 2.4, stemA, false, false, false, 6);
        drawGlowDot(g, px, py, 4.4, P.cyan, {a: stemA, glow: 8});
      }

      if (uExp > 0.008) {
        const gaussM = (x: number) => normalPdf(x, 8, 2);
        drawShadedUnder(g, axM, gaussM, 2.2, 13.8, P.green, {fillAlpha: 0.22, a: uExp, steps: 64});
        drawCurve2D(g, axM, gaussM, {
          xMin: 2.2,
          xMax: 13.8,
          color: P.green,
          st: 3.8,
          a: uExp,
          t: tExp,
          glow: 14,
          steps: 80,
        });
        // Morph connector arrows flanking the mini-stage
        g.line([660, 566, mix(660, 742, uExp), 566], P.purple, 2.8, uExp, true, true, false, 8);
        g.line([1182, 566, mix(1182, 1264, uExp), 566], P.gold, 2.8, uExp, true, true, false, 10);
      }

      // Right: Emerging Gaussian Exponential Curve (de Moivre p=1/2 -> Laplace general p via phaseSwap!)
      if (uExp > 0.008) {
        safeText(g, 'Emerging Gaussian Bell', 1525, 462, 23, 'anchor', {color: P.green, a: uExp, weight: 700});
        if (fairOut > 0.008) {
          g.tex(
            `\\frac{1}{\\sqrt{\\pi n / 2}}\\,\\textcolor{${P.gold}}{\\exp\\!\\left(-\\frac{z^2}{2}\\right)}`,
            1525,
            566,
            32,
            'formula',
            {color: P.white, a: clamp(tExp * 1.4) * fairOut, write: tExp, glow: 14},
          );
        }
        if (genIn > 0.008) {
          g.tex(
            `\\frac{1}{\\sqrt{2\\pi\\,np(1-p)}}\\,\\textcolor{${P.gold}}{\\exp\\!\\left(-\\frac{z^2}{2}\\right)}`,
            1525,
            566,
            30,
            'formula',
            {color: P.white, a: genIn, glow: 14},
          );
        }
        g.tex(`z = \\frac{k - np}{\\sqrt{np(1-p)}}`, 1525, 666, 24, 'formula', {
          color: P.gloss,
          a: uExp * 0.94,
        });
      }
    }

    // ---- BOTTOM CORNERSTONE SIGNATURE (y = 804 << 885, SEG 10) ----
    if (tTheorem > 0.008) {
      const aTh = ease(tTheorem);
      const halfSpan = mix(0, 260, aTh);
      g.line([620 - halfSpan, 804, 620, 804], P.gold, 2.0, aTh * 0.72, false, false, false, 8);
      g.line([1300, 804, 1300 + halfSpan, 804], P.gold, 2.0, aTh * 0.72, false, false, false, 8);
      safeText(g, 'The De Moivre–Laplace Theorem', 960, 804, 33, 'anchor', {
        color: P.gold,
        a: aTh,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s40: Reconciling General CDF Rigor vs. Local Binomial Power (Hairline Split, ZERO boxes!)
  // frames=3889, speechFrames=3793, maxAnimFinish<=3775 -> 60f shimmer = 0!
  // ZERO "Next:" / "Act N" banners!
  // --------------------------------------------------------------------------
  s40_local_binomial_vs_general_cdf: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act5_sheet.txt (all settle <= 3580 << 3829!)
    const tGenCdf = onAt(b, 482, 84); // SEG 02: "general CLT is strictly a CDF theorem"
    const tPer3 = onAt(b, 750, 96); // SEG 03: "period-3 distribution on {1, 4, 7}"
    const tSpikes = onAt(b, 943, 96); // SEG 03: "PMF spikes 3x too tall with empty gaps"
    const tBinomRight = onAt(b, 1274, 96); // SEG 04: "individual binomial PMF P(S_36 = 19) to 3 decimals"
    const tTension = onAt(b, 1724, 72); // SEG 05: "Does binomial triumph contradict earlier warning"
    const tReconcile = onAt(b, 1972, 84); // SEG 06: "both truths stand completely intact side by side"
    const tGaps = onAt(b, 2286, 90); // SEG 07: "lattice gaps or quirky spikes"
    const tUnitStep = onAt(b, 2704, 96); // SEG 08: "steps smoothly across every consecutive integer"
    const tBothOk = onAt(b, 3126, 96); // SEG 09: "De Moivre-Laplace delivers both intervals and PMFs"
    const tHarmony = onAt(b, 3362, 96); // SEG 09: "both intervals and individual PMFs" (finishes 3458!)

    // ---- Top Minimalist Header (44 chars <= 52!) ----
    safeText(g, 'General CDF Rigor  vs.  Local Binomial Power', 960, 50, 34, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Center Hairline Spine (y = 148..792) + Reconciled Top Status Badge (y = 110)
    g.line([960, 150, 960, 782], P.axis, 1.4, intro * 0.56, false, false, true);

    const [tensOut, recIn] = phaseSwap(tReconcile);
    if (tTension > 0.008 && tensOut > 0.008) {
      safeText(g, 'Apparent Tension', 960, 110, 22, 'anchor', {
        color: P.coral,
        a: ease(tTension) * tensOut,
        weight: 700,
      });
    }
    if (recIn > 0.008) {
      safeText(g, 'Both Truths Stand Intact', 960, 110, 22, 'anchor', {
        color: P.green,
        a: recIn,
        weight: 700,
      });
    }

    // ---- LEFT PANEL (lx = 485, x = 96..884): Period-3 {1, 4, 7} Lattice Gaps (CDF Only) ----
    const lx = 485;
    if (tGenCdf > 0.008) {
      const aL = ease(tGenCdf);
      safeText(g, 'General CLT  ·  CDF Only', lx, 166, 26, 'anchor', {color: P.coral, a: aL, weight: 700});
    }
    if (tPer3 > 0.008) {
      const aP3 = ease(tPer3);
      g.tex(`X_i \\in \\{\\textcolor{${P.cyan}}{1,\\; 4,\\; 7}\\} \\quad (\\text{period } 3,\\; n = 8)`, lx, 214, 24, 'formula', {
        color: P.gloss,
        a: aP3,
      });

      const axL = createAxes2D({
        x0: 120,
        x1: 848,
        y0: 576,
        y1: 274,
        xRange: [21.5, 42.5],
        yRange: [0, 0.22],
      });
      const bellL = (x: number) => normalPdf(x, 32, 6);

      drawCleanAxes(g, axL, {
        a: aP3,
        xTicks: [23, 26, 29, 32, 35, 38, 41],
        yTicks: [],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
      });

      // Faint emerald normal curve N(32, 36) sitting 3x LOWER than the period-3 spikes!
      drawShadedUnder(g, axL, bellL, 21.6, 42.4, P.green, {fillAlpha: 0.14, a: aP3, steps: 72});
      drawCurve2D(g, axL, bellL, {
        xMin: 21.6,
        xMax: 42.4,
        color: P.green,
        st: 3.2,
        a: aP3,
        t: tPer3,
        glow: 10,
        steps: 88,
      });

      // Towering 3x cyan PMF spikes on k = 23, 26, 29, 32, 35, 38, 41 + empty coral hollow rings in between!
      const uSp = ease(tSpikes);
      for (const {k, p} of PERIOD3_S8) {
        if (k < 22 || k > 42) continue;
        const px = axL.px(k);
        if (p > 1e-6) {
          const py = axL.py(p * mix(0.25, 1.0, uSp));
          g.line([px, axL.y0, px, py], P.cyan, 3.2, aP3, false, true, false, 8);
          drawGlowDot(g, px, py, 5.4, P.cyan, {a: aP3, glow: 10});
        } else if (uSp > 0.01) {
          drawRing(g, px, axL.y0 - 2, 5.2, P.coral, {st: 2.0, a: uSp * 0.9, glow: 6});
        }
      }

      // Coral Callout highlighting 3x spikes & empty lattice gaps (SEG 07)
      if (tGaps > 0.008) {
        const aGp = ease(tGaps);
        drawCalloutArc(g, [728, 336], [axL.px(35) + 8, axL.py(0.165)], {
          bend: -0.18,
          color: P.coral,
          st: 2.4,
          a: aGp,
          t: tGaps,
          glow: 10,
        });
        safeText(g, '3x Spikes & Empty Gaps', 735, 306, 21, 'anchor', {color: P.coral, a: aGp, weight: 700});
      }
    }

    // Left Panel Verdict Rows (y = 668 & 740, zero boxes!)
    if (tGenCdf > 0.008) {
      const aL = ease(tGenCdf);
      drawCheckMark(g, 162, 668, 15, P.green, {st: 2.8, a: aL, glow: 10});
      g.tex(`\\text{CDF: } P(\\textcolor{${P.gold}}{Z_n} \\le c) \\to \\textcolor{${P.green}}{\\Phi(c)}`, 200, 668, 26, 'formula', {
        color: P.white,
        align: 'left',
        a: aL,
      });
    }
    if (tSpikes > 0.008) {
      const aSp = ease(tSpikes);
      drawCross(g, 162, 740, 15, P.coral, {st: 3.0, a: aSp, glow: 10});
      g.tex(`\\text{PMF: } \\textcolor{${P.coral}}{\\text{No general bell match}}`, 200, 740, 26, 'formula', {
        color: P.white,
        align: 'left',
        a: aSp,
      });
    }

    // ---- RIGHT PANEL (rx = 1435, x = 1036..1824): Unit-Spaced Binomial (De Moivre-Laplace) ----
    const rx = 1435;
    if (tBinomRight > 0.008) {
      const aR = ease(tBinomRight);
      safeText(g, 'De Moivre–Laplace  ·  Binomial', rx, 166, 26, 'anchor', {color: P.green, a: aR, weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{S_{36}} \\sim \\mathrm{Binomial}(36,\\; \\tfrac{1}{2}) \\quad (\\text{unit step})`, rx, 214, 24, 'formula', {
        color: P.gloss,
        a: aR,
      });

      const axR = createAxes2D({
        x0: 1066,
        x1: 1794,
        y0: 576,
        y1: 274,
        xRange: [11.5, 24.5],
        yRange: [0, 0.155],
      });
      const bellR = (x: number) => normalPdf(x, 18, 3);
      const uUnit = ease(tUnitStep);

      drawCleanAxes(g, axR, {
        a: aR,
        xTicks: [12, 15, 18, 19, 21, 24],
        yTicks: [],
        showY: false,
        tickSize: 20,
        tickOffset: 26,
        xTipExtra: 26,
      });

      // Continuous consecutive unit-width bars k = 12..24 hugging N(18, 9) seamlessly!
      for (let k = 12; k <= 24; k++) {
        const is19 = k === 19;
        drawPolyBar(g, axR, k - 0.5, k + 0.5, BINOM_36[k], is19 ? P.green : P.cyan, {
          fill2: is19 ? P.green : P.blue,
          fillAlpha: is19 ? 0.48 : 0.24,
          lineColor: is19 ? P.gold : P.cyan,
          st: is19 ? 2.6 : 1.7,
          a: aR * 0.94,
          glow: is19 ? 12 : 4,
          padPx: 1.2,
        });
      }

      drawCurve2D(g, axR, bellR, {
        xMin: 11.6,
        xMax: 24.4,
        color: P.green,
        st: 3.6,
        a: aR,
        t: tBinomRight,
        glow: 12,
        steps: 96,
      });

      // Unit-spacing bracket & [k - 1/2, k + 1/2] cleanly centered above Bar 19 brace (zero crossing!)
      if (uUnit > 0.008) {
        drawBrace(g, axR.px(18.5), axR.px(19.5), 312, {
          dir: 'up',
          depth: 14,
          color: P.gold,
          st: 2.4,
          a: uUnit,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.gold}}{[k - \\tfrac{1}{2},\\; k + \\tfrac{1}{2}]}`, axR.px(19.0), 274, 24, 'formula', {
          a: uUnit,
          glow: 10,
        });
      }
    }

    // Right Panel Verdict Rows (y = 668 & 740, SEG 09, zero boxes!)
    if (tBothOk > 0.008) {
      const aB = ease(tBothOk);
      drawCheckMark(g, 1084, 668, 15, P.green, {st: 2.8, a: aB, glow: 10});
      g.tex(
        `\\text{Intervals: } P(S_n \\le k) \\approx \\textcolor{${P.green}}{\\Phi\\!\\left(\\tfrac{k + 1/2 - np}{\\sigma}\\right)}`,
        1120,
        668,
        24,
        'formula',
        {color: P.white, align: 'left', a: aB},
      );
      drawCheckMark(g, 1084, 740, 15, P.gold, {st: 2.8, a: aB, glow: 10});
      g.tex(
        `\\text{Single PMF: } P(S_n = k) \\approx \\textcolor{${P.gold}}{\\Phi(z_+) - \\Phi(z_-)}`,
        1120,
        740,
        24,
        'formula',
        {color: P.white, align: 'left', a: aB},
      );
    }

    // ---- BOTTOM RECONCILIATION INSIGHT (y = 830 << 885, ZERO "Next:" / "Act N"!) ----
    if (tHarmony > 0.008) {
      const aH = ease(tHarmony);
      g.line([360, 798, mix(360, 1560, aH), 798], P.gold, 1.5, aH * 0.55);
      safeText(g, 'Unit Spacing Unlocks Local PMF Approximation', 960, 834, 24, 'anchor', {
        color: P.gold,
        a: aH,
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
